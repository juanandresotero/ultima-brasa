// La ventana del héroe: tres objetos pintados que flotan en la tiniebla (la placa de su armería, su mochila abierta y el altar de los poderes).
// Encima van las piezas de metal: carteles, botones y marcos. Se mide dónde quedó cada una y se forja ahí mismo (relieve.js).
import { bocanada } from './quema.js';
import { Gubia, tallar } from './relieve.js';

const ventana = () => document.getElementById('personaje');
const { LISO } = Gubia;
const PISO = LISO - 34; // a qué altura queda el cuero adentro de un marco

// Que el héroe tenga bulto: la luz entra por arriba a la izquierda, y lo que da la espalda se pierde en lo oscuro.
const FILTRO = `<svg width="0" height="0" style="position:absolute"><filter id="bulto-grande" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="bulto"/>
  <feDiffuseLighting in="bulto" surfaceScale="13" diffuseConstant="1.15" lighting-color="#ffe6cc" result="luz"><feDistantLight azimuth="222" elevation="38"/></feDiffuseLighting>
  <feColorMatrix in="SourceGraphic" type="saturate" values=".82" result="mate"/>
  <feComposite in="mate" in2="luz" operator="arithmetic" k1="1.35" k2=".05" result="prendida"/>
  <feSpecularLighting in="bulto" surfaceScale="13" specularConstant=".7" specularExponent="16" lighting-color="#ffb56a" result="filo"><feDistantLight azimuth="215" elevation="24"/></feSpecularLighting>
  <feComposite in="prendida" in2="filo" operator="arithmetic" k2="1" k3=".4" result="todo"/>
  <feComposite in="todo" in2="SourceAlpha" operator="in"/></filter></svg>`;

/** Todo lo forjado, con su medida relativa a la ventana. */
function medir(v) {
  const caja = v.getBoundingClientRect();
  const en = (el) => { const r = el.getBoundingClientRect(); return [r.left - caja.left, r.top - caja.top, r.width, r.height].map(Math.round); };
  const lista = [];
  const poner = (selector, que, mas) => { for (const el of v.querySelectorAll(selector)) { const r = en(el); if (r[2] && r[3]) lista.push({ que, r, prendido: el.classList.contains('activo'), ...mas }); } };
  poner('#per-escena', 'retrato');
  poner('#per-mochila-titulo .cinta', 'cartel', { sello: true });
  poner('#per-nombre', 'cartel');
  poner('.medidor', 'canaleta');
  poner('#per-orden button, #per-romper, #per-tocando, :is(.ficha, .forja) footer button:not(.principal)', 'boton');
  poner(':is(.ficha, .forja) .principal, #per-arbol > .principal, #per-clase', 'punta');
  return { ancho: Math.round(caja.width), alto: Math.round(caja.height), lista };
}

// El perfil de una moldura, de afuera hacia adentro: sube, tiene un canal en el medio y vuelve a bajar.
const MOLDURA = [140, 168, 190, 196, 188, 160, 138, 134, 150, 172, 178, 164, 136];
const FINO = [150, 182, 176, 140];

function marco(g, x, y, w, h, { perfil = MOLDURA, r = 5, piso = PISO } = {}) {
  perfil.forEach((alto, i) => g.cavar(() => g.caja(x + i, y + i, w - i * 2, h - i * 2, Math.max(1, r - i * 0.4))(g.c, 0), alto, alto, 0, 1));
  const n = perfil.length;
  g.cavar(g.caja(x + n, y + n, w - n * 2, h - n * 2, Math.max(1, r - 2)), piso + 24, piso, 4);
}

/** Una figura en relieve, de metal: `puntos` alrededor del cero, `f` cuánto se agranda, `[sx, sy]` si va espejada. */
function pieza(g, x, y, puntos, { f = 1, sx = 1, sy = 1, de = 150, hasta = 236, pasos = 5, metal = 1, esmalte = 0 } = {}) {
  g.cavar((c, i) => { const k = f * (1 - (i / (pasos || 1)) * 0.5); puntos.forEach(([px, py], n) => c[n ? 'lineTo' : 'moveTo'](x + px * k * sx, y + py * k * sy)); c.closePath(); }, de, hasta, pasos, metal, esmalte);
}
const ROMBO = [[0, -10], [10, 0], [0, 10], [-10, 0]];
const HOJA = [[0, -5], [14, -9], [24, -4], [42, 0], [24, 4], [14, 9], [0, 5]]; // una punta de lanza acostada
const LIS = [[0, -13], [4, -6], [3, 0], [7, -5], [12, -4], [12, 2], [7, 5], [3, 4], [5, 11], [0, 9], [-5, 11], [-3, 4], [-7, 5], [-12, 2], [-12, -4], [-7, -5], [-3, 0], [-4, -6]]; // flor de lis

/** Una esquina: dos lanzas que corren por el marco, y el rombo que las sujeta. */
function esquina(g, x, y, sx, sy, f = 1) {
  g.cavar((c, i) => { const m = 26 * f - i; c.moveTo(x - sx * 5, y - sy * 5); c.lineTo(x + sx * m, y - sy * 5); c.lineTo(x + sx * m * 0.62, y + sy * m * 0.2); c.lineTo(x + sx * m * 0.62, y + sy * m * 0.62); c.lineTo(x + sx * m * 0.2, y + sy * m * 0.62); c.lineTo(x - sx * 5, y + sy * m); c.closePath(); }, 160, 206, 4, 1);
  pieza(g, x + sx * 18 * f, y + sy * 6 * f, HOJA, { f: f * 1.15, sx, hasta: 232 });
  pieza(g, x + sx * 6 * f, y + sy * 18 * f, HOJA.map(([a, b]) => [b, a]), { f: f * 1.15, sy, hasta: 232 });
  pieza(g, x + sx * 9 * f, y + sy * 9 * f, ROMBO, { f: f * 1.25, de: 170, hasta: 250 });
}

/** Una placa que termina en punta de los dos lados. */
const enPunta = (x, y, w, h, punta) => (c, i) => { const [m, p] = [y + h / 2, punta]; c.moveTo(x - p + i * 1.5, m); c.lineTo(x - p * 0.35 + i, y + h * 0.3); c.lineTo(x + i, y + i); c.lineTo(x + w - i, y + i); c.lineTo(x + w + p * 0.35 - i, y + h * 0.3); c.lineTo(x + w + p - i * 1.5, m); c.lineTo(x + w + p * 0.35 - i, y + h * 0.7); c.lineTo(x + w - i, y + h - i); c.lineTo(x + i, y + h - i); c.lineTo(x - p * 0.35 + i, y + h * 0.7); c.closePath(); };

const TALLA = {
  retrato(g, [x, y, w, h]) {
    marco(g, x - 11, y - 11, w + 22, h + 22, { piso: 20 });
    for (const [sx, sy] of [[1, 1], [-1, 1]]) esquina(g, sx > 0 ? x - 10 : x + w + 10, y - 10, sx, sy, 0.8);
  },
  /** El cartel: marco de metal en punta, esmalte rojo y, si es un título, su rombo con la figura. */
  cartel(g, [x, y, w, h], { sello }) {
    g.cavar(enPunta(x - 6, y - 6, w + 12, h + 12, 30), LISO - 50, LISO - 50, 0);
    g.cavar(enPunta(x - 3, y - 3, w + 6, h + 6, 27), 150, 212, 4, 1);
    g.cavar(enPunta(x + 4, y + 4, w - 8, h - 8, 17), 196, 118, 4, 0, 1);
    for (const l of [-1, 1]) pieza(g, l < 0 ? x - 22 : x + w + 22, y + h / 2, ROMBO, { f: 0.75, de: 180, hasta: 250 });
    if (!sello) return;
    const [cx, cy, f] = [x + 8, y + h / 2, h / 40];
    pieza(g, cx, cy, ROMBO.map(([a, b]) => [a * 3.1, b * 3.5]), { f, de: 150, hasta: 214, pasos: 0 });
    pieza(g, cx, cy, ROMBO.map(([a, b]) => [a * 2.75, b * 3.1]), { f, de: 222, hasta: 222, pasos: 0 });
    pieza(g, cx, cy, ROMBO.map(([a, b]) => [a * 2.35, b * 2.65]), { f, de: 120, hasta: 120, pasos: 0, metal: 0, esmalte: 1 });
    pieza(g, cx, cy, LIS, { f: f * 1.15, de: 170, hasta: 250, pasos: 3 });
  },
  canaleta(g, [x, y, w, h]) { marco(g, x - 5, y - 5, w + 10, h + 10, { perfil: FINO, r: 7, piso: 16 }); },
  boton(g, [x, y, w, h], { prendido }) { marco(g, x, y, w, h, { perfil: prendido ? [160, 206, 212, 160] : FINO, r: 6, piso: prendido ? 70 : PISO + 14 }); },
  punta(g, [x, y, w, h]) {
    g.cavar(enPunta(x + 14, y, w - 28, h, 14), 150, 208, 3, 1);
    g.cavar(enPunta(x + 18, y + 4, w - 36, h - 8, 9), 170, PISO + 10, 3);
    for (const px of [x + 5, x + w - 5]) pieza(g, px, y + h / 2, ROMBO, { f: 0.8, de: 170, hasta: 250 });
  },
};

/** El pergamino donde van las explicaciones. */
function empapelar(hoja) {
  const [w, h] = [hoja.offsetWidth, hoja.offsetHeight];
  const papel = document.createElement('canvas');
  papel.className = 'papel';
  if (tallar(papel, new Gubia(w, h).lienzo, { papel: true, semilla: 11, foco: [w * 0.3, -170, 420], apunta: [w * 0.5, h], oscuro: 0.95, ancho: 1.6 })) { hoja.querySelector('.papel')?.remove(); hoja.prepend(papel); }
}

let antes = '';
/** Vuelve a tallar si algo se movió, apareció o se apretó. */
export function tallarArmeria() {
  const v = ventana();
  if (v.hidden) return;
  const { ancho, alto, lista } = medir(v);
  const ahora = JSON.stringify([ancho, alto, lista]);
  if (ahora === antes) return;
  antes = ahora;
  const g = new Gubia(ancho, alto);
  for (const p of lista) TALLA[p.que](g, p.r, p);
  tallar(document.getElementById('per-madera'), g.lienzo, { cuero: true, semilla: 3, foco: [ancho * 0.3, -alto * 0.55, 760], apunta: [ancho * 0.5, alto], oscuro: 1.1, ancho: 2.6 });
  const hoja = v.querySelector('.ayuda:not(.rompe)');
  if (hoja) empapelar(hoja);
}

/** Se llama apenas hay héroe: cuelga lo que no cambia y deja el taller andando, así la primera vez que se abre no se traba. */
export function vestirArmeria() {
  const adornos = document.getElementById('per-adornos');
  if (adornos.firstChild) return;
  for (const n of ['piezas', 'placa', 'mochila', 'altar', 'retrato', 'cofre', 'fragua']) new Image().src = new URL(`../arte/${n}.webp`, import.meta.url).href; // que al abrirla ya estén
  adornos.innerHTML = `${FILTRO}<i class="fondo"></i><i class="fondo"></i><i class="fondo"></i>${[0, 1, 2, 3, 4, 5, 6].map((n) => `<i class="tiniebla t${n}"></i>`).join('')}${[0, 1, 2, 3].map((n) => `<i class="ojos o${n}"></i>`).join('')}<canvas id="per-madera"></canvas>`;
  ventana().insertAdjacentHTML('beforeend', `<div id="per-luz" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i class="mota" style="--x: ${(i * 37) % 71}; --y: ${(i * 23) % 80}; --d: ${(i * 1.7) % 13}s"></i>`).join('')}</div>`);
  // Bocanadas negras, y encima otras apenas violetas, que son las que dejan ver cómo se enrosca.
  const humo = [[1, [3, 2, 5]], [2, [3, 2, 5]], [3, [74, 54, 104]]].map(([n, color]) => `url(${bocanada(n, color).toDataURL()})`);
  adornos.querySelectorAll('.tiniebla').forEach((t, i) => { t.style.backgroundImage = humo[i > 4 ? 2 : i % 2]; });
  ventana().addEventListener('scroll', () => requestAnimationFrame(tallarArmeria), true);
  addEventListener('resize', tallarArmeria);
  setTimeout(() => tallar(document.createElement('canvas'), new Gubia(8, 8).lienzo, { foco: [0, 0, 1], apunta: [8, 8] }), 1500);
}
