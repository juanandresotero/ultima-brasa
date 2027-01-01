// La Forja: con la madera, la piedra y el hierro que sobran se hacen piezas para el héroe. Se elige qué pieza; la magia la pone la suerte.
// Está cerrada hasta que el héroe se pone su primera pieza del nivel más alto.
import { FORJA as F, HEROE } from '../datos.js';
import { crearPieza, entregarPieza, forjaAbierta, vivo } from './heroe.js';
import { entraEnMochila } from './mochila.js';

/** De qué nivel sale una pieza ahora: uno más por cada hoguera encendida. */
export const nivelForja = (estado) => Math.min(F.tope, F.base + (estado.modo === 'expansion' ? estado.hogueras.filter((h) => h.encendida).length : estado.heroe?.brasas ?? 0));
export const costoForja = (estado) => Object.fromEntries(Object.entries(F.costo).map(([r, n]) => [r, n * nivelForja(estado)]));

/** Por qué no se puede forjar esa pieza, o null si se puede. */
export function trabaForja(estado, ranura) {
  const h = vivo(estado);
  if (!estado.heroe) return 'En este modo no hay héroe';
  if (!h) return estado.heroe.cautivo ? 'Todavía no encontraste al héroe' : 'Tu héroe está caído';
  if (!forjaAbierta(h)) return `La Forja se abre cuando se pone su primera pieza de nivel ${HEROE.grados.length}`;
  if (!HEROE.piezas[ranura]) return 'Eso no se puede forjar';
  if (h.piezas[ranura] && !entraEnMochila(h, { ranura })) return 'La mochila está llena: ordenala o rompé algo primero';
  if (Object.entries(costoForja(estado)).some(([r, n]) => estado.recursos[r] < n)) return 'No te alcanzan los materiales';
  return null;
}

export function forjar(estado, ranura) {
  const motivo = trabaForja(estado, ranura);
  if (motivo) return { ok: false, motivo };
  for (const [r, n] of Object.entries(costoForja(estado))) estado.recursos[r] -= n;
  const pieza = crearPieza(estado, estado.nucleo, { ranura, minimo: nivelForja(estado), suerte: F.suerte });
  return { ok: true, pieza, texto: entregarPieza(estado, pieza) };
}
