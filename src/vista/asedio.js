// Que siempre se sepa cuándo te atacan: la cuenta de la horda que se junta, el cartel de ataque hasta que cae el último,
// y los dos medallones pegados al mapita, con cuántos cruzan las tinieblas y cuántos ya pisan tu luz.
import { ataque, dondeAndan } from '../reglas/hordas.js';

const $ = (id) => document.getElementById(id);
const FESTEJA = 5000; // milisegundos que queda dicho que ya pasó
const TITULOS = { horda: 'La horda', piedra: 'La venganza de la piedra', nucleo: 'Vienen por el Núcleo', noche: 'La noche' };
const OJOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.500 10.500 13 9 16.500 4.500 14.500ZM21 9.500 13.500 13 15 16.500 19.500 14.500Z"/></svg>';
const LLAMA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.500 2C13 7 18.500 9 18.500 15A6.500 6.500 0 0 1 5.500 15C5.500 12 7 10.500 8 8.500 8.500 10.500 9.500 11 10 11 11 8 10.500 5 12.500 2Z"/></svg>';

export class Asedio {
  constructor(interfaz) { this.interfaz = interfaz; }

  mostrar(estado) {
    if (this.de !== estado) Object.assign(this, { de: estado, antes: null, mayor: 0, paso: 0 });
    const { interfaz } = this;
    const a = ataque(estado);
    if (!a && this.antes) this.paso = performance.now() + FESTEJA;
    if (a?.que !== this.antes?.que) this.mayor = 0;
    this.antes = a;
    const festeja = !a && performance.now() < this.paso && !['derrota', 'victoria'].includes(estado.fase);
    document.body.classList.toggle('atacado', Boolean(a));
    $('ataque').hidden = !a && !festeja;
    $('ataque').classList.toggle('paso', festeja);
    if (a) {
      this.mayor = Math.max(this.mayor, a.total ?? 0, a.quedan);
      interfaz.html('ataque-que', `<em>En ataque</em>${TITULOS[a.que]}${a.tanda ? ` <small>${a.tanda} de ${a.de}</small>` : ''}`);
      interfaz.html('ataque-quedan', `Quedan <b>${a.quedan}</b> de ${this.mayor}`);
      $('ataque-va').style.width = `${(a.quedan / Math.max(1, this.mayor)) * 100}%`;
    } else if (festeja) {
      interfaz.html('ataque-que', 'Pasó el ataque');
      interfaz.html('ataque-quedan', 'Ya no queda ninguno.');
    }
    const cuenta = estado.modo === 'expansion' && !estado.huella;
    $('cuantos').hidden = !cuenta;
    if (!cuenta) return;
    const { oscuro, luz } = dondeAndan(estado);
    interfaz.html('cuantos-oscuro', `${OJOS}<b>${oscuro}</b>`);
    interfaz.html('cuantos-luz', `${LLAMA}<b>${luz}</b>`);
    $('cuantos-oscuro').classList.toggle('hay', oscuro > 0);
    $('cuantos-luz').classList.toggle('hay', luz > 0);
  }
}
