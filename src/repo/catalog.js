import { query, one } from '../db.js';
import { normalize } from '../lib/text.js';

export const PAGE_SIZE = 24;
export const NEW_DAYS = 45;

export const searchText = (p) =>
  normalize([p.sku, p.name_ar, p.name_en, p.name_he, ...(p.tags ?? [])].join(' '));

/* Categories, brands, zones and settings appear on every page, so they are kept in
   memory. Admin edits clear the cache; the short lifetime covers a second instance. */
const cache = new Map();
const TTL = 30_000;
const cached = async (key, load) => {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = await load();
  cache.set(key, { value, until: Date.now() + TTL });
  return value;
};
export const clearCache = () => cache.clear();

export const getSettings = () => cached('settings', async () =>
  Object.fromEntries((await query('SELECT key, value FROM settings')).map((r) => [r.key, r.value])));
export const getZones = () => cached('zones', () => query('SELECT * FROM zones WHERE active ORDER BY sort, id'));
export const getBanners = () => cached('banners', () => query('SELECT * FROM banners WHERE active ORDER BY sort, id'));
export const getBrands = () => cached('brands', () =>
  query('SELECT b.* FROM brands b WHERE EXISTS (SELECT 1 FROM products p WHERE p.brand_id = b.id AND p.active) ORDER BY sort, name'));
export const getCategoryTree = () => cached('categories', async () => {
  const rows = await query('SELECT * FROM categories WHERE active ORDER BY sort, id');
  return rows.filter((c) => !c.parent_id).map((c) => ({ ...c, children: rows.filter((x) => x.parent_id === c.id) }));
});
export async function findCategory(slug) {
  for (const parent of await getCategoryTree()) {
    if (parent.slug === slug) return { category: parent, parent: null };
    const child = parent.children.find((c) => c.slug === slug);
    if (child) return { category: child, parent };
  }
  return null;
}

const SELECT = `
  SELECT p.*, b.name AS brand_name, b.slug AS brand_slug, COALESCE(s.art, c.art) AS art,
    (SELECT media_id FROM product_images i WHERE i.product_id = p.id ORDER BY sort LIMIT 1) AS image_id,
    (p.active AND p.availability = 'available' AND p.stock > 0) AS can_buy
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN categories s ON s.id = p.subcategory_id
  LEFT JOIN brands b ON b.id = p.brand_id`;

const SORTS = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id DESC',
  price_desc: 'p.price DESC, p.id DESC',
  best: 'p.sold DESC, p.is_best DESC, p.id DESC',
};
export const SORT_KEYS = Object.keys(SORTS);

const COLLECTIONS = {
  new: `(p.is_new OR p.created_at > now() - interval '${NEW_DAYS} days')`,
  best: '(p.is_best OR p.sold > 0)',
  offers: 'p.old_price IS NOT NULL',
  featured: 'p.featured',
};

export async function listProducts({ q, category, brands = [], min, max, stock, sort = 'newest', page = 1, collection, exclude, limit = PAGE_SIZE }) {
  const params = [];
  const bind = (v) => `$${params.push(v)}`;
  // `scope` is what the shopper is browsing; filters narrow it. The brand list uses only the scope.
  const scope = ['p.active'];
  if (category) scope.push(`${category.parent_id ? 'p.subcategory_id' : 'p.category_id'} = ${bind(category.id)}`);
  if (collection) scope.push(COLLECTIONS[collection]);
  if (exclude) scope.push(`p.id <> ${bind(exclude)}`);
  for (const word of normalize(q).split(' ').filter(Boolean).slice(0, 8)) {
    const like = bind(`%${word.replace(/[\\%_]/g, '\\$&')}%`);
    scope.push(`(p.search_text LIKE ${like} OR lower(b.name) LIKE ${like})`);
  }
  const brandRows = await query(
    `SELECT b.slug, b.name, count(*)::int AS n FROM products p JOIN brands b ON b.id = p.brand_id
     WHERE ${scope.join(' AND ')} GROUP BY b.id ORDER BY b.name`, [...params]);

  const where = [...scope];
  if (brands.length) where.push(`b.slug = ANY(${bind(brands)})`);
  if (min != null) where.push(`p.price >= ${bind(min)}`);
  if (max != null) where.push(`p.price <= ${bind(max)}`);
  if (stock) where.push("p.availability = 'available' AND p.stock > 0");
  const condition = where.join(' AND ');
  const { n: total } = await one(`SELECT count(*)::int AS n FROM products p LEFT JOIN brands b ON b.id = p.brand_id WHERE ${condition}`, [...params]);
  const pages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(Math.max(1, page), pages);
  const items = await query(
    `${SELECT} WHERE ${condition} ORDER BY ${SORTS[sort] ?? SORTS.newest} LIMIT ${bind(limit)} OFFSET ${bind((current - 1) * limit)}`, params);
  return { items, total, pages, page: current, brandOptions: brandRows };
}

export async function getProduct(sku) {
  const p = await one(`${SELECT} WHERE p.sku = $1 AND p.active`, [sku.toUpperCase()]);
  if (!p) return null;
  p.images = (await query('SELECT media_id FROM product_images WHERE product_id = $1 ORDER BY sort', [p.id])).map((r) => r.media_id);
  return p;
}
export const getProductsByIds = (ids, q = query) => q(`${SELECT} WHERE p.id = ANY($1)`, [ids]);
