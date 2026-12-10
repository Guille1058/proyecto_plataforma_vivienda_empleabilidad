---
name: revision-seguridad
description: Revisa que el código del Simulador de ahorro cumple las prohibiciones de seguridad de AGENTS.md (apartado 9) - sentencias preparadas PDO, credenciales por variables de entorno, sin innerHTML con datos, errores genéricos y sin librerías externas. Úsala en T6, T7, T8, T13, T14 y T19, y siempre que se toque PHP o se pinten datos en el HTML.
---

# Skill: revision-seguridad

Lista de comprobación de seguridad del proyecto. Cada punto sale del apartado 9 de AGENTS.md y tiene un comando para comprobarlo. Si un punto falla, la tarea **no está terminada**.

## Cuándo usarla

- **T6** (`config/db.php`): puntos 2 y 5.
- **T7 y T8** (`public/api/escenarios.php`): puntos 1, 2, 4, 5 y 6.
- **T13 y T14** (JavaScript que envía y pinta escenarios): puntos 3 y 6.
- **T19** (revisión final): todos los puntos.

Ejecuta los comandos desde la raíz del proyecto (donde están `plan.md` y `public/`).

## 1. SQL solo con sentencias preparadas

Prohibido concatenar texto en consultas.

```bash
# Consultas con variables metidas en el texto: no debe salir nada
grep -rnE '(query|exec)\s*\(' public/api config
grep -rnE '"(SELECT|INSERT|UPDATE|DELETE)[^"]*\$' public/api config
grep -rnE "(SELECT|INSERT|UPDATE|DELETE)[^;]*\.\s*\\\$" public/api config
# Debe haber prepare + execute
grep -rnE 'prepare\(|execute\(' public/api
```

Correcto: `$stmt = $pdo->prepare('INSERT INTO escenarios (nombre, …) VALUES (:nombre, …)'); $stmt->execute([...]);`

## 2. Sin credenciales en el código

Usuario y contraseña solo con `getenv('DB_USER')` y `getenv('DB_PASS')`.

```bash
# Debe aparecer getenv en config/db.php
grep -n "getenv" config/db.php
# No debe aparecer ninguna contraseña ni usuario escritos
grep -rniE "(password|passwd|pass)\s*=\s*['\"][^'\"]+['\"]" --include=*.php .
grep -rnE "DB_(USER|PASS)\s*=" --exclude-dir=node_modules --exclude-dir=skills . | grep -v "AGENTS.md\|CLAUDE.md\|README.md"
# Nada sensible en el historial
git log -p | grep -niE "DB_PASS\s*=\s*\S" | head
```

## 3. Sin innerHTML con datos del usuario o de la base de datos

```bash
# Cada aparición debe revisarse a mano: solo se permite con texto fijo escrito en el código
grep -rnE "innerHTML|outerHTML|insertAdjacentHTML|document\.write" public/js
```

Correcto: `celda.textContent = escenario.nombre;`

## 4. Errores genéricos al usuario

La API nunca muestra errores de PHP o MySQL. Devuelve `{"error": "No se ha podido completar la operación"}` (HTTP 500) y el detalle va a `error_log()`.

```bash
# No se envían mensajes de excepción al cliente
grep -rnE 'getMessage\(\)' public/api config      # solo dentro de error_log(...)
grep -rnE 'display_errors' public/api config        # si aparece, debe ser '0'
```

Prueba real con la app arrancada (`php -S localhost:8000 -t public`) y **credenciales incorrectas**:

```bash
DB_USER=noexiste DB_PASS=mal php -S localhost:8001 -t public &
curl -s -w " HTTP %{http_code}\n" http://localhost:8001/api/escenarios.php
# Esperado: {"error":"No se ha podido completar la operación"} HTTP 500, sin rutas, SQLSTATE ni "PDOException"
kill %1
```

## 5. PHP estricto

```bash
# Cada fichero PHP empieza con declare(strict_types=1);
grep -L "declare(strict_types=1)" $(find public/api config -name "*.php")   # no debe listar nada
php -l public/api/escenarios.php && php -l config/db.php
```

## 6. Entrada validada y sin librerías externas

- La API valida tipos y rangos antes de guardar: `nombre` obligatorio (máx. 60), `precio_vivienda` > 0, ingresos y gastos ≥ 0. Datos inválidos → HTTP 400.
- Métodos distintos de GET y POST → HTTP 405.

```bash
curl -s -w " HTTP %{http_code}\n" -X POST -H "Content-Type: application/json" -d '{"nombre":""}' http://localhost:8000/api/escenarios.php   # 400
curl -s -w " HTTP %{http_code}\n" -X DELETE http://localhost:8000/api/escenarios.php                                               # 405
# Inyección: debe guardarse como texto, sin romper nada
curl -s -w " HTTP %{http_code}\n" -X POST -H "Content-Type: application/json" \
  -d "{\"nombre\":\"x'); DROP TABLE escenarios; --\",\"precio_vivienda\":200000,\"ingresos_mensuales\":2000,\"gastos_mensuales\":1500}" \
  http://localhost:8000/api/escenarios.php
# Sin CDN ni scripts externos
grep -nE '(src|href)="https?://' public/*.html
```

## Cómo anotarlo en plan.md

Indica qué puntos has revisado y con qué resultado, por ejemplo:
`  - Comprobado: skill revision-seguridad, puntos 1, 2, 4 y 5 sin hallazgos; error con credenciales falsas devuelve mensaje genérico (HTTP 500).`

Si encuentras un fallo, corrígelo dentro de la misma tarea (máximo 3 intentos, regla 7) y anótalo para `SKILLS.md` como efecto real de la skill.
