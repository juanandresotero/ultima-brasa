// "¿Quién va a ser tu héroe?": tres nichos con la noche del menú atrás para elegir la clase, con el nombre y si es él o ella. Se usa al empezar una partida y en la pantalla del héroe.
import { ARMAS, HEROE, VOCACIONES } from '../datos.js';
import { sonar } from './sonido.js';
import { laminaPieza } from './laminas.js';
import { fondoNoche } from './heroe-escena.js';

/** Para meter un nombre escrito por alguien adentro de la página sin que se lea como código. */
export const limpio = (texto) => String(texto).replace(/[&<>"]/g, (l) => `&#${l.charCodeAt(0)};`);

const MARCA = { bien: '<path d="m4 13 6 6L21 5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', mal: '<path d="M12 3 23 21H1z" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/><path d="M12 10v5M12 17.500v1" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/>' };
const marca = (cual) => `<svg viewBox="0 0 24 24" aria-hidden="true">${MARCA[cual]}</svg>`;
// Cada nicho lleva la pintura de su clase (src/arte/elegir-<clase>-<el|ella>.webp), con el sol apagado detrás. Encima va lo que la hace vivir: la corona del sol que late,
// chispas que suben y, al mago, el cristal del bastón (`cristal`: dónde está, en partes de 100 del ancho).
const CRISTAL = { el: 26, ella: 27.5 };
const chispas = (v) => Array.from({ length: 7 }, (_, i) => `<i class="chispa" style="--x: ${8 + ((i * 37 + v.length * 11) % 84)}%; --d: ${(i * 1.3) % 6}s; --v: ${5 + (i % 4)}s; --c: ${((i * 53) % 50) - 25}px"></i>`).join('');
const pintura = (v, sexo) => `<span class="pintura" style="background-image: url(${new URL(`../arte/elegir-${v}-${sexo}.webp`, import.meta.url).href})"><i class="corona"></i>${v === 'mago' ? `<i class="cristal" style="--x: ${CRISTAL[sexo]}%"></i>` : ''}</span>${chispas(v)}`;
/** Las que todavía no salieron se ven a mitad de camino: así se nota de un vistazo de qué material y forma son. */
const GRADO_MUESTRA = 4;

export class Vocacion {
  /** `caja`: dónde se dibuja. `elegida`: { vocacion, sexo, nombre } con que arranca. `alCambiar(elegida)` avisa cada cambio. */
  constructor(caja, elegida, alCambiar = () => {}) {
    Object.assign(this, { caja, elegida: { vocacion: 'caballero', sexo: 'el', nombre: '', ...elegida }, alCambiar });
    caja.classList.add('vocacion');
    caja.parentElement.classList.add('tabla');
    caja.style.setProperty('--noche', fondoNoche());
    caja.innerHTML = `<div class="cartas" role="radiogroup" aria-label="Clase"></div>
      <div class="cuenta"><div class="quien"><label>Nombre<input maxlength="${HEROE.largoNombre}" autocomplete="off" spellcheck="false" placeholder="El héroe"></label><div class="sexo" role="radiogroup" aria-label="Él o ella"></div></div><div class="hoja escrito"></div></div>`;
    this.campo = caja.querySelector('input');
    this.campo.value = this.elegida.nombre ?? '';
    this.campo.oninput = () => this.cambiar({ nombre: this.campo.value.replace(/\s+/g, ' ').trim() });
    this.campo.onkeydown = (e) => { if (e.key !== 'Escape') e.stopPropagation(); }; // lo que se escribe no maneja el juego
    caja.addEventListener('click', (e) => {
      const { vocacion, sexo } = e.target.closest('button')?.dataset ?? {};
      if (!vocacion && !sexo) return;
      sonar('tocar');
      this.cambiar(vocacion ? { vocacion } : { sexo });
    });
    this.dibujar();
  }

  cambiar(que) {
    Object.assign(this.elegida, que);
    this.alCambiar(this.elegida);
    if (!('nombre' in que)) this.dibujar();
  }

  dibujar() {
    const { vocacion, sexo } = this.elegida;
    const poner = (donde, html) => { this.caja.querySelector(donde).innerHTML = html; };
    const conFoco = this.caja.contains(document.activeElement) && document.activeElement.matches('button') && Object.entries(document.activeElement.dataset)[0];
    poner('.cartas', Object.entries(VOCACIONES).map(([v, d]) => `<button class="carta ${v}${v === vocacion ? ' elegida' : ''}" role="radio" aria-checked="${v === vocacion}" data-vocacion="${v}"><span class="escena">${pintura(v, sexo)}<i class="lumbre"></i></span><span class="cinta"><b>${d.nombres[sexo]}</b></span></button>`).join(''));
    poner('.sexo', ['el', 'ella'].map((s) => `<button role="radio" aria-checked="${s === sexo}" class="${s === sexo ? 'elegida' : ''}" data-sexo="${s}">${s === 'el' ? 'Él' : 'Ella'}</button>`).join(''));
    const d = VOCACIONES[vocacion];
    const armas = Object.entries(ARMAS).filter(([, a]) => a.familia === d.familia);
    poner('.escrito', `<h3>${d.nombres[sexo]}</h3><p class="lema">${d.lema}</p>
      <ul>${d.ventajas.map((t) => `<li>${marca('bien')}<span>${t}</span></li>`).join('')}<li class="contra">${marca('mal')}<span>${d.contra}</span></li></ul>
      <div class="lleva"><small>Sus armas</small>${armas.map(([clase, a]) => `<i title="${a.nombre}: ${a.texto}">${laminaPieza({ ranura: 'arma', grado: GRADO_MUESTRA, clase })}</i>`).join('')}<i class="otra" title="En la otra mano">${laminaPieza({ ranura: 'escudo', grado: GRADO_MUESTRA, ...(d.mano !== 'escudo' && { clase: d.mano }) })}</i></div>
      <p class="todos">Puede usar cualquier arma y cualquier ropa: con lo suyo rinde más.</p>`);
    if (conFoco) this.caja.querySelector(`button[data-${conFoco[0]}="${conFoco[1]}"]`)?.focus();
  }
}
