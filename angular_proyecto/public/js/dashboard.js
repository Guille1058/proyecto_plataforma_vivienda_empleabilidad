// Dashboard de escenarios guardados (H4).
// Usa de simulador.js (cargado antes): fetchSavedScenarios, SAVED_EMPTY_MESSAGE y SAVED_LOAD_ERROR.

const averageFormatter = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/**
 * Calcula las estadísticas de los escenarios guardados.
 * Devuelve { count, totalMonths, averageMonths }; averageMonths es null si no hay escenarios.
 */
function calculateDashboardStats(scenarios) {
  const count = scenarios.length;
  const totalMonths = scenarios.reduce((sum, row) => sum + Number(row.meses_necesarios), 0);
  const averageMonths = count === 0 ? null : totalMonths / count;

  return { count, totalMonths, averageMonths };
}

/**
 * Texto de un número de meses: «348 meses», «1 mes», «116,3 meses» (media con un decimal como máximo).
 */
function formatMonthsCount(months) {
  return months === 1 ? '1 mes' : `${averageFormatter.format(months)} meses`;
}

// ---------------------------------------------------------------------------
// Gráfico de barras con <canvas> nativo (T16). Sin librerías.
// ---------------------------------------------------------------------------

const CHART_HEIGHT = 300;  // alto del gráfico en px CSS
const CHART_PADDING = { top: 28, right: 8, bottom: 36, left: 8 }; // hueco para valores y nombres
const BAR_GAP_RATIO = 0.3; // parte de cada hueco que queda libre entre barras
const CHART_FONT_SIZE = 14;

/**
 * Calcula la posición de cada barra. Función pura (se puede probar sin navegador).
 * La altura de cada barra es proporcional a su valor; la más alta ocupa todo el alto útil.
 */
function computeBarLayout(values, width, height, padding = CHART_PADDING) {
  if (values.length === 0) {
    return [];
  }

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(...values);
  const slotWidth = plotWidth / values.length;
  const barWidth = slotWidth * (1 - BAR_GAP_RATIO);

  return values.map((value, index) => {
    const barHeight = maxValue > 0 ? (value / maxValue) * plotHeight : 0;
    return {
      value,
      x: padding.left + index * slotWidth + (slotWidth - barWidth) / 2,
      y: padding.top + plotHeight - barHeight,
      width: barWidth,
      height: barHeight,
    };
  });
}

/**
 * Recorta un texto con «…» para que quepa en maxWidth px.
 */
function fitText(context, text, maxWidth) {
  if (context.measureText(text).width <= maxWidth) {
    return text;
  }
  let fitted = text;
  while (fitted.length > 0 && context.measureText(`${fitted}…`).width > maxWidth) {
    fitted = fitted.slice(0, -1);
  }
  return `${fitted}…`;
}

// Escenarios del gráfico, para redibujarlo al cambiar el ancho de la ventana
let chartScenarios = [];

/**
 * Dibuja el gráfico: una barra por escenario con sus meses encima y su nombre debajo.
 * Los colores salen de las variables CSS de :root (no hay códigos de color en el JS).
 */
function drawMonthsChart(canvas, scenarios) {
  const width = canvas.parentElement.clientWidth;
  const pixelRatio = window.devicePixelRatio || 1;

  // Tamaño real en píxeles del dispositivo para que el gráfico se vea nítido
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(CHART_HEIGHT * pixelRatio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${CHART_HEIGHT}px`;

  const context = canvas.getContext('2d');
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, width, CHART_HEIGHT);

  const rootStyles = getComputedStyle(document.documentElement);
  const barColor = rootStyles.getPropertyValue('--color-primary').trim();
  const textColor = rootStyles.getPropertyValue('--color-text').trim();
  const fontFamily = getComputedStyle(document.body).fontFamily;

  const bars = computeBarLayout(
    scenarios.map((row) => Number(row.meses_necesarios)),
    width,
    CHART_HEIGHT,
  );
  const baselineY = CHART_HEIGHT - CHART_PADDING.bottom;

  context.font = `600 ${CHART_FONT_SIZE}px ${fontFamily}`;
  context.textAlign = 'center';

  bars.forEach((bar, index) => {
    const centerX = bar.x + bar.width / 2;

    context.fillStyle = barColor;
    context.fillRect(bar.x, bar.y, bar.width, bar.height);

    context.fillStyle = textColor;
    context.textBaseline = 'bottom';
    context.fillText(String(bar.value), centerX, bar.y - 4);

    context.textBaseline = 'top';
    const slotWidth = (width - CHART_PADDING.left - CHART_PADDING.right) / bars.length;
    context.fillText(fitText(context, String(scenarios[index].nombre), slotWidth - 4), centerX, baselineY + 8);
  });

  // Línea base del eje
  context.strokeStyle = textColor;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(CHART_PADDING.left, baselineY + 0.5);
  context.lineTo(width - CHART_PADDING.right, baselineY + 0.5);
  context.stroke();
}

/**
 * Texto alternativo del gráfico para lectores de pantalla, con todos los datos.
 */
function buildChartDescription(scenarios) {
  const items = scenarios.map((row) => `${String(row.nombre)}: ${formatMonthsCount(Number(row.meses_necesarios))}`);
  return `Gráfico de barras de meses necesarios por escenario. ${items.join('; ')}.`;
}

/**
 * Muestra la sección del gráfico y lo dibuja (orden de guardado: el más antiguo a la izquierda).
 */
function renderChart(scenarios) {
  const section = document.getElementById('chart-section');
  const canvas = document.getElementById('months-chart');

  // La API devuelve los más recientes primero; el gráfico va en orden de guardado
  chartScenarios = [...scenarios].reverse();

  section.hidden = chartScenarios.length === 0;
  if (chartScenarios.length === 0) {
    return;
  }

  canvas.setAttribute('aria-label', buildChartDescription(chartScenarios));
  drawMonthsChart(canvas, chartScenarios);
}

/**
 * Carga los escenarios y pinta las estadísticas. Solo textContent.
 */
async function loadDashboard() {
  const status = document.getElementById('stats-status');
  const statsList = document.getElementById('stats-list');

  const result = await fetchSavedScenarios();

  status.classList.toggle('saved__status--error', !result.ok);

  if (!result.ok) {
    statsList.hidden = true;
    status.textContent = SAVED_LOAD_ERROR;
    status.hidden = false;
    return;
  }

  if (result.scenarios.length === 0) {
    statsList.hidden = true;
    status.textContent = `${SAVED_EMPTY_MESSAGE} Guarda alguno en el simulador para ver tus estadísticas.`;
    status.hidden = false;
    return;
  }

  const stats = calculateDashboardStats(result.scenarios);

  document.getElementById('stat-count').textContent = String(stats.count);
  document.getElementById('stat-total-months').textContent = formatMonthsCount(stats.totalMonths);
  document.getElementById('stat-average-months').textContent = formatMonthsCount(stats.averageMonths);

  status.textContent = '';
  status.hidden = true;
  statsList.hidden = false;

  renderChart(result.scenarios);
}

if (typeof document !== 'undefined' && document.getElementById('stats-list')) {
  loadDashboard();

  // El canvas tiene un ancho fijo en píxeles: se redibuja si cambia el ancho disponible
  window.addEventListener('resize', () => {
    if (chartScenarios.length > 0) {
      drawMonthsChart(document.getElementById('months-chart'), chartScenarios);
    }
  });
}
