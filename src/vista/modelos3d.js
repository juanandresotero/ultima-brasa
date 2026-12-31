// Todo lo que se construye o se encuentra, visto con los ojos del héroe. Mismos colores que desde arriba: uno por torre.
// Cada receta: cuerpo(m, d), y si hace falta brillo(m, d), lo que alumbra solo, y giro(m, d), lo que apunta hacia +x.
import { CONSTRUCCIONES } from '../datos.js';
import { ARBOL_3D } from './adornos3d.js';
import { C } from './plano.js';
import { APAGA_BRILLO, Malla, tono } from './malla.js';
import { CARCEL_3D } from './carcel3d.js';
import { PUERTA_3D } from './puertas3d.js';
import { forma, TORRES } from './torres.js';

const [, VERDE] = C.verde; const [, ROJO] = C.rojo; const [, CELESTE] = C.celeste; const [, NARANJA] = C.naranja; const [, VIOLETA] = C.violeta;
const [, ARENA] = C.arena; const [, ROSA] = C.rosa; const [, AZUL] = C.azul; const [, CARBON] = C.carbon; const [, CREMA] = C.crema; const [, ORO] = C.oro;
const [, MARRON] = C.marron; const [, GRIS] = C.gris; const [, OXIDO] = C.oxido; const [, TURQUESA] = C.turquesa; const [, ACERO] = C.acero; const [, FUEGO] = C.fuego;
const LLAMA = '#ffb445';
const tintes = (nombre) => C[nombre][1];
const banda = (nivel) => (nivel >= 7 ? ORO : CARBON);
const llama = (m, x, y, z, r, alto) => { m.cristal(x, y, z, r, alto, FUEGO); m.cristal(x + r * 0.5, y, z + r * 0.4, r * 0.55, alto * 0.6, LLAMA, r * 0.3, 0); m.cristal(x - r * 0.5, y, z - r * 0.4, r * 0.55, alto * 0.65, LLAMA, -r * 0.3, 0); };
const enRonda = (n, r, f, giro = 0) => { for (let i = 0; i < n; i++) { const a = giro + (i / n) * Math.PI * 2; f(Math.cos(a) * r, Math.sin(a) * r, i, a); } };

// Muro de bloques trabados, cada uno con su tono: se lee la piedra de cerca. Apenas más alto que los ojos del héroe:
// tapa a quien está parado y deja ver las torres por encima.
const muro = (tinte, extra) => ({ cuerpo(m, d) {
  m.caja(0, 0, 0, 0.94, 0.89, 0.94, tono(tinte, 0.42));
  for (let f = 0; f < 3; f++) for (const lado of [-1, 1]) for (const de of [0, 1]) for (let k = 0; k < 3; k++) {
    const [largo, en] = f % 2 ? [[0.24, -0.38], [0.5, 0], [0.24, 0.38]][k] : [[0.48, -0.25], [0.48, 0.25], [0, 0]][k];
    if (!largo) continue;
    const t = tono(tinte, 0.86 + ((f * 5 + k * 3 + de * 2 + lado) % 6) * 0.055);
    if (de) m.caja(en, 0.02 + f * 0.295, lado * 0.46, largo, 0.275, 0.1, t); else m.caja(lado * 0.46, 0.02 + f * 0.295, en, 0.1, 0.275, largo, t);
  }
  m.caja(0, 0.89, 0, 1.03, 0.08, 1.03, d.nivel >= 7 ? ORO : tono(tinte, 0.95));
  for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) m.caja(x, 0.97, z, 0.27, 0.18, 0.27, tono(tinte, 1.05));
  extra?.(m);
} });
const farol = (vidrio, alto = 0) => ({
  cuerpo(m) { m.tronco(0, 0, 0, 0.3, 0.24, 0.14, GRIS, 6); m.viga([0, 0.1, 0], [0, 1.35 + alto, 0], 0.09, CARBON); m.tronco(0, 1.35 + alto, 0, 0.2, 0.2, 0.05, CARBON, 6); m.tronco(0, 1.78 + alto, 0, 0.26, 0.02, 0.22, CARBON, 6); enRonda(3, 0.17, (x, z) => m.viga([x, 1.38 + alto, z], [x, 1.8 + alto, z], 0.03, CARBON)); },
  brillo(m) { m.tronco(0, 1.42 + alto, 0, 0.12, 0.15, 0.34, vidrio, 6); },
});
const cobertizo = (m, d, techo) => { if (d.nivel < 3) return; for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) m.viga([x, 0, z], [x, 1.1, z], 0.08, MARRON); m.tronco(0, 1.1, 0, 0.72, 0.05, 0.42, d.nivel >= 7 ? ORO : techo, 4); };
const OFICIO = {
  madera(m, d) { for (const [y, z, k] of [[0.16, -0.21, 0.4], [0.16, 0.13, 0.43], [0.15, 0.42, 0.36], [0.45, -0.04, 0.41], [0.44, 0.27, 0.38]]) { m.rollo([-k, y, z], [k, y, z], 0.16, 0.15, '#7d5232', '#d9ab72'); for (const l of [-1, 1]) m.rollo([l * k, y, z], [l * (k + 0.012), y, z], 0.09, 0.09, '#b98550', '#efc890'); } cobertizo(m, d, VERDE); },
  piedra(m, d) { m.caja(-0.18, 0, 0.1, 0.5, 0.36, 0.6, GRIS); m.caja(0.22, 0, -0.18, 0.4, 0.5, 0.42, tono(GRIS, 0.9)); m.caja(-0.1, 0.36, 0, 0.34, 0.3, 0.36, tono(GRIS, 1.1)); if (d.nivel >= 3) { m.viga([0.42, 0, 0.4], [0.42, 1.4, 0.4], 0.1, MARRON); m.viga([0.45, 1.35, 0.4], [-0.25, 1.35, 0.1], 0.09, MARRON); m.viga([-0.25, 1.35, 0.1], [-0.25, 0.75, 0.1], 0.03, CREMA); } },
  hierro(m) { m.tronco(0, 0, 0, 0.45, 0.32, 0.75, OXIDO, 6); m.tronco(0.12, 0.7, -0.12, 0.13, 0.11, 0.6, CARBON, 6); },
  cristal(m, d) { m.tronco(0, 0, 0, 0.46, 0.4, 0.12, d.nivel >= 7 ? ORO : CARBON, 6); },
};
const BRILLO_OFICIO = {
  hierro: (m) => m.caja(0.36, 0.08, 0, 0.12, 0.3, 0.26, LLAMA),
  cristal(m) { m.cristal(0, 0.1, 0, 0.2, 1, TURQUESA); m.cristal(-0.25, 0.1, 0.1, 0.13, 0.6, TURQUESA, -0.12, 0); m.cristal(0.24, 0.1, -0.12, 0.13, 0.65, TURQUESA, 0.12, 0); },
};
const mina = (extra) => ({ cuerpo(m, d) { OFICIO[d.recurso](m, d); extra?.(m); }, brillo: (m, d) => BRILLO_OFICIO[d.recurso]?.(m, d) });
const arco = (m, r, tinte) => { m.viga([-0.35, 0, 0], [0.42, 0, 0], 0.08, MARRON); m.viga([0.24, 0, 0], [0.02, 0, r], 0.07, tinte); m.viga([0.24, 0, 0], [0.02, 0, -r], 0.07, tinte); m.viga([0.02, 0, r], [-0.22, 0, 0], 0.02, CREMA); m.viga([0.02, 0, -r], [-0.22, 0, 0], 0.02, CREMA); m.viga([0.42, 0, 0], [0.62, 0, 0], 0.1, CREMA, 0.01); };

/** `alto`: a qué altura va la pieza que gira, y de dónde salen los disparos. */
export const RECETAS_3D = {
  nucleo: { alto: 1.4, cuerpo(m) { m.tronco(0, 0, 0, 0.78, 0.7, 0.2, GRIS, 6); m.tronco(0, 0.2, 0, 0.55, 0.46, 0.22, CARBON, 6); enRonda(6, 0.62, (x, z) => { m.tronco(x, 0.2, z, 0.08, 0.06, 0.55, GRIS, 6); m.cristal(x, 0.75, z, 0.07, 0.2, ORO); }); }, brillo: (m) => { m.cristal(0, 0.55, 0, 0.34, 1.15, NARANJA); m.aro(0, 1.05, 0, 0.52, 0.035, LLAMA); } },
  hoguera: { alto: 1.4, cuerpo(m) { enRonda(9, 0.5, (x, z, i) => m.bola(x, 0.1, z, 0.17, i % 2 ? GRIS : tono(GRIS, 0.8), 5)); enRonda(4, 0.36, (x, z) => m.viga([x, 0.05, z], [-x * 0.2, 0.7, -z * 0.2], 0.12, MARRON)); }, brillo: (m) => { llama(m, 0, 0.2, 0, 0.34, 1.7); llama(m, 0.1, 0.1, 0.12, 0.26, 1.1); } },
  santuario: { cuerpo(m) { m.tronco(0, 0, 0, 0.6, 0.56, 0.14, CREMA, 8); enRonda(6, 0.45, (x, z) => { m.tronco(x, 0.14, z, 0.07, 0.06, 1.1, CREMA, 6); m.caja(x, 1.24, z, 0.18, 0.08, 0.18, ORO); }); }, brillo: (m) => m.cristal(0, 0.3, 0, 0.16, 0.7, LLAMA) },
  mina: mina(), minaProfunda: mina((m) => m.aro(0, 0.12, 0, 0.5, 0.08, ORO)), minaFortin: { ...mina((m) => enRonda(4, 0.46, (x, z) => m.caja(x, 0, z, 0.24, 0.42, 0.24, GRIS), Math.PI / 4)), alto: 1.2, giro: (m) => arco(m, 0.26, CREMA) },
  deposito: { cuerpo(m) { m.tronco(0, 0, 0, 0.42, 0.42, 0.95, MARRON, 10); for (const y of [0.2, 0.68]) m.aro(0, y, 0, 0.41, 0.06, ORO, 10); m.tronco(0, 0.95, 0, 0.55, 0.05, 0.42, OXIDO, 10); } },
  muro: muro('#8b9196'),
  puerta: PUERTA_3D,
  muroPuas: muro('#8f7a58', (m) => enRonda(8, 0.42, (x, z) => m.tronco(x, 0.98, z, 0.06, 0, 0.32, CREMA, 4))),
  muroHierro: muro('#75838e', (m) => { for (const [x, z] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) for (const y of [0.3, 0.74]) m.bola(x, y, z, 0.05, CARBON, 5); }),

  flechas: { alto: 1.75, cuerpo(m, d) { const e = forma(d.nivel); m.tronco(0, 0, 0, 0.44, 0.4, 0.16, banda(d.nivel)); m.tronco(0, 0.16, 0, 0.31, 0.25, 1.15, VERDE); m.tronco(0, 1.31, 0, 0.3, 0.44, 0.16, tono(VERDE, 0.8)); enRonda(6, 0.37, (x, z) => m.caja(x, 1.47, z, 0.14, 0.15, 0.14, VERDE)); if (e === 3) enRonda(4, 0.44, (x, z) => m.viga([x, 1.35, z], [x * 1.4, 1.95, z * 1.4], 0.08, ORO, 0.01), 0.8); }, giro: (m, d) => arco(m, 0.4, d.nivel >= 9 ? ORO : MARRON) },
  // El cuartel: un galpón de troncos con su portón, dos escudos y el estandarte de la brasa.
  cuartel: { alto: 1, cuerpo(m, d) {
    const e = forma(d.nivel);
    m.caja(0, 0, 0, 0.86, 0.64, 0.86, MARRON); for (const x of [-0.43, 0.43]) for (const z of [-0.43, 0.43]) m.viga([x, 0, z], [x, 0.7, z], 0.11, tono(MARRON, 0.65));
    m.tronco(0, 0.64, 0, 0.7, e >= 2 ? 0.5 : 0.04, e >= 2 ? 0.2 : 0.46, e === 3 ? ORO : e === 2 ? GRIS : tono(MARRON, 0.55), 4);
    if (e >= 2) enRonda(4, 0.42, (x, z) => m.caja(x, 0.84, z, 0.2, 0.16, 0.2, e === 3 ? ORO : GRIS), Math.PI / 4);
    for (const l of [-1, 1]) { m.caja(l * 0.44, 0, 0, 0.03, 0.44, 0.28, '#14100c'); for (const k of [-1, 1]) m.rollo([l * 0.44, 0.44, k * 0.27], [l * 0.47, 0.44, k * 0.27], 0.1, 0.1, NARANJA, CREMA, 9); }
    m.viga([-0.3, 0.64, -0.3], [-0.3, 1.8, -0.3], 0.035, CREMA); m.caja(-0.13, 1.44, -0.3, 0.32, 0.3, 0.025, e === 3 ? ORO : NARANJA);
  } },
  canon: { alto: 0.72, cuerpo(m, d) { m.tronco(0, 0, 0, 0.47, 0.42, 0.3, CARBON, 10); m.tronco(0, 0.3, 0, 0.36, 0.3, 0.16, d.nivel >= 7 ? ORO : tono(ROJO, 0.7), 10); }, giro(m, d) { const e = forma(d.nivel); m.bola(0, 0, 0, 0.27, ROJO, 8); for (const z of e === 3 ? [-0.14, 0.14] : [0]) { m.viga([0, 0, z], [0.62, 0.05, z], e === 3 ? 0.2 : 0.28, ROJO); m.viga([0.58, 0.05, z], [0.7, 0.06, z], e === 3 ? 0.26 : 0.36, banda(d.nivel)); } } },
  hielo: { alto: 1.4, cuerpo(m, d) { m.tronco(0, 0, 0, 0.46, 0.38, 0.14, d.nivel >= 7 ? ORO : tono(CELESTE, 0.6), 6); }, brillo(m, d) { const e = forma(d.nivel); m.cristal(0, 0.1, 0, 0.23, 1.25 + e * 0.2, CELESTE); enRonda(2 + e, 0.26, (x, z) => m.cristal(x, 0.1, z, 0.13, 0.6 + e * 0.1, CELESTE, x * 0.6, z * 0.6)); } },
  brasero: { alto: 1, cuerpo(m, d) { m.tronco(0, 0, 0, 0.42, 0.36, 0.14, CARBON); m.tronco(0, 0.14, 0, 0.14, 0.14, 0.32, CARBON, 6); m.tronco(0, 0.46, 0, 0.2, 0.45, 0.34, NARANJA); if (d.nivel >= 6) enRonda(4, 0.42, (x, z) => m.viga([x, 0.7, z], [x * 1.35, 1.15, z * 1.35], 0.1, d.nivel >= 9 ? ORO : CREMA, 0.01)); }, brillo: (m) => llama(m, 0, 0.74, 0, 0.24, 0.8) },
  tesla: { alto: 1.65, cuerpo(m, d) { m.tronco(0, 0, 0, 0.44, 0.38, 0.14, CARBON); m.tronco(0, 0.14, 0, 0.32, 0.09, 1.25, VIOLETA); for (let i = 0; i <= forma(d.nivel); i++) m.aro(0, 0.45 + i * 0.24, 0, 0.32 - i * 0.05, 0.07, d.nivel >= 7 ? ORO : tono(VIOLETA, 0.7), 8); }, brillo: (m) => m.bola(0, 1.62, 0, 0.2, '#e4d2ff', 8) },
  esporas: { alto: 1.2, cuerpo(m, d) { const hongo = (x, z, r, h) => { m.tronco(x, 0, z, r * 0.4, r * 0.3, h, CREMA, 7); m.tronco(x, h, z, r, r * 0.75, r * 0.3, ROSA); m.tronco(x, h + r * 0.3, z, r * 0.75, r * 0.15, r * 0.45, tono(ROSA, 1.12)); }; hongo(0, 0, 0.42, 0.75); const e = forma(d.nivel); if (e >= 1) hongo(0.3, 0.26, 0.2, 0.36); if (e >= 2) hongo(-0.3, 0.24, 0.2, 0.45); if (e === 3) m.aro(0, 1, 0, 0.4, 0.06, ORO, 8); } },
  ballesta: { alto: 1.02, cuerpo(m, d) { m.tronco(0, 0, 0, 0.6, 0.3, 0.8, ARENA, 4); m.tronco(0, 0.8, 0, 0.26, 0.26, 0.12, banda(d.nivel)); }, giro: (m, d) => { arco(m, 0.6, d.nivel >= 9 ? ORO : ARENA); m.viga([-0.4, -0.05, 0], [0.4, -0.05, 0], 0.12, tono(ARENA, 0.7)); } },
  mortero: { alto: 0.6, cuerpo(m, d) { m.tronco(0, 0, 0, 0.48, 0.44, 0.26, CARBON, 10); m.tronco(0, 0.26, 0, 0.38, 0.34, 0.12, d.nivel >= 7 ? ORO : AZUL, 10); }, giro(m, d) { m.bola(0, 0, 0, 0.27, AZUL, 8); m.viga([0, 0, 0], [0.32, 0.5, 0], 0.4, AZUL); m.viga([0.29, 0.45, 0], [0.36, 0.56, 0], 0.5, banda(d.nivel)); } },

  fuelle: { alto: 1.4, cuerpo(m, d) { const n = 2 + Math.min(2, forma(d.nivel)); m.tronco(0, 0, 0, 0.45, 0.42, 0.12, CARBON); for (let i = 0; i < n; i++) { m.tronco(0, 0.12 + i * 0.26, 0, 0.3, 0.3, 0.12, CREMA); m.tronco(0, 0.24 + i * 0.26, 0, 0.4, 0.4, 0.14, tintes('menta')); } m.tronco(0, 0.12 + n * 0.26, 0, 0.16, 0.28, 0.24, banda(d.nivel)); } },
  sierra: { alto: 0.7, cuerpo(m, d) { m.tronco(0, 0, 0, 0.46, 0.4, 0.2, CARBON); m.tronco(0, 0.2, 0, 0.12, 0.12, 0.5, banda(d.nivel), 6); m.tronco(0, 0.66, 0, 0.42, 0.42, 0.05, ACERO, 16); enRonda(12, 0.42, (x, z) => m.viga([x, 0.685, z], [x * 1.25 - z * 0.15, 0.685, z * 1.25 + x * 0.15], 0.1, ACERO, 0.01)); m.tronco(0, 0.7, 0, 0.12, 0.08, 0.1, CARBON, 6); } },
  catapulta: { alto: 0.75, cuerpo(m, d) { m.caja(0, 0.12, 0, 0.8, 0.2, 0.6, tintes('ocre')); for (const [x, z] of [[-0.3, -0.36], [0.3, -0.36], [-0.3, 0.36], [0.3, 0.36]]) m.tronco(x, 0, z, 0.15, 0.15, 0.1, MARRON); for (const z of [-0.24, 0.24]) { m.viga([-0.3, 0.3, z], [0, 0.8, z], 0.08, tintes('ocre')); m.viga([0.3, 0.3, z], [0, 0.8, z], 0.08, tintes('ocre')); } m.viga([0, 0.78, -0.3], [0, 0.78, 0.3], 0.09, banda(d.nivel)); }, giro(m) { m.viga([-0.6, 0.25, 0], [0.35, -0.12, 0], 0.09, MARRON); m.bola(-0.62, 0.33, 0, 0.17, GRIS, 7); m.caja(0.35, -0.3, 0, 0.18, 0.2, 0.2, CARBON); } },
  brea: { alto: 0.9, cuerpo(m, d) { enRonda(3, 0.34, (x, z) => m.viga([x, 0.3, z], [x * 1.25, 0, z * 1.25], 0.1, CARBON)); m.bola(0, 0.48, 0, 0.42, tintes('brea'), 10, 0.8); m.tronco(0, 0.66, 0, 0.4, 0.42, 0.1, banda(d.nivel), 10); }, brillo: (m) => m.tronco(0, 0.77, 0, 0.32, 0.32, 0.02, '#e58a1f', 10) },
  zarza: { alto: 0.9, cuerpo(m, d) { const T = tintes('vino'); enRonda(3 + forma(d.nivel), 0.2, (x, z) => m.viga([x, 0, z], [x * 2.1, 0.75, z * 2.1], 0.09, d.nivel >= 9 ? ORO : tintes('musgo'), 0.01)); m.cristal(0, 0.95, 0, 0.36, -0.85, T); for (const z of [-0.17, 0.17]) m.bola(0, 0.85, z, 0.24, T, 8); enRonda(3, 0.16, (x, z) => m.viga([x, 1, z], [x * 2, 1.35, z * 2], 0.06, CREMA, 0.01)); } },
  arpon: { alto: 0.95, cuerpo(m, d) { m.tronco(0, 0, 0, 0.44, 0.4, 0.14, CARBON); m.tronco(0, 0.14, 0, 0.32, 0.2, 0.6, tintes('turquesa')); m.tronco(0, 0.74, 0, 0.24, 0.24, 0.08, banda(d.nivel)); }, giro(m) { m.viga([-0.25, 0, 0], [0.35, 0, 0], 0.22, tintes('turquesa')); m.viga([0.3, 0, 0], [0.75, 0, 0], 0.05, CREMA); m.viga([0.72, 0, 0], [0.95, 0, 0], 0.2, ACERO, 0.01); m.bola(-0.3, 0, 0, 0.17, MARRON, 7); } },
  guillotina: { alto: 1.4, cuerpo(m, d) { m.caja(0, 0, 0, 0.5, 0.14, 0.9, MARRON); for (const z of [-0.34, 0.34]) m.caja(0, 0.14, z, 0.12, 1.55, 0.12, CREMA); m.caja(0, 1.62, 0, 0.16, 0.14, 0.92, d.nivel >= 7 ? ORO : ROJO); m.prisma([[-0.03, 0.9, -0.28], [0.03, 0.9, -0.28], [0.03, 1.15, 0.28], [-0.03, 1.15, 0.28]], [[-0.03, 1.5, -0.28], [0.03, 1.5, -0.28], [0.03, 1.5, 0.28], [-0.03, 1.5, 0.28]], ACERO); } },
  cuervos: { alto: 1.3, cuerpo(m, d) { m.tronco(0, 0, 0, 0.1, 0.09, 0.75, MARRON, 6); m.caja(0, 0.72, 0, 0.6, 0.55, 0.6, tintes('noche')); m.tronco(0, 1.27, 0, 0.56, 0.03, 0.42, d.nivel >= 9 ? ORO : CARBON, 4); m.bola(0, 1.78, 0, 0.1, '#1b1f26', 6, 0.8); m.viga([-0.2, 1.76, 0], [0.2, 1.82, 0], 0.08, '#1b1f26', 0.01); }, brillo(m) { for (const [x, z] of [[0.31, 0], [-0.31, 0], [0, 0.31], [0, -0.31]]) m.bola(x, 1, z, 0.05, '#ffd76a', 5); } },
  molinete: { alto: 0.85, cuerpo(m, d) { enRonda(3, 0.12, (x, z) => m.viga([x, 0.6, z], [x * 3.5, 0, z * 3.5], 0.09, CARBON)); m.tronco(0, 0.35, 0, 0.2, 0.24, 0.35, tintes('musgo')); if (d.nivel >= 6) m.tronco(0, 0.62, 0, 0.28, 0.28, 0.08, banda(d.nivel)); }, giro(m, d) { m.viga([-0.25, 0, 0], [0.2, 0, 0], 0.32, tintes('musgo')); for (const [y, z] of [[0.08, 0], [-0.04, 0.08], [-0.04, -0.08]]) m.viga([0.15, y, z], [0.7, y, z], 0.06, CARBON); m.viga([0.56, 0, 0], [0.63, 0, 0], 0.26, banda(d.nivel)); } },
  minera: { alto: 0.7, cuerpo(m, d) { m.tronco(0, 0, 0, 0.6, 0.48, 0.42, OXIDO, 4); m.tronco(0, 0.42, 0, 0.32, 0.32, 0.05, banda(d.nivel)); m.bola(0, 0.66, 0, 0.24, CARBON, 8); enRonda(6, 0.2, (x, z) => m.viga([x, 0.72, z], [x * 1.8, 0.86, z * 1.8], 0.06, ACERO, 0.01)); }, brillo: (m) => m.bola(0, 0.9, 0, 0.06, '#ff4a3a', 6) },
  espejo: { alto: 1.3, cuerpo(m, d) { enRonda(3, 0.08, (x, z) => m.viga([x, 0.95, z], [x * 5, 0, z * 5], 0.07, MARRON)); enRonda(12, 0.42, (y, z) => m.viga([0, 1.3 + y, z], [0, 1.3 + y * 1.12, z * 1.12], 0.2, banda(d.nivel))); }, brillo: (m) => m.cristal(0, 0.92, 0, 0.36, 0.76, '#e3cc5c') },
  campana: { alto: 1.1, cuerpo(m, d) { for (const z of [-0.42, 0.42]) m.viga([0, 0, z], [0, 1.6, z * 0.8], 0.12, MARRON); m.viga([0, 1.58, -0.45], [0, 1.58, 0.45], 0.14, d.nivel >= 7 ? ORO : MARRON); const T = tintes('bronce'); m.tronco(0, 0.55, 0, 0.36, 0.24, 0.3, T, 10); m.tronco(0, 0.85, 0, 0.24, 0.2, 0.45, T, 10); m.tronco(0, 1.3, 0, 0.2, 0.06, 0.18, T, 10); m.bola(0, 0.5, 0, 0.1, CARBON, 6); } },
  ojo: { alto: 1.25, cuerpo(m, d) { const T = tintes('malva'); m.tronco(0, 0, 0, 0.36, 0.16, 0.95, T, 6); m.bola(0, 1.25, 0, 0.34, CREMA, 9); if (d.nivel >= 3) for (const z of [-1, 1]) m.viga([0, 1.45, z * 0.2], [0, 1.95, z * 0.45], 0.13, d.nivel >= 9 ? ORO : T, 0.01); }, brillo: (m) => { for (const x of [0.29, -0.29]) m.bola(x, 1.25, 0, 0.13, '#a85fc4', 7); } },
  prisma: { alto: 1.1, cuerpo(m, d) { m.tronco(0, 0, 0, 0.42, 0.36, 0.16, CARBON); m.tronco(0, 0.16, 0, 0.2, 0.16, 0.12, banda(d.nivel)); }, brillo(m, d) { m.tronco(0, 0.35, 0, 0.44, 0.01, 0.95 + forma(d.nivel) * 0.1, '#ddd8f2', 3); ['#c8675c', '#c9a550', '#6aa57c', '#6487b5'].forEach((t, i) => m.aro(0, 0.42 + i * 0.12, 0, 0.42 - i * 0.05, 0.035, t, 3)); } },
  alambique: { alto: 1.2, cuerpo(m, d) { m.tronco(0, 0, 0, 0.36, 0.34, 0.14, CARBON); m.tronco(0, 0.8, 0, 0.11, 0.11, 0.35, tintes('perla'), 8); m.tronco(0, 1.12, 0, 0.17, 0.17, 0.09, banda(d.nivel), 8); m.viga([0.1, 1.08, 0], [0.45, 0.9, 0], 0.07, tintes('bronce')); m.viga([0.45, 0.9, 0], [0.45, 0.1, 0], 0.07, tintes('bronce')); }, brillo: (m) => m.bola(0, 0.5, 0, 0.36, tintes('lima'), 10) },
  cohetes: { alto: 0.95, cuerpo(m, d) { const n = 2 + (forma(d.nivel) > 1 ? 1 : 0); for (const z of [-0.25, 0.25]) m.viga([0, 0.45, z], [0, 0, z * 1.5], 0.1, CARBON); m.caja(0, 0.4, 0, 0.55, n * 0.24, 0.85, tintes('coral'), banda(d.nivel)); for (let f = 0; f < n; f++) for (const z of [-0.26, 0, 0.26]) m.viga([0.2, 0.52 + f * 0.23, z], [0.45, 0.52 + f * 0.23, z], 0.15, CREMA, 0.02); } },

  // Las siete de la versión 198.
  cerbatana: { alto: 1.25, cuerpo(m, d) { const T = tintes('oliva'); enRonda(3, 0.1, (x, z) => m.viga([x, 1.05, z], [x * 4.5, 0, z * 4.5], 0.08, T)); m.tronco(0, 1.02, 0, 0.3, 0.3, 0.07, banda(d.nivel), 6); if (d.nivel >= 6) m.aro(0, 0.55, 0, 0.26, 0.04, MARRON, 6); }, giro(m, d) { m.viga([-0.35, 0, 0], [0.85, 0, 0], 0.07, tintes('oliva')); m.viga([-0.5, 0, 0], [-0.3, 0, 0], 0.16, d.nivel >= 9 ? ORO : ROJO, 0.02); } },
  trabuco: { alto: 0.7, cuerpo(m, d) { m.caja(0, 0.1, 0, 0.7, 0.3, 0.55, MARRON); for (const [x, z] of [[-0.25, -0.33], [0.25, -0.33], [-0.25, 0.33], [0.25, 0.33]]) m.tronco(x, 0, z, 0.16, 0.16, 0.09, CARBON, 8); m.tronco(0, 0.4, 0, 0.2, 0.2, 0.1, banda(d.nivel), 6); }, giro(m, d) { const T = tintes('plomo'); m.viga([-0.3, 0, 0], [0.4, 0, 0], 0.22, T); m.viga([0.38, 0, 0], [0.75, 0, 0], 0.2, d.nivel >= 9 ? ORO : T, 0.5); m.bola(-0.32, 0, 0, 0.14, MARRON, 6); } },
  boleadoras: { alto: 1.35, cuerpo(m, d) { const T = tintes('piel'); m.tronco(0, 0, 0, 0.4, 0.34, 0.14, GRIS, 6); m.tronco(0, 0.14, 0, 0.1, 0.08, 1.15, MARRON, 6); m.tronco(0, 1.25, 0, 0.18, 0.18, 0.08, banda(d.nivel), 6); m.viga([0, 0.8, 0], [0.3, 0.55, 0.1], 0.03, T); m.bola(0.3, 0.5, 0.1, 0.09, GRIS, 6); }, giro(m, d) { enRonda(3, 0.42, (x, z) => { m.viga([0, 0, 0], [x, 0, z], 0.03, tintes('piel')); m.bola(x, 0, z, 0.11, d.nivel >= 9 ? ORO : GRIS, 6); }); } },
  rompecorazas: { alto: 0.95, cuerpo(m, d) { const T = tintes('ciruela'); m.tronco(0, 0, 0, 0.5, 0.46, 0.16, GRIS, 8); m.tronco(0, 0.16, 0, 0.4, 0.26, 0.6, T, 4); m.tronco(0, 0.76, 0, 0.3, 0.3, 0.08, banda(d.nivel), 6); }, giro(m, d) { m.viga([-0.3, 0, 0], [0.5, 0, 0], 0.08, MARRON); m.caja(0.6, -0.2, 0, 0.3, 0.4, 0.62, tintes('ciruela'), d.nivel >= 9 ? ORO : ACERO); } },
  repetidora: { alto: 1, cuerpo(m, d) { m.tronco(0, 0, 0, 0.56, 0.3, 0.75, tintes('grana'), 4); m.tronco(0, 0.75, 0, 0.26, 0.26, 0.12, banda(d.nivel)); }, giro(m, d) { const T = tintes('grana'); arco(m, 0.5, d.nivel >= 9 ? ORO : T); m.caja(-0.02, 0.04, 0, 0.42, 0.26, 0.2, MARRON, CARBON); m.viga([-0.4, -0.05, 0], [0.4, -0.05, 0], 0.11, tono(T, 0.7)); } },
  grilletes: { alto: 1.3, cuerpo(m, d) { m.tronco(0, 0, 0, 0.46, 0.4, 0.14, CARBON); m.caja(0, 0.14, 0, 0.42, 1.2, 0.42, tono(GRIS, 0.6)); m.tronco(0, 1.34, 0, 0.34, 0.3, 0.08, banda(d.nivel), 4); for (const l of [-1, 1]) m.viga([0, 1, l * 0.22], [0, 0.25, l * 0.6], 0.035, CARBON); }, brillo(m) { const T = tintes('jade'); for (const x of [0.23, -0.23]) m.aro(x, 0.9, 0, 0.17, 0.035, T, 10, 'x'); for (const l of [-1, 1]) m.aro(0, 0.22, l * 0.6, 0.11, 0.03, T, 8); } },
  arcoLargo: { alto: 1.75, cuerpo(m, d) { const T = tintes('indigo'); m.tronco(0, 0, 0, 0.34, 0.24, 1.45, T, 6); m.tronco(0, 1.45, 0, 0.36, 0.4, 0.14, T, 6); m.tronco(0, 1.59, 0, 0.3, 0.3, 0.06, banda(d.nivel), 6); }, giro: (m, d) => arco(m, 0.85, d.nivel >= 9 ? ORO : tintes('indigo')) },

  estandarte: { cuerpo(m) { m.tronco(0, 0, 0, 0.3, 0.26, 0.16, GRIS, 6); m.viga([0, 0.1, 0], [0, 2.1, 0], 0.08, MARRON); m.viga([0, 1.95, -0.04], [0, 1.95, 0.55], 0.06, MARRON); m.caja(0, 1.05, 0.3, 0.03, 0.88, 0.44, CREMA); m.caja(0, 1.4, 0.3, 0.05, 0.2, 0.2, ORO); m.bola(0, 2.14, 0, 0.08, ORO, 6); } },
  taller: { cuerpo(m) { m.caja(0, 0, 0, 0.84, 0.7, 0.76, CREMA); m.caja(0.43, 0, -0.14, 0.04, 0.48, 0.24, MARRON); m.prisma([[-0.52, 0.7, -0.48], [0.52, 0.7, -0.48], [0.52, 0.7, 0.48], [-0.52, 0.7, 0.48]], [[-0.3, 1.15, -0.04], [0.3, 1.15, -0.04], [0.3, 1.15, 0.04], [-0.3, 1.15, 0.04]], TURQUESA); m.caja(-0.25, 0.8, 0.22, 0.16, 0.5, 0.16, CARBON); }, brillo: (m) => m.caja(0.43, 0.2, 0.2, 0.03, 0.22, 0.2, LLAMA) },
  farol: farol('#ffb347'), farolBlindado: { ...farol('#ffb347'), cuerpo(m) { farol('#ffb347').cuerpo(m); m.tronco(0, 0, 0, 0.42, 0.34, 0.62, '#75838e', 6); enRonda(6, 0.39, (x, z) => m.bola(x, 0.44, z, 0.04, CARBON, 5)); enRonda(4, 0.24, (x, z) => m.viga([x, 0.6, z], [x, 1.8, z], 0.045, '#75838e')); } }, farolVigia: farol('#ffe066', 0.55), farolSanador: farol('#a5ec7c'), farolHelado: farol('#a8e8ff'), farolGuerra: farol('#ff7a55'),
};

// Toda torre va parada sobre una base de piedra: así ninguna queda más baja que un muro. Las petisas llevan una más alta.
const ALTO_TORRE = 2.1;
const alturaDe = (receta) => { let tope = 0; for (const [parte, desde] of [['cuerpo', 0], ['brillo', 0], ['giro', receta.alto ?? 1]]) { const m = new Malla(); receta[parte]?.(m, { nivel: 1 }); for (let i = 1; i < m.v.length; i += 3) tope = Math.max(tope, desde + m.v[i]); } return tope; };
const basamento = (m, alto, tinte, nivel) => {
  m.tronco(0, 0, 0, 0.58, 0.54, 0.12, tono(GRIS, 0.75), 6);
  const hiladas = Math.max(1, Math.round((alto - 0.24) / 0.24));
  const h = (alto - 0.22) / hiladas;
  for (let i = 0; i < hiladas; i++) { const r = 0.5 - (i / hiladas) * 0.05 + (i % 2) * 0.015; m.tronco(0, 0.12 + i * h, 0, r, r - 0.012, h, tono(GRIS, [0.95, 0.82, 1.04, 0.88][i % 4]), 6); }
  m.tronco(0, alto - 0.1, 0, 0.54, 0.57, 0.1, nivel >= 7 ? ORO : tono(tinte, 0.85), 6);
  if (alto < 0.6) return;
  // Una tronera a cada lado, y el paño con el color de la torre.
  for (const l of [-1, 1]) { m.caja(l * 0.25, alto * 0.34, l * 0.4, 0.07, alto * 0.3, 0.07, '#14161c'); m.caja(-l * 0.1, alto - 0.12 - alto * 0.42, l * 0.44, 0.24, alto * 0.42, 0.05, tinte); }
};
for (const [tipo, receta] of Object.entries(RECETAS_3D)) {
  if (!CONSTRUCCIONES[tipo].torre) continue;
  const sube = Math.max(0.35, ALTO_TORRE - alturaDe(receta));
  const subir = (parte) => (m, d) => { const desde = m.v.length; parte(m, d); for (let i = desde + 1; i < m.v.length; i += 3) m.v[i] += sube; };
  const { cuerpo, brillo } = receta;
  receta.cuerpo = (m, d) => { basamento(m, sube, tintes(TORRES[tipo].color), d.nivel); subir(cuerpo)(m, d); };
  if (brillo) receta.brillo = subir(brillo);
  receta.alto = (receta.alto ?? 1) + sube;
}

// Todo lo que construiste va sobre una losa clara, con una brasa encendida en la esquina: se distingue del paisaje
// aunque tenga sus mismos colores. Los muros van sin brasa, que son muchos.
for (const [tipo, receta] of Object.entries(RECETAS_3D)) {
  const { cuerpo, brillo } = receta;
  const conBrasa = CONSTRUCCIONES[tipo].familia !== 'muro';
  receta.cuerpo = (m, d) => { m.caja(0, -0.06, 0, 1.1, 0.12, 1.1, '#cfc8b6', '#e4ddca'); if (conBrasa) m.tronco(0.45, 0.06, 0.45, 0.07, 0.09, 0.1, CARBON, 6); cuerpo(m, d); };
  if (conBrasa) receta.brillo = (m, d) => { brillo?.(m, d); m.cristal(0.45, 0.15, 0.45, 0.05, 0.2, LLAMA); };
}

// Lo que cubre las piedras en cada zona.
const CUBRE = { pradera: '#5f8a4c', bosque: '#7d7a48', montania: '#d3dce6', pantano: '#4f8a5c', abismo: '#7a5a96', desierto: '#d9b070' };
// La piedra parte distinto en cada zona, pero el color dice siempre qué da.
const rocas = (m, tinte, d) => (ROCAS[d.zona] ?? cantos)(m, tinte, d);
const ROCAS = {
  montania(m, t) { for (const [x, z, h, r, k] of [[0, 0, 1.05, 0.26, 1], [-0.28, 0.14, 0.7, 0.2, 0.85], [0.28, 0.1, 0.8, 0.19, 1.12], [0.06, -0.3, 0.55, 0.18, 0.92]]) { const aro = (q, y, dx) => [0, 1, 2, 3, 4].map((i) => [x + dx + Math.cos(i * 1.257 + x * 5) * q, y, z + Math.sin(i * 1.257 + x * 5) * q]); m.prisma(aro(r, 0, 0), aro(r * 0.72, h * 0.62, 0.02), tono(t, k)); m.prisma(aro(r * 0.72, h * 0.62, 0.02), aro(r * 0.2, h, 0.07), k === 1 ? CUBRE.montania : tono(t, k * 1.15)); } },
  desierto(m, t) { for (const [x, z, k] of [[-0.08, 0, 1], [0.3, 0.2, 0.55], [-0.3, -0.28, 0.45]]) { let y = 0; for (let i = 0; i < 4; i++) { const r = [0.36, 0.31, 0.35, 0.27][i] * k; m.tronco(x + i * 0.02, y, z, r, r * 0.95, 0.2 * k, tono(t, [0.85, 1.12, 0.95, 1.2][i]), 6); y += 0.2 * k; } } },
  abismo(m, t) { for (const [x, z, h, dx, dz] of [[0, 0, 1.15, 0.1, 0], [-0.24, 0.12, 0.8, -0.2, 0.05], [0.24, 0.14, 0.75, 0.22, 0.1], [0.04, -0.26, 0.65, 0, -0.2], [0.34, -0.16, 0.4, 0.15, -0.1]]) m.cristal(x, 0, z, 0.17, h, tono(t, 0.8 + h * 0.25), dx, dz); m.bola(0, 0.02, 0, 0.42, tono(t, 0.6), 6, 0.35); },
  pradera(m, t) { for (const [x, z, r, k] of [[0, 0, 0.34, 1], [-0.32, 0.18, 0.22, 0.88], [0.32, 0.16, 0.24, 1.1], [0.1, -0.33, 0.18, 0.95]]) m.bola(x, r * 0.62, z, r, tono(t, k), 9, 0.8); m.bola(-0.02, 0.45, 0, 0.2, CUBRE.pradera, 8, 0.4); },
};
const cantos = (m, tinte, { zona }) => { m.bola(-0.02, 0.41, 0, 0.24, CUBRE[zona], 6, 0.5); m.bola(0, 0.22, 0, 0.36, tinte, 6, 0.95); m.bola(-0.32, 0.13, 0.2, 0.23, tono(tinte, 0.85), 6); m.bola(0.32, 0.14, 0.16, 0.24, tono(tinte, 1.1), 6); m.bola(0.12, 0.1, -0.34, 0.19, tono(tinte, 0.9), 5); m.bola(-0.24, 0.06, -0.24, 0.1, tono(tinte, 1.05), 5); m.bola(0.44, 0.04, -0.14, 0.07, tono(tinte, 0.95), 5); };
const PIEDRA = '#c9bda2';
// Columna acanalada con su base. `rota`: termina en un borde quebrado en vez de capitel.
const columna = (m, x, z, alto, rota, musgo) => {
  m.caja(x, 0.16, z, 0.32, 0.08, 0.32, tono(PIEDRA, 0.8)); m.tronco(x, 0.24, z, 0.14, 0.13, 0.06, PIEDRA, 8);
  m.tronco(x, 0.3, z, 0.105, 0.09, alto, tono(PIEDRA, 0.84), 8);
  enRonda(9, 0.1, (dx, dz) => m.viga([x + dx, 0.3, z + dz], [x + dx * 0.87, 0.28 + alto, z + dz * 0.87], 0.034, tono(PIEDRA, 1.06)));
  if (rota) { m.cristal(x + 0.02, 0.26 + alto, z, 0.085, 0.17, tono(PIEDRA, 0.95), 0.05, 0.03); m.bola(x - 0.03, 0.3 + alto, z - 0.03, 0.08, musgo, 5, 0.5); return; }
  m.tronco(x, 0.3 + alto, z, 0.1, 0.17, 0.09, PIEDRA, 8); m.caja(x, 0.39 + alto, z, 0.36, 0.07, 0.36, tono(PIEDRA, 1.05));
};
const gradas = (m, musgo) => {
  m.caja(0, 0, 0, 1.2, 0.08, 1.12, tono(PIEDRA, 0.6)); m.caja(0, 0.08, 0, 1.04, 0.08, 0.96, tono(PIEDRA, 0.72));
  for (const [x, z, k] of [[-0.26, -0.22, 1.02], [0.24, -0.25, 0.9], [-0.23, 0.24, 0.94], [0.27, 0.22, 1.06]]) m.caja(x, 0.155, z, 0.45, 0.02, 0.42, tono(PIEDRA, 0.8 * k));
  for (const [x, z, r] of [[-0.55, 0.42, 0.16], [0.5, -0.5, 0.13], [0.12, 0.54, 0.11]]) m.bola(x, 0.06, z, r, musgo, 6, 0.5);
};
const escombro = (m, puntos) => puntos.forEach(([x, z, r], i) => m.bola(x, r * 0.5, z, r, tono(PIEDRA, 0.75 + (i % 3) * 0.12), 5, 0.8));
const RUINAS = [
  // Templo: dos columnas que todavía cargan su dintel, y dos quebradas.
  (m, musgo) => { gradas(m, musgo); columna(m, -0.36, -0.32, 1.25, false, musgo); columna(m, 0.36, -0.32, 1.25, false, musgo); columna(m, -0.36, 0.32, 0.5, true, musgo); columna(m, 0.36, 0.32, 0.82, true, musgo);
    m.caja(0, 1.71, -0.32, 1.16, 0.17, 0.3, PIEDRA); m.caja(0, 1.88, -0.32, 1.26, 0.06, 0.38, tono(PIEDRA, 0.86)); m.prisma([[-0.58, 1.94, -0.46], [0.2, 1.94, -0.46], [0.2, 1.94, -0.18], [-0.58, 1.94, -0.18]], [[-0.05, 2.18, -0.46], [0.12, 2.2, -0.46], [0.12, 2.2, -0.18], [-0.05, 2.18, -0.18]], tono(PIEDRA, 0.94));
    m.rollo([-0.05, 0.26, 0.42], [0.2, 0.26, -0.02], 0.1, 0.09, tono(PIEDRA, 0.9)); m.bola(-0.4, 1.95, -0.3, 0.11, musgo, 6, 0.45); escombro(m, [[0.62, 0.3, 0.1], [-0.66, -0.1, 0.12]]); },
  // Arco partido: un lado sube hasta la clave y el otro se vino abajo.
  (m, musgo) => { gradas(m, musgo); for (let i = 0; i < 4; i++) m.caja(-0.4 + (i % 2) * 0.012, 0.16 + i * 0.27, 0, 0.3, 0.26, 0.42, tono(PIEDRA, 0.86 + (i % 3) * 0.09)); for (let i = 0; i < 2; i++) m.caja(0.4, 0.16 + i * 0.27, 0, 0.3, 0.26, 0.42, tono(PIEDRA, 0.98 - i * 0.12));
    for (let i = 0; i < 5; i++) { const [a, b] = [i, i + 0.93].map((k) => Math.PI - k * 0.36); const p = (r, t, z) => [Math.cos(t) * r, 1.24 + Math.sin(t) * r, z]; m.prisma([p(0.27, a, -0.2), p(0.54, a, -0.2), p(0.54, a, 0.2), p(0.27, a, 0.2)], [p(0.27, b, -0.2), p(0.54, b, -0.2), p(0.54, b, 0.2), p(0.27, b, 0.2)], tono(PIEDRA, 0.88 + (i % 2) * 0.14)); }
    m.bola(0.4, 0.72, 0, 0.17, musgo, 6, 0.4); m.bola(-0.3, 1.68, 0.02, 0.13, musgo, 6, 0.5); m.viga([0.1, 0.26, 0.36], [0.42, 0.3, 0.5], 0.2, tono(PIEDRA, 0.9)); escombro(m, [[0.05, -0.36, 0.13], [0.66, 0.16, 0.13], [0.3, -0.56, 0.1]]); },
  // Guardián: una estatua encapuchada sin rostro sobre su pedestal, con una columna caída a los pies.
  (m, musgo) => { gradas(m, musgo); m.caja(0, 0.16, -0.12, 0.56, 0.4, 0.5, tono(PIEDRA, 0.78)); m.caja(0, 0.56, -0.12, 0.64, 0.07, 0.58, PIEDRA);
    m.tronco(0, 0.63, -0.12, 0.24, 0.15, 0.72, tono(PIEDRA, 0.92), 8); enRonda(8, 0.215, (x, z) => m.viga([x, 0.63, z - 0.12], [x * 0.62, 1.32, z * 0.62 - 0.12], 0.05, tono(PIEDRA, 1.04)));
    m.tronco(0, 1.33, -0.12, 0.2, 0.1, 0.13, PIEDRA, 8); m.bola(0, 1.55, -0.12, 0.14, PIEDRA, 8, 1.15); m.bola(0, 1.54, -0.04, 0.095, '#2a2a30', 8, 1.2);
    for (const l of [-1, 1]) m.viga([l * 0.19, 1.33, -0.12], [l * 0.06, 1.02, 0.1], 0.1, PIEDRA, 0.07); m.viga([0, 0.63, 0.13], [0, 1.2, 0.13], 0.05, tono(PIEDRA, 0.75)); m.bola(0.15, 1.42, -0.16, 0.08, musgo, 6, 0.5);
    m.rollo([-0.55, 0.26, 0.42], [0.3, 0.26, 0.36], 0.11, 0.1, tono(PIEDRA, 0.95)); escombro(m, [[0.48, 0.42, 0.12], [-0.58, -0.3, 0.1]]); },
];
/** Lo que se encuentra en el mundo. */
export const HALLADO_3D = {
  ...CARCEL_3D,
  madera: { cuerpo: (m, { zona }) => ARBOL_3D[zona](m) },
  piedra: { cuerpo: (m, d) => rocas(m, '#8d979d', d) },
  hierro: { cuerpo(m, d) { rocas(m, '#5a4b47', d); for (const [x, y, z] of [[0.2, 0.42, 0.18], [-0.12, 0.48, 0.2], [-0.32, 0.3, 0.3], [0.38, 0.32, 0.3], [0, 0.5, -0.2]]) m.bola(x, y, z, 0.08, OXIDO, 5); } },
  cristal: { cuerpo: (m) => m.bola(0, 0, 0, 0.4, '#5a6670', 6, 0.4), brillo(m) { m.cristal(0, 0, 0, 0.17, 1.05, '#6fe3e1'); m.cristal(-0.24, 0, 0.12, 0.11, 0.6, '#6fe3e1', -0.15, 0.05); m.cristal(0.24, 0, 0.08, 0.12, 0.65, '#6fe3e1', 0.15, 0); } },
  ruina: { cuerpo(m, { zona, forma: cual }) { RUINAS[cual](m, CUBRE[zona]); }, brillo: (m) => enRonda(4, 0.72, (x, z, i) => { if (i !== 2) m.viga([x, 0.17, z], [x * 0.93, 0.18, z * 0.93], 0.07, '#ffb45c', 0.02); }, 0.5) },
  altar: { alto: 0.86, cuerpo(m) { m.tronco(0, 0, 0, 0.62, 0.58, 0.1, tono(GRIS, 0.8)); m.tronco(0, 0.1, 0, 0.48, 0.44, 0.1, GRIS); m.tronco(0, 0.2, 0, 0.16, 0.24, 0.5, CREMA, 7); enRonda(4, 0.5, (x, z) => { m.viga([x, 0.08, z], [x * 1.12, 0.8, z * 1.12], 0.13, CREMA, 0.09); m.viga([x * 1.12, 0.8, z * 1.12], [x * 0.8, 1.22, z * 0.8], 0.09, CREMA, 0.03); }, 0.78); },
    brillo(m) { m.aro(0, 0.21, 0, 0.36, 0.03, '#b89cff', 18); m.bola(0, 0.72, 0, 0.13, '#cdb8ff', 7, 0.35); }, giro: (m) => { m.cristal(0, 0, 0, 0.15, 0.6, '#b89cff'); enRonda(3, 0.33, (x, z) => m.cristal(x, 0.2, z, 0.035, 0.14, '#e4d8ff')); } },
  apagada: { cuerpo(m) { enRonda(9, 0.5, (x, z) => m.bola(x, 0.1, z, 0.17, '#59636a', 5)); enRonda(4, 0.36, (x, z) => m.viga([x, 0.05, z], [-x * 0.2, 0.7, -z * 0.2], 0.12, '#2b272a')); } },
  piedraOscura: { cuerpo(m) { m.cristal(0, 0, 0, 0.42, 2.3, '#17121d'); m.cristal(0.3, 0, 0.2, 0.2, 1.1, '#221a2a', 0.2, 0.1); m.cristal(-0.3, 0, -0.1, 0.2, 1.3, '#221a2a', -0.2, 0); }, brillo(m) { for (const [y, a] of [[0.5, 0], [0.95, 2], [1.4, 4]]) m.viga([Math.cos(a) * 0.4, y, Math.sin(a) * 0.4], [Math.cos(a + 0.6) * 0.42, y + 0.4, Math.sin(a + 0.6) * 0.42], 0.05, '#ff6b57'); } },
  alas: { cuerpo(m) { m.tronco(0, 0, 0, 0.36, 0.3, 0.14, GRIS, 6); }, brillo(m) { for (const l of [-1, 1]) for (let i = 0; i < 4; i++) m.viga([0, 0.7, l * 0.06], [0, 1.5 - i * 0.32, l * (0.75 - i * 0.12)], 0.12, i % 2 ? '#ffd98f' : '#ff8a2c', 0.01); } },
  minaPuesta: { cuerpo: (m) => { m.tronco(0, 0, 0, 0.24, 0.16, 0.1, CARBON); }, brillo: (m) => m.bola(0, 0.12, 0, 0.05, '#ff4a3a', 5) },
  calor: { cuerpo: (m) => { m.tronco(0, 0.01, 0, 1.3, 1.2, 0.02, '#7a2a10', 12); m.tronco(0, 0.03, 0, 0.8, 0.7, 0.02, '#e0561c', 10); } },
  lava: { cuerpo: (m) => { m.tronco(0, 0.01, 0, 0.9, 0.85, 0.02, '#2a0d08', 12); m.tronco(0, 0.03, 0, 0.66, 0.6, 0.02, '#e8440f', 10); m.tronco(0, 0.05, 0, 0.32, 0.28, 0.02, '#ffc23d', 8); } },
  escarcha: { cuerpo: (m) => { m.tronco(0, 0.01, 0, 1.3, 1.25, 0.02, '#bfe8ff', 12); enRonda(5, 0.75, (x, z) => m.cristal(x, 0.02, z, 0.07, 0.2, tintes('celeste'))); } },
  charco: { cuerpo: (m) => { m.tronco(0, 0.01, 0, 1.3, 1.25, 0.02, '#17100b', 12); enRonda(5, 0.7, (x, z) => m.bola(x, 0.03, z, 0.1, '#e58a1f', 6, 0.4)); } },
  // Clavado de costado en su cráter: tierra levantada alrededor, cascotes quemados y las grietas todavía al rojo.
  meteorito: {
    cuerpo(m) {
      enRonda(11, 0.64, (x, z, i, a) => m.bola(x, 0.02 + Math.max(0, Math.cos(a - 0.6)) * 0.1, z, 0.15 + (i % 3) * 0.04, i % 2 ? '#2a2422' : '#3d322b', 5, 0.62));
      enRonda(8, 1.02, (x, z, i) => m.bola(x, 0.02, z, 0.06 + (i % 3) * 0.035, '#1c1817', 5, 0.7), 0.4);
      m.bola(0.05, 0.12, 0, 0.37, '#241c2a', 6, 0.85); m.bola(-0.17, 0.2, 0.12, 0.21, '#30263a', 5);
    },
    brillo(m) {
      for (const [a, y, l] of [[0.3, 0.3, 0.27], [2.2, 0.25, 0.2], [4.1, 0.34, 0.23], [5.3, 0.2, 0.18]]) m.viga([Math.cos(a) * 0.12, y, Math.sin(a) * 0.12], [Math.cos(a + 0.5) * (0.12 + l), y - 0.11, Math.sin(a + 0.5) * (0.12 + l)], 0.04, '#ff7a2c', 0.01);
      m.cristal(0.03, 0.36, -0.02, 0.075, 0.26, '#c58bff', 0.06, 0);
    },
  },
  caido: { brillo(m) { m.cristal(0, 0.25, 0, 0.12, 0.5, '#ffe2a1'); enRonda(6, 0.3, (x, z) => m.bola(x, 0.03, z, 0.04, '#ffe2a1', 5)); } },
  caidoMagico: { brillo(m) { m.cristal(0, 0.25, 0, 0.16, 0.75, '#7df0ff'); enRonda(8, 0.36, (x, z) => m.bola(x, 0.03, z, 0.05, '#7df0ff', 5)); } },
  bolsa: { cuerpo(m) { m.bola(0, 0.28, 0, 0.38, MARRON, 7, 0.85); m.tronco(0, 0.54, 0, 0.13, 0.24, 0.22, ORO, 6); } },
  cofre: { cuerpo(m) { m.caja(0, 0, 0, 0.5, 0.3, 0.72, MARRON); m.prisma([[-0.25, 0.3, -0.36], [0.25, 0.3, -0.36], [0.25, 0.3, 0.36], [-0.25, 0.3, 0.36]], [[-0.14, 0.48, -0.36], [0.14, 0.48, -0.36], [0.14, 0.48, 0.36], [-0.14, 0.48, 0.36]], tono(MARRON, 0.85)); for (const z of [-0.26, 0.26]) m.caja(0, 0, z, 0.53, 0.32, 0.06, ORO); }, brillo: (m) => { m.caja(0.26, 0.2, 0, 0.05, 0.16, 0.14, LLAMA); m.caja(-0.26, 0.2, 0, 0.05, 0.16, 0.14, LLAMA); } },
  // Abierto: el frente mira hacia +x (ojos.js lo gira hacia quien lo abrió) y la tapa queda atrás, volcada sobre su bisagra. Antes era una tabla parada al costado.
  cofreAbierto: { cuerpo(m) {
    m.caja(0, 0, 0, 0.5, 0.3, 0.72, tono(MARRON, 0.7), '#140c06');
    for (const z of [-0.26, 0.26]) m.caja(0, 0, z, 0.53, 0.32, 0.06, ORO);
    m.prisma([[-0.25, 0.3, -0.36], [-0.17, 0.3, -0.36], [-0.17, 0.3, 0.36], [-0.25, 0.3, 0.36]], [[-0.47, 0.66, -0.36], [-0.39, 0.66, -0.36], [-0.39, 0.66, 0.36], [-0.47, 0.66, 0.36]], tono(MARRON, 0.85));
    for (const z of [-0.26, 0.26]) m.prisma([[-0.26, 0.3, z - 0.03], [-0.16, 0.3, z - 0.03], [-0.16, 0.3, z + 0.03], [-0.26, 0.3, z + 0.03]], [[-0.48, 0.67, z - 0.03], [-0.38, 0.67, z - 0.03], [-0.38, 0.67, z + 0.03], [-0.48, 0.67, z + 0.03]], ORO);
  } },
  // La carta que falta recoger: una hoja del tamaño de una puerta, que flota y gira por encima de la ruina.
  carta: { alto: 1.95, brillo: (m) => m.aro(0, 0.06, 0, 0.75, 0.04, '#ffb04a', 16), giro(m) { m.caja(0, 0, 0, 0.62, 0.86, 0.03, '#ffe2a8'); for (let i = 0; i < 5; i++) m.caja(-0.04 * (i % 2), 0.67 - i * 0.12, 0, 0.42 - (i % 3) * 0.06, 0.025, 0.05, '#7a4a20'); m.bola(0.16, 0.13, 0, 0.075, '#ff4a30', 6); } },
  lagrima: { cuerpo(m) { m.tronco(0, 0, 0, 0.42, 0.34, 0.12, CREMA, 6); enRonda(3, 0.34, (x, z) => m.viga([x, 0.1, z], [x * 0.5, 0.75, z * 0.5], 0.07, ORO, 0.02)); }, brillo: (m) => m.cristal(0, 0.72, 0, 0.17, 0.62, '#ffe27a') },
};

// Donde va una mina se ve de lejos: un aro en el piso y cuatro astillas que brillan, del color de lo que da.
const DA = { madera: '#f0a85c', piedra: '#e6eef2', hierro: '#ff8548', cristal: '#6fe3e1' };
for (const [que, tinte] of Object.entries(DA)) {
  const { brillo } = HALLADO_3D[que];
  HALLADO_3D[que].brillo = (m, d) => { brillo?.(m, d); m.aro(0, 0.12, 0, 0.68, 0.05, tinte, 16); enRonda(4, 0.68, (x, z) => m.cristal(x, 0.06, z, 0.055, 0.34, tinte), 0.6); };
}

/** Ella, mirando hacia +x: capa rota, máscara pálida, astas y un eclipse detrás de la cabeza. */
export const ELLA_3D = {
  cuerpo(m) {
    m.tronco(0, 0.45, 0, 0.95, 0.3, 2.2, '#1b1326', 9); enRonda(9, 0.86, (x, z, i) => m.viga([x, 0.6, z], [x * 1.12, i % 2 ? -0.05 : 0.15, z * 1.12], 0.32, '#140d1d', 0.02));
    m.tronco(0, 2.3, 0, 0.55, 0.2, 0.45, '#2c1f3d', 9); m.bola(0.04, 3, 0, 0.36, '#241832', 9, 1.15); m.prisma([[0.3, 2.68, -0.05], [0.3, 2.68, 0.05], [0.26, 3.0, 0.24], [0.2, 3.3, 0.15], [0.2, 3.3, -0.15], [0.26, 3.0, -0.24]], [[0.38, 2.7, -0.03], [0.38, 2.7, 0.03], [0.42, 3.0, 0.18], [0.36, 3.27, 0.11], [0.36, 3.27, -0.11], [0.42, 3.0, -0.18]], '#efe6d6');
    for (const l of [-1, 1]) { m.viga([0, 3.25, l * 0.2], [-0.1, 3.8, l * 0.6], 0.09, '#cbbfa6', 0.06); m.viga([-0.1, 3.8, l * 0.6], [0.05, 4.4, l * 0.5], 0.06, '#cbbfa6', 0.01); m.viga([-0.06, 3.6, l * 0.45], [0.15, 3.95, l * 0.95], 0.05, '#cbbfa6', 0.01); m.viga([0, 2.4, l * 0.45], [0.45, 1.75, l * 0.85], 0.16, '#241832', 0.09); for (const k of [-0.09, 0, 0.09]) m.viga([0.45, 1.75, l * 0.85 + k], [0.8, 1.45, l * 0.8 + k * 2], 0.05, '#efe6d6', 0.005); }
  },
  brillo(m) { m.aro(-0.25, 3.1, 0, 0.85, 0.07, '#ff9d3c', 20, 'x'); enRonda(12, 1, (a, b, i) => m.viga([-0.25, 3.1 + a * 0.9, b * 0.9], [-0.25, 3.1 + a * (i % 2 ? 1.15 : 1.4), b * (i % 2 ? 1.15 : 1.4)], 0.05, '#ffcf6b', 0.005)); },
};

// La base de las torres templadas, igual que desde arriba: una gema por grado y, con el quinto, alas de oro.
for (const [tipo, { color }] of Object.entries(TORRES)) {
  const { cuerpo } = RECETAS_3D[tipo];
  RECETAS_3D[tipo].cuerpo = (m, d) => {
    cuerpo(m, d);
    if (!d.mut) return;
    m.tronco(0, 0, 0, 0.62, 0.52, 0.1, d.mut >= 5 ? ORO : d.mut >= 3 ? ACERO : CARBON, 10);
    enRonda(d.mut, 0.55, (x, z) => m.cristal(x, 0.06, z, 0.07, 0.24, tintes(color)));
    if (d.mut >= 3) enRonda(4, 0.5, (x, z) => m.viga([x, 0.05, z], [x * 1.2, d.mut >= 5 ? 1.15 : 0.7, z * 1.2], 0.12, d.mut >= 5 ? ORO : tintes(color), 0.01), Math.PI / 4);
  };
}

/** Registra cuerpo, brillo y giro de una receta. Devuelve { cuerpo, brillo, giro } con sus claves. */
export function registrar(mundo, clave, receta, d = {}) {
  // Lo que brilla conserva casi todo su color, y lo construido bastante: es lo que tiene que saltar a la vista.
  const pieza = (parte) => { if (!receta[parte]) return null; const m = new Malla(); receta[parte](m, d); return m.crear(mundo, `${clave}-${parte}`, { apoya: parte === 'cuerpo', apaga: parte === 'brillo' ? APAGA_BRILLO : d.propio ? 0.4 : undefined }); };
  return { cuerpo: pieza('cuerpo'), brillo: pieza('brillo'), giro: pieza('giro'), alto: receta.alto ?? 1 };
}
