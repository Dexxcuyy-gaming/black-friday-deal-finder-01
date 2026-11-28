// HTML for each page, built from the deal data. Every value is escaped
// before it goes into the page, so deal text can never break the markup.

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const usd = (n) =>
  `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const saved = (d) => d.was - d.price;

const day = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';

const signalClass = (s) =>
  s === 'NEW LOW' ? 'sig-new' : s === 'STRONG PRICE' ? 'sig-strong' : 'sig-routine';

export function statsBar(deals) {
  const total = deals.length;
  const stores = new Set(deals.map((d) => d.store)).size;
  const cats = new Set(deals.map((d) => d.category)).size;
  const avg = Math.round(deals.reduce((a, d) => a + percentOff(d), 0) / total);
  const best = deals.reduce((a, d) => (saved(d) > saved(a) ? d : a), deals[0]);
  return `<section class="stats" aria-label="Deal summary">
    <div><strong>${total}</strong><span>deals checked</span></div>
    <div><strong>${stores}</strong><span>stores</span></div>
    <div><strong>${cats}</strong><span>categories</span></div>
    <div><strong>${avg}%</strong><span>average discount</span></div>
    <div><strong>${usd(saved(best))}</strong><span>biggest saving</span></div>
  </section>`;
}

export function card(d) {
  return `<article class="card">
    <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
    <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
    <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
    <p class="save">You save ${usd(saved(d))}</p>
    <p class="signal ${signalClass(d.signal)}">${escape(d.signal)}</p>
    <p class="evidence">${escape(d.evidence)}</p>
    <p class="meta">Checked ${day(d.checked)}</p>
    <p class="links"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} &rarr;</a> <a href="#/deal/${encodeURIComponent(d.id)}">Details</a></p>
  </article>`;
}

export function list(deals, filters, counts) {
  const cats = [...new Set(deals.map((d) => d.category))].sort();
  const stores = [...new Set(deals.map((d) => d.store))].sort();
  const opt = (list, cur, all) =>
    `<option value="">${all}</option>` +
    list.map((v) => `<option value="${escape(v)}"${v === cur ? ' selected' : ''}>${escape(v)}</option>`).join('');
  return `<h1>Black Friday deals 2026</h1>
  <p class="lede">35 real deals, each checked at the store or in a deals source that names the store — with the sale price, the usual price, the discount and the time it was checked. Black Friday is Friday 27 November; most sales run through Cyber Monday, 30 November. Two products are also <a href="#/compare">compared across stores</a>, so you can see where the same product is cheapest.</p>
  ${statsBar(deals)}
  <section class="filters" aria-label="Search and filters">
    <label>Search <input id="q" type="search" placeholder="TV, AirPods, vacuum…" value="${escape(filters.q)}"></label>
    <label>Category <select id="f-cat">${opt(cats, filters.cat, 'All categories')}</select></label>
    <label>Store <select id="f-store">${opt(stores, filters.store, 'All stores')}</select></label>
    <label>Discount <select id="f-disc">
      <option value="">Any discount</option>
      <option value="20"${filters.disc === '20' ? ' selected' : ''}>20% off or more</option>
      <option value="40"${filters.disc === '40' ? ' selected' : ''}>40% off or more</option>
      <option value="50"${filters.disc === '50' ? ' selected' : ''}>50% off or more</option>
    </select></label>
    <label>Signal <select id="f-signal">
      <option value="">Any signal</option>
      <option value="NEW LOW"${filters.signal === 'NEW LOW' ? ' selected' : ''}>New low</option>
      <option value="STRONG PRICE"${filters.signal === 'STRONG PRICE' ? ' selected' : ''}>Strong price</option>
      <option value="ROUTINE SALE"${filters.signal === 'ROUTINE SALE' ? ' selected' : ''}>Routine sale</option>
    </select></label>
    <label>Sort <select id="f-sort">
      <option value="discount"${filters.sort === 'discount' ? ' selected' : ''}>Biggest discount</option>
      <option value="saving"${filters.sort === 'saving' ? ' selected' : ''}>Biggest saving</option>
      <option value="price-asc"${filters.sort === 'price-asc' ? ' selected' : ''}>Lowest price</option>
      <option value="price-desc"${filters.sort === 'price-desc' ? ' selected' : ''}>Highest price</option>
    </select></label>
    <button id="f-clear" type="button">Clear filters</button>
  </section>
  <p class="count" id="count">${counts.shown} of ${counts.total} deals</p>
  <div class="grid" id="grid">${counts.shown ? counts.rows : '<p class="empty">No deal matches. Try clearing a filter.</p>'}</div>`;
}

export function comparePage(comparisons) {
  const sections = comparisons.map((c) => {
    const best = Math.min(...c.rows.map((r) => r.price));
    const rows = c.rows.map((r) => {
      const save = r.was - r.price;
      const isBest = r.price === best && c.rows.length > 1 && c.rows.filter((x) => x.price === best).length === 1;
      const tie = c.rows.filter((x) => x.price === best).length > 1;
      return `<article class="compare-row">
        <div class="card-top"><span class="store">${escape(r.store)}</span>${isBest ? '<span class="best">BEST PRICE</span>' : tie ? '<span class="best tie">SAME LOWEST PRICE</span>' : ''}</div>
        <p class="price big"><strong>${usd(r.price)}</strong> <s>${usd(r.was)}</s> <span class="off">${Math.round((1 - r.price / r.was) * 100)}% off</span></p>
        <p class="save">You save ${usd(save)}</p>
        <p class="meta">Checked ${day(r.checked)}</p>
        <p class="evidence">Read in: ${escape(r.source)}</p>
        <p class="links"><a class="btn" href="${escape(r.url)}" rel="noopener" target="_blank">View at ${escape(r.store)} &rarr;</a></p>
      </article>`;
    }).join('');
    return `<section class="compare" aria-label="${escape(c.title)}">
      <h2><a href="#/deal/${encodeURIComponent(c.dealId)}">${escape(c.title)}</a></h2>
      <p class="evidence">${escape(c.note)}</p>
      <div class="compare-grid">${rows}</div>
    </section>`;
  }).join('');
  return `<p><a href="#/">&larr; All deals</a></p>
  <h1>Compare the same product across stores</h1>
  <p class="lede">The same product, priced at two stores — so you can see where it is cheapest before you buy. Every price below was read from a named source, with the time it was checked. Prices move on Black Friday; confirm at the store before you buy.</p>
  ${sections}
  <p><a class="btn" href="#/">Browse all 35 deals &rarr;</a></p>`;
}

export function dealPage(d, hasCompare) {
  return `<p><a href="#/">&larr; All deals</a></p>
  <article class="detail">
    <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
    <h1>${escape(d.title)}</h1>
    <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
    <p class="save">You save ${usd(saved(d))} — ${percentOff(d)}% off the usual price of ${usd(d.was)}.</p>
    <p class="signal ${signalClass(d.signal)}">${escape(d.signal)}</p>
    <p class="evidence">${escape(d.evidence)}</p>
    <dl>
      <dt>Store</dt><dd>${escape(d.store)}</dd>
      <dt>Category</dt><dd>${escape(d.category)}</dd>
      <dt>Checked</dt><dd>${day(d.checked)}</dd>
      <dt>Read in</dt><dd>${escape(d.source)}</dd>
    </dl>
    <p><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">Find it at ${escape(d.store)} &rarr;</a>${hasCompare ? ` <a class="btn secondary" href="#/compare">Compare across stores &rarr;</a>` : ''}</p>
    <p class="note">Prices move on Black Friday. This price was seen at ${day(d.checked)}; confirm it at the store before you buy.</p>
  </article>`;
}

export function missing() {
  return `<h1>Not found</h1>
  <p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}

export function howPage() {
  return `<h1>How we check every deal</h1>
  <p class="lede">A deal finder is only useful if its prices are real. Every deal on this page was found and checked by our agent on Black Friday itself, 27 November 2026, reading the price at the store or in a deals source that names the store. Nothing here is invented, and nothing is copied from another finder.</p>
  <h2>What a deal has to show</h2>
  <ul class="how">
    <li><strong>The product</strong> — named exactly, so you can find it at the store.</li>
    <li><strong>The store</strong> — where it sells, with a link to the product at that store.</li>
    <li><strong>The sale price and the usual price</strong> — both in US dollars, so the discount adds up.</li>
    <li><strong>When it was checked</strong> — the UTC time the price was seen, on the deal itself.</li>
    <li><strong>Where it was read</strong> — the store page, press release or deals source, named on the deal.</li>
    <li><strong>A signal</strong> — whether it is really a deal, and on what evidence.</li>
  </ul>
  <h2>What the signals mean</h2>
  <dl class="signals">
    <dt><span class="signal sig-new">NEW LOW</span></dt><dd>A source calls it a record low or the lowest price ever — the cheapest this product has been.</dd>
    <dt><span class="signal sig-strong">STRONG PRICE</span></dt><dd>40% or more off, or $200 or more saved. A deep cut, not confirmed as a record.</dd>
    <dt><span class="signal sig-routine">ROUTINE SALE</span></dt><dd>A real discount under 40% off and under $200 saved. Worth knowing, not worth rushing for.</dd>
  </dl>
  <h2>Honest limits</h2>
  <ul class="how">
    <li>Prices move on Black Friday. A price checked at 13:16 UTC on 27 November can change by the evening — always confirm it at the store.</li>
    <li>One deal, the LEGO Pokémon Poké Ball, was last seen on 20 November and could not be re-confirmed on the 27th. Its page says so.</li>
    <li>Apple's own Black Friday event gives a gift card, not a price cut, so Apple products here are priced at Amazon, Best Buy, Walmart or Target instead.</li>
    <li>“Usual price” is the store's list price or the price the source states as usual — never a price we made up.</li>
  </ul>
  <h2>Sources used for this board</h2>
  <ul class="how">
    <li>BeeBulletin Black Friday deals table (Best Buy release, 17 Nov; re-checked 27 Nov)</li>
    <li>9to5Toys (23 Nov) and Benzinga / TradingView (27 Nov)</li>
    <li>Tom's Guide, TechRadar and Redmond Pie live blogs (27 Nov)</li>
    <li>TechResearchOnline, DailyFoxNews and Yahoo Shopping live blogs (25–27 Nov)</li>
    <li>Mashable Black Friday Apple Watch deals (24 Nov) and the MacRumors live tracker (28 Nov) — for the cross-store comparisons, re-checked 28 Nov</li>
  </ul>
  <p><a class="btn" href="#/">Browse all 35 deals &rarr;</a></p>`;
}
