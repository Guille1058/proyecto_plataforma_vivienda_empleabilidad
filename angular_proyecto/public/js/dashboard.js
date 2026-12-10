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
}

if (typeof document !== 'undefined' && document.getElementById('stats-list')) {
  loadDashboard();
}
