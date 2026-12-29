// El terreno para la vista con los ojos del héroe: piso, montes, agua y adornos, en parcelas que se prenden y apagan.
import { dentro } from '../reglas/estado.js';
import { biomaEn } from '../reglas/mundo.js';
import { BIOMA_COLOR, fijo } from './base.js';
import { APAGA_BRILLO, Malla, tono } from './malla.js';
import { ADORNOS_3D, CIMA_3D, ORILLA_3D } from './adornos3d.js';
import { ruido, trazarCaminos } from './suelo.js';
import { esCarcel } from './carcel.js';
import { adorno3D, ALTO_MURO, muro3D } from './carcel3d.js';
import { crearTexturas3D } from './texturas3d.js';

// Números que entran en una pieza: tres por vértice. El motor no acepta más de 65.535 vértices y, si se pasa, el juego se congela:
// por eso se mira antes de cada adorno y queda lugar de sobra para el más grande.
const LLENA = 52000 * 3;
const PLANTAS = 14; // hasta dónde se ven pastos y árboles secos, contando desde el borde de cada parcela
const TROZO = 16; // casillas por lado de cada parcela
const SUELTA = 2.2; // a cuántas parcelas más allá de lo que se ve se sueltan sus formas
const BIOMA_ROCA = { pradera: 0x7d867b, bosque: 0x75695a, montania: 0x808793, pantano: 0x5f7a70, abismo: 0x3f3450, desierto: 0xb06a42 };
const CIMA = { pradera: 0x6d8f56, bosque: 0x7d7a48, montania: 0xd9e2ee, pantano: 0x4f8468, abismo: 0x5a3f7a, desierto: 0xe0b878 }; // lo que cubre la punta de los montes
const TIERRA = [104, 86, 62];
const BARRO = { pradera: 0x6b5f45, bosque: 0x5a4632, montania: 0x767b86, pantano: 0x3f4a38, abismo: 0x3d3048, desierto: 0x8a6c44 }; // la orilla del agua
// Cómo es el monte de cada zona. alto: en el borde, una casilla adentro y más adentro. ondula y salta: lomas suaves o quiebres.
// pico: cuánto sube cada punta. abre: cuánto se ensancha al pie. linea: desde qué altura se cubre. escalon: lo corta en terrazas.
// franjas: los colores de sus capas. arriba: qué tan seguido le crece algo encima.
const MONTE = {
  pradera: { alto: [0.75, 1.2, 1.55], ondula: 0.7, salta: 0.1, pico: 0.15, abre: 0.5, linea: 0.3, arriba: 0.2 }, // lomas con pasto
  bosque: { alto: [1.05, 1.5, 1.85], ondula: 0.5, salta: 0.3, pico: 0.25, abre: 0.3, linea: 0.95, arriba: 0.42 }, // barrancas tapadas de árboles
  montania: { alto: [1.5, 2.5, 3.4], ondula: 0.9, salta: 0.9, pico: 1.9, abre: 0.12, linea: 2, arriba: 0.1 }, // picos con nieve
  pantano: { alto: [0.7, 1.05, 1.3], ondula: 0.6, salta: 0.25, pico: 0.2, abre: 0.55, linea: 0.7, arriba: 0.3 }, // lomos de barro
  abismo: { alto: [1.4, 2.2, 2.9], ondula: 0.5, salta: 1.3, pico: 1.5, abre: 0.02, linea: 2.6, arriba: 0.16 }, // púas negras
  desierto: { alto: [1.35, 2.05, 2.7], ondula: 0.7, salta: 0, pico: 0, abre: 0.22, linea: 9, escalon: 0.62, franjas: [0x8f4a2e, 0xc07a4a, 0xa65a38, 0xd9a066, 0xb06a42], arriba: 0.07 }, // mesetas en capas
};
const BRILLA = 0x9a4ce0; // las vetas de las púas del abismo
const LOSA = [62, 62, 72]; // las losas de la cárcel, apenas teñidas por la zona
const RELIEVE = 0.55; // lo más que se levanta el piso
const GRANO = 0.42; // la textura del piso se estira: menos repetición
const ARRIBA = [[0, 1, 0], [0, 1, 0], [0, 1, 0]];
const rgb = ([r, g, b]) => (Math.min(255, Math.round(r)) << 16) | (Math.min(255, Math.round(g)) << 8) | Math.min(255, Math.round(b));

export class Terreno3D {
  constructor(mundo, texturas, estado) {
    this.mundo = mundo;
    crearTexturas3D(texturas);
    const { lado } = estado;
    this.colores = coloresDelPiso(estado);
    this.altos = alturasDelPiso(estado);
    const ocupadas = new Set([...estado.yacimientos.flatMap((v) => v.casillas ?? []), ...[...estado.yacimientos, ...estado.hallazgos, ...estado.hogueras, ...estado.construcciones].map((v) => v.y * lado + v.x)]);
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
      if (d > lejos + TROZO * SUELTA) { this.liberar(t); continue; }
      for (const que of ['suelo', 'plantas', 'luces', 'agua']) {
        const cerca = d < (que === 'plantas' || que === 'luces' ? PLANTAS : lejos);
        if (cerca === Boolean(t[que])) continue;
        if (cerca) t[que] = t.formas[que].map(([clave, textura]) => this.mundo.addMesh(t.x, 0, t.y, clave, textura).setTextureRepeat(1).setReflection(que === 'agua' ? 0.4 : 0).setLighting(que !== 'luces'));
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
      if (this.unPaso(this.enObra.t, this.enObra.pasos)) { this.enObra = null; listas = true; }
    }
    return listas;
  }

  terminar(t) {
    const pasos = this.enObra?.t === t ? this.enObra.pasos : this.armar(t);
    while (!this.unPaso(t, pasos));
    if (this.enObra?.t === t) this.enObra = null;
  }

  /** Lo construido tapa el pasto y los árboles de su casilla: antes un pino podía asomar por el medio de una torre. Si la parcela ya estaba armada con un adorno ahí, se rehace. */
  ocupar(construcciones) {
    const { lado } = this.estado;
    const n = Math.ceil(lado / TROZO);
    const rehacer = new Set();
    for (const c of construcciones) {
      const k = c.y * lado + c.x;
      if (this.ocupadas.has(k)) continue;
      this.ocupadas.add(k);
      const t = this.trozos[Math.floor(c.y / TROZO) * n + Math.floor(c.x / TROZO)];
      if (!adornosEn(this.estado, c.x, c.y).length) continue;
      if (t.formas) rehacer.add(t);
      else if (this.enObra?.t === t) this.enObra = null; // estaba a medio armar: empieza de nuevo
    }
    for (const t of rehacer) { this.liberar(t); this.terminar(t); }
  }

  /** Suelta las formas de una parcela que quedó muy lejos: en un mundo grande recorrido entero ocupaban cientos de megas. Si se vuelve, se arma de nuevo. */
  liberar(t) {
    for (const que of ['suelo', 'plantas', 'luces', 'agua']) {
      for (const m of t[que] ?? []) m.destroy();
      t[que] = null;
      for (const [clave] of t.formas[que]) {
        const forma = this.mundo.geometries?.[clave];
        if (!forma) continue;
        delete this.mundo.geometries[clave];
        forma.destroy();
      }
    }
    t.formas = null;
  }

  /** Un paso del armado; devuelve si terminó. Si una parcela falla queda vacía: mejor un hueco que el juego congelado. */
  unPaso(t, pasos) {
    try {
      return pasos.next().done;
    } catch (error) {
      console.error('No se pudo armar la parcela', t.i, t.j, error);
      t.formas = { suelo: [], plantas: [], luces: [], agua: [] };
      return true;
    }
  }

  /** A qué altura está el piso en un punto cualquiera. */
  piso(x, z) {
    const { lado } = this.estado;
    const n = lado + 1;
    const [u, v] = [Math.max(0, Math.min(lado - 1e-3, x + 0.5)), Math.max(0, Math.min(lado - 1e-3, z + 0.5))];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b, k, h] = [u - i, v - j, j * n + i, this.altos];
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + n] * (1 - a) + h[k + n + 1] * a) * b;
  }

  /** Hasta dónde llega el monte en ese lugar: quien vuela tiene que pasar por encima. */
  alto(x, y) {
    const [i, j] = [Math.round(x), Math.round(y)];
    if (tipoEn(this.estado, i, j) !== 1) return 0;
    if (esCarcel(this.estado)) return ALTO_MURO + 0.3;
    const f = MONTE[biomaEn(this.estado, Math.max(0, Math.min(this.estado.lado - 1, i)), Math.max(0, Math.min(this.estado.lado - 1, j)))];
    return f.alto[2] + f.ondula * 0.5 + f.pico * 0.6;
  }

  /** El agua corre despacio. */
  correr(reloj) {
    for (const t of this.trozos) for (const m of t.agua ?? []) m.setTextureScroll(reloj * 0.03, Math.sin(reloj * 0.4) * 0.05);
  }

  /** Arma las formas de una parcela, de a una fila por vez. */
  * armar(t) {
    const { estado } = this;
    const carcel = esCarcel(estado);
    const muros = new Malla(); // los de la cárcel
    const { lado, terreno } = estado;
    const pisos = new Map(); // uno por zona: cada una tiene su textura
    const [agua, montes] = [new Malla(), new Malla()];
    const luces = new Malla(); // lo que alumbra solo
    montes.luces = luces;
    const tierras = []; // el motor no acepta piezas muy grandes: si una se llena, sigue en otra
    const tierraLibre = () => {
      if (!tierras.length || tierras.at(-1).v.length > LLENA) tierras.push(Object.assign(new Malla(), { luces }));
      return tierras.at(-1);
    };
    for (let y = t.j * TROZO; y < Math.min(lado, (t.j + 1) * TROZO); y++) {
      yield;
      for (let x = t.i * TROZO; x < Math.min(lado, (t.i + 1) * TROZO); x++) {
        const que = terreno[y * lado + x];
        if (que === 1) {
          if (estado.recorrido && estado.recorrido[y * lado + x] < 0) continue;
          if (carcel) { muro3D(muros, tierraLibre(), x, y, (i, j) => tipoEn(estado, i, j) !== 1); continue; }
          const pico = monte(montes, estado, x, y);
          const zona = biomaEn(estado, x, y);
          const tierra = tierraLibre();
          if (fijo(x, y, 120) < MONTE[zona].arriba) encima([tierra, luces], pico[1] - 0.12, () => CIMA_3D[zona][Math.floor(fijo(x, y, 121) * CIMA_3D[zona].length)](tierra, pico[0], pico[2], 0.8 + fijo(x, y, 122) * 0.4));
          continue;
        }
        const [a, b, c, d] = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        const bioma = carcel ? 'losas' : biomaEn(estado, x, y);
        if (!pisos.has(bioma)) pisos.set(bioma, new Malla());
        const piso = pisos.get(bioma);
        const alto = (u, v) => this.altos[Math.max(0, Math.min(lado, v)) * (lado + 1) + Math.max(0, Math.min(lado, u))];
        const p = ([u, v]) => [u - 0.5, alto(u, v), v - 0.5];
        const k = ([u, v]) => this.colores[v * (lado + 1) + u];
        // La luz marca las lomas más de lo que son: así el relieve se lee de lejos.
        const cae = ([u, v]) => { const [dx, dz] = [(alto(u + 1, v) - alto(u - 1, v)) * 1.6, (alto(u, v + 1) - alto(u, v - 1)) * 1.6]; const l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; };
        piso.tri(p(a), p(b), p(c), [k(a), k(b), k(c)], [x, -9, y], [cae(a), cae(b), cae(c)]);
        piso.tri(p(a), p(c), p(d), [k(a), k(c), k(d)], [x, -9, y], [cae(a), cae(c), cae(d)]);
        const orilla = cercaDelAgua(estado, x, y);
        if (que === 2 || orilla) charco(agua, estado, x, y, BARRO[carcel ? 'montania' : bioma]);
        if (que === 2 || this.ocupadas.has(y * lado + x)) continue;
        const suelta = (lista, n) => { const tierra = tierraLibre(); const [ax, az] = [x + (fijo(x, y, 5 + n) - 0.5) * 0.85, y + (fijo(x, y, 6 + n * 5) - 0.5) * 0.85]; encima([tierra, luces], this.piso(ax, az), () => lista[Math.floor(fijo(x, y, 3 + n * 7) * lista.length)](tierra, ax, az, 0.7 + fijo(x, y, 4 + n * 3) * 0.6)); };
        if (carcel) { const que = adorno3D(x, y); if (que) suelta([que], 0); continue; }
        for (const n of adornosEn(estado, x, y)) suelta(n === 3 ? ORILLA_3D[bioma] : ADORNOS_3D[bioma], n);
      }
    }
    const desde = [t.x, 0, t.y];
    const forma = (malla, que, textura, mas) => { const clave = malla.crear(this.mundo, `${que}-${t.i}-${t.j}`, { desde, ...mas }); return clave ? [[clave, textura]] : []; };
    muros.uv = muros.uv.map((v) => v * GRANO);
    const suelo = [...forma(montes, 'monte', 'roca-3d', { apoya: true }), ...forma(muros, 'muros', 'muro-3d')];
    for (const [bioma, piso] of pisos) { piso.uv = piso.uv.map((v) => v * GRANO); suelo.push(...forma(piso, `piso-${bioma}`, `piso-${bioma}`)); }
    const plantas = [];
    for (const [k, tierra] of tierras.entries()) { yield; plantas.push(...forma(tierra, `plantas${k}`, 'materia-3d', { apoya: true })); }
    t.formas = { suelo, plantas, luces: forma(luces, 'luces', undefined, { apaga: APAGA_BRILLO }), agua: forma(agua, 'agua', 'agua-3d') };
  }
}

const tipoEn = ({ terreno, lado }, x, y) => (x >= 0 && y >= 0 && x < lado && y < lado ? terreno[y * lado + x] : 1);
const VECINAS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const cercaDelAgua = (estado, x, y) => VECINAS.some(([i, j]) => tipoEn(estado, x + i, y + j) === 2);

/** Qué adornos le tocan a una casilla: 0 y 1, los de su zona; 3, el de la orilla. */
function adornosEn(estado, x, y) {
  const tupido = ruido(x / 5, y / 5, 77); // las mismas zonas tupidas que se ven desde arriba
  const cuales = [0, 1].filter((n) => fijo(x, y, 2 + n * 7) < 0.14 + tupido * 0.4);
  if (cercaDelAgua(estado, x, y) && fijo(x, y, 71) < 0.55) cuales.push(3);
  return cuales;
}

/** Cuánta agua hay en un punto, de 0 a 1: suave entre casilla y casilla, con un poco de ondulación. */
function mojado(estado, u, v) {
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [a, b] = [u - i, v - j];
  const hay = (x, y) => (tipoEn(estado, x, y) === 2 ? 1 : 0);
  return (hay(i, j) * (1 - a) + hay(i + 1, j) * a) * (1 - b) + (hay(i, j + 1) * (1 - a) + hay(i + 1, j + 1) * a) * b + (ruido(u * 1.3, v * 1.3, 95) - 0.5) * 0.3;
}

/** Se queda con la parte de un triángulo donde hay más agua que `corte`. Cada punta: [x, z, agua]. */
function recortar(puntas, corte) {
  const salida = [];
  puntas.forEach((p, i) => {
    const q = puntas[(i + 1) % puntas.length];
    if (p[2] >= corte) salida.push(p);
    if ((p[2] >= corte) !== (q[2] >= corte)) { const t = (corte - p[2]) / (q[2] - p[2]); salida.push([0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t)); }
  });
  return salida;
}

/** El agua de una casilla, con la orilla curva y una franja de barro alrededor. Se arma por cuartos de casilla. */
function charco(m, estado, x, y, barro) {
  const punto = (i, j) => { const [u, v] = [x - 0.5 + i / 2, y - 0.5 + j / 2]; return [u, v, mojado(estado, u, v)]; };
  const llano = (puntas, alto, tinte) => { for (let i = 2; i < puntas.length; i++) { const t = [puntas[0], puntas[i - 1], puntas[i]]; m.tri(...t.map(([u, v]) => [u, alto, v]), t.map(tinte), [x, -9, y], ARRIBA); } };
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const [a, b, c, d] = [punto(i, j), punto(i + 1, j), punto(i + 1, j + 1), punto(i, j + 1)];
    for (const tres of [[a, b, c], [a, c, d]]) {
      if (tres.some((p) => p[2] < 0.6)) llano(recortar(tres, 0.27), 0.02, ([, , f]) => tono(barro, 1.05 - Math.min(0.5, Math.max(0, f - 0.27)) * 1.1));
      llano(recortar(tres, 0.47), 0.042, ([, , f]) => (f < 0.56 ? 0x7fb4b0 : f < 0.8 ? 0x3f7c84 : 0x1f5262));
    }
  }
}

/** Cuánto se levanta el piso en cada esquina de casilla: lomas suaves, y llano junto al agua para que no se derrame. */
function alturasDelPiso(estado) {
  const { lado, terreno } = estado;
  const n = lado + 1;
  const SECO = 5; // casillas hasta el agua más cercana, contando hasta acá
  const lejos = new Uint8Array(lado * lado).fill(SECO);
  for (let i = 0; i < lejos.length; i++) if (terreno[i] === 2) lejos[i] = 0;
  for (let paso = 1; paso < SECO; paso++) for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    if (lejos[y * lado + x] === SECO && VECINAS.some(([i, j]) => x + i >= 0 && y + j >= 0 && x + i < lado && y + j < lado && lejos[(y + j) * lado + x + i] === paso - 1)) lejos[y * lado + x] = paso;
  }
  const altos = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let seco = 1;
    for (const [a, b] of [[x, y], [x - 1, y], [x, y - 1], [x - 1, y - 1]]) if (a >= 0 && b >= 0 && a < lado && b < lado) seco = Math.min(seco, Math.max(0, (lejos[b * lado + a] - 1) / 3));
    altos[y * n + x] = seco * (esCarcel(estado) ? RELIEVE * 0.15 : RELIEVE) * (ruido(x / 7.5, y / 7.5, 301) ** 1.5 * 0.78 + ruido(x / 2.7, y / 2.7, 302) * 0.22);
  }
  return altos;
}

/** Un color por esquina de casilla: el de su región, con manchas, los caminos viejos y la sombra al pie de los montes. */
function coloresDelPiso(estado) {
  const { lado, terreno } = estado;
  const n = lado + 1;
  const carcel = esCarcel(estado);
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
      BIOMA_COLOR[biomaEn(estado, u, v)].forEach((k, i) => { suma[i] += (carcel ? k * 0.3 + LOSA[i] : k) / 4; });
      if (terreno[v * lado + u] === 1) montes++;
    }
    const f = (1.15 + ruido(x / 3, y / 3, 33) * 0.55 + fijo(x, y, 40) * 0.12) * (montes ? 0.62 : 1);
    const c = Math.max(0, camino[y * n + x]);
    salida[y * n + x] = rgb(suma.map((k, i) => (k * (1 - c) + TIERRA[i] * c) * f));
  }
  return salida;
}

/** Hace algo en las mallas y lo sube a esa altura. */
function encima(mallas, y, hacer) {
  const desde = mallas.map((m) => m.v.length);
  hacer();
  mallas.forEach((m, k) => { for (let i = desde[k] + 1; i < m.v.length; i += 3) m.v[i] += y; });
}

/**
 * Una casilla de monte. Los montes son macizos: suben hacia adentro. Todo lo que comparten dos casillas (las esquinas y
 * las aristas de las paredes) se calcula por punto del mapa, así no quedan rendijas.
 * Devuelve su punta.
 */
function monte(m, estado, x, y) {
  const es = (a, b) => !dentro(estado, a, b) || estado.terreno[b * estado.lado + a] === 1;
  const enMapa = (v) => Math.max(0, Math.min(estado.lado - 1, v));
  const bioma = biomaEn(estado, x, y);
  const F = MONTE[bioma];
  const [roca, cima] = [tono(BIOMA_ROCA[bioma], 0.92 + fijo(x, y, 83) * 0.16), CIMA[bioma]];
  const hondo = (a, b) => {
    for (let j = -2; j < 2; j++) for (let i = -2; i < 2; i++) if (!es(a + i, b + j)) return i >= -1 && i < 1 && j >= -1 && j < 1 ? 0 : 1;
    return 2;
  };
  const deEsquina = (a, b) => MONTE[biomaEn(estado, enMapa(a), enMapa(b))]; // la zona sale del punto: así dos casillas vecinas coinciden
  const terraza = (f, v) => (f.escalon ? Math.max(1, Math.round(v / f.escalon)) * f.escalon : v);
  const alto = (a, b) => { const f = deEsquina(a, b); return terraza(f, f.alto[hondo(a, b)] + ruido(a / 2.6, b / 2.6, 79) * f.ondula + (fijo(a, b, 80) - 0.5) * f.salta); };
  /** La arista de una esquina a la altura `t` (0 el piso, 1 el borde de arriba): abajo se abre hacia donde no hay monte. */
  const arista = (a, b, t) => {
    let [ax, az] = [0, 0];
    for (const [i, j] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (!es(a + i, b + j)) { ax += i + 0.5; az += j + 0.5; }
    const n = Math.hypot(ax, az) || 1;
    const k = Math.round(t * 3);
    const sale = (1 - t) * deEsquina(a, b).abre + (fijo(a, b, 180 + k) - 0.4) * 0.12;
    return [a - 0.5 + (ax / n) * sale + (fijo(a, b, 81) - 0.5) * 0.2, alto(a, b) * t, b - 0.5 + (az / n) * sale + (fijo(a, b, 82) - 0.5) * 0.2];
  };
  const linea = F.linea;
  /** Más clara cuanto más alta, y arriba de todo cubierta de nieve, musgo o lo que toque. */
  const pintar = (p, f = 1) => (F.franjas ? tono(F.franjas[Math.max(0, Math.floor(p[1] / 0.31)) % F.franjas.length], 0.9 * f) : p[1] > linea + (fijo(Math.round(p[0] * 3), Math.round(p[2] * 3), 92) - 0.5) * 0.9 ? tono(cima, 0.82 + f * 0.14) : tono(roca, (0.72 + Math.min(1, p[1] / 3) * 0.5) * f));
  const e = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
  const borde = e.map(([a, b]) => arista(a, b, 1));
  const media = borde.reduce((s, p) => s + p[1], 0) / 4;
  const pico = [x + (fijo(x, y, 84) - 0.5) * 0.5, media + (F.escalon ? 0.02 : 0.08) + fijo(x, y, 85) ** 2 * F.pico, y + (fijo(x, y, 86) - 0.5) * 0.5];
  const centro = [x, 0, y];
  const lados = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [borde[i], borde[(i + 1) % 4]];
    // La ladera se quiebra a mitad de camino.
    const q = [0, 1, 2].map((k) => (a[k] + b[k]) * 0.27 + pico[k] * 0.46);
    if (!F.escalon) q[1] += (fijo(x * 2 + i, y * 3, 93) - 0.6) * 0.22;
    const f = 0.88 + ((i * 3) % 4) * 0.08;
    m.tri(a, b, q, [pintar(a, f), pintar(b, f), pintar(q, f)], centro); m.tri(b, pico, q, [pintar(b, f), pintar(pico, f * 1.1), pintar(q, f)], centro); m.tri(pico, a, q, [pintar(pico, f * 1.1), pintar(a, f), pintar(q, f)], centro);
    const [dx, dz] = lados[i];
    if (es(x + dx, y + dz)) continue;
    // La pared: tres estratos, cada uno partido al medio con una panza distinta.
    const [ea, eb] = [e[i], e[(i + 1) % 4]];
    const fila = (k) => {
      const [p, r] = [arista(...ea, k / 3), arista(...eb, k / 3)];
      const panza = k === 3 ? 0 : 0.04 + fijo(x * 4 + i, y * 4 + k, 87) * 0.2;
      return [p, [(p[0] + r[0]) / 2 + dx * panza, (p[1] + r[1]) / 2 + (k && k < 3 ? (fijo(x * 4 + i, y * 4 + k, 94) - 0.5) * 0.25 : 0), (p[2] + r[2]) / 2 + dz * panza], r];
    };
    let previa = fila(0);
    for (let k = 1; k <= 3; k++) {
      const esta = fila(k);
      for (let n = 0; n < 2; n++) {
        const g = 0.82 + fijo(x * 3 + k, y * 3 + i * 2 + n, 88) * 0.3;
        const [p1, p2, p3, p4] = [previa[n], previa[n + 1], esta[n + 1], esta[n]];
        const c = [p1, p2, p3, p4].map((p) => (k === 3 || F.franjas || p[1] > linea ? pintar(p, g) : tono(roca, (0.66 + Math.min(1, p[1] / 3) * 0.5) * g)));
        m.tri(p1, p2, p3, [c[0], c[1], c[2]], centro); m.tri(p1, p3, p4, [c[0], c[2], c[3]], centro);
      }
      previa = esta;
    }
    // Lo que se fue desprendiendo.
    for (let k = 0; k < 3; k++) if (fijo(x * 3 + k, y * 3 + i, 89) < 0.42) { const u = fijo(x + k, y + i, 90) - 0.5; const r = 0.08 + fijo(x + i, y + k, 91) ** 2 * 0.26; m.bola(x + dx * 0.7 + dz * u, r * 0.35, y + dz * 0.7 + dx * u, r, tono(roca, 0.8 + k * 0.12), 5, 0.8); }
    if (bioma === 'abismo' && fijo(x + i, y, 123) < 0.3) m.luces.cristal(x + dx * 0.52, 0.3 + fijo(x, y + i, 124) * 0.8, y + dz * 0.52, 0.045, 0.45, BRILLA, dx * 0.16, dz * 0.16);
  }
  return pico;
}
