import { html } from '../lib/html.js';
import { field } from '../i18n.js';
import { emptyState, money, whatsappBand } from './components.js';
import { icon } from './icons.js';
import { page, zoneTable } from './layout.js';

export const cartPage = (ctx) => page(ctx, {
  title: ctx.t('cart'), noindex: true, script: 'cart.js',
  body: html`<div class="wrap narrow-page"><h1>${ctx.t('cart')}</h1><div id="cart" class="split" aria-busy="true"></div>
    <noscript><p>JavaScript is required for the cart.</p></noscript></div>`,
});

const input = (ctx, name, label, attrs, hint) => html`<div class="field" data-field="${name}">
  <label for="c-${name}">${ctx.t(label)}</label>
  <input id="c-${name}" name="${name}" ${attrs} aria-describedby="${hint ? `h-${name} ` : ''}e-${name}">
  ${hint && html`<small id="h-${name}">${ctx.t(hint)}</small>`}<p class="error" id="e-${name}"></p></div>`;

export const checkoutPage = (ctx) => {
  const { t } = ctx;
  return page(ctx, {
    title: t('checkoutTitle'), noindex: true, script: 'checkout.js',
    body: html`<div class="wrap narrow-page">
      <h1 id="checkout-title">${t('checkoutTitle')}</h1>
      <div class="split" id="checkout">
        <form id="checkout-form" novalidate>
          <h2>${t('yourDetails')}</h2>
          ${input(ctx, 'name', 'fullName', html`required maxlength="80" autocomplete="name"`)}
          ${input(ctx, 'phone', 'phone', html`required type="tel" maxlength="20" autocomplete="tel" dir="ltr"`, 'phoneHint')}
          <fieldset class="field zone-field" data-field="zone"><legend>${t('deliveryArea')}</legend>
            <div class="zone-options">${ctx.zones.map((z) => html`<label><input type="radio" name="zone" value="${z.id}" data-fee="${z.fee}" data-name="${field(z, 'name', ctx.lang)}" aria-describedby="e-zone"><span>${field(z, 'name', ctx.lang)}</span><strong>${money(z.fee)}</strong></label>`)}</div>
            <p class="error" id="e-zone"></p></fieldset>
          ${input(ctx, 'city', 'city', html`required maxlength="60" autocomplete="address-level2"`)}
          <div class="field" data-field="address"><label for="c-address">${t('address')}</label><textarea id="c-address" name="address" required maxlength="250" rows="3" autocomplete="street-address" aria-describedby="e-address"></textarea><p class="error" id="e-address"></p></div>
          <div class="field" data-field="notes"><label for="c-notes">${t('notes')}</label><textarea id="c-notes" name="notes" maxlength="400" rows="2"></textarea></div>
          <p class="pay-note"><span>${t('payment')}</span><strong>${t('cod')}</strong></p>
          <button class="btn btn-wide">${t('reviewOrder')}</button>
        </form>
        <section id="review" hidden tabindex="-1" aria-labelledby="review-title">
          <h2 id="review-title">${t('reviewTitle')}</h2><dl id="review-details"></dl>
          <button type="button" class="link" id="edit-details">${t('editDetails')}</button>
          <p class="send-note">${icon('whatsapp')}<span>${t('sendExplain')}</span></p>
          <p class="error" id="submit-error" role="alert"></p>
          <button type="button" class="btn btn-key btn-wide" id="confirm">${t('confirmOrder')}</button>
        </section>
        <aside class="summary"><h2>${t('orderSummary')}</h2><div id="summary" aria-busy="true"></div></aside>
      </div></div>`,
  });
};

export const orderPage = (ctx, { order, items, waUrl }) => {
  const { t, lang } = ctx;
  const row = (k, v) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const isNew = order.status === 'new';
  return page(ctx, {
    title: `${t('orderNumber')} ${order.number}`, noindex: true, script: 'order.js',
    body: html`<div class="wrap narrow-page order-page">
      ${isNew ? html`<div class="send-box"><h1>${t('orderSaved')}</h1><p>${t('orderSavedText', { n: order.number })}</p>
          <a class="btn btn-light btn-key" id="send-wa" data-token="${order.token}" href="${waUrl}" target="_blank" rel="noopener">${icon('whatsapp')}${t('openWhatsapp')}</a></div>`
        : html`<h1>${t('orderNumber')} <bdi>${order.number}</bdi></h1>`}
      <div class="split">
        <section><h2>${t('yourDetails')}</h2><dl class="facts">
          ${row(t('orderNumber'), html`<bdi>${order.number}</bdi>`)}${row(t('orderStatus'), t(`st_${order.status}`))}
          ${row(t('fullName'), order.name)}${row(t('phone'), html`<bdi dir="ltr">${order.phone}</bdi>`)}
          ${row(t('deliveryArea'), order.zone_name[lang] || order.zone_name.ar)}${row(t('city'), order.city)}${row(t('address'), order.address)}
          ${order.notes && row(t('notes'), order.notes)}${row(t('payment'), t('cod'))}</dl></section>
        <aside class="summary"><h2>${t('orderSummary')}</h2>
          <ul class="lines">${items.map((it) => html`<li><div><span>${it.name[lang] || it.name.ar}</span><small><bdi>${it.sku}</bdi>, ${it.qty} × ${money(it.unit_price)}</small></div><strong>${money(it.unit_price * it.qty)}</strong></li>`)}</ul>
          <dl class="totals">${row(t('subtotal'), money(order.subtotal))}${row(t('deliveryFee'), money(order.delivery_fee))}<div class="grand"><dt>${t('total')}</dt><dd>${money(order.total)}</dd></div></dl></aside>
      </div></div>`,
  });
};

export const deliveryPage = (ctx) => page(ctx, {
  title: ctx.t('deliveryPage'), description: ctx.t('deliveryIntro'),
  body: html`<div class="wrap text-page"><h1>${ctx.t('deliveryPage')}</h1><p>${ctx.t('deliveryIntro')}</p>${zoneTable(ctx)}
    <h2>${ctx.t('howToOrder')}</h2><ol class="steps">${[1, 2, 3, 4].map((n) => html`<li>${ctx.t(`step${n}`)}</li>`)}</ol></div>${whatsappBand(ctx)}`,
});
export const privacyPage = (ctx) => page(ctx, {
  title: ctx.t('privacy'),
  body: html`<div class="wrap text-page"><h1>${ctx.t('privacy')}</h1>${[1, 2, 3].map((n) => html`<p>${ctx.t(`privacy${n}`)}</p>`)}</div>`,
});
export const messagePage = (ctx, title, text) => page(ctx, {
  title: ctx.t(title), noindex: true,
  body: html`<div class="wrap">${emptyState(ctx.t(title), ctx.t(text), html`<a class="btn" href="${ctx.base}/products">${ctx.t('browse')}</a>`)}</div>`,
});
