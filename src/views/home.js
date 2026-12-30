import { html } from '../lib/html.js';
import { field } from '../i18n.js';
import { mediaUrl } from '../lib/images.js';
import { config } from '../config.js';
import { emptyState, shelf, whatsappBand } from './components.js';
import { page, zoneTable } from './layout.js';

// The legends printed on a real three-language keyboard: Latin, Arabic, Hebrew.
const KEYS = [['Z', 'ئ', 'ז'], ['A', 'ش', 'ש'], ['V', 'ر', 'ה'], ['E', 'ث', 'ק'], ['N', 'ى', 'מ']];

const keyboard = html`<div class="keys" dir="ltr" aria-hidden="true">${KEYS.map(([en, ar, he]) => html`
  <span class="key" data-key="${en}"><span class="cap"><b>${en}</b><i lang="he">${he}</i><i lang="ar">${ar}</i></span></span>`)}</div>`;

const href = (ctx, link) => (/^https?:/.test(link) ? link : ctx.base + link);

const hero = (ctx, b) => html`<section class="hero"><div class="wrap">
  ${b?.image_id ? html`<img class="hero-img" src="${mediaUrl(b.image_id, 'large')}" alt="" fetchpriority="high">` : keyboard}
  <div class="hero-text">
    <h1>${b ? field(b, 'title', ctx.lang) : ctx.t('siteTitle')}</h1>
    ${b && html`<div><p>${field(b, 'text', ctx.lang)}</p>
    ${field(b, 'cta', ctx.lang) && html`<a class="btn btn-light" href="${href(ctx, b.link)}">${field(b, 'cta', ctx.lang)}</a>`}</div>`}
  </div>
</div></section>`;

const promos = (ctx, list) => list.length > 0 && html`<section class="section wrap promos">${list.map((b, i) => html`
  <a class="promo ${i % 2 ? 'promo-silver' : 'promo-dark'}" href="${href(ctx, b.link)}">
    <div><h2>${field(b, 'title', ctx.lang)}</h2><p>${field(b, 'text', ctx.lang)}</p><span class="link">${field(b, 'cta', ctx.lang)}</span></div>
    <img src="${b.image_id ? mediaUrl(b.image_id) : `/art/${b.art}.svg`}" alt="" loading="lazy" width="240" height="240">
  </a>`)}</section>`;

const categoryGrid = (ctx) => ctx.categories.length > 0 && html`<section class="section wrap">
  <header class="section-head"><h2>${ctx.t('shopByCategory')}</h2></header>
  <div class="cats">${ctx.categories.map((c) => html`<a class="cat" href="${ctx.base}/category/${c.slug}">
    <span>${field(c, 'name', ctx.lang)}</span>
    <img src="${c.image_id ? mediaUrl(c.image_id) : `/art/${c.art}.svg`}" alt="" loading="lazy" width="240" height="240">
  </a>`)}</div></section>`;

export function homePage(ctx, { banners, featured, fresh, best, offers, brands }) {
  const { t } = ctx;
  const empty = ![featured, fresh, best, offers].some((l) => l.length);
  return page(ctx, {
    schema: [{
      '@context': 'https://schema.org', '@type': 'Store', name: 'ZAVEN', url: config.siteUrl,
      telephone: `+${ctx.settings.whatsapp}`, sameAs: [ctx.settings.facebook, ctx.settings.instagram], paymentAccepted: 'Cash', currenciesAccepted: 'ILS',
    }],
    body: html`
      ${hero(ctx, banners.find((b) => b.placement === 'hero'))}
      ${categoryGrid(ctx)}
      ${empty && html`<div class="wrap">${emptyState(t('comingTitle'), t('comingText'), html`<a class="btn" href="${ctx.waUrl}" target="_blank" rel="noopener">${t('whatsappUs')}</a>`)}</div>`}
      ${shelf(ctx, t('featured'), '/products', featured)}
      ${promos(ctx, banners.filter((b) => b.placement === 'promo'))}
      ${shelf(ctx, t('newArrivals'), '/new', fresh)}
      ${shelf(ctx, t('offers'), '/offers', offers)}
      ${shelf(ctx, t('bestSellers'), '/best-sellers', best)}
      ${brands.length > 0 && html`<section class="section wrap"><header class="section-head"><h2>${t('brands')}</h2></header>
        <div class="brands">${brands.map((b) => html`<a href="${ctx.base}/products?brand=${b.slug}">${b.logo_id ? html`<img src="${mediaUrl(b.logo_id)}" alt="${b.name}" loading="lazy">` : b.name}</a>`)}</div></section>`}
      <section class="section wrap why"><h2>${t('whyTitle')}</h2>
        <dl>${[1, 2, 3, 4].map((n) => html`<div><dt>${t(`why${n}t`)}</dt><dd>${t(`why${n}`)}</dd></div>`)}</dl></section>
      <section class="section wrap delivery"><div><h2>${t('deliveryTitle')}</h2><p>${t('deliveryIntro')}</p><a class="link" href="${ctx.base}/delivery">${t('howToOrder')}</a></div>${zoneTable(ctx)}</section>
      ${whatsappBand(ctx)}`,
  });
}
