// Los lugares donde pasan los dibujos de la historia: el claro del bosque, el valle, el llano de noche y la cárcel. Cada uno tiene fondo, medio y
// frente; `vivaz` les pone la cámara que respira y lo que se cruza por delante, y con eso la escena gana hondura.
import { ahora, azar, guardado, humo, luz, mata, mecido, temblor } from './escena-piezas.js';

const TAU = Math.PI * 2;
const { sin, cos, abs, PI, floor, round } = Math;
export const mezclar = (a, b, k) => `rgb(${a.map((v, i) => round(v + (b[i] - v) * k)).join(',')})`;
const alto = (s) => s.abajo - s.arriba;
/** Lo quieto de un lugar, guardado para este tamaño de dibujo. (0, 0) sigue siendo el centro. */
const quieto = (c, s, clave, pintar) => guardado(c, `${clave}-${round(s.ancho)}-${round(alto(s))}`, s.ancho * 2, alto(s), s.ancho, -s.arriba, pintar, 2);

/** Lo que cambia con la hora: se guarda de día y de noche, y se funde uno en otro según `n`. `poner(clave, pintar)` lo guarda y lo dibuja. */
function segunLaHora(c, n, clave, poner, pintar) {
  if (n < 1) poner(`${clave}-dia`, (k) => pintar(k, 0));
  if (n > 0) { c.save(); c.globalAlpha *= n; poner(`${clave}-noche`, (k) => pintar(k, 1)); c.restore(); }
}

/** Niebla baja que cruza despacio. */
export function bruma(c, s, y, rgb, alfa) {
  const t = ahora();
  for (let i = 0; i < 4; i++) {
    const r = s.ancho * (0.55 + azar(i + 3) * 0.3); const x = (((azar(i) + t * (0.008 + i * 0.004)) % 1) * 2 - 1) * (s.ancho + r);
    c.save(); c.translate(x, y + azar(i + 9) * 34); c.scale(1, 0.16);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${rgb},${alfa})`); g.addColorStop(0.5, `rgba(${rgb},${alfa * 0.45})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
  }
}

/** El claro del bosque visto de arriba: tierra pisada, hojas, piedritas y pasto que se mece. Lo de abajo está más cerca y es más grande. */
export function suelo(c, s) {
  const cerca = (y) => 0.65 + ((y - s.arriba) / alto(s)) * 0.6;
  quieto(c, s, 'claro', (k) => {
    const g = k.createLinearGradient(0, s.arriba, 0, s.abajo); g.addColorStop(0, '#1e3230'); g.addColorStop(0.5, '#2a4034'); g.addColorStop(1, '#33492f');
    k.fillStyle = g; k.fillRect(-s.ancho, s.arriba, s.ancho * 2, alto(s));
    const cuanto = s.ancho * alto(s) / 90000; // la misma tupidez en cualquier tamaño
    const lugar = (i) => { const y = s.arriba + azar(i + 0.5) * alto(s); return [(azar(i) - 0.5) * s.ancho * 2, y, cerca(y)]; };
    for (let i = 0; i < 46 * cuanto; i++) { const [x, y, z] = lugar(i); const r = (26 + azar(i + 60) * 50) * z; k.save(); k.translate(x, y); k.scale(1, 0.42); const m = k.createRadialGradient(0, 0, 0, 0, 0, r); const color = ['74,104,66', '20,34,32', '86,72,48'][i % 3]; m.addColorStop(0, `rgba(${color},.42)`); m.addColorStop(1, `rgba(${color},0)`); k.fillStyle = m; k.fillRect(-r, -r, r * 2, r * 2); k.restore(); }
    for (let i = 0; i < 420 * cuanto; i++) { const [x, y, z] = lugar(i + 700); k.strokeStyle = ['#4d7350', '#3a5b42', '#1c302a', '#5d7d4c'][i % 4]; k.globalAlpha = 0.75; k.lineWidth = 1.1 * z; k.beginPath(); for (const d of [-2, 0, 2.2]) { k.moveTo(x + d * 0.5 * z, y); k.lineTo(x + d * 1.4 * z, y - (3.5 + azar(i + d) * 3) * z); } k.stroke(); }
    for (let i = 0; i < 46 * cuanto; i++) { const [x, y, z] = lugar(i + 1500); const r = (1.6 + azar(i + 5) * 2.6) * z; k.globalAlpha = 1; k.fillStyle = '#14201c'; k.beginPath(); k.ellipse(x + 1, y + r * 0.5, r * 1.2, r * 0.7, 0, 0, TAU); k.fill(); k.fillStyle = '#6c7a76'; k.beginPath(); k.ellipse(x, y, r, r * 0.72, 0, 0, TAU); k.fill(); k.fillStyle = '#9fada6'; k.beginPath(); k.ellipse(x - r * 0.3, y - r * 0.25, r * 0.45, r * 0.26, 0, 0, TAU); k.fill(); }
    for (let i = 0; i < 40 * cuanto; i++) { const [x, y, z] = lugar(i + 2100); k.save(); k.translate(x, y); k.rotate(azar(i) * 6); k.fillStyle = ['#7a5a30', '#8d4a2a', '#5a5a34'][i % 3]; k.beginPath(); k.ellipse(0, 0, 3.2 * z, 1.4 * z, 0, 0, TAU); k.fill(); k.restore(); }
    for (let i = 0; i < 9 * cuanto; i++) { const [x, y, z] = lugar(i + 2600); for (const [d, h] of [[0, 6], [5, 4]]) { k.fillStyle = '#d8cdb4'; k.fillRect(x + d * z - 1 * z, y - h * z, 2 * z, h * z); k.fillStyle = '#b8472e'; k.beginPath(); k.ellipse(x + d * z, y - h * z, 3.4 * z, 2.6 * z, 0, PI, 0); k.fill(); } } // hongos
  });
  for (let i = 0; i < 30; i++) { const y = s.arriba + azar(i + 40) * alto(s); mata(c, (azar(i + 11) - 0.5) * s.ancho * 2, y, cerca(y) * 0.85); }
}

const cumbre = (x, y, k, a) => y + sin(x * k + y) * a + sin(x * k * 2.7 + y * 3) * a * 0.18;
function cerros(c, s, n) {
  [[16, 40, [150, 178, 178], [13, 17, 31], 0.008, 0], [40, 28, [122, 158, 128], [10, 14, 25], 0.012, 15], [64, 20, [90, 136, 92], [8, 11, 20], 0.017, 11], [94, 11, [62, 106, 66], [6, 9, 15], 0.026, 0]].forEach(([y, a, dia, noche, k, pinos], capa) => {
    const color = mezclar(dia, noche, n);
    const f = (x) => cumbre(x, y, k, a);
    c.fillStyle = color;
    if (pinos) for (let i = 0; i < pinos * 3; i++) { const x = (azar(i + capa * 60) - 0.5) * s.ancho * 2.1; const h = (7 + azar(i + 9) * 8) * (0.7 + capa * 0.3); c.fillStyle = mezclar(dia.map((v) => v * 0.72), noche.map((v) => v * 0.8), n); c.beginPath(); c.moveTo(x - h * 0.32, f(x) + 2); c.lineTo(x, f(x) - h); c.lineTo(x + h * 0.32, f(x) + 2); c.fill(); }
    const g = c.createLinearGradient(0, y - a, 0, y + 70); g.addColorStop(0, mezclar(dia.map((v) => v * 1.12), noche.map((v) => v * 1.25), n)); g.addColorStop(1, mezclar(dia.map((v) => v * 0.72), noche.map((v) => v * 0.7), n));
    c.fillStyle = g; c.beginPath(); c.moveTo(-s.ancho - 14, s.abajo + 9); for (let x = -s.ancho - 14; x <= s.ancho + 14; x += 8) c.lineTo(x, f(x)); c.lineTo(s.ancho + 14, s.abajo + 9); c.fill();
    if (capa === 2) for (let i = 0; i < 7; i++) { c.strokeStyle = mezclar([176, 178, 96], [14, 17, 24], n); c.globalAlpha = 0.5; c.lineWidth = 2; c.beginPath(); for (let j = 0; j < 9; j++) { const x = -s.ancho * 0.96 + i * 9 + j * 8; c.lineTo(x, f(x) + 9 + j * 2.4); } c.stroke(); c.globalAlpha = 1; } // un sembrado
  });
}
/** El cielo y los cerros. `n`: 0 es de día y 1 es noche cerrada. `astro` pinta el sol, que va detrás de los cerros. */
export function valle(c, s, n, astro) {
  const t = ahora();
  const cielo = c.createLinearGradient(0, s.arriba, 0, 100);
  for (const [k, dia, noche] of [[0, [70, 128, 178], [3, 5, 11]], [0.55, [156, 192, 202], [6, 9, 19]], [1, [255, 214, 150], [14, 16, 30]]]) cielo.addColorStop(k, mezclar(dia, noche, n));
  c.fillStyle = cielo; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, alto(s));
  astro?.();
  for (let i = 0; i < 6; i++) { // nubes
    const w = 44 + azar(i) * 46; const x = (((azar(i + 5) + t * (0.004 + azar(i) * 0.004)) % 1) * 2 - 1) * (s.ancho + w); const y = s.arriba + 22 + azar(i + 21) * 78;
    c.fillStyle = mezclar([255, 248, 232], [16, 19, 34], n); c.globalAlpha = 0.5; c.beginPath(); for (let j = 0; j < 5; j++) c.ellipse(x + (j - 2) * w * 0.32, y - sin(j * 0.8) * w * 0.12, w * 0.3, w * (0.09 + sin((j / 4) * PI) * 0.1), 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
  segunLaHora(c, n, 'cerros', (clave, pintar) => quieto(c, s, clave, pintar), (k, hora) => cerros(k, s, hora));
  if (n < 0.6) for (let i = 0; i < 5; i++) { const x = (((azar(i) * 0.3 + t * 0.018) % 1) * 2 - 1) * s.ancho * 1.1 + i * 13; const y = s.arriba + 52 + (i % 3) * 9 + sin(t + i) * 4; const ala = sin(t * 7 + i * 2) * 3; c.strokeStyle = `rgba(40,46,60,${0.8 - n})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 6, y - ala); c.quadraticCurveTo(x - 2, y - 2, x, y); c.quadraticCurveTo(x + 2, y - 2, x + 6, y - ala); c.stroke(); }
  bruma(c, s, 46, mezclar([255, 240, 214], [70, 84, 130], n).slice(4, -1), 0.1);
}
/** Una casa del valle, con su costado en sombra, sus tejas y su chimenea. */
export function casa(c, x, y, n, prendida) {
  c.save(); c.translate(x, y);
  segunLaHora(c, n, 'casa', (clave, pintar) => guardado(c, clave, 48, 48, 24, 36, pintar, 4), casita);
  if (prendida) { luz(c, 2, -4, 30 * temblor(x), '255,170,70', 0.75); luz(c, 2, 8, 16, '255,170,70', 0.3); c.fillStyle = '#ffe0a0'; for (const [a, b] of [[-0.4, -3.4], [2.500, -3.4], [-0.4, -0.5], [2.500, -0.5]]) c.fillRect(a, b, 2, 2); }
  c.restore();
  if (n < 0.5 || prendida) humo(c, x + 8.500, y - 32, 0.8, n < 0.5 ? '240,240,240' : '90,98,124');
}
function casita(c, n) {
  const de = (dia, noche) => mezclar(dia, noche, n);
  c.fillStyle = de([48, 84, 54], [4, 6, 11]); c.beginPath(); c.ellipse(3, 5, 23, 4.5, 0, 0, TAU); c.fill();
  c.fillStyle = de([128, 112, 104], [10, 11, 18]); c.fillRect(6, -31, 5, 13); // chimenea
  c.fillStyle = de([232, 212, 176], [17, 18, 28]); c.fillRect(-13, -15, 20, 20);
  c.fillStyle = de([180, 154, 122], [11, 12, 20]); c.fillRect(7, -15, 8, 20);
  c.strokeStyle = de([122, 88, 60], [7, 8, 14]); c.lineWidth = 1.4; c.beginPath(); c.moveTo(-13, -15); c.lineTo(-13, 5); c.moveTo(7, -15); c.lineTo(7, 5); c.moveTo(-13, -6); c.lineTo(7, -6); c.stroke();
  c.fillStyle = de([188, 82, 54], [13, 11, 19]); c.beginPath(); c.moveTo(-17, -13); c.lineTo(-4, -29); c.lineTo(8, -13); c.fill();
  c.fillStyle = de([140, 56, 42], [8, 8, 14]); c.beginPath(); c.moveTo(-4, -29); c.lineTo(9, -27); c.lineTo(19, -13); c.lineTo(8, -13); c.fill();
  c.strokeStyle = de([108, 40, 32], [5, 5, 10]); c.lineWidth = 0.8; c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(-4 - i * 3.2, -29 + i * 4); c.lineTo(-4 + i * 3, -29 + i * 4); } c.stroke();
  c.fillStyle = de([92, 58, 38], [6, 6, 11]); c.fillRect(-10, -3, 6, 8);
  c.fillStyle = de([92, 128, 146], [6, 8, 15]); c.fillRect(-1, -4, 6, 6); c.strokeStyle = de([92, 58, 38], [5, 5, 9]); c.lineWidth = 0.9; c.strokeRect(-1, -4, 6, 6); c.beginPath(); c.moveTo(2, -4); c.lineTo(2, 2); c.moveTo(-1, -1); c.lineTo(5, -1); c.stroke();
}

/** El sol: una bola con volumen y rayos que giran despacio. `vivo`: cuánto arde. */
export function sol(c, x, y, r, [claro, borde], vivo) {
  if (vivo > 0) { const t = ahora(); c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const largo = r * (3.4 + sin(t * 0.7 + i * 2.3) * 0.9); c.save(); c.rotate((i / 14) * TAU + t * 0.03); const g = c.createLinearGradient(0, 0, largo, 0); g.addColorStop(0.2, `rgba(255,214,130,${0.2 * vivo})`); g.addColorStop(1, 'rgba(255,214,130,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(largo, -r * 0.42); c.lineTo(largo, r * 0.42); c.fill(); c.restore(); } c.restore(); }
  const g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, claro); g.addColorStop(0.7, claro); g.addColorStop(1, borde);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
/** La casa de quien recibió la carta, de cerca: entramado, tejas, puerta con su cerradura, ventana, cerco y farolito. `prendida`: 0 a 1. */
export function casaGrande(c, n, prendida) {
  const poner = (clave, pintar) => guardado(c, clave, 250, 190, -40, 85, pintar);
  segunLaHora(c, n, 'casa-grande', poner, fachada);
  if (prendida) {
    luz(c, 168, 30, 84 * temblor(5), '255,170,80', 0.55 * prendida); luz(c, 108, 92, 60 * temblor(5), '255,170,80', 0.35 * prendida);
    c.save(); c.globalAlpha *= prendida; poner('casa-grande-luz', adentro); c.restore();
  }
  humo(c, 176, -76, 1.2, n < 0.6 ? '226,226,232' : '96,104,132');
}
/** La luz de adentro, que se ve por la ventana y por la puerta entornada. */
function adentro(c) {
  c.fillStyle = '#ffce7c'; c.fillRect(111.5, 29, 13.5, 57);
  c.fillStyle = '#ffdc92'; for (const [x, y] of [[155, 17], [169.4, 17], [155, 31.4], [169.4, 31.4]]) c.fillRect(x, y, x < 160 ? 12 : 11.6, y < 20 ? 12 : 11.6);
  c.fillStyle = 'rgba(120,60,30,.35)'; for (const [a, b] of [[155, 162], [181, 174]]) { c.beginPath(); c.moveTo(a, 17); c.quadraticCurveTo(b, 30, a, 43); c.fill(); }
}
function fachada(c, n) {
  const de = (dia, noche = dia.map((v) => v * 0.13)) => mezclar(dia, noche, n);
  const caja = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  c.fillStyle = 'rgba(4,10,8,.35)'; c.beginPath(); c.ellipse(140, 88, 84, 9, 0, 0, TAU); c.fill();
  caja(de([126, 112, 106]), 168, -70, 16, 40); caja(de([92, 80, 78]), 178, -70, 6, 40); caja(de([148, 132, 122]), 165, -74, 22, 6);
  const pared = c.createLinearGradient(76, 0, 192, 0); pared.addColorStop(0, de([226, 204, 166])); pared.addColorStop(1, de([164, 138, 108])); c.fillStyle = pared; c.fillRect(76, -6, 116, 92);
  for (let i = 0; i < 22; i++) caja(de([134, 110, 84]), 82 + azar(i) * 100, 2 + azar(i + 30) * 66, 5 + azar(i + 8) * 7, 1.1);
  for (const [x, y, w, h] of [[76, -6, 5, 92], [187, -6, 5, 92], [76, 6, 116, 4.5], [134, 6, 5, 80], [139, 52, 48, 4]]) { caja(de([104, 68, 44]), x, y, w, h); caja(de([146, 102, 66]), x, y, w > h ? w : 1.5, w > h ? 1.3 : h); }
  for (let i = 0; i < 9; i++) { c.fillStyle = de([[122, 118, 122], [98, 95, 102], [138, 132, 130]][i % 3]); c.beginPath(); c.roundRect(76 + i * 13, 76 + (i % 2) * 1.5, 12, 11, 3); c.fill(); }
  c.save(); c.beginPath(); c.moveTo(134, -76); c.lineTo(214, 0); c.lineTo(214, 9); c.lineTo(54, 9); c.lineTo(54, 0); c.closePath(); c.clip();
  for (let f = 0; f < 7; f++) { const [a, b] = [f / 7, (f + 1) / 7]; const y = -66 + b * 68; const w = 20 + b * 66; for (let i = 0; i < 5 + f * 2; i++) { const paso = (w * 2) / (5 + f * 2); const v = azar(f * 20 + i) * 30; c.fillStyle = de([170 + v - f * 4, 70 + v * 0.6, 48 + v * 0.4]); c.strokeStyle = de([92, 34, 28], [6, 5, 9]); c.lineWidth = 1; c.beginPath(); c.roundRect(134 - w + i * paso, -66 + a * 68, paso, y + 66 - a * 68 + 2, [0, 0, 5, 5]); c.fill(); c.stroke(); } }
  c.restore(); c.strokeStyle = de([92, 34, 28], [6, 5, 9]); c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(55, 3); c.lineTo(134, -75); c.lineTo(213, 3); c.stroke();
  caja('rgba(0,0,0,.28)', 81, 2, 106, 5); caja(de([116, 74, 46]), 129, -78, 10, 6);
  // La puerta entornada y la ventana.
  caja(de([84, 52, 34]), 89, 23, 40, 63); caja('#1a1214', 93, 27, 32, 59);
  c.fillStyle = de([134, 84, 50]); c.beginPath(); c.moveTo(93, 27); c.lineTo(111, 31); c.lineTo(111, 88); c.lineTo(93, 86); c.fill(); c.strokeStyle = de([78, 46, 28]); c.lineWidth = 1.2; c.beginPath(); for (const x of [99, 105]) { c.moveTo(x, 28 + (x - 93) * 0.22); c.lineTo(x, 87); } c.stroke(); caja(de([226, 178, 84]), 107, 57, 2.5, 4);
  caja(de([84, 52, 34]), 152, 14, 32, 32); caja('#181a28', 155, 17, 26, 26); caja(de([84, 52, 34]), 167, 17, 2.4, 26); caja(de([84, 52, 34]), 155, 29, 26, 2.4);
  caja(de([116, 74, 46]), 150, 46, 36, 5); for (let i = 0; i < 5; i++) { caja(de([70, 120, 66]), 153 + i * 7, 40, 2, 6); c.fillStyle = de([[214, 84, 70], [240, 196, 90]][i % 2]); c.beginPath(); c.arc(154 + i * 7, 39 + (i % 2) * 2, 2.6, 0, TAU); c.fill(); }
  for (let i = 0; i < 6; i++) { const x = 202 + i * 13; caja(de([150, 112, 74]), x, 62, 5, 27); caja(de([102, 72, 48]), x + 3.5, 62, 1.5, 27); if (i < 5) { caja(de([134, 98, 64]), x, 68, 14, 3.5); caja(de([134, 98, 64]), x, 78, 14, 3.5); } }
}

export function cielo(c, s, arriba = '#0b1022', abajo = '#04050a') {
  const g = c.createLinearGradient(0, s.arriba, 0, s.abajo);
  g.addColorStop(0, arriba); g.addColorStop(1, abajo);
  c.fillStyle = g; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, alto(s));
}
/** El llano de noche: cerros lejanos, un bosque seco más cerca y niebla entre los dos. `rgb`: el color del aire. */
export function noche(c, s, arriba, abajo, rgb = '96,120,200') {
  cielo(c, s, arriba, abajo);
  quieto(c, s, `cerros-${rgb}`, (k) => {
    [[8, 34, 0.009, 0.075], [38, 20, 0.015, 0.06]].forEach(([y, a, f, alfa]) => { const g = k.createLinearGradient(0, y - a, 0, y + 80); g.addColorStop(0, `rgba(${rgb},${alfa * 1.7})`); g.addColorStop(1, `rgba(${rgb},0)`); k.fillStyle = g; k.beginPath(); k.moveTo(-s.ancho, s.abajo); for (let x = -s.ancho; x <= s.ancho; x += 7) k.lineTo(x, cumbre(x, y, f, a) - azar(floor(x / 21) + y) * 9); k.lineTo(s.ancho, s.abajo); k.fill(); });
    for (let i = 0; i < 15; i++) seco(k, -s.ancho + ((i + azar(i)) / 15) * s.ancho * 2, 80, 34 + azar(i + 30) * 46, i, 'rgba(3,4,10,.72)');
  });
  bruma(c, s, 44, rgb, 0.13);
}
/** Un árbol sin hojas, de silueta. */
function seco(c, x, y, h, i, color) {
  c.strokeStyle = color; c.lineCap = 'round';
  const rama = (x0, y0, a, largo, grosor) => { const [x1, y1] = [x0 + sin(a) * largo, y0 - cos(a) * largo]; c.lineWidth = grosor; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + sin(a) * largo * 0.5 + 2, y0 - cos(a) * largo * 0.4, x1, y1); c.stroke(); if (grosor > 1) for (const d of [-0.5, 0.42]) rama(x1, y1, a + d + (azar(i + grosor + d) - 0.5) * 0.5, largo * 0.62, grosor * 0.6); };
  rama(x, y, (azar(i) - 0.5) * 0.25, h * 0.45, h * 0.075);
}
/** El piso de una escena vista de costado: el borde con luz de luna, piedras, grietas y pasto seco. */
export function piso(c, s, y, color) {
  const f = (x) => y + sin(x * 0.013 + y) * 7;
  quieto(c, s, `piso-${y}-${color}`, (k) => {
    k.beginPath(); k.moveTo(-s.ancho, s.abajo); for (let x = -s.ancho; x <= s.ancho + 7; x += 7) k.lineTo(x, f(x)); k.lineTo(s.ancho, s.abajo); k.fillStyle = color; k.fill();
    const g = k.createLinearGradient(0, y - 8, 0, s.abajo); g.addColorStop(0, 'rgba(160,180,240,.13)'); g.addColorStop(0.25, 'rgba(120,140,210,.05)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); k.fillStyle = g; k.fill();
    k.strokeStyle = 'rgba(170,190,250,.2)'; k.lineWidth = 1.2; k.beginPath(); for (let x = -s.ancho; x <= s.ancho + 7; x += 7) k.lineTo(x, f(x)); k.stroke();
    for (let i = 0; i < 44; i++) { const x = (azar(i + 2) - 0.5) * s.ancho * 2; const d = azar(i + 70); const py = f(x) + 4 + d * (s.abajo - y); const r = (1.5 + azar(i) * 3.4) * (0.6 + d); k.fillStyle = 'rgba(0,0,0,.45)'; k.beginPath(); k.ellipse(x + 1, py + r * 0.5, r * 1.5, r * 0.6, 0, 0, TAU); k.fill(); k.fillStyle = `rgba(110,122,164,${0.2 + azar(i + 4) * 0.2})`; k.beginPath(); k.ellipse(x, py, r * 1.2, r * 0.75, 0, PI, 0); k.fill(); }
    k.strokeStyle = 'rgba(0,0,0,.4)'; k.lineWidth = 1.3; for (let i = 0; i < 12; i++) { let [x, py] = [(azar(i + 200) - 0.5) * s.ancho * 2, y + 14 + azar(i + 230) * 40]; k.beginPath(); k.moveTo(x, py); for (let j = 0; j < 4; j++) { x += 6 + azar(i * 5 + j) * 9; py += (azar(i * 7 + j) - 0.5) * 7; k.lineTo(x, py); } k.stroke(); }
  });
  for (let i = 0; i < 20; i++) { const x = (azar(i + 31) - 0.5) * s.ancho * 2; mata(c, x, f(x) + 2 + azar(i + 5) * 34, 0.75 + azar(i) * 0.4, ['rgba(120,134,180,.45)', 'rgba(40,48,78,.9)']); }
}

function cadena(c, x, y, eslabones, tam, color, i) {
  const a = sin(ahora() * 0.9 + i) * 0.05;
  c.save(); c.translate(x, y); c.lineWidth = 2.2 * tam; c.strokeStyle = color;
  for (let n = 0; n < eslabones; n++) { c.rotate(a * 0.35); c.beginPath(); c.ellipse(0, 5 * tam, (n % 2 ? 1.1 : 3) * tam, 5 * tam, 0, 0, TAU); c.stroke(); c.translate(0, 8 * tam); }
  c.beginPath(); c.arc(0, 6 * tam, 6 * tam, 0.5, TAU - 0.9); c.stroke(); c.restore(); // el grillete, abierto
}
/** Un cuarto de la cárcel: pared de bloques gastados, columnas, piso de losas, cadenas que se hamacan y una gotera. */
export function carcel(c, s) {
  const Y = 62;
  quieto(c, s, 'carcel', (k) => {
    cielo(k, s, '#1a1826', '#0d0b14');
    for (let y = Y - 26, f = 0; y > s.arriba - 26; y -= 26, f++) for (let x = -s.ancho - (f % 2) * 27, n = 0; x < s.ancho; x += 54, n++) {
      const v = azar(f * 31 + n); const w = 51; const hueco = v > 0.985;
      k.fillStyle = hueco ? '#08070d' : `rgb(${round(30 + v * 16)},${round(28 + v * 15)},${round(43 + v * 18)})`; k.beginPath(); k.roundRect(x + 1.5, y + 1.5, w, 23, 2.5); k.fill();
      if (hueco) continue;
      k.fillStyle = 'rgba(190,190,235,.09)'; k.fillRect(x + 3, y + 2, w - 4, 2); k.fillStyle = 'rgba(0,0,0,.28)'; k.fillRect(x + 3, y + 20, w - 3, 4.500);
      if (v < 0.24) { k.strokeStyle = 'rgba(0,0,0,.5)'; k.lineWidth = 1.2; k.beginPath(); k.moveTo(x + 12 + v * 60, y + 2); k.lineTo(x + 18 + v * 50, y + 10); k.lineTo(x + 13 + v * 70, y + 16); k.lineTo(x + 20 + v * 60, y + 23); k.stroke(); }
      if (v > 0.8) { k.fillStyle = 'rgba(70,92,78,.2)'; for (let j = 0; j < 7; j++) { k.beginPath(); k.ellipse(x + 5 + j * 7, y + 22, 5, 1.5 + azar(j * 3 + n + f) * 7, 0, 0, TAU); k.fill(); } } // musgo
    }
    const g = k.createLinearGradient(0, Y, 0, s.abajo); g.addColorStop(0, '#13101a'); g.addColorStop(1, '#251f2c'); k.fillStyle = g; k.fillRect(-s.ancho, Y, s.ancho * 2, s.abajo - Y);
    const filas = [0, 0.14, 0.36, 0.66, 1.05]; const X = (i, q) => i * (40 + q * 52); // las losas se agrandan hacia uno
    for (let r = 0; r < 4; r++) for (let i = -12; i < 12; i++) { const [a, b] = [filas[r], filas[r + 1]]; const [ya, yb] = [a, b].map((q) => Y + q * (s.abajo - Y)); const v = azar(r * 40 + i + 90); k.fillStyle = `rgba(${v > 0.5 ? '150,140,190' : '0,0,0'},${abs(v - 0.5) * 0.24})`; k.strokeStyle = 'rgba(0,0,0,.5)'; k.lineWidth = 1.6; k.beginPath(); k.moveTo(X(i, a), ya); k.lineTo(X(i + 1, a), ya); k.lineTo(X(i + 1, b), yb); k.lineTo(X(i, b), yb); k.closePath(); k.fill(); k.stroke(); k.strokeStyle = 'rgba(180,176,226,.1)'; k.lineWidth = 1; k.beginPath(); k.moveTo(X(i, a) + 1, ya + 1.5); k.lineTo(X(i + 1, a) - 1, ya + 1.5); k.stroke(); }
    const pie = k.createLinearGradient(0, Y - 16, 0, Y + 14); pie.addColorStop(0, 'rgba(0,0,0,0)'); pie.addColorStop(0.55, 'rgba(0,0,0,.55)'); pie.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = pie; k.fillRect(-s.ancho, Y - 16, s.ancho * 2, 30);
    for (const l of [-1, 1]) { // una columna de cada lado
      const x = l * (s.ancho - 26); const m = k.createLinearGradient(x - 20, 0, x + 20, 0); m.addColorStop(0, l > 0 ? '#4a455c' : '#12101a'); m.addColorStop(0.35, '#332f42'); m.addColorStop(1, l > 0 ? '#12101a' : '#4a455c');
      k.fillStyle = m; k.fillRect(x - 18, s.arriba, 36, Y + 10 - s.arriba); k.fillRect(x - 25, Y + 2, 50, 14); k.fillRect(x - 25, s.arriba, 50, 16); k.strokeStyle = 'rgba(0,0,0,.6)'; k.lineWidth = 1.6; k.strokeRect(x - 25, Y + 2, 50, 14); k.beginPath(); for (let y = s.arriba + 16; y < Y; y += 34) { k.moveTo(x - 18, y); k.lineTo(x + 18, y); } k.stroke();
    }
    for (let i = 0; i < 14; i++) { const x = (azar(i + 300) - 0.5) * s.ancho * 1.9; const r = 2 + azar(i) * 4; k.fillStyle = '#3b3648'; k.beginPath(); k.moveTo(x - r, Y + 10 + i); k.lineTo(x - r * 0.4, Y + 10 + i - r); k.lineTo(x + r, Y + 9 + i - r * 0.4); k.lineTo(x + r * 1.1, Y + 10 + i); k.fill(); } // cascotes
  });
  [-0.62, 0.5, 0.74].forEach((q, i) => cadena(c, q * s.ancho, s.arriba - 4, 5 + ((i * 3) % 4), 0.9, '#565166', i * 2));
  const v = (ahora() * 0.55) % 1; const [gx, gy] = [s.ancho * 0.34, Y + 34]; // la gotera
  if (v < 0.45) { c.fillStyle = 'rgba(180,200,255,.7)'; c.beginPath(); c.ellipse(gx, s.arriba + (v / 0.45) ** 2 * (gy - s.arriba), 1.1, 3.4, 0, 0, TAU); c.fill(); }
  else { c.strokeStyle = `rgba(180,200,255,${(1 - v) * 0.9})`; c.lineWidth = 1.1; c.beginPath(); c.ellipse(gx, gy, (v - 0.45) * 34, (v - 0.45) * 11, 0, 0, TAU); c.stroke(); }
  bruma(c, s, Y + 18, '120,110,170', 0.09);
}

// Lo que se cruza bien adelante, casi negro y sin foco: se corre más que el resto, y eso da la distancia.
const FRENTE = {
  bosque(c, s, corre) {
    for (const l of [-1, 1]) {
      const x = l * s.ancho + corre;
      for (let i = 0; i < 11; i++) mecido(c, x - l * i * 11, s.abajo + 8, 1, 0.1, (k) => { const h = 62 - i * 4 + azar(i + l) * 20; k.fillStyle = i % 2 ? '#03060a' : '#060c0f'; k.beginPath(); k.moveTo(-5, 0); k.quadraticCurveTo(-l * 3, -h * 0.6, -l * (8 + azar(i) * 14), -h); k.quadraticCurveTo(4, -h * 0.5, 6, 0); k.fill(); });
      mecido(c, x + l * 12, s.arriba - 10, 1, 0.05, (k) => { // una rama que cuelga
        k.strokeStyle = '#04070a'; k.lineWidth = 5; k.lineCap = 'round'; k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(-l * 50, 12, -l * 98, 34); k.stroke(); k.fillStyle = '#04080a';
        for (let i = 0; i < 9; i++) { const q = i / 9; k.save(); k.translate(-l * (14 + q * 84), 4 + q * q * 28); k.rotate(l * (0.4 + azar(i) * 0.7)); k.beginPath(); k.moveTo(-4, 0); k.quadraticCurveTo(-7, 14, 0, 26 - q * 8); k.quadraticCurveTo(7, 14, 4, 0); k.fill(); k.restore(); }
      });
    }
  },
  llano(c, s, corre, tono = '#020309') {
    for (const l of [-1, 1]) for (let i = 0; i < 12; i++) mecido(c, l * (s.ancho - i * 10) + corre, s.abajo + 6, 1, 0.13, (k) => { const h = 46 - i * 3 + azar(i + l * 3) * 22; k.strokeStyle = tono; k.lineWidth = 3; k.lineCap = 'round'; k.beginPath(); k.moveTo(0, 0); k.quadraticCurveTo(0, -h * 0.6, -l * 9, -h); k.stroke(); if (i % 3 === 0) { k.fillStyle = tono; k.beginPath(); k.ellipse(-l * 9, -h - 4, 2.6, 8, -l * 0.4, 0, TAU); k.fill(); } });
  },
  valle: (c, s, corre) => FRENTE.llano(c, s, corre, '#0a1714'),
  carcel(c, s, corre) {
    cadena(c, -s.ancho * 0.9 + corre, s.arriba - 8, 7, 2.1, '#050409', 1); cadena(c, s.ancho * 0.94 + corre, s.arriba - 8, 5, 2.4, '#050409', 4);
    for (const l of [-1, 1]) { c.fillStyle = '#040308'; c.beginPath(); c.moveTo(l * (s.ancho + 20) + corre, s.abajo + 5); c.lineTo(l * (s.ancho + 20) + corre, s.abajo - 46); c.lineTo(l * (s.ancho - 22) + corre, s.abajo - 30); c.lineTo(l * (s.ancho - 40) + corre, s.abajo - 12); c.lineTo(l * (s.ancho - 78) + corre, s.abajo + 5); c.fill(); }
  },
};
/** Le da vida a una escena: la cámara respira, y adelante pasa `frente` ('bosque', 'llano', 'valle' o 'carcel'), con los bordes más oscuros. */
export function vivaz(escena, frente) {
  const { pintar } = escena;
  return { ...escena, pintar(c, t, s) {
    const r = ahora();
    c.save(); const z = 1.045 + sin(r * 0.21) * 0.012; c.translate(sin(r * 0.17) * 6, sin(r * 0.13) * 3); c.scale(z, z);
    pintar(c, t, s);
    c.restore();
    FRENTE[frente]?.(c, s, sin(r * 0.17) * 16);
    c.save(); c.scale(1, alto(s) / 2 / s.ancho); const g = c.createRadialGradient(0, 0, s.ancho * 0.72, 0, 0, s.ancho * 1.42); g.addColorStop(0, 'rgba(2,3,8,0)'); g.addColorStop(1, 'rgba(2,3,8,.72)'); c.fillStyle = g; c.fillRect(-s.ancho, -s.ancho, s.ancho * 2, s.ancho * 2); c.restore();
  } };
}
