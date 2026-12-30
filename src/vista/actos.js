// Lo que se cuenta del final de la aventura: las piezas que se guardan por las dudas, la reliquia y el Dueño de la Noche.
// `i` es siempre la interfaz: por ella salen las noticias, las charlas y los carteles.
import { ARMADOR, DUENO_DICE, PARTES } from '../datos-actos.js';
import { DUENO } from '../datos-guardianes.js';
import { MISIONES3, NOCHE_DICE } from '../datos.js';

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

export function contarDueno(i, eventos) {
  const el = (texto) => i.hablar(DUENO.nombre, texto, i.partida.iconos.criatura('dueno'));
  for (const e of eventos) {
    if (e.tipo === 'mision' && e.numero === MISIONES3.length) {
      i.hablar('Lo que guardaba el pozo', NOCHE_DICE.guardaba.at(-1));
      i.hablar('El héroe', NOCHE_DICE.sellados.at(-1));
    } else if (e.tipo === 'duenoDice') el(DUENO_DICE.antes[e.vez]);
    else if (e.tipo === 'duenoSale') { el(DUENO_DICE.sale); i.noticia('Se levantó el Dueño de la Noche', 'Está en la orilla de la última isla y va hacia tu Núcleo.', { mal: true, toca: 'Ver dónde', hacer: () => i.partida.mirarA(e.x, e.y) }); }
    else if (e.tipo === 'mania' && e.que === 'eclipse') i.noticia('Se cierra el cielo', 'El único lugar a salvo es el círculo dorado, en la luz más cercana. ¡Que el héroe entre!', { mal: true });
    else if (e.tipo === 'duenoPierde') { el(DUENO_DICE.pierde[e.vez]); i.noticia('Llama a los suyos', 'Vienen de los cuatro lados de la última isla.', { mal: true }); }
    else if (e.tipo === 'duenoCae') el(DUENO_DICE.cae);
  }
}

/** El portal del episodio 2: ahí se arma el Faro. */
export const PREGUNTA_FARO = ['Las tres piezas encajan', `<p>Sin la oscuridad encima, el aparato que guardaste zumba y se entibia. No era un arma ni una llave: era una reliquia, el recipiente que alguna vez contuvo a la Oscuridad Eterna. Alguien la rompió en tres y escondió las partes debajo de los monstruos más grandes que tenía. Por eso hubo que levantar una cárcel entera.</p>
  <p>De tanto llevarla encima por lo oscuro, se contaminó. Si la armás, lo poco que le queda pasa al héroe: poder, y algo más que no es luz. Empieza el acto 3. El héroe va con su nivel, su equipo y sus poderes, y lo que aprendieron tus construcciones. La base se empieza de cero.</p>
  <p>Este mundo queda guardado: podés volver cuando quieras desde "Mis partidas".</p>`, 'Armar la reliquia'];

/** El cartel del final del último acto: { titulo, texto, boton }. */
export function finDeLaAventura(gano) {
  if (!gano) return { titulo: 'La brasa se apagó', boton: 'Volver a intentarlo',
    texto: '<p>El Núcleo cayó en la Noche Primera.</p><p>El héroe vuelve a empezar este acto tal como llegó, con todo lo suyo. No perdés nada de los actos anteriores.</p>' };
  return { titulo: 'Alcanza para todos', boton: 'Volver al menú',
    texto: `<p>El Dueño de la Noche no quería el mundo. Tenía frío. El héroe partió la brasa y le dejó un pedazo en las manos: era lo único que había pedido, y nadie se lo había preguntado.</p>
      <p>En la cárcel, lo que golpeaba dejó de golpear: era su sombra, y también tenía frío. La noche volvió a ser suya, pero ya no lastima. Ahora tiene estrellas, que son chispas de esa brasa.</p><p>Esa tarde el héroe se sentó con Ascua a mirar cómo se iba el sol. Por primera vez nadie tuvo miedo: sabían quién lo cuidaba esa noche, y a quién le tocaba después.</p>
      <p><b>Terminaste la aventura, y se abrió el último modo: Asedio.</b> Quedan los tres modos para jugar cuando quieras, y tus mundos siguen guardados.</p>` };
}
