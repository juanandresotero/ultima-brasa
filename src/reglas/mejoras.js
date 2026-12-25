// Todo lo que se puede mejorar durante la partida, junto: el árbol, cada tipo de construcción y las habilidades por elegir.
import { ARBOL, CONSTRUCCIONES, MEJORAS, RAMAS } from '../datos.js';
import { alcanzables, costoNodo, estadoNodo } from './arbol.js';
import { aceptaMejora, alcanza, costoMejora } from './ordenes.js';

const ORDEN = ['nucleo', 'hoguera', 'farol', 'mina', 'torre', 'apoyo', 'muro'];
const lugar = ({ tipo }) => { const i = ORDEN.indexOf(CONSTRUCCIONES[tipo].familia ?? tipo); return i < 0 ? ORDEN.length : i; };

/** Una construcción de cada tipo: en Expansión lo que se le mejora a una vale para todas. En Oleadas cada una va por su lado y la lista queda vacía. */
export function tiposConstruidos(estado) {
  if (estado.modo !== 'expansion') return [];
  const unaPorTipo = new Map();
  for (const c of estado.construcciones) if (!unaPorTipo.has(c.progreso)) unaPorTipo.set(c.progreso, c);
  return [...unaPorTipo.values()].sort((a, b) => lugar(a) - lugar(b));
}

export const mejorasDe = (c) => Object.keys(c.progreso.mejoras).filter((atributo) => aceptaMejora(c, atributo));

const sePuede = (estado, c, atributo) => c.progreso.mejoras[atributo] < MEJORAS.rangoMax && alcanza(estado, costoMejora(c, atributo));

/** Lo que se puede hacer ya mismo. `pendientes`: habilidades por elegir. `construcciones` y cada rama: compras que alcanza a pagar. */
export function disponibles(estado) {
  const tipos = tiposConstruidos(estado);
  const compras = tipos.flatMap((c) => mejorasDe(c).filter((a) => sePuede(estado, c, a)).map((atributo) => ({ c, atributo, costo: costoMejora(c, atributo).cristal })));
  const nodos = Object.fromEntries(Object.keys(RAMAS).map((rama) => [rama, alcanzables(estado, rama).filter((id) => estadoNodo(estado, id).es === 'libre')]));
  const pendientes = tipos.flatMap((c) => c.progreso.pendientes.map((nivel) => ({ c, nivel })));
  return { pendientes, compras, nodos, total: pendientes.length + compras.length + Object.values(nodos).flat().length };
}

/** Lo que conviene mirar primero: una habilidad gratis, un final del árbol o, si no, lo más barato. Null si no hay nada. */
export function sugerida(estado, { pendientes, compras, nodos } = disponibles(estado)) {
  if (pendientes.length) return { en: 'construcciones', ...pendientes[0] };
  const libres = Object.values(nodos).flat().sort((a, b) => Boolean(ARBOL[b].final) - Boolean(ARBOL[a].final) || costoNodo(estado, a) - costoNodo(estado, b));
  if (libres.length) return { en: ARBOL[libres[0]].rama, nodo: libres[0] };
  const barata = [...compras].sort((a, b) => a.costo - b.costo)[0];
  return barata ? { en: 'construcciones', c: barata.c, atributo: barata.atributo } : null;
}
