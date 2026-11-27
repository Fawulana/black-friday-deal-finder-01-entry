// DealHound's filter and sort rules: one job — take the deal book and a set of
// shopper choices, and hand back the deals to show, in the order to show them.
// Nothing in here touches the page; views.js does the drawing.

import { VERDICTS } from './deals.js';

export const VERDICT_ORDER = ['new-low', 'strong', 'solid', 'routine'];

export function discountPercent(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function savedDollars(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

// The live filters. `query` matches product, store and category text;
// `category` and `store` are exact picks ('all' means no filter);
// `minDiscount` is a percent floor; `sort` picks the ordering.
export function emptyFilters() {
  return { query: '', category: 'all', store: 'all', minDiscount: 0, sort: 'discount' };
}

export function applyFilters(allDeals, filters) {
  const q = filters.query.trim().toLowerCase();
  const kept = allDeals.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (filters.category !== 'all' && d.category !== filters.category) return false;
    if (filters.store !== 'all' && d.store !== filters.store) return false;
    if (discountPercent(d) < filters.minDiscount) return false;
    return true;
  });
  return sortDeals(kept, filters.sort);
}

export function sortDeals(shown, sort) {
  const copy = [...shown];
  if (sort === 'discount') copy.sort((a, b) => discountPercent(b) - discountPercent(a));
  else if (sort === 'saving') copy.sort((a, b) => savedDollars(b) - savedDollars(a));
  else if (sort === 'price') copy.sort((a, b) => a.price - b.price);
  else if (sort === 'verdict') {
    copy.sort(
      (a, b) =>
        VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict) ||
        discountPercent(b) - discountPercent(a),
    );
  }
  return copy;
}

export function storeList(allDeals) {
  return [...new Set(allDeals.map((d) => d.store))].sort();
}

export function verdictLabel(key) {
  return VERDICTS[key].label;
}

export function verdictNote(key) {
  return VERDICTS[key].note;
}

// Totals for the header strip, computed from the whole book.
export function bookTotals(allDeals) {
  const totalSaved = allDeals.reduce((sum, d) => sum + savedDollars(d), 0);
  const best = Math.max(...allDeals.map(discountPercent));
  return {
    count: allDeals.length,
    stores: storeList(allDeals).length,
    categories: new Set(allDeals.map((d) => d.category)).size,
    bestDiscount: best,
    totalSaved: Math.round(totalSaved),
  };
}
