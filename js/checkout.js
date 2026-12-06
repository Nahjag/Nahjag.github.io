import { $, $$, esc, money, icon, boot, reveal, cart, cartTotals, WALLETS, go, freeMeter, googleButton } from './common.js';

const { products, cfg, me } = await boot('');
const form = $('#form');
let file = null;

const city = () => form.elements.city?.value || '';
const totals = () => cartTotals(products, cfg, city());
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
  const t = totals();
  if (!t.lines.length) {
    form.innerHTML = `<div class="panel empty" style="grid-column:1/-1">${icon('flame', 'anim-flicker')}<p>Your cart is empty.</p><a class="btn btn--red" href="/menu">See the menu</a></div>`;
    return null;
  }
  $('#sumLines').innerHTML = t.lines
    .map((l) => `<div class="line"><img src="${esc(l.p.image)}" alt="" loading="lazy"><div class="line__info"><strong>${esc(l.p.name)}</strong><small>${l.qty} × ${money(l.p.price)}</small></div><div class="line__price">${money(l.total)}</div></div>`)
    .join('');
  $('#sumTotals').innerHTML = `${freeMeter(cfg, t.subtotal, 'checkout')}
    <div class="sum sum--muted" style="margin-top:10px"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
    <div class="sum sum--muted"><span>Delivery${city() ? ` <small>to ${esc(city())}</small>` : ''}</span><span>${t.shipping ? money(t.shipping) : 'Free'}</span></div>
    <div class="sum sum--total"><span>Total</span><span>${money(t.total)}</span></div>`;
  return t;
}

const copyBox = (v) => `<span class="copy"><span>${esc(v)}</span><button type="button" data-copy="${esc(v)}">Copy</button></span>`;
function renderPay() {
  const method = form.payment.value;
  const box = $('#payInstr');
  if (!method) { box.innerHTML = ''; return; }
  const t = totals();
  file = null;
  if (method === 'cod') {
    box.innerHTML = `<div class="pay-instr"><ol><li>Place your order. We call you to confirm it and set the delivery time.</li><li>Pay the courier <b>${money(t.total)}</b> in cash when your order arrives. Having the exact amount ready helps.</li></ol></div>`;
    return;
  }
  const to = method === 'vodafone'
    ? `<li>Send <b>${money(t.total)}</b> from any e-wallet (${WALLETS.join(', ')}) to ${cfg.vodafoneCash ? copyBox(cfg.vodafoneCash) : '<b>(number not set yet)</b>'}</li>`
    : `<li>Send <b>${money(t.total)}</b> with InstaPay to ${cfg.instapay ? copyBox(cfg.instapay) : '<b>(address not set yet)</b>'}${cfg.instapayLink ? `<br><a class="btn btn--ink btn--sm" style="margin-top:10px" href="${esc(cfg.instapayLink)}" target="_blank" rel="noopener">Open payment link</a>` : ''}</li>`;
  box.innerHTML = `<div class="pay-instr">
      <ol>${to}<li>Type the ${method === 'vodafone' ? 'wallet number you sent from' : 'InstaPay name or reference'} below.</li><li>Add a screenshot of the transfer if you can. It helps us confirm faster.</li></ol>
    </div>
    <div class="fields" style="margin-top:16px">
      <div class="field field--full"><label for="payerRef">${method === 'vodafone' ? 'Wallet number you sent from, or transaction ID' : 'Your InstaPay name or transaction reference'}</label>
        <input id="payerRef" name="payerRef" maxlength="60" required><span class="err"></span></div>
      <div class="field field--full"><span style="font-weight:700;font-size:.95rem">Transfer screenshot (optional)</span>
        <label class="drop" id="drop"><input type="file" id="shot" accept="image/jpeg,image/png,image/webp" hidden><span id="dropText">Drop the image here or click to choose (max 4 MB)</span></label>
        <span class="err" data-err="screenshot"></span></div>
    </div>`;
  file = null;
  const drop = $('#drop'), input = $('#shot');
  const take = (f) => {
    const err = $('[data-err="screenshot"]');
    err.textContent = '';
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { err.textContent = 'Use a JPG, PNG or WebP image'; return; }
    if (f.size > 4 * 1024 * 1024) { err.textContent = 'The image is larger than 4 MB'; return; }
    file = f;
    const url = URL.createObjectURL(f);
    $('#dropText').innerHTML = `${esc(f.name)}<img src="${url}" alt="Transfer screenshot preview">`;
  };
  input.addEventListener('change', () => take(input.files[0]));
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
  ['name', 'phone', 'email', 'city', 'area', 'address', 'payment', 'payerRef'].forEach((k) => setErr(k, errs[k]));
  return errs;
}

if (renderSummary()) {
  form.addEventListener('change', (e) => {
    if (e.target.name === 'payment') { setErr('payment', ''); renderPay(); }
    if (e.target.name === 'city') { renderSummary(); if (form.payment.value) renderPay(); }
  });
  form.addEventListener('input', (e) => e.target.name && fieldOf(e.target.name)?.classList.contains('has-err') && setErr(e.target.name, ''));
  form.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = 'Copy it manually'; }
    setTimeout(() => (b.textContent = 'Copy'), 1800);
  });
  document.addEventListener('cart:change', () => { if (renderSummary()) renderPay(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = $('#formErr');
    errBox.hidden = true;
    const errs = validate();
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      (first === 'payment' ? form.querySelector('[name=payment]') : form.elements[first])?.focus();
      errBox.textContent = 'Please check the fields marked in red.';
      errBox.hidden = false;
      return;
    }
    const fd = new FormData();
    ['name', 'phone', 'email', 'city', 'area', 'address', 'notes', 'payerRef'].forEach((k) => fd.append(k, (form.elements[k]?.value || '').trim()));
    if (customer && $('#saveAddress').checked) fd.append('saveAddress', '1');
    fd.append('payment', form.payment.value);
    fd.append('items', JSON.stringify(cart.get()));
    if (file) fd.append('screenshot', file);
    const btn = $('#submitBtn');
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      const res = await fetch('/api/orders', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        Object.entries(data.errors || {}).forEach(([k, m]) => (k === 'screenshot' ? ($('[data-err="screenshot"]').textContent = m) : setErr(k, m)));
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }
      cart.clear();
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
