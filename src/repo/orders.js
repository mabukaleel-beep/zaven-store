import { z } from 'zod';
import { one, query, tx } from '../db.js';
import { LANGS } from '../i18n.js';
import { normalizePhone } from '../lib/text.js';
import { getProductsByIds } from './catalog.js';

export const STATUSES = ['new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
export class OrderError extends Error {
  constructor(code, details) { super(code); this.code = code; this.details = details; }
}

export const itemsSchema = z.array(z.object({
  id: z.number().int().positive(),
  qty: z.number().int().min(1).max(999),
})).max(60);

const text = (min, max) => z.string().trim().min(min).max(max);
export const orderSchema = z.object({
  key: z.uuid(),
  lang: z.enum(LANGS),
  items: itemsSchema.min(1),
  expectedTotal: z.number().int(),
  name: text(3, 80),
  phone: z.string().transform((v, ctx) => {
    const phone = normalizePhone(v);
    if (!phone) ctx.addIssue({ code: 'custom', message: 'phone' });
    return phone;
  }),
  zone: z.coerce.number().int().positive(),
  city: text(2, 60),
  address: text(5, 250),
  notes: z.string().trim().max(400).default(''),
});

const mergeItems = (items) => {
  const map = new Map();
  for (const { id, qty } of items) map.set(id, (map.get(id) ?? 0) + qty);
  return map;
};

// Prices and stock always come from the database, never from the browser.
export async function quote(items, q) {
  const wanted = mergeItems(items);
  const rows = wanted.size ? await getProductsByIds([...wanted.keys()], q) : [];
  const byId = new Map(rows.map((p) => [p.id, p]));
  const lines = [...wanted].filter(([id]) => byId.has(id)).map(([id, qty]) => {
    const product = byId.get(id);
    const issue = !product.can_buy ? 'unavailable' : qty > product.stock ? 'onlyLeft' : null;
    return { product, qty, issue };
  });
  return {
    lines,
    missing: [...wanted.keys()].filter((id) => !byId.has(id)),
    subtotal: lines.filter((l) => l.product.can_buy).reduce((sum, l) => sum + l.product.price * l.qty, 0),
  };
}

export async function createOrder(input) {
  // The same key is sent on a retry, so a double tap or lost reply never creates two orders.
  const existing = await one('SELECT * FROM orders WHERE request_key = $1', [input.key]);
  if (existing) return existing;
  return tx(async (q) => {
    const { lines, missing, subtotal } = await quote(input.items, q);
    const [zone] = await q('SELECT * FROM zones WHERE id = $1 AND active', [input.zone]);
    if (!zone) throw new OrderError('changed');
    const total = subtotal + zone.fee;
    if (missing.length || lines.some((l) => l.issue) || total !== input.expectedTotal) throw new OrderError('changed');

    const [customer] = await q(
      `INSERT INTO customers (phone, name, city, address) VALUES ($1,$2,$3,$4)
       ON CONFLICT (phone) DO UPDATE SET name = excluded.name, city = excluded.city, address = excluded.address RETURNING id`,
      [input.phone, input.name, input.city, input.address]);
    const [{ id }] = await q(
      `INSERT INTO orders (request_key, customer_id, name, phone, zone_id, zone_name, city, address, notes, lang, subtotal, delivery_fee, total)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [input.key, customer.id, input.name, input.phone, zone.id, JSON.stringify({ ar: zone.name_ar, en: zone.name_en, he: zone.name_he }),
        input.city, input.address, input.notes, input.lang, subtotal, zone.fee, total]);
    for (const { product: p, qty } of lines) {
      await q('INSERT INTO order_items (order_id, product_id, sku, name, unit_price, qty) VALUES ($1,$2,$3,$4::jsonb,$5,$6)',
        [id, p.id, p.sku, JSON.stringify({ ar: p.name_ar, en: p.name_en, he: p.name_he }), p.price, qty]);
    }
    await q("INSERT INTO order_history (order_id, status) VALUES ($1, 'new')", [id]);
    const [order] = await q('UPDATE orders SET number = $1 WHERE id = $2 RETURNING *', [`ZV-${10000 + id}`, id]);
    return order;
  });
}

export const getOrderItems = (orderId) => query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY id', [orderId]);

/* A saved order may never be sent on WhatsApp, so stock is taken when the owner confirms
   it (or moves it further along) and given back when it is cancelled or reset to new. */
export async function setOrderStatus(id, status) {
  return tx(async (q) => {
    const [order] = await q('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id]);
    if (!order) throw new OrderError('not_found');
    if (order.status === status) return order;
    const needsStock = !['new', 'cancelled'].includes(status);
    if (needsStock !== order.stock_deducted) {
      const items = await q('SELECT * FROM order_items WHERE order_id = $1 AND product_id IS NOT NULL ORDER BY product_id', [id]);
      for (const it of items) {
        const delta = needsStock ? it.qty : -it.qty;
        const changed = await q(
          'UPDATE products SET stock = stock - $1, sold = GREATEST(0, sold + $1) WHERE id = $2 AND stock >= $1 RETURNING id', [delta, it.product_id]);
        if (!changed.length) throw new OrderError('insufficient_stock', it.sku);
      }
    }
    await q('INSERT INTO order_history (order_id, status) VALUES ($1,$2)', [id, status]);
    const [updated] = await q('UPDATE orders SET status = $1, stock_deducted = $2 WHERE id = $3 RETURNING *', [status, needsStock, id]);
    return updated;
  });
}
