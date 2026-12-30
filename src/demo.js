// Sample products for trying the store out. Every one is labelled as a sample in its name,
// number and description, and all of them are removed together from the dashboard.
import { query, one, tx } from './db.js';
import { artSvg } from './views/art.js';
import { storeImage } from './lib/images.js';
import { searchText } from './repo/catalog.js';

const ITEMS = [
  // sub/category slug, art, price, old price, stock, flags
  ['gaming-controllers', 'controller', 100, 125, 10, 'fnb'], ['gaming-headsets', 'headset', 150, null, 8, 'fn'],
  ['gaming-keyboards', 'keyboard', 200, 240, 5, 'fnb'], ['gaming-mice', 'mouse', 80, null, 12, 'fb'],
  ['gaming-mousepads', 'mousepad', 40, null, 20, 'n'], ['playstation-accessories', 'console', 90, null, 0, ''],
  ['chargers-adapters', 'charger', 50, 65, 25, 'fnb'], ['cables-connectors', 'cable', 20, null, 40, 'b'],
  ['power-banks', 'powerbank', 110, null, 9, 'fn'], ['bluetooth-earphones', 'earbuds', 120, 150, 7, 'fnb'],
  ['headphones', 'headphones', 130, null, 6, 'n'], ['speakers-audio', 'speaker', 140, null, 4, 'fb'],
  ['smart-watches', 'watch', 180, 210, 3, 'f'], ['tv-accessories', 'tv', 60, null, 11, ''],
];

export async function addDemo() {
  if (await one('SELECT 1 FROM products WHERE is_demo LIMIT 1')) return;
  const names = { ar: 'منتج تجريبي', en: 'Sample product', he: 'מוצר לדוגמה' };
  const note = {
    ar: 'هذا منتج تجريبي لاختبار الموقع فقط. الاسم والسعر والكمية ليست حقيقية.',
    en: 'This is a sample for testing the site only. Its name, price and stock are not real.',
    he: 'זהו מוצר לדוגמה לבדיקת האתר בלבד. השם, המחיר והמלאי אינם אמיתיים.',
  };
  const specs = [{ k_ar: 'نوع البيانات', k_en: 'Data type', k_he: 'סוג נתונים', v_ar: 'تجريبية', v_en: 'Sample', v_he: 'לדוגמה' }];
  const images = [];
  for (const it of ITEMS) images.push(await storeImage(Buffer.from(artSvg(it[1], { size: 1000, plate: true }))));
  await tx(async (q) => {
    const [brand] = await q("INSERT INTO brands (name, slug, sort) VALUES ('Sample brand', 'sample-brand', 999) ON CONFLICT (slug) DO UPDATE SET name = excluded.name RETURNING id");
    for (const [i, [slug, , price, old, stock, flags]] of ITEMS.entries()) {
      const [cat] = await q('SELECT * FROM categories WHERE slug = $1', [slug]);
      if (!cat) continue;
      const p = {
        sku: `DEMO-${String(i + 1).padStart(3, '0')}`,
        name_ar: `${names.ar}: ${cat.name_ar}`, name_en: `${names.en}: ${cat.name_en}`, name_he: `${names.he}: ${cat.name_he}`, tags: [],
      };
      const [row] = await q(
        `INSERT INTO products (sku, name_ar, name_en, name_he, description_ar, description_en, description_he, specs, price, old_price,
           brand_id, category_id, subcategory_id, stock, featured, is_new, is_best, is_demo, search_text)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13,$14,$15,$16,$17,true,$18) RETURNING id`,
        [p.sku, p.name_ar, p.name_en, p.name_he, note.ar, note.en, note.he, JSON.stringify(specs), price * 100, old && old * 100,
          brand.id, cat.parent_id ?? cat.id, cat.parent_id ? cat.id : null, stock,
          flags.includes('f'), flags.includes('n'), flags.includes('b'), searchText(p)]);
      await q('INSERT INTO product_images VALUES ($1,$2,0)', [row.id, images[i]]);
    }
  });
}

export async function removeDemo() {
  await query('DELETE FROM media WHERE id IN (SELECT media_id FROM product_images i JOIN products p ON p.id = i.product_id WHERE p.is_demo)');
  await query('DELETE FROM products WHERE is_demo');
  await query("DELETE FROM brands WHERE slug = 'sample-brand' AND NOT EXISTS (SELECT 1 FROM products WHERE brand_id = brands.id)");
}
