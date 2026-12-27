// "Tu camino": los pasos de cada acto y por cuál va una partida. Lo que falta no se nombra: se sabe que hay más, no qué es.
// Lo muestran el tutorial del menú y el libro de la historia.
import { ACTOS } from './datos-actos.js';
import { CRONICA } from './datos-cronica.js';
import { MISIONES, MISIONES2 } from './datos.js';

// El símbolo de cada misión (vista/simbolos.js) y su nombre corto, para que entre debajo del círculo.
const CORTOS = {
  1: [['heroe', 'Alguien con vida'], ['mascota', 'Su guardiana'], ['hoguera', 'La primera hoguera'], ['piedra', 'La piedra oscura'], ['hoguera', 'Más hogueras'], ['dragon', 'El dragón'], ['hoguera', 'La última hoguera'], ['portal', 'El portal'], ['lagrima', 'Tres lágrimas'], ['ella', 'Ella']],
  2: [['hoguera', 'La primera hoguera'], ['capullo', 'Los atrapados'], ['hoguera', 'La segunda hoguera'], ['espejo', 'Los espejos'], ['hoguera', 'La tercera hoguera'], ['coloso', 'El carcelero'], ['hoguera', 'La cuarta hoguera'], ['celda', 'La celda']],
};
const deMisiones = (acto, misiones) => misiones.map(({ nombre, texto }, i) => ({ que: CORTOS[acto][i][0], corto: CORTOS[acto][i][1], nombre, texto }));
const deNoches = (acto) => ACTOS[acto].noches.map(({ nombre, dice }, i) => ({ que: 'noche', corto: nombre, nombre: `Noche ${i + 1}: ${nombre}`, texto: dice }));
const PASOS = { 1: deMisiones(1, MISIONES), 2: deMisiones(2, MISIONES2), 3: deNoches(3), 4: deNoches(4) };

const actoDe = (estado) => estado.episodio ?? 1;
/** Cuántos pasos de su acto lleva hechos una partida. */
function hechos(estado) {
  const total = PASOS[actoDe(estado)].length;
  if (estado.todo || estado.amanecio || estado.fase === 'victoria') return total;
  return Math.min(total, (ACTOS[actoDe(estado)] ? estado.noche : estado.mision) - 1);
}

/** El camino de un acto: { acto, titulo, van, pasos: [{ que, corto, nombre, texto, como }] }. `como`: 'hecho', 'ahora' o 'falta', y lo que falta viene sin nada que lo delate. */
export function caminoDe(estado, acto = actoDe(estado)) {
  const van = acto < actoDe(estado) ? PASOS[acto].length : hechos(estado);
  const pasos = PASOS[acto].map((p, i) => (i > van ? { como: 'falta' } : { ...p, como: i < van ? 'hecho' : 'ahora' }));
  return { acto, titulo: CRONICA[acto - 1].titulo, van, pasos };
}
/** Los caminos de todos los actos a los que llegó. */
export const caminosDe = (estado) => Array.from({ length: actoDe(estado) }, (_, i) => caminoDe(estado, i + 1));

/** De varias partidas guardadas, la que llegó más lejos en el cuento; si no hay ninguna, una que recién empieza. */
export function laQueLlegoMasLejos(estados) {
  const delCuento = estados.filter((e) => e.modo === 'expansion' || ACTOS[e.episodio]);
  return delCuento.reduce((a, b) => (actoDe(b) - actoDe(a) || hechos(b) - hechos(a)) > 0 ? b : a, { episodio: 1, mision: 1 });
}
