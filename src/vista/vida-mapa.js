// La vida de cada lugar vista desde arriba: lo que pasa (vida.js) y lo que flota en el aire de cada zona.
import { dentro } from '../reglas/estado.js';
import { biomaEn } from '../reglas/mundo.js';
import { fijo, medio, T } from './base.js';
import { dibujarSilueta } from './encuentros.js';

const { sin, cos, PI, floor, abs, min, max } = Math;
/** Aparece y se va de a poco. */
const asoma = (t, borde = 0.15) => min(1, t / borde, (1 - t) / borde);
const pajaro = (g, x, y, bate, tam, tinte, alfa) => {
  const a = sin(bate) * tam * 0.7;
  g.lineStyle(max(1.4, tam * 0.3), tinte, alfa).lineBetween(x - tam, y - a, x, y).lineBetween(x, y, x + tam, y - a);
};

/** `t`: de 0 a 1. `g` va debajo de la oscuridad; `cielo`, por encima. */
const DIBUJOS = {
  mariposas(g, cielo, s, x, y, t) {
    for (let i = 0; i < 3; i++) {
      const k = s.semilla + i * 7;
      const [px, py] = [x + sin(s.edad * 0.9 + k) * 26 + i * 9, y - 14 + cos(s.edad * 1.3 + k) * 15];
      const abre = 1.2 + abs(sin(s.edad * 13 + i)) * 3.2;
      g.fillStyle([0xffd27a, 0xff9fb8, 0x9fd8ff][i], 0.9 * asoma(t)).fillEllipse(px - abre / 2, py, abre, 5).fillEllipse(px + abre / 2, py, abre, 5);
    }
  },
  bandada(g, cielo, s, x, y, t) {
    const [dx, dy] = [cos(s.giro), sin(s.giro) * 0.6];
    const va = (t - 0.5) * 24 * T;
    for (let i = 0; i < 7; i++) {
      const [fila, lado] = [Math.ceil(i / 2), i % 2 ? 1 : -1];
      const [px, py] = [x + dx * (va - fila * 17) - dy * lado * fila * 13, y + dy * (va - fila * 17) + dx * lado * fila * 13];
      g.fillStyle(0x000000, 0.2 * asoma(t)).fillEllipse(px + 8, py + 60, 9, 4);
      pajaro(cielo, px, py, s.edad * 9 + i, 6.5, 0x2a2f3c, 0.9 * asoma(t));
    }
  },
  pajaros(g, cielo, s, x, y, t) {
    for (let i = 0; i < 8; i++) {
      const sale = max(0, t - fijo(s.semilla, i) * 0.18);
      if (!sale) continue;
      const a = s.giro + (fijo(i, s.semilla) - 0.5) * 1.5;
      const lejos = sale * (150 + fijo(i, 3, s.semilla) * 110);
      pajaro(cielo, x + cos(a) * lejos, y - 10 + sin(a) * lejos * 0.6 - sale * 130, s.edad * 17 + i * 2, 4 + sale * 2, 0x3a2c26, 1 - t);
    }
  },
  arbusto(g, cielo, s, x, y, t) {
    const tiembla = sin(s.edad * 34) * 2.6 * asoma(t) * (sin(s.edad * 5) > -0.2 ? 1 : 0);
    for (const [dx, dy, r, c] of [[-8, 2, 9, 0x26391f], [8, 3, 9, 0x2c4224], [0, -3, 11, 0x35502b]]) g.fillStyle(c, asoma(t, 0.1)).fillCircle(x + dx + tiembla, y + dy, r);
    if (t > 0.3 && t < 0.8 && s.edad % 1.1 > 0.12) for (const l of [-3, 3]) g.fillStyle(0xffe27a, 0.95).fillCircle(x + l + tiembla * 0.4, y - 1, 1.5);
    for (let i = 0; i < 4; i++) { const k = (s.edad * 0.9 + i / 4) % 1; g.fillStyle(0x7a5a2c, (1 - k) * asoma(t)).fillEllipse(x + cos(i * 2.2) * (8 + k * 14), y - 8 + k * k * 22, 4, 2); }
  },
  bicho(g, cielo, s, x, y, t) {
    const va = (t - 0.5) * 6 * T;
    const [px, py] = [x + cos(s.giro) * va, y + sin(s.giro) * va * 0.7];
    const lado = Math.sign(cos(s.giro)) || 1;
    const salta = abs(sin(s.edad * 13)) * 5;
    const a = asoma(t);
    g.fillStyle(0x000000, 0.3 * a).fillEllipse(px, py + 5, 13, 5).fillStyle(0x4a3a2c, a).fillEllipse(px, py - salta, 13, 7).fillCircle(px + lado * 6.5, py - 3 - salta, 3.6);
    g.fillTriangle(px + lado * 5, py - 5 - salta, px + lado * 3, py - 12 - salta, px + lado * 7, py - 6 - salta).fillStyle(0xd8c8a8, a).fillCircle(px - lado * 6.5, py - 2 - salta, 2.2);
  },
  derrumbe(g, cielo, s, x, y, t) {
    const [dx, dy] = [cos(s.giro), sin(s.giro)];
    for (let i = 0; i < 7; i++) {
      const k = min(1, max(0, t * 2.1 - i * 0.12));
      if (!k) continue;
      const lejos = k * (T * 1.05 + fijo(i, s.semilla) * T * 0.7);
      const salta = abs(sin(k * PI * 2.5)) * 13 * (1 - k);
      const [px, py] = [x + dx * lejos + (fijo(s.semilla, i, 2) - 0.5) * 26, y - (1 - k) * 18 + dy * lejos + (fijo(s.semilla, i, 4) - 0.5) * 12 - salta];
      const r = 3 + fijo(i, 5, s.semilla) * 4.5;
      g.fillStyle(0x20242c, min(1, (1 - t) * 4)).fillCircle(px, py + 1.5, r + 1).fillStyle(0x8a929e, min(1, (1 - t) * 4)).fillCircle(px, py, r).fillStyle(0xb8c0ca, min(1, (1 - t) * 4)).fillCircle(px - r * 0.3, py - r * 0.35, r * 0.45);
    }
    for (let i = 0; i < 6; i++) { const k = min(1, max(0, t * 1.5 - 0.25 - i * 0.05)); if (k > 0) g.fillStyle(0x9aa0aa, 0.28 * (1 - k)).fillCircle(x + dx * T + cos(i * 1.05) * k * 30, y + dy * T + sin(i * 1.05) * k * 16 - k * 12, 6 + k * 15); }
  },
  burbujas(g, cielo, s, x, y) {
    for (let i = 0; i < 5; i++) {
      const k = (s.edad * 0.8 + i * 0.23) % 1;
      const [px, py] = [x + (fijo(s.semilla, i) - 0.5) * 30, y + (fijo(i, s.semilla) - 0.5) * 22];
      if (k < 0.7) g.fillStyle(0x9fd8b0, 0.55).fillCircle(px, py, 1 + k * 6).fillStyle(0xe8ffe8, 0.8).fillCircle(px - k * 2, py - k * 2.4, 1.1);
      else g.lineStyle(1.4, 0xbfe8c8, 1 - (k - 0.7) / 0.3).strokeEllipse(px, py, 10 + (k - 0.7) * 46, 6 + (k - 0.7) * 26);
    }
  },
  rana(g, cielo, s, x, y, t) {
    const va = t * T * 0.9;
    const [px, py] = [x + cos(s.giro) * va, y + sin(s.giro) * va * 0.7];
    for (const [desde, ex, ey] of [[0, x, y], [0.85, x + cos(s.giro) * T * 0.77, y + sin(s.giro) * T * 0.54]]) if (t > desde) { const k = min(1, (t - desde) * 3); g.lineStyle(1.5, 0xbfe8d8, (1 - k) * 0.9).strokeEllipse(ex, ey, 8 + k * 26, 5 + k * 15); }
    if (t < 0.88) g.fillStyle(0x5f9a3f).fillEllipse(px, py - sin((t / 0.88) * PI) * 22, 9, 6.5).fillStyle(0xe8f27a).fillCircle(px + 2.4, py - 3 - sin((t / 0.88) * PI) * 22, 1.3);
  },
  fatuo(g, cielo, s, x, y, t) {
    const [px, py] = [x + sin(s.edad * 0.7 + s.semilla) * 34, y - 12 + sin(s.edad * 1.1) * 14];
    const a = asoma(t) * (0.75 + sin(s.edad * 6) * 0.25);
    for (const [r, f] of [[17, 0.12], [9, 0.25], [3.4, 0.95]]) cielo.fillStyle(r < 4 ? 0xe8fff0 : 0x7fffc0, f * a).fillCircle(px, py, r);
  },
  rafaga(g, cielo, s, x, y, t) {
    for (let i = 0; i < 26; i++) {
      const va = (t * 1.5 - 0.25 - fijo(s.semilla, i) * 0.25) * 13 * T;
      const de = (fijo(i, s.semilla) - 0.5) * 5 * T;
      const largo = 18 + fijo(i, 2, s.semilla) * 34;
      const [px, py] = [x - 5 * T + va, y + de + sin(s.edad * 4 + i) * 5 + va * 0.12];
      g.lineStyle(1.2 + fijo(i, 9) * 1.8, 0xe6c48c, 0.5 * asoma(t, 0.25)).lineBetween(px, py, px - largo, py - largo * 0.12);
      if (i % 3 === 0) g.fillStyle(0xc89a5c, 0.1 * asoma(t, 0.25)).fillEllipse(px, py, 70, 26);
    }
  },
  remolino(g, cielo, s, x, y, t) {
    const [px, py] = [x + cos(s.giro) * (t - 0.5) * 5 * T + sin(s.edad * 2) * 9, y + sin(s.giro) * (t - 0.5) * 3 * T];
    g.fillStyle(0x000000, 0.25 * asoma(t)).fillEllipse(px, py + 4, 22, 9);
    for (let i = 0; i < 11; i++) { const r = 4 + i * 1.9; g.lineStyle(2.2, i % 2 ? 0xe6c48c : 0xb98c54, 0.5 * asoma(t)).strokeEllipse(px + sin(s.edad * 7 + i * 0.7) * (2 + i * 0.5), py - i * 6, r * 2, r * 0.75); }
  },
  rodadora(g, cielo, s, x, y, t) {
    const va = (t - 0.5) * 9 * T;
    const salta = abs(sin(s.edad * 4.5)) * 11;
    const [px, py] = [x + va, y + va * 0.12];
    g.fillStyle(0x000000, 0.28 * asoma(t)).fillEllipse(px, py + 9, 19, 6);
    for (let i = 0; i < 4; i++) { const a = s.edad * 6 + i * 0.8; g.lineStyle(1.7, i % 2 ? 0x9a7440 : 0x6f5230, asoma(t)).strokeEllipse(px + cos(a) * 1.6, py - salta + sin(a) * 1.6, 19 - i * 3, 11 + i * 3); }
  },
  llamarada(g, cielo, s, x, y, t) {
    const alto = sin(min(1, t * 1.15) * PI) * 46;
    cielo.fillStyle(0x7a3cff, 0.16 * asoma(t)).fillEllipse(x, y + 4, 52, 24);
    for (const [ancho, k, c] of [[9, 1, 0x6a2aff], [5.5, 0.72, 0xb07cff], [2.6, 0.45, 0xf4e4ff]]) cielo.fillStyle(c, 0.85).fillTriangle(x - ancho, y + 5, x + ancho, y + 5, x + sin(s.edad * 17) * 4, y + 5 - alto * k);
  },
  miradas(g, cielo, s, x, y, t) {
    for (let i = 0; i < 4; i++) {
      const abre = min(1, max(0, asoma(t, 0.2) * 2 - i * 0.25)) * ((s.edad + i * 0.7) % 1.9 < 0.12 ? 0.1 : 1);
      const [px, py] = [x + (fijo(s.semilla, i) - 0.5) * 80, y + (fijo(i, s.semilla) - 0.5) * 56];
      for (const l of [-3.5, 3.5]) cielo.fillStyle(0xd48cff, 0.95 * min(1, abre * 2)).fillEllipse(px + l, py, 4, 4.4 * abre);
    }
  },
};

DIBUJOS.silueta = (g, cielo, s, x, y, t) => dibujarSilueta(cielo, x, y, max(0, min(1, asoma(t, 0.09))) * 0.95, s.edad, sin(s.edad * 0.5) * 0.8);

export function dibujarVida(g, cielo, lista, ver) {
  for (const s of lista) if (ver(s.x, s.y) || s.que === 'bandada') DIBUJOS[s.que](g, cielo, s, medio(s.x), medio(s.y), s.edad / s.dura);
}

// Lo que flota: cuántos por pantalla, hacia dónde van (puntos por segundo) y cómo es cada uno. `n` es un número fijo de cada mota.
const AIRE = {
  pradera: { son: 26, va: [7, -5], pintar(g, x, y, r, n) { const a = max(0, sin(r * 1.7 + n * 40)); g.fillStyle(0xdcff8a, a * 0.25).fillCircle(x, y, 5).fillStyle(0xf6ffc0, a).fillCircle(x, y, 1.6); } },
  bosque: { son: 34, va: [16, 27], pintar(g, x, y, r, n) { g.fillStyle([0xb5652a, 0x8a4a22, 0xc98a34][floor(n * 3)], 0.85).fillEllipse(x + sin(r * 2 + n * 30) * 9, y, 2.5 + abs(cos(r * 3 + n * 9)) * 4, 3); } },
  montania: { son: 80, va: [-17, 42], pintar(g, x, y, r, n) { g.fillStyle(0xf0f6ff, 0.35 + n * 0.5).fillCircle(x + sin(r + n * 20) * 7, y, 0.9 + n * 1.4); } },
  pantano: { son: 26, va: [4, -12], pintar(g, x, y, r, n) { g.fillStyle(0x9fe8b0, 0.2 + max(0, sin(r * 1.2 + n * 30)) * 0.5).fillCircle(x + sin(r * 0.9 + n * 12) * 10, y, 1 + n * 1.2); if (n < 0.3) g.fillStyle(0x9fc8b0, 0.05).fillEllipse(x, y, 120, 44); } },
  desierto: { son: 60, va: [250, 32], pintar(g, x, y, r, n) { const l = 8 + n * 22; g.lineStyle(1, 0xe6c48c, 0.14 + n * 0.32).lineBetween(x, y, x - l, y - l * 0.13); } },
  abismo: { son: 40, va: [3, -26], pintar(g, x, y, r, n) { const a = 0.4 + sin(r * 3 + n * 30) * 0.35; g.fillStyle(0x9a5cff, a * 0.3).fillCircle(x + sin(r + n * 9) * 8, y, 4.5).fillStyle(0xe4c8ff, a).fillCircle(x + sin(r + n * 9) * 8, y, 1.4); } },
};
const vuelta = (v, n) => ((v % n) + n) % n;

/** Las motas viven en el mundo, no en la pantalla: al mover la cámara quedan en su lugar. */
export function dibujarAire(g, estado, vista, reloj) {
  if (estado.huella) return;
  const en = (x, y) => { const [i, j] = [floor(x / T), floor(y / T)]; return dentro(estado, i, j) ? biomaEn(estado, i, j) : null; };
  const hay = new Set();
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) hay.add(en(vista.x + (vista.width * i) / 4, vista.y + (vista.height * j) / 3));
  const cuantas = min(2, (vista.width * vista.height) / 1.4e6);
  const [W, H] = [vista.width + 80, vista.height + 80];
  for (const zona of hay) {
    if (!zona) continue;
    const { son, va, pintar } = AIRE[zona];
    for (let i = 0; i < son * cuantas; i++) {
      const n = fijo(i, 5);
      const lento = 0.6 + n * 0.8;
      const x = vista.x - 40 + vuelta(fijo(i, 1) * W + reloj * va[0] * lento - vista.x, W);
      const y = vista.y - 40 + vuelta(fijo(i, 2) * H + reloj * va[1] * lento - vista.y, H);
      if (en(x, y) === zona) pintar(g, x, y, reloj, n);
    }
  }
}
