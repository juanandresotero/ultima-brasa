// El menú del clic derecho sobre el mapa (con el dedo, dejarlo apoyado): "Llamar al héroe" a ese lugar. Y la marca en el piso mientras va para allá.
import { vivo } from '../reglas/heroe.js';
import { conKi, descansado } from '../reglas/vuelo.js';
import { medio } from './base.js';

const $ = (id) => document.getElementById(id);
const APOYADO = 480; // milisegundos con el dedo quieto
const PISADAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600z" fill="currentColor"/></svg>';
const ALAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20c0-6-2-10-10-14 1 7 4 11 10 14zm0 0c0-6 2-10 10-14-1 7-4 11-10 14z" fill="currentColor"/></svg>';

export class Llamados {
  constructor(partida) {
    this.partida = partida;
    $('llamar-heroe').onclick = () => {
      const { lugar } = this;
      this.cerrar();
      if (lugar) partida.ordenar({ tipo: 'llamar', ...lugar });
    };
    addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#menu-mapa')) this.cerrar(); }, true);
    addEventListener('keydown', () => this.cerrar(), true);
    addEventListener('wheel', () => this.cerrar(), { passive: true });
  }

  abrir(puntero, lugar) {
    const { estado } = this.partida;
    const h = estado.heroe;
    if (!h || h.cautivo) return; // todavía no hay a quién llamar
    this.lugar = lugar;
    const puede = vivo(estado);
    const vuela = puede && h.alas && !estado.huella && descansado(h) && conKi(h);
    const boton = $('llamar-heroe');
    boton.disabled = !puede;
    boton.innerHTML = `${vuela ? ALAS : PISADAS}<span><b>Llamar al héroe</b><small>${!puede ? 'Está caído: esperá a que vuelva' : vuela ? 'Va volando, derecho hasta acá' : 'Viene caminando hasta acá'}</small></span>`;
    const caja = $('menu-mapa');
    caja.hidden = false;
    const r = $('juego').getBoundingClientRect(), e = puntero.event;
    const [x, y] = [e?.clientX ?? e?.changedTouches?.[0]?.clientX ?? r.left + puntero.x, e?.clientY ?? e?.changedTouches?.[0]?.clientY ?? r.top + puntero.y];
    caja.style.left = `${Math.min(innerWidth - caja.offsetWidth - 8, x + 6)}px`;
    caja.style.top = `${Math.min(innerHeight - caja.offsetHeight - 8, Math.max(8, y - 12))}px`;
  }

  /** Un dedo que se queda quieto sobre el mapa abre el menú; si se mueve, era para correr la cámara. */
  apoyar(puntero, lugar, arrastre) {
    clearTimeout(this.espera);
    this.espera = setTimeout(() => {
      if (this.partida.arrastre !== arrastre || arrastre.movio || !puntero.isDown) return;
      this.partida.arrastre = null; // al levantar el dedo no toca lo que hay abajo
      this.abrir(puntero, lugar);
    }, APOYADO);
  }

  cerrar() {
    clearTimeout(this.espera);
    this.lugar = null;
    $('menu-mapa').hidden = true;
  }
}

/** Dónde lo esperan: dos aros que se cierran sobre el lugar y una flecha que baja. */
export function dibujarLlamado(g, { x: lx, y: ly }, reloj) {
  const [x, y, k] = [medio(lx), medio(ly), (reloj * 0.9) % 1];
  g.lineStyle(3, 0xffc46b, 0.9 * k).strokeEllipse(x, y, 64 - 40 * k, 32 - 20 * k);
  g.lineStyle(2, 0xffe9bd, 0.8).strokeEllipse(x, y, 26, 13);
  const baja = y - 20 - Math.abs(Math.sin(reloj * 4)) * 9;
  g.fillStyle(0x140c0a, 0.8).fillTriangle(x - 12, baja - 17, x + 12, baja - 17, x, baja + 3).fillStyle(0xffb658).fillTriangle(x - 8.5, baja - 14.5, x + 8.5, baja - 14.5, x, baja - 0.5);
}
