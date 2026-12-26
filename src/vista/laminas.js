// Ilustraciones en SVG para la pantalla del héroe: él de cuerpo entero y las piezas de su equipo.
import { EVOLUCIONES, TRAJES as ROPERO } from '../datos.js';
import { C } from './plano.js';
import { evolucion } from '../reglas/heroe.js';

// Tonos de cada nivel, de la madera gastada a la luz celestial: claro, medio, oscuro y detalle.
const TONOS = [
  ['#c9a777', '#8f6a42', '#4f3722', '#6b4a2c'], ['#e6d3b0', '#b08a5c', '#5e442b', '#8a5a30'], ['#dfe6ea', '#98a4ab', '#4c575e', '#8a5a30'], ['#ffffff', '#b9c9d6', '#5b7086', '#3f6fae'],
  ['#f0dcff', '#a873e0', '#4f2d7d', '#6fe3e1'], ['#ffe9bd', '#ff9d3c', '#9c3d14', '#ffffff'], ['#ffffff', '#bfe6ff', '#5aa2e6', '#fff3a8'], ['#ffffff', '#fff6c8', '#ffd35c', '#bff4ff'],
];
/** En qué etapa está una pieza según su nivel: 0 humilde (palo, trapo, cuero), 1 forjada, 2 con runas y brasa, 3 de pura luz. Cada etapa se dibuja distinto. */
export const etapa = (grado) => Math.min(3, Math.floor((grado - 1) / 2));
const chispa = (x, y, r, color) => `<path d="M${x} ${y - r}l${r * 0.28} ${r * 0.72} ${r * 0.72} ${r * 0.28} ${-r * 0.72} ${r * 0.28} ${-r * 0.28} ${r * 0.72} ${-r * 0.28} ${-r * 0.72} ${-r * 0.72} ${-r * 0.28} ${r * 0.72} ${-r * 0.28}z" fill="${color}"/>`;

// Lo humilde, con lo que se empieza: un palo, una remera gastada, vendas, ojotas. El segundo nivel le suma algo (clavos, una correa).
const HUMILDES = {
  arma: ([c, m, o, d], g) => `
    <path d="M9 55 15 60 57 12 55 6 49 7z" fill="${o}"/><path d="M11 55 14 57 54 11 53 9z" fill="${c}"/><path d="m30 34 6-9 3 3-6 9z" fill="${m}"/>
    <circle cx="24" cy="43" r="3" fill="${o}"/><circle cx="41" cy="23" r="2.5" fill="${o}"/><path d="m13 51 5 5M16 47l5 5" stroke="${d}" stroke-width="2.500"/>
    ${g > 1 ? `<path d="M44 5 60 9 55 26 39 22z" fill="${m}"/><path d="M44 5 60 9 58 14 42 10z" fill="${c}"/><circle cx="47" cy="13" r="2" fill="#e3e7ea"/><circle cx="54" cy="15" r="2" fill="#e3e7ea"/><circle cx="46" cy="20" r="2" fill="#e3e7ea"/><circle cx="53" cy="21" r="2" fill="#e3e7ea"/>` : ''}`,
  armadura: ([c, m, o, d], g) => `
    <path d="M20 9 5 17l5 13 8-3v29l5-3 4 4 5-4 5 4 4-4 5 3V27l8 3 5-13-15-8c-3 5-21 5-24 0z" fill="${o}"/><path d="M21 12 9 18l3 8 9-3z" fill="${c}"/>
    <path d="M21 13c3 5 8 6 11 6v34l-4-3-4 3-5-2V26z" fill="${m}"/><path d="M37 33h9v9h-9z" fill="${c}" stroke="${d}" stroke-width="1.500" stroke-dasharray="2 2"/><path d="m22 40 6 5M24 30l5 3" stroke="${d}" stroke-width="2"/>
    ${g > 1 ? `<path d="M19 12 47 50" stroke="${d}" stroke-width="5"/><path d="M19 12 47 50" stroke="${c}" stroke-width="1.500" stroke-dasharray="3 4"/><circle cx="33" cy="31" r="3.500" fill="#e3e7ea"/>` : ''}`,
  amuleto: ([c, m, o, d], g) => `
    <path d="M14 4c2 16 9 24 18 26s16-10 18-26" fill="none" stroke="${o}" stroke-width="3"/>
    ${g > 1 ? `<path d="M24 32h16c2 12-2 24-8 30-6-6-10-18-8-30z" fill="${o}"/><path d="M27 34h6v24c-4-6-7-15-6-24z" fill="${c}"/><path d="M24 32h16v5H24z" fill="${d}"/>`
    : `<path d="M24 36c2-6 14-7 17 0 4 8 1 18-8 20-10 1-13-10-9-20z" fill="${m}"/><path d="M26 38c2-4 8-5 11-2-5 1-9 5-10 12-2-3-2-7-1-10z" fill="${c}"/><path d="m27 34 10 3M26 46l14-2" stroke="${d}" stroke-width="2"/>`}`,
  casco: ([c, m, o, d], g) => `
    <path d="M32 5C17 6 9 20 10 38L8 58h14l2-18c2-8 14-8 16 0l2 18h14l-2-20C55 20 47 6 32 5z" fill="${o}"/><path d="M32 8C20 9 13 21 13 38l-1 17h7l2-16c1-8 5-12 11-13z" fill="${m}"/>
    <path d="M32 8v18c-6 1-10 5-11 13" fill="none" stroke="${c}" stroke-width="2"/><path d="m44 50 5-8 4 9z" fill="#0a0d13"/><path d="m40 22 6 4M17 30l5 2" stroke="${d}" stroke-width="2"/>${g > 1 ? `<path d="M11 36h42v5H11z" fill="${d}"/>` : ''}`,
  guantes: ([c, m, o, d], g) => `
    <path d="M20 60V40l-8-10 5-4 7 6V14l6-2 2 14 1-18h6l1 18 3-14 6 2-2 18 4-8 5 3-6 20v18z" fill="${o}"/>
    <path d="M19 44h27M19 50h27M20 38l24-4M22 30l20-3" stroke="${c}" stroke-width="3.500"/><path d="M19 56h27" stroke="${m}" stroke-width="3.500"/>${g > 1 ? `<path d="M19 42h27v6H19z" fill="${d}"/><circle cx="32" cy="45" r="2" fill="#e3e7ea"/>` : ''}`,
  rodilleras: ([c, m, o, d], g) => `
    <path d="M18 6h28l-2 14 4 10-4 12 2 16H18l2-16-4-12 4-10z" fill="${o}"/><path d="M17 23h30v16H17z" fill="${m}"/><path d="M17 27h30M17 35h30" stroke="${c}" stroke-width="2.500"/>
    <path d="m46 30 9-5M46 33l9 4" stroke="${d}" stroke-width="2.500"/>${g > 1 ? `<path d="m32 24 7 7-7 7-7-7z" fill="${d}"/>` : ''}`,
  botas: ([c, m, o, d], g) => `
    <path d="M6 50h52c4 0 4 9 0 9H6z" fill="${o}"/><path d="M6 50h52v3H6z" fill="${c}"/><path d="M16 50 30 28l15 22" fill="none" stroke="${m}" stroke-width="5"/><path d="M25 38h11" stroke="${d}" stroke-width="3"/>
    ${g > 1 ? `<path d="M12 50c0-10 6-18 14-22l8 6 12 16z" fill="${m}" opacity=".9"/><path d="M12 50c0-10 6-18 14-22l3 2c-8 5-11 12-11 20z" fill="${c}"/>` : ''}`,
  escudo: ([c, m, o, d], g) => `
    <circle cx="32" cy="32" r="27" fill="${o}"/><circle cx="32" cy="32" r="23" fill="${m}"/><path d="M20 12v40M32 9v46M44 12v40" stroke="${o}" stroke-width="2"/>
    <path d="M12 22c12 5 28 5 40 0M12 42c12-5 28-5 40 0" fill="none" stroke="${d}" stroke-width="3.500"/><circle cx="32" cy="32" r="${g > 1 ? 7 : 4}" fill="${g > 1 ? '#c9d0d4' : c}"/>`,
};

const PIEZAS = {
  arma: ([c, m, o, d], g) => `
    ${g > 3 ? `<path d="M49 3 62 15 27 52 16 41z" fill="${m}" opacity=".28"/>` : ''}
    <path d="M56 5 59 8 57 18 28 45 20 37 46 8z" fill="${o}"/><path d="M56 5 46 8 20 37 24 41z" fill="${c}"/><path d="M56 5 59 8 57 18 28 45 24 41z" fill="${m}"/>
    <path d="M12 33 17 30 35 48 32 53 28 51 14 37z" fill="${o}"/><path d="M13 33 16 31 33 48 31 50z" fill="${d}"/>
    <path d="M18 41 23 46 11 58 6 53z" fill="#4a2f1a"/><path d="m15 45 4 4M12 48l4 4" stroke="#c9a070" stroke-width="2"/>
    <circle cx="8" cy="56" r="5" fill="${o}"/><circle cx="8" cy="56" r="3" fill="${d}"/>${g > 2 ? `<circle cx="24" cy="41" r="3" fill="#fff" opacity=".85"/>` : ''}`,
  armadura: ([c, m, o, d], g) => `
    <path d="M20 8 6 14 4 28l9 4v24l19 6 19-6V32l9-4-2-14-14-6c-3 7-21 7-24 0z" fill="${o}"/>
    <path d="M20 11 9 16 7 26l8 3 5-8z" fill="${c}"/><path d="M44 11l11 5 2 10-8 3-5-8z" fill="${m}"/>
    <path d="M20 13c3 7 9 8 12 8v37l-16-5V30z" fill="${m}"/><path d="M44 13c-3 7-9 8-12 8v37l16-5V30z" fill="${o}" opacity=".55"/>
    <path d="M20 13c2 5 5 7 9 8L18 40l-2-10z" fill="${c}" opacity=".8"/><path d="M17 42c10 4 20 4 30 0M17 49c10 4 20 4 30 0" stroke="${o}" stroke-width="2.500" fill="none"/>
    <path d="m32 25 6 6-6 9-6-9z" fill="${o}"/><path d="m32 27 4 4-4 6-4-6z" fill="${d}"/>${g > 3 ? `<path d="M6 14 2 4l12 7zM58 14l4-10-12 7z" fill="${c}"/>` : ''}`,
  amuleto: ([c, m, o, d], g) => `
    <path d="M12 3c1 17 9 27 20 27S51 20 52 3" fill="none" stroke="${o}" stroke-width="5"/><path d="M12 3c1 17 9 27 20 27S51 20 52 3" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="3 3"/>
    <circle cx="32" cy="43" r="${g > 3 ? 19 : 17}" fill="${o}"/><circle cx="32" cy="43" r="14" fill="${m}"/><path d="M22 34a14 14 0 0 1 18-2" stroke="${c}" stroke-width="3" fill="none"/>
    <path d="m32 32 9 11-9 13-9-13z" fill="${o}"/><path d="m32 34 7 9-7 10z" fill="${d}"/><path d="m32 34-7 9 7 10z" fill="#fff" opacity=".75"/>
    ${g > 2 ? `<circle cx="15" cy="43" r="3" fill="${c}"/><circle cx="49" cy="43" r="3" fill="${c}"/><circle cx="32" cy="60" r="3" fill="${c}"/>` : ''}`,
  casco: ([c, m, o, d], g) => `
    ${g > 3 ? `<path d="M12 24 3 6l17 9zM52 24 61 6 44 15z" fill="${c}"/>` : ''}<path d="M32 4C15 4 9 18 9 32v18l12 9V40h22v19l12-9V32C55 18 49 4 32 4z" fill="${o}"/>
    <path d="M32 7C18 7 12 19 12 32v16l6 5V36h14z" fill="${c}"/><path d="M32 7c14 0 20 12 20 25v16l-6 5V36H32z" fill="${m}"/><path d="M29 5h6v42l-3 5-3-5z" fill="${d}"/><path d="M17 32h12v5H17zM35 32h12v5H35z" fill="#140d0a"/>`,
  guantes: ([c, m, o, d], g) => `
    <path d="M17 60V44L8 32l5-5 8 6-3-21 6-2 4 15 0-19 7 0 1 19 5-17 6 2-3 21 5-11 6 3-7 23v14z" fill="${o}"/>
    <path d="M20 44 12 32l2-2 10 7-4-23 2-1 6 19V8h3v36z" fill="${c}"/><path d="M31 8h3l1 24 6-21 3 1-4 26 7-13 3 1-7 22v0H31z" fill="${m}"/><path d="M18 46h28v13H18z" fill="${m}"/><path d="M18 46h28v4H18z" fill="${d}"/>${g > 2 ? `<circle cx="32" cy="39" r="4" fill="${d}"/>` : ''}`,
  rodilleras: ([c, m, o, d], g) => `
    <path d="M14 4h36l-3 16 5 10-6 12 1 18H17l1-18-6-12 5-10z" fill="${o}"/><path d="M18 7h14v11H20zM21 44h11v13H21z" fill="${c}"/><path d="M32 7h14l-2 11H32zM32 44h11v13H32z" fill="${m}"/>
    <path d="M32 17 17 22l-2 8 6 10 11 4z" fill="${c}"/><path d="M32 17l15 5 2 8-6 10-11 4z" fill="${m}"/><path d="m32 23 6 7-6 8-6-8z" fill="${d}"/>${g > 3 ? `<path d="M32 14 28 2h8z" fill="${d}"/>` : ''}`,
  botas: ([c, m, o, d], g) => `
    ${g > 3 ? `<path d="M40 20 62 6 56 22 62 26 42 34z" fill="${c}"/>` : ''}<path d="M12 4h30v30l16 10c4 3 4 8 3 14H10l2-24z" fill="${o}"/>
    <path d="M16 8h11v28l-3 15H14l2-17z" fill="${c}"/><path d="M27 8h11v28l16 10c3 2 3 4 3 6H24l3-16z" fill="${m}"/><path d="M13 8h28v7H13z" fill="${d}"/>
    <path d="M10 53h51v7H10z" fill="#2b1c12"/><path d="M27 26h11M27 33h11" stroke="${o}" stroke-width="3"/>${g > 2 ? `<circle cx="46" cy="46" r="3" fill="${d}"/>` : ''}`,
  escudo: ([c, m, o, d], g) => `
    <path d="M32 2 57 11c2 24-7 41-25 51C14 52 5 35 7 11z" fill="${o}"/><path d="M32 7 11 14c-1 19 6 32 21 42z" fill="${c}"/><path d="M32 7l21 7c1 19-6 32-21 42z" fill="${m}"/>
    <path d="m32 17 9 13-9 15-9-15z" fill="${o}"/><path d="m32 21 6 9-6 10-6-10z" fill="${d}"/>${g > 2 ? `<circle cx="17" cy="20" r="2.5" fill="${o}"/><circle cx="47" cy="20" r="2.5" fill="${o}"/>` : ''}`,
};

// Las otras armas, paradas: el puño en (0, 0) y la punta hacia arriba. Sirven para el casillero y para la mano del héroe.
const PALO = (desde, hasta) => `<path d="M-4 ${desde}h8V${hasta}h-8z" fill="#4a2f1a"/><path d="M-4 ${desde}h3V${hasta}h-3z" fill="#8a5a30"/>`;
const ARMAS_SVG = {
  daga: { medio: -22, escala: 0.62, dibujo: ([c, m, o, d]) => `<path d="M-13-8C-15-40-8-62 6-78 12-54 14-34 12-8z" fill="${o}"/><path d="M-9-8C-11-38-6-56 5-70L2-8z" fill="${c}"/><path d="M5-70C9-50 10-32 9-8H2z" fill="${m}"/><path d="M-21-9h42l-5 10h-32z" fill="${d}"/><path d="M-6 1H6v22H-6z" fill="#4a2f1a"/><circle cy="27" r="8" fill="${o}"/><circle cy="27" r="4" fill="${d}"/>` },
  hacha: { medio: -34, escala: 0.5, dibujo: ([c, m, o, d]) => `${PALO(32, -102)}<path d="M2-92C18-90 30-102 36-110 54-84 52-52 34-34 30-46 18-52 2-50z" fill="${o}"/><path d="M4-86C18-85 28-92 34-100 38-88 38-78 36-70H4z" fill="${c}"/><path d="M4-70h40C43-60 40-50 34-43 28-52 18-57 4-56z" fill="${m}"/><path d="M-3-84-26-72l23 14z" fill="${m}"/><path d="M-7-90H7v44H-7z" fill="${d}"/>` },
  pica: { medio: -40, escala: 0.44, dibujo: ([c, m, o, d]) => `${PALO(48, -82)}<path d="M0-134C18-112 18-94 8-78H-8C-18-94-18-112 0-134z" fill="${o}"/><path d="M0-124C-12-108-12-96-5-83H0z" fill="${c}"/><path d="M0-124C12-108 12-96 5-83H0z" fill="${m}"/><path d="M-9-80H9v12H-9z" fill="${d}"/><path d="M7-68 26-50 12-54 14-36 4-58z" fill="${d}"/>` },
  mazo: { medio: -36, escala: 0.52, dibujo: ([c, m, o, d]) => `${PALO(32, -62)}<path d="M-36-104h72l6 10v28l-6 10h-72l-6-10v-28z" fill="${o}"/><path d="M-32-99H0v38h-32l-5-8v-22z" fill="${c}"/><path d="M0-99h32l5 8v22l-5 8H0z" fill="${m}"/><path d="M-8-108H8v56H-8z" fill="${d}"/><circle cy="28" r="7" fill="${o}"/>` },
  arco: { medio: 0, escala: 0.44, dibujo: ([c, m, o, d]) => `<path d="M-10-64V64" stroke="#fff6dd" stroke-width="2.500"/><path d="M-10-66C38-50 38 50-10 66" fill="none" stroke="${o}" stroke-width="15" stroke-linecap="round"/><path d="M-10-66C38-50 38 50-10 66" fill="none" stroke="${m}" stroke-width="8" stroke-linecap="round"/><path d="M-10-66C14-58 25-34 26-10" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M18-14h16v28H18z" fill="#4a2f1a"/><circle cx="-10" cy="-66" r="6" fill="${d}"/><circle cx="-10" cy="66" r="6" fill="${d}"/>` },
};

/** El dibujo de una pieza. Cambia con su nivel: humilde, forjada, con resplandor de runas y brasa, y al final hecha de luz, con chispas y su campo de fuerza. */
export function laminaPieza({ ranura, grado, clase }) {
  const tonos = TONOS[grado - 1];
  const e = etapa(grado);
  const arma = ranura === 'arma' && ARMAS_SVG[clase];
  const dibujo = arma ? `<g transform="translate(32 32) rotate(45) scale(${arma.escala}) translate(0 ${-arma.medio})">${arma.dibujo(tonos)}</g>` : (e ? PIEZAS : HUMILDES)[ranura](tonos, grado);
  const halo = e < 2 ? '' : `<defs><radialGradient id="pz${grado}"><stop offset="0" stop-color="${tonos[1]}" stop-opacity="${e === 3 ? 0.8 : 0.5}"/><stop offset="1" stop-color="${tonos[1]}" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="32" fill="url(#pz${grado})"/>`;
  const campo = e === 3 && ranura !== 'arma' ? `<path d="M32 1 59 16v32L32 63 5 48V16z" fill="${tonos[1]}" opacity=".16"/><path d="M32 1 59 16v32L32 63 5 48V16z" fill="none" stroke="${tonos[0]}" stroke-width="1.500" opacity=".85"/><path d="M32 7 54 19v26L32 57 10 45V19z" fill="none" stroke="${tonos[3]}" stroke-width="1" stroke-dasharray="4 3" opacity=".8"/>` : '';
  const filo = e === 3 && ranura === 'arma' && !arma ? '<path d="M55 7 25 40" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".9"/>' : '';
  const chispas = e === 2 ? chispa(9, 12, 4, tonos[0]) + chispa(54, 52, 3.5, tonos[0]) : e === 3 ? chispa(8, 10, 6, '#fff') + chispa(56, 50, 5, '#fff') + chispa(52, 9, 3.5, tonos[3]) + chispa(11, 54, 3.5, tonos[3]) : '';
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${halo}${campo}${dibujo}${filo}${chispas}</svg>`;
}

// Una fila por evolución: capa, capa en sombra, ropa, ropa en sombra, ojos y aura.
const TRAJES = [
  ['#6b4d33', '#46301f', '#8a6a4a', '#5f472f', '#3a2413', '#ffb658'], ['#8f3226', '#571a14', '#9b7043', '#66472a', '#3a2413', '#ffb658'],
  ['#38587f', '#1f3550', '#6d7a85', '#444f58', '#16324a', '#ffc46b'], ['#35244b', '#1c1129', '#4a3f5e', '#2c2439', '#e2b8ff', '#c58bff'],
  ['#c9531c', '#7a2a0d', '#d9a441', '#8f6420', '#ffffff', '#ff9d3c'],
];

/** El héroe de frente y de cuerpo entero, con su evolución y lo que lleva puesto. */
export function laminaHeroe({ nivel, piezas, traje, alas }) {
  const e = EVOLUCIONES.indexOf(evolucion({ nivel }));
  const t = ROPERO[traje];
  const [,,,, ojos, aura] = TRAJES[e];
  const [capa, capaO, ropa, ropaO] = t ? [C[t.capa][1], C[t.capa][2], C[t.ropa][1], C[t.ropa][2]] : TRAJES[e];
  const metal = piezas.armadura && etapa(piezas.armadura.grado) > 0 && TONOS[piezas.armadura.grado - 1]; // la remera y el cuero no son chapa
  const campo = piezas.armadura && etapa(piezas.armadura.grado) === 3 && TONOS[piezas.armadura.grado - 1];
  const hoja = piezas.arma ? TONOS[piezas.arma.grado - 1] : TONOS[2];
  const palo = piezas.arma && etapa(piezas.arma.grado) === 0;
  const enMano = ARMAS_SVG[piezas.arma?.clase];
  const bota = piezas.botas && TONOS[piezas.botas.grado - 1];
  const joya = piezas.amuleto && TONOS[piezas.amuleto.grado - 1];
  const [pc, pm, po] = metal || [ropa, ropa, ropaO]; // sin armadura, o con una de tela o cuero, se ve su ropa. Con `??` la de cuero rompía la ficha entera
  return `<svg viewBox="0 0 220 300" aria-hidden="true">
    <defs><radialGradient id="lam-a"><stop offset="0" stop-color="${aura}" stop-opacity=".5"/><stop offset="1" stop-color="${aura}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="110" cy="150" rx="${84 + e * 6}" ry="${120 + e * 7}" fill="url(#lam-a)" opacity="${0.35 + e * 0.15}"/>
    <ellipse cx="110" cy="284" rx="62" ry="10" fill="#000" opacity=".55"/>
    ${campo ? `<ellipse cx="110" cy="156" rx="84" ry="132" fill="${campo[1]}" opacity=".13"/><ellipse cx="110" cy="156" rx="84" ry="132" fill="none" stroke="${campo[0]}" stroke-width="2" opacity=".8"/><ellipse cx="110" cy="156" rx="76" ry="122" fill="none" stroke="${campo[3]}" stroke-width="1.500" stroke-dasharray="7 6" opacity=".7"/>` : ''}
    ${e === 4 ? [[40, 90], [180, 70], [30, 170], [192, 160], [60, 40], [160, 34]].map(([x, y]) => `<path d="m${x} ${y - 7} 4 7-4 7-4-7z" fill="#ffe9bd"/>`).join('') : ''}
    ${alas ? [1, -1].map((l) => `<g transform="translate(110 0) scale(${l} 1)"><path d="M22 118C40 60 74 30 106 18 104 44 100 58 94 70c6 0 8 0 12-2-4 22-12 34-22 44 6 2 8 2 12 1-10 22-36 38-66 36z" fill="#241c1a"/><path d="M24 118C42 72 70 44 98 28 88 60 70 92 26 134z" fill="#ff9d3c" opacity=".85"/><path d="M24 118C42 80 62 58 84 44 72 74 54 98 26 124z" fill="#ffe2a1"/></g>`).join('') : ''}
    <path d="M78 96 44 ${e ? 262 : 226} 66 ${e ? 272 : 232} 88 ${e ? 262 : 226} 110 ${e ? 274 : 236} 132 ${e ? 262 : 226} 154 ${e ? 272 : 232} 176 ${e ? 262 : 226} 142 96z" fill="${capaO}"/>
    <path d="M78 96 44 ${e ? 262 : 226} 66 ${e ? 272 : 232} 90 120z" fill="${capa}"/>
    <path d="M86 184h20l-2 78H82z" fill="${ropaO}"/><path d="M114 184h20l4 78h-22z" fill="${ropaO}"/><path d="M86 184h9l-3 78H82z" fill="${ropa}"/><path d="M114 184h8l2 78h-8z" fill="${ropa}"/>
    <path d="M78 246h27v32H70c0-8 6-10 8-14z" fill="#2b1c12"/><path d="M115 246h27v18c2 4 8 6 8 14h-35z" fill="#2b1c12"/>${bota ? `<path d="M78 246h27v24H72c2-6 4-10 6-14zM115 246h27v12c2 4 5 7 7 12h-34z" fill="${bota[1]}"/><path d="M78 246h9v24H72c2-6 4-10 6-14zM115 246h9v24h-9z" fill="${bota[0]}"/><path d="M77 244h29v7H77zM114 244h29v7h-29z" fill="${bota[3]}"/>` : ''}${e > 1 || metal ? `<path d="M80 226h24v22H80zM116 226h24v22h-24z" fill="${pm}"/><path d="M80 226h9v22h-9zM116 226h9v22h-9z" fill="${pc}"/>` : ''}
    <path d="M74 100c10-8 62-8 72 0l-6 52 6 48c-24 10-48 10-72 0l6-48z" fill="${ropaO}"/><path d="M74 100c8-6 20-7 36-7v112c-14 0-26-2-36-5l6-48z" fill="${ropa}"/>
    ${metal ? `<path d="M80 98c18-7 42-7 60 0l-5 50c-16 9-34 9-50 0z" fill="${po}"/><path d="M80 98c10-4 20-5 30-5v62c-9 0-17-2-25-7z" fill="${pm}"/><path d="M84 101c6-3 12-4 18-4l-10 44-5-3z" fill="${pc}" opacity=".85"/><path d="M85 148c16 9 34 9 50 0l3 24c-18 8-38 8-56 0z" fill="${po}"/><path d="M82 160c18 8 38 8 56 0" stroke="${pc}" stroke-width="2" fill="none"/>` : `<path d="M96 95l14 26 14-26" fill="none" stroke="#e9c9a0" stroke-width="5"/>`}
    <path d="M78 166h64v11H78z" fill="#3b2616"/><path d="M103 164h14v15h-14z" fill="#e8b64a"/><path d="M107 168h6v7h-6z" fill="#3b2616"/>
    <path d="M76 100 56 142l16 26 12-9-8-19 14-30z" fill="${ropaO}"/><path d="M144 100l20 42-16 26-12-9 8-19-14-30z" fill="${ropaO}"/>
    <path d="M62 100c4-14 24-16 30-6l-6 24c-10 4-20 2-26-4z" fill="${po}"/><path d="M64 100c4-10 18-12 24-6l-14 20c-4 0-8-1-11-4z" fill="${pc}"/><path d="M158 100c-4-14-24-16-30-6l6 24c10 4 20 2 26-4z" fill="${po}"/><path d="M134 95c8-4 18 0 21 6l-6 12-13 1z" fill="${pm}"/>
    ${enMano ? `<g transform="translate(160 172) rotate(8) scale(${enMano === ARMAS_SVG.arco ? 1.3 : 1.05})">${enMano.dibujo(hoja)}</g>` : palo ? `<g transform="rotate(8 156 164)"><path d="M160 196 162 46 170 40 174 48 171 196z" fill="${hoja[2]}"/><path d="M162 194 164 48 168 46 166 194z" fill="${hoja[0]}"/><circle cx="167" cy="96" r="4" fill="${hoja[2]}"/></g>` : `<g transform="rotate(8 156 164)"><path d="m156 160 9-122 6-14 6 14-3 124z" fill="${hoja[2]}"/><path d="m159 160 8-122 4-14 1 138z" fill="${hoja[0]}"/><path d="m171 24 6 14-3 122h-3z" fill="${hoja[1]}"/><path d="M142 158h46l-5 9h-36z" fill="${hoja[3]}"/><path d="M161 167h9v24h-9z" fill="#4a2f1a"/><circle cx="165.500" cy="195" r="6" fill="${hoja[1]}"/></g>`}
    <circle cx="154" cy="172" r="8.500" fill="#2b1c12"/>
    <path d="M22 132 58 122l36 10c0 40-14 60-36 72-22-12-36-32-36-72z" fill="#1c1612"/><path d="M27 136 58 127l31 9c0 34-12 51-31 62-19-11-31-28-31-62z" fill="${e >= 4 ? '#e8b64a' : e >= 2 ? '#8d99a1' : '#8a5a30'}"/><path d="M27 136 58 127v71c-19-11-31-28-31-62z" fill="#fff" opacity=".16"/><path d="m58 143 13 17-13 22-13-22z" fill="#1c1612"/><path d="m58 148 9 12-9 16-9-16z" fill="${aura}"/>
    <path d="M100 82h20v16c-6 5-14 5-20 0z" fill="#c99f74"/>
    <path d="M84 58c0-24 52-24 52 0 0 20-8 36-26 36S84 78 84 58z" fill="#e9c9a0"/><path d="M110 40c26 0 28 12 26 26-2 16-10 28-26 28z" fill="#c99f74" opacity=".55"/>
    <path d="M94 65h9M117 65h9" stroke="${ojos}" stroke-width="${e >= 3 ? 5 : 4}" stroke-linecap="round"/>${e >= 3 ? `<path d="M92 65h13M115 65h13" stroke="${aura}" stroke-width="9" opacity=".3" stroke-linecap="round"/>` : ''}<path d="M103 81h14" stroke="#8a5f40" stroke-width="2.500" stroke-linecap="round"/>
    ${e < 2 ? `<path d="M80 60c-4-34 64-38 60 0-4-10-8-14-14-16-8 6-22 6-32 2-6 2-10 6-14 14z" fill="#5b3a20"/><path d="M84 50c4-18 30-22 40-12-14 0-24 4-40 12z" fill="#7d5330"/>` : `<path d="M110 14c-28 2-38 26-34 62l12 14c-8-26-2-42 22-44 24 2 30 18 22 44l12-14c4-36-6-60-34-62z" fill="${capaO}"/><path d="M110 14c-28 2-38 26-34 62l8 8c-5-32 4-50 26-56z" fill="${capa}"/>`}
    ${e === 4 ? '<path d="M82 34 86 6l12 16 12-20 12 20 12-16 4 28c-18-8-38-8-56 0z" fill="#e8b64a"/><path d="M82 34 86 6l12 16 12-20v26c-10 0-20 2-28 6z" fill="#ffe9bd"/>' : ''}
    ${joya ? `<path d="M92 96c4 14 10 20 18 20s14-6 18-20" fill="none" stroke="${joya[0]}" stroke-width="2.500"/><path d="m110 112 7 8-7 11-7-11z" fill="${joya[2]}"/><path d="m110 115 5 6-5 7-5-7z" fill="${joya[1]}"/>` : ''}
  </svg>`;
}
