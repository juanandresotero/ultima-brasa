// La guía: después de la historia, enseña a jugar jugando. Un paso por vez, con la partida corriendo:
// dice qué hacer, y recién cuando lo hiciste te cuenta por qué importa. Al final te deja solo.
import { conTeclas } from './controles.js';
import { CONSTRUCCIONES } from '../datos.js';
import { sonar } from './sonido.js';
import { TACTIL } from './tactil.js';
import { Fotos, pintarEscena } from './tutorial.js';
import { ESCENAS } from './tutorial-escenas.js';

const $ = (id) => document.getElementById(id);
const VUELTA = 11; // segundos que dura cada dibujito antes de volver a empezar
const ENTRE_CUADROS = 40; // milisegundos: es chiquito, no hace falta más
const TORRES_ANTES = 10; // las que hacen falta antes del primer farol: medido en Tranquilo, sin nada de la tienda, con menos casi siempre se pierde
const ESPERA_PELEA = 75; // segundos: si nadie vino a atacar, sigue igual
const cuantos = (estado, cuales) => estado.construcciones.filter((c) => cuales(CONSTRUCCIONES[c.tipo])).length;

// `dibujo`: la escena del tutorial que se ve en la tarjeta. `marca`: qué botón se resalta. `listo(estado, guia)`: cuándo está hecho. `bien`: lo que se explica al hacerlo.
const PASOS = [
  {
    dibujo: 'base', marca: 'mina', titulo: 'Poné una mina',
    texto: `Tocá el botón de la <b>Mina</b>, abajo, y después cualquier parte de un bosque o de una cantera, dentro de tu luz: se pone sola al costado. ${TACTIL ? 'Con dos dedos' : 'Con la rueda del mouse'} te acercás.`,
    listo: (e) => e.construcciones.some((c) => c.recurso),
    bien: 'Esa mina ya junta sola y trabaja el macizo entero: los comunes <b>no se agotan nunca</b>. Arriba ves cuánto tenés de cada cosa: con madera y piedra se construye casi todo. Poné otra cuando puedas.',
  },
  {
    dibujo: 'pelea', marca: 'torre', titulo: 'Poné una torre',
    texto: 'Elegí una <b>torre</b> y ponela cerca del <b>Núcleo</b>: los monstruos van derecho a tu luz.',
    listo: (e) => cuantos(e, (c) => c.torre) > 0,
    bien: 'Las torres <b>pelean solas</b>. Cada una tiene lo suyo: unas pegan fuerte, otras frenan o le dan a varios. Empezás con dos; las que tienen candado se abren avivando el Núcleo.',
  },
  {
    dibujo: 'pelea', marca: 'torre', titulo: `Rodeá el Núcleo con ${TORRES_ANTES} torres`,
    texto: `Poné más minas para pagarlas y repartí las torres <b>por todos los lados</b>. Con menos de ${TORRES_ANTES}, el primer ataque suele ganar. Arriba ves cuánto falta para que te encuentren.`,
    listo: (e) => cuantos(e, (c) => c.torre) >= TORRES_ANTES,
    bien: 'Ahora sí hay con qué recibirlos. Seguí sumando cuando puedas.',
  },
  {
    dibujo: 'oscuridad', marca: 'farol', titulo: 'Llevá la luz más lejos',
    texto: 'Solo se construye donde hay luz, y un <b>Farol</b> la agranda. El primero <b>provoca a la oscuridad</b> a los pocos segundos. Si no lo ponés, igual te encuentran 5 minutos después de tu primera torre: aprovechalos para juntar y construir.',
    listo: (e, g) => cuantos(e, (c) => c.familia === 'farol') > g.faroles,
    bien: 'Ojo: la luz nueva <b>despierta a todo lo que dormía ahí</b>. Por eso el orden es siempre el mismo: primero las torres, después el farol.',
  },
  {
    dibujo: 'nucleo', titulo: 'Aguantá lo que viene',
    texto: `Lo que despertaste va a venir por tu luz: es la última que queda. Dejá trabajar a las torres. Si te supera, ${TACTIL ? 'poné pausa arriba a la derecha' : '<kbd>{pausa}</kbd> pone pausa'}, y en pausa también se construye.`,
    listo: (e, g) => g.caidos > 0 || g.enPaso > ESPERA_PELEA,
    bien: `Así se gana terreno: torres, farol y aguantar. Lo que cae les da experiencia a tus construcciones, que <b>suben de nivel</b> con el uso. ${TACTIL ? 'El botón <b>Reparar</b>' : '<kbd>{reparar}</kbd>'} repara todo lo dañado.`,
  },
  {
    dibujo: 'arbol', marca: 'mejoras', titulo: 'Abrí Mejoras',
    texto: `Tocá el botón de <b>Mejoras</b>, ${TACTIL ? 'a la derecha' : 'abajo a la derecha, o la tecla <kbd>{mejoras}</kbd>'}.`,
    listo: () => !$('arbol').hidden,
    bien: 'Acá está todo lo que sube: tus construcciones y las tres ramas del árbol. Se paga con <b>cristal</b> y vale para toda la base. El número del botón avisa cuando hay algo para subir.',
  },
  {
    dibujo: 'atado', titulo: 'Ahora, tu misión',
    texto: `Arriba está tu misión, con su símbolo de luz: lo vas a ver también en el mapa y en la oscuridad. La primera es llevar tu luz hasta <b>quien leyó la carta</b>: está atado, lejos. En el camino vas a encontrar ruinas con cartas y altares. Lo que se sepa queda en <b>Historia</b>${TACTIL ? ', el botón del libro' : ' (<kbd>{historia}</kbd>)'}.`,
  },
];

// Lo que se explica más adelante, la primera vez que pasa.
const CUANDO_PASE = {
  heroeLibre: ['El héroe es tuyo', `Movelo con ${TACTIL ? 'la palanca de la izquierda' : '{arriba}, {izquierda}, {abajo} y {derecha}'}. La barra celeste es su ki: su fuerza y su luz. En lo oscuro se gasta y camina lento; en la luz de tu base se recarga. Los que lo ven lo persiguen: traelos a tus torres.`],
  nivel: ['Una construcción subió de nivel', 'Llegan hasta el nivel 10. En el 3, muchas torres eligen uno de dos caminos, y es para siempre: miralos en Mejoras antes de decidir.'],
  hoguera: ['Encendiste una hoguera', 'Cada una le enseña un poder al héroe y te da más lugar para guardar. Además ganás brasas, que quedan aunque pierdas: en Mi equipo comprás torres, reliquias y ropa para todas las partidas.'],
};

/** `contar(titulo, texto)` muestra una noticia en la partida. */
export class Guia {
  constructor(contar, modelos) {
    this.contar = contar;
    this.fotos = new Fotos(modelos);
    this.n = null;
    $('tutor-seguir').onclick = () => this.seguir();
    $('tutor-saltar').onclick = () => this.terminar();
  }

  empezar(estado) {
    Object.assign(this, { n: 0, hecho: false, caidos: 0, enPaso: 0, faroles: cuantos(estado, (c) => c.familia === 'farol'), contados: new Set() });
    this.mostrar();
  }

  /** Cierra el paso a paso. Lo que se cuenta más adelante sigue. */
  terminar() {
    this.n = null;
    $('tutor').hidden = true;
    delete document.body.dataset.guia;
  }

  /** Otra partida: no queda nada de la guía anterior. */
  olvidar() {
    this.contados = null;
    this.terminar();
  }

  recibir(eventos) {
    if (!this.contados) return;
    for (const e of eventos) {
      if (e.tipo === 'muerte') this.caidos++;
      const aviso = CUANDO_PASE[e.tipo];
      if (!aviso || this.contados.has(e.tipo)) continue;
      this.contados.add(e.tipo);
      this.contar(...aviso);
    }
  }

  avanzar(estado, segundos) {
    if (this.n === null) return;
    this.dibujar();
    this.enPaso += segundos;
    if (this.hecho || !PASOS[this.n].listo?.(estado, this)) return;
    this.hecho = true;
    sonar('mision');
    this.mostrar();
  }

  dibujar() {
    const ahora = performance.now();
    if (ahora - (this.dibujado ?? 0) < ENTRE_CUADROS) return;
    this.dibujado = ahora;
    const escena = ESCENAS[PASOS[this.n].dibujo];
    pintarEscena($('tutor-escena'), escena, ((ahora - this.desde) / 1000) % (escena.dura ?? VUELTA), { fotos: this.fotos }, { cerca: 1.5 });
  }

  seguir() {
    if (this.n === null || ++this.n >= PASOS.length) return this.terminar();
    Object.assign(this, { hecho: false, enPaso: 0 });
    this.mostrar();
  }

  mostrar() {
    const { marca, titulo, texto, listo, bien } = PASOS[this.n];
    const ultimo = this.n === PASOS.length - 1;
    if (!this.hecho) this.desde = performance.now();
    $('tutor').hidden = false;
    $('tutor').classList.toggle('hecho', this.hecho);
    $('tutor-paso').textContent = `Paso ${this.n + 1} de ${PASOS.length}`;
    $('tutor-titulo').textContent = this.hecho ? '¡Bien!' : titulo;
    $('tutor-texto').innerHTML = conTeclas(this.hecho ? bien : texto);
    $('tutor-seguir').hidden = Boolean(listo) && !this.hecho;
    $('tutor-seguir').textContent = ultimo ? 'A jugar' : 'Seguir';
    $('tutor-saltar').hidden = ultimo;
    if (marca && !this.hecho) document.body.dataset.guia = marca;
    else delete document.body.dataset.guia;
  }
}
