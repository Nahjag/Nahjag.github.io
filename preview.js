// Preview copy: no server behind it. Data comes from /api/*.json; ordering, accounts and reviews are off.
(() => {
  const real = window.fetch.bind(window);
  const FILES = { '/api/products': '/api/products.json', '/api/config': '/api/config.json', '/api/reviews': '/api/reviews.json' };
  const MSG = 'This is a preview of the Dragon Blaze shop. Ordering opens soon!';
  const json = (status, o) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  window.fetch = (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return real(input, init);
    const method = String(init.method || 'GET').toUpperCase();
    if (method === 'GET' && FILES[url.pathname]) return real(FILES[url.pathname]);
    if (method === 'GET' && url.pathname === '/api/auth/me') return Promise.resolve(json(200, { user: null }));
    return Promise.resolve(json(method === 'GET' ? 404 : 403, { error: MSG }));
  };
  const css = document.createElement('style');
  css.textContent = '.preview-ribbon{position:fixed;inset-inline-start:12px;bottom:12px;z-index:9999;padding:.45em .9em;border-radius:999px;background:#141312;color:#f79f1a;font:700 12px/1.2 system-ui,sans-serif;letter-spacing:.02em;box-shadow:0 6px 18px rgba(0,0,0,.25);pointer-events:none}';
  document.head.append(css);
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('div');
    b.className = 'preview-ribbon';
    b.textContent = 'Preview · ordering opens soon';
    document.body.append(b);
  });
})();
