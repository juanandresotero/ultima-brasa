// "Tu camino": los pasos de cada acto y por cuál va una partida. Lo que falta no se nombra: se sabe que hay más, no qué es.
// Lo muestran el tutorial del menú y el libro de la historia.
import { ACTOS } from './datos-actos.js';
import { CRONICA } from './datos-cronica.js';
import { MISIONES, MISIONES2, MISIONES3 } from './datos.js';

// El símbolo de cada misión (vista/simbolos.js) y su nombre corto, para que entre debajo del círculo.
const CORTOS = {
  1: [['heroe', 'Alguien con vida'], ['mascota', 'Su guardiana'], ['hoguera', 'La primera hoguera'], ['piedra', 'La piedra oscura'], ['hoguera', 'Las hogueras'], ['dragon', 'El dragón'], ['hoguera', 'La última hoguera'], ['portal', 'El portal'], ['lagrima', 'Tres lágrimas'], ['ella', 'Ella']],
  3: [['pozo', 'El primer pozo'], ['pozo', 'La segunda isla'], ['pozo', 'La tercera isla'], ['pozo', 'La cuarta isla'], ['pozo', 'El corazón']],
  2: [['porton', 'El primer portón'], ['capullo', 'Los atrapados'], ['porton', 'El segundo portón'], ['espejo', 'Los espejos'], ['porton', 'El tercer portón'], ['coloso', 'El carcelero'], ['porton', 'El último portón'], ['celda', 'La celda']],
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
    'Las tres piezas no eran de un aparato cualquiera: eran una reliquia, el recipiente que alguna vez contuvo a la Oscuridad Eterna. Alguien la rompió, y por eso hubo que levantar una cárcel. Al armarla, lo poco que le quedaba pasó al héroe. Afuera de la cárcel le brotó una luz, y la luz lo trajo sola hasta acá: un lugar sin cielo, de donde sale toda la oscuridad.',
    'El primer pozo quedó sellado, y donde salía oscuridad ahora hay luz. La reliquia sabía hacer esto: guardar. De la luz salió un puente hasta la isla que sigue.',
    'Cada isla está más adentro de la noche que la anterior. El héroe dice que cada pozo que cierra le deja algo, y que no es solo poder: es frío.',
    'La reliquia estaba hecha para guardar una sola cosa. El héroe la está llenando con lo que sale de estos pozos, y nadie sabe cuánto más le entra.',
    'Queda el último, el más hondo. De ahí sale toda la oscuridad que hubo alguna vez. Desde la cuarta isla se lo oye respirar.',
  ],
  4: [
    'Sellar el último pozo despertó al dueño de la primera noche. Todavía no viene él: manda a los suyos por dos lados, para ver qué tan firme es lo que levantaste.',
    'Ya vio dónde sos fuerte. Ahora prueba por tres lados, y entre los suyos manda lo que quedó de los Mellizos, los que cerraban la puerta. A ellos ya los soltaste: esto es su sombra.',
    'Dejó de probar. Esta noche cierra el cerco por los cuatro lados a la vez. Dice que lo que encerraste en la cárcel era apenas su sombra.',
    'Viene él. Dice que la brasa era suya, que se la robaron mientras dormía, y que hace mucho que tiene frío. Cuando el cielo se cierre, la única luz que aguanta es la del Núcleo.',
  ],
};
// Cómo se hace cada paso, en concreto: lo que el libro explica en "Tu camino". La misión en sí (datos.js) queda corta porque también se lee en el juego.
const COMO = {
  1: [
    'Está atado lejos del Núcleo, donde no hay hogueras, y tu luz solo avanza con lo que construís. Poné minas para juntar madera y piedra, y con eso faroles, uno después de otro, hacia donde marca el símbolo de la misión. Cuando tu luz lo toque, sus guardias despiertan y van hacia ella: tené torres cerca. Al caer el último, queda libre.',
    'Desde ahora movés al héroe vos. Ascua lo espera en lo oscuro, hacia donde marca el símbolo de la zorra: caminá hasta ella. Fuera de tu luz el héroe va gastando su ki, que es su fuerza y su luz propia; si se le acaba, la oscuridad lo lastima. Conviene acercarle faroles antes de mandarlo lejos.',
    'Cada hoguera fría tiene a alguien que la cuida. Llevá tu luz hasta ella con faroles: cuando la toque, el guardián despierta y trae monstruos. Cada uno pega de una forma distinta, y antes de cada golpe se marca en el piso dónde va a caer: sacá al héroe de ahí. Al vencerlo la hoguera se enciende sola, alumbra una zona grande donde ya podés construir, y el héroe elige un poder.',
    'Solo el héroe puede romperla: llevalo hasta ella y pegale. Antes, reforzá la base. Al romperse hay tres minutos de calma, y después llega la oleada más grande hasta ahora, por todos lados. Tener muros y torres en cada frente y todo reparado es lo que decide si aguantás.',
    'Igual que con la primera: luz hasta la hoguera y vencer a quien la cuida. Cada una te da una región nueva, más lugar para juntar recursos y un poder más para el héroe. Hay una que no va a encender aunque le lleves luz: cuando solo quede esa, la misión está cumplida.',
    'La cueva está marcada en el mapa, y el héroe entra solo: adentro no hay torres ni faroles, y la única luz es la que va dejando por donde pasa. Los fogones del camino lo curan, y si cae vuelve desde el último que prendió. A los costados hay cofres. El dragón duerme al fondo, y sus golpes también se marcan en el piso antes de caer.',
    'El héroe ya trae las chispas. Llevá tu luz hasta la última hoguera y vencé a quienes la cuidan: esta vez no es uno solo. Fijate a quién le entra el daño y a quién no, y repará lo que rompan mientras tanto.',
    'El portal está al lado de la última hoguera. No hay que pelear: llevá al héroe hasta él y atravesalo. Del otro lado vas a poder mirar con sus ojos, y volver a la vista de arriba cuando quieras.',
    'Las lágrimas solo se pueden tomar mirando con los ojos del héroe. La brújula de arriba marca la más cercana. Están lejos y en lo oscuro, y cada una tiene guardia que despierta al acercarte. Podés viajar de una de tus luces a otra para acortar camino, y de paso hay cofres que desde arriba no se ven.',
    'Solo se la hiere mirándola con los ojos del héroe. Cuando junta fuerza para mirarte, lo único que salva es tener algo en el medio: un muro, una torre. Plantá un farol cerca para pelear con luz y recuperar ki. No se gana apurando: se gana aguantando cada mirada y pegando entre una y otra.',
  ],
  2: [
    'El pasillo va en un solo sentido y la primera hoguera está bajo llave. Buscá a la Llavera, hacia donde marca el símbolo de la llave, y acercale tu luz: sin luz no ve, y camina solo mientras la alumbres. Hacele un camino de faroles hasta la hoguera, y si la emboscan, sacale a los monstruos de encima. Cuando llega, abre; vencé a quien cuida la hoguera y el portón se abre.',
    'La entrada a los calabozos está marcada, y el héroe baja solo. Cada atrapado cuelga en un capullo y se va apagando desde que lo ves: quedate un momento a su lado para soltarlo. Los que salves te siguen y pelean con vos. Al fondo está la Tejedora.',
    'Sin la Tejedora, la hoguera que sigue ya puede arder. Llevale tu luz y vencé al recuerdo que la cuida. Pelea igual que el que conociste arriba, con los mismos golpes marcados en el piso.',
    'El rayo sale de la hoguera encendida y tiene que llegar hasta el portón pasando de espejo en espejo. Quedate al lado de cada espejo hasta que su rayo pegue en el siguiente. Defendelos con muros y torres: si rompen uno, el rayo se corta ahí.',
    'El rayo ya llega hasta su hoguera. Vencé al recuerdo que la cuida y encendela. Desde acá vas a oír voces que llaman: no son de nadie que conozcas.',
    'La entrada al foso está marcada, y el héroe baja solo. El Coloso no deja de dar vueltas, y lo que hace caer del techo se marca en el piso antes de caer. Mové al héroe todo el tiempo y pegale entre un derrumbe y otro.',
    'Es la última hoguera antes de la celda. Vencé al recuerdo que la cuida y encendela. Antes de abrir este portón conviene dejar la base fuerte y reparada.',
    'No se la puede matar. Los faroles la frenan: plantalos en su camino. Pegale para cansarla, y cuando se quede sin fuerzas va a seguir al héroe. Entonces cruzá su celda de punta a punta, para que entre detrás.',
  ],
};
COMO[3] = [
  'El pozo está cerca del Núcleo, hacia donde marca el símbolo. Antes de acercarte, armá la base: minas, torres y muros. Cuando el héroe se le para encima con tu luz tocándolo, el pozo despierta y manda tres oleadas desde la orilla de la isla. Arriba se ve por cuál va y cuánto falta para la que sigue. Vencida la última, el pozo se sella solo.',
  'Cruzá el puente de luz y llevá faroles hasta el pozo del medio de la isla. Este manda a los suyos por dos lados a la vez: repartí las torres.',
  'Son cuatro oleadas y cada una trae más que la anterior. Lo que construyas en esta isla es lo que la defiende: las torres de atrás no llegan.',
  'Por tres lados. Conviene dejar muros en los puentes: lo que sale de una isla puede cruzar a las de atrás.',
  'Cinco oleadas, de los cuatro lados. Es el último pozo: gastá todo lo que tengas.',
];
const deMisiones = (acto, misiones) => misiones.map(({ nombre, texto }, i) => ({ que: CORTOS[acto][i][0], corto: CORTOS[acto][i][1], nombre, texto, explica: COMO[acto]?.[i], relato: RELATOS[acto][i] }));
const deNoches = (acto) => ACTOS[acto].noches.map(({ nombre, dice }, i) => ({ que: 'noche', corto: nombre, nombre: `Noche ${i + 1}: ${nombre}`, texto: dice, relato: RELATOS[acto][i] }));
const PASOS = { 1: deMisiones(1, MISIONES), 2: deMisiones(2, MISIONES2), 3: deMisiones(3, MISIONES3), 4: deNoches(4) };

/** Un paso por su acto y su número, desde 1: { que, corto, nombre, texto, relato }. */
export const pasoDe = (acto, n) => PASOS[acto]?.[n - 1];

const actoDe = (estado) => estado.episodio ?? 1;
/** Cuántos pasos de su acto lleva hechos una partida. */
function hechos(estado) {
  const total = PASOS[actoDe(estado)].length;
  if (estado.todo || estado.amanecio || estado.fase === 'victoria') return total;
  return Math.min(total, (estado.modo !== 'expansion' && ACTOS[actoDe(estado)] ? estado.noche : estado.mision) - 1); // el acto tres de ahora va por misiones; el de antes, por noches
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
