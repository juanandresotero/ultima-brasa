// Dónde te están pegando: un aviso rojo en el borde de la pantalla por cada lugar que no se ve. Al tocarlo, la cámara va.
import { CONSTRUCCIONES } from '../datos.js';
import { CASILLA, medio } from './base.js';

const DURA = 3; // segundos desde el último golpe
const JUNTA = 8; // casillas: golpes más cerca que esto son el mismo ataque
const MAXIMO = 4;
const MARGEN = { x: 64, arriba: 235, abajo: 130 };

export class Alarmas {
  constructor(iconos, alTocar) {
    this.iconos = iconos;
    this.focos = [];
    this.caja = document.getElementById('alarmas');
    this.caja.onclick = (e) => { const f = this.visibles[e.target.closest('button')?.dataset.foco]; if (f) alTocar(f.x, f.y); };
    this.visibles = [];
  }

  recibir(eventos, estado) {
    if (this.de !== estado) { this.de = estado; this.focos = []; }
    for (const e of eventos) {
      if (e.tipo !== 'golpe' && e.tipo !== 'destruida') continue;
      let f = this.focos.find((o) => Math.hypot(o.x - e.x, o.y - e.y) < JUNTA);
      if (!f) this.focos.push(f = {});
      const c = estado.casillas[e.y * estado.lado + e.x];
      Object.assign(f, { x: e.x, y: e.y, que: e.que ?? c?.tipo ?? f.que, queda: DURA });
    }
  }

  /** `vista`: lo que muestra la cámara, o null si no corresponde avisar. */
  avanzar(segundos, vista) {
    for (const f of this.focos) f.queda -= segundos;
    this.focos = this.focos.filter((f) => f.queda > 0);
    this.visibles = !vista ? [] : this.focos.filter((f) => f.que && !vista.contains(medio(f.x), medio(f.y))).sort((a, b) => b.queda - a.queda).slice(0, MAXIMO);
    while (this.caja.children.length < this.visibles.length) this.caja.append(Object.assign(document.createElement('button'), { innerHTML: '<i class="dibujo"></i><span></span>' }));
    [...this.caja.children].forEach((b, i) => {
      const f = this.visibles[i];
      b.hidden = !f;
      if (!f) return;
      b.dataset.foco = i;
      const [dx, dy] = [medio(f.x) - vista.centerX, medio(f.y) - vista.centerY];
      const [w, h] = [innerWidth / 2 - MARGEN.x, (innerHeight - MARGEN.arriba - MARGEN.abajo) / 2];
      const k = Math.min(w / Math.abs(dx || 1), h / Math.abs(dy || 1));
      b.style.transform = `translate(${innerWidth / 2 + dx * k}px, ${MARGEN.arriba + h + dy * k}px) translate(-50%, -50%)`;
      const nombre = f.que === 'hoguera' ? 'Hoguera' : CONSTRUCCIONES[f.que].nombre;
      const clase = `dibujo ${this.iconos.construccion(f.que)}`;
      if (b.firstChild.className !== clase) b.firstChild.className = clase;
      const texto = `${Math.round(Math.hypot(dx, dy) / CASILLA)}`;
      if (b.lastChild.textContent !== texto) b.lastChild.textContent = texto;
      b.setAttribute('aria-label', `Atacan: ${nombre}. Ver`);
      b.classList.toggle('grave', f.que === 'nucleo');
    });
  }
}
