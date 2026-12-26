// La pantalla de los poderes del héroe: a la izquierda los que ya tiene, con su tecla, y a la derecha su árbol, una pestaña por rama.
// Cada rama es un camino de cinco pasos, de izquierda a derecha: para elegir uno hay que saber el anterior.
// Cada poder se muestra con su emblema (su dibujo, en el color de su rama): los dibujos están en poderes-dibujos.js.
import { PODERES, RAMAS_PODER, TECLAS_PODER } from '../datos.js';
import { comoSeAprende, poderesDe, porElegir } from '../reglas/heroe.js';
import { nombreTecla, teclaDe } from './controles.js';
import { CANDADO, emblema, glifo, GOTA_KI, RELOJ, tinte } from './poderes-dibujos.js';

const $ = (id) => document.getElementById(id);
/** La tecla del poder que está en ese lugar: la que tenga puesta quien juega. */
const tecla = (lugar) => nombreTecla(teclaDe(`poder${lugar + 1}`));
const deRama = (rama) => Object.keys(PODERES).filter((id) => PODERES[id].rama === rama);
/** Lo que cuesta y lo que tarda en volver, en dos fichas. */
const fichas = (p) => `<span class="fichas"><span class="ki">${GOTA_KI}${p.ki ? `${p.ki} ki` : 'gratis'}</span><span>${RELOJ}${p.espera} s</span></span>`;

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
      if (p) return `<button data-ir="${mios[i]}" class="sabe" style="${tinte(p.rama)}">${emblema(mios[i], 'chico', `<kbd>${tecla(i)}</kbd>`)}<span><b>${p.nombre}</b>${fichas(p)}</span></button>`;
      const toca = i < mios.length + quedan;
      return `<div class="${toca ? 'elegir' : ''}"><i class="emblema chico vacio">${toca ? '+' : CANDADO}<kbd>${tecla(i)}</kbd></i><span><b>${toca ? 'Para elegir' : 'Lugar libre'}</b><small>${toca ? 'Elegilo en el árbol.' : 'Se abre con otra brasa.'}</small></span></div>`;
    }).join(''));
    this.html('pod-ramas', Object.entries(RAMAS_PODER).map(([rama, [nombre]]) => {
      const sabe = deRama(rama).filter((id) => mios.includes(id)).length;
      const puede = quedan && deRama(rama).some((id) => !mios.includes(id) && !comoSeAprende(estado, id));
      const puntos = deRama(rama).map((id) => `<i class="${mios.includes(id) ? 'si' : ''}"></i>`).join('');
      return `<button data-rama="${rama}" style="${tinte(rama)}" class="${rama === this.rama ? 'activo' : ''}${puede ? ' puede' : ''}" aria-label="${nombre}: sabe ${sabe} de 5">${glifo(deRama(rama)[0])}<b>${nombre}</b><span class="puntos">${puntos}</span></button>`;
    }).join(''));
    this.html('pod-cuerpo', `<div style="${tinte(this.rama)}"><p class="lema"><b>${RAMAS_PODER[this.rama][0]}</b><span>${RAMAS_PODER[this.rama][1]} Se avanza de izquierda a derecha: para elegir uno hay que saber el anterior.</span></p><ol class="camino-poder">${deRama(this.rama).map((id) => this.paso(estado, id, mios)).join('')}</ol></div>`);
  }

  /** Un paso de la rama: qué hace, cuánto cuesta y, si se puede, el botón para elegirlo. */
  paso(estado, id, mios) {
    const p = PODERES[id];
    const lugar = mios.indexOf(id);
    const motivo = lugar < 0 && comoSeAprende(estado, id);
    const clase = lugar >= 0 ? 'sabe' : motivo ? 'cerrado' : 'puede';
    const pie = lugar >= 0 ? '<em>Ya lo sabe</em>' : motivo ? `<em>${CANDADO}${motivo}</em>`
      : `<button data-elegir="${id}" class="${this.confirma === id ? 'seguro' : ''}">${this.confirma === id ? 'Es para siempre. Tocá otra vez' : 'Elegir'}</button>`;
    // Arriba, su emblema: encendido y con su tecla si lo sabe, latiendo si se puede elegir, apagado y con candado si todavía no.
    const insignia = lugar >= 0 ? `<kbd>${tecla(lugar)}</kbd>` : motivo ? `<kbd>${CANDADO}</kbd>` : '';
    return `<li class="${clase}">${emblema(id, lugar >= 0 ? '' : motivo ? 'apagado' : 'llama', insignia)}<h4>${p.nombre}</h4><p>${p.texto}</p>${fichas(p)}${pie}</li>`;
  }
}
