// La historia que se descubre jugando. El cuento de "Cómo se juega" cuenta lo que todos saben; acá está lo que se supo después.

// Lo que se lee en las ruinas. Van en orden, sea cual sea la ruina.
export const RELATOS = [
  'Una carta quemada: "El sol no se puso. Se apagó, como una vela".',
  'En la pared, rayado con una uña: "No les gusta la luz. Les duele".',
  'Un diario: "Los que salieron a buscar leña volvieron. Pero ya no eran ellos".',
  'Un mapa viejo con las hogueras marcadas. Al lado dice: "Mientras ardan, Ella sabe dónde estamos".',
  'Unas manos marcadas en la ceniza, enormes. No agarraron nada: se estaban calentando.',
  'Una puerta trabada desde afuera. Alguien no quería que algo saliera.',
  'Un dibujo de chico: una familia, una casa y ojos en todas las ventanas.',
  'Órdenes selladas: "Apaguen las hogueras. Es la única forma de que deje de mirarnos".',
  'Una carta sin mandar: "Las apagamos nosotros. Nosotros hicimos esto".',
  'La lista de turnos para cuidar cada hoguera. La última de todas dice "el sol", y tiene un solo nombre, repetido en todos los días.',
  'Un pedido, con letra de mujer: "Estoy cansada. Manden a alguien que me releve, aunque sea una noche". Abajo, otra letra: "Que espere".',
  'Una canción de cuna, escrita en la pared: "Dormí, dormí, que afuera hay uno que tiene frío".',
  'Una campana rota. Adentro alguien escribió: "La toqué para que volvieran. Vino otra cosa".',
  'El mismo pedido, siete veces. El último dice: "Si no viene nadie, voy a cerrar los ojos un rato".',
  'Debajo de esas siete cartas, una nota: "La octava no me la dieron a mí. La trae un zorro".',
  'Un sobre con el sello del Primer Cuidador: "Siempre supimos que estaba sola".',
  'Una cuna de barro con cenizas. Alrededor, grabado: "No es fuego nada más. Se acuerda de nosotros".',
  'Un plano roto en tres: una torre muy alta, sin nombre, y al pie "para que ninguno cuide solo". Falta la parte que dice dónde estaba.',
  'Una losa: "Quien vuelva a encenderlas, que sepa que lo van a ver desde lejos". Alguien agregó: "Ojalá".',
];

// Lo que está rayado en las paredes de la cárcel.
export const RELATOS_CARCEL = [
  'Rayado en la piedra: "No importa lo que escuches. No abras".',
  'Una lista de guardias. Todos los nombres están tachados menos uno.',
  '"Hoy me habló con la voz de mi hermano. Mi hermano está acá al lado, durmiendo".',
  'Un plano de los portones: "Que se abran solo con fuego. Es lo único que ella no tiene".',
  '"No golpea por enojo. Golpea a la hora en que prendemos la hoguera. Quiere estar cerca".',
  'Unas manos enormes marcadas en la pared, del lado de adentro. Buscan el lugar por donde pasa el calor.',
  '"No es alguien. Es la sombra de alguien. ¿Dónde está el que la hace?"',
  'Un turno anotado muchas veces, con la misma letra: "Relevo: no vino nadie".',
];

// Los capítulos que se suman al cuento cuando alguien recuerda. `de`: a quién hay que vencer. [título, lo que pasó, qué dejó].
export const RECUERDOS = [
  { de: 'lenador', titulo: 'El que fue por leña', relato: 'Quedaba poca leña y nadie quería entrar al bosque. Fue él. Prometió volver antes de que se consumiera el último tronco. Se le apagó la antorcha a mitad de camino, y en lo oscuro lo único que recordó fue lo que tenía que hacer: hachar.', queda: 'La oscuridad no inventa monstruos. Se queda con la gente, y le deja una sola idea.' },
  { de: 'campanera', titulo: 'La que llamaba', relato: 'Cada noche tocaba la campana para que los perdidos encontraran el camino. Volvían siguiendo el sonido. Una noche volvieron más de los que habían salido. Siguió tocando, porque entre todos esos pasos podía haber alguno de los suyos.', queda: 'Por eso lo oscuro viene hacia tu luz: aprendió que ahí había alguien esperando.' },
  { de: 'farolero', titulo: 'El que obedeció', relato: 'Conocía cada farol del camino por su nombre. Cuando llegó la orden de apagarlos no preguntó. Apagó uno, dio diez pasos y apagó otro. Atrás suyo se oían voces que pedían que esperara. Apagó también el último, el que llevaba en la mano.', queda: 'Las hogueras no las apagó ningún monstruo. Las apagaron los mismos que las cuidaban.' },
  { de: 'yunque', titulo: 'Los que cerraron la puerta', relato: 'Eran dos hermanos y una sola puerta. Hubo quienes quisieron salir a encender de nuevo las hogueras, y ellos la trabaron desde afuera. "Es por su bien", les habían dicho. Adentro golpearon mucho tiempo. Después no golpearon más.', queda: 'Alguien tenía más miedo de la luz que de la oscuridad. Faltaba saber por qué.' },
  { de: 'primero', titulo: 'El que escondió las cartas', relato: 'El Primer Cuidador recibía las cartas de Ella. Pedía una sola cosa: que alguien fuera a reemplazarla. Las guardó en un cajón, porque decirlo era tener que elegir a quién mandar. Cuando el sol se apagó, entendió. Y mandó apagar todo, para que Ella no encontrara a quienes la habían dejado sola. Una carta se le escapó: la octava, que Ella le ató al cuello a un zorro nacido de su propio fuego. Alguien la leyó y salió a relevarla. Él lo hizo atar en lo oscuro.', queda: 'La oscuridad entera empezó con unas cartas sin contestar.' },
  { de: 'ella', titulo: 'La que cuidaba el sol', relato: 'El sol era la más grande de las hogueras, y como todas necesitaba que alguien la cuidara. La cuidó Ella, sin relevo, más años de los que se pueden contar. Una tarde cerró los ojos un momento. Cuando los abrió estaba a oscuras, enojada, y no recordaba más que una cosa: que nadie había ido. No sabía que alguien sí había salido, y que lo tenían atado a mitad de camino.', queda: 'El sol volvió. Esta vez hay una lista de turnos, y el primer nombre es el tuyo.' },
  { de: 'faro', titulo: 'La torre rota en tres', relato: 'Antes hubo una torre que juntaba la luz de todas las hogueras en una sola. La veían desde cualquier parte, y todo el que la miraba ayudaba, sin saberlo, a sostener el sol. Una noche alguien la partió en tres y escondió los pedazos debajo de los monstruos más grandes que tenía. Desde esa noche, el sol dependió de una sola persona.', queda: 'Lo que te guardaste por las dudas era el Faro. Con él encendido, Ella nunca hubiera estado sola.' },
  { de: 'magia', titulo: 'De dónde salió la magia', relato: 'Al principio había una sola noche, y tenía dueño. No tenía nada más que una brasa, para no pasar frío. La gente, que también tenía frío, se la llevó mientras dormía. De esa brasa salieron todas las hogueras, y de la más grande, el sol. Ese fuego estaba vivo: se acordaba de quienes lo cuidaban y les devolvía una parte.', queda: 'Eso es la magia: lo que el fuego recuerda. El ki es el calor que te dejaron otros, el cristal es luz que se enfrió, y los meteoritos, pedazos de sol.' },
  { de: 'dueno', titulo: 'El que tenía frío', relato: 'El Dueño de la Noche rompió el Faro y esperó. No tuvo que hacer nada más: la que cuidaba el sol se cansó sola. Cuando la luz volvió a dar la vuelta al mundo se levantó, y fue a buscar lo suyo. Cayó delante de la brasa, con las manos juntas. Alguien la partió y le dejó un pedazo. Alcanzaba para todos.', queda: 'Desde entonces la noche tiene estrellas: son chispas de la brasa que le dejaron. Su sombra dejó de golpear en la celda.' },
];
/** Qué tiene que pasar para que se sume cada capítulo: vencer a alguien, o llegar al Faro. */
export const QUIENES_RECUERDAN = new Set(RECUERDOS.map((r) => r.de));
