// El acto tres, "La Noche Primera": cinco islas de piedra negra en el vacío, fuera del mundo. En cada una hay un pozo de esencia oscura.
// El héroe lo sella parándose encima, y mientras tanto el pozo se defiende con oleadas; sellado, da luz y tiende el puente a la isla que sigue.
// El mapa está en reglas/islas.js y los pozos, en reglas/pozos.js. Nada de esto se nombra en la ayuda ni en el menú hasta llegar.

// paso, zigzag y radios: cada cuánto va una isla hacia la derecha, cuánto se corre para arriba o para abajo, y qué tan grande es. puente: mitad de su ancho.
// dureza, crecio, nivel y porTramo: como en EPISODIO2, cuánto más fuertes son los monstruos, con qué nivel empiezan y cuánto suben en cada isla.
// nidos: cuántos duermen en cada isla, y de a cuántos.
export const ISLAS = {
  nombre: 'La Noche Primera', lado: 192, tramos: 5, recursos: { madera: 2600, piedra: 2600, hierro: 800, cristal: 300 },
  paso: 35, zigzag: 10, radios: [18, 14, 15, 14, 18], puente: 1.6, puenteAlumbra: 3, biomas: ['abismo', 'abismo', 'abismo', 'abismo', 'abismo'],
  // Se llega con la base en cero: la primera isla es bastante más blanda que el final de la cárcel, y sube con cada una. Medido el 29/12/2026 en Brutal, con torres de nivel 10 y
  // lo que se puede pagar al llegar (84 torres, sin muros ni héroe peleando): el primer pozo se sella con 5 torres perdidas y el Núcleo en 184 de 500. Con nivel 12, la primera
  // oleada tiraba el Núcleo en veinte segundos. De la segunda isla en adelante no está medido: falta jugarlo.
  dureza: 1.1, crecio: [0.5, 1.3], nivel: 3.5, porTramo: 1,
  nidos: { porIsla: [0, 2, 3, 3, 2], base: 4, porTramo: 1 },
  // Los pozos. cerca: a cuántas casillas tiene que pararse el héroe para empezar a sellarlo. aviso: segundos hasta la primera oleada.
  // cada: segundos entre una y otra; si la anterior ya cayó, la que sigue viene a los `respiro`. tandas y cuantos: por pozo, cuántas oleadas y de cuántos la primera;
  // cada una trae `crece` más que la anterior. lados: de cuántos lados de la isla salen a la vez. vida y fuerza: contra uno suelto, porque vienen de a muchos.
  pozo: {
    cerca: 2.6, aviso: 10, cada: 36, respiro: 6, tandas: [3, 3, 4, 4, 5], cuantos: [14, 18, 22, 26, 32], crece: 0.3, lados: [1, 2, 2, 3, 4], vida: 0.35, fuerza: 0.7,
    partes: { comun: 5, rapido: 2.5, blindado: 2, explosivo: 1 }, porCasilla: 1.5, premio: { madera: 8, piedra: 8, hierro: 3, cristal: 1 },
  },
};

export const MISIONES3 = [
  { nombre: 'Sellá el primer pozo', texto: 'De ese pozo sale la oscuridad. Llevale tu luz y pará al héroe encima para sellarlo. Mientras lo sella, el pozo se defiende con oleadas: armá la base antes de acercarte.' },
  { nombre: 'Sellá el pozo de la segunda isla', texto: 'El puente de luz ya se puede cruzar. Este pozo manda a los suyos por dos lados a la vez.' },
  { nombre: 'Sellá el pozo de la tercera isla', texto: 'Cada isla es más honda que la anterior, y lo que sale de su pozo, más. Son cuatro oleadas.' },
  { nombre: 'Sellá el pozo de la cuarta isla', texto: 'Vienen por tres lados. Lo que dejaste construido en las islas de atrás no llega hasta acá: hay que traer la luz.' },
  { nombre: 'Sellá el corazón de la noche', texto: 'El último pozo es el más hondo: de ahí sale toda la oscuridad. Cinco oleadas, de los cuatro lados.' },
];

// Lo que dice el héroe: al llegar, la primera vez que un pozo despierta, y al sellar cada uno.
export const NOCHE_DICE = {
  llega: 'Acá no hay cielo. No hay sol apagado, ni viento, ni abajo… La luz que me dejó la reliquia me trajo sola, como si conociera el camino. De acá sale. Toda la oscuridad sale de acá.',
  pozo: 'Lo siento tirar, igual que tiraba del sol. Si me paro encima lo puedo cerrar con esta luz, pero no me va a dejar: va a mandar todo lo que tenga.',
  // Lo que guardaba cada pozo: al sellarlo se lo ve un momento. De dónde salió la magia, y para qué era la reliquia.
  guardaba: [
    'Antes del sol hubo una sola noche, y esa noche tenía dueño. Estaba solo. Lo único que tenía era una brasa, para no pasar frío.',
    'Una noche la gente, que también tenía frío, se la llevó mientras dormía. De esa brasa salieron todas las hogueras. De la más grande, el sol.',
    'Por eso este fuego no es como cualquiera: está vivo. Se acuerda de quienes lo cuidan y les devuelve una parte. A eso le pusieron magia. Tus poderes son lo que cada hoguera recordaba.',
    'A quien cuida un fuego a solas, el fuego lo va gastando. Y a quien guarda lo oscuro a solas, lo oscuro lo va llenando. Para eso hicieron la reliquia: para que nadie tuviera que guardarlo adentro suyo.',
  ],
  sellados: [
    'Cerró. Y mirá: donde había un pozo ahora hay luz, y la luz tiende un puente. La reliquia sabía hacer esto.',
    'Cada pozo que cierro me deja algo adentro. No es solo poder. Es frío.',
    'La reliquia era para guardar una sola cosa, y yo la estoy llenando con lo que sale de estos pozos. No sé cuánto más entra.',
    'Queda uno. Desde acá se lo oye respirar.',
  ],
};
