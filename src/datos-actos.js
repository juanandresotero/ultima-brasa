// El final de la aventura: las partes del Faro, el acto 3 (aguantar mientras su luz da la vuelta al mundo) y el acto 4 (viene quien lo rompió).
// Las reglas están en reglas/actos.js. Nada de esto se nombra en la ayuda ni en el menú hasta llegar.

/** Cuántas partes hay, y lo que se lee al encontrar cada una. Todavía nadie sabe qué son. */
export const PARTES = [
  ['Una pieza rara', 'Un pedazo de bronce curvo, con letras gastadas. Está tibio. No es un arma ni sirve para construir.', 'No sé qué es, pero alguien se tomó el trabajo de esconderlo acá. Me lo guardo por las dudas.'],
  ['Otra pieza rara', 'Un vidrio grueso, partido de un golpe. Lo que pasa por él se ve más grande y más claro.', 'Es del mismo aparato que la otra: las marcas coinciden. Me la guardo también, por las dudas.'],
  ['La tercera pieza', 'Un aro de bronce, abierto. Las tres son de un mismo aparato, y no se rompió solo: lo rompieron.', 'El dragón no dormía sobre un tesoro: dormía sobre esto. No sé para qué sirve ni cómo se arma, pero me lo guardo. Algo tan escondido tiene que importarle a alguien.'],
];
export const ARMADOR = ['Un aparato con tres huecos', 'El carcelero de piedra lo cuidaba más que a la puerta. Pesa mucho y tiene tres huecos, con la forma de las piezas que guardaste.',
  '¡Son los huecos de mis tres piezas! Encajan… pero no se prende. La oscuridad de este lugar lo ahoga. Primero terminemos con ella, y después probamos.'];

// Lo que trae cada noche. tipos: qué sale y cuánto pesa en el sorteo. cuantos: cuántas veces lo normal. bordes: de cuántos lados.
// jefes: además de los otros. aCiegas: no se sabe de dónde vienen. nivel: se suma al número de la noche, para la vida de los enemigos.
export const ACTOS = {
  3: {
    modo: 'oleadas', nombre: 'El Faro', nivel: 0, fuerza: 1, primerDia: 150, recursos: { madera: 1800, piedra: 1800, hierro: 600, cristal: 200 },
    noches: [
      { nombre: 'Los primeros que lo vieron', dice: 'Vienen los de siempre, de dos lados.', tipos: { comun: 5, rapido: 3 }, cuantos: 1.6, bordes: 2 },
      { nombre: 'La estampida', dice: 'Son muchísimos y corren, pero vienen todos del mismo lado.', tipos: { rapido: 1 }, cuantos: 2.6, bordes: 1 },
      { nombre: 'Los acorazados', dice: 'Pocos, lentos y durísimos. De los cuatro lados.', tipos: { blindado: 1 }, cuantos: 0.9, bordes: 4 },
      { nombre: 'La noche ciega', dice: 'La niebla no deja ver de dónde vienen. Cuidá todos los lados.', tipos: { comun: 4, rapido: 3, blindado: 1 }, cuantos: 1.4, bordes: 2, aCiegas: true },
      { nombre: 'La mecha', dice: 'Vienen a explotar contra tus muros. Que no lleguen: el héroe los puede frenar lejos.', tipos: { explosivo: 3, rapido: 2 }, cuantos: 1.1, bordes: 3 },
      { nombre: 'Los que cuidaban', dice: 'La oscuridad manda lo último que se quedó de ellos: el Leñador, la Campanera y el Farolero.', tipos: { comun: 3, rapido: 2, blindado: 1 }, cuantos: 0.7, bordes: 3, jefes: ['lenador', 'campanera', 'farolero'] },
    ],
  },
  4: {
    modo: 'asedio', nombre: 'El Dueño de la Noche', nivel: 1, fuerza: 1, primerDia: 150, recursos: { madera: 2400, piedra: 2400, hierro: 900, cristal: 400 },
    noches: [
      { nombre: 'Primer aviso', dice: 'Dos lados. Está midiendo tu defensa.', tipos: { comun: 4, rapido: 3, blindado: 1 }, cuantos: 1.5, bordes: 2 },
      { nombre: 'Segundo aviso', dice: 'Tres lados, y entre ellos viene la sombra de los Mellizos.', tipos: { comun: 3, rapido: 3, explosivo: 1 }, cuantos: 1.4, bordes: 3, jefes: ['yunque', 'honda'] },
      { nombre: 'El cerco', dice: 'De los cuatro lados a la vez.', tipos: { comun: 3, rapido: 2, blindado: 2, explosivo: 1 }, cuantos: 1.6, bordes: 4 },
      { nombre: 'La última noche', dice: 'Viene él. Cuando el cielo se cierre, refugiate con el héroe en la luz del Núcleo.', tipos: { comun: 3, rapido: 2, blindado: 1 }, cuantos: 1.2, bordes: 4, jefes: ['dueno'] },
    ],
  },
};

// Lo que muestra el Faro cada mañana del acto 3. Cuenta de dónde salió la magia y por qué el Faro importa tanto.
export const MEMORIAS = [
  'Antes del sol hubo una sola noche, y esa noche tenía dueño. Estaba solo. Lo único que tenía era una brasa, para no pasar frío.',
  'Una noche la gente, que también tenía frío, se la llevó mientras dormía. De esa brasa salieron todas las hogueras. De la más grande, el sol.',
  'Por eso este fuego no es como cualquiera: está vivo. Se acuerda de quienes lo cuidan y les devuelve una parte. A eso le pusieron magia. Tus poderes son lo que cada hoguera recordaba.',
  'El ki es el calor que te dejaron otros. El cristal es luz que se enfrió. Los meteoritos son pedazos de sol que se caen. Todo es la misma brasa, repartida.',
  'Pero a quien cuida un fuego a solas, el fuego lo va gastando. Para eso hicieron el Faro: junta todas las hogueras en una sola luz, y todo el que la mira ayuda a sostener el sol. Con el Faro entero, Ella nunca hubiera estado sola.',
];

// Lo que dice el Dueño de la Noche: al caer cada noche del acto 4 y a medida que pierde la pelea.
export const DUENO_DICE = {
  noches: [
    'Me sellaron los pozos con lo que yo había roto en tres. Eso se siente desde muy abajo.',
    'Rota la reliquia, mi sombra quedó suelta. No tuve que hacer nada más: solo esperar a que la que cuidaba el sol se cansara.',
    'La que encerraron era mi sombra, nada más. Yo todavía no me había levantado: apenas estiré una mano, dormido.',
    'Esa brasa era mía. Me la robaron mientras dormía. Hace tanto que tengo frío…',
  ],
  pierde: [
    'Ella se cansó. Ustedes también se van a cansar. Yo tengo toda la noche.',
    '¡Entonces que no haya luz para nadie!',
  ],
  cae: 'Está… tibia. Ya no me acordaba.',
};
