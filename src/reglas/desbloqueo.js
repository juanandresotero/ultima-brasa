// En Expansión, parte de lo que llevás empieza con candado. El candado es del lugar, no de la cosa: cada clase (torres, muros, minas, luces) tiene sus lugares,
// en el orden en que las acomodaste en Mi equipo. Arrancan abiertos los primeros (EXPANSION.espacios) y los demás se abren de a uno, en orden, avivando el Núcleo
// (nucleo.js). Lo que pongas en un lugar abierto se puede construir, sea lo que sea; lo que quede en uno cerrado, no. Encender hogueras ya no abre nada.
import { CONSTRUCCIONES, EXPANSION } from '../datos.js';

const CLASES = Object.keys(EXPANSION.espacios);
const TODOS = 99; // todos los lugares abiertos
const claseDe = (tipo) => CONSTRUCCIONES[tipo].familia;
const esTorre = (tipo) => claseDe(tipo) === 'torre';
/** Lo que lleva el equipo de una clase, en el orden de sus lugares. */
const enOrden = (equipo, clase = 'torre') => equipo.filter((t) => claseDe(t) === clase);

/** Las torres de ese equipo que arrancan abiertas en la aventura: las de los primeros lugares. */

// Hasta la versión 194 el candado era de cada cosa, y `abiertas` la lista de lo abierto: tenían candado las torres, y los muros, las luces y las minas que se compran.
const teniaCandado = (tipo) => esTorre(tipo) || (['muro', 'farol', 'mina'].includes(claseDe(tipo)) && Boolean(CONSTRUCCIONES[tipo].precio));

/**
 * Deja abiertos los lugares del principio. Se hace una sola vez por partida. En una partida de antes cuenta cuánto tenía abierto de cada clase
 * y deja abiertos esos tantos lugares: nada de lo ganado se pierde, pero desde ahí manda el lugar.
 */
export function abrirTorres(estado) {
  if (estado.modo !== 'expansion') return [];
  if ((estado.episodio ?? 1) > 1) abrirTodo(estado); // después del primer acto el Núcleo ya no se aviva: un candado ahí no se abriría nunca (también arregla las partidas guardadas que quedaron así)
  if (estado.espacios) return [];
  // Lo que tenía abierto con las reglas de antes. Sin lista es una partida de antes de los candados: ahí las torres no los tenían, y siguen sin tenerlos.
  const lista = estado.abiertas ? [...estado.abiertas] : enOrden(estado.equipo);
  // Las de antes de avivar el Núcleo conservan los muros y las luces que llevaban: esos no tenían candado.
  if (!estado.aviva) lista.push(...estado.equipo.filter((t) => teniaCandado(t) && !esTorre(t)));
  // Las minas compradas tienen candado desde la versión 71: en una partida ya empezada siguen abiertas las que llevaba.
  if (!estado.minasConCandado && estado.tiempo > 0) lista.push(...enOrden(estado.equipo, 'mina'));
  estado.minasConCandado = true;
  const tenia = (clase) => enOrden(estado.equipo, clase).filter((t) => !teniaCandado(t) || lista.includes(t)).length;
  // El episodio 2 empieza con el héroe y la base ya hechos: ahí va todo abierto.
  estado.espacios = Object.fromEntries(CLASES.map((c) => [c, estado.episodio === 2 ? TODOS : Math.max(EXPANSION.espacios[c], tenia(c))]));
  estado.abiertas ??= []; // ya no se usa: queda para que las partidas se sigan reconociendo
  return [];
}

/** ¿Está en un lugar con candado? */
export function trabada(estado, tipo) {
  const abiertos = estado.espacios?.[claseDe(tipo)];
  return abiertos !== undefined && enOrden(estado.equipo, claseDe(tipo)).indexOf(tipo) >= abiertos;
}

/** Lo que lleva en el equipo y todavía tiene candado. */
/** Lo que se puede abrir ahora: de cada clase, lo que está en su próximo lugar cerrado. */
export const porAbrir = (estado) => CLASES.map((c) => enOrden(estado.equipo, c).find((t) => trabada(estado, t))).filter(Boolean);
/** Abre el próximo lugar de la clase de `tipo`. */
export function abrirLugar(estado, tipo) {
  estado.espacios[claseDe(tipo)]++;
}
/** Abre todos los lugares de esas clases (o de todas): donde la base ya viene hecha, o para probar. */
export function abrirTodo(estado, clases = CLASES) {
  estado.espacios ??= { ...EXPANSION.espacios };
  for (const c of clases) estado.espacios[c] = TODOS;
}

/** Cómo se abre algo con candado, para contarlo. */
export const cuandoSeAbre = (estado, tipo) => (estado && tipo ? `Lugar ${enOrden(estado.equipo, claseDe(tipo)).indexOf(tipo) + 1}, con candado: los lugares se abren de a uno, en orden, avivando el Núcleo` : 'Tiene candado: se abre avivando el Núcleo');
