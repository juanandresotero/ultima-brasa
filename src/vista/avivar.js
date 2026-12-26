// Avivar el Núcleo: el cartel que dice cuánto falta, la ventana donde se elige el regalo y los botones de los poderes de dios.
import { AVIVAR, CONSTRUCCIONES, DIOSES } from '../datos.js';
import { faltaParaAvivar, faltaParaInvocar, opcionesAvivar, RECURSOS, avivaDe } from '../reglas/nucleo.js';
import { guardarPerfil, perfil } from './perfil.js';
import { sonar } from './sonido.js';

const $ = (id) => document.getElementById(id);
const reloj = (s) => `${Math.floor(s / 60)}:${String(Math.ceil(s % 60) % 60).padStart(2, '0')}`;
const alcanza = () => perfil.brasas >= AVIVAR.brasas && perfil.meteoros >= AVIVAR.piedras;
const PRECIO = `<span class="cuesta"><i class="piedra"></i>${AVIVAR.piedras}<i class="brasa"></i>${AVIVAR.brasas}</span>`;

export class Avivar {
  /** `html(id, contenido)`: escribe solo si cambió. */
  constructor(partida, html) {
    this.partida = partida;
    this.html = html;
    $('aviva').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.dios) { // elegir dónde cae: el próximo toque en el mapa
        partida.soltar();
        partida.invocando = b.dataset.dios;
        partida.interfaz.avisar(`${DIOSES[b.dataset.dios].nombre}: tocá en el mapa dónde lo querés. Con Esc se cancela.`, true);
      } else this.alternar();
    };
    $('ventana-avivar').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('cerrar')) return this.alternar(false);
      const { que, cual } = b.dataset;
      if (!que) return;
      if (!alcanza()) { sonar('error'); return partida.interfaz.avisar('No te alcanza: las piedras de meteoro caen con los meteoritos, y las brasas se ganan jugando'); }
      if (!partida.ordenar({ tipo: 'avivar', que, cual })) return;
      perfil.brasas -= AVIVAR.brasas; // lo que cuesta sale de lo que queda entre partidas
      perfil.meteoros -= AVIVAR.piedras;
      guardarPerfil();
      sonar('hoguera');
      this.alternar(false);
    };
  }

  get abierta() {
    return !$('ventana-avivar').hidden;
  }

  alternar(abrir = !this.abierta) {
    $('ventana-avivar').hidden = !abrir;
  }

  actualizar(estado) {
    const sirve = estado.modo === 'expansion' && !estado.huella && !this.partida.enPrimera && estado.episodio !== 2;
    $('aviva').hidden = !sirve;
    if (!sirve) return this.alternar(false);
    const falta = faltaParaAvivar(estado);
    const { partida } = this;
    const dioses = avivaDe(estado).dioses.map((id) => {
      const espera = Math.ceil(faltaParaInvocar(estado, id));
      return `<button data-dios="${id}" class="${espera ? 'espera' : 'listo'}${partida.invocando === id ? ' activo' : ''}" data-tip="${DIOSES[id].nombre}|${DIOSES[id].texto} Vuelve a los ${DIOSES[id].espera} s."><b>${DIOSES[id].nombre}</b>${espera ? `<small>${reloj(espera)}</small>` : '<small>Listo</small>'}</button>`;
    }).join('');
    this.html('aviva', `<button class="${falta ? 'espera' : alcanza() ? 'listo' : 'caro'}" data-tip="Avivar el Núcleo|Cada 5 minutos podés avivarlo y elegir un regalo: abrir algo con candado, hacer florecer un recurso o un poder de dios. Cuesta ${AVIVAR.piedras} piedras de meteoro y ${AVIVAR.brasas} brasas."><b>Avivar el Núcleo</b><small>${falta ? `en ${reloj(falta)}` : alcanza() ? 'Listo: elegí tu regalo' : 'Listo, pero faltan piedras o brasas'}</small></button>${dioses}`);
    if (this.abierta) this.html('ventana-avivar', this.ventana(estado, falta));
  }

  ventana(estado, falta) {
    const { iconos } = this.partida;
    const { abrir, florecer, dios } = opcionesAvivar(estado);
    const traba = falta || !alcanza() ? 'disabled' : '';
    const boton = (que, cual, dibujo, nombre, texto) => `<button data-que="${que}" data-cual="${cual}" ${traba}>${dibujo}<span><b>${nombre}</b><small>${texto}</small></span></button>`;
    const obra = (t) => boton('abrir', t, `<i class="dibujo ${iconos.construccion(t, { nivel: 3, mut: estado.mutaciones?.[t] ?? 0 })}"></i>`, CONSTRUCCIONES[t].nombre, CONSTRUCCIONES[t].texto);
    const flor = (r) => boton('florecer', r, `<i class="punto ${r}"></i>`, RECURSOS[r], `Brotan ${AVIVAR.brotes} cerca del Núcleo, listos para una mina.`);
    const poder = (id) => boton('dios', id, '<i class="punto brasas"></i>', DIOSES[id].nombre, DIOSES[id].texto);
    const estadoAhora = falta ? `Todavía se está juntando: falta ${reloj(falta)}.` : alcanza() ? 'Elegí uno solo: el próximo va a tardar otros 5 minutos.' : `Te faltan ${[perfil.meteoros < AVIVAR.piedras && 'piedras de meteoro', perfil.brasas < AVIVAR.brasas && 'brasas'].filter(Boolean).join(' y ')}.`;
    return `<button class="cerrar" aria-label="Cerrar">×</button><header><h2>Avivar el Núcleo</h2><p>${estadoAhora} Cuesta ${PRECIO} y tenés <span class="cuesta"><i class="piedra"></i>${perfil.meteoros}<i class="brasa"></i>${perfil.brasas}</span></p></header>
      <div class="regalos"><section><h3>Abrir un candado</h3>${abrir.map(obra).join('') || '<p>Ya no te queda nada con candado.</p>'}</section>
      <section><h3>Hacer florecer</h3>${florecer.map(flor).join('')}</section>
      <section><h3>Un poder de dios</h3>${dios.map(poder).join('') || '<p>Ya tenés los tres.</p>'}</section></div>`;
  }
}
