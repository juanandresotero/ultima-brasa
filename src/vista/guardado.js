// Guarda las partidas en el navegador (IndexedDB copia el estado tal cual): seis lugares por modo, para cada personaje (personajes.js).
import { alUltimoActo } from '../reglas/episodio3.js';
import { claveDe } from './personajes.js';

const VERSION = 3; // subir cuando cambie la forma del estado: las partidas viejas se descartan
export const LUGARES = 6;
export const MODOS_GUARDADOS = ['expansion', 'oleadas', 'asedio'];
/** En qué lista va. Hasta la 226 los actos finales se jugaban como Oleadas y Asedio, pero eran de la aventura. */
export const modoGuardado = ({ modo, episodio }) => (episodio ? 'expansion' : modo);
export const clave = (estado) => `${modoGuardado(estado)}-${estado.lugar}`;
/** Con qué nombre queda en la base: el del lugar y, salvo para el primer personaje, de quién es. */
const enBase = (estado, personaje) => claveDe(clave(estado), personaje);
const todas = (personaje) => MODOS_GUARDADOS.flatMap((modo) => Array.from({ length: LUGARES }, (_, lugar) => enBase({ modo, lugar }, personaje)));

function abrir() {
  return new Promise((bien, mal) => {
    const pedido = indexedDB.open('ultima-brasa', 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('partidas');
    pedido.onsuccess = () => bien(pedido.result);
    pedido.onerror = () => mal(pedido.error);
  });
}

async function usar(modo, accion) {
  const base = await abrir();
  try {
    return await new Promise((bien, mal) => {
      const t = base.transaction('partidas', modo);
      const pedidos = accion(t.objectStore('partidas'));
      t.oncomplete = () => bien(pedidos);
      t.onerror = t.onabort = () => mal(t.error);
    });
  } finally {
    base.close();
  }
}

/** Los caminos y las zonas se vuelven a calcular solos: se sacan mientras el navegador copia la partida (lo hace en el momento, dentro de `put`) y se devuelven enseguida. Eran la mayor parte de lo que se copiaba. */
function sinLoCalculado(estado, copiar) {
  const guardadas = [estado, ...estado.construcciones].filter((o) => o.rutas).map((o) => [o, o.rutas]);
  for (const [o] of guardadas) delete o.rutas;
  try { return copiar(); } finally { for (const [o, rutas] of guardadas) o.rutas = rutas; }
}
export const guardar = (estado) => usar('readwrite', (a) => sinLoCalculado(estado, () => a.put({ version: VERSION, fecha: Date.now(), estado }, enBase(estado))));
/** Guarda una partida con su nombre nuevo, sin tocar cuándo se jugó. `g`: { estado, fecha }. */
export const renombrar = ({ estado, fecha }) => usar('readwrite', (a) => a.put({ version: VERSION, fecha, estado }, enBase(estado)));
export const borrar = (estado) => usar('readwrite', (a) => a.delete(enBase(estado)));
/** Borra todas las partidas de un personaje. */
export const borrarLasDe = (personaje) => usar('readwrite', (a) => { for (const k of todas(personaje)) a.delete(k); });

/** Deja guardadas exactamente estas partidas para el personaje de ahora; las de los demás no se tocan. Va todo junto: si algo falla, queda lo que había. */
export const reponer = (partidas) => usar('readwrite', (a) => {
  for (const k of todas()) a.delete(k);
  for (const p of partidas) if (MODOS_GUARDADOS.includes(p.estado.modo) && p.estado.lugar >= 0 && p.estado.lugar < LUGARES) a.put(p, enBase(p.estado));
});

/** Las de antes de la 98 tenían otras dificultades, y la más alta era lo que hoy es Tranquilo: siguen ahí. */
function conEscala(guardada) {
  const { estado } = guardada;
  if (!estado.escala) for (const e of [estado, estado.cueva?.mapa]) if (e) Object.assign(e, { dificultad: 'facil', escala: 2 });
  return guardada;
}

/** Todas las partidas guardadas de un jugador (sin decir cuál, el de ahora), la más reciente primero. */
export async function cargarTodas(personaje) {
  await mudarViejas();
  const pedidos = await usar('readonly', (a) => todas(personaje).map((k) => a.get(k)));
  return pedidos.map((p) => p.result).filter((g) => g?.version === VERSION).map(conEscala).map((g) => ({ ...g, estado: alUltimoActo(g.estado) })).sort((a, b) => b.fecha - a.fecha);
}

/** Antes había una sola partida por modo: pasa al primer lugar libre. La vieja se borra recién cuando la copia quedó hecha. */
async function mudarViejas() {
  if (claveDe('') !== '') return; // eso era de antes de los personajes: es del primero
  for (const modo of MODOS_GUARDADOS) {
    const [vieja, ...lugares] = await usar('readonly', (a) => [a.get(modo), ...Array.from({ length: LUGARES }, (_, lugar) => a.get(clave({ modo, lugar })))]);
    const libre = lugares.findIndex((p) => !p.result);
    if (!vieja.result || libre < 0) continue;
    vieja.result.estado.lugar = libre;
    await usar('readwrite', (a) => {
      a.put(vieja.result, clave({ modo, lugar: libre }));
      a.delete(modo);
    });
  }
}
