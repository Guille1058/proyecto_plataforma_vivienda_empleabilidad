---
name: accessibility-review
description: Run a WCAG 2.1 AA accessibility audit on a design or page. Trigger with "audit accessibility", "check a11y", "is this accessible?", or when reviewing a design for color contrast, keyboard navigation, touch target size, or screen reader behavior before handoff.
argument-hint: "<Figma URL, URL, or description>"
---

# /accessibility-review

> **Origen (nota del equipo Vivienda):** skill de terceros, copiada del plugin `design` v1.2.0 de Anthropic para Claude Code (`skills/accessibility-review/SKILL.md`). Revisada por el equipo el 10/12/2026: solo contiene instrucciones, no ejecuta scripts ni descarga nada. El texto original está sin cambios salvo esta nota y la sección «Adaptación al Simulador de ahorro» del final. La referencia a `CONNECTORS.md` no aplica: ese fichero no está en este repositorio.

> If you see unfamiliar placeholders or need to check which tools are connected, see [CONNECTORS.md](../../CONNECTORS.md).

Audit a design or page for WCAG 2.1 AA accessibility compliance.

## Usage

```
/accessibility-review $ARGUMENTS
```

Audit for accessibility: @$1

## WCAG 2.1 AA Quick Reference

### Perceivable
- **1.1.1** Non-text content has alt text
- **1.3.1** Info and structure conveyed semantically
- **1.4.3** Contrast ratio >= 4.5:1 (normal text), >= 3:1 (large text)
- **1.4.11** Non-text contrast >= 3:1 (UI components, graphics)

### Operable
- **2.1.1** All functionality available via keyboard
- **2.4.3** Logical focus order
- **2.4.7** Visible focus indicator
- **2.5.5** Touch target >= 44x44 CSS pixels

### Understandable
- **3.2.1** Predictable on focus (no unexpected changes)
- **3.3.1** Error identification (describe the error)
- **3.3.2** Labels or instructions for inputs

### Robust
- **4.1.2** Name, role, value for all UI components

## Common Issues

1. Insufficient color contrast
2. Missing form labels
3. No keyboard access to interactive elements
4. Missing alt text on meaningful images
5. Focus traps in modals
6. Missing ARIA landmarks
7. Auto-playing media without controls
8. Time limits without extension options

## Testing Approach

1. Automated scan (catches ~30% of issues)
2. Keyboard-only navigation
3. Screen reader testing (VoiceOver, NVDA)
4. Color contrast verification
5. Zoom to 200% — does layout break?

## Output

```markdown
## Accessibility Audit: [Design/Page Name]
**Standard:** WCAG 2.1 AA | **Date:** [Date]

### Summary
**Issues found:** [X] | **Critical:** [X] | **Major:** [X] | **Minor:** [X]

### Findings

#### Perceivable
| # | Issue | WCAG Criterion | Severity | Recommendation |
|---|-------|---------------|----------|----------------|
| 1 | [Issue] | [1.4.3 Contrast] | 🔴 Critical | [Fix] |

#### Operable
| # | Issue | WCAG Criterion | Severity | Recommendation |
|---|-------|---------------|----------|----------------|
| 1 | [Issue] | [2.1.1 Keyboard] | 🟡 Major | [Fix] |

#### Understandable
| # | Issue | WCAG Criterion | Severity | Recommendation |
|---|-------|---------------|----------|----------------|
| 1 | [Issue] | [3.3.2 Labels] | 🟢 Minor | [Fix] |

#### Robust
| # | Issue | WCAG Criterion | Severity | Recommendation |
|---|-------|---------------|----------|----------------|
| 1 | [Issue] | [4.1.2 Name, Role, Value] | 🟡 Major | [Fix] |

### Color Contrast Check
| Element | Foreground | Background | Ratio | Required | Pass? |
|---------|-----------|------------|-------|----------|-------|
| [Body text] | [color] | [color] | [X]:1 | 4.5:1 | ✅/❌ |

### Keyboard Navigation
| Element | Tab Order | Enter/Space | Escape | Arrow Keys |
|---------|-----------|-------------|--------|------------|
| [Element] | [Order] | [Behavior] | [Behavior] | [Behavior] |

### Screen Reader
| Element | Announced As | Issue |
|---------|-------------|-------|
| [Element] | [What SR says] | [Problem if any] |

### Priority Fixes
1. **[Critical fix]** — Affects [who] and blocks [what]
2. **[Major fix]** — Improves [what] for [who]
3. **[Minor fix]** — Nice to have
```

## If Connectors Available

If **~~design tool** is connected:
- Inspect color values, font sizes, and touch targets directly from Figma
- Check component ARIA roles and keyboard behavior in the design spec

If **~~project tracker** is connected:
- Create tickets for each accessibility finding with severity and WCAG criterion
- Link findings to existing accessibility remediation epics

## Tips

1. **Start with contrast and keyboard** — These catch the most common and impactful issues.
2. **Test with real assistive technology** — My audit is a great start, but manual testing with VoiceOver/NVDA catches things I can't.
3. **Prioritize by impact** — Fix issues that block users first, polish later.

---

## Adaptación al Simulador de ahorro (añadido por el equipo)

Cuándo usarla: en **T17** y **T18**, y al revisar cualquier pantalla nueva (`index.html`, `dashboard.html`).

Reglas del proyecto que manda sobre la guía general (AGENTS.md, apartado 6):

- Contraste **> 4,5:1 en todo par texto/fondo**, también en texto grande (más estricto que el 3:1 de WCAG para texto grande).
- Pares a comprobar: texto `#0F172A` sobre fondo `#F8FAFC`; blanco sobre principal `#2563EB`; enlace `#2563EB` sobre fondo; error `#DC2626` y éxito `#16A34A` sobre fondo. El acento `#F59E0B` nunca lleva texto.
- Botones de mínimo 44 × 44 px; `<label>` visible con `for`/`id` en cada campo (no solo placeholder); errores y éxitos con texto, no solo color.
- Comprobar a 375 px y 1280 px sin scroll horizontal, y con zoom al 200 %.
- El `<canvas>` del dashboard necesita una alternativa en texto (p. ej. `aria-label` o los mismos datos en una tabla o lista).
- No hay Figma ni gestor de tareas conectados: ignora la sección «If Connectors Available».

Comprobaciones que el agente puede hacer desde terminal:

```bash
# Campos sin label asociado: cada id de input debe aparecer en un for=
grep -o 'id="[^"]*"' public/*.html
grep -o 'for="[^"]*"' public/*.html
# Colores escritos a mano: solo deben salir las líneas del bloque :root
grep -nE "#[0-9A-Fa-f]{3,6}\b" public/css/estilos.css
```

Lo que requiere navegador (teclado, lector de pantalla, DevTools, WebAIM) se anota como «Pendiente de verificar por el equipo». El informe se resume en la línea «Comprobado» de `plan.md` y su efecto en `SKILLS.md`.
