import { app, cartCount, h, readCart, setQty, t } from './cart-store.js';
const $ = (s, el = document) => el.querySelector(s);

/* cart counter */
const badge = $('[data-cart-count]');
function paintCount() {
  const n = cartCount();
  badge.hidden = n === 0;
  badge.textContent = n > 99 ? '99+' : n;
}
document.addEventListener('cart:change', () => {
  paintCount();
  badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
});
addEventListener('storage', paintCount);
addEventListener('pageshow', paintCount);
paintCount();

/* toast */
let timer;
function toast(message, link) {
  const box = $('#toast');
  box.replaceChildren(h('span', {}, message), ...(link ? [h('a', { href: `${app.base}/cart` }, t('viewCart'))] : []));
  box.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => box.classList.remove('on'), 4000);
}

/* add to cart, quantity steppers, gallery */
const clampQty = (input) => { input.value = Math.min(Number(input.max), Math.max(1, parseInt(input.value, 10) || 1)); };
document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (add) {
    const id = Number(add.dataset.add);
    const max = Number(add.dataset.max);
    const input = add.hasAttribute('data-use-qty') && $('[data-qty] input');
    if (input) clampQty(input);
    const have = readCart().find((i) => i.id === id)?.qty ?? 0;
    const next = Math.min(max, have + (input ? Number(input.value) : 1));
    if (next <= have) return toast(t('maxReached'), true);
    setQty(id, next);
    toast(t('added'), true);
  }
  const step = e.target.closest('[data-qty] [data-step]');
  if (step) { const input = $('input', step.parentElement); input.value = Number(input.value) + Number(step.dataset.step); clampQty(input); }
  const thumb = e.target.closest('[data-large]');
  if (thumb) {
    $('#gallery-main').src = thumb.dataset.large;
    for (const b of thumb.parentElement.children) b.toggleAttribute('aria-current', b === thumb);
  }
});
document.addEventListener('change', (e) => { if (e.target.matches('[data-qty] input')) clampQty(e.target); });

/* menus */
const drawer = $('#drawer');
$('#open-drawer').addEventListener('click', () => drawer.showModal());
drawer.addEventListener('click', (e) => { if (e.target === drawer || e.target.closest('[data-close]')) drawer.close(); });
const mega = $('#mega'), megaButton = $('#open-mega');
const setMega = (open) => { mega.hidden = !open; megaButton.setAttribute('aria-expanded', open); };
megaButton.addEventListener('click', () => setMega(mega.hidden));
document.addEventListener('click', (e) => { if (!mega.hidden && !e.target.closest('#mega, #open-mega')) setMega(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mega.hidden) { setMega(false); megaButton.focus(); } });

/* hero keyboard: types ZAVEN once, then answers the visitor's own keyboard */
const keys = Object.fromEntries([...document.querySelectorAll('[data-key]')].map((k) => [`Key${k.dataset.key}`, k]));
if (Object.keys(keys).length) {
  const typing = (el) => el.matches('input, textarea, select');
  addEventListener('keydown', (e) => { if (!typing(e.target)) keys[e.code]?.classList.add('down'); });
  addEventListener('keyup', (e) => keys[e.code]?.classList.remove('down'));
  addEventListener('blur', () => Object.values(keys).forEach((k) => k.classList.remove('down')));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    Object.values(keys).forEach((k, i) => {
      setTimeout(() => k.classList.add('down'), 350 + i * 150);
      setTimeout(() => k.classList.remove('down'), 470 + i * 150);
    });
  }
}

/* filters: refresh only the results; without JavaScript the form simply submits */
const form = $('#filters');
if (form) {
  const box = $('.filter-box');
  if (matchMedia('(max-width: 820px)').matches) box.open = false;
  let latest = 0;
  const load = async (url, push = true) => {
    const mine = ++latest;
    const results = $('#results');
    results.classList.add('loading');
    try {
      const doc = new DOMParser().parseFromString(await (await fetch(url)).text(), 'text/html');
      const fresh = doc.querySelector('#results');
      if (mine !== latest) return;
      if (!fresh) return location.assign(url);
      const focused = document.activeElement?.name === 'sort';
      results.replaceWith(document.adoptNode(fresh));
      if (push) history.pushState(null, '', url);
      if (focused) $('#results select')?.focus();
      document.querySelectorAll('.langs a').forEach((a, i) => { a.href = doc.querySelectorAll('.langs a')[i].href; });
    } catch { location.assign(url); }
  };
  const formUrl = () => {
    const p = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (v !== '' && !(k === 'view' && v === 'grid')) p.append(k, v);
    return `${form.getAttribute('action')}${p.size ? `?${p}` : ''}`;
  };
  document.addEventListener('change', (e) => {
    if (e.target.form !== form) return;
    if (e.target.name === 'cat') location.assign(formUrl()); else load(formUrl());
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); load(formUrl()); if (matchMedia('(max-width: 820px)').matches) box.open = false; });
  document.addEventListener('click', (e) => {
    const link = e.target.closest('.views a, .pager a');
    if (!link || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const url = new URL(link.href);
    if (link.closest('.views')) form.elements.view.value = url.searchParams.get('view') ?? 'grid';
    load(url.pathname + url.search);
    if (link.closest('.pager')) scrollTo({ top: 0 });
  });
  addEventListener('popstate', () => location.reload());
}
