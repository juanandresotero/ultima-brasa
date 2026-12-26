// Constructor de modelos 3D: junta cajas, conos, vigas y cristales en una sola pieza de colores planos.
// Todo queda en una geometría, así cien torres iguales cuestan lo mismo que una. `y` es siempre donde apoya.
const TAU = Math.PI * 2;
const SEIS = Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * TAU), Math.sin((i / 6) * TAU)]);
const ARRIBA = [[0, 1, 0], [0, 1, 0], [0, 1, 0]]; // el pasto recibe la misma luz que el piso
const SUBE = 1.12; // la textura oscurece un poco: se compensa acá
const APAGA = 0.48; // cuánto color pierde todo lo que no brilla: es un mundo gastado, no uno de juguete
export const APAGA_BRILLO = 0.2; // lo que brilla solo pierde un poco: sigue saltando a la vista, pero sin colores de juguete
/** Le saca color a un tono y lo entibia. */
const gastar = (c, a) => {
  const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255];
  const gris = r * 0.3 + g * 0.59 + b * 0.11;
  return (Math.round((r + (gris - r) * a) * (1 - a * 0.1)) << 16) | (Math.round((g + (gris - g) * a) * (1 - a * 0.17)) << 8) | Math.round((b + (gris - b) * a) * (1 - a * 0.26));
};

/** Muestra u oculta una pieza solo si cambia: para el motor, cada aviso es volver a acomodarla, aunque quede igual. */
export const ver = (m, si) => { if (m.visible !== si) m.setVisible(si); return m; };
export const color = (t) => (typeof t === 'number' ? t : parseInt(t.slice(1), 16));
/** Aclara (f > 1) u oscurece (f < 1) un color. */
export const tono = (c, f) => [16, 8, 0].reduce((s, b) => s | (Math.min(255, Math.round(((color(c) >> b) & 255) * f)) << b), 0);

export class Malla {
  constructor() {
    this.v = [];
    this.n = [];
    this.c = [];
    this.uv = [];
  }

  /** Triángulo que mira hacia afuera de `centro`. `tinte`: un color, o uno por punta. `normales`: una por punta, para que se vea curvo. */
  tri(a, b, c, tinte, centro, normales) {
    const [u, w] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const largo = Math.hypot(...n);
    if (largo < 1e-9) return;
    n = n.map((k) => k / largo);
    const t = Array.isArray(tinte) ? [...tinte] : [tinte, tinte, tinte];
    const suave = normales && [...normales];
    if ((a[0] - centro[0]) * n[0] + (a[1] - centro[1]) * n[1] + (a[2] - centro[2]) * n[2] < 0) {
      [b, c] = [c, b];
      [t[1], t[2]] = [t[2], t[1]];
      if (suave) [suave[1], suave[2]] = [suave[2], suave[1]];
      n = n.map((k) => -k);
    }
    // La textura se apoya según hacia dónde mira la cara, así no se estira.
    const eje = [0, 1, 2].reduce((m, k) => (Math.abs(n[k]) > Math.abs(n[m]) ? k : m), 0);
    const [i, j] = [[2, 1], [0, 2], [0, 1]][eje];
    [a, b, c].forEach((p, k) => {
      this.v.push(...p);
      this.n.push(...(suave ? suave[k] : n));
      this.c.push(color(t[k]));
      this.uv.push(p[i] * 0.8, p[j] * 0.8);
    });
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

  /** Bloque con los cantos matados: la luz los marca y no parece un cubo de prueba. */
  caja(x, y, z, ancho, alto, fondo, tinte, tapa = tono(tinte, 1.18)) {
    const c = Math.min(0.035, Math.min(ancho, alto, fondo) * 0.18);
    const vuelta = (h, d) => [[-1, -1, 1, 0], [1, -1, -1, 0], [1, -1, 0, 1], [1, 1, 0, -1], [1, 1, -1, 0], [-1, 1, 1, 0], [-1, 1, 0, -1], [-1, -1, 0, 1]]
      .map(([a, b, p, q]) => [x + a * (ancho / 2 - d) + p * c, h, z + b * (fondo / 2 - d) + q * c]);
    const [abajo, medio, arriba] = [vuelta(y, 0), vuelta(y + alto - c, 0), vuelta(y + alto, c)];
    const centro = [x, y + alto / 2, z];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      this.cara([abajo[i], abajo[j], medio[j], medio[i]], tinte, centro);
      this.cara([medio[i], medio[j], arriba[j], arriba[i]], tono(tapa, 1.12), centro);
    }
    this.cara(arriba, tapa, centro);
    if (y > 0.02) this.cara(abajo, tono(tinte, 0.6), centro);
    return this;
  }

  /** Cilindro o cono: radio abajo, radio arriba. Con 7 lados o más se redondea; con menos queda facetado. */
  tronco(x, y, z, abajo, arriba, alto, tinte, lados = 8, tapa = tono(tinte, 1.18)) {
    const redondo = lados >= 7;
    const n = redondo ? Math.max(lados, 14) : lados;
    const canto = arriba > 0.05 && alto > 0.05 ? Math.min(0.03, arriba * 0.2, alto * 0.3) : 0;
    const aro = (r, h) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, h, z + Math.sin((i / n) * TAU) * r]);
    const [a, b, c] = [aro(abajo, y), aro(Math.max(arriba, 1e-4), y + alto - canto), aro(Math.max(arriba - canto, 1e-4), y + alto)];
    const centro = [x, y + alto / 2, z];
    const sube = (abajo - arriba) / Math.max(alto, 1e-3);
    const largo = Math.hypot(1, sube);
    const normal = (i) => [Math.cos((i / n) * TAU) / largo, sube / largo, Math.sin((i / n) * TAU) / largo];
    const faja = (p, q, t, curva) => {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const [ni, nj] = curva ? [normal(i), normal(j)] : [];
        this.tri(p[i], p[j], q[j], t, centro, curva && [ni, nj, nj]);
        this.tri(p[i], q[j], q[i], t, centro, curva && [ni, nj, ni]);
      }
    };
    faja(a, b, tinte, redondo);
    if (canto) faja(b, c, tono(tapa, 1.12), false);
    if (arriba > 0.004) this.cara(c, tapa, centro);
    if (y > 0.02) this.cara(a, tono(tinte, 0.6), centro);
    return this;
  }

  /** Bola; `y` es su centro. Con 7 lados o más es lisa; con menos, una piedra despareja. */
  bola(x, y, z, r, tinte, lados = 7, aplaste = 1) {
    const lisa = lados >= 7;
    const m = lisa ? Math.max(lados, r > 0.15 ? 14 : 9) : lados + 1;
    const filas = Math.max(3, Math.round(m / 2));
    const roto = (i, j) => (lisa || i === 0 || i === filas ? 1 : 0.82 + ((Math.sin((j % m) * 12.9 + i * 78.2 + x * 37 + z * 91) * 43758.5) % 1 + 1) % 1 * 0.32);
    const hacia = (i, j) => { const [a, b] = [(i / filas) * Math.PI, (j / m) * TAU]; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; };
    const p = (i, j) => { const [a, b, c] = hacia(i, j); const k = r * roto(i, j); return [x + a * k, y + b * k * aplaste, z + c * k]; };
    const centro = [x, y, z];
    for (let i = 0; i < filas; i++) for (let j = 0; j < m; j++) {
      const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
      const [e, n, t] = [q.map(([a, b]) => p(a, b)), lisa && q.map(([a, b]) => hacia(a, b)), lisa ? tinte : tono(tinte, i ? 0.92 + ((i * 7 + j * 3) % 5) * 0.05 : 1.15)];
      this.tri(e[0], e[1], e[2], t, centro, n && [n[0], n[1], n[2]]);
      this.tri(e[0], e[2], e[3], t, centro, n && [n[0], n[2], n[3]]);
    }
    return this;
  }

  /** Tubo redondo entre dos puntos, con su radio en cada punta. `tapa` en null lo deja abierto. */
  rollo(a, b, ra, rb, tinte, tapa = tono(tinte, 1.15), lados = 10) {
    const d = [0, 1, 2].map((k) => b[k] - a[k]);
    const n = Math.hypot(...d);
    const e = d.map((k) => k / n);
    const u = Math.abs(e[1]) > 0.95 ? [1, 0, 0] : [-e[2], 0, e[0]].map((k) => k / Math.hypot(e[0], e[2]));
    const w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    const sale = (i) => { const [c, s] = [Math.cos((i / lados) * TAU), Math.sin((i / lados) * TAU)]; return [0, 1, 2].map((k) => u[k] * c + w[k] * s); };
    const aro = (p, r) => Array.from({ length: lados }, (_, i) => sale(i).map((k, q) => p[q] + k * Math.max(r, 1e-3)));
    const [p, q, centro] = [aro(a, ra), aro(b, rb), [0, 1, 2].map((k) => (a[k] + b[k]) / 2)];
    for (let i = 0; i < lados; i++) {
      const j = (i + 1) % lados;
      this.tri(p[i], p[j], q[j], tinte, centro, [sale(i), sale(j), sale(j)]);
      this.tri(p[i], q[j], q[i], tinte, centro, [sale(i), sale(j), sale(i)]);
    }
    if (tapa) { this.cara(p, tapa, centro); this.cara(q, tapa, centro); }
    return this;
  }

  /** Hoja de pasto: nace ancha, se dobla y termina en punta. Se ve de los dos lados. */
  hoja(x, z, dx, dz, alto, ancho, tinte) {
    const n = Math.hypot(dx, dz) || 1;
    const [px, pz] = [(-dz / n) * ancho, (dx / n) * ancho];
    const [a, b] = [[x - px, 0, z - pz], [x + px, 0, z + pz]];
    const [c, d] = [[x + dx * 0.35 - px * 0.7, alto * 0.62, z + dz * 0.35 - pz * 0.7], [x + dx * 0.35 + px * 0.7, alto * 0.62, z + dz * 0.35 + pz * 0.7]];
    const punta = [x + dx, alto, z + dz];
    const [bajo, claro] = [tono(tinte, 0.7), tono(tinte, 1.25)];
    for (const lado of [-1, 1]) {
      const centro = [x - dx * lado * 9, -9 * lado, z - dz * lado * 9];
      this.tri(a, b, d, [bajo, bajo, tinte], centro, ARRIBA); this.tri(a, d, c, [bajo, tinte, tinte], centro, ARRIBA); this.tri(c, d, punta, [tinte, tinte, claro], centro, ARRIBA);
    }
    return this;
  }

  /** Barra de seis lados entre dos puntos; puede afinarse en la punta. */
  viga(a, b, grosor, tinte, punta = grosor) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const n = Math.hypot(...d);
    const u = Math.abs(d[1]) / n > 0.95 ? [1, 0, 0] : [-d[2] / Math.hypot(d[0], d[2]), 0, d[0] / Math.hypot(d[0], d[2])];
    const w = [(d[1] * u[2] - d[2] * u[1]) / n, (d[2] * u[0] - d[0] * u[2]) / n, (d[0] * u[1] - d[1] * u[0]) / n];
    const marco = (p, g) => SEIS.map(([s, t]) => [0, 1, 2].map((k) => p[k] + (u[k] * s + w[k] * t) * g * 0.56));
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

  /**
   * Registra la pieza en un mundo 3D. Devuelve la clave, o null si no tiene nada.
   * `apoya`: está en el piso, y abajo se oscurece como si le faltara luz. `desde`: punto que pasa a ser su (0, 0, 0).
   * `apaga`: cuánto color pierde; 0 para lo que brilla solo.
   */
  crear(mundo, clave, { apoya = false, desde, apaga = APAGA } = {}) {
    if (!this.v.length) return null;
    for (let i = 0; i < this.c.length; i++) {
      const cerca = apoya ? 0.55 + 0.45 * Math.min(1, Math.max(0, this.v[i * 3 + 1]) / 0.6) ** 0.7 : 1;
      this.c[i] = gastar(tono(this.c[i], cerca * (this.n[i * 3 + 1] < -0.4 ? 0.7 : 1) * SUBE), apaga);
    }
    if (desde) for (let i = 0; i < this.v.length; i++) this.v[i] -= desde[i % 3];
    mundo.createGeometry(clave, this.v, this.uv, null, this.n, this.c);
    this.v = this.n = this.c = this.uv = [];
    return clave;
  }
}
