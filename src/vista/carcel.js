// La cárcel del episodio 2, vista desde arriba: muros de bloques con celdas, antorchas y torreones, piso de losas, los portones de
// hierro, los espejos con su rayo, los capullos de los calabozos y la celda del medio, donde la Oscuridad Eterna estuvo encerrada.
import { ATRAPADOS, ENEMIGOS } from '../datos.js';
import { avanceEspejo, rayo } from '../reglas/espejos.js';
import { CASILLA as T, figura, fijo, medio } from './base.js';
import { CRIATURAS } from './criaturas.js';
import { dibujarOjos } from './oscuridad.js';

const CUEVAS_DE_PIEDRA = new Set(['raices', 'foso']);
/** ¿Es un lugar de la cárcel? El laberinto entero y sus dos cuevas. */
export const esCarcel = (estado) => estado.episodio === 2 || CUEVAS_DE_PIEDRA.has(estado.cual);
export const BRONCE = 0xe8b64a;

// ---------- Los muros ----------
const N = 2; // puntos por punto del mapa: así se ven nítidos de cerca
const ALTO = 34; // cuánto se levanta el muro
const HOJA = { ancho: T, alto: T + ALTO };
const TAPAS = 3; // dibujos distintos de la parte de arriba
const FRENTES = ['liso', 'liso', 'roto', 'celda', 'celdaHueso', 'celdaOjos', 'celdaPaja', 'antorcha', 'cadenas'];
const CADA_FRENTE = { liso: 0.46, roto: 0.14, celda: 0.1, celdaHueso: 0.06, celdaOjos: 0.06, celdaPaja: 0.06, antorcha: 0.05, cadenas: 0.07 };

const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
const raya = (c, color, ancho, ...p) => { c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = 'round'; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const disco = (c, color, x, y, r, ry = r) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, 7); c.fill(); };
const gris = (v) => `rgb(${Math.round(v * 0.96)},${Math.round(v * 0.98)},${Math.round(v * 1.1)})`;

/** Hiladas de bloques trabados. */
function ladrillos(c, x0, y0, w, h, claro, sal) {
  rect(c, gris(claro * 0.42), x0, y0, w, h);
  const fila = 8.5;
  for (let f = 0; f * fila < h; f++) for (let k = -1; k < 3; k++) {
    const x = x0 + k * 20 + (f % 2 ? 10 : 0);
    const [a, b] = [Math.max(x0, x + 0.6), Math.min(x0 + w, x + 19.4)];
    if (b <= a) continue;
    const y = y0 + f * fila + 0.6;
    const alto = Math.min(fila - 1.2, y0 + h - y);
    const v = claro * (0.84 + fijo((k + 3) % 2 + sal * 7, f, 501) * 0.3);
    rect(c, gris(v), a, y, b - a, alto);
    rect(c, gris(v * 1.25), a, y, b - a, 1.1);
    rect(c, gris(v * 0.7), a, y + alto - 1, b - a, 1);
  }
}

function celda(c, adentro) {
  const [x0, y0, w, h] = [5, T + 4, T - 10, ALTO - 5];
  rect(c, '#17161d', x0 - 2.5, y0 - 2.5, w + 5, h + 3); // el marco
  const g = c.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, '#020206'); g.addColorStop(1, '#0d0c14');
  c.fillStyle = g; c.fillRect(x0, y0, w, h);
  adentro?.(x0, y0, w, h);
  for (let k = 0; k <= 5; k++) { const x = x0 + (k / 5) * w; raya(c, '#0a0a0e', 3.2, [x, y0], [x, y0 + h]); raya(c, '#7d8490', 1.5, [x - 0.4, y0], [x - 0.4, y0 + h]); }
  for (const y of [y0 + 6, y0 + h - 8]) { raya(c, '#0a0a0e', 3.4, [x0, y], [x0 + w, y]); raya(c, '#8b929e', 1.6, [x0, y - 0.5], [x0 + w, y - 0.5]); }
  rect(c, '#0a0a0e', x0 + w * 0.6 - 3.5, y0 + 11, 7, 7); rect(c, '#b9894a', x0 + w * 0.6 - 2.5, y0 + 12, 5, 5); // la cerradura
}

const FRENTE = {
  liso() {},
  roto(c, sal) { let [x, y] = [10 + fijo(sal, 3) * 18, T]; const p = [[x, y]]; for (let k = 0; k < 4; k++) { x += (fijo(sal, k, 510) - 0.5) * 12; y += 7; p.push([x, y]); } raya(c, 'rgba(6,6,10,.8)', 1.8, ...p); disco(c, 'rgba(74,104,62,.55)', 9, T + ALTO - 2, 10, 4); },
  celda(c) { celda(c); },
  celdaHueso(c) { celda(c, (x, y, w, h) => { disco(c, '#b9b29b', x + 9, y + h - 6, 4.2, 3.8); disco(c, '#0a0a0e', x + 7.6, y + h - 6.4, 1.1); disco(c, '#0a0a0e', x + 10.6, y + h - 6.4, 1.1); raya(c, '#a49d86', 2, [x + 15, y + h - 3], [x + 25, y + h - 5]); }); },
  celdaOjos(c) { celda(c, (x, y, w) => { for (const l of [-1, 1]) { disco(c, 'rgba(255,90,60,.25)', x + w / 2 + l * 4.5, y + 14, 4.5); disco(c, '#ff7a4a', x + w / 2 + l * 4.5, y + 14, 1.9, 1.3); } }); },
  celdaPaja(c) { celda(c, (x, y, w, h) => { for (let k = 0; k < 12; k++) raya(c, k % 2 ? '#8a7440' : '#6a5830', 1.3, [x + 3 + k * 2, y + h - 1], [x + 1 + k * 2 + fijo(k, 1, 511) * 6, y + h - 5 - fijo(k, 2, 511) * 3]); }); },
  antorcha(c) {
    const g = c.createRadialGradient(20, T + 9, 0, 20, T + 9, 24);
    g.addColorStop(0, 'rgba(255,170,80,.75)'); g.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = g; c.fillRect(0, T - 14, T, ALTO + 14);
    raya(c, '#0a0a0e', 5, [20, T + 26], [20, T + 13]); raya(c, '#6b4a30', 2.8, [20, T + 26], [20, T + 13]); raya(c, '#7d8490', 2, [14, T + 19], [26, T + 19]);
    for (const [k, t] of [[1, '#d8551f'], [0.68, '#ff9d3c'], [0.36, '#ffe9b0']]) { c.fillStyle = t; c.beginPath(); c.moveTo(20 - 6 * k, T + 12); c.quadraticCurveTo(20 - 6 * k, T + 2, 20 + k, T + 12 - 18 * k); c.quadraticCurveTo(20 + 7 * k, T + 4, 20 + 6 * k, T + 12); c.fill(); }
  },
  cadenas(c) { for (const [x, l] of [[12, 17], [27, 22]]) { disco(c, '#0a0a0e', x, T + 5, 3.4); disco(c, '#8b929e', x, T + 5, 2); for (let k = 0; k < l; k += 4) { c.strokeStyle = '#0a0a0e'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(x, T + 8 + k, k % 8 ? 1.3 : 2.4, 2.6, 0, 0, 7); c.stroke(); c.strokeStyle = '#8b929e'; c.lineWidth = 1.1; c.stroke(); } c.strokeStyle = '#8b929e'; c.lineWidth = 2; c.beginPath(); c.arc(x, T + 11 + l, 3.6, 0, 7); c.stroke(); } },
};

/** La parte de arriba del muro. `mask`: de qué lados se cae al pasillo (1 arriba, 2 derecha, 4 abajo, 8 izquierda). */
function tapa(c, mask, v) {
  ladrillos(c, 0, 0, T, T, 0, 0);
  for (let f = 0; f < 2; f++) for (let k = -1; k < 2; k++) {
    const [x, y] = [k * 40 + (f % 2 ? 20 : 0), f * 20];
    const [a, b] = [Math.max(0, x + 0.7), Math.min(T, x + 39.3)];
    if (b <= a) continue;
    const g = 66 * (0.86 + fijo(v * 5 + (k + 1) % 2, f, 503) * 0.26);
    rect(c, gris(g), a, y + 0.7, b - a, 18.6); rect(c, gris(g * 1.16), a, y + 0.7, b - a, 1.2); rect(c, gris(g * 0.76), a, y + 18, b - a, 1.3);
  }
  if (v === 1) raya(c, 'rgba(10,10,16,.55)', 1.2, [8, 4], [15, 13], [12, 22], [19, 31]);
  if (v === 2) disco(c, 'rgba(84,112,66,.4)', 28, 27, 9, 5);
  // Donde el muro termina, un cordón de piedra más clara y su sombra hacia adentro.
  const canto = (x, y, w, h, dx, dy) => { rect(c, 'rgba(8,8,14,.42)', x + dx * 6, y + dy * 6, w, h); rect(c, '#15151c', x, y, w, h); rect(c, gris(138), x + (w > h ? 0 : 1), y + (w > h ? 1 : 0), w - (w > h ? 0 : 2), h - (w > h ? 2 : 0)); };
  if (mask & 1) canto(0, 0, T, 7, 0, 1);
  if (mask & 8) canto(0, 0, 7, T, 1, 0);
  if (mask & 2) canto(T - 7, 0, 7, T, -1, 0);
  if (mask & 4) canto(0, T - 7, T, 7, 0, -1);
}

/** Todos los muros van en una sola hoja: así dibujar mil cuesta lo mismo que dibujar uno. */
function crearHoja(escena) {
  if (escena.textures.exists('carcel')) return;
  const cuadros = [];
  for (let mask = 0; mask < 16; mask++) for (const frente of mask & 4 ? new Set(FRENTES) : [null]) for (let v = 0; v < (frente && frente !== 'liso' ? 1 : TAPAS); v++) cuadros.push({ mask, frente, v });
  const columnas = 16;
  const [w, h] = [(HOJA.ancho + 2) * N, (HOJA.alto + 2) * N];
  const lienzo = escena.textures.createCanvas('carcel', columnas * w, Math.ceil(cuadros.length / columnas) * h);
  const c = lienzo.getContext();
  cuadros.forEach(({ mask, frente, v }, k) => {
    const [x, y] = [(k % columnas) * w, Math.floor(k / columnas) * h];
    c.save();
    c.beginPath(); c.rect(x, y, HOJA.ancho * N, HOJA.alto * N); c.clip();
    c.translate(x, y); c.scale(N, N);
    if (frente) { ladrillos(c, 0, T, T, ALTO, 116, v); const g = c.createLinearGradient(0, T, 0, T + ALTO); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,4,10,.5)'); c.fillStyle = g; c.fillRect(0, T, T, ALTO); FRENTE[frente](c, mask + v * 5); }
    tapa(c, mask, v);
    c.restore();
    lienzo.add(`${mask}-${frente ?? ''}-${v}`, 0, x, y, HOJA.ancho * N, HOJA.alto * N);
  });
  lienzo.refresh();
}

const elegirFrente = (x, y) => { let s = fijo(x, y, 520); for (const [que, k] of Object.entries(CADA_FRENTE)) if ((s -= k) < 0) return que; return 'liso'; };

/** Un pedazo de muro en su casilla. Devuelve qué dibujar, o null si ahí no hay. */
export function muroEn({ terreno, lado, recorrido }, x, y) {
  if (recorrido && recorrido[y * lado + x] < 0) return null;
  const libre = (i, j) => i >= 0 && j >= 0 && i < lado && j < lado && terreno[j * lado + i] !== 1;
  const mask = (libre(x, y - 1) ? 1 : 0) | (libre(x + 1, y) ? 2 : 0) | (libre(x, y + 1) ? 4 : 0) | (libre(x - 1, y) ? 8 : 0);
  let frente = mask & 4 ? elegirFrente(x, y) : '';
  if ((mask & 10) === 10 && frente.startsWith('celda')) frente = 'liso'; // en un pilar suelto no entra una celda
  return { cuadro: `${mask}-${frente}-${frente && frente !== 'liso' ? 0 : Math.floor(fijo(x, y, 521) * TAPAS)}`, px: (x + 0.5) * T, py: (y + 1) * T - HOJA.alto / 2, escala: 1 / N };
}

/** El torreón de los guardias: redondo, con su techo y una luz que ya nadie mira. */
function torreon(c) {
  disco(c, 'rgba(4,5,10,.5)', 66, 132, 56, 16);
  c.save(); c.beginPath(); c.moveTo(14, 58); c.lineTo(14, 122); c.quadraticCurveTo(60, 148, 106, 122); c.lineTo(106, 58); c.closePath(); c.clip();
  for (let k = 0; k < 6; k++) ladrillos(c, k * 20, 50, 20, 100, 118 - Math.abs(k - 1.6) * 20, k);
  c.restore();
  for (const x of [38, 74]) { rect(c, '#08080d', x, 84, 9, 24); rect(c, 'rgba(255,150,70,.5)', x + 2.5, 90, 4, 16); }
  disco(c, '#15151c', 60, 58, 54, 24); disco(c, gris(128), 60, 56, 51, 21); disco(c, '#1b1a24', 60, 57, 40, 15);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; const [x, y] = [60 + Math.cos(a) * 46, 55 + Math.sin(a) * 18]; rect(c, '#15151c', x - 7, y - 13, 14, 15); rect(c, gris(Math.sin(a) > 0 ? 126 : 96), x - 5.5, y - 11.5, 11, 12); }
  c.fillStyle = '#17131d'; c.beginPath(); c.moveTo(22, 46); c.lineTo(60, 2); c.lineTo(98, 46); c.quadraticCurveTo(60, 62, 22, 46); c.fill();
  c.fillStyle = '#4a3a55'; c.beginPath(); c.moveTo(25, 45); c.lineTo(60, 5); c.lineTo(58, 53); c.quadraticCurveTo(38, 52, 25, 45); c.fill();
  c.fillStyle = '#2f2438'; c.beginPath(); c.moveTo(60, 5); c.lineTo(95, 45); c.quadraticCurveTo(78, 53, 58, 53); c.fill();
  raya(c, '#0a0a0e', 4, [60, 6], [60, -6]); 
}

const ADORNOS = ['paja', 'hueso', 'piedrita', 'grillete', 'desague', 'balde', 'cascote', 'hueso', 'charquito', 'cascote'];
/** Lo que quedó tirado en una casilla del piso, o null. */
export const adornoDeCarcel = (x, y, tupido) => (fijo(x, y, 2) > 0.03 + tupido * tupido * 0.16 ? null : ADORNOS[Math.floor(fijo(x, y, 3) * ADORNOS.length)]);

export function crearTexturasCarcel(escena) {
  if (escena.textures.exists('losas')) return;
  crearHoja(escena);
  const hacer = (clave, w, h, dibujar) => { const l = escena.textures.createCanvas(clave, w, h); dibujar(l.getContext()); l.refresh(); };
  hacer('torreon', 120, 152, torreon);
  // El piso: losas grandes, gastadas, con las juntas negras y alguna partida.
  const L = 16 * T;
  hacer('losas', L, L, (c) => {
    rect(c, '#1b1c22', 0, 0, L, L);
    const P = 32; // el lado de cada losa: entra justo veinte veces
    for (let f = 0; f < L / P; f++) for (let k = 0; k < L / P; k++) {
      const doble = fijo(k >> 1, f, 530) < 0.3;
      if (doble && k % 2) continue;
      const [x, y, w] = [k * P + 1, f * P + 1, (doble ? 2 : 1) * P - 2];
      const v = 78 + fijo(k, f, 531) * 26;
      rect(c, gris(v), x, y, w, P - 2); rect(c, gris(v * 1.16), x, y, w, 1.4); rect(c, gris(v * 1.1), x, y, 1.4, P - 2); rect(c, gris(v * 0.74), x, y + P - 4, w, 2);
      for (let i = 0; i < 9; i++) rect(c, fijo(k * 31 + i, f, 532) < 0.5 ? 'rgba(10,10,18,.22)' : 'rgba(220,224,240,.09)', x + 2 + fijo(k * 31 + i, f, 533) * (w - 5), y + 2 + fijo(k * 31 + i, f, 534) * (P - 7), 1 + fijo(i, k, 535) * 3, 1.4);
      if (fijo(k, f, 536) < 0.16) raya(c, 'rgba(8,8,14,.6)', 1.3, [x + w * 0.2, y + 2], [x + w * 0.45, y + P * 0.4], [x + w * 0.35, y + P * 0.62], [x + w * 0.62, y + P - 4]);
      if (fijo(k, f, 537) < 0.1) disco(c, 'rgba(70,98,60,.4)', x + 3 + fijo(k, f, 538) * (w - 8), y + P - 5, 7, 3);
    }
  });
  hacer('paja', 40, 30, (c) => { disco(c, 'rgba(4,6,9,.3)', 20, 20, 17, 7); for (let k = 0; k < 34; k++) { const [x, y, a] = [6 + fijo(k, 1, 540) * 28, 12 + fijo(k, 2, 540) * 13, (fijo(k, 3, 540) - 0.5) * 2.4]; raya(c, ['#9c8448', '#7a6636', '#b89c5c'][k % 3], 1.4, [x - Math.cos(a) * 6, y - Math.sin(a) * 3], [x + Math.cos(a) * 6, y + Math.sin(a) * 3]); } });
  hacer('grillete', 40, 30, (c) => { for (let k = 0; k < 7; k++) { const [x, y] = [12 + k * 2.6, 14 + Math.sin(k * 1.1) * 4]; for (const [t, w] of [['#0a0a0e', 3.2], ['#8b929e', 1.4]]) { c.strokeStyle = t; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, 2.6, 1.7, k, 0, 7); c.stroke(); } } for (const [x, y] of [[8, 16], [32, 12]]) for (const [t, w] of [['#0a0a0e', 4.6], ['#9aa1ad', 2.2]]) { c.strokeStyle = t; c.lineWidth = w; c.beginPath(); c.arc(x, y, 5, 0.6, 6); c.stroke(); } });
  hacer('desague', 36, 36, (c) => { rect(c, '#0a0a0e', 4, 4, 28, 28); rect(c, gris(74), 5, 5, 26, 26); rect(c, '#050508', 8, 8, 20, 20); for (let k = 0; k < 5; k++) { rect(c, '#0a0a0e', 9.2 + k * 4, 7, 2.6, 22); rect(c, '#767d89', 9.5 + k * 4, 7, 1.5, 22); } });
  hacer('balde', 30, 32, (c) => { disco(c, 'rgba(4,6,9,.4)', 16, 26, 12, 4); c.fillStyle = '#17110c'; c.beginPath(); c.moveTo(5, 9); c.lineTo(8, 27); c.lineTo(22, 27); c.lineTo(25, 9); c.fill(); c.fillStyle = '#6b5138'; c.beginPath(); c.moveTo(6.5, 10); c.lineTo(9, 26); c.lineTo(21, 26); c.lineTo(23.5, 10); c.fill(); raya(c, '#8b929e', 2, [7.4, 15], [22.6, 15]); raya(c, '#8b929e', 2, [8.6, 22], [21.4, 22]); disco(c, '#17110c', 15, 9.5, 10, 4); disco(c, '#24333a', 15, 9.5, 8, 2.8); });
  hacer('cascote', 36, 28, (c) => { disco(c, 'rgba(4,6,9,.4)', 18, 20, 15, 5); for (const [x, y, w, h, v] of [[4, 11, 13, 9, 96], [17, 8, 11, 12, 112], [13, 16, 9, 6, 84], [27, 16, 6, 5, 100]]) { rect(c, '#0f0f15', x - 1, y - 1, w + 2, h + 2); rect(c, gris(v), x, y, w, h); rect(c, gris(v * 1.25), x, y, w, 2); rect(c, gris(v * 0.7), x + w * 0.6, y + 2, w * 0.4, h - 2); } });
  hacer('charquito', 44, 28, (c) => { disco(c, 'rgba(10,16,22,.75)', 22, 14, 18, 8); disco(c, 'rgba(60,84,98,.5)', 21, 13, 15, 6); disco(c, 'rgba(190,220,230,.35)', 16, 11, 5, 1.6); });
}

/** Lo que queda detrás de los muros, donde no se puede ir: más cárcel, a oscuras. `PX`: puntos por casilla. */
export function pintarMamposteria(c, { recorrido, lado }, PX) {
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    if (recorrido[y * lado + x] >= 0) continue;
    const [bx, by] = [Math.floor((x + (y >> 1) % 2) / 2), y >> 1];
    const v = 20 + fijo(bx, by, 545) * 9;
    c.fillStyle = gris(v); c.fillRect(x * PX - 1, y * PX - 1, PX + 2, PX + 2);
    c.fillStyle = '#0c0c12';
    if (y % 2 === 0) c.fillRect(x * PX, y * PX, PX, 1);
    if ((x + (y >> 1) % 2) % 2 === 0) c.fillRect(x * PX, y * PX, 1, PX);
  }
}

// ---------- Lo que se mueve ----------
/** Un portón de hierro de lado a lado del pasillo, con la oscuridad apretada del otro lado. */
export function dibujarPorton(g, { casillas }, reloj, ver) {
  const centro = casillas[casillas.length >> 1];
  for (const { x, y } of [...casillas].sort((a, b) => a.y - b.y)) {
    if (!ver(x, y)) continue;
    const [cx, cy, f] = [medio(x), medio(y), x * 1.7 + y * 2.3];
    g.fillStyle(0x05040a, 0.86).fillRect(cx - 20, cy - 44, 40, 62);
    for (let i = 0; i < 2; i++) { const sube = (reloj * 0.25 + i / 2 + f) % 1; g.fillStyle(0x2a1440, 0.5 * (1 - sube)).fillCircle(cx + Math.sin(reloj + f + i * 3) * 8, cy + 8 - sube * 44, 13 - sube * 5); }
    for (let k = 0; k < 4; k++) {
      const bx = cx - 15 + k * 10;
      g.lineStyle(6, 0x0b0b10).lineBetween(bx, cy - 48, bx, cy + 17).lineStyle(3.4, 0x6c7480).lineBetween(bx, cy - 48, bx, cy + 17).lineStyle(1.2, 0xaab2be).lineBetween(bx - 1, cy - 48, bx - 1, cy + 14);
      figura(g, 0x9aa2ae, [bx - 3.5, cy - 47], [bx, cy - 57], [bx + 3.5, cy - 47]);
    }
    for (const dy of [-34, -8, 12]) g.lineStyle(7, 0x0b0b10).lineBetween(cx - 20, cy + dy, cx + 20, cy + dy).lineStyle(4, 0x7d8592).lineBetween(cx - 20, cy + dy, cx + 20, cy + dy);
  }
  if (!centro || !ver(centro.x, centro.y)) return;
  const [cx, cy, late] = [medio(centro.x), medio(centro.y) - 18, 0.55 + Math.sin(reloj * 2) * 0.35];
  g.fillStyle(0x0b0b10).fillCircle(cx, cy, 15).fillStyle(0x8a6a34).fillCircle(cx, cy, 12.5).fillStyle(BRONCE).fillCircle(cx - 1, cy - 1.5, 9.5).fillStyle(0x0b0b10).fillCircle(cx, cy - 2, 4);
  figura(g, 0x0b0b10, [cx - 1.6, cy - 2], [cx + 1.6, cy - 2], [cx + 3.4, cy + 7], [cx - 3.4, cy + 7]);
  g.fillStyle(0xff4a34, late).fillCircle(cx, cy - 2, 2);
}

/** El pie y el disco de un espejo que mira hacia `giro`. */
function disco3(g, x, y, giro, prendido) {
  const ancho = 17 * Math.max(0.24, Math.abs(Math.sin(giro))); // de frente se lo ve redondo; de costado, finito
  const cy = y - 22;
  g.fillStyle(0x000000, 0.4).fillEllipse(x, y + 12, 40, 14);
  for (const l of [-1, 1]) g.lineStyle(7, 0x120f0c).lineBetween(x + l * 13, y + 13, x + l * 3, y - 6).lineStyle(3.6, 0x8a6a34).lineBetween(x + l * 13, y + 13, x + l * 3, y - 6);
  g.lineStyle(8, 0x120f0c).lineBetween(x, y + 8, x, y - 6).lineStyle(4.5, BRONCE).lineBetween(x, y + 8, x, y - 6);
  g.fillStyle(0x120f0c).fillEllipse(x, cy, ancho * 2 + 9, 43).fillStyle(BRONCE).fillEllipse(x, cy, ancho * 2 + 5, 39).fillStyle(0x3c5560).fillEllipse(x, cy, ancho * 2 - 1, 32);
  g.fillStyle(prendido ? 0xfff0c0 : 0x9fc4cc).fillEllipse(x - 1, cy - 2, ancho * 1.7, 27).fillStyle(0xffffff, 0.75).fillEllipse(x - ancho * 0.35, cy - 7, ancho * 0.55, 8);
}

/** Los espejos, el rayo de luz que se pasan y cuánto falta girar el de turno. */
export function dibujarEspejos({ frente, destellos }, estado, { reloj, ver }) {
  if (!estado.espejos) return;
  const trechos = rayo(estado);
  const alto = (p) => (p === trechos[0]?.[0] ? 12 : 22);
  trechos.forEach(([a, b], i) => {
    const suelto = i === trechos.length - 1 && !estado.rayoLlego; // el último todavía no pega donde tiene que pegar
    const [x0, y0, x1, y1] = [medio(a.x), medio(a.y) - alto(a), medio(b.x), medio(b.y) - (suelto ? 6 : 22)];
    const late = 0.85 + Math.sin(reloj * 5 + i) * 0.15;
    for (const [ancho, color, alfa] of [[22, 0xff9d3c, 0.1], [11, 0xffc46b, 0.2], [4, 0xfff0c8, 0.75]]) destellos.lineStyle(ancho * late, color, alfa * (suelto ? 0.6 : 1)).lineBetween(x0, y0, x1, y1);
    if (suelto) destellos.fillStyle(0xffc46b, 0.35).fillCircle(x1, y1, 16 * late);
    const largo = Math.hypot(x1 - x0, y1 - y0);
    for (let k = 0; k < largo / 170; k++) { const t = (reloj * 0.35 + k / (largo / 170)) % 1; destellos.fillStyle(0xfff6dd, 0.9).fillCircle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 3); }
  });
  const turno = estado.espejos.findIndex((m) => !m.puesto);
  for (const [i, m] of estado.espejos.entries()) {
    if (!ver(m.x, m.y)) continue;
    const [x, y] = [medio(m.x), medio(m.y)];
    disco3(frente, x, y, m.giro, m.puesto || i === turno);
    if (i !== turno) continue;
    const va = avanceEspejo(m);
    frente.lineStyle(9, 0x120f0c, 0.85).strokeCircle(x, y - 22, 34).lineStyle(5, m.gira ? 0xffe27a : 0xb98a3a).beginPath().arc(x, y - 22, 34, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, va) * Math.PI * 2).strokePath();
    if (m.gira) for (let k = 0; k < 3; k++) { const a = reloj * 3 + k * 2.1; frente.fillStyle(0xffe27a, 0.8).fillCircle(x + Math.cos(a) * 34, y - 22 + Math.sin(a) * 34, 3); }
    else frente.lineStyle(2, 0xffe27a, 0.6 * (1 - ((reloj * 0.6) % 1))).strokeEllipse(x, y + 10, 40 + ((reloj * 0.6) % 1) * 70, 16 + ((reloj * 0.6) % 1) * 28);
  }
}

/** La gente de la Tejedora: un capullo que cuelga, con la brasa del pecho cada vez más chica. */
export function dibujarCapullos(g, mapa, { reloj, ver }) {
  for (const c of mapa.atrapados ?? []) {
    if (!ver(c.x, c.y)) continue;
    const [x, y] = [medio(c.x), medio(c.y) + 6];
    g.fillStyle(0x000000, 0.42).fillEllipse(x, y + 10, 40, 13);
    if (c.salvado) { // quedó abierto
      figura(g, 0x3b3646, [x - 15, y + 10], [x - 17, y - 10], [x - 8, y - 2], [x - 1, y - 14], [x + 7, y - 1], [x + 16, y - 12], [x + 15, y + 10]);
      figura(g, 0xb9b3c6, [x - 13, y + 8], [x - 14, y - 5], [x - 7, y + 2], [x, y - 8], [x + 7, y + 3], [x + 13, y - 7], [x + 13, y + 8]);
      continue;
    }
    const vive = c.queda / ATRAPADOS.aguanta;
    const m = vive ? Math.sin(reloj * (c.visto ? 7 - vive * 4 : 1.6) + c.x) * 1.6 : 0; // se sacude más cuanto menos le queda
    for (const [dx, dy] of [[-30, -50], [28, -56], [-34, -8], [33, -14], [2, -68]]) g.lineStyle(2, 0xcfc8dc, 0.5).lineBetween(x, y - 26, x + dx, y + dy);
    g.fillStyle(0x191522).fillEllipse(x + m, y - 20, 38, 64).fillStyle(vive ? 0xbab2c8 : 0x55505f).fillEllipse(x + m, y - 20, 33, 59).fillStyle(vive ? 0xe6e0ee : 0x6b6675, 0.9).fillEllipse(x + m - 5, y - 26, 15, 40);
    for (let k = 0; k < 6; k++) g.lineStyle(1.6, 0x6d667c, 0.75).lineBetween(x + m - 15, y - 38 + k * 9, x + m + 15, y - 44 + k * 9 + (k % 2) * 8);
    g.fillStyle(0x241c2e, 0.85).fillEllipse(x + m, y - 37, 13, 15).fillStyle(vive ? 0xc99a78 : 0x4a4450).fillEllipse(x + m, y - 37, 9, 11); // la cara
    if (!vive) continue;
    const r = 3 + vive * 7;
    const late = 0.75 + Math.sin(reloj * 4 + c.y) * 0.25;
    g.fillStyle(0xff8a2a, 0.22 * late).fillCircle(x + m, y - 15, r * 3.2).fillStyle(0xff9d3c, 0.55 * late).fillCircle(x + m, y - 15, r * 1.5).fillStyle(0xffe9b0, late).fillCircle(x + m, y - 15, r * 0.7);
    if (!c.visto) continue;
    const corta = c.corte / ATRAPADOS.corta;
    g.lineStyle(7, 0x120d18, 0.85).strokeCircle(x, y - 20, 42).lineStyle(4, corta ? 0xffffff : vive < 0.35 ? 0xff5a45 : 0xff9d3c).beginPath().arc(x, y - 20, 42, -Math.PI / 2, -Math.PI / 2 + (corta || vive) * Math.PI * 2).strokePath();
  }
}

const RADIO_CELDA = ENEMIGOS.eterna.adentro + 0.7;
/** La celda del medio. Abierta, le quedan los fierros doblados; cerrada, la guarda a ella adentro. */
export function dibujarCelda({ frente: g, bajo, criaturas }, estado, { reloj, ver }) {
  const c = estado.lugares?.eterna;
  if (estado.episodio !== 2 || !c || !ver(c.x, c.y)) return;
  const [x, y, r] = [medio(c.x), medio(c.y), RADIO_CELDA * T];
  const cerrada = Boolean(estado.encerrada);
  bajo.fillStyle(0x07060c, 0.8).fillEllipse(x, y, r * 2, r * 1.7).lineStyle(8, 0x15151c).strokeEllipse(x, y, r * 2, r * 1.7).lineStyle(4, cerrada ? 0xffb658 : 0x5c6470).strokeEllipse(x, y, r * 2, r * 1.7);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; bajo.lineStyle(3, cerrada ? 0xffb658 : 0x3c414c, 0.6).lineBetween(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.38, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.77); }
  if (cerrada) {
    const f = Math.floor(reloj * 2) % 4;
    criaturas.criatura(`c-eterna-${f}`, (l) => CRIATURAS.eterna.pintar(l, f), x, y + 20, 1, 1.15, { sx: 1, sy: 1, alfa: 1, blanco: false, tinte: null, vuelco: 0 });
    g.fillStyle(0xffb658, 0.07 + Math.sin(reloj * 1.3) * 0.02).fillEllipse(x, y - 20, r * 1.9, r * 1.9);
    dibujarOjos(g, x, y + 20 - 34 * 1.15, 3, 0xff3a2a);
  }
  const BARRAS = 26;
  for (let k = 0; k < BARRAS; k++) {
    const a = (k / BARRAS) * Math.PI * 2;
    const [bx, by] = [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85];
    if (!ver(c.x + Math.cos(a) * RADIO_CELDA, c.y + Math.sin(a) * RADIO_CELDA)) continue;
    const alto = cerrada ? 96 : 14 + fijo(k, 1, 550) * 22;
    const cae = cerrada ? 0 : (fijo(k, 2, 550) - 0.5) * 22 + Math.cos(a) * 10; // las dobló para salir
    const alfa = cerrada && Math.sin(a) > 0.2 ? 0.8 : 1;
    g.lineStyle(8, 0x0b0b10, alfa).lineBetween(bx, by, bx + cae, by - alto).lineStyle(4.4, cerrada ? 0xa88a58 : 0x6c7480, alfa).lineBetween(bx, by, bx + cae, by - alto).lineStyle(1.4, cerrada ? 0xffe2a1 : 0xa2aab6, alfa).lineBetween(bx - 1, by, bx + cae - 1, by - alto);
  }
  if (cerrada) for (const h of [28, 92]) g.lineStyle(8, 0x0b0b10).strokeEllipse(x, y - h, r * 2, r * 1.7).lineStyle(4, 0xffb658, 0.85 + Math.sin(reloj * 2) * 0.15).strokeEllipse(x, y - h, r * 2, r * 1.7);
}
