// Los yacimientos son macizos: un bosque, una cantera, una veta. Ocupan varias casillas pegadas, no se los atraviesa y llevan una sola mina, puesta en su borde.
// Los de las partidas de antes ocupan una casilla y se pisan, como entonces: no tienen `casillas`.
import { CONSTRUCCIONES, YACIMIENTOS } from '../datos.js';
import { azar, entero } from './azar.js';

export const VETA = 4; // en `terreno`: casilla de un yacimiento
const ORTO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const FORMAS = [0.3, 1.2, 2.6]; // cuánto se aprieta al crecer: desparramado, parejo o apretado

/** Las casillas de un yacimiento, como índices del mapa. */
export const casillasDe = (estado, v) => v.casillas ?? [v.y * estado.lado + v.x];
export const lugaresDe = (estado, v) => casillasDe(estado, v).map((i) => ({ x: i % estado.lado, y: Math.floor(i / estado.lado) }));
/** La mina que lo trabaja, si tiene. */
export const minaDe = (estado, v) => casillasDe(estado, v).map((i) => estado.casillas[i]).find((c) => c && CONSTRUCCIONES[c.tipo].familia === 'mina');
/** ¿Se llega a esa casilla caminando? La mina va donde se la pueda alcanzar: en el borde del macizo. */
export const alBorde = (estado, x, y) => [[0, 0], ...ORTO].some(([dx, dy]) => estado.terreno[(y + dy) * estado.lado + x + dx] === 0);

/**
 * Las casillas de un yacimiento que crece desde (x, y): tantas como pide su recurso, pegadas, con una forma al azar (apretado, desparramado o estirado).
 * `sirve(x, y)` dice si una casilla está libre. Alrededor de todo el macizo queda una vuelta de casillas libres: así nunca cierra un paso. Devuelve null si no hay lugar.
 * `cuantas`: para pedirlo de otro tamaño que el de su recurso.
 */
export function crecer(estado, x, y, tipo, sirve, cuantas) {
  const { lado } = estado;
  const despejada = (cx, cy) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!sirve(cx + dx, cy + dy)) return false; return true; };
  if (!despejada(x, y)) return null;
  const [min, max] = YACIMIENTOS[tipo];
  const meta = cuantas ?? entero(estado, min, max);
  const apego = FORMAS[entero(estado, 0, FORMAS.length - 1)];
  const [estira, rumbo] = [azar(estado) < 0.4 ? 2 : 0, azar(estado) * Math.PI];
  const suyas = new Set([y * lado + x]);
  while (suyas.size < meta) {
    const candidatas = new Map(); // casilla -> cuánto tira
    let total = 0;
    for (const i of suyas) for (const [dx, dy] of ORTO) {
      const [cx, cy] = [(i % lado) + dx, Math.floor(i / lado) + dy];
      const j = cy * lado + cx;
      if (suyas.has(j) || candidatas.has(j) || !despejada(cx, cy)) continue;
      const pegadas = ORTO.filter(([ax, ay]) => suyas.has((cy + ay) * lado + cx + ax)).length;
      const peso = pegadas ** apego * (1 + estira * Math.abs(Math.cos(Math.atan2(cy - y, cx - x) - rumbo)));
      candidatas.set(j, peso);
      total += peso;
    }
    if (!candidatas.size) break;
    let n = azar(estado) * total;
    let elegida = -1;
    for (const [j, peso] of candidatas) { elegida = j; if ((n -= peso) <= 0) break; }
    suyas.add(elegida);
  }
  if (suyas.size < (cuantas ?? min)) return null; // no entra entero: acá no va
  for (const i of huecos(suyas, lado)) suyas.add(i); // una casilla encerrada no le sirve a nadie
  return [...suyas];
}

/** Las casillas que quedaron encerradas adentro del macizo. */
function huecos(suyas, lado) {
  const xs = [...suyas].map((i) => i % lado);
  const ys = [...suyas].map((i) => Math.floor(i / lado));
  const [x0, x1, y0, y1] = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1];
  const afuera = new Set([y0 * lado + x0]);
  const cola = [...afuera];
  while (cola.length) {
    const i = cola.pop();
    for (const [dx, dy] of ORTO) {
      const [cx, cy] = [(i % lado) + dx, Math.floor(i / lado) + dy];
      const j = cy * lado + cx;
      if (cx < x0 || cx > x1 || cy < y0 || cy > y1 || suyas.has(j) || afuera.has(j)) continue;
      afuera.add(j);
      cola.push(j);
    }
  }
  const adentro = [];
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (!suyas.has(cy * lado + cx) && !afuera.has(cy * lado + cx)) adentro.push(cy * lado + cx);
  return adentro;
}

/** Deja en el mapa un yacimiento con esas casillas: por ellas ya no se pasa. */
export function asentar(estado, x, y, tipo, casillas, queda = 0) {
  for (const i of casillas) estado.terreno[i] = VETA;
  const v = queda ? { x, y, tipo, casillas, queda } : { x, y, tipo, casillas };
  estado.yacimientos.push(v);
  return v;
}

/** Pone un yacimiento que crece desde (x, y). Devuelve el yacimiento, o null si no hay lugar. */
export function ponerYacimiento(estado, x, y, tipo, sirve, queda = 0, cuantas) {
  const casillas = crecer(estado, x, y, tipo, sirve, cuantas);
  return casillas && asentar(estado, x, y, tipo, casillas, queda);
}

/** Se agotó: desaparece y vuelve a dejar pasar. */
export function quitarYacimiento(estado, v) {
  for (const i of casillasDe(estado, v)) if (estado.terreno[i] === VETA) estado.terreno[i] = 0;
  estado.yacimientos = estado.yacimientos.filter((otro) => otro !== v);
  estado.versionMapa++;
}
