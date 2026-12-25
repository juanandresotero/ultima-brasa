// El equipo que quedó tirado: solo su contorno, hecho de luz. Va por encima de la oscuridad, así se ve desde lejos.
import { alcanzaCaido, esMagica } from '../reglas/heroe.js';
import { medio } from './base.js';
import { GRADO_COLOR } from './heroe.js';

const MAGIA = 0x7df0ff;
const NUCLEO = 0xfffaf0;

// Siluetas en una grilla de 32, centradas en 0. Cada una es una o más líneas; `true` al final la cierra.
const SILUETAS = {
  arma: [[[0, -15], [4, -10], [3, 5], [-3, 5], [-4, -10], true], [[-8, 5], [8, 5]], [[0, 5], [0, 14]]],
  daga: [[[0, -11], [4, -5], [3, 4], [-3, 4], [-4, -5], true], [[-7, 4], [7, 4]], [[0, 4], [0, 11]]],
  hacha: [[[-3, -14], [-3, 14]], [[-3, -11], [5, -14], [10, -5], [5, 4], [-3, 0]]],
  pica: [[[0, -15], [4, -8], [0, -2], [-4, -8], true], [[0, -2], [0, 15]]],
  mazo: [[[-10, -13], [10, -13], [10, -3], [-10, -3], true], [[0, -3], [0, 14]]],
  arco: [[[-5, -14], [4, -9], [8, 0], [4, 9], [-5, 14], true]],
  armadura: [[[-6, -12], [-13, -8], [-11, 0], [-8, -1], [-8, 13], [8, 13], [8, -1], [11, 0], [13, -8], [6, -12], [0, -7], true]],
  amuleto: [[[-11, -13], [-7, -3], [0, 1], [7, -3], [11, -13]], [[0, 1], [6, 7], [0, 14], [-6, 7], true]],
  casco: [[[-11, 11], [-11, -3], [-6, -11], [0, -13], [6, -11], [11, -3], [11, 11], [4, 11], [4, 1], [-4, 1], [-4, 11], true]],
  guantes: [[[-7, 13], [-7, 2], [-12, -4], [-9, -7], [-5, -3], [-6, -12], [-2, -13], [0, -5], [2, -13], [6, -12], [6, 2], [7, 13], true]],
  rodilleras: [[[-8, -13], [8, -13], [7, -6], [11, 0], [7, 6], [8, 13], [-8, 13], [-7, 6], [-11, 0], [-7, -6], true], [[0, -5], [5, 0], [0, 5], [-5, 0], true]],
  botas: [[[-8, -13], [3, -13], [3, 3], [12, 7], [13, 13], [-8, 13], true], [[-8, -8], [3, -8]]],
  escudo: [[[0, -14], [11, -10], [10, 3], [0, 14], [-10, 3], [-11, -10], true], [[0, -7], [0, 7]], [[-6, -2], [6, -2]]],
};

const colorDe = (pieza) => (esMagica(pieza) ? MAGIA : GRADO_COLOR[pieza.grado - 1]);

/** `apuntado`: la pieza bajo el mouse. Las que el héroe ya alcanza brillan más y tienen un aro. */
export function dibujarCaidos(g, estado, { reloj, ver, apuntado }) {
  for (const c of estado.caidos) {
    if (!ver(c.x, c.y)) continue;
    const color = colorDe(c.pieza);
    const magica = esMagica(c.pieza);
    const alcanza = alcanzaCaido(estado, c);
    const late = 0.5 + Math.sin(reloj * 3 + c.id) * 0.5;
    const [x, piso] = [medio(c.x), medio(c.y) + 12];
    const y = piso - 16 - late * 3;
    g.fillStyle(color, 0.12 + late * 0.06).fillEllipse(x, piso, 44, 16).fillStyle(color, 0.08).fillCircle(x, y, 25);
    if (magica) for (const [ancho, alfa] of [[16, 0.07], [7, 0.13]]) g.fillStyle(color, alfa).fillRect(x - ancho / 2, piso - 110, ancho, 110);
    if (alcanza) g.lineStyle(2, color, 0.55 + late * 0.35).strokeEllipse(x, piso, 42, 15);
    const s = c === apuntado ? 1.25 : 1;
    const fuerte = alcanza || c === apuntado ? 1 : 0.7;
    for (const linea of (SILUETAS[c.pieza.clase] ?? SILUETAS[c.pieza.ranura])) {
      const cerrada = linea.at(-1) === true;
      const puntos = (cerrada ? linea.slice(0, -1) : linea).map(([px, py]) => ({ x: x + px * s, y: y + py * s }));
      for (const [ancho, tinte, alfa] of [[8, color, 0.16], [4.5, color, 0.4], [1.8, NUCLEO, 0.95]]) g.lineStyle(ancho, tinte, alfa * fuerte).strokePoints(puntos, cerrada, cerrada);
    }
  }
}
