-- Esquema del Simulador de ahorro para la entrada (AGENTS.md, apartado 4).
-- Uso: mysql -u root -p < sql/schema.sql
-- Se puede ejecutar varias veces: no borra la tabla ni los datos existentes.

CREATE DATABASE IF NOT EXISTS simulador_ahorro
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE simulador_ahorro;

CREATE TABLE IF NOT EXISTS escenarios (
  id                 INT            NOT NULL AUTO_INCREMENT,
  nombre             VARCHAR(60)    NOT NULL,
  precio_vivienda    DECIMAL(12,2)  NOT NULL,
  ingresos_mensuales DECIMAL(10,2)  NOT NULL,
  gastos_mensuales   DECIMAL(10,2)  NOT NULL,
  -- Calculado por el servidor: ingresos_mensuales - gastos_mensuales
  ahorro_mensual     DECIMAL(10,2)  NOT NULL,
  -- Calculado por el servidor: ceil(entrada necesaria / ahorro_mensual)
  meses_necesarios   INT            NOT NULL,
  creado_en          DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  -- Reglas del modelo de datos
  CONSTRAINT chk_precio_positivo   CHECK (precio_vivienda > 0),
  CONSTRAINT chk_ingresos_no_neg   CHECK (ingresos_mensuales >= 0),
  CONSTRAINT chk_gastos_no_neg     CHECK (gastos_mensuales >= 0),
  -- Si no se puede ahorrar (ahorro <= 0) el escenario no se guarda
  CONSTRAINT chk_ahorro_positivo   CHECK (ahorro_mensual > 0),
  CONSTRAINT chk_meses_positivo    CHECK (meses_necesarios > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
