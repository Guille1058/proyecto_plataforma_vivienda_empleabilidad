<?php
declare(strict_types=1);

// API de escenarios (AGENTS.md, apartado 5).
//   GET  → lista los escenarios guardados (200)
//   POST → valida, recalcula y guarda un escenario (201); datos no válidos → 400
//   Otros métodos → 405
// Responde siempre JSON y nunca muestra errores técnicos al usuario.

require __DIR__ . '/../../config/db.php';

// Reglas de cálculo (AGENTS.md, apartado 4). Únicos lugares del servidor con estos porcentajes.
const DOWN_PAYMENT_RATE = 0.20;    // entrada
const PURCHASE_COSTS_RATE = 0.10;  // gastos de compra

// Límites del modelo de datos
const MAX_NAME_LENGTH = 60;
const MAX_PRICE = 9999999999.99;   // DECIMAL(12,2)
const MAX_MONTHLY = 99999999.99;   // DECIMAL(10,2)
const MAX_MONTHS = 2147483647;     // INT

const GENERIC_ERROR = 'No se ha podido completar la operación';
const NO_SAVINGS_ERROR = 'No es posible ahorrar con estos datos';

header('Content-Type: application/json; charset=utf-8');

/**
 * Error en los datos enviados por el usuario: se responde 400 con su mensaje.
 */
final class InvalidScenarioException extends RuntimeException
{
}

/**
 * Envía una respuesta JSON con el código HTTP indicado y termina.
 */
function sendJson(mixed $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Convierte una fila de MySQL al formato de la API.
 * Los DECIMAL llegan como texto: se convierten a número para el frontend.
 */
function mapScenarioRow(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'nombre' => $row['nombre'],
        'precio_vivienda' => (float) $row['precio_vivienda'],
        'ingresos_mensuales' => (float) $row['ingresos_mensuales'],
        'gastos_mensuales' => (float) $row['gastos_mensuales'],
        'ahorro_mensual' => (float) $row['ahorro_mensual'],
        'meses_necesarios' => (int) $row['meses_necesarios'],
        'creado_en' => $row['creado_en'],
    ];
}

/**
 * Devuelve todos los escenarios, del más reciente al más antiguo.
 */
function listScenarios(PDO $pdo): array
{
    $stmt = $pdo->prepare(
        'SELECT id, nombre, precio_vivienda, ingresos_mensuales, gastos_mensuales,
                ahorro_mensual, meses_necesarios, creado_en
         FROM escenarios
         ORDER BY creado_en DESC, id DESC'
    );
    $stmt->execute();

    return array_map('mapScenarioRow', $stmt->fetchAll());
}

/**
 * Lee un importe del JSON: debe ser un número finito entre $min (incluido o no) y $max.
 */
function readAmount(array $input, string $field, string $label, float $min, bool $minIncluded, float $max): float
{
    $value = $input[$field] ?? null;

    // Se aceptan números y textos numéricos ("2000"); nunca booleanos ni vacíos
    if (is_bool($value) || !is_numeric($value)) {
        throw new InvalidScenarioException("El campo «{$label}» es obligatorio y debe ser un número");
    }

    $amount = (float) $value;
    $tooSmall = $minIncluded ? $amount < $min : $amount <= $min;

    if (!is_finite($amount) || $amount > $max) {
        throw new InvalidScenarioException("El campo «{$label}» es demasiado grande");
    }

    if ($tooSmall) {
        $rule = $minIncluded ? 'mayor o igual que 0' : 'mayor que 0';
        throw new InvalidScenarioException("El campo «{$label}» debe ser {$rule}");
    }

    return round($amount, 2);
}

/**
 * Valida los datos recibidos y devuelve el escenario listo para guardar.
 * ahorro_mensual y meses_necesarios se calculan aquí: se ignoran los que envíe el navegador.
 */
function buildScenario(mixed $input): array
{
    if (!is_array($input)) {
        throw new InvalidScenarioException('Los datos enviados no son válidos');
    }

    $name = $input['nombre'] ?? null;
    $name = is_string($name) ? trim($name) : '';
    if ($name === '' || mb_strlen($name) > MAX_NAME_LENGTH) {
        throw new InvalidScenarioException('El nombre es obligatorio y puede tener como máximo 60 caracteres');
    }

    $price = readAmount($input, 'precio_vivienda', 'precio de la vivienda', 0, false, MAX_PRICE);
    $income = readAmount($input, 'ingresos_mensuales', 'ingresos mensuales', 0, true, MAX_MONTHLY);
    $expenses = readAmount($input, 'gastos_mensuales', 'gastos mensuales', 0, true, MAX_MONTHLY);

    $monthlySavings = round($income - $expenses, 2);
    if ($monthlySavings <= 0) {
        throw new InvalidScenarioException(NO_SAVINGS_ERROR);
    }

    // Se redondea a céntimos y el cociente a 6 decimales para evitar errores de coma flotante
    // (p. ej. 45000,000000001 / 300 daría 151 en vez de 150)
    $requiredDownPayment = round($price * DOWN_PAYMENT_RATE + $price * PURCHASE_COSTS_RATE, 2);
    $monthsNeeded = (int) ceil(round($requiredDownPayment / $monthlySavings, 6));

    if ($monthsNeeded > MAX_MONTHS) {
        throw new InvalidScenarioException('Los datos están fuera del rango permitido');
    }

    return [
        'nombre' => $name,
        'precio_vivienda' => $price,
        'ingresos_mensuales' => $income,
        'gastos_mensuales' => $expenses,
        'ahorro_mensual' => $monthlySavings,
        'meses_necesarios' => $monthsNeeded,
    ];
}

/**
 * Guarda el escenario y devuelve la fila creada (con id y creado_en).
 */
function saveScenario(PDO $pdo, array $scenario): array
{
    $insert = $pdo->prepare(
        'INSERT INTO escenarios
            (nombre, precio_vivienda, ingresos_mensuales, gastos_mensuales, ahorro_mensual, meses_necesarios)
         VALUES
            (:nombre, :precio_vivienda, :ingresos_mensuales, :gastos_mensuales, :ahorro_mensual, :meses_necesarios)'
    );
    $insert->execute([
        ':nombre' => $scenario['nombre'],
        ':precio_vivienda' => number_format($scenario['precio_vivienda'], 2, '.', ''),
        ':ingresos_mensuales' => number_format($scenario['ingresos_mensuales'], 2, '.', ''),
        ':gastos_mensuales' => number_format($scenario['gastos_mensuales'], 2, '.', ''),
        ':ahorro_mensual' => number_format($scenario['ahorro_mensual'], 2, '.', ''),
        ':meses_necesarios' => $scenario['meses_necesarios'],
    ]);

    $select = $pdo->prepare(
        'SELECT id, nombre, precio_vivienda, ingresos_mensuales, gastos_mensuales,
                ahorro_mensual, meses_necesarios, creado_en
         FROM escenarios
         WHERE id = :id'
    );
    $select->execute([':id' => (int) $pdo->lastInsertId()]);

    return mapScenarioRow($select->fetch());
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        sendJson(listScenarios(getDbConnection()), 200);
    }

    if ($method === 'POST') {
        // Se valida antes de conectar: los datos erróneos no llegan a la base de datos
        $scenario = buildScenario(json_decode((string) file_get_contents('php://input'), true));
        sendJson(saveScenario(getDbConnection(), $scenario), 201);
    }

    header('Allow: GET, POST');
    sendJson(['error' => 'Método no permitido'], 405);
} catch (InvalidScenarioException $e) {
    // Mensaje pensado para el usuario: se puede mostrar tal cual
    sendJson(['error' => $e->getMessage()], 400);
} catch (Throwable $e) {
    // El detalle solo va al log del servidor
    error_log('escenarios.php: ' . $e->getMessage());
    sendJson(['error' => GENERIC_ERROR], 500);
}
