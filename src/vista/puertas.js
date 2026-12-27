// La puerta de la muralla: una casa de guardia con dos torreones, arco de dovelas, rastrillo alzado y hojas de roble abiertas.
// Se acomoda sola a su muralla: si el muro corre de lado se ve de frente; si corre hacia arriba, el camino la cruza de costado.
import { apoyo, brillo, caja, cara, gema, hiladas, lineal, linea, M, ovalo, radial, remache, tablas, tambor, viga } from './pincel.js';

const NEGRO = '#0b0d0e';
const ROBLE = ['#c08a52', '#8a5a2f', '#543319', '#2b190b'];
/** Cómo se va enriqueciendo: el herraje, el techo de los torreones y el paño que cuelga. */
const lujo = (nivel) => ({ herraje: nivel >= 7 ? M.oro : nivel >= 4 ? M.metal : M.negro, techo: nivel >= 7 ? ['#ffb27a', '#b0482f', '#6b2119', '#330e0a'] : nivel >= 4 ? M.teja : ['#8fa0ab', '#56656f', '#303b43', '#151b1f'] });

/** Losas gastadas del camino que la cruza. */
function calzada(c, losas) {
  for (const [x, y, w, h, t] of losas) {
    cara(c, [[x - w / 2 + 1, y - h / 2], [x + w / 2 - 0.6, y - h / 2 + 0.4], [x + w / 2, y + h / 2 - 0.5], [x - w / 2, y + h / 2]], `rgb(${112 + t * 12},${108 + t * 11},${98 + t * 9})`, 'rgba(8,9,9,0.75)', 0.8);
    linea(c, 'rgba(255,248,225,0.22)', 0.7, [x - w / 2 + 1.4, y - h / 2 + 0.9], [x + w / 2 - 1.2, y - h / 2 + 1.2]);
  }
}

/** Torreón redondo: zócalo, saetera, cornisa y, según el nivel, almenas o techo de aguja con su banderín. */
function torreon(c, x, y, r, alto, nivel, piedra, lado, techado = nivel >= 3) {
  const { herraje, techo } = lujo(nivel);
  tambor(c, x, y, r + 1.3, 3.5, [piedra[1], piedra[1], piedra[2], piedra[3]]);
  tambor(c, x, y - 3, r, alto, piedra);
  for (let k = 0; k < 3; k++) { // hiladas curvas
    const h = y - 7 - k * (alto - 5) / 3;
    c.beginPath(); c.ellipse(x, h, r, r * 0.52, 0, 0.1, Math.PI - 0.1); c.strokeStyle = 'rgba(0,0,0,0.38)'; c.lineWidth = 0.8; c.stroke();
    for (const a of [0.9 + (k % 2) * 0.5, 1.9 + (k % 2) * 0.4]) linea(c, 'rgba(0,0,0,0.32)', 0.7, [x + Math.cos(a) * r, h + Math.sin(a) * r * 0.52], [x + Math.cos(a) * r, h + Math.sin(a) * r * 0.52 - (alto - 5) / 3]);
  }
  const s = y - alto * 0.5 + 2; // saetera, con algo de luz adentro
  cara(c, [[x - 1, s - 4], [x + 1, s - 4], [x + 1.2, s + 3], [x - 1.2, s + 3]], lineal(c, 0, s - 4, 0, s + 3, '#0a0807', '#7a3d14'), NEGRO, 0.7);
  const t = y - 3 - alto;
  tambor(c, x, t + 1, r + 1.6, 2.6, nivel >= 7 ? M.oro : piedra);
  if (techado) {
    const p = t - 1.6;
    cara(c, [[x - r - 2, p], [x, p - 13], [x, p + 3.6], [x - r * 0.7, p + 2.6]], lineal(c, x - r, 0, x, 0, techo[0], techo[1]), null);
    cara(c, [[x, p - 13], [x + r + 2, p], [x + r * 0.7, p + 2.6], [x, p + 3.6]], lineal(c, x, 0, x + r, 0, techo[1], techo[3]), null);
    for (const f of [0.35, 0.68]) { c.beginPath(); c.ellipse(x, p - 13 + 13 * f, (r + 2) * f, (r + 2) * f * 0.36, 0, 0.15, Math.PI - 0.15); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.8; c.stroke(); }
    c.beginPath(); c.moveTo(x - r - 2, p); c.lineTo(x, p - 13); c.lineTo(x + r + 2, p); c.ellipse(x, p, r + 2, 3.7, 0, 0, Math.PI); c.strokeStyle = NEGRO; c.lineWidth = 1.1; c.lineJoin = 'round'; c.stroke();
    if (nivel >= 5) { linea(c, NEGRO, 1.3, [x, p - 12], [x, p - 20]); cara(c, [[x, p - 20], [x + lado * 8, p - 17.6], [x, p - 15]], nivel >= 7 ? '#f0b24a' : '#c8553a', NEGRO, 0.7); }
    else remache(c, x, p - 13.4, 1.4, herraje);
  } else for (const a of [3.9, 5.5, 2.6, 0.55, 1.57]) caja(c, x + Math.cos(a) * r, t + 0.5 + Math.sin(a) * r * 0.5, 4, 2, 4, piedra);
}

/** Una hoja de roble abierta hacia afuera: `x0` es la bisagra y `x1` la punta, que queda más cerca y más grande. */
function hoja(c, x0, x1, y, alto, herraje) {
  const l = Math.sign(x1 - x0);
  const p = [[x0, y - alto], [x1, y - alto + 3], [x1, y + 5], [x0, y]];
  cara(c, p, lineal(c, x0, 0, x1, 0, ROBLE[2], ROBLE[1], ROBLE[0]), NEGRO, 1.1);
  const en = (f, g) => [x0 + (x1 - x0) * f, (y - alto + 3 * f) * (1 - g) + (y + 5 * f) * g];
  for (const f of [0.34, 0.67]) linea(c, 'rgba(0,0,0,0.5)', 0.8, en(f, 0.02), en(f, 0.98));
  for (const g of [0.2, 0.76]) { linea(c, NEGRO, 2.6, en(0, g), en(0.95, g)); linea(c, herraje[1], 1.5, en(0, g), en(0.95, g)); remache(c, ...en(0.8, g), 0.9, herraje); }
  c.beginPath(); c.arc(...en(0.74, 0.5), 1.5, 0, 7); c.strokeStyle = herraje[0]; c.lineWidth = 0.9; c.stroke(); // la argolla
  linea(c, 'rgba(255,235,200,0.4)', 0.8, [x1 - l * 0.8, y - alto + 3.6], [x1 - l * 0.8, y + 4]);
}

/** El arco: dovelas alternadas, el hueco con la luz de la brasa al fondo y el rastrillo a medio alzar. */
function arco(c, y, w, alto, piedra, herraje, nivel) {
  const [cy, r] = [y - alto + w, w];
  const hueco = () => { c.beginPath(); c.moveTo(-w, y); c.lineTo(-w, cy); c.arc(0, cy, r, Math.PI, 0); c.lineTo(w, y); c.closePath(); };
  hueco(); c.fillStyle = radial(c, 0, y - 1, alto, '#8a4a1c', '#3a1f10', '#0d0908'); c.fill();
  c.save(); hueco(); c.clip();
  cara(c, [[-w, y], [-w * 0.55, y - 7], [w * 0.55, y - 7], [w, y]], lineal(c, 0, y - 7, 0, y, '#4c3a28', '#8b7a62'), null); // el piso que sigue para adentro
  const baja = cy - r + 8;
  for (let x = -w + 2; x < w; x += 3.6) { linea(c, NEGRO, 2, [x, cy - r - 2], [x, baja]); linea(c, herraje[1], 1.1, [x, cy - r - 2], [x, baja]); cara(c, [[x - 1.2, baja - 0.5], [x + 1.2, baja - 0.5], [x, baja + 3]], herraje[0], NEGRO, 0.5); }
  linea(c, NEGRO, 2, [-w, baja - 2.6], [w, baja - 2.6]); linea(c, herraje[1], 1, [-w, baja - 2.8], [w, baja - 2.8]);
  c.restore();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const [a, b] = [Math.PI + (i / n) * Math.PI, Math.PI + ((i + 1) / n) * Math.PI];
    const q = (k, g) => [Math.cos(g) * k, cy + Math.sin(g) * k];
    cara(c, [q(r, a), q(r + 4, a), q(r + 4, b), q(r, b)], i % 2 ? piedra[1] : piedra[0], NEGRO, 0.8);
  }
  for (const l of [-1, 1]) for (let k = 0; k < 2; k++) caja(c, l * (w + 2), y - k * 4.4, 4, 0, 4.4, k ? [piedra[0], piedra[0], piedra[1], piedra[2]] : [piedra[1], piedra[1], piedra[2], piedra[3]]);
  // En la clave, la brasa que no deja pasar a los monstruos.
  const k = cy - r - 3;
  cara(c, [[-4, k - 5], [4, k - 5], [3, k + 4], [-3, k + 4]], lineal(c, 0, k - 5, 0, k + 4, ...(nivel >= 7 ? M.oro : piedra).slice(0, 3)), NEGRO, 1);
  brillo(c, 0, k, 17, '255,150,50', 0.8); gema(c, 0, k + 3.4, 4.6, 7, ['#fff3cf', '#ffc05a', '#e8742a', '#5a1a05']);
}

function deFrente(c, { nivel, piedra, izq, der, arr, aba }) {
  const { herraje } = lujo(nivel);
  const [luz, med, som, neg] = piedra;
  if (!aba) { apoyo(c, 0, 19, 30, 9, 0.65); calzada(c, [[-4.5, 22, 8, 4.5, 1], [4.4, 22.4, 8, 4.5, 0], [0, 26.6, 10, 4, 2]]); }
  if (!arr) calzada(c, [[-3, -21.5, 7, 4, 0], [4, -21.8, 6, 4, 1]]);
  // El muro que llega a los costados, a su altura de siempre.
  for (const [hay, a, b] of [[izq, -20.5, -13], [der, 13, 20.5]]) if (hay) {
    cara(c, [[a, -18], [b, -18], [b, 4], [a, 4]], lineal(c, 0, -18, 0, 4, luz, med), null); hiladas(c, a, -18, b - a, 22, 11, 19);
    cara(c, [[a, 4], [b, 4], [b, 19], [a, 19]], lineal(c, 0, 4, 0, 19, med, som, neg), null); hiladas(c, a, 4, b - a, 15, 7.5, 17);
    linea(c, luz, 1, [a, 4], [b, 4]); linea(c, NEGRO, 1.3, [a, -18], [b, -18]); linea(c, NEGRO, 1.3, [a, 19], [b, 19]);
  }
  // El cuerpo entre los torreones: el adarve de tablas arriba y la cara de piedra adelante.
  const [y, t] = [18, -10];
  cara(c, [[-13, t - 16], [13, t - 16], [13, t], [-13, t]], lineal(c, 0, t - 16, 0, t, ROBLE[1], ROBLE[2]), NEGRO, 1.1);
  tablas(c, -13, t - 16, 26, 16, 6);
  for (const x of [-9, -3, 3, 9]) caja(c, x, t - 13, 4, 2, 4, [luz, luz, med, som]);
  cara(c, [[-13, t], [13, t], [13, y], [-13, y]], lineal(c, 0, t, 0, y, luz, med, som), NEGRO, 1.1);
  hiladas(c, -13, t, 26, y - t, 5.6, 10);
  arco(c, y, 8, 20, piedra, herraje, nivel);
  for (const x of [-9, -3, 3, 9]) caja(c, x, t + 1.6, 4.4, 2, 4.6, [luz, luz, med, som]);
  for (const l of [-1, 1]) torreon(c, l * 14.5, y + 1, 5.4, 29, nivel, piedra, l);
  for (const l of [-1, 1]) hoja(c, l * 8.4, l * 15.5, y, 15, herraje);
  if (nivel >= 6) for (const l of [-1, 1]) { brillo(c, l * 14.5, 0, 8, '255,150,60', 0.5); }
}

function deCostado(c, { nivel, piedra, arr, aba }) {
  const { herraje } = lujo(nivel);
  const [luz, med, som, neg] = piedra;
  apoyo(c, 0, 6, 32, 15, 0.5);
  calzada(c, [[-18.5, 1, 8, 7, 1], [-18, 8, 9, 6, 0], [18.5, 1.4, 8, 7, 2], [18, 8.2, 9, 6, 1], [-10, 4, 8, 13, 0], [10, 4, 8, 13, 1]]);
  if (arr) { cara(c, [[-17, -22], [17, -22], [17, -14], [-17, -14]], lineal(c, -17, 0, 17, 0, luz, med), null); hiladas(c, -17, -22, 34, 8, 11, 19); for (const x of [-17, 17]) linea(c, NEGRO, 1.3, [x, -22], [x, -14]); }
  torreon(c, 0, -7, 9, 14, nivel, piedra, 1);
  // Las hojas, abiertas contra el torreón de atrás: se las ve de plano.
  for (const l of [-1, 1]) hoja(c, l * 9.5, l * 21, -4, 14, herraje);
  // El puente que cierra el paso por arriba, y la sombra que echa en el camino.
  cara(c, [[-9, -2], [9, -2], [9, 12], [-9, 12]], lineal(c, -9, 0, 9, 0, 'rgba(8,6,5,0.2)', 'rgba(8,6,5,0.85)', 'rgba(8,6,5,0.2)'), null);
  brillo(c, 0, 5, 17, '255,150,50', 0.75);
  const b = -9;
  cara(c, [[-8, b - 6], [8, b - 6], [8, b + 14], [-8, b + 14]], lineal(c, -8, 0, 8, 0, ROBLE[0], ROBLE[1], ROBLE[2]), NEGRO, 1.2);
  for (let k = 1; k < 5; k++) linea(c, 'rgba(0,0,0,0.45)', 0.9, [-8, b - 6 + k * 4], [8, b - 6 + k * 4]);
  for (const l of [-1, 1]) { viga(c, [l * 8, b - 6], [l * 8, b + 14], 2.4, M.madera); for (const k of [0, 6.5, 13]) caja(c, l * 8, b - 1 + k, 3.6, 2, 4, [luz, luz, med, som]); }
  gema(c, 0, b + 8, 6, 9, ['#fff3cf', '#ffc05a', '#e8742a', '#5a1a05']); brillo(c, 0, b + 3, 13, '255,150,50', 0.6);
  if (aba) { cara(c, [[-17, 12], [17, 12], [17, 22], [-17, 22]], lineal(c, -17, 0, 17, 0, luz, med), null); hiladas(c, -17, 12, 34, 10, 11, 19); for (const x of [-17, 17]) linea(c, NEGRO, 1.3, [x, 12], [x, 22]); }
  torreon(c, 0, 20, 9, 8, nivel, [luz, med, som, neg], 1, false);
}

/** `union`: con qué lados se une (1 derecha, 2 abajo, 4 izquierda, 8 arriba). */
export function pintarPuerta(c, { union, nivel, piedra }) {
  const d = { nivel, piedra, der: union & 1, aba: union & 2, izq: union & 4, arr: union & 8 };
  if ((d.arr || d.aba) && !d.izq && !d.der) deCostado(c, d); else deFrente(c, d);
}
