// Arrastrar piezas con el mouse o el dedo en la ventana del héroe: de un lugar a otro de la mochila, al cuerpo para ponérsela, o del cuerpo a la mochila.
import { HEROE } from '../datos.js';
import { alPoner, hilerasMochila, medida } from '../reglas/mochila.js';
import { sirveAhora } from '../reglas/vocacion.js';

const DESDE = 7; // píxeles que hay que moverlo para que sea arrastrar y no tocar
const SOSTENER = 230; // con el dedo, milisegundos apoyado para levantar la pieza: si se mueve antes, está deslizando la mochila

export class Arrastre {
  /** `heroe`: quién es ahora. `bolsa`: qué se ve en la grilla, su mochila o el cofre. `puede`: si se puede arrastrar. `filtrada`: si se ve solo una parte, y entonces ahí no se acomoda nada. `soltar(orden)`: qué hacer con lo que soltó. */
  constructor(ventana, { heroe, bolsa, puede, filtrada, soltar }) {
    Object.assign(this, { ventana, heroe, bolsa, puede, filtrada, soltar, va: null });
    ventana.addEventListener('pointerdown', (e) => this.tomar(e));
    ventana.addEventListener('pointermove', (e) => this.mover(e));
    ventana.addEventListener('pointerup', (e) => this.dejar(e));
    ventana.addEventListener('pointercancel', () => this.terminar());
    ventana.addEventListener('touchmove', (e) => { if (this.va?.fantasma) e.preventDefault(); }, { passive: false }); // con una pieza en la mano, la ventana no se desliza
  }

  tomar(e) {
    const el = e.target.closest('[data-ver]');
    if (!el || e.button || this.va || !this.puede()) return;
    const h = this.heroe();
    const donde = el.dataset.ver;
    const ranura = donde in HEROE.piezas ? donde : null;
    const pieza = ranura ? h.piezas[ranura] : this.bolsa().mochila[donde];
    if (!pieza || (ranura && this.bolsa() !== h)) return; // al cofre se llega pasando por la mochila
    this.va = { el, pieza, ranura, puntero: e.pointerId, x: e.clientX, y: e.clientY };
    if (e.pointerType === 'touch') this.va.espera = setTimeout(() => this.levantar(e), SOSTENER);
  }

  mover(e) {
    const { va } = this;
    if (!va || e.pointerId !== va.puntero) return;
    if (!va.fantasma && Math.hypot(e.clientX - va.x, e.clientY - va.y) < DESDE) return;
    if (!va.fantasma && va.espera) return this.terminar();
    this.levantar(e);
  }

  /** La pieza en la mano, siguiendo al puntero. */
  levantar(e) {
    const { va } = this;
    const grilla = this.ventana.querySelector('.bolsa');
    const r = grilla.getBoundingClientRect();
    const lado = r.width / HEROE.mochila.ancho;
    const [ancho, alto] = medida(va.pieza);
    if (!va.fantasma) this.empezar(ancho * lado, alto * lado);
    va.fantasma.style.transform = `translate(${e.clientX - (ancho * lado) / 2}px, ${e.clientY - (alto * lado) / 2}px)`;
    // Sobre el cuerpo se la pone; sobre la mochila, a la casilla que le quede debajo.
    const cuerpo = this.ventana.querySelector('#per-puesto').getBoundingClientRect();
    const dentro = (q, holgura = 0) => e.clientX > q.left - holgura && e.clientX < q.right + holgura && e.clientY > q.top - holgura && e.clientY < q.bottom + holgura;
    const h = this.heroe();
    va.en = null;
    va.alCuerpo = !va.ranura && this.bolsa() === h && dentro(cuerpo) && Boolean(sirveAhora(h, va.pieza));
    va.aLaMochila = dentro(r, lado / 2);
    if (va.aLaMochila && !this.filtrada()) {
      const justo = (n, tope) => Math.max(0, Math.min(tope, Math.round(n)));
      va.en = [justo((e.clientX - r.left) / lado - ancho / 2, HEROE.mochila.ancho - ancho), justo((e.clientY - r.top) / lado - alto / 2, hilerasMochila(this.bolsa()) - alto)];
    }
    const sombra = va.sombra;
    sombra.hidden = !va.en;
    if (va.en) {
      va.entra = Boolean(alPoner(this.bolsa(), va.pieza, va.en));
      sombra.style.gridArea = `${va.en[1] + 1} / ${va.en[0] + 1} / span ${alto} / span ${ancho}`;
      sombra.classList.toggle('no', !va.entra);
      if (sombra.parentNode !== grilla) grilla.append(sombra); // la mochila se pudo volver a dibujar
    }
    this.ventana.querySelector(`.ranura.${va.pieza.ranura}`)?.classList.toggle('recibe', !va.ranura && this.bolsa() === h);
  }

  empezar(ancho, alto) {
    const { va } = this;
    va.fantasma = Object.assign(document.createElement('div'), { className: 'pieza-en-mano' });
    va.fantasma.style.cssText = `width: ${ancho}px; height: ${alto}px; --grado: ${va.el.style.getPropertyValue('--grado')}`;
    va.fantasma.append(va.el.querySelector('svg:not(.candado, .nicho)').cloneNode(true));
    va.sombra = Object.assign(document.createElement('div'), { className: 'sombra', hidden: true });
    document.body.append(va.fantasma);
    va.el.classList.add('en-mano');
    try { this.ventana.setPointerCapture(va.puntero); } catch { /* el dedo ya se levantó */ }
  }

  dejar(e) {
    const { va } = this;
    if (!va || e.pointerId !== va.puntero) return;
    if (va.fantasma) {
      // El clic que viene después de soltar no es un toque.
      const callar = (c) => { c.stopPropagation(); c.preventDefault(); };
      this.ventana.addEventListener('click', callar, { capture: true, once: true });
      setTimeout(() => this.ventana.removeEventListener('click', callar, { capture: true }), 0);
    }
    this.terminar();
    if (!va.fantasma) return;
    const indice = this.bolsa().mochila.indexOf(va.pieza); // pudo cambiar mientras la llevaba en la mano
    if (va.alCuerpo) this.soltar({ tipo: 'equipar', indice });
    else if (va.aLaMochila && !va.en) { if (va.ranura) this.soltar({ tipo: 'quitarPieza', ranura: va.ranura }); } // filtrada: al primer lugar libre
    else if (va.en) this.soltar({ ...(va.ranura ? { tipo: 'quitarPieza', ranura: va.ranura } : { tipo: this.bolsa() === this.heroe() ? 'moverPieza' : 'acomodarCofre', indice }), x: va.en[0], y: va.en[1] });
  }

  terminar() {
    const { va } = this;
    this.va = null;
    clearTimeout(va?.espera);
    va?.fantasma?.remove();
    va?.sombra?.remove();
    va?.el.classList.remove('en-mano');
    for (const r of this.ventana.querySelectorAll('.recibe')) r.classList.remove('recibe');
  }
}
