import { Router } from 'express';
import { LANGS, field, translator } from '../i18n.js';
import { config } from '../config.js';
import { one, query } from '../db.js';
import { latinDigits } from '../lib/text.js';
import { orderMessage, waLink } from '../lib/whatsapp.js';
import * as catalog from '../repo/catalog.js';
import { getOrderItems } from '../repo/orders.js';
import { homePage } from '../views/home.js';
import { listingPage } from '../views/listing.js';
import { productPage } from '../views/product.js';
import { cartPage, checkoutPage, deliveryPage, messagePage, orderPage, privacyPage } from '../views/pages.js';

const version = Date.now().toString(36);
const LANG_COOKIE = 'zaven_lang';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function buildContext(req) {
  const lang = req.lang;
  const [settings, categories, zones] = await Promise.all([catalog.getSettings(), catalog.getCategoryTree(), catalog.getZones()]);
  return {
    lang, t: translator(lang), base: lang === 'ar' ? '' : `/${lang}`, version, settings, categories, zones,
    path: req.path, url: req.url, waUrl: waLink(settings.whatsapp),
  };
}
const show = (fn) => async (req, res, next) => {
  const ctx = await buildContext(req);
  const out = await fn(ctx, req, res, next);
  if (typeof out === 'string') res.type('html').send(out);
};
const notFound = (ctx, res) => { res.status(404); return messagePage(ctx, 'notFound', 'notFoundText'); };

function readFilters(req) {
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const num = (v) => { const n = parseFloat(latinDigits(str(v))); return Number.isFinite(n) && n >= 0 && n < 1e6 ? n : null; };
  const { q, cat, brand, min, max, stock, sort, view, page } = req.query;
  return {
    q: str(q).slice(0, 80), cat: str(cat), brands: [brand].flat().filter((b) => typeof b === 'string' && b).slice(0, 30),
    min: num(min), max: num(max), stock: stock === '1',
    sort: catalog.SORT_KEYS.includes(sort) ? sort : 'newest', view: view === 'list' ? 'list' : 'grid', page: parseInt(page, 10) || 1,
  };
}
const toAgorot = (n) => (n == null ? null : Math.round(n * 100));
const search = (f, extra) => catalog.listProducts({ ...f, min: toAgorot(f.min), max: toAgorot(f.max), ...extra });

const pages = Router();

pages.get('/', show(async (ctx) => {
  const take = (collection, sort) => catalog.listProducts({ collection, sort, limit: 8 }).then((r) => r.items);
  const [banners, featured, fresh, best, offers, brands] = await Promise.all([
    catalog.getBanners(), take('featured'), take('new'), take('best', 'best'), take('offers'), catalog.getBrands()]);
  return homePage(ctx, { banners, featured, fresh, best, offers, brands });
}));

const listing = ({ action, titleKey, collection }) => show(async (ctx, req, res) => {
  const f = readFilters(req);
  if (!req.query.sort && collection === 'best') f.sort = 'best';
  const found = f.cat ? await catalog.findCategory(f.cat) : null;
  if (f.cat && !found) return notFound(ctx, res);
  ctx.q = f.q;
  const result = await search(f, { collection, category: found?.category });
  const title = f.q ? ctx.t('resultsFor', { q: f.q }) : found && !collection ? field(found.category, 'name', ctx.lang) : ctx.t(titleKey);
  return listingPage(ctx, {
    title, action, trail: [[title]], f, result,
    noindex: Object.keys(req.query).some((k) => k !== 'page'),
  });
});
pages.get('/products', listing({ action: '/products', titleKey: 'allProducts' }));
pages.get('/new', listing({ action: '/new', titleKey: 'newArrivals', collection: 'new' }));
pages.get('/best-sellers', listing({ action: '/best-sellers', titleKey: 'bestSellers', collection: 'best' }));
pages.get('/offers', listing({ action: '/offers', titleKey: 'offers', collection: 'offers' }));

pages.get('/category/:slug', show(async (ctx, req, res) => {
  const found = await catalog.findCategory(req.params.slug);
  if (!found) return notFound(ctx, res);
  const { category, parent } = found;
  const f = { ...readFilters(req), cat: category.slug };
  const result = await search(f, { category });
  const name = field(category, 'name', ctx.lang);
  return listingPage(ctx, {
    title: name, action: '/products', f, result, subcategories: category.children,
    trail: [...(parent ? [[field(parent, 'name', ctx.lang), `/category/${parent.slug}`]] : []), [name]],
  });
}));

pages.get('/product/:sku', show(async (ctx, req, res) => {
  const product = await catalog.getProduct(req.params.sku);
  if (!product) return notFound(ctx, res);
  const category = ctx.categories.find((c) => c.id === product.category_id);
  const subcategory = category?.children.find((c) => c.id === product.subcategory_id);
  const scope = subcategory ?? category;
  let related = scope ? (await catalog.listProducts({ category: scope, exclude: product.id, limit: 4 })).items : [];
  if (related.length < 4 && subcategory) {
    const more = (await catalog.listProducts({ category, exclude: product.id, limit: 8 })).items;
    related = [...related, ...more.filter((m) => !related.some((r) => r.id === m.id))].slice(0, 4);
  }
  return productPage(ctx, { product, related, category, subcategory });
}));

pages.get('/cart', show((ctx) => cartPage(ctx)));
pages.get('/checkout', show((ctx) => checkoutPage(ctx)));
pages.get('/delivery', show((ctx) => deliveryPage(ctx)));
pages.get('/privacy', show((ctx) => privacyPage(ctx)));
pages.get('/order/:token', show(async (ctx, req, res) => {
  const order = UUID.test(req.params.token) ? await one('SELECT * FROM orders WHERE token = $1', [req.params.token]) : null;
  if (!order) return notFound(ctx, res);
  res.set('Cache-Control', 'private, no-store').set('Referrer-Policy', 'no-referrer');
  const items = await getOrderItems(order.id);
  return orderPage(ctx, { order, items, waUrl: waLink(ctx.settings.whatsapp, orderMessage(order, items)) });
}));
pages.use(show((ctx, req, res) => notFound(ctx, res)));

export const store = Router();

store.get('/set-language/:lang', (req, res) => {
  const lang = LANGS.includes(req.params.lang) ? req.params.lang : 'ar';
  let to = typeof req.query.to === 'string' ? req.query.to : '/';
  if (!/^\/(?![/\\])/.test(to)) to = '/'; // only paths inside this site
  res.cookie(LANG_COOKIE, lang, { maxAge: 365 * 864e5, sameSite: 'lax', httpOnly: true, secure: config.production });
  res.redirect(302, lang === 'ar' ? to : `/${lang}${to === '/' ? '' : to}`);
});

store.get('/robots.txt', (req, res) =>
  res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /set-language/\nSitemap: ${config.siteUrl}/sitemap.xml\n`));

store.get('/sitemap.xml', async (req, res) => {
  const products = await query('SELECT sku, updated_at FROM products WHERE active AND NOT is_demo ORDER BY id LIMIT 15000');
  const cats = (await catalog.getCategoryTree()).flatMap((c) => [c, ...c.children]);
  const paths = [['/'], ['/products'], ['/new'], ['/best-sellers'], ['/offers'], ['/delivery'],
    ...cats.map((c) => [`/category/${c.slug}`]), ...products.map((p) => [`/product/${encodeURIComponent(p.sku)}`, p.updated_at])];
  const loc = (l, p) => `${config.siteUrl}${l === 'ar' ? '' : `/${l}`}${p === '/' && l !== 'ar' ? '' : p}`;
  const urls = paths.flatMap(([p, date]) => LANGS.map((l) =>
    `<url><loc>${loc(l, p)}</loc>${date ? `<lastmod>${new Date(date).toISOString()}</lastmod>` : ''}</url>`));
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
});

// Arabic lives at the root; /en and /he carry the other two. A remembered language wins on unprefixed links.
store.use(['/en', '/he'], (req, res, next) => { req.lang = req.baseUrl.slice(1); next(); }, pages);
store.use((req, res, next) => {
  const saved = req.cookies[LANG_COOKIE];
  if (req.method === 'GET' && (saved === 'en' || saved === 'he')) return res.redirect(302, `/${saved}${req.url === '/' ? '' : req.url}`);
  req.lang = 'ar';
  next();
}, pages);

export async function storeError(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (!(err.status >= 400 && err.status < 500)) console.error(err);
  req.lang ??= 'ar';
  try {
    res.status(err.status ?? 500).type('html').send(messagePage(await buildContext(req), 'errorTitle', 'errorText'));
  } catch {
    res.status(500).type('text').send('ZAVEN: service unavailable, please try again shortly.');
  }
}
