import { one, tx } from './db.js';
import { categories } from './categories.js';

export async function seedDefaults() {
  if (await one("SELECT 1 FROM settings WHERE key = 'seeded'")) return;
  await tx(async (q) => {
    const add = async ([slug, art, ar, en, he, children = []], sort, parent = null) => {
      const [row] = await q(
        'INSERT INTO categories (slug, art, name_ar, name_en, name_he, sort, parent_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',
        [slug, art, ar, en, he, sort, parent]);
      for (const [i, child] of children.entries()) await add(child, i, row.id);
    };
    for (const [i, c] of categories.entries()) await add(c, i);

    for (const [i, z] of [
      ['الضفة الغربية', 'West Bank', 'הגדה המערבית', 2000],
      ['القدس', 'Jerusalem', 'ירושלים', 3000],
      ['مناطق أخرى', 'Other areas', 'אזורים אחרים', 6000],
    ].entries()) await q('INSERT INTO zones (name_ar, name_en, name_he, fee, sort) VALUES ($1,$2,$3,$4,$5)', [...z, i]);

    for (const [i, b] of [
      ['hero', 'ألعاب وجوال وكمبيوتر، لباب بيتك', 'Gaming, phone and computer gear, to your door', 'גיימינג, סלולר ומחשבים, עד הבית',
        'اطلب عبر واتساب وادفع نقداً لما تستلم.', 'Order on WhatsApp and pay in cash when it arrives.', 'מזמינים בוואטסאפ ומשלמים במזומן במסירה.',
        'تصفح المنتجات', 'Browse products', 'לכל המוצרים', '/products', 'controller'],
      ['promo', 'جهّز زاوية اللعب', 'Set up your gaming corner', 'מקימים פינת גיימינג',
        'كيبوردات وماوسات وسماعات وأيدي تحكم.', 'Keyboards, mice, headsets and controllers.', 'מקלדות, עכברים, אוזניות ושלטים.',
        'قسم الألعاب', 'Shop gaming', 'לגיימינג', '/category/gaming-accessories', 'headset'],
      ['promo', 'شحن وصوت لجوالك', 'Power and sound for your phone', 'טעינה וסאונד לטלפון',
        'شواحن وكوابل وباور بانك.', 'Chargers, cables and power banks.', 'מטענים, כבלים וסוללות ניידות.',
        'إكسسوارات الجوال', 'Shop phone gear', 'לאביזרי סלולר', '/category/phone-accessories', 'earbuds'],
    ].entries()) await q(
      `INSERT INTO banners (placement, title_ar, title_en, title_he, text_ar, text_en, text_he, cta_ar, cta_en, cta_he, link, art, sort)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`, [...b, i]);

    for (const [k, v] of Object.entries({
      seeded: '1',
      whatsapp: '972597294657',
      facebook: 'https://www.facebook.com/profile.php?id=61595898105325',
      instagram: 'https://www.instagram.com/zaven_ps/',
    })) await q('INSERT INTO settings VALUES ($1,$2)', [k, v]);
  });
}
