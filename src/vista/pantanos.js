// Los pantanos vistos desde arriba: charcos de oscuridad espesa, con manos que salen a buscar de dónde agarrarse. Solo se dibujan los que no secó la luz.
// Van por encima de la tiniebla, con un borde que brilla apenas: si no, negro sobre negro, el héroe se metería en ellos sin haberlos visto.
import { distancia } from '../reglas/estado.js';
import { seco } from '../reglas/pantanos.js';
import { medio, T } from './base.js';

const [BORDE, FONDO, LOMO, BRILLO, PIEL, CONTORNO] = [0x6a3bb0, 0x030106, 0x1a0c2c, 0x9a6ee0, 0x8f7cb6, 0x05020a];
const [SE_VEN, SE_PIERDEN] = [6, 10]; // a cuántas casillas del héroe se ven enteros y a cuántas dejan de verse
const [APENAS, DE_CERCA] = [0.36, 0.8]; // cuánto se notan en la niebla, y cuando el héroe está por pisarlos

/** De lejos se adivinan; se marcan recién a un par de pasos de la orilla. `d`: casillas del héroe al centro. */
function cuantoSeNota(m, d) {
  const entre = (v) => Math.max(0, Math.min(1, v));
  return entre((SE_PIERDEN + m.r - d) / (SE_PIERDEN - SE_VEN)) * (APENAS + (DE_CERCA - APENAS) * entre((3.5 + m.r - d) / 2.5));
}

/** `bajo`: el piso, que se ve donde llega la luz del héroe. `frente`: lo que va por encima de la tiniebla. */
export function dibujarPantanos(bajo, frente, estado, { ver, reloj }) {
  const h = estado.heroe;
  if (!h || h.cautivo) return; // en lo oscuro solo anda él
  const vivos = (estado.pantanos ?? []).filter((m) => distancia(m, h) < SE_PIERDEN + m.r && ver(Math.round(m.x), Math.round(m.y)) && !seco(estado, m))
    .map((m) => ({ m, alfa: cuantoSeNota(m, distancia(m, h)), orilla: orilla(m, reloj) }));
  // El charco va en el piso, debajo del héroe; por encima de lo oscuro, solo su orilla y sus manos. Primero todos los charcos: así los pegados se funden en uno.
  for (const { m, orilla: o } of vivos) fondo(bajo, m, o);
  for (const { m, alfa, orilla: o } of vivos) borde(frente, m, o, reloj, alfa);
  for (const { m, alfa } of vivos) for (let k = Math.max(2, Math.round(m.r * 2.4)); k > 0; k--) mano(frente, m, k, reloj, alfa * 0.9);
  if (h.pantano) for (const t of [0, 0.5]) { // lo que se mueve alrededor del héroe hundido
    const onda = (reloj * 0.7 + t) % 1;
    frente.lineStyle(2, BRILLO, 0.6 * (1 - onda)).strokeEllipse(medio(h.x), medio(h.y) + 8, 14 + onda * 30, 7 + onda * 15);
  }
}

/** El contorno de la mancha: nunca un círculo limpio, y se mueve apenas, como algo espeso. */
function orilla(m, reloj) {
  const [x, y, r, s] = [medio(m.x), medio(m.y), m.r * T, m.x * 7.3 + m.y * 3.1];
  return Array.from({ length: 40 }, (_, k) => {
    const a = (k / 40) * Math.PI * 2;
    const largo = r * (0.9 + 0.1 * Math.sin(3 * a + s) + 0.06 * Math.sin(5 * a + s * 1.7 + reloj * 0.5) + 0.025 * Math.sin(7 * a - reloj * 0.8 + s));
    return { x: x + Math.cos(a) * largo, y: y + Math.sin(a) * largo };
  });
}

function fondo(g, m, puntos) {
  const [x, y, r] = [medio(m.x), medio(m.y), m.r * T];
  g.fillStyle(FONDO, 0.97).fillPoints(puntos, true);
  g.fillStyle(LOMO, 0.9).fillEllipse(x - r * 0.1, y - r * 0.08, r * 1.2, r * 0.9);
}

function borde(g, m, puntos, reloj, alfa) {
  const [x, y, r, s] = [medio(m.x), medio(m.y), m.r * T, m.x * 7.3 + m.y * 3.1];
  g.fillStyle(FONDO, 0.35 * alfa).fillPoints(puntos, true); // más negro que lo negro, sin tapar al héroe
  g.lineStyle(9, BORDE, 0.14 * alfa).strokePoints(puntos, true);
  g.lineStyle(3, BORDE, 0.6 * alfa).strokePoints(puntos, true);
  g.fillStyle(BRILLO, 0.26 * alfa).fillEllipse(x - r * 0.28, y - r * 0.4, r * 0.62, r * 0.1);
  for (let k = 0; k < 3; k++) { // burbujas que suben y revientan
    const t = (reloj * 0.3 + k * 0.37 + s) % 1;
    const a = s * (k + 1.7);
    g.lineStyle(1.5, BRILLO, 0.6 * (1 - t) * alfa).strokeCircle(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.45, 1.5 + t * 5);
  }
}

/** Un brazo que sale del charco, se estira, abre los dedos y se vuelve a hundir. */
function mano(g, m, k, reloj, alfa) {
  const s = m.x * 5.1 + m.y * 2.3 + k * 2.4;
  const sale = 0.5 + 0.5 * Math.sin(reloj * 0.7 + s); // de 0 (hundida) a 1 (afuera del todo)
  if (sale < 0.08) return;
  const [bx, by] = [medio(m.x) + Math.cos(s * 1.9) * m.r * T * 0.6, medio(m.y) + Math.sin(s * 1.3) * m.r * T * 0.55];
  const [largo, vaiven] = [9 + sale * 26, Math.sin(reloj * 1.6 + s) * 6 * sale];
  const [mx, my] = [bx + vaiven, by - largo];
  const abre = 0.35 + 0.3 * Math.sin(reloj * 2.3 + s); // los dedos se abren y se cierran, como agarrando
  for (const [grosor, color] of [[9, CONTORNO], [5.4, PIEL]]) {
    g.lineStyle(grosor, color, alfa).lineBetween(bx, by, mx, my);
    g.fillStyle(color, alfa).fillCircle(mx, my, grosor * 0.62);
    for (let d = -1.5; d <= 1.5; d++) {
      const a = -Math.PI / 2 + d * abre + vaiven * 0.04;
      g.lineStyle(grosor * 0.42, color, alfa).lineBetween(mx, my, mx + Math.cos(a) * (7.5 + sale * 4.5), my + Math.sin(a) * (7.5 + sale * 4.5));
    }
  }
  g.fillStyle(FONDO, 0.9 * alfa).fillEllipse(bx, by + 1, 16, 7); // de donde sale, el charco se abre
}
