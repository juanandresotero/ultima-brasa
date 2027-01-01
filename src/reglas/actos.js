// De un acto de la aventura al otro: qué lleva el héroe. Y las partes de la reliquia, que se juntan antes.
import { habilidadesTipo, RITMO } from '../datos.js';
import { PARTES } from '../datos-actos.js';
import { recalcular } from './arbol.js';
import { atributos } from './atributos.js';
import { ritmoExpansion } from './estado.js';
import { atributosHeroe, crearHeroe, soltarSobrantes } from './heroe.js';

/** Cuántas noches hay que aguantar para ganar. En Asedio, no se termina nunca. */
export const nochesDe = (estado) => (estado.modo === 'oleadas' ? RITMO.noches : Infinity);
/** ¿Lo que aprende una construcción vale para todas las de su tipo? En la aventura, siempre. */
export const aprendenJuntas = (estado) => estado.modo === 'expansion';

// --- Las partes ---

/** Se guarda una parte más. Si `todas`, también las que se le hayan pasado de largo: nadie se queda sin ellas. */
export function juntarPartes(estado, lugar, eventos, todas = false) {
  const h = estado.heroe;
  for (let i = todas ? PARTES.length - (h.partes ?? 0) : 1; i > 0 && (h.partes ?? 0) < PARTES.length; i--) {
    h.partes = (h.partes ?? 0) + 1;
    eventos.push({ tipo: 'parteFaro', x: lugar.x, y: lugar.y, numero: h.partes });
  }
}

export function tomarArmador(estado, lugar, eventos) {
  if (estado.heroe.armador) return;
  estado.heroe.partes = PARTES.length;
  estado.heroe.armador = true;
  eventos.push({ tipo: 'armador', x: lugar.x, y: lugar.y });
}

/** Partidas que ya pasaron por esas cuevas antes de que hubiera nada para encontrar: lo reciben igual. Devuelve si le dio algo. */
export function ponerPartes(estado) {
  const h = estado.heroe;
  if (!h || estado.modo !== 'expansion') return false;
  const dragon = estado.episodio === 2 || estado.amanecio || estado.mision > 6;
  const coloso = estado.episodio === 2 && (estado.amanecio || estado.mision > 6);
  const antes = `${h.partes}${h.armador}`;
  if (dragon) h.partes = PARTES.length;
  if (coloso) h.armador = true;
  return `${h.partes}${h.armador}` !== antes;
}

// --- El héroe fuera de la Expansión ---

/** En Oleadas y Asedio no está preso: arranca suelto, al lado del Núcleo, con su zorro. */
export function sumarHeroe(estado, quien) {
  const { x, y } = estado.nucleo;
  Object.assign(estado, { hogueras: [], nidos: [], hallazgos: [] });
  estado.heroe = { ...crearHeroe({ prision: { x: x + 1, y: y + 1, nido: 0 }, bonos: estado.bonos }, quien), cautivo: false };
  estado.mascota = { x: x + 2, y: y + 1, antesX: x + 2, antesY: y + 1, avisaEn: null, anunciada: true, libre: true, animaHasta: 0, listaEn: 0 };
}

// --- De un acto al otro ---

const VIAJA = ['nivel', 'puntos', 'piezas', 'mochila', 'brasas', 'poderes', 'logros', 'alas', 'bombas', 'traje', 'partes', 'armador', 'vocacion', 'sexo', 'nombre', 'esencias', 'imbuir', 'cofre'];
const sinBonos = (o) => structuredClone({ ...o, bonos: null });

/** Si cada torre aprendía sola, las del mundo que sigue nacen con el nivel promedio de las de su tipo y el camino que más se eligió en ellas. Solo queda por elegir lo que ninguna eligió. */
function loDeCadaUna(estado, tipo) {
  const suyas = estado.construcciones.filter((c) => c.tipo === tipo && c.progreso.propio);
  if (!suyas.length) return {};
  const nivel = Math.round(suyas.reduce((t, c) => t + c.progreso.nivel, 0) / suyas.length);
  const [habilidades, pendientes] = [[], []];
  for (const [n, opciones] of Object.entries(habilidadesTipo(tipo) ?? {})) {
    if (n > nivel) continue;
    const votos = opciones.map(({ id }) => [id, suyas.filter((c) => c.progreso.habilidades.includes(id)).length]);
    const [id, veces] = votos.reduce((a, b) => (b[1] > a[1] ? b : a));
    if (veces) habilidades.push(id); else pendientes.push(Number(n));
  }
  return { nivel, puntos: 0, habilidades, pendientes };
}

/** Lo que cruza: el héroe con lo suyo, el árbol y lo que aprendieron las construcciones. Es una copia: lo de este mundo no se toca. */
export function equipaje(estado) {
  const h = sinBonos(estado.heroe);
  // Lo que se le cayó al morir y todavía no fue a buscar viaja con él: no hay cómo volver.
  const sueltas = structuredClone(estado.bolsas.flatMap((b) => b.piezas));
  for (const p of sueltas) if (h.piezas[p.ranura]) h.mochila.push(p); else h.piezas[p.ranura] = p;
  return {
    heroe: Object.fromEntries(VIAJA.filter((k) => h[k] !== undefined).map((k) => [k, h[k]])),
    pelaje: estado.mascota?.pelaje, arbol: { ...estado.arbol },
    progresos: Object.fromEntries(Object.entries(estado.progresos).filter(([t]) => t !== 'hoguera' && t !== 'santuario').map(([t, p]) => [t, sinBonos({ ...p, ...loDeCadaUna(estado, t) })])),
  };
}

/** Le da a un mundo recién hecho lo que trae el equipaje. */
export function desempacar(estado, { heroe, pelaje, arbol, progresos }) {
  estado.arbol = { ...arbol };
  for (const [tipo, p] of Object.entries(progresos)) estado.progresos[tipo] = { ...structuredClone(p), ...ritmoExpansion(tipo), bonos: estado.bonos }; // un equipaje guardado de antes trae los costos viejos
  recalcular(estado);
  estado.nucleo.vida = atributos(estado.nucleo).vidaMax;
  Object.assign(estado.heroe, structuredClone(heroe));
  estado.mascota.pelaje = pelaje;
  const a = atributosHeroe(estado.heroe);
  Object.assign(estado.heroe, { vida: a.vidaMax, ki: a.kiMax });
  soltarSobrantes(estado);
}
