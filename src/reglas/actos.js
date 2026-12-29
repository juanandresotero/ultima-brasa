// Los actos 3 y 4 de la aventura: qué lleva el héroe de un acto al otro, qué trae cada noche y cuándo aparece el Dueño de la Noche.
// Se juegan con las reglas de Oleadas y Asedio; acá está solo lo que tienen de propio. Y las partes del Faro, que se juntan antes.
import { ENEMIGOS, habilidadesTipo, OLEADAS, RITMO } from '../datos.js';
import { ACTOS, PARTES } from '../datos-actos.js';
import { recalcular } from './arbol.js';
import { atributos } from './atributos.js';
import { crearEstado } from './estado.js';
import { atributosHeroe, crearHeroe } from './heroe.js';

/** El acto que se está jugando (3 o 4), o null. */
export const actoDe = (estado) => (estado.modo === 'expansion' ? null : ACTOS[estado.episodio] ?? null); // el acto tres de ahora es un mundo de misiones (islas.js); el de noches queda para las partidas guardadas de antes
/** Lo que trae la noche actual, o undefined si no es de un acto. */
export const nocheDe = (estado) => actoDe(estado)?.noches[estado.noche - 1];
/** Cuántas noches hay que aguantar para ganar. En Asedio, no se termina nunca. */
export const nochesDe = (estado) => actoDe(estado)?.noches.length ?? (estado.modo === 'oleadas' ? RITMO.noches : Infinity);
/** ¿Lo que aprende una construcción vale para todas las de su tipo? En la aventura, siempre. */
export const aprendenJuntas = (estado) => estado.modo === 'expansion' || Boolean(actoDe(estado));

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

const VIAJA = ['nivel', 'puntos', 'piezas', 'mochila', 'brasas', 'poderes', 'logros', 'alas', 'bombas', 'traje', 'partes', 'armador', 'vocacion', 'sexo', 'nombre'];
const sinBonos = (o) => structuredClone({ ...o, bonos: null });

/** Si cada torre aprendía sola, las del mundo que sigue nacen con el nivel promedio de las de su tipo, y cada una elige su camino. */
function loDeCadaUna(estado, tipo) {
  const suyas = estado.construcciones.filter((c) => c.tipo === tipo && c.progreso.propio);
  if (!suyas.length) return {};
  const nivel = Math.round(suyas.reduce((t, c) => t + c.progreso.nivel, 0) / suyas.length);
  return { nivel, puntos: 0, habilidades: [], pendientes: Object.keys(habilidadesTipo(tipo) ?? {}).map(Number).filter((n) => n <= nivel) };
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
  for (const [tipo, p] of Object.entries(progresos)) estado.progresos[tipo] = { ...structuredClone(p), bonos: estado.bonos };
  recalcular(estado);
  estado.nucleo.vida = atributos(estado.nucleo).vidaMax;
  Object.assign(estado.heroe, structuredClone(heroe));
  estado.mascota.pelaje = pelaje;
  const a = atributosHeroe(estado.heroe);
  Object.assign(estado.heroe, { vida: a.vidaMax, ki: a.kiMax });
}

export function crearActo(numero, bagaje, semilla, { dificultad, laberintos, experiencia, equipo }) {
  const { modo, recursos, primerDia } = ACTOS[numero];
  const estado = crearEstado(semilla, modo, { dificultad, laberintos, experiencia, equipo, episodio: numero });
  estado.recursos = { ...recursos };
  estado.restante = primerDia;
  desempacar(estado, bagaje);
  estado.equipaje = bagaje; // para volver a intentarlo tal como llegó
  return estado;
}

/** Terminó un acto: el mismo de nuevo si lo perdió, o el que sigue. Null si ya no queda ninguno. */
export function despuesDe(estado, semilla) {
  // De las islas al último acto: solo si las ganó. Si pierde, sigue en su mundo, como en los otros de misiones.
  if (estado.modo === 'expansion' && estado.episodio === 3) return estado.fase === 'victoria' ? Object.assign(crearActo(4, equipaje(estado), semilla, estado), { lugar: estado.lugar, nombre: estado.nombre, mutaciones: { ...estado.mutaciones } }) : null;
  if (!actoDe(estado)) return null;
  const gano = estado.fase === 'victoria';
  const numero = estado.episodio + (gano ? 1 : 0);
  if (!ACTOS[numero]) return null;
  return Object.assign(crearActo(numero, gano ? equipaje(estado) : estado.equipaje, semilla, estado), { lugar: estado.lugar, nombre: estado.nombre, mutaciones: { ...estado.mutaciones } });
}

// --- Las noches ---

/** Los que salen en una noche de un acto: { posibles, cantidad, jefes }. */
export function repartoDe({ tipos, cuantos, jefes = [] }, noche) {
  return { posibles: Object.entries(tipos).map(([t, peso]) => [t, { peso }]), cantidad: Math.round((OLEADAS.base + OLEADAS.porNoche * noche) * cuantos), jefes };
}

export const dueno = (estado) => estado.enemigos.find((e) => e.tipo === 'dueno');

/** El Dueño de la Noche habla al perder un tercio de su vida, y cada vez trae a los suyos de los cuatro lados. Si cae, cae la noche con él. */
export function pasoDueno(estado, eventos, sumar) {
  const e = estado.episodio === 4 && dueno(estado);
  if (!e) return;
  if (e.vida <= 0) {
    for (const o of estado.enemigos) o.vida = 0;
    estado.porAparecer = [];
    eventos.push({ tipo: 'duenoCae', x: e.x, y: e.y });
    return;
  }
  const { refuerzos, partes } = ENEMIGOS.dueno;
  e.dijo ??= 0;
  if (e.dijo < partes.length && e.vida < e.vidaMax * partes[e.dijo]) {
    sumar(refuerzos);
    eventos.push({ tipo: 'duenoPierde', x: e.x, y: e.y, vez: e.dijo++ });
  }
}
