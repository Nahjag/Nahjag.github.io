import { $, $$, esc, money, clamp, icon, heatFlames, HEAT_COLORS, jarSvg, jarColors, packArt, WALLETS, boot, reveal, ribbon, onFrame, watchProduct, viewed, ptsTag } from './common.js';
import { brandIcon } from './brand-icons.js';

// Set this to a transparent PNG (for example '/images/trio-box.png') to show your own photo of the Trio box.
// A picture chosen in the dashboard (Home page > The Trio) wins over this.
const TRIO_BOX_IMAGE = '';

/* ---------- content from the dashboard (Home page editor) ----------
   The server puts the saved content in the page (#homeData), so it is in place before the loader lifts. */
const HC = (() => {
  try {
    return JSON.parse(document.getElementById('homeData')?.textContent || 'null');
  } catch {
    return null;
  }
})() || {};
const pick = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), HC);
$$('[data-c]').forEach((el) => {
  const v = pick(el.dataset.c);
  if (typeof v !== 'string') return;
  el.textContent = v;
  // an empty line hides its element (a script label hides with its icon)
  const box = el.closest('.script') || el;
  box.hidden = !v;
});
$$('[data-sec]').forEach((s) => (s.hidden = HC[s.dataset.sec]?.show === false));
// the sections under the hero, in the order chosen in the dashboard
(HC.order || []).forEach((k) => { const s = $(`[data-sec="${k}"]`); if (s) s.parentElement.append(s); });
const T = (part, key, fallback) => (typeof HC[part]?.[key] === 'string' && HC[part][key]) || fallback;
if (HC.hero) {
  // each line of the title in the dashboard is a line here; the highlighted words are underlined where
  // they appear in the title, or get a last line of their own when they are not in it
  const h1 = $('#heroTitle'), line = $('.hl__line', h1)?.outerHTML || '';
  const hl = (HC.hero.highlight || '').trim(), hlTag = (t) => `<span class="hl">${esc(t)}${line}</span>`;
  let found = !hl;
  const rows = String(HC.hero.title || '').split('\n').map((l) => {
    const at = found ? -1 : l.toLowerCase().indexOf(hl.toLowerCase());
    if (at < 0) return esc(l);
    found = true;
    return `${esc(l.slice(0, at))}${hlTag(l.slice(at, at + hl.length))}${esc(l.slice(at + hl.length))}`;
  });
  if (!found) rows.push(hlTag(hl));
  h1.innerHTML = rows.join('<br>');
  h1.dataset.rows = rows.length;
  $('#heroCta').textContent = HC.hero.cta;
  $('#heroCta').href = HC.hero.ctaLink;
  $('#handText').innerHTML = HC.hero.hand.split('\n').map(esc).join('<br>');
  $('.note--hand').hidden = !HC.hero.hand;
  // a cut-out picture (PNG) floats on the page with no frame
  const free = HC.hero.frame === 'none' || (HC.hero.frame !== 'arch' && /\.(png|svg)([?#]|$)/i.test(HC.hero.image || ''));
  $('.hero__frame').classList.toggle('is-free', free);
}
const shown = (id) => !$(`[data-sec="${id}"]`)?.hidden;

const { map, cfg, me } = await boot('home');
const swap = (id, html) => { const el = document.getElementById(id); if (el) el.outerHTML = html; };

/* ---------- icons ---------- */
swap('heroIcon', brandIcon('ember', 'hero__icon anim-flicker'));
swap('arrowA', icon('arrow', 'doodle-arrow doodle-arrow--a draw'));
swap('arrowB', icon('arrow', 'doodle-arrow doodle-arrow--b draw'));
swap('handIcon', brandIcon('ember', 'anim-flicker'));
swap('scriptIcon1', icon('chili', 'anim-swing'));
swap('scriptIcon2', icon('crown', 'anim-wiggle'));
swap('scriptIcon3', icon('sun', 'anim-spin'));
swap('scriptIcon4', icon('sparkle', 'anim-pulse'));
swap('scriptIcon5', icon('shaker', 'anim-shake'));
swap('scriptIcon6', icon('gift', 'anim-wiggle'));
swap('bigIcon', icon('flame', 'ico-big anim-flicker'));

/* ---------- hero ---------- */
// brand icons either side of the title, each with its own little movement
const DOODLE_MOVE = { chili: 'dd-swing', flame: 'dd-flicker', 'dragon-flame': 'dd-flicker', 'heart-flame': 'dd-beat', 'flame-pin': 'dd-bob', ember: 'dd-flicker', shaker: 'dd-shake', 'chili-box': 'dd-rock', 'pepper-box': 'dd-rock', bag: 'dd-bob', money: 'dd-rock' };
[['doodleL', HC.hero?.doodleL ?? 'chili'], ['doodleR', HC.hero?.doodleR ?? 'dragon-flame']].forEach(([id, name]) => {
  const el = document.getElementById(id);
  if (!el) return;
  const svg = name && name !== 'none' ? brandIcon(name) : '';
  if (!svg) { el.remove(); return; }
  el.innerHTML = `<span class="hero__doodle-in ${DOODLE_MOVE[name] || 'dd-rock'}">${svg}</span>`;
});
const flakes = map.get(HC.hero?.noteProduct || 'blaze-flakes');
if (flakes) $('#heroNote').innerHTML = `<strong>${esc(flakes.name)}</strong><small>${esc(flakes.type)} · ${heatFlames(flakes.heat)}</small><div class="price">${money(flakes.price)}${flakes.weight ? ` <span class="pill">${flakes.weight} g</span>` : ''}</div>${ptsTag(cfg, flakes.id)}`;
else $('#heroNote').hidden = true;
const cta2 = map.get(HC.hero?.cta2Product || 'dragon-trio');
if (cta2) {
  $('#heroCta2').dataset.add = cta2.id;
  $('#heroCta2').textContent = `${HC.hero?.cta2 || `Get the ${cta2.name}`} · ${money(cta2.price)}`;
} else $('#heroCta2').hidden = true;

// The title shows the lines typed in the dashboard, no more: the size steps down until no line wraps
// (on a phone it stops at a readable size, and a very long line may then wrap).
const heroTitle = $('#heroTitle'), hero = $('.hero');
const rowsOf = () => new Set([...heroTitle.querySelectorAll(':scope > .w')].map((w) => w.offsetTop)).size;
const fitTitle = () => {
  heroTitle.style.removeProperty('--h1-fs');
  const want = Number(heroTitle.dataset.rows) || 2, min = innerWidth < 700 ? 30 : 24;
  let fs = parseFloat(getComputedStyle(heroTitle).fontSize);
  while (rowsOf() > want && fs > min) {
    fs -= 2;
    heroTitle.style.setProperty('--h1-fs', `${fs}px`);
  }
};
// the line the highlighted words sit on, from its first word to its last
const hlRow = () => {
  const h = $('.hl', heroTitle), w = h?.closest('.w');
  if (!h || !w) return null;
  const same = [...heroTitle.querySelectorAll(':scope > .w')].filter((x) => x.offsetTop === w.offsetTop);
  const a = spot(h), l = Math.min(...same.map((x) => spot(x).x)), r = Math.max(...same.map((x) => { const s = spot(x); return s.x + s.w; }));
  return { x: l, w: r - l, y: a.y, h: a.h };
};
// where an element sits inside the hero, without the reveal movement (offsets ignore transforms)
const spot = (el) => {
  // an SVG (the icon) has no offsets: measure it on screen instead (its little flicker hardly moves it)
  if (!('offsetParent' in el)) {
    const r = el.getBoundingClientRect(), h = hero.getBoundingClientRect();
    return { x: r.left - h.left, y: r.top - h.top, w: r.width, h: r.height };
  }
  let x = 0, y = 0, n = el;
  while (n && n !== hero) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};
// the two brand pictures sit beside the highlighted words, or either side of the icon on a phone
const placeDoodles = () => {
  const wide = innerWidth >= 700;
  const a = (wide && hlRow()) || spot($('.hero__icon', hero) || heroTitle);
  ['doodleL', 'doodleR'].forEach((id, i) => {
    const d = document.getElementById(id);
    if (!d) return;
    // beside the words they are about as tall as the line, so they never reach the line above
    d.style.width = wide ? `${Math.round(clamp(a.h * 1.1, 64, 132))}px` : '';
    const w = d.offsetWidth, gap = wide ? Math.max(24, a.h * 0.45) : 18;
    const x = clamp(i ? a.x + a.w + gap : a.x - gap - w, 8, hero.offsetWidth - w - 8);
    const y = a.y + a.h / 2 - w / 2 + (wide ? w * 0.06 : 0);
    d.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    d.classList.add('is-placed');
  });
};
const layHero = () => { fitTitle(); placeDoodles(); };
layHero();
document.fonts?.ready.then(layHero);
let heroRaf = 0;
addEventListener('resize', () => { cancelAnimationFrame(heroRaf); heroRaf = requestAnimationFrame(layHero); });

const heroImg = $('#heroImg'), heroFrame = $('.hero__frame');
const progress = (el) => {
  const r = el.getBoundingClientRect();
  return { p: clamp((innerHeight - r.top) / (innerHeight + r.height)), on: r.bottom > 0 && r.top < innerHeight };
};
onFrame(() => {
  const h = progress(heroFrame);
  if (!h.on) return;
  // a framed photo drifts and zooms out a little inside its arch (it is taller than the arch, so no gap shows);
  // a cut-out picture just drifts down a little
  if (heroFrame.classList.contains('is-free')) heroImg.style.transform = `translate3d(0,${(h.p * 50).toFixed(1)}px,0)`;
  else heroImg.style.transform = `translate3d(0,${((h.p - 0.5) * 56).toFixed(1)}px,0) scale(${(1.1 - h.p * 0.08).toFixed(4)})`;
});

/* ---------- ribbons ---------- */
ribbon($('#band1'), (HC.ribbon?.length ? HC.ribbon : ['Hot as you can handle', 'Made in Egypt', 'Heat scale 1 to 5', 'No fillers', 'One shake, instant fire']).map((t) => `<span>${esc(t)}</span>${icon('flame', 'anim-flicker')}`), { speed: 55 });

/* ---------- Pick your fire: one slide per product (set in the dashboard) ---------- */
const burst = (fill = 'var(--yellow)') => `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="${fill}" stroke="var(--ink)" stroke-width="2" d="${Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2, r = i % 2 ? 40 : 48;
  return `${i ? 'L' : 'M'}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
}).join(' ')}Z"/></svg>`;
const NO_PHOTO = '/assets/food-placeholder.svg';
// an empty field on a slide shows the product's own name, text, badge or photo
const SLIDES = (HC.products?.slides || [{ product: 'fries-fire' }, { product: 'crispy-dragon' }, { product: 'blaze-flakes' }])
  .map((s) => {
    const p = map.get(s.product);
    if (!p) return null;
    return {
      p,
      name: s.title || p.name,
      text: s.text || [p.tagline, p.description].filter(Boolean).join(' '),
      badge: s.badge || p.badge || '',
      image: s.image || p.image || NO_PHOTO,
      // the photo's shape on the Spotlight slide: automatic = a PNG floats free, a photo goes in a ringed circle
      frame: s.frame || (/\.(png|svg)([?#]|$)/i.test(s.image || p.image || '') ? 'none' : 'ring'),
      alt: s.image ? s.title || p.name : p.imageAlt || p.name,
      jp: s.pack ? { ...p, pack: s.pack } : p,
      jar: jarSvg(s.pack ? { ...p, pack: s.pack } : p),
    };
  })
  .filter(Boolean);
const addLabel = T('products', 'button', 'Add to cart');
const buyRow = (sl) => `<div class="price-col"><div class="price-big">${money(sl.p.price)}${sl.p.compareAt > sl.p.price ? ` <s>${money(sl.p.compareAt)}</s>` : ''}${sl.p.weight ? ` <span class="pill">${sl.p.weight} g</span>` : ''}</div>${ptsTag(cfg, sl.p.id)}</div>
  <button class="btn btn--yellow" type="button" data-add="${sl.p.id}">${icon('bag')}${esc(addLabel)}</button>`;
const typeRow = (sl) => `${esc(sl.p.type)}${sl.p.heat ? ` · ${heatFlames(sl.p.heat)}` : ''}`;
if (!SLIDES.length) $('[data-sec="products"]').hidden = true;

if (HC.products?.layout === 'stack') {
  /* stacked cards: each card pins and the next one slides over it */
  const stack = $('#stack');
  stack.className = 'stack';
  stack.innerHTML = SLIDES.map((sl, n) => `<article class="pcard" style="--n:${n}" aria-labelledby="pc-${n}">
      <div class="pcard__clip">
        <img class="pcard__img" src="${esc(sl.image)}" alt="${esc(sl.alt)}" loading="lazy">
        <div class="pcard__shade"></div>
        <div class="pcard__pack"><div class="pcard__float">${sl.jar}</div></div>
      </div>
      ${sl.badge ? `<div class="burst">${burst()}<span>${esc(sl.badge)}</span></div>` : ''}
      <div class="pcard__body">
        <div class="pcard__type">${typeRow(sl)}</div>
        <h3 id="pc-${n}">${esc(sl.name)}</h3>
        <p>${esc(sl.text)}</p>
        <div class="pcard__buy">${buyRow(sl)}</div>
      </div>
    </article>`).join('');
  const cards = $$('.pcard');
  cards.forEach((c, n) => watchProduct(c, SLIDES[n].p.id));
  let tops = [];
  const measure = () => (tops = cards.map((c) => parseFloat(getComputedStyle(c).top) || 0));
  measure();
  addEventListener('resize', measure);
  onFrame(() => {
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      // jar drifts against the scroll for a bit of depth
      const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
      $('.pcard__pack', card).style.transform = `translate3d(0,${((0.5 - p) * 70).toFixed(1)}px,0) rotate(${((p - 0.5) * 10).toFixed(2)}deg)`;
      const next = cards[i + 1];
      if (!next) return;
      const h = card.offsetHeight;
      const k = clamp((tops[i] + h - next.getBoundingClientRect().top) / h);
      card.style.transform = `scale(${(1 - k * 0.07).toFixed(4)})`;
      $('.pcard__shade', card).style.opacity = (k * 0.45).toFixed(3);
    });
  });
} else if (SLIDES.length) {
  /* spotlight: one blend at a time on its own colour. Pick its jar below, swipe, or use the arrows:
     the next blend opens out of the jar you picked as a growing circle of its colour, its jar drops in
     and its words rise. It turns by itself while it is on screen, until you pick one. */
  const N = SLIDES.length, box = $('#stack');
  const pad = (n) => String(n).padStart(2, '0');
  const tone = (sl) => { const c = jarColors(sl.p); return `--bg:${c.label};--fg:${c.text}`; };
  box.className = 'pf';
  box.innerHTML = `
    <div class="pf__stage" id="pfStage">${SLIDES.map((sl, i) => `<article class="pf__slide${i ? '' : ' is-on'}" id="pf-${i}" role="tabpanel" aria-labelledby="pft-${i}" style="${tone(sl)}">
        <div class="pf__rays" aria-hidden="true"></div>
        <div class="pf__word" aria-hidden="true"><span>${esc(sl.name)}</span><span>${esc(sl.name)}</span></div>
        <div class="pf__info">
          <div class="pf__count"><b>${pad(i + 1)}</b><span>/ ${pad(N)}</span></div>
          <div class="pcard__type">${typeRow(sl)}</div>
          <h3>${esc(sl.name)}</h3>
          <p>${esc(sl.text)}</p>
          <div class="pcard__buy">${buyRow(sl)}</div>
        </div>
        <div class="pf__media pf__media--${sl.frame}">
          <div class="pf__photo"><img src="${esc(sl.image)}" alt="${esc(sl.alt)}" loading="${i ? 'lazy' : 'eager'}"></div>
          <div class="pf__jar">${sl.jar}</div>
          ${sl.badge ? `<div class="burst">${burst()}<span>${esc(sl.badge)}</span></div>` : ''}
        </div>
      </article>`).join('')}</div>
    <div class="pf__nav"${N < 2 ? ' hidden' : ''}>
      <button class="pf__arrow" type="button" data-step="-1" aria-label="Previous blend">${icon('prev')}</button>
      <div class="pf__picks" role="tablist" aria-label="${esc(T('products', 'title', 'Pick your fire'))}">${SLIDES.map((sl, i) => `<button class="pf__pick" type="button" role="tab" id="pft-${i}" aria-controls="pf-${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}" style="${tone(sl)}">
          <span class="pf__mini" aria-hidden="true">${jarSvg(sl.jp)}</span>
          <span class="pf__pname">${esc(sl.name)}</span>
          <i class="pf__time" aria-hidden="true"></i>
        </button>`).join('')}</div>
      <button class="pf__arrow" type="button" data-step="1" aria-label="Next blend">${icon('next')}</button>
    </div>`;
  const stage = $('#pfStage', box), slides = $$('.pf__slide', box), picks = $$('.pf__pick', box), row = $('.pf__picks', box);
  let cur = 0, timer = 0, auto = N > 1, seen = false, hover = false;
  const AUTO_MS = 6000;
  box.style.setProperty('--auto', `${AUTO_MS}ms`);
  const mark = () => {
    slides.forEach((s, k) => { s.inert = k !== cur; s.setAttribute('aria-hidden', String(k !== cur)); });
    picks.forEach((t, k) => { t.setAttribute('aria-selected', String(k === cur)); t.tabIndex = k === cur ? 0 : -1; });
    // keep the chosen jar in view when the row of jars scrolls (phones)
    const t = picks[cur];
    if (row.scrollWidth > row.clientWidth + 2) row.scrollTo({ left: t.offsetLeft - (row.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
  };
  // turning by itself: only while the section is on screen and the mouse is not on it, and never again once you pick one
  const tick = () => {
    clearTimeout(timer);
    box.classList.remove('is-timing');
    if (!auto || !seen || hover) return;
    void box.offsetWidth; // start the little timer under the jar from empty again
    box.classList.add('is-timing');
    timer = setTimeout(() => go(cur + 1, 1), AUTO_MS);
  };
  // the circle grows from a point on the stage: the jar that was picked, or the side the next one comes from
  function go(i, from) {
    i = (i + N) % N;
    if (i === cur) return;
    const old = slides[cur], nu = slides[i], r = stage.getBoundingClientRect();
    let x = r.width / 2, y = r.height;
    if (from instanceof Element) { const f = from.getBoundingClientRect(); x = f.left + f.width / 2 - r.left; y = f.top + f.height / 2 - r.top; }
    else if (from === 1) { x = r.width; y = r.height / 2; }
    else if (from === -1) { x = 0; y = r.height / 2; }
    nu.style.setProperty('--ox', `${Math.round(x)}px`);
    nu.style.setProperty('--oy', `${Math.round(y)}px`);
    slides.forEach((s) => s.classList.remove('is-prev'));
    old.classList.remove('is-on');
    old.classList.add('is-prev');
    nu.classList.add('is-on');
    clearTimeout(old._t);
    old._t = setTimeout(() => old.classList.remove('is-prev'), 1100);
    cur = i;
    mark();
    tick();
    if (seen) viewed(SLIDES[cur].p.id);
  }
  const byHand = () => { auto = false; tick(); };
  picks.forEach((t, i) => t.addEventListener('click', () => { byHand(); go(i, t); }));
  $$('.pf__arrow', box).forEach((b) => b.addEventListener('click', () => { byHand(); const d = Number(b.dataset.step); go(cur + d, d); }));
  row.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    byHand();
    const k = (cur + d + N) % N;
    go(k, picks[k]);
    picks[k].focus();
  });
  // swipe the big card sideways
  let sw = null;
  stage.addEventListener('pointerdown', (e) => { if (e.button === 0 && !e.target.closest('a, button')) sw = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener('pointerup', (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    sw = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { byHand(); go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
  });
  stage.addEventListener('pointercancel', () => (sw = null));
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; tick(); } });
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hover = false; tick(); } });
  box.addEventListener('focusin', () => { hover = true; tick(); });
  box.addEventListener('focusout', () => { hover = false; tick(); });
  // the first blend makes its entrance when the section comes into view
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) { box.classList.add('is-live'); setTimeout(() => seen && viewed(SLIDES[cur].p.id), 1000); }
    tick();
  }, { threshold: 0.35 }).observe(stage);
  mark();
}

/* ---------- heat dial: every level is a flame filled as far as its heat ---------- */
const LEVELS = (HC.heat?.levels || [
  { label: 'Mild', sub: 'easy does it', pick: 'fries-fire', note: 'Start with Fries Fire. Gentle heat, big flavor.' },
  { label: 'Warm', sub: 'a little kick', pick: 'fries-fire', note: 'Fries Fire is your everyday shaker.' },
  { label: 'Hot', sub: 'now we talk', pick: 'crispy-dragon', note: 'Crispy Dragon. Crunch outside, fire inside.' },
  { label: 'Fire', sub: 'brave one', pick: 'blaze-flakes', note: 'Blaze Flakes. Shake it on pizza and foul.' },
  { label: 'Dragon', sub: 'white hot', pick: 'blaze-flakes', note: 'Two shakes of Blaze Flakes. Keep water close.' },
]).map((L, i) => ({ ...L, n: i + 1, light: i >= 2 }));
const anyProduct = () => [...map.values()].find((p) => !p.contains && p.menu !== false) || [...map.values()][0];
const FLAME = 'M12 22c-4.4 0-7.5-3-7.5-7.1 0-3.2 1.9-5.4 3.7-7.4.4 2 1.4 3.2 2.6 3.8-.6-3.9 1.1-7.6 4.4-10.3.1 3.9 2.3 5.6 3.8 8.1.9 1.6 1.4 3.3 1.4 5.5C20.4 19 16.7 22 12 22z';
const C = 450, R = 430, r0 = 120;
const pt = (deg, rad) => { const a = (deg * Math.PI) / 180; return [(C + Math.cos(a) * rad).toFixed(1), (C + Math.sin(a) * rad).toFixed(1)]; };
const seg = (i) => {
  const a0 = 180 + i * 36, a1 = a0 + 36, mid = a0 + 18;
  const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [x2, y2] = pt(a1, r0), [x3, y3] = pt(a0, r0);
  const [tx, ty] = pt(mid, 290).map(Number);
  const L = LEVELS[i], s = 3.1; // flame is 24 units, drawn ~74px
  return `<g class="dial__seg${L.light ? ' is-light' : ''}" data-level="${i}" role="radio" tabindex="${i === 2 ? 0 : -1}" aria-checked="false" aria-label="Level ${L.n}, ${L.label}">
    <path class="dial__wedge" d="M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z" fill="${HEAT_COLORS[i]}"/>
    <g class="dial__mark"><g transform="translate(${(tx - 12 * s).toFixed(1)} ${(ty - 15 * s - 12).toFixed(1)}) scale(${s})">
      <g class="dial__flame" style="--k:${i};--empty:${100 - L.n * 20}%">
        <path class="fl-empty" d="${FLAME}"/>
        <path class="fl-fill" d="${FLAME}"/>
        <path class="fl-line" d="${FLAME}"/>
        <text x="12" y="19.2" text-anchor="middle">${L.n}</text>
      </g>
    </g>
    <text class="sub" x="${tx}" y="${ty + 52}" text-anchor="middle">${L.label}</text></g>
  </g>`;
};
$('#dial').innerHTML = `
  <svg class="dial__svg" viewBox="0 0 900 470" role="radiogroup" aria-label="Heat level">
    ${LEVELS.map((_, i) => seg(i)).join('')}
    <g class="dial__needle" id="needle"><path d="M${C} ${C - 16}L${C + 225} ${C}L${C} ${C + 16}Z" fill="var(--yellow)" stroke="var(--ink)" stroke-width="4"/></g>
    <circle class="dial__hub" cx="${C}" cy="${C}" r="56"/>
    <g transform="translate(${C - 12.4 * 2.7} ${C - 12.4 * 2.7}) scale(2.7)"><g class="dial__hubflame"><path class="hf-out" d="${FLAME}"/><path class="hf-in" d="M12.3 20.2c-2 0-3.5-1.4-3.5-3.3 0-1.8 1.2-2.9 2.3-4 .3 1.1.9 1.8 1.7 2-.2-1.8.6-3.4 1.7-4.5.3 2.3 1.7 3.4 1.7 5.8 0 2.2-1.7 4-3.9 4z"/></g></g>
  </svg>
  <div class="dial__pick" id="dialPick" aria-live="polite"></div>`;
const segs = $$('.dial__seg');
const setLevel = (i, focus = false) => {
  const L = LEVELS[i], p = map.get(L.pick) || anyProduct();
  segs.forEach((s, k) => {
    s.classList.toggle('is-on', k === i);
    s.setAttribute('aria-checked', String(k === i));
    s.tabIndex = k === i ? 0 : -1;
  });
  if (focus) segs[i].focus();
  if (dialByHand || focus) viewed(p.id);
  $('#needle').style.transform = `rotate(${198 + i * 36}deg)`;
  const box = $('#dialPick');
  box.style.setProperty('--heat', HEAT_COLORS[i]);
  box.classList.remove('swap');
  void box.offsetWidth;
  box.classList.add('swap');
  box.innerHTML = `<div class="dial__art">${jarSvg(p)}</div>
    <div><small>Level ${L.n} · ${esc(L.sub)}</small><h3>${esc(p.name)}</h3><p>${esc(L.note)}</p>
    <button class="btn btn--red btn--sm" type="button" data-add="${p.id}">Add ${esc(p.name)} · ${money(p.price)}</button>${ptsTag(cfg, p.id, 'ptsprice--under')}</div>`;
};
let dialByHand = false;
segs.forEach((s, i) => s.addEventListener('click', () => { dialByHand = true; setLevel(i); }));
$('.dial__svg').addEventListener('keydown', (e) => {
  const cur = segs.findIndex((s) => s.classList.contains('is-on'));
  if (['ArrowRight', 'ArrowUp'].includes(e.key)) { e.preventDefault(); setLevel(Math.min(4, cur + 1), true); }
  if (['ArrowLeft', 'ArrowDown'].includes(e.key)) { e.preventDefault(); setLevel(Math.max(0, cur - 1), true); }
  if ([' ', 'Enter'].includes(e.key) && e.target.closest('.dial__seg')) { e.preventDefault(); dialByHand = true; setLevel(+e.target.closest('.dial__seg').dataset.level); }
});
setLevel(2); // fill the pick card right away, then sweep the needle and fill the flames when the dial is seen
$('#needle').style.transform = 'rotate(180deg)';
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  $('#dial').classList.add('is-lit');
  setTimeout(() => setLevel(2), 300);
  o.disconnect();
}, { threshold: 0.35 }).observe($('#dial'));

/* ---------- spice o'clock (12-hour) ---------- */
const SLOT_ICONS = ['sunrise', 'plate', 'popcorn', 'moon'];
const CLOCK_WITH = T('clock', 'with', 'With'), CLOCK_ADD = T('clock', 'add', 'Add');
const SLOTS = (HC.clock?.slots || [
  { time: '08:30', ap: 'AM', title: 'Breakfast', text: 'Foul, eggs and hot taameya. A shake of flakes wakes the whole table up.', product: 'blaze-flakes' },
  { time: '02:00', ap: 'PM', title: 'Lunch', text: 'Pané, rice and a big salad. The coating is where the magic happens.', product: 'crispy-dragon' },
  { time: '06:30', ap: 'PM', title: 'Snack time', text: 'Fries and popcorn in front of the match. Shake while they are hot.', product: 'fries-fire' },
  { time: '11:45', ap: 'PM', title: 'Late night', text: 'Pizza with the squad before midnight. Bring the flakes, skip the sachets.', product: 'blaze-flakes' },
]).map((s, i) => ({ t: s.time, ap: s.ap, h: s.title, d: s.text, id: s.product, ic: s.icon || SLOT_ICONS[i % 4] }));
const short = (s) => `${s.t.replace(/^0/, '')} ${s.ap}`;
const digit = () => `<span class="digit"><span class="digit__reel">${'0123456789'.split('').map((d) => `<span>${d}</span>`).join('')}</span></span>`;
$('#clock').innerHTML = `
  <div class="clock__top">
    ${icon('sun', 'clock__icon anim-spin')}
    <div class="clock__title" aria-live="polite"><h3 id="slotTitle"></h3><p id="slotText"></p><span class="clock__with" id="slotWith"></span></div>
    <div class="clock__jar" id="clockJar" aria-hidden="true"></div>
    <div class="clock__digits" aria-hidden="true">${digit()}${digit()}<span class="clock__colon"><i></i><i></i></span>${digit()}${digit()}<span class="clock__ap"><span class="clock__ap-reel"><span>AM</span><span>PM</span></span></span></div>
  </div>
  <div class="clock__tabs" role="tablist" aria-label="Times of day">${SLOTS.map((s, i) => `<button class="clock__tab" type="button" role="tab" data-slot="${i}" aria-selected="false"><small>${short(s)}</small><strong>${esc(s.h)}</strong>${icon(s.ic)}<span class="bar"></span></button>`).join('')}</div>`;
const reels = $$('.digit__reel', $('#clock'));
const apReel = $('.clock__ap-reel');
const tabs = $$('.clock__tab');
let slot = 0, timer;
const SLOT_MS = 5000;
const setSlot = (i) => {
  slot = i;
  const s = SLOTS[i], p = map.get(s.id) || anyProduct();
  s.t.replace(':', '').split('').forEach((d, k) => (reels[k].style.transform = `translateY(-${d}em)`));
  apReel.style.transform = s.ap === 'PM' ? 'translateY(-1em)' : 'none';
  tabs.forEach((t, k) => {
    t.classList.toggle('is-on', k === i);
    t.setAttribute('aria-selected', String(k === i));
    t.style.setProperty('--t', `${SLOT_MS}ms`);
  });
  // the jar on the right turns to this time's blend
  $('#clockJar').innerHTML = `<div class="clock__jar-in">${jarSvg(p)}</div>`;
  $('#slotTitle').textContent = `${s.h} · ${short(s)}`;
  $('#slotText').textContent = s.d;
  $('#slotWith').innerHTML = `${esc(CLOCK_WITH)} ${esc(p.name)} <button class="btn btn--yellow btn--sm" type="button" data-add="${p.id}">${esc(CLOCK_ADD)} · ${money(p.price)}</button>`;
  if (!$('#slotPts')) $('#slotWith').insertAdjacentHTML('afterend', '<div id="slotPts"></div>');
  $('#slotPts').innerHTML = ptsTag(cfg, p.id, 'ptsprice--under');
};
const run = () => { clearInterval(timer); timer = setInterval(() => setSlot((slot + 1) % SLOTS.length), SLOT_MS); };
tabs.forEach((t, i) => t.addEventListener('click', () => { setSlot(i); run(); }));
setSlot(0);
if (shown('clock')) new IntersectionObserver(([e]) => (e.isIntersecting ? run() : clearInterval(timer)), { threshold: 0.3 }).observe($('#clock'));

/* ---------- trio: the box with three jars, a spinning sun behind it ---------- */
const trio = map.get(HC.trio?.product || 'dragon-trio');
const parts = (trio?.contains || []).map((id) => map.get(id));
const trioOk = trio && parts.length && parts.every(Boolean);
if (!trioOk) $('[data-sec="trio"]').hidden = true;
if (trioOk) {
$('#trioAdd').textContent = `${HC.trio?.button || 'Add the Trio'} · ${money(trio.price)}`;
$('.trio__ctas').insertAdjacentHTML('beforeend', ptsTag(cfg, trio.id, 'ptsprice--row'));
const nest = (svg, x, y, w, h) => svg.replace('<svg class="jar ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" class="jar `);
const trioBox = () => `<svg class="box" viewBox="0 0 440 420" role="img" aria-label="The Dragon Trio box with three jars inside">
  <path d="M46 176 62 112h316l16 64z" fill="#2e2b29" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
  <rect x="40" y="170" width="360" height="40" fill="#141312"/>
  <g class="tj" style="--j:0">${nest(jarSvg(parts[0]), 52, 40, 124, 186)}</g>
  <g class="tj" style="--j:2">${nest(jarSvg(parts[2]), 264, 40, 124, 186)}</g>
  <g class="tj" style="--j:1">${nest(jarSvg(parts[1]), 152, 12, 136, 204)}</g>
  <rect x="24" y="186" width="392" height="20" rx="6" fill="#3a3633" stroke="#000" stroke-width="3"/>
  <path d="M32 204h376l-14 200H46z" fill="#21201e" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
  <path d="M40 216h360" stroke="#f79f1a" stroke-width="6"/>
  <image href="/assets/logo-on-dark.svg" x="112" y="238" width="216" height="83"/>
  <text x="220" y="362" text-anchor="middle" font-family="Gochi Hand, cursive" font-size="30" fill="#f79f1a">The Dragon Trio</text>
  <path d="M60 386h320" stroke="#f79f1a" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
</svg>`;
const trioImg = HC.trio?.image || TRIO_BOX_IMAGE;
$('#trioBox').innerHTML = trioImg ? `<img src="${esc(trioImg)}" alt="The Dragon Trio box" loading="lazy">` : trioBox();
$('#trioSun').innerHTML = `${burst()}${icon('ember', 'trio__ember')}${icon('sparkle', 'trio__spark trio__spark--a anim-pulse')}${icon('chili', 'trio__spark trio__spark--b anim-swing')}${icon('flame', 'trio__spark trio__spark--c anim-flicker')}`;
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { $('#trioArt').classList.add('is-in'); o.disconnect(); } }, { threshold: 0.3 }).observe($('#trioArt'));

/* ---------- trio receipt: printed out of the machine, typed line by line ---------- */
const rows = [
  ...parts.map((p) => [`${p.name} · ${p.weight} g`, money(p.price), '']),
  ...(trio.compareAt > trio.price ? [[T('trio', 'receiptSave', 'Trio saving'), `−${money(trio.compareAt - trio.price)}`, 'receipt__row--save']] : []),
  [T('trio', 'receiptTotal', 'Total'), money(trio.price), 'receipt__row--total'],
];
$('#receipt').innerHTML = `
  <p class="sr-only">Dragon Trio receipt: ${parts.map((p) => `${esc(p.name)} ${money(p.price)}`).join(', ')}. You save ${money(trio.compareAt - trio.price)}. Total ${money(trio.price)}.</p>
  <div aria-hidden="true">
    <div class="receipt__head"><img src="/assets/logo.svg" alt="" width="120" height="46">${icon('bolt', 'anim-wiggle')}</div>
    <p class="receipt__sub" data-type="${esc(T('trio', 'receiptSub', 'Order of the dragon'))}"></p>
    ${rows.map(([a, b, cls]) => `<div class="receipt__row ${cls}"><span data-type="${esc(a)}"></span><b data-type="${esc(b)}"></b></div>`).join('')}
    <div class="receipt__bar"></div>
    <div class="receipt__thanks">${icon('heart', 'anim-pulse')}<span data-type="${esc(T('trio', 'receiptThanks', 'Thank you, spice lover!'))}"></span></div>
  </div>`;
const typeAll = async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const el of $$('[data-type]', $('#receipt'))) {
    const txt = el.dataset.type;
    el.classList.add('is-typing');
    for (let i = 1; i <= txt.length; i++) {
      el.textContent = txt.slice(0, i);
      await wait(txt.length > 14 ? 22 : 34);
    }
    el.classList.remove('is-typing');
    await wait(70);
  }
  $('#printer').classList.add('is-done');
};
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  $('#printer').classList.add('is-printing');
  setTimeout(typeAll, 450);
}, { threshold: 0.35 }).observe($('#printer'));
}

/* ---------- offers ---------- */
// the deals chosen in the dashboard, or every product with an old price
const DEALS = (HC.offers?.items?.length
  ? HC.offers.items.map((d) => ({ ...d, p: map.get(d.product) }))
  : [...map.values()].filter((p) => p.compareAt > p.price && p.menu !== false).map((p) => ({ p })))
  .filter((d) => d.p);
if (!DEALS.length) $('[data-sec="offers"]').hidden = true;
$('#offerGrid').innerHTML = DEALS
  .map((d, i) => {
    const p = d.p, save = p.compareAt > p.price ? p.compareAt - p.price : 0;
    return `<article class="offer offer--${i % 3}" data-reveal style="--d:${(i % 3) * 0.12}s" aria-labelledby="of-${i}">
      <div class="offer__art${d.image ? ' offer__art--photo' : ''}">
        ${d.image ? `<img src="${esc(d.image)}" alt="${esc(d.title || p.name)}" loading="lazy">` : packArt(p, map)}
      </div>
      ${save ? `<div class="offer__save">${burst('#fff')}<span>Save<b>${save}</b>EGP</span></div>` : ''}
      <div class="offer__body">
        <span class="offer__tag">${icon('gift')}${esc(d.label || p.offer || T('offers', 'tag', 'Deal'))}</span>
        <h3 id="of-${i}">${esc(d.title || p.name)}</h3>
        <p>${esc(d.text || [p.type, p.tagline].filter(Boolean).join('. '))}</p>
        <div class="offer__price"><b>${money(p.price)}</b>${save ? `<s>${money(p.compareAt)}</s>` : ''}${ptsTag(cfg, p.id)}</div>
        <button class="btn btn--red btn--block" type="button" data-add="${p.id}">${icon('bag')}${esc(T('offers', 'button', 'Add the deal'))}</button>
      </div>
    </article>`;
  })
  .join('');
$$('#offerGrid .offer').forEach((el, i) => watchProduct(el, DEALS[i].p.id));
if (cfg.freeShippingOver > 0) {
  const ship = $('#offerShip');
  ship.hidden = false;
  const text = esc(T('offers', 'shipText', 'on orders over {amount}, anywhere in Egypt.')).split('{amount}').join(money(cfg.freeShippingOver));
  ship.innerHTML = `${icon('truck', 'anim-bob')}<p><b>${esc(T('offers', 'shipTitle', 'Free delivery'))}</b> ${text}</p>`;
}

/* ---------- pay tiles ---------- */
// each box keeps its icon and its automatic chips when the boxes are put in another order
const TILE_KIND = {
  wallet: ['phone', 'anim-wiggle', 'E-wallets', 'Send to our wallet number and type the number you paid from.', WALLETS],
  instapay: ['bank', 'anim-bob', 'InstaPay', 'Send from any bank app. The exact amount is shown at checkout.', ['Bank accounts', 'Debit cards']],
  cash: ['cash', 'anim-wiggle', 'Cash on delivery', 'Pay the courier in cash when your order arrives. No transfer needed.', ['Pay at your door']],
  delivery: ['truck', 'anim-bob', 'All of Egypt', 'We deliver to all 27 governorates. We confirm your order, then call you to set a delivery time.', [`Cairo & Giza ${money(cfg.shippingFee)}`, `Other governorates ${money(cfg.shippingFeeOther)}`]],
};
const TILES = HC.pay?.tiles?.length ? HC.pay.tiles : Object.keys(TILE_KIND).map((kind) => ({ kind }));
$('#tiles').innerHTML = TILES.map((t, i) => {
  const [ic, a, h, p, auto] = TILE_KIND[t.kind] || Object.values(TILE_KIND)[i % 4];
  const chips = t.chips ? t.chips.split(',').map((c) => c.trim()).filter(Boolean) : auto;
  return `<div class="tile" data-reveal style="--d:${i * 0.12}s"><span class="tile__icon">${icon(ic, a)}</span><h3>${esc(t.title || h)}</h3><p>${esc(t.text || p)}</p><div class="chips">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div></div>`;
}).join('');

/* ---------- reviews ---------- */
swap('scriptIcon7', icon('heart', 'anim-pulse'));
swap('rateIcon', icon('heart'));
// a deck of review cards: the next one peeks out behind, drag or swipe the top one away,
// use the dots or arrows, or let it turn by itself
const SLIDE_MS = 6500;
function slider(track, n) {
  const nav = $('#reviewNav'), dots = $('#revDots'), box = $('#reviewSlider');
  nav.hidden = false;
  box.style.setProperty('--slide-ms', `${SLIDE_MS}ms`);
  $('#revPrev').innerHTML = icon('prev');
  $('#revNext').innerHTML = icon('next');
  dots.insertAdjacentHTML('afterend', `<span class="slider__count" id="revCount" aria-hidden="true"><b>01</b> <span>/ ${String(n).padStart(2, '0')}</span></span>`);
  dots.innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" aria-label="Show review ${i + 1}"></button>`).join('');
  const slides = [...track.children], dotEls = [...dots.children];
  let cur = 0, timer = 0, paused = false, onScreen = false;
  const set = (i, dir = -1) => {
    const prev = cur;
    cur = i;
    slides.forEach((s, k) => {
      s.classList.toggle('is-on', k === i);
      s.classList.toggle('is-next', n > 1 && k === (i + 1) % n && k !== prev);
      s.classList.toggle('is-out', k === prev && k !== i);
      s.style.setProperty('--dir', dir);
      s.setAttribute('aria-hidden', String(k !== i));
      s.inert = k !== i;
    });
    slides[i].style.removeProperty('--x');
    slides[i].style.removeProperty('--r');
    // the card that was tossed aside goes back to the bottom of the deck once it has flown out
    const out = slides[prev];
    if (prev !== i) setTimeout(() => out.classList.remove('is-out'), 800);
    dotEls.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    // the number beside the dots rolls to the new one
    const num = $('#revCount b');
    if (num) {
      num.textContent = String(i + 1).padStart(2, '0');
      num.classList.remove('roll');
      void num.offsetWidth;
      num.classList.add('roll');
    }
  };
  const restart = () => {
    clearTimeout(timer);
    box.classList.remove('is-playing');
    if (paused || !onScreen) return;
    void box.offsetWidth; // start the dot filling from empty again
    box.classList.add('is-playing');
    timer = setTimeout(() => goTo(cur + 1), SLIDE_MS);
  };
  const goTo = (i, dir) => {
    const k = (i + n) % n;
    if (k !== cur) set(k, dir ?? (i > cur ? -1 : 1));
    restart();
  };
  dots.addEventListener('click', (e) => { const i = dotEls.indexOf(e.target.closest('button')); if (i >= 0) goTo(i); });
  $('#revPrev').addEventListener('click', () => goTo(cur - 1, 1));
  $('#revNext').addEventListener('click', () => goTo(cur + 1, -1));
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') goTo(cur + 1, -1); if (e.key === 'ArrowLeft') goTo(cur - 1, 1); });
  // drag the top card: past a third of a card (or a quick flick) it goes, otherwise it springs back
  let drag = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('a, button')) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, on: false };
  });
  track.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(e.clientY - drag.y) > Math.abs(drag.dx) && Math.abs(e.clientY - drag.y) > 8) { drag = null; return; }
      if (Math.abs(drag.dx) < 6) return;
      drag.on = true;
      track.setPointerCapture(e.pointerId);
      track.classList.add('is-drag');
      clearTimeout(timer);
      box.classList.remove('is-playing');
    }
    slides[cur].style.setProperty('--x', `${drag.dx}px`);
    slides[cur].style.setProperty('--r', `${(drag.dx / track.offsetWidth) * 8}deg`);
  });
  const drop = () => {
    if (!drag) return;
    const { dx, t, on } = drag;
    drag = null;
    if (!on) return;
    track.classList.remove('is-drag');
    const fast = Math.abs(dx) / (performance.now() - t) > 0.6;
    if (Math.abs(dx) > track.offsetWidth / 3 || (fast && Math.abs(dx) > 30)) goTo(cur + (dx < 0 ? 1 : -1), dx < 0 ? -1 : 1);
    else { slides[cur].style.removeProperty('--x'); slides[cur].style.removeProperty('--r'); restart(); }
  };
  track.addEventListener('pointerup', drop);
  track.addEventListener('pointercancel', drop);
  const pause = (v) => () => { paused = v; restart(); };
  box.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pause(true)());
  box.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && pause(false)());
  box.addEventListener('focusin', pause(true));
  box.addEventListener('focusout', pause(false));
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; restart(); }, { threshold: 0.4 }).observe(box);
  set(0);
}

const flames = (n) => `<span class="review__rating" role="img" aria-label="Rated ${n} out of 5">${[1, 2, 3, 4, 5].map((k) => icon('flame', k <= n ? 'is-on' : '')).join('')}</span>`;
async function loadReviews() {
  const list = await fetch('/api/reviews').then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const grid = $('#reviewGrid');
  if (!list.length) {
    grid.innerHTML = `<div class="reviews__empty">${icon('flame', 'anim-flicker')}<p>${esc(T('reviews', 'empty', 'No reviews yet. Got your order? Be the first to rate it.'))}</p></div>`;
    return;
  }
  const shown = list.slice(0, 8);
  grid.innerHTML = shown
    .map(
      (v, i) => `<article class="review" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${shown.length}">
        <div class="review__top">${flames(v.rating)}${v.sample ? '<span class="review__tag">Sample</span>' : v.verified ? `<span class="review__tag review__tag--ok">${icon('check')}${esc(T('reviews', 'tag', 'Verified order'))}</span>` : ''}</div>
        <span class="review__mark" aria-hidden="true">“</span>
        <blockquote>${`“${v.text}”`.split(/\s+/).filter(Boolean).map((w, k) => `<span class="rw" style="--w:${k}">${esc(w)}</span>`).join(' ')}</blockquote>
        <div class="review__by"><span class="review__avatar">${esc((v.name || '?')[0])}</span><div><b>${esc(v.name)}</b><small>${esc(v.city)}${v.product ? ` · ${esc(v.product)}` : ''}</small></div></div>
      </article>`
    )
    .join('');
  if (shown.length > 1) slider(grid, shown.length);
  const real = list.filter((v) => !v.sample);
  if (real.length >= 3) {
    const avg = real.reduce((s, v) => s + v.rating, 0) / real.length;
    const score = $('#reviewScore');
    score.innerHTML = `<b>${avg.toFixed(1)}</b>${flames(Math.round(avg))}<span>${esc(T('reviews', 'score', 'from {n} reviews').split('{n}').join(real.length))}</span>`;
    score.hidden = false;
  }
  reveal();
}
loadReviews();

const rateForm = $('#rateForm'), rateOpen = $('#rateOpen');
if (me && !me.staff) {
  $('label[for=rvPhone]').textContent = 'Mobile number (not needed for orders on your account)';
  $('#rvPhone').required = false;
}
$('#rvPick').innerHTML = [1, 2, 3, 4, 5].map((k) => `<label><input type="radio" name="rating" value="${k}"><span>${icon('flame')}</span><span class="sr-only">${k} out of 5</span></label>`).join('');
const openRate = (focus = true) => {
  rateForm.hidden = false;
  rateOpen.setAttribute('aria-expanded', 'true');
  rateOpen.hidden = true;
  if (focus) $('#rvOrder').focus({ preventScroll: true });
};
rateOpen.addEventListener('click', () => openRate());
rateForm.addEventListener('change', (e) => {
  if (e.target.name !== 'rating') return;
  $$('#rvPick label').forEach((l, i) => l.classList.toggle('is-on', i < Number(e.target.value)));
});
const preset = new URLSearchParams(location.search).get('review');
if (preset) {
  $('#rvOrder').value = preset;
  openRate(false);
}
const rvField = { orderId: '#rvOrder', phone: '#rvPhone', rating: '#rvRating', text: '#rvText' };
const rvErr = (k, msg) => {
  const f = $(rvField[k])?.closest('.field');
  if (!f) return;
  f.classList.toggle('has-err', Boolean(msg));
  $('.err', f).textContent = msg || '';
};
rateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    orderId: rateForm.orderId.value.trim(),
    phone: rateForm.phone.value.replace(/\s|-/g, ''),
    rating: Number(rateForm.rating.value),
    text: rateForm.text.value.trim(),
  };
  const errs = {};
  if (!/^DB-\d{6}-\d{4}$/i.test(body.orderId)) errs.orderId = 'Looks like DB-261205-1234';
  const signedIn = me && !me.staff;
  if (!(signedIn && !body.phone) && !/^01[0125]\d{8}$/.test(body.phone)) errs.phone = 'The 11-digit mobile you ordered with';
  if (!body.rating) errs.rating = 'Pick 1 to 5 flames';
  if (body.text.length < 10) errs.text = 'Tell us a little more (at least 10 characters)';
  Object.keys(rvField).forEach((k) => rvErr(k, errs[k]));
  const box = $('#rvErr');
  box.hidden = true;
  if (Object.keys(errs).length) return;
  const btn = $('#rvSend');
  btn.disabled = true;
  btn.textContent = 'Sending…';
  try {
    const res = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      Object.entries(data.errors || {}).forEach(([k, m]) => rvErr(k, m));
      throw new Error(data.error || 'Something went wrong. Please try again.');
    }
    rateForm.innerHTML = `<div class="rate__done">${icon('check')}<h3>${esc(T('reviews', 'thanks', 'Thank you!'))}</h3><p>${esc(T('reviews', 'thanksText', "Your review will show here once we've read it."))}</p></div>`;
  } catch (err) {
    box.textContent = err.message;
    box.hidden = false;
    btn.disabled = false;
    btn.textContent = T('reviews', 'send', 'Send review');
  }
});

reveal();
