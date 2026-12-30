// El héroe gana la magia de hacer bombas de luz: la partida se detiene, se ve nacer el poder y se lo prueba ahí mismo, con las teclas de verdad.
// Enseñarlo en un cartelito no alcanzaba: es una magia, y encima se tira con un combo que nadie adivina.
import { HEROE } from '../datos.js';
import { accionDe, nombreTecla, teclaDe } from './controles.js';
import { C, luz, pol } from './plano.js';
import { sonar } from './sonido.js';
import { TACTIL } from './tactil.js';
import { pintarEscena } from './tutorial.js';
import { arbol, criatura, heroe, ojos, oscuridad, suelo, tramo } from './tutorial-escenas.js';

const { sin, cos, PI } = Math;
const TAU = PI * 2;
const entre = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const CALMA = matchMedia('(prefers-reduced-motion: reduce)');

// Cómo nace, en segundos: la noche se mete en la pieza, la pieza se la traga, y estalla en luz.
const TRAGA = 3.4;
const ESTALLA = 4.3;
const NACE = 5.6;
const CUENTO = [[0.3, 'La pieza rara está caliente. Algo de lo oscuro se le está metiendo adentro…'], [TRAGA, '…y ella lo devuelve hecho luz.']];

const B = HEROE.bomba;
const [PASO, DE_X, PISO] = [27, -128, 62]; // puntos por casilla, y de dónde sale la bomba de práctica
const ESPERA = 0.8; // la de verdad tarda más en explotar: acá no hace falta esperarla
const ALUMBRA = 5;
const COMBO = 320; // milisegundos entre un toque y otro: lo mismo que en el juego (juego.js)

/** Por dónde va la bomba de práctica a los `t` segundos: { x, alto, quieta }. */
export function recorrido(t) {
  let [x, dura, largo] = [DE_X, B.tarda, B.largo * PASO];
  for (let i = 0; i < B.saltos; i++) {
    if (t < dura) return { x: x + largo * (t / dura), alto: sin((t / dura) * PI) * B.alto * PASO * 2 * B.achica ** i, quieta: false };
    t -= dura; x += largo; dura *= B.acorta; largo *= B.achica;
  }
  return { x, alto: 0, quieta: true };
}
/** Cuándo explota, contando desde que se la tira. */
export const EXPLOTA = Array.from({ length: B.saltos }, (_, i) => B.tarda * B.acorta ** i).reduce((a, b) => a + b) + ESPERA;

function bolita(c, x, y, t, r = 7) {
  luz(c, x, y, r * 5 + sin(t * 20) * 3, '255,226,160', 0.75);
  c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.2, y - r * 0.2, r * 0.5, 0, TAU); c.fill();
}

const NACIMIENTO = { pintar(c, t, s) {
  c.fillStyle = '#04050a'; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
  const [come, late, abre] = [tramo(t, 0.4, TRAGA), tramo(t, TRAGA, ESTALLA), entre((t - ESTALLA) / (NACE - ESTALLA))];
  const tiembla = late * (1 - Math.min(1, abre * 8)) * 2.4;
  const [x, y] = [sin(t * 61) * tiembla, -24 + cos(t * 53) * tiembla + sin(t * 1.4) * 3];
  luz(c, x, y, 190 + 60 * late, '255,140,50', 0.16 + 0.2 * come + 0.34 * late);
  // Lo oscuro: hebras negras que giran alrededor y se van metiendo.
  c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const k = entre(t * 0.42 - (i % 13) * 0.07); // qué tan adentro va esta
    if (k <= 0 || k >= 1) continue;
    const punto = (atras) => { const v = entre(k - atras); const a = i * 2.4 + v * 5.5; const r = 260 * (1 - v) ** 1.25 + 4; return [x + cos(a) * r, y + sin(a) * r * 0.8]; };
    for (let n = 0; n < 12; n++) {
      c.strokeStyle = i % 4 ? `rgba(2,1,6,${0.95 - n * 0.07})` : `rgba(96,58,150,${0.7 - n * 0.055})`;
      c.lineWidth = (i % 4 ? 13 : 5) * (1 - n / 13); c.beginPath(); c.moveTo(...punto(n * 0.016)); c.lineTo(...punto((n + 1) * 0.016)); c.stroke();
    }
  }
  // La pieza: el bronce curvo, con sus letras gastadas, que se va poniendo al rojo.
  c.save(); c.translate(x, y); c.rotate(-0.5 + sin(t * 0.7) * 0.08); c.scale(1.5, 1.5); c.globalAlpha = 1 - tramo(abre, 0, 0.25);
  const arco = (r, de, a, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const g = de + ((a - de) * i) / n; return [cos(g) * r, sin(g) * r]; });
  pol(c, C.bronce, [...arco(40, PI * 0.9, PI * 2.1), ...arco(25, PI * 2.1, PI * 0.9)]);
  c.strokeStyle = `rgba(255,${150 + Math.round(90 * late)},70,${0.25 + 0.75 * Math.max(come * 0.6, late)})`; c.lineWidth = 2;
  for (let i = 0; i < 9; i++) { const g = PI * (0.99 + i * 0.128); c.beginPath(); c.moveTo(cos(g) * 29, sin(g) * 29); c.lineTo(cos(g + (i % 3 - 1) * 0.05) * 36, sin(g + (i % 3 - 1) * 0.05) * 36); c.stroke(); }
  c.restore();
  if (late) luz(c, x, y, 30 + 70 * late, '255,236,190', late * (1 - abre));
  if (!abre) return;
  // El estallido: rayos, un aro y, en el medio, la primera bomba.
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + 0.2; const [l, w] = [(180 + (i % 3) * 110) * tramo(abre, 0, 0.5), 0.05 + (i % 2) * 0.03];
    c.fillStyle = `rgba(255,205,120,${0.3 * (1 - abre)})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a - w) * l, y + sin(a - w) * l); c.lineTo(x + cos(a + w) * l, y + sin(a + w) * l); c.fill();
  }
  c.restore();
  c.strokeStyle = `rgba(255,226,160,${1 - abre})`; c.lineWidth = 5 * (1 - abre) + 0.5; c.beginPath(); c.arc(x, y, 330 * abre ** 0.6, 0, TAU); c.stroke();
  bolita(c, x, y, t, 13);
  c.fillStyle = `rgba(255,214,150,${Math.max(0, 0.45 - abre * 1.8)})`; c.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
} };

const BICHOS = [['comun', 78, 34], ['rapido', 128, 66], ['comun', 26, 84], ['blindado', 176, 26]];
/** El héroe a oscuras, rodeado. `s.tiro`: segundos desde que tiró la bomba, o null. */
const PRACTICA = { pintar(c, t, s) {
  const { tiro } = s;
  const b = tiro === null ? null : recorrido(tiro);
  const luce = tiro === null ? 0 : tramo(tiro, EXPLOTA, EXPLOTA + 0.35) * (1 - tramo(tiro, EXPLOTA + ALUMBRA - 1.2, EXPLOTA + ALUMBRA));
  suelo(c, s);
  arbol(c, 214, -34, 1.2); arbol(c, -226, -10, 1.1);
  // En la luz andan más lento y se tambalean.
  BICHOS.forEach(([que, x, y], i) => criatura(c, que, x + sin(t * (luce ? 0.7 : 1.6) + i * 2) * 5, y, luce > 0.2 ? t * 0.35 + i : t + i, { lado: -1, tam: 1.6 }));
  heroe(c, -154, 64, t, { tam: 1.8, camina: false, pose: tiro !== null && tiro < 0.3 ? 'golpe' : 'paso' });
  const luces = [[-154, 46, 66]];
  if (b && tiro < EXPLOTA) luces.push([b.x, PISO - b.alto, 46]);
  if (luce) luces.push([recorrido(99).x, 40, 185 * luce]);
  oscuridad(c, s, luces, 0.965);
  if (luce < 0.4) BICHOS.forEach(([, x, y], i) => ojos(c, x - 4, y - 30, t + i, { tam: 2.6 }));
  if (b && tiro < EXPLOTA) bolita(c, b.x + (b.quieta ? sin(t * 60) * 1.5 : 0), PISO - 6 - b.alto, t);
  const golpe = tiro === null ? 0 : (tiro - EXPLOTA) / 0.7;
  if (golpe > 0 && golpe < 1) {
    luz(c, recorrido(99).x, 40, 260, '255,240,200', 1 - golpe);
    c.strokeStyle = `rgba(255,226,160,${1 - golpe})`; c.lineWidth = 4; c.beginPath(); c.ellipse(recorrido(99).x, 46, 200 * golpe, 130 * golpe, 0, 0, TAU); c.stroke();
  }
} };

export class Revelacion {
  abierta = false;

  constructor() {
    this.caja = document.getElementById('revelacion');
    const $ = (que) => this.caja.querySelector(que);
    Object.assign(this, { nace: $('.nace'), practica: $('.practica'), cuento: $('.cuento'), pide: $('.pide'), boton: $('button'), teclas: [...this.caja.querySelectorAll('.teclas kbd')] });
    this.boton.onclick = (e) => { e.stopPropagation(); this.cerrar(); };
    this.caja.addEventListener('pointerdown', (e) => {
      if (e.target === this.boton) return;
      if (!this.sabe) { if (this.segundos() > 0.8) this.presentar(); return; } // el que ya la vio saltea el nacimiento
      if (TACTIL || performance.now() < this.lista) this.tirar();
      else if (this.tirada === null) this.pedir(`Primero, dos toques seguidos de ${nombreTecla(teclaDe('arriba'))}. Después, el clic.`);
    });
    addEventListener('keydown', (e) => {
      if (!this.abierta) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.key === 'Enter') { if (this.sabe) this.cerrar(); else if (this.segundos() > 0.8) this.presentar(); return; }
      if (!this.sabe || accionDe(e.key.toLowerCase()) !== 'arriba') return;
      const ahora = performance.now();
      if (ahora - this.toque < COMBO) this.lista = ahora + 1600;
      this.toque = ahora;
    }, true);
  }

  segundos() { return (performance.now() - this.desde) / 1000; }
  pedir(texto) { this.pide.textContent = texto; }

  mostrar(alSeguir) {
    Object.assign(this, { abierta: true, sabe: false, alSeguir, desde: performance.now(), toque: 0, lista: 0, tirada: null, sono: 0, probada: false });
    this.caja.hidden = false;
    this.caja.classList.remove('sabe', 'sale', 'probada');
    this.cuento.textContent = '';
    this.teclas[0].textContent = this.teclas[1].textContent = nombreTecla(teclaDe('arriba'));
    sonar('parteFaro');
    if (CALMA.matches) this.presentar();
    const cuadro = () => { if (!this.abierta) return; this.pintar(); requestAnimationFrame(cuadro); };
    cuadro();
  }

  /** Terminó de nacer: qué es, y a probarla. */
  presentar() {
    if (this.sabe) return;
    this.sabe = true;
    this.caja.classList.add('sabe');
    this.boton.textContent = 'Seguir sin probarla';
    this.pedir(TACTIL ? 'Tocá el dibujo para tirarla' : `Probala acá: tocá ${nombreTecla(teclaDe('arriba'))} dos veces seguidas y hacé clic`);
    sonar('hito');
  }

  tirar() {
    if (this.tirada !== null && this.vuela() < EXPLOTA + 1) return;
    Object.assign(this, { tirada: performance.now(), lista: 0, sono: 0 });
    sonar('flecha');
  }
  vuela() { return this.tirada === null ? null : (performance.now() - this.tirada) / 1000; }

  pintar() {
    const t = this.segundos();
    if (!this.sabe) {
      const dice = CUENTO.findLast(([en]) => t >= en)?.[1] ?? '';
      if (this.cuento.textContent !== dice) this.cuento.textContent = dice;
      if (t >= ESTALLA && !this.sono) { this.sono = 1; sonar('poderNuevo'); }
      pintarEscena(this.nace, NACIMIENTO, t);
      if (t >= NACE) this.presentar();
      return;
    }
    let tiro = this.vuela();
    if (tiro > EXPLOTA + ALUMBRA) tiro = this.tirada = null;
    if (tiro > EXPLOTA && this.sono !== 2) {
      this.sono = 2;
      this.probada = true;
      this.caja.classList.add('probada');
      sonar('farol');
      this.pedir('¡Así! Ahora los ves, y a ellos les duelen los ojos.');
      this.boton.textContent = 'Es mía. Seguir';
    }
    const ahora = performance.now();
    const pronta = ahora < this.lista;
    this.teclas.forEach((k, i) => k.classList.toggle('prendida', i === 2 ? tiro !== null && tiro < 0.4 : pronta || (i === 0 && ahora - this.toque < COMBO)));
    pintarEscena(this.practica, PRACTICA, t, { tiro }, { cerca: 1.15 });
  }

  cerrar() {
    if (!this.abierta || this.caja.classList.contains('sale')) return;
    this.caja.classList.add('sale');
    setTimeout(() => { this.abierta = false; this.caja.hidden = true; }, 380);
    setTimeout(this.alSeguir, 390);
  }
}
