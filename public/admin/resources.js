import { fill, artSelect, ask, attempt, btn, call, check, dialog, field, h, head, images, money, select, text, thumb, toAgorot, toast, triple } from './ui.js';

const mover = (table, list, i, go) => [-1, 1].map((d) => h('button', {
  type: 'button', class: 'btn line small', disabled: !list[i + d], 'aria-label': d < 0 ? 'رفع' : 'تنزيل', title: d < 0 ? 'رفع' : 'تنزيل',
  onclick: async () => { const ids = list.map((x) => x.id); [ids[i], ids[i + d]] = [ids[i + d], ids[i]]; if (await attempt(() => call('PUT', `/${table}/order`, { ids }))) go(); },
}, d < 0 ? '↑' : '↓'));
const remover = (table, item, name, go, note = 'الحذف نهائي.') => btn('حذف', async () => {
  if (await ask(`حذف «${name}»؟`, note) && await attempt(() => call('DELETE', `/${table}/${item.id}`), 'انحذف')) go();
}, 'line small danger');
const save = (table, item, data) => call(item ? 'PUT' : 'POST', `/${table}${item ? `/${item.id}` : ''}`, data);
const pick = (v, ...keys) => Object.fromEntries(keys.map((k) => [k, v[k]]));
const three = (n) => [`${n}_ar`, `${n}_en`, `${n}_he`];

export async function categories(root, go) {
  const { categories: all } = await call('GET', '/categories');
  const mains = all.filter((c) => !c.parent_id);
  const edit = (c, parentId = null) => {
    const img = images([c?.image_id], 1);
    dialog(c ? 'تعديل القسم' : 'إضافة قسم', h('div', { class: 'form' }, triple('الاسم', 'name', c ?? {}),
      h('div', { class: 'row' }, field('تابع لـ', select('parent_id', [['', 'قسم رئيسي'], ...mains.filter((m) => m.id !== c?.id).map((m) => [m.id, m.name_ar])], c ? c.parent_id : parentId)), field('الرسمة', artSelect(c?.art), 'بتظهر إذا ما رفعت صورة')),
      field('صورة (اختياري)', img.el), check('active', 'ظاهر بالمتجر', c?.active ?? true)), async (v) => {
      await save('categories', c, { ...pick(v, ...three('name'), 'art', 'active'), parent_id: v.parent_id ? Number(v.parent_id) : null, image_id: img.ids[0] ?? null }); toast('انحفظ القسم'); go();
    });
  };
  const row = (c, list, i, child) => h('li', { class: `${child ? 'child' : ''}${c.active ? '' : ' off'}` }, thumb(c), h('span', { class: 'name' }, c.name_ar, h('div', { class: 'muted' }, `المنتجات: ${c.products}${c.active ? '' : ' (مخفي)'}`)),
    h('div', { class: 'actions' }, mover('categories', list, i, go), !child && btn('قسم فرعي', () => edit(null, c.id), 'line small'), btn('تعديل', () => edit(c), 'line small'), remover('categories', c, c.name_ar, go)));
  fill(root, head('الأقسام', btn('إضافة قسم', () => edit())), h('section', { class: 'panel' }, h('ul', { class: 'tree' },
    mains.flatMap((c, i) => { const kids = all.filter((x) => x.parent_id === c.id); return [row(c, mains, i), ...kids.map((k, j) => row(k, kids, j, true))]; }))));
}

export async function brands(root, go) {
  const { brands: all } = await call('GET', '/brands');
  const edit = (b) => {
    const img = images([b?.logo_id], 1);
    dialog(b ? 'تعديل الماركة' : 'إضافة ماركة', h('div', { class: 'form' }, field('اسم الماركة', text('name', b?.name, { required: true, maxlength: 60 })), field('الشعار (اختياري)', img.el)),
      async (v) => { await save('brands', b, { name: v.name, logo_id: img.ids[0] ?? null }); toast('انحفظت الماركة'); go(); });
  };
  fill(root, head('الماركات', btn('إضافة ماركة', () => edit())), h('section', { class: 'panel' }, all.length ? h('ul', { class: 'tree' }, all.map((b, i) => h('li', {},
    b.logo_id && h('img', { class: 'thumb', src: `/media/${b.logo_id}/small.webp`, alt: '' }), h('span', { class: 'name' }, b.name, h('div', { class: 'muted' }, `المنتجات: ${b.products}`)),
    h('div', { class: 'actions' }, mover('brands', all, i, go), btn('تعديل', () => edit(b), 'line small'), remover('brands', b, b.name, go, 'منتجات هاي الماركة بتضل موجودة بدون ماركة.')))))
    : h('p', { class: 'muted' }, 'ما في ماركات بعد. الماركة بتظهر بالمتجر لما يكون إلها منتج.')));
}

export async function zones(root, go) {
  const { zones: all } = await call('GET', '/zones');
  const edit = (z) => dialog(z ? 'تعديل المنطقة' : 'إضافة منطقة', h('div', { class: 'form' }, triple('اسم المنطقة', 'name', z ?? {}), field('رسوم التوصيل ₪', text('fee', z ? z.fee / 100 : '', { type: 'number', min: 0, step: '0.5', required: true })), check('active', 'متاحة للزبائن', z?.active ?? true)),
    async (v) => { await save('zones', z, { ...pick(v, ...three('name'), 'active'), fee: toAgorot(v.fee) }); toast('انحفظت المنطقة'); go(); });
  fill(root, head('مناطق التوصيل', btn('إضافة منطقة', () => edit())), h('section', { class: 'panel' }, h('ul', { class: 'tree' }, all.map((z, i) => h('li', { class: z.active ? '' : 'off' },
    h('span', { class: 'name' }, z.name_ar, !z.active && ' (متوقفة)'), h('strong', {}, money(z.fee)), h('div', { class: 'actions' }, mover('zones', all, i, go), btn('تعديل', () => edit(z), 'line small'), remover('zones', z, z.name_ar, go, 'الطلبات القديمة بتضل محتفظة باسم المنطقة ورسومها.'))))),
    !all.some((z) => z.active) && h('p', { class: 'error' }, 'ما في مناطق متاحة، يعني الزبائن ما بيقدروا يطلبوا.')));
}

export async function banners(root, go) {
  const { banners: all } = await call('GET', '/banners');
  const edit = (b) => {
    const img = images([b?.image_id], 1);
    dialog(b ? 'تعديل البانر' : 'إضافة بانر', h('div', { class: 'form' }, triple('العنوان', 'title', b ?? {}), triple('النص', 'text', b ?? {}), triple('نص الزر', 'cta', b ?? {}),
      h('div', { class: 'row' }, field('المكان', select('placement', [['hero', 'الواجهة الرئيسية'], ['promo', 'بانر ترويجي']], b?.placement ?? 'promo')), field('الرابط', text('link', b?.link ?? '/offers', { dir: 'ltr', required: true }), 'مثال: /offers'), field('الرسمة', artSelect(b?.art), 'للبانر الترويجي بدون صورة')),
      field('صورة (اختياري)', img.el, 'بالواجهة الرئيسية، الصورة بتيجي مكان أزرار ZAVEN.'), check('active', 'ظاهر', b?.active ?? true)), async (v) => {
      await save('banners', b, { ...pick(v, ...three('title'), ...three('text'), ...three('cta'), 'placement', 'link', 'art', 'active'), image_id: img.ids[0] ?? null }); toast('انحفظ البانر'); go();
    });
  };
  const section = (placement, title, note) => {
    const list = all.filter((b) => b.placement === placement);
    return h('section', { class: 'panel' }, h('h2', {}, title), h('p', { class: 'muted' }, note), h('ul', { class: 'tree' }, list.map((b, i) => h('li', { class: b.active ? '' : 'off' }, thumb(b), h('span', { class: 'name' }, b.title_ar, h('div', { class: 'muted' }, b.text_ar)),
      h('div', { class: 'actions' }, mover('banners', list, i, go), btn('تعديل', () => edit(b), 'line small'), remover('banners', b, b.title_ar, go))))));
  };
  fill(root, head('بانرات الرئيسية', btn('إضافة بانر', () => edit())), section('hero', 'الواجهة الرئيسية', 'بيظهر أول بانر مفعّل بالقائمة.'), section('promo', 'البانرات الترويجية', 'بتظهر كلها بالترتيب.'));
}

export async function settings(root) {
  const s = await call('GET', '/settings');
  const form = (title, fields, label, submit) => {
    const error = h('p', { class: 'error', role: 'alert' });
    const f = h('form', { class: 'panel form' }, h('h2', {}, title), fields, error, h('div', {}, h('button', { class: 'btn' }, label)));
    f.addEventListener('submit', async (e) => { e.preventDefault(); error.textContent = ''; try { await submit(Object.fromEntries(new FormData(f))); } catch (err) { error.textContent = err.message; } });
    return f;
  };
  fill(root, head('الإعدادات'), h('div', { class: 'cols' },
    form('التواصل', [field('رقم واتساب لاستقبال الطلبات', text('whatsapp', s.whatsapp, { dir: 'ltr', inputmode: 'tel', required: true }), 'مع رمز الدولة بدون +. كل طلب جديد بيروح لهذا الرقم.'), field('رابط فيسبوك', text('facebook', s.facebook, { dir: 'ltr', type: 'url', required: true })), field('رابط إنستغرام', text('instagram', s.instagram, { dir: 'ltr', type: 'url', required: true }))],
      'حفظ', async (v) => { await call('PUT', '/settings', v); toast('انحفظت الإعدادات'); }),
    form('كلمة المرور', [field('الحالية', text('current', '', { type: 'password', autocomplete: 'current-password', required: true })), field('الجديدة', text('next', '', { type: 'password', autocomplete: 'new-password', minlength: 10, required: true }), '10 أحرف أو أكثر')],
      'تغيير كلمة المرور', async (v) => { await call('POST', '/password', v); toast('تغيّرت كلمة المرور'); })));
}
