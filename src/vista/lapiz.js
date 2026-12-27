// Un lápiz para lienzos comunes que entiende las mismas órdenes que el de Phaser: así un dibujo del mapa también sirve en una ventana.
const TAU = Math.PI * 2;
const tinta = (color, alfa) => `rgba(${color >> 16},${(color >> 8) & 255},${color & 255},${Math.max(0, Math.min(1, alfa))})`;

export class Lapiz {
  constructor(ctx) { this.c = ctx; ctx.lineJoin = 'round'; }
  fillStyle(color, alfa = 1) { this.c.fillStyle = tinta(color, alfa); return this; }
  lineStyle(ancho, color, alfa = 1) { this.c.lineWidth = ancho; this.c.strokeStyle = tinta(color, alfa); return this; }
  beginPath() { this.c.beginPath(); return this; }
  moveTo(x, y) { this.c.moveTo(x, y); return this; }
  lineTo(x, y) { this.c.lineTo(x, y); return this; }
  arc(x, y, r, desde, hasta) { this.c.arc(x, y, r, desde, hasta); return this; }
  strokePath() { this.c.stroke(); return this; }
  redondo(x, y, rx, ry) { this.c.beginPath(); this.c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU); }
  fillCircle(x, y, r) { this.redondo(x, y, r, r); this.c.fill(); return this; }
  strokeCircle(x, y, r) { this.redondo(x, y, r, r); this.c.stroke(); return this; }
  fillEllipse(x, y, ancho, alto) { this.redondo(x, y, ancho / 2, alto / 2); this.c.fill(); return this; }
  strokeEllipse(x, y, ancho, alto) { this.redondo(x, y, ancho / 2, alto / 2); this.c.stroke(); return this; }
  fillRect(x, y, ancho, alto) { this.c.fillRect(x, y, ancho, alto); return this; }
  recorrer(puntos, cierra) { this.c.beginPath(); for (const p of puntos) this.c.lineTo(p.x, p.y); if (cierra) this.c.closePath(); }
  fillPoints(puntos) { this.recorrer(puntos, true); this.c.fill(); return this; }
  strokePoints(puntos, cierra = false) { this.recorrer(puntos, cierra); this.c.stroke(); return this; }
  fillTriangle(a, b, c, d, e, f) { return this.fillPoints([{ x: a, y: b }, { x: c, y: d }, { x: e, y: f }]); }
}

/** El que no dibuja nada: para pedirle a un dibujo solo una de sus capas. */
export class LapizSeco extends Lapiz {
  constructor() { super({}); for (const orden of ['fillStyle', 'lineStyle', 'beginPath', 'moveTo', 'lineTo', 'arc', 'strokePath', 'fillCircle', 'strokeCircle', 'fillEllipse', 'strokeEllipse', 'fillRect', 'fillPoints', 'strokePoints', 'fillTriangle']) this[orden] = () => this; }
}
