// Cómo se ve cada poder del héroe desde arriba: uno por uno, con su forma, su movimiento y los colores de su rama.
// PODER_MAPA: lo que pasa al tirarlo. ESTADO_MAPA: lo que lo envuelve mientras le dura.
// Dibujan sobre `g` (lo de adelante), `luz` (lo que suma brillo) y `bajo` (el piso). Sirven para el mapa y para las muestras de la ventana (lapiz.js).
import { fijo, hacia, T } from './base.js';

const { sin, cos, PI, min, max, sqrt } = Math;
const TAU = PI * 2;
const [ROJO, NARANJA, AMBAR, CLARO, CENIZA] = [0xf2541f, 0xff8a2a, 0xffb850, 0xffe9b8, 0x1c0a05];
const [ORO, LUZ, BRONCE] = [0xf2c94c, 0xfffbe6, 0x8a6414];
const [ACERO, HIELO, HONDO, GRITO] = [0x7fb2d9, 0xe3f3ff, 0x24465e, 0xff5a48];
const [VIOLETA, LILA, NOCHE, SANGRE] = [0xa77bf0, 0xecdcff, 0x150a2a, 0xe0406c];
const [VERDE, BROTE, BOSQUE, AGUA] = [0x6fd08a, 0xdcffd9, 0x1f5a35, 0x6fe3d0];

const parte = (t, a, b) => min(1, max(0, (t - a) / (b - a)));
const sale = (t) => 1 - (1 - t) ** 3; // sale rápido y llega despacio
const sube = (t) => sin(min(1, t) * PI); // va y vuelve
const rueda = (n, hacer) => { for (let i = 0; i < n; i++) hacer((i / n) * TAU, i); };

// --- Trazos ---
const puntos = (lista) => lista.map(([x, y]) => ({ x, y }));
const forma = (g, color, alfa, lista) => g.fillStyle(color, alfa).fillPoints(puntos(lista), true);
const trazo = (g, ancho, color, alfa, lista) => { g.lineStyle(ancho, color, alfa).beginPath(); lista.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokePath(); };
const arco = (g, ancho, color, alfa, x, y, r, desde, hasta) => { g.lineStyle(ancho, color, alfa).beginPath(); g.arc(x, y, max(0.1, r), desde, hasta); g.strokePath(); };
/** Resplandor de borde suave: siete discos flojitos, uno adentro del otro. */
const halo = (luz, x, y, r, color, alfa) => { luz.fillStyle(color, min(1, max(0, alfa) * 0.085)); for (let i = 7; i > 0; i--) luz.fillCircle(x, y, (r * i) / 7); };
/** Un rayo que nace ancho y termina en punta. */
const cuna = (g, color, alfa, x, y, a, desde, hasta, ancho) => { const [bx, by] = hacia(x, y, a, desde); g.fillStyle(color, alfa).fillTriangle(...hacia(bx, by, a + PI / 2, ancho), ...hacia(bx, by, a - PI / 2, ancho), ...hacia(x, y, a, hasta)); };
const estrella = (g, color, alfa, x, y, r, puntas = 4, giro = 0, hundido = 0.28) => forma(g, color, alfa, Array.from({ length: puntas * 2 }, (_, i) => hacia(x, y, giro - PI / 2 + (i * PI) / puntas, i % 2 ? r * hundido : r)));
const FLAMA = [[-1, 0], [-0.95, -0.28], [-0.4, -0.62], [0, -1], [0.42, -0.55], [0.95, -0.25], [1, 0], [0.5, 0.14], [-0.5, 0.14]];
const lengua = (g, color, alfa, x, y, ancho, alto, tuerce) => forma(g, color, alfa, FLAMA.map(([a, b]) => [x + a * ancho + tuerce * b * b, y + b * alto]));
/** Una llama con su corazón claro. */
function llama(g, x, y, alto, alfa, tuerce = 0) {
  if (alto < 2) return;
  lengua(g, ROJO, alfa, x, y, alto * 0.34, alto, tuerce);
  lengua(g, NARANJA, alfa, x, y, alto * 0.24, alto * 0.74, tuerce * 0.7);
  lengua(g, CLARO, alfa, x, y, alto * 0.13, alto * 0.42, tuerce * 0.4);
}
const cruz = (g, color, alfa, x, y, r) => g.fillStyle(color, alfa).fillRect(x - r * 0.32, y - r, r * 0.64, r * 2).fillRect(x - r, y - r * 0.32, r * 2, r * 0.64);
const CORAZON = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU; return [(16 * sin(a) ** 3) / 16, -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16]; });
const corazon = (g, color, alfa, x, y, r) => forma(g, color, alfa, CORAZON.map(([a, b]) => [x + a * r, y + b * r]));
const ESCUDO = [[0, -1.1], [0.85, -0.8], [0.85, 0.1], [0.5, 0.7], [0, 1.1], [-0.5, 0.7], [-0.85, 0.1], [-0.85, -0.8]];
const escudo = (g, color, alfa, x, y, r) => forma(g, color, alfa, ESCUDO.map(([a, b]) => [x + a * r, y + b * r]));
const gota = (g, color, alfa, x, y, r) => { g.fillStyle(color, alfa).fillCircle(x, y, r).fillTriangle(x - r * 0.92, y - r * 0.35, x + r * 0.92, y - r * 0.35, x, y - r * 2.3); };
/** Una medialuna: el lado de afuera redondo y el de adentro mordido. */
function luna(g, color, alfa, x, y, r, giro = -0.5) {
  const afuera = Array.from({ length: 15 }, (_, i) => hacia(x, y, giro + PI * 0.5 + (i / 14) * PI * 1.24, r));
  const [mx, my] = hacia(x, y, giro - 0.05, r * 0.5);
  const adentro = Array.from({ length: 13 }, (_, i) => hacia(mx, my, giro + PI * 1.62 - (i / 12) * PI * 1.0, r * 0.82));
  forma(g, color, alfa, [...afuera, ...adentro]);
}
/** Una placa de piedra con su canto iluminado. */
function placa(g, x, y, r, giro, alfa) {
  const de = (k) => Array.from({ length: 5 }, (_, i) => hacia(x, y, giro + (i / 5) * TAU, r * k * (0.85 + fijo(i, 5) * 0.3)));
  forma(g, 0x2b3a46, alfa, de(1)); forma(g, 0x8ba3b4, alfa, de(0.78));
  forma(g, 0xcfe0ea, alfa * 0.8, de(0.78).slice(0, 3));
}
const espina = (g, x, y, a, largo, ancho, alfa) => { cuna(g, HONDO, alfa, x, y, a, 0, largo + 3, ancho + 2); cuna(g, ACERO, alfa, x, y, a, 0, largo, ancho); cuna(g, HIELO, alfa, x, y, a, largo * 0.5, largo, ancho * 0.45); };
const abertura = (g, x, y, ancho, alto, color, alfa) => forma(g, color, alfa, [[x, y - alto], [x + ancho, y - alto * 0.3], [x + ancho, y + alto * 0.3], [x, y + alto], [x - ancho, y + alto * 0.3], [x - ancho, y - alto * 0.3]]);
/** El haz de una lanza: tres capas que se afinan hacia la punta. */
function haz(g, x, y, a, largo, ancho, alfa) {
  for (const [k, color, fuerza] of [[1, ORO, 0.35], [0.55, 0xffdf80, 0.75], [0.22, 0xffffff, 1]]) cuna(g, color, fuerza * alfa, x, y, a, 0, largo, ancho * k);
}

/** `dura`: segundos. `sigue`: va con el héroe. `ver(capas, datos, t)`: capas trae además `x`, `y` y el radio `r`, en puntos; `t` va de 0 a 1. */
export const PODER_MAPA = {
  // --- Brasa: fuego alrededor ---
  /** Un sol de puntas que se abre de golpe. */
  destello: { dura: 0.6, ver({ g, luz, x, y, r }, d, t) {
    const [k, f] = [sale(t), 1 - t];
    halo(luz, x, y, r * k + 12, AMBAR, f * 1.3);
    rueda(16, (a, i) => cuna(g, i % 2 ? AMBAR : CLARO, f, x, y, a, r * 0.2 * k, r * (i % 2 ? 0.72 : 1.08) * k, 10 * f + 1));
    g.lineStyle(3 * f + 1, CLARO, f).strokeCircle(x, y, r * k);
    estrella(g, 0xffffff, f, x, y, 34 * f + 6, 8, t, 0.5);
  } },
  /** Una corona de llamas que camina hacia afuera y deja el piso negro. */
  llamarada: { dura: 1.2, ver({ g, luz, bajo, x, y, r }, d, t) {
    const va = sale(min(1, t * 1.4));
    bajo.fillStyle(CENIZA, 0.55 * min(1, (1 - t) * 2)).fillCircle(x, y, r * va);
    halo(luz, x, y, r * va * 1.1, ROJO, (1 - t) * 0.8);
    for (const [k, n, alto] of [[0.5, 11, 30], [0.98, 22, 46]]) {
      const fuego = Array.from({ length: n }, (_, i) => (i / n) * TAU + k).sort((a, b) => sin(a) - sin(b)); // las de adelante tapan a las de atrás
      fuego.forEach((a, i) => { const [px, py] = hacia(x, y, a, r * va * k); llama(g, px, py + 6, alto * (0.7 + fijo(i, n) * 0.6) * sube(0.12 + t * 0.88) * (1 + sin(t * 46 + i * 2.4) * 0.16), min(1, (1 - t) * 3), cos(a) * 9 + sin(t * 30 + i) * 4); });
    }
    for (let i = 0; i < 16; i++) { const s = (t * 1.6 + fijo(i, 3)) % 1; const [px, py] = hacia(x, y, i * 2.4, r * va * fijo(i, 8)); g.fillStyle(AMBAR, (1 - s) * (1 - t)).fillCircle(px, py - s * 60, 2.6 * (1 - s) + 0.6); }
  } },
  /** Tres olas partidas en gajos que empujan, con flechas hacia afuera. */
  onda: { dura: 0.9, ver({ g, luz, x, y, r }, d, t) {
    halo(luz, x, y, r * 0.5, NARANJA, (1 - t) ** 2);
    for (let o = 0; o < 3; o++) {
      const s = parte(t, o * 0.14, 0.72 + o * 0.14);
      if (s <= 0 || s >= 1) continue;
      const lejos = r * sale(s);
      rueda(8, (a) => { const c = a + o * (PI / 8); arco(g, 15 * (1 - s) + 3, ROJO, (1 - s) * 0.55, x, y, lejos, c - 0.3, c + 0.3); arco(g, 7 * (1 - s) + 1.5, CLARO, 1 - s, x, y, lejos, c - 0.24, c + 0.24); });
    }
    const k = sale(t);
    rueda(8, (a) => { const [px, py] = hacia(x, y, a + PI / 8, r * (0.25 + k * 0.85)); const f = min(1, (1 - t) * 2); trazo(g, 5, NARANJA, f, [hacia(px, py, a + PI / 8 + 2.5, 15), [px, py], hacia(px, py, a + PI / 8 - 2.5, 15)]); });
    rueda(18, (a, i) => { const [px, py] = hacia(x, y, a, r * k * (0.6 + fijo(i, 2) * 0.35)); g.fillStyle(0x8a6a52, 0.5 * (1 - t)).fillCircle(px, py, 4 + 9 * t); }); // la tierra que levanta
  } },
  /** Brasas que caen del cielo, una por una, y revientan. */
  lluvia: { dura: 1.5, ver({ g, luz, bajo, x, y, r }, d, t) {
    rueda(14, (a) => arco(bajo, 3, NARANJA, 0.8 * min(1, (1 - t) * 3), x, y, r, a + t, a + t + 0.22));
    for (let i = 0; i < 12; i++) {
      const [px, py] = hacia(x, y, i * 2.4, r * 0.88 * sqrt(fijo(i, 21)));
      const pega = 0.14 + (i / 12) * 0.52;
      const cae = parte(t, pega - 0.14, pega);
      if (cae > 0 && cae < 1) {
        const en = (k) => [px + 95 * (1 - k), py - 270 * (1 - k)];
        trazo(g, 11, ROJO, 0.4, [en(max(0, cae - 0.42)), en(cae)]); trazo(g, 5, AMBAR, 0.9, [en(max(0, cae - 0.25)), en(cae)]);
        g.fillStyle(CLARO, 1).fillCircle(...en(cae), 6.5);
      }
      const s = parte(t, pega, pega + 0.24);
      if (s <= 0) continue;
      bajo.fillStyle(CENIZA, 0.6 * (1 - parte(t, 0.8, 1))).fillEllipse(px, py, 36, 24);
      if (s < 1) { halo(luz, px, py, 34, NARANJA, 1 - s); g.lineStyle(4 * (1 - s) + 1, CLARO, 1 - s).strokeCircle(px, py, 34 * sale(s)); rueda(6, (a) => cuna(g, AMBAR, 1 - s, px, py, a + i, 5, 12 + 26 * sale(s), 3.5)); }
      llama(g, px, py + 4, 24 * (1 - parte(t, pega + 0.1, 1)) * (1 + sin(t * 50 + i) * 0.15), 1);
    }
  } },
  /** Sale el sol: sube sobre él, abre sus rayos y dora el piso. */
  amanecer: { dura: 1.8, ver({ g, luz, bajo, x, y, r }, d, t) {
    const [nace, f] = [sale(min(1, t * 2.4)), min(1, (1 - t) * 2.2)];
    const alto = y - 14 - 50 * nace;
    bajo.fillStyle(AMBAR, 0.28 * f).fillCircle(x, y, r * nace); bajo.fillStyle(CLARO, 0.22 * f).fillCircle(x, y, r * nace * 0.6);
    halo(luz, x, y, r * nace, AMBAR, f * 0.8); halo(luz, x, alto, 100 * nace, CLARO, f);
    rueda(18, (a, i) => cuna(g, i % 2 ? AMBAR : CLARO, f * (i % 2 ? 0.45 : 0.7), x, alto, a + t * 0.9, 30 * nace, (i % 2 ? 0.55 : 0.85) * r * nace, 9));
    for (const k of [1, 0.82]) g.lineStyle(k === 1 ? 6 * f + 1 : 2, k === 1 ? NARANJA : CLARO, f).strokeCircle(x, y, r * nace * k);
    rueda(22, (a, i) => { const [px, py] = hacia(x, y, a, r * nace * 0.98); llama(g, px, py + 5, 26 * f * (1 + sin(t * 44 + i * 2) * 0.2), f, cos(a) * 6); });
    g.fillStyle(NARANJA, f).fillCircle(x, alto, 32 * nace).fillStyle(AMBAR, f).fillCircle(x, alto, 26 * nace).fillStyle(0xfffbe0, f).fillCircle(x, alto, 17 * nace);
  } },

  // --- Lanza: luz en línea ---
  /** Una lanza entera, con su hoja y sus plumas, que se clava lejos. */
  lanza: { dura: 0.65, ver({ g, luz, x, y }, d, t) {
    const [a, largo, f] = [d.angulo, d.largo * T, 1 - t];
    const va = largo * min(1, t * 4.5);
    haz(g, x, y, a, va, 22 * f + 1, f);
    const [px, py] = hacia(x, y, a, va);
    const [cx, cy] = hacia(px, py, a + PI, 34);
    forma(g, LUZ, f, [hacia(px, py, a, 14), hacia(cx, cy, a + PI / 2, 13), hacia(cx, cy, a, 9), hacia(cx, cy, a - PI / 2, 13)]);
    for (let i = 1; i < 5; i++) { const [qx, qy] = hacia(x, y, a, (va * i) / 5); trazo(g, 2.5 * f + 0.5, ORO, f, [hacia(qx, qy, a + 2.5, 20 + 14 * t), [qx, qy], hacia(qx, qy, a - 2.5, 20 + 14 * t)]); }
    if (t > 0.22) { const s = parte(t, 0.22, 0.9); halo(luz, px, py, 50, ORO, 1 - s); estrella(g, LUZ, 1 - s, px, py, 20 + 34 * s, 6, a, 0.3); }
  } },
  /** Fino y rapidísimo: una flecha con tres rayas de aire. */
  dardo: { dura: 0.42, ver({ g, luz, x, y }, d, t) {
    const [a, largo] = [d.angulo, d.largo * T];
    const [va, f] = [min(1, t / 0.6), 1 - parte(t, 0.55, 1)];
    const [px, py] = hacia(x, y, a, largo * va);
    for (const [corre, cola, ancho] of [[0, 130, 3.5], [9, 74, 2], [-9, 74, 2]]) { const lado = hacia(px, py, a + PI / 2, corre); trazo(g, ancho, corre ? ORO : LUZ, f * (corre ? 0.7 : 1), [hacia(...lado, a + PI, min(cola, largo * va)), lado]); }
    forma(g, LUZ, f, [hacia(px, py, a, 20), hacia(px, py, a + 2.45, 14), hacia(px, py, a + PI, 4), hacia(px, py, a - 2.45, 14)]);
    halo(luz, px, py, 20, ORO, f);
    if (va === 1) { const s = parte(t, 0.6, 1); rueda(5, (b) => cuna(g, LUZ, 1 - s, px, py, a + b, 6, 14 + 22 * s, 3)); }
  } },
  /** Tres hojas abiertas, unidas por un arco que barre. */
  abanico: { dura: 0.7, ver({ g, luz, x, y }, d, t) {
    const [a, largo, f, abre] = [d.angulo, d.largo * T, 1 - t, d.abanico];
    const va = largo * sale(min(1, t * 2.6));
    forma(g, ORO, 0.16 * f, [[x, y], ...Array.from({ length: 11 }, (_, i) => hacia(x, y, a + abre * (i / 5 - 1), va))]);
    for (const k of [0.45, 0.72, 1]) arco(g, 6 * f * k + 1, k === 1 ? LUZ : ORO, f * k, x, y, va * k, a - abre * 1.12, a + abre * 1.12);
    for (const giro of [-abre, 0, abre]) {
      haz(g, x, y, a + giro, va, 13 * f + 1, f);
      const [px, py] = hacia(x, y, a + giro, va);
      forma(g, LUZ, f, [hacia(px, py, a + giro, 17), hacia(px, py, a + giro + PI / 2, 10), hacia(px, py, a + giro + PI, 24), hacia(px, py, a + giro - PI / 2, 10)]);
      halo(luz, px, py, 26, ORO, f);
    }
  } },
  /** Estacas de luz que caen sobre cada uno y lo dejan atado al piso. */
  clavo: { dura: 1.7, ver({ g, luz, bajo, x, y }, d, t) {
    const [a, largo] = [d.angulo, d.largo * T];
    const rayo = 1 - parte(t, 0, 0.24);
    if (rayo > 0) haz(g, x, y, a, largo * min(1, t * 12), 18 * rayo, rayo);
    const clavados = d.blancos?.length ? d.blancos.map((b) => [b.x, b.y]) : [hacia(x, y, a, largo)];
    clavados.forEach(([px, py], i) => {
      const s = parte(t, 0.08 + (i % 5) * 0.025, 0.2 + (i % 5) * 0.025);
      if (s <= 0) return;
      const [f, pie] = [1 - parte(t, 0.82, 1), py + 8 - 150 * (1 - s) ** 2];
      forma(g, BRONCE, f, [[px - 9, pie - 50], [px + 9, pie - 50], [px, pie + 5]]); forma(g, ORO, f, [[px - 6.5, pie - 50], [px + 6.5, pie - 50], [px, pie]]); forma(g, LUZ, f, [[px - 2.5, pie - 50], [px + 2.5, pie - 50], [px, pie - 6]]);
      g.fillStyle(ORO, f).fillRect(px - 15, pie - 56, 30, 7).fillStyle(LUZ, f).fillCircle(px, pie - 61, 5);
      if (s < 1) return;
      const k = parte(t, 0.2, 0.42);
      if (k < 1) { halo(luz, px, py, 36, ORO, 1 - k); g.lineStyle(4 * (1 - k) + 1, LUZ, 1 - k).strokeEllipse(px, py + 8, 80 * sale(k), 40 * sale(k)); }
      rueda(9, (b) => { const [ex, ey] = [px + cos(b + t * 2.4) * 25, py + 8 + sin(b + t * 2.4) * 12]; bajo.lineStyle(2.5, ORO, f).strokeEllipse(ex, ey, 9, 6); }); // la cadena
    });
  } },
  /** Una columna de luz que lo atraviesa todo y parte el piso. */
  juicio: { dura: 1.4, ver({ g, luz, bajo, x, y }, d, t) {
    const [a, largo] = [d.angulo, d.largo * T];
    const junta = parte(t, 0, 0.16);
    if (junta < 1) { rueda(12, (b) => { const k = 1 - junta; trazo(g, 3, ORO, junta, [hacia(x, y, b, 20 + 90 * k), hacia(x, y, b, 8 + 50 * k)]); }); halo(luz, x, y, 60 * junta, LUZ, junta); return; }
    const [va, f] = [largo * min(1, parte(t, 0.16, 0.26)), 1 - parte(t, 0.6, 1)];
    const ancho = 48 * f * (1 + sin(t * 90) * 0.05);
    const franja = (capa, color, alfa, w) => { const [ex, ey] = hacia(x, y, a, va); forma(capa, color, alfa, [hacia(x, y, a + PI / 2, w * 0.5), hacia(ex, ey, a + PI / 2, w), hacia(ex, ey, a, w * 0.9), hacia(ex, ey, a - PI / 2, w), hacia(x, y, a - PI / 2, w * 0.5)]); };
    franja(bajo, CENIZA, 0.6 * (1 - parte(t, 0.8, 1)), 34);
    franja(luz, ORO, 0.35 * f, ancho * 1.35); franja(g, ORO, 0.55 * f, ancho); franja(g, 0xffe690, 0.85 * f, ancho * 0.68); franja(g, 0xffffff, f, ancho * 0.36);
    for (let i = 0; i < 6; i++) { const [px, py] = hacia(x, y, a, va * ((t * 3.4 + i / 6) % 1)); trazo(g, 5, LUZ, f, [hacia(px, py, a + 2.2, ancho * 1.25), hacia(px, py, a, 12), hacia(px, py, a - 2.2, ancho * 1.25)]); }
    for (const lado of [-1, 1]) trazo(g, 2.5, LUZ, f, Array.from({ length: 15 }, (_, i) => hacia(...hacia(x, y, a, (va * i) / 14), a + (lado * PI) / 2, ancho * (0.9 + fijo(i, Math.floor(t * 34), lado + 2) * 0.7)))); // relámpagos al costado
    const [px, py] = hacia(x, y, a, va);
    halo(luz, px, py, 95 * f, LUZ, f); estrella(g, 0xffffff, f, px, py, 78 * f, 8, t * 3, 0.35); estrella(g, LUZ, f, x, y, 40 * f, 6, -t * 3, 0.4);
  } },

  // --- Guardián: aguantar ---
  /** Un escudo que se planta y un grito rojo: a cada uno que lo oye le sale su aviso. */
  desafio: { dura: 1.2, ver({ g, luz, x, y, r }, d, t) {
    const f = min(1, (1 - t) * 2.5);
    for (let o = 0; o < 4; o++) { const s = parte(t, o * 0.1, 0.55 + o * 0.12); if (s > 0 && s < 1) for (const lado of [0, PI]) for (const k of [0, 9]) arco(g, 6 * (1 - s) + 1.5, k ? 0xffb0a0 : GRITO, 1 - s, x, y, r * sale(s) - k, lado - 0.75, lado + 0.75); }
    halo(luz, x, y, 70, GRITO, (1 - t) * 1.1);
    const salta = min(1, t * 6) * (1 + sin(min(1, t * 6) * PI) * 0.45);
    escudo(g, 0x3a0f0c, f, x, y - 52, 23 * salta); escudo(g, GRITO, f, x, y - 52, 20 * salta); escudo(g, 0x8a1f18, f, x, y - 52, 14 * salta);
    g.fillStyle(0xfff0e6, f).fillTriangle(x - 4.5 * salta, y - 61 * 1, x + 4.5 * salta, y - 61, x, y - 49).fillCircle(x, y - 45, 2.8 * salta);
    (d.blancos ?? []).forEach((b, i) => { const s = parte(t, 0.12 + (i % 6) * 0.03, 0.3 + (i % 6) * 0.03); if (s <= 0) return; const h = b.y - 34 - 8 * sin(s * PI); g.fillStyle(0x2a0806, f).fillCircle(b.x, h, 11 * s).fillStyle(GRITO, f).fillCircle(b.x, h, 9 * s).fillStyle(0xffffff, f).fillTriangle(b.x - 2.6, h - 6, b.x + 2.6, h - 6, b.x, h + 2).fillCircle(b.x, h + 4.5, 1.6); });
  } },
  /** Lajas de piedra que salen del piso y se le cierran encima. */
  piel: { dura: 0.9, sigue: true, ver({ g, luz, bajo, x, y }, d, t) {
    const [cierra, f] = [parte(t, 0, 0.5) ** 2, 1 - parte(t, 0.75, 1)];
    bajo.fillStyle(0x1a1512, 0.5 * f).fillEllipse(x, y + 10, 130 * (1 - cierra * 0.5), 66 * (1 - cierra * 0.5));
    rueda(9, (a, i) => { const lejos = 84 * (1 - cierra) + 25; const [px, py] = [x + cos(a + t) * lejos, y - 6 + sin(a + t) * lejos * 0.85 - sube(t * 2) * 26]; placa(g, px, py, 13, a * 2 + t * 5 * (1 - cierra), f * min(1, t * 8)); if (i % 3 === 0) g.fillStyle(0x7a6a5a, 0.6 * (1 - t)).fillCircle(px, py + 16, 4); });
    if (t > 0.5) { const s = parte(t, 0.5, 0.9); g.lineStyle(7 * (1 - s) + 1, HIELO, 1 - s).strokeCircle(x, y - 6, 28 + 26 * sale(s)); halo(luz, x, y - 6, 48, ACERO, 1 - s); rueda(10, (a) => cuna(g, 0xb8c8d4, 1 - s, x, y - 6, a, 30 + 20 * s, 42 + 34 * s, 3)); }
  } },
  /** Una zarza de púas que le brota del cuerpo hacia afuera. */
  espinas: { dura: 0.85, sigue: true, ver({ g, luz, x, y }, d, t) {
    const [k, f] = [sin(min(1, t * 1.15) * PI * 0.5 + (t > 0.7 ? (t - 0.7) * 1.5 : 0)), 1 - parte(t, 0.7, 1)];
    halo(luz, x, y - 6, 60 * k, ACERO, f * 0.8);
    rueda(18, (a, i) => { const [px, py] = hacia(x, y - 6, a + t * 0.6, 17); espina(g, px, py, a + t * 0.6, (i % 2 ? 34 : 62) * k, i % 2 ? 4.5 : 6.5, f); });
    trazo(g, 5, 0x33604a, f, Array.from({ length: 41 }, (_, i) => hacia(x, y - 6, (i / 40) * TAU, 19 + sin(i * 1.9 + t * 8) * 4))); // el tallo
    trazo(g, 2, 0x9fd0a8, f, Array.from({ length: 41 }, (_, i) => hacia(x, y - 6, (i / 40) * TAU, 19 + sin(i * 1.9 + t * 8) * 4)));
  } },
  /** Una muralla en ronda que se levanta de golpe y después se desmorona. */
  muralla: { dura: 1.5, ver({ g, luz, bajo, x, y, r }, d, t) {
    const [alza, cae] = [sale(parte(t, 0.04, 0.26)), parte(t, 0.72, 1)];
    bajo.lineStyle(20, 0x14181d, 0.6 * (1 - cae)).strokeCircle(x, y, r);
    const bloques = Array.from({ length: 24 }, (_, i) => (i / 24) * TAU).sort((a, b) => sin(a) - sin(b));
    bloques.forEach((a, i) => {
      const [px, piso] = hacia(x, y, a, r);
      const [h, w, py] = [34 * alza * (1 - cae * 0.7), (r * TAU) / 48 - 1, piso + 8 + cae * cae * 22 * fijo(i, 4)];
      const f = 1 - cae;
      g.fillStyle(0x1d2a35, f).fillRect(px - w - 1, py - h - 2, w * 2 + 2, h + 3).fillStyle(i % 2 ? 0x7795aa : 0x688599, f).fillRect(px - w, py - h, w * 2, h).fillStyle(0xc6dbea, f).fillRect(px - w, py - h, w * 2, 5 * alza);
      if (i % 2) g.fillStyle(0x1d2a35, f).fillRect(px - w * 0.6 - 1, py - h - 11 * alza, w * 1.2 + 2, 11 * alza).fillStyle(0xa9c6da, f).fillRect(px - w * 0.6, py - h - 10 * alza, w * 1.2, 10 * alza);
      g.fillStyle(0x5a5148, 0.45 * (1 - parte(t, 0.1, 0.5))).fillCircle(px, piso + 10, 14 * alza + 4);
    });
    for (let o = 0; o < 2; o++) { const s = parte(t, 0.02 + o * 0.12, 0.4 + o * 0.12); if (s > 0 && s < 1) g.lineStyle(9 * (1 - s) + 1, HIELO, 1 - s).strokeCircle(x, y, r * sale(s)); }
    halo(luz, x, y, r * 0.6, ACERO, (1 - parte(t, 0, 0.4)) * 0.8);
  } },
  /** Facetas de diamante que vuelan y se arman a su alrededor. */
  firme: { dura: 1.2, sigue: true, ver({ g, luz, x, y }, d, t) {
    const [arma, f] = [sale(parte(t, 0, 0.45)), 1 - parte(t, 0.8, 1)];
    diamante(g, x, y - 8, 1, f * arma, t * 1.2, (1 - arma) * 90);
    if (t > 0.4) { const s = parte(t, 0.4, 0.85); halo(luz, x, y - 8, 90 * sale(s) + 20, HIELO, 1 - s); rueda(8, (a, i) => cuna(g, 0xffffff, 1 - s, x, y - 8, a, 46, 60 + (i % 2 ? 44 : 84) * sale(s), 5 * (1 - s) + 1)); g.lineStyle(5 * (1 - s) + 1, 0xffffff, 1 - s).strokeCircle(x, y - 8, 44 + 60 * sale(s)); }
  } },

  // --- Sombra: moverse y pelear lejos de la luz ---
  /** Un charco de sombra del que suben zarcillos que lo envuelven. */
  paso: { dura: 1.2, sigue: true, ver({ g, luz, bajo, x, y }, d, t) {
    const [abre, f] = [sale(min(1, t * 2.5)), 1 - parte(t, 0.7, 1)];
    bajo.fillStyle(VIOLETA, 0.5 * f).fillEllipse(x, y + 12, 150 * abre, 82 * abre); bajo.fillStyle(NOCHE, 0.92 * f).fillEllipse(x, y + 12, 138 * abre, 72 * abre);
    rueda(9, (a, i) => {
      const alto = (54 + fijo(i, 6) * 30) * sin(min(1, t * 1.5) * PI * 0.5);
      const [bx, by] = [x + cos(a) * 58 * abre, y + 12 + sin(a) * 28 * abre];
      const cinta = Array.from({ length: 9 }, (_, j) => { const s = j / 8; return [bx + (x - bx) * s * s + sin(s * 5 + t * 9 + i) * 8, by - alto * s]; });
      for (let j = 1; j < 9; j++) { trazo(g, 11 * (1 - j / 9.5), NOCHE, f, [cinta[j - 1], cinta[j]]); trazo(g, 3.5 * (1 - j / 9.5), VIOLETA, f, [cinta[j - 1], cinta[j]]); }
    });
    halo(luz, x, y - 10, 46, VIOLETA, sube(t) * 0.9);
  } },
  /** Se corta el aire acá y allá, y en el medio quedan sus sombras. */
  zancada: { dura: 0.75, ver({ g, luz, x, y }, d, t) {
    const [ox, oy] = [d.de?.x ?? x, d.de?.y ?? y];
    const f = 1 - t;
    for (let i = 0; i < 6; i++) { // sus sombras, que se borran de la primera a la última
      const k = i / 5; const a = max(0, 1 - t * (2.4 - k * 1.4)); const [px, py] = [ox + (x - ox) * k, oy + (y - oy) * k - sin(k * PI) * 22];
      g.fillStyle(VIOLETA, 0.35 * a).fillEllipse(px, py - 4, 34, 46); forma(g, 0x2a1450, 0.85 * a, [[px - 10, py + 12], [px - 7, py - 10], [px, py - 16], [px + 7, py - 10], [px + 10, py + 12]]); g.fillStyle(0x2a1450, 0.85 * a).fillCircle(px, py - 20, 7.5); g.fillStyle(LILA, a).fillCircle(px - 2.5, py - 20, 1.5).fillCircle(px + 2.5, py - 20, 1.5);
    }
    for (const corre of [-14, 0, 14]) trazo(g, corre ? 2 : 4, corre ? VIOLETA : LILA, f * 0.8, [[ox + (x - ox) * min(0.9, t * 1.4), oy + (y - oy) * min(0.9, t * 1.4) + corre], [x, y + corre]]);
    for (const [px, py, s] of [[ox, oy, parte(t, 0, 0.7)], [x, y, parte(t, 0.12, 1)]]) { const abre = sube(s); abertura(g, px, py - 6, 17 * abre, 46, VIOLETA, 0.9); abertura(g, px, py - 6, 10 * abre, 38, NOCHE, 1); abertura(g, px, py - 6, 3 * abre, 30, LILA, 1); halo(luz, px, py - 6, 50, VIOLETA, abre); }
  } },
  /** Un ojo que se cierra y se deshace en niebla. */
  velo: { dura: 1.1, sigue: true, ver({ g, luz, x, y }, d, t) {
    const abre = max(0, 1 - parte(t, 0.12, 0.45) ** 2);
    const f = 1 - parte(t, 0.42, 0.62);
    const ojo = (w, h) => [...Array.from({ length: 13 }, (_, i) => [x - w + (i / 12) * 2 * w, y - 46 - sin((i / 12) * PI) * h]), ...Array.from({ length: 13 }, (_, i) => [x + w - (i / 12) * 2 * w, y - 46 + sin((i / 12) * PI) * h])];
    rueda(13, (a, i) => { const s = parte(t, 0.25 + fijo(i, 1) * 0.15, 1); if (s <= 0) return; const [px, py] = hacia(x, y - 4, a + s * 1.5, 14 + 48 * sale(s)); g.fillStyle(i % 3 ? 0x4a3a78 : 0x8e78c8, 0.5 * (1 - s)).fillCircle(px, py - s * 12, 12 + 13 * s); });
    if (f > 0) { forma(g, NOCHE, f, ojo(43, 25 * abre + 3)); forma(g, VIOLETA, f, ojo(38, 21 * abre + 1)); if (abre > 0.25) g.fillStyle(NOCHE, f).fillEllipse(x, y - 46, 25 * min(1, abre * 1.4), 36 * abre).fillStyle(LILA, f).fillEllipse(x, y - 46, 8, 22 * abre); else for (const p of [-22, -11, 0, 11, 22]) trazo(g, 3, VIOLETA, f, [[x + p, y - 44], [x + p * 1.25, y - 34]]); }
    halo(luz, x, y - 8, 60, VIOLETA, sube(t) * 0.5);
  } },
  /** Dos colmillos que se cierran, y la vida de los otros que vuela hacia él. */
  sed: { dura: 1.2, sigue: true, ver({ g, luz, x, y }, d, t) {
    const muerde = parte(t, 0, 0.3) ** 2; const f = 1 - parte(t, 0.4, 0.7);
    for (const lado of [-1, 1]) { const h = 50 * (1 - muerde); for (const px of [-15, 15]) { forma(g, 0x3c0a1e, f, [[x + px - 10, y - 8 + lado * (h + 32)], [x + px + 10, y - 8 + lado * (h + 32)], [x + px * 0.8, y - 8 + lado * (h - 3)]]); forma(g, 0xfff0f4, f, [[x + px - 7, y - 8 + lado * (h + 30)], [x + px + 7, y - 8 + lado * (h + 30)], [x + px * 0.8, y - 8 + lado * h]]); } arco(g, 5, SANGRE, f, x, y - 8, h + 32, (lado * PI) / 2 - 0.65, (lado * PI) / 2 + 0.65); }
    rueda(14, (a, i) => { const s = parte(t, 0.2 + fijo(i, 9) * 0.35, 0.62 + fijo(i, 9) * 0.35); if (s <= 0 || s >= 1) return; const [px, py] = hacia(x, y - 6, a + (1 - s) * 1.6, 105 * (1 - s * s)); gota(g, 0x5c0f2c, 1, px, py, 7); gota(g, SANGRE, 1, px, py, 5.2); g.fillStyle(0xffc4d4, 1).fillCircle(px - 1.5, py - 1, 1.6); });
    halo(luz, x, y - 6, 30 + 40 * t, SANGRE, sube(t) * 1.1);
    if (t > 0.3) { const s = parte(t, 0.3, 0.6); g.lineStyle(6 * (1 - s) + 1, SANGRE, 1 - s).strokeCircle(x, y - 6, 20 + 40 * sale(s)); }
  } },
  /** Se hace de noche a su alrededor: sube la luna y se prenden las estrellas. */
  noche: { dura: 1.8, sigue: true, ver({ g, luz, bajo, x, y }, d, t) {
    const [abre, f] = [sale(min(1, t * 2)), 1 - parte(t, 0.72, 1)];
    bajo.fillStyle(NOCHE, 0.85 * f).fillCircle(x, y, 165 * abre); g.fillStyle(0x1a0c38, 0.42 * f).fillCircle(x, y, 165 * abre);
    for (const [k, w] of [[1, 5], [0.93, 2]]) g.lineStyle(w, k === 1 ? VIOLETA : LILA, f * 0.9).strokeCircle(x, y, 165 * abre * k);
    const alto = y - 34 - 46 * abre;
    halo(luz, x, alto, 75 * abre, VIOLETA, f); luna(g, 0x4a2a90, f, x, alto, 39 * abre, -0.6); luna(g, LILA, f, x, alto, 34 * abre, -0.6);
    for (let i = 0; i < 20; i++) { const [px, py] = hacia(x, y, i * 2.4, 155 * abre * sqrt(fijo(i, 31))); if (Math.hypot(px - x, py - alto) < 42) continue; estrella(g, i % 3 ? LILA : 0xffffff, f * (0.45 + 0.55 * sin(t * 13 + i * 1.7) ** 2), px, py, 5 + fijo(i, 7) * 8, 4, 0, 0.22); }
  } },

  // --- Vida: curarse y sostener ---
  /** Un corazón que late dos veces, con cruces que suben en espiral. */
  aliento: { dura: 1.2, sigue: true, ver({ g, luz, x, y }, d, t) {
    const [f, late] = [1 - parte(t, 0.7, 1), 1 + 0.3 * sin(t * PI * 4) ** 4];
    halo(luz, x, y - 10, 62 * late, VERDE, f * 0.9);
    for (const inicio of [0.05, 0.35]) { const s = parte(t, inicio, inicio + 0.45); if (s > 0 && s < 1) g.lineStyle(5 * (1 - s) + 1, VERDE, 1 - s).strokePoints(puntos(CORAZON.map(([a, b]) => [x + a * (22 + 56 * s), y - 14 + b * (22 + 56 * s)])), true); }
    for (let i = 0; i < 12; i++) { const s = (t * 1.3 + i / 12) % 1; const a = s * 7 + i * 2.1; cruz(g, i % 2 ? VERDE : BROTE, f * sube(s), x + cos(a) * 34, y + 18 - s * 82, 5.5); }
    corazon(g, BOSQUE, f, x, y - 56, 23 * late); corazon(g, VERDE, f, x, y - 57, 19 * late); g.fillStyle(BROTE, f).fillEllipse(x - 8 * late, y - 64 * 1, 8 * late, 6 * late);
  } },
  /** Ondas de agua que vuelven hacia él y le suben por el cuerpo. */
  respiro: { dura: 1.2, sigue: true, ver({ g, luz, bajo, x, y }, d, t) {
    const f = 1 - parte(t, 0.75, 1);
    for (let i = 0; i < 4; i++) { const s = (t * 1.7 + i / 4) % 1; bajo.lineStyle(5 * s + 1, AGUA, s * f * (1 - s * 0.4)).strokeEllipse(x, y + 12, 190 * (1 - s) + 24, 104 * (1 - s) + 12); }
    for (let i = 0; i < 5; i++) { const s = (t * 1.5 + i / 5) % 1; g.lineStyle(4, i % 2 ? AGUA : 0xd6fff6, sube(s) * f).strokeEllipse(x, y + 14 - s * 60, 54 - 20 * s, 19 - 6 * s); }
    rueda(9, (a, i) => { const s = parte(t, 0.05 + fijo(i, 5) * 0.3, 0.5 + fijo(i, 5) * 0.3); if (s <= 0 || s >= 1) return; const [px, py] = hacia(x, y - 6, a + s * 2.2, 88 * (1 - s)); gota(g, 0x14564e, 1, px, py, 7); gota(g, AGUA, 1, px, py, 5.4); g.fillStyle(0xffffff, 0.9).fillCircle(px - 1.6, py - 0.5, 1.6); });
    halo(luz, x, y - 8, 30 + 34 * t, AGUA, sube(t) * 1.1);
  } },
  /** Una cúpula tranquila de luz, con luciérnagas. */
  serena: { dura: 1.4, sigue: true, ver({ g, luz, bajo, x, y }, d, t) {
    const [abre, f] = [sale(min(1, t * 1.6)), 1 - parte(t, 0.7, 1)];
    bajo.fillStyle(0xfff2b0, 0.2 * f).fillCircle(x, y, 96 * abre); halo(luz, x, y - 8, 96 * abre, 0xe8ffb0, f * 0.7);
    for (const [k, giro] of [[1, 1], [0.76, -1]]) rueda(14, (a) => arco(g, k === 1 ? 4 : 2.5, k === 1 ? VERDE : 0xfff2b0, f, x, y, 96 * abre * k, a + t * giro, a + t * giro + 0.24));
    rueda(16, (a, i) => { const [px, py] = hacia(x, y, a + sin(t * 5 + i) * 0.35, (22 + fijo(i, 14) * 68) * abre); luciernaga(g, luz, px, py - 14 * sin(t * 4 + i), f * (0.5 + 0.5 * sin(t * 12 + i * 2))); });
    lengua(g, VERDE, f, x, y - 38, 10 * abre, 27 * abre, 0); lengua(g, 0xfff8d0, f, x, y - 39, 5.5 * abre, 16 * abre, 0);
  } },
  /** Un sello en el piso, y sobre cada cosa que repara baja un haz con su cruz. */
  bendicion: { dura: 1.9, ver({ g, luz, bajo, x, y, r }, d, t) {
    const [abre, f] = [sale(min(1, t * 2)), 1 - parte(t, 0.72, 1)];
    const R = r * abre;
    bajo.fillStyle(VERDE, 0.14 * f).fillCircle(x, y, R);
    for (const [k, w, c] of [[1, 5, VERDE], [0.93, 2, BROTE], [0.62, 3, VERDE]]) g.lineStyle(w, c, f * 0.9).strokeCircle(x, y, R * k);
    for (const giro of [t * 0.7, t * 0.7 + PI / 4]) g.lineStyle(3, BROTE, f * 0.75).strokePoints(puntos(Array.from({ length: 4 }, (_, i) => hacia(x, y, giro + (i * PI) / 2, R * 0.93))), true);
    rueda(12, (a, i) => { const [px, py] = hacia(x, y, a - t * 0.5, R * 0.78); (i % 3 ? poli : cruz)(g, 0xfff2b0, f, px, py, i % 3 ? 5 : 9); });
    halo(luz, x, y, 70 * abre, VERDE, f * 0.7);
    (d.blancos ?? []).forEach((b, i) => {
      const s = parte(t, 0.15 + (i % 7) * 0.04, 0.75 + (i % 7) * 0.04);
      if (s <= 0 || s >= 1) return;
      const a = sube(s);
      forma(luz, 0xe8ffb0, 0.38 * a, [[b.x - 11, b.y - 170], [b.x + 11, b.y - 170], [b.x + 22, b.y + 12], [b.x - 22, b.y + 12]]); g.lineStyle(3, BROTE, a).strokeEllipse(b.x, b.y + 12, 48, 21);
      cruz(g, BOSQUE, a, b.x, b.y - 18 - 28 * s, 13); cruz(g, 0xf4ffe0, a, b.x, b.y - 18 - 28 * s, 10);
    });
  } },
  /** Una flor de sol que se abre entera, con el corazón en el medio. */
  sol: { dura: 1.9, sigue: true, ver({ g, luz, bajo, x, y }, d, t) {
    const [abre, f, cy] = [sale(min(1, t * 1.9)), 1 - parte(t, 0.72, 1), y - 14];
    bajo.fillStyle(0xfff2b0, 0.25 * f).fillCircle(x, y, 150 * abre); halo(luz, x, cy, 150 * abre, 0xe8ffb0, f * 0.45);
    rueda(12, (a) => cuna(g, 0xfff2b0, f * 0.55, x, cy, a + PI / 12 - t * 0.5, 40 * abre, 158 * abre, 8));
    const petalo = (a, lejos, ancho, color) => { const p = (k, w) => hacia(...hacia(x, cy, a, lejos * k), a + PI / 2, w); forma(g, color, f, [p(0.2, 0), p(0.5, ancho), p(0.78, ancho * 0.8), p(1, 0), p(0.78, -ancho * 0.8), p(0.5, -ancho)]); };
    rueda(12, (a) => { petalo(a + t * 0.4, 96 * abre, 14 * abre, BOSQUE); petalo(a + t * 0.4, 91 * abre, 11.5 * abre, VERDE); }); rueda(12, (a) => petalo(a + PI / 12 + t * 0.4, 62 * abre, 9 * abre, 0xfff2b0));
    const late = 1 + 0.14 * sin(t * 22);
    g.fillStyle(0xffd86a, f).fillCircle(x, cy, 30 * abre).fillStyle(0xfffbe0, f).fillCircle(x, cy, 24 * abre); corazon(g, VERDE, f, x, cy + 1, 15 * abre * late);
    for (let i = 0; i < 14; i++) { const s = parte(t, 0.2 + fijo(i, 2) * 0.3, 1); if (s <= 0) continue; const [px, py] = hacia(x, cy, i * 2.4 + s, 40 + 130 * s); g.fillStyle(i % 2 ? VERDE : 0xfff2b0, 1 - s).fillEllipse(px, py + s * 18, 10, 5); }
  } },
};

function poli(g, color, alfa, x, y, r) { forma(g, color, alfa, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]]); }
function luciernaga(g, luz, x, y, alfa) { halo(luz, x, y, 11, 0xe8ff8a, max(0, alfa) * 1.3); g.fillStyle(0xfcffd8, max(0, alfa)).fillCircle(x, y, 2.6); }
/** El diamante de Inquebrantable: ocho facetas alrededor del héroe. `lejos`: cuánto les falta para juntarse. */
function diamante(g, x, y, tam, alfa, brillo, lejos = 0) {
  const [cima, base, cinta] = [[0, -52], [0, 42], [[-34, -14], [-13, -8], [13, -8], [34, -14]]];
  const tonos = [0x9fd2f4, 0xe8f8ff, 0x7fb2d9, 0x5a92bc, 0xb8e0fa, 0x3f7298];
  for (let i = 0; i < 6; i++) {
    const [p, q] = [cinta[i % 3], cinta[(i % 3) + 1]];
    const punta = i < 3 ? cima : base;
    const a = Math.atan2((p[1] + q[1] + punta[1]) / 3, (p[0] + q[0] + punta[0]) / 3 || 0.01);
    const cara = [p, q, punta].map(([a1, b1]) => [x + a1 * tam + cos(a) * lejos, y + b1 * tam + sin(a) * lejos]);
    const reluce = max(0, 1 - Math.abs(((brillo * 3) % 7) - i)); // un reflejo que lo recorre
    forma(g, tonos[i], alfa * (0.3 + reluce * 0.5), cara);
    g.lineStyle(2, 0xe8f8ff, alfa * 0.95).strokePoints(puntos(cara), true);
  }
}

/** Lo que rodea al héroe mientras el poder le dura. `reloj`, en segundos; `alfa` baja cuando está por terminar. */
export const ESTADO_MAPA = {
  desafio({ g }, x, y, reloj, alfa) {
    g.lineStyle(2, GRITO, 0.55 * alfa).strokeCircle(x, y - 6, 30 + sin(reloj * 8) * 2);
    rueda(3, (a) => { const [px, py] = hacia(x, y - 6, a + reloj * 1.8, 31); escudo(g, 0x3a0f0c, alfa, px, py, 9); escudo(g, GRITO, alfa, px, py, 7); escudo(g, 0xffd0c4, alfa, px, py - 1, 3); });
  },
  piel({ g }, x, y, reloj, alfa) { rueda(6, (a, i) => { const [px, py] = [x + cos(a + reloj * 0.9) * 27, y - 6 + sin(a + reloj * 0.9) * 22]; placa(g, px, py + sin(reloj * 3 + i) * 2, 8.5, a, alfa); }); },
  espinas({ g }, x, y, reloj, alfa) {
    trazo(g, 3.5, 0x3d7257, alfa, Array.from({ length: 33 }, (_, i) => hacia(x, y - 6, (i / 32) * TAU, 24 + sin(i * 1.96 + reloj * 3) * 2.5)));
    rueda(11, (a, i) => { const [px, py] = hacia(x, y - 6, a + reloj * 0.8, 24); espina(g, px, py, a + reloj * 0.8, 13 + 3 * sin(reloj * 6 + i), 3.4, alfa); });
  },
  firme({ g, luz }, x, y, reloj, alfa) { diamante(g, x, y - 8, 0.92 + sin(reloj * 4) * 0.02, alfa, reloj); halo(luz, x, y - 8, 46, ACERO, 0.5 * alfa); },
  paso({ g, bajo }, x, y, reloj, alfa) {
    bajo.fillStyle(VIOLETA, 0.4 * alfa).fillEllipse(x, y + 12, 64 + sin(reloj * 4) * 4, 32); bajo.fillStyle(NOCHE, 0.95 * alfa).fillEllipse(x, y + 12, 57 + sin(reloj * 4) * 4, 26);
    for (let i = 0; i < 6; i++) { const s = (reloj * 0.8 + i / 6) % 1; g.fillStyle(i % 2 ? 0x2a1450 : VIOLETA, 0.75 * alfa * (1 - s)).fillCircle(x + sin(i * 2.6 + reloj * 2) * 22, y + 12 - s * 44, 6 * (1 - s) + 1); }
  },
  velo({ g }, x, y, reloj, alfa) { rueda(7, (a, i) => { const [px, py] = [x + cos(a + reloj * 0.8) * 22, y - 2 + sin(a + reloj * 0.8) * 13]; g.fillStyle(i % 2 ? 0x6a58a0 : 0x3a2c60, 0.32 * alfa).fillEllipse(px, py + sin(reloj * 2 + i) * 5, 30, 17); }); },
  sed({ g, luz }, x, y, reloj, alfa) {
    halo(luz, x, y - 6, 26 + sin(reloj * 7) * 4, SANGRE, 0.6 * alfa);
    for (let i = 0; i < 6; i++) { const s = (reloj * 0.75 + i / 6) % 1; const [px, py] = hacia(x, y - 6, i * 1.05 + reloj + s * 2, 46 * (1 - s) + 6); gota(g, SANGRE, alfa * sube(s), px, py, 4); }
  },
  noche({ g, luz, bajo }, x, y, reloj, alfa) {
    bajo.fillStyle(NOCHE, 0.7 * alfa).fillCircle(x, y, 52); halo(luz, x, y - 44, 26, VIOLETA, 0.7 * alfa); luna(g, LILA, alfa, x, y - 60 + sin(reloj * 2) * 2, 13, -0.6);
    rueda(6, (a, i) => { const [px, py] = [x + cos(a + reloj * 1.3) * 42, y - 6 + sin(a + reloj * 1.3) * 28]; estrella(g, i % 2 ? LILA : 0xffffff, alfa * (0.5 + 0.5 * sin(reloj * 6 + i * 2) ** 2), px, py, 7, 4, 0, 0.22); });
  },
  serena({ g, luz, bajo }, x, y, reloj, alfa) {
    bajo.fillStyle(0xfff2b0, 0.14 * alfa).fillCircle(x, y, 62);
    rueda(12, (a) => arco(g, 2.5, VERDE, 0.75 * alfa, x, y, 60, a + reloj * 0.4, a + reloj * 0.4 + 0.26));
    rueda(8, (a, i) => luciernaga(g, luz, x + cos(a + reloj * 0.7) * (26 + 22 * fijo(i, 3)), y - 8 + sin(a * 2 + reloj) * 24, alfa * (0.55 + 0.45 * sin(reloj * 5 + i * 2))));
  },
};

/** Los que le están durando: [id, segundos que le quedan]. */
export function losQueDuran(h, tiempo) {
  return [['desafio', h.desafioHasta], ['paso', h.pasoHasta], ...(h.dones ?? []).map((d) => [d.id, d.hasta])].filter(([id, hasta]) => ESTADO_MAPA[id] && hasta > tiempo).map(([id, hasta]) => [id, hasta - tiempo]);
}
