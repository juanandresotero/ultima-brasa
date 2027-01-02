// La mochila es un rompecabezas: cada pieza ocupa las casillas de su tamaño, y entra lo que se sepa acomodar.
// El lugar de cada una va en la pieza misma: `en`, la columna y la hilera de su esquina de arriba a la izquierda.
import { HEROE as H, TALLAS } from '../datos.js';

/** Cuántas casillas ocupa: [ancho, alto]. */
export const medida = ({ ranura, clase }) => TALLAS[clase ?? (ranura === 'arma' ? 'espada' : ranura)] ?? TALLAS[ranura];
/** Cada brasa del héroe le suma una hilera, hasta cinco. El cofre (cofre.js) tiene las suyas, fijas. */
export const hilerasMochila = (h) => h.hileras ?? H.mochila.alto + Math.min(H.mochila.hilerasMas, h.brasas ?? 0);
export const casillasMochila = (h) => H.mochila.ancho * hilerasMochila(h);
export const ocupadas = (h) => h.mochila.reduce((t, p) => t + medida(p)[0] * medida(p)[1], 0);

const vacia = (h) => Array.from({ length: hilerasMochila(h) }, () => Array(H.mochila.ancho).fill(false));
const casillas = (p, [x, y]) => { const [ancho, alto] = medida(p); return Array.from({ length: ancho * alto }, (_, i) => [x + (i % ancho), y + Math.floor(i / ancho)]); };
const cabe = (grilla, p, en) => casillas(p, en).every(([x, y]) => grilla[y]?.[x] === false);
const ocupar = (grilla, p, en) => { for (const [x, y] of casillas(p, en)) grilla[y][x] = true; };

/** El primer hueco donde entra: por columnas, así lo nuevo se va juntando de un lado; o por hileras. */
function hueco(grilla, p, porHileras = false) {
  const [alto, ancho] = [grilla.length, H.mochila.ancho];
  for (let i = 0; i < alto * ancho; i++) {
    const en = porHileras ? [i % ancho, Math.floor(i / ancho)] : [Math.floor(i / alto), i % alto];
    if (cabe(grilla, p, en)) return en;
  }
  return null;
}

/** Le da lugar a lo que todavía no tiene (lo de partidas de antes). Devuelve la grilla y las que no entraron. */
export function acomodar(h) {
  const grilla = vacia(h);
  const sueltas = h.mochila.filter((p) => {
    if (!p.en || !cabe(grilla, p, p.en)) return true;
    ocupar(grilla, p, p.en);
    return false;
  });
  const sobran = sueltas.filter((p) => {
    p.en = hueco(grilla, p);
    if (p.en) ocupar(grilla, p, p.en); else delete p.en;
    return !p.en;
  });
  return { grilla, sobran };
}

/** El primer lugar libre donde entra, o null. */
export const lugarPara = (h, pieza) => hueco(acomodar(h).grilla, pieza);
export const entraEnMochila = (h, pieza) => Boolean(lugarPara(h, pieza));

/** Dónde se dibujan unas pocas piezas juntas, desde arriba, sin moverlas de verdad: pieza -> lugar. */
export function juntar(h, piezas) {
  const grilla = vacia(h);
  const lugares = new Map();
  for (const p of [...piezas].sort((a, b) => medida(b)[1] - medida(a)[1])) {
    const en = hueco(grilla, p, true);
    if (!en) return new Map(piezas.map((q) => [q, q.en])); // no entran así: cada una en su lugar
    ocupar(grilla, p, en);
    lugares.set(p, en);
  }
  return lugares;
}

/** La guarda donde entre: si puede, donde ya estaba o en `prefiere`. Devuelve si entró. */
export function meter(h, pieza, { prefiere = pieza.en, indice = h.mochila.length } = {}) {
  const { grilla } = acomodar(h);
  const en = prefiere && cabe(grilla, pieza, prefiere) ? prefiere : hueco(grilla, pieza);
  if (!en) return false;
  pieza.en = en;
  h.mochila.splice(indice, 0, pieza);
  return true;
}

/** Cómo quedaría todo con esa pieza ahí, corriendo las que pise; null si no se puede. Sirve para una de la mochila y para una que lleva puesta. */
export function alPoner(h, pieza, en) {
  const grilla = vacia(h);
  if (!cabe(grilla, pieza, en)) return null;
  const suyas = new Set(casillas(pieza, en).map(String));
  const otras = h.mochila.filter((p) => p !== pieza && p.en);
  const pisadas = otras.filter((p) => casillas(p, p.en).some((c) => suyas.has(String(c))));
  for (const p of otras) if (!pisadas.includes(p)) ocupar(grilla, p, p.en);
  ocupar(grilla, pieza, en);
  const queda = new Map([[pieza, en]]);
  for (const p of pisadas.sort((a, b) => medida(b)[0] * medida(b)[1] - medida(a)[0] * medida(a)[1])) {
    const otro = pieza.en && cabe(grilla, p, pieza.en) ? pieza.en : hueco(grilla, p);
    if (!otro) return null;
    ocupar(grilla, p, otro);
    queda.set(p, otro);
  }
  return queda;
}

/** La pone en ese lugar. Devuelve si se pudo. */
export function ubicar(h, pieza, en) {
  const queda = alPoner(h, pieza, en);
  for (const [p, lugar] of queda ?? []) p.en = lugar;
  return Boolean(queda);
}

const [ANCHO, ALTO] = [(p) => medida(p)[0], (p) => medida(p)[1]];
const MANERAS = [[ALTO, ANCHO], [(p) => ANCHO(p) * ALTO(p), ALTO], [ANCHO, ALTO]]; // qué va primero: lo más alto, lo más grande o lo más ancho
const TIPO = (p) => p.ranura + (p.clase ?? '');

/** La ordena sola: lo grande primero y lo parecido junto, de la manera que deje más casillas libres juntas al final. Si ninguna entra, no toca nada. */
export function ordenarMochila(h) {
  let mejor = null;
  for (const [una, otra] of MANERAS) {
    for (const porHileras of [true, false]) {
      const grilla = vacia(h);
      const lugares = new Map();
      const fila = [...h.mochila].sort((a, b) => una(b) - una(a) || otra(b) - otra(a) || TIPO(a).localeCompare(TIPO(b)) || b.grado - a.grado);
      const entraron = fila.every((p) => { const en = hueco(grilla, p, porHileras); if (en) { ocupar(grilla, p, en); lugares.set(p, en); } return en; });
      const libres = entraron ? grilla.findLastIndex((f) => f.some(Boolean)) : Infinity; // la última hilera con algo
      if (entraron && (!mejor || libres < mejor.libres)) mejor = { lugares, libres };
    }
  }
  for (const [p, en] of mejor?.lugares ?? []) p.en = en;
  return Boolean(mejor);
}
