// Siempre busca la versión nueva; si no hay internet, usa la última copia guardada.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return;
  e.respondWith((async () => {
    const copia = await caches.open('ultima-brasa');
    try {
      const r = await fetch(request);
      if (r.ok) e.waitUntil(copia.put(request, r.clone()));
      return r;
    } catch {
      return (await copia.match(request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
