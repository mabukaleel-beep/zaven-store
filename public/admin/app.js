import { attempt, call, field, h, text } from './ui.js';
import { overview } from './overview.js';
import { order, orders } from './orders.js';
import { productForm, products } from './products.js';
import { banners, brands, categories, settings, zones } from './resources.js';

const app = document.getElementById('app');
const MENU = [['', 'نظرة عامة'], ['orders', 'الطلبات'], ['products', 'المنتجات'], ['categories', 'الأقسام'], ['brands', 'الماركات'], ['zones', 'التوصيل'], ['banners', 'البانرات'], ['settings', 'الإعدادات']];
const VIEWS = { '': overview, orders, products, categories, brands, zones, banners, settings };
const DETAIL = { orders: order, products: productForm };
let main, run = 0;

function login() {
  main = null;
  const error = h('p', { class: 'error', role: 'alert' });
  const form = h('form', { class: 'form' }, h('div', { class: 'logo' }, 'ZAVEN'), h('h1', {}, 'دخول لوحة التحكم'), field('اسم المستخدم', text('username', '', { autocomplete: 'username', required: true, dir: 'ltr' })), field('كلمة المرور', text('password', '', { type: 'password', autocomplete: 'current-password', required: true, dir: 'ltr' })), error, h('button', { class: 'btn' }, 'دخول'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); error.textContent = '';
    try { await call('POST', '/login', Object.fromEntries(new FormData(form))); route(); } catch (err) { error.textContent = err.message; }
  });
  app.replaceChildren(h('div', { class: 'login' }, form));
}
function shell() {
  main = h('main');
  app.replaceChildren(h('div', { class: 'shell' }, h('nav', { class: 'side', 'aria-label': 'القائمة' }, h('div', { class: 'logo' }, 'ZAVEN'),
    MENU.map(([k, l]) => h('a', { href: `#/${k}`, 'data-k': k }, l)), h('a', { class: 'end', href: '/', target: '_blank' }, 'فتح المتجر'),
    h('button', { type: 'button', onclick: async () => { if (await attempt(() => call('POST', '/logout'))) login(); } }, 'خروج')), main));
}
async function route() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const [name, id] = path.split('/');
  const view = (id && DETAIL[name]) || VIEWS[name] || overview;
  const mine = ++run;
  // Each view draws into its own element, so a slow page can never overwrite a newer one.
  const root = h('div');
  try {
    if (!main) await call('GET', '/meta');
    if (!main) shell();
    document.querySelectorAll('.side [data-k]').forEach((a) => (a.dataset.k === (VIEWS[name] ? name : '') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    await view(root, route, new URLSearchParams(qs), id);
  } catch (err) {
    if (!main || mine !== run) return;
    root.replaceChildren(h('p', { class: 'error', role: 'alert' }, err.message));
  }
  if (mine === run && main) main.replaceChildren(root);
}
document.addEventListener('signed-out', login);
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
route();
