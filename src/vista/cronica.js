// "La historia hasta acá": un libro que se abre en medio de la partida. A la izquierda, lo que pasó, acto por acto; a la derecha, las cartas
// y marcas que se fueron encontrando en las ruinas, para volver a leerlas. El juego espera mientras está abierto.
import { hastaAca } from '../datos-cronica.js';
import { RELATOS, RELATOS_CARCEL } from '../datos.js';
import { perfil } from './perfil.js';
import { accionDe } from './controles.js';
import { sonar } from './sonido.js';

const $ = (id) => document.getElementById(id);
const NUMEROS = ['', 'Acto uno', 'Acto dos', 'Acto tres', 'Acto cuatro'];
const CARTAS = [['En las ruinas del mundo', RELATOS], ['En las paredes de la cárcel', RELATOS_CARCEL]];

/** Lo último que se supo: para recordarlo al volver a una partida. */
export const loUltimo = (estado) => hastaAca(estado).at(-1).renglones.at(-1);

export class Cronica {
  constructor(alCerrar) {
    this.alCerrar = alCerrar;
    $('cronica-cerrar').onclick = () => this.cerrar();
    $('cronica').onclick = (e) => { if (e.target === $('cronica')) this.cerrar(); };
    addEventListener('keydown', (e) => {
      if (!this.abierta) return;
      if (!['arrowup', 'arrowdown', 'pageup', 'pagedown', 'tab'].includes(e.key.toLowerCase())) e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && (['escape', 'enter', ' '].includes(e.key.toLowerCase()) || accionDe(e.key.toLowerCase()) === 'historia')) this.cerrar();
    }, true);
  }

  get abierta() {
    return !$('cronica').hidden;
  }

  abrir(estado) {
    const actos = hastaAca(estado);
    $('cronica-actos').innerHTML = actos.map(({ acto, titulo, renglones }, i) => `<section><small>${NUMEROS[acto]}</small><h3>${titulo}</h3>${renglones.map((r, k) => `<p${i === actos.length - 1 && k === renglones.length - 1 ? ' class="ultimo"' : ''}>${r}</p>`).join('')}</section>`).join('');
    const va = estado.episodio ?? 1;
    $('cronica-cartas').innerHTML = CARTAS.map(([donde, todas], i) => {
      const n = perfil.cartas[i];
      if (!n && (i || va > 1) && va !== i + 1) return '';
      return `<section><small>${donde}</small><h3>${n} de ${todas.length}</h3>${todas.slice(0, n).map((t) => `<blockquote>${t}</blockquote>`).join('') || '<p class="vacio">Todavía no encontraste ninguna. Están en las ruinas: llevá tu luz hasta una.</p>'}</section>`;
    }).join('');
    $('cronica').hidden = false;
    $('cronica-actos').scrollTop = $('cronica-actos').scrollHeight; // lo último es lo que se vino a buscar
    $('cronica-cartas').scrollTop = $('cronica-cartas').scrollHeight;
    $('cronica-cerrar').focus({ preventScroll: true });
    sonar('pagina');
  }

  cerrar() {
    $('cronica').hidden = true;
    this.alCerrar();
  }
}
