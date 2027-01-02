// Los ojos que miran desde lo negro, encima de los videos de la historia. Van por código y no en el video para que
// cada par se abra, parpadee y se cierre a su ritmo, siempre de frente a quien mira. Medidas sobre un cuadro de 1672 x 941.
import { azar } from './escena-piezas.js';

export const ANCHO = 1672, ALTO = 941;
export const AMBAR = '255,186,74', ROJO = '255,62,62';
// [x, y, tamaño, color, segundo en que se abre]. Los grandes están más cerca.
const PARES = [
  [168, 447, 22, AMBAR, 0.6], [1431, 467, 25, AMBAR, 1.5], [397, 477, 15, ROJO, 2.1], [1066, 486, 14, ROJO, 2.7], [1596, 557, 15, ROJO, 3.1],
  [629, 479, 16, ROJO, 3.6], [62, 552, 13, ROJO, 4], [1262, 520, 12, AMBAR, 4.3], [292, 452, 9, AMBAR, 4.6], [1130, 497, 9, ROJO, 4.8], [500, 500, 9, AMBAR, 5], [1530, 440, 10, ROJO, 5.2],
];
const tramo = (v, a, b) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Cuánto está abierto el par `i`: se abre despacio y después parpadea cada 3 a 7 segundos, a veces dos veces seguidas. */
function abierto(i, t, desde) {
  const vuelta = 3 + azar(i + 3) * 4, enVuelta = (t + azar(i) * vuelta) % vuelta;
  const cierre = (a) => 1 - Math.max(0, 1 - Math.abs(enVuelta - a) / 0.11);
  return tramo(t, desde, desde + 0.9) * cierre(0.2) * (azar(i + 9) > 0.6 ? cierre(0.52) : 1);
}

/** Un ojo. `rasga`: 1 es el de siempre; menos, una rendija; más, bien abierto. */
function ojo(c, lado, r, abre, rasga) {
  c.beginPath(); // la punta de afuera, arriba; la de adentro, abajo: ceño fruncido
  c.moveTo(lado * r * 1.55, -r * 0.42);
  c.quadraticCurveTo(lado * r * 0.95, -r * 0.1 * rasga, lado * r * 0.42, r * 0.34);
  c.quadraticCurveTo(lado * r * 0.75, r * (0.34 + 0.42 * abre * rasga), lado * r * 1.2, r * (0.02 + 0.4 * abre * rasga));
  c.quadraticCurveTo(lado * r * 1.55, r * (-0.2 + 0.2 * abre * rasga), lado * r * 1.55, -r * 0.42);
  c.fill();
}

// Las formas de la tiniebla: dónde cae cada bollo, de -1 a 1, y qué tan grande es. `n`: de 0 a 1, en qué parte de la nube va.
const FORMAS = [
  (n, j) => { const a = azar(j) * 6.283, d = Math.sqrt(azar(j + 60)); return [Math.cos(a) * d * 0.66, Math.sin(a) * d * 0.46, 1]; }, // redonda
  (n, j) => [n * 1.7 - 0.85, 0.25 + (azar(j + 7) - 0.5) * 0.3 - Math.sin(n * 9) * 0.1, 0.55 + 0.35 * Math.sin(n * 3.14)], // un banco largo y bajo
  (n, j) => [(azar(j + 13) - 0.5) * (0.35 + 0.75 * n) + Math.sin(n * 5) * 0.16, n * 1.5 - 0.8, 0.5 + 0.55 * n], // una columna que se levanta y se tuerce
  (n, j) => { const a = -2.9 + n * 3.1; return [Math.cos(a) * 0.68 + (azar(j + 21) - 0.5) * 0.12, 0.45 + Math.sin(a) * 0.95, 1 - 0.72 * n]; }, // un gancho, que se afina en la punta
  (n, j) => [(j % 3 - 1) * 0.58 + (azar(j + 31) - 0.5) * 0.3, [0.25, -0.28, 0.1][j % 3] + (azar(j + 41) - 0.5) * 0.28, 0.72], // tres jirones sueltos
  (n, j) => (j % 4 ? [(azar(j + 51) - 0.5) * 1.1, 0.4 + (azar(j + 61) - 0.5) * 0.3, 0.9] : [[-0.5, 0.05, 0.48][(j >> 2) % 3] + (azar(j) - 0.5) * 0.08, 0.3 - azar(j + 3) * 1.05, 0.42]), // con puntas que suben, como dedos
];
const nubes = []; // cada forma se dibuja una sola vez: bollos oscuros con el lomo apenas violeta, para que se lea contra lo negro
function nubeNegra(forma) {
  if (nubes[forma]) return nubes[forma];
  const nube = nubes[forma] = Object.assign(document.createElement('canvas'), { width: 340, height: 300 });
  const c = nube.getContext('2d');
  const bollo = (x, y, r, rgb, alfa) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${alfa})`); g.addColorStop(0.55, `rgba(${rgb},${alfa * 0.6})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let j = 0; j < 36; j++) {
    const [px, py, gordo] = FORMAS[forma](j / 35, j), r = (28 + azar(j + 120) * 22) * gordo, x = 170 + px * 120, y = 150 + py * 100;
    bollo(x, y - r * 0.25, r, '74,64,104', 0.2); bollo(x, y, r, '5,4,12', 0.62);
  }
  return nube;
}
function unaNube(c, forma, x, y, ancho, alto, gira, alfa) {
  c.save(); c.globalAlpha = alfa; c.translate(x, y); c.rotate(gira); c.drawImage(nubeNegra(forma), -ancho / 2, -alto / 2, ancho, alto); c.restore();
}
/** La tiniebla que trae cada par: llega un poco antes de que se abra y se revuelve despacio. No parpadea con los ojos. Atrás de ellos va siempre algo macizo; lo demás cambia de un par a otro. */
function tiniebla(c, x, y, r, t, i, alfa) {
  const capas = 2 + (i % 3 ? 1 : 0);
  for (let k = 0; k < capas; k++) {
    const forma = k ? 1 + Math.floor(azar(i * 5 + k) * 5) : [0, 5, 0, 2][i % 4];
    const ancho = r * (11 + azar(i * 3 + k) * 11) * (1 + Math.sin(t * 0.35 + i + k * 2) * 0.07), alto = ancho * (0.5 + azar(i * 7 + k) * 0.5);
    const lado = k ? Math.sin(t * (0.2 + k * 0.07) + i * 1.7 + k * 2.1) * r * 3.4 + (azar(i + k * 9) - 0.5) * r * 6 : 0;
    unaNube(c, forma, x + lado, y + (k ? (azar(i * 2 + k) - 0.6) * r * 3 : -r * 0.3) + Math.cos(t * 0.27 + i + k) * r * 0.6, (i + k) % 2 ? -ancho : ancho, alto, Math.sin(t * 0.16 + i * 2 + k) * 0.2, alfa * [0.95, 0.8, 0.65][k]);
  }
}
/** Nubes sin nadie adentro: nacen cerca de un par, cruzan despacio y se deshacen. Así no hay unos ojos en cada mancha. */
function vacias(c, t, pares, lejos) {
  pares.forEach(([x, y, r, , desde], i) => {
    for (let k = 0; k < 2; k++) {
      const n = i * 2 + k, dura = 9 + azar(n + 5) * 9, vuelta = (t - desde + 2.5) / dura + azar(n + 15) * 0.35;
      if (t < desde - 2 || (k && i % 2)) continue;
      const v = vuelta - Math.floor(vuelta), otra = n * 13 + Math.floor(vuelta) * 7, va = azar(otra) > 0.5 ? 1 : -1; // cada vez que nace es otra
      const ancho = r * (9 + azar(otra + 1) * 15), alto = ancho * (0.35 + azar(otra + 2) * 0.55);
      const px = x + va * ((azar(otra + 3) - 0.5) * 16 + (v - 0.5) * 13) * r, py = y + (azar(otra + 4) - 0.45) * r * 5 - v * r * 1.6;
      unaNube(c, Math.floor(azar(otra + 6) * 6), px, py, va * ancho * (0.8 + 0.4 * v), alto, Math.sin(t * 0.2 + n) * 0.22, 0.75 * Math.sin(v * Math.PI) * lejos[i]);
    }
  });
}

/** Pinta los ojos en un lienzo ya medido como el cuadro. `farol`: { x, y, alcance } cierra a los que toca la luz. `pares`: los de cada escena. */
export function ojosEnLoNegro(c, t, farol, pares = PARES) {
  const lejos = pares.map(([x, y]) => (farol ? tramo(Math.hypot(x - farol.x, (y - farol.y) * 1.4), farol.alcance * 0.85, farol.alcance * 1.1) : 1));
  vacias(c, t, pares, lejos);
  pares.forEach(([x, y, r, , desde], i) => { const hay = tramo(t, desde - 1.2, desde + 0.8) * lejos[i]; if (hay > 0.02) tiniebla(c, x, y, r, t, i, hay); });
  pares.forEach(([x, y, r, rgb, desde], i) => {
    const abre = abierto(i, t, desde) * lejos[i];
    if (abre < 0.03) return;
    c.save();
    c.translate(x + Math.sin(t * 0.5 + i * 2) * r * 0.12, y + Math.sin(t * 0.8 + i) * r * 0.1); // respiran
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 3.2);
    g.addColorStop(0, `rgba(${rgb},${0.3 * abre})`); g.addColorStop(0.45, `rgba(${rgb},${0.09 * abre})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(-r * 3.2, -r * 3.2, r * 6.4, r * 6.4);
    c.fillStyle = `rgba(${rgb},${Math.min(1, abre * 1.6)})`;
    c.rotate((azar(i + 70) - 0.5) * 0.34); // la cabeza, apenas ladeada
    const rasga = [1, 0.55, 1.35, 0.8][Math.floor(azar(i + 80) * 4)], junto = 0.9 + azar(i + 90) * 0.35;
    c.scale(junto, 1);
    ojo(c, -1, r, abre, rasga); ojo(c, 1, r * (0.86 + azar(i + 100) * 0.28), abre, rasga);
    c.restore();
  });
}
