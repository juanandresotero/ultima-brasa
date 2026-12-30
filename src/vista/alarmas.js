// Dónde te están pegando: un aviso rojo en el borde de la pantalla por cada lugar que no se ve. Al tocarlo, la cámara va.
import { CONSTRUCCIONES } from '../datos.js';
import { dondeVaLaHorda } from '../reglas/hordas.js';
import { CASILLA, medio } from './base.js';

const FLECHA = '<svg viewBox="0 0 24 24"><path d="M22 12 9 21.500 12 12 9 2.500Z"/></svg><span></span>';
const DURA = 3; // segundos desde el último golpe
const JUNTA = 8; // casillas: golpes más cerca que esto son el mismo ataque
const MAXIMO = 4;
const A_LA_VISTA = 9; // casillas: con los ojos del héroe, más cerca que esto lo ve o lo oye
const MARGEN = { x: 64, arriba: 235, abajo: 130 };

export class Alarmas {
  constructor(iconos, alTocar) {
    this.iconos = iconos;
    this.alTocar = alTocar;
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

  /** Lo más grave que le están pegando a la base fuera de donde mira el héroe: con sus ojos no hay bordes donde avisar (lo dice la brújula). */
  lejosDe({ x, y }) {
    const lejos = this.focos.filter((f) => f.que && f.queda > 0 && Math.hypot(f.x - x, f.y - y) > A_LA_VISTA);
    return lejos.find((f) => f.que === 'nucleo') ?? lejos[0];
  }

  /** `vista`: lo que muestra la cámara, o null si no corresponde avisar. */
  avanzar(segundos, vista) {
    for (const f of this.focos) f.queda -= segundos;
    this.focos = this.focos.filter((f) => f.queda > 0);
    this.visibles = !vista ? [] : this.focos.filter((f) => f.que && !vista.contains(medio(f.x), medio(f.y))).sort((a, b) => b.queda - a.queda).slice(0, MAXIMO);
    this.marcarHorda(vista);
    while (this.caja.children.length - (this.flecha ? 1 : 0) < this.visibles.length) this.caja.prepend(Object.assign(document.createElement('button'), { innerHTML: '<i class="dibujo"></i><span></span>' }));
    [...this.caja.children].forEach((b, i) => {
      if (b === this.flecha) return;
      const f = this.visibles[i];
      b.hidden = !f;
      if (!f) return;
      b.dataset.foco = i;
      const [dx, dy] = [medio(f.x) - vista.centerX, medio(f.y) - vista.centerY];
      alBorde(b, dx, dy);
      const nombre = f.que === 'hoguera' ? 'Hoguera' : CONSTRUCCIONES[f.que].nombre;
      const clase = `dibujo ${this.iconos.construccion(f.que)}`;
      if (b.firstChild.className !== clase) b.firstChild.className = clase;
      const texto = `${Math.round(Math.hypot(dx, dy) / CASILLA)}`;
      if (b.lastChild.textContent !== texto) b.lastChild.textContent = texto;
      b.setAttribute('aria-label', `Atacan: ${nombre}. Ver`);
      b.classList.toggle('grave', f.que === 'nucleo');
    });
  }

  /** Por dónde viene la horda, mientras no se la vea: los segundos que faltan, o cuántos quedan. */
  marcarHorda(vista) {
    const h = vista && this.de && !this.de.huella ? dondeVaLaHorda(this.de) : null;
    const afuera = h && !vista.contains(medio(h.x), medio(h.y));
    if (!this.flecha) {
      if (!afuera) return;
      this.flecha = Object.assign(document.createElement('button'), { className: 'horda', innerHTML: FLECHA });
      this.flecha.onclick = (e) => { e.stopPropagation(); this.alTocar(this.horda.x, this.horda.y); };
    }
    if (this.caja.lastChild !== this.flecha) this.caja.append(this.flecha);
    this.flecha.hidden = !afuera;
    if (!afuera) return;
    this.horda = h;
    const [dx, dy] = [medio(h.x) - vista.centerX, medio(h.y) - vista.centerY];
    alBorde(this.flecha, dx, dy, 34);
    this.flecha.firstChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    const texto = h.faltan === undefined ? `${h.cantidad}` : `${Math.ceil(h.faltan)} s`;
    if (this.flecha.lastChild.textContent !== texto) this.flecha.lastChild.textContent = texto;
    this.flecha.setAttribute('aria-label', 'Por acá viene la horda. Ver');
  }
}

/** Lo pega al borde de la pantalla, para el lado donde está lo que marca. */
function alBorde(b, dx, dy, mas = 0) {
  const [w, h] = [innerWidth / 2 - MARGEN.x - mas, (innerHeight - MARGEN.arriba - MARGEN.abajo) / 2 - mas];
  const k = Math.min(w / Math.abs(dx || 1), h / Math.abs(dy || 1));
  b.style.transform = `translate(${innerWidth / 2 + dx * k}px, ${MARGEN.arriba + mas + h + dy * k}px) translate(-50%, -50%)`;
}
