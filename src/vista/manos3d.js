// Lo que el héroe tiene en las manos, visto con sus ojos: guantes, las armas, el escudo y el grimorio.
// Hacia +x es adelante, `y` es arriba y +z es la derecha. El puño agarra el mango en y = 0.1.
import { color, tono } from './malla.js';
import { C } from './plano.js';

const ORO = C.oro[1];
const MADERA = '#5b3b24';
const CUERO = '#3a312d';
const FIERRO = '#59606a';
const ACERO = '#b9c3cc';
const mezcla = (a, b, f) => [16, 8, 0].reduce((s, k) => s | (Math.round(((color(a) >> k) & 255) * (1 - f) + ((color(b) >> k) & 255) * f) << k), 0);
/** Tubo que pasa por varios puntos, con las uniones redondeadas. */
const tubo = (m, puntos, radios, tinte) => puntos.forEach((p, i) => {
  m.bola(...p, radios[i], tinte, 9);
  if (i) m.rollo(puntos[i - 1], p, radios[i - 1], radios[i], tinte, null, 12);
});
const anillo = (m, y, r, alto, tinte) => m.rollo([0, y, 0], [0, y + alto, 0], r, r, tinte, tono(tinte, 0.8), 12);

/** Hoja de metal con filo: un contorno en [y, z] que se afina hacia el borde. El centro es más oscuro que el filo. */
function hoja(m, puntos, grosor, tinte, angosta = 0.45, corta = 0.93) {
  const [cy, cz] = [0, 1].map((k) => puntos.reduce((s, p) => s + p[k], 0) / puntos.length);
  const centro = [0, cy, cz];
  for (const l of [-1, 1]) {
    const dentro = puntos.map(([y, z]) => [l * grosor, cy + (y - cy) * corta, cz + (z - cz) * angosta]);
    m.cara(dentro, tono(tinte, 0.72), centro);
    puntos.forEach(([y, z], i) => {
      const j = (i + 1) % puntos.length;
      m.cara([[0, y, z], [0, ...puntos[j]], dentro[j], dentro[i]], tono(tinte, i % 2 ? 1.22 : 1.08), centro);
    });
  }
}

/** Mango con su cuero enroscado. */
function mango(m, desde, hasta, r) {
  m.rollo([0, desde, 0], [0, hasta, 0], r, r, MADERA, undefined, 12);
  for (let y = -0.02; y < 0.21; y += 0.032) anillo(m, y, r + 0.005, 0.022, CUERO);
}

// Arco recurvo, fino: palas redondas de madera oscura que se afinan, puntas de cuerno y empuñadura de cuero.
// Visto desde atrás queda de canto, así casi no tapa. La cuerda y la flecha van aparte, porque se mueven.
// `alto`: cuánto miden las palas; `comba`: cuánto se curvan.
const MEDIDA_ARCO = { arco: { alto: 1, comba: 1, grueso: 1.55 }, arcoCorto: { alto: 0.72, comba: 1.25, grueso: 1.7 }, arcoLargo: { alto: 1.28, comba: 0.8, grueso: 1.6 } }; // gruesos: finos se perdían contra el paisaje
const arcoDe = (cual) => (m, t) => {
  const { alto, comba, grueso } = MEDIDA_ARCO[cual];
  const [madera, cuerno] = [mezcla('#8a3f1c', t, 0.22), mezcla('#ffe9bd', t, 0.2)]; // madera rojiza y puntas claras: se tiene que ver de noche y en el desierto
  // Por dónde pasa cada pala, desde la empuñadura hasta la punta, y su grosor.
  const curva = [[0.03, 0.12, 0.046], [0.048, 0.24, 0.043], [0.01, 0.4, 0.037], [-0.082, 0.55, 0.031], [-0.176, 0.67, 0.025], [-0.2, 0.76, 0.02], [-0.14, 0.86, 0.014]];
  for (const l of [-1, 1]) {
    const puntos = curva.map(([x, y, r]) => [[x * comba, 0.1 + y * alto * l, 0], r * grueso]);
    puntos.forEach(([p, r], i) => {
      const tinte = i >= 5 ? cuerno : tono(madera, i % 2 ? 1.2 : 1);
      m.bola(...p, r, tinte, 7);
      if (i) m.rollo(puntos[i - 1][0], p, puntos[i - 1][1], r, tinte, null, 8);
    });
    for (const i of [1, 4]) m.bola(...puntos[i][0], puntos[i][1] + 0.007, ORO, 7, 0.55); // dos anillos de metal
  }
  m.rollo([0.03, -0.045, 0], [0.03, 0.245, 0], 0.048, 0.048, CUERO, undefined, 8);
  for (let y = -0.03; y < 0.23; y += 0.045) m.rollo([0.03, y, 0], [0.03, y + 0.02, 0], 0.053, 0.053, '#4d3a2e', undefined, 8);
  m.caja(0.045, 0.235, 0, 0.08, 0.028, 0.07, mezcla(FIERRO, t, 0.4)); // donde apoya la flecha
};

export const ARMAS_3D = {
  espada(m, t) {
    mango(m, -0.05, 0.24, 0.025);
    m.bola(0, -0.075, 0, 0.042, ORO, 9); m.bola(0, -0.075, 0, 0.026, t, 9, 1.75);
    tubo(m, [[0, 0.285, -0.17], [0, 0.25, -0.08], [0, 0.245, 0], [0, 0.25, 0.08], [0, 0.285, 0.17]], [0.026, 0.019, 0.03, 0.019, 0.026], ORO);
    hoja(m, [[0.26, -0.052], [0.92, -0.038], [1.1, 0], [0.92, 0.038], [0.26, 0.052]], 0.014, t);
    m.rollo([0, 0.27, 0], [0, 0.72, 0], 0.017, 0.012, tono(t, 0.5), null, 6);
  },
  daga(m, t) {
    mango(m, -0.04, 0.22, 0.024);
    m.bola(0, -0.06, 0, 0.034, ORO, 9);
    tubo(m, [[0, 0.215, -0.1], [0, 0.235, 0], [0, 0.215, 0.1]], [0.018, 0.028, 0.018], ORO);
    hoja(m, [[0.25, -0.05], [0.46, -0.066], [0.72, 0.012], [0.5, 0.044], [0.25, 0.04]], 0.013, t);
  },
  hacha(m, t) {
    mango(m, -0.14, 0.98, 0.027);
    m.bola(0, -0.15, 0, 0.036, FIERRO, 9);
    m.rollo([0, 0.7, 0], [0, 0.9, 0], 0.048, 0.048, FIERRO, undefined, 12);
    for (const y of [0.69, 0.88]) anillo(m, y, 0.054, 0.028, ORO);
    hoja(m, [[0.74, -0.03], [0.55, -0.25], [0.66, -0.335], [0.8, -0.365], [0.94, -0.335], [1.05, -0.25], [0.86, -0.03]], 0.028, t, 0.66, 0.66);
    hoja(m, [[0.75, 0.03], [0.8, 0.2], [0.85, 0.03]], 0.024, FIERRO, 0.6, 0.6);
    m.cristal(0, 0.97, 0, 0.03, 0.12, t);
  },
  pica(m, t) {
    mango(m, -0.5, 1.08, 0.022);
    for (const y of [0.98, 1.04]) anillo(m, y, 0.033, 0.03, ORO);
    m.rollo([0, 1.05, 0], [0, 1.15, 0], 0.03, 0.022, FIERRO);
    hoja(m, [[1.12, 0], [1.2, -0.075], [1.5, 0], [1.2, 0.075]], 0.02, t, 0.4, 0.8);
    for (const l of [-1, 1]) hoja(m, [[1.09, 0], [1.13, l * 0.15], [1.02, l * 0.09]], 0.012, t, 0.7, 0.7);
  },
  mazo(m, t) {
    mango(m, -0.14, 0.72, 0.029);
    m.bola(0, -0.15, 0, 0.04, ORO, 9);
    m.rollo([0, 0.8, -0.2], [0, 0.8, 0.2], 0.115, 0.115, mezcla(t, FIERRO, 0.5), undefined, 8);
    for (const l of [-1, 1]) {
      m.rollo([0, 0.8, l * 0.17], [0, 0.8, l * 0.235], 0.14, 0.125, t, undefined, 8);
      m.rollo([0, 0.8, l * 0.08], [0, 0.8, l * 0.1], 0.122, 0.122, ORO, undefined, 8);
    }
    m.cristal(0, 0.89, 0, 0.045, 0.13, t);
  },
  sable(m, t) {
    mango(m, -0.04, 0.23, 0.024);
    m.bola(0, -0.065, 0, 0.036, ORO, 9);
    tubo(m, [[0, 0.25, -0.1], [0, 0.245, 0], [0, 0.25, 0.09]], [0.02, 0.028, 0.02], ORO);
    tubo(m, [[0, 0.25, -0.1], [0, 0.17, -0.15], [0, 0.05, -0.14], [0, -0.05, -0.05]], [0.018, 0.017, 0.017, 0.018], ORO); // el guardamano
    hoja(m, [[0.26, -0.045], [0.55, -0.075], [0.82, -0.03], [1.06, 0.13], [0.86, 0.075], [0.6, 0.035], [0.26, 0.04]], 0.013, t, 0.5, 0.94);
    m.rollo([0, 0.27, 0.014], [0, 0.6, -0.004], 0.011, 0.009, tono(t, 0.5), null, 6);
  },
  espadon(m, t) {
    mango(m, -0.22, 0.26, 0.029);
    m.bola(0, -0.25, 0, 0.05, ORO, 9); m.cristal(0, -0.34, 0, 0.035, 0.08, t);
    tubo(m, [[0, 0.27, -0.27], [0, 0.29, -0.12], [0, 0.29, 0], [0, 0.29, 0.12], [0, 0.27, 0.27]], [0.034, 0.024, 0.042, 0.024, 0.034], ORO);
    m.bola(0.03, 0.29, 0, 0.04, t, 8);
    hoja(m, [[0.31, -0.06], [0.44, -0.12], [0.5, -0.078], [1.22, -0.07], [1.42, 0], [1.22, 0.07], [0.5, 0.078], [0.44, 0.12], [0.31, 0.06]], 0.022, t, 0.5, 0.95);
    m.rollo([0, 0.33, 0], [0, 1.02, 0], 0.028, 0.018, tono(t, 0.45), null, 6);
  },
  baston(m, t) {
    m.rollo([0, -0.7, 0], [0.012, 0.3, 0], 0.021, 0.026, MADERA, undefined, 9); m.rollo([0.012, 0.3, 0], [-0.01, 0.92, 0], 0.026, 0.03, MADERA, undefined, 9);
    for (let y = -0.02; y < 0.21; y += 0.032) anillo(m, y, 0.031, 0.022, CUERO); for (const y of [0.42, 0.84]) anillo(m, y, 0.037, 0.03, ORO); for (const [y, z] of [[0.55, 0.02], [0.68, -0.022]]) m.bola(0.01, y, z, 0.022, tono(MADERA, 0.8), 7);
    tubo(m, [[-0.01, 0.92, 0], [-0.01, 1.02, -0.1], [-0.01, 1.16, -0.13], [-0.01, 1.27, -0.05], [-0.01, 1.27, 0.07], [-0.01, 1.18, 0.13], [-0.01, 1.1, 0.1]], [0.031, 0.029, 0.026, 0.023, 0.019, 0.015, 0.01], tono(MADERA, 1.1)); // la rama que abraza la piedra
    m.cristal(-0.01, 1.02, 0, 0.062, 0.2, t); m.cristal(0.03, 0.94, 0.03, 0.025, 0.09, mezcla(t, '#ffffff', 0.4));
  },
  vara(m, t) {
    mango(m, -0.05, 0.22, 0.022); m.bola(0, -0.07, 0, 0.032, ORO, 9); anillo(m, 0.22, 0.03, 0.03, ORO);
    m.rollo([0, 0.24, 0], [0, 0.72, 0], 0.019, 0.011, tono(MADERA, 1.25), undefined, 9);
    for (let i = 0; i < 14; i++) { const [a, b] = [i * 0.75, (i + 1) * 0.75]; const p = (g, k) => [Math.cos(g) * 0.021, 0.26 + k * 0.03, Math.sin(g) * 0.021]; m.rollo(p(a, i), p(b, i + 1), 0.006, 0.006, ORO, null, 5); }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; m.viga([0, 0.8, 0], [0, 0.8 + Math.sin(a) * 0.13, Math.cos(a) * 0.13], 0.06, t, 0.004); } m.bola(0, 0.8, 0, 0.036, mezcla(t, '#ffffff', 0.6), 9);
  },
  cetro(m, t) {
    m.rollo([0, -0.36, 0], [0, 0.72, 0], 0.024, 0.028, mezcla(FIERRO, t, 0.45), undefined, 10); m.cristal(0, -0.46, 0, 0.035, 0.1, t);
    for (let y = -0.02; y < 0.21; y += 0.032) anillo(m, y, 0.033, 0.022, CUERO); for (const y of [0.32, 0.5, 0.68]) anillo(m, y, 0.042, 0.032, ORO);
    m.rollo([0, 0.7, 0], [0, 0.78, 0], 0.035, 0.075, ORO, undefined, 10); m.bola(0, 0.89, 0, 0.088, t, 11);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; const p = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; tubo(m, [p(0.05, 0.76), p(0.13, 0.86), p(0.125, 0.98), p(0.06, 1.1)], [0.022, 0.02, 0.016, 0.006], ORO); }
    m.cristal(0, 0.99, 0, 0.032, 0.14, mezcla(t, '#ffffff', 0.45));
  },
  arco: arcoDe('arco'),
  arcoCorto: arcoDe('arcoCorto'),
  arcoLargo: arcoDe('arcoLargo'),
};

/** La flecha: la punta en el origen, y el resto hacia atrás. Es la misma puesta en la cuerda y volando. */
export function FLECHA_3D(m, t) {
  // Gruesa, con una punta grande al rojo y plumas anchas: fina y pálida no se veía, y un tiro que no se ve parece un tiro flojo.
  const filo = mezcla('#ffe2a1', t, 0.3);
  m.rollo([-LARGO_FLECHA, 0, 0], [-0.14, 0, 0], 0.024, 0.024, '#e07a2c', undefined, 8);
  for (const giro of [0, 1]) { // punta de cuatro filos
    const p = (x, r) => (giro ? [x, 0, r] : [x, r, 0]);
    for (const l of [-1, 1]) m.cara([[0, 0, 0], p(-0.21, 0.09), p(-0.15, 0), p(-0.21, -0.09)], tono(filo, l > 0 ? 1.1 : 0.85), giro ? [-0.05, l, 0] : [-0.05, 0, l]);
  }
  m.rollo([-0.19, 0, 0], [-0.13, 0, 0], 0.034, 0.028, ORO, undefined, 8);
  for (const a of [Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83]) {
    const [y, z] = [Math.sin(a), Math.cos(a)];
    for (const l of [-1, 1]) m.cara([[-LARGO_FLECHA + 0.3, 0, 0], [-LARGO_FLECHA + 0.22, y * 0.09, z * 0.09], [-LARGO_FLECHA + 0.02, y * 0.1, z * 0.1], [-LARGO_FLECHA + 0.06, 0, 0]], '#ff5a2a', [-LARGO_FLECHA, z * l * 9, -y * l * 9]);
  }
}
export const LARGO_FLECHA = 1.14;
/** Dónde se ata la cuerda en cada punta de cada arco. */
export const PUNTAS_ARCO = Object.fromEntries(Object.entries(MEDIDA_ARCO).map(([cual, { alto, comba }]) => [cual, [1, -1].map((l) => [-0.2 * comba, 0.1 + 0.76 * alto * l, 0])]));
/** De dónde sale la chispa en cada bastón: su altura desde el puño. */
export const PUNTA_BASTON = { baston: 1.14, vara: 0.8, cetro: 0.95 };

/**
 * Guantelete cerrado sobre el mango, de caras planas como el resto del mundo. `l`: 1 la mano derecha, -1 la izquierda.
 * Es de cuero; el grado se ve en la guarda de los nudillos y en el puño.
 */
export function MANO_3D(m, l, { placa }) {
  const p = (x, y, z) => [x, y, z * l];
  const cuero = mezcla(CUERO, placa, 0.1);
  const [claro, oscuro] = [tono(cuero, 1.3), tono(cuero, 0.82)];
  // El dorso: un bloque que se afina hacia la muñeca.
  const dorso = (y, de, a) => [p(-0.15, y + 0.012, 0.028), p(0.004, y, 0.034), p(0.004, y, a), p(-0.15, y + 0.012, de)];
  m.prisma(dorso(-0.012, 0.078, 0.09), dorso(0.196, 0.078, 0.09), cuero, claro);
  // Cuatro dedos que envuelven el mango: tres falanges cada uno.
  for (let k = 0; k < 4; k++) {
    const y = 0.014 + k * 0.05;
    const g = [0.045, 0.049, 0.049, 0.043][k];
    const tinte = k % 2 ? claro : cuero;
    const [a, b, c, d] = [p(-0.005, y, 0.066), p(0.064, y - 0.004, 0.056), p(0.068, y - 0.008, -0.024), p(0.014, y - 0.01, -0.052)];
    m.viga(a, b, g, tinte); m.viga(b, c, g * 0.93, tono(tinte, 0.9)); m.viga(c, d, g * 0.86, oscuro, g * 0.55);
  }
  // La guarda de los nudillos, del color del grado.
  const guarda = (y) => [p(-0.03, y, 0.088), p(0.04, y, 0.082), p(0.044, y, 0.1), p(-0.03, y, 0.106)];
  m.prisma(guarda(-0.016), guarda(0.208), placa, tono(placa, 1.2));
  // El pulgar, por arriba.
  m.viga(p(-0.115, 0.125, 0.02), p(-0.04, 0.186, -0.034), 0.056, claro);
  m.viga(p(-0.04, 0.186, -0.034), p(0.036, 0.166, -0.06), 0.05, cuero, 0.03);
  m.rollo(p(-0.13, 0.08, 0.05), p(...MUNECA), 0.062, 0.066, oscuro, undefined, 8);
}

/** Dónde nace el antebrazo en la mano derecha; en la izquierda, con z al revés. */
export const MUNECA = [-0.16, 0.07, 0.046];

/** Puño del guante, brazal con dos correas y manga: sale de la muñeca hacia -z, y se apunta al codo en cada cuadro. */
export function BRAZO_3D(m, { placa, manga }) {
  const tramo = (a, b, ra, rb, tinte) => m.rollo([0, 0, -a], [0, 0, -b], ra, rb, tinte, undefined, 8);
  tramo(-0.02, 0.09, 0.062, 0.08, mezcla(CUERO, placa, 0.1));
  tramo(0.09, 0.4, 0.074, 0.09, mezcla(FIERRO, placa, 0.22));
  for (const z of [0.17, 0.3]) tramo(z, z + 0.03, 0.084 + z * 0.04, 0.085 + z * 0.04, CUERO);
  tramo(0.4, 0.425, 0.097, 0.099, tono(placa, 0.8));
  tramo(0.425, 1.6, 0.088, 0.15, manga);
}

const RADIO = 0.4;
/** Escudo redondo y combado: gajos de color, aro de metal con remaches y una brasa en el centro. Atrás, tablas y la manija. */
export function ESCUDO_3D(m, t) {
  const n = 32;
  const fondo = (r) => 0.1 * (1 - (r / RADIO) ** 2);
  const p = (i, r, x = fondo(r)) => { const a = ((i % n) / n) * Math.PI * 2; return [x, Math.sin(a) * r, Math.cos(a) * r]; };
  const radios = [0.1, 0.2, 0.3, RADIO];
  const [claro, oscuro] = [mezcla(t, '#3a2a22', 0.18), mezcla(t, '#1d1a20', 0.72)];
  for (let i = 0; i < n; i++) for (let k = 1; k < radios.length; k++) {
    const normal = (j, r) => { const [, y, z] = p(j, 1, 0); const s = r / RADIO * 0.45; const g = Math.hypot(1, s); return [1 / g, (y * s) / g, (z * s) / g]; };
    const [r, q] = [radios[k - 1], radios[k]];
    const tinte = Math.floor(i / 4) % 2 ? claro : oscuro;
    m.tri(p(i, r), p(i + 1, r), p(i + 1, q), tinte, [-1, 0, 0], [normal(i, r), normal(i + 1, r), normal(i + 1, q)]);
    m.tri(p(i, r), p(i + 1, q), p(i, q), tinte, [-1, 0, 0], [normal(i, r), normal(i + 1, q), normal(i, q)]);
  }
  // Aro grueso, con remaches, y ocho nervios que siguen la curva.
  for (let i = 0; i < n; i++) m.rollo(p(i, RADIO, 0), p(i + 1, RADIO, 0), 0.03, 0.03, tono(t, i % 4 ? 0.95 : 0.7), null, 8);
  for (let i = 0; i < n; i += 4) {
    m.rollo(p(i, 0.12), p(i, 0.26), 0.011, 0.011, ORO, null, 6); m.rollo(p(i, 0.26), p(i, RADIO, 0.012), 0.011, 0.011, ORO, null, 6);
    m.bola(...p(i + 2, RADIO - 0.055, fondo(RADIO - 0.055) + 0.004), 0.016, ORO, 7);
  }
  // Centro.
  m.rollo([0.07, 0, 0], [0.12, 0, 0], 0.13, 0.115, ACERO, undefined, 20);
  m.rollo([0.115, 0, 0], [0.135, 0, 0], 0.095, 0.085, ORO, undefined, 20);
  m.bola(0.13, 0, 0, 0.062, C.fuego[1], 10);
  // El lado de adentro, que es el que ve el héroe: tablas sobre un fondo oscuro, flejes del color del grado y la manija.
  m.cara(Array.from({ length: n }, (_, i) => p(i, RADIO, -0.008)), '#17120f', [1, 0, 0]);
  const tablas = 7;
  for (let k = 0; k < tablas; k++) {
    const [z, w] = [[k, k + 1].map((j) => (j / tablas * 2 - 1) * (RADIO - 0.012)), 0.006];
    const alto = (c) => Math.sqrt(Math.max(0, (RADIO - 0.012) ** 2 - c * c));
    const cara = [[-0.012, -alto(z[0]), z[0] + w], [-0.012, alto(z[0]), z[0] + w], [-0.012, alto((z[0] + z[1]) / 2), (z[0] + z[1]) / 2], [-0.012, alto(z[1]), z[1] - w], [-0.012, -alto(z[1]), z[1] - w], [-0.012, -alto((z[0] + z[1]) / 2), (z[0] + z[1]) / 2]];
    m.cara(cara, tono('#5f4a3a', 0.85 + (k * 3 % 4) * 0.08), [1, 0, 0]);
  }
  for (const y of [-0.2, 0.2]) {
    m.caja(-0.02, y - 0.03, 0, 0.022, 0.06, 0.66, mezcla(t, FIERRO, 0.35));
    for (const z of [-0.26, -0.09, 0.09, 0.26]) m.bola(-0.032, y, z, 0.015, ORO, 7);
  }
  tubo(m, [[-0.02, -0.18, 0], [-0.09, -0.12, 0], [-0.09, 0.12, 0], [-0.02, 0.18, 0]], [0.016, 0.017, 0.017, 0.016], ACERO);
}

/** El grimorio abierto, con las páginas hacia el héroe: la misma mano que llevaría el escudo lo sostiene del lomo. */
export function GRIMORIO_3D(m, t) {
  const [ANCHO, BAJO, ALTO] = [0.27, -0.19, 0.2];
  const pagina = '#e9dcc0';
  for (const l of [-1, 1]) {
    const ala = (x, z) => x - (z / ANCHO) * 0.09; // cada mitad se abre hacia quien lee
    const cuerpo = (x, a, desde, hasta) => [[ala(x, 0), desde, l * 0.004], [ala(x, a), desde, l * a], [ala(x, a), hasta, l * a], [ala(x, 0), hasta, l * 0.004]];
    m.prisma(cuerpo(0.03, ANCHO, BAJO, ALTO), cuerpo(0.012, ANCHO, BAJO, ALTO), mezcla(t, '#2a1a24', 0.45), tono(t, 0.6)); // la tapa
    m.prisma(cuerpo(0.01, ANCHO - 0.02, BAJO + 0.02, ALTO - 0.02), cuerpo(-0.022, ANCHO - 0.025, BAJO + 0.025, ALTO - 0.025), tono(pagina, 0.75), pagina); // el taco de hojas
    for (let i = 0; i < 6; i++) { const y = ALTO - 0.07 - i * 0.048; const [a, b] = [0.04, i % 3 === 2 ? 0.15 : 0.21]; if (l > 0 && i > 1 && i < 5) continue; m.viga([ala(-0.025, a), y, l * a], [ala(-0.025, b), y, l * b], 0.009, '#6b4a2c'); }
    for (const y of [BAJO + 0.015, ALTO - 0.015]) m.viga([ala(0.0, ANCHO - 0.05), y, l * (ANCHO - 0.05)], [ala(0.0, ANCHO + 0.004), y, l * (ANCHO + 0.004)], 0.05, ORO); // cantoneras
  }
  for (let i = 0; i < 8; i++) { const a = i * 0.7854; const r = i % 2 ? 0.03 : 0.055; m.viga([-0.075, 0.0, 0.13], [-0.075, Math.sin(a) * r, 0.13 + Math.cos(a) * r], 0.016, t, 0.003); } // el dibujo de la página
  m.rollo([0.035, BAJO - 0.01, 0], [0.035, ALTO + 0.01, 0], 0.03, 0.03, tono(t, 0.7), undefined, 8); m.viga([-0.02, ALTO, 0.01], [-0.05, BAJO - 0.12, 0.02], 0.022, C.rojo[1], 0.02); // el lomo y el señalador
}
