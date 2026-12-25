// El episodio 2, "El final de la oscuridad": cómo se llega y con qué. El mapa está en camino.js.
import { CONSTRUCCIONES, EPISODIO2 as E, EXPERIENCIA, FINAL, habilidadesTipo, HEROE, RASGOS } from '../datos.js';
import { recalcular } from './arbol.js';
import { atributos } from './atributos.js';
import { crearEstado, crearProgreso, distancia, ritmoExpansion } from './estado.js';
import { alLado } from './final.js';
import { atributosHeroe, vivo } from './heroe.js';
import { iluminar } from './luz.js';

/** Se abre al volver el sol, cerca del héroe. En el episodio 2 ya no hay otro. */
export function abrirSalida(estado) {
  if (estado.episodio !== 2) estado.salida ??= { ...alLado(estado, { x: Math.round(estado.heroe.x), y: Math.round(estado.heroe.y) }, 4), lista: true };
}

/** Avisa una vez cada vez que el héroe llega hasta el portal; para que avise de nuevo tiene que alejarse. */
export function pasoSalida(estado, eventos) {
  const { salida } = estado;
  const h = salida && vivo(estado);
  if (!h) return;
  const d = distancia(h, salida);
  if (d > 4) salida.lista = true;
  if (!salida.lista || d > FINAL.toca) return;
  salida.lista = false;
  eventos.push({ tipo: 'salida', x: salida.x, y: salida.y });
}

/** El camino nuevo. Vienen el héroe con su equipo y sus poderes, Ascua, el árbol y lo que aprendieron las construcciones; la base se empieza de cero. */
export function cruzarAlFinal(viejo, semilla) {
  const estado = crear(semilla, viejo);
  estado.arbol = { ...viejo.arbol };
  for (const [tipo, p] of Object.entries(viejo.progresos)) if (tipo !== 'hoguera' && tipo !== 'santuario') estado.progresos[tipo] = { ...structuredClone({ ...p, bonos: null }), bonos: estado.bonos };
  const { nivel, puntos, piezas, mochila, brasas, logros, alas, traje } = structuredClone({ ...viejo.heroe, bonos: null });
  return llegar(estado, { nivel, puntos, piezas, mochila, brasas, logros, alas, traje });
}

/** Lo mismo desde el menú, para quien ya ganó: un héroe como el que termina el episodio 1. */
export function empezarAlFinal(semilla, opciones) {
  const { nivel, grado, brasas, obras } = E.veterano;
  const estado = crear(semilla, opciones);
  for (const tipo of estado.equipo) estado.progresos[tipo] = { ...crearProgreso(estado.bonos, { compartido: true, ...ritmoExpansion(tipo) }), nivel: obras, pendientes: habilidadesTipo(tipo) ? EXPERIENCIA.nivelesHabilidad.filter((n) => n <= obras) : [] };
  estado.recursos.cristal += E.veterano.cristal;
  const piezas = Object.fromEntries(Object.keys(HEROE.piezas).map((ranura) => [ranura, { ranura, grado, rasgo: Object.keys(RASGOS[ranura])[0], ...(ranura === 'arma' && { clase: 'espada' }) }]));
  return llegar(estado, { nivel, puntos: 0, piezas, mochila: [], brasas, logros: 0, alas: false });
}

function crear(semilla, { dificultad, equipo }) {
  const estado = crearEstado(semilla, 'expansion', { dificultad, tamanio: 'grande', equipo, episodio: 2 });
  estado.recursos = { ...estado.recursos, ...E.recursos };
  estado.abiertas = estado.equipo.filter((t) => CONSTRUCCIONES[t].torre);
  return estado;
}

function llegar(estado, heroe) {
  const { nucleo } = estado;
  recalcular(estado);
  nucleo.vida = atributos(nucleo).vidaMax;
  const lugar = alLado(estado, nucleo, 2);
  Object.assign(estado.heroe, heroe, { cautivo: false, ...lugar, antesX: lugar.x, antesY: lugar.y });
  const a = atributosHeroe(estado.heroe);
  Object.assign(estado.heroe, { vida: a.vidaMax, ki: a.kiMax });
  const cerca = alLado(estado, lugar);
  Object.assign(estado.mascota, { anunciada: true, libre: true, ...cerca, antesX: cerca.x, antesY: cerca.y });
  // El portal por el que vino queda atrás: con él ya se puede viajar entre luces y ver con los ojos del héroe.
  Object.assign(estado, { portal: { ...estado.lugares.portal, cruzado: true }, mision: 1 });
  iluminar(estado);
  return estado;
}
