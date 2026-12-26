// Lo que queda entre partidas: brasas, lo comprado en la tienda, lo que se lleva puesto y las opciones.
import { BRASAS, COMIENZOS, CONSTRUCCIONES, CUPOS, DIFICULTADES, EQUIPO_BASE, MUTACIONES, PELAJES, PRECIO_MUTACION, RELIQUIAS, TRAJES } from '../datos.js';

const CLAVE = 'perfil';
const FIJOS = ['mina', 'muro', 'farol']; // sin esto no se puede jugar: van siempre
/** Lo que no se construye, por clase. Sus cupos están en CUPOS, igual que los de las familias. */
export const EXTRAS = { reliquia: RELIQUIAS, comienzo: COMIENZOS, traje: TRAJES, pelaje: PELAJES };
const nuevo = () => ({ brasas: BRASAS.inicial, comprados: [], equipo: [...EQUIPO_BASE], puesto: [], mutaciones: {}, dificultad: 'normal', tamanio: 'chico', record: 0, gano: false });

const claseDe = (id) => CONSTRUCCIONES[id]?.familia ?? Object.keys(EXTRAS).find((k) => EXTRAS[k][id]);
export const articulo = (id) => { const clase = claseDe(id); return { id, clase, ...(CONSTRUCCIONES[id] ?? EXTRAS[clase]?.[id]) }; };

export const perfil = leer();

function leer() {
  try {
    const p = { ...nuevo(), ...JSON.parse(localStorage.getItem(CLAVE)) };
    p.equipo = p.equipo.filter((t) => CONSTRUCCIONES[t] && !CONSTRUCCIONES[t].retirado); // por si cambió el catálogo
    p.puesto = p.puesto.filter((id) => claseDe(id));
    const van = {}; // si ahora entran menos de una clase, quedan las primeras; las otras siguen compradas
    p.equipo = p.equipo.filter((t) => { const c = claseDe(t); van[c] = (van[c] ?? 0) + 1; return van[c] <= CUPOS[c]; });
    for (const t of FIJOS) if (!p.equipo.includes(t)) p.equipo.push(t);
    return p;
  } catch {
    return nuevo();
  }
}

let borrado = false;
/** Olvida las brasas, lo comprado y el diario. Después hay que volver a cargar la página. */
export function borrarPerfil() {
  borrado = true; // nada vuelve a escribirse antes de recargar
  try { for (const clave of [CLAVE, 'diario']) localStorage.removeItem(clave); } catch { /* sin permiso: no había nada guardado */ }
}

export function guardarPerfil() {
  if (borrado) return;
  try { localStorage.setItem(CLAVE, JSON.stringify(perfil)); } catch { /* sin permiso para recordar: vale solo por ahora */ }
}

export const tiene = (id) => !articulo(id).precio || perfil.comprados.includes(id);
export const equipado = (id) => perfil.equipo.includes(id) || perfil.puesto.includes(id);
export const esFijo = (id) => FIJOS.includes(id);
/** Lo que se lleva de una clase o familia. */
export const llevados = (clase) => [...perfil.equipo, ...perfil.puesto].filter((id) => claseDe(id) === clase);
/** El equipo en el orden del catálogo: así los botones salen siempre igual. */
export const equipoOrdenado = () => Object.keys(CONSTRUCCIONES).filter(equipado);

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

/** Lo que cuesta la próxima mutación de una torre, o null si ya tiene todas. */
export const precioMutacion = (id) => PRECIO_MUTACION[perfil.mutaciones[id] ?? 0] ?? null;

/** Compra la próxima mutación de una torre. Devuelve el motivo si no se pudo, o null. */
export function mutar(id) {
  const precio = precioMutacion(id);
  if (!MUTACIONES[id] || precio === null) return 'Ya tiene todas sus mutaciones';
  if (!tiene(id)) return 'Primero comprá la torre';
  if (perfil.brasas < precio) return `Te faltan ${precio - perfil.brasas} brasas. Se ganan jugando.`;
  perfil.brasas -= precio;
  perfil.mutaciones[id] = (perfil.mutaciones[id] ?? 0) + 1;
  guardarPerfil();
  return null;
}

/** Pone o saca algo. Donde entra uno solo, el nuevo reemplaza al anterior. Devuelve el motivo si no se pudo, o null. */
export function alternar(id) {
  const { clase } = articulo(id);
  const donde = CONSTRUCCIONES[id] ? 'equipo' : 'puesto';
  if (equipado(id)) {
    if (esFijo(id)) return 'Eso va siempre con vos';
    perfil[donde] = perfil[donde].filter((o) => o !== id);
  } else {
    if (donde === 'puesto' && CUPOS[clase] === 1) perfil.puesto = perfil.puesto.filter((o) => claseDe(o) !== clase);
    if (lleno(clase)) return 'No entra otro de esa clase: sacá uno primero';
    perfil[donde].push(id);
  }
  guardarPerfil();
  return null;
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
    else if (e.tipo === 'muerte' && e.que === 'jefe') n += BRASAS.jefe;
    else if (e.tipo === 'muerte' && e.que === 'ella') n += BRASAS.ella;
    else if (e.tipo === 'muerte' && ['dragon', 'tejedora', 'coloso', 'eterna'].includes(e.que)) n += BRASAS[e.que];
    else if (e.tipo === 'lagrima') n += BRASAS.lagrima;
    else if (e.tipo === 'dia') n += BRASAS.noche;
    else if (e.tipo === 'fin' && e.fase === 'victoria') n += BRASAS.victoria * (estado.tamanio === 'grande' ? 2 : 1);
  }
  return n;
}
