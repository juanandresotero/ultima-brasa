// Las piezas del equipo: su ícono pintado (piezas-pintadas.js) y, en SVG, las armas que el héroe lleva en la mano (lamina-heroe.js).
import { ARMAS_CLASE } from './laminas-clase.js';
import { cualPintada, pintada, TINTES } from './piezas-pintadas.js';

// Tonos de cada nivel, de la madera gastada a la luz celestial: claro, medio, oscuro y detalle.
export const TONOS = [
  ['#c9a777', '#8f6a42', '#4f3722', '#6b4a2c'], ['#e6d3b0', '#b08a5c', '#5e442b', '#8a5a30'], ['#dfe6ea', '#98a4ab', '#4c575e', '#8a5a30'], ['#ffffff', '#b9c9d6', '#5b7086', '#3f6fae'],
  ['#f0dcff', '#a873e0', '#4f2d7d', '#6fe3e1'], ['#ffe9bd', '#ff9d3c', '#9c3d14', '#ffffff'], ['#ffffff', '#bfe6ff', '#5aa2e6', '#fff3a8'], ['#ffffff', '#fff6c8', '#ffd35c', '#bff4ff'],
];
/** En qué etapa está una pieza según su nivel: 0 humilde (palo, trapo, cuero), 1 forjada, 2 con runas y brasa, 3 de pura luz. */
export const etapa = (grado) => Math.min(3, Math.floor((grado - 1) / 2));
const chispa = (x, y, r, color) => `<path d="M${x} ${y - r}l${r * 0.28} ${r * 0.72} ${r * 0.72} ${r * 0.28} ${-r * 0.72} ${r * 0.28} ${-r * 0.28} ${r * 0.72} ${-r * 0.28} ${-r * 0.72} ${-r * 0.72} ${-r * 0.28} ${r * 0.72} ${-r * 0.28}z" fill="${color}"/>`;

// Las otras armas, paradas: el puño en (0, 0) y la punta hacia arriba. Van en la mano del héroe.
const PALO = (desde, hasta) => `<path d="M-4 ${desde}h8V${hasta}h-8z" fill="#4a2f1a"/><path d="M-4 ${desde}h3V${hasta}h-3z" fill="#8a5a30"/>`;
export const ARMAS_SVG = {
  ...ARMAS_CLASE,
  daga: { medio: -22, escala: 0.62, dibujo: ([c, m, o, d]) => `<path d="M-13-8C-15-40-8-62 6-78 12-54 14-34 12-8z" fill="${o}"/><path d="M-9-8C-11-38-6-56 5-70L2-8z" fill="${c}"/><path d="M5-70C9-50 10-32 9-8H2z" fill="${m}"/><path d="M-21-9h42l-5 10h-32z" fill="${d}"/><path d="M-6 1H6v22H-6z" fill="#4a2f1a"/><circle cy="27" r="8" fill="${o}"/><circle cy="27" r="4" fill="${d}"/>` },
  hacha: { medio: -34, escala: 0.5, dibujo: ([c, m, o, d]) => `${PALO(32, -102)}<path d="M2-92C18-90 30-102 36-110 54-84 52-52 34-34 30-46 18-52 2-50z" fill="${o}"/><path d="M4-86C18-85 28-92 34-100 38-88 38-78 36-70H4z" fill="${c}"/><path d="M4-70h40C43-60 40-50 34-43 28-52 18-57 4-56z" fill="${m}"/><path d="M-3-84-26-72l23 14z" fill="${m}"/><path d="M-7-90H7v44H-7z" fill="${d}"/>` },
  pica: { medio: -40, escala: 0.44, dibujo: ([c, m, o, d]) => `${PALO(48, -82)}<path d="M0-134C18-112 18-94 8-78H-8C-18-94-18-112 0-134z" fill="${o}"/><path d="M0-124C-12-108-12-96-5-83H0z" fill="${c}"/><path d="M0-124C12-108 12-96 5-83H0z" fill="${m}"/><path d="M-9-80H9v12H-9z" fill="${d}"/><path d="M7-68 26-50 12-54 14-36 4-58z" fill="${d}"/>` },
  mazo: { medio: -36, escala: 0.52, dibujo: ([c, m, o, d]) => `${PALO(32, -62)}<path d="M-36-104h72l6 10v28l-6 10h-72l-6-10v-28z" fill="${o}"/><path d="M-32-99H0v38h-32l-5-8v-22z" fill="${c}"/><path d="M0-99h32l5 8v22l-5 8H0z" fill="${m}"/><path d="M-8-108H8v56H-8z" fill="${d}"/><circle cy="28" r="7" fill="${o}"/>` },
  arco: { medio: 0, escala: 0.44, dibujo: ([c, m, o, d]) => `<path d="M-10-64V64" stroke="#fff6dd" stroke-width="2.500"/><path d="M-10-66C38-50 38 50-10 66" fill="none" stroke="${o}" stroke-width="15" stroke-linecap="round"/><path d="M-10-66C38-50 38 50-10 66" fill="none" stroke="${m}" stroke-width="8" stroke-linecap="round"/><path d="M-10-66C14-58 25-34 26-10" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M18-14h16v28H18z" fill="#4a2f1a"/><circle cx="-10" cy="-66" r="6" fill="${d}"/><circle cx="-10" cy="66" r="6" fill="${d}"/>` },
};

/** El dibujo de una pieza: su cuadro pintado, con el color de su nivel. De las runas para arriba suma un resplandor, y las de luz, chispas. */
export function laminaPieza(p) {
  const tonos = TONOS[p.grado - 1];
  const e = etapa(p.grado);
  const atras = e < 2 ? '' : `<defs><radialGradient id="pz${p.grado}"><stop offset="0" stop-color="${tonos[1]}" stop-opacity="${e === 3 ? 0.75 : 0.5}"/><stop offset="1" stop-color="${tonos[1]}" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="32" fill="url(#pz${p.grado})"/>`;
  const adelante = e === 2 ? chispa(9, 12, 4, tonos[0]) + chispa(54, 52, 3.5, tonos[0]) : e === 3 ? chispa(8, 10, 6, '#fff') + chispa(56, 50, 5, '#fff') + chispa(52, 9, 3.5, tonos[3]) : '';
  return pintada(cualPintada(p, e), { atras, adelante, tinte: TINTES[p.grado - 1] });
}
