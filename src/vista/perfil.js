// Lo que queda entre partidas: brasas, piedras de meteoro, lo comprado en la tienda, lo que se lleva puesto y las opciones.
import { BRASAS, COMIENZOS, CONSTRUCCIONES, CUPOS, DIFICULTADES, ENEMIGOS, EQUIPO_BASE, LEGADO, MUTACIONES, PELAJES, PIEDRAS_DE_ANTES, PRECIO_GRADO, PRECIO_GRADO_MURO, PRECIO_LEGADO, RAREZAS, RELIQUIAS, TRAJES } from '../datos.js';

import { claveDe } from './personajes.js';

const CLAVE = claveDe('perfil'); // cada personaje tiene el suyo (personajes.js)
// Nada va siempre: todo se puede dejar de llevar. Lo único que se cuida es no quedarse sin ninguna mina ni ninguna luz, la que sea: sin eso no se puede jugar.
const HACE_FALTA = { mina: ['mina', 'la única mina', 'una mina'], farol: ['farol', 'la única luz', 'una luz'] }; // por familia: la de entrada, y cómo se la nombra
/** Lo que no se construye, por clase. Sus cupos están en CUPOS, igual que los de las familias. */
export const EXTRAS = { reliquia: RELIQUIAS, comienzo: COMIENZOS, traje: TRAJES, pelaje: PELAJES, legado: LEGADO };
const nuevo = () => ({ brasas: BRASAS.inicial, meteoros: 0, conCuartel: true, conGrados: true, comprados: [], equipo: [...EQUIPO_BASE], puesto: [], mutaciones: {}, legado: {}, pasivas: [], conBomba: false, escala: 2, dificultad: 'facil', tamanio: 'chico', laberintos: 'rompen', experiencia: 'grupo', reglas: [], heroe: { vocacion: 'caballero', sexo: 'el', nombre: '' }, record: 0, gano: false, recuerdos: [], cartas: [0, 0], conHistoria: false, apagoPoderes: 0 }) /* apagoPoderes: cuántas veces se le explicó qué cambia al apagar los automáticos */;

const claseDe = (id) => CONSTRUCCIONES[id]?.familia ?? Object.keys(EXTRAS).find((k) => EXTRAS[k][id]);
export const articulo = (id) => { const clase = claseDe(id); return { id, clase, ...(CONSTRUCCIONES[id] ?? EXTRAS[clase]?.[id]) }; };

export const perfil = leer();

function leer() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    const p = { ...nuevo(), ...guardado };
    if (guardado && !guardado.escala) p.dificultad = 'facil'; // antes de la 98 la más alta era lo que hoy es Tranquilo
    if (p.laberintos === 'si') p.laberintos = 'no'; // desde la 107 la regla es una sola: respetan los muros y van también por la torre que les dispara
    if (guardado && !guardado.conCuartel) recibirCuartel(p);
    if (guardado && !guardado.conGrados) devolverPiedras(p);
    devolverPuerta(p);
    p.equipo = p.equipo.filter((t) => CONSTRUCCIONES[t] && !CONSTRUCCIONES[t].retirado); // por si cambió el catálogo
    p.puesto = p.puesto.filter((id) => claseDe(id));
    const van = {}; // si ahora entran menos de una clase, quedan las primeras; las otras siguen compradas
    p.equipo = p.equipo.filter((t) => { const c = claseDe(t); van[c] = (van[c] ?? 0) + 1; return van[c] <= CUPOS[c]; });
    for (const [familia, [base]] of Object.entries(HACE_FALTA)) if (!p.equipo.some((t) => claseDe(t) === familia)) p.equipo.push(base);
    return p;
  } catch {
    return nuevo();
  }
}

/** Perfiles de antes del cuartel: la torre de hielo, que venía de entrada, sigue siendo suya; en el equipo su lugar lo toma el cuartel. */
function recibirCuartel(p) {
  if (!p.comprados.includes('hielo')) p.comprados.push('hielo');
  if (p.equipo.includes('hielo')) p.equipo[p.equipo.indexOf('hielo')] = 'cuartel';
  else if (!p.equipo.includes('cuartel')) p.equipo.push('cuartel'); // si no entra, el recorte de cupos lo saca
  p.equipo = [...new Set(p.equipo)];
  p.conCuartel = true;
}

/** Hasta la 245 los grados de las torres también costaban piedras. Los grados quedan; las piedras vuelven, para las mutaciones. `devueltas` es para contárselo (juego.js). */
function devolverPiedras(p) {
  const pago = (tipo, grado) => PIEDRAS_DE_ANTES[CONSTRUCCIONES[tipo]?.familia === 'muro' ? 'muro' : 'torre'].slice(0, grado).reduce((t, n) => t + n, 0);
  p.devueltas = Object.entries(p.mutaciones).reduce((t, [tipo, grado]) => t + pago(tipo, grado), 0);
  p.meteoros += p.devueltas;
  p.conGrados = true;
}

/** Desde la 279 la puerta no se templa ni muta: toma lo del muro que tiene al lado. Vuelve todo lo que se había puesto en ella. */
function devolverPuerta(p) {
  p.brasas += PRECIO_GRADO_MURO.slice(0, p.mutaciones.puerta ?? 0).reduce((t, n) => t + n, 0);
  delete p.mutaciones.puerta;
  if (!p.pasivas.includes('puerta')) return;
  p.meteoros += RAREZAS.muro.piedras;
  p.pasivas = p.pasivas.filter((id) => id !== 'puerta');
}

let borrado = false;
/** Olvida las brasas, lo comprado y el diario. Después hay que volver a cargar la página. */
export function borrarPerfil() {
  borrado = true; // nada vuelve a escribirse antes de recargar
  try { for (const clave of [CLAVE, claveDe('diario')]) localStorage.removeItem(clave); } catch { /* sin permiso: no había nada guardado */ }
}

let antes = null; // el perfil de verdad, mientras se juega una partida de prueba
/** Empieza o termina una partida de prueba: al terminar, el perfil vuelve a como estaba. */
export function ensayar(si) {
  if (si) { antes ??= structuredClone(perfil); return; }
  if (!antes) return;
  for (const k of Object.keys(perfil)) delete perfil[k];
  Object.assign(perfil, antes);
  antes = null;
}

/** El perfil prestado de una prueba, con toda la tienda comprada. Afuera de una prueba no hace nada. */
export function comprarTodo() {
  if (!antes) return;
  const todo = (o, n) => Object.fromEntries(Object.keys(o).map((id) => [id, n]));
  const comprados = [CONSTRUCCIONES, RELIQUIAS, COMIENZOS, TRAJES, PELAJES].flatMap((o) => Object.keys(o).filter((id) => o[id].precio && !o[id].retirado));
  Object.assign(perfil, { brasas: 99999, meteoros: 999, conBomba: true, comprados, mutaciones: todo(MUTACIONES, PRECIO_GRADO.length), legado: todo(LEGADO, PRECIO_LEGADO.length), pasivas: [...Object.keys(RAREZAS), ...Object.keys(LEGADO)] });
}

export function guardarPerfil() {
  if (borrado || antes) return;
  try { localStorage.setItem(CLAVE, JSON.stringify(perfil)); } catch { /* sin permiso para recordar: vale solo por ahora */ }
}

export const tiene = (id) => !articulo(id).precio || perfil.comprados.includes(id);
export const equipado = (id) => nivelDe(id) > 0 && Boolean(LEGADO[id]) || perfil.equipo.includes(id) || perfil.puesto.includes(id);
export const esFijo = (id) => Boolean(LEGADO[id]); // el legado del héroe no se lleva ni se deja: se tiene
/** En qué grado va una torre, un muro o algo del legado del héroe. */
export const nivelDe = (id) => perfil[LEGADO[id] ? 'legado' : 'mutaciones'][id] ?? 0;
/** Lo que se lleva de una clase o familia. */
export const llevados = (clase) => [...perfil.equipo, ...perfil.puesto].filter((id) => claseDe(id) === clase);
/** El equipo: las clases van en el orden del catálogo (así cada grupo de botones sale siempre en su lugar), y adentro de cada clase, en el orden en que las acomodó el jugador en Mi equipo. En las torres, de ese orden depende además cuáles se abren primero. */
export function equipoOrdenado() {
  const suyas = {};
  for (const t of perfil.equipo) (suyas[claseDe(t)] ??= []).push(t);
  return Object.keys(CONSTRUCCIONES).filter(equipado).map((t) => suyas[claseDe(t)].shift());
}
/** Corre algo un lugar hacia adelante (`paso` -1) o hacia atrás (1) entre los de su clase. Devuelve el motivo si no se pudo, o null. */
export function mover(id, paso) {
  const suyos = perfil.equipo.filter((t) => claseDe(t) === claseDe(id));
  const otro = suyos[suyos.indexOf(id) + paso];
  if (!suyos.includes(id) || !otro) return paso < 0 ? 'Ya va primera' : 'Ya va última';
  const [a, b] = [perfil.equipo.indexOf(id), perfil.equipo.indexOf(otro)];
  [perfil.equipo[a], perfil.equipo[b]] = [otro, id];
  guardarPerfil();
  return null;
}

const lleno = (clase) => llevados(clase).length >= CUPOS[clase];

/** Compra y, si hay lugar, lo pone. Devuelve el motivo si no se pudo, o null. */
export function comprar(id) {
  const { precio, clase } = articulo(id);
  if (tiene(id)) return 'Ya lo tenés';
  if (perfil.brasas < precio) return `Te faltan ${precio - perfil.brasas} brasas. Se ganan jugando.`;
  perfil.brasas -= precio;
  perfil.comprados.push(id);
  if (!lleno(clase) || CUPOS[clase] === 1) alternar(id);
  guardarPerfil();
  return null;
}

/** Las brasas que cuesta el próximo grado de una torre, un muro o algo del legado, o null si ya tiene todos. */
export const precioGrado = (id) => (LEGADO[id] ? PRECIO_LEGADO : CONSTRUCCIONES[id]?.familia === 'muro' ? PRECIO_GRADO_MURO : PRECIO_GRADO)[nivelDe(id)] ?? null;
/** Compra el próximo grado. Devuelve el motivo si no se pudo, o null. */
export function templar(id) {
  const precio = precioGrado(id);
  if (!(MUTACIONES[id] || LEGADO[id]) || precio === null) return 'Ya está al máximo';
  if (!tiene(id)) return 'Primero comprá la torre';
  if (sinBomba(id)) return 'Primero tiene que aprender a hacerla';
  if (precio > perfil.brasas) return `Te faltan ${precio - perfil.brasas} brasas.`;
  perfil.brasas -= precio;
  perfil[LEGADO[id] ? 'legado' : 'mutaciones'][id] = nivelDe(id) + 1;
  guardarPerfil();
  return null;
}

/** La bomba de luz no se puede templar hasta que el héroe aprendió a hacerla, en cualquiera de sus partidas. */
export const sinBomba = (id) => id === 'bomba' && !perfil.conBomba;
export function anotarBomba() {
  if (perfil.conBomba) return;
  perfil.conBomba = true;
  guardarPerfil();
}
/** La mutación de una torre, un muro o algo del legado: { nombre, piedras, ... }. Undefined si no tiene. */
export const mutacionDe = (id) => LEGADO[id]?.muta ?? RAREZAS[id];
/** Por qué todavía no puede mutar, o '' si puede. */
export function faltaParaMutar(id) {
  const faltan = mutacionDe(id).piedras - perfil.meteoros;
  return perfil.pasivas.includes(id) ? 'Ya la tiene' : !tiene(id) ? 'Primero hay que comprarla' : !nivelDe(id) ? 'Primero templala una vez'
    : faltan > 0 ? (faltan === 1 ? 'Te falta 1 piedra de meteoro' : `Te faltan ${faltan} piedras de meteoro`) : '';
}
/** Muta: se paga una sola vez, con piedras de meteoro. Devuelve el motivo si no se pudo, o null. */
export function mutar(id) {
  const falta = faltaParaMutar(id);
  if (falta) return `${falta}.`;
  perfil.meteoros -= mutacionDe(id).piedras;
  perfil.pasivas.push(id);
  guardarPerfil();
  return null;
}

/** Pone o saca algo. Donde entra uno solo, el nuevo reemplaza al anterior. Devuelve el motivo si no se pudo, o null. */
export function alternar(id) {
  const { clase } = articulo(id);
  const donde = CONSTRUCCIONES[id] ? 'equipo' : 'puesto';
  if (equipado(id)) {
    if (esFijo(id)) return 'Eso va siempre con vos';
    if (HACE_FALTA[clase] && llevados(clase).length === 1) return `Es ${HACE_FALTA[clase][1]} que llevás, y sin ${HACE_FALTA[clase][2]} no se puede jugar. Llevá otra antes de sacar esta.`;
    perfil[donde] = perfil[donde].filter((o) => o !== id);
  } else {
    if (donde === 'puesto' && CUPOS[clase] === 1) perfil.puesto = perfil.puesto.filter((o) => claseDe(o) !== clase);
    if (lleno(clase)) return 'No entra otro de esa clase: sacá uno primero';
    perfil[donde].push(id);
  }
  guardarPerfil();
  return null;
}

/** Cuántas cartas de las ruinas se leyeron alguna vez: en el mundo y en la cárcel. Salen siempre en el mismo orden. Devuelve cuántas van. */
export function guardarCarta(estado) {
  const i = estado.episodio === 2 ? 1 : 0;
  if (!((estado.relatos ?? 0) > perfil.cartas[i])) return 0;
  perfil.cartas = perfil.cartas.map((n, k) => (k === i ? estado.relatos : n));
  guardarPerfil();
  return perfil.cartas[0] + perfil.cartas[1];
}

/** Alguien contó su parte de la historia: queda para siempre en el cuento. Devuelve true si es la primera vez. */
export function recordar(quien) {
  if (perfil.recuerdos.includes(quien)) return false;
  perfil.recuerdos.push(quien);
  guardarPerfil();
  return true;
}

/** Los modos sueltos se abren con la aventura: Oleadas al terminar el acto dos y armar la reliquia, Asedio al terminarla. `recuerdo`: lo que queda anotado ese día. */
const LLAVES = { oleadas: { acto: 2, recuerdo: 'faro' }, asedio: { acto: 3, recuerdo: 'dueno' } };
/** El acto que hay que ganar para jugar ese modo, o null si ya está abierto. */
export const actoQueAbre = (modo) => (LLAVES[modo] && !perfil.recuerdos.includes(LLAVES[modo].recuerdo) ? LLAVES[modo].acto : null);

/** ¿Ya se le destrabó esa regla (REGLAS)? Se destraba al llegar a su acto; a quien llegó antes de que esto existiera, también. */
export const reglaAbierta = (regla) => perfil.reglas.includes(regla) || (regla === 'laberintos' ? perfil.gano : perfil.recuerdos.includes('faro'));
/** Anota que ya vio aparecer una regla. Devuelve si es la primera vez. */
export function abrirRegla(regla) {
  if (perfil.reglas.includes(regla)) return false;
  perfil.reglas.push(regla);
  guardarPerfil();
  return true;
}

/** Guarda las piedras de meteoro que se recogieron en la partida. */
export function guardarPiedras(cantidad) {
  perfil.meteoros += cantidad;
  guardarPerfil();
}

/** Suma brasas según la dificultad y devuelve cuántas fueron. */
export function ganar(cantidad, dificultad) {
  const n = Math.round(cantidad * DIFICULTADES[dificultad].brasas);
  perfil.brasas += n;
  guardarPerfil();
  return n;
}

/** Brasas que dejan los eventos de un cuadro de partida, antes de la dificultad. */
export function brasasDe(eventos, estado) {
  let n = 0;
  for (const e of eventos) {
    if (e.tipo === 'hoguera') n += BRASAS.hoguera;
    else if (e.tipo === 'piedraRota') n += BRASAS.piedra;
    else if (e.tipo === 'oleadaVencida') n += BRASAS.venganza;
    else if (e.tipo === 'hallazgo') n += BRASAS.hallazgo;
    else if (e.tipo === 'duenoCae') n += BRASAS.dueno;
    else if (e.tipo === 'muerte' && (e.que === 'jefe' || ENEMIGOS[e.que].guardian)) n += BRASAS.jefe;
    else if (e.tipo === 'muerte' && e.que === 'ella') n += BRASAS.ella;
    else if (e.tipo === 'muerte' && ['dragon', 'tejedora', 'coloso'].includes(e.que)) n += BRASAS[e.que];
    else if (e.tipo === 'eternaEncerrada') n += BRASAS.eterna;
    else if (e.tipo === 'salvado') n += BRASAS.salvado;
    else if (e.tipo === 'llaveraLlega') n += BRASAS.llavera;
    else if (e.tipo === 'manoTieneLuz' || (e.tipo === 'manoSeVa' && e.cansada)) n += BRASAS.mano;
    else if (e.tipo === 'lagrima') n += BRASAS.lagrima;
    else if (e.tipo === 'dia') n += BRASAS.noche;
    else if (e.tipo === 'fin' && e.fase === 'victoria') n += BRASAS.victoria * (estado.tamanio === 'grande' ? 2 : 1);
  }
  return n;
}
