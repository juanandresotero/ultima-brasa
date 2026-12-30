// Las esencias: lo que dejaron las almas que se fueron por miedo. Están repartidas por el mapa, pero solo se ven y se juntan con los ojos del héroe.
// Aparecen al cruzar el portal, y donde se junta una, al rato queda otra en otro lado. Lo que hacen está en prestado.js.
import { ESENCIAS as X, FINAL } from '../datos.js';
import { distancia } from './estado.js';
import { alLado, cruzoPortal, repartir } from './final.js';
import { cuantasEsencias } from './prestado.js';
import { vivo } from './heroe.js';
import { sortearPeso } from './vocacion.js';

const IDS = Object.keys(X.tipos);
/** Qué esencia es: las comunes salen seguido y las raras, casi nunca. */
const sortear = (estado, cuales = IDS) => sortearPeso(estado, cuales, (id) => X.peso[X.tipos[id].rareza]);

/** Lo que ya ocupa un lugar: ahí no puede ir otra. */
const puestos = (estado) => [...estado.esencias, ...(estado.cofres ?? []), ...(estado.lagrimas ?? [])];

function sembrar(estado, cuantas) {
  const lugares = repartir(estado, cuantas, X.lejos, X.separadas, puestos(estado));
  estado.esencias.push(...lugares.map((l) => ({ ...l, que: sortear(estado) })));
}

function cercaDelPortal(estado, lejos) {
  const lugares = [0, 1, 2, 3].map((mas) => alLado(estado, estado.portal, lejos + mas));
  return lugares.find((l) => puestos(estado).every((o) => distancia(o, l) > 2)) ?? lugares[0];
}

export function pasoEsencias(estado, eventos) {
  if (!cruzoPortal(estado) || estado.amanecio) return;
  const h = vivo(estado);
  if (!estado.esencias) {
    estado.esencias = [];
    // Las dos primeras, a la vista de quien sale del portal: así se descubre sola.
    for (const lejos of X.alSalir) estado.esencias.push({ ...cercaDelPortal(estado, lejos), que: sortear(estado, IDS.filter((id) => X.tipos[id].rareza === 'comun')) });
    sembrar(estado, X.enMapa - X.alSalir.length);
    estado.esenciaEn = estado.tiempo + X.vuelve;
  }
  if (estado.tiempo >= estado.esenciaEn) {
    estado.esenciaEn = estado.tiempo + X.vuelve;
    if (estado.esencias.length < X.enMapa) sembrar(estado, 1);
  }
  if (!h?.primera) return;
  const e = estado.esencias.find((o) => distancia(o, h) <= FINAL.toca);
  if (!e) { h.llenoAvisado = false; return; }
  if (cuantasEsencias(h) >= X.tope) {
    if (!h.llenoAvisado) eventos.push({ tipo: 'esenciasLlenas', x: e.x, y: e.y });
    h.llenoAvisado = true;
    return;
  }
  const primera = !h.esencias; // la primera de todas se explica
  h.esencias = { ...h.esencias, [e.que]: (h.esencias?.[e.que] ?? 0) + 1 };
  estado.esencias = estado.esencias.filter((o) => o !== e);
  eventos.push({ tipo: 'esencia', x: e.x, y: e.y, que: e.que, primera });
}
