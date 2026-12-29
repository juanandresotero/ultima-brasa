// La llave de cada una de las dos reglas que cambian todo (REGLAS): la misma en "Partida nueva" y en el cartel del juego.
import { REGLAS } from '../datos.js';

const DIBUJOS_REGLA = {
  laberintos: '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="piedra" d="M6 14h38v8H14v28H6zM22 30h36v8H30v12h28v8H22z"/><path class="paso" d="M54 10v13H19v31H12"/><circle class="fuego" cx="55" cy="44" r="5"/></svg>',
  experiencia: '<svg viewBox="0 0 64 64" aria-hidden="true"><path class="piedra" d="M5 58V46h3v3h3v-3h4v3h3v-3h3v12zM24 58V36h3v3h3v-3h4v3h3v-3h3v22zM43 58V24h3v3h3v-3h4v3h3v-3h3v34z"/><path class="sube" d="m51 4 9 10h-5v6h-8v-6h-5zM32 19l7 8h-4v5h-6v-5h-4z"/></svg>',
};

/** El botón de una regla, como está ahora. Al tocarlo pide la otra: `data-<dato>` dice cuál regla y `data-valor`, qué valor. `fija`: en ese modo no se elige. */
export function llaveDe(regla, valor, { fija = false, recomendada = false, dato = 'opcion' } = {}) {
  const { nombre, prendida, apagada } = REGLAS[regla];
  const si = fija || valor === prendida[0];
  const texto = fija ? 'En este modo siempre es así.' : (si ? prendida : apagada)[1];
  return `<button class="regla ${regla}${si ? ' si' : ''}" role="switch" aria-checked="${si}" ${fija ? 'disabled' : ''} data-${dato}="${regla}" data-valor="${(si ? apagada : prendida)[0]}">${DIBUJOS_REGLA[regla]}<span><b>${nombre}</b><small>${texto}</small></span><i class="llave"></i>${recomendada && !fija ? '<em>Recomendado</em>' : ''}</button>`;
}
