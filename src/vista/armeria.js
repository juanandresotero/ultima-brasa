// La ventana del héroe es un portón viejo en la oscuridad: una sola luz entra de costado y todo lo que se toca está tallado en esa madera.
// Acá se mide dónde quedó cada cosa en la página y se manda a cavar ahí mismo (relieve.js). Si algo cambia de lugar, se vuelve a tallar.
import { Gubia, tallar } from './relieve.js';

const ventana = () => document.getElementById('personaje');
const { LISO } = Gubia;
const FONDO_MOCHILA = 58; // cuánto baja la mochila; sus casilleros se cavan en ese piso
const FONDO_FICHA = 26;

// Que el retrato y las piezas tengan bulto: la luz entra por arriba a la izquierda, y lo que da la espalda se pierde en lo oscuro.
const conBulto = (id, { redondea, alto, borde, apaga }) => `<filter id="${id}" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="${redondea}" result="bulto"/>
  <feDiffuseLighting in="bulto" surfaceScale="${alto}" diffuseConstant="1.15" lighting-color="#ffcf96" result="luz"><feDistantLight azimuth="222" elevation="38"/></feDiffuseLighting>
  <feColorMatrix in="SourceGraphic" type="saturate" values="${apaga}" result="mate"/>
  <feComposite in="mate" in2="luz" operator="arithmetic" k1="1.35" k2=".05" result="prendida"/>
  <feSpecularLighting in="bulto" surfaceScale="${alto}" specularConstant=".7" specularExponent="16" lighting-color="#ffb56a" result="filo"><feDistantLight azimuth="215" elevation="24"/></feSpecularLighting>
  <feComposite in="prendida" in2="filo" operator="arithmetic" k2="1" k3="${borde}" result="todo"/>
  <feComposite in="todo" in2="SourceAlpha" operator="in"/></filter>`;
const FILTROS = `<svg width="0" height="0" style="position:absolute">${conBulto('bulto', { redondea: 1.6, alto: 4, borde: 0.45, apaga: 0.6 })}${conBulto('bulto-grande', { redondea: 7, alto: 20, borde: 0.75, apaga: 0.32 })}</svg>`;

/** Todo lo tallado, con su medida relativa a la ventana. `corta`: la caja que lo recorta si adentro se desliza. */
function medir(v) {
  const caja = v.getBoundingClientRect();
  const en = (el) => { const r = el.getBoundingClientRect(); return [r.left - caja.left, r.top - caja.top, r.width, r.height].map(Math.round); };
  const lista = [];
  const poner = (selector, que, mas) => { for (const el of v.querySelectorAll(selector)) { const r = en(el); if (r[2] && r[3]) lista.push({ que, r, corta: mas?.adentro && en(el.closest(mas.adentro)), prendido: el.classList.contains('activo'), ...mas }); } };
  poner('#per-escena', 'nicho');
  poner('.ranura i', 'engarce');
  poner('#per-nombre', 'cartel');
  poner('.medidor', 'canaleta');
  poner('.dato', 'dato');
  poner('#per-mochila', 'mochila');
  poner('#per-mochila .casillero', 'casillero', { adentro: '#per-mochila' });
  poner(':is(.ficha, .forja, .ayuda)', 'ficha');
  poner(':is(.ficha, .forja) :is(.grande, .junta > i, .tres span)', 'bandeja');
  poner('.moldes button', 'boton', { nivel: LISO - FONDO_FICHA });
  poner(':is(.ficha, .forja) footer button:not(.principal)', 'boton', { nivel: LISO - FONDO_FICHA });
  poner(':is(.ficha, .forja) .principal', 'hierro', { nivel: LISO - FONDO_FICHA });
  poner(':is(#per-filtros, #per-orden) button, #per-romper, #per-tocando, .cerrar', 'boton');
  poner('#per-arbol > .principal, #per-clase', 'hierro');
  poner('.mis-poderes li', 'poder');
  poner('#per-guardado:not(:empty)', 'dato');
  return { ancho: Math.round(caja.width), alto: Math.round(caja.height), lista };
}

const TALLA = {
  /** Donde está parado: un arco hondo, con su dintel de piedra a piedra. */
  nicho(g, [x, y, w, h]) {
    const [cx, medio] = [x + w / 2, Math.min(w * 0.31, 104)];
    const arco = (sobra) => (c, i) => { const m = medio + sobra - i; c.moveTo(cx - m, y + h - 2 - i); c.lineTo(cx - m, y + medio * 0.95 + 6); c.quadraticCurveTo(cx - m, y + 4 - sobra * 0.4 + i, cx, y + 2 - sobra * 0.5 + i); c.quadraticCurveTo(cx + m, y + 4 - sobra * 0.4 + i, cx + m, y + medio * 0.95 + 6); c.lineTo(cx + m, y + h - 2 - i); };
    g.cavar(arco(9), LISO, LISO + 20, 3);
    g.cavar(arco(0), LISO + 20, 18, 12);
  },
  engarce(g, [x, y, w, h]) { g.cavar(g.caja(x - 4, y - 4, w + 8, h + 8, 9), LISO, LISO + 26, 3, 1); g.cavar(g.caja(x + 2, y + 2, w - 4, h - 4, 6), LISO + 26, 58, 4); },
  cartel(g, [x, y, w, h]) { g.chapa(x, y, w, h, { sube: 26, r: 3, remaches: 11 }); },
  canaleta(g, [x, y, w, h]) { g.hueco(x - 3, y - 3, w + 6, h + 6, { hondo: 74, chaflan: 4, r: 7 }); },
  dato(g, [x, y, w, h]) { g.hueco(x, y, w, h, { hondo: 34, chaflan: 4, r: 5 }); },
  mochila(g, [x, y, w, h]) { g.hueco(x - 5, y - 5, w + 10, h + 10, { hondo: FONDO_MOCHILA, chaflan: 7, r: 6 }); },
  casillero(g, [x, y, w, h]) { g.hueco(x, y, w, h, { hondo: 44, chaflan: 4, r: 4, nivel: LISO - FONDO_MOCHILA + 24 }); },
  ficha(g, [x, y, w, h]) { g.hueco(x, y, w, h, { hondo: FONDO_FICHA, chaflan: 5, r: 6 }); },
  bandeja(g, [x, y, w, h]) { g.hueco(x, y, w, h, { hondo: 32, chaflan: 4, r: 4, nivel: LISO - FONDO_FICHA }); },
  poder(g, [x, y, w, h]) { g.hueco(x, y, w, h, { hondo: 36, chaflan: 4, r: 5 }); },
  boton(g, [x, y, w, h], { prendido, nivel }) { g.boton(x, y, w, h, { apretado: prendido, nivel }); },
  hierro(g, [x, y, w, h], { nivel }) { g.boton(x, y, w, h, { metal: 1, nivel }); const alto = (nivel ?? LISO) + 18; for (const px of [x + 14, x + w - 14]) g.remache(px, y + h / 2, alto, 5); },
};

/** El marco: flejes de hierro remachados, y un surco entre columna y columna. */
function herrajes(g, ancho, alto, columnas) {
  const F = 13;
  for (const [x, y, w, h] of [[0, 0, ancho, F], [0, alto - F, ancho, F], [0, 0, F, alto], [ancho - F, 0, F, alto]]) g.chapa(x, y, w, h, { sube: 24, r: 0 });
  for (const [x, y] of [[0, 0], [ancho, 0], [0, alto], [ancho, alto]]) {
    const [sx, sy] = [x ? -1 : 1, y ? -1 : 1];
    g.cavar((c, i) => { c.moveTo(x, y); c.lineTo(x + sx * (92 - i), y); c.quadraticCurveTo(x + sx * (30 - i), y + sy * (30 - i), x, y + sy * (92 - i)); }, LISO + 24, LISO + 48, 3, 1);
    for (const [a, b] of [[15, 15], [54, 9], [9, 54]]) g.remache(x + sx * a, y + sy * b, LISO + 48, 6);
  }
  for (let x = 150; x < ancho - 110; x += 128) for (const y of [6.5, alto - 6.5]) g.remache(x, y, LISO + 24, 4);
  for (let y = 150; y < alto - 110; y += 128) for (const x of [6.5, ancho - 6.5]) g.remache(x, y, LISO + 24, 4);
  for (const x of columnas) g.hueco(x - 3, 40, 6, alto - 80, { hondo: 46, chaflan: 2, r: 3 });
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
  const caja = v.getBoundingClientRect();
  const partes = [...v.querySelectorAll(':scope > section')].map((s) => s.getBoundingClientRect());
  herrajes(g, ancho, alto, partes.slice(1).map((r, i) => Math.round((partes[i].right + r.left) / 2 - caja.left)));
  for (const p of lista) {
    if (!p.corta) { TALLA[p.que](g, p.r, p); continue; }
    g.c.save(); g.c.beginPath(); g.c.rect(...p.corta); g.c.clip();
    TALLA[p.que](g, p.r, p);
    g.c.restore();
  }
  const nicho = lista.find((p) => p.que === 'nicho')?.r ?? [0, 0, 0, 0];
  const pudo = tallar(document.getElementById('per-madera'), g.lienzo, {
    foco: [ancho * 0.05, -alto * 0.22, 300], apunta: [ancho * 0.6, alto * 0.66], oscuro: 0.13, ancho: 0.4,
    brasa: [nicho[0] + nicho[2] / 2, nicho[1] + nicho[3] * 0.86, 170, 0.9],
  });
  v.classList.toggle('lisa', !pudo);
}

/** Se llama apenas hay héroe: cuelga lo que no cambia y deja el taller andando, así la primera vez que se abre no se traba. */
export function vestirArmeria() {
  const adornos = document.getElementById('per-adornos');
  if (adornos.firstChild) return;
  adornos.innerHTML = `${FILTROS}<canvas id="per-madera"></canvas>`;
  ventana().insertAdjacentHTML('beforeend', `<div id="per-luz" aria-hidden="true"><i class="haz"></i><i class="haz otro"></i><i class="noche"></i>${Array.from({ length: 16 }, (_, i) => `<i class="mota" style="--x: ${(i * 37) % 71}; --y: ${(i * 23) % 80}; --d: ${(i * 1.7) % 13}s"></i>`).join('')}</div>`);
  ventana().addEventListener('scroll', () => requestAnimationFrame(tallarArmeria), true);
  addEventListener('resize', tallarArmeria);
  setTimeout(() => tallar(document.createElement('canvas'), new Gubia(8, 8).lienzo, { foco: [0, 0, 1], apunta: [8, 8] }), 1500);
}
