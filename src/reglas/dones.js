// Lo comprado en la tienda que no se construye: reliquias que ayudan toda la partida y un comienzo para arrancar.
import { COMIENZOS, HEROE, RASGOS, RELIQUIAS } from '../datos.js';
import { recalcular } from './arbol.js';
import { cambiarVarias } from './atributos.js';
import { iluminar } from './luz.js';

export const sirveEn = (cosa, modo) => (cosa.solo ?? modo) === modo;

/** Deja puestas estas reliquias y ninguna otra. Se puede volver a llamar al continuar una partida. */
export function ponerReliquias(estado, ids) {
  const lista = ids.filter((id) => RELIQUIAS[id] && sirveEn(RELIQUIAS[id], estado.modo));
  if (`${lista}` === `${estado.reliquias ?? []}`) return;
  cambiarVarias(estado.construcciones, () => {
    estado.reliquias = lista;
    recalcular(estado);
  });
  // Al sacarse una que daba vida, nada queda destruido por eso.
  for (const c of estado.construcciones) c.vida = Math.max(1, c.vida);
  estado.versionMapa++;
  iluminar(estado);
}

/** Solo para una partida recién creada. */
export function aplicarComienzo(estado, id) {
  const c = COMIENZOS[id];
  if (!c || !sirveEn(c, estado.modo)) return;
  for (const [r, n] of Object.entries(c.recursos ?? {})) estado.recursos[r] += n;
  estado.fragmentos += c.fragmentos ?? 0;
  for (const ranura of c.piezas ?? []) estado.heroe.piezas[ranura] = { ranura, grado: c.grado, rasgo: Object.keys(RASGOS[ranura])[0] };
  if (c.piezas) estado.heroe.vida = HEROE.vida;
}
