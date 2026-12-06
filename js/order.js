import { $, esc, money, icon, boot, reveal, mountReview } from './common.js';

const { cfg, me } = await boot('');
const STATUS = { pending: 'Awaiting transfer check', paid: 'Payment confirmed', shipped: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
const PAY = { vodafone: 'E-wallet', instapay: 'InstaPay', cod: 'Cash on delivery' };
const id = new URLSearchParams(location.search).get('id') || '';
const box = $('#orderBox');

try {
  const res = await fetch(`/api/orders/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error();
  const o = await res.json();
  const cod = o.payment === 'cod';
  const msg = cod ? `Hi Dragon Blaze, I placed order ${o.id} for ${o.total} EGP and will pay cash on delivery.` : `Hi Dragon Blaze, I placed order ${o.id} for ${o.total} EGP and paid with ${PAY[o.payment]}.`;
  const wa = cfg.whatsapp ? `https://wa.me/${encodeURIComponent(cfg.whatsapp)}?text=${encodeURIComponent(msg)}` : '';
  document.title = `Order ${o.id} | Dragon Blaze`;
  const cash = cod ? ` Please have ${money(o.total)} in cash ready for the courier.` : '';
  const [title, lead] = {
    paid: ['Confirmed!', `Your order is confirmed and being packed. We'll call before the courier heads out.${cash}`],
    shipped: ['On its way!', `The courier has your order. Keep your phone close.${cash}`],
    delivered: ['Enjoy the fire!', 'Your order was delivered. Tell us how it was: it helps other spice lovers.'],
    cancelled: ['Order cancelled', "This order was cancelled. If that's a surprise, message us and we'll sort it out."],
  }[o.status] || ['Your order is in!', `${cod ? `We'll call you to confirm your order and the delivery time.${cash}` : "We'll check your transfer and call you to confirm the delivery time."} Keep your order number handy.`];
  box.innerHTML = `
    ${icon('flame', 'hero__icon anim-flicker')}
    <h1 data-split>${title}</h1>
    <div class="order-id">${esc(o.id)}</div>
    <p class="lead">${lead}</p>
    <div class="panel" data-reveal>
      <div class="sum"><span>Status</span><span class="status-pill" data-s="${esc(o.status)}">${cod && o.status === 'pending' ? 'Waiting for our call' : STATUS[o.status] || esc(o.status)}</span></div>
      <div class="sum"><span>Payment</span><b>${PAY[o.payment] || ''}</b></div>
      <hr style="border:0;border-top:1.5px dashed var(--line);margin:12px 0">
      ${o.items.map((i) => `<div class="sum"><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.lineTotal)}</span></div>`).join('')}
      <div class="sum sum--muted"><span>Delivery</span><span>${o.shipping ? money(o.shipping) : 'Free'}</span></div>
      <div class="sum sum--total"><span>Total</span><span>${money(o.total)}</span></div>
      <div class="actions">
        ${wa ? `<a class="btn btn--red" href="${wa}" target="_blank" rel="noopener">Message us on WhatsApp</a>` : ''}
        <a class="btn btn--ghost" href="/menu">Back to the menu</a>
      </div>
    </div>
    <div class="order-rate" id="orderRate" data-reveal></div>`;
  // rate it right away: an account's own order needs nothing more, a guest adds the mobile they ordered with
  if (o.canReview) {
    mountReview($('#orderRate'), {
      orderId: o.id,
      needPhone: !o.mine,
      title: o.status === 'delivered' ? 'How was your fire?' : 'Rate your order',
      note: o.status === 'delivered' ? 'We show your first name and governorate only.' : 'Tell us how ordering went now, or come back after the first shake. We show your first name and governorate only.',
    });
  } else if (o.reviewed) $('#orderRate').innerHTML = `<p class="order-rate__done">${icon('heart')}Thanks for rating this order.</p>`;
} catch {
  box.innerHTML = `${icon('flame', 'hero__icon anim-flicker')}<h1>We can't find that order</h1><p class="lead">Check the order number or message us.</p><a class="btn btn--red" href="/">Home</a>`;
}
reveal();
