// El tutorial. Al empezar una partida nueva se ofrece la historia, y después una guía enseña a jugar adentro de la partida (guia.js).
// Desde el menú se ve entero: la historia, cómo moverse, qué sube de nivel y la misión.
import { caminoDe, laQueLlegoMasLejos } from '../datos-camino.js';
import { conTeclas } from './controles.js';
import { prepararVivo } from './escena-vivo.js';
import { sonar } from './sonido.js';
import { ESCENAS, LUZ_BASE, META } from './tutorial-escenas.js';

const $ = (id) => document.getElementById(id);
const tactil = () => document.documentElement.classList.contains('tactil');
const VELOCIDAD = 105; // de la práctica, en puntos por segundo
const NITIDEZ_MAX = 1.5;

const ACTO = ['', 'Acto uno', 'Acto dos', 'Acto tres'];
/** Lo que dice la página del camino: cambia con la partida que llegó más lejos. */
function porDondeVa({ acto, titulo, van, pasos }) {
  const ahora = pasos[van];
  const donde = van || acto > 1 ? `<b>${ACTO[acto]}, ${titulo}.</b> ${ahora ? `Vas por la ${acto}.${van + 1} de ${acto}.${pasos.length}: ${ahora.nombre}.` : 'Lo completaste entero.'}` : 'Vas de un paso al otro, a tu ritmo.';
  const como = acto > 2 ? 'Cada paso es una noche que hay que aguantar.' : 'Cada paso tiene su símbolo de luz: lo ves en la oscuridad, en el mapa y arriba, al centro, con lo que hay que hacer.';
  return `${donde} ${como} Este dibujo se completa solo a medida que avanzás, y cada acto trae el suyo.`;
}

const PAGINAS = [
  ['La historia', 'sol', 'El sol no se puso. Se apagó.', 'Fue una tarde cualquiera. Nadie lo tapó ni lo rompió: se fue quedando sin fuego, como una brasa a la que nadie sopla. La noche que cayó no terminó nunca más.'],
  ['La historia', 'carta', 'Unos días antes, llegó una carta', 'La trajo un zorro de fuego, en la boca. Quien la leyó salió esa misma noche, sin decir adónde iba, y no volvió. <b>Nadie más sabe qué decía.</b>'],
  ['La historia', 'hogueras', 'Después se apagaron las hogueras', 'Eran las grandes luces que mantenían vivo al mundo. Se apagaron una por una, y de la oscuridad salieron cosas que la luz no dejaba entrar.'],
  ['La historia', 'nucleo', 'Queda una sola brasa', 'Se llama Núcleo y está a tu cuidado. Alrededor vas a construir tu base. <b>Si el Núcleo cae, perdés.</b>'],
  ['La historia', 'atado', 'Alguien sigue vivo', 'Dicen que a quien leyó la carta lo ataron en lo más oscuro, y que todavía respira. Tu primera misión es llevar la luz hasta ahí y vencer a sus guardias. Desde ese momento lo manejás vos.'],
  ['La oscuridad', 'oscuridad', 'La oscuridad está habitada', 'Solo podés construir donde hay luz. Un farol ilumina una zona nueva, pero <b>despierta a todo lo que dormía ahí</b>. Por eso, primero las torres y después el farol.'],
  ['La oscuridad', 'moverse', 'Probá: mové al héroe', () => `${tactil() ? 'Arrastrá el dedo hacia donde quieras ir' : 'Usá las teclas <kbd>{arriba}</kbd> <kbd>{izquierda}</kbd> <kbd>{abajo}</kbd> <kbd>{derecha}</kbd>'} y juntá las tres brasas. La barra celeste es su <b>ki</b>, que es su fuerza y su luz: en lo oscuro se gasta y camina más lento; en la luz de tu base se recarga.`],
  ['La oscuridad', 'mirar', 'Mirar el mundo', () => `${tactil() ? 'Arrastrá para recorrer el mapa y usá dos dedos para acercar.' : 'Arrastrá con el mouse o usá las flechas para recorrer el mapa.'} El mapita de la esquina muestra hacia dónde ir. Si algo te supera, poné pausa: con el juego quieto también se construye.`],
  ['Tu base', 'base', 'Minas, torres y faroles', 'Las minas van pegadas a un bosque, una cantera o una veta: una sola lo trabaja entero. Los comunes no se agotan; los ricos rinden más, pero se acaban. Con eso construís torres para defenderte y faroles para llegar más lejos.'],
  ['Tu base', 'pelea', 'Las torres pelean solas', 'Cada una tiene lo suyo: unas pegan fuerte, otras frenan o golpean a varios. Combinalas y poné muros adelante. En Expansión empezás con dos; las otras tienen candado y se abren avivando el Núcleo.'],
  ['Crecer', 'niveles', '1. Tus construcciones', 'Ganan experiencia con el uso y suben hasta el nivel 10. En el nivel 3, muchas torres eligen uno de dos caminos, y es para siempre. Mirá todos con la {mejoras} antes de decidir. También podés mejorar cada una con cristal: tocala para ver sus opciones.'],
  ['Crecer', 'arbol', '2. El árbol de Mejoras', () => `Se paga con cristal y vale para toda la base. Tiene tres ramas: Luz, Recursos y Pelea. ${tactil() ? 'Se abre con el botón de abajo a la derecha' : 'Se abre con la tecla <kbd>{mejoras}</kbd>'}, y el número te dice cuántas cosas ya podés subir.`],
  ['Crecer', 'brasas', '3. Lo que queda para siempre', 'Jugando ganás brasas, aunque pierdas. En Mi equipo comprás torres, mutaciones, reliquias y mejoras del héroe que sirven en todas las partidas.'],
  ['La misión', 'camino', 'Tu camino', porDondeVa],
  ['La misión', 'cartas', 'El cuento se arma jugando', 'Cuando tu luz llega a una ruina, te da materiales y a veces una carta. Los altares le enseñan a una de tus torres. Todo lo que se va sabiendo queda en <b>Historia</b> ({historia}): lo que pasó, y cada carta para volver a leerla.'],
  ['La misión', 'vuelve', 'Volvé a encender el mundo', 'Encendé las hogueras, una por una, y averiguá qué pasó con el sol. Empezá con una mina pegada al bosque más cercano: el juego te va guiando.'],
];
const TECLAS = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };

/** Guarda cada construcción ya dibujada: hacerlas de cero en cada cuadro es lento. */
export class Fotos {
  constructor(modelos) {
    this.modelos = modelos;
    this.listas = new Map();
  }

  poner(c, tipo, { nivel = 1, recurso = null, mut = 0 } = {}) {
    const clave = `${tipo}-${nivel}-${recurso}-${mut}`;
    if (!this.listas.has(clave)) {
      const lienzo = document.createElement('canvas');
      lienzo.width = lienzo.height = 480;
      const k = lienzo.getContext('2d');
      k.scale(4, 4);
      k.translate(60, 90);
      this.modelos.retrato(k, tipo, { nivel, recurso, mut });
      this.listas.set(clave, lienzo);
    }
    c.drawImage(this.listas.get(clave), -60, -90, 120, 120);
  }
}

/** Dibuja un cuadro de una escena en su lienzo. Entran siempre 600 x 290 puntos; lo que sobra a los costados muestra más mundo. `cerca`: cuánto se acerca. */
export function pintarEscena(lienzo, escena, t, mas, { antes, cerca = 1 } = {}) {
  const nitidez = Math.min(NITIDEZ_MAX, devicePixelRatio || 1);
  const [w, h] = [lienzo.clientWidth, lienzo.clientHeight];
  if (!w || !h) return;
  const [an, al] = [Math.round(w * nitidez), Math.round(h * nitidez)];
  if (lienzo.width !== an || lienzo.height !== al) [lienzo.width, lienzo.height] = [an, al];
  const u = Math.min(w / 600, h / 290) * cerca;
  const s = { ancho: w / u / 2, arriba: -h / u / 2, abajo: h / u / 2, ...mas };
  antes?.(s);
  const c = lienzo.getContext('2d');
  c.setTransform(u * nitidez, 0, 0, u * nitidez, w * nitidez / 2, h * nitidez / 2);
  escena.pintar(c, t, s);
}

export class Tutorial {
  constructor(modelos) {
    this.fotos = new Fotos(modelos);
    this.lienzo = $('tuto-lienzo');
    this.teclas = new Set();
    this.paginas = PAGINAS;
    $('tuto-si').onclick = () => this.abrir(this.alSeguir);
    $('tuto-no').onclick = () => this.salir();
    $('tuto-saltar').onclick = () => this.salir(this.conGuia); // se saltea la historia, no la guía
    $('tuto-atras').onclick = () => this.ir(this.pagina - 1);
    $('tuto-seguir').onclick = () => {
      if (this.pagina < this.paginas.length - 1) return this.ir(this.pagina + 1);
      this.salir(this.conGuia); // el que se abrió desde el menú no espera ninguna partida: vuelve al menú
    };
    $('tuto-capitulos').onclick = (e) => { const b = e.target.closest('button'); if (b) this.ir(this.paginas.findIndex(([capitulo]) => capitulo === b.dataset.capitulo)); };
    addEventListener('keydown', (e) => this.tecla(e), true);
    addEventListener('keyup', (e) => this.teclas.delete(e.key?.toLowerCase())); // el autocompletado del navegador manda teclas sin `key`
    addEventListener('blur', () => this.teclas.clear());
    this.lienzo.onpointerdown = (e) => { this.dedo = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; this.lienzo.setPointerCapture(e.pointerId); };
    this.lienzo.onpointermove = (e) => { if (this.dedo) Object.assign(this.dedo, { dx: e.clientX - this.dedo.x, dy: e.clientY - this.dedo.y }); };
    this.lienzo.onpointerup = this.lienzo.onpointercancel = () => { this.dedo = null; };
  }

  get abierto() {
    return !$('tutorial').hidden;
  }

  /** Lo ofrece antes de cada partida nueva. `alSeguir()` la empieza, con tutorial o sin él. */
  preguntar(alSeguir) {
    this.alSeguir = alSeguir;
    $('tuto-pregunta').hidden = false;
    $('tuto-si').focus({ preventScroll: true });
  }

  /** `alSeguir`: la partida que está esperando; sin ella, se abrió desde el menú. Con ella va solo la historia: lo demás se aprende jugando. `guardadas`: las partidas, para saber por dónde va el camino. */
  abrir(alSeguir = null, guardadas = []) {
    prepararVivo();
    this.camino = caminoDe(laQueLlegoMasLejos(guardadas));
    this.alSeguir = alSeguir;
    this.conGuia = Boolean(alSeguir);
    this.paginas = alSeguir ? PAGINAS.filter(([capitulo]) => capitulo === 'La historia') : PAGINAS;
    $('tuto-pregunta').hidden = true;
    $('tutorial').hidden = false;
    this.ir(0);
    cancelAnimationFrame(this.pedido);
    this.antes = performance.now();
    this.pedido = requestAnimationFrame((ahora) => this.cuadro(ahora));
  }

  /** Vuelve al menú. */
  cerrar() {
    $('tuto-pregunta').hidden = true;
    $('tutorial').hidden = true;
    cancelAnimationFrame(this.pedido);
    this.teclas.clear();
  }

  /** Sigue con la partida que estaba esperando, si había una. `guia`: con el paso a paso adentro de la partida. */
  salir(guia = false) {
    this.cerrar();
    this.alSeguir?.(guia);
  }

  ir(n) {
    if (n < 0 || n >= this.paginas.length) return;
    this.pagina = n;
    this.t = 0;
    this.dedo = null;
    this.practica = { x: 0, y: 84, ki: 100, juntadas: [], mueve: false, lado: 1 };
    const [capitulo, escena, titulo, texto] = this.paginas[n];
    this.escena = ESCENAS[escena];
    this.sonidos = [...this.escena.sonidos];
    const ultima = n === this.paginas.length - 1;
    $('tuto-titulo').textContent = titulo;
    $('tuto-texto').innerHTML = conTeclas(typeof texto === 'function' ? texto(this.camino) : texto);
    for (const id of ['tuto-titulo', 'tuto-texto']) { const e = $(id); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } // que vuelva a entrar
    $('tuto-capitulos').innerHTML = [...new Set(this.paginas.map(([c]) => c))].map((nombre) => {
      const suyas = this.paginas.flatMap(([c], i) => (c === nombre ? [i] : []));
      return `<button data-capitulo="${nombre}" class="${nombre === capitulo ? 'actual' : ''}">${nombre}<span>${suyas.map((i) => `<i class="${i <= n ? 'si' : ''}"></i>`).join('')}</span></button>`;
    }).join('');
    $('tuto-atras').disabled = n === 0;
    $('tuto-seguir').textContent = !ultima ? 'Seguir' : this.conGuia ? 'Empezar a jugar' : 'Volver al menú';
    $('tuto-saltar').textContent = this.conGuia ? 'Saltar la historia' : 'Salir';
    $('tuto-saltar').hidden = ultima;
    $('tuto-seguir').focus({ preventScroll: true });
  }

  tecla(e) {
    const tecla = e.key?.toLowerCase();
    if (!$('tuto-pregunta').hidden && tecla === 'escape') { e.stopPropagation(); return this.cerrar(); }
    if (!this.abierto) return;
    const practica = this.escena === ESCENAS.moverse;
    if (practica && TECLAS[tecla]) { this.teclas.add(tecla); e.preventDefault(); }
    else if (tecla === 'escape') this.salir();
    else if (tecla === 'arrowright') this.ir(this.pagina + 1);
    else if (tecla === 'arrowleft') this.ir(this.pagina - 1);
    else return;
    e.stopPropagation();
  }

  /** El héroe de la práctica, con las reglas del juego en chico: la luz carga el ki y la oscuridad lo gasta. */
  practicar(dt, ancho) {
    const p = this.practica;
    let [dx, dy] = [0, 0];
    for (const k of this.teclas) { dx += TECLAS[k]?.[0] ?? 0; dy += TECLAS[k]?.[1] ?? 0; }
    if (this.dedo && Math.hypot(this.dedo.dx, this.dedo.dy) > 12) [dx, dy] = [this.dedo.dx, this.dedo.dy];
    const largo = Math.hypot(dx, dy);
    const conLuz = Math.hypot(p.x, p.y) < LUZ_BASE;
    p.mueve = largo > 0;
    p.ki = Math.max(0, Math.min(100, p.ki + dt * (conLuz ? 45 : -14)));
    if (!largo) return;
    const paso = VELOCIDAD * dt * (conLuz ? 1 : 0.7) / largo;
    p.x = Math.max(20 - ancho, Math.min(ancho - 20, p.x + dx * paso));
    p.y = Math.max(-100, Math.min(105, p.y + dy * paso));
    if (dx) p.lado = Math.sign(dx);
    META.brasas.forEach(([x, y], i) => {
      if (p.juntadas.includes(i) || Math.hypot(x - p.x, y - p.y) > META.radio) return;
      p.juntadas.push(i);
      const listo = p.juntadas.length === META.brasas.length;
      sonar(listo ? 'mision' : 'hallazgo');
      if (listo) $('tuto-texto').innerHTML = '<b>¡Eso es!</b> Ya sabés moverte. En el juego, los enemigos que ven al héroe lo persiguen: podés usarlo para traerlos hasta tus torres.';
    });
  }

  cuadro(ahora) {
    this.pedido = requestAnimationFrame((t) => this.cuadro(t));
    const dt = Math.min(0.05, (ahora - this.antes) / 1000);
    this.antes = ahora;
    this.t += dt;
    while (this.sonidos[0]?.[0] <= this.t) sonar(this.sonidos.shift()[1]);
    pintarEscena(this.lienzo, this.escena, this.t, { fotos: this.fotos, practica: this.practica, camino: this.camino }, { antes: (s) => { if (this.escena === ESCENAS.moverse) this.practicar(dt, s.ancho); } });
  }
}
