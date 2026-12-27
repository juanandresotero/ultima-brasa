// La mano que dibuja: tinta que tiembla, engorda y se afina, esquinas que se pasan de largo, sombra a rayas y acuarela mate.
// Todo sale de puntos, nunca de rectángulos ni degradés: por eso no hay dos líneas iguales. Con la misma semilla sale siempre el mismo dibujo.
import { dado, lienzo, mancha } from './materiales.js';

const TAU = Math.PI * 2;
export const TINTA = '#1b130d';
const ESCALA = Math.min(2, Math.max(1.3, globalThis.devicePixelRatio || 1));

/** Aclara (n > 0) u oscurece (n < 0) un color #rrggbb. */
export const tono = (hex, n) => `#${[1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(n > 0 ? v + (255 - v) * n : v * (1 + n)).toString(16).padStart(2, '0'); }).join('')}`;

/** Los mismos puntos, separados todos por la misma distancia. */
function parejo(pts, paso, cerrado) {
  const p = cerrado ? [...pts, pts[0]] : pts;
  const sale = [p[0]];
  let resto = paso;
  for (let i = 1; i < p.length; i++) {
    let [[x, y], [x1, y1]] = [p[i - 1], p[i]];
    let largo = Math.hypot(x1 - x, y1 - y);
    while (largo >= resto) { const t = resto / largo; x += (x1 - x) * t; y += (y1 - y) * t; largo -= resto; resto = paso; sale.push([x, y]); }
    resto -= largo;
  }
  if (!cerrado) sale.push(p.at(-1));
  return sale;
}
/** Une los puntos con curvas. */
export function suave(pts, cerrado = true) {
  const n = pts.length;
  const en = (i) => (cerrado ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const sale = [];
  for (let i = 0; i < (cerrado ? n : n - 1); i++) {
    const [a, b, c, d] = [en(i - 1), en(i), en(i + 1), en(i + 2)];
    for (let t = 0; t < 1; t += 0.125) sale.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  if (!cerrado) sale.push(pts.at(-1));
  return sale;
}
const camino = (pts) => { const p = new Path2D(); pts.forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); return p; };
const marco = (pts) => { const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])]; const [x, y] = [Math.min(...xs), Math.min(...ys)]; return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; };

export class Pluma {
  constructor(w, h, semilla = 7) {
    [this.l, this.c] = lienzo(Math.ceil(w * ESCALA), Math.ceil(h * ESCALA));
    this.c.scale(ESCALA, ESCALA);
    Object.assign(this, { w, h, d: dado(semilla * 7919 + 13) });
  }
  /** Un vaivén parejo, de -1 a 1: el pulso. */
  pulso() { const [a, b, u, v] = [this.d.r() * 9, this.d.r() * 9, this.d.entre(0.16, 0.3), this.d.entre(0.5, 0.8)]; return (t) => Math.sin(t * u + a) * 0.65 + Math.sin(t * v + b) * 0.35; }

  /** Una pasada de pluma: arranca fina, aprieta y se levanta. */
  trazo(pts, { g = 1.8, color = TINTA, alfa = 0.92, temblor = 0.8, punta = 0.2 } = {}) {
    const p = parejo(pts, 5);
    const n = p.length - 1;
    if (n < 1) return;
    const [corre, aprieta] = [this.pulso(), this.pulso()];
    const [ida, vuelta] = [[], []];
    for (let i = 0; i <= n; i++) {
      const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(n, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      const medio = (g / 2) * (punta + (1 - punta) * Math.min(1, Math.sin((Math.PI * i) / n) * 2)) * (0.85 + 0.4 * aprieta(i));
      const o = corre(i) * temblor;
      ida.push([p[i][0] + nx * (o + medio), p[i][1] + ny * (o + medio)]);
      vuelta.unshift([p[i][0] + nx * (o - medio), p[i][1] + ny * (o - medio)]);
    }
    this.c.globalAlpha = alfa; this.c.fillStyle = color; this.c.fill(camino([...ida, ...vuelta])); this.c.globalAlpha = 1;
  }
  linea(x0, y0, x1, y1, como) { this.trazo([[x0, y0], [x1, y1]], como); }

  /** El contorno, por tramos: en cada esquina levanta la pluma y se pasa un poco. Abajo se adivina el lápiz con que lo pensó. */
  contorno(pts, { g = 2.2, lapiz = true, color = TINTA, alfa = 0.95 } = {}) {
    const p = parejo(pts, 6, true);
    const n = p.length;
    const en = (i) => p[(i + n) % n];
    const giro = (i) => { const [a, b, c] = [en(i - 2), en(i), en(i + 2)]; const v = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(v), Math.cos(v))); };
    const cortes = [];
    let largo = this.d.entre(18, 40);
    for (let i = 0; i < n; i++) {
      const esquina = giro(i) > 0.75 && giro(i) >= giro(i - 1) && giro(i) > giro(i + 1);
      if (esquina || i - (cortes.at(-1) ?? -99) > largo) { cortes.push(i); largo = this.d.entre(18, 40); }
    }
    cortes.forEach((a, k) => {
      const b = k + 1 < cortes.length ? cortes[k + 1] : cortes[0] + n;
      const tramo = Array.from({ length: b - a + 1 }, (_, i) => en(a + i));
      if (tramo.length < 2) return;
      const pasa = (q, r) => { const f = this.d.entre(0.1, 0.55); return [q[0] + (q[0] - r[0]) * f, q[1] + (q[1] - r[1]) * f]; };
      tramo.unshift(pasa(tramo[0], tramo[1])); tramo.push(pasa(tramo.at(-1), tramo.at(-2)));
      if (lapiz) { const [dx, dy] = [this.d.entre(-2, 2), this.d.entre(-2, 2)]; this.trazo(tramo.map(([x, y]) => [x + dx, y + dy]), { g: 0.9, alfa: 0.4, temblor: 1.4 }); }
      this.trazo(tramo, { g: g * this.d.entre(0.75, 1.25), color, alfa, punta: 0.4 });
    });
  }

  dentro(pts, hacer) { this.c.save(); this.c.clip(camino(pts)); hacer(); this.c.restore(); }

  /** Acuarela: no cubre parejo, junta pigmento en el borde y no cae justo adentro de la línea. */
  aguada(pts, color, { corre = 1.2, borde = 1, manchas = 1 } = {}) {
    const { c, d } = this;
    const [x, y, w, h] = marco(pts);
    const f = camino(pts.map(([a, b]) => [a + corre, b + corre * 0.6]));
    c.fillStyle = color; c.fill(f);
    c.save(); c.clip(f);
    const cuantas = Math.min(90, 8 + (w * h) / 2600) * manchas;
    const [oscuro, claro] = [tono(color, -0.5), tono(color, 0.4)];
    for (let i = 0; i < cuantas; i++) {
      const [a, b, r, cual] = [x + d.r() * w, y + d.r() * h, d.entre(0.12, 0.45) * Math.min(130, Math.max(w, h)), i % 2 ? oscuro : claro];
      if (i % 3) { mancha(c, a, b, r, `${cual}26`, d.entre(0.4, 1.2)); continue; }
      const seca = camino(suave(this.ronda(a, b, r, r * d.entre(0.4, 1), 0.3))); // la mancha que se secó sola: pareja adentro, con el borde marcado
      c.fillStyle = c.strokeStyle = cual; c.globalAlpha = 0.09; c.fill(seca); c.globalAlpha = 0.12; c.lineWidth = 1.2; c.stroke(seca); c.globalAlpha = 1;
    }
    c.strokeStyle = tono(color, -0.5);
    for (const [g, a] of [[16, 0.13], [7, 0.2], [2.5, 0.3]]) { c.globalAlpha = a * borde; c.lineWidth = g; c.stroke(f); }
    c.restore();
  }

  /** Sombra a rayas. `cuanto(x, y)` dice, de 0 a 1, qué tan oscuro va cada lugar. */
  rayado(pts, cuanto, { angulo = -0.9, paso = 5, g = 1, color = TINTA, alfa = 0.6 } = {}) {
    const { d } = this;
    const [x, y, w, h] = marco(pts);
    const [cx, cy, r] = [x + w / 2, y + h / 2, Math.hypot(w, h) / 2];
    const [ux, uy] = [Math.cos(angulo), Math.sin(angulo)];
    this.dentro(pts, () => {
      for (let o = -r; o < r; o += paso * d.entre(0.7, 1.3)) {
        for (let t = -r; t < r;) {
          const largo = d.entre(12, 30);
          const [px, py] = [cx + ux * (t + largo / 2) - uy * o, cy + uy * (t + largo / 2) + ux * o];
          if (px > x - 9 && px < x + w + 9 && py > y - 9 && py < y + h + 9 && cuanto((px - x) / w, (py - y) / h) > d.r()) this.linea(cx + ux * t - uy * o, cy + uy * t + ux * o, cx + ux * (t + largo) - uy * o, cy + uy * (t + largo) + ux * o, { g, color, alfa: alfa * d.entre(0.6, 1), temblor: 0.6 });
          t += largo + d.entre(1, 5);
        }
      }
    });
  }

  /** Un rectángulo que nadie midió: esquinas corridas, lados con panza y alguna mella. */
  caja(x, y, w, h, { corre = 3, panza = 2, mella = 0, hondo = 6 } = {}) {
    const { d } = this;
    const e = () => d.entre(-corre, corre);
    const [a, b, c, f] = [[x + e(), y + e()], [x + w + e(), y + e()], [x + w + e(), y + h + e()], [x + e(), y + h + e()]];
    const sale = [];
    for (const [p, q] of [[a, b], [b, c], [c, f], [f, a]]) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [nx, ny] = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      const [v, k, n] = [this.pulso(), d.entre(-panza, panza), Math.max(3, Math.round(l / 9))];
      for (let i = 0; i < n; i++) { const t = i / n; const o = Math.sin(t * Math.PI) * k + v(i) * panza * 0.4 + (i > 1 && d.r() < mella ? d.entre(0.4, 1) * hondo : 0); sale.push([p[0] + (q[0] - p[0]) * t + nx * o, p[1] + (q[1] - p[1]) * t + ny * o]); }
    }
    return sale;
  }
  ronda(x, y, rx, ry = rx, chueco = 0.06) { const v = this.pulso(); return Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU; const f = 1 + v(i) * chueco; return [x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f]; }); }

  /** Puntadas de hilo grueso, cada una con su agujero. */
  costura(pts, { color = '#c9ad7a', largo = 9, hueco = 7, g = 2, cerrado = true } = {}) {
    const p = parejo(pts, 1.5, cerrado);
    for (let i = 0; i < p.length - 7;) {
      const fin = Math.min(p.length - 1, i + Math.round((largo * this.d.entre(0.7, 1.3)) / 1.5));
      const [[a, b], [e, f]] = [p[i], p[fin]];
      const t = this.d.entre(-1, 1);
      this.linea(a, b + 1.6, e, f + t + 1.6, { g: g + 1.4, alfa: 0.6, punta: 0.7 });
      this.linea(a, b, e, f + t, { g, color, alfa: 0.95, punta: 0.6 });
      i = fin + Math.round((hueco * this.d.entre(0.7, 1.4)) / 1.5);
    }
  }
  /** Un clavo martillado a mano, con su lágrima de óxido. */
  clavo(x, y, r = 4, color = '#6c6760') {
    mancha(this.c, x, y + r * 2.4, r * 1.7, '#7a3d1c70', 2);
    const p = this.ronda(x, y, r, r * this.d.entre(0.85, 1.05), 0.14);
    this.aguada(p, color, { corre: 0.5, manchas: 0.3 });
    this.rayado(p, (a, b) => (a + b > 1.05 ? 0.9 : 0), { paso: 2, g: 0.8 });
    this.contorno(p, { g: 1.5, lapiz: false });
  }
  grieta(x, y, largo, rumbo, g = 3) {
    const p = [[x, y]];
    for (let i = 0; i < largo / 8; i++) { rumbo += this.d.entre(-0.5, 0.5); x += Math.cos(rumbo) * 8; y += Math.sin(rumbo) * 8; p.push([x, y]); if (this.d.r() < 0.16) this.trazo([[x, y], [x + Math.cos(rumbo + 0.9) * 11, y + Math.sin(rumbo + 0.9) * 11]], { g: g * 0.5, punta: 0.1 }); }
    this.trazo(p.map(([a, b]) => [a + 1.6, b + 1.2]), { g: g * 0.6, color: '#e8d9b8', alfa: 0.25 });
    this.trazo(p, { g, punta: 0.3 });
  }

  // ——— De qué está hecho cada cosa ———
  madera(pts, color, { parada = false, nudos = 1, grietas = 1, g = 2.2 } = {}) {
    const { d } = this;
    this.aguada(pts, color);
    const [x, y, w, h] = marco(pts);
    const [largo, ancho] = parada ? [h, w] : [w, h];
    const P = (a, b) => (parada ? [x + b, y + a] : [x + a, y + b]);
    const N = Array.from({ length: nudos }, () => [d.entre(0.12, 0.88) * largo, d.entre(0.25, 0.75) * ancho, Math.min(ancho * 0.16, d.entre(6, 11))]);
    this.dentro(pts, () => {
      for (let b = d.entre(2, 6); b < ancho; b += d.entre(4, 10)) {
        const v = this.pulso();
        for (let a = -d.r() * 80; a < largo;) {
          const tramo = d.entre(50, 210);
          const linea = [];
          for (let t = a; t <= a + tramo; t += 10) {
            let o = b + v(t / 30) * 2.4;
            for (const [na, nb, nr] of N) o += (Math.sign(o - nb) || 1) * nr * 1.3 * Math.exp(-(((t - na) / (nr * 2.6)) ** 2)) * Math.exp(-Math.abs(o - nb) / (nr * 2.2)); // la veta rodea al nudo
            linea.push(P(t, o));
          }
          const claro = d.r() < 0.3;
          this.trazo(linea, { g: d.entre(0.7, 1.8), color: claro ? tono(color, 0.5) : TINTA, alfa: claro ? 0.3 : d.entre(0.3, 0.62), punta: 0.05 });
          a += tramo + d.entre(6, 46);
        }
      }
      for (const [na, nb, nr] of N) for (const f of [1, 0.62, 0.25]) { const [cx, cy] = P(na, nb); this.contorno(this.ronda(cx, cy, nr * f * (parada ? 0.7 : 1.3), nr * f * (parada ? 1.3 : 0.7), 0.12), { g: 1.3, lapiz: false, alfa: 0.75 }); }
      for (let i = 0; i < grietas; i++) { const [cx, cy] = P(i % 2 ? largo : 0, d.entre(0.2, 0.8) * ancho); this.grieta(cx, cy, Math.min(largo * 0.4, d.entre(40, 130)), (parada ? Math.PI / 2 : 0) + (i % 2 ? Math.PI : 0), 2.6); }
    });
    this.rayado(pts, (a, b) => (parada ? a : b) ** 5 * 0.95, { angulo: parada ? 0.35 : -1.1, paso: 4.5 });
    this.polvo(pts, parada ? 0.4 : 1);
    this.contorno(pts, { g });
  }
  hierro(pts, color = '#5b5a57', { golpes = 2, g = 2.4 } = {}) {
    const { c, d } = this;
    this.aguada(pts, color);
    const [x, y, w, h] = marco(pts);
    this.dentro(pts, () => {
      for (let i = 0; i < 4 + (w * h) / 2600; i++) { const [a, b] = d.r() < 0.6 ? [x + d.r() * w, d.uno([y, y + h])] : [d.uno([x, x + w]), y + d.r() * h]; mancha(c, a, b, d.entre(7, 24), d.uno(['#8a4a2499', '#a5622f73', '#5e2f1899']), d.entre(0.5, 1)); } // el óxido entra por los bordes
      for (let i = 0; i < (w * h) / 55; i++) { c.fillStyle = d.uno(['#1b130d73', '#1b130d47', '#7a3d1c8c', '#d9cdb52e']); const s = d.entre(0.5, 1.7); c.fillRect(x + d.r() * w, y + d.r() * h, s, s * d.entre(0.6, 1.5)); }
      for (let i = 0; i < golpes; i++) { // los golpes que atajó
        const [a, b, r, l] = [x + d.entre(0.15, 0.85) * w, y + d.entre(0.15, 0.85) * h, d.entre(-1.2, -0.2), d.entre(12, 34)];
        const [u, v] = [Math.cos(r) * l, Math.sin(r) * l];
        this.linea(a + 1.4, b + 1.4, a + u + 1.4, b + v + 1.4, { g: 1.6, color: '#d8ccb2', alfa: 0.4 }); this.linea(a, b, a + u, b + v, { g: 2.2, punta: 0.05 });
      }
    });
    this.rayado(pts, (a, b) => Math.max(b ** 4, a ** 6) * 0.9, { paso: 4 });
    this.polvo(pts);
    this.contorno(pts, { g });
  }
  cuero(pts, color, { g = 2.3, hilo = '#c9ad7a', adentro = null } = {}) {
    const { d } = this;
    this.aguada(pts, color, { manchas: 1.4 });
    const [x, y, w, h] = marco(pts);
    this.dentro(pts, () => { for (let i = 0; i < (w * h) / 330; i++) { const [a, b, r, q] = [x + d.r() * w, y + d.r() * h, d.entre(3, 8), d.r() * TAU]; this.trazo([0, 0.5, 1, 1.5].map((t) => [a + Math.cos(q + t) * r, b + Math.sin(q + t) * r]), { g: d.entre(0.5, 1.1), alfa: d.entre(0.18, 0.45), punta: 0.05 }); } });
    this.rayado(pts, (a, b) => b ** 4 * 0.9, { paso: 5 });
    if (adentro) this.costura(adentro, { color: hilo });
    this.contorno(pts, { g });
  }
  tela(pts, color, { g = 2, pliegues = 3 } = {}) {
    const { c, d } = this;
    this.aguada(pts, color, { manchas: 1.5 });
    const [x, y, w, h] = marco(pts);
    this.dentro(pts, () => {
      c.lineWidth = 0.6;
      for (const [n, alto] of [[h, false], [w, true]]) for (let i = 0; i < n; i += 3.4) { c.strokeStyle = i % 2 ? '#1b130d1f' : `${tono(color, 0.5)}1f`; c.beginPath(); if (alto) { c.moveTo(x + i, y); c.lineTo(x + i + d.entre(-3, 3), y + h); } else { c.moveTo(x, y + i); c.lineTo(x + w, y + i + d.entre(-3, 3)); } c.stroke(); }
      for (let i = 0; i < pliegues; i++) { const a = x + ((i + d.entre(0.2, 0.8)) / pliegues) * w; const k = d.entre(-14, 14); const p = suave([[a, y - 2], [a + k * 0.3, y + h * 0.3], [a + k, y + h * d.entre(0.55, 0.95)]], false); this.trazo(p, { g: 2, alfa: 0.7, punta: 0.05 }); this.trazo(p.map(([u, v]) => [u + 4, v]), { g: 1, alfa: 0.35 }); }
    });
    this.rayado(pts, (a, b) => b ** 5 * 0.8, { paso: 5, angulo: 0.9 });
    this.contorno(pts, { g });
  }
  piedra(pts, color, { g = 2.2, tiza = 0, punteado = 1 } = {}) {
    const { c, d } = this;
    this.aguada(pts, color);
    const [x, y, w, h] = marco(pts);
    this.dentro(pts, () => {
      for (let i = 0; i < ((w * h) / 90) * punteado; i++) { const s = d.entre(0.6, 1.8); c.fillStyle = d.uno(['#1b130d80', '#1b130d4d', '#efe6d233']); c.beginPath(); c.arc(x + d.r() * w, y + d.r() ** 0.7 * h, s / 2, 0, TAU); c.fill(); }
      for (let i = 0; i < tiza; i++) { const [a, b, l, r] = [x + d.r() * w, y + d.r() * h, d.entre(10, 40), d.entre(-0.6, 0.3)]; this.linea(a, b, a + Math.cos(r) * l, b + Math.sin(r) * l, { g: 1.2, color: '#e9e3d4', alfa: 0.28 }); }
    });
    this.rayado(pts, (a, b) => Math.max(b ** 3, a ** 5) * 0.8, { paso: 4 });
    this.contorno(pts, { g });
  }
  papel(pts, color = '#d3bd8d', { g = 1.8, quemado = 1 } = {}) {
    const { c, d } = this;
    this.aguada(pts, color, { manchas: 1.6, borde: 0.8 });
    const [x, y, w, h] = marco(pts);
    this.dentro(pts, () => {
      for (let i = 0; i < (w * h) / 420; i++) this.linea(...(([a, b]) => [a, b, a + d.entre(4, 16), b + d.entre(-1, 1)])([x + d.r() * w, y + d.r() * h]), { g: 0.6, color: d.uno(['#6b4a26', '#fff3d0']), alfa: 0.22 });
      const f = camino(pts);
      if (quemado) for (const [n, col] of [[26, '#6b3d1626'], [12, '#4a270c45'], [5, '#24120680']]) { c.lineWidth = n; c.strokeStyle = col; c.stroke(f); }
    });
    this.rayado(pts, (a, b) => Math.max(b ** 7, a ** 9) * 0.7, { paso: 5, g: 0.8, color: '#4a2f16' });
    this.contorno(pts, { g, color: '#2b1a0d' });
  }
  /** El polvo se junta arriba, donde nadie pasa la mano. */
  polvo(pts, n = 1) {
    const { c, d } = this;
    const [x, y, w] = marco(pts);
    this.dentro(pts, () => {
      for (let i = 0; i < (w / 7) * n; i++) mancha(c, x + d.r() * w, y + d.r() * 5, d.entre(5, 15), '#cfc3a82e', 0.5);
      c.fillStyle = '#e3d8bf';
      for (let i = 0; i < w * 0.9 * n; i++) { c.globalAlpha = d.entre(0.1, 0.42); const s = d.entre(0.5, 1.5); c.fillRect(x + d.r() * w, y + d.r() ** 2.6 * 22, s, s); }
      c.globalAlpha = 1;
    });
  }
  hoja(x, y, r, rumbo, color) {
    const forma = suave([[0, 0], [0.28, -0.5], [0.62, -0.42], [0.72, -0.66], [1.18, 0], [0.72, 0.66], [0.62, 0.42], [0.28, 0.5]].map(([a, b]) => { const k = b * this.d.entre(0.8, 1.15); return [x + (Math.cos(rumbo) * a - Math.sin(rumbo) * k) * r, y + (Math.sin(rumbo) * a + Math.cos(rumbo) * k) * r]; }));
    this.aguada(forma, color, { corre: 0.8, manchas: 0.4 });
    this.contorno(forma, { g: 1.3, lapiz: false });
    this.linea(x, y, x + Math.cos(rumbo) * r, y + Math.sin(rumbo) * r, { g: 0.9, alfa: 0.7 });
  }
  /** Una rama de hiedra que sigue esos puntos. */
  hiedra(pts, r = 11) {
    const p = parejo(suave(pts, false), 6);
    this.trazo(p, { g: 3.4, color: '#3b2f1f' }); this.trazo(p, { g: 1.4, color: '#8a7a55', alfa: 0.5 });
    for (let i = 1; i < p.length; i += Math.round(this.d.entre(1, 3))) { const [a, b] = [p[i - 1], p[i]]; this.hoja(b[0], b[1], r * this.d.entre(0.6, 1.2) * (1 - (i / p.length) * 0.35), Math.atan2(b[1] - a[1], b[0] - a[0]) + this.d.uno([-1, 1]) * this.d.entre(0.5, 1.5), this.d.uno(['#5d6b3d', '#4b5c3a', '#75783f', '#6b6a3a'])); }
  }
  /** El grano del papel, encima de todo lo pintado. */
  grano(n = 1) {
    const { c } = this;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = n;
    c.fillStyle = c.createPattern(tramaPapel(), 'repeat'); c.fillRect(0, 0, this.l.width, this.l.height); c.restore();
    return this.l;
  }
}
let trama;
function tramaPapel() {
  if (trama) return trama;
  const [l, c] = lienzo(320, 320);
  const d = dado(4001);
  const datos = c.createImageData(320, 320);
  for (let i = 0; i < datos.data.length; i += 4) { const v = d.r() < 0.5 ? 0 : 255; datos.data.set([v, v * 0.95, v * 0.85, d.r() ** 2 * 34], i); }
  c.putImageData(datos, 0, 0);
  return (trama = l);
}
