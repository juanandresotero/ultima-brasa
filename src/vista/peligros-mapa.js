// Lo peligroso de la cueva del dragón, dibujado: dónde va a caer cada cosa, lo que queda en el piso y las nubes negras.
import { hacia, medio, T } from './base.js';

const COLOR = { veneno: [0x6fae1e, 0xc8ff5a], rayo: [0x8a5cff, 0xe6dcff], fuego: [0xc9401a, 0xffb347] }; // [oscuro, claro]

/** Va en el piso, debajo de todos: los charcos y las marcas, que se llenan hasta que cae. */
export function dibujarPeligros(g, mapa, { reloj, ver }) {
  for (const c of mapa.charcos ?? []) {
    if (!ver(c.x, c.y)) continue;
    const [x, y, r] = [medio(c.x), medio(c.y), c.radio * T];
    const [oscuro, claro] = COLOR[c.que];
    const alfa = Math.min(1, (c.hasta - mapa.tiempo) / 0.8);
    g.fillStyle(oscuro, 0.3 * alfa).fillCircle(x, y, r);
    for (let i = 0; i < 6; i++) { const [px, py] = hacia(x, y, i * 1.05 + c.x, r * 0.5); g.fillStyle(oscuro, 0.35 * alfa).fillEllipse(px, py, r * 0.95, r * 0.75); }
    for (let i = 0; i < 7; i++) { // burbujas, o llamitas que suben
      const k = (reloj * 0.8 + i / 7) % 1;
      const [px, py] = hacia(x, y, i * 2.4 + c.y, r * (0.2 + 0.1 * i));
      if (c.que === 'fuego') g.fillStyle(claro, 0.8 * alfa * (1 - k)).fillTriangle(px - 6 * (1 - k), py, px + 6 * (1 - k), py, px + Math.sin(reloj * 6 + i) * 4, py - 8 - k * 20);
      else g.fillStyle(claro, 0.75 * alfa * (1 - k)).fillCircle(px, py - k * 6, 2 + k * 4);
    }
  }
  for (const a of mapa.avisos ?? []) {
    if (!ver(a.x, a.y)) continue;
    const [x, y, r] = [medio(a.x), medio(a.y), a.radio * T];
    const listo = Math.min(1, (mapa.tiempo - a.desde) / (a.hasta - a.desde));
    const [oscuro, claro] = COLOR[a.que];
    g.fillStyle(oscuro, 0.22).fillCircle(x, y, r).fillStyle(claro, 0.26).fillCircle(x, y, r * listo).lineStyle(3, claro, 0.9).strokeCircle(x, y, r);
  }
}

/** Va por encima: lo que viene por el aire, las nubes y las bocas que están por tirar. */
export function dibujarPeligrosAltos(g, mapa, { reloj, ver }) {
  for (const a of mapa.avisos ?? []) {
    if (a.que !== 'veneno' || !a.de) continue;
    const k = Math.min(1, (mapa.tiempo - a.desde) / (a.hasta - a.desde)), alto = Math.sin(k * Math.PI) * 90;
    const [x, y] = [medio(a.de.x + (a.x - a.de.x) * k), medio(a.de.y + (a.y - a.de.y) * k)];
    g.fillStyle(0x000000, 0.3).fillEllipse(x, y, 14, 7);
    for (let i = 3; i >= 0; i--) g.fillStyle(i ? 0x6fae1e : 0xc8ff5a, 1 - i * 0.2).fillCircle(x - Math.sin(i) * 2, y - 10 - alto + i * 5 * (k < 0.5 ? 1 : -1), 8 - i * 1.5);
  }
  for (const e of mapa.enemigos) {
    if (e.tipo !== 'chispero' || !e.apunta || !ver(e.x, e.y)) continue;
    const [x, y] = [medio(e.x), medio(e.y) - 14];
    for (let i = 0; i < 6; i++) { const [px, py] = hacia(x, y, i * 1.05 + reloj * 9, 15 + Math.sin(reloj * 30 + i) * 4); g.lineStyle(2, i % 2 ? 0xe8f8ff : 0x5aa0ff, 0.95).lineBetween(x + (px - x) * 0.5, y + (py - y) * 0.5, px, py); }
  }
  for (const n of mapa.nubes ?? []) if (ver(n.x, n.y)) dibujarNube(g, n, mapa.tiempo, reloj);
}

function dibujarNube(g, n, tiempo, reloj) {
  const [x, y] = [medio(n.x), medio(n.y)];
  const alto = y - 74 + Math.sin(reloj * 1.3 + n.x) * 5;
  const carga = n.despierta ? Math.max(0, 1 - (n.rayoEn - tiempo) / 0.9) : 0; // se enciende por dentro antes de descargar
  g.fillStyle(0x000000, 0.28).fillEllipse(x, y + 4, 74, 26);
  const bultos = [[-30, 6, 19], [-13, -7, 24], [11, -10, 26], [31, 3, 20], [0, 9, 25]];
  for (const [dx, dy, r] of bultos) g.fillStyle(0x8a5cff, 0.16 + 0.5 * carga).fillCircle(x + dx, alto + dy, r + 4);
  bultos.forEach(([dx, dy, r], i) => g.fillStyle(0x0b0812, 0.94).fillCircle(x + dx + Math.sin(reloj * 1.7 + i) * 2, alto + dy, r));
  for (const [dx, dy, r] of bultos.slice(1, 3)) g.fillStyle(0x241a38, 0.8).fillCircle(x + dx - 4, alto + dy - 5, r * 0.55);
  if (!n.despierta) return;
  for (const l of [-1, 1]) g.fillStyle(0xff4a3a, 0.9).fillEllipse(x + l * 10, alto + 1, 8, 4 + carga * 3);
  if (carga > 0.2) { const s = Math.floor(reloj * 20); g.lineStyle(2, 0xe6dcff, carga).lineBetween(x - 22 + (s % 5) * 4, alto - 8, x - 8, alto + 6).lineBetween(x - 8, alto + 6, x + 14, alto - 4 + (s % 3) * 4); }
}

/** Cuando cae: un rayo que baja, o una salpicadura. */
export function efectoPeligro(g, d, t) {
  const [x, y, r] = [medio(d.x), medio(d.y), d.radio * T];
  const [oscuro, claro] = COLOR[d.que];
  g.lineStyle(5 * (1 - t) + 1, claro, 1 - t).strokeCircle(x, y, r * (0.5 + 0.5 * Math.sqrt(t)));
  for (let i = 0; i < 9; i++) { const [px, py] = hacia(x, y, i * 0.7 + d.x, r * (0.25 + t)); g.fillStyle(i % 2 ? claro : oscuro, 1 - t).fillCircle(px, py - Math.sin(t * Math.PI) * 24, 5 * (1 - t) + 1); }
  if (d.que !== 'rayo' || t > 0.5) return;
  let [ax, ay] = [x + 16, y - 150];
  for (let i = 1; i <= 6; i++) {
    const [bx, by] = [x + 16 * (1 - i / 6) + (i < 6 ? Math.sin(i * 7 + d.y) * 15 : 0), y - 150 + i * 25];
    g.lineStyle(9, 0x8a5cff, 0.5 * (1 - t * 2)).lineBetween(ax, ay, bx, by).lineStyle(3.5, 0xffffff, 1 - t * 2).lineBetween(ax, ay, bx, by);
    [ax, ay] = [bx, by];
  }
}
