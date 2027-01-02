import { salvadosDe } from '../reglas/atrapados.js';
import { callarMurmullo, murmurar } from './sonido.js';
import { ARBOL, AVIVAR, BICHOS, BIOMAS, CATEGORIAS, COMBINACIONES, CONSTRUCCIONES, CUEVAS, ENEMIGOS, EPISODIO2, ESENCIAS, EXPANSION, EXPERIENCIA, habilidadesTipo, HEROE, ISLAS, MACIZOS, MASCOTA, NOCHE_DICE, MEJORAS, nombreTorre, PIEDRA, PODERES, RAREZAS, REGLAS, RITMO, TECLAS_PODER } from '../datos.js';
import { atributos, habilidadesDe } from '../reglas/atributos.js';
import { furia } from '../reglas/enemigos.js';
import { alcanzaCaido, apuroDeVida, atributosHeroe, comoSeGana, evolucion, evolucionTrabada, nombrePieza, paraSubirHeroe, poderesDe, porElegir, rasgosDe, siempreAMano } from '../reglas/heroe.js';
import { faltaDeCalma, ruidoHecho } from '../reglas/expansion.js';
import { construccionEn, dentro, distancia, meteoritoEn, porId, tope, yacimientoEn } from '../reglas/estado.js';
import { minaDe, vetaDe } from '../reglas/yacimientos.js';
import { iluminada } from '../reglas/luz.js';
import { pantanoEn } from '../reglas/pantanos.js';
import { tramoAbierto } from '../reglas/camino.js';
import { quienCuida } from '../datos-guardianes.js';
import { SEMIJEFES } from '../datos-semijefes.js';
import { amoDe, faltanChispas, leFalta, sinDragon } from '../reglas/cueva.js';
import { cuandoSeAbre, trabada } from '../reglas/desbloqueo.js';
import { HORDAS } from '../datos-hordas.js';
import { hordaQueViene } from '../reglas/hordas.js';
import { selladoDe } from '../reglas/pozos.js';
import { Asedio } from './asedio.js';
import { Tablero } from './tablero.js';
import { faltaParaLaHorda } from '../reglas/nucleo.js';
import { aprendenJuntas, nochesDe } from '../reglas/actos.js';
import { faltaElDueno } from '../reglas/dueno.js';
import { ARREPENTIRSE } from '../reglas/reglas.js';
import { seVengan } from '../reglas/rutas.js';
import { contarArmador, contarDueno, contarParte, finDeLaAventura, PREGUNTA_FARO } from './actos.js';
import { Avivar } from './avivar.js';
import { cartaSinLeer, queEs } from '../datos-cronica.js';
import { hayNovedad } from './cronica.js';
import { Poderes } from './poderes.js';
import { cruzoPortal } from '../reglas/final.js';
import { VentanaEsencias } from './esencias.js';
import { VentanaImbuir } from './imbuir.js';
import { conTeclas, nombreTecla, teclaDe } from './controles.js';
import { glifo, tinte } from './poderes-dibujos.js';
import { TACTIL } from './tactil.js';
import { alasPorBuscar, apagada, misionActual, misionesDe, objetivo, venganza } from '../reglas/misiones.js';
import { faltaObra, tiempoObra } from '../reglas/obra.js';
import { simboloDe, simboloSVG } from './simbolos.js';
import { limpio } from './vocacion.js';
import { descansaAscua } from '../reglas/mascota.js';
import { aguante, alasSueltas, aliento, conKi, descansado } from '../reglas/vuelo.js';
import { amontona, disponibles, esperan } from '../reglas/mejoras.js';
import { paraSubir } from '../reglas/experiencia.js';
import { alcanza, mejorasDe, rangoMejora, costoConstruir, costoMejora, costoEn, costoReparar, dondeVa, reemplaza } from '../reglas/ordenes.js';
import { llaveDe } from './llaves.js';
import { guardarPerfil, perfil, recordar, reglaAbierta } from './perfil.js';
import { casillasMochila } from '../reglas/mochila.js';
import { CANDADO, Personaje } from './personaje.js';
import { PantallaArbol } from './arbol.js';
import { rangoDe } from '../reglas/arbol.js';
import { LIBRO } from './cronica.js';
import { PUESTO } from './tienda.js';
import { nombreDe, sumado, verMejora } from './mejoras.js';
import { Premios } from './premios.js';

const $ = (id) => document.getElementById(id);
const RECURSOS = { madera: 'Madera', piedra: 'Piedra', hierro: 'Hierro', cristal: 'Cristal' };
const BORDES = ['norte', 'este', 'sur', 'oeste'];
const DURA_NOTICIA = 8000;
const EXPLICA_A_MANO = 3; // las primeras veces que apaga los poderes automáticos se le explica qué cambia
const MISION_GRANDE = 9000; // milisegundos que una misión nueva se muestra completa
const DURA_CHARLA = 36000;
const SIN_QUERER = 450; // un toque tan pronto era para otra cosa: en plena pelea, la charla se iba sin leerla
/** Segundos como minutos y segundos: 1:05. */
const reloj = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ESPERA_AVISO_LUZ = 10000;

const COMO_VUELA = {
  murcielago: 'Vienen muchos, muerden y se apartan. Son los que menos aguantan.',
  avispon: 'Se queda lejos y tira aguijones: movete de costado para esquivarlos.',
  gargola: 'Se frena, se pone roja y embiste derecho. Correte y pegale mientras descansa.',
  espectro: 'Se esfuma y aparece a tu espalda. Pega poco, pero te chupa el ki que te sostiene en el aire.',
  guiverno: 'Gira a tu alrededor y escupe tres fuegos en abanico. Pasá entre medio y pegale de cerca.',
};
const BRILLA_NUEVA = 12000;
const CADA_CUANTO_CONTAR = 500; // milisegundos entre recuentos de minas
const redondo = (n) => Math.max(0, Math.ceil(n - 1e-6));

function htmlCosto(estado, costo) {
  const partes = Object.entries(costo).filter(([, n]) => n > 0);
  return `<span class="costo">${partes.map(([r, n]) =>
    `<span class="${estado.recursos[r] < n ? 'falta' : ''}"><i class="punto ${r}"></i>${n}</span>`).join('')}</span>`;
}

const VENTANAS = ['arbol', 'personaje', 'poderes', 'ventana-avivar', 'viaje', 'esencias', 'imbuir']; // las grandes: se ve una sola por vez
/** Cómo termina la gente de los calabozos. */
const quedan = (n) => (n ? `${n === 1 ? 'La persona que salvaste se ofrece' : `Las ${n} personas que salvaste se ofrecen`} a hacer la primera guardia.` : 'Por ahora, no hay nadie más que vos para hacer la guardia.');

/** La barrita del ruido que hacen las minas: cuando se llena, los oyeron. */
const medirRuido = (estado) => `<i class="ruido${estado.oido ? ' alto' : ''}" data-tip="Ruido|Las minas se oyen de lejos. Si la barra se llena, te descubren."><b style="width: ${Math.round(ruidoHecho(estado) * 100)}%"></b></i>`;

/** Botones y paneles en HTML. Lee el estado y manda órdenes; nunca lo modifica. */
const VETA_RICA = { madera: 'el bosque rico', piedra: 'la cantera rica', hierro: 'la veta rica de hierro', cristal: 'la veta rica de cristal' };

export class Interfaz {
  constructor(partida) {
    this.vistosEnElCielo = new Set();
    this.enEspera = []; // lo que el héroe tiene para decir cuando termine de hablar
    this.partida = partida;
    this.htmlPrevio = new Map();
    this.minas = {};
    this.contadoEn = 0;
    this.arbol = new PantallaArbol(partida, (id, contenido) => this.html(id, contenido));
    this.personaje = new Personaje(partida, (id, contenido) => this.html(id, contenido));
    this.premios = new Premios(partida);
    this.avivar = new Avivar(partida, (id, contenido) => this.html(id, contenido));
    this.poderes = new Poderes(partida, (id, contenido) => this.html(id, contenido));
    this.esencias = new VentanaEsencias(partida, (id, contenido) => this.html(id, contenido));
    this.imbuir = new VentanaImbuir(partida, (id, contenido) => this.html(id, contenido));
    this.asedio = new Asedio(this);
    this.tablero = new Tablero();
    this.nuevas = {}; // torre recién desbloqueada -> hasta cuándo brilla su botón
    $('tiempo').onclick = (e) => {
      const b = e.target.closest('[data-velocidad]');
      if (b) partida.cambiarVelocidad(Number(b.dataset.velocidad));
    };
    document.addEventListener('pointerover', (e) => this.senialar(e.target.closest('[data-tip]')));
    document.addEventListener('keydown', () => this.senialar(null));
    // Con el dedo no hay "salir de encima": el cartelito se va solo.
    document.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch') return;
      clearTimeout(this.pistaSeVa);
      this.pistaSeVa = setTimeout(() => this.senialar(null), 1800);
    });
    $('ir-menu').onclick = () => partida.irAlMenu();
    $('guardar').onclick = () => partida.guardarAhora(true);
    $('construir').onclick = (e) => {
      const obra = e.target.closest('[data-obra]');
      if (obra) partida.elegirObra(obra.dataset.obra);
    };
    $('reparar').onclick = () => partida.ordenar({ tipo: 'repararTodo' });
    $('adelantar').onclick = () => partida.ordenar({ tipo: 'adelantar' });
    $('habilidades').onclick = () => partida.irAPendiente();
    $('ocultar').onclick = () => this.ocultar();
    $('ver-historia').onclick = () => partida.verHistoria();
    $('ver-tienda').onclick = () => partida.verTienda();
    $('vender').onclick = () => partida.alternarVenta();
    $('ver-arbol').onclick = () => this.alternarArbol();
    $('arbol').onclick = (e) => {
      if (e.target.closest('.cerrar')) this.alternarArbol();
    };
    $('heroe-poderes').onclick = (e) => {
      const poder = e.target.closest('[data-poder]');
      if (poder) partida.ordenar({ tipo: 'poder', id: poder.dataset.poder });
      if (e.target.closest('[data-arbol-poderes]')) this.poderes.alternar(true);
      else if (e.target.closest('[data-volar]')) partida.ordenar({ tipo: 'volar' });
    };
    $('ver-reglas').onclick = () => this.reglas();
    $('mision').onclick = () => {
      const meta = objetivo(partida.estado);
      if (meta) partida.mirar(meta);
    };
    $('heroe-auto').onclick = () => partida.ordenar({ tipo: 'automatico' });
    $('heroe-mascota').onclick = () => partida.ordenar({ tipo: 'ascua' });
    $('cambiar-camara').onclick = () => partida.cambiarCamara();
    $('abrir-viaje').onclick = () => partida.viaje.alternar();
    this.escucharCharla();
    $('panel').onclick = (e) => this.clicPanel(e.target.closest('[data-orden]'));
    // Así la barra espaciadora pausa, en vez de repetir el último botón tocado.
    document.addEventListener('click', (e) => e.target.closest('button')?.blur());
    // Los carteles se rehacen diez veces por segundo; después de un clic o una tecla, enseguida.
    for (const que of ['click', 'keydown']) document.addEventListener(que, () => { partida.faltaInterfaz = 0; });
  }

  get cartelAbierto() {
    return !$('cartel').hidden;
  }

  /** Cartelito con nombre, explicación y costo de lo que está bajo el mouse. `data-tip`: "título|texto". */
  senialar(elemento) {
    if (elemento?.closest('#arbol [data-nodo]')) elemento = null; // las mejoras del árbol se explican adentro de su ventana
    this.senialado = elemento;
    $('pista').hidden = !elemento;
    if (!elemento) return;
    const [titulo, texto = ''] = conTeclas(elemento.dataset.tip).split('|');
    this.html('pista-titulo', titulo);
    this.html('pista-texto', texto);
    this.precioPista();
    const dibujo = elemento.dataset.obra && elemento.querySelector('.dibujo');
    const pieza = elemento.dataset.ver !== undefined && elemento.querySelector('svg:not(.candado, .nicho)'); // una pieza del héroe: va con su dibujo y el color de su magia
    $('pista-dibujo').hidden = !dibujo && !pieza;
    $('pista-dibujo').className = dibujo ? dibujo.className : 'pieza';
    $('pista-dibujo').replaceChildren(...(pieza && !dibujo ? [pieza.cloneNode(true)] : []));
    $('pista').style.setProperty('--grado', elemento.style.getPropertyValue('--grado') || 'var(--brasa)');
    $('pista').classList.toggle('de-pieza', Boolean(pieza));
    $('pista').dataset.grupo = elemento.closest('.categoria')?.classList[1] ?? '';
    const r = elemento.getBoundingClientRect();
    const p = $('pista').getBoundingClientRect();
    const x = Math.min(innerWidth - p.width - 10, Math.max(10, r.left + r.width / 2 - p.width / 2));
    const y = r.top - p.height - 10;
    // En el panel del héroe del celular va al costado, para no taparlo.
    const alCostado = TACTIL && elemento.closest('#heroe');
    const [px, py] = alCostado ? [$('heroe').getBoundingClientRect().right + 14, r.top - 12] : [x, y > 0 ? y : r.bottom + 10];
    $('pista').style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px)`;
    // La puntita que señala de qué habla.
    $('pista').dataset.punta = alCostado ? 'izquierda' : y > 0 ? 'abajo' : 'arriba';
    $('pista').style.setProperty('--punta', `${Math.round(Math.min(p.width - 20, Math.max(20, r.left + r.width / 2 - px)))}px`);
  }

  precioPista() {
    const { precio, costo = '' } = this.senialado.dataset;
    this.html('pista-precio', precio ? htmlCosto(this.partida.estado, Object.fromEntries(precio.split(',').map((p) => p.split(':')).map(([r, n]) => [r, Number(n)]))) : costo);
  }

  /** Los botones se vuelven a dibujar cuando cambian: el cartelito pasa al nuevo sin desaparecer, y su precio se mantiene al día. */
  cuidarPista() {
    if (!this.senialado) return;
    if (this.senialado.isConnected) return this.precioPista();
    const nombre = (e) => e.dataset.tip.split('|')[0];
    this.senialar([...document.querySelectorAll('[data-tip]')].find((e) => nombre(e) === nombre(this.senialado)) ?? null);
  }

  /** ¿Hay algo abierto que se use con el mouse? Con los ojos del héroe, eso lo suelta. */
  get hayPanel() {
    return [...VENTANAS, 'panel'].some((id) => !$(id).hidden);
  }

  /** Las ventanas grandes van de a una: abrir esta cierra las demás. Sin `id`, las cierra todas. */
  soloUna(id = null) {
    for (const otra of VENTANAS) if (otra !== id) $(otra).hidden = true;
    this.senialar(null);
    if (id) this.partida.soltar(); // tampoco entra junto con el panel de una construcción
  }

  cerrarPaneles() {
    this.soloUna();
    this.partida.elegida = null;
    $('panel').hidden = true;
  }

  /** Deja la pantalla solo para el juego. */
  ocultar(si = !document.body.classList.contains('limpio')) {
    document.body.classList.toggle('limpio', si);
    $('ocultar').textContent = si ? 'Mostrar' : 'Ocultar';
    this.senialar(null);
  }

  /** `donde`: la pestaña que se abre. Si falta, la que tenga algo para hacer. */
  alternarArbol(abrir = $('arbol').hidden, donde) {
    $('arbol').hidden = !abrir;
    if (abrir) this.arbol.abrirEn(this.partida.estado, donde);
    if (abrir) this.soloUna('arbol');
    this.senialar(null);
  }

  // Solo toca la página si algo cambió: así no se pierden clics por redibujar.
  html(id, contenido) {
    contenido = conTeclas(contenido);
    if (this.htmlPrevio.get(id) === contenido) return false;
    this.htmlPrevio.set(id, contenido);
    $(id).innerHTML = contenido;
    return true;
  }

  /** Al empezar o cargar otra partida: nada de lo que se contó o quedó prendido en la anterior vale para esta. */
  reiniciar() {
    this.enEspera = [];
    this.callar();
    this.nuevas = {};
    this.vistosEnElCielo.clear();
    Object.assign(this, { explicoEmboscada: false, explicoBotin: false, explicoPuertas: false, misionVista: null });
    this.parejasVistas = new Set();
    document.body.classList.remove('venganza');
  }

  clicPanel(boton) {
    if (!boton) return;
    const { orden, atributo, nivel, habilidad } = boton.dataset;
    const todas = this.paraTodas;
    if (orden === 'solapa') this.solapa = boton.dataset.solapa;
    else if (orden === 'paraTodas') this.paraTodas = !this.paraTodas;
    else if (orden === 'cerrar') this.partida.soltar();
    else if (orden === 'caminos') this.alternarArbol(true, 'caminos');
    else if (orden === 'apostar') this.partida.apostar(this.partida.elegida);
    else this.partida.ordenar({ tipo: orden, id: this.partida.elegida, atributo, nivel: Number(nivel), habilidad, todas });
  }

  avisar(texto, bueno = false) {
    $('aviso').textContent = conTeclas(texto);
    $('aviso').classList.toggle('bien', bueno);
    $('aviso').classList.add('ver');
    clearTimeout(this.reloj);
    this.reloj = setTimeout(() => $('aviso').classList.remove('ver'), 1800);
  }

  /** Tarjeta que se queda unos segundos a la izquierda. `toca` y `hacer`: lo que dice su botón y lo que pasa al tocarla. */
  noticia(titulo, texto, { relato, mal, toca, hacer, carta } = {}) {
    const caja = document.createElement('div');
    caja.className = `noticia placa${mal ? ' mal' : ''}${hacer ? ' toca' : ''}${carta ? ' carta' : ''}`;
    for (const [etiqueta, contenido] of [['b', titulo], ['span', texto], ['i', relato]]) {
      if (contenido) caja.appendChild(Object.assign(document.createElement(etiqueta), { textContent: conTeclas(contenido) }));
    }
    if (hacer) {
      caja.appendChild(Object.assign(document.createElement('button'), { textContent: toca }));
      caja.onclick = () => { caja.remove(); hacer(); };
    }
    $('noticias').prepend(caja); // la nueva arriba: si no entran todas, no se ve la más vieja
    while ($('noticias').children.length > 4) $('noticias').lastChild.remove();
    // Las largas se quedan más: tienen que poder leerse enteras.
    const letras = `${titulo}${texto ?? ''}${relato ?? ''}`.length;
    setTimeout(() => caja.remove(), Math.min(26000, Math.max(relato || carta ? DURA_NOTICIA * 1.6 : DURA_NOTICIA, 3500 + letras * 55)));
  }

  /** Alguien le habla a la persona: recuadro al centro, bien visible. `cara`: su retrato; si falta, es la del héroe. */
  hablar(quien, texto, cara) {
    // De a uno: si está hablando o se están mostrando los premios, lo nuevo espera su turno.
    if (this.premios.abierta || !$('dialogo').hidden) {
      this.enEspera.push([quien, texto, cara]);
      if (this.enEspera.length > 5) this.enEspera.shift();
      return;
    }
    $('dialogo-cara').className = `dibujo ${cara ?? this.partida.iconos.heroe(this.partida.estado.heroe)}`;
    $('dialogo-quien').textContent = quien;
    $('dialogo-texto').textContent = conTeclas(texto);
    $('dialogo').hidden = false;
    $('dialogo').style.setProperty('--habla', Math.ceil(murmurar(texto, quien) / 0.32)); // cuántas veces mueve la cabeza
    this.charlaDesde = performance.now();
    clearTimeout(this.charla);
    this.charla = setTimeout(() => this.callar(), DURA_CHARLA);
  }

  /** Alguien está hablando: el juego espera. */
  get charlando() {
    return !$('dialogo').hidden && !this.premios.abierta;
  }

  /** Mientras alguien habla, un toque en cualquier lado (o Espacio, Enter, Esc) lo pasa, y no hace nada más. */
  escucharCharla() {
    const pasar = (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (performance.now() - this.charlaDesde > SIN_QUERER) this.callar();
    };
    $('velo').onclick = $('dialogo').onclick = pasar;
    addEventListener('mousedown', (e) => { if (this.charlando && document.pointerLockElement) pasar(e); }, true); // con los ojos del héroe no hay puntero
    addEventListener('keydown', (e) => { if (this.charlando && !e.repeat && [' ', 'Enter', 'Escape'].includes(e.key)) pasar(e); }, true);
  }

  /** Se calla, y dice lo que tenía esperando. */
  callar() {
    $('dialogo').hidden = true;
    clearTimeout(this.charla);
    callarMurmullo();
    const sigue = !this.premios?.abierta && this.enEspera.shift();
    if (sigue) this.hablar(...sigue);
  }

  contar(eventos, estado) {
    if (eventos.some((e) => e.tipo === 'renace')) this.noticia('Segunda brasa', 'El Núcleo cayó y volvió a encenderse. No va a pasar otra vez.', { mal: true });
    if (estado.episodio === 3) contarDueno(this, eventos);
    const hoguera = eventos.find((e) => e.tipo === 'hoguera' && e.nueva);
    const premia = hoguera && !this.partida.enPrimera && estado.fase === 'expansion';
    if (premia) this.premiarHoguera(estado, hoguera, eventos.some((e) => e.tipo === 'poderNuevo'));
    for (const e of eventos) {
      if (premia && (e === hoguera || e.tipo === 'poderNuevo')) continue;
      if (e.tipo === 'hallazgo') {
        this.noticia(queEs(estado, e.que).nombre, e.texto, { toca: 'Qué es', hacer: () => this.partida.verHistoria({ parte: 'lugares', que: e.que }) });
        if (e.relato) {
          this.noticia('Apareció una carta', 'Quedó flotando sobre la ruina. Que el héroe pase por ahí y la recoge.', estado.heroe?.primera ? { carta: true } : { toca: 'Ver dónde', carta: true, hacer: () => this.partida.mirarA(e.x, e.y) });
        }
      }
      else if (e.tipo === 'nucleoFuerte') this.noticia('El Núcleo se volvió fuerte', `Juntó tanto calor que desborda${e.cargas > 1 ? `, y guarda ${e.cargas} cargas` : ''}. Avivalo y elegí qué nace de ese fuego: algo con candado, un recurso o un poder de dios.`);
      else if (e.tipo === 'hoguera' && estado.episodio === 3) this.noticia('Pozo sellado', 'Donde salía la oscuridad ahora hay luz, y es tuya.');
      else if (e.tipo === 'hoguera') this.noticia('Hoguera encendida', `Vuelve la luz a la región: ${BIOMAS[e.bioma].nombre}.`);
      else if (e.tipo === 'pozoDespierta') {
        if (e.numero === 1) this.hablar('El héroe', NOCHE_DICE.pozo);
        this.noticia('El pozo despertó', `Va a mandar ${e.tandas} oleadas${e.lados > 1 ? `, por ${e.lados} lados a la vez` : ''}. La primera sale en ${ISLAS.pozo.aviso} segundos, de la orilla de la isla.`, { mal: true });
      } else if (e.tipo === 'pozoOleada') this.noticia(`Oleada ${e.tanda} de ${e.de}`, `Son ${e.cantidad}. ${e.tanda === e.de ? 'Es la última.' : 'Vienen por tu luz.'}`, { mal: true, toca: 'Ver dónde', hacer: () => this.partida.mirarA(e.x, e.y) });
      else if (e.tipo === 'pozoVencido') this.noticia('El pozo se quedó sin nada', `Te dio: ${e.texto}. Cuando no quede ningún monstruo cerca, se sella.`);
      else if (e.tipo === 'semijefe') this.noticia(`Ahora sale ${SEMIJEFES[e.que].nombre}`, `${SEMIJEFES[e.que].aparece} ${SEMIJEFES[e.que].truco}`, { mal: true });
      else if (e.tipo === 'heroeLibre') this.noticia('Liberaste al héroe', 'Movelo con {arriba}, {izquierda}, {abajo} y {derecha}: la cámara lo sigue. Su ki es su fuerza y su luz; en la oscuridad lo va perdiendo. Pega solo con su arma y tira poderes con {poder1}. Con la {equipo} ves su equipo, y con la {automatico} elegís si los poderes los tira solo o los tirás vos.');
      else if (e.tipo === 'pideMascota') this.hablar('El héroe', `Gracias por soltarme. Pero no estoy completo: me falta ${MASCOTA.nombre}, mi guardiana, un zorro de fuego. Ella me encontró a mí, con una carta en la boca, y por esa carta estoy acá. Nos separaron cuando me atraparon. Puedo sentir dónde está: te la marqué en el mapa. Llevame hasta ella.`);
      else if (e.tipo === 'mascotaLibre') this.hablar('El héroe', `¡${MASCOTA.nombre}! Sabía que seguías viva. Ahora viene con nosotros: cuando me veas perdiendo una pelea, ella me va a dar fuerza.${estado.hogueras.some((h) => h.encendidaEn !== undefined) ? "" : " Llevemos la luz hasta una hoguera."}`);
      else if (e.tipo === 'guardianLibre') this.liberar(quienCuida(e.quienes), estado);
      else if (e.tipo === 'mision' && e.numero === 4) this.hablar('El héroe', 'Con esa hoguera la oscuridad se asustó: puso una piedra negra para sostenerse. Te la marqué. Solo yo puedo romperla, pero cuando se rompa va a caernos encima todo lo que hay ahí afuera, por todos lados y durante minutos. Reforzá la base entera antes de llevarme.');
      else if (e.tipo === 'mision' && e.numero === 5) this.hablar('El héroe', `Se rompió… y la oscuridad lo sintió. Tenemos ${PIEDRA.venganza.demora / 60} minutos antes de que lleguen, por todos lados. ¡Volvamos a la base! Repará todo y poné torres donde falten.`);
      else if (e.tipo === 'cueva' && e.cual === 'raices') this.hablar('El héroe', 'La luz no prende. Y escuchá… hay gente ahí abajo. Son calabozos, y algo los llenó de tela. Voy a entrar solo. A los que estén colgados se les va a ir apagando la brasa: tengo que llegar rápido y quedarme un momento al lado de cada uno. Los que salve vienen conmigo.');
      else if (e.tipo === 'cueva' && e.cual === 'foso') this.hablar('El héroe', 'El piso tiembla. Abajo hay un foso, y algo del tamaño de una montaña que sigue haciendo la ronda. Es el carcelero: nadie le avisó que todos se fueron. Mientras camine, esta hoguera no va a arder.');
      else if (e.tipo === 'puerta') this.contarPorton(e, estado);
      else if (e.tipo === 'llavera') {
        const ella = this.partida.iconos.criatura('llavera');
        this.hablar('La Llavera', '¿Quién anda? ¿Es el relevo?… Perdoname, no veo: mi farol se apagó hace años, y nadie vino a cambiarme el turno. La primera hoguera está bajo llave. La llave la tengo yo.', ella);
        this.hablar('El héroe', 'Otra persona que se quedó cuidando sola. Vamos, yo te alumbro. Camina despacio, y si algo se le acerca se agacha y no se mueve: tengo que ir al lado y sacarle los monstruos de encima. Si antes ilumino el pasillo con faroles, van a salir menos.');
      } else if (e.tipo === 'llaveraSusto') this.noticia('¡Emboscada!', 'Oyeron las llaves. La Llavera no camina mientras los tenga cerca.', { mal: true });
      else if (e.tipo === 'llaveraLlega') {
        this.hablar('La Llavera', 'Es acá. Conozco el ruido de esta cerradura… Listo. Ya puede arder. Yo me quedo: alguien tiene que cuidar que no se apague. Pero ahora sé que alguien viene atrás.', this.partida.iconos.criatura('llavera'));
        this.noticia('La hoguera ya no está bajo llave', 'Llevá tu luz hasta ella y vencé a su guardián.');
      } else if (e.tipo === 'mano') {
        this.hablar('El héroe', `¿Qué es eso?… Una mano. Mirá a ${MASCOTA.nombre}: casi no le queda fuego. No nos está atacando: busca a tientas, como quien duerme y tiene frío. A eso no le puedo pegar. ¡Corré! O poné un farol lejos de nosotros: creo que lo que quiere es una luz.`);
        this.noticia('No se puede pelear con ella', 'Escapá hasta que se canse, o distraela con un farol recién puesto. Cuando se marque el piso, salí de ahí: aplasta todo, también a los monstruos.', { mal: true });
      } else if (e.tipo === 'manoTieneLuz') this.hablar('El héroe', 'Cerró los dedos despacio, sobre una luz tan chica… y se fue. No quería lastimarnos. ¿De quién es una mano así?');
      else if (e.tipo === 'manoSeVa' && e.cansada) this.hablar('El héroe', 'Se cansó de buscar. Se la llevó la oscuridad, vacía. ¿De quién es una mano así?');
      else if (e.tipo === 'espejos') this.hablar('El héroe', `Esta hoguera está muerta: solo la prende la luz de otra. Por eso hay ${e.cuantos} espejos de bronce hasta allá. Tengo que quedarme al lado de cada uno mientras gira, hasta que su rayo pegue en el que sigue. Chirrían, y eso los va a traer: poné faroles y torres antes de tocarlos.`);
      else if (e.tipo === 'espejoPuesto' && e.faltan) this.noticia('El rayo llegó al espejo que sigue', `${e.faltan === 1 ? 'Falta uno' : `Faltan ${e.faltan}`}. Que no rompan este mientras vas al otro.`);
      else if (e.tipo === 'espejoRoto') this.noticia('Rompieron un espejo', 'El rayo se cortó ahí. Volvé a girarlo: esta vez cuesta menos y ya no lo van a poder romper.', { mal: true });
      else if (e.tipo === 'rayoLlega') this.noticia('El rayo llegó a la hoguera', 'Ya puede arder. Llevá tu luz y vencé a su guardián.');
      else if (e.tipo === 'salvado') this.noticia(e.van === 1 ? 'Salvaste a uno' : `Ya son ${e.van} a salvo`, e.van === 1 ? 'Agarró lo primero que encontró y te sigue. Pelea con vos.' : 'Vienen con vos y pelean.');
      else if (e.tipo === 'seApago') this.noticia('Una brasa se apagó', 'No llegaste a tiempo a uno de los capullos.', { mal: true });
      else if (e.tipo === 'eternaRinde' && estado.vecesRendida === 1) this.hablar('El héroe', 'Se quedó sin fuerzas… pero no se muere. No se puede. Mirá: va detrás de mi brasa, es lo único que la puede llenar. Voy a cruzar su celda despacio, para que me siga, y salgo por el otro lado. Cuando quede adentro y yo afuera, se cierra sola. Rápido, que se recupera.');
      else if (e.tipo === 'eternaRinde') this.noticia('Otra vez sin fuerzas', 'Cruzá la celda con ella detrás y salí por el otro lado.');
      else if (e.tipo === 'eternaSeSuelta') this.noticia('Se recuperó', 'Tardaste demasiado en llevarla. Hay que volver a debilitarla, pero le queda menos.', { mal: true });
      else if (e.tipo === 'eternaEspera') this.hablar('El héroe', 'Es la celda del medio. Los fierros están doblados… desde adentro. A oscuras no le hacemos nada: hay que llevarle la luz. Va a querer salir por los portones que abrimos. Poné faroles en su camino, que la frenan, y defendelos.');
      else if (e.tipo === 'eternaDespierta') this.noticia('Despertó la Oscuridad Eterna', 'Tiene un manto violeta mientras no le llegue la luz de tu base. Lo que se pinta en el piso avisa dónde va a pegar; en violeta, qué farol va a apagar.', { mal: true });
      else if (e.tipo === 'eternaLlama') this.noticia('La oscuridad saca más monstruos', 'Vienen a defenderla.', { mal: true });
      else if (e.tipo === 'parteFaro') contarParte(this, e);
      else if (e.tipo === 'armador') contarArmador(this);
      else if (e.tipo === 'fogon') this.noticia('Prendiste un fogón', 'El héroe recuperó toda su vida y su ki. Si cae, vuelve a entrar desde acá.');
      else if (e.tipo === 'madriguera') this.noticia('Una cueva en la pared', 'Mientras tu luz la toque, van a salir monstruos de ahí. Si la dejás a oscuras, se calla.', { mal: true });
      else if (e.tipo === 'cueva') this.hablar('El héroe', 'La última hoguera es distinta: no le alcanza con tu luz. Cuando la apagaron, un dragón se tragó sus chispas y se fue a dormir con ellas. Te marqué la entrada de la cueva. Ahí tus torres no llegan: tengo que ir yo. Mientras esté adentro, afuera no pasa nada.');
      else if (e.tipo === 'hogueraApagada') this.noticia('Te apagaron una hoguera', 'Quedó marcada en rojo. Iluminala y despejá de monstruos alrededor, y se vuelve a encender.', { mal: true, toca: 'Ver dónde', hacer: () => this.partida.mirarA(e.x, e.y) });
      else if (e.tipo === 'faltanChispas') this.noticia('Esta hoguera no enciende', this.porQueNo(estado, e), { mal: true });
      else if (e.tipo === 'entraCueva') this.noticia(CUEVAS[e.cual].nombre, e.sigue ? 'Volvés desde el último fogón.' : 'Por donde pasás queda luz, y se apaga muy despacio. Los monstruos solo te ven si te acercás. Sueltan mucho equipo: tocalo de cerca para agarrarlo. Los cofres guardan piezas mágicas. En los fogones se descansa.');
      else if (e.tipo === 'dragonDespierta') this.noticia(`Despertó: ${ENEMIGOS[e.que].nombre}`, 'Lo que se pinta en el piso es donde va a pegar: salí de ahí antes de que se llene. Si te alejás mucho, vuelve a dormirse y se cura.', { mal: true });
      else if (e.tipo === 'dragonLlama') this.noticia(`${ENEMIGOS[e.que].nombre} llamó a los suyos`, 'Vienen a defender la guarida.', { mal: true });
      else if (e.tipo === 'cofreMagico') this.noticia(e.delJefe ? 'Lo que guardaba' : 'Cofre de la cueva', `${e.texto}. Con {equipo} ves qué hace.`);
      else if (e.tipo === 'pantano' && e.primera) this.noticia('Pantano de sombra', 'Oscuridad hecha charco: adentro casi no avanzás. Tu luz lo seca, y volando se pasa por arriba.', { mal: true });
      else if (e.tipo === 'dragonVencido') this.noticia(`Venciste: ${ENEMIGOS[e.que].nombre}`, `Lo que guardaba ya es tuyo. Ahora tomá ${Object.values(CUEVAS).find((c) => c.jefe === e.que).deja.que}: está donde cayó.`);
      else if (e.tipo === 'chispas') this.hablar('El héroe', CUEVAS[e.cual].deja.dice);
      else if (e.tipo === 'saleCueva' && e.vencida && sinDragon(this.partida.mundo) > 1) this.noticia('La oscuridad se quedó sin su dragón', 'Está furiosa: ahora manda monstruos más seguido.', { mal: true });
      else if (e.tipo === 'saleCueva' && !e.vencida) this.noticia(e.cayo ? 'La cueva te escupió' : 'Saliste de la cueva', e.cayo ? 'El héroe vuelve al Núcleo en unos segundos. Su equipo lo espera en la entrada de la cueva. Los monstruos que venció no vuelven.' : 'Podés volver a entrar cuando quieras: los monstruos que venciste no vuelven.');
      else if (e.tipo === 'salida') this.preguntarSalida();
      else if (e.tipo === 'portal') this.hablar('El héroe', 'Todas arden… y se abrió algo al lado de la última. Un portal. No se cierra. Creo que me está esperando a mí: llevame.');
      else if (e.tipo === 'portalCruzado') {
        this.hablar('El héroe', 'No cambiamos de lugar: es el mismo mapa, pero ahora lo ves con mis ojos. Tu base sigue donde la dejaste, y si la atacan mientras estamos acá, la pueden romper. Arriba, en la brújula, siempre dice para dónde está. Con la {camara} volvés a verla desde el cielo.');
        this.hablar('El héroe', 'Mirando así aparecen tres lágrimas de sol, las últimas gotas de su luz, y solo así las puedo tocar. Si las juntamos, Ella nos va a sentir llegar. También hay cofres que desde arriba no se veían. Con la {viajar} viajo entre tus luces.');
      }
      else if (e.tipo === 'guardia') this.noticia('La lágrima tiene guardia', 'Salieron de la oscuridad. ¡Cubrite!', { mal: true });
      else if (e.tipo === 'lagrima') this.noticia('Lágrima de sol', e.faltan ? `Está tibia. Faltan ${e.faltan}.` : 'Ya tenés las tres. Algo se despertó muy lejos.');
      else if (e.tipo === 'llamaCae') {
        if (e.primera) this.hablar('El héroe', 'Mirá lo que guardaba: una llama encerrada en vidrio, viva todavía, y un altar para soltarla. Con ella y tres residuos de reliquia puedo despertar lo que duerme en mi arma. Los residuos quedan al romper reliquias.');
        this.noticia('Llama encapsulada', e.primera ? 'Poné el altar donde quieras, cerca del Núcleo.' : 'Sirve para imbuir un arma en el altar.', { toca: e.primera ? 'Poner el altar' : 'Ir al altar', hacer: () => this.imbuir.pedir() });
      }
      else if (e.tipo === 'esencia') {
        const { nombre, texto } = ESENCIAS.tipos[e.que];
        if (e.primera) this.hablar('El héroe', `Acá había alguien. Se fue, muerto de miedo, y dejó lo mejor que tenía: ${nombre.toLowerCase()}. ${texto} Son esencias, y solo las veo mirando así. Puedo llevar hasta ${ESENCIAS.tope}. Con la {esencias} elegís cuál usar, pero cada una sirve una sola vez.`);
        else this.noticia(nombre, `${texto} {esencias} para usarla.`);
      } else if (e.tipo === 'esenciasLlenas') this.noticia('No te entra otra esencia', `Ya llevás ${ESENCIAS.tope}. Usá una con {esencias} y volvé: esta se queda acá.`, { mal: true });
      else if (e.tipo === 'esenciaTermina') this.noticia('Se apagó una esencia', `${ESENCIAS.tipos[e.que].nombre} ya hizo lo suyo.`);
      else if (e.tipo === 'cofre') this.noticia('Abriste un cofre', `${e.texto}.`);
      else if (e.tipo === 'ellaEspera') this.hablar('El héroe', `Ella ya sabe que vamos. ${estado.hogueras.some((h) => h.vencida && h.guardianes.includes('primero')) ? 'Le voy a decir que vine a relevarla, pero ya no creo que me escuche. ' : ''}Los disparos se frenan con el escudo o con un muro. Pero cuando su ojo se ponga rojo, el escudo no alcanza: hay que estar detrás de algo. Y llevemos faroles, que su lugar es pura oscuridad.`);
      else if (e.tipo === 'ellaDespierta') this.noticia('Ella abrió los ojos', 'Si te alejás mucho, se cura.', { mal: true });
      else if (e.tipo === 'ellaLlama') this.noticia('Ella llamó a los suyos', 'Vienen a defenderla.', { mal: true });
      else if (e.tipo === 'cuentaCalma') this.noticia('Tenés 5 minutos', 'Es lo que tardan en encontrarte. Si ponés un farol, vienen enseguida.');
      else if (e.tipo === 'ruido') this.noticia(e.nivel === 2 ? 'Nos oyeron' : 'Algo se movió en lo oscuro', e.nivel === 2 ? 'Ya vienen.' : 'Nos están escuchando.', { mal: true });
      else if (e.tipo === 'provocada') this.noticia('Te vieron', `${e.porFarol ? 'Fue la luz del primer farol.' : 'Se terminó la calma.'} Desde ahora van a venir por tu luz.`, { mal: true });
      else if (e.tipo === 'hordaAviso') {
        if (e.n === 1) this.hablar('El héroe', `Mirá allá, en lo oscuro… Son ${e.cantidad}, todos juntos. Esto no es como antes: vienen en horda, y vienen por la luz. Tenemos diez segundos.`);
      } else if (e.tipo === 'hordaVencida') this.noticia('Cayó la horda', `Eran ${e.cantidad}. Te dio: ${e.texto}.`);
      else if (e.tipo === 'hordaNucleo') this.noticia('¡Atacan por todos lados!', `Son ${e.cantidad}${e.jefe ? ', y traen un guardián' : ''}. Vienen a apagar el Núcleo.`, { mal: true });
      else if (e.tipo === 'oleadaPiedra') this.hablar('El héroe', '¡Ahí vienen! Por todos lados. Y esto recién empieza: cada tanda va a ser peor. ¡Aguantemos!');
      else if (e.tipo === 'mareaAviso') { this.hablar('El héroe', `Algo enorme se está juntando en lo oscuro. Son ${e.cantidad}, todos juntos, y miran a tu luz mejor defendida: vienen de ${this.rumboDesde(e.blanco, e)}. Tenés ${PIEDRA.venganza.cada} segundos. ¡Repará y reforzá ese lado!`); this.noticia('Se junta la marea', 'Va a romper. Los explosivos abren el paso: que tus torres no estén todas pegadas.', { mal: true }); }
      else if (e.tipo === 'mareaSale') this.noticia('¡Viene la marea!', 'Todos a la vez, derecho a la luz que más cuidás. El hielo los frena; aturdirlos sirve de a ratos.', { mal: true });
      else if (e.tipo === 'tandaPiedra' && e.ultima) this.hablar('El héroe', '¡Es la última tanda, y trae otro guardián! ¡No aflojemos ahora!');
      else if (e.tipo === 'tandaPiedra' && PIEDRA.venganza.guardianes[e.tanda - 1]) this.noticia('Viene un guardián', 'Es lento y durísimo. Juntá al héroe con tus torres.', { mal: true });
      else if (e.tipo === 'oleadaVencida') { this.noticia('Resististe la venganza', `Te dio: ${e.texto}.`); this.hablar('El héroe', 'Se fueron… Aguantamos todo lo que tenía. Ya nada sostiene a la oscuridad: encendamos las hogueras que faltan.'); }
      else if (e.tipo === 'piedraAviso') this.noticia('La piedra tiembla', 'Los que estaban cerca vienen a defenderla.', { mal: true });
      else if (e.tipo === 'piedraRota') this.noticia('Rompiste la piedra oscura', `Te dio: ${e.texto}.`);
      else if (['pareja', 'comboHielo', 'comboArde'].includes(e.tipo)) {
        // La primera vez que una pareja hace lo suyo, se cuenta: así se entiende por qué conviene llevarlas juntas.
        const pareja = COMBINACIONES[{ comboHielo: 'estallido', comboArde: 'arde' }[e.tipo] ?? e.que];
        if (!this.parejasVistas.has(pareja.id)) { this.parejasVistas.add(pareja.id); this.noticia(`Pareja: ${pareja.nombre}`, pareja.torres.map((t) => CONSTRUCCIONES[t].nombre).join(' + ')); }
      }
      else if (e.tipo === 'emboscada' && !this.explicoEmboscada) {
        this.explicoEmboscada = true;
        this.noticia('La oscuridad te encontró', 'Mientras estés lejos de tu luz van a seguir saliendo a buscarte.', { mal: true });
      }
      else if (e.tipo === 'heroeCae' && this.partida.enCueva) continue; // al salir se cuenta todo junto
      else if (e.tipo === 'heroeCae') this.noticia('Tu héroe cayó', `${e.bolsa ? 'Su equipo quedó donde cayó: vas a tener que ir a buscarlo. ' : ''}Conserva su nivel y vuelve al Núcleo en ${HEROE.revive} segundos.`, { mal: true });
      else if (e.tipo === 'heroeRenace') this.noticia('¡Renació!', e.enElLugar ? 'Se levantó ahí mismo, con todo puesto.' : `Se levantó ${this.partida.enCueva ? 'en la entrada' : 'junto al Núcleo'}, con todo puesto.`);
      else if (e.tipo === 'heroeVuelve') this.noticia('Tu héroe volvió', 'Está de nuevo junto al Núcleo.');
      else if (e.tipo === 'botin' && e.que === 'pieza' && !this.explicoBotin) {
        this.explicoBotin = true;
        this.noticia('Cayó equipo', 'Es el contorno de luz que quedó en el piso. Acercá al héroe y tocalo para agarrarlo.');
      } else if (e.tipo === 'bolsa') this.noticia('Recuperaste tu equipo', 'El héroe volvió a ponerse lo que había perdido.');
      else if (e.tipo === 'nivelHeroe' && e.evolucion) this.noticia(`Tu héroe evolucionó: ${e.evolucion}`, 'Es más fuerte, y se le nota.');
      else if (e.tipo === 'poderNuevo') {
        this.noticia('El héroe puede aprender un poder', 'Abrí sus poderes ({poderes}) y elegí uno de los cinco. Si después no te convence, lo reseteás con cristal.');
        if (estado.heroe.brasas <= HEROE.mochila.hilerasMas) this.noticia('La mochila creció', `Se le abrió una hilera más: ahora tiene ${casillasMochila(estado.heroe)} casillas.`);
        this.hablar('El héroe', 'Este fuego me despertó algo. Puedo aprender un poder nuevo: elegilo vos, con la {poderes}.');
      }
      else if (e.tipo === 'alas' && e.vuelven) {
        this.noticia('Volvieron las alas de ceniza', 'Seguí la señal dorada. Con ellas el héroe pasa por encima de muros y montes ({volar}). Ahora no se apagan.');
        this.hablar('El héroe', 'Con mis ojos los muros me cortan el paso… pero siento otra vez esas alas. Están marcadas en el mapa: llevame y vamos a poder volar.');
      }
      else if (e.tipo === 'alas') {
        this.noticia('Alas de ceniza', 'Cayeron en la oscuridad. Seguí la señal dorada antes de encender la tercera hoguera, o se apagan.');
        this.hablar('El héroe', 'Algo con alas cayó allá afuera… Con eso podría volar. Llevame antes de encender la próxima hoguera, o se van a apagar.');
      }
      else if (e.tipo === 'alasTomadas') this.noticia('Ahora tu héroe vuela', `Con {volar} despega y baja. Al principio aguanta ${HEROE.alas.aguante[0]} segundos: las alas se mejoran con cristal, en su ventana. Fuera de tu luz casi no puede volar: va más lento, pierde ki, se cansa mucho más rápido y, si se queda sin aliento ahí, cae mareado.`);
      else if (e.tipo === 'cielo' && !this.vistosEnElCielo.has(e.que)) {
        this.vistosEnElCielo.add(e.que); // cada uno se presenta una sola vez
        this.noticia(`En el cielo: ${ENEMIGOS[e.que].nombre}`, `${COMO_VUELA[e.que]} Si bajás, te dejan.`, { mal: true });
      }
      else if (e.tipo === 'dardo' && e.que === 'cria' && !this.vistosEnElCielo.has('cria')) {
        this.vistosEnElCielo.add('cria');
        this.noticia('Crías del dragón', 'Escupen fuego de lejos. Cuando se les enciende la boca, correte: el fuego va derecho. Los árboles también te tapan.', { mal: true });
      }
      else if ((e.tipo === 'nubeCarga' || (e.tipo === 'dardo' && e.que === 'escupidor' && estado.huella)) && !this.vistosEnElCielo.has(e.tipo)) {
        this.vistosEnElCielo.add(e.tipo);
        if (e.tipo === 'nubeCarga') this.noticia('Nubes negras', 'Te siguen y descargan rayos donde se marca el piso. Corréte: cuando se quedan sin rayos, se deshacen.', { mal: true });
        else this.noticia('Veneno', 'El escupidor tira adonde estás parado. Salí del círculo antes de que caiga, y no pises el charco.', { mal: true });
      }
      else if (e.tipo === 'cansado') this.avisar(e.sinKi ? 'Se quedó sin ki y bajó: lo recupera en tu luz' : 'Se quedó sin aliento: en unos segundos puede volver a volar');
      else if (e.tipo === 'sinKi') this.avisar('Sin ki no puede pegar: llevalo a la luz');
      else if (e.tipo === 'mareado') this.avisar(`Se quedó sin ${e.sinKi ? 'ki' : 'aliento'} en la oscuridad: cayó mareado`);
      else if (e.tipo === 'alasPerdidas') this.noticia('Las alas se apagaron', 'La tercera hoguera ardió antes de que las tomaras. Puede que vuelvan más adelante.', { mal: true });
      else if (e.tipo === 'agotada') this.noticia(`Se acabó ${VETA_RICA[e.que]}`, 'Ya dio todo, y donde estaba ahora se pasa: si te tapaba un costado, cerralo.', { mal: true });
      else if (e.tipo === 'porAgotarse') this.noticia(`Se está acabando ${VETA_RICA[e.que]}`, 'Cuando dé lo último desaparece, y por ahí van a poder pasar.');
      else if (e.tipo === 'meteorito') this.noticia('Cayó un meteorito', e.cerca ? 'Dentro de tu luz: tocalo para recogerlo.' : 'Lejos, en la oscuridad. Va a quedar ahí hasta que llegues con tu luz.');
      else if (e.tipo === 'regreso') this.noticia('La oscuridad recuperó una zona', `${e.cantidad} criaturas volvieron a su lugar.`, { mal: true });
      else if (e.tipo === 'destruida' && estado.modo === 'expansion' && CONSTRUCCIONES[e.que].luz && performance.now() - (this.avisoLuz ?? -Infinity) > ESPERA_AVISO_LUZ) {
        this.avisoLuz = performance.now(); // en una pelea grande caen varias: con un aviso alcanza
        this.noticia('Perdiste una luz', 'Esa zona quedó a oscuras. Si no volvés pronto, la van a ocupar de nuevo.', { mal: true });
      }
      else if (e.tipo === 'nivel') {
        const c = porId(estado, e.id);
        if (c && habilidadesTipo(c.tipo)?.[e.nivel] && this.partida.enPrimera && aprendenJuntas(estado)) this.noticia(`${CONSTRUCCIONES[c.tipo].nombre}: nivel ${e.nivel}`, c.progreso.propio ? 'Puede elegir su camino. Tocala desde arriba ({camara}).' : 'Hay una habilidad para elegir en Mejoras. Vale para todas las de su tipo.');
      }
    }
    // La primera vez que aparece cada monstruo nuevo, se dice quién es y qué tiene de distinto.
    for (const tipo of Object.keys(BICHOS)) if (!(estado.bichosVistos ??= []).includes(tipo) && estado.enemigos.some((e) => e.tipo === tipo && iluminada(estado, Math.round(e.x), Math.round(e.y)))) {
      estado.bichosVistos.push(tipo);
      this.noticia(`Nuevo: ${ENEMIGOS[tipo].nombre}`, ENEMIGOS[tipo].truco, { mal: true });
    }
    this.contarDespertar(eventos.filter((e) => e.tipo === 'despertar'), estado); // al final, así queda arriba de todo
  }

  /** Lo que se despertó con la luz nueva y, si cuidaba una hoguera, quién es y cómo se lo enfrenta. */
  contarDespertar(despiertan, estado) {
    if (!despiertan.length) return;
    const vienen = `${despiertan.reduce((n, e) => n + e.cantidad, 0)} criaturas vienen hacia tu luz.`;
    const guardianes = despiertan.find((e) => e.guardianes)?.guardianes;
    if (!guardianes) return this.noticia(despiertan.some((e) => e.jefe) ? 'Despertaste a un guardián' : 'Algo despertó', vienen, { mal: true });
    const { nombre, truco, aparece } = quienCuida(guardianes);
    const cuida = estado.episodio === 2 ? 'No es él: es el recuerdo que la Oscuridad Eterna se guardó, puesto a cuidar esta hoguera.' : 'Cuida esta hoguera.';
    this.noticia(estado.episodio === 2 ? `Un recuerdo: ${nombre}` : nombre, `${cuida} ${truco} ${vienen}`, { mal: true, relato: aparece });
  }

  /** Vencer a quien cuidaba la hoguera lo libera: cuenta lo que recuerda, y su parte se suma al cuento. Del otro lado del portal son solo recuerdos. */
  liberar({ id, nombre, cae }, estado) {
    if (estado.episodio === 2) return this.noticia('El recuerdo se deshizo', `${nombre}: ya no pelea para la oscuridad. Esto era lo que ella se había quedado.`);
    this.hablar(nombre, cae, this.partida.iconos.criatura(id));
    if (id === 'primero') this.hablar('El héroe', `Escondió siete. La octava no pudo: Ella se la dio a ${MASCOTA.nombre}, que nació de su fuego, y ${MASCOTA.nombre} me la trajo a mí. Yo no salí a buscar a quien apagó el sol. Salí a reemplazarla, para que durmiera una noche. Por eso me ataron. Y llegué tarde.`);
    if (recordar(id)) this.noticia('El cuento tiene un capítulo más', 'Está en Historia ({historia}) y, con dibujos, en el menú: "Cómo se juega", en "El mundo".');
  }

  premiarHoguera(estado, hoguera, poder) {
    this.senialar(null);
    let volver;
    this.premios.mostrar(estado, hoguera, poder, () => {
      volver();
      for (const t of hoguera.torres) this.nuevas[t] = performance.now() + BRILLA_NUEVA;
      if ($('dialogo').hidden) this.callar(); // lo que quiso decir mientras tanto
    });
    volver = this.partida.enfocar(hoguera, this.premios.hueco());
  }

  /** El cartel de las reglas del acto (reglas.js): cada una de las que ya se destrabaron, con su llave. `nuevas`: las que aparecen por primera vez; `premio`: las brasas que dieron. */
  reglas(nuevas = [], premio = 0, alSeguir = () => {}) {
    const estado = this.partida.mundo;
    const pintar = () => {
      const quedan = Math.max(0, ARREPENTIRSE - estado.tiempo);
      const llaves = Object.keys(REGLAS).filter(reglaAbierta).map((regla) => `${nuevas.includes(regla) ? `<p><b>${REGLAS[regla].nueva[0]}</b>${REGLAS[regla].nueva[1]}</p>` : ''}${llaveDe(regla, estado[regla], { dato: 'regla', recomendada: regla === 'laberintos' ? estado.episodio === 2 : seVengan(estado) })}`).join('');
      const cuando = estado.tiempo ? `Te quedan ${Math.floor(quedan / 60)}:${String(Math.floor(quedan % 60)).padStart(2, '0')} para cambiar de idea.` : 'Podés cambiarlas durante los primeros 10 minutos del acto, con el botón «Reglas del acto» que queda arriba, debajo de la misión.';
      $('cartel-texto').innerHTML = `<div class="a-mano llaves">${llaves}${premio ? `<p class="premio">Por llegar hasta acá: +${premio} brasas.</p>` : ''}<p class="pie">${cuando} Después quedan fijas hasta el acto que sigue.</p></div>`;
    };
    this.cartel(nuevas.length > 1 ? 'Reglas nuevas' : nuevas.length ? 'Regla nueva' : 'Las reglas del acto', '', estado.tiempo ? 'Listo' : 'Empezar', alSeguir, ['', () => {}]);
    pintar();
    $('cartel-texto').onclick = (e) => {
      const llave = e.target.closest('[data-regla]');
      if (!llave) return;
      this.partida.ponerRegla(llave.dataset.regla, llave.dataset.valor);
      pintar();
    };
  }

  /** `otro`: [texto, acción] del segundo botón; si falta, vuelve al menú. Con el texto vacío, no hay segundo botón. */
  cartel(titulo, texto, boton, accion = () => this.partida.empezar({ modo: this.partida.estado.modo, episodio: this.partida.estado.episodio }), otro = ['Volver al menú', () => this.partida.irAlMenu()]) {
    $('cartel-titulo').textContent = titulo;
    $('cartel-texto').innerHTML = texto;
    $('cartel-texto').onclick = null;
    $('cartel-menu').hidden = !otro[0];
    $('cartel-boton').textContent = boton;
    $('cartel').hidden = false;
    $('cartel-boton').onclick = () => {
      $('cartel').hidden = true;
      accion();
    };
    $('cartel-menu').textContent = otro[0];
    $('cartel-menu').onclick = () => {
      $('cartel').hidden = true;
      otro[1]();
    };
  }

  /** Lo que se va entendiendo del lugar con cada portón. El segundo da vuelta la historia: la cárcel no era contra el héroe. */
  contarPorton({ tramo }, estado) {
    if (estado.episodio === 3) {
      this.noticia('Se tendió un puente de luz', `Lleva a la isla ${tramo} de ${ISLAS.tramos}. Lo que sale de su pozo es más fuerte: llevá faroles y torres antes de pararte encima.`);
      this.hablar('Lo que guardaba el pozo', NOCHE_DICE.guardaba[tramo - 2]);
      return this.hablar('El héroe', NOCHE_DICE.sellados[tramo - 2]);
    }
    const avisa = `Empieza el tramo ${tramo} de ${EPISODIO2.tramos}. Lo que vive ahí es más fuerte: llevá faroles y torres antes de avanzar.`;
    this.noticia('Se abrió el portón', avisa);
    if (tramo === 2) this.hablar('El héroe', 'Qué raro. La tranca está de este lado… y los golpes, del otro. ¿A quién no querían dejar pasar?');
    if (tramo === 4) {
      this.hablar('Una voz, del otro lado', '¿Viniste a relevarme? Al fin… Abrime. Hace tanto frío acá.', this.partida.iconos.criatura('eterna'));
      this.hablar('El héroe', `Es la voz de Ella. Pero Ella está descansando, allá arriba, y mirá a ${MASCOTA.nombre}: se le achicó el fuego. Lo de acá abajo copia la voz que más querés escuchar. Esto es lo que le contestaba a la Campanera.`);
    }
    if (tramo === 5) this.hablar('El héroe', 'Hay algo rayado en este portón, muchas veces: «No importa lo que escuches. No abras». Tarde. Ya no queda ninguno entre ella y la salida: solo nosotros.');
    if (tramo !== 3) return;
    const quien = salvadosDe(estado) ? 'Alguien que salvaste' : 'El héroe';
    this.hablar(quien, `${salvadosDe(estado) ? 'Pará. ¿Vos abriste esos portones?' : 'Hay algo escrito en el portón. Lo hicieron los mismos que cuidaban las hogueras.'} Esto es una cárcel, y tiene una sola presa: la Oscuridad Eterna. No pudieron matarla, así que la encerraron en el medio, con portones que se abren solo con fuego. Es lo único que ella no tiene.`);
    this.hablar('El héroe', 'Entonces no eran para frenarnos a nosotros: eran para que ella no saliera. Y yo vine con fuego… ya abrí dos. No los puedo volver a cerrar. Hay que llegar hasta el medio antes de que se dé cuenta, y encerrarla de nuevo.');
  }
  
  /** Qué hay que hacer antes de que esa hoguera encienda. */
  porQueNo(estado, { x, y }) {
    const falta = estado.episodio === 2 && leFalta(estado, estado.hogueras.find((h) => h.x === x && h.y === y));
    if (falta === 'llave') return 'Está bajo llave. La tiene alguien que espera en este mismo pasillo: buscá el símbolo de la llave y acompañala hasta acá.';
    if (!falta) return 'Sus chispas se las tragó el dragón de las tinieblas. Primero hay que vencerlo en su cueva.';
    return falta === 'raices' ? 'Solo la prende la luz de otra hoguera: hay que girar los espejos de este tramo.' : 'Primero hay que entrar a la cueva de este tramo y vencer a lo que vive ahí.';
  }

  /** Acaba de apagar los poderes automáticos: qué hacían, qué cambia y con qué botones se tiran. Solo las primeras veces. */
  explicarAMano(h) {
    if (perfil.apagoPoderes >= EXPLICA_A_MANO) return;
    perfil.apagoPoderes++;
    guardarPerfil();
    const antes = this.partida.velocidad;
    this.partida.velocidad = 0; // que lea tranquilo
    const seguir = () => { this.partida.velocidad = antes; };
    const boton = (accion) => (TACTIL ? '' : `<kbd>{${accion}}</kbd> `);
    const mios = poderesDe(h).map((id, i) => `<li>${boton(`poder${i + 1}`)}<b>${PODERES[id].nombre}</b>${siempreAMano(id) ? ' <small>este siempre lo tirás vos, porque lo corre de lugar</small>' : ''}</li>`).join('');
    const tirar = TACTIL ? 'Tocá el botón de cada poder' : 'Apretá la tecla de cada poder, o hacé clic en su botón';
    const prender = TACTIL ? 'Tocá otra vez el mismo botón' : `Apretá ${boton('automatico')}o tocá otra vez el mismo botón, al lado de los poderes`;
    this.cartel('Ahora tirás vos', conTeclas(`<div class="a-mano">
      <p><b>Prendidos</b> El héroe tiraba los poderes solo: contra un jefe o varios enemigos juntos, y los de curar cuando le quedaba poca vida. En la oscuridad guardaba parte del ki.</p>
      <p><b>Apagados</b> No tira ninguno hasta que vos se lo pidas. Con el arma sigue pegando solo.</p>
      ${mios ? `<p><b>Cómo se tiran</b> ${tirar}. Si el botón está oscuro, le falta ki o se está recargando.</p><ul>${mios}</ul>` : ''}
      <p><b>Para volver a prenderlos</b> ${prender}.</p></div>`),
    'Los tiro yo', seguir, ['Volver a prenderlos', () => { seguir(); this.partida.ordenar({ tipo: 'automatico' }); }]);
  }

  /** En el portal que se abre después de ganar. El juego espera a que decida. */
  preguntarSalida() {
    this.partida.mando.soltar();
    const antes = this.partida.velocidad;
    this.partida.velocidad = 0;
    const seguir = () => { this.partida.velocidad = antes || 1; };
    if (this.partida.mundo.episodio === 2) return this.cartel(...PREGUNTA_FARO, () => { seguir(); this.partida.encenderFaro(); }, ['Todavía no', seguir]);
    this.cartel('El final de la oscuridad', `<p>Episodio 2. El sol volvió, pero parpadea: algo lo está chupando desde ahí abajo. Del otro lado hay un lugar enorme, de piedra, con un solo camino y portones de hierro que lo cierran. Se conquista tramo por tramo. Nadie se acuerda de quién lo hizo, ni para qué.</p>
      <p>Cruzan el héroe con su nivel, su equipo y sus poderes, Ascua, y lo que aprendieron tus construcciones. La base se empieza de cero.</p>
      <p>Este mundo queda guardado: podés volver cuando quieras desde "Mis partidas".</p>`, 'Cruzar', () => { seguir(); this.partida.cruzarAlFinal(); }, ['Todavía no', seguir]);
  }

  fin(estado) {
    const gano = estado.fase === 'victoria';
    const sigue = gano && estado.modo === 'expansion';
    const mejor = Math.max(...estado.construcciones.map((c) => c.progreso.nivel), 1);
    if (estado.episodio === 3) {
      const { titulo, texto, boton } = finDeLaAventura(gano);
      return this.cartel(titulo, `${texto}<p>${this.resumen(estado, gano)} Enemigos vencidos: ${estado.bajas}. Brasas ganadas en esta sesión: ${this.partida.ganadas}.</p>`, boton, ...(gano ? [() => this.partida.irAlMenu(), ['Quedarse en este mundo', () => this.partida.seguirConSol()]] : [() => this.partida.otraVez()]));
    }
    this.cartel(gano ? (estado.modo === 'expansion' ? (estado.episodio === 2 ? 'La celda está cerrada' : 'Volvió el sol') : 'La brasa sigue viva') : 'La brasa se apagó', `
      <p>${this.resumen(estado, gano)}</p>
      <p>Enemigos vencidos: ${estado.bajas}. Nivel más alto: ${mejor}.</p>
      <p>Semilla de este mundo: ${estado.semilla}.</p>
      <p>Brasas ganadas en esta sesión: ${this.partida.ganadas}. Tenés ${perfil.brasas} para la tienda.</p>
      ${sigue ? `<p>Tu mundo quedó guardado: podés seguir ahora o más tarde, desde el menú.${estado.episodio === 2 ? ' Y lo que el héroe se guardó por las dudas empezó a temblar…' : ' Pero cada tanto el sol parpadea, como si algo tirara de él desde abajo. Y se abrió algo nuevo cerca del héroe…'}</p>` : ''}`, ...(sigue && estado.episodio !== 2 ? ['Pasar al acto dos con mi héroe', () => { this.partida.seguirConSol(); this.partida.cruzarAlFinal(); }, ['Quedarme en este mundo', () => this.partida.seguirConSol()]]
      : sigue ? ['Seguir en este mundo', () => this.partida.seguirConSol()]
      : estado.episodio === 2 ? ['Intentarlo de nuevo, con mi héroe', () => this.partida.otraVez()] : ['Jugar de nuevo']));
  }

  resumen(estado, gano) {
    const minutos = Math.round(estado.tiempo / 60);
    if (estado.modo === 'asedio') return `Aguantaste ${estado.noche - 1} noches. Tu récord: ${perfil.record}.`;
    if (estado.modo === 'oleadas') return gano ? `Aguantaste las ${RITMO.noches} noches.` : `El Núcleo cayó en la noche ${estado.noche}.`;
    if (estado.episodio === 3) return gano ? `Fueron ${minutos} minutos en la Noche Primera.` : `Sellaste ${estado.hogueras.filter((h) => h.encendidaEn !== undefined).length} de ${estado.hogueras.length} pozos en ${minutos} minutos.`;
    if (gano && estado.episodio === 2) return `La Oscuridad Eterna volvió a su celda, a los ${minutos} minutos. No se la puede matar: hay que cuidar que siga cerrada, y esta vez también va a ser por turnos. El sol ya no parpadea. ${estado.llavera ? 'La última vuelta de llave la dio la Llavera. ' : ''}${quedan(salvadosDe(estado))}`;
    if (gano) return `Después de ${minutos} minutos, Ella por fin puede descansar. El sol se vuelve a prender, despacio, como una brasa que alguien sopla. Esta vez lo van a cuidar por turnos, y el primero es tuyo.`;
    return `Encendiste ${estado.hogueras.filter((h) => h.encendida).length} de ${estado.hogueras.length} hogueras en ${minutos} minutos.`;
  }

  actualizar() {
    const { estado, velocidad } = this.partida;
    const expansion = estado.modo === 'expansion';
    const carta = !$('ver-historia').hidden && cartaSinLeer(estado);
    const novedad = carta || (!$('ver-historia').hidden && hayNovedad(estado));
    $('ver-historia').classList.toggle('nuevo', Boolean(novedad));
    this.html('ver-historia', `${LIBRO}<span><b>Historia</b><small>${carta ? 'Hay una carta en el mapa' : novedad ? 'Hay algo nuevo' : 'Lo que ya se sabe'}</small></span><kbd>${nombreTecla(teclaDe('historia'))}</kbd>`);
    this.html('ver-tienda', `${PUESTO}<span><b>Mi equipo</b><small>Tenés ${perfil.brasas} ${perfil.brasas === 1 ? 'brasa' : 'brasas'}</small></span><kbd>${nombreTecla(teclaDe('tienda'))}</kbd>`);
    document.body.classList.toggle('noche', estado.fase === 'noche' || (expansion && estado.enemigos.some((e) => (estado.huella ? e.sigue : !e.dormida))));
    if (!this.explicoPuertas && estado.tiempo - (estado.heroe?.topoMuro ?? -9) < 1) { // chocó con una muralla: se le cuenta de las puertas, una vez
      this.explicoPuertas = true;
      this.noticia('El héroe no atraviesa las murallas', 'Poné una Puerta: está junto a los muros, y también va encima de uno que ya hiciste. Pasan el héroe y tus guerreros; los monstruos, no.');
    }
    this.barra(estado);
    this.menu(estado);
    this.panel(estado);
    this.arbol.actualizar(estado);
    this.heroe(estado);
    this.partida.viaje.actualizar(estado);
    this.personaje.actualizar(estado);
    this.avivar.actualizar(estado);
    this.poderes.actualizar(estado);
    this.esencias.actualizar(estado);
    this.imbuir.actualizar(estado);
    this.mision(estado);
    this.html('consejo', this.cartelAbierto ? '' : this.consejo(estado));
    this.ajustarConsola();
    for (const k of document.querySelectorAll('[data-tecla]')) { // las letras de los botones
      const letra = nombreTecla(teclaDe(k.dataset.tecla));
      if (k.dataset.letra !== letra) { k.dataset.letra = letra; if (k.tagName === 'KBD') k.textContent = letra; }
    }
    for (const k of document.querySelectorAll('[data-teclas]')) { // las del cartel de pausa
      const letras = k.dataset.teclas.split(' ').map((a) => nombreTecla(teclaDe(a))).join(' ');
      if (k.textContent !== letras) k.textContent = letras;
    }
    for (const b of $('tiempo').children) b.classList.toggle('activo', Number(b.dataset.velocidad) === velocidad);
    this.cuidarPista();
  }

  /** Cuánto rinde cada recurso por minuto y con cuántas minas. Se recuenta dos veces por segundo. */
  contarMinas(estado) {
    if (performance.now() - this.contadoEn < CADA_CUANTO_CONTAR && this.contadoDe === estado) return;
    this.contadoEn = performance.now();
    this.contadoDe = estado;
    this.minas = Object.fromEntries(Object.keys(RECURSOS).map((r) => [r, { ritmo: 0, cantidad: 0 }]));
    for (const c of estado.construcciones) {
      if (!c.recurso || !iluminada(estado, c.x, c.y)) continue;
      const rica = vetaDe(estado, c)?.queda > 0;
      this.minas[c.recurso].ritmo += atributos(c).produccion * (rica ? EXPANSION.vetaRica.factor : 1);
      this.minas[c.recurso].cantidad++;
    }
  }

  barra(estado) {
    this.contarMinas(estado);
    const lugar = tope(estado);
    const recursos = Object.entries(RECURSOS).map(([r, nombre]) => {
      const lleno = estado.recursos[r] >= lugar;
      const { ritmo, cantidad } = this.minas[r];
      const detalle = lleno ? `lleno: entran ${lugar}` : cantidad ? `+${Math.round(ritmo * 60)}/min, ${cantidad} ${cantidad === 1 ? 'mina' : 'minas'}` : 'sin minas';
      return `<span class="recurso${lleno ? ' lleno' : cantidad ? '' : ' parado'}" data-tip="${nombre}|${lugar < Infinity ? `Los yacimientos comunes no se agotan nunca; los ricos rinden 4 veces más, pero se acaban. Podés tener guardado hasta ${lugar}; cada hoguera que encendés suma ${EXPANSION.almacen.porHoguera}${rangoDe(estado, 'almacen') < ARBOL.almacen.rangos ? `, y ${ARBOL.almacen.nombre}, en Mejoras, un ${ARBOL.almacen.general.almacen * 100} % más por nivel (vas ${rangoDe(estado, 'almacen')} de ${ARBOL.almacen.rangos})` : ''}. Al llenarse, las minas esperan: no se pierde nada.` : 'Sale de las minas.'}"><i class="punto ${r}"></i><b>${Math.floor(estado.recursos[r])}</b><span>${nombre}</span><small>${detalle}</small></span>`;
    }).join('');
    // Las piedras de meteoro no son de la partida: quedan entre una y otra, y caen solo en Expansión.
    const meteoro = estado.modo !== 'expansion' ? '' : `<span class="recurso meteoro" data-tip="Piedras de meteoro|Las dejan los meteoritos que caen. Sirven para mutar torres en la Tienda y para avivar el Núcleo. Son tuyas: te quedan para las próximas partidas."><i class="punto"></i><b>${perfil.meteoros}</b><span>Meteoro</span><small>para mutar y avivar</small></span>`;
    this.html('recursos', recursos + meteoro);
    const dia = estado.fase === 'dia';
    this.contarAtras(estado);
    this.asedio.mostrar(estado);
    if (estado.huella) {
      const siguen = estado.enemigos.filter((e) => e.sigue && !ENEMIGOS[e.tipo].amo).length;
      const amo = amoDe(estado);
      document.body.classList.remove('venganza');
      this.html('fase', CUEVAS[estado.cual ?? 'dragon'].nombre);
      this.html('llamas', '');
      this.html('detalle', amo?.sigue ? `Despertó: ${ENEMIGOS[amo.tipo].nombre}` : siguen ? `${siguen} ${siguen === 1 ? 'te sigue' : 'te siguen'}` : amo ? 'Duerme al fondo' : 'La cueva quedó en silencio');
    } else if (estado.modo === 'expansion') {
      const { hogueras } = estado;
      const enemigos = estado.enemigos.filter((e) => !e.dormida);
      const arden = hogueras.filter((h) => h.encendida).length;
      const v = venganza(estado);
      document.body.classList.toggle('venganza', Boolean(v && (v.tanda || v.faltan <= 30))); // mientras hay tiempo no hace falta alarmar
      this.html('fase', estado.puertas ? `${estado.islas ? 'Isla' : 'Tramo'} ${Math.min(tramoAbierto(estado), (estado.islas ? ISLAS : EPISODIO2).tramos)} de ${(estado.islas ? ISLAS : EPISODIO2).tramos}` : !v ? `Hogueras ${arden} de ${hogueras.length}` : v.tanda ? `Tanda ${v.tanda} de ${v.de}` : 'Preparate');
      this.html('llamas', hogueras.map((_, i) => `<i class="${i < arden ? 'arde' : i < arden + hogueras.filter(apagada).length ? 'apagada' : ''}"></i>`).join(''));
      const calma = faltaDeCalma(estado);
      this.html('detalle', v && !v.tanda ? 'Prepará la base: atacan por todos lados' : enemigos.length ? `${enemigos.length} ${enemigos.length === 1 ? 'enemigo' : 'enemigos'} afuera` : estado.calma ? (calma === undefined ? 'Nadie te vio todavía' : `Te encuentran en ${Math.floor(calma / 60)}:${String(calma % 60).padStart(2, '0')}`) + medirRuido(estado) : estado.acechan ? `Acechan ${estado.acechan} cerca de tu luz` : estado.amanecio ? 'Volvió el sol' : 'La oscuridad espera');
    } else {
      this.html('llamas', '');
      const quedan = estado.enemigos.length + estado.porAparecer.length;
      const total = nochesDe(estado) < Infinity ? ` de ${nochesDe(estado)}` : '';
      this.html('fase', dia ? `Día ${estado.noche}: ${redondo(estado.restante)} s` : `Noche ${estado.noche}${total}`);
      this.html('detalle', dia ? `Atacan desde: ${estado.bordes.map((b) => BORDES[b]).join(', ')}` : `${quedan === 1 ? 'Queda 1 enemigo' : `Quedan ${quedan} enemigos`}${furia(estado) > 1 ? ' y están furiosos' : ''}`);
    }
    const { nucleo } = estado;
    const sano = nucleo.vida / atributos(nucleo).vidaMax;
    $('nucleo-vida').style.strokeDasharray = `${sano * 100} 100`;
    $('nucleo').classList.toggle('peligro', sano < 0.35);
    this.html('nucleo-num', `${redondo(nucleo.vida)}`);
    this.html('extras', `<span data-tip="Brasas|Se ganan jugando. Se gastan en Mi equipo ({tienda}) y al avivar el Núcleo."><i class="punto brasas"></i><b>${perfil.brasas}</b> brasas</span>`);
  }

  menu(estado) {
    const { obras } = this.partida;
    this.html('construir', Object.entries(CATEGORIAS).map(([id, { nombre, familias, lugares = 0 }]) => {
      const suyas = obras.filter((t) => familias.includes(CONSTRUCCIONES[t].familia));
      if (!suyas.length) return '';
      const libres = '<i class="libre" data-tip="Lugar libre|Entran seis torres de pelea. Se eligen en Mi equipo ({tienda})."></i>'.repeat(Math.max(0, lugares - suyas.length));
      return `<section class="categoria ${id}"><h4 aria-label="${nombre}" data-tip="${nombre}"></h4>${
        suyas.map((t) => this.botonObra(estado, t, obras.indexOf(t))).join('')}${libres}</section>`;
    }).join(''));
    const dia = estado.fase === 'dia';
    $('vender').classList.toggle('activo', this.partida.vendiendo);
    $('adelantar').hidden = estado.modo === 'expansion';
    $('adelantar').disabled = !dia;
    this.html('adelantar', dia ? `<b>+${redondo(estado.restante)}</b>` : '');
    // En la aventura se eligen en la ventana de mejoras, salvo las de las torres que aprenden solas.
    const pendientes = aprendenJuntas(estado) ? esperan(estado).length : [...new Set(estado.construcciones.map((c) => c.progreso))].reduce((n, p) => n + p.pendientes.length, 0);
    $('habilidades').hidden = !pendientes;
    $('habilidades').classList.toggle('sube', estado.experiencia === 'propia');
    this.html('habilidades', `<b>${pendientes}</b>`);
    const hay = disponibles(estado);
    $('ver-arbol').classList.toggle('gratis', hay.pendientes.length > 0);
    $('ver-arbol').classList.toggle('hay', hay.total > 0); $('ver-arbol').dataset.n = hay.total || ''; // el celular muestra solo el número
    this.html('ver-arbol', `<i></i><span><b>Mejoras</b><small><span>${hay.pendientes.length ? 'Elegí un camino' : hay.total ? `${hay.total} para subir` : 'Nada por ahora'}</span><em class="paga"><u class="punto cristal"></u>con cristal</em></small></span><kbd>{mejoras}</kbd>`);
    this.avisarCaminos(estado, hay.pendientes);
    this.avisarCristal(estado, hay);
  }

  botonObra(estado, t, i) {
    const { nombre, texto } = CONSTRUCCIONES[t];
    if (trabada(estado, t)) {
      return `<button class="obra trabada" data-obra="${t}" aria-label="${nombre}, bloqueada" data-tip="${nombre}|${cuandoSeAbre(estado, t)}. ${texto}"><i class="dibujo ${this.partida.iconos.construccion(t, { mut: estado.mutaciones?.[t] })}"></i>${CANDADO}</button>`;
    }
    const costo = costoConstruir(estado, t);
    const nivel = estado.progresos[t]?.nivel ?? 1;
    const clases = ['obra', !alcanza(estado, costo) && 'caro', this.partida.obra === t && 'activo', this.nuevas[t] > performance.now() && 'nueva'].filter(Boolean).join(' ');
    const precio = Object.entries(costo).filter(([, n]) => n > 0).map(([r, n]) => `${r}:${n}`).join();
    return `<button class="${clases}" data-obra="${t}" aria-label="${nombre}" data-tip="${nombre}|${texto} Se construye en ${tiempoObra(t)} s." data-precio="${precio}"><i class="dibujo ${
      this.partida.iconos.construccion(t, { nivel, mut: estado.mutaciones?.[t] })}"></i>${i < 10 ? `<kbd>${(i + 1) % 10}</kbd>` : ''}${this.nivelDe(estado, t)}</button>`;
  }

  /** Sobre su botón: en qué nivel está ese tipo, cuánto le falta para el próximo y si hay una habilidad esperando. */
  nivelDe(estado, t) {
    const p = aprendenJuntas(estado) && habilidadesTipo(t) && estado.progresos[t];
    if (!p) return '';
    if (CONSTRUCCIONES[t].torre && estado.experiencia === 'propia') { const n = esperan(estado, t).length; return n ? `<em class="nivel sube">▲${n}</em>` : ''; }
    const lleno = p.nivel >= EXPERIENCIA.nivelMax ? 10 : Math.floor((p.puntos / paraSubir(p)) * 10); // de a décimos, para no redibujar a cada rato
    return `<em class="nivel${p.pendientes.length ? ' elegir' : ''}">${p.pendientes.length ? '!' : p.nivel}</em><i class="avance" style="--a: ${lleno * 10}%"></i>`;
  }

  /** Rota la piedra oscura o avivado el Núcleo, la cuenta regresiva hasta que ataquen: grande, arriba en el medio, también con los ojos del héroe. */
  contarAtras(estado) {
    const sella = estado.huella ? null : selladoDe(estado);
    if (sella) { // un pozo defendiéndose: por cuál oleada va, cuántos quedan y cuánto falta para la que sigue
      $('cuenta').hidden = false;
      $('cuenta').className = sella.faltan && sella.faltan <= 10 ? 'ya' : '';
      this.html('cuenta-que', sella.tanda ? `Oleada ${sella.tanda} de ${sella.de}` : 'El pozo despertó');
      this.html('cuenta-num', sella.tanda >= sella.de ? `${sella.quedan}` : `${Math.ceil(sella.faltan)}`);
      this.html('cuenta-dice', sella.tanda >= sella.de ? 'Es la última: quedan esos.' : sella.tanda ? `Quedan ${sella.quedan}. Segundos para la que sigue.` : 'Segundos para la primera oleada.');
      $('cuenta-va').style.width = `${sella.tanda >= sella.de ? 0 : (sella.faltan / ISLAS.pozo.cada) * 100}%`;
      return;
    }
    const falta = estado.huella ? null : faltaElDueno(estado);
    if (falta !== null) { // el Dueño de la Noche, levantándose
      const { desde, sale } = estado.viene;
      $('cuenta').hidden = false;
      $('cuenta').className = falta <= 15 ? 'ya' : '';
      this.html('cuenta-que', 'Alguien se levanta');
      this.html('cuenta-num', falta >= 60 ? `${Math.floor(falta / 60)}:${String(Math.floor(falta % 60)).padStart(2, '0')}` : `${Math.ceil(falta)}`);
      this.html('cuenta-dice', 'Repará y prepará los cuatro lados.');
      $('cuenta-va').style.width = `${(falta / (sale - desde)) * 100}%`;
      return;
    }
    const viene = estado.huella ? null : hordaQueViene(estado);
    if (viene) { // la horda que se junta: son diez segundos, y lo que importa es por dónde
      $('cuenta').hidden = false;
      $('cuenta').className = 'horda ya';
      this.html('cuenta-que', `${viene.cantidad} se juntan en lo oscuro`);
      this.html('cuenta-num', `${Math.ceil(viene.faltan)}`);
      this.html('cuenta-dice', `Vienen desde ${this.rumboDesde(estado.nucleo, viene)}.`);
      $('cuenta-va').style.width = `${(viene.faltan / HORDAS.aviso) * 100}%`;
      const mira = estado.heroe?.primera && this.partida.mando ? this.partida.mando.mira.giro + Math.PI / 2 : 0; // con sus ojos, arriba es para donde mira
      $('cuenta-rumbo').style.transform = `rotate(${Math.atan2(viene.y - estado.nucleo.y, viene.x - estado.nucleo.x) - mira}rad)`;
      return;
    }
    const [mega, horda] = estado.huella ? [] : [venganza(estado)?.faltan, faltaParaLaHorda(estado)];
    const esHorda = horda !== undefined && !(mega <= horda); // si vienen las dos, la que llega antes
    const faltan = esHorda ? horda : mega;
    $('cuenta').hidden = faltan === undefined;
    if (faltan === undefined) { this.faltaban = null; return; }
    this.html('cuenta-que', esHorda ? 'La horda llega en' : 'La mega oleada llega en');
    this.html('cuenta-dice', esHorda ? 'La oscuridad sintió al Núcleo: atacan por todos lados' : 'Repará, reforzá y poné torres por todos lados');
    this.html('cuenta-num', `${Math.floor(faltan / 60)}:${String(faltan % 60).padStart(2, '0')}`);
    $('cuenta-va').style.width = `${(faltan / (esHorda ? AVIVAR.horda : PIEDRA.venganza).demora) * 100}%`;
    $('cuenta').className = faltan <= 10 ? 'ya' : faltan <= 30 ? 'poco' : '';
    for (const [aviso, titulo] of [[60, 'Falta un minuto'], [30, 'Faltan 30 segundos']]) {
      if (!esHorda && this.faltaban > aviso && faltan <= aviso) this.noticia(titulo, 'La mega oleada viene de todos lados. Que el héroe vuelva a la base.', { mal: true });
    }
    this.faltaban = esHorda ? null : faltan;
  }

  /** De qué lado queda algo, dicho con palabras. */
  rumboDesde(desde, hacia) {
    const [dx, dy] = [hacia.x - desde.x, hacia.y - desde.y];
    const lados = [Math.abs(dy) * 2 > Math.abs(dx) && (dy < 0 ? 'arriba' : 'abajo'), Math.abs(dx) * 2 > Math.abs(dy) && (dx < 0 ? 'la izquierda' : 'la derecha')];
    return lados.filter(Boolean).join(' y ');
  }

  /** Un tipo de construcción llegó a un nivel donde se elige camino: se cuenta una vez, y el botón de Mejoras queda llamando hasta que se elija. */
  avisarCaminos(estado, pendientes) {
    if (this.caminosDe !== estado) { this.caminosDe = estado; this.caminosVistos = new Set(); }
    if (!this.caminosVistos.has('propia') && esperan(estado).length) {
      this.caminosVistos.add('propia');
      this.noticia('Una torre puede subir', 'Tocá la que tiene la flecha verde y elegile un camino. Es para siempre.');
    }
    for (const { c, nivel } of pendientes) {
      const cual = `${c.tipo}-${nivel}`;
      if (this.caminosVistos.has(cual)) continue;
      this.caminosVistos.add(cual);
      this.noticia(`${nombreDe(estado, c.tipo)} llegó al nivel ${nivel}`, 'Tiene dos caminos y elegís uno solo, para siempre. Está en Mejoras ({mejoras}).');
    }
  }

  /** Con mucho cristal sin gastar, el botón de Mejoras late; el cartel sale una sola vez. Va después de `avisarCaminos`, que empieza de cero en cada partida. */
  avisarCristal(estado, hay) {
    const llama = amontona(estado, hay);
    $('ver-arbol').classList.toggle('llama', llama);
    if (!llama || this.caminosVistos.has('cristal')) return;
    this.caminosVistos.add('cristal');
    this.noticia('Mucho cristal sin usar', `Te alcanza para ${hay.total} mejoras. Hacen más fuerte a toda la base.`, { toca: 'Abrir Mejoras', hacer: () => this.alternarArbol(true) });
  }

  /** Si la consola no entra entre el mapa y el mando, se achica entera: así nada se pisa, tenga los botones que tenga. */
  ajustarConsola() {
    if (document.documentElement.classList.contains('tactil')) return;
    const consola = $('consola');
    // Medir obliga al navegador a rehacer la página entera: se mide solo si cambió la ventana, la cantidad de botones o lo que dicen; y cada tanto, por las dudas.
    const rapida = `${innerWidth}:${$('heroe').hidden}:${consola.querySelectorAll('button').length}:${$('acciones').textContent.length}:${Math.floor(performance.now() / 20000)}`;
    if (rapida === this.medidaConsola) return;
    this.medidaConsola = rapida;
    const clave = `${$('menu').clientWidth}:${consola.querySelectorAll('button').length}:${$('acciones').offsetWidth}`;
    if (clave === this.claveConsola) return;
    this.claveConsola = clave;
    consola.style.zoom = 1;
    consola.style.flex = 'none'; // con su ancho de verdad: si se la deja encoger, lo de adentro se pisa y la medida miente
    const libre = $('menu').clientWidth - $('acciones').offsetWidth - 16;
    consola.style.zoom = Math.min(1, Math.max(0.55, libre / consola.offsetWidth));
  }

  consejo(estado) {
    const { obra, vendiendo } = this.partida;
    if (vendiendo) return 'Vendiendo: tocá una construcción o arrastrá por encima de varias. Te devuelve la mitad del costo (todo, si casi no se usó). {vender}, Esc o clic derecho para terminar.';
    if (obra) {
      const { cursor } = this.partida;
      const p = cursor && dondeVa(estado, obra, cursor.x, cursor.y);
      const viejo = p && reemplaza(estado, obra, p.x, p.y);
      if (viejo) {
        const partes = Object.entries(costoEn(estado, obra, p.x, p.y)).filter(([, n]) => n);
        const lista = (signo) => partes.filter(([, n]) => n * signo > 0).map(([r, n]) => `${Math.abs(n)} de ${r}`).join(', ');
        const [paga, vuelve] = [lista(1), lista(-1)];
        return `Reemplaza: ${CONSTRUCCIONES[viejo.tipo].nombre} por ${CONSTRUCCIONES[obra].nombre}.${paga ? ` Pagás ${paga}.` : ''}${vuelve ? ` Te vuelve ${vuelve}.` : ''}`;
      }
      return `${CONSTRUCCIONES[obra].texto} Clic derecho o Esc para soltar.`;
    }
    const info = this.bajoElCursor(estado);
    if (info) return info;
    return ''; // lo de cómo empezar lo enseña Primeros pasos: acá arriba no se repite
  }

  /** Qué es lo que hay bajo el mouse y para qué sirve. */
  bajoElCursor(estado) {
    const p = estado.heroe?.primera ? null : this.partida.cursor;
    if (!p || !dentro(estado, p.x, p.y)) return '';
    const { x, y } = p;
    const aca = (s) => s.x === x && s.y === y;
    const conLuz = iluminada(estado, x, y);
    if (estado.huella) {
      if (estado.cofres.some((c) => !c.abierto && aca(c))) return 'Un cofre: acercá al héroe para abrirlo. Guarda una pieza mágica.';
      if (estado.partes?.some((p) => !p.tomada && aca(p))) return 'Algo raro, tirado en el piso. Acercá al héroe para levantarlo.';
      if (aca(estado.entrada)) return 'La salida. Podés irte y volver: lo que venciste no vuelve.';
      if (estado.chispas && !estado.chispas.tomadas && aca(estado.chispas)) return CUEVAS[estado.cual ?? 'dragon'].deja.tip;
    }
    if (estado.cueva && aca(estado.cueva)) return `${CUEVAS[estado.cueva.cual ?? 'dragon'].nombre}: ${estado.cueva.vencida ? 'ya no queda nada adentro.' : 'acercá al héroe para que entre. Va solo, y la base lo espera en pausa.'}`;
    const caido = this.partida.caidoBajoMouse();
    if (caido) return `${nombrePieza(caido.pieza)}: ${rasgosDe(caido.pieza).map((r) => r.texto).join(' ')} ${alcanzaCaido(estado, caido) ? 'Tocalo para agarrarlo.' : 'Acercá al héroe para poder agarrarlo.'}`;
    if (estado.altar && aca(estado.altar)) return 'El altar de la llama: tocalo para imbuir un arma.';
    if (estado.bolsas.some(aca)) return 'El equipo de tu héroe: llevalo hasta acá para recuperarlo.';
    if (estado.heroe?.cautivo && aca(estado.heroe)) return 'Alguien está atado ahí. Llevá la luz de tu base hasta él y vencé a sus guardias para liberarlo.';
    if (estado.heroe && !estado.heroe.cautivo && distancia(estado.heroe, { x, y }) < 8 && pantanoEn(estado, { x, y })) return 'Un pantano de sombra: adentro el héroe casi no avanza. La luz de lo que construyas lo seca.';
    if (estado.madrigueras?.some((m) => m.vista && aca(m))) return 'Una cueva en la pared del mundo. Mientras tu luz la toque salen monstruos de ahí; a oscuras se calla.';
    if (alasSueltas(estado) && aca(estado.alas)) return 'Alas de ceniza: llevá al héroe hasta acá para que pueda volar. Se apagan si encendés la tercera hoguera.';
    if (meteoritoEn(estado, x, y)) return conLuz ? 'Meteorito: tocalo para recoger lo que trajo.' : 'Meteorito: acercá la luz con un farol para poder recogerlo.';
    const piedra = estado.piedra;
    if (piedra && !piedra.rota && aca(piedra)) return piedra.golpeada ? 'La piedra oscura: acercá al héroe para seguir pegándole.' : 'La piedra oscura: si el héroe se acerca, le pega. Cuando se rompa viene la oleada más grande de todas: prepará la base antes.';
    const m = estado.mascota;
    if (m?.anunciada && !m.libre && aca(m)) return `${MASCOTA.nombre}, la guardiana del héroe: acercalo hasta ella.`;
    const hoguera = estado.hogueras?.find(aca);
    if (hoguera && estado.episodio === 2 && faltanChispas(estado, hoguera)) return `Esta hoguera está sellada. ${this.porQueNo(estado, hoguera)}`;
    if (hoguera && faltanChispas(estado, hoguera)) return 'La última hoguera está sellada por el dragón: primero hay que vencerlo en su cueva y traer sus chispas. Podés dejar la base armada acá.';
    if (hoguera && apagada(hoguera)) return 'Te la apagaron. Su guardián no vuelve: iluminala y despejá de monstruos alrededor, y se enciende sola.';
    if (hoguera) return hoguera.encendida ? 'Hoguera encendida: ilumina una zona grande y cuenta para ganar.' : 'Hoguera apagada: iluminala y vencé a su guardián para encenderla.';
    if (estado.episodio === 2 && estado.salida && aca(estado.salida)) return 'Las piezas quieren armarse acá: llevá al héroe.';
    if (estado.portal && aca(estado.portal)) return cruzoPortal(estado) ? 'El portal: siempre se puede viajar hasta acá.' : 'El portal: llevá al héroe para cruzarlo.';
    if (estado.lagrimas?.some((l) => !l.tomada && aca(l))) return 'Una lágrima de sol. Cayó del lado de lo oscuro: solo se toca mirándola con los ojos del héroe ({camara}).';
    const h = estado.hallazgos?.find(aca);
    if (h?.sinLeer) return 'Una carta. Con el héroe cerca, tocala para leerla; o que pase por encima.';
    if (h?.visto) return `${queEs(estado, h.que).nombre}. Te dio: ${h.texto}.`;
    if (h && this.partida.capas.oscuridad.destellos.includes(h)) return 'Algo brilla ahí. Acercá la luz para descubrir qué es.';
    const v = conLuz && !construccionEn(estado, x, y) && yacimientoEn(estado, x, y);
    if (!v) return '';
    const mina = minaDe(estado, v) ? 'Ya tiene su mina: una sola lo trabaja entero.' : v.casillas ? 'Con la mina elegida, tocalo: se pone sola a su lado y lo trabaja entero.' : 'Poné una mina encima.';
    return v.queda
      ? `${MACIZOS[v.tipo][1]}: rinde ${EXPANSION.vetaRica.factor} veces más, pero se agota. Le quedan ${Math.ceil(v.queda)}. ${mina}`
      : `${MACIZOS[v.tipo][0]}. ${mina} No se agota, y no se lo atraviesa.`;
  }

  mision(estado) {
    const lista = misionesDe(estado);
    const alas = alasPorBuscar(estado);
    const sigue = misionActual(estado);
    const m = alas ? { nombre: 'Buscá las alas', texto: `Cayeron en la oscuridad. ${alas.vuelven ? 'Ahora no se apagan.' : 'Se apagan si encendés la tercera hoguera.'}${sigue ? ` Después: ${sigue.nombre}.` : ''}` } : sigue;
    $('mision').hidden = !m;
    // Mientras dure el rato para arrepentirse, queda a mano el botón de las reglas del acto, con lo que falta.
    const quedan = ARREPENTIRSE - estado.tiempo;
    const elige = quedan > 0 && !estado.huella && estado.modo === 'expansion' && Object.keys(REGLAS).some(reglaAbierta);
    $('ver-reglas').hidden = !elige;
    if (elige) this.html('ver-reglas', `<i class="aro" style="--queda: ${(quedan / ARREPENTIRSE).toFixed(3)}"></i><span><b>${Math.floor(quedan / 60)}:${String(Math.floor(quedan % 60)).padStart(2, '0')}</b><small>Reglas del acto</small></span>`);
    // Completa cuando es nueva; después queda en un renglón para no tapar el juego.
    const cual = alas ? 'alas' : `${estado.mision}${m?.nombre}`;
    if (this.misionVista !== cual) {
      this.misionVista = cual;
      this.misionHasta = performance.now() + MISION_GRANDE;
    }
    $('mision').classList.toggle('grande', !estado.huella && performance.now() < this.misionHasta);
    if (m) $('mision').dataset.tip = `${m.nombre}|${m.texto} Tocá para ver dónde es.`;
    if (m) this.html('mision', `<em>${alas ? 'Para volar' : `Misión ${estado.episodio ?? 1}.${estado.mision} de ${estado.episodio ?? 1}.${lista.length}`}</em>${simboloSVG(simboloDe(estado))}<b>${m.nombre}</b><small>${m.texto}</small>`);
  }

  heroe(estado) {
    const h = estado.heroe;
    $('heroe').hidden = !h || h.cautivo;
    if (!h || h.cautivo) { $('apuro').style.opacity = 0; return this.tablero.actualizar(h); }
    const a = atributosHeroe(h);
    $('apuro').style.opacity = (apuroDeVida(h, a) * 0.8).toFixed(2); // el borde rojo: es lo único que avisa cuando se mira con sus ojos
    const caido = h.muertoHasta ? Math.ceil(h.muertoHasta - estado.tiempo) : 0;
    const medir = (id, valor, max) => { $(id).style.width = `${caido ? 0 : Math.max(0, Math.min(100, (valor / max) * 100))}%`; };
    this.tablero.actualizar(h, a, caido > 0);
    medir('h-vida', h.vida, a.vidaMax);
    medir('h-ki', h.ki, a.kiMax);
    // Las bombas de luz aparecen acá cuando las aprende.
    $('h-bombas').hidden = !h.bombas;
    if (h.bombas) this.html('h-bombas', '<i></i>'.repeat(h.bombas.cargas) + '<i class="gastada"></i>'.repeat(HEROE.bomba.cargas - h.bombas.cargas));
    medir('h-exp', h.puntos, paraSubirHeroe(h));
    $('heroe').classList.toggle('caido', caido > 0);
    $('heroe-auto').classList.toggle('activo', Boolean(h.auto));
    this.html('heroe-nombre', h.nombre ? limpio(h.nombre) : evolucion(h).nombre);
    this.html('heroe-nivel', `${h.nivel}`);
    $('heroe-foto').className = `dibujo ${this.partida.iconos.heroe(h)}`;
    $('heroe-portal').hidden = !cruzoPortal(estado);
    this.html('cambiar-camara', h.primera ? 'Ver desde arriba' : 'Ver con sus ojos');
    $('heroe-auto').hidden = Boolean(h.primera) || !poderesDe(h).length;
    const mios = poderesDe(h);
    const quedan = porElegir(h);
    this.html('heroe-poderes', TECLAS_PODER.map((_, i) => {
      const poder = mios[i];
      // Un lugar vacío: si puede aprender uno, late y lleva a elegirlo.
      if (!poder) return i < mios.length + quedan ? `<button class="falta elegir" data-arbol-poderes data-tip="Poder para elegir|Tocá para ver los cinco y elegir uno."><b>+</b></button>` : `<button class="falta" data-arbol-poderes data-tip="Lugar libre|Se gana ${comoSeGana(estado)}."><b>{poder${i + 1}}</b></button>`;
      const p = PODERES[poder];
      const tecla = TACTIL ? p.nombre.split(' ')[0] : `{poder${i + 1}}`;
      const espera = Math.ceil((h.listo[poder] ?? 0) - estado.tiempo);
      const listo = espera <= 0 && h.ki >= p.ki && !caido;
      return `<button data-poder="${poder}" class="${listo ? 'listo' : 'espera'}" style="${tinte(p.rama)}; --falta: ${Math.max(0, espera / p.espera).toFixed(2)}" data-tip="${p.nombre} ({poder${i + 1}})|${p.texto}" data-costo="Gasta ${p.ki} de ki">${glifo(poder)}<b>${tecla}</b>${espera > 0 ? `<small>${espera}</small>` : ''}</button>`;
    }).join('') + (h.alas ? `<button data-volar class="${h.volando ? 'listo volando' : descansado(h) && conKi(h) && !caido ? 'listo' : 'espera'}" data-tip="${h.volando ? 'Bajar' : 'Volar'} ({volar})|Pasa por encima de montes, agua y muros, y nadie de a pie lo alcanza. Contra los que vuelan sirve cualquier arma, y cada uno que mata le devuelve aliento. A los de abajo solo les llegan los poderes y, con sus ojos, las flechas (${HEROE.alas.flecha} de ki cada una). Al bajar golpea a los que estén cerca." data-costo="${h.volando ? `Le queda aliento para ${reloj(aliento(h))}` : !conKi(h) ? 'Le falta ki para volar' : descansado(h) ? `Aguanta ${reloj(aguante(h))} volando, y mucho menos fuera de tu luz, donde además va más lento y pierde ki. Un vuelo entero gasta la mitad del ki` : 'Recuperando el aliento'}"><b>${TACTIL ? (h.volando ? 'Bajar' : 'Volar') : 'Z'}</b></button>` : ''));
    const m = estado.mascota;
    const espera = Math.ceil(descansaAscua(estado));
    const fuerza = `+${Math.round(MASCOTA.fuerza * 100)} % de daño`;
    const dice = !m.anunciada || !m.libre ? `Le falta su guardiana, ${MASCOTA.nombre}.` : h.animo ? `Le está dando fuerza: ${fuerza}.` : espera > 0 ? `Descansa: en ${espera} s puede de nuevo.` : `Tocala y le da su fuego al héroe: ${fuerza} por ${MASCOTA.dura} segundos. Después descansa ${MASCOTA.espera - MASCOTA.dura}. Si va perdiendo una pelea, lo hace sola.`;
    $('heroe-mascota').dataset.tip = `${MASCOTA.nombre} ({ascua})|${dice}`;
    this.html('heroe-mascota', m.libre && !h.animo && espera > 0 ? `<b>${espera}</b>` : '');
    $('heroe-mascota').className = `icono ${!m.libre ? 'falta' : h.animo ? 'anima' : espera > 0 ? 'descansa' : ''}`;
    this.html('heroe-estado', caido && estado.huella ? 'Cayó.' : caido ? `Caído. Vuelve al Núcleo en ${caido} s.` : this.trabado(estado, h) || (!TACTIL && h.nombre ? `<u>${evolucion(h).nombre}</u>` : ''));
  }

  /** Aviso corto cuando ya juntó la experiencia y le falta un logro. */
  trabado(estado, h) {
    const e = h.puntos >= paraSubirHeroe(h) && evolucionTrabada(estado, h);
    return e ? `Para evolucionar: ${e.pide.texto}.` : '';
  }

  panel(estado) {
    const c = porId(estado, this.partida.elegida);
    $('panel').hidden = !c;
    if (!c) return;
    if (this.panelDe !== c.id) Object.assign(this, { panelDe: c.id, solapa: null, paraTodas: false }); // al tocar otra se empieza por la primera
    const a = atributos(c);
    const p = c.progreso;
    if (this.html('panel', this.htmlPanel(estado, c, a, p))) this.htmlPrevio.delete('p-reparar'); // el botón se volvió a crear
    const medir = (id, valor, max) => {
      if (!$(id)) return;
      $(id).style.width = `${Math.min(100, (valor / max) * 100)}%`;
      $(`${id}-num`).textContent = `${redondo(valor)} / ${Math.round(max)}`;
    };
    medir('p-vida', c.vida, a.vidaMax);
    medir('p-escudo', c.escudo, a.escudoMax);
    medir('p-puntos', Math.floor(p.puntos), paraSubir(p));
    $('p-reparar').disabled = c.vida >= a.vidaMax || Boolean(c.obra);
    const costo = c.vida < a.vidaMax ? htmlCosto(estado, costoReparar(estado, c)) : '';
    this.html('p-reparar', c.obra ? `En obra: ${Math.ceil(faltaObra(estado, c))} s` : `Reparar ${costo}`);
  }

  /** Con muchas torres esperando, elegir de a una cansa: lo mismo para todas las de su tipo. */
  botonParaTodas(estado, c) {
    const n = c.progreso.propio ? esperan(estado, c.tipo).length : 0;
    return n > 1 ? `<button class="para-todas${this.paraTodas ? ' si' : ''}" role="switch" aria-checked="${Boolean(this.paraTodas)}" data-orden="paraTodas"><i></i>Lo mismo para las ${n} que esperan</button>` : '';
  }

  htmlPanel(estado, c, a, p) {
    const { nombre, texto, costo } = CONSTRUCCIONES[c.tipo];
    const lista = habilidadesTipo(c.tipo);
    const fila = (id, rotulo, clase = '') =>
      `<div class="fila"><span>${rotulo}</span><div class="medidor"><i id="${id}" class="${clase}"></i></div><span id="${id}-num"></span></div>`;
    const datos = [
      a.danio && [a.danio.toFixed(1), 'daño'],
      a.cadencia && [a.cadencia.toFixed(1), a.guardia ? 'golpes/s' : 'tiros/s'],
      a.guardia && [Math.round(a.guardia), 'guerreros'],
      a.alcance && [+a.alcance.toFixed(1), 'alcance'],
      a.produccion && [Math.round(a.produccion * 60), 'por minuto'],
      a.defensa && [a.defensa, 'dureza'],
    ].filter(Boolean).map(([n, que]) => `<span><b>${n}</b>${que}</span>`).join('');
    const opcion = (orden, datos, { nombre: titulo, texto: detalle }, traba = '') => `<button class="opcion" data-orden="${orden}" ${datos} ${traba}>${titulo}<small>${detalle}</small></button>`;
    const elegir = !lista ? '' : p.compartido && !p.propio && p.pendientes.length && aprendenJuntas(estado) ? '<h3>Tiene algo para elegir</h3><p>Miralo completo antes: es para siempre.</p><button class="opcion" data-orden="caminos">Ver sus caminos</button>' : p.pendientes.map((n) => `<h3>Elegí una, por llegar al nivel ${n}</h3><div class="opciones-panel">${lista[n].map((h) => opcion('elegir', `data-nivel="${n}" data-habilidad="${h.id}"`, h)).join('')}</div>${this.botonParaTodas(estado, c)}`).join('');
    const sabidas = habilidadesDe(c.tipo, p)
      .map((h) => `<div class="sabida">${h.nombre}<small>${h.texto}</small></div>`).join('');
    const mejoras = mejorasDe(c).map((k) => {
      const [rotulo, detalle] = verMejora(c, k);
      const rango = rangoMejora(c, k);
      const lleno = rango >= MEJORAS.rangoMax;
      const precio = costoMejora(c, k);
      return `<button class="mejora" data-orden="mejorar" data-atributo="${k}" ${lleno || !alcanza(estado, precio) ? 'disabled' : ''}>
        <span>${rotulo}</span>${lleno ? 'Máx.' : htmlCosto(estado, precio)}<small>Cada nivel: ${detalle}${rango ? `. Llevás ${sumado(k, rango)}` : ''}</small><i class="rango">${Array.from({ length: MEJORAS.rangoMax }, (_, k2) => `<i class="${k2 < rango ? 'si' : ''}"></i>`).join('')}</i></button>`;
    }).join('');
    const mut = estado.mutaciones?.[c.tipo] ?? 0;
    // Cada tema en su solapa: así la ventana entra entera, sin tener que bajar.
    const solapas = {
      ...(elegir && { elegir: ['Elegir', elegir] }),
      datos: ['Datos', `${datos ? `<div class="datos">${datos}</div>` : ''}${a.escudoMax ? fila('p-escudo', 'Escudo', 'escudo') : ''}${
        !lista ? '' : p.nivel >= EXPERIENCIA.nivelMax ? '<p>Llegó al nivel máximo.</p>' : fila('p-puntos', 'Exp.', 'puntos')}${sabidas}<p class="que-es">${texto}</p>${c.como ? `<p class="que-es"><b>Ahora vale como: ${CONSTRUCCIONES[c.como].nombre}, nivel ${p.nivel}.</b></p>` : ''}${estado.raras?.includes(c.tipo) ? `<p class="rara"><b>${RAREZAS[c.tipo].nombre}</b> ${RAREZAS[c.tipo].texto}</p>` : ''}`],
      ...(mejoras && { mejorar: ['Mejorar', `<p>Se paga con cristal${p.compartido ? ' y vale para todas las de este tipo' : ''}.</p><div class="mejoras">${mejoras}</div>`] }),
    };
    const activa = solapas[this.solapa] ? this.solapa : Object.keys(solapas)[0];
    // Arriba, fijo, lo que se mira y se toca a cada rato; abajo, también fijo, reparar y vender. Solo se desliza lo del medio.
    return `<div class="tope"><button class="cerrar" data-orden="cerrar" aria-label="Cerrar">×</button>
      <header><i class="dibujo ${this.partida.iconos.construccion(c.tipo, { recurso: c.recurso, nivel: p.nivel, mut })}"></i><div><h2>${mut ? nombreTorre(c.tipo, mut) : nombre}</h2>${lista ? `<em>Nivel ${p.nivel}${mut ? ` · Grado ${mut} de 5` : ''}</em>` : ''}</div></header>
      ${fila('p-vida', 'Vida')}
      ${CONSTRUCCIONES[c.tipo].siembra ? `<button class="mover" data-orden="apostar" data-tip="Elegir dónde van las minas${TACTIL ? '' : ' ({guerreros})'}|Tocá un lugar dentro del círculo de la torre: las entierra ahí, en la zona celeste. Las que ya puso en otro lado las va mudando de a una.">Elegir dónde van las minas${TACTIL ? '' : '<kbd>{guerreros}</kbd>'}</button>` : ''}${a.guardia ? `<button class="mover" data-orden="apostar" data-tip="Mover a los guerreros${TACTIL ? '' : ' ({guerreros})'}|Tocá un lugar dentro del círculo de la torre: van a esperar ahí y a cuidar su propia zona, la celeste. También podés tocar a uno de los guerreros.">Mover a los guerreros${TACTIL ? '' : '<kbd>{guerreros}</kbd>'}</button>` : ''}</div>
      <nav>${Object.entries(solapas).map(([id, [rotulo]]) => `<button data-orden="solapa" data-solapa="${id}" class="${id === activa ? 'activo' : ''}${id === 'elegir' ? ' nuevo' : ''}">${rotulo}</button>`).join('')}</nav>
      <section>${solapas[activa][1]}</section>
      <div class="pie"><button data-orden="reparar" id="p-reparar"></button>${costo ? `<button data-orden="demoler" title="Devuelve la mitad del costo; todo, si casi no se usó">Vender</button>` : ''}</div>`;
  }
}
