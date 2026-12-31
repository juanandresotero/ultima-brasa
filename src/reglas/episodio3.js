// El acto tres, "La Noche Primera", el último: cómo se llega y con qué. El mapa está en islas.js; los pozos, en pozos.js; y el final, en dueno.js.
import { ISLAS } from '../datos.js';
import { desempacar, equipaje } from './actos.js';
import { abrirPuerta } from './camino.js';
import { abrirTodo } from './desbloqueo.js';
import { llamarAlDueno } from './dueno.js';
import { cruzarAlFinal, llegar } from './episodio2.js';
import { agregarConstruccion, crearEstado } from './estado.js';
import { iluminar } from './luz.js';

/** Las islas, con el héroe y lo suyo tal como salió de la cárcel (el `bagaje` de actos.js). La base se empieza de cero. */
export function cruzarALaNoche(bagaje, semilla, { dificultad, laberintos, experiencia, equipo }) {
  const estado = crearEstado(semilla, 'expansion', { dificultad, tamanio: 'grande', laberintos, experiencia, equipo, episodio: 3 });
  estado.recursos = { ...estado.recursos, ...ISLAS.recursos };
  abrirTodo(estado); // todo lo que lleva, abierto: acá el Núcleo no se aviva
  desempacar(estado, bagaje);
  estado.equipaje = bagaje; // para volver a intentarlo tal como llegó
  return llegar(estado, {}); // el héroe ya viene desempacado, con copias propias: el bagaje no se toca
}

/** Sella el pozo número `k` sin pelear y tiende su puente. */
export function sellarPozo(estado, k) {
  const h = estado.hogueras[k];
  h.oleadas = { tanda: ISLAS.pozo.tandas[k], vencida: true };
  agregarConstruccion(estado, 'hoguera', h.x, h.y);
  Object.assign(h, { encendida: true, encendidaEn: estado.tiempo });
  abrirPuerta(estado, k, []);
}

/** Las islas con los pozos ya sellados y el Dueño por venir, con tiempo para armarse. */
export function esperarAlDueno(bagaje, semilla, opciones) {
  const estado = cruzarALaNoche(bagaje, semilla, opciones);
  estado.hogueras.forEach((_, k) => sellarPozo(estado, k));
  estado.nidos = []; // islas ya recorridas: si no, con la luz de los pozos se despiertan todos juntos contra una base que recién empieza
  Object.assign(estado, { mision: ISLAS.tramos + 1, recursos: { ...ISLAS.dueno.reserva } });
  llamarAlDueno(estado, ISLAS.dueno.prepararse);
  iluminar(estado);
  return estado;
}

/** Si perdió en el acto dos o en el tres, el acto de nuevo, tal como había llegado. En cualquier otro caso, null: no hay nada que siga. */
export function otraVez(estado, semilla) {
  if (estado.fase !== 'derrota') return null;
  if (estado.episodio === 2) return conLoSuyo(estado, cruzarAlFinal(estado, semilla, estado.equipaje ?? equipaje(estado))); // las de antes no anotaban con qué llegaron: vale lo que tiene ahora
  return estado.episodio === 3 && estado.equipaje ? conLoSuyo(estado, cruzarALaNoche(estado.equipaje, semilla, estado)) : null;
}
const conLoSuyo = (viejo, nuevo) => Object.assign(nuevo, { lugar: viejo.lugar, nombre: viejo.nombre, prueba: viejo.prueba, mutaciones: { ...viejo.mutaciones }, raras: viejo.raras });

/** Las partidas guardadas de cuando el final eran dos actos: las noches del Faro, las cuatro noches del Dueño y las cinco islas. Devuelve la que se juega ahora. */
export function alUltimoActo(estado) {
  if (!(estado.episodio >= 3)) return estado;
  if (estado.modo !== 'expansion') return conLoSuyo(estado, estado.episodio === 4 ? esperarAlDueno(equipaje(estado), estado.semilla, estado) : cruzarALaNoche(estado.equipaje ?? equipaje(estado), estado.semilla, estado));
  if (estado.hogueras.length <= ISLAS.tramos) return estado;
  // Cinco pozos: los que ya selló valen, y no hace falta sellar más de tres. Las islas que sobran quedan del otro lado del vacío.
  const sellados = estado.hogueras.filter((h) => h.encendidaEn !== undefined).length;
  const quedan = Math.max(ISLAS.tramos, sellados);
  estado.hogueras.length = quedan;
  estado.puertas = estado.puertas.filter((p, k) => k < quedan - 1 || p.abierta);
  estado.equipaje ??= equipaje(estado);
  estado.mision = Math.min(sellados, ISLAS.tramos) + 1;
  if (sellados >= ISLAS.tramos) llamarAlDueno(estado, ISLAS.dueno.prepararse);
  return estado;
}
