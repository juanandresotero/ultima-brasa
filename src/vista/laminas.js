// Ilustraciones en SVG de las piezas del equipo. Lo propio de cada clase está en laminas-clase.js, y el héroe entero, en lamina-heroe.js.
import { ARMAS_CLASE, MANO_CLASE, ROPA_CLASE, TELA } from './laminas-clase.js';

// Tonos de cada nivel, de la madera gastada a la luz celestial: claro, medio, oscuro y detalle.
export const TONOS = [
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
export const ARMAS_SVG = {
  ...ARMAS_CLASE,
  daga: { medio: -22, escala: 0.62, dibujo: ([c, m, o, d]) => `<path d="M-13-8C-15-40-8-62 6-78 12-54 14-34 12-8z" fill="${o}"/><path d="M-9-8C-11-38-6-56 5-70L2-8z" fill="${c}"/><path d="M5-70C9-50 10-32 9-8H2z" fill="${m}"/><path d="M-21-9h42l-5 10h-32z" fill="${d}"/><path d="M-6 1H6v22H-6z" fill="#4a2f1a"/><circle cy="27" r="8" fill="${o}"/><circle cy="27" r="4" fill="${d}"/>` },
  hacha: { medio: -34, escala: 0.5, dibujo: ([c, m, o, d]) => `${PALO(32, -102)}<path d="M2-92C18-90 30-102 36-110 54-84 52-52 34-34 30-46 18-52 2-50z" fill="${o}"/><path d="M4-86C18-85 28-92 34-100 38-88 38-78 36-70H4z" fill="${c}"/><path d="M4-70h40C43-60 40-50 34-43 28-52 18-57 4-56z" fill="${m}"/><path d="M-3-84-26-72l23 14z" fill="${m}"/><path d="M-7-90H7v44H-7z" fill="${d}"/>` },
  pica: { medio: -40, escala: 0.44, dibujo: ([c, m, o, d]) => `${PALO(48, -82)}<path d="M0-134C18-112 18-94 8-78H-8C-18-94-18-112 0-134z" fill="${o}"/><path d="M0-124C-12-108-12-96-5-83H0z" fill="${c}"/><path d="M0-124C12-108 12-96 5-83H0z" fill="${m}"/><path d="M-9-80H9v12H-9z" fill="${d}"/><path d="M7-68 26-50 12-54 14-36 4-58z" fill="${d}"/>` },
  mazo: { medio: -36, escala: 0.52, dibujo: ([c, m, o, d]) => `${PALO(32, -62)}<path d="M-36-104h72l6 10v28l-6 10h-72l-6-10v-28z" fill="${o}"/><path d="M-32-99H0v38h-32l-5-8v-22z" fill="${c}"/><path d="M0-99h32l5 8v22l-5 8H0z" fill="${m}"/><path d="M-8-108H8v56H-8z" fill="${d}"/><circle cy="28" r="7" fill="${o}"/>` },
  arco: { medio: 0, escala: 0.44, dibujo: ([c, m, o, d]) => `<path d="M-10-64V64" stroke="#fff6dd" stroke-width="2.500"/><path d="M-10-66C38-50 38 50-10 66" fill="none" stroke="${o}" stroke-width="15" stroke-linecap="round"/><path d="M-10-66C38-50 38 50-10 66" fill="none" stroke="${m}" stroke-width="8" stroke-linecap="round"/><path d="M-10-66C14-58 25-34 26-10" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M18-14h16v28H18z" fill="#4a2f1a"/><circle cx="-10" cy="-66" r="6" fill="${d}"/><circle cx="-10" cy="66" r="6" fill="${d}"/>` },
};

/** El dibujo de una pieza. Cambia con su nivel: humilde, forjada, con resplandor de runas y brasa, y al final hecha de luz, con chispas y su campo de fuerza. */
/** `sola`: nada más que la pieza, sin halo, placa ni chispas detrás. Para los zócalos, que ya tienen su propio fondo. */
export function laminaPieza({ ranura, grado, clase, de }, sola = false) {
  const tonos = TONOS[grado - 1];
  const e = etapa(grado);
  const arma = ranura === 'arma' && ARMAS_SVG[clase];
  const dibujo = arma ? `<g transform="translate(32 32) rotate(45) scale(${arma.escala}) translate(0 ${-arma.medio})">${arma.dibujo(tonos)}</g>` 
    : ranura === 'escudo' && MANO_CLASE[clase] ? MANO_CLASE[clase](tonos, e) : de && ROPA_CLASE[de][ranura] ? ROPA_CLASE[de][ranura](tonos, e, TELA[de]) : (e ? PIEZAS : HUMILDES)[ranura](tonos, grado);
  const halo = e < 2 ? '' : `<defs><radialGradient id="pz${grado}"><stop offset="0" stop-color="${tonos[1]}" stop-opacity="${e === 3 ? 0.8 : 0.5}"/><stop offset="1" stop-color="${tonos[1]}" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="32" fill="url(#pz${grado})"/>`;
  const campo = e === 3 && ranura !== 'arma' ? `<path d="M32 1 59 16v32L32 63 5 48V16z" fill="${tonos[1]}" opacity=".16"/><path d="M32 1 59 16v32L32 63 5 48V16z" fill="none" stroke="${tonos[0]}" stroke-width="1.500" opacity=".85"/><path d="M32 7 54 19v26L32 57 10 45V19z" fill="none" stroke="${tonos[3]}" stroke-width="1" stroke-dasharray="4 3" opacity=".8"/>` : '';
  const filo = e === 3 && ranura === 'arma' && !arma ? '<path d="M55 7 25 40" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".9"/>' : '';
  const chispas = e === 2 ? chispa(9, 12, 4, tonos[0]) + chispa(54, 52, 3.5, tonos[0]) : e === 3 ? chispa(8, 10, 6, '#fff') + chispa(56, 50, 5, '#fff') + chispa(52, 9, 3.5, tonos[3]) + chispa(11, 54, 3.5, tonos[3]) : '';
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${sola ? '' : halo + campo}${dibujo}${filo}${sola ? '' : chispas}</svg>`;
}

const recuadros = new Map();
/** La pieza sola y derecha, recortada justo a su tamaño: llena el lugar que ocupa en la mochila. Las armas van de pie. */
export function piezaParada(pieza) {
  const { ranura, clase } = pieza;
  let svg = laminaPieza(pieza, true);
  if (ranura === 'arma') svg = ARMAS_SVG[clase] ? svg.replace(' rotate(45)', '') : svg.replace('"true">', '"true"><g transform="rotate(-45 32 32)">').replace('</svg>', '</g></svg>');
  else if (clase === 'carcaj') svg = svg.replace('rotate(28 32 34) ', '');
  const clave = [ranura, clase, pieza.de, etapa(pieza.grado), pieza.grado > 1].join();
  if (!recuadros.has(clave)) recuadros.set(clave, ranura === 'arma' && !ARMAS_SVG[clase] ? '17 -9 30 82' : medirDibujo(svg));
  return svg.replace('0 0 64 64', recuadros.get(clave));
}

/** El recuadro justo de un dibujo, medido por el navegador. */
function medirDibujo(svg) {
  const caja = document.createElement('div');
  caja.style.cssText = 'position: absolute; visibility: hidden; width: 64px; height: 64px';
  caja.innerHTML = svg;
  document.body.append(caja);
  const { x, y, width, height } = caja.firstChild.getBBox();
  caja.remove();
  return [x, y, width, height].map((n) => Math.round(n * 10) / 10).join(' ');
}
