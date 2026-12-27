// La pantalla de elegir la clase, tallada en la misma madera que la ventana del héroe: tres nichos con arco de hierro, y la hoja clavada al lado.
// Mide dónde quedó cada cosa y la cava ahí mismo (relieve.js). Se vuelve a tallar si algo cambia de lugar.
import { Gubia, tallar } from './relieve.js';

const { LISO } = Gubia;
const F = 13; // el ancho del fleje de hierro que enmarca la tabla
const ARCO = 0.44; // cuánto de su ancho redondea arriba cada nicho

const nicho = ([x, y, w, h], sobra) => (c, i) => { const [m, r] = [sobra - i, w * ARCO + sobra - i]; c.roundRect(x - m, y - m, w + m * 2, h + m * 2, [r, r, 5, 5]); };

export function tallarVocacion(caja) {
  const tabla = caja.parentElement;
  if (!caja.offsetWidth) return;
  let madera = tabla.querySelector(':scope > .madera');
  if (!madera) {
    tabla.classList.add('tabla');
    tabla.insertAdjacentHTML('afterbegin', `<canvas class="madera" aria-hidden="true"></canvas><div class="luz-tabla" aria-hidden="true"><i class="haz"></i><i class="haz otro"></i>${Array.from({ length: 14 }, (_, i) => `<i class="mota" style="--x: ${(i * 37) % 83}; --y: ${(i * 23) % 80}; --d: ${(i * 1.7) % 13}s"></i>`).join('')}</div>`);
    madera = tabla.querySelector(':scope > .madera');
    const ojo = new ResizeObserver(() => requestAnimationFrame(() => tallarVocacion(caja)));
    for (const e of [caja, tabla, tabla.lastElementChild]) ojo.observe(e);
  }
  for (const e of caja.querySelectorAll('.escena')) e.style.setProperty('--arco', `${Math.round(e.offsetWidth * ARCO)}px`);
  // En una pantalla baja la tabla se desliza: la madera cubre todo lo que hay, no solo lo que se ve.
  madera.style.height = '0';
  madera.style.height = `${tabla.scrollHeight}px`;
  const marco = madera.getBoundingClientRect();
  const [ancho, alto] = [Math.round(marco.width), Math.round(marco.height)];
  const en = (el) => { const r = el.getBoundingClientRect(); return [r.left - marco.left, r.top - marco.top, r.width, r.height].map(Math.round); };
  const todos = (que) => [...tabla.querySelectorAll(que)].filter((el) => el.offsetWidth);
  const [nichos, chapas, huecos, botones, hierros] = ['.escena', '.cinta', '.quien input', '.sexo button, .volver, #clase-despues', '#salir-a-jugar, #clase-listo'].map((q) => todos(q).map((el) => ({ r: en(el), apretado: el.classList.contains('elegida') })));
  const ahora = JSON.stringify([ancho, alto, nichos, chapas, huecos, botones, hierros]);
  if (madera.dataset.hecha !== ahora) {
    madera.dataset.hecha = ahora;
    const g = new Gubia(ancho, alto);
    for (const [x, y, w, h] of [[0, 0, ancho, F], [0, alto - F, ancho, F], [0, 0, F, alto], [ancho - F, 0, F, alto]]) g.chapa(x, y, w, h, { sube: 24, r: 0 });
    for (const x of [0, ancho]) for (const y of [0, alto]) {
      const [sx, sy] = [x ? -1 : 1, y ? -1 : 1];
      g.cavar((c, i) => { c.moveTo(x, y); c.lineTo(x + sx * (84 - i), y); c.quadraticCurveTo(x + sx * (28 - i), y + sy * (28 - i), x, y + sy * (84 - i)); }, LISO + 24, LISO + 48, 3, 1);
      g.remache(x + sx * 15, y + sy * 15, LISO + 48, 6);
    }
    for (let x = 150; x < ancho - 110; x += 128) for (const y of [6.5, alto - 6.5]) g.remache(x, y, LISO + 24, 4);
    for (const { r } of nichos) {
      const [x, y, w, h] = r;
      g.cavar(nicho(r, 15), LISO, LISO - 50, 5);
      g.cavar(nicho(r, 10), LISO - 50, LISO + 34, 4, 1);
      g.cavar(nicho(r, 0), LISO + 34, 20, 4);
      for (const px of [x - 5, x + w + 5]) for (const k of [0.42, 0.68, 0.94]) g.remache(px, y + h * k, LISO + 34, 4);
    }
    for (const { r: [x, y, w, h] } of chapas) g.chapa(x, y, w, h, { sube: 30, r: 3, remaches: 11 });
    for (const { r: [x, y, w, h] } of huecos) g.hueco(x - 3, y - 3, w + 6, h + 6, { hondo: 70, r: 6 });
    for (const { r: [x, y, w, h], apretado } of botones) g.boton(x, y, w, h, { apretado });
    for (const { r: [x, y, w, h] } of hierros) { g.boton(x, y, w, h, { metal: 1 }); for (const px of [x + 15, x + w - 15]) g.remache(px, y + h / 2, LISO + 18, 5); }
    const pudo = tallar(madera, g.lienzo, { semilla: 5, foco: [ancho * 0.1, -alto * 0.3, 380], apunta: [ancho * 0.55, alto * 0.7], oscuro: 0.17, ancho: 0.55 });
    tabla.classList.toggle('lisa', !pudo);
  }
  const papel = caja.querySelector('.pergamino');
  const [w, h] = [papel.offsetWidth, papel.offsetHeight];
  if (papel.dataset.hecho === `${w},${h}`) return;
  papel.dataset.hecho = `${w},${h}`;
  const g = new Gubia(w, h);
  for (const x of [30, w - 30]) g.remache(x, 27, LISO, 7);
  tallar(papel, g.lienzo, { papel: true, semilla: 9, foco: [w * 0.1, -160, 330], apunta: [w * 0.55, h * 0.6], oscuro: 0.5 });
}
