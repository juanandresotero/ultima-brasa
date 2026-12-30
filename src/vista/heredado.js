// Cómo se ven las pasivas del legado del héroe (reglas/heredado.js): el campo de fuerza, la carga del golpe, el renacer y la estela de luz.
// Primero lo del mapa; al final, lo mismo con los ojos del héroe.
import { LEGADO } from '../datos.js';
import { pasiva } from '../reglas/heredado.js';
import { radioNube } from '../reglas/luz.js';
import { hacia, medio, T } from './base.js';
import { Malla, ver } from './malla.js';

const TAU = Math.PI * 2;
const [AZUL, CLARO, FUEGO, SOL] = [0x5fb4ff, 0xe6f6ff, 0xff8a2a, 0xffe2a1];
const BORDE = 0x17375c; // el contorno oscuro de lo que es de luz
const R = 30; // a qué distancia frena los golpes, en el mapa
const halo = (luz, x, y, r, color, alfa) => { luz.fillStyle(color, Math.min(1, alfa * 0.036)); for (let i = 15; i > 0; i--) luz.fillCircle(x, y, (r * i) / 15); };
const arco = (g, ancho, color, alfa, x, y, r, desde, hasta) => { g.lineStyle(ancho, color, alfa).beginPath(); g.arc(x, y, r, desde, hasta); g.strokePath(); };

/** Lo que lo acompaña siempre: los escuditos del campo, uno por golpe que aguanta, y la energía que se le junta antes del golpe cargado. */
export function dibujarHeredado(g, luz, fondo, h, x, y, reloj) {
  const campo = pasiva(h, 'sello');
  if (campo && h.campo) dibujarCampo(g, luz, fondo, h.campo, campo, x, y - 8, reloj);
  const golpe = pasiva(h, 'filo');
  if (golpe) dibujarCarga(g, luz, 1 - (h.carga ?? golpe.cada) / golpe.cada, x, y - 6, reloj);
  if (h.acomoda > 0) { halo(luz, x, y - 8, 44, SOL, 0.6); g.lineStyle(3, 0xffffff, 0.5 + 0.4 * Math.sin(reloj * 26)).strokeCircle(x, y - 8, R + 3); }
}

/** Un escudito de luz, de frente o de canto según `ancho` (de 0 a 1). `alfa`: apagado mientras se rehace. */
function dibujarEscudito(g, x, y, ancho, tam, alfa) {
  const punto = (px, py) => ({ x: x + px * ancho * tam, y: y + py * tam });
  const [izq, der] = [[punto(-6, -6), punto(0, -8), punto(0, 9), punto(-5, 3)], [punto(0, -8), punto(6, -6), punto(5, 3), punto(0, 9)]];
  g.fillStyle(CLARO, alfa).fillPoints(izq, true).fillStyle(AZUL, alfa).fillPoints(der, true);
  g.lineStyle(1.8, BORDE, alfa).strokePoints([izq[0], izq[1], der[1], der[2], izq[2], izq[3]], true);
}

/** El campo no se ve hasta que le pegan. Lo que se ve es cuántos golpes le quedan: un escudito por cada uno, girando a su alrededor. */
function dibujarCampo(g, luz, fondo, { golpes, falta }, { golpes: max, vuelve }, x, y, reloj) {
  for (let i = 0; i < Math.min(max, golpes + 1); i++) {
    const a = (i / max) * TAU + reloj * 1.1;
    const [px, py] = [x + Math.cos(a) * 27, y + 8 + Math.sin(a) * 11 + Math.sin(reloj * 2.4 + i * 2) * 1.5];
    const entero = i < golpes;
    const crece = entero ? 1 : 0.35 + 0.5 * (1 - falta / vuelve); // el que se está rehaciendo
    if (entero) halo(luz, px, py, 13, AZUL, 0.7);
    dibujarEscudito(Math.sin(a) < 0 ? fondo : g, px, py, 0.35 + 0.65 * Math.abs(Math.sin(a)), crece * (0.76 + 0.1 * Math.sin(a)), entero ? 1 : 0.4); // por detrás pasa tapado por él
  }
}

/** Las chispas que se le van juntando; con la carga llena, arde por dentro. `parte`: de 0 a 1. */
function dibujarCarga(g, luz, parte, x, y, reloj) {
  if (parte < 0.5) return;
  const llena = parte >= 1;
  const fuerza = (parte - 0.5) * 2;
  halo(luz, x, y, llena ? 30 + Math.sin(reloj * 9) * 3 : 20, FUEGO, llena ? 1.1 : fuerza * 0.4);
  for (let i = 0; i < (llena ? 7 : 4); i++) {
    const va = (reloj * (llena ? 1.7 : 0.9) + i * 0.37) % 1; // vienen de afuera hacia el pecho
    const [px, py] = hacia(x, y, i * 2.4 + va * 1.8, 25 * (1 - va) + 3);
    g.fillStyle(i % 2 ? SOL : FUEGO, va * (llena ? 1 : fuerza * 0.7)).fillCircle(px, py, 1.4 + va * 1.6);
  }
}

/** Los pasajeros, para la tabla de efectos del mapa: (g, datos, t de 0 a 1, luz). */
export const EFECTOS_HEREDADO = {
  /** Una placa curva aparece justo donde le pegaron, cede un poco y se apaga. */
  campoGolpe(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y) - 8];
    const queda = (1 - t) ** 1.5;
    halo(luz, ...hacia(x, y, d.angulo, R), 24, AZUL, 2 * queda);
    const [abre, grueso] = [0.5 + 0.45 * Math.min(1, t * 5), 9 * queda + 1];
    const borde = (r, gordo) => Array.from({ length: 13 }, (_, i) => { const k = i / 6 - 1; const [px, py] = hacia(x, y, d.angulo + k * abre, r + gordo * (1 - k * k)); return { x: px, y: py }; });
    const placa = [...borde(R - 3 * Math.sin(t * Math.PI), grueso / 2), ...borde(R - 3 * Math.sin(t * Math.PI), -grueso / 2).reverse()]; // gorda en el medio y afilada en las puntas
    g.lineStyle(3, BORDE, queda).strokePoints(placa, true).fillStyle(t < 0.2 ? 0xffffff : CLARO, queda).fillPoints(placa, true);
    for (const k of [-0.5, 0, 0.5]) g.lineStyle(2.2, CLARO, queda).lineBetween(...hacia(x, y, d.angulo + k, R + 8 + t * 10), ...hacia(x, y, d.angulo + k, R + 8 + t * 10 + 8 * (1 - t))); // las chispas saltan hacia quien pegó
    if (!d.roto) return;
    for (let i = 0; i < 12; i++) { // se hizo pedazos
      const a = (i / 12) * TAU + (i % 3) * 0.12;
      const [px, py] = hacia(x, y, a, R + t * (26 + (i % 4) * 9));
      const lado = 6.5 * (1 - t);
      g.fillStyle(i % 2 ? AZUL : CLARO, 1 - t).fillTriangle(...hacia(px, py, a + t * 5, lado), ...hacia(px, py, a + 2.2 + t * 5, lado), ...hacia(px, py, a + 4 + t * 5, lado * 0.7));
    }
  },
  campoVuelve(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y) - 8];
    halo(luz, x, y, R, AZUL, 0.9 * Math.sin(t * Math.PI));
    for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? AZUL : CLARO, 1 - t).fillCircle(...hacia(x, y, (i / 6) * TAU + t * 2, 26 * (1 - t) + 4), 2.2 * (1 - t) + 0.4); // la luz se junta de nuevo
  },
  golpeCargado(g, d, t, luz) {
    const [x, y] = [medio(d.ax), medio(d.ay) - 4];
    const sale = 1 - (1 - t) ** 3;
    halo(luz, x, y, 52, FUEGO, 3 * (1 - t));
    for (const [largo, ancho, color] of [[1.25, 15, FUEGO], [1, 8, SOL], [0.8, 3.5, 0xffffff]]) arco(g, ancho * (1 - t), color, 1 - t, medio(d.x), medio(d.y), Math.max(30, d.alcance * 22) + sale * 9, d.angulo - largo + t * 0.5, d.angulo + largo); // el tajo, ancho y de fuego
    for (let i = 0; i < 10; i++) { const a = d.angulo + (i / 10) * TAU; const de = hacia(x, y, a, 6 + sale * 18); g.fillStyle(i % 2 ? SOL : FUEGO, 1 - t).fillTriangle(...hacia(...de, a + Math.PI / 2, 4.5 * (1 - t)), ...hacia(...de, a - Math.PI / 2, 4.5 * (1 - t)), ...hacia(x, y, a, 16 + sale * (i % 2 ? 54 : 36))); }
    g.lineStyle(3 * (1 - t), 0xffffff, 1 - t).strokeCircle(x, y, 8 + sale * 34);
  },
  /** Renace: la luz se junta en él, sube una columna de fuego con dos alas y el estallido barre el piso. */
  heroeRenace(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y)];
    const junta = Math.min(1, t / 0.16);
    const abre = Math.max(0, (t - 0.12) / 0.88);
    const queda = 1 - abre;
    if (junta < 1) for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; g.lineStyle(2.5, SOL, junta).lineBetween(...hacia(x, y - 8, a, 90 * (1 - junta)), ...hacia(x, y - 8, a, 90 * (1 - junta) + 22)); }
    if (!abre) return;
    halo(luz, x, y - 10, T * 3, FUEGO, 1.1 * queda);
    halo(luz, x, y - 10, T * 0.9, 0xffffff, Math.max(0, 1 - abre * 5) * 3); // el fogonazo es un instante: enseguida se lo ve a él
    for (const [ancho, color, alfa] of [[40, FUEGO, 0.16], [22, SOL, 0.2], [7, 0xffffff, 0.35]]) luz.fillStyle(color, alfa * queda).fillRect(x - (ancho * queda) / 2, y - 260 * Math.min(1, abre * 5), ancho * queda, 260 * Math.min(1, abre * 5));
    const vuelo = Math.min(1, abre * 3.5); // las alas se abren de un golpe y se deshacen en brasas
    for (const lado of [-1, 1]) for (let i = 0; i < 8; i++) {
      const a = 0.12 - i * 0.2;
      const largo = (92 - Math.abs(i - 5) * 9) * vuelo;
      const de = [x + lado * 7, y - 14];
      const punta = [de[0] + lado * Math.cos(a) * largo, de[1] + Math.sin(a) * largo + abre * 12];
      g.fillStyle(i % 2 ? FUEGO : SOL, 0.85 * queda).fillTriangle(de[0], de[1] - 6, de[0], de[1] + 7, ...punta);
    }
    for (let k = 0; k < 3; k++) { const v = Math.max(0, abre - k * 0.1); if (v) g.lineStyle(7 * (1 - v) + 1, k ? FUEGO : SOL, 1 - v).strokeEllipse(x, y + 10, T * 7 * Math.sqrt(v), T * 4.6 * Math.sqrt(v)); }
    for (let i = 0; i < 18; i++) { const a = i * 2.4; g.fillStyle(i % 2 ? SOL : FUEGO, queda).fillCircle(x + Math.cos(a) * (14 + abre * 60 * ((i % 5) / 5 + 0.3)), y - abre * (40 + (i % 6) * 22), 3.4 * queda); }
  },
};

const NUBES = 60; // alcanza para la estela más larga: 24 segundos de caminata, un pedazo cada casilla y media
/** Lo mismo con sus ojos: los escuditos del campo le giran a la cintura, el borde de la vista se enciende solo cuando frena un golpe (#campo), y las nubes de las bombas flotan a la altura del pecho. */
export class Heredado3D {
  constructor(mundo) {
    this.mundo = mundo;
    const [izq, der] = [[[-0.07, 0.07, 0], [0, 0.095, 0.02], [0, -0.11, 0.02], [-0.058, -0.035, 0]], [[0, 0.095, 0.02], [0.07, 0.07, 0], [0.058, -0.035, 0], [0, -0.11, 0.02]]];
    const malla = new Malla();
    malla.cara(izq, 0x8fd0ff, [0, 0, -1]);
    malla.cara(der, 0x2f86ff, [0, 0, -1]);
    malla.crear(mundo, 'escudito-campo', { apaga: 0 });
    this.escuditos = Array.from({ length: Math.max(...LEGADO.sello.muta.golpes) }, () => mundo.addMesh(0, 0, 0, 'escudito-campo').setLighting(false).setDoubleSided().setBlendMode('ADD').setVisible(false));
    this.borde = document.getElementById('campo');
    this.nubes = Array.from({ length: NUBES }, () => mundo.addBillboard(0, 0, 0, 'luz').setOrigin(0.5, 0.5).setLighting(false).setBlendMode('ADD').setTint(0xffe9b8).setVisible(false));
    this.reloj = 0;
    this.destello = 0; // lo que le queda al fogonazo del último golpe parado
  }

  golpe() { this.destello = 1; }

  avanzar(h, { x, y, alto }, destellos, piso, reloj) {
    this.destello = Math.max(0, this.destello - Math.max(0, reloj - this.reloj) * 2.5);
    this.reloj = reloj;
    const campo = pasiva(h, 'sello');
    this.borde.style.opacity = (this.destello * 0.8).toFixed(2);
    const { golpes = 0, falta = 0 } = campo && !h.muertoHasta ? h.campo ?? {} : {};
    this.escuditos.forEach((m, i) => {
      const entero = i < golpes;
      ver(m, Boolean(campo && h.campo && !h.muertoHasta) && i < Math.min(campo.golpes, golpes + 1));
      if (!m.visible) return;
      const a = (i / campo.golpes) * TAU + reloj * 0.8;
      m.setPosition(x + Math.cos(a) * 1.7, alto - 0.42 + Math.sin(reloj * 1.6 + i * 2) * 0.03, y + Math.sin(a) * 1.7).setRotation(0, Math.PI / 2 - a, 0).setScale(entero ? 0.8 : 0.25 + 0.4 * (1 - falta / campo.vuelve)).setAlpha(entero ? 0.85 : 0.35);
    });
    // De la más grande a la más chica: a las bombas de verdad nunca les falta lugar.
    const nubes = [...destellos].sort((a, b) => radioNube(b) - radioNube(a)).flatMap((d) => (d.rastro ? [[d, 0]] : [[d, 0], [d, 1], [d, 2]]));
    this.nubes.forEach((malla, i) => {
      const [d, k] = nubes[i] ?? [];
      ver(malla, Boolean(d));
      if (!d) return;
      const r = radioNube(d);
      const [px, py] = d.rastro ? [d.x, d.y] : hacia(d.x, d.y, k * 2.1 + reloj * 0.15, r * 0.4);
      const tam = d.rastro ? r * 1.5 : r * 1.3;
      const cerca = Math.min(1, Math.max(0, Math.hypot(px - x, py - y) - 0.6) / 1.4); // encima de los ojos taparía todo
      malla.setPosition(px, piso(px, py) + 0.75 + Math.sin(reloj * 1.1 + k + d.x) * 0.12, py).setSize(tam, tam * 0.7).setAlpha((d.rastro ? 0.4 : 0.3) * Math.min(1, d.falta / 1.5) * cerca);
    });
  }
}
