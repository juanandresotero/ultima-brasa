// Las ilustraciones que trae cada clase: las espadas, los arcos y los bastones, el carcaj, el grimorio, y la ropa de cazador, de armas y de mago.
// `tonos`: [claro, medio, oscuro, detalle] del nivel de la pieza. `e`: su etapa, de 0 (humilde) a 3 (hecha de luz): cada una le suma algo.

/** La tela de cada clase: con ella se la reconoce tenga el nivel que tenga. */
export const TELA = { arquero: ['#8db06a', '#567a41', '#2f4726'], caballero: ['#d0604c', '#9b2f28', '#571714'], mago: ['#8f9df0', '#4a56b8', '#272c6c'] };

const MADERA = ['#a9713f', '#6f4524', '#3f2614'];
const CUERO = '#4a2f1a';
const puno = (alto, d) => `<path d="M-5 0H5V${alto}H-5z" fill="${CUERO}"/><path d="M-5 ${alto * 0.25}l10 4M-5 ${alto * 0.5}l10 4M-5 ${alto * 0.75}l10 4" stroke="${d}" stroke-width="2"/>`;
const palo = (desde, hasta, w = 4) => `<path d="M${-w} ${desde}H${w}V${hasta}H${-w}z" fill="${MADERA[2]}"/><path d="M${-w + 1} ${desde}h${w}V${hasta}h${-w}z" fill="${MADERA[1]}"/><path d="M${-w + 1} ${desde}h1.800V${hasta}h-1.800z" fill="${MADERA[0]}"/>`;
const gema = (x, y, r, color) => `<path d="M${x} ${y - r}l${r * 0.75} ${r}-${r * 0.75} ${r}-${r * 0.75}-${r}z" fill="${color}"/><path d="M${x} ${y - r}l-${r * 0.75} ${r}h${r * 0.75}z" fill="#fff" opacity=".6"/>`;
const pluma = (x, y, giro, color) => `<g transform="translate(${x} ${y}) rotate(${giro})"><path d="M0 0C-5-6-5-15 0-22 5-15 5-6 0 0z" fill="${color}"/><path d="M0 6V-20" stroke="#fff" stroke-width="1" opacity=".7"/></g>`;

// Paradas, como las demás: el puño en (0, 0) y la punta hacia arriba.
export const ARMAS_CLASE = {
  sable: { medio: -38, escala: 0.5, dibujo: ([c, m, o, d]) => `
    <path d="M-9-8C-14-40-8-76 24-116 26-78 14-52 9-8z" fill="${o}"/><path d="M-5-8C-10-40-4-74 21-107 8-72 4-40 3-8z" fill="${c}"/><path d="M21-107C22-76 10-50 6-8H1C2-42 8-74 21-107z" fill="${m}"/>
    <path d="M-1-18C-2-44 2-66 11-84" fill="none" stroke="${o}" stroke-width="2" opacity=".6"/><path d="M-16-11C-8-6 10-6 18-12L15 0H-13z" fill="${d}"/><path d="M14-4C26 4 25 26 3 31" fill="none" stroke="${o}" stroke-width="7"/><path d="M14-4C26 4 25 26 3 31" fill="none" stroke="${d}" stroke-width="4"/>
    ${puno(27, d)}<circle cy="31" r="6.500" fill="${o}"/><circle cy="31" r="3.500" fill="${c}"/>` },
  espadon: { medio: -46, escala: 0.4, dibujo: ([c, m, o, d]) => `
    <path d="M-15-12-17-112 0-144 17-112 15-12z" fill="${o}"/><path d="M-10-12-12-110 0-134V-12z" fill="${c}"/><path d="M10-12 12-110 0-134V-12z" fill="${m}"/><path d="M-3-14V-96L0-104 3-96V-14z" fill="${o}"/><path d="M-1-14V-94L1-96V-14z" fill="${d}"/>
    <path d="M-20-30-9-26v14h-11zM20-30 9-26v14h11z" fill="${d}"/><path d="M-36-12C-20-18 20-18 36-12L32 1C16-4-16-4-32 1z" fill="${o}"/><path d="M-32-10C-18-15 18-15 32-10L30-4C16-8-16-8-30-4z" fill="${d}"/>${gema(0, -7, 8, c)}
    ${puno(48, d)}<path d="M0 46 10 55 0 66-10 55z" fill="${o}"/><path d="M0 50 6 55 0 61-6 55z" fill="${d}"/>` },
  arcoCorto: { medio: 0, escala: 0.55, dibujo: ([c, m, o, d]) => `
    <path d="M-12-44V44" stroke="#fff6dd" stroke-width="2.200"/><path d="M-22-50C-6-54 0-42 10-34 24-22 22-10 18 0 22 10 24 22 10 34 0 42-6 54-22 50" fill="none" stroke="${o}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-22-50C-6-54 0-42 10-34 24-22 22-10 18 0 22 10 24 22 10 34 0 42-6 54-22 50" fill="none" stroke="${m}" stroke-width="8" stroke-linecap="round"/><path d="M-20-51C-6-53 0-42 10-34 18-27 21-20 21-13" fill="none" stroke="${c}" stroke-width="3.500" stroke-linecap="round"/>
    <path d="M12-13h14v26H12z" fill="${CUERO}"/><path d="M12-8h14M12 0h14M12 8h14" stroke="${d}" stroke-width="2"/><circle cx="-12" cy="-46" r="5" fill="${d}"/><circle cx="-12" cy="46" r="5" fill="${d}"/>` },
  arcoLargo: { medio: 0, escala: 0.37, dibujo: ([c, m, o, d]) => `
    <path d="M-14-88V88" stroke="#fff6dd" stroke-width="2.600"/><path d="M-14-92C30-64 34 64-14 92" fill="none" stroke="${o}" stroke-width="16" stroke-linecap="round"/><path d="M-14-92C30-64 34 64-14 92" fill="none" stroke="${m}" stroke-width="9" stroke-linecap="round"/><path d="M-13-92C12-76 19-44 21-16" fill="none" stroke="${c}" stroke-width="4.500" stroke-linecap="round"/>
    ${[-58, -34, 34, 58].map((y) => `<path d="M${19 - Math.abs(y) * 0.17 - 8} ${y - 4}h17v8h-17z" fill="${d}"/>`).join('')}<path d="M11-17h20v34H11z" fill="${CUERO}"/><path d="M11-10h20M11 0h20M11 10h20" stroke="${d}" stroke-width="2.500"/>
    <path d="M-20-98l14 6-8 12zM-20 98l14-6-8-12z" fill="${d}"/>${pluma(30, 20, 150, c)}${pluma(26, 18, 172, d)}` },
  baston: { medio: -40, escala: 0.42, dibujo: ([c, m, o, d]) => `
    ${palo(56, -76)}<path d="M-4-60C-26-66-30-104-6-116 14-126 34-112 30-94 28-84 16-82 14-90 18-100 6-106-3-100-16-92-12-74 4-72z" fill="${MADERA[2]}"/><path d="M-3-65C-20-72-24-102-4-111 12-118 28-108 25-95 23-89 18-88 17-92 20-104 4-109-6-103-18-94-14-74 3-75z" fill="${MADERA[1]}"/>
    <circle cx="8" cy="-90" r="17" fill="${m}" opacity=".28"/><path d="M8-108 18-92 8-72-2-92z" fill="${o}"/><path d="M8-104 15-92 8-77z" fill="${m}"/><path d="M8-104 1-92 8-77z" fill="${c}"/>
    <path d="M-7-54H7v10H-7zM-7-12H7v24H-7z" fill="${d}"/><path d="M-7-6 7 0M-7 2 7 8" stroke="${o}" stroke-width="2"/><path d="M6-48C16-44 18-34 14-24M-6-48c-8 6-9 12-7 20" fill="none" stroke="${d}" stroke-width="2.500"/>${gema(14, -20, 5, c)}${gema(-13, -24, 4, m)}<path d="M-5 50H5v10H-5z" fill="${o}"/>` },
  vara: { medio: -26, escala: 0.62, dibujo: ([c, m, o, d]) => `
    <path d="M-4 26 -2.500-54H2.500L4 26z" fill="${MADERA[2]}"/><path d="M-3 25-1.500-53H.5L0 25z" fill="${MADERA[0]}"/><path d="M-3.500-34C6-38 6-44-2-48" fill="none" stroke="${d}" stroke-width="2.200"/><path d="M-3-20C6-24 6-28 3-34" fill="none" stroke="${d}" stroke-width="2.200"/>
    <circle cy="-64" r="17" fill="${m}" opacity=".28"/><path d="M0-84 4.500-69 19-64 4.500-59 0-46-4.500-59-19-64-4.500-69z" fill="${o}"/><path d="M0-79 3.500-67.500 14-64 3.500-60.500 0-50-3.500-60.500-14-64-3.500-67.500z" fill="${m}"/><path d="M0-79V-50L-3.500-60.500-14-64-3.500-67.500z" fill="${c}"/><circle cy="-64" r="3.500" fill="#fff"/>
    <path d="M-6-8H6V14H-6z" fill="${CUERO}"/><path d="M-6-4 6 0M-6 3 6 7" stroke="${d}" stroke-width="2"/><circle cy="28" r="5.500" fill="${o}"/><circle cy="28" r="3" fill="${d}"/>` },
  cetro: { medio: -38, escala: 0.46, dibujo: ([c, m, o, d]) => `
    <path d="M-6 44V-54H6V44z" fill="${o}"/><path d="M-4 43V-54H0V43z" fill="${m}"/><path d="M0 43V-54H3V43z" fill="${d}" opacity=".6"/>${[-40, -18, 22].map((y) => `<path d="M-9 ${y}H9v7H-9z" fill="${d}"/>`).join('')}
    <circle cy="-82" r="32" fill="${m}" opacity=".22"/><path d="M-8-54C-34-64-38-92-22-116-22-96-18-82-6-72zM8-54C34-64 38-92 22-116 22-96 18-82 6-72z" fill="${o}"/><path d="M-9-58C-29-66-33-88-23-106-22-90-18-78-7-70z" fill="${c}"/><path d="M9-58C29-66 33-88 23-106 22-90 18-78 7-70z" fill="${m}"/>
    <circle cy="-88" r="15" fill="${o}"/><circle cy="-88" r="12" fill="${d}"/><path d="M-8-94a11 11 0 0 1 9-5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M0-124 5-110 0-102-5-110z" fill="${c}"/><path d="M-12-60H12l-4 10H-8z" fill="${d}"/><path d="M0 42 9 52 0 63-9 52z" fill="${o}"/><path d="M0 46 5 52 0 58-5 52z" fill="${d}"/>` },
};
