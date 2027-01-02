import { BRASAS, CATEGORIAS, CONSTRUCCIONES, DIOSES, ENEMIGOS, EXPANSION, HEROE, ISLAS, NOCHE_DICE, PASO, REGLAS } from '../datos.js';
import { accionDe, apretada } from './controles.js';
import { migrarArbol } from '../reglas/arbol.js';
import { actualizarCaminos, actualizarMejoras, esperan } from '../reglas/mejoras.js';
import { atributos, reforzarMuros } from '../reglas/atributos.js';
import { apremio, situacion } from '../reglas/peligro.js';
import { activo } from '../reglas/cueva.js';
import { abrirTorres, cuandoSeAbre, trabada } from '../reglas/desbloqueo.js';
import { construccionEn, crearEstado, dentro, distancia, meteoritoEn, porId, ritmoExpansion, ritmoSola, tope, yacimientoEn, adaptarPuertas } from '../reglas/estado.js';
import { vetaDe } from '../reglas/yacimientos.js';
import { trabaAltar } from '../reglas/imbuir.js';
import { actualizarEquipo, actualizarPoderes, alcanzaCaido, caidoEn, entraPieza, lanzarDesde, magiaDe, nombrePieza, poderAMano, poderesDe, vivo } from '../reglas/heroe.js';
import { agregarMascota } from '../reglas/mascota.js';
import { iluminada } from '../reglas/luz.js';
import { actualizarMisiones, agregarMisiones, venganza } from '../reglas/misiones.js';
import { devolucion, dondeVa, ejecutar, impedimento, reemplaza } from '../reglas/ordenes.js';
import { amanecer, gano, loDeDespues } from '../reglas/amanecer.js';
import { equipaje, ponerPartes } from '../reglas/actos.js';
import { cruzarAlFinal, empezarAlFinal } from '../reglas/episodio2.js';
import { cruzarALaNoche, otraVez } from '../reglas/episodio3.js';
import { cambiarRegla, ORIGINAL, SE_ABRE } from '../reglas/reglas.js';
import { Calentar } from './calentar.js';
import { Carta } from './carta.js';
import { Comienzo, hayLamina } from './comienzo.js';
import { Cronica, hayNovedad, loUltimo } from './cronica.js';
import { avanzar, terminada } from '../reglas/simulacion.js';
import { CASILLA, medio } from './base.js';
import { Alarmas } from './alarmas.js';
import { Ambiente } from './ambiente.js';
import { Efectos } from './efectos.js';
import { Meteoros } from './meteoro.js';
import { Guia } from './guia.js';
import { borrar, cargarTodas, clave, guardar, LUGARES, modoGuardado, renombrar } from './guardado.js';
import { aplicarComienzo, ponerLegado, ponerMutaciones, ponerReliquias } from '../reglas/dones.js';
import { Iconos } from './iconos.js';
import { Interfaz } from './interfaz.js';
import { seLeMarca } from '../reglas/soldados.js';
import { guerreroEn, loQueHay, Quien } from './quien.js';
import { Desarrollo } from './desarrollo.js';
import { prepararDesarrollo, soltarMonstruos, sostener } from '../reglas/desarrollo.js';
import { crearLuz, dibujar } from './mapa.js';
import { Mando } from './mando.js';
import { Menu } from './menu.js';
import { Modelos } from './modelos.js';
import { Minimapa } from './minimapa.js';
import { Ojos } from './ojos.js';
import { apaciguar, alejarEnPausa, nivelMusica, ponerTema, temaActual, tensar } from './musica.js';
import { Oscuridad } from './oscuridad.js';
import { ZonasDeDios } from './zonas-dios.js';
import { abrirRegla, anotarBomba, brasasDe, comprarTodo, ensayar, equipoOrdenado, ganar, guardarCarta, guardarPerfil, guardarPiedras, llevados, perfil, recordar, reglaAbierta } from './perfil.js';
import { Rotulos } from './rotulos.js';
import { Paisaje } from './paisaje.js';
import { ambientar, sonar, sonarEventos, vocear } from './sonido.js';
import { Vida } from './vida.js';
import { Suelo } from './suelo.js';
import { anotar } from './diario.js';
import { Cruce } from './cruce.js';
import { Hito, logroDe } from './hito.js';
import { Revelacion } from './revelacion.js';
import { marcar, medir, textoDiagnostico } from './medidor.js';
import { avisarFalla } from './fallas.js';
import { Llamados } from './llamados.js';
import { TACTIL, Tactil } from './tactil.js';
import { Viaje } from './viaje.js';

const [PISA_CARTA, ALCANZA_CARTA] = [1.8, 4.5]; // casillas: a cuánto la levanta solo al pasar, y a cuánto si se la toca
const LEJOS_VIVE = 16; // hasta cuántas casillas pasan cosas solas alrededor de donde se mira

/**
 * Antes no había límite de almacenamiento y en las partidas viejas sobran recursos de a miles.
 * Lo que no entra se cambia por brasas para la tienda. Devuelve cuántas.
 */
function cambiarSobrante(estado) {
  if (estado.modo !== 'expansion' || estado.reglas >= 3) return 0;
  const lugar = tope(estado);
  let sobra = 0;
  for (const [r, n] of Object.entries(estado.recursos)) {
    sobra += Math.max(0, n - lugar);
    estado.recursos[r] = Math.min(n, lugar);
  }
  return Math.floor(sobra / SOBRANTE_POR_BRASA);
}

/** Las partidas de antes pasan al ritmo de aprendizaje actual. Nadie pierde niveles. */
function actualizarRitmo(estado) {
  if (estado.modo !== 'expansion' || estado.reglas >= 7) return;
  for (const [tipo, p] of Object.entries(estado.progresos)) Object.assign(p, ritmoExpansion(tipo));
  for (const { tipo, progreso: p } of estado.construcciones) if (p.propio) Object.assign(p, ritmoSola(tipo));
  if (estado.heroe) estado.heroe.aventura = true;
}

/** Las mutaciones pasaron de la partida a la tienda: las que había y los fragmentos se cambian por brasas. */
function cambiarFragmentos(estado) {
  if (estado.fragmentos === undefined) return 0;
  const mutadas = estado.construcciones.filter((c) => c.mutacion);
  const brasas = (estado.fragmentos + mutadas.length) * BRASAS_POR_FRAGMENTO;
  delete estado.fragmentos;
  for (const c of estado.construcciones) {
    delete c.mutacion;
    const a = atributos(c);
    c.vida = Math.min(c.vida, a.vidaMax);
    c.escudo = Math.min(c.escudo, a.escudoMax);
  }
  for (const m of estado.meteoritos) if (m.premio === 'fragmento') m.premio = 'brasas';
  return brasas;
}

const SOBRANTE_POR_BRASA = 1000;
const BRASAS_POR_FRAGMENTO = 20;
const SUENA = { fusionar: 'comprar', cambiarPoder: 'mejorar', arbol: 'mejorar', elegir: 'mejorar', mejorar: 'mejorar', mejorarTanda: 'mejorar', demoler: 'vender', reparar: 'reparar', repararTodo: 'reparar', equipar: 'equipar', fijar: 'equipar', moverPieza: 'equipar', quitarPieza: 'equipar', ordenarMochila: 'equipar', desarmar: 'vender' }; // qué se oye con cada orden
const AUTOGUARDADO = 20; // segundos
// La pausa con sus ojos (pausarConOjos). espera: segundos quieto antes de salir del cuerpo. sale y vuelve: lo que tarda en despegarse y en volver.
// atras y arriba: hasta dónde se aparta al salir. velocidad: casillas por segundo. lejos: cuánto se puede alejar del cuerpo. techo: altura máxima sobre el piso.
const FUERA = { espera: 1, sale: 0.8, vuelve: 0.55, atras: 1.8, arriba: 1.3, velocidad: 9, lejos: 30, techo: 16 };
/** ¿Con esto da una vuelta la historia? Devuelve la lámina que le toca (comienzo.js), si ya tiene su pintura. La de Ella sale al ganar. */
// En el acto uno hay una por misión: lo que la abre es lo mismo que hace empezar la misión siguiente.
const POR_MISION = { 4: 'hoguera', 7: 'chispas', 8: 'portal', 9: 'lagrimas', 10: 'despierta' }; // la 5 empieza al romper la piedra y la 6 al aparecer la cueva: ya tienen la suya
function vueltaDe(e, estado) {
  const uno = (estado.episodio ?? 1) === 1 && estado.modo === 'expansion';
  const clave = { piedraRota: 'venganza', eternaEspera: 'eterna', cueva: !['raices', 'foso'].includes(e.cual) && 'dragon', heroeLibre: uno && 'atado', mascotaLibre: uno && 'ascua', oleadaVencida: uno && 'aguante', mision: uno && POR_MISION[e.numero] }[e.tipo];
  if (clave && hayLamina(clave)) return clave;
  // Las misiones que no tienen pintura llevan su placa: en el acto dos, de la 2 a la 7 (la 1 es la lámina del acto y la 8, la de la celda); en el tres, la 2 y la 3 (la 4 es la del último pozo sellado).
  if (e.tipo === 'mision' && estado.episodio === 2 && e.numero > 1 && e.numero < 8) return `paso:2:${e.numero}`;
  if (e.tipo === 'mision' && estado.episodio === 3 && e.numero > 1) return e.numero < 4 ? `paso:3:${e.numero}` : 'sellado';
  if (e.tipo === 'duenoSale') return 4;
  return null;
}
/** La lámina de haber ganado un acto de la aventura: la de Ella en el uno; en los demás, su placa. Los modos sueltos no tienen. */
function laminaAlGanar(estado) {
  if (estado.fase !== 'victoria') return null;
  if ((estado.episodio ?? 1) === 1) return gano(estado) ? 'ella' : null;
  return estado.modo === 'expansion' ? `gano:${estado.episodio}` : null;
}
const CADA_CUANTO_INTERFAZ = 0.1; // segundos
const CADA_CUANTO_MINAN = 3; // segundos entre los "+N" que flotan sobre las minas
const VELOCIDAD_CAMARA = 700;
const TINTA = { madera: '#e0a468', piedra: '#d5dde0', cristal: '#8ff0ee', hierro: '#f09a68', brasas: '#ffb658', hallazgo: '#ffe2a1', meteorito: '#dcb8ff', magia: '#a6f5ff' };

class Partida extends Phaser.Scene {
  constructor() {
    super('Partida');
  }

  create() {
    this.efectos = new Efectos();
    crearLuz(this);
    this.capas = {
      modelos: new Modelos(this),
      criaturas: new Modelos(this, 4.1),
      avisos: new Modelos(this, 7.02), // las flechitas de «tiene algo para elegir»: con cientos de torres, como dibujos sueltos eran lo más caro del cuadro
      bajo: this.add.graphics().setDepth(2.9),
      obras: this.add.graphics().setDepth(3.4),
      bichos: this.add.graphics().setDepth(4),
      sombra: this.add.rectangle(-4000, -4000, 16000, 16000, 0x0a1330).setOrigin(0).setAlpha(0).setDepth(3.5),
      luces: this.add.group(),
      frente: this.add.graphics().setDepth(7),
      destellos: this.add.graphics().setDepth(7.05).setBlendMode(Phaser.BlendModes.ADD), // fogonazos y resplandores: suman luz
      oscuridad: new Oscuridad(this),
      meteoros: new Meteoros(this),
      dioses: new ZonasDeDios(this),
    };
    this.capas.ambiente = new Ambiente(this);
    this.suelo = new Suelo(this);
    this.calentar = new Calentar(this, this.capas.modelos);
    this.rotulos = new Rotulos(this);
    this.oscuridad = 0;
    this.iconos = new Iconos(this.capas.modelos);
    this.interfaz = new Interfaz(this);
    this.desarrollo = new Desarrollo(this);
    this.quien = new Quien(this.game.canvas);
    this.minimapa = new Minimapa(document.getElementById('minimapa'), (x, y) => { this.camaraLibre = true; this.cameras.main.centerOn(x * CASILLA, y * CASILLA); });
    this.alarmas = new Alarmas(this.iconos, (x, y) => this.mirarA(x, y));
    this.ojos = this.scene.get('Ojos');
    this.viaje = new Viaje(this, this.minimapa);
    this.mando = new Mando(this);
    this.paisaje = new Paisaje();
    this.tactil = new Tactil((que, apretado) => this.accionTactil(que, apretado));
    this.guia = new Guia((titulo, texto) => this.interfaz.noticia(titulo, texto), this.capas.modelos);
    // La partida que quedó abierta detrás del menú se vuelve a guardar al cerrar: si se borra o se le cambia el nombre, tiene que enterarse.
    this.comienzo = new Comienzo();
    this.hito = new Hito();
    this.cruce = new Cruce();
    this.revelacion = new Revelacion();
    this.carta = new Carta(() => { if (this.enPrimera) this.mando.agarrar(); });
    this.cronica = new Cronica(this.iconos, () => { if (this.enPrimera) this.mando.agarrar(); });
    this.menu = new Menu({
      alElegir: (eleccion) => this.empezar(eleccion),
      alBorrar: async (estado) => { await borrar(estado); if (this.esLaAbierta(estado)) this.usar(crearEstado(1)); },
      alNombrar: async (g) => { await renombrar(g); if (this.esLaAbierta(g.estado)) this.mundo.nombre = g.estado.nombre; },
      alVaciar: () => this.usar(crearEstado(1)),
    }, this.iconos);
    this.menu.apertura.motor = this.calentar;
    this.scale.on('resize', () => { const cam = this.cameras.main; if (cam.zoom < this.zoomMinimo) cam.setZoom(this.zoomMinimo); }); // agrandó la ventana dentro de la cueva
    this.usar(crearEstado(1));
    this.irAlMenu();
    addEventListener('pagehide', () => this.guardarAhora());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.guardarAhora(); }); // en el celular se cambia de aplicación sin cerrar
    this.prepararMouse();
    this.prepararTeclado();
  }

  /** ¿Es la que quedó abierta detrás del menú? */
  esLaAbierta(estado) {
    return clave(this.mundo) === clave(estado);
  }

  get ocupada() {
    return this.menu.abierto || this.comienzo.abierto || this.hito.abierto || this.cruce.abierto || this.revelacion.abierta || this.cronica.abierta || this.carta.abierta || this.interfaz.cartelAbierto || this.interfaz.premios.abierta;
  }

  /** ¿Hay una ventana, un mensaje o una charla para leer? La música se corre atrás. La portada no cuenta: ahí la música es protagonista. */
  get leyendo() {
    return this.menu.abierto ? this.menu.leyendo : this.ocupada || this.interfaz.charlando || this.interfaz.hayPanel;
  }

  /** ¿Se está jugando adentro de la cueva? */
  get enCueva() {
    return this.estado !== this.mundo;
  }

  get enPrimera() {
    return Boolean(this.estado.heroe?.primera);
  }

  /** ¿Esta partida es parte del cuento? Oleadas y Asedio sueltos no tienen historia. */
  get conCuento() {
    return this.mundo.modo === 'expansion';
  }

  /** La historia hasta acá, en medio de la partida. `donde`: en qué parte del libro se abre. */
  verHistoria(donde) {
    if (!this.conCuento || this.ocupada || this.interfaz.charlando) return;
    this.mando.soltar();
    this.cronica.abrir(this.mundo, donde);
  }

  /** Mi equipo (y la tienda, que va adentro), en medio de la partida: queda en pausa, y al volver ya vale lo que se compró o se cambió. */
  verTienda(tema = 'mio') {
    if (this.ocupada || this.interfaz.charlando) return;
    this.mando.soltar();
    this.soltar();
    this.input.keyboard.disableGlobalCapture();
    this.interfaz.personaje.alternar(false);
    this.menu.deCompras(() => {
      this.input.keyboard.enableGlobalCapture();
      const equipo = equipoOrdenado();
      const nuevas = this.seSuman(equipo);
      if (!this.mundo.desarrollo) this.mundo.equipo = equipo; // en el modo desarrollador se puede poner todo
      abrirTorres(this.mundo); // por si dejó de llevar la única mina o la única luz que tenía abierta
      this.vestir(this.mundo);
      this.ponerObras();
      this.contarNuevas(nuevas);
      if (this.enPrimera) this.mando.agarrar(); // con sus ojos, al cerrar se vuelve solo a jugar: no hace falta otro clic
    }, tema, this.mundo);
  }

  /** Lo que se lleva ahora y la partida todavía no tenía. */
  seSuman(equipo, estado = this.mundo) {
    return equipo.filter((t) => !estado.equipo.includes(t) && (CONSTRUCCIONES[t].soloEn ?? estado.modo) === estado.modo);
  }

  contarNuevas(nuevas) {
    const listas = nuevas.filter((t) => !trabada(this.mundo, t));
    if (listas.length) this.interfaz.noticia('Nuevo en tu equipo', `Ya podés construir: ${listas.map((t) => CONSTRUCCIONES[t].nombre).join(', ')}.`);
  }

  /** Le pone a la partida lo que se lleva de la tienda y no se construye. */
  vestir(estado) {
    ponerReliquias(estado, llevados('reliquia'));
    ponerMutaciones(estado, perfil.mutaciones, perfil.pasivas);
    ponerLegado(estado, perfil.legado, perfil.pasivas);
    if (estado.heroe) estado.heroe.traje = llevados('traje')[0];
    if (estado.mascota) estado.mascota.pelaje = llevados('pelaje')[0];
  }

  /** Lo que se puede construir, en el orden de los botones. */
  ponerObras() {
    const { modo, desarrollo } = this.mundo;
    const equipo = desarrollo ? equipoOrdenado() : this.estado.equipo; // ahí se puede poner todo: en la barra va lo que lleva, y el resto está en su ventana
    const orden = Object.values(CATEGORIAS).flatMap((c) => c.familias);
    this.obras = equipo
      .filter((t) => (CONSTRUCCIONES[t].soloEn ?? modo) === modo)
      .sort((a, b) => orden.indexOf(CONSTRUCCIONES[a].familia) - orden.indexOf(CONSTRUCCIONES[b].familia));
  }

  /** Una vuelta de la historia: todo se detiene, se la ve, y recién después se cuenta. */
  detenerse(clave, alSeguir) {
    const conMouse = this.enPrimera && this.mando.jugando;
    this.mando.soltar();
    const logro = logroDe(clave); // primero se festeja lo que se logró; después, la lámina de lo que viene
    const lamina = () => this.comienzo.mostrar(clave, () => { alSeguir(); if (conMouse) this.mando.agarrar(); }, logro && (() => this.hito.irse()));
    if (!logro) return lamina();
    this.comienzo.traer(clave); // mientras se festeja, para que la pintura ya esté cuando empiece a arder
    this.hito.mostrar(logro, this.mundo, lamina);
  }

  /** La primera vez que el héroe puede hacer bombas de luz, se lo cuenta como se merece. Espera a que no haya nada más para leer. Queda anotado en él, así que a las partidas de antes también les llega. */
  revelarBombas() {
    const h = vivo(this.estado);
    if (!h?.bombas || h.bombas.contada || this.ocupada || this.interfaz.charlando || !this.velocidad || terminada(this.mundo)) return;
    h.bombas.contada = true;
    const conMouse = this.enPrimera && this.mando.jugando;
    this.mando.soltar();
    this.revelacion.mostrar(() => {
      const cargas = document.getElementById('h-bombas'); // dónde se ven desde ahora
      cargas.classList.add('nueva');
      setTimeout(() => cargas.classList.remove('nueva'), 9000);
      if (conMouse) this.mando.agarrar();
    });
  }

  /** Pasa de ver el mapa desde arriba a ver con los ojos del héroe, y al revés. */
  cambiarCamara(primera = !this.enPrimera) {
    if (primera && !this.ojos.puede) return this.interfaz.avisar('Este navegador no puede mostrar la vista en primera persona');
    this.cruce.parpadear(() => this.verDesde(primera));
  }
  verDesde(primera) {
    if (this.ordenar({ tipo: 'camara', primera })) this.ponerCamara();
  }

  /** El héroe llegó al portal. La primera vez se decide; después se entra y listo. */
  anteElPortal(ya) {
    this.cruce.preparar();
    if (ya) { if (this.ojos.puede) this.cruzarPortal(false); return; }
    this.mando.soltar();
    this.comienzo.mostrar('cruce', (si) => si && this.cruzarPortal(true));
  }

  cruzarPortal(primera) {
    const { portal } = this.estado;
    Object.assign(this.cruce, { abierto: true, como: {} }); // desde ya: el mouse se atrapa antes de que empiece a dibujarse
    if (this.ojos.puede) this.mando.agarrar(); // ahora, que recién se tocó algo: al terminar, el navegador ya no dejaría sin otro clic
    this.game.events.once('postrender', () => { // recién dibujado: es el único momento en que se puede copiar lo que se ve
      const { worldView: w } = this.cameras.main;
      const centro = [(medio(portal.x) - w.x) / w.width, (medio(portal.y) - 42 - w.y) / w.height];
      this.cruce.cruzar({ juego: this.game.canvas, centro, primera, alPasar: () => {
        this.ordenar({ tipo: 'cruzarPortal' });
        if (this.ojos.puede) this.verDesde(true);
      } });
    });
  }

  ponerCamara() {
    const { heroe } = this.estado;
    this.espiritu = null;
    if (this.enPrimera && !this.ojos.puede) heroe.primera = false; // partida guardada en otro equipo
    this.cameras.main.setVisible(!this.enPrimera);
    this.rumbo = '';
    if (this.enPrimera) {
      this.soltar();
      this.ojos.abrir(this.estado);
      this.mando.abrir(heroe.mirando);
    } else {
      this.ojos.cerrar();
      this.mando.cerrar();
      this.camaraLibre = false;
    }
  }

  viajar(x, y) {
    if (!this.ordenar({ tipo: 'viajar', x, y })) return;
    const { heroe } = this.estado;
    const evento = { tipo: 'viaje', x: heroe.x, y: heroe.y };
    this.efectos.recibir([evento]);
    if (this.enPrimera) this.ojos.recibir([evento]);
    this.mando.recibir([evento]);
    sonar('viaje');
    this.viaje.alternar(false);
    this.camaraLibre = false;
    if (this.enPrimera) this.mando.agarrar();
  }

  /** `viene`: la partida ganada del acto uno, de donde sale el héroe que empieza el dos. `repite`: es un acto que se vuelve a intentar, no hace falta presentarlo de nuevo. `guardada` es una partida a continuar; si falta, arranca una nueva en ese modo con lo elegido en el menú. */
  empezar({ modo, guardada, semilla, lugar = this.mundo.lugar, nombre, episodio, guia, repite, viene }) {
    const regla = (cual) => (reglaAbierta(cual) ? perfil[cual] : ORIGINAL[cual]); // las que no se destrabaron van como siempre
    const opciones = { dificultad: perfil.dificultad, tamanio: perfil.tamanio, laberintos: regla('laberintos'), experiencia: regla('experiencia'), equipo: equipoOrdenado(), heroe: { ...perfil.heroe } };
    // Al continuar vale el equipo de ahora: lo comprado en la tienda ya se puede construir.
    const nuevas = guardada ? this.seSuman(opciones.equipo, guardada) : [];
    if (guardada && !guardada.desarrollo) guardada.equipo = opciones.equipo;
    const semillaNueva = semilla ?? Date.now() % 1e9;
    const estado = guardada ?? Object.assign(viene ? cruzarAlFinal(viene, semillaNueva) : episodio === 2 ? empezarAlFinal(semillaNueva, opciones) : crearEstado(semillaNueva, modo, opciones), { lugar, nombre });
    this.usar(estado);
    if (!guardada && episodio !== 2) aplicarComienzo(estado, llevados('comienzo')[0]);
    this.vestir(estado);
    this.velocidad = 1;
    this.menu.ocultar();
    this.input.keyboard.enableGlobalCapture();
    sonar('farol');
    this.contarNuevas(nuevas);
    const contar = () => {
      if (guia && !guardada && modo === 'expansion' && episodio !== 2) this.guia.empezar(estado);
      if (episodio === 2) this.recibirAlFinal();
      else if (estado.episodio === 3 && !estado.tiempo) this.recibirALaNoche();
    };
    const acto = guardada ? !repite && !estado.tiempo && estado.episodio === 3 && 3 : modo === 'expansion' && (episodio ?? 1);
    if (guardada && estado.tiempo && this.conCuento && !terminada(estado)) this.interfaz.noticia('Dónde quedaste', `${loUltimo(estado)} Todo lo demás está en Historia ({historia}).`);
    if (guardada) guardarCarta(estado);
    if (acto) this.comienzo.mostrar(acto, acto > 1 ? () => this.reglasDelActo(contar) : contar);
    else contar();
  }

  /** Al llegar a un acto se destraban reglas, y se pueden tocar las que ya había (reglas.js): un cartel, antes de dejar mover a nadie. */
  reglasDelActo(alSeguir) {
    const estado = this.mundo;
    const nuevas = Object.keys(SE_ABRE).filter((regla) => (estado.episodio ?? 1) >= SE_ABRE[regla] && abrirRegla(regla));
    if (nuevas.includes('laberintos')) this.ponerRegla('laberintos', REGLAS.laberintos.prendida[0]); // llega prendida: es lo recomendado para lo que viene
    this.interfaz.reglas(nuevas, nuevas.length ? ganar(BRASAS.regla * nuevas.length, estado.dificultad) : 0, alSeguir);
  }

  /** Si el combo está listo, tira una bomba de luz (reglas/bombas.js): hacia `hacia` o, con sus ojos, hacia donde mira. Devuelve si el clic era para eso. */
  tirarBomba(hacia) {
    if (!(performance.now() < this.bombaHasta)) return false;
    this.bombaHasta = 0;
    const h = this.estado.heroe;
    if (!h?.bombas) return false; // todavía no la aprendió: el clic es un clic
    const { giro } = this.mando.mira;
    if (this.ordenar({ tipo: 'bomba', dx: hacia ? hacia.x - h.x : Math.cos(giro), dy: hacia ? hacia.y - h.y : Math.sin(giro) })) sonar('bombaTira');
    return true;
  }

  /** Cambia una regla en la partida, y queda así para las que vengan. */
  ponerRegla(regla, valor) {
    sonar('tocar');
    cambiarRegla(this.mundo, regla, valor);
    perfil[regla] = valor;
    guardarPerfil();
  }

  async irAlMenu() {
    this.velocidad = 0;
    this.mando.soltar();
    await this.guardarAhora();
    ensayar(false);
    this.menu.mostrar(await cargarTodas().catch(() => []));
    // En el menú las teclas son de la página: Tab cambia de botón y las flechas mueven el texto y la semilla.
    this.input.keyboard.disableGlobalCapture();
  }

  /** El acto dos o el tres de nuevo, si se perdió. Da siempre lo mismo: se guarda y se juega el mismo. */
  elDeNuevo() {
    return otraVez(this.mundo, this.mundo.semilla + 1);
  }

  /** Guarda la partida en curso. Si se perdió, borra la guardada; si se ganó en Expansión, queda para seguir; si perdió el acto dos o el tres, queda para intentarlo de nuevo. `avisar`: lo pidió la persona. */
  async guardarAhora(avisar = false) {
    if (!this.mundo.tiempo) return; // todavía no se jugó nada
    if (this.mundo.prueba) return avisar ? this.interfaz.avisar('Es una partida de prueba: no se guarda') : undefined;
    this.sinGuardar = 0;
    try {
      const proximo = this.elDeNuevo();
      marcar('carteles');
      await (terminada(this.mundo) && !gano(this.mundo) && !proximo ? borrar(this.mundo) : guardar(proximo ?? this.mundo));
      if (avisar) this.interfaz.avisar('Partida guardada. La encontrás en "Mis partidas".', true);
    } catch {
      this.interfaz.avisar('No se pudo guardar la partida en este navegador');
    }
  }

  /** Después de ganar: el mismo mundo, con sol. */
  seguirConSol() {
    amanecer(this.mundo);
    this.mostrarMapa();
    this.velocidad = 1;
    if (this.mundo.episodio === 3) this.interfaz.noticia('La noche quedó en paz', 'De acá ya no sale nada que lastime. Las islas son tuyas.');
    else this.interfaz.noticia('Volvió el sol', 'Ya no queda oscuridad ni nada que salga de ella. Construí donde quieras y buscá lo que te faltó encontrar.');
    if (this.mundo.episodio === 2) this.interfaz.hablar('El héroe', '¿Sentís eso? Lo que me guardé por las dudas… está temblando. Las piezas quieren prenderse. Ahí al lado hay un buen lugar para armarlo: cuando estés listo, llevame.');
    else if (this.mundo.salida) this.interfaz.hablar('El héroe', 'Se abrió otro portal, acá al lado. Del otro lado no hay sol… Es de donde salió todo esto: el final de la oscuridad. Cuando estés listo, llevame.');
    this.guardarAhora();
  }

  recibirALaNoche() {
    this.interfaz.noticia(`Acto 3: ${ISLAS.nombre}`, 'Es el último acto. Tres islas en el vacío, y en cada una un pozo de donde sale la oscuridad. Sellalos de a uno: cada pozo sellado tiende el puente al que sigue. Trajiste lo que aprendieron tus construcciones; la base se empieza de cero.');
    this.interfaz.hablar('El héroe', NOCHE_DICE.llega);
    this.interfaz.noticia('El héroe lleva su propia luz', 'Con lo que le dejó la reliquia, lo oscuro ya no lo debilita y le gasta la mitad de ki. Pero solo lo recupera en tu luz: llevale faroles cerca.');
    if (this.mundo.viene) this.interfaz.noticia('El final cambió', 'Los actos tres y cuatro ahora son uno solo, más corto. Tu héroe conserva todo: los pozos ya están sellados, y tenés cinco minutos y materiales de sobra para armar la base.');
  }

  recibirAlFinal() {
    this.interfaz.noticia('Episodio 2: El final de la oscuridad', 'Lo que hace parpadear al sol está al fondo. Hay un solo camino, y lo cierran portones de hierro: cada hoguera que prendés abre el siguiente. Trajiste lo que aprendieron tus construcciones; la base se empieza de cero.');
    this.interfaz.hablar('El héroe', 'Así que es acá. De acá salió todo. Ella no era la oscuridad: cuidando el sol, la tenía a raya. Cuando cerró los ojos, esto quedó suelto. No hay para dónde ir más que para adelante: ganamos un tramo, lo llenamos de luz, y recién ahí seguimos. Esta vez no venimos con las manos vacías.');
  }

  /** Guarda este mundo y busca dónde poner el próximo. Si no hay lugar avisa y no devuelve nada. */
  async guardarYBuscarLugar() {
    if (this.mundo.prueba) return 0; // no ocupa ninguno
    await this.guardarAhora();
    const ocupados = new Set((await cargarTodas().catch(() => [])).filter((g) => modoGuardado(g.estado) === 'expansion').map((g) => g.estado.lugar));
    const lugar = Array.from({ length: LUGARES }, (_, i) => i).find((i) => !ocupados.has(i));
    if (lugar === undefined) this.interfaz.avisar('Necesitás un lugar libre: borrá una partida de Expansión en "Mis partidas"');
    return lugar;
  }

  /** Arma el Faro con lo que el héroe se guardó, y empieza el acto 3 en otro lugar de guardado. */
  async encenderFaro() {
    const viejo = this.mundo;
    const lugar = await this.guardarYBuscarLugar();
    if (lugar === undefined) return;
    recordar('faro');
    this.empezar({ guardada: Object.assign(cruzarALaNoche(equipaje(viejo), Date.now() % 1e9, viejo), { lugar, nombre: viejo.nombre, prueba: viejo.prueba }) });
    this.cameras.main.fadeIn(2600, 255, 236, 190);
  }

  /** Perdió el acto dos o el tres: a intentarlo otra vez, con el mismo héroe. */
  otraVez() {
    this.empezar({ guardada: this.elDeNuevo(), repite: true });
    this.cameras.main.fadeIn(1800, 20, 6, 34);
  }

  /** Cruza al episodio 2 en otro lugar de guardado: este mundo queda como está. */
  async cruzarAlFinal() {
    const viejo = this.mundo;
    const lugar = await this.guardarYBuscarLugar();
    if (lugar === undefined) return;
    this.usar(Object.assign(cruzarAlFinal(viejo, Date.now() % 1e9), { lugar, nombre: viejo.nombre, prueba: viejo.prueba }));
    this.vestir(this.mundo);
    this.cameras.main.fadeIn(2200, 20, 6, 34);
    this.comienzo.mostrar(2, () => this.reglasDelActo(() => this.recibirAlFinal()));
    this.guardarAhora();
  }

  usar(estado) {
    ensayar(Boolean(estado.prueba));
    if (estado.prueba && !estado.desarrollo) prepararDesarrollo(Object.assign(estado, { desarrollo: { ...this.mundo?.desarrollo } })); // cruzó a otro acto: sigue lo que tenía prendido
    if (estado.desarrollo?.todo) { comprarTodo(); delete estado.desarrollo.todo; }
    this.soltando = null;
    this.guia.olvidar();
    document.getElementById('ver-historia').hidden = estado.modo !== 'expansion';
    this.vida = new Vida();
    if (gano(estado)) amanecer(estado); // la cerró después de ganar
    loDeDespues(estado);
    actualizarCaminos(estado);
    const canje = cambiarSobrante(estado);
    const porFragmentos = cambiarFragmentos(estado);
    estado.suelo ??= [];
    reforzarMuros(estado);
    estado.caidos ??= [];
    if (estado.cueva?.mapa) estado.cueva.mapa.caidos ??= [];
    actualizarRitmo(estado);
    const cristal = migrarArbol(estado);
    const porMejoras = actualizarMejoras(estado); // antes de adaptar las puertas: devuelve el cristal que se había puesto en ellas
    adaptarPuertas(estado);
    actualizarMisiones(estado);
    estado.reglas = 7;
    const sinTrabas = !estado.abiertas; // guardada de antes de que las hogueras abrieran torres
    abrirTorres(estado);
    if (estado.heroe) {
      actualizarEquipo(estado);
      actualizarPoderes(estado);
    }
    if (estado.heroe && !estado.mascota) agregarMascota(estado); // partidas guardadas antes de que existiera
    if (estado.heroe && !estado.mision && estado.modo === 'expansion') agregarMisiones(estado);
    const piezas = ponerPartes(estado);
    this.mundo = estado;
    this.sinGuardar = 0;
    this.ganadas = 0;
    this.minan = 0;
    this.interfaz.premios.cerrar();
    this.interfaz.reiniciar();
    this.interfaz.ocultar(false);
    this.vieneDeCueva = false;
    if (canje + porFragmentos) {
      perfil.brasas += canje + porFragmentos;
      guardarPerfil();
    }
    document.getElementById('noticias').replaceChildren();
    if (sinTrabas && estado.equipo.some((t) => trabada(estado, t))) this.interfaz.noticia('Ahora los candados se abren avivando el Núcleo', 'Lo que tiene candado se abre de a un lugar, en orden, avivando el Núcleo. Encender hogueras ya no abre nada. Lo que ya habías construido sigue abierto.');
    if (canje) this.interfaz.noticia('Tenías recursos de más', `Ahora hay un límite de almacenamiento. Lo que no entraba se cambió por ${canje} brasas para la tienda.`);
    if (porFragmentos) this.interfaz.noticia('Las torres ahora se templan en la tienda', `Cada torre tiene cinco grados que quedan para siempre. Tus fragmentos y lo que ya habías mutado se cambiaron por ${porFragmentos} brasas.`);
    if (perfil.devueltas) {
      this.interfaz.noticia('Las torres mutan de verdad', `Los grados que ya tenían quedan, y ahora se pagan solo con brasas. Te devolvimos las ${perfil.devueltas} piedras de meteoro que habías puesto: con ellas cada torre puede mutar una vez y ganar algo que no tiene ninguna otra. Miralo en Mi equipo ({tienda}).`);
      delete perfil.devueltas;
      guardarPerfil();
    }
    if (porMejoras) this.interfaz.noticia('Cada construcción tiene sus mejoras', `Las torres, cadencia y alcance; las minas, veta doble y precio. Te devolvimos ${porMejoras} de cristal de las que ya no van.`);
    if (piezas) this.interfaz.noticia('El héroe se guardó algo raro', `En la cueva del dragón había tres piezas de un aparato roto${estado.heroe.armador ? ', y en el foso, el aparato donde encajan' : ''}. No sabe para qué sirven, pero las guarda por las dudas: se ven en su ventana ({equipo}).`);
    if (cristal) this.interfaz.noticia('Árbol de mejoras nuevo', `Ahora tiene tres ramas y se arma a tu gusto. Te devolvimos ${cristal} de cristal de las mejoras anteriores: abrilo con la {mejoras} y volvé a elegir.`);
    this.mostrarMapa();
  }

  /** Arma en pantalla el mapa donde está pasando la partida: el mundo, o la cueva si el héroe está adentro. */
  mostrarMapa() {
    const estado = this.estado = activo(this.mundo);
    document.body.classList.toggle('en-cueva', this.enCueva);
    this.ponerObras();
    const LADO = estado.lado * CASILLA;
    this.suelo.armar(estado);
    this.capas.ambiente.armar(estado);
    this.capas.oscuridad.armar(estado);
    this.minimapa.armar(estado);
    this.rotulos.limpiar();
    this.interfaz.alternarArbol(false);
    this.interfaz.personaje.alternar(false);
    this.efectos.limpiar();
    this.obra = null;
    this.vendiendo = false;
    this.elegida = null;
    this.cursor = null;
    this.camaraLibre = false; // true cuando la persona movió la cámara por su cuenta: deja de seguir al héroe
    this.rumbo = '';
    const cam = this.cameras.main;
    const margen = this.enCueva ? 0 : 300; // en la cueva el bosque llega hasta el borde: no se tiene que ver dónde termina
    cam.setBounds(-margen, -margen, LADO + margen * 2, LADO + margen * 2);
    const centro = this.enCueva || this.vieneDeCueva ? estado.heroe : estado.nucleo;
    this.vieneDeCueva = this.enCueva;
    cam.setZoom(Math.max(1, this.zoomMinimo)).centerOn(medio(centro.x), medio(centro.y));
    this.viaje.alternar(false);
    this.ojos.soltar();
    this.ponerCamara();
  }

  /** Hasta dónde se puede alejar. En la cueva, hasta que el bosque llena la pantalla: más allá no hay nada que mostrar. */
  get zoomMinimo() {
    const { width, height } = this.cameras.main;
    return this.enCueva ? Math.max(0.3, Math.max(width, height) / (this.estado.lado * CASILLA)) : 0.3;
  }

  ordenar(orden) {
    const r = ejecutar(this.estado, orden);
    if (r.texto) this.interfaz.avisar(r.texto, true);
    if (!r.ok) {
      this.interfaz.avisar(r.motivo);
      sonar('error');
    } else if (orden.tipo === 'construir') sonar(CONSTRUCCIONES[orden.que].luz ? 'farol' : 'obra');
    else sonar(SUENA[orden.tipo]);
    if (r.ok && orden.tipo === 'automatico' && !this.estado.heroe.auto) this.interfaz.explicarAMano(this.estado.heroe);
    return r.ok;
  }

  /** La carta que quedó en esa casilla. Flota bien arriba de la ruina: también vale tocarla ahí. */
  cartaEn(x, y) {
    return this.enCueva ? null : this.estado.hallazgos?.find((h) => h.sinLeer && h.x === x && y <= h.y && y >= h.y - 2);
  }

  /** La recoge el héroe: hay que tenerlo cerca. Se abre en el acto y queda en el libro. */
  leerCarta(h) {
    if (this.ocupada || this.interfaz.charlando) return;
    const quien = vivo(this.estado);
    if (!quien || distancia(quien, h) > ALCANZA_CARTA) { this.interfaz.avisar(quien ? 'Acercá al héroe para recoger la carta' : 'La carta la tiene que recoger el héroe'); return; }
    h.sinLeer = false;
    guardarCarta(this.estado);
    this.efectos.agregar('recogido', { x: h.x, y: h.y });
    if (this.enPrimera) this.mando.soltar();
    this.carta.abrir(this.estado, h.carta);
  }

  mirarA(x, y) {
    this.camaraLibre = true;
    this.cameras.main.centerOn(medio(x), medio(y));
  }

  /** Pasó por encima de una carta: se la lleva solo, sin que haya que tocarla. */
  pisarCartas() {
    const quien = vivo(this.estado);
    const h = quien && !this.enCueva && this.estado.hallazgos?.find((o) => o.sinLeer && distancia(quien, o) < PISA_CARTA);
    if (h) this.leerCarta(h);
  }

  recoger(x, y) {
    const r = ejecutar(this.estado, { tipo: 'recoger', x, y });
    if (!r.ok) {
      sonar('error');
      return this.interfaz.avisar(r.motivo);
    }
    sonar('hallazgo');
    this.efectos.agregar('recogido', { x, y });
    const texto = r.piedras ? `${r.texto} y ${r.piedras} piedra de meteoro` : r.texto;
    this.rotulos.decir(medio(x), medio(y) - 12, texto, { color: TINTA.meteorito, dura: 3.5, tam: 16 });
    if (this.enPrimera) this.interfaz.avisar(texto, true);
    if (r.brasas) this.ganadas += ganar(r.brasas, this.estado.dificultad);
    if (r.piedras) guardarPiedras(r.piedras);
  }

  /** El cartelito con el nombre y la vida de lo que está bajo el mouse. Mientras se elige dónde poner algo, no: taparía el lugar. */
  nombrarLoApuntado() {
    if (!this.quien.mouse || this.obra || this.vendiendo || this.invocando || this.apostando || this.soltando) return this.quien.ver(null);
    const p = this.cameras.main.getWorldPoint(this.input.activePointer.x, this.input.activePointer.y);
    this.quien.ver(loQueHay(this.estado, { x: p.x / CASILLA - 0.5, y: p.y / CASILLA - 0.5 }));
  }

  /** La pieza tirada que está bajo el mouse. De lejos se le da más margen, para que no cueste acertarle. */
  caidoBajoMouse(puntero = this.input.activePointer) {
    const cam = this.cameras.main;
    const p = cam.getWorldPoint(puntero.x, puntero.y);
    return caidoEn(this.estado, { x: p.x / CASILLA - 0.5, y: p.y / CASILLA - 0.5 }, Math.max(0.8, (TACTIL ? 34 : 22) / cam.zoom / CASILLA));
  }

  /** El guerrero que está bajo el mouse o el dedo. */
  guerreroBajoMouse(puntero) {
    const cam = this.cameras.main;
    const p = cam.getWorldPoint(puntero.x, puntero.y);
    return guerreroEn(this.estado, { x: p.x / CASILLA - 0.5, y: p.y / CASILLA - 0.5 });
  }

  /** El próximo toque dice dónde esperan los guerreros de esa torre. */
  /** Con la tecla: los del cuartel que está elegido. */
  apostarElegida() {
    const c = porId(this.estado, this.elegida);
    if (c && seLeMarca(c)) this.apostar(c.id);
    else this.interfaz.avisar('Primero tocá un cuartel, uno de sus guerreros o un siembraminas');
  }

  /** El próximo toque en el mapa suelta ahí esos monstruos (modo desarrollador). Con null, deja de hacerlo. */
  soltarMonstruos(cuales) {
    this.soltar();
    this.soltando = cuales;
    if (cuales) this.interfaz.avisar(`Tocá el mapa donde quieras que aparezcan.${TACTIL ? '' : ' Con clic derecho se cancela.'}`, true);
  }

  apostar(id) {
    this.apostando = id;
    const minas = CONSTRUCCIONES[porId(this.estado, id).tipo].siembra;
    this.interfaz.avisar((minas ? 'Tocá dónde van las minas, dentro del círculo de la torre. Tocando la torre, vuelve a sembrar a su alrededor.' : 'Tocá dónde tienen que esperar los guerreros, dentro del círculo de su torre. Tocando la torre, vuelven a rodearla.') + (TACTIL ? '' : ' Con clic derecho se cancela.'), true);
  }

  agarrar({ id, x, y, pieza }) {
    const r = ejecutar(this.estado, { tipo: 'agarrar', id });
    if (!r.ok) {
      sonar('error');
      return this.interfaz.avisar(r.motivo);
    }
    sonar('bolsa');
    this.efectos.agregar('recogido', { x, y });
    const { nombre, color } = HEROE.magias[magiaDe(pieza)];
    this.rotulos.decir(medio(x), medio(y) - 38, nombrePieza(pieza), { color: '#fff3d6', dura: 2.8, tam: 18 });
    this.rotulos.decir(medio(x), medio(y) - 20, nombre, { color, dura: 2.8, tam: 15 });
    if (r.nota) this.rotulos.decir(medio(x), medio(y) - 4, r.nota, { color: '#c9c3b2', dura: 2.8, tam: 12 });
    if (this.enPrimera) this.interfaz.avisar(`${nombrePieza(pieza)} (${nombre})${r.nota && `. ${r.nota}`}`, true);
  }

  elegirObra(que) {
    if (trabada(this.estado, que)) {
      sonar('error');
      return this.interfaz.avisar(cuandoSeAbre(this.estado, que));
    }
    sonar('elegir');
    this.obra = this.obra === que ? null : que;
    this.vendiendo = false;
    this.elegida = null;
  }

  /** Modo vender: cada clic, o arrastrar por encima, vende. */
  alternarVenta() {
    const vender = !this.vendiendo;
    this.soltar();
    this.vendiendo = vender;
    sonar('elegir');
  }

  venderEn({ x, y }, avisar) {
    const c = construccionEn(this.estado, x, y);
    if (!c || (!avisar && !devolucion(this.estado, c))) return;
    const vuelve = Object.entries(devolucion(this.estado, c) ?? {}).filter(([, n]) => n).map(([r, n]) => `+${n} ${r}`);
    if (!this.ordenar({ tipo: 'demoler', id: c.id })) return;
    this.rotulos.decir(medio(x), medio(y) - 10, vuelve.join(', '), { dura: 1.6, tam: 13 });
  }

  cambiarVelocidad(v) {
    if (v) this.ultimaVelocidad = v;
    this.velocidad = v;
  }

  /** Muestra un punto del mapa; la cámara vuelve con el héroe cuando camina. */
  mirar({ x, y }) {
    this.camaraLibre = true;
    this.cameras.main.pan(medio(x), medio(y), 500, 'Sine.easeInOut', true);
  }

  /** Acerca la cámara a un punto y lo deja a esa altura de la pantalla. Devuelve cómo volver a donde estaba. */
  enfocar({ x, y }, altura) {
    const cam = this.cameras.main;
    const { zoom, midPoint: { x: antesX, y: antesY } } = cam;
    this.soltar();
    this.arrastre = null;
    const cerca = Math.max(zoom, 1.3);
    cam.pan(medio(x), medio(y) + (cam.height / 2 - altura) / cerca, 700, 'Sine.easeInOut', true);
    cam.zoomTo(cerca, 700, 'Sine.easeInOut', true);
    return () => {
      cam.zoomTo(zoom, 500, 'Sine.easeInOut', true);
      cam.pan(antesX, antesY, 500, 'Sine.easeInOut', true);
    };
  }

  /** Lleva la cámara a la próxima construcción que tiene una habilidad por elegir. */
  irAPendiente() {
    const c = esperan(this.estado)[0] ?? this.estado.construcciones.find((o) => !o.como && o.progreso.pendientes.length);
    if (!c) return;
    this.obra = null;
    this.elegida = c.id;
    this.cameras.main.pan(medio(c.x), medio(c.y), 300, 'Sine.easeInOut', true);
  }

  casillaBajo(puntero) {
    const p = this.cameras.main.getWorldPoint(puntero.x, puntero.y);
    return { x: Math.floor(p.x / CASILLA), y: Math.floor(p.y / CASILLA) };
  }

  /** ¿Tiene algo en la mano: una obra, la venta, un poder por tirar? El clic derecho lo suelta. */
  get conAlgo() {
    return Boolean(this.obra || this.vendiendo || this.invocando || this.soltando || this.apostando);
  }

  prepararMouse() {
    this.llamados = new Llamados(this);
    this.input.mouse.disableContextMenu();
    this.input.addPointer(1); // el segundo dedo
    this.input.on('pointerdown', (p) => {
      if (this.ocupada || this.enPrimera) return;
      if (p.leftButtonDown() && this.tirarBomba(this.casillaBajo(p))) return;
      this.arrastre = { x: p.x, y: p.y, movio: false, mueve: !(this.obra || this.vendiendo) || !p.leftButtonDown() };
      this.llamados.cerrar();
      if (p.wasTouch && !this.conAlgo) this.llamados.apoyar(p, this.casillaBajo(p), this.arrastre); // con el dedo, dejarlo apoyado
      if (this.vendiendo && p.leftButtonDown()) this.venderEn(this.casillaBajo(p), true);
      if (this.obra && p.leftButtonDown()) this.construirEn(this.casillaBajo(p), true);
    });
    this.input.on('pointermove', (p) => {
      if (this.enPrimera || this.pellizcar()) return;
      this.cursor = this.casillaBajo(p);
      if (!p.isDown || !this.arrastre) return;
      if (!this.arrastre.mueve) {
        if (this.vendiendo) this.venderEn(this.cursor, false);
        else if (this.obra) this.construirEn(this.cursor, false);
        return;
      }
      if (!this.arrastre.movio && Math.hypot(p.x - this.arrastre.x, p.y - this.arrastre.y) < 6) return;
      this.arrastre.movio = true;
      this.camaraLibre = true;
      const cam = this.cameras.main;
      cam.scrollX -= (p.x - p.prevPosition.x) / cam.zoom;
      cam.scrollY -= (p.y - p.prevPosition.y) / cam.zoom;
    });
    this.input.on('pointerup', (p) => {
      const a = this.arrastre;
      this.arrastre = null;
      if (!a || a.movio || !a.mueve) return;
      if (p.rightButtonReleased()) return this.conAlgo ? this.soltar() : this.llamados.abrir(p, this.casillaBajo(p));
      const { x, y } = this.casillaBajo(p);
      if (this.invocando) { // eligiendo dónde cae un poder de dios
        return this.invocarEn({ x, y });
      }
      if (this.soltando) return void soltarMonstruos(this.mundo, { ...this.soltando, x, y });
      if (this.apostando) { // eligiendo dónde esperan los guerreros de un cuartel
        if (this.ordenar({ tipo: 'reunir', id: this.apostando, x, y })) this.apostando = null;
        return;
      }
      const caido = this.caidoBajoMouse(p);
      if (caido && (alcanzaCaido(this.estado, caido) || !construccionEn(this.estado, x, y))) this.agarrar(caido);
      else if (meteoritoEn(this.estado, x, y)) this.recoger(x, y);
      else if (this.estado.altar?.x === x && this.estado.altar.y === y) this.interfaz.imbuir.alternar(true);
      else if (this.cartaEn(x, y)) this.leerCarta(this.cartaEn(x, y));
      else {
        const guerrero = this.guerreroBajoMouse(p);
        this.elegida = guerrero?.de ?? construccionEn(this.estado, x, y)?.id ?? null;
        if (guerrero) this.apostar(guerrero.de);
      }
    });
    this.input.on('wheel', (p, sobre, dx, dy) => {
      if (!this.enPrimera) this.acercar(dy > 0 ? 0.88 : 1.14);
    });
  }

  /** El toque que elige dónde cae un poder del Núcleo, o dónde va el altar. */
  invocarEn({ x, y }) {
    const altar = this.invocando === 'altar';
    if (!this.ordenar(altar ? { tipo: 'ponerAltar', x, y } : { tipo: 'invocar', id: this.invocando, x, y })) return;
    this.invocando = null;
    if (altar) this.interfaz.noticia('El altar está puesto', 'Tocalo para imbuir un arma. También se llega desde la ventana del héroe ({equipo}).');
  }

  acercar(factor) {
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(cam.zoom * factor, this.zoomMinimo, Math.max(2, this.zoomMinimo)));
  }

  /** Dos dedos acercan o alejan. Devuelve si lo está haciendo. */
  pellizcar() {
    const { pointer1: a, pointer2: b } = this.input;
    if (!a.isDown || !b.isDown) { this.separados = 0; return false; }
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (this.separados) this.acercar(d / this.separados);
    this.separados = d;
    this.arrastre = null;
    this.camaraLibre = true;
    return true;
  }

  accionTactil(que, apretado) {
    const { mando } = this;
    if (!mando.jugando) return;
    if (que === 'poder') { if (apretado) this.ordenar({ tipo: 'siguientePoder' }); }
    else if (que === 'saltar') { if (apretado) ejecutar(this.estado, { tipo: 'saltar' }); }
    else if (apretado) mando.actuar();
    else mando.ataca = false;
  }

  /** Hacia dónde camina, con las letras o con la palanca: [derecha, abajo]. */
  get paso() {
    const { tactil } = this;
    if (tactil.rumbo[0] || tactil.rumbo[1]) return tactil.rumbo;
    return [apretada('derecha') - apretada('izquierda'), apretada('abajo') - apretada('arriba')];
  }

  // Al arrastrar se construye en fila y sin avisar por cada casilla inválida.
  construirEn(tocada, avisar) {
    const { x, y } = dondeVa(this.estado, this.obra, tocada.x, tocada.y); // una mina tocada sobre el bosque va sola al costado
    // Arrastrando solo se reemplazan muros: así no se cambian torres sin querer.
    if (!avisar && reemplaza(this.estado, this.obra, x, y) && CONSTRUCCIONES[this.obra].familia !== 'muro') return;
    if (!avisar && impedimento(this.estado, this.obra, x, y)) return;
    this.ordenar({ tipo: 'construir', que: this.obra, x, y });
  }

  soltar() {
    this.apostando = this.invocando = this.soltando = null;
    this.obra = null;
    this.vendiendo = false;
    this.elegida = null;
  }

  prepararTeclado() {
    this.teclas = this.input.keyboard.addKeys('UP,LEFT,DOWN,RIGHT');
    this.input.keyboard.addCapture('SPACE,TAB');
    this.input.keyboard.on('keydown', (ev) => {
      if (this.ocupada || ev.repeat) return;
      const tecla = ev.key.toLowerCase();
      const accion = accionDe(tecla); // qué hace esa tecla: se puede cambiar desde el menú (controles.js)
      // El combo secreto: dos toques seguidos de "arriba" dejan lista una bomba de luz, y el clic que sigue la tira.
      if (accion === 'arriba') { const ahora = performance.now(); if (ahora - this.toqueArriba < 320) this.bombaHasta = ahora + 1600; this.toqueArriba = ahora; }
      if (this.interfaz.esencias.tecla(tecla)) return;
      const obra = /^\d$/.test(tecla) && this.obras[(Number(tecla) + 9) % 10]; // 1 a 9 y después el 0
      if (obra) this.elegirObra(obra);
      else if (tecla === 'escape') {
        this.soltar();
        this.interfaz.soloUna();
      } else if (tecla === 'tab' && this.enPrimera) this.tomarMouse();
      else if (accion === 'pausa') this.enPrimera ? this.pausarConOjos() : this.cambiarVelocidad(this.velocidad ? 0 : this.ultimaVelocidad ?? 1);
      else if (this.espiritu && (accion === 'volar' || accion === 'viajar')) this.interfaz.avisar('Fuera del cuerpo no se puede: volvé con la {pausa}');
      else if (accion === 'adelantar') this.estado.modo === 'expansion' ? this.interfaz.avivar.pedir() : this.ordenar({ tipo: 'adelantar' });
      else if (accion === 'reparar' && !this.enCueva) this.ordenar({ tipo: 'repararTodo' });
      else if (accion === 'ocultar') this.interfaz.ocultar();
      else if (accion === 'historia') this.verHistoria();
      else if (accion === 'tienda') this.verTienda();
      else if (accion === 'equipo') this.interfaz.personaje.alternar();
      else if (accion === 'ascua') this.ordenar({ tipo: 'ascua' });
      else if (accion === 'poderes') this.interfaz.poderes.alternar();
      else if (accion === 'esencias') this.interfaz.esencias.alternar();
      else if (accion === 'automatico' && vivo(this.estado)) this.ordenar({ tipo: 'automatico' });
      else if (this.enCueva && ['vender', 'mejoras', 'sugerida', 'reparar', 'viajar'].includes(accion)) this.interfaz.avisar('En la cueva el héroe está solo');
      else if (accion === 'vender') this.alternarVenta();
      else if (accion === 'guerreros') this.apostarElegida();
      else if (accion === 'mejoras') this.interfaz.alternarArbol();
      else if (accion === 'sugerida') this.interfaz.alternarArbol(true);
      else if (accion === 'camara') this.cambiarCamara();
      else if (accion === 'viajar') this.viaje.alternar();
      else if (accion === 'volar') this.ordenar({ tipo: 'volar' });
      else if (accion?.startsWith('poder')) {
        const poder = this.estado.heroe && poderesDe(this.estado.heroe)[Number(accion.slice(5)) - 1]; // el primero que eligió, el segundo...
        if (poder && this.espiritu) this.poderDesdeAfuera(poder);
        else if (poder && vivo(this.estado)) this.ordenar({ tipo: 'poder', id: poder });
      }
    });
  }

  /**
   * La pausa con sus ojos. Una vez: todo queda quieto. Al segundo, te saca del cuerpo: volás suelto, mirás y construís, sin poder
   * lastimar a nadie. Otra vez: te arrastra de vuelta y el juego sigue. Si se toca antes de salir, es una pausa corta y nada más.
   */
  pausarConOjos() {
    if (!this.mando.jugando) return;
    const e = this.espiritu;
    if (!e) { const { x, y, alto } = this.ojos.aca; this.espiritu = { x, z: y, alto, fase: 'espera', t: 0, cuerpo: { x, z: y, alto } }; }
    else if (e.fase === 'espera') this.espiritu = null;
    else if (e.fase !== 'vuelve') Object.assign(e, { fase: 'vuelve', t: 0, desde: { x: e.x, z: e.z, alto: e.alto } });
  }

  /** Fuera del cuerpo, un poder sale ya desde donde se está y hacia donde se mira, aunque todo esté quieto. Sin `id`, el primero que esté listo. */
  poderDesdeAfuera(id = poderAMano(this.estado)) {
    const e = this.espiritu;
    if (e.fase !== 'libre') return;
    const eventos = [];
    const r = id ? lanzarDesde(this.estado, id, { x: e.x, y: e.z, angulo: this.mando.mira.giro }, eventos) : { ok: false, motivo: 'Todos sus poderes se están recargando: vuelven cuando el tiempo corra' };
    if (!r.ok) { this.interfaz.avisar(r.motivo); sonar('error'); return; }
    this.efectos.recibir(eventos);
    this.ojos.recibir(eventos);
    sonarEventos(eventos, this.estado, this.oido());
  }

  /** Un cuadro fuera del cuerpo: espera, sale, anda suelto o vuelve. */
  vagar(segundos) {
    const e = this.espiritu;
    e.segundos = segundos; // lo que tarda este cuadro: afuera el mundo está quieto, pero lo que uno mismo tira se tiene que ver
    const { giro, alto } = this.mando.mira;
    const entre = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, alto: a.alto + (b.alto - a.alto) * k });
    const suave = (k) => k * k * (3 - 2 * k);
    e.t += segundos;
    if (e.fase === 'espera') { if (e.t >= FUERA.espera) Object.assign(e, { fase: 'sale', t: 0 }); return; }
    if (e.fase === 'sale') { // se despega hacia atrás y arriba, mirando a su propio cuerpo quieto
      const afuera = { x: e.cuerpo.x - Math.cos(giro) * FUERA.atras, z: e.cuerpo.z - Math.sin(giro) * FUERA.atras, alto: e.cuerpo.alto + FUERA.arriba };
      Object.assign(e, entre(e.cuerpo, afuera, suave(Math.min(1, e.t / FUERA.sale))));
      if (e.t >= FUERA.sale) e.fase = 'libre';
      return;
    }
    if (e.fase === 'vuelve') {
      Object.assign(e, entre(e.desde, e.cuerpo, suave(Math.min(1, e.t / FUERA.vuelve))));
      if (e.t >= FUERA.vuelve) this.espiritu = null;
      return;
    }
    // Suelto: va hacia donde mira, también para arriba y para abajo. No se aleja demasiado del cuerpo ni atraviesa el piso.
    const [lado, frente] = [this.paso[0], -this.paso[1]];
    const plano = Math.cos(alto);
    const v = FUERA.velocidad * segundos;
    e.x += (Math.cos(giro) * plano * frente - Math.sin(giro) * lado) * v;
    e.z += (Math.sin(giro) * plano * frente + Math.cos(giro) * lado) * v;
    e.alto += Math.sin(alto) * frente * v;
    const lejos = Math.hypot(e.x - e.cuerpo.x, e.z - e.cuerpo.z);
    if (lejos > FUERA.lejos) { e.x = e.cuerpo.x + ((e.x - e.cuerpo.x) / lejos) * FUERA.lejos; e.z = e.cuerpo.z + ((e.z - e.cuerpo.z) / lejos) * FUERA.lejos; }
    const piso = this.ojos.terreno.piso(e.x, e.z);
    e.alto = Math.max(piso + 0.5, Math.min(piso + FUERA.techo, e.alto));
  }

  /** Tab en primera persona: suelta el mouse para usar los botones, y abre la construcción a la que apunta. */
  tomarMouse() {
    if (!this.mando.jugando) return this.mando.agarrar();
    const p = this.mando.apuntada();
    this.mando.soltar();
    this.elegida = (p && construccionEn(this.estado, p.x, p.y)?.id) ?? null;
  }

  moverCamara(segundos) {
    if (this.ocupada) return;
    const t = this.teclas;
    const cam = this.cameras.main;
    const v = (VELOCIDAD_CAMARA * segundos) / cam.zoom;
    const h = vivo(this.estado);
    const letras = this.paso;
    const flechas = [t.RIGHT.isDown - t.LEFT.isDown, t.DOWN.isDown - t.UP.isDown];
    // Con héroe, WASD lo mueve a él y la cámara lo sigue. Sin héroe, WASD mueve la cámara como las flechas.
    const [cx, cy] = h ? flechas : [Math.sign(flechas[0] + letras[0]), Math.sign(flechas[1] + letras[1])];
    if (cx || cy) this.camaraLibre = true;
    cam.scrollX += v * cx;
    cam.scrollY += v * cy;
    if (!h) return;
    if (`${letras}` !== this.rumbo) {
      this.rumbo = `${letras}`;
      ejecutar(this.estado, { tipo: 'mover', dx: letras[0], dy: letras[1] });
    }
    if (letras[0] || letras[1]) this.camaraLibre = false;
    if (this.camaraLibre) return;
    const f = Math.min(1, segundos * 6);
    cam.centerOn(cam.midPoint.x + (medio(h.x) - cam.midPoint.x) * f, cam.midPoint.y + (medio(h.y) - cam.midPoint.y) * f);
  }

  simular(segundos) {
    marcar('cámara');
    const eventos = avanzar(this.mundo, segundos);
    sostener(this.mundo);
    marcar('reglas');
    if (eventos.length) this.loUltimo = eventos;
    if (!this.mundo.prueba) anotar(this.mundo, eventos);
    // Entró a la cueva o salió: lo que pasó antes fue en el otro mapa y acá no se dibuja.
    const cambio = activo(this.mundo) !== this.estado;
    if (cambio) {
      this.mostrarMapa();
      this.cameras.main.fadeIn(900, 5, 7, 13);
      this.guardarAhora();
    }
    const { estado } = this;
    if (this.conCuento) this.pisarCartas();
    this.efectos.recibir(cambio ? eventos.filter((e) => ['entraCueva', 'saleCueva'].includes(e.tipo)) : eventos);
    if (this.enPrimera) {
      this.ojos.recibir(eventos);
      this.mando.recibir(eventos);
    }
    this.alarmas.recibir(eventos, estado);
    this.guia.recibir(eventos);
    marcar('efectos');
    sonarEventos(eventos, estado, this.oido());
    if (eventos.some((e) => e.tipo === 'bombaAprendida')) {
      // Se aprende en la cueva del acto uno. El que llega a otro acto sin ella la recibe callado, si ya la conoció en otra partida.
      if (this.estado.episodio > 1 && perfil.conBomba) this.estado.heroe.bombas.contada = true;
      anotarBomba();
    }
    ambientar(segundos, estado);
    vocear(segundos, estado, this.oido());
    marcar('sonido');
    const contar = () => { this.interfaz.contar(eventos, estado); this.premiar(eventos); };
    // Pueden venir varias juntas: si encendió una hoguera antes de encontrar a la zorra, al encontrarla se cumplen las dos misiones. Se muestran una atrás de la otra.
    const vueltas = [...new Set(eventos.map((e) => vueltaDe(e, estado)).filter(Boolean))];
    const seguir = () => (vueltas.length ? this.detenerse(vueltas.shift(), seguir) : contar());
    seguir();
    let kiVuelto = 0;
    for (const e of eventos) {
      if (e.tipo === 'nucleoFuerte' && !this.enPrimera) { // el estallido llega recién después de cargarse
        this.time.delayedCall(800, () => this.cameras.main.shake(420, 0.004));
        this.rotulos.decir(medio(e.x), medio(e.y) - 46, 'El Núcleo desborda de calor', { color: TINTA.hallazgo, dura: 5, tam: 18 });
      } else if (e.tipo === 'piedraRota') this.rotulos.decir(medio(e.x), medio(e.y) - 14, e.texto, { color: TINTA.meteorito, dura: 5, tam: 16 });
      else if (e.tipo === 'botin') { this.mostrarBotin(e); kiVuelto += e.ki ?? 0; }
      else if (e.tipo === 'cofreMagico') this.rotulos.decir(medio(e.x), medio(e.y) - 26, e.texto, { color: TINTA.magia, dura: 4, tam: 19 });
      else if (e.tipo === 'bolsa') this.efectos.agregar('recogido', e);
      else if (e.tipo === 'nivel') this.mostrarNivel(e);
    }
    const llega = eventos.find((e) => e.tipo === 'anteElPortal');
    if (llega) this.anteElPortal(llega.ya);
    for (const e of eventos) if (e.tipo === 'animo') this.rotulos.decir(medio(e.x), medio(e.y) - 46, '¡Más fuerza!', { color: TINTA.brasas, dura: 2.2, tam: 18 });
    // Si subió varios niveles de golpe, se anuncia uno solo: la evolución, o el último nivel.
    const subidas = eventos.filter((e) => e.tipo === 'nivelHeroe');
    const subida = subidas.findLast((e) => e.evolucion) ?? subidas.at(-1);
    if (subida) this.rotulos.decir(medio(subida.x), medio(subida.y) - 34, subida.evolucion ?? `Nivel ${subida.nivel}`, { color: TINTA.brasas, dura: subida.evolucion ? 3 : 1.5, tam: subida.evolucion ? 20 : 15 });
    if (eventos.some((e) => e.tipo === 'despertar' || e.tipo === 'heroeCae' || e.tipo === 'oleadaPiedra' || e.tipo === 'hordaNucleo' || e.tipo === 'hordaSale' || e.tipo === 'tandaPiedra' || e.tipo === 'piedraRota' || ['puerta', 'rayoLlega', 'eternaRinde', 'eternaSeSuelta', 'eternaEncerrada', 'eternaDespierta', 'mano', 'manoGolpe', 'lluviaCae', 'eclipseCae', 'duenoSale', 'duenoPierde', 'duenoCae'].includes(e.tipo) || e.tipo === 'dragonDespierta' || e.tipo === 'dragonCae' || e.tipo === 'dragonVencido')) this.cameras.main.shake(500, 0.004);
    if (!this.enPrimera && eventos.some((e) => e.tipo === 'dios' && e.que === 'sol')) this.time.delayedCall(280, () => this.cameras.main.shake(650, 0.009)); // cuando el haz toca el piso
    if (!this.enPrimera) for (const e of eventos) if (e.tipo === 'impacto') this.cameras.main.shake(...(e.que === 'meteoro' ? [900, 0.014] : [350, 0.005]));
    if (eventos.some((e) => ['heroeCae', 'heroeVuelve', 'heroeLibre', 'heroeRenace'].includes(e.tipo))) {
      if (!this.enPrimera) this.cameras.main.shake(520, 0.009);
      this.rumbo = ''; // se vuelve a leer el teclado
      this.camaraLibre = eventos.some((e) => e.tipo === 'heroeCae');
    }
    if (kiVuelto) this.mostrarKi(kiVuelto);
    if (eventos.some((e) => e.tipo === 'golpe' && e.x === estado.nucleo.x && e.y === estado.nucleo.y)) this.cameras.main.shake(120, 0.003);
    this.sinGuardar += segundos;
    if (eventos.some((e) => e.tipo === 'fin')) {
      this.mando.soltar();
      this.guardarAhora();
      // Primero se lo ve irse al Dueño de la Noche, cerrarse la celda o apagarse Ella; después la lámina de haber ganado, y recién ahí el cartel.
      const lamina = laminaAlGanar(estado);
      const espera = eventos.some((e) => e.tipo === 'duenoCae' || e.tipo === 'eternaEncerrada') ? 5000 : lamina ? 2600 : 0;
      const cartel = () => this.interfaz.fin(estado);
      if (!espera) cartel();
      else {
        const seguir = () => {
          if (this.mundo !== estado || this.menu.abierto) return;
          if (this.interfaz.charlando) this.time.delayedCall(300, seguir); // las últimas palabras no se pisan
          else if (lamina && hayLamina(lamina)) this.detenerse(lamina, cartel);
          else cartel();
        };
        this.time.delayedCall(espera, seguir);
      }
    } else if (this.sinGuardar > AUTOGUARDADO) this.guardarAhora();
  }

  /** Subió de nivel: en Expansión sube todo su tipo, y se festeja sobre las que están a la vista. */
  mostrarNivel({ id, nivel }) {
    const { estado } = this;
    const c = porId(estado, id);
    if (!c) return;
    const { worldView: w } = this.cameras.main;
    const suyas = estado.construcciones.filter((o) => o.progreso === c.progreso && w.contains(medio(o.x), medio(o.y))).slice(0, 12);
    for (const o of suyas) if (o !== c) this.efectos.agregar('nivel', { x: o.x, y: o.y });
    for (const o of suyas.slice(0, 5)) this.rotulos.decir(medio(o.x), medio(o.y) - 24, `Nivel ${nivel}`, { color: TINTA.brasas, dura: 2.2, tam: 17 });
  }

  /** Desde dónde se escucha: el centro de lo que se ve, o los ojos del héroe. */
  oido() {
    if (this.enPrimera) return { x: this.estado.heroe.x, y: this.estado.heroe.y, alcance: 14 };
    const { worldView: w, zoom } = this.cameras.main;
    return { x: w.centerX / CASILLA, y: w.centerY / CASILLA, alcance: Math.max(1, w.width / CASILLA / 2), zoom }; // antes del primer cuadro la cámara todavía mide 0
  }

  /** El ki que le devolvieron los que remató, todo junto: cuánto, sobre él, y un brillo en su farol cuando llega la chispa. */
  mostrarKi(cuanto) {
    this.time.delayedCall(480, () => {
      const { heroe: h } = this.estado;
      if (!h) return;
      this.rotulos.decir(medio(h.x), medio(h.y) - 40, `+${cuanto} ki`, { color: '#8fd0ff', dura: 1.5, tam: 15 });
      this.interfaz.tablero.brillarKi();
    });
  }

  /** Lo que soltó un enemigo flota donde cayó. El equipo común no se nombra: su contorno ya se ve en el piso. */
  mostrarBotin({ que, x, y, texto, magica, ki }) {
    if (que === 'pieza' && !magica) return;
    const color = magica ? TINTA.magia : que === 'esencia' ? '#a6e58f' : TINTA.cristal;
    if (ki) this.efectos.agregar('kiVuelve', { x, y, a: this.estado.heroe });
    this.rotulos.decir(medio(x), medio(y) - (magica ? 30 : 16), texto, { color, dura: magica ? 3 : 1.4, tam: magica ? 16 : 12 });
  }

  // Las brasas no son de la partida: van al perfil, que queda entre partidas.
  premiar(eventos) {
    const { estado } = this;
    if (estado.modo === 'asedio' && !estado.episodio && eventos.some((e) => e.tipo === 'dia') && estado.noche - 1 > perfil.record) {
      perfil.record = estado.noche - 1;
      guardarPerfil();
    }
    if (gano(estado) && !perfil.gano) {
      perfil.gano = true; // desde ahora puede empezar el episodio 2 desde el menú
      guardarPerfil();
    }
    if (estado.episodio !== 2 && eventos.some((e) => e.tipo === 'fin') && gano(estado)) recordar('ella');
    if (estado.episodio === 3 && estado.fase === 'victoria') for (const quien of ['magia', 'dueno']) recordar(quien);
    const base = brasasDe(eventos, estado);
    if (!base) return;
    const n = ganar(base, estado.dificultad);
    this.ganadas += n;
    const donde = this.enCueva ? estado.heroe : estado.nucleo;
    this.rotulos.decir(medio(donde.x), medio(donde.y) - 34, `+${n} brasas`, { color: TINTA.brasas, dura: 3, tam: 18 });
  }

  /** Cada tanto, sobre cada mina a la vista flota lo que sacó: así se ve cuánto rinde cada una. */
  mostrarMinado(segundos, ver) {
    if ((this.minan += segundos) < CADA_CUANTO_MINAN) return;
    this.minan = 0;
    const { estado } = this;
    for (const c of estado.construcciones) {
      if (!c.recurso || !ver(c.x, c.y) || !iluminada(estado, c.x, c.y)) continue;
      const rica = vetaDe(estado, c)?.queda > 0;
      const cantidad = atributos(c).produccion * (rica ? EXPANSION.vetaRica.factor : 1) * CADA_CUANTO_MINAN;
      this.rotulos.decir(medio(c.x), medio(c.y) - 18, `+${+cantidad.toFixed(1)}`, { color: TINTA[c.recurso], dura: 1.3, tam: 13 });
    }
  }

  /** Cuántos persiguen al héroe en la cueva; el dragón despierto vale por muchos. */
  /** Un error en medio de un cuadro frenaba el motor para siempre: la pantalla quedaba quieta. Ahora se avisa y el juego sigue. */
  update(tiempo, delta) {
    try {
      this.cuadro(tiempo, delta);
    } catch (error) {
      avisarFalla(error, this.enPrimera ? 'con los ojos del héroe' : 'en el mapa');
    }
  }

  cuadro(tiempo, delta) {
    marcar();
    // A oscuras el héroe cambia el clima: música más tensa, colores fríos y bordes que se cierran.
    const perdido = !this.menu.abierto && Boolean(vivo(this.estado)?.enSombra);
    document.body.classList.toggle('en-sombra', perdido);
    if (tiempo > (this.otraMusica ?? 0)) { // cuatro veces por segundo alcanza: la música lee la tensión cada 200 ms, y contar quién aprieta recorre a todos los enemigos
      this.otraMusica = tiempo + 250;
      const aprieta = this.menu.abierto ? 0 : apremio(this.estado);
      tensar(this.menu.abierto ? 0 : Math.max(perdido ? 0.5 + 0.5 * aprieta : aprieta, venganza(this.estado) ? (venganza(this.estado).tanda ? 0.8 : 0.5) : 0)); // a oscuras ya hay tensión, y sube con cada uno que lo sigue
      ponerTema(this.menu.abierto && !this.menu.alVolver ? 'portada' : gano(this.estado) ? 'amanecer' : situacion(this.estado));
    }
    apaciguar(this.leyendo);
    const enPausa = this.menu.abierto ? Boolean(this.menu.alVolver) : !this.velocidad || Boolean(this.espiritu) || (this.cruce.abierto && !this.cruce.como.parpadeo);
    alejarEnPausa(enPausa);
    const callado = (this.menu.abierto && !this.menu.alVolver) || document.hidden;
    this.paisaje.avanzar(delta / 1000, callado ? null : this.estado, callado ? null : { ...this.oido(), enPausa });
    marcar('fondo sonoro');
    const calentando = this.menu.abierto && this.calentar.falta;
    this.sys.setVisible(!this.menu.tapa || calentando); // la portada tapa todo: el motor tampoco tiene que dibujar el mapa detrás
    if ((this.menu.abierto && !(calentando && this.calentar.paso())) || this.cronica.abierta || this.carta.abierta) return;
    // Con una lámina puesta el juego no avanza, pero el mapa se sigue dibujando: cuando la lámina se quema, lo que asoma atrás es lo de ahora
    // y no el último cuadro de antes (un mapa a medio armar, sin el Núcleo ni el héroe).
    this.revelarBombas();
    const enLamina = this.comienzo.abierto || this.hito.abierto || this.cruce.abierto || this.revelacion.abierta;
    if (enLamina && this.enPrimera) return;
    const segundos = calentando ? 0 : Math.min(delta / 1000, 0.1);
    if (!enLamina && !calentando) this.guia.avanzar(this.mundo, this.interfaz.charlando ? 0 : segundos * (this.enPrimera ? 1 : this.velocidad));
    if (this.enPrimera) { this.quien.ver(null); return this.verConSusOjos(segundos, tiempo / 1000); }
    this.moverCamara(segundos);
    // La cámara se mueve con el héroe: lo que está bajo el mouse cambia aunque el mouse esté quieto.
    if (this.cursor) this.cursor = this.casillaBajo(this.input.activePointer);
    this.nombrarLoApuntado();
    const { worldView: w } = this.cameras.main;
    const [x0, y0, x1, y1] = [w.x / CASILLA - 2, w.y / CASILLA - 2, w.right / CASILLA + 1, w.bottom / CASILLA + 1];
    const ver = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const lejos = this.cameras.main.zoom < 0.62; // lo chiquito no se alcanza a ver: no se anima
    if (this.velocidad && !enLamina && !this.interfaz.premios.abierta && !this.interfaz.charlando) {
      this.simular(segundos * this.velocidad);
      this.mostrarMinado(segundos * this.velocidad, ver);
      if (!lejos) this.vivir(segundos);
    }
    this.efectos.avanzar(segundos * Math.max(1, this.velocidad));
    this.rotulos.avanzar(segundos);
    if (!porId(this.estado, this.elegida)) this.elegida = null;

    this.oscuridad += ((this.estado.fase === 'noche' ? 1 : 0) - this.oscuridad) * Math.min(1, segundos * 1.5);
    this.capas.sombra.setAlpha(this.oscuridad * 0.55);
    marcar('efectos');
    this.capas.oscuridad.avanzar(this.estado, segundos, this.oido());
    this.capas.dioses.avanzar(this.estado);
    marcar('oscuridad');
    this.suelo.mostrar({ x0, y0, x1, y1 });
    this.suelo.animar(tiempo / 1000, ver, lejos);
    this.capas.ambiente.avanzar(this.estado, segundos, ver);
    this.alarmas.avanzar(segundos, this.interfaz.hayPanel || this.ocupada ? null : w);
    this.minimapa.avanzar(segundos, w, this.alarmas.focos);
    marcar('suelo y mapita');
    dibujar(this.capas, this.estado, {
      reloj: tiempo / 1000,
      ver,
      vista: w,
      lejos,
      vida: this.vida.lista,
      mezcla: terminada(this.estado) ? 1 : this.mundo.sobrante / PASO,
      oscuridad: this.oscuridad,
      elegida: porId(this.estado, this.elegida),
      vistaPrevia: this.vistaPrevia(),
      dios: this.invocando && this.cursor ? { id: this.invocando, ...this.cursor, radio: DIOSES[this.invocando]?.radio ?? 0.7, ...(this.invocando === 'altar' && { mal: trabaAltar(this.estado, this.cursor), nucleo: this.estado.nucleo }) } : null,
      apuntado: TACTIL ? null : this.caidoBajoMouse(),
      venta: this.vendiendo && this.cursor ? construccionEn(this.estado, this.cursor.x, this.cursor.y) : null,
      efectos: this.efectos,
    });
    marcar('dibujar el mapa');
    if (calentando) return; // no hay partida que contar
    this.cuidarInterfaz(segundos);
    marcar('botones y carteles');
  }

  /** Rehacer los carteles en cada cuadro se llevaba mucho tiempo: con diez veces por segundo se ve igual. */
  cuidarInterfaz(segundos) {
    if ((this.faltaInterfaz = (this.faltaInterfaz ?? 0) - segundos) > 0) return;
    this.faltaInterfaz = CADA_CUANTO_INTERFAZ;
    this.interfaz.actualizar();
    this.desarrollo.actualizar();
  }

  /** Lo que pasa solo en cada zona. Se oye desde donde pasa, igual que el resto. */
  vivir(segundos) {
    const oido = this.oido();
    const nuevos = this.vida.avanzar(this.estado, segundos, { ...oido, radio: Math.min(LEJOS_VIVE, oido.alcance) });
    if (this.enPrimera) for (const s of nuevos) this.ojos.vivir(s);
    sonarEventos(nuevos.map(({ que, x, y }) => ({ tipo: que, x, y })), this.estado, oido);
  }

  /** Con sus ojos siempre va a velocidad normal, y espera mientras el mouse está suelto. */
  verConSusOjos(segundos, reloj) {
    const { estado, mando } = this;
    mando.mandar((orden) => ejecutar(estado, orden), this.paso);
    if (TACTIL) document.getElementById('t-atacar').textContent = this.vendiendo ? 'Vender' : this.obra ? 'Poner' : 'Pegar';
    const { charlando } = this.interfaz;
    if (mando.jugando && !charlando) {
      if (this.interfaz.hayPanel) { mando.soltar(); this.vuelveSolo = true; } // abrió un panel con una tecla: necesita el mouse
      else if (this.espiritu) this.vagar(segundos); // en pausa: nada corre, y se anda suelto
      else {
        this.simular(segundos);
        this.vivir(segundos);
      }
      this.levantar();
    } else if (this.vuelveSolo && !this.interfaz.hayPanel && !this.ocupada && !charlando) {
      this.vuelveSolo = false; // cerró lo que había abierto: vuelve a jugar sin pedirle otro clic
      mando.agarrar();
    }
    if (!this.enPrimera) return;
    const fuera = this.espiritu && this.espiritu.fase !== 'espera' ? this.espiritu : null;
    this.efectos.avanzar(this.espiritu ? 0 : segundos);
    this.ojos.avanzar(mando.jugando && !charlando && !this.espiritu ? segundos : 0, reloj, mando.mira, mando.obra(estado), this.efectos.apuntado, fuera, charlando ? segundos : 0);
    this.alarmas.avanzar(segundos, null);
    this.minimapa.avanzar(segundos, { x: 0, y: 0, width: 0, height: 0 }, this.alarmas.focos);
    if (!porId(estado, this.elegida)) this.elegida = null;
    this.rotulos.avanzar(segundos); // acá no se ven, pero tienen que irse: si no, aparecían todos juntos al volver a mirar desde arriba
    this.cuidarInterfaz(segundos);
    mando.mostrar(estado);
  }

  /** Con sus ojos no hay mouse para tocar: los meteoritos y el equipo se juntan pasando por al lado. */
  levantar() {
    const h = vivo(this.estado);
    const m = h && this.estado.meteoritos.find((o) => Math.hypot(o.x - h.x, o.y - h.y) < 1.1);
    if (m && iluminada(this.estado, m.x, m.y)) this.recoger(m.x, m.y);
    const caido = h && caidoEn(this.estado, h, 1.1);
    // Lo que no pudo levantar no lo vuelve a intentar enseguida: si no, avisaba en cada cuadro.
    if (!caido || (this.sinLevantar?.id === caido.id && this.sinLevantar.hasta > this.estado.tiempo)) return;
    if (!alcanzaCaido(this.estado, caido) || !entraPieza(this.estado, caido.pieza)) {
      if (this.sinLevantar?.id !== caido.id && alcanzaCaido(this.estado, caido)) this.interfaz.avisar('No entra en la mochila: ordenala o rompé algo');
      this.sinLevantar = { id: caido.id, hasta: this.estado.tiempo + 4 };
      return;
    }
    this.agarrar(caido);
  }

  vistaPrevia() {
    if (!this.obra || !this.cursor || !dentro(this.estado, this.cursor.x, this.cursor.y)) return null;
    const p = dondeVa(this.estado, this.obra, this.cursor.x, this.cursor.y);
    return { que: this.obra, ...p, valida: !impedimento(this.estado, this.obra, p.x, p.y) };
  }
}

const juego = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'juego',
  backgroundColor: '#05070d',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [Partida, Ojos],
});

// Cómo está la partida, para el diagnóstico (medidor.js). Se cuenta dos veces por segundo: se pide en cada cuadro.
let contado = null;
function contarSiHaceFalta(e, cuantas) {
  const s = escena();
  if (!contado || performance.now() - contado.en > 500) contado = { en: performance.now(), torres: cuantas('torre'), muros: cuantas('muro') };
  const raros = [...new Set((s.loUltimo ?? []).map((x) => x.tipo))].filter((t) => ['destruida', 'nivel', 'obraLista', 'hoguera', 'explosion', 'despertar', 'hordaSale', 'mision'].includes(t));
  s.loUltimo = null;
  return { torres: contado.torres, muros: contado.muros, guerreros: e.soldados?.length ?? 0, enemigos: e.enemigos.length, velocidad: s.velocidad, zoom: +s.cameras.main.zoom.toFixed(2), primera: Boolean(s.enPrimera), paso: [s.sinGuardar < 0.2 && 'guardado', ...raros].filter(Boolean).join(' ') };
}

// Acceso para las pruebas automáticas.
const escena = () => juego.scene.getScene('Partida');
// Si la computadora se queda sin memoria para dibujar, el navegador le saca el dibujo al juego y la pantalla queda negra. Se guarda la partida y se avisa; si el dibujo vuelve solo, el aviso se va.
juego.events.once('ready', () => {
  medir(juego, () => {
    const e = escena()?.estado;
    if (!e || escena().menu?.abierto || !escena().velocidad) return null;
    const cuantas = (que) => e.construcciones.filter((c) => (que === 'torre' ? CONSTRUCCIONES[c.tipo].torre : CONSTRUCCIONES[c.tipo].familia === que)).length;
    return contarSiHaceFalta(e, cuantas);
  });
  const aviso = document.getElementById('sin-imagen');
  aviso.querySelector('button').onclick = () => location.reload();
  juego.canvas.addEventListener('webglcontextlost', () => { escena().guardarAhora(); aviso.hidden = false; });
  juego.canvas.addEventListener('webglcontextrestored', () => { aviso.hidden = true; });
});
window.juego = {
  escena,
  perfil,
  fps: () => juego.loop.actualFps,
  musica: nivelMusica,
  tema: temaActual,
  diagnostico: textoDiagnostico,
  estado: () => escena().estado,
  mundo: () => escena().mundo,
  avanzar: (s) => escena().simular(s),
  ejecutar: (orden) => ejecutar(escena().estado, orden),
};
