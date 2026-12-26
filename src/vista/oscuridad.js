import { CONSTRUCCIONES, CUEVA } from '../datos.js';
import { iluminada, radioLuz } from '../reglas/luz.js';
import { biomaEn, lejania } from '../reglas/mundo.js';
import { CASILLA as T, COLOR, fijo, medio } from './base.js';
import { brilloDeHuella } from './cueva.js';
import { crearTiniebla } from './tiniebla.js';

const PX = 3; // puntos por casilla: el humo tapa que sean pocos
const REPINTA = 0.05; // segundos entre una pintada y otra: rehacer el manto en cada cuadro trababa
const OJOS = { pradera: 0xf2d16b, bosque: 0xffb03a, montania: 0xff6a4a, pantano: 0xa8f06a, abismo: 0xff5a8a, desierto: 0xffd05a };
const SE_VEN = 0.45; // de cada nido dormido asoma solo una parte de los ojos

/** El manto negro de Expansión y lo que se adivina adentro: ojos y destellos. */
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
    this.version = -1;
    if (estado.modo !== 'expansion' || estado.amanecio) return; // volvió el sol: no hay nada que tapar
    const { textures, add } = this.escena;
    if (textures.exists('manto')) textures.remove('manto');
    this.lienzo = textures.createCanvas('manto', estado.lado * PX, estado.lado * PX);
    this.imagen = (crearTiniebla(this.escena, estado.lado, estado.lado * T) ?? add.image(0, 0, 'manto').setOrigin(0).setScale(T / PX)).setDepth(5);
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

  avanzar(estado, segundos) {
    if (!this.imagen) return;
    const apagandose = estado.huella && this.version !== estado.versionLuz;
    if (this.version !== estado.versionLuz) this.revisar(estado);
    let cambio = this.luzDelHeroe(estado) || apagandose || this.debe;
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

  revisar(estado) {
    const primera = this.version < 0;
    this.version = estado.versionLuz;
    for (const r of this.radios.values()) r.meta = 0;
    for (const c of estado.construcciones) {
      if (!CONSTRUCCIONES[c.tipo].luz) continue;
      const luz = radioLuz(estado, c.tipo);
      const r = this.radios.get(c.id) ?? { x: c.x, y: c.y, radio: primera ? luz - 0.01 : 0 };
      r.meta = luz;
      this.radios.set(c.id, r);
    }
    const cerca = (h) => [...this.radios.values()].some((r) => Math.hypot(r.x - h.x, r.y - h.y) < r.meta + 11);
    this.destellos = estado.hallazgos.filter((h) => !h.visto && cerca(h));
    for (const o of this.ojos) o.apagado = o.nido?.despierto || iluminada(estado, o.x, o.y);
  }

  pintar(estado) {
    const ctx = this.lienzo.getContext();
    const L = estado.lado * PX;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, L, L);
    ctx.fillStyle = 'rgba(5,7,13,0.955)';
    ctx.fillRect(0, 0, L, L);
    ctx.globalCompositeOperation = 'destination-out';
    if (estado.huella) this.pintarHuella(ctx, estado, L);
    for (const { x, y, radio } of this.radios.values()) {
      const [cx, cy, r] = [(x + 0.5) * PX, (y + 0.5) * PX, Math.max(0.1, radio * 1.14 * PX)];
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.62, 'rgba(0,0,0,0.92)');
      g.addColorStop(0.86, 'rgba(0,0,0,0.5)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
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

  dibujar(g, { reloj, ver }) {
    if (!this.imagen) return;
    for (const o of this.ojos) {
      if (o.apagado || !ver(o.x, o.y)) continue;
      // Cada par abre y cierra a su ritmo, y cada tanto pestañea.
      const abierto = Math.min(1, Math.max(0, Math.sin(reloj * o.ritmo + o.fase) * 3 + (o.nido ? 2.6 : 0.6))) * (Math.sin(reloj * 1.7 + o.fase * 9) > 0.985 ? 0.1 : 1);
      if (abierto > 0.05) dibujarOjos(g, medio(o.x) + (o.dx ?? 0), medio(o.y) + (o.dy ?? 0), o.tam, o.color, abierto);
    }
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
