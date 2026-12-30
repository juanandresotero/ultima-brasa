// Los monstruos y el zorro con volumen, para la vista con los ojos del héroe. Miran hacia +x; una casilla mide 1.
// Cada uno son piezas sueltas que se mueven: así caminan, y cien iguales se dibujan de una sola vez.
import { PELAJES } from '../datos.js';
import { Malla, tono } from './malla.js';
import { C } from './plano.js';
import { semijefes3D } from './semijefes3d.js';

const T = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, v[1]]));
const { sin, cos, PI, abs } = Math;

/** Cuerno, garra o cola: una fila de tubos cada vez más finos. */
const curva = (m, puntos, grosor, tinte) => { for (let i = 1; i < puntos.length; i++) m.rollo(puntos[i - 1], puntos[i], grosor * (1 - (i - 1) / (puntos.length - 1)) + 0.004, grosor * (1 - i / (puntos.length - 1)) + 0.004, tinte, tinte, 8); };
const pierna = (largo, r, tinte, pie = tinte) => (m) => { m.rollo([0, 0.02, 0], [0, -largo + 0.05, 0], r, r * 0.75, tinte); m.caja(r * 0.6, -largo, 0, r * 3, 0.07, r * 2.2, pie); };
// Cómo se mueve cada parte: reciben el momento del paso (en radianes) y devuelven cuánto gira.
const vaiven = (cuanto, desfase = 0, base = 0) => (f) => base + sin(f + desfase) * cuanto;

// `piezas`: [dónde va, cómo se pinta, cómo gira al andar, 'x' si es un ala que bate]. `brillo`: lo que alumbra solo (ojos, brasas), pegado al cuerpo.
// `anda`: cuánto sube, se hamaca y se inclina el cuerpo. `ojos`: dónde, tamaño y color.
export const MONSTRUOS_3D = {
  comun: { sombra: 0.9, ojos: [0.27, 0.93, 0.075, 0.034, 0xffe07a], anda: (f) => [abs(cos(f)) * 0.03, sin(f) * 0.09, -0.1],
    cuerpo(m) {
      m.tronco(0, 0.34, 0, 0.2, 0.15, 0.4, T.noche, 9); for (let i = 0; i < 9; i++) { const a = i * 0.698; m.viga([cos(a) * 0.17, 0.42, sin(a) * 0.17], [cos(a) * 0.21, 0.26 - (i % 3) * 0.04, sin(a) * 0.21], 0.09, tono(T.noche, 0.8), 0.01); }
      m.bola(0.02, 0.72, 0, 0.17, tono(T.noche, 1.15), 9, 0.7); m.bola(0.1, 0.91, 0, 0.2, T.musgo, 10, 0.98); m.bola(0.2, 0.83, 0, 0.11, T.musgo, 9, 0.75);
      m.caja(0.29, 0.8, 0, 0.04, 0.035, 0.13, '#1a120f'); for (const z of [-0.04, 0.03]) m.caja(0.305, 0.82, z, 0.02, 0.025, 0.02, T.crema); m.caja(0.24, 0.98, 0, 0.09, 0.03, 0.24, tono(T.musgo, 0.7));
      for (const l of [-1, 1]) m.bola(0.08, 0.92, l * 0.2, 0.05, tono(T.musgo, 0.85), 7); m.bola(-0.02, 1.06, 0.06, 0.05, tono(T.musgo, 0.65), 5);
    },
    piezas: [-1, 1].flatMap((l) => [
      [[0.02, 0.68, l * 0.19], (m) => { m.rollo([0, 0, 0], [0.2, -0.05, 0], 0.055, 0.05, T.noche); m.rollo([0.18, -0.045, 0], [0.4, -0.02, 0], 0.045, 0.04, T.musgo); m.bola(0.43, -0.02, 0, 0.055, T.musgo, 8); for (const k of [-0.035, 0, 0.035]) m.viga([0.45, -0.02, k], [0.53, -0.06, k * 1.3], 0.025, tono(T.musgo, 0.8), 0.006); }, vaiven(0.16, l > 0 ? 0 : 2, 0.05)],
      [[0, 0.36, l * 0.09], pierna(0.36, 0.06, T.carbon), vaiven(0.55, l > 0 ? 0 : PI)],
    ]) },
  rapido: { sombra: 1.15, ojos: [0.6, 0.6, 0.085, 0.032, 0xffc24a], anda: (f) => [abs(sin(f)) * 0.09, 0, sin(f) * 0.13],
    cuerpo(m) {
      m.rollo([-0.34, 0.44, 0], [0.24, 0.48, 0], 0.13, 0.18, T.ocre, T.ocre, 12); m.bola(-0.33, 0.44, 0, 0.135, T.ocre, 9); m.bola(0.24, 0.48, 0, 0.185, T.ocre, 10);
      m.rollo([0.26, 0.52, 0], [0.45, 0.6, 0], 0.12, 0.1, T.ocre); m.bola(0.48, 0.6, 0, 0.135, T.ocre, 10, 0.9); m.rollo([0.5, 0.57, 0], [0.74, 0.52, 0], 0.09, 0.055, tono(T.ocre, 0.9)); m.bola(0.75, 0.535, 0, 0.032, '#1b1411', 7);
      m.viga([0.52, 0.5, 0], [0.7, 0.45, 0], 0.07, tono(T.ocre, 0.6), 0.03); for (const z of [-0.045, 0.045]) for (const x of [0.6, 0.68]) m.viga([x, 0.52, z], [x + 0.01, 0.455, z], 0.022, T.crema, 0.003);
      for (const l of [-1, 1]) m.viga([0.43, 0.68, l * 0.08], [0.36, 0.86, l * 0.12], 0.075, tono(T.ocre, 0.75), 0.005); for (let i = 0; i < 6; i++) m.viga([0.24 - i * 0.12, 0.62 - i * 0.018, 0], [0.15 - i * 0.12, 0.8 - i * 0.03, 0], 0.08, T.carbon, 0.004);
    },
    piezas: [[[-0.42, 0.5, 0], (m) => curva(m, [[0, 0, 0], [-0.16, 0.06, 0], [-0.28, 0.2, 0], [-0.32, 0.36, 0]], 0.05, tono(T.ocre, 0.85)), vaiven(0.3)],
      ...[[-0.3, 0], [0.2, 2.6]].flatMap(([x, d]) => [-1, 1].map((l) => [[x, 0.4, l * 0.1], pierna(0.4, 0.05, tono(T.ocre, 0.8)), vaiven(0.8, d + l * 0.25)]))] },
  blindado: { sombra: 1.5, ojos: [0.72, 0.42, 0.1, 0.036, 0xff6a4a], anda: (f) => [abs(sin(f)) * 0.025, sin(f) * 0.05, 0],
    cuerpo(m) {
      m.bola(0, 0.36, 0, 0.5, T.acero, 16, 0.92); for (const [x, k] of [[-0.24, 0.94], [0, 1.03], [0.24, 0.94]]) for (let i = 0; i < 10; i++) { const [a, b] = [(i / 10) * PI, ((i + 1) / 10) * PI]; const r = 0.5 * k; const p = (t) => [x, 0.36 + sin(t) * r * 0.92, cos(t) * r]; m.rollo(p(a), p(b), 0.035, 0.035, tono(T.acero, 0.55), undefined, 7); }
      for (const x of [-0.12, 0.13]) for (const a of [0.6, 1.2, 1.94, 2.54]) m.bola(x, 0.36 + sin(a) * 0.47, cos(a) * 0.5, 0.032, T.crema, 7);
      m.bola(0.52, 0.34, 0, 0.2, T.carbon, 10, 0.9); curva(m, [[0.66, 0.42, 0], [0.82, 0.52, 0], [0.92, 0.68, 0], [0.92, 0.86, 0]], 0.075, T.crema); for (const l of [-1, 1]) curva(m, [[0.6, 0.24, l * 0.1], [0.74, 0.2, l * 0.12], [0.82, 0.28, l * 0.1]], 0.04, T.crema);
    },
    piezas: [-0.28, 0, 0.28].flatMap((x, i) => [-1, 1].map((l) => [[x, 0.26, l * 0.34], pierna(0.26, 0.075, T.carbon), vaiven(0.4, i * 2.1 + (l > 0 ? 0 : PI))])) },
  explosivo: { sombra: 1, ojos: [0.29, 0.68, 0.1, 0.045, 0xfff0a0], anda: (f) => [abs(cos(f)) * 0.04, sin(f) * 0.16, 0], late: 0.05,
    cuerpo(m) { m.bola(0, 0.58, 0, 0.34, T.rojo, 14); m.tronco(0, 0.88, 0, 0.1, 0.08, 0.08, T.carbon, 9); curva(m, [[0, 0.95, 0], [0.03, 1.04, 0], [0.09, 1.1, 0.02]], 0.03, T.crema); m.caja(0.32, 0.5, 0, 0.05, 0.04, 0.17, '#1a0a08'); for (const l of [-1, 1]) m.caja(0.3, 0.75, l * 0.1, 0.06, 0.03, 0.11, tono(T.rojo, 0.5)); },
    brillo(m) { m.bola(0.1, 1.12, 0.02, 0.055, '#ffd070', 8); for (const [a, b] of [[0.8, 0.5], [2.3, 0.7], [3.6, 0.45], [5.1, 0.6]]) { let p = [cos(a) * 0.335, 0.62, sin(a) * 0.335]; for (let k = 1; k < 4; k++) { const [g, y] = [a + (k % 2 ? 0.2 : -0.12), 0.62 - k * 0.09 * b * 2]; const r = Math.sqrt(Math.max(0.01, 0.342 ** 2 - (y - 0.58) ** 2)); const q = [cos(g) * r, y, sin(g) * r]; m.viga(p, q, 0.03, '#ff9d3c', 0.02); p = q; } } },
    piezas: [-1, 1].map((l) => [[0, 0.28, l * 0.13], pierna(0.28, 0.06, T.carbon), vaiven(0.5, l > 0 ? 0 : PI)]) },
  jefe: { sombra: 2.3, ojos: [0.36, 1.78, 0.1, 0.05, 0xff4a34], anda: (f) => [0.06 + sin(f * 2) * 0.04, sin(f) * 0.03, -0.06],
    cuerpo(m) {
      m.tronco(0, 0.12, 0, 0.62, 0.32, 1.1, T.noche, 16); for (let i = 0; i < 16; i++) { const a = i * 0.3927; m.viga([cos(a) * 0.55, 0.35, sin(a) * 0.55], [cos(a) * 0.68, 0.02 + (i % 3) * 0.05, sin(a) * 0.68], 0.2, tono(T.noche, i % 2 ? 0.75 : 0.95), 0.01); }
      m.bola(0, 1.26, 0, 0.4, tono(T.noche, 1.1), 12, 0.62); for (const l of [-1, 1]) { m.bola(0, 1.3, l * 0.4, 0.2, tono(T.noche, 0.85), 10, 0.85); for (const k of [-0.08, 0.08]) m.viga([k, 1.4, l * 0.42], [k * 1.8, 1.66, l * 0.56], 0.09, T.crema, 0.004); }
      m.bola(0.1, 1.7, 0, 0.27, T.noche, 12, 1.02); m.caja(0.3, 1.86, 0, 0.14, 0.05, 0.36, tono(T.noche, 0.6)); m.caja(0.33, 1.56, 0, 0.05, 0.05, 0.2, '#0c0612'); for (const z of [-0.08, -0.03, 0.03, 0.08]) m.viga([0.36, 1.61, z], [0.37, 1.55, z], 0.028, T.crema, 0.003);
      for (const l of [-1, 1]) { curva(m, [[0.05, 1.86, l * 0.16], [0.02, 2.06, l * 0.34], [0.1, 2.28, l * 0.42], [0.26, 2.44, l * 0.36]], 0.085, T.crema); }
    },
    brillo(m) { m.cristal(0.35, 0.92, 0, 0.1, 0.36, '#c58bff'); },
    piezas: [-1, 1].map((l) => [[0.05, 1.26, l * 0.46], (m) => { m.rollo([0, 0, 0], [0.12, -0.38, l * 0.12], 0.13, 0.1, T.noche); m.rollo([0.12, -0.36, l * 0.12], [0.4, -0.52, l * 0.08], 0.095, 0.075, tono(T.noche, 0.85)); m.bola(0.44, -0.54, l * 0.08, 0.1, tono(T.noche, 0.7), 9); for (const k of [-0.07, -0.02, 0.03, 0.08]) curva(m, [[0.48, -0.55, l * 0.08 + k], [0.6, -0.6, l * 0.08 + k * 1.5], [0.64, -0.72, l * 0.08 + k * 1.6]], 0.026, T.crema); }, vaiven(0.22, l > 0 ? 0 : PI)]) },
};

// El guerrero del cuartel: no es un monstruo, pero camina y pelea con las mismas piezas. Acero, y la sobrevesta, el penacho y el escudo del color de la brasa.
MONSTRUOS_3D.soldado = { sombra: 0.8, ojos: [0.13, 1.01, 0.05, 0.02, 0x20120a], anda: (f) => [abs(cos(f)) * 0.03, 0, -0.04],
  cuerpo(m) {
    m.tronco(0, 0.42, 0, 0.16, 0.19, 0.42, T.naranja, 8); m.bola(0, 0.84, 0, 0.2, T.acero, 8, 0.45); m.tronco(0, 0.4, 0, 0.18, 0.17, 0.1, T.carbon, 8);
    m.bola(0.02, 1.0, 0, 0.125, T.piel, 8); m.tronco(0, 1.04, 0, 0.145, 0.09, 0.13, T.acero, 8); m.viga([0, 1.17, 0], [-0.17, 1.32, 0], 0.07, T.naranja, 0.01);
  },
  piezas: [
    [[0.04, 0.8, 0.21], (m) => { m.rollo([0, 0, 0], [0.17, -0.2, 0.02], 0.05, 0.045, T.acero); m.rollo([0.2, -0.2, 0.07], [0.2, -0.2, 0.11], 0.21, 0.21, T.naranja, T.naranja, 10); m.bola(0.2, -0.2, 0.12, 0.055, T.crema, 6); }, vaiven(0.12, 0, 0.1)],
    [[0.04, 0.8, -0.21], (m) => { m.rollo([0, 0, 0], [0.15, -0.18, 0], 0.05, 0.045, T.acero); m.viga([0.15, -0.18, 0], [0.56, 0.16, 0], 0.04, T.crema, 0.008); m.caja(0.15, -0.21, 0, 0.035, 0.035, 0.13, T.marron); }, vaiven(0.6, PI, -0.25)],
    ...[-1, 1].map((l) => [[0, 0.42, l * 0.08], pierna(0.42, 0.06, T.carbon), vaiven(0.55, l > 0 ? 0 : PI)]),
  ] };

// La Oscuridad Eterna.
MONSTRUOS_3D.eterna = { sombra: 6, alto: 6.4, barra: 3, ojos: [0.98, 3.35, 0.0001, 0.34, 0xff3020], anda: (f) => [sin(f) * 0.12, sin(f * 0.5) * 0.03, 0],
  cuerpo(m) {
    m.tronco(0, 0, 0, 1.9, 0.75, 3.1, '#160c24', 18); for (let i = 0; i < 18; i++) { const a = i * 0.349; m.viga([cos(a) * 1.6, 0.8, sin(a) * 1.6], [cos(a) * 2.3, 0.02, sin(a) * 2.3], 0.42, i % 2 ? '#0e0718' : '#1f1232', 0.02); }
    m.bola(0, 3.35, 0, 0.98, '#1c1030', 16, 1.1); m.tronco(0.72, 3.02, 0, 0.0001, 0.0001, 0.001, '#000000', 5); m.bola(0.62, 3.35, 0, 0.52, '#efe0cc', 14, 0.8);
    for (const l of [-1, 1]) for (const [k, h] of [[0.35, 2.2], [0.75, 1.6], [0.95, 1]]) curva(m, [[0, 4 + (1 - k) * 0.2, l * k * 0.7], [-0.1, 4.5, l * k * 1.5], [0.1, 4 + h * 0.8, l * k * 1.9], [0.4, 4 + h, l * k * 1.6]], 0.13, T.crema);
  },
  brillo(m) { for (const [a, y, r] of [[0.5, 1.2, 1.45], [-0.7, 1.9, 1.2], [0.2, 0.7, 1.72], [-0.25, 1.5, 1.36], [0.9, 2.2, 1.06]]) m.bola(cos(a) * r, y, sin(a) * r, 0.1, '#ff5a40', 8, 0.55); },
  piezas: [-1, 1].flatMap((l) => [0, 1, 2].map((i) => [[0.2, 2.6 - i * 0.7, l * (0.9 + i * 0.25)], (m) => curva(m, [[0, 0, 0], [0.5, 0.5 - i * 0.2, l * 0.9], [1.3, 0.1, l * 1.3], [1.9, -0.9, l * 0.9]], 0.2, '#1c1030'), vaiven(0.18, i * 1.3 + (l > 0 ? 0 : 2))])) };

// Los del cielo. El centro del cuerpo está en el origen: `ojos.js` los pone a la altura del que vuela. `aleteo`: qué tan rápido baten.
/** Ala de membrana: del hombro a cada dedo, con el borde mordido entre uno y otro. Se ve de los dos lados. */
const ala = (l, dedos, piel, hueso, grosor = 0.03) => (m) => {
  const puntas = dedos.map(([x, y, z]) => [x, y, z * l]);
  puntas.forEach((p, i) => {
    curva(m, [[0, 0, 0], [p[0] * 0.5 + 0.03, p[1] * 0.5 + 0.03, p[2] * 0.5], p], grosor, hueso);
    const q = puntas[i + 1];
    if (!q) return;
    const muesca = p.map((v, k) => ((v + q[k]) / 2) * 0.8);
    for (const y of [-5, 5]) { m.tri([0, 0, 0], p, muesca, piel, [0, y, 0]); m.tri([0, 0, 0], muesca, q, tono(piel, 0.82), [0, y, 0]); }
  });
};
const alas = (en, dedos, piel, hueso, cuanto, base = 0.1, grosor) => [-1, 1].map((l) => [[en[0], en[1], en[2] * l], ala(l, dedos, piel, hueso, grosor), (f) => -l * (base + sin(f) * cuanto), 'x']);
Object.assign(MONSTRUOS_3D, {
  murcielago: { sombra: 0.7, barra: 0.5, alto: 0.4, aleteo: 15, ojos: [0.23, 0.06, 0.055, 0.026, 0xff5a3a], anda: (f) => [-sin(f) * 0.05, 0, -0.12],
    cuerpo(m) {
      m.bola(0, 0, 0, 0.15, '#3a3340', 9, 0.95); m.bola(-0.1, -0.05, 0, 0.11, '#2c2632', 8); m.bola(0.13, 0.04, 0, 0.12, '#4a4150', 10, 0.95); m.bola(0.24, 0.01, 0, 0.045, '#6a5a60', 7);
      for (const l of [-1, 1]) { m.viga([0.1, 0.12, l * 0.06], [0.07, 0.34, l * 0.12], 0.1, '#3a3340', 0.006); m.viga([0.12, 0.13, l * 0.065], [0.09, 0.28, l * 0.115], 0.05, '#8a4a50', 0.004); m.viga([0.25, -0.02, l * 0.025], [0.25, -0.09, l * 0.025], 0.022, T.crema, 0.002); m.viga([-0.1, -0.12, l * 0.06], [-0.14, -0.24, l * 0.06], 0.03, '#1c171f', 0.01); }
    },
    piezas: alas([0.02, 0.05, 0.1], [[0.16, 0.05, 0.62], [-0.1, 0, 0.74], [-0.28, -0.02, 0.5], [-0.26, -0.04, 0.12]], '#5a3038', '#2c2632', 0.75) },
  avispon: { sombra: 0.8, barra: 0.6, alto: 0.5, aleteo: 46, ojos: [0.4, 0.09, 0.1, 0.062, 0xd8ff5a], anda: () => [0, 0, 0.12],
    cuerpo(m) {
      m.bola(0.05, 0.03, 0, 0.17, '#4a4a20', 10); m.bola(0.3, 0.05, 0, 0.14, '#c9a92a', 10, 0.95); m.rollo([-0.06, 0.02, 0], [-0.16, 0, 0], 0.07, 0.07, '#2a2410');
      for (let i = 0; i < 5; i++) m.rollo([-0.16 - i * 0.085, -i * i * 0.012, 0], [-0.25 - i * 0.085, -((i + 1) ** 2) * 0.012, 0], [0.12, 0.17, 0.17, 0.14, 0.09][i], [0.17, 0.17, 0.14, 0.09, 0.04][i], i % 2 ? '#231d10' : '#d8b02a', null, 12);
      m.viga([-0.58, -0.3, 0], [-0.68, -0.52, 0], 0.05, '#1a1408', 0.003);
      for (const l of [-1, 1]) { curva(m, [[0.38, 0.14, l * 0.05], [0.5, 0.28, l * 0.1], [0.62, 0.28, l * 0.15]], 0.018, '#231d10'); m.viga([0.4, -0.02, l * 0.06], [0.52, -0.08, l * 0.02], 0.045, '#5a3a14', 0.008); for (let i = 0; i < 3; i++) curva(m, [[0.14 - i * 0.1, -0.08, l * 0.1], [0.12 - i * 0.14, -0.2, l * 0.26], [0.02 - i * 0.16, -0.42, l * 0.2]], 0.024, '#231d10'); }
    },
    piezas: [...alas([0.08, 0.17, 0.06], [[0.2, 0.06, 0.62], [0.02, 0.08, 0.72], [-0.16, 0.05, 0.5]], '#a8c4b8', '#5a5a34', 0.6, 0.35, 0.014), ...alas([-0.04, 0.15, 0.06], [[-0.12, 0.04, 0.46], [-0.26, 0.05, 0.46], [-0.32, 0.03, 0.26]], '#8fae9f', '#5a5a34', 0.55, 0.3, 0.012)] },
  gargola: { sombra: 1.5, barra: 0.8, alto: 0.85, aleteo: 6.5, ojos: [0.35, 0.4, 0.075, 0.034, 0xffa03a], anda: (f) => [-sin(f) * 0.08, 0, -0.25],
    cuerpo(m) {
      const [P, O] = ['#79808a', '#565c66'];
      m.bola(0, 0, 0, 0.29, P, 6, 1.1); m.bola(-0.04, -0.27, 0, 0.21, O, 6, 0.9); m.bola(0.2, 0.36, 0, 0.18, P, 6, 0.95); m.caja(0.35, 0.3, 0, 0.12, 0.1, 0.2, O); m.caja(0.3, 0.45, 0, 0.1, 0.05, 0.28, O);
      for (const l of [-1, 1]) {
        curva(m, [[0.18, 0.48, l * 0.1], [0.08, 0.66, l * 0.2], [0.16, 0.84, l * 0.22]], 0.055, O); m.viga([0.16, 0.38, l * 0.16], [0.06, 0.46, l * 0.36], 0.08, P, 0.01); m.viga([0.4, 0.27, l * 0.06], [0.42, 0.39, l * 0.06], 0.035, T.crema, 0.004);
        m.bola(0.06, 0.14, l * 0.28, 0.12, P, 6); m.rollo([0.08, 0.12, l * 0.3], [0.32, -0.08, l * 0.34], 0.075, 0.06, P, O, 6); for (const k of [-0.05, 0, 0.05]) m.viga([0.33, -0.09, l * 0.34 + k], [0.46, -0.18, l * 0.34 + k], 0.035, T.carbon, 0.003);
        m.rollo([-0.08, -0.32, l * 0.13], [-0.28, -0.52, l * 0.16], 0.09, 0.06, O, O, 6); for (const k of [-0.04, 0.04]) m.viga([-0.28, -0.52, l * 0.16 + k], [-0.3, -0.68, l * 0.16 + k], 0.04, T.carbon, 0.003);
      }
      curva(m, [[-0.2, -0.3, 0], [-0.5, -0.4, 0], [-0.72, -0.28, 0], [-0.86, -0.36, 0]], 0.07, O); m.cristal(-0.88, -0.42, 0, 0.06, 0.18, P);
    },
    brillo(m) { for (const [a, b] of [[[0.27, 0.12, 0.05], [0.29, -0.02, -0.04]], [[0.29, -0.02, -0.04], [0.25, -0.16, 0.03]], [[0.26, 0.05, -0.12], [0.29, -0.02, -0.04]]]) m.viga(a, b, 0.025, '#ff9a3a', 0.012); },
    piezas: alas([-0.12, 0.2, 0.14], [[0.1, 0.3, 0.95], [-0.22, 0.12, 1.15], [-0.45, 0, 0.85], [-0.45, -0.08, 0.35]], '#4b4f5c', '#6b717c', 0.55, 0.2, 0.05) },
  espectro: { sombra: 0.6, barra: 0.6, alto: 0.7, aleteo: 2.6, ojos: [0.262, 0.34, 0.058, 0.034, 0x9ff4ff], anda: (f) => [sin(f) * 0.12, sin(f * 0.7) * 0.08, -0.18],
    cuerpo(m) {
      const [A, B] = ['#7f97b8', '#4d6184'];
      m.bola(0.02, 0.34, 0, 0.22, A, 12, 1.1); m.bola(0.12, 0.31, 0, 0.145, '#0a0e1a', 10, 1.05); m.tronco(-0.02, -0.12, 0, 0.27, 0.17, 0.36, A, 12);
      for (let i = 0; i < 11; i++) { const a = i * 0.571; const largo = 0.42 + ((i * 5) % 4) * 0.11; curva(m, [[cos(a) * 0.2, -0.05, sin(a) * 0.2], [cos(a) * 0.22 - 0.1, -0.12 - largo * 0.5, sin(a) * 0.24], [cos(a) * 0.12 - 0.34, -0.12 - largo, sin(a) * 0.16]], 0.1, i % 2 ? A : B); }
    },
    brillo(m) { m.bola(0.17, 0.02, 0, 0.07, '#8ff0ff', 9); for (const [x, y, z] of [[-0.5, -0.5, 0.15], [-0.42, -0.66, -0.12], [-0.3, 0.1, 0.32]]) m.bola(x, y, z, 0.028, '#6fd0ff', 6); },
    piezas: [-1, 1].map((l) => [[0.05, 0.14, l * 0.2], (m) => { m.rollo([0, 0, 0], [0.24, -0.02, l * 0.1], 0.09, 0.075, '#7f97b8'); m.rollo([0.22, -0.02, l * 0.1], [0.42, 0.04, l * 0.02], 0.08, 0.1, '#4d6184'); for (const k of [-0.05, 0, 0.05]) curva(m, [[0.42, 0.04, l * 0.02 + k], [0.54, 0.05, l * 0.02 + k * 1.4], [0.62, -0.03, l * 0.02 + k * 1.3]], 0.02, '#cfe6f2'); }, vaiven(0.22, l, 0.1)]) },
  guiverno: { sombra: 2.6, barra: 1.3, alto: 1.35, aleteo: 5.2, ojos: [0.98, 0.52, 0.1, 0.04, 0xffd23a], anda: (f) => [-sin(f) * 0.14, 0, 0.05],
    cuerpo(m) {
      const [R, O, V] = ['#8a3226', '#5a1f1c', '#d09a5a'];
      m.rollo([-0.45, -0.05, 0], [0.3, 0.02, 0], 0.17, 0.27, R, R, 12); m.bola(0.3, 0.02, 0, 0.275, R, 11); m.bola(0.22, -0.08, 0, 0.23, V, 10);
      const cuello = [[0.42, 0.1, 0], [0.6, 0.28, 0], [0.74, 0.44, 0]]; for (let i = 1; i < 3; i++) m.rollo(cuello[i - 1], cuello[i], 0.2 - i * 0.04, 0.17 - i * 0.04, R, R, 10);
      m.bola(0.84, 0.48, 0, 0.15, R, 10, 0.92); m.viga([0.88, 0.47, 0], [1.24, 0.4, 0], 0.17, R, 0.09); m.viga([0.88, 0.39, 0], [1.14, 0.29, 0], 0.12, O, 0.05);
      for (const l of [-1, 1]) { curva(m, [[0.78, 0.58, l * 0.08], [0.6, 0.76, l * 0.15], [0.42, 0.8, l * 0.16]], 0.045, T.crema); for (const x of [0.98, 1.06, 1.14]) m.viga([x, 0.38, l * 0.05], [x + 0.01, 0.31, l * 0.05], 0.025, T.crema, 0.003); m.rollo([-0.2, -0.12, l * 0.14], [-0.3, -0.36, l * 0.18], 0.1, 0.06, R); for (const k of [-0.05, 0, 0.05]) m.viga([-0.3, -0.36, l * 0.18 + k], [-0.2, -0.48, l * 0.18 + k], 0.035, T.carbon, 0.004); }
      curva(m, [[-0.4, -0.05, 0], [-0.8, -0.12, 0], [-1.2, -0.05, 0], [-1.55, 0.1, 0]], 0.17, R); m.viga([-1.5, 0.08, 0], [-1.78, 0.22, 0], 0.16, O, 0.01);
      for (let i = 0; i < 9; i++) { const x = 0.38 - i * 0.19; m.viga([x, 0.24 - i * 0.022, 0], [x - 0.1, 0.4 - i * 0.03, 0], 0.08, O, 0.006); }
    },
    brillo(m) { m.bola(1.0, 0.36, 0, 0.055, '#ff9a3a', 8); for (const x of [0.1, 0.24, 0.38]) m.viga([x, -0.3, -0.05], [x + 0.03, -0.29, 0.06], 0.03, '#ff7a2a', 0.012); },
    piezas: alas([0.18, 0.18, 0.18], [[0.35, 0.35, 1.25], [-0.1, 0.2, 1.75], [-0.5, 0.05, 1.45], [-0.68, -0.05, 0.85], [-0.55, -0.1, 0.25]], '#b4583a', '#5a1f1c', 0.5, 0.15, 0.06) },
});

// Los que cuidaban las hogueras: gente grande, con jirones de oscuridad en la ropa y una brasa en el pecho.
const jirones = (m, r, alto) => { for (let i = 0; i < 14; i++) { const a = i * 0.449; m.viga([cos(a) * r * 1.08, 0.06, sin(a) * r * 1.08], [cos(a) * r * 0.86, alto * (0.6 + ((i * 7) % 5) / 8), sin(a) * r * 0.86], 0.2, tono(T.noche, i % 2 ? 0.6 : 0.9), 0.01); } };
const cabeza = (m, x, y, r) => { m.bola(x, y, 0, r, T.piel, 12, 1.05); m.bola(x + r * 0.95, y - r * 0.1, 0, r * 0.2, tono(T.piel, 0.9), 6); for (const l of [-1, 1]) m.bola(x - r * 0.05, y, l * r * 0.95, r * 0.22, tono(T.piel, 0.85), 6); };
const brazo = (tela, mano = T.piel, w = 0.11) => (m) => { m.rollo([0, 0, 0], [0.1, -0.34, 0], w, w * 0.85, tela); m.rollo([0.1, -0.33, 0], [0.36, -0.5, 0], w * 0.85, w * 0.7, tono(tela, 0.88)); m.bola(0.41, -0.52, 0, w * 0.85, mano, 8); };
const brasa3D = (x, y) => (m) => m.bola(x, y, 0, 0.075, '#ff9d3c', 8);
const andarDeGente = (f) => [abs(cos(f)) * 0.04, sin(f) * 0.05, -0.05];
// `antes`: lo que lleva en la mano derecha. Al preparar el golpe, esa mano se levanta (ojos.js mueve la primera pieza).
const persona = ({ hombro, cadera, tela, arma, manos, w, pie = 0.1, piernas: tienePiernas = true }) => [
  [[0.05, hombro, 0.42], (m) => { brazo(tela, manos, w)(m); arma(m); }, vaiven(0.16, 0, 0.05)],
  [[0.05, hombro, -0.42], brazo(tela, manos, w), vaiven(0.3, PI)],
  ...(tienePiernas ? [-1, 1].map((l) => [[0, cadera, l * 0.17], pierna(cadera, pie, T.carbon), vaiven(0.5, l > 0 ? 0 : PI)]) : []),
];
const GENTE = { sombra: 2, alto: 2.3, barra: 1.4, anda: andarDeGente, alza: 1.9 };
Object.assign(MONSTRUOS_3D, {
  lenador: { ...GENTE, ojos: [0.3, 1.78, 0.09, 0.034, 0xffb04a],
    cuerpo(m) {
      m.tronco(0, 0.5, 0, 0.4, 0.44, 0.82, T.rojo, 14); m.bola(0, 1.32, 0, 0.44, T.rojo, 12, 0.5); for (const y of [0.72, 0.94, 1.16]) m.tronco(0, y, 0, 0.445, 0.445, 0.045, tono(T.rojo, 0.45), 14); m.tronco(0, 0.48, 0, 0.42, 0.42, 0.12, T.marron, 14); m.caja(0.42, 0.49, 0, 0.05, 0.1, 0.14, T.oro);
      jirones(m, 0.44, 0.6); cabeza(m, 0.08, 1.72, 0.22); m.bola(0.17, 1.54, 0, 0.21, T.oxido, 11, 0.95); m.viga([0.2, 1.5, 0], [0.33, 1.14, 0], 0.26, T.oxido, 0.02); m.bola(0.04, 1.84, 0, 0.235, T.carbon, 10, 0.75); m.tronco(0.04, 1.8, 0, 0.245, 0.245, 0.07, tono(T.carbon, 0.7), 12);
    },
    brillo: brasa3D(0.42, 1.24),
    piezas: persona({ hombro: 1.34, cadera: 0.52, tela: T.rojo, w: 0.13, pie: 0.12, arma(m) { m.rollo([0.41, -0.95, 0], [0.41, 0.62, 0], 0.035, 0.035, T.marron); m.prisma([[0.43, 0.24, -0.04], [0.43, 0.56, -0.04], [0.43, 0.56, 0.04], [0.43, 0.24, 0.04]], [[0.86, 0.12, -0.006], [0.86, 0.68, -0.006], [0.86, 0.68, 0.006], [0.86, 0.12, 0.006]], T.acero); m.viga([0.4, 0.42, 0], [0.18, 0.42, 0], 0.12, tono(T.acero, 0.8), 0.01); } }) },
  campanera: { ...GENTE, ojos: [0.29, 1.68, 0.08, 0.034, 0xffe07a],
    cuerpo(m) {
      m.tronco(0, 0.04, 0, 0.62, 0.3, 1.3, T.vino, 16); m.bola(0, 1.33, 0, 0.36, T.vino, 12, 0.6); m.viga([0.3, 1.3, 0], [0.6, 0.12, 0], 0.26, T.crema, 0.36); jirones(m, 0.6, 0.75);
      m.bola(0.02, 1.68, 0, 0.29, T.vino, 13, 1.12); m.bola(0.12, 1.66, 0, 0.225, '#16060e', 11, 1.05); m.viga([-0.05, 1.92, 0], [-0.3, 2.12, 0], 0.2, tono(T.vino, 0.85), 0.01); m.bola(0.25, 1.54, 0, 0.09, T.piel, 8);
    },
    brillo: brasa3D(0.36, 1.32),
    piezas: persona({ hombro: 1.3, cadera: 0.4, tela: T.vino, piernas: false, arma(m) { m.rollo([0.41, -0.5, 0], [0.41, -0.62, 0], 0.03, 0.03, T.marron); m.tronco(0.41, -0.98, 0, 0.25, 0.1, 0.34, T.oro, 14); m.tronco(0.41, -1.01, 0, 0.27, 0.25, 0.05, tono(T.oro, 0.75), 14); m.bola(0.41, -1.03, 0, 0.07, T.bronce, 8); } }) },
  farolero: { ...GENTE, alza: 0.6, sombra: 1.7, alto: 2.8, ojos: [0.25, 2.06, 0.07, 0.03, 0xc58bff],
    cuerpo(m) {
      m.tronco(0, 0.42, 0, 0.42, 0.25, 1.36, T.carbon, 12); m.bola(0, 1.76, 0, 0.29, T.carbon, 11, 0.5); m.viga([0.24, 1.8, 0], [0.36, 1.1, 0], 0.13, T.violeta, 0.08); jirones(m, 0.42, 0.95);
      cabeza(m, 0.05, 2.04, 0.17); for (const l of [-1, 1]) curva(m, [[0.2, 1.96, l * 0.02], [0.22, 1.94, l * 0.12], [0.18, 1.99, l * 0.2]], 0.035, T.crema);
      m.tronco(0.03, 2.13, 0, 0.29, 0.29, 0.045, T.carbon, 14); m.tronco(0.03, 2.16, 0, 0.18, 0.2, 0.4, T.carbon, 14); m.tronco(0.03, 2.17, 0, 0.19, 0.19, 0.08, T.violeta, 14);
    },
    brillo: brasa3D(0.31, 1.5),
    piezas: persona({ hombro: 1.68, cadera: 0.5, tela: T.carbon, w: 0.09, arma(m) { m.rollo([0.41, -1.15, 0], [0.41, 0.5, 0], 0.028, 0.028, T.marron); m.caja(0.41, 0.5, 0, 0.2, 0.05, 0.2, T.carbon); m.caja(0.41, 0.55, 0, 0.13, 0.22, 0.13, '#b678ff'); m.tronco(0.41, 0.77, 0, 0.16, 0.01, 0.16, T.carbon, 4); } }) },
  yunque: { ...GENTE, sombra: 2.5, alto: 2.2, ojos: [0.31, 1.56, 0.08, 0.034, 0xffa03a],
    cuerpo(m) {
      m.tronco(0, 0.42, 0, 0.46, 0.56, 0.8, T.acero, 14); m.bola(0, 1.22, 0, 0.56, T.acero, 13, 0.45); m.caja(0.42, 0.4, 0, 0.16, 0.76, 0.62, T.marron); jirones(m, 0.54, 0.5);
      for (const l of [-1, 1]) { m.bola(0, 1.28, l * 0.52, 0.24, T.acero, 11, 0.9); m.bola(0.14, 1.36, l * 0.6, 0.05, T.oro, 7); }
      m.tronco(0.08, 1.38, 0, 0.22, 0.21, 0.3, T.acero, 12); m.bola(0.08, 1.68, 0, 0.21, T.acero, 11, 0.6); m.caja(0.24, 1.51, 0, 0.12, 0.09, 0.3, '#0c0f13'); curva(m, [[0.1, 1.78, 0], [-0.06, 1.98, 0], [-0.28, 1.96, 0], [-0.44, 1.8, 0]], 0.11, T.naranja);
    },
    brillo: brasa3D(0.52, 0.98),
    piezas: persona({ hombro: 1.24, cadera: 0.44, tela: T.acero, manos: T.carbon, w: 0.17, pie: 0.15, arma(m) { m.rollo([0.41, -0.8, 0.02], [0.41, 0.2, 0.02], 0.045, 0.045, T.marron); m.caja(0.41, 0.2, 0.02, 0.56, 0.32, 0.32, T.carbon); m.caja(0.41, 0.19, 0.02, 0.12, 0.34, 0.34, T.oro); } }) },
  honda: { ...GENTE, sombra: 1.4, alto: 1.95, ojos: [0.26, 1.55, 0.075, 0.03, 0xffa03a],
    cuerpo(m) {
      m.tronco(0, 0.52, 0, 0.26, 0.24, 0.74, T.malva, 12); m.bola(0, 1.26, 0, 0.27, T.malva, 11, 0.5); m.tronco(0, 0.54, 0, 0.28, 0.27, 0.1, T.marron, 12); m.bola(-0.06, 0.56, 0.28, 0.13, T.gris, 8); jirones(m, 0.27, 0.6);
      cabeza(m, 0.07, 1.53, 0.17); m.bola(0.0, 1.6, 0, 0.205, T.malva, 11, 1); m.bola(0.12, 1.45, 0, 0.165, T.carbon, 9, 0.7); for (const l of [-1, 1]) curva(m, [[-0.1, 1.32, l * 0.06], [-0.36, 1.2, l * 0.12], [-0.56, 0.86, l * 0.16]], 0.09, T.malva);
    },
    brillo: brasa3D(0.27, 1.12),
    piezas: persona({ hombro: 1.24, cadera: 0.54, tela: T.marron, w: 0.075, pie: 0.075, arma(m) { m.rollo([0.41, -0.52, 0], [0.62, -0.9, 0], 0.014, 0.014, T.crema); m.bola(0.64, -0.95, 0, 0.1, T.gris, 6); } }) },
  primero: { ...GENTE, alza: 0.6, sombra: 3, alto: 2.95, barra: 1.9, ojos: [0.33, 2.24, 0.09, 0.038, 0xfff0a0],
    cuerpo(m) {
      m.tronco(0, 0.04, 0, 0.8, 0.4, 1.78, T.noche, 18); m.bola(0, 1.8, 0, 0.47, T.noche, 13, 0.55); m.viga([0.4, 1.78, 0], [0.8, 0.1, 0], 0.34, T.azul, 0.44); for (const l of [-1, 1]) { m.viga([0.4, 1.8, l * 0.2], [0.8, 0.1, l * 0.27], 0.06, T.oro, 0.06); m.bola(0, 1.84, l * 0.4, 0.22, T.oro, 11, 0.6); } jirones(m, 0.78, 0.9);
      cabeza(m, 0.08, 2.22, 0.22); m.bola(0.17, 2.04, 0, 0.2, T.perla, 11, 0.95); m.viga([0.22, 2.0, 0], [0.42, 1.34, 0], 0.27, T.perla, 0.02); m.tronco(0.05, 2.34, 0, 0.24, 0.26, 0.1, T.oro, 16);
      for (let i = 0; i < 7; i++) { const a = i * 0.8976; m.rollo([0.05 + cos(a) * 0.21, 2.42, sin(a) * 0.21], [0.05 + cos(a) * 0.21, 2.6 + (i % 3) * 0.05, sin(a) * 0.21], 0.04, 0.036, T.crema); m.viga([0.05 + cos(a) * 0.21, 2.6 + (i % 3) * 0.05, sin(a) * 0.21], [0.05 + cos(a) * 0.21, 2.65 + (i % 3) * 0.05, sin(a) * 0.21], 0.014, '#0c0a08'); }
    },
    brillo: brasa3D(0.5, 1.36),
    piezas: persona({ hombro: 1.78, cadera: 0.4, tela: T.noche, w: 0.12, piernas: false, arma(m) { m.rollo([0.41, -1.7, 0], [0.41, 0.62, 0], 0.036, 0.036, T.marron); m.bola(0.41, 0.72, 0, 0.12, '#b678ff', 10); for (const l of [-1, 1]) curva(m, [[0.41, 0.56, l * 0.03], [0.41, 0.68, l * 0.22], [0.41, 0.92, l * 0.18]], 0.05, T.oro); } }) },
});

Object.assign(MONSTRUOS_3D, semijefes3D({ T, GENTE, persona, cabeza, jirones, brasa3D, curva }));

// La Llavera, y la mano del Dueño: una palma del tamaño de una casa, con cuatro dedos que se cierran juntos.
MONSTRUOS_3D.llavera = { sombra: 1, ojos: [0.33, 1.13, 0.05, 0.016, 0x20120a], anda: (f) => [abs(cos(f)) * 0.02, sin(f) * 0.05, -0.16],
  cuerpo(m) {
    m.tronco(0, 0.1, 0, 0.36, 0.2, 0.82, T.gris, 12); m.bola(0.03, 0.94, 0, 0.23, T.gris, 10, 0.7); m.tronco(0.03, 0.9, 0, 0.27, 0.2, 0.12, T.vino, 12);
    m.bola(0.2, 1.12, 0, 0.15, T.piel, 10); m.bola(0.12, 1.16, 0, 0.18, tono(T.gris, 0.85), 10, 1.05); m.bola(0.35, 1.08, 0, 0.03, tono(T.piel, 0.9), 6); m.viga([0.24, 1.26, 0.05], [0.32, 1.14, 0.12], 0.05, T.crema, 0.01);
    m.aro(0.1, 0.52, 0.34, 0.11, 0.025, T.oro, 10); for (const [x, l] of [[0, 0.26], [0.06, 0.32], [0.13, 0.28], [0.19, 0.24]]) { m.viga([x, 0.5, 0.36], [x, 0.5 - l, 0.38], 0.03, T.oro); m.caja(x + 0.03, 0.5 - l, 0.38, 0.06, 0.03, 0.02, T.oro); }
  },
  piezas: [
    [[0.08, 0.88, -0.2], (m) => { m.rollo([0, 0, 0], [0.32, -0.16, 0], 0.07, 0.05, T.gris); m.bola(0.34, -0.17, 0, 0.045, T.piel, 7); m.rollo([0.34, 0.12, 0], [0.34, -0.86, 0], 0.022, 0.022, T.marron); }, vaiven(0.1)],
    [[0.08, 0.88, 0.2], (m) => { m.rollo([0, 0, 0], [0.3, -0.2, 0], 0.07, 0.05, T.gris); m.tronco(0.33, -0.5, 0, 0.07, 0.07, 0.2, T.carbon, 6); m.tronco(0.33, -0.3, 0, 0.1, 0.01, 0.1, T.carbon, 6); }, vaiven(0.14, PI)],
    ...[-1, 1].map((l) => [[0, 0.2, l * 0.1], pierna(0.2, 0.05, T.marron), vaiven(0.4, l > 0 ? 0 : PI)]),
  ] };
const [PALMA, UNIAS] = ['#141c3c', '#8fb4ff'];
MONSTRUOS_3D.mano = { sombra: 5, alza: -1.15, ojos: [0, -9, 0, 0.01, 0x101010], anda: () => [0, 0, 0],
  cuerpo(m) { m.bola(0, 1.5, 0, 0.95, PALMA, 14, 0.5); m.rollo([-0.6, 1.6, 0], [-5, 3.4, 0], 0.62, 1.1, tono(PALMA, 0.7), PALMA, 12); for (let i = 0; i < 4; i++) m.bola(0.62, 1.66, -0.66 + i * 0.44, 0.2, tono(PALMA, 1.25), 8); },
  brillo(m) { for (let i = 0; i < 16; i++) { const a = i * 2.4; m.bola(cos(a) * 0.8 * ((i % 5) / 5 + 0.15), 1.94 - ((i % 5) / 5) ** 2 * 0.22, sin(a) * 0.8 * ((i % 5) / 5 + 0.15), 0.025, '#dfe9ff', 5); } },
  piezas: [
    [[0.7, 1.55, 0], (m) => { for (let i = 0; i < 4; i++) { const [z, l] = [-0.66 + i * 0.44, [1.0, 1.25, 1.2, 0.9][i]]; m.rollo([0, 0, z], [l, 0.12, z * 1.25], 0.2, 0.17, PALMA); m.rollo([l, 0.12, z * 1.25], [l * 1.85, -0.35, z * 1.35], 0.17, 0.09, PALMA); m.viga([l * 1.8, -0.32, z * 1.35], [l * 2.05, -0.55, z * 1.38], 0.12, UNIAS, 0.01); } }, vaiven(0.13)],
    [[0.1, 1.45, 0.8], (m) => { m.rollo([0, 0, 0], [0.6, -0.05, 0.55], 0.23, 0.18, PALMA); m.rollo([0.6, -0.05, 0.55], [1.25, -0.4, 0.5], 0.18, 0.09, PALMA); m.viga([1.2, -0.38, 0.5], [1.45, -0.55, 0.48], 0.12, UNIAS, 0.01); }, vaiven(0.18, 1)],
  ] };

// El Dueño de la Noche: una capa hecha de cielo, con estrellas; la luna partida de corona y, en el pecho, el hueco donde tenía la brasa.
const NOCHE = '#141c44';
MONSTRUOS_3D.dueno = { sombra: 4.2, alto: 5, barra: 2.4, alza: 1.1, ojos: [0.5, 3.6, 0.14, 0.06, 0xe6f0ff], anda: (f) => [0.05 + sin(f) * 0.05, sin(f * 0.5) * 0.03, -0.05],
  cuerpo(m) {
    m.tronco(0, 0.1, 0, 1.25, 0.55, 2.7, NOCHE, 18); for (let i = 0; i < 18; i++) { const a = i * 0.349; m.viga([cos(a) * 1.12, 0.5, sin(a) * 1.12], [cos(a) * 1.35, 0.02 + (i % 3) * 0.08, sin(a) * 1.35], 0.34, tono(NOCHE, i % 2 ? 0.7 : 0.95), 0.02); }
    m.bola(0, 2.8, 0, 0.72, NOCHE, 14, 0.6); for (const l of [-1, 1]) m.viga([0, 3, l * 0.55], [-0.1, 3.3, l * 1.15], 0.3, T.perla, 0.02);
    m.bola(0.1, 3.55, 0, 0.44, NOCHE, 14, 1.1); m.bola(0.24, 3.55, 0, 0.34, '#03050e', 12, 1.05); m.bola(0.52, 2.2, 0, 0.36, '#020309', 12, 1.15);
    const luna = Array.from({ length: 10 }, (_, i) => { const a = PI + (i / 9) * PI; return [0, 4.55 + sin(a) * 0.62, cos(a) * 0.62]; }); for (let i = 1; i < luna.length; i++) m.rollo(luna[i - 1], luna[i], 0.02 + 0.13 * sin(((i - 1) / 9) * PI), 0.02 + 0.13 * sin((i / 9) * PI), T.perla, T.perla, 8);
  },
  brillo(m) {
    for (let i = 0; i < 46; i++) { const [y, a] = [0.35 + ((i * 37) % 46) / 46 * 2.3, i * 2.4]; const r = 1.27 - (y - 0.1) * 0.26; m.bola(cos(a) * r, y, sin(a) * r, i % 5 ? 0.022 : 0.04, i % 4 ? '#dfe9ff' : '#ffe2a1', 5); }
    m.aro(0.8, 2.2, 0, 0.36, 0.03, '#8fb4ff', 18, 'x');
  },
  // Las manos van juntas, delante del hueco: como quien todavía quiere calentárselas.
  piezas: [-1, 1].map((l) => [[0.1, 2.75, l * 0.72], (m) => { m.rollo([0, 0, 0], [0.55, -0.55, l * 0.12], 0.23, 0.18, NOCHE); m.rollo([0.55, -0.55, l * 0.12], [1.1, -0.42, l * -0.45], 0.18, 0.13, tono(NOCHE, 1.2)); m.bola(1.16, -0.4, l * -0.5, 0.17, T.perla, 9); }, vaiven(0.06, l > 0 ? 0 : PI)]) };

/** El zorro de fuego, con su pelaje. */
export const zorro3D = (pelaje) => {
  const { pelo, llama } = PELAJES[pelaje] ?? { pelo: 'naranja', llama: 'fuego' };
  const [P, L] = [T[pelo], T[llama]];
  return { sombra: 0.5, ojos: [0.44, 0.47, 0.062, 0.026, 0x20120a], anda: (f) => [abs(sin(f)) * 0.05, 0, sin(f) * 0.08],
    cuerpo(m) { m.rollo([-0.22, 0.31, 0], [0.18, 0.33, 0], 0.1, 0.12, P, P, 12); m.bola(-0.22, 0.31, 0, 0.105, P, 9); m.bola(0.18, 0.33, 0, 0.125, P, 9); m.bola(0.22, 0.28, 0, 0.09, T.crema, 9); m.bola(0.34, 0.45, 0, 0.115, P, 10, 0.92); m.rollo([0.38, 0.42, 0], [0.54, 0.4, 0], 0.07, 0.025, T.crema); m.bola(0.55, 0.405, 0, 0.022, '#20120a', 7); for (const l of [-1, 1]) { m.viga([0.31, 0.52, l * 0.07], [0.29, 0.68, l * 0.1], 0.08, P, 0.004); m.viga([0.325, 0.53, l * 0.07], [0.305, 0.63, l * 0.092], 0.045, '#3a1a10', 0.004); } },
    piezas: [[[-0.3, 0.34, 0], (m) => { m.rollo([0, 0, 0], [-0.16, 0.08, 0], 0.045, 0.09, P); m.rollo([-0.16, 0.08, 0], [-0.32, 0.2, 0], 0.09, 0.075, P); m.rollo([-0.32, 0.2, 0], [-0.42, 0.34, 0], 0.075, 0.005, L); }, vaiven(0.25)],
      ...[[-0.2, 0], [0.16, 2.6]].flatMap(([x, d]) => [-1, 1].map((l) => [[x, 0.27, l * 0.065], pierna(0.27, 0.035, T.carbon), vaiven(0.7, d + l * 0.25)]))] };
};

/** Arma uno en el mundo 3D: un contenedor con todas sus piezas. Las formas se registran una sola vez. */
export function crearMonstruo(mundo, clave, receta, formas) {
  const forma = (parte, pintar) => {
    const id = `mon-${clave}-${parte}`;
    if (!formas.has(id)) { const m = new Malla(); pintar(m); formas.set(id, m.crear(mundo, id)); }
    return mundo.addMesh(0, 0, 0, formas.get(id), parte === 'ojos' || parte === 'brillo' ? undefined : 'materia-3d');
  };
  const caja = mundo.addContainer(0, 0, 0);
  const cuerpo = forma('cuerpo', receta.cuerpo);
  const partes = receta.piezas.map(([en, pintar, gira, eje], i) => ({ malla: forma(`p${i}`, pintar).setPosition(...en), gira, bate: eje === 'x' }));
  const [x, y, z, r, tinte] = receta.ojos;
  const ojos = forma('ojos', (m) => { for (const l of [-1, 1]) m.bola(x, y, l * z, r, '#ffffff', 7); }).setTint(tinte).setLighting(false).setGlow(tinte > 0x400000 ? 0.7 : 0);
  const brillo = receta.brillo && forma('brillo', receta.brillo).setLighting(false).setGlow(0.7);
  // El cuerpo va en su propia caja: se hamaca sin mover las piernas.
  const tronco = mundo.addContainer(0, 0, 0);
  tronco.add([cuerpo, ojos, ...(brillo ? [brillo] : [])]);
  // Las alas van con el cuerpo; las piernas, sueltas.
  tronco.add(partes.filter((p) => p.bate).map((p) => p.malla));
  caja.add([tronco, ...partes.filter((p) => !p.bate).map((p) => p.malla)]);
  const sombra = mundo.addDecal(0, 0.014, 0, 0, 1, 0, receta.sombra, 'sombra-3d');
  return { caja, tronco, partes, sombra, receta, pieles: [cuerpo, ...partes.map((p) => p.malla)], destruir() { caja.destroy(); sombra.destroy(); } };
}

/** Pone al monstruo en la pose de ese momento del paso. `anda`: de 0 (quieto) a 1. `alza`: cuánto levantó la mano para pegar. */
export function posar({ tronco, partes, receta }, fase, anda, alza = 0) {
  const [sube, hamaca, inclina] = receta.anda(fase);
  tronco.setPosition(0, sube * anda, 0).setRotation(hamaca * anda, 0, inclina * (0.4 + 0.6 * anda));
  if (receta.late) { const k = 1 + sin(fase * 2) * receta.late; tronco.setScale(k, k, k); }
  if (alza > 0.01) anda *= 1 - alza;
  partes.forEach(({ malla, gira, bate }, i) => {
    if (bate) malla.setRotation(gira(fase), 0, 0);
    else malla.setRotation(0, 0, gira(fase) * (0.25 + 0.75 * anda) + (i ? 0 : alza * (receta.alza ?? 0)));
  });
}

// Los monstruos nuevos del primer mundo todavía no tienen cuerpo propio para verlos con los ojos del héroe: usan el de uno conocido, teñido de su color.
for (const [nuevo, base, tinte, ojos] of [['corredor', 'rapido', 0xb9c4d2, 0xff5a3a], ['escupidor', 'comun', 0xc8ff70, 0xefffa8], ['espinoso', 'blindado', 0xd9a066, 0xffd27a], ['chispero', 'comun', 0x7fb0ff, 0xcffff5]]) {
  MONSTRUOS_3D[nuevo] = { ...MONSTRUOS_3D[base], tinte, ojos: [...MONSTRUOS_3D[base].ojos.slice(0, 4), ojos] };
}
