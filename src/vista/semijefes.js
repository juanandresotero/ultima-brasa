// Los nueve semi jefes vistos desde arriba. Gente de oficio que la oscuridad se quedó en el camino: cada uno se reconoce por la silueta
// y por lo que lleva en la mano. `kit`: los trazos que comparten con los guardianes (criaturas.js).
import { C, barra, borde, cap, luz, orbe, piso, pol, punta } from './plano.js';

/** Dibuja algo que se lleva en la mano: con el puño en (0, 0) y girado. */
const enMano = (c, x, y, giro, pintar) => { c.save(); c.translate(x, y); c.rotate(giro); pintar(); c.restore(); };
const raya = (c, puntos, color, grosor) => { c.beginPath(); puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); borde(c, color, grosor); };
const costura = { grosor: 1, luz: 0 };

export function semijefes({ fase, late, rebote, ojo, inclinar, guardian, piernas, jirones, brasaPecho }) {
  return {
    // Azul de uniforme: el sereno. Capote con esclavina, gorra de visera, un manojo de llaves y un farol que ya no prende.
    sereno: guardian(24, 0x4172dc, 0xffe7a0, [6, -34], (c, f, carga, p) => {
      piso(c, 20, 7.5, 15); piernas(c, C.carbon, f, carga, 5, 2, 6, 12, 6.5); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, carga ? -0.1 : 0.03 + p * 0.03, 12);
      barra(c, C.azul, [-10, -20], [-18, -6 - p * 2], 6); enMano(c, -19, -3 - p * 2, p * 0.12, () => { c.beginPath(); c.arc(0, 1, 3, Math.PI, 0); borde(c, C.bronce[3], 1.8); cap(c, C.bronce, 0, 4, 9, 3, 1, costura); cap(c, C.carbon, 0, 13, 7.5, 9, 1.5); cap(c, C.bronce, 0, 15.5, 10, 3, 1, costura); });
      pol(c, C.azul, [[-15 - p, 11], [-12, -10], [-10, -25], [11, -25], [13, -10], [15 + p, 10], [7, 8], [1, 12], [-7, 9]]); raya(c, [[1, -24], [2, 9]], C.azul[3], 1.6); for (const y of [-13, -6, 1]) ojo(c, 5, y, 1.5, C.oro[1]);
      pol(c, C.azul, [[-15, -13], [-9, -28], [11, -28], [16, -13], [8, -10], [0, -15], [-8, -10]]); raya(c, [[-14, -13], [-8, -11], [0, -16], [8, -11], [15, -13]], C.oro[1], 1.4);
      cap(c, C.carbon, 0, 0, 25, 4, 1, { luz: 0, sombra: 2, grosor: 1 }); c.beginPath(); c.arc(-9, 4, 3.4, 0, 7); borde(c, C.oro[3], 3); borde(c, C.oro[1], 1.5); for (const x of [-11, -8]) raya(c, [[x, 7], [x, 12]], C.oro[1], 1.6);
      jirones(c, 11, 13, f); brasaPecho(c, 2, -18, f, 10);
      orbe(c, C.piel, 3, -33, 8.5); pol(c, C.crema, [[4, -30], [14, -31], [12, -27], [7, -26], [3, -27]], costura); // bigote
      cap(c, C.azul, 2, -37, 19, 8, 3); pol(c, C.carbon, [[4, -39], [17, -37], [15, -34], [4, -35]], costura); ojo(c, 5, -41, 2, C.oro[1]);
      const [x, y, giro] = carga ? [15, -30, 1.05] : [16, -9 + p * 2, 0.1 + p * 0.04]; barra(c, C.azul, [10, -20], [x, y], 6);
      enMano(c, x, y, giro, () => { barra(c, C.marron, [0, 18], [0, -30], 2.8); pol(c, C.acero, [[-4, -29], [0, -44], [4, -29], [0, -26]]); punta(c, C.acero, 3, -29, 9, -4, 2.6, 0.5); if (carga) luz(c, 0, -36, 15, '190,215,255', 0.9); }); orbe(c, C.piel, x, y, 3.4, 1.3);
    }, { tam: 0.95 }),

    // Verde de monte: el trampero. Gorro de piel con la cola colgando, la mochila más grande que él y un cepo abierto en una cadena.
    trampero: guardian(26, 0x7c9b53, 0xd8ff8a, [6, -30], (c, f, carga, p) => {
      piso(c, 23, 8, 15); piernas(c, C.marron, f, carga, 7, 3, 6, 11, 8); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, 0.09 + p * 0.03, 12);
      pol(c, C.ocre, [[-27, 2], [-29, -22], [-20, -34], [-8, -32], [-6, 3]]); cap(c, C.musgo, -18, -31, 20, 7, 3); for (const x of [-23, -14]) raya(c, [[x, -38], [x, 1]], C.ocre[3], 1.8); // la mochila con la manta enrollada
      barra(c, C.musgo, [-10, -18], carga ? [2, -40] : [-17, -4 - p * 3], 7.5);
      pol(c, C.musgo, [[-14, 8], [-15, -14], [-9, -25], [10, -25], [15, -14], [14, 8], [4, 5], [-5, 9]]); pol(c, C.crema, [[-11, -26], [12, -26], [15, -17], [6, -15], [1, -19], [-6, -14], [-13, -17]], { sombra: 1 }); raya(c, [[-11, -15], [11, 3]], C.marron[3], 4.4); raya(c, [[-11, -15], [11, 3]], C.marron[1], 2.4);
      cap(c, C.marron, 0, 5, 29, 5, 2); punta(c, C.gris, -7, 4, -2, 12, 3); jirones(c, 12, 13, f); brasaPecho(c, 5, -13, f, 10);
      orbe(c, C.piel, 4, -29, 8.5); pol(c, C.marron, [[-2, -28], [13, -28], [12, -21], [6, -17], [0, -20]], { sombra: 1.4, luz: 0 });
      punta(c, C.ocre, -5, -33, -9, 21 + p * 2, 4.5, 0.25); for (const y of [-24, -18]) raya(c, [[-13, y + p], [-7, y + 1 + p]], C.brea[2], 2.4); cap(c, C.ocre, 3, -32, 21, 9, 4); pol(c, C.crema, [[-7, -32], [13, -32], [14, -36], [-7, -36]], { ...costura, sombra: 1 });
      const [x, y] = carga ? [15, -42] : [16, -7 + p * 2]; barra(c, C.musgo, [11, -18], [x, y], 7.5);
      const [cx, cy] = carga ? [22, -53] : [20, 7 + p * 2]; raya(c, [[x, y], [(x + cx) / 2 + 3, (y + cy) / 2], [cx, cy]], C.gris[3], 4); raya(c, [[x, y], [(x + cx) / 2 + 3, (y + cy) / 2], [cx, cy]], C.gris[1], 1.8);
      enMano(c, cx, cy, carga ? -0.4 : p * 0.1, () => { if (carga) luz(c, 0, 0, 17, '220,255,150', 0.8); for (const s of [-1, 1]) { for (const k of [-6, -2, 2, 6]) punta(c, C.crema, k, s * (6 - Math.abs(k) * 0.35), 0, -s * 5, 1.4); c.beginPath(); c.ellipse(0, 0, 10, 7, 0, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : Math.PI * 2); borde(c, C.oxido[3], 4); borde(c, C.oxido[1], 2); } orbe(c, C.gris, 0, 0, 2.2, 1); });
      orbe(c, C.marron, x, y, 3.8, 1.4);
    }, { tam: 1 }),

    // Hollín y naranja: el carbonero. Todo negro menos lo que arde: la bolsa que lleva al hombro sigue encendida.
    carbonero: guardian(27, 0xf68c27, 0xffc24a, [6, -30], (c, f, carga, p) => {
      const l = late(f); piso(c, 24, 8.5, 15); piernas(c, C.brea, f, carga, 7, 3, 6, 11, 8); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, 0.1 + p * 0.03, 12);
      luz(c, -17, -26, 26, '255,120,40', 0.4 + l * 0.3); pol(c, C.brea, [[-31, -8], [-32, -26], [-22, -40], [-10, -39], [-6, -24], [-10, -6]]); pol(c, C.brea, [[-22, -39], [-24, -46], [-15, -43], [-9, -46], [-11, -38]]); // la bolsa
      for (const g of [[[-27, -22], [-22, -17], [-24, -11]], [[-18, -33], [-14, -26], [-16, -18]], [[-14, -14], [-11, -20]]]) { raya(c, g, 'rgba(255,110,30,.5)', 4.4); raya(c, g, '#ffc46b', 1.8); } for (let i = 0; i < 3; i++) ojo(c, -21 + i * 5, -48 - ((f + i * 3) % 8) * 1.6, 1.4 - ((f + i * 3) % 8) * 0.12, '#ffab3d');
      barra(c, C.carbon, [-9, -20], [-13, -30 - p], 7);
      pol(c, C.carbon, [[-14, 8], [-15, -14], [-10, -25], [11, -25], [15, -14], [14, 8], [5, 6], [-5, 9]]); pol(c, C.brea, [[-8, -14], [10, -14], [12, 9], [-10, 9]]); for (const x of [-7, 9]) raya(c, [[x, -25], [x, -13]], C.brea[3], 3); for (const [x, y, r] of [[-3, -5, 2], [5, 0, 1.6], [1, 5, 1.3]]) ojo(c, x, y, r, 'rgba(255,130,50,.75)');
      jirones(c, 12, 12, f); brasaPecho(c, 2, -18, f, 12);
      orbe(c, C.piel, 4, -29, 8.5); pol(c, C.brea, [[-3, -27], [13, -27], [11, -20], [2, -19]], { sombra: 1.4, luz: 0 }); for (const [x, y] of [[8, -33], [1, -30]]) ojo(c, x, y, 1.8, 'rgba(30,20,16,.55)'); pol(c, C.carbon, [[-6, -31], [-6, -38], [3, -42], [13, -38], [17, -33], [6, -34]]);
      const [x, y, giro] = carga ? [15, -32, -0.35] : [17, -5 + p * 2, 0.5 + p * 0.05]; barra(c, C.carbon, [11, -19], [x, y], 7);
      enMano(c, x, y, giro, () => { barra(c, C.marron, [0, 12], [0, -20], 3.2); if (carga) luz(c, 0, -30, 26, '255,140,50', 1); pol(c, C.gris, [[-8, -18], [8, -18], [9, -31], [0, -36], [-9, -31]]); if (carga) { orbe(c, C.fuego, -3, -27, 4.5, 1.2); orbe(c, C.fuego, 4, -29, 4, 1.2); punta(c, C.fuego, 0, -30, 2, -13 - l * 4, 5, 0.2); } }); orbe(c, C.brea, x, y, 4, 1.4);
    }, { tam: 1.04 }),

    // Piedra: el picapedrero. Ancho como una puerta, pañuelo en la cabeza, delantal de cuero y una maza que raja muros.
    picapedrero: guardian(30, 0x9ca6ab, 0xffd98a, [5, -32], (c, f, carga, p) => {
      piso(c, 29, 10, 15); piernas(c, C.brea, f, carga, 10, 2, 5, 12, 10); c.translate(0, carga ? 2 : rebote(f)); inclinar(c, 0.04 + p * 0.04, 12);
      const maza = (x, y, giro) => enMano(c, x, y, giro, () => { barra(c, C.marron, [0, 16], [0, -28], 4.4); pol(c, C.gris, [[-17, -42], [15, -44], [17, -27], [-15, -25]]); for (const x0 of [-9, 9]) raya(c, [[x0, -43], [x0 + 1, -26]], C.carbon[2], 3); raya(c, [[-4, -42], [0, -36], [-3, -31], [2, -26]], C.gris[3], 1.4); if (carga) luz(c, 0, -35, 28, '255,230,170', 0.6); });
      if (carga) maza(4, -45, -0.35);
      barra(c, C.piel, [-19, -18], carga ? [0, -42] : [-26, -1 - p * 3], 11);
      pol(c, C.gris, [[-19, 8], [-24, -13], [-18, -26], [18, -26], [24, -13], [19, 8]]); for (const [x, y, r] of [[-15, -18, 1.8], [14, -20, 1.4], [18, -9, 1.7], [-18, -6, 1.3]]) ojo(c, x, y, r, 'rgba(240,238,228,.6)'); // polvo de piedra
      pol(c, C.marron, [[-11, -21], [12, -21], [16, 11], [-15, 11]]); raya(c, [[-9, -4], [11, -4]], C.marron[3], 1.4); for (const [x, T] of [[-6, C.acero], [0, C.oro], [6, C.acero]]) { barra(c, T, [x, -8], [x, 2], 2); } cap(c, C.marron, 0, 4, 20, 7, 1, { luz: 0, grosor: 1.2 });
      jirones(c, 17, 12, f); brasaPecho(c, 3, -15, f);
      orbe(c, C.piel, 4, -31, 9.5); pol(c, C.crema, [[-3, -30], [14, -29], [14, -21], [7, -14], [-1, -19]], { sombra: 1.2 }); pol(c, C.rojo, [[-7, -32], [-6, -40], [4, -43], [13, -39], [14, -34], [4, -36]]); punta(c, C.rojo, -6, -34, -8, 6 + p, 3, 0.3);
      const [x, y] = carga ? [9, -44] : [23, -2 + p * 2]; barra(c, C.piel, [18, -18], [x, y], 11); if (!carga) maza(x, y, 0.3 + p * 0.04); orbe(c, C.piel, x, y, 5, 1.6);
    }, { tam: 1.08 }),

    // Luto y agua: la plañidera. No camina, se arrastra; el velo le tapa la cara y de las manos le caen lágrimas que brillan.
    planidera: guardian(26, 0xabc7ff, 0x9fd8ff, [4, -40], (c, f, carga, p) => {
      const q = Math.cos(fase(f)); const l = late(f); const V = ['#8d99c4', '#3c4468', '#23283f', '#090b16'];
      piso(c, 25, 9, 15); luz(c, 2, -28, 38, '140,190,255', carga ? 0.7 : 0.22 + l * 0.12); c.translate(0, carga ? 0 : rebote(f) * 0.5);
      pol(c, V, [[-31 - p * 2, 15], [-17, -2], [-12, -24], [-9, -30], [10, -30], [13, -20], [16, 0], [22 + p, 15], [12, 12 + q], [2, 16], [-9, 12 - q], [-19, 16]]); for (const [a, b] of [[-6, -17], [1, -1], [7, 11]]) raya(c, [[a, -14], [b, 11]], 'rgba(9,11,22,.6)', 2); raya(c, [[-28 - p * 2, 13], [-9, 10 - q], [2, 14], [12, 10 + q], [20 + p, 13]], C.perla[2], 1.4);
      jirones(c, 18, 19, f); brasaPecho(c, 2, -21, f, 11);
      for (const s of [-1, 1]) { const [x, y] = carga ? [s * 25, -47] : [4 + s * 5, -25 + p]; barra(c, V, [s * 10, -25], carga ? [s * 19, -33] : [s * 13, -14], 6); barra(c, V, carga ? [s * 19, -33] : [s * 13, -14], [x, y], 5); orbe(c, C.perla, x, y, 3.4, 1.2); for (let i = 0; i < 3; i++) { const cae = ((f / 8) + i / 3) % 1; c.beginPath(); c.ellipse(x + s * i * 1.6, y + 4 + cae * (carga ? 34 : 26), 1.4, 2.6, 0, 0, 7); c.fillStyle = `rgba(170,220,255,${0.95 - cae * 0.8})`; c.fill(); } }
      orbe(c, C.perla, 4, -39, 8.5); pol(c, V, [[-14, -22], [-14, -42], [-5, -53], [8, -53], [15, -44], [15, -32], [10, -45], [0, -47], [-4, -38], [-4, -22]]);
      for (const x of [2, 8]) raya(c, [[x, -38], [x - 0.4, -30]], 'rgba(120,190,255,.9)', 1.7); c.beginPath(); c.ellipse(5, -32.500, 2, carga ? 3.4 : 1.4, 0, 0, 7); c.fillStyle = '#10142a'; c.fill();
      pol(c, ['rgba(200,210,245,.3)', 'rgba(130,145,200,.28)', 'rgba(60,70,120,.3)', 'rgba(20,24,48,.55)'], [[-3, -47], [11, -46], [18 + p, -26], [9, -28], [0, -25], [-5, -28]], { grosor: 1 }); // el velo
      for (const [x, y] of [[-6, -53], [0, -57], [6, -54]]) { orbe(c, C.vino, x, y, 3.2, 1.1); ojo(c, x, y, 1, C.vino[0]); }
    }, { tam: 1.1 }),

    // Rojo de circo: el domador. Casaca con charreteras, bicornio con pluma, bigotes en punta y un látigo que no para quieto.
    domador: guardian(27, 0xdb4230, 0xfff0a0, [6, -36], (c, f, carga, p) => {
      piso(c, 23, 8, 15); piernas(c, C.carbon, f, carga, 6, 1, 7, 13, 7.5); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, carga ? -0.12 : p * 0.03, 12);
      for (const s of [-1, 1]) punta(c, C.rojo, s * 6, 0, s * 12 - 4, 14 - p * s * 2, 7, s * 0.2); // los faldones
      barra(c, C.rojo, [-12, -21], [-19, -9 - p * 2], 7.5); orbe(c, C.crema, -19, -7 - p * 2, 3.8, 1.3); c.beginPath(); c.ellipse(-20, 3 - p * 2, 8, 9, 0, 0, 7); borde(c, C.oro[3], 4.2); borde(c, C.oro[1], 2.2); // el aro
      pol(c, C.rojo, [[-14, 5], [-15, -14], [-11, -27], [12, -27], [16, -14], [14, 5]]); pol(c, C.crema, [[-4, -27], [6, -27], [8, 3], [-5, 3]], { sombra: 1 }); for (const y of [-20, -13, -6]) { raya(c, [[-10, y], [12, y]], C.oro[3], 3.4); raya(c, [[-10, y], [12, y]], C.oro[1], 1.8); ojo(c, -10, y, 1.8, C.oro[0]); ojo(c, 12, y, 1.8, C.oro[0]); }
      cap(c, C.carbon, 0, 5, 29, 5, 1); cap(c, C.oro, 2, 5.500, 7, 6, 1, { grosor: 1.2 }); for (const s of [-1, 1]) { cap(c, C.oro, s * 14, -21, 10, 5, 2); for (const k of [-3, 0, 3]) raya(c, [[s * 14 + k, -21], [s * 14 + k, -17]], C.oro[1], 1.7); }
      jirones(c, 12, 11, f); brasaPecho(c, 2, -17, f, 11);
      orbe(c, C.piel, 4, -34, 8.5); for (const s of [-1, 1]) punta(c, C.carbon, 7 + s, -30.500, s * 8, -4, 2, s * 0.5); pol(c, C.carbon, [[-13, -36], [-7, -45], [3, -50], [13, -46], [20, -36], [4, -40]]); raya(c, [[-11, -37], [4, -41], [18, -37]], C.oro[1], 1.8); punta(c, C.crema, 1, -46, -10, -12 - p, 3.4, -0.5);
      const [x, y] = carga ? [18, -44] : [19, -12 + p * 2]; barra(c, C.rojo, [13, -21], [x, y], 7.5);
      const onda = (k) => Math.sin(fase(f) + k); const latigo = carga ? [[x, y], [x + 2, y - 12], [x - 14, y - 20 + onda(0) * 2], [x - 32, y - 10 + onda(1) * 3], [x - 38, y + 6 + onda(2) * 3]] : [[x, y], [x + 7, y + 2], [x + 11, y + 14], [x + 3 + onda(0), y + 20], [x - 5, y + 23], [x - 13 + onda(1) * 2, y + 21]];
      if (carga) luz(c, x - 14, y - 16, 26, '255,190,90', 0.6); for (const [w, t] of [[4.6, C.brea[3]], [2.6, C.marron[1]]]) { c.beginPath(); c.moveTo(...latigo[0]); for (let i = 1; i < latigo.length - 1; i++) c.quadraticCurveTo(...latigo[i], (latigo[i][0] + latigo[i + 1][0]) / 2, (latigo[i][1] + latigo[i + 1][1]) / 2); c.lineTo(...latigo.at(-1)); borde(c, t, w); } barra(c, C.oro, [x - 1, y + 4], [x + 1, y - 5], 3.2); orbe(c, C.crema, x, y, 3.8, 1.3);
    }, { tam: 1.12 }),

    // Vino y cuero: el verdugo. Capucha en punta con dos agujeros, el pecho al aire y un hacha que hay que levantar con las dos manos.
    verdugo: guardian(30, 0xb3214a, 0xff5a3a, [6, -34], (c, f, carga, p) => {
      piso(c, 27, 9.5, 15); piernas(c, C.carbon, f, carga, 9, 2, 5, 12, 9.5); c.translate(0, carga ? 1 : rebote(f)); inclinar(c, carga ? -0.08 : 0.05 + p * 0.03, 12);
      const hacha = (x, y, giro) => enMano(c, x, y, giro, () => { if (carga) luz(c, 0, -34, 30, '255,70,70', 0.65); barra(c, C.brea, [0, 20], [0, -40], 4); for (const s of [-1, 1]) { pol(c, C.acero, [[s * 2, -42], [s * 13, -51], [s * 21, -35], [s * 13, -19], [s * 2, -28]], { sombra: s > 0 ? 0.6 : 0.4 }); raya(c, [[s * 13, -49], [s * 19, -35], [s * 13, -21]], '#f2f7fb', 1.6); } raya(c, [[14, -44], [11, -38], [15, -33]], C.vino[1], 2); orbe(c, C.vino, 0, -35, 4, 1.3); punta(c, C.acero, 0, -41, 0, -13, 3); });
      if (carga) hacha(3, -46, -0.5);
      barra(c, C.piel, [-18, -20], carga ? [-2, -43] : [-25, -4 - p * 3], 10); if (!carga) cap(c, C.brea, -23, -4 - p * 3, 10, 6, 2);
      pol(c, C.piel, [[-17, 4], [-22, -15], [-15, -27], [16, -27], [22, -15], [17, 4]]); raya(c, [[-12, -13], [-3, -11], [2, -15], [8, -11], [15, -13]], C.piel[2], 1.8); raya(c, [[2, -10], [2, 0]], C.piel[2], 1.4); raya(c, [[9, -23], [14, -8]], '#a8452f', 1.8); // una cicatriz
      raya(c, [[-15, -25], [15, 2]], C.brea[3], 6.4); raya(c, [[-15, -25], [15, 2]], C.brea[1], 4); raya(c, [[15, -25], [-15, 2]], C.brea[3], 6.4); raya(c, [[15, -25], [-15, 2]], C.brea[1], 4); pol(c, C.vino, [[-17, 0], [17, 0], [20, 13], [8, 10], [0, 15], [-9, 10], [-20, 13]]); cap(c, C.brea, 0, 3, 36, 6, 2); cap(c, C.oro, 0, 3.500, 8, 7, 1, { grosor: 1.2 });
      jirones(c, 16, 12, f); brasaPecho(c, 1, -11, f);
      pol(c, C.vino, [[-13, -18], [-9, -36], [-4 - p, -56], [9, -44], [15, -32], [17, -18], [8, -21], [2, -17], [-5, -21]]); for (const x of [3, 10]) { c.beginPath(); c.ellipse(x, -33, 2.6, 2.2, 0, 0, 7); c.fillStyle = '#14040a'; c.fill(); } raya(c, [[2, -26], [11, -26]], C.vino[3], 1.4); for (const x of [4, 6.500, 9]) raya(c, [[x, -28], [x, -24]], C.vino[3], 1.1);
      const [x, y] = carga ? [8, -45] : [23, -4 + p * 2]; barra(c, C.piel, [18, -20], [x, y], 10); if (!carga) hacha(x, y, 0.28 + p * 0.04); orbe(c, C.brea, x, y, 5, 1.6);
    }, { tam: 1.16 }),

    // Verde de cementerio: el sepulturero. Altísimo y doblado, ala ancha, el sobretodo hecho hilachas y un cajón atado a la espalda.
    sepulturero: guardian(30, 0x41d2bf, 0x9dffd8, [8, -44], (c, f, carga, p) => {
      const q = Math.cos(fase(f)); const G = ['#8fb3a4', '#466458', '#283d36', '#0b1512']; piso(c, 25, 9, 15); piernas(c, C.brea, f, carga, 6, -2, 6, 17, 7); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, 0.08 + p * 0.025, 12);
      enMano(c, -15, -22, -0.24, () => { pol(c, C.marron, [[-8, -31], [8, -31], [13, -17], [8, 27], [-8, 27], [-13, -17]]); raya(c, [[-8, -30], [-3, -17], [-5, 26]], C.marron[3], 1.2); barra(c, C.oro, [0, -23], [0, -8], 2); barra(c, C.oro, [-5, -18], [5, -18], 2); }); // el cajón
      barra(c, G, [-10, -32], [-18, -13 - p * 3], 7); orbe(c, C.piel, -18, -11 - p * 3, 3.6, 1.3);
      pol(c, G, [[-18 - p * 2, 12], [-13, -16], [-11, -36], [12, -36], [14, -16], [18 + p, 11], [12, 6 + q], [7, 13], [1, 6], [-5, 13 - q], [-11, 7]]); raya(c, [[3, -34], [5, 5]], G[3], 1.6); for (const y of [-24, -15, -6]) ojo(c, 8, y, 1.6, C.gris[1]); raya(c, [[-11, -30], [13, -10]], C.ocre[3], 4); raya(c, [[-11, -30], [13, -10]], C.ocre[1], 2.2); pol(c, G, [[-11, -37], [2, -30], [13, -38], [17, -27], [5, -24], [-14, -26]]);
      jirones(c, 13, 24, f); brasaPecho(c, 0, -20, f, 12); luz(c, 0, 8, 24, '80,230,190', 0.2 + late(f) * 0.15);
      orbe(c, C.crema, 6, -43, 8.5); pol(c, C.gris, [[1, -40], [15, -40], [13, -32], [9, -26], [4, -33]], { sombra: 1.3 }); for (const x of [5, 11]) ojo(c, x, -44, 2.6, '#0b1512');
      c.beginPath(); c.ellipse(5, -49, 20, 5, 0.06, 0, 7); c.fillStyle = C.brea[1]; c.fill(); borde(c, C.brea[3], 2); pol(c, C.brea, [[-5, -50], [-3, -62], [8, -64], [15, -60], [15, -49]]); raya(c, [[-4, -52], [15, -51]], C.turquesa[2], 3.2);
      const [x, y, giro] = carga ? [16, -46, -0.55] : [20, -15 + p * 2, 0.12 + p * 0.04]; barra(c, G, [12, -32], [x, y], 7);
      enMano(c, x, y, giro, () => { if (carga) luz(c, 0, -34, 27, '120,255,210', 0.8); barra(c, C.marron, [0, 27], [0, -22], 3.4); cap(c, C.gris, 0, -20, 14, 4, 1); pol(c, C.gris, [[-8, -23], [8, -23], [9, -38], [0, -47], [-9, -38]]); pol(c, C.brea, [[-6, -34], [6, -36], [3, -43], [-4, -42]], costura); }); orbe(c, C.piel, x, y, 3.8, 1.4);
    }, { tam: 1.18 }),

    // Oro apagado: el Guardia del Sol. Armadura de gala, un sol a medio borrar en el escudo y otro, partido, en el yelmo.
    guardiaSol: guardian(33, 0xf2bf4a, 0xfff6c8, [6, -40], (c, f, carga, p) => {
      const l = late(f); piso(c, 29, 10, 15); luz(c, 2, -24, 44, '255,190,80', carga ? 0.6 : 0.2 + l * 0.12); piernas(c, C.bronce, f, carga, 8, 1, 6, 13, 9); c.translate(0, carga ? 0 : rebote(f)); inclinar(c, 0.02 + p * 0.02, 12);
      pol(c, C.vino, [[-12, -32], [-26 - p * 3, 13], [-15, 10], [-8, 15], [2, 9], [10, -30]]); // la capa
      pol(c, C.oro, [[-14, 6], [-18, -14], [-13, -31], [14, -31], [19, -14], [15, 6], [1, 11]]); raya(c, [[1, -31], [1, 8]], C.oro[2], 1.8); for (const y of [-6, 0]) raya(c, [[-15, y], [1, y + 4], [16, y]], C.oro[2], 1.8); for (const x of [-11, -4, 4, 11]) cap(c, C.bronce, x, 13, 7, 10, 1.5, { grosor: 1.3 });
      for (const s of [-1, 1]) { orbe(c, C.oro, s * 18, -26, 8.5); punta(c, C.oro, s * 19, -32, s * 8, -9, 3.6, s * 0.2); } jirones(c, 15, 17, f); brasaPecho(c, 1, -19, f, 15);
      cap(c, C.oro, 4, -32, 20, 20, 7); cap(c, C.carbon, 8, -39, 14, 4.500, 1, costura); raya(c, [[8, -38], [8, -32]], C.oro[3], 1.8); for (const x of [5, 11]) raya(c, [[x, -36], [x, -33]], C.oro[3], 1.4);
      c.save(); c.translate(3, -53); for (let i = 0; i < 7; i++) { const a = Math.PI * (1 + i / 6); if (i === 4) continue; punta(c, C.oro, Math.cos(a) * 7, Math.sin(a) * 6, Math.cos(a) * (i % 2 ? 9 : 13), Math.sin(a) * (i % 2 ? 9 : 13), 2.6); } c.beginPath(); c.arc(0, 1, 8.500, Math.PI, 0); c.closePath(); c.fillStyle = C.oro[1]; c.fill(); borde(c, C.oro[3], 2); raya(c, [[3, -7], [1, -3], [5, 0]], C.oro[3], 1.6); c.restore(); // el sol, con un rayo de menos
      barra(c, C.bronce, [-17, -23], [-22, -10 - p * 2], 8); enMano(c, -21, -6 - p * 2, 0, () => { pol(c, C.oro, [[-12, -16], [0, -20], [12, -16], [11, 5], [0, 17], [-11, 5]]); pol(c, C.vino, [[-8, -12], [0, -15], [8, -12], [7, 3], [0, 11], [-7, 3]], costura); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; raya(c, [[Math.cos(a) * 4, -3 + Math.sin(a) * 4], [Math.cos(a) * 7, -3 + Math.sin(a) * 7]], C.oro[1], 1.6); } orbe(c, C.oro, 0, -3, 3.4, 1); });
      const [x, y, giro] = carga ? [17, -38, 0.95] : [23, -11 + p * 2, 0.06 + p * 0.03]; barra(c, C.bronce, [18, -23], [x, y], 8);
      enMano(c, x, y, giro, () => { if (carga) luz(c, 2, -40, 30, '255,225,130', 1); barra(c, C.vino, [0, 24], [0, -34], 3.4); pol(c, C.acero, [[1, -30], [13, -28], [18, -39], [11, -49], [1, -44]]); raya(c, [[13, -29], [17, -39], [11, -47]], '#ffffff', 1.5); punta(c, C.acero, -1, -38, -12, 3, 3.6, -0.3); punta(c, C.oro, 0, -45, 0, -19, 3.6); cap(c, C.oro, 0, -28, 8, 5, 1, { grosor: 1.2 }); }); orbe(c, C.oro, x, y, 4.6, 1.5);
    }, { tam: 1.24 }),
  };
}

/** El color del golpe de cada uno, en el mapa y en primera persona. */
export const COLOR_GOLPE = { chuzo: 0xbcd6ff, cepo: 0xd8ff8a, brasero: 0xff8a2a, maza: 0xe6dcc2, lamento: 0x8fd0ff, latigo: 0xffc46b, tajo: 0xff5a5a, palada: 0x6ff0c8, alabarda: 0xffe27a };
/** Los golpes de quienes barren alrededor: además de la onda, un arco que gira. */
export const GOLPE_QUE_BARRE = new Set(['chuzo', 'latigo', 'tajo', 'palada', 'alabarda']);
