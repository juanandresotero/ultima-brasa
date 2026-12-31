// Los disparos de las torres vistos con los ojos del héroe: cada torre tira lo suyo, y se lo ve salir, volar y pegar.
// `o` es la vista (ojos.js); `p`, sus polvos.
import { Malla } from './malla.js';
import { luego, quemar } from './poderes3d.js';

const { sin, cos, PI, min, max, hypot, random } = Math;

// Lo que vuela. Todo apunta hacia -z, que es hacia donde mira una malla.
const FORMAS = {
  saeta(m) {
    m.rollo([0, 0, 0.55], [0, 0, 0], 0.013, 0.013, '#e2c79c', null, 5);
    m.viga([0, 0, 0], [0, 0, -0.15], 0.06, '#dfe6ec', 0.004);
    for (const [y, x] of [[1, 0], [-0.5, 0.87], [-0.5, -0.87]]) for (const l of [-9, 9]) m.tri([0, 0, 0.56], [x * 0.06, y * 0.06, 0.52], [0, 0, 0.36], '#d04a3a', [x * l, y * l, 0.45]);
  },
  bala(m) { m.bola(0, 0, 0, 0.07, '#ffffff', 5); },
  bomba(m) { m.bola(0, 0, 0, 0.17, '#ffffff', 8); m.rollo([0, 0.15, 0], [0.03, 0.24, 0], 0.02, 0.012, '#ffffff', null, 4); },
  cohete(m) {
    m.rollo([0, 0, 0.34], [0, 0, 0], 0.055, 0.055, '#ffffff', undefined, 6);
    m.viga([0, 0, 0], [0, 0, -0.16], 0.1, '#ffffff', 0.004);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const l of [-9, 9]) m.tri([x * 0.05, y * 0.05, 0.2], [x * 0.15, y * 0.15, 0.38], [x * 0.05, y * 0.05, 0.36], '#ffffff', [y * l, x * l, 0.3]);
  },
  carambano(m) { m.viga([0, 0, 0.12], [0, 0, -0.34], 0.13, '#ffffff', 0.004); m.viga([0, 0, 0.12], [0, 0, 0.3], 0.13, '#ffffff', 0.02); },
  arpon(m) {
    m.rollo([0, 0, 0.8], [0, 0, 0], 0.016, 0.016, '#ffffff', null, 5);
    m.viga([0, 0, 0], [0, 0, -0.2], 0.07, '#ffffff', 0.004);
    for (const x of [-1, 1]) m.viga([0, 0, -0.04], [x * 0.09, 0, 0.1], 0.03, '#ffffff', 0.004);
  },
  // Una cuchilla de cuatro puntas, acostada: gira como una estrella.
  cuchilla(m) { for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; for (const l of [-9, 9]) m.tri([cos(a) * 0.3, 0, sin(a) * 0.3], [cos(a + 0.9) * 0.08, 0, sin(a + 0.9) * 0.08], [cos(a - 0.9) * 0.08, 0, sin(a - 0.9) * 0.08], '#ffffff', [0, l, 0]); } },
  cuervo(m) {
    m.bola(0, 0, 0, 0.08, '#ffffff', 5, 0.8); m.viga([0, 0, -0.06], [0, -0.02, -0.17], 0.04, '#ffffff', 0.004); m.viga([0, 0, 0.05], [0, 0.02, 0.22], 0.07, '#ffffff', 0.03);
    for (const x of [-1, 1]) for (const l of [-9, 9]) m.tri([0, 0.02, -0.06], [x * 0.34, 0.12, 0.04], [0, 0.02, 0.1], '#ffffff', [0, l, 0]);
  },
  frasco(m) { m.bola(0, 0, 0, 0.09, '#ffffff', 7); m.rollo([0, 0.07, 0], [0, 0.17, 0], 0.03, 0.035, '#ffffff', undefined, 6); },
  gota(m) { m.bola(0, 0, 0, 0.11, '#ffffff', 5, 0.85); },
  // Tres bolas atadas, acostadas: se revolean.
  bolas(m) { for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; m.viga([0, 0, 0], [cos(a) * 0.26, 0, sin(a) * 0.26], 0.02, '#ffffff'); m.bola(cos(a) * 0.26, 0, sin(a) * 0.26, 0.08, '#ffffff', 5); } },
};

/** Una pieza de las de arriba, de un color. Brilla sola: de noche también se la ve venir. */
function pieza(o, forma, tinte, tam = 1) {
  const clave = `tiro-${forma}`;
  if (!o.modelos.has(clave)) { const m = new Malla(); FORMAS[forma](m); o.modelos.set(clave, m.crear(o.mundo, clave, { apaga: 0 })); }
  return o.mundo.addMesh(0, 0, 0, clave, 'materia-3d').setTint(tinte).setLighting(false).setScale(tam, tam, tam);
}

/**
 * Algo que vuela de `a` a `b`. `rapidez`: casillas por segundo. `sube`: cuánto se arquea. `gira`: vueltas por segundo,
 * para lo que va girando acostado. `estela`: color del trazo que deja. `alLlegar(b)`: lo que pasa cuando pega.
 */
function volar(o, malla, a, b, { rapidez = 26, sube = 0, gira = 0, estela, alLlegar } = {}) {
  const dura = max(0.07, hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / rapidez);
  const en = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sin(t * PI) * sube, a[2] + (b[2] - a[2]) * t];
  const raya = estela ? o.mundo.addBox(...a, 1, 1, 1).setTint(estela).setLighting(false).setBlendMode('ADD') : null;
  let llego = false;
  o.efecto(dura + 0.03, raya ? [malla, raya] : [malla], (parte) => {
    const t = min(1, (parte * (dura + 0.03)) / dura);
    const punto = en(t);
    malla.setPosition(...punto);
    if (gira) malla.rotationY = t * dura * gira * PI * 2;
    else if (t < 0.97) malla.lookAt(...en(t + 0.03));
    if (raya) {
      const cola = en(max(0, t - 0.22));
      raya.setPosition(...punto.map((v, i) => (v + cola[i]) / 2)).setScale(0.035, 0.035, hypot(...punto.map((v, i) => v - cola[i])) + 0.01).setAlpha(0.55).lookAt(...punto);
    }
    if (t < 1 || llego) return;
    llego = true;
    malla.setVisible(false); raya?.setVisible(false);
    alLlegar?.(b);
  });
}

/** El fogonazo en la boca de la torre. */
function boca(o, a, tinte, tam = 1.3) {
  const luz = o.mundo.addBillboard(...a, 'luz').setOrigin(0.5, 0.5).setUpright(false).setTint(tinte).setLighting(false).setBlendMode('ADD');
  o.efecto(0.12, [luz], (t) => luz.setSize(tam * (0.6 + t), tam * (0.6 + t)).setAlpha(1 - t));
}

/** Un haz de luz: el hilo blanco del centro, el resplandor de su color y el destello donde pega. */
function haz(o, a, b, tinte, grosor, dura) {
  o.linea(a, b, grosor * 0.4, 0xffffff, dura);
  const halo = o.mundo.addBox(...a.map((v, i) => (v + b[i]) / 2), 1, 1, 1).setTint(tinte).setLighting(false).setBlendMode('ADD').lookAt(...b);
  const largo = hypot(...a.map((v, i) => v - b[i]));
  const flor = o.mundo.addBillboard(...b, 'luz').setOrigin(0.5, 0.5).setUpright(false).setTint(tinte).setLighting(false).setBlendMode('ADD');
  o.efecto(dura * 1.3, [halo, flor], (t) => { halo.setScale(grosor * 2.2 * (1 - t), grosor * 2.2 * (1 - t), largo).setAlpha(0.5 * (1 - t)); flor.setSize(1.1 * (1 - t * 0.5), 1.1 * (1 - t * 0.5)).setAlpha(1 - t); });
}

/** Revienta: fuego, tierra que salta, el aro, el piso quemado un rato, y tiembla si fue cerca. */
function reventar(o, p, b, radio = 1.2) {
  p.fuego.explode(18, ...b); p.tierra.explode(6, b[0], b[1] + 0.2, b[2]);
  o.onda(b[0], b[2], radio, 0xff9d3c, 0.35);
  if (b[1] < o.terreno.piso(b[0], b[2]) + 1) quemar(o, b[0], b[2], radio * 1.7, 3.5);
  o.sacude = max(o.sacude, 0.55 - hypot(o.aca.x - b[0], o.aca.y - b[2]) * 0.07);
}

/** Un rayo que se quiebra entre dos puntos. */
function centella(o, a, b, tinte) {
  let previo = a;
  for (let k = 1; k <= 3; k++) {
    const q = k === 3 ? b : a.map((v, i) => v + ((b[i] - v) * k) / 3 + (random() - 0.5) * 0.55);
    o.linea(previo, q, 0.075, tinte, 0.17);
    previo = q;
  }
}

/** Algo espeso que se tira por arriba y cae. */
const arrojar = (o, a, b, forma, tinte, alLlegar, mas) => volar(o, pieza(o, forma, tinte), a, b, { rapidez: 12, sube: 1.3, alLlegar, ...mas });

// `e`: el disparo. `a`: de dónde sale. `b`: adónde va.
const TIROS = {
  flechas(o, e, a, b, p) { volar(o, pieza(o, 'saeta', e.fuego ? 0xff8a2a : 0xfff1cf), a, b, { rapidez: 34, sube: 0.25, estela: e.fuego ? 0xff6a1f : 0xfff1cf, alLlegar: (q) => p.sangre.explode(5, ...q) }); },
  bala(o, e, a, b, p) { boca(o, a, 0xffd9a0); volar(o, pieza(o, 'bala', 0xffe2a1), a, b, { rapidez: 60, estela: 0xffe2a1, alLlegar: (q) => p.sangre.explode(5, ...q) }); },
  canon(o, e, a, b, p) { boca(o, a, 0xffb060, 2.2); p.tierra.explode(5, ...a); volar(o, pieza(o, 'bomba', 0x3a3c46), a, b, { rapidez: 15, sube: 1.1, alLlegar: (q) => reventar(o, p, q, e.radio) }); },
  rebote(o, e, a, b, p) {
    boca(o, a, 0xffb060, 1.8);
    const salta = (de, i) => { const q = e.puntos[i]; if (q) volar(o, pieza(o, 'bomba', 0x4a4038, 0.8), de, [q.x, o.terreno.piso(q.x, q.y) + 0.3, q.y], { rapidez: 16, sube: 1, alLlegar: (en) => { reventar(o, p, en, e.radio); salta(en, i + 1); } }); };
    salta(a, 0);
  },
  cohetes(o, e, a, b, p) {
    e.puntos.forEach((q, i) => luego(o, i * 0.09, () => { boca(o, a, 0xffb060); volar(o, pieza(o, 'cohete', 0xd8553a), a, [q.x, o.terreno.piso(q.x, q.y) + 0.3, q.y], { rapidez: 17, sube: 1.8, estela: 0xffb060, alLlegar: (en) => reventar(o, p, en, e.radio) }); }));
  },
  hielo(o, e, a, b, p) { volar(o, pieza(o, 'carambano', 0xc8f2ff), a, b, { rapidez: 28, estela: 0x9fe4ff, alLlegar: (q) => { p.hielo.explode(14, ...q); o.onda(q[0], q[2], 0.7, 0x9fe4ff, 0.3); } }); },
  rayo(o, e, a, b, p) {
    let previo = a;
    for (const q of e.puntos) { const en = [q.x, o.terreno.piso(q.x, q.y) + 0.6, q.y]; centella(o, previo, en, 0xe2d6ff); p.sombra.explode(5, ...en); previo = en; }
    boca(o, a, 0xd8c8ff, 1.6);
  },
  fuego(o, e, a, b, p) { for (let k = 1; k <= 4; k++) p.fuego.explode(k === 4 ? 9 : 4, ...a.map((v, i) => v + ((b[i] - v) * k) / 4)); },
  esporas(o, e, a, b, p) { arrojar(o, a, b, 'gota', 0x86b85a, (q) => { p.verde.explode(18, ...q); o.onda(q[0], q[2], e.radio ?? 1, 0x86b85a, 0.5); }); },
  // Tres cuchillas que salen girando alrededor de la torre.
  tajo(o, e, a) {
    const hojas = [0, 1, 2].map(() => pieza(o, 'cuchilla', 0xe6f0f8, 1.3));
    o.efecto(0.45, hojas, (t) => hojas.forEach((m, i) => { const [g, r] = [t * 7 + i * 2.1, 0.5 + (e.radio - 0.5) * t]; m.setPosition(a[0] + cos(g) * r, a[1] * 0.5, a[2] + sin(g) * r).setRotation(0, t * 30, 0).setAlpha(min(1, (1 - t) * 3)); }));
    o.onda(e.x, e.y, e.radio, 0xdbe8f5, 0.45);
  },
  viento(o, e, a, b, p) { o.onda(e.x, e.y, e.radio, 0x7fe3bb, 0.5); for (let k = 0; k < 6; k++) { const g = k * 1.05; p.hojas.explode(4, e.x + cos(g) * e.radio * 0.6, a[1] * 0.4, e.y + sin(g) * e.radio * 0.6); } },
  campana(o, e, a) { boca(o, a, 0xf3d49a, 2.4); o.onda(e.x, e.y, e.radio, 0xf3d49a, 0.5); o.onda(e.x, e.y, e.radio * 0.6, 0xfff0c8, 0.8); o.sacude = max(o.sacude, 0.35 - hypot(o.aca.x - e.x, o.aca.y - e.y) * 0.05); },
  prisma(o, e, a, b) { haz(o, a, b, 0xc8b8ff, 0.1, 0.22); },
  haz(o, e, a, b) { haz(o, a, b, 0xf7e94e, 0.07, 0.14); },
  arpon(o, e, a, b, p) { o.linea(a, b, 0.022, 0x9aa6b4, 0.4); volar(o, pieza(o, 'arpon', 0xdbe8f5), a, b, { rapidez: 42, alLlegar: (q) => p.sangre.explode(7, ...q) }); },
  filo(o, e, a, b, p) { volar(o, pieza(o, 'cuchilla', 0xffffff), a, b, { rapidez: 24, gira: 5, estela: 0xffffff, alLlegar: (q) => { p.sangre.explode(6, ...q); p.claro.explode(4, ...q); } }); },
  cuervo(o, e, a, b, p) { volar(o, pieza(o, 'cuervo', 0x8a6ac0), a, b, { rapidez: 17, sube: 0.5, alLlegar: (q) => p.sombra.explode(8, ...q) }); },
  // Le saca la vida al enemigo y la trae: las gotas vuelven a la torre.
  drena(o, e, a, b) { o.linea(a, b, 0.03, 0xd9506a, 0.25); for (const espera of [0, 0.12]) luego(o, espera, () => volar(o, pieza(o, 'bala', 0xd9506a, 1.4), b, a, { rapidez: 13, sube: 0.3 })); },
  marca(o, e, a, b) {
    o.linea(a, b, 0.03, 0xa85fc4, 0.3);
    const ojo = o.mundo.addBillboard(b[0], b[1] + 0.9, b[2], 'mirada-3d').setLighting(false).setTransparent().setTint(0xc48ae0);
    o.efecto(0.7, [ojo], (t) => ojo.setSize(0.7, 0.35 * min(1, t * 5, (1 - t) * 3)));
  },
  pocion(o, e, a, b, p) { arrojar(o, a, b, 'frasco', 0x93b84e, (q) => { p.verde.explode(14, ...q); o.onda(q[0], q[2], 0.8, 0x93b84e, 0.35); }, { rapidez: 14 }); },
  brea(o, e, a, b, p) { arrojar(o, a, [b[0], o.terreno.piso(b[0], b[2]) + 0.1, b[2]], 'gota', 0x5a4636, (q) => p.tierra.explode(6, ...q)); },
  // Las siete de la versión 198.
  dardo(o, e, a, b, p) { volar(o, pieza(o, 'saeta', 0xd8dc8a, 0.6), a, b, { rapidez: 40, alLlegar: (q) => p.sangre.explode(3, ...q) }); },
  virote(o, e, a, b, p) { volar(o, pieza(o, 'saeta', 0xff9db0, 0.8), a, b, { rapidez: 46, estela: 0xe03058, alLlegar: (q) => p.sangre.explode(5, ...q) }); },
  bolas(o, e, a, b, p) { volar(o, pieza(o, 'bolas', 0xcdb89a), a, b, { rapidez: 20, gira: 4, sube: 0.4, alLlegar: (q) => { p.tierra.explode(5, ...q); o.onda(q[0], q[2], e.radio ?? 0.5, 0xe6bd92, 0.3); } }); },
  mazo(o, e, a, b, p) { p.tierra.explode(10, ...b); o.onda(b[0], b[2], e.radio ?? 0.7, 0xeab4d6, 0.35); o.sacude = max(o.sacude, 0.25 - hypot(o.aca.x - e.x, o.aca.y - e.y) * 0.04); },
  perdigones(o, e, a, b) {
    boca(o, a, 0xffd9a0, 2);
    const g = Math.atan2(e.ay - e.y, e.ax - e.x);
    for (let i = 0; i < 7; i++) { const h = g + ((i / 6) * 2 - 1) * e.cono; volar(o, pieza(o, 'bala', 0xffe2a1, 0.7), a, [e.x + cos(h) * e.largo, b[1], e.y + sin(h) * e.largo], { rapidez: 50, estela: 0xffe2a1 }); }
  },
  cadena(o, e, a, b, p) { o.linea(a, b, 0.035, 0x3fcf8e, 0.6); p.verde.explode(6, ...b); },
  siembra(o, e, a, b) { arrojar(o, a, [b[0], o.terreno.piso(b[0], b[2]) + 0.1, b[2]], 'gota', 0x8a94a0, null, { sube: 1 }); },
};

/** Un disparo de una torre. Lo que no tiene forma propia sale como flecha. */
/** Las bombas chicas del racimo: esperan a que caiga la bala, saltan de ahí y revientan donde caen. */
export function bombita3D(o, e, p) {
  const { desde: d, torre } = e;
  luego(o, hypot(d.x - torre.x, d.y - torre.y) / 15, () => {
    const largo = hypot(e.x - d.x, e.y - d.y);
    volar(o, pieza(o, 'bomba', 0x3a3c46, 0.6), [d.x, o.terreno.piso(d.x, d.y) + 0.4, d.y], [e.x, o.terreno.piso(e.x, e.y) + 0.2, e.y], { rapidez: max(1, largo) / (0.25 + e.demora), sube: 0.8 + e.demora * 2, alLlegar: (q) => reventar(o, p, q, e.radio) });
  });
}

export function tiro3D(o, e, p) {
  const a = [e.x, o.piezas.get(`c${e.id}`)?.alto ?? 1, e.y];
  const [bx, by] = [e.ax ?? e.x, e.ay ?? e.y];
  (TIROS[e.que] ?? TIROS.flechas)(o, e, a, [bx, e.vuela ? o.enElAire() : o.terreno.piso(bx, by) + 0.55, by], p);
}
