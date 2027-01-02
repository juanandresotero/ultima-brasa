// El cine del cuento de "Cómo se juega": cada capítulo es una pintura (src/arte) que la cámara recorre en varias tomas,
// con lo que tiene vivo moviéndose de verdad: las llamas bailan, suben brasas, pasa la niebla, llueve, se abren ojos.
// Las medidas van en puntos de la pintura: 1600 de ancho por lo que dé su forma (900 si es apaisada, 1200 si es 4:3), con el cero en el medio y la y hacia abajo.
import { TOMAS_BRASA } from './cine-brasa.js';
import { TOMAS_HOGUERAS, TOMAS_SOL } from './cine-mundo.js';
const { sin, PI, min, max } = Math;
const TAU = PI * 2;
let medio = 450; // la mitad del alto de la pintura que se está pintando
const FUNDIDO = 1.8; // segundos que tarda una toma en tapar a la anterior
const NOCHE = '5,7,12';
const PENUMBRA = '11,15,23'; // lo que queda donde había un fuego: oscuro, pero no un agujero
const [FUEGO, VELA, OJO] = ['255,140,50', '255,196,120', '205,230,255'];
const entre = (v, a = 0, b = 1) => max(a, min(b, v));
const suave = (k) => k * k * (3 - 2 * k);
/** De 0 a 1 entre los segundos `a` y `b`. */
const tramo = (t, a, b) => suave(entre((t - a) / (b - a)));
const azar = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** El temblor de un fuego: de 0 a 1, sin ritmo. */
const tiembla = (t, i = 0) => 0.5 + 0.22 * sin(t * 7.3 + i * 2.1) + 0.16 * sin(t * 12.7 + i) + 0.12 * sin(t * 19.1 + i * 5.3);

// --- Los pinceles: todos pintan en puntos de la pintura ---

function mancha(c, x, y, r, paradas) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  paradas.forEach(([donde, color]) => g.addColorStop(donde, color));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Luz que se suma a lo pintado. */
function brillo(c, x, y, r, rgb, fuerza) {
  if (!(fuerza > 0.004) || !(r > 1)) return; // también si la cuenta no dio un número: una luz de menos, no un cartel de error
  c.globalCompositeOperation = 'lighter';
  mancha(c, x, y, r, [[0, `rgba(${rgb},${min(1, fuerza)})`], [1, `rgba(${rgb},0)`]]);
  c.globalCompositeOperation = 'source-over';
}
/** Oscuridad sobre lo pintado: así se apaga un fuego que en la pintura está prendido. Oscurece sin borrar el dibujo de abajo. `achata`: cuánto se estira para arriba. */
function sombra(c, x, y, r, fuerza, achata = 1) {
  if (!(fuerza > 0.004)) return;
  const tinte = (k) => `rgb(${[30, 36, 54].map((v) => Math.round(255 - (255 - v) * k * fuerza)).join(',')})`;
  c.save(); c.translate(x, y); c.scale(1, achata);
  c.globalCompositeOperation = 'multiply';
  mancha(c, 0, 0, r, [[0, tinte(1)], [0.5, tinte(0.85)], [1, tinte(0)]]);
  c.globalCompositeOperation = 'source-over';
  mancha(c, 0, 0, r, [[0, `rgba(${PENUMBRA},${fuerza * 0.55})`], [0.45, `rgba(${PENUMBRA},${fuerza * 0.4})`], [1, `rgba(${PENUMBRA},0)`]]);
  c.restore();
}

let aux;
/** Un pedazo de lienzo aparte, limpio, de por lo menos ese tamaño. */
function pedazo(ancho, alto) {
  aux ??= document.createElement('canvas');
  if (aux.width < ancho || aux.height < alto) [aux.width, aux.height] = [max(aux.width, ancho), max(aux.height, alto)];
  const a = aux.getContext('2d');
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, aux.width, aux.height);
  return a;
}
/** Deja del pedazo solo un óvalo de borde blando, para que se funda con la pintura de abajo. */
function fundir(a, ancho, alto) {
  a.setTransform(ancho / 2, 0, 0, alto / 2, ancho / 2, alto / 2); a.globalCompositeOperation = 'destination-in';
  mancha(a, 0, 0, 1, [[0, '#000'], [0.58, '#000'], [1, 'rgba(0,0,0,0)']]);
}
const FINO = 1.5; // cuántos puntos de pedazo por cada punto de pintura
/** Hace bailar un fuego pintado: vuelve a pintar su pedazo en tiras, cada una corrida un poco, más cuanto más arriba. [x, y de la base, ancho, alto, fuerza]. */
function bailar(c, img, [x, y, w, h, f = 1], t, i) {
  const k = img.naturalWidth / 1600;
  const [aw, ah] = [Math.ceil(w * FINO), Math.ceil(h * FINO)];
  const a = pedazo(aw, ah);
  for (let j = 0; j < h; j += 3) {
    const arriba = (1 - j / h) ** 1.3;
    const corre = (sin(t * 5.1 + j * 0.05 + i) * 7 + sin(t * 8.3 + j * 0.13 + i * 3) * 3.5) * f * arriba;
    const sube = (0.5 + 0.5 * sin(t * 3.3 + i * 1.7)) * 7 * f * arriba;
    a.drawImage(img, (x - w / 2 + 800) * k, (y - h + j + medio) * k, w * k, 3 * k, corre * FINO, (j - sube) * FINO, aw, 3 * FINO + 1.5);
  }
  fundir(a, aw, ah);
  c.drawImage(aux, 0, 0, aw, ah, x - w / 2, y - h, w, h);
}
/** Hace girar un remolino pintado. [x, y, radio, vueltas]. */
function girar(c, img, [x, y, r, vel], t) {
  const k = img.naturalWidth / 1600;
  const d = Math.ceil(r * 2 * FINO);
  const a = pedazo(d, d);
  a.translate(d / 2, d / 2); a.rotate(t * vel);
  a.drawImage(img, (x - r + 800) * k, (y - r + medio) * k, r * 2 * k, r * 2 * k, -d / 2, -d / 2, d, d);
  fundir(a, d, d);
  c.drawImage(aux, 0, 0, d, d, x - r, y - r, r * 2, r * 2);
}
/** Borra algo chico de la pintura (una hoguera lejana) tapándolo con el pedazo de al lado, [dx, dy] más allá. `k`: cuánto. */
function calcar(c, img, x, y, r, [dx, dy], k) {
  if (k <= 0.01) return;
  const q = img.naturalWidth / 1600;
  const d = Math.ceil(r * 2 * FINO);
  const a = pedazo(d, d);
  a.drawImage(img, (x + dx - r + 800) * q, (y + dy - r + medio) * q, r * 2 * q, r * 2 * q, 0, 0, d, d);
  fundir(a, d, d);
  c.globalAlpha = k; c.drawImage(aux, 0, 0, d, d, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
}
/** Brasas que suben de un fuego. [x, y, ancho, alto, cuántas]. */
function brasas(c, [x, y, ancho, alto, cuantas = 22], t, i0) {
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < cuantas; i++) {
    const v = (t * (0.07 + azar(i + i0) * 0.09) + azar(i * 3 + i0)) % 1;
    const [px, py] = [x + (azar(i * 7 + i0) - 0.5) * ancho * (0.4 + v) + sin(v * 9 + i) * 14, y - v * alto];
    const a = sin(v * PI) ** 0.7 * (0.55 + 0.45 * sin(t * 9 + i));
    const r = 0.8 + azar(i + 50) * 1.2;
    c.fillStyle = `rgba(255,110,40,${a * 0.16})`; c.beginPath(); c.arc(px, py, r * 2.6, 0, TAU); c.fill();
    c.fillStyle = `rgba(255,${Math.round(160 + azar(i) * 70)},90,${a})`; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}
let nube;
function nubeHecha() {
  if (nube) return nube;
  nube = Object.assign(document.createElement('canvas'), { width: 512, height: 200 });
  const k = nube.getContext('2d');
  for (let i = 0; i < 22; i++) mancha(k, 70 + azar(i) * 372, 60 + azar(i + 30) * 80, 40 + azar(i + 60) * 56, [[0, 'rgba(206,214,232,.34)'], [1, 'rgba(206,214,232,0)']]);
  return nube;
}
/** Bancos de niebla que cruzan despacio, entre dos alturas. */
function niebla(c, fuerza, t, [y0, y1] = [150, 430]) {
  c.globalCompositeOperation = 'screen';
  for (let i = 0; i < 8; i++) {
    const ancho = 760 + azar(i + 9) * 620;
    const x = ((azar(i) * 2800 + t * (12 + azar(i + 3) * 22) * (i % 2 ? 1 : -1)) % 2800 + 2800) % 2800 - 1400;
    c.globalAlpha = fuerza * (0.5 + 0.5 * azar(i + 40));
    c.drawImage(nubeHecha(), x - ancho / 2, y0 + azar(i + 20) * (y1 - y0) + sin(t * 0.3 + i) * 14 - ancho * 0.19, ancho, ancho * 0.39);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
function lluvia(c, t) {
  c.strokeStyle = 'rgba(190,205,225,.2)'; c.lineWidth = 1.6; c.beginPath();
  for (let i = 0; i < 170; i++) {
    const v = (t * (1.5 + azar(i) * 0.9) + azar(i + 70)) % 1;
    const [x, y] = [azar(i + 9) * 1900 - 900 - v * 170, v * (medio * 2 + 200) - medio - 110];
    c.moveTo(x, y); c.lineTo(x - 9, y + 46);
  }
  c.stroke();
}
/** Motas en el aire: polen, polvo o ceniza. `cae`: 1 baja y -1 sube. */
function motas(c, t, rgb, cuantas, cae) {
  for (let i = 0; i < cuantas; i++) {
    const v = (t * (0.02 + azar(i) * 0.03) + azar(i + 5)) % 1;
    c.fillStyle = `rgba(${rgb},${sin(v * PI) * (0.3 + 0.45 * azar(i + 8))})`;
    c.beginPath(); c.arc(azar(i + 11) * 1600 - 800 + sin(t * 0.4 + i) * 34, cae * (v * 2 - 1) * (medio + 50), 1.2 + azar(i + 2) * 2, 0, TAU); c.fill();
  }
}
/** Dos ojos que se abren en lo oscuro, miran un rato y se cierran. [x, y, tamaño, rojos]. `abre`: 0 los deja cerrados. */
function mirada(c, [x, y, tam = 4.5, rojos], t, i, abre = 1) {
  const k = (t * 0.13 + azar(i + 60)) % 1;
  const abiertos = abre * entre(min(k - 0.18, 0.86 - k) * 12) * (Math.abs(k - 0.5) < 0.012 ? 0.1 : 1);
  if (abiertos < 0.03) return;
  const rgb = rojos ? '255,84,58' : '255,190,84';
  for (const l of [-1, 1]) {
    brillo(c, x + l * tam * 1.7, y, tam * 4.5, rgb, 0.4 * abiertos);
    c.fillStyle = `rgb(${rgb})`; c.beginPath(); c.ellipse(x + l * tam * 1.7, y, tam, tam * 0.62 * abiertos, l * 0.2, 0, TAU); c.fill();
  }
}
/** Un refucilo cada tantos segundos, desde un punto del cielo. [cada cuánto, x, y]. */
function refucilo(c, [cada, x, y], t) {
  const v = t % cada;
  if (v < 0.55) brillo(c, x, y, 1700, '170,195,255', 0.36 * max(0, sin(v * 38)) * (1 - v / 0.55));
}
/** Una llama nueva, que no estaba en la pintura. */
function llamita(c, x, y, tam, t, i = 0) {
  if (tam < 1) return;
  c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
  for (const [rgb, k, vel] of [['216,66,28', 1, 6.1], ['255,157,60', 0.72, 8.3], ['255,233,189', 0.4, 11]]) {
    const [ancho, alto, punta] = [tam * k * (0.42 + 0.05 * sin(t * vel + i)), tam * k * (1 + 0.14 * sin(t * vel * 0.7 + i * 2)), sin(t * vel * 0.5 + i) * tam * 0.12 * k];
    const g = c.createLinearGradient(0, 0, 0, -alto);
    g.addColorStop(0, `rgba(${rgb},.95)`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(-ancho, 0);
    c.bezierCurveTo(-ancho, -alto * 0.5, punta - ancho * 0.2, -alto * 0.8, punta, -alto); c.bezierCurveTo(punta + ancho * 0.2, -alto * 0.8, ancho, -alto * 0.5, ancho, 0);
    c.quadraticCurveTo(0, tam * 0.16 * k, -ancho, 0); c.fill();
  }
  c.restore();
  brillo(c, x, y - tam * 0.4, tam * 3, FUEGO, 0.2 + 0.1 * tiembla(t, i));
}
/** Estrellas que titilan en la mitad de arriba. */
function titilar(c, t, cuantas) {
  for (let i = 0; i < cuantas; i++) {
    const a = max(0, sin(t * (0.7 + azar(i + 3) * 1.6) + i * 7)) ** 5;
    if (a < 0.05) continue;
    const [x, y] = [azar(i) * 1600 - 800, -medio + azar(i + 9) * (medio - 30)];
    brillo(c, x, y, 5 + azar(i + 5) * 4, '220,232,255', 0.55 * a);
    c.fillStyle = `rgba(245,248,255,${a})`; c.beginPath(); c.arc(x, y, 1.1, 0, TAU); c.fill();
  }
}
/** Un aro de luz que se abre: algo se acaba de prender, o de apagar. */
function aro(c, x, y, k, hasta, rgb, fuerza = 0.8) {
  if (k <= 0 || k >= 1) return;
  c.globalCompositeOperation = 'lighter';
  for (const [ancho, parte] of [[26, 0.22], [5, 0.7]]) {
    c.strokeStyle = `rgba(${rgb},${fuerza * parte * (1 - k)})`; c.lineWidth = ancho * (1 - k) + ancho * 0.25;
    c.beginPath(); c.arc(x, y, hasta * (0.12 + 0.88 * k), 0, TAU); c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
}
const todo = (c, rgba) => { c.fillStyle = rgba; c.fillRect(-800, -medio, 1600, medio * 2); };

// --- Lo que tiene vivo cada pintura, en todas sus tomas ---
// `llamas`: fuegos pintados que bailan. `gira`: un remolino. `fuegos`: [x, y, radio, color, fuerza] de cada luz que late.
// `brasas`, `niebla` (y `nieblaEn`: entre qué alturas), `ojos`, `lluvia`, `motas` [color, cuántas, cae], `rayo`, `estrellas` (cuántas titilan) y `piezas` (recortes que van adelante, ver `pieza`).
const VIDA = {
  'mundo-01': { fuegos: [[30, -280, 210, '255,90,40'], [530, -45, 100, VELA, 0.8], [640, 120, 66, VELA, 0.8], [760, 120, 50, VELA, 0.7], [200, 45, 56, VELA, 0.7], [575, 120, 44, VELA, 0.8]], niebla: 0.08, nieblaEn: [120, 400] },
  'mundo-02': { llamas: [[-290, 206, 176, 204], [110, 12, 42, 46, 0.6], [255, 86, 62, 62, 0.7], [440, -8, 42, 46, 0.6], [540, 126, 72, 72, 0.7]], fuegos: [[-290, 100, 430], [110, 0, 70], [255, 70, 110], [440, -20, 70], [540, 110, 120], [-490, -15, 50, VELA, 0.7]], brasas: [[-290, 60, 120, 300, 22]], niebla: 0.1, nieblaEn: [150, 420] },
  'mundo-03': { fuegos: [[35, -70, 270, VELA, 1.1], [-410, 30, 70, VELA, 0.8], [518, -65, 24, OJO, 1.4], [340, -25, 18, OJO, 1.2], [700, -45, 20, OJO, 1.2]], niebla: 0.14, nieblaEn: [60, 380], ojos: [[620, -150, 3.5], [765, 70, 3.5, 1], [440, -165, 3], [235, -70, 3, 1]] },
  'mundo-04': { gira: [5, -40, 120, 0.5], fuegos: [[5, -40, 340, FUEGO, 1.1], [-490, -30, 150, VELA, 0.9], [510, -30, 150, VELA, 0.9]], brasas: [[5, -60, 200, 270, 24]], niebla: 0.1, nieblaEn: [120, 420] },
  'mundo-05': { llamas: [[588, -106, 76, 96, 0.7]], fuegos: [[530, -130, 170, FUEGO, 0.9], [-335, -150, 26, OJO, 1.5], [345, -145, 26, OJO, 1.5]], lluvia: true, rayo: [7, -200, -380], niebla: 0.14, nieblaEn: [0, 400] },
  'mundo-06': { llamas: [[-235, 192, 64, 74, 0.8], [90, 166, 46, 52, 0.7], [325, 122, 52, 58, 0.7], [30, 42, 38, 42, 0.6]], fuegos: [[-235, 170, 170], [90, 150, 120], [325, 105, 130], [30, 30, 90], [-140, -25, 86], [25, -65, 60], [135, -75, 56], [240, -100, 50], [320, -120, 44], [265, -148, 38], [385, -185, 34]], brasas: [[-235, 150, 60, 160, 8]], niebla: 0.12, nieblaEn: [-60, 420] },
  'mundo-07': { llamas: [[300, -8, 74, 96, 0.8], [-415, 126, 52, 62, 0.7]], fuegos: [[300, -45, 270], [-415, 100, 150]], brasas: [[300, -60, 40, 130, 8]], niebla: 0.12, nieblaEn: [0, 400] },
  'mundo-08': { llamas: [[-215, -98, 64, 84, 0.8]], fuegos: [[-215, -120, 310], [290, 285, 60, VELA, 0.9], [500, 310, 60, VELA, 0.9], [235, 225, 36, VELA, 0.8], [485, 180, 22, OJO, 1.3], [395, 160, 18, OJO, 1.2]], niebla: 0.12, nieblaEn: [120, 420] },
  'mundo-09': { llamas: [[435, -224, 52, 62, 0.4]], fuegos: [[435, -250, 310, VELA, 1.1], [320, 220, 180, VELA]], niebla: 0.14, nieblaEn: [-50, 380] },
  'mundo-10': { fuegos: [[0, 150, 270, FUEGO, 1.1], [0, 285, 310], [-505, -70, 110, FUEGO, 0.8], [510, -70, 110, FUEGO, 0.8]], niebla: 0.12, nieblaEn: [150, 430] },
  'mundo-11': { llamas: [[80, 50, 42, 62, 0.7], [600, -18, 84, 112, 0.7]], fuegos: [[80, 30, 390, VELA], [-550, -150, 90, VELA, 0.8], [540, -20, 200, FUEGO, 0.7]], motas: ['255,220,170', 18, -1] },
  'mundo-12': { llamas: [[115, -58, 340, 372]], fuegos: [[115, -200, 720, FUEGO, 1.1]], brasas: [[115, -150, 300, 300, 30]], niebla: 0.08, nieblaEn: [200, 430] },
  reliquia: { fuegos: [[0, 10, 260, '150,100,255', 0.9], [-190, -20, 150, '255,200,110', 0.5], [190, -20, 150, '255,200,110', 0.5]], niebla: 0.12, nieblaEn: [150, 420], motas: ['150,110,230', 16, -1] },
  'mundo-14': { llamas: [[-235, 190, 42, 52, 0.7]], fuegos: [[-235, 175, 250]], niebla: 0.12, nieblaEn: [100, 420], estrellas: 46 },
  'mundo-15': { llamas: [[-135, 102, 42, 62, 0.7], [-70, 172, 52, 42, 0.6]], fuegos: [[-135, 85, 200], [-70, 155, 210]], niebla: 0.1, nieblaEn: [150, 420], estrellas: 46 },
};

// --- Lo que pasa en una toma y en ninguna otra: (c, segundos de la toma, segundos del capítulo, la pintura) ---

/** Luces que se apagan de a una (o, con `prende`, que arrancan apagadas y se van prendiendo): [x, y, radio, cuándo, calco]. `desde`: los segundos que ya pasaron antes de la toma.
 * Las que traen `calco` son hogueras lejanas: en vez de taparlas con oscuridad se las borra con el pasto de al lado (hace falta `img`, la pintura). */
function deAUna(c, u, lista, { prende = false, desde = 0, img } = {}) {
  for (const [x, y, r, cuando, calco] of lista) {
    const k = tramo(u + desde, cuando, cuando + 1.3);
    const apagada = prende ? 1 - k : k;
    if (calco) calcar(c, img, x, y - r * 0.15, r * 0.55, calco, apagada);
    sombra(c, x, y, r, (calco ? 0.5 : 0.97) * apagada);
    const pasa = (u + desde - cuando) / (prende ? 1.3 : 5);
    if (prende) aro(c, x, y, pasa, r * 1.9, '255,190,110');
    else if (pasa > 0 && pasa < 1) { c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5 * sin(pasa * PI); c.drawImage(nubeHecha(), x - 60 - pasa * 20, y - 40 - pasa * 150, 150 + pasa * 90, 70 + pasa * 40); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
}
const YA = { desde: 99 }; // ya pasó todo
const TODAVIA = { prende: true, desde: -99 }; // todavía no se prendió ninguna
/** Ojos que se van abriendo de a uno, a partir del segundo `cuando`. */
const seAsoman = (c, u, t, cuando, lista) => lista.forEach((o, i) => mirada(c, o, t, i + 20, tramo(u, cuando + i * 0.7, cuando + 1 + i * 0.7)));
/** Lo que queda de un fuego: un rescoldo, con su llamita. `k`: cuánto se apagó. */
function rescoldo(c, x, y, k, t) {
  brillo(c, x, y - 6, 40, '255,90,30', k * (0.3 + 0.25 * tiembla(t)));
  llamita(c, x, y, 16 * k, t);
}

// I. El sol todavía prendido, que titila y se apaga; después se encienden las ventanas.
const VENTANAS = [[200, 45, 60, 6], [530, -45, 100, 9.5], [575, 122, 44, 10.2], [640, 120, 70, 10.9], [760, 120, 56, 11.8]]; // en el orden en que la cámara pasa por ellas
function elSolSeApaga(c, u, t) {
  deAUna(c, u, VENTANAS, TODAVIA);
  const titila = sin(u * 23) > 0.2 ? 0.28 : -0.12;
  const vivo = entre(1 - tramo(u, 7, 11) + titila * tramo(u, 6.8, 7.8) * (1 - tramo(u, 10.4, 11.2)));
  if (vivo > 0.01) {
    c.globalCompositeOperation = 'soft-light'; todo(c, `rgba(255,190,110,${0.9 * vivo})`);
    c.globalCompositeOperation = 'screen'; todo(c, `rgba(120,96,60,${0.5 * vivo})`);
    c.globalCompositeOperation = 'source-over';
    mancha(c, 90, -280, 165, [[0, `rgba(255,248,220,${vivo})`], [0.62, `rgba(255,216,134,${vivo})`], [0.86, `rgba(255,150,60,${vivo * 0.8})`], [1, 'rgba(255,120,40,0)']]);
    brillo(c, 90, -280, 900 + 40 * sin(t * 2), '255,196,116', 0.5 * vivo);
  }
  aro(c, 90, -280, (u - 10.8) / 2.4, 700, '255,170,90');
}
/** La mitad que todavía era brasa se enfría: queda el disco negro, con el borde apenas tibio. `k`: cuánto. */
function seEnfria(c, k, t) {
  sombra(c, 30, -280, 165, 0.85 * k);
  brillo(c, 90, -280, 180, '255,90,40', k * (0.08 + 0.05 * tiembla(t)));
}
const quedaNegro = (c, u, t) => { deAUna(c, u, VENTANAS, TODAVIA); seEnfria(c, tramo(u, 3.5, 9), t); };
const prendenLasVentanas = (c, u, t) => { seEnfria(c, 1, t); deAUna(c, u, VENTANAS, { prende: true }); };
const caeCeniza = (c, u, t) => { seEnfria(c, 1, t); motas(c, t, '210,205,200', 46, 1); };

// II. Las hogueras de los cerros se apagan una por una; al final, también la grande.
const LEJANAS = [[110, 0, 56, 3, [-72, 10]], [255, 70, 84, 5.5, [0, 92]], [440, -20, 56, 8, [-76, 0]], [540, 110, 96, 10.5, [0, 100]]];
function quedaUna(c, u, t, img) {
  deAUna(c, u, LEJANAS, { ...YA, img });
  const k = tramo(u, 5, 11.5);
  todo(c, `rgba(${NOCHE},${0.34 * k})`);
  sombra(c, -290, 100, 330, 0.92 * k);
  rescoldo(c, -290, 196, k, t);
  seAsoman(c, u, t, 9, [[700, -70, 4], [600, -150, 4, 1], [330, -180, 3.5], [-730, -250, 3.5, 1]]);
}

// III. El farol tiembla, y los que miran se arriman.
function farolTiembla(c, u, t) {
  const k = sin(entre((u - 6) / 5) * PI) ** 2 * (0.6 + 0.4 * sin(t * 17));
  todo(c, `rgba(${NOCHE},${0.5 * k})`);
  for (const [x, y] of [[518, -65], [340, -25], [700, -45], [250, -10]]) brillo(c, x, y, 46, OJO, k);
}

// IV. La brasa casi apagada, que alguien aviva; después, los faroles.
const FAROLES = [[-490, -30, 125, 2.5], [510, -30, 125, 10.5]]; // la cámara va de uno al otro
function avivan(c, u, t) {
  deAUna(c, u, FAROLES, TODAVIA);
  const k = 1 - tramo(u, 6.5, 10.5);
  sombra(c, 5, -60, 300, 0.93 * k);
  rescoldo(c, 5, -10, k, t);
  aro(c, 5, -40, (u - 8.6) / 2, 460, '255,200,120');
}
function ponenFaroles(c, u, t) {
  deAUna(c, u, FAROLES, { prende: true });
  seAsoman(c, u, t, 4.5, [[-690, -40, 4, 1], [-590, 20, 3.5]]); seAsoman(c, u, t, 12, [[690, -30, 4], [600, 40, 3.5, 1]]);
}

// V. Desde un costado llega una luz: alguien viene a buscarlo.
function llegaLaLuz(c, u, t) {
  const k = tramo(u, 7.5, 13);
  brillo(c, -840, 260, 760 * k, FUEGO, 0.5 * k);
  brillo(c, -760 + 90 * k, 250, 60, '255,236,190', k * (0.7 + 0.3 * tiembla(t)));
}

// VI. Las hogueras vuelven a arder, de la más cercana a la más lejana, y con cada una vuelve su región.
const CAMINO = [[-235, 170, 100, [0, 62]], [90, 150, 70, [60, 20]], [325, 105, 80, [-56, 12]], [30, 30, 58, [-50, 10]], [-140, -25, 56, [0, 40]], [25, -65, 42, [0, 30]], [135, -75, 40, [0, 28]], [240, -100, 36, [0, 26]], [320, -120, 30, [0, 22]], [265, -148, 26, [0, 20]], [385, -185, 24, [0, 18]]]
  .map(([x, y, r, calco], i) => [x, y, r, 0.4 + i * 1.4, calco]);
const haciaElSol = (c, u, t) => brillo(c, 400, -270, 170 + 20 * tiembla(t), '255,120,60', 0.4 * tramo(u, 4, 10));

// El leñador: se le apaga la antorcha a mitad de camino.
function seApagaLaAntorcha(c, u, t) {
  const k = tramo(u, 5, 9);
  todo(c, `rgba(${NOCHE},${0.45 * k})`);
  sombra(c, 300, -45, 190, 0.95 * k);
  brillo(c, 300, -30, 20, '255,90,30', k * (0.4 + 0.3 * tiembla(t)));
  seAsoman(c, u, t, 9.5, [[560, -130, 4.5], [705, 10, 4.5, 1], [450, -210, 3.5], [640, -240, 3.5, 1], [760, -120, 4]]);
}

// La campanera: cada campanada sale de la campana y cruza el valle.
function campanadas(c, u, t) {
  c.globalCompositeOperation = 'lighter';
  for (let n = 0; n < 3; n++) {
    const k = (t * 0.36 + n / 3) % 1;
    c.strokeStyle = `rgba(255,214,150,${0.1 * (1 - k)})`; c.lineWidth = 46 - 30 * k;
    c.beginPath(); c.arc(-420, -170, 60 + 1250 * k, 0, TAU); c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
}
const vuelvenMas = (c, u, t) => { campanadas(c, u, t); seAsoman(c, u, t, 3, [[565, 150, 4, 1], [650, 215, 3.5], [375, 120, 3.5], [720, 130, 4, 1]]); };

// El farolero: los faroles del camino, que él fue apagando; al final, el último y el que lleva en la mano.
function ibaApagando(c, u) {
  [[-467, -67, 2.5], [-242, -42, 5.5], [-72, -92, 8.5]].forEach(([x, y, cuando]) => { const k = 1 - tramo(u, cuando, cuando + 0.7); brillo(c, x, y, 100, VELA, 0.34 * k); brillo(c, x, y, 10, '255,236,190', 0.9 * k); });
}
function apagaElUltimo(c, u, t) {
  const [uno, otro] = [tramo(u, 6, 7), tramo(u, 11, 12)];
  sombra(c, 435, -250, 320, 0.96 * uno);
  sombra(c, 320, 220, 230, 0.96 * otro);
  todo(c, `rgba(${NOCHE},${0.25 * uno + 0.3 * otro})`);
  seAsoman(c, u, t, 12.5, [[-600, -110, 4.5], [-150, -210, 4, 1], [610, -60, 4.5, 1], [100, -150, 3.5], [-380, 40, 4]]);
}

// Los hermanos: golpean del lado de adentro. Después, no golpean más. `hasta`: cuándo dejan.
function golpean(c, u, t, hasta) {
  const golpe = (v) => (v < 0.18 ? sin(v / 0.18 * PI) : 0);
  brillo(c, 0, 120, 430, FUEGO, 0.34 * Math.max(golpe(t % 1.9), golpe((t + 1.6) % 1.9)) * (1 - tramo(u, hasta, hasta + 0.1)));
  const k = tramo(u, hasta + 2, hasta + 7);
  sombra(c, 0, 130, 250, 0.92 * k, 1.4); sombra(c, 0, 300, 330, 0.9 * k, 0.5);
}

// El Primer Cuidador: la vela casi se apaga con una corriente, y vuelve.
function velaTiembla(c, u, t) {
  const k = sin(entre((u - 6) / 4.5) * PI) ** 2 * (0.62 + 0.38 * sin(t * 17));
  todo(c, `rgba(${NOCHE},${0.66 * k})`);
  brillo(c, 540, -20, 240, FUEGO, 0.3 * k);
}

// Ella: se le cierran los ojos, y el fuego que cuidaba se apaga.
function seDuerme(c, u, t) {
  const k = tramo(u, 6, 13);
  todo(c, `rgba(${NOCHE},${0.58 * k})`);
  sombra(c, 115, -230, 400, 0.95 * k, 1.2);
  rescoldo(c, 115, -66, k, t);
}

// El Dueño de la Noche: de la brasa que le dejaron suben chispas, y se quedan: son las estrellas.
function nacenEstrellas(c, u, t) {
  for (let i = 0; i < 16; i++) {
    const k = tramo(u, 3 + i * 0.6, 7 + i * 0.6);
    if (!k) continue;
    const [x, y] = [-70 + (azar(i + 80) * 1300 - 600) * k + sin(k * 5 + i) * 30 * (1 - k), 150 - (540 + azar(i + 90) * 50 - (i % 4) * 60) * k];
    const late = k < 1 ? 1 : 0.55 + 0.45 * sin(t * 2 + i * 3);
    brillo(c, x, y, 16 - 9 * k, k < 1 ? '255,200,120' : '226,236,255', 0.7 * late);
    c.fillStyle = `rgba(255,250,235,${late})`; c.beginPath(); c.arc(x, y, 2 - k * 0.7, 0, TAU); c.fill();
  }
}

// --- Los guiones: las tomas de cada capítulo. [pintura, segundos, cámara al empezar, cámara al terminar, lo propio de la toma]. ---
// La cámara es [x, y, cuánto se acerca]: con 1 entra la pintura de arriba abajo. La clave es el número del capítulo, o de quién es el recuerdo.
const GUIONES = {
  0: [['mundo-01', 15, [-300, 170, 1.3], [90, -220, 1.4], elSolSeApaga], ['mundo-01', 11, [100, -280, 1.75], [60, -240, 1.5], quedaNegro], ['mundo-01', 14, [-420, 200, 1.6], [560, 60, 1.5], prendenLasVentanas], ['mundo-01', 11, [0, 40, 1], [150, 220, 1.3], caeCeniza]],
  1: [['mundo-02', 13, [-290, 110, 1.7], [-200, 60, 1.25]], ['mundo-02', 14, [110, 30, 1.75], [520, 70, 1.7], (c, u, t, img) => deAUna(c, u, LEJANAS, { img })], ['mundo-02', 15, [100, 40, 1], [-250, 80, 1.4], quedaUna]],
  2: [['mundo-03', 12, [-380, 60, 1.6], [35, -40, 1.6]], ['mundo-03', 13, [650, -20, 1.75], [380, 0, 1.6]], ['mundo-03', 14, [150, 40, 1], [250, 0, 1.3], farolTiembla]],
  3: [['mundo-04', 12, [-140, -280, 1.7], [5, -60, 1.55], avivan], ['mundo-04', 13, [5, -40, 1.75], [110, 70, 1.5], (c, u) => deAUna(c, u, FAROLES, TODAVIA)], ['mundo-04', 15, [-400, 20, 1.25], [400, 20, 1.25], ponenFaroles]],
  4: [['mundo-05', 12, [-320, -40, 1.6], [20, 0, 1.55]], ['mundo-05', 11, [350, -40, 1.6], [540, -120, 1.75]], ['mundo-05', 15, [0, 40, 1], [20, 20, 1.3], llegaLaLuz]],
  5: [['mundo-06', 17, [-235, 170, 1.75], [300, -130, 1.7], (c, u, t, img) => deAUna(c, u, CAMINO, { prende: true, img })], ['mundo-06', 13, [0, 40, 1], [250, -120, 1.45], haciaElSol], ['mundo-06', 10, [400, -270, 1.75], [300, -200, 1.5], (c, u, t) => haciaElSol(c, 99, t)]],
  lenador: [['mundo-07', 12, [-415, 90, 1.75], [-150, 40, 1.4]], ['mundo-07', 12, [270, 40, 1.6], [520, -40, 1.6]], ['mundo-07', 16, [0, 20, 1], [250, 0, 1.3], seApagaLaAntorcha]],
  campanera: [['mundo-08', 13, [-420, -180, 1.6], [-300, 40, 1.5], campanadas], ['mundo-08', 12, [520, 260, 1.75], [330, 180, 1.7], vuelvenMas], ['mundo-08', 15, [0, 0, 1], [200, 120, 1.3], campanadas]],
  farolero: [['mundo-09', 13, [-470, -40, 1.7], [-60, -60, 1.6], ibaApagando], ['mundo-09', 12, [230, 60, 1.6], [435, -220, 1.75]], ['mundo-09', 17, [0, 0, 1], [300, 40, 1.3], apagaElUltimo]],
  yunque: [['mundo-10', 12, [-310, 80, 1.7], [0, 60, 1.5], (c, u, t) => golpean(c, u, t, 1e9)], ['mundo-10', 12, [300, 80, 1.7], [0, 250, 1.7], (c, u, t) => golpean(c, u, t, 1e9)], ['mundo-10', 17, [0, -40, 1], [0, 60, 1.25], (c, u, t) => golpean(c, u, t, 6)]],
  primero: [['mundo-11', 13, [-200, 280, 1.7], [-270, -120, 1.6]], ['mundo-11', 12, [80, 40, 1.7], [520, -20, 1.75]], ['mundo-11', 15, [0, 0, 1], [-100, 60, 1.25], velaTiembla]],
  ella: [['mundo-12', 13, [600, 100, 1.6], [115, -200, 1.4]], ['mundo-12', 12, [-420, 80, 1.7], [-230, 50, 1.6]], ['mundo-12', 17, [0, -20, 1], [-150, 20, 1.25], seDuerme]],
  faro: [['reliquia', 13, [0, 0, 1], [0, 0, 1.6]], ['reliquia', 11, [-190, -20, 2.2], [190, -20, 2.2]], ['reliquia', 14, [0, -230, 1.8], [0, 0, 1]]],
  magia: [['mundo-14', 13, [460, -120, 1.7], [-200, -80, 1.5]], ['mundo-14', 12, [-230, 200, 1.75], [-100, 150, 1.5]], ['mundo-14', 15, [0, 0, 1], [-150, 80, 1.25]]],
  dueno: [['mundo-15', 13, [90, -260, 1.7], [20, 60, 1.6]], ['mundo-15', 12, [-250, 110, 1.75], [-70, 150, 1.75]], ['mundo-15', 16, [0, 0, 1], [0, -150, 1.3], nacenEstrellas]],
};
/** Las pinturas que usa el cine de un capítulo, o nada si no tiene. */
export const pinturasDe = (clave) => GUIONES[clave]?.flatMap(([arte]) => [arte, ...(VIDA[arte].piezas ?? []).map(([suelta]) => suelta)]);

/** Los capítulos que ya tienen dibujos propios para cada toma: [escena, segundos, desde qué momento]. Si la placa de video no puede, va el guion de arriba. */
const ESCENAS = { 0: TOMAS_SOL, 1: TOMAS_HOGUERAS, 3: TOMAS_BRASA };

const PINTURAS = new Map();
function pintura(nombre) {
  if (!PINTURAS.has(nombre)) PINTURAS.set(nombre, Object.assign(new Image(), { src: new URL(`../arte/${nombre}.webp`, import.meta.url).href }));
  return PINTURAS.get(nombre);
}
const lista = (img) => img.complete && img.naturalWidth > 0;

/** Pone la cámara: lo que se pinte después va en puntos de la pintura. Nunca muestra más allá de sus bordes. */
function enfocar(c, w, h, [x, y, cerca]) {
  let [ancho, alto] = [medio * 2 / cerca * w / h, medio * 2 / cerca];
  if (ancho > 1600) [ancho, alto] = [1600, 1600 * h / w];
  const e = h / alto;
  const [cx, cy] = [entre(x, -800 + ancho / 2, 800 - ancho / 2), entre(y, -medio + alto / 2, medio - alto / 2)];
  c.setTransform(e, 0, 0, e, w / 2 - cx * e, h / 2 - cy * e);
  return [cx, cy, 1600 / ancho];
}
/** Una pieza suelta delante de la pintura: cuanto más cerca está, más se corre y más crece al moverse la cámara. Eso da la profundidad.
 * [arte, x, y de la base, ancho, cercanía (1 es pegada a la pintura), cuánto se mece]. `camara`: lo que devolvió `enfocar`. */
function pieza(c, [arte, x, y, ancho, cercania = 1, mece = 0], [cx, cy, acerca], t, i) {
  const img = pintura(arte);
  const [crece, alto] = [acerca ** (cercania - 1), ancho * img.naturalHeight / img.naturalWidth];
  c.save();
  c.translate(cx + (x - cx * cercania) * crece, cy + (y - cy * cercania) * crece);
  c.scale(crece, crece); c.transform(1, 0, mece * 0.01 * sin(t * 0.9 + i * 2), 1 + mece * 0.004 * sin(t * 1.7 + i), 0, 0);
  c.drawImage(img, -ancho / 2, -alto, ancho, alto);
  c.restore();
}

function pintarToma(c, w, h, { escena, desde, arte, dura, de, a, propio }, u, t) {
  if (escena) {
    c.setTransform(1, 0, 0, 1, w / 2, h / 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    escena.pintar(c, desde + u, { ancho: w / 2, arriba: -h / 2, abajo: h / 2 });
    return;
  }
  const [img, v] = [pintura(arte), VIDA[arte]];
  const k = u / dura;
  const avance = 0.4 * k + 0.6 * suave(entre(k)); // no frena del todo: mientras se funde con la que sigue, todavía se mueve
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#05070c'; c.fillRect(0, 0, w, h);
  medio = 800 * img.naturalHeight / img.naturalWidth;
  const camara = enfocar(c, w, h, [de[0] + (a[0] - de[0]) * avance + sin(t * 0.31) * 6, de[1] + (a[1] - de[1]) * avance + sin(t * 0.23 + 1) * 4, de[2] + (a[2] - de[2]) * avance]);
  c.drawImage(img, -800, -medio, 1600, medio * 2);
  if (v.gira) girar(c, img, v.gira, t);
  v.llamas?.forEach((l, i) => bailar(c, img, l, t, i));
  v.fuegos?.forEach(([x, y, r, rgb = FUEGO, fuerza = 1], i) => brillo(c, x, y, r * (0.92 + 0.1 * tiembla(t, i)), rgb, fuerza * (0.09 + 0.11 * tiembla(t, i + 3))));
  v.brasas?.forEach((b, i) => brasas(c, b, t, i * 40));
  propio?.(c, u, t, img);
  if (v.niebla) niebla(c, v.niebla, t, v.nieblaEn);
  v.ojos?.forEach((o, i) => mirada(c, o, t, i));
  v.piezas?.forEach((p, i) => pieza(c, p, camara, t, i));
  if (v.lluvia) lluvia(c, t);
  if (v.motas) motas(c, t, ...v.motas);
  if (v.estrellas) titilar(c, t, v.estrellas);
  if (v.rayo) refucilo(c, v.rayo, t);
}

/** Pasa el cine de un capítulo en su lienzo, en ronda, hasta que se lo para o el lienzo deja de estar. */
export class Cine {
  constructor(lienzo, clave) {
    this.lienzo = lienzo;
    this.clave = clave;
    if (ESCENAS[clave]) { this.tomas = ESCENAS[clave].map(([escena, dura, desde]) => ({ escena, dura, desde })); this.pinturas = []; } else this.conGuion();
    this.otra = document.createElement('canvas'); // donde se pinta la toma que se va, mientras se funde
    this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pedido = requestAnimationFrame((ahora) => this.cuadro(ahora));
  }

  conGuion() {
    this.tomas = GUIONES[this.clave].map(([arte, dura, de, a, propio]) => ({ arte, dura, de, a, propio }));
    this.pinturas = pinturasDe(this.clave).map(pintura);
  }

  get total() { return this.tomas.reduce((suma, toma) => suma + toma.dura, 0); }

  /** Si ya se puede pasar: con todo bajado, o con el guion si la placa de video no pudo. */
  listo() {
    const escenas = this.tomas.flatMap(({ escena }) => escena ?? []);
    escenas.forEach((e) => e.preparar());
    if (escenas.some((e) => e.estado() === 'no')) { this.soltar(); this.conGuion(); return false; }
    return escenas.every((e) => e.estado() === 'lista') && this.pinturas.every(lista);
  }

  soltar() { this.tomas.forEach(({ escena }) => escena?.soltar()); }

  parar() {
    cancelAnimationFrame(this.pedido);
    this.soltar();
    this.lienzo = null;
  }

  cuadro(ahora) {
    const lienzo = this.lienzo;
    if (!lienzo?.isConnected) return;
    const [w, h] = [lienzo.clientWidth, lienzo.clientHeight];
    if (!w || !h) { this.soltar(); return; } // se cerró la ayuda: al volver a abrirla se arma otro
    this.pedido = requestAnimationFrame((otro) => this.cuadro(otro));
    if (!document.getElementById('tutorial').hidden) return; // tapado por el tutorial
    if (!this.listo()) return;
    const fino = min(1.5, devicePixelRatio || 1);
    const [an, al] = [Math.round(w * fino), Math.round(h * fino)];
    if (lienzo.width !== an || lienzo.height !== al) [lienzo.width, lienzo.height, this.otra.width, this.otra.height] = [an, al, an, al];
    this.inicio ??= ahora;
    // A quien pidió menos movimiento se le muestra quieta, en la mitad de la primera toma.
    const t = this.quieto ? this.tomas[0].dura / 2 : (ahora - this.inicio) / 1000;
    let [i, u] = [0, t % this.total];
    while (u >= this.tomas[i].dura) u -= this.tomas[i++].dura;
    const c = lienzo.getContext('2d');
    pintarToma(c, an, al, this.tomas[i], u, t);
    const [anterior, entra] = [this.tomas.at(i - 1), u / FUNDIDO];
    if (entra < 1 && !this.quieto) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (t < FUNDIDO) { c.fillStyle = `rgba(${NOCHE},${1 - suave(entra)})`; c.fillRect(0, 0, an, al); } // la primera vez sale de lo negro
      else { pintarToma(this.otra.getContext('2d'), an, al, anterior, anterior.dura + u, t); c.globalAlpha = 1 - suave(entra); c.drawImage(this.otra, 0, 0); c.globalAlpha = 1; }
    }
    // El marco: los bordes en penumbra y, abajo, por dónde va la ronda.
    c.setTransform(1, 0, 0, 1, 0, 0);
    const g = c.createRadialGradient(an / 2, al / 2, min(an, al) * 0.42, an / 2, al / 2, Math.hypot(an, al) * 0.56);
    g.addColorStop(0, `rgba(${NOCHE},0)`); g.addColorStop(1, `rgba(${NOCHE},.62)`);
    c.fillStyle = g; c.fillRect(0, 0, an, al);
    c.fillStyle = 'rgba(255,157,60,.55)'; c.fillRect(0, al - 3, an * (t % this.total) / this.total, 3);
    if (this.quieto) cancelAnimationFrame(this.pedido);
  }
}
