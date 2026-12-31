// Cómo se marca en el mapa un yacimiento entero, y no una casilla suya: el que espera su mina lleva alrededor una línea punteada que camina y, en el medio, un rombo que flota;
// el que ya se trabaja queda sobre un suelo teñido de lo que da, con el borde firme (y sus dibujos cambian de tono: modelos.js).
import { iluminada } from '../reglas/luz.js';
import { casillasDe } from '../reglas/yacimientos.js';
import { COLOR, T } from './base.js';
import { COLOR_RECURSO, destello } from './dibujos.js';

const PUNTO = 8; // pixeles entre punto y punto del contorno
const contornos = new WeakMap(); // de cada yacimiento, su contorno en pixeles: no cambia nunca

/** El borde del yacimiento entero, con las esquinas redondeadas y los puntos a distancias parejas. Los yacimientos no tienen huecos: es una sola vuelta. */
export function contornoDe(estado, v) {
  let puntos = contornos.get(v);
  if (!puntos) contornos.set(v, puntos = emparejar(redondear(redondear(vuelta(casillasDe(estado, v), estado.lado)))));
  return puntos;
}

/** Recorre los lados que dan afuera, con el yacimiento siempre a la derecha. Donde dos casillas se tocan solo por la punta, dobla hacia la propia. */
function vuelta(casillas, lado) {
  const suyas = new Set(casillas);
  const lados = new Map(); // esquina de donde sale -> lados: [hacia dónde va]
  const clave = (x, y) => `${x},${y}`;
  const sumar = (x, y, dx, dy) => { const k = clave(x, y); lados.set(k, [...(lados.get(k) ?? []), { x, y, dx, dy }]); };
  for (const i of casillas) {
    const [x, y] = [i % lado, Math.floor(i / lado)];
    if (!suyas.has(i - lado)) sumar(x, y, 1, 0);
    if (!suyas.has(i + 1)) sumar(x + 1, y, 0, 1);
    if (!suyas.has(i + lado)) sumar(x + 1, y + 1, -1, 0);
    if (!suyas.has(i - 1)) sumar(x, y + 1, 0, -1);
  }
  const primero = lados.values().next().value[0];
  const puntos = [];
  let va = primero;
  do {
    puntos.push({ x: (va.x + va.dx / 2) * T, y: (va.y + va.dy / 2) * T });
    const salen = lados.get(clave(va.x + va.dx, va.y + va.dy));
    const { dx, dy } = va;
    va = salen.find((s) => s.dx === -dy && s.dy === dx) ?? salen[0]; // doblar a la derecha es quedarse pegado a la misma casilla
  } while (va !== primero);
  return puntos;
}

/** Corta cada esquina: con dos pasadas queda una curva. */
const redondear = (puntos) => puntos.flatMap((a, i) => {
  const b = puntos[(i + 1) % puntos.length];
  return [0.25, 0.75].map((k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }));
});

/** Los reparte a la misma distancia uno de otro, en grupos de cuatro: así la línea punteada cierra sin un salto. */
function emparejar(puntos) {
  const largos = puntos.map((a, i) => { const b = puntos[(i + 1) % puntos.length]; return Math.hypot(b.x - a.x, b.y - a.y); });
  const total = largos.reduce((s, l) => s + l, 0);
  const cuantos = Math.max(3, Math.round(total / PUNTO / 4)) * 4;
  const parejos = [];
  let [i, andado] = [0, 0];
  for (let n = 0; n < cuantos; n++) {
    const meta = (total * n) / cuantos;
    while (andado + largos[i] < meta) andado += largos[i++];
    const [a, b, k] = [puntos[i], puntos[(i + 1) % puntos.length], (meta - andado) / largos[i]];
    parejos.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  }
  return parejos;
}

/** El punto medio de esas casillas, en pixeles. Si la forma es torcida y el medio cae afuera, la casilla suya más cercana. */
export function medioDe(casillas, lado) {
  const lugares = casillas.map((i) => ({ x: (i % lado) + 0.5, y: Math.floor(i / lado) + 0.5 }));
  const m = { x: lugares.reduce((s, p) => s + p.x, 0) / lugares.length, y: lugares.reduce((s, p) => s + p.y, 0) / lugares.length };
  const lejos = (p) => Math.hypot(p.x - m.x, p.y - m.y);
  const cerca = lugares.reduce((a, b) => (lejos(b) < lejos(a) ? b : a));
  const { x, y } = lejos(cerca) <= 0.75 ? m : cerca;
  return { x: x * T, y: y * T };
}

/** `piso`: la capa de abajo, la que tapan los dibujos. `arriba`: la que los tapa. `mina`: la que lo trabaja, o null. */
export function marcarYacimiento(piso, arriba, estado, v, mina, reloj, lejos) {
  const puntos = contornoDe(estado, v);
  const tinte = COLOR_RECURSO[v.tipo];
  const borde = v.queda ? COLOR.oro : tinte;
  if (mina) {
    piso.fillStyle(0x05070a, 0.5).fillPoints(puntos, true).fillStyle(tinte, 0.2).fillPoints(puntos, true);
    piso.lineStyle(lejos ? 6 : 4, borde, 0.8).strokePoints(puntos, true);
  } else {
    const conLuz = casillasDe(estado, v).filter((i) => iluminada(estado, i % estado.lado, Math.floor(i / estado.lado)));
    if (conLuz.length) {
      const late = 0.5 + Math.sin(reloj * 2.2 + v.x) * 0.5;
      const paso = Math.floor(reloj * 5);
      piso.fillStyle(borde, 0.05 + late * 0.05).fillPoints(puntos, true).lineStyle(lejos ? 5 : 3, borde, 0.55 + late * 0.35);
      puntos.forEach((a, i) => { if ((i + 4 * puntos.length - paso % 4) % 4 < 2) { const b = puntos[(i + 1) % puntos.length]; piso.lineBetween(a.x, a.y, b.x, b.y); } });
      const m = medioDe(conLuz, estado.lado);
      rombo(arriba, m.x, m.y - 30 - late * 5, lejos ? 17 : 12, tinte);
    }
  }
  if (v.queda && !lejos) for (let i = 0; i < 5; i++) { const p = puntos[Math.floor(((i + 0.5) / 5) * puntos.length)]; destello(arriba, p.x, p.y - 8, 6, Math.max(0, Math.sin(reloj * 2.2 + i * 2)) * 0.95, COLOR.claro); }
}

function rombo(g, x, y, r, tinte) {
  const puntas = (s) => [{ x, y: y - s * 1.2 }, { x: x + s, y }, { x, y: y + s * 1.2 }, { x: x - s, y }];
  g.fillStyle(0x0b0d0e, 0.9).fillPoints(puntas(r * 1.4), true).fillStyle(tinte, 1).fillPoints(puntas(r), true).fillStyle(0xffffff, 0.45).fillTriangle(x, y - r * 1.2, x + r, y, x - r, y);
}
