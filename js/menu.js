import { $, $$, esc, money, icon, heatFlames, packArt, boot, reveal, qtyControl, scrollToHash, cart, cartTotals, openDrawer, freeMeter, watchProduct, ptsTag } from './common.js';
import { brandIcon } from './brand-icons.js';

const { products: all, cfg, map } = await boot('menu');
// a product kept in the dashboard library is sold where it is placed, but not listed on the menu
const products = all.filter((p) => p.menu !== false);
$('#menuIcon').outerHTML = brandIcon('chili', 'hero__icon anim-swing');

// the filter buttons come from the dashboard (Products > Menu filters); a filter with nothing in it is not shown
const inFilters = (p) => p.filters || [];
const FILTERS = (cfg.filters || []).filter((f) => products.some((p) => inFilters(p).includes(f.id)));
$('#filters').innerHTML = FILTERS.length
  ? [{ id: 'all', name: 'All' }, ...FILTERS].map((f, i) => `<button class="filter" type="button" data-filter="${esc(f.id)}" aria-pressed="${i === 0}">${esc(f.name)}</button>`).join('')
  : '';
const qtyOf = (id) => cart.get().find((l) => l.id === id)?.qty || 0;
const inBox = (p) => {
  const n = new Map();
  p.contains.forEach((id) => n.set(id, (n.get(id) || 0) + 1));
  return [...n].map(([id, k]) => `${k > 1 ? `${k} × ` : ''}${map.get(id)?.name || id}`);
};

$('#grid').innerHTML = products
  .map(
    (p, i) => `<article class="card" id="${p.id}" data-groups="${esc(inFilters(p).join(' '))}" data-reveal style="--d:${(i % 3) * 0.1}s">
      <div class="card__img">
        <img src="${esc(p.image)}" alt="${esc(p.imageAlt)}" loading="lazy">
        <span class="card__badge">${esc(p.badge)}</span>
        ${packArt(p, map) ? `<div class="card__pack${p.kind === 'bundle' ? ' card__pack--wide' : ''}">${packArt(p, map)}</div>` : ''}
      </div>
      <div class="card__body">
        <div class="card__type">${p.weight ? `${p.weight} g` : esc(p.type)}${p.heat ? ` · ${heatFlames(p.heat)}` : ''}</div>
        <h2>${esc(p.name)}</h2>
        <div class="uses">
          <span class="uses__label">${p.kind === 'bundle' ? `${icon('gift')}In the box` : `${icon('shaker')}Use it on`}</span>
          <div class="chips">${(p.kind === 'bundle' ? inBox(p) : p.uses || []).map((u) => `<span class="chip">${esc(u)}</span>`).join('')}</div>
        </div>
        <div class="card__buy">
          <div class="card__price"><span class="price-big">${money(p.price)}</span>${p.compareAt ? `<s>${money(p.compareAt)}</s>` : ''}${ptsTag(cfg, p.id)}</div>
          <div class="card__ctrl" data-ctrl="${p.id}"></div>
        </div>
      </div>
    </article>`
  )
  .join('');

// each card mirrors the cart: an Add button, then a stepper with its own running total
const renderCtrl = (p) => {
  const box = $(`[data-ctrl="${p.id}"]`);
  const q = qtyOf(p.id);
  const was = box.dataset.q;
  box.dataset.q = q;
  if (!q) {
    box.innerHTML = `<button class="btn btn--red" type="button" data-add="${p.id}">${icon('bag')}Add</button>`;
    return;
  }
  if (was === '0' || !was) box.innerHTML = `${qtyControl(`menu:${p.id}`, q, p.name)}<span class="card__total"></span>`;
  $('.qty span', box).textContent = q;
  const tot = $('.card__total', box);
  tot.textContent = `= ${money(q * p.price)}`;
  if (was && was !== String(q)) { tot.classList.remove('pop'); void tot.offsetWidth; tot.classList.add('pop'); }
};

const bar = $('#selbar');
const renderBar = () => {
  const t = cartTotals(products, cfg);
  const n = t.lines.reduce((s, l) => s + l.qty, 0);
  bar.classList.toggle('is-on', n > 0);
  document.documentElement.classList.toggle('has-selbar', n > 0);
  if (!n) return;
  bar.innerHTML = `<div class="selbar__info">${icon('flame', 'anim-flicker')}<div><b>${n} item${n === 1 ? '' : 's'}</b><small>${t.lines.map((l) => `${l.qty} × ${esc(l.p.name)}`).join(' · ')}</small></div></div>
    <div class="selbar__total"><small>Subtotal</small><b>${money(t.subtotal)}</b></div>
    <button class="btn btn--yellow" type="button" id="selDone">${icon('check')}Done</button>${freeMeter(cfg, t.subtotal, 'selbar')}`;
  document.documentElement.style.setProperty('--selbar-h', `${bar.offsetHeight}px`);
};

const renderAll = () => { products.forEach(renderCtrl); renderBar(); };
renderAll();
document.addEventListener('cart:change', renderAll);

$('#grid').addEventListener('click', (e) => {
  const inc = e.target.closest('[data-inc^="menu:"]'), dec = e.target.closest('[data-dec^="menu:"]');
  if (!inc && !dec) return;
  const id = (inc ? inc.dataset.inc : dec.dataset.dec).slice(5);
  cart.setQty(id, Math.min(20, qtyOf(id) + (inc ? 1 : -1)));
});
bar.addEventListener('click', (e) => { if (e.target.closest('#selDone')) openDrawer(); });

$$('.filter').forEach((f) =>
  f.addEventListener('click', () => {
    $$('.filter').forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
    $$('.card').forEach((c) => c.classList.toggle('is-hidden', f.dataset.filter !== 'all' && !c.dataset.groups.split(' ').includes(f.dataset.filter)));
  })
);

products.forEach((p) => watchProduct(document.getElementById(p.id), p.id));
reveal();
if (location.hash) setTimeout(() => scrollToHash(location.hash), 500);
