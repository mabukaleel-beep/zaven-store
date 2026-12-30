import { Router } from 'express';
import { z } from 'zod';
import { LANGS, field } from '../i18n.js';
import { limiter } from '../lib/auth.js';
import { orderMessage, waLink } from '../lib/whatsapp.js';
import { getSettings } from '../repo/catalog.js';
import { OrderError, createOrder, getOrderItems, itemsSchema, orderSchema, quote } from '../repo/orders.js';
import { productImage } from '../views/components.js';

export const api = Router();

const quoteSchema = z.object({ lang: z.enum(LANGS), items: itemsSchema });
api.post('/quote', limiter(300, 60_000), async (req, res) => {
  const { lang, items } = quoteSchema.parse(req.body);
  const q = await quote(items);
  res.json({
    missing: q.missing, subtotal: q.subtotal,
    lines: q.lines.map(({ product: p, qty, issue }) => ({
      id: p.id, sku: p.sku, name: field(p, 'name', lang), price: p.price, oldPrice: p.old_price, stock: p.can_buy ? p.stock : 0,
      image: productImage(p), qty, issue,
    })),
  });
});

// Generous on purpose: many customers of one mobile network can share a single address.
api.post('/orders', limiter(40, 10 * 60_000), async (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'invalid', fields: [...new Set(parsed.error.issues.map((i) => i.path[0]))] });
  try {
    const order = await createOrder(parsed.data);
    const [items, settings] = await Promise.all([getOrderItems(order.id), getSettings()]);
    res.status(201).json({ token: order.token, number: order.number, whatsapp: waLink(settings.whatsapp, orderMessage(order, items)) });
  } catch (err) {
    if (err instanceof OrderError) return res.status(409).json({ error: err.code });
    throw err;
  }
});
