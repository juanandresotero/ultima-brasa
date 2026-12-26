// El dibujo de cada poder del héroe y el color de cada rama. Cada dibujo entra en un cuadro de 48 x 48 y usa tres tintas de su rama:
// `t` el tono, `c` lo claro y `o` lo oscuro (con `l` adelante, de línea). Los colores los pone quien lo muestra, con `tinte(rama)`.
import { PODERES } from '../datos.js';

/** Tono, claro y oscuro de cada rama. */
export const TONOS_RAMA = {
  brasa: ['#ff8a2a', '#ffe2a1', '#7a2a0d'],
  lanza: ['#f2c94c', '#fff8dc', '#7a5a12'],
  guardia: ['#7fb2d9', '#e3f3ff', '#24465e'],
  sombra: ['#a77bf0', '#ecdcff', '#3a216b'],
  vida: ['#6fd08a', '#dcffd9', '#1f5a35'],
};
/** Para poner en `style`: los tres colores de una rama. */
export const tinte = (rama) => { const [tono, claro, oscuro] = TONOS_RAMA[rama]; return `--tono: ${tono}; --claro: ${claro}; --oscuro: ${oscuro}`; };

const rayos = (cuantos, d, clase = 't') => Array.from({ length: cuantos }, (_, i) => `<path class="${clase}" d="${d}" transform="rotate(${(i * 360) / cuantos} 24 24)"/>`).join('');
const ESTRELLA = (x, y, r) => `<path class="c" d="M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z"/>`;
const ESCUDO = 'M24 4l16 5v13c0 11-7 18-16 22-9-4-16-11-16-22V9z';
const GOTA = 'M24 4c9 12 14 19 14 26a14 14 0 0 1-28 0c0-7 5-14 14-26z';

const DIBUJOS = {
  // Brasa: fuego alrededor
  destello: `${rayos(8, 'M24 3l3.5 13h-7z')}<circle class="t" cx="24" cy="24" r="10"/><circle class="c" cx="24" cy="24" r="6"/>`,
  llamarada: '<path class="t" d="M25 3c8 9 13 15 13 24a14 14 0 0 1-28 0c0-6 3-10 6-14 1 4 3 6 5 6-1-6 1-11 4-16z"/><path class="c" d="M24 22c4 5 6 8 6 12a6 6 0 0 1-12 0c0-4 2-7 6-12z"/><path class="lt" d="M5 45q5-4 9.500 0t9.500 0 9.500 0 9.500 0" stroke-width="2.5"/>',
  onda: `<circle class="c" cx="24" cy="24" r="5.5"/><circle class="lt" cx="24" cy="24" r="11.5" stroke-width="3"/><circle class="lt" cx="24" cy="24" r="18" stroke-width="2.5" stroke-dasharray="17 11.3" opacity=".8"/>${rayos(4, 'M24 0l4.5 6h-9z', 'c')}`,
  lluvia: `${[[15, 20], [29, 14], [38, 28]].map(([x, y]) => `<path class="lt" d="M${x - 7} ${y - 12}L${x} ${y}" stroke-width="3.5" opacity=".8"/><circle class="c" cx="${x}" cy="${y}" r="4.2"/>`).join('')}<path class="t" d="M9 43l4-9 4 9zM22 43l5-12 5 12z"/><path class="lt" d="M5 43h38" stroke-width="3"/>`,
  amanecer: '<path class="t" d="M8 35a16 16 0 0 1 32 0z"/><path class="c" d="M15 35a9 9 0 0 1 18 0z"/><path class="lc" d="M24 7v7M9 14l5 5M39 14l-5 5M2 28l7 1.500M46 28l-7 1.500" stroke-width="3"/><path class="lt" d="M3 41h42" stroke-width="3.5"/>',
  // Lanza: luz en línea
  lanza: `<path class="lt" d="M6 42L31 17" stroke-width="4.5"/><path class="c" d="M45 3L39 23 25 9z"/>${ESTRELLA(11, 13, 7)}`,
  dardo: '<path class="c" d="M46 24L29 16v16z"/><path class="lt" d="M29 24H14" stroke-width="3.5"/><path class="lt" d="M3 15h13M1 24h7M3 33h13" stroke-width="2.6" opacity=".75"/>',
  abanico: '<path class="lt" d="M24 45V15M24 45L10 17M24 45l14-28" stroke-width="3.2"/><path class="c" d="M24 2l5.500 13h-11zM5 6l12 8-10 6zM43 6L31 14l10 6z"/><circle class="t" cx="24" cy="44" r="3.5"/>',
  clavo: '<path class="lt" d="M24 3v27M16 8h16" stroke-width="4"/><path class="c" d="M24 44l-8-15h16z"/><path class="lt" d="M4 34h40" stroke-width="3"/><path class="lt" d="M13 34l-5 9M35 34l5 9" stroke-width="2.4" opacity=".8"/>',
  juicio: '<path class="t" d="M15 2h18l5 42H10z" opacity=".5"/><path class="c" d="M20 2h8l3 42H17z"/><ellipse class="c" cx="24" cy="44" rx="18" ry="3.5"/><path class="lt" d="M5 12l5 3M43 12l-5 3M3 27h5M45 27h-5" stroke-width="2.6"/>',
  // Guardián: aguantar
  desafio: `<path class="t" d="${ESCUDO}"/><path class="o" d="M24 9l11 3.500v10c0 8-5 13-11 16.500-6-3.500-11-8.500-11-16.500v-10z"/><path class="c" d="M21.500 13h5l-1.200 14h-2.600z"/><circle class="c" cx="24" cy="32" r="2.6"/>`,
  piel: '<path class="t" d="M24 3l18 10.500v21L24 45 6 34.500v-21z"/><path class="c" d="M24 3l18 10.500-9 7-9-4.500z" opacity=".75"/><path class="lo" d="M24 16v-9M24 16l-9 6 4 10-6 7M24 16l9 4.500-2 11.500 6 4" stroke-width="2.6"/>',
  espinas: `<path class="t" d="${ESCUDO}"/><path class="c" d="M8 13L0 8l6 12zM8 25l-8 1 9 5zM40 13l8-5-6 12zM40 25l8 1-9 5z"/><path class="lo" d="M24 12v24M17 18l7 6 7-6M17 27l7 6 7-6" stroke-width="2.6"/>`,
  muralla: '<path class="t" d="M5 45V19h8v6h6v-6h10v6h6v-6h8v26z"/><path class="lo" d="M5 33h38M17 33v12M31 33v12M24 25v8" stroke-width="2.4"/><path class="lc" d="M15 12q9-9 18 0M9 7q15-13 30 0" stroke-width="2.8"/>',
  firme: '<circle class="lc" cx="24" cy="24" r="21.500" stroke-width="2" stroke-dasharray="5.5 5.75" opacity=".7"/><path class="t" d="M24 5l16 15-16 23L8 20z"/><path class="c" d="M24 5l8 15H16z"/><path class="o" d="M16 20h16l-8 23z" opacity=".55"/>',
  // Sombra: moverse y pelear lejos de la luz
  paso: '<path class="t" d="M34 3a12.500 12.500 0 1 0 10 20A10.500 10.500 0 0 1 34 3z"/><ellipse class="c" cx="9" cy="40" rx="3.6" ry="5.5" transform="rotate(-24 9 40)"/><ellipse class="c" cx="19" cy="31" rx="3.6" ry="5.5" transform="rotate(-24 19 31)"/><circle class="t" cx="6" cy="31.500" r="1.8"/><circle class="t" cx="16" cy="22.500" r="1.8"/>',
  zancada: '<circle class="t" cx="6" cy="39" r="4.5"/><path class="lt" d="M10 34Q22 4 37 21" stroke-width="3.8" stroke-dasharray="5 5.500"/><path class="c" d="M45 31L32 27l9-10z"/>',
  velo: '<path class="t" d="M2 24q22-21 44 0-22 21-44 0z"/><circle class="o" cx="24" cy="24" r="8.500"/><circle class="c" cx="24" cy="24" r="3.6"/><path class="lc" d="M8 43L40 5" stroke-width="4.5"/>',
  sed: '<path class="t" d="M5 3h38v7H5z"/><path class="c" d="M9 10h11l-5.500 17zM28 10h11l-5.500 17z"/><path class="t" d="M24 27c5 7 7 10 7 13a7 7 0 0 1-14 0c0-3 2-6 7-13z"/>',
  noche: `<path class="t" d="M27 3a21 21 0 1 0 18 31A18 18 0 0 1 27 3z"/>${ESTRELLA(36, 12, 7)}${ESTRELLA(42, 26, 4)}${ESTRELLA(28, 22, 3.5)}`,
  // Vida: curarse y sostener
  aliento: '<path class="t" d="M24 43C10 33 3 24 3 15a10.500 10.500 0 0 1 21-2.500A10.500 10.500 0 0 1 45 15c0 9-7 18-21 28z"/><path class="lc" d="M14 10a6.500 6.500 0 0 0-5.500 6.500" stroke-width="3.2"/>',
  respiro: `<path class="t" d="${GOTA}"/><path class="lc" d="M16 29q4-6 8 0t8 0" stroke-width="3.2"/><path class="lc" d="M18 36q3-4 6 0t6 0" stroke-width="2.6" opacity=".7"/>`,
  serena: '<path class="lt" d="M7 23a17 17 0 0 1 34 0" stroke-width="2.6" stroke-dasharray="4.5 5.200"/><path class="c" d="M24 6c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z"/><path class="t" d="M18 28h12v15H18z" opacity=".7"/><path class="t" d="M11 42h26v4H11z"/><path class="lc" d="M21 32v7" stroke-width="2.4" opacity=".7"/>',
  bendicion: `<path class="t" d="M14 45V25h-3v-7h5v4h5v-4h6v4h5v-4h5v7h-3v20z"/><path class="o" d="M20.500 45v-8a3.500 3.500 0 0 1 7 0v8z"/><path class="c" d="M21 1h6v4h4v6h-4v4h-6v-4h-4V5h4z"/>${ESTRELLA(7, 11, 5)}${ESTRELLA(41, 11, 5)}`,
  sol: `${rayos(8, 'M24 0l3 9h-6z')}<circle class="t" cx="24" cy="24" r="14"/><path class="c" d="M24 33c-6.500-5-9.500-8.500-9.500-12.500a4.800 4.800 0 0 1 9.500-1.200 4.800 4.800 0 0 1 9.500 1.200c0 4-3 7.500-9.500 12.500z"/>`,
};

/** El dibujo de un poder. Hay que mostrarlo adentro de algo que tenga los colores de su rama. */
export const glifo = (id) => `<svg class="glifo" viewBox="0 0 48 48" aria-hidden="true">${DIBUJOS[id]}</svg>`;
/** El emblema de un poder: su dibujo en un disco del color de su rama. `adentro`: lo que lleva encima, como la tecla. */
export const emblema = (id, clase = '', adentro = '') => `<i class="emblema ${clase}" style="${tinte(PODERES[id].rama)}">${glifo(id)}${adentro}</i>`;

// Dibujitos de una sola tinta, para las fichas de cada poder.
export const GOTA_KI = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .8c2.600 3.400 4 5.200 4 7a4 4 0 0 1-8 0c0-1.800 1.400-3.600 4-7z" fill="currentColor"/></svg>';
export const RELOJ = '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.800" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 3.200V6l2 1.400" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
export const CANDADO = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.500 5.500V4a2.500 2.500 0 0 1 5 0v1.500" fill="none" stroke="currentColor" stroke-width="1.600"/><rect x="2" y="5.500" width="8" height="5.700" rx="1" fill="currentColor"/></svg>';
