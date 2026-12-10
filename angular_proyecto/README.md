# Simulador de ahorro para la entrada

Aplicación web que calcula cuántos meses tardarías en reunir la entrada y los gastos de compra de tu primera vivienda en España. Introduces el precio de la vivienda, tus ingresos y tus gastos mensuales, y la aplicación te dice cuánto tiempo necesitas. Puedes comparar dos escenarios, guardarlos en una base de datos y ver estadísticas en un dashboard.

**Equipo Vivienda:** Hugo Martínez, Guillermo Cuaresma, Ignacio Mazas e Ismael Manrique.

## Cómo calcula

```
entrada necesaria = precio × 0,20 (entrada) + precio × 0,10 (gastos de compra)
ahorro mensual    = ingresos − gastos
meses necesarios  = entrada necesaria ÷ ahorro mensual, redondeado hacia arriba
```

Si el ahorro mensual es 0 o negativo, la aplicación muestra «No es posible ahorrar con estos datos» y ese escenario no se puede guardar. El servidor vuelve a calcular el ahorro y los meses antes de guardar; no se fía de lo que envíe el navegador.

## Requisitos

| Herramienta | Versión del proyecto | Versión con la que se ha probado |
|---|---|---|
| PHP con la extensión PDO MySQL | 8.5 | 8.2.12 (XAMPP) |
| MySQL | 8.4 LTS | MariaDB 10.4.32 (XAMPP) |
| Navegador | Chrome, Firefox o Edge actual | Google Chrome |

No hace falta instalar nada más: no hay npm, Composer ni librerías externas. Si usas XAMPP en Linux, los programas están en `/opt/lampp/bin/` (por ejemplo `/opt/lampp/bin/php` y `/opt/lampp/bin/mysql`).

## Instalación y arranque

Todos los comandos se ejecutan desde la carpeta del proyecto (`angular_proyecto/`, donde están este README y la carpeta `public/`).

1. **Descarga el código.**

   ```bash
   git clone https://github.com/Guille1058/proyecto_plataforma_vivienda_empleabilidad.git
   cd proyecto_plataforma_vivienda_empleabilidad/angular_proyecto
   ```

   Mientras el equipo no fusione el trabajo en `main`, el código está en la rama `feat/estructura-inicial` (`git checkout feat/estructura-inicial`).

2. **Crea la base de datos** `simulador_ahorro` con su tabla `escenarios`. Si tu usuario `root` no tiene contraseña, pulsa Intro cuando la pida. Se puede repetir sin perder datos.

   ```bash
   mysql -u root -p < sql/schema.sql
   ```

3. **Configura la conexión** con variables de entorno. El usuario y la contraseña nunca se escriben en el código.

   ```bash
   # Linux o macOS (en la misma terminal en la que arrancarás la aplicación)
   export DB_USER=usuario DB_PASS=clave
   ```

   ```powershell
   # Windows (PowerShell)
   $env:DB_USER="usuario"; $env:DB_PASS="clave"
   ```

   Con el XAMPP de clase, el usuario es `root` y la contraseña va vacía: `export DB_USER=root DB_PASS=`.

4. **Arranca la aplicación.**

   ```bash
   php -S localhost:8000 -t public
   ```

5. **Abre el navegador** en http://localhost:8000 (simulador) y http://localhost:8000/dashboard.html (dashboard).

Para pararla, pulsa `Ctrl+C` en la terminal. Solo la carpeta `public/` es accesible desde el navegador: `config/` y `sql/` quedan fuera.

## Comprobar que funciona

Con la aplicación arrancada, en otra terminal:

| Qué | Comando |
|---|---|
| Comprobar la sintaxis de PHP | `php -l public/api/escenarios.php` y `php -l config/db.php` |
| Listar los escenarios guardados | `curl -s http://localhost:8000/api/escenarios.php` |
| Guardar un escenario | `curl -s -X POST -H "Content-Type: application/json" -d '{"nombre":"Caso A","precio_vivienda":200000,"ingresos_mensuales":2000,"gastos_mensuales":1500}' http://localhost:8000/api/escenarios.php` |
| Ver los datos en la base de datos | `mysql -u root -p -e "SELECT * FROM simulador_ahorro.escenarios;"` |

Casos de prueba (datos inventados) para comprobar el cálculo en el formulario:

| Caso | Precio | Ingresos | Gastos | Resultado esperado |
|---|---|---|---|---|
| A | 200.000 € | 2.000 € | 1.500 € | 120 meses |
| B | 150.000 € | 1.800 € | 1.500 € | 150 meses |
| C | 180.000 € | 2.000 € | 1.300 € | 78 meses |
| D | 120.000 € | 1.000 € | 1.200 € | «No es posible ahorrar con estos datos» |

Con A, B y C guardados, el dashboard muestra 3 escenarios, 348 meses en total y una media de 116 meses.

## Uso

- **Simulador** (`index.html`): rellena el precio, los ingresos y los gastos y pulsa «Calcular».
  - **Comparar:** pulsa «Añadir a la comparación» en dos resultados para verlos lado a lado; el que necesita menos meses aparece como «Más realista».
  - **Guardar:** escribe un nombre y pulsa «Guardar escenario». Los escenarios guardados aparecen abajo, en «Escenarios guardados», y siguen ahí al recargar la página.
- **Dashboard** (`dashboard.html`): número de escenarios guardados, total y media de meses, y un gráfico de barras con los meses de cada escenario.

La aplicación está pensada primero para el móvil y se adapta al ordenador a partir de 768 px de ancho.

## API

`public/api/escenarios.php` responde siempre en JSON.

| Petición | Respuesta |
|---|---|
| `GET /api/escenarios.php` | 200 con la lista de escenarios, los más recientes primero |
| `POST /api/escenarios.php` con `nombre`, `precio_vivienda`, `ingresos_mensuales` y `gastos_mensuales` | 201 con el escenario guardado (incluye `ahorro_mensual`, `meses_necesarios` e `id`) |
| Datos no válidos o sin ahorro | 400 con `{"error": "<motivo>"}` |
| Otro método (DELETE, PUT…) | 405 |
| Fallo del servidor o de la base de datos | 500 con `{"error": "No se ha podido completar la operación"}`; el detalle solo va al log del servidor |

## Estructura

```
angular_proyecto/
├── CLAUDE.md               ← instrucciones del agente de IA (el AGENTS.md del enunciado)
├── plan.md                 ← plan de tareas T1–T20 con lo comprobado en cada una
├── SKILLS.md               ← skills del agente y su efecto
├── README.md
├── skills/                 ← una carpeta por skill, con su SKILL.md
├── public/                 ← lo único que sirve php -S
│   ├── index.html          ← simulador, comparación y escenarios guardados
│   ├── dashboard.html      ← estadísticas y gráfico
│   ├── api/escenarios.php  ← GET para listar, POST para guardar
│   ├── css/estilos.css
│   └── js/
│       ├── simulador.js    ← cálculo, validación, comparación y guardado
│       └── dashboard.js    ← estadísticas y gráfico con <canvas>
├── config/db.php           ← conexión PDO; lee DB_USER y DB_PASS del entorno
└── sql/schema.sql          ← crea la base de datos y la tabla escenarios
```

La carpeta contiene también ficheros de un proyecto Angular creado al principio (`src/`, `angular.json`, `package.json`, `node_modules/`, `tsconfig*.json`…). **La aplicación no los usa**: no hace falta `npm install` ni `ng serve`.

## Documentación del proyecto

- [CLAUDE.md](CLAUDE.md): reglas del proyecto para el agente (tecnologías, modelo de datos, diseño, normas y comandos).
- [plan.md](plan.md): las tareas en orden, con el criterio de aceptación y lo comprobado en cada una.
- [SKILLS.md](SKILLS.md): las skills del agente, cuándo se usan y qué efecto tuvieron.
