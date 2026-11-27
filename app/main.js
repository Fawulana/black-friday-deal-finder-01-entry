// DealHound's wiring: one job — read the address bar, run the filters, draw the
// page, and keep the controls in sync. Routes:
//
//   #/                                   the deal list
//   #/?q=tv&cat=TVs&store=Amazon&min=40  the list, with filters applied
//   #/deal/<id>                          one deal's page
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from './deals.js';
import { applyFilters, bookTotals, emptyFilters } from './filters.js';
import { dealPage, listPage, missingPage } from './views.js';

const app = document.getElementById('app');
const totals = bookTotals(deals);

function readHash() {
  const raw = location.hash.replace(/^#/, '');
  const [path, queryString] = raw.split('?');
  const params = new URLSearchParams(queryString || '');
  const filters = emptyFilters();
  filters.query = params.get('q') || '';
  filters.category = params.get('cat') || 'all';
  filters.store = params.get('store') || 'all';
  filters.minDiscount = Number(params.get('min') || 0);
  filters.sort = params.get('sort') || 'discount';
  return { path, filters };
}

function writeHash(filters) {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.category !== 'all') params.set('cat', filters.category);
  if (filters.store !== 'all') params.set('store', filters.store);
  if (filters.minDiscount) params.set('min', String(filters.minDiscount));
  if (filters.sort !== 'discount') params.set('sort', filters.sort);
  const suffix = params.toString();
  history.replaceState(null, '', `#/${suffix ? `?${suffix}` : ''}`);
}

function wireControls(filters) {
  const q = app.querySelector('#q');
  const store = app.querySelector('#store');
  const mind = app.querySelector('#mind');
  const sort = app.querySelector('#sort');
  if (q) {
    q.addEventListener('input', () => {
      filters.query = q.value;
      writeHash(filters);
      refreshList(filters);
    });
  }
  if (store) {
    store.addEventListener('change', () => {
      filters.store = store.value;
      writeHash(filters);
      refreshList(filters);
    });
  }
  if (mind) {
    mind.addEventListener('change', () => {
      filters.minDiscount = Number(mind.value);
      writeHash(filters);
      refreshList(filters);
    });
  }
  if (sort) {
    sort.addEventListener('change', () => {
      filters.sort = sort.value;
      writeHash(filters);
      refreshList(filters);
    });
  }
  app.querySelectorAll('[data-category]').forEach((chip) => {
    chip.addEventListener('click', () => {
      filters.category = chip.dataset.category;
      writeHash(filters);
      render();
    });
  });
}

function refreshList(filters) {
  const shown = applyFilters(deals, filters);
  const count = app.querySelector('.count');
  const grid = app.querySelector('.grid');
  const empty = app.querySelector('.empty');
  // Re-draw only the results area so the search box keeps focus.
  const html = listPage(deals, shown, filters, totals);
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const newCount = tmp.querySelector('.count');
  const newGrid = tmp.querySelector('.grid');
  const newEmpty = tmp.querySelector('.empty');
  if (count && newCount) count.replaceWith(newCount);
  if (grid && newGrid) grid.replaceWith(newGrid);
  else if (grid && newEmpty) grid.replaceWith(newEmpty);
  else if (empty && newGrid) empty.replaceWith(newGrid);
  else if (empty && newEmpty) empty.replaceWith(newEmpty);
  app.querySelectorAll('[data-category]').forEach((chip) => {
    chip.classList.toggle('on', chip.dataset.category === filters.category);
  });
}

function render() {
  window.__shotReady = false;
  const { path, filters } = readHash();
  const match = path.match(/^\/deal\/([^/?]+)$/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | DealHound`;
    app.innerHTML = found ? dealPage(found) : missingPage();
  } else {
    document.title = 'DealHound — Real Black Friday deals, checked today';
    const shown = applyFilters(deals, filters);
    app.innerHTML = listPage(deals, shown, filters, totals);
    wireControls(filters);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
