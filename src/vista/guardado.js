// Guarda las partidas en el navegador (IndexedDB copia el estado tal cual): seis lugares por modo.
const VERSION = 3; // subir cuando cambie la forma del estado: las partidas viejas se descartan
export const LUGARES = 6;
export const MODOS_GUARDADOS = ['expansion', 'oleadas', 'asedio'];
/** En qué lista va: los actos finales se juegan como Oleadas y Asedio, pero son de la aventura. */
export const modoGuardado = ({ modo, episodio }) => (episodio ? 'expansion' : modo);
export const clave = (estado) => `${modoGuardado(estado)}-${estado.lugar}`;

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

export const guardar = (estado) => usar('readwrite', (a) => a.put({ version: VERSION, fecha: Date.now(), estado }, clave(estado)));
/** Guarda una partida con su nombre nuevo, sin tocar cuándo se jugó. `g`: { estado, fecha }. */
export const renombrar = ({ estado, fecha }) => usar('readwrite', (a) => a.put({ version: VERSION, fecha, estado }, clave(estado)));
export const borrar = (estado) => usar('readwrite', (a) => a.delete(clave(estado)));

/** Deja guardadas exactamente estas partidas. Va todo junto: si algo falla, queda lo que había. */
export const reponer = (partidas) => usar('readwrite', (a) => {
  a.clear();
  for (const p of partidas) if (MODOS_GUARDADOS.includes(p.estado.modo) && p.estado.lugar >= 0 && p.estado.lugar < LUGARES) a.put(p, clave(p.estado));
});

/** Las de antes de la 98 tenían otras dificultades, y la más alta era lo que hoy es Tranquilo: siguen ahí. */
function conEscala(guardada) {
  const { estado } = guardada;
  if (!estado.escala) for (const e of [estado, estado.cueva?.mapa]) if (e) Object.assign(e, { dificultad: 'facil', escala: 2 });
  return guardada;
}

/** Todas las partidas guardadas, la más reciente primero. */
export async function cargarTodas() {
  await mudarViejas();
  const claves = MODOS_GUARDADOS.flatMap((modo) => Array.from({ length: LUGARES }, (_, lugar) => clave({ modo, lugar })));
  const pedidos = await usar('readonly', (a) => claves.map((k) => a.get(k)));
  return pedidos.map((p) => p.result).filter((g) => g?.version === VERSION).map(conEscala).sort((a, b) => b.fecha - a.fecha);
}

/** Antes había una sola partida por modo: pasa al primer lugar libre. La vieja se borra recién cuando la copia quedó hecha. */
async function mudarViejas() {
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
