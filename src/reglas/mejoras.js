// Todo lo que se puede mejorar durante la partida, junto: el árbol, cada tipo de construcción y las habilidades por elegir.
import { ARBOL, caminosDe, CONSTRUCCIONES, GRUPOS_MEJORAS, MEJORAS, RAMAS } from '../datos.js';
import { alcanzables, costoNodo, estadoNodo } from './arbol.js';
import { aprendenJuntas } from './actos.js';
import { atributos } from './atributos.js';
import { alcanza, costoMejora, mejorasDe, rangoMejora } from './ordenes.js';

const ORDEN = ['nucleo', 'hoguera', 'farol', 'mina', 'torre', 'apoyo', 'muro'];
/** Sigue en pie, pero se sacó del equipo en la Tienda: se puede mejorar, y no se pueden hacer más. */
export const sinLlevar = (estado, tipo) => { const c = CONSTRUCCIONES[tipo]; return Boolean(c.costo) && !c.retirado && !estado.equipo.includes(tipo); };
const lugar = ({ tipo }) => { const i = ORDEN.indexOf(CONSTRUCCIONES[tipo].familia ?? tipo); return i < 0 ? ORDEN.length : i; };

/** Una construcción de cada tipo: en Expansión lo que se le mejora a una vale para todas. En Oleadas cada una va por su lado y la lista queda vacía. */
export function tiposConstruidos(estado) {
  if (!aprendenJuntas(estado)) return [];
  const unaPorTipo = new Map();
  for (const c of estado.construcciones) if (!CONSTRUCCIONES[c.tipo].sinMejoras && !unaPorTipo.has(c.progreso.mejoras)) unaPorTipo.set(c.progreso.mejoras, c);
  return [...unaPorTipo.values()].sort((a, b) => sinLlevar(estado, a.tipo) - sinLlevar(estado, b.tipo) || lugar(a) - lugar(b));
}

/** Las torres que aprenden solas y están esperando que se les elija un camino. `tipo`: solo las de ese. */
export const esperan = (estado, tipo) => estado.construcciones.filter((c) => c.progreso.propio && c.progreso.pendientes.length && (!tipo || c.tipo === tipo));

/** Los tipos repartidos por lo que hacen: [[nombre del grupo, tipos]]. Los grupos vacíos no aparecen. */
export const porGrupos = (tipos) => GRUPOS_MEJORAS.map(([nombre, familias]) => [nombre, tipos.filter((t) => familias.includes(CONSTRUCCIONES[t].familia))]).filter(([, suyos]) => suyos.length);

const todosLosProgresos = (estado) => [...estado.construcciones, ...Object.entries(estado.progresos).map(([tipo, progreso]) => ({ tipo, progreso }))];

function recortarVida(estado) {
  for (const c of estado.construcciones) {
    const a = atributos(c);
    Object.assign(c, { vida: Math.min(c.vida, a.vidaMax), escudo: Math.min(c.escudo, a.escudoMax) });
  }
}

/** Partidas de antes de los caminos: lo que tenía habilidades sueltas las olvida y vuelve a elegir. Las minas y los muros conservan la del nivel 3, que ahora es su camino. */
export function actualizarCaminos(estado) {
  for (const { tipo, progreso: p } of todosLosProgresos(estado)) {
    const caminos = caminosDe(tipo);
    if (!caminos) continue;
    p.habilidades = p.habilidades.filter((id) => caminos.some((c) => c.id === id));
    p.pendientes = p.nivel >= 3 && !p.habilidades.length ? [3] : [];
  }
  recortarVida(estado);
}

/** Partidas de cuando todas tenían las mismas cuatro mejoras: devuelve el cristal de las que su tipo ya no usa. */
export function actualizarMejoras(estado) {
  let vuelve = 0;
  for (const c of new Map(todosLosProgresos(estado).map((o) => [o.progreso, o])).values()) {
    const { mejoras } = c.progreso;
    const propias = mejorasDe(c);
    for (const atributo of Object.keys(mejoras)) {
      if (propias.includes(atributo)) continue;
      for (; mejoras[atributo] > 0; mejoras[atributo]--) vuelve += costoMejora({ progreso: { ...c.progreso, mejoras: { [atributo]: mejoras[atributo] - 1 } } }, atributo).cristal;
      delete mejoras[atributo];
    }
  }
  if (vuelve) recortarVida(estado);
  estado.recursos.cristal += vuelve;
  return vuelve;
}

const sePuede = (estado, c, atributo) => rangoMejora(c, atributo) < MEJORAS.rangoMax && alcanza(estado, costoMejora(c, atributo));

/** Cuántas de estas compras entran juntas en el cristal que hay, empezando por las más baratas. */
export function cuantasEntran(estado, costos) {
  let queda = estado.recursos.cristal;
  return [...costos].sort((a, b) => a - b).filter((c) => (queda -= c) >= 0).length;
}

/**
 * Las mejoras de cristal, de a muchas. `todas`: un nivel más a cada una. `piso`: solo las más atrasadas, para que ninguna quede
 * por debajo de `nivel` (el que sigue al más bajo que haya). Cada una: { lista, entran, costo }, con lo que alcanza a pagar, de la más barata a la más cara.
 */
export function tandas(estado) {
  const abiertas = tiposConstruidos(estado).filter((c) => !sinLlevar(estado, c.tipo))
    .flatMap((c) => mejorasDe(c).map((atributo) => ({ id: c.id, atributo, rango: rangoMejora(c, atributo), costo: costoMejora(c, atributo).cristal })))
    .filter((m) => m.rango < MEJORAS.rangoMax).sort((a, b) => a.costo - b.costo);
  const nivel = Math.min(...abiertas.map((m) => m.rango)) + 1;
  const tanda = (lista) => {
    const entran = cuantasEntran(estado, lista.map((m) => m.costo));
    return { lista, entran, costo: lista.slice(0, entran || lista.length).reduce((t, m) => t + m.costo, 0) };
  };
  return { nivel, todas: tanda(abiertas), piso: tanda(abiertas.filter((m) => m.rango < nivel)) };
}

/** Lo que se puede hacer ya mismo. `pendientes`: habilidades por elegir (las de las torres que aprenden solas van aparte, en `esperan`). `construcciones` y cada rama: compras que alcanza a pagar. `total`: cuántas puede hacer de verdad, gastando de a una. No cuenta lo que quedó en pie fuera del equipo. */
export function disponibles(estado) {
  const tipos = tiposConstruidos(estado).filter((c) => !sinLlevar(estado, c.tipo));
  const compras = tipos.flatMap((c) => mejorasDe(c).filter((a) => sePuede(estado, c, a)).map((atributo) => ({ c, atributo, costo: costoMejora(c, atributo).cristal })));
  const nodos = Object.fromEntries(Object.keys(RAMAS).map((rama) => [rama, alcanzables(estado, rama).filter((id) => estadoNodo(estado, id).es === 'libre')]));
  const pendientes = tipos.filter((c) => !c.progreso.propio).flatMap((c) => c.progreso.pendientes.map((nivel) => ({ c, nivel })));
  return { pendientes, compras, nodos, total: pendientes.length + cuantasEntran(estado, [...compras.map((c) => c.costo), ...Object.values(nodos).flat().map((id) => costoNodo(estado, id))]) };
}

/** Junta cristal sin gastarlo: le alcanza para muchísimas mejoras, o para varias y todavía no compró ninguna. */
export function amontona(estado, { total } = disponibles(estado)) {
  const estrena = !Object.keys(estado.arbol).length && !tiposConstruidos(estado).some((c) => mejorasDe(c).some((a) => rangoMejora(c, a)));
  return total >= (estrena ? 10 : 30);
}

/** Lo que conviene hacer primero: una habilidad gratis, un final del árbol o, si no, lo más barato. Null si no hay nada. */
export function sugerida(estado, { pendientes, compras, nodos } = disponibles(estado)) {
  if (pendientes.length) return { en: 'caminos', costo: 0, ...pendientes[0] };
  const opciones = [
    ...Object.values(nodos).flat().map((nodo) => ({ en: ARBOL[nodo].rama, nodo, costo: costoNodo(estado, nodo), orden: ARBOL[nodo].final ? 0 : 2 })),
    ...compras.map(({ c, atributo, costo }) => ({ en: 'construcciones', c, atributo, costo, orden: atributo === 'fuerza' ? 1 : 3 })), // si cuestan lo mismo, primero pegar más
  ];
  return opciones.sort((a, b) => (a.orden && 1) - (b.orden && 1) || a.costo - b.costo || a.orden - b.orden)[0] ?? null;
}
