import { CONSTRUCCIONES, CUEVA, HEROE, ISLAS } from '../datos.js';
import { daLuz, iluminada, radioLuz, radioNube } from '../reglas/luz.js';
import { biomaEn, lejania } from '../reglas/mundo.js';
import { CASILLA as T, COLOR, fijo, medio } from './base.js';
import { brilloDeHuella } from './cueva.js';
import { huecoDelSol } from './luz-sol.js';
import { tronar } from './sonido.js';
import { crearTiniebla } from './tiniebla.js';

const PX = 3; // puntos por casilla: el humo tapa que sean pocos
const REPINTA = 0.05; // segundos entre una pintada y otra: rehacer el manto en cada cuadro trababa
const OJOS = { pradera: 0xf2d16b, bosque: 0xffb03a, montania: 0xff6a4a, pantano: 0xa8f06a, abismo: 0xff5a8a, desierto: 0xffd05a };
export const FUERA = 14; // casillas de tiniebla por fuera del mapa: más de lo que la cámara llega a mostrar
const SE_VEN = 0.45; // de cada nido dormido asoma solo una parte de los ojos
// Los rayos que cruzan la tiniebla: cada cuántos segundos cae uno en lo que se ve (`adentro`: con los ojos del héroe metido en lo oscuro),
// cuánto dura y de qué colores (el del rayo y el de su centro).
export const RAYO = { cada: [2, 5.5], adentro: [1.3, 3.8], dura: 0.36, colores: [[0xa874ff, 0xeadcff], [0xff4a52, 0xffd2c8]] };
/** Qué tan encendido está un rayo según su edad: un golpe, un parpadeo y se va apagando. */
export const brilloRayo = (edad) => (!(edad < RAYO.dura) ? 0 : edad < 0.08 ? 1 : edad < 0.13 ? 0.12 : 1 - (edad - 0.13) / (RAYO.dura - 0.13));

/** El manto negro de Expansión y lo que se adivina adentro: ojos, destellos y rayos. */
export class Oscuridad {
  constructor(escena) {
    this.escena = escena;
    this.radios = new Map(); // id de la luz -> { x, y, radio, meta }
  }

  armar(estado) {
    this.imagen?.destroy();
    this.imagen = null;
    this.radios.clear();
    this.ojos = [];
    this.destellos = [];
    this.rayos = [];
    this.proximoRayo = 2;
    this.version = -1;
    this.firme = null;
    if (estado.modo !== 'expansion' || estado.amanecio || estado.luzTotal) return; // volvió el sol: no hay nada que tapar
    const { textures, add } = this.escena;
    if (textures.exists('manto')) textures.remove('manto');
    this.lienzo = textures.createCanvas('manto', estado.lado * PX, estado.lado * PX);
    // En el mundo la cámara puede asomarse un poco fuera del mapa: ahí también hay tiniebla, no un borde negro. En la cueva no se asoma.
    this.imagen = (crearTiniebla(this.escena, estado.lado, T, estado.huella ? 0 : FUERA) ?? add.image(0, 0, 'manto').setOrigin(0).setScale(T / PX)).setDepth(5);
    for (const nido of estado.nidos) {
      nido.miembros.forEach((m, i) => {
        if (i === 0 && m.tipo === 'jefe') this.ojos.push({ x: m.x, y: m.y, tam: 3, color: 0xff3a2a, fase: 0, nido });
        else if (fijo(m.x, m.y, i) < SE_VEN) this.ojos.push(ojo(estado, m.x, m.y, nido));
      });
    }
    // Ojos que no son de nadie: cuanto más lejos, más. No informan, inquietan.
    for (let y = 0; y < estado.lado; y++) {
      for (let x = 0; x < estado.lado; x++) {
        const d = lejania(estado, x, y);
        if (d > 13 && (estado.recorrido ? estado.recorrido[y * estado.lado + x] >= 0 : d < estado.lado / 2 - 1) && fijo(x, y, 20) < Math.min(0.15, (d - 11) * 0.0034)) this.ojos.push(ojo(estado, x, y));
      }
    }
  }

  /** `oido`: desde dónde se escucha, o nada si el juego está callado. */
  avanzar(estado, segundos, oido) {
    if (!this.imagen) return;
    this.tronar(estado, segundos, oido);
    const apagandose = estado.huella && this.version !== estado.versionLuz;
    if (this.version !== estado.versionLuz) this.revisar(estado);
    let cambio = this.luzDelHeroe(estado) || apagandose || this.debe;
    cambio = this.lucesDeBombas(estado) || cambio;
    cambio = this.lucesDelSol(estado) || cambio;
    for (const [id, r] of this.radios) {
      if (r.radio === r.meta) continue;
      cambio = true;
      const paso = segundos * (r.meta ? 9 : 14);
      r.radio = r.radio < r.meta ? Math.min(r.meta, r.radio + paso) : Math.max(r.meta, r.radio - paso);
      if (!r.radio) this.radios.delete(id);
    }
    this.debe = cambio;
    if (!cambio || (this.espera = (this.espera ?? 0) - segundos) > 0) return;
    this.espera = REPINTA;
    this.debe = false;
    this.pintar(estado);
  }

  /** Cada tanto cae un rayo en algún lugar oscuro de lo que se está viendo. Es solo para la vista: no toca el azar de las reglas. */
  tronar(estado, segundos, oido) {
    this.rayos = this.rayos.filter((r) => (r.edad += segundos) < RAYO.dura);
    if (estado.huella || (this.proximoRayo -= segundos) > 0) return; // en la cueva no hay cielo
    this.proximoRayo = RAYO.cada[0] + Math.random() * (RAYO.cada[1] - RAYO.cada[0]);
    const v = this.escena.cameras.main.worldView;
    for (let intento = 0; intento < 6; intento++) {
      const rayo = crearRayo(estado, (v.x + Math.random() * v.width) / T, (v.y + Math.random() * v.height) / T);
      if (!rayo) continue;
      this.rayos.push(rayo);
      if (oido) tronar({ x: rayo.ramas[0][0][0], y: rayo.ramas[0][0][1] }, oido);
      return;
    }
  }

  // El agujero de luz del héroe lo sigue de cerca, no de casilla en casilla. Devuelve si hay que repintar.
  luzDelHeroe({ heroe: h, huella }) {
    const radio = h && !h.cautivo && !h.muertoHasta ? Math.max(h.luz, huella ? CUEVA.luz : 0) : 0;
    let r = this.radios.get('heroe');
    if (!radio) {
      if (r) r.meta = 0;
      return false;
    }
    if (!r) this.radios.set('heroe', r = { x: h.x, y: h.y, radio: 0 });
    r.meta = radio;
    if (Math.hypot(h.x - r.x, h.y - r.y) < 0.2) return false;
    r.x = h.x;
    r.y = h.y;
    return true;
  }

  /** Los agujeros de las bombas de luz del héroe: la chispa que va rebotando y la zona que deja al explotar. Devuelve si hay que repintar. */
  lucesDeBombas({ bombas = [], destellos = [] }) {
    const vivas = new Set();
    let cambio = false;
    const poner = (id, o, radio) => {
      vivas.add(id);
      let r = this.radios.get(id);
      if (!r) this.radios.set(id, r = { x: o.x, y: o.y, radio: 0 });
      r.meta = radio;
      if (Math.hypot(o.x - r.x, o.y - r.y) < 0.2) return;
      [r.x, r.y, cambio] = [o.x, o.y, true];
    };
    bombas.forEach((b, i) => poner(`bomba-${i}`, b, HEROE.bomba.chispa));
    destellos.forEach((d) => poner(`destello-${d.x}-${d.y}`, d, radioNube(d)));
    for (const [id, r] of this.radios) if (/^(bomba|destello)-/.test(id) && !vivas.has(id)) r.meta = 0;
    return cambio;
  }

  /** El haz del sol perfora la oscuridad con su propia forma. Devuelve si hay que repintar: solo mientras se abre o se cierra. */
  lucesDelSol({ zonas = [], tiempo }) {
    const huecos = zonas.filter((z) => z.que === 'sol').map((z) => huecoDelSol(z, tiempo)).filter(Boolean);
    const firma = huecos.map(([p]) => p.x.toFixed(1)).join();
    const cambio = firma !== (this.firmaSol ?? '');
    [this.huecos, this.firmaSol] = [huecos, firma];
    return cambio;
  }

  revisar(estado) {
    const primera = this.version < 0;
    this.version = estado.versionLuz;
    for (const r of this.radios.values()) r.meta = 0;
    for (const c of estado.construcciones) {
      if (!daLuz(c)) continue;
      const luz = radioLuz(estado, c.tipo);
      const r = this.radios.get(c.id) ?? { x: c.x, y: c.y, radio: primera ? luz - 0.01 : 0 };
      r.meta = luz;
      this.radios.set(c.id, r);
    }
    // Los puentes de luz de las islas alumbran solos (reglas/luz.js): acá se les abre el mismo claro.
    if (estado.islas) for (const [k, p] of estado.puertas.entries()) if (p.abierta) for (let i = 0; i < p.casillas.length; i += 4) {
      const id = `puente-${k}-${i}`;
      const r = this.radios.get(id) ?? { ...p.casillas[i], radio: primera ? ISLAS.puenteAlumbra - 0.01 : 0 };
      r.meta = ISLAS.puenteAlumbra;
      this.radios.set(id, r);
    }
    const cerca = (h) => [...this.radios.values()].some((r) => Math.hypot(r.x - h.x, r.y - h.y) < r.meta + 11);
    this.destellos = estado.hallazgos.filter((h) => !h.visto && cerca(h));
    for (const o of this.ojos) o.apagado = o.nido?.despierto || iluminada(estado, o.x, o.y);
  }

  /** El manto con las luces que ya no cambian (casi todas): se pinta una vez y se reusa, porque en cada pintada solo se mueve la del héroe. */
  mantoFirme(L) {
    const quietas = [...this.radios].filter(([id, r]) => typeof id === 'number' && r.radio === r.meta);
    const firma = quietas.map(([id, r]) => `${id}:${r.radio}`).join();
    if (this.firme?.firma !== firma) {
      const lienzo = this.firme?.lienzo ?? new OffscreenCanvas(L, L);
      const ctx = lienzo.getContext('2d');
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, L, L);
      ctx.fillStyle = 'rgba(5,7,13,0.955)';
      ctx.fillRect(0, 0, L, L);
      ctx.globalCompositeOperation = 'destination-out';
      for (const [, r] of quietas) agujero(ctx, r);
      this.firme = { firma, lienzo };
    }
    return this.firme.lienzo;
  }

  pintar(estado) {
    const ctx = this.lienzo.getContext();
    const L = estado.lado * PX;
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(this.mantoFirme(L), 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    if (estado.huella) this.pintarHuella(ctx, estado, L);
    for (const [id, r] of this.radios) if (typeof id !== 'number' || r.radio !== r.meta) agujero(ctx, r);
    for (const hueco of this.huecos ?? []) { // tres pasadas, de afuera hacia adentro: el borde queda blando y el centro, limpio
      const [cx, cy] = ['x', 'y'].map((e) => hueco.reduce((s, p) => s + p[e], 0) / hueco.length);
      for (const [agranda, alfa] of [[1.14, 0.45], [1.05, 0.75], [0.96, 1]]) {
        ctx.fillStyle = `rgba(0,0,0,${alfa})`;
        ctx.beginPath();
        for (const p of hueco) ctx.lineTo((cx + (p.x - cx) * agranda + 0.5) * PX, (cy + (p.y - cy) * agranda + 0.5) * PX);
        ctx.fill();
      }
    }
    this.lienzo.refresh();
  }

  /** En la cueva: un punto por casilla recorrida, agrandado para que los bordes se fundan. La guarida deja ver un poco al dragón. */
  pintarHuella(ctx, estado, L) {
    const { lado, guarida, chispas } = estado;
    if (this.chico?.width !== lado) this.chico = new OffscreenCanvas(lado, lado); // cada cueva tiene su tamaño
    const { chico } = this;
    const c = chico.getContext('2d');
    const datos = c.createImageData(lado, lado);
    for (let i = 0; i < lado * lado; i++) datos.data[i * 4 + 3] = 235 * brilloDeHuella(estado, i);
    c.putImageData(datos, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(chico, 0, 0, L, L);
    const [cx, cy, r] = [(guarida.x + 0.5) * PX, (guarida.y + 0.5) * PX, 5 * PX];
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(0,0,0,${chispas ? 0.9 : 0.6})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  dibujar(g, { reloj, ver, lejos }, estado) {
    if (!this.imagen) return;
    for (const o of this.ojos) {
      if (o.apagado || !ver(o.x, o.y) || alSol(estado, o)) continue;
      // Cada par abre y cierra a su ritmo, y cada tanto pestañea.
      const abierto = Math.min(1, Math.max(0, Math.sin(reloj * o.ritmo + o.fase) * 3 + (o.nido ? 2.6 : 0.6))) * (Math.sin(reloj * 1.7 + o.fase * 9) > 0.985 ? 0.1 : 1);
      if (abierto > 0.05) dibujarOjos(g, medio(o.x) + (o.dx ?? 0), medio(o.y) + (o.dy ?? 0), o.tam, o.color, abierto, lejos); // de lejos son dos puntos: hay cientos, y cada óvalo cuesta
    }
    for (const r of this.rayos) dibujarRayo(g, r);
    for (const h of this.destellos) {
      if (!ver(h.x, h.y)) continue;
      const brillo = 0.45 + Math.sin(reloj * 2.4 + h.x) * 0.35;
      const [x, y, r] = [medio(h.x), medio(h.y), 7 + brillo * 6];
      g.fillStyle(COLOR.claro, brillo);
      g.fillTriangle(x - r, y, x, y - 2, x, y + 2).fillTriangle(x + r, y, x, y - 2, x, y + 2);
      g.fillTriangle(x, y - r * 1.4, x - 2, y, x + 2, y).fillTriangle(x, y + r * 1.4, x - 2, y, x + 2, y);
    }
  }
}

/** El claro que abre una luz en el manto. */
function agujero(ctx, { x, y, radio }) {
  const [cx, cy, r] = [(x + 0.5) * PX, (y + 0.5) * PX, Math.max(0.1, radio * 1.14 * PX)];
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.62, 'rgba(0,0,0,0.92)');
  g.addColorStop(0.86, 'rgba(0,0,0,0.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

const aOscuras = (estado, x, y) => x >= 0 && y >= 0 && x < estado.lado && y < estado.lado && !iluminada(estado, Math.round(x), Math.round(y)) && !alSol(estado, { x, y });
/** Adentro del haz del sol no quedan ojos sueltos: se ve lo que hay. */
const alSol = ({ zonas = [], tiempo }, { x, y }) => zonas.some((z) => z.que === 'sol' && tiempo < z.hasta - 0.5 && Math.hypot(z.x - x, z.y - y) < z.radio);

/** Un rayo que nace en (x, y), en casillas, y se quiebra hacia cualquier lado sin salir de lo oscuro. Si ahí hay luz, nada. */
function crearRayo(estado, x, y) {
  if (!aOscuras(estado, x, y)) return null;
  const tramo = (px, py, rumbo, pasos) => {
    const puntos = [[px, py]];
    for (let i = 0; i < pasos; i++) {
      rumbo += (Math.random() - 0.5) * 1.5;
      const largo = 0.45 + Math.random() * 0.6;
      [px, py] = [px + Math.cos(rumbo) * largo, py + Math.sin(rumbo) * largo];
      if (!aOscuras(estado, px, py)) break;
      puntos.push([px, py]);
    }
    return puntos;
  };
  const rumbo = Math.random() * Math.PI * 2;
  const tronco = tramo(x, y, rumbo, 6 + Math.floor(Math.random() * 6));
  if (tronco.length < 3) return null;
  const nudo = tronco[1 + Math.floor(Math.random() * (tronco.length - 2))];
  const ramas = [tronco, tramo(nudo[0], nudo[1], rumbo + (Math.random() < 0.5 ? 1 : -1) * (0.6 + Math.random() * 0.6), 3 + Math.floor(Math.random() * 3))];
  return { ramas, edad: 0, colores: RAYO.colores[Math.random() < 0.5 ? 0 : 1] };
}

/** El rayo: un resplandor ancho, el trazo de color y un hilo casi blanco en el medio. La rama sale más fina. */
function dibujarRayo(g, { ramas, edad, colores: [color, centro] }) {
  const brillo = brilloRayo(edad);
  if (!brillo) return;
  const [mx, my] = ramas[0][Math.floor(ramas[0].length / 2)];
  // El relámpago: por un instante el humo de alrededor toma el color del rayo.
  for (const radio of [6.2, 5.2, 4.3, 3.5, 2.8, 2.1, 1.5]) g.fillStyle(color, 0.022 * brillo).fillCircle(mx * T + T / 2, my * T + T / 2, T * radio);
  for (const [ancho, tono, alfa] of [[11, color, 0.13], [5, color, 0.45], [1.8, centro, 1]]) {
    ramas.forEach((puntos, i) => {
      g.lineStyle(ancho * (i ? 0.6 : 1), tono, alfa * brillo).beginPath();
      puntos.forEach(([x, y], k) => (k ? g.lineTo(x * T + T / 2, y * T + T / 2) : g.moveTo(x * T + T / 2, y * T + T / 2)));
      g.strokePath();
    });
  }
}

function ojo(estado, x, y, nido) {
  const d = lejania(estado, x, y);
  return {
    x, y, nido, color: OJOS[biomaEn(estado, x, y)], tam: 1.5 + fijo(x, y, 21) * (0.7 + d / 45), ritmo: 0.25 + fijo(x, y, 22) * 0.5,
    fase: fijo(x, y, 23) * 6.3, dx: (fijo(x, y, 24) - 0.5) * 26, dy: (fijo(x, y, 25) - 0.5) * 26,
  };
}

/** `sencillo`: dos puntos y nada más, para cuando hay una multitud. */
export function dibujarOjos(g, x, y, tam, color, abierto = 1, sencillo = false) {
  if (sencillo) {
    g.fillStyle(color, 0.95).fillRect(x - tam * 2.9, y - tam * 0.8, tam * 2, tam * 1.6).fillRect(x + tam * 0.9, y - tam * 0.8, tam * 2, tam * 1.6);
    return;
  }
  for (const l of [-1, 1]) {
    const ox = x + l * tam * 1.9;
    g.fillStyle(color, 0.16 * abierto).fillCircle(ox, y, tam * 2.6);
    g.fillStyle(color, 0.95).fillEllipse(ox, y, tam * 2.2, tam * 1.7 * abierto);
    if (tam > 2.2) g.fillStyle(0x120806).fillEllipse(ox, y, tam * 0.6, tam * 1.5 * abierto);
  }
}
