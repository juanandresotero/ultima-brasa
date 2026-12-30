// El acto tres, "La Noche Primera": cómo se llega y con qué. El mapa está en islas.js y los pozos, en pozos.js.
import { ISLAS } from '../datos.js';
import { desempacar } from './actos.js';
import { llegar } from './episodio2.js';
import { crearEstado } from './estado.js';
import { abrirTodo } from './desbloqueo.js';

/** Las islas, con el héroe y lo suyo tal como salió de la cárcel (el `bagaje` de actos.js). La base se empieza de cero. */
export function cruzarALaNoche(bagaje, semilla, { dificultad, laberintos, experiencia, equipo }) {
  const estado = crearEstado(semilla, 'expansion', { dificultad, tamanio: 'grande', laberintos, experiencia, equipo, episodio: 3 });
  estado.recursos = { ...estado.recursos, ...ISLAS.recursos };
  abrirTodo(estado); // todo lo que lleva, abierto: acá el Núcleo no se aviva
  const { heroe, pelaje } = bagaje;
  desempacar(estado, bagaje);
  estado.mascota.pelaje = pelaje;
  estado.equipaje = bagaje; // para volver a intentarlo tal como llegó
  return llegar(estado, heroe);
}
