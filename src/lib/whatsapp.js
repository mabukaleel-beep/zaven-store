import { shekels } from './text.js';
import { LANG_NAMES } from '../i18n.js';

const LANG_EN = { ar: 'Arabic', en: 'English', he: 'Hebrew' };
const money = (n) => `${shekels(n)} ₪`;
// WhatsApp treats these as formatting marks, and line breaks could imitate other fields.
const clean = (s) => String(s).replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
const MAX_URL = 7000;

function build(order, items, compact) {
  const nameOf = (it) => clean(it.name[order.lang] || it.name.ar);
  const products = compact
    ? items.map((it, i) => `${i + 1}. ${it.sku} | ${nameOf(it)} | ${it.qty} x ${money(it.unit_price)} = ${money(it.unit_price * it.qty)}`)
    : items.flatMap((it) => [
        `Product: ${nameOf(it)}`, `Product ID: ${it.sku}`, `Quantity: ${it.qty}`,
        `Unit Price: ${money(it.unit_price)}`, `Total: ${money(it.unit_price * it.qty)}`, '',
      ]);
  if (compact) products.push('');
  return [
    '*NEW ZAVEN ORDER*', '',
    `Order Number: ${order.number}`, '',
    `Customer Name: ${clean(order.name)}`,
    `Phone Number: ${order.phone}`,
    `Delivery Area: ${clean(order.zone_name[order.lang] || order.zone_name.ar)} - ${clean(order.city)}`,
    `Full Address: ${clean(order.address)}`, '',
    '*ORDER DETAILS:*', '',
    ...products,
    `Subtotal: ${money(order.subtotal)}`,
    `Delivery Fee: ${money(order.delivery_fee)}`,
    `*FINAL TOTAL: ${money(order.total)}*`, '',
    `Customer Notes: ${clean(order.notes) || '-'}`,
    `Customer Language: ${LANG_EN[order.lang]} (${LANG_NAMES[order.lang]})`,
  ].join('\n');
}

export function orderMessage(order, items) {
  const full = build(order, items, false);
  // A very long order still lists every item, one line each, so the link stays openable.
  return encodeURIComponent(full).length <= MAX_URL ? full : build(order, items, true);
}
export const waLink = (number, text) =>
  `https://wa.me/${number.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
