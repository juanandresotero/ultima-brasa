// La llama encapsulada, del acto dos en adelante: con ella, tres residuos de reliquia y el altar, un arma que ya es lo mejor que hay despierta su veta (veta.js).
// Lo que junta va anotado en el héroe (`imbuir`: { residuos, llamas, altar }), que es quien pasa de un acto al otro. El altar puesto es de cada mapa (`estado.altar`).
import { HEROE as H } from '../datos.js';
import { IMBUIR as I, VETAS } from '../datos-imbuir.js';
import { bloqueada, construccionEn, dentro, distancia } from './estado.js';
import { cambiarEquipo, llamaPara, nombrePieza, vivo } from './heroe.js';
import { piezaEn } from './fusion.js';
import { vetaDeArma } from './veta.js';

/** Las armas que pueden recibir la llama, lleve o no lo que falta: [{ pieza, donde }]. Primero la que tiene en la mano. */
export const armasParaImbuir = (h) => [{ pieza: h.piezas.arma, donde: 'arma' }, ...h.mochila.map((pieza, donde) => ({ pieza, donde }))].filter(({ pieza }) => llamaPara(pieza));
export const alMaximo = (pieza) => (pieza.veta ?? 0) >= I.parte.length;

/** Por qué no se puede imbuir esa pieza, o null si se puede. */
export function trabaImbuir(estado, pieza) {
  const h = vivo(estado);
  const tiene = h?.imbuir ?? {};
  if (!h) return 'Tu héroe está caído';
  if (!estado.altar) return 'Primero poné el altar';
  if (!pieza) return 'Esa arma ya no está';
  if (!llamaPara(pieza)) return `Tiene que ser un arma de nivel ${H.grados.length} y reliquia ancestral`;
  if (alMaximo(pieza)) return 'Su veta ya está al máximo';
  if (!tiene.llamas) return 'Te falta una llama encapsulada';
  if ((tiene.residuos ?? 0) < I.residuos) return `Te faltan residuos: se necesitan ${I.residuos}`;
  return null;
}

/** Gasta la llama y los residuos, y despierta la veta de esa arma o la hace crecer. */
export function imbuir(estado, donde) {
  const h = estado.heroe;
  const pieza = piezaEn(h, donde);
  const motivo = trabaImbuir(estado, pieza);
  if (motivo) return { ok: false, motivo };
  h.imbuir.llamas--;
  h.imbuir.residuos -= I.residuos;
  cambiarEquipo(h, () => { pieza.veta = (pieza.veta ?? 0) + 1; });
  return { ok: true, pieza, texto: `${nombrePieza(pieza)}: ${VETAS[vetaDeArma(pieza)].nombre}, veta ${pieza.veta} de ${I.parte.length}` };
}

/** Por qué no se puede poner el altar ahí, o null si se puede. */
export function trabaAltar(estado, { x, y }) {
  if (!estado.heroe?.imbuir?.altar) return 'Todavía no tenés el altar';
  if (!dentro(estado, x, y)) return 'Está fuera del mapa';
  if (distancia({ x, y }, estado.nucleo) > I.lejos) return `Tiene que quedar a ${I.lejos} casillas del Núcleo como mucho`;
  if (distancia({ x, y }, estado.nucleo) < I.cerca) return 'Muy pegado al Núcleo: dejale un poco de lugar';
  const ocupada = bloqueada(estado, x, y) || construccionEn(estado, x, y) || [...(estado.hogueras ?? []), ...(estado.espejos ?? []), estado.portal, estado.salida, estado.cueva].some((o) => o && o.x === x && o.y === y);
  return ocupada ? 'Ahí no entra: buscá una casilla libre' : null;
}

/** Lo pone o, si ya estaba puesto, lo cambia de lugar. */
export function ponerAltar(estado, { x, y }) {
  const motivo = trabaAltar(estado, { x, y });
  if (motivo) return { ok: false, motivo };
  estado.altar = { x, y };
  return { ok: true };
}
