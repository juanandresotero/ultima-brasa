// El equipo que quedó tirado: solo su contorno, hecho de luz. Va por encima de la oscuridad, así se ve desde lejos.
// El color y la luz dicen su grado de magia: el normal apenas se ve, el mágico brilla, el especial tiene su aro y la reliquia, una columna de luz.
import { HEROE } from '../datos.js';
import { alcanzaCaido, magiaDe } from '../reglas/heroe.js';
import { medio } from './base.js';

/** El color de cada grado de magia, como número. */
export const COLOR_MAGIA = HEROE.magias.map((m) => parseInt(m.color.slice(1), 16));
const NUCLEO = 0xfffaf0;

// Siluetas en una grilla de 32, centradas en 0. Cada una es una o más líneas; `true` al final la cierra.
const SILUETAS = {
  arma: [[[0, -15], [4, -10], [3, 5], [-3, 5], [-4, -10], true], [[-8, 5], [8, 5]], [[0, 5], [0, 14]]],
  daga: [[[0, -11], [4, -5], [3, 4], [-3, 4], [-4, -5], true], [[-7, 4], [7, 4]], [[0, 4], [0, 11]]],
  hacha: [[[-3, -14], [-3, 14]], [[-3, -11], [5, -14], [10, -5], [5, 4], [-3, 0]]],
  pica: [[[0, -15], [4, -8], [0, -2], [-4, -8], true], [[0, -2], [0, 15]]],
  mazo: [[[-10, -13], [10, -13], [10, -3], [-10, -3], true], [[0, -3], [0, 14]]],
  sable: [[[7, -15], [4, 4], [-2, 4], [-3, -6], true], [[-7, 5], [7, 5], [6, 11], [0, 14]], [[0, 5], [0, 14]]],
  espadon: [[[0, -16], [5, -11], [5, 4], [-5, 4], [-5, -11], true], [[-11, 4], [11, 4]], [[0, 4], [0, 16]], [[0, -10], [0, 1]]],
  arcoCorto: [[[-6, -12], [3, -10], [7, -4], [4, 0], [7, 4], [3, 10], [-6, 12], true]],
  arcoLargo: [[[-5, -17], [3, -11], [7, 0], [3, 11], [-5, 17], true], [[2, -2], [9, -2]], [[2, 2], [9, 2]]],
  baston: [[[0, 16], [0, -5], [-6, -10], [-3, -15], [4, -15], [6, -10]], [[1, -11], [3, -8], [1, -5], [-1, -8], true]],
  vara: [[[0, 14], [0, -3]], [[0, -15], [2, -10], [7, -8], [2, -6], [0, -1], [-2, -6], [-7, -8], [-2, -10], true]],
  cetro: [[[0, 15], [0, -2]], [[-3, -2], [-9, -8], [-7, -15]], [[3, -2], [9, -8], [7, -15]], [[0, -12], [4, -8], [0, -4], [-4, -8], true]],
  carcaj: [[[-7, -6], [7, -6], [5, 14], [-5, 14], true], [[-4, -6], [-6, -15]], [[0, -6], [0, -16]], [[4, -6], [6, -15]], [[-6, 0], [6, 0]]],
  grimorio: [[[-11, -10], [0, -7], [11, -10], [11, 10], [0, 13], [-11, 10], true], [[0, -7], [0, 13]], [[-8, -4], [-3, -2]], [[3, -2], [8, -4]]],
  arco: [[[-5, -14], [4, -9], [8, 0], [4, 9], [-5, 14], true]],
  armadura: [[[-6, -12], [-13, -8], [-11, 0], [-8, -1], [-8, 13], [8, 13], [8, -1], [11, 0], [13, -8], [6, -12], [0, -7], true]],
  amuleto: [[[-11, -13], [-7, -3], [0, 1], [7, -3], [11, -13]], [[0, 1], [6, 7], [0, 14], [-6, 7], true]],
  casco: [[[-11, 11], [-11, -3], [-6, -11], [0, -13], [6, -11], [11, -3], [11, 11], [4, 11], [4, 1], [-4, 1], [-4, 11], true]],
  guantes: [[[-7, 13], [-7, 2], [-12, -4], [-9, -7], [-5, -3], [-6, -12], [-2, -13], [0, -5], [2, -13], [6, -12], [6, 2], [7, 13], true]],
  rodilleras: [[[-8, -13], [8, -13], [7, -6], [11, 0], [7, 6], [8, 13], [-8, 13], [-7, 6], [-11, 0], [-7, -6], true], [[0, -5], [5, 0], [0, 5], [-5, 0], true]],
  botas: [[[-8, -13], [3, -13], [3, 3], [12, 7], [13, 13], [-8, 13], true], [[-8, -8], [3, -8]]],
  escudo: [[[0, -14], [11, -10], [10, 3], [0, 14], [-10, 3], [-11, -10], true], [[0, -7], [0, 7]], [[-6, -2], [6, -2]]],
};


/** `apuntado`: la pieza bajo el mouse. Las que el héroe ya alcanza brillan más y tienen un aro. */
export function dibujarCaidos(g, estado, { reloj, ver, apuntado }) {
  for (const c of estado.caidos) {
    if (!ver(c.x, c.y)) continue;
    const magia = magiaDe(c.pieza);
    const color = COLOR_MAGIA[magia];
    const alcanza = alcanzaCaido(estado, c);
    const late = 0.5 + Math.sin(reloj * 3 + c.id) * 0.5;
    const [x, piso] = [medio(c.x), medio(c.y) + 12];
    const y = piso - 16 - late * 3;
    if (magia) g.fillStyle(color, 0.08 + magia * 0.04 + late * 0.06).fillEllipse(x, piso, 44, 16).fillStyle(color, 0.05 + magia * 0.03).fillCircle(x, y, 20 + magia * 4);
    if (magia >= 2) g.lineStyle(1.5, color, 0.35 + late * 0.3).strokeCircle(x, y, 24 + late * 4); // el aro del especial
    if (magia >= 3) { // la reliquia: una columna de luz y chispas que suben
      for (const [ancho, alfa] of [[18, 0.08], [8, 0.16], [3, 0.3]]) g.fillStyle(color, alfa).fillRect(x - ancho / 2, piso - 130, ancho, 130);
      for (let i = 0; i < 4; i++) { const sube = (reloj * 0.5 + i * 0.25 + c.id * 0.13) % 1; g.fillStyle(0xfff3bd, 1 - sube).fillCircle(x + Math.sin(i * 2.1 + c.id) * 12, piso - sube * 110, 1.8); }
    }
    if (alcanza) g.lineStyle(2, color, 0.55 + late * 0.35).strokeEllipse(x, piso, 42, 15);
    const s = c === apuntado ? 1.25 : 1;
    const fuerte = (alcanza || c === apuntado ? 1 : 0.7) * (magia ? 1 : 0.6);
    for (const linea of (SILUETAS[c.pieza.clase] ?? SILUETAS[c.pieza.ranura])) {
      const cerrada = linea.at(-1) === true;
      const puntos = (cerrada ? linea.slice(0, -1) : linea).map(([px, py]) => ({ x: x + px * s, y: y + py * s }));
      for (const [ancho, tinte, alfa] of [[8, color, 0.16], [4.5, color, 0.4], [1.8, NUCLEO, 0.95]]) g.lineStyle(ancho, tinte, alfa * fuerte).strokePoints(puntos, cerrada, cerrada);
    }
  }
}
