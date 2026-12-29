// Las veintitrés torres que se compran en la tienda después de las clásicas. Mismas reglas que torres.js.
import { barra, borde, C, cap, cil, cris, disco, luz, orbe, piso, pol, punta } from './plano.js';
import { arcoGiro, banda, forma, tubo } from './torres.js';

const PLANO = { luz: 0, sombra: 2 };

/** Diente a diente, un disco que corta. */
export function discoSierra(c, r, T = C.acero) {
  const p = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const k = i % 2 ? r * 0.78 : r; return [Math.cos(a) * k, Math.sin(a) * k]; });
  pol(c, T, p); orbe(c, C.carbon, 0, 0, r * 0.36);
}
const trazo = (c, T, camino, x0, x1) => { c.save(); c.beginPath(); camino(); c.fillStyle = T[1]; c.fill(); c.clip(); c.fillStyle = T[2]; c.fillRect(x0 + (x1 - x0) * 0.64, -90, 90, 180); c.fillStyle = T[0]; c.fillRect(x0, -90, (x1 - x0) * 0.2, 180); c.restore(); c.beginPath(); camino(); borde(c, T[3]); };

export const DE_TIENDA = {
  fuelle: {
    color: 'menta',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.menta; const n = [2, 3, 3, 4][e]; const r = [14, 15, 17, 17][e]; piso(c, 21, 10); cil(c, C.carbon, 0, 16, r + 3, 4);
      for (let i = 0; i < n; i++) { cil(c, C.crema, 0, 12 - i * 9, r - 4, 5); cil(c, T, 0, 8 - i * 9, r, 4); }
      const y = 9 - n * 9; cil(c, banda(d.nivel), 0, y, 7, 8, 11); disco(c, C.carbon, 0, y - 8, 8, 2); if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 9, y - 2, l * 13, -12, 4, l * 0.3);
    },
  },
  sierra: {
    color: 'acero',
    cuerpo(c, d) {
      const e = forma(d.nivel); piso(c, 22, 10); cil(c, C.carbon, 0, 15, 18, 5); if (e >= 1) cil(c, banda(d.nivel), 0, 10, 14, 4);
      for (const l of [-1, 1]) pol(c, C.acero, [[l * 15, 13], [l * 5, 13], [l * 3, -4], [l * 8, -4]]); if (e >= 2) for (const l of [-1, 1]) punta(c, e === 3 ? C.oro : C.acero, l * 14, 9, l * 11, -12, 4, -l * 0.3);
    },
    quieto(c, d) { c.save(); c.translate(0, -9); discoSierra(c, RADIO_SIERRA[forma(d.nivel)]); c.restore(); },
  },
  catapulta: {
    color: 'ocre',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.ocre; piso(c, 24, 11); cap(c, T, 0, 13, 38, 9, 3); for (const x of [-14, 14]) orbe(c, C.marron, x, 13, e >= 2 ? 7.5 : 6); cap(c, banda(d.nivel), 0, 6, 26, 6, 2);
      for (const l of [-1, 1]) pol(c, T, [[l * 14, 4], [l * 9, 4], [l * 3, -12], [l * 7, -12]]); if (e >= 2) for (const l of [-1, 1]) punta(c, e === 3 ? C.oro : C.crema, l * 18, 8, l * 9, -9, 3.5);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: 12, pintar(c) { barra(c, C.marron, [-18 - e * 1.5, 0], [12, 0], 5); cap(c, banda(d.nivel), 4, 9, 7, 18, 3); orbe(c, C.ocre, -19 - e * 1.5, 0, 8 + e * 0.5); orbe(c, C.gris, -19 - e * 1.5, 0, 5.500 + e * 0.5); } }; },
  },
  brea: {
    color: 'brea',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.brea; const r = [15, 17, 19, 20][e]; piso(c, 23, 11);
      for (const l of [-1, 1]) barra(c, C.carbon, [l * r * 0.6, 8], [l * (r * 0.85), 17], 4.5); if (e >= 2) for (const l of [-1, 1]) { c.beginPath(); c.arc(l * (r + 2), -4, 5, 0, 7); borde(c, banda(d.nivel)[3], 5); c.beginPath(); c.arc(l * (r + 2), -4, 5, 0, 7); borde(c, banda(d.nivel)[1], 2.5); }
      orbe(c, T, 0, 1, r); disco(c, banda(d.nivel), 0, -9, r * 0.92, 1); disco(c, ['#ffd27a', '#e58a1f', '#7a3c0b', '#1b0e05'], 0, -10, r * 0.7, 1, 0.4); if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 13, -10, l * 9, -17, 4, l * 0.3); luz(c, 0, -11, 22, '255,160,50', 0.4);
    },
  },
  zarza: {
    color: 'vino',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.vino; const k = [0.82, 0.95, 1.1, 1.18][e]; piso(c, 21, 10); luz(c, 0, -8, 32, '230,40,80', 0.3);
      for (const [l, dx, dy] of [[-1, 17, -14], [1, 17, -14], [-1, 19, 0], [1, 19, 0]].slice(0, e ? 4 : 2)) punta(c, e === 3 ? C.oro : C.musgo, l * 5, 14, l * dx, dy, 4.500, l * 0.5);
      c.save(); c.translate(0, -8); c.scale(k, k); trazo(c, T, () => { c.moveTo(0, 21); c.bezierCurveTo(-24, 5, -21, -16, -9, -16); c.quadraticCurveTo(-2, -16, 0, -8); c.quadraticCurveTo(2, -16, 9, -16); c.bezierCurveTo(21, -16, 24, 5, 0, 21); c.closePath(); }, -18, 18); c.restore();
      for (const [x, y, dx, dy] of [[-14, -12, -9, -7], [14, -12, 9, -7], [0, -17, 0, -13]]) punta(c, C.crema, x * k, y * k, dx, dy, 3);
    },
  },
  arpon: {
    color: 'turquesa',
    cuerpo(c, d) { const e = forma(d.nivel); const T = C.turquesa; piso(c, 21, 10); cil(c, C.carbon, 0, 15, 17, 5); pol(c, T, [[-14, 12], [-8, [-2, -6, -10, -12][e]], [8, [-2, -6, -10, -12][e]], [14, 12]]); if (e >= 1) cil(c, banda(d.nivel), 0, 6, 13.5, 3); if (e >= 2) for (const l of [-1, 1]) { orbe(c, C.marron, l * 15, 9, 6); orbe(c, C.crema, l * 15, 9, 2.5, 1.2); } },
    giro: (d) => { const e = forma(d.nivel); return { alto: [6, 10, 14, 17][e], pintar(c) { barra(c, C.crema, [-6, 0], [22 + e, 0], 2.500); pol(c, e === 3 ? C.oro : C.acero, [[31 + e, 0], [20 + e, -7], [23 + e, 0], [20 + e, 7]], PLANO); tubo(c, C.turquesa, 11 + e, 11, banda(d.nivel)); orbe(c, C.marron, -7, 0, 6.500); } }; },
  },
  guillotina: {
    color: 'crema',
    cuerpo(c, d) {
      const e = forma(d.nivel); const alto = [42, 47, 52, 55][e]; piso(c, 21, 9); cap(c, C.marron, 0, 17, 40, 7, 2); for (const l of [-1, 1]) cap(c, C.crema, l * 14, 12, 6, alto, 2);
      const y = 12 - alto; pol(c, C.acero, [[-11, y + 8], [11, y + 8], [11, y + 18], [-11, y + 29]]); c.beginPath(); c.moveTo(-10.500, y + 28); c.lineTo(10.500, y + 17.500); borde(c, C.rojo[1], 2.500); cap(c, e === 3 ? C.oro : e ? C.rojo : C.marron, 0, y + 7, 40, 8, 2); if (e >= 2) for (const l of [-1, 1]) punta(c, banda(d.nivel), l * 15, y, 0, -11, 4);
    },
  },
  cuervos: {
    color: 'noche',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.noche; piso(c, 18, 8); cap(c, C.marron, 0, 17, 7, 22, 2); if (e >= 1) for (const l of [-1, 1]) barra(c, C.marron, [0, 6], [l * 12, -5], 3.500); cap(c, T, 0, -2, 30, [19, 21, 25, 26][e], 3);
      const y = -2 - [19, 21, 25, 26][e]; for (const x of e >= 2 ? [-9, 0, 9] : [-6, 6]) { c.beginPath(); c.arc(x, -11, 3.8, 0, 7); c.fillStyle = '#07030d'; c.fill(); borde(c, T[3], 1.4); c.beginPath(); c.arc(x + 0.6, -11, 1.3, 0, 7); c.fillStyle = '#ffd76a'; c.fill(); }
      pol(c, e === 3 ? C.oro : C.carbon, [[-21, y + 3], [0, y - 15], [21, y + 3]]); c.save(); c.translate(e >= 2 ? 0 : 11, y - (e >= 2 ? 14 : 6)); pajaro(c); c.restore();
    },
  },
  molinete: {
    color: 'musgo',
    cuerpo(c, d) { const e = forma(d.nivel); piso(c, 22, 10); for (const a of [-16, 16]) barra(c, C.carbon, [0, 2], [a, 15], 4.500); cil(c, C.musgo, 0, 12, [11, 12, 14, 15][e], [8, 11, 14, 16][e]); if (e >= 2) cil(c, banda(d.nivel), 0, 8, 16, 3); },
    giro: (d) => { const e = forma(d.nivel); return { alto: [3, 7, 11, 13][e], pintar(c) { const n = e >= 2 ? 2 : 1; for (let i = -n; i <= n; i++) barra(c, C.carbon, [0, i * (6 - n)], [23 + e, i * (6 - n)], 2.5); cap(c, banda(d.nivel), 17 + e, 8, 5, 16, 2); cap(c, C.musgo, -3, 10, 19, 20, 5); cap(c, C.crema, -9, 14, 7, 7, 2); } }; },
  },
  minera: {
    color: 'oxido',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.oxido; piso(c, 23, 11); pol(c, T, [[-21, 16], [-16, -2], [16, -2], [21, 16]]); disco(c, C.carbon, 0, -2, 16, 2); if (e >= 1) cap(c, banda(d.nivel), 0, 13, 40, 5, 2);
      const mina = (x, y, r) => { for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; punta(c, C.acero, x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, Math.cos(a) * 6, Math.sin(a) * 6, 2.500); } orbe(c, C.carbon, x, y, r); orbe(c, C.rojo, x, y - r * 0.2, r * 0.3, 1.2); };
      if (e >= 2) for (const l of [-1, 1]) mina(l * 12, -4, 7); mina(0, -8, [10, 11, 11, 13][e]); if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 18, 8, l * 9, -15, 4, -l * 0.2);
    },
  },
  espejo: {
    color: 'limon',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.limon; const r = [13, 15, 17, 18][e]; piso(c, 20, 9); for (const a of [-13, 13]) barra(c, C.marron, [0, -4], [a, 16], 4); barra(c, C.marron, [0, -4], [0, 17], 4); luz(c, 0, -16, 38, '255,235,90', 0.45);
      if (e >= 2) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; punta(c, e === 3 ? C.oro : C.crema, Math.cos(a) * r, -16 + Math.sin(a) * r, Math.cos(a) * 9, Math.sin(a) * 9, 3.500); }
      orbe(c, banda(d.nivel), 0, -16, r + 3); orbe(c, T, 0, -16, r); c.beginPath(); c.moveTo(-r * 0.5, -16 + r * 0.45); c.lineTo(r * 0.35, -16 - r * 0.6); c.moveTo(-r * 0.05, -16 + r * 0.6); c.lineTo(r * 0.6, -16 - r * 0.2); borde(c, '#fffce0', 2.500);
    },
  },
  campana: {
    color: 'bronce',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.bronce; const k = [0.86, 0.96, 1.08, 1.16][e]; piso(c, 23, 10); for (const l of [-1, 1]) barra(c, C.marron, [l * 20, 16], [l * 14, -29], 5); cap(c, e === 3 ? C.oro : C.marron, 0, -26, 38, 7, 3); if (e >= 2) for (const l of [-1, 1]) punta(c, banda(d.nivel), l * 15, -31, l * 5, -12, 4);
      orbe(c, C.carbon, 0, 9 * k, 4.500); c.save(); c.translate(0, -26); c.scale(k, k); trazo(c, T, () => { c.moveTo(-4, 0); c.bezierCurveTo(-13, 3, -8, 20, -16, 30); c.quadraticCurveTo(0, 35, 16, 30); c.bezierCurveTo(8, 20, 13, 3, 4, 0); c.closePath(); }, -14, 14); c.beginPath(); c.moveTo(-12, 24); c.quadraticCurveTo(0, 28, 12, 24); borde(c, T[3], 1.8); c.restore();
    },
  },
  ojo: {
    color: 'malva',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.malva; const r = [12, 14, 16, 17][e]; piso(c, 19, 9); pol(c, T, [[-14, 17], [-7, -6], [7, -6], [14, 17]]); if (e >= 1) cap(c, banda(d.nivel), 0, 14, 28, 5, 2); luz(c, 0, -17, 36, '220,90,255', 0.4);
      if (e >= 1) for (const l of [-1, 1]) punta(c, e === 3 ? C.oro : T, l * r * 0.6, -17 - r * 0.5, l * 13, -15, 5, l * 0.35); if (e >= 2) for (const l of [-1, 1]) punta(c, e === 3 ? C.oro : T, l * r * 0.8, -12, l * 15, 3, 4, -l * 0.3);
      orbe(c, C.crema, 0, -17, r); orbe(c, T, 0, -17, r * 0.62); c.beginPath(); c.ellipse(0, -17, r * 0.17, r * 0.5, 0, 0, 7); c.fillStyle = '#12021a'; c.fill();
    },
  },
  prisma: {
    color: 'perla',
    cuerpo(c, d) {
      const e = forma(d.nivel); const k = [0.86, 1, 1.12, 1.2][e]; piso(c, 20, 9); luz(c, 0, -14, 38, '230,220,255', 0.4); cil(c, C.carbon, 0, 15, 15, 5); cil(c, banda(d.nivel), 0, 10, 9, 4);
      if (e >= 2) for (const l of [-1, 1]) cris(c, C.perla, l * 15, 10, 9, 22, l * 5);
      const [x, y, b] = [20 * k, 3, -38 * k]; pol(c, C.perla, [[-x, y], [0, b], [x, y]]); c.save(); c.beginPath(); c.moveTo(-x, y); c.lineTo(0, b); c.lineTo(x, y); c.closePath(); c.clip();
      ['#ff6b5e', '#ffd24a', '#5fe08a', '#5aa8ff'].forEach((color, i) => { c.beginPath(); c.moveTo(-3, b * 0.42); c.lineTo(x + 6, b * 0.42 + 6 + i * 7); c.lineTo(x + 6, b * 0.42 + 13 + i * 7); c.closePath(); c.fillStyle = color; c.fill(); }); c.restore(); c.beginPath(); c.moveTo(-x, y); c.lineTo(0, b); c.lineTo(x, y); c.closePath(); borde(c, C.perla[3]); if (e === 3) orbe(c, C.oro, 0, b, 5);
    },
  },
  alambique: {
    color: 'lima',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.lima; const r = [13, 15, 17, 18][e]; piso(c, 21, 10); cil(c, C.carbon, 0, 16, 14, 5); luz(c, 0, -2, 32, '170,235,70', 0.4); if (e >= 1) { barra(c, C.bronce, [5, -24], [19, -18], 3.500); barra(c, C.bronce, [19, -18], [20, 6], 3.500); orbe(c, T, 20, 10, 6); } if (e === 3) { barra(c, C.bronce, [-5, -24], [-19, -18], 3.500); barra(c, C.bronce, [-19, -18], [-20, 6], 3.500); orbe(c, T, -20, 10, 6); }
      cap(c, C.perla, 0, -8, 9, 20, 2); cap(c, banda(d.nivel), 0, -25, 14, 6, 2); orbe(c, C.perla, 0, -1, r); c.save(); c.beginPath(); c.arc(0, -1, r - 2, 0, 7); c.clip(); c.fillStyle = T[1]; c.fillRect(-30, -4, 60, 30); c.fillStyle = T[2]; c.fillRect(5, -4, 30, 30); c.fillStyle = T[0]; c.fillRect(-30, -5, 60, 3); c.restore();
      for (const [x, y, q] of [[-5, 4, 2.500], [3, 8, 1.800], [-1, 0, 1.500]]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.fillStyle = T[0]; c.fill(); }
    },
  },
  cohetes: {
    color: 'coral',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.coral; const [filas, cols] = [[1, 3], [2, 3], [2, 4], [3, 4]][e]; const [w, h] = [cols * 9 + 6, filas * 11 + 5]; piso(c, 23, 10); for (const a of [-13, 13]) barra(c, C.carbon, [a * 0.5, 4], [a, 16], 4.500); cap(c, banda(d.nivel), 0, 9, 22, 7, 2); cap(c, T, 0, 5, w, h, 4);
      for (let f = 0; f < filas; f++) for (let i = 0; i < cols; i++) { const [x, y] = [(i - (cols - 1) / 2) * 9, -3 - f * 11]; c.beginPath(); c.arc(x, y, 4.300, 0, 7); c.fillStyle = '#1b0608'; c.fill(); pol(c, C.crema, [[x - 2.800, y + 3], [x, y - 7], [x + 2.800, y + 3]], { grosor: 1.200 }); } if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * w * 0.48, -8, l * 10, -14, 4, -l * 0.3);
    },
  },
  // ---------- Las siete de la versión 198 ----------
  // Oliva: tres cañas atadas y, arriba, la caña larga que sopla.
  cerbatana: {
    color: 'oliva',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.oliva; const alto = [22, 26, 31, 34][e]; piso(c, 19, 9);
      for (const x of [-13, 13]) barra(c, T, [x, 16], [x * 0.3, 15 - alto], 4); barra(c, T, [0, 17], [0, 15 - alto], 4);
      for (const y of e >= 1 ? [7, -4] : [4]) barra(c, C.marron, [-(y + 26) * 0.32, y], [(y + 26) * 0.32, y], 2.4);
      cil(c, e === 3 ? C.oro : banda(d.nivel), 0, 17 - alto, 12, 4); if (e >= 2) for (const l of [-1, 1]) punta(c, C.verde, l * 9, 13 - alto, l * 13, -8, 4.5, l * 0.3);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: [13, 17, 22, 25][e], pintar(c) { barra(c, C.oliva, [-11, 0], [24 + e * 2, 0], 3.2); for (const x of [-3, 9]) cap(c, C.marron, x, 3.2, 3, 6.4, 1, PLANO); pol(c, e === 3 ? C.oro : C.rojo, [[-11, 0], [-21, -6], [-17, 0], [-21, 6]], PLANO); } }; },
  },
  // Plomo: un caño corto de boca acampanada sobre su cureña.
  trabuco: {
    color: 'plomo',
    cuerpo(c, d) {
      const e = forma(d.nivel); piso(c, 22, 10); cil(c, C.carbon, 0, 16, 18, 5); cap(c, C.marron, 0, 12, 28, [10, 12, 15, 16][e], 3);
      if (e >= 1) cap(c, banda(d.nivel), 0, 12, 30, 4, 2); for (const l of [-1, 1]) { orbe(c, C.marron, l * 16, 11, 6.5); orbe(c, C.carbon, l * 16, 11, 2.4, 1.2); }
      if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 13, 2, l * 10, -15, 4, -l * 0.3);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: [8, 10, 13, 14][e], pintar(c) { const T = C.plomo; const g = 11 + e; tubo(c, T, 13 + e, g, T); pol(c, e === 3 ? C.oro : T, [[11 + e, -g * 0.5], [25 + e * 2, -g * 0.95 - 2], [25 + e * 2, g * 0.95 + 2], [11 + e, g * 0.5]], PLANO); c.beginPath(); c.ellipse(25.5 + e * 2, 0, 2.6, g * 0.8, 0, 0, 7); c.fillStyle = '#05070c'; c.fill(); cap(c, C.marron, -9, 6, 9, 12, 3); } }; },
  },
  // Cuero: un palo con su par colgado y, arriba, las tres bolas que se revolean.
  boleadoras: {
    color: 'piel',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.piel; const alto = [24, 28, 33, 36][e]; piso(c, 19, 9); cil(c, e >= 1 ? C.gris : C.carbon, 0, 16, 15, 5);
      cap(c, C.marron, 0, 13, 9, alto, 3); if (e >= 1) cap(c, banda(d.nivel), 0, 5, 13, 5, 2);
      for (const l of e >= 2 ? [-1, 1] : [1]) { barra(c, T, [0, 8 - alto * 0.5], [l * 13, 13 - alto * 0.5], 2.6); orbe(c, e === 3 ? C.oro : C.gris, l * 14, 16 - alto * 0.5, 4.6, 1.6); }
      cil(c, T, 0, 16 - alto, 8, 4);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: [15, 19, 24, 27][e], pintar(c) { for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; const [x, y] = [Math.cos(a) * (15 + e), Math.sin(a) * (15 + e)]; barra(c, C.piel, [0, 0], [x, y], 2); orbe(c, i === 0 && e === 3 ? C.oro : C.gris, x, y, 5 + e * 0.4, 1.6); } orbe(c, C.marron, 0, 0, 4, 1.6); } }; },
  },
  // Ciruela: un yunque de piedra y el mazo que cae.
  rompecorazas: {
    color: 'ciruela',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.ciruela; const tope = [-4, -8, -12, -14][e]; piso(c, 23, 10); cil(c, C.gris, 0, 16, 20, 5);
      pol(c, T, [[-17, 13], [-11, tope], [11, tope], [17, 13]]); if (e >= 1) cap(c, banda(d.nivel), 0, 9, 31, 5, 2);
      if (e >= 2) for (const l of [-1, 1]) cap(c, C.acero, l * 16, 14, 7, 20, 2); if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 16, -6, l * 6, -14, 4, -l * 0.3);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: [9, 13, 17, 19][e], pintar(c) { const [x, r] = [19 + e, 11 + e]; barra(c, C.marron, [-10, 0], [15, 0], 4.5); cap(c, C.ciruela, x, r, 13 + e, r * 2, 3); for (const y of [-r + 2, r + 2]) cap(c, e === 3 ? C.oro : C.acero, x, y, 15 + e, 4, 1, PLANO); orbe(c, C.carbon, -10, 0, 4, 1.6); } }; },
  },
  // Grana: una ballesta con su caja de virotes encima.
  repetidora: {
    color: 'grana',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.grana; const tope = [-3, -7, -12, -13][e]; piso(c, 21, 10); cil(c, C.carbon, 0, 16, 17, 5);
      pol(c, T, [[-14, 13], [-9, tope], [9, tope], [14, 13]]); if (e >= 1) cap(c, banda(d.nivel), 0, 10, 26, 5, 2);
      if (e >= 2) for (const l of [-1, 1]) for (const y of [12, 4]) barra(c, C.crema, [l * 18, y], [l * 18, y - 7], 1.8);
      if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 11, 0, l * 13, -16, 4.5, -l * 0.3);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: [9, 13, 18, 19][e], pintar(c) { arcoGiro(c, [1, 1.08, 1.16, 1.24][e], e === 3 ? C.oro : C.grana); cap(c, C.marron, -2, 7, 17, 14, 2); for (const y of [-3.5, 0, 3.5]) { c.beginPath(); c.moveTo(-8, y); c.lineTo(4, y); borde(c, C.crema[0], 1.4); } cap(c, banda(d.nivel), -2, -6, 19, 3, 1, PLANO); } }; },
  },
  // Jade: una piedra negra con su argolla, y las cadenas que brillan.
  grilletes: {
    color: 'jade',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.jade; const alto = [26, 30, 35, 38][e]; const y0 = 9 - alto * 0.55; piso(c, 21, 10); cil(c, C.carbon, 0, 16, 18, 5); cap(c, C.carbon, 0, 13, 20, alto, 4);
      if (e >= 1) cap(c, banda(d.nivel), 0, 13, 24, 5, 2); luz(c, 0, y0, 26, '63,207,142', 0.4);
      const aro = (x, y, r, g = 3) => { c.beginPath(); c.arc(x, y, r, 0, 7); borde(c, T[3], g + 2.6); c.beginPath(); c.arc(x, y, r, 0, 7); borde(c, T[1], g); c.beginPath(); c.arc(x, y, r, 3.4, 4.9); borde(c, T[0], g * 0.5); };
      aro(0, y0, 7.5);
      for (const l of e >= 2 ? [-1, 1] : [1]) { for (let i = 1; i <= 3; i++) aro(l * (6 + i * 4.6), y0 + i * i * 1.5, 3, 1.8); aro(l * 23, 12, 4.6, 2.6); }
      if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 8, 13 - alto, l * 7, -12, 4, -l * 0.3);
    },
  },
  // Índigo: la atalaya más alta, con un arco que no entra en ninguna otra.
  arcoLargo: {
    color: 'indigo',
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.indigo; const alto = [30, 34, 39, 42][e]; piso(c, 19, 9);
      if (e >= 1) cil(c, banda(d.nivel), 0, 16, 15, 5); cil(c, T, 0, 13, 9, alto - 6, 7);
      for (const y of e >= 2 ? [3, -9] : [0]) cap(c, C.carbon, 0, y, 4, 7, 1, PLANO);
      cil(c, T, 0, 15 - alto, 14, 5); if (e >= 2) for (const x of [-11, 0, 11]) cap(c, T, x, (x ? 11 : 15) - alto, 6, 7, 1);
      if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 9, 8 - alto, l * 15, -12, 4.5, l * 0.2);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: [24, 28, 34, 37][e], pintar: (c) => arcoGiro(c, [1.45, 1.55, 1.65, 1.8][e], e === 3 ? C.oro : C.indigo, C.crema) }; },
  },
};
export const RADIO_SIERRA = [15, 17, 19, 21];

function pajaro(c) {
  pol(c, C.carbon, [[-9, 1], [-3, -5], [3, -6], [6, -3], [10, -2], [5, 0], [1, 4], [-4, 3]], PLANO); c.beginPath(); c.arc(4, -3.5, 0.9, 0, 7); c.fillStyle = '#ffd76a'; c.fill();
}
