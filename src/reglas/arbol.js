import { ARBOL, CONSTRUCCIONES, EXPANSION, LEGADO, MUTACIONES, PRECIO_ARBOL, RAMAS, RANGOS_PARA_FINAL, RAREZAS, RELIQUIAS } from '../datos.js';
import { atributos, cambiarVarias } from './atributos.js';
import { cuandoSeAbre, trabada } from './desbloqueo.js';
import { iluminar } from './luz.js';

/** Lo que da el árbol. `lista`: cambios a atributos de construcciones. `general`: todo lo demás, por nombre. */
export const crearBonos = () => ({ version: 0, lista: [], general: {} });

/** Cuánto suma el árbol en algo general ('luz', 'botin'…). Cero si no compró nada de eso. */
export const bono = (estado, clave) => estado.bonos.general[clave] ?? 0;

export const rangoDe = (estado, id) => estado.arbol[id] ?? 0;
export const rangosEn = (estado, rama) => Object.entries(estado.arbol).reduce((t, [id, n]) => t + (ARBOL[id].rama === rama ? n : 0), 0);

const visible = (estado, id) => (ARBOL[id].solo ?? estado.modo) === estado.modo;
/** Los nodos que tienen sentido en este modo: los de una rama, o todos. */
export const nodosDe = (estado, rama) => Object.keys(ARBOL).filter((id) => (!rama || ARBOL[id].rama === rama) && visible(estado, id));

/** El nodo que hace falta antes. Si ese no existe en este modo, vale el anterior a él. */
export function previoDe(estado, id) {
  let { pide } = ARBOL[id];
  while (pide && !visible(estado, pide)) pide = ARBOL[pide].pide;
  return pide;
}

/** El final que ya eligió en esa rama, si eligió. Entra uno solo. */
export const finalDe = (estado, rama) => Object.keys(estado.arbol).find((id) => ARBOL[id].final && ARBOL[id].rama === rama);

/** Los que ya tiene o puede llegar a tener: sin los maestros de torres que no lleva ni los finales que descartó al elegir otro. */
export function alcanzables(estado, rama) {
  return nodosDe(estado, rama).filter((id) => {
    const n = ARBOL[id];
    if (rangoDe(estado, id)) return true;
    return !(n.torre && !estado.equipo.includes(n.torre)) && !(n.final && finalDe(estado, n.rama));
  });
}

/** Cada rango cuesta más que el anterior. */
export function costoNodo(estado, id) {
  const { lugar: [columna] } = ARBOL[id];
  return PRECIO_ARBOL[columna] * (rangoDe(estado, id) + 1) * (estado.modo === 'expansion' ? EXPANSION.costoArbol : 1);
}

/** Por qué todavía no se puede subir, sin contar el precio. */
function traba(estado, id) {
  const { rama, torre, final } = ARBOL[id];
  const pide = previoDe(estado, id);
  if (torre && !estado.equipo.includes(torre)) return `No la llevás: sumala en Mi equipo (${CONSTRUCCIONES[torre].nombre})`;
  if (torre && trabada(estado, torre)) return cuandoSeAbre(estado, torre);
  if (pide && !rangoDe(estado, pide)) return `Primero necesitás: ${ARBOL[pide].nombre}`;
  if (!final) return null;
  const otro = finalDe(estado, rama);
  if (otro) return `Ya elegiste ${ARBOL[otro].nombre}: entra un solo final por rama`;
  const faltan = RANGOS_PARA_FINAL - rangosEn(estado, rama);
  return faltan > 0 ? `Te faltan ${faltan} mejoras en ${RAMAS[rama].nombre}` : null;
}

/** 'completo', 'bloqueado' (con `motivo`), 'caro' o 'libre'. */
export function estadoNodo(estado, id) {
  if (rangoDe(estado, id) >= (ARBOL[id].rangos ?? 1)) return { es: 'completo', motivo: 'Ya está al máximo' };
  const motivo = traba(estado, id);
  if (motivo) return { es: 'bloqueado', motivo };
  return estado.recursos.cristal < costoNodo(estado, id) ? { es: 'caro', motivo: 'No te alcanza el cristal' } : { es: 'libre' };
}

/** Sube un rango. Vale para todo lo construido y lo que se construya. Devuelve el motivo si no se puede, o null. */
export function subirNodo(estado, id) {
  if (!Object.hasOwn(ARBOL, id) || !visible(estado, id)) return 'Esa mejora no existe';
  const { es, motivo } = estadoNodo(estado, id);
  if (es !== 'libre') return motivo;
  estado.recursos.cristal -= costoNodo(estado, id);
  cambiarVarias(estado.construcciones, () => {
    estado.arbol[id] = rangoDe(estado, id) + 1;
    recalcular(estado);
  });
  estado.versionMapa++; // las zonas de estandartes y faroles pueden crecer
  if (ARBOL[id].general?.luz) iluminar(estado);
  return null;
}

/** Rehace `estado.bonos` (siempre el mismo objeto: lo comparten los progresos y el héroe) a partir del árbol, las reliquias, el legado del héroe y las mutaciones. */
export function recalcular(estado) {
  const general = {};
  const lista = [];
  const fuentes = [...Object.entries(estado.arbol).map(([id, rango]) => [ARBOL[id], rango]), ...(estado.reliquias ?? []).map((id) => [RELIQUIAS[id], 1]), ...Object.entries(estado.legado ?? {}).map(([id, grado]) => [LEGADO[id], grado])];
  for (const [en, nivel] of Object.entries(estado.mutaciones ?? {})) {
    for (const [, mult, suma] of (MUTACIONES[en] ?? []).slice(0, nivel)) fuentes.push([{ en, mult, suma }, 1]);
  }
  for (const en of estado.raras ?? []) if (RAREZAS[en]) fuentes.push([{ en, suma: RAREZAS[en].suma }, 1]); // rarezas.js
  for (const [{ en, mult, suma, general: g = {} }, rango] of fuentes) {
    if (mult || suma) lista.push({ en, mult, suma, rango });
    for (const [k, v] of Object.entries(g)) general[k] = (general[k] ?? 0) + v * rango;
  }
  for (const id of estado.pasivas ?? []) if (estado.legado?.[id]) general[`pasiva-${id}`] = estado.legado[id]; // heredado.js
  Object.assign(estado.bonos, { version: (estado.bonos.version ?? 0) + 1, lista, general });
}

// Lo que costaba el árbol anterior, de 12 mejoras, y cuántas veces más en Expansión.
const VIEJO = { cimientos: 15, remiendo: 30, escudos: 60, bastion: 120, punteria: 20, ritmo: 40, ojo: 80, furia: 150, picos: 15, mecha: 35, botin: 60, ahorro: 120 };
const VIEJO_EXPANSION = 4;

/** Pasa una partida guardada al árbol nuevo. Devuelve cuánto cristal le reintegró, o 0 si no hacía falta. */
export function migrarArbol(estado) {
  if (!Array.isArray(estado.arbol)) return 0;
  // La casilla extra de luz se conserva: sin ella, el borde de la base quedaría a oscuras de golpe.
  const mecha = estado.arbol.includes('mecha');
  const factor = estado.modo === 'expansion' ? VIEJO_EXPANSION : 1;
  const vuelve = estado.arbol.filter((id) => id !== 'mecha').reduce((t, id) => t + VIEJO[id], 0) * factor;
  estado.arbol = mecha ? { mecha: 1 } : {};
  for (const k of ['mult', 'suma', 'luz', 'botin', 'ahorro']) delete estado.bonos[k];
  recalcular(estado);
  if (estado.heroe) estado.heroe.bonos = estado.bonos;
  for (const c of estado.construcciones) {
    const a = atributos(c);
    c.vida = Math.min(c.vida, a.vidaMax);
    c.escudo = Math.min(c.escudo, a.escudoMax);
  }
  estado.recursos.cristal += vuelve;
  return vuelve;
}
