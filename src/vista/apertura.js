// La apertura: lo primero que se ve al entrar, antes del menú. Una brasa sola en lo negro.
// Mientras el juego carga, la brasa está apagada y se va prendiendo con lo que ya está listo (`--carga`, de 0 a 1; empieza en index.html, antes que los módulos).
// Prendida del todo, su luz crece y muestra el fuerte y el título; enseguida la oscuridad se cierra, se lo come letra por letra y lo negro se llena de ojos.
// Espera, callada, a que toquen la brasa: nunca se enciende sola. Ese toque la enciende: aparece el mundo y entran la música y el ambiente.
// El segundo toque lleva al menú. Con el primer toque todo se funde a negro; en negro pasa a pantalla completa si el juego está instalado (sin un toque el navegador no deja)
// y se va trayendo lo que viene después; y desde lo negro se prende el mundo, tomando impulso. Así el cambio de pantalla no se ve y no hay salto.
import { COMIDO, EscenaApertura, SUBE } from './apertura-escena.js';
import { prepararGrabados } from './grabados.js';
import { despertarMusica } from './musica.js';
import { tenderCama } from './paisaje.js';
import { sonar, sonidoActivo } from './sonido.js';
import { TACTIL } from './tactil.js';

const MINIMO = 1.0; // segundos encendida antes de poder pasar al menú: un doble clic no la saltea
const [SE_VA, LLEGA] = [420, 520]; // milisegundos que tarda la apertura en apagarse, y el menú en aparecer
const [PAREJO, PACIENCIA] = [40, 12000]; // milisegundos: un cuadro que tarda menos que eso va fluido, y hasta cuándo se espera que esté todo
const BAJADO = 0.45; // qué parte de la carga es bajar los archivos (la cuenta index.html); el resto, preparar la placa de video. Los sonidos se arman de fondo, sin esperarlos: tardan el doble que todo lo demás
const PRENDIDA = 450; // milisegundos que se la deja ver prendida del todo antes de que su luz crezca
const A_PUNTO = 900; // milisegundos, como mucho, que se espera en negro a que el encendido vaya a salir fluido
const [QUIETA, ACOMODA] = [90, 600]; // milisegundos: cuánto tiene que estar sin cambiar de tamaño la pantalla completa para darla por quieta, y hasta cuándo se la espera
const [A_NEGRO, EN_NEGRO, DE_NEGRO] = [200, 120, 950]; // milisegundos: lo que tarda en taparse todo, lo que se queda negro si no hay cambio de pantalla, y lo que tarda en prenderse
// Lo que se va a ver enseguida (la primera lámina y los héroes para elegir): se trae mientras está todo negro, para que después no haya esperas.
const ADELANTO = ['nucleo', ...['arquero', 'caballero', 'mago'].flatMap((c) => [`elegir-${c}-el`, `elegir-${c}-ella`])];
let adelantadas;
function adelantar() {
  adelantadas ??= ADELANTO.map((nombre) => { const imagen = new Image(); imagen.src = new URL(`../arte/${nombre}.webp`, import.meta.url).href; imagen.decode?.().catch(() => {}); return imagen; });
}
const SIN_RESPUESTA = 1200;
const AMBIENTE = { fuego: 0.6, bosque: 0.45 }; // qué se oye de fondo, y cuán fuerte
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const ahora = () => performance.now() / 1000;
const instalado = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches;

/** Espera a que la imagen vaya pareja: unos cuantos cuadros seguidos sin demoras. */
const fluido = () => new Promise((listo) => {
  const desde = performance.now();
  let [previo, parejos] = [desde, 0];
  const mirar = (ms) => {
    parejos = ms - previo < PAREJO ? parejos + 1 : 0;
    previo = ms;
    if (parejos >= 5 || ms - desde > A_PUNTO) listo(); else requestAnimationFrame(mirar);
  };
  requestAnimationFrame(mirar);
});

export class Apertura {
  fase = 'sin abrir'; // sin abrir -> cargando -> espera -> (acomodando -> a punto) -> encendida -> saliendo -> cerrada

  /** `alEntrar()`: avisa cuando la luz tapó todo, para que aparezca el menú. Devuelve dónde está su brasa. */
  constructor(raiz, alEntrar) {
    this.raiz = raiz;
    this.alEntrar = alEntrar;
    this.motor = null; // Calentar: lo pone juego.js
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
    this.medirYa = () => { clearTimeout(this.porMedir); medir(); };
    this.telon = this.raiz.appendChild(Object.assign(document.createElement('i'), { className: 'telon' }));
    // Al cambiar de tamaño (pasar a pantalla completa lo hace varias veces seguidas) se vuelve a pintar una sola vez, cuando se queda quieto:
    // si no, cada cambio borraba el dibujo y se veían saltos.
    this.medir = () => { clearTimeout(this.porMedir); this.porMedir = setTimeout(medir, 140); };
    this.tocar = (e) => {
      if (e.type === 'keydown' && (e.repeat || e.ctrlKey || e.altKey || e.metaKey || (e.key.length > 1 && e.key !== 'Enter'))) return;
      if (this.fase === 'espera') {
        if (e.type === 'keydown' || this.escena.esBrasa(e.clientX, e.clientY)) this.pedirPantalla();
        else this.escena.aviva = 1; // tocó en otro lado: la brasa se aviva, para que se vea dónde
      }
      else if (this.fase === 'encendida' && ahora() - this.encendida > MINIMO) this.entrar();
    };
    addEventListener('resize', this.medir);
    addEventListener('pointerdown', this.tocar);
    addEventListener('keydown', this.tocar);
    adelantar();
    if (sonidoActivo()) prepararGrabados();
    const desde = ahora();
    let [previo, parejos, completa] = [performance.now(), 0, 0];
    const cuadro = (ms) => {
      if (this.fase === 'saliendo' || this.fase === 'cerrada') return; // al irse queda la última imagen: la cámara se le acerca
      const t = ms / 1000;
      if (this.cargando) { // el motor todavía arranca y traba la imagen: recién cuando va pareja empieza la animación
        parejos = ms - previo < PAREJO ? parejos + 1 : 0;
        previo = ms;
        requestAnimationFrame(cuadro);
        const motor = this.motor?.avance ?? 1;
        window.carga?.poner(BAJADO + (1 - BAJADO) * motor);
        const vencida = (t - desde) * 1000 > PACIENCIA;
        if (!vencida && !(motor === 1 && parejos >= 3)) return;
        completa ||= ms;
        window.carga?.poner(1);
        if (ms - completa < PRENDIDA) return;
        this.fase = 'espera';
        this.antes = t;
        this.abierta = t + SUBE;
        this.raiz.classList.add('sube');
        return;
      }
      if (t >= this.abierta && this.fase === 'espera') this.raiz.classList.add('lista');
      this.escena.mouse = this.mouse;
      const sobre = this.fase === 'espera' && this.mouse && this.escena.esBrasa(this.mouse.x, this.mouse.y);
      this.raiz.classList.toggle('sobre', Boolean(sobre));
      const quiere = t < this.abierta ? 1 : sobre ? 0.7 : 0;
      this.escena.aviva += (quiere - this.escena.aviva) * Math.min(1, Math.max(0, t - this.antes) * (quiere ? 4 : 1.1));
      this.escena.dibujar(t - this.abierta, Math.min(0.1, Math.max(0, t - this.antes)), this.encendida ? t - this.encendida : -1);
      this.antes = t;
      requestAnimationFrame(cuadro);
    };
    addEventListener('pointermove', this.seguir = (e) => { if (e.pointerType === 'mouse') this.mouse = { x: e.clientX, y: e.clientY }; });
    requestAnimationFrame(cuadro);
    return true;
  }

  /**
   * El primer toque: todo se funde a negro. En negro, si el juego está instalado, pasa a pantalla completa (ese cambio hace saltar la imagen, y sobre lo negro no se nota)
   * y se trae lo que viene después. Recién entonces se enciende, y lo negro se va de a poco primero y de golpe después: toma impulso y se prende todo.
   */
  async pedirPantalla() {
    if (quieto.matches) return this.encender();
    this.fase = 'acomodando';
    await this.telon.animate([{ opacity: 0 }, { opacity: 1 }], { duration: A_NEGRO, easing: 'ease-in', fill: 'forwards' }).finished;
    const seguir = async () => {
      if (this.fase !== 'acomodando') return;
      this.fase = 'a punto';
      if (this.escena.W !== innerWidth || this.escena.H !== innerHeight) this.medirYa(); // la pantalla ya tiene su tamaño: se pinta una vez, a oscuras
      this.escena.ensayar(ahora() - this.abierta);
      await fluido();
      this.encender();
      this.telon.animate([{ opacity: 1 }, { opacity: 0.86, offset: 0.45 }, { opacity: 0 }], { duration: DE_NEGRO, easing: 'cubic-bezier(.55, 0, .9, .45)', fill: 'forwards' });
    };
    // En el teléfono no: a pantalla completa pedida así, el navegador deja de achicar la página y todo queda enorme. Instalado ya abre completo solo.
    if (TACTIL || !instalado() || document.fullscreenElement || !document.documentElement.requestFullscreen) return setTimeout(seguir, EN_NEGRO);
    // No se espera un tiempo fijo: se enciende apenas la pantalla deja de cambiar de tamaño (a veces son 100 milisegundos, a veces 400).
    const cuandoQuieta = () => {
      const desde = performance.now();
      let [ancho, alto, igual] = [innerWidth, innerHeight, performance.now()];
      const mirar = (ms) => {
        if (innerWidth !== ancho || innerHeight !== alto) [ancho, alto, igual] = [innerWidth, innerHeight, ms];
        if (ms - igual >= QUIETA || ms - desde >= ACOMODA) seguir(); else requestAnimationFrame(mirar);
      };
      requestAnimationFrame(mirar);
    };
    document.addEventListener('fullscreenchange', cuandoQuieta, { once: true });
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
    clearTimeout(this.porMedir); // una medición pendiente volvía a armar los lienzos de la apertura después de cerrarla
    removeEventListener('pointerdown', this.tocar);
    removeEventListener('keydown', this.tocar);
    removeEventListener('pointermove', this.seguir);
    this.escena.soltar();
  }
}
