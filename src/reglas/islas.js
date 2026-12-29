// El mapa del acto tres: cinco islas en fila, en zigzag, separadas por vacío. Usa lo mismo que el camino del acto dos (camino.js):
// `recorrido` dice en qué isla está cada casilla, y los puentes son sus "puertas", cerradas hasta que se sella el pozo de la isla anterior.
import { ISLAS as I, EXPANSION as X, BIOMAS } from '../datos.js';
import { azar, entero } from './azar.js';
import { PUERTA } from './camino.js';
import { ruido, sortear, sortearEnemigo } from './mundo.js';

const [LIBRE, MONTE] = [0, 1]; // el vacío es monte: no se pisa ni se construye
const LARGO = 100; // lo que mide una isla en `recorrido`: da igual cuánto, mientras cada una tenga lo suyo

/** El medio de cada isla, de izquierda a derecha. */
export function centrosDeIslas(lado = I.lado) {
  const medio = (lado - 1) / 2;
  const x0 = medio - (I.paso * (I.radios.length - 1)) / 2;
  return I.radios.map((radio, k) => ({ x: Math.round(x0 + k * I.paso), y: Math.round(medio + (k % 2 ? -1 : 1) * I.zigzag), radio }));
}
export const inicioDeIslas = (() => { const [{ x, y }] = centrosDeIslas(); return { x, y }; })();

export function crearIslas(estado) {
  const { lado, terreno, nucleo } = estado;
  const islas = centrosDeIslas(lado);
  const [orilla, rocas] = [ruido(estado, 6), ruido(estado, 4)];
  const recorrido = new Float32Array(lado * lado).fill(-1);
  const clave = (x, y) => y * lado + x;
  terreno.fill(MONTE);
  for (const [k, c] of islas.entries()) {
    for (let y = Math.max(2, c.y - c.radio - 3); y <= Math.min(lado - 3, c.y + c.radio + 3); y++) for (let x = Math.max(2, c.x - c.radio - 3); x <= Math.min(lado - 3, c.x + c.radio + 3); x++) {
      const i = clave(x, y);
      const d = Math.hypot(x - c.x, y - c.y);
      if (d > c.radio + (orilla[i] - 0.5) * 5) continue;
      recorrido[i] = (k + 0.5) * LARGO;
      terreno[i] = d > 5 && d < c.radio - 3 && rocas[i] > 0.86 ? MONTE : LIBRE; // alguna roca suelta, lejos del medio y de la orilla
    }
  }
  Object.assign(estado, { recorrido, largoTramo: LARGO, puertas: [], escala: 1, giro: 0, ondas: orilla, islas });
  // Los puentes: una franja derecha entre dos islas. Lo que cae en el vacío es el puente; cerrado es PUERTA, y al abrirse se puede pisar.
  for (let k = 0; k < islas.length - 1; k++) {
    const [a, b] = [islas[k], islas[k + 1]];
    const largo = Math.hypot(b.x - a.x, b.y - a.y);
    const [ux, uy] = [(b.x - a.x) / largo, (b.y - a.y) / largo];
    const casillas = [];
    for (let y = Math.min(a.y, b.y) - 3; y <= Math.max(a.y, b.y) + 3; y++) for (let x = a.x; x <= b.x; x++) {
      const [px, py] = [x - a.x, y - a.y];
      const [avance, alCostado] = [px * ux + py * uy, Math.abs(px * uy - py * ux)];
      if (alCostado > I.puente || avance < 0 || avance > largo) continue;
      const i = clave(x, y);
      if (recorrido[i] >= 0) { if (terreno[i] === MONTE) terreno[i] = LIBRE; continue; } // dentro de una isla: que no lo tape una roca
      recorrido[i] = (k + 0.5) * LARGO; // el puente es de la isla de la que sale
      terreno[i] = PUERTA;
      casillas.push({ x, y });
    }
    const medio = casillas[Math.floor(casillas.length / 2)] ?? { x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) };
    estado.puertas.push({ x: medio.x, y: medio.y, casillas, abierta: false });
  }

  const usadas = new Set();
  const libre = (x, y) => x > 0 && y > 0 && x < lado && y < lado && terreno[clave(x, y)] === LIBRE && !usadas.has(clave(x, y));
  const usar = (x, y) => usadas.add(clave(x, y));
  const islaDe = (x, y) => Math.floor(recorrido[clave(x, y)] / LARGO);
  /** Un lugar libre de esa isla, a tantas casillas de su medio hacia ese ángulo, o lo más cerca que se pueda. */
  const lugarEn = (k, lejos, angulo) => {
    const [cx, cy] = [Math.round(islas[k].x + Math.cos(angulo) * lejos), Math.round(islas[k].y + Math.sin(angulo) * lejos)];
    for (let r = 0; r < 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && libre(cx + dx, cy + dy) && islaDe(cx + dx, cy + dy) === k) return { x: cx + dx, y: cy + dy };
    return { x: islas[k].x, y: islas[k].y };
  };
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) usar(nucleo.x + dx, nucleo.y + dy);

  Object.assign(estado, { hogueras: [], nidos: [], hallazgos: [], relatos: 0, luzRevisada: -1, proximoSuelto: X.filtraciones.primero, proximoMeteorito: X.meteoritos.primero, proximaRevision: 0 });
  const nido = (x, y, tipos, k, despierto = false) => {
    const n = { id: estado.nidos.length + 1, x, y, despierto, miembros: [], tramo: k + 1 };
    for (const tipo of tipos) {
      let lugar = { x, y };
      for (let i = 0; i < 12; i++) { const p = { x: x + entero(estado, -3, 3), y: y + entero(estado, -3, 3) }; if (libre(p.x, p.y) && islaDe(p.x, p.y) === k) { lugar = p; break; } }
      n.miembros.push({ ...lugar, tipo });
    }
    estado.nidos.push(n);
    return n;
  };
  // Los pozos: el primero, cerca de la base y del lado contrario al puente; los demás, en el medio de su isla. Son hogueras sin guardián: los defienden sus oleadas.
  for (const k of islas.keys()) {
    const lugar = k ? lugarEn(k, 0, 0) : lugarEn(0, 11, Math.PI);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) usar(lugar.x + dx, lugar.y + dy);
    estado.hogueras.push({ ...lugar, bioma: I.biomas[k], encendida: false, desde: 0, pozo: true, nido: nido(lugar.x, lugar.y, [], k, true).id });
  }
  const llegada = lugarEn(0, 5, Math.PI / 2);
  estado.lugares = { portal: llegada };
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) usar(llegada.x + dx, llegada.y + dy);

  // Yacimientos: los de siempre alrededor del Núcleo, y unos cuantos en cada isla.
  const veta = (x, y, tipo, queda) => { usar(x, y); estado.yacimientos.push(queda ? { x, y, tipo, queda } : { x, y, tipo }); };
  for (const [tipo, min, max] of [['madera', 3, 6], ['piedra', 3, 6], ['madera', 4, 8], ['piedra', 4, 8], ['hierro', 6, 10], ['hierro', 6, 10], ['cristal', 7, 11], ['cristal', 7, 11]]) for (let i = 0; i < 300; i++) {
    const p = lugarEn(0, min + azar(estado) * (max - min), azar(estado) * Math.PI * 2);
    if (libre(p.x, p.y) && estado.yacimientos.every((v) => Math.hypot(v.x - p.x, v.y - p.y) >= 2)) { veta(p.x, p.y, tipo); break; }
  }
  for (const [k, c] of islas.entries()) for (let i = 0; i < (k ? 9 : 5); i++) {
    const p = lugarEn(k, 5 + azar(estado) * (c.radio - 8), azar(estado) * Math.PI * 2);
    if (!libre(p.x, p.y) || Math.hypot(p.x - nucleo.x, p.y - nucleo.y) < 11 || estado.yacimientos.some((v) => Math.hypot(v.x - p.x, v.y - p.y) < 3)) continue;
    veta(p.x, p.y, sortear(estado, { ...BIOMAS[I.biomas[k]].yacimientos }), azar(estado) < X.vetaRica.probabilidad ? X.vetaRica.cantidad : 0);
  }
  // Los que duermen en cada isla, lejos del pozo.
  for (const [k, c] of islas.entries()) for (let i = 0; i < I.nidos.porIsla[k]; i++) {
    const p = lugarEn(k, c.radio * (0.55 + azar(estado) * 0.3), azar(estado) * Math.PI * 2);
    if (!libre(p.x, p.y)) continue;
    nido(p.x, p.y, Array.from({ length: I.nidos.base + k * I.nidos.porTramo + entero(estado, 0, 1) }, () => sortearEnemigo(estado, p.x, p.y)), k);
  }
  // El héroe llega libre: su cárcel queda vacía, solo para que las reglas de siempre la encuentren.
  estado.prision = { ...llegada, nido: nido(llegada.x, llegada.y, [], 0, true).id };
}
