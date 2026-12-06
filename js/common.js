import Lenis from '/vendor/lenis/lenis.mjs';

/* ---------- helpers ---------- */
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const money = (n) => `${Number(n).toLocaleString('en-US')} EGP`;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- brand icons (hand-drawn style, animated with CSS) ---------- */
const P = (d, extra = '') => `<path pathLength="1" d="${d}" ${extra}/>`;
const ICONS = {
  flame: P('M24 44c-8.3 0-14-5.6-14-13.2 0-6 3.6-10 6.8-13.8.8 3.7 2.6 6 4.9 7-1.2-7.2 2-14 8-19 .2 7.2 4.2 10.4 7 15 1.8 3 2.6 6.2 2.6 10.2C39.3 38.5 32.6 44 24 44z') + P('M24.2 39.5c-3.6 0-6.2-2.4-6.2-5.6 0-3.1 2.1-5.1 4.1-7 .5 1.9 1.6 3.2 3.1 3.6-.4-3.2 1-6.1 3-8.1.5 4.2 3 6.1 3 10.4 0 3.9-3 6.7-7 6.7z'),
  chili: P('M31 15c.4-3.6 2.4-6.4 5.6-7.6') + P('M28.6 14.6c4.7-1.3 9.6 1.9 9.6 7.6 0 11.4-12.4 20.2-28.2 19.6 8.6-4.2 13.4-10.4 14.6-17.6.6-4.6 1.4-8.4 4-9.6z') + P('M30 20c-.6 5.4-3.4 10-7.8 13.6'),
  ember: `<circle pathLength="1" cx="24" cy="24" r="7.5"/>` + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
    const r = (a * Math.PI) / 180, x1 = 24 + Math.cos(r) * 12.5, y1 = 24 + Math.sin(r) * 12.5, x2 = 24 + Math.cos(r) * (a % 90 ? 18 : 20.5), y2 = 24 + Math.sin(r) * (a % 90 ? 18 : 20.5);
    return `<line pathLength="1" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }).join(''),
  crown: P('M8 37.5 9.6 14.5l8.6 9.8L24 8.5l5.8 15.8 8.6-9.8L40 37.5z') + P('M8.6 31.5h30.8') + `<circle pathLength="1" cx="24" cy="25" r="2.4"/>`,
  shaker: P('M15.5 21h17l-2.4 21h-12.2z') + P('M16.5 21c0-6.8 3.3-11 7.5-11s7.5 4.2 7.5 11') + P('M21.5 15.5h.1M26.5 15.5h.1M24 13h.1') + P('M8.5 9.5h.1M12 5.5h.1M7 15h.1'),
  sparkle: P('M24 5c1.4 9.6 4.4 12.6 14 14-9.6 1.4-12.6 4.4-14 14-1.4-9.6-4.4-12.6-14-14 9.6-1.4 12.6-4.4 14-14z') + P('M38 32c.6 3.6 1.8 4.8 5.4 5.4-3.6.6-4.8 1.8-5.4 5.4-.6-3.6-1.8-4.8-5.4-5.4 3.6-.6 4.8-1.8 5.4-5.4z'),
  bolt: P('M27 5 12 27h11l-3 16 16-23H25z'),
  bag: P('M10.5 17h27l-2.6 24h-21.8z') + P('M18 17c0-5.4 2.6-9 6-9s6 3.6 6 9'),
  sun: `<circle pathLength="1" cx="24" cy="24" r="8"/>` + P('M24 5v5M24 38v5M5 24h5M38 24h5M10.6 10.6l3.5 3.5M33.9 33.9l3.5 3.5M10.6 37.4l3.5-3.5M33.9 14.1l3.5-3.5'),
  moon: P('M36.5 30.5A15 15 0 0 1 17.5 11.5a15 15 0 1 0 19 19z'),
  sunrise: P('M8 34h32M12 40h24') + P('M14 34a10 10 0 0 1 20 0') + P('M24 12v6M12.5 18.5l3.5 3.5M35.5 18.5 32 22'),
  plate: `<circle pathLength="1" cx="26" cy="25" r="13"/><circle pathLength="1" cx="26" cy="25" r="7.5"/>` + P('M7 9v10c0 2.2 1.2 3.4 3 3.4V41M10 9v8'),
  popcorn: P('M13 21h22l-3.4 21H16.4z') + P('M19 21l1.6 21M29 21l-1.6 21') + P('M13.5 21c-2.6-4.4 1.6-8.6 5.2-6.4.4-4.6 6.4-5.8 8.4-2 2.6-3.2 8.2-1 7.6 3.6 3.2.6 3.8 3.6 1.8 4.8'),
  truck: P('M5 13h22v20H5zM27 20h8l6 7v6H27z') + `<circle pathLength="1" cx="13" cy="36" r="4"/><circle pathLength="1" cx="34" cy="36" r="4"/>`,
  wallet: P('M7 15.5h31a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z') + P('M7 15.5 31 7l2.4 8.5') + P('M33 27h8v6h-8a3 3 0 0 1 0-6z'),
  bank: P('M6 18 24 7l18 11z') + P('M10 21v14M18.6 21v14M29.4 21v14M38 21v14M6 40h36'),
  check: P('M10 25l9 9 19-20'),
  heart: P('M24 40S8 30.4 8 18.6C8 12.8 12.2 9 17 9c3.4 0 5.8 2 7 4.6C25.2 11 27.6 9 31 9c4.8 0 9 3.8 9 9.6C40 30.4 24 40 24 40z'),
  arrow: P('M6 8c10 24 40 34 70 26') + P('M64 24l12 10-14 6'),
  close: P('M13 13l22 22M35 13 13 35'),
  up: P('M24 39V10M12 21 24 9l12 12'),
  prev: P('M29 11 16 24l13 13'),
  user: `<circle pathLength="1" cx="24" cy="16.5" r="7.5"/>` + P('M9 41c1.6-8 7.2-12.5 15-12.5S37.4 33 39 41'),
  next: P('M19 11l13 13-13 13'),
  cash: P('M5 14h38v20H5z') + `<circle pathLength="1" cx="24" cy="24" r="5"/>` + P('M10.5 19.5h.1M37.5 28.5h.1') + P('M9 38h30'),
  coin: `<circle pathLength="1" cx="24" cy="24" r="16"/>` + P('M28.6 18.6c-.9-1.5-2.6-2.4-4.6-2.4-2.8 0-4.7 1.5-4.7 3.6 0 4.9 9.6 2.6 9.6 7.8 0 2.2-2 3.9-4.9 3.9-2.2 0-4-1-4.9-2.6M24 12.5v3.7M24 31.5v4'),
  gift: P('M8 17h32v8H8zM11 25h26v16H11zM24 17v24') + P('M24 17c-2.4-6-10-8.4-10-3.4 0 3.2 6.6 3.4 10 3.4 3.4 0 10-.2 10-3.4 0-5-7.6-2.6-10 3.4z'),
  pin: P('M24 43s13-12.4 13-23a13 13 0 0 0-26 0c0 10.6 13 23 13 23z') + `<circle pathLength="1" cx="24" cy="20" r="5"/>`,
  phone: P('M15 6h18a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z') + P('M21 36.5h6'),
  instagram: P('M15 7h18a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8H15a8 8 0 0 1-8-8V15a8 8 0 0 1 8-8z') + `<circle pathLength="1" cx="24" cy="24" r="7.5"/>` + P('M33.6 14.4h.1'),
  tiktok: P('M26.5 7v22.5a7 7 0 1 1-7-7') + P('M26.5 7c.8 5 4.2 8.2 9.5 8.6'),
  facebook: P('M27.5 42V25.5h5.6l.9-6.6h-6.5v-4.2c0-1.9.6-3.2 3.3-3.2h3.4V5.6A45 45 0 0 0 29.3 5c-4.9 0-8.3 3-8.3 8.5v5.4h-5.5v6.6H21V42'),
  youtube: P('M7.2 15.6c.3-2.9 2.3-4.9 5.2-5.1C16 10.2 20 10.1 24 10.1s8 .1 11.6.4c2.9.2 4.9 2.2 5.2 5.1.3 2.8.4 5.6.4 8.4s-.1 5.6-.4 8.4c-.3 2.9-2.3 4.9-5.2 5.1-3.6.3-7.6.4-11.6.4s-8-.1-11.6-.4c-2.9-.2-4.9-2.2-5.2-5.1-.3-2.8-.4-5.6-.4-8.4s.1-5.6.4-8.4z') + P('M20.5 18.2v11.6l10-5.8z'),
  x: P('M9 8h8.6l21.4 32h-8.6z') + P('M38.4 8 26.3 21.8M9.6 40l12.2-13.9'),
  snapchat: P('M24 7c-5.8 0-9.4 4.2-9.4 9.4 0 1.9.2 3.6.3 4.9-1.3.5-2.9.3-3.6.9-.9.7.4 1.8 2.7 2.6-1 3.1-3.6 5.9-7 7 .5 1.4 2.6 1.6 4.4 2 .3 1.1.2 2.1 1.1 2.3 1.4.3 2.9-.4 4.6.4 1.8.9 3.5 3 6.9 3s5.1-2.1 6.9-3c1.7-.8 3.2-.1 4.6-.4.9-.2.8-1.2 1.1-2.3 1.8-.4 3.9-.6 4.4-2-3.4-1.1-6-3.9-7-7 2.3-.8 3.6-1.9 2.7-2.6-.7-.6-2.3-.4-3.6-.9.1-1.3.3-3 .3-4.9C33.4 11.2 29.8 7 24 7z'),
  whatsapp: P('M24 6.5A17.5 17.5 0 0 0 9 33l-2.5 8.5 8.8-2.4A17.5 17.5 0 1 0 24 6.5z') + P('M18 16.5c-.8 7.6 5.8 14.6 13.4 13.6l1.4-3.4-4.2-1.8-2 1.8c-2.6-1-4.6-3-5.6-5.6l1.8-2-1.8-4.2z'),
};
// "Continue with Google" (customers). Shown only when the server has Google sign-in set up.
export const googleButton = (next = '/account', label = 'Continue with Google', cls = '') =>
  `<a class="gbtn ${cls}" href="/api/auth/google?next=${encodeURIComponent(next)}"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>${label}</span></a>`;

export function icon(name, cls = '') {
  const vb = name === 'arrow' ? '0 0 84 48' : '0 0 48 48';
  return `<svg class="ico ${cls}" viewBox="${vb}" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
}
const HEAT_PATH = 'M12 22c-4.4 0-7.5-3-7.5-7.1 0-3.2 1.9-5.4 3.7-7.4.4 2 1.4 3.2 2.6 3.8-.6-3.9 1.1-7.6 4.4-10.3.1 3.9 2.3 5.6 3.8 8.1.9 1.6 1.4 3.3 1.4 5.5C20.4 19 16.7 22 12 22z';
export const heatFlames = (n) =>
  `<span class="heat" role="img" aria-label="Heat ${n} of 5">${[1, 2, 3, 4, 5].map((i) => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}"><path d="${HEAT_PATH}"/></svg>`).join('')}</span>`;
export const HEAT_COLORS = ['#ffb020', '#ff7a00', '#ff3b0a', '#e21f05', '#9c0a05'];

/* ---------- product packs: the drawn jar lives in jar.js (a jar photo set in the dashboard wins) ---------- */
export { jarSvg, jarColors, JAR_PALETTES } from './jar.js';
import { jarSvg } from './jar.js';
// one jar for a jar, a small group of jars for a bundle
export function packArt(p, map) {
  if (p.kind !== 'bundle') { const j = jarSvg(p); return j ? `<div class="packs packs--1">${j}</div>` : ''; }
  const jars = (p.contains || []).map((id) => map.get(id)).filter(Boolean).map((c) => jarSvg(c)).filter(Boolean).slice(0, 3);
  return jars.length ? `<div class="packs packs--${jars.length}">${jars.join('')}</div>` : '';
}

/* ---------- data ---------- */
let productsP, configP;
export const getProducts = () => (productsP ||= fetch('/api/products').then((r) => r.json()));
export const getConfig = () => (configP ||= fetch('/api/config').then((r) => r.json()));
let meP;
// the signed-in customer (or team member), or null
export const getMe = () => (meP ||= fetch('/api/auth/me').then((r) => r.json()).then((d) => d.user).catch(() => null));
export const resetMe = () => (meP = null);

/* ---------- visitor stats (anonymous) ---------- */
// A random id for this browser and one for this visit go with each batch; no name, email or address.
// Team members are not counted. Google Analytics and Clarity load only when their IDs are set in the dashboard.
const rid = () => (Math.random().toString(36).slice(2, 12) + Date.now().toString(36)).slice(0, 24);
function idIn(store, key) {
  try {
    let v = store.getItem(key);
    if (!/^[a-z0-9]{8,32}$/.test(v || '')) store.setItem(key, (v = rid()));
    return v;
  } catch {
    return (idIn[key] ||= rid());
  }
}
const pagePath = () => location.pathname.replace(/(\/index)?\.html$/, '').replace(/\/+$/, '') || '/';
let trackOn = false, queue = [], flushT = 0, sendRef = '';
const viewedIds = new Set();
function flush() {
  clearTimeout(flushT);
  if (!queue.length) return;
  const body = JSON.stringify({ vid: idIn(localStorage, 'db_vid'), sid: idIn(sessionStorage, 'db_sid'), ref: sendRef, events: queue.splice(0, 30) });
  sendRef = '';
  if (!navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' })))
    fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
}
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
export function track(kind, data = {}) {
  if (!trackOn) return;
  queue.push({ kind, path: pagePath(), ...data });
  clearTimeout(flushT);
  flushT = setTimeout(flush, 4000);
}
function startTracking(cfg, me, products) {
  if (me?.staff) return;
  trackOn = true;
  try {
    // where the visit came from: only on its first page, and only from another site
    if (!sessionStorage.getItem('db_sid') && document.referrer && new URL(document.referrer).host !== location.host) sendRef = document.referrer;
  } catch {}
  idIn(sessionStorage, 'db_sid');
  track('page');
  if (cfg.ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', cfg.ga4);
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4)}`;
    document.head.append(s);
  }
  if (cfg.clarity) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.clarity.ms/tag/${encodeURIComponent(cfg.clarity)}`;
    document.head.append(s);
  }
  startTracking.map = new Map(products.map((p) => [p.id, p]));
}
const gaItem = (id) => {
  const p = startTracking.map?.get(id);
  return p ? { item_id: p.id, item_name: p.name, price: p.price } : { item_id: id };
};
// a product someone actually looked at: in view for a second, counted once per page
export function viewed(id) {
  if (!trackOn || !id || viewedIds.has(id)) return;
  viewedIds.add(id);
  track('view', { product: id });
  window.gtag?.('event', 'view_item', { currency: 'EGP', items: [gaItem(id)] });
}
const watchers = new WeakMap();
let watchIO;
export function watchProduct(el, id) {
  if (!el || !id || !('IntersectionObserver' in window)) return;
  watchIO ||= new IntersectionObserver((entries) => {
    for (const en of entries) {
      const w = watchers.get(en.target);
      if (!w) continue;
      clearTimeout(w.t);
      if (en.isIntersecting) w.t = setTimeout(() => { viewed(w.id); watchIO.unobserve(en.target); }, 1000);
    }
  }, { threshold: 0.6 });
  watchers.set(el, { id, t: 0 });
  watchIO.observe(el);
}

/* ---------- a product's price in points (set in the dashboard), shown under its price while points are on ---------- */
export const pointsPrice = (cfg, id) => (cfg?.loyalty?.enabled ? (cfg.loyalty.rewards || []).find((r) => r.product === id)?.points || 0 : 0);
export function ptsTag(cfg, id, cls = '') {
  const n = pointsPrice(cfg, id);
  return n ? `<span class="ptsprice ${cls}">${icon('coin')}<span>or <b>${n.toLocaleString('en-US')}</b> points</span></span>` : '';
}

/* ---------- where an order is: the steps, the courier and the expected day ---------- */
const TRACK_STEPS = [['pending', 'Placed'], ['paid', 'Confirmed'], ['shipped', 'Out for delivery'], ['delivered', 'Delivered']];
const shortDay = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export function trackHtml(o) {
  const t = o.tracking;
  if (!t) return '';
  if (o.status === 'cancelled')
    return `<ol class="track track--off" aria-label="Order progress"><li class="is-done"><i></i><b>Placed</b><small>${shortDay(t.steps.pending)}</small></li><li class="is-done is-now"><i></i><b>Cancelled</b><small>${t.steps.cancelled ? shortDay(t.steps.cancelled) : ''}</small></li></ol>`;
  const at = Math.max(0, TRACK_STEPS.findIndex(([k]) => k === o.status));
  const steps = TRACK_STEPS.map(([k, label], i) => `<li class="${i <= at ? 'is-done' : ''}${i === at ? ' is-now' : ''}"${i === at ? ' aria-current="step"' : ''}><i></i><b>${label}</b><small>${t.steps[k] ? shortDay(t.steps[k]) : ''}</small></li>`).join('');
  const eta = t.eta && o.status !== 'delivered' ? new Date(`${t.eta}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const info = [
    eta && `<span>${icon('truck')}Expected <b>${eta}</b></span>`,
    (t.courier || t.number) && `<span>${icon('pin')}${t.courier ? esc(t.courier) : 'Tracking'}${t.number ? ` <b class="track__no">${esc(t.number)}</b>` : ''}</span>`,
  ].filter(Boolean).join('');
  const link = t.url && /^https:\/\//.test(t.url) ? `<a class="btn btn--ink btn--sm" href="${esc(t.url)}" target="_blank" rel="noopener">Track with ${esc(t.courier || 'the courier')}</a>` : '';
  return `<div class="trackbox"><ol class="track" style="--at:${at}" aria-label="Order progress">${steps}</ol>${info || link ? `<div class="track__info">${info}${link}</div>` : ''}</div>`;
}

/* ---------- cart (localStorage) ---------- */
const KEY = 'db_cart_v2';
export const cart = {
  get() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v.filter((l) => l && typeof l.id === 'string' && Number.isInteger(l.qty) && l.qty > 0) : [];
    } catch {
      return [];
    }
  },
  set(lines) {
    localStorage.setItem(KEY, JSON.stringify(lines));
    document.dispatchEvent(new CustomEvent('cart:change'));
  },
  add(id, qty = 1) {
    const lines = cart.get();
    const l = lines.find((x) => x.id === id);
    if (l) l.qty = Math.min(20, l.qty + qty);
    else lines.push({ id, qty: Math.min(20, qty) });
    cart.set(lines);
    track('add', { product: id });
    window.gtag?.('event', 'add_to_cart', { currency: 'EGP', items: [{ ...gaItem(id), quantity: qty }] });
  },
  setQty(id, qty) {
    cart.set(cart.get().map((l) => (l.id === id ? { ...l, qty: Math.min(20, qty) } : l)).filter((l) => l.qty > 0));
  },
  clear() { cart.set([]); },
  count() { return cart.get().reduce((s, l) => s + l.qty, 0); },
};
export const shipFee = (cfg, city) => (!city || cfg.localCities.includes(city) ? cfg.shippingFee : cfg.shippingFeeOther);
export function cartTotals(products, cfg, city) {
  const map = new Map(products.map((p) => [p.id, p]));
  const lines = cart.get().filter((l) => map.has(l.id)).map((l) => ({ ...l, p: map.get(l.id), total: map.get(l.id).price * l.qty }));
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const free = cfg.freeShippingOver > 0 && subtotal >= cfg.freeShippingOver;
  const shipping = lines.length ? (free ? 0 : shipFee(cfg, city)) : 0;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}
// free-delivery meter: how much more until delivery is free; the bar grows from where it was
const meterAt = {};
export function freeMeter(cfg, subtotal, key) {
  const goal = cfg.freeShippingOver;
  if (!(goal > 0) || subtotal <= 0) return '';
  const p = Math.min(1, subtotal / goal), done = p >= 1, from = meterAt[key] ?? 0;
  meterAt[key] = p;
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll(`[data-meter="${key}"]`).forEach((m) => m.style.setProperty('--fs', p))));
  return `<div class="freeship${done ? ' is-done' : ''}" data-meter="${key}" style="--fs:${from}">
    <p class="freeship__text" aria-live="polite">${done ? `${icon('gift', 'anim-wiggle')}<span>You've got <b>free delivery</b></span>` : `${icon('truck')}<span>Add <b>${money(goal - subtotal)}</b> more for <b>free delivery</b></span>`}</p>
    <div class="freeship__bar" role="progressbar" aria-label="Progress to free delivery" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(subtotal, goal)}"><i></i></div>
  </div>`;
}
export const qtyControl = (key, qty, label) =>
  `<div class="qty" role="group" aria-label="Quantity for ${esc(label)}"><button type="button" data-dec="${esc(key)}" aria-label="Less">−</button><span aria-live="polite">${qty}</span><button type="button" data-inc="${esc(key)}" aria-label="More">+</button></div>`;

/* ---------- smooth scroll + frame loop ---------- */
// respectReducedMotion is off on purpose: Lenis would otherwise drop smooth scrolling on PCs with Windows animations turned off.
// A low lerp gives the slightly delayed, weighty glide of the reference site.
// A list that is open on the page (the styled governorate list at checkout) and any box that scrolls by itself
// keeps the mouse wheel; without this the page took it and the list could only be scrolled by its bar.
export const lenis = new Lenis({
  lerp: 0.068, wheelMultiplier: 0.9, touchMultiplier: 1.1, anchors: false, respectReducedMotion: false,
  allowNestedScroll: true,
  prevent: (node) => node.nodeName === 'SELECT' || node.nodeName === 'OPTION',
});
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const frameCbs = new Set();
export const onFrame = (cb) => frameCbs.add(cb);
const state = { y: 0, v: 0, dir: 1, dt: 16 };
let last = performance.now();
function raf(t) {
  lenis.raf(t);
  state.dt = Math.min(64, t - last);
  last = t;
  state.y = lenis.scroll;
  state.v = lenis.velocity || 0;
  if (lenis.direction) state.dir = lenis.direction;
  frameCbs.forEach((cb) => cb(state));
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

export function scrollToHash(hash, immediate = false) {
  const el = hash && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!el) return false;
  const hdr = $('.hdr');
  lenis.resize(); // content may have been rendered after Lenis measured the page
  lenis.scrollTo(el, { offset: -((hdr?.offsetHeight || 0) + 10), immediate, duration: 1.6, easing: easeInOut });
  return true;
}

/* ---------- ribbons: endless tickers that speed up and flip with scroll ---------- */
export function ribbon(el, items, { speed = 50, dir = -1 } = {}) {
  const group = `<div class="ribbon__item">${items.join('')}</div>`;
  el.innerHTML = `<div class="ribbon__track">${group}</div>`;
  const track = el.firstElementChild;
  let w = 0, x = 0, visible = true, boost = 0;
  const fill = () => {
    track.innerHTML = group;
    w = track.firstElementChild.offsetWidth || 1;
    const n = Math.ceil((el.offsetWidth * 1.6) / w) + 1;
    track.innerHTML = group.repeat(n + 1);
  };
  fill();
  addEventListener('resize', fill);
  document.fonts?.ready.then(fill);
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(el);
  onFrame((s) => {
    if (!visible) return;
    boost += (Math.min(Math.abs(s.v) * 6, 600) - boost) * 0.08;
    x += dir * s.dir * (speed + boost) * (s.dt / 1000);
    x = ((x % w) - w) % w;
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
  });
}
const sep = (name = 'flame', cls = 'anim-flicker') => icon(name, cls);

/* ---------- reveal on scroll ---------- */
const seen = new WeakSet();
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }
  }),
  { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
);
export function splitWords(root = document) {
  $$('[data-split]', root).forEach((el) => {
    if (el.dataset.splitDone) return;
    el.dataset.splitDone = '1';
    let i = 0;
    const wrap = (html) => `<span class="w"><span style="--i:${i++}">${html}</span></span>`;
    const parts = [];
    el.childNodes.forEach((n) => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((t) => parts.push(/^\s+$/.test(t) ? ' ' : t ? wrap(esc(t)) : ''));
      else if (n.nodeName === 'BR') parts.push('<br>');
      else parts.push(wrap(n.outerHTML));
    });
    // a line break counts as a space, so two lines do not run together when read out
    el.setAttribute('aria-label', [...el.childNodes].map((n) => (n.nodeName === 'BR' ? ' ' : n.textContent)).join('').replace(/\s+/g, ' ').trim());
    el.innerHTML = parts.join('');
    $$('.w', el).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  });
}
export function reveal(root = document) {
  splitWords(root);
  $$('[data-reveal], [data-split], .draw', root).forEach((el) => {
    if (seen.has(el)) return;
    seen.add(el);
    io.observe(el);
  });
}

/* ---------- toast + fly to cart ---------- */
let toastTimer;
export function toast(msg) {
  const t = $('#toast');
  t.innerHTML = `${icon('check')}<span>${esc(msg)}</span>`;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), 2400);
}
function flyToCart(from) {
  const target = $('#cartBtn');
  if (!from || !target) return;
  const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dot = document.createElement('div');
  dot.className = 'fly';
  dot.innerHTML = icon('flame');
  document.body.appendChild(dot);
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  dot.animate(
    [
      { transform: `translate(${x0}px,${y0}px) scale(.6)`, opacity: 0 },
      { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 140}px) scale(1.4) rotate(-20deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: 0.2 },
    ],
    { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)' }
  ).onfinish = () => {
    dot.remove();
    const c = $('#cartCount');
    c.classList.remove('bump');
    void c.offsetWidth;
    c.classList.add('bump');
  };
}

/* ---------- drawer ---------- */
export function openDrawer() {
  document.documentElement.classList.add('drawer-open');
  lenis.stop();
  $('#drawer').setAttribute('aria-hidden', 'false');
  setTimeout(() => $('#drawerClose')?.focus(), 300);
}
export function closeDrawer() {
  document.documentElement.classList.remove('drawer-open');
  lenis.start();
  $('#drawer').setAttribute('aria-hidden', 'true');
}

/* ---------- theme ---------- */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem('db_theme', t);
  $('#themeBtn')?.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  const m = $('#mnavTheme span');
  if (m) m.textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
}

/* ---------- shell ---------- */
const NAV = [
  ['menu', '/menu', 'Menu'],
  ['offers', '/#offers', 'Offers'],
  ['heat', '/#heat', 'Heat scale'],
  ['trio', '/#trio', 'The Trio'],
];
export const WALLETS = ['Vodafone Cash', 'Orange Cash', 'e& money', 'WE Pay'];
const TOPBAR = ['Delivery to every governorate in Egypt', 'Pay by e-wallet, InstaPay or cash on delivery', 'Heat scale from 1 to 5', 'Made in Egypt'];
function shell(active, cfg, me) {
  // home page sections switched off in the dashboard drop out of the menus too
  const off = new Set(cfg.homeHidden || []);
  const live = (href) => !off.has(href.startsWith('/#') ? href.slice(2) : '');
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<a class="sr-only" href="#main">Skip to content</a>
    <div class="topbar"><div class="ribbon" id="topRibbon"></div></div>
    <header class="hdr" id="hdr">
      <div class="hdr__bar">
        <a class="hdr__logo" href="/" aria-label="Dragon Blaze home"><img src="/assets/logo-on-dark.svg" data-light="/assets/logo.svg" data-dark="/assets/logo-on-dark.svg" alt="Dragon Blaze" width="130" height="50"></a>
        <nav class="hdr__nav" aria-label="Main">${NAV.filter(([, href]) => live(href)).map(([k, href, label]) => `<a href="${href}" ${k === active ? 'class="is-active" aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
        <div class="hdr__right">
          <a class="icon-btn acct-btn${active === 'account' ? ' is-active' : ''}" href="${me?.staff ? '/admin' : '/account'}" aria-label="${me ? `Your account, signed in as ${esc(me.name)}` : 'Sign in or create an account'}">${icon('user')}${me ? `<span class="acct-btn__dot" aria-hidden="true">${esc(me.name[0].toUpperCase())}</span>` : ''}</a>
          <button class="cart-btn" id="cartBtn" type="button" aria-haspopup="dialog" aria-controls="drawer">
            ${icon('bag')}<span class="cart-btn__label">Cart</span><span class="cart-btn__count" id="cartCount">0</span>
          </button>
          <button class="icon-btn theme-btn" id="themeBtn" type="button">${icon('sun', 'sun anim-spin')}${icon('moon', 'moon')}</button>
          <button class="icon-btn menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="Open the menu"><span class="menu-btn__bars" aria-hidden="true"><i></i><i></i></span></button>
        </div>
      </div>
    </header>
    <div class="mnav" id="mnav" aria-hidden="true" inert>
      <nav class="mnav__links" aria-label="Menu">${[['home', '/', 'Home', 'flame'], ['menu', '/menu', 'Menu', 'chili'], ['offers', '/#offers', 'Offers', 'gift'], ['heat', '/#heat', 'Heat scale', 'sun'], ['trio', '/#trio', 'The Trio', 'crown'], ['reviews', '/#reviews', 'Reviews', 'heart'], ['account', me?.staff ? '/admin' : '/account', me ? 'My account' : 'Sign in', 'user']]
        .filter(([, href]) => live(href))
        .map(([k, href, label, ic], i) => `<a href="${href}" style="--i:${i}"${k === active ? ' class="is-active" aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`).join('')}</nav>
      <div class="mnav__foot" style="--i:7">
        <button class="mnav__theme" id="mnavTheme" type="button">${icon('moon', 'moon')}${icon('sun', 'sun')}<span>Dark mode</span></button>
        ${cfg.whatsapp ? `<a class="mnav__wa" href="https://wa.me/${esc(cfg.whatsapp)}" target="_blank" rel="noopener">${icon('whatsapp')}<span>Order on WhatsApp</span></a>` : ''}
      </div>
    </div>`
  );
  // the social links set in the dashboard (Delivery, WhatsApp & social); an empty one has no icon
  const so = cfg.social || { instagram: cfg.instagram, tiktok: cfg.tiktok, facebook: cfg.facebook };
  const social = [['Instagram', so.instagram, 'instagram'], ['TikTok', so.tiktok, 'tiktok'], ['Facebook', so.facebook, 'facebook'], ['YouTube', so.youtube, 'youtube'], ['X', so.x, 'x'], ['Snapchat', so.snapchat, 'snapchat'], ['WhatsApp', cfg.whatsapp && `https://wa.me/${cfg.whatsapp}`, 'whatsapp']].filter(([, u]) => u);
  document.body.insertAdjacentHTML(
    'beforeend',
    `<footer class="footer">
      <div class="footer__top">
        <div class="footer__brand">
          <a href="/" aria-label="Dragon Blaze home"><img src="/assets/logo-on-red.svg" alt="Dragon Blaze" width="170" height="64"></a>
          <p>Egyptian spice blends with a heat scale from 1 to 5. Made for people who like their food with a little fire.</p>
        </div>
        <div class="socials"${social.length ? '' : ' hidden'}>${social.map(([n, u, ic]) => `<a class="social" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${n}">${icon(ic)}</a>`).join('')}</div>
        <nav class="footer__col footer__links" aria-labelledby="ftShop">
          <h3 class="footer__h" id="ftShop">${icon('shaker', 'anim-shake')}Shop</h3>
          ${[['/menu', 'Menu', 'chili'], ['/#offers', 'Offers', 'gift'], ['/#trio', 'Dragon Trio', 'crown'], ['/#heat', 'Heat scale', 'flame'], ['/#reviews', 'Reviews', 'heart'], ['/checkout', 'Checkout', 'bag']].filter(([h]) => live(h)).map(([h, l, ic]) => `<a href="${h}">${icon(ic)}<span>${l}</span></a>`).join('')}
        </nav>
        <div class="footer__col footer__more footer__more--pay">
          <h3 class="footer__h">${icon('wallet', 'anim-wiggle')}Pay</h3>
          <p class="footer__item">${icon('phone')}<span>E-wallets<small>${WALLETS.join(' · ')}</small></span></p>
          <p class="footer__item">${icon('bank')}<span>InstaPay<small>From any bank app</small></span></p>
          <p class="footer__item">${icon('cash')}<span>Cash on delivery<small>Pay the courier at your door</small></span></p>
        </div>
        <div class="footer__col footer__more footer__more--del">
          <h3 class="footer__h">${icon('truck', 'anim-bob')}Delivery</h3>
          <p class="footer__item">${icon('pin')}<span>All 27 governorates<small>Cairo &amp; Giza ${money(cfg.shippingFee)} · Others ${money(cfg.shippingFeeOther)}</small></span></p>
          ${cfg.freeShippingOver > 0 ? `<p class="footer__item">${icon('gift')}<span>Free delivery<small>On orders over ${money(cfg.freeShippingOver)}</small></span></p>` : ''}
          <p class="footer__item">${icon('sun')}<span>We call you first<small>To confirm the order and set the time</small></span></p>
        </div>
      </div>
      <ul class="footer__facts">
        <li>${icon('wallet')}E-wallet, InstaPay or cash on delivery</li>
        <li>${icon('truck')}Delivery to all 27 governorates</li>
        <li>${icon('phone')}We call you to confirm every order</li>
      </ul>
      <div class="footer__base"><span>© ${new Date().getFullYear()} Dragon Blaze. All rights reserved.</span><span class="footer__tag">${icon('flame', 'anim-flicker')}#IgniteYourTaste</span></div>
    </footer>
    <button class="totop" id="toTop" type="button" aria-label="Back to top">
      <svg class="totop__ring" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27"/><circle class="totop__bar" id="toTopBar" cx="30" cy="30" r="27" pathLength="1"/></svg>
      ${icon('up')}
    </button>
    <div class="scrim" id="scrim"></div>
    <aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawerTitle" aria-hidden="true">
      <div class="drawer__head"><h2 id="drawerTitle">${icon('flame', 'anim-flicker')}Your cart</h2><button class="icon-btn" id="drawerClose" type="button" aria-label="Close cart">${icon('close')}</button></div>
      <div class="drawer__body" id="drawerBody" data-lenis-prevent></div>
      <div class="drawer__foot" id="drawerFoot"></div>
    </aside>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>`
  );
  ribbon($('#topRibbon'), (cfg.topbar?.length ? cfg.topbar : TOPBAR).map((t) => `<span>${esc(t)}</span>${sep('sparkle', 'anim-spin')}`), { speed: 32 });
}

function syncLogo() {
  const img = $('.hdr__logo img');
  if (img) img.src = document.documentElement.dataset.theme === 'dark' ? img.dataset.dark : img.dataset.light;
}

/* ---------- logo loader (each fresh visit or reload) + page transitions (moving between pages) ---------- */
const root = document.documentElement;
function runLoader(ready) {
  const el = $('#loader');
  // arriving from another page of the site: lift the curtain once the page is built
  if (root.classList.contains('pt-in')) {
    el?.remove();
    return ready.then(() => new Promise((resolve) => {
      requestAnimationFrame(() => {
        root.classList.replace('pt-in', 'pt-reveal');
        setTimeout(() => root.classList.remove('pt-reveal'), 1100);
        setTimeout(resolve, 120);
      });
    }));
  }
  if (!el || !root.classList.contains('is-loading')) {
    el?.remove();
    root.classList.remove('is-loading');
    return Promise.resolve();
  }
  lenis.stop();
  // the logo animation runs in CSS from the first paint; wait until it has finished and the data is in
  const MIN = new Promise((r) => setTimeout(r, Math.max(0, 2050 - performance.now())));
  return Promise.all([MIN, ready.catch(() => {})]).then(() => new Promise((resolve) => {
    el.classList.add('is-out'); // dark doors open, then the red ones
    setTimeout(() => {
      root.classList.remove('is-loading');
      lenis.start();
      resolve();
    }, 560);
    setTimeout(() => el.remove(), 1700);
  }));
}

const PT_MS = 620;
export function go(url) {
  try { sessionStorage.setItem('db_pt', '1'); } catch {}
  root.classList.add('pt-out');
  setTimeout(() => { location.href = url; }, PT_MS);
}
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]');
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname || url.pathname.startsWith('/api/')) return;
  e.preventDefault();
  go(url.href);
});
// coming back with the browser's back button can restore the page with the curtain still down
addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('pt-out', 'pt-in'); });

export async function boot(active = '') {
  const dataP = Promise.all([getProducts(), getConfig(), getMe()]);
  const loaderP = runLoader(dataP);
  const [products, cfg, me] = await dataP;
  const map = new Map(products.map((p) => [p.id, p]));
  startTracking(cfg, me, products);
  shell(active, cfg, me);
  syncLogo();
  setTheme(document.documentElement.dataset.theme || 'light');

  // back to top: shows after the first screen, ring fills with page progress
  // On a phone it only comes up while you scroll back up (and a moment after), so it never sits on top of
  // a button such as Place order.
  const top = $('#toTop'), topBar = $('#toTopBar');
  const phone = matchMedia('(max-width: 640px)');
  let lastY = 0, upUntil = 0;
  onFrame((s) => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const now = performance.now();
    if (s.y < lastY - 2) upUntil = now + 2200;
    else if (s.y > lastY + 2) upUntil = 0;
    lastY = s.y;
    const far = s.y > Math.min(500, max * 0.5) && max > 300;
    top.classList.toggle('is-on', far && (!phone.matches || now < upUntil));
    topBar.style.strokeDashoffset = (1 - clamp(max > 0 ? s.y / max : 0)).toFixed(4);
  });
  // glide back up through the page instead of jumping; longer pages take a little longer
  top.addEventListener('click', () => lenis.scrollTo(0, { duration: clamp(lenis.scroll / 2600, 1.2, 2.8), easing: easeInOut }));

  const flipTheme = () => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    syncLogo();
  };
  $('#themeBtn').addEventListener('click', flipTheme);
  $('#mnavTheme').addEventListener('click', flipTheme);
  $('#mnavTheme span').textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';

  // phone menu: a full-screen sheet that grows out of the menu button
  const mnav = $('#mnav'), menuBtn = $('#menuBtn');
  const setMenu = (open) => {
    root.classList.toggle('menu-open', open);
    mnav.setAttribute('aria-hidden', String(!open));
    mnav.inert = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
    if (open) { lenis.stop(); $('#hdr').classList.remove('is-hidden'); } else lenis.start();
  };
  menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  mnav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', (m) => m.matches && setMenu(false));

  // header: shrink after scrolling, hide on the way down, show on the way up
  const hdr = $('#hdr');
  onFrame((s) => {
    hdr.classList.toggle('is-scrolled', s.y > 10);
    if (s.y < 160 || root.classList.contains('menu-open')) hdr.classList.remove('is-hidden');
    else if (s.dir === 1 && s.v > 1.5) hdr.classList.add('is-hidden');
    else if (s.dir === -1 && s.v < -1.5) hdr.classList.remove('is-hidden');
  });

  // same-page anchors go through Lenis so the scroll stays smooth
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.hash && scrollToHash(url.hash)) {
      e.preventDefault();
      history.replaceState(null, '', url.hash);
    }
  });
  if (location.hash) setTimeout(() => scrollToHash(location.hash), 450);

  // cart drawer
  const renderCart = () => {
    const n = cart.count();
    const c = $('#cartCount');
    c.textContent = n;
    c.classList.toggle('is-empty', n === 0);
    $('#cartBtn').setAttribute('aria-label', `Cart, ${n} item${n === 1 ? '' : 's'}`);
    const t = cartTotals(products, cfg);
    const body = $('#drawerBody'), foot = $('#drawerFoot');
    if (!t.lines.length) {
      body.innerHTML = `<div class="empty">${icon('flame', 'anim-flicker')}<p>Your cart is empty. Time to pick your fire.</p><a class="btn btn--red" href="/menu">See the menu</a></div>`;
      foot.innerHTML = '';
      foot.hidden = true;
      return;
    }
    foot.hidden = false;
    body.innerHTML = t.lines
      .map(
        (l) => `<div class="line">
          <img src="${esc(l.p.image)}" alt="" loading="lazy">
          <div class="line__info"><strong>${esc(l.p.name)}</strong><small>${esc(l.p.type)}${l.p.weight ? ` · ${l.p.weight} g` : ''}</small>${qtyControl(`cart:${l.id}`, l.qty, l.p.name)}</div>
          <div class="line__price">${money(l.total)}<button class="link-btn" type="button" data-remove="${esc(l.id)}">Remove</button></div>
        </div>`
      )
      .join('');
    const ids = t.lines.map((l) => l.id);
    const trio = map.get('dragon-trio');
    if (trio && trio.contains.every((id) => ids.includes(id))) {
      body.insertAdjacentHTML('beforeend', `<div class="upsell">${icon('crown', 'anim-wiggle')}<p>Got all three? Swap them for the <b>Dragon Trio</b> and save ${money(trio.compareAt - trio.price)}.</p><button class="btn btn--ink btn--sm" type="button" id="toTrio">Swap for the Trio</button></div>`);
    }
    foot.innerHTML = `${freeMeter(cfg, t.subtotal, 'drawer')}
      <div class="sum sum--muted"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      <div class="sum sum--muted"><span>Delivery${t.shipping && cfg.shippingFeeOther !== cfg.shippingFee ? ' <small>(Cairo &amp; Giza)</small>' : ''}</span><span>${t.shipping ? money(t.shipping) : 'Free'}</span></div>
      <div class="sum sum--total"><span>Total</span><span>${money(t.total)}</span></div>
      <a class="btn btn--red btn--block" href="/checkout">Checkout</a>
      <p class="drawer__note">Pay by e-wallet, InstaPay or cash on delivery on the next page.</p>`;
  };
  renderCart();
  document.addEventListener('cart:change', renderCart);
  addEventListener('storage', (e) => e.key === KEY && renderCart());

  $('#cartBtn').addEventListener('click', openDrawer);
  $('#drawerClose').addEventListener('click', closeDrawer);
  $('#scrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeDrawer());

  $('#drawer').addEventListener('click', (e) => {
    const inc = e.target.closest('[data-inc^="cart:"]'), dec = e.target.closest('[data-dec^="cart:"]'), rm = e.target.closest('[data-remove]');
    const lines = cart.get();
    if (inc) { const id = inc.dataset.inc.slice(5); cart.setQty(id, (lines.find((l) => l.id === id)?.qty || 0) + 1); }
    if (dec) { const id = dec.dataset.dec.slice(5); cart.setQty(id, (lines.find((l) => l.id === id)?.qty || 0) - 1); }
    if (rm) cart.setQty(rm.dataset.remove, 0);
    if (e.target.closest('#toTrio')) {
      const trio = map.get('dragon-trio');
      cart.set(lines.map((l) => (trio.contains.includes(l.id) ? { ...l, qty: l.qty - 1 } : l)).filter((l) => l.qty > 0));
      cart.add('dragon-trio', 1);
      toast(`Swapped for the Trio. You saved ${money(trio.compareAt - trio.price)}`);
    }
  });

  // any [data-add] button anywhere on the site
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    const p = map.get(b.dataset.add);
    if (!p) return;
    const qty = Math.max(1, Number(b.dataset.qty) || 1);
    cart.add(p.id, qty);
    flyToCart(b);
    toast(`${qty > 1 ? `${qty} × ` : ''}${p.name} added to your cart`);
  });

  await loaderP;
  return { products, cfg, map, me };
}

/* ---------- rate an order: on the order page and in the account, right after ordering ---------- */
// needPhone: a guest proves the order with the mobile it was placed with; an account's own order needs nothing
export function mountReview(box, { orderId, needPhone = false, title = 'How was your fire?', note = '', onDone } = {}) {
  const uid = `rv${Math.random().toString(36).slice(2, 8)}`;
  box.innerHTML = `<form class="panel rate__form rate__form--inline" novalidate>
      <h3>${esc(title)}</h3>
      ${note ? `<p class="rate__note">${esc(note)}</p>` : ''}
      <div class="fields">
        ${needPhone ? `<div class="field field--full"><label for="${uid}p">Mobile number you ordered with</label><input id="${uid}p" name="phone" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx" maxlength="11" autocomplete="tel"><span class="err"></span></div>` : ''}
        <fieldset class="field field--full rate__stars" data-k="rating"><legend>Your rating</legend><div class="rate__pick">${[1, 2, 3, 4, 5].map((k) => `<label><input type="radio" name="rating" value="${k}"><span>${icon('flame')}</span><span class="sr-only">${k} out of 5</span></label>`).join('')}</div><span class="err"></span></fieldset>
        <div class="field field--full"><label for="${uid}t">Your review</label><textarea id="${uid}t" name="text" maxlength="400" placeholder="How was ordering? What will you put it on?"></textarea><span class="err"></span></div>
      </div>
      <div class="warn" hidden></div>
      <button class="btn btn--red" type="submit">Send review</button>
    </form>`;
  const form = $('form', box);
  form.addEventListener('change', (e) => {
    if (e.target.name === 'rating') $$('.rate__pick label', form).forEach((l, i) => l.classList.toggle('is-on', i < Number(e.target.value)));
  });
  const fieldErr = (k, msg) => {
    const f = k === 'rating' ? $('[data-k=rating]', form) : form.elements[k]?.closest('.field');
    if (!f) return;
    f.classList.toggle('has-err', Boolean(msg));
    $('.err', f).textContent = msg || '';
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = { orderId, phone: needPhone ? form.phone.value.replace(/[\s-]/g, '') : '', rating: Number(form.rating.value), text: form.text.value.trim() };
    const errs = {};
    if (needPhone && !/^01[0125]\d{8}$/.test(body.phone)) errs.phone = 'The 11-digit mobile you ordered with';
    if (!body.rating) errs.rating = 'Pick 1 to 5 flames';
    if (body.text.length < 10) errs.text = 'Tell us a little more (at least 10 characters)';
    ['phone', 'rating', 'text'].forEach((k) => fieldErr(k, errs[k]));
    const warn = $('.warn', form);
    warn.hidden = true;
    if (Object.keys(errs).length) return;
    const btn = $('button[type=submit]', form);
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      const res = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        Object.entries(data.errors || {}).forEach(([k, m]) => fieldErr(k === 'orderId' && needPhone ? 'phone' : k, m));
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }
      box.innerHTML = `<div class="panel rate__done">${icon('check')}<h3>Thank you!</h3><p>Your review will show on the site once we've read it.</p></div>`;
      onDone?.();
    } catch (err) {
      warn.textContent = err.message;
      warn.hidden = false;
      btn.disabled = false;
      btn.textContent = 'Send review';
    }
  });
  return form;
}
