// Cálculo del simulador de ahorro (AGENTS.md, apartado 4).
// Mismas reglas que el servidor (public/api/escenarios.php), que vuelve a calcular antes de guardar.

// Únicos lugares del frontend con estos porcentajes
const DOWN_PAYMENT_RATE = 0.20;    // entrada
const PURCHASE_COSTS_RATE = 0.10;  // gastos de compra

// Mensaje exacto cuando no se puede ahorrar
const NO_SAVINGS_MESSAGE = 'No es posible ahorrar con estos datos';

/**
 * Redondea un importe a céntimos.
 */
function roundToCents(amount) {
  return Math.round(amount * 100) / 100;
}

/**
 * Ahorro mensual = ingresos − gastos, redondeado a céntimos.
 */
function calculateMonthlySavings(monthlyIncome, monthlyExpenses) {
  return roundToCents(monthlyIncome - monthlyExpenses);
}

/**
 * Entrada necesaria = precio × entrada + precio × gastos de compra, redondeada a céntimos.
 */
function calculateRequiredDownPayment(housePrice) {
  return roundToCents(housePrice * DOWN_PAYMENT_RATE + housePrice * PURCHASE_COSTS_RATE);
}

/**
 * Meses necesarios para reunir la entrada, redondeados hacia arriba.
 * Devuelve null si el ahorro mensual es 0 o negativo: entonces se muestra NO_SAVINGS_MESSAGE.
 */
function calculateMonths(housePrice, monthlyIncome, monthlyExpenses) {
  const monthlySavings = calculateMonthlySavings(monthlyIncome, monthlyExpenses);

  if (monthlySavings <= 0) {
    return null;
  }

  const requiredDownPayment = calculateRequiredDownPayment(housePrice);

  // El cociente se redondea a 6 decimales antes de ceil para evitar errores de coma flotante
  // (p. ej. 120,0000000001 daría 121 en vez de 120)
  const exactMonths = Math.round((requiredDownPayment / monthlySavings) * 1e6) / 1e6;

  return Math.ceil(exactMonths);
}

// ---------------------------------------------------------------------------
// Interfaz del simulador (H1): lee el formulario y muestra el resultado.
// ---------------------------------------------------------------------------

const currencyFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0, // «60.000 €»; los céntimos solo aparecen si los hay
  maximumFractionDigits: 2,
});

/**
 * Formatea un importe en euros con formato español (p. ej. «60.000 €»).
 */
function formatCurrency(amount) {
  return currencyFormatter.format(amount);
}

/**
 * Convierte meses en un texto legible: «120 meses (10 años)», «78 meses (6 años y 6 meses)».
 */
function formatMonths(months) {
  const monthsLabel = months === 1 ? '1 mes' : `${months} meses`;
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years === 0) {
    return monthsLabel;
  }

  const yearsLabel = years === 1 ? '1 año' : `${years} años`;
  const restLabel = remainingMonths === 0
    ? ''
    : ` y ${remainingMonths === 1 ? '1 mes' : `${remainingMonths} meses`}`;

  return `${monthsLabel} (${yearsLabel}${restLabel})`;
}

/**
 * Lee un campo numérico del formulario. Devuelve NaN si está vacío o no es un número.
 */
function readNumberField(input) {
  return input.value.trim() === '' ? Number.NaN : Number(input.value);
}

/**
 * Muestra el resultado del cálculo en la sección #result.
 * Solo usa textContent: nunca se inserta HTML con datos del usuario.
 */
function showResult(housePrice, monthlyIncome, monthlyExpenses) {
  const resultSection = document.getElementById('result');
  const resultMessage = document.getElementById('result-message');
  const resultDetail = document.getElementById('result-detail');

  const months = calculateMonths(housePrice, monthlyIncome, monthlyExpenses);

  if (months === null) {
    resultSection.classList.add('result--error');
    resultMessage.textContent = NO_SAVINGS_MESSAGE;
    resultDetail.textContent = 'Tus gastos son iguales o mayores que tus ingresos.';
  } else {
    const monthlySavings = calculateMonthlySavings(monthlyIncome, monthlyExpenses);
    const requiredDownPayment = calculateRequiredDownPayment(housePrice);

    resultSection.classList.remove('result--error');
    resultMessage.textContent = `Necesitarás ${formatMonths(months)} para reunir la entrada.`;
    resultDetail.textContent =
      `Entrada y gastos de compra: ${formatCurrency(requiredDownPayment)}. ` +
      `Ahorro mensual: ${formatCurrency(monthlySavings)}.`;
  }

  resultSection.hidden = false;
}

/**
 * Conecta el formulario con el cálculo. Solo se ejecuta en el navegador.
 */
function initSimulator() {
  const form = document.getElementById('scenario-form');

  if (!form) {
    return;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const housePrice = readNumberField(document.getElementById('house-price'));
    const monthlyIncome = readNumberField(document.getElementById('monthly-income'));
    const monthlyExpenses = readNumberField(document.getElementById('monthly-expenses'));

    // La validación completa con mensajes de error se añade en T11
    if ([housePrice, monthlyIncome, monthlyExpenses].some(Number.isNaN)) {
      document.getElementById('result').hidden = true;
      return;
    }

    showResult(housePrice, monthlyIncome, monthlyExpenses);
  });
}

if (typeof document !== 'undefined') {
  initSimulator();
}
