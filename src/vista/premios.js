// Al encender una hoguera el juego se frena, la cámara va al fuego y se muestran, de a uno, los premios y lo que cambió.
import { conTeclas } from './controles.js';
import { BIOMAS, BRASAS, CONSTRUCCIONES, DIFICULTADES, EXPANSION, HEROE } from '../datos.js';
import { casillasMochila } from '../reglas/mochila.js';
import { tope } from '../reglas/estado.js';
import { laminaPieza } from './laminas.js';
import { sonar } from './sonido.js';
import { disponibles } from '../reglas/mejoras.js';
import { TACTIL } from './tactil.js';

const $ = (id) => document.getElementById(id);
const ANTES = 900; // milisegundos de fuego solo, antes del primer premio
const ENTRE = 380;
const CHISPAS = 16;

export class Premios {
  constructor(partida) {
    this.partida = partida;
    this.relojes = [];
    $('premios-seguir').onclick = () => this.cerrar();
    addEventListener('keydown', (e) => {
      if (!this.abierta || e.repeat || !['Enter', ' ', 'Escape'].includes(e.key)) return;
      e.preventDefault();
      if (performance.now() > this.desde + ANTES) this.cerrar(); // para no saltearlo sin querer
    });
  }

  get abierta() {
    return !$('premios').hidden;
  }

  /** `hoguera`: el evento. `poder`: si la brasa le dejó un poder para elegir. `alCerrar` se llama al seguir. */
  mostrar(estado, hoguera, poder, alCerrar) {
    this.alCerrar = alCerrar;
    this.desde = performance.now();
    const arden = estado.hogueras.filter((h) => h.encendida).length;
    const pozo = Boolean(estado.islas); // en las islas no se encienden hogueras: se sellan pozos
    $('premios-titulo').textContent = pozo ? 'Pozo sellado' : 'Hoguera encendida';
    $('premios-cuenta').textContent = `${pozo ? 'Pozo' : 'Hoguera'} ${arden} de ${estado.hogueras.length}`;
    $('premios-lugar').textContent = pozo ? 'Donde salía la oscuridad ahora hay luz, y es tuya.' : `Vuelve la luz a la región: ${BIOMAS[hoguera.bioma].nombre}.`;
    const tarjetas = this.tarjetas(estado, hoguera, poder);
    $('premios-lista').innerHTML = tarjetas.map(({ clase, dibujo, que, nombre, texto }, i) =>
      `<li class="${clase}" style="--i: ${i}">${dibujo}<em>${que}</em><b>${nombre}</b><small>${texto}</small></li>`).join('');
    $('premios').style.setProperty('--total', tarjetas.length);
    $('premios-cambios').innerHTML = this.cambios(estado).map((t) => `<li>${t}</li>`).join('');
    $('premios-chispas').innerHTML = Array.from({ length: CHISPAS }, (_, i) => `<i style="--x: ${Math.round(((i * 37) % 100) - 50)}; --d: ${((i * 0.29) % 2.4).toFixed(2)}s"></i>`).join('');
    $('premios').hidden = false;
    document.body.classList.add('premiando');
    this.relojes = tarjetas.map((_, i) => setTimeout(() => sonar('equipar'), ANTES + i * ENTRE));
  }

  /** A qué altura de la pantalla queda el lugar libre entre el título y las tarjetas: ahí va el fuego. */
  hueco() {
    const [titulo, pie] = ['header', 'footer'].map((q) => $('premios').querySelector(q).getBoundingClientRect());
    const y = (titulo.bottom + pie.top) / 2;
    $('premios').style.setProperty('--fuego', `${Math.round(y)}px`);
    return y;
  }

  tarjetas(estado, { torres, pieza }, poder) {
    const { iconos } = this.partida;
    return [
      ...torres.map((t) => ({ clase: 'torre', dibujo: `<i class="dibujo ${iconos.construccion(t, { nivel: 3, mut: estado.mutaciones[t] })}"></i>`, que: 'Torre desbloqueada', nombre: CONSTRUCCIONES[t].nombre, texto: CONSTRUCCIONES[t].texto })),
      poder && { clase: 'poder', dibujo: '<i class="tecla">+</i>', que: 'Poder del héroe', nombre: 'Elegí un poder', texto: `Abrí sus poderes${TACTIL ? '' : conTeclas(' ({poderes})')} y elegí uno de los cinco.` },
      { clase: 'pieza', dibujo: laminaPieza(pieza), que: 'Equipo', nombre: pieza.texto.split(/ \(|, /)[0], texto: pieza.texto.split(', ').at(-1).replace(/^./, (l) => l.toUpperCase()) },
      { clase: 'brasas', dibujo: '<i class="punto brasas"></i>', que: 'Para la tienda', nombre: `+${Math.round(BRASAS.hoguera * DIFICULTADES[estado.dificultad].brasas)} brasas`, texto: 'Quedan para siempre.' },
    ].filter(Boolean);
  }

  cambios(estado) {
    const { total } = disponibles(estado);
    return [
      `Ahora entran <b>${tope(estado)}</b> de cada recurso (+${EXPANSION.almacen.porHoguera})`,
      'La hoguera ilumina una zona grande: ya podés construir ahí',
      estado.heroe && estado.heroe.brasas <= HEROE.mochila.hilerasMas ? `La hoguera le abrió una hilera a la mochila del héroe: ahora entran <b>${casillasMochila(estado.heroe)}</b> casillas (+${HEROE.mochila.ancho})` : '',
      estado.puertas ? '<b>Se abrió el portón</b>: el camino sigue' : '',
      total ? `Tenés <b>${total}</b> ${total === 1 ? 'mejora' : 'mejoras'} para subir: están todas en el botón Mejoras` : '',
    ].filter(Boolean);
  }

  cerrar() {
    if (!this.abierta) return;
    this.relojes.forEach(clearTimeout);
    $('premios').hidden = true;
    document.body.classList.remove('premiando');
    this.alCerrar?.();
  }
}
