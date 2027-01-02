// Las esencias que dejaron las almas (reglas/esencias.js), en pantalla: cómo se ven con los ojos del héroe, la ventana para usarlas y lo que se nota mientras obran.
import { ESENCIAS } from '../datos.js';
import { cuantasEsencias } from '../reglas/prestado.js';
import { hacia, medio } from './base.js';
import { Malla, ver } from './malla.js';

const { tipos, tope, rarezas, golpea } = ESENCIAS;
const IDS = Object.keys(tipos);
const $ = (id) => document.getElementById(id);
export const tinteDe = (id) => parseInt(tipos[id].color.slice(1), 16);
export const teclaEsencia = (i) => String((i + 1) % 10); // 1 a 9 y después el 0

// Un dibujo de una sola pieza para cada una, en una hoja de 24 x 24.
const DIBUJOS = {
  coraje: 'M12 1l2.600 3.500V13H18v2.800h-4V23h-4v-7.200H6V13h3.400V4.500z',
  prisa: 'M9 3h6v8l7 3.500V20H9zM2 5h5v2.300H2zM1 10.500h6v2.300H1zM2 16h5v2.300H2z',
  espalda: 'M12 1.500l8.500 3v6.500c0 5.500-3.500 9.500-8.500 11.500C7 20.500 3.500 16.500 3.500 11V4.500z',
  canto: 'M12 21.500C5 16 2.300 12.300 2.300 8.600 2.300 5.500 4.600 3.400 7.200 3.400c2 0 3.800 1.100 4.800 3 1-1.900 2.800-3 4.800-3 2.600 0 4.900 2.100 4.900 5.200 0 3.700-2.700 7.400-9.700 12.900z',
  lampara: 'M10 1h4v2.500h3.500L19 8H5l1.500-4.500H10zM6 9.500h12L16.500 19h-9zM5 20.500h14V23H5z',
  hambre: 'M2.500 4h19v4L18.500 14.500 16 9l-2.500 6h-3L8 9l-2.500 5.500L2.500 8zM5.500 22l2.800-5 2.800 5zM12.900 22l2.800-5 2.800 5z',
  bronca: 'M12 .8l2 5.900 5.900-2.600-2.600 5.900 5.900 2-5.900 2 2.600 5.900-5.900-2.600-2 5.900-2-5.900-5.900 2.600L6.700 14 .8 12l5.900-2L4.100 4.100 10 6.700z',
  hoguera: 'M12.500.8c.6 5 6.700 7.700 6.700 14.200a7.200 7.200 0 0 1-14.400 0c0-3 1.400-5.200 3-6.700 0 2 .8 3.400 2.200 3.700C9 8 9.800 3.800 12.500.8z',
  tormenta: 'M14.500.8L3.800 14h6.400L8 23.200 20.400 9.500h-7z',
  regreso: 'M12 4a8.700 8.700 0 1 1-8.500 6.900l3.300.7A5.300 5.300 0 1 0 12 7.400V11L5.300 5.700 12 .5z',
};
export const glifoEsencia = (id) => `<svg class="glifo-e" viewBox="0 0 24 24" aria-hidden="true"><path d="${DIBUJOS[id]}"/></svg>`;
const falta = (s) => (s >= 100 ? `${Math.floor(s / 60)} min` : `${Math.ceil(s)} s`);

/** La ventana para elegir cuál usar. Con los ojos del héroe el juego espera mientras está abierta, como con las demás. */
export class VentanaEsencias {
  constructor(partida, html) {
    Object.assign(this, { partida, html });
    $('esencias').onclick = (e) => {
      if (e.target.closest('.cerrar')) return this.alternar(false);
      const b = e.target.closest('[data-esencia]');
      if (b) this.usar(b.dataset.esencia);
    };
    $('ver-esencias').onclick = () => this.alternar();
  }

  get abierta() { return !$('esencias').hidden; }

  alternar(abrir = !this.abierta) {
    const h = this.partida.estado.heroe;
    if (abrir && !h?.esencias) return this.partida.interfaz.avisar('Todavía no juntaste ninguna esencia: se ven con los ojos del héroe, del otro lado del portal');
    $('esencias').hidden = !abrir;
    if (abrir) { this.partida.interfaz.soloUna('esencias'); this.actualizar(this.partida.estado); }
  }

  usar(id) {
    if (this.partida.ordenar({ tipo: 'esencia', id })) this.alternar(false);
  }

  /** Con la ventana abierta los números eligen de acá, no qué construir. Devuelve si la tecla era suya. */
  tecla(tecla) {
    if (!this.abierta || !/^\d$/.test(tecla)) return false;
    this.usar(IDS[(Number(tecla) + 9) % 10]);
    return true;
  }

  actualizar(estado) {
    const h = estado.heroe;
    const obran = Object.entries(h?.prestados ?? {}).filter(([id]) => tipos[id]);
    $('heroe-esencias').hidden = !h?.esencias;
    if (!h?.esencias) return;
    const lleva = cuantasEsencias(h);
    this.html('ver-esencias', `Esencias <b>${lleva}</b> <kbd>{esencias}</kbd>`);
    $('ver-esencias').classList.toggle('vacio', !lleva);
    this.html('obran', obran.map(([id, s]) => `<i style="--c:${tipos[id].color};--queda:${Math.min(1, s / tipos[id].dura).toFixed(2)}" data-tip="${tipos[id].nombre}|${tipos[id].texto}">${glifoEsencia(id)}<small>${falta(s)}</small></i>`).join(''));
    if (!this.abierta) return;
    this.html('esencias', `<button class="cerrar" aria-label="Cerrar">×</button><header><h2>Esencias</h2><p>Lo que dejaron las almas que se fueron por miedo. Cada una se usa una vez y se pierde.</p><b>${lleva} de ${tope}</b></header><div>${IDS.map((id, i) => {
      const t = tipos[id];
      const n = h.esencias[id] ?? 0;
      return `<button data-esencia="${id}" class="${n ? '' : 'nada'}" style="--c:${t.color}" ${n ? '' : 'disabled'}><kbd>${teclaEsencia(i)}</kbd><i>${glifoEsencia(id)}</i><span><b>${t.nombre}</b><small>${t.texto}</small><em>${rarezas[t.rareza]} · dura ${falta(t.dura)}${h.prestados?.[id] ? ` · <u>obrando, ${falta(h.prestados[id])}</u>` : ''}</em></span><strong>${n || ''}</strong></button>`;
    }).join('')}</div>`);
  }
}

/** Desde arriba no se ven tiradas: solo se nota en el héroe lo que está obrando. */
export function dibujarPrestado(g, luz, h, x, y, reloj) {
  const obran = Object.keys(h.prestados ?? {}).filter((id) => tipos[id]);
  if (!obran.length) return;
  if (h.prestados.hoguera) {
    const r = golpea.hoguera.radio * 40;
    luz.lineStyle(9, 0xff7a1a, 0.16 + 0.05 * Math.sin(reloj * 7)).strokeCircle(x, y, r);
    for (let i = 0; i < 26; i++) { const [px, py] = hacia(x, y, (i / 26) * Math.PI * 2 + reloj * 0.6, r); const alto = 10 + 7 * Math.sin(reloj * 9 + i * 2.3); g.fillStyle(i % 2 ? 0xffa726 : 0xff6a1a, 0.8).fillTriangle(px - 4, py + 3, px + 4, py + 3, px, py - alto); }
  }
  obran.forEach((id, i) => { const [px, py] = hacia(x, y - 6, reloj * 1.9 + (i / obran.length) * Math.PI * 2, 24); luz.fillStyle(tinteDe(id), 0.3).fillCircle(px, py, 8); g.fillStyle(tinteDe(id), 1).fillCircle(px, py, 3.2); });
}
export const EFECTOS_ESENCIA = {
  /** El ki que le devuelve un enemigo: una chispa azul que va de donde cayó hasta el héroe, esté donde esté ahora. */
  kiVuelve(g, d, t, luz) {
    const [x, y, ax, ay] = [medio(d.x), medio(d.y), medio(d.a.x), medio(d.a.y) - 14];
    const va = (f) => [x + (ax - x) * f, y + (ay - y) * f - Math.sin(f * Math.PI) * 34];
    for (let i = 0; i < 6; i++) { const f = Math.max(0, t * t - i * 0.05); const [px, py] = va(f); luz.fillStyle(0x3f9dff, 0.3 - i * 0.04).fillCircle(px, py, 13 - i * 1.5); g.fillStyle(i ? 0x5fb4ff : 0xe6f5ff, 1 - i * 0.15).fillCircle(px, py, 5 - i * 0.7); }
    if (t > 0.85) luz.fillStyle(0x3f9dff, (1 - t) * 3).fillCircle(ax, ay, 26);
  },
  esenciaUsada(g, d, t, luz) {
    const [x, y, c] = [medio(d.x), medio(d.y), tinteDe(d.que)];
    luz.fillStyle(c, 0.35 * (1 - t)).fillCircle(x, y, 30 + 60 * t).fillRect(x - 12 * (1 - t), y - 240, 24 * (1 - t), 240);
    g.lineStyle(6 * (1 - t) + 1, c, 1 - t).strokeCircle(x, y, 10 + 90 * Math.sqrt(t));
  },
  rayoEsencia(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y)];
    const p = Array.from({ length: 8 }, (_, i) => ({ x: x + (i < 7 ? Math.sin(d.x * 9 + i * 4.7) * 15 : 0), y: y - 230 + (230 * i) / 7 }));
    luz.fillStyle(0x5ff0ff, 0.5 * (1 - t)).fillCircle(x, y, 34);
    g.lineStyle(7 * (1 - t), 0x5ff0ff, 0.7 * (1 - t)).strokePoints(p).lineStyle(2.6 * (1 - t), 0xffffff, 1 - t).strokePoints(p);
  },
};

// ---------- Con los ojos del héroe ----------
const LEJOS = 40;
const ALTO = 15; // del haz que sube desde cada una

/** Un alma de pie, encapuchada, hecha de luz y deshilachada abajo. Blanca: cada una toma el color de su esencia. */
function pintarAlma(texturas) {
  if (texturas.exists('alma-3d')) return;
  const lienzo = texturas.createCanvas('alma-3d', 128, 256);
  const c = lienzo.getContext();
  const cuerpo = () => { c.beginPath(); c.moveTo(64, 14); c.bezierCurveTo(92, 16, 92, 52, 84, 66); c.bezierCurveTo(112, 80, 112, 130, 106, 196); c.lineTo(94, 240); c.lineTo(84, 206); c.lineTo(72, 250); c.lineTo(60, 208); c.lineTo(46, 246); c.lineTo(38, 204); c.lineTo(24, 232); c.bezierCurveTo(16, 150, 14, 84, 44, 66); c.bezierCurveTo(36, 52, 36, 16, 64, 14); c.closePath(); };
  const g = c.createLinearGradient(0, 0, 0, 250);
  for (const [t, a] of [[0, 0.95], [0.4, 0.6], [0.8, 0.28], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`);
  c.shadowColor = '#fff'; c.shadowBlur = 16; c.fillStyle = g; cuerpo(); c.fill();
  c.shadowBlur = 0;
  c.globalCompositeOperation = 'destination-out'; // la cara: un hueco oscuro con dos ojos
  c.fillStyle = 'rgba(0,0,0,.85)'; c.beginPath(); c.ellipse(64, 46, 15, 19, 0, 0, 7); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#fff'; for (const x of [57, 71]) { c.beginPath(); c.ellipse(x, 45, 3, 4.5, 0, 0, 7); c.fill(); }
  lienzo.refresh();
  const haz = texturas.createCanvas('haz-3d', 32, 128);
  const h = haz.getContext();
  for (let x = 0; x < 32; x++) { const f = Math.max(0, 1 - Math.abs(x - 15.5) / 15.5) ** 2; const v = h.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, `rgba(255,255,255,${f})`); h.fillStyle = v; h.fillRect(x, 0, 1, 128); }
  haz.refresh();
}
function pintarGlifo(texturas, id) {
  const clave = `esencia-${id}`;
  if (texturas.exists(clave)) return clave;
  const lienzo = texturas.createCanvas(clave, 128, 128);
  const c = lienzo.getContext();
  const g = c.createRadialGradient(64, 64, 8, 64, 64, 62);
  for (const [t, a] of [[0, 'ff'], [0.62, 'ee'], [0.78, '70'], [1, '00']]) g.addColorStop(t, tipos[id].color + a);
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#0b0910'; c.beginPath(); c.arc(64, 64, 38, 0, 7); c.fill();
  c.translate(64 - 27, 64 - 27); c.scale(2.25, 2.25); c.fillStyle = tipos[id].color; c.fill(new Path2D(DIBUJOS[id]));
  lienzo.refresh();
  return clave;
}

export class Esencias3D {
  constructor(mundo, texturas) {
    Object.assign(this, { mundo, texturas });
    pintarAlma(texturas);
    this.puestas = [];
    this.luces = Array.from({ length: 3 }, () => mundo.addLight(0, 1.2, 0, 6, 0xffffff, 0));
    new Malla().aro(0, 0, 0, 1, 0.03, '#ffffff', 28).crear(mundo, 'aro-esencia');
    this.fuego = mundo.addParticles(0, 0, 0, 'luz', { emitting: false, frequency: 9, lifespan: { min: 300, max: 700 }, speed: { min: 0.6, max: 1.6 }, spread: 14, zone: { x: 0.3, y: 0.05, z: 0.3 }, size: { start: 0.5, end: 0.05 }, alpha: { start: 0.9, end: 0 }, tint: { start: 0xffd070, end: 0xff3a10 }, blendMode: 'ADD', maxParticles: 90 });
  }

  nueva() {
    const w = this.mundo;
    const claro = (m) => m.setLighting(false).setBlendMode('ADD').setVisible(false);
    const p = { haz: claro(w.addBillboard(0, 0, 0, 'haz-3d').setSize(1.5, ALTO)), alma: claro(w.addBillboard(0, 0, 0, 'alma-3d').setSize(1.05, 2.1)), aro: claro(w.addMesh(0, 0, 0, 'aro-esencia').setDoubleSided()), sello: w.addBillboard(0, 0, 0, 'luz').setOrigin(0.5, 0.5).setSize(0.62, 0.62).setLighting(false).setTransparent().setVisible(false) };
    this.puestas.push(p);
    return p;
  }

  /** `aca`: { x, z } de los ojos. `piso(x, y)`: la altura del suelo. */
  mover(estado, aca, piso, reloj) {
    const cerca = (estado.esencias ?? []).map((e) => ({ e, d: Math.hypot(e.x - aca.x, e.y - aca.z) })).filter((o) => o.d < LEJOS).sort((a, b) => a.d - b.d);
    while (this.puestas.length < cerca.length) this.nueva();
    this.puestas.forEach((p, i) => {
      const { e, d } = cerca[i] ?? {};
      for (const m of [p.haz, p.alma, p.aro, p.sello]) ver(m, Boolean(e));
      if (!e) return;
      const [c, base, fase] = [tinteDe(e.que), piso(e.x, e.y), e.x * 1.7 + e.y];
      if (p.que !== e.que) { p.que = e.que; for (const m of [p.haz, p.alma, p.aro]) m.setTint(c); p.sello.setTexture(pintarGlifo(this.texturas, e.que)); }
      const flota = Math.sin(reloj * 1.4 + fase) * 0.09;
      const [dx, dz] = [(aca.x - e.x) / (d || 1), (aca.z - e.y) / (d || 1)]; // el sello va delante del alma, del lado de quien mira
      p.haz.setPosition(e.x, base, e.y).setAlpha(0.5 + 0.14 * Math.sin(reloj * 2.1 + fase));
      p.alma.setPosition(e.x, base + 0.12 + flota, e.y).setAlpha(0.95);
      p.sello.setPosition(e.x + dx * 0.3, base + 1.02 + flota, e.y + dz * 0.3);
      const r = 0.45 + ((reloj * 0.5 + fase) % 1) * 0.9;
      p.aro.setPosition(e.x, base + 0.06, e.y).setScale(r, 1, r).setAlpha(1.35 - r);
    });
    this.luces.forEach((l, i) => { const o = cerca[i]; l.setIntensity(o ? 1.7 : 0); if (o) l.setColor(tinteDe(o.e.que)).setPosition(o.e.x, piso(o.e.x, o.e.y) + 1.2, o.e.y); });
    // El aro del último fuego: un punto que da vueltas rápido y deja llamas.
    const h = estado.heroe;
    this.fuego.emitting = Boolean(h.prestados?.hoguera);
    if (this.fuego.emitting) { const a = reloj * 9; const [x, y] = [h.x + Math.cos(a) * golpea.hoguera.radio * 0.8, h.y + Math.sin(a) * golpea.hoguera.radio * 0.8]; Object.assign(this.fuego, { x, y: piso(x, y) + 0.1, z: y }); }
  }
}

/** Los pasajeros, para la tabla de efectos de sus ojos: (ojos, evento, polvos). */
export const EFECTOS_ESENCIA_3D = {
  esencia(o, e, p) {
    const c = tinteDe(e.que);
    p.claro.explode(50, e.x, 1.1, e.y); o.onda(e.x, e.y, 4, c, 0.9);
    const piso = o.terreno.piso(e.x, e.y);
    const alma = o.mundo.addBillboard(e.x, piso, e.y, 'alma-3d').setSize(1.05, 2.1).setLighting(false).setBlendMode('ADD').setTint(c);
    o.efecto(1.6, [alma], (t) => alma.setPosition(e.x, piso + t * t * 7, e.y).setAlpha(1 - t)); // el alma, libre, se va para arriba
  },
  esenciaUsada(o, e, p) { const c = tinteDe(e.que); p.claro.explode(60, e.x, 0.6, e.y); o.onda(e.x, e.y, 6, c, 1.1); o.onda(e.x, e.y, 3, 0xffffff, 0.7); o.sacude = Math.max(o.sacude, 0.6); },
  rayoEsencia(o, e, p) {
    const piso = o.terreno.piso(e.x, e.y);
    let de = [e.x + 0.6, piso + 9, e.y];
    for (let i = 1; i <= 5; i++) { const a = i < 5 ? [e.x + Math.sin(e.y * 7 + i * 4.7) * 0.6, piso + 9 - i * 1.7, e.y + Math.cos(e.x * 5 + i * 3.1) * 0.5] : [e.x, piso + 0.3, e.y]; o.linea(de, a, 0.12, 0xbff8ff, 0.28); de = a; }
    p.hielo.explode(22, e.x, 0.7, e.y); o.onda(e.x, e.y, 2.4, 0x5ff0ff, 0.45);
  },
};
