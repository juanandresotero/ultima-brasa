// El mapa de viaje: el héroe se teletransporta a cualquiera de tus luces o al portal.
import { cruzoPortal, destinos } from '../reglas/final.js';
import { objetivo } from '../reglas/misiones.js';

const $ = (id) => document.getElementById(id);
const REFRESCO = 300; // milisegundos

export class Viaje {
  constructor(partida, minimapa) {
    this.partida = partida;
    this.minimapa = minimapa;
    $('viaje').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('cerrar')) return this.alternar(false);
      const [x, y] = b.dataset.lugar.split(',').map(Number);
      partida.viajar(x, y);
    };
  }

  get abierto() {
    return !$('viaje').hidden;
  }

  alternar(abrir = !this.abierto) {
    const { estado, interfaz } = this.partida;
    if (abrir && !cruzoPortal(estado)) return interfaz.avisar('El héroe aprende a viajar al cruzar el portal');
    if (abrir) interfaz.cerrarPaneles();
    $('viaje').hidden = !abrir;
    this.hecho = 0;
  }

  actualizar(estado) {
    if (!this.abierto || performance.now() - this.hecho < REFRESCO) return;
    this.hecho = performance.now();
    const { interfaz } = this.partida;
    const falta = Math.ceil((estado.heroe.listo.viaje ?? 0) - estado.tiempo);
    interfaz.html('viaje-texto', falta > 0 ? `Se recupera del último viaje: ${falta} s.` : 'Tocá una luz para aparecer a su lado.');
    this.minimapa.copiar($('viaje-mapa'));
    const lugar = ({ x, y }) => `left:${(((x + 0.5) / estado.lado) * 100).toFixed(2)}%;top:${(((y + 0.5) / estado.lado) * 100).toFixed(2)}%`;
    const meta = objetivo(estado);
    interfaz.html('viaje-lugares', destinos(estado).map((d) => `<button class="${d.que}" data-lugar="${d.x},${d.y}" style="${lugar(d)}" data-tip="${d.nombre}|Viajar ahí." aria-label="Viajar: ${d.nombre}"></button>`).join('')
      + (meta ? `<i class="meta" style="${lugar(meta)}"></i>` : '') + `<i class="yo" style="${lugar(estado.heroe)}"></i>`);
  }
}
