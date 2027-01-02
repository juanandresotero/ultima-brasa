// "La historia hasta acá": una ventana que se abre en medio de la partida, con el juego en espera. Tiene cinco partes: lo que pasó, momento por
// momento y con su dibujo; el camino, paso por paso; a quiénes se fue conociendo; los lugares que se descubrieron; y las cartas de las ruinas. Siempre lo mismo: a la izquierda se mira, a la derecha se lee.
import { caminosDe } from '../datos-camino.js';
import { conocidos, hastaAca, lugares } from '../datos-cronica.js';
import { HALLAZGOS, RELATOS, RELATOS_CARCEL } from '../datos.js';
import { RECUERDOS } from '../datos-historia.js';
import { agrupar } from './base.js';
import { lugarPintado } from './camino-pintado.js';
import { escenaDe, retrato, tinta } from './cronica-escenas.js';
import { accionDe } from './controles.js';
import { comoSeVe } from './heroe.js';
import { perfil } from './perfil.js';
import { simboloSVG } from './simbolos.js';
import { sonar } from './sonido.js';
import { ESCENAS } from './tutorial-escenas.js';
import { Fotos, pintarEscena } from './tutorial.js';

const $ = (id) => document.getElementById(id);
const NUMEROS = ['', 'Acto uno', 'Acto dos', 'Acto tres'];
const CARTAS = [['En las ruinas del mundo', RELATOS], ['En las paredes de la cárcel', RELATOS_CARCEL]];

const PLACA = Object.fromEntries(Object.keys(HALLAZGOS).map((que) => [que, new URL(`../arte/lugar-${que}.webp`, import.meta.url).href]));

/** Lo último que pasó, en corto: el primer párrafo de la última tarjeta, sin marcas. */
export const loUltimo = (estado) => hastaAca(estado).at(-1).texto.split('\n')[0].replace(/<\/?b>/g, '');
/** El libro abierto del botón Historia, con una llama en la página. */
export const LIBRO = '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M20 9C15 4 8 3 2 4.500v25C8 28 15 29 20 33c5-4 12-5 18-3.500v-25C32 3 25 4 20 9z" fill="#8f3226"/><path d="M20 9.500C16 5.500 10 4.500 4.500 5.500v21.500C10 26 16 27 20 30.500z" fill="#fffaf0"/><path d="M20 9.500c4-4 10-5 15.500-4v21.500C30 26 24 27 20 30.500z" fill="#f3e2b8"/><path d="M7 11q5-.5 10 2M7 15.500q5-.5 10 2M7 20q5-.5 10 2" fill="none" stroke="#a88350" stroke-width="1.500"/><path d="M28 9c4 4 4.500 6.500 3.500 9.500-1 3-6 3-7 0-.7-2 0-3.500 1.200-4.700.2 1.500 1 2 1.600 1.700.8-1.500-.3-3.700.7-6.500z" fill="#e8641b"/><path d="M28 15c1.500 1.700 1.600 3 1 4.200-.5.900-2 .900-2.500 0-.4-1.200.6-2 1.500-4.200z" fill="#ffd27a"/></svg>';
/** ¿Pasó algo en el cuento desde la última vez que se abrió el libro? */
export const hayNovedad = (estado) => hastaAca(estado).length > (estado.historiaLeida ?? 3); // los tres primeros los cuenta el tutorial

export class Cronica {
  constructor(iconos, alCerrar) {
    Object.assign(this, { iconos, alCerrar, fotos: new Fotos(iconos.modelos) });
    $('cronica-cerrar').onclick = () => this.cerrar();
    $('cronica-antes').onclick = () => this.ir(this.n - 1);
    $('cronica-sigue').onclick = () => this.ir(this.n + 1);
    $('cronica').onclick = (e) => {
      const b = e.target.closest('[data-parte], [data-n]');
      if (e.target === $('cronica')) this.cerrar();
      else if (b?.dataset.parte) this.ver(b.dataset.parte);
      else if (b) this.ir(Number(b.dataset.n));
    };
    addEventListener('keydown', (e) => {
      if (!this.abierta) return;
      e.stopImmediatePropagation(); // el juego no se entera de nada mientras se lee
      const tecla = e.key.toLowerCase();
      if (tecla === 'arrowright') this.ir(this.n + 1);
      else if (tecla === 'arrowleft') this.ir(this.n - 1);
      else if (!e.repeat && (tecla === 'escape' || accionDe(tecla) === 'historia')) { e.preventDefault(); this.cerrar(); }
    }, true);
  }

  get abierta() {
    return !$('cronica').hidden;
  }

  /** Se abre en `donde` ({ parte, que }: una carta por su número o un lugar por su clase), o en lo primero que todavía no se leyó. */
  abrir(estado, donde) {
    const momentos = hastaAca(estado);
    const leidos = estado.historiaLeida ?? 0;
    const { ya, faltan } = conocidos(estado);
    const va = estado.episodio ?? 1;
    // Las que se vieron pero siguen esperando en el mapa: se leen recién cuando el héroe las recoge.
    const tirada = (i, k) => i === (va === 2 ? 1 : 0) && (estado.hallazgos ?? []).some((h) => h.sinLeer && h.carta === k);
    this.estado = estado;
    this.leidos = leidos;
    this.faltan = faltan;
    this.cartas = CARTAS.flatMap(([donde, todas], i) => (i && va < 2 && !perfil.cartas[1] ? [] : todas.map((texto, k) => ({ donde, i, k, texto, esta: k < perfil.cartas[i] && !tirada(i, k), tirada: tirada(i, k) }))));
    this.caminos = caminosDe(estado);
    const camino = this.caminos.flatMap((c) => c.pasos.flatMap((p, i) => (p.como === 'falta' ? [] : [{ ...p, i, camino: c }])));
    this.partes = { paso: momentos, camino, gente: ya, lugares: lugares(estado), cartas: this.cartas };
    estado.historiaLeida = momentos.length;
    $('cronica').hidden = false;
    const cual = !donde ? -1 : donde.parte === 'cartas' ? this.cartas.findIndex((c) => c.k === donde.que && c.i === (va === 2 ? 1 : 0)) : this.partes.lugares.findIndex((l) => l.que === donde.que);
    if (cual >= 0) this.ver(donde.parte, cual);
    else this.ver('paso', Math.min(leidos, momentos.length - 1));
    $('cronica-sigue').focus({ preventScroll: true });
    cancelAnimationFrame(this.pedido);
    this.pedido = requestAnimationFrame(() => this.cuadro());
  }

  /** `parte`: 'paso', 'camino', 'gente', 'lugares' o 'cartas'. */
  ver(parte, n) {
    this.parte = parte;
    this.actoVisto = null;
    for (const b of document.querySelectorAll('#cronica [data-parte]')) b.classList.toggle('activa', b.dataset.parte === parte);
    $('cronica').dataset.va = parte;
    const encontradas = this.cartas.filter((c) => c.esta).length;
    this.ir(n ?? (parte === 'camino' ? this.partes.camino.length - 1 : parte === 'cartas' ? Math.max(0, this.cartas.findLastIndex((c) => c.esta)) : 0), true);
    $('cronica-cuenta').textContent = parte === 'cartas' ? `${encontradas} de ${this.cartas.length} encontradas` : parte === 'gente' ? !this.partes.gente.length ? '' : (this.faltan ? `Conociste a ${this.partes.gente.length}. ${this.faltan === 1 ? 'Falta alguien' : 'Faltan más'}` : 'Los conociste a todos') : '';
  }

  ir(n, parteNueva = false) {
    const lista = this.partes[this.parte];
    if ((n < 0 || n >= lista.length) && !(parteNueva && !lista.length)) return;
    this.n = n;
    this.desde = performance.now();
    this.escena = null;
    $('cronica-texto').innerHTML = { paso: (m) => this.contarMomento(m), camino: (p) => this.contarPaso(p), gente: (p) => this.contarQuien(p), lugares: (l) => this.contarLugar(l), cartas: (c) => this.contarCarta(c) }[this.parte](lista[n]);
    $('cronica-indice').innerHTML = this.indice();
    $('cronica-antes').disabled = n <= 0;
    $('cronica-sigue').disabled = n >= lista.length - 1;
    $('cronica-lugar').textContent = lista.length ? `${n + 1} de ${lista.length}` : '';
    const hoja = $('cronica-texto');
    hoja.style.animation = 'none'; void hoja.offsetWidth; hoja.style.animation = '';
    hoja.scrollTop = 0;
    $('cronica-indice').querySelector('.activa')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    sonar('pagina');
  }

  /** Lo que se toca para saltar a otro lado: los momentos por acto, las caras o las cartas. */
  indice() {
    const actual = (i) => (i === this.n ? ' activa' : '');
    if (this.parte === 'gente') {
      const h = this.estado.heroe;
      const cara = (q) => (q === 'heroe' ? h ? this.iconos.heroe(h) : '' : q === 'zorro' ? this.iconos.zorro(this.estado.mascota?.pelaje) : this.iconos.criatura(q));
      return this.partes.gente.map((p, i) => `<button class="cara${actual(i)}" data-n="${i}"><i class="dibujo ${cara(p.quien)}"></i>${p.nombre}</button>`).join('') + (this.faltan ? '<span class="cara falta"><i>?</i>Por conocer</span>' : '');
    }
    if (this.parte === 'lugares') { // cada clase de lugar en su placa: su pintura, cuántos van y qué dan. Los que faltan, a oscuras
      const faltan = Object.keys(HALLAZGOS).length - this.partes.lugares.length;
      return `<div class="placas">${this.partes.lugares.map((l, i) => `<button class="placa-lugar${actual(i)}" data-n="${i}" style="--foto: url(${PLACA[l.que]})"><em>${l.dio.length}</em><span><b>${l.nombre}</b>${HALLAZGOS[l.que].da}</span></button>`).join('')}${'<span class="placa-lugar falta"><em>?</em><span><b>Sin descubrir</b>Algo brilla todavía en lo oscuro</span></span>'.repeat(faltan)}</div>`;
    }
    if (this.parte === 'cartas') return this.cartas.map((c, i) => `${c.k ? '' : `<small>${c.donde}</small>`}<button class="sobre${actual(i)}${c.esta ? '' : ' falta'}" data-n="${i}" aria-label="Carta ${i + 1}${c.esta ? '' : ', sin encontrar'}">${c.esta ? tinta(c.i, c.k) : ''}<b>${c.k + 1}</b></button>`).join('');
    let acto = 0;
    if (this.parte === 'camino') {
      const faltan = this.caminos.at(-1).pasos.filter((p) => p.como === 'falta').length;
      return `<div class="hitos">${this.partes.camino.map((p, i) => { const corte = p.camino.acto !== acto ? `<small>${NUMEROS[acto = p.camino.acto]}: ${p.camino.titulo}</small>` : ''; return `${corte}<button class="hito paso ${p.como}${actual(i)}" data-n="${i}">${simboloSVG(p.que)}<em>${p.camino.acto}.${p.i + 1}</em> ${p.corto}</button>`; }).join('')}${faltan ? `<span class="hito paso falta">${faltan === 1 ? 'Queda un paso más' : `Quedan ${faltan} pasos más`}</span>` : ''}</div>`;
    }
    // Numeradas de corrido, para que se sepa en qué orden se leen, y cada acto empieza arriba de su columna.
    const actos = agrupar(this.partes.paso.map((m, i) => ({ ...m, i })), (m) => m.acto);
    return `<div class="hitos actos">${[...actos].map(([n, ms]) => `<section><small>${NUMEROS[n]}</small>${ms.map((m) => `<button class="hito numero${actual(m.i)}${m.i >= this.leidos ? ' nuevo' : ''}" data-n="${m.i}"><i>${m.i + 1}</i>${m.titulo}</button>`).join('')}</section>`).join('')}</div>`;
  }

  contarMomento({ acto, parte, titulo, texto, duda, dibujo, eje }) {
    this.escena = escenaDe(dibujo);
    const parrafos = texto.split('\n').map((p) => `<p>${p}</p>`).join('');
    return `<small>${NUMEROS[acto]}: ${parte}</small><h3>${titulo}</h3>${eje ? `<p class="eje"><b>${eje[0].replace(/\d+/, (n) => `${acto}.${n}`)}</b>${eje[1]}</p>` : ''}${parrafos}${duda ? `<p class="duda">${duda}</p>` : ''}`;
  }

  /** Un paso del camino. El dibujo es el del acto entero; al pasar de un paso a otro del mismo acto ya no se vuelve a armar. */
  contarPaso({ i, camino, como, nombre, texto, explica, relato }) {
    if (this.actoVisto !== camino.acto) Object.assign(this, { actoVisto: camino.acto, armado: performance.now() });
    this.desde = this.armado;
    this.escena = { pintar: (c, t, s) => ESCENAS.camino.pintar(c, t, { ...s, camino, elegido: i }) };
    return `<small>${NUMEROS[camino.acto]}: ${camino.acto > 2 ? 'noche' : 'misión'} ${camino.acto}.${i + 1} de ${camino.acto}.${camino.pasos.length}</small><h3>${nombre}</h3><p>${relato}</p><p class="hacer ${como}"><b>${como === 'ahora' ? 'Lo que toca ahora' : 'Hecho'}</b>${explica ?? texto}</p>`;
  }

  contarQuien(p) {
    if (!p) {
      this.escena = escenaDe('nucleo');
      return '<h3>Todavía a nadie</h3><p>Acá van a ir quedando los que conozcas. Dicen que hay alguien con vida allá afuera, en lo oscuro.</p>';
    }
    const sabe = RECUERDOS.find((r) => r.de === p.quien);
    const conto = sabe && (!p.texto || (perfil.recuerdos.includes(p.quien) && (p.quien !== 'ella' || this.estado.amanecio || this.estado.episodio > 1) && (p.quien !== 'dueno' || (this.estado.amanecio || this.estado.fase === 'victoria'))));
    this.escena = retrato(p.quien, p.quien === 'heroe' && this.estado.heroe ? comoSeVe(this.estado.heroe) : null);
    return `<small>${p.es}</small><h3>${p.nombre}</h3><p>${conto ? sabe.relato : p.texto}</p>${p.mas ? `<p>${p.mas}</p>` : ''}${p.juego ? `<p class="hacer juego"><b>En el juego</b>${p.juego}</p>` : ''}${conto ? `<p class="duda">${sabe.queda}</p>` : ''}`;
  }

  contarLugar(l) {
    this.escena = this.estado.episodio === 2 ? lugarPintado(l?.que ?? 'ruina', 2) : escenaDe(`lugar:${l?.que ?? 'ruina'}`); // las pinturas son del mundo de arriba: en la cárcel no hay bosque
    if (!l) return '<h3>Todavía ninguno</h3><p>Donde algo brilla en lo oscuro hay un lugar del mundo viejo. Acercale la luz y va a quedar anotado acá.</p>';
    return `<small>${l.dio.length === 1 ? 'Encontraste uno' : `Encontraste ${l.dio.length}`}</small><h3>${l.nombre}</h3><p>${l.texto}</p><ul class="dio">${l.dio.slice(-6).map((d) => `<li>${d}</li>`).join('')}</ul>`;
  }

  contarCarta({ donde, i, k, texto, esta, tirada }) {
    return `<small>${donde}</small><h3>${esta ? `Carta ${k + 1}` : tirada ? 'Te espera en el mapa' : 'Sin encontrar'}</h3><div class="papel${esta ? '' : ' falta'}">${esta ? tinta(i, k) : ''}<p>${esta ? texto : tirada ? 'Ya la viste: está flotando sobre una ruina. Falta que el héroe pase a buscarla.' : 'Esta sigue allá afuera, entre las piedras de alguna ruina.'}</p></div>`;
  }

  cuadro() {
    if (!this.abierta) return;
    this.pedido = requestAnimationFrame(() => this.cuadro());
    if (this.escena) pintarEscena($('cronica-dibujo'), this.escena, (performance.now() - this.desde) / 1000, { fotos: this.fotos });
  }

  cerrar() {
    $('cronica').hidden = true;
    cancelAnimationFrame(this.pedido);
    this.alCerrar();
  }
}
