// La carta que se recoge: se abre en la mano, grande, y el mundo espera hasta que se guarda. Después queda en el libro.
import { RELATOS, RELATOS_CARCEL } from '../datos.js';
import { Gubia, tallar } from './relieve.js';
import { sonar } from './sonido.js';

const $ = (id) => document.getElementById(id);
const [ANCHO, ALTO] = [860, 620];
const ESPERA = 450; // milisegundos: venía caminando con las teclas apretadas

/** El papel, quemado en los bordes, con su lacre. Cada carta es otra hoja. */
function hoja(destino, semilla) {
  const g = new Gubia(ANCHO, ALTO);
  const [x, y] = [ANCHO - 132, ALTO - 104];
  const gota = (r, bulto) => (c, i) => { for (let k = 0; k <= 40; k++) { const a = (k / 40) * Math.PI * 2; const d = Math.max(1, r - i) + Math.sin(a * 5 + semilla) * bulto + Math.sin(a * 3 + 1) * bulto; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } };
  g.cavar(gota(43, 2.2), 128, 172, 9, 0.4);
  g.cavar(gota(29, 0), 172, 140, 4, 0.4);
  // En el lacre, una llama: el sello de los que cuidaban el fuego.
  g.cavar((c) => { c.moveTo(x, y - 20); c.bezierCurveTo(x + 3, y - 8, x + 15, y - 3, x + 13, y + 8); c.bezierCurveTo(x + 11, y + 20, x - 11, y + 20, x - 13, y + 8); c.bezierCurveTo(x - 14, y + 1, x - 7, y - 2, x - 5, y - 7); c.bezierCurveTo(x - 3, y - 4, x, y - 4, x, y - 20); }, 140, 178, 1, 0.4);
  if (!tallar(destino, g.lienzo, { papel: true, semilla: semilla + 3, foco: [ANCHO * 0.18, -150, 330], apunta: [ANCHO * 0.52, ALTO * 0.62], oscuro: 0.5 })) destino.classList.add('lisa');
}

export class Carta {
  constructor(alCerrar) {
    this.alCerrar = alCerrar;
    $('carta').onclick = () => this.cerrar();
    addEventListener('keydown', (e) => {
      if (!this.abierta) return;
      e.stopImmediatePropagation();
      if (e.key !== 'Tab') e.preventDefault();
      if (!e.repeat && [' ', 'Enter', 'Escape', 'e', 'E'].includes(e.key)) this.cerrar();
    }, true);
  }

  get abierta() { return !$('carta').hidden; }

  /** `n`: qué número de carta es. */
  abrir(estado, n) {
    const carcel = estado.episodio === 2;
    const todas = carcel ? RELATOS_CARCEL : RELATOS;
    hoja($('carta-papel'), n + (carcel ? 40 : 0));
    // Lo que cuenta quien la encontró va suelto; lo que alguien escribió, como escrito a mano.
    $('carta-texto').replaceChildren(...todas[n].replace(/([.?!])?"([.,])/g, (_, fin, punto) => `${fin ?? punto}"`).split(/("[^"]*")/).filter((t) => t.trim()).map((t) => Object.assign(document.createElement(t[0] === '"' ? 'q' : 'span'), { className: t.length < 46 && t[0] === '"' ? 'suelta' : '', textContent: `${t.replaceAll('"', '').trim()} ` })));
    $('carta-cual').textContent = `${carcel ? 'De las paredes de la cárcel' : 'De las ruinas del mundo'}, ${n + 1} de ${todas.length}`;
    $('carta').hidden = false;
    this.desde = performance.now();
    document.body.classList.add('leyendo-carta');
    $('carta-guardar').focus({ preventScroll: true });
    sonar('pagina');
  }

  cerrar() {
    if (performance.now() - this.desde < ESPERA) return;
    $('carta').hidden = true;
    document.body.classList.remove('leyendo-carta');
    this.alCerrar();
  }
}
