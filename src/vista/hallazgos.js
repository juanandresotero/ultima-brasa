// Ruinas y altares vistos desde arriba: cómo son, cómo respiran una vez descubiertos y qué pasa en el momento en que dan lo suyo.
// Cada uno hace lo que entrega: de la ruina saltan materiales y sale la carta, el altar manda su saber a una torre, la torre abandonada se prende
// y el santuario marca hasta dónde llega. Las versiones en primera persona están en modelos3d.js y ojos.js.
import { hacia, medio, T } from './base.js';
import { apoyo, brillo, caja, cara, gema, hiladas, linea, lineal, M, ovalo, penasco, tambor, viga } from './pincel.js';

const VIOLETA = 0xb89cff;
const ORO = 0xffd27a;
const { sin, cos, PI } = Math;
const TAU = PI * 2;
const tramo = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

const musgo = (c, x, y, rx, ry = rx * 0.45) => ovalo(c, x, y, rx, ry, lineal(c, x, y - ry, x, y + ry, '#5d7a4a', '#2c3f28'));
/** Letras de los que cuidaban el fuego, talladas y todavía tibias. */
const runas = (c, puntos, color = '#ffb45c') => { for (const [x, y, k] of puntos) { brillo(c, x, y, 5, '255,170,80', 0.35); linea(c, color, 1.1, [x - 1.6, y + 2.6], [x, y - 2.6], [x + 1.6, y + 2.6]); if (k) linea(c, color, 1, [x - 2.4, y - 0.4], [x + 2.4, y - 0.4]); } };
const columna = (c, x, y, alto, entera) => {
  tambor(c, x, y, 5.5, 3, M.piedra); tambor(c, x, y - 2, 4.2, alto, M.hueso);
  for (const u of [-1.8, 0.6]) linea(c, 'rgba(0,0,0,0.25)', 0.8, [x + u, y - 3], [x + u, y - alto]);
  if (entera) caja(c, x, y - alto - 1, 12, 5, 3.5, M.piedra);
  else cara(c, [[x - 4.2, y - alto - 1], [x - 1, y - alto - 5], [x + 1.4, y - alto - 1.5], [x + 4.2, y - alto - 3], [x + 4.2, y - alto + 1], [x - 4.2, y - alto + 1]], M.hueso[1]);
};
const patio = (c) => { apoyo(c, 0, 10, 29, 15, 0.6); caja(c, 0, 18, 46, 24, 2.5, M.roca); caja(c, 0, 15, 40, 20, 3, M.piedra); hiladas(c, -20, -8, 40, 20, 7, 12); };

/** Tres formas, las mismas que en primera persona: un templo, un arco partido y un guardián de piedra. */
export const RUINAS_2D = [
  (c) => {
    patio(c); columna(c, -14, 0, 30, true); columna(c, 13, 0, 30, true);
    caja(c, 0, -34, 42, 6, 6, M.piedra); cara(c, [[-19, -41], [-3, -50], [3, -48], [7, -43], [10, -41]], lineal(c, 0, -50, 0, -41, M.piedra[0], M.piedra[2]));
    runas(c, [[-9, -37], [0, -37, 1], [9, -37]]); columna(c, -14, 14, 11); columna(c, 14, 14, 19);
    viga(c, [-6, 13], [6, 8], 6, M.hueso); musgo(c, -12, -41, 7); musgo(c, 15, 15, 5); for (const [x, y] of [[2, 3], [-3, 20], [21, 20]]) penasco(c, x, y, 3, M.piedra, x);
  },
  (c) => {
    patio(c);
    for (let i = 0; i < 4; i++) caja(c, -14 + (i % 2), 7 - i * 8, 13, 7, 7.5, M.piedra);
    for (let i = 0; i < 2; i++) caja(c, 14 - (i % 2), 7 - i * 8, 13, 7, 7.5, M.piedra);
    for (let i = 0; i < 4; i++) { // las piedras del arco, hasta donde aguantaron
      const p = (r, a) => [cos(a) * r, -24 - sin(a) * r]; const [a, b] = [PI - i * 0.42, PI - (i + 0.94) * 0.42];
      cara(c, [p(9, a), p(20, a), p(20, b), p(9, b)], lineal(c, -16, -44, 6, -20, M.piedra[0], M.piedra[1], M.piedra[2]));
    }
    runas(c, [[-14, -20, 1], [-14, -4], [14, -4, 1]]); musgo(c, 14, -10, 7); musgo(c, -9, -42, 6);
    cara(c, [[2, 12], [10, 6], [17, 12], [12, 19], [4, 19]], lineal(c, 2, 6, 14, 19, M.piedra[0], M.piedra[2])); for (const [x, y] of [[-4, 17], [22, 18], [0, 5]]) penasco(c, x, y, 3.2, M.piedra, x);
  },
  (c) => {
    patio(c); caja(c, 0, 9, 22, 12, 9, M.roca); caja(c, 0, 0, 25, 13, 2.5, M.piedra); runas(c, [[-6, 5], [0, 5, 1], [6, 5]]);
    const manto = lineal(c, -11, 0, 11, 0, M.hueso[0], M.piedra[1], M.piedra[2]); // encapuchado y sin cara: podría ser cualquiera de los que cuidaban
    cara(c, [[-11, -3], [-8, -22], [-5, -30], [5, -30], [8, -22], [11, -3]], manto); for (const x of [-5, 0, 5]) linea(c, 'rgba(0,0,0,.28)', 1, [x * 0.6, -26], [x * 1.3, -4]);
    cara(c, [[-6, -28], [-6, -38], [0, -45], [6, -38], [6, -28], [0, -25]], manto); ovalo(c, 0, -33, 3.6, 5, '#101015');
    linea(c, M.piedra[2], 2.6, [-8, -20], [0, -14], [8, -20]); brillo(c, 0, -16, 13, '255,170,80', 0.75); ovalo(c, 0, -16, 2.4, 3.2, '#ffd9a0');
    musgo(c, -7, -27, 5); musgo(c, 10, 0, 5); viga(c, [-20, 17], [-3, 20], 6, M.hueso); for (const [x, y] of [[18, 17], [13, 21]]) penasco(c, x, y, 3.6, M.piedra, x);
  },
];

/** El altar: gradas redondas, cuatro puntas que se inclinan hacia el medio y el hueco donde flota el cristal. */
export function pintarAltar(c) {
  apoyo(c, 0, 9, 28, 15, 0.6); tambor(c, 0, 14, 24, 3.5, M.roca); tambor(c, 0, 11, 19, 3.5, M.piedra); tambor(c, 0, 7, 13, 3, M.roca);
  const punta = (x, y, l) => cara(c, [[x - 3.4, y], [x - l * 5 - 1, y - 25], [x - l * 5 + 1.5, y - 24], [x + 3.4, y]], lineal(c, x - 3, y, x + 4, y, M.hueso[0], M.piedra[1], M.piedra[3]));
  punta(-13, 3, -1); punta(13, 3, 1);
  tambor(c, 0, 4, 6, 8, M.hueso, 8.5); brillo(c, 0, -6, 18, '175,140,255', 0.8); ovalo(c, 0, -4.5, 6, 2.6, '#cdb8ff');
  punta(-18, 14, -1); punta(18, 14, 1);
  for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.41; linea(c, '#b89cff', 1.2, [cos(a) * 21 - 1, 10 + sin(a) * 9.5], [cos(a) * 21 + 1, 13 + sin(a) * 9.5]); }
}
export const pintarCristal = (c) => { brillo(c, 0, -9, 24, '175,140,255', 0.55); gema(c, 0, 0, 12, 21, ['#f4ecff', '#b89cff', '#6b4fc0', '#2d1f66']); };

/** Lo que sigue pasando ahí después de descubrirlo. `luz` suma luz sobre el dibujo. */
export function respirar(luz, h, reloj) {
  const [x, y, r] = [medio(h.x), medio(h.y), reloj + h.x * 1.7 + h.y];
  if (h.que === 'altar') {
    luz.fillStyle(VIOLETA, 0.05 + sin(r * 1.8) * 0.02).fillEllipse(x, y + 4, 62, 34);
    for (let i = 0; i < 3; i++) { const a = r * 0.9 + (i * TAU) / 3; luz.fillStyle(0xe4d8ff, 0.75).fillCircle(x + cos(a) * 17, y - 18 + sin(a) * 6, 1.5); }
    for (let i = 0; i < 4; i++) { const k = (r * 0.28 + i / 4) % 1; luz.fillStyle(VIOLETA, sin(k * PI) * 0.6).fillCircle(x + sin(i * 2.4 + r * 0.5) * 13, y + 6 - k * 42, 1.3); }
  } else {
    luz.fillStyle(0xffb45c, 0.04 + sin(r * 1.5) * 0.02).fillEllipse(x, y + 2, 56, 34);
    for (let i = 0; i < 3; i++) { const k = (r * 0.17 + i / 3) % 1; luz.fillStyle(ORO, sin(k * PI) * 0.45).fillCircle(x + sin(i * 2.1 + r * 0.4) * 17, y + 8 - k * 38, 1.1); }
    if (!h.relato) return;
    const late = 1 + sin(r * 11) * 0.12 + sin(r * 7.3) * 0.1; // donde había algo escrito queda una vela
    luz.fillStyle(0xffa14a, 0.2 * late).fillCircle(x - 9, y + 17, 9); luz.fillStyle(0xffe9b8, 0.95).fillEllipse(x - 9, y + 15 - late, 2.4, 5 * late);
  }
}

const aro = (g, x, y, r, color, alfa, ancho = 2) => { if (alfa > 0 && r > 0) g.lineStyle(ancho, color, alfa).strokeEllipse(x, y, r * 2, r * 1.3); };
/** Una columna de luz que baja del cielo. `k`: 0 a 1, cuánto se ve. */
function columnaDeLuz(luz, x, y, ancho, alto, color, k) {
  for (const [parte, alfa] of [[1, 0.1], [0.6, 0.16], [0.25, 0.4]]) luz.fillGradientStyle(color, color, color, color, 0, 0, alfa * k, alfa * k).fillRect(x - (ancho * parte) / 2, y - alto, ancho * parte, alto);
  luz.fillStyle(color, 0.22 * k).fillEllipse(x, y, ancho * 1.5, ancho * 0.8);
}
/** Un signo como los de las piedras. */
const signo = (g, x, y, tam, i, color, alfa) => { g.lineStyle(1.6, color, alfa).lineBetween(x - tam * 0.6, y + tam, x, y - tam).lineBetween(x, y - tam, x + tam * 0.6, y + tam); if (i % 2) g.lineBetween(x - tam, y, x + tam, y); };

function carta(g, luz, x, y, t) {
  const k = tramo(t, 0.22, 0.5); const alfa = k * (1 - tramo(t, 0.86, 1));
  if (!alfa) return;
  const [px, py] = [x + sin(t * 9) * 4, y - 12 - k * 40];
  luz.fillStyle(0xffc46b, 0.22 * alfa).fillCircle(px, py, 27).fillStyle(0xffe2a1, 0.25 * alfa).fillCircle(px, py, 16);
  const abre = 2 + 8 * tramo(t, 0.4, 0.55); // se desenrolla
  g.fillStyle(0xf0dcae, alfa).fillRect(px - 7.5, py - abre, 15, abre * 2).fillStyle(0xb98d52, alfa).fillRect(px - 9, py - abre - 2, 18, 3).fillRect(px - 9, py + abre - 1, 18, 3);
  if (abre > 7) for (let i = 0; i < 4; i++) g.fillStyle(0x5b3b20, alfa * 0.8).fillRect(px - 5, py - 6 + i * 3.4, 10 - (i % 3) * 2.5, 1.2);
}

/** La carta que espera sobre la ruina: grande, flotando en su columna de luz, para que se la vea de lejos. La hoja se mece, y el sello late. */
export function cartaTirada(g, h, reloj) {
  const [x, y0] = [medio(h.x), medio(h.y)];
  const y = y0 - 74 + sin(reloj * 1.7) * 6;
  const late = 0.5 + sin(reloj * 3) * 0.5;
  for (const [ancho, alfa] of [[108, 0.10], [66, 0.13], [30, 0.2]]) g.fillGradientStyle(0xffb04a, 0xffb04a, 0xffb04a, 0xffb04a, 0, 0, alfa + late * 0.04, alfa + late * 0.04).fillRect(x - ancho / 2, y0 - 330, ancho, 336);
  for (let i = 0; i < 2; i++) { const k = (reloj * 0.45 + i / 2) % 1; aro(g, x, y0 + 6, 20 + k * 62, ORO, 0.85 * (1 - k), 3); }
  g.fillStyle(0x000000, 0.45).fillEllipse(x, y0 + 8, 62 - late * 6, 20);
  for (const [r, alfa] of [[78, 0.08], [60, 0.12], [46, 0.2]]) g.fillStyle(0xff9a3c, alfa + late * 0.05).fillCircle(x, y, r + late * 5);
  for (let i = 0; i < 9; i++) { const k = (reloj * 0.32 + i / 9) % 1; g.fillStyle(i % 2 ? 0xffe2a1 : 0xff9d3c, sin(k * PI) * 0.9).fillCircle(x + sin(i * 2.4 + reloj) * 34, y0 + 6 - k * 190, 1.6 + (i % 3) * 0.7); }
  const gira = sin(reloj * 1.1) * 0.13; const [c, s] = [cos(gira), sin(gira)];
  const p = (u, v) => ({ x: x + u * c - v * s, y: y + u * s + v * c });
  const forma = (color, alfa, ...puntos) => g.fillStyle(color, alfa).fillPoints(puntos.map(([u, v]) => p(u, v)), true);
  const orilla = [[-25, -33], [-9, -35], [6, -32], [25, -34], [27, -12], [25, 6], [27, 33], [8, 35], [-8, 32], [-26, 34], [-24, 9], [-27, -8]];
  forma(0x1c0d05, 1, ...orilla.map(([u, v]) => [u * 1.13, v * 1.1])); // el borde quemado
  forma(0xc98f4a, 1, ...orilla.map(([u, v]) => [u * 1.04, v * 1.03]));
  forma(0xf2dcaa, 1, ...orilla.map(([u, v]) => [u * 0.96, v * 0.96]));
  forma(0xd9b878, 0.75, [8, -33], [24, -33], [25, 32], [12, 34]); forma(0xb98f55, 0.5, [-25, -2], [25, -4], [25, -1], [-25, 1]);
  for (let i = 0; i < 8; i++) { const [a, v] = [15 - (i % 3) * 5, -24 + i * 5.6 + (i > 3 ? 3 : 0)]; if (v < 20) forma(0x4a2a14, 0.9, [-18, v], [a, v - 0.6], [a, v + 1.6], [-18, v + 2]); }
  const sello = p(11, 22);
  g.fillStyle(0x4d0a06, 1).fillCircle(sello.x, sello.y, 11).fillStyle(0xb3241a, 1).fillCircle(sello.x, sello.y, 9).fillStyle(0xff7a5c, 0.5 + late * 0.5).fillCircle(sello.x - 2, sello.y - 2.5, 3.4);
}

const MOMENTO = {
  /** Las piedras se levantan, saltan los materiales y sale la carta. */
  ruina(g, d, t, luz, x, y) {
    aro(g, x, y + 6, T * 2.5 * Math.sqrt(t), ORO, 1 - t, 3);
    luz.fillStyle(0xffc46b, 0.16 * (1 - t)).fillEllipse(x, y + 4, 90, 54);
    for (let i = 0; i < 7; i++) { // cascotes que quedan un momento en el aire
      const a = i * 0.9; const alto = sin(Math.min(1, t * 1.7) * PI) * (13 + (i % 3) * 7); const r = 26 + (i % 2) * 5; const l = 2.6 + (i % 3);
      const [px, py] = [x + cos(a) * r, y + 8 + sin(a) * r * 0.55 - alto];
      if (t < 0.59) g.fillStyle(0x000000, 0.25).fillEllipse(px, py + alto + 2, l * 2, l).fillStyle(i % 2 ? 0x9aa3a8 : 0x6e777d, 1).fillTriangle(px - l, py + l * 0.6, px + l, py + l * 0.8, px + l * 0.2, py - l);
    }
    for (let i = 0; i < 9; i++) { // madera, piedra y cristal
      const k = (t - 0.08 - i * 0.012) / 0.5; if (k <= 0 || k >= 1) continue;
      const a = i * 2.399; const [px, py] = [x + cos(a) * 44 * k, y - 4 + sin(a) * 20 * k - sin(k * PI) * 46]; const v = Math.min(1, (1 - k) * 3);
      if (i % 3 === 0) g.lineStyle(4, 0xa8703c, v).lineBetween(px - 5, py - 2, px + 5, py + 2).lineStyle(1.4, 0xe0ac70, v).lineBetween(px - 5, py - 3, px + 5, py + 1);
      else if (i % 3 === 1) g.fillStyle(0xaab4ba, v).fillTriangle(px - 5, py + 3, px + 5, py + 4, px, py - 5);
      else { g.fillStyle(0x6fe3e1, v).fillTriangle(px - 3.4, py, px + 3.4, py, px, py - 6).fillStyle(0x2f9da5, v).fillTriangle(px - 3.4, py, px + 3.4, py, px, py + 6); luz.fillStyle(0x6fe3e1, 0.3 * v).fillCircle(px, py, 9); }
    }
    if (d.relato) carta(g, luz, x, y, t);
  },
  /** Baja una columna de luz, giran los signos y lo aprendido viaja hasta la torre. */
  altar(g, d, t, luz, x, y) {
    const k = tramo(t, 0, 0.12) * (1 - tramo(t, 0.62, 0.9));
    columnaDeLuz(luz, x, y + 4, 46, 200, VIOLETA, k);
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + t * 5; const r = 34 - tramo(t, 0.25, 0.45) * 12; signo(luz, x + cos(a) * r, y + 4 + sin(a) * r * 0.55, 3.6, i, 0xe4d8ff, k); }
    const [ax, ay] = d.para ? [medio(d.para.x), medio(d.para.y)] : [x, y - 60];
    for (let i = 0; i < 7; i++) {
      const v = tramo(t, 0.22 + i * 0.03, 0.55 + i * 0.03); if (v <= 0 || v >= 1) continue;
      for (let j = 0; j < 5; j++) { const w = Math.max(0, v - j * 0.022); const lado = sin(w * PI) * ((i % 3) - 1) * 26; luz.fillStyle(j ? VIOLETA : 0xffffff, 0.9 - j * 0.17).fillCircle(x + (ax - x) * w + lado, y - 14 + (ay - y + 6) * w - sin(w * PI) * 48, 4 - j * 0.6); }
    }
    if (d.para && t > 0.5) {
      const l = 1 - tramo(t, 0.7, 1); columnaDeLuz(luz, ax, ay + 6, 30, 90, VIOLETA, l * tramo(t, 0.5, 0.6));
      aro(g, ax, ay + 6, T * 1.3 * tramo(t, 0.52, 0.85), VIOLETA, l, 3);
      for (let i = 0; i < 6; i++) signo(luz, ax + (i - 2.5) * 7, ay + 8 - ((t * 2.2 + i * 0.37) % 1) * 46, 2.8, i, 0xe4d8ff, l);
    }
  },
  /** Alguien la dejó cargada: se prende de abajo hacia arriba. */
  torre(g, d, t, luz, x, y) {
    aro(g, x, y + 8, T * 1.9 * Math.sqrt(t), 0xff9d3c, 1 - t, 3);
    const k = tramo(t, 0, 0.35); const v = 1 - tramo(t, 0.6, 1);
    luz.fillStyle(0xffb45c, 0.3 * v).fillRect(x - 15, y + 12 - k * 58, 30, 2.5).fillStyle(0xff9d3c, 0.14 * v).fillRect(x - 13, y + 12 - k * 58, 26, k * 58);
    for (let i = 0; i < 16; i++) { const s = (t * 2.6 + i * 0.137) % 1; const a = i * 2.399 + s * 4; luz.fillStyle(i % 3 ? ORO : 0xffffff, (1 - s) * v).fillCircle(x + cos(a) * 19 * (1 - s * 0.4), y + 12 + sin(a) * 6 - s * 66, 1.8); }
    if (t > 0.3) { const s = tramo(t, 0.3, 0.6); luz.fillStyle(0xffe2a1, 0.35 * v).fillCircle(x, y - 34, 9 + s * 13); for (const l of [0, 1, 2, 3, 4, 5]) luz.lineStyle(2, 0xffe2a1, v * 0.8).lineBetween(...hacia(x, y - 34, l * 1.047, 13), ...hacia(x, y - 34, l * 1.047, 13 + s * 17)); }
  },
  /** Se dibuja en el piso hasta dónde llega, y se prende una luz por cada relevo. */
  santuario(g, d, t, luz, x, y) {
    const v = 1 - tramo(t, 0.8, 1); const r = T * 4 * tramo(t, 0, 0.3); // redondo de verdad: es la medida de su alcance
    luz.fillStyle(ORO, 0.07 * v).fillCircle(x, y, r); g.lineStyle(3, ORO, 0.9 * v).strokeCircle(x, y, r);
    columnaDeLuz(luz, x, y + 4, 40, 190, ORO, v * tramo(t, 0, 0.15));
    for (let i = 0; i < 12; i++) {
      const p = tramo(t, 0.28 + i * 0.028, 0.34 + i * 0.028) * v; if (!p) continue;
      const [px, py] = hacia(x, y, (i * TAU) / 12 - PI / 2, T * 4); const late = 1 + sin(t * 50 + i) * 0.12;
      luz.fillStyle(0xff9d3c, 0.35 * p).fillCircle(px, py, 13 * late); g.fillStyle(0xffb45c, p).fillEllipse(px, py - 3, 6, 12 * late).fillStyle(0xfff0b5, p).fillEllipse(px, py - 1, 3, 6 * late);
    }
  },
};
/** El momento en que se descubre. `t` va de 0 a 1. */
export const descubrimiento = (g, d, t, luz) => MOMENTO[d.que](g, d, t, luz, medio(d.x), medio(d.y));

/** Lo mismo, con los ojos del héroe. `o`: la escena; `p`: sus polvos. */
export const DESCUBRIR_3D = {
  ruina(o, e, p) { p.tierra.explode(36, e.x, 0.5, e.y); p.claro.explode(e.relato ? 46 : 22, e.x, 1.1, e.y); o.onda(e.x, e.y, 2.5, ORO, 1.1); o.sacude = Math.max(o.sacude, 0.35); },
  altar(o, e, p) {
    const suelo = (q) => o.terreno.piso(q.x, q.y); const alto = suelo(e) + 1.1;
    o.linea([e.x, alto, e.y], [e.x, alto + 9, e.y], 0.35, VIOLETA, 1.6); p.claro.explode(40, e.x, 1.2, e.y); o.onda(e.x, e.y, 2.5, VIOLETA, 1.3);
    if (e.para) { o.linea([e.x, alto, e.y], [e.para.x, suelo(e.para) + 1.2, e.para.y], 0.12, VIOLETA, 1.6); p.claro.explode(26, e.para.x, 1.3, e.para.y); o.onda(e.para.x, e.para.y, 1.4, VIOLETA, 1.3); }
  },
  torre(o, e, p) { p.fuego.explode(46, e.x, 1.4, e.y); p.claro.explode(20, e.x, 0.6, e.y); o.onda(e.x, e.y, 2, 0xff9d3c, 1.1); },
  santuario(o, e, p) { const alto = o.terreno.piso(e.x, e.y); o.linea([e.x, alto, e.y], [e.x, alto + 9, e.y], 0.35, ORO, 1.8); o.onda(e.x, e.y, 4, ORO, 2); for (let i = 0; i < 12; i++) p.fuego.explode(5, e.x + cos((i * TAU) / 12) * 4, 0.4, e.y + sin((i * TAU) / 12) * 4); },
};
