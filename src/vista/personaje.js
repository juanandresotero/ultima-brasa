import { EVOLUCIONES, HEROE, MASCOTA, PODERES } from '../datos.js';
import { atributosHeroe, cristalDe, esMagica, evolucion, evolucionTrabada, nombrePieza, paraSubirHeroe, rasgoDe, vivo, comoSeAprende } from '../reglas/heroe.js';
import { GRADO_COLOR } from './heroe.js';
import { laminaHeroe, laminaPieza } from './laminas.js';

const $ = (id) => document.getElementById(id);
const RANURAS = Object.keys(HEROE.piezas);
const QUE_SUBE = { arma: 'daño', armadura: 'vida', amuleto: 'ki', casco: 'vida', guantes: 'daño', rodilleras: 'velocidad', botas: 'velocidad', escudo: 'bloqueo' };
const MAGICA = '#7df0ff';
const color = (p) => (esMagica(p) ? MAGICA : `#${GRADO_COLOR[p.grado - 1].toString(16).padStart(6, '0')}`);
const cuanto = ({ ranura, grado }) => Math.round(HEROE.piezas[ranura][1] * grado * 100);

/** Pantalla del héroe: él con lo que lleva puesto, la mochila en casilleros, y su camino de evolución. */
export class Personaje {
  constructor(partida, html) {
    this.partida = partida;
    this.html = html;
    this.mirando = null; // qué pieza se ve en detalle: el nombre de una ranura o un lugar de la mochila
    $('personaje').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { ver, equipar, desarmar } = b.dataset;
      if (b.id === 'per-romper') { if (partida.ordenar({ tipo: 'desarmarPeores' })) this.mirando = null; return; }
      if (b.classList.contains('cerrar')) this.alternar(false);
      else if (ver) this.mirando = RANURAS.includes(ver) ? ver : Number(ver);
      else if (equipar) this.poner(Number(equipar));
      else if (desarmar && partida.ordenar({ tipo: 'desarmar', indice: Number(desarmar) })) this.mirando = null;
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
    this.html('per-mochila-titulo', `Mochila<small>${h.mochila.length} de ${HEROE.mochila}</small>${h.mochila.length ? '<button id="per-romper" data-tip="Romper lo que sobra|Cambia por cristal todo lo que no sea de mejor grado que lo que lleva puesto.">Romper lo que sobra</button>' : ''}`);
    this.html('per-mochila', Array.from({ length: HEROE.mochila }, (_, i) => this.casillero(h.mochila[i], i, h)).join(''));
    this.html('per-detalle', this.detalle(h));
    this.html('per-poderes', Object.entries(PODERES).map(([poder, p], i) => {
      const sabe = i < h.brasas;
      const actual = i === h.brasas - 1;
      return `<li class="${sabe ? 'sabe' : ''}${actual ? ' actual' : ''}"><i>${p.tecla.toUpperCase()}</i><div><em>${sabe ? `Brasa ${i + 1}` : comoSeAprende(estado, poder)}</em><b>${p.nombre}</b><small>${p.texto} Gasta ${p.ki} de ki.</small></div></li>`;
    }).join(''));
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
      [Math.round(a.vidaMax), 'vida'], [Math.round(a.kiMax), 'ki'], [Math.round(HEROE.espada.danio * a.fuerza), 'daño'],
      [a.cadencia.toFixed(1), 'golpes por s'], [a.velocidad.toFixed(1), 'velocidad'], [a.luzMax.toFixed(1), 'luz'],
    ];
    this.html('per-datos', datos.map(([n, que]) => `<span><b>${n}</b>${que}</span>`).join(''));
    const { libre } = estado.mascota;
    this.html('per-mascota', libre ? `${MASCOTA.nombre} lo acompaña. Si va perdiendo, le da +${Math.round(MASCOTA.fuerza * 100)} % de daño.` : `Le falta encontrar a ${MASCOTA.nombre}, su guardiana.`);
  }

  ranura(r, p) {
    const clases = ['ranura', r, !p && 'vacia', this.mirando === r && 'mirada'].filter(Boolean).join(' ');
    return `<button class="${clases}" ${p ? `data-ver="${r}" style="--grado: ${color(p)}"` : 'disabled'}><i>${p ? laminaPieza(p) : ''}</i><small>${HEROE.piezas[r][0]}</small></button>`;
  }

  casillero(p, i, h) {
    if (!p) return '<span class="casillero"></span>';
    const mejor = p.grado > (h.piezas[p.ranura]?.grado ?? 0);
    return `<button class="casillero lleno${this.mirando === i ? ' mirada' : ''}" data-ver="${i}" style="--grado: ${color(p)}" aria-label="${nombrePieza(p)}">${laminaPieza(p)}${mejor ? '<u></u>' : ''}</button>`;
  }

  /** La pieza elegida, comparada con la que lleva puesta. */
  detalle(h) {
    const deMochila = typeof this.mirando === 'number';
    const p = deMochila ? h.mochila[this.mirando] : h.piezas[this.mirando];
    if (!p) return `<p class="ayuda">${h.mochila.length ? 'Tocá una pieza para verla. Con doble clic se la pone.' : 'Todavía no hay nada guardado. Las piezas las sueltan los enemigos que él lastima, más seguido si los vence solo: quedan en el piso y las agarrás tocándolas de cerca. También aparecen en ruinas y hogueras: mejores cuanto más lejos.'} Si el héroe cae, todo queda en el lugar hasta que vayas a buscarlo.</p>`;
    const puesta = h.piezas[p.ranura];
    const rasgo = rasgoDe(p);
    const dif = deMochila ? cuanto(p) - (puesta ? cuanto(puesta) : 0) : 0;
    const signo = dif > 0 ? `<u class="sube">${dif} más que la puesta</u>` : dif < 0 ? `<u class="baja">${-dif} menos que la puesta</u>` : '';
    return `<div class="ficha" style="--grado: ${color(p)}"><div class="grande">${laminaPieza(p)}</div><div>
      <h4>${nombrePieza(p)}</h4><p><b>+${cuanto(p)} %</b> de ${QUE_SUBE[p.ranura]} ${signo}</p><p class="rasgo"><b>${esMagica(p) ? 'Mágica' : rasgo.nombre}</b> ${rasgo.texto}</p>
      ${deMochila && puesta ? `<p class="contra">Lleva puesta: ${nombrePieza(puesta)}${esMagica(puesta) ? '' : `, ${rasgoDe(puesta).nombre}`}. ${rasgoDe(puesta).texto}</p>` : ''}</div>
      ${deMochila ? `<footer><button class="principal" data-equipar="${this.mirando}">Ponérsela</button><button data-desarmar="${this.mirando}">Romper por ${cristalDe(p)} <i class="punto cristal"></i></button></footer>` : ''}</div>`;
  }
}
