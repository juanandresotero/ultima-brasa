// Los nueve semi jefes con volumen, para la vista con los ojos del héroe. Los mismos de semijefes.js: igual color, igual silueta, igual arma.
// `kit`: las partes de gente que comparten con los guardianes (monstruos3d.js).
import { tono } from './malla.js';

export function semijefes3D({ T, GENTE, persona, cabeza, jirones, brasa3D, curva }) {
  const { sin, cos, PI } = Math;
  const luzDe = (...partes) => (m) => partes.forEach((p) => p(m));
  const ARMA_LARGA = { alza: 0.8 }; // al preparar el golpe se levanta sin irse detrás del cuerpo: se ve venir
  return {
    sereno: { ...GENTE, ...ARMA_LARGA, sombra: 1.6, alto: 2.2, ojos: [0.27, 1.62, 0.075, 0.03, 0xffe7a0],
      cuerpo(m) {
        m.tronco(0, 0.3, 0, 0.36, 0.27, 1.0, T.azul, 14); m.tronco(0, 0.98, 0, 0.47, 0.24, 0.42, tono(T.azul, 0.85), 14); m.tronco(0, 0.97, 0, 0.48, 0.47, 0.04, T.oro, 14); m.tronco(0, 0.66, 0, 0.35, 0.34, 0.08, T.carbon, 14);
        for (const y of [0.5, 0.8]) m.bola(0.33, y, 0.05, 0.035, T.oro, 7); m.aro(0.1, 0.52, 0.36, 0.08, 0.02, T.oro, 10); for (const x of [0.05, 0.12]) m.viga([x, 0.5, 0.38], [x, 0.3, 0.39], 0.025, T.oro);
        jirones(m, 0.35, 0.5); cabeza(m, 0.06, 1.6, 0.18); for (const l of [-1, 1]) curva(m, [[0.24, 1.53, l * 0.02], [0.27, 1.5, l * 0.09], [0.24, 1.53, l * 0.15]], 0.035, T.crema);
        m.tronco(0.04, 1.69, 0, 0.2, 0.22, 0.15, T.azul, 14); m.tronco(0.04, 1.68, 0, 0.205, 0.205, 0.04, T.oro, 14); m.caja(0.24, 1.68, 0, 0.16, 0.025, 0.28, T.carbon); m.bola(0.24, 1.78, 0, 0.035, T.oro, 7);
      },
      brillo: brasa3D(0.38, 1.12),
      piezas: persona({ hombro: 1.24, cadera: 0.46, tela: T.azul, w: 0.09, arma(m) { m.rollo([0.41, -1.1, 0], [0.41, 0.55, 0], 0.028, 0.028, T.marron); m.viga([0.41, 0.55, 0], [0.41, 0.95, 0], 0.11, T.acero, 0.006); curva(m, [[0.41, 0.6, 0], [0.56, 0.62, 0], [0.62, 0.52, 0]], 0.045, T.acero); } }) },

    trampero: { ...GENTE, sombra: 1.9, alto: 2.15, ojos: [0.31, 1.52, 0.08, 0.032, 0xd8ff8a],
      cuerpo(m) {
        m.tronco(0, 0.4, 0, 0.36, 0.38, 0.85, T.musgo, 13); m.bola(0, 1.22, 0, 0.4, T.musgo, 12, 0.5); for (let i = 0; i < 12; i++) { const a = i * 0.5236; m.bola(cos(a) * 0.3, 1.28, sin(a) * 0.33, 0.12, tono(T.crema, i % 2 ? 0.9 : 0.75), 6); }
        m.tronco(0, 0.46, 0, 0.39, 0.39, 0.1, T.marron, 13); m.viga([0.36, 1.2, -0.25], [0.36, 0.55, 0.25], 0.07, T.marron); jirones(m, 0.4, 0.5);
        m.caja(-0.5, 0.55, 0, 0.36, 0.8, 0.6, T.ocre); m.caja(-0.7, 0.62, 0, 0.1, 0.34, 0.4, tono(T.ocre, 0.8)); m.rollo([-0.5, 1.45, -0.4], [-0.5, 1.45, 0.4], 0.13, 0.13, T.musgo); for (const l of [-1, 1]) m.rollo([-0.5, 1.45, l * 0.22], [-0.5, 1.45, l * 0.27], 0.145, 0.145, T.marron);
        cabeza(m, 0.09, 1.52, 0.2); m.bola(0.18, 1.41, 0, 0.17, T.marron, 10, 0.95); m.tronco(0.06, 1.6, 0, 0.25, 0.23, 0.18, T.ocre, 13); m.tronco(0.06, 1.59, 0, 0.265, 0.265, 0.07, T.crema, 13); curva(m, [[-0.16, 1.66, 0.06], [-0.32, 1.45, 0.12], [-0.34, 1.1, 0.14]], 0.09, T.ocre); m.viga([-0.35, 1.15, 0.14], [-0.33, 1, 0.13], 0.09, T.carbon, 0.01);
      },
      brillo: brasa3D(0.41, 1.04),
      piezas: persona({ hombro: 1.24, cadera: 0.42, tela: T.musgo, manos: T.marron, w: 0.12, pie: 0.12, arma(m) {
        for (let i = 0; i < 5; i++) m.bola(0.42 + i * 0.045, -0.6 - i * 0.06, 0, 0.026, T.gris, 5); m.aro(0.68, -0.95, 0, 0.24, 0.03, T.oxido, 14); m.caja(0.68, -0.98, 0, 0.44, 0.04, 0.06, T.gris); m.bola(0.68, -0.95, 0, 0.06, T.gris, 7);
        for (let i = 0; i < 12; i++) { const a = i * 0.5236; m.viga([0.68 + cos(a) * 0.24, -0.95, sin(a) * 0.24], [0.68 + cos(a) * 0.19, -0.82, sin(a) * 0.19], 0.045, T.crema, 0.004); } } }) },

    carbonero: { ...GENTE, ...ARMA_LARGA, sombra: 1.9, alto: 2.25, ojos: [0.31, 1.54, 0.08, 0.034, 0xffc24a],
      cuerpo(m) {
        const N = T.carbon; m.tronco(0, 0.4, 0, 0.36, 0.38, 0.86, N, 13); m.bola(0, 1.24, 0, 0.4, N, 12, 0.5); m.caja(0.32, 0.3, 0, 0.1, 0.74, 0.5, T.brea); for (const l of [-1, 1]) m.viga([0.34, 1.04, l * 0.2], [0.14, 1.4, l * 0.22], 0.06, T.brea); jirones(m, 0.4, 0.45);
        m.bola(-0.5, 1.2, 0.04, 0.44, T.brea, 11, 1.1); m.tronco(-0.44, 1.6, 0.04, 0.17, 0.12, 0.12, tono(T.brea, 0.8), 9); m.tronco(-0.43, 1.7, 0.04, 0.11, 0.22, 0.14, T.brea, 9);
        cabeza(m, 0.09, 1.54, 0.2); m.bola(0.17, 1.43, 0, 0.18, T.brea, 10, 0.95); m.tronco(0.05, 1.62, 0, 0.23, 0.19, 0.14, N, 13); m.bola(0.05, 1.76, 0, 0.19, N, 10, 0.4); m.caja(0.27, 1.62, 0, 0.16, 0.025, 0.3, N);
      },
      brillo: luzDe(brasa3D(0.4, 1.12), (m) => { for (const [a, b] of [[[-0.9, 1.25, 0.1], [-0.93, 1.0, 0.0]], [[-0.93, 1.0, 0.0], [-0.86, 0.85, 0.12]], [[-0.62, 1.4, 0.4], [-0.52, 1.15, 0.47]], [[-0.62, 1.4, -0.32], [-0.5, 1.12, -0.4]]]) m.viga(a, b, 0.045, '#ff8a2a', 0.02); m.bola(-0.43, 1.84, 0.04, 0.12, '#ffab3d', 8, 0.6); }),
      piezas: persona({ hombro: 1.26, cadera: 0.42, tela: T.carbon, manos: T.brea, w: 0.115, pie: 0.12, arma(m) { m.rollo([0.41, -0.95, 0], [0.41, 0.36, 0], 0.034, 0.034, T.marron); m.caja(0.41, 0.34, 0, 0.05, 0.36, 0.34, T.gris); for (const l of [-1, 1]) m.caja(0.47, 0.34, l * 0.17, 0.12, 0.34, 0.03, T.gris); for (const [y, z] of [[0.46, -0.08], [0.5, 0.07], [0.6, 0]]) m.bola(0.48, y, z, 0.08, '#ff8a2a', 7); } }) },

    picapedrero: { ...GENTE, ...ARMA_LARGA, sombra: 2.5, alto: 2.3, barra: 1.5, ojos: [0.33, 1.6, 0.085, 0.034, 0xffd98a],
      cuerpo(m) {
        m.tronco(0, 0.42, 0, 0.42, 0.54, 0.82, T.gris, 14); m.bola(0, 1.24, 0, 0.54, T.gris, 13, 0.45); m.caja(0.4, 0.3, 0, 0.14, 0.88, 0.6, T.marron); m.caja(0.48, 0.52, 0, 0.06, 0.2, 0.4, tono(T.marron, 0.75)); for (const [z, t] of [[-0.12, T.acero], [0, T.oro], [0.12, T.acero]]) m.rollo([0.5, 0.6, z], [0.5, 0.86, z], 0.025, 0.02, t); jirones(m, 0.5, 0.45);
        cabeza(m, 0.09, 1.58, 0.22); m.bola(0.19, 1.45, 0, 0.19, T.crema, 10, 0.95); m.viga([0.22, 1.42, 0], [0.38, 1.12, 0], 0.22, T.crema, 0.02); m.bola(0.05, 1.68, 0, 0.235, T.rojo, 11, 0.8); m.tronco(0.05, 1.63, 0, 0.245, 0.245, 0.08, tono(T.rojo, 0.75), 13); curva(m, [[-0.17, 1.66, 0], [-0.36, 1.56, 0.05], [-0.44, 1.36, 0.06]], 0.06, T.rojo);
      },
      brillo: brasa3D(0.5, 1.2),
      piezas: persona({ hombro: 1.26, cadera: 0.44, tela: T.piel, w: 0.16, pie: 0.14, arma(m) { m.rollo([0.41, -0.95, 0], [0.41, 0.5, 0], 0.045, 0.045, T.marron); m.caja(0.41, 0.42, 0, 0.72, 0.32, 0.34, T.gris); for (const x of [0.2, 0.62]) m.caja(x, 0.41, 0, 0.07, 0.34, 0.36, T.carbon); m.caja(0.79, 0.45, 0, 0.05, 0.26, 0.28, tono(T.gris, 1.2)); } }) },

    planidera: { ...GENTE, alza: 1.2, sombra: 2, alto: 2.35, ojos: [0.27, 1.78, 0.08, 0.034, 0x9fd8ff], anda: (f) => [sin(f * 0.5) * 0.06, sin(f * 0.5) * 0.05, -0.08],
      cuerpo(m) {
        const V = 0x3c4468; m.tronco(0, 0.03, 0, 0.68, 0.27, 1.4, V, 18); m.bola(0, 1.42, 0, 0.32, V, 12, 0.6); for (let i = 0; i < 9; i++) { const a = i * 0.698; m.viga([cos(a) * 0.3, 1.2, sin(a) * 0.3], [cos(a) * 0.7, 0.05, sin(a) * 0.7], 0.06, tono(V, i % 2 ? 0.7 : 1.25), 0.1); } m.viga([-0.4, 0.3, 0], [-1.15, 0.05, 0], 0.7, tono(V, 0.8), 0.2); jirones(m, 0.66, 0.6);
        m.bola(0.05, 1.76, 0, 0.19, T.perla, 12, 1.1); m.bola(-0.03, 1.8, 0, 0.25, V, 12, 1.15); for (const l of [-1, 1]) m.viga([0.08, 1.98, l * 0.17], [0.08, 1.05, l * 0.3], 0.13, tono(V, 1.15), 0.2); m.viga([-0.2, 1.9, 0], [-0.5, 0.6, 0], 0.44, tono(V, 0.9), 0.6);
        for (const [x, z] of [[0.1, -0.13], [0.15, 0], [0.1, 0.13]]) { m.bola(x, 2.04, z, 0.07, T.vino, 8); m.bola(x + 0.05, 2.07, z, 0.03, tono(T.vino, 1.4), 6); }
      },
      brillo: luzDe(brasa3D(0.32, 1.28), (m) => { for (const l of [-1, 1]) { m.viga([0.25, 1.74, l * 0.08], [0.27, 1.5, l * 0.09], 0.022, '#8fd0ff', 0.03); m.bola(0.34, 1.32 - (l + 1) * 0.1, l * 0.12, 0.03, '#9fd8ff', 6); m.bola(0.45, 0.95 + l * 0.12, l * 0.16, 0.028, '#9fd8ff', 6); } }),
      piezas: persona({ hombro: 1.4, cadera: 0.4, tela: 0x3c4468, manos: T.perla, w: 0.08, piernas: false, arma(m) { m.viga([0.42, -0.52, 0], [0.5, -0.92, 0.02], 0.16, T.perla, 0.05); for (const k of [-0.03, 0, 0.03]) m.rollo([0.43, -0.52, k], [0.54, -0.55, k], 0.016, 0.012, T.perla); } }) },

    domador: { ...GENTE, sombra: 1.9, alto: 2.4, ojos: [0.3, 1.74, 0.08, 0.032, 0xfff0a0],
      cuerpo(m) {
        m.tronco(0, 0.54, 0, 0.31, 0.37, 0.82, T.rojo, 14); m.bola(0, 1.34, 0, 0.37, T.rojo, 12, 0.5); m.caja(0.31, 0.6, 0, 0.1, 0.74, 0.24, T.crema); for (const y of [0.76, 0.95, 1.14]) { m.caja(0.37, y, 0, 0.03, 0.035, 0.44, T.oro); for (const l of [-1, 1]) m.bola(0.35, y + 0.02, l * 0.23, 0.035, T.oro, 7); }
        m.tronco(0, 0.52, 0, 0.35, 0.34, 0.1, T.carbon, 14); m.caja(0.35, 0.51, 0, 0.05, 0.12, 0.15, T.oro); for (const l of [-1, 1]) { m.viga([-0.18, 0.62, l * 0.16], [-0.42, 0.12, l * 0.2], 0.24, T.rojo, 0.12); m.tronco(0.03, 1.33, l * 0.4, 0.17, 0.13, 0.07, T.oro, 11); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.viga([0.03 + cos(a) * 0.15, 1.33, l * 0.4 + sin(a) * 0.13], [0.03 + cos(a) * 0.17, 1.22, l * 0.4 + sin(a) * 0.15], 0.03, T.oro); } } jirones(m, 0.34, 0.4);
        cabeza(m, 0.07, 1.7, 0.19); for (const l of [-1, 1]) curva(m, [[0.26, 1.63, l * 0.02], [0.28, 1.6, l * 0.12], [0.22, 1.7, l * 0.21]], 0.035, T.carbon); m.bola(0.04, 1.84, 0, 0.2, T.carbon, 12, 0.8);
        for (const l of [-1, 1]) m.cara([[0.24, 1.8, 0], [0.04, 1.84, l * 0.42], [-0.16, 1.8, 0], [0.04, 2.06, 0]], T.carbon, [0.04, 1.7, 0]); m.viga([0.24, 1.82, 0], [0.06, 1.86, 0.4], 0.03, T.oro); m.viga([0.24, 1.82, 0], [0.06, 1.86, -0.4], 0.03, T.oro); curva(m, [[0, 2.02, 0], [-0.16, 2.26, 0], [-0.4, 2.2, 0]], 0.08, T.crema);
      },
      brillo: brasa3D(0.42, 1.28),
      piezas: persona({ hombro: 1.32, cadera: 0.56, tela: T.rojo, manos: T.crema, w: 0.1, pie: 0.11, arma(m) { m.rollo([0.41, -0.66, 0], [0.41, -0.3, 0], 0.035, 0.03, T.oro); curva(m, [[0.41, -0.3, 0], [0.6, 0.05, 0.05], [0.95, 0.1, 0.12], [1.2, -0.2, 0.05], [1.25, -0.6, -0.1], [1.0, -0.9, -0.15]], 0.04, T.marron); m.viga([1.0, -0.9, -0.15], [0.86, -0.98, -0.16], 0.03, T.crema, 0.004); } }) },

    verdugo: { ...GENTE, ...ARMA_LARGA, sombra: 2.4, alto: 2.6, barra: 1.6, ojos: [0.3, 1.66, 0.09, 0.038, 0xff5a3a],
      cuerpo(m) {
        m.tronco(0, 0.52, 0, 0.4, 0.5, 0.74, T.piel, 14); m.bola(0, 1.26, 0, 0.5, T.piel, 13, 0.5); for (const l of [-1, 1]) { m.viga([0.42, 1.36, l * 0.34], [0.42, 0.6, -l * 0.3], 0.07, T.brea); m.viga([-0.38, 1.36, l * 0.34], [-0.36, 0.6, -l * 0.3], 0.07, T.brea); }
        m.tronco(0, 0.05, 0, 0.5, 0.42, 0.52, T.vino, 14); m.tronco(0, 0.52, 0, 0.44, 0.44, 0.12, T.brea, 14); m.caja(0.44, 0.5, 0, 0.06, 0.16, 0.2, T.oro); jirones(m, 0.48, 0.45);
        m.bola(0.05, 1.66, 0, 0.26, T.vino, 12, 1.05); m.tronco(0.02, 1.3, 0, 0.42, 0.24, 0.3, T.vino, 13); curva(m, [[0.03, 1.84, 0], [-0.05, 2.1, 0], [-0.2, 2.36, 0]], 0.2, T.vino); for (const l of [-1, 1]) m.bola(0.275, 1.66, l * 0.09, 0.05, '#14040a', 7, 0.8); m.caja(0.305, 1.52, 0, 0.02, 0.015, 0.2, '#3a0614');
      },
      brillo: brasa3D(0.5, 0.98),
      piezas: persona({ hombro: 1.3, cadera: 0.44, tela: T.piel, manos: T.brea, w: 0.15, pie: 0.14, arma(m) {
        m.rollo([0.41, -1.05, 0], [0.41, 0.72, 0], 0.042, 0.042, T.brea); for (const s of [-1, 1]) m.prisma([[0.41 + s * 0.03, 0.22, -0.045], [0.41 + s * 0.03, 0.56, -0.045], [0.41 + s * 0.03, 0.56, 0.045], [0.41 + s * 0.03, 0.22, 0.045]], [[0.41 + s * 0.42, 0.04, -0.006], [0.41 + s * 0.42, 0.76, -0.006], [0.41 + s * 0.42, 0.76, 0.006], [0.41 + s * 0.42, 0.04, 0.006]], T.acero); m.bola(0.41, 0.4, 0, 0.09, T.vino, 8); m.viga([0.41, 0.7, 0], [0.41, 0.98, 0], 0.08, T.acero, 0.005); } }) },

    sepulturero: { ...GENTE, ...ARMA_LARGA, sombra: 2, alto: 2.9, barra: 1.6, ojos: [0.31, 2.03, 0.08, 0.036, 0x9dffd8], anda: (f) => [Math.abs(cos(f)) * 0.04, sin(f) * 0.04, -0.12],
      cuerpo(m) {
        const G = 0x466458; m.tronco(0, 0.3, 0, 0.44, 0.27, 1.42, G, 13); m.bola(0, 1.7, 0, 0.32, G, 12, 0.5); m.tronco(0, 1.42, 0, 0.44, 0.26, 0.34, tono(G, 0.8), 13); for (const y of [0.8, 1.05, 1.3]) m.bola(0.36, y, 0.06, 0.03, T.gris, 6); m.viga([0.28, 1.6, -0.24], [0.34, 1.0, 0.26], 0.06, T.ocre); jirones(m, 0.44, 0.95);
        const K = T.marron; const caja = [[-0.36, 0.6, 0.17], [-0.36, 0.6, -0.17], [-0.36, 1.75, -0.33], [-0.36, 2.15, -0.17], [-0.36, 2.15, 0.17], [-0.36, 1.75, 0.33]]; m.prisma(caja, caja.map(([x, y, z]) => [x - 0.26, y, z]), K, tono(K, 0.9)); m.caja(-0.645, 1.45, 0, 0.03, 0.5, 0.06, T.oro); m.caja(-0.645, 1.75, 0, 0.03, 0.06, 0.26, T.oro); // el cajón
        cabeza(m, 0.12, 2.0, 0.18); m.bola(0.2, 1.88, 0, 0.14, T.gris, 9, 1); m.viga([0.23, 1.86, 0], [0.34, 1.55, 0], 0.16, T.gris, 0.01); m.tronco(0.1, 2.1, 0, 0.46, 0.44, 0.04, T.brea, 18); m.tronco(0.1, 2.13, 0, 0.2, 0.17, 0.3, T.brea, 14); m.tronco(0.1, 2.14, 0, 0.21, 0.205, 0.07, T.turquesa, 14);
      },
      brillo: luzDe(brasa3D(0.34, 1.42), (m) => { for (let i = 0; i < 7; i++) { const a = i * 0.9; m.bola(cos(a) * 0.55, 0.12 + (i % 3) * 0.14, sin(a) * 0.55, 0.03, '#6ff0c8', 5); } }),
      piezas: persona({ hombro: 1.64, cadera: 0.44, tela: 0x466458, w: 0.095, arma(m) { m.rollo([0.41, -1.5, 0], [0.41, 0.3, 0], 0.032, 0.032, T.marron); m.rollo([0.41, 0.3, -0.12], [0.41, 0.3, 0.12], 0.03, 0.03, T.gris); m.caja(0.41, 0.3, 0, 0.045, 0.36, 0.36, T.gris); m.viga([0.41, 0.64, 0], [0.41, 0.86, 0], 0.32, T.gris, 0.03); m.bola(0.45, 0.6, 0, 0.12, T.brea, 7, 0.7); } }) },

    guardiaSol: { ...GENTE, ...ARMA_LARGA, sombra: 2.6, alto: 2.95, barra: 1.8, ojos: [0.31, 1.84, 0.09, 0.036, 0xfff6c8],
      cuerpo(m) {
        const O = T.oro; m.tronco(0, 0.6, 0, 0.36, 0.46, 0.84, O, 15); m.bola(0, 1.42, 0, 0.46, O, 13, 0.5); m.viga([0.44, 1.4, 0], [0.38, 0.66, 0], 0.05, tono(O, 0.7)); for (const y of [0.86, 1.04]) m.tronco(0, y, 0, 0.43, 0.43, 0.03, tono(O, 0.7), 15); for (let i = 0; i < 9; i++) { const a = i * 0.698; m.viga([cos(a) * 0.36, 0.64, sin(a) * 0.36], [cos(a) * 0.46, 0.34, sin(a) * 0.46], 0.22, i % 2 ? T.bronce : O, 0.16); }
        for (const l of [-1, 1]) { m.viga([-0.3, 1.46, l * 0.18], [-0.75, 0.08, l * 0.26], 0.4, T.vino, 0.5); m.bola(0, 1.46, l * 0.48, 0.22, O, 11, 0.85); m.viga([0, 1.6, l * 0.5], [-0.04, 1.86, l * 0.62], 0.1, O, 0.006); } jirones(m, 0.44, 0.55);
        m.tronco(0.05, 1.6, 0, 0.23, 0.22, 0.36, O, 14); m.bola(0.05, 1.96, 0, 0.22, O, 12, 0.7); m.caja(0.24, 1.8, 0, 0.1, 0.07, 0.3, '#0c0f13'); for (const z of [-0.08, 0, 0.08]) m.caja(0.275, 1.65, z, 0.02, 0.11, 0.02, '#5a3a08');
        for (let i = 0; i < 9; i++) { if (i === 6) continue; const a = (i / 8) * PI; const l = i % 2 ? 0.3 : 0.44; m.viga([0.0, 2.02 + sin(a) * 0.16, cos(a) * 0.2], [0, 2.02 + sin(a) * (0.16 + l), cos(a) * (0.2 + l)], 0.09, O, 0.006); } m.tronco(0.0, 1.99, 0, 0.24, 0.22, 0.05, tono(O, 0.7), 14); // el sol del yelmo, con un rayo de menos
      },
      brillo: brasa3D(0.47, 1.3),
      piezas: (() => { const partes = persona({ hombro: 1.44, cadera: 0.52, tela: T.bronce, manos: T.oro, w: 0.13, pie: 0.13, arma(m) { m.rollo([0.41, -1.35, 0], [0.41, 0.85, 0], 0.034, 0.034, T.vino); m.prisma([[0.44, 0.42, -0.04], [0.44, 0.78, -0.04], [0.44, 0.78, 0.04], [0.44, 0.42, 0.04]], [[0.82, 0.3, -0.005], [0.82, 0.92, -0.005], [0.82, 0.92, 0.005], [0.82, 0.3, 0.005]], T.acero); m.viga([0.38, 0.6, 0], [0.08, 0.5, 0], 0.13, T.acero, 0.006); m.viga([0.41, 0.84, 0], [0.41, 1.35, 0], 0.1, T.oro, 0.005); m.tronco(0.41, 0.8, 0, 0.07, 0.07, 0.07, T.oro, 9); } });
        const [en, izquierda, mueve] = partes[1];
        partes[1] = [en, (m) => { izquierda(m); const e = [[0.5, 0.02, -0.3], [0.5, 0.02, 0.3], [0.5, -0.5, 0.3], [0.5, -0.95, 0], [0.5, -0.5, -0.3]]; m.prisma(e, e.map(([x, y, z]) => [x + 0.07, y * 0.94 - 0.02, z * 0.88]), T.oro, T.vino); m.bola(0.57, -0.34, 0, 0.1, T.oro, 9, 1); for (let i = 0; i < 8; i++) { const a = i * 0.7854; m.viga([0.58, -0.34 + sin(a) * 0.11, cos(a) * 0.11], [0.58, -0.34 + sin(a) * 0.2, cos(a) * 0.2], 0.035, T.oro, 0.006); } }, mueve]; return partes; })() },
  };
}
