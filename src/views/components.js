import { html } from '../lib/html.js';
import { field } from '../i18n.js';
import { shekels } from '../lib/text.js';
import { mediaUrl } from '../lib/images.js';
import { icon } from './icons.js';

export const money = (agorot) => html`<bdi class="money">${shekels(agorot)}&nbsp;₪</bdi>`;
export const productUrl = (ctx, p) => `${ctx.base}/product/${encodeURIComponent(p.sku)}`;
export const productImage = (p, size = 'small') => (p.image_id ? mediaUrl(p.image_id, size) : `/art/${p.art}.svg`);
export const discount = (p) => (p.old_price ? Math.round((1 - p.price / p.old_price) * 100) : 0);

export const priceBlock = (ctx, p) => html`<p class="price">
  <strong>${money(p.price)}</strong>
  ${p.old_price && html`<s><span class="sr">${ctx.t('oldPrice')}: </span>${money(p.old_price)}</s> <span class="off"><bdi dir="ltr">-${discount(p)}%</bdi></span>`}
</p>`;

export const stockLabel = (ctx, p) => {
  const state = p.can_buy ? 'inStock' : p.availability === 'soon' ? 'soon' : 'outOfStock';
  return html`<span class="stock stock-${state}">${ctx.t(state)}</span>`;
};

export function productCard(ctx, p, { eager = false } = {}) {
  const name = field(p, 'name', ctx.lang);
  return html`<article class="card">
    <a class="card-media" href="${productUrl(ctx, p)}" tabindex="-1" aria-hidden="true">
      <img src="${productImage(p)}" alt="" width="520" height="520" ${eager ? html`fetchpriority="high"` : html`loading="lazy"`} decoding="async">
    </a>
    <div class="card-body">
      <h3><a href="${productUrl(ctx, p)}">${name}</a></h3>
      <p class="meta"><bdi class="sku">${p.sku}</bdi>${!p.can_buy && stockLabel(ctx, p)}</p>
      <div class="card-buy">
        ${priceBlock(ctx, p)}
        ${p.can_buy && html`<button class="add" type="button" data-add="${p.id}" data-max="${p.stock}" aria-label="${ctx.t('addToCart')}: ${name}">${icon('plus')}</button>`}
      </div>
    </div>
  </article>`;
}

export const shelf = (ctx, title, link, items) => items.length > 0 && html`<section class="section wrap">
  <header class="section-head"><h2>${title}</h2>${link && html`<a class="link" href="${ctx.base}${link}">${ctx.t('viewAll')}</a>`}</header>
  <div class="grid">${items.map((p) => productCard(ctx, p))}</div>
</section>`;

export const whatsappBand = (ctx) => html`<section class="band"><div class="wrap band-in">
  <div><h2>${ctx.t('contactTitle')}</h2><p>${ctx.t('contactText')}</p></div>
  <a class="btn btn-light" href="${ctx.waUrl}" target="_blank" rel="noopener">${icon('whatsapp')}${ctx.t('whatsappUs')}</a>
</div></section>`;

export const emptyState = (title, text, action) => html`<div class="empty"><h2>${title}</h2><p>${text}</p>${action}</div>`;
