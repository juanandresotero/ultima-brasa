// Las escenas de las tarjetas de "Cómo se juega": cada tema se cuenta con los mismos muñecos del juego, moviéndose,
// con su luz y su oscuridad. Mismo trato que tutorial-escenas.js: pintar(c, t, s), con (0, 0) en el centro.
// Las dibujadas no muestran al héroe, a su equipo ni a las torres ya crecidos: eso se descubre jugando.
import { nombreTecla, teclaDe } from './controles.js';
import { GUERRERO, pintarZorro } from './criaturas.js';
import { luz } from './escena-piezas.js';
import { PINTURA_ASCUA, PINTURA_EQUIPO, PINTURA_KI, PINTURA_PODERES, PINTURA_PORTAL } from './escenas-heroe.js';
import { C, orbe, pol } from './plano.js';
import { pintarEscena } from './tutorial.js';
import { arbol, chispear, construccion, criatura, cristal, cuadro, ESCENAS as TUTORIAL, heroe, ojos, oscuridad, poner, roca, salto, suelo, texto, tiro, tramo } from './tutorial-escenas.js';

const { sin, cos, PI } = Math;
const TAU = PI * 2;
const entre = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const [MADERA, PIEDRA, CRISTAL, FUEGO, VERDE, VIOLETA] = ['201,141,82', '170,180,184', '111,227,225', '255,200,120', '150,230,160', '197,139,255'];

/** La vida o el ki de alguien, arriba suyo. */
function barrita(c, x, y, k, color, ancho = 36) {
  c.fillStyle = '#04060bcc'; c.fillRect(x - ancho / 2 - 1.5, y - 1.5, ancho + 3, 7);
  c.fillStyle = color; c.fillRect(x - ancho / 2, y, ancho * entre(k), 4);
}
/** Un aro que se abre: ahí acaba de pasar algo. `k`: de 0 a 1. */
function aro(c, x, y, k, r, rgb = FUEGO) {
  if (k <= 0 || k >= 1) return;
  c.strokeStyle = `rgba(${rgb},${1 - k})`; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, r * (0.2 + 0.8 * k), 0, TAU); c.stroke();
}
/** Por dónde va algo que salta de `a` a `b`. */
const salta = (a, b, k, alto = 30) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sin(k * PI) * alto];
function bolita(c, x, y, rgb, r = 5) {
  luz(c, x, y, r * 3, rgb, 0.6);
  orbe(c, [`rgb(${rgb})`, `rgb(${rgb})`, '#3a3a3a', '#111'], x, y, r, 1.2);
}
/** Una espada suelta, de pie, del metal que sea. */
const espada = (c, T, x, y, tam = 1) => poner(c, x, y, (k) => { pol(k, T, [[-4.5, -7], [-4.5, -30], [0, -40], [4.5, -30], [4.5, -7]]); pol(k, C.bronce, [[-11, -7], [11, -7], [11, -2.5], [-11, -2.5]]); pol(k, C.marron, [[-2.5, -2.5], [2.5, -2.5], [2.5, 8], [-2.5, 8]]); orbe(k, C.bronce, 0, 10, 3.4, 1.4); }, { tam });
/** Una flecha verde: esto te conviene. */
const conviene = (c, x, y) => pol(c, C.verde, [[x - 8, y], [x, y - 11], [x + 8, y], [x + 3.5, y], [x + 3.5, y + 9], [x - 3.5, y + 9], [x - 3.5, y]]);
/** Una tecla. */
function tecla(c, letra, x, y, prendida) {
  c.fillStyle = prendida ? '#ff9d3c' : '#1c2530'; c.strokeStyle = prendida ? '#ffe9bd' : '#ffffff40'; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(x - 13, y - 13, 26, 26, 4); c.fill(); c.stroke();
  texto(c, letra, x, y + 6, { tam: 17, color: prendida ? '#22150a' : '#ffe9bd' });
}
/** Humo que sube de algo roto. */
function humear(c, x, y, t) {
  for (let n = 0; n < 3; n++) { const v = (t * 0.55 + n / 3) % 1; luz(c, x + sin(n * 4 + v * 3) * 8, y - v * 54, 12 + v * 16, '150,150,165', 0.42 * (1 - v)); }
}
/** Un ala de plumas. `abre`: de 0 (plegada) a 1. */
function ala(k, lado, abre) {
  k.save(); k.scale(lado, 1); k.rotate(0.5 - abre * 0.9);
  pol(k, C.crema, [[2, -3], [26, -15], [35, -5], [27, -2], [31, 6], [21, 5], [23, 12], [11, 8], [2, 4]]);
  k.restore();
}
/** Por dónde va algo que recorre un camino de varios tramos. `k`: de 0 a 1. */
function porCamino(puntos, k) {
  const largos = puntos.slice(1).map(([x, y], i) => Math.hypot(x - puntos[i][0], y - puntos[i][1]));
  let falta = entre(k) * largos.reduce((a, b) => a + b, 0);
  for (let i = 0; i < largos.length; i++) {
    if (falta <= largos[i] || i === largos.length - 1) { const v = falta / largos[i]; return [puntos[i][0] + (puntos[i + 1][0] - puntos[i][0]) * v, puntos[i][1] + (puntos[i + 1][1] - puntos[i][1]) * v]; }
    falta -= largos[i];
  }
  return puntos.at(-1);
}

// Cada una dura `dura` segundos y vuelve a empezar. Lo que importa va a menos de 130 puntos del medio hacia los costados y a menos de 95 hacia arriba y abajo:
// lo demás puede quedar afuera, según el tamaño de la tarjeta.
const PROPIAS = {
  // --- El héroe ---
  /** El ki es su luz: en lo oscuro se le va, y junto a tu luz vuelve. */
  ki: { dura: 12, pintar(c, t, s) {
    suelo(c, s);
    arbol(c, 190, -46, 1.1); roca(c, 120, 70);
    construccion(c, s, 'farol', -128, 36, { tam: 1.5 });
    const ida = t < 6;
    const x = -84 + 222 * (ida ? tramo(t, 0.4, 5.4) : 1 - tramo(t, 6.4, 11.4));
    const lejos = entre(x / 125); // cuánto se metió en lo oscuro
    const ki = 1 - 0.86 * lejos;
    heroe(c, x, 36, t * (1 - 0.45 * lejos), { tam: 1.8, lado: ida ? 1 : -1 });
    oscuridad(c, s, [[-128, 24, 165], [x, 22, 34 + 30 * ki]]);
    luz(c, x, 8, 30 + 50 * ki, '90,200,255', 0.07 + 0.2 * ki);
    barrita(c, x, -34, ki, '#5ac8ff', 46);
    for (let i = 0; i < 4; i++) ojos(c, 152 + (i % 2) * 22, -74 + i * 46, t + i, { abre: lejos, color: i % 2 ? '255,84,58' : undefined });
  } },
  /** Lo que él lastima deja caer piezas; la flecha verde marca la que le conviene. */
  equipo: { dura: 11, pintar(c, t, s) {
    suelo(c, s);
    arbol(c, -196, -34, 1.1); roca(c, 176, 66);
    const cae = 3.4; // cuándo cae el bicho
    const pega = t < cae ? entre(1 - (t % 0.85) / 0.3) : 0;
    const va = tramo(t, 5, 6.4);
    heroe(c, -62 + va * 74, 38, t, { tam: 1.9, pose: pega > 0.35 ? 'golpe' : 'paso', camina: va > 0 && va < 1 });
    if (t < cae) {
      criatura(c, 'blindado', 36 + pega * 5, 38, t, { lado: -1, tam: 1.7 });
      barrita(c, 36, -24, 1 - t / cae, '#7ccb6b');
      if (pega > 0.5) luz(c, 2, 14, 28, '255,240,200', 0.8);
    } else {
      const humo = (t - cae) / 0.7;
      if (humo < 1) luz(c, 36, 16, 30 + humo * 44, '200,200,215', 0.5 * (1 - humo));
      const toma = tramo(t, 6.4, 7.1);
      if (toma < 1) {
        const rebota = Math.abs(sin(entre((t - cae) / 0.9) * TAU)) * 16 * (1 - entre((t - cae) / 0.9));
        const [x, y] = salta([38, 38], [14, 12], toma, 24);
        luz(c, x, y - 16, 36, '143,180,255', 0.5 + 0.2 * sin(t * 5));
        espada(c, C.acero, x, y - rebota + sin(t * 3) * 2, 1.5 * (1 - toma * 0.6));
        chispear(c, x, y - 18, t, 46);
      }
    }
    oscuridad(c, s, [[-10, 18, 155]]);
    aro(c, 12, 12, (t - 7) / 0.8, 64, VERDE);
    if (t > 7.1) conviene(c, 12, -48 + sin(t * 4) * 3);
    ojos(c, 160, -60, t); ojos(c, -166, 70, t + 3, { color: '255,84,58' });
  } },
  /** Con cada hoguera se le ofrecen cinco poderes, y elige uno. */
  poderes: { dura: 12, pintar(c, t, s) {
    suelo(c, s);
    const prende = tramo(t, 0.8, 1.8);
    construccion(c, s, 'hoguera', 24, 54, { tam: 1.5, fuerza: prende });
    heroe(c, -86, 58, t, { tam: 1.8, camina: false });
    oscuridad(c, s, [[24, 30, 70 + 140 * prende]]);
    const elige = tramo(t, 6.4, 7.2); const llega = tramo(t, 7.6, 8.6);
    [[C.rojo, '255,110,90'], [C.celeste, '150,225,250'], [C.verde, '120,230,150'], [C.violeta, '190,140,255'], [C.oro, '255,205,90']].forEach(([T, rgb], i) => {
      const sale = tramo(t, 2.2 + i * 0.35, 3 + i * 0.35);
      if (!sale) return;
      const angulo = PI * (1.18 + i * 0.16); // en abanico, arriba del fuego
      const sitio = [24 + cos(angulo) * 118, 44 + sin(angulo) * 100];
      const suyo = i === 1;
      let [x, y] = salta([24, 30], sitio, sale, 10);
      if (suyo && llega) [x, y] = salta(sitio, [-86, 30], llega, 30);
      const alfa = suyo ? 1 - tramo(t, 8.5, 8.8) : 1 - elige;
      if (alfa <= 0) return;
      c.globalAlpha = alfa;
      luz(c, x, y + sin(t * 2 + i) * 3, 26 + (suyo ? elige * 18 : 0), rgb, 0.6);
      orbe(c, T, x, y + sin(t * 2 + i) * 3, 9 + (suyo ? elige * 4 : 0));
      c.globalAlpha = 1;
    });
    aro(c, -86, 30, (t - 8.5) / 0.9, 74, '150,225,250');
    if (t > 8.6) luz(c, -86, 28, 64, '150,225,250', 0.5 * (1 - tramo(t, 8.6, 11.4)));
  } },
  /** Ascua lo sigue sola. Y con las alas, vuela. */
  ascua: { dura: 13, pintar(c, t, s) {
    suelo(c, s);
    arbol(c, -206, -54); arbol(c, 128, -66, 1.1); roca(c, 196, 72);
    const x = -150 + t / 13 * 300;
    const caen = tramo(t, 3.4, 5);
    const vuela = tramo(t, 5.6, 7.2) * (1 - tramo(t, 11.4, 12.6));
    const alto = vuela * 44;
    poner(c, x - 54, 50, (k) => pintarZorro(k, cuadro(t), 'paso'), { tam: 1.5 });
    if (alto > 2) { c.fillStyle = `rgba(0,0,0,${0.3 - vuela * 0.12})`; c.beginPath(); c.ellipse(x, 62, 22 - vuela * 6, 7 - vuela * 2, 0, 0, TAU); c.fill(); }
    const alasEn = 24 - alto - (1 - caen) * 170;
    if (caen) for (const lado of [-1, 1]) poner(c, x - 2, alasEn, (k) => ala(k, lado, vuela ? 0.5 + 0.5 * sin(t * 10) : 0.25), { tam: 1.55 });
    heroe(c, x, 44 - alto, t, { tam: 1.8, pose: alto > 2 ? 'vuelo' : 'paso' });
    oscuridad(c, s, [[x - 16, 22, 125], [x, alasEn, 70 * caen * (1 - vuela)]]);
    if (caen && !vuela) { luz(c, x, alasEn, 54, '255,236,190', 0.5); chispear(c, x, alasEn + 10, t, 50); }
    aro(c, x, 20, (t - 5.4) / 0.8, 70, '255,236,190');
  } },
  /** Con todo encendido se abre el portal, y lo cruza. */
  portal: { dura: 12, pintar(c, t, s) {
    suelo(c, s);
    const FOGATAS = [[-112, -42], [-128, 62], [128, 64], [122, -46]];
    FOGATAS.forEach(([x, y], i) => { construccion(c, s, 'hoguera', x, y, { tam: 1 }); });
    const abre = tramo(t, 1, 2.4); const entra = tramo(t, 6.6, 7.6);
    poner(c, 44, 8, (k) => {
      luz(k, 0, 0, 96, '255,214,140', 0.5);
      for (const [rx, ry, ancho, color, raya, vel] of [[30, 44, 4, '#ffb658', [14, 9], 26], [22, 34, 2.4, '#ffe9bd', [8, 7], -34]]) {
        k.setLineDash(raya); k.lineDashOffset = t * vel; k.strokeStyle = color; k.lineWidth = ancho; k.beginPath(); k.ellipse(0, 0, rx, ry, 0, 0, TAU); k.stroke();
      }
      k.setLineDash([]);
      k.fillStyle = `rgba(255,246,216,${0.8 + 0.2 * sin(t * 4)})`; k.beginPath(); k.ellipse(0, 0, 13, 22, 0, 0, TAU); k.fill();
    }, { tam: abre * (1 + sin(entra * PI) * 0.3) });
    const x = -150 + tramo(t, 3, 7) * 178;
    if (entra < 1) heroe(c, x + entra * 16, 34 - entra * 22, t, { tam: 1.8 * (1 - entra * 0.7), alfa: 1 - entra, camina: t > 3 && t < 7 });
    oscuridad(c, s, [...FOGATAS.map(([fx, fy]) => [fx, fy - 8, 76]), [44, 8, 130 * abre], [x, 20, 54 * (1 - entra)]]);
    aro(c, 44, 8, (t - 1.2) / 1, 110); aro(c, 44, 8, (t - 7.4) / 1, 140, '255,236,190');
  } },

  // --- Tu base ---
  /** Las minas van pegadas a lo que hay en el suelo, y lo trabajan entero. */
  minas: { dura: 10, pintar(c, t, s) {
    suelo(c, s);
    [[-122, 34, 'madera', MADERA, arbol], [0, 44, 'piedra', PIEDRA, roca], [122, 34, 'cristal', CRISTAL, cristal]].forEach(([x, y, recurso, rgb, veta], i) => {
      const cuando = 0.6 + i * 1.3;
      veta(c, x - 24, y, 1.3); // el macizo queda: la mina va al lado, pegada
      if (t >= cuando) construccion(c, s, 'mina', x + 26, y + 4, { recurso, tam: 1.3 * salto(t, cuando) });
      if (t > cuando + 0.5) for (let n = 0; n < 3; n++) { const v = ((t - cuando) * 0.5 + n / 3) % 1; c.globalAlpha = sin(v * PI); bolita(c, x + sin(n * 3 + i) * 16, y - 34 - v * 62, rgb, 4.5); c.globalAlpha = 1; }
    });
    oscuridad(c, s, [[0, 10, 270]]);
    [0, 1, 2].forEach((i) => aro(c, -122 + i * 122, 20, (t - 0.6 - i * 1.3) / 0.7, 64));
  } },
  /** El Cuartel saca guerreros que traban a lo que entra, mientras las torres disparan. */
  guerreros: { dura: 11, pintar(c, t, s) {
    suelo(c, s);
    construccion(c, s, 'cuartel', -126, 34, { tam: 1.6 });
    construccion(c, s, 'flechas', -52, -42, { tam: 1.3 });
    const llega = tramo(t, 2.6, 4.6); const vida = 1 - tramo(t, 4.6, 9);
    const bicho = [236 - llega * 150, 36];
    [[26, -2], [34, 36], [20, 72]].forEach(([x, y], i) => {
      const sale = tramo(t, 0.6 + i * 0.5, 1.8 + i * 0.5);
      if (!sale) return;
      const [px, py] = salta([-96, 44], [x, y], sale, 0);
      poner(c, px, py, (k) => GUERRERO.pintar(k, sale < 1 ? cuadro(t + i) : 0, llega >= 1 && vida > 0 ? entre(sin(t * 7 + i * 2)) : 0), { tam: 1.6 });
    });
    if (vida > 0) { criatura(c, 'blindado', bicho[0], bicho[1], llega < 1 ? t : 0, { lado: -1, tam: 1.9 }); barrita(c, bicho[0], -28, vida, '#7ccb6b', 42); }
    oscuridad(c, s, [[-60, 10, 235]]);
    if (vida > 0 && llega >= 1) tiro(c, [-52, -72], [bicho[0], 18], t, 0.7, '255,230,160');
    aro(c, bicho[0], 20, (t - 9) / 0.8, 74);
    ojos(c, 166, -70, t); ojos(c, 170, 84, t + 2, { color: '255,84,58' });
  } },
  /** Los tuyos pasan por la puerta; los monstruos, no. */
  puertas: { dura: 11, pintar(c, t, s) {
    suelo(c, s);
    for (const y of [-76, -38, 38, 76]) construccion(c, s, 'muro', 24, y, { tam: 1.3 });
    construccion(c, s, 'puerta', 24, 0, { tam: 1.3 });
    const sale = t < 5.5;
    const x = -150 + 290 * (sale ? tramo(t, 0.5, 4.5) : 1 - tramo(t, 6, 10));
    heroe(c, x, 8, t, { tam: 1.7, lado: sale ? 1 : -1 });
    const choca = Math.abs(sin(t * 2.6));
    criatura(c, 'comun', 78 - choca * 14, 58, t, { lado: -1, tam: 1.5 });
    oscuridad(c, s, [[-90, 0, 200], [x, 0, 64], [70, 50, 50]]);
    if (choca > 0.9) luz(c, 46, 46, 22, '255,240,200', 0.7);
    aro(c, 24, -6, (t - 2.3) / 0.7, 44, VERDE); aro(c, 24, -6, (t - 7.6) / 0.7, 44, VERDE);
  } },
  /** Si les queda un camino, por largo que sea, lo recorren sin romper nada. */
  laberinto: { dura: 12, pintar(c, t, s) {
    suelo(c, s);
    const CAMINO = [[230, -80], [56, -82], [0, 0], [-52, 86], [-104, 26]];
    c.setLineDash([7, 8]); c.lineDashOffset = -t * 16; c.strokeStyle = 'rgba(255,170,90,.55)'; c.lineWidth = 3; c.beginPath();
    CAMINO.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]);
    construccion(c, s, 'nucleo', -134, 16, { tam: 1.3 });
    for (const y of [-64, -30, 4, 38]) construccion(c, s, 'muro', -52, y, { tam: 1.2 });
    for (const y of [-30, 4, 38, 72]) construccion(c, s, 'muro', 56, y, { tam: 1.2 });
    construccion(c, s, 'flechas', 0, -58, { tam: 1.15 }); construccion(c, s, 'canon', 2, 70, { tam: 1.15 });
    const vivos = [0, 3.4].map((sale, i) => ({ k: ((t - sale + 12) % 12) / 9, que: i ? 'rapido' : 'comun' })).filter((b) => b.k < 1).map((b) => ({ ...b, en: porCamino(CAMINO, b.k) }));
    vivos.forEach(({ que, en: [x, y], k }, i) => { criatura(c, que, x, y, t + i, { lado: -1, tam: 1.4 }); barrita(c, x, y - 44, 1 - k, '#7ccb6b', 30); });
    oscuridad(c, s, [[-90, 0, 250], [80, 0, 130]]);
    vivos.forEach(({ en: [x, y] }, i) => { if (x < 200) { tiro(c, [0, -84], [x, y - 10], t + i, 0.8, '255,230,160'); tiro(c, [2, 46], [x, y - 10], t + i, 1.5, '255,150,70'); } });
  } },
  /** Con la R se arregla lo dañado; con la X se vende. */
  reparar: { dura: 11, pintar(c, t, s) {
    suelo(c, s);
    const arregla = tramo(t, 2.4, 3.2); const vende = tramo(t, 6.4, 6.9);
    poner(c, -92, 34, (k) => { k.rotate((1 - arregla) * 0.13); s.fotos.poner(k, 'canon'); }, { tam: 1.7 });
    if (arregla < 1) humear(c, -86, -4, t);
    if (vende < 1) construccion(c, s, 'flechas', 92, 34, { tam: 1.7 * (1 - vende) });
    oscuridad(c, s, [[0, 10, 270]]);
    barrita(c, -92, -50, 0.25 + 0.75 * arregla, arregla < 1 ? '#e2574a' : '#7ccb6b', 48);
    aro(c, -92, 16, (t - 2.5) / 0.8, 74, VERDE);
    tecla(c, nombreTecla(teclaDe('reparar')), -92, 74, t > 2.1 && t < 3.4); tecla(c, nombreTecla(teclaDe('vender')), 92, 74, t > 6.1 && t < 7.4);
    if (t > 6.4) for (let n = 0; n < 6; n++) { const k = entre((t - 6.4 - n * 0.09) / 1.1); if (k > 0 && k < 1) bolita(c, ...salta([92, 20], [92 + (n - 2.5) * 22, -84], k, 26), n % 2 ? PIEDRA : MADERA, 4.5); }
    aro(c, 92, 16, (t - 6.5) / 0.8, 74);
  } },
  /** Caen del cielo y traen regalos. */
  meteoro: { dura: 10, pintar(c, t, s) {
    suelo(c, s);
    construccion(c, s, 'farol', -128, 40, { tam: 1.4 });
    arbol(c, 150, -44, 1.1);
    const cae = tramo(t, 1, 2); const abre = tramo(t, 5.4, 5.8);
    const [mx, my] = [36, 36];
    if (cae >= 1) {
      c.fillStyle = '#0b0908'; c.beginPath(); c.ellipse(mx, my + 6, 46, 16, 0, 0, TAU); c.fill();
      if (abre < 1) poner(c, mx, my, (k) => { pol(k, C.violeta, [[-18, 8], [-14, -12], [0, -22], [15, -13], [19, 8]]); k.strokeStyle = `rgba(255,122,44,${0.6 + 0.4 * sin(t * 5)})`; k.lineWidth = 2.4; k.beginPath(); k.moveTo(-7, -6); k.lineTo(1, 0); k.lineTo(9, -5); k.moveTo(1, 0); k.lineTo(-1, 7); k.stroke(); }, { tam: 1.5 });
      humear(c, mx - 6, my - 26, t);
    }
    oscuridad(c, s, [[-128, 30, 150], [mx, my, 120 * cae]]);
    if (t > 1 && cae < 1) { const [x, y] = [mx + (1 - cae) * 210, my - (1 - cae) * 250]; for (let n = 0; n < 9; n++) luz(c, x + n * 10, y - n * 12, 20 - n * 1.6, VIOLETA, 0.6 - n * 0.06); bolita(c, x, y, VIOLETA, 8); }
    if (cae >= 1) { luz(c, mx, my, 150, '255,220,170', 0.9 * (1 - tramo(t, 2, 2.6))); aro(c, mx, my, (t - 2) / 0.9, 130); }
    if (cae >= 1 && abre < 1) { const late = (t * 0.7) % 1; c.strokeStyle = `rgba(${VIOLETA},${1 - late})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(mx, my + 4, 30 + late * 26, 11 + late * 9, 0, 0, TAU); c.stroke(); }
    aro(c, mx, my, (t - 5.3) / 0.6, 60, '255,255,255');
    if (abre) [[MADERA, -70, -50], [CRISTAL, 0, -78], [VIOLETA, 70, -50], [FUEGO, -36, -70], [PIEDRA, 40, -66]].forEach(([rgb, dx, dy], n) => { const k = entre((t - 5.6 - n * 0.1) / 1.6); if (k > 0 && k < 1) { c.globalAlpha = 1 - k ** 3; bolita(c, ...salta([mx, my - 10], [mx + dx, my + dy], k, 22), rgb, 5.5); c.globalAlpha = 1; } });
  } },

  // --- Crecer ---
  /** El Núcleo junta fuerza; al avivarlo elegís un regalo, y la oscuridad lo siente. */
  avivar: { dura: 12, pintar(c, t, s) {
    suelo(c, s);
    construccion(c, s, 'nucleo', 0, 34, { tam: 1.9 });
    const carga = tramo(t, 0.5, 4.4); const aviva = tramo(t, 4.5, 5.1); const horda = tramo(t, 8, 11.6);
    if (horda) for (let i = 0; i < 6; i++) { const lado = i % 2 ? 1 : -1; criatura(c, ['comun', 'rapido', 'comun'][i % 3], lado * (300 - horda * 190 - (i >> 1) * 30), -44 + (i >> 1) * 48, t + i, { lado: -lado, tam: 1.4 }); }
    oscuridad(c, s, [[0, 10, 150 + 30 * aviva]]);
    c.lineWidth = 6; c.strokeStyle = '#04060bcc'; c.beginPath(); c.arc(0, 6, 52, 0, TAU); c.stroke();
    c.lineWidth = 4; c.strokeStyle = '#ffb04a'; c.beginPath(); c.arc(0, 6, 52, -PI / 2, -PI / 2 + TAU * carga * (1 - aviva)); c.stroke();
    aro(c, 0, 6, (t - 4.5) / 1, 170);
    if (aviva && !horda) chispear(c, 0, -6, t, 90);
    const elige = tramo(t, 6.4, 7);
    [C.celeste, C.verde, C.oro].forEach((T, i) => {
      const sale = tramo(t, 5 + i * 0.2, 5.5 + i * 0.2);
      const alfa = sale * (i === 2 ? 1 - tramo(t, 7.4, 7.8) : 1 - elige);
      if (alfa <= 0) return;
      const [x, y] = [(i - 1) * 74, -62 - sale * 8 - (i === 2 ? elige * 8 : 0)];
      c.globalAlpha = alfa; luz(c, x, y, 34, FUEGO, 0.5); pol(c, T, [[x - 15, y + 18], [x - 15, y - 18], [x + 15, y - 18], [x + 15, y + 18]]); c.globalAlpha = 1;
    });
    if (horda) for (let i = 0; i < 8; i++) ojos(c, (i % 2 ? 1 : -1) * (172 - horda * 14 + (i >> 1) * 4), -84 + (i >> 1) * 52, t + i, { abre: horda, color: i % 3 ? '255,84,58' : undefined });
  } },
  /** Con los materiales que sobran, la Forja hace la pieza que elijas. */
  forja: { dura: 11, pintar(c, t, s) {
    suelo(c, s);
    construccion(c, s, 'hoguera', -112, 58, { tam: 1.15 });
    poner(c, 10, 52, (k) => pol(k, C.carbon, [[-24, 14], [-17, -2], [-32, -9], [-32, -18], [30, -18], [22, -8], [13, -2], [20, 14]]), { tam: 1.7 });
    const [YUNQUE, lista] = [[8, 18], tramo(t, 6.6, 7.6)];
    for (let i = 0; i < 6; i++) { const k = entre((t - 0.8 - i * 0.4) / 1.1); if (k > 0 && k < 1) bolita(c, ...salta([-210 + i * 22, -86], YUNQUE, k, 26), [MADERA, PIEDRA, CRISTAL][i % 3], 5); }
    const martilla = t > 3.2 && t < 6.4 ? entre(sin((t - 3.2) * 5.9)) ** 3 : 0;
    luz(c, YUNQUE[0], YUNQUE[1], 30 + tramo(t, 1.6, 6.4) * 34, FUEGO, 0.3 + tramo(t, 1.6, 6.4) * 0.5);
    if (t > 3 && t < 6.6) poner(c, 74, -6, (k) => { k.rotate(-1.15 + martilla * 1.15); pol(k, C.marron, [[-3, 0], [3, 0], [3, -44], [-3, -44]]); pol(k, C.acero, [[-16, -40], [14, -40], [14, -56], [-16, -56]]); }, { tam: 1.3 });
    if (martilla > 0.85) for (let n = 0; n < 7; n++) { const a = PI + n * PI / 6; luz(c, YUNQUE[0] + cos(a) * 30, YUNQUE[1] + sin(a) * 22 + 6, 8, '255,220,150', 0.9); }
    if (lista) { luz(c, YUNQUE[0], YUNQUE[1] - 30 - lista * 34, 60, '255,205,90', 0.7); espada(c, C.oro, YUNQUE[0], YUNQUE[1] + 6 - lista * 34 + sin(t * 3) * 2, 1.9); chispear(c, YUNQUE[0], YUNQUE[1] - 40, t, 60); }
    oscuridad(c, s, [[-50, 16, 215]]);
    aro(c, YUNQUE[0], YUNQUE[1] - 20, (t - 6.6) / 0.9, 96, '255,205,90');
  } },
  /** Dos piezas iguales hacen una más fuerte. */
  fusion: { dura: 10, pintar(c, t, s) {
    c.fillStyle = '#070b12'; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
    luz(c, 0, 10, 240, '255,140,50', 0.22);
    [0, 1].forEach((vuelta) => {
      const u = t - vuelta * 5;
      if (u < 0 || u >= 5) return;
      const junta = tramo(u, 1, 2.4); const hecha = tramo(u, 2.4, 2.7);
      const T = vuelta ? C.celeste : C.acero;
      if (hecha < 1) for (const lado of [-1, 1]) { luz(c, lado * 110 * (1 - junta), 20, 44, '143,180,255', 0.4); espada(c, T, lado * 110 * (1 - junta), 56, 2.2); }
      else { luz(c, 0, 14, 70 + sin(t * 4) * 6, vuelta ? '255,205,90' : '150,225,250', 0.6); espada(c, vuelta ? C.oro : C.celeste, 0, 60, 2.6); texto(c, vuelta ? '+2' : '+1', 52, 0, { tam: 34, titulo: true, color: '#ffd592' }); chispear(c, 0, 10, t, 70); }
      luz(c, 0, 20, 150, '255,255,255', 0.9 * sin(entre((u - 2.2) / 0.7) * PI));
      aro(c, 0, 20, (u - 2.4) / 0.8, 120, '255,236,190');
    });
  } },
  /** Cada torre tiene su pareja: juntas hacen algo más. */
  parejas: { dura: 10, pintar(c, t, s) {
    suelo(c, s);
    construccion(c, s, 'flechas', -110, 44, { tam: 1.6 }); construccion(c, s, 'hielo', 10, 44, { tam: 1.6 });
    const une = tramo(t, 1.2, 2.4);
    const k = ((t + 4) % 5) / 4.4; const bicho = [260 - entre(k) * 150, 40];
    if (k < 1) { criatura(c, 'comun', bicho[0], bicho[1], t, { lado: -1, tam: 1.5 }); barrita(c, bicho[0], -8, 1 - k * (0.5 + une * 0.5), '#7ccb6b', 32); }
    oscuridad(c, s, [[-40, 14, 235]]);
    if (une) {
      c.setLineDash([8, 7]); c.lineDashOffset = -t * 24; c.strokeStyle = `rgba(111,227,225,${une})`; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(-110, -6); c.quadraticCurveTo(-50, -70 - sin(t * 3) * 6, 10, -6); c.stroke(); c.setLineDash([]);
      luz(c, -50, -40, 34, CRISTAL, 0.6 * une); orbe(c, C.turquesa, -50, -40 - sin(t * 3) * 3, 7);
    }
    aro(c, -50, -30, (t - 1.2) / 1, 110, CRISTAL);
    if (k < 1 && bicho[0] < 210) { tiro(c, [-110, -10], [bicho[0], 24], t, 0.7, une ? '160,240,255' : '255,230,160'); tiro(c, [10, -10], [bicho[0], 24], t + 0.3, 0.9, '140,220,255'); }
  } },
  /** Cada torre muta una sola vez, y queda para siempre. */
  mutaciones: { dura: 10, pintar(c, t, s) {
    suelo(c, s);
    const muta = tramo(t, 3.4, 3.8);
    poner(c, 0, 44, (k) => s.fotos.poner(k, 'flechas', { mut: muta >= 1 ? 1 : 0 }), { tam: 2 * (1 + sin(muta * PI) * 0.18) });
    oscuridad(c, s, [[0, 14, 170 + 30 * muta]]);
    for (let n = 0; n < 4; n++) { const k = entre((t - 1 - n * 0.5) / 1.2); if (k > 0 && k < 1) bolita(c, ...salta([-200 + n * 130, -90], [0, 4], k, 20), VIOLETA, 6); }
    luz(c, 0, 10, 120, VIOLETA, 0.85 * sin(entre((t - 3.1) / 1.2) * PI));
    aro(c, 0, 10, (t - 3.5) / 0.9, 130, VIOLETA);
    if (muta >= 1) { chispear(c, 0, -10, t, 80); for (let n = 0; n < 5; n++) { const a = t * 0.9 + n * TAU / 5; luz(c, cos(a) * 70, 14 + sin(a) * 26, 9, VIOLETA, 0.8); } }
  } },
};
// Las que ya contaba el tutorial. `cerca`: cuánto se acerca la cámara; cada una fue pensada para un ancho distinto.
const delTutorial = (cual, dura, cerca) => ({ dura, cerca, pintar: TUTORIAL[cual].pintar });
/** La escena pintada, y la dibujada por si no se puede ver. */
const conPintura = (pintura, dibujo) => ({ ...dibujo, pintar(c, t, s) { if (!pintura.pintar(c, t, s)) dibujo.pintar(c, t, s); } });
const TARJETAS = { ...PROPIAS, ki: conPintura(PINTURA_KI, PROPIAS.ki), equipo: conPintura(PINTURA_EQUIPO, PROPIAS.equipo), poderes: conPintura(PINTURA_PODERES, PROPIAS.poderes), ascua: conPintura(PINTURA_ASCUA, PROPIAS.ascua), portal: conPintura(PINTURA_PORTAL, PROPIAS.portal), atado: delTutorial('atado', TUTORIAL.atado.dura, 1), torres: delTutorial('pelea', 12, 1.05), niveles: delTutorial('niveles', 10, 1.3), arbol: delTutorial('arbol', 9, 1.3), brasas: delTutorial('brasas', 9, 1.3) };

/** Pinta un cuadro de la escena de una tarjeta. `t`: segundos desde que se abrió, o null para mostrarla quieta, en su mejor momento. */
export function pintarTarjeta(lienzo, clave, t, fotos) {
  const { dura, pintar, cerca = 1.65 } = TARJETAS[clave];
  const u = t === null ? dura * 0.7 : t % dura;
  pintarEscena(lienzo, { pintar }, u, { fotos }, { cerca });
  const telon = 1 - Math.min(u, dura - u) / 0.45; // abre y cierra cada vuelta, para que no se note el salto
  if (telon <= 0 || t === null) return;
  const c = lienzo.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(6,8,13,${telon})`; c.fillRect(0, 0, lienzo.width, lienzo.height);
}
