// Después de vencer a Ella: vuelve el sol y se puede seguir en el mismo mundo, ya sin oscuridad.
import { abrirSalida } from './episodio2.js';
import { iluminar } from './luz.js';
import { misionesDe } from './misiones.js';

export const gano = (estado) => estado.modo === 'expansion' && estado.fase === 'victoria';

export function amanecer(estado) {
  Object.assign(estado, { fase: 'expansion', amanecio: true, mision: misionesDe(estado).length + 1, balas: null, enemigos: [], proximoSuelto: Infinity });
  for (const n of estado.nidos) Object.assign(n, { despierto: true, oscuroDesde: null });
  estado.versionMapa++;
  iluminar(estado);
  loDeDespues(estado);
}

/** El portal al episodio 2. Se puede volver a llamar: a las partidas ganadas antes de que existiera se lo agrega. */
export function loDeDespues(estado) {
  if (estado.amanecio && estado.episodio !== 3) abrirSalida(estado); // después del último acto no hay adónde ir
}
