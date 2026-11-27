const get = id => document.getElementById(id);
const devices = {
  Honor: ['X7d', 'X7c', 'X8b', 'X9c', '200'],
  Apple: ['iPhone 11', 'iPhone 12', 'iPhone 13', 'iPhone 14', 'iPhone 15', 'iPhone 16'],
  Samsung: ['Galaxy A15', 'Galaxy A25', 'Galaxy A35', 'Galaxy A55', 'Galaxy S24'],
  Xiaomi: ['Redmi Note 12', 'Redmi Note 13', 'Redmi Note 14', 'POCO X6'],
  Infinix: ['Hot 40', 'Hot 50', 'Note 40'],
  Tecno: ['Spark 20', 'Spark 30', 'Camon 30'],
};
const issues = {
  Ekran: {
    'Ekran yoki cheti singan': ['Ekran oynasini almashtirish', 'Displey modulini almashtirish'],
    'Ekran qora yoki chiziqlar bor': ['Displey va uning ulagichini tekshirish', 'Displey modulini almashtirish'],
    'Sensor ishlamayapti': ['Sensorni tekshirish', 'Displey modulini almashtirish'],
  },
  'Quvvat olish': {
    'Telefon quvvat olmayapti': ['Quvvatlash portini tekshirish', 'Batareyani tekshirish'],
    'Kabel qimirlaganda quvvat uziladi': ['Quvvatlash portini tozalash yoki almashtirish'],
  },
  Batareya: {
    'Tez tugayapti': ['Batareya holatini tekshirish', 'Batareyani almashtirish'],
    'Telefon o‘zidan o‘zi o‘chadi': ['Batareya va quvvat zanjirini tekshirish'],
  },
  Ovoz: {
    'Ovoz chiqmayapti': ['Karnayni tekshirish'],
    'Gapirganim eshitilmayapti': ['Mikrofonni tekshirish'],
  },
  Kamera: {
    'Kamera ochilmayapti': ['Kamera modulini tekshirish'],
    'Kamera oynasi singan': ['Kamera oynasini almashtirish'],
  },
};
const brand = get('brand');
const model = get('model');
const category = get('category');
const symptom = get('symptom');
const screen = get('screen');
const custom = '__other__';
const sections = ['device', 'issue', 'results'].map(get);
const storageKey = 'telefon-tamiri:last-result';
let lastResult = null;
try {
  lastResult = JSON.parse(localStorage.getItem(storageKey));
} catch {
  // Results still work if storage is unavailable.
}
const steps = [...document.querySelectorAll('.steps li')];

function options(select, placeholder, values) {
  select.replaceChildren(new Option(placeholder, ''));
  for (const item of values) {
    const [label, value] = Array.isArray(item) ? item : [item, item];
    select.add(new Option(label, value));
  }
}

function syncCustom(id, active) {
  get(id + '-wrap').hidden = !active;
  get(id).required = active;
}

function syncDevice() {
  options(model, 'Modelni tanlang', [...(devices[brand.value] ?? []), ['Boshqa model', custom]]);
  model.disabled = !brand.value || brand.value === custom;
  model.required = !model.disabled;
  syncCustom('custom-brand', brand.value === custom);
  syncCustom('custom-model', brand.value === custom);
}

function syncScreen() {
  const show = category.value === 'Ekran' && symptom.value === 'Ekran yoki cheti singan';
  get('screen-wrap').hidden = !show;
  screen.required = show;
}

function showStep(index) {
  sections.forEach((section, i) => {
    section.hidden = i !== index;
    if (i === index) steps[i].setAttribute('aria-current', 'step');
    else steps[i].removeAttribute('aria-current');
  });
  sections[index].querySelector('h2').focus();
}

options(brand, 'Brendni tanlang', [...Object.keys(devices), ['Boshqa brend', custom]]);
brand.value = 'Honor';
syncDevice();
model.value = 'X7d';
options(category, 'Kategoriyani tanlang', Object.keys(issues));
options(symptom, 'Belgini tanlang', []);
options(screen, 'Holatini tanlang', ['Tasvir va sensor ishlaydi', 'Tasvir yoki sensor ishlamaydi', 'Bilmayman']);

brand.addEventListener('change', syncDevice);
model.addEventListener('change', () => syncCustom('custom-model', model.value === custom));
function syncCategory() {
  options(symptom, 'Belgini tanlang', Object.keys(issues[category.value] ?? {}));
  symptom.disabled = !category.value;
  syncScreen();
}
category.addEventListener('change', syncCategory);
symptom.addEventListener('change', syncScreen);
for (const button of document.querySelectorAll('[data-back]')) {
  button.addEventListener('click', () => showStep(Number(button.dataset.back)));
}

sections[0].addEventListener('submit', event => {
  event.preventDefault();
  const brandName = brand.value === custom ? get('custom-brand').value.trim() : brand.value;
  const modelName = brand.value === custom || model.value === custom ? get('custom-model').value.trim() : model.value;
  if (!brandName || !modelName) {
    const field = get(!brandName ? 'custom-brand' : 'custom-model');
    field.value = '';
    field.reportValidity();
    return;
  }
  for (const label of document.querySelectorAll('.selected-device')) {
    label.textContent = brandName + ' ' + modelName;
  }
  showStep(1);
});

function renderResult(result) {
  const deviceName = result.brandName + ' ' + result.modelName;
  for (const label of document.querySelectorAll('.selected-device')) label.textContent = deviceName;
  get('selected-symptom').textContent = result.category + ' · ' + result.symptom;
  let repairs = issues[result.category][result.symptom];
  if (result.screen === 'Tasvir yoki sensor ishlamaydi') {
    repairs = ['Displey modulini tekshirish va zarur bo‘lsa almashtirish'];
  }
  get('options').replaceChildren(...repairs.map(repair => {
    const li = document.createElement('li');
    li.textContent = repair;
    return li;
  }));
  const hasSample = deviceName.toLowerCase() === 'honor x7d' &&
    result.category === 'Ekran' && result.symptom !== 'Sensor ishlamayapti';
  get('price-comparison').hidden = !hasSample;
  get('price-note').hidden = hasSample;
  showStep(2);
}

function openLastResult() {
  if (!lastResult || !Object.hasOwn(issues, lastResult.category) ||
      !Object.hasOwn(issues[lastResult.category], lastResult.symptom)) {
    showStep(0);
    get('brand').focus();
    return;
  }
  brand.value = lastResult.brand;
  get('custom-brand').value = lastResult.customBrand;
  syncDevice();
  model.value = lastResult.model;
  get('custom-model').value = lastResult.customModel;
  syncCustom('custom-model', brand.value === custom || model.value === custom);
  category.value = lastResult.category;
  syncCategory();
  symptom.value = lastResult.symptom;
  syncScreen();
  screen.value = lastResult.screen;
  renderResult(lastResult);
}

sections[1].addEventListener('submit', event => {
  event.preventDefault();
  lastResult = {
    brand: brand.value,
    model: model.value,
    customBrand: get('custom-brand').value,
    customModel: get('custom-model').value,
    brandName: brand.value === custom ? get('custom-brand').value.trim() : brand.value,
    modelName: brand.value === custom || model.value === custom ? get('custom-model').value.trim() : model.value,
    category: category.value,
    symptom: symptom.value,
    screen: screen.required ? screen.value : '',
  };
  try {
    localStorage.setItem(storageKey, JSON.stringify(lastResult));
  } catch {
    // Keep the latest result in memory for this page.
  }
  renderResult(lastResult);
});

document.querySelector('nav a[href="#tamir-narxlari"]').addEventListener('click', event => {
  event.preventDefault();
  history.replaceState(null, '', '#tamir-narxlari');
  openLastResult();
});
if (location.hash === '#tamir-narxlari') openLastResult();
