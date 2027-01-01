// La llama encapsulada en pantalla: el altar en el mapa, la ventana donde se imbuye un arma y lo que se ve cuando pega una imbuida. Las reglas, en reglas/imbuir.js.
import { HEROE } from '../datos.js';
import { IMBUIR, VETAS } from '../datos-imbuir.js';
import { alMaximo, armasParaImbuir, trabaImbuir } from '../reglas/imbuir.js';
import { faltaParaLlama, llamaPara, nombrePieza, seImbuye } from '../reglas/heroe.js';
import { piezaEn } from '../reglas/fusion.js';
import { vetaDeArma } from '../reglas/veta.js';
import { figura, hacia, medio, T } from './base.js';
import { laminaPieza } from './laminas.js';
import { Malla } from './malla.js';
import { sonar } from './sonido.js';

const $ = (id) => document.getElementById(id);
const [FUEGO, CLARO, LUZ] = [0xff8a2a, 0xffd592, 0xfff6dc];
const TOPE = IMBUIR.parte.length;
const porciento = (n) => `${Math.round(IMBUIR.parte[n - 1] * 100)} %`;

const LLAMA = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 5h14v5H17zM19 1h10v4H19z" fill="#8f98a3"/><path d="M15 10h18c6 5 8 11 8 18 0 10-7 18-17 18S7 38 7 28c0-7 2-13 8-18z" fill="#16324a" stroke="#9fd0ff" stroke-width="2"/><path class="arde" d="M24 15c2 6 10 9 10 18a10 10 0 0 1-20 0c0-4 2-7 4-9 0 3 1 5 3 5 0-5 0-10 3-14z" fill="#ff8a2a"/><path class="arde" d="M24 26c1 3 5 5 5 9a5 5 0 0 1-10 0c0-4 4-5 5-9z" fill="#ffe9bd"/></svg>';
const RESIDUO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 32l6-14 9-8 6 12-4 16-10 3z" fill="#9fe0b8"/><path d="M14 18l9-8 1 15-9 4z" fill="#e6fff0"/><path d="M27 41l4-14 8-5 3 11-6 9z" fill="#6fb891"/><path d="M31 27l8-5-2 10-6 3z" fill="#c9f5da"/></svg>';

/** Qué hace la veta de un arma, con la fuerza que tiene: para la ficha de la mochila. */
export const dichoDeVeta = (pieza) => {
  const veta = VETAS[vetaDeArma(pieza)];
  return [veta.nombre, `${veta.texto} (veta ${pieza.veta} de ${TOPE})`];
};

/** El renglón de la ventana del héroe: lo que juntó y el botón que corresponde. */
export function loDeLaLlama(estado) {
  const h = estado.heroe;
  if (!seImbuye(estado) || (!h.imbuir && !llamaPara(h.piezas.arma))) return '';
  const tiene = { llamas: 0, residuos: 0, ...h.imbuir };
  const falta = faltaParaLlama(h);
  const cuenta = `<b>Llama encapsulada</b><span>${LLAMA}${tiene.llamas}</span><span>${RESIDUO}${tiene.residuos}</span>`;
  if (!tiene.altar) return `${cuenta}<small>${falta ? `Con todo lo puesto reliquia ancestral y de nivel ${HEROE.grados.length}, aparece. Se perdonan dos piezas de nivel ${HEROE.grados.length - 1}, y dos más si están en +5; el arma no. Te falta ${falta}.` : 'Tu equipo está listo: seguí peleando, que está por aparecer.'}</small>`;
  return `${cuenta}<button data-llama>${estado.altar ? 'Imbuir un arma' : 'Poner el altar'}</button>`;
}

export class VentanaImbuir {
  constructor(partida, html) {
    Object.assign(this, { partida, html, donde: null, hecha: null });
    $('imbuir').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('cerrar')) this.alternar(false);
      else if (b.dataset.arma) { this.donde = b.dataset.arma; this.hecha = null; } else if ('mover' in b.dataset) { this.alternar(false); this.poner(); } else if ('imbuir' in b.dataset) this.imbuir();
    };
  }

  get abierta() { return !$('imbuir').hidden; }

  /** Abre la ventana o, si el altar todavía no está puesto, pide dónde va. */
  pedir() {
    const { estado, interfaz } = this.partida;
    if (estado.huella) return interfaz.avisar('El altar está en tu base: salí de la cueva');
    if (estado.altar) this.alternar(true); else this.poner();
  }

  alternar(abrir = !this.abierta) {
    $('imbuir').hidden = !abrir;
    if (!abrir) return;
    Object.assign(this, { donde: null, hecha: null });
    this.partida.interfaz.soloUna('imbuir');
    this.actualizar(this.partida.estado);
  }

  /** El próximo toque en el mapa dice dónde va. */
  poner() {
    const { partida } = this;
    partida.interfaz.soloUna();
    partida.soltar();
    partida.invocando = 'altar';
    partida.interfaz.avisar(`El altar: tocá en el mapa dónde lo querés, a ${IMBUIR.lejos} casillas del Núcleo como mucho. Con Esc se cancela.`, true);
  }

  imbuir() {
    const donde = this.donde === 'arma' ? 'arma' : Number(this.donde);
    if (!this.partida.ordenar({ tipo: 'imbuir', donde })) return;
    this.hecha = performance.now();
    sonar('hoguera');
    const { altar } = this.partida.estado;
    this.partida.efectos.agregar('imbuida', altar);
  }

  actualizar(estado) {
    if (!this.abierta) return;
    const h = estado.heroe;
    if (!h?.imbuir || !estado.altar) return this.alternar(false);
    const armas = armasParaImbuir(h);
    if (!armas.some((a) => String(a.donde) === this.donde)) this.donde = armas.length ? String(armas[0].donde) : null;
    const pieza = this.donde === null ? null : piezaEn(h, this.donde === 'arma' ? 'arma' : Number(this.donde));
    const { llamas, residuos } = h.imbuir;
    const motivo = trabaImbuir(estado, pieza);
    const veta = pieza && VETAS[vetaDeArma(pieza)];
    const va = pieza?.veta ?? 0;
    const hueco = (dibujo, hay, nombre, clase = '') => `<i class="${clase}${hay ? '' : ' falta'}" data-tip="${nombre}">${dibujo}</i>`;
    const pasos = veta ? Array.from({ length: TOPE }, (_, i) => `<li class="${i < va ? 'si' : i === va ? 'toca' : ''}"><b>${i + 1}</b>Con ${porciento(i + 1)} de la fuerza del golpe</li>`).join('') : '';
    this.html('imbuir', `<button class="cerrar" aria-label="Cerrar">×</button><header><h2>Altar de la llama</h2><p>La llama despierta la veta de un arma: un poder que es solo de ese tipo.</p></header>
      <div class="altar${this.hecha && performance.now() - this.hecha < 1600 ? ' hecha' : ''}">${hueco(pieza ? laminaPieza(pieza) : '', pieza, 'El arma|De nivel 8 y reliquia ancestral.', 'arma')}
        <div>${hueco(LLAMA, llamas, `Llama encapsulada|Tenés ${llamas}. En todo el juego aparecen entre una y ${IMBUIR.tope}: la primera es segura; las otras las guardan los jefes.`, 'llama')}${Array.from({ length: IMBUIR.residuos }, (_, i) => hueco(RESIDUO, residuos > i, `Residuo de reliquia|Tenés ${residuos}. Quedan al romper una reliquia ancestral.`)).join('')}</div>
        <small>Tenés ${llamas} ${llamas === 1 ? 'llama' : 'llamas'} y ${residuos} ${residuos === 1 ? 'residuo' : 'residuos'}</small></div>
      <section>${veta ? `<h3>${nombrePieza(pieza)}</h3><p><b>${veta.nombre}.</b> ${veta.texto}.</p><ol>${pasos}</ol>` : `<h3>No tenés con qué</h3><p>Hace falta un arma de nivel ${HEROE.grados.length} y reliquia ancestral, puesta o en la mochila.</p>`}
        ${armas.length > 1 ? `<nav>${armas.map(({ pieza: p, donde }) => `<button data-arma="${donde}" class="${String(donde) === this.donde ? 'activo' : ''}" data-tip="${nombrePieza(p)}|${donde === 'arma' ? 'La lleva puesta.' : 'Está en la mochila.'}">${laminaPieza(p)}${p.veta ? `<b>${p.veta}</b>` : ''}</button>`).join('')}</nav>` : ''}</section>
      <footer><button data-mover>Cambiar el altar de lugar</button><span>${motivo && pieza ? `${motivo}.` : ''}</span><button class="principal" data-imbuir ${motivo ? 'disabled' : ''}>${pieza && alMaximo(pieza) ? 'Al máximo' : va ? 'Hacer crecer la veta' : 'Imbuir'}</button></footer>`);
  }
}

// --- Desde arriba ---

/** Un pie de piedra con un cuenco, y la llama adentro si le queda alguna por usar. */
export function dibujarAltar(g, luz, { x: ax, y: ay }, llamas, reloj) {
  const [x, piso] = [medio(ax), medio(ay) + 13];
  g.fillStyle(0x000000, 0.4).fillEllipse(x, piso + 2, 42, 13);
  figura(g, 0x1d1a24, [x - 17, piso + 3], [x - 13, piso - 7], [x + 13, piso - 7], [x + 17, piso + 3]);
  figura(g, 0x8a8496, [x - 15, piso + 1], [x - 12, piso - 6], [x + 12, piso - 6], [x + 15, piso + 1]);
  g.fillStyle(0x6d6878).fillRect(x - 6, piso - 19, 12, 13).fillStyle(0xb9b2c6).fillRect(x - 6, piso - 19, 4, 13);
  figura(g, 0x1d1a24, [x - 16, piso - 28], [x + 16, piso - 28], [x + 8, piso - 16], [x - 8, piso - 16]);
  figura(g, 0xc08a3e, [x - 14, piso - 27], [x + 14, piso - 27], [x + 7, piso - 18], [x - 7, piso - 18]);
  if (!llamas) { g.fillStyle(0x2c2a34).fillEllipse(x, piso - 27, 24, 6); return; }
  const late = Math.sin(reloj * 5) * 2;
  luz.fillStyle(FUEGO, 0.16).fillCircle(x, piso - 34, 34 + late).fillStyle(CLARO, 0.2).fillCircle(x, piso - 34, 17 + late);
  for (const [ancho, alto, color] of [[9, 24, FUEGO], [5.5, 16, CLARO], [2.8, 9, LUZ]]) figura(g, color, [x - ancho, piso - 29], [x - ancho * 0.6, piso - 29 - alto * 0.5], [x + late * 0.7, piso - 29 - alto - late], [x + ancho * 0.7, piso - 29 - alto * 0.45], [x + ancho, piso - 29]);
}

/** Lo que agrega cada veta: desde dónde sale y hasta dónde llega. */
const TRAZO = {
  arco: (g, d, t, [x, y]) => { for (const p of d.puntos) { const en = (k) => [x + (medio(p.x) - x) * k, y + (medio(p.y) - y) * k]; const va = Math.min(1, t * 2); g.lineStyle(3.5, CLARO, t < 0.5 ? 1 : 2 - t * 2).lineBetween(...en(Math.max(0, va - 0.25)), ...en(va)); } },
  baston: (g, d, t, [x, y]) => { // sale por el costado y se curva hasta el blanco
    for (const p of d.puntos) for (let i = 4; i >= 0; i--) {
      const k = Math.max(0, Math.min(1, t * 1.5) - i * 0.06);
      const [px, py] = [medio(p.x) - x, medio(p.y) - y];
      const comba = Math.sin(k * Math.PI) * 0.22;
      g.fillStyle(i ? FUEGO : LUZ, (1 - i / 6) * Math.min(1, 2 - t * 2)).fillCircle(x + px * k - py * comba, y + py * k + px * comba, 6.5 - i);
    }
  },
  espada: (g, d, t, [x, y]) => { // una hoja que gira sobre sí misma mientras avanza
    const [hx, hy] = hacia(x, y, d.angulo, (d.alcance * 0.5 + 0.3 + t * (d.alcance * 0.5 + 0.7)) * T);
    const giro = d.angulo + t * Math.PI * 3;
    figura(g, CLARO, hacia(hx, hy, giro, 22), hacia(hx, hy, giro + 1.57, 4), hacia(hx, hy, giro + Math.PI, 14), hacia(hx, hy, giro - 1.57, 4));
    g.lineStyle(3, FUEGO, 1 - t).strokeCircle(hx, hy, 19);
  },
  hacha: (g, d, t) => { for (const p of d.puntos) for (let i = 0; i < 5; i++) { const [x, y] = hacia(medio(p.x), medio(p.y), i * 1.26, 5 + t * 15); g.fillStyle(i % 2 ? FUEGO : CLARO, 1 - t).fillCircle(x, y - t * 9, 4 * (1 - t) + 1); } },
  mazo: (g, d, t) => { if (d.ax === undefined) return; const r = VETAS.mazo.radio * T * Math.sqrt(t); g.fillStyle(FUEGO, 0.25 * (1 - t)).fillCircle(medio(d.ax), medio(d.ay), r); g.lineStyle(6 * (1 - t) + 1, CLARO, 1 - t).strokeCircle(medio(d.ax), medio(d.ay), r); },
  pica: (g, d, t, [x, y]) => { const fin = hacia(x, y, d.angulo, (d.alcance + VETAS.pica.masLejos) * T * Math.min(1, t * 2)); g.lineStyle(7 * (1 - t) + 1, FUEGO, 1 - t).lineBetween(x, y, ...fin); g.lineStyle(3 * (1 - t) + 1, LUZ, 1 - t).lineBetween(x, y, ...fin); },
  daga: (g, d, t) => { for (const p of d.puntos) { const [x, y] = [medio(p.x), medio(p.y)]; g.lineStyle(4 * (1 - t) + 1, CLARO, 1 - t).lineBetween(x - 13, y - 11, x + 13 * t * 2 - 13, y + 11 * t * 2 - 11).lineBetween(x + 13, y - 11, x + 13 - 13 * t * 2, y + 11 * t * 2 - 11); } },
};
const anillos = (g, d, t, luz) => { const [x, y] = [medio(d.x), medio(d.y)]; luz.fillStyle(FUEGO, 0.3 * (1 - t)).fillCircle(x, y, 40 + 90 * t).fillRect(x - 14 * (1 - t), y - 260, 28 * (1 - t), 260); for (const k of [1, 0.6]) g.lineStyle(5 * (1 - t) + 1, k === 1 ? FUEGO : LUZ, 1 - t).strokeCircle(x, y, 120 * k * Math.sqrt(t)); };
export const EFECTOS_LLAMA = { veta: (g, d, t) => TRAZO[d.que](g, d, t, [medio(d.x), medio(d.y)]), llamaCae: anillos, imbuida: anillos };

// --- Con los ojos del héroe ---

const ALTO = 1.5;
export class Altar3D {
  constructor(mundo) {
    const piedra = new Malla().tronco(0, 0, 0, 0.5, 0.42, 0.16, '#8a8496', 8).tronco(0, 0.16, 0, 0.18, 0.15, 0.62, '#77718a', 8);
    const cuenco = new Malla().tronco(0, 0.78, 0, 0.16, 0.42, 0.2, '#c08a3e', 10, '#2c2a34');
    const fuego = new Malla().cristal(0, 0, 0, 0.15, 0.55, FUEGO).cristal(0.02, 0.04, 0.02, 0.09, 0.34, LUZ);
    this.caja = mundo.addContainer(0, 0, 0);
    this.llama = mundo.addMesh(0, 1, 0, fuego.crear(mundo, 'altar-llama', { apaga: 0 })).setLighting(false);
    this.brillo = mundo.addBillboard(0, ALTO - 0.2, 0, 'luz').setOrigin(0.5, 0.5).setSize(1.9, 1.9).setTint(FUEGO).setLighting(false).setBlendMode('ADD');
    this.caja.add([mundo.addMesh(0, 0, 0, piedra.crear(mundo, 'altar-piedra', { apoya: true }), 'materia-3d'), mundo.addMesh(0, 0, 0, cuenco.crear(mundo, 'altar-cuenco'), 'materia-3d'), this.llama, this.brillo]);
    this.luz = mundo.addLight(0, ALTO, 0, 5, FUEGO, 0);
    this.caja.setVisible(false);
  }

  /** `altura(x, y)`: la del piso ahí. */
  avanzar(lugar, llamas, altura, reloj) {
    const arde = Boolean(lugar && llamas);
    if (lugar !== this.puesto) {
      this.puesto = lugar;
      this.caja.setVisible(Boolean(lugar));
      if (lugar) { const piso = altura(lugar.x, lugar.y); this.caja.setPosition(lugar.x, piso, lugar.y); this.luz.setPosition(lugar.x, piso + ALTO, lugar.y); }
    }
    if (!lugar) return this.luz.setIntensity(0);
    this.llama.setVisible(arde);
    this.brillo.setVisible(arde);
    this.luz.setIntensity(arde ? 1.2 + Math.sin(reloj * 7) * 0.2 : 0);
    if (!arde) return;
    const late = 1 + Math.sin(reloj * 9) * 0.08;
    this.llama.setScale(1, late, 1).setRotation(0, reloj * 1.4, 0);
    this.brillo.setAlpha(0.45 + Math.sin(reloj * 6) * 0.08);
  }
}

const arribaDe = (o, p) => o.terreno.piso(p.x, p.y) + 0.8;
/** Una luz que va derecho de un punto a otro. */
function rayo(o, [ax, ay, az], [bx, by, bz], tinte, grosor, dura = 0.22) {
  const largo = Math.hypot(bx - ax, by - ay, bz - az);
  const m = o.mundo.addBox((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, 1, 1, 1).setTint(tinte).setLighting(false).setBlendMode('ADD').lookAt(bx, by, bz);
  o.efecto(dura, [m], (t) => m.setScale(grosor * (1 - t) + 0.005, grosor * (1 - t) + 0.005, largo).setAlpha(1 - t));
}
const frente = (o, e, lejos) => { const g = o.mira.giro; const [x, y] = [o.aca.x + Math.cos(g) * lejos, o.aca.y + Math.sin(g) * lejos]; return [x, Math.max(o.terreno.piso(x, y) + 0.4, o.aca.alto - 0.35), y]; };
const VETA_3D = {
  arco(o, e, p) { for (const q of e.puntos) { const b = [q.x, arribaDe(o, q), q.y]; rayo(o, frente(o, e, 0.7), b, FUEGO, 0.05); p.fuego.explode(4, ...b); } },
  baston(o, e, p) { for (const q of e.puntos) { const b = [q.x, arribaDe(o, q), q.y]; rayo(o, frente(o, e, 0.7), b, FUEGO, 0.09); p.fuego.explode(10, ...b); } },
  espada(o, e, p) {
    if (!o.modelos.has('hoja-fantasma')) o.modelos.set('hoja-fantasma', new Malla().viga([0, 0, 0], [0, 0, -0.75], 0.09, CLARO, 0.01).viga([-0.16, 0, 0], [0.16, 0, 0], 0.05, FUEGO).viga([0, 0, 0], [0, 0, 0.2], 0.04, FUEGO).crear(o.mundo, 'hoja-fantasma', { apaga: 0 }));
    const [a, b] = [frente(o, e, 1), frente(o, e, e.alcance + 1)];
    const hoja = o.mundo.addMesh(...a, 'hoja-fantasma').setLighting(false).setBlendMode('ADD');
    o.efecto(0.32, [hoja], (t) => hoja.setPosition(...a.map((v, i) => v + (b[i] - v) * t)).setRotation(0, t * Math.PI * 5, 0).setAlpha(1 - t * t));
    for (const q of e.puntos) p.fuego.explode(7, q.x, arribaDe(o, q), q.y);
  },
  hacha(o, e, p) { for (const q of e.puntos) p.fuego.explode(9, q.x, arribaDe(o, q), q.y); },
  mazo(o, e, p) { if (e.ax === undefined) return; o.onda(e.ax, e.ay, VETAS.mazo.radio, FUEGO, 0.45); p.fuego.explode(24, e.ax, 0.4, e.ay); },
  pica(o, e, p) { if (e.ax === undefined) return; rayo(o, frente(o, e, 0.8), frente(o, e, e.alcance + VETAS.pica.masLejos), FUEGO, 0.1); for (const q of e.puntos) p.fuego.explode(7, q.x, arribaDe(o, q), q.y); },
  daga(o, e, p) { for (const q of e.puntos) p.fuego.explode(7, q.x, arribaDe(o, q), q.y); },
};
const estallar = (o, e, p) => { p.fuego.explode(70, e.x, 1, e.y); p.claro.explode(40, e.x, 1.2, e.y); o.onda(e.x, e.y, 5, FUEGO, 1); };
export const EFECTOS_LLAMA_3D = { veta: (o, e, p) => VETA_3D[e.que](o, e, p), llamaCae: estallar };
