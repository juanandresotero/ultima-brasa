// Lo que cada clase cambia en el dibujo chico del héroe, el que camina por el mapa: sus armas nuevas, lo que lleva en la espalda,
// en la otra mano y en la cabeza. Los trazos son los de siempre (plano.js); lo ordena pintarHeroe (criaturas.js).
import { barra, borde, C, cap, cris, luz, orbe, pol, punta } from './plano.js';

const raya = (c, puntos, color, grosor) => { c.beginPath(); puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); borde(c, color, grosor); };
const curva = (c, T, [x, y], [cx, cy], [fx, fy], grosor) => { for (const [w, tono] of [[grosor + 2.8, T[3]], [grosor, T[1]]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(cx, cy, fx, fy); borde(c, tono, w); } };
const costura = { grosor: 1, luz: 0 };
const PELO = { arquero: C.oxido, caballero: C.brea, mago: C.perla };

/** Las armas de cada clase: el puño en (0, 0) y la punta hacia arriba. `T`: el tono de su nivel; `s`: cuánto la alarga la evolución. */
export const ARMAS_MANO = {
  sable(c, T, s) { pol(c, T, [[-3, -3], [-3.5, -14 - s], [2, -24 - s], [8, -29 - s], [6.5, -18 - s], [3, -3]], { sombra: 0.55, luz: 0.3 }); cap(c, C.oro, 0, 0, 10, 3.5, 1); raya(c, [[5, -2], [6.5, 3], [1, 7]], C.oro[1], 1.8); barra(c, C.marron, [0, 1], [0, 6], 2.5); },
  espadon(c, T, s) { pol(c, T, [[-4.5, -5], [-4.5, -30 - s], [0, -38 - s], [4.5, -30 - s], [4.5, -5]], { sombra: 0.5, luz: 0.2 }); raya(c, [[0, -7], [0, -28 - s]], T[2], 1.6); cap(c, C.oro, 0, -1, 17, 4.5, 1); barra(c, C.marron, [0, 1], [0, 11], 3); orbe(c, C.oro, 0, 13, 2.5, 1); },
  arcoCorto(c, T, s) { raya(c, [[-4, -12 - s], [-4, 10 + s]], '#fff6dd', 1); curva(c, T, [-6, -15 - s], [12, -14], [5, -1], 3.2); curva(c, T, [5, -1], [12, 12], [-6, 13 + s], 3.2); cap(c, C.marron, 6, 3, 5, 8, 1); },
  arcoLargo(c, T, s) { raya(c, [[-4, -28 - s], [-4, 24 + s]], '#fff6dd', 1); curva(c, T, [-5, -30 - s], [16, -2], [-5, 26 + s], 3.6); for (const y of [-16, 12]) cap(c, C.oro, 3.5, y + 1, 5.5, 2.6, 0.5, { grosor: 1 }); cap(c, C.marron, 5.5, 3, 5, 9, 1); },
  baston(c, T, s) { barra(c, C.marron, [0, 16], [0, -23 - s], 3); curva(c, C.marron, [0, -23 - s], [-8, -36 - s], [3, -37 - s], 2.8); curva(c, C.marron, [3, -37 - s], [11, -35 - s], [7, -28 - s], 2.4); luz(c, 2, -30 - s, 10, '190,215,255', 0.7); cris(c, T, 2, -26 - s, 6, 9); cap(c, C.oro, 0, -16 - s, 5, 3, 0.5, { grosor: 1 }); },
  vara(c, T, s) { barra(c, C.marron, [0, 6], [0, -15 - s], 2.2); luz(c, 0, -20 - s, 10, '255,225,160', 0.7); pol(c, T, [[0, -28 - s], [2, -22 - s], [7, -20 - s], [2, -18 - s], [0, -12 - s], [-2, -18 - s], [-7, -20 - s], [-2, -22 - s]], { sombra: 0.5, luz: 0, grosor: 1.4 }); },
  cetro(c, T, s) { barra(c, T, [0, 11], [0, -18 - s], 3.2); for (const l of [-1, 1]) punta(c, T, l * 2, -17 - s, l * 6, -15, 3.4, l * 0.5); luz(c, 0, -26 - s, 11, '200,180,255', 0.7); orbe(c, C.violeta, 0, -25 - s, 4.5, 1.4); cap(c, C.oro, 0, -15 - s, 8, 3, 1, { grosor: 1 }); },
};

/** La tela de cada clase, y sus partes. `d`: lo de comoSeVe; `capa`: su tela; `E`: el borde de su evolución; `p`: el paso. */
export const CLASE_MAPA = {
  arquero: {
    tela: C.musgo,
    atras(c, d, capa, E, p) {
      pol(c, capa, [[-7, -12], [-13 - Math.abs(p) * 2, 7], [-8, 5], [-5, 10], [0, 6], [5, -12]]);
      if (d.mano !== 'carcaj') return;
      c.save(); c.translate(-9, -9); c.rotate(-0.42); for (const [x, T] of [[-3, C.rojo], [0, C.crema], [3, C.rojo]]) { raya(c, [[x, -8], [x, -14]], C.ocre[1], 1.4); punta(c, T, x, -11, x * 0.3, -7, 2.2); } cap(c, C.marron, 0, 9, 10, 17, 3); cap(c, E, 0, -5, 11, 4, 1, costura); c.restore();
    },
    cuerpo(c, d, E) { raya(c, [[7, -11], [-7, 3]], C.brea[3], 4); raya(c, [[7, -11], [-7, 3]], C.marron[1], 2.2); pol(c, C.musgo, [[-11, -9], [-6, -14], [7, -14], [11, -9], [5, -7], [0, -3], [-6, -7]]); orbe(c, E, 1, -8, 2.2, 1); },
    otra() {}, // la mano libre: la dibuja el cuerpo
    cabeza(c, d, capa, E, p) {
      orbe(c, capa, 0, -20, 11); punta(c, capa, -6, -25, -9, 4 + p, 5, 0.3); orbe(c, C.piel, 4, -18, 7, 1.5); pol(c, PELO.arquero, [[-1, -21], [3, -25], [11, -22], [6, -21.5]], costura);
      punta(c, C.crema, -1, -29, -9, -9, 2.4, -0.3); punta(c, C.rojo, 1, -30, -5, -10, 2, -0.3);
      if (d.sexo === 'ella') { barra(c, PELO.arquero, [-1, -13], [-3 - p, -2], 2.6); cap(c, C.crema, -3 - p, 1, 4.5, 2.5, 0.5, { grosor: 1 }); }
    },
  },
  caballero: {
    tela: C.vino,
    atras(c, d, capa, E, p) { pol(c, capa, [[-7, -12], [-17 - Math.abs(p) * 2, 12], [-9, 14], [1, 10], [5, -12]]); if (d.sexo === 'ella') punta(c, PELO.caballero, -6, -20, -8 - p, 17, 5.5, 0.2); },
    cuerpo(c, d, E) { pol(c, C.vino, [[-5, -13], [6, -13], [7, 8], [1, 11], [-6, 8]], { grosor: 1.3 }); orbe(c, E, 1, -5, 2.8, 1); for (let i = 0; i < 6; i++) { const a = i * 1.047; raya(c, [[1 + Math.cos(a) * 3.6, -5 + Math.sin(a) * 3.6], [1 + Math.cos(a) * 5, -5 + Math.sin(a) * 5]], E[1], 1.2); } for (const l of [-1, 1]) orbe(c, d.armadura ? E : C.gris, l * 10, -10, 5.5); },
    otra() {},
    cabeza(c, d, capa, E, p) {
      orbe(c, C.piel, 2, -18, 8.5); if (d.sexo !== 'ella') pol(c, PELO.caballero, [[-3, -17], [10, -16], [8, -11], [2, -9.5], [-2, -12]], { ...costura, sombra: 1.3 });
      const M = d.etapa >= 4 ? C.oro : d.etapa >= 2 ? C.acero : C.gris; punta(c, C.rojo, -2, -29, -13, -1 + p, 5, 0.55);
      c.beginPath(); c.arc(1, -20, 10, Math.PI * 0.98, Math.PI * 2.02); c.closePath(); c.fillStyle = M[1]; c.fill(); borde(c, M[3], 2); c.beginPath(); c.arc(-1, -21, 6.5, Math.PI * 1.05, Math.PI * 1.5); borde(c, M[0], 2);
      pol(c, M, [[-9, -21], [-4, -21], [-4, -12], [-8, -14]], { grosor: 1.4 }); cap(c, E, 1, -19, 21, 3, 1, { grosor: 1.2 }); cap(c, E, 6, -14, 2.8, 6, 0.5, { grosor: 1 });
    },
  },
  mago: {
    tela: C.azul,
    atras(c, d, capa, E, p) { if (d.sexo === 'ella') { punta(c, PELO.mago, -5, -20, -7 - p, 21, 6, 0.15); punta(c, PELO.mago, 4, -18, 6, 14, 3.5, -0.2); } },
    cuerpo(c, d, E, p) {
      pol(c, C.azul, [[-9, -12], [9, -12], [12 + p, 12], [4, 14], [-4, 13], [-12 - p, 12]]); pol(c, d.armadura ? E : C.perla, [[-2, -12], [4, -12], [5, 13], [-2, 13]], { grosor: 1, sombra: 0.6 }); raya(c, [[-12 - p, 11], [-4, 12.5], [4, 13], [12 + p, 11]], E[1], 2); cap(c, C.violeta, 0, 3, 19, 4, 1, { grosor: 1.2 });
      for (const [x, y] of [[-6, 7], [8, 6], [-6, -5]]) { raya(c, [[x - 1.7, y], [x + 1.7, y]], C.oro[0], 1); raya(c, [[x, y - 1.7], [x, y + 1.7]], C.oro[0], 1); }
    },
    otra(c, d) { // el grimorio abierto, flotando apenas sobre la mano
      if (d.mano !== 'grimorio') return; luz(c, -11, -5, 13, '190,205,255', 0.6); pol(c, C.vino, [[-20, -7], [-11, -4], [-2, -7], [-2, 3], [-11, 6], [-20, 3]], { grosor: 1.4 }); pol(c, C.crema, [[-19, -9], [-11, -5.5], [-11, 3], [-19, 0]], costura); pol(c, C.crema, [[-3, -9], [-11, -5.5], [-11, 3], [-3, 0]], { ...costura, sombra: 0.2 }); for (const y of [-5, -2.5]) { raya(c, [[-17, y], [-13, y + 1.5]], C.crema[2], 1); raya(c, [[-5, y], [-9, y + 1.5]], C.crema[2], 1); }
    },
    cabeza(c, d, capa, E, p) {
      orbe(c, C.piel, 2, -18, 8.5); if (d.sexo !== 'ella') pol(c, PELO.mago, [[-3, -16], [10, -15], [8, -7], [4, 1], [0, -7]], { grosor: 1.4, sombra: 0.8 }); else pol(c, PELO.mago, [[-6, -23], [0, -24], [-2, -15], [-6, -10]], costura);
      pol(c, capa, [[-9, -24], [-6, -34], [-3, -41], [-10 - p, -47], [4, -44], [8, -34], [11, -24]]); c.beginPath(); c.ellipse(1, -24, 16, 4.5, 0.05, 0, 7); c.fillStyle = capa[1]; c.fill(); borde(c, capa[3], 2); pol(c, E, [[-7, -26], [10, -26], [9, -30], [-6, -30]], { grosor: 1.2 }); raya(c, [[1, -39], [1, -34]], C.oro[0], 1.3); raya(c, [[-1.5, -36.5], [3.5, -36.5]], C.oro[0], 1.3); orbe(c, E, -10 - p, -47, 2, 1);
    },
  },
};
