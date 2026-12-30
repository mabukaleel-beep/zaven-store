import { app, fetchQuote, h, issueText, money, post, readCart, t, totalRow } from './cart-store.js';
const $ = (s) => document.querySelector(s);
const form = $('#checkout-form'), review = $('#review'), confirm = $('#confirm');
const DRAFT = 'zaven_checkout';
let quote, requestKey;

/* The draft keeps typed details across a language change; it is per tab and cleared after ordering. */
const values = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
try {
  for (const [k, v] of Object.entries(JSON.parse(sessionStorage.getItem(DRAFT)) ?? {})) {
    if (k === 'zone') { const radio = form.querySelector(`[name=zone][value="${Number(v)}"]`); if (radio) radio.checked = true; }
    else if (form.elements[k]) form.elements[k].value = v;
  }
} catch { /* storage blocked */ }

const zone = () => form.querySelector('[name=zone]:checked');
const total = () => quote.subtotal + Number(zone()?.dataset.fee ?? 0);

function paintSummary() {
  const z = zone();
  $('#summary').replaceChildren(
    h('ul', { class: 'lines' }, quote.lines.map((l) => h('li', {},
      h('div', {}, h('span', {}, l.name), h('small', {}, h('bdi', {}, l.sku), `, ${l.qty} × `, money(l.price)), l.issue && h('p', { class: 'error' }, issueText(l))),
      h('strong', {}, money(l.price * l.qty))))),
    h('dl', { class: 'totals' },
      totalRow(t('subtotal'), money(quote.subtotal)),
      totalRow(t('deliveryFee'), z ? money(Number(z.dataset.fee)) : t('chooseAreaFirst')),
      z ? totalRow(t('total'), money(total()), 'grand') : ''));
}
async function refresh() {
  try { quote = await fetchQuote(); } catch (err) {
    $('#summary').replaceChildren(h('p', { class: 'error', role: 'alert' }, t(err.status === 429 ? 'e_rate' : 'e_network')));
    return false;
  }
  if (!quote.lines.length || quote.lines.some((l) => l.issue)) { location.replace(`${app.base}/cart`); return false; }
  $('#summary').removeAttribute('aria-busy');
  paintSummary();
  return true;
}

const digits = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s().-]/g, '').replace(/^(\+|00)/, '');
const rules = {
  name: (v) => v.length >= 3, phone: (v) => /^(?:97[02]0?|0)5\d{8}$/.test(digits(v)), zone: (v) => Boolean(v), city: (v) => v.length >= 2, address: (v) => v.length >= 5,
};
function mark(name, ok) {
  const box = form.querySelector(`[data-field="${name}"]`);
  box.classList.toggle('bad', !ok);
  box.querySelector('.error').textContent = ok ? '' : t(`e_${name}`);
  box.querySelectorAll('input, textarea').forEach((i) => i.setAttribute('aria-invalid', !ok));
}
function validate(only) {
  const v = values();
  const bad = Object.keys(rules).filter((k) => !rules[k](v[k] ?? ''));
  for (const k of Object.keys(rules)) if (!only || only === k) mark(k, !bad.includes(k));
  if (!only && bad.length) form.querySelector(`[data-field="${bad[0]}"] :is(input, textarea)`).focus();
  return !bad.length;
}
form.addEventListener('input', () => { try { sessionStorage.setItem(DRAFT, JSON.stringify(values())); } catch { /* storage blocked */ } });
form.addEventListener('change', (e) => { if (rules[e.target.name]) validate(e.target.name); if (e.target.name === 'zone' && quote) paintSummary(); });

function showReview(on) {
  form.hidden = on; review.hidden = !on;
  if (on) { review.focus(); scrollTo({ top: 0 }); }
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validate() || !(await refresh())) return;
  const v = values();
  const rows = [['fullName', v.name], ['phone', h('bdi', { dir: 'ltr' }, v.phone)], ['deliveryArea', zone().dataset.name], ['city', v.city], ['address', v.address], v.notes && ['notes', v.notes], ['payment', t('cod')]];
  $('#review-details').replaceChildren(...rows.filter(Boolean).map(([k, x]) => totalRow(t(k), x)));
  $('#submit-error').textContent = '';
  requestKey = newKey();
  showReview(true);
});
$('#edit-details').addEventListener('click', () => showReview(false));

// crypto.randomUUID exists only on https and localhost; this also works when testing over a LAN address.
function newKey() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
}

confirm.addEventListener('click', async () => {
  const error = $('#submit-error');
  error.textContent = '';
  confirm.disabled = true;
  confirm.textContent = t('confirming');
  // Desktop: reserve the WhatsApp tab during the click, before pop-up blockers step in.
  // Touch devices: the order page itself hands over to the WhatsApp app.
  const tab = matchMedia('(pointer: coarse)').matches ? null : window.open('', '_blank');
  try {
    const v = values();
    const order = await post('/api/orders', { ...v, key: requestKey, lang: app.lang, items: readCart(), expectedTotal: total() });
    localStorage.removeItem('zaven_cart');
    sessionStorage.removeItem(DRAFT);
    if (tab) { tab.opener = null; tab.location.href = order.whatsapp; }
    else sessionStorage.setItem('zaven_send', order.token);
    location.replace(`${app.base}/order/${order.token}`);
  } catch (err) {
    tab?.close();
    confirm.disabled = false;
    confirm.textContent = t('confirmOrder');
    if (err.status === 400 && err.data.fields?.some((f) => rules[f])) { showReview(false); err.data.fields.filter((f) => rules[f]).forEach((f) => mark(f, false)); return; }
    if (err.status === 409) { error.textContent = t('e_changed'); requestKey = newKey(); await refresh(); return; }
    error.textContent = t(err.status === 429 ? 'e_rate' : 'e_network');
  }
});
refresh();
