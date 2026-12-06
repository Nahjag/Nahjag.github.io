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
})();
