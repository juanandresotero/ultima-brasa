import { DIFICULTADES, MUNDOS, REGLAS, RITMO } from '../datos.js';
import { bajarCopia, leerCopia, ponerCopia } from './copia.js';
import { ganoExpansion, textoDiario } from './diario.js';
import { actoDe } from '../reglas/actos.js';
import { clave, LUGARES, modoGuardado, MODOS_GUARDADOS, reponer } from './guardado.js';
import { Apertura } from './apertura.js';
import { Ayuda } from './ayuda.js';
import { alternarMusica, musicaActiva } from './musica.js';
import { actoQueAbre, borrarPerfil, guardarPerfil, perfil } from './perfil.js';
import { Portada } from './portada.js';
import { MapaDePruebas } from './pruebas.js';
import { alternarSonido, sonar, sonidoActivo } from './sonido.js';
import { Tienda } from './tienda.js';
import { Tutorial } from './tutorial.js';
import { limpio, Vocacion } from './vocacion.js';

const $ = (id) => document.getElementById(id);
const MODOS = {
  expansion: ['Expansión', 'Encendé un mundo a oscuras, a tu ritmo. Lo que vive ahí va a venir por tu luz.'],
  oleadas: ['Oleadas', `${RITMO.noches} noches con el castillo a la espalda y la oscuridad enfrente. Unos 20 minutos.`],
  asedio: ['Asedio', 'Oleadas sin final, con tu héroe: cada noche es peor. ¿Cuántas aguantás?'],
};
const LARGO_NOMBRE = 28;
/** Lo que se escribió, sin espacios de más; undefined si no quedó nada. */
const nombreDe = (texto) => texto.replace(/\s+/g, ' ').trim().slice(0, LARGO_NOMBRE) || undefined;
const OPCIONES = { dificultad: DIFICULTADES, tamanio: MUNDOS };

const DIBUJOS_REGLA = {
  laberintos: '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="piedra" d="M6 14h38v8H14v28H6zM22 30h36v8H30v12h28v8H22z"/><path class="paso" d="M54 10v13H19v31H12"/><circle class="fuego" cx="55" cy="44" r="5"/></svg>',
  experiencia: '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="piedra" d="M5 58V46h3v3h3v-3h4v3h3v-3h3v12zM24 58V36h3v3h3v-3h4v3h3v-3h3v22zM43 58V24h3v3h3v-3h4v3h3v-3h3v34z"/><path class="sube" d="m51 4 9 10h-5v6h-8v-6h-5zM32 19l7 8h-4v5h-6v-5h-4z"/></svg>',
};

/**
 * Menú de inicio: la apertura (solo al entrar al juego), partidas guardadas, partida nueva con sus opciones, tienda y ayuda.
 * Avisa con `alElegir({ modo, guardada, lugar, semilla, nombre, guia })`; `alBorrar(estado)` borra una guardada; `alNombrar({ estado, fecha })` guarda su nombre.
 * `alVaciar()`: se está por borrar todo, y la partida que quedó abierta no tiene que volver a guardarse.
 */
export class Menu {
  constructor({ alElegir, alBorrar, alNombrar, alVaciar }, iconos) {
    Object.assign(this, { alElegir, alBorrar, alNombrar, alVaciar });
    this.tienda = new Tienda(iconos);
    this.ayuda = new Ayuda(iconos);
    this.tutorial = new Tutorial(iconos.modelos);
    this.guardadas = [];
    this.modo = 'expansion'; // el que está elegido en Partida nueva
    this.pruebas = new MapaDePruebas((cual) => { if (this.abierto) this.ver(cual); });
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
      const d = b.dataset;
      if (actoQueAbre(d.jugar)) return this.negar(b);
      sonar('tocar');
      if (d.continuar) this.alElegir({ guardada: this.guardada(d.continuar).estado });
      else if (d.dura || d.heroe || d.parada) {
        const guardada = this.pruebas.tocar(d);
        if (guardada) this.alElegir({ guardada });
        else this.pruebas.mostrar(this.guardadas);
      }
      else if (d.borrar) this.borrar(d.borrar);
      else if (d.nombrar) this.editarNombre(d.nombrar);
      else if (d.ayuda || d.cambiar || d.restaurar || d.pagina !== undefined) this.ayuda.tocar(d);
      else if (d.jugar) { this.modo = d.jugar; if (b.closest('[data-seccion="nueva"]')) this.opciones(); else this.ver('nueva'); }
      else if (b.id === 'empezar-partida') this.modo === 'episodio2' ? this.nueva('expansion', 2) : this.nueva(this.modo);
      else if (b.id === 'salir-a-jugar') this.salir();
      else if (d.ver) this.ver(d.ver);
      else if (d.opcion) this.elegirOpcion(d.opcion, d.valor);
      else if (b.id === 'ver-tutorial') this.tutorial.abrir(null, this.guardadas.map((g) => g.estado));
      else if (b.id === 'copiar-diario') this.copiarDiario();
      else if (b.id === 'bajar-copia') this.bajarCopia();
      else if (b.id === 'subir-copia') this.subirCopia();
      else if (b.id === 'borrar-todo') this.borrarTodo();
      else if (b.id === 'ajuste-sonido') { alternarSonido(); this.rotulos(); sonar('farol'); }
      else if (b.id === 'ajuste-musica') { alternarMusica(); this.rotulos(); }
      else if (b.id === 'ajuste-pantalla') this.pantalla();
    });
    menu.addEventListener('submit', (e) => { e.preventDefault(); this.nombrar(e.target.dataset.partida, new FormData(e.target).get('nombre')); });
    // Mientras se escribe un nombre, Escape deja el que estaba en vez de salir de la lista.
    menu.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.closest('.poner-nombre')) { e.stopPropagation(); this.editarNombre(null); } });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.abierto) this.ver('principal'); });
    document.addEventListener('fullscreenchange', () => this.rotulos());
    $('archivo-copia').onchange = (e) => { const [archivo] = e.target.files; e.target.value = ''; if (archivo) this.revisarCopia(archivo); };
  }

  get abierto() {
    return !$('menu-inicio').hidden;
  }

  /** Hay algo para leer: cualquier sección que no sea la principal, o la guía. */
  get leyendo() {
    return $('menu-inicio').querySelector('[data-seccion="principal"]').hidden || this.tutorial.abierto;
  }

  /** Tapa todo y ya terminó de cargar: no hace falta dibujar el juego por detrás. */
  get tapa() {
    return this.abierto && !this.apertura.cargando;
  }

  /** `id`: modo y lugar, por ejemplo "oleadas-2". */
  guardada(id) {
    return this.guardadas.find(({ estado }) => clave(estado) === id);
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
    const acto = actoDe(e);
    if (acto) return `Acto ${e.episodio}: ${acto.nombre}. Noche ${e.episodio}.${e.noche} de ${e.episodio}.${acto.noches.length}, ${dificultad}.`;
    if (e.modo !== 'expansion') return `Noche ${e.noche}${e.modo === 'oleadas' ? ` de ${RITMO.noches}` : ''}, ${dificultad}.`;
    const minutos = Math.max(1, Math.round(e.tiempo / 60));
    return `${e.amanecio || e.fase === 'victoria' ? `${e.episodio === 2 ? 'Acto dos. ' : ''}Ganada, con sol. ` : `Misión ${e.episodio ?? 1}.${e.mision}. `}${minutos} min, ${e.hogueras.filter((h) => h.encendida).length} de ${e.hogueras.length} hogueras, mundo ${MUNDOS[e.tamanio].nombre.toLowerCase()}, ${dificultad}, semilla ${e.semilla}.`;
  }

  /** En la entrada va la última que jugaste; el resto está en "Mis partidas". */
  resumirGuardadas() {
    const e = this.guardadas[0]?.estado;
    $('guardadas').innerHTML = !e ? '' : `<button class="modo" data-continuar="${clave(e)}"><b>Continuar ${e.nombre ? limpio(e.nombre) : MODOS[modoGuardado(e)][0]}</b><small>${e.nombre ? `${MODOS[modoGuardado(e)][0]}. ` : ''}${this.resumen(e)}</small></button>
      <button class="modo" data-ver="partidas"><b>Mis partidas</b><small>Tenés ${this.guardadas.length} de ${MODOS_GUARDADOS.length * LUGARES} guardadas.</small></button>`;
  }

  listarPartidas(aviso = 'Hasta seis por modo. Cada una se guarda sola en su lugar y nunca pisa a otra.') {
    $('partidas-aviso').textContent = aviso;
    $('partidas').innerHTML = MODOS_GUARDADOS.map((modo) => `<div><h3>${MODOS[modo][0]}</h3>${
      Array.from({ length: LUGARES }, (_, i) => this.puesto(modo, i)).join('')}</div>`).join('');
  }

  async bajarCopia() {
    try {
      const { cuantas: n, nombre } = await bajarCopia();
      this.listarPartidas(`Copia hecha con ${n} ${n === 1 ? 'partida' : 'partidas'} y ${perfil.brasas} brasas. Está en tus descargas como «${nombre}»: guardala en otro lado, por las dudas.`);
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
    const acto = actoQueAbre(modo);
    if (!g && acto) return i ? '' : `<button class="puesto vacio cerrado" data-jugar="${modo}" aria-disabled="true"><b>Bloqueado</b><small>Se abre al ganar el acto ${acto} de Expansión</small></button>`;
    if (!g) return `<button class="puesto vacio" data-jugar="${modo}"><b>Lugar libre</b><small>Empezar una nueva</small></button>`;
    const cuando = new Date(g.fecha).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const seguro = this.confirmar === id;
    const { nombre } = g.estado;
    if (this.nombrando === id) return `<form class="puesto poner-nombre" data-partida="${id}"><label>Nombre de la partida<input name="nombre" maxlength="${LARGO_NOMBRE}" value="${limpio(nombre ?? '')}" placeholder="Partida ${i + 1}" autocomplete="off"></label>
      <div><button class="guardar">Guardar</button><button type="button" data-nombrar="no">Cancelar</button></div></form>`;
    return `<div class="puesto"><button data-continuar="${id}"><b>${nombre ? limpio(nombre) : `Partida ${i + 1}`}</b><small>${this.resumen(g.estado)}</small><i>${cuando}</i></button>
      <div class="acciones">${seguro ? '' : `<button data-nombrar="${id}">${nombre ? 'Cambiar nombre' : 'Ponerle nombre'}</button>`}<button class="borrar${seguro ? ' seguro' : ''}" data-borrar="${id}">${seguro ? '¿Seguro? Tocá otra vez' : 'Borrar'}</button></div></div>`;
  }

  /** Abre el renglón para escribir el nombre de esa partida; con otra cosa, lo cierra. */
  editarNombre(id) {
    this.nombrando = this.guardada(id) ? id : null;
    this.confirmar = null;
    this.listarPartidas();
    $('partidas').querySelector('.poner-nombre input')?.select();
  }

  /** Vacío vuelve a llamarse "Partida N". */
  async nombrar(id, texto) {
    const g = this.guardada(id);
    const antes = g.estado.nombre;
    g.estado.nombre = nombreDe(texto);
    this.nombrando = null;
    try {
      await this.alNombrar(g);
    } catch {
      g.estado.nombre = antes;
      return this.listarPartidas('No se pudo guardar el nombre. Probá de nuevo.');
    }
    this.resumirGuardadas();
    this.listarPartidas(g.estado.nombre ? `Listo: ahora se llama "${g.estado.nombre}".` : undefined);
  }

  async borrar(id) {
    if (this.confirmar !== id) {
      this.confirmar = id;
      this.nombrando = null;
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
    this.alVolver = null;
    $('menu-inicio').hidden = true;
    document.body.classList.remove('en-menu');
    this.portada.ocultar();
  }

  /** Tocó un modo que todavía no se abrió: el candado se sacude. */
  negar(boton) {
    sonar('error');
    boton.classList.remove('negado');
    void boton.offsetWidth; // así la sacudida vuelve a empezar
    boton.classList.add('negado');
  }

  /** Va al primer lugar libre de ese modo. Si están todos ocupados, no pisa nada: manda a elegir cuál borrar. */
  nueva(modo, episodio) {
    const lugar = this.lugarLibre(modo);
    if (lugar === undefined) {
      this.ver('partidas');
      this.listarPartidas(`Los seis lugares de ${MODOS[modo][0]} están ocupados. Borrá uno para empezar otra.`);
      return;
    }
    const digitos = $('semilla').value.replace(/\D/g, '').slice(0, 9);
    this.pedida = { modo, lugar, episodio, semilla: digitos ? Number(digitos) : undefined, nombre: nombreDe($('nombre-nueva').value) };
    this.ver('heroe');
  }

  /** Ya eligió modo y héroe: a jugar. */
  salir() {
    const { pedida } = this;
    const { modo, episodio } = pedida;
    guardarPerfil(); // la próxima vez se le ofrece el mismo héroe
    // `guia`: vio la historia y quiere que le enseñen a jugar jugando.
    const empezar = (guia = false) => this.alElegir({ ...pedida, guia });
    // La guía paso a paso es de la Expansión: en los otros modos no se promete lo que no hay.
    // La primera vez la historia se cuenta sin preguntar (se puede saltar); después se ofrece.
    if (modo === 'expansion' && episodio !== 2) {
      if (perfil.conHistoria) return this.tutorial.preguntar(empezar);
      perfil.conHistoria = true;
      guardarPerfil();
      this.tutorial.abrir(empezar);
    }
    else empezar();
  }

  /** La tienda en medio de una partida: al salir no va al menú, vuelve a la partida con `alVolver`. */
  deCompras(alVolver) {
    this.alVolver = alVolver;
    $('menu-inicio').hidden = false;
    document.body.classList.add('en-menu');
    this.portada.mostrar();
    this.ver('tienda');
  }

  ver(cual) {
    if (this.alVolver && cual === 'principal') {
      const { alVolver } = this;
      this.ocultar();
      return alVolver();
    }
    for (const s of document.querySelectorAll('#menu-inicio [data-seccion]')) s.hidden = s.dataset.seccion !== cual;
    $('presentacion').classList.toggle('ancho', cual === 'tienda' || cual === 'partidas' || cual === 'ayuda' || cual === 'pruebas' || cual === 'heroe');
    $('presentacion').classList.toggle('en-heroe', cual === 'heroe');
    $('presentacion').classList.toggle('en-tienda', cual === 'tienda');
    $('presentacion').classList.toggle('en-ayuda', cual === 'ayuda');
    if (cual !== 'principal') $('presentacion').classList.add('sub'); // ya pasó la presentación: título chico y sin esperas
    $('menu-inicio').scrollTop = 0;
    this.confirmar = this.nombrando = null;
    if (cual !== 'heroe' && cual !== 'nueva') $('nombre-nueva').value = '';
    this.olvidarCopia();
    this.olvidarVaciado();
    for (const [modo, [, texto]] of Object.entries(MODOS)) {
      const acto = actoQueAbre(modo);
      const boton = document.querySelector(`[data-seccion="nueva"] [data-jugar="${modo}"]`);
      boton.classList.toggle('cerrado', Boolean(acto));
      boton.setAttribute('aria-disabled', Boolean(acto));
      $(`detalle-${modo}`).textContent = acto ? `Bloqueado. Se abre al ganar el acto ${acto} de Expansión.` : modo === 'asedio' && perfil.record ? `${texto} Tu récord: ${perfil.record} noches.` : texto;
    }
    $('tienda-detalle').textContent = `Tenés ${perfil.brasas} brasas. Torres, reliquias, comienzos y ropa para tu héroe.`;
    if (cual === 'nueva') this.opciones();
    if (cual === 'heroe') this.vocacion ??= new Vocacion($('nueva-heroe'), perfil.heroe, (elegida) => { perfil.heroe = { ...elegida }; });
    // El episodio 2 no se nombra hasta ganar el primero. El diario recuerda a quien ganó antes de que se anotara en el perfil.
    if (!perfil.gano && ganoExpansion()) { perfil.gano = true; guardarPerfil(); }
    $('jugar-episodio2').hidden = !perfil.gano;
    if (cual === 'partidas') this.listarPartidas();
    if (cual === 'pruebas') this.pruebas.mostrar(this.guardadas);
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
    $('op-nota').textContent = `${d.texto} Paga las brasas ×${String(d.brasas).replace('.', ',')}.${this.modo === 'expansion' ? ` Mundo ${m.nombre.toLowerCase()}, con ${m.hogueras} hogueras.` : ''}`;
    this.reglas();
  }

  /** Las dos reglas que cambian todo. En Oleadas y Asedio cada torre ya aprende sola: la segunda queda prendida y no se toca. */
  reglas() {
    const muros = perfil.laberintos === REGLAS.laberintos.prendida[0];
    $('op-reglas').innerHTML = Object.entries(REGLAS).map(([opcion, { nombre, prendida, apagada }]) => {
      const fija = opcion === 'experiencia' && this.modo !== 'expansion';
      const si = fija || perfil[opcion] === prendida[0];
      const texto = fija ? 'En este modo siempre es así.' : (si ? prendida : apagada)[1];
      return `<button class="regla ${opcion}${si ? ' si' : ''}" role="switch" aria-checked="${si}" ${fija ? 'disabled' : ''} data-opcion="${opcion}" data-valor="${(si ? apagada : prendida)[0]}">${DIBUJOS_REGLA[opcion]}<span><b>${nombre}</b><small>${texto}</small></span><i class="llave"></i>${opcion === 'experiencia' && muros && !fija ? '<em>Recomendado</em>' : ''}</button>`;
    }).join('');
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
