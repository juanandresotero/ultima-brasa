// Lo que se cuenta del final de la aventura: las piezas que se guardan por las dudas, el Faro, y las noches de los actos 3 y 4.
// `i` es siempre la interfaz: por ella salen las noticias, las charlas y los carteles.
import { ACTOS, ARMADOR, DUENO_DICE, MEMORIAS, PARTES } from '../datos-actos.js';
import { DUENO } from '../datos-guardianes.js';
import { actoDe, nocheDe } from '../reglas/actos.js';

const LLEGA = {
  3: ['Seis noches. Es lo que tarda la luz del Faro en dar la vuelta al mundo. Que el Núcleo, que ahora arde adentro del Faro, no caiga.',
    '¡Prendió! Mirá hasta dónde llega… Y si nosotros vemos tan lejos, a nosotros también nos ven. Van a venir todos. Tenemos que cuidarlo hasta que la luz dé la vuelta entera.'],
  4: ['Cuatro noches. En la última viene él. Si cae el Dueño de la Noche, se termina.',
    'Sellé el último pozo, y más abajo algo se levantó. No es un monstruo más: es quien rompió la reliquia. Viene a buscar esta brasa. Preparemos los cuatro lados.'],
};
const conPunto = ({ nombre, dice }) => [`Esta noche: ${nombre}`, dice];

/** Al empezar un acto, o al volver a intentarlo. */
export function recibirActo(i, estado) {
  const [texto, dice] = LLEGA[estado.episodio];
  i.noticia(...conPunto(nocheDe(estado)));
  i.noticia(`Acto ${estado.episodio}: ${actoDe(estado).nombre}`, texto);
  i.hablar('El héroe', dice);
}

/** Las que se encuentran en las cuevas. Todavía no significan nada: lo que tiene que quedar claro es que se guardan. */
export function contarParte(i, { numero }) {
  const [titulo, texto, dice] = PARTES[numero - 1];
  i.noticia(`${titulo} (${numero} de ${PARTES.length})`, `${texto} El héroe se la guarda por las dudas: se ve en su ventana ({equipo}).`);
  i.hablar('El héroe', dice);
}
export function contarArmador(i) {
  const [titulo, texto, dice] = ARMADOR;
  i.noticia(titulo, `${texto} El héroe lo guarda con ellas.`);
  i.hablar('El héroe', dice);
}

/** Lo que lleva guardado, para su ventana. Vacío si todavía no encontró nada. */
export const loGuardado = ({ partes = 0, armador }) => (!partes ? '' : armador
  ? 'Un aparato raro con las tres piezas puestas. Encajan, pero no se prende.'
  : `${partes === 1 ? 'Una pieza rara' : `${partes} piezas raras`} de bronce. No sabe para qué ${partes === 1 ? 'sirve' : 'sirven'}.`);

export function contarActo(i, eventos, estado) {
  const { episodio } = estado;
  const faro = i.partida.iconos.faro();
  const el = (texto) => i.hablar(DUENO.nombre, texto, i.partida.iconos.criatura('dueno'));
  for (const e of eventos) {
    if (e.tipo === 'dia') {
      i.noticia(...conPunto(nocheDe(estado)));
      if (episodio === 3) i.hablar('Lo que muestra el Faro', MEMORIAS[e.noche - 2], faro);
    } else if (e.tipo === 'noche' && episodio === 4) el(DUENO_DICE.noches[e.noche - 1]);
    else if (e.tipo === 'mania' && e.que === 'eclipse') i.noticia('Se cierra el cielo', 'El único lugar a salvo es el círculo dorado, alrededor del Núcleo. ¡Que el héroe entre!', { mal: true });
    else if (e.tipo === 'duenoPierde') { el(DUENO_DICE.pierde[e.vez]); i.noticia('Llama a los suyos', 'Vienen de los cuatro lados.', { mal: true }); }
    else if (e.tipo === 'duenoCae') el(DUENO_DICE.cae);
  }
}

/** El portal del episodio 2: ahí se arma el Faro. */
export const PREGUNTA_FARO = ['Las tres piezas encajan', `<p>Sin la oscuridad encima, el aparato que guardaste zumba y se entibia. No era un arma ni una llave: era una reliquia, el recipiente que alguna vez contuvo a la Oscuridad Eterna. Alguien la rompió en tres y escondió las partes debajo de los monstruos más grandes que tenía. Por eso hubo que levantar una cárcel entera.</p>
  <p>De tanto llevarla encima por lo oscuro, se contaminó. Si la armás, lo poco que le queda pasa al héroe: poder, y algo más que no es luz. Empieza el acto 3. El héroe va con su nivel, su equipo y sus poderes, y lo que aprendieron tus construcciones. La base se empieza de cero.</p>
  <p>Este mundo queda guardado: podés volver cuando quieras desde "Mis partidas".</p>`, 'Armar la reliquia'];

/** El cartel del final de un acto: { titulo, texto, boton }. `sigue`: hay otro acto, o se puede volver a intentar este. */
export function finDeActo(estado, gano) {
  const { nombre, noches } = actoDe(estado);
  if (!gano) return { titulo: estado.episodio === 3 ? 'El Faro se apagó' : 'La brasa se apagó', boton: 'Volver a intentarlo', sigue: true,
    texto: `<p>El Núcleo cayó en la noche ${estado.noche} de ${noches.length} de "${nombre}".</p><p>El héroe vuelve a empezar este acto tal como llegó, con todo lo suyo. No perdés nada de los actos anteriores.</p>` };
  if (ACTOS[estado.episodio + 1]) return { titulo: 'La luz dio la vuelta al mundo', boton: 'Seguir al último acto', sigue: true,
    texto: '<p>Aguantaste las seis noches. En cada pueblo que quedaba, alguien miró el Faro. Y todo el que lo mira ayuda a sostener el sol: ya no depende de una sola persona.</p><p>Pero también lo vio quien lo había roto.</p><p>El último acto ya está guardado en "Mis partidas".</p><p><b>Se abrió un modo nuevo: Oleadas.</b> Está en "Partida nueva".</p>' };
  return { titulo: 'Alcanza para todos', boton: 'Volver al menú', sigue: false,
    texto: `<p>El Dueño de la Noche no quería el mundo. Tenía frío. El héroe partió la brasa y le dejó un pedazo en las manos: era lo único que había pedido, y nadie se lo había preguntado.</p>
      <p>En la cárcel, lo que golpeaba dejó de golpear: era su sombra, y también tenía frío. La noche volvió a ser suya, pero ya no lastima. Ahora tiene estrellas, que son chispas de esa brasa.</p><p>Esa tarde el héroe se sentó con Ascua a mirar cómo se iba el sol. Por primera vez nadie tuvo miedo: sabían quién lo cuidaba esa noche, y a quién le tocaba después.</p>
      <p><b>Terminaste la aventura, y se abrió el último modo: Asedio.</b> Quedan los tres para jugar cuando quieras, y tus mundos siguen guardados.</p>` };
}
