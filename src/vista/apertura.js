// La apertura: lo primero que se ve al entrar, antes del menú. Una brasa sola en lo negro.
// El título está desde el primer instante; enseguida la oscuridad se cierra, se lo come letra por letra y lo negro se llena de ojos.
// Espera, callada, a que la toquen: nunca se enciende sola. El primer toque la enciende: aparece el mundo y entran la música y el ambiente.
// El segundo toque lleva al menú. Si el juego está instalado, con ese primer toque pasa además a pantalla completa (sin un toque el navegador no deja).
import { COMIDO, EscenaApertura } from './apertura-escena.js';
import { despertarMusica } from './musica.js';
import { tenderCama } from './paisaje.js';
import { sonar, sonidoActivo } from './sonido.js';

const MINIMO = 0.7; // segundos encendida antes de poder pasar al menú: un doble clic no la saltea
const [SE_VA, LLEGA] = [420, 520]; // milisegundos que tarda la apertura en apagarse, y el menú en aparecer
const [PAREJO, PACIENCIA] = [40, 2500]; // milisegundos: un cuadro que tarda menos que eso va fluido, y hasta cuándo se espera que lo sea
const ACOMODA = 350; // milisegundos que se le da a la pantalla completa para quedarse quieta antes de encender
const SIN_RESPUESTA = 1200;
const AMBIENTE = { fuego: 0.6, bosque: 0.45 }; // qué se oye de fondo, y cuán fuerte
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const ahora = () => performance.now() / 1000;
const instalado = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches;

export class Apertura {
  fase = 'sin abrir'; // sin abrir -> cargando -> espera -> (acomodando) -> encendida -> saliendo -> cerrada

  /** `alEntrar()`: avisa cuando la luz tapó todo, para que aparezca el menú. Devuelve dónde está su brasa. */
  constructor(raiz, alEntrar) {
    this.raiz = raiz;
    this.alEntrar = alEntrar;
  }

  get cargando() {
    return this.fase === 'cargando';
  }

  /** Se abre una sola vez, al entrar al juego. Devuelve si se abrió. */
  abrir() {
    if (this.fase !== 'sin abrir') return false;
    this.fase = 'cargando';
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
    const desde = ahora();
    let [previo, parejos] = [performance.now(), 0];
    const cuadro = (ms) => {
      if (this.fase === 'saliendo' || this.fase === 'cerrada') return; // al irse queda la última imagen: la cámara se le acerca
      const t = ms / 1000;
      if (this.cargando) { // el motor todavía arranca y traba la imagen: recién cuando va pareja empieza la animación
        parejos = ms - previo < PAREJO ? parejos + 1 : 0;
        previo = ms;
        requestAnimationFrame(cuadro);
        if (parejos < 3 && (t - desde) * 1000 < PACIENCIA) return;
        this.fase = 'espera';
        this.abierta = this.antes = t;
        this.raiz.classList.add('lista');
        return;
      }
      this.escena.mouse = this.mouse;
      this.escena.dibujar(t - this.abierta, Math.min(0.1, Math.max(0, t - this.antes)), this.encendida ? t - this.encendida : -1);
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

  /** Se entra sin vueltas: la apertura se apaga y aparece el menú. Antes una luz naranja tapaba todo y se corría de un lado a otro. */
  async entrar() {
    this.fase = 'saliendo';
    for (const perilla of this.camas ?? []) {
      perilla.gain.setTargetAtTime(0, perilla.context.currentTime, 0.4);
      setTimeout(() => perilla.disconnect(), 3000);
    }
    if (quieto.matches) { this.cerrar(); this.alEntrar(); return; }
    this.raiz.classList.add('saliendo');
    const apagar = this.raiz.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SE_VA, easing: 'ease-in', fill: 'forwards' });
    await apagar.finished;
    this.cerrar();
    apagar.cancel();
    this.alEntrar();
    document.getElementById('menu-inicio').animate([{ opacity: 0 }, { opacity: 1 }], { duration: LLEGA, easing: 'ease-out' });
  }

  cerrar() {
    this.fase = 'cerrada';
    document.body.classList.remove('en-apertura');
    this.raiz.hidden = true;
    removeEventListener('resize', this.medir);
    removeEventListener('pointerdown', this.tocar);
    removeEventListener('keydown', this.tocar);
    removeEventListener('pointermove', this.seguir);
    this.escena.soltar();
  }
}
