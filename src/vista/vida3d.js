// La vida de cada lugar con los ojos del héroe: lo que pasa alrededor (vida.js), el color del aire y lo que flota en él.
import { fijo } from './base.js';
import { Malla } from './malla.js';

const { sin, cos, PI, abs, min, max } = Math;
const asoma = (t, borde = 0.15) => min(1, t / borde, (1 - t) / borde);

/** Color de la niebla y de la luz general en cada zona, de noche. */
export const TONO_AIRE = {
  pradera: [0x060a0e, 0x1e2634], bosque: [0x080708, 0x262328], montania: [0x0c1018, 0x262f44], pantano: [0x060e0d, 0x1a2d2c], desierto: [0x120c09, 0x342928], abismo: [0x0c060d, 0x2a1d30],
};

// Lo que flota alrededor del héroe. `alto`: a qué altura nace.
const POLVO = {
  pradera: { alto: 0.9, frequency: 95, lifespan: { min: 2500, max: 5000 }, speed: { min: 0.1, max: 0.45 }, spread: 180, zone: { x: 18, y: 1.1, z: 18 }, size: { start: 0.17, end: 0.05 }, alpha: { start: 0.95, end: 0 }, tint: { start: 0xf0ffa0, end: 0x9adf5a }, blendMode: 'ADD', maxParticles: 60 },
  bosque: { alto: 4.2, textura: 'hoja-3d', frequency: 105, lifespan: { min: 4000, max: 6500 }, direction: { x: 0.35, y: -1, z: 0.15 }, speed: { min: 0.5, max: 1.1 }, spread: 28, zone: { x: 20, y: 1, z: 20 }, size: { start: 0.2, end: 0.16 }, alpha: { start: 1, end: 0.4 }, tint: { start: 0xd08a3c, end: 0x8a4a22 }, rotation: { min: 0, max: 6.28 }, spin: { min: -2.5, max: 2.5 }, maxParticles: 70 },
  montania: { alto: 5, frequency: 13, lifespan: { min: 3500, max: 5500 }, direction: { x: -0.4, y: -1, z: 0.1 }, speed: { min: 0.8, max: 1.6 }, spread: 16, zone: { x: 22, y: 2, z: 22 }, size: { start: 0.17, end: 0.11 }, alpha: { start: 0.9, end: 0.2 }, tint: { start: 0xffffff, end: 0xcfe0ff }, maxParticles: 340 },
  pantano: { alto: 0.5, frequency: 330, lifespan: { min: 5000, max: 8000 }, speed: { min: 0.1, max: 0.35 }, direction: { x: 1, y: 0.05, z: 0.3 }, spread: 60, zone: { x: 22, y: 0.35, z: 22 }, size: { start: 2.4, end: 4.2 }, alpha: { start: 0.2, end: 0 }, tint: { start: 0x8fc8ac, end: 0x5f8f80 }, maxParticles: 26 },
  desierto: { alto: 1.1, textura: 'veta-3d', frequency: 6, lifespan: { min: 900, max: 1700 }, direction: { x: 1, y: 0.03, z: 0.25 }, speed: { min: 6, max: 11 }, spread: 5, zone: { x: 24, y: 1.5, z: 24 }, size: { start: 0.03, end: 0.022 }, alpha: { start: 0.6, end: 0 }, tint: { start: 0xd8b07a, end: 0x94703f }, maxParticles: 240 },
  abismo: { alto: 0.3, frequency: 55, lifespan: { min: 2000, max: 4000 }, direction: { x: 0, y: 1, z: 0 }, speed: { min: 0.4, max: 1.1 }, spread: 25, zone: { x: 18, y: 0.4, z: 18 }, size: { start: 0.2, end: 0.03 }, alpha: { start: 1, end: 0 }, tint: { start: 0xd8a0ff, end: 0x6a2aff }, blendMode: 'ADD', maxParticles: 75 },
};

/** El polvo de la zona donde está el héroe. Al cambiar de zona, el anterior termina de caer solo. */
export class Polvo3D {
  constructor(mundo) {
    this.mundo = mundo;
    this.nubes = new Map();
  }

  avanzar(zona, x, y, z) {
    if (zona && !this.nubes.has(zona)) {
      const { alto, textura = 'luz', ...como } = POLVO[zona];
      this.nubes.set(zona, this.mundo.addParticles(x, alto, z, textura, como));
    }
    for (const [de, nube] of this.nubes) {
      nube.emitting = de === zona;
      if (nube.emitting) nube.setPosition(x, POLVO[de].alto + y, z);
    }
  }
}

/** Una hoja y una veta de arena: se hacen una sola vez. */
export function pintarMotas(texturas) {
  pintarQuemado(texturas);
  if (texturas.exists('hoja-3d')) return;
  const veta = texturas.createCanvas('veta-3d', 128, 8);
  const v = veta.getContext();
  const g = v.createLinearGradient(0, 0, 128, 0);
  for (const [t, a] of [[0, 0], [0.75, 0.8], [0.95, 1], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`);
  v.fillStyle = g;
  v.fillRect(0, 3, 128, 2);
  veta.refresh();
  const lienzo = texturas.createCanvas('hoja-3d', 32, 32);
  const c = lienzo.getContext();
  c.fillStyle = '#fff';
  c.beginPath(); c.moveTo(2, 16); c.quadraticCurveTo(16, 0, 30, 16); c.quadraticCurveTo(16, 32, 2, 16); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(3, 16); c.lineTo(29, 16); c.stroke();
  lienzo.refresh();
}

/** La mancha negra que deja lo que quema, y las grietas al rojo que se van enfriando. */
function pintarQuemado(texturas) {
  if (texturas.exists('quemado-3d')) return;
  const quemado = texturas.createCanvas('quemado-3d', 256, 256);
  const q = quemado.getContext();
  for (let i = 0; i < 46; i++) {
    const [a, d, r] = [fijo(i, 1, 90) * 6.283, fijo(i, 2, 90) ** 0.8 * 78, 22 + fijo(i, 3, 90) * 34];
    const [x, y] = [128 + cos(a) * d, 128 + sin(a) * d];
    const g = q.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(8,6,5,.5)'); g.addColorStop(1, 'rgba(8,6,5,0)');
    q.fillStyle = g;
    q.fillRect(x - r, y - r, r * 2, r * 2);
  }
  quemado.refresh();
  const grietas = texturas.createCanvas('grietas-3d', 256, 256);
  const k = grietas.getContext();
  k.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    let [x, y, a] = [128, 128, (i / 13) * 6.283 + fijo(i, 4, 90)];
    for (let n = 0; n < 6; n++) {
      a += (fijo(i, n, 91) - 0.5) * 1.1;
      const l = 9 + fijo(i, n, 92) * 16;
      k.strokeStyle = `rgba(255,255,255,${0.9 - n * 0.14})`; k.lineWidth = 5 - n * 0.7;
      k.beginPath(); k.moveTo(x, y); x += cos(a) * l; y += sin(a) * l; k.lineTo(x, y); k.stroke();
    }
  }
  grietas.refresh();
}

// ---------- Lo que pasa ----------
const FORMAS = {
  ala(m) { for (const y of [-5, 5]) { m.tri([0.09, 0, 0], [-0.09, 0, 0], [-0.05, 0.02, 0.34], '#ffffff', [0, y, 0]); m.tri([0.09, 0, 0], [0.05, 0.02, 0.24], [-0.05, 0.02, 0.34], '#ffffff', [0, y, 0]); } },
  cuerpoAve(m) { m.bola(0, 0, 0, 0.075, '#ffffff', 7, 0.8); m.viga([-0.05, 0, 0], [-0.24, 0.01, 0], 0.09, '#ffffff', 0.03); m.viga([0.06, 0.01, 0], [0.17, 0, 0], 0.05, '#ffffff', 0.004); },
  bicho(m) { m.bola(0, 0.16, 0, 0.13, '#5a4634', 9, 0.85); m.bola(-0.1, 0.17, 0, 0.12, '#5a4634', 8); m.bola(0.16, 0.24, 0, 0.085, '#6a543e', 8); for (const l of [-1, 1]) { m.viga([0.13, 0.3, l * 0.035], [0.07, 0.46, l * 0.06], 0.05, '#6a543e', 0.012); m.bola(0.22, 0.26, l * 0.05, 0.014, '#0c0806', 6); } m.bola(-0.23, 0.2, 0, 0.055, '#e8dcc4', 7); for (const x of [-0.12, 0.1]) m.viga([x, 0.1, 0], [x + 0.02, 0, 0], 0.09, '#4a382a', 0.05); },
  rana(m) { m.bola(0, 0.07, 0, 0.09, '#6fae48', 9, 0.75); m.bola(0.07, 0.11, 0, 0.06, '#7fbe52', 8, 0.8); for (const l of [-1, 1]) { m.bola(0.09, 0.16, l * 0.035, 0.022, '#f0e87a', 6); m.viga([-0.05, 0.05, l * 0.07], [-0.2, 0.0, l * 0.11], 0.045, '#5f9a3f', 0.02); } },
  mata(m) { for (let i = 0; i < 26; i++) { const [a, b, c] = [fijo(i, 1) * 6.28, fijo(i, 2) * 6.28, fijo(i, 3) * 6.28]; const p = (g) => [cos(g) * cos(a) * 0.3, sin(g) * 0.3 * cos(c * 0.2), cos(g) * sin(a) * 0.3]; for (let k = 0; k < 3; k++) m.viga(p(b + k * 0.55), p(b + (k + 1) * 0.55), 0.02, i % 2 ? '#a88050' : '#7d5c36'); } },
  arbusto(m) { for (const [x, y, z, r, c] of [[0, 0.24, 0, 0.27, '#35502b'], [-0.2, 0.17, 0.12, 0.2, '#2c4224'], [0.19, 0.18, -0.1, 0.21, '#3d5a30'], [0.02, 0.15, 0.22, 0.17, '#2c4224']]) m.bola(x, y, z, r, c, 6, 0.95); },
  llama(m) { m.cristal(0, 0, 0, 0.17, 1, '#ffffff'); },
  silueta(m) { m.tronco(0, 0, 0, 0.3, 0.2, 1.5, '#ffffff', 10); m.bola(0, 1.55, 0, 0.27, '#ffffff', 10, 0.55); m.bola(0, 1.95, 0, 0.17, '#ffffff', 10, 1.3); for (const l of [-1, 1]) m.viga([0, 1.55, l * 0.24], [0.06, 0.45, l * 0.36], 0.09, '#ffffff', 0.05); },
};

const pieza = (o, que, textura = 'materia-3d') => {
  const clave = `vida-${que}`;
  if (!o.modelos.has(clave)) { const m = new Malla(); FORMAS[que](m); o.modelos.set(clave, m.crear(o.mundo, clave)); }
  return o.mundo.addMesh(0, 0, 0, o.modelos.get(clave), textura);
};
/** Un ave o una mariposa: cuerpo y dos alas en su caja. */
function volador(o, tinte, tam, cuerpo = true) {
  const caja = o.mundo.addContainer(0, 0, 0).setScale(tam, tam, tam);
  const alas = [1, -1].map((l) => pieza(o, 'ala').setScale(1, 1, l).setTint(tinte).setDoubleSided());
  caja.add([...alas, ...(cuerpo ? [pieza(o, 'cuerpoAve').setTint(tinte)] : [])]);
  return { caja, bate: (a) => alas.forEach((m, i) => { m.rotationX = (i ? 1 : -1) * a; }) };
}
const luz = (o, tinte, tam) => o.mundo.addBillboard(0, 0, 0, 'luz').setOrigin(0.5, 0.5).setUpright(false).setSize(tam, tam).setTint(tinte).setLighting(false).setBlendMode('ADD');

/** Cada uno arma sus mallas y devuelve cómo están en el momento `t`, de 0 a 1. `o`: la vista (ojos.js). */
const PASA = {
  mariposas(o, s) {
    const v = [0xe8c27a, 0xd99aa6, 0x9bbfd6].map((c) => volador(o, c, 0.42, false));
    return [v.map((k) => k.caja), (t) => v.forEach(({ caja, bate }, i) => {
      const r = t * s.dura; const k = s.semilla + i * 7;
      caja.setPosition(s.x + sin(r * 0.9 + k) * 0.8, 0.75 + sin(r * 1.7 + k) * 0.25 + (1 - asoma(t)) * 1.6, s.y + cos(r * 1.1 + k) * 0.8).setRotation(0, r * 0.8 + k, 0);
      bate(0.2 + abs(sin(r * 13 + i)) * 1.2);
    })];
  },
  bandada(o, s) {
    const v = Array.from({ length: 7 }, () => volador(o, 0x3a4256, 1.6));
    const [dx, dy] = [cos(s.giro), sin(s.giro)];
    return [v.map((k) => k.caja), (t) => v.forEach(({ caja, bate }, i) => {
      const [fila, lado] = [Math.ceil(i / 2), i % 2 ? 1 : -1];
      const va = (t - 0.5) * 46 - fila * 0.95;
      caja.setPosition(s.x + dx * va - dy * lado * fila * 0.8, 8.5 + sin(t * 20 + i) * 0.15, s.y + dy * va + dx * lado * fila * 0.8).setRotation(0, -s.giro, 0);
      bate(sin(t * s.dura * 8 + i * 0.5) * 0.7 + 0.1);
    })];
  },
  pajaros(o, s) {
    const v = Array.from({ length: 8 }, () => volador(o, 0x6a4a3c, 0.95));
    o.polvos.hojas.explode(14, s.x, 1.6, s.y);
    return [v.map((k) => k.caja), (t) => v.forEach(({ caja, bate }, i) => {
      const sale = max(0, t - fijo(s.semilla, i) * 0.15);
      const a = s.giro + (fijo(i, s.semilla) - 0.5) * 1.5;
      const lejos = sale * (11 + fijo(i, 3, s.semilla) * 9);
      caja.setVisible(sale > 0).setPosition(s.x + cos(a) * lejos, 1.5 + sale * 9 + sin(sale * 12 + i) * 0.2, s.y + sin(a) * lejos).setRotation(0, -a, 0.35);
      bate(sin(t * s.dura * 19 + i * 2) * 0.95);
    })];
  },
  arbusto(o, s) {
    const piso = o.terreno.piso(s.x, s.y);
    const mata = pieza(o, 'arbusto').setPosition(s.x, piso, s.y);
    const ojos = o.mundo.addBillboard(s.x, 0, s.y, 'mirada-3d').setSize(0.26, 0.13).setLighting(false).setTransparent().setTint(0xffd86a);
    let hojas = 0;
    return [[mata, ojos], (t) => {
      const r = t * s.dura; const tiembla = asoma(t) * (sin(r * 5) > -0.2 ? 1 : 0.1);
      mata.setRotation(sin(r * 31) * 0.09 * tiembla, 0, cos(r * 27) * 0.09 * tiembla).setScale(1, min(1, asoma(t, 0.08)), 1);
      const { x, y } = o.aca; const d = Math.hypot(x - s.x, y - s.y) || 1;
      ojos.setVisible(t > 0.3 && t < 0.8 && r % 1.1 > 0.12).setPosition(s.x + ((x - s.x) / d) * 0.36, piso + 0.25, s.y + ((y - s.y) / d) * 0.36);
      if (r > hojas) { hojas += 0.4; o.polvos.hojas.explode(4, s.x, 0.5, s.y); }
    }];
  },
  bicho(o, s) {
    const m = pieza(o, 'bicho').setRotation(0, -s.giro, 0);
    return [[m], (t) => { const va = (t - 0.5) * 6; const salto = abs(sin(t * s.dura * 12)); const [px, pz] = [s.x + cos(s.giro) * va, s.y + sin(s.giro) * va]; m.setPosition(px, o.terreno.piso(px, pz) + salto * 0.16 - (1 - asoma(t, 0.1)) * 0.5, pz).setRotation(0, -s.giro, 0.2 - salto * 0.3); }];
  },
  derrumbe(o, s) {
    const alto = max(0.8, o.terreno.alto(s.x, s.y) * 0.75);
    const [dx, dy] = [cos(s.giro), sin(s.giro)];
    const piedras = Array.from({ length: 9 }, (_, i) => { const r = 0.09 + fijo(i, 5, s.semilla) * 0.2; return o.mundo.addMesh(0, 0, 0, 'sphere6flat', 'materia-3d').setScale(r * 2, r * 1.6, r * 1.9).setTint(i % 2 ? 0x8f97a4 : 0x6b727e); });
    let polvo = 0;
    return [piedras, (t) => {
      piedras.forEach((m, i) => {
        const k = min(1, max(0, t * 2 - i * 0.1));
        const lejos = 0.35 + k * (0.8 + fijo(i, s.semilla) * 1.1);
        // Rebota en la ladera y después en el piso, cada vez más bajo.
        const y = k < 0.55 ? alto * (1 - (k / 0.55) ** 2) + abs(sin(k * 17)) * 0.12 : abs(sin(((k - 0.55) / 0.45) * PI * 2)) * 0.3 * (1 - k) / 0.45;
        m.setVisible(k > 0).setPosition(s.x + dx * lejos + dy * (fijo(s.semilla, i, 2) - 0.5) * 1.1, y + 0.08 - max(0, t - 0.88) * 3, s.y + dy * lejos + dx * (fijo(s.semilla, i, 4) - 0.5) * 1.1).setRotation(k * 9 + i, k * 5, i);
      });
      if (t > 0.22 + polvo * 0.09 && polvo < 4) {
        o.polvos.tierra.explode(9, s.x + dx, 0.2, s.y + dy);
        if (!polvo++) { const d = Math.hypot(o.aca.x - s.x, o.aca.y - s.y); o.sacude = max(o.sacude, 0.75 - d * 0.06); } // de cerca, tiembla el piso
      }
    }];
  },
  burbujas(o, s) {
    const b = Array.from({ length: 5 }, () => o.mundo.addSphere(0, 0, 0, 0.1, null, null, 8).setTint(0xa8e0b8).setTransparent().setAlpha(0.6));
    const rompio = b.map(() => 0);
    return [b, (t) => b.forEach((m, i) => {
      const n = t * s.dura * 0.8 + i * 0.23; const k = n % 1;
      const [x, y] = [s.x + (fijo(s.semilla, i) - 0.5) * 0.7, s.y + (fijo(i, s.semilla) - 0.5) * 0.7];
      m.setVisible(k < 0.7).setPosition(x, 0.03 + k * 0.05, y).setScale(k * 1.6, k * 1.6, k * 1.6);
      if (k > 0.7 && rompio[i] <= n - 0.7) { rompio[i] = Math.floor(n) + 1; o.onda(x, y, 0.35, 0x9fd0b0, 0.5); }
    })];
  },
  rana(o, s) {
    const m = pieza(o, 'rana').setRotation(0, -s.giro, 0);
    o.onda(s.x, s.y, 0.5, 0x8fc0b8, 0.6);
    let cayo = false;
    return [[m], (t) => {
      const [x, y] = [s.x + cos(s.giro) * t * 1.1, s.y + sin(s.giro) * t * 1.1];
      m.setPosition(x, sin(t * PI) * 0.7 - 0.02, y).setRotation(0, -s.giro, 0.6 - t * 1.2);
      if (t > 0.93 && !cayo) { cayo = true; o.onda(x, y, 0.7, 0x8fc0b8, 0.7); }
    }];
  },
  fatuo(o, s) {
    const tinte = s.semilla % 3 ? 0x7fffc0 : 0xa0d8ff;
    const [halo, centro] = [luz(o, tinte, 1.3), luz(o, 0xffffff, 0.3)];
    return [[halo, centro], (t) => {
      const r = t * s.dura;
      const p = [s.x + sin(r * 0.7 + s.semilla) * 1.1, 0.8 + sin(r * 1.1) * 0.35, s.y + cos(r * 0.6 + s.semilla) * 1.1];
      halo.setPosition(...p).setAlpha(asoma(t) * (0.5 + sin(r * 6) * 0.15)); centro.setPosition(...p).setAlpha(asoma(t));
    }];
  },
  // La arena pasa por encima del héroe y le golpea la cara: por eso va hacia donde está él.
  rafaga(o, s) {
    const { x, y } = o.aca; const a = s.giro;
    const [dx, dy] = [cos(a), sin(a)];
    for (const p of [o.polvos.arena, o.polvos.bruma]) Object.assign(p.direction, { x: dx, y: 0.04, z: dy });
    let falta = 0;
    return [[], (t) => {
      if (t < falta) return;
      falta = t + 0.035;
      const va = -9 + min(1, t * 1.6) * 9;
      for (const l of [-3.5, 0, 3.5]) o.polvos.arena.explode(8, x + dx * va - dy * l, max(0.9, o.aca.alto - 0.2), y + dy * va + dx * l);
      o.polvos.bruma.explode(2, x + dx * va, max(0.7, o.aca.alto - 0.4), y + dy * va);
      if (t > 0.35 && t < 0.8) o.sacude = max(o.sacude, 0.42);
    }];
  },
  remolino(o, s) {
    const motas = Array.from({ length: 24 }, (_, i) => o.mundo.addBillboard(0, 0, 0, 'luz').setOrigin(0.5, 0.5).setUpright(false).setTint(i % 2 ? 0xd8b07a : 0x9a7444).setLighting(false).setTransparent());
    return [motas, (t) => {
      const r = t * s.dura;
      const [x, y] = [s.x + cos(s.giro) * (t - 0.5) * 6 + sin(r * 1.3) * 0.4, s.y + sin(s.giro) * (t - 0.5) * 6];
      motas.forEach((m, i) => { const h = i / 24; const ancho = 0.12 + h * 0.75; const a = r * (9 - h * 3) + i * 2.4; const g = 0.45 + h * 0.75; m.setPosition(x + cos(a) * ancho + sin(r * 3 + h * 4) * h * 0.3, 0.12 + h * 2.9, y + sin(a) * ancho).setSize(g, g).setAlpha(asoma(t) * (0.75 - h * 0.35)); });
    }];
  },
  rodadora(o, s) {
    const m = pieza(o, 'mata');
    const sombra = o.mundo.addDecal(s.x, 0.014, s.y, 0, 1, 0, 0.8, 'sombra-3d');
    return [[m, sombra], (t) => { const va = (t - 0.5) * 10; const salto = abs(sin(t * s.dura * 3.6)) * 0.45; const k = asoma(t, 0.06); const piso = o.terreno.piso(s.x + va, s.y + va * 0.2); m.setPosition(s.x + va, piso + 0.3 + salto, s.y + va * 0.2).setRotation(0, -0.2, -va * 2.6).setScale(k, k, k); sombra.setPosition(s.x + va, piso + 0.035, s.y + va * 0.2); }];
  },
  llamarada(o, s) {
    const m = pieza(o, 'llama', undefined).setPosition(s.x, o.terreno.piso(s.x, s.y), s.y).setTint(0xa060ff).setLighting(false).setGlow(1);
    const halo = luz(o, 0x8a4cff, 2.4).setPosition(s.x, 0.7, s.y);
    let soplo = 0;
    return [[m, halo], (t) => {
      const k = sin(min(1, t * 1.15) * PI);
      m.setScale(0.5 + k * 0.7 + sin(t * 60) * 0.08, max(0.01, k * 1.9), 0.5 + k * 0.7).setRotation(0, t * 5, 0); halo.setAlpha(max(0, k) * 0.7);
      if (t > soplo && t < 0.75) { soplo += 0.08; o.polvos.sombra.explode(5, s.x, 0.4 + k, s.y); }
    }];
  },
  miradas(o, s) {
    const v = Array.from({ length: 5 }, (_, i) => o.mundo.addBillboard(s.x + (fijo(s.semilla, i) - 0.5) * 2.6, 0.4 + fijo(i, 2, s.semilla) * 1.5, s.y + (fijo(i, s.semilla) - 0.5) * 2.6, 'mirada-3d').setLighting(false).setTransparent().setTint(0xd48cff));
    return [v, (t) => v.forEach((m, i) => { const abre = min(1, max(0, asoma(t, 0.2) * 2 - i * 0.2)) * ((t * s.dura + i * 0.7) % 1.9 < 0.12 ? 0.1 : 1); m.setVisible(abre > 0.02).setSize(0.4, 0.2 * abre); })];
  },
};

PASA.silueta = (o, s) => {
  const piso = o.terreno.piso(s.x, s.y);
  const m = pieza(o, 'silueta').setPosition(s.x, piso, s.y).setTint(0x05070f).setLighting(false).setTransparent();
  const ojos = o.mundo.addBillboard(s.x, 0, s.y, 'mirada-3d').setSize(0.34, 0.15).setLighting(false).setTransparent().setTint(0xffffff);
  return [[m, ojos], () => {
    const alfa = max(0, asoma(s.edad / s.dura, 0.09)); // la edad la lleva vida.js: si el héroe se acerca, se va antes
    const [dx, dy] = [o.aca.x - s.x, o.aca.y - s.y]; const d = Math.hypot(dx, dy) || 1;
    m.setAlpha(alfa).setVisible(alfa > 0.02).setRotation(0, -Math.atan2(dy, dx), 0);
    ojos.setAlpha(alfa).setVisible(alfa > 0.3 && s.edad % 3.7 > 0.14).setPosition(s.x + (dx / d) * 0.24, piso + 1.93, s.y + (dy / d) * 0.24);
  }];
};

export function vivir3D(o, s) {
  const [mallas, paso] = PASA[s.que](o, s);
  o.efecto(s.dura, mallas, paso);
}
