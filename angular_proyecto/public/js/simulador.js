// Cálculo del simulador de ahorro (AGENTS.md, apartado 4).
// Mismas reglas que el servidor (public/api/escenarios.php), que vuelve a calcular antes de guardar.

// Únicos lugares del frontend con estos porcentajes
const DOWN_PAYMENT_RATE = 0.20;    // entrada
const PURCHASE_COSTS_RATE = 0.10;  // gastos de compra

// Mensaje exacto cuando no se puede ahorrar
const NO_SAVINGS_MESSAGE = 'No es posible ahorrar con estos datos';

// Máximos de las columnas DECIMAL (mismos límites que la API)
const MAX_PRICE = 9999999999.99;  // DECIMAL(12,2)
const MAX_MONTHLY = 99999999.99;  // DECIMAL(10,2)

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

/**
 * Valida los datos numéricos del formulario (T11).
 * Recibe números (NaN si el campo está vacío o no es un número) y devuelve un objeto
 * { idDelCampo: mensaje } con los errores encontrados. Sin errores devuelve {}.
 */
function validateScenarioInput(housePrice, monthlyIncome, monthlyExpenses) {
  const errors = {};

  if (!Number.isFinite(housePrice)) {
    errors['house-price'] = 'Introduce el precio de la vivienda.';
  } else if (housePrice <= 0) {
    errors['house-price'] = 'El precio de la vivienda debe ser mayor que 0.';
  } else if (housePrice > MAX_PRICE) {
    errors['house-price'] = 'El precio de la vivienda es demasiado grande.';
  }

  if (!Number.isFinite(monthlyIncome)) {
    errors['monthly-income'] = 'Introduce tus ingresos mensuales.';
  } else if (monthlyIncome < 0) {
    errors['monthly-income'] = 'Los ingresos mensuales no pueden ser negativos.';
  } else if (monthlyIncome > MAX_MONTHLY) {
    errors['monthly-income'] = 'Los ingresos mensuales son demasiado grandes.';
  }

  if (!Number.isFinite(monthlyExpenses)) {
    errors['monthly-expenses'] = 'Introduce tus gastos mensuales.';
  } else if (monthlyExpenses < 0) {
    errors['monthly-expenses'] = 'Los gastos mensuales no pueden ser negativos.';
  } else if (monthlyExpenses > MAX_MONTHLY) {
    errors['monthly-expenses'] = 'Los gastos mensuales son demasiado grandes.';
  }

  return errors;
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

// Campos numéricos validados; cada uno tiene su mensaje en el elemento «<id>-error»
const VALIDATED_FIELD_IDS = ['house-price', 'monthly-income', 'monthly-expenses'];

/**
 * Muestra u oculta el error de un campo y marca el campo con aria-invalid.
 */
function setFieldError(fieldId, message) {
  const input = document.getElementById(fieldId);
  const errorElement = document.getElementById(`${fieldId}-error`);

  if (message) {
    errorElement.textContent = message;
    errorElement.hidden = false;
    input.setAttribute('aria-invalid', 'true');
  } else {
    errorElement.textContent = '';
    errorElement.hidden = true;
    input.removeAttribute('aria-invalid');
  }
}

/**
 * Pinta todos los errores de validación. Devuelve true si no hay ninguno.
 * Si hay errores, lleva el foco al primer campo incorrecto.
 */
function showValidationErrors(errors) {
  VALIDATED_FIELD_IDS.forEach((fieldId) => setFieldError(fieldId, errors[fieldId]));

  const firstInvalidId = VALIDATED_FIELD_IDS.find((fieldId) => errors[fieldId]);
  if (firstInvalidId) {
    document.getElementById(firstInvalidId).focus();
    return false;
  }

  return true;
}

/**
 * Conecta el formulario con la validación y el cálculo. Solo se ejecuta en el navegador.
 */
function initSimulator() {
  const form = document.getElementById('scenario-form');

  if (!form) {
    return;
  }

  // Al corregir un campo se quita su mensaje de error
  VALIDATED_FIELD_IDS.forEach((fieldId) => {
    document.getElementById(fieldId).addEventListener('input', () => setFieldError(fieldId, ''));
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const housePrice = readNumberField(document.getElementById('house-price'));
    const monthlyIncome = readNumberField(document.getElementById('monthly-income'));
    const monthlyExpenses = readNumberField(document.getElementById('monthly-expenses'));

    const errors = validateScenarioInput(housePrice, monthlyIncome, monthlyExpenses);

    // Con errores no se calcula y se oculta cualquier resultado anterior
    if (!showValidationErrors(errors)) {
      document.getElementById('result').hidden = true;
      return;
    }

    showResult(housePrice, monthlyIncome, monthlyExpenses);
  });
}

if (typeof document !== 'undefined') {
  initSimulator();
}
