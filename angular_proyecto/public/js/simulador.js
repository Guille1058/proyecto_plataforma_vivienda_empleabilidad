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
