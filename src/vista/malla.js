// Constructor de modelos 3D: junta cajas, conos, vigas y cristales en una sola pieza de colores planos.
// Todo queda en una geometría, así cien torres iguales cuestan lo mismo que una. `y` es siempre donde apoya.
const TAU = Math.PI * 2;

export const color = (t) => (typeof t === 'number' ? t : parseInt(t.slice(1), 16));
/** Aclara (f > 1) u oscurece (f < 1) un color. */
export const tono = (c, f) => [16, 8, 0].reduce((s, b) => s | (Math.min(255, Math.round(((color(c) >> b) & 255) * f)) << b), 0);

export class Malla {
  constructor() {
    this.v = [];
    this.n = [];
    this.c = [];
  }

  /** Triángulo que mira hacia afuera de `centro`. */
  tri(a, b, c, tinte, centro) {
    const [u, w] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const largo = Math.hypot(...n);
    if (largo < 1e-9) return;
    n = n.map((k) => k / largo);
    if ((a[0] - centro[0]) * n[0] + (a[1] - centro[1]) * n[1] + (a[2] - centro[2]) * n[2] < 0) {
      [b, c] = [c, b];
      n = n.map((k) => -k);
    }
    for (const p of [a, b, c]) {
      this.v.push(...p);
      this.n.push(...n);
      this.c.push(color(tinte));
    }
  }

  /** Cara plana de tres o más puntos. */
  cara(puntos, tinte, centro) {
    for (let i = 2; i < puntos.length; i++) this.tri(puntos[0], puntos[i - 1], puntos[i], tinte, centro);
  }

  /** Prisma entre dos polígonos de la misma cantidad de puntos. */
  prisma(abajo, arriba, tinte, tapa = tinte) {
    const todos = [...abajo, ...arriba];
    const centro = [0, 1, 2].map((k) => todos.reduce((s, p) => s + p[k], 0) / todos.length);
    abajo.forEach((p, i) => { const j = (i + 1) % abajo.length; this.cara([p, abajo[j], arriba[j], arriba[i]], tinte, centro); });
    this.cara(arriba, tapa, centro);
    this.cara(abajo, tinte, centro);
    return this;
  }

  caja(x, y, z, ancho, alto, fondo, tinte, tapa = tono(tinte, 1.18)) {
    const base = (h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * ancho) / 2, h, z + (b * fondo) / 2]);
    return this.prisma(base(y), base(y + alto), tinte, tapa);
  }

  /** Cilindro o cono: radio abajo, radio arriba. */
  tronco(x, y, z, abajo, arriba, alto, tinte, lados = 8, tapa = tono(tinte, 1.18)) {
    const aro = (r, h) => Array.from({ length: lados }, (_, i) => [x + Math.cos((i / lados) * TAU) * r, h, z + Math.sin((i / lados) * TAU) * r]);
    return this.prisma(aro(abajo, y), aro(Math.max(arriba, 1e-4), y + alto), tinte, tapa);
  }

  /** Bola facetada; `y` es su centro. */
  bola(x, y, z, r, tinte, lados = 7, aplaste = 1) {
    const filas = Math.max(3, Math.round(lados / 2) + 1);
    const p = (i, j) => { const [a, b] = [(i / filas) * Math.PI, (j / lados) * TAU]; return [x + Math.sin(a) * Math.cos(b) * r, y + Math.cos(a) * r * aplaste, z + Math.sin(a) * Math.sin(b) * r]; };
    for (let i = 0; i < filas; i++) for (let j = 0; j < lados; j++) this.cara([p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], i ? tinte : tono(tinte, 1.15), [x, y, z]);
    return this;
  }

  /** Barra cuadrada entre dos puntos; puede afinarse en la punta. */
  viga(a, b, grosor, tinte, punta = grosor) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const n = Math.hypot(...d);
    const u = Math.abs(d[1]) / n > 0.95 ? [1, 0, 0] : [-d[2] / Math.hypot(d[0], d[2]), 0, d[0] / Math.hypot(d[0], d[2])];
    const w = [(d[1] * u[2] - d[2] * u[1]) / n, (d[2] * u[0] - d[0] * u[2]) / n, (d[0] * u[1] - d[1] * u[0]) / n];
    const marco = (p, g) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [0, 1, 2].map((k) => p[k] + ((u[k] * s + w[k] * t) * g) / 2));
    return this.prisma(marco(a, grosor), marco(b, Math.max(punta, 1e-3)), tinte);
  }

  /** Cristal de seis lados, inclinado hacia (dx, dz). */
  cristal(x, y, z, r, alto, tinte, dx = 0, dz = 0) {
    const aro = (radio, f) => Array.from({ length: 6 }, (_, i) => [x + dx * f + Math.cos((i / 6) * TAU) * radio, y + alto * f, z + dz * f + Math.sin((i / 6) * TAU) * radio]);
    const [a, b] = [aro(r * 0.7, 0), aro(r, 0.65)];
    const centro = [x + dx / 2, y + alto / 2, z + dz / 2];
    const punta = [x + dx, y + alto, z + dz];
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      this.cara([a[i], a[j], b[j], b[i]], tono(tinte, i % 2 ? 1 : 0.8), centro);
      this.tri(b[i], b[j], punta, tono(tinte, i % 2 ? 1.25 : 1.05), centro);
    }
    return this;
  }

  /** Aro de vigas. `eje`: 'y' acostado, 'x' parado mirando a +x. */
  aro(x, y, z, r, grosor, tinte, lados = 14, eje = 'y') {
    const p = (i) => { const a = (i / lados) * TAU; return eje === 'y' ? [x + Math.cos(a) * r, y, z + Math.sin(a) * r] : [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; };
    for (let i = 0; i < lados; i++) this.viga(p(i), p(i + 1), grosor, i % 2 ? tinte : tono(tinte, 0.85));
    return this;
  }

  /** Registra la pieza en un mundo 3D. Devuelve la clave, o null si no tiene nada. */
  crear(mundo, clave) {
    if (!this.v.length) return null;
    mundo.createGeometry(clave, this.v, null, null, this.n, this.c);
    return clave;
  }
}
