import { html, json, raw } from '../lib/html.js';
import { LANGS, LANG_NAMES, clientStrings, dirOf, field } from '../i18n.js';
import { config } from '../config.js';
import { icon } from './icons.js';
import { money } from './components.js';

const SHORT = { ar: 'ع', en: 'EN', he: 'עב' };
export const NAV = [
  ['home', '/'], ['allProducts', '/products'], ['newArrivals', '/new'], ['bestSellers', '/best-sellers'], ['offers', '/offers'],
];

const languageSwitch = (ctx) => html`<nav class="langs" aria-label="${ctx.t('language')}">
  ${LANGS.map((l) => html`<a href="/set-language/${l}?to=${encodeURIComponent(ctx.url)}" lang="${l}" hreflang="${l}" title="${LANG_NAMES[l]}" aria-label="${LANG_NAMES[l]}" rel="nofollow" ${l === ctx.lang ? html`aria-current="true"` : ''}>${SHORT[l]}</a>`)}
</nav>`;

const categoryPanel = (ctx) => html`<div class="mega" id="mega" hidden><div class="wrap mega-in">
  ${ctx.categories.map((c) => html`<div>
    <a class="mega-main" href="${ctx.base}/category/${c.slug}">${field(c, 'name', ctx.lang)}</a>
    ${c.children.length > 0 && html`<ul>${c.children.map((s) => html`<li><a href="${ctx.base}/category/${s.slug}">${field(s, 'name', ctx.lang)}</a></li>`)}</ul>`}
  </div>`)}
</div></div>`;

const navLink = (ctx, [key, path]) => html`<a href="${ctx.base}${path}" ${ctx.path === path ? html`aria-current="page"` : ''}>${ctx.t(key)}</a>`;

const drawer = (ctx) => html`<dialog class="drawer" id="drawer" aria-label="${ctx.t('menu')}">
  <div class="drawer-head"><span class="logo">ZAVEN</span><button type="button" class="icon-btn" data-close aria-label="${ctx.t('close')}">${icon('close')}</button></div>
  <nav class="drawer-nav">${NAV.map((n) => navLink(ctx, n))}</nav>
  <h2>${ctx.t('categories')}</h2>
  <div class="drawer-cats">${ctx.categories.map((c) => (c.children.length
    ? html`<details><summary>${field(c, 'name', ctx.lang)}${icon('down')}</summary>
        <a href="${ctx.base}/category/${c.slug}">${ctx.t('viewAll')}</a>
        ${c.children.map((s) => html`<a href="${ctx.base}/category/${s.slug}">${field(s, 'name', ctx.lang)}</a>`)}</details>`
    : html`<a class="drawer-cat" href="${ctx.base}/category/${c.slug}">${field(c, 'name', ctx.lang)}</a>`))}</div>
</dialog>`;

const header = (ctx) => html`<header class="top">
  <div class="wrap top-main">
    <button type="button" class="icon-btn burger" id="open-drawer" aria-label="${ctx.t('menu')}">${icon('menu')}</button>
    <a class="logo" href="${ctx.base}/" aria-label="ZAVEN">ZAVEN</a>
    <form class="search" action="${ctx.base}/products" role="search">
      <input type="search" name="q" value="${ctx.q ?? ''}" placeholder="${ctx.t('searchPlaceholder')}" aria-label="${ctx.t('searchPlaceholder')}" maxlength="80">
      <button aria-label="${ctx.t('search')}">${icon('search')}</button>
    </form>
    <div class="top-tools">
      ${languageSwitch(ctx)}
      <a class="icon-btn" href="${ctx.waUrl}" target="_blank" rel="noopener" aria-label="${ctx.t('whatsappUs')}">${icon('whatsapp')}</a>
      <a class="icon-btn cart-link" href="${ctx.base}/cart" aria-label="${ctx.t('cart')}">${icon('cart')}<span class="cart-count" data-cart-count hidden></span></a>
    </div>
  </div>
  <div class="wrap"><nav class="mainnav" aria-label="${ctx.t('menu')}">
    <button type="button" id="open-mega" aria-expanded="false" aria-controls="mega">${ctx.t('categories')}${icon('down')}</button>
    ${NAV.map((n) => navLink(ctx, n))}
  </nav></div>
  ${categoryPanel(ctx)}
</header>`;

const footer = (ctx) => html`<footer class="foot"><div class="wrap foot-in">
  <div class="foot-brand"><span class="logo">ZAVEN</span>
    <div class="social">
      <a class="icon-btn" href="${ctx.settings.facebook}" target="_blank" rel="noopener" aria-label="Facebook">${icon('facebook')}</a>
      <a class="icon-btn" href="${ctx.settings.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${icon('instagram')}</a>
      <a class="icon-btn" href="${ctx.waUrl}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon('whatsapp')}</a>
    </div>
    <a class="foot-phone" href="${ctx.waUrl}" target="_blank" rel="noopener"><bdi dir="ltr">+${ctx.settings.whatsapp}</bdi></a>
  </div>
  <nav><h2>${ctx.t('shop')}</h2>${NAV.slice(1).map((n) => navLink(ctx, n))}</nav>
  <nav><h2>${ctx.t('categories')}</h2>${ctx.categories.slice(0, 8).map((c) => html`<a href="${ctx.base}/category/${c.slug}">${field(c, 'name', ctx.lang)}</a>`)}</nav>
  <nav><h2>${ctx.t('help')}</h2><a href="${ctx.base}/delivery">${ctx.t('deliveryPage')}</a><a href="${ctx.base}/privacy">${ctx.t('privacy')}</a><a href="${ctx.waUrl}" target="_blank" rel="noopener">${ctx.t('whatsappUs')}</a></nav>
</div></footer>`;

export function page(ctx, { title, description, body, image, schema = [], noindex = false, canonical, script }) {
  const abs = (lang, path) => `${config.siteUrl}${lang === 'ar' ? '' : `/${lang}`}${path === '/' && lang !== 'ar' ? '' : path}`;
  const path = canonical ?? ctx.path;
  const fullTitle = title ? `${title} | ZAVEN` : ctx.t('siteTitle');
  const desc = (description || ctx.t('siteDescription')).slice(0, 160);
  return String(html`${raw('<!doctype html>')}
<html lang="${ctx.lang}" dir="${dirOf(ctx.lang)}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${fullTitle}</title>
<meta name="description" content="${desc}">
${noindex ? html`<meta name="robots" content="noindex">` : html`<link rel="canonical" href="${abs(ctx.lang, path)}">
${LANGS.map((l) => html`<link rel="alternate" hreflang="${l}" href="${abs(l, path)}">`)}<link rel="alternate" hreflang="x-default" href="${abs('ar', path)}">`}
<meta property="og:site_name" content="ZAVEN"><meta property="og:title" content="${fullTitle}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website">
${image && html`<meta property="og:image" content="${config.siteUrl}${image}">`}
<meta name="theme-color" content="#000000">
<link rel="icon" href="/static/icon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/alexandria/alexandria-${ctx.lang === 'ar' ? 'arabic' : 'latin'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/static/css/store.css?v=${ctx.version}">
${schema.map((s) => html`<script type="application/ld+json">${json(s)}</script>`)}
</head>
<body>
<a class="skip" href="#main">${ctx.t('skip')}</a>
${header(ctx)}
<main id="main">${body}</main>
${footer(ctx)}
${drawer(ctx)}
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script type="application/json" id="app-data">${json({ lang: ctx.lang, base: ctx.base, strings: clientStrings(ctx.lang) })}</script>
<script type="module" src="/static/js/store.js?v=${ctx.version}"></script>
${script && html`<script type="module" src="/static/js/${script}?v=${ctx.version}"></script>`}
</body></html>`);
}

export const zoneTable = (ctx) => html`<ul class="zones">${ctx.zones.map((z) => html`<li><span>${field(z, 'name', ctx.lang)}</span><strong>${money(z.fee)}</strong></li>`)}</ul>`;
