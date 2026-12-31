// Las cosas que aparecen en los dibujos de la historia: el fuego, la hoguera, los árboles, las rocas, los cristales y la luz.
// Lo quieto se dibuja una sola vez y se guarda; lo que se mueve (llamas, copas, destellos) va con un reloj propio, así late siempre
// parejo aunque la escena esté detenida. (0, 0) es donde la cosa apoya; hacia arriba, negativo.
import { C, piso, pol } from './plano.js';

const TAU = Math.PI * 2;
const { sin, cos, min, max, abs, floor } = Math;
export const ahora = () => performance.now() / 1000;
/** Azar que da siempre lo mismo para el mismo número. */
export const azar = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
/** El temblor de un fuego: alrededor de 1. `i` lo separa del de al lado. */
export const temblor = (i = 0) => { const t = ahora(); return 1 + sin(t * 7.3 + i) * 0.03 + sin(t * 12.7 + i * 2.1) * 0.02 + sin(t * 2.1 + i) * 0.02; };

/** Una luz que se apaga de a poco, sin borde a la vista. */
export function luz(c, x, y, r, rgb, alfa = 0.6) {
  if (r <= 0 || alfa <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [k, f] of [[0, 1], [0.15, 0.78], [0.32, 0.46], [0.5, 0.23], [0.7, 0.08], [0.86, 0.02], [1, 0]]) g.addColorStop(k, `rgba(${rgb},${alfa * f})`);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}

const guardados = new Map();
/** Dibuja `pintar` una sola vez en un lienzo de `w` x `h` con el apoyo en (`ax`, `ay`), y después lo repite. */
export function guardado(c, clave, w, h, ax, ay, pintar, nitidez = 3) {
  let g = guardados.get(clave);
  if (!g) {
    g = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * nitidez), height: Math.ceil(h * nitidez) });
    const k = g.getContext('2d'); k.scale(nitidez, nitidez); k.translate(ax, ay); pintar(k);
    guardados.set(clave, g);
    if (guardados.size > 40) guardados.delete(guardados.keys().next().value); // al cambiar el tamaño de la ventana se rehacen los fondos: que no se junten
  }
  c.drawImage(g, -ax, -ay, w, h);
}

// Las lenguas de una llama: [corrida, ancho, alto], todo según su tamaño. De atrás para adelante.
const LENGUAS = [[-0.24, 0.17, 0.6], [0.25, 0.17, 0.66], [-0.11, 0.2, 0.84], [0.13, 0.19, 0.76], [0, 0.24, 1.06]];
const CAPAS = [[1, '#b9330f'], [0.84, '#e8611a'], [0.64, '#ff9a34'], [0.44, '#ffd06a'], [0.24, '#fff6d2']];
function lengua(c, x, y, ancho, alto, t, i) {
  const lado = [];
  c.moveTo(x - ancho * 0.7, y);
  for (let n = 1; n <= 11; n++) {
    const p = n / 11;
    const centro = x + sin(t * 5.2 - p * 3.6 + i * 2.1) * alto * 0.085 * p + sin(t * 1.7 + i) * alto * 0.05 * p * p;
    const w = ancho * (0.7 + sin(p * 2.6) * 0.42) * (1 - p) ** 0.72;
    c.lineTo(centro - w, y - alto * p); lado.push([centro + w, y - alto * p]);
  }
  for (const p of lado.reverse()) c.lineTo(...p);
  c.lineTo(x + ancho * 0.7, y);
  c.quadraticCurveTo(x, y + ancho * 0.5, x - ancho * 0.7, y);
}
/** Una llama viva, con el pie en (x, y): lenguas que bailan cada una a su ritmo, y pedacitos que se sueltan arriba. */
export function fuego(c, x, y, alto) {
  if (alto < 1) return;
  const t = ahora() + azar(x + y * 3) * 9;
  luz(c, x, y - alto * 0.45, alto * 1.7 * temblor(x), '255,130,40', 0.55);
  for (const [k, color] of CAPAS) {
    c.fillStyle = color; c.beginPath();
    LENGUAS.forEach(([dx, w, h], i) => lengua(c, x + dx * alto * (0.4 + k * 0.6), y - alto * 0.02 * (1 - k), w * alto * k, h * alto * k * (0.94 + sin(t * (3.1 + i * 0.7) + i * 1.9) * 0.13), t, i));
    c.fill();
  }
  for (let i = 0; i < 3; i++) { // lo que se suelta
    const v = (t * 0.9 + i / 3) % 1; const r = alto * 0.065 * (1 - v); const px = x + sin(t * 3 + i * 4) * alto * 0.12; const py = y - alto * (0.92 + v * 0.45);
    c.fillStyle = v < 0.4 ? '#ffb44a' : '#e8611a'; c.beginPath(); c.moveTo(px, py - r * 2.4); c.quadraticCurveTo(px + r * 1.3, py, px, py + r); c.quadraticCurveTo(px - r * 1.3, py, px, py - r * 2.4); c.fill();
  }
}

const giro = (i) => (i / 11) * TAU;
/** Una piedra del ruedo. `arde`: del lado de adentro le da el fuego. */
function piedra(c, i, arde) {
  const [x, y] = [cos(giro(i)) * 25, 5 + sin(giro(i)) * 17];
  const r = 6.5 + azar(i + 3) * 1.3;
  const borde = () => { c.beginPath(); for (let n = 0; n < 7; n++) { const a = (n / 7) * TAU + azar(i) * 2; const d = r * (0.84 + azar(i * 9 + n) * 0.28); c.lineTo(x + cos(a) * d, y + sin(a) * d * 0.86); } c.closePath(); };
  borde();
  const g = c.createLinearGradient(x - cos(giro(i)) * r, y - sin(giro(i)) * r - 2, x + cos(giro(i)) * r, y + sin(giro(i)) * r + 3);
  for (const [k, color] of arde ? [[0, '#ffd9a0'], [0.3, '#c98a5c'], [0.65, '#6e5a56'], [1, '#393238']] : [[0, '#6d717c'], [0.5, '#474a56'], [1, '#262833']]) g.addColorStop(k, color);
  c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.strokeStyle = arde ? 'rgba(255,240,210,.5)' : 'rgba(200,214,240,.22)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - r * 0.7, y - r * 0.2); c.lineTo(x - r * 0.1, y - r * 0.62); c.lineTo(x + r * 0.55, y - r * 0.4); c.stroke(); c.strokeStyle = 'rgba(20,14,18,.3)'; c.beginPath(); c.moveTo(x - r * 0.1, y - r * 0.62); c.lineTo(x + r * 0.12, y + r * 0.1); c.lineTo(x - r * 0.2, y + r * 0.8); c.stroke(); c.restore();
  borde(); c.strokeStyle = '#1a1318'; c.lineWidth = 1.7; c.lineJoin = 'round'; c.stroke();
}
function tronco(c, [x0, y0], [x1, y1], arde) {
  c.lineCap = 'round';
  for (const [w, color] of [[9, '#1a0d08'], [6.4, arde ? '#6b3a1e' : '#3a2a24'], [2.4, arde ? '#a8632f' : '#54423a']]) { const d = w === 2.4 ? 1.7 : 0; c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0 - d); c.lineTo(x1, y1 - d); c.stroke(); }
  c.fillStyle = arde ? '#e0a869' : '#7a6656'; c.strokeStyle = '#1a0d08'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x0, y0, 3.5, 3.9, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = arde ? '#8a5226' : '#4a3a32'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(x0, y0, 1.7, 2, 0, 0, TAU); c.stroke();
}
const cama = (c) => { const g = c.createRadialGradient(0, 4, 0, 0, 4, 23); g.addColorStop(0, '#3a2a28'); g.addColorStop(1, '#120c10'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 5, 23, 15, 0, 0, TAU); c.fill(); };
const atras = (arde) => (c) => { piso(c, 38, 22, 7); cama(c); for (let i = 6; i < 11; i++) piedra(c, i, arde); tronco(c, [-14, 6], [9, -6], arde); tronco(c, [14, 6], [-9, -6], arde); };
const adelante = (arde) => (c) => { tronco(c, [-12, 14], [10, 3], arde); tronco(c, [12, 14], [-10, 3], arde); for (let i = 0; i < 6; i++) piedra(c, i, arde); };
/** Una hoguera entera, con un solo fuego: nace entre los troncos y las piedras de adelante lo tapan. `fuerza`: 0 apagada y 1 encendida. */
export function hogar(c, fuerza = 1) {
  const parte = (que, pintar) => {
    guardado(c, `${que}-fria`, 90, 70, 45, 35, pintar(false), 4);
    if (fuerza <= 0) return;
    c.save(); c.globalAlpha *= min(1, fuerza * (0.86 + (temblor(4) - 1) * 3)); guardado(c, `${que}-arde`, 90, 70, 45, 35, pintar(true), 4); c.restore();
  };
  parte('atras', atras);
  const t = ahora();
  for (let i = 0; i < 9; i++) { const v = max(fuerza, 0.1) * (0.55 + sin(t * (1.6 + azar(i)) + i * 2) * 0.45); c.fillStyle = `rgba(255,${floor(90 + v * 110)},50,${max(0, v)})`; c.beginPath(); c.ellipse((azar(i + 4) - 0.5) * 30, 3 + azar(i + 8) * 9, 1.4 + azar(i), 1.1, 0, 0, TAU); c.fill(); }
  if (fuerza > 0.05) fuego(c, 0, 8, 46 * fuerza);
  parte('adelante', adelante);
  if (fuerza > 0.05) luz(c, 0, 8, 40 * temblor(2), '255,150,60', 0.4 * fuerza);
  if (fuerza < 0.5) humo(c, 0, -4, 1 - fuerza * 2);
}
/** Un hilo de humo que sube y se deshace. */
export function humo(c, x, y, alfa = 1, rgb = '150,156,176') {
  const t = ahora();
  for (let i = 0; i < 7; i++) { const v = (t * 0.17 + i / 7) % 1; const r = 3 + v * 12; const [px, py] = [x + sin(v * 5 + t * 0.6) * 9 * v, y - v * 64]; const g = c.createRadialGradient(px, py, 0, px, py, r); const a = alfa * sin(v * Math.PI) * 0.3; g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2); }
}

const PINO = ['#6fa06c', '#37694a', '#1d4234', '#0a1a14'];
/** Un pino: cinco pisos de ramas con las puntas caídas, luz de un lado y sombra del otro. */
const pino = (v) => (c) => {
  pol(c, C.marron, [[-3.5, 8], [-2.4, -10], [2.4, -10], [3.5, 8]]);
  c.strokeStyle = '#28170a'; c.lineWidth = 1.4; for (const l of [-1, 1]) { c.beginPath(); c.moveTo(l * 3, 6); c.lineTo(l * 7, 9); c.stroke(); }
  for (let f = 0; f < 5; f++) {
    const y = 1 - f * 10.5; const w = (19 - f * 3.4) * (0.94 + azar(v * 7 + f) * 0.14); const n = 7 - (f > 2 ? 2 : 0);
    const forma = () => { c.beginPath(); c.moveTo(0, y - 20); c.quadraticCurveTo(-w * 0.35, y - 8, -w, y + 1); for (let i = 1; i <= n; i++) { const x = -w + (2 * w * i) / n; c.lineTo(x - w / n, y - 3 + azar(v + i + f * 5) * 2); c.lineTo(x, y + (i === n ? 1 : 3.5 + azar(v * 3 + i + f) * 2)); } c.quadraticCurveTo(w * 0.35, y - 8, 0, y - 20); c.closePath(); };
    forma(); c.fillStyle = PINO[1]; c.fill(); c.save(); c.clip();
    c.fillStyle = PINO[2]; c.beginPath(); c.moveTo(1, y - 20); c.lineTo(w * 0.12, y - 6); c.lineTo(-w * 0.1, y + 8); c.lineTo(w * 1.2, y + 8); c.lineTo(w, y - 20); c.fill();
    c.strokeStyle = PINO[0]; c.lineWidth = 1.5; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = -w * (0.86 - i * 0.2); c.beginPath(); c.moveTo(x, y + 0.5); c.lineTo(x + w * 0.2, y - 5 - i * 1.4); c.stroke(); }
    c.fillStyle = 'rgba(6,16,14,.45)'; if (f < 4) { c.beginPath(); c.ellipse(0, y - 13, w * 0.6, 4.5, 0, 0, TAU); c.fill(); }
    c.restore(); forma(); c.strokeStyle = PINO[3]; c.lineWidth = 1.7; c.lineJoin = 'round'; c.stroke();
  }
};
/** Pone algo en (x, y) mecido por el viento: el pie queda quieto y la punta se mueve. */
export function mecido(c, x, y, tam, cuanto, pintar) {
  const t = ahora();
  c.save(); c.translate(x, y); c.scale(tam, tam); c.transform(1, 0, (sin(t * 1.1 + x * 0.05) + sin(t * 2.3 + x * 0.11) * 0.4) * cuanto, 1, 0, 0); pintar(c); c.restore();
}
export function arbol(c, x, y, tam = 1) {
  const v = abs(floor(x * 7 + y * 3)) % 3;
  c.save(); c.translate(x, y); c.scale(tam, tam); piso(c, 17, 6, 9); c.restore();
  mecido(c, x, y, tam * (0.92 + v * 0.07), 0.03, (k) => guardado(k, `pino-${v}`, 50, 80, 25, 66, pino(v)));
}
/** Una mata de pasto. `tono`: [claro, oscuro]. */
export function mata(c, x, y, tam = 1, [claro, oscuro] = ['#5f8a5c', '#2c4c3a']) {
  mecido(c, x, y, tam, 0.12, (k) => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 2.1; const h = 8 + azar(x + i) * 7; k.strokeStyle = i % 2 ? claro : oscuro; k.lineWidth = 1.5; k.lineCap = 'round'; k.beginPath(); k.moveTo(a * 0.5, 0); k.quadraticCurveTo(a * 0.8, -h * 0.6, a * 1.5, -h); k.stroke(); } });
}
const pena = (v) => (c) => {
  piso(c, 21, 7, 6);
  pol(c, C.plomo, [[8, 7], [10, -3], [16, -6], [21, 0], [21, 7]]);
  const p = [[-17, 6], [-15, -7], [-7, -18 - v * 3], [3, -15], [10, -7], [13, 6]];
  pol(c, C.gris, p, { luz: 0.08 });
  c.save(); c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.clip();
  c.fillStyle = '#c6d0d3'; c.beginPath(); c.moveTo(-15, -7); c.lineTo(-7, -18 - v * 3); c.lineTo(3, -15); c.lineTo(-4, -8); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(32,38,42,.65)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-4, -8); c.lineTo(-2, 0); c.lineTo(-7, 6); c.moveTo(-4, -8); c.lineTo(3, -15); c.moveTo(-2, 0); c.lineTo(6, 2); c.stroke();
  c.fillStyle = '#5f8046'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(-14 + i * 5, 6 - azar(i + v) * 3, 4, 2.6, 0, 0, TAU); c.fill(); }
  c.restore();
};
export function roca(c, x, y, tam = 1) {
  const v = abs(floor(x + y)) % 2;
  c.save(); c.translate(x, y); c.scale(tam * (v ? -1 : 1), tam); guardado(c, `pena-${v}`, 52, 40, 24, 28, pena(v)); c.restore();
  mata(c, x - 13 * tam, y + 8 * tam, tam * 0.6);
}
const veta = (c) => {
  piso(c, 18, 6, 7);
  for (const [x, w, h, l] of [[-10, 7, 17, -5], [11, 7, 15, 5], [-4, 8, 24, -3], [5, 9, 31, 2]]) {
    const cara = (p, color) => { c.beginPath(); p.forEach(([a, b]) => c.lineTo(x + a, 7 + b)); c.closePath(); c.fillStyle = color; c.fill(); };
    const punta = [l, -h];
    cara([[-w / 2, 0], [-w / 2 + l * 0.7, -h * 0.72], punta, [l * 0.7 - w * 0.08, -h * 0.6], [-w * 0.1, 0]], '#c9fff6'); cara([[-w * 0.1, 0], [l * 0.7 - w * 0.08, -h * 0.6], punta, [l * 0.7 + w * 0.22, -h * 0.62], [w * 0.2, 0]], '#4fd6cb'); cara([[w * 0.2, 0], [l * 0.7 + w * 0.22, -h * 0.62], punta, [w / 2 + l * 0.7, -h * 0.72], [w / 2, 0]], '#1f8f92');
    c.strokeStyle = '#083a3c'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.beginPath(); for (const [a, b] of [[-w / 2, 0], [-w / 2 + l * 0.7, -h * 0.72], punta, [w / 2 + l * 0.7, -h * 0.72], [w / 2, 0]]) c.lineTo(x + a, 7 + b); c.closePath(); c.stroke();
  }
};
export function cristal(c, x, y, tam = 1) {
  const t = ahora();
  c.save(); c.translate(x, y); c.scale(tam, tam);
  luz(c, 0, 0, 44, '90,220,225', 0.42 + sin(t * 1.7 + x) * 0.1);
  guardado(c, 'veta', 48, 52, 24, 38, veta);
  const v = (t * 0.45 + azar(x)) % 1; // un destello que salta de una punta a otra
  if (v < 0.3) { const [a, b] = [[7, -22], [-7, -15], [15, -6]][floor(t * 0.45 + azar(x)) % 3]; const r = sin((v / 0.3) * Math.PI) * 7; c.strokeStyle = '#fff'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(a - r, b); c.lineTo(a + r, b); c.moveTo(a, b - r); c.lineTo(a, b + r); c.stroke(); }
  c.restore();
}
