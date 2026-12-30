import { MAPA } from '../datos.js';
import { biomaEn } from '../reglas/mundo.js';
import { BIOMA_COLOR, CASILLA as T, fijo } from './base.js';
import { adornoDeCarcel, crearTexturasCarcel, esCarcel, muroEn, pintarMamposteria } from './carcel.js';

const TROZO = 16; // casillas por lado de cada grupo que se muestra u oculta junto
const PX = 6; // puntos por casilla del tinte
const RELIEVE = 4; // puntos por casilla del relieve
const MONTES = 6;
const ARBOLES = 5;
const CUMBRES = 5;
const LOSAS = 4;
const ROCA = { pradera: 0xeef4e6, bosque: 0xe6d6c2, montania: 0xffffff, pantano: 0xc8dcd2, abismo: 0xb8a2cc, desierto: 0xf0c08a };
/** Dónde vale la pena dibujar monte: no en las puntas del mundo redondo ni lejos del camino del episodio 2. */
const tieneMonte = ({ recorrido, lado }, x, y) => (recorrido ? recorrido[y * lado + x] >= 0 : Math.hypot(x - lado / 2, y - lado / 2) < lado / 2);
/** Las filas de la muralla del castillo donde se planta un torreón: el Núcleo queda en el medio de dos. */
const hayTorreon = (y) => y % 8 === 4;
const PIEDRAS_DE_PAISAJE = new Set(['roca', 'piedrita', 'hueso']);

/** La roca toma el tono de su región, más clara o más oscura por zonas. */
const tonoRoca = (estado, x, y) => { const c = ROCA[estado.modo === 'expansion' ? biomaEn(estado, x, y) : 'montania']; const f = 0.74 + ruido(x / 6, y / 6, 55) * 0.34; return [16, 8, 0].reduce((s, b) => s | (Math.min(255, Math.round(((c >> b) & 255) * f)) << b), 0); };
// En las zonas tupidas crece lo verde; en las peladas quedan piedras y huesos.
const ADORNOS = {
  pradera: { verde: ['pastizal', 'flor', 'mata', 'pastizal', 'florOro', 'helecho'], seco: ['piedrita', 'mata', 'pastizal'] },
  bosque: { verde: ['helecho', 'arbolMuerto', 'tronco', 'helecho', 'hongo'], seco: ['tocon', 'hueso', 'arbolMuerto', 'tronco'] },
  montania: { verde: ['pastizal', 'mata', 'piedrita'], seco: ['roca', 'piedrita', 'hueso', 'roca'] },
  desierto: { verde: ['cactus', 'pastizal', 'cactus', 'piedrita'], seco: ['hueso', 'cactus', 'roca', 'piedrita'] },
  abismo: { verde: ['arbolMuerto', 'hongo', 'hueso'], seco: ['hueso', 'roca', 'arbolMuerto', 'tocon'] },
  pantano: { verde: ['junco', 'hongo', 'helecho', 'junco'], seco: ['tocon', 'hueso', 'hongo'] },
};
const SE_MECE = new Set(['pastizal', 'flor', 'florOro', 'mata', 'helecho', 'junco']);
const PARCHE = { madera: '52,38,22,0.34', piedra: '128,132,128,0.22', hierro: '124,60,34,0.3', cristal: '90,220,220,0.17' };

const suavizar = (t) => t * t * (3 - 2 * t);
/** Manchas suaves entre 0 y 1 que no cambian entre cuadros. */
export function ruido(x, y, sal = 0) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [suavizar(x - i), suavizar(y - j)];
  const a = fijo(i, j, sal) * (1 - u) + fijo(i + 1, j, sal) * u;
  const b = fijo(i, j + 1, sal) * (1 - u) + fijo(i + 1, j + 1, sal) * u;
  return a * (1 - v) + b * v;
}

/** El piso: pasto, relieve, caminos viejos, la plaza del núcleo, montes, agua y adornos que se mecen. */
export class Suelo {
  constructor(escena) {
    this.escena = escena;
    if (!escena.textures.exists('pasto')) crearTexturas(escena);
    this.pasto = escena.add.tileSprite(0, 0, 10, 10, 'pasto').setOrigin(0).setDepth(0);
    this.trozos = new Map();
    this.capa = escena.add.layer().setDepth(2); // solo lo que está a la vista: con todo el mapa adentro, el motor revisaba miles de adornos escondidos en cada cuadro
    this.sueltas = []; // la plaza y el suelo de cada hoguera: pocas y grandes, siempre a la vista
    this.fogones = [];
    this.reflejos = escena.add.graphics().setDepth(1.2);
    this.aguas = [];
  }

  /** Lo que se mueve: reflejos del agua, plantas con el viento, la brasa de la plaza y la tierra que revive. */
  animar(reloj, ver, lejos) {
    const g = this.reflejos.clear();
    for (const a of this.aguas) {
      if (!ver(a.x, a.y)) continue;
      const f = Math.sin(reloj * 1.1 + a.fase);
      if (f < 0) continue;
      const largo = 6 + f * 11;
      g.lineStyle(2, 0xa8e2e6, f * 0.34).lineBetween(a.px - largo + f * 4, a.py, a.px + largo + f * 4, a.py);
    }
    this.brasa?.setAlpha(0.5 + Math.sin(reloj * 1.7) * 0.22);
    for (const f of this.fogones) {
      f.vida += ((f.hoguera.encendida ? 1 : 0) - f.vida) * 0.02;
      f.ceniza.setAlpha(1 - f.vida);
      f.brote.setAlpha(f.vida);
    }
    if (lejos) return;
    for (const t of this.trozos.values()) {
      if (!t.visible) continue;
      // La ráfaga cruza el mapa: lo de la izquierda se inclina antes.
      for (const i of t.mecen) i.rotation = Math.sin(reloj * 1.5 + i.fase) * 0.06 + Math.sin(reloj * 0.6 - i.x * 0.004) * 0.05;
    }
  }

  armar(estado) {
    const { lado } = estado;
    const carcel = esCarcel(estado);
    if (carcel || estado.frente) crearTexturasCarcel(this.escena); // el castillo de Oleadas es de los mismos bloques
    this.pasto.setTexture(carcel ? 'losas' : 'pasto').setSize(lado * T, lado * T).setTint(carcel ? 0xc4bcd2 : 0xffffff);
    this.tinte?.destroy();
    this.tinte = null;
    this.capa.list = [];
    for (const grupo of this.trozos.values()) for (const i of grupo.imagenes) i.destroy();
    for (const i of this.sueltas) i.destroy();
    this.trozos.clear();
    this.sueltas = [];
    this.fogones = [];
    this.brasa = null;
    this.aguas = [];
    const expansion = estado.modo === 'expansion';
    const caminos = estado.huella ? [] : trazarCaminos(estado);
    this.pintarTinte(estado, expansion, caminos);
    const ocupadas = new Set([...estado.yacimientos.flatMap((v) => v.casillas ?? []), ...[...estado.yacimientos, ...(estado.hallazgos ?? []), ...(estado.hogueras ?? []), estado.nucleo].map((v) => v.y * lado + v.x)]);
    if (!estado.huella) this.ponerObras(estado, caminos, ocupadas);
    const enBloque = (estado.huella && !carcel) || estado.frente ? new Set() : this.ponerCumbres(estado, carcel);
    for (let y = 0; y < lado; y++) {
      for (let x = 0; x < lado; x++) {
        const i = y * lado + x;
        if (enBloque.has(i)) continue;
        if ((carcel || estado.frente) && estado.terreno[i] === 1) {
          if (estado.frente && x === 1 && hayTorreon(y)) this.poner(x, y, 'torreon', 1, 2.01, { px: 1.5 * T, py: (y + 1) * T - 56 });
          const m = muroEn(estado, x, y);
          if (m) this.poner(x, y, 'carcel', m.escala, 2, m);
        } else if (carcel && !estado.terreno[i]) {
          const adorno = !ocupadas.has(i) && adornoDeCarcel(x, y, ruido(x / 5, y / 5, 77));
          if (adorno) this.poner(x, y, adorno, 0.75 + fijo(x, y, 4) * 0.3, 1.5).setAlpha(0.85);
        } else if (estado.terreno[i] === 1 && estado.huella) {
          this.poner(x, y, `arbol${Math.floor(fijo(x, y) * ARBOLES)}`, 0.85 + fijo(x, y, 1) * 0.35, 2);
        } else if (estado.terreno[i] === 1) {
          if (tieneMonte(estado, x, y)) this.poner(x, y, `monte${Math.floor(fijo(x, y) * MONTES)}`, 0.7 + fijo(x, y, 1) * 0.55, 2)?.setTint(tonoRoca(estado, x, y));
        } else if (estado.terreno[i] === 2) {
          if (fijo(x, y, 12) < 0.45) this.aguas.push({ x, y, px: (x + fijo(x, y, 13)) * T, py: (y + fijo(x, y, 14)) * T, fase: fijo(x, y, 15) * 6.3 });
        } else if (!estado.terreno[i] && !ocupadas.has(i)) {
          const tupido = ruido(x / 5, y / 5, 77);
          if (fijo(x, y, 2) > 0.04 + tupido * tupido * 0.42) continue;
          const { verde, seco } = ADORNOS[expansion ? biomaEn(estado, x, y) : 'pradera'];
          const lista = tupido > 0.55 ? verde : seco;
          const adorno = lista[Math.floor(fijo(x, y, 3) * lista.length)];
          // Las piedras del paisaje van más chicas y apagadas: que no se las confunda con un recurso.
          const piedra = PIEDRAS_DE_PAISAJE.has(adorno);
          this.poner(x, y, adorno, (0.7 + fijo(x, y, 4) * 0.4) * (piedra ? 0.72 : 1), 1.5)?.setAlpha(piedra ? 0.6 : 1);
        }
      }
    }
  }

  /** La plaza del núcleo, las losas de los caminos viejos y el suelo de cada hoguera. */
  ponerObras(estado, caminos, ocupadas) {
    const { add } = this.escena;
    const centro = (v) => [(v.x + 0.5) * T, (v.y + 0.5) * T];
    const suelta = (v, textura, capa) => { const i = add.image(...centro(v), textura).setScale(0.5).setDepth(capa); this.sueltas.push(i); return i; };
    suelta(estado.nucleo, 'plaza', 1.1);
    this.brasa = suelta(estado.nucleo, 'plazaBrasa', 1.15).setBlendMode(Phaser.BlendModes.ADD);
    for (const h of estado.hogueras ?? []) {
      const vida = h.encendida ? 1 : 0;
      this.fogones.push({ hoguera: h, vida, ceniza: suelta(h, 'ceniza', 1.1).setAlpha(1 - vida), brote: suelta(h, 'brote', 1.12).setAlpha(vida) });
    }
    for (const camino of caminos) {
      let ultima = -9;
      for (const p of camino) {
        if (p.roto || p.d - ultima < 0.72 + fijo(p.n, 2, 60) * 0.5 || ocupadas.has(Math.round(p.y) * estado.lado + Math.round(p.x))) continue;
        ultima = p.d;
        const [dx, dy] = [(fijo(p.n, 3, 61) - 0.5) * 0.5, (fijo(p.n, 4, 62) - 0.5) * 0.5];
        this.poner(Math.round(p.x), Math.round(p.y), `losa${Math.floor(fijo(p.n, 5, 63) * LOSAS)}`, 0.75 + fijo(p.n, 6, 64) * 0.4, 1.3, { px: (p.x + 0.5 + dx) * T, py: (p.y + 0.5 + dy) * T })?.setAlpha(0.6); // gastadas: son paisaje, no piedra para minar
      }
    }
  }

  /** Donde hay monte de sobra, una cumbre grande en lugar de varias chicas: corta la repetición. Devuelve las casillas que ocupan. */
  ponerCumbres(estado, carcel) {
    const { lado, terreno } = estado;
    const usadas = new Set();
    for (const [n, cuantas] of carcel ? [[3, 0.05]] : [[3, 0.34], [2, 0.5]]) for (let y = 1; y < lado - n; y++) for (let x = 1; x < lado - n; x++) {
      if (fijo(x, y, 100 + n) > cuantas || !tieneMonte(estado, x, y)) continue;
      const suyas = Array.from({ length: n * n }, (_, k) => (y + Math.floor(k / n)) * lado + x + (k % n));
      if (suyas.some((i) => terreno[i] !== 1 || usadas.has(i))) continue;
      if (!carcel) for (const i of suyas) usadas.add(i);
      const pie = y + n - 1; // se apoya en la fila de abajo y tapa lo que tiene detrás
      if (carcel) { this.poner(x, pie, 'torreon', 1, 2.01, { px: (x + n / 2) * T, py: (pie + 1) * T - 92 }); continue; }
      this.poner(x, pie, `cumbre${Math.floor(fijo(x, y, 103) * CUMBRES)}`, (n * 0.5) * (0.92 + fijo(x, y, 104) * 0.2), 2, { px: (x + n / 2) * T, py: (pie + 1) * T - n * 32 }).setTint(tonoRoca(estado, x, y));
    }
    return usadas;
  }

  /** `en`: dónde va, en puntos; si falta, en el medio de la casilla con un corrimiento fijo. */
  poner(x, y, textura, escala, capa, en = null) {
    const clave = `${Math.floor(x / TROZO)},${Math.floor(y / TROZO)}`;
    if (!this.trozos.has(clave)) this.trozos.set(clave, { x: Math.floor(x / TROZO), y: Math.floor(y / TROZO), visible: false, imagenes: [], mecen: [] });
    const imagen = this.escena.make.image({ x: en?.px ?? (x + 0.5 + (fijo(x, y, 5) - 0.5) * 0.3) * T, y: en?.py ?? (y + 0.5) * T, key: textura, frame: en?.cuadro, add: false });
    imagen.setScale(escala * (!en?.cuadro && fijo(x, y, 6) < 0.5 ? -1 : 1), escala).setDepth(capa + y / 1000);
    const trozo = this.trozos.get(clave);
    trozo.imagenes.push(imagen);
    if (SE_MECE.has(textura)) {
      // Gira desde donde nace, no desde el medio.
      imagen.setOrigin(0.5, 0.86).setY(imagen.y + imagen.height * escala * 0.36);
      imagen.fase = fijo(x, y, 9) * 6.3;
      trozo.mecen.push(imagen);
    }
    return imagen;
  }

  mostrar({ x0, y0, x1, y1 }) {
    let cambio = false;
    for (const t of this.trozos.values()) {
      const visible = t.x * TROZO <= x1 && (t.x + 1) * TROZO >= x0 && t.y * TROZO <= y1 && (t.y + 1) * TROZO >= y0;
      if (visible === t.visible) continue;
      t.visible = visible;
      cambio = true;
    }
    if (cambio) this.capa.list = [...this.trozos.values()].flatMap((t) => (t.visible ? t.imagenes : [])).sort((a, b) => a.depth - b.depth);
  }

  pintarTinte(estado, expansion, caminos) {
    const { lado } = estado;
    const { textures, add } = this.escena;
    if (textures.exists('tinte')) textures.remove('tinte');
    const lienzo = textures.createCanvas('tinte', lado * PX, lado * PX);
    const ctx = lienzo.getContext();
    const cada = (f) => { for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) f(x, y, estado.terreno[y * lado + x]); };
    ctx.imageSmoothingQuality = 'high';
    if (expansion) {
      // Un punto por casilla y después se agranda: así las regiones se funden en vez de cortarse en cuadrados.
      const chico = new OffscreenCanvas(lado, lado);
      const base = chico.getContext('2d');
      cada((x, y) => {
        const luz = 0.9 + fijo(x, y, 8) * 0.2;
        base.fillStyle = `rgba(${BIOMA_COLOR[biomaEn(estado, x, y)].map((c) => Math.round(c * luz)).join()},${esCarcel(estado) ? 0.26 : 0.62})`;
        base.fillRect(x, y, 1, 1);
      });
      ctx.drawImage(chico, 0, 0, lado * PX, lado * PX);
    }
    const manchas = (tipo, color, r) => {
      ctx.fillStyle = color;
      cada((x, y, t) => {
        if (t !== tipo) return;
        ctx.beginPath();
        ctx.arc((x + 0.5) * PX, (y + 0.5) * PX, r, 0, 7);
        ctx.fill();
      });
    };
    const difusa = (x, y, r, rgba) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgba})`);
      g.addColorStop(1, `rgba(${rgba.replace(/[\d.]+$/, '0')})`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    // Vetas suaves más claras y más oscuras, para que ninguna zona sea lisa.
    for (let i = 0; i < lado * lado * 0.22; i++) {
      ctx.fillStyle = fijo(i, 40) < 0.5 ? 'rgba(12,16,14,0.10)' : 'rgba(224,214,170,0.055)';
      ctx.beginPath();
      ctx.ellipse(fijo(i, 41) * lado * PX, fijo(i, 42) * lado * PX, 5 + fijo(i, 43) * 17, 3 + fijo(i, 44) * 9, fijo(i, 45) * 3, 0, 7);
      ctx.fill();
    }
    // Lomas y bajos: la luz viene de arriba a la izquierda.
    ctx.drawImage(pintarRelieve(estado), 0, 0, lado * PX, lado * PX);
    // Debajo de cada yacimiento, el suelo de lo que da: pinocha, cascote, óxido o resplandor.
    for (const y of estado.yacimientos) for (const i of y.casillas ?? [y.y * lado + y.x]) difusa(((i % lado) + 0.5) * PX, (Math.floor(i / lado) + 0.5) * PX, PX * 1.7, PARCHE[y.tipo] ?? PARCHE.piedra);
    // Caminos viejos: tierra pisada, más marcada donde todavía quedan losas.
    for (const camino of caminos) for (const p of camino) {
      difusa((p.x + 0.5) * PX, (p.y + 0.5) * PX, PX * 1.05, p.roto ? '50,40,28,0.12' : '50,40,28,0.26');
      if (!p.roto) difusa((p.x + 0.5) * PX, (p.y + 0.5) * PX, PX * 0.5, '168,146,108,0.14');
    }
    // Al pie de los montes el suelo se oscurece de a poco.
    if (estado.frente) { // la sombra larga de la muralla
      const [desde, hasta] = [MAPA.castillo * PX, (MAPA.castillo + 4) * PX];
      const g = ctx.createLinearGradient(desde, 0, hasta, 0);
      g.addColorStop(0, 'rgba(6,9,14,0.55)');
      g.addColorStop(1, 'rgba(6,9,14,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, hasta, lado * PX);
    } else {
      manchas(1, 'rgba(8,11,14,0.16)', PX * 1.9);
      manchas(1, 'rgba(8,11,14,0.24)', PX * 1.35);
      manchas(1, 'rgba(14,17,20,0.6)', PX * 0.85);
    }
    // Agua: barro, orilla clara, y más oscura hacia el fondo.
    manchas(2, 'rgba(34,30,20,0.35)', PX * 1.25);
    manchas(2, '#6b7a5a', PX * 1.0);
    manchas(2, '#3d7f86', PX * 0.88);
    manchas(2, '#235661', PX * 0.74);
    // Lo hondo: solo donde hay agua para todos lados.
    ctx.fillStyle = '#1a4552';
    cada((x, y, t) => {
      if (t !== 2 || [1, -1, lado, -lado].some((d) => estado.terreno[y * lado + x + d] !== 2)) return;
      ctx.beginPath();
      ctx.arc((x + 0.5) * PX, (y + 0.5) * PX, PX * 0.95, 0, 7);
      ctx.fill();
    });
    if (estado.recorrido) { // fuera del camino, más cárcel
      pintarMamposteria(ctx, estado, PX);
    }
    // El mundo se apaga hacia sus bordes en vez de cortarse.
    const total = lado * PX;
    for (const [x0, y0, x1, y1] of [...(estado.frente ? [] : [[0, 0, PX * 4, 0]]), [total, 0, total - PX * 4, 0], [0, 0, 0, PX * 4], [0, total, 0, total - PX * 4]]) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(4,6,10,0.95)');
      g.addColorStop(1, 'rgba(4,6,10,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, total, total);
    }
    lienzo.refresh();
    this.tinte = add.image(0, 0, 'tinte').setOrigin(0).setScale(T / PX).setDepth(1).setTint(estado.episodio === 2 ? 0xc7a2c4 : 0xffffff);
  }
}

/** Caminos del núcleo a cada hoguera (en Oleadas, a los bordes de donde vienen): serpentean y están cortados a trechos. */
export function trazarCaminos(estado) {
  if (estado.recorrido) return []; // en el episodio 2 el mapa ya es un camino
  const { lado, nucleo: a, terreno } = estado;
  const destinos = estado.modo === 'expansion' ? estado.hogueras ?? [] : estado.frente ? [-14, 0, 14].map((dy) => ({ x: lado - 2, y: a.y + dy })) : [[a.x, 1], [a.x, lado - 2], [1, a.y], [lado - 2, a.y]].map(([x, y]) => ({ x, y }));
  return destinos.map((b, k) => {
    const largo = Math.hypot(b.x - a.x, b.y - a.y);
    const [ux, uy] = [(b.x - a.x) / largo, (b.y - a.y) / largo];
    const puntos = [];
    for (let d = 2.7, n = k * 1000; d < largo - 2.3; d += 0.4, n++) {
      const desvio = (ruido(d / 7, k * 31, 90) - 0.5) * 5.5 * Math.min(1, d / 6, (largo - d) / 6);
      const p = { x: a.x + ux * d - uy * desvio, y: a.y + uy * d + ux * desvio, d, n, roto: ruido(d / 4, k * 17, 91) < 0.34 };
      if (!terreno[Math.round(p.y) * lado + Math.round(p.x)]) puntos.push(p);
    }
    return puntos;
  });
}

/** Sombras y luces de las lomas, como en un mapa en relieve. Los montes levantan el suelo que los rodea; el agua lo hunde. */
function pintarRelieve(estado) {
  const { lado, terreno } = estado;
  const sal = Math.abs(estado.semilla ?? 0) % 9973;
  const borroso = (tipo) => {
    let m = Float32Array.from(terreno, (t) => (t === tipo ? 1 : 0));
    for (const paso of [1, lado]) {
      const otra = new Float32Array(lado * lado);
      for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
        let suma = 0;
        for (let k = -2; k <= 2; k++) { const [u, v] = paso === 1 ? [x + k, y] : [x, y + k]; if (u >= 0 && v >= 0 && u < lado && v < lado) suma += m[v * lado + u]; }
        otra[y * lado + x] = suma / 5;
      }
      m = otra;
    }
    return m;
  };
  const [monte, agua] = [borroso(estado.frente ? -1 : 1), borroso(2)]; // la muralla del castillo no es una loma
  const en = (m, x, y) => {
    const [fx, fy] = [Math.min(lado - 1.001, Math.max(0, x - 0.5)), Math.min(lado - 1.001, Math.max(0, y - 0.5))];
    const [i, j] = [Math.floor(fx), Math.floor(fy)];
    const [u, v] = [fx - i, fy - j];
    return (m[j * lado + i] * (1 - u) + m[j * lado + i + 1] * u) * (1 - v) + (m[(j + 1) * lado + i] * (1 - u) + m[(j + 1) * lado + i + 1] * u) * v;
  };
  const n = lado * RELIEVE + 1;
  const altura = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [x, y] = [i / RELIEVE, j / RELIEVE];
    altura[j * n + i] = ruido(x / 10, y / 10, sal) + ruido(x / 4, y / 4, sal + 1) * 0.42 + ruido(x / 1.5, y / 1.5, sal + 2) * 0.1 + en(monte, x, y) * 1.5 - en(agua, x, y) * 0.9;
  }
  const lienzo = new OffscreenCanvas(n - 1, n - 1);
  const c = lienzo.getContext('2d');
  const imagen = c.createImageData(n - 1, n - 1);
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const cuesta = Math.max(-1, Math.min(1, (altura[(j + 1) * n + i + 1] - altura[j * n + i]) * 13));
    const bajo = Math.max(0, Math.min(0.13, (0.62 - altura[j * n + i]) * 0.3)); // lo hondo queda más oscuro
    const fuerza = cuesta > 0 ? cuesta * 0.3 - bajo : cuesta * 0.38 - bajo;
    const k = (j * (n - 1) + i) * 4;
    const [r, g, b] = fuerza > 0 ? [255, 238, 196] : [4, 8, 16];
    imagen.data[k] = r; imagen.data[k + 1] = g; imagen.data[k + 2] = b; imagen.data[k + 3] = Math.abs(fuerza) * 255;
  }
  c.putImageData(imagen, 0, 0);
  return lienzo;
}

function crearTexturas(escena) {
  const hacer = (nombre, ancho, alto, dibujar) => {
    const lienzo = escena.textures.createCanvas(nombre, ancho, alto);
    dibujar(lienzo.getContext());
    lienzo.refresh();
  };
  const LADO = 16 * T;
  hacer('pasto', LADO, LADO, (c) => {
    c.fillStyle = '#42583e';
    c.fillRect(0, 0, LADO, LADO);
    // Cada mancha se repite en los bordes para que no se noten las uniones.
    const repetido = (x, y, f) => { for (const dx of [-LADO, 0, LADO]) for (const dy of [-LADO, 0, LADO]) f(x + dx, y + dy); };
    // Manchas grandes y sin borde: el pasto cambia de tono de a poco.
    for (let i = 0; i < 80; i++) {
      const rgb = fijo(i, 0) < 0.5 ? '104,134,84' : '20,34,26';
      const r = 45 + fijo(i, 3) * 95;
      repetido(fijo(i, 1) * LADO, fijo(i, 2) * LADO, (x, y) => {
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb},0.2)`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      });
    }
    // Grano fino: tierra y brotes.
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = fijo(i, 50) < 0.5 ? 'rgba(18,28,20,0.3)' : 'rgba(150,170,118,0.2)';
      c.fillRect(fijo(i, 51) * LADO, fijo(i, 52) * LADO, 1 + fijo(i, 53) * 1.6, 1 + fijo(i, 54) * 1.6);
    }
    // Piedritas con su sombra.
    for (let i = 0; i < 120; i++) {
      const [x, y, r] = [fijo(i, 55) * (LADO - 8) + 4, fijo(i, 56) * (LADO - 8) + 4, 0.9 + fijo(i, 57) * 1.6];
      c.fillStyle = 'rgba(10,14,12,0.4)'; c.beginPath(); c.arc(x + 0.8, y + 0.9, r, 0, 7); c.fill();
      c.fillStyle = 'rgba(150,152,132,0.5)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    // Matas: varias hojas que nacen del mismo punto, oscuras abajo y claras en la punta.
    for (let i = 0; i < 560; i++) {
      const hojas = 3 + Math.floor(fijo(i, 6) * 3);
      repetido(fijo(i, 8) * LADO, fijo(i, 9) * LADO, (x, y) => {
        for (let k = 0; k < hojas; k++) {
          const [dx, h] = [(k - (hojas - 1) / 2) * 2.6 + (fijo(i, 20 + k) - 0.5) * 2, 4 + fijo(i, 30 + k) * 6];
          c.lineCap = 'round';
          c.strokeStyle = 'rgba(22,38,26,0.55)'; c.lineWidth = 1.7;
          c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * 0.4, y - h * 0.6, x + dx, y - h); c.stroke();
          c.strokeStyle = fijo(i, 7) < 0.6 ? 'rgba(126,158,98,0.5)' : 'rgba(164,176,104,0.42)'; c.lineWidth = 0.9;
          c.beginPath(); c.moveTo(x + dx * 0.5, y - h * 0.55); c.lineTo(x + dx, y - h); c.stroke();
        }
      });
    }
  });

  const forma = (c, color, puntos) => {
    c.fillStyle = color;
    c.beginPath();
    puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
  };
  const suave = (c, x, y, rx, ry, alfa) => { c.fillStyle = `rgba(4,6,9,${alfa})`; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const circulo = (c, color, x, y, r) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const trazo = (c, color, ancho, ...p) => {
    c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = 'round';
    c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  };
  // Montes con dos picos, caras de luz y sombra, vetas y piedras sueltas al pie.
  for (let v = 0; v < MONTES; v++) {
    hacer(`monte${v}`, 72, 78, (c) => {
      const pico = 27 + fijo(v, 1) * 14;
      const alto = 4 + fijo(v, 2) * 12;
      const centro = 44 + fijo(v, 3) * 8;
      const lado = v % 2 ? 1 : -1;
      const chico = 36 + lado * (17 + fijo(v, 4) * 5);
      const altoChico = 28 + fijo(v, 5) * 12;
      suave(c, 38, 69, 34, 8, 0.4);
      forma(c, '#171b20', [[4, 66], [11, 36], [pico, alto], [55, 30], [68, 65], [52, 74], [18, 74]]);
      forma(c, '#5d666d', [[7, 63], [13, 37], [pico, alto + 3], [pico + 4, centro], [22, 71]]);
      forma(c, '#363d44', [[pico, alto + 3], [54, 32], [65, 63], [50, 71], [22, 71], [pico + 4, centro]]);
      forma(c, '#454e55', [[pico, alto + 3], [54, 32], [48, 46], [pico + 4, centro]]);
      forma(c, '#828c92', [[13, 37], [pico, alto + 3], [pico + 1, alto + 18], [19, 46]]);
      forma(c, '#aeb7bb', [[pico - 6, alto + 11], [pico, alto + 3], [pico + 1, alto + 14], [pico - 5, alto + 19]]);
      forma(c, '#171b20', [[chico - 13, 72], [chico - 3, altoChico], [chico + 13, 72]]);
      forma(c, '#6d767c', [[chico - 11, 70], [chico - 3, altoChico + 3], [chico, 70]]);
      forma(c, '#3b434a', [[chico - 3, altoChico + 3], [chico + 11, 70], [chico, 70]]);
      c.strokeStyle = 'rgba(12,15,18,0.45)';
      c.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) {
        const [x, y] = [18 + fijo(v, 10 + k) * 34, 38 + fijo(v, 20 + k) * 22];
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4, y + 7); c.lineTo(x + 1, y + 13); c.stroke();
      }
      c.fillStyle = 'rgba(96,118,78,0.5)';
      for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(12 + fijo(v, 30 + k) * 46, 62 + fijo(v, 36 + k) * 9, 5, 2, 0, 0, 7); c.fill(); }
      for (let k = 0; k < 3; k++) {
        const [x, y] = [8 + fijo(v, 50 + k) * 54, 71 + fijo(v, 54 + k) * 4];
        forma(c, '#20262b', [[x - 4, y + 2], [x, y - 4], [x + 5, y + 2]]);
        forma(c, '#7b858b', [[x - 3, y + 1], [x, y - 3], [x + 1, y + 1]]);
      }
    });
  }
  // Cumbres: una sola montaña grande con crestas, laderas en capas y nieve arriba en algunas.
  for (let v = 0; v < CUMBRES; v++) {
    hacer(`cumbre${v}`, 176, 168, (c) => {
      const [px, py] = [74 + fijo(v, 1) * 30, 8 + fijo(v, 2) * 14];
      const [bi, bd] = [[8 + fijo(v, 3) * 8, 146], [168 - fijo(v, 4) * 8, 146]];
      const hi = [bi[0] + 26 + fijo(v, 5) * 14, 62 + fijo(v, 6) * 24]; // hombros
      const hd = [bd[0] - 26 - fijo(v, 7) * 14, 58 + fijo(v, 8) * 28];
      const filo = [[px, py], [px + 8, py + 30], [px - 5, py + 62], [px + 12, py + 96], [px + 2, 156]]; // la arista que separa luz y sombra
      suave(c, 92, 150, 84, 14, 0.45);
      forma(c, '#15191e', [[bi[0] - 3, bi[1] + 4], [hi[0] - 3, hi[1] - 3], [px, py - 4], [hd[0] + 3, hd[1] - 3], [bd[0] + 3, bd[1] + 4], [128, 160], [50, 160]]);
      forma(c, '#646d74', [bi, hi, ...filo, [52, 157]]);
      forma(c, '#363d44', [filo[0], hd, bd, [126, 157], ...filo.slice(1).reverse()]);
      // Laderas: pliegues que bajan desde la arista, claros de un lado y más hondos del otro.
      for (let k = 0; k < 5; k++) {
        const [x, y] = [px - 6 - fijo(v, 20 + k) * 34, py + 24 + k * 22];
        forma(c, k % 2 ? '#7f898f' : '#717a81', [[x, y], [x - 10 - fijo(v, 26 + k) * 16, y + 34], [x + 5, y + 26]]);
        const [u, w] = [px + 16 + fijo(v, 32 + k) * 32, py + 26 + k * 22];
        forma(c, k % 2 ? '#2b3137' : '#454e56', [[u, w], [u + 14 + fijo(v, 38 + k) * 14, w + 36], [u - 3, w + 26]]);
      }
      forma(c, '#98a2a8', [hi, [px, py], [px + 1, py + 22], [hi[0] + 12, hi[1] + 14]]);
      if (v % 5 < 3) { // nieve
        forma(c, '#e8eef2', [[px, py], [px - 17, py + 26], [px - 10, py + 23], [px - 6, py + 34], [px + 3, py + 24], [px + 6, py + 26]]);
        forma(c, '#a9b8c6', [[px, py], [px + 6, py + 26], [px + 11, py + 21], [px + 15, py + 30], [px + 20, py + 23]]);
      }
      c.strokeStyle = 'rgba(12,15,18,.4)'; c.lineWidth = 1.6;
      for (let k = 0; k < 7; k++) { const [x, y] = [34 + fijo(v, 50 + k) * 108, 78 + fijo(v, 58 + k) * 56]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y + 10); c.lineTo(x + 1, y + 20); c.stroke(); }
      for (let k = 0; k < 9; k++) { const [x, y] = [18 + fijo(v, 70 + k) * 140, 146 + fijo(v, 80 + k) * 12]; forma(c, '#1d2328', [[x - 7, y + 4], [x, y - 7], [x + 8, y + 4]]); forma(c, k % 3 ? '#727c83' : '#5b7050', [[x - 5, y + 2], [x, y - 5], [x + 2, y + 2]]); }
    });
  }
  hacer('arbolMuerto', 56, 72, (c) => {
    suave(c, 32, 65, 18, 5, 0.4);
    const rama = (ancho, ...p) => { trazo(c, '#17100b', ancho + 2.5, ...p); trazo(c, '#4b392a', ancho, ...p); };
    rama(3, [27, 40], [14, 26], [7, 24]); rama(3, [28, 34], [41, 22], [50, 21]); rama(2, [15, 27], [13, 15]); rama(2, [40, 23], [42, 11]);
    rama(7, [28, 64], [27, 46], [29, 28]); rama(3, [29, 30], [25, 14], [29, 5]); rama(1.500, [26, 17], [18, 9]);
    trazo(c, '#7c634b', 1.6, [26, 62], [25, 46], [27, 31]);
    for (const l of [-9, 9]) trazo(c, '#17100b', 3, [28, 63], [28 + l, 68]);
  });
  // El bosque de la cueva: pinos negros y troncos pelados, con la punta corrida para que no parezcan una fila.
  for (let v = 0; v < ARBOLES; v++) {
    hacer(`arbol${v}`, 76, 108, (c) => {
      const cx = 38;
      suave(c, cx, 96, 27, 8, 0.45);
      const [negro, sombra, medio, claro] = [['#0a1012', '#16252a', '#24393c', '#3f5d58'], ['#0c0d16', '#1b1c30', '#2c2d49', '#4d4f74'], ['#0b100c', '#18261a', '#293d2a', '#4a6545']][v % 3];
      if (v > 2) {
        const rama = (ancho, ...p) => { trazo(c, '#0b0908', ancho + 3, ...p); trazo(c, '#382c25', ancho, ...p); };
        const l = v === 3 ? 1 : -1;
        rama(4, [cx, 52], [cx - l * 18, 34], [cx - l * 28, 32]); rama(4, [cx, 42], [cx + l * 16, 24], [cx + l * 27, 24]); rama(2.5, [cx - l * 18, 34], [cx - l * 19, 18]); rama(2.5, [cx + l * 16, 24], [cx + l * 17, 9]);
        rama(10, [cx, 95], [cx - l * 2, 66], [cx + l, 38]); rama(4, [cx + l, 40], [cx - l * 4, 20], [cx, 5]);
        trazo(c, '#6b584a', 2, [cx - 3, 92], [cx - 4 - l, 66], [cx - 2, 42]);
        for (const k of [-13, 13]) trazo(c, '#0b0908', 4, [cx, 93], [cx + k, 99]);
        return;
      }
      trazo(c, '#0b0908', 11, [cx, 97], [cx, 74]); trazo(c, '#33271f', 7, [cx, 96], [cx, 74]);
      for (let k = 0; k < 3; k++) {
        const [base, alto, ancho] = [84 - k * 23, 40 - k * 3, 33 - k * 8];
        const punta = cx + (fijo(v, 60 + k) - 0.5) * 7;
        forma(c, negro, [[cx - ancho - 2, base + 2], [punta, base - alto - 3], [cx + ancho + 2, base + 2], [cx + ancho * 0.35, base - 3], [cx, base + 5], [cx - ancho * 0.4, base - 3]]);
        forma(c, medio, [[cx - ancho, base], [punta, base - alto], [cx, base + 2], [cx - ancho * 0.4, base - 5]]);
        forma(c, sombra, [[cx + ancho, base], [punta, base - alto], [cx, base + 2], [cx + ancho * 0.35, base - 5]]);
        forma(c, claro, [[cx - ancho * 0.8, base - 4], [punta, base - alto], [punta - 1, base - alto * 0.55]]);
      }
    });
  }
  // Losas de los caminos viejos: gastadas, con el canto a la vista y musgo en las juntas.
  for (let v = 0; v < LOSAS; v++) {
    hacer(`losa${v}`, 44, 40, (c) => {
      const p = Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * 6.283 + fijo(v, k) * 0.5; const r = 0.72 + fijo(v, 10 + k) * 0.28; return [22 + Math.cos(a) * 17 * r, 17 + Math.sin(a) * 12 * r]; });
      suave(c, 23, 22, 19, 12, 0.32);
      forma(c, '#1e2224', p.map(([x, y]) => [x, y + 3.5]));
      forma(c, ['#727a70', '#6a726c', '#7c8072', '#656d6a'][v], p);
      forma(c, ['#8d9486', '#848b82', '#96987f', '#7d857f'][v], p.map(([x, y]) => [22 + (x - 22) * 0.76 - 1.6, 17 + (y - 17) * 0.76 - 1.4]));
      c.strokeStyle = 'rgba(20,24,24,0.55)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(14 + fijo(v, 20) * 10, 9); c.lineTo(20 + fijo(v, 21) * 6, 17); c.lineTo(17 + fijo(v, 22) * 12, 25); c.stroke();
      c.fillStyle = 'rgba(86,118,66,0.6)';
      for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(8 + fijo(v, 30 + k) * 28, 24 + fijo(v, 33 + k) * 5, 4.5, 2.2, 0, 0, 7); c.fill(); }
    });
  }
  // La plaza del núcleo: tierra apisonada y tres anillos de losas, los de afuera ya rotos.
  const anillos = (c, pintar) => {
    [[80, 30], [118, 34], [158, 34]].forEach(([r, ancho], anillo) => {
      const n = Math.round((6.283 * r) / 46);
      for (let k = 0; k < n; k++) {
        if (fijo(k, anillo, 70) < anillo * 0.16) continue;
        const [a0, a1] = [((k + 0.06) / n) * 6.283 + anillo * 0.4, ((k + 0.94) / n) * 6.283 + anillo * 0.4];
        pintar(a0, a1, r - ancho / 2 + fijo(k, anillo, 71) * 4, r + ancho / 2 - fijo(k, anillo, 72) * 5, fijo(k, anillo, 73));
      }
    });
  };
  const gajo = (c, a0, a1, r0, r1, dy = 0) => { c.beginPath(); c.arc(0, dy, r1, a0, a1); c.arc(0, dy, r0, a1, a0, true); c.closePath(); };
  hacer('plaza', 420, 420, (c) => {
    c.translate(210, 210);
    const g = c.createRadialGradient(0, 0, 30, 0, 0, 208);
    g.addColorStop(0, 'rgba(34,28,22,0.9)'); g.addColorStop(0.7, 'rgba(38,32,24,0.6)'); g.addColorStop(1, 'rgba(38,32,24,0)');
    c.fillStyle = g; c.fillRect(-210, -210, 420, 420);
    anillos(c, (a0, a1, r0, r1, tono) => {
      gajo(c, a0, a1, r0, r1, 6); c.fillStyle = '#15181a'; c.fill();
      gajo(c, a0, a1, r0, r1); c.fillStyle = ['#6b7269', '#747a6d', '#62696a', '#7b7d6c'][Math.floor(tono * 4)]; c.fill();
      // La luz pega en el borde de arriba a la izquierda de cada losa.
      gajo(c, a0 + 0.02, a1 - 0.02, r0 + 4, r1 - 4, -2); c.fillStyle = 'rgba(214,214,186,0.14)'; c.fill();
      if (tono < 0.3) { c.strokeStyle = 'rgba(16,18,18,0.5)'; c.lineWidth = 1.5; const m = (a0 + a1) / 2; c.beginPath(); c.moveTo(Math.cos(m) * r0, Math.sin(m) * r0); c.lineTo(Math.cos(m + 0.05) * r1, Math.sin(m + 0.05) * r1); c.stroke(); }
    });
    c.fillStyle = 'rgba(80,112,62,0.5)';
    for (let i = 0; i < 26; i++) { const [a, r] = [fijo(i, 80) * 6.283, 70 + fijo(i, 81) * 110]; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 5 + fijo(i, 82) * 6, 3, a, 0, 7); c.fill(); }
  });
  // Surcos por donde la brasa del núcleo se mete en la piedra.
  hacer('plazaBrasa', 420, 420, (c) => {
    c.translate(210, 210); c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const p = [48, 96, 136, 176].map((r, k) => [Math.cos(a + (k % 2 ? 0.07 : -0.05)) * r, Math.sin(a + (k % 2 ? 0.07 : -0.05)) * r]);
      for (const [ancho, color] of [[11, 'rgba(255,120,40,0.16)'], [5, 'rgba(255,150,60,0.4)'], [1.8, 'rgba(255,214,150,0.85)']]) {
        c.strokeStyle = color; c.lineWidth = ancho; c.beginPath(); p.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
      }
    }
  });
  // El suelo de una hoguera: ceniza mientras está apagada, y flores cuando vuelve a arder.
  const alfombra = (nombre, centro, borde, pintar) => hacer(nombre, 360, 360, (c) => {
    c.translate(180, 180);
    const g = c.createRadialGradient(0, 0, 20, 0, 0, 178);
    g.addColorStop(0, centro); g.addColorStop(0.6, borde); g.addColorStop(1, borde.replace(/[\d.]+\)$/, '0)'));
    c.fillStyle = g; c.fillRect(-180, -180, 360, 360);
    for (let i = 0; i < 90; i++) { const [a, r] = [fijo(i, 85) * 6.283, 46 + Math.sqrt(fijo(i, 86)) * 112]; pintar(c, Math.cos(a) * r, Math.sin(a) * r, i); }
  });
  alfombra('ceniza', 'rgba(14,13,16,0.85)', 'rgba(30,29,34,0.55)', (c, x, y, i) => {
    c.fillStyle = i % 3 ? 'rgba(150,148,150,0.3)' : 'rgba(8,8,10,0.6)';
    c.beginPath(); c.ellipse(x, y, 2 + fijo(i, 87) * 5, 1.5 + fijo(i, 88) * 2.5, fijo(i, 89) * 3, 0, 7); c.fill();
  });
  alfombra('brote', 'rgba(60,44,24,0.5)', 'rgba(104,156,74,0.5)', (c, x, y, i) => {
    if (i % 3 === 0) { c.strokeStyle = 'rgba(40,74,40,0.9)'; c.lineWidth = 2.4; c.lineCap = 'round'; for (const dx of [-5, 0, 5]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y - 11); c.stroke(); } return; }
    circulo(c, 'rgba(24,44,28,0.7)', x, y + 1.5, 4.4);
    circulo(c, ['#f3e9c9', '#e8b64a', '#d8b8ec', '#ff9d6c'][i % 4], x, y, 3.6);
    circulo(c, '#fff6dd', x - 0.8, y - 0.8, 1.3);
  });
  hacer('pastizal', 36, 40, (c) => {
    suave(c, 18, 33, 12, 4, 0.3);
    for (const [x, y] of [[5, 16], [10, 7], [17, 3], [24, 8], [31, 15], [14, 13], [22, 14]]) {
      trazo(c, '#1c3022', 3.4, [18, 33], [(18 + x) / 2 + (x - 18) * 0.1, (33 + y) / 2], [x, y]);
      trazo(c, '#5f8a52', 1.7, [18, 33], [(18 + x) / 2 + (x - 18) * 0.1, (33 + y) / 2], [x, y]);
    }
    trazo(c, '#9dbb78', 1, [17, 12], [17, 4]); trazo(c, '#9dbb78', 1, [10, 13], [10, 8]);
  });
  hacer('tocon', 36, 32, (c) => {
    suave(c, 19, 25, 15, 5, 0.38);
    trazo(c, '#1d140d', 4, [9, 25], [14, 20]); trazo(c, '#1d140d', 4, [28, 26], [23, 20]);
    c.fillStyle = '#3f2e20'; c.fillRect(10, 12, 16, 12);
    c.fillStyle = '#8b6b48'; c.beginPath(); c.ellipse(18, 12, 8, 4.5, 0, 0, 7); c.fill();
    c.strokeStyle = '#5a412a'; c.lineWidth = 1; c.beginPath(); c.ellipse(18, 12, 4.500, 2.300, 0, 0, 7); c.stroke();
  });
  hacer('roca', 44, 44, (c) => {
    suave(c, 23, 36, 19, 6, 0.42);
    forma(c, '#1c2126', [[4, 35], [9, 17], [21, 6], [35, 15], [40, 34], [30, 39], [12, 39]]);
    forma(c, '#7d878d', [[7, 33], [11, 18], [21, 8], [23, 22], [15, 37]]);
    forma(c, '#4b545b', [[21, 8], [33, 16], [38, 33], [29, 37], [15, 37], [23, 22]]);
    forma(c, '#a9b2b6', [[11, 18], [21, 8], [22, 15], [14, 24]]);
  });
  hacer('helecho', 36, 36, (c) => {
    suave(c, 18, 28, 13, 4, 0.3);
    for (const [x, y] of [[4, 17], [9, 8], [18, 4], [27, 8], [32, 17]]) {
      trazo(c, '#1f3324', 5, [18, 28], [(18 + x) / 2, (28 + y) / 2 - 3], [x, y]);
      trazo(c, '#4f7a4b', 2.500, [18, 28], [(18 + x) / 2, (28 + y) / 2 - 3], [x, y]);
    }
  });
  hacer('mata', 32, 32, (c) => { circulo(c, '#26392a', 12, 20, 8); circulo(c, '#34503a', 19, 18, 8); circulo(c, '#55744f', 17, 15, 5); });
  for (const [nombre, petalo, centro] of [['flor', '#c9b8d8', '#e8b64a'], ['florOro', '#f0c95a', '#fff3c4']]) {
    hacer(nombre, 32, 34, (c) => { for (const [x, y] of [[9, 12], [19, 8], [22, 18]]) { trazo(c, '#35503a', 1.5, [x, y], [(x + 16) / 2, 30]); circulo(c, 'rgba(20,30,24,0.5)', x + 0.6, y + 0.8, 3.2); circulo(c, petalo, x, y, 2.8); circulo(c, centro, x, y, 1.1); } });
  }
  hacer('piedrita', 32, 32, (c) => { circulo(c, '#4a5259', 12, 19, 6); circulo(c, '#7d868b', 11, 17, 4); circulo(c, '#59626a', 21, 22, 4); });
  hacer('cactus', 48, 56, (c) => { const T = ['#2f4a2c', '#4f7f4a']; for (const [w, tinte] of [[11, T[0]], [8, T[1]]]) { trazo(c, tinte, w, [24, 50], [24, 10]); trazo(c, tinte, w * 0.75, [24, 34], [36, 34], [36, 20]); trazo(c, tinte, w * 0.75, [24, 40], [12, 40], [12, 28]); } trazo(c, 'rgba(190,220,150,.5)', 1.4, [22, 48], [22, 12]); circulo(c, '#f07a9a', 24, 6, 3); });
  hacer('hueso', 32, 32, (c) => { trazo(c, '#b9b29b', 3, [8, 22], [22, 13]); for (const [x, y] of [[7, 21], [9, 24], [21, 11], [24, 14]]) circulo(c, '#cfc8b0', x, y, 2.4); });
  hacer('tronco', 32, 32, (c) => { trazo(c, '#2c2118', 5, [16, 28], [15, 12]); trazo(c, '#2c2118', 2.5, [15, 18], [6, 9]); trazo(c, '#2c2118', 2.5, [15, 14], [23, 5]); trazo(c, '#5b4633', 1.5, [14, 27], [14, 13]); });
  hacer('hongo', 32, 32, (c) => { for (const [x, y, r] of [[11, 14, 6], [21, 19, 4.5]]) { trazo(c, '#a8a68c', 3, [x, y], [x, y + 8]); circulo(c, '#5f4a78', x, y, r); circulo(c, '#a48bc0', x - 1.5, y - 1.5, r * 0.35); } });
  hacer('junco', 32, 32, (c) => { for (const x of [9, 14, 19, 23]) { trazo(c, '#4c6b49', 1.6, [16, 29], [x, 9]); circulo(c, '#6b4a2e', x, 9, 2); } });
}
