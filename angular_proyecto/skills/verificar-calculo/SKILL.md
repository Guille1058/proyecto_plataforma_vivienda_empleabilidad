---
name: verificar-calculo
description: Comprueba que el cálculo de meses del Simulador de ahorro es correcto con los casos de referencia A–D, en el navegador, en la API y en MySQL. Úsala en cualquier tarea que toque el cálculo, el guardado de escenarios o el dashboard (T8, T9, T10, T12, T13, T15) y al repetir comprobaciones de tareas anteriores.
---

# Skill: verificar-calculo

Sirve para comprobar, siempre de la misma forma, que el cálculo de meses es correcto. Los datos son inventados (AGENTS.md, apartado 9): no uses datos reales.

## Cuándo usarla

- Al terminar una tarea que crea o cambia el cálculo (`public/js/simulador.js` o `public/api/escenarios.php`).
- Al terminar una tarea que guarda escenarios o muestra estadísticas.
- Al repetir comprobaciones de tareas ya marcadas (regla 4 de AGENTS.md), si ya existe el cálculo.

## Reglas que se comprueban

```
entradaNecesaria = precio × DOWN_PAYMENT_RATE (0,20) + precio × PURCHASE_COSTS_RATE (0,10)
ahorroMensual    = ingresos − gastos
mesesNecesarios  = ceil(entradaNecesaria ÷ ahorroMensual)
si ahorroMensual ≤ 0 → «No es posible ahorrar con estos datos» y no se guarda
```

Antes de probar nada, revisa el código:

1. Los porcentajes están definidos **una sola vez** como `DOWN_PAYMENT_RATE` y `PURCHASE_COSTS_RATE`. Busca números sueltos:
   `grep -rnE "0\.(2|20|1|10|3|30)\b" public/js public/api`
   Solo deben aparecer en la definición de las constantes.
2. El redondeo es **hacia arriba** (`Math.ceil` en JS, `ceil` en PHP), nunca `round` ni `floor`.
3. El servidor recalcula `ahorro_mensual` y `meses_necesarios`; no usa los que envía el navegador.

## Casos de referencia

| Caso | Nombre a usar | Precio | Ingresos | Gastos | Ahorro/mes | Entrada necesaria | Resultado esperado |
|---|---|---|---|---|---|---|---|
| A | Caso A | 200000 | 2000 | 1500 | 500 | 60000 | **120 meses** |
| B | Caso B | 150000 | 1800 | 1500 | 300 | 45000 | **150 meses** |
| C | Caso C | 180000 | 2000 | 1300 | 700 | 54000 | **78 meses** (77,14 redondeado hacia arriba) |
| D | Caso D | 120000 | 1000 | 1200 | −200 | — | **«No es posible ahorrar con estos datos»** |

Comparación (H2), mismo precio 200000: ahorro 300 €/mes → **200 meses**; ahorro 500 €/mes → **120 meses**. El más realista es el de 500 €.

Dashboard (H4) con A, B y C guardados: **3 escenarios, total 348 meses, media 116 meses**.

## Cómo comprobarlo

Arranca siempre la app con `php -S localhost:8000 -t public`.

### 1. Función de cálculo (navegador)

Abre `http://localhost:8000`, consola (F12) y ejecuta:

```js
calculateMonths(200000, 2000, 1500)   // 120
calculateMonths(150000, 1800, 1500)   // 150
calculateMonths(180000, 2000, 1300)   // 78
calculateMonths(120000, 1000, 1200)   // no devuelve un número de meses: indica que no se puede ahorrar
```

Si el agente no puede abrir el navegador, lo marca como «Pendiente de verificar por el equipo».

### 2. Formulario (navegador)

Introduce cada caso en el formulario de `index.html`. Resultado en pantalla:
A → 120 meses, B → 150, C → 78, D → el mensaje exacto «No es posible ahorrar con estos datos» (en color de error y con texto).

### 3. API (terminal)

```bash
# Guardar A (repetir con B y C cambiando los datos). Esperado: HTTP 201
curl -s -w " HTTP %{http_code}\n" -X POST -H "Content-Type: application/json" \
  -d '{"nombre":"Caso A","precio_vivienda":200000,"ingresos_mensuales":2000,"gastos_mensuales":1500}' \
  http://localhost:8000/api/escenarios.php

# Caso D. Esperado: HTTP 400 y no se guarda nada
curl -s -w " HTTP %{http_code}\n" -X POST -H "Content-Type: application/json" \
  -d '{"nombre":"Caso D","precio_vivienda":120000,"ingresos_mensuales":1000,"gastos_mensuales":1200}' \
  http://localhost:8000/api/escenarios.php

# El servidor no se fía del navegador: aunque se envíe meses_necesarios=1, debe guardar 120
curl -s -w " HTTP %{http_code}\n" -X POST -H "Content-Type: application/json" \
  -d '{"nombre":"Caso A trampa","precio_vivienda":200000,"ingresos_mensuales":2000,"gastos_mensuales":1500,"meses_necesarios":1}' \
  http://localhost:8000/api/escenarios.php

# Listar. Esperado: HTTP 200 y JSON con los escenarios guardados
curl -s -w " HTTP %{http_code}\n" http://localhost:8000/api/escenarios.php
```

### 4. Base de datos (terminal)

```bash
mysql -u root -p -e "SELECT nombre, ahorro_mensual, meses_necesarios FROM simulador_ahorro.escenarios;"
```

Esperado: Caso A → 500.00 / 120, Caso B → 300.00 / 150, Caso C → 700.00 / 78, y ninguna fila de Caso D. Al terminar, borra las filas de prueba solo si el equipo lo pide.

## Si algo no coincide

- **Sale 1 mes más de lo esperado:** probablemente un error de coma flotante (p. ej. 45000,000000001 / 300 → 151). Redondea la entrada necesaria a céntimos antes de dividir.
- **Sale 1 mes menos:** se está usando `round` o `floor` en vez de `ceil`.
- **El caso D se guarda:** falta la validación `ahorro ≤ 0` en el servidor.
- Aplica la regla 7 de AGENTS.md: como máximo 3 intentos; si no se resuelve, para y explícalo.

## Cómo anotarlo en plan.md

Añade a la línea «Comprobado» qué casos y qué vía has usado, por ejemplo:
`  - Comprobado: skill verificar-calculo, casos A–D por API (201/201/201/400) y MySQL (120/150/78); formulario pendiente de verificar por el equipo.`
