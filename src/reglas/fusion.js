// La fusión, solo en Brutal: dos piezas iguales (misma ranura, misma arma, misma magia) hacen una más fuerte, hasta +5.
import { FUSION as F } from '../datos.js';
import { cambiarEquipo, dadoPorFusion, esMagica, magiaDe, nombrePieza, valorPieza, vivo } from './heroe.js';

export const seFusiona = (estado) => estado.dificultad === F.en;
export const costoFusion = (pieza) => Object.fromEntries(Object.entries(F.costo).map(([r, n]) => [r, n * ((pieza.fusion ?? 0) + 1)]));
/** La pieza en `donde`: su lugar en la mochila, o la ranura si la lleva puesta. */
export const piezaEn = (h, donde) => h?.mochila[donde] ?? h?.piezas[donde];

const clase = (p) => p.clase ?? 'espada';
const iguales = (a, b) => a.ranura === b.ranura && clase(a) === clase(b) && magiaDe(a) === magiaDe(b);

/**
 * La pieza de la mochila que se gastaría para subir esta: la que menos vale de las iguales. Nunca una bloqueada o imbuida, ni una más
 * fusionada que ella, ni una del dragón para subir otra que no lo es. Null si no hay.
 */
export function parejaDe(h, pieza) {
  const sirven = h.mochila.filter((p) => p !== pieza && !p.fija && !p.veta && iguales(p, pieza) && (p.fusion ?? 0) <= (pieza.fusion ?? 0) && (!esMagica(p) || esMagica(pieza)));
  return sirven.reduce((peor, p) => (!peor || valorPieza(p) < valorPieza(peor) ? p : peor), null);
}

/** Por qué no se puede fusionar esa pieza, o null si se puede. */
export function trabaFusion(estado, pieza) {
  const h = vivo(estado);
  if (!seFusiona(estado)) return 'Las piezas se fusionan solo en Brutal';
  if (!h) return 'Tu héroe está caído';
  if (!pieza) return 'Esa pieza ya no está';
  if ((pieza.fusion ?? 0) >= dadoPorFusion(pieza).length) return 'Ya está en su máximo';
  if (!parejaDe(h, pieza)) return 'Te falta otra igual en la mochila, sin bloquear';
  if (Object.entries(costoFusion(pieza)).some(([r, n]) => estado.recursos[r] < n)) return 'No te alcanzan los materiales';
  return null;
}

/** Sube la pieza de `donde` gastando su pareja. Conserva sus habilidades y se queda con el mejor nivel de las dos. */
export function fusionar(estado, donde) {
  const h = estado.heroe;
  const pieza = piezaEn(h, donde);
  const motivo = trabaFusion(estado, pieza);
  if (motivo) return { ok: false, motivo };
  const pareja = parejaDe(h, pieza);
  for (const [r, n] of Object.entries(costoFusion(pieza))) estado.recursos[r] -= n;
  h.mochila = h.mochila.filter((p) => p !== pareja);
  cambiarEquipo(h, () => { pieza.fusion = (pieza.fusion ?? 0) + 1; pieza.grado = Math.max(pieza.grado, pareja.grado); });
  return { ok: true, pieza, texto: nombrePieza(pieza) };
}
