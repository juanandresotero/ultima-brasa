// Todo lo que se construye o se encuentra, visto con los ojos del héroe. Mismos colores que desde arriba: uno por torre.
// Cada receta: cuerpo(m, d), y si hace falta brillo(m, d), lo que alumbra solo, y giro(m, d), lo que apunta hacia +x.
import { C } from './plano.js';
import { Malla, tono } from './malla.js';
import { forma, TORRES } from './torres.js';

const [, VERDE] = C.verde; const [, ROJO] = C.rojo; const [, CELESTE] = C.celeste; const [, NARANJA] = C.naranja; const [, VIOLETA] = C.violeta;
const [, ARENA] = C.arena; const [, ROSA] = C.rosa; const [, AZUL] = C.azul; const [, CARBON] = C.carbon; const [, CREMA] = C.crema; const [, ORO] = C.oro;
const [, MARRON] = C.marron; const [, GRIS] = C.gris; const [, OXIDO] = C.oxido; const [, TURQUESA] = C.turquesa; const [, ACERO] = C.acero; const [, FUEGO] = C.fuego;
const LLAMA = '#ffb445';
const tintes = (nombre) => C[nombre][1];
const banda = (nivel) => (nivel >= 7 ? ORO : CARBON);
const llama = (m, x, y, z, r, alto) => { m.cristal(x, y, z, r, alto, FUEGO); m.cristal(x + r * 0.5, y, z + r * 0.4, r * 0.55, alto * 0.6, LLAMA, r * 0.3, 0); m.cristal(x - r * 0.5, y, z - r * 0.4, r * 0.55, alto * 0.65, LLAMA, -r * 0.3, 0); };
const enRonda = (n, r, f, giro = 0) => { for (let i = 0; i < n; i++) { const a = giro + (i / n) * Math.PI * 2; f(Math.cos(a) * r, Math.sin(a) * r, i, a); } };

// Muro de bloques trabados, cada uno con su tono: se lee la piedra de cerca.
const muro = (tinte, extra) => ({ cuerpo(m, d) {
  m.caja(0, 0, 0, 0.94, 1.18, 0.94, tono(tinte, 0.42));
  for (let f = 0; f < 4; f++) for (const lado of [-1, 1]) for (const de of [0, 1]) for (let k = 0; k < 3; k++) {
    const [largo, en] = f % 2 ? [[0.24, -0.38], [0.5, 0], [0.24, 0.38]][k] : [[0.48, -0.25], [0.48, 0.25], [0, 0]][k];
    if (!largo) continue;
    const t = tono(tinte, 0.86 + ((f * 5 + k * 3 + de * 2 + lado) % 6) * 0.055);
    if (de) m.caja(en, 0.02 + f * 0.295, lado * 0.46, largo, 0.275, 0.1, t); else m.caja(lado * 0.46, 0.02 + f * 0.295, en, 0.1, 0.275, largo, t);
  }
  m.caja(0, 1.18, 0, 1.03, 0.09, 1.03, d.nivel >= 7 ? ORO : tono(tinte, 0.95));
  for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) m.caja(x, 1.27, z, 0.27, 0.22, 0.27, tono(tinte, 1.05));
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
  muroPuas: muro('#8f7a58', (m) => enRonda(8, 0.42, (x, z) => m.tronco(x, 1.3, z, 0.06, 0, 0.4, CREMA, 4))),
  muroHierro: muro('#75838e', (m) => { for (const [x, z] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) for (const y of [0.3, 1]) m.bola(x, y, z, 0.05, CARBON, 5); }),

  flechas: { alto: 1.75, cuerpo(m, d) { const e = forma(d.nivel); m.tronco(0, 0, 0, 0.44, 0.4, 0.16, banda(d.nivel)); m.tronco(0, 0.16, 0, 0.31, 0.25, 1.15, VERDE); m.tronco(0, 1.31, 0, 0.3, 0.44, 0.16, tono(VERDE, 0.8)); enRonda(6, 0.37, (x, z) => m.caja(x, 1.47, z, 0.14, 0.15, 0.14, VERDE)); if (e === 3) enRonda(4, 0.44, (x, z) => m.viga([x, 1.35, z], [x * 1.4, 1.95, z * 1.4], 0.08, ORO, 0.01), 0.8); }, giro: (m, d) => arco(m, 0.4, d.nivel >= 9 ? ORO : MARRON) },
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
  espejo: { alto: 1.3, cuerpo(m, d) { enRonda(3, 0.08, (x, z) => m.viga([x, 0.95, z], [x * 5, 0, z * 5], 0.07, MARRON)); enRonda(12, 0.42, (y, z) => m.viga([0, 1.3 + y, z], [0, 1.3 + y * 1.12, z * 1.12], 0.2, banda(d.nivel))); }, brillo: (m) => m.cristal(0, 0.92, 0, 0.36, 0.76, '#f7e94e') },
  campana: { alto: 1.1, cuerpo(m, d) { for (const z of [-0.42, 0.42]) m.viga([0, 0, z], [0, 1.6, z * 0.8], 0.12, MARRON); m.viga([0, 1.58, -0.45], [0, 1.58, 0.45], 0.14, d.nivel >= 7 ? ORO : MARRON); const T = tintes('bronce'); m.tronco(0, 0.55, 0, 0.36, 0.24, 0.3, T, 10); m.tronco(0, 0.85, 0, 0.24, 0.2, 0.45, T, 10); m.tronco(0, 1.3, 0, 0.2, 0.06, 0.18, T, 10); m.bola(0, 0.5, 0, 0.1, CARBON, 6); } },
  ojo: { alto: 1.25, cuerpo(m, d) { const T = tintes('malva'); m.tronco(0, 0, 0, 0.36, 0.16, 0.95, T, 6); m.bola(0, 1.25, 0, 0.34, CREMA, 9); if (d.nivel >= 3) for (const z of [-1, 1]) m.viga([0, 1.45, z * 0.2], [0, 1.95, z * 0.45], 0.13, d.nivel >= 9 ? ORO : T, 0.01); }, brillo: (m) => { for (const x of [0.29, -0.29]) m.bola(x, 1.25, 0, 0.13, '#c353e6', 7); } },
  prisma: { alto: 1.1, cuerpo(m, d) { m.tronco(0, 0, 0, 0.42, 0.36, 0.16, CARBON); m.tronco(0, 0.16, 0, 0.2, 0.16, 0.12, banda(d.nivel)); }, brillo(m, d) { m.tronco(0, 0.35, 0, 0.44, 0.01, 0.95 + forma(d.nivel) * 0.1, '#ddd8f2', 3); ['#ff6b5e', '#ffd24a', '#5fe08a', '#5aa8ff'].forEach((t, i) => m.aro(0, 0.42 + i * 0.12, 0, 0.42 - i * 0.05, 0.035, t, 3)); } },
  alambique: { alto: 1.2, cuerpo(m, d) { m.tronco(0, 0, 0, 0.36, 0.34, 0.14, CARBON); m.tronco(0, 0.8, 0, 0.11, 0.11, 0.35, tintes('perla'), 8); m.tronco(0, 1.12, 0, 0.17, 0.17, 0.09, banda(d.nivel), 8); m.viga([0.1, 1.08, 0], [0.45, 0.9, 0], 0.07, tintes('bronce')); m.viga([0.45, 0.9, 0], [0.45, 0.1, 0], 0.07, tintes('bronce')); }, brillo: (m) => m.bola(0, 0.5, 0, 0.36, tintes('lima'), 10) },
  cohetes: { alto: 0.95, cuerpo(m, d) { const n = 2 + (forma(d.nivel) > 1 ? 1 : 0); for (const z of [-0.25, 0.25]) m.viga([0, 0.45, z], [0, 0, z * 1.5], 0.1, CARBON); m.caja(0, 0.4, 0, 0.55, n * 0.24, 0.85, tintes('coral'), banda(d.nivel)); for (let f = 0; f < n; f++) for (const z of [-0.26, 0, 0.26]) m.viga([0.2, 0.52 + f * 0.23, z], [0.45, 0.52 + f * 0.23, z], 0.15, CREMA, 0.02); } },

  estandarte: { cuerpo(m) { m.tronco(0, 0, 0, 0.3, 0.26, 0.16, GRIS, 6); m.viga([0, 0.1, 0], [0, 2.1, 0], 0.08, MARRON); m.viga([0, 1.95, -0.04], [0, 1.95, 0.55], 0.06, MARRON); m.caja(0, 1.05, 0.3, 0.03, 0.88, 0.44, CREMA); m.caja(0, 1.4, 0.3, 0.05, 0.2, 0.2, ORO); m.bola(0, 2.14, 0, 0.08, ORO, 6); } },
  taller: { cuerpo(m) { m.caja(0, 0, 0, 0.84, 0.7, 0.76, CREMA); m.caja(0.43, 0, -0.14, 0.04, 0.48, 0.24, MARRON); m.prisma([[-0.52, 0.7, -0.48], [0.52, 0.7, -0.48], [0.52, 0.7, 0.48], [-0.52, 0.7, 0.48]], [[-0.3, 1.15, -0.04], [0.3, 1.15, -0.04], [0.3, 1.15, 0.04], [-0.3, 1.15, 0.04]], TURQUESA); m.caja(-0.25, 0.8, 0.22, 0.16, 0.5, 0.16, CARBON); }, brillo: (m) => m.caja(0.43, 0.2, 0.2, 0.03, 0.22, 0.2, LLAMA) },
  farol: farol('#ffb347'), farolVigia: farol('#ffe066', 0.55), farolSanador: farol('#a5ec7c'), farolHelado: farol('#a8e8ff'), farolGuerra: farol('#ff7a55'),
};

// Copa de pino: un cono con el borde en picos que caen, oscuro por debajo.
const copa = (m, x, y, z, r, alto, tinte, giro) => {
  const [n, punta, centro] = [14, [x, y + alto, z], [x, y + alto * 0.4, z]];
  const borde = Array.from({ length: n }, (_, i) => { const a = giro + (i / n) * Math.PI * 2; const k = i % 2 ? 0.68 : 1; return [x + Math.cos(a) * r * k, y + (i % 2 ? r * 0.2 : -r * 0.12), z + Math.sin(a) * r * k]; });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    m.tri(borde[i], borde[j], punta, [tono(tinte, i % 2 ? 0.75 : 1.2), tono(tinte, i % 2 ? 1.2 : 0.75), tono(tinte, 1.05)], centro);
    m.tri(borde[i], borde[j], [x, y + r * 0.25, z], tono(tinte, 0.42), [x, y + alto, z]);
  }
};
const pino = (m, x, z, alto) => { m.rollo([x, 0, z], [x + 0.02, alto * 0.5, z], 0.075, 0.045, '#5a3f28'); for (let k = 0; k < 3; k++) m.viga([x, 0.1, z], [x + Math.cos(k * 2.1 + x) * 0.17, 0, z + Math.sin(k * 2.1 + x) * 0.17], 0.07, '#4c3521', 0.02); for (let i = 0; i < 5; i++) copa(m, x, alto * (0.2 + i * 0.15), z, alto * (0.27 - i * 0.042), alto * (0.3 - i * 0.02), ['#1f4a35', '#235239', '#2b6042', '#34704b', '#418557'][i], i * 0.7 + x * 9); };
const rocas = (m, tinte) => { m.bola(0, 0.22, 0, 0.36, tinte, 6, 0.95); m.bola(-0.32, 0.13, 0.2, 0.23, tono(tinte, 0.85), 6); m.bola(0.32, 0.14, 0.16, 0.24, tono(tinte, 1.1), 6); m.bola(0.12, 0.1, -0.34, 0.19, tono(tinte, 0.9), 5); m.bola(-0.24, 0.06, -0.24, 0.1, tono(tinte, 1.05), 5); m.bola(0.44, 0.04, -0.14, 0.07, tono(tinte, 0.95), 5); };
/** Lo que se encuentra en el mundo. */
export const HALLADO_3D = {
  madera: { cuerpo(m) { pino(m, 0, 0.12, 1.9); pino(m, -0.3, -0.2, 1.4); pino(m, 0.3, -0.18, 1.5); } },
  piedra: { cuerpo: (m) => rocas(m, '#8d979d') },
  hierro: { cuerpo(m) { rocas(m, '#5a4b47'); for (const [x, y, z] of [[0.2, 0.42, 0.18], [-0.12, 0.48, 0.2], [-0.32, 0.3, 0.3], [0.38, 0.32, 0.3], [0, 0.5, -0.2]]) m.bola(x, y, z, 0.08, OXIDO, 5); } },
  cristal: { cuerpo: (m) => m.bola(0, 0, 0, 0.4, '#5a6670', 6, 0.4), brillo(m) { m.cristal(0, 0, 0, 0.17, 1.05, '#6fe3e1'); m.cristal(-0.24, 0, 0.12, 0.11, 0.6, '#6fe3e1', -0.15, 0.05); m.cristal(0.24, 0, 0.08, 0.12, 0.65, '#6fe3e1', 0.15, 0); } },
  ruina: { cuerpo(m) { m.caja(0, 0, 0, 1, 0.12, 0.9, GRIS); for (const [x, z, h] of [[-0.36, -0.3, 1.5], [0.36, -0.3, 0.7], [-0.36, 0.3, 0.45], [0.36, 0.3, 1.1]]) m.tronco(x, 0.12, z, 0.12, 0.1, h, CREMA, 7); m.viga([-0.1, 0.2, 0.2], [0.35, 0.2, 0], 0.2, CREMA); m.caja(-0.36, 1.62, -0.3, 0.32, 0.12, 0.32, GRIS); } },
  altar: { cuerpo(m) { m.tronco(0, 0, 0, 0.5, 0.46, 0.14, GRIS); m.tronco(0, 0.14, 0, 0.2, 0.28, 0.5, CREMA, 7); }, brillo: (m) => m.cristal(0, 0.7, 0, 0.14, 0.5, '#b89cff') },
  apagada: { cuerpo(m) { enRonda(9, 0.5, (x, z) => m.bola(x, 0.1, z, 0.17, '#59636a', 5)); enRonda(4, 0.36, (x, z) => m.viga([x, 0.05, z], [-x * 0.2, 0.7, -z * 0.2], 0.12, '#2b272a')); } },
  piedraOscura: { cuerpo(m) { m.cristal(0, 0, 0, 0.42, 2.3, '#17121d'); m.cristal(0.3, 0, 0.2, 0.2, 1.1, '#221a2a', 0.2, 0.1); m.cristal(-0.3, 0, -0.1, 0.2, 1.3, '#221a2a', -0.2, 0); }, brillo(m) { for (const [y, a] of [[0.5, 0], [0.95, 2], [1.4, 4]]) m.viga([Math.cos(a) * 0.4, y, Math.sin(a) * 0.4], [Math.cos(a + 0.6) * 0.42, y + 0.4, Math.sin(a + 0.6) * 0.42], 0.05, '#ff6b57'); } },
  alas: { cuerpo(m) { m.tronco(0, 0, 0, 0.36, 0.3, 0.14, GRIS, 6); }, brillo(m) { for (const l of [-1, 1]) for (let i = 0; i < 4; i++) m.viga([0, 0.7, l * 0.06], [0, 1.5 - i * 0.32, l * (0.75 - i * 0.12)], 0.12, i % 2 ? '#ffd98f' : '#ff8a2c', 0.01); } },
  minaPuesta: { cuerpo: (m) => { m.tronco(0, 0, 0, 0.24, 0.16, 0.1, CARBON); }, brillo: (m) => m.bola(0, 0.12, 0, 0.05, '#ff4a3a', 5) },
  charco: { cuerpo: (m) => { m.tronco(0, 0.01, 0, 1.3, 1.25, 0.02, '#17100b', 12); enRonda(5, 0.7, (x, z) => m.bola(x, 0.03, z, 0.1, '#e58a1f', 6, 0.4)); } },
  meteorito: { cuerpo: (m) => m.bola(0, 0.18, 0, 0.32, '#3b3150', 6, 0.8), brillo: (m) => m.cristal(0, 0.3, 0, 0.13, 0.45, '#c58bff') },
  caido: { brillo(m) { m.cristal(0, 0.25, 0, 0.12, 0.5, '#ffe2a1'); enRonda(6, 0.3, (x, z) => m.bola(x, 0.03, z, 0.04, '#ffe2a1', 5)); } },
  caidoMagico: { brillo(m) { m.cristal(0, 0.25, 0, 0.16, 0.75, '#7df0ff'); enRonda(8, 0.36, (x, z) => m.bola(x, 0.03, z, 0.05, '#7df0ff', 5)); } },
  bolsa: { cuerpo(m) { m.bola(0, 0.18, 0, 0.24, MARRON, 7, 0.85); m.tronco(0, 0.34, 0, 0.08, 0.15, 0.14, ORO, 6); } },
  cofre: { cuerpo(m) { m.caja(0, 0, 0, 0.5, 0.3, 0.72, MARRON); m.prisma([[-0.25, 0.3, -0.36], [0.25, 0.3, -0.36], [0.25, 0.3, 0.36], [-0.25, 0.3, 0.36]], [[-0.14, 0.48, -0.36], [0.14, 0.48, -0.36], [0.14, 0.48, 0.36], [-0.14, 0.48, 0.36]], tono(MARRON, 0.85)); for (const z of [-0.26, 0.26]) m.caja(0, 0, z, 0.53, 0.32, 0.06, ORO); }, brillo: (m) => { m.caja(0.26, 0.2, 0, 0.05, 0.16, 0.14, LLAMA); m.caja(-0.26, 0.2, 0, 0.05, 0.16, 0.14, LLAMA); } },
  cofreAbierto: { cuerpo(m) { m.caja(0, 0, 0, 0.5, 0.3, 0.72, tono(MARRON, 0.7), '#140c06'); m.caja(-0.3, 0.28, 0, 0.08, 0.4, 0.72, tono(MARRON, 0.7)); } },
  lagrima: { cuerpo(m) { m.tronco(0, 0, 0, 0.42, 0.34, 0.12, CREMA, 6); enRonda(3, 0.34, (x, z) => m.viga([x, 0.1, z], [x * 0.5, 0.75, z * 0.5], 0.07, ORO, 0.02)); }, brillo: (m) => m.cristal(0, 0.72, 0, 0.17, 0.62, '#ffe27a') },
  puertaSombra: { cuerpo(m) { m.caja(0, 0, 0, 1.06, 2.6, 1.06, '#0d0716'); for (let i = 0; i < 3; i++) m.cristal(-0.3 + i * 0.3, 2.4, (i % 2 ? 0.2 : -0.2), 0.2, 0.7 + i * 0.2, '#1b0f2c'); }, brillo(m) { for (const [x, z] of [[0.54, 0], [-0.54, 0], [0, 0.54], [0, -0.54]]) { m.viga([x, 0.2, z], [x + (z ? 0.2 : 0), 1.2, z + (x ? 0.2 : 0)], 0.03, '#8f1f4a'); m.viga([x + (z ? 0.2 : 0), 1.2, z + (x ? 0.2 : 0)], [x - (z ? 0.15 : 0), 2.3, z - (x ? 0.15 : 0)], 0.03, '#8f1f4a'); } } },
  salida: { cuerpo(m) { m.tronco(0, 0, 0, 0.9, 0.8, 0.12, '#1d1518', 8); for (const l of [-1, 1]) { m.viga([0, 0.1, l * 0.75], [0, 1.6, l * 0.95], 0.26, '#241a20', 0.16); m.viga([0, 1.55, l * 0.95], [0, 2.7, l * 0.1], 0.18, '#241a20', 0.05); } }, brillo(m) { m.aro(0, 1.35, 0, 0.72, 0.07, '#ff5a40', 18, 'x'); enRonda(7, 0.5, (y, z) => m.cristal(0, 1.35 + y, z, 0.05, 0.2, '#ff8a6a')); } },
  portal: { cuerpo(m) { m.tronco(0, 0, 0, 0.8, 0.7, 0.1, GRIS, 8); enRonda(4, 0.72, (x, z) => m.cristal(x, 0.05, z, 0.12, 0.7, CARBON)); } },
};

// Adornos sin peso en las reglas: se atraviesan. Van dentro de la geometría de cada trozo de mapa.
// Árbol seco: el tronco se parte en ramas, y cada rama en dos más.
const seco = (m, x, z, s) => {
  const T = '#54443a';
  const rama = (a, giro, sube, largo, r, queda) => {
    const b = [a[0] + Math.cos(giro) * Math.cos(sube) * largo, a[1] + Math.sin(sube) * largo, a[2] + Math.sin(giro) * Math.cos(sube) * largo];
    m.rollo(a, b, r, queda ? r * 0.62 : 0.004, T, null, queda > 1 ? 6 : queda ? 4 : 3);
    if (queda) for (const l of [-1, 1]) rama(b, giro + l * (0.7 + ((x * 7 + queda) % 1) * 0.5), sube - 0.15 + l * 0.22, largo * 0.68, r * 0.6, queda - 1);
  };
  const giro = (x * 5.3 + z * 3.1) % 6.3;
  rama([x, 0, z], giro, 1.42, 0.8 * s, 0.085 * s, 3);
  for (let k = 0; k < 4; k++) m.viga([x, 0.1 * s, z], [x + Math.cos(k * 1.6 + giro) * 0.24 * s, 0, z + Math.sin(k * 1.6 + giro) * 0.24 * s], 0.09 * s, T, 0.02);
};
const pasto = (m, x, z, s, tinte, hojas = 9) => { for (let i = 0; i < hojas; i++) { const a = i * 2.4 + x * 7; const r = 0.05 + (i % 3) * 0.05; const h = (0.2 + ((i * 7) % 5) * 0.05) * s; m.hoja(x + Math.cos(a) * r, z + Math.sin(a) * r, Math.cos(a) * 0.15 * s, Math.sin(a) * 0.15 * s, h, 0.017, tono(tinte, 0.85 + (i % 4) * 0.1)); } };
const flores = (m, x, z, s, petalo) => { pasto(m, x, z, s * 0.8, '#5f8a4c', 5); for (let i = 0; i < 3; i++) { const a = i * 2.2 + z * 5; const [fx, fz, h] = [x + Math.cos(a) * 0.12, z + Math.sin(a) * 0.12, (0.24 + i * 0.05) * s]; m.viga([fx, 0, fz], [fx, h, fz], 0.012, '#4c7240'); for (let k = 0; k < 5; k++) { const b = k * 1.257; m.tri([fx, h, fz], [fx + Math.cos(b) * 0.05, h + 0.015, fz + Math.sin(b) * 0.05], [fx + Math.cos(b + 0.9) * 0.05, h + 0.015, fz + Math.sin(b + 0.9) * 0.05], petalo, [fx, -9, fz]); } m.bola(fx, h + 0.012, fz, 0.016, '#f2c65a', 5); } };
const piedrita = (m, x, z, s, tinte) => { m.bola(x, 0.05 * s, z, 0.15 * s, tinte, 6, 0.75); m.bola(x + 0.17 * s, 0.02, z + 0.07 * s, 0.065 * s, tono(tinte, 0.9), 5, 0.8); };
const tocon = (m, x, z, s) => { m.rollo([x, 0, z], [x, 0.22 * s, z], 0.17 * s, 0.14 * s, '#5d4a38', '#a98457'); for (let k = 0; k < 4; k++) m.viga([x, 0.06, z], [x + Math.cos(k * 1.6 + x) * 0.28 * s, 0, z + Math.sin(k * 1.6 + x) * 0.28 * s], 0.08 * s, '#4e3d2e', 0.02); };
const hongo = (m, x, z, s) => { for (const [dx, dz, k] of [[0, 0, 1], [0.16, 0.08, 0.65], [-0.1, 0.14, 0.5]]) { m.rollo([x + dx, 0, z + dz], [x + dx, 0.2 * s * k, z + dz], 0.035 * k, 0.026 * k, CREMA, CREMA, 7); m.tronco(x + dx, 0.18 * s * k, z + dz, 0.14 * s * k, 0.03, 0.1 * s * k, '#7fd8b4', 9); } };
const huesos = (m, x, z, s) => { for (let k = 0; k < 4; k++) m.rollo([x - 0.15 * s + k * 0.1 * s, 0.02, z - 0.12], [x - 0.13 * s + k * 0.1 * s, 0.2 * s, z + 0.03], 0.02, 0.014, '#d8cfb4', '#d8cfb4', 6); m.bola(x + 0.32 * s, 0.09 * s, z, 0.1 * s, '#e2dac0', 8, 0.9); };
export const ADORNOS_3D = {
  pradera: [(m, x, z, s) => pasto(m, x, z, s, '#5f8a4c'), (m, x, z, s) => pasto(m, x, z, s * 1.2, '#79a35c', 12), (m, x, z, s) => pasto(m, x, z, s * 1.1, '#6b9653'), (m, x, z, s) => flores(m, x, z, s, '#d8c4ee'), (m, x, z, s) => flores(m, x, z, s, '#f4e3a4'), (m, x, z, s) => piedrita(m, x, z, s, '#8b9196')],
  bosque: [seco, (m, x, z, s) => pasto(m, x, z, s * 1.1, '#8a7a4d'), (m, x, z, s) => pasto(m, x, z, s, '#6f7a45'), (m, x, z, s) => pasto(m, x, z, s, '#7b6a45'), tocon, huesos],
  montania: [(m, x, z, s) => piedrita(m, x, z, s * 1.6, '#7b828c'), (m, x, z, s) => piedrita(m, x, z, s, '#90969e'), (m, x, z, s) => pasto(m, x, z, s * 0.8, '#7d8a72', 6), (m, x, z, s) => pasto(m, x, z, s * 0.9, '#6f7d6c', 6)],
  abismo: [seco, huesos, (m, x, z, s) => m.cristal(x, 0, z, 0.09 * s, 0.5 * s, '#6b4a8a', 0.08, 0.04), (m, x, z, s) => pasto(m, x, z, s, '#5c4a6e'), (m, x, z, s) => piedrita(m, x, z, s * 1.4, '#5c4c6c')],
  pantano: [(m, x, z, s) => pasto(m, x, z, s * 1.9, '#4f8d76', 11), (m, x, z, s) => pasto(m, x, z, s * 1.2, '#5b9a78'), hongo, seco],
};

/** Ella, mirando hacia +x: capa rota, máscara pálida, astas y un eclipse detrás de la cabeza. */
export const ELLA_3D = {
  cuerpo(m) {
    m.tronco(0, 0.45, 0, 0.95, 0.3, 2.2, '#1b1326', 9); enRonda(9, 0.86, (x, z, i) => m.viga([x, 0.6, z], [x * 1.12, i % 2 ? -0.05 : 0.15, z * 1.12], 0.32, '#140d1d', 0.02));
    m.tronco(0, 2.3, 0, 0.55, 0.2, 0.45, '#2c1f3d', 9); m.bola(0.04, 3, 0, 0.36, '#241832', 9, 1.15); m.prisma([[0.3, 2.68, -0.05], [0.3, 2.68, 0.05], [0.26, 3.0, 0.24], [0.2, 3.3, 0.15], [0.2, 3.3, -0.15], [0.26, 3.0, -0.24]], [[0.38, 2.7, -0.03], [0.38, 2.7, 0.03], [0.42, 3.0, 0.18], [0.36, 3.27, 0.11], [0.36, 3.27, -0.11], [0.42, 3.0, -0.18]], '#efe6d6');
    for (const l of [-1, 1]) { m.viga([0, 3.25, l * 0.2], [-0.1, 3.8, l * 0.6], 0.09, '#cbbfa6', 0.06); m.viga([-0.1, 3.8, l * 0.6], [0.05, 4.4, l * 0.5], 0.06, '#cbbfa6', 0.01); m.viga([-0.06, 3.6, l * 0.45], [0.15, 3.95, l * 0.95], 0.05, '#cbbfa6', 0.01); m.viga([0, 2.4, l * 0.45], [0.45, 1.75, l * 0.85], 0.16, '#241832', 0.09); for (const k of [-0.09, 0, 0.09]) m.viga([0.45, 1.75, l * 0.85 + k], [0.8, 1.45, l * 0.8 + k * 2], 0.05, '#efe6d6', 0.005); }
  },
  brillo(m) { m.aro(-0.25, 3.1, 0, 0.85, 0.07, '#ff9d3c', 20, 'x'); enRonda(12, 1, (a, b, i) => m.viga([-0.25, 3.1 + a * 0.9, b * 0.9], [-0.25, 3.1 + a * (i % 2 ? 1.15 : 1.4), b * (i % 2 ? 1.15 : 1.4)], 0.05, '#ffcf6b', 0.005)); },
};

export const ESPADA_3D = (m, hoja) => { m.viga([0, 0, 0], [0, 0.2, 0], 0.045, MARRON); m.bola(0, -0.02, 0, 0.045, ORO, 6); m.viga([0, 0.2, -0.15], [0, 0.2, 0.15], 0.05, ORO); m.prisma([[-0.012, 0.22, -0.05], [0.012, 0.22, -0.05], [0.012, 0.22, 0.05], [-0.012, 0.22, 0.05]], [[-0.008, 0.9, -0.035], [0.008, 0.9, -0.035], [0.008, 0.9, 0.035], [-0.008, 0.9, 0.035]], hoja); m.prisma([[-0.008, 0.9, -0.035], [0.008, 0.9, -0.035], [0.008, 0.9, 0.035], [-0.008, 0.9, 0.035]], [[0, 1.04, -0.002], [0.001, 1.04, -0.002], [0.001, 1.04, 0.002], [0, 1.04, 0.002]], tono(hoja, 1.15)); };
/** Las armas en la mano, con sus ojos: el puño abajo y la punta hacia arriba. */
export const ARMAS_3D = {
  espada: ESPADA_3D,
  daga: (m, hoja) => { m.viga([0, 0, 0], [0, 0.2, 0], 0.045, MARRON); m.viga([0, 0.2, -0.1], [0, 0.2, 0.1], 0.05, ORO); m.prisma([[-0.012, 0.22, -0.06], [0.012, 0.22, -0.06], [0.012, 0.22, 0.06], [-0.012, 0.22, 0.06]], [[-0.002, 0.68, 0.02], [0.002, 0.68, 0.02], [0.002, 0.68, 0.03], [-0.002, 0.68, 0.03]], hoja); },
  hacha: (m, hoja) => { m.viga([0, -0.1, 0], [0, 0.95, 0], 0.05, MARRON); m.prisma([[-0.03, 0.62, 0], [0.03, 0.62, 0], [0.03, 0.9, 0], [-0.03, 0.9, 0]], [[-0.004, 0.5, -0.3], [0.004, 0.5, -0.3], [0.004, 1.02, -0.3], [-0.004, 1.02, -0.3]], tono(hoja, 0.8)); m.prisma([[-0.012, 0.52, -0.25], [0.012, 0.52, -0.25], [0.012, 1, -0.25], [-0.012, 1, -0.25]], [[-0.002, 0.48, -0.33], [0.002, 0.48, -0.33], [0.002, 1.04, -0.33], [-0.002, 1.04, -0.33]], tono(hoja, 1.35)); m.caja(0, 0.63, 0, 0.09, 0.26, 0.09, tono(hoja, 0.55)); for (const y of [0.02, 0.1, 0.18]) m.rollo([0, y, 0], [0, y + 0.03, 0], 0.034, 0.034, '#3a2616'); m.viga([0, 0.76, 0], [0, 0.76, 0.16], 0.07, tono(hoja, 0.8), 0.01); },
  pica: (m, hoja) => { m.viga([0, -0.3, 0], [0, 1.1, 0], 0.04, MARRON); m.cristal(0, 1.05, 0, 0.065, 0.36, hoja); m.viga([0, 1.04, 0], [0, 1.1, 0], 0.07, ORO); },
  mazo: (m, hoja) => { m.viga([0, -0.1, 0], [0, 0.75, 0], 0.055, MARRON); m.caja(0, 0.7, 0, 0.2, 0.24, 0.4, hoja); m.caja(0, 0.68, 0, 0.22, 0.28, 0.07, ORO); },
  arco: (m, hoja) => { const p = (a) => [0, 0.15 + Math.sin(a) * 0.62, -Math.cos(a) * 0.3 + 0.12]; for (let i = -4; i < 4; i++) m.viga(p(i * 0.36), p((i + 1) * 0.36), 0.05, hoja); m.viga(p(-1.44), p(1.44), 0.008, '#fff6dd'); },
};
export const ESCUDO_3D = (m, tinte) => {
  const f = (k, x) => [[0.3, -0.24], [0.36, 0], [0.3, 0.24], [0, 0.23], [-0.2, 0.14], [-0.36, 0], [-0.2, -0.14], [0, -0.23]].map(([y, z]) => [x, y * k, z * k]);
  m.prisma(f(1, 0), f(0.97, 0.05), tono(tinte, 0.55)); m.prisma(f(0.86, 0.05), f(0.8, 0.075), tinte);
  for (const z of [-0.09, 0.09]) m.viga([0.075, -0.2, z], [0.075, 0.26, z], 0.02, tono(tinte, 0.7));
  for (const [y, z] of [[0.28, -0.2], [0.28, 0.2], [0, 0.2], [0, -0.2], [-0.3, 0]]) m.bola(0.06, y, z, 0.022, ORO, 7);
  m.bola(0.07, 0.02, 0, 0.085, ORO, 9); m.cristal(0.13, -0.05, 0, 0.045, 0.15, FUEGO);
  for (const y of [-0.12, 0.12]) m.viga([-0.02, y, -0.17], [-0.02, y, 0.17], 0.045, '#5a3a22'); // correas de atrás
};

// La base de las torres mutadas, igual que desde arriba: una gema por mutación y, con la quinta, alas de oro.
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
  const pieza = (parte) => { if (!receta[parte]) return null; const m = new Malla(); receta[parte](m, d); return m.crear(mundo, `${clave}-${parte}`, { apoya: parte === 'cuerpo' }); };
  return { cuerpo: pieza('cuerpo'), brillo: pieza('brillo'), giro: pieza('giro'), alto: receta.alto ?? 1 };
}
