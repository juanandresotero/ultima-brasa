// "Tu camino": los pasos de cada acto y por cuál va una partida. Lo que falta no se nombra: se sabe que hay más, no qué es.
// Lo muestran el tutorial del menú y el libro de la historia.
import { ACTOS } from './datos-actos.js';
import { CRONICA } from './datos-cronica.js';
import { MISIONES, MISIONES2 } from './datos.js';

// El símbolo de cada misión (vista/simbolos.js) y su nombre corto, para que entre debajo del círculo.
const CORTOS = {
  1: [['heroe', 'Alguien con vida'], ['mascota', 'Su guardiana'], ['hoguera', 'La primera hoguera'], ['piedra', 'La piedra oscura'], ['hoguera', 'Más hogueras'], ['dragon', 'El dragón'], ['hoguera', 'La última hoguera'], ['portal', 'El portal'], ['lagrima', 'Tres lágrimas'], ['ella', 'Ella']],
  2: [['hoguera', 'El primer portón'], ['capullo', 'Los atrapados'], ['hoguera', 'El segundo portón'], ['espejo', 'Los espejos'], ['hoguera', 'El tercer portón'], ['coloso', 'El carcelero'], ['hoguera', 'El último portón'], ['celda', 'La celda']],
};
// Lo que se sabe al llegar a cada paso: de dónde viene y por qué importa. Lo cuenta el libro, arriba de lo que hay que hacer; nunca adelanta lo que sigue.
const RELATOS = {
  1: [
    'Salió la noche en que leyó la carta y no volvió. Dicen que no murió: que lo tienen atado lejos, donde no llega ninguna hoguera, con guardia alrededor para que nadie lo suelte. Si alguien sabe qué decía esa carta, es él.',
    'Ascua le llevó la carta y salió con él esa misma noche. Cuando lo atraparon, los separaron: a él lo ataron, y ella quedó sola en lo oscuro, encendida, sin saber dónde lo tenían. No se fue. Él la siente cerca, y sin ella no está entero.',
    'Cuando se apagó el sol, la gente se juntó alrededor de las grandes hogueras y las cuidó por turnos. Después las apagaron, una por una, y nadie sabe quién dio la orden. Siguen ahí, frías, y cada una tiene a alguien que no deja que nadie se acerque. El héroe dice que cada fuego que vuelve le devuelve algo que sabía hacer.',
    'Con la primera hoguera encendida, la oscuridad se asustó. Clavó una piedra negra lejos de toda luz, para sostenerse en ella. Mientras siga entera, lo oscuro no afloja. Solo el héroe puede romperla, y todo lo que duerme alrededor lo va a sentir.',
    'La piedra ya no existe y la venganza pasó. Nada sostiene a la oscuridad, pero tampoco se va: sigue agarrada a cada hoguera fría, y a quien la cuidaba. Hay que encenderlas una por una. La última no prende: le falta algo que la luz sola no le da.',
    'Cuando apagaron la última hoguera, un dragón se tragó sus chispas y bajó con ellas al fondo de una cueva. No nació de lo oscuro: tenía hambre de luz, como todos, y duerme arriba de lo que se tragó para que nadie se lo saque. Ahí adentro no entra una torre.',
    'El héroe volvió de la cueva con las chispas. Es la última hoguera fría que queda en el mundo. Quien la cuida tampoco la va a entregar.',
    'Con todas las hogueras ardiendo, al lado de la última se abrió un portal. No lo hizo nadie de acá. No se cierra, y del otro lado alguien espera. El héroe no lo duda.',
    'Del otro lado todo quedó como la tarde en que el sol se apagó. Las lágrimas son las últimas gotas de la luz de Ella, la que lo cuidaba. Cayeron lejos, y lo oscuro las escondió y les puso guardia. Con las tres juntas, Ella va a sentir que por fin alguien viene.',
    'Cuidó el sol sola, sin relevo, más años de los que se pueden contar. Una tarde cerró los ojos un momento, y se le apagó. Lleva tanto a oscuras que ya no reconoce a nadie: para ella, el que llega es uno más de los que no fueron. No hay que matarla. Hay que vencerla para que por fin pueda descansar.',
  ],
  2: [
    'Del otro lado del portal no había otro mundo: había un pasillo de piedra, enorme, con todos los portones cerrados. De acá abajo sale lo que tira del sol. La primera hoguera está bajo llave, y la llave la tiene alguien que nunca dejó su puesto, porque nadie le avisó que todos se habían ido.',
    'Más adentro, los calabozos tienen dueña nueva. La Tejedora cuelga a la gente en capullos y espera a que se le apague la brasa de adentro: no come carne, come calor. Mientras ella siga ahí, la hoguera que sigue no prende.',
    'Sin la Tejedora, los calabozos quedaron en silencio y la hoguera ya puede arder. Cada fuego que prendés acá abajo abre el portón que sigue. Todavía nadie se preguntó qué más abre.',
    'El portón que sigue no tiene cerradura: se abre con luz. Los que levantaron este lugar dejaron espejos para llevarla de uno a otro, desde la hoguera hasta la puerta. Hace mucho que nadie los cuida, y lo que vive acá abajo sabe romperlos.',
    'El rayo llegó, y con él se entendió para qué es todo esto: una cárcel, levantada para una sola presa. Los portones se abren con fuego porque es lo único que ella no tiene. Y ya se la escucha llamar, con voces que no son suyas.',
    'Antes de la celda hay un foso, y alrededor del foso camina el Coloso, el carcelero de piedra. Lo pusieron a dar vueltas el día que cerraron la cárcel, y nunca le dijeron que podía parar.',
    'Cayó el Coloso. Lo que cuidaba era un aparato con tres huecos, y las piezas que el héroe venía guardando por las dudas encajan justo, aunque ahí abajo no prende. Queda un solo portón antes de la celda, y una sola hoguera que lo abre.',
    'La celda del medio está abierta, con los fierros doblados desde adentro. La Oscuridad Eterna no está viva, así que no se la puede matar. Copia la voz que más querés escuchar para que te acerques, y lo único que la llena es una brasa. Hay que cansarla y hacer que entre sola.',
  ],
  3: [
    'El Faro se ve desde cualquier parte, y lo primero que lo vio fue lo que estaba más cerca. No los manda nadie: hace tanto que no ven una luz así que no saben hacer otra cosa que ir hacia ella.',
    'La luz llegó más lejos, y lo que la vio esta vez no camina: corre. Son los que quedaron a oscuras en los caminos, los más livianos, los que nunca dejaron de moverse.',
    'Ahora llegan los que tardan. Son pocos y vienen despacio, porque cargan encima todo lo que se pusieron para aguantar la noche. No tienen apuro, y no hay forma fácil de frenarlos.',
    'Esta noche la oscuridad no manda a nadie nuevo: manda niebla. Con la luz del Faro tapada, no se sabe de qué lado vienen hasta que ya están encima.',
    'Algunos aprendieron que una luz se apaga de un solo golpe. Vienen cargados, derecho a tus muros, y no piensan volver.',
    'Para la última noche la oscuridad guardó lo que más duele: lo que se quedó del Leñador, de la Campanera y del Farolero. A ellos ya los soltaste. Lo que viene ahora es la sombra que dejaron.',
  ],
  4: [
    'La luz del Faro despertó al dueño de la primera noche. Todavía no viene él: manda a los suyos por dos lados, para ver qué tan firme es lo que levantaste.',
    'Ya vio dónde sos fuerte. Ahora prueba por tres lados, y entre los suyos manda lo que quedó de los Mellizos, los que cerraban la puerta. A ellos ya los soltaste: esto es su sombra.',
    'Dejó de probar. Esta noche cierra el cerco por los cuatro lados a la vez. Dice que lo que encerraste en la cárcel era apenas su sombra.',
    'Viene él. Dice que la brasa era suya, que se la robaron mientras dormía, y que hace mucho que tiene frío. Cuando el cielo se cierre, la única luz que aguanta es la del Faro.',
  ],
};
const deMisiones = (acto, misiones) => misiones.map(({ nombre, texto }, i) => ({ que: CORTOS[acto][i][0], corto: CORTOS[acto][i][1], nombre, texto, relato: RELATOS[acto][i] }));
const deNoches = (acto) => ACTOS[acto].noches.map(({ nombre, dice }, i) => ({ que: 'noche', corto: nombre, nombre: `Noche ${i + 1}: ${nombre}`, texto: dice, relato: RELATOS[acto][i] }));
const PASOS = { 1: deMisiones(1, MISIONES), 2: deMisiones(2, MISIONES2), 3: deNoches(3), 4: deNoches(4) };

const actoDe = (estado) => estado.episodio ?? 1;
/** Cuántos pasos de su acto lleva hechos una partida. */
function hechos(estado) {
  const total = PASOS[actoDe(estado)].length;
  if (estado.todo || estado.amanecio || estado.fase === 'victoria') return total;
  return Math.min(total, (ACTOS[actoDe(estado)] ? estado.noche : estado.mision) - 1);
}

/** El camino de un acto: { acto, titulo, van, pasos: [{ que, corto, nombre, texto, relato, como }] }. `como`: 'hecho', 'ahora' o 'falta', y lo que falta viene sin nada que lo delate. */
export function caminoDe(estado, acto = actoDe(estado)) {
  const van = acto < actoDe(estado) ? PASOS[acto].length : hechos(estado);
  const pasos = PASOS[acto].map((p, i) => (i > van ? { como: 'falta' } : { ...p, como: i < van ? 'hecho' : 'ahora' }));
  return { acto, titulo: CRONICA[acto - 1].titulo, van, pasos };
}
/** Los caminos de todos los actos a los que llegó. */
export const caminosDe = (estado) => Array.from({ length: actoDe(estado) }, (_, i) => caminoDe(estado, i + 1));

/** De varias partidas guardadas, la que llegó más lejos en el cuento; si no hay ninguna, una que recién empieza. */
export function laQueLlegoMasLejos(estados) {
  const delCuento = estados.filter((e) => e.modo === 'expansion' || ACTOS[e.episodio]);
  return delCuento.reduce((a, b) => (actoDe(b) - actoDe(a) || hechos(b) - hechos(a)) > 0 ? b : a, { episodio: 1, mision: 1 });
}
