// El cofre de la base, del acto dos en adelante: lo que se guarda ahí no ocupa la mochila, no se pierde si el héroe cae y pasa de un acto al otro.
// Por dentro es otra mochila (mochila.js), en `heroe.cofre`. Solo se usa con el héroe cerca del Núcleo.
import { COFRE } from '../datos-imbuir.js';
import { distancia } from './estado.js';
import { nombrePieza, seImbuye, vivo } from './heroe.js';
import { meter, ordenarMochila, ubicar } from './mochila.js';

export const hayCofre = seImbuye;
/** Lo que hay adentro. Uno que nunca se usó está vacío. */
export const cofreDe = (h) => h.cofre ?? { mochila: [], hileras: COFRE.hileras };

/** Por qué no se puede usar ahora, o null si se puede. */
export function trabaCofre(estado) {
  const h = vivo(estado);
  if (!h) return 'Tu héroe está caído';
  if (estado.huella) return 'El cofre quedó en tu base: salí de la cueva';
  if (!hayCofre(estado)) return 'El cofre se abre en el acto dos';
  return distancia(h, estado.nucleo) > COFRE.lejos ? `El cofre está junto al Núcleo: acercate a ${COFRE.lejos} casillas` : null;
}

/** Pasa una pieza de un lado al otro. Si no entra ni ordenando, no se mueve. */
function pasar(estado, de, a, indice, destino, lleno) {
  const motivo = trabaCofre(estado);
  const pieza = de.mochila[indice];
  if (motivo || !pieza) return { ok: false, motivo: motivo ?? 'Esa pieza ya no está' };
  const antes = pieza.en;
  delete pieza.en;
  if (!meter(a, pieza) && !(ordenarMochila(a) && meter(a, pieza))) { pieza.en = antes; return { ok: false, motivo: lleno }; }
  de.mochila.splice(indice, 1);
  return { ok: true, texto: `${nombrePieza(pieza)}, ${destino}` };
}

export function guardarEnCofre(estado, { indice }) {
  const h = estado.heroe;
  if (!h) return { ok: false, motivo: 'En este modo no hay héroe' };
  const cofre = cofreDe(h);
  const r = pasar(estado, h, cofre, indice, 'en el cofre', 'No entra en el cofre: sacá algo primero');
  if (r.ok) h.cofre = cofre;
  return r;
}

export const sacarDelCofre = (estado, { indice }) => (estado.heroe ? pasar(estado, cofreDe(estado.heroe), estado.heroe, indice, 'en la mochila', 'No entra en la mochila: hacele lugar primero') : { ok: false, motivo: 'En este modo no hay héroe' });

/** Con x e y, mueve una pieza adentro del cofre; sin ellas, lo ordena todo. */
export function acomodarCofre(estado, { indice, x, y }) {
  const motivo = trabaCofre(estado);
  if (motivo) return { ok: false, motivo };
  const cofre = cofreDe(estado.heroe);
  if (x === undefined) return ordenarMochila(cofre) ? { ok: true } : { ok: false, motivo: 'Así como está es como más entra' };
  const pieza = cofre.mochila[indice];
  return pieza && ubicar(cofre, pieza, [x, y]) ? { ok: true } : { ok: false, motivo: 'Ahí no entra' };
}
