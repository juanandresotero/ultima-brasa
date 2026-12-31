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

function ojo(c, lado, r, abre) {
  c.beginPath(); // la punta de afuera, arriba; la de adentro, abajo: ceño fruncido
  c.moveTo(lado * r * 1.55, -r * 0.42);
  c.quadraticCurveTo(lado * r * 0.95, -r * 0.1, lado * r * 0.42, r * 0.34);
  c.quadraticCurveTo(lado * r * 0.75, r * (0.34 + 0.42 * abre), lado * r * 1.2, r * (0.02 + 0.4 * abre));
  c.quadraticCurveTo(lado * r * 1.55, r * (-0.2 + 0.2 * abre), lado * r * 1.55, -r * 0.42);
  c.fill();
}

let nube; // una nube negra, dibujada una sola vez: bollos oscuros con el lomo apenas violeta, para que se lea contra lo negro
function nubeNegra() {
  if (nube) return nube;
  nube = document.createElement('canvas'); nube.width = 320; nube.height = 200;
  const c = nube.getContext('2d');
  const bollo = (x, y, r, rgb, alfa) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${alfa})`); g.addColorStop(0.55, `rgba(${rgb},${alfa * 0.6})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 34; i++) {
    const a = azar(i) * 6.283, d = Math.sqrt(azar(i + 60)), x = 160 + Math.cos(a) * d * 104, y = 104 + Math.sin(a) * d * 48, r = 26 + azar(i + 120) * 24;
    bollo(x, y - 9, r, '74,64,104', 0.2); bollo(x, y, r, '5,4,12', 0.62);
  }
  return nube;
}
/** La tiniebla que trae cada par: llega un poco antes de que se abra y se revuelve despacio. No parpadea con los ojos. */
function tiniebla(c, x, y, r, t, i, alfa) {
  for (let k = 0; k < 3; k++) {
    const ancho = r * (15 + k * 3.5) * (1 + Math.sin(t * 0.35 + i + k * 2) * 0.07), alto = ancho * 0.56;
    c.save(); c.globalAlpha = alfa * [0.95, 0.8, 0.6][k];
    c.translate(x + Math.sin(t * (0.22 + k * 0.07) + i * 1.7 + k * 2.1) * r * 2.6, y + r * (k - 0.8) * 1.1 + Math.cos(t * 0.27 + i + k) * r * 0.6);
    c.rotate(Math.sin(t * 0.16 + i * 2 + k) * 0.16); c.scale((i + k) % 2 ? -1 : 1, 1);
    c.drawImage(nubeNegra(), -ancho / 2, -alto / 2, ancho, alto); c.restore();
  }
}

/** Pinta los ojos en un lienzo ya medido como el cuadro. `farol`: { x, y, alcance } cierra a los que toca la luz. `pares`: los de cada escena. */
export function ojosEnLoNegro(c, t, farol, pares = PARES) {
  const lejos = pares.map(([x, y]) => (farol ? tramo(Math.hypot(x - farol.x, (y - farol.y) * 1.4), farol.alcance * 0.85, farol.alcance * 1.1) : 1));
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
    ojo(c, -1, r, abre); ojo(c, 1, r, abre);
    c.restore();
  });
}
