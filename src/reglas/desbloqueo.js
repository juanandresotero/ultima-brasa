// En Expansión, parte de lo que llevás empieza con candado: todas las torres menos dos, y los muros, las luces y las minas que se compran.
// Se abren de a una, avivando el Núcleo (nucleo.js). Encender hogueras ya no abre nada.
import { CONSTRUCCIONES, EXPANSION } from '../datos.js';

const esTorre = (tipo) => CONSTRUCCIONES[tipo].familia === 'torre';
/** Lo que puede tener candado: las torres, y los muros, faroles y minas que no vienen de entrada. */
const conCandado = (tipo) => esTorre(tipo) || (['muro', 'farol', 'mina'].includes(CONSTRUCCIONES[tipo].familia) && Boolean(CONSTRUCCIONES[tipo].precio));
const DANIO_PARA_EMPEZAR = 10; // por segundo: con menos que esto, una torre sola no defiende

/** Arrancan abiertas las que no piden hierro y pegan fuerte; después, en el orden del catálogo. */
function enOrden(equipo) {
  const dificil = (t) => {
    const { costo, danio, cadencia, guardia = 1 } = CONSTRUCCIONES[t]; // en el cuartel pegan todos sus guerreros
    return (costo.hierro ? 2 : 0) + (danio * cadencia * guardia < DANIO_PARA_EMPEZAR ? 1 : 0);
  };
  return Object.keys(CONSTRUCCIONES).filter((t) => esTorre(t) && equipo.includes(t)).sort((a, b) => dificil(a) - dificil(b));
}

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
  const torres = enOrden(estado.equipo);
  const ya = torres.filter((t) => estado.abiertas.includes(t)).length;
  // El episodio 2 empieza con el héroe y la base ya hechos: ahí va todo abierto.
  const nuevas = estado.episodio === 2 ? estado.equipo.filter((t) => conCandado(t) && !estado.abiertas.includes(t))
    : torres.filter((t) => !estado.abiertas.includes(t)).slice(0, Math.max(0, EXPANSION.torres.alEmpezar - ya));
  estado.abiertas.push(...nuevas);
  return nuevas;
}

export const trabada = (estado, tipo) => Boolean(estado.abiertas) && conCandado(tipo) && !estado.abiertas.includes(tipo);

/** Lo que lleva en el equipo y todavía tiene candado. */
export const conCandadoAhora = (estado) => estado.equipo.filter((t) => trabada(estado, t));

/** Cómo se abre algo con candado, para contarlo. */
export const cuandoSeAbre = () => 'Tiene candado: se abre avivando el Núcleo';
