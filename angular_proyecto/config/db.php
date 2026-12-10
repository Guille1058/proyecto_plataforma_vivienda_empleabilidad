<?php
declare(strict_types=1);

// Conexión PDO a la base de datos simulador_ahorro.
// El usuario y la contraseña se leen SIEMPRE de las variables de entorno DB_USER y DB_PASS
// (AGENTS.md, apartados 8 y 9). Nunca se escriben en el código.

const DB_HOST = 'localhost';
const DB_NAME = 'simulador_ahorro';
const DB_CHARSET = 'utf8mb4';

/**
 * Devuelve una conexión PDO reutilizable.
 * Si falla, registra el detalle con error_log() y lanza una excepción con un mensaje genérico,
 * para que la API nunca muestre errores técnicos al usuario.
 */
function getDbConnection(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $user = getenv('DB_USER');
    // DB_PASS puede estar vacía (p. ej. root sin contraseña en local)
    $password = getenv('DB_PASS');

    if ($user === false || $user === '') {
        error_log('db.php: la variable de entorno DB_USER no está definida');
        throw new RuntimeException('No se ha podido completar la operación');
    }

    $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=' . DB_CHARSET;

    try {
        $pdo = new PDO($dsn, $user, $password === false ? '' : $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,       // errores como excepciones
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,  // filas como arrays asociativos
            PDO::ATTR_EMULATE_PREPARES => false,               // sentencias preparadas reales
        ]);
    } catch (PDOException $e) {
        // El detalle técnico solo va al log, nunca al usuario
        error_log('db.php: error de conexión: ' . $e->getMessage());
        throw new RuntimeException('No se ha podido completar la operación');
    }

    return $pdo;
}
