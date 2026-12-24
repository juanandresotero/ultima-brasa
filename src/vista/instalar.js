// Permite instalar el juego como una aplicación y abrirlo sin internet después de la primera vez.
const boton = document.getElementById('instalar');
const esApple = /iPhone|iPad|iPod/.test(navigator.userAgent);
const instalado = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
let pedido = null;

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  pedido = e;
  boton.hidden = false;
});
addEventListener('appinstalled', () => { boton.hidden = true; });
if (esApple && !instalado) boton.hidden = false;
boton.addEventListener('click', async () => {
  if (!pedido) { boton.textContent = 'En Safari: Compartir y después "Agregar a inicio"'; return; }
  pedido.prompt();
  await pedido.userChoice;
  pedido = null;
  boton.hidden = true;
});

/** Guarda todo lo que la página ya bajó, para que abra sin conexión. */
async function guardarCopia() {
  await navigator.serviceWorker.register('sw.js');
  const bajados = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin));
  const copia = await caches.open('ultima-brasa');
  await copia.addAll([...new Set([location.origin + location.pathname, ...bajados])]);
}
if ('serviceWorker' in navigator) addEventListener('load', () => guardarCopia().catch(() => { /* sin copia: el juego anda igual, con internet */ }));
