// DealHound's page builder: one job — turn deals and filter state into HTML
// strings. Every value that came from the deal book is escaped before it goes
// into the page, and every price shown is computed from the deal's own
// numbers, so the discount on screen always matches the two prices.

import { CATEGORIES, VERDICTS } from './deals.js';
import { discountPercent, savedDollars, storeList, verdictLabel } from './filters.js';

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) =>
  `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const checkedAt = (iso) =>
  new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }) + ' UTC';

export function headerStrip(totals) {
  return `<p class="strip"><strong>${totals.count} deals checked</strong><span>·</span>
    <span>${totals.stores} stores</span><span>·</span>
    <span>${totals.categories} categories</span><span>·</span>
    <span>up to <strong>${totals.bestDiscount}% off</strong></span><span>·</span>
    <span><strong>${usd(totals.totalSaved)}</strong> total savings</span></p>`;
}

function filterBar(allDeals, f) {
  const stores = storeList(allDeals);
  const chips = ['all', ...CATEGORIES]
    .map(
      (c) =>
        `<button type="button" class="chip${f.category === c ? ' on' : ''}" data-category="${escape(c)}">${c === 'all' ? 'All categories' : escape(c)}</button>`,
    )
    .join('');
  const storeOptions = ['all', ...stores]
    .map(
      (s) =>
        `<option value="${escape(s)}"${f.store === s ? ' selected' : ''}>${s === 'all' ? 'All stores' : escape(s)}</option>`,
    )
    .join('');
  const minOptions = [0, 20, 40, 50]
    .map(
      (m) =>
        `<option value="${m}"${f.minDiscount === m ? ' selected' : ''}>${m === 0 ? 'Any discount' : `${m}% off or more`}</option>`,
    )
    .join('');
  const sortOptions = [
    ['discount', 'Biggest % off first'],
    ['saving', 'Biggest $ saving first'],
    ['verdict', 'Best verdict first'],
    ['price', 'Lowest price first'],
  ]
    .map(([v, label]) => `<option value="${v}"${f.sort === v ? ' selected' : ''}>${label}</option>`)
    .join('');
  return `<section class="controls" aria-label="Find a deal">
    <label class="search">Search deals
      <input id="q" type="search" placeholder="Try “airpods”, “tv” or “vacuum”…" value="${escape(f.query)}" autocomplete="off">
    </label>
    <div class="chips" role="group" aria-label="Category">${chips}</div>
    <div class="selects">
      <label>Store <select id="store">${storeOptions}</select></label>
      <label>Discount <select id="mind">${minOptions}</select></label>
      <label>Sort by <select id="sort">${sortOptions}</select></label>
    </div>
  </section>`;
}

function dealCard(d) {
  const pct = discountPercent(d);
  return `<article class="card">
    <div class="card-top">
      <span class="store">${escape(d.store)}</span>
      <span class="cat">${escape(d.category)}</span>
      <span class="pct">−${pct}%</span>
    </div>
    <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
    <p class="prices"><span class="now">${usd(d.price)}</span> <s>${usd(d.was)}</s>
      <span class="save">save ${usd(savedDollars(d))}</span></p>
    <p class="verdict verdict-${d.verdict}">${verdictLabel(d.verdict)}</p>
    <p class="evidence">${escape(d.evidence)}</p>
    <p class="meta">Checked ${checkedAt(d.checked)} · Source: ${escape(d.source)}</p>
    <p class="actions">
      <a class="btn" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a>
      <a class="btn ghost" href="#/deal/${encodeURIComponent(d.id)}">Details</a>
    </p>
  </article>`;
}

export function listPage(allDeals, shown, filters, totals) {
  const cards = shown.map(dealCard).join('');
  const countLine =
    shown.length === allDeals.length
      ? `<p class="count">Showing all ${shown.length} deals, best discount first.</p>`
      : `<p class="count">Showing ${shown.length} of ${allDeals.length} deals.</p>`;
  const body = shown.length === 0
    ? '<p class="empty">No deal matches those filters. Loosen the discount or clear the search.</p>'
    : `<div class="grid">${cards}</div>`;
  return `<h1>Real Black Friday deals, checked today.</h1>
  <p class="lede">Every price below was read at the store or in the deals source named on its card on
  27 Nov 2026 — no invented prices, no stale sales. The verdict on each card says whether it is
  really a deal, and why.</p>
  ${headerStrip(totals)}
  ${filterBar(allDeals, filters)}
  ${countLine}
  ${body}`;
}

export function dealPage(d) {
  const pct = discountPercent(d);
  const also =
    d.alsoAt && d.alsoAt.length
      ? `<h2>Same deal at other stores</h2>
      <table class="also"><thead><tr><th>Store</th><th>Price</th><th></th></tr></thead><tbody>
      ${d.alsoAt
        .map(
          (a) =>
            `<tr><td>${escape(a.store)}</td><td>${usd(a.price)}</td><td><a href="${escape(a.url)}" target="_blank" rel="noopener">View at ${escape(a.store)} ↗</a></td></tr>`,
        )
        .join('')}
      </tbody></table>`
      : '';
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
  <article class="detail">
    <p class="card-top"><span class="store">${escape(d.store)}</span>
      <span class="cat">${escape(d.category)}</span><span class="pct">−${pct}%</span></p>
    <h1>${escape(d.title)}</h1>
    <p class="prices big"><span class="now">${usd(d.price)}</span> <s>${usd(d.was)}</s>
      <span class="save">save ${usd(savedDollars(d))} (${pct}% off)</span></p>
    <p class="verdict verdict-${d.verdict}">${verdictLabel(d.verdict)}</p>
    <p class="evidence">${escape(d.evidence)}</p>
    <dl class="facts">
      <dt>Store</dt><dd>${escape(d.store)}</dd>
      <dt>Category</dt><dd>${escape(d.category)}</dd>
      <dt>Sale price</dt><dd>${usd(d.price)}</dd>
      <dt>Usual price</dt><dd>${usd(d.was)}</dd>
      <dt>Discount</dt><dd>${pct}% off — you save ${usd(savedDollars(d))}</dd>
      <dt>Price checked</dt><dd>${checkedAt(d.checked)}</dd>
      <dt>Read in</dt><dd>${escape(d.source)}</dd>
      <dt>Verdict</dt><dd>${escape(VERDICTS[d.verdict].label)} — ${escape(VERDICTS[d.verdict].note)}</dd>
    </dl>
    <p class="actions"><a class="btn" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a></p>
    ${also}
    <p class="fine">Prices move fast in Black Friday week — check the store page before you buy. The store link opens the store's own search for this exact product.</p>
  </article>`;
}

export function missingPage() {
  return `<h1>Deal not found</h1>
  <p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
