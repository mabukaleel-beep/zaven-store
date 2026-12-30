import { fill, STATUS, attempt, btn, call, date, field, h, head, money, select, statusTag } from './ui.js';

export async function orders(root, go, params) {
  const state = { status: params.get('status') ?? '', q: params.get('q') ?? '', page: Number(params.get('page')) || 1 };
  const d = await call('GET', `/orders?${new URLSearchParams(state)}`);
  const open = (changes) => { location.hash = `#/orders?${new URLSearchParams({ ...state, page: 1, ...changes })}`; };
  const search = h('input', { type: 'search', placeholder: 'رقم الطلب أو الاسم أو الهاتف', value: state.q, 'aria-label': 'بحث بالطلبات', onchange: (e) => open({ q: e.target.value }) });
  fill(root, head('الطلبات'), h('section', { class: 'panel' },
    h('div', { class: 'bar' }, search, select('status', [['', 'كل الحالات'], ...Object.entries(STATUS)], state.status, { 'aria-label': 'حالة الطلب', onchange: (e) => open({ status: e.target.value }) }), h('span', { class: 'muted' }, `العدد: ${d.total}`)),
    d.orders.length ? h('div', { class: 'table' }, h('table', {}, h('thead', {}, h('tr', {}, ['الطلب', 'الزبون', 'المنطقة', 'المجموع', 'الحالة'].map((x) => h('th', {}, x)))), h('tbody', {}, d.orders.map((o) =>
      h('tr', { class: 'click', onclick: () => { location.hash = `#/orders/${o.id}`; } }, h('td', {}, h('a', { href: `#/orders/${o.id}` }, h('bdi', {}, o.number)), h('div', { class: 'muted' }, date(o.created_at))), h('td', {}, o.name, h('div', { class: 'muted' }, h('bdi', {}, o.phone))), h('td', {}, `${o.zone_name.ar}، ${o.city}`), h('td', {}, money(o.total)), h('td', {}, statusTag(o.status)))))))
      : h('p', { class: 'muted' }, 'ما في طلبات بهاي المواصفات.'),
    d.pages > 1 && h('div', { class: 'bar' }, state.page > 1 && btn('السابق', () => open({ page: state.page - 1 }), 'line small'), h('span', {}, `صفحة ${state.page} من ${d.pages}`), state.page < d.pages && btn('التالي', () => open({ page: state.page + 1 }), 'line small'))));
}

export async function order(root, go, params, id) {
  const { order: o, items, history, customerOrders, chats } = await call('GET', `/orders/${id}`);
  const fact = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
  const status = select('status', Object.entries(STATUS), o.status);
  fill(root, 
    head(`طلب ${o.number}`, h('a', { class: 'btn line', href: '#/orders' }, 'كل الطلبات')),
    h('div', { class: 'cols' },
      h('div', {},
        h('section', { class: 'panel' }, h('h2', {}, 'المنتجات'), h('div', { class: 'table' }, h('table', {}, h('thead', {}, h('tr', {}, ['المنتج', 'الكمية', 'السعر', 'المجموع'].map((x) => h('th', {}, x)))), h('tbody', {}, items.map((i) =>
          h('tr', {}, h('td', {}, i.name.ar, h('div', { class: 'muted' }, h('bdi', {}, i.sku))), h('td', {}, i.qty), h('td', {}, money(i.unit_price)), h('td', {}, money(i.unit_price * i.qty))))))),
          h('dl', { class: 'facts' }, fact('مجموع المنتجات', money(o.subtotal)), fact('التوصيل', money(o.delivery_fee)), fact('المجموع النهائي', h('strong', {}, money(o.total))))),
        h('section', { class: 'panel' }, h('h2', {}, 'سجل الحالة'), h('dl', { class: 'facts' }, history.map((x) => fact(STATUS[x.status], date(x.created_at)))))),
      h('div', {},
        h('section', { class: 'panel form' }, h('h2', {}, 'حالة الطلب'), statusTag(o.status), field('تغيير الحالة إلى', status),
          btn('حفظ الحالة', async () => { if (await attempt(() => call('PATCH', `/orders/${id}`, { status: status.value }), 'انحفظت الحالة')) go(); }),
          h('p', { class: 'muted' }, 'المخزون بينقص لما تأكد الطلب، وبيرجع إذا لغيته. الطلب الجديد ما بينقص المخزون، لأن الزبون ممكن ما يكون بعت رسالة الواتساب.')),
        h('section', { class: 'panel' }, h('h2', {}, 'الزبون'), h('dl', { class: 'facts' }, fact('الاسم', o.name), fact('الهاتف', h('a', { href: `tel:${o.phone}` }, h('bdi', {}, o.phone))), fact('المنطقة', o.zone_name.ar), fact('المدينة', o.city), fact('العنوان', o.address), fact('ملاحظات', o.notes || 'ما في'), fact('اللغة', { ar: 'العربية', en: 'الإنجليزية', he: 'العبرية' }[o.lang]), fact('عدد طلباته', customerOrders)),
          h('div', { class: 'bar' }, h('span', { class: 'muted' }, 'واتساب الزبون:'), chats.map((c) => h('a', { class: 'btn line small', href: c.url, target: '_blank', rel: 'noopener' }, h('bdi', { dir: 'ltr' }, `+${c.prefix}`))))))));
}
