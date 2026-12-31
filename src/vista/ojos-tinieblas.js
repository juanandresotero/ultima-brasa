// Los ojos que miran desde lo negro, encima de los videos de la historia. Van por código y no en el video para que
// cada par se abra, parpadee y se cierre a su ritmo, siempre de frente a quien mira. Medidas sobre un cuadro de 1672 x 941.
import { azar } from './escena-piezas.js';

export const ANCHO = 1672, ALTO = 941;
const AMBAR = '255,186,74', ROJO = '255,62,62';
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

/** Pinta los ojos en un lienzo ya medido en 1672 x 941. `farol`: { x, y, alcance } cierra a los que toca la luz. */
export function ojosEnLoNegro(c, t, farol) {
  PARES.forEach(([x, y, r, rgb, desde], i) => {
    const lejos = farol ? tramo(Math.hypot(x - farol.x, (y - farol.y) * 1.4), farol.alcance * 0.85, farol.alcance * 1.1) : 1;
    const abre = abierto(i, t, desde) * lejos;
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
