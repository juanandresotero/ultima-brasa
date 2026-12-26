// Lo que crece y lo que quedó tirado en cada zona, visto con los ojos del héroe. No pesa en las reglas: se atraviesa.
// Todo va dentro de la geometría de cada parcela. Cada pieza recibe (m, x, z, s): la malla, dónde y de qué tamaño.
import { aguja, amapolas, arcoRaiz, arenisca, cactus, calavera, cerca, cojin, costillas, duna, flotantes, gigante, girasoles, grieta, helechoAlto, hielos, hongoGigante, huevos, jarras, matorral, nenufares, nopal, ojosDeAbismo, palmera, roble, tentaculos, trigo, vasijas } from './flora3d.js';
import { tono } from './malla.js';

const TAU = Math.PI * 2;
const CREMA = '#e9ddc0';
/** Un número entre 0 y 1 que sale del lugar, para que dos piezas iguales no se vean iguales. */
const suerte = (x, z, k = 0) => { const v = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5; return v - Math.floor(v); };

/** Copa de pino: un cono con el borde en picos que caen, oscuro por debajo. */
export const copa = (m, x, y, z, r, alto, tinte, giro) => {
  const [n, punta, centro] = [14, [x, y + alto, z], [x, y + alto * 0.4, z]];
  const borde = Array.from({ length: n }, (_, i) => { const a = giro + (i / n) * TAU; const k = i % 2 ? 0.68 : 1; return [x + Math.cos(a) * r * k, y + (i % 2 ? r * 0.2 : -r * 0.12), z + Math.sin(a) * r * k]; });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    m.tri(borde[i], borde[j], punta, [tono(tinte, i % 2 ? 0.75 : 1.2), tono(tinte, i % 2 ? 1.2 : 0.75), tono(tinte, 1.05)], centro);
    m.tri(borde[i], borde[j], [x, y + r * 0.25, z], tono(tinte, 0.42), [x, y + alto, z]);
  }
};

// Árbol pelado: el tronco se parte en ramas, y cada rama en dos más. `hojas`: color de las que le quedan en las puntas.
const seco = (m, x, z, s, tronco = '#54443a', hojas = null) => {
  const rama = (a, giro, sube, largo, r, queda) => {
    const b = [a[0] + Math.cos(giro) * Math.cos(sube) * largo, a[1] + Math.sin(sube) * largo, a[2] + Math.sin(giro) * Math.cos(sube) * largo];
    m.rollo(a, b, r, queda ? r * 0.62 : 0.004, tronco, null, queda > 1 ? 6 : queda ? 4 : 3);
    if (queda) for (const l of [-1, 1]) rama(b, giro + l * (0.7 + ((x * 7 + queda) % 1) * 0.5), sube - 0.15 + l * 0.22, largo * 0.68, r * 0.6, queda - 1);
    else if (hojas && suerte(b[0], b[2]) < 0.75) m.bola(b[0], b[1], b[2], (0.13 + suerte(b[0], b[2], 1) * 0.1) * s, tono(hojas, 0.8 + suerte(b[0], b[2], 2) * 0.45), 4, 0.8);
  };
  const giro = (x * 5.3 + z * 3.1) % 6.3;
  rama([x, 0, z], giro, 1.42, 0.8 * s, 0.085 * s, 3);
  for (let k = 0; k < 4; k++) m.viga([x, 0.1 * s, z], [x + Math.cos(k * 1.6 + giro) * 0.24 * s, 0, z + Math.sin(k * 1.6 + giro) * 0.24 * s], 0.09 * s, tronco, 0.02);
};

// ---------- Plantas ----------
const pasto = (m, x, z, s, tinte, hojas = 9) => { for (let i = 0; i < hojas; i++) { const a = i * 2.4 + x * 7; const r = 0.05 + (i % 3) * 0.05; const h = (0.2 + ((i * 7) % 5) * 0.05) * s; m.hoja(x + Math.cos(a) * r, z + Math.sin(a) * r, Math.cos(a) * 0.15 * s, Math.sin(a) * 0.15 * s, h, 0.017, tono(tinte, 0.85 + (i % 4) * 0.1)); } };
const flores = (m, x, z, s, petalo, verde = '#5f8a4c', centro = '#f2c65a') => {
  pasto(m, x, z, s * 0.8, verde, 5);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.2 + z * 5;
    const [fx, fz, h] = [x + Math.cos(a) * 0.12, z + Math.sin(a) * 0.12, (0.24 + i * 0.05) * s];
    m.viga([fx, 0, fz], [fx, h, fz], 0.012, tono(verde, 0.8));
    for (let k = 0; k < 5; k++) { const b = k * 1.257; m.tri([fx, h, fz], [fx + Math.cos(b) * 0.05, h + 0.015, fz + Math.sin(b) * 0.05], [fx + Math.cos(b + 0.9) * 0.05, h + 0.015, fz + Math.sin(b + 0.9) * 0.05], petalo, [fx, -9, fz]); }
    m.bola(fx, h + 0.012, fz, 0.018, centro, 3);
  }
};
/** Hojas anchas en ronda que se abren y caen. */
const helecho = (m, x, z, s, tinte) => { for (let i = 0; i < 8; i++) { const a = i * 0.785 + x * 3; const l = (0.3 + suerte(x, z, i) * 0.14) * s; m.hoja(x, z, Math.cos(a) * l, Math.sin(a) * l, (0.2 + (i % 3) * 0.07) * s, 0.045 * s, tono(tinte, 0.8 + (i % 4) * 0.13)); } };
const arbusto = (m, x, z, s, tinte, fruto) => {
  for (const [dx, dz, y, r] of [[0, 0, 0.2, 0.24], [0.2, 0.07, 0.14, 0.17], [-0.17, 0.12, 0.13, 0.17], [0.03, -0.2, 0.12, 0.16]]) m.bola(x + dx * s, y * s, z + dz * s, r * s, tono(tinte, 0.8 + suerte(x + dx, z + dz) * 0.4), 5, 0.85);
  if (fruto) for (let i = 0; i < 7; i++) { const a = i * 2.4; m.bola(x + Math.cos(a) * 0.23 * s, (0.17 + (i % 3) * 0.08) * s, z + Math.sin(a) * 0.23 * s, 0.03 * s, fruto, 3); }
};
const junco = (m, x, z, s) => { pasto(m, x, z, s * 1.9, '#4a7d62', 7); for (let i = 0; i < 4; i++) { const a = i * 1.7 + x; const [px, pz, h] = [x + Math.cos(a) * 0.13, z + Math.sin(a) * 0.13, (0.7 + suerte(x, z, i) * 0.4) * s]; const punta = [px + Math.cos(a) * 0.05, h, pz + Math.sin(a) * 0.05]; m.viga([px, 0, pz], punta, 0.014, '#5c8a63'); m.rollo([punta[0], h - 0.02, punta[2]], [punta[0], h + 0.15 * s, punta[2]], 0.026 * s, 0.022 * s, '#6b4428', '#8a5a36', 4); } };
const hongos = (m, x, z, s, sombrero, manchas) => { for (const [dx, dz, k] of [[0, 0, 1], [0.16, 0.08, 0.65], [-0.1, 0.14, 0.5]]) { m.rollo([x + dx, 0, z + dz], [x + dx, 0.2 * s * k, z + dz], 0.035 * k, 0.026 * k, CREMA, CREMA, 5); m.tronco(x + dx, 0.18 * s * k, z + dz, 0.14 * s * k, 0.03, 0.1 * s * k, sombrero, 6); if (manchas) for (let i = 0; i < 4; i++) { const a = i * 1.57 + dx * 9; m.bola(x + dx + Math.cos(a) * 0.075 * s * k, 0.235 * s * k, z + dz + Math.sin(a) * 0.075 * s * k, 0.018 * s * k, manchas, 3); } } };
/** Pinito de altura, con nieve en las copas. */
const pinito = (m, x, z, s) => { const h = 0.95 * s; m.rollo([x, 0, z], [x, h * 0.4, z], 0.045 * s, 0.03 * s, '#4d3a2b', null, 6); for (let i = 0; i < 3; i++) { copa(m, x, h * (0.18 + i * 0.22), z, h * (0.3 - i * 0.07), h * 0.34, ['#29463f', '#31544a', '#3b6256'][i], i + x * 9); copa(m, x, h * (0.29 + i * 0.22), z, h * (0.17 - i * 0.045), h * 0.24, '#cfdbe6', i + 0.4 + x * 9); } };
const zarza = (m, x, z, s, tinte) => { for (let i = 0; i < 5; i++) { const a = i * 1.26 + x * 4; const l = (0.3 + suerte(x, z, i) * 0.25) * s; const c = [x + Math.cos(a) * l * 0.6, l * 0.95, z + Math.sin(a) * l * 0.6]; const p = [x + Math.cos(a + 0.5) * l * 1.25, l * 0.5, z + Math.sin(a + 0.5) * l * 1.25]; m.viga([x, 0, z], c, 0.045 * s, tinte, 0.03 * s); m.viga(c, p, 0.03 * s, tono(tinte, 1.2), 0.003); m.viga(c, [c[0], c[1] + 0.13 * s, c[2]], 0.022 * s, tono(tinte, 1.4), 0.002); } };
/** Árbol de pantano parado sobre sus raíces. */
const mangle = (m, x, z, s) => {
  const T = '#4a4234';
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + x; m.viga([x + Math.cos(a) * 0.36 * s, 0, z + Math.sin(a) * 0.36 * s], [x, 0.55 * s, z], 0.05 * s, tono(T, 0.8 + (i % 3) * 0.2), 0.07 * s); }
  const c = [x + 0.12 * s, 1.35 * s, z + 0.06 * s];
  m.rollo([x, 0.5 * s, z], c, 0.1 * s, 0.06 * s, T, null, 6);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + z; const p = [c[0] + Math.cos(a) * 0.42 * s, c[1] + 0.12 * s, c[2] + Math.sin(a) * 0.42 * s]; m.viga(c, p, 0.05 * s, T, 0.02); m.bola(p[0], p[1] + 0.05 * s, p[2], 0.3 * s, tono('#35604a', 0.85 + (i % 3) * 0.15), 5, 0.5); for (let k = 0; k < 2; k++) m.viga([p[0] + k * 0.12 * s, p[1], p[2]], [p[0] + k * 0.14 * s, p[1] - (0.35 + k * 0.2) * s, p[2]], 0.022 * s, '#5b8a5e', 0.002); }
};

// ---------- Piedras y restos ----------
const piedrita = (m, x, z, s, tinte) => { m.bola(x, 0.05 * s, z, 0.15 * s, tinte, 6, 0.75); m.bola(x + 0.17 * s, 0.02, z + 0.07 * s, 0.065 * s, tono(tinte, 0.9), 5, 0.8); };
/** Peñasco con lo que le crece encima: nieve, musgo o ceniza. */
const penasco = (m, x, z, s, tinte, encima) => { m.bola(x, 0.13 * s, z, 0.3 * s, tinte, 6, 0.85); m.bola(x + 0.27 * s, 0.07 * s, z + 0.1 * s, 0.17 * s, tono(tinte, 0.85), 5, 0.85); m.bola(x - 0.2 * s, 0.05 * s, z + 0.2 * s, 0.12 * s, tono(tinte, 1.12), 5, 0.8); m.bola(x - 0.02 * s, 0.27 * s, z - 0.02 * s, 0.21 * s, encima, 6, 0.55); };
const mojon = (m, x, z, s, tinte) => { let y = 0; for (let i = 0; i < 5; i++) { const r = (0.22 - i * 0.036) * s; m.bola(x + (suerte(x, z, i) - 0.5) * 0.06, y + r * 0.42, z + (suerte(x, z, i + 9) - 0.5) * 0.06, r, tono(tinte, 0.85 + (i % 3) * 0.14), 5, 0.5); y += r * 0.78; } };
/** Lajas clavadas en el piso, inclinadas para el mismo lado. */
const lajas = (m, x, z, s, tinte) => { for (let i = 0; i < 3; i++) { const [px, h, w] = [x + (i - 1) * 0.2 * s, (0.62 - Math.abs(i - 1) * 0.2) * s, (0.17 - i * 0.02) * s]; const pie = (y, k, c) => [[px - w * k + c, y, z - 0.055 * s], [px + w * k + c, y, z - 0.055 * s], [px + w * k * 0.9 + c, y, z + 0.055 * s], [px - w * k * 0.9 + c, y, z + 0.055 * s]]; m.prisma(pie(0, 1, 0), pie(h, 0.5, 0.12 * s), tono(tinte, 0.85 + i * 0.12), tono(tinte, 1.35)); } };
const cristales = (m, x, z, s, tinte) => { m.bola(x, 0.02, z, 0.17 * s, '#5b6070', 5, 0.4); for (let i = 0; i < 5; i++) { const a = i * 1.26 + x * 3; const k = i ? 0.55 + suerte(x, z, i) * 0.35 : 1; m.cristal(x + Math.cos(a) * 0.09 * s * Math.min(i, 1), 0, z + Math.sin(a) * 0.09 * s * Math.min(i, 1), 0.06 * s * k, 0.5 * s * k, tono(tinte, 0.85 + (i % 3) * 0.2), Math.cos(a) * 0.14 * s * Math.min(i, 1), Math.sin(a) * 0.14 * s * Math.min(i, 1)); } };
const tocon = (m, x, z, s) => { m.rollo([x, 0, z], [x, 0.22 * s, z], 0.17 * s, 0.14 * s, '#5d4a38', '#a98457'); for (let k = 0; k < 4; k++) m.viga([x, 0.06, z], [x + Math.cos(k * 1.6 + x) * 0.28 * s, 0, z + Math.sin(k * 1.6 + x) * 0.28 * s], 0.08 * s, '#4e3d2e', 0.02); };
/** Tronco caído, con musgo arriba y hongos al costado. */
const caido = (m, x, z, s, musgo) => { const a = suerte(x, z) * TAU; const [c, d] = [Math.cos(a) * 0.55 * s, Math.sin(a) * 0.55 * s]; m.rollo([x - c, 0.12 * s, z - d], [x + c, 0.1 * s, z + d], 0.14 * s, 0.11 * s, '#5a4534', '#a5815a', 6); for (let i = -1; i <= 1; i++) m.bola(x + c * i * 0.5, 0.21 * s, z + d * i * 0.5, 0.11 * s, tono(musgo, 0.9 + i * 0.12), 5, 0.4); m.viga([x + c * 0.2, 0.18 * s, z + d * 0.2], [x + c * 0.2 - d * 0.5, 0.42 * s, z + d * 0.2 + c * 0.5], 0.05 * s, '#4e3d2e', 0.01); for (const k of [-0.3, 0.1]) m.tronco(x + c * k - d * 0.27, 0.13 * s, z + d * k + c * 0.27, 0.07 * s, 0.02, 0.05 * s, '#d9a25c', 5); };
const huesos = (m, x, z, s) => { for (let k = 0; k < 4; k++) m.rollo([x - 0.15 * s + k * 0.1 * s, 0.02, z - 0.12], [x - 0.13 * s + k * 0.1 * s, 0.2 * s, z + 0.03], 0.02, 0.014, '#d8cfb4', '#d8cfb4', 6); m.bola(x + 0.32 * s, 0.09 * s, z, 0.1 * s, '#e2dac0', 8, 0.9); for (const l of [-1, 1]) m.bola(x + 0.4 * s, 0.1 * s, z + l * 0.04 * s, 0.026 * s, '#2a2226', 3); m.caja(x + 0.4 * s, 0, z, 0.11 * s, 0.055 * s, 0.1 * s, '#cfc5a8'); };
/** Columna rota de lo que hubo antes. */
const columna = (m, x, z, s, tinte) => { m.caja(x, 0, z, 0.42 * s, 0.1 * s, 0.42 * s, tono(tinte, 0.8)); m.tronco(x, 0.1 * s, z, 0.15 * s, 0.135 * s, (0.4 + suerte(x, z) * 0.55) * s, tinte, 8); m.rollo([x + 0.3 * s, 0.11 * s, z - 0.1 * s], [x + 0.62 * s, 0.11 * s, z + 0.18 * s], 0.13 * s, 0.12 * s, tono(tinte, 0.92), tono(tinte, 1.1), 8); };

// ---------- Lo que va al ras del piso ----------
/** Mancha despareja: nieve, musgo, barro. */
const mancha = (m, x, z, r, tinte, y = 0.014) => { const n = 9; const p = (i) => { const a = (i / n) * TAU; const k = r * (0.65 + suerte(x, z, i % n) * 0.5); return [x + Math.cos(a) * k, y, z + Math.sin(a) * k]; }; for (let i = 0; i < n; i++) m.tri([x, y + r * 0.05, z], p(i), p(i + 1), [tono(tinte, 1.12), tinte, tinte], [x, -9, z]); };
const nieve = (m, x, z, s) => { mancha(m, x, z, 0.5 * s, '#c3cedb'); m.bola(x + 0.12 * s, 0, z, 0.2 * s, '#d3dce6', 7, 0.28); };
const hojarasca = (m, x, z, s, tintes) => { for (let i = 0; i < 13; i++) { const [a, r, g] = [i * 2.4, (0.08 + suerte(x, z, i) * 0.42) * s, suerte(x, z, i + 20) * TAU]; const [px, pz, l] = [x + Math.cos(a) * r, z + Math.sin(a) * r, 0.075 * s]; const y = 0.016 + suerte(x, z, i + 40) * 0.03; m.tri([px + Math.cos(g) * l, y, pz + Math.sin(g) * l], [px + Math.cos(g + 2.4) * l * 0.7, y + 0.02, pz + Math.sin(g + 2.4) * l * 0.7], [px + Math.cos(g - 2.4) * l * 0.7, y, pz + Math.sin(g - 2.4) * l * 0.7], tintes[i % tintes.length], [px, -9, pz]); } };
const treboles = (m, x, z, s) => { for (let i = 0; i < 9; i++) { const [a, r] = [i * 2.4, (0.05 + suerte(x, z, i) * 0.3) * s]; const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r]; for (let k = 0; k < 3; k++) { const b = k * 2.09 + i; m.tri([px, 0.05, pz], [px + Math.cos(b - 0.5) * 0.06, 0.065, pz + Math.sin(b - 0.5) * 0.06], [px + Math.cos(b + 0.5) * 0.06, 0.065, pz + Math.sin(b + 0.5) * 0.06], tono('#5c9a52', 0.85 + (i % 3) * 0.15), [px, -9, pz]); } } };

/** Cristales del abismo: alumbran solos. */
const encendidos = (m, x, z, s) => { cristales(m, x, z, s * 1.2, '#6a4a90'); cristales(m.luces, x + 0.02, z, s, '#8a4cd0'); };

const OTONIO = ['#a4622c', '#c48a3a', '#8a4a26', '#b5762f'];
const con = (pieza, k, ...mas) => (m, x, z, s) => pieza(m, x, z, s * k, ...mas);
const veces = (n, pieza) => Array(n).fill(pieza);

/** Qué hay en cada zona. Casi nada se repite entre una y otra. Lo que está varias veces en la lista sale más seguido. */
export const ADORNOS_3D = {
  // Campo abierto: pasto alto, trigo, flores y cercos viejos.
  pradera: [
    ...veces(4, con(pasto, 1.4, '#79a35c', 12)), ...veces(3, con(pasto, 1.9, '#8fae62', 10)), ...veces(5, trigo), ...veces(3, amapolas), ...veces(2, treboles),
    con(flores, 1, '#d8c4ee'), con(flores, 1.1, '#f4e3a4'), con(flores, 1, '#9fc4f2'), con(girasoles, 0.9), con(arbusto, 1.2, '#4f7f42', '#d9503c'), cerca, con(roble, 0.85),
  ],
  // Selva cerrada y vieja: troncos, raíces, helechos, hongos y un colchón de hojas.
  bosque: [
    ...veces(6, con(hojarasca, 1.6, OTONIO)), ...veces(5, helechoAlto), ...veces(2, con(helechoAlto, 1.35, '#a08a3e')), ...veces(2, con(caido, 1.3, '#66803f')), con(arcoRaiz, 1.1), arcoRaiz,
    con(hongos, 1.2, '#c2452f', '#f4ead2'), con(hongos, 0.9, '#c99a58'), con(tocon, 1.2), con(seco, 1.2, '#4d3b30', '#b5692c'), con(gigante, 0.7), con(arbusto, 1.1, '#9a5a2c', '#e0b24a'),
  ],
  // Altura: roca partida, nieve, hielo y pinos chicos.
  montania: [
    ...veces(5, con(nieve, 1.3)), ...veces(4, con(aguja, 0.75)), ...veces(3, con(hielos, 0.9)), con(hielos, 1.5), ...veces(3, con(lajas, 1.2, '#69727f')), ...veces(2, con(piedrita, 1.7, '#7b828c')), ...veces(3, cojin),
    ...veces(3, con(pinito, 1.3)), con(pinito, 2), con(mojon, 1.2, '#848c98'), con(penasco, 1.4, '#737b87', '#d3dce6'),
  ],
  // Agua quieta: juncos, mangles, plantas de jarra y hongos que alumbran.
  pantano: [
    ...veces(5, con(junco, 1.1)), ...veces(4, (m, x, z, s) => mancha(m, x, z, 0.6 * s, '#33483a')), ...veces(2, con(mangle, 1.4)), con(mangle, 1.8), ...veces(2, hongoGigante), con(hongoGigante, 0.6),
    ...veces(3, jarras), ...veces(2, huevos), ...veces(2, con(helecho, 1.6, '#4c8f6a')), con(hongos, 1.2, '#5fa8b0', '#d8fbff'), con(caido, 1.1, '#4f8a5c'),
  ],
  // Tierra rota: piedras que flotan, costillas, ojos, tentáculos y grietas encendidas.
  abismo: [
    ...veces(4, con(grieta, 1.4)), ...veces(3, flotantes), ...veces(3, tentaculos), ...veces(3, ojosDeAbismo), con(costillas, 1.2), costillas, ...veces(3, con(zarza, 1.3, '#3a2a48')),
    ...veces(2, encendidos), con(columna, 1.3, '#7d7488'), con(lajas, 1.5, '#3f3450'),
  ],
  // Arena: dunas, cactus, piedra comida por el viento y restos.
  desierto: [
    ...veces(6, con(duna, 1.1)), con(duna, 1.6), ...veces(3, cactus), ...veces(2, nopal), ...veces(3, con(matorral, 0.9)), ...veces(2, arenisca), con(arenisca, 1.7), calavera, vasijas, ...veces(2, con(piedrita, 1.3, '#b98a5c')), con(pasto, 1.1, '#b09a58', 6),
  ],
};
/** Lo que crece pegado al agua. */
export const ORILLA_3D = {
  pradera: [junco, con(pasto, 1.6, '#6b9653', 10), con(piedrita, 1.3, '#8b9196')], bosque: [helechoAlto, con(piedrita, 1.4, '#75695a'), con(hongos, 1, '#c99a58')],
  montania: [con(hielos, 0.8), con(piedrita, 1.8, '#7b828c'), nieve], pantano: [junco, nenufares, nenufares, con(helecho, 1.4, '#4c8f6a')], abismo: [tentaculos, encendidos], desierto: [palmera, con(junco, 0.9), con(pasto, 1.5, '#7f9a4c', 10)],
};
/** Lo que crece arriba de los montes, que nadie pisa: es lo que se ve de lejos. */
export const CIMA_3D = {
  pradera: [con(roble, 1.15), con(arbusto, 1.6, '#5c8c49'), con(pasto, 2, '#8fae62', 12)], bosque: [gigante, con(gigante, 0.8), con(helechoAlto, 1.4)], montania: [con(pinito, 2), con(aguja, 1.1), con(hielos, 1.4)],
  pantano: [con(mangle, 1.7), con(hongoGigante, 1.1), con(helecho, 1.8, '#4c8f6a')], abismo: [con(encendidos, 1.8), con(flotantes, 1.3), con(zarza, 1.8, '#3a2a48')], desierto: [con(matorral, 1.1), con(arenisca, 1.2), cactus],
};
/** El árbol que da madera en cada zona. */
export const ARBOL_3D = {
  pradera: (m) => { roble(m, 0, 0.08, 1); roble(m, -0.32, -0.26, 0.6); }, bosque: (m) => { gigante(m, 0, 0, 0.62); seco(m, 0.36, 0.3, 0.8, '#4d3b30', '#c8963e'); }, montania: (m) => { pinito(m, 0, 0.1, 1.9); pinito(m, -0.33, -0.2, 1.3); pinito(m, 0.33, -0.18, 1.45); },
  pantano: (m) => { mangle(m, 0, 0, 1.25); mangle(m, 0.32, -0.3, 0.7); }, abismo: (m) => { seco(m, 0, 0, 1.6, '#332a3a', '#8a3c9a'); seco(m, -0.3, 0.25, 0.9, '#2a2230'); }, desierto: (m) => { palmera(m, 0, 0, 1.1); palmera(m, -0.25, 0.25, 0.75); },
};
