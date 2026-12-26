import { ARMAS, EVOLUCIONES, HEROE, MASCOTA, PODERES, RAMAS_PODER, TECLAS_PODER } from '../datos.js';
import { armaDe, atributosHeroe, comoSeAprende, cristalDe, esMagica, esRara, evolucion, evolucionTrabada, lugaresMochila, magiaDe, nombrePieza, paraSubirHeroe, poderesDe, porElegir, rasgosDe, valorGrado, vivo } from '../reglas/heroe.js';
import { laminaHeroe, laminaPieza } from './laminas.js';

const $ = (id) => document.getElementById(id);
const RANURAS = Object.keys(HEROE.piezas);
const QUE_SUBE = { arma: 'daño', armadura: 'vida', amuleto: 'ki', casco: 'vida', guantes: 'daño', rodilleras: 'velocidad', botas: 'velocidad', escudo: 'bloqueo' };
/** El color de una pieza es el de su grado de magia: marrón, azul, verde o el violeta de las reliquias. */
const color = (p) => HEROE.magias[magiaDe(p)].color;
const cuanto = ({ ranura, grado }) => Math.round(HEROE.piezas[ranura][1] * valorGrado(grado) * 100);

// Lo que cambia al ponerse una pieza: cómo se llama, cuánto vale y con cuántos decimales se muestra.
const NUMEROS = [
  ['daño', (a) => a.golpe * a.fuerza, 0], ['golpes por s', (a) => a.cadencia, 1], ['alcance', (a) => a.alcance, 1], ['a la vez', (a) => a.blancos, 0],
  ['vida', (a) => a.vidaMax, 0], ['ki', (a) => a.kiMax, 0], ['velocidad', (a) => a.velocidad, 1], ['luz', (a) => a.luzMax, 1], ['% de bloqueo', (a) => a.bloqueo * 100, 0],
];
export const CANDADO = '<svg class="candado" viewBox="0 0 16 16" aria-label="Bloqueada"><path d="M4.500 8V5.200a3.500 3.500 0 0 1 7 0V8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.500 7.500h11V15h-11z" fill="currentColor"/></svg>';
const TIPOS = Object.keys(ARMAS);
// De izquierda a derecha y de arriba abajo. Por tipo junta cada ranura, y las armas iguales entre sí.
const ORDENES = {
  tipo: (a, b) => RANURAS.indexOf(a.ranura) - RANURAS.indexOf(b.ranura) || TIPOS.indexOf(a.clase ?? 'espada') - TIPOS.indexOf(b.clase ?? 'espada') || valor(b) - valor(a),
  nivel: (a, b) => valor(b) - valor(a) || RANURAS.indexOf(a.ranura) - RANURAS.indexOf(b.ranura),
};
const valor = (p) => p.grado + magiaDe(p) * 0.3;
const textoRasgos = (p) => rasgosDe(p).map((r) => `<b>${esMagica(p) ? 'Ancestral' : r.nombre}</b> ${r.texto}`).join('<br>') || 'Sin habilidades: es una pieza normal.';

/** Pantalla del héroe: él con lo que lleva puesto, la mochila en casilleros, y su camino de evolución. */
export class Personaje {
  constructor(partida, html) {
    this.partida = partida;
    this.html = html;
    this.mirando = null; // qué pieza se ve en detalle: el nombre de una ranura o un lugar de la mochila
    this.orden = 'tipo';
    this.filtro = ''; // qué ranura se ve en la mochila; vacío, todas
    $('personaje').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { ver, equipar, desarmar, orden, filtro, fijar, poderVer, elegirPoder } = b.dataset;
      if (poderVer) { this.poder = poderVer; this.confirma = null; return; }
      if (elegirPoder) { // es para siempre: se pide dos veces
        if (this.confirma === elegirPoder && partida.ordenar({ tipo: 'elegirPoder', id: elegirPoder })) this.confirma = null;
        else this.confirma = elegirPoder;
        return;
      }
      if (b.id === 'per-romper') { if (partida.ordenar({ tipo: 'desarmarPeores' })) this.mirando = null; return; }
      if (fijar) this.fijar(fijar);
      else if (orden) this.orden = orden;
      else if (filtro !== undefined) this.filtro = filtro;
      else if (b.classList.contains('cerrar')) this.alternar(false);
      else if (ver) this.mirando = RANURAS.includes(ver) ? ver : Number(ver);
      else if (equipar) this.poner(Number(equipar));
      else if (desarmar && partida.ordenar({ tipo: 'desarmar', indice: Number(desarmar) })) this.mirando = null;
    };
    // Clic derecho: bloquearla o soltarla.
    $('personaje').oncontextmenu = (e) => {
      e.preventDefault();
      const lugar = e.target.closest('[data-ver]');
      if (lugar) this.fijar(lugar.dataset.ver);
    };
    // Doble clic: ponérsela directamente.
    $('personaje').ondblclick = (e) => {
      const lugar = e.target.closest('#per-mochila [data-ver]');
      if (lugar) this.poner(Number(lugar.dataset.ver));
    };
    $('heroe-cara').onclick = $('heroe-equipo').onclick = () => this.alternar();
  }

  get abierto() {
    return !$('personaje').hidden;
  }

  fijar(donde) {
    this.partida.ordenar({ tipo: 'fijar', donde: RANURAS.includes(donde) ? donde : Number(donde) });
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
      this.partida.interfaz.avisar(heroe ? 'Todavía no encontraste al héroe' : 'En este modo no hay héroe');
      return;
    }
    $('personaje').hidden = !abrir;
    if (!abrir) return;
    this.mirando = null;
    this.partida.soltar();
    this.partida.interfaz.alternarArbol(false);
  }

  actualizar(estado) {
    const h = estado.heroe;
    if (!h || h.cautivo) return this.abierto && this.alternar(false);
    const mejores = h.mochila.filter((p) => p.grado > (h.piezas[p.ranura]?.grado ?? 0)).length;
    this.html('heroe-equipo', mejores ? `<b>${mejores}</b>` : '');
    if (!this.abierto) return;
    this.quien(estado, h);
    this.html('per-puesto', RANURAS.map((r) => this.ranura(r, h.piezas[r])).join(''));
    this.html('per-mochila-titulo', `Mochila<small>${h.mochila.length} de ${lugaresMochila(h)}</small>${h.mochila.length ? '<button id="per-romper" data-tip="Romper lo que sobra|Cambia por cristal lo que no supera el nivel de lo que lleva puesto. No toca lo bloqueado, lo mágico, lo raro ni las armas de otro tipo del mismo nivel.">Romper lo que sobra</button>' : ''}`);
    this.html('per-filtros', this.filtros(h.mochila));
    this.html('per-orden', Object.keys(ORDENES).map((o) => `<button data-orden="${o}" class="${o === this.orden ? 'activo' : ''}">Por ${o}</button>`).join(''));
    const lugares = h.mochila.map((p, i) => i).filter((i) => !this.filtro || h.mochila[i].ranura === this.filtro).sort((a, b) => ORDENES[this.orden](h.mochila[a], h.mochila[b]) || a - b);
    // Después de los lugares que tiene, la hilera que le va a abrir la próxima brasa.
    const cerrados = (h.brasas ?? 0) < HEROE.hilerasMas ? `<span class="casillero cerrado" data-tip="Hilera cerrada|Se abre con la próxima brasa del héroe.">${CANDADO}</span>`.repeat(HEROE.hilera) : '';
    this.html('per-mochila', Array.from({ length: lugaresMochila(h) }, (_, k) => this.casillero(h.mochila[lugares[k]], lugares[k], h)).join('') + cerrados);
    this.html('per-detalle', this.detalle(h));
    this.html('per-arbol', this.arbol(estado, h));
    this.html('per-poder', this.detallePoder(estado, h));
  }

  /** El árbol de poderes: cinco ramas, de arriba abajo. Lo que sabe muestra su tecla; lo que puede elegir, late. */
  arbol(estado, h) {
    const mios = poderesDe(h);
    const nodo = (id) => {
      const lugar = mios.indexOf(id);
      const clase = lugar >= 0 ? 'sabe' : comoSeAprende(estado, id) ? 'cerrado' : 'puede';
      return `<button class="nodo-poder ${clase}${this.poder === id ? ' mirado' : ''}" data-poder-ver="${id}" aria-label="${PODERES[id].nombre}"><b>${lugar >= 0 ? TECLAS_PODER[lugar].toUpperCase() : PODERES[id].fila}</b><small>${PODERES[id].nombre}</small></button>`;
    };
    return Object.entries(RAMAS_PODER).map(([rama, [nombre, texto]]) => `<div class="rama-poder" data-tip="${nombre}|${texto}"><h4>${nombre}</h4>${Object.keys(PODERES).filter((id) => PODERES[id].rama === rama).map(nodo).join('')}</div>`).join('');
  }

  /** El poder que está mirando, con lo que hace y, si puede, el botón para elegirlo. Sin ninguno elegido, cómo funciona el árbol. */
  detallePoder(estado, h) {
    const quedan = porElegir(h);
    const p = PODERES[this.poder];
    if (!p) return `<p class="${quedan ? 'elegi' : ''}">${quedan ? `Tenés ${quedan} ${quedan === 1 ? 'poder' : 'poderes'} para elegir. Tocá uno de los que laten.` : `Sabe ${poderesDe(h).length} de ${TECLAS_PODER.length}. Cada brasa le deja elegir uno, y es para siempre.`} Para aprender uno hay que saber el de arriba de su rama: o llegás al fondo de una, o te quedás con el principio de varias.</p>`;
    const lugar = poderesDe(h).indexOf(this.poder);
    const motivo = comoSeAprende(estado, this.poder);
    const pie = lugar >= 0 ? `<p><em>Lo sabe. Se usa con la tecla ${TECLAS_PODER[lugar].toUpperCase()}.</em></p>` : motivo ? `<p><em>${motivo}.</em></p>`
      : `<button data-elegir-poder="${this.poder}" class="${this.confirma === this.poder ? 'seguro' : ''}">${this.confirma === this.poder ? 'Es para siempre. Tocá otra vez' : 'Elegir este poder'}</button>`;
    return `<h4>${p.nombre}</h4><p>${RAMAS_PODER[p.rama][0]}, paso ${p.fila} de 5. ${p.ki ? `Gasta ${p.ki} de ki` : 'No gasta ki'} y vuelve a los ${p.espera} s.</p><p>${p.texto}</p>${pie}`;
  }

  quien(estado, h) {
    const a = atributosHeroe(h);
    this.html('per-lamina', laminaHeroe(h));
    this.html('per-nombre', evolucion(h).nombre);
    const sigue = EVOLUCIONES.find((e) => e.nivel > h.nivel);
    const tope = h.nivel >= HEROE.nivelMax;
    const trabada = evolucionTrabada(estado, h);
    this.html('per-nivel', trabada && h.puntos >= paraSubirHeroe(h) ? `Nivel ${h.nivel}. Para ser ${trabada.nombre}: ${trabada.pide.texto}.` : tope ? `Nivel ${h.nivel}, el máximo` : `Nivel ${h.nivel}. Le faltan ${Math.ceil(paraSubirHeroe(h) - h.puntos)} de experiencia.${sigue ? ` Evoluciona a ${sigue.nombre} en el ${sigue.nivel}.` : ''}`);
    $('per-exp').style.width = `${tope ? 100 : (h.puntos / (paraSubirHeroe(h))) * 100}%`;
    const datos = [
      [Math.round(a.vidaMax), 'vida'], [Math.round(a.kiMax), 'ki'], [Math.round(a.golpe * a.fuerza), 'daño'],
      [a.cadencia.toFixed(1), 'golpes por s'], [a.velocidad.toFixed(1), 'velocidad'], [a.luzMax.toFixed(1), 'luz'],
    ];
    this.html('per-datos', datos.map(([n, que]) => `<span><b>${n}</b>${que}</span>`).join(''));
    const { libre } = estado.mascota;
    this.html('per-mascota', libre ? `${MASCOTA.nombre} lo acompaña. Si va perdiendo, le da +${Math.round(MASCOTA.fuerza * 100)} % de daño.` : `Le falta encontrar a ${MASCOTA.nombre}, su guardiana.`);
  }

  /** Un botón por tipo de pieza, con cuántas hay. */
  filtros(mochila) {
    const boton = (r, dibujo, nombre, cuantas) => `<button data-filtro="${r}" class="${r === this.filtro ? 'activo' : ''}${cuantas ? '' : ' nada'}" aria-label="${nombre}" data-tip="${nombre}|${cuantas ? `${cuantas} en la mochila.` : 'Ninguna en la mochila.'}">${dibujo}<b>${cuantas || ''}</b></button>`;
    return boton('', 'Todo', 'Todo', mochila.length) + RANURAS.map((r) => boton(r, laminaPieza({ ranura: r, grado: 2 }), r === 'arma' ? 'Armas' : HEROE.piezas[r][0], mochila.filter((p) => p.ranura === r).length)).join('');
  }

  ranura(r, p) {
    const clases = ['ranura', r, !p && 'vacia', this.mirando === r && 'mirada'].filter(Boolean).join(' ');
    return `<button class="${clases}${p ? ` m${magiaDe(p)}` : ''}" ${p ? `data-ver="${r}" style="--grado: ${color(p)}"` : 'disabled'}><i>${p ? laminaPieza(p) : ''}</i>${p?.fija ? CANDADO : ''}<small>${r === 'arma' ? (p ? armaDe(p).nombre : 'Arma') : HEROE.piezas[r][0]}</small></button>`;
  }

  casillero(p, i, h) {
    if (!p) return '<span class="casillero"></span>';
    const mejor = p.grado > (h.piezas[p.ranura]?.grado ?? 0);
    return `<button class="casillero lleno m${magiaDe(p)}${esRara(p) ? ' rara' : ''}${this.mirando === i ? ' mirada' : ''}" data-ver="${i}" style="--grado: ${color(p)}" aria-label="${nombrePieza(p)}, nivel ${p.grado}">${laminaPieza(p)}<b>${p.grado}</b>${p.fija ? CANDADO : ''}${mejor ? '<u></u>' : ''}</button>`;
  }

  /** La pieza elegida, comparada con la que lleva puesta. */
  detalle(h) {
    const deMochila = typeof this.mirando === 'number';
    const p = deMochila ? h.mochila[this.mirando] : h.piezas[this.mirando];
    if (!p) return `<p class="ayuda">${h.mochila.length ? 'Tocá una pieza para verla. Con doble clic se la pone.' : 'Todavía no hay nada guardado. Las piezas las sueltan los enemigos que él lastima, más seguido si los vence solo: quedan en el piso y las agarrás tocándolas de cerca. También aparecen en ruinas y hogueras: mejores cuanto más lejos.'} Si el héroe cae, todo queda en el lugar hasta que vayas a buscarlo.</p>`;
    const puesta = h.piezas[p.ranura];
    const botonFijar = `<button data-fijar="${this.mirando}" class="${p.fija ? 'fija' : ''}" data-tip="${p.fija ? 'Desbloquear' : 'Bloquear'}|${p.fija ? 'Se va a poder romper de nuevo.' : 'La conservás aunque rompas todo lo que sobra. También con clic derecho sobre la pieza.'}">${CANDADO} ${p.fija ? 'Desbloquear' : 'Bloquear'}</button>`;
    const que = `<b class="magia">${HEROE.magias[magiaDe(p)].nombre}</b>. Nivel ${p.grado} de ${HEROE.grados.length}`;
    return `<div class="ficha m${magiaDe(p)}" style="--grado: ${color(p)}"><div class="grande">${laminaPieza(p)}</div><div>
      <h4>${nombrePieza(p)}</h4><p>${que}. <b>+${cuanto(p)} %</b> de ${QUE_SUBE[p.ranura]}</p>${p.ranura === 'arma' ? `<p>${armaDe(p).texto}</p>` : ''}<p class="rasgo">${textoRasgos(p)}</p></div>
      ${deMochila ? `<p class="cambios">${this.cambios(h, p)}</p>${puesta ? `<p class="contra">Lleva puesta: ${nombrePieza(puesta)}. ${rasgosDe(puesta).map((r) => r.texto).join(' ')}</p>` : ''}
      <footer><button class="principal" data-equipar="${this.mirando}">Ponérsela</button>${botonFijar}<button data-desarmar="${this.mirando}" ${p.fija ? 'disabled' : ''}>Romper por ${cristalDe(p)} <i class="punto cristal"></i></button></footer>` : `<footer>${botonFijar}</footer>`}</div>`;
  }

  /** Cómo quedaría el héroe con esa pieza: solo los números que cambian. */
  cambios(h, p) {
    const antes = atributosHeroe(h);
    const con = { ...h, piezas: { ...h.piezas, [p.ranura]: p } };
    con.ki = h.ki * (atributosHeroe(con).kiMax / antes.kiMax); // al ponérsela conserva la proporción de ki
    const despues = atributosHeroe(con);
    return NUMEROS.map(([nombre, medir, decimales]) => {
      const [a, b] = [antes, despues].map((x) => Number(medir(x).toFixed(decimales)));
      return a === b ? '' : `<span class="${b > a ? 'sube' : 'baja'}"><b>${b}</b> ${nombre} <u>${b > a ? '+' : '−'}${Math.abs(b - a).toFixed(decimales)}</u></span>`;
    }).join('') || 'Los números quedan igual: cambian los rasgos.';
  }
}
