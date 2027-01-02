// Modelos de todo lo que se construye o se encuentra: pintados una vez, con volumen y materiales.
// Cada receta devuelve el cuerpo y, si apunta, la pieza que gira. Lo que se mueve (fuego, chispas) va en dibujos.js.
import { CONSTRUCCIONES } from '../datos.js';
import { construccionEn } from '../reglas/estado.js';
import { avanceObra } from '../reglas/obra.js';
import { fijo, medio, T } from './base.js';
import { pintarAltar, pintarCristal, RUINAS_2D } from './hallazgos.js';
import { apoyo, aro, brillo, caja, cara, esfera, fuego, gema, hiladas, lineal, linea, M, ovalo, penasco, radial, remache, tambor, viga } from './pincel.js';
import { C, cap, cil, piso, pol } from './plano.js';
import { pintarPuerta } from './puertas.js';
import { arcoGiro, forma, GENERICAS, OFICIOS, TORRES } from './torres.js';

const NITIDEZ = 3; // puntos por pixel
const HOJA = { ancho: 108, alto: 124, x: 54, y: 86 }; // tamaño y dónde cae el centro de la casilla

// Las minas se dibujan según lo que sacan; `tapa` agrega lo propio de cada modelo comprado.
function mina(c, d, tapa) {
  OFICIOS[d.recurso](c, d);
  tapa?.(c);
}

// ---------- Muros: se unen con sus vecinos ----------
const LADOS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function muro(c, { union, nivel, material, detalle }) {
  const [der, aba, izq, arr] = LADOS.map((_, i) => Boolean(union & (1 << i)));
  const [x0, x1] = [izq ? -20.500 : -17, der ? 20.500 : 17];
  if (!aba) apoyo(c, 1, 18, 25, 7, 0.6);
  const [luz, med, som, neg] = material;
  const y1 = aba ? 22 : 4;
  cara(c, [[x0, arr ? -22 : -18], [x1, arr ? -22 : -18], [x1, y1], [x0, y1]], lineal(c, x0, -18, x1, y1, luz, med), null);
  hiladas(c, x0, arr ? -22 : -18, x1 - x0, y1 + (arr ? 22 : 18), 11, 19);
  if (!aba) {
    cara(c, [[x0, 4], [x1, 4], [x1, 19], [x0, 19]], lineal(c, 0, 4, 0, 19, med, som, neg), null);
    hiladas(c, x0, 4, x1 - x0, 15, 7.500, 17);
    linea(c, luz, 1, [x0, 4], [x1, 4]);
  }
  // Almenas y contorno solo donde termina el muro.
  const almena = nivel >= 2 ? [luz, luz, med, som] : null;
  if (almena && !arr) for (let x = x0 + 4; x < x1; x += 11) caja(c, x, -12, 7, 4, 7, almena);
  if (!izq) linea(c, '#0b0d0e', 1.300, [x0, arr ? -22 : -18], [x0, aba ? 22 : 19]);
  if (!der) linea(c, '#0b0d0e', 1.300, [x1, arr ? -22 : -18], [x1, aba ? 22 : 19]);
  if (!arr) linea(c, '#0b0d0e', 1.300, [x0, -18], [x1, -18]);
  if (!aba) linea(c, '#0b0d0e', 1.300, [x0, 19], [x1, 19]);
  if (nivel >= 4 && !aba) { linea(c, '#0e1215', 4, [x0, 13], [x1, 13]); linea(c, M.metal[1], 2.500, [x0, 12.700], [x1, 12.700]); if (nivel >= 5) for (const x of [-11, 0, 11]) remache(c, x, 13, 1.900); }
  detalle?.(c, { x0, x1, aba, arr });
  if (nivel >= 7) { linea(c, M.oro[3], 3.300, [x0, 4], [x1, 4]); linea(c, M.oro[1], 1.900, [x0, 3.700], [x1, 3.700]); }
  if (nivel >= 8) { brillo(c, 0, -6, 13, '255,150,50', 0.6); cara(c, [[0, -12], [4, -6], [0, 0], [-4, -6]], '#ffd38a', '#7a3a10', 1); }
  if (almena && !aba) for (let x = x0 + 4; x < x1; x += 11) caja(c, x, 5, 7, 4, 7, almena);
  if (nivel >= 6) puas(c, x0, x1, M.metal);
}
const puas = (c, x0, x1, [luz, med, som]) => { for (let x = x0 + 5; x < x1; x += 7.500) { cara(c, [[x - 2.600, -8], [x, -23], [x, -8]], luz, null); cara(c, [[x, -8], [x, -23], [x + 2.600, -8]], som, null); linea(c, '#0b0d0e', 0.8, [x - 2.600, -8], [x, -23], [x + 2.600, -8]); linea(c, med, 0.5, [x, -21], [x, -9]); } };
const HIERRO = ['#aebac3', '#75838e', '#434e57', '#1d2429'];
const tonoMuro = (nivel) => (nivel >= 9 ? M.hueso : nivel >= 3 ? M.piedra : ['#bdb3a0', '#877d6b', '#524a3d', '#282319']);

// ---------- Faroles ----------
function farol(c, { rgb, vidrio, techo = M.negro, rango, alto = 0, extra }) {
  apoyo(c, 1, 12, 18, 9);
  if (rango >= 6) for (const l of [-1, 1]) { viga(c, [l * 13, 14], [l * 2, -4], 3, M.negro); esfera(c, l * 13, 14, 2.400, M.metal); }
  tambor(c, 0, 15, 11, 4, rango >= 2 ? M.piedra : M.tierra); tambor(c, 0, 11, 7.500, 4, M.piedra);
  const y = -14 - alto;
  viga(c, [0, 8], [0, y], 4.600, M.negro);
  for (const f of [0.3, 0.7]) aro(c, 0, 8 + (y - 8) * f, 3.600, 2.200, rango >= 10 ? M.oro : M.metal);
  extra?.(c, y);
  brillo(c, 0, y - 8, 27, rgb, 0.65);
  caja(c, 0, y + 1, 17, 2, 2.500, techo);
  cara(c, [[-8, y - 2], [-6.500, y - 17], [6.500, y - 17], [8, y - 2]], radial(c, 0, y - 7, 13, '#fffbe8', vidrio[0], vidrio[1], vidrio[2]), '#0b0d0e', 1.200);
  for (const x of [-2.700, 2.700]) linea(c, '#14181a', 1.300, [x * 1.150, y - 2], [x, y - 17]);
  linea(c, 'rgba(255,255,255,0.8)', 1.200, [-6, y - 5], [-5.200, y - 13]);
  cara(c, [[-11, y - 16], [-3, y - 25], [0, y - 26], [0, y - 16]], lineal(c, -11, 0, 0, 0, techo[0], techo[1]), null);
  cara(c, [[0, y - 16], [0, y - 26], [3, y - 25], [11, y - 16]], lineal(c, 0, 0, 11, 0, techo[1], techo[3]), null);
  linea(c, '#0b0d0e', 1.200, [-11, y - 16], [-3, y - 25], [3, y - 25], [11, y - 16], [-11, y - 16]);
  esfera(c, 0, y - 27, 2.300, rango >= 10 ? M.oro : M.metal);
}
const AMBAR = ['#ffd27a', '#ff9d3c', '#a5480f'];

// ---------- Recetas ----------
// d: { nivel, recurso, union, rango, mut }. giro(d): a qué altura va y cómo se pinta, o null si no gira.
const RECETAS = {
  nucleo: { cuerpo(c) {
    apoyo(c, 0, 8, 40, 24, 0.7);
    const hexa = (r, y, alto, m) => {
      const p = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * r, y + Math.sin((i * Math.PI) / 3) * r * 0.78]);
      cara(c, [p[3], p[2], p[1], p[0], [p[0][0], p[0][1] - alto], [p[3][0], p[3][1] - alto]], lineal(c, -r, 0, r, 0, m[1], m[0], m[1], m[2], m[3]));
      for (const q of [p[1], p[2]]) linea(c, 'rgba(0,0,0,0.5)', 1, q, [q[0], q[1] - alto]);
      cara(c, p.map(([a, b]) => [a, b - alto]), lineal(c, -r, y - r, r, y + r * 0.6, m[0], m[1], m[2]));
      return p.map(([a, b]) => [a, b - alto]);
    };
    hexa(33, 5, 6, M.piedra); hexa(27, 0, 5, M.roca);
    const cima = hexa(21, -4, 4, M.negro);
    cima.forEach(([x, y], i) => { linea(c, '#ff8a2a', 1.500, [x, y], [x * 0.5, (y + 8) * 0.5 - 8]); tambor(c, x * 1.330, y * 1.300 + 9, 4.500, 10, M.piedra); gema(c, x * 1.330, y * 1.300 - 1, 6, 9, M.oro); });
    ovalo(c, 0, -8, 14, 11, radial(c, 0, -8, 15, '#ffe2a1', '#ff8a2a', '#8a2408', '#1c0b06'), '#0b0d0e', 1.500);
    brillo(c, 0, -8, 30, '255,130,40', 0.55);
  } },
  hoguera: { cuerpo(c) {
    apoyo(c, 0, 6, 38, 22, 0.7); ovalo(c, 0, 5, 23, 15, radial(c, 0, 3, 24, '#ff9d3c', '#6a2410', '#170c08'));
    const piedra = (i) => { const a = (i / 11) * Math.PI * 2; penasco(c, Math.cos(a) * 25, 5 + Math.sin(a) * 17, 7, M.roca, i); };
    for (let i = 6; i < 11; i++) piedra(i);
    viga(c, [-15, 13], [13, -3], 7, M.leña); viga(c, [15, 13], [-13, -3], 7, M.leña); viga(c, [0, 17], [1, -6], 6, M.leña);
    for (let i = 0; i < 6; i++) piedra(i);
    brillo(c, 0, 0, 40, '255,130,40', 0.5);
  }, quieto: (c) => fuego(c, 0, 9, 38) },
  santuario: { cuerpo(c) {
    apoyo(c, 0, 8, 32, 19); tambor(c, 0, 12, 25, 4, M.hueso); tambor(c, 0, 8, 20, 3, M.piedra);
    const col = (i) => { const a = i * 1.047 + 0.52; const [x, y] = [Math.cos(a) * 18, 5 + Math.sin(a) * 9]; tambor(c, x, y, 3, 20, M.hueso); tambor(c, x, y - 19, 4.300, 2.500, M.oro); };
    [3, 4, 5].forEach(col); brillo(c, 0, -8, 26, '255,210,110', 0.45); tambor(c, 0, 5, 6, 5, M.oro); [2, 0, 1].forEach(col);
  } },
  ...TORRES,
  mina: { cuerpo: (c, d) => mina(c, d) },
  minaProfunda: { cuerpo: (c, d) => mina(c, d, (x) => { cil(x, C.oro, 0, 21, 21, 4); cil(x, C.carbon, 0, 20, 14, 2); }) },
  minaFortin: { cuerpo: (c, d) => mina(c, d, (x) => { for (const a of [-16, 0, 16]) cap(x, C.gris, a, 16, 11, 9, 1); cap(x, C.gris, 0, 24, 44, 12, 2); cap(x, C.gris, 19, 14, 14, 26, 2); }), giro: () => ({ x: 19, alto: 14, pintar: (c) => arcoGiro(c, 0.62, C.crema) }) },

  muro: { cuerpo: (c, d) => muro(c, { ...d, material: tonoMuro(d.nivel) }) },
  puerta: { cuerpo: (c, d) => pintarPuerta(c, { ...d, piedra: d.como === 'muroHierro' ? HIERRO : tonoMuro(d.nivel) }) },
  muroPuas: { cuerpo: (c, d) => muro(c, { ...d, material: ['#c9b48f', '#8f7a58', '#554632', '#2a2117'], detalle(x, { x0, x1, aba }) {
    puas(x, x0, x1, M.hueso); if (!aba) for (let a = x0 + 5; a < x1; a += 8) cara(x, [[a - 2.500, 9], [a, 24], [a + 2.500, 9]], lineal(x, a - 2, 0, a + 2, 0, M.hueso[0], M.hueso[2]), '#0b0d0e', 0.9);
  } }) },
  muroHierro: { cuerpo: (c, d) => muro(c, { ...d, material: HIERRO, detalle(x, { x0, x1, aba }) {
    caja(x, 0, 2, x1 - x0 - 6, 15, 2, M.metal); for (const a of [-11, 0, 11]) for (const b of [-11, -2]) remache(x, a, b, 1.700, M.negro);
    if (!aba) { cara(x, [[x0 + 3, 6], [x1 - 3, 6], [x1 - 3, 17], [x0 + 3, 17]], lineal(x, x0, 6, x1, 17, M.metal[1], M.metal[2], M.metal[3])); viga(x, [x0 + 5, 16], [x1 - 5, 7], 2.400, M.negro); viga(x, [x0 + 5, 7], [x1 - 5, 16], 2.400, M.negro); for (const a of [x0 + 5.500, x1 - 5.500]) for (const b of [8, 15]) remache(x, a, b); }
  } }) },

  deposito: { cuerpo(c) { piso(c, 22, 10); cil(c, C.marron, 0, 14, 17, 22); cil(c, C.oro, 0, 6, 17.5, 3); pol(c, C.oxido, [[-21, -6], [0, -29], [21, -6], [12, -1], [-12, -1]]); cap(c, C.carbon, 0, 21, 12, 14, 5, { luz: 0, sombra: 2 }); } },
  estandarte: { cuerpo(c) { piso(c, 15, 7); cil(c, C.gris, 0, 15, 12, 6); cap(c, C.marron, 0, 10, 5, 54, 2); cap(c, C.marron, 10, -37, 24, 4, 2); cap(c, C.oro, 0, -43, 8, 8, 4); },
    quieto(c) { pol(c, C.crema, [[1.500, -39], [20.500, -39], [20.500, -8], [11, -15], [1.500, -8]]); cap(c, C.oro, 11, -22, 8, 8, 4); } },
  taller: { cuerpo(c) { piso(c, 23, 10); cap(c, C.carbon, 11, -12, 9, 20, 2); cap(c, C.crema, 0, 17, 32, 21, 2); cap(c, C.marron, -6, 17, 10, 13, 2); cap(c, C.fuego, 8, 13, 9, 8, 1, { luz: 0, sombra: 2 }); pol(c, C.turquesa, [[-22, -2], [-13, -23], [13, -23], [22, -2]]); } },
  // El disco gira, así que lo dibuja carcel.js encima: acá va solo su base de piedra.
  espejoLuz: { cuerpo(c) { apoyo(c, 1, 12, 22, 10, 0.6); tambor(c, 0, 16, 17, 4, M.piedra); tambor(c, 0, 11, 12, 4, M.roca); aro(c, 0, 8, 12, 5, M.oro); } },
  farol: { cuerpo: (c, d) => farol(c, { ...d, rgb: '255,160,60', vidrio: AMBAR }) },
  farolBlindado: { cuerpo: (c, d) => farol(c, { ...d, rgb: '255,160,60', vidrio: AMBAR, techo: M.metal, extra: (x, y) => { // chapas remachadas alrededor del pie y dos barrotes hasta el techo
    for (const l of [-1, 1]) { viga(x, [l * 9.500, 6], [l * 9.500, y - 15], 2.800, M.metal); cara(x, [[l * 1, -9], [l * 13, -5], [l * 14, 11], [l * 1, 16]], lineal(x, 0, 0, l * 14, 0, M.metal[0], M.metal[2]), '#0b0d0e', 1.300); for (const [a, b] of [[3.500, -4], [11, -1.500], [3.500, 11], [11.500, 8]]) esfera(x, l * a, b, 1.200, M.metal); }
  } }) },
  farolVigia: { cuerpo: (c, d) => farol(c, { ...d, rgb: '255,215,90', vidrio: ['#fff0a0', '#ffd23c', '#a5780f'], techo: M.cobre, alto: 13, extra: (x, y) => { for (const l of [-1, 1]) viga(x, [l * 12, 14], [l * 2, y + 8], 2.800, M.madera); viga(x, [-7.500, 2], [7.500, 2], 2.200, M.madera); } }) },
  farolSanador: { cuerpo: (c, d) => farol(c, { ...d, rgb: '130,225,100', vidrio: ['#d9ffb8', '#7ccb6b', '#2f6a28'], techo: M.hoja, extra: (x, y) => { for (let i = 0; i < 5; i++) { const b = 6 + ((y - 6) * i) / 5; ovalo(x, i % 2 ? 4 : -4, b, 3.200, 1.900, M.hoja[i % 2], '#0f2a20', 0.8); } } }) },
  farolHelado: { cuerpo: (c, d) => farol(c, { ...d, rgb: '130,215,250', vidrio: ['#e8fbff', '#8fdcf6', '#2f7aa0'], techo: M.hielo, extra: (x) => { gema(x, -9, 13, 6, 12, M.hielo, -2); gema(x, 9, 13, 6, 10, M.hielo, 2); } }) },
  farolGuerra: { cuerpo: (c, d) => farol(c, { ...d, rgb: '255,95,70', vidrio: ['#ffc9a8', '#ff6b4a', '#8f1f10'], techo: M.teja, extra: (x, y) => { for (const l of [-1, 1]) { cara(x, [[l * 7, y - 5], [l * 18, y - 20], [l * 14, y - 3], [l * 8, y + 1]], lineal(x, l * 7, 0, l * 18, 0, M.metal[2], M.metal[0]), '#0b0d0e', 1.100); viga(x, [l * 10, 13], [l * 3, -4], 2.600, M.negro); } } }) },
};

/**
 * La losa clara sobre la que va todo lo que construiste (menos los muros, que son muchos), con una brasa encendida en la esquina.
 * Es la señal de "esto es mío": una mina no se confunde con el recurso ni con una piedra del paisaje.
 */
function losa(c) {
  ovalo(c, 0, 14, 28, 12.500, lineal(c, -28, 0, 28, 0, '#efe8d5', '#b9b09a'), '#3b3120', 1.400);
  ovalo(c, 0, 13, 24.500, 10.500, 'rgba(255,255,255,0)', 'rgba(255,255,255,0.35)', 1);
  brillo(c, 21, 17, 7, '255,150,50', 0.85);
  cara(c, [[21, 12.500], [24.500, 17], [21, 21.500], [17.500, 17]], '#ffb648', '#7a3a10', 1);
}

// ---------- Lo que se encuentra ----------
const pino = (c, x, y, h, sal) => {
  apoyo(c, x + 1, y, h * 0.330, h * 0.140, 0.6); viga(c, [x, y], [x, y - h * 0.3], 4, M.leña);
  for (let i = 0; i < 4; i++) {
    const [py, w] = [y - h * (0.160 + i * 0.200), h * (0.340 - i * 0.070)]; const alto = h * 0.380;
    const p = [[x, py - alto]]; for (let k = 1; k <= 3; k++) p.push([x + w * (k / 3), py - alto + (alto * k) / 3 - (k < 3 ? 0 : 1)], [x + w * (k / 3) * 0.800, py - alto + (alto * k) / 3 - 0.500]);
    const q = p.slice(1).map(([a, b]) => [2 * x - a, b]).reverse();
    cara(c, [...p, [x, py + 1.500], ...q], lineal(c, x - w, py - alto, x + w, py, M.hoja[i > 2 ? 0 : 1], M.hoja[1], M.hoja[2], M.hoja[3]), '#0a1a14', 0.9);
    for (let k = 0; k < 4; k++) { const f = fijo(sal * 9 + i, k); linea(c, 'rgba(170,220,140,0.4)', 0.8, [x - w * f * 0.8, py - alto * (0.150 + f * 0.300)], [x - w * f * 0.8 - 2, py - alto * (0.050 + f * 0.300)]); }
  }
};
// Los yacimientos son macizos de varias casillas. No se dibujan casilla por casilla: en cada casilla van DOS grupos, puestos en cualquier lado (no en la cuadrícula),
// cada uno con dos o tres piezas de diseños distintos mezcladas (cuatro árboles, cuatro rocas, cuatro cristales), en cinco tamaños. Así se ve un bosque o una cantera, y ninguno igual a otro.
// Lo que se le suma al color de un yacimiento que ya tiene mina, para que se distinga de lejos: el bosque se pone de otoño; la roca, de la luz de la faena.
const TRABAJADO = { madera: 0x7a3800, piedra: 0x5e4212, hierro: 0x5c2400, cristal: 0x40306a };
const GRUPOS = 8;
const TAMANIOS = [0.62, 0.8, 1, 1.22, 1.45];
const suerte = (sal, i, k) => fijo(sal * 13 + i * 7 + 3, k + 5);
const NEGRO = '#0a1a14';
/** Un abeto: más ancho y más oscuro que el pino, de tres pisos caídos. */
const abeto = (c, x, y, h) => {
  apoyo(c, x + 1, y, h * 0.4, h * 0.15, 0.6); viga(c, [x, y], [x, y - h * 0.25], 5, M.leña);
  for (let i = 0; i < 3; i++) {
    const [py, w, alto] = [y - h * (0.14 + i * 0.25), h * (0.46 - i * 0.11), h * 0.44];
    cara(c, [[x, py - alto], [x + w * 0.45, py - alto * 0.45], [x + w * 0.3, py - alto * 0.42], [x + w, py + 2], [x, py - 2], [x - w, py + 2], [x - w * 0.3, py - alto * 0.42], [x - w * 0.45, py - alto * 0.45]], lineal(c, x - w, py - alto, x + w, py, M.hoja[1], M.hoja[2], M.hoja[3]), NEGRO, 0.9);
  }
};
/** Un árbol de copa redonda: tronco y tres bochas de hojas. */
const frondoso = (c, x, y, h) => {
  apoyo(c, x + 1, y, h * 0.4, h * 0.14, 0.6); viga(c, [x, y], [x, y - h * 0.5], 5.5, M.leña);
  for (const [dx, dy, r] of [[-0.19, 0.5, 0.25], [0.2, 0.54, 0.23], [0, 0.72, 0.28]]) ovalo(c, x + dx * h, y - dy * h, r * h, r * h * 0.86, radial(c, x + dx * h - r * h * 0.3, y - dy * h - r * h * 0.3, r * h * 1.25, M.hoja[0], M.hoja[1], M.hoja[3]), NEGRO, 0.9);
};
/** Un ciprés: alto y angosto, como una llama verde. */
const cipres = (c, x, y, h) => {
  apoyo(c, x + 1, y, h * 0.2, h * 0.09, 0.6); viga(c, [x, y], [x, y - h * 0.18], 3.5, M.leña);
  const w = h * 0.17;
  cara(c, [[x, y - h * 1.04], [x + w * 0.7, y - h * 0.7], [x + w, y - h * 0.34], [x + w * 0.55, y - h * 0.1], [x, y - h * 0.06], [x - w * 0.55, y - h * 0.1], [x - w, y - h * 0.34], [x - w * 0.7, y - h * 0.7]], lineal(c, x - w, 0, x + w, 0, M.hoja[1], M.hoja[2], M.hoja[3]), NEGRO, 0.9);
};
const ARBOLES = [pino, abeto, frondoso, cipres];
/** Un bloque de cantera: anguloso, de caras planas. */
const bloque = (c, x, y, r, mat) => {
  const [w, h, f] = [r * 1.05, r * 1.15, r * 0.42];
  cara(c, [[x - w, y - h * 0.2], [x - w * 0.5, y - h], [x + w * 0.7, y - h * 0.92], [x + w, y - h * 0.1], [x + w * 0.6, y + f], [x - w * 0.7, y + f]], mat[1], '#0b0d0e', 1.2);
  cara(c, [[x - w * 0.5, y - h], [x + w * 0.7, y - h * 0.92], [x + w * 0.35, y - h * 0.5], [x - w * 0.75, y - h * 0.55]], mat[0], null);
  cara(c, [[x + w * 0.7, y - h * 0.92], [x + w, y - h * 0.1], [x + w * 0.6, y + f], [x + w * 0.35, y - h * 0.5]], mat[2], null);
};
/** Una aguja de piedra: alta y en punta. */
const aguja = (c, x, y, r, mat) => {
  const [w, h, pie] = [r * 0.62, r * 2.3, y + r * 0.3];
  cara(c, [[x - w, pie], [x - w * 0.5, y - h * 0.55], [x + w * 0.1, y - h], [x + w * 0.75, y - h * 0.4], [x + w, pie]], mat[1], '#0b0d0e', 1.2);
  cara(c, [[x - w, pie], [x - w * 0.5, y - h * 0.55], [x + w * 0.1, y - h], [x - w * 0.05, pie]], mat[0], null);
  cara(c, [[x + w * 0.1, y - h], [x + w * 0.75, y - h * 0.4], [x + w, pie], [x + w * 0.3, pie]], mat[2], null);
};
/** Lajas: piedras chatas, apiladas. */
const lajas = (c, x, y, r, mat) => {
  for (let i = 0; i < 3; i++) {
    const [w, py] = [r * (1.15 - i * 0.22), y - i * r * 0.5];
    cara(c, [[x - w, py], [x - w * 0.8, py - r * 0.42], [x + w * 0.85, py - r * 0.46], [x + w, py - r * 0.04], [x + w * 0.8, py + r * 0.3], [x - w * 0.85, py + r * 0.3]], mat[1], '#0b0d0e', 1.1);
    cara(c, [[x - w * 0.8, py - r * 0.42], [x + w * 0.85, py - r * 0.46], [x + w * 0.6, py - r * 0.12], [x - w * 0.62, py - r * 0.1]], mat[0], null);
  }
};
const ROCAS = [(c, x, y, r, mat, sal) => penasco(c, x, y - r * 0.4, r, mat, sal), bloque, aguja, lajas];
const MENA = ['#8b7a74', '#5a4b47', '#352b29', '#171211'];
/** Las pintas de hierro de una roca. */
function pintas(c, x, y, r, sal) {
  for (let k = 0; k < 4; k++) {
    const [u, v] = [(fijo(sal + k, 20) - 0.5) * r * 1.2, (fijo(sal + k, 40) - 0.7) * r];
    cara(c, [[x + u - 3, y + v], [x + u, y + v - 3], [x + u + 3.5, y + v], [x + u + 0.5, y + v + 3]], lineal(c, x + u - 3, y + v - 3, x + u + 3, y + v + 3, M.hierro[0], M.hierro[1], M.hierro[2]), '#371a0d', 0.7);
  }
}
// Un cristal alto, una drusa de tres, un prisma bajo y ancho, y una aguja fina e inclinada.
const CRISTALES = [
  (c, x, y, w, h) => gema(c, x, y, w, h, M.cristal, w > 9 ? 2 : -2),
  (c, x, y, w, h) => { gema(c, x - w * 0.7, y, w * 0.7, h * 0.6, M.cristal, -5); gema(c, x + w * 0.7, y, w * 0.7, h * 0.68, M.cristal, 5); gema(c, x, y + 2, w * 0.85, h * 0.9, M.cristal, 0); },
  (c, x, y, w, h) => gema(c, x, y, w * 1.7, h * 0.5, M.cristal, 1),
  (c, x, y, w, h) => gema(c, x, y, w * 0.55, h * 1.35, M.cristal, 7),
];
const PIEZA = {
  madera: (c, x, y, k, d, sal) => ARBOLES[d](c, x, y, 29 + k * 16, sal),
  piedra: (c, x, y, k, d, sal) => ROCAS[d](c, x, y, 7.5 + k * 6, M.roca, sal),
  hierro: (c, x, y, k, d, sal) => { const r = 7 + k * 5.5; ROCAS[d](c, x, y, r, MENA, sal); pintas(c, x, y - r * (d === 2 ? 0.9 : 0.35), r, sal); },
  cristal: (c, x, y, k, d, sal) => { penasco(c, x, y + 4, 5.5, M.roca, sal); CRISTALES[d](c, x, y + 3, 7 + k * 5, 15 + k * 19); },
};
/** Un grupo: dos o tres piezas, cada una de un diseño distinto, de atrás hacia adelante. `g`: cuál de los GRUPOS. */
function grupo(c, que, g) {
  const primero = Math.floor(suerte(g, 0, 4) * 4);
  const piezas = Array.from({ length: 2 + (g % 2) }, (_, i) => ({ x: (suerte(g, i, 1) - 0.5) * 30, y: suerte(g, i, 2) * 12, k: suerte(g, i, 3), d: (primero + i) % 4, sal: g * 5 + i })).sort((p, q) => p.y - q.y);
  if (que !== 'madera') apoyo(c, 0, 9, 24, 12, 0.55);
  if (que === 'cristal') brillo(c, 0, -6, 30, '80,225,225', 0.34);
  for (const { x, y, k, d, sal } of piezas) PIEZA[que](c, x, y + 4, k, d, sal);
}
const HALLADO = {
  ruina(c, cual) { RUINAS_2D[cual](c); }, altar: pintarAltar, cristalAltar: pintarCristal,
  apagada(c) {
    apoyo(c, 0, 6, 36, 20, 0.7); ovalo(c, 0, 5, 22, 14, radial(c, 0, 4, 22, '#2d2a2c', '#17151a', '#0c0b0e')); const p = (i) => { const a = (i / 11) * Math.PI * 2; penasco(c, Math.cos(a) * 25, 5 + Math.sin(a) * 17, 7, M.roca, i); };
    for (let i = 6; i < 11; i++) p(i); const quemado = ['#4a4548', '#2b272a', '#161317']; viga(c, [-15, 13], [13, -3], 7, quemado); viga(c, [15, 13], [-13, -3], 7, quemado); viga(c, [0, 17], [1, -6], 6, quemado); for (let i = 0; i < 6; i++) p(i); brillo(c, 0, 0, 24, '110,150,255', 0.250);
  },
};

/** Una obra: se levanta desde el piso, apagada, y toma su color al terminar. */
const creciendo = (k) => ({ sx: 0.88 + k * 0.12, sy: 0.25 + k * 0.75, alfa: 0.55 + k * 0.45, tinte: k > 0.85 ? 0xd8d8d8 : 0x9a9088 });

/** Con qué lados se une un muro. Se unen los de su clase, y cualquiera con una puerta: así la muralla no se corta donde hay un paso. */
export function unionDe(estado, c) {
  const seUne = (v) => v && (v.tipo === c.tipo || (CONSTRUCCIONES[v.tipo].familia === 'muro' && (CONSTRUCCIONES[v.tipo].paso || CONSTRUCCIONES[c.tipo].paso)));
  return LADOS.reduce((n, [dx, dy], i) => (seUne(construccionEn(estado, c.x + dx, c.y + dy)) ? n | (1 << i) : n), 0);
}

/** Datos que cambian el dibujo de una construcción; juntos son también su clave. */
/** El nivel que de verdad cambia el dibujo: las torres y las minas solo cambian en el 3, el 6, el 7 y el 9, y nada cambia después del 9. Sin esto se fabricaba (y se guardaba para siempre) un dibujo igual por cada nivel. */
export const nivelQueSeVe = (tipo, nivel) => (['torre', 'mina'].includes(CONSTRUCCIONES[tipo].familia) ? [9, 7, 6, 3].find((n) => nivel >= n) ?? 1 : Math.min(9, nivel));
const NUEVAS_POR_CUADRO = 1;
const BICHOS_POR_CUADRO = 2;

function rasgos(estado, c) {
  const { familia } = CONSTRUCCIONES[c.tipo];
  const { nivel, mejoras } = c.progreso;
  const d = { nivel: nivelQueSeVe(c.tipo, nivel), recurso: c.recurso ?? 'madera', union: 0, rango: 0, mut: estado.mutaciones?.[c.tipo] ?? 0 };
  if (familia === 'muro') d.union = unionDe(estado, c);
  if (c.como) d.como = c.como;
  if (familia === 'farol') { const r = Object.values(mejoras).reduce((t, n) => t + n, 0); d.rango = [10, 6, 2, 0].find((t) => r >= t); }
  return d;
}

export class Modelos {
  constructor(escena, capa = 3) {
    this.escena = escena;
    this.grupo = escena.add.layer().setDepth(capa);
    this.imagenes = [];
    this.lista = [];
    this.nuevas = 0; // dibujos fabricados en este cuadro
    this.bichos = 0; // y de esos, los de lo que camina
    this.poses = new Map(); // familia de dibujos (un monstruo, un guerrero) -> el último que se fabricó
    this.puesta = new Map(); // construcción -> el último dibujo que mostró
    this.macizos = new Map(); // casilla de yacimiento -> sus dos dibujos, ya sorteados
  }

  textura(clave, pintar, centrado) {
    const { textures } = this.escena;
    if (textures.exists(clave)) return clave;
    const { ancho, alto, x, y } = HOJA;
    const lienzo = Object.assign(document.createElement('canvas'), { width: ancho * NITIDEZ, height: alto * NITIDEZ });
    const c = lienzo.getContext('2d', { willReadFrequently: true }); // se pinta en la memoria común: pintado en la placa, subirlo la obligaba a terminar todo lo que tenía pendiente
    c.scale(NITIDEZ, NITIDEZ);
    c.translate(x, centrado ? alto / 2 : y);
    pintar(c);
    textures.addImage(clave, lienzo); // recién cuando está pintado, así sube una sola vez; y como imagen, porque a un lienzo el motor lo relee punto por punto
    return clave;
  }

  /** Los dibujos de bosques y rocas, que en cualquier mapa van a hacer falta: una función por cada uno (calentar.js). */
  porFabricar() {
    return ['madera', 'piedra', 'hierro', 'cristal'].flatMap((que) => Array.from({ length: GRUPOS }, (_, g) => () => this.yacimiento(que, g)));
  }

  yacimiento(que, g) {
    return this.textura(`y-${que}-${g}`, (c) => grupo(c, que, g));
  }

  /** `gesto`: { sx, sy, alfa, blanco, tinte, suma, vuelco } para lo que se aplasta, se enciende o se desvanece un momento. */
  poner(clave, x, y, capa, giro = null, tam = 1, lado = 1, gesto = null) {
    this.lista.push({ clave, x, y, capa, giro, tam, lado, gesto });
  }

  existe(clave) {
    return this.escena.textures.exists(clave);
  }

  /** Un pedazo de un dibujo, para lo que se rompe. `[a, b, ancho, alto]`: qué parte, en pixeles desde donde pisa. `(x, y)`: dónde pisaba entero; `dx`, `dy`, `giro`: cuánto se movió. */
  trozo(clave, [a, b, ancho, alto], x, y, { dx = 0, dy = 0, giro = 0, alfa = 1, tinte = null, tam = 1, lado = 1 }) {
    // La imagen gira sobre su pie, y el pedazo tiene que girar sobre su propio medio: se corre el pie lo que haga falta.
    const [cx, cy] = [(a + ancho / 2) * tam * lado, (b + alto / 2) * tam];
    const [c, s] = [Math.cos(giro), Math.sin(giro)];
    const corte = [(HOJA.x + a) * NITIDEZ, (HOJA.y + b) * NITIDEZ, ancho * NITIDEZ, alto * NITIDEZ];
    this.poner(clave, x + dx + cx - (cx * c - cy * s), y + dy + cy - (cx * s + cy * c), y, null, tam, lado, { alfa, tinte, vuelco: giro, corte });
  }

  empezar() {
    this.nuevas = 0;
    this.bichos = 0;
    this.lista = [];
  }

  // Se reparten las imágenes ya ordenadas de atrás hacia adelante. Así no se toca la profundidad de cada
  // una, que obligaría a reordenar todo lo que hay en pantalla en cada cuadro.
  terminar() {
    this.lista.sort((a, b) => a.capa - b.capa);
    this.lista.forEach(({ clave, x, y, giro, tam, lado, gesto }, k) => {
      let imagen = this.imagenes[k];
      if (!imagen) this.grupo.add(imagen = this.imagenes[k] = this.escena.make.image({ key: clave, add: false }));
      if (imagen.texture.key !== clave) imagen.setTexture(clave);
      imagen.setOrigin(HOJA.x / HOJA.ancho, giro === null ? HOJA.y / HOJA.alto : 0.5).setPosition(x, y).setRotation(giro ?? gesto?.vuelco ?? 0).setScale((lado * tam * (gesto?.sx ?? 1)) / NITIDEZ, (tam * (gesto?.sy ?? 1)) / NITIDEZ).setVisible(true);
      if (gesto?.corte || imagen.cortada) {
        imagen.cortada = Boolean(gesto?.corte);
        if (imagen.cortada) imagen.setCrop(...gesto.corte); else imagen.setCrop();
      }
      if (gesto || imagen.conGesto) {
        imagen.conGesto = Boolean(gesto);
        imagen.setAlpha(gesto?.alfa ?? 1).setTint(gesto?.blanco ? 0xffffff : gesto?.suma || (gesto?.tinte ?? 0xffffff)).setTintMode(gesto?.blanco ? Phaser.TintModes.FILL : gesto?.suma ? Phaser.TintModes.ADD : Phaser.TintModes.MULTIPLY);
      }
    });
    for (let k = this.lista.length; k < this.imagenes.length; k++) this.imagenes[k].setVisible(false);
  }

  /** Algo que camina. `lado`: 1 mira a la derecha, -1 a la izquierda. */
  criatura(clave, pintar, x, y, lado, tam = 1, gesto = null) {
    // La primera vez que llegaba una horda de tipos nuevos se pintaban decenas de dibujos en el mismo cuadro, y se sentía el tirón. Mientras se fabrica el suyo, muestra otra pose de las que ya están.
    if (!this.escena.textures.exists(clave)) {
      const especie = clave.slice(0, clave.lastIndexOf('-'));
      if (this.bichos >= BICHOS_POR_CUADRO && this.poses.has(especie)) clave = this.poses.get(especie);
      else { this.bichos++; this.poses.set(especie, clave); }
    }
    this.poner(this.textura(clave, pintar), x, y, y, null, tam, lado, gesto);
  }

  /** `tiro`: segundos desde su último disparo; la pieza que apunta recula y el cuerpo se sacude. `[cx, cy]`: cuánto va corrida de su casilla (la mina, metida a medias en su yacimiento). */
  construccion(estado, c, angulo, tiro = 9, [cx, cy] = [0, 0]) {
    const receta = RECETAS[c.tipo];
    const d = rasgos(estado, c);
    let clave = `m-${c.tipo}-${d.nivel}-${CONSTRUCCIONES[c.tipo].familia === 'mina' ? d.recurso : ''}-${d.union}-${d.rango}-${d.mut}${d.como ? `-${d.como}` : ''}`;
    // Cuando sube un tipo entero (los muros aprenden juntos) hacían falta hasta 16 dibujos en el mismo cuadro: se fabrican de a pocos, y mientras tanto se ve el de antes.
    if (!this.escena.textures.exists(clave)) {
      const antes = this.puesta.get(c.id);
      if (antes && this.nuevas >= NUEVAS_POR_CUADRO && this.escena.textures.exists(antes)) clave = antes; else this.nuevas++;
    }
    this.puesta.set(c.id, clave);
    const giro = receta.giro?.(d);
    const capa = c.y; // lo de más abajo tapa a lo de atrás
    const culatazo = Math.max(0, 1 - tiro / 0.2);
    const conLosa = Boolean(CONSTRUCCIONES[c.tipo].costo) && CONSTRUCCIONES[c.tipo].familia !== 'muro';
    this.poner(this.textura(clave, (x) => { if (conLosa) losa(x); receta.cuerpo(x, d); }), medio(c.x) + cx, medio(c.y) + cy, capa, null, 1, 1, c.obra ? creciendo(avanceObra(estado, c)) : culatazo ? { sx: 1 + culatazo * 0.05, sy: 1 - culatazo * 0.06 } : null);
    if (giro && avanceObra(estado, c) > 0.65) this.poner(this.textura(`${clave}-g`, (x) => giro.pintar(x), true), medio(c.x) + cx + (giro.x ?? 0) - Math.cos(angulo) * culatazo * 5, medio(c.y) + cy - giro.alto - Math.sin(angulo) * culatazo * 5, capa + 0.1, angulo);
  }

  /** Yacimientos, ruinas y demás. `que`: una clave de HALLADO. `sube`: pixeles que flota. */
  hallado(que, x, y, { vaiven = 0, sube = 0 } = {}) {
    const sal = que === 'ruina' ? (x + y * 2) % 3 : Math.floor(fijo(x, y, 31) * 3); // la ruina tiene la misma forma en primera persona
    this.poner(this.textura(`h-${que}-${sal}`, (c) => HALLADO[que](c, sal)), medio(x), medio(y) - sube, y + (sube ? 0.01 : 0), null, 1, 1, vaiven ? { vuelco: vaiven } : null);
  }

  /**
   * Una casilla de un yacimiento: dos grupos, cada uno corrido a cualquier lado de la casilla, de un tamaño entre cinco y mirando para un lado u otro.
   * `centro`: si cae en el corazón del macizo, donde van los más grandes. `achica`: para el claro donde va la mina. `trabajado`: ya tiene mina, y toma el tono de lo que da.
   */
  macizo(que, x, y, centro, vaiven = 0, achica = 1, trabajado = false) {
    // Qué dibujo le toca a cada casilla, dónde y de qué tamaño no cambia nunca: se sortea una vez y se guarda. Antes se rehacía en cada cuadro, por cada casilla a la vista.
    const k = `${que} ${x} ${y} ${centro ? 1 : 0}`;
    let piezas = this.macizos.get(k);
    if (!piezas) {
      this.macizos.set(k, piezas = [0, 1].map((s) => {
        const g = Math.floor(fijo(x * 2 + s, y, 31) * GRUPOS);
        const dy = (s ? 0.25 : -0.25) * T + (fijo(x, y + s * 17, 42) - 0.5) * 14;
        return { clave: this.yacimiento(que, g), x: medio(x) + (fijo(x + s * 17, y, 41) - 0.5) * 30, y: medio(y) + dy, capa: y + dy / T, tam: TAMANIOS[Math.min(4, Math.floor(fijo(x, y * 2 + s, 43) * 3) + (centro ? 2 : 0))], lado: fijo(x + s, y, 44) < 0.5 ? -1 : 1, mece: s ? 1 : -0.7 };
      }));
    }
    for (const p of piezas) this.poner(p.clave, p.x, p.y, p.capa, null, p.tam * achica, p.lado, vaiven || trabajado ? { vuelco: vaiven * p.mece, suma: trabajado ? TRABAJADO[que] : 0 } : null);
  }

  /** Retrato quieto para botones y paneles. */
  retrato(c, tipo, { nivel, recurso, mut = 0 }) {
    if (GENERICAS[tipo] && !recurso) return GENERICAS[tipo](c); // en la tienda y los botones todavía no se sabe qué va a sacar
    const receta = RECETAS[tipo];
    const d = { nivel, recurso: recurso ?? 'madera', union: 0, rango: 0, mut };
    receta.cuerpo(c, d);
    receta.quieto?.(c, d);
    if (receta.fuegos) fuego(c, 0, receta.fuegos(forma(nivel)) + 1, 27);
    const giro = receta.giro?.(d);
    if (!giro) return;
    c.save();
    c.translate(giro.x ?? 0, -giro.alto);
    c.rotate(-0.6);
    giro.pintar(c);
    c.restore();
  }
}
