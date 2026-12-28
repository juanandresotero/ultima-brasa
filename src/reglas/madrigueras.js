// Las madrigueras: dos cuevas en la piedra de la pared que rodea el mundo, lo más separadas que se pueda. Mientras tu luz toca una, de ahí salen monstruos sin parar;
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

/** De dónde salen sus monstruos: la casilla pisable pegada a la boca. Las de partidas anteriores salían de la boca misma. */
const salida = (m) => m.sale ?? m;

/**
 * Las pone en la pared que rodea el mundo: la boca va en la piedra misma, y los monstruos salen por la casilla pisable de adelante.
 * Solo sirven los rumbos donde se llega caminando hasta la pared; entre esos se eligen lo más separadas que se pueda.
 */
export function crearMadrigueras(estado) {
  const { nucleo } = estado;
  const camino = rutas(estado);
  const borde = radioMundo(estado);
  const en = (a, r) => ({ x: Math.round(nucleo.x + Math.cos(a) * r), y: Math.round(nucleo.y + Math.sin(a) * r) });
  const pisable = ({ x, y }) => !bloqueada(estado, x, y) && !construccionEn(estado, x, y) && camino[indice(estado, x, y)] >= 0;
  const buscar = (hondo) => {
    const lista = [];
    for (let k = 0; k < M.rumbos; k++) {
      const a = (k / M.rumbos) * Math.PI * 2;
      for (let r = borde; r > borde - hondo; r--) {
        const sale = en(a, r);
        if (!pisable(sale)) continue;
        const pared = [1, 2, 3].map((d) => en(a, r + d)).find((p) => bloqueada(estado, p.x, p.y)) ?? sale;
        lista.push({ a, ...pared, sale, vista: false });
        break;
      }
    }
    return lista;
  };
  let libres = buscar(M.pegada);
  if (libres.length < M.cuantas) libres = buscar(borde * 0.4); // un mundo sin llegada a la pared: lo más afuera que haya
  const giro = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  estado.madrigueras = [];
  for (let k = 0; k < M.cuantas && libres.length; k++) {
    const elegida = k ? libres.reduce((mejor, c) => (Math.min(...estado.madrigueras.map((m) => giro(m.a, c.a))) > Math.min(...estado.madrigueras.map((m) => giro(m.a, mejor.a))) ? c : mejor))
      : libres[entero(estado, 0, libres.length - 1)];
    estado.madrigueras.push(elegida);
    libres = libres.filter((c) => c !== elegida);
  }
}

/**
 * ¿La toca una luz que se puede sacar? Lo que construiste, o el héroe al pasar. La de una hoguera no cuenta: arde para siempre, y una cueva
 * que quedara dentro de su luz no se podría callar nunca.
 */
function alumbrada(estado, m) {
  const { x, y } = salida(m);
  if (!iluminada(estado, x, y)) return false;
  if (!estado.luzBase[indice(estado, x, y)]) return true; // solo la luz del héroe
  return fuentesDeLuz(estado).some((c) => c.tipo !== 'hoguera' && (c.x - x) ** 2 + (c.y - y) ** 2 <= radioLuz(estado, c.tipo) ** 2);
}

/** Las que tu luz está tocando ahora. */
export const madriguerasDespiertas = (estado) => (hay(estado) && !estado.amanecio ? (estado.madrigueras ?? []).filter((m) => alumbrada(estado, m)) : []);

export function pasoMadrigueras(estado, eventos) {
  if (!hay(estado)) return;
  // También en las partidas de antes de que existieran, y en las que traían las cinco de antes, sueltas por el campo: pasan a ser las dos de la pared.
  if (!estado.madrigueras || estado.madrigueras.length > M.cuantas || estado.madrigueras.some((m) => !m.sale)) crearMadrigueras(estado);
  const despiertas = madriguerasDespiertas(estado);
  for (const m of despiertas) if (!m.vista) { m.vista = true; eventos.push({ tipo: 'madriguera', x: m.x, y: m.y }); }
  if (!despiertas.length || estado.calma) { delete estado.saleDeMadriguera; return; }
  estado.saleDeMadriguera ??= estado.tiempo + espera(estado);
  let suyos = estado.enemigos.reduce((n, e) => n + (e.deMadriguera ? 1 : 0), 0);
  // De a pocos por paso, y hasta un tope de vivos: más que eso no suma pelea, solo enlentece.
  for (let k = 0; k < M.porPaso && estado.tiempo >= estado.saleDeMadriguera && suyos < M.tope; k++, suyos++) {
    estado.saleDeMadriguera += espera(estado) * (0.5 + azar(estado));
    const m = despiertas[entero(estado, 0, despiertas.length - 1)];
    const { x, y } = salida(m);
    crearEnemigo(estado, sortearEnemigo(estado, x, y), x, y, nivelEn(estado, x, y)).deMadriguera = true;
  }
  if (estado.saleDeMadriguera < estado.tiempo) estado.saleDeMadriguera = estado.tiempo; // lo que no salió no se junta para después
}
