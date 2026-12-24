// Pinceles para los modelos: volúmenes con luz de arriba a la izquierda, material y contorno.
// Todo se dibuja en un lienzo común; (0, 0) es el centro de la casilla, a ras del piso, y hacia arriba es negativo.

/** Materiales: luz, medio, sombra y contraluz. */
export const M = {
  piedra: ['#d3d9d4', '#929c95', '#525c56', '#272d2a'],
  roca: ['#c3ccd1', '#808c93', '#465057', '#20262a'],
  madera: ['#e0ad72', '#a8713d', '#653f1e', '#321f0f'],
  leña: ['#a67a4e', '#6f4a2a', '#3f2816', '#1f130a'],
  metal: ['#eef3f5', '#9aa6ae', '#515d66', '#20272c'],
  negro: ['#87949c', '#4a555d', '#283036', '#0e1215'],
  oro: ['#fff0b8', '#ecbb50', '#a06f1d', '#4d340b'],
  cobre: ['#ffc99c', '#c9773f', '#7a3d1a', '#3b1a09'],
  ladrillo: ['#c98a6b', '#94543c', '#5a2e20', '#2c150e'],
  teja: ['#e8715c', '#b5402f', '#6f2018', '#36100b'],
  tierra: ['#8a6c49', '#5f4730', '#3a2a1b', '#1c140c'],
  hueso: ['#f3ead0', '#c4b48e', '#7d6e4f', '#3c3423'],
  hielo: ['#f2fdff', '#8fdcf6', '#2f8fbb', '#12486b'],
  cristal: ['#e9fffe', '#74e6e3', '#239aa3', '#0c4d57'],
  hierro: ['#ffc7a0', '#d0794a', '#7c3d20', '#371a0d'],
  hoja: ['#8fc979', '#4b8f53', '#23543a', '#0f2a20'],
  esporas: ['#eaffb5', '#9fdc52', '#4f8424', '#223f10'],
};
const BORDE = '#0b0d0e';
const APLASTE = 0.52; // cuánto se achata un círculo visto desde arriba y adelante

export const lineal = (c, x0, y0, x1, y1, ...colores) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  colores.forEach((color, i) => g.addColorStop(i / (colores.length - 1), color));
  return g;
};
export const radial = (c, x, y, r, ...colores) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  colores.forEach((color, i) => g.addColorStop(i / (colores.length - 1), color));
  return g;
};

export function cara(c, puntos, relleno, borde = BORDE, ancho = 1) {
  c.beginPath();
  puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = relleno;
  c.fill();
  if (borde) trazar(c, borde, ancho);
}
export function trazar(c, color, ancho) {
  Object.assign(c, { strokeStyle: color, lineWidth: ancho, lineJoin: 'round', lineCap: 'round' });
  c.stroke();
}
export function linea(c, color, ancho, ...puntos) {
  c.beginPath();
  puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  trazar(c, color, ancho);
}
export function ovalo(c, x, y, rx, ry, relleno, borde, ancho = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  c.fillStyle = relleno;
  c.fill();
  if (borde) trazar(c, borde, ancho);
}

/** Oscurece el piso alrededor de algo apoyado: lo ancla al suelo. */
export const apoyo = (c, x, y, rx, ry, alfa = 0.55) => {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  c.fillStyle = radial(c, 0, 0, rx, `rgba(3,5,7,${alfa})`, `rgba(3,5,7,${alfa * 0.7})`, 'rgba(3,5,7,0)');
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
};
export const brillo = (c, x, y, r, rgb, alfa) => {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = radial(c, x, y, r, `rgba(${rgb},${alfa})`, `rgba(${rgb},${alfa * 0.3})`, `rgba(${rgb},0)`);
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
};

/** Caja: `y` es la línea de adelante apoyada en el piso, `fondo` lo que se ve de la tapa. */
export function caja(c, x, y, ancho, fondo, alto, [luz, medio, sombra, negro]) {
  const [x0, x1] = [x - ancho / 2, x + ancho / 2];
  cara(c, [[x0, y - alto], [x1, y - alto], [x1, y], [x0, y]], lineal(c, x0, y - alto, x1, y, medio, sombra, negro));
  cara(c, [[x0, y - alto - fondo], [x1, y - alto - fondo], [x1, y - alto], [x0, y - alto]], lineal(c, x0, y - alto - fondo, x1, y - alto, luz, medio));
  linea(c, 'rgba(255,255,255,0.45)', 0.8, [x0 + 1, y - alto - 0.4], [x1 - 1, y - alto - 0.4]); // canto iluminado
  linea(c, 'rgba(0,0,0,0.35)', 1.4, [x0 + 1, y - 0.8], [x1 - 1, y - 0.8]);
}

/** Cilindro parado. `arriba` permite que sea más angosto o más ancho en la punta. */
export function tambor(c, x, y, r, alto, [luz, medio, sombra, negro], arriba = r) {
  c.beginPath();
  c.moveTo(x - arriba, y - alto);
  c.lineTo(x - r, y);
  c.ellipse(x, y, r, r * APLASTE, 0, Math.PI, 0, true);
  c.lineTo(x + arriba, y - alto);
  c.closePath();
  c.fillStyle = lineal(c, x - r, 0, x + r, 0, medio, luz, medio, sombra, negro);
  c.fill();
  trazar(c, BORDE, 1);
  ovalo(c, x, y - alto, arriba, arriba * APLASTE, lineal(c, x - arriba, y - alto - arriba * 0.5, x + arriba, y - alto + arriba * 0.5, luz, medio, sombra), BORDE);
  c.beginPath();
  c.ellipse(x, y - alto, arriba * 0.94, arriba * APLASTE * 0.9, 0, Math.PI * 0.75, Math.PI * 1.6);
  trazar(c, 'rgba(255,255,255,0.4)', 0.8);
}

/** Aro ancho alrededor de un tambor. */
export function aro(c, x, y, r, alto, material) {
  const [luz, medio, sombra, negro] = material;
  c.beginPath();
  c.ellipse(x, y - alto, r, r * APLASTE, 0, Math.PI, 0, true);
  c.lineTo(x + r, y);
  c.ellipse(x, y, r, r * APLASTE, 0, 0, Math.PI);
  c.closePath();
  c.fillStyle = lineal(c, x - r, 0, x + r, 0, medio, luz, medio, sombra, negro);
  c.fill();
  trazar(c, BORDE, 0.8);
}

export function esfera(c, x, y, r, [luz, medio, sombra, negro], borde = BORDE) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
  [luz, medio, sombra, negro].forEach((color, i) => g.addColorStop([0, 0.45, 0.85, 1][i], color));
  ovalo(c, x, y, r, r, g, borde, 0.9);
  ovalo(c, x - r * 0.35, y - r * 0.42, r * 0.22, r * 0.15, 'rgba(255,255,255,0.6)');
}

/** Hiladas de ladrillo o piedra dentro de un rectángulo. */
export function hiladas(c, x, y, ancho, alto, paso = 5, largo = 9) {
  c.save();
  c.beginPath();
  c.rect(x, y, ancho, alto);
  c.clip();
  for (let j = 0; j * paso < alto + paso; j++) {
    linea(c, 'rgba(0,0,0,0.42)', 0.9, [x, y + j * paso], [x + ancho, y + j * paso]);
    linea(c, 'rgba(255,255,255,0.13)', 0.7, [x, y + j * paso + 0.9], [x + ancho, y + j * paso + 0.9]);
    for (let i = -1; i * largo < ancho + largo; i++) {
      const px = x + i * largo + (j % 2) * largo * 0.5;
      linea(c, 'rgba(0,0,0,0.42)', 0.9, [px, y + j * paso], [px, y + (j + 1) * paso]);
      if ((i * 7 + j * 3) % 4 === 0) {
        c.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.13)';
        c.fillRect(px, y + j * paso, largo, paso);
      }
    }
  }
  c.restore();
}

/** Tablas verticales con veta y clavos. */
export function tablas(c, x, y, ancho, alto, n) {
  const w = ancho / n;
  for (let i = 0; i < n; i++) {
    const px = x + i * w;
    if (i) linea(c, 'rgba(0,0,0,0.5)', 0.9, [px, y], [px, y + alto]);
    linea(c, 'rgba(255,235,200,0.18)', 0.7, [px + 1, y + 0.5], [px + 1, y + alto - 0.5]);
    linea(c, 'rgba(0,0,0,0.16)', 0.6, [px + w * 0.55, y + alto * 0.15], [px + w * 0.6, y + alto * 0.8]);
    for (const f of [0.14, 0.86]) ovalo(c, px + w / 2, y + alto * f, 0.65, 0.65, 'rgba(0,0,0,0.55)');
  }
}

export const remache = (c, x, y, r = 1.5, material = M.metal) => esfera(c, x, y, r, material);

/** Viga entre dos puntos, con volumen. */
export function viga(c, a, b, ancho, [luz, medio, sombra]) {
  linea(c, BORDE, ancho + 1.8, a, b);
  linea(c, sombra, ancho, a, b);
  linea(c, medio, ancho * 0.7, [a[0] - ancho * 0.12, a[1] - ancho * 0.12], [b[0] - ancho * 0.12, b[1] - ancho * 0.12]);
  linea(c, luz, ancho * 0.22, [a[0] - ancho * 0.25, a[1] - ancho * 0.25], [b[0] - ancho * 0.25, b[1] - ancho * 0.25]);
}

/** Cristal facetado, parado en (x, y). */
export function gema(c, x, y, ancho, alto, [luz, medio, sombra, negro], inclina = 0) {
  const p = (dx, f) => [x + dx * ancho + inclina * f, y - alto * f];
  cara(c, [p(-0.42, 0), p(-0.5, 0.62), p(0, 1), p(0.5, 0.56), p(0.42, 0)], medio, BORDE, 1.1);
  cara(c, [p(-0.42, 0), p(-0.5, 0.62), p(-0.1, 0.5), p(-0.08, 0)], lineal(c, ...p(-0.5, 0.6), ...p(0, 0), luz, medio), null);
  cara(c, [p(-0.5, 0.62), p(0, 1), p(-0.1, 0.5)], luz, null);
  cara(c, [p(0, 1), p(0.5, 0.56), p(-0.1, 0.5)], medio, null);
  cara(c, [p(-0.1, 0.5), p(0.5, 0.56), p(0.42, 0), p(-0.08, 0)], lineal(c, ...p(0, 0.5), ...p(0.4, 0), sombra, negro), null);
  linea(c, 'rgba(255,255,255,0.75)', 0.8, p(-0.5, 0.62), p(-0.1, 0.5), p(0, 1));
  linea(c, 'rgba(255,255,255,0.35)', 0.7, p(-0.1, 0.5), p(-0.08, 0.05));
}

/** Piedra irregular facetada. `sal` cambia la forma. */
export function penasco(c, x, y, r, [luz, medio, sombra, negro], sal = 0) {
  const n = 8;
  const borde = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + 0.3;
    const k = r * (0.86 + 0.2 * Math.abs(Math.sin(i * 2.3 + sal * 1.7)));
    return [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.82];
  });
  const cima = [x - r * 0.18, y - r * 0.3];
  cara(c, borde, medio, BORDE, 1.2);
  borde.forEach((p, i) => {
    const q = borde[(i + 1) % n];
    const lado = ((p[0] + q[0]) / 2 - x) * 0.6 + ((p[1] + q[1]) / 2 - y); // negativo: mira hacia la luz
    cara(c, [cima, p, q], lado < -r * 0.45 ? luz : lado < r * 0.05 ? medio : lado < r * 0.6 ? sombra : negro, 'rgba(0,0,0,0.16)', 0.5);
  });
}

/** Fuego quieto, para los retratos de los botones. */
export function fuego(c, x, y, alto) {
  brillo(c, x, y - alto * 0.5, alto * 1.1, '255,140,40', 0.5);
  for (const [k, color] of [[1, '#d4481a'], [0.72, '#ff9d3c'], [0.4, '#ffe9bd']]) {
    const [w, h] = [alto * 0.42 * k, alto * 1.1 * k];
    c.beginPath();
    c.moveTo(x - w, y);
    c.bezierCurveTo(x - w * 1.3, y - h * 0.5, x - w * 0.1, y - h * 0.55, x + w * 0.15, y - h);
    c.bezierCurveTo(x + w * 0.3, y - h * 0.65, x + w * 1.4, y - h * 0.45, x + w, y);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
}
