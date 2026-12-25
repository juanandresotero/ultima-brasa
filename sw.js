// Siempre busca la versión nueva; si no hay internet, usa la última copia guardada.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/** El hosting deja reusar cada archivo 10 minutos sin consultar: así se vería el juego viejo, o mezclado con el nuevo. */
async function pedirFresco(request) {
  const r = await fetch(request, { cache: 'no-cache' });
  if (!r.ok || r.redirected) return r;
  const headers = new Headers(r.headers);
  headers.set('Cache-Control', 'no-cache');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers });
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || request.cache === 'no-store' || !request.url.startsWith(self.location.origin)) return;
  e.respondWith((async () => {
    const copia = await caches.open('ultima-brasa');
    try {
      const r = await pedirFresco(request);
      if (r.ok) e.waitUntil(copia.put(request, r.clone()));
      return r;
    } catch {
      return (await copia.match(request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
