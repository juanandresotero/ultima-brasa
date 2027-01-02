// Un símbolo de luz por cada cosa que hay que encontrar. Es el mismo en el mapa, el mapita, el cartel de la misión y
// con sus ojos, para reconocerlo de un vistazo. Se dibujan en una grilla de 32, con (0, 0) en el centro.
import { alAlcance } from '../reglas/camino.js';
import { faltanChispas, leFalta } from '../reglas/cueva.js';
import { iluminada } from '../reglas/luz.js';
import { alasPorBuscar, apagada, objetivo } from '../reglas/misiones.js';
import { COLOR, medio } from './base.js';

const OSCURO = 0x140c0a;
const ovalo = (x, y, rx, ry, lados = 14) => Array.from({ length: lados }, (_, i) => [x + Math.cos((i / lados) * Math.PI * 2) * rx, y + Math.sin((i / lados) * Math.PI * 2) * ry]);
const espejo = (...puntos) => [...puntos, ...puntos.toReversed().filter(([x]) => x).map(([x, y]) => [-x, y])];

// `luz`: siluetas llenas del color. `hueco`: lo que va oscuro encima.
const SIMBOLOS = {
  hoguera: { color: 0xff9d3c, luz: [[[1, -17], [6, -9], [10, -2], [10, 4], [6, 9], [-6, 9], [-10, 4], [-9, -4], [-5, -8], [-4, -3], [-1, -8]], [[-12, 10], [12, 14], [12, 17], [-12, 13]], [[12, 10], [-12, 14], [-12, 17], [12, 13]]], hueco: [[[1, -4], [5, 3], [3, 8], [-3, 8], [-5, 3]]] },
  heroe: { color: 0xffe2a1, luz: [ovalo(0, -11, 6.5, 6.5), espejo([0, -3], [8, -2], [12, 3], [11, 17], [0, 17])], hueco: [[[-13, 1], [13, 9], [13, 12], [-13, 4]], [[13, 1], [-13, 9], [-13, 12], [13, 4]]] },
  mascota: { color: 0xff8a3c, luz: [espejo([0, -7], [5, -8], [13, -17], [14, 0], [8, 7], [0, 15])], hueco: [[[-9, -1], [-3, 2], [-8, 3]], [[9, -1], [3, 2], [8, 3]], [[-2.5, 10], [2.5, 10], [0, 14]]] },
  piedra: { color: 0xff6b57, luz: [[[-10, 15], [-12, -2], [-4, -17], [5, -10], [11, 0], [10, 15]]], hueco: [[[-3, -13], [1, -4], [-3, 3], [3, 15], [0, 15], [-7, 3], [-3, -4]], [[1, -4], [8, 1], [0, 0]]] },
  dragon: { color: 0xb48cff, luz: [espejo([0, -8], [6, -7], [14, -17], [14, -3], [9, 4], [5, 15], [0, 16])], hueco: [[[-9, -2], [-2, 3], [-7, 4]], [[9, -2], [2, 3], [7, 4]], ovalo(-2.2, 11, 1.2, 1.6, 6), ovalo(2.2, 11, 1.2, 1.6, 6)] },
  chispas: { color: 0xffe2a1, luz: [espejo([0, -17], [4, -4], [14, 0], [4, 4], [0, 17])], hueco: [] },
  portal: { color: 0xd3a8ff, luz: [espejo([0, -17], [6, -15.5], [10.5, -11], [12, -5], [12, 11], [16, 11], [16, 17], [0, 17])], hueco: [espejo([0, -11.5], [4, -10], [6.5, -6], [6.5, 11], [0, 11]), [[-12, 11], [12, 11], [12, 12.3], [-12, 12.3]]] },
  lagrima: { color: 0xffe27a, luz: [espejo([0, -17], [6, -5], [10, 4], [8, 11], [4, 15], [0, 16])], hueco: [[[-6, 4], [-4, 4], [-2, 10], [-4, 11]]] },
  capullo: { color: 0xe6e0ee, luz: [ovalo(0, 2, 9, 14), [[-1, -19], [1, -19], [1, -10], [-1, -10]]], hueco: [[[-8, -5], [8, -1], [8, 1], [-8, -3]], [[-8, 8], [8, 12], [7, 14], [-8, 10]], ovalo(0, 3.5, 3.4, 3.4, 10)] },
  espejo: { color: 0xffe27a, luz: [ovalo(0, -4, 11, 13), [[-2, 8], [2, 8], [2, 13], [9, 17], [-9, 17], [-2, 13]]], hueco: [[[-5, -8], [3, -15], [5, -13], [-6, -4]], [[-5, 1], [7, -9], [7, -7], [-4, 3]]] },
  llave: { color: 0xffd27a, luz: [ovalo(0, -9, 8, 8), [[-2.4, -3], [2.4, -3], [2.4, 17], [-2.4, 17]], [[2, 7], [9, 7], [9, 11], [2, 11]], [[2, 13], [7, 13], [7, 17], [2, 17]]], hueco: [ovalo(0, -9, 3.6, 3.6, 10)] },
  coloso: { color: 0xc4b49a, luz: [espejo([0, -15], [8, -15], [10, -6], [16, -4], [15, 8], [9, 9], [9, 17], [2, 17], [2, 9], [0, 9])], hueco: [[[-7, -9], [-2, -8], [-2, -5], [-7, -6]], [[7, -9], [2, -8], [2, -5], [7, -6]]] },
  // El portón de la cárcel: dos hojas con sus herrajes y, arriba, el arco con la llama que lo abre.
  porton: { color: 0xffb04a, luz: [[[-12, -6], [-1, -6], [-1, 17], [-12, 17]], [[1, -6], [12, -6], [12, 17], [1, 17]], espejo([0, -17], [7, -15.5], [12, -11], [12, -8], [0, -8])], hueco: [[[-12, 0], [12, 0], [12, 2], [-12, 2]], [[-12, 9], [12, 9], [12, 11], [-12, 11]], espejo([0, -15.6], [2.3, -12.6], [1.7, -10.2], [0, -9.4])] },
  // El pozo de esencia, visto de arriba: el brocal y lo negro adentro.
  pozo: { color: 0xb48cff, luz: [ovalo(0, 0, 16, 11)], hueco: [ovalo(0, 1, 10, 6)] },
  celda: { color: 0xff6a4a, luz: [espejo([0, -17], [7, -15], [12, -9], [12, 17], [0, 17])], hueco: [[[-9, -8], [-6, -11], [-6, 14], [-9, 14]], [[-3.5, -13], [-1, -14], [-1, 14], [-3.5, 14]], [[1, -14], [3.5, -13], [3.5, 14], [1, 14]], [[6, -11], [9, -8], [9, 14], [6, 14]]] },
  noche: { color: 0xa9bff0, luz: [[...Array.from({ length: 19 }, (_, i) => { const a = -1 - (i / 18) * 4.28; return [Math.cos(a) * 15 - 1, Math.sin(a) * 15]; }), ...Array.from({ length: 13 }, (_, i) => { const a = 1.62 + (i / 12) * 3.04; return [Math.cos(a) * 12.6 + 7.7, Math.sin(a) * 12.6]; })], [[8, -8], [10, -3], [15, -1], [10, 1], [8, 6], [6, 1], [1, -1], [6, -3]]], hueco: [] },
  alas: { color: 0xffe27a, luz: [...[1, -1].map((l) => [[1.5, 10], [2, 0], [5, -8], [11, -14], [19, -17], [18, -9], [16, -3], [13, 2], [10, 6], [6, 10]].map(([x, y]) => [x * l, y])), [[0, 5], [3, 11], [0, 17], [-3, 11]]], hueco: [1, -1].flatMap((l) => [[[5, -1], [17.5, -9.5], [16.5, -6], [5, 2]], [[5, 4], [14.5, -1.5], [13, 1.5], [5, 6.5]]].map((p) => p.map(([x, y]) => [x * l, y]))) },
  ella: { color: 0xff5a45, luz: [espejo([0, -10], [8, -7], [17, 0], [8, 7], [0, 10])], hueco: [ovalo(0, 0, 3, 8.5)] },
};

SIMBOLOS.apagada = { ...SIMBOLOS.hoguera, color: 0xff5a45 }; // la que te apagaron

const POR_MISION = { 1: 'heroe', 2: 'mascota', 4: 'piedra', 6: 'dragon', 8: 'portal', 9: 'lagrima', 10: 'ella' };
/** Qué símbolo le toca a la misión de ahora. */
const POR_MISION2 = { 2: 'capullo', 4: 'espejo', 6: 'coloso', 8: 'celda' };
const LLAVE = (estado) => estado.episodio === 2 && estado.mision === 1 && leFalta(estado, estado.hogueras[0]) && 'llave';
const POR_CUEVA = { raices: 'capullo', foso: 'coloso' };
const delaMision = (estado) => (estado.huella ? (estado.chispas ? 'chispas' : POR_CUEVA[estado.cual] ?? 'dragon') : alasPorBuscar(estado) ? 'alas' : LLAVE(estado) || (estado.episodio === 3 ? (estado.viene ? 'noche' : 'pozo') : (estado.episodio === 2 ? POR_MISION2 : POR_MISION)[estado.mision] ?? (estado.episodio === 2 ? 'porton' : 'hoguera')));
export function simboloDe(estado) {
  const que = delaMision(estado), meta = que === 'hoguera' && objetivo(estado);
  return meta && apagada(meta) ? 'apagada' : que;
}
export const colorDe = (que) => SIMBOLOS[que].color;

/** Para la interfaz y la vista con sus ojos. */
export function simboloSVG(que) {
  const { color, luz, hueco } = SIMBOLOS[que];
  const formas = (lista) => lista.map((p) => `<path d="M${p.map((q) => q.map((n) => +n.toFixed(1)).join(' ')).join('L')}z"/>`).join('');
  return `<svg class="simbolo" viewBox="-20 -20 40 40" aria-hidden="true"><g fill="#${color.toString(16).padStart(6, '0')}">${formas(luz)}</g><g fill="#140c0a">${formas(hueco)}</g></svg>`;
}

/** En un lienzo común: `tam` es la mitad del alto. */
export function pintarSimbolo(c, que, x, y, tam) {
  const { color, luz, hueco } = SIMBOLOS[que];
  const s = tam / 17;
  for (const [formas, tinte] of [[luz, color], [hueco, OSCURO]]) {
    c.fillStyle = `#${tinte.toString(16).padStart(6, '0')}`;
    for (const p of formas) { c.beginPath(); for (const [px, py] of p) c.lineTo(x + px * s, y + py * s); c.fill(); }
  }
}

function dibujarSimbolo(g, que, x, y, s, alfa = 1) {
  const { color, luz, hueco } = SIMBOLOS[que];
  const puntos = (p) => p.map(([px, py]) => ({ x: x + px * s, y: y + py * s }));
  for (const [ancho, tinte, a] of [[11, color, 0.14], [6, OSCURO, 0.9]]) for (const p of luz) g.lineStyle(ancho * s, tinte, a * alfa).strokePoints(puntos(p), true, true);
  for (const p of luz) g.fillStyle(color, alfa).fillPoints(puntos(p), true);
  for (const p of hueco) g.fillStyle(OSCURO, alfa).fillPoints(puntos(p), true);
}

// Una columna de luz que sale del piso y se apaga hacia arriba.
function columna(g, x, y, color, alto, fuerza) {
  const PASOS = 9;
  for (const [ancho, alfa] of [[34, 0.1], [15, 0.2], [4, 0.55]]) for (let i = 0; i < PASOS; i++) g.fillStyle(color, alfa * fuerza * (1 - i / PASOS) ** 1.5).fillRect(x - ancho / 2, y - ((i + 1) * alto) / PASOS, ancho, alto / PASOS);
  g.fillStyle(color, 0.16 * fuerza).fillEllipse(x, y, 74, 28);
}

// La última hoguera, cerrada: cadenas de sombra alrededor y arriba la cara del dragón, o lo que toque, para que se entienda qué la abre.
function sello(g, x, y, s, reloj, que) {
  const color = colorDe(que);
  g.fillStyle(0x0b0618, 0.45).fillEllipse(x, y + 5, 78, 50);
  for (const [r, giro] of [[37, 0.5], [30, -0.7]]) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + reloj * giro;
    const en = (b) => [x + Math.cos(b) * r, y + 5 + Math.sin(b) * r * 0.62];
    g.lineStyle(6, OSCURO, 0.9).lineBetween(...en(a), ...en(a + 0.32)).lineStyle(3, color, 0.65 + Math.sin(reloj * 2 + i) * 0.25).lineBetween(...en(a), ...en(a + 0.32));
  }
  dibujarSimbolo(g, que, x, y - 48 * s, 1.15 * s, 0.95);
}

/**
 * Las hogueras apagadas y la meta de la misión, por encima de la oscuridad. La meta late y es más grande; si queda
 * fuera de pantalla, su medallón espera en el borde, del lado donde está.
 */
export function dibujarSimbolos(g, estado, { ver, vista: w, reloj }) {
  const meta = objetivo(estado);
  const z = w.width / innerWidth; // así se ven parecido con cualquier acercamiento
  const s = Math.max(1, z);
  for (const h of estado.hogueras ?? []) {
    if (h.encendida || h === meta || !ver(h.x, h.y) || !alAlcance(estado, h.x, h.y)) continue;
    const [x, y] = [medio(h.x), medio(h.y)];
    const trabada = faltanChispas(estado, h);
    if (!iluminada(estado, h.x, h.y)) columna(g, x, y + 8, COLOR.brasa, 120 * s, trabada ? 0.3 : 0.6);
    if (trabada) sello(g, x, y, s, reloj, estado.episodio === 2 ? (h.pide === 'llave' ? 'llave' : POR_MISION2[2 * estado.hogueras.indexOf(h)] ?? 'dragon') : 'dragon');
    else dibujarSimbolo(g, apagada(h) ? 'apagada' : 'hoguera', x, y - 44 * s, 1.15 * s, 0.85);
  }
  if (!meta || (meta.vida && (meta.dormida === false || meta.tipo === 'dueno') && ver(meta.x, meta.y))) return; // a un jefe despierto no hay que taparlo
  const que = simboloDe(estado);
  const color = colorDe(que);
  const [x, y] = [medio(meta.x), medio(meta.y)];
  const late = (reloj * 0.55) % 1;
  const flota = Math.sin(reloj * 2.2) * 4 * s;
  if (que === 'portal' && ver(meta.x, meta.y)) { // ya se ve y es enorme: un símbolo igual encima solo lo tapa
    g.lineStyle(3 * s, color, 0.9 * (1 - late)).strokeEllipse(x, y + 20, 110 + late * 120, (110 + late * 120) * 0.3);
    return;
  }
  if (x >= w.x && x <= w.right && y >= w.y + 90 * z && y <= w.bottom + 40 * z) {
    const alto = y - 78 * s + flota;
    columna(g, x, y + 8, color, 230 * s, 1);
    g.lineStyle(3 * s, color, 0.9 * (1 - late)).strokeEllipse(x, y + 8, 30 + late * 110, (30 + late * 110) * 0.4);
    dibujarSimbolo(g, que, x, alto, 1.7 * s);
    return;
  }
  // El borde útil deja libres los carteles de la interfaz.
  const [x0, x1, y0, y1] = [w.x + 250 * z, w.right - 60 * z, w.y + 160 * z, w.bottom - 115 * z];
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const f = Math.min((x1 - x0) / 2 / Math.abs(x - cx || 1e-6), (y1 - y0) / 2 / Math.abs(y - cy || 1e-6));
  const [px, py] = [cx + (x - cx) * f, cy + (y - cy) * f];
  g.lineStyle(3 * z, color, 0.8 * (1 - late)).strokeCircle(px, py, (31 + late * 22) * z);
  g.fillStyle(0x0a0d13, 0.88).fillCircle(px, py, 31 * z).lineStyle(3 * z, color).strokeCircle(px, py, 31 * z);
  dibujarSimbolo(g, que, px, py, 1.15 * z);
}
