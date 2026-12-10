# Skills del agente

El agente de IA (Claude Code) usa tres skills durante el desarrollo. Cada una está en `skills/<nombre>/SKILL.md` y la tabla del apartado 12 de [CLAUDE.md](CLAUDE.md) indica en qué tareas se carga. Una skill es una lista de instrucciones y comandos: el agente la lee cuando la tarea lo pide y sigue sus pasos para comprobar el trabajo siempre de la misma forma.

| Skill | Origen | Para qué sirve | Tareas |
|---|---|---|---|
| `verificar-calculo` | Propia (T4) | Comprobar el cálculo de meses con los casos A–D en el navegador, la API y MySQL | T8, T9, T10, T12, T13, T15 y repeticiones de pruebas |
| `accessibility-review` | De terceros, adaptada (T4b) | Revisar contraste, foco, etiquetas, tamaño de botones y diseño responsive | T10 (pantalla nueva), T17, T18 |
| `revision-seguridad` | Propia (T4b) | Comprobar con comandos las prohibiciones de seguridad del apartado 9 | T6, T7, T8, T13, T14, T19 |

Los detalles de cada comprobación están en la línea «Comprobado» de cada tarea en [plan.md](plan.md).

## verificar-calculo

**Origen:** escrita por el equipo con el agente en T4, a partir del modelo de datos y los casos de prueba del apartado 4 de CLAUDE.md.

**Qué hace:** fija los resultados esperados y cómo comprobarlos en cada capa.
- Casos A, B, C y D: 120, 150 y 78 meses, y el mensaje «No es posible ahorrar con estos datos».
- Comparación de 200.000 € ahorrando 300 o 500 € al mes: 200 y 120 meses.
- Dashboard con A, B y C: 3 escenarios, 348 meses y media de 116.
- Pasos para la consola del navegador, el formulario, la API con `curl` y MySQL, incluido un caso «trampa» en el que el navegador envía unos meses falsos.

**Efecto real:**
- **T4:** antes de usarla se probó su `grep` de porcentajes escritos a mano, que detectó un `0.10` suelto en un fichero de prueba.
- **T8 (API):** A, B y C se guardaron con 120, 150 y 78 meses, y D se rechazó sin crear fila. En el caso trampa (`meses_necesarios: 1`, `ahorro_mensual: 9999`) el servidor guardó 500 € y 120 meses: confirmó que la API recalcula y no se fía del navegador.
- **T9 (JavaScript):** A–D correctos y 20.000 casos aleatorios idénticos a un cálculo exacto en Python, sin diferencias de redondeo.
- **T10, T12, T13 y T15:** los mismos casos en el formulario, la comparación (200 y 120 meses), el guardado (2 filas en MySQL) y el dashboard (3 / 348 / 116).
- **En todas las tareas posteriores** se repitieron estos casos para comprobar que no se había roto nada.

No encontró errores de cálculo. Su efecto fue comprobar siempre con los mismos datos y en todas las capas, de modo que un fallo en cualquiera de ellas se habría visto.

## accessibility-review

**Origen:** skill de terceros, copiada del plugin `design` v1.2.0 de Anthropic para Claude Code. El equipo la leyó entera en T4b: solo contiene instrucciones, no ejecuta scripts ni descarga nada.
- Se añadió una nota de origen y una sección final, «Adaptación al Simulador de ahorro», con las reglas del apartado 6 que mandan sobre la guía general: contraste de más de 4,5:1 en todo el texto, botones de 44 × 44 px, `<label>` en todos los campos y alternativa en texto para el `<canvas>`.
- Tras el cambio de color de T10, se actualizó el color de éxito que lista.

**Qué hace:** guía de WCAG 2.1 AA con los pares de color del proyecto que hay que comprobar, comandos `grep` para encontrar campos sin etiqueta y colores escritos fuera de `:root`, y la lista de lo que solo se puede comprobar con un navegador.

**Efecto real:**
- **T10:** al comprobar los pares de color que lista la skill, el verde de éxito de la ficha (`#16A34A`) daba solo 3,15:1 sobre el fondo. El equipo lo cambió por `#15803D` (4,79:1) y la decisión quedó anotada en el apartado 6 de CLAUDE.md.
- **T17:** las dos páginas se midieron a 375, 640 (equivale a 1280 px con zoom al 200 %) y 1280 px.
  - Sin scroll horizontal y todos los botones y enlaces de al menos 44 px.
  - Las tarjetas tienen 12 px de radio y la sombra del apartado 6.
- **T18:** la auditoría con teclado encontró un fallo real: al pulsar con Enter «Añadir a la comparación», «Guardar escenario» o «Vaciar comparación», el foco volvía al principio de la página.
  - Se corrigió usando `aria-disabled` en lugar de `disabled` y llevando el foco a un sitio útil al vaciar la comparación.
  - Además se marcaron como `required` los campos obligatorios y se dio nombre accesible a las secciones de resultado y comparación.
  - El contraste de todos los textos visibles quedó entre 4,83:1 y 17,85:1.

**Pendiente del equipo:** la prueba con un lector de pantalla real (NVDA o VoiceOver) y la comprobación en WebAIM Contrast Checker, que el agente no puede hacer.

## revision-seguridad

**Origen:** escrita por el equipo con el agente en T4b, a partir del apartado 9 (Prohibido) de CLAUDE.md.

**Qué hace:** seis puntos, cada uno con su comando:
1. SQL solo con sentencias preparadas.
2. Credenciales solo con `getenv`.
3. Sin `innerHTML` con datos.
4. Errores genéricos al usuario, con una prueba real con credenciales falsas.
5. `strict_types` y `php -l`.
6. Validación de la entrada (400 y 405), prueba de inyección SQL y sin librerías externas.

**Efecto real:**
- **T4b:** al probar la skill antes de usarla, sus `grep` sobre carpetas no buscaban dentro de las subcarpetas (les faltaba `-r`). Se corrigió en la propia skill.
- **T6:** con credenciales falsas la conexión devuelve «No se ha podido completar la operación» y el detalle técnico (`SQLSTATE 1045`) solo va al log.
- **T7 y T8:**
  - Una inyección SQL en el nombre se guardó como texto y la tabla siguió intacta.
  - Los datos no válidos dieron 400 y los métodos no permitidos, 405.
  - El servidor nunca muestra errores técnicos.
- **T13 y T14:** un nombre con HTML (`<img src=x onerror=…>`) se mostró como texto, sin ejecutarse, en el mensaje de guardado (T13) y en la lista de escenarios guardados (T14).
- **T19 (revisión final, los seis puntos):** sin hallazgos.
  - Además se comprobó que `display_errors` está apagado y que ninguna respuesta contiene rutas ni mensajes de MySQL.
  - `config/`, `sql/` y `.git` no son accesibles desde el navegador.
  - La consola de las dos pantallas no da errores.

Aparte de la corrección de sus propios comandos en T4b, no detectó fallos en el código. Su efecto fue confirmar con pruebas, y no solo leyendo el código, que se cumplen las prohibiciones del apartado 9 cada vez que se tocaba PHP o se pintaban datos en la página.
