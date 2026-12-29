// Las dos reglas que cambian todo (REGLAS, datos.js) no están desde el principio: se destraban llegando a un acto,
// y solo se tocan al empezar cada acto, con un rato para arrepentirse.
import { CONSTRUCCIONES, REGLAS } from '../datos.js';
import { progresoPara } from './estado.js';

/** El acto al que hay que llegar para que aparezca cada regla. */
export const SE_ABRE = { laberintos: 2, experiencia: 3 };
/** Cómo se juega mientras no se destraban: van para adelante rompiendo lo que se les cruza, y las torres aprenden juntas. */
export const ORIGINAL = { laberintos: REGLAS.laberintos.apagada[0], experiencia: REGLAS.experiencia.apagada[0] };
/** Segundos de juego, desde que empieza el acto, en los que todavía se puede cambiar de idea. */
export const ARREPENTIRSE = 600;

/** Cambia una regla en una partida en curso. */
export function cambiarRegla(estado, regla, valor) {
  if (estado[regla] === valor) return;
  estado[regla] = valor;
  if (regla === 'laberintos') estado.rutas = null; // cada uno piensa su camino de nuevo
  // Las torres que ya están pasan a aprender como diga la regla: vuelven al nivel de las de su tipo.
  else for (const c of estado.construcciones) if (CONSTRUCCIONES[c.tipo].torre) c.progreso = progresoPara(estado, c.tipo);
}
