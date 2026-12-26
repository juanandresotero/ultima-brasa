// Torres y minas. Reglas: un color dueño por torre, tres a seis masas grandes y una silueta que se reconozca
// a 40 pixeles. Cuatro formas: niveles 1, 3, 6 y 9. Al 7 la banda pasa a oro. Las mutaciones de la
// tienda conservan el dibujo y cambian la base: una gema por mutación, y con la quinta, alas de oro.
import { DE_TIENDA } from './torres-tienda.js';
import { barra, borde, C, cap, cil, cris, disco, luz, orbe, piso, pol, punta } from './plano.js';

export const forma = (nivel) => (nivel >= 9 ? 3 : nivel >= 6 ? 2 : nivel >= 3 ? 1 : 0);
export const banda = (n) => (n >= 7 ? C.oro : C.carbon);

/** Lo que va detrás y delante de una torre mutada. `n`: de 1 a 5. */
function detras(c, T, n) {
  if (n >= 3) for (const l of [-1, 1]) punta(c, n >= 5 ? C.oro : T, l * 15, 14, l * 13, n >= 4 ? -27 : -17, 5, -l * 0.35);
  if (n >= 5) { luz(c, 0, -10, 50, '255,205,90', 0.5); for (const l of [-1, 1]) for (const [dx, dy] of [[17, -34], [20, -20]]) punta(c, C.oro, l * 12, 6, l * dx, dy, 4.5, -l * 0.25); }
  cil(c, n >= 5 ? C.oro : n >= 3 ? C.acero : C.carbon, 0, 19, 25, 6);
}
function delante(c, T, n) {
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 8.5; const y = 25.5 - (x / 25) ** 2 * 7; pol(c, T, [[x - 3.6, y], [x, y - 4.6], [x + 3.6, y], [x, y + 4.6]], { grosor: 1.4 }); }
}

/** Arco visto de arriba, apuntando a la derecha. */
export function arcoGiro(c, t, T, flecha = C.crema) {
  c.save(); c.scale(t, t);
  c.beginPath(); c.moveTo(4, -15); c.lineTo(-7, 0); c.lineTo(4, 15); borde(c, '#f4eeda', 1.3);
  for (const [w, color] of [[7, T[3]], [4, T[1]]]) { c.beginPath(); c.moveTo(3, -16); c.quadraticCurveTo(17, 0, 3, 16); borde(c, color, w); }
  barra(c, C.marron, [-9, 0], [9, 0], 4.5); pol(c, flecha, [[12, -4.5], [22, 0], [12, 4.5]], { luz: 0, sombra: 2 });
  c.restore();
}
export function tubo(c, T, largo, g, boca = C.carbon) {
  c.beginPath(); c.roundRect(-10, -g / 2, largo + 10, g, 4); c.fillStyle = T[1]; c.fill(); c.save(); c.clip(); c.fillStyle = T[0]; c.fillRect(-12, -g / 2, largo + 16, g * 0.26); c.fillStyle = T[2]; c.fillRect(-12, g * 0.16, largo + 16, g); c.restore();
  c.beginPath(); c.roundRect(-10, -g / 2, largo + 10, g, 4); borde(c, T[3]); cap(c, boca, largo - 1, g * 0.64, 6, g * 1.28, 2, { luz: 0, sombra: 2 });
}

const CLASICAS = {
  // Verde: la torre del cazador.
  flechas: {
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.verde; const alto = [20, 24, 30, 34][e]; piso(c, 20, 9);
      if (e === 3) for (const l of [-1, 1]) for (const [dx, dy] of [[20, -4], [22, -14], [17, -23]]) punta(c, C.oro, l * 9, 6 - alto, l * dx, dy, 4.5, l * 0.15);
      if (e >= 1) cil(c, banda(d.nivel), 0, 15, 16.5, 5); cil(c, T, 0, e ? 11 : 14, 12, e ? alto - 3 : alto, 10); // la base va siempre antes que el cuerpo
      if (e >= 2) pol(c, C.carbon, [[-3, 16 - alto * 0.45], [0, 9 - alto * 0.45], [3, 16 - alto * 0.45], [3, 23 - alto * 0.45], [-3, 23 - alto * 0.45]], { luz: 0, sombra: 2, grosor: 1 });
      cil(c, T, 0, 14 - alto, 16, 6); if (e >= 2) for (const x of [-13, 0, 13]) cap(c, T, x, (x ? 10 : 14.5) - alto, 7, 8, 1);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: [13, 17, 24, 29][e], pintar: (c) => { if (e === 3) for (const a of [-0.5, 0.5]) { c.save(); c.rotate(a); barra(c, C.crema, [0, 0], [19, 0], 2); c.restore(); } arcoGiro(c, [0.85, 0.95, 1, 1.1][e], e === 3 ? C.oro : C.crema); } }; },
  },
  // Madera y cuero: el cuartel. Un galpón con su portón, escudos colgados y el estandarte de la brasa.
  cuartel: {
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.marron; const alto = [19, 22, 26, 28][e]; const techo = e === 3 ? C.oro : e === 2 ? C.gris : C.brea; piso(c, 24, 10);
      if (e === 3) for (const l of [-1, 1]) punta(c, C.oro, l * 17, 8 - alto, l * 8, -16, 5, -l * 0.3);
      cil(c, e >= 1 ? C.gris : C.carbon, 0, 17, 23, 5); cap(c, T, 0, 13, 38, alto, 3);
      for (const x of [-12.5, 12.5]) barra(c, C.marron, [x, 12], [x, 15 - alto], 2.2);
      if (e >= 2) for (const x of [-15, -5, 5, 15]) cap(c, techo, x, 15 - alto, 8, 7, 1); // almenas: ya es un fortín
      else pol(c, techo, [[-23, 14 - alto], [-12, 2 - alto], [12, 2 - alto], [23, 14 - alto]]); // techo a dos aguas
      cap(c, C.carbon, 0, 13, 11, 13, 5.5, { luz: 0, sombra: 2 });
      for (const l of e >= 1 ? [-1, 1] : [1]) { orbe(c, C.naranja, l * 12.5, 4, 5.4, 1.6); c.beginPath(); c.arc(l * 12.5, 4, 1.9, 0, 7); c.fillStyle = C.crema[0]; c.fill(); }
      const mastil = 4 - alto - [12, 15, 19, 21][e]; barra(c, C.crema, [-15, 14 - alto], [-15, mastil], 2);
      pol(c, e === 3 ? C.oro : C.naranja, [[-14, mastil], [-1 + e, mastil + 2.5], [-5, mastil + 5.5], [-1 + e, mastil + 8.5], [-14, mastil + 11]]);
    },
  },
  // Rojo: el cañón.
  canon: {
    cuerpo(c, d) { const e = forma(d.nivel); piso(c, 23, 11); cil(c, C.carbon, 0, 13, [16, 18, 20, 21][e], [5, 6, 7, 7][e]); if (e >= 1) cil(c, e === 3 || d.nivel >= 7 ? C.oro : C.rojo, 0, [0, 8, 7, 7][e], [0, 14, 16, 17][e], 4); },
    giro: (d) => { const e = forma(d.nivel); return { alto: [0, 4, 6, 6][e], pintar(c) {
      if (e === 3) for (const y of [-6, 6]) { c.save(); c.translate(0, y); tubo(c, C.rojo, 24, 10, C.oro); c.restore(); } else tubo(c, C.rojo, [17, 20, 24][e], [12, 14, 17][e], banda(d.nivel));
      orbe(c, C.rojo, -2, 0, [8, 10, 12.5, 13][e]); if (e >= 2) orbe(c, C.carbon, -2, 0, 5);
    } }; },
  },
  // Celeste: hielo.
  hielo: {
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.celeste; piso(c, 21, 10); luz(c, 0, -8, 34, '120,215,250', 0.35); disco(c, T, 0, 11, 18 + e, 0);
      if (e === 0) { cris(c, T, 8, 12, 10, 18, 4); cris(c, T, -2, 11, 14, 34); }
      else if (e === 1) { cris(c, T, -10, 11, 11, 23, -6); cris(c, T, 10, 11, 11, 23, 6); cris(c, T, 0, 14, 16, 39); }
      else if (e === 2) { cris(c, T, -11, 10, 12, 30, -7); cris(c, T, 11, 10, 12, 30, 7); cris(c, T, 0, 14, 19, 56); cris(c, T, -8, 17, 9, 14, -2); cris(c, T, 8, 17, 9, 14, 2); }
      else { cil(c, C.oro, 0, 13, 9, 9); cris(c, T, -11, 14, 12, 22, -5); cris(c, T, 11, 14, 12, 22, 5); c.save(); c.translate(0, -27); for (let i = 0; i < 6; i++) { c.save(); c.rotate((i * Math.PI) / 3); cris(c, T, 0, -5, 11, 21); c.restore(); } orbe(c, T, 0, 0, 8.5); c.restore(); }
    },
  },
  // Naranja: fuego.
  brasero: {
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.naranja; piso(c, 21, 10); const cuenco = (y, r, h) => { pol(c, T, [[-r, y - h], [r, y - h], [r * 0.55, y], [-r * 0.55, y]]); disco(c, C.carbon, 0, y - h, r, 2); luz(c, 0, y - h, r * 1.8, '255,130,40', 0.5); };
      if (e === 0) { cil(c, C.carbon, 0, 15, 11, 4); cil(c, C.carbon, 0, 11, 5, 8); cuenco(4, 16, 12); }
      else if (e === 1) { cil(c, C.carbon, 0, 16, 17, 5); cil(c, T, 0, 11, 11, 7); cuenco(4, 18, 13); }
      else if (e === 2) {
        for (const l of [-1, 1]) punta(c, C.crema, l * 13, -13, l * 11, -16, 4.5, -l * 0.4); pol(c, T, [[-17, 17], [-19, -8], [-12, -20], [12, -20], [19, -8], [17, 17]]);
        for (const l of [-1, 1]) pol(c, C.fuego, [[l * 3, -4], [l * 14, -10], [l * 12, -1]], { luz: 0, sombra: 2 }); pol(c, C.fuego, [[-12, 5], [12, 5], [8, 14], [-8, 14]], { luz: 0, sombra: 2 }); disco(c, C.carbon, 0, -20, 12.5, 2); luz(c, 0, 8, 20, '255,170,60', 0.5);
      } else { for (const l of [-1, 1]) for (const [dx, dy] of [[21, -7], [21, -20], [14, -30]]) punta(c, C.oro, l * 9, -2, l * dx, dy, 5, l * 0.18); cil(c, C.carbon, 0, 16, 15, 5); cil(c, T, 0, 11, 7, 9); cuenco(4, 18, 13); }
    },
    fuegos: (e) => [-9, -10, -20, -10][e],
  },
  // Violeta: rayos.
  tesla: {
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.violeta; piso(c, 19, 9); const chispa = (y, r) => { luz(c, 0, y, r * 3, '190,150,255', 0.7); orbe(c, ['#ffffff', '#e4d2ff', '#a77cf0', '#2a1458'], 0, y, r); };
      if (e === 0) { pol(c, T, [[-13, 16], [-4, -20], [4, -20], [13, 16]]); chispa(-26, 7.5); }
      else if (e === 1) { cap(c, T, 0, 17, 34, 15, 4); for (const l of [-1, 1]) { punta(c, C.crema, l * 10, 3, l * 6, -34, 4.5, l * 0.16); orbe(c, ['#ffffff', '#e4d2ff', '#a77cf0', '#2a1458'], l * 16, -33, 4.5); } }
      else if (e === 2) { cil(c, C.carbon, 0, 16, 18, 5); cil(c, T, 0, 11, 9, 32); for (const y of [6, -5, -16]) cil(c, banda(d.nivel) === C.oro ? C.oro : C.violeta, 0, y, 14, 4); chispa(-31, 9); }
      else { cil(c, C.carbon, 0, 16, 17, 5); cil(c, T, 0, 11, 11, 8); chispa(-22, 15); for (const l of [-1, 1]) punta(c, C.oro, l * 10, 6, l * 9, -46, 5.5, l * 0.42); }
    },
  },
  // Dorado arena: la ballesta de asedio.
  ballesta: {
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.arena; piso(c, 22, 10); if (e === 3) for (const l of [-1, 1]) punta(c, C.crema, l * 13, 10, l * 14, -27, 6, -l * 0.35);
      if (e === 0) pol(c, T, [[-17, 17], [-9, -6], [9, -6], [17, 17], [8, 17], [0, 5], [-8, 17]]); else pol(c, T, [[-18, 17], [-13, [0, -6, -15, -13][e]], [13, [0, -6, -15, -13][e]], [18, 17]]);
      if (e >= 1) cap(c, banda(d.nivel), 0, 13, 37 , 6, 2); if (e === 1) for (const l of [-1, 1]) pol(c, C.marron, [[l * 14, -8], [l * 25, -4], [l * 25, 11], [l * 14, 18]]); cil(c, C.carbon, 0, [-5, -5, -13, -11][e], 11, 4);
    },
    giro: (d) => { const e = forma(d.nivel); return { alto: [11, 11, 19, 17][e], pintar: (c) => arcoGiro(c, [1.2, 1.3, 1.4, 1.5][e], e === 3 ? C.oro : C.arena, e === 3 ? C.rojo : C.crema) }; },
  },
  // Rosa: la plaga.
  esporas: {
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.rosa; piso(c, 20, 10); luz(c, 0, -6, 32, '255,130,200', 0.28);
      const hongo = (x, y, r, h) => { cap(c, C.crema, x, y, r * 0.62, h + 3, 3); const g = () => { c.moveTo(x - r, y - h); c.bezierCurveTo(x - r, y - h - r * 1.25, x + r, y - h - r * 1.25, x + r, y - h); c.quadraticCurveTo(x, y - h + r * 0.45, x - r, y - h); c.closePath(); }; c.save(); c.beginPath(); g(); c.fillStyle = T[1]; c.fill(); c.clip(); c.fillStyle = T[2]; c.fillRect(x + r * 0.3, y - 90, 60, 120); c.restore(); c.beginPath(); g(); borde(c, T[3]); for (const [u, v, k] of [[-0.45, -0.3, 0.2], [0.15, -0.55, 0.17]]) { c.beginPath(); c.ellipse(x + u * r, y - h + v * r, k * r, k * r * 0.8, 0, 0, 7); c.fillStyle = T[0]; c.fill(); } };
      if (e === 0) hongo(0, 16, 16, 16); else if (e === 1) { hongo(-12, 14, 10, 11); hongo(12, 15, 9, 9); hongo(0, 18, 15, 22); }
      else if (e === 2) { for (const l of [-1, 1]) punta(c, C.verde, l * 8, 14, l * 17, -13, 4.5, l * 0.5); orbe(c, T, 0, -4, 19); c.beginPath(); c.ellipse(0, -9, 12, 7, 0, 0, 7); c.fillStyle = T[3]; c.fill(); for (let i = -1; i <= 1; i++) { pol(c, C.crema, [[i * 7 - 3, -14], [i * 7 + 3, -14], [i * 7, -8]], { luz: 0, sombra: 2, grosor: 1 }); pol(c, C.crema, [[i * 7 - 3, -4], [i * 7 + 3, -4], [i * 7, -9]], { luz: 0, sombra: 2, grosor: 1 }); } }
      else { for (const l of [-1, 1]) punta(c, C.verde, l * 6, 15, l * 20, -10, 5, l * 0.55); cap(c, C.verde, 0, 17, 9, 28, 3); c.save(); c.translate(0, -20); for (let i = 0; i < 6; i++) { c.save(); c.rotate((i * Math.PI) / 3); punta(c, T, 0, -6, 0, -23, 9); c.restore(); } orbe(c, C.oro, 0, 0, 10); c.restore(); }
    },
  },
  // Azul: el mortero, y al final un volcán.
  mortero: {
    cuerpo(c, d) {
      const e = forma(d.nivel); const T = C.azul; piso(c, 23, 11);
      if (e < 3) { cil(c, C.carbon, 0, 14, [17, 19, 20][e], 5); if (e >= 1) cil(c, T, 0, 9, [0, 15, 16][e], [0, 5, 8][e]); if (e === 2) cil(c, banda(d.nivel), 0, 9, 17.5, 3); }
      else { cil(c, C.oro, 0, 15, 25, 4); pol(c, T, [[-21, 14], [-9, -24], [9, -24], [21, 14]]); pol(c, C.fuego, [[-6, -24], [6, -24], [3, -10], [5, 0], [0, -6], [-4, 5], [-3, -10]], { luz: 0, sombra: 2 }); disco(c, C.fuego, 0, -24, 10, 0); luz(c, 0, -26, 26, '255,140,40', 0.55); }
    },
    giro: (d) => { const e = forma(d.nivel); if (e === 3) return null; const r = [11, 12.5, 14][e]; return { alto: [6, 9, 11][e], pintar(c) { orbe(c, C.azul, -3, 0, r); cap(c, C.azul, 6, r * 0.85, 11, r * 1.7, 2); cap(c, banda(d.nivel), 12, r, 6, r * 2, 3, { luz: 0, sombra: 2 }); c.beginPath(); c.ellipse(13, 0, r * 0.32, r * 0.66, 0, 0, 7); c.fillStyle = '#05070c'; c.fill(); } }; },
  },
};

const COLOR = { flechas: 'verde', cuartel: 'marron', canon: 'rojo', hielo: 'celeste', brasero: 'naranja', tesla: 'violeta', ballesta: 'arena', esporas: 'rosa', mortero: 'azul' };
/** Todas las torres: `color` es el nombre de su paleta en plano.js. */
export const TORRES = Object.fromEntries(Object.entries({ ...CLASICAS, ...DE_TIENDA }).map(([tipo, receta]) => {
  const color = receta.color ?? COLOR[tipo];
  return [tipo, { ...receta, color, cuerpo(c, d) {
    if (d.mut) detras(c, C[color], d.mut);
    receta.cuerpo(c, d);
    if (d.mut) delante(c, C[color], d.mut);
  } }];
}));

// ---------- Minas sin recurso, para la tienda y los botones: tres siluetas distintas ----------
const pepitas = (c) => { for (const [x, y, T] of [[-15, 15, C.marron], [-5, 18, C.gris], [6, 18, C.oxido], [16, 15, C.turquesa]]) orbe(c, T, x, y, 4.6, 1.6); };
const boca = (c, y, w, h) => { c.beginPath(); c.roundRect(-w / 2, y - h, w, h, [w / 2, w / 2, 0, 0]); c.fillStyle = '#08070b'; c.fill(); for (const l of [-1, 1]) cap(c, C.marron, (l * w) / 2, y, 5, h, 1); cap(c, C.marron, 0, y - h + 3, w + 11, 6, 2); };
const pico = (c, x, y) => { barra(c, C.marron, [x - 7, y + 12], [x + 5, y - 8], 3.4); punta(c, C.acero, x + 5, y - 8, -15, -2, 3.4, -0.25); punta(c, C.acero, x + 5, y - 8, 9, 11, 3.4, 0.25); };
export const GENERICAS = {
  // Una boca en la roca y un pico.
  mina(c) { piso(c, 24, 10); pol(c, C.gris, [[-23, 14], [-20, -6], [-8, -21], [6, -24], [19, -9], [23, 14]]); boca(c, 13, 20, 24); pico(c, 14, -14); pepitas(c); },
  // La torre del malacate: baja hondo.
  minaProfunda(c) { piso(c, 24, 10); cil(c, C.gris, 0, 14, 22, 5); disco(c, C.carbon, 0, 9, 14, 3); for (const l of [-1, 1]) barra(c, C.marron, [l * 17, 10], [l * 4, -32], 4.500); for (const y of [-4, -18]) barra(c, C.marron, [-(y + 44) * 0.3, y], [(y + 44) * 0.3, y], 3); barra(c, C.crema, [0, -30], [0, 0], 1.300); cap(c, C.carbon, 0, 6, 11, 9, 2); orbe(c, C.oro, 0, -32, 8.500); orbe(c, C.carbon, 0, -32, 3, 1.300); pepitas(c); },
  // La misma boca detrás de almenas, con su ballesta.
  minaFortin(c) { piso(c, 25, 10); cap(c, C.gris, 0, 14, 38, 28, 2); for (const l of [-1, 1]) { cap(c, C.gris, l * 18, 15, 13, 38, 2); for (const x of [-4, 4]) cap(c, C.gris, l * 18 + x, -22, 5, 6, 1); } boca(c, 14, 16, 20); c.save(); c.translate(0, -19); c.rotate(-0.5); arcoGiro(c, 0.72, C.crema); c.restore(); pepitas(c); },
};

// ---------- Minas: el color es el del recurso ----------
export const OFICIOS = {
  madera(c, d) {
    const e = forma(d.nivel); const T = C.marron; piso(c, 23, 10); const tronco = (x, y, r) => { orbe(c, T, x, y, r); c.beginPath(); c.arc(x, y, r * 0.6, 0, 7); c.fillStyle = '#f0c892'; c.fill(); c.beginPath(); c.arc(x, y, r * 0.25, 0, 7); c.fillStyle = T[1]; c.fill(); };
    if (e >= 1) for (const l of [-1, 1]) cap(c, T, l * 18, 17, 6, 34, 1); tronco(-8.5, 9, 8.5); tronco(8.5, 9, 8.5); tronco(0, -4, 8.5);
    if (e >= 1) pol(c, e === 3 ? C.oro : e === 2 ? C.verde : C.marron, [[-25, -13], [-14, -30], [14, -30], [25, -13]]);
  },
  piedra(c, d) {
    const e = forma(d.nivel); const T = C.gris; piso(c, 23, 10);
    if (e === 3) { cap(c, T, 0, 17, 32, 45, 7); pol(c, T, [[-19, -15], [19, -15], [16, -7], [-16, -7]]); for (const l of [-1, 1]) { cap(c, C.fuego, l * 7, -1, 7, 5, 1, { luz: 0, sombra: 2 }); luz(c, l * 7, -3, 10, '255,170,60', 0.6); } cap(c, T, 0, 4, 7, 9, 1); cap(c, C.carbon, 0, 11, 16, 3, 1, { luz: 0, sombra: 2 }); return; }
    if (e === 2) { cap(c, T, 0, 17, 40, 12, 2); cap(c, T, 0, 5, 28, 12, 2); cap(c, T, 0, -7, 16, 12, 2); } else { cap(c, T, 9, 7, 16, 18, 2); cap(c, T, -7, 16, 22, 15, 2); }
    if (e >= 1) { barra(c, C.marron, [19, 16], [19, -30], 4.5); barra(c, C.marron, [19, -30], [-8, -30], 4.5); barra(c, C.crema, [-8, -28], [-8, -20], 1.2); }
  },
  hierro(c, d) {
    const e = forma(d.nivel); const T = C.oxido; piso(c, 22, 10); if (e >= 1) cap(c, C.carbon, 10, -4, 10, [0, 22, 30, 32][e], 2); if (e >= 2) cap(c, C.carbon, -10, -4, 10, 24, 2);
    if (e === 3) { cil(c, C.oro, 0, 16, 21, 5); orbe(c, T, 0, -3, 19); } else pol(c, T, [[-18, 17], [-15, -9], [15, -9], [18, 17]]);
    c.beginPath(); c.roundRect(-8, e === 3 ? -3 : 0, 16, e === 3 ? 15 : 17, [8, 8, 0, 0]); c.fillStyle = '#ffb648'; c.fill(); borde(c, T[3], 2.6); c.beginPath(); c.ellipse(0, 12, 4.500, 4, 0, 0, 7); c.fillStyle = '#fff3c4'; c.fill(); luz(c, 0, 8, 22, '255,140,40', 0.5);
  },
  cristal(c, d) {
    const e = forma(d.nivel); const T = C.turquesa; piso(c, 22, 10); luz(c, 0, -8, 34, '70,220,200', 0.35);
    if (e === 3) { c.beginPath(); c.ellipse(0, -7, 24, 27, 0, 0, 7); c.fillStyle = C.gris[1]; c.fill(); borde(c, C.gris[3]); c.beginPath(); c.ellipse(0, -7, 18, 21, 0, 0, 7); c.fillStyle = T[3]; c.fill(); }
    if (e === 1 || e === 2) cil(c, e === 2 ? C.oro : C.carbon, 0, 16, 21, 5);
    cris(c, T, -9, 14, 11, 23, -4); cris(c, T, 9, 14, 11, 23, 4); cris(c, T, 0, 16, 15, [30, 36, 42, 38][e]);
    if (e === 2) for (const l of [-1, 1]) punta(c, C.oro, l * 18, 13, l * 3, -28, 4, -l * 0.2);
  },
};
