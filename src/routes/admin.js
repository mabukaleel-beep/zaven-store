import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { changePassword, limiter, login, logout, requireAdmin, requireAppHeader } from '../lib/auth.js';
import { storeImage } from '../lib/images.js';
import { normalizePhone, slugify } from '../lib/text.js';
import { waLink } from '../lib/whatsapp.js';
import { one, query, tx } from '../db.js';
import { clearCache, searchText } from '../repo/catalog.js';
import { OrderError, STATUSES, getOrderItems, setOrderStatus } from '../repo/orders.js';
import { addDemo, removeDemo } from '../demo.js';
import { ART_KEYS } from '../views/art.js';

export const admin = Router();
const fail = (status, publicCode) => Object.assign(new Error(publicCode), { status, publicCode });
const idParam = (req) => z.coerce.number().int().positive().parse(req.params.id);

admin.use(requireAppHeader);
admin.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

const loginLimit = limiter(10, 15 * 60_000, { skipSuccessfulRequests: true });
admin.post('/login', loginLimit, async (req, res) => {
  const { username, password } = z.object({ username: z.string().max(60), password: z.string().max(200) }).parse(req.body);
  if (!(await login(res, username.trim(), password))) throw fail(401, 'bad_login');
  res.json({ ok: true });
});
admin.use(requireAdmin);
admin.post('/logout', async (req, res) => { await logout(req, res); res.json({ ok: true }); });
admin.post('/password', loginLimit, async (req, res) => {
  const b = z.object({ current: z.string().max(200), next: z.string().min(10).max(200) }).parse(req.body);
  if (!(await changePassword(req.admin, b.current, b.next))) throw fail(400, 'bad_password');
  await login(res, req.admin.username, b.next);
  res.json({ ok: true });
});

// Any successful change may affect cached storefront data.
admin.use((req, res, next) => { if (req.method !== 'GET') res.on('finish', clearCache); next(); });

/* ---------- images ---------- */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 10 } });
admin.post('/media', (req, res, next) => upload.array('images', 10)(req, res, (err) => next(err && fail(400, 'image_too_large'))), async (req, res) => {
  const ids = [];
  for (const file of req.files ?? []) {
    try { ids.push(await storeImage(file.buffer)); } catch { throw fail(400, 'bad_image'); }
  }
  res.status(201).json({ ids });
});
// Uploads that were never attached to anything, or were detached more than a day ago.
const cleanMedia = () => query(`DELETE FROM media m WHERE created_at < now() - interval '1 day'
  AND NOT EXISTS (SELECT 1 FROM product_images WHERE media_id = m.id) AND NOT EXISTS (SELECT 1 FROM categories WHERE image_id = m.id)
  AND NOT EXISTS (SELECT 1 FROM brands WHERE logo_id = m.id) AND NOT EXISTS (SELECT 1 FROM banners WHERE image_id = m.id)`);

/* ---------- overview ---------- */
admin.get('/overview', async (req, res) => {
  await cleanMedia();
  const [counts, products, low, recent, missing] = await Promise.all([
    query('SELECT status, count(*)::int AS n FROM orders GROUP BY status'),
    one('SELECT count(*)::int AS total, count(*) FILTER (WHERE active)::int AS active, count(*) FILTER (WHERE is_demo)::int AS demo FROM products'),
    query("SELECT id, sku, name_ar, stock FROM products WHERE active AND availability = 'available' AND stock <= 3 ORDER BY stock, id LIMIT 10"),
    query('SELECT id, number, name, total, status, created_at FROM orders ORDER BY id DESC LIMIT 8'),
    one("SELECT count(*)::int AS n FROM products WHERE name_en = '' OR name_he = ''"),
  ]);
  const month = await one(`SELECT count(*)::int AS orders, COALESCE(sum(total - delivery_fee), 0)::int AS sales FROM orders
    WHERE status = 'delivered' AND created_at >= date_trunc('month', now())`);
  res.json({ counts: Object.fromEntries(counts.map((c) => [c.status, c.n])), products, low, recent, untranslated: missing.n, month });
});

/* ---------- products ---------- */
const optionalId = z.number().int().positive().nullable().default(null);
const str = (max, min = 0) => z.string().trim().min(min).max(max);
const specSchema = z.object({ k_ar: str(80, 1), k_en: str(80).default(''), k_he: str(80).default(''), v_ar: str(300, 1), v_en: str(300).default(''), v_he: str(300).default('') });
const productSchema = z.object({
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9._-]{0,39}$/),
  name_ar: str(160, 2), name_en: str(160).default(''), name_he: str(160).default(''),
  description_ar: str(5000).default(''), description_en: str(5000).default(''), description_he: str(5000).default(''),
  specs: z.array(specSchema).max(40).default([]),
  price: z.number().int().positive().max(1e8), old_price: z.number().int().positive().max(1e8).nullable().default(null),
  brand_id: optionalId, category_id: z.number().int().positive(), subcategory_id: optionalId,
  availability: z.enum(['available', 'unavailable', 'soon']), stock: z.number().int().min(0).max(1e6),
  tags: z.array(str(40, 1)).max(20).default([]),
  featured: z.boolean(), is_new: z.boolean(), is_best: z.boolean(), active: z.boolean(),
  images: z.array(z.uuid()).max(12).default([]),
}).refine((p) => p.old_price == null || p.old_price > p.price, { path: ['old_price'] });

admin.get('/products', async (req, res) => {
  const products = await query(`SELECT p.id, p.sku, p.name_ar, p.name_en, p.name_he, p.price, p.old_price, p.stock, p.availability, p.active, p.featured, p.is_new, p.is_best,
      p.is_demo, p.sold, p.category_id, p.subcategory_id, p.brand_id, p.search_text, COALESCE(s.art, c.art) AS art,
      (SELECT media_id FROM product_images WHERE product_id = p.id ORDER BY sort LIMIT 1) AS image_id
    FROM products p JOIN categories c ON c.id = p.category_id LEFT JOIN categories s ON s.id = p.subcategory_id ORDER BY p.id DESC`);
  res.json({ products });
});
admin.get('/products/:id', async (req, res) => {
  const product = await one('SELECT * FROM products WHERE id = $1', [idParam(req)]);
  if (!product) throw fail(404, 'not_found');
  product.images = (await query('SELECT media_id FROM product_images WHERE product_id = $1 ORDER BY sort', [product.id])).map((r) => r.media_id);
  res.json({ product });
});
async function saveProduct(req, res, id) {
  const { images, ...p } = productSchema.parse(req.body);
  const [category, sub] = await Promise.all([
    one('SELECT * FROM categories WHERE id = $1 AND parent_id IS NULL', [p.category_id]),
    p.subcategory_id && one('SELECT * FROM categories WHERE id = $1 AND parent_id = $2', [p.subcategory_id, p.category_id])]);
  if (!category || (p.subcategory_id && !sub)) throw fail(400, 'bad_category');
  const row = { ...p, specs: JSON.stringify(p.specs), search_text: searchText(p) };
  const cols = Object.keys(row);
  const slots = cols.map((c, i) => `$${i + 1}${c === 'specs' ? '::jsonb' : ''}`);
  const savedId = await tx(async (q) => {
    if ((await q('SELECT 1 FROM products WHERE sku = $1 AND id <> $2', [p.sku, id ?? 0])).length) throw fail(409, 'sku_taken');
    const [saved] = id
      ? await q(`UPDATE products SET ${cols.map((c, i) => `${c} = ${slots[i]}`).join(', ')}, updated_at = now() WHERE id = $${cols.length + 1} RETURNING id`, [...Object.values(row), id])
      : await q(`INSERT INTO products (${cols.join(', ')}) VALUES (${slots.join(', ')}) RETURNING id`, Object.values(row));
    if (!saved) throw fail(404, 'not_found');
    await q('DELETE FROM product_images WHERE product_id = $1', [saved.id]);
    for (const [i, mediaId] of [...new Set(images)].entries()) await q('INSERT INTO product_images VALUES ($1,$2,$3)', [saved.id, mediaId, i]);
    return saved.id;
  });
  res.status(id ? 200 : 201).json({ id: savedId });
}
admin.post('/products', (req, res) => saveProduct(req, res));
admin.put('/products/:id', (req, res) => saveProduct(req, res, idParam(req)));
admin.patch('/products/:id', async (req, res) => {
  const b = z.object({ stock: z.number().int().min(0).max(1e6), featured: z.boolean(), active: z.boolean() }).partial().strict().parse(req.body);
  const keys = Object.keys(b);
  if (keys.length) await query(`UPDATE products SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')}, updated_at = now() WHERE id = $1`, [idParam(req), ...Object.values(b)]);
  res.json({ ok: true });
});
admin.delete('/products/:id', async (req, res) => {
  await query('DELETE FROM products WHERE id = $1', [idParam(req)]);
  res.json({ ok: true });
});
admin.post('/products/discount', async (req, res) => {
  const { ids, percent } = z.object({ ids: z.array(z.number().int().positive()).min(1).max(5000), percent: z.number().int().min(0).max(90) }).parse(req.body);
  // The discount is always taken from the full price, so applying it twice does not stack. 0 removes it.
  await query(percent === 0
    ? 'UPDATE products SET price = COALESCE(old_price, price), old_price = NULL, updated_at = now() WHERE id = ANY($1)'
    : `UPDATE products SET old_price = COALESCE(old_price, price), updated_at = now(),
         price = GREATEST(100, round(COALESCE(old_price, price) * (100 - $2::int) / 10000.0) * 100)::int
       WHERE id = ANY($1) AND COALESCE(old_price, price) > GREATEST(100, round(COALESCE(old_price, price) * (100 - $2::int) / 10000.0) * 100)`,
  percent === 0 ? [ids] : [ids, percent]);
  res.json({ ok: true });
});
admin.post('/demo', async (req, res) => { await addDemo(); res.json({ ok: true }); });
admin.delete('/demo', async (req, res) => { await removeDemo(); res.json({ ok: true }); });

/* ---------- simple resources: categories, brands, zones, banners ---------- */
const names = (max) => ({ name_ar: str(max, 1), name_en: str(max).default(''), name_he: str(max).default('') });
const art = z.enum(ART_KEYS);
const image = z.uuid().nullable().default(null);
const linkSchema = z.string().trim().max(300).regex(/^(\/(?!\/)|https:\/\/)/);

async function uniqueSlug(table, base, id) {
  const root = slugify(base) || table.slice(0, 3);
  for (let n = 1; ; n++) {
    const slug = n === 1 && slugify(base) ? root : `${root}-${n}`;
    if (!(await one(`SELECT 1 FROM ${table} WHERE slug = $1 AND id <> $2`, [slug, id ?? 0]))) return slug;
  }
}

const resources = {
  categories: {
    schema: z.object({ ...names(80), parent_id: optionalId, art, image_id: image, active: z.boolean().default(true) }),
    list: `SELECT c.*, (SELECT count(*)::int FROM products p WHERE p.category_id = c.id OR p.subcategory_id = c.id) AS products FROM categories c ORDER BY sort, id`,
    async before(row, id) {
      if (row.parent_id) {
        const parent = await one('SELECT * FROM categories WHERE id = $1', [row.parent_id]);
        if (!parent || parent.parent_id || parent.id === id) throw fail(400, 'bad_parent');
        if (id && (await one('SELECT 1 FROM categories WHERE parent_id = $1', [id]))) throw fail(409, 'has_children');
      }
      const current = id && (await one('SELECT * FROM categories WHERE id = $1', [id]));
      if (current && current.parent_id !== row.parent_id && (await one('SELECT 1 FROM products WHERE category_id = $1 OR subcategory_id = $1', [id]))) throw fail(409, 'move_has_products');
      if (!id) row.slug = await uniqueSlug('categories', row.name_en);
    },
    async beforeDelete(id) {
      if (await one('SELECT 1 FROM categories WHERE parent_id = $1', [id])) throw fail(409, 'has_children');
      if (await one('SELECT 1 FROM products WHERE category_id = $1 OR subcategory_id = $1', [id])) throw fail(409, 'has_products');
    },
  },
  brands: {
    schema: z.object({ name: str(60, 1), logo_id: image }),
    list: 'SELECT b.*, (SELECT count(*)::int FROM products WHERE brand_id = b.id) AS products FROM brands b ORDER BY sort, name',
    async before(row, id) { if (!id) row.slug = await uniqueSlug('brands', row.name); },
  },
  zones: {
    schema: z.object({ ...names(60), fee: z.number().int().min(0).max(1e6), active: z.boolean().default(true) }),
    list: 'SELECT * FROM zones ORDER BY sort, id',
  },
  banners: {
    schema: z.object({
      placement: z.enum(['hero', 'promo']), title_ar: str(120, 1), title_en: str(120).default(''), title_he: str(120).default(''),
      text_ar: str(240).default(''), text_en: str(240).default(''), text_he: str(240).default(''),
      cta_ar: str(40).default(''), cta_en: str(40).default(''), cta_he: str(40).default(''),
      link: linkSchema, art, image_id: image, active: z.boolean().default(true),
    }),
    list: 'SELECT * FROM banners ORDER BY placement, sort, id',
  },
};
for (const [table, r] of Object.entries(resources)) {
  admin.get(`/${table}`, async (req, res) => res.json({ [table]: await query(r.list) }));
  admin.post(`/${table}`, async (req, res) => {
    const row = r.schema.parse(req.body);
    await r.before?.(row);
    row.sort = (await one(`SELECT COALESCE(max(sort), 0) + 1 AS n FROM ${table} WHERE sort < 999`)).n;
    const cols = Object.keys(row);
    const saved = await one(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`, Object.values(row));
    res.status(201).json(saved);
  });
  admin.put(`/${table}/order`, async (req, res) => {
    const { ids } = z.object({ ids: z.array(z.number().int().positive()).max(500) }).parse(req.body);
    await tx(async (q) => { for (const [i, id] of ids.entries()) await q(`UPDATE ${table} SET sort = $1 WHERE id = $2`, [i, id]); });
    res.json({ ok: true });
  });
  admin.put(`/${table}/:id`, async (req, res) => {
    const id = idParam(req);
    const row = r.schema.parse(req.body);
    await r.before?.(row, id);
    const cols = Object.keys(row);
    const saved = await one(`UPDATE ${table} SET ${cols.map((c, i) => `${c} = $${i + 1}`).join(', ')} WHERE id = $${cols.length + 1} RETURNING *`, [...Object.values(row), id]);
    if (!saved) throw fail(404, 'not_found');
    res.json(saved);
  });
  admin.delete(`/${table}/:id`, async (req, res) => {
    const id = idParam(req);
    await r.beforeDelete?.(id);
    await query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    res.json({ ok: true });
  });
}
admin.get('/meta', (req, res) => res.json({ art: ART_KEYS, username: req.admin.username }));

/* ---------- orders ---------- */
admin.get('/orders', async (req, res) => {
  const f = z.object({ status: z.enum(STATUSES).optional().or(z.literal('')), q: z.string().max(80).default(''), page: z.coerce.number().int().min(1).default(1) }).parse(req.query);
  const params = [], where = ['true'];
  if (f.status) where.push(`status = $${params.push(f.status)}`);
  if (f.q.trim()) {
    const like = `%${(normalizePhone(f.q) ?? f.q.trim()).replace(/[\\%_]/g, '\\$&')}%`;
    where.push(`(number ILIKE $${params.push(like)} OR name ILIKE $${params.length} OR phone LIKE $${params.length})`);
  }
  const condition = where.join(' AND ');
  const total = (await one(`SELECT count(*)::int AS n FROM orders WHERE ${condition}`, [...params])).n;
  const orders = await query(`SELECT id, number, name, phone, zone_name, city, total, status, created_at FROM orders WHERE ${condition}
    ORDER BY id DESC LIMIT 30 OFFSET $${params.push((f.page - 1) * 30)}`, params);
  res.json({ orders, total, pages: Math.max(1, Math.ceil(total / 30)) });
});
admin.get('/orders/:id', async (req, res) => {
  const order = await one('SELECT * FROM orders WHERE id = $1', [idParam(req)]);
  if (!order) throw fail(404, 'not_found');
  const [items, history, customer] = await Promise.all([
    getOrderItems(order.id), query('SELECT status, created_at FROM order_history WHERE order_id = $1 ORDER BY id', [order.id]),
    one('SELECT count(*)::int AS n FROM orders WHERE customer_id = $1', [order.customer_id])]);
  // A WhatsApp account is registered under either prefix and the customer typed neither, so offer both.
  const chats = ['970', '972'].map((prefix) => ({ prefix, url: waLink(prefix + order.phone.slice(1)) }));
  res.json({ order, items, history, customerOrders: customer.n, chats });
});
admin.patch('/orders/:id', async (req, res) => {
  const { status } = z.object({ status: z.enum(STATUSES) }).parse(req.body);
  try {
    res.json({ order: await setOrderStatus(idParam(req), status) });
  } catch (err) {
    if (err instanceof OrderError) return res.status(409).json({ error: err.code, detail: err.details });
    throw err;
  }
});

/* ---------- settings ---------- */
const settingsSchema = z.object({
  whatsapp: z.string().transform((v) => v.replace(/\D/g, '')).pipe(z.string().min(10).max(15)),
  facebook: z.url({ protocol: /^https$/ }), instagram: z.url({ protocol: /^https$/ }),
});
admin.get('/settings', async (req, res) =>
  res.json(Object.fromEntries((await query("SELECT key, value FROM settings WHERE key <> 'seeded'")).map((r) => [r.key, r.value]))));
admin.put('/settings', async (req, res) => {
  for (const [k, v] of Object.entries(settingsSchema.parse(req.body))) {
    await query('INSERT INTO settings VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [k, v]);
  }
  res.json({ ok: true });
});
