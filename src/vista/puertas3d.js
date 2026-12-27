// La puerta de la muralla con los ojos del héroe: cuatro torreones, un arco por cada lado abierto con sus hojas de roble,
// el rastrillo alzado y la brasa colgada de una cadena. Donde llega un muro, ese lado va cerrado de piedra.
import { C } from './plano.js';
import { tono } from './malla.js';

const PIEDRA = '#8b9196';
const ROBLE = '#8a5a30';
const HIERRO = C.carbon[1];
const ORO = C.oro[1];
const TEJA = '#a8432f';
/** Los cuatro lados en el orden de `union`: hacia dónde mira cada uno. */
const LADOS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export const PUERTA_3D = {
  cuerpo(m, { nivel, union = 0 }) {
    const [herraje, remate] = [nivel >= 7 ? ORO : HIERRO, nivel >= 7 ? ORO : PIEDRA];
    for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) {
      m.tronco(x, 0, z, 0.19, 0.17, 0.14, tono(PIEDRA, 0.65)); // zócalo
      for (let k = 0; k < 5; k++) m.tronco(x, 0.14 + k * 0.29, z, 0.145, 0.143, 0.28, tono(PIEDRA, 0.84 + ((k * 3 + (x > 0) + (z > 0) * 2) % 4) * 0.07));
      m.tronco(x, 1.59, z, 0.15, 0.2, 0.1, remate);
      if (nivel >= 3) { m.tronco(x, 1.69, z, 0.23, 0.01, 0.4, nivel >= 7 ? '#c2562f' : TEJA); m.bola(x, 2.1, z, 0.035, herraje); }
      else for (const [a, b] of LADOS) m.caja(x + a * 0.13, 1.69, z + b * 0.13, 0.1, 0.12, 0.1, tono(PIEDRA, 1.05));
    }
    LADOS.forEach(([dx, dz], i) => {
      // `en`: a lo largo de la cara, altura y hacia afuera. `bloque` es una caja puesta en esas medidas.
      const en = (largo, y, fuera) => [dx * fuera - dz * largo, y, dz * fuera + dx * largo];
      const bloque = (largo, y, fuera, w, h, f, t) => { const [x, , z] = en(largo, y, fuera); m.caja(x, y, z, dx ? f : w, h, dx ? w : f, t); };
      bloque(0, 1.36, 0.4, 0.62, 0.24, 0.16, tono(PIEDRA, 0.95));
      if (union & (1 << i)) { for (let f = 0; f < 4; f++) for (const k of [-1, 1]) bloque(k * 0.14, f * 0.34, 0.4, 0.29, 0.33, 0.18, tono(PIEDRA, 0.8 + ((f * 2 + k + i) % 4) * 0.06)); return; }
      // Dovelas: medio arco de cuñas, con la clave más grande.
      const n = 7;
      for (let k = 0; k < n; k++) {
        const g = (f, r) => { const a = Math.PI * (f / n); return [-Math.cos(a) * r, 1.02 + Math.sin(a) * r * 1.1]; };
        const cuatro = (fuera) => [g(k + 0.04, 0.24), g(k + 0.96, 0.24), g(k + 0.96, 0.36), g(k + 0.04, 0.36)].map(([a, y]) => en(a, y, fuera));
        m.prisma(cuatro(0.34), cuatro(0.51), k === 3 ? remate : tono(PIEDRA, k % 2 ? 0.85 : 1.08));
      }
      // Rastrillo alzado, con las puntas asomando.
      for (let k = -2; k <= 2; k++) { m.viga(en(k * 0.1, 1.42, 0.3), en(k * 0.1, 1.06 + Math.abs(k) * 0.02, 0.3), 0.025, HIERRO); m.viga(en(k * 0.1, 1.08, 0.3), en(k * 0.1, 0.98, 0.3), 0.045, HIERRO, 0.004); }
      m.viga(en(-0.24, 1.16, 0.3), en(0.24, 1.16, 0.3), 0.025, HIERRO);
      // Las hojas, abiertas de par en par contra los torreones.
      for (const l of [-1, 1]) {
        for (let t = 0; t < 3; t++) bloque(l * (0.29 + t * 0.085), 0.03, 0.555 + t * 0.008, 0.08, 1.02 + t * 0.07 - t * t * 0.02, 0.045, tono(ROBLE, 0.85 + t * 0.12));
        for (const y of [0.24, 0.82]) { bloque(l * 0.375, y, 0.588, 0.27, 0.055, 0.02, herraje); for (const t of [0.29, 0.46]) m.bola(...en(l * t, y + 0.028, 0.6), 0.017, tono(herraje, 1.3)); }
        m.viga(en(l * 0.3, 0.6, 0.6), en(l * 0.3, 0.5, 0.605), 0.022, herraje);
      }
      if (nivel >= 5) { for (const l of [-1, 1]) { bloque(l * 0.36, 1.1, 0.56, 0.11, 0.42, 0.015, nivel >= 7 ? ORO : '#b5402f'); bloque(l * 0.36, 1.24, 0.57, 0.045, 0.12, 0.012, C.crema[1]); } }
    });
    // El adarve: tablas entre los cuatro torreones y almenas alrededor.
    for (let k = -3; k <= 3; k++) m.caja(k * 0.13, 1.6, 0, 0.12, 0.05, 0.86, tono(ROBLE, 0.8 + ((k + 3) % 3) * 0.1));
    for (const [dx, dz] of LADOS) for (const k of [-0.13, 0.13]) m.caja(dx * 0.44 - dz * k, 1.6, dz * 0.44 + dx * k, 0.15, 0.17, 0.15, tono(PIEDRA, 1.02));
    // Cadena y farolito de la brasa.
    for (let k = 0; k < 3; k++) m.viga([k % 2 ? 0.012 : -0.012, 1.6 - k * 0.07, 0], [k % 2 ? -0.012 : 0.012, 1.54 - k * 0.07, 0], 0.02, HIERRO);
    m.tronco(0, 1.36, 0, 0.09, 0.02, 0.05, herraje, 6); m.tronco(0, 1.1, 0, 0.05, 0.09, 0.03, herraje, 6);
  },
  brillo(m) { m.cristal(0, 1.13, 0, 0.065, 0.23, '#ffb445'); },
};
