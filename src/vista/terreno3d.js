// El terreno para la vista con los ojos del héroe: piso, montes, agua y adornos, en parcelas que se prenden y apagan.
import { dentro } from '../reglas/estado.js';
import { biomaEn } from '../reglas/mundo.js';
import { BIOMA_COLOR, fijo } from './base.js';
import { Malla, tono } from './malla.js';
import { ADORNOS_3D } from './modelos3d.js';
import { ruido, trazarCaminos } from './suelo.js';

const LLENA = 60000 * 3; // números que entran en una pieza: tres por vértice
const PLANTAS = 14; // hasta dónde se ven pastos y árboles secos, contando desde el borde de cada parcela
const TROZO = 16; // casillas por lado de cada parcela
const BIOMA_ROCA = { pradera: 0x7d867b, bosque: 0x75695a, montania: 0x808793, pantano: 0x5f7a70, abismo: 0x5c4c6c };
const TIERRA = [104, 86, 62];
const ARRIBA = [[0, 1, 0], [0, 1, 0], [0, 1, 0]];
const rgb = ([r, g, b]) => (Math.min(255, Math.round(r)) << 16) | (Math.min(255, Math.round(g)) << 8) | Math.min(255, Math.round(b));

export class Terreno3D {
  constructor(mundo, texturas, estado) {
    this.mundo = mundo;
    if (!texturas.exists('pasto-3d')) crearTexturas(texturas);
    const { lado } = estado;
    this.colores = coloresDelPiso(estado);
    const ocupadas = new Set([...estado.yacimientos, ...estado.hallazgos, ...estado.hogueras, estado.nucleo].map((v) => v.y * lado + v.x));
    const n = Math.ceil(lado / TROZO);
    // Las parcelas se arman recién cuando hacen falta: así entrar a esta vista es rápido.
    this.trozos = Array.from({ length: n * n }, (_, k) => ({ i: k % n, j: Math.floor(k / n), x: ((k % n) + 0.5) * TROZO, y: (Math.floor(k / n) + 0.5) * TROZO, formas: null, suelo: null, plantas: null, agua: null }));
    this.estado = estado;
    this.ocupadas = ocupadas;
  }

  /** Deja puestas solo las parcelas que están cerca, y las plantas más cerca todavía. El motor procesa todo lo que existe, se vea o no: por eso se sacan. */
  mostrar(x, y, lejos) {
    for (const t of this.trozos) {
      const d = Math.hypot(t.x - x, t.y - y) - TROZO * 0.71;
      if (!t.formas && d < 0) this.terminar(t); // la que está pisando no puede esperar
      if (!t.formas) continue;
      for (const que of ['suelo', 'plantas', 'agua']) {
        const cerca = d < (que === 'plantas' ? PLANTAS : lejos);
        if (cerca === Boolean(t[que])) continue;
        if (cerca) t[que] = t.formas[que].map(([clave, textura]) => this.mundo.addMesh(t.x, 0, t.y, clave, textura).setTextureRepeat(1).setReflection(que === 'agua' ? 0.4 : 0));
        else { for (const m of t[que]) m.destroy(); t[que] = null; }
      }
    }
  }

  /**
   * Arma un poco de la parcela que más falta hace, y nada más: así caminar no da tirones. `milis`: cuánto puede tardar.
   * Devuelve si terminó alguna.
   */
  preparar(x, y, lejos, milis) {
    const hasta = performance.now() + milis;
    let listas = false;
    while (performance.now() < hasta) {
      const falta = (t) => !t.formas && Math.hypot(t.x - x, t.y - y) < lejos + TROZO * 1.7;
      if (!this.enObra || !falta(this.enObra.t)) {
        const t = this.trozos.filter(falta).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        if (!t) return listas;
        this.enObra = { t, pasos: this.armar(t) };
      }
      if (this.enObra.pasos.next().done) { this.enObra = null; listas = true; }
    }
    return listas;
  }

  terminar(t) {
    const pasos = this.enObra?.t === t ? this.enObra.pasos : this.armar(t);
    while (!pasos.next().done);
    if (this.enObra?.t === t) this.enObra = null;
  }

  /** El agua corre despacio. */
  correr(reloj) {
    for (const t of this.trozos) for (const m of t.agua ?? []) m.setTextureScroll(reloj * 0.03, Math.sin(reloj * 0.4) * 0.05);
  }

  /** Arma las formas de una parcela, de a una fila por vez. */
  * armar(t) {
    const { estado } = this;
    const { lado, terreno } = estado;
    const [piso, agua, montes] = [new Malla(), new Malla(), new Malla()];
    const tierras = [new Malla()]; // el motor no acepta piezas muy grandes: si una se llena, sigue en otra
    for (let y = t.j * TROZO; y < Math.min(lado, (t.j + 1) * TROZO); y++) {
      yield;
      for (let x = t.i * TROZO; x < Math.min(lado, (t.i + 1) * TROZO); x++) {
        const que = terreno[y * lado + x];
        if (tierras.at(-1).v.length > LLENA) tierras.push(new Malla());
        const tierra = tierras.at(-1);
        if (que === 1) { if (!estado.recorrido || estado.recorrido[y * lado + x] >= 0) monte(montes, estado, x, y); continue; }
        const [a, b, c, d] = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        const hondo = que === 2 ? -0.05 : 0;
        const p = ([u, v]) => [u - 0.5, hondo, v - 0.5];
        const k = ([u, v]) => this.colores[v * (lado + 1) + u];
        piso.tri(p(a), p(b), p(c), [k(a), k(b), k(c)], [x, -9, y], ARRIBA);
        piso.tri(p(a), p(c), p(d), [k(a), k(c), k(d)], [x, -9, y], ARRIBA);
        if (que === 2) {
          const orilla = [a, b, c, d].map(([u, v]) => (tocaTierra(estado, u, v) ? 0x4d8a8c : 0x1f5262));
          const q = ([u, v]) => [u - 0.5, 0.035, v - 0.5];
          agua.tri(q(a), q(b), q(c), [orilla[0], orilla[1], orilla[2]], [x, -9, y], ARRIBA);
          agua.tri(q(a), q(c), q(d), [orilla[0], orilla[2], orilla[3]], [x, -9, y], ARRIBA);
        } else if (!this.ocupadas.has(y * lado + x)) {
          const tupido = ruido(x / 5, y / 5, 77); // las mismas zonas tupidas que se ven desde arriba
          const lista = ADORNOS_3D[biomaEn(estado, x, y)];
          for (let n = 0; n < 2; n++) if (fijo(x, y, 2 + n * 7) < 0.1 + tupido * 0.42) lista[Math.floor(fijo(x, y, 3 + n * 7) * lista.length)](tierra, x + (fijo(x, y, 5 + n) - 0.5) * 0.85, y + (fijo(x, y, 6 + n * 5) - 0.5) * 0.85, 0.7 + fijo(x, y, 4 + n * 3) * 0.6);
        }
      }
    }
    const desde = [t.x, 0, t.y];
    const forma = (malla, que, textura, mas) => { const clave = malla.crear(this.mundo, `${que}-${t.i}-${t.j}`, { desde, ...mas }); return clave ? [[clave, textura]] : []; };
    const suelo = [...forma(piso, 'piso', 'pasto-3d'), ...forma(montes, 'monte', 'materia-3d', { apoya: true })];
    const plantas = [];
    for (const [k, tierra] of tierras.entries()) { yield; plantas.push(...forma(tierra, `plantas${k}`, 'materia-3d', { apoya: true })); }
    t.formas = { suelo, plantas, agua: forma(agua, 'agua', 'agua-3d') };
  }
}

const tocaTierra = ({ terreno, lado }, u, v) => [[u, v], [u - 1, v], [u, v - 1], [u - 1, v - 1]].some(([a, b]) => a >= 0 && b >= 0 && a < lado && b < lado && terreno[b * lado + a] !== 2);

/** Un color por esquina de casilla: el de su región, con manchas, los caminos viejos y la sombra al pie de los montes. */
function coloresDelPiso(estado) {
  const { lado, terreno } = estado;
  const n = lado + 1;
  const camino = new Float32Array(n * n);
  if (!estado.huella) for (const puntos of trazarCaminos(estado)) for (const p of puntos) {
    const [cx, cy] = [Math.round(p.x + 0.5), Math.round(p.y + 0.5)];
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (x >= 0 && y >= 0 && x < n && y < n) camino[y * n + x] = Math.max(camino[y * n + x], (p.roto ? 0.4 : 0.85) * (1 - Math.hypot(x - p.x - 0.5, y - p.y - 0.5) / 1.8));
  }
  for (const v of [estado.nucleo, ...estado.hogueras]) for (let y = v.y - 3; y <= v.y + 4; y++) for (let x = v.x - 3; x <= v.x + 4; x++) if (x >= 0 && y >= 0 && x < n && y < n) camino[y * n + x] = Math.max(camino[y * n + x], 1 - Math.hypot(x - v.x - 0.5, y - v.y - 0.5) / 4);
  const salida = new Uint32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const suma = [0, 0, 0];
    let montes = 0;
    for (const [a, b] of [[x, y], [x - 1, y], [x, y - 1], [x - 1, y - 1]]) {
      const [u, v] = [Math.max(0, Math.min(lado - 1, a)), Math.max(0, Math.min(lado - 1, b))];
      BIOMA_COLOR[biomaEn(estado, u, v)].forEach((k, i) => { suma[i] += k / 4; });
      if (terreno[v * lado + u] === 1) montes++;
    }
    const f = (1.15 + ruido(x / 3, y / 3, 33) * 0.55 + fijo(x, y, 40) * 0.12) * (montes ? 0.62 : 1);
    const c = Math.max(0, camino[y * n + x]);
    salida[y * n + x] = rgb(suma.map((k, i) => (k * (1 - c) + TIERRA[i] * c) * f));
  }
  return salida;
}

/** Una casilla de monte: paredes de roca en estratos donde da al aire, para que tapen la vista, y un pico claro en el medio. */
function monte(m, estado, x, y) {
  const es = (a, b) => !dentro(estado, a, b) || estado.terreno[b * estado.lado + a] === 1;
  // Las esquinas se calculan por punto del mapa, así las casillas vecinas coinciden.
  const alto = (a, b) => (es(a - 1, b - 1) && es(a, b - 1) && es(a - 1, b) && es(a, b) ? 1.9 : 1.25) + fijo(a, b, 80) * 0.75;
  const corre = (a, b, s) => (fijo(a, b, s) - 0.5) * 0.24;
  const punto = (a, b) => [a - 0.5 + corre(a, b, 81), alto(a, b), b - 0.5 + corre(a, b, 82)];
  const roca = tono(BIOMA_ROCA[biomaEn(estado, x, y)], 0.85 + fijo(x, y, 83) * 0.3);
  const e = [punto(x, y), punto(x + 1, y), punto(x + 1, y + 1), punto(x, y + 1)];
  const pico = [x + corre(x, y, 84) * 2, 1.9 + fijo(x, y, 85) * 1.9, y + corre(x, y, 86) * 2];
  const centro = [x, 0, y];
  const lados = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [e[i], e[(i + 1) % 4]];
    // La ladera se quiebra a mitad de camino y se aclara hacia la punta.
    const q = [(a[0] + b[0]) / 2 * 0.55 + pico[0] * 0.45, (a[1] + b[1]) / 2 * 0.45 + pico[1] * 0.55 - 0.12, (a[2] + b[2]) / 2 * 0.55 + pico[2] * 0.45];
    const [bajo, medio, claro] = [tono(roca, 0.78), tono(roca, 0.95 + i * 0.07), tono(roca, 1.5)];
    m.tri(a, b, q, [bajo, bajo, medio], centro); m.tri(b, pico, q, [bajo, claro, medio], centro); m.tri(pico, a, q, [claro, bajo, medio], centro);
    if (es(x + lados[i][0], y + lados[i][1])) continue;
    // La pared, en tres estratos que entran y salen.
    const [dx, dz] = lados[i];
    let previo = [[a[0] + dx * 0.05, 0, a[2] + dz * 0.05], [b[0] + dx * 0.05, 0, b[2] + dz * 0.05]];
    for (let k = 1; k <= 3; k++) {
      const sale = k === 3 ? 0 : (fijo(x * 4 + i, y * 4 + k, 87) - 0.6) * 0.16;
      const fila = [a, b].map((p) => [p[0] + dx * sale, p[1] * (k / 3), p[2] + dz * sale]);
      const t = tono(roca, 0.66 + fijo(x + k, y + i, 88) * 0.24);
      m.cara([previo[0], previo[1], fila[1], fila[0]], t, centro);
      previo = fila;
    }
    for (let k = 0; k < 2; k++) if (fijo(x * 2 + k, y * 2 + i, 89) < 0.5) { const u = fijo(x + k, y + i, 90) - 0.5; m.bola(x + dx * 0.62 + dz * u, 0.05, y + dz * 0.62 + dx * u, 0.08 + fijo(x, y + k, 91) * 0.11, tono(roca, 0.85), 5, 0.8); }
  }
}

/** Texturas que se repiten sin que se note la unión: pasto para el piso, materia para todo lo demás, agua y sombra. */
function crearTexturas(texturas) {
  const hacer = (clave, L, pintar) => {
    const lienzo = texturas.createCanvas(clave, L, L);
    const c = lienzo.getContext();
    pintar(c, L, (x, y, f) => { for (const dx of [-L, 0, L]) for (const dy of [-L, 0, L]) f(x + dx, y + dy); });
    lienzo.refresh();
  };
  const manchas = (c, L, repetido, cuantas, r0, r1, clara, oscura, sal) => {
    for (let i = 0; i < cuantas; i++) {
      const [color, r] = [fijo(i, sal) < 0.5 ? clara : oscura, r0 + fijo(i, sal + 1) * r1];
      repetido(fijo(i, sal + 2) * L, fijo(i, sal + 3) * L, (x, y) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${color})`); g.addColorStop(1, `rgba(${color.replace(/[\d.]+$/, '0')})`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); });
    }
  };
  hacer('pasto-3d', 512, (c, L, repetido) => {
    c.fillStyle = '#c4c4bc'; c.fillRect(0, 0, L, L);
    manchas(c, L, repetido, 90, 25, 70, '255,255,235,0.22', '60,70,60,0.25', 10);
    c.lineCap = 'round';
    for (let i = 0; i < 3000; i++) {
      const [a, l] = [-1.57 + (fijo(i, 20) - 0.5) * 1.6, 5 + fijo(i, 21) * 12];
      c.strokeStyle = fijo(i, 22) < 0.5 ? `rgba(70,82,66,${0.2 + fijo(i, 23) * 0.3})` : `rgba(255,255,226,${0.15 + fijo(i, 23) * 0.35})`; c.lineWidth = 1 + fijo(i, 24) * 1.4;
      repetido(fijo(i, 25) * L, fijo(i, 26) * L, (x, y) => { if (x < -20 || y < -20 || x > L + 20 || y > L + 20) return; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); });
    }
    for (let i = 0; i < 160; i++) { const r = 1 + fijo(i, 27) * 3; repetido(fijo(i, 28) * L, fijo(i, 29) * L, (x, y) => { c.fillStyle = 'rgba(40,44,42,.4)'; c.beginPath(); c.arc(x + 1, y + 1.5, r, 0, 7); c.fill(); c.fillStyle = 'rgba(225,225,215,.7)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); }
  });
  hacer('materia-3d', 512, (c, L, repetido) => {
    c.fillStyle = '#dcdad6'; c.fillRect(0, 0, L, L);
    manchas(c, L, repetido, 120, 18, 60, '255,255,250,0.35', '84,80,92,0.24', 40);
    for (let i = 0; i < 520; i++) { c.strokeStyle = fijo(i, 50) < 0.6 ? `rgba(70,66,76,${0.06 + fijo(i, 51) * 0.16})` : 'rgba(255,255,250,.22)'; c.lineWidth = 1 + fijo(i, 52) * 2.4; const [a, l] = [fijo(i, 53) * 0.7 - 0.35, 14 + fijo(i, 54) * 46]; repetido(fijo(i, 55) * L, fijo(i, 56) * L, (x, y) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }); }
    for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(46,42,54,.34)'; c.lineWidth = 1.5; repetido(fijo(i, 60) * L, fijo(i, 61) * L, (x, y) => { c.beginPath(); c.moveTo(x, y); let [u, v] = [x, y]; for (let k = 0; k < 4; k++) { u += (fijo(i, 62 + k) - 0.4) * 34; v += (fijo(i, 66 + k) - 0.5) * 40; c.lineTo(u, v); } c.stroke(); }); }
  });
  hacer('agua-3d', 256, (c, L, repetido) => {
    c.fillStyle = '#c2cdd0'; c.fillRect(0, 0, L, L);
    manchas(c, L, repetido, 40, 18, 44, '255,255,255,0.3', '50,80,96,0.3', 70);
    for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(255,255,255,${0.2 + fijo(i, 80) * 0.45})`; c.lineWidth = 1 + fijo(i, 81) * 1.8; const l = 16 + fijo(i, 82) * 40; repetido(fijo(i, 83) * L, fijo(i, 84) * L, (x, y) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 6, x + l, y); c.stroke(); }); }
  });
  hacer('sombra-3d', 64, (c, L) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(2,4,8,.72)'); g.addColorStop(0.55, 'rgba(2,4,8,.45)'); g.addColorStop(1, 'rgba(2,4,8,0)'); c.fillStyle = g; c.fillRect(0, 0, L, L); });
}
