// Los otros veinte poderes vistos con sus ojos: los cinco de siempre, y las ayudas que comparten, están en poderes3d.js.
// Los que duran dejan algo girando alrededor de quien juega hasta que se terminan. `o` es la vista (ojos.js).
import { PODERES } from '../datos.js';
import { fijo } from './base.js';
import { astilla, cupula, fogonazo, luego, puas, quemar, recta } from './poderes3d.js';

const { sin, cos, PI, min, max } = Math;
const TAU = PI * 2;
const [ORO, ACERO, VIOLETA, VERDE, SOLAR] = [0xffd27a, 0x9fd2f4, 0xa77bf0, 0x7dffa0, 0xfff2b0];

const brilla = (m, tinte, alfa = 0.8) => m.setTint(tinte).setLighting(false).setBlendMode('ADD').setAlpha(alfa);
const mota = (o, tinte, tam, alfa = 0.8) => brilla(o.mundo.addBillboard(0, -50, 0, 'luz').setOrigin(0.5, 0.5).setUpright(false).setSize(tam, tam), tinte, alfa);
const roca = (o, tam) => o.mundo.addSphere(0, -50, 0, tam, null, null, 5).setTint(0x9aa6b0).setScale(1, 0.75, 1.25);
const varias = (n, hacer) => Array.from({ length: n }, (_, i) => hacer(i));
/** Aparece y se va suave. */
const entra = (t, dura) => min(1, t * dura * 2, (1 - t) * dura);
/** Cosas que acompañan a quien juega mientras dura el poder. `poner(m, i, segundos, fuerza)`. */
function acompana(o, id, cosas, poner) {
  const { dura } = PODERES[id];
  o.efecto(dura, cosas, (t) => cosas.forEach((m, i) => poner(m, i, t * dura, entra(t, dura))));
}
const ronda = (o, m, a, r, alto) => m.setPosition(o.aca.x + cos(a) * r, o.aca.alto + alto, o.aca.y + sin(a) * r);

/** Un haz redondo que sale del héroe y se afina. `nace`: a cuántas casillas empieza. Devuelve su recta. */
function haz(o, e, { giro = 0, capas, dura, corre = 0.2, nace = 0.7 }) {
  const r = recta(o, e, giro);
  const partes = capas.map(([g, tinte, alfa]) => {
    const m = o.mundo.addContainer(...r.en(1));
    const tubo = brilla(o.mundo.addCylinder(0, 0, 0, 0.5, 1, null, null, 14).setRotation(PI / 2, 0, 0), tinte, alfa);
    m.add(tubo);
    return { g, alfa, m, tubo };
  });
  o.efecto(dura, partes.map((p) => p.m), (t) => {
    const va = max(0.1, (r.largo - nace) * min(1, t / corre));
    for (const { m, tubo, g, alfa } of partes) { m.setPosition(...r.en(nace + va / 2)).lookAt(...r.fin).setScale(g * (1 - t * 0.85), g * (1 - t * 0.85), va); tubo.setAlpha(alfa * (1 - t) ** 0.7); }
  });
  return r;
}

/** Una cruz de luz que sube y se apaga. */
function cruz(o, x, y, z, tam, tinte, dura) {
  const caja = o.mundo.addContainer(x, y, z);
  caja.add([brilla(o.mundo.addBox(0, 0, 0, tam * 0.34, tam, tam * 0.34), tinte), brilla(o.mundo.addBox(0, 0, 0, tam, tam * 0.34, tam * 0.34), tinte)]);
  o.efecto(dura, [caja], (t) => caja.setPosition(x, y + t * 1.3, z).setRotation(0, t * 4 + x, 0).setScale(sin(min(1, t * 1.05) * PI) + 0.01, sin(min(1, t * 1.05) * PI) + 0.01, sin(min(1, t * 1.05) * PI) + 0.01));
}

export const PODER_3D_RAMAS = {
  /** Una corona de llamas que camina hacia afuera. */
  llamarada(o, e) {
    const [y, r] = [o.terreno.piso(e.x, e.y), e.radio];
    const fuegos = varias(30, (i) => astilla(o, [0xff5a1a, 0xff9a30, 0xffd070][i % 3]));
    let paso = 0;
    o.efecto(1.3, fuegos, (t) => {
      const va = r * (1 - (1 - min(1, t * 1.5)) ** 2);
      fuegos.forEach((m, i) => { const a = (i / 30) * TAU + i * 0.05; const d = va * (i % 2 ? 1 : 0.62) + 0.7; const [px, pz] = [e.x + cos(a) * d, e.y + sin(a) * d]; m.setPosition(px, o.terreno.piso(px, pz) - 0.1, pz).setRotation(0, i, sin(t * 40 + i) * 0.16).setScale(1.7, max(0.01, (1.1 + fijo(i, 2) * 1.1) * sin(min(1, t * 1.1 + 0.08) * PI) * (1 + sin(t * 60 + i * 2) * 0.2)), 1.7); });
      if (t * 6 > paso) { const a = paso++ * 2.4; o.polvos.fuego.explode(14, e.x + cos(a) * va, y + 0.4, e.y + sin(a) * va); }
    });
    quemar(o, e.x, e.y, r * 2.2, 9, 0xff5a1a);
    fogonazo(o, e.x, y + 1, e.y, 0xff6a20, 2.4, 12, 1.2);
    o.sacude = max(o.sacude, 0.8);
  },
  /** Tres empujones de tierra y ascuas, uno detrás de otro. */
  onda(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    for (let k = 0; k < 3; k++) luego(o, k * 0.13, () => {
      o.onda(e.x, e.y, e.radio * 1.15, k % 2 ? 0xffe9b8 : 0xff8a2a, 0.7);
      const gajos = varias(10, () => brilla(o.mundo.addBox(0, -50, 0, 1, 1, 1), k % 2 ? 0xffb850 : 0xff6a20, 0.6));
      o.efecto(0.6, gajos, (t) => gajos.forEach((m, i) => { const a = (i / 10) * TAU + k * 0.3; const d = 0.8 + e.radio * (1 - (1 - t) ** 2); m.setPosition(e.x + cos(a) * d, y + 0.35, e.y + sin(a) * d).setRotation(0, -a, 0).setScale(0.12, 0.7 * (1 - t) + 0.02, d * 0.42).setAlpha(0.6 * (1 - t)); }));
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + k; o.polvos.tierra.explode(3, e.x + cos(a) * (1.4 + k), y + 0.2, e.y + sin(a) * (1.4 + k)); }
    });
    fogonazo(o, e.x, y + 1, e.y, 0xff8a2a, 1.6, 10, 0.5);
    o.sacude = max(o.sacude, 1.3);
  },
  /** Brasas que caen del cielo sobre el enemigo. */
  lluvia(o, e) {
    for (let i = 0; i < 12; i++) luego(o, i * 0.08, () => {
      const [a, d] = [i * 2.4, e.radio * 0.9 * Math.sqrt(fijo(i, 21))];
      const [px, pz] = [e.x + cos(a) * d, e.y + sin(a) * d];
      const piso = o.terreno.piso(px, pz);
      const bola = o.mundo.addSphere(px, 9, pz, 0.24, null, null, 8).setTint(0xffe0a0).setLighting(false);
      const cola = brilla(o.mundo.addBox(px, 9, pz, 1, 1, 1), 0xff7a20, 0.6);
      const en = (k) => [px + 3 * (1 - k), piso + 0.2 + 10 * (1 - k), pz - 2 * (1 - k)];
      o.efecto(0.3, [bola, cola], (t) => { bola.setPosition(...en(t)); cola.setPosition(...en(max(0, t - 0.12))).setScale(0.16, 0.16, 2.4).lookAt(...en(1)); });
      luego(o, 0.28, () => { o.polvos.fuego.explode(16, px, piso + 0.3, pz); o.onda(px, pz, 1.1, 0xffa040, 0.4); if (i % 3 === 0) quemar(o, px, pz, 1.9, 7, 0xff6a20); fogonazo(o, px, piso + 1, pz, 0xff8a2a, 2, 8, 0.25); o.sacude = max(o.sacude, 0.35); });
    });
  },

  /** Un trazo finísimo que ya llegó. */
  dardo(o, e) {
    const { fin } = haz(o, e, { capas: [[0.035, 0xffffff, 1], [0.1, ORO, 0.5]], dura: 0.28, corre: 0.1 });
    o.polvos.claro.explode(10, ...fin);
    fogonazo(o, ...fin, ORO, 1.2, 5, 0.25);
    o.sacude = max(o.sacude, 0.15);
  },
  /** Tres hojas abiertas y el arco que barren. */
  abanico(o, e) {
    for (const giro of [-e.abanico, 0, e.abanico]) { const { fin } = haz(o, e, { giro, capas: [[0.06, 0xffffff, 1], [0.24, 0xffc04a, 0.45]], dura: 0.6 }); o.polvos.claro.explode(16, ...fin); }
    const y = o.terreno.piso(e.x, e.y) + 0.75;
    const hojas = varias(13, () => astilla(o, 0xffe08a));
    o.efecto(0.55, hojas, (t) => hojas.forEach((m, i) => { const a = e.angulo + e.abanico * (i / 6 - 1) * 1.1; const d = 0.8 + e.largo * (1 - (1 - t) ** 2); m.setPosition(e.x + cos(a) * d, y, e.y + sin(a) * d).setRotation(0, -a, -PI / 2).setScale(0.8, 0.9 * (1 - t) + 0.01, 0.8); }));
    fogonazo(o, e.x, y + 0.5, e.y, ORO, 1.8, 10, 0.5);
    o.sacude = max(o.sacude, 0.6);
  },
  /** Una estaca de luz por cada uno que quedó clavado. */
  clavo(o, e) {
    const { fin } = haz(o, e, { capas: [[0.08, 0xffffff, 1], [0.26, ORO, 0.4]], dura: 0.35 });
    const donde = e.blancos?.length ? e.blancos.slice(0, 8) : [{ x: fin[0], y: fin[2] }];
    donde.forEach(({ x, y: z }, i) => luego(o, 0.08 + i * 0.04, () => {
      const piso = o.terreno.piso(x, z);
      const estaca = o.mundo.addCone(x, 0, z, 0.2, 2.2, null, null, 6).setRotation(PI, 0, 0).setTint(0xffe08a).setLighting(false);
      const cabeza = o.mundo.addBox(x, 0, z, 0.62, 0.16, 0.62).setTint(ORO).setLighting(false);
      const cadena = varias(6, () => brilla(o.mundo.addBox(0, -50, 0, 0.14, 0.1, 0.2), ORO, 0.9));
      o.efecto(1.6, [estaca, cabeza, ...cadena], (t) => {
        const alto = piso + 1 + 5 * max(0, 1 - t * 11) - max(0, t - 0.85) * 9;
        estaca.setPosition(x, alto, z); cabeza.setPosition(x, alto + 1.1, z);
        cadena.forEach((m, k) => { const a = (k / 6) * TAU + t * 5; m.setPosition(x + cos(a) * 0.6, piso + 0.35, z + sin(a) * 0.6).setRotation(0, -a, 0).setAlpha(min(1, t * 8, (1 - t) * 5)); });
      });
      luego(o, 0.14, () => { o.onda(x, z, 1.2, ORO, 0.4); o.polvos.tierra.explode(5, x, piso + 0.2, z); o.sacude = max(o.sacude, 0.6); });
    }));
  },
  /** Junta luz y la suelta toda: una columna acostada, con aros que la recorren y relámpagos al costado. */
  juicio(o, e) {
    const y = o.terreno.piso(e.x, e.y) + 0.75;
    const junta = varias(14, () => mota(o, ORO, 0.4));
    const adelante = [e.x + cos(e.angulo) * 1.3, y, e.y + sin(e.angulo) * 1.3];
    o.efecto(0.2, junta, (t) => junta.forEach((m, i) => { const a = i * 2.4; const d = 2 * (1 - t); m.setPosition(adelante[0] + cos(a) * d, adelante[1] + sin(i * 1.7) * d * 0.7, adelante[2] + sin(a) * d); }));
    luego(o, 0.18, () => {
      const r = haz(o, e, { capas: [[0.22, 0xffffff, 1], [0.55, 0xffd060, 0.45], [1.1, 0xc07a20, 0.3]], dura: 1.1, corre: 0.08, nace: 1.8 });
      const aros = varias(6, () => brilla(o.mundo.addSphere(0, -50, 0, 0.5, null, null, 12), 0xfff4d0, 0.5));
      o.efecto(0.9, aros, (t) => aros.forEach((m, i) => { const k = (t * 3 + i / 6) % 1; m.setPosition(...r.en(1 + (r.largo - 1) * k)).setScale(1.9 * (1 - t), 1.9 * (1 - t), 0.25).lookAt(...r.fin).setAlpha(0.3 * (1 - t)); }));
      const lado = [-sin(e.angulo), cos(e.angulo)];
      for (let k = 0; k < 4; k++) luego(o, k * 0.12, () => { for (const s of [-1, 1]) { let antes = r.en(1); for (let i = 1; i <= 5; i++) { const p = r.en(1 + ((r.largo - 1) * i) / 5); const abre = s * (0.5 + fijo(i, k, s + 2) * 0.9); const q = [p[0] + lado[0] * abre, p[1] + fijo(i, k) * 0.8 - 0.3, p[2] + lado[1] * abre]; o.linea(antes, q, 0.06, 0xfff8dc, 0.18); antes = q; } } });
      if (o.vuelo <= 1) for (let k = 2; k < r.largo; k += 2) { const p = r.en(k); quemar(o, p[0], p[2], 2.6, 9, ORO); }
      cupula(o, ...r.fin, 0.4, 3, ORO, 0.8, 0.4);
      o.polvos.claro.explode(90, ...r.fin);
      fogonazo(o, ...r.en(r.largo / 2), 0xffd080, 2, 16, 1);
      o.sacude = max(o.sacude, 2);
    });
  },

  /** Lajas que suben del piso, se le cierran y le quedan girando. */
  piel(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    o.polvos.tierra.explode(20, e.x, y + 0.2, e.y);
    luego(o, 0.45, () => { o.onda(e.x, e.y, 1.8, 0xe3f3ff, 0.5); o.sacude = max(o.sacude, 0.8); });
    acompana(o, 'piel', varias(10, (i) => roca(o, 0.13 + fijo(i, 3) * 0.1)), (m, i, s, f) => ronda(o, m, (i / 10) * TAU + s * 0.8, 1.15 + 2.2 * max(0, 1 - s * 2) ** 2, -0.45 + sin(s * 2 + i * 2) * 0.12 - 1.4 * (1 - f)).setRotation(s + i, s * 0.7, i));
  },
  /** Púas de acero que revientan el piso, y otras que le quedan apuntando hacia afuera. */
  espinas(o, e) {
    puas(o, e.x, e.y, 18, 1.8, 2.1, ACERO, 0.9); puas(o, e.x, e.y, 10, 2.8, 1.2, 0x9fd0a8, 0.8, 0.4);
    o.sacude = max(o.sacude, 0.6);
    acompana(o, 'espinas', varias(12, (i) => astilla(o, i % 3 ? ACERO : 0xe3f3ff)), (m, i, s, f) => { const a = (i / 12) * TAU + s * 0.9; ronda(o, m, a, 0.95, -0.62).setRotation(0, -a, -PI / 2 + 0.25).setScale(0.6, max(0.01, (0.5 + 0.12 * sin(s * 6 + i)) * f), 0.6); });
  },
  /** Una muralla de piedra en ronda que sale del piso, aguanta y se hunde. */
  muralla(o, e) {
    const n = 20;
    const bloques = varias(n, (i) => o.mundo.addBox(0, -50, 0, 0.5, i % 2 ? 1.5 : 1.15, (e.radio * TAU) / n * 0.96).setTint(i % 2 ? 0xa9bccb : 0x8296a6));
    o.efecto(1.9, bloques, (t) => bloques.forEach((m, i) => { const a = (i / n) * TAU; const [px, pz] = [e.x + cos(a) * e.radio, e.y + sin(a) * e.radio]; const k = min(1, max(0, t * 8 - fijo(i, 1) * 0.5)) * (1 - max(0, (t - 0.7) / 0.3) ** 2); m.setPosition(px, o.terreno.piso(px, pz) - 0.85 + 1.4 * k, pz).setRotation(0, -a, 0); }));
    for (let i = 0; i < 8; i++) { const a = i * 0.785; const [px, pz] = [e.x + cos(a) * e.radio, e.y + sin(a) * e.radio]; o.polvos.tierra.explode(6, px, o.terreno.piso(px, pz) + 0.2, pz); }
    o.onda(e.x, e.y, e.radio, 0xe3f3ff, 0.45); o.onda(e.x, e.y, e.radio * 1.3, 0x7fb2d9, 0.7);
    o.sacude = max(o.sacude, 1.7);
  },
  /** Queda adentro de un diamante. */
  firme(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    const gema = brilla(o.mundo.addSphere(e.x, y + 1, e.y, 1, null, null, 4), 0xbfe6ff, 0.2).setDoubleSided();
    const { dura } = PODERES.firme;
    o.efecto(dura, [gema], (t) => { const s = t * dura; const f = entra(t, dura); const k = 1.9 + 2 * max(0, 1 - s * 3); gema.setPosition(o.aca.x, o.aca.alto - 0.1, o.aca.y).setScale(k, k * 1.25, k).setRotation(0, s * 0.5, 0).setAlpha((0.1 + 0.1 * max(0, sin(s * 3)) + 0.4 * max(0, 1 - s * 2)) * f); });
    acompana(o, 'firme', varias(8, () => astilla(o, 0xe8f8ff)), (m, i, s, f) => ronda(o, m, (i / 8) * TAU - s * 1.1, 1.5, -0.7 + sin(s * 2 + i) * 0.1).setScale(1.1, max(0.01, 0.55 * f), 1.1).setRotation(0, s * 2 + i, 0));
    luego(o, 0.3, () => { o.onda(e.x, e.y, 3, 0xffffff, 0.5); o.polvos.hielo.explode(40, e.x, y + 1, e.y); fogonazo(o, e.x, y + 1.3, e.y, 0xcfeaff, 2.4, 10, 0.6); o.sacude = max(o.sacude, 0.7); });
  },

  /** Un tirón: rayas violetas que pasan al costado y sombras que quedan atrás. */
  zancada(o, e) {
    const [ox, oz] = [e.de?.x ?? e.x, e.de?.y ?? e.y];
    const en = (k) => [ox + (e.x - ox) * k, oz + (e.y - oz) * k];
    const sombras = varias(7, () => o.mundo.addBillboard(0, -50, 0, 'luz').setOrigin(0.5, 0.5).setTint(0x2a1450).setLighting(false).setTransparent());
    o.efecto(0.8, sombras, (t) => sombras.forEach((m, i) => { const [px, pz] = en(i / 7); m.setPosition(px, o.terreno.piso(px, pz) + 0.9, pz).setSize(0.9, 1.9).setAlpha(max(0, 0.9 - t * (2 - i * 0.15))); }));
    const [ux, uz] = [cos(e.angulo), sin(e.angulo)];
    for (let i = 0; i < 12; i++) { const [a, d] = [i * 2.4, 0.9 + fijo(i, 5)]; const [lx, h, lz] = [-uz * cos(a) * d, 1 + sin(a) * d * 0.7, ux * cos(a) * d]; const y = o.terreno.piso(e.x, e.y) + h; o.linea([e.x + lx + ux * 5, y, e.y + lz + uz * 5], [e.x + lx - ux, y, e.y + lz - uz], 0.07, i % 2 ? VIOLETA : 0xecdcff, 0.6); }
    cupula(o, e.x, o.terreno.piso(e.x, e.y) + 0.8, e.y, 0.4, 3.4, 0x6f3fd0, 0.6, 0.35);
    fogonazo(o, e.x, o.terreno.piso(e.x, e.y) + 1.2, e.y, 0x8a4cff, 2, 9, 0.6);
    for (const [px, pz] of [en(0), en(1)]) { o.onda(px, pz, 1.7, VIOLETA, 0.5); o.polvos.sombra.explode(26, px, o.terreno.piso(px, pz) + 0.8, pz); }
  },
  /** Niebla violeta que lo tapa y lo acompaña. */
  velo(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    cupula(o, e.x, y + 0.8, e.y, 3.2, 0.6, 0x4a3a78, 0.7, 0.3);
    o.polvos.sombra.explode(40, e.x, y + 0.9, e.y);
    acompana(o, 'velo', varias(16, (i) => mota(o, i % 3 ? 0x6a4cc0 : 0xb09cf0, 2.1, 0.2)), (m, i, s, f) => ronda(o, m, (i / 12) * TAU + s * 0.5, 1.7 + sin(s + i) * 0.3, -0.75 + sin(s * 1.3 + i * 2) * 0.4).setAlpha(0.42 * f));
    fogonazo(o, e.x, y + 1.2, e.y, 0x6a4cc0, 1.6, 9, 1.2);
  },
  /** Gotas rojas que llegan desde todos lados. */
  sed(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    cupula(o, e.x, y + 0.8, e.y, 3, 0.3, 0xe0406c, 0.5, 0.35);
    fogonazo(o, e.x, y + 1.2, e.y, 0xff3060, 2, 9, 0.8);
    o.onda(e.x, e.y, 2.4, 0xe0406c, 0.6);
    acompana(o, 'sed', varias(20, (i) => mota(o, i % 4 ? 0xff2a58 : 0xff9ab4, 0.42, 1)), (m, i, s, f) => { const k = (s * 0.7 + i / 12) % 1; ronda(o, m, i * 2.4 + k * 1.5, 3.4 * (1 - k) + 0.6, 0.1 - k * 0.5 + sin(i * 3) * 0.6 * (1 - k)).setAlpha(sin(k * PI) * f); });
  },
  /** Su propia noche: una luna y estrellas que lo siguen. */
  noche(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    cupula(o, e.x, y + 0.5, e.y, 0.4, 7, 0x5a2fc0, 1, 0.4);
    o.onda(e.x, e.y, 6, VIOLETA, 1); o.polvos.sombra.explode(80, e.x, y + 1, e.y);
    fogonazo(o, e.x, y + 2, e.y, 0x8a4cff, 2.6, 14, 1.2);
    o.sacude = max(o.sacude, 1);
    const [luna, corona] = [o.mundo.addSphere(0, -50, 0, 0.42, null, null, 14).setTint(0xecdcff).setLighting(false), mota(o, VIOLETA, 2.6, 0.6)];
    acompana(o, 'noche', [corona, luna, ...varias(14, (i) => mota(o, i % 3 ? 0xecdcff : 0xffffff, 0.2, 1))], (m, i, s, f) => {
      if (i < 2) { ronda(o, m, e.angulo, 4.2, 1.7 * f + 0.2); if (i) m.setScale(f + 0.01, f + 0.01, f + 0.01); else m.setAlpha(0.6 * f); return; }
      ronda(o, m, i * 2.4 + s * 0.25, 2.6 + fijo(i, 4) * 1.6, 0.35 + fijo(i, 8) * 1.4).setAlpha(f * (0.4 + 0.6 * sin(s * 4 + i * 2) ** 2));
    });
  },

  /** Cruces verdes que suben a su alrededor. */
  aliento(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    for (let i = 0; i < 9; i++) luego(o, i * 0.07, () => { const a = e.angulo + (i % 2 ? 1 : -1) * (0.15 + i * 0.28); cruz(o, o.aca.x + cos(a) * 1.9, y + 0.5 + fijo(i, 2) * 0.5, o.aca.y + sin(a) * 1.9, 0.3, i % 2 ? 0x2fc060 : 0x6fd08a, 0.9); });
    for (const espera of [0, 0.3]) luego(o, espera, () => { cupula(o, o.aca.x, y + 0.9, o.aca.y, 0.5, 2.2, 0x4dff80, 0.4, 0.22); });
    o.polvos.verde.explode(26, e.x, y + 0.5, e.y);
    fogonazo(o, e.x, y + 1.2, e.y, VERDE, 1.4, 8, 0.9);
  },
  /** El agua vuelve: aros que se cierran sobre él y gotas que suben. */
  respiro(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    const gotas = varias(18, () => mota(o, 0x6fe3d0, 0.26, 0.9));
    o.efecto(1.3, gotas, (t) => gotas.forEach((m, i) => { const k = min(1, max(0, t * 1.5 - fijo(i, 5) * 0.4)); const a = i * 2.4 + k * 2.5; const d = 4 * (1 - k) + 0.7; m.setPosition(o.aca.x + cos(a) * d, y + 0.3 + k * 1.5, o.aca.y + sin(a) * d).setAlpha(sin(k * PI)); }));
    for (let k = 0; k < 3; k++) luego(o, k * 0.22, () => cupula(o, o.aca.x, y + 0.2, o.aca.y, 3.4, 0.4, 0x3fd0c0, 0.55, 0.22));
    o.polvos.hielo.explode(24, e.x, y + 0.6, e.y);
    fogonazo(o, e.x, y + 1.2, e.y, 0x6fe3d0, 1.4, 8, 1.1);
  },
  /** Luciérnagas y una ronda de luz en el piso. */
  serena(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    o.onda(e.x, e.y, 3, SOLAR, 0.9);
    fogonazo(o, e.x, y + 1.3, e.y, 0xe8ffb0, 1.3, 9, 1.4);
    acompana(o, 'serena', varias(28, (i) => (i < 10 ? brilla(o.mundo.addBox(0, -50, 0, 0.06, 0.05, 0.5), VERDE) : mota(o, 0xe8ff8a, 0.34, 1))), (m, i, s, f) => {
      if (i < 10) { const a = (i / 10) * TAU + s * 0.3; const [px, pz] = [o.aca.x + cos(a) * 2, o.aca.y + sin(a) * 2]; m.setPosition(px, o.terreno.piso(px, pz) + 0.12, pz).setRotation(0, -a, 0).setAlpha(0.7 * f); return; }
      ronda(o, m, i * 2.4 + s * 0.35, 1.3 + fijo(i, 3) * 1.5, -0.5 + sin(s * 0.9 + i * 2) * 0.6).setAlpha(f * (0.35 + 0.65 * sin(s * 3 + i * 2) ** 2));
    });
  },
  /** Un haz del cielo con su cruz sobre cada cosa que repara. */
  bendicion(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    for (const [k, espera] of [[0.6, 0], [1, 0.15]]) luego(o, espera, () => o.onda(e.x, e.y, e.radio * k, k === 1 ? VERDE : SOLAR, 1.1));
    (e.blancos ?? []).slice(0, 10).forEach(({ x, y: z }, i) => luego(o, 0.12 + i * 0.05, () => {
      const piso = o.terreno.piso(x, z);
      const rayo = brilla(o.mundo.addCylinder(x, piso + 4, z, 0.42, 8, null, null, 10), 0xe8ffb0, 0.4);
      o.efecto(1.1, [rayo], (t) => { const k = sin(t * PI); rayo.setScale(k + 0.01, 1, k + 0.01).setAlpha(0.42 * k); });
      cruz(o, x, piso + 1.3, z, 0.55, 0x4fd080, 1.1); o.polvos.verde.explode(10, x, piso + 0.5, z);
    }));
    o.polvos.claro.explode(30, e.x, y + 1, e.y);
    fogonazo(o, e.x, y + 2, e.y, 0xd8ffb0, 1.8, 13, 1.4);
  },
  /** Una flor de sol se abre con él en el medio. */
  sol(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    const petalos = varias(24, (i) => astilla(o, i % 2 ? 0xb89a40 : 0x2f9a50));
    const [bola, corona] = [o.mundo.addSphere(e.x, y + 3.1, e.y, 0.5, null, null, 14).setTint(0xfffbe0).setLighting(false), mota(o, 0xc0b060, 4, 0.5).setPosition(e.x, y + 3.1, e.y)];
    o.efecto(2, [...petalos, bola, corona], (t) => {
      const [abre, f] = [1 - (1 - min(1, t * 2)) ** 3, min(1, (1 - t) * 3)];
      petalos.forEach((m, i) => { const a = (i / 24) * TAU + t * 0.5; const caida = (i % 2 ? 0.75 : 1.2) * abre; m.setPosition(o.aca.x + cos(a) * 1.1, y - 0.05, o.aca.y + sin(a) * 1.1).setRotation(0, -a, -caida).setScale(2.4, max(0.01, (i % 2 ? 1.7 : 2.6) * abre * f), 1.2); });
      const k = abre * f * (1 + 0.1 * sin(t * 24)); bola.setScale(k + 0.01, k + 0.01, k + 0.01); corona.setAlpha(0.5 * f * abre);
    });
    luego(o, 0.35, () => { cupula(o, e.x, y + 0.8, e.y, 0.4, 5, 0x80a040, 0.9, 0.25); o.onda(e.x, e.y, 5, VERDE, 1); o.polvos.verde.explode(60, e.x, y + 1, e.y); o.polvos.claro.explode(24, e.x, y + 2.6, e.y); });
    fogonazo(o, e.x, y + 2.6, e.y, 0xd8f0a0, 1.5, 13, 2);
  },
};
