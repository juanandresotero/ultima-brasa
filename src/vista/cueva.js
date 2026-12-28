// La cueva del dragón: su boca en el mundo y, adentro, la salida, los cofres, las chispas y lo que se marca en el piso.
import { CUEVA, ENEMIGOS } from '../datos.js';
import { amoDe } from '../reglas/cueva.js';
import { dibujarCapullos } from './carcel.js';
import { COLOR, figura, hacia, medio, poligono, T } from './base.js';

const MAGIA = 0x7df0ff;
const PELIGRO = 0xff5a2a;

/** Una boca de piedra con dientes que respira niebla violeta. Vencido el dragón, queda en silencio. */
export function dibujarBoca(g, { x, y, vencida }, reloj, tono = 0x9a5cff, humo = 0xb48cff) {
  const [cx, cy] = [medio(x), medio(y)];
  const late = vencida ? 0 : 0.5 + Math.sin(reloj * 1.8) * 0.5;
  if (!vencida) g.fillStyle(tono, 0.08 + late * 0.08).fillCircle(cx, cy - 8, 58);
  g.fillStyle(0x000000, 0.4).fillEllipse(cx, cy + 20, 92, 22);
  figura(g, 0x11141a, [cx - 46, cy + 22], [cx - 42, cy - 14], [cx - 24, cy - 40], [cx + 4, cy - 50], [cx + 30, cy - 36], [cx + 45, cy - 8], [cx + 46, cy + 22]);
  figura(g, 0x59636c, [cx - 42, cy + 19], [cx - 38, cy - 13], [cx - 22, cy - 36], [cx + 3, cy - 46], [cx - 4, cy - 24], [cx - 24, cy + 19]);
  figura(g, 0x363e47, [cx + 3, cy - 46], [cx + 28, cy - 33], [cx + 41, cy - 7], [cx + 42, cy + 19], [cx + 24, cy + 19], [cx - 4, cy - 24]);
  figura(g, 0x05040a, [cx - 25, cy + 21], [cx - 22, cy - 6], [cx - 9, cy - 24], [cx + 9, cy - 24], [cx + 22, cy - 6], [cx + 25, cy + 21]);
  for (const [dx, largo] of [[-13, 11], [-4, 15], [5, 12], [14, 9]]) figura(g, 0xaab4b8, [cx + dx - 4, cy - 19 + Math.abs(dx) * 0.55], [cx + dx + 4, cy - 19 + Math.abs(dx) * 0.55], [cx + dx, cy - 19 + Math.abs(dx) * 0.55 + largo]);
  if (vencida) return;
  for (const l of [-1, 1]) g.fillStyle(0xff8a3c, 0.35 + late * 0.6).fillEllipse(cx + l * 7, cy + 4, 7, 3 + late * 2);
  for (let i = 0; i < 4; i++) {
    const vida = (reloj * 0.35 + i / 4) % 1;
    g.fillStyle(humo, 0.22 * (1 - vida)).fillEllipse(cx + Math.sin(i * 5 + reloj) * 14, cy + 18 + vida * 18, 24 + vida * 34, 8 + vida * 8);
  }
}

/** La salida: un arco con la luz de afuera. Va debajo de los que caminan. */
export function dibujarSalida(g, { x: ex, y: ey }, reloj) {
  const [x, y] = [medio(ex), medio(ey)];
  for (const [r, alfa] of [[44, 0.1], [30, 0.14], [17, 0.2]]) g.fillStyle(0xcfe4ff, alfa + Math.sin(reloj * 1.5) * 0.02).fillEllipse(x, y + 6, r * 2, r * 0.9);
  figura(g, 0x11141a, [x - 24, y + 8], [x - 24, y - 26], [x - 12, y - 42], [x + 12, y - 42], [x + 24, y - 26], [x + 24, y + 8]);
  figura(g, 0xe8f2ff, [x - 16, y + 8], [x - 16, y - 22], [x - 8, y - 33], [x + 8, y - 33], [x + 16, y - 22], [x + 16, y + 8]);
  figura(g, 0xa9c9f2, [x - 8, y + 8], [x - 8, y - 18], [x, y - 25], [x + 8, y - 18], [x + 8, y + 8]);
}

/** Todo lo de adentro que no camina. Va por encima de la oscuridad: los cofres tientan desde lejos. */
export function dibujarCueva(g, mapa, { reloj, ver }) {
  const { cofres, chispas } = mapa;
  for (const c of cofres) if (ver(c.x, c.y)) dibujarCofre(g, medio(c.x), medio(c.y), c.abierto, reloj);
  for (const f of mapa.fogones ?? []) if (ver(f.x, f.y)) dibujarFogon(g, medio(f.x), medio(f.y), f.prendido, reloj);
  dibujarCapullos(g, mapa, { reloj, ver });
  const dragon = amoDe(mapa);
  if (dragon?.dormida) { // ronca: se lo adivina antes de verlo
    const [x, y] = [medio(dragon.x), medio(dragon.y)];
    for (let i = 0; i < 3; i++) {
      const vida = (reloj * 0.3 + i / 3) % 1;
      g.fillStyle(0xff9a5a, 0.3 * (1 - vida)).fillCircle(x + 48 + vida * 20, y - 6 - vida * 34, 4 + vida * 9);
    }
  }
  if (dragon?.carga) marcarGolpe(g, dragon, mapa.tiempo);
  if (chispas && !chispas.tomadas) dibujarChispas(g, chispas, reloj, mapa.cual);
}

function dibujarCofre(g, x, y, abierto, reloj) {
  if (!abierto) {
    const late = (reloj * 0.5 + x) % 1;
    g.fillStyle(MAGIA, 0.12).fillCircle(x, y, 27);
    g.lineStyle(2, MAGIA, 0.7 * (1 - late)).strokeCircle(x, y, 13 + late * 30);
  }
  g.fillStyle(0x0c0a10, 0.6).fillEllipse(x, y + 11, 36, 12);
  g.fillStyle(0x1b1026).fillRect(x - 16, y - 6, 32, 18).fillStyle(0x6a3f9c).fillRect(x - 14, y - 4, 28, 14).fillStyle(0x4b2a74).fillRect(x + 2, y - 4, 12, 14);
  if (abierto) {
    figura(g, 0x1b1026, [x - 17, y - 5], [x - 13, y - 20], [x + 13, y - 20], [x + 17, y - 5]);
    figura(g, 0x0a0710, [x - 13, y - 6], [x - 10, y - 17], [x + 10, y - 17], [x + 13, y - 6]);
    return;
  }
  figura(g, 0x1b1026, [x - 17, y - 4], [x - 14, y - 17], [x + 14, y - 17], [x + 17, y - 4]);
  figura(g, 0x8b5cc4, [x - 14, y - 6], [x - 12, y - 14], [x + 12, y - 14], [x + 14, y - 6]);
  g.fillStyle(0xf2bf4a).fillRect(x - 15, y - 6, 30, 3).fillRect(x - 3, y - 8, 6, 10);
  g.fillStyle(MAGIA).fillCircle(x, y - 3, 2.4);
}

/** Un fogón donde descansar: apagado tienta con una brasa; prendido, queda ardiendo. */
function dibujarFogon(g, x, y, prendido, reloj) {
  const late = (reloj * 0.5) % 1;
  if (!prendido) g.lineStyle(2, 0xffb45e, 0.7 * (1 - late)).strokeCircle(x, y, 12 + late * 32);
  g.fillStyle(0xff9d3c, prendido ? 0.2 : 0.08).fillCircle(x, y, prendido ? 60 + Math.sin(reloj * 5) * 3 : 26);
  g.fillStyle(0x0c0a10, 0.6).fillEllipse(x, y + 10, 44, 15);
  for (const [a, b] of [[-15, 11], [15, -11]]) g.lineStyle(7, 0x20130b).lineBetween(x + a, y + 9, x + b, y - 1).lineStyle(4, 0x6b4a30).lineBetween(x + a, y + 9, x + b, y - 1);
  if (prendido) for (const [k, color] of [[1, 0xc9401a], [0.7, 0xf2741f], [0.42, 0xffe2a1]]) figura(g, color, [x - 13 * k, y + 4], [x - 9 * k, y - 14 * k], [x + Math.sin(reloj * 9 + k * 4) * 4, y - 38 * k], [x + 9 * k, y - 14 * k], [x + 13 * k, y + 4]);
  else g.fillStyle(0xff8a2a, 0.5 + Math.sin(reloj * 3) * 0.3).fillCircle(x, y + 2, 4);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; g.fillStyle(0x11141a).fillCircle(x + Math.cos(a) * 21, y + 6 + Math.sin(a) * 10, 5.5).fillStyle(0x6d767c).fillCircle(x + Math.cos(a) * 21 - 1, y + 5 + Math.sin(a) * 10, 4); }
}

/** Varios lugares marcados a la vez: rocas, telas o un apagón. */
export function marcarLugares(g, { puntos, radio, desde, hasta, que }, tiempo) {
  const listo = Math.min(1, (tiempo - desde) / (hasta - desde));
  const color = que === 'apagon' ? 0xb48cff : PELIGRO;
  for (const p of puntos) {
    const [x, y, r] = [medio(p.x), medio(p.y), radio * T];
    g.fillStyle(color, 0.16).fillCircle(x, y, r).fillStyle(color, 0.3).fillCircle(x, y, r * listo).lineStyle(3, color, 0.9).strokeCircle(x, y, r);
  }
}

/** Dónde va a pegar el jefe. Se llena de a poco: cuando está lleno, pega. */
function marcarGolpe(g, { x, y, carga, tipo }, tiempo) {
  if (carga.que === 'lluvia') return marcarLugares(g, carga, tiempo);
  const { aliento, salto } = ENEMIGOS[tipo];
  const listo = Math.min(1, (tiempo - carga.desde) / (carga.hasta - carga.desde));
  if (carga.que === 'salto') {
    const [cx, cy, r] = [medio(carga.x), medio(carga.y), salto.radio * T];
    g.fillStyle(PELIGRO, 0.16).fillCircle(cx, cy, r).fillStyle(PELIGRO, 0.3).fillCircle(cx, cy, r * listo);
    g.lineStyle(3, PELIGRO, 0.9).strokeCircle(cx, cy, r);
    return;
  }
  const [cx, cy] = [medio(x), medio(y)];
  const cono = (r, alfa) => g.fillStyle(PELIGRO, alfa).slice(cx, cy, r * T, carga.angulo - aliento.angulo, carga.angulo + aliento.angulo).fillPath();
  cono(aliento.radio, 0.16);
  cono(Math.max(0.1, aliento.radio * listo), 0.3);
  g.lineStyle(3, PELIGRO, 0.9).slice(cx, cy, aliento.radio * T, carga.angulo - aliento.angulo, carga.angulo + aliento.angulo).strokePath();
}

/** Lo que deja el jefe al caer (CUEVAS.deja): las chispas del dragón, el calor que se comió la Tejedora o el aparato que cuidaba el Coloso. */
function dibujarChispas(g, c, reloj, cual = 'dragon') {
  const [x, y] = [medio(c.x), medio(c.y) - 8];
  const late = (reloj * 0.6) % 1;
  if (cual === 'raices') { // una brasa gorda que late, sin destellos
    const pulso = 1 + Math.sin(reloj * 2.4) * 0.12;
    g.lineStyle(3, 0xff7a3c, 0.7 * (1 - late)).strokeCircle(x, y, 14 + late * 46);
    g.fillStyle(0xff5a2a, 0.2).fillCircle(x, y, 36 * pulso).fillStyle(0xff8a3c, 0.5).fillCircle(x, y, 20 * pulso).fillStyle(0xffd27a, 0.9).fillCircle(x, y, 10 * pulso);
    for (let i = 0; i < 5; i++) { const k = (reloj * 0.5 + i / 5) % 1; g.fillStyle(0xffb46a, 0.7 * (1 - k)).fillCircle(x + Math.sin(i * 2.3 + reloj) * 12, y - 8 - k * 34, 3 - k * 2); }
    return;
  }
  if (cual === 'foso') { // bronce, con tres huecos
    g.lineStyle(3, 0xd9a441, 0.7 * (1 - late)).strokeCircle(x, y, 16 + late * 46);
    g.fillStyle(0xd9a441, 0.18).fillCircle(x, y, 34);
    poligono(g, 0x7a5a22, x, y, 20, 6, reloj * 0.3);
    poligono(g, 0xd9a441, x, y, 16, 6, reloj * 0.3);
    for (let i = 0; i < 3; i++) { const [px, py] = hacia(x, y, reloj * 0.3 + (i / 3) * Math.PI * 2 + Math.PI / 6, 8); g.fillStyle(0x140c0a, 1).fillCircle(px, py, 3.6); }
    return;
  }
  g.lineStyle(3, COLOR.claro, 0.8 * (1 - late)).strokeCircle(x, y, 14 + late * 52);
  g.fillStyle(0xff9d3c, 0.22).fillCircle(x, y, 34).fillStyle(0xffe27a, 0.35).fillCircle(x, y, 17);
  for (let i = 0; i < 7; i++) {
    const a = reloj * 1.6 + i * 0.9;
    const [px, py] = hacia(x, y, a, 13 + Math.sin(reloj * 3 + i * 2) * 7);
    poligono(g, i % 2 ? 0xffe27a : 0xffffff, px, py * 0.6 + y * 0.4, 5, 4, a * 2);
  }
  poligono(g, 0xffffff, x, y, 9 + Math.sin(reloj * 6) * 2, 4, reloj);
}

/** El fuego negro sale en abanico y se apaga de adentro hacia afuera. */
export function efectoAliento(g, d, t) {
  const [x, y] = [medio(d.x), medio(d.y)];
  for (let i = 0; i < 44; i++) {
    const a = d.angulo + d.abre * (((i * 0.618) % 1) * 2 - 1);
    const lejos = Math.min(1, t * 2.2) * d.radio * T * (0.25 + ((i * 0.7548) % 1) * 0.75);
    const [px, py] = hacia(x, y, a, lejos);
    const r = (12 + ((i * 7) % 15)) * (1 - t);
    g.fillStyle([0xff5a2a, 0xffb347, 0x7a3cd0][i % 3], 0.65 * (1 - t)).fillCircle(px, py, r);
  }
}

/** Por dónde va mientras salta: despega, viaja y cae justo sobre la marca. En casillas, y `alto` de 0 a 1; null si no está saltando. */
export function salto(e, tiempo) {
  if (e.carga?.que !== 'salto') return null;
  const t = Math.min(1, (tiempo - e.carga.desde) / (e.carga.hasta - e.carga.desde));
  const f = Math.max(0, (t - 0.25) / 0.75);
  return { x: e.x + (e.carga.x - e.x) * f, y: e.y + (e.carga.y - e.y) * f, alto: Math.sin(f * Math.PI) };
}
/** Lo mismo, en puntos del mapa. */
export function enElAire(e, tiempo) {
  const s = salto(e, tiempo);
  return s && { x: medio(s.x), y: medio(s.y), alto: s.alto * 130 };
}

/** Cuánta luz queda en cada casilla recorrida: de 1, recién pasó, a 0, se apagó. */
export function brilloDeHuella({ huella, tiempo }, i) {
  return Math.max(0, Math.min(1, (1 - (tiempo - huella[i]) / CUEVA.dura) * 1.5));
}
