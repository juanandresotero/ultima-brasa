import { DIFICULTADES, MUNDOS, REGLAS, RITMO } from '../datos.js';
import { gano } from '../reglas/amanecer.js';
import { bajarCopia, leerCopia, ponerCopia } from './copia.js';
import { ganoExpansion, textoDiario } from './diario.js';
import { textoDiagnostico } from './medidor.js';
import { borrarLasDe, cargarTodas, clave, LUGARES, modoGuardado, MODOS_GUARDADOS, reponer } from './guardado.js';
import { borrarPersonaje, crearPersonaje, MAXIMO, personajeActual, personajes, renombrarPersonaje, resumenDe, usarPersonaje } from './personajes.js';
import { Apertura } from './apertura.js';
import { Ayuda } from './ayuda.js';
import { alternarMusica, musicaActiva } from './musica.js';
import { llaveDe } from './llaves.js';
import { actoQueAbre, anotarBomba, borrarPerfil, guardarPerfil, perfil, reglaAbierta } from './perfil.js';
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
      else if (d.dura || d.heroe || d.parada || d.todo || d.copia) {
        const guardada = this.pruebas.tocar(d);
        if (guardada) this.alElegir({ guardada });
        else this.pruebas.mostrar(this.guardadas);
      }
      else if (d.personaje || d.renombrar || d.guardarNombre || d.borrarPersonaje || b.id === 'crear-personaje') this.tocarPersonaje(d, b);
      else if (d.partidasDe) { this.viendoA = Number(d.partidasDe); this.listarPartidas(); }
      else if (d.borrar) this.borrar(d.borrar);
      else if (d.nombrar) this.editarNombre(d.nombrar);
      else if (d.ayuda || d.cambiar || d.restaurar || d.pagina !== undefined) this.ayuda.tocar(d);
      else if (d.jugar === 'episodio2' && this.ganada) this.nueva('expansion', 2, this.ganada.estado);
      else if (d.jugar) { this.modo = d.jugar; if (b.closest('[data-seccion="nueva"]')) this.opciones(); else this.ver('nueva'); }
      else if (b.id === 'empezar-partida') this.modo === 'episodio2' ? this.nueva('expansion', 2) : this.nueva(this.modo);
      else if (b.id === 'salir-a-jugar') this.salir();
      else if (b.id === 'ver-mio') { this.tienda.abrirTema('mio'); this.ver('tienda'); } // Mi equipo es la tienda, mostrando solo lo propio
      else if (d.ver) { if (d.ver === 'tienda' && b.closest('[data-seccion="principal"]')) this.tienda.abrirTema('torres'); this.ver(d.ver); }
      else if (d.opcion) this.elegirOpcion(d.opcion, d.valor);
      else if (b.id === 'ver-tutorial') this.tutorial.abrir(null, this.guardadas.map((g) => g.estado));
      else if (b.id === 'copiar-diario') this.copiar(textoDiario(), 'Diario copiado');
      else if (b.id === 'copiar-diagnostico') this.copiar(textoDiagnostico(), 'Diagnóstico copiado');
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
    addEventListener('resize', () => { if (this.abierto) this.acomodar(); });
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
    this.tienda.partida = guardadas.find(({ estado }) => estado.modo === 'expansion')?.estado; // la última aventura: sus candados son los que se muestran
    if (guardadas.some(({ estado }) => estado.heroe?.bombas)) anotarBomba();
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
    return `${e.amanecio || e.fase === 'victoria' ? `${['', '', 'Acto dos. ', 'Acto tres. '][e.episodio] ?? ''}Ganada${e.episodio === 3 ? '' : ', con sol'}. ` : `Misión ${e.episodio ?? 1}.${e.mision}. `}${minutos} min, ${e.hogueras.filter((h) => h.encendida).length} de ${e.hogueras.length} hogueras, mundo ${MUNDOS[e.tamanio].nombre.toLowerCase()}, ${dificultad}, semilla ${e.semilla}.`;
  }

  /** Arriba de todo en la entrada: con qué personaje se está jugando. Nunca se juega sin uno. */
  mostrarQuienJuega() {
    const cuantos = personajes().length;
    $('quien-juega').innerHTML = `<button class="modo quien" data-ver="personajes"><b>${personajeActual().nombre || 'Sin nombre'}</b><small>Jugador${cuantos > 1 ? `, uno de ${cuantos}` : ''}. Tocá para cambiar de jugador o crear otro.</small></button>`;
  }

  /** Los cuatro lugares: los personajes que hay, con lo suyo, y los libres. Cada uno tiene sus partidas, sus brasas, sus compras y sus opciones. */
  listarPersonajes(aviso = personajeActual().nombre ? `Hasta ${MAXIMO}. Cada uno tiene lo suyo: sus partidas (seis por modo), sus brasas, lo que compró y sus opciones. Uno nuevo empieza de cero.` : 'Antes de seguir, ponele un nombre a tu jugador.') {
    if (!personajeActual().nombre) this.renombrando = personajeActual().id; // sin nombre no se sigue
    const lista = personajes();
    $('personajes-aviso').textContent = aviso;
    const resumen = (p) => { const r = resumenDe(p.id); if (r && p.actual) r.brasas = perfil.brasas; return r ? `${r.brasas} brasas${r.vocacion ? `. Héroe: ${r.vocacion}` : ''}${r.gano ? '. Ya ganó el primer acto' : ''}.` : 'Todavía no jugó.'; };
    const uno = (p) => `<article class="personaje${p.actual ? ' actual' : ''}">
      ${this.renombrando === p.id ? `<div><input id="nombre-personaje" maxlength="18" value="${p.nombre}" placeholder="Su nombre" aria-label="Nombre del jugador"><button class="principal" data-guardar-nombre="${p.id}">Guardar nombre</button></div>` : `<h3>${p.nombre}</h3>`}
      <p>${resumen(p)}</p>
      <div>${p.actual ? '<em>Estás jugando con este</em>' : `<button class="principal" data-personaje="${p.id}">Jugar con este</button>`}
        ${this.renombrando === p.id ? '' : `<button data-renombrar="${p.id}">Cambiar nombre</button>`}
        ${lista.length > 1 ? `<button data-borrar-personaje="${p.id}" class="${this.quitando === p.id ? 'seguro' : ''}">${this.quitando === p.id ? '¿Seguro? Se borra todo lo suyo' : 'Borrar'}</button>` : ''}</div>
    </article>`;
    const libres = MAXIMO - lista.length;
    const libre = (i) => `<article class="personaje libre">${i ? '<h3>Lugar libre</h3>' : '<h3>Jugador nuevo</h3><p>Empieza de cero: sin brasas, sin compras y sin partidas.</p><div><input id="personaje-nuevo" maxlength="18" placeholder="Su nombre" aria-label="Nombre del jugador nuevo"><button class="principal" id="crear-personaje">Crear</button></div>'}</article>`;
    $('personajes').innerHTML = lista.map(uno).join('') + Array.from({ length: libres }, (_, i) => libre(i)).join('');
  }

  /** Cambiar de personaje, crear uno, ponerle nombre o borrarlo. Al cambiar se vuelve a cargar la página: todo lo que estaba en la memoria era del otro. */
  async tocarPersonaje(d, b) {
    if (b.id === 'crear-personaje') { if (crearPersonaje($('personaje-nuevo').value) !== null) return location.reload(); this.listarPersonajes('Para crearlo hay que ponerle un nombre.'); return $('personaje-nuevo').focus(); }
    if (d.personaje) { if (usarPersonaje(Number(d.personaje))) location.reload(); return; }
    if (d.renombrar) { this.renombrando = Number(d.renombrar); this.quitando = null; this.listarPersonajes(); $('nombre-personaje').select(); return; }
    if (d.guardarNombre) {
      if (!renombrarPersonaje(Number(d.guardarNombre), $('nombre-personaje').value)) { this.listarPersonajes('El nombre no puede quedar vacío.'); return $('nombre-personaje').focus(); }
      this.renombrando = null;
      this.mostrarQuienJuega();
      return this.listarPersonajes();
    }
    const id = Number(d.borrarPersonaje);
    if (this.quitando !== id) { this.quitando = id; this.renombrando = null; return this.listarPersonajes('Borrar un jugador borra sus partidas, sus brasas y todo lo que compró. No se puede deshacer.'); }
    const eraElDeAhora = personajeActual().id === id;
    try { await borrarLasDe(id); } catch { this.quitando = null; return this.listarPersonajes('No se pudo borrar. Sigue como estaba.'); }
    borrarPersonaje(id);
    if (eraElDeAhora) return location.reload();
    this.quitando = null;
    this.mostrarQuienJuega();
    this.listarPersonajes();
  }

  /** En la entrada va la última que jugaste; el resto está en "Mis partidas". */
  resumirGuardadas() {
    this.mostrarQuienJuega();
    const enEntrada = !document.querySelector('#menu-inicio [data-seccion="principal"]').hidden;
    $('quien-juega').hidden = !enEntrada;
    if (!personajeActual().nombre && !this.alVolver && enEntrada) this.ver('personajes');
    const e = this.guardadas[0]?.estado;
    $('guardadas').innerHTML = !e ? '' : `<button class="modo" data-continuar="${clave(e)}"><b>Continuar ${e.nombre ? limpio(e.nombre) : MODOS[modoGuardado(e)][0]}</b><small>${e.nombre ? `${MODOS[modoGuardado(e)][0]}. ` : ''}${this.resumen(e)}</small></button>
      <button class="modo" data-ver="partidas"><b>Mis partidas</b><small>Tenés ${this.guardadas.length} de ${MODOS_GUARDADOS.length * LUGARES} guardadas.</small></button>`;
  }

  listarPartidas(aviso = 'Hasta seis por modo. Cada una se guarda sola en su lugar y nunca pisa a otra.') {
    $('texto-copiado').hidden = true;
    // Con más de un jugador, primero se elige de quién: las del que juega se abren; las de otro se miran, y para jugarlas hay que cambiar de jugador.
    const todos = personajes();
    const de = todos.find((p) => p.id === this.viendoA) ?? personajeActual();
    $('partidas-de').innerHTML = todos.length > 1 ? todos.map((p) => `<button data-partidas-de="${p.id}" class="${p.id === de.id ? 'activo' : ''}">${p.nombre}</button>`).join('') : '';
    if (de.id !== personajeActual().id) return this.listarAjenas(de);
    $('partidas-aviso').textContent = aviso;
    $('partidas').innerHTML = MODOS_GUARDADOS.map((modo) => `<div><h3>${MODOS[modo][0]}</h3>${
      Array.from({ length: LUGARES }, (_, i) => this.puesto(modo, i)).join('')}</div>`).join('');
  }

  /** Las partidas de otro jugador: se ven, y un botón pasa a jugar como él. */
  async listarAjenas(de) {
    $('partidas-aviso').textContent = `Son las partidas de ${de.nombre}. Para jugarlas hay que pasar a jugar como ${de.nombre}.`;
    const suyas = await cargarTodas(de.id).catch(() => []);
    if (this.viendoA !== de.id) return; // mientras cargaba se eligió otro
    const fecha = (g) => new Date(g.fecha).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const una = (g) => `<div class="puesto ajena"><div><b>${g.estado.nombre ? limpio(g.estado.nombre) : `Partida ${g.estado.lugar + 1}`}</b><small>${this.resumen(g.estado)}</small><i>${fecha(g)}</i></div></div>`;
    $('partidas').innerHTML = `<div class="cambiar-jugador"><button class="principal" data-personaje="${de.id}">Jugar como ${de.nombre}</button></div>` + MODOS_GUARDADOS.map((modo) => `<div><h3>${MODOS[modo][0]}</h3>${suyas.filter((g) => modoGuardado(g.estado) === modo).sort((a, b) => a.estado.lugar - b.estado.lugar).map(una).join('') || '<p class="sin-partidas">Ninguna guardada.</p>'}</div>`).join('');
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

  async copiar(texto, listo) {
    if (!texto) return this.listarPartidas('Todavía no hay nada anotado: jugá un rato y volvé.');
    const caja = $('texto-copiado'); // el texto queda a la vista y elegido: si el navegador no deja copiar, alcanza con Ctrl + C
    caja.value = texto;
    caja.hidden = false;
    caja.select();
    let copiado = document.execCommand('copy');
    if (!copiado) copiado = await Promise.race([navigator.clipboard?.writeText(texto).then(() => true, () => false), new Promise((r) => setTimeout(r, 900, false))]); // a veces ni contesta
    this.listarPartidas(copiado ? `${listo}. Pegalo donde lo quieras mandar.` : 'El navegador no dejó copiarlo solo. El texto está acá abajo, ya elegido: apretá Ctrl + C.');
    caja.hidden = false;
    caja.select();
    caja.scrollIntoView({ block: 'center' });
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

  /** La última partida del acto uno que ganó: de ahí sale el héroe que empieza el dos. */
  get ganada() { return this.guardadas.find(({ estado: e }) => e.modo === 'expansion' && !(e.episodio > 1) && (e.amanecio || gano(e))); }

  /** Va al primer lugar libre de ese modo. Si están todos ocupados, no pisa nada: manda a elegir cuál borrar. */
  nueva(modo, episodio, viene) {
    const lugar = this.lugarLibre(modo);
    if (lugar === undefined) {
      this.ver('partidas');
      this.listarPartidas(`Los seis lugares de ${MODOS[modo][0]} están ocupados. Borrá uno para empezar otra.`);
      return;
    }
    const digitos = $('semilla').value.replace(/\D/g, '').slice(0, 9);
    this.pedida = { modo, lugar, episodio, semilla: digitos ? Number(digitos) : undefined, nombre: nombreDe($('nombre-nueva').value) || viene?.nombre, viene };
    if (viene) return this.alElegir(this.pedida); // el héroe ya está hecho: no hay nada que elegir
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

  /** Si el menú inicial no entra de alto, se aprieta (título más chico, sin lema) en vez de cortarse abajo. */
  acomodar(cual = this.seccion) {
    this.seccion = cual;
    const caja = $('presentacion');
    caja.classList.remove('justo');
    if (cual === 'principal' && caja.scrollHeight > innerHeight + 2) caja.classList.add('justo');
  }

  /** La tienda en medio de una partida: al salir no va al menú, vuelve a la partida con `alVolver`. `tema`: en cuál se abre ('mio' es Mi equipo). `partida`: la abierta. */
  deCompras(alVolver, tema, partida) {
    this.alVolver = alVolver;
    this.tienda.partida = partida;
    if (tema) this.tienda.abrirTema(tema);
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
    if (!personajeActual().nombre && cual !== 'personajes') cual = 'personajes'; // sin nombre no se pasa de acá
    for (const s of document.querySelectorAll('#menu-inicio [data-seccion]')) s.hidden = s.dataset.seccion !== cual;
    $('quien-juega').hidden = cual !== 'principal'; // el jugador va en la esquina, solo en la entrada
    $('presentacion').classList.toggle('ancho', cual === 'tienda' || cual === 'partidas' || cual === 'personajes' || cual === 'ayuda' || cual === 'pruebas' || cual === 'heroe');
    $('presentacion').classList.toggle('en-heroe', cual === 'heroe');
    $('presentacion').classList.toggle('en-tienda', cual === 'tienda');
    $('presentacion').classList.toggle('en-ayuda', cual === 'ayuda');
    requestAnimationFrame(() => this.acomodar(cual)); // recién cuando ya está todo puesto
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
    $('tienda-detalle').textContent = `Lo que llevás a cada partida, y la tienda para sumar más. Tenés ${perfil.brasas} brasas.`;
    this.renombrando = this.quitando = null;
    this.mostrarQuienJuega();
    if (cual === 'personajes') this.listarPersonajes();
    if (cual === 'nueva') this.opciones();
    if (cual === 'heroe') this.vocacion ??= new Vocacion($('nueva-heroe'), perfil.heroe, (elegida) => { perfil.heroe = { ...elegida }; });
    // El episodio 2 no se nombra hasta ganar el primero. El diario recuerda a quien ganó antes de que se anotara en el perfil.
    if (!perfil.gano && ganoExpansion()) { perfil.gano = true; guardarPerfil(); }
    $('jugar-episodio2').hidden = !perfil.gano;
    $('jugar-episodio2').querySelector('b').textContent = this.ganada ? `Acto 2, con tu héroe nivel ${this.ganada.estado.heroe.nivel}` : 'Acto 2, con un héroe prestado';
    $('jugar-episodio2').querySelector('small').textContent = !this.ganada ? 'No hay ninguna partida ganada del acto uno guardada, así que no viene tu héroe: elegís uno y arranca con equipo parejo y todo por elegir.' : `El final de la oscuridad. Seguís con el héroe de ${this.ganada.estado.nombre ? `"${this.ganada.estado.nombre}"` : 'tu última partida ganada'}: nivel ${this.ganada.estado.heroe.nivel}, con todo lo que elegiste.`;
    if (cual === 'partidas') this.listarPartidas();
    if (cual === 'pruebas') this.pruebas.mostrar(this.guardadas);
    if (cual === 'tienda') this.tienda.mostrar();
    if (cual === 'ayuda') this.ayuda.mostrar();
    else this.ayuda.cambiando = null; // si se fue de Controles con una acción esperando su tecla, la próxima tecla que apretara en cualquier lado quedaba asignada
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

  /** Las reglas que cambian todo, de las que ya se destrabaron. En Oleadas y Asedio cada torre ya aprende sola: esa queda prendida y no se toca. */
  reglas() {
    const abiertas = Object.keys(REGLAS).filter(reglaAbierta);
    const muros = perfil.laberintos === REGLAS.laberintos.prendida[0];
    $('reglas').hidden = !abiertas.length;
    $('reglas').firstElementChild.textContent = abiertas.length > 1 ? 'Dos reglas que cambian todo' : 'Una regla que cambia todo';
    $('op-reglas').innerHTML = abiertas.map((regla) => llaveDe(regla, perfil[regla], { fija: regla === 'experiencia' && this.modo !== 'expansion', recomendada: regla === 'experiencia' && muros })).join('');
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
