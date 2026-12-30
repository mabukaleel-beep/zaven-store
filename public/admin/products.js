import { fill, area, ask, attempt, btn, call, check, dialog, field, h, head, images, money, readForm, select, text, thumb, toAgorot, toast, triple } from './ui.js';

const AVAILABILITY = { available: 'متوفر', unavailable: 'غير متوفر', soon: 'قريباً' };
const norm = (s) => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

export async function products(root, go) {
  const [{ products: all }, { categories }] = await Promise.all([call('GET', '/products'), call('GET', '/categories')]);
  const catName = new Map(categories.map((c) => [c.id, c.name_ar]));
  const picked = new Set();
  const view = { q: '', cat: '', show: '' };
  const body = h('tbody'), count = h('span', { class: 'muted' }), bulk = h('div', { class: 'bar', hidden: true });
  const filters = {
    '': () => true, featured: (p) => p.featured, discount: (p) => p.old_price, out: (p) => p.stock === 0 || p.availability !== 'available',
    hidden: (p) => !p.active, untranslated: (p) => !p.name_en || !p.name_he,
  };
  const visible = () => all.filter((p) => norm(view.q).split(' ').every((w) => p.search_text.includes(w))
    && (!view.cat || p.category_id === Number(view.cat) || p.subcategory_id === Number(view.cat)) && filters[view.show](p));
  const paintBulk = () => { bulk.hidden = !picked.size; bulk.firstChild.textContent = `محدد: ${picked.size}`; };
  const paint = () => {
    const rows = visible();
    count.textContent = `العدد: ${rows.length}`;
    fill(body, ...rows.slice(0, 200).map((p) => h('tr', { class: p.active ? '' : 'off' },
      h('td', {}, h('input', { type: 'checkbox', checked: picked.has(p.id), 'aria-label': `تحديد ${p.name_ar}`, onchange: (e) => { e.target.checked ? picked.add(p.id) : picked.delete(p.id); paintBulk(); } })),
      h('td', {}, thumb(p)),
      h('td', {}, h('a', { href: `#/products/${p.id}` }, p.name_ar), h('div', { class: 'muted' }, h('bdi', {}, p.sku), `، ${catName.get(p.subcategory_id ?? p.category_id)}`, !p.active && ' (مخفي)')),
      h('td', {}, money(p.price), p.old_price && h('div', { class: 'muted' }, h('s', {}, money(p.old_price)))),
      h('td', {}, h('input', { class: 'stock', type: 'number', min: 0, value: p.stock, 'aria-label': `كمية ${p.name_ar}`, onchange: async (e) => {
        const stock = Math.max(0, parseInt(e.target.value, 10) || 0); e.target.value = stock;
        if (await attempt(() => call('PATCH', `/products/${p.id}`, { stock }), 'انحفظت الكمية')) p.stock = stock; else e.target.value = p.stock;
      } })),
      h('td', {}, h('input', { type: 'checkbox', checked: p.featured, 'aria-label': `مميز: ${p.name_ar}`, onchange: async (e) => {
        if (await attempt(() => call('PATCH', `/products/${p.id}`, { featured: e.target.checked }), 'انحفظ')) p.featured = e.target.checked; else e.target.checked = p.featured;
      } })),
      h('td', {}, h('div', { class: 'actions' }, h('a', { class: 'btn line small', href: `#/products/${p.id}` }, 'تعديل'),
        btn('حذف', async () => { if (await ask(`حذف «${p.name_ar}»؟`, 'بينحذف نهائياً مع صوره. الطلبات القديمة بتضل محفوظة. إذا بدك تخفيه بس، عدّله وشيل علامة «ظاهر بالمتجر».') && await attempt(() => call('DELETE', `/products/${p.id}`), 'انحذف المنتج')) go(); }, 'line small danger'))))));
    if (rows.length > 200) body.append(h('tr', {}, h('td', { colspan: 7, class: 'muted' }, 'معروض أول 200 منتج. استخدم البحث للوصول للباقي.')));
  };
  const discount = async (percent) => {
    if (await attempt(() => call('POST', '/products/discount', { ids: [...picked], percent }), percent ? 'انطبق الخصم' : 'رجعت الأسعار الأصلية')) go();
  };
  bulk.append(h('strong'), btn('عمل خصم', () => dialog('خصم على المنتجات المحددة', field('نسبة الخصم %', text('percent', '', { type: 'number', min: 1, max: 90, required: true }), 'بينحسب من السعر الأصلي وبيتقرّب لأقرب شيكل.'), async (v) => {
    await call('POST', '/products/discount', { ids: [...picked], percent: Number(v.percent) }); toast('انطبق الخصم'); go();
  }, 'تطبيق الخصم'), 'small'), btn('إلغاء الخصم', () => discount(0), 'line small'));
  fill(root, head('المنتجات', h('a', { class: 'btn', href: '#/products/new' }, 'إضافة منتج')), h('section', { class: 'panel' },
    h('div', { class: 'bar' },
      h('input', { type: 'search', placeholder: 'اسم أو رقم المنتج', 'aria-label': 'بحث بالمنتجات', oninput: (e) => { view.q = e.target.value; paint(); } }),
      select('cat', [['', 'كل الأقسام'], ...tree(categories).map((c) => [c.id, (c.parent_id ? '— ' : '') + c.name_ar])], '', { 'aria-label': 'القسم', onchange: (e) => { view.cat = e.target.value; paint(); } }),
      select('show', [['', 'الكل'], ['featured', 'المميزة'], ['discount', 'عليها خصم'], ['out', 'غير متوفرة'], ['hidden', 'مخفية'], ['untranslated', 'ناقصها ترجمة']], '', { 'aria-label': 'عرض', onchange: (e) => { view.show = e.target.value; paint(); } }), count),
    bulk,
    all.length ? h('div', { class: 'table' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, h('input', { type: 'checkbox', 'aria-label': 'تحديد الكل', onchange: (e) => { visible().forEach((p) => (e.target.checked ? picked.add(p.id) : picked.delete(p.id))); paintBulk(); paint(); } })), ['', 'المنتج', 'السعر', 'المخزون', 'مميز', ''].map((x) => h('th', {}, x)))), body))
      : h('p', { class: 'muted' }, 'ما في منتجات بعد. ابدأ من زر «إضافة منتج».')));
  paint();
}
export const tree = (cats) => cats.filter((c) => !c.parent_id).flatMap((c) => [c, ...cats.filter((x) => x.parent_id === c.id)]);

export async function productForm(root, go, params, id) {
  const isNew = id === 'new';
  const [p, { categories }, { brands }] = await Promise.all([
    isNew ? { specs: [], tags: [], images: [], active: true, stock: 0, availability: 'available' } : call('GET', `/products/${id}`).then((d) => d.product),
    call('GET', '/categories'), call('GET', '/brands')]);
  const mains = categories.filter((c) => !c.parent_id);
  const subHolder = h('div');
  const paintSubs = (main, value) => subHolder.replaceChildren(field('القسم الفرعي', select('subcategory_id', [['', 'بدون'], ...categories.filter((c) => c.parent_id === Number(main)).map((c) => [c.id, c.name_ar])], value)));
  const main = select('category_id', [['', 'اختار القسم'], ...mains.map((c) => [c.id, c.name_ar])], p.category_id, { required: true, onchange: (e) => paintSubs(e.target.value, '') });
  paintSubs(p.category_id, p.subcategory_id);

  const specs = h('div');
  const addSpec = (s = {}) => {
    const cell = (key, ph, dir) => h('input', { 'data-k': key, value: s[key] ?? '', placeholder: ph, 'aria-label': ph, dir });
    const row = h('div', { class: 'spec' }, cell('k_ar', 'الاسم (عربي)'), cell('k_en', 'Name (English)', 'ltr'), cell('k_he', 'שם (עברית)'), btn('حذف', () => row.remove(), 'line small danger'), cell('v_ar', 'القيمة (عربي)'), cell('v_en', 'Value (English)', 'ltr'), cell('v_he', 'ערך (עברית)'));
    specs.append(row);
  };
  p.specs.forEach(addSpec);
  const gallery = images(p.images);
  const error = h('p', { class: 'error', role: 'alert' });
  const form = h('form', { class: 'form' },
    h('section', { class: 'panel form' }, h('h2', {}, 'الأساسيات'), triple('الاسم', 'name', p),
      h('div', { class: 'row' }, field('رقم المنتج / SKU', text('sku', p.sku, { required: true, dir: 'ltr', maxlength: 40, pattern: '[A-Za-z0-9][A-Za-z0-9._\\-]*' }), 'فريد لكل منتج، مثل ZV-0001'), field('القسم الرئيسي', main), subHolder, field('الماركة', select('brand_id', [['', 'بدون'], ...brands.map((b) => [b.id, b.name])], p.brand_id)))),
    h('section', { class: 'panel form' }, h('h2', {}, 'السعر والمخزون'), h('div', { class: 'row' },
      field('السعر ₪', text('price', p.price ? p.price / 100 : '', { type: 'number', step: '0.01', min: '0.01', required: true })),
      field('السعر القديم ₪ (اختياري)', text('old_price', p.old_price ? p.old_price / 100 : '', { type: 'number', step: '0.01', min: 0 }), 'إذا كتبته بيظهر المنتج بالعروض'),
      field('الكمية', text('stock', p.stock, { type: 'number', min: 0, step: 1, required: true })), field('حالة التوفر', select('availability', Object.entries(AVAILABILITY), p.availability)))),
    h('section', { class: 'panel form' }, h('h2', {}, 'الصور'), h('p', { class: 'muted' }, 'أول صورة هي الرئيسية. لحد 12 صورة، ومربعة أفضل.'), gallery.el),
    h('section', { class: 'panel form' }, h('h2', {}, 'الوصف والمواصفات'), triple('الوصف', 'description', p, area), h('h3', {}, 'المواصفات'), specs, h('div', {}, btn('إضافة مواصفة', () => addSpec(), 'line small'))),
    h('section', { class: 'panel form' }, h('h2', {}, 'الظهور'), field('وسوم للبحث', text('tags', p.tags.join('، ')), 'افصل بينها بفاصلة'),
      h('div', { class: 'checks' }, check('active', 'ظاهر بالمتجر', p.active), check('featured', 'مختارات ZAVEN بالرئيسية', p.featured), check('is_new', 'وصل حديثاً', p.is_new), check('is_best', 'الأكثر مبيعاً', p.is_best)),
      h('p', { class: 'muted' }, 'المنتج بيظهر لحاله بـ«وصل حديثاً» أول 45 يوم، وبـ«الأكثر مبيعاً» بعد أول طلب مؤكد. العلامات بتثبّته هناك.')),
    error, h('div', { class: 'actions' }, h('button', { class: 'btn' }, 'حفظ المنتج'), h('a', { class: 'btn line', href: '#/products' }, 'رجوع')));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.textContent = '';
    if (gallery.busy) { error.textContent = 'انتظر حتى يخلص رفع الصور.'; return; }
    const v = readForm(form);
    const num = (x) => (x ? Number(x) : null);
    const data = { ...v, price: toAgorot(v.price), old_price: toAgorot(v.old_price) || null, stock: Number(v.stock), category_id: num(v.category_id), subcategory_id: num(v.subcategory_id), brand_id: num(v.brand_id),
      tags: v.tags.split(/[,،]/).map((x) => x.trim()).filter(Boolean), images: gallery.ids,
      specs: [...specs.children].map((r) => Object.fromEntries([...r.querySelectorAll('[data-k]')].map((i) => [i.dataset.k, i.value.trim()]))).filter((s) => Object.values(s).some(Boolean)) };
    const save = form.querySelector('button.btn:not([type])');
    save.disabled = true;
    try { await call(isNew ? 'POST' : 'PUT', isNew ? '/products' : `/products/${id}`, data); toast('انحفظ المنتج'); location.hash = '#/products'; } catch (err) { error.textContent = err.message; }
    save.disabled = false;
  });
  fill(root, head(isNew ? 'إضافة منتج' : p.name_ar, !isNew && p.active && h('a', { class: 'btn line', href: `/product/${encodeURIComponent(p.sku)}`, target: '_blank' }, 'عرض بالمتجر')), form);
}
