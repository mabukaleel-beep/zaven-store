// The cart lives in localStorage as [{ id, qty }], so it survives reloads and language changes.
import { h } from './dom.js';
export { h };
export const app = JSON.parse(document.getElementById('app-data').textContent);
export const t = (key, vars) => app.strings[key].replace(/\{(\w+)\}/g, (_, k) => vars?.[k] ?? '');
const KEY = 'zaven_cart';
let memory = []; // used only when the browser blocks storage

export function readCart() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY)) ?? [];
    return Array.isArray(items) ? items.filter((i) => Number.isInteger(i?.id) && Number.isInteger(i?.qty) && i.qty > 0) : [];
  } catch { return memory; }
}
export function writeCart(items) {
  memory = items;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode */ }
  document.dispatchEvent(new Event('cart:change'));
}
export function setQty(id, qty) {
  const items = readCart();
  const line = items.find((i) => i.id === id);
  if (qty <= 0) return writeCart(items.filter((i) => i.id !== id));
  if (line) line.qty = qty; else items.push({ id, qty });
  writeCart(items);
}
export const cartCount = () => readCart().reduce((n, i) => n + i.qty, 0);

export function money(agorot) {
  const n = agorot / 100;
  const el = document.createElement('bdi');
  el.className = 'money';
  el.textContent = `${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })}\u00a0₪`;
  return el;
}
export async function post(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'server'), { status: res.status, data });
  return data;
}
export async function fetchQuote() {
  const quote = await post('/api/quote', { lang: app.lang, items: readCart() });
  if (quote.missing.length) writeCart(readCart().filter((i) => !quote.missing.includes(i.id)));
  return quote;
}
export const issueText = (line) => (line.issue === 'onlyLeft' ? t('e_onlyLeft', { n: line.stock }) : t('e_unavailable'));
export const totalRow = (label, value, cls = '') => h('div', { class: cls }, h('dt', {}, label), h('dd', {}, value));
