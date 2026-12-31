// Lo comprado en la tienda que no se construye: reliquias, mutaciones de las torres y un comienzo para arrancar.
import { COMIENZOS, HEROE, LEGADO, MUTACIONES, RAREZAS, RASGOS, RELIQUIAS } from '../datos.js';
import { recalcular } from './arbol.js';
import { cambiarVarias } from './atributos.js';
import { sembrarMeteoritos } from './expansion.js';
import { atributosHeroe } from './heroe.js';
import { iluminar } from './luz.js';

export const sirveEn = (cosa, modo) => (cosa.solo ?? modo) === modo;

/** Deja puestas estas reliquias y ninguna otra. Se puede volver a llamar al continuar una partida. */
export function ponerReliquias(estado, ids) {
  const lista = ids.filter((id) => RELIQUIAS[id] && sirveEn(RELIQUIAS[id], estado.modo));
  if (`${lista}` === `${estado.reliquias ?? []}`) return;
  cambiarBonos(estado, () => { estado.reliquias = lista; });
  estado.versionMapa++;
  iluminar(estado);
}

/** En qué grado va cada torre, { tipo: 1 a 5 }, y cuáles despertaron su mutación. Valen para las que ya están y las que se construyan. */
export function ponerMutaciones(estado, niveles, raras = []) {
  cambiarBonos(estado, () => { estado.mutaciones = Object.fromEntries(Object.entries(niveles).filter(([t]) => MUTACIONES[t])); estado.raras = raras.filter((t) => RAREZAS[t]); });
}

/** Los grados de lo que el héroe tiene para siempre: { filo, coraza, sello, bomba }, y de cuáles despertó la pasiva. Si estaba entero, sigue entero. */
export function ponerLegado(estado, grados, pasivas = []) {
  const h = estado.heroe;
  const parte = h && h.vida / atributosHeroe(h).vidaMax;
  cambiarBonos(estado, () => { estado.legado = Object.fromEntries(Object.entries(grados).filter(([id, n]) => LEGADO[id] && n)); estado.pasivas = pasivas.filter((id) => LEGADO[id]); });
  if (!h) return;
  const { vidaMax, kiMax } = atributosHeroe(h);
  h.vida = vidaMax * parte;
  h.ki = Math.min(h.ki, kiMax);
}

function cambiarBonos(estado, cambio) {
  cambiarVarias(estado.construcciones, () => {
    cambio();
    recalcular(estado);
  });
  // Al sacarse algo que daba vida, nada queda destruido por eso.
  for (const c of estado.construcciones) c.vida = Math.max(1, c.vida);
}

/** Solo para una partida recién creada. */
export function aplicarComienzo(estado, id) {
  const c = COMIENZOS[id];
  if (!c || !sirveEn(c, estado.modo)) return;
  for (const [r, n] of Object.entries(c.recursos ?? {})) estado.recursos[r] += n;
  if (c.meteoritos) sembrarMeteoritos(estado, c.meteoritos);
  for (const ranura of c.piezas ?? []) estado.heroe.piezas[ranura] = { ranura, grado: c.grado, rasgo: Object.keys(RASGOS[ranura])[0] };
  if (c.piezas) estado.heroe.vida = atributosHeroe(estado.heroe).vidaMax; // con la coraza puesta, arranca con la vida llena
}
