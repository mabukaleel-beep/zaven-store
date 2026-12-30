import { html } from '../lib/html.js';
import { field } from '../i18n.js';
import { config } from '../config.js';
import { mediaUrl } from '../lib/images.js';
import { waLink } from '../lib/whatsapp.js';
import { priceBlock, productImage, productUrl, shelf, stockLabel } from './components.js';
import { icon } from './icons.js';
import { page, zoneTable } from './layout.js';
import { breadcrumbs, breadcrumbSchema } from './listing.js';

export function productPage(ctx, { product: p, related, category, subcategory }) {
  const { t, lang } = ctx;
  const name = field(p, 'name', lang);
  const description = field(p, 'description', lang);
  const images = p.images.length ? p.images.map((id) => ({ large: mediaUrl(id, 'large'), small: mediaUrl(id) })) : [{ large: productImage(p), small: productImage(p) }];
  const trail = [
    ...(category ? [[field(category, 'name', lang), `/category/${category.slug}`]] : []),
    ...(subcategory ? [[field(subcategory, 'name', lang), `/category/${subcategory.slug}`]] : []),
    [name],
  ];
  const specs = p.specs.map((s) => [field(s, 'k', lang), field(s, 'v', lang)]);
  return page(ctx, {
    title: name, description: description || `${name}, ${t('sku')} ${p.sku}`, image: images[0].large, canonical: `/product/${encodeURIComponent(p.sku)}`,
    noindex: p.is_demo,
    schema: [breadcrumbSchema(ctx, trail), {
      '@context': 'https://schema.org', '@type': 'Product', name, sku: p.sku, description,
      image: images.map((i) => config.siteUrl + i.large),
      ...(p.brand_name && { brand: { '@type': 'Brand', name: p.brand_name } }),
      offers: { '@type': 'Offer', price: (p.price / 100).toFixed(2), priceCurrency: 'ILS', url: config.siteUrl + productUrl(ctx, p),
        availability: `https://schema.org/${p.can_buy ? 'InStock' : p.availability === 'soon' ? 'PreOrder' : 'OutOfStock'}` },
    }],
    body: html`<div class="wrap">
      ${breadcrumbs(ctx, trail)}
      <div class="product">
        <div class="gallery">
          <div class="gallery-main"><img id="gallery-main" src="${images[0].large}" alt="${name}" width="1000" height="1000" fetchpriority="high"></div>
          ${images.length > 1 && html`<div class="thumbs">${images.map((img, i) => html`<button type="button" data-large="${img.large}" aria-label="${t('image')} ${i + 1}" ${i === 0 ? html`aria-current="true"` : ''}><img src="${img.small}" alt="" width="120" height="120"></button>`)}</div>`}
        </div>
        <div class="info">
          ${p.brand_name && html`<a class="info-brand" href="${ctx.base}/products?brand=${p.brand_slug}">${p.brand_name}</a>`}
          <h1>${name}</h1>
          <p class="meta">${t('sku')}: <bdi class="sku">${p.sku}</bdi> ${stockLabel(ctx, p)}</p>
          ${priceBlock(ctx, p)}
          ${p.can_buy && html`<div class="buy">
            <div class="qty" data-qty data-max="${p.stock}">
              <button type="button" data-step="-1" aria-label="${t('decrease')}">${icon('minus')}</button>
              <input type="number" value="1" min="1" max="${p.stock}" inputmode="numeric" aria-label="${t('quantity')}">
              <button type="button" data-step="1" aria-label="${t('increase')}">${icon('plus')}</button>
            </div>
            <button class="btn btn-key" type="button" data-add="${p.id}" data-max="${p.stock}" data-use-qty>${icon('cart')}${t('addToCart')}</button>
          </div>`}
          <a class="ask" href="${waLink(ctx.settings.whatsapp, t('askMessage', { name, sku: p.sku }))}" target="_blank" rel="noopener">${icon('whatsapp')}${t('askAbout')}</a>
          <div class="info-delivery"><h2>${t('deliveryTitle')}</h2>${zoneTable(ctx)}<p>${t('payment')}: ${t('cod')}</p></div>
        </div>
      </div>
      <div class="details">
        ${description && html`<section><h2>${t('description')}</h2><div class="prose">${description.split(/\n+/).map((x) => html`<p>${x}</p>`)}</div></section>`}
        ${specs.length > 0 && html`<section><h2>${t('specs')}</h2><table class="specs"><tbody>${specs.map(([k, v]) => html`<tr><th scope="row">${k}</th><td>${v}</td></tr>`)}</tbody></table></section>`}
      </div></div>
      ${shelf(ctx, t('related'), null, related)}`,
  });
}
