# Plan del proyecto: Simulador de ahorro para la entrada

> El agente lee este fichero junto con `AGENTS.md` al empezar cada sesión y trabaja solo en la **primera tarea sin marcar**.
> Referencias: (H1)–(H4) = historias de usuario de AGENTS.md, apartado 1. Casos A–D = apartado 4.
> Nota: la carpeta `angular_proyecto/` es un scaffold de Angular que no encaja con AGENTS.md (vanilla JS + PHP + MySQL). No se usa en este plan.

## Fase 1. Preparación

- [x] T1. Crear la estructura de carpetas de AGENTS.md (apartado 5) y `public/index.html` con el título del simulador.
  - Aceptación: `php -S localhost:8000 -t public` arranca y http://localhost:8000 muestra la página con el título «Simulador de ahorro para la entrada».
  - Comprobado: `php -S localhost:8000 -t public` arranca (PHP 8.2.12); `curl http://localhost:8000` devuelve HTTP 200 con `<title>` y `<h1>` «Simulador de ahorro para la entrada». Existen skills/, public/css, public/js, api/, config/ y sql/ (vacías, git no las versiona hasta que tengan ficheros). Vista en navegador: pendiente de verificar por el equipo.
- [x] T2. Crear `public/css/estilos.css` con las variables de color de `:root` (apartado 6) y los estilos base mobile-first, enlazados desde index.html.
  - Aceptación: en DevTools, el fondo de la página es `#F8FAFC` y `--color-primary` existe en `:root`.
  - Comprobado: con `php -S localhost:8000 -t public`, `curl` sirve index.html (HTTP 200, título y `<link>` a css/estilos.css) y css/estilos.css (HTTP 200, text/css) con `--color-bg: #F8FAFC` y `--color-primary: #2563EB` en `:root`; no hay códigos de color fuera de `:root`. Contraste calculado: texto/fondo 17,06:1, blanco/primario 5,17:1, enlace/fondo 4,94:1. Vista en DevTools: pendiente de verificar por el equipo.
- [x] T3. (Equipo) Decidir cómo se sirve `/api/escenarios.php` con `php -S … -t public` y anotar la decisión en AGENTS.md, apartado 5.
  - Aceptación: AGENTS.md, apartado 5, deja escrita la ruta elegida y el equipo marca esta casilla. **Bloquea T7 y T8.**
  - Comprobado: el equipo eligió mover la API a `public/api/escenarios.php` (config/ y sql/ quedan fuera de public/). Anotado en AGENTS.md apartados 5 y 8; carpeta `api/` movida a `public/api/`; rutas de T7 y T8 actualizadas. `php -S localhost:8000 -t public` sirve `/api/` (comprobado con curl).
- [x] T4. Crear la skill propia `skills/verificar-calculo/SKILL.md` con los casos A–D y los pasos para comprobarlos en navegador y en API.
  - Aceptación: el fichero existe, lista los casos A–D con sus resultados esperados y la skill queda documentada en AGENTS.md, apartado 12.
  - Comprobado: existe `skills/verificar-calculo/SKILL.md` con frontmatter (name, description) y los 4 casos A–D; resultados esperados recalculados en Python y PHP (120, 150, 78, mensaje de error; dashboard 348/116; comparación 200/120). El `grep` de números sueltos que propone la skill detecta `0.10` en un fichero de prueba. Añadida en AGENTS.md apartado 12.
- [x] T4b. Añadir las skills `accessibility-review` (de terceros, revisada) y `revision-seguridad` (propia) en `skills/` y referenciarlas en AGENTS.md, apartado 12.
  - Aceptación: existen `skills/accessibility-review/SKILL.md` (con nota de origen y revisión) y `skills/revision-seguridad/SKILL.md` (puntos del apartado 9 con comandos); la tabla del apartado 12 indica cuándo usar cada una.
  - Comprobado: `accessibility-review` copiada del plugin `design` v1.2.0 de Anthropic y leída entera (solo instrucciones, sin scripts); añadidas nota de origen y sección de adaptación al proyecto. Los `grep` de `revision-seguridad` detectan, en ficheros de prueba, SQL concatenado, contraseña escrita, `innerHTML` con datos, `getMessage()` y falta de `strict_types`. Apartado 12 de AGENTS.md actualizado con las 3 skills.

## Fase 2. Datos

- [x] T5. (H3) Crear `sql/schema.sql` con la base `simulador_ahorro` y la tabla `escenarios` (apartado 4).
  - Aceptación: `mysql -u root -p < sql/schema.sql` se ejecuta sin errores y `DESCRIBE escenarios;` muestra los 8 campos del modelo.
  - Comprobado: `mysql -u root < sql/schema.sql` (root sin contraseña en el XAMPP local, MariaDB 10.4.32) se ejecuta sin errores dos veces seguidas; `DESCRIBE simulador_ahorro.escenarios` muestra los 8 campos con sus tipos. En una transacción deshecha con ROLLBACK: el caso A se inserta (con `creado_en` automático) y se rechazan el caso D (ahorro −200), precio 0 y nombre NULL. La tabla queda vacía.
- [x] T6. (H3) Crear `config/db.php` con la conexión PDO; lee `DB_USER` y `DB_PASS` con `getenv()`.
  - Aceptación: `php -l config/db.php` sin errores; `grep -r "DB_PASS=" .` no encuentra ninguna contraseña escrita en el código.
  - Comprobado: `php -l config/db.php` → No syntax errors detected. Con `DB_USER=root DB_PASS=` (vacía) `getDbConnection()` conecta a `simulador_ahorro` y reutiliza la conexión. Con credenciales falsas o sin `DB_USER` devuelve «No se ha podido completar la operación» y el detalle (SQLSTATE 1045) solo va a `error_log()`. Skill `revision-seguridad`, puntos 2, 4 y 5 sin hallazgos; `grep -r "DB_PASS=" config public sql` sin coincidencias. T5 sigue correcta (8 columnas).
- [x] T7. (H3) Crear `public/api/escenarios.php` con `GET` que lista los escenarios en JSON (200), con `declare(strict_types=1)` y sentencias preparadas.
  - Aceptación: `curl -s http://localhost:8000/api/escenarios.php` devuelve `[]` con la base vacía, o el JSON de los registros existentes. Depende de T3.
  - Comprobado: `php -l` sin errores en `public/api/escenarios.php` y `config/db.php`. `curl` con la base vacía → `[]`, HTTP 200, `Content-Type: application/json`. Con Caso A y Caso B insertados por `mysql` → JSON con ambos (números como número, más reciente primero); filas de prueba borradas después. `DELETE` → 405 con `Allow: GET`. Con credenciales falsas (`php -S` en 8001) → `{"error":"No se ha podido completar la operación"}` HTTP 500 y el SQLSTATE solo en el log. T1/T2 siguen respondiendo 200.
- [x] T8. (H3) Añadir a `public/api/escenarios.php` el `POST` que valida los datos, recalcula `ahorro_mensual` y `meses_necesarios` en PHP y guarda (201); responde 400 con datos inválidos y 405 con otros métodos.
  - Aceptación: POST del caso A con `curl` (apartado 8) devuelve 201 y en MySQL `meses_necesarios = 120`; un POST del caso D devuelve 400 y no guarda nada. Depende de T3.
  - Comprobado: `php -l` sin errores. Skill `verificar-calculo` por API y MySQL: A/B/C → 201 con 120/150/78 y D → 400 «No es posible ahorrar con estos datos» sin fila en MySQL; enviando `meses_necesarios=1` y `ahorro_mensual=9999` el servidor guarda 500/120. 400 con nombre vacío o de 61 caracteres, precio 0, ingresos −1, texto o booleano en importes, importe enorme, ahorro 0, JSON roto y cuerpo vacío; 60 «ñ» se aceptan. DELETE/PUT → 405 con `Allow: GET, POST`. Skill `revision-seguridad` (1, 4, 5, 6): solo `prepare`/`execute`; la inyección `x'); DROP TABLE…` se guarda como texto y la tabla sigue; `getMessage()` solo en `error_log()` salvo los mensajes de validación propios (400); `strict_types` en todos los PHP; log sin errores técnicos. GET de T7 sigue 200. Filas de prueba borradas (tabla vacía).

## Fase 3. Funcionalidades

- [x] T9. (H1) Crear `public/js/simulador.js` con las constantes `DOWN_PAYMENT_RATE` y `PURCHASE_COSTS_RATE` y las funciones `calculateMonths` y `calculateMonthlySavings`.
  - Aceptación: en la consola del navegador, `calculateMonths(200000, 2000, 1500)` devuelve 120 y los casos B (150), C (78) y D (mensaje de error) coinciden con el apartado 4. Pendiente de verificar por el equipo si no se puede comprobar en consola.
  - Comprobado: skill `verificar-calculo` ejecutando `public/js/simulador.js` como script clásico en Node (sin instalar nada): A → 120, B → 150, C → 78, D → `null` (la interfaz mostrará `NO_SAVINGS_MESSAGE`, «No es posible ahorrar con estos datos»); comparación 300/500 €/mes → 200/120. 20.000 casos aleatorios en céntimos coinciden con un cálculo exacto en Python (`Decimal`): 0 diferencias. Con `php -S`, index.html (200) enlaza `js/simulador.js`, que se sirve (200, application/javascript); CSS y GET de la API siguen en 200. Porcentajes solo en las constantes; sin `var`, `onclick` ni `innerHTML`. Consola del navegador: pendiente de verificar por el equipo.
- [x] T10. (H1) Añadir a `index.html` el formulario (nombre, precio, ingresos, gastos) con `<label>` visibles y el resultado en pantalla, incluido el mensaje «No es posible ahorrar con estos datos».
  - Aceptación: introducir el caso A muestra «120 meses»; el caso D muestra el mensaje exacto; todos los campos tienen label asociado.
  - Comprobado: skill `verificar-calculo` en Google Chrome headless (DevTools Protocol, script de prueba fuera del repo) con `php -S`: rellenando el formulario, A → «Necesitarás 120 meses (10 años)…», B → 150, C → 78, D → «No es posible ahorrar con estos datos» en color de error; con campos vacíos no se muestra resultado. Los 4 `input` tienen `<label for>` visible. En la consola, `calculateMonths(200000, 2000, 1500)` → 120 (queda verificado también T9). Sin errores en consola; sin scroll horizontal a 375 y 1280 px; botón 343 × 44 px. Capturas revisadas a 375 px (casos C y D) y 1280 px (caso A). Sin `var`, `onclick`, `innerHTML` ni colores fuera de `:root`; API (T7/T8) sigue respondiendo 200/400. Revisión visual en vuestro navegador: pendiente de verificar por el equipo.
- [x] T11. (H1) Validar el formulario: campos obligatorios, precio > 0, ingresos y gastos ≥ 0, con mensajes de error en texto y color de error.
  - Aceptación: enviar el formulario vacío o con precio 0 muestra un mensaje de error visible y no calcula.
  - Comprobado: `validateScenarioInput` probada en Node (vacío, precio 0 y negativo, ingresos/gastos −1, importes por encima de los máximos de la API → error; casos A y D → sin errores) y casos A–D del cálculo siguen correctos. En Google Chrome headless con `php -S`: formulario vacío → 3 mensajes visibles, `aria-invalid="true"`, foco en el precio y sin resultado; precio 0 → solo «El precio de la vivienda debe ser mayor que 0.» y no calcula; un resultado previo se oculta al enviar datos erróneos; al escribir en el campo se borra su error; después A → 120, C → 78 y D → mensaje de sin ahorro. Texto y borde de error en rgb(220, 38, 38) (`#DC2626`, 4,62:1). Sin errores en consola ni scroll horizontal a 375 y 1280 px; captura con errores a 375 px revisada. Revisión visual en vuestro navegador: pendiente de verificar por el equipo.
- [x] T12. (H2) Permitir comparar dos escenarios en `index.html` y señalar cuál es el más realista (menos meses).
  - Aceptación: con el mismo precio de 200.000 € y ahorros de 300 € y 500 €, la app muestra 200 y 120 meses y marca el de 500 € como más realista.
  - Comprobado: diseño elegido por el equipo: botón «Añadir a la comparación» bajo el resultado, panel con 2 escenarios como máximo. Skill `verificar-calculo`: en Node, 200.000 € con 300/500 €/mes → 200/120 meses; `findMostRealisticIndex` y `addToComparison` correctos (empate → null, el 3.º sustituye al más antiguo). En Google Chrome headless: 200.000 € con ingresos 2.300/2.500 y gastos 2.000 → tarjetas «200 meses» y «120 meses», la de 500 € con «✔ Más realista» (verde `#15803D`) y resumen «… 80 meses (6 años y 8 meses) antes»; el botón se desactiva tras añadir; con el caso D no aparece; empate → «Los dos escenarios tardan lo mismo…»; «Vaciar» oculta el panel. Un nombre `<img src=x onerror=…>` se muestra como texto (0 `<img>` creados). Tarjetas apiladas a 375 px y lado a lado a 1280 px, sin scroll horizontal ni errores en consola; capturas revisadas. Pruebas de navegador de T10 y T11 repetidas: siguen pasando. Revisión visual en vuestro navegador: pendiente de verificar por el equipo.
- [x] T13. (H3) Añadir el botón «Guardar escenario» en `index.html`, que envía el escenario a `POST /api/escenarios.php` con `fetch()` y JSON.
  - Aceptación: guardar los casos A y B muestra un mensaje de éxito con texto; en MySQL aparecen 2 filas. Depende de T8.
  - Comprobado: en Chrome headless (375 y 1280 px) guardar A y B muestra «Escenario «Caso A» guardado correctamente.» en verde #15803D y `mysql -e "SELECT * FROM simulador_ahorro.escenarios;"` da 2 filas (120 y 150 meses), también en `curl -s …/api/escenarios.php`; sin nombre no se envía nada y se marca el campo; con D no aparece el botón; un 400 de la API muestra su mensaje en rojo y un 500 (credenciales malas) el mensaje genérico; nombre con HTML guardado y mostrado como texto; sin scroll horizontal ni errores de consola en el flujo normal; pruebas de T10–T12 repetidas y skill `revision-seguridad` (sin `innerHTML`, `var`, `onclick` ni CDN). Filas de prueba borradas. Revisión visual en vuestro navegador: pendiente de verificar por el equipo.
- [ ] T14. (H3) Mostrar en `index.html` la lista de escenarios guardados, cargada con `GET /api/escenarios.php` y pintada con `textContent`.
  - Aceptación: tras guardar A y B, recargar la página muestra los dos escenarios en la lista. Depende de T7.
- [ ] T15. (H4) Crear `public/dashboard.html` y `public/js/dashboard.js` con el total de escenarios, el total de meses y la media de meses.
  - Aceptación: con A, B y C guardados se ven 3 escenarios, total 348 y media 116. Depende de T13 y T14.
- [ ] T16. (H4) Dibujar en `dashboard.js` un gráfico de barras con `<canvas>` nativo, una barra por escenario con sus meses.
  - Aceptación: con A, B y C se ven 3 barras de alturas proporcionales a 120, 150 y 78. Sin librerías externas (apartado 3). Pendiente de verificar por el equipo en navegador.

## Fase 4. Diseño

- [ ] T17. Aplicar el diseño de escritorio con `@media (min-width: 768px)`, botones de 44 × 44 px y tarjetas con `border-radius: 12px` y la sombra del apartado 6.
  - Aceptación: a 375 px y a 1280 px todo es visible y usable, sin scroll horizontal. Pendiente de verificar por el equipo (DevTools).
- [ ] T18. Revisar contraste y accesibilidad: cada par texto/fondo supera 4,5:1, focus visible, etiquetas en todos los campos y errores con texto. Usar la skill `accessibility-review`.
  - Aceptación: WebAIM Contrast Checker da más de 4,5:1 en todos los pares del apartado 6. Pendiente de verificar por el equipo. Anotar la skill usada en SKILLS.md.

## Fase 5. Cierre

- [ ] T19. Revisar seguridad y consola: no hay `innerHTML` con datos de usuario, no se muestran errores técnicos y no hay errores en consola en ninguna pantalla. Usar la skill `revision-seguridad` (todos los puntos).
  - Aceptación: `grep -rn "innerHTML" public/js` no muestra datos de usuario; forzar un error de base de datos devuelve el mensaje genérico; consola sin errores en rojo. Pendiente de verificar por el equipo para la consola.
- [ ] T20. (Equipo) Completar `README.md` (instalación y arranque con los comandos del apartado 8) y `SKILLS.md` (cada skill con su efecto real). Repetir el arranque desde cero para comprobar el README.
  - Aceptación: siguiendo solo el README se arranca la app; SKILLS.md tiene una fila por skill usada. `git log --oneline` muestra un commit por tarea.
