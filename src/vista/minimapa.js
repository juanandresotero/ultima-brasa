import { porSalvar } from '../reglas/atrapados.js';
import { esCarcel } from './carcel.js';
import { CONSTRUCCIONES, ENEMIGOS } from '../datos.js';
import { apagada, objetivo } from '../reglas/misiones.js';
import { madriguerasDespiertas } from '../reglas/madrigueras.js';
import { alasSueltas } from '../reglas/vuelo.js';
import { biomaEn } from '../reglas/mundo.js';
import { HEROE } from '../datos.js';
import { dondeVaLaHorda } from '../reglas/hordas.js';
import { magiaDe } from '../reglas/heroe.js';
import { iluminada } from '../reglas/luz.js';
import { yacimientoEn } from '../reglas/estado.js';
import { BIOMA_COLOR, CASILLA } from './base.js';
import { colorDe, pintarSimbolo, simboloDe } from './simbolos.js';

const REFRESCO = 0.3; // segundos
const ESCALA = 1.5;

/** Mapita de Expansión: lo iluminado, las hogueras, los enemigos y dónde está la cámara. */
const MACIZO = { madera: [44, 74, 52], piedra: [150, 156, 160], hierro: [150, 88, 60], cristal: [96, 210, 208] }; // los yacimientos, por lo que dan
export class Minimapa {
  constructor(lienzo, alTocar) {
    this.lienzo = lienzo;
    this.espera = 0;
    const mover = (ev) => {
      if (!this.estado || !(ev.buttons & 1)) return;
      const r = lienzo.getBoundingClientRect();
      alTocar(((ev.clientX - r.left) / r.width) * this.estado.lado, ((ev.clientY - r.top) / r.height) * this.estado.lado);
    };
    lienzo.onpointerdown = mover;
    lienzo.onpointermove = mover;
  }

  armar(estado) {
    this.estado = estado.modo === 'expansion' ? estado : null;
    this.lienzo.hidden = !this.estado;
    if (!this.estado) return;
    this.lienzo.width = this.lienzo.height = estado.lado * ESCALA;
    this.fondo = new OffscreenCanvas(estado.lado, estado.lado);
    this.version = -1;
    this.datos = null;
    this.senda = null;
    const punto = ([r, g, b]) => ((255 << 24) | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
    this.colores = Uint32Array.from({ length: estado.lado ** 2 }, (_, i) => {
      if (estado.terreno[i] === 2) return punto([43, 100, 112]);
      if (estado.terreno[i] === 4) return punto(MACIZO[yacimientoEn(estado, i % estado.lado, Math.floor(i / estado.lado))?.tipo] ?? MACIZO.piedra);
      if (estado.terreno[i] === 1) return punto(esCarcel(estado) ? [96, 98, 110] : estado.huella ? [34, 52, 46] : [120, 128, 134]);
      return punto(BIOMA_COLOR[biomaEn(estado, i % estado.lado, Math.floor(i / estado.lado))].map((c) => c * 1.25));
    });
  }

  /** `focos`: dónde están pegando ahora. */
  avanzar(segundos, vista, focos) {
    if (!this.estado || (this.espera -= segundos) > 0) return;
    this.espera = REFRESCO;
    const { estado } = this;
    if (this.version !== estado.versionLuz) this.pintarFondo();
    const c = this.lienzo.getContext('2d');
    c.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
    c.clearRect(0, 0, estado.lado, estado.lado);
    c.imageSmoothingEnabled = false;
    c.drawImage(this.fondo, 0, 0);
    const punto = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x + 0.5, y + 0.5, r, 0, 7); c.fill(); };
    for (const o of estado.construcciones) if (CONSTRUCCIONES[o.tipo].luz) punto(o.x, o.y, o.tipo === 'nucleo' ? 2.8 : 1.3, '#ff9d3c');
    for (const p of estado.puertas ?? []) if (!p.abierta && !estado.islas) { c.fillStyle = '#c4a060'; for (const q of p.casillas) c.fillRect(q.x, q.y, 1.6, 1.6); }
    if (estado.puertas) { // el camino que falta, apenas insinuado
      c.globalCompositeOperation = 'destination-over'; c.drawImage(this.senda ??= dibujarSenda(estado), 0, 0); c.globalCompositeOperation = 'source-over';
    }
    for (const m of estado.espejos ?? []) punto(m.x, m.y, 1.8, m.puesto ? '#ffe27a' : '#8a6a34');
    for (const h of estado.hogueras) {
      if (!h.encendida) { pintarSimbolo(c, apagada(h) ? 'apagada' : 'hoguera', h.x + 0.5, h.y + 0.5, estado.lado * 0.04); continue; }
      punto(h.x, h.y, 3.6, '#ff9d3c');
      punto(h.x, h.y, 2, '#ffe2a1');
    }
    for (const m of estado.meteoritos) punto(m.x, m.y, 2.2, '#c58bff');
    for (const c of estado.caidos) punto(c.x, c.y, 1.2 + magiaDe(c.pieza) * 0.3, HEROE.magias[magiaDe(c.pieza)].color);
    for (const b of estado.bolsas) punto(b.x, b.y, 2.4, '#e8b64a');
    for (const h of estado.hallazgos ?? []) if (h.sinLeer) { // una carta: la hojita, que late
      const s = estado.lado * (0.036 + Math.sin(performance.now() / 240) * 0.005);
      punto(h.x, h.y, s * 1.25, 'rgba(255,157,60,.55)');
      c.fillStyle = '#1c0d05'; c.fillRect(h.x + 0.5 - s * 0.85, h.y + 0.5 - s, s * 1.7, s * 2);
      c.fillStyle = '#ffe9b4'; c.fillRect(h.x + 0.5 - s * 0.65, h.y + 0.5 - s * 0.8, s * 1.3, s * 1.6);
      c.fillStyle = '#c22a1c'; c.fillRect(h.x + 0.5, h.y + 0.5 + s * 0.1, s * 0.5, s * 0.5);
    }
    if (estado.cueva && !estado.cueva.vencida) punto(estado.cueva.x, estado.cueva.y, 3.2, '#9a5cff');
    const despiertas = madriguerasDespiertas(estado);
    for (const m of estado.madrigueras ?? []) if (m.vista) punto(m.x, m.y, 2.8, despiertas.includes(m) ? '#ff5a45' : '#7a3a36');
    if (estado.huella) {
      punto(estado.entrada.x, estado.entrada.y, 1.8, '#e8f2ff');
      for (const c of porSalvar(estado)) if (c.visto) punto(c.x, c.y, 2, '#e6e0ee');
      for (const c of estado.cofres) if (!c.abierto && iluminada(estado, c.x, c.y)) punto(c.x, c.y, 1.6, '#7df0ff');
    }
    if (estado.salida) punto(estado.salida.x, estado.salida.y, 3.4 + Math.sin(performance.now() / 260), '#ff5a40');
    if (estado.altar) punto(estado.altar.x, estado.altar.y, 2.2, '#ff8a2a');
    if (estado.portal) punto(estado.portal.x, estado.portal.y, 3, '#c58bff');
    const alas = alasSueltas(estado);
    if (alas) punto(alas.x, alas.y, 3 + Math.sin(performance.now() / 200) * 1.2, '#ffe27a');
    const meta = objetivo(estado);
    if (meta) {
      const [que, r] = [simboloDe(estado), estado.lado * 0.05];
      punto(meta.x, meta.y, r * (1.18 + Math.sin(performance.now() / 250) * 0.12), `#${colorDe(que).toString(16).padStart(6, '0')}`);
      punto(meta.x, meta.y, r, '#0a0d13');
      pintarSimbolo(c, que, meta.x + 0.5, meta.y + 0.5, r * 0.72);
    }
    const h = estado.heroe;
    if (h && !h.cautivo && !h.muertoHasta) {
      punto(h.x, h.y, 3, '#0b0f0d');
      punto(h.x, h.y, 2, '#ffffff');
    }
    for (const e of estado.enemigos) if (!ENEMIGOS[e.tipo].jefe && (!estado.huella || iluminada(estado, Math.round(e.x), Math.round(e.y)))) punto(e.x, e.y, 1.5, '#ff5a45');
    if (!estado.huella) this.pintarHorda(c, estado);
    this.pintarJefes(c, estado);
    this.late = !this.late;
    for (const f of focos) { c.strokeStyle = this.late ? '#ffffff' : '#ff2a1a'; c.lineWidth = 1.6; c.beginPath(); c.arc(f.x + 0.5, f.y + 0.5, estado.lado * (this.late ? 0.05 : 0.035), 0, 7); c.stroke(); }
    c.strokeStyle = 'rgba(255,226,161,.8)';
    c.lineWidth = 0.8;
    c.strokeRect(vista.x / CASILLA, vista.y / CASILLA, vista.width / CASILLA, vista.height / CASILLA);
  }

  /** Por dónde viene la horda: una cuña roja de ella hacia tu luz y, mientras se junta, los segundos que faltan. */
  pintarHorda(c, estado) {
    const h = dondeVaLaHorda(estado);
    if (!h) return;
    const { lado, nucleo } = estado;
    const [x, y, a] = [h.x + 0.5, h.y + 0.5, Math.atan2(nucleo.y - h.y, nucleo.x - h.x)];
    const late = 0.5 + Math.sin(performance.now() / 130) * 0.5;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const largo = Math.hypot(nucleo.x - h.x, nucleo.y - h.y);
    const g = c.createLinearGradient(0, 0, largo, 0);
    g.addColorStop(0, `rgba(255,50,24,${0.75 + late * 0.25})`);
    g.addColorStop(1, 'rgba(255,50,24,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, -lado * 0.075); c.lineTo(largo, 0); c.lineTo(0, lado * 0.075); c.fill();
    c.restore();
    if (h.faltan === undefined) return;
    c.fillStyle = '#b3180a'; c.beginPath(); c.arc(x, y, lado * (0.095 + late * 0.012), 0, 7); c.fill();
    c.strokeStyle = '#ffd9c8'; c.lineWidth = lado * 0.01; c.stroke();
    c.fillStyle = '#fff'; c.font = `700 ${lado * 0.13}px Bahnschrift, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(Math.ceil(h.faltan), x, y + lado * 0.008);
  }

  /** Los jefes van al final, por encima de todo: una cabeza con cuernos. Los dormidos, solo si el héroe o tu luz están cerca, y en hueco. */
  pintarJefes(c, estado) {
    const r = estado.lado * 0.024;
    const cabeza = (x, y, dormido) => {
      const p = [[-1.25, -1.5], [-0.55, -0.75], [0.55, -0.75], [1.25, -1.5], [1.05, 0.1], [0.45, 1.15], [-0.45, 1.15], [-1.05, 0.1]];
      c.beginPath();
      for (const [a, b] of p) c.lineTo(x + 0.5 + a * r, y + 0.5 + b * r);
      c.closePath();
      c.lineWidth = r * 0.75; c.strokeStyle = '#0a0508'; c.stroke();
      c.fillStyle = dormido ? '#3a1218' : '#ff3a2a'; c.fill();
      if (dormido) { c.lineWidth = r * 0.3; c.strokeStyle = '#ff5a45'; c.stroke(); return; }
      c.fillStyle = '#0a0508';
      for (const l of [-1, 1]) c.fillRect(x + 0.5 + l * r * 0.42 - r * 0.2, y + 0.5 - r * 0.2, r * 0.4, r * 0.4);
    };
    const h = estado.heroe;
    const cerca = ({ x, y }) => iluminada(estado, Math.round(x), Math.round(y)) || (h && Math.hypot(h.x - x, h.y - y) < 16);
    for (const n of estado.nidos ?? []) if (!n.despierto && n.miembros[0]?.tipo === 'jefe' && cerca(n)) cabeza(n.x, n.y, true);
    for (const e of estado.enemigos) if (ENEMIGOS[e.tipo].jefe && (!e.dormida || cerca(e))) cabeza(e.x, e.y, Boolean(e.dormida));
  }

  /** Copia el mapa iluminado en otro lienzo, para el mapa de viaje. */
  copiar(lienzo) {
    lienzo.width = lienzo.height = this.estado.lado;
    lienzo.getContext('2d').drawImage(this.fondo, 0, 0);
  }

  pintarFondo() {
    const { estado, colores } = this;
    this.version = estado.versionLuz;
    const ctx = this.fondo.getContext('2d');
    const datos = this.datos ??= ctx.createImageData(estado.lado, estado.lado);
    const puntos = new Uint32Array(datos.data.buffer); // de a un número por punto: se rehace en cada paso del héroe
    for (let i = 0; i < colores.length; i++) puntos[i] = estado.luz[i] ? colores[i] : 0;
    ctx.putImageData(datos, 0, 0);
  }
}

/** El dibujo del camino entero en gris oscuro: se ve para dónde sigue, no qué hay. */
function dibujarSenda({ lado, terreno, recorrido }) {
  const lienzo = new OffscreenCanvas(lado, lado);
  const c = lienzo.getContext('2d');
  c.fillStyle = 'rgba(120,96,140,.3)';
  for (let i = 0; i < lado * lado; i++) if (recorrido[i] >= 0 && terreno[i] !== 1) c.fillRect(i % lado, Math.floor(i / lado), 1, 1);
  return lienzo;
}
