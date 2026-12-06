import { $, $$, esc, money, icon, boot, reveal, cart, cartTotals, WALLETS, go, freeMeter, googleButton } from './common.js';

const { products, cfg, me } = await boot('');
const form = $('#form');
let file = null;

const city = () => form.elements.city?.value || '';
const totals = () => cartTotals(products, cfg, city());

/* ---------- discount code: checked by the server, and again when the order is placed ---------- */
let coupon = null; // { code, label, kind, discount }
let couponOpen = false;
const CODE_KEY = 'db_coupon';
// the cart with the code taken off
const pricedBase = () => {
  const t = totals();
  if (!coupon || !t.lines.length) return { ...t, discount: 0 };
  const shipping = coupon.kind === 'ship' ? 0 : t.shipping;
  const discount = Math.min(coupon.discount, t.subtotal);
  return { ...t, discount, shipping, total: t.subtotal - discount + shipping };
};
/* ---------- points: money off and free products for a signed-in customer (checked again by the server) ---------- */
const L = cfg.loyalty || {};
const pts = { balance: 0, use: false, reward: '', ready: false };
const n0 = (n) => Number(n).toLocaleString('en-US');
function pointsOf(t) {
  const none = { used: 0, off: 0, reward: null, can: false, maxOff: 0 };
  if (!L.enabled || !pts.ready) return none;
  const reward = (L.rewards || []).find((r) => r.product === pts.reward && products.some((p) => p.id === r.product)) || null;
  const left = pts.balance - (reward?.points || 0);
  const cap = Math.floor(((t.subtotal - t.discount) * L.maxPct) / 100);
  const maxOff = Math.max(0, Math.min(Math.floor(left / L.pointsPerPound), cap));
  const can = maxOff > 0 && maxOff * L.pointsPerPound >= L.minRedeem;
  const on = pts.use && can;
  return { used: on ? maxOff * L.pointsPerPound : 0, off: on ? maxOff : 0, reward, can, maxOff };
}
const priced = () => {
  const t = pricedBase();
  if (!t.lines.length) return t;
  const p = pointsOf(t);
  return { ...t, pts: p, total: t.total - p.off };
};
const ptsBox = $('#ptsBox');
function renderPts(t, err = '') {
  if (!ptsBox || !L.enabled) return;
  const earn = Math.floor((Math.max(0, t.subtotal - t.discount - (t.pts?.off || 0)) * L.earnPer100) / 100);
  if (!customer) {
    ptsBox.hidden = !earn;
    ptsBox.innerHTML = `<p class="ptsbox__guest">${icon('coin')}<span><a href="/account?next=/checkout">Sign in</a> or make an account to earn <b>${n0(earn)} points</b> on this order.</span></p>`;
    return;
  }
  if (!pts.ready) return;
  const p = t.pts;
  const rewards = (L.rewards || []).map((r) => ({ ...r, p: products.find((x) => x.id === r.product) })).filter((r) => r.p);
  ptsBox.hidden = false;
  ptsBox.innerHTML = `<div class="ptsbox__head">${icon('coin')}<span><b>You have ${n0(pts.balance)} points</b><small>${earn ? `This order earns you ${n0(earn)} more once it is delivered` : 'Earn points on every delivered order'}</small></span></div>
    ${p.can
      ? `<label class="ptsbox__use"><input type="checkbox" id="ptsUse" ${pts.use ? 'checked' : ''}><span>Use <b>${n0(p.maxOff * L.pointsPerPound)} points</b> for <b>${money(p.maxOff)}</b> off</span></label>`
      : pts.balance ? `<p class="ptsbox__note">${L.minRedeem > pts.balance ? `You can use points from ${n0(L.minRedeem)}.` : 'Not enough points left for money off on this order.'}</p>` : ''}
    ${rewards.length ? `<div class="ptsbox__rewards" role="group" aria-label="Free product with points">${rewards.map((r) => {
      const short = r.points > pts.balance;
      return `<label class="ptsbox__reward${short ? ' is-short' : ''}"><input type="checkbox" name="ptsReward" value="${esc(r.product)}" ${pts.reward === r.product ? 'checked' : ''} ${short ? 'disabled' : ''}><span><b>${esc(r.p.name)}</b> free<small>${n0(r.points)} points${short ? ` · ${n0(r.points - pts.balance)} more to go` : ''}</small></span></label>`;
    }).join('')}</div>` : ''}
    <span class="err" role="alert" data-err="points">${esc(err)}</span>`;
}
async function loadPoints() {
  if (!customer || !L.enabled) return;
  const d = await fetch('/api/account/points').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!d) return;
  pts.balance = d.balance;
  pts.ready = true;
  if (pts.reward && !(L.rewards || []).some((r) => r.product === pts.reward && r.points <= d.balance)) pts.reward = '';
  const t = renderSummary();
  if (t && form.payment?.value) renderPay();
}
ptsBox?.addEventListener('change', (e) => {
  if (e.target.id === 'ptsUse') pts.use = e.target.checked;
  if (e.target.name === 'ptsReward') pts.reward = e.target.checked ? e.target.value : '';
  const id = e.target.id, val = e.target.value;
  if (renderSummary() && form.payment?.value) renderPay();
  // the box is drawn again: keep the keyboard on the same choice
  (id ? $(`#${id}`, ptsBox) : $$('input[name=ptsReward]', ptsBox).find((i) => i.value === val))?.focus();
});

const couponBox = $('#coupon');
function renderCoupon(err = '', typed = '') {
  if (!couponBox) return;
  if (coupon) {
    couponBox.innerHTML = `<div class="coupon__on">${icon('gift', 'anim-wiggle')}<span><b>${esc(coupon.code)}</b><small>${esc(coupon.label)}</small></span><button type="button" class="link-btn" id="couponOff">Remove</button></div>`;
    return;
  }
  if (!couponOpen && !err) {
    couponBox.innerHTML = `<button type="button" class="coupon__toggle" id="couponToggle" aria-expanded="false">${icon('gift')}<span>Have a discount code?</span></button>`;
    return;
  }
  couponBox.innerHTML = `<div class="field coupon__form${err ? ' has-err' : ''}" data-for="coupon">
      <label for="couponCode">Discount code</label>
      <div class="coupon__row"><input id="couponCode" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. FIRE10" value="${esc(typed)}"><button type="button" class="btn btn--ink btn--sm" id="couponApply">Apply</button></div>
      <span class="err" role="alert">${esc(err)}</span>
    </div>`;
}
async function checkCoupon(code, { quiet = false } = {}) {
  code = String(code || '').trim().toUpperCase();
  if (!code) { renderCoupon('Type the code first'); return; }
  const btn = $('#couponApply');
  if (btn) { btn.disabled = true; btn.textContent = 'Checking…'; }
  try {
    const phone = (form.elements.phone?.value || '').replace(/\s|-/g, '');
    const res = await fetch('/api/coupons/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, items: cart.get(), city: city(), phone }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not check the code. Try again.');
    coupon = { code: data.code, label: data.label, kind: data.kind, discount: data.discount };
    sessionStorage.setItem(CODE_KEY, coupon.code);
    renderCoupon();
  } catch (err) {
    const had = coupon;
    coupon = null;
    sessionStorage.removeItem(CODE_KEY);
    couponOpen = true;
    if (!quiet || had) renderCoupon(err.message, code);
    else renderCoupon();
  }
  if (renderSummary() && form.payment?.value) renderPay();
}
let recheckTimer;
const recheck = () => { if (!coupon) return; clearTimeout(recheckTimer); recheckTimer = setTimeout(() => checkCoupon(coupon.code, { quiet: true }), 250); };
if (couponBox) {
  couponBox.addEventListener('click', (e) => {
    if (e.target.closest('#couponToggle')) { couponOpen = true; renderCoupon(); $('#couponCode').focus(); }
    if (e.target.closest('#couponApply')) checkCoupon($('#couponCode').value);
    if (e.target.closest('#couponOff')) { coupon = null; couponOpen = false; sessionStorage.removeItem(CODE_KEY); renderCoupon(); if (renderSummary() && form.payment?.value) renderPay(); }
  });
  // Enter in the code box applies the code instead of placing the order
  couponBox.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'couponCode') { e.preventDefault(); checkCoupon(e.target.value); } });
}
const cityOpts = $('#city');
if (cityOpts) cityOpts.insertAdjacentHTML('beforeend', cfg.governorates.map((g) => `<option>${esc(g)}</option>`).join(''));

// signed-in customers get their saved details filled in
const customer = me && !me.staff ? me : null;
const who = $('#whoBox');
if (who) {
  who.innerHTML = customer
    ? `<p class="signed-in">${icon('user')}<span>Signed in as <b>${esc(customer.name)}</b>. The order goes to your account.</span></p>`
    : `<div class="signed-in">${icon('user')}<span>Have an account? <a href="/account?next=/checkout">Sign in</a> to fill this in and keep track of your orders. Or just order as a guest.</span>${cfg.googleSignIn ? googleButton('/checkout', 'Continue with Google', 'gbtn--sm') : ''}</div>`;
}
if (customer) {
  const fill = (k, v) => { if (v && form.elements[k] && !form.elements[k].value) form.elements[k].value = v; };
  fill('name', customer.name);
  fill('phone', customer.phone);
  fill('email', customer.email);
  if (customer.city && cfg.governorates.includes(customer.city)) form.elements.city.value = customer.city;
  fill('area', customer.area);
  fill('address', customer.address);
  $('#saveWrap').hidden = false;
}

function renderSummary() {
  const t = priced();
  if (!t.lines.length) {
    form.innerHTML = `<div class="panel empty" style="grid-column:1/-1">${icon('flame', 'anim-flicker')}<p>Your cart is empty.</p><a class="btn btn--red" href="/menu">See the menu</a></div>`;
    return null;
  }
  $('#sumLines').innerHTML = t.lines
    .map((l) => `<div class="line"><img src="${esc(l.p.image)}" alt="" loading="lazy"><div class="line__info"><strong>${esc(l.p.name)}</strong><small>${l.qty} × ${money(l.p.price)}</small></div><div class="line__price">${money(l.total)}</div></div>`)
    .join('');
  $('#sumTotals').innerHTML = `${freeMeter(cfg, t.subtotal, 'checkout')}
    <div class="sum sum--muted" style="margin-top:10px"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
    ${t.discount ? `<div class="sum sum--save"><span>Discount <small>${esc(coupon.code)}</small></span><span>−${money(t.discount)}</span></div>` : ''}
    ${t.pts?.off ? `<div class="sum sum--save"><span>Points <small>${n0(t.pts.used)}</small></span><span>−${money(t.pts.off)}</span></div>` : ''}
    ${t.pts?.reward ? `<div class="sum sum--save"><span>${esc(products.find((p) => p.id === t.pts.reward.product)?.name || '')} <small>${n0(t.pts.reward.points)} points</small></span><span>Free</span></div>` : ''}
    <div class="sum sum--muted"><span>Delivery${city() ? ` <small>to ${esc(city())}</small>` : ''}</span><span>${t.shipping ? money(t.shipping) : 'Free'}</span></div>
    <div class="sum sum--total"><span>Total</span><span>${money(t.total)}</span></div>`;
  renderPts(t);
  return t;
}

const copyBox = (v) => `<span class="copy"><span>${esc(v)}</span><button type="button" data-copy="${esc(v)}">Copy</button></span>`;
function renderPay() {
  const method = form.payment.value;
  const box = $('#payInstr');
  if (!method) { box.innerHTML = ''; return; }
  const t = priced();
  file = null;
  if (method === 'cod') {
    box.innerHTML = `<div class="pay-instr"><ol><li>Place your order. We call you to confirm it and set the delivery time.</li><li>Pay the courier <b>${money(t.total)}</b> in cash when your order arrives. Having the exact amount ready helps.</li></ol></div>`;
    return;
  }
  const to = method === 'vodafone'
    ? `<li>Send <b>${money(t.total)}</b> from any e-wallet (${WALLETS.join(', ')}) to ${cfg.vodafoneCash ? copyBox(cfg.vodafoneCash) : '<b>(number not set yet)</b>'}</li>`
    : `<li>Send <b>${money(t.total)}</b> with InstaPay to ${cfg.instapay ? copyBox(cfg.instapay) : '<b>(address not set yet)</b>'}${cfg.instapayLink ? `<br><a class="btn btn--ink btn--sm" style="margin-top:10px" href="${esc(cfg.instapayLink)}" target="_blank" rel="noopener">Open payment link</a>` : ''}</li>`;
  box.innerHTML = `<div class="pay-instr">
      <ol>${to}<li>Type the ${method === 'vodafone' ? 'wallet number you sent from' : 'InstaPay name or reference'} below.</li><li>Add a screenshot of the transfer. We need it to confirm your payment.</li></ol>
    </div>
    <div class="fields" style="margin-top:16px">
      <div class="field field--full"><label for="payerRef">${method === 'vodafone' ? 'Wallet number you sent from, or transaction ID' : 'Your InstaPay name or transaction reference'}</label>
        <input id="payerRef" name="payerRef" maxlength="60" required><span class="err"></span></div>
      <div class="field field--full"><span style="font-weight:700;font-size:.95rem">Transfer screenshot</span>
        <label class="drop" id="drop" tabindex="0" role="button" aria-describedby="shotErr"><input type="file" id="shot" accept="image/jpeg,image/png,image/webp" hidden><span id="dropText">Drop the image here or click to choose (max 4 MB)</span></label>
        <span class="err" data-err="screenshot" id="shotErr"></span></div>
    </div>`;
  file = null;
  const drop = $('#drop'), input = $('#shot');
  const take = (f) => {
    const err = $('[data-err="screenshot"]');
    err.textContent = '';
    drop.classList.remove('has-err');
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { err.textContent = 'Use a JPG, PNG or WebP image'; return; }
    if (f.size > 4 * 1024 * 1024) { err.textContent = 'The image is larger than 4 MB'; return; }
    file = f;
    const url = URL.createObjectURL(f);
    $('#dropText').innerHTML = `${esc(f.name)}<img src="${url}" alt="Transfer screenshot preview">`;
  };
  input.addEventListener('change', () => take(input.files[0]));
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
  drop.addEventListener('drop', (e) => take(e.dataTransfer.files[0]));
}

const fieldOf = (name) => (name === 'payment' ? $('[data-for="payment"]') : form.elements[name]?.closest('.field'));
function setErr(name, msg) {
  const f = fieldOf(name);
  if (!f) return;
  f.classList.toggle('has-err', Boolean(msg));
  const e = $('.err', f);
  if (e) e.textContent = msg || '';
}
function validate() {
  const v = (k) => (form.elements[k]?.value || '').trim();
  const errs = {};
  if (v('name').length < 2) errs.name = 'Please enter your name';
  if (!/^01[0125]\d{8}$/.test(v('phone').replace(/\s|-/g, ''))) errs.phone = 'An 11-digit Egyptian mobile starting with 010, 011, 012 or 015';
  if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) errs.email = 'Check your email address';
  if (!cfg.governorates.includes(v('city'))) errs.city = 'Choose your governorate';
  if (v('area').length < 2) errs.area = 'Please enter your area';
  if (v('address').length < 8) errs.address = 'Please enter the full address';
  if (!form.payment.value) errs.payment = 'Choose a payment method';
  else if (form.payment.value !== 'cod' && v('payerRef').length < 4) errs.payerRef = 'Enter the number you paid from or the transaction reference';
  // a transfer needs its screenshot
  if (form.payment.value && form.payment.value !== 'cod' && !file) errs.screenshot = 'Add a screenshot of the transfer';
  ['name', 'phone', 'email', 'city', 'area', 'address', 'payment', 'payerRef'].forEach((k) => setErr(k, errs[k]));
  const se = $('[data-err="screenshot"]');
  if (se) { se.textContent = errs.screenshot || ''; $('#drop')?.classList.toggle('has-err', Boolean(errs.screenshot)); }
  return errs;
}

if (renderSummary()) {
  renderCoupon();
  loadPoints();
  const fromLink = new URLSearchParams(location.search).get('code') || sessionStorage.getItem(CODE_KEY);
  if (fromLink) checkCoupon(fromLink, { quiet: !new URLSearchParams(location.search).get('code') });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'payment') { setErr('payment', ''); renderPay(); }
    if (e.target.name === 'city') { renderSummary(); if (form.payment.value) renderPay(); recheck(); }
  });
  form.addEventListener('input', (e) => e.target.name && fieldOf(e.target.name)?.classList.contains('has-err') && setErr(e.target.name, ''));
  form.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = 'Copy it manually'; }
    setTimeout(() => (b.textContent = 'Copy'), 1800);
  });
  document.addEventListener('cart:change', () => { if (renderSummary()) renderPay(); recheck(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = $('#formErr');
    errBox.hidden = true;
    const errs = validate();
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      (first === 'payment' ? form.querySelector('[name=payment]') : first === 'screenshot' ? $('#drop') : form.elements[first])?.focus();
      errBox.textContent = 'Please check the fields marked in red.';
      errBox.hidden = false;
      return;
    }
    const fd = new FormData();
    ['name', 'phone', 'email', 'city', 'area', 'address', 'notes', 'payerRef'].forEach((k) => fd.append(k, (form.elements[k]?.value || '').trim()));
    if (customer && $('#saveAddress').checked) fd.append('saveAddress', '1');
    fd.append('payment', form.payment.value);
    fd.append('items', JSON.stringify(cart.get()));
    if (coupon) fd.append('coupon', coupon.code);
    const tp = priced().pts;
    if (tp?.used) fd.append('points', String(tp.used));
    if (tp?.reward) fd.append('reward', tp.reward.product);
    if (file) fd.append('screenshot', file);
    const btn = $('#submitBtn');
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      const res = await fetch('/api/orders', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        Object.entries(data.errors || {}).forEach(([k, m]) => (k === 'screenshot' ? ($('[data-err="screenshot"]').textContent = m) : k === 'coupon' ? (coupon = null, sessionStorage.removeItem(CODE_KEY), couponOpen = true, renderCoupon(m), renderSummary()) : k === 'points' ? renderPts(priced(), m) : setErr(k, m)));
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }
      cart.clear();
      sessionStorage.removeItem(CODE_KEY);
      go(`/order?id=${encodeURIComponent(data.id)}`);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.hidden = false;
      btn.disabled = false;
      btn.textContent = 'Place order';
    }
  });
}
reveal();
