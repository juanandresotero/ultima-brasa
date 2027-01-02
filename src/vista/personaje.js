import { ARMAS, EVOLUCIONES, FORJA, HEROE, MANOS, MASCOTA, PODERES, ROPA, TECLAS_PODER } from '../datos.js';
import { nombreTecla, teclaDe } from './controles.js';
import { loGuardado } from './actos.js';
import { cofreDe, hayCofre, trabaCofre } from '../reglas/cofre.js';
import { dichoDeVeta, loDeLaLlama } from './imbuir.js';
import { armaDe, atributosHeroe, comoSeGana, cristalDe, dadoPorFusion, esMagica, esRara, evolucion, fusionesDe, evolucionTrabada, magiaDe, nombrePieza, paraSubirHeroe, poderesDe, porElegir, rasgosDe, valorGrado, vivo } from '../reglas/heroe.js';
import { casillasMochila, juntar, medida, ocupadas } from '../reglas/mochila.js';
import { esMejor, ventaja } from '../reglas/equipo.js';
import { costoForja, nivelForja, trabaForja } from '../reglas/forja.js';
import { forjaAbierta } from '../reglas/heroe.js';
import { aguante, costoAlas, nivelAlas, velocidadAlas } from '../reglas/vuelo.js';
import { simboloSVG } from './simbolos.js';
import { enLaOtra, nombreVocacion, noCuenta, sirveAhora } from '../reglas/vocacion.js';
import { costoFusion, parejaDe, piezaEn, seFusiona, trabaFusion } from '../reglas/fusion.js';
import { placasHeroe } from './datos-heroe.js';
import { laminaPieza, piezaParada } from './laminas.js';
import { Arrastre } from './arrastre.js';
import { nicho, RETABLO } from './nichos.js';
import { CANDADO as CANDADO_PODER, emblema, tinte } from './poderes-dibujos.js';
import { limpio, Vocacion } from './vocacion.js';
import { TACTIL } from './tactil.js';

// Los dibujos chicos de los botones de la mochila: el yunque de la Forja y las dos piezas de la Fusión.
const dibujo = (d) => `<svg viewBox="0 0 64 64" aria-hidden="true">${d}</svg>`;
const ARCON = dibujo('<path d="M6 27C6 13 14 9 32 9s26 4 26 18z" fill="#a8692f"/><path d="M6 31h52v23H6z" fill="#7d4a20"/><path d="M6 26h52v6H6z" fill="#dfe6ea"/><path d="M13 12h6v42h-6zM45 12h6v42h-6z" fill="#98a4ab"/><path d="M26 24h12v15H26z" fill="#ffb658"/><path d="M30 29h4v6h-4z" fill="#22150a"/>');
const YUNQUE = dibujo('<path d="M6 20h46c0 9-7 14-16 14v9h9v11H17V43h9v-9C15 34 6 30 6 20z" fill="#98a4ab"/><path d="M30 20h22c0 9-7 14-16 14v9h9v11H30z" fill="#4c575e"/><path d="M52 20h9l-9 8z" fill="#98a4ab"/><path d="M6 16h55v5H6z" fill="#dfe6ea"/><path d="M38 3l13 5-3 8-13-5z" fill="#ffb658"/><path d="M44 5l7 3-3 8-7-3z" fill="#c46a1a"/>');
const JUNTAS = dibujo('<path d="M22 12 38 32 22 52 6 32z" fill="#ffb658"/><path d="M22 12 38 32 22 52z" fill="#c46a1a"/><path d="M42 12 58 32 42 52 26 32z" fill="#ffe2a1"/><path d="M42 12 58 32 42 52z" fill="#ff9d3c"/><path d="M32 23v18M23 32h18" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/>');
// El campamento pintado (src/arte/fogon.webp): la pintura trae el fogón apagado, y acá se le prende. Todo va en partes de 100 de la pintura.
// Una llama: tres lenguas, de la más ancha a la más clara, que se mueven cada una a su ritmo.
const LLAMA = '<path d="M30 90C6 82 6 54 23 37c1 13 7 15 9 15-3-19 6-36 19-45-2 17 6 26 13 36 9 17 2 39-17 47z" fill="#ff7a1a"/><path d="M30 90c-13-6-13-23-3-34 1 8 4 10 6 10-1-12 4-21 11-27 0 11 4 15 8 21 4 11 0 24-11 30z" fill="#ffc46b"/><path d="M31 90c-7-3-7-13-1-19 2 6 5 4 5-4 6 6 9 16 0 23z" fill="#fff3d0"/>';
const llama = (x, y, ancho, giro = 0, clase = '') => `<svg class="llama ${clase}" viewBox="4 4 60 88" style="left: ${x}%; top: ${y}%; width: ${ancho}%; --giro: ${giro}deg">${LLAMA}</svg>`;
const chispas = (x0, ancho, y, cuantas, semilla) => Array.from({ length: cuantas }, (_, i) => `<i class="chispa" style="left: ${(x0 + ((i * 37 + semilla) % 100) / 100 * ancho).toFixed(1)}%; bottom: ${100 - y}%; --d: ${((i * 0.9 + semilla) % 5).toFixed(1)}s; --v: ${4 + (i % 4)}s; --c: ${((i * 53) % 60) - 30}px"></i>`).join('');
// El fogón, en el medio; y Ascua, que es de fuego: le arden la cola y el lomo, y la rodea su propio resplandor.
const FUEGO_FOGON = `<i class="lumbre"></i>${llama(49.8, 77.8, 11)}${llama(47.2, 78.2, 5, -8, 'chica')}${llama(52.4, 78.2, 4.6, 9, 'chica')}${chispas(46, 8, 62, 9, 3)}`;
const FUEGO_ZORRA = `<i class="lumbre de-zorra"></i>${llama(23.9, 70.5, 5.6, -24)}${llama(25.6, 74.5, 3.6, -40, 'chica')}${llama(27.2, 66.5, 2.6, -32, 'chica')}${chispas(23, 9, 58, 5, 11)}`;
const foto = (nombre) => new URL(`../arte/${nombre}.webp`, import.meta.url).href;
const FOTO_FOGON = foto('fogon');
const $ = (id) => document.getElementById(id);
const RANURAS = Object.keys(HEROE.piezas);
const QUE_SUBE = { arma: 'daño', armadura: 'vida', amuleto: 'ki', casco: 'vida', guantes: 'daño', rodilleras: 'velocidad', botas: 'velocidad', escudo: 'bloqueo' };
/** El color de una pieza es el de su grado de magia: marrón, azul, verde o el violeta de las reliquias. */
const color = (p) => HEROE.magias[magiaDe(p)].color;
/** Qué sube una pieza y cuánto. Un carcaj y un grimorio no frenan golpes: suman lo suyo por nivel. */
const DE_MANO = { cadencia: 'golpes por segundo', poder: 'daño de poderes' };
function sube(p) {
  const [de, n] = Object.entries(MANOS[p.clase]?.porGrado ?? {})[0] ?? [];
  return de ? [Math.round(n * valorGrado(p.grado) * 100), DE_MANO[de]] : [cuanto(p), QUE_SUBE[p.ranura]];
}
const cuanto = ({ ranura, grado }) => Math.round(HEROE.piezas[ranura][1] * valorGrado(grado) * 100);

// Lo que cambia al ponerse una pieza: cómo se llama, cuánto vale y con cuántos decimales se muestra.
const NUMEROS = [
  ['daño', (a) => a.golpe * a.fuerza, 0], ['golpes/s', (a) => a.cadencia, 1], ['alcance', (a) => a.alcance, 1], ['a la vez', (a) => a.blancos, 0],
  ['vida', (a) => a.vidaMax, 0], ['ki', (a) => a.kiMax, 0], ['velocidad', (a) => a.velocidad, 1], ['luz', (a) => a.luzMax, 1], ['% de bloqueo', (a) => a.bloqueo * 100, 0],
  ['% de daño de poderes', (a) => a.poder * 100, 0], ['% que frena sin cubrirse', (a) => a.freno * 100, 0], ['% de parar un golpe entero', (a) => a.para * 100, 0],
  // Lo que dan las habilidades y no se ve en los números de arriba. En los que llevan `true`, menos es mejor.
  ['% de cura al pegar', (a) => a.robo * 100, 0], ['% que devuelve de cada golpe', (a) => a.espinas * 100, 0], ['% de espera de los poderes', (a) => a.espera * 100, 0, true],
  ['% de ki que le gasta lo oscuro', (a) => (a.kiEnSombra / HEROE.kiEnSombra) * 100, 0, true], ['% de recarga de ki', (a) => (a.kiEnLuz / HEROE.kiEnLuz) * 100, 0], ['% de cura en la luz', (a) => (a.curaEnLuz / HEROE.curaEnLuz) * 100, 0],
  ['casillas desde donde lo ven', (a) => a.vista, 1, true],
];
export const CANDADO = '<svg class="candado" viewBox="0 0 16 16" aria-label="Bloqueada"><path d="M4.500 8V5.200a3.500 3.500 0 0 1 7 0V8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.500 7.500h11V15h-11z" fill="currentColor"/></svg>';
// Lo que hace una pieza, un renglón por cosa: sus habilidades, lo que suma por ser ropa de su clase y cada nivel de fusión.
// La de una reliquia viene en una sola frase: se parte, así se ve que son varias.
const enPartes = (texto) => texto.replace(/\.$/, '').split(/,\s+y\s+|,\s+|\s+y\s+/).map((t) => t.replace(/^./, (l) => l.toUpperCase()));
function poderesDePieza(h, p) {
  const propios = rasgosDe(p).flatMap((r) => (esMagica(p) ? enPartes(r.texto).map((t) => ['Ancestral', t]) : [[r.nombre, r.texto.replace(/\.$/, '')]]));
  const ropa = p.de ? [ROPA[p.de].texto.split(': ')].map(([clase, que]) => [clase, que.replace(/^./, (l) => l.toUpperCase()).replace(/\.$/, '')]) : [];
  const fusiones = fusionesDe(p).map((d, i) => [`Fusión +${i + 1}`, d.texto]);
  const arma = p.ranura === 'arma' ? [[armaDe(p).nombre, armaDe(p).texto.replace(/\.$/, '')]] : [];
  const aviso = sirveAhora(h, p) ? '' : `<li class="no-cuenta">${MANOS[enLaOtra({ escudo: p })].aviso}.</li>`;
  const veta = p.veta ? [dichoDeVeta(p)] : [];
  return aviso + ([...veta, ...propios, ...ropa, ...fusiones, ...arma].map(([nombre, que]) => `<li><b>${nombre}</b>${que}</li>`).join('') || '<li class="nada">Sin habilidades: es una pieza normal.</li>');
}
/** Lo que dice el cartelito de una pieza: su nombre, en el color de su magia, y qué es. */
const rotulo = (p) => `<u style='color: ${color(p)}'>${nombrePieza(p)}</u>|${HEROE.magias[magiaDe(p)].nombre}, de nivel ${p.grado}.`;
const nivelCon = (p) => `${p.grado}${p.fusion ? `<i>+${p.fusion}</i>` : ''}`;
const enCosto = (estado, costo) => Object.entries(costo).map(([r, n]) => `<span class="${estado.recursos[r] < n ? 'falta' : ''}"><i class="punto ${r}"></i>${n}</span>`).join('');


/** Pantalla del héroe: él con lo que lleva puesto, la mochila en casilleros, y su camino de evolución. */
export class Personaje {
  constructor(partida, html) {
    this.partida = partida;
    this.html = html;
    this.mirando = null; // qué pieza se ve en detalle: el nombre de una ranura o un lugar de la mochila
    this.rompiendo = false; // modo de romper tocando: cada pieza que se toca se vuelve cristal
    this.filtro = ''; // qué se ve en la mochila: una ranura, un tipo de arma ('arma hacha') o, vacío, todo
    this.dudosa = null; // la pieza rara que tocó una vez en ese modo: esas piden dos toques
    this.enCofre = false; // en vez de la mochila se ve el cofre de la base
    this.forjando = false; // en vez de la ficha se ve la Forja
    this.forjada = null; // lo último que salió de ella, y cómo le queda
    this.fusionando = false; // o la Fusión, que solo hay en Brutal
    $('personaje').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return TACTIL && e.target.closest('.bolsa') ? this.llevarA(e) : undefined;
      const { ver, equipar, desarmar, filtro, fijar, forjar, fusionar, guardar, sacar } = b.dataset;
      if ('arbolPoderes' in b.dataset) { this.alternar(false); partida.interfaz.poderes.alternar(true); return; }
      if (b.id === 'per-romper') { if (partida.ordenar({ tipo: 'desarmarPeores', ...this.soloDe() })) this.mirando = null; return; }
      if (b.id === 'per-tocando') { this.rompiendo = !this.rompiendo; this.forjando = this.fusionando = false; this.dudosa = this.mirando = null; return; }
      if (b.id === 'per-cofre') return this.verCofre(!this.enCofre);
      if (guardar) { if (partida.ordenar({ tipo: 'guardarEnCofre', indice: Number(guardar) })) this.mirando = null; return; }
      if (sacar) return this.sacar(Number(sacar));
      if (b.id === 'per-ordenar') { this.partida.ordenar({ tipo: this.enCofre ? 'acomodarCofre' : 'ordenarMochila' }); return; }
      if ('llama' in b.dataset) { this.alternar(false); partida.interfaz.imbuir.pedir(); return; }
      if ('alas' in b.dataset) { this.partida.ordenar({ tipo: 'mejorarAlas' }); return; }
      if (b.id === 'per-forja' && !forjaAbierta(this.partida.estado.heroe)) return;
      if (b.id === 'per-forja') { this.forjando = !this.forjando; this.rompiendo = this.fusionando = false; this.forjada = this.dudosa = this.mirando = null; return; }
      if (b.id === 'per-fusion') { this.fusionando = !this.fusionando; this.rompiendo = this.forjando = false; this.dudosa = null; return; }
      if (fusionar) return this.fusionar();
      if (forjar) return this.forjar(forjar);
      if (this.rompiendo && ver && !RANURAS.includes(ver)) return this.romper(Number(ver));
      if (filtro !== undefined) { this.filtro = this.filtro === filtro ? '' : filtro; if (typeof this.mirando === 'number') this.mirando = null; return; }
      if (ver) this.forjando = false;
      if (fijar) this.fijar(fijar);
      else if (b.classList.contains('cerrar')) this.alternar(false);
      else if (ver) { const cual = RANURAS.includes(ver) ? ver : Number(ver); this.mirando = this.mirando === cual ? null : cual; } // tocarla otra vez la suelta
      else if (equipar) this.poner(Number(equipar));
      else if (desarmar && partida.ordenar({ tipo: 'desarmar', indice: Number(desarmar) })) this.mirando = null;
    };
    // Clic derecho: bloquearla o soltarla.
    $('personaje').oncontextmenu = (e) => {
      e.preventDefault();
      if (this.arrastre.va?.fantasma) return; // con el dedo, dejarlo apoyado es levantar la pieza
      const lugar = e.target.closest('[data-ver]');
      if (lugar && !(this.enCofre && lugar.closest('.bolsa'))) this.fijar(lugar.dataset.ver);
    };
    // Doble clic: ponérsela directamente.
    $('personaje').ondblclick = (e) => {
      const lugar = e.target.closest('#per-mochila [data-ver]');
      if (lugar && this.enCofre) this.sacar(Number(lugar.dataset.ver));
      else if (lugar && !this.rompiendo) this.poner(Number(lugar.dataset.ver));
    };
    this.arrastre = new Arrastre($('personaje'), {
      heroe: () => partida.estado.heroe,
      bolsa: () => this.bolsa(partida.estado.heroe),
      puede: () => !this.rompiendo && vivo(partida.estado),
      filtrada: () => Boolean(this.filtro),
      soltar: (orden) => {
        const salio = partida.ordenar(orden);
        if (salio && !['moverPieza', 'acomodarCofre'].includes(orden.tipo)) this.mirando = null;
        if (salio && orden.tipo === 'quitarPieza') this.filtro = ''; // que se vea adónde fue
        this.actualizar(partida.estado);
      },
    });
    $('per-clase').onclick = () => this.elegirClase(true);
    $('per-mio').onclick = () => partida.verTienda('mio');
    $('clase-despues').onclick = () => this.elegirClase(false);
    $('clase-listo').onclick = () => { if (partida.ordenar({ tipo: 'vocacion', ...this.vocacion.elegida, nombre: this.vocacion.elegida.nombre || undefined })) this.elegirClase(false); };
    $('heroe-cara').onclick = $('heroe-equipo').onclick = () => this.alternar();
  }

  get abierto() {
    return !$('personaje').hidden;
  }

  /** Las partidas de antes de que hubiera clases pueden elegir una, una sola vez. */
  elegirClase(abrir) {
    $('elegir-clase').hidden = !abrir;
    if (abrir) this.vocacion ??= new Vocacion($('clase-cartas'), {});
  }

  /** Lo que se ve en la grilla: la mochila, que va con él, o el cofre. */
  bolsa(h) {
    return this.enCofre ? cofreDe(h) : h;
  }

  verCofre(ver) {
    const motivo = ver && trabaCofre(this.partida.estado);
    if (motivo) return this.partida.interfaz.avisar(motivo);
    this.enCofre = ver;
    this.forjando = this.fusionando = this.rompiendo = false;
    this.filtro = '';
    this.mirando = this.dudosa = null;
  }

  sacar(indice) {
    if (this.partida.ordenar({ tipo: 'sacarDelCofre', indice })) this.mirando = null;
  }

  fijar(donde) {
    this.partida.ordenar({ tipo: 'fijar', donde: RANURAS.includes(donde) ? donde : Number(donde) });
  }

  /** Un toque en el modo de romper. Las verdes y violetas piden un segundo toque, y no vale si es el rebote del primero. */
  romper(indice) {
    const { estado } = this.partida;
    const p = estado.heroe.mochila[indice];
    if (!p) return;
    if ((esRara(p) || p.fusion) && !p.fija && (this.dudosa?.p !== p || performance.now() - this.dudosa.en < 350)) {
      if (this.dudosa?.p !== p) this.dudosa = { p, en: performance.now() };
    } else {
      this.dudosa = null;
      this.partida.ordenar({ tipo: 'desarmar', indice });
    }
    this.actualizar(estado); // en el acto: si no, el toque siguiente caería sobre los lugares viejos
  }

  /** Sale una pieza nueva. Se compara con la que llevaba antes de que se la ponga. */
  forjar(ranura) {
    const { estado } = this.partida;
    const h = estado.heroe;
    const antes = { ...h, piezas: { ...h.piezas } };
    const tenia = new Set([...h.mochila, ...Object.values(h.piezas)]);
    if (!this.partida.ordenar({ tipo: 'forjar', ranura })) return;
    const pieza = [...h.mochila, ...Object.values(h.piezas)].find((p) => p && !tenia.has(p));
    this.forjada = { pieza, mejora: antes.piezas[ranura] ? Math.round(ventaja(antes, pieza) * 100) : null };
    this.actualizar(estado);
  }

  /** Sube la pieza elegida y la sigue mostrando, aunque su lugar en la mochila haya cambiado. */
  fusionar() {
    const { estado } = this.partida;
    const p = piezaEn(estado.heroe, this.mirando);
    if (!this.partida.ordenar({ tipo: 'fusionar', donde: this.mirando })) return;
    if (typeof this.mirando === 'number') this.mirando = estado.heroe.mochila.indexOf(p);
    this.actualizar(estado);
  }

  /** Con el dedo: la pieza que se está mirando va a la casilla vacía que se toca. */
  llevarA(e) {
    if (typeof this.mirando !== 'number' || this.rompiendo || this.filtro) return;
    const r = e.target.closest('.bolsa').getBoundingClientRect();
    const lado = r.width / HEROE.mochila.ancho;
    this.partida.ordenar({ tipo: this.enCofre ? 'acomodarCofre' : 'moverPieza', indice: this.mirando, x: Math.floor((e.clientX - r.left) / lado), y: Math.floor((e.clientY - r.top) / lado) });
  }

  poner(indice) {
    const { heroe } = this.partida.estado;
    const ranura = heroe.mochila[indice]?.ranura;
    if (!vivo(this.partida.estado)) this.partida.interfaz.avisar('Tu héroe está caído');
    else if (this.partida.ordenar({ tipo: 'equipar', indice })) this.mirando = ranura;
  }

  alternar(abrir = !this.abierto) {
    const { heroe } = this.partida.estado;
    if (abrir && (!heroe || heroe.cautivo)) {
      this.partida.interfaz.avisar(heroe ? 'Todavía no encontraste al héroe' : 'En esta partida no hay héroe');
      return;
    }
    $('personaje').hidden = !abrir;
    this.elegirClase(false);
    if (!abrir) return;
    this.mirando = this.dudosa = null;
    this.filtro = '';
    this.puesto = null; // al abrir no hay nada recién puesto
    this.rompiendo = this.forjando = this.fusionando = this.enCofre = false;
    this.partida.interfaz.soloUna('personaje');
  }

  actualizar(estado) {
    const h = estado.heroe;
    if (!h || h.cautivo) return this.abierto && this.alternar(false);
    this.compararMochila(h);
    const mejores = this.mejores.size;
    this.html('heroe-equipo', mejores ? `<b>${mejores}</b>` : '');
    if (!this.abierto) return;
    this.quien(estado, h);
    this.reaccionar(h);
    this.html('per-puesto', RETABLO + RANURAS.map((r) => this.ranura(r, h.piezas[r])).join(''));
    if (this.enCofre && trabaCofre(estado)) this.verCofre(false); // se alejó o cayó con la ventana abierta
    const b = this.bolsa(h);
    const [usa, hay] = [ocupadas(b), casillasMochila(b)];
    const crece = (h.brasas ?? 0) < HEROE.mochila.hilerasMas ? ' Con el próximo poder que gane se abre una hilera más.' : '';
    this.html('per-mochila-titulo', `${this.enCofre ? 'Cofre' : 'Mochila'}<small class="${hay - usa < 4 ? 'llena' : ''}" data-tip="${this.enCofre ? 'El cofre|Lo de acá no se pierde si el héroe cae, y lo sigue al próximo acto. Se usa cerca del Núcleo.' : `La mochila|Cada pieza ocupa lugar según su tamaño: arrastralas para que entren más. Lo que no entra queda en el piso, no se rompe.${crece}`}">${usa} de ${hay} casillas</small>`);
    $('per-mochila').classList.toggle('rompiendo', this.rompiendo);
    $('per-mochila').classList.toggle('en-cofre', this.enCofre);
    const traba = hayCofre(estado) && !this.enCofre && trabaCofre(estado);
    const cofre = hayCofre(estado) ? `<button id="per-cofre" class="${this.enCofre ? 'activo' : traba ? 'trabada' : ''}" data-tip="El cofre|${traba ? `${traba}.` : 'Guarda lo que no querés perder ni llevar encima.'}">${ARCON}${this.enCofre ? 'Ver la mochila' : 'Cofre'}</button>` : '';
    const ordenar = b.mochila.length ? '<button id="per-ordenar" data-tip="Ordenar|La acomoda sola: lo grande primero y lo parecido junto.">Ordenar</button>' : '';
    const hayForja = forjaAbierta(h);
    if (this.enCofre) this.html('per-orden', cofre + ordenar);
    else this.html('per-orden', `${cofre}<button id="per-forja" class="${this.forjando ? 'activo' : hayForja ? '' : 'trabada'}" data-tip="La Forja|${hayForja ? 'Hacé piezas para el héroe con la madera, la piedra y el hierro que te sobran.' : `Está cerrada. Se abre cuando el héroe se pone su primera pieza de nivel ${HEROE.grados.length}.`}">${hayForja ? YUNQUE : CANDADO}${this.forjando ? 'Cerrar' : 'Forja'}</button>${seFusiona(estado) ? `<button id="per-fusion" class="${this.fusionando ? 'activo' : ''}" data-tip="Fusión|Dos piezas iguales hacen una más fuerte, hasta +5. Solo en Brutal.">${JUNTAS}${this.fusionando ? 'Cerrar' : 'Fusión'}</button>` : ''}` + (h.mochila.length ? `<button id="per-tocando" class="${this.rompiendo ? 'activo' : ''}" data-tip="Romper tocando|Cada pieza que toques se rompe y te da cristal. Las verdes y violetas piden dos toques, y las bloqueadas no se rompen.">${this.rompiendo ? 'Terminar' : 'Romper tocando'}</button><button id="per-romper" data-tip="Romper lo que sobra|Cambia por cristal lo que no es mejor que lo que lleva puesto, contando nivel y habilidades. No toca lo bloqueado, lo mágico, lo raro ni las armas de otro tipo del mismo nivel.">Romper lo que sobra</button>` : '') + ordenar);
    const visibles = this.visibles(b.mochila);
    const lugares = this.filtro ? juntar(b, visibles) : null;
    $('per-mochila').style.cssText = `--ancho: ${HEROE.mochila.ancho}; --hileras: ${hay / HEROE.mochila.ancho}`;
    // En la compu el campamento va debajo de la mochila, en lo que sobre; en el celular, donde iría la ficha.
    this.html('per-mochila', `<div class="bolsa">${visibles.map((p) => this.casillero(p, b.mochila.indexOf(p), h, lugares?.get(p))).join('')}</div>${b.mochila.length ? `<div id="per-filtros">${this.filtros(b.mochila)}</div>` : ''}${TACTIL ? '' : `<div class="lugar-campamento">${this.campamento(h)}</div>`}`);
    this.html('per-detalle', this.detalle(h));
    this.html('per-arbol', this.arbol(estado, h));
  }

  /** Cuando se pone o se saca algo con la ventana abierta, el casillero late. Y la primera vez que se abre la Forja, se avisa. */
  reaccionar(h) {
    const ahora = Object.fromEntries(RANURAS.map((r) => [r, h.piezas[r] ? JSON.stringify(h.piezas[r]) : '']));
    const cambiaron = this.puesto ? RANURAS.filter((r) => ahora[r] !== this.puesto[r]) : [];
    this.puesto = ahora;
    if (cambiaron.length) {
      this.recien = { ...this.recien, ...Object.fromEntries(cambiaron.map((r) => [r, performance.now() + 1200])) };
    }
    const abierta = forjaAbierta(h);
    if (this.forjaDe !== this.partida.estado) [this.forjaDe, this.habiaForja] = [this.partida.estado, undefined]; // otra partida: lo que tenía la anterior no cuenta
    if (abierta && this.habiaForja === false) this.partida.interfaz.noticia('Se abrió la Forja', 'Con su primera pieza del nivel más alto, el héroe aprendió a forjar. Está en su ventana.');
    this.habiaForja = abierta;
  }

  /** El resumen de sus poderes: los cinco lugares, con su tecla. El árbol entero está en su propia pantalla. */
  arbol(estado, h) {
    const mios = poderesDe(h);
    const quedan = porElegir(h);
    const filas = TECLAS_PODER.map((_, i) => {
      const p = PODERES[mios[i]];
      const letra = nombreTecla(teclaDe(`poder${i + 1}`));
      if (p) return `<li class="sabe" style="${tinte(p.rama)}">${emblema(mios[i], 'chico', `<kbd>${letra}</kbd>`)}<span><b>${p.nombre}</b><small>${p.texto}</small></span></li>`;
      const toca = i < mios.length + quedan;
      return `<li class="${toca ? 'elegir' : ''}"><i class="emblema chico vacio">${toca ? '+' : CANDADO_PODER}<kbd>${letra}</kbd></i><span><b>${toca ? 'Para elegir' : 'Lugar libre'}</b><small>${toca ? 'Elegí uno de los cinco.' : `Se gana ${comoSeGana(estado)}.`}</small></span></li>`;
    }).join('');
    return `<ol class="mis-poderes">${filas}</ol><button class="principal${quedan ? ' llama' : ''}" data-arbol-poderes>${quedan ? `Elegir ${quedan === 1 ? 'un poder' : `${quedan} poderes`}` : 'Ver el árbol de poderes'}</button>`;
  }

  quien(estado, h) {
    $('personaje').dataset.clase = h.vocacion ?? '';
    // Las cinco formas del héroe: las que ya alcanzó, encendidas. De las que faltan no se dice cuál es.
    const forma = EVOLUCIONES.indexOf(evolucion(h));
    this.html('per-formas', EVOLUCIONES.map((e, i) => `<li class="${i < forma ? 'si' : i === forma ? 'ahora' : ''}" data-tip="${i <= forma ? `${e.nombre}|${i === forma ? 'Su forma de ahora.' : 'Ya pasó por esta forma.'}` : `Forma ${i + 1} de ${EVOLUCIONES.length}|Todavía no la alcanzó.`}"></li>`).join(''));
    // El nombre, como el título del juego: la primera palabra en hueso y el resto en brasa.
    const [primera, ...resto] = (h.nombre ? limpio(h.nombre) : evolucion(h).nombre).split(' ');
    this.html('per-nombre', resto.length ? `<span>${primera}</span> ${resto.join(' ')}` : primera);
    $('per-clase').hidden = Boolean(h.vocacion);
    // Lo que es, a la vista: el nivel en grande, su título, y la barra de experiencia con sus números y lo que viene después.
    const numero = (n) => Math.floor(n).toLocaleString('es');
    const titulo = h.nombre ? evolucion(h).nombre : ''; // sin nombre propio, el título ya va arriba
    this.html('per-num', String(h.nivel));
    this.html('per-titulo', [titulo && `<b>${titulo}</b>`, nombreVocacion(h) && `<span>${nombreVocacion(h)}</span>`].filter(Boolean).join(''));
    const sigue = EVOLUCIONES.find((e) => e.nivel > h.nivel);
    const tope = h.nivel >= HEROE.nivelMax;
    const pide = paraSubirHeroe(h);
    const trabada = evolucionTrabada(estado, h);
    const frenado = trabada && h.puntos >= pide;
    this.html('per-cuenta', `<b>Experiencia</b><span>${tope ? 'Nivel máximo' : `<b>${numero(Math.min(h.puntos, pide))}</b> / ${numero(pide)}`}</span>`);
    this.html('per-nivel', frenado ? `<b>Para ser ${trabada.nombre}: ${trabada.pide.texto}.</b>` : (tope ? '' : `<span>Faltan <b>${numero(Math.ceil(pide - h.puntos))}</b> para el nivel ${h.nivel + 1}</span>`) + (sigue ? `<span>Nivel ${sigue.nivel}: se convierte en <b>${sigue.nombre}</b></span>` : ''));
    $('per-exp').style.width = `${tope ? 100 : Math.min(100, (h.puntos / pide) * 100)}%`;
    this.html('per-datos', placasHeroe(h));
    const { libre } = estado.mascota;
    // Las alas, cuando ya las tiene: cuánto aguanta y qué tan rápido va, y lo que cuesta mejorarlas.
    const costo = h.alas ? costoAlas(h) : null;
    this.html('per-alas', h.alas ? `${simboloSVG('alas')}<span><b>Alas de ceniza</b><small>Nivel ${nivelAlas(h)} de ${HEROE.alas.aguante.length}. Vuela ${aguante(h)} segundos, ${String(velocidadAlas(h)).replace('.', ',')} veces más rápido que a pie. Un vuelo entero gasta la mitad del ki.</small></span>${costo === null ? '<em>Al máximo</em>' : `<button data-alas class="${estado.recursos.cristal >= costo ? '' : 'caro'}" data-tip="Mejorar las alas|Pasa a aguantar ${HEROE.alas.aguante[nivelAlas(h)]} segundos y a volar ${String(HEROE.alas.velocidad[nivelAlas(h)]).replace('.', ',')} veces más rápido.">Mejorar <b>${costo}</b> <i class="punto cristal"></i></button>`}` : '');
    this.html('per-mascota', libre ? `${MASCOTA.nombre} lo acompaña. Si va perdiendo, le da +${Math.round(MASCOTA.fuerza * 100)} % de daño.` : `Le falta encontrar a ${MASCOTA.nombre}, su guardiana.`);
    this.html('per-llama', loDeLaLlama(estado));
    const guardado = estado.modo === 'expansion' && loGuardado(h);
    this.html('per-guardado', guardado ? `<b>Guardado por las dudas</b>${guardado}` : '');
  }

  /** Qué piezas de la mochila superan a la puesta. Se vuelve a medir solo si cambió el equipo. */
  compararMochila(h) {
    const clave = JSON.stringify([h.nivel, h.piezas, h.mochila]);
    if (clave === this.comparada) return;
    this.comparada = clave;
    this.mejores = new Set(h.mochila.flatMap((p, i) => (esMejor(h, p) ? [i] : [])));
  }

  ranura(r, p) {
    const inutil = r === 'escudo' && noCuenta(this.partida.estado.heroe);
    const clases = ['ranura', r, !p && 'vacia', inutil && 'inutil', this.mirando === r && 'mirada', this.recien?.[r] > performance.now() && 'nueva'].filter(Boolean).join(' ');
    const tipo = r === 'arma' ? (p ? armaDe(p).nombre : 'Arma') : MANOS[p?.clase]?.nombre ?? HEROE.piezas[r][0];
    const magia = p ? magiaDe(p) : 0;
    // Un casillero por pieza, a la altura del cuerpo donde va, con su nivel en la esquina y qué es debajo.
    return `<button class="${clases}" ${p ? `data-ver="${r}" style="--grado: ${color(p)}" data-tip="${inutil ? `No cuenta|${inutil}.` : rotulo(p)}"` : 'disabled'}><i>${nicho(r)}${piezaParada(p ?? { ranura: r, grado: 4 })}</i>${p ? `<em>${nivelCon(p)}</em>` : ''}${p?.fija ? CANDADO : ''}<small>${tipo}</small></button>`;
  }

  /** Lo que pide el filtro: { ranura, clase }. */
  soloDe() {
    const [ranura, clase] = this.filtro.split(' ');
    return ranura ? { ranura, clase } : {};
  }

  /** Lo que se ve de la mochila. Si se fue la última de lo que se filtraba, el filtro se suelta. */
  visibles(mochila) {
    const { ranura, clase } = this.soloDe();
    const suyas = mochila.filter((p) => p.en && (!ranura || p.ranura === ranura) && (!clase || (p.clase ?? 'espada') === clase));
    if (suyas.length || !ranura) return suyas;
    this.filtro = clase ? 'arma' : '';
    return this.visibles(mochila);
  }

  /** Un botón por ranura con su dibujo y cuántas hay. Al tocar las armas se abren al lado los tipos que lleva. */
  filtros(mochila) {
    const tipoDe = (p) => p.clase ?? 'espada';
    const { ranura } = this.soloDe();
    const boton = (id, pieza, nombre, cuantas, suya) => `<button data-filtro="${id}" class="${suya ? 'activo' : ''}${cuantas ? '' : ' nada'}" aria-pressed="${suya}" aria-label="${nombre}" data-tip="${nombre}|${cuantas ? `${cuantas} en la mochila. ${suya ? 'Tocalo otra vez para ver todo.' : 'Deja a la vista solo eso.'}` : 'Ninguna en la mochila.'}">${laminaPieza({ grado: 4, ...pieza })}<b>${cuantas || ''}</b></button>`;
    const armas = mochila.filter((p) => p.ranura === 'arma');
    const tipos = ranura === 'arma' ? Object.keys(ARMAS).filter((c) => armas.some((p) => tipoDe(p) === c)) : [];
    return RANURAS.map((r) => boton(r, { ranura: r }, r === 'arma' ? 'Armas' : HEROE.piezas[r][0], mochila.filter((p) => p.ranura === r).length, r === ranura)).join('')
      + (tipos.length ? `<span>${tipos.map((c) => boton(`arma ${c}`, { ranura: 'arma', ...(c !== 'espada' && { clase: c }) }, ARMAS[c].nombre, armas.filter((p) => tipoDe(p) === c).length, this.filtro === `arma ${c}`)).join('')}</span>` : '');
  }

  /** `en`: dónde se dibuja; con un filtro van juntas, arriba. */
  casillero(p, i, h, en = p.en) {
    const [ancho, alto] = medida(p);
    const mejor = !this.enCofre && this.mejores.has(i);
    return `<button class="casillero lleno m${magiaDe(p)}${esRara(p) ? ' rara' : ''}${this.mirando === i ? ' mirada' : ''}${this.dudosa?.p === p ? ' dudosa' : ''}${this.fusionando && !parejaDe(h, p) ? ' sola' : ''}" data-ver="${i}" style="--grado: ${color(p)}; grid-area: ${en[1] + 1} / ${en[0] + 1} / span ${alto} / span ${ancho}" data-tip="${rotulo(p)}" aria-label="${nombrePieza(p)}, nivel ${p.grado}">${piezaParada(p)}<b>${nivelCon(p)}</b>${p.fija ? CANDADO : ''}${mejor ? '<u></u>' : ''}</button>`;
  }

  /** La Forja: qué sale, cuánto cuesta, y un botón por pieza. */
  forja(estado) {
    const nivel = nivelForja(estado);
    const costo = enCosto(estado, costoForja(estado));
    const sube = nivel < FORJA.tope ? ` Con cada ${estado.modo === 'expansion' ? 'hoguera que enciendas' : 'poder que gane'}, sale un nivel mejor.` : ' Es lo mejor que da la Forja: lo de nivel 8 sale peleando.';
    const botones = RANURAS.map((r) => `<button data-forjar="${r}" class="${trabaForja(estado, r) ? 'no' : ''}">${laminaPieza({ ranura: r, grado: nivel })}<small>${r === 'arma' ? 'Arma' : HEROE.piezas[r][0]}</small></button>`).join('');
    const { pieza, mejora } = this.forjada ?? {};
    const como = mejora === null ? 'Ya se la puso.' : mejora ? `Es ${Math.abs(mejora)} % ${mejora > 0 ? 'mejor' : 'peor'} que la que lleva. Está en la mochila.` : 'Vale lo mismo que la que lleva. Está en la mochila.';
    const salio = pieza ? `<p class="salio" style="--grado: ${color(pieza)}">Salió <b>${nombrePieza(pieza)}</b>, ${HEROE.magias[magiaDe(pieza)].nombre.toLowerCase()}. ${como}</p>` : '<p class="salio">Elegí qué pieza hacer. Las habilidades salen por suerte.</p>';
    return `<div class="forja"><header><h4>La Forja</h4><div class="costo">${costo}</div></header><p>Hace piezas de nivel ${nivel} de ${HEROE.grados.length}.${sube}</p><div class="moldes">${botones}</div>${salio}</div>`;
  }

  /** La Fusión: la pieza elegida, la que se gasta, y lo que suma cada uno de los cinco niveles. */
  fusion(estado) {
    const h = estado.heroe;
    const p = piezaEn(h, this.mirando);
    if (!p) return `<div class="forja fusion"><header><h4>Fusión</h4></header><p>Dos piezas del mismo tipo y la misma magia hacen una más fuerte. La que elijas se queda con sus habilidades y sube un nivel de fusión, hasta +5; la otra se gasta. Cada nivel suma algo distinto.</p><p class="salio">Tocá una pieza, puesta o de la mochila. Las apagadas no tienen otra igual para gastar. Las bloqueadas nunca se gastan.</p></div>`;
    const pareja = parejaDe(h, p);
    const [va, motivo] = [p.fusion ?? 0, trabaFusion(estado, p)];
    const da = dadoPorFusion(p);
    const niveles = da.map((d, i) => `<li class="${i < va ? 'si' : i === va ? 'toca' : ''}"><b>+${i + 1}</b>${d.texto}</li>`).join('');
    const gasta = pareja ? `Se gasta ${nombrePieza(pareja)}, de nivel ${pareja.grado}.${pareja.grado > p.grado ? ` La tuya pasa a nivel ${pareja.grado}.` : ''}` : '';
    return `<div class="forja fusion" style="--grado: ${color(p)}"><header><h4>${nombrePieza(p)}</h4><div class="costo">${va < da.length ? enCosto(estado, costoFusion(p)) : ''}</div></header>
      <div class="junta"><i>${laminaPieza(p)}</i><u>+</u><i class="${pareja ? '' : 'falta'}">${laminaPieza(pareja ?? p)}</i><ol>${niveles}</ol></div>
      <footer><span>${motivo ? `${motivo}.` : gasta}</span><button class="principal" data-fusionar="1" ${motivo ? 'disabled' : ''}>${va < da.length ? `Fusionar a +${va + 1}` : 'Está en +5'}</button></footer></div>`;
  }

  /** La pieza elegida, comparada con la que lleva puesta. */
  detalle(h) {
    if (this.forjando) return this.forja(this.partida.estado);
    if (this.fusionando) return this.fusion(this.partida.estado);
    if (this.rompiendo) return `<p class="ayuda rompe"><b>${this.dudosa ? `${nombrePieza(this.dudosa.p)} es ${HEROE.magias[magiaDe(this.dudosa.p)].nombre.toLowerCase()}: tocala otra vez para romperla.` : 'Estás rompiendo: cada pieza que toques se vuelve cristal.'}</b><br>Las verdes y violetas piden dos toques. Las bloqueadas no se rompen: se bloquean con clic derecho. Tenés ${Math.floor(this.partida.estado.recursos.cristal)} de cristal.</p>`;
    const deMochila = typeof this.mirando === 'number';
    const p = deMochila ? this.bolsa(h).mochila[this.mirando] : h.piezas[this.mirando];
    if (!p) return TACTIL ? this.campamento(h) : '';
    const puesta = h.piezas[p.ranura];
    // Bloquearla es un candado chico arriba a la derecha: lo principal de la ficha es qué hace la pieza y, si está en la mochila, ponérsela.
    const candado = this.enCofre && deMochila ? '' : `<button class="fijar${p.fija ? ' fija' : ''}" data-fijar="${this.mirando}" aria-label="${p.fija ? 'Desbloquear' : 'Bloquear'}" data-tip="${p.fija ? 'Bloqueada|Tocá para desbloquearla: se va a poder romper de nuevo.' : 'Bloquear|La conservás aunque rompas todo lo que sobra. También con clic derecho sobre la pieza.'}">${CANDADO}</button>`;
    // Tres bloques, de izquierda a derecha: qué es y si conviene, qué hace, y qué le cambia al héroe. Abajo, lo que se puede hacer con ella.
    const nivel = `<i class="marcas">${HEROE.grados.map((_, i) => `<u class="${i < p.grado ? 'si' : ''}"></u>`).join('')}</i>`;
    const es = p.ranura === 'arma' ? armaDe(p).nombre : MANOS[p.clase]?.nombre ?? HEROE.piezas[p.ranura][0];
    const cambia = deMochila ? this.cambios(h, p) : '';
    return `<div class="ficha" style="--grado: ${color(p)}"><div class="es"><div class="grande">${laminaPieza(p)}</div><div class="cabeza"><h4>${nombrePieza(p)}</h4><p class="linea"><b>${esMagica(p) ? 'Del dragón' : HEROE.magias[magiaDe(p)].nombre}</b> ${es}</p>
      <p class="nivel">Nivel ${p.grado} de ${HEROE.grados.length}${nivel}</p></div>${deMochila && puesta ? this.veredicto(h, p, puesta) : `<p class="veredicto"><b>${deMochila ? 'No lleva nada en ese lugar' : 'La lleva puesta'}</b></p>`}</div>
      <section><h5>Qué hace</h5><ul class="hace"><li class="base"><b>+${sube(p).join(' % de ')}</b>por su nivel</li>${poderesDePieza(h, p)}</ul></section>
      ${deMochila ? `<section class="cambia"><h5>Si se la pone</h5><ul class="cambios">${cambia}</ul></section>
      <footer>${this.enCofre ? `<button class="principal" data-sacar="${this.mirando}">Sacarla a la mochila</button>` : `<button class="principal" data-equipar="${this.mirando}">Ponérsela</button>${hayCofre(this.partida.estado) ? `<button data-guardar="${this.mirando}">Al cofre</button>` : ''}<button data-desarmar="${this.mirando}" ${p.fija ? 'disabled data-tip="Está bloqueada|Tocá el candado para poder romperla."' : ''}>Romper por ${cristalDe(p)} <i class="punto cristal"></i></button>`}</footer>` : ''}
      <div class="esquina">${candado}<button class="soltar" data-ver="${this.mirando}" aria-label="Cerrar la ficha">×</button></div></div>`;
  }

  /** Sin ninguna pieza elegida: el campamento, con la zorra encendida (también antes de encontrarla: así lo quiso él), y un renglón de qué se puede hacer. */
  campamento(h) {
    const dice = this.enCofre ? `<b>${h.cofre?.mochila.length ? 'Tocá una pieza para sacarla.' : 'El cofre está vacío.'}</b> Para guardar, volvé a la mochila, tocá la pieza y elegí «Al cofre».` : h.mochila.length ? `<b>Tocá una pieza para verla.</b> ${TACTIL ? 'Arrastrala para acomodarla, o tocala y después tocá dónde va.' : 'Arrastrala para acomodarla; con doble clic se la pone.'}` : '<b>La mochila está vacía.</b> Las piezas caen de los enemigos que él lastima, y aparecen en ruinas y hogueras.';
    return `<div class="ayuda reposo" data-tip="El campamento|Lo que junta queda acá. Si el héroe cae, su equipo queda en el lugar hasta que vayas a buscarlo."><div class="campamento pintado" aria-hidden="true"><div class="escena-fogon" style="background-image: url(${FOTO_FOGON})">${FUEGO_FOGON}${FUEGO_ZORRA}</div></div><p>${dice}</p></div>`;
  }

  /** Si conviene cambiarla, contando nivel y habilidades juntos. */
  veredicto(h, p, puesta) {
    const v = Math.round(ventaja(h, p) * 100);
    const otra = p.ranura === 'arma' && armaDe(p) !== armaDe(puesta) ? ' Es de otro tipo: eso va en gustos.' : '';
    return `<p class="veredicto ${v > 0 ? 'sube' : v < 0 ? 'baja' : ''}"><b>${v ? `${Math.abs(v)} % ${v > 0 ? 'mejor' : 'peor'} que la que lleva` : 'Vale lo mismo que la que lleva'}</b>${otra}</p>`;
  }

  /** Cómo quedaría el héroe con esa pieza: solo los números que cambian. */
  cambios(h, p) {
    const antes = atributosHeroe({ ...h, ki: Infinity }); // las dos se comparan con el ki lleno
    const con = { ...h, piezas: { ...h.piezas, [p.ranura]: p } };
    con.ki = Infinity;
    const despues = atributosHeroe(con);
    return NUMEROS.map(([nombre, medir, decimales, menosEsMejor]) => {
      const [a, b] = [antes, despues].map((x) => Number(medir(x).toFixed(decimales)));
      const [que, signo] = [nombre.replace(/^% (de |que )?/, '').replace(/^./, (l) => l.toUpperCase()), nombre.startsWith('%') ? ' %' : ''];
      return a === b ? '' : `<li class="${(b > a) !== Boolean(menosEsMejor) ? 'sube' : 'baja'}"><span>${que}</span><b>${b.toLocaleString('es')}${signo}</b><u>${b > a ? '+' : '−'}${Math.abs(b - a).toFixed(decimales).replace('.', ',')}</u></li>`;
    }).join('') || '<li class="nada">Los números quedan igual: cambian las habilidades.</li>';
  }
}
