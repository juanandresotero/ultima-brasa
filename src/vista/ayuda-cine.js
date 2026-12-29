// El cine del cuento de "Cómo se juega": cada capítulo es una pintura (src/arte) que la cámara recorre en varias tomas,
// con lo que tiene vivo moviéndose de verdad: las llamas bailan, suben brasas, pasa la niebla, llueve, se abren ojos.
// Las medidas van en puntos de la pintura: 1600 x 900, con el cero en el medio y la y hacia abajo.
const { sin, PI, min, max } = Math;
const TAU = PI * 2;
const FUNDIDO = 1.8; // segundos que tarda una toma en tapar a la anterior
const NOCHE = '5,7,12';
const PENUMBRA = '11,15,23'; // lo que queda donde había un fuego: oscuro, pero no un agujero
const [FUEGO, FRIO, VELA, OJO] = ['255,140,50', '150,200,255', '255,196,120', '205,230,255'];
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
  if (fuerza <= 0.004 || r <= 1) return;
  c.globalCompositeOperation = 'lighter';
  mancha(c, x, y, r, [[0, `rgba(${rgb},${min(1, fuerza)})`], [1, `rgba(${rgb},0)`]]);
  c.globalCompositeOperation = 'source-over';
}
/** Oscuridad que tapa lo pintado: así se apaga un fuego que en la pintura está prendido. `achata`: cuánto se estira para arriba. */
function sombra(c, x, y, r, fuerza, achata = 1) {
  if (fuerza <= 0.004) return;
  c.save(); c.translate(x, y); c.scale(1, achata);
  mancha(c, 0, 0, r, [[0, `rgba(${PENUMBRA},${fuerza})`], [0.5, `rgba(${PENUMBRA},${fuerza * 0.8})`], [1, `rgba(${PENUMBRA},0)`]]);
  c.restore();
}

const aux = document.createElement('canvas');
/** Un pedazo de lienzo aparte, limpio, de por lo menos ese tamaño. */
function pedazo(ancho, alto) {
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
    a.drawImage(img, (x - w / 2 + 800) * k, (y - h + j + 450) * k, w * k, 3 * k, corre * FINO, (j - sube) * FINO, aw, 3 * FINO + 1.5);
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
  a.drawImage(img, (x - r + 800) * k, (y - r + 450) * k, r * 2 * k, r * 2 * k, -d / 2, -d / 2, d, d);
  fundir(a, d, d);
  c.drawImage(aux, 0, 0, d, d, x - r, y - r, r * 2, r * 2);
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
    const [x, y] = [azar(i + 9) * 1900 - 900 - v * 170, v * 1100 - 560];
    c.moveTo(x, y); c.lineTo(x - 9, y + 46);
  }
  c.stroke();
}
/** Motas en el aire: polen, polvo o ceniza. `cae`: 1 baja y -1 sube. */
function motas(c, t, rgb, cuantas, cae) {
  for (let i = 0; i < cuantas; i++) {
    const v = (t * (0.02 + azar(i) * 0.03) + azar(i + 5)) % 1;
    c.fillStyle = `rgba(${rgb},${sin(v * PI) * (0.3 + 0.45 * azar(i + 8))})`;
    c.beginPath(); c.arc(azar(i + 11) * 1600 - 800 + sin(t * 0.4 + i) * 34, cae * (v * 1000 - 500), 1.2 + azar(i + 2) * 2, 0, TAU); c.fill();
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
/** Un rayo que cambia de forma catorce veces por segundo, entre dos puntos. `panza`: cuánto se abre hacia un costado. */
function chispazo(c, [x0, y0, x1, y1, panza], t, i) {
  const paso = Math.floor(t * 14) + i * 31;
  if (azar(paso) < 0.3) return;
  c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
  for (const [ancho, a] of [[7, 0.07], [2.6, 0.28], [1.1, 0.8]]) {
    c.strokeStyle = `rgba(170,215,255,${a})`; c.lineWidth = ancho; c.beginPath(); c.moveTo(x0, y0);
    for (let n = 1; n < 12; n++) c.lineTo(x0 + (x1 - x0) * n / 12 + (panza + (azar(paso + n * 3) - 0.5) * 34) * sin(n / 12 * PI), y0 + (y1 - y0) * n / 12 + (azar(paso + n * 5) - 0.5) * 22);
    c.lineTo(x1, y1); c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
}
/** Un aro de luz que se abre: algo se acaba de prender, o de apagar. */
function aro(c, x, y, k, hasta, rgb) {
  if (k <= 0 || k >= 1) return;
  c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${rgb},${0.8 * (1 - k)})`; c.lineWidth = 7 * (1 - k) + 1.5;
  c.beginPath(); c.arc(x, y, hasta * (0.12 + 0.88 * k), 0, TAU); c.stroke(); c.globalCompositeOperation = 'source-over';
}
const todo = (c, rgba) => { c.fillStyle = rgba; c.fillRect(-800, -450, 1600, 900); };

// --- Lo que tiene vivo cada pintura, en todas sus tomas ---
// `llamas`: fuegos pintados que bailan. `gira`: un remolino. `fuegos`: [x, y, radio, color, fuerza] de cada luz que late.
// `brasas`, `niebla` (y `nieblaEn`: entre qué alturas), `ojos`, `lluvia`, `motas` [color, cuántas, cae] y `rayo`.
const VIDA = {
  apagado: { fuegos: [[0, -190, 340, '255,110,45', 0.9], [-90, -135, 110, '255,180,90', 1.3]], brasas: [[40, 20, 560, 420, 26]], niebla: 0.13, nieblaEn: [210, 430], ojos: [[-590, 245, 4, 1], [-330, 305, 3.5], [300, 335, 3.5], [600, 250, 4], [690, 385, 3.5, 1], [-760, 350, 3]] },
  aguante: { llamas: [[290, 5, 120, 140], [-500, -132, 44, 52, 0.6], [625, -192, 40, 46, 0.6]], fuegos: [[290, -40, 300], [-500, -150, 110], [-225, -165, 60], [625, -205, 90], [15, 110, 60]], brasas: [[290, -60, 120, 260, 16]], niebla: 0.12, nieblaEn: [160, 420] },
  atado: { fuegos: [[190, -128, 36, OJO, 1.7], [412, -52, 32, OJO, 1.7], [640, -88, 28, OJO, 1.5], [240, 32, 22, OJO, 1.3]], lluvia: true, rayo: [6.5, 220, -330], niebla: 0.15, nieblaEn: [0, 400] },
  nucleo: { gira: [0, -35, 186, 0.42], llamas: [[0, -176, 210, 136, 0.9]], fuegos: [[0, -30, 440, FUEGO, 1.2]], brasas: [[0, -60, 330, 380, 34]], niebla: 0.1, nieblaEn: [230, 430] },
  carta: { llamas: [[505, 252, 176, 196, 0.8], [185, 62, 270, 112, 0.5]], fuegos: [[330, 150, 300, FUEGO, 0.5]], motas: ['255,246,205', 34, -1] },
  portal: { llamas: [[-370, 192, 136, 156], [350, 166, 136, 156], [-210, 76, 84, 92, 0.8], [190, 76, 84, 92, 0.8], [186, 332, 84, 84, 0.6]], fuegos: [[-370, 150, 240], [350, 130, 240], [-210, 50, 130], [190, 50, 130], [0, -100, 380, FRIO]], brasas: [[-370, 120, 100, 220, 12], [350, 100, 100, 220, 12]], niebla: 0.12, nieblaEn: [150, 420] },
  lenador: { llamas: [[130, 336, 250, 256]], fuegos: [[130, 230, 470, FUEGO, 1.1]], brasas: [[130, 150, 160, 430, 30]], niebla: 0.09, nieblaEn: [-120, 180] },
  cartas: { llamas: [[50, -106, 54, 98, 0.7], [395, -58, 156, 112, 0.7]], fuegos: [[50, -140, 430, VELA], [430, -100, 200, FUEGO, 0.7]], motas: ['255,220,170', 20, -1] },
  despierta: { llamas: [[165, 62, 64, 74, 0.7], [505, 268, 96, 96, 0.6]], fuegos: [[165, 40, 170], [-290, -210, 62, '255,170,70', 1.4], [-340, -140, 56, '255,170,70', 1.4], [450, 230, 200, FUEGO, 0.6]], niebla: 0.16, nieblaEn: [100, 430], motas: ['205,218,255', 26, 1] },
  ella: { llamas: [[560, 172, 96, 84, 0.8], [250, 56, 44, 48, 0.6], [-520, 256, 270, 250, 0.3]], fuegos: [[560, 150, 260], [250, 45, 120], [-520, 190, 330, FUEGO, 0.8], [80, -330, 210, '190,200,255', 0.8]], brasas: [[560, 120, 80, 200, 10], [-500, 100, 220, 300, 14]], niebla: 0.08, nieblaEn: [160, 400] },
};

// --- Lo que pasa en una toma y en ninguna otra: (c, segundos de la toma, segundos del capítulo) ---

/** El sol todavía prendido, que titila y se apaga: debajo queda el disco negro de la pintura. */
function solVivo(c, u, t) {
  const titila = sin(u * 23) > 0.2 ? 0.28 : -0.12;
  const vivo = entre(1 - tramo(u, 6.5, 10.6) + titila * tramo(u, 6.3, 7.4) * (1 - tramo(u, 10, 10.8)));
  if (vivo > 0.01) {
    c.globalCompositeOperation = 'soft-light'; todo(c, `rgba(255,190,110,${0.9 * vivo})`);
    c.globalCompositeOperation = 'screen'; todo(c, `rgba(120,96,60,${0.5 * vivo})`);
    c.globalCompositeOperation = 'source-over';
    mancha(c, 0, -190, 300, [[0, `rgba(255,248,220,${vivo})`], [0.62, `rgba(255,216,134,${vivo})`], [0.86, `rgba(255,150,60,${vivo * 0.8})`], [1, 'rgba(255,120,40,0)']]);
    brillo(c, 0, -190, 1000 + 40 * sin(t * 2), '255,196,116', 0.5 * vivo);
  }
  aro(c, 0, -190, (u - 10.4) / 2.4, 760, '255,170,90');
}
const LEJANAS = [[-500, -150, 100, 3.2], [-225, -165, 54, 6], [625, -205, 84, 9.8]];
/** Las hogueras de los cerros se apagan una por una, cada una con su humo. `desde`: 99 las deja ya apagadas. */
function seApagan(c, u, desde = 0) {
  for (const [x, y, r, cuando] of LEJANAS) {
    const k = tramo(u + desde, cuando, cuando + 1.5);
    sombra(c, x, y, r, 0.97 * k);
    const humo = (u + desde - cuando) / 5;
    if (humo > 0 && humo < 1) { c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5 * sin(humo * PI); c.drawImage(nubeHecha(), x - 60 - humo * 20, y - 40 - humo * 150, 150 + humo * 90, 70 + humo * 40); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
}
function quedaUna(c, u, t) {
  seApagan(c, u, 99);
  const k = tramo(u, 5, 11.5);
  todo(c, `rgba(${NOCHE},${0.34 * k})`);
  sombra(c, 290, -40, 300, 0.92 * k);
  brillo(c, 290, -6, 38, '255,90,30', k * (0.3 + 0.25 * tiembla(t)));
  llamita(c, 290, 0, 15 * k, t);
  [[-640, 60, 4], [560, 120, 4, 1], [-150, -250, 3.5], [760, -40, 3.5]].forEach((o, i) => mirada(c, o, t, i + 20, tramo(u, 9 + i * 0.7, 10 + i * 0.7)));
}
/** La brasa casi apagada, que alguien aviva. */
function avivan(c, u, t) {
  const k = 1 - tramo(u, 6.5, 10.5);
  sombra(c, 0, -60, 420, 0.93 * k);
  brillo(c, 0, -6, 46 + 14 * tiembla(t), '255,110,40', 0.6 * k);
  llamita(c, 0, 4, 20 * k, t);
  aro(c, 0, -30, (u - 8.6) / 2, 520, '255,200,120');
}
const BRASEROS = [[-290, 203, 3], [80, 204, 6], [362, 196, 9]];
/** Alrededor de la brasa se prenden los braseros, y de lejos empiezan a mirar. */
function braseros(c, u, t) {
  BRASEROS.forEach(([x, y, cuando], i) => { llamita(c, x, y, 44 * tramo(u, cuando, cuando + 0.8), t, i); aro(c, x, y - 20, (u - cuando) / 1.2, 150, '255,190,110'); });
  [[-640, 30, 4], [650, 20, 4, 1], [-430, -80, 3.5], [500, -110, 3.5]].forEach((o, i) => mirada(c, o, t, i + 30, tramo(u, 9.5 + i * 0.8, 10.5 + i * 0.8)));
}
/** Desde un costado llega una luz: alguien viene a buscarlo. */
function llegaLaLuz(c, u, t) {
  const k = tramo(u, 7.5, 13);
  brillo(c, -840, 260, 760 * k, FUEGO, 0.5 * k);
  brillo(c, -760 + 90 * k, 250, 60, '255,236,190', k * (0.7 + 0.3 * tiembla(t)));
}
const FOGATAS = [[-370, 150, 150, 0], [-210, 50, 96, 3.2], [190, 50, 96, 7], [350, 130, 150, 10.4]];
const RAYOS = [[0, -350, 0, 130, -92], [0, -350, 0, 130, 92]];
/** Las hogueras vuelven a arder de a una. `desde`: cuántos segundos ya pasaron. `abre`: cuándo se abre el portal (sin él, no se abre). */
function vuelvenAArder(c, u, t, desde = 0, abre = 1e9) {
  for (const [x, y, r, cuando] of FOGATAS) { sombra(c, x, y, r * 1.5, 0.95 * (1 - tramo(u + desde, cuando, cuando + 1.1))); aro(c, x, y, (u + desde - cuando) / 1.4, r * 2.2, '255,190,110'); }
  const k = tramo(u, abre, abre + 1.2);
  sombra(c, 0, -110, 230, 0.94 * (1 - k), 1.75);
  if (k > 0) { RAYOS.forEach((r, i) => chispazo(c, r, t, i)); brillo(c, 0, -110, 1300, '190,220,255', 0.7 * sin(entre((u - abre) / 1.6) * PI)); aro(c, 0, -110, (u - abre) / 2.2, 760, '190,220,255'); }
}
/** La fogata se va quedando sin leña, y lo oscuro se arrima. */
function seQuedaSinLeña(c, u, t) {
  const k = tramo(u, 5.5, 12);
  todo(c, `rgba(${NOCHE},${0.56 * k})`);
  sombra(c, 130, 215, 290, 0.92 * k);
  brillo(c, 130, 312, 44, '255,90,30', k * (0.3 + 0.25 * tiembla(t)));
  llamita(c, 130, 318, 18 * k, t);
  [[-650, -130, 4.5], [560, -70, 4.5, 1], [370, -210, 3.5], [-420, -260, 3.5, 1], [700, 130, 4]].forEach((o, i) => mirada(c, o, t, i + 40, tramo(u, 9 + i * 0.6, 10 + i * 0.6)));
}
/** La vela casi se apaga con una corriente, y vuelve. */
function velaTiembla(c, u, t) {
  const k = sin(entre((u - 6) / 4.5) * PI) ** 2 * (0.62 + 0.38 * sin(t * 17));
  todo(c, `rgba(${NOCHE},${0.66 * k})`);
  brillo(c, 430, -100, 240, FUEGO, 0.3 * k);
}
/** Ella abre los ojos. */
function abreLosOjos(c, u, t) {
  const k = tramo(u, 3.4, 5) * (1 - 0.6 * tramo(u, 5.4, 8.5));
  for (const [x, y] of [[-290, -210], [-340, -140]]) brillo(c, x, y, 66, '255,180,90', 0.6 * k * (0.8 + 0.2 * tiembla(t)));
  brillo(c, -315, -175, 420, '255,176,96', 0.1 * k);
}
const portalAbierto = (c, u, t) => RAYOS.forEach((r, i) => chispazo(c, r, t, i));

// --- Los guiones: las tomas de cada capítulo. [pintura, segundos, cámara al empezar, cámara al terminar, lo propio de la toma, hasta dónde puede mirar]. ---
// La cámara es [x, y, cuánto se acerca]: con 1 entra la pintura de arriba abajo. La clave es el número del capítulo, o de quién es el recuerdo.
const SOLO_ELLOS = [110, 800]; // de la pintura del atado, la parte donde no se lo ve a él
const GUIONES = {
  0: [['apagado', 15, [0, 150, 1], [0, -160, 1.3], solVivo], ['apagado', 11, [30, -200, 1.75], [-20, -170, 1.5]], ['apagado', 11, [-90, -70, 1.7], [0, 140, 1.3]], ['apagado', 12, [-560, 290, 1.75], [520, 310, 1.7]]],
  1: [['aguante', 13, [290, -40, 1.75], [-80, -60, 1.25]], ['aguante', 14, [-420, -150, 1.75], [520, -170, 1.7], (c, u) => seApagan(c, u)], ['aguante', 15, [0, 40, 1], [200, -20, 1.4], quedaUna]],
  2: [['apagado', 12, [-600, 300, 1.8], [-250, 330, 1.7]], ['atado', 13, [640, -60, 1.75], [330, -40, 1.6], null, SOLO_ELLOS], ['atado', 14, [450, 70, 1.5], [420, 0, 1.75], null, SOLO_ELLOS]],
  3: [['nucleo', 12, [-250, -330, 1.75], [0, -60, 1.5], avivan], ['nucleo', 13, [0, -50, 1.8], [0, -20, 1.4]], ['nucleo', 16, [0, 40, 1.05], [0, 30, 1.2], braseros]],
  4: [['carta', 12, [-260, 20, 1.3], [200, 110, 1.55]], ['carta', 9, [90, 110, 1.8], [330, 160, 1.6]], ['atado', 13, [470, -30, 1.55], [-190, 10, 1.5]], ['atado', 15, [-60, 60, 1.05], [-140, 50, 1.3], llegaLaLuz]],
  5: [['portal', 14, [-330, 150, 1.7], [330, 130, 1.7], (c, u, t) => vuelvenAArder(c, u, t)], ['portal', 13, [0, 120, 1.15], [0, -90, 1.6], (c, u, t) => vuelvenAArder(c, u, t, 99, 6)], ['portal', 14, [0, -60, 1.5], [0, 60, 1], portalAbierto]],
  lenador: [['lenador', 13, [130, 230, 1.75], [-190, -70, 1.6]], ['lenador', 11, [-470, 290, 1.75], [-260, 80, 1.45]], ['lenador', 17, [0, 0, 1], [80, 60, 1.25], seQuedaSinLeña]],
  primero: [['cartas', 14, [-360, 160, 1.65], [40, -110, 1.7]], ['cartas', 12, [470, -110, 1.8], [330, -60, 1.5]], ['cartas', 15, [0, 0, 1], [-140, 70, 1.25], velaTiembla]],
  ella: [['despierta', 13, [330, 160, 1.55], [-240, -150, 1.5]], ['despierta', 11, [-300, -175, 1.8], [-250, -150, 1.55], abreLosOjos], ['ella', 13, [80, -300, 1.7], [290, 60, 1.6]], ['ella', 14, [0, 0, 1], [140, 50, 1.2]]],
};
/** ¿Ese capítulo tiene su cine? */
export const hayCine = (clave) => clave in GUIONES;

const PINTURAS = new Map();
function pintura(nombre) {
  if (!PINTURAS.has(nombre)) PINTURAS.set(nombre, Object.assign(new Image(), { src: new URL(`../arte/${nombre}.webp`, import.meta.url).href }));
  return PINTURAS.get(nombre);
}
const lista = (img) => img.complete && img.naturalWidth > 0;

/** Pone la cámara: lo que se pinte después va en puntos de la pintura. Nunca muestra más allá de sus bordes. */
function enfocar(c, w, h, [x, y, cerca], [desde, hasta] = [-800, 800]) {
  let [ancho, alto] = [900 / cerca * w / h, 900 / cerca];
  if (ancho > hasta - desde) [ancho, alto] = [hasta - desde, (hasta - desde) * h / w];
  const e = h / alto;
  c.setTransform(e, 0, 0, e, w / 2 - entre(x, desde + ancho / 2, hasta - ancho / 2) * e, h / 2 - entre(y, -450 + alto / 2, 450 - alto / 2) * e);
}

function pintarToma(c, w, h, { arte, dura, de, a, propio, tope }, u, t) {
  const [img, v] = [pintura(arte), VIDA[arte]];
  const k = u / dura;
  const avance = 0.4 * k + 0.6 * suave(entre(k)); // no frena del todo: mientras se funde con la que sigue, todavía se mueve
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#05070c'; c.fillRect(0, 0, w, h);
  enfocar(c, w, h, [de[0] + (a[0] - de[0]) * avance + sin(t * 0.31) * 6, de[1] + (a[1] - de[1]) * avance + sin(t * 0.23 + 1) * 4, de[2] + (a[2] - de[2]) * avance], tope);
  c.drawImage(img, -800, -450, 1600, 900);
  if (v.gira) girar(c, img, v.gira, t);
  v.llamas?.forEach((l, i) => bailar(c, img, l, t, i));
  v.fuegos?.forEach(([x, y, r, rgb = FUEGO, fuerza = 1], i) => brillo(c, x, y, r * (0.92 + 0.1 * tiembla(t, i)), rgb, fuerza * (0.09 + 0.11 * tiembla(t, i + 3))));
  v.brasas?.forEach((b, i) => brasas(c, b, t, i * 40));
  propio?.(c, u, t);
  if (v.niebla) niebla(c, v.niebla, t, v.nieblaEn);
  v.ojos?.forEach((o, i) => mirada(c, o, t, i));
  if (v.lluvia) lluvia(c, t);
  if (v.motas) motas(c, t, ...v.motas);
  if (v.rayo) refucilo(c, v.rayo, t);
}

/** Pasa el cine de un capítulo en su lienzo, en ronda, hasta que se lo para o el lienzo deja de estar. */
export class Cine {
  constructor(lienzo, clave) {
    this.lienzo = lienzo;
    this.tomas = GUIONES[clave].map(([arte, dura, de, a, propio, tope]) => ({ arte, dura, de, a, propio, tope }));
    this.total = this.tomas.reduce((suma, toma) => suma + toma.dura, 0);
    this.otra = document.createElement('canvas'); // donde se pinta la toma que se va, mientras se funde
    this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tomas.forEach(({ arte }) => pintura(arte));
    this.pedido = requestAnimationFrame((ahora) => this.cuadro(ahora));
  }

  parar() {
    cancelAnimationFrame(this.pedido);
    this.lienzo = null;
  }

  cuadro(ahora) {
    const lienzo = this.lienzo;
    if (!lienzo?.isConnected) return;
    const [w, h] = [lienzo.clientWidth, lienzo.clientHeight];
    if (!w || !h) return; // se cerró la ayuda: al volver a abrirla se arma otro
    this.pedido = requestAnimationFrame((otro) => this.cuadro(otro));
    if (!this.tomas.every(({ arte }) => lista(pintura(arte)))) return;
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
