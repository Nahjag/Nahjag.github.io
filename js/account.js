import { $, $$, esc, money, icon, boot, reveal, go, resetMe, googleButton, mountReview, trackHtml } from './common.js';

const { cfg, me, map } = await boot('account');
const box = $('#acct');
const params = new URLSearchParams(location.search);
const STATUS = { pending: 'Waiting for our call', paid: 'Payment confirmed', shipped: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
const head = (script, title, lead = '') => {
  $('#acctScript').textContent = script;
  $('#acctTitle').textContent = title;
  $('#acctLead').textContent = lead;
  $('#acctLead').hidden = !lead;
};

async function post(url, body, method = 'POST') {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong. Please try again.');
    err.fields = data.errors || {};
    err.status = res.status;
    throw err;
  }
  return data;
}
const field = (name, label, attrs = '', full = false, value = '') =>
  `<div class="field${full ? ' field--full' : ''}"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" value="${esc(value)}" ${attrs}><span class="err"></span></div>`;
function showErrors(form, fields = {}, msg = '') {
  $$('.field', form).forEach((f) => {
    const input = $('input, select', f);
    const m = input && fields[input.name];
    f.classList.toggle('has-err', Boolean(m));
    const e = $('.err', f);
    if (e) e.textContent = m || '';
  });
  const w = $('.warn', form);
  if (w) { w.textContent = msg; w.hidden = !msg; }
}
// run a form's submit with a busy button and red fields on error
function handle(form, fn) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button[type=submit]', form), label = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'One moment…';
    try {
      showErrors(form);
      await fn(Object.fromEntries(new FormData(form)));
    } catch (err) {
      showErrors(form, err.fields, err.message);
    }
    btn.disabled = false;
    btn.innerHTML = label;
  });
}
const GOOGLE_MSG = {
  cancelled: 'Google sign-in was cancelled. You can try again or use your email.',
  failed: 'Google sign-in did not work. Please try again.',
  unverified: 'The email on that Google account is not verified, so we could not use it.',
  invite: 'This invite has expired or was already used. Ask the shop owner for a new one.',
  wrongemail: 'That Google account has a different email from the invite. Choose the Google account with the invited email.',
  taken: 'That Google account is already linked to another account here.',
  blocked: 'This account is turned off. Message us if you think this is a mistake.',
  off: 'Google sign-in is not available right now. Please use your email.',
};
const safeNext = (n) => (n && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') ? n : '');
// one sign-in page for everyone: the team goes on to the dashboard, customers back to the shop
const afterSignIn = (r) => {
  if (r.twoFactor) return twoStep(safeNext(params.get('next')));
  resetMe();
  const next = safeNext(params.get('next'));
  if (r.user.staff) return go(next.startsWith('/admin') ? next : '/admin');
  go(next && !next.startsWith('/admin') ? next : '/account');
};

/* ---------- two-step sign-in: the 6-digit code from the authenticator app ---------- */
function twoStep(next) {
  head('One more step', 'Type your code', 'Open your authenticator app and type the 6-digit code for Dragon Blaze.');
  history.replaceState(null, '', `/account?step=2fa${next ? `&next=${encodeURIComponent(next)}` : ''}`);
  box.innerHTML = `<form class="panel acct__narrow" id="codeForm" novalidate>
      <div class="fields">${field('code', 'Code from the app', 'inputmode="numeric" autocomplete="one-time-code" maxlength="11" required', true)}</div>
      <p class="hint" style="margin-top:6px">Lost your phone? Type one of your backup codes instead (like abcd-efgh).</p>
      <div class="warn" hidden></div>
      <button class="btn btn--red btn--block" type="submit">Continue</button>
      <p class="acct__alt"><a href="/account${next ? `?next=${encodeURIComponent(next)}` : ''}">Start again</a></p>
    </form>`;
  $('#f-code').focus();
  handle($('#codeForm'), async (v) => {
    const r = await post('/api/auth/2fa', { code: v.code });
    resetMe();
    go(r.next || '/account');
  });
}

/* ---------- a team invite (from the emailed link) ---------- */
if (params.get('invite')) {
  const token = params.get('invite');
  const ROLE = { owner: 'Owner', manager: 'Manager', staff: 'Staff' };
  const res = await fetch(`/api/invites/${encodeURIComponent(token)}`);
  const d = await res.json().catch(() => ({}));
  const gMsg = GOOGLE_MSG[params.get('google')];
  const note = gMsg ? `<div class="warn acct__note" role="alert">${esc(gMsg)}</div>` : '';
  if (!res.ok) {
    head('Team invite', 'This invite does not work', '');
    box.innerHTML = `${note}<div class="panel acct__narrow" style="text-align:center"><p>${esc(d.error || 'This invite has expired or was already used.')}</p><div class="actions" style="justify-content:center;margin-top:16px"><a class="btn btn--ghost" href="/">Go to the shop</a></div></div>`;
  } else {
    head('Join the team', 'You are invited', `${d.by || 'The shop owner'} invited you to the Dragon Blaze dashboard as ${ROLE[d.role] || d.role}.`);
    const here = `/account?invite=${encodeURIComponent(token)}`;
    const gBtn = (label) => (d.googleReady ? googleButton('/admin', label).replace('href="/api/auth/google?', `href="/api/auth/google?invite=${encodeURIComponent(token)}&amp;`) : '');
    const card = (html) => `${note}<div class="panel acct__narrow invite"><p class="invite__to">${icon('crown')}<span>Invite for <b>${esc(d.email)}</b></span></p>${html}</div>`;
    if (me && d.match) {
      box.innerHTML = card(`<p>You are signed in with this email. Accept to open the dashboard.</p><div class="warn" hidden></div><button class="btn btn--red btn--block" type="button" id="acceptBtn">Accept and open the dashboard</button>`);
      $('#acceptBtn').addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        try {
          await post(`/api/invites/${encodeURIComponent(token)}/accept`, {});
          resetMe();
          go('/admin');
        } catch (err) {
          const w = $('.warn', box);
          w.textContent = err.message;
          w.hidden = false;
          e.currentTarget.disabled = false;
        }
      });
    } else if (me) {
      box.innerHTML = card(`<p>You are signed in as <b>${esc(me.email)}</b>, but this invite is for another email. Sign out, then open the invite again.</p><button class="btn btn--ghost btn--block" type="button" data-out>Sign out</button>`);
    } else if (d.hasAccount) {
      box.innerHTML = card(`<p>You already have an account with this email. Log in, and the invite opens again for you to accept.</p>
        ${gBtn('Continue with Google')}
        <a class="btn btn--red btn--block" href="/account?next=${encodeURIComponent(here)}">Log in with my email</a>`);
    } else {
      box.innerHTML = card(`${gBtn('Continue with Google')}${d.googleReady ? '<p class="or"><span>or choose a password</span></p>' : ''}
        <form id="joinForm" novalidate>
          <div class="fields">
            ${field('name', 'Full name', 'autocomplete="name" maxlength="60" required', true)}
            ${field('password', 'Password', 'type="password" autocomplete="new-password" minlength="8" required', true)}
          </div>
          <p class="hint" style="margin-top:6px">8 or more characters. You sign in with ${esc(d.email)}.</p>
          <div class="warn" hidden></div>
          <button class="btn btn--red btn--block" type="submit">Join the team</button>
        </form>`);
      handle($('#joinForm'), async (v) => {
        await post(`/api/invites/${encodeURIComponent(token)}/accept`, v);
        resetMe();
        go('/admin');
      });
    }
  }
} else if (params.get('step') === '2fa') {
  twoStep(safeNext(params.get('next')));
} else if (params.get('reset')) {
  /* ---------- choose a new password (from an email link) ---------- */
  head('Fresh start', 'New password', 'Choose a password you have not used here before.');
  box.innerHTML = `<form class="panel acct__narrow" id="resetForm" novalidate>
      <div class="fields">${field('password', 'New password', 'type="password" autocomplete="new-password" minlength="8" required', true)}</div>
      <p class="hint" style="margin-top:6px">8 or more characters.</p>
      <div class="warn" hidden></div>
      <button class="btn btn--red btn--block" type="submit">Save password</button>
    </form>`;
  handle($('#resetForm'), async (v) => afterSignIn(await post('/api/auth/reset', { token: params.get('reset'), password: v.password })));
} else if (params.get('forgot')) {
  /* ---------- forgot password ---------- */
  head('No worries', 'Forgot your password?', 'Type your email and we will send you a link to choose a new one.');
  box.innerHTML = `<form class="panel acct__narrow" id="forgotForm" novalidate>
      <div class="fields">${field('email', 'Email', 'type="email" autocomplete="email" required', true)}</div>
      <div class="warn" hidden></div>
      <button class="btn btn--red btn--block" type="submit">Send the link</button>
      <p class="acct__alt"><a href="/account">Back to sign in</a></p>
    </form>`;
  handle($('#forgotForm'), async (v) => {
    await post('/api/auth/forgot', { email: v.email });
    $('#forgotForm').innerHTML = `<div class="acct__done">${icon('check')}<h2>Check your inbox</h2><p>If there is an account for <b>${esc(v.email)}</b>, the link is on its way. It works for 1 hour. Check spam too.</p></div>`;
  });
} else if (!me) {
  /* ---------- log in / sign up ---------- */
  const gMsg = GOOGLE_MSG[params.get('google')];
  const next = safeNext(params.get('next')) || '/account';
  const fid = (tab, html) => html.replaceAll('id="f-', `id="${tab}-`).replaceAll('for="f-', `for="${tab}-`);
  const or = (text) => (cfg.googleSignIn ? `<p class="or"><span>${text}</span></p>` : '');
  box.innerHTML = `${gMsg ? `<div class="warn acct__note" role="alert">${esc(gMsg)}</div>` : ''}
    <div class="authbox">
      <div class="authbox__tabs" role="tablist" aria-label="Log in or sign up">
        <button type="button" role="tab" id="tab-login" aria-controls="pane-login" data-tab="login">Log in</button>
        <button type="button" role="tab" id="tab-signup" aria-controls="pane-signup" data-tab="signup">Sign up</button>
      </div>
      <section class="panel authbox__pane" id="pane-login" role="tabpanel" aria-labelledby="tab-login">
        ${cfg.googleSignIn ? googleButton(next, 'Sign in with Google') : ''}
        ${or('or log in with your email')}
        <form id="loginForm" novalidate>
          <div class="fields">${fid('login', field('email', 'Email', 'type="email" autocomplete="email" required', true) + field('password', 'Password', 'type="password" autocomplete="current-password" required', true))}</div>
          <div class="warn" hidden></div>
          <button class="btn btn--red btn--block" type="submit">Log in</button>
          <p class="acct__alt"><a href="/account?forgot=1">Forgot your password?</a></p>
        </form>
        <p class="authbox__switch">New here? <button type="button" data-tab="signup">Create an account</button></p>
        <p class="hint authbox__team">Shop team? Sign in here too. You go straight to the dashboard.</p>
      </section>
      <section class="panel authbox__pane" id="pane-signup" role="tabpanel" aria-labelledby="tab-signup" hidden>
        ${cfg.googleSignIn ? `${googleButton(next, 'Sign up with Google')}<p class="hint authbox__ghint">One click: we take your name and email from Google, and you sign in with the same button next time.</p>` : ''}
        ${or('or sign up with your email')}
        <form id="signupForm" novalidate>
          <div class="fields">${fid('signup', `
            ${field('name', 'Full name', 'autocomplete="name" maxlength="60" required', true)}
            ${field('email', 'Email', 'type="email" autocomplete="email" required', true)}
            ${field('phone', 'Mobile (optional)', 'type="tel" inputmode="numeric" autocomplete="tel" placeholder="01xxxxxxxxx" maxlength="11"', true)}
            ${field('password', 'Password', 'type="password" autocomplete="new-password" minlength="8" required', true)}`)}
          </div>
          <p class="hint" style="margin-top:6px">8 or more characters. Orders you placed before with this email join your account.</p>
          <div class="warn" hidden></div>
          <button class="btn btn--red btn--block" type="submit">Create my account</button>
        </form>
        <p class="authbox__switch">Already have an account? <button type="button" data-tab="login">Log in</button></p>
      </section>
    </div>`;
  const HEADS = {
    login: ['Welcome back', 'Log in', 'See your orders and check out faster. You can still order without an account.'],
    signup: ['Pull up a chair', 'Create your account', 'Save your address, follow your orders and rate what you tried.'],
  };
  const tabs = $$('[role=tab]', box);
  const show = (tab, focus = false) => {
    const from = tab === 'login' ? 'signup' : 'login';
    tabs.forEach((b) => {
      const on = b.dataset.tab === tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      $(`#${b.getAttribute('aria-controls')}`).hidden = !on;
    });
    // carry the email over so nobody types it twice
    const a = $(`#${from}-email`), b = $(`#${tab}-email`);
    if (a.value && !b.value) b.value = a.value;
    head(...HEADS[tab]);
    history.replaceState(null, '', `${location.pathname}${location.search}${tab === 'signup' ? '#signup' : ''}`);
    if (focus) $(`#tab-${tab}`).focus();
  };
  $$('[data-tab]', box).forEach((b) => b.addEventListener('click', () => show(b.dataset.tab, b.getAttribute('role') !== 'tab')));
  $('.authbox__tabs').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const cur = tabs.findIndex((b) => b.getAttribute('aria-selected') === 'true');
    show(tabs[e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1 - cur].dataset.tab, true);
  });
  show(location.hash === '#signup' || params.get('tab') === 'signup' ? 'signup' : 'login');
  handle($('#loginForm'), async (v) => afterSignIn(await post('/api/auth/login', { ...v, next })));
  handle($('#signupForm'), async (v) => afterSignIn(await post('/api/auth/register', v)));
} else if (me.staff && safeNext(params.get('next')).startsWith('/admin')) {
  go(safeNext(params.get('next')));
} else if (me.staff) {
  head('Team', `Hi ${me.name.split(' ')[0]}`, 'You are signed in with a team account.');
  box.innerHTML = `<div class="panel acct__narrow" style="text-align:center"><p>Team accounts work in the dashboard.</p><div class="actions" style="justify-content:center;margin-top:16px"><a class="btn btn--red" href="/admin">Open the dashboard</a><button class="btn btn--ghost" type="button" data-out>Sign out</button></div></div>`;
} else {
  /* ---------- signed in ---------- */
  head('Welcome back', `Hi ${me.name.split(' ')[0]}`, me.google ? `${me.email} · signed in with Google` : me.email);
  box.innerHTML = `<div class="acct__grid">
      <section class="panel" aria-labelledby="ordersTitle"><h2 id="ordersTitle">${icon('bag')}Your orders</h2><div id="myOrders"><p class="hint">Loading…</p></div></section>
      <div class="acct__side">
        <section class="panel pts" id="pointsBox" aria-labelledby="ptsTitle" hidden></section>
        <form class="panel" id="detailsForm" novalidate>
          <h2>${icon('truck')}Delivery details</h2>
          <p class="hint" style="margin:-8px 0 14px">We fill these in for you at checkout.</p>
          <div class="fields">
            ${field('name', 'Full name', 'autocomplete="name" maxlength="60"', true, me.name)}
            ${field('phone', 'Mobile', 'type="tel" inputmode="numeric" autocomplete="tel" maxlength="11"', true, me.phone)}
            <div class="field field--full"><label for="f-city">Governorate</label><select id="f-city" name="city"><option value="">Choose</option>${cfg.governorates.map((g) => `<option ${g === me.city ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select><span class="err"></span></div>
            ${field('area', 'Area', 'maxlength="60"', true, me.area)}
            ${field('address', 'Full address', 'maxlength="300" autocomplete="street-address"', true, me.address)}
          </div>
          <div class="warn" hidden></div>
          <button class="btn btn--ink" type="submit">Save details</button>
        </form>
        <form class="panel" id="pwForm" novalidate>
          ${me.hasPassword
            ? `<h2>${icon('crown')}Password</h2>
          <div class="fields">${field('current', 'Current password', 'type="password" autocomplete="current-password"', true)}${field('next', 'New password', 'type="password" autocomplete="new-password" minlength="8"', true)}</div>`
            : `<h2>${icon('crown')}Add a password</h2>
          <p class="hint" style="margin:-8px 0 14px">You sign in with Google. Add a password if you also want to sign in with your email.</p>
          <div class="fields">${field('next', 'New password', 'type="password" autocomplete="new-password" minlength="8"', true)}</div>`}
          <div class="warn" hidden></div>
          <button class="btn btn--ink" type="submit">${me.hasPassword ? 'Change password' : 'Save password'}</button>
        </form>
        <button class="btn btn--ghost" type="button" data-out>Sign out</button>
      </div>
    </div>`;
  handle($('#detailsForm'), async (v) => {
    await post('/api/account', v, 'PATCH');
    resetMe();
    toastSaved($('#detailsForm'));
  });
  handle($('#pwForm'), async (v) => {
    await post('/api/account/password', v);
    $('#pwForm').reset();
    toastSaved($('#pwForm'), me.hasPassword ? 'Password changed' : 'Password saved');
    if (!me.hasPassword) {
      resetMe();
      setTimeout(() => location.reload(), 1400);
    }
  });
  loadOrders();
  loadPoints();
}

function toastSaved(form, text = 'Saved') {
  const b = $('button[type=submit]', form);
  setTimeout(() => {
    const old = b.innerHTML;
    b.innerHTML = `${icon('check')}${text}`;
    setTimeout(() => (b.innerHTML = old), 1800);
  });
}

async function loadOrders() {
  const list = await fetch('/api/account/orders').then((r) => (r.ok ? r.json() : []));
  $('#myOrders').innerHTML = list.length
    ? `<ul class="myorders">${list
        .map(
          (o) => `<li>
          <div class="myorders__top"><a href="/order?id=${encodeURIComponent(o.id)}"><b>${esc(o.id)}</b></a><span class="status-pill" data-s="${esc(o.status)}">${o.payment === 'cod' || o.status !== 'pending' ? STATUS[o.status] : 'Checking your transfer'}</span></div>
          <p>${o.items.map((i) => `${esc(i.name)} × ${i.qty}${i.reward ? ' (free with points)' : ''}`).join(', ')}</p>
          ${trackHtml(o)}
          <div class="myorders__foot"><small>${new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · ${esc(o.city)}</small><b>${money(o.total)}</b></div>
          ${o.status !== 'cancelled' && !o.reviewed ? `<button class="btn btn--yellow btn--sm" type="button" data-rate="${esc(o.id)}" aria-expanded="false">${icon('heart')}Rate this order</button><div class="myorders__rate" hidden></div>` : o.reviewed ? `<small class="myorders__rated">${icon('heart')}You rated this order. Thank you!</small>` : ''}
        </li>`
        )
        .join('')}</ul>`
    : `<div class="acct__empty">${icon('chili', 'anim-swing')}<p>No orders yet. Your first fire is one click away.</p><a class="btn btn--red" href="/menu">See the menu</a></div>`;
}

// the customer's points: what they have, what it is worth, what they can get and how it moved
const KIND = { earn: 'Earned', unearn: 'Taken back', redeem: 'Spent', refund: 'Given back', welcome: 'Welcome gift', adjust: 'From the shop' };
async function loadPoints() {
  const d = await fetch('/api/account/points').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const el = $('#pointsBox');
  if (!d || (!d.enabled && !d.balance)) return;
  const R = d.rules, worth = Math.floor(d.balance / (R.pointsPerPound || 1));
  const day = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const rewards = (R.rewards || []).map((r) => ({ ...r, p: map.get(r.product) })).filter((r) => r.p);
  el.innerHTML = `<h2 id="ptsTitle">${icon('coin')}Your points</h2>
    <div class="pts__bal"><b>${d.balance.toLocaleString('en-US')}</b><span>points${d.enabled && worth > 0 ? `<br>worth <b>${money(worth)}</b> off` : ''}</span></div>
    ${d.enabled
      ? `<p class="hint">Earn <b>${R.earnPer100} points</b> for every 100 EGP you spend, once your order is delivered. At checkout, ${R.pointsPerPound} points take 1 EGP off${R.minRedeem ? ` (from ${R.minRedeem} points` : ' ('}, up to ${R.maxPct}% of the order).</p>`
      : `<p class="hint">Points are paused right now. Your balance is kept for you.</p>`}
    ${rewards.length ? `<h3 class="pts__h">Get it free with points</h3><ul class="pts__rewards">${rewards.map((r) => {
      const need = r.points - d.balance;
      return `<li><span>${esc(r.p.name)}</span><b>${r.points.toLocaleString('en-US')} pts</b><small class="${need > 0 ? '' : 'is-ready'}">${need > 0 ? `${need.toLocaleString('en-US')} more to go` : 'Ready at checkout'}</small></li>`;
    }).join('')}</ul>` : ''}
    ${d.history.length ? `<details class="pts__more"><summary>Points history</summary><ul class="pts__hist">${d.history.map((h) => `<li><span>${KIND[h.kind] || esc(h.kind)}${h.orderId ? ` <small>${esc(h.orderId)}</small>` : h.note && h.kind === 'adjust' ? ` <small>${esc(h.note)}</small>` : ''}<br><small>${day(h.at)}</small></span><b class="${h.delta < 0 ? 'is-minus' : ''}">${h.delta > 0 ? '+' : '−'}${Math.abs(h.delta).toLocaleString('en-US')}</b></li>`).join('')}</ul></details>` : ''}
    ${d.enabled ? `<a class="btn btn--red btn--sm" href="/menu">Shop and earn</a>` : ''}`;
  el.hidden = false;
}

// rate an order right from the list
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-rate]');
  if (!b) return;
  const box = b.nextElementSibling;
  const open = box.hidden;
  box.hidden = !open;
  b.setAttribute('aria-expanded', String(open));
  if (open && !box.firstChild) {
    mountReview(box, { orderId: b.dataset.rate, title: `Rate ${b.dataset.rate}`, onDone: () => b.remove() });
    box.querySelector('input')?.focus();
  }
});

document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-out]')) return;
  await fetch('/api/auth/logout', { method: 'POST' });
  resetMe();
  go(params.get('invite') ? `/account?invite=${encodeURIComponent(params.get('invite'))}` : '/account');
});
reveal();
