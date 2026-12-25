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

/** Cuántas de estas compras entran juntas en el cristal que hay, empezando por las más baratas. */
export function cuantasEntran(estado, costos) {
  let queda = estado.recursos.cristal;
  return [...costos].sort((a, b) => a - b).filter((c) => (queda -= c) >= 0).length;
}

/** Lo que se puede hacer ya mismo. `pendientes`: habilidades por elegir. `construcciones` y cada rama: compras que alcanza a pagar. `total`: cuántas puede hacer de verdad, gastando de a una. */
export function disponibles(estado) {
  const tipos = tiposConstruidos(estado);
  const compras = tipos.flatMap((c) => mejorasDe(c).filter((a) => sePuede(estado, c, a)).map((atributo) => ({ c, atributo, costo: costoMejora(c, atributo).cristal })));
  const nodos = Object.fromEntries(Object.keys(RAMAS).map((rama) => [rama, alcanzables(estado, rama).filter((id) => estadoNodo(estado, id).es === 'libre')]));
  const pendientes = tipos.flatMap((c) => c.progreso.pendientes.map((nivel) => ({ c, nivel })));
  return { pendientes, compras, nodos, total: pendientes.length + cuantasEntran(estado, [...compras.map((c) => c.costo), ...Object.values(nodos).flat().map((id) => costoNodo(estado, id))]) };
}

/** Lo que conviene hacer primero: una habilidad gratis, un final del árbol o, si no, lo más barato. Null si no hay nada. */
export function sugerida(estado, { pendientes, compras, nodos } = disponibles(estado)) {
  if (pendientes.length) return { en: 'construcciones', costo: 0, ...pendientes[0] };
  const opciones = [
    ...Object.values(nodos).flat().map((nodo) => ({ en: ARBOL[nodo].rama, nodo, costo: costoNodo(estado, nodo), orden: ARBOL[nodo].final ? 0 : 2 })),
    ...compras.map(({ c, atributo, costo }) => ({ en: 'construcciones', c, atributo, costo, orden: atributo === 'fuerza' ? 1 : 3 })), // si cuestan lo mismo, primero pegar más
  ];
  return opciones.sort((a, b) => (a.orden && 1) - (b.orden && 1) || a.costo - b.costo || a.orden - b.orden)[0] ?? null;
}
