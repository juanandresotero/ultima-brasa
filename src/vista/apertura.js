// La apertura: lo primero que se ve al entrar, antes del menú. Una brasa sola en lo negro.
// El primer toque la enciende: aparece el mundo y entran la música y el ambiente (los navegadores no dejan sonar antes de un toque).
// El segundo toque lleva al menú. Si el navegador deja sonar sin tocar (el juego instalado), se enciende sola.
import { EscenaApertura } from './apertura-escena.js';
import { despertarMusica, musicaActiva } from './musica.js';
import { tenderCama } from './paisaje.js';
import { audio, sonar, sonidoActivo } from './sonido.js';

const SOLA = 1.4; // segundos que espera antes de encenderse sola
const MINIMO = 0.7; // segundos encendida antes de poder pasar al menú: un doble clic no la saltea
const SALIDA = 1000; // milisegundos que tarda en irse
const AMBIENTE = { fuego: 0.6, bosque: 0.45 }; // qué se oye de fondo, y cuán fuerte
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const ahora = () => performance.now() / 1000;

export class Apertura {
  fase = 'sin abrir'; // sin abrir -> espera -> encendida -> saliendo -> cerrada

  /** `alEntrar()`: avisa cuando se empieza a ir, para que el menú aparezca por debajo. */
  constructor(raiz, alEntrar) {
    this.raiz = raiz;
    this.alEntrar = alEntrar;
  }

  /** Se abre una sola vez, al entrar al juego. Devuelve si se abrió. */
  abrir() {
    if (this.fase !== 'sin abrir') return false;
    this.fase = 'espera';
    const [fondo, frente] = this.raiz.querySelectorAll('canvas');
    this.escena = new EscenaApertura(fondo, frente);
    for (const palabra of this.raiz.querySelectorAll('h1 span')) palabra.innerHTML = [...palabra.textContent].map((letra) => `<b>${letra}</b>`).join('');
    this.raiz.querySelectorAll('h1 b').forEach((letra, i) => letra.style.setProperty('--n', i));
    this.medir = () => this.raiz.style.setProperty('--u', `${this.escena.medir()}px`);
    this.medir();
    this.tocar = (e) => {
      if (e.type === 'keydown' && (e.repeat || e.ctrlKey || e.altKey || e.metaKey || (e.key.length > 1 && e.key !== 'Enter'))) return;
      if (this.fase === 'espera') this.encender();
      else if (this.fase === 'encendida' && ahora() - this.encendida > MINIMO) this.entrar();
    };
    addEventListener('resize', this.medir);
    addEventListener('pointerdown', this.tocar);
    addEventListener('keydown', this.tocar);
    this.equipo = sonidoActivo() || musicaActiva() ? audio() : null; // sin nada que sonar no hace falta esperar un toque
    this.abierta = this.antes = ahora();
    this.raiz.classList.add('lista');
    const cuadro = (ms) => {
      if (this.fase === 'cerrada') return;
      const t = ms / 1000;
      if (this.fase === 'espera' && t - this.abierta > SOLA && (!this.equipo || this.equipo.state === 'running')) this.encender();
      this.escena.mouse = this.mouse;
      this.escena.dibujar(t - this.abierta, Math.min(0.1, Math.max(0, t - this.antes)), this.encendida ? t - this.encendida : -1, this.saliendo ? t - this.saliendo : -1);
      this.antes = t;
      requestAnimationFrame(cuadro);
    };
    addEventListener('pointermove', this.seguir = (e) => { if (e.pointerType === 'mouse') this.mouse = { x: e.clientX, y: e.clientY }; });
    requestAnimationFrame(cuadro);
    return true;
  }

  encender() {
    this.fase = 'encendida';
    this.encendida = ahora() - (quieto.matches ? 9 : 0); // sin animaciones aparece ya encendida
    this.raiz.classList.add('encendida');
    despertarMusica();
    if (!sonidoActivo()) return;
    sonar('hoguera');
    this.camas = Object.entries(AMBIENTE).map(([cual, fuerza]) => {
      const perilla = tenderCama(cual);
      perilla.gain.setTargetAtTime(fuerza, perilla.context.currentTime, 0.9);
      return perilla;
    });
  }

  entrar() {
    this.fase = 'saliendo';
    this.saliendo = ahora();
    this.raiz.classList.add('saliendo');
    document.body.classList.remove('en-apertura');
    for (const perilla of this.camas ?? []) {
      perilla.gain.setTargetAtTime(0, perilla.context.currentTime, 0.4);
      setTimeout(() => perilla.disconnect(), 3000);
    }
    this.alEntrar();
    setTimeout(() => this.cerrar(), SALIDA);
  }

  cerrar() {
    this.fase = 'cerrada';
    this.raiz.hidden = true;
    removeEventListener('resize', this.medir);
    removeEventListener('pointerdown', this.tocar);
    removeEventListener('keydown', this.tocar);
    removeEventListener('pointermove', this.seguir);
    this.escena.soltar();
  }
}
