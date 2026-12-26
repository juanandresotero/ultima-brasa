// Construir lleva tiempo: de 1 a 10 segundos, según lo que cuesta. Mientras tanto la construcción ya ocupa su lugar y se la puede
// romper, pero todavía no hace nada: no dispara, no alumbra, no saca recursos ni refuerza. Su vida crece con la obra.
import { CONSTRUCCIONES, OBRA } from '../datos.js';
import { atributos } from './atributos.js';
import { daLuz, iluminar } from './luz.js';

/** Cuántos segundos lleva levantar una de ese tipo. */
export function tiempoObra(tipo) {
  const vale = Object.entries(CONSTRUCCIONES[tipo].costo).reduce((t, [r, n]) => t + n * OBRA.vale[r], 0);
  return Math.max(OBRA.minimo, Math.min(OBRA.maximo, Math.round(vale / OBRA.porSegundo)));
}

/** Pone en obra lo recién construido. `alumbra`: reemplaza a otra luz en su mismo lugar, que no se apaga mientras tanto. */
export function empezarObra(estado, c, alumbra = false) {
  const dura = tiempoObra(c.tipo);
  c.obra = { desde: estado.tiempo, hasta: estado.tiempo + dura, alumbra };
  c.vida = atributos(c).vidaMax * OBRA.vida;
  c.escudo = 0;
  estado.versionMapa++;
  if (CONSTRUCCIONES[c.tipo].luz) iluminar(estado);
}

/** De 0 a 1, cuánto lleva la obra. Lo que ya está terminado da 1. */
export const avanceObra = (estado, c) => (c.obra ? Math.max(0, Math.min(1, (estado.tiempo - c.obra.desde) / (c.obra.hasta - c.obra.desde))) : 1);
export const faltaObra = (estado, c) => (c.obra ? Math.max(0, c.obra.hasta - estado.tiempo) : 0);

/** Adelanta la obra. Lo que le hayan pegado mientras tanto no se recupera solo. */
export function pasoObra(estado, c, dt, eventos) {
  const { vidaMax } = atributos(c);
  c.vida = Math.min(vidaMax, c.vida + (vidaMax * (1 - OBRA.vida) * dt) / (c.obra.hasta - c.obra.desde));
  if (estado.tiempo < c.obra.hasta - 1e-6) return;
  if (c.ultimoGolpe < c.obra.desde) c.vida = vidaMax; // nadie la tocó: queda entera, sin restos de redondeo
  const encendia = daLuz(c);
  delete c.obra;
  estado.versionMapa++; // las zonas y los caminos se recalculan con lo que ahora ya funciona
  if (daLuz(c) && !encendia) iluminar(estado);
  eventos.push({ tipo: 'obraLista', que: c.tipo, id: c.id, x: c.x, y: c.y });
}
