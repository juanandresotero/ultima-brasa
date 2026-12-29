// En Expansión, parte de lo que llevás empieza con candado. En las torres el candado es del espacio, no de la torre: van en el orden en que las acomodaste (Mi equipo),
// los dos primeros espacios arrancan abiertos y los demás se abren de a uno, en ese orden, avivando el Núcleo (nucleo.js). Los muros, las luces y las minas que se compran
// tienen cada uno su candado, y se elige cuál abrir. Encender hogueras ya no abre nada.
import { CONSTRUCCIONES, EXPANSION } from '../datos.js';

const esTorre = (tipo) => CONSTRUCCIONES[tipo].familia === 'torre';
/** Lo que puede tener candado: las torres, y los muros, faroles y minas que no vienen de entrada. */
const conCandado = (tipo) => esTorre(tipo) || (['muro', 'farol', 'mina'].includes(CONSTRUCCIONES[tipo].familia) && Boolean(CONSTRUCCIONES[tipo].precio));
const DANIO_PARA_EMPEZAR = 10; // por segundo: con menos que esto, una torre sola no defiende

/** Las torres, en el orden de sus espacios: el del equipo. */
const enOrden = (equipo) => equipo.filter(esTorre);
/** ¿Sirve para empezar? Que no pida hierro (al principio no hay) y que pegue lo suficiente para defender sola. */
function paraEmpezar(t) {
  const { costo, danio, cadencia, guardia = 1 } = CONSTRUCCIONES[t]; // en el cuartel pegan todos sus guerreros
  return !costo.hierro && danio * cadencia * guardia >= DANIO_PARA_EMPEZAR;
}
/** Las que se abren al empezar: las de los primeros espacios. Si ninguna de esas sirve para empezar, la última le deja su lugar a la primera del equipo que sí: sin eso no habría con qué defenderse. */
function lasPrimeras(torres, cuantas) {
  const primeras = torres.slice(0, cuantas);
  const salvadora = torres.find(paraEmpezar);
  if (primeras.length && salvadora && !primeras.some(paraEmpezar)) primeras[primeras.length - 1] = salvadora;
  return primeras;
}

/** Las torres de ese equipo que arrancan abiertas en la aventura. */
export const abrenAlEmpezar = (equipo) => lasPrimeras(enOrden(equipo), EXPANSION.torres.alEmpezar);

/** Deja abiertas las torres del principio. Lo abierto no se vuelve a cerrar. Devuelve las que abrió. */
export function abrirTorres(estado) {
  if (estado.modo !== 'expansion') return [];
  // Partidas de antes de los candados: lo que ya construyó sigue siendo suyo.
  estado.abiertas ??= [...new Set(estado.construcciones.map((c) => c.tipo).filter(esTorre))];
  // Y las de antes de avivar el Núcleo conservan los muros y las luces que llevaban: esos no tenían candado.
  if (!estado.aviva) estado.abiertas.push(...estado.equipo.filter((t) => conCandado(t) && !esTorre(t) && !estado.abiertas.includes(t)));
  // Las minas compradas tienen candado desde la versión 71: en una partida ya empezada siguen abiertas las que llevaba.
  if (!estado.minasConCandado) {
    if (estado.tiempo > 0) estado.abiertas.push(...estado.equipo.filter((t) => CONSTRUCCIONES[t].familia === 'mina' && !estado.abiertas.includes(t)));
    estado.minasConCandado = true;
  }
  // Sin ninguna mina o sin ninguna luz no se puede jugar: si todas las que lleva de una clase tienen candado (dejó la de entrada y lleva solo compradas), la primera arranca abierta.
  for (const familia of ['mina', 'farol']) {
    const suyas = estado.equipo.filter((t) => CONSTRUCCIONES[t].familia === familia);
    if (suyas.length && suyas.every((t) => trabada(estado, t))) estado.abiertas.push(suyas[0]);
  }
  const torres = enOrden(estado.equipo);
  const ya = estado.abiertas.filter(esTorre).length; // las que abrió alguna vez, las lleve o no: cambiar el equipo no regala espacios
  // El episodio 2 empieza con el héroe y la base ya hechos: ahí va todo abierto.
  const nuevas = estado.episodio === 2 ? estado.equipo.filter((t) => conCandado(t) && !estado.abiertas.includes(t))
    : ya >= EXPANSION.torres.alEmpezar ? [] : lasPrimeras(torres, EXPANSION.torres.alEmpezar).filter((t) => !estado.abiertas.includes(t)).slice(0, EXPANSION.torres.alEmpezar - ya);
  estado.abiertas.push(...nuevas);
  return nuevas;
}

export const trabada = (estado, tipo) => Boolean(estado.abiertas) && conCandado(tipo) && !estado.abiertas.includes(tipo);

/** Lo que lleva en el equipo y todavía tiene candado. */
export const conCandadoAhora = (estado) => estado.equipo.filter((t) => trabada(estado, t));
/** Lo que se puede abrir ahora: de las torres, solo la del próximo espacio; de lo demás, cualquiera. */
export function porAbrir(estado) {
  const cerradas = conCandadoAhora(estado);
  const proxima = cerradas.find(esTorre);
  return cerradas.filter((t) => !esTorre(t) || t === proxima);
}

/** Cómo se abre algo con candado, para contarlo. */
export const cuandoSeAbre = (estado, tipo) => (estado && tipo && esTorre(tipo) ? `Espacio ${enOrden(estado.equipo).indexOf(tipo) + 1}, con candado: los espacios se abren de a uno, en orden, avivando el Núcleo` : 'Tiene candado: se abre avivando el Núcleo');
