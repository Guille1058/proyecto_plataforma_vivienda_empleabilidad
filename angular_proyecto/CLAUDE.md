# AGENTS.md — Simulador de ahorro para la entrada

> Instrucciones permanentes para el agente de IA. Léelas enteras al empezar cada sesión.
> Todo lo que no esté escrito aquí o en `plan.md` **no lo decidas tú: pregunta antes**.

**Equipo:** Vivienda — Hugo Martínez, Guillermo Cuaresma, Ignacio Mazas e Ismael Manrique.

---

## 1. Descripción del proyecto y usuarios

Aplicación web que calcula cuántos meses tardaría una persona en reunir el ahorro necesario para la **entrada de su primera vivienda en España**. El usuario introduce sus ingresos mensuales, sus gastos y el precio de la vivienda. Puede guardar escenarios, compararlos y ver estadísticas en un dashboard. Así comprueba si su objetivo es realista antes de tomar decisiones.

### Usuarios

| Tipo de usuario | Qué necesita hacer | Dispositivo habitual |
|---|---|---|
| Joven de 25 a 35 años con ingresos medios | Saber cuánto tiempo necesita para ahorrar la entrada | Móvil |
| Familia de ingresos medios | Comparar si puede comprar o debe seguir alquilando | Ordenador y móvil |

Como el usuario principal usa el móvil, **diseña siempre primero para móvil**.

### Historias de usuario (de más a menos importante)

| N.º | Como… | quiero… | para… |
|---|---|---|---|
| H1 | Joven con ingresos medios | introducir mis ingresos, gastos y el precio de la vivienda | saber cuántos meses tardaría en reunir la entrada |
| H2 | Usuario | comparar dos escenarios (p. ej. ahorrar 300 € o 500 € al mes) | elegir el más realista |
| H3 | Usuario | guardar mis escenarios en la base de datos | consultarlos más tarde sin volver a introducirlos |
| H4 | Usuario | ver un dashboard con estadísticas de mis escenarios | entender mi situación de un vistazo |

H1 es el núcleo: H2 y H3 usan su cálculo, y H4 depende de tener escenarios guardados. Respeta este orden.

---

## 2. Fuera de alcance

**No implementes nada de esta lista**, aunque parezca útil o fácil:

- Registro, inicio de sesión o usuarios. Es una demo de **usuario único**.
- Cálculo de hipotecas o asesoría financiera. Solo se estima el ahorro.
- Consulta de precios en portales inmobiliarios o cualquier API externa.
- Pagos online o app móvil nativa. Solo web adaptada al móvil.
- Exportación de informes a PDF.
- Conexión a cuentas bancarias.

Motivo: la versión 1 debe terminarse en el tiempo de clase.

---

## 3. Tecnologías y versiones

Usa **solo** estas tecnologías. No añadas frameworks, librerías ni gestores de paquetes.

| Parte | Tecnología | Versión |
|---|---|---|
| Frontend | HTML5, CSS3 y JavaScript vanilla (sin frameworks ni librerías) | ES2022 o superior |
| Backend | PHP | 8.5 |
| Base de datos | MySQL | 8.4 LTS |
| Acceso a datos | PDO (incluido en PHP) | — |
| Servidor de desarrollo | Servidor integrado de PHP (`php -S`) | — |
| Control de versiones | Git | Última estable |

- Los gráficos del dashboard se dibujan con **`<canvas>` nativo**. Prohibido Chart.js o cualquier otra librería de gráficos.
- No hay npm, Composer ni CDN. Ningún `<script src="https://...">` externo.
- La fuente Inter puede cargarse desde Google Fonts **solo si el equipo lo aprueba**. Si no, se usa el fallback `system-ui, sans-serif`.
- El frontend se comunica con el backend con `fetch()` y JSON.

---

## 4. Modelo de datos

Base de datos: `simulador_ahorro`. Una sola tabla:

### Tabla `escenarios`

| Campo | Tipo | Notas |
|---|---|---|
| `id` | INT | Clave primaria, `AUTO_INCREMENT` |
| `nombre` | VARCHAR(60) | Obligatorio, máx. 60 caracteres |
| `precio_vivienda` | DECIMAL(12,2) | Obligatorio, > 0 |
| `ingresos_mensuales` | DECIMAL(10,2) | Obligatorio, ≥ 0 |
| `gastos_mensuales` | DECIMAL(10,2) | Obligatorio, ≥ 0 |
| `ahorro_mensual` | DECIMAL(10,2) | Calculado: ingresos − gastos |
| `meses_necesarios` | INT | Calculado (ver reglas) |
| `creado_en` | DATETIME | `DEFAULT CURRENT_TIMESTAMP` |

No crees más tablas ni campos. Si hacen falta, pregunta.

### Reglas de cálculo

```
entradaNecesaria = precio_vivienda × 0,20 + precio_vivienda × 0,10   (= precio × 0,30)
ahorro_mensual   = ingresos_mensuales − gastos_mensuales
meses_necesarios = ceil(entradaNecesaria ÷ ahorro_mensual)            (redondeo hacia arriba)
```

- Si `ahorro_mensual` ≤ 0, **no se calcula**: se muestra el mensaje exacto **«No es posible ahorrar con estos datos»** y ese escenario no se guarda.
- Los porcentajes (0,20 de entrada y 0,10 de gastos de compra) se definen **una sola vez** como constantes con nombre (`DOWN_PAYMENT_RATE`, `PURCHASE_COSTS_RATE`), nunca como números sueltos en el código.
- El servidor (`escenarios.php`) **vuelve a calcular** `ahorro_mensual` y `meses_necesarios` antes de guardar. No se fía de los valores que envíe el navegador.

### Casos de prueba de referencia

Usa estos casos para comprobar cualquier tarea que toque el cálculo:

| Caso | Precio | Ingresos | Gastos | Ahorro/mes | Entrada necesaria | Meses esperados |
|---|---|---|---|---|---|---|
| A | 200.000 € | 2.000 € | 1.500 € | 500 € | 60.000 € | **120** |
| B | 150.000 € | 1.800 € | 1.500 € | 300 € | 45.000 € | **150** |
| C | 180.000 € | 2.000 € | 1.300 € | 700 € | 54.000 € | **78** (77,14 redondeado hacia arriba) |
| D | 120.000 € | 1.000 € | 1.200 € | −200 € | — | **«No es posible ahorrar con estos datos»** |

Estadísticas esperadas en el dashboard con A, B y C guardados: **3 escenarios, total 348 meses, media 116 meses**.

---

## 5. Estructura de carpetas

```
/
├── AGENTS.md
├── plan.md
├── SKILLS.md
├── README.md
├── skills/                 ← skills del agente (una carpeta por skill)
├── public/
│   ├── index.html          ← simulador (H1, H2, H3)
│   ├── dashboard.html      ← estadísticas (H4)
│   ├── api/
│   │   └── escenarios.php  ← GET para listar, POST para guardar
│   ├── css/
│   │   └── estilos.css     ← estilos globales y responsive
│   └── js/
│       ├── simulador.js    ← cálculo y comparación
│       └── dashboard.js    ← estadísticas y gráfico con canvas
├── config/
│   └── db.php              ← conexión PDO; lee DB_USER y DB_PASS de variables de entorno
└── sql/
    └── schema.sql          ← crea la base de datos simulador_ahorro y la tabla escenarios
```

- Cada fichero va en su carpeta según este árbol. **No crees ficheros ni carpetas que no estén aquí sin preguntar.**
- `public/api/escenarios.php` responde siempre JSON (`Content-Type: application/json`) con códigos HTTP correctos: 200, 201, 400, 405, 500.

> ✅ **Decisión del equipo (T3, 10/12/2026):** la API vive en `public/api/escenarios.php` para que `php -S localhost:8000 -t public` la sirva en `http://localhost:8000/api/escenarios.php`. `config/` y `sql/` se quedan **fuera** de `public/` para que no sean accesibles desde el navegador. La API carga la conexión con `require __DIR__ . '/../../config/db.php';`. No se usa router ni se cambia el comando de arranque.

---

## 6. Diseño visual

| Uso | Color |
|---|---|
| Fondo | `#F8FAFC` |
| Texto principal | `#0F172A` |
| Principal (botones y enlaces), texto blanco encima | `#2563EB` |
| Error | `#DC2626` |
| Éxito | `#15803D` (antes `#16A34A`, ver nota) |
| Acento (**solo decorativo, nunca para texto**) | `#F59E0B` |

> ✅ **Decisión del equipo (T10, 10/12/2026):** el verde de la ficha (`#16A34A`) solo daba 3,15:1 sobre el fondo y no cumplía el contraste de 4,5:1. Se sustituye por `#15803D` (4,79:1 sobre `#F8FAFC`, 5,02:1 con texto blanco encima).

- Define los colores como variables CSS en `:root` (`--color-bg`, `--color-text`, `--color-primary`, `--color-error`, `--color-success`, `--color-accent`). No escribas códigos de color sueltos en otras reglas.
- **Tipografía:** `font-family: Inter, system-ui, sans-serif;`
- **Mobile-first:** los estilos base son para móvil. El escritorio se añade con `@media (min-width: 768px)`.
- **Botones:** mínimo 44 × 44 px.
- **Formularios:** todos los campos con `<label>` visible asociado (`for`/`id`). Nada de usar solo el placeholder.
- **Tarjetas:** `border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);`
- **Contraste:** todo par texto/fondo debe superar 4,5:1.
- Los mensajes de error usan el color de error y los de éxito el de éxito, siempre con texto, no solo color.

---

## 7. Normas de código y commits

**Código**
- Código y nombres de variables, funciones y archivos **en inglés**. **Comentarios en español.**
- Variables y funciones en `camelCase` (`calculateMonths`, `monthlySavings`).
- Constantes en `UPPER_SNAKE_CASE` (`DOWN_PAYMENT_RATE`).
- Tablas de la base de datos en minúscula y plural (`escenarios`). Los nombres de columna son los del modelo de datos (apartado 4).
- Ficheros en minúscula, con guion si hace falta (`dashboard-stats.js`).
- JavaScript: `const`/`let` (nunca `var`), `addEventListener` (nunca `onclick` en el HTML), `fetch` con `async/await`.
- PHP: `declare(strict_types=1);` al inicio de cada fichero. Solo PDO con sentencias preparadas.

**Git**
- Commits con **Conventional Commits** en español, indicando la tarea del plan:
  - `feat: añade cálculo de meses (T4)`
  - `fix: corrige redondeo de meses (T5)`
  - Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.
- Rama `main` y **una rama por funcionalidad** (`feat/calculo-meses`, `feat/dashboard`…). Trabaja en la rama que indique el equipo. **No hagas merge a `main` ni `push --force`**: eso lo hace el equipo.

---

## 8. Comandos

| Acción | Comando |
|---|---|
| Instalar dependencias | No hay. El proyecto no usa gestor de paquetes. |
| Crear la base de datos | `mysql -u root -p < sql/schema.sql` |
| Configurar la conexión | Definir las variables de entorno `DB_USER` y `DB_PASS` (p. ej. `export DB_USER=usuario DB_PASS=clave` en Linux/macOS, o `$env:DB_USER="usuario"` en PowerShell). **Nunca escribirlas en el código.** |
| Arrancar la aplicación | `php -S localhost:8000 -t public` |
| Compilar | No aplica. No hay paso de compilación. |
| Comprobar sintaxis PHP | `php -l public/api/escenarios.php` y `php -l config/db.php` |
| Probar la API: listar | `curl -s http://localhost:8000/api/escenarios.php` |
| Probar la API: guardar | `curl -s -X POST -H "Content-Type: application/json" -d '{"nombre":"Caso A","precio_vivienda":200000,"ingresos_mensuales":2000,"gastos_mensuales":1500}' http://localhost:8000/api/escenarios.php` |
| Ver los datos guardados | `mysql -u root -p -e "SELECT * FROM simulador_ahorro.escenarios;"` |
| Probar en el navegador | Abrir `http://localhost:8000` y `http://localhost:8000/dashboard.html` |

Usa **exactamente** estos comandos para comprobar cada tarea.

---

## 9. Prohibido

- Escribir contraseñas, usuarios de base de datos o claves en el código o subirlos al repositorio. Se leen con `getenv('DB_USER')` y `getenv('DB_PASS')`.
- Usar datos reales de personas en las pruebas. Solo escenarios inventados, como los casos A–D.
- Construir consultas SQL concatenando texto. **Siempre sentencias preparadas con PDO.**
- Mostrar al usuario errores técnicos de PHP o MySQL. La API devuelve un mensaje genérico (`{"error": "No se ha podido completar la operación"}`) y el detalle solo se registra con `error_log()`.
- Instalar o enlazar librerías externas (JS, CSS o PHP) sin consultarlo con el equipo. Esto incluye CDNs.
- Implementar cualquier cosa del apartado 2 (fuera de alcance).
- Usar `innerHTML` con datos que vengan del usuario o de la base de datos. Usa `textContent`, para evitar XSS.
- Borrar o saltarse comprobaciones para que una tarea "pase".

---

## 10. Definición de terminado

Una tarea está terminada **solo si se cumplen todas las condiciones que le afectan**:

| Condición | Cómo se comprueba |
|---|---|
| El cálculo de meses es correcto | Se introducen los casos A, B, C y D (apartado 4) y el resultado coincide exactamente. |
| Funciona en móvil y ordenador | DevTools del navegador a 375 px (móvil) y a 1280 px (ordenador): todo es visible y usable, sin scroll horizontal. |
| Guarda y recupera escenarios | Se guardan 2 escenarios, se recarga la página y aparecen en la lista. |
| El dashboard muestra estadísticas correctas | Con los casos A, B y C guardados se ven 3 escenarios, total 348 meses y media 116 meses. |
| El contraste cumple la norma | Cada par texto/fondo supera 4,5:1 en WebAIM Contrast Checker. |
| No hay errores en consola | Consola del navegador (F12) abierta mientras se recorren todas las pantallas: ningún error en rojo. |
| El PHP no tiene errores de sintaxis | `php -l` sobre cada fichero PHP tocado devuelve `No syntax errors detected`. |
| Está en el repositorio | `git log --oneline` muestra un commit `feat:` o `fix:` para la tarea. |

---

## 11. Reglas de trabajo del agente

1. **Una tarea cada vez.** Lee `plan.md` y trabaja solo en la **primera tarea sin marcar** (`- [ ]`). No adelantes trabajo de otras tareas.
2. **Explica antes de programar.** Antes de tocar código, escribe en 2–3 frases qué vas a hacer y qué ficheros vas a crear o modificar. Espera a que el equipo lo confirme.
3. **Comprueba la tarea al acabar:**
   - ejecuta `php -l` sobre cada fichero PHP creado o modificado;
   - arranca la aplicación con `php -S localhost:8000 -t public`;
   - si la tarea toca la API, pruébala con los comandos `curl` del apartado 8;
   - si toca la base de datos, comprueba los datos con el comando `mysql` del apartado 8;
   - si toca el cálculo, verifica los casos A, B, C y D del apartado 4;
   - verifica el criterio de aceptación de la tarea en `plan.md`.

   Si alguna comprobación falla, la tarea **no está terminada**.
4. **Comprueba que no has roto nada.** Repite las comprobaciones de **todas las tareas ya marcadas** en `plan.md` que puedan verse afectadas, y siempre los casos A–D si existe el cálculo.
5. **Marca solo si todo pasa.** Cambia la casilla a `- [x]` en `plan.md` y añade debajo una línea:
   `  - Comprobado: <qué has comprobado y con qué comando o caso>.`
6. **Un commit por tarea**, con el formato del apartado 7. Incluye en el mismo commit el código y el cambio de `plan.md`.
7. **Máximo 3 intentos.** Si algo falla y no lo resuelves en 3 intentos, para, **no marques la tarea** y explica el problema: qué falla, qué has probado y qué crees que lo causa.
8. **Si no está escrito, pregunta.** Si algo no está en `AGENTS.md` ni en `plan.md`, pregunta antes de decidirlo.
9. **Nada de dependencias nuevas.** No instales librerías ni cambies tecnologías o versiones sin permiso del equipo.
10. **Comprobaciones visuales:** lo que no puedas comprobar tú (DevTools a 375/1280 px, contraste, consola del navegador), indícalo como **«Pendiente de verificar por el equipo»** en la línea de comprobación. No lo des por comprobado.
11. **No modifiques `AGENTS.md`.** Solo lo cambia el equipo. Si crees que falta una regla, propónla en tu respuesta.
12. **Usa las skills** del apartado 12 cuando la tarea lo indique.

---

## 12. Skills

Las skills están en `skills/`, una carpeta por skill con su `SKILL.md`. Cárgalas solo cuando la tarea lo requiera.

| Skill | Cuándo usarla |
|---|---|
| `verificar-calculo` (propia, `skills/verificar-calculo/SKILL.md`) | En toda tarea que cree o cambie el cálculo, guarde escenarios o muestre estadísticas (T8, T9, T10, T12, T13, T15) y al repetir comprobaciones de tareas anteriores. Usa los casos A–D. |
| `accessibility-review` (de terceros: plugin `design` de Anthropic, revisada; `skills/accessibility-review/SKILL.md`) | En T17 y T18, y al revisar cualquier pantalla nueva. Las reglas del apartado 6 mandan sobre la guía general (contraste > 4,5:1 en todo el texto). |
| `revision-seguridad` (propia, `skills/revision-seguridad/SKILL.md`) | En T6, T7, T8, T13, T14 y T19, y siempre que se toque PHP o se pinten datos en el HTML. Comprueba el apartado 9 con comandos. |

El detalle y el efecto de cada skill se documentan en `SKILLS.md`.

---

## 13. Historial de reglas añadidas

Cuando el agente se equivoque por algo que no estaba claro, el equipo añade aquí la regla nueva y el motivo, en un commit `docs:`.

| Fecha | Regla añadida | Motivo (qué falló) |
|---|---|---|
| — | — | — |
