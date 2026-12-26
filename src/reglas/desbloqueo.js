// En Expansión las torres que llevás empiezan trabadas, salvo dos: cada hoguera que se enciende abre otras.
import { CONSTRUCCIONES, EXPANSION } from '../datos.js';

const esTorre = (tipo) => CONSTRUCCIONES[tipo].familia === 'torre';
const DANIO_PARA_EMPEZAR = 10; // por segundo: con menos que esto, una torre sola no defiende

/** Se abren primero las que no piden hierro y pegan fuerte; después, en el orden del catálogo. */
function enOrden(equipo) {
  const dificil = (t) => {
    const { costo, danio, cadencia, guardia = 1 } = CONSTRUCCIONES[t]; // en el cuartel pegan todos sus guerreros
    return (costo.hierro ? 2 : 0) + (danio * cadencia * guardia < DANIO_PARA_EMPEZAR ? 1 : 0);
  };
  return Object.keys(CONSTRUCCIONES).filter((t) => esTorre(t) && equipo.includes(t)).sort((a, b) => dificil(a) - dificil(b));
}

/** Cuántas tienen que estar abiertas con `prendidas` hogueras. Con la anteúltima ya están todas. */
function cuantas(estado, total, prendidas) {
  const { alEmpezar } = EXPANSION.torres;
  const parte = Math.min(1, prendidas / Math.max(1, estado.hogueras.length - 1));
  return alEmpezar + Math.ceil(Math.max(0, total - alEmpezar) * parte);
}

const prendidas = (estado) => estado.hogueras.filter((h) => h.encendidaEn !== undefined).length;

/** Las que se sumarían con esa cantidad de hogueras. */
function porAbrir(estado, hogueras) {
  const torres = enOrden(estado.equipo);
  const trabadas = torres.filter((t) => !estado.abiertas.includes(t));
  return trabadas.slice(0, Math.max(0, cuantas(estado, torres.length, hogueras) - (torres.length - trabadas.length)));
}

/** Abre las que correspondan a las hogueras encendidas hasta ahora. Lo abierto no se vuelve a trabar. Devuelve las nuevas. */
export function abrirTorres(estado) {
  if (estado.modo !== 'expansion') return [];
  // Partidas de antes de que existiera esto: lo que ya construyó sigue siendo suyo.
  estado.abiertas ??= [...new Set(estado.construcciones.map((c) => c.tipo).filter(esTorre))];
  const nuevas = porAbrir(estado, prendidas(estado));
  estado.abiertas.push(...nuevas);
  return nuevas;
}

export const trabada = (estado, tipo) => Boolean(estado.abiertas) && esTorre(tipo) && !estado.abiertas.includes(tipo);

/** Las que abre la próxima hoguera. */
export const proximasTorres = (estado) => (estado.abiertas ? porAbrir(estado, prendidas(estado) + 1) : []);

/** Cuándo se abre una torre trabada, para contarlo. */
export function cuandoSeAbre(estado, tipo) {
  const ya = prendidas(estado);
  let faltan = 1;
  while (faltan < estado.hogueras.length - ya && !porAbrir(estado, ya + faltan).includes(tipo)) faltan++;
  return faltan === 1 ? 'Se desbloquea con la próxima hoguera que enciendas' : `Se desbloquea al encender ${faltan} hogueras más`;
}
