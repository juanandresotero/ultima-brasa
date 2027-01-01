// El Meteoro (el poder de dios) y los meteoritos que caen solos: la roca al rojo, la cola de fuego y humo, el estallido y el cráter que queda ardiendo.
// Todo sale del momento en que se mira: no guarda nada entre cuadros, así la pausa y la velocidad del juego no lo desarman.
import { fijo, medio, T } from './base.js';

const { sin, cos, PI, min, max, sqrt, floor, hypot } = Math;
const [PISO, LAVA, HUMO, FUEGO, ROCA, LUZ] = [2.95, 6.9, 7.01, 7.02, 7.03, 7.04]; // a qué altura va cada capa
const [SUMA, TAPA] = ['ADD', 'NORMAL'];
const parte = (t, desde, hasta) => min(1, max(0, (t - desde) / (hasta - desde)));
const FRENTE = { x: 0.55, y: -0.835 }; // de dónde viene: arriba y a la derecha

export const RADIO_ROCA = { meteoro: 46, meteorito: 17 };
export const DURA_IMPACTO = { meteoro: 34, meteorito: 9 };

export class Meteoros {
  constructor(escena) {
    this.escena = escena;
    this.usados = 0;
    this.imagenes = [];
    pintarTexturas(escena.textures);
  }

  empezar() { this.usados = 0; }

  terminar() { for (let i = this.usados; i < this.imagenes.length; i++) this.imagenes[i].setVisible(false); }

  poner(clave, x, y, tam, alfa, { alto = tam, giro = 0, tinte = 0xffffff, capa = FUEGO, modo = SUMA } = {}) {
    if (alfa <= 0.01 || tam < 0.5) return;
    const m = this.imagenes[this.usados] ?? (this.imagenes[this.usados] = this.escena.add.image(0, 0, clave));
    this.usados++;
    m.setVisible(true).setTexture(clave).setPosition(x, y).setDisplaySize(tam, alto).setAlpha(min(1, alfa)).setRotation(giro).setTint(tinte).setDepth(capa).setBlendMode(modo);
  }

  /** Viene cayendo. `k` va de 0 a 1. */
  caida(g, z, k, reloj) {
    const [x, y, R] = [medio(z.x), medio(z.y), RADIO_ROCA[z.que]];
    const grande = z.que === 'meteoro';
    const lejos = (1 - k ** 1.35) * (grande ? 900 : 620);
    const [px, py] = [x + FRENTE.x * lejos, y + FRENTE.y * lejos];
    const giro = Math.atan2(FRENTE.y, FRENTE.x);
    this.avisar(g, z, k, reloj, x, y, grande);
    // La cola: humo atrás de todo, fuego adelante. Cada bocanada quedó donde la roca pasó.
    const N = grande ? 26 : 16;
    for (let i = N; i >= 0; i--) {
      const f = i / N;
      const s = floor(reloj * 24) + i;
      const d = R * (0.4 + f * (grande ? 9 : 11));
      const corre = (fijo(s, i, 3) - 0.5) * R * (0.25 + f * 1.5);
      const [qx, qy] = [px + FRENTE.x * d - FRENTE.y * corre, py + FRENTE.y * d + FRENTE.x * corre];
      if (f > 0.3) this.poner('mt-humo', qx, qy, R * (1.4 + f * 3), 0.5 * (1 - f) * parte(f, 0.3, 0.5) * 1.6, { giro: s, tinte: 0x3a2c28, capa: HUMO, modo: TAPA });
      if (f < 0.75) this.poner('mt-humo', qx, qy, R * (2.5 - f * 1.5), 0.85 * (1 - f / 0.75), { giro: s * 2, tinte: f < 0.14 ? 0xffe9b0 : f < 0.34 ? 0xffa03c : f < 0.55 ? 0xf0561c : 0x9c2410 });
    }
    // Tres lenguas largas que le abrazan el cuerpo, y chispas que se le desprenden.
    for (const [ancho, largo, tinte, alfa] of [[3.6, 9, 0xc8320c, 0.55], [2.5, 6.8, 0xff8a26, 0.75], [1.3, 4.6, 0xfff0c0, 0.8]]) {
      const l = R * largo * (0.94 + sin(reloj * 31 + largo) * 0.06);
      this.poner('mt-cola', px + FRENTE.x * (l / 2 - R * 1.2), py + FRENTE.y * (l / 2 - R * 1.2), l, alfa, { alto: R * ancho, giro, tinte });
    }
    for (let i = 0; i < (grande ? 22 : 9); i++) {
      const f = (reloj * 1.7 + fijo(i, 5)) % 1;
      const d = R * (0.6 + f * 8);
      const corre = (fijo(i, 9) - 0.5) * R * (1.4 + f * 3.4);
      this.poner('luz', px + FRENTE.x * d - FRENTE.y * corre, py + FRENTE.y * d + FRENTE.x * corre + f * f * 30, (grande ? 9 : 5) * (1.2 - f), 1 - f, { tinte: 0xffd890 });
    }
    this.poner('luz', px, py, R * 7, 0.55, { tinte: 0xff6a1c });
    this.poner('mt-roca', px, py, R * 2.3, 1, { giro: -reloj * 5, capa: ROCA, modo: TAPA });
    // El aire que empuja adelante se pone blanco.
    this.poner('luz', px - FRENTE.x * R * 0.75, py - FRENTE.y * R * 0.75, R * 2.1, 0.75, { alto: R * 1.1, giro: giro + PI / 2, tinte: 0xfff0c8, capa: LUZ });
  }

  /** El suelo donde va a pegar: la sombra que se junta y, en el grande, el suelo que se raja al rojo. */
  avisar(g, z, k, reloj, x, y, grande) {
    const r = z.radio * T;
    this.poner('luz', x, y + 4, (grande ? 300 : 110) * (1.35 - k * 0.55), 0.25 + k * 0.5, { alto: (grande ? 210 : 70) * (1.35 - k * 0.55), tinte: 0x000000, capa: PISO, modo: TAPA });
    if (!grande) return;
    this.poner('luz', x, y, r * 2.2, 0.15 + k * 0.4, { tinte: 0xff4a10, capa: LAVA });
    this.poner('mt-lava', x, y, r * 1.7 * (0.5 + k * 0.5), k * 0.75, { giro: fijo(z.x, z.y) * 6, tinte: 0xff7a30, capa: LAVA });
    const cierra = r * (1.35 - k * 0.35);
    g.lineStyle(7, 0x2a0a04, 0.5).strokeCircle(x, y, r).lineStyle(2.5, 0xff7a3a, 0.45 + k * 0.5).strokeCircle(x, y, r);
    for (let i = 0; i < 12; i++) { // púas de luz que se cierran sobre el borde
      const a = (i / 12) * PI * 2 + reloj * 0.6;
      const [c, s, l] = [cos(a), sin(a), i % 3 ? 10 : 22];
      g.fillStyle(0xffc27a, 0.35 + k * 0.6).fillTriangle(x + c * (cierra + l) - s * 5, y + s * (cierra + l) + c * 5, x + c * (cierra + l) + s * 5, y + s * (cierra + l) - c * 5, x + c * cierra, y + s * cierra);
    }
  }

  /** Pegó. `s`: segundos desde el golpe. */
  impacto(d, s, luz) {
    const [x, y, r] = [medio(d.x), medio(d.y), d.radio * T];
    const grande = d.que === 'meteoro';
    const giro = fijo(d.x, d.y) * 6;
    const total = DURA_IMPACTO[d.que];
    if (grande) this.crater(x, y, r, giro, s, d.dura, total, d);
    else this.poner('mt-lava', x, y + 3, r * 1.5, 0.7 * (1 - parte(s, 0.2, 4)), { alto: r, giro: 0, tinte: 0xff8a40, capa: LAVA });
    if (s > 3.2) return;
    // El fogonazo y las ondas que barren el piso.
    this.poner('luz', x, y, r * 5.5, 0.7 - parte(s, 0, 0.35) * 0.7, { tinte: 0xffd9a0, capa: LUZ });
    this.poner('luz', x, y - r * 0.1, r * 1.9, 0.85 - parte(s, 0.05, 0.6) * 0.85, { capa: LUZ });
    for (const [desde, dura, alcance, tinte] of [[0, 0.55, 1.5, 0xfff0d0], [0.08, 0.8, 1.15, 0xff8a34]]) {
      const k = parte(s, desde, desde + dura);
      if (k > 0 && k < 1) this.poner('mt-onda', x, y, r * 2 * alcance * sqrt(k), (1 - k) ** 1.3, { alto: r * 1.72 * alcance * sqrt(k), tinte, capa: LUZ });
    }
    const N = grande ? 20 : 9;
    for (let i = 0; i < N; i++) { // el anillo de polvo que rueda para afuera
      const k = parte(s, 0.02, 1.5 + fijo(i, 4) * 0.7);
      const a = (i / N) * PI * 2 + fijo(i, 2) * 0.4;
      const lejos = r * (0.35 + (1 - (1 - k) ** 3) * (0.8 + fijo(i, 3) * 0.3));
      this.poner('mt-humo', x + cos(a) * lejos, y + sin(a) * lejos * 0.82 - k * 12, r * (0.35 + k * 0.55), 0.62 * (1 - k), { giro: a + k, tinte: 0x6a5444, capa: HUMO, modo: TAPA });
    }
    const P = grande ? 24 : 9;
    for (let i = 0; i < P; i++) { // la columna: arranca blanca, se pone roja y termina en humo
      const k = parte(s, fijo(i, 6) * 0.16, 0.85 + fijo(i, 7) * 0.9);
      if (k <= 0 || k >= 1) continue;
      const sube = r * (0.15 + fijo(i, 8) * 1.25) * (1 - (1 - k) ** 2);
      const [qx, qy] = [x + (fijo(i, 11) - 0.5) * r * (0.7 + k * 0.7), y - sube];
      const tam = r * (0.4 + k * 0.55);
      this.poner('mt-humo', qx, qy - r * 0.12 * k, tam * 1.2, 0.6 * parte(k, 0.3, 0.55) * (1 - k), { giro: i + k, tinte: 0x231a18, capa: HUMO, modo: TAPA });
      this.poner('mt-humo', qx, qy, tam, 0.95 * (1 - parte(k, 0.1, 0.72)), { giro: i - k, tinte: k < 0.16 ? 0xfff0c8 : k < 0.36 ? 0xffa63c : 0xe0481a });
    }
    for (let i = 0; i < (grande ? 14 : 5); i++) { // los pedazos que vuelan, cada uno con su chispa atrás
      const dura = 0.7 + fijo(i, 12) * 0.7;
      if (s >= dura) continue;
      const a = i * 2.399 + giro;
      const tam = (grande ? 24 : 11) * (0.45 + fijo(i, 14) * 0.75);
      const en = (q) => { const k = max(0, q) / dura; return [x + cos(a) * r * (0.75 + fijo(i, 13) * 0.75) * k, y + sin(a) * r * 0.8 * k - sin(k * PI) * r * (0.45 + fijo(i, 15) * 0.6)]; };
      for (let j = 1; j < 6; j++) this.poner('luz', ...en(s - j * 0.03), tam * (1.4 - j * 0.18), 0.6 - j * 0.09, { tinte: j < 3 ? 0xffc060 : 0xf0561c });
      this.poner('mt-roca', ...en(s), tam, 1, { giro: s * 9 + i, capa: ROCA, modo: TAPA });
    }
    if (s < 0.5) for (let i = 0; i < 16; i++) { // rayos de chispas pegados al piso
      const [a, k] = [i * 0.3927 + giro, s / 0.5];
      const [de, hasta] = [r * k * 0.9, r * (0.25 + k * 1.1)];
      luz.lineStyle(4 * (1 - k) + 1, 0xffc878, 1 - k).lineBetween(x + cos(a) * de, y + sin(a) * de * 0.85, x + cos(a) * hasta, y + sin(a) * hasta * 0.85);
    }
  }

  /** El cráter: tierra levantada, lava en las grietas y llamas mientras quema. Después se enfría y se borra de a poco. */
  crater(x, y, r, giro, s, arde, total, d) {
    const queda = 1 - parte(s, total - 6, total);
    const caliente = 1 - parte(s, arde - 1, arde + 5);
    const late = 0.82 + sin(s * 5) * 0.1 + sin(s * 11.3) * 0.08;
    this.poner('mt-crater', x, y, r * 2.15 * min(1, 0.5 + s * 5), queda, { giro, capa: PISO, modo: TAPA });
    this.poner('mt-lava', x, y, r * 1.9, caliente * late, { giro, tinte: s < 0.8 ? 0xffd080 : 0xff7a2c, capa: LAVA });
    this.poner('luz', x, y, r * 2.5, caliente * 0.5 * late, { tinte: 0xff4a10, capa: LAVA });
    const prende = parte(s, 0.25, 0.8) * (1 - parte(s, arde - 0.8, arde));
    for (let i = 0; i < 26 && prende > 0; i++) { // llamas repartidas por toda la zona que quema
      const a = i * 2.399 + giro;
      const lejos = r * 0.92 * sqrt((i + 0.5) / 26);
      const [fx, fy] = [x + cos(a) * lejos, y + sin(a) * lejos];
      const alto = r * (0.2 + fijo(i, d.x, d.y) * 0.2) * prende * (0.85 + sin(s * 9 + i * 2) * 0.15);
      const mece = sin(s * 6 + i * 1.7) * 0.16;
      this.poner('luz', fx, fy, alto * 1.7, 0.4 * prende, { alto: alto * 0.9, tinte: 0xff5a14 });
      for (const [k, tinte, alfa] of [[1, 0xd83c10, 0.8], [0.72, 0xff8a26, 0.9], [0.42, 0xffe7a8, 0.95]]) { // tres lenguas, una adentro de la otra
        this.poner('mt-cola', fx + mece * alto * k * 0.5, fy - alto * k * 0.42, alto * k, alfa * prende, { alto: alto * k * 0.5, giro: -PI / 2 + mece * (1.3 - k * 0.3), tinte });
      }
      const k = (s * 0.9 + fijo(i, 2)) % 1; // la chispa que se le escapa
      this.poner('luz', fx + sin(k * 6 + i) * 9, fy - alto * (0.6 + k * 1.5), 7 * (1.2 - k), (1 - k) * prende, { tinte: 0xffc060 });
    }
    for (let i = 0; i < 5; i++) { // el humo sigue saliendo cuando ya no queda fuego
      const k = (s * 0.22 + i / 5) % 1;
      this.poner('mt-humo', x + (fijo(i, 21) - 0.5) * r * 0.9 + k * 34, y - k * r * 0.95, r * (0.25 + k * 0.5), 0.34 * min(1, k * 5) * (1 - k) * queda * parte(s, 1, 2), { giro: k + i, tinte: 0x2c2523, capa: HUMO, modo: TAPA });
    }
  }

  /** La piedra que quedó clavada, esperando que la recojan. */
  clavada(m, reloj) {
    const [x, y] = [medio(m.x), medio(m.y)];
    const late = 0.75 + sin(reloj * 2.6 + m.x) * 0.25;
    this.poner('luz', x, y, 86, 0.42 * late, { tinte: 0xff7a34 });
    this.poner('mt-roca', x, y - 1, 33, 1, { giro: fijo(m.x, m.y) * 6, capa: ROCA, modo: TAPA });
    this.poner('luz', x, y, 30, 0.3 * late, { tinte: 0xffb060, capa: LUZ });
  }
}

/** Ruido suave de varias capas, entre 0 y 1. */
function ruido(x, y, sal) {
  let [suma, peso, total] = [0, 1, 0];
  for (let o = 0; o < 4; o++) {
    const [ix, iy] = [floor(x), floor(y)];
    const [u, v] = [x - ix, y - iy].map((n) => n * n * (3 - 2 * n));
    const [a, b, c, d] = [fijo(ix, iy, sal), fijo(ix + 1, iy, sal), fijo(ix, iy + 1, sal), fijo(ix + 1, iy + 1, sal)];
    suma += peso * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
    total += peso; peso *= 0.5; x = x * 2 + 7; y = y * 2 + 3;
  }
  return suma / total;
}

/** Qué tan cerca está un punto de una grieta (1 = en la grieta): el borde entre los pedazos de un mosaico desparejo. */
function grieta(x, y, sal, fina) {
  x += (ruido(x * 1.7, y * 1.7, sal + 5) - 0.5) * 0.7; y += (ruido(x * 1.7, y * 1.7, sal + 9) - 0.5) * 0.7;
  let [uno, dos] = [9, 9];
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const [cx, cy] = [floor(x) + i, floor(y) + j];
    const d = hypot(cx + fijo(cx, cy, sal) - x, cy + fijo(cx, cy, sal + 1) - y);
    if (d < uno) [uno, dos] = [d, uno]; else if (d < dos) dos = d;
  }
  return max(0, 1 - (dos - uno) / fina);
}

/** Pinta un dibujo punto por punto: `color(u, v)` recibe de -1 a 1 y devuelve [r, g, b, a] de 0 a 1. */
function pintar(texturas, clave, ancho, alto, color) {
  const lienzo = texturas.createCanvas(clave, ancho, alto);
  const ctx = lienzo.getContext();
  const foto = ctx.createImageData(ancho, alto);
  for (let j = 0, n = 0; j < alto; j++) for (let i = 0; i < ancho; i++) for (const c of color((i + 0.5) / ancho * 2 - 1, (j + 0.5) / alto * 2 - 1)) foto.data[n++] = max(0, min(1, c)) * 255;
  ctx.putImageData(foto, 0, 0);
  lienzo.refresh();
}

function pintarTexturas(texturas) {
  if (texturas.exists('mt-roca')) return;
  pintar(texturas, 'mt-roca', 160, 160, (u, v) => {
    const a = Math.atan2(v, u);
    const borde = 0.8 + (ruido(cos(a) * 1.8 + 5, sin(a) * 1.8 + 5, 1) - 0.5) * 0.42; // no es una bola: tiene golpes
    const d = hypot(u, v) / borde;
    if (d > 1.04) return [0, 0, 0, 0];
    const alto = (p, q) => ruido(p * 3.2 + 9, q * 3.2 + 9, 2);
    const h = alto(u, v);
    const [nx, ny, nz] = [u / borde - (alto(u + 0.04, v) - h) * 7, v / borde - (alto(u, v + 0.04) - h) * 7, sqrt(max(0, 1 - d * d)) + 0.25];
    const luz = max(0, (-nx * 0.5 - ny * 0.65 + nz * 0.6) / hypot(nx, ny, nz));
    const base = (0.1 + luz * 0.52) * (0.7 + h * 0.6);
    const g = grieta(u * 2.6 + 4, v * 2.6 + 4, 3, 0.17) ** 1.4;
    const filo = parte(d, 0.8, 1) * 0.6; // el canto, al rojo
    return [base * 1.02 + g * 1.1 + filo, base * 0.82 + g * g * 0.72 + filo * 0.32, base * 0.78 + g ** 4 * 0.45 + filo * 0.06, (1.04 - d) / 0.05];
  });
  pintar(texturas, 'mt-humo', 128, 128, (u, v) => {
    const d = hypot(u, v);
    const n = ruido(u * 2.4 + 20, v * 2.4 + 20, 4);
    const tono = 0.72 + n * 0.4 - (u + v) * 0.08;
    return [tono, tono, tono, parte(1 - d + (n - 0.5) * 0.9, 0.08, 0.75) * (1 - parte(d, 0.75, 1))];
  });
  pintar(texturas, 'mt-cola', 256, 96, (u, v) => { // la cabeza a la izquierda, la punta a la derecha
    const f = (u + 1) / 2;
    const ancho = (f < 0.12 ? sqrt(f / 0.12) : (1 - (f - 0.12) / 0.88) ** 0.8) * 0.92;
    const n = ruido(f * 5, v * 5 + 30, 6);
    const a = ancho <= 0.01 ? 0 : (1 - parte(Math.abs(v) / ancho + (n - 0.5) * f * 1.5, 0.15, 1)) * (1 - f) ** 0.6;
    return [1, 1, 1, a];
  });
  pintar(texturas, 'mt-onda', 256, 256, (u, v) => {
    const d = hypot(u, v);
    return [1, 1, 1, d > 1 ? 0 : parte(d, 0.55, 0.95) ** 3 * (1 - parte(d, 0.95, 1))];
  });
  const rajado = (u, v) => grieta(u * 3.4 + 11, v * 3.4 + 11, 8, 0.13);
  pintar(texturas, 'mt-lava', 320, 320, (u, v) => {
    const d = hypot(u, v) + (ruido(u * 3 + 40, v * 3 + 40, 9) - 0.5) * 0.35;
    const cae = 1 - parte(d, 0.2, 0.92);
    const g = rajado(u, v) ** 1.5 * cae + (1 - parte(d, 0, 0.3)) * 0.75;
    return [1, 0.72 + g * 0.28, 0.5 + g * 0.4, g];
  });
  pintar(texturas, 'mt-crater', 320, 320, (u, v) => {
    const n = ruido(u * 4 + 50, v * 4 + 50, 10);
    const d = hypot(u, v) + (n - 0.5) * 0.3;
    const alza = max(0, 1 - Math.abs(d - 0.52) / 0.13); // el borde de tierra levantada
    const luz = (-u * 0.55 - v * 0.75) / max(0.2, hypot(u, v)); // de un lado le da la luz; del otro, sombra
    const tono = 0.045 + n * 0.07 + alza * (0.13 + luz * 0.12) - rajado(u, v) * 0.05;
    return [tono * 1.25, tono * 1.02, tono * 0.88, (1 - parte(d, 0.5, 0.95)) * 0.95];
  });
}
