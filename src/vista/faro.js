// El Faro: la torre que guarda al Núcleo en los actos 3 y 4, el lugar donde se arma al final del 2, y las piezas que se encuentran antes.
import { actoDe } from '../reglas/actos.js';
import { COLOR, hacia, medio, poligono, T } from './base.js';
import { barra, borde, C, cap, cil, disco, luz, orbe, piso, pol } from './plano.js';

const TAM = 1.45;
const LAMPARA = 71 * TAM; // a qué altura queda la luz, en puntos del mapa
const DORADO = 0xffd27a;

const arco = (c, x, y, r, desde, hasta, T, ancho) => { for (const [w, color] of [[ancho + 3, T[3]], [ancho, T[1]], [ancho * 0.3, T[0]]]) { c.beginPath(); c.arc(x, y, r, desde, hasta); borde(c, color, w); } };

/** Cada pieza rota: el bronce curvo, el vidrio y el aro abierto. */
export const PIEZAS = [
  (c) => arco(c, 0, 4, 10, Math.PI * 1.05, Math.PI * 1.95, C.bronce, 5),
  (c) => { pol(c, C.celeste, [[-8, 5], [-9, -4], [-1, -10], [8, -5], [6, 3], [1, 9]]); c.beginPath(); c.moveTo(-1, -9); c.lineTo(1, 0); c.lineTo(6, 3); borde(c, '#f6feff', 1.4); },
  (c) => arco(c, 0, 0, 9, -0.6, Math.PI * 1.6, C.bronce, 4),
];
/** El aparato donde encajan, con las tres puestas. */
export function pintarAparato(c) {
  cap(c, C.bronce, 0, 12, 26, 6, 2); barra(c, C.bronce, [-10, 7], [-12, -12], 3.4); barra(c, C.bronce, [10, 7], [12, -12], 3.4);
  luz(c, 0, -8, 24, '255,200,110', 0.55); arco(c, 0, -8, 13, 0, Math.PI * 2, C.bronce, 4); orbe(c, C.celeste, 0, -8, 8.5); orbe(c, C.fuego, 0, -8, 3.2, 1);
}

/** La torre entera, encendida. */
export function pintarFaro(c) {
  piso(c, 27, 10, 13);
  cil(c, C.gris, 0, 12, 23, 7, 21); cil(c, C.crema, 0, 5, 17, 50, 11);
  c.save(); c.beginPath(); c.moveTo(-17, 5); c.lineTo(-11, -45); c.lineTo(11, -45); c.lineTo(17, 5); c.ellipse(0, 5, 17, 7.8, 0, 0, Math.PI); c.clip(); // dos franjas rojas que siguen la curva
  for (const y of [-6, -30]) { c.beginPath(); c.moveTo(-20, y); c.quadraticCurveTo(0, y + 9, 20, y); c.lineTo(20, y - 11); c.quadraticCurveTo(0, y - 2, -20, y - 11); c.closePath(); c.fillStyle = C.rojo[1]; c.fill(); }
  const sombra = c.createLinearGradient(-17, 0, 17, 0); sombra.addColorStop(0, 'rgba(255,250,230,.25)'); sombra.addColorStop(0.45, 'rgba(0,0,0,0)'); sombra.addColorStop(1, 'rgba(20,8,20,.6)'); c.fillStyle = sombra; c.fillRect(-20, -60, 40, 80); c.restore();
  pol(c, C.carbon, [[-6, 12], [-6, 0], [-3, -5], [3, -5], [6, 0], [6, 12]], { luz: 0 }); luz(c, 0, 6, 17, '255,140,50', 1); orbe(c, C.fuego, 0, 6, 3.6, 1.2); // el Núcleo, adentro
  for (const [x, y] of [[-3, -17], [3, -36]]) { cap(c, C.carbon, x, y, 5, 8, 2.5, { luz: 0, grosor: 1.4 }); luz(c, x, y - 4, 8, '255,180,80', 0.9); }
  cil(c, C.carbon, 0, -45, 16, 3.5); for (const x of [-14, -8, 0, 8, 14]) barra(c, C.bronce, [x, -47 + (14 - Math.abs(x)) * 0.3], [x, -53 + (14 - Math.abs(x)) * 0.3], 1);
  cil(c, C.bronce, 0, -50, 9, 2); cap(c, C.fuego, 0, -51, 15, 14, 3); luz(c, 0, -58, 25, '255,225,150', 1); for (const x of [-7, 0, 7]) barra(c, C.bronce, [x, -51], [x, -64], 1.1);
  pol(c, C.bronce, [[-12, -64], [-8, -71], [0, -78], [8, -71], [12, -64]]); orbe(c, C.oro, 0, -80, 2.6, 1.2);
}

/** Donde se va a armar: el basamento, con la escalera a medio hacer. */
function pintarBasamento(c) {
  piso(c, 27, 10, 13); cil(c, C.gris, 0, 12, 23, 7, 21); cil(c, C.crema, 0, 5, 17, 12, 15.5); disco(c, C.carbon, 0, -7, 11, 2);
  for (const [x, y] of [[-21, 9], [20, 11], [25, 5]]) pol(c, C.crema, [[x - 4, y + 3], [x - 4, y - 3], [x + 4, y - 4], [x + 5, y + 2]], { grosor: 1.3 });
}

/** En los actos 3 y 4, la torre sobre el Núcleo con su luz que gira. Al final del 2, el basamento y el aparato que late. */
export function dibujarFaro({ criaturas, frente, destellos }, estado, { reloj, oscuridad }) {
  if (actoDe(estado) && estado.episodio === 3) { // solo en las partidas guardadas del acto tres de antes: en el cuatro se defiende el Núcleo, que es la brasa
    const [x, y] = [medio(estado.nucleo.x), medio(estado.nucleo.y)];
    criaturas.criatura('faro', pintarFaro, x, y, 1, TAM);
    const foco = y - LAMPARA - 12;
    for (const lado of [0, Math.PI]) for (const [abre, largo, alfa] of [[0.19, 900, 0.05], [0.1, 1000, 0.07], [0.035, 1100, 0.1]]) {
      const a = reloj * 0.35 + lado;
      const punta = (k) => [x + Math.cos(a + k) * largo, foco + Math.sin(a + k) * largo * 0.6 + 60];
      destellos.fillStyle(DORADO, alfa * (0.7 + oscuridad * 0.9)).fillTriangle(x, foco, ...punta(-abre), ...punta(abre));
    }
    destellos.fillStyle(DORADO, 0.16).fillCircle(x, foco, 34 + Math.sin(reloj * 3) * 3).fillStyle(0xfff3d0, 0.35).fillCircle(x, foco, 13);
  }
  if (estado.episodio !== 2 || !estado.salida) return;
  const [x, y] = [medio(estado.salida.x), medio(estado.salida.y)];
  criaturas.criatura('basamento', pintarBasamento, x, y, 1, TAM);
  const alto = y - 46 + Math.sin(reloj * 1.8) * 4;
  destellos.fillStyle(DORADO, 0.12 + Math.sin(reloj * 2.4) * 0.04).fillCircle(x, alto, 62).fillStyle(DORADO, 0.2).fillCircle(x, alto, 30);
  criaturas.criatura('aparato', pintarAparato, x + Math.sin(reloj * 31) * 0.8, alto + 8, 1, 1.15); // tiembla
  const late = (reloj * 0.5) % 1;
  frente.lineStyle(3, DORADO, 0.8 * (1 - late)).strokeEllipse(x, y + 12, 60 + late * 110, 24 + late * 46);
}

/** Una pieza tirada en la cueva, o el aparato: brilla como lo que se puede agarrar, pero de otro color que un cofre. */
export function dibujarPartes({ criaturas, frente }, { partes, heroe }, { reloj, ver }) {
  for (const [i, p] of (partes ?? []).entries()) {
    if (p.tomada || !ver(p.x, p.y)) continue;
    const [x, y] = [medio(p.x), medio(p.y)];
    const late = (reloj * 0.55 + i * 0.4) % 1;
    frente.lineStyle(2.5, DORADO, 0.85 * (1 - late)).strokeCircle(x, y, 12 + late * 34);
    frente.fillStyle(DORADO, 0.12).fillCircle(x, y, 28);
    for (let k = 0; k < 4; k++) { const [px, py] = hacia(x, y, reloj * 0.9 + k * 1.57, 21); poligono(frente, 0xfff3d0, px, py * 0.7 + y * 0.3, 2.6, 4, reloj * 2); }
    const cual = Math.min(PIEZAS.length - 1, heroe.partes ?? 0); // siempre se ve la que sigue: se cuentan en orden
    criaturas.criatura(`pieza-${cual}`, PIEZAS[cual], x, y + Math.sin(reloj * 2 + i) * 3, 1, 1.35);
  }
}

/** El cielo que se cierra: se oscurece todo menos el círculo donde hay que refugiarse. */
export function marcarEclipse(g, { puntos: [p], radio, desde, hasta }, tiempo) {
  const listo = Math.min(1, (tiempo - desde) / (hasta - desde));
  const [x, y, r] = [medio(p.x), medio(p.y), radio * T];
  afuera(g, x, y, r, 0x05030c, 0.2 + listo * 0.6);
  g.lineStyle(9, DORADO, 0.25).strokeCircle(x, y, r).lineStyle(3.5, 0xfff3d0, 0.9).strokeCircle(x, y, r);
  g.lineStyle(3, COLOR.mal, 0.8 * (1 - listo) + 0.2).strokeCircle(x, y, r + (1 - listo) * 11 * T); // se cierra hasta el borde: cuando llega, pega
}
const LEJOS = 3200;
const afuera = (g, x, y, r, color, alfa) => g.lineStyle(LEJOS, color, alfa).strokeCircle(x, y, r + LEJOS / 2);
export function caeEclipse(g, d, t) {
  const [x, y, r] = [medio(d.x), medio(d.y), d.radio * T];
  afuera(g, x, y, r, t < 0.12 ? 0xcfd8ff : 0x05030c, t < 0.12 ? 0.7 : 0.8 * (1 - t));
  g.lineStyle(8 * (1 - t) + 1, DORADO, 1 - t).strokeCircle(x, y, r * (1 + t * 0.15));
}
