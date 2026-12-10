<?php
declare(strict_types=1);

// API de escenarios (AGENTS.md, apartado 5).
//   GET  → lista los escenarios guardados (200)
//   POST → guarda un escenario (se añade en T8)
// Responde siempre JSON y nunca muestra errores técnicos al usuario.

require __DIR__ . '/../../config/db.php';

const GENERIC_ERROR = 'No se ha podido completar la operación';

header('Content-Type: application/json; charset=utf-8');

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
 * Devuelve todos los escenarios, del más reciente al más antiguo.
 * Los DECIMAL llegan de MySQL como texto: se convierten a número para el frontend.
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

    return array_map(static fn(array $row): array => [
        'id' => (int) $row['id'],
        'nombre' => $row['nombre'],
        'precio_vivienda' => (float) $row['precio_vivienda'],
        'ingresos_mensuales' => (float) $row['ingresos_mensuales'],
        'gastos_mensuales' => (float) $row['gastos_mensuales'],
        'ahorro_mensual' => (float) $row['ahorro_mensual'],
        'meses_necesarios' => (int) $row['meses_necesarios'],
        'creado_en' => $row['creado_en'],
    ], $stmt->fetchAll());
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'GET') {
    header('Allow: GET');
    sendJson(['error' => 'Método no permitido'], 405);
}

try {
    sendJson(listScenarios(getDbConnection()), 200);
} catch (Throwable $e) {
    // El detalle solo va al log del servidor
    error_log('escenarios.php: ' . $e->getMessage());
    sendJson(['error' => GENERIC_ERROR], 500);
}
