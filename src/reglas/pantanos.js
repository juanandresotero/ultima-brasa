// Los pantanos: donde la sombra dura, se condensa en charcos de oscuridad con manos de gente atrapada. Al héroe que los pisa lo frenan mucho.
// La luz de lo que construís los seca: alumbrado, un pantano no está. Volando se pasan por arriba. A los monstruos no les hacen nada.
import { PANTANOS as P } from '../datos.js';
import { azar } from './azar.js';
import { bloqueada, distancia } from './estado.js';
import { radioMundo } from './mundo.js';

const hay = (estado) => estado.modo === 'expansion' && !estado.huella && !estado.recorrido; // en el mundo abierto: no en las cuevas ni en el camino del segundo mundo
const libre = (estado, { x, y }) => !bloqueada(estado, Math.round(x), Math.round(y));
const decima = (n) => Math.round(n * 10) / 10;

/** Los reparte por lo oscuro, lejos del Núcleo y sin tapar lo que hay que alcanzar. Cada uno es una mancha grande con otras más chicas pegadas. */
export function crearPantanos(estado) {
  const suerte = { rng: (estado.semilla ^ 0x9a47) | 0 }; // su propio azar: no cambia nada más de la partida
  const entre = (a, b) => a + azar(suerte) * (b - a);
  const cuidar = [...(estado.hogueras ?? []), ...(estado.madrigueras ?? []), estado.piedra, estado.cueva, estado.portal, estado.heroe].filter((p) => p?.x !== undefined);
  const [cerca, borde, cuantos] = [P.desde * estado.escala, radioMundo(estado) - 2, Math.round(P.cuantos * estado.escala ** 2)];
  const sirve = (m) => libre(estado, m) && !cuidar.some((p) => distancia(p, m) < P.lejos);
  const centros = [];
  estado.pantanos = [];
  for (let i = 0; centros.length < cuantos && i < cuantos * 40; i++) {
    const [a, r] = [entre(0, Math.PI * 2), Math.sqrt(entre(cerca ** 2, borde ** 2))];
    const centro = { x: decima(estado.nucleo.x + Math.cos(a) * r), y: decima(estado.nucleo.y + Math.sin(a) * r), r: decima(entre(...P.radio)) };
    if (!sirve(centro) || centros.some((c) => distancia(c, centro) < P.aparte)) continue;
    centros.push(centro);
    estado.pantanos.push(centro);
    for (let k = Math.round(entre(...P.mas)); k > 0; k--) {
      const [b, d] = [entre(0, Math.PI * 2), centro.r * entre(0.7, 1.15)];
      const otra = { x: decima(centro.x + Math.cos(b) * d), y: decima(centro.y + Math.sin(b) * d), r: decima(centro.r * entre(0.55, 0.85)) };
      if (sirve(otra)) estado.pantanos.push(otra);
    }
  }
}

/** Con luz encima (o con sol) se secó: ni frena ni se ve. */
export const seco = (estado, m) => Boolean(estado.amanecio || estado.luzBase[Math.round(m.y) * estado.lado + Math.round(m.x)]);
/** La mancha que hay en ese punto, si hay una y no está seca. */
export const pantanoEn = (estado, p) => (hay(estado) ? (estado.pantanos ?? []).find((m) => distancia(m, p) <= m.r && !seco(estado, m)) : undefined);

/** Anota si el héroe está metido en uno (`h.pantano`: heroe.js lo frena) y avisa cuando entra. */
export function pasoPantanos(estado, eventos) {
  const h = estado.heroe;
  if (!hay(estado) || !h) return;
  if (!estado.pantanos) crearPantanos(estado); // también en las partidas de antes de que existieran
  const estaba = h.pantano;
  h.pantano = !h.cautivo && !h.muertoHasta && !h.volando && Boolean(pantanoEn(estado, h));
  if (h.pantano && !estaba) eventos.push({ tipo: 'pantano', x: h.x, y: h.y, primera: !estado.pantanoVisto });
  if (h.pantano) estado.pantanoVisto = true;
}
