// Las escenas animadas del tutorial, hechas con los mismos dibujos del juego. Cada una es { sonidos, pintar }:
// `sonidos`: [segundo, nombre]. `pintar(c, t, s)`: t son los segundos desde que se abrió la página; (0, 0) es el centro
// y `s` trae { ancho, arriba, abajo } de lo que se ve, `fotos` y `practica` (lo que hace la persona en la página de moverse).
import { CRIATURAS, CUADROS, pintarHeroe, pintarZorro } from './criaturas.js';
import { pintarAltar, pintarCristal, RUINAS_2D } from './hallazgos.js';
import { fuego } from './pincel.js';
import { C, luz, orbe, piso, pol, punta } from './plano.js';
import { pintarSimbolo } from './simbolos.js';

const TAU = Math.PI * 2;
const entre = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** De 0 a 1 entre los segundos `a` y `b`, suave. */
const tramo = (t, a, b) => { const k = entre((t - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Azar que da siempre lo mismo para el mismo número. */
const azar = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const mezclar = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
const HEROE = { etapa: 0, clase: 'espada', arma: 0, armadura: 0 };

function texto(c, que, x, y, { tam = 15, color = '#efe9d8', titulo = false } = {}) {
  Object.assign(c, { font: titulo ? `600 ${tam}px 'Grenze Gotisch', serif` : `600 ${tam}px Bahnschrift, 'Segoe UI', sans-serif`, textAlign: 'center', fillStyle: color, strokeStyle: '#04060bcc', lineWidth: 4, lineJoin: 'round' });
  c.strokeText(que, x, y);
  c.fillText(que, x, y);
}

/** Dibuja algo en (x, y), con su tamaño y mirando a la izquierda si `lado` es -1. */
function poner(c, x, y, pintar, { tam = 1, lado = 1, alfa = 1 } = {}) {
  c.save();
  c.translate(x, y);
  c.scale(tam * lado, tam);
  c.globalAlpha *= alfa;
  pintar(c);
  c.restore();
}
const construccion = (c, s, tipo, x, y, { tam = 1.25, alfa = 1, ...como } = {}) => c.globalAlpha && alfa && poner(c, x, y, (k) => s.fotos.poner(k, tipo, como), { tam, alfa });
/** Aparece de golpe, con un rebote. */
const salto = (t, desde) => (t < desde ? 0 : 1 + Math.sin(entre((t - desde) / 0.35) * Math.PI) * 0.22);
const cuadro = (t, ritmo = 14) => Math.floor(t * ritmo) % CUADROS;
const heroe = (c, x, y, t, { d = HEROE, pose = 'paso', camina = true, ...resto } = {}) => poner(c, x, y, (k) => pintarHeroe(k, d, camina ? cuadro(t) : 0, pose), { tam: 1.3, ...resto });
const criatura = (c, cual, x, y, t, como) => poner(c, x, y, (k) => CRIATURAS[cual].pintar(k, cuadro(t, 11)), { tam: 1.25, ...como });
const arbol = (c, x, y, tam = 1) => poner(c, x, y, (k) => { piso(k, 14, 5, 8); for (const [a, l] of [[2, 30], [-9, 27], [-19, 21]]) pol(k, C.verde.map((v, i) => ['#4f7a55', '#2f5a41', '#1c3b2d', '#0b1a14'][i]), [[-l / 2, a], [0, a - 23], [l / 2, a]]); }, { tam });
const roca = (c, x, y, tam = 1) => poner(c, x, y, (k) => { piso(k, 16, 6, 6); pol(k, C.gris, [[-15, 6], [-12, -8], [-2, -16], [9, -10], [15, 6]]); }, { tam });
const cristal = (c, x, y, tam = 1) => poner(c, x, y, (k) => { piso(k, 14, 5, 6); luz(k, 0, -6, 26, '110,227,225', 0.4); for (const [a, h] of [[-7, -17], [7, -14], [0, -27]]) punta(k, C.turquesa, a, 6, a * 0.4, h, 5, 0); }, { tam });

const ladrillo = document.createElement('canvas'); // el piso, que se repite
function suelo(c, s) {
  if (!ladrillo.width || ladrillo.dataset.listo !== 'si') {
    ladrillo.width = ladrillo.height = 256;
    ladrillo.dataset.listo = 'si';
    const k = ladrillo.getContext('2d');
    k.fillStyle = '#26382f';
    k.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 150; i++) {
      const [x, y] = [18 + azar(i) * 220, 14 + azar(i + 400) * 228];
      k.fillStyle = ['#2c4136', '#21322a', '#314a3b', '#3a4a3a'][i % 4];
      if (i % 3) k.fillRect(x, y, 2 + azar(i + 9) * 3, 1.5);
      else { k.beginPath(); k.ellipse(x, y, 5 + azar(i + 5) * 11, 3 + azar(i + 6) * 6, 0, 0, TAU); k.globalAlpha = 0.45; k.fill(); k.globalAlpha = 1; }
    }
  }
  c.fillStyle = c.createPattern(ladrillo, 'repeat');
  c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
}

const velo = document.createElement('canvas');
/** La oscuridad, con un agujero por cada luz [x, y, radio]. */
function oscuridad(c, s, luces, alfa = 0.95) {
  const [w, h] = [Math.ceil(s.ancho * 2), Math.ceil(s.abajo - s.arriba)];
  if (velo.width !== w || velo.height !== h) [velo.width, velo.height] = [w, h];
  const k = velo.getContext('2d');
  k.globalCompositeOperation = 'source-over';
  k.clearRect(0, 0, w, h);
  k.fillStyle = `rgba(4,6,14,${alfa})`;
  k.fillRect(0, 0, w, h);
  k.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of luces) {
    if (r <= 1) continue;
    const g = k.createRadialGradient(x + s.ancho, y - s.arriba, 0, x + s.ancho, y - s.arriba, r);
    g.addColorStop(0, '#000'); g.addColorStop(0.72, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    k.fillStyle = g;
    k.fillRect(0, 0, w, h);
  }
  c.drawImage(velo, -s.ancho, s.arriba);
  for (const [x, y, r] of luces) if (r > 1) luz(c, x, y, r * 0.9, '255,150,60', 0.13);
}

/** Un par de ojos que parpadea en lo oscuro. */
function ojos(c, x, y, t, { abre = 1, tam = 2.4, color = '255,196,92' } = {}) {
  const k = abre * entre(Math.sin(t * 0.9 + azar(x) * 9) * 3 + 2.4);
  if (k < 0.05) return;
  for (const l of [-1, 1]) {
    luz(c, x + l * tam * 1.9, y, tam * 4, color, 0.3 * k);
    c.fillStyle = `rgba(${color},.95)`;
    c.beginPath(); c.ellipse(x + l * tam * 1.9, y, tam, tam * 0.8 * k, l * 0.25, 0, TAU); c.fill();
  }
}
const ronda = (c, s, t, abre = 1) => { for (let i = 0; i < 13; i++) { const a = azar(i) * TAU; const d = 0.68 + azar(i + 50) * 0.28; ojos(c, Math.cos(a) * s.ancho * d, Math.sin(a) * 150 * d, t + i, { abre: abre * tramo(t, i * 0.25, i * 0.25 + 1), color: i % 4 ? undefined : '255,84,58' }); } };
const chispear = (c, x, y, t, alto = 70) => { for (let i = 0; i < 9; i++) { const v = (t * 0.45 + i / 9) % 1; c.fillStyle = `rgba(255,200,110,${Math.sin(v * Math.PI) * 0.9})`; c.beginPath(); c.arc(x + Math.sin(i * 7 + v * 6) * 16, y - v * alto, 1.8, 0, TAU); c.fill(); } };
/** Un disparo que va y viene entre dos puntos cada `cada` segundos. */
const tiro = (c, a, b, t, cada, color) => { const v = (t % cada) / 0.22; if (v > 1) return; const [x, y] = [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; luz(c, x, y, 13, color, 0.8); c.fillStyle = `rgb(${color})`; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); };

const CASAS = [[-150, 78], [-112, 86], [-72, 76], [66, 84], [104, 76], [150, 86]];
export const META = { radio: 26, brasas: [[-175, -62], [185, -78], [150, 82]] }; // la práctica de moverse
export const LUZ_BASE = 105;

/** El cielo y los cerros. `n`: 0 es de día y 1 es noche cerrada. */
function valle(c, s, n) {
  const cielo = c.createLinearGradient(0, s.arriba, 0, 100);
  cielo.addColorStop(0, mezclar([92, 150, 190], [3, 5, 11], n)); cielo.addColorStop(1, mezclar([255, 214, 150], [12, 14, 28], n));
  c.fillStyle = cielo; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
  for (const [y, alto, dia, noche, k] of [[34, 34, [128, 158, 128], [10, 13, 24], 0.011], [62, 24, [92, 134, 88], [8, 11, 19], 0.017], [92, 12, [62, 104, 66], [6, 9, 15], 0.026]]) {
    c.fillStyle = mezclar(dia, noche, n);
    c.beginPath(); c.moveTo(-s.ancho, s.abajo);
    for (let x = -s.ancho; x <= s.ancho + 12; x += 12) c.lineTo(x, y + Math.sin(x * k + y) * alto);
    c.lineTo(s.ancho, s.abajo); c.fill();
  }
}
function casa(c, x, y, n, prendida) {
  c.fillStyle = mezclar([222, 200, 164], [14, 15, 24], n); c.fillRect(x - 12, y - 15, 24, 20);
  c.fillStyle = mezclar([168, 72, 48], [9, 9, 16], n); c.beginPath(); c.moveTo(x - 16, y - 14); c.lineTo(x, y - 29); c.lineTo(x + 16, y - 14); c.fill();
  if (prendida) { luz(c, x, y - 6, 22, '255,180,80', 0.7); c.fillStyle = '#ffd98f'; c.fillRect(x - 3, y - 10, 6, 7); }
}
/** Una carta. `abre`: 0 es un rollito y 1 está abierta. */
function papel(c, x, y, tam, abre) {
  luz(c, x, y, 62 * tam, '255,205,120', 0.45);
  poner(c, x, y, (k) => {
    const h = 5 + abre * 25;
    k.fillStyle = '#f0dcae'; k.fillRect(-21, -h, 42, h * 2);
    k.fillStyle = '#6b4a2a'; for (let i = 0; i < 7; i++) if (6 + i * 7 < h * 2 - 3) k.fillRect(-15, -h + 6 + i * 7, 30 - azar(i + 5) * 12, 2);
    k.fillStyle = '#b98d52'; k.fillRect(-24, -h - 3, 48, 6); k.fillRect(-24, h - 3, 48, 6);
    if (abre < 0.1) { k.fillStyle = '#b3402e'; k.fillRect(-3, -8, 6, 16); }
  }, { tam });
}

export const ESCENAS = {
  /** El valle, de día. El sol se queda sin fuego, como una brasa, y se apaga todo. */
  sol: { sonidos: [[0.3, 'dia'], [3, 'agotada'], [5.6, 'susurro'], [7.4, 'agotada'], [9, 'aullido']], pintar(c, t, s) {
    const n = tramo(t, 2.4, 6.8);
    const chispa = tramo(t, 7, 7.3) * (1 - tramo(t, 7.4, 8.4)); // quiere volver a prender, y no puede
    valle(c, s, n);
    const vivo = (1 - n) * (1 + Math.sin(t * 2) * 0.03 + Math.sin(t * 13) * 0.05 * n) + chispa * 0.4;
    luz(c, 0, -70, 90 + 150 * vivo, n < 0.5 ? '255,200,100' : '255,110,45', 0.12 + 0.65 * Math.min(1, vivo));
    c.fillStyle = n < 0.45 ? mezclar([255, 240, 186], [255, 138, 46], n / 0.45) : mezclar([255, 138, 46], [44, 24, 24], (n - 0.45) / 0.55);
    c.beginPath(); c.arc(0, -70, 44 - n * 5, 0, TAU); c.fill();
    if (n > 0.25) { // se cubre de ceniza, y por las grietas todavía se ve fuego
      c.save(); c.beginPath(); c.arc(0, -70, 44 - n * 5, 0, TAU); c.clip();
      for (let i = 0; i < 26; i++) { const [a, d] = [azar(i) * TAU, azar(i + 40) * 42]; c.fillStyle = `rgba(22,17,21,${tramo(n, 0.25 + azar(i + 9) * 0.45, 0.5 + azar(i + 9) * 0.5) * 0.85})`; c.beginPath(); c.arc(Math.cos(a) * d, -70 + Math.sin(a) * d, 6 + azar(i + 20) * 9, 0, TAU); c.fill(); }
      const arde = (1 - tramo(t, 8, 11)) * (0.65 + Math.sin(t * 5) * 0.2) + chispa;
      c.strokeStyle = `rgba(255,120,46,${Math.min(1, arde) * tramo(n, 0.3, 0.7)})`; c.lineWidth = 1.8;
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; c.beginPath(); c.moveTo(Math.cos(a) * 6, -70 + Math.sin(a) * 6); c.lineTo(Math.cos(a + 0.3) * 20, -70 + Math.sin(a + 0.3) * 20); c.lineTo(Math.cos(a - 0.1) * 42, -70 + Math.sin(a - 0.1) * 42); c.stroke(); }
      c.restore();
    }
    for (let i = 0; i < 16; i++) { const k = (t * 0.13 + i / 16) % 1; const v = n * Math.sin(k * Math.PI); if (v > 0.02) { c.fillStyle = i % 3 ? `rgba(130,122,124,${v * 0.6})` : `rgba(255,140,60,${v})`; c.beginPath(); c.arc((azar(i) - 0.5) * 110 + Math.sin(t + i) * 9, -48 + k * 130, 1.5, 0, TAU); c.fill(); } }
    CASAS.forEach(([x, y], i) => casa(c, x, y, n, t > 4.5 && t < 8.4 + i * 0.5));
    for (let i = 0; i < 9; i++) ojos(c, (azar(i + 3) - 0.5) * s.ancho * 1.8, 40 + azar(i + 70) * 60, t + i, { abre: tramo(t, 10 + i * 0.3, 11 + i * 0.3) });
  } },

  /** Unos días antes: Ascua llega con la carta, y quien la lee sale esa misma noche. */
  carta: { sonidos: [[0.5, 'pasos'], [3.4, 'tocar'], [4.6, 'pagina'], [7.4, 'pasos']], pintar(c, t, s) {
    const n = 0.28 + tramo(t, 5.6, 9) * 0.6; // cae la tarde
    valle(c, s, n);
    luz(c, -150, -30 + n * 30, 130, '255,150,80', 0.55 * (1 - n)); c.fillStyle = mezclar([255, 226, 160], [190, 66, 34], n); c.beginPath(); c.arc(-150, -30 + n * 30, 21, 0, TAU); c.fill();
    c.fillStyle = mezclar([62, 104, 66], [6, 9, 15], n * 0.8); c.fillRect(-s.ancho, 78, s.ancho * 2, s.abajo);
    // La casa.
    c.fillStyle = mezclar([206, 180, 142], [22, 21, 30], n * 0.8); c.fillRect(76, -6, 116, 92);
    c.fillStyle = mezclar([150, 66, 46], [16, 12, 20], n * 0.8); c.beginPath(); c.moveTo(60, 0); c.lineTo(134, -66); c.lineTo(208, 0); c.fill();
    const prendida = 1 - tramo(t, 7.2, 7.8);
    for (const [x, y, w, h] of [[156, 18, 24, 24], [92, 26, 34, 60]]) { if (prendida) luz(c, x + w / 2, y + h / 2, 60, '255,180,90', 0.5 * prendida); c.fillStyle = mezclar([26, 20, 22], [255, 214, 140], prendida); c.fillRect(x, y, w, h); }
    c.fillStyle = '#2a1a12'; c.fillRect(166.5, 18, 3, 24); c.fillRect(156, 28.5, 24, 3);
    const seVan = tramo(t, 7.4, 11);
    const px = 104 - tramo(t, 3.5, 4.4) * 52 - seVan * (s.ancho + 110);
    const zx = -s.ancho - 40 + tramo(t, 0.2, 3.2) * (s.ancho + 40) - seVan * (s.ancho + 60);
    if (t > 3.5) heroe(c, px, 66, t, { tam: 1.7, lado: -1, camina: (t < 4.4) || seVan > 0, alfa: Math.min(1, (t - 3.5) * 4) });
    luz(c, zx, 80, 70, '255,140,50', 0.45);
    poner(c, zx, 80, (k) => pintarZorro(k, cuadro(t, 13), t > 3.2 && t < 7.4 ? 'sentado' : 'paso'), { tam: 1.5, lado: seVan ? -1 : 1 });
    if (t < 4.4) papel(c, zx + 13, 74, 0.3, 0);
    else { const k = tramo(t, 4.4, 5.3) * (1 - tramo(t, 7, 7.6)); if (k) papel(c, px + (zx + 13 - px) * (1 - k), 70 - 108 * k, 0.3 + k * 1.15, tramo(t, 5, 5.7)); }
    chispear(c, zx - 6, 74, t, 34);
  } },

  /** Las hogueras se apagan una por una. */
  hogueras: { sonidos: [[0.2, 'hoguera'], ...[2, 3.3, 4.6, 5.9].map((e) => [e, 'agotada']), [6.6, 'susurro'], [7.6, 'gruniido']], pintar(c, t, s) {
    const lugares = [-2, -1, 1, 2, 0].map((k) => [k * Math.min(s.ancho * 0.36, 150), Math.abs(k) * 22 - 6]);
    const viva = lugares.map((_, i) => 1 - tramo(t, 2 + i * 1.3, 2.6 + i * 1.3) * (i < 4 ? 1 : 0.6));
    suelo(c, s);
    lugares.forEach(([x, y], i) => i % 2 ? roca(c, x + 60, y + 44) : arbol(c, x - 52, y - 30));
    lugares.forEach(([x, y], i) => construccion(c, s, 'hoguera', x, y, { alfa: 0.3 + viva[i] * 0.7 }));
    oscuridad(c, s, lugares.map(([x, y], i) => [x, y, 105 * viva[i] + 1]));
    lugares.forEach(([x, y], i) => {
      if (viva[i] > 0.1) { fuego(c, x, y - 2, 42 * viva[i] * (1 + Math.sin(t * 9 + i) * 0.06)); chispear(c, x, y - 20, t + i, 60 * viva[i]); }
      else for (const l of [-1, 1]) ojos(c, x + l * 34, y + l * 14, t + i, { abre: tramo(t, 3.4 + i * 1.3, 4.2 + i * 1.3) });
    });
  } },

  /** El Núcleo, solo, y todo lo que lo mira. */
  nucleo: { sonidos: [[0.3, 'golpeNucleo'], [1.6, 'golpeNucleo'], [2.6, 'pasos'], [4.5, 'gruniido']], pintar(c, t, s) {
    const r = 118 + Math.sin(t * 2.4) * 5;
    suelo(c, s);
    [[-90, -46], [84, -58], [-68, 62]].forEach(([x, y]) => arbol(c, x, y)); roca(c, 86, 50); cristal(c, 128, -6);
    construccion(c, s, 'nucleo', 0, 8, { tam: 1.7 });
    oscuridad(c, s, [[0, 0, r]]);
    luz(c, 0, -8, 70, '255,170,70', 0.35 + Math.sin(t * 2.4) * 0.12);
    chispear(c, 0, -20, t, 90);
    ronda(c, s, t);
  } },

  /** El héroe atado, y una luz que se le acerca. */
  atado: { sonidos: [[0.4, 'quejido'], [2.5, 'susurro'], [4.6, 'farol'], [6.2, 'heroeLibre']], pintar(c, t, s) {
    const llega = tramo(t, 4.5, 5.6);
    const libre = t > 6.2;
    suelo(c, s);
    arbol(c, -110, -40); arbol(c, 128, -30, 1.1); roca(c, 90, 58);
    if (llega) construccion(c, s, 'farol', -74, 24, { tam: 1.35 * salto(t, 4.5) });
    if (libre) heroe(c, 0, 12, t, { tam: 2.3, camina: false }); else heroe(c, 0, 12, t, { tam: 2.3, pose: 'atado' });
    const late = 0.5 + Math.sin(t * 2) * 0.5;
    oscuridad(c, s, [[0, 0, 62 + late * 12], [-74, 16, 175 * llega]]);
    luz(c, 0, -6, 40 + late * 14, '255,182,88', 0.25);
    ronda(c, s, t);
    if (libre) chispear(c, 0, -10, t, 90);
  } },

  /** Un farol se prende y despierta lo que dormía. */
  oscuridad: { sonidos: [[1.6, 'gruniido'], [3, 'farol'], [4, 'despertar'], [5.4, 'emboscada']], pintar(c, t, s) {
    const prende = tramo(t, 3, 4);
    const base = -Math.min(s.ancho * 0.62, 250);
    const bichos = [['comun', 132, -58], ['rapido', 172, 6], ['blindado', 134, 66], ['explosivo', 226, -40], ['jefe', 250, 50]];
    suelo(c, s);
    arbol(c, base + 60, -64); roca(c, base + 74, 66);
    construccion(c, s, 'nucleo', base, 4, { tam: 1.4 });
    construccion(c, s, 'flechas', base + 92, -26); construccion(c, s, 'canon', base + 92, 40);
    if (prende) construccion(c, s, 'farol', 38, 6, { tam: 1.3 * salto(t, 3) });
    const lugar = ([, x, y], i) => { const va = tramo(t, 4.6 + i * 0.4, 10 + i * 0.6) * 34; return [x - va, y + (6 - y) * va / 200]; };
    bichos.forEach((b, i) => { const [x, y] = lugar(b, i); criatura(c, b[0], x, y, t + i, { lado: -1 }); });
    oscuridad(c, s, [[base, 0, 160], [base + 92, 0, 60], [38, 0, 170 * prende]]);
    bichos.forEach((b, i) => { const [x, y] = lugar(b, i); const { mirada } = CRIATURAS[b[0]]; ojos(c, x - mirada[0] * 1.25, y + mirada[1] * 1.25, t * 0.2 + 1.2, { abre: 1 - prende * 0.7, color: i === 4 ? '255,84,58' : undefined }); });
  } },

  /** La práctica: la persona mueve al héroe de verdad. */
  moverse: { sonidos: [[0.3, 'heroeVuelve']], pintar(c, t, s) {
    const { x, y, ki, juntadas, mueve, lado } = s.practica;
    suelo(c, s);
    arbol(c, -230, 50); arbol(c, 92, -84); roca(c, -96, 92); roca(c, 238, 22); arbol(c, -96, -92, 0.9);
    construccion(c, s, 'nucleo', 0, 0, { tam: 1.5 });
    heroe(c, x, y, t, { camina: mueve, lado });
    oscuridad(c, s, [[0, 0, LUZ_BASE + 22], [x, y - 6, 34 + ki * 0.3], ...META.brasas.filter((_, i) => !juntadas.includes(i)).map(([a, b]) => [a, b, 34])]);
    META.brasas.forEach(([a, b], i) => { if (juntadas.includes(i)) return; fuego(c, a, b + 8 + Math.sin(t * 3 + i) * 2, 20); const v = (t * 0.6 + i / 3) % 1; c.strokeStyle = `rgba(255,190,100,${1 - v})`; c.lineWidth = 2; c.beginPath(); c.arc(a, b, 10 + v * 26, 0, TAU); c.stroke(); });
    c.fillStyle = '#04060bcc'; c.fillRect(x - 22, y - 47, 44, 7);
    c.fillStyle = ki > 30 ? '#7fd4ff' : '#ff6b57'; c.fillRect(x - 21, y - 46, 42 * ki / 100, 5);
    texto(c, 'ki', x - 32, y - 40, { tam: 11, color: '#7fd4ff' });
    texto(c, `Brasas: ${juntadas.length} de ${META.brasas.length}`, 0, s.arriba + 46, { tam: 17, color: '#ffd592' });
  } },

  /** Los controles de la cámara y la pausa, con dibujos. */
  mirar: { sonidos: [[0.4, 'tocar'], [1.4, 'tocar'], [2.4, 'tocar']], pintar(c, t, s) {
    const d = Math.min(s.ancho * 0.6, 220);
    const dedos = document.documentElement.classList.contains('tactil');
    suelo(c, s); oscuridad(c, s, [[0, 0, s.ancho * 1.1]], 0.9);
    c.fillStyle = 'rgba(4,6,14,.62)'; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
    const caja = (x, y, w, h, prendida) => { c.fillStyle = prendida ? '#ff9d3c' : '#16202a'; c.strokeStyle = prendida ? '#ffe9bd' : '#c9c3b2'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 5); c.fill(); c.stroke(); };
    const mano = (x, y) => { luz(c, x, y, 24, '255,200,120', 0.5); c.fillStyle = '#ffe9bd'; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); };
    const mapita = (x, dx, zoom) => { c.save(); c.beginPath(); c.roundRect(x - 62, -62, 124, 84, 6); c.fillStyle = '#26382f'; c.fill(); c.clip(); c.translate(x + dx, -16); c.scale(zoom, zoom); construccion(c, s, 'nucleo', 0, 4, { tam: 0.9 }); arbol(c, -42, -8, 0.8); roca(c, 44, 12, 0.8); arbol(c, 84, -14, 0.8); arbol(c, -88, 16, 0.8); c.restore(); c.strokeStyle = '#ff9d3c80'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 62, -62, 124, 84, 6); c.stroke(); };
    const va = Math.sin(t * 1.6);
    mapita(-d, va * 26, 1); mano(-d + va * 26, 4);
    mapita(0, 0, 1.15 + va * 0.4);
    if (dedos) for (const l of [-1, 1]) mano(l * (22 + va * 14), -16);
    else { caja(0, 50, 26, 38, false); c.fillStyle = '#ff9d3c'; c.fillRect(-2.5, 38 + va * 4, 5, 9); }
    mapita(d, 0, 1);
    const pausa = Math.sin(t * 1.2) > 0;
    if (pausa) { c.fillStyle = '#ffe9bd'; for (const l of [-1, 1]) c.fillRect(d + l * 9 - 4, -34, 8, 28); }
    if (!dedos) { caja(d, 50, 92, 24, pausa); texto(c, 'Espacio', d, 55, { tam: 13 }); }
    [[-d, 'Arrastrar mueve el mapa'], [0, dedos ? 'Dos dedos acercan' : 'La rueda acerca'], [d, 'Pausa: podés construir igual']].forEach(([x, que]) => texto(c, que, x, 92, { tam: 14, color: '#ffe9bd' }));
  } },

  /** Se arma una base, paso a paso. */
  base: { sonidos: [[1, 'obra'], [2.4, 'obra'], [3.8, 'obra'], [5.4, 'obra'], [7.2, 'farol']], pintar(c, t, s) {
    const prende = tramo(t, 7.2, 8.2);
    suelo(c, s);
    construccion(c, s, 'nucleo', -70, 6, { tam: 1.6 });
    const vetas = [[arbol, -180, -34, 'madera', '201,141,82', 1], [roca, -164, 58, 'piedra', '170,180,184', 2.4], [cristal, -40, -84, 'cristal', '111,227,225', 3.8]];
    vetas.forEach(([dibujo, x, y, recurso, color, cuando], i) => {
      if (t < cuando) return dibujo(c, x, y, 1.2);
      construccion(c, s, 'mina', x, y, { recurso, tam: 1.25 * salto(t, cuando) });
      const v = (t * 0.55 + i * 0.3) % 1;
      if (t > cuando + 0.6) poner(c, x + (-70 - x) * v, y + (0 - y) * v - Math.sin(v * Math.PI) * 26, (k) => { luz(k, 0, 0, 14, color, 0.6); orbe(k, [`rgb(${color})`, `rgb(${color})`, '#3a3a3a', '#111'], 0, 0, 5, 1.2); });
    });
    [[52, -34, 'flechas'], [52, 40, 'canon']].forEach(([x, y, que]) => t > 5.4 && construccion(c, s, que, x, y, { tam: 1.25 * salto(t, 5.4) }));
    arbol(c, 190, -46); cristal(c, 214, 34, 1.1); roca(c, 160, 66);
    if (prende) construccion(c, s, 'farol', 122, 4, { tam: 1.35 * salto(t, 7.2) });
    oscuridad(c, s, [[-84, 0, 215], [122, 0, 170 * prende]]);
    if (t > 1.4) texto(c, 'Minas: recursos', -172, 112, { tam: 14, color: '#ffe9bd' });
    if (t > 5.8) texto(c, 'Torres: defensa', 38, 112, { tam: 14, color: '#ffe9bd' });
    if (t > 7.6) texto(c, 'Farol: más luz', 172, 112, { tam: 14, color: '#ffe9bd' });
  } },

  /** Las torres trabajan solas. */
  pelea: { sonidos: [[0.6, 'emboscada'], ...Array.from({ length: 8 }, (_, i) => [1.4 + i * 0.9, i % 2 ? 'flecha' : 'golpe']), [3.9, 'muerteComun'], [5.6, 'muerteRapido'], [8.4, 'muerteBlindado']], pintar(c, t, s) {
    suelo(c, s);
    const torres = [['flechas', -120, -50, '255,230,160', 0.7], ['canon', -96, 6, '255,150,70', 1.5], ['hielo', -120, 62, '140,220,255', 0.9]];
    construccion(c, s, 'nucleo', -222, 6, { tam: 1.4 });
    torres.forEach(([que, x, y]) => construccion(c, s, que, x, y));
    [-66, -22, 22, 66].forEach((y) => construccion(c, s, 'muro', -36, y));
    const fila = [['comun', -40, 0], ['rapido', 34, 1.2], ['comun', 4, 2.6], ['blindado', -18, 3.8]];
    const vivos = fila.map(([que, y, sale]) => { const v = ((t - sale) % 7) / 4.6; return t < sale ? null : { que, y, v, x: 270 - v * 270 }; }).filter((b) => b && b.v < 1);
    vivos.forEach((b, i) => { criatura(c, b.que, b.x, b.y, t + i, { lado: -1 }); c.fillStyle = '#04060bcc'; c.fillRect(b.x - 17, b.y - 40, 34, 5); c.fillStyle = '#7ccb6b'; c.fillRect(b.x - 16, b.y - 39, 32 * (1 - b.v), 3); });
    oscuridad(c, s, [[-140, 0, 260], [40, 0, 130]]);
    const cerca = vivos.toSorted((a, b) => a.x - b.x)[0];
    if (cerca && cerca.x < 190) torres.forEach(([, x, y, color, cada]) => tiro(c, [x, y - 24], [cerca.x, cerca.y - 8], t, cada, color));
    for (let i = 0; i < 4; i++) ojos(c, s.ancho * (0.72 + azar(i) * 0.2), -80 + i * 50, t + i);
  } },

  /** Una torre que sube de nivel y cambia de forma. */
  niveles: { sonidos: [[2, 'nivel'], [4, 'nivel'], [6, 'nivel'], [6.4, 'mejorar']], pintar(c, t, s) {
    const pasos = [1, 3, 6, 10];
    const d = Math.min(s.ancho * 0.42, 150);
    suelo(c, s);
    pasos.forEach((nivel, i) => t > i * 2 && construccion(c, s, 'flechas', (i - 1.5) * d, 26, { nivel, tam: 1.9 * salto(t, i * 2) }));
    oscuridad(c, s, pasos.map((_, i) => [(i - 1.5) * d, 6, 105 * tramo(t, i * 2, i * 2 + 0.6)]), 0.9);
    pasos.forEach((nivel, i) => {
      const x = (i - 1.5) * d;
      const k = tramo(t, i * 2, i * 2 + 0.5);
      if (!k) return;
      c.globalAlpha = k;
      texto(c, `Nivel ${nivel}`, x, 88, { tam: 22, titulo: true, color: '#ffd592' });
      texto(c, ['Recién hecha', 'Primera habilidad', 'Segunda habilidad', 'Al máximo'][i], x, 107, { tam: 12.5, color: '#c9c3b2' });
      c.globalAlpha = 1;
      const v = (t - i * 2) / 0.9;
      if (i && v < 1) { c.strokeStyle = `rgba(255,220,150,${1 - v})`; c.lineWidth = 4; c.beginPath(); c.arc(x, 8, 20 + v * 60, 0, TAU); c.stroke(); }
    });
  } },

  /** Las tres ramas de Mejoras, que se van prendiendo. */
  arbol: { sonidos: [[1, 'mejorar'], [2.4, 'mejorar'], [3.8, 'mejorar']], pintar(c, t, s) {
    c.fillStyle = '#070b12'; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
    const largo = Math.min(s.ancho * 0.24, 74);
    const hexa = (x, y, r) => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.sin(i * TAU / 6) * r, y + Math.cos(i * TAU / 6) * r); c.closePath(); };
    [['Luz', 'farol', '#ffb658', 1], ['Recursos', 'mina', '#6fe3e1', 2.4], ['Pelea', 'flechas', '#ff6b57', 3.8]].forEach(([nombre, que, color, cuando], fila) => {
      const y = -72 + fila * 72;
      const x0 = -largo * 1.6;
      texto(c, nombre, x0 - 84, y + 8, { tam: 27, titulo: true, color });
      for (let i = 0; i < 5; i++) {
        const x = x0 + i * largo;
        const k = tramo(t, cuando + i * 0.5, cuando + i * 0.5 + 0.4);
        if (i) { c.strokeStyle = k ? color : '#2b3440'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - largo + 27, y); c.lineTo(x - 27, y); c.stroke(); }
        if (k) luz(c, x, y, 48, '255,170,90', 0.35 * k);
        hexa(x, y, 27); c.fillStyle = k ? '#2a1a10' : '#10161d'; c.fill(); c.strokeStyle = k ? color : '#3a4450'; c.lineWidth = 2.5; c.stroke();
        construccion(c, s, que, x, y + 10, { tam: 0.72, alfa: 0.25 + k * 0.75, nivel: 1 + i * 2, recurso: que === 'mina' ? ['madera', 'piedra', 'hierro', 'cristal', 'madera'][i] : null });
      }
    });
  } },

  /** Lo que queda de una partida a otra. */
  brasas: { sonidos: [[0.8, 'bolsa'], [2.6, 'comprar'], [4, 'comprar'], [5.4, 'mutar']], pintar(c, t, s) {
    c.fillStyle = '#070b12'; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
    luz(c, 0, 10, 260, '255,140,50', 0.28);
    const d = Math.min(s.ancho * 0.36, 118);
    ['alambique', 'tesla', 'cohetes', 'prisma', 'catapulta'].forEach((que, i) => {
      const x = (i - 2) * d; const cuando = 2.2 + i * 0.8; const k = tramo(t, cuando, cuando + 0.5);
      c.fillStyle = k ? '#3a200f' : '#0d131a'; c.strokeStyle = k ? '#ff9d3c' : '#2b3440'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 44, -34, 88, 96, 5); c.fill(); c.stroke();
      construccion(c, s, que, x, 34, { tam: 1.25 * (k ? salto(t, cuando) : 1), alfa: 0.2 + k * 0.8 });
      const v = tramo(t, cuando - 0.9, cuando);
      if (v > 0 && v < 1) fuego(c, x * v, -100 + v * 90 + 8, 18);
    });
    fuego(c, 0, -76, 40 + Math.sin(t * 8) * 2);
    chispear(c, 0, -90, t, 40);
  } },

  /** El camino de un acto (`s.camino`, datos-camino.js): lo hecho arde, lo de ahora late y lo que falta no se sabe. `s.elegido`: el paso que se está leyendo; si hay uno, solo ese lleva nombre. */
  camino: { sonidos: [[0.5, 'pagina']], pintar(c, t, s) {
    const { pasos, van } = s.camino;
    c.fillStyle = '#070b12'; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
    const porFila = pasos.length > 5 ? Math.ceil(pasos.length / 2) : pasos.length;
    const d = Math.min(s.ancho * 1.8 / porFila, porFila > 4 ? 128 : 165);
    const lugar = (i) => { const fila = Math.floor(i / porFila); const col = (i % porFila) - (porFila - 1) / 2; return [(fila ? -col : col) * d, pasos.length > porFila ? (fila ? 62 : -68) : -10]; };
    const cuando = (i) => 0.3 + i * 0.28;
    c.setLineDash([3, 7]); c.lineWidth = 3;
    for (let i = 1; i < pasos.length; i++) {
      const [[ax, ay], [bx, by]] = [lugar(i - 1), lugar(i)];
      const linea = (color, k) => { if (!k) return; c.strokeStyle = color; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k); c.stroke(); };
      linea('#222a35', 1);
      if (i <= van) linea('#ff9d3c', tramo(t, cuando(i - 1), cuando(i)));
    }
    c.setLineDash([]);
    pasos.forEach(({ que, corto, como }, i) => {
      const [x, y] = lugar(i); const k = como === 'falta' ? 0 : tramo(t, cuando(i), cuando(i) + 0.4);
      const late = como === 'ahora' ? 0.5 + Math.sin(t * 2.6) * 0.5 : 0;
      c.fillStyle = '#070b12'; c.beginPath(); c.arc(x, y, 30, 0, TAU); c.fill();
      if (k) luz(c, x, y, como === 'ahora' ? 74 + late * 14 : 54, '255,170,90', (como === 'ahora' ? 0.5 + late * 0.25 : 0.28) * k);
      c.strokeStyle = !k ? '#2b3440' : como === 'ahora' ? '#ffe2a1' : '#ff9d3c'; c.lineWidth = como === 'ahora' ? 3.5 : 2; c.beginPath(); c.arc(x, y, 30, 0, TAU); c.stroke();
      if (como === 'ahora') { c.globalAlpha = k * (1 - late) * 0.7; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 32 + late * 12, 0, TAU); c.stroke(); c.globalAlpha = 1; }
      if (como === 'falta') { texto(c, '?', x, y + 8, { tam: 24, color: '#465264' }); return; }
      c.globalAlpha = k;
      poner(c, x, y, (p) => pintarSimbolo(p, que, 0, 0, 18 * salto(t, cuando(i))));
      if (i === s.elegido) { c.fillStyle = '#ffe2a1'; c.beginPath(); c.moveTo(x, y - 36); c.lineTo(x - 7, y - 46); c.lineTo(x + 7, y - 46); c.fill(); }
      if (s.elegido === undefined || i === s.elegido) texto(c, corto, x, y + 50, { tam: s.elegido === undefined ? 13 : 16, color: como === 'ahora' ? '#ffe2a1' : '#c9b08c' });
      c.globalAlpha = 1;
    });
  } },

  /** La luz llega a una ruina y sale una carta; en el altar, lo aprendido pasa a una torre. */
  cartas: { sonidos: [[1, 'farol'], [2, 'hallazgo'], [3.4, 'pagina'], [5.6, 'hallazgo'], [7.4, 'nivel']], pintar(c, t, s) {
    const [r1, r2] = [tramo(t, 1, 1.8), tramo(t, 5, 5.8)];
    suelo(c, s);
    arbol(c, -246, -40); roca(c, -30, 78); arbol(c, 262, -58);
    poner(c, -150, 34, (k) => RUINAS_2D[2](k), { tam: 1.9 });
    poner(c, 72, 40, pintarAltar, { tam: 1.7 }); poner(c, 72, 24 + Math.sin(t * 2) * 4, pintarCristal, { tam: 1.7 });
    construccion(c, s, 'flechas', 196, 40, { tam: 1.6, nivel: t > 7.4 ? 4 : 1 });
    if (r1) construccion(c, s, 'farol', -62, 58, { tam: 1.2 * salto(t, 1) });
    oscuridad(c, s, [[-130, 20, 118 * r1], [128, 22, 150 * r2]]);
    const k = tramo(t, 2.4, 3.6); if (k) papel(c, -150, 10 - k * 74, 0.4 + k * 0.7, tramo(t, 3.3, 4.2));
    if (r2) luz(c, 72, -10, 60, '184,156,255', 0.4 + Math.sin(t * 3) * 0.1);
    for (let i = 0; i < 6; i++) { const v = tramo(t, 6 + i * 0.12, 7.2 + i * 0.12); if (v > 0 && v < 1) { const [x, y] = [72 + 124 * v, 0 + 10 * v - Math.sin(v * Math.PI) * (50 + (i % 3) * 16)]; luz(c, x, y, 20, '184,156,255', 0.8); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); } }
    if (t > 7.4) { luz(c, 196, 4, 80, '184,156,255', 0.5 * (1 - tramo(t, 8.4, 10))); texto(c, 'Nivel 4', 196, -58 - tramo(t, 7.4, 8.4) * 12, { tam: 17, color: '#e4d8ff' }); }
  } },

  /** Las hogueras encendidas y el sol que vuelve. */
  vuelve: { sonidos: [[0.3, 'hoguera'], [2.2, 'hoguera'], [4, 'victoria']], pintar(c, t, s) {
    const n = 1 - tramo(t, 3.4, 6.5) * 0.85;
    const cielo = c.createLinearGradient(0, s.arriba, 0, 100);
    cielo.addColorStop(0, mezclar([92, 130, 170], [3, 5, 11], n)); cielo.addColorStop(1, mezclar([255, 190, 120], [12, 14, 28], n));
    c.fillStyle = cielo; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
    const y = 60 - tramo(t, 3.4, 7) * 74;
    luz(c, 0, y, 240, '255,190,90', 0.7 * (1 - n)); c.fillStyle = '#ffecb2'; c.beginPath(); c.arc(0, y, 40, 0, TAU); c.fill();
    c.fillStyle = mezclar([70, 104, 74], [6, 9, 15], n); c.beginPath(); c.moveTo(-s.ancho, s.abajo); for (let x = -s.ancho; x <= s.ancho + 12; x += 12) c.lineTo(x, 62 + Math.sin(x * 0.012 + 1.2) * 12); c.lineTo(s.ancho, s.abajo); c.fill();
    [-230, -150, 150, 230].forEach((x, i) => { const k = tramo(t, 0.4 + i * 0.7, 1 + i * 0.7); if (k) { fuego(c, x, 68 + Math.sin(x * 0.012 + 1.2) * 12, 30 * k); chispear(c, x, 50, t + i, 50); } });
    heroe(c, -14, 52, t, { tam: 1.8, camina: false, d: { ...HEROE, etapa: 1 } });
    poner(c, 34, 60, (k) => pintarZorro(k, cuadro(t, 9), 'sentado'), { tam: 1.2 });
  } },
};
// Para armar otras escenas con las mismas piezas (cronica-escenas.js).
export { azar, chispear, construccion, criatura, cuadro, heroe, mezclar, ojos, oscuridad, papel, poner, ronda, suelo, tramo };
