const activation = {
  monthly: {plus: 35000, pro: 99000, period: '/ oy'},
  yearly: {plus: 360000, pro: 900000, period: '/ yil'},
};
const format = new Intl.NumberFormat('uz-Latn-UZ');
const sum = amount => format.format(amount) + ' so‘m';

for (const input of document.querySelectorAll('input[name="billing"]')) {
  input.addEventListener('change', () => {
    const plan = activation[input.value];
    document.getElementById('plus-price').textContent = sum(plan.plus);
    document.getElementById('pro-price').textContent = sum(plan.pro);
    for (const period of document.querySelectorAll('[data-period]')) period.textContent = plan.period;
  });
}

const credits = document.getElementById('credits');
const total = document.getElementById('credit-total');
const checks = document.getElementById('credit-checks');

credits.addEventListener('input', () => {
  if (!credits.validity.valid) {
    total.textContent = '—';
    checks.textContent = '50 dan 5 000 gacha butun son kiriting.';
    return;
  }
  const amount = credits.valueAsNumber;
  const remainder = amount % 50;
  total.textContent = sum(amount * 100);
  checks.textContent = Math.floor(amount / 50) + ' ta tekshiruv' +
    (remainder ? ' · ' + remainder + ' kredit qoladi' : '');
});

const checkout = document.getElementById('checkout');
for (const button of document.querySelectorAll('[data-plan]')) {
  button.addEventListener('click', () => {
    const period = document.querySelector('input[name="billing"]:checked').value;
    const selected = button.dataset.plan;
    const tariff = selected === 'plus' ? 'Plus' : 'Pro';
    document.getElementById('checkout-selection').textContent =
      tariff + ' · ' + (period === 'monthly' ? 'Oylik obuna' : 'Yillik obuna');
    document.getElementById('checkout-total').textContent = sum(activation[period][selected]);
    checkout.showModal();
  });
}
