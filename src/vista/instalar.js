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
/** Vuelve a bajar todos los archivos y reabre el juego. No toca partidas ni brasas, que se guardan aparte. */
async function actualizar() {
  if (!navigator.onLine) throw new Error('sin internet'); // la copia guardada respondería igual y parecería actualizado
  const registro = await navigator.serviceWorker?.getRegistration();
  await registro?.update();
  const bajados = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin));
  const respuestas = await Promise.all([...new Set([location.origin + location.pathname, ...bajados])].map((u) => fetch(u, { cache: 'reload' })));
  if (respuestas.some((r) => !r.ok)) throw new Error('faltan archivos');
  await Promise.all(respuestas.map((r) => r.arrayBuffer()));
  location.reload();
}
const botonActualizar = document.getElementById('actualizar');
botonActualizar.addEventListener('click', async () => {
  botonActualizar.disabled = true;
  botonActualizar.textContent = 'Actualizando…';
  try { await actualizar(); } catch {
    botonActualizar.disabled = false;
    botonActualizar.textContent = 'No se pudo. Revisá internet y tocá de nuevo';
  }
});

if ('serviceWorker' in navigator) addEventListener('load', () => guardarCopia().catch(() => { /* sin copia: el juego anda igual, con internet */ }));
