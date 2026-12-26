// Lo que el héroe tiene en las manos, visto con sus ojos: guantes, las seis armas y el escudo.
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
  // Arco de guerra: palas anchas de madera y metal, con la empuñadura gruesa. La cuerda y la flecha van aparte, porque se mueven.
  arco(m, t) {
    const [oscura, clara] = [mezcla('#2b211c', t, 0.12), mezcla('#6b4a30', t, 0.3)];
    // Cada corte de la pala: dónde está, ancho y espesor.
    const cortes = [[0.03, 0.12, 0.08, 0.06], [0.045, 0.24, 0.135, 0.044], [0.005, 0.4, 0.14, 0.038], [-0.085, 0.55, 0.12, 0.034], [-0.18, 0.67, 0.092, 0.03], [-0.2, 0.76, 0.07, 0.03], [-0.13, 0.86, 0.03, 0.022]];
    for (const l of [-1, 1]) {
      const marco = ([x, y, ancho, grueso], de = 0, a = 1, f = 1) => [[de, -1], [de, 1], [a, 1], [a, -1]].map(([k, z]) => [x + (k - 0.5) * grueso * 2, 0.1 + y * l, (z * ancho * f) / 2]);
      for (let i = 1; i < cortes.length; i++) {
        const [a, b] = [cortes[i - 1], cortes[i]];
        m.prisma(marco(a, 0, 0.55), marco(b, 0, 0.55), clara); // la madera, del lado de la cuerda
        m.prisma(marco(a, 0.55, 1), marco(b, 0.55, 1), oscura);
        m.prisma(marco(a, -0.14, 0, 0.36), marco(b, -0.14, 0, 0.36), t); // la veta de metal
      }
      for (const i of [1, 4]) { const [x, y, ancho, grueso] = cortes[i]; m.caja(x, 0.1 + y * l - 0.02, 0, grueso * 2.7, 0.04, ancho * 1.25, ORO); }
      if (l > 0) m.cristal(-0.13, 0.94, 0, 0.034, 0.12, t);
    }
    m.rollo([0.03, -0.04, 0], [0.03, 0.24, 0], 0.036, 0.036, CUERO, undefined, 12);
    for (let y = -0.03; y < 0.23; y += 0.036) m.rollo([0.03, y, 0], [0.03, y + 0.024, 0], 0.041, 0.041, '#4d3a2e', undefined, 12);
    m.caja(0.045, 0.235, 0, 0.1, 0.035, 0.1, mezcla(FIERRO, t, 0.4)); // donde apoya la flecha
  },
};

/** La flecha: la punta en el origen, y el resto hacia atrás. Es la misma puesta en la cuerda y volando. */
export function FLECHA_3D(m, t) {
  m.rollo([-LARGO_FLECHA, 0, 0], [-0.08, 0, 0], 0.013, 0.013, '#d8b98a', undefined, 8);
  for (const giro of [0, 1]) { // punta de cuatro filos
    const p = (x, r) => (giro ? [x, 0, r] : [x, r, 0]);
    for (const l of [-1, 1]) m.cara([[0, 0, 0], p(-0.12, 0.05), p(-0.085, 0), p(-0.12, -0.05)], tono(t, l > 0 ? 1.15 : 0.85), giro ? [-0.05, l, 0] : [-0.05, 0, l]);
  }
  m.rollo([-0.1, 0, 0], [-0.07, 0, 0], 0.017, 0.014, ORO, undefined, 8);
  for (const a of [Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83]) {
    const [y, z] = [Math.sin(a), Math.cos(a)];
    for (const l of [-1, 1]) m.cara([[-LARGO_FLECHA + 0.23, 0, 0], [-LARGO_FLECHA + 0.17, y * 0.05, z * 0.05], [-LARGO_FLECHA + 0.02, y * 0.055, z * 0.055], [-LARGO_FLECHA + 0.05, 0, 0]], C.rojo[1], [-LARGO_FLECHA, z * l * 9, -y * l * 9]);
  }
}
export const LARGO_FLECHA = 1.14;
/** Dónde se ata la cuerda en cada punta del arco. */
export const PUNTAS_ARCO = [[-0.2, 0.86, 0], [-0.2, -0.66, 0]];

/**
 * Guante cerrado sobre el mango. `l`: 1 la mano derecha, -1 la izquierda.
 * El guante es de cuero; el grado se ve en las placas y en el ribete.
 */
export function MANO_3D(m, l, { placa }) {
  const p = (x, y, z) => [x, y, z * l];
  const cuero = mezcla(CUERO, placa, 0.12);
  // La palma, por afuera del mango.
  tubo(m, [p(-0.015, 0.035, 0.05), p(-0.14, 0.035, 0.05)], [0.042, 0.046], cuero);
  tubo(m, [p(-0.015, 0.1, 0.052), p(-0.14, 0.075, 0.05)], [0.045, 0.05], cuero);
  tubo(m, [p(-0.015, 0.16, 0.05), p(-0.14, 0.11, 0.045)], [0.04, 0.046], cuero);
  // Cuatro dedos que envuelven el mango, con una placa en cada nudillo.
  for (let k = 0; k < 4; k++) {
    const y = 0.016 + k * 0.052;
    const g = [0.022, 0.025, 0.026, 0.024][k];
    tubo(m, [p(0.012, y, 0.066), p(0.06, y - 0.004, 0.034), p(0.056, y - 0.008, -0.026), p(0.008, y - 0.01, -0.052)], [g + 0.003, g, g * 0.95, g * 0.84], tono(cuero, k % 2 ? 1.12 : 0.98));
    m.bola(...p(0.006, y + 0.002, 0.083), g * 0.92, placa, 9);
  }
  tubo(m, [p(-0.12, 0.12, 0.012), p(-0.045, 0.168, -0.04), p(0.03, 0.15, -0.06)], [0.04, 0.03, 0.024], tono(cuero, 1.1)); // el pulgar
  m.rollo(p(-0.045, 0.1, 0.092), p(-0.13, 0.082, 0.09), 0.038, 0.032, tono(placa, 0.85), undefined, 8); // placa del dorso
  m.bola(...p(...MUNECA), 0.057, cuero, 10);
}

/** Dónde nace el antebrazo en la mano derecha; en la izquierda, con z al revés. */
export const MUNECA = [-0.16, 0.07, 0.046];

/** Puño del guante, brazal con correas y manga: sale de la muñeca hacia -z, y se apunta al codo en cada cuadro. */
export function BRAZO_3D(m, { placa, manga }) {
  const tramo = (a, b, ra, rb, tinte) => m.rollo([0, 0, -a], [0, 0, -b], ra, rb, tinte, undefined, 16);
  tramo(-0.02, 0.1, 0.055, 0.08, mezcla(CUERO, placa, 0.12));
  tramo(0.09, 0.115, 0.086, 0.088, placa);
  tramo(0.11, 0.42, 0.07, 0.09, mezcla(FIERRO, placa, 0.3));
  for (const z of [0.18, 0.3]) tramo(z, z + 0.032, 0.083 + z * 0.04, 0.084 + z * 0.04, CUERO);
  tramo(0.41, 0.435, 0.099, 0.101, placa);
  tramo(0.43, 1.6, 0.09, 0.16, manga);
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
