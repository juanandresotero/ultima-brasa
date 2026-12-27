// El fuego que abre y cierra las láminas (comienzo.js): la imagen no aparece ni se va, se quema.
// Cada punto tiene un turno para arder: primero lo que está cerca del fuego, y con ruido para que el borde salga roto. También hace el humo.
const [ANCHO, ALTO] = [320, 180];
const { min, max, hypot, floor } = Math;
const TINTAS = [[0, 255, 238, 190, 1], [0.012, 255, 150, 45, 1], [0.035, 196, 48, 12, 0.95], [0.085, 30, 9, 5, 0.9], [0.13, 4, 3, 5, 0]]; // del filo hacia lo que falta quemar

const azar = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
function ruido(x, y) {
  const [i, j] = [floor(x), floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
  return (azar(i, j) * (1 - u) + azar(i + 1, j) * u) * (1 - v) + (azar(i, j + 1) * (1 - u) + azar(i + 1, j + 1) * u) * v;
}
const nube = (x, y) => ruido(x, y) * 0.5 + ruido(x * 2.1 + 9, y * 2.1) * 0.27 + ruido(x * 4.3, y * 4.3 + 5) * 0.15 + ruido(x * 9, y * 9) * 0.08;
const lienzo = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export class Quema {
  /** `focos`: por dónde prende, en las medidas de la lámina (1600 x 900, el cero en el medio). */
  constructor(focos) {
    this.turno = new Float32Array(ANCHO * ALTO);
    let [menor, mayor] = [9, 0];
    for (let i = 0; i < this.turno.length; i++) {
      const [x, y] = [((i % ANCHO) / ANCHO - 0.5) * 1600, (floor(i / ANCHO) / ALTO - 0.5) * 900];
      const lejos = min(...focos.map(([fx, fy], n) => hypot(x - fx, y - fy) / 1500 + n * 0.12));
      const t = this.turno[i] = lejos * 0.62 + nube(x / 210 + 40, y / 210 + 40) * 0.5;
      menor = min(menor, t); mayor = max(mayor, t);
    }
    for (let i = 0; i < this.turno.length; i++) this.turno[i] = (this.turno[i] - menor) / (mayor - menor);
    [this.tapa, this.filo] = [lienzo(ANCHO, ALTO), lienzo(ANCHO, ALTO)];
  }

  /** Deja listas para dibujar `tapa` (lo que ya ardió si `ardido`; si no, lo que falta) y `filo` (el borde encendido). `k`: 0 nada, 1 todo. */
  arder(k, ardido) {
    const hasta = k * 1.16 - 0.02;
    const [ct, cf] = [this.tapa.getContext('2d'), this.filo.getContext('2d')];
    const [t, f] = [ct.createImageData(ANCHO, ALTO), cf.createImageData(ANCHO, ALTO)];
    for (let i = 0; i < this.turno.length; i++) {
      const falta = this.turno[i] - hasta;
      const queda = min(1, max(0, falta / 0.012 + 1));
      t.data[i * 4 + 3] = 255 * (ardido ? 1 - queda : queda);
      if (falta < -0.03 || falta > 0.13) continue;
      const p = i * 4;
      if (falta < 0) { f.data.set([255, 150, 60, 210 * (1 + falta / 0.03)], p); continue; }
      const n = TINTAS.findIndex(([d]) => d > falta);
      const [a, b] = [TINTAS[n - 1], TINTAS[n]];
      const m = (falta - a[0]) / (b[0] - a[0]);
      f.data.set([1, 2, 3, 4].map((q) => (a[q] + (b[q] - a[q]) * m) * (q === 4 ? 255 : 1)), p);
    }
    ct.putImageData(t, 0, 0); cf.putImageData(f, 0, 0);
  }
}

/** Una bocanada de humo, de 256 x 256, del color que se le pida. */
export function bocanada(semilla, [r, g, b]) {
  const hoja = lienzo(256, 256);
  const c = hoja.getContext('2d');
  const d = c.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) {
    const [x, y] = [(i % 256) / 128 - 1, floor(i / 256) / 128 - 1];
    const doblado = nube(x * 1.6 + semilla * 17, y * 1.6) * 1.4; // el humo se enrosca: el ruido se corre a sí mismo
    const denso = max(0, nube(x * 2.2 + doblado + semilla * 31, y * 2.6 + doblado) - 0.36) * 2.4;
    d.data.set([r, g, b, 255 * min(1, denso) * max(0, 1 - hypot(x, y)) ** 1.1], i * 4);
  }
  c.putImageData(d, 0, 0);
  return hoja;
}
