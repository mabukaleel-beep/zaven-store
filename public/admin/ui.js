import { fill, h } from '/static/js/dom.js';
export { fill, h };

const ERRORS = {
  bad_login: 'اسم المستخدم أو كلمة المرور غلط.', rate: 'محاولات كثيرة. انتظر 15 دقيقة وجرب.', bad_password: 'كلمة المرور الحالية غلط.',
  sku_taken: 'رقم المنتج مستخدم لمنتج ثاني. اختار رقم مختلف.', bad_category: 'اختار قسم رئيسي وقسم فرعي تابع إله.', has_children: 'احذف أو انقل الأقسام الفرعية أولاً.',
  has_products: 'في منتجات بهذا القسم. انقلها لقسم ثاني أولاً.', move_has_products: 'ما بتقدر تنقل قسم فيه منتجات. انقل المنتجات أولاً.', bad_parent: 'القسم الرئيسي المختار غير صالح.',
  bad_image: 'الملف مش صورة صالحة. استخدم JPG أو PNG أو WebP.', image_too_large: 'الصورة أكبر من 10 ميجا، أو اخترت أكثر من 10 صور.', not_found: 'العنصر مش موجود، ممكن يكون انحذف.', server: 'صار خلل بالسيرفر. جرب مرة ثانية.',
};
const FIELDS = {
  sku: 'رقم المنتج (أحرف إنجليزية وأرقام و - فقط)', name_ar: 'الاسم بالعربي', price: 'السعر', old_price: 'السعر القديم (لازم يكون أعلى من السعر)', stock: 'الكمية', category_id: 'القسم',
  specs: 'المواصفات (الاسم والقيمة بالعربي)', link: 'الرابط (يبدأ بـ / أو https://)', fee: 'الرسوم', title_ar: 'العنوان بالعربي', name: 'الاسم', whatsapp: 'رقم واتساب', facebook: 'رابط فيسبوك', instagram: 'رابط إنستغرام', next: 'كلمة المرور الجديدة (10 أحرف أو أكثر)', images: 'الصور', tags: 'الوسوم',
};
export async function call(method, path, body) {
  let res;
  try {
    res = await fetch(`/api/admin${path}`, {
      method, headers: { 'X-Zaven-Admin': '1', ...(body && !(body instanceof FormData) && { 'Content-Type': 'application/json' }) },
      body: body instanceof FormData ? body : body && JSON.stringify(body),
    });
  } catch { throw new Error('ما في اتصال بالسيرفر. تأكد من الإنترنت.'); }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  if (data.error === 'unauthorized') document.dispatchEvent(new Event('signed-out'));
  let message = ERRORS[data.error] ?? ERRORS.server;
  if (data.error === 'invalid') message = `راجع: ${[...new Set(data.fields.map((f) => FIELDS[f.split('.')[0]] ?? f))].join('، ')}`;
  if (data.error === 'insufficient_stock') message = `الكمية بالمخزون ما بتكفي للمنتج ${data.detail}. عدّل المخزون أولاً.`;
  throw Object.assign(new Error(message), { code: data.error });
}
let timer;
export function toast(message, bad = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = `toast on${bad ? ' bad' : ''}`;
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('on'), bad ? 6000 : 2500);
}
// Runs an action, reports the outcome, and returns whether it worked.
export async function attempt(fn, done) {
  try { await fn(); if (done) toast(done); return true; } catch (err) { toast(err.message, true); return false; }
}
export const money = (a) => h('bdi', { class: 'money' }, `${(a / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}\u00a0₪`);
export const date = (d) => new Date(d).toLocaleString('ar-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
export const btn = (label, onclick, cls = '') => h('button', { type: 'button', class: `btn ${cls}`, onclick }, label);
export const head = (title, ...actions) => h('div', { class: 'head' }, h('h1', {}, title), actions);
export const thumb = (item) => h('img', { class: 'thumb', alt: '', loading: 'lazy', src: item.image_id ? `/media/${item.image_id}/small.webp` : `/art/${item.art ?? 'box'}.svg` });
export const STATUS = { new: 'طلب جديد', confirmed: 'مؤكد', processing: 'قيد التجهيز', shipped: 'خرج للتوصيل', delivered: 'تم التسليم', cancelled: 'ملغي' };
export const statusTag = (s) => h('span', { class: `tag st-${s}` }, STATUS[s]);

export const field = (label, control, hint) => h('label', { class: 'field' }, h('span', {}, label), control, hint && h('small', {}, hint));
export const text = (name, value = '', props = {}) => h('input', { name, value: value ?? '', ...props });
export const area = (name, value = '', props = {}) => { const el = h('textarea', { name, rows: 4, ...props }); el.value = value ?? ''; return el; };
export const check = (name, label, checked) => h('label', { class: 'check' }, h('input', { type: 'checkbox', name, checked: Boolean(checked) }), label);
export const select = (name, options, value, props = {}) => {
  const el = h('select', { name, ...props }, options.map(([v, l]) => h('option', { value: v ?? '' }, l)));
  el.value = value ?? '';
  return el;
};
const LANGS = [['ar', 'عربي'], ['en', 'إنجليزي'], ['he', 'عبري']];
export const triple = (label, name, row = {}, make = text) => h('div', { class: 'row' }, LANGS.map(([l, n]) =>
  field(`${label} (${n})`, make(`${name}_${l}`, row[`${name}_${l}`], { dir: l === 'en' ? 'ltr' : 'rtl', lang: l, required: l === 'ar' && make === text && ['name', 'title'].includes(name) }))));
export const ART = {
  controller: 'يد تحكم', console: 'جهاز ألعاب', headset: 'سماعة بمايك', headphones: 'سماعة رأس', keyboard: 'كيبورد', mouse: 'ماوس', mousepad: 'ماوس باد', phone: 'جوال', charger: 'شاحن',
  cable: 'كابل', earbuds: 'سماعات بلوتوث', speaker: 'سبيكر', laptop: 'لابتوب', watch: 'ساعة', powerbank: 'باور بانك', tv: 'تلفزيون', device: 'جهاز إلكتروني', box: 'صندوق',
};
export const artSelect = (value) => select('art', Object.entries(ART), value ?? 'box');

export function readForm(form) {
  const out = {};
  for (const el of form.elements) if (el.name) out[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim();
  return out;
}
export const toAgorot = (v) => (v === '' ? null : Math.round(parseFloat(v) * 100));

export async function uploadFiles(files) {
  const data = new FormData();
  for (const f of files) data.append('images', f);
  return (await call('POST', '/media', data)).ids;
}
// Image picker holding an ordered list of ids. With max = 1 it replaces instead of adding.
export function images(initial = [], max = 12) {
  let ids = initial.filter(Boolean);
  const list = h('div', { class: 'images' });
  const input = h('input', { type: 'file', accept: 'image/*', multiple: max > 1 });
  const status = h('small', { class: 'muted', role: 'status' });
  const paint = () => fill(list, ...ids.map((id, i) => h('figure', {},
    h('img', { src: `/media/${id}/small.webp`, alt: `صورة ${i + 1}` }),
    h('div', { class: 'actions' },
      i > 0 && h('button', { type: 'button', title: 'قدّم الصورة', 'aria-label': 'قدّم الصورة', onclick: () => { [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]]; paint(); } }, '→'),
      h('button', { type: 'button', title: 'حذف الصورة', 'aria-label': 'حذف الصورة', onclick: () => { ids.splice(i, 1); paint(); } }, '×')))));
  let busy = false;
  input.addEventListener('change', async () => {
    busy = true; status.textContent = 'جارٍ رفع الصور…';
    await attempt(async () => { const added = await uploadFiles(input.files); ids = max === 1 ? added.slice(0, 1) : [...ids, ...added].slice(0, max); });
    busy = false; status.textContent = ''; input.value = ''; paint();
  });
  paint();
  return { el: h('div', {}, input, status, list), get ids() { return ids; }, get busy() { return busy; } };
}
export function dialog(title, content, onSave, saveLabel = 'حفظ') {
  const error = h('p', { class: 'error', role: 'alert' });
  const save = h('button', { class: 'btn' }, saveLabel);
  const form = h('form', { class: 'form' }, h('h2', {}, title), content, error, h('div', { class: 'dialog-actions' }, save, btn('إلغاء', () => box.close(), 'line')));
  const box = h('dialog', { 'aria-label': title }, form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); error.textContent = ''; save.disabled = true;
    try { await onSave(readForm(form)); box.close(); } catch (err) { error.textContent = err.message; }
    save.disabled = false;
  });
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
}
export const ask = (title, message, label = 'حذف') => new Promise((resolve) => {
  let yes = false;
  dialog(title, h('p', {}, message), async () => { yes = true; }, label);
  document.querySelector('dialog:last-of-type').addEventListener('close', () => resolve(yes));
});
