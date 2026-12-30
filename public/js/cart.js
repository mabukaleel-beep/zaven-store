import { app, fetchQuote, h, issueText, money, setQty, t, totalRow } from './cart-store.js';
const root = document.getElementById('cart');

function lineView(line) {
  const url = `${app.base}/product/${encodeURIComponent(line.sku)}`;
  const change = (qty) => { setQty(line.id, qty); render(); };
  const input = h('input', { type: 'number', min: 1, max: line.stock, value: line.qty, inputmode: 'numeric', 'aria-label': t('quantity') });
  input.addEventListener('change', () => change(Math.min(line.stock || 1, Math.max(1, parseInt(input.value, 10) || 1))));
  const stepper = h('div', { class: 'qty' },
    h('button', { type: 'button', 'aria-label': t('decrease'), disabled: line.qty <= 1, onclick: () => change(Math.min(line.stock, line.qty - 1)) }, '−'),
    input,
    h('button', { type: 'button', 'aria-label': t('increase'), disabled: line.qty >= line.stock, onclick: () => change(line.qty + 1) }, '+'));
  return h('li', { class: 'cart-line' },
    h('a', { href: url, tabindex: -1, 'aria-hidden': 'true' }, h('img', { src: line.image, alt: '', width: 96, height: 96 })),
    h('div', {},
      h('a', { class: 'name', href: url }, line.name),
      h('p', { class: 'meta' }, h('span', {}, `${t('sku')}: `, h('bdi', {}, line.sku)), money(line.price)),
      line.issue && h('p', { class: 'error' }, issueText(line)),
      h('div', { class: 'cart-tools' }, line.stock > 0 && stepper, h('button', { type: 'button', class: 'link', onclick: () => change(0) }, t('remove')))),
    h('strong', { class: 'line-total' }, line.issue === 'unavailable' ? '' : money(line.price * line.qty)));
}

async function render() {
  let quote;
  try { quote = await fetchQuote(); } catch (err) {
    return root.replaceChildren(h('p', { class: 'error', role: 'alert' }, t(err.status === 429 ? 'e_rate' : 'e_network')));
  } finally { root.removeAttribute('aria-busy'); }
  if (!quote.lines.length) {
    return root.replaceChildren(h('div', { class: 'empty' }, h('h2', {}, t('cartEmpty')), h('p', {}, t('cartEmptyText')), h('a', { class: 'btn', href: `${app.base}/products` }, t('browse'))));
  }
  const blocked = quote.lines.some((l) => l.issue);
  root.replaceChildren(
    h('ul', {}, quote.lines.map(lineView)),
    h('aside', { class: 'summary' },
      h('h2', {}, t('orderSummary')),
      h('dl', { class: 'totals' }, totalRow(t('subtotal'), money(quote.subtotal)), totalRow(t('deliveryFee'), t('chooseAreaFirst'))),
      h('a', { class: 'btn btn-wide', href: blocked ? null : `${app.base}/checkout`, 'aria-disabled': blocked ? 'true' : null }, t('checkout')),
      blocked && h('p', { class: 'error' }, quote.lines.filter((l) => l.issue).map(issueText)[0])));
}
render();
