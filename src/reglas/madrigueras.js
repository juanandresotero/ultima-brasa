// Las madrigueras: cinco cuevas en la pared que rodea el mundo, repartidas en ronda. Mientras tu luz toca una, de ahí salen monstruos sin parar;
// si queda a oscuras, se calla. Son lo que cuesta llevar la luz hasta el borde. Solo en el primer mundo de Expansión.
import { MADRIGUERAS as M } from '../datos.js';
import { azar, entero } from './azar.js';
import { bloqueada, construccionEn, indice } from './estado.js';
import { fuentesDeLuz, iluminada, radioLuz } from './luz.js';
import { nivelEn, radioMundo, sortearEnemigo } from './mundo.js';
import { crearEnemigo } from './oleadas.js';
import { rutas } from './rutas.js';

const hay = (estado) => estado.modo === 'expansion' && (estado.episodio ?? 1) === 1 && !estado.huella && Boolean(estado.nucleo);
/** Segundos entre uno y otro, sumando todas las que estén alumbradas. */
const espera = (estado) => 1 / (M.porSegundo[estado.dificultad] ?? M.porSegundo.normal);

/** Una cada tanto alrededor de todo el borde: la primera casilla donde se puede estar, yendo de la pared hacia adentro. */
export function crearMadrigueras(estado) {
  const { nucleo } = estado;
  const camino = rutas(estado);
  const [borde, giro] = [radioMundo(estado), azar(estado) * Math.PI * 2];
  estado.madrigueras = [];
  for (let k = 0; k < M.cuantas; k++) {
    const a = giro + ((k + (azar(estado) - 0.5) * M.corrida) / M.cuantas) * Math.PI * 2;
    for (let r = borde; r > borde * 0.6; r--) {
      const [x, y] = [Math.round(nucleo.x + Math.cos(a) * r), Math.round(nucleo.y + Math.sin(a) * r)];
      if (bloqueada(estado, x, y) || construccionEn(estado, x, y) || camino[indice(estado, x, y)] < 0) continue;
      estado.madrigueras.push({ x, y, vista: false });
      break;
    }
  }
}

/**
 * ¿La toca una luz que se puede sacar? Lo que construiste, o el héroe al pasar. La de una hoguera no cuenta: arde para siempre, y una cueva
 * que quedara dentro de su luz no se podría callar nunca.
 */
function alumbrada(estado, m) {
  if (!iluminada(estado, m.x, m.y)) return false;
  if (!estado.luzBase[indice(estado, m.x, m.y)]) return true; // solo la luz del héroe
  return fuentesDeLuz(estado).some((c) => c.tipo !== 'hoguera' && (c.x - m.x) ** 2 + (c.y - m.y) ** 2 <= radioLuz(estado, c.tipo) ** 2);
}

/** Las que tu luz está tocando ahora. */
export const madriguerasDespiertas = (estado) => (hay(estado) && !estado.amanecio ? (estado.madrigueras ?? []).filter((m) => alumbrada(estado, m)) : []);

export function pasoMadrigueras(estado, eventos) {
  if (!hay(estado)) return;
  if (!estado.madrigueras) crearMadrigueras(estado); // también en las partidas de antes de que existieran
  const despiertas = madriguerasDespiertas(estado);
  for (const m of despiertas) if (!m.vista) { m.vista = true; eventos.push({ tipo: 'madriguera', x: m.x, y: m.y }); }
  if (!despiertas.length || estado.calma) { delete estado.saleDeMadriguera; return; }
  estado.saleDeMadriguera ??= estado.tiempo + espera(estado);
  let suyos = estado.enemigos.reduce((n, e) => n + (e.deMadriguera ? 1 : 0), 0);
  // De a pocos por paso, y hasta un tope de vivos: más que eso no suma pelea, solo enlentece.
  for (let k = 0; k < M.porPaso && estado.tiempo >= estado.saleDeMadriguera && suyos < M.tope; k++, suyos++) {
    estado.saleDeMadriguera += espera(estado) * (0.5 + azar(estado));
    const m = despiertas[entero(estado, 0, despiertas.length - 1)];
    crearEnemigo(estado, sortearEnemigo(estado, m.x, m.y), m.x, m.y, nivelEn(estado, m.x, m.y)).deMadriguera = true;
  }
  if (estado.saleDeMadriguera < estado.tiempo) estado.saleDeMadriguera = estado.tiempo; // lo que no salió no se junta para después
}
