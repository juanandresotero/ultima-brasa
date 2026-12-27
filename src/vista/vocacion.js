// "¿Quién va a ser tu héroe?": las tres láminas para elegir la clase, con el nombre y si es él o ella. Se usa al empezar una partida y en la pantalla del héroe.
import { ARMAS, HEROE, VOCACIONES } from '../datos.js';
import { equipoInicial } from '../reglas/vocacion.js';
import { sonar } from './sonido.js';
import { laminaHeroe } from './lamina-heroe.js';
import { laminaPieza } from './laminas.js';
import { tallarVocacion } from './vocacion-talla.js';

/** Para meter un nombre escrito por alguien adentro de la página sin que se lea como código. */
export const limpio = (texto) => String(texto).replace(/[&<>"]/g, (l) => `&#${l.charCodeAt(0)};`);
const veces = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

// El lugar de cada uno, dibujado a pluma sobre su papel: el bosque, la sala de armas y la torre.
const tinta = (d, ancho = 1.6, mas = '') => `<path d="${d}" fill="none" stroke="#3b2a1a" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round" ${mas}/>`;
const raya = (x, y, n, largo, paso, inclina = -6) => tinta(veces(n, (i) => `M${x + i * paso} ${y}l${inclina} ${largo - (i % 3) * 5}`), 0.9, 'opacity=".5"');
const LUGARES = {
  arquero: () => {
    const arbol = (x, w, tono) => `<path d="M${x - w} 330c4-90 2-190-3-332h${w * 2 + 6}c-4 130-6 240 4 332z" fill="${tono}"/>${tinta(`M${x - w} 330c4-90 2-190-3-332M${x + w + 3}-2c-4 130-6 240 4 332`)}${raya(x + w - 2, 30, 1, 60, 1, -2)}${tinta(veces(9, (i) => `M${x - w + 5 + (i % 3) * 5} ${26 + i * 33}q3 9 0 ${16 + (i % 2) * 6}`), 1, 'opacity=".55"')}`;
    const copa = (x, y, r, tono) => `<path d="M${x - r} ${y}c-6-${r * 0.7} ${r * 0.5}-${r} ${r * 0.8}-${r * 0.6} ${r * 0.4}-${r * 0.7} ${r}-${r * 0.3} ${r * 0.9} ${r * 0.2} ${r * 0.5} ${r * 0.3} 0 ${r * 0.9}-${r * 0.6} ${r * 0.6}-${r * 0.5} ${r * 0.3}-${r} ${r * 0.1}-${r * 1.1}-${r * 0.2}z" fill="${tono}" stroke="#3b2a1a" stroke-width="1.500"/>`;
    return `<path d="M0 0h300v400H0z" fill="#cfc59a"/><circle cx="196" cy="74" r="34" fill="#f3e9c4" stroke="#3b2a1a" stroke-width="1.300"/><path d="M184 60q8-6 14 0M200 84q9 3 14-4" fill="none" stroke="#a8996c" stroke-width="2"/>
      <path d="M0 214c40-34 70-10 104-30s60-22 96 2 66-6 100 10v204H0z" fill="#a9ae78"/>${tinta('M0 214c40-34 70-10 104-30s60-22 96 2 66-6 100 10')}${veces(13, (i) => `<path d="M${8 + i * 23} ${212 - (i * 7) % 19}l-8 22h5l-7 16h20l-7-16h5z" fill="${i % 2 ? '#7f8d58' : '#8f9b64'}" stroke="#3b2a1a" stroke-width="1"/>`)}
      <path d="M0 268c70-26 210-24 300 4v128H0z" fill="#8c9159"/>${tinta('M0 268c70-26 210-24 300 4')}
      ${arbol(48, 13, '#8a6d47')}${arbol(262, 16, '#7b5f3d')}${copa(40, 22, 46, '#6f8048')}${copa(88, -4, 40, '#5f7040')}${copa(262, 16, 50, '#64763f')}${copa(212, -8, 38, '#728349')}
      <g transform="translate(226 236)"><path d="M-18 60-8 6M18 60 8 6M0 62V8" stroke="#5a4128" stroke-width="4"/><circle r="26" fill="#f0e6c8" stroke="#3b2a1a" stroke-width="1.800"/><circle r="18" fill="#b2482f"/><circle r="11" fill="#f0e6c8"/><circle r="5" fill="#b2482f"/><path d="m2-2 26-16M-6 6l24-20M4 6l27-9" stroke="#3b2a1a" stroke-width="1.800"/><path d="m24-20 9-4-2 8zM15-17l8-5-1 8zM27-6l9-2-4 7z" fill="#e4d8b0" stroke="#3b2a1a"/></g>
      ${tinta(veces(26, (i) => `M${6 + i * 12} ${306 + (i * 17) % 40}q-3-9-6-11m6 11q0-10 1-14m-1 14q4-8 7-9`), 1.2, 'opacity=".7"')}<path d="M24 340c10-10 30-8 36 4 8 0 10 10 4 14H22c-8-4-6-16 2-18z" fill="#9a9782" stroke="#3b2a1a" stroke-width="1.400"/><path d="M268 352v-10M280 356v-12" stroke="#e9dcc0" stroke-width="5"/><path d="M259 343c0-10 18-10 18 0zM272 345c0-9 16-9 16 0z" fill="#b2482f" stroke="#3b2a1a"/>`;
  },
  caballero: () => {
    const estandarte = (x, d) => `<path d="M${x} 62h46v118l-23-16-23 16z" fill="#9c2f27" stroke="#3b2a1a" stroke-width="1.800"/><path d="M${x + 34} 62h12v118l-12-8z" fill="#6f1d1b"/>${raya(x + 38, 68, 1, 90, 1, 0)}<path d="M${x - 5} 60h56" stroke="#5a4128" stroke-width="5" stroke-linecap="round"/><g transform="translate(${x + 21} 110)">${d}</g>`;
    const antorcha = (x) => `<path d="M${x} 236l-4-34h12l-4 34z" fill="#5a4128" stroke="#3b2a1a"/><path d="M${x + 2} 202c-14-10-8-22-2-32 2 8 6 8 6 14 4-3 4-6 4-9 8 12 6 22-8 27z" fill="#e58a2c" stroke="#3b2a1a" stroke-width="1.200"/><path d="M${x + 2} 200c-6-5-3-11 0-15 3 5 6 10 0 15z" fill="#ffe08a"/>`;
    return `<path d="M0 0h300v400H0z" fill="#c9b896"/>${tinta(veces(14, (f) => `M0 ${f * 24}h300${veces(6, (c) => `M${c * 56 + (f % 2) * 28} ${f * 24}v24`)}`), 1, 'opacity=".32"')}
      <path d="M84 330V130c0-84 132-84 132 0v200z" fill="#8f7f68" stroke="#3b2a1a" stroke-width="2"/><path d="M98 330V134c0-66 104-66 104 0v196z" fill="#d9c79c"/>${tinta('M98 330V134c0-66 104-66 104 0v196')}${tinta(veces(9, (i) => { const a = Math.PI * (i + 0.5) / 9; const [c, s] = [Math.cos(a), Math.sin(a)]; return `M${150 - c * 52} ${128 - s * 48}l${-c * 13} ${-s * 13}`; }), 1.3)}
      <path d="M112 214h12v-16h10v16h10v-26h12v26h10v-16h10v16h12v116h-76z" fill="#b19f7c" stroke="#3b2a1a" stroke-width="1.300" opacity=".8"/><path d="M150 188v-30l18 7-18 7" fill="#9c2f27" stroke="#3b2a1a"/>
      ${estandarte(42, '<circle cx="2" cy="4" r="9" fill="#e2b04a" stroke="#3b2a1a"/><path d="M2-12v6M2 14v6M-14 4h6M12 4h6M-9-7l4 4M9 11l4 4M13-7l-4 4M-5 11l-4 4" stroke="#e2b04a" stroke-width="3" stroke-linecap="round"/>')}${estandarte(212, '<path d="m2-12 4 11h11l-9 7 3 11-9-7-9 7 3-11-9-7H-2z" fill="#e2b04a" stroke="#3b2a1a"/>')}
      ${antorcha(58)}${antorcha(234)}<path d="M0 318h300v82H0z" fill="#a08e70"/>${tinta('M0 318h300M0 350h300M50 318l-26 82M110 318l-12 82M190 318l12 82M250 318l26 82')}
      <path d="M118 318h64l22 82H96z" fill="#8a2a24" opacity=".75"/>${tinta('M118 318h64l22 82H96z')}
      <g transform="translate(44 268)"><path d="M0 66V0M46 66V0M-6 14h58M-6 44h58" stroke="#5a4128" stroke-width="5" stroke-linecap="round"/><path d="M12-14 15 60M30-16 28 60" stroke="#aeb6b4" stroke-width="5"/><path d="M4 2h18M22 0h16" stroke="#3b2a1a" stroke-width="3"/></g>
      <g transform="translate(236 290)"><path d="M-20-24c14-6 26-6 40 0 0 34-6 48-20 58-14-10-20-24-20-58z" fill="#5f6f7a" stroke="#3b2a1a" stroke-width="2"/><path d="M0-28v62M-20-4h40" stroke="#dfe3dd" stroke-width="4"/></g>`;
  },
  mago: () => {
    const colores = ['#6b4c8f', '#8f4a3b', '#3f6680', '#8a7436', '#4f6b4a'];
    const libros = (x, y, n) => veces(n, (i) => { const h = 24 + (i * 7) % 11; return `<path d="M${x + i * 10} ${y}v-${h}h${8 + (i % 2)}v${h}z" fill="${colores[(i + x) % 5]}" stroke="#3b2a1a" stroke-width="1.100"/><path d="M${x + i * 10 + 1} ${y - h + 6}h7" stroke="#e2c987" stroke-width="1.500"/>`; }) + `<path d="M${x - 4} ${y}h${n * 10 + 8}v6h-${n * 10 + 8}z" fill="#6d4f30" stroke="#3b2a1a" stroke-width="1.200"/>`;
    return `<path d="M0 0h300v400H0z" fill="#b7b1b8"/>${tinta(veces(15, (f) => `M0 ${f * 23}q150 ${10} 300 0${veces(6, (c) => `M${c * 58 + (f % 2) * 29} ${f * 23 + 4}v22`)}`), 1, 'opacity=".28"')}
      <path d="M92 240V104c0-72 116-72 116 0v136z" fill="#6d6172" stroke="#3b2a1a" stroke-width="2"/><path d="M104 232V106c0-56 92-56 92 0v126z" fill="#323a68" stroke="#3b2a1a" stroke-width="1.600"/><path d="M170 78a24 24 0 1 0 14 38 20 20 0 1 1-14-38z" fill="#f3e6b4"/>
      ${[[120, 96], [132, 142], [186, 150], [118, 178], [172, 186], [150, 66], [146, 204]].map(([x, y], i) => `<path d="m${x} ${y - 5 - (i % 2) * 2} 2 4 4 1-4 2-2 5-2-5-4-2 4-1z" fill="#f3e6b4"/>`).join('')}<path d="M150 60v172M104 150h92" stroke="#6d6172" stroke-width="4"/>${tinta('M86 240h128v9H86z', 1.6, 'style="fill:#8b7d90"')}
      ${libros(8, 92, 7)}${libros(8, 146, 6)}${libros(8, 200, 7)}${libros(222, 92, 7)}<path d="M218 200h82v6h-82z" fill="#6d4f30" stroke="#3b2a1a"/><path d="M228 200c-6-20 8-18 8-34h10c0 16 14 14 8 34z" fill="#58a08c" stroke="#3b2a1a" stroke-width="1.400"/><path d="M234 166h14v-6h-14z" fill="#c79a5a" stroke="#3b2a1a"/><circle cx="238" cy="190" r="2.500" fill="#dff5e4"/><circle cx="246" cy="184" r="1.800" fill="#dff5e4"/>
      <path d="M264 200c0-22 28-22 28 0z" fill="#e8d9b8" stroke="#3b2a1a" stroke-width="1.300"/><path d="M270 192h6v5h-6zM281 192h6v5h-6z" fill="#3b2a1a"/><path d="M218 146h82v6h-82z" fill="#6d4f30" stroke="#3b2a1a"/><circle cx="246" cy="126" r="15" fill="#7ea2bd" stroke="#3b2a1a" stroke-width="1.500"/>${tinta('M232 122q14 8 28 0M246 111q-9 15 0 30M238 146l8-4 8 4')}<path d="M276 146v-22h9v22z" fill="#f0e6c8" stroke="#3b2a1a"/><path d="M280 124c-6-6 0-10 0-15 5 6 6 11 0 15z" fill="#ef9a35" stroke="#3b2a1a" stroke-width=".8"/>
      <path d="M0 316c90 14 210 14 300 0v84H0z" fill="#8a7a86"/>${tinta('M0 316c90 14 210 14 300 0')}<ellipse cx="150" cy="364" rx="118" ry="26" fill="none" stroke="#e8d9b8" stroke-width="3"/><ellipse cx="150" cy="364" rx="100" ry="20" fill="none" stroke="#e8d9b8" stroke-width="1.400"/><path d="m150 344 58 30H78l66-30z" fill="none" stroke="#e8d9b8" stroke-width="1.400"/>
      ${[[24, 336], [280, 340], [50, 384]].map(([x, y]) => `<path d="M${x - 5} ${y}v-22h10v22z" fill="#f0e6c8" stroke="#3b2a1a"/><path d="M${x} ${y - 22}c-6-7 0-11 0-16 5 6 6 12 0 16z" fill="#ef9a35" stroke="#3b2a1a" stroke-width=".8"/>`).join('')}`;
  },
};
const lugar = (v) => `<svg class="lugar" viewBox="0 0 300 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${LUGARES[v]()}</svg>`;
const MARCA = { bien: '<path d="m4 13 6 6L21 5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', mal: '<path d="M12 3 23 21H1z" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/><path d="M12 10v5M12 17.500v1" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/>' };
const marca = (cual) => `<svg viewBox="0 0 24 24" aria-hidden="true">${MARCA[cual]}</svg>`;
// La figura toma bulto con una luz de arriba a la izquierda, sin perder sus colores.
const BULTO = `<svg width="0" height="0" style="position:absolute"><filter id="bulto-clase" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="bulto"/>
  <feDiffuseLighting in="bulto" surfaceScale="15" diffuseConstant="1.2" lighting-color="#ffdcae" result="luz"><feDistantLight azimuth="228" elevation="42"/></feDiffuseLighting>
  <feComposite in="SourceGraphic" in2="luz" operator="arithmetic" k1="0.98" k2=".12" result="prendida"/>
  <feSpecularLighting in="bulto" surfaceScale="15" specularConstant=".6" specularExponent="18" lighting-color="#ffb56a" result="filo"><feDistantLight azimuth="218" elevation="26"/></feSpecularLighting>
  <feComposite in="prendida" in2="filo" operator="arithmetic" k2="1" k3=".6" result="todo"/><feComposite in="todo" in2="SourceAlpha" operator="in"/></filter></svg>`;
/** Las que todavía no salieron se ven a mitad de camino: así se nota de un vistazo de qué material y forma son. */
const GRADO_MUESTRA = 4;

export class Vocacion {
  /** `caja`: dónde se dibuja. `elegida`: { vocacion, sexo, nombre } con que arranca. `alCambiar(elegida)` avisa cada cambio. */
  constructor(caja, elegida, alCambiar = () => {}) {
    Object.assign(this, { caja, elegida: { vocacion: 'caballero', sexo: 'el', nombre: '', ...elegida }, alCambiar });
    caja.classList.add('vocacion');
    caja.innerHTML = `<div class="cartas" role="radiogroup" aria-label="Clase"></div>
      <div class="cuenta"><div class="quien"><label>Nombre<input maxlength="${HEROE.largoNombre}" autocomplete="off" spellcheck="false" placeholder="El héroe"></label><div class="sexo" role="radiogroup" aria-label="Él o ella"></div></div><div class="hoja"><canvas class="pergamino" aria-hidden="true"></canvas><div class="escrito"></div></div></div>${BULTO}`;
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
    poner('.cartas', Object.entries(VOCACIONES).map(([v, d]) => {
      const piezas = Object.fromEntries(equipoInicial(v, GRADO_MUESTRA).map((p) => [p.ranura, p]));
      return `<button class="carta ${v}${v === vocacion ? ' elegida' : ''}" role="radio" aria-checked="${v === vocacion}" data-vocacion="${v}"><span class="escena">${lugar(v)}<i class="penumbra"></i><span class="figura">${laminaHeroe({ nivel: 1, piezas, vocacion: v, sexo })}</span><i class="lumbre"></i></span><span class="cinta"><b>${d.nombres[sexo]}</b></span></button>`;
    }).join(''));
    poner('.sexo', ['el', 'ella'].map((s) => `<button role="radio" aria-checked="${s === sexo}" class="${s === sexo ? 'elegida' : ''}" data-sexo="${s}">${s === 'el' ? 'Él' : 'Ella'}</button>`).join(''));
    const d = VOCACIONES[vocacion];
    const armas = Object.entries(ARMAS).filter(([, a]) => a.familia === d.familia);
    poner('.escrito', `<h3>${d.nombres[sexo]}</h3><p class="lema">${d.lema}</p>
      <ul>${d.ventajas.map((t) => `<li>${marca('bien')}<span>${t}</span></li>`).join('')}<li class="contra">${marca('mal')}<span>${d.contra}</span></li></ul>
      <div class="lleva"><small>Sus armas</small>${armas.map(([clase, a]) => `<i title="${a.nombre}: ${a.texto}">${laminaPieza({ ranura: 'arma', grado: GRADO_MUESTRA, clase })}</i>`).join('')}<i class="otra" title="En la otra mano">${laminaPieza({ ranura: 'escudo', grado: GRADO_MUESTRA, ...(d.mano !== 'escudo' && { clase: d.mano }) })}</i></div>
      <p class="todos">Puede usar cualquier arma y cualquier ropa: con lo suyo rinde más.</p>`);
    requestAnimationFrame(() => tallarVocacion(this.caja));
    if (conFoco) this.caja.querySelector(`button[data-${conFoco[0]}="${conFoco[1]}"]`)?.focus();
  }
}
