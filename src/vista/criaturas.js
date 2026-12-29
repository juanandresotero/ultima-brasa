// Monstruos, héroe y zorro: vistos de frente como las construcciones y con su mismo estilo. Miran a la derecha;
// para la izquierda se espejan. `f` es el momento del paso, de 0 a 3.
import { PELAJES, TRAJES } from '../datos.js';
import { barra, borde, C, cap, cris, luz, orbe, piso, pol, punta } from './plano.js';
import { semijefes } from './semijefes.js';
import { ARMAS_MANO, CLASE_MAPA } from './heroe-clases.js';

/** Poses de cada vuelta de caminata. Con ocho el paso se ve seguido en vez de a saltos. */
export const CUADROS = 8;
const fase = (f) => (f / CUADROS) * Math.PI * 2;
/** De -1 a 1: una pierna adelante y la otra atrás. */
const paso = (f) => Math.sin(fase(f));
/** El cuerpo sube cuando las piernas se cruzan y baja al apoyar. */
const rebote = (f) => -1.7 * Math.cos(fase(f)) ** 2;
/** De 0 a 1, dos veces por vuelta: lo que late. */
const late = (f) => 0.5 - 0.5 * Math.cos(fase(f) * 2);
const ojo = (c, x, y, r, color) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = color; c.fill(); };
const pata = (c, T, x, y, dx, largo, w = 5) => barra(c, T, [x, y], [x + dx, y + largo], w);
/** Una pierna que camina: va y viene, y levanta el pie mientras avanza. `desfase`: cuándo le toca. */
const pierna = (c, T, x, y, f, desfase, vaiven, largo, w = 5) => {
  const a = fase(f) + desfase;
  pata(c, T, x, y, Math.sin(a) * vaiven, largo - Math.max(0, Math.cos(a)) * largo * 0.32, w);
};
/** Inclina lo que sigue alrededor de los pies. */
const inclinar = (c, angulo, y = 8) => { c.translate(0, y); c.rotate(angulo); c.translate(0, -y); };

/** El guerrero del cuartel: cota de acero, sobrevesta y escudo del color de la brasa, para que se lo distinga de lejos. `golpe`: de 0 a 1, cuánto bajó la espada. */
export const GUERRERO = { r: 11, zancada: 0.85, tam: 1, pintar(c, f, golpe = 0) {
  const p = paso(f); piso(c, 11, 4.5, 13); pierna(c, C.carbon, -2.5, 4, f, 0, 4, 8, 4.5); pierna(c, C.carbon, 2.5, 4, f, Math.PI, 4, 8, 4.5);
  c.translate(0, rebote(f)); inclinar(c, 0.04 + golpe * 0.14);
  c.save(); c.translate(-3, -6); c.rotate(-1.9 + golpe * 2.4 + p * 0.08); barra(c, C.crema, [0, 0], [16, 0], 2.6); barra(c, C.marron, [1, -3.5], [1, 3.5], 2.2); c.restore(); // la espada: arriba, y cae hacia adelante
  pol(c, C.acero, [[-6.5, 6], [-5.5, -8], [5.5, -8], [6.5, 6]]); pol(c, C.naranja, [[-3.6, 6], [-3.2, -7], [3.2, -7], [3.6, 6]], { grosor: 1.2 });
  orbe(c, C.piel, 1, -12.5, 5.2, 1.6); cap(c, C.acero, 0.4, -13, 12.5, 6.5, 4); punta(c, C.naranja, 0, -19, -7, -5, 3.4, 0.5);
  orbe(c, C.naranja, 7.5 - golpe * 2.5, -1.5, 7); c.beginPath(); c.arc(7.5 - golpe * 2.5, -1.5, 2.4, 0, 7); c.fillStyle = C.crema[0]; c.fill(); // el escudo, adelante
} };

/** El tamaño al que se dibuja un enemigo que no trae el suyo. */
export const TAM_ENEMIGO = 1.1;

/** pie: dónde apoya. ojos: posición de la mirada, que se dibuja por encima de la oscuridad. `zancada`: casillas que avanza en una vuelta de pasos. */
export const CRIATURAS = {
  // Verde musgo: el zombi. Arrastra los pies, se bambolea y manotea al frente.
  comun: { r: 13, color: 0x7c9b53, ojos: 0xffe07a, mirada: [5, -14], zancada: 0.75, pintar(c, f) {
    const p = paso(f); piso(c, 12, 5, 13); pierna(c, C.carbon, -3, 4, f, 0, 4.2, 8); pierna(c, C.carbon, 3, 4, f, Math.PI, 4.2, 8);
    c.translate(p * 0.9, rebote(f)); inclinar(c, 0.06 + p * 0.05);
    pol(c, C.noche, [[-9, 6], [-7, -9], [6, -9], [8, 6]]); barra(c, C.musgo, [4, -5], [15, -6 + p * 2.2], 4.5);
    c.save(); c.translate(p * 0.8, 0); c.rotate(-p * 0.07); orbe(c, C.musgo, 3, -14, 9); cap(c, C.carbon, 6, -8, 7, 3, 1, { luz: 0, sombra: 2, grosor: 1 }); c.restore();
    barra(c, C.musgo, [0, -4], [12, -1 - p * 2.2], 4.5);
  } },
  // Ocre: el sabueso. Galopa: junta y estira las patas, y el lomo sube y baja.
  rapido: { r: 12, color: 0xc07f3e, ojos: 0xffc24a, mirada: [14, -8], zancada: 1.5, pintar(c, f) {
    const p = paso(f); const T = C.ocre; piso(c, 15 + p * 1.5, 5, 12);
    for (const [x, d] of [[-9, 0], [-5, 0.5], [7, 2.6], [11, 3.1]]) pierna(c, T, x, 2, f, d, 6.5, 9, 3.5);
    c.translate(0, -2.4 * Math.cos(fase(f)) ** 2); inclinar(c, p * 0.09, 2);
    punta(c, T, -11, -5, -13, -8 + p * 4, 3, 0.2); for (const x of [-7, -1, 5]) punta(c, C.carbon, x, -8, -4, -9, 3); cap(c, T, -1, 4, 25, 13, 6);
    c.translate(0, -p * 1.2); punta(c, T, 9, -10, -2, -9 - p, 3); pol(c, T, [[6, -13], [15, -12], [24, -5], [22, -1], [8, 1]]);
  } },
  // Azul acero: el blindado. Pesado: las tres patas en fila y la coraza que se hamaca.
  blindado: { r: 17, color: 0x8098b5, ojos: 0xff6a4a, mirada: [14, -3], zancada: 0.6, pintar(c, f) {
    const p = paso(f); const T = C.acero; piso(c, 19, 7, 14); [-10, 0, 10].forEach((x, i) => pierna(c, C.carbon, x, 6, f, i * 2.1, 3.4, 7, 5));
    c.translate(0, rebote(f) * 0.55); inclinar(c, p * 0.04, 10);
    orbe(c, C.carbon, 13, -1 + p * 0.8, 8); punta(c, C.crema, 17, -6 + p * 0.8, 10, -12, 4, 0.3); c.save(); c.beginPath(); c.moveTo(-20, 8); c.bezierCurveTo(-21, -26, 13, -27, 14, 8); c.closePath(); c.fillStyle = T[1]; c.fill(); c.clip(); c.fillStyle = T[0]; c.beginPath(); c.ellipse(-9, -11, 7, 9, 0.5, 0, 7); c.fill(); c.fillStyle = T[2]; c.fillRect(4, -40, 30, 60); c.restore();
    c.beginPath(); c.moveTo(-20, 8); c.bezierCurveTo(-21, -26, 13, -27, 14, 8); c.closePath(); borde(c, T[3]); c.beginPath(); c.moveTo(-3, -17); c.lineTo(-3, 8); borde(c, T[3], 2);
  } },
  // Rojo: el explosivo. Se balancea de lado a lado y late cada vez más hinchado.
  explosivo: { r: 14, color: 0xdb4230, ojos: 0xfff0a0, mirada: [6, -9], zancada: 0.7, pintar(c, f) {
    const p = paso(f); const l = late(f); piso(c, 13, 5, 13); pierna(c, C.carbon, -5, 5, f, 0, 4, 7); pierna(c, C.carbon, 5, 5, f, Math.PI, 4, 7);
    c.translate(p * 1.3, rebote(f)); inclinar(c, p * 0.1); luz(c, 0, -6, 26, '255,120,40', 0.35 + l * 0.25); orbe(c, C.rojo, 0, -6, 14 + l * 1.1);
    pol(c, C.fuego, [[-7, -14], [-2, -7], [-6, -1], [-3, 4], [-9, 1], [-11, -6]], { luz: 0, sombra: 2, grosor: 1 }); barra(c, C.crema, [-1, -20], [3 - p * 1.5, -27], 2.5); orbe(c, C.fuego, 4 - p * 1.5, -29, 3.2 + l * 1.4, 1.5); cap(c, C.carbon, 6, 1, 9, 3, 1, { luz: 0, sombra: 2, grosor: 1 });
  } },
  // Gris ceniza: el galgo. Flaco y largo, corre pegado al piso con las patas estiradas.
  corredor: { r: 11, color: 0x9ca6ab, ojos: 0xff5a3a, mirada: [17, -7], zancada: 2.3, pintar(c, f) {
    const p = paso(f); const T = C.gris; piso(c, 17 + p * 2, 4, 11);
    for (const [x, d] of [[-11, 0], [-7, 0.6], [8, 2.8], [12, 3.3]]) pierna(c, C.carbon, x, 1, f, d, 9, 10, 2.6);
    c.translate(0, -3 * Math.cos(fase(f)) ** 2); inclinar(c, p * 0.1, 2);
    punta(c, T, -13, -4, -15, -3 + p * 5, 2.2, 0.15); cap(c, T, -1, 1, 28, 9, 4.5); for (const x of [-8, -2, 4]) punta(c, C.carbon, x, -4, -3, -6, 2);
    c.translate(0, -p * 1.4); pol(c, T, [[7, -9], [15, -10], [28, -5], [26, -2], [9, 0]]); punta(c, C.carbon, 9, -8, -5, -8, 2.4);
  } },
  // Verde bilis: el escupidor. Camina encorvado, con el buche hinchado que le late; cuando tiene a qué tirarle, se planta.
  escupidor: { r: 13, color: 0xa8df3a, ojos: 0xefffa8, mirada: [8, -13], zancada: 0.7, pintar(c, f) {
    const p = paso(f); const l = late(f); piso(c, 12, 5, 13); pierna(c, C.carbon, -3, 4, f, 0, 4, 8); pierna(c, C.carbon, 3, 4, f, Math.PI, 4, 8);
    c.translate(p * 0.8, rebote(f)); inclinar(c, 0.16 + p * 0.04);
    pol(c, C.brea, [[-9, 6], [-8, -8], [4, -10], [8, 6]]); barra(c, C.brea, [-3, -4], [-10, 3 + p * 2], 4);
    luz(c, 6, -3, 15, '190,255,90', 0.25 + l * 0.25); orbe(c, C.lima, 6, -3, 6.5 + l * 1.7);
    orbe(c, C.brea, 4, -14, 8); cap(c, C.carbon, 9, -10, 8, 4, 1, { luz: 0, sombra: 2, grosor: 1 });
  } },
  // Pardo: el espinoso. Una bola de púas sobre tres patas cortas; al caer las suelta todas.
  espinoso: { r: 15, color: 0xa26c3c, ojos: 0xffd27a, mirada: [12, -4], zancada: 0.6, pintar(c, f) {
    const p = paso(f); const T = C.marron; piso(c, 16, 6, 13); [-7, 0, 7].forEach((x, i) => pierna(c, C.carbon, x, 6, f, i * 2.1, 3, 6, 4));
    c.translate(0, rebote(f) * 0.5); inclinar(c, p * 0.04, 10);
    for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; punta(c, C.crema, Math.cos(a) * 10 - 2, -5 + Math.sin(a) * 10, Math.cos(a) * 11, Math.sin(a) * 11, 3.2); }
    orbe(c, T, -2, -5, 12); orbe(c, C.carbon, 10, -2 + p * 0.6, 6);
  } },
  // Azul eléctrico: el chispero. Flaco, con dos varas en la espalda entre las que salta una chispa.
  chispero: { r: 13, color: 0x4172dc, ojos: 0xcffff5, mirada: [6, -14], zancada: 0.85, pintar(c, f) {
    const p = paso(f); const l = late(f); piso(c, 12, 5, 13); pierna(c, C.carbon, -3, 4, f, 0, 4.4, 8); pierna(c, C.carbon, 3, 4, f, Math.PI, 4.4, 8);
    c.translate(p * 0.7, rebote(f)); inclinar(c, 0.05 + p * 0.05);
    for (const x of [-8, -3]) barra(c, C.acero, [x, -6], [x - 3, -25], 2.4); luz(c, -8, -25, 13, '150,220,255', 0.3 + l * 0.5); orbe(c, C.celeste, -8, -25, 2.4 + l * 1.5, 1.2);
    pol(c, C.azul, [[-8, 6], [-7, -9], [6, -9], [8, 6]]); orbe(c, C.azul, 3, -14, 8); barra(c, C.azul, [3, -4], [13, -3 + p * 2], 4);
  } },
  // Violeta: el guardián. Flota: el manto ondea y los brazos cuelgan pesados.
  jefe: { r: 30, color: 0x553680, ojos: 0xff4a34, mirada: [3, -33], zancada: 1.1, pintar(c, f) {
    const p = paso(f); const q = Math.cos(fase(f)); const T = C.noche; piso(c, 30 - late(f) * 2, 11, 15); c.translate(0, -2 - late(f) * 2.2); for (const l of [-1, 1]) punta(c, C.crema, l * 9, -40, l * 17, -20, 6, -l * 0.45);
    pol(c, T, [[-28 - p * 1.5, 16], [-20, -20], [-8, -30], [12, -30], [22, -20], [28 + p * 1.5, 16], [18 + q, 11 + p], [9 + p, 17 - q], [0, 11 + q], [-9 + p, 17 + p], [-18 - q, 11 - p]]); for (const l of [-1, 1]) { barra(c, T, [l * 19, -16], [l * 29, -1 + p * l * 2.5], 9); for (const k of [-4, 0, 4]) punta(c, C.crema, l * 30 + k, 2 + p * l * 2.5, k * 0.4, 12, 2.2); }
    orbe(c, T, 2, -33 + q * 0.7, 13); pol(c, C.violeta, [[-6, -15], [2, -22], [10, -15], [2, 0]]); luz(c, 2, -12, 18, '190,130,255', 0.3 + late(f) * 0.25);
  } },
};

// Los del cielo: no pisan (la sombra la pone el mapa, más abajo) y baten las alas todo el tiempo. `aleteo`: poses por segundo.
/** Un ala de membrana vista de frente. `alza`: a qué altura está la punta. */
const membrana = (c, T, l, largo, alza, x = 4) => {
  pol(c, T, [[l * x, -4], [l * largo * 0.42, alza - 5], [l * largo, alza * 0.7], [l * largo * 0.82, alza * 0.45 + 8], [l * largo * 0.62, alza * 0.35 + 5], [l * largo * 0.46, alza * 0.2 + 12], [l * largo * 0.3, alza * 0.1 + 6], [l * x, 7]], { sombra: 2, grosor: 1.5 });
};
const PIEDRA = ['#a9b2bf', '#79808a', '#565c66', '#1d2026'];
const VELO = ['#c3d6ee', '#7f97b8', '#4d6184', '#131a2a'];
const CUERO = ['#d9805a', '#a8452f', '#6f2820', '#210a0a'];
Object.assign(CRIATURAS, {
  murcielago: { r: 11, color: 0x5a3038, ojos: 0xff5a3a, mirada: [3, -4], zancada: 1, aleteo: 20, pintar(c, f) {
    const p = paso(f); for (const l of [-1, 1]) membrana(c, C.vino, l, 21, -13 * p);
    c.translate(0, p * 1.5); for (const l of [-1, 1]) punta(c, C.noche, l * 4, -7, l * 2, -10, 3.5); orbe(c, C.noche, 0, -1, 7.5); for (const x of [0, 4]) punta(c, C.crema, x, 3, 0.3, 4, 1.4);
  } },
  avispon: { r: 13, color: 0xc9a92a, ojos: 0xd8ff5a, mirada: [11, -3], zancada: 1, aleteo: 40, pintar(c, f) {
    const p = paso(f); for (const x of [-3, 3]) { c.beginPath(); c.ellipse(x - 5, -13 - p * 2, 5, 12, x * 0.09 - 0.5 + p * 0.35, 0, 7); c.fillStyle = 'rgba(200,232,220,.6)'; c.fill(); borde(c, '#3b4a3a', 1.2); }
    for (const x of [-3, 2, 7]) barra(c, C.carbon, [x, 4], [x - 3, 12], 1.8);
    punta(c, C.carbon, -19, 6, -5, 10, 2.6); for (const [x, y, r, T] of [[-16, 4, 5, C.oro], [-11, 1, 7, C.carbon], [-6, -1, 7.5, C.oro]]) orbe(c, T, x, y, r); orbe(c, C.carbon, 2, -2, 7); orbe(c, C.oro, 10, -3, 6);
    for (const y of [-14, -11]) barra(c, C.carbon, [11, -7], [18, y], 1.4);
  } },
  gargola: { r: 17, color: 0x79808a, ojos: 0xffa03a, mirada: [7, -15], zancada: 1, aleteo: 9, pintar(c, f) {
    const p = paso(f); for (const l of [-1, 1]) membrana(c, C.carbon, l, 32, -20 * p - 4, 6);
    c.translate(0, p * 2); punta(c, PIEDRA, -6, 9, -17, 7, 4, 0.4); for (const x of [-6, 5]) { barra(c, PIEDRA, [x, 6], [x - 3, 15], 5.5); punta(c, C.carbon, x - 3, 15, 1, 6, 2.4); }
    pol(c, PIEDRA, [[-12, -8], [0, -13], [12, -8], [9, 9], [-9, 9]]); for (const l of [-1, 1]) { barra(c, PIEDRA, [l * 11, -5], [l * 15, 6], 5); punta(c, C.carbon, l * 15, 7, l * 2, 7, 3); punta(c, PIEDRA, 3 + l * 5, -20, l * 7, -11, 3.5, -l * 0.3); }
    pol(c, PIEDRA, [[-5, -21], [9, -22], [14, -14], [10, -9], [-4, -10]]); pol(c, C.fuego, [[-2, -6], [2, -1], [-1, 5], [1, -1]], { luz: 0, sombra: 1, grosor: 0.8 });
  } },
  espectro: { r: 14, color: 0x7f97b8, ojos: 0x9ff4ff, mirada: [4, -14], zancada: 1, aleteo: 7, pintar(c, f) {
    const p = paso(f); const q = Math.cos(fase(f)); luz(c, 0, -6, 26, '130,220,255', 0.3 + late(f) * 0.15);
    pol(c, VELO, [[-8, -10], [8, -10], [11, 4], [8 + p, 14], [4, 7], [1 + q, 19], [-4, 9], [-9 + p, 21], [-11, 6]]); orbe(c, VELO, 1, -14, 9); c.beginPath(); c.ellipse(4, -13, 5, 6, 0, 0, 7); c.fillStyle = '#0a0e1a'; c.fill();
    for (const y of [-5, -1]) { barra(c, VELO, [4, y], [15, y - 2 + p * 2], 4); for (const k of [-2, 0, 2]) punta(c, C.crema, 16, y - 2 + p * 2 + k, 6, k * 0.6, 1.1); }
  } },
  guiverno: { r: 26, tam: 1.45, color: 0xa8452f, ojos: 0xffd23a, mirada: [22, -21], zancada: 1, aleteo: 8, pintar(c, f) {
    const p = paso(f); for (const l of [-1, 1]) membrana(c, C.vino, l, 42, -26 * p - 5, 6);
    c.translate(0, p * 2.5); punta(c, CUERO, -12, 2, -26, 6 - p * 4, 6, 0.3); punta(c, C.carbon, -34, 7 - p * 4, -8, -3, 4); for (const x of [-5, 4]) { barra(c, CUERO, [x, 5], [x - 3, 14], 4.5); punta(c, C.carbon, x - 3, 14, 2, 5, 2.4); }
    cap(c, CUERO, -1, 1, 28, 16, 8); pol(c, C.crema, [[-4, 5], [11, 3], [9, 9], [-2, 9]], { luz: 0, sombra: 1.5, grosor: 1 }); barra(c, CUERO, [9, -3], [17, -17], 8); for (const [x, y] of [[-9, -6], [-2, -7], [5, -7]]) punta(c, C.carbon, x, y, -4, -7, 3);
    for (const x of [14, 18]) punta(c, C.crema, x, -24, -11, -8, 2.6, 0.3); pol(c, CUERO, [[12, -25], [22, -26], [35, -18], [33, -14], [15, -14]]); luz(c, 32, -15, 9, '255,140,50', 0.7);
  } },
});

// La última, desde arriba: capa negra, máscara, astas y un eclipse detrás.
CRIATURAS.ella = { r: 34, color: 0xff9d3c, ojos: 0xff5030, mirada: [0, -44], zancada: 1.2, pintar(c, f) {
  const p = paso(f); piso(c, 30, 11, 15); luz(c, 0, -44, 46, '255,150,60', 0.5); c.beginPath(); c.arc(0, -44, 25, 0, 7); borde(c, '#ff9d3c', 4);
  pol(c, ['#5a4478', '#2c1f3d', '#170f22', '#07040c'], [[-26 - p, 14], [-13, -26], [13, -26], [26 + p, 14], [15, 7], [8, 16], [0, 8], [-8, 16], [-15, 7]]);
  for (const l of [-1, 1]) { punta(c, C.crema, l * 7, -54, l * 13, -20, 3.5, -l * 0.4); punta(c, C.crema, l * 13, -62, l * 12, -5, 2.5, -l * 0.3); barra(c, ['#5a4478', '#2c1f3d', '#170f22', '#07040c'], [l * 13, -20], [l * 23, -6 + p * l], 6); }
  pol(c, C.crema, [[-9, -52], [9, -52], [8, -38], [0, -29], [-8, -38]]);
} };

// El dragón de las tinieblas: escamas de noche, alas de murciélago y brasa en el pecho. `pose`: 'paso', 'carga' o 'duerme'.
const ESCAMA = ['#8f7cc9', '#4a3a78', '#291d4a', '#0b0618'];
const MEMBRANA = ['#8a3a4e', '#5c2140', '#37122c', '#14060f'];
export function pintarDragon(c, f, pose = 'paso') {
  const p = pose === 'paso' ? paso(f) : 0; const pulso = late(f);
  piso(c, 40, 12, 15);
  if (pose === 'duerme') { // enroscado, con la cabeza sobre la cola
    punta(c, ESCAMA, -20, 8, 58, 7, 8, 0.25); orbe(c, ESCAMA, -6, -6, 23 + pulso * 0.8); for (const [x, y] of [[-24, -20], [-14, -28], [-2, -31], [10, -27]]) punta(c, C.carbon, x, y + 4, x * 0.15, -10, 4);
    pol(c, MEMBRANA, [[-26, 6], [-22, -20], [-6, -26], [8, -12], [4, 8], [-6, 0], [-14, 9]]); pol(c, ESCAMA, [[14, -2], [28, -5], [44, 3], [42, 9], [16, 11]]); for (const y of [-2, 1]) punta(c, C.crema, 20, y - 2, -12, -9, 3, 0.2);
    c.beginPath(); c.moveTo(29, 2); c.lineTo(35, 3); borde(c, '#0b0618', 2); return;
  }
  const abre = pose === 'carga' ? 1 : 0.55 + pulso * 0.14;
  for (const l of [-1, 1]) { // alas
    const alza = -44 * abre; const x = l * 10 - 4;
    pol(c, MEMBRANA, [[x, -16], [x + l * 18, alza - 14], [x + l * 40, alza + 4], [x + l * 34, alza + 20], [x + l * 28, alza + 16], [x + l * 23, alza + 33], [x + l * 15, alza + 27], [x + l * 6, -4]]);
    barra(c, ESCAMA, [x, -14], [x + l * 18, alza - 14], 4); barra(c, ESCAMA, [x + l * 18, alza - 14], [x + l * 40, alza + 4], 3);
  }
  punta(c, ESCAMA, -16, 2, -34, -8 + p * 3, 8, 0.35);
  for (const [x, s] of [[-13, 1], [9, -1]]) { pata(c, ESCAMA, x, 2, p * s * 6, 11 - Math.max(0, p * s) * 2.5, 8); for (const k of [-4, 0, 4]) punta(c, C.crema, x + p * s * 6 + k, 12, k * 0.3 + 1, 5, 1.6); }
  c.translate(0, pose === 'paso' ? rebote(f) * 0.6 : -pulso);
  orbe(c, ESCAMA, -3, -9, 20); luz(c, 8, -7, 20, '255,120,40', pose === 'carga' ? 1 : 0.55); pol(c, C.fuego, [[4, -20], [15, -14], [15, 0], [6, 6], [9, -7]], { sombra: 2, grosor: 1.4 });
  for (const x of [-18, -10, -2]) punta(c, C.carbon, x, -25 + Math.abs(x + 8) * 0.4, -5, -10, 4);
  barra(c, ESCAMA, [6, -18], [18, -32], 12);
  for (const [x, y] of [[13, -42], [20, -43]]) punta(c, C.crema, x, y, -17, -13, 4, 0.3);
  if (pose === 'carga') { pol(c, ESCAMA, [[12, -31], [22, -28], [35, -20], [28, -19], [14, -24]]); luz(c, 30, -29, 22, '255,130,40', 1); orbe(c, C.fuego, 31, -29, 5, 1.2); }
  pol(c, ESCAMA, [[10, -42], [22, -46], [44, -36], [43, -31], [24, -29], [11, -30]]); for (const x of [30, 36, 41]) punta(c, C.crema, x, -31, 0.5, 6, 1.7);
  pol(c, C.carbon, [[20, -45], [30, -42], [26, -39]], { luz: 0, sombra: 2, grosor: 1 });
}
CRIATURAS.dragon = { r: 40, tam: 1.75, color: 0x4a3a78, ojos: 0xff8a2a, mirada: [27, -38], pintar: pintarDragon };

// La cría: el mismo violeta que el dragón, cabezona, con alitas que todavía no la levantan. `carga`: la boca abierta y encendida, a punto de escupir.
CRIATURAS.cria = { r: 15, color: 0x6a55ad, ojos: 0xffb03a, mirada: [11, -15], zancada: 0.8, pintar(c, f, pose = 'paso') {
  const p = pose === 'paso' ? paso(f) : 0; const carga = pose === 'carga';
  piso(c, 14, 5, 13); punta(c, ESCAMA, -7, 3, -15, -5 + p * 3, 4.5, 0.35);
  for (const l of [-1, 1]) pol(c, MEMBRANA, [[l * 4 - 3, -6], [l * 11 - 3, -19 - (carga ? 5 : p * 2)], [l * 20 - 3, -12 - (carga ? 5 : p * 2)], [l * 13 - 3, -4]], { sombra: 1.4, grosor: 1.2 });
  pierna(c, ESCAMA, -4, 4, f, 0, carga ? 0 : 4, 8, 5); pierna(c, ESCAMA, 4, 4, f, Math.PI, carga ? 0 : 4, 8, 5);
  c.translate(carga ? -1.5 : 0, carga ? 0 : rebote(f)); orbe(c, ESCAMA, -1, -1, 9.5); orbe(c, C.fuego, 4, 0, 3 + late(f) * 0.6, 1);
  for (const x of [-7, -2]) punta(c, C.carbon, x, -9, -3, -6, 2.6);
  for (const x of [3, 9]) punta(c, C.crema, x, -20, -6, -8, 2.4, 0.3);
  orbe(c, ESCAMA, 7, -14, 8.5);
  if (carga) { pol(c, ESCAMA, [[9, -18], [21, -19], [20, -14], [11, -13]], { grosor: 1.2 }); pol(c, ESCAMA, [[9, -9], [19, -5], [17, -2], [8, -6]], { grosor: 1.2 }); luz(c, 20, -11, 17, '255,140,50', 1); orbe(c, C.fuego, 20, -11, 4.6, 1); }
  else pol(c, ESCAMA, [[10, -17], [21, -13], [20, -9], [9, -8]], { grosor: 1.2 });
} };

// La Tejedora: una araña de sombra. Ocho patas que se turnan y un vientre con una brasa mala adentro.
export function pintarTejedora(c, f, pose = 'paso') {
  const p = pose === 'paso' ? paso(f) : 0; const pulso = late(f); const T = C.noche;
  piso(c, 40, 13, 15);
  const patas = (lado, atras) => { for (let i = 0; i < 4; i++) { const m = pose === 'duerme' ? 0 : Math.sin(fase(f) + i * 1.57 + (lado > 0 ? 0 : 1.57)) * 4; const [x0, x1, x2] = [-8 + i * 6, -26 + i * 17 + m, -40 + i * 27 + m]; const alza = pose === 'duerme' ? -14 : -30 - (i % 2) * 5; const y = atras ? 4 : 12; barra(c, T, [x0, -10], [x1, alza - Math.max(0, m)], 4.5); punta(c, C.carbon, x1, alza - Math.max(0, m), x2 - x1, y - alza + Math.max(0, m), 3.6, 0.1 * lado); } };
  patas(-1, true); c.translate(0, pose === 'paso' ? rebote(f) * 0.7 : -pulso);
  orbe(c, T, -17, -15, 21); luz(c, -18, -13, 22, '210,60,140', 0.35 + pulso * 0.35); pol(c, C.malva, [[-24, -26], [-17, -20], [-10, -26], [-13, -12], [-17, -4], [-21, -12]], { sombra: 2, grosor: 1.2 });
  for (const [x, y] of [[-30, -26], [-22, -34], [-10, -34]]) punta(c, C.carbon, x, y, (x + 17) * 0.5, -9, 3);
  orbe(c, T, 9, -11, 12); patas(1, false);
  orbe(c, T, 22, -14, 9.5); for (const l of [0, 5]) punta(c, C.crema, 24 + l, -8, 3 + (pose === 'carga' ? 5 : 0), 11, 2.6, -0.3);
  if (pose === 'carga') luz(c, 26, -10, 26, '255,90,170', 0.9);
  if (pose !== 'duerme') for (const [x, y, k] of [[20, -20, 1.6], [25, -21, 1.9], [29, -17, 1.6], [23, -16, 1.3]]) ojo(c, x, y, k, '#ff7ac8');
}
// El Coloso: una montaña que camina. Placas de roca, brazos hasta el piso y lava en las grietas.
export function pintarColoso(c, f, pose = 'paso') {
  const p = pose === 'paso' ? paso(f) : 0; const pulso = late(f); const R = C.gris; const O = C.carbon;
  piso(c, 42, 13, 15); if (pose === 'duerme') c.translate(0, 9);
  for (const [x, d] of [[-13, 0], [13, Math.PI]]) pierna(c, O, x, 0, f, pose === 'paso' ? d : 0, pose === 'paso' ? 5 : 0, 13, 13);
  c.translate(p * 1.2, pose === 'paso' ? rebote(f) * 1.1 : -pulso * 0.8);
  const alza = pose === 'carga' ? -34 : 0;
  barra(c, O, [-24, -36], [-37, -14 + alza - p * 3], 13); orbe(c, R, -38, -8 + alza - p * 3, 10);
  pol(c, R, [[-30, -20], [-34, -42], [-18, -56], [10, -60], [30, -48], [34, -26], [22, 2], [-18, 3]]);
  pol(c, O, [[-28, -40], [-18, -56], [8, -60], [2, -44], [-14, -38]], { sombra: 2 }); pol(c, O, [[10, -30], [32, -38], [30, -16], [16, -10]], { sombra: 2 });
  for (const g of [[[-20, -30], [-10, -22], [-14, -10], [-4, -2]], [[4, -40], [10, -30], [4, -18], [12, -8]], [[18, -50], [22, -40]]]) for (const [w, t] of [[6, 'rgba(255,110,30,.35)'], [2.6, '#ffb04a']]) { c.beginPath(); g.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); borde(c, t, w); }
  luz(c, 2, -24, 34, '255,120,40', 0.25 + pulso * 0.3 + (pose === 'carga' ? 0.4 : 0));
  for (const [x, y, h] of [[-26, -48, 14], [-12, -58, 18], [4, -61, 13]]) punta(c, R, x, y, (x + 6) * 0.25, -h, 6);
  orbe(c, O, 17, -57, 11.5); cap(c, R, 19, -58, 21, 6, 2); if (pose !== 'duerme') for (const x of [15, 23]) ojo(c, x, -55, 2.3, '#ffb04a');
  barra(c, O, [27, -36], [38, -10 + alza + p * 3], 14); orbe(c, R, 39, -4 + alza + p * 3, 11.5);
}
// La Oscuridad Eterna: un vacío con corona de astas, muchos brazos y un solo ojo enorme.
CRIATURAS.eterna = { r: 44, tam: 2.5, color: 0x1a0c26, ojos: 0xff3a2a, mirada: [0, -34], zancada: 1, pintar(c, f) {
  const [p, q, l] = [paso(f), Math.cos(fase(f)), late(f)]; const N = ['#4c3468', '#22143a', '#110920', '#030106'];
  piso(c, 40, 13, 14); luz(c, 0, -34, 50, '160,40,90', 0.35 + l * 0.2);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) punta(c, N, s * (7 + i * 5), 8 - i * 2, s * (18 + i * 6) + p * 2 * s, 5 - i * 15 + q * (i + 1), 6 - i * 0.6, -s * 0.4);
  pol(c, N, [[-29 - p, 14], [-24, -20], [-14, -48], [0, -56], [14, -48], [24, -20], [29 + p, 14], [18, 8 + q], [9, 15 - p], [0, 9 + q], [-9, 15 + p], [-18, 8 - q]]);
  for (const s of [-1, 1]) { punta(c, C.crema, s * 9, -50, s * 15, -20, 4, -s * 0.4); punta(c, C.crema, s * 17, -58, s * 14, -4, 2.8, -s * 0.3); punta(c, C.crema, s * 4, -54, s * 4, -20, 3, -s * 0.2); }
  c.beginPath(); c.ellipse(0, -34, 13, 9.5 - l, 0, 0, 7); c.fillStyle = '#f3e4d0'; c.fill(); borde(c, '#030106', 2.6);
  c.beginPath(); c.arc(0, -34, 6.4, 0, 7); c.fillStyle = '#c4281c'; c.fill(); c.beginPath(); c.ellipse(0, -34, 2, 6, 0, 0, 7); c.fillStyle = '#0a0204'; c.fill();
  for (const [x, y] of [[-15, -12], [13, -8], [-4, -4], [18, -24], [-19, -27]]) { c.beginPath(); c.ellipse(x, y, 3, 1.4 + l, 0, 0, 7); c.fillStyle = '#ff5a40'; c.fill(); }
} };
CRIATURAS.tejedora = { r: 38, tam: 1.7, color: 0x553680, ojos: 0xff7ac8, mirada: [25, -18], pintar: pintarTejedora };
CRIATURAS.coloso = { r: 48, tam: 1.9, color: 0x616b72, ojos: 0xffb04a, mirada: [19, -55], pintar: pintarColoso };

// Los que cuidaban las hogueras: gente, no bichos. La oscuridad se les trepa por la ropa y les queda una brasa en el pecho.
// `pose`: 'paso', o 'carga' mientras preparan el golpe.
/** Lo que los une: jirones negros que les suben desde los pies, y la brasa que todavía no se les apagó. */
const jirones = (c, ancho, alto, f) => { for (let i = 0; i < 6; i++) { const x = -ancho + (i * ancho * 2) / 5; punta(c, C.noche, x, 13, (i % 2 ? 3 : -3) + Math.sin(fase(f) + i) * 1.5, -alto * (0.6 + ((i * 7) % 5) / 8), 5, i % 2 ? 0.2 : -0.2); } };
const brasaPecho = (c, x, y, f, r = 13) => { luz(c, x, y, r + late(f) * 3, '255,130,40', 0.75); orbe(c, C.fuego, x, y, 2.6 + late(f) * 0.5, 1.2); };
const guardian = (r, color, ojos, mirada, pintar, mas) => ({ r, color, ojos, mirada, zancada: 1.1, ...mas, pintar(c, f, pose = 'paso') { const anda = pose === 'paso'; pintar(c, f, !anda, anda ? paso(f) : 0); } });
const piernas = (c, T, f, carga, x, y, vaiven, largo, w) => { if (carga) { pata(c, T, -x, y, -3, largo, w); pata(c, T, x, y, 3, largo, w); } else { pierna(c, T, -x, y, f, 0, vaiven, largo, w); pierna(c, T, x, y, f, Math.PI, vaiven, largo, w); } };
Object.assign(CRIATURAS, {
  // Rojo: el leñador. Ancho, barbudo, con un hacha que pesa más que él.
  lenador: guardian(30, 0xdb4230, 0xffb04a, [5, -37], (c, f, carga, p) => {
    const hacha = (giro) => { c.save(); c.translate(carga ? 7 : 15, carga ? -36 : -8); c.rotate(giro); barra(c, C.marron, [0, 14], [0, -36], 4.5); pol(c, C.acero, [[2, -38], [17, -46], [24, -31], [17, -16], [2, -23]]); punta(c, C.acero, -2, -30, -11, 0, 5); c.restore(); };
    piso(c, 26, 9, 15); piernas(c, C.carbon, f, carga, 8, 1, 6, 13, 9); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, carga ? -0.12 : 0.04 + p * 0.03, 12);
    if (carga) hacha(-0.75);
    barra(c, C.rojo, [-16, -20], carga ? [-3, -38] : [-22, -3 - p * 3], 9);
    pol(c, C.rojo, [[-18, 7], [-21, -17], [-12, -28], [12, -28], [21, -17], [18, 7]]); for (const y of [-20, -10, 0]) { c.beginPath(); c.moveTo(-18, y); c.lineTo(18, y); borde(c, 'rgba(56,9,11,.55)', 3); } for (const x of [-9, 9]) { c.beginPath(); c.moveTo(x, -27); c.lineTo(x, 6); borde(c, 'rgba(56,9,11,.4)', 3); }
    cap(c, C.marron, 0, 8, 37, 6, 2); jirones(c, 16, 17, f); brasaPecho(c, 6, -13, f);
    orbe(c, C.piel, 3, -36, 10.5); pol(c, C.oxido, [[-7, -35], [13, -34], [13, -24], [6, -14], [-3, -21]], { sombra: 1.4 }); pol(c, C.carbon, [[-9, -37], [-8, -46], [4, -50], [14, -43], [13, -40]]);
    barra(c, C.rojo, [16, -20], carga ? [9, -38] : [17, -4 + p * 2], 9); orbe(c, C.piel, ...(carga ? [8, -40] : [17, -2 + p * 2]), 4.5, 1.6); if (!carga) hacha(0.22 + p * 0.05);
  }),
  // Vino y oro: la campanera. Encapuchada, con la campana que no puede dejar de tocar.
  campanera: guardian(28, 0xb3214a, 0xffe07a, [3, -37], (c, f, carga, p) => {
    const q = Math.cos(fase(f)); piso(c, 24, 9, 15); c.translate(0, carga ? 0 : rebote(f) * 0.6);
    pol(c, C.vino, [[-24 - p, 15], [-15, -10], [-11, -30], [12, -30], [15, -10], [24 + p, 15], [12, 12 + q], [0, 16], [-12, 12 - q]]); pol(c, C.crema, [[-5, -26], [7, -26], [9, 11], [1, 14], [-7, 11]], { sombra: 1.2 }); jirones(c, 19, 21, f); brasaPecho(c, 2, -18, f);
    pol(c, C.vino, [[-13, -27], [-13, -42], [-4, -54], [9, -51], [16, -38], [14, -26], [2, -21]]); c.beginPath(); c.ellipse(4, -37, 8.5, 10, 0, 0, 7); c.fillStyle = '#16060e'; c.fill(); pol(c, C.piel, [[-1, -34], [10, -34], [8, -28], [1, -28]], { grosor: 1, luz: 0 });
    const [mx, my] = carga ? [27, -56] : [25, -14 + p * 1.5];
    barra(c, C.vino, [-12, -24], carga ? [-27, -40] : [-19, -7 - p * 2], 7); barra(c, C.vino, [12, -24], [mx, my], 7); orbe(c, C.piel, mx, my, 3.8, 1.5);
    c.save(); c.translate(mx, my); c.rotate(carga ? Math.sin(fase(f) * 2) * 0.6 : p * 0.14); if (carga) luz(c, 0, 12, 26, '255,220,120', 0.8); barra(c, C.marron, [0, 0], [0, 5], 3); pol(c, C.oro, [[-5, 5], [5, 5], [8, 17], [13, 24], [-13, 24], [-8, 17]]); orbe(c, C.bronce, 0, 26, 3.4, 1.4); c.restore();
  }),
  // Carbón y violeta: el farolero. Flaco y altísimo, con galera; su farol ya no alumbra: apaga.
  farolero: guardian(30, 0x905ce2, 0xc58bff, [4, -47], (c, f, carga, p) => {
    piso(c, 22, 8, 15); piernas(c, C.carbon, f, carga, 5, -4, 6, 19, 6); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, carga ? 0.1 : -0.02 + p * 0.03, 12);
    pol(c, C.carbon, [[-17 - p * 2, 9], [-11, -20], [-9, -38], [10, -38], [11, -20], [15 + p, 8], [5, 3], [-5, 9]]); pol(c, C.violeta, [[-3, -38], [6, -38], [4, -17], [0, -17]], { grosor: 1.2 }); jirones(c, 13, 24, f); brasaPecho(c, 1, -25, f, 11);
    barra(c, C.carbon, [-9, -33], [-16, -13 - p * 3], 6); orbe(c, C.piel, 2, -46, 7.5); pol(c, C.crema, [[2, -43], [12, -44], [15, -40], [8, -41], [3, -39]], { grosor: 1, luz: 0 });
    cap(c, C.carbon, 2, -49, 25, 4, 2); cap(c, C.carbon, 2, -52, 15, 15, 2); cap(c, C.violeta, 2, -52, 15, 3.5, 1, { grosor: 1 });
    const [x, y] = carga ? [28, -40] : [21, -20 + p * 1.5]; barra(c, C.carbon, [9, -33], [x, y], 6); orbe(c, C.piel, x, y, 3.4, 1.4); barra(c, C.marron, [x, y - 23], [x, 12], 3);
    c.save(); c.translate(x, y - 24); luz(c, 0, 7, carga ? 25 : 20, '160,90,255', carga ? 1 : 0.6); cap(c, C.carbon, 0, 17, 14, 4, 1); cap(c, C.malva, 0, 14, 10, 13, 2); pol(c, C.carbon, [[-8, 2], [0, -6], [8, 2]]); c.restore();
  }),
  // Acero: Yunque, el mellizo ancho. Delantal, casco sin cara y un mazo.
  yunque: guardian(30, 0x8098b5, 0xffa03a, [4, -30], (c, f, carga, p) => {
    piso(c, 30, 10, 15); piernas(c, C.carbon, f, carga, 11, 2, 5, 12, 11); c.translate(0, carga ? 3 : rebote(f)); inclinar(c, p * 0.05, 12);
    barra(c, C.acero, [-22, -18], carga ? [-29, -38] : [-30, 0 - p * 3], 12); orbe(c, C.carbon, ...(carga ? [-30, -41] : [-31, 4 - p * 3]), 7);
    pol(c, C.acero, [[-21, 8], [-28, -12], [-22, -27], [22, -27], [28, -12], [21, 8]]); pol(c, C.marron, [[-13, -16], [13, -16], [16, 11], [-16, 11]]); for (const l of [-1, 1]) { orbe(c, C.acero, l * 23, -21, 9); ojo(c, l * 23, -21, 2, C.oro[1]); } jirones(c, 21, 13, f); brasaPecho(c, 0, -5, f);
    cap(c, C.acero, 3, -20, 22, 20, 6); cap(c, C.carbon, 6, -27, 17, 5, 1, { luz: 0, grosor: 1 }); punta(c, C.naranja, 2, -39, -13, -8, 5, 0.4);
    const [x, y] = carga ? [27, -40] : [31, 0 + p * 3]; barra(c, C.acero, [22, -18], [x, y], 12); c.save(); c.translate(x, y); c.rotate(carga ? -0.5 : 0.35); barra(c, C.marron, [0, 8], [0, -17], 4.5); cap(c, C.carbon, 0, -15, 26, 14, 3); cap(c, C.oro, 0, -15, 5, 14, 1, { luz: 0, grosor: 1 }); c.restore(); orbe(c, C.carbon, x, y, 7);
  }),
  // Malva: Honda, la melliza flaca. No se arrima: revolea piedras.
  honda: guardian(24, 0xc353e6, 0xffa03a, [5, -33], (c, f, carga, p) => {
    piso(c, 18, 7, 14); piernas(c, C.carbon, f, carga, 5, -2, 7, 15, 6); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, carga ? -0.08 : 0.08 + p * 0.03, 12);
    punta(c, C.malva, -4, -24, -21, 9 - p * 4, 6, 0.3); barra(c, C.marron, [-8, -20], [-14, -5 - p * 3], 5); pol(c, C.malva, [[-12, 6], [-9, -24], [9, -24], [12, 6], [0, 10]]); cap(c, C.marron, 0, 2, 23, 5, 2); orbe(c, C.gris, -9, 4, 4.5, 1.4); jirones(c, 9, 15, f); brasaPecho(c, 2, -13, f, 11);
    orbe(c, C.piel, 3, -32, 8.5); pol(c, C.malva, [[-9, -28], [-8, -40], [2, -45], [12, -39], [12, -36], [-2, -35], [-3, -25]]); pol(c, C.carbon, [[-1, -30], [12, -30], [9, -24], [1, -24]], { grosor: 1, luz: 0 });
    const [x, y] = carga ? [12, -42] : [17, -9 + p * 2]; barra(c, C.marron, [8, -20], [x, y], 5); orbe(c, C.piel, x, y, 3.4, 1.4);
    const a = carga ? fase(f) : 1.5 + p * 0.3; const [hx, hy] = [x + Math.cos(a) * (carga ? 21 : 13), y + Math.sin(a) * (carga ? 7 : 13) - (carga ? 9 : 0)]; c.beginPath(); c.moveTo(x, y); c.lineTo(hx, hy); borde(c, C.marron[3], 3.4); borde(c, C.crema[2], 1.6); orbe(c, C.gris, hx, hy, 5.5);
  }),
  // Noche y oro: el Primer Cuidador. La corona son velas, y están todas apagadas.
  primero: guardian(34, 0xf2bf4a, 0xfff0a0, [4, -46], (c, f, carga, p) => {
    const q = Math.cos(fase(f)); piso(c, 32, 11, 15); c.translate(0, carga ? 0 : rebote(f) * 0.6);
    pol(c, C.noche, [[-31 - p, 15], [-21, -14], [-17, -36], [17, -36], [21, -14], [31 + p, 15], [17, 11 + q], [6, 16], [-6, 11 - q], [-17, 16]]); pol(c, C.azul, [[-9, -34], [10, -34], [14, 10], [2, 14], [-12, 10]]); for (const x of [-10, 11]) { c.beginPath(); c.moveTo(x, -34); c.lineTo(x * 1.35, 11); borde(c, C.oro[1], 2.6); } jirones(c, 26, 23, f); brasaPecho(c, 1, -8, f, 16);
    for (const l of [-1, 1]) pol(c, C.oro, [[l * 8, -38], [l * 24, -33], [l * 26, -24], [l * 12, -27]]);
    barra(c, C.noche, [-19, -28], carga ? [-30, -46] : [-26, -9 - p * 2], 8); orbe(c, C.piel, ...(carga ? [-31, -48] : [-27, -7 - p * 2]), 4.4, 1.6); if (!carga) for (const [x, y] of [[-30, 2], [-26, 4], [-23, 1]]) { barra(c, C.oro, [-27, -4 - p * 2], [x, y - p * 2], 1.6); }
    orbe(c, C.piel, 3, -45, 10); pol(c, C.perla, [[-7, -43], [14, -42], [14, -32], [6, -14], [1, -18], [-5, -30]], { sombra: 1.3 }); cap(c, C.oro, 3, -51, 23, 5, 1.5);
    for (const [x, h] of [[-6, 8], [0, 12], [6, 12], [12, 8]]) { cap(c, C.crema, x, -56, 4.6, h, 1, { grosor: 1.3 }); c.beginPath(); c.moveTo(x, -56 - h); c.quadraticCurveTo(x + 2 + p, -60 - h, x - 1, -64 - h); borde(c, 'rgba(190,190,205,.55)', 1.4); }
    const [x, y] = carga ? [30, -36] : [27, -12 + p * 1.5]; barra(c, C.noche, [19, -28], [x, y], 8); barra(c, C.marron, [x, y - 30], [x, 13], 3.6); if (carga) luz(c, x, y - 34, 20, '180,110,255', 1); for (const l of [-1, 1]) punta(c, C.oro, x + l * 2, y - 28, l * 7, -13, 3, l * 0.4); orbe(c, C.violeta, x, y - 34, 5); orbe(c, C.piel, x, y, 4.4, 1.6);
  }, { tam: 1.25 }),
});

Object.assign(CRIATURAS, semijefes({ fase, late, rebote, ojo, inclinar, guardian, piernas, jirones, brasaPecho }));

// El Dueño de la Noche: una capa hecha de cielo con estrellas, la luna rota de corona, y en el pecho el hueco donde tenía la brasa.
// Camina con las manos juntas delante de ese hueco, como quien todavía quiere calentárselas.
const CIELO = ['#7f9be0', '#26346e', '#141c44', '#04060f'];
CRIATURAS.dueno = guardian(38, 0x26346e, 0xcfe2ff, [4, -51], (c, f, carga, p) => {
  const q = Math.cos(fase(f)); piso(c, 40, 13, 14); if (!carga) c.translate(0, rebote(f) * 0.5);
  for (const l of [-1, 1]) punta(c, CIELO, l * 22, 4, l * 22 + p * 3, 9, 9, l * -0.3);
  pol(c, CIELO, [[-36 - p, 15], [-25, -14], [-21, -40], [-8, -52], [11, -52], [23, -40], [27, -14], [38 + p, 15], [24, 11 + q], [12, 17], [0, 12 - q], [-12, 17], [-24, 11 + q]]);
  for (let i = 0; i < 26; i++) { const [y, k] = [-42 + ((i * 37) % 54), (i * 0.618) % 1]; const x = (k * 2 - 1) * (17 + (y + 42) * 0.3) + 1; ojo(c, x, y, 0.6 + ((i * 7 + f) % 8) / 8, i % 4 ? '#dfe9ff' : '#ffe2a1'); }
  for (const l of [-1, 1]) pol(c, C.perla, [[l * 9, -45], [l * 24, -42], [l * 32, -49], [l * 28, -33], [l * 13, -36]]); // hombreras de luna
  c.beginPath(); c.ellipse(2, -24, 9.5, 11, 0, 0, 7); c.fillStyle = '#020309'; c.fill(); borde(c, '#8fb4ff', 1.8); luz(c, 2, -24, 21, '110,160,255', carga ? 1 : 0.45 + late(f) * 0.2);
  for (const l of [-1, 1]) { const [mx, my] = carga ? [l * 38, -62] : [2 + l * 7, -13 + p * l]; barra(c, CIELO, [l * 21, -37], carga ? [l * 32, -44] : [l * 23, -18], 8); barra(c, CIELO, carga ? [l * 32, -44] : [l * 23, -18], [mx, my], 7); orbe(c, C.perla, mx, my, 4.6, 1.6); if (carga) luz(c, mx, my, 15, '150,190,255', 1); }
  orbe(c, CIELO, 2, -52, 12.5); c.beginPath(); c.ellipse(4, -51, 8.5, 9.5, 0, 0, 7); c.fillStyle = '#03050e'; c.fill();
  c.beginPath(); c.arc(2, -66, 13, Math.PI * 0.02, Math.PI * 0.98); c.quadraticCurveTo(2, -57, 15, -66); c.closePath(); c.fillStyle = C.perla[1]; c.fill(); borde(c, C.perla[3], 1.6); // la luna, partida y dada vuelta
  c.beginPath(); c.moveTo(1, -53); c.lineTo(4, -57); c.lineTo(2, -60); borde(c, C.perla[3], 1.4);
}, { tam: 1.75, zancada: 1.5 });

// La Llavera: vieja y encorvada, con el manto gris de quienes cuidaban la cárcel, un manojo enorme de llaves y un farol que hace años no prende.
CRIATURAS.llavera = { r: 15, color: 0xc9b48a, ojos: 0x20120a, mirada: [6, -17], zancada: 0.7, pintar(c, f, pose = 'paso') {
  const p = pose === 'paso' ? paso(f) : 0; const baja = pose === 'agachada' ? 8 : 0; const prendida = pose === 'prendida';
  piso(c, 14, 5.5, 13); if (!baja) { pierna(c, C.marron, -3, 5, f, 0, 2.6, 7, 4.5); pierna(c, C.marron, 4, 5, f, Math.PI, 2.6, 7, 4.5); }
  c.translate(0, baja + rebote(f) * 0.4); inclinar(c, 0.1 + p * 0.03);
  if (!baja) { barra(c, C.marron, [15, -14 + p], [16, 13], 2.8); } // el bastón
  pol(c, C.gris, [[-12 - p, 10 - baja * 0.4], [-10, -7], [-5, -16], [5, -16], [9, -6], [11 + p, 10 - baja * 0.4], [3, 12 - baja * 0.4], [-5, 11 - baja * 0.4]]); pol(c, C.vino, [[-6, -14], [7, -13], [9, -9], [0, -7], [-8, -9]], { grosor: 1.2 });
  c.save(); c.translate(-6, -1); c.rotate(p * 0.12); c.beginPath(); c.arc(0, 4, 5.5, 0, 7); borde(c, C.bronce[3], 4); borde(c, C.oro[1], 2); // el manojo
  for (const [a, l] of [[0.5, 10], [1.1, 13], [1.7, 11], [2.4, 12]]) { const [x, y] = [Math.cos(a) * 5.5, 4 + Math.sin(a) * 5.5]; barra(c, C.oro, [x, y], [x + Math.cos(a) * l * 0.35, y + l], 2); barra(c, C.oro, [x + Math.cos(a) * l * 0.35, y + l - 1], [x + Math.cos(a) * l * 0.35 + 3, y + l - 1], 1.6); }
  c.restore();
  orbe(c, C.piel, 4, -18, 6.6, 1.6); pol(c, C.gris, [[-7, -13], [-7, -24], [0, -29], [8, -27], [10, -22], [3, -23], [-1, -17], [0, -12]]); pol(c, C.crema, [[6, -25], [10, -22], [8, -19], [5, -22]], { grosor: 0.8, luz: 0 }); // la capucha y un mechón blanco
  for (const x of [4.5, 8]) { c.beginPath(); if (baja) { c.moveTo(x - 1.4, -18); c.lineTo(x + 1.4, -18); } else c.arc(x, -18, 1.3, Math.PI, 0); borde(c, C.piel[3], 1.4); } // casi no ve
  if (baja) { for (const l of [-1, 1]) barra(c, C.gris, [l * 8, -9], [l * 5 + 3, -21], 4.6); return; } // se tapa la cabeza
  barra(c, C.gris, [6, -10], [14, -7 + p], 4.6); orbe(c, C.piel, 14.5, -7 + p, 2.6, 1.3);
  if (prendida) luz(c, 18, -3, 24, '255,160,60', 0.9);
  cap(c, C.carbon, 18, 5, 9, 2.5, 1); cap(c, prendida ? C.fuego : C.carbon, 18, 3, 6.5, 8, 1.5); pol(c, C.carbon, [[13, -5], [18, -10], [23, -5]]);
} };

const GRADO = [C.marron, C.gris, C.acero, C.violeta, C.oro, C.azul, C.limon, C.rosa];
// Cada arma en la mano: el puño en (0, 0) y la punta hacia arriba. `s`: cuánto la alarga la evolución.
const ARMA = {
  ...ARMAS_MANO,
  espada(c, T, s) { pol(c, T, [[-2.8, -3], [-2.8, -21 - s], [0, -26 - s], [2.8, -21 - s], [2.8, -3]], { sombra: 0.5, luz: 0 }); cap(c, C.oro, 0, 0, 11, 4, 1); barra(c, C.marron, [0, 1], [0, 5], 2.5); },
  daga(c, T, s) { pol(c, T, [[-3, -3], [-3, -10 - s], [1, -16 - s], [3, -9], [3, -3]], { sombra: 0.5, luz: 0 }); cap(c, C.oro, 0, 0, 9, 3.5, 1); barra(c, C.marron, [0, 1], [0, 5], 2.5); },
  hacha(c, T, s) { barra(c, C.marron, [0, 7], [0, -23 - s], 2.6); pol(c, T, [[1, -22 - s], [8, -27 - s], [12, -18 - s], [8, -9 - s], [1, -14 - s]], { sombra: 0.6, luz: 0 }); punta(c, T, -1, -18 - s, -7, 0, 3); },
  pica(c, T, s) { barra(c, C.marron, [0, 12], [0, -26 - s], 2.2); pol(c, T, [[-3.5, -26 - s], [0, -39 - s], [3.5, -26 - s], [0, -22 - s]], { sombra: 0.5, luz: 0 }); },
  mazo(c, T, s) { barra(c, C.marron, [0, 7], [0, -16 - s], 3); cap(c, T, 0, -21 - s, 18, 12, 2); cap(c, C.oro, 0, -21 - s, 4, 13, 1, { luz: 0 }); },
  arco(c, T, s) { c.beginPath(); c.moveTo(-3, -19 - s); c.lineTo(-3, 17 + s); borde(c, '#fff6dd', 1); c.beginPath(); c.moveTo(-3, -19 - s); c.quadraticCurveTo(15, -1, -3, 17 + s); borde(c, T[3], 6); borde(c, T[1], 3.2); cap(c, C.marron, 6, -1, 4.500, 8, 1); },
};
// Capa y ropa de cada evolución.
const TRAJE = [[null, C.marron], [C.rojo, C.marron], [C.azul, C.acero], [C.noche, C.violeta], [C.naranja, C.oro]];

const APUNTA = { baston: 1, vara: 1, cetro: 1 }; // no cortan: se inclinan hacia el blanco
// Las hebillas y los bordes de la ropa de clase, según la evolución.
const RIBETE = [C.marron, C.bronce, C.acero, C.violeta, C.oro];

/** d: lo de comoSeVe (heroe.js): { etapa, clase, arma, armadura, vocacion, sexo, mano… } con qué arma lleva y los grados de lo que lleva (0 = nada). `pose`: 'paso', 'golpe' o 'atado'. */
export function pintarHeroe(c, d, f, pose = 'paso') {
  const p = pose === 'paso' ? paso(f) : 0; const t = TRAJES[d.traje]; const suyo = CLASE_MAPA[d.vocacion]; const E = t ? C[t.ropa] : RIBETE[d.etapa]; const [capa, ropa] = t ? [C[t.capa], C[t.ropa]] : suyo ? [suyo.tela, C.marron] : TRAJE[d.etapa]; const tira = d.clase === 'arco' || d.clase === 'arcoCorto' || d.clase === 'arcoLargo'; const cuerpo = d.armadura ? GRADO[d.armadura - 1] : ropa; const hoja = d.arma ? GRADO[d.arma - 1] : C.gris;
  if (pose !== 'vuelo') piso(c, 13, 5.5, 14); if (d.etapa === 4) luz(c, 0, -10, 32, '255,170,60', 0.35);
  if (pose === 'atado') barra(c, C.marron, [-1, 14], [-1, -30], 6);
  if (suyo) suyo.atras(c, d, capa, E, p);
  else if (capa) pol(c, capa, [[-6, -12], [-15 - Math.abs(p) * 2, 11], [-8, 13], [1, 9], [5, -12]]);
  if (pose === 'paso') { pierna(c, C.carbon, -4, 5, f, Math.PI, 4.5, 8, 5.5); pierna(c, C.carbon, 4, 5, f, 0, 4.5, 8, 5.5); c.translate(0, rebote(f)); } else { pata(c, C.carbon, -4, 5, 0, 8, 5.5); pata(c, C.carbon, 4, 5, 0, 8, 5.5); }
  const arma = () => { if (pose === 'atado') return; c.save(); c.translate(10, -3); c.rotate(pose === 'golpe' ? (tira ? 0 : d.clase in APUNTA ? 0.6 : 1.35) : 0.25 + p * 0.08); ARMA[d.clase ?? 'espada'](c, hoja, d.etapa * 1.5); c.restore(); };
  if (pose !== 'golpe') arma();
  cap(c, cuerpo, 0, 7, 18, 20, 5); cap(c, C.carbon, 0, 4, 18, 4, 1, { luz: 0, sombra: 2, grosor: 1 }); if (d.armadura) for (const l of [-1, 1]) orbe(c, cuerpo, l * 9, -10, 4.500);
  if (suyo) return vestido();
  // Con capucha la cara asoma adentro; sin ella, lleva el pelo corto.
  if (d.etapa >= 2) { orbe(c, capa, 0, -20, 11); orbe(c, C.piel, 4, -18, 7, 1.500); } else orbe(c, C.piel, 1, -19, 9);
  if (d.etapa < 2) { c.beginPath(); c.arc(1, -20, 9.500, Math.PI * 0.95, Math.PI * 1.95); c.quadraticCurveTo(3, -22, -8, -17); c.closePath(); c.fillStyle = C.marron[2]; c.fill(); borde(c, C.marron[3], 1.800); }
  if (d.etapa === 4) pol(c, C.oro, [[-8, -27], [-9, -37], [-3, -32], [1, -40], [5, -32], [10, -36], [9, -27]]);
  if (pose === 'atado') return atado();
  function atado() { for (const x of [2, 7]) { c.beginPath(); c.moveTo(x - 1.500, -18); c.lineTo(x + 1.500, -18); borde(c, C.piel[3], 1.500); } for (const y of [-6, 0]) { c.beginPath(); c.moveTo(-10, y); c.lineTo(10, y); borde(c, C.crema[3], 4.500); borde(c, C.crema[1], 2.600); } }
  for (const x of [3, 7.500]) ojo(c, x, -18, 1.500, d.etapa >= 3 ? '#ffffff' : '#20120a');
  if (d.mano === 'escudo') escudo();
  if (pose === 'golpe') arma();
  function escudo() { const E = d.etapa >= 4 ? C.oro : d.etapa >= 2 ? C.gris : C.marron; pol(c, E, [[-15, -8], [-8, -10], [-1, -8], [-2, 3], [-8, 9], [-14, 3]]); cris(c, d.etapa >= 3 ? C.violeta : C.fuego, -8, 4, 6, 10); }
  /** Con clase: el cuerpo, la otra mano y la cabeza son los suyos. */
  function vestido() {
    suyo.cuerpo(c, d, E, p); suyo.cabeza(c, d, capa, E, p); if (pose === 'atado') return atado();
    for (const x of [3.5, 8]) { ojo(c, x, -18, 1.5, d.etapa >= 3 ? '#ffffff' : '#20120a'); if (d.sexo === 'ella') { c.beginPath(); c.moveTo(x - 1.6, -20); c.lineTo(x + 2, -20.6); borde(c, '#20120a', 1.1); } }
    if (d.mano === 'escudo') escudo(); else { orbe(c, C.marron, -9, -1, 2.8, 1.2); suyo.otra(c, d); }
    if (pose === 'golpe') arma();
  }
}

/** Alas de ceniza y brasa. `f`: -1 plegadas; de 0 a 3, el aleteo. */
export function pintarAlas(c, f) {
  const abre = f < 0 ? 0 : [1, 0.55, 0.1, 0.55][f];
  for (const l of [-1, 1]) {
    const pluma = (T, largo, sube, grosor) => punta(c, T, l * 5, -10, l * largo, sube, grosor, l * -0.25);
    if (f < 0) { pluma(C.carbon, 11, 16, 5); pluma(C.fuego, 8, 11, 3); continue; }
    const alza = -26 * abre + 9 * (1 - abre);
    pluma(C.carbon, 24, alza + 24, 5); pluma(C.carbon, 31, alza + 14, 5.5); pluma(C.carbon, 36, alza, 6.5);
    pluma(C.fuego, 25, alza * 0.8 + 11, 3.5); pluma(C.fuego, 28, alza * 0.85, 4);
  }
}

/** El zorro de fuego. `pose`: 'paso' o 'sentado'. */
export function pintarZorro(c, f, pose, pelaje) {
  const { pelo, llama } = PELAJES[pelaje] ?? { pelo: 'naranja', llama: 'fuego' };
  const p = paso(f); const T = C[pelo]; piso(c, 13, 4.500, 12); luz(c, -2, -2, 24, '255,140,40', 0.350);
  const cola = (dx, dy) => { punta(c, T, -8, 1, dx, dy, 6, 0.450); punta(c, C[llama], -8 + dx * 0.450, 1 + dy * 0.550, dx * 0.550, dy * 0.450, 4, 0.350); };
  if (pose === 'sentado') { cola(-10, -17 + p * 1.500); pol(c, T, [[-9, 12], [-6, -4], [4, -7], [8, 12]]); }
  else { cola(-17, -9 + p * 3); for (const [x, d] of [[-7, 0], [-4, 0.5], [6, 2.6], [9, 3.1]]) pierna(c, C.carbon, x, 4, f, d, 6, 7, 3); c.translate(0, rebote(f)); cap(c, T, 0, 6, 22, 11, 5); }
  const [x, y] = pose === 'sentado' ? [5, -11] : [11, -7]; for (const dx of [-5, 3]) punta(c, T, x + dx, y - 4, dx * 0.300, -11, 3.500); pol(c, T, [[x - 8, y - 5], [x + 6, y - 6], [x + 14, y + 3], [x + 4, y + 7], [x - 7, y + 4]], { sombra: 2 }); pol(c, C.crema, [[x + 4, y + 1], [x + 14, y + 3], [x + 4, y + 7], [x - 3, y + 5]], { luz: 0, sombra: 2, grosor: 1.200 }); ojo(c, x + 3, y - 1, 1.600, '#20120a'); ojo(c, x + 13.500, y + 3, 1.700, '#20120a');
}
