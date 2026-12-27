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

const estrella = (x, y, r, color) => `<path d="M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z" fill="${color}"/>`;
const costuras = (d, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.800" stroke-dasharray="3 2.500"/>`;

/** Lo que va en la otra mano y no es escudo. */
export const MANO_CLASE = {
  carcaj: ([c, m, o, d], e) => `<g transform="rotate(28 32 34) translate(4.5 9) scale(.85)">
    <path d="M40 18C62 26 60 52 41 58" fill="none" stroke="${CUERO}" stroke-width="3.500"/><path d="M52 30l7-2 1 7-7 1z" fill="${d}"/>
    ${[[26, -3, -9, '#c9463c'], [32, -7, 0, c], [38, -3, 9, '#e9dcc0'], [22, 3, -18, d]].slice(0, 3 + (e > 0)).map(([x, y, giro, tinte]) => `<g transform="translate(${x} ${y}) rotate(${giro})"><path d="M0 2V24" stroke="#d8b98a" stroke-width="2.200"/><path d="M0 0-4.500 5v9l4.500-4 4.500 4V5z" fill="${tinte}"/><path d="M0 1V11" stroke="#fff" stroke-width="1" opacity=".6"/></g>`).join('')}
    <path d="M21 15h22l-3 45c-3 6-13 6-16 0z" fill="${o}"/><path d="M24 18h8v44c-3 0-5-1-6-4z" fill="${c}"/><path d="M32 18h8l-2 40c-1 3-3 4-6 4z" fill="${m}"/><path d="M19 13h26v8H19z" fill="${d}"/><path d="M23 50h18l-.6 6H23.600z" fill="${d}"/>
    ${e ? `<path d="M32 27l5.500 8-5.500 9-5.500-9z" fill="${o}"/>${gema(32, 35.500, 6, d)}` : costuras('M27 26v20M37 26v20', o)}${e > 1 ? `<path d="M19 13 11 4l2 14zM45 13l8-9-2 14z" fill="${c}"/>` : ''}</g>`,
  grimorio: ([c, m, o, d], e) => `
    <path d="M10 12 46 5l9 5v42l-9 7-36-7z" fill="${o}"/><path d="M46 8l6 4v38l-6 5z" fill="#f3e4c4"/><path d="M48 12v38M50 12.500v36" stroke="#b09c78" stroke-width="1"/><path d="M12 14 46 8v47l-34-7z" fill="${m}"/><path d="M12 14 20 12.600V49.600L12 48z" fill="${c}"/>
    <path d="M12 14l9-1.600L12 23zM46 8v11l-9-9.400zM12 48v-9l9 11zM46 55V44l-9 9.200z" fill="${d}"/>${e ? `<circle cx="32" cy="31.500" r="10.500" fill="${o}"/><circle cx="32" cy="31.500" r="8" fill="none" stroke="${d}" stroke-width="1.800"/>${e > 1 ? estrella(32, 31.500, 7.500, d) : `<path d="M28 36c-3-8 2-12 8-11-4 2-5 6-3 11z" fill="${d}"/>`}` : `<path d="M26 26h13M26 32h13M26 38h8" stroke="${o}" stroke-width="2.500"/>`}
    <path d="M44 27l12-1v9l-12-1z" fill="${CUERO}"/><circle cx="51" cy="30.500" r="2.500" fill="${d}"/><path d="M36 54 34 64l4-3 3 3 1-9z" fill="#b5423a"/>${e > 1 ? estrella(8, 8, 5, c) + estrella(58, 58, 4, c) : ''}`,
};

// La ropa de cada clase, prenda por prenda. `t`: su tela.
export const ROPA_CLASE = {
  arquero: {
    armadura: ([c, m, o, d], e, t) => `
      <path d="M21 8 8 14 5 30l8 3-2 28 21-4 21 4-2-28 8-3-3-16-13-6c-4 6-18 6-22 0z" fill="${o}"/><path d="M22 11 11 16 8 28l7 2 2 3-3 24 18-3V20c-5 0-8-4-10-9z" fill="${m}"/><path d="M42 11l11 5 3 12-7 2-2 3 3 24-18-3V20c5 0 8-4 10-9z" fill="${m}"/>
      <path d="M22 11 11 16 8 28l7 2 3-14z" fill="${t[1]}"/><path d="M42 11l11 5 3 12-7 2-3-14z" fill="${t[1]}"/><path d="M22 11l-7 4-3 12 4 1 3-12z" fill="${t[0]}"/><path d="M27 20h10v24l-5 4-5-4z" fill="${c}"/><path d="M27 24l10 5M37 24l-10 5M27 32l10 5M37 32l-10 5" stroke="${o}" stroke-width="2"/>
      <path d="M12 43c12 4 28 4 40 0v6c-12 4-28 4-40 0z" fill="${CUERO}"/><path d="M29 43h7v8h-7z" fill="${d}"/><path d="M42 47h8v9h-8z" fill="${MADERA[1]}"/>${e ? `<path d="M9 17 20 11l3 9-12 6z" fill="${c}"/><circle cx="16" cy="17" r="2" fill="${d}"/>` : costuras('M18 34v20M46 34v20', c)}${e > 1 ? pluma(53, 16, 40, d) + pluma(56, 20, 62, c) : ''}`,
    casco: ([c, m, o, d], e, t) => `
      <path d="M31 3C14 5 7 20 8 38c0 10 3 18 8 24h32c6-7 8-15 8-25C56 18 47 6 31 3z" fill="${t[2]}"/><path d="M31 6C17 8 11 22 11 38c0 8 2 15 6 21h10C20 42 22 26 34 20z" fill="${t[1]}"/><path d="M31 6C20 8 15 20 14 34l5-4c2-10 7-16 14-18z" fill="${t[0]}"/><path d="M34 20c12 4 17 18 9 39H27C20 42 23 26 34 20z" fill="#0f1712"/>
      <path d="M34 20c12 4 17 18 9 39h-4c6-18 3-30-8-37z" fill="${m}"/><path d="M34 20C22 26 20 42 27 59h-4C16 42 19 24 32 18z" fill="${c}"/><path d="M30 38h4M39 38h4" stroke="${d}" stroke-width="2.500" stroke-linecap="round"/><path d="M16 54h32v7H16z" fill="${CUERO}"/><circle cx="32" cy="57.500" r="3.500" fill="${d}"/>${pluma(17, 22, -34, e ? d : '#e9dcc0')}${e > 1 ? pluma(13, 26, -52, c) : ''}`,
    guantes: ([c, m, o, d], e, t) => `
      <path d="M17 61V44L8 32l5-5 8 7-2-20 6-2 4 15V7h7l1 20 5-16 6 2-3 21 5-10 6 3-7 23v11z" fill="${o}"/><path d="M19 43 12 32l2-2 10 8-3-22 3-1 5 18z" fill="#e6bd92"/><path d="M31 9h3l1 23h-4zM42 13l3 1-4 24-3-6zM50 27l3 1-7 20z" fill="#e6bd92"/><path d="M19 38h28l-1 12H19z" fill="${m}"/><path d="M19 38h12v12H19z" fill="${c}"/>
      <path d="M17 48h31v13H17z" fill="${t[1]}"/><path d="M17 48h31v4H17z" fill="${d}"/><path d="M20 55h25M20 58.500h25" stroke="${t[2]}" stroke-width="1.500"/><path d="M29 24h7v7h-7zM39 24l5 1-1 7-5-1z" fill="${CUERO}"/>${e ? gema(33, 44, 5, d) : ''}`,
    rodilleras: ([c, m, o, d], e, t) => `
      <path d="M17 4h30l-2 18 3 9-4 9 2 21H18l2-21-4-9 3-9z" fill="${t[2]}"/><path d="M20 6h12v53H21l2-19-4-9 3-9z" fill="${t[1]}"/><path d="M32 6h12l-2 16 3 9-4 9 2 19H32z" fill="${t[1]}" opacity=".7"/><path d="M19 11l26 6M19 18l26 6M19 48l26 6M20 41l25 6" stroke="${CUERO}" stroke-width="3"/>
      <path d="M32 21c11 0 14 5 14 11s-4 11-14 11-14-5-14-11 3-11 14-11z" fill="${o}"/><path d="M32 23.500c9 0 11 4 11 8.500H21c0-5 2-8.500 11-8.500z" fill="${c}"/><path d="M21 32h22c0 5-3 8.500-11 8.500S21 37 21 32z" fill="${m}"/>${e ? gema(32, 32, 6, d) : costuras('M23 32h18', o)}`,
    botas: ([c, m, o, d], e, t) => `
      <path d="M13 5h26l-1 28 18 12c4 4 4 9 3 14H11l1-26z" fill="${o}"/><path d="M16 9h10l-1 26-4 17H14l1-19z" fill="${c}"/><path d="M26 9h10l-1 26 17 11 3 6H21l4-17z" fill="${m}"/><path d="M11 4c10 5 20 5 30 0l1 11c-10 5-22 5-32 0z" fill="${t[1]}"/><path d="M13 13l3 5 4-4 4 5 4-4 4 5 4-5 4 3" fill="none" stroke="${t[0]}" stroke-width="2.500"/>
      <path d="M14 26h23M13 34h24M15 42l27-3" stroke="${CUERO}" stroke-width="3"/><path d="M10 53h50v6H10z" fill="#2b1c12"/>${e ? `<circle cx="37" cy="26" r="2.500" fill="${d}"/><circle cx="37" cy="34" r="2.500" fill="${d}"/>` : ''}${e > 1 ? pluma(42, 22, 48, d) + pluma(43, 27, 66, c) : ''}`,
    amuleto: ([c, m, o, d], e, t) => `
      <path d="M13 3c2 14 9 22 19 24 10-2 17-10 19-24" fill="none" stroke="${CUERO}" stroke-width="3.500"/><circle cx="24" cy="22" r="3" fill="${t[1]}"/><circle cx="40" cy="22" r="3" fill="${t[1]}"/><circle cx="32" cy="28" r="6" fill="${o}"/><circle cx="32" cy="28" r="3.500" fill="${d}"/>
      <path d="M32 31C21 38 20 50 32 63 44 50 43 38 32 31z" fill="${o}"/><path d="M32 34C24 40 23 49 32 59z" fill="${c}"/><path d="M32 34C40 40 41 49 32 59z" fill="${m}"/><path d="M32 33V61M32 42l-6-3M32 48l-6-3M32 42l6-3M32 48l6-3" stroke="${o}" stroke-width="1.500"/>${e ? `<g transform="translate(17 34) rotate(18)"><path d="M0 0C-6 5-6 12 0 19 6 12 6 5 0 0z" fill="${t[0]}"/></g><g transform="translate(47 34) rotate(-18)"><path d="M0 0C-6 5-6 12 0 19 6 12 6 5 0 0z" fill="${t[0]}"/></g>` : ''}`,
  },
  caballero: {
    armadura: ([c, m, o, d], e, t) => `
      <path d="M19 7 4 13 2 27l10 6 2 25 18 5 18-5 2-25 10-6-2-14-15-6c-4 7-22 7-26 0z" fill="${o}"/><path d="M19 10 7 15 5 26l9 4 7-7z" fill="${c}"/><path d="M45 10l12 5 2 11-9 4-7-7z" fill="${m}"/><path d="M8 19l11 6M6 24l9 5M56 19l-11 6M58 24l-9 5" stroke="${o}" stroke-width="2"/>
      <path d="M20 14c4 5 8 6 12 6v40l-15-4V32z" fill="${m}"/><path d="M44 14c-4 5-8 6-12 6v40l15-4V32z" fill="${o}" opacity=".5"/><path d="M20 16c2 4 5 6 8 7l-8 17-2-9z" fill="${c}"/><path d="M24 22h16v32l-8 7-8-7z" fill="${t[2]}"/><path d="M26 24h12v29l-6 5-6-5z" fill="${t[1]}"/><path d="M26 24h6v34l-6-5z" fill="${t[0]}" opacity=".6"/>
      <circle cx="32" cy="36" r="4.500" fill="${d}"/><path d="M32 27.500v3M32 41.500v3M23.500 36h3M37.500 36h3M26.500 30.500l2 2M35.500 39.500l2 2M37.500 30.500l-2 2M28.500 39.500l-2 2" stroke="${d}" stroke-width="2"/><path d="M15 47h9v6h-8zM40 47h9l-1 6h-8z" fill="${CUERO}"/>${e > 1 ? `<path d="M7 14 1 3l13 7zM57 14l6-11-13 7z" fill="${c}"/>` : ''}`,
    casco: ([c, m, o, d], e, t) => `
      <path d="M31 9C20 1 8 4 3 16c6-4 9-3 12 0-7 2-9 7-8 13 5-7 13-10 22-9z" fill="${t[2]}"/><path d="M30 11C21 4 11 6 6 14c7-3 11-1 13 3-6 1-9 4-10 8 6-5 13-7 21-6z" fill="${t[1]}"/><path d="M29 12C22 7 14 8 9 12c6-1 11 1 13 5z" fill="${t[0]}"/>
      <path d="M34 9c-14 0-20 10-20 24v19l12 10h16l12-10V33C54 19 48 9 34 9z" fill="${o}"/><path d="M33 12c-11 1-16 9-16 21v17l10 9V34h6z" fill="${c}"/><path d="M35 12c11 1 16 9 16 21v17l-10 9V34h-6z" fill="${m}"/><path d="M31 9h6v52h-6z" fill="${d}"/><path d="M17 31h14v6H17zM37 31h14v6H37z" fill="#0f0b0a"/>
      ${[42, 47, 52].map((y) => `<path d="M22 ${y}h6M40 ${y}h6" stroke="#0f0b0a" stroke-width="2.200"/>`).join('')}<path d="M15 28h38v3H15z" fill="${d}"/>${e > 1 ? `<path d="M53 24 63 10l-3 20-8 6z" fill="${c}"/>` : ''}`,
    guantes: ([c, m, o, d], e, t) => `
      <path d="M14 62 18 43 9 32l5-6 8 7-2-20 6-1 3 14V7h7l1 19 5-15 6 2-3 20 6-10 5 3-7 23 5 17z" fill="${o}"/><path d="M21 42 13 32l2-3 9 8-2-22 2-1 5 20z" fill="${c}"/><path d="M31 9h4l1 22h-5zM42 13l4 1-4 22-3-3zM51 26l3 2-8 19z" fill="${m}"/>${[[23, 19], [24, 25], [31, 14], [31, 20], [31, 26], [41, 19], [40, 25]].map(([x, y]) => `<path d="M${x - 1} ${y}h6" stroke="${o}" stroke-width="1.800"/>`).join('')}
      <path d="M20 35h26v10H20z" fill="${m}"/><path d="M20 35h13v10H20z" fill="${c}"/><path d="M20 45h26l5 16H15z" fill="${m}"/><path d="M20 45h11l-3 16H15z" fill="${c}"/><path d="M19 45h28v4H19z" fill="${d}"/><path d="M16 57h34v4H15z" fill="${t[1]}"/>${e ? gema(33, 53, 4, d) : ''}`,
    rodilleras: ([c, m, o, d], e, t) => `
      <path d="M14 3h36l-3 17 6 11-7 11 2 20H16l2-20-7-11 6-11z" fill="${o}"/><path d="M18 6h14v14H20zM20 45h12v14H19z" fill="${c}"/><path d="M32 6h14l-2 14H32zM32 45h12l1 14H32z" fill="${m}"/><path d="M32 15 14 22l-1 9 6 9 13 5z" fill="${c}"/><path d="M32 15l18 7 1 9-6 9-13 5z" fill="${m}"/><path d="M14 24 4 30l10 7zM50 24l10 6-10 7z" fill="${d}"/>
      <path d="M32 22 40 26v7c0 4-4 7-8 9-4-2-8-5-8-9v-7z" fill="${t[2]}"/><path d="M32 24.500 38 27.500V33c0 3-3 5.500-6 7z" fill="${t[1]}"/><path d="M32 24.500 26 27.500V33c0 3 3 5.500 6 7z" fill="${t[0]}"/><path d="M20 11h24M20 52h24" stroke="${o}" stroke-width="2"/>${e > 1 ? `<path d="M32 13 28 1h8z" fill="${d}"/>` : ''}`,
    botas: ([c, m, o, d], e, t) => `
      <path d="M11 4h31v29l13 9 8 13v6H9l2-25z" fill="${o}"/><path d="M15 7h12v27l-4 21H13l2-20z" fill="${c}"/><path d="M27 7h12v28l14 10 6 10H23l4-21z" fill="${m}"/><path d="M14 16h26M14 24h26M13 33l30 2M33 42l17 3M31 49l25 2" stroke="${o}" stroke-width="2.500"/><path d="M10 3h33v7H10z" fill="${t[1]}"/><path d="M10 3h16v7H10z" fill="${t[0]}"/>
      <path d="M8 55h55v6H8z" fill="#241812"/><path d="M12 44 2 47l-2 5 4 3 9-3z" fill="${d}"/><circle cx="3" cy="51" r="4" fill="none" stroke="${d}" stroke-width="2" stroke-dasharray="2 1.500"/>${e ? gema(27, 29, 5, d) : ''}`,
    amuleto: ([c, m, o, d], e, t) => `
      <path d="M11 3c1 13 8 20 21 21 13-1 20-8 21-21" fill="none" stroke="${o}" stroke-width="5"/><path d="M11 3c1 13 8 20 21 21 13-1 20-8 21-21" fill="none" stroke="${c}" stroke-width="2.200" stroke-dasharray="4 3"/><path d="M32 22 51 28c2 17-6 28-19 35C19 56 11 45 13 28z" fill="${o}"/><path d="M32 26 48 31c1 13-5 22-16 28z" fill="${t[1]}"/><path d="M32 26 16 31c-1 13 5 22 16 28z" fill="${t[0]}"/>
      <path d="M32 26V59M15 41h34" stroke="${d}" stroke-width="3.500"/><circle cx="32" cy="41" r="7.500" fill="${o}"/><circle cx="32" cy="41" r="5" fill="${d}"/>${e ? [0, 60, 120, 180, 240, 300].map((a) => `<path d="M31 31.500h2l-1-4z" fill="${c}" transform="rotate(${a} 32 41)"/>`).join('') : ''}`,
  },
  mago: {
    armadura: ([c, m, o, d], e, t) => `
      <path d="M22 5 9 12 2 38l10 4 1 20h38l1-20 10-4-7-26-13-7c-4 5-16 5-20 0z" fill="${t[2]}"/><path d="M22 8 12 13 5 36l8 3 6-14z" fill="${t[0]}"/><path d="M42 8l10 5 7 23-8 3-6-14z" fill="${t[1]}"/><path d="M22 8c3 5 6 6 10 6v46H16l2-34z" fill="${t[1]}"/><path d="M42 8c-3 5-6 6-10 6v46h16l-2-34z" fill="${t[1]}" opacity=".6"/>
      <path d="M27 13h10l3 47H24z" fill="${m}"/><path d="M27 13h5v47h-8z" fill="${c}"/><path d="M4 33l10 4-1 5-11-4zM60 33l-10 4 1 5 11-4zM14 56h36v5H13z" fill="${d}"/><path d="M17 37c10 4 20 4 30 0v6c-10 4-20 4-30 0z" fill="${o}"/><path d="M36 41l5 15-5-2-2 4-1-17z" fill="${o}"/>${estrella(32, 25, 6, d)}${e ? estrella(20, 50, 4, c) + estrella(45, 51, 3.500, c) + estrella(12, 27, 3, c) : ''}${e > 1 ? `<path d="M22 6 16 0l10 5zM42 6l6-6-10 5z" fill="${d}"/>` : ''}`,
    casco: ([c, m, o, d], e, t) => `
      <path d="M2 50C8 40 16 40 19 40 20 24 26 10 44 2c-4 8 2 12 10 14-10 1-12 8-10 24 8 0 14 4 18 10-12 10-46 12-60 0z" fill="${t[2]}"/><path d="M22 41C23 26 28 13 41 6c-2 7 1 11 7 12-7 3-8 10-7 23z" fill="${t[1]}"/><path d="M22 41C23 26 28 13 39 7c-7 10-9 20-9 34z" fill="${t[0]}"/><path d="M6 50c5-6 12-7 16-7h20c6 0 11 2 15 7-12 6-38 7-51 0z" fill="${t[1]}"/><path d="M6 50c5-6 12-7 16-7h8v11c-9 0-18-1-24-4z" fill="${t[0]}"/>
      <path d="M20 36c7 4 16 4 23 0l1 8c-8 4-17 4-25 0z" fill="${m}"/><path d="M27 37h9v9h-9z" fill="${d}"/><path d="M29.500 39.500h4v4h-4z" fill="${o}"/>${estrella(33, 24, 5, d)}${e ? estrella(38, 14, 3, c) + estrella(27, 31, 2.500, c) : `<path d="M35 20l5 4-4 5z" fill="${m}"/>${costuras('M35 20l5 4-4 5', o)}`}${e > 1 ? `<circle cx="54" cy="16" r="6" fill="${m}" opacity=".4"/>${gema(54, 17, 5, d)}` : `<circle cx="54" cy="16" r="3" fill="${d}"/>`}`,
    guantes: ([c, m, o, d], e, t) => `
      <path d="M8 62 17 38 10 29l5-4 8 7-2-17 5-1 4 14V7h7l1 21 4-15 6 1-3 19 5-9 5 3-5 14 9 21z" fill="${t[2]}"/><path d="M20 37 14 29l2-1 9 8-2-19 2-1 5 17V9h4l1 21 5-15 2 1-3 20 6-9 2 1-6 13z" fill="#e6bd92"/><path d="M20 36h26l9 23H12z" fill="${t[1]}"/><path d="M20 36h11l-5 23H12z" fill="${t[0]}"/><path d="M12 55h43l2 6H10z" fill="${d}"/><path d="M20 36h26l1 5H18z" fill="${m}"/>
      ${estrella(35, 48, 6, d)}<circle cx="33" cy="27" r="7" fill="${m}" opacity=".35"/>${gema(33, 27, 4.500, e ? d : c)}${e > 1 ? `<path d="M20 24C26 14 42 14 47 24" fill="none" stroke="${c}" stroke-width="1.800" stroke-dasharray="3 3"/>` : ''}`,
    rodilleras: ([c, m, o, d], e, t) => `
      <path d="M17 4h30l-1 20 3 14-3 23H18l-3-23 3-14z" fill="${t[2]}"/><path d="M20 7h12v52H21l-3-21 3-14z" fill="${t[0]}"/><path d="M32 7h12l-1 17 3 14-3 21H32z" fill="${t[1]}"/><path d="M18 10h28v5H18zM18 52h28v5H18z" fill="${m}"/><circle cx="32" cy="32" r="13" fill="${o}"/><circle cx="32" cy="32" r="10.500" fill="${m}"/>
      <path d="M35 22a10.500 10.500 0 1 0 0 20 12 12 0 0 1 0-20z" fill="${d}"/>${estrella(37, 32, e ? 5 : 3.500, '#fff')}${e ? costuras('M20 20h24M20 46h24', d) : ''}`,
    botas: ([c, m, o, d], e, t) => `
      <path d="M14 12h24l1 22 12 6c6-1 9-6 8-14 6 8 5 22-5 28v5H10l1-22z" fill="${t[2]}"/><path d="M17 14h9v24l-5 15h-8l1-16z" fill="${t[0]}"/><path d="M26 14h9l1 23 14 6c5 0 8-3 9-7 0 8-3 13-9 16v1H21l5-15z" fill="${t[1]}"/><path d="M11 6c10 5 20 5 30 0v10c-10 5-20 5-30 0z" fill="${m}"/><path d="M11 6c5 3 10 4 15 4v10c-5 0-10-1-15-4z" fill="${c}"/>
      <path d="M8 54h47v6H8z" fill="${o}"/><circle cx="58" cy="25" r="4" fill="${d}"/>${estrella(29, 36, 6, d)}${e ? estrella(42, 47, 3.500, c) : ''}${e > 1 ? `<path d="M6 62h12M24 63h16M46 62h10" stroke="${c}" stroke-width="2" stroke-linecap="round"/>` : ''}`,
    amuleto: ([c, m, o, d], e, t) => `
      <path d="M10 3c3 16 11 23 22 24 11-1 19-8 22-24" fill="none" stroke="${t[1]}" stroke-width="4"/><path d="M10 3c3 16 11 23 22 24 11-1 19-8 22-24" fill="none" stroke="${d}" stroke-width="1.500" stroke-dasharray="1 4" stroke-linecap="round"/><circle cx="32" cy="43" r="18" fill="${o}"/><circle cx="32" cy="43" r="15" fill="${t[2]}"/>
      <path d="M40 30a15 15 0 1 0 0 26 16.500 16.500 0 0 1 0-26z" fill="${m}"/><path d="M36 28.500a15 15 0 0 0-13 26A20 20 0 0 1 36 28.500z" fill="${c}"/>${estrella(39, 43, 8, d)}${e ? [[32, 24], [14, 43], [32, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${d}"/>`).join('') : ''}`,
  },
};
