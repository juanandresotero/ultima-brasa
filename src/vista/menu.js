import { DIFICULTADES, MUNDOS, RITMO } from '../datos.js';
import { bajarCopia, leerCopia, ponerCopia } from './copia.js';
import { ganoExpansion, textoDiario } from './diario.js';
import { LUGARES, MODOS_GUARDADOS, reponer } from './guardado.js';
import { Apertura } from './apertura.js';
import { Ayuda } from './ayuda.js';
import { alternarMusica, musicaActiva } from './musica.js';
import { borrarPerfil, guardarPerfil, perfil } from './perfil.js';
import { Portada } from './portada.js';
import { alternarSonido, sonar, sonidoActivo } from './sonido.js';
import { Tienda } from './tienda.js';
import { Tutorial } from './tutorial.js';

const $ = (id) => document.getElementById(id);
const MODOS = {
  expansion: ['Expansión', 'Encendé un mundo a oscuras, a tu ritmo. Lo que vive ahí va a venir por tu luz.'],
  oleadas: ['Oleadas', `${RITMO.noches} noches, un jefe y un fuerte que tiene que aguantar. Unos 20 minutos.`],
  asedio: ['Asedio', 'Oleadas sin final: cada noche es peor. ¿Cuántas aguantás?'],
};
const OPCIONES = { dificultad: DIFICULTADES, tamanio: MUNDOS };

/**
 * Menú de inicio: la apertura (solo al entrar al juego), partidas guardadas, partida nueva con sus opciones, tienda y ayuda.
 * Avisa con `alElegir({ modo, guardada, lugar, semilla, guia })`; `alBorrar(estado)` borra una guardada.
 * `alVaciar()`: se está por borrar todo, y la partida que quedó abierta no tiene que volver a guardarse.
 */
export class Menu {
  constructor(alElegir, alBorrar, iconos, alVaciar) {
    this.alVaciar = alVaciar;
    this.tienda = new Tienda(iconos);
    this.ayuda = new Ayuda(iconos);
    this.tutorial = new Tutorial(iconos.modelos);
    this.alElegir = alElegir;
    this.alBorrar = alBorrar;
    this.guardadas = [];
    this.modo = 'expansion'; // el que está elegido en Partida nueva
    this.portada = new Portada($('portada'));
    this.apertura = new Apertura($('apertura'), () => this.portada.mostrar());
    const menu = $('menu-inicio');
    const apuntar = (e) => {
      const b = e.target.closest('[data-jugar], [data-continuar]');
      if (b) this.portada.animo = /^(expansion|episodio2)/.test(b.dataset.jugar ?? b.dataset.continuar) ? 'expansion' : 'oleadas';
    };
    menu.addEventListener('pointerover', apuntar);
    menu.addEventListener('focusin', apuntar);
    menu.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      sonar('tocar');
      const d = b.dataset;
      if (d.continuar) this.alElegir({ guardada: this.guardada(d.continuar).estado });
      else if (d.borrar) this.borrar(d.borrar);
      else if (d.ayuda || d.cambiar || d.restaurar || d.pagina !== undefined) this.ayuda.tocar(d);
      else if (d.jugar) { this.modo = d.jugar; if (b.closest('[data-seccion="nueva"]')) this.opciones(); else this.ver('nueva'); }
      else if (b.id === 'empezar-partida') this.modo === 'episodio2' ? this.nueva('expansion', 2) : this.nueva(this.modo);
      else if (d.ver) this.ver(d.ver);
      else if (d.opcion) this.elegirOpcion(d.opcion, d.valor);
      else if (b.id === 'ver-tutorial') this.tutorial.abrir();
      else if (b.id === 'copiar-diario') this.copiarDiario();
      else if (b.id === 'bajar-copia') this.bajarCopia();
      else if (b.id === 'subir-copia') this.subirCopia();
      else if (b.id === 'borrar-todo') this.borrarTodo();
      else if (b.id === 'ajuste-sonido') { alternarSonido(); this.rotulos(); sonar('farol'); }
      else if (b.id === 'ajuste-musica') { alternarMusica(); this.rotulos(); }
      else if (b.id === 'ajuste-pantalla') this.pantalla();
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.abierto) this.ver('principal'); });
    document.addEventListener('fullscreenchange', () => this.rotulos());
    $('archivo-copia').onchange = (e) => { const [archivo] = e.target.files; e.target.value = ''; if (archivo) this.revisarCopia(archivo); };
  }

  get abierto() {
    return !$('menu-inicio').hidden;
  }

  /** Tapa todo y ya terminó de cargar: no hace falta dibujar el juego por detrás. */
  get tapa() {
    return this.abierto && !this.apertura.cargando;
  }

  /** `id`: modo y lugar, por ejemplo "oleadas-2". */
  guardada(id) {
    return this.guardadas.find(({ estado: e }) => `${e.modo}-${e.lugar}` === id);
  }

  lugarLibre(modo) {
    return Array.from({ length: LUGARES }, (_, i) => i).find((i) => !this.guardada(`${modo}-${i}`));
  }

  /** `guardadas`: lista de { estado, fecha }, la más reciente primero. */
  mostrar(guardadas) {
    this.guardadas = guardadas;
    $('menu-inicio').hidden = false;
    document.body.classList.add('en-menu');
    this.resumirGuardadas();
    this.rotulos();
    this.ver('principal');
    // Al entrar al juego va primero la apertura; la portada del menú arranca cuando ella se va.
    if (!this.apertura.abrir()) this.portada.mostrar();
  }

  resumen(e) {
    const dificultad = DIFICULTADES[e.dificultad].nombre.toLowerCase();
    if (e.modo !== 'expansion') return `Noche ${e.noche}${e.modo === 'oleadas' ? ` de ${RITMO.noches}` : ''}, ${dificultad}.`;
    const minutos = Math.max(1, Math.round(e.tiempo / 60));
    return `${e.episodio === 2 ? 'Episodio 2. ' : ''}${e.amanecio || e.fase === 'victoria' ? 'Ganada, con sol. ' : ''}${minutos} min, ${e.hogueras.filter((h) => h.encendida).length} de ${e.hogueras.length} hogueras, mundo ${MUNDOS[e.tamanio].nombre.toLowerCase()}, ${dificultad}, semilla ${e.semilla}.`;
  }

  /** En la entrada va la última que jugaste; el resto está en "Mis partidas". */
  resumirGuardadas() {
    const e = this.guardadas[0]?.estado;
    $('guardadas').innerHTML = !e ? '' : `<button class="modo" data-continuar="${e.modo}-${e.lugar}"><b>Continuar ${MODOS[e.modo][0]}</b><small>${this.resumen(e)}</small></button>
      <button class="modo" data-ver="partidas"><b>Mis partidas</b><small>Tenés ${this.guardadas.length} de ${MODOS_GUARDADOS.length * LUGARES} guardadas.</small></button>`;
  }

  listarPartidas(aviso = 'Hasta tres por modo. Cada una se guarda sola en su lugar y nunca pisa a otra.') {
    $('partidas-aviso').textContent = aviso;
    $('partidas').innerHTML = MODOS_GUARDADOS.map((modo) => `<div><h3>${MODOS[modo][0]}</h3>${
      Array.from({ length: LUGARES }, (_, i) => this.puesto(modo, i)).join('')}</div>`).join('');
  }

  async bajarCopia() {
    try {
      const n = await bajarCopia();
      this.listarPartidas(`Copia hecha con ${n} ${n === 1 ? 'partida' : 'partidas'} y ${perfil.brasas} brasas. Está en tus descargas: guardala en otro lado, por las dudas.`);
    } catch {
      this.listarPartidas('No se pudo hacer la copia en este navegador.');
    }
  }

  /** La primera vez elige el archivo; con uno ya leído, confirma. */
  async subirCopia() {
    const { copia } = this;
    if (!copia) return $('archivo-copia').click();
    try {
      await ponerCopia(copia);
      location.reload();
    } catch {
      this.olvidarCopia();
      this.listarPartidas('No se pudo cargar la copia. Lo que tenías sigue como estaba.');
    }
  }

  async revisarCopia(archivo) {
    try {
      this.copia = await leerCopia(archivo);
    } catch {
      return this.listarPartidas('Ese archivo no es una copia de Última Brasa, o está dañado.');
    }
    const { partidas, perfil: p, fecha } = this.copia;
    this.listarPartidas(`Copia del ${new Date(fecha).toLocaleDateString('es')}: ${partidas.length} ${partidas.length === 1 ? 'partida' : 'partidas'} y ${p.brasas} brasas. Reemplaza todo lo que tenés ahora: ${this.guardadas.length} partidas y ${perfil.brasas} brasas.`);
    $('subir-copia').textContent = '¿Seguro? Tocá otra vez para reemplazar';
    $('subir-copia').classList.add('seguro');
  }

  /** Deja el juego como recién instalado. Pide dos toques, y dice antes todo lo que se va. */
  async borrarTodo() {
    if (!this.vaciando) {
      this.vaciando = true;
      $('borrar-todo').textContent = '¿Seguro? Tocá otra vez';
      $('borrar-todo').classList.add('seguro');
      return this.listarPartidas(`Vas a borrar todo: ${this.guardadas.length} ${this.guardadas.length === 1 ? 'partida' : 'partidas'}, tus ${perfil.brasas} brasas, las torres, mutaciones, reliquias y ropa que compraste, y el diario. No se puede deshacer: si querés conservar algo, antes guardá una copia.`);
    }
    try {
      this.alVaciar();
      await reponer([]);
    } catch {
      this.olvidarVaciado();
      return this.listarPartidas('No se pudo borrar. Lo que tenías sigue como estaba.');
    }
    borrarPerfil();
    location.reload();
  }

  olvidarVaciado() {
    this.vaciando = false;
    $('borrar-todo').textContent = 'Empezar de cero';
    $('borrar-todo').classList.remove('seguro');
  }

  olvidarCopia() {
    this.copia = null;
    $('subir-copia').textContent = 'Cargar una copia';
    $('subir-copia').classList.remove('seguro');
  }

  async copiarDiario() {
    const texto = textoDiario();
    if (!texto) return this.listarPartidas('Todavía no hay nada anotado: jugá un rato y volvé.');
    try {
      await navigator.clipboard.writeText(texto);
      this.listarPartidas('Diario copiado. Pegalo donde lo quieras mandar.');
    } catch {
      this.listarPartidas('El navegador no dejó copiar. Probá de nuevo.');
    }
  }

  puesto(modo, i) {
    const id = `${modo}-${i}`;
    const g = this.guardada(id);
    if (!g) return `<button class="puesto vacio" data-jugar="${modo}"><b>Lugar libre</b><small>Empezar una nueva</small></button>`;
    const cuando = new Date(g.fecha).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const seguro = this.confirmar === id;
    return `<div class="puesto"><button data-continuar="${id}"><b>Partida ${i + 1}</b><small>${this.resumen(g.estado)}</small><i>${cuando}</i></button>
      <button class="borrar${seguro ? ' seguro' : ''}" data-borrar="${id}">${seguro ? '¿Seguro? Tocá otra vez' : 'Borrar'}</button></div>`;
  }

  async borrar(id) {
    if (this.confirmar !== id) {
      this.confirmar = id;
      return this.listarPartidas();
    }
    this.confirmar = null;
    const g = this.guardada(id);
    try {
      await this.alBorrar(g.estado);
    } catch {
      return this.listarPartidas('No se pudo borrar. Probá de nuevo.');
    }
    this.guardadas = this.guardadas.filter((o) => o !== g);
    this.resumirGuardadas();
    this.listarPartidas();
  }

  ocultar() {
    $('menu-inicio').hidden = true;
    document.body.classList.remove('en-menu');
    this.portada.ocultar();
  }

  /** Va al primer lugar libre de ese modo. Si están los tres ocupados, no pisa nada: manda a elegir cuál borrar. */
  nueva(modo, episodio) {
    const lugar = this.lugarLibre(modo);
    if (lugar === undefined) {
      this.ver('partidas');
      this.listarPartidas(`Los tres lugares de ${MODOS[modo][0]} están ocupados. Borrá uno para empezar otra.`);
      return;
    }
    const digitos = $('semilla').value.replace(/\D/g, '').slice(0, 9);
    // `guia`: vio la historia y quiere que le enseñen a jugar jugando.
    const empezar = (guia = false) => this.alElegir({ modo, lugar, episodio, semilla: digitos ? Number(digitos) : undefined, guia });
    // La guía paso a paso es de la Expansión: en los otros modos no se promete lo que no hay.
    if (modo === 'expansion' && episodio !== 2) this.tutorial.preguntar(empezar);
    else empezar();
  }

  ver(cual) {
    for (const s of document.querySelectorAll('#menu-inicio [data-seccion]')) s.hidden = s.dataset.seccion !== cual;
    $('presentacion').classList.toggle('ancho', cual === 'tienda' || cual === 'partidas' || cual === 'ayuda');
    $('presentacion').classList.toggle('en-tienda', cual === 'tienda');
    $('presentacion').classList.toggle('en-ayuda', cual === 'ayuda');
    if (cual !== 'principal') $('presentacion').classList.add('sub'); // ya pasó la presentación: título chico y sin esperas
    $('menu-inicio').scrollTop = 0;
    this.confirmar = null;
    this.olvidarCopia();
    this.olvidarVaciado();
    for (const [modo, [, texto]] of Object.entries(MODOS)) $(`detalle-${modo}`).textContent = modo === 'asedio' && perfil.record ? `${texto} Tu récord: ${perfil.record} noches.` : texto;
    $('tienda-detalle').textContent = `Tenés ${perfil.brasas} brasas. Torres, reliquias, comienzos y ropa para tu héroe.`;
    if (cual === 'nueva') this.opciones();
    // El episodio 2 no se nombra hasta ganar el primero. El diario recuerda a quien ganó antes de que se anotara en el perfil.
    if (!perfil.gano && ganoExpansion()) { perfil.gano = true; guardarPerfil(); }
    $('jugar-episodio2').hidden = !perfil.gano;
    if (cual === 'partidas') this.listarPartidas();
    if (cual === 'tienda') this.tienda.mostrar();
    if (cual === 'ayuda') this.ayuda.mostrar();
  }

  elegirOpcion(opcion, valor) {
    perfil[opcion] = valor;
    guardarPerfil();
    this.opciones();
  }

  opciones() {
    for (const [opcion, valores] of Object.entries(OPCIONES)) {
      $(`op-${opcion}`).innerHTML = Object.entries(valores).map(([valor, { nombre }]) =>
        `<button data-opcion="${opcion}" data-valor="${valor}" class="${perfil[opcion] === valor ? 'activo' : ''}">${nombre}</button>`).join('');
    }
    const d = DIFICULTADES[perfil.dificultad];
    const m = MUNDOS[perfil.tamanio];
    for (const b of document.querySelectorAll('[data-seccion="nueva"] [data-jugar]')) b.classList.toggle('elegido', b.dataset.jugar === this.modo);
    $('fila-tamanio').hidden = this.modo !== 'expansion';
    $('op-nota').textContent = `Enemigos al ${Math.round(d.enemigos * 100)} % de fuerza y brasas al ${Math.round(d.brasas * 100)} %.${this.modo === 'expansion' ? ` Mundo ${m.nombre.toLowerCase()}, con ${m.hogueras} hogueras.` : ''}`;
  }

  rotulos() {
    $('ajuste-sonido').textContent = sonidoActivo() ? 'Sonido: sí' : 'Sonido: no';
    $('ajuste-musica').textContent = musicaActiva() ? 'Música: sí' : 'Música: no';
    $('ajuste-sonido').classList.toggle('apagado', !sonidoActivo());
    $('ajuste-musica').classList.toggle('apagado', !musicaActiva());
    $('ajuste-pantalla').textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  }

  async pantalla() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* el navegador no lo permite: se sigue en ventana */ }
  }
}
