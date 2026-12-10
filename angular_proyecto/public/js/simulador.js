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

// Número máximo de escenarios en la comparación (H2)
const MAX_COMPARED_SCENARIOS = 2;

/**
 * Añade un escenario a la lista de comparación y devuelve la lista nueva.
 * Si ya hay dos, se descarta el más antiguo. No modifica la lista original.
 */
function addToComparison(comparedScenarios, scenario) {
  return [...comparedScenarios, scenario].slice(-MAX_COMPARED_SCENARIOS);
}

/**
 * Compara dos escenarios por meses necesarios (H2).
 * Devuelve 0 o 1 (índice del más realista, el de menos meses) o null si empatan.
 */
function findMostRealisticIndex(firstScenario, secondScenario) {
  if (firstScenario.months === secondScenario.months) {
    return null;
  }
  return firstScenario.months < secondScenario.months ? 0 : 1;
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
 * Marca un botón como no disponible con aria-disabled en vez de disabled (T18):
 * así sigue pudiendo tener el foco y el teclado no lo pierde al pulsarlo.
 * Los lectores de pantalla lo anuncian como «no disponible».
 */
function setButtonUnavailable(button, unavailable) {
  if (unavailable) {
    button.setAttribute('aria-disabled', 'true');
  } else {
    button.removeAttribute('aria-disabled');
  }
}

function isButtonUnavailable(button) {
  return button.getAttribute('aria-disabled') === 'true';
}

// Estado de la página: último escenario calculado y escenarios en la comparación (H2)
let lastScenario = null;
let comparedScenarios = [];

/**
 * Muestra el resultado del cálculo en la sección #result.
 * Devuelve el escenario calculado, o null si no se puede ahorrar.
 * Solo usa textContent: nunca se inserta HTML con datos del usuario.
 */
function showResult(name, housePrice, monthlyIncome, monthlyExpenses) {
  const resultSection = document.getElementById('result');
  const resultMessage = document.getElementById('result-message');
  const resultDetail = document.getElementById('result-detail');
  const addButton = document.getElementById('add-to-comparison');

  const months = calculateMonths(housePrice, monthlyIncome, monthlyExpenses);
  let scenario = null;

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

    scenario = {
      // Sin nombre, se identifica por su ahorro (p. ej. «Ahorro de 300 €/mes»)
      name: name || `Ahorro de ${formatCurrency(monthlySavings)}/mes`,
      housePrice,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings,
      months,
    };
  }

  // Solo se puede comparar o guardar un escenario con resultado
  addButton.hidden = scenario === null;
  setButtonUnavailable(addButton, false);
  addButton.textContent = 'Añadir a la comparación';
  resetSaveControls(scenario === null);
  resultSection.hidden = false;

  return scenario;
}

/**
 * Pinta el panel de comparación con tarjetas creadas con createElement/textContent.
 */
function renderComparison() {
  const section = document.getElementById('comparison');
  const list = document.getElementById('comparison-list');
  const summary = document.getElementById('comparison-summary');

  const mostRealisticIndex = comparedScenarios.length === MAX_COMPARED_SCENARIOS
    ? findMostRealisticIndex(comparedScenarios[0], comparedScenarios[1])
    : null;

  const cards = comparedScenarios.map((scenario, index) => {
    const card = document.createElement('article');
    card.className = 'comparison-card';

    const title = document.createElement('h3');
    title.className = 'comparison-card__title';
    title.textContent = scenario.name;

    const months = document.createElement('p');
    months.className = 'comparison-card__months';
    months.textContent = formatMonths(scenario.months);

    const detail = document.createElement('p');
    detail.className = 'comparison-card__detail';
    detail.textContent =
      `Vivienda: ${formatCurrency(scenario.housePrice)}. ` +
      `Ahorro: ${formatCurrency(scenario.monthlySavings)}/mes.`;

    card.append(title, months, detail);

    if (index === mostRealisticIndex) {
      card.classList.add('comparison-card--best');
      const badge = document.createElement('p');
      badge.className = 'comparison-card__badge';
      badge.textContent = '✔ Más realista';
      card.append(badge);
    }

    return card;
  });

  list.replaceChildren(...cards);

  if (comparedScenarios.length < MAX_COMPARED_SCENARIOS) {
    summary.textContent = 'Calcula otro escenario y añádelo para compararlos.';
  } else if (mostRealisticIndex === null) {
    summary.textContent = 'Los dos escenarios tardan lo mismo en reunir la entrada.';
  } else {
    const best = comparedScenarios[mostRealisticIndex];
    const other = comparedScenarios[1 - mostRealisticIndex];
    summary.textContent =
      `«${best.name}» es el más realista: reúnes la entrada ` +
      `${formatMonths(other.months - best.months)} antes.`;
  }

  section.hidden = comparedScenarios.length === 0;
}

// ---------------------------------------------------------------------------
// Guardar escenarios en la base de datos (H3, T13)
// ---------------------------------------------------------------------------

const SCENARIOS_API_URL = 'api/escenarios.php';
const MAX_NAME_LENGTH = 60; // VARCHAR(60), mismo límite que la API
const SAVE_GENERIC_ERROR = 'No se ha podido guardar el escenario. Inténtalo de nuevo.';

/**
 * Valida el nombre para guardar: obligatorio y de 60 caracteres como máximo.
 * Devuelve el mensaje de error o '' si es válido.
 */
function validateScenarioName(name) {
  if (name === '') {
    return 'Escribe un nombre para guardar el escenario.';
  }
  if (name.length > MAX_NAME_LENGTH) {
    return `El nombre no puede tener más de ${MAX_NAME_LENGTH} caracteres.`;
  }
  return '';
}

/**
 * Datos que se envían a la API. Solo los datos de entrada: el servidor
 * vuelve a calcular el ahorro y los meses (AGENTS.md, apartado 4).
 */
function buildSavePayload(name, scenario) {
  return {
    nombre: name,
    precio_vivienda: scenario.housePrice,
    ingresos_mensuales: scenario.monthlyIncome,
    gastos_mensuales: scenario.monthlyExpenses,
  };
}

/**
 * Envía el escenario a POST /api/escenarios.php.
 * Devuelve { ok: true, scenario } con la fila guardada o { ok: false, message }.
 */
async function saveScenario(payload) {
  try {
    const response = await fetch(SCENARIOS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();

    if (response.status === 201) {
      return { ok: true, scenario: data };
    }
    // Los 400 traen un mensaje pensado para el usuario; el resto, mensaje genérico
    const message = response.status === 400 && typeof data.error === 'string'
      ? data.error
      : SAVE_GENERIC_ERROR;
    return { ok: false, message };
  } catch (error) {
    // Sin conexión o respuesta que no es JSON
    return { ok: false, message: SAVE_GENERIC_ERROR };
  }
}

/**
 * Muestra el mensaje de guardado con su color de estado (siempre con texto).
 */
function showSaveMessage(message, isSuccess) {
  const saveMessage = document.getElementById('save-message');
  saveMessage.textContent = message;
  saveMessage.classList.toggle('save-message--success', isSuccess);
  saveMessage.classList.toggle('save-message--error', !isSuccess);
  saveMessage.hidden = false;
}

/**
 * Deja el botón de guardar listo para un resultado nuevo, o lo oculta si no hay resultado.
 */
function resetSaveControls(hideButton) {
  const saveButton = document.getElementById('save-scenario');
  const saveMessage = document.getElementById('save-message');

  saveButton.hidden = hideButton;
  setButtonUnavailable(saveButton, false);
  saveButton.textContent = 'Guardar escenario';
  saveMessage.hidden = true;
  saveMessage.textContent = '';
}

/**
 * Gestiona el clic en «Guardar escenario».
 */
async function handleSaveClick(event) {
  const saveButton = event.currentTarget;
  const nameInput = document.getElementById('scenario-name');
  const name = nameInput.value.trim();

  // Sin resultado, ya guardado o guardándose: no se hace nada
  if (!lastScenario || isButtonUnavailable(saveButton)) {
    return;
  }

  // El nombre solo es obligatorio al guardar
  const nameError = validateScenarioName(name);
  if (nameError) {
    setFieldError('scenario-name', nameError);
    nameInput.focus();
    showSaveMessage('Revisa el nombre del escenario.', false);
    return;
  }
  setFieldError('scenario-name', '');

  setButtonUnavailable(saveButton, true);
  saveButton.textContent = 'Guardando…';

  const result = await saveScenario(buildSavePayload(name, lastScenario));

  if (result.ok) {
    saveButton.textContent = 'Escenario guardado';
    showSaveMessage(`Escenario «${result.scenario.nombre}» guardado correctamente.`, true);
    // El nuevo escenario aparece en la lista de guardados (T14)
    await loadSavedScenarios();
  } else {
    // Se puede volver a intentar
    setButtonUnavailable(saveButton, false);
    saveButton.textContent = 'Guardar escenario';
    showSaveMessage(result.message, false);
  }
}

// ---------------------------------------------------------------------------
// Lista de escenarios guardados (H3, T14)
// ---------------------------------------------------------------------------

const SAVED_EMPTY_MESSAGE = 'Todavía no has guardado ningún escenario.';
const SAVED_LOAD_ERROR = 'No se han podido cargar los escenarios guardados. Recarga la página para intentarlo de nuevo.';

/**
 * Convierte la fecha de MySQL («2026-12-10 19:15:11») en «10/12/2026 19:15».
 * Si no tiene ese formato, la devuelve tal cual.
 */
function formatSavedDate(dateText) {
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(String(dateText));
  if (!match) {
    return String(dateText);
  }
  const [, year, month, day, hours, minutes] = match;
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

/**
 * Pide los escenarios a GET /api/escenarios.php.
 * Devuelve { ok: true, scenarios } o { ok: false } si falla la petición o la respuesta.
 */
async function fetchSavedScenarios() {
  try {
    const response = await fetch(SCENARIOS_API_URL);
    if (!response.ok) {
      return { ok: false };
    }
    const data = await response.json();
    return Array.isArray(data) ? { ok: true, scenarios: data } : { ok: false };
  } catch (error) {
    return { ok: false };
  }
}

/**
 * Crea la tarjeta de un escenario guardado. Solo textContent: los datos vienen de la base de datos.
 */
function createSavedCard(row) {
  const item = document.createElement('li');
  item.className = 'saved-card';

  const title = document.createElement('h3');
  title.className = 'comparison-card__title';
  title.textContent = String(row.nombre);

  const months = document.createElement('p');
  months.className = 'comparison-card__months';
  months.textContent = formatMonths(Number(row.meses_necesarios));

  const detail = document.createElement('p');
  detail.className = 'comparison-card__detail';
  detail.textContent =
    `Vivienda: ${formatCurrency(Number(row.precio_vivienda))}. ` +
    `Ingresos: ${formatCurrency(Number(row.ingresos_mensuales))}. ` +
    `Gastos: ${formatCurrency(Number(row.gastos_mensuales))}. ` +
    `Ahorro: ${formatCurrency(Number(row.ahorro_mensual))}/mes.`;

  const date = document.createElement('p');
  date.className = 'comparison-card__detail';
  date.textContent = `Guardado el ${formatSavedDate(row.creado_en)}.`;

  item.append(title, months, detail, date);
  return item;
}

/**
 * Carga y pinta la lista de escenarios guardados (más recientes primero, como los devuelve la API).
 */
async function loadSavedScenarios() {
  const list = document.getElementById('saved-list');
  const status = document.getElementById('saved-status');

  const result = await fetchSavedScenarios();

  status.classList.toggle('saved__status--error', !result.ok);

  if (!result.ok) {
    list.replaceChildren();
    status.textContent = SAVED_LOAD_ERROR;
    status.hidden = false;
    return;
  }

  list.replaceChildren(...result.scenarios.map(createSavedCard));

  if (result.scenarios.length === 0) {
    status.textContent = SAVED_EMPTY_MESSAGE;
    status.hidden = false;
  } else {
    status.textContent = '';
    status.hidden = true;
  }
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
      lastScenario = null;
      return;
    }

    const name = document.getElementById('scenario-name').value.trim();
    lastScenario = showResult(name, housePrice, monthlyIncome, monthlyExpenses);
  });

  // Añade el último resultado a la comparación (H2); queda no disponible para no añadirlo dos veces
  document.getElementById('add-to-comparison').addEventListener('click', (event) => {
    const addButton = event.currentTarget;
    if (!lastScenario || isButtonUnavailable(addButton)) {
      return;
    }
    comparedScenarios = addToComparison(comparedScenarios, lastScenario);
    setButtonUnavailable(addButton, true);
    addButton.textContent = 'Añadido a la comparación';
    renderComparison();
  });

  // El nombre se corrige sin recalcular: al escribir se quita su error
  document.getElementById('scenario-name').addEventListener('input', () => setFieldError('scenario-name', ''));

  document.getElementById('save-scenario').addEventListener('click', handleSaveClick);

  // Vaciar oculta la sección (y el propio botón): el foco pasa a un sitio útil (T18)
  document.getElementById('clear-comparison').addEventListener('click', () => {
    comparedScenarios = [];
    renderComparison();

    const addButton = document.getElementById('add-to-comparison');
    if (lastScenario && !addButton.hidden) {
      // El resultado actual ya no está en la comparación: se puede volver a añadir
      setButtonUnavailable(addButton, false);
      addButton.textContent = 'Añadir a la comparación';
      addButton.focus();
    } else {
      document.getElementById('scenario-name').focus();
    }
  });

  // Escenarios guardados al abrir la página (T14)
  loadSavedScenarios();
}

if (typeof document !== 'undefined') {
  initSimulator();
}
