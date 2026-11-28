// DealHunt: a Black Friday deal finder. Deals are in data.js, so the site
// needs no network to show them; each deal links out to its store.
//
//   #/            the deal list, with search, filters and sort
//   #/deal/<id>   one deal, with its price, signal and source
//   #/compare     the same product priced at two stores
//   #/how         how every deal was checked
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { comparisons, deals, meta } from './data.js';
import { card, comparePage, dealPage, howPage, list, missing, percentOff, saved } from './views.js';

const app = document.getElementById('app');

const filters = { q: '', cat: '', store: '', disc: '', signal: '', sort: 'discount' };

function applyFilters() {
  let shown = deals.filter((d) => {
    if (filters.q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(filters.q.toLowerCase())) return false;
    if (filters.cat && d.category !== filters.cat) return false;
    if (filters.store && d.store !== filters.store) return false;
    if (filters.disc && percentOff(d) < Number(filters.disc)) return false;
    if (filters.signal && d.signal !== filters.signal) return false;
    return true;
  });
  const by = {
    discount: (a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a),
    saving: (a, b) => saved(b) - saved(a) || percentOff(b) - percentOff(a),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
  };
  shown = [...shown].sort(by[filters.sort] || by.discount);
  return shown;
}

function renderList() {
  const shown = applyFilters();
  app.innerHTML = list(deals, filters, {
    shown: shown.length,
    total: deals.length,
    rows: shown.map(card).join(''),
  });
  const q = document.getElementById('q');
  const grid = document.getElementById('grid');
  const count = document.getElementById('count');
  const refresh = () => {
    const rows = applyFilters();
    grid.innerHTML = rows.length ? rows.map(card).join('') : '<p class="empty">No deal matches. Try clearing a filter.</p>';
    count.textContent = `${rows.length} of ${deals.length} deals`;
  };
  q.addEventListener('input', () => {
    filters.q = q.value;
    refresh();
  });
  for (const [id, key] of [['f-cat', 'cat'], ['f-store', 'store'], ['f-disc', 'disc'], ['f-signal', 'signal'], ['f-sort', 'sort']]) {
    document.getElementById(id).addEventListener('change', (e) => {
      filters[key] = e.target.value;
      refresh();
    });
  }
  document.getElementById('f-clear').addEventListener('click', () => {
    Object.assign(filters, { q: '', cat: '', store: '', disc: '', signal: '', sort: 'discount' });
    renderList();
  });
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const dealMatch = hash.match(/^#\/deal\/([^/?]+)/);
  if (dealMatch) {
    const found = deals.find((d) => d.id === decodeURIComponent(dealMatch[1]));
    document.title = `${found ? found.title : 'Not found'} | DealHunt`;
    app.innerHTML = found ? dealPage(found, comparisons.some((c) => c.dealId === found.id)) : missing();
  } else if (hash === '#/compare') {
    document.title = 'Compare across stores | DealHunt';
    app.innerHTML = comparePage(comparisons);
  } else if (hash === '#/how') {
    document.title = 'How we check | DealHunt';
    app.innerHTML = howPage();
  } else {
    document.title = `DealHunt — ${meta.dealCount} Black Friday deals`;
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
