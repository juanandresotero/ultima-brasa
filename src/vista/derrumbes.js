// Cómo se viene abajo cada construcción: el dibujo que tenía puesto se corta en pedazos y cae según de qué está hecha; encima, lo propio de cada una.
import { fijo, hacia, medio, T } from './base.js';
import { caida, herramientas } from './muertes.js';

const { sin, cos, PI, min, max, floor } = Math;
const [ANCHO, ALTO, BAJO] = [26, 66, 20]; // lo que ocupa el dibujo alrededor del centro de su casilla
const tramo = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
const frena = (t) => 1 - (1 - t) ** 3;
const [PIEDRA, MADERA, METAL, VIDRIO] = [[0xaab4b8, 0x6d766f, 0x4b5560], [0xc98d52, 0x8a5a30, 0x3b2616], [0x8b98a4, 0x4b5560, 0xd0794a], [0xdff8ff, 0x9fe4ff, 0x6fe3e1]];

// ---------- De qué manera cae ----------
const CAE = {
  // Piso por piso, los de abajo primero.
  derrumbe(k, t, [a]) { k.trozos(4, 5, (i, j, z, u) => { const q = tramo(t, (4 - j) * 0.05 + z * 0.08, 0.5 + (4 - j) * 0.06 + z * 0.1); return { dx: u * 11 * frena(q) * (0.5 + z), dy: caida(q, 3, (4 - j) * 14), giro: (z - 0.5) * 2.4 * q, alfa: 1 - tramo(t, 0.7, 1) }; }); k.humo(t, 7, a, 16, 0.42); },
  // Cede de un lado y cae entera, como un árbol.
  vuelca(k, t, [a, b]) { const c = tramo(t, 0.05, 0.5) ** 2.2; const s = k.azar(1) < 0.5 ? -1 : 1; k.entera({ giro: s * c * 1.45, alfa: 1 - tramo(t, 0.7, 1), dy: c * 4 }); const p = tramo(t, 0.48, 1); if (p > 0 && p < 1) for (let i = 0; i < 6; i++) k.g.fillStyle(i % 2 ? a : b, 0.4 * (1 - p)).fillCircle(k.x + s * (8 + i * 9), k.y + 12 - p * 12, 4 + p * 7); },
  // Se abre en astillas para todos lados.
  astilla(k, t, colores) { k.trozos(5, 3, (i, j, z, u) => ({ dx: (u * 0.8 + z - 0.5) * 46 * frena(t), dy: caida(t, 14 + z * 18, (2 - j) * 24), giro: (z - 0.5) * 6 * frena(t), alfa: 1 - tramo(t, 0.6, 1) })); for (let i = 0; i < 9; i++) { const q = frena(t); const [px, py] = hacia(k.x, k.y - 14, i * 0.7 + k.azar(i), q * (24 + k.azar(i, 2) * 26)); const g = i + t * 9; k.g.lineStyle(2.6, colores[i % 3], 1 - t).lineBetween(px - cos(g) * 6, py - sin(g) * 6 + t * t * 20, px + cos(g) * 6, py + sin(g) * 6 + t * t * 20); } },
  // Se raja y salta en esquirlas que brillan.
  quiebra(k, t, colores) { if (t < 0.18) return k.entera({ blanco: t > 0.1, dx: sin(t * 200) * 1.5 }); const s = tramo(t, 0.18, 1); k.trozos(5, 5, (i, j, z, u) => ({ dx: (u * 0.7 + z - 0.5) * 60 * frena(s), dy: caida(s, 10 + z * 24, (4 - j) * 14), giro: (z - 0.5) * 8 * s, alfa: 1 - tramo(s, 0.55, 1) })); for (let i = 0; i < 12; i++) { const [px, py] = hacia(k.x, k.y - 20, i * 0.52, frena(s) * (30 + k.azar(i) * 26)); const l = 5 * (1 - s); k.luz.fillStyle(colores[i % 3], 0.9 * (1 - s)).fillTriangle(px, py - l * 1.6, px + l, py + l, px - l * 0.6, py + l * 0.5); } },
  // Lo que guardaba adentro revienta.
  explota(k, t, [a, b]) { if (t < 0.12) return k.entera({ blanco: true, sx: 1 + t, sy: 1 + t }); const s = tramo(t, 0.12, 1); k.brillo(1 - s * 1.3, a, 74); k.aro(tramo(s, 0, 0.6), 0xffd27a, 54, 6); k.trozos(4, 4, (i, j, z, u) => ({ dx: (u + z - 0.5) * 66 * frena(s), dy: caida(s, 26 + z * 34, (3 - j) * 18), giro: (z - 0.5) * 9 * s, alfa: 1 - tramo(s, 0.55, 1), tinte: 0xb0988c })); k.chispas(s, 14, [a, b, 0x2a1a14], 90, 44, 3.6); k.humo(s, 7, 0x1a1412, 40); },
  // El piso se la traga.
  hunde(k, t, [a, b]) { const s = tramo(t, 0.08, 0.7); k.g.fillStyle(0x07060a, 0.85 * (1 - tramo(t, 0.8, 1))).fillEllipse(k.x, k.y + 12, 52 * frena(s), 24 * frena(s)); k.trozos(1, 8, (i, j) => { const dy = s * s * 78; return { dy, dx: sin(t * 80 + j) * 1.6 * (1 - s), alfa: dy > (7 - j) * 11 + 3 ? 0 : 1 }; }); k.chispas(tramo(t, 0.1, 0.8), 12, [a, b], 60, 26, 3.4); k.humo(tramo(t, 0.15, 1), 6, 0x4a3a2c, 20, 0.4); },
  // Las llamas la comen de abajo hacia arriba.
  arde(k, t, [a, b]) { k.brillo(sin(t * PI), a, 60); k.trozos(5, 5, (i, j, z) => { const q = tramo(t, (4 - j) * 0.08 + z * 0.15, 0.45 + (4 - j) * 0.08 + z * 0.15); return { dy: q * q * (4 - j) * 12, giro: (z - 0.5) * q * 2, tinte: q > 0 ? (q > 0.6 ? 0x2a1c18 : 0xff9a5a) : null, alfa: 1 - tramo(t, 0.72, 1) }; }); for (let i = 0; i < 12; i++) { const q = (t * 2.4 + k.azar(i)) % 1; k.g.fillStyle(i % 2 ? a : b, (1 - q) * (1 - t)).fillCircle(k.x + (k.azar(i, 2) - 0.5) * 34, k.y + 8 - q * 46, 6 * (1 - q) + 1); } },
  // Un farol: se quiebra el palo, cae, y la luz se apaga con un último parpadeo.
  apaga(k, t, [a]) { const c = tramo(t, 0.15, 0.55) ** 2; const s = k.azar(2) < 0.5 ? -1 : 1; k.entera({ giro: s * c * 1.5, dy: c * 4, alfa: 1 - tramo(t, 0.72, 1), tinte: t > 0.6 ? 0x8a8a92 : null }); const v = t < 0.6 ? (floor(t * 30) % 3 ? 0.9 : 0.25) * (1 - t) : 0; k.brillo(v, a, 62, 34 * (1 - c)); const q = tramo(t, 0.55, 1); if (q > 0 && q < 1) for (let i = 0; i < 4; i++) k.g.fillStyle(0x8a8f96, 0.4 * (1 - q)).fillCircle(k.x + s * 34 + sin(q * 6 + i) * 5, k.y + 6 - q * (18 + i * 11), 3 + q * 5); k.chispas(tramo(t, 0.5, 0.9), 8, [a, 0xfff3d0], 50, 18, 2); },
};

// ---------- Lo propio de cada una ----------
const PROPIO = {
  flechas(k, t) { for (let i = 0; i < 7; i++) { const [a, l] = [-0.5 - i * 0.36, frena(t) * (34 + k.azar(i) * 18)]; const [px, py] = hacia(k.x, k.y - 26, a, l); const y = py + t * t * 46; k.g.lineStyle(2, 0xf0e2c0, 1 - t).lineBetween(px, y, px + cos(a + t * 2) * 13, y + sin(a + t * 2) * 13); } },
  cuervos(k, t) { for (let i = 0; i < 6; i++) { const [px, py] = [k.x + (i - 2.5) * (6 + t * 34), k.y - 34 - t * (60 + k.azar(i) * 50)]; const ala = sin(t * 34 + i) * 6; k.g.lineStyle(3, 0x14161c, 1 - t * t).lineBetween(px - 9, py - ala, px, py).lineBetween(px, py, px + 9, py - ala); } },
  campana(k, t) { for (let i = 0; i < 3; i++) k.aro(tramo(t, 0.45 + i * 0.13, 0.75 + i * 0.13), 0xffe07a, 30 + i * 20, 3); }, // suena sola al dar contra el piso
  rueda: (color, dientes) => (k, t) => { const [px, py, r] = [k.x + frena(t) * 62, k.y - 18 + min(22, t * t * 160), 11]; const giro = t * 16; for (let i = 0; i < dientes; i++) { const a = giro + (i * 6.283) / dientes; k.g.fillStyle(color, 1 - tramo(t, 0.6, 1)).fillTriangle(...hacia(px, py, a - 0.25, r * 0.7), ...hacia(px, py, a + 0.25, r * 0.7), ...hacia(px, py, a + 0.2, r * 1.45)); } k.g.fillStyle(0x2a3036, 1 - tramo(t, 0.6, 1)).fillCircle(px, py, r * 0.55); },
  derrama: (color) => (k, t) => k.charco(tramo(t, 0.25, 1), color, 1.5, 0.8),
  esporas(k, t) { for (let i = 0; i < 16; i++) { const [px, py] = hacia(k.x, k.y - 16, i * 2.4, frena(t) * (18 + k.azar(i) * 44)); k.g.fillStyle(i % 2 ? 0xe2579f : 0xf7b8d8, 0.7 * (1 - t)).fillCircle(px, py - t * 14, 2 + k.azar(i, 2) * 4); } },
  rayos(k, t) { k.rayitos(tramo(t, 0, 0.7), 0xcffff5, 5, 46); k.brillo((1 - t) * (floor(t * 24) % 2), 0x6fd0ff, 50); },
  soplo(k, t) { for (let i = 0; i < 4; i++) { const q = tramo(t, i * 0.1, 0.6 + i * 0.1); if (q > 0 && q < 1) k.g.lineStyle(3 * (1 - q) + 0.5, 0xe8f4f4, 0.7 * (1 - q)).lineBetween(k.x + q * 40, k.y - 8 - i * 9, k.x + 16 + q * 72, k.y - 8 - i * 9 + sin(q * 7) * 5); } },
  puas: (color, n = 9) => (k, t) => { for (let i = 0; i < n; i++) { const a = -0.15 - (i / (n - 1)) * 2.84; const [px, py] = hacia(k.x, k.y - 6, a, 10 + frena(t) * 42); const y = py + t * t * 34; k.g.lineStyle(2.6, color, 1 - t).lineBetween(px, y, px + cos(a) * 9, y + sin(a) * 9); } },
  tela(k, t) { const [px, py] = [k.x + sin(t * 7) * 18, k.y - 46 + t * 52]; k.g.fillStyle(0xb8341a, 1 - tramo(t, 0.7, 1)); for (let i = 0; i < 6; i++) k.g.fillRect(px + i * 4, py + sin(t * 14 + i * 0.8) * 4, 4.6, 17); },
  cohetes(k, t) { for (let i = 0; i < 5; i++) { const q = tramo(t, 0.1 + i * 0.06, 0.7 + i * 0.06); if (q <= 0 || q >= 1) continue; const a = -PI / 2 + (i - 2) * 0.5 + sin(q * 13 + i) * 0.35; for (let j = 0; j < 5; j++) { const [px, py] = hacia(k.x, k.y - 20, a, max(0, q - j * 0.05) * 110); k.g.fillStyle(j ? 0xff9d3c : 0xfff3d0, (1 - q) * (1 - j * 0.18)).fillCircle(px, py, 4 - j * 0.6); } } },
  mira(k, t) { const s = 1 - tramo(t, 0.1, 0.45); if (s > 0) k.g.fillStyle(0xf7c4ff, 0.9).fillEllipse(k.x, k.y - 34, 26, 15 * s).fillStyle(0x7b2b9c).fillCircle(k.x, k.y - 34, 5 * s); k.suben(t, 9, 0xc353e6, 60); },
  colores(k, t) { [0xff6b57, 0xffb658, 0xffe27a, 0x7ccb6b, 0x63b4ff, 0xb78cff].forEach((c, i) => k.luz.fillStyle(c, 0.6 * (1 - t)).fillTriangle(k.x, k.y - 26, ...hacia(k.x, k.y - 26, i * 1.05 + t - 0.12, 74 * frena(t)), ...hacia(k.x, k.y - 26, i * 1.05 + t + 0.12, 74 * frena(t)))); },
  sol(k, t) { k.brillo((1 - t) * 1.2, 0xffe27a, 90); for (let i = 0; i < 8; i++) k.luz.fillStyle(0xfff3d0, 0.5 * (1 - t)).fillTriangle(k.x, k.y - 28, ...hacia(k.x, k.y - 28, i * 0.785 + t * 2 - 0.07, 80 * frena(t)), ...hacia(k.x, k.y - 28, i * 0.785 + t * 2 + 0.07, 80 * frena(t))); },
  frio(k, t) { k.aro(t, 0xd8f6ff, 44, 4); k.humo(t, 6, 0xd8f6ff, 8, 0.28); },
  cadena(k, t) { for (let i = 0; i < 11; i++) { const [px, py] = [k.x + (i - 5) * 7 * frena(t), k.y - 24 + caida(t, 14 + sin(i) * 8, 34)]; k.g.lineStyle(2, i % 2 ? 0x3fcf8e : 0xaab4b8, 1 - tramo(t, 0.6, 1)).strokeEllipse(px, py, 8, 5); } },
  bolas(k, t) { for (const s of [-1, 1]) { const a = t * 15 + (s > 0 ? PI : 0); const [cx, cy] = [k.x - frena(t) * 48, k.y - 26 + caida(t, 16, 32)]; const [px, py] = hacia(cx, cy, a, 12); k.g.lineStyle(2, 0xc98d52, 1 - t).lineBetween(cx, cy, px, py).fillStyle(0x6d766f, 1 - t).fillCircle(px, py, 5); } },
  minas(k, t) { for (let i = 0; i < 4; i++) { const q = tramo(t, 0.15 + i * 0.12, 0.6 + i * 0.12); if (q <= 0 || q >= 1) continue; const [px, py] = hacia(k.x, k.y, i * 1.6 + 0.4, 26); k.g.fillStyle(0xffd27a, 1 - q).fillCircle(px, py, 13 * frena(q)).lineStyle(3, 0xff7a2a, 1 - q).strokeCircle(px, py, 18 * frena(q)); } },
  gente(k, t) { for (let i = 0; i < 3; i++) { const q = frena(t); k.g.fillStyle(0xffd98a, 0.8 * (1 - t)).fillCircle(k.x + (i - 1) * 40 * q, k.y + 4 - Math.abs(sin(t * 16 + i)) * 7, 4).fillStyle(0xb8341a, 0.8 * (1 - t)).fillRect(k.x + (i - 1) * 40 * q - 3.5, k.y + 7 - Math.abs(sin(t * 16 + i)) * 7, 7, 9); } }, // los de adentro salen corriendo
  tesoro: (k, t, { recurso }) => k.chispas(t, 14, { piedra: [0xe6edf0, 0xaab4b8], hierro: [0xf09a68, 0x8a4a2a], cristal: [0xcffff5, 0x6fe3e1] }[recurso] ?? [0xe0a468, 0x8a5a30], 70, 34, 4), // lo que tenía juntado
  brasas(k, t) { k.suben(t, 14, [0xff7a2a, 0xffd27a], 70); },
  venda(k, t) { k.suben(t, 10, [0x7ccb6b, 0xc4ffd0], 60); },
};

// tipo -> [segundos, cómo cae, colores, lo propio]
const FUEGO = [0xff7a2a, 0xffd27a, 0x3a2016];
const CAIDAS = {
  muro: [0.8, 'derrumbe', PIEDRA], muroPuas: [0.9, 'derrumbe', PIEDRA, PROPIO.puas(0xaab4b8)], muroHierro: [1, 'vuelca', METAL], puerta: [0.9, 'astilla', MADERA],
  mina: [1.1, 'hunde', MADERA, PROPIO.tesoro], minaProfunda: [1.3, 'hunde', PIEDRA, PROPIO.tesoro], minaFortin: [1.2, 'derrumbe', PIEDRA, PROPIO.tesoro], deposito: [1, 'astilla', MADERA, PROPIO.tesoro],
  flechas: [1, 'vuelca', MADERA, PROPIO.flechas], cerbatana: [0.9, 'astilla', MADERA, PROPIO.puas(0x7ccb6b, 7)], ballesta: [1, 'astilla', MADERA, PROPIO.flechas], arcoLargo: [1.1, 'vuelca', MADERA, PROPIO.flechas], repetidora: [1, 'astilla', MADERA, PROPIO.puas(0xf0e2c0, 13)],
  arpon: [1, 'vuelca', METAL, PROPIO.cadena], grilletes: [1.1, 'derrumbe', PIEDRA, PROPIO.cadena], boleadoras: [1, 'vuelca', MADERA, PROPIO.bolas], rompecorazas: [1, 'derrumbe', METAL], catapulta: [1, 'astilla', MADERA, PROPIO.bolas],
  cuartel: [1.2, 'derrumbe', PIEDRA, PROPIO.gente], cuervos: [1.2, 'vuelca', MADERA, PROPIO.cuervos], guillotina: [1.1, 'vuelca', MADERA, PROPIO.rueda(0xaab4b8, 3)], sierra: [1.1, 'astilla', METAL, PROPIO.rueda(0xc8d0d6, 10)], molinete: [1.2, 'vuelca', MADERA, PROPIO.rueda(0xc98d52, 4)],
  canon: [1, 'explota', FUEGO], mortero: [1, 'explota', FUEGO, PROPIO.bolas], trabuco: [0.9, 'explota', FUEGO, PROPIO.puas(0x4b5560, 11)], cohetes: [1.2, 'explota', FUEGO, PROPIO.cohetes], minera: [1.2, 'explota', FUEGO, PROPIO.minas],
  brasero: [1.2, 'arde', FUEGO, PROPIO.brasas], brea: [1.3, 'arde', FUEGO, PROPIO.derrama(0x0f0a07)], alambique: [1.1, 'quiebra', [0xc4ff9a, 0x7ccb6b, 0xe4ff7a], PROPIO.derrama(0x4f8a2a)],
  hielo: [1, 'quiebra', VIDRIO, PROPIO.frio], espejo: [1, 'quiebra', [0xfff3d0, 0xffe27a, 0xdff8ff], PROPIO.sol], prisma: [1.1, 'quiebra', VIDRIO, PROPIO.colores], espejoLuz: [0.9, 'quiebra', VIDRIO], ojo: [1.2, 'derrumbe', [0x553680, 0x2c0a3c, 0xc353e6], PROPIO.mira],
  tesla: [1.1, 'vuelca', METAL, PROPIO.rayos], fuelle: [1, 'derrumbe', MADERA, PROPIO.soplo], campana: [1.3, 'derrumbe', MADERA, PROPIO.campana], esporas: [1.1, 'hunde', [0xe2579f, 0x6a2a4a, 0xf7b8d8], PROPIO.esporas], zarza: [1.1, 'astilla', [0x4f6a2a, 0x7c9b53, 0xb3214a], PROPIO.puas(0x7c9b53, 13)],
  estandarte: [1.2, 'vuelca', MADERA, PROPIO.tela], taller: [1.2, 'arde', FUEGO, PROPIO.rueda(0x8b98a4, 8)], santuario: [1.4, 'quiebra', [0xe8dcff, 0xb89cff, 0xc58bff], PROPIO.venda], hoguera: [1.3, 'arde', FUEGO, PROPIO.brasas],
  farol: [1, 'apaga', [0xffb04a]], farolBlindado: [1.1, 'vuelca', METAL], farolVigia: [1.1, 'apaga', [0xffe2a1], PROPIO.puas(0xc98d52, 6)], farolSanador: [1.1, 'apaga', [0x7ccb6b], PROPIO.venda], farolHelado: [1.1, 'apaga', [0x9fe4ff], PROPIO.frio], farolGuerra: [1.1, 'apaga', [0xff6b57], PROPIO.tela],
};
const COMUN = [0.9, 'derrumbe', PIEDRA];

export const TIENEN_CAIDA = new Set(Object.keys(CAIDAS));
export const duraCaida = (que) => (que === 'nucleo' ? 2.4 : (CAIDAS[que] ?? COMUN)[0]);

/** El Núcleo no se rompe: se apaga. La luz se junta toda en un punto y se va. */
function apagarNucleo(k, t) {
  const c = tramo(t, 0, 0.5);
  if (c < 1) { k.brillo(0.5 + c, 0xffb658, 220 * (1 - c) + 14); for (let i = 0; i < 20; i++) { const [px, py] = hacia(k.x, k.y - 20, i * 2.4 + t * 5, (1 - c) * (70 + k.azar(i) * 110)); k.g.fillStyle(i % 2 ? 0xff9d3c : 0xfff3d0, c).fillCircle(px, py, 3.4); } }
  const s = tramo(t, 0.5, 1);
  k.brillo((1 - s * 3) * 1.4 * (s > 0), 0xffffff, 260);
  for (let i = 0; i < 3; i++) k.aro(tramo(s, i * 0.12, 0.6 + i * 0.12), i ? 0x1a0f24 : 0xffe2a1, 240 + i * 90, 11);
  k.humo(s, 11, 0x05040a, 90, 0.75);
}

/** Dibuja lo que se está cayendo. `ropa`: el dibujo que cada construcción tenía puesto, por su número. */
export function dibujarDerrumbes(criaturas, g, luz, lista, ver, ropa) {
  for (const { clase, datos: d, edad, dura } of lista) {
    if (clase !== 'destruida' || !ver(d.x, d.y)) continue;
    const t = max(0, edad / dura);
    const [x, y] = [medio(d.x), medio(d.y)];
    const k = herramientas(g, luz, x, y, 20, d.x * 13 + d.y * 31);
    if (d.que === 'nucleo') { apagarNucleo(k, t); continue; }
    const clave = ropa.get(d.id);
    const [, como, colores, propio] = CAIDAS[d.que] ?? COMUN;
    if (clave) {
      const [w, h] = [ANCHO * 2, ALTO + BAJO];
      k.entera = ({ dx = 0, dy = 0, giro = 0, ...gesto } = {}) => gesto.alfa !== 0 && criaturas.poner(clave, x + dx, y + dy, d.y, null, 1, 1, { sx: 1, sy: 1, ...gesto, vuelco: giro });
      k.trozos = (columnas, filas, mueve) => {
        for (let i = 0; i < columnas; i++) for (let j = 0; j < filas; j++) {
          const p = mueve(i, j, k.azar(i, j + 1), columnas > 1 ? (i / (columnas - 1)) * 2 - 1 : 0);
          if ((p.alfa ?? 1) > 0.01) criaturas.trozo(clave, [-ANCHO + (i * w) / columnas, -ALTO + (j * h) / filas, w / columnas, h / filas], x, y, p);
        }
      };
      CAE[como](k, t, colores);
      if (criaturas.existe(`${clave}-g`)) criaturas.poner(`${clave}-g`, x + (k.azar(5) - 0.5) * 64 * frena(t), y - 24 + caida(t, 26, 30), d.y + 0.1, -PI / 2 + (k.azar(6) - 0.5) * 9 * frena(t), 1, 1, { alfa: 1 - tramo(t, 0.65, 1) }); // el arma salta por su lado
    }
    propio?.(k, t, d);
  }
}

/** Lo que queda en el piso un rato: cascotes o tablas, según qué era. */
export function dibujarEscombros(g, lista, ver) {
  for (const { clase, datos: d, edad, dura } of lista) {
    if (clase !== 'escombros' || edad < 0 || !ver(d.x, d.y)) continue;
    const alfa = min(1, edad / 0.3) * min(1, (dura - edad) / 2);
    const [, como, colores] = CAIDAS[d.que] ?? COMUN;
    const [x, y] = [medio(d.x), medio(d.y)];
    if (como !== 'hunde') g.fillStyle(0x0b0907, 0.3 * alfa).fillEllipse(x, y + 8, T * 0.95, T * 0.5);
    else g.fillStyle(0x07060a, 0.6 * alfa).fillEllipse(x, y + 10, T * 0.8, T * 0.4);
    for (let i = 0; i < 9; i++) {
      const [px, py, r] = [x + (fijo(d.x + i, d.y, 1) - 0.5) * 38, y + 8 + (fijo(d.x, d.y + i, 2) - 0.5) * 18, 2.5 + fijo(d.x + i, d.y, 3) * 4];
      const color = como === 'arde' || como === 'explota' ? 0x241a16 : colores[i % colores.length];
      if (colores === MADERA) g.lineStyle(3, color, alfa).lineBetween(px - r * 1.6, py, px + r * 1.6, py + (fijo(i, d.x, 4) - 0.5) * 9);
      else g.fillStyle(0x000000, 0.35 * alfa).fillEllipse(px + 1, py + r * 0.7, r * 2.2, r).fillStyle(color, alfa).fillTriangle(px - r, py + r * 0.6, px + r, py + r * 0.6, px + (fijo(i, d.y, 5) - 0.5) * r, py - r);
    }
  }
}
