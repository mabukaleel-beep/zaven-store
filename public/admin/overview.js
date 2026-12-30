import { fill, STATUS, ask, attempt, btn, call, date, h, head, money, statusTag } from './ui.js';

export async function overview(root, go) {
  const d = await call('GET', '/overview');
  const demo = d.products.demo > 0;
  fill(root, 
    head('نظرة عامة', h('a', { class: 'btn', href: '#/products/new' }, 'إضافة منتج')),
    d.products.total === 0 && h('div', { class: 'notice' }, h('span', {}, 'ما في منتجات بعد. ضيف أول منتج، أو جرّب المتجر بمنتجات تجريبية بتنحذف بضغطة.'),
      btn('إضافة منتجات تجريبية', async (e) => { e.target.disabled = true; await attempt(() => call('POST', '/demo'), 'انضافت المنتجات التجريبية'); go(); }, 'line')),
    demo && h('div', { class: 'notice' }, h('span', {}, `في ${d.products.demo} منتج تجريبي ظاهر للزبائن. احذفها قبل ما تنشر المتجر.`),
      btn('حذف المنتجات التجريبية', async () => { if (await ask('حذف المنتجات التجريبية؟', 'بتنحذف كل المنتجات اللي رقمها بيبدأ بـ DEMO. منتجاتك الحقيقية ما بتتأثر.') && await attempt(() => call('DELETE', '/demo'), 'انحذفت المنتجات التجريبية')) go(); }, 'line danger')),
    d.untranslated > 0 && !demo && h('div', { class: 'notice' }, h('span', {}, `${d.untranslated} منتج ناقصه اسم إنجليزي أو عبري. بيظهر الاسم العربي مكانه.`), h('a', { href: '#/products' }, 'عرض المنتجات')),
    h('section', { class: 'panel' }, h('h2', {}, 'الطلبات حسب الحالة'), h('div', { class: 'statuses' }, Object.entries(STATUS).map(([k, label]) => h('a', { href: `#/orders?status=${k}` }, h('strong', {}, d.counts[k] ?? 0), label)))),
    h('div', { class: 'cols' },
      h('section', { class: 'panel' }, h('h2', {}, 'آخر الطلبات'), d.recent.length ? h('div', { class: 'table' }, h('table', {}, h('tbody', {}, d.recent.map((o) =>
        h('tr', { class: 'click', onclick: () => { location.hash = `#/orders/${o.id}`; } }, h('td', {}, h('a', { href: `#/orders/${o.id}` }, h('bdi', {}, o.number)), h('div', { class: 'muted' }, date(o.created_at))), h('td', {}, o.name), h('td', {}, money(o.total)), h('td', {}, statusTag(o.status))))))) : h('p', { class: 'muted' }, 'أول طلب بيوصل رح يظهر هون.')),
      h('div', {},
        h('section', { class: 'panel' }, h('h2', {}, 'هذا الشهر'), h('dl', { class: 'facts' }, h('div', {}, h('dt', {}, 'طلبات مسلّمة'), h('dd', {}, d.month.orders)), h('div', {}, h('dt', {}, 'مبيعاتها بدون توصيل'), h('dd', {}, money(d.month.sales))), h('div', {}, h('dt', {}, 'منتجات معروضة'), h('dd', {}, `${d.products.active} من ${d.products.total}`)))),
        h('section', { class: 'panel' }, h('h2', {}, 'مخزون قليل (3 أو أقل)'), d.low.length ? h('ul', { class: 'tree' }, d.low.map((p) => h('li', {}, h('a', { class: 'name', href: `#/products/${p.id}` }, p.name_ar), h('strong', {}, p.stock)))) : h('p', { class: 'muted' }, 'كل المنتجات كميتها أكثر من 3.')))),
  );
}
