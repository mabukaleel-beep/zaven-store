import { html } from '../lib/html.js';
import { field } from '../i18n.js';
import { config } from '../config.js';
import { SORT_KEYS } from '../repo/catalog.js';
import { emptyState, productCard } from './components.js';
import { icon } from './icons.js';
import { page } from './layout.js';

export const breadcrumbs = (ctx, trail) => html`<nav class="crumbs" aria-label="breadcrumb"><ol>
  <li><a href="${ctx.base}/">${ctx.t('home')}</a></li>
  ${trail.map(([name, path]) => html`<li>${path ? html`<a href="${ctx.base}${path}">${name}</a>` : html`<span aria-current="page">${name}</span>`}</li>`)}
</ol></nav>`;

export const breadcrumbSchema = (ctx, trail) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [[ctx.t('home'), '/'], ...trail].map(([name, path], i) => ({
    '@type': 'ListItem', position: i + 1, name, ...(path && { item: config.siteUrl + ctx.base + path }),
  })),
});

const option = (value, label, selected) => html`<option value="${value}" ${selected ? html`selected` : ''}>${label}</option>`;

function filterForm(ctx, { action, f, result, showBrands }) {
  const { t } = ctx;
  return html`<form class="filters" id="filters" action="${ctx.base}${action}">
    ${f.q && html`<input type="hidden" name="q" value="${f.q}">`}
    <input type="hidden" name="view" value="${f.view}">
    <div class="field"><label for="f-cat">${t('category')}</label><select id="f-cat" name="cat">
      ${option('', t('allCategories'), !f.cat)}
      ${ctx.categories.map((c) => html`${option(c.slug, field(c, 'name', ctx.lang), f.cat === c.slug)}${c.children.map((s) => html`<option value="${s.slug}" ${f.cat === s.slug ? html`selected` : ''}>&nbsp;&nbsp;&nbsp;${field(s, 'name', ctx.lang)}</option>`)}`)}
    </select></div>
    ${showBrands && html`<fieldset><legend>${t('brand')}</legend>${result.brandOptions.map((b) => html`
      <label class="check"><input type="checkbox" name="brand" value="${b.slug}" ${f.brands.includes(b.slug) ? html`checked` : ''}><span>${b.name}</span><small>${b.n}</small></label>`)}</fieldset>`}
    <fieldset><legend>${t('priceRange')}</legend><div class="range">
      <input type="number" name="min" min="0" inputmode="numeric" placeholder="${t('from')}" aria-label="${t('from')}" value="${f.min ?? ''}">
      <input type="number" name="max" min="0" inputmode="numeric" placeholder="${t('to')}" aria-label="${t('to')}" value="${f.max ?? ''}"></div></fieldset>
    <fieldset><legend>${t('availability')}</legend><label class="check"><input type="checkbox" name="stock" value="1" ${f.stock ? html`checked` : ''}><span>${t('onlyInStock')}</span></label></fieldset>
    <button class="btn">${t('apply')}</button>
  </form>`;
}

export function listingPage(ctx, { title, action, trail, f, result, subcategories, noindex, canonical }) {
  const { t } = ctx;
  const link = (changes) => {
    const p = new URLSearchParams();
    const all = { q: f.q, cat: f.cat, brand: f.brands, min: f.min, max: f.max, stock: f.stock ? 1 : '', sort: f.sort, view: f.view, page: '', ...changes };
    for (const [k, v] of Object.entries(all)) for (const x of [v].flat()) {
      if (x != null && x !== '' && !(k === 'sort' && x === 'newest') && !(k === 'view' && x === 'grid')) p.append(k, x);
    }
    return `${ctx.base}${action}${p.size ? `?${p}` : ''}`;
  };
  const filtered = f.brands.length || f.min != null || f.max != null || f.stock;
  const clear = link({ brand: [], min: '', max: '', stock: '' });
  return page(ctx, {
    title, noindex, canonical,
    schema: [breadcrumbSchema(ctx, trail)],
    body: html`<div class="wrap listing-page">
      ${breadcrumbs(ctx, trail)}
      <h1>${title}</h1>
      ${subcategories?.length > 0 && html`<nav class="chips" aria-label="${t('categories')}">${subcategories.map((s) => html`<a href="${ctx.base}/category/${s.slug}">${field(s, 'name', ctx.lang)}</a>`)}</nav>`}
      <div class="listing">
        <aside><details class="filter-box" open><summary>${icon('filter')}${t('filters')}</summary>${filterForm(ctx, { action, f, result, showBrands: result.brandOptions.length > 0 })}</details></aside>
        <div id="results" aria-live="polite">
          <div class="toolbar">
            <p>${t('resultCount', { n: result.total })}</p>
            ${filtered && html`<a class="link" href="${clear}" data-reload>${t('clearFilters')}</a>`}
            <label class="sort"><span>${t('sortBy')}</span><select name="sort" form="filters">${SORT_KEYS.map((s) => option(s, t(`sort_${s}`), f.sort === s))}</select></label>
            <div class="views">
              <a class="icon-btn" href="${link({ view: 'grid' })}" aria-label="${t('grid')}" title="${t('grid')}" ${f.view === 'grid' ? html`aria-current="true"` : ''}>${icon('grid')}</a>
              <a class="icon-btn" href="${link({ view: 'list' })}" aria-label="${t('list')}" title="${t('list')}" ${f.view === 'list' ? html`aria-current="true"` : ''}>${icon('list')}</a>
            </div>
          </div>
          ${result.items.length
            ? html`<div class="grid ${f.view === 'list' ? 'as-list' : ''}">${result.items.map((p, i) => productCard(ctx, p, { eager: i < 4 }))}</div>`
            : filtered || f.q ? emptyState(t('noResults'), t('noResultsText'), html`<a class="btn" href="${clear}" data-reload>${t('clearFilters')}</a>`)
              : emptyState(t('comingTitle'), t('comingText'), html`<a class="btn" href="${ctx.waUrl}" target="_blank" rel="noopener">${t('whatsappUs')}</a>`)}
          ${result.pages > 1 && html`<nav class="pager">
            ${result.page > 1 && html`<a class="btn btn-line" rel="prev" href="${link({ page: result.page - 1 })}">${t('prev')}</a>`}
            <span>${t('page', { p: result.page, n: result.pages })}</span>
            ${result.page < result.pages && html`<a class="btn btn-line" rel="next" href="${link({ page: result.page + 1 })}">${t('next')}</a>`}</nav>`}
        </div>
      </div></div>`,
  });
}
