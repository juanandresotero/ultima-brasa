// La apertura: lo primero que se ve al entrar, antes del menú. Una brasa sola en lo negro.
// El título está desde el primer instante; enseguida la oscuridad se cierra, se lo come letra por letra y lo negro se llena de ojos.
// Espera, callada, a que la toquen: nunca se enciende sola. El primer toque la enciende: aparece el mundo y entran la música y el ambiente.
// El segundo toque lleva al menú. Si el juego está instalado, con ese primer toque pasa además a pantalla completa (sin un toque el navegador no deja).
import { COMIDO, EscenaApertura } from './apertura-escena.js';
import { despertarMusica } from './musica.js';
import { tenderCama } from './paisaje.js';
import { sonar, sonidoActivo } from './sonido.js';

const MINIMO = 0.7; // segundos encendida antes de poder pasar al menú: un doble clic no la saltea
const SALIDA = 1000; // milisegundos que tarda en irse
const ACOMODA = 350; // milisegundos que se le da a la pantalla completa para quedarse quieta antes de encender
const SIN_RESPUESTA = 1200;
const AMBIENTE = { fuego: 0.6, bosque: 0.45 }; // qué se oye de fondo, y cuán fuerte
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const ahora = () => performance.now() / 1000;
const instalado = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches;

export class Apertura {
  fase = 'sin abrir'; // sin abrir -> espera -> (acomodando) -> encendida -> saliendo -> cerrada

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
    const medir = () => this.raiz.style.setProperty('--u', `${this.escena.medir()}px`);
    medir();
    // Al cambiar de tamaño (pasar a pantalla completa lo hace varias veces seguidas) se vuelve a pintar una sola vez, cuando se queda quieto:
    // si no, cada cambio borraba el dibujo y se veían saltos.
    this.medir = () => { clearTimeout(this.porMedir); this.porMedir = setTimeout(medir, 140); };
    this.tocar = (e) => {
      if (e.type === 'keydown' && (e.repeat || e.ctrlKey || e.altKey || e.metaKey || (e.key.length > 1 && e.key !== 'Enter'))) return;
      if (this.fase === 'espera') this.pedirPantalla();
      else if (this.fase === 'encendida' && ahora() - this.encendida > MINIMO) this.entrar();
    };
    addEventListener('resize', this.medir);
    addEventListener('pointerdown', this.tocar);
    addEventListener('keydown', this.tocar);
    this.abierta = this.antes = ahora();
    this.raiz.classList.add('lista');
    const cuadro = (ms) => {
      if (this.fase === 'cerrada') return;
      const t = ms / 1000;
      this.escena.mouse = this.mouse;
      this.escena.dibujar(t - this.abierta, Math.min(0.1, Math.max(0, t - this.antes)), this.encendida ? t - this.encendida : -1, this.saliendo ? t - this.saliendo : -1);
      this.antes = t;
      requestAnimationFrame(cuadro);
    };
    addEventListener('pointermove', this.seguir = (e) => { if (e.pointerType === 'mouse') this.mouse = { x: e.clientX, y: e.clientY }; });
    requestAnimationFrame(cuadro);
    return true;
  }

  /**
   * Con el juego instalado, el primer toque pasa primero a pantalla completa, todavía a oscuras, y recién después se enciende:
   * el cambio de pantalla hace saltar la imagen, y sobre lo negro no se nota.
   */
  pedirPantalla() {
    if (!instalado() || document.fullscreenElement || !document.documentElement.requestFullscreen) return this.encender();
    this.fase = 'acomodando';
    const seguir = () => { if (this.fase === 'acomodando') { this.fase = 'espera'; this.encender(); } };
    document.addEventListener('fullscreenchange', () => setTimeout(seguir, ACOMODA), { once: true });
    setTimeout(seguir, SIN_RESPUESTA); // si el navegador no la deja o no avisa, se enciende igual
    document.documentElement.requestFullscreen().catch(seguir);
  }

  encender() {
    this.fase = 'encendida';
    if (ahora() - this.abierta < COMIDO) this.raiz.classList.add('a-tiempo'); // todavía se leía el título: que no se apague para volver a prenderse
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
