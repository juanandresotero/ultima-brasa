// La pantalla de los poderes del héroe: a la izquierda los que ya tiene, con su tecla, y a la derecha una pestaña por brasa.
// Cada brasa ofrece cinco, uno de cada rama: se elige uno solo y los otros cuatro quedan descartados.
// Cada poder se muestra con su emblema (su dibujo, en el color de su rama): los dibujos están en poderes-dibujos.js.
import { PODERES, RAMAS_PODER, TECLAS_PODER } from '../datos.js';
import { comoSeAprende, deBrasa, poderesDe, porElegir } from '../reglas/heroe.js';
import { nombreTecla, teclaDe } from './controles.js';
import { CANDADO, emblema, glifo, GOTA_KI, RELOJ, tinte } from './poderes-dibujos.js';

const $ = (id) => document.getElementById(id);
/** La tecla del poder que está en ese lugar: la que tenga puesta quien juega. */
const tecla = (lugar) => nombreTecla(teclaDe(`poder${lugar + 1}`));
const BRASAS = ['Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto'];
/** Lo que cuesta y lo que tarda en volver, en dos fichas. */
const fichas = (p) => `<span class="fichas"><span class="ki">${GOTA_KI}${p.ki ? `${p.ki} ki` : 'gratis'}</span><span>${RELOJ}${p.espera} s</span></span>`;

export class Poderes {
  /** `html(id, contenido)`: escribe solo si cambió. */
  constructor(partida, html) {
    this.partida = partida;
    this.html = html;
    this.brasa = 1; // qué brasa se está mirando
    this.confirma = null; // el que tocó una vez: elegir es para siempre, se pide dos veces
    $('poderes').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { brasa, elegir, ir } = b.dataset;
      if (b.classList.contains('cerrar')) this.alternar(false);
      else if (brasa) { this.brasa = Number(brasa); this.confirma = null; }
      else if (ir) { this.brasa = PODERES[ir].fila; this.confirma = null; } // desde el resumen, a la brasa de ese poder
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
    if (abrir) this.partida.interfaz.soloUna('poderes');
    this.confirma = null;
    if (abrir && h) this.brasa = Math.min(BRASAS.length, poderesDe(h).length + 1); // abre en la brasa que toca elegir
  }

  actualizar(estado) {
    const h = estado.heroe;
    if (!this.abierta) return;
    if (!h || h.cautivo) return this.alternar(false);
    const mios = poderesDe(h);
    const quedan = porElegir(h);
    this.html('pod-estado', quedan ? `Tenés <b>${quedan}</b> ${quedan === 1 ? 'poder' : 'poderes'} para elegir. Es para siempre.` : mios.length < TECLAS_PODER.length ? `Sabe ${mios.length} de ${TECLAS_PODER.length}. El próximo se gana con otra hoguera.` : 'Ya eligió sus cinco poderes.');
    this.html('pod-mios', TECLAS_PODER.map((_, i) => {
      const p = PODERES[mios[i]];
      if (p) return `<button data-ir="${mios[i]}" class="sabe" style="${tinte(p.rama)}">${emblema(mios[i], 'chico', `<kbd>${tecla(i)}</kbd>`)}<span><b>${p.nombre}</b>${fichas(p)}</span></button>`;
      const toca = i < mios.length + quedan;
      return `<div class="${toca ? 'elegir' : ''}"><i class="emblema chico vacio">${toca ? '+' : CANDADO}<kbd>${tecla(i)}</kbd></i><span><b>${toca ? 'Para elegir' : 'Lugar libre'}</b><small>${toca ? 'Elegí uno de los cinco.' : 'Se gana con otra hoguera.'}</small></span></div>`;
    }).join(''));
    // Una pestaña por brasa: el poder que se eligió con ella, o si toca elegir, o que todavía falta.
    this.html('pod-ramas', BRASAS.map((nombre, i) => {
      const suyo = deBrasa(i + 1).find((id) => mios.includes(id)) ?? null;
      const puede = quedan > 0 && i === mios.length;
      const dice = suyo ? PODERES[suyo].nombre : puede ? 'Elegí uno' : i < mios.length ? 'Ya elegido' : 'Otra hoguera';
      return `<button data-brasa="${i + 1}" style="${tinte(suyo ? PODERES[suyo].rama : 'brasa')}" class="${i + 1 === this.brasa ? 'activo' : ''}${puede ? ' puede' : ''}${!suyo && !puede ? ' falta' : ''}">${suyo ? glifo(suyo) : `<i class="numero">${i + 1}</i>`}<b>${nombre}</b><small>${dice}</small></button>`;
    }).join(''));
    this.html('pod-cuerpo', `<p class="lema" style="${tinte('brasa')}"><b>${['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto'][this.brasa - 1]} poder</b><span>Elegís uno solo de estos cinco. Los otros cuatro se pierden para siempre.</span></p><ol class="camino-poder">${deBrasa(this.brasa).map((id) => this.carta(estado, id, mios)).join('')}</ol>`);
  }

  /** Uno de los cinco de esa brasa: de qué rama es, qué hace, cuánto cuesta y, si se puede, el botón para elegirlo. */
  carta(estado, id, mios) {
    const p = PODERES[id];
    const lugar = mios.indexOf(id);
    const motivo = lugar < 0 && comoSeAprende(estado, id);
    const perdido = lugar < 0 && p.fila <= mios.length;
    const clase = lugar >= 0 ? 'sabe' : perdido ? 'cerrado perdido' : motivo ? 'cerrado' : 'puede';
    const pie = lugar >= 0 ? '<em>El que elegiste</em>' : perdido ? '<em>Descartado</em>' : motivo ? `<em>${CANDADO}${motivo}</em>`
      : `<button data-elegir="${id}" class="${this.confirma === id ? 'seguro' : ''}">${this.confirma === id ? 'Es para siempre. Tocá otra vez' : 'Elegir'}</button>`;
    // Arriba, su emblema: encendido y con su tecla si lo sabe, latiendo si se puede elegir, apagado y con candado si todavía no.
    const insignia = lugar >= 0 ? `<kbd>${tecla(lugar)}</kbd>` : perdido ? '<kbd>×</kbd>' : motivo ? `<kbd>${CANDADO}</kbd>` : '';
    return `<li class="${clase}" style="${tinte(p.rama)}"><small class="de">${RAMAS_PODER[p.rama][0]}</small>${emblema(id, lugar >= 0 ? '' : motivo ? 'apagado' : 'llama', insignia)}<h4>${p.nombre}</h4><p>${p.texto}</p>${fichas(p)}${pie}</li>`;
  }
}
