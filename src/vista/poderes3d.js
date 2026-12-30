// Los poderes del héroe vistos con sus ojos: cada uno tira luz, sacude y deja su marca quemada en el piso.
// También la caída de un meteorito. `o` es la vista (ojos.js).
import { EXPANSION, PODERES } from '../datos.js';
import { fijo } from './base.js';
import { apertura, contorno } from './luz-sol.js';
import { crecida, jardin, plantas } from './manantial.js';
import { Malla } from './malla.js';

const { sin, cos, PI, min, max, hypot } = Math;
const TAU = PI * 2;

/** Una astilla de luz de alto 1, parada en el origen. */
export function astilla(o, tinte) {
  if (!o.modelos.has('astilla')) o.modelos.set('astilla', new Malla().cristal(0, 0, 0, 0.16, 1, '#ffffff').crear(o.mundo, 'astilla', { apaga: 0 }));
  return o.mundo.addMesh(0, 0, 0, 'astilla').setTint(tinte).setLighting(false).setBlendMode('ADD').setAlpha(0.7);
}

/** Hace algo un rato después. */
export function luego(o, espera, hacer) {
  let ya = false;
  o.efecto(espera + 0.1, [], (t) => { if (!ya && t * (espera + 0.1) >= espera) { ya = true; hacer(); } });
}

/** Una pared de luz que crece (o se cierra) alrededor de un punto. Vista desde adentro, encandila. */
export function cupula(o, x, y, z, desde, hasta, tinte, dura, fuerza = 0.6) {
  const m = o.mundo.addSphere(x, y, z, 1, null, null, 16).setTint(tinte).setLighting(false).setBlendMode('ADD').setDoubleSided();
  o.efecto(dura, [m], (t) => { const r = desde + (hasta - desde) * (1 - (1 - t) ** 2); m.setScale(r, r * 0.8, r).setAlpha(fuerza * (1 - t) ** 1.5); });
}

/** La luz de un estallido, que se apaga sola. Hay una sola: el último estallido se la queda. */
export function fogonazo(o, x, y, z, tinte, fuerza, radio, dura) {
  o.fogonazo.setPosition(x, y, z).setColor(tinte).setRadius(radio);
  o.efecto(dura, [], (t) => o.fogonazo.setIntensity(t > 0.92 ? 0 : fuerza * (1 - t) ** 2));
}

/** El piso queda negro, con grietas al rojo que se enfrían. */
export function quemar(o, x, z, tam, dura, tinte = 0xff7a2a) {
  const y = o.terreno.piso(x, z) + 0.05;
  const negro = o.mundo.addDecal(x, y, z, 0, 1, 0, tam, 'quemado-3d', null, x * 3 + z).setLighting(false);
  const brasa = o.mundo.addDecal(x, y + 0.012, z, 0, 1, 0, tam * 0.8, 'grietas-3d', null, z * 5 + x).setLighting(false).setBlendMode('ADD').setTint(tinte);
  o.efecto(dura, [negro, brasa], (t) => { negro.setAlpha(min(1, (1 - t) * 3)); brasa.setAlpha(max(0, 1 - t * 2.4)); });
}

/** Púas de luz que revientan el piso en ronda, inclinadas hacia afuera, y se hunden. */
export function puas(o, x, z, n, radio, alto, tinte, dura, giro = 0) {
  const v = Array.from({ length: n }, () => astilla(o, tinte));
  o.efecto(dura, v, (t) => v.forEach((m, i) => {
    const a = giro + (i / n) * TAU;
    const r = radio * (0.75 + fijo(i, n, 7) * 0.5);
    const [px, pz] = [x + cos(a) * r, z + sin(a) * r];
    const k = min(1, t * 6) * (1 - max(0, (t - 0.55) / 0.45) ** 2);
    const ancho = 1 + fijo(i, 5, n);
    m.setPosition(px, o.terreno.piso(px, pz) - 0.1, pz).setRotation(0, -a, -0.45 - fijo(i, 3, n) * 0.45).setScale(ancho, max(0.01, alto * k * (0.7 + fijo(i, 9, n) * 0.6)), ancho);
  }));
}

/** Por dónde va lo que sale derecho del héroe: `en(k)` es el punto a k casillas, y `fin`, hasta donde llega. */
export function recta(o, e, giro = 0) {
  const largo = e.largo ?? PODERES.lanza.largo;
  const [ux, uz] = [cos(e.angulo + giro), sin(e.angulo + giro)];
  const volando = o.vuelo > 1;
  const desde = volando ? o.aca.alto - 0.25 : o.terreno.piso(e.x, e.y) + 0.75;
  const hasta = volando ? max(0.4, desde + sin(o.mira.alto) * largo) : o.terreno.piso(e.x + ux * largo, e.y + uz * largo) + 0.75;
  const en = (k) => [e.x + ux * k, desde + (hasta - desde) * (k / largo), e.y + uz * k];
  return { largo, volando, en, fin: en(largo) };
}

/** Los cinco de siempre. Los otros veinte están en poderes3d-ramas.js. */
export const PODER_3D = {
  /** Un estallido corto alrededor: la pared de luz, púas que saltan del piso y la tierra quemada. */
  destello(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    const r = e.radio ?? PODERES.destello.radio;
    cupula(o, e.x, y + 0.6, e.y, 0.3, r * 1.15, 0xffe2a1, 0.45, 0.32);
    puas(o, e.x, e.y, 12, r * 0.8, 1.5, 0xffd98a, 0.75, e.x);
    quemar(o, e.x, e.y, r * 2.3, 7, 0xffb050);
    o.onda(e.x, e.y, r, 0xffe2a1, 0.5); o.onda(e.x, e.y, r * 1.5, 0xff9d3c, 0.8);
    o.polvos.claro.explode(70, e.x, y + 0.7, e.y); o.polvos.fuego.explode(30, e.x, y + 0.4, e.y);
    fogonazo(o, e.x, y + 1.2, e.y, 0xffe2a1, 2, 11, 0.6);
    o.sacude = max(o.sacude, 0.9);
  },

  /** Una lanza que cruza el aire: el haz, la punta que vuela, el surco quemado que deja y el estallido donde termina. */
  lanza(o, e) {
    const { largo, volando, en, fin } = recta(o, e);
    const haz = [[0.07, 0xffffff, 1], [0.32, 0xffb84a, 0.45]].map(([g, tinte, alfa]) => ({ g, alfa, m: o.mundo.addBox(...en((largo + 0.7) / 2), 1, 1, 1).setTint(tinte).setLighting(false).setBlendMode('ADD') }));
    for (const { m } of haz) m.lookAt(...fin);
    const punta = o.mundo.addContainer(...en(0.7));
    punta.add(astilla(o, 0xfff4d8).setRotation(-PI / 2, 0, 0).setScale(1.5, 1.7, 1.5));
    punta.lookAt(...fin);
    let [paso, llego] = [0, false];
    o.efecto(0.6, [...haz.map((h) => h.m), punta], (t) => {
      const va = min(1, t / 0.3);
      for (const { m, g, alfa } of haz) m.setScale(g * (1 - t * 0.8), g * (1 - t * 0.8), largo - 0.7).setAlpha(alfa * (1 - t) ** 0.7);
      punta.setVisible(va < 1).setPosition(...en(0.7 + (largo - 0.7) * va));
      while (paso < va * largo) {
        const p = en(++paso);
        o.polvos.claro.explode(8, ...p);
        if (!volando && paso % 2) quemar(o, p[0], p[2], 1.7, 5, 0xffc060);
      }
      if (va < 1 || llego) return;
      llego = true;
      cupula(o, ...fin, 0.2, 1.7, 0xffd27a, 0.4, 0.8);
      o.polvos.fuego.explode(40, ...fin);
      if (!volando) o.onda(fin[0], fin[2], 1.8, 0xffd27a, 0.5);
    });
    fogonazo(o, ...en(largo / 2), 0xffd27a, 2.2, 12, 0.6);
    o.sacude = max(o.sacude, 0.7);
  },

  /** Un grito: púas rojas alrededor y una pared roja que barre hasta donde llega el llamado. */
  desafio(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    const r = e.radio ?? PODERES.desafio.radio;
    cupula(o, e.x, y + 0.5, e.y, 0.5, r, 0xff3a2a, 0.7, 0.28);
    puas(o, e.x, e.y, 9, 1.5, 2.3, 0xff5a40, 1.1, 0.3);
    for (const [k, dura] of [[1, 0.9], [0.6, 0.6], [0.3, 0.4]]) o.onda(e.x, e.y, r * k, 0xff4a34, dura);
    quemar(o, e.x, e.y, 4.2, 6, 0xff3a2a);
    o.polvos.fuego.explode(50, e.x, y + 0.5, e.y);
    fogonazo(o, e.x, y + 1.5, e.y, 0xff4030, 2, 14, 0.9);
    o.sacude = max(o.sacude, 1);
  },

  /** La oscuridad se le cierra encima y lo envuelve: velos violetas que suben girando. */
  paso(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    const velos = Array.from({ length: 16 }, (_, i) => o.mundo.addBillboard(0, 0, 0, 'luz').setOrigin(0.5, 0.5).setUpright(false).setTint(i % 3 ? 0x6f4cc8 : 0x3a1a8a).setLighting(false).setBlendMode('ADD'));
    o.efecto(1.5, velos, (t) => velos.forEach((m, i) => {
      const h = (i / 16 + t * 1.4) % 1;
      const [a, r, tam] = [t * 9 + i * 2.1, 1.9 * (1 - t) + 0.3 + h * 0.5, 1.3 - h * 0.7];
      m.setPosition(o.aca.x + cos(a) * r, y + 0.15 + h * 2.4, o.aca.y + sin(a) * r).setSize(tam, tam).setAlpha(min(1, t * 6, (1 - t) * 2.5) * 0.8);
    }));
    cupula(o, e.x, y + 0.8, e.y, 3.6, 0.3, 0x6243b8, 0.55, 0.3);
    o.onda(e.x, e.y, 2.6, 0xc58bff, 0.6);
    o.polvos.sombra.explode(70, e.x, y + 0.9, e.y);
    fogonazo(o, e.x, y + 1.2, e.y, 0x8a4cff, 1.8, 9, 0.8);
  },

  /** Un sol que se enciende sobre su cabeza y revienta: la pared de fuego prende columnas en todo lo que alcanza. */
  amanecer(o, e) {
    const y = o.terreno.piso(e.x, e.y);
    const r = e.radio ?? PODERES.amanecer.radio;
    const arriba = y + 3.4;
    const sol = o.mundo.addSphere(e.x, arriba, e.y, 1, null, null, 16).setTint(0xfff2c8).setLighting(false);
    const halo = o.mundo.addBillboard(e.x, arriba, e.y, 'luz').setOrigin(0.5, 0.5).setUpright(false).setTint(0xffb040).setLighting(false).setBlendMode('ADD');
    const rayos = Array.from({ length: 12 }, () => o.mundo.addBox(e.x, arriba, e.y, 1, 1, 1).setTint(0xffe2a1).setLighting(false).setBlendMode('ADD'));
    o.efecto(1.5, [sol, halo, ...rayos], (t) => {
      const crece = min(1, t / 0.3);
      const queda = min(1, (1 - t) * 2.2);
      const k = (0.25 + crece * 1.1 + sin(t * 40) * 0.04) * queda;
      sol.setScale(k, k, k);
      halo.setSize(11 * crece, 11 * crece).setAlpha(0.8 * queda);
      rayos.forEach((m, i) => {
        const [a, b, l] = [(i / 12) * TAU + t * 1.3, (fijo(i, 4) - 0.35) * 1.5, (3 + fijo(i, 6) * 6) * crece + 0.01];
        const d = [cos(a) * cos(b), sin(b), sin(a) * cos(b)];
        m.setPosition(e.x + (d[0] * l) / 2, arriba + (d[1] * l) / 2, e.y + (d[2] * l) / 2).setScale(0.07, 0.07, l).setAlpha(0.7 * queda).lookAt(e.x + d[0] * l * 2, arriba + d[1] * l * 2, e.y + d[2] * l * 2);
      });
    });
    fogonazo(o, e.x, arriba, e.y, 0xffc070, 3.5, 18, 1.5);
    luego(o, 0.28, () => {
      cupula(o, e.x, y + 0.4, e.y, 0.6, r * 1.1, 0xff8a2a, 0.7, 0.4);
      cupula(o, e.x, y + 0.4, e.y, 0.3, r * 0.8, 0xfff0c0, 0.5, 0.22);
      for (const [k, dura] of [[1, 0.8], [1.3, 1.1]]) o.onda(e.x, e.y, r * k, 0xffb050, dura);
      quemar(o, e.x, e.y, r * 2.3, 12, 0xff7a20);
      o.polvos.claro.explode(120, e.x, y + 1, e.y); o.polvos.fuego.explode(90, e.x, y + 0.5, e.y);
      o.sacude = max(o.sacude, 1.8);
      const llamas = Array.from({ length: 16 }, () => astilla(o, 0xff9a30));
      const donde = llamas.map((_, i) => { const [a, d] = [fijo(i, 11) * TAU, 0.25 + fijo(i, 12) * 0.75]; return [e.x + cos(a) * d * r, e.y + sin(a) * d * r, d]; });
      const prendida = llamas.map(() => false);
      o.efecto(1.3, llamas, (t) => llamas.forEach((m, i) => {
        const [px, pz, lejos] = donde[i];
        const s = (t - lejos * 0.35) / 0.65; // la pared tarda en llegar a las de más lejos
        m.setVisible(s > 0 && s < 1);
        if (s <= 0 || s >= 1) return;
        const piso = o.terreno.piso(px, pz);
        if (!prendida[i]) { prendida[i] = true; o.polvos.fuego.explode(12, px, piso + 0.4, pz); }
        m.setPosition(px, piso, pz).setScale(1 + sin(t * 50 + i) * 0.25, max(0.01, sin(min(1, s * 1.2) * PI) * (2.2 + fijo(i, 13) * 1.6)), 1).setRotation(0, t * 6 + i, 0);
      }));
    });
  },
};

/** El meteorito baja de costado con su estela y revienta contra el piso. */
export function caeMeteorito(o, e, { demora, radio, dura = 0 } = EXPANSION.meteoritos.golpe) {
  const tam = dura ? 3 : 1; // el del poder de dios es enorme y deja el piso ardiendo
  const y = o.terreno.piso(e.x, e.y);
  const bola = o.mundo.addSphere(0, 0, 0, 0.5 * tam, null, null, 10).setTint(0xffe0b0).setLighting(false);
  const estela = o.mundo.addBox(0, 0, 0, 1, 1, 1).setTint(0xff9a50).setLighting(false).setBlendMode('ADD');
  const [de, a] = [[e.x + 13, y + 26, e.y - 8], [e.x, y + 0.3, e.y]];
  const en = (k) => de.map((v, i) => v + (a[i] - v) * k);
  let pego = false;
  o.efecto(demora, [bola, estela], (t) => {
    const [p, cola] = [en(t), en(max(0, t - 0.22))];
    bola.setPosition(...p);
    estela.setPosition(...p.map((v, i) => (v + cola[i]) / 2)).setScale(0.3 * tam, 0.3 * tam, hypot(...p.map((v, i) => v - cola[i])) + 0.01).setAlpha(0.7).lookAt(...p);
    o.polvos.fuego.explode(2 * tam, ...p);
    if (t < 0.95 || pego) return;
    pego = true;
    cupula(o, ...a, 0.3, radio * 1.1, 0xff9a40, 0.6, 0.8);
    quemar(o, e.x, e.y, radio * 2, dura || 6);
    o.onda(e.x, e.y, radio, 0xffa050, 0.7); o.onda(e.x, e.y, radio * 1.6, 0xffe0b0, 1);
    o.polvos.fuego.explode(60 * tam, ...a); o.polvos.tierra.explode(24, e.x, y + 0.3, e.y);
    fogonazo(o, e.x, y + 1.5, e.y, 0xff9a50, 3, 16 * tam ** 0.5, 0.9 + dura / 2);
    o.sacude = max(o.sacude, 1.6 - hypot(o.aca.x - e.x, o.aca.y - e.y) * 0.05);
  });
}

/** La mancha despareja de los poderes de dios, con cuerpo. Se arma una sola vez por mundo. */
function mancha3D(o) {
  if (o.modelos.has('mancha')) return;
  o.modelos.set('mancha', o.mundo.createExtrude('mancha', contorno(0, 0, 1, 1.3).flatMap((p) => [p.x, p.y]), 1));
}

/** El haz visto de costado: láminas de luz con los bordes blandos, que se pierden hacia el cielo. */
function dibujarHaz(texturas) {
  if (texturas.exists('haz-3d')) return;
  const t = texturas.createCanvas('haz-3d', 128, 256);
  const c = t.getContext();
  const imagen = c.createImageData(128, 256);
  for (let x = 0; x < 128; x++) {
    const u = Math.abs(x / 63.5 - 1);
    const lamina = 0.45 + 0.55 * (0.5 + 0.5 * sin(x * 0.31 + sin(x * 0.11) * 3)) * (0.6 + 0.4 * sin(x * 0.83));
    const fuerza = (1 - u ** 3) * (0.55 * lamina + 0.7 * Math.exp(-u * u * 14));
    for (let y = 0; y < 256; y++) imagen.data.set([255, 200 + 55 * min(1, fuerza), 110 + 145 * min(1, fuerza ** 2), 255 * min(1, max(0, fuerza)) * min(1, y / 90) * (1 - 0.55 * max(0, (y - 200) / 56))], (y * 128 + x) * 4);
  }
  c.putImageData(imagen, 0, 0);
  t.refresh();
}

/** La luz del sol, vista desde el piso: una torre de luz que baja del cielo y enciende donde pega. */
export function caeSol(o, e, { radio, dura }) {
  const y = o.terreno.piso(e.x, e.y);
  const ALTO = 26;
  mancha3D(o);
  dibujarHaz(o.textures);
  const haces = [[2.1, 0.75], [1.1, 0.7]].map(([ancho, alfa]) => ({ ancho, alfa, malla: o.mundo.addBillboard(e.x, y - 0.1, e.y, 'haz-3d').setLighting(false).setTransparent().setBlendMode('ADD') }));
  const pisos = [[1.04, 0xff6a1c, 0.5], [0.97, 0xffb648, 0.4], [0.5, 0xfff0c0, 0.3]].map(([tam, color, alfa], i) => ({ tam, alfa, malla: o.mundo.addMesh(e.x, y + 0.08 + i * 0.03, e.y, 'mancha').setRotation(PI / 2, 0, 0).setTint(color).setLighting(false).setDoubleSided().setBlendMode('ADD') }));
  let pego = false;
  o.efecto(dura, [...haces, ...pisos].map((p) => p.malla), (t) => {
    const s = t * dura;
    const abre = max(0.03, apertura({ desde: 0, hasta: dura }, s));
    haces.forEach(({ ancho, alfa, malla }, i) => malla.setSize(max(0.25, radio * ancho * abre), ALTO).setAlpha(alfa * (0.88 + sin(s * (2.3 + i * 1.7)) * 0.12)));
    pisos.forEach(({ tam, alfa, malla }, i) => malla.setScale(radio * tam * abre, radio * tam * abre, 0.02).setAlpha(alfa * (0.85 + sin(s * 4 + i * 2) * 0.15)));
    if (s < 0.28 || pego) return;
    pego = true;
    quemar(o, e.x, e.y, radio * 1.8, dura);
    o.onda(e.x, e.y, radio, 0xffe0a0, 0.7); o.onda(e.x, e.y, radio * 1.7, 0xffb050, 1);
    o.polvos.claro.explode(70, e.x, y + 0.5, e.y); o.polvos.fuego.explode(50, e.x, y + 0.4, e.y);
    fogonazo(o, e.x, y + 3, e.y, 0xffd890, 3, radio * 4, dura);
    o.sacude = max(o.sacude, 1.4 - hypot(o.aca.x - e.x, o.aca.y - e.y) * 0.05);
  });
}

/** El manantial, visto desde el piso: el agua se abre en el suelo y crece el jardín alrededor. */
export function brotaManantial(o, e, { radio, dura }) {
  const y = o.terreno.piso(e.x, e.y);
  const zona = { x: e.x, y: e.y, radio, desde: 0, hasta: dura };
  plantas(o.textures);
  mancha3D(o);
  const aguas = [[0.95, 0x4f9a48, 0.35], [0.56, 0x2fb8a4, 0.6], [0.3, 0xa8ffe0, 0.45]].map(([tam, color, alfa], i) => ({ tam, alfa, malla: o.mundo.addMesh(e.x, y + 0.06 + i * 0.03, e.y, 'mancha').setRotation(PI / 2, 0, 0).setTint(color).setAlpha(alfa).setLighting(false).setDoubleSided().setBlendMode(i ? 'ADD' : 'NORMAL') }));
  const verdes = jardin(zona).map((p) => ({ ...p, malla: o.mundo.addBillboard(e.x + p.x, o.terreno.piso(e.x + p.x, e.y + p.y), e.y + p.y, p.que).setLighting(false) }));
  let gota = 0;
  o.onda(e.x, e.y, radio * 1.2, 0x9dffb0, 1);
  fogonazo(o, e.x, y + 2, e.y, 0x9dffc0, 2, radio * 3, dura);
  o.efecto(dura, [...aguas.map((a) => a.malla), ...verdes.map((p) => p.malla)], (t) => {
    const s = t * dura;
    const crece = max(0.02, crecida(zona, s));
    for (const { tam, alfa, malla } of aguas) malla.setScale(radio * tam * crece, radio * tam * crece, 0.02).setAlpha(alfa * (0.85 + sin(s * 3 + tam * 9) * 0.15));
    for (const p of verdes) { const k = max(0.01, min(1, (s - p.nace) / 0.5) * min(1, (dura - s) / 0.8)); p.malla.setSize(p.tam * k * 1.2, p.tam * k * 1.2); }
    if (s < gota) return;
    gota = s + 0.12;
    o.polvos.claro.explode(3, e.x, y + 0.6, e.y);
  });
}
