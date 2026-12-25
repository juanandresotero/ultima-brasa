// Después de vencer a Ella: vuelve el sol y se puede seguir en el mismo mundo, ya sin oscuridad.
import { MISIONES } from '../datos.js';
import { iluminar } from './luz.js';

export const gano = (estado) => estado.modo === 'expansion' && estado.fase === 'victoria';

export function amanecer(estado) {
  Object.assign(estado, { fase: 'expansion', amanecio: true, mision: MISIONES.length + 1, balas: null, enemigos: [], proximoSuelto: Infinity });
  for (const n of estado.nidos) Object.assign(n, { despierto: true, oscuroDesde: null });
  estado.versionMapa++;
  iluminar(estado);
}
