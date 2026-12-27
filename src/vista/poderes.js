// La pantalla de los poderes del héroe: a la izquierda los que ya tiene, con su tecla, y a la derecha una pestaña por brasa.
// Cada brasa ofrece cinco, uno de cada rama: se elige uno solo. Después, cada uno se puede resetear por separado.
// Cada poder se muestra con su emblema (su dibujo, en el color de su rama): los dibujos están en poderes-dibujos.js.
import { PODERES, RAMAS_PODER, TECLAS_PODER } from '../datos.js';
import { comoSeAprende, comoSeGana, costoResetear, deBrasa, poderesDe, porElegir } from '../reglas/heroe.js';
import { nombreTecla, teclaDe } from './controles.js';
import { comoSeVe } from './heroe.js';
import { lienzoMuestra, pintarMuestra } from './poderes-muestra.js';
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
    this.confirma = null; // el que tocó una vez: se pide dos veces
    this.resetea = null; // el poder que está cambiando; hasta que elija otro, lo sigue teniendo
    $('poderes').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const { brasa, elegir, ir, resetear } = b.dataset;
      if (brasa || ir) this.resetea = null;
      if (b.classList.contains('cerrar')) this.alternar(false);
      else if (brasa) { this.brasa = Number(brasa); this.confirma = null; }
      else if (ir) { this.brasa = PODERES[ir].fila; this.confirma = null; } // desde el resumen, a la brasa de ese poder
      else if (resetear) { this.resetea = this.resetea === resetear ? null : resetear; this.confirma = null; }
      else if (elegir) {
        if (this.confirma === elegir && partida.ordenar(this.resetea ? { tipo: 'cambiarPoder', viejo: this.resetea, id: elegir } : { tipo: 'elegirPoder', id: elegir })) this.confirma = this.resetea = null;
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
    this.confirma = this.resetea = null;
    if (abrir) this.animar();
    if (abrir && h) this.brasa = Math.min(BRASAS.length, poderesDe(h).length + 1); // abre en la brasa que toca elegir
    if (abrir) this.actualizar(this.partida.estado); // que nunca se vea vacía
  }

  /** Mueve las muestras mientras la ventana está abierta. */
  animar() {
    cancelAnimationFrame(this.cuadro);
    const mover = (ahora) => {
      const h = this.partida.estado?.heroe;
      if (!this.abierta || !h) return;
      for (const lienzo of $('pod-cuerpo').querySelectorAll('canvas')) pintarMuestra(lienzo.getContext('2d'), lienzo.dataset.muestra, comoSeVe(h), ahora / 1000);
      this.cuadro = requestAnimationFrame(mover);
    };
    this.cuadro = requestAnimationFrame(mover);
  }

  actualizar(estado) {
    const h = estado.heroe;
    if (!this.abierta) return;
    if (!h || h.cautivo) return this.alternar(false);
    const mios = poderesDe(h);
    const quedan = porElegir(h);
    this.html('pod-estado', quedan ? `Tenés <b>${quedan}</b> ${quedan === 1 ? 'poder' : 'poderes'} para elegir.` : mios.length < TECLAS_PODER.length ? `Sabe ${mios.length} de ${TECLAS_PODER.length}. El próximo se gana ${comoSeGana(estado)}.` : 'Ya eligió sus cinco poderes. Cada uno se puede resetear por separado.');
    this.html('pod-mios', TECLAS_PODER.map((_, i) => {
      const p = PODERES[mios[i]];
      if (p) return `<button data-ir="${mios[i]}" class="sabe" style="${tinte(p.rama)}">${emblema(mios[i], 'chico', `<kbd>${tecla(i)}</kbd>`)}<span><b>${p.nombre}</b>${fichas(p)}</span></button>`;
      const toca = i < mios.length + quedan;
      return `<div class="${toca ? 'elegir' : ''}"><i class="emblema chico vacio">${toca ? '+' : CANDADO}<kbd>${tecla(i)}</kbd></i><span><b>${toca ? 'Para elegir' : 'Lugar libre'}</b><small>${toca ? 'Elegí uno de los cinco.' : `Se gana ${comoSeGana(estado)}.`}</small></span></div>`;
    }).join(''));
    // Una pestaña por brasa: el poder que se eligió con ella, o si toca elegir, o que todavía falta.
    this.html('pod-ramas', BRASAS.map((nombre, i) => {
      const suyo = deBrasa(i + 1).find((id) => mios.includes(id)) ?? null;
      const puede = quedan > 0 && i === mios.length;
      const dice = suyo ? PODERES[suyo].nombre : puede ? 'Elegí uno' : i < mios.length ? 'Ya elegido' : estado.modo === 'expansion' ? 'Otra hoguera' : 'Más noches';
      return `<button data-brasa="${i + 1}" style="${tinte(suyo ? PODERES[suyo].rama : 'brasa')}" class="${i + 1 === this.brasa ? 'activo' : ''}${puede ? ' puede' : ''}${!suyo && !puede ? ' falta' : ''}">${suyo ? glifo(suyo) : `<i class="numero">${i + 1}</i>`}<b>${nombre}</b><small>${dice}</small></button>`;
    }).join(''));
    this.html('pod-cuerpo', `<p class="lema" style="${tinte('brasa')}"><b>${['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto'][this.brasa - 1]} poder</b><span>${this.resetea ? `Elegí el que va en lugar de ${PODERES[this.resetea].nombre}. Cuesta ${costoResetear(this.resetea)} de cristal y tenés ${Math.floor(estado.recursos.cristal)}. Tus otros poderes no se tocan.` : 'Elegís uno solo de estos cinco. Después lo podés resetear, pagando cristal.'}</span></p><ol class="camino-poder">${deBrasa(this.brasa).map((id) => this.carta(estado, id, mios)).join('')}</ol>`);
  }

  /** Uno de los cinco de esa brasa: de qué rama es, qué hace, cuánto cuesta y, si se puede, el botón para elegirlo. */
  carta(estado, id, mios) {
    const p = PODERES[id];
    const lugar = mios.indexOf(id);
    const motivo = lugar < 0 && comoSeAprende(estado, id);
    const perdido = lugar < 0 && p.fila <= mios.length;
    const cambia = this.resetea && lugar < 0; // está reseteando este nivel: los otros cuatro vuelven a estar para elegir
    const elegible = `<button data-elegir="${id}" class="${this.confirma === id ? 'seguro' : ''}">${this.confirma === id ? 'Tocá otra vez' : 'Elegir'}</button>`;
    const clase = lugar >= 0 ? 'sabe' : cambia ? 'puede' : perdido ? 'cerrado perdido' : motivo ? 'cerrado' : 'puede';
    const pie = lugar >= 0 ? `<button class="resetear" data-resetear="${id}" data-tip="Resetear|Lo cambiás por otro de este nivel. Los demás quedan igual. Cuesta ${costoResetear(id)} de cristal.">${this.resetea === id ? 'Dejarlo' : `Resetear <i class="punto cristal"></i>${costoResetear(id)}`}</button>`
      : cambia ? elegible : perdido ? '<em>No elegido</em>' : motivo ? `<em>${CANDADO}${motivo}</em>`
      : elegible;
    // Arriba, el poder en acción y su emblema: encendido y con su tecla si lo sabe, latiendo si se puede elegir, apagado y con candado si todavía no.
    const insignia = lugar >= 0 ? `<kbd>${tecla(lugar)}</kbd>` : cambia ? '' : perdido ? '<kbd>×</kbd>' : motivo ? `<kbd>${CANDADO}</kbd>` : '';
    return `<li class="${clase}" style="${tinte(p.rama)}"><small class="de">${RAMAS_PODER[p.rama][0]}</small><div class="escena">${lienzoMuestra(id)}${emblema(id, `chico ${lugar >= 0 ? '' : motivo && !cambia ? 'apagado' : 'llama'}`, insignia)}</div><h4>${p.nombre}</h4><p>${p.texto}</p>${fichas(p)}${pie}</li>`;
  }
}
