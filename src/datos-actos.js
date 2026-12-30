// Las partes de la reliquia y lo que dice el Dueño de la Noche. Nada de esto se nombra en la ayuda ni en el menú hasta llegar.

/** Cuántas partes hay, y lo que se lee al encontrar cada una. Todavía nadie sabe qué son. */
export const PARTES = [
  ['Una pieza rara', 'Un pedazo de bronce curvo, con letras gastadas. Está tibio. No es un arma ni sirve para construir.', 'No sé qué es, pero alguien se tomó el trabajo de esconderlo acá. Me lo guardo por las dudas.'],
  ['Otra pieza rara', 'Un vidrio grueso, partido de un golpe. Lo que pasa por él se ve más grande y más claro.', 'Es del mismo aparato que la otra: las marcas coinciden. Me la guardo también, por las dudas.'],
  ['La tercera pieza', 'Un aro de bronce, abierto. Las tres son de un mismo aparato, y no se rompió solo: lo rompieron.', 'El dragón no dormía sobre un tesoro: dormía sobre esto. No sé para qué sirve ni cómo se arma, pero me lo guardo. Algo tan escondido tiene que importarle a alguien.'],
];
export const ARMADOR = ['Un aparato con tres huecos', 'El carcelero de piedra lo cuidaba más que a la puerta. Pesa mucho y tiene tres huecos, con la forma de las piezas que guardaste.',
  '¡Son los huecos de mis tres piezas! Encajan… pero no se prende. La oscuridad de este lugar lo ahoga. Primero terminemos con ella, y después probamos.'];

// Lo que dice el Dueño de la Noche: mientras se levanta, al salir y a medida que pierde la pelea.
export const DUENO_DICE = {
  antes: [
    'Me sellaron los pozos con lo que yo había roto en tres. Eso se siente desde muy abajo.',
    'Rota la reliquia, mi sombra quedó suelta. No tuve que hacer nada más: solo esperar a que la que cuidaba el sol se cansara.',
    'La que encerraron era mi sombra, nada más. Yo todavía no me había levantado: apenas estiré una mano, dormido.',
  ],
  sale: 'Esa brasa era mía. Me la robaron mientras dormía. Hace tanto que tengo frío…',
  pierde: [
    'Ella se cansó. Ustedes también se van a cansar. Yo tengo toda la noche.',
    '¡Entonces que no haya luz para nadie!',
  ],
  cae: 'Está… tibia. Ya no me acordaba.',
};
