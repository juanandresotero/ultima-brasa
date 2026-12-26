// La pantalla de los poderes del héroe: a la izquierda los que ya tiene, con su tecla, y a la derecha su árbol, una pestaña por rama.
// Cada rama es un camino de cinco pasos, de izquierda a derecha: para elegir uno hay que saber el anterior.
import { PODERES, RAMAS_PODER, TECLAS_PODER } from '../datos.js';
import { comoSeAprende, poderesDe, porElegir } from '../reglas/heroe.js';
import { nombreTecla, teclaDe } from './controles.js';

const $ = (id) => document.getElementById(id);
/** La tecla del poder que está en ese lugar: la que tenga puesta quien juega. */
const tecla = (lugar) => nombreTecla(teclaDe(`poder${lugar + 1}`));
const deRama = (rama) => Object.keys(PODERES).filter((id) => PODERES[id].rama === rama);

export class Poderes {
  /** `html(id, contenido)`: escribe solo si cambió. */
  constructor(partida, html) {
    this.partida = partida;
    this.html = html;
    this.rama = Object.keys(RAMAS_PODER)[0];
    this.confirma = null; // el que tocó una vez: elegir es para siempre, se pide dos veces
    $('poderes').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { rama, elegir, ir } = b.dataset;
      if (b.classList.contains('cerrar')) this.alternar(false);
      else if (rama) { this.rama = rama; this.confirma = null; }
      else if (ir) { this.rama = PODERES[ir].rama; this.confirma = null; } // desde el resumen, a la rama de ese poder
      else if (elegir) {
        if (this.confirma === elegir && partida.ordenar({ tipo: 'elegirPoder', id: elegir })) this.confirma = null;
        else this.confirma = elegir;
      }
    };
  }

  get abierta() {
    return !$('poderes').hidden;
  }

  alternar(abrir = !this.abierta) {
    const h = this.partida.estado.heroe;
    if (abrir && (!h || h.cautivo)) return;
    $('poderes').hidden = !abrir;
    this.confirma = null;
    if (abrir && h && porElegir(h)) { // abre en una rama donde haya algo para elegir
      const hay = Object.keys(RAMAS_PODER).find((r) => deRama(r).some((id) => !poderesDe(h).includes(id) && !comoSeAprende(this.partida.estado, id)));
      if (hay && !deRama(this.rama).some((id) => !poderesDe(h).includes(id) && !comoSeAprende(this.partida.estado, id))) this.rama = hay;
    }
  }

  actualizar(estado) {
    const h = estado.heroe;
    if (!this.abierta) return;
    if (!h || h.cautivo) return this.alternar(false);
    const mios = poderesDe(h);
    const quedan = porElegir(h);
    this.html('pod-estado', quedan ? `Tenés <b>${quedan}</b> ${quedan === 1 ? 'poder' : 'poderes'} para elegir. Es para siempre.` : mios.length < TECLAS_PODER.length ? `Sabe ${mios.length} de ${TECLAS_PODER.length}. El próximo se elige con la próxima brasa.` : 'Ya eligió sus cinco poderes.');
    this.html('pod-mios', TECLAS_PODER.map((_, i) => {
      const p = PODERES[mios[i]];
      if (p) return `<button data-ir="${mios[i]}" class="sabe"><kbd>${tecla(i)}</kbd><span><b>${p.nombre}</b><small>${RAMAS_PODER[p.rama][0]} · ${p.ki ? `${p.ki} de ki` : 'sin ki'} · ${p.espera} s</small></span></button>`;
      return `<div class="${i < mios.length + quedan ? 'elegir' : ''}"><kbd>${tecla(i)}</kbd><span><b>${i < mios.length + quedan ? 'Para elegir' : 'Lugar libre'}</b><small>${i < mios.length + quedan ? 'Elegilo en el árbol.' : 'Se abre con otra brasa.'}</small></span></div>`;
    }).join(''));
    this.html('pod-ramas', Object.entries(RAMAS_PODER).map(([rama, [nombre]]) => {
      const sabe = deRama(rama).filter((id) => mios.includes(id)).length;
      const puede = quedan && deRama(rama).some((id) => !mios.includes(id) && !comoSeAprende(estado, id));
      return `<button data-rama="${rama}" class="${rama === this.rama ? 'activo' : ''}${puede ? ' puede' : ''}"><b>${nombre}</b><small>${sabe} de 5</small></button>`;
    }).join(''));
    this.html('pod-cuerpo', `<p class="explica">${RAMAS_PODER[this.rama][1]} Se avanza de izquierda a derecha: para elegir uno hay que saber el anterior.</p><ol class="camino-poder">${deRama(this.rama).map((id) => this.paso(estado, id, mios)).join('')}</ol>`);
  }

  /** Un paso de la rama: qué hace, cuánto cuesta y, si se puede, el botón para elegirlo. */
  paso(estado, id, mios) {
    const p = PODERES[id];
    const lugar = mios.indexOf(id);
    const motivo = lugar < 0 && comoSeAprende(estado, id);
    const clase = lugar >= 0 ? 'sabe' : motivo ? 'cerrado' : 'puede';
    const pie = lugar >= 0 ? `<em>Lo sabe: tecla ${tecla(lugar)}</em>` : motivo ? `<em>${motivo}</em>`
      : `<button data-elegir="${id}" class="${this.confirma === id ? 'seguro' : ''}">${this.confirma === id ? 'Es para siempre. Tocá otra vez' : 'Elegir'}</button>`;
    return `<li class="${clase}"><i>${lugar >= 0 ? tecla(lugar) : p.fila}</i><h4>${p.nombre}</h4><p>${p.texto}</p><small>${p.ki ? `Gasta ${p.ki} de ki` : 'No gasta ki'} · vuelve a los ${p.espera} s</small>${pie}</li>`;
  }
}
