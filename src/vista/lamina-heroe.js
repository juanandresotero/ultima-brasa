// El héroe de frente y de cuerpo entero, con su evolución, su clase y lo que lleva puesto. Se arma por capas, de atrás para adelante:
// aura, espalda, piernas, torso, brazos, arma, la otra mano y la cabeza.
import { EVOLUCIONES, TRAJES as ROPERO } from '../datos.js';
import { evolucion } from '../reglas/heroe.js';
import { conEscudo, enLaOtra } from '../reglas/vocacion.js';
import { ARMAS_SVG, etapa, TONOS } from './laminas.js';
import { TELA } from './laminas-clase.js';
import { C } from './plano.js';

// Una fila por evolución: capa, capa en sombra, ropa, ropa en sombra, ojos y aura.
const TRAJES = [
  ['#6b4d33', '#46301f', '#8a6a4a', '#5f472f', '#3a2413', '#ffb658'], ['#8f3226', '#571a14', '#9b7043', '#66472a', '#3a2413', '#ffb658'],
  ['#38587f', '#1f3550', '#6d7a85', '#444f58', '#16324a', '#ffc46b'], ['#35244b', '#1c1129', '#4a3f5e', '#2c2439', '#e2b8ff', '#c58bff'],
  ['#c9531c', '#7a2a0d', '#d9a441', '#8f6420', '#ffffff', '#ff9d3c'],
];

// Lo que distingue a cada evolución en la ropa de clase: el color de los bordes y las hebillas.
const RIBETE = ['#8a5a30', '#c79a55', '#c3d0da', '#c58bff', '#ffcf5a'];
const PELO = { arquero: ['#a5562b', '#6e3318'], caballero: ['#6a4327', '#3c2413'], mago: ['#d9dcee', '#9298b8'] };
const [PIEL, PIEL_O] = ['#e9c9a0', '#c99f74'];
const estrella = (x, y, r, color) => `<path d="M${x} ${y - r}l${r * 0.3} ${r * 0.7} ${r * 0.7} ${r * 0.3}-${r * 0.7} ${r * 0.3}-${r * 0.3} ${r * 0.7}-${r * 0.3}-${r * 0.7}-${r * 0.7}-${r * 0.3} ${r * 0.7}-${r * 0.3}z" fill="${color}"/>`;
const flecha = (x, y, giro, tinte) => `<g transform="translate(${x} ${y}) rotate(${giro})"><path d="M0 0V60" stroke="#d8b98a" stroke-width="3"/><path d="M0-3-6 4v14l6-6 6 6V4z" fill="${tinte}"/><path d="M0-2V11" stroke="#fff" stroke-width="1.200" opacity=".7"/></g>`;

/** Lo que cada clase lleva distinto. `v`: { tela, t: tonos de la armadura, rib: ribete, e, sexo, mano: tonos de lo de la otra mano }. */
const CLASES = {
  arquero: {
    espalda: ({ tela, mano, e }) => `
      <path d="M80 92 54 200 68 192 78 214 92 196 110 216 128 196 142 214 152 192 166 200 140 92z" fill="${tela[2]}"/><path d="M80 92 54 200 68 192 78 214 90 130z" fill="${tela[1]}"/>
      ${mano ? `${flecha(56, 34, -20, '#c9463c')}${flecha(68, 26, -14, mano[0])}${flecha(80, 30, -8, '#e9dcc0')}${e > 1 ? flecha(46, 46, -26, mano[3]) : ''}<path d="M52 74 88 62 98 156 76 166z" fill="${mano[2]}"/><path d="M56 78 72 72 86 158 78 162z" fill="${mano[0]}"/><path d="M50 72 89 59 91 70 53 84z" fill="${mano[3]}"/>` : ''}`,
    piernas: ({ rib }) => `<path d="M86 184h20l-2 62H82z" fill="#4e3a27"/><path d="M114 184h20l4 62h-22z" fill="#3d2d1e"/><path d="M86 184h9l-3 62H82z" fill="#6b5238"/>
      <path d="M76 214h30l-1 64H68c0-8 6-10 8-14z" fill="#3a2616"/><path d="M114 214h30v50c2 4 8 6 8 14h-37z" fill="#2f1e11"/><path d="M76 214h11v50l-3 14H68c0-8 6-10 8-14z" fill="#5a3d25"/><path d="M74 212h33v10H74zM113 212h33v10h-33z" fill="${rib}"/><path d="M77 232h28M77 246h28M115 232h28M115 246h28" stroke="${rib}" stroke-width="3"/>`,
    torso: ({ tela, t, rib }) => `<path d="M76 100c10-8 58-8 68 0l-5 50 9 54-14-6-8 12-16-9-16 9-8-12-14 6 9-54z" fill="${t[2]}"/><path d="M76 100c8-6 20-7 34-7v108l-16 9-8-12-14 6 9-54z" fill="${t[1]}"/><path d="M76 100c4-3 9-5 14-6l-6 56-7 52-5 2 9-54z" fill="${t[0]}" opacity=".7"/>
      <path d="M100 94h20v52l-10 9-10-9z" fill="${tela[1]}"/><path d="M100 100l20 9M120 100l-20 9M100 114l20 9M120 114l-20 9M100 128l20 9M120 128l-20 9" stroke="#e9dcc0" stroke-width="2.200"/><path d="M138 98 82 168" stroke="#2b1a0e" stroke-width="10"/><path d="M138 98 82 168" stroke="#7b522f" stroke-width="6"/><path d="m108 126 9 8-7 8-9-8z" fill="${rib}"/>
      <path d="M76 164h68v11H76z" fill="#2b1a0e"/><path d="M102 162h16v15h-16z" fill="${rib}"/><path d="M106 166h8v7h-8z" fill="#2b1a0e"/><path d="M126 170h18v22c-6 4-13 4-18 0z" fill="#5a3d25"/><path d="M125 168h20v8h-20z" fill="#7b522f"/>`,
    brazos: ({ tela, t, rib }) => `<path d="M78 100 56 142l12 26 14-9-6-17 14-30z" fill="${tela[1]}"/><path d="M142 100l22 42-14 26-13-9 7-19-14-30z" fill="${tela[2]}"/><path d="M60 138l16 6-3 9 7 7-12 9-12-26z" fill="#5a3d25"/><path d="M160 138l-16 6 1 9-7 7 12 9 14-26z" fill="#3a2616"/><path d="M58 146l16 5M144 151l17-5" stroke="${rib}" stroke-width="3"/>
      <path d="M62 102c4-14 22-15 29-7l-5 24c-9 4-18 3-24-4z" fill="${t[2]}"/><path d="M64 101c4-9 16-11 23-6l-13 20c-4 0-8-1-10-3z" fill="${t[0]}"/><path d="M60 88c18-12 82-12 100 0l-8 20c-16 10-28 12-42 22-14-10-26-12-42-22z" fill="${tela[2]}"/><path d="M60 88c12-8 30-10 50-10v52c-14-10-26-12-42-22z" fill="${tela[1]}"/><path d="M61 88c8-6 18-8 28-9l-14 32-7-3z" fill="${tela[0]}"/><circle cx="110" cy="110" r="7" fill="#2b1a0e"/><circle cx="110" cy="110" r="4.500" fill="${rib}"/>`,
    otra: ({ mano }) => `<g transform="rotate(14 68 172)"><path d="M68 108V214" stroke="#d8b98a" stroke-width="3.500"/><path d="M68 98l7 14-7-4-7 4z" fill="${mano?.[0] ?? '#c9d0d4'}"/><path d="M68 196l-7 8v14l7-6 7 6v-14z" fill="#c9463c"/></g><circle cx="68" cy="170" r="8.500" fill="#3a2616"/>`,
    tocado: ({ tela, sexo, rib, e }) => `<path d="M112 8C74 8 66 40 70 76c2 12 8 20 16 26l10-8C78 70 82 40 108 34c28 4 32 36 16 60l10 8c8-6 14-14 16-26 4-36-2-62-38-68z" fill="${tela[2]}"/><path d="M112 8C74 8 66 40 70 76c2 12 8 20 16 26l6-5C70 66 76 36 106 30z" fill="${tela[1]}"/><path d="M108 9C80 12 70 36 71 64l8-8C80 40 90 28 104 24z" fill="${tela[0]}"/><path d="M96 94C78 70 82 40 108 34c28 4 32 36 16 60" fill="none" stroke="${rib}" stroke-width="3"/>
      <g transform="translate(138 34) rotate(34)"><path d="M0 8C-7-4-7-22 0-36 7-22 7-4 0 8z" fill="${e > 2 ? rib : '#e9dcc0'}"/><path d="M0 14V-32" stroke="#6b4a2c" stroke-width="1.500"/></g><g transform="translate(142 42) rotate(56)"><path d="M0 6C-5-4-5-16 0-26 5-16 5-4 0 6z" fill="#c9463c"/></g>${sexo === 'ella' ? '<path d="M128 84c10 14 4 24 8 36 2 8-2 16-6 22-6-8-4-14-6-22-2-10-6-18-6-28z" fill="#a5562b"/><path d="M124 100l10 4M124 112l12 2M126 124l10 1" stroke="#6e3318" stroke-width="2.500"/><path d="M125 134h11v5h-11z" fill="#e9dcc0"/>' : ''}`,
  },
  caballero: {
    espalda: ({ tela, sexo }) => `<path d="M78 96 40 264 62 272 86 262 110 274 134 262 158 272 180 264 142 96z" fill="${tela[2]}"/><path d="M78 96 40 264 62 272 90 120z" fill="${tela[1]}"/><path d="M50 224 44 250M66 200 60 262" stroke="${tela[0]}" stroke-width="3" opacity=".6"/>${sexo === 'ella' ? '<path d="M84 60C70 90 74 118 82 132l12-20 32 0 12 20c8-14 12-42-2-72z" fill="#3c2413"/><path d="M84 60C70 90 74 118 82 132l8-14c-6-18-4-40 2-56z" fill="#6a4327"/>' : ''}`,
    piernas: ({ t, rib }) => `<path d="M84 184h23l-2 92H70c0-8 6-10 9-14z" fill="${t[2]}"/><path d="M113 184h23l5 78c3 4 9 6 9 14h-35z" fill="${t[2]}"/><path d="M86 188h9l-3 74-10 12H72c2-6 6-8 9-12z" fill="${t[0]}"/><path d="M95 188h10l-2 86H86l7-14z" fill="${t[1]}"/><path d="M115 188h9l3 72 4 14h-14z" fill="${t[0]}" opacity=".8"/><path d="M124 188h10l5 74c3 4 6 7 8 12h-13l-7-14z" fill="${t[1]}"/>
      <path d="M80 216l13-6 14 6-2 16-13 6-13-6zM113 216l13-6 14 6 1 16-13 6-14-6z" fill="${rib}"/><path d="M84 218l9-4v18l-10-3zM117 218l9-4v18l-10-3z" fill="${t[0]}"/><path d="M78 248h27M115 248h27M76 262h28M116 262h29" stroke="${t[2]}" stroke-width="2.500"/>`,
    torso: ({ tela, t, rib }) => `<path d="M76 98c18-8 50-8 68 0l-6 52 10 46c-24 10-52 10-76 0l10-46z" fill="${t[2]}"/><path d="M78 98c10-4 21-6 32-6v110c-12 0-24-2-34-6l9-46z" fill="${t[1]}"/><path d="M80 99c6-3 13-4 19-5l-10 54-6 42-6-2 8-40z" fill="${t[0]}"/>
      <path d="M88 96h44l-4 60 8 50-26 10-26-10 8-50z" fill="${tela[2]}"/><path d="M88 96h22v120l-26-10 8-50z" fill="${tela[1]}"/><path d="M92 98h8l-3 58-6 50-5-2 8-48z" fill="${tela[0]}" opacity=".7"/><path d="M84 200l26 10 26-10" fill="none" stroke="${rib}" stroke-width="4"/><path d="M88 96h44" stroke="${rib}" stroke-width="4"/>
      ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M107.500 114h5l-2.500-9z" fill="${rib}" transform="rotate(${a} 110 126)"/>`).join('')}<circle cx="110" cy="126" r="9" fill="${rib}"/><circle cx="110" cy="126" r="5" fill="${tela[2]}"/><path d="M78 164h64v12H78z" fill="#2b1a0e"/><path d="M102 162h16v16h-16z" fill="${rib}"/><path d="M106 166h8v8h-8z" fill="#2b1a0e"/>`,
    brazos: ({ t, rib }) => `<path d="M76 100 56 142l16 26 12-9-8-19 14-30z" fill="${t[2]}"/><path d="M74 106 58 142l12 20 5-4-9-17 14-32z" fill="${t[1]}"/><path d="M144 100l20 42-16 26-12-9 8-19-14-30z" fill="${t[2]}"/><path d="M146 106l15 36-12 20-4-4 8-17-13-32z" fill="${t[1]}"/><path d="M54 138l20-2 2 10-18 2zM146 136l20 2-3 10-18-2z" fill="${rib}"/>
      <path d="M52 104c2-20 30-28 42-14l-8 32c-14 6-28 2-34-8z" fill="${t[2]}"/><path d="M56 103c3-14 22-20 34-11l-18 26c-7 0-13-3-16-7z" fill="${t[0]}"/><path d="M168 104c-2-20-30-28-42-14l8 32c14 6 28 2 34-8z" fill="${t[2]}"/><path d="M131 91c12-7 30-1 33 12l-8 14-18 3z" fill="${t[1]}"/><path d="M58 112c8 6 18 8 28 6M162 112c-8 6-18 8-28 6" fill="none" stroke="${rib}" stroke-width="3"/>`,
    tocado: ({ tela, t, rib, e }) => `<path d="M110 24C98 2 62-2 46 22c14-4 18 0 22 6-12 2-16 12-14 24 12-14 26-20 56-22z" fill="${tela[2]}"/><path d="M110 24C98 6 66 4 52 20c14-2 20 2 24 9-10 2-14 8-15 15 12-10 26-14 49-15z" fill="${tela[1]}"/><path d="M106 22C94 10 74 9 62 17c12 0 18 4 21 10z" fill="${tela[0]}"/>
      <path d="M110 20C76 20 70 48 72 92l14 12V62h12l8-6 4 30 4-30 8 6h12v42l14-12c2-44-4-72-38-72z" fill="${t[2]}"/><path d="M108 23C80 24 75 48 76 90l7 7V58h14l9-7z" fill="${t[1]}"/><path d="M104 24C84 27 78 48 79 80l5-4V56l10-1z" fill="${t[0]}"/><path d="M112 23c28 1 33 25 32 67l-7 7V58h-14l-9-7z" fill="${t[1]}" opacity=".75"/><path d="M106 18h8l2 66-6 8-6-8z" fill="${rib}"/><path d="M74 54c20-6 52-6 72 0" fill="none" stroke="${rib}" stroke-width="5"/>${e > 2 ? `<path d="M72 60 50 34l24 8zM148 60l22-26-24 8z" fill="${rib}"/>` : ''}`,
  },
  mago: {
    espalda: ({ tela, sexo }) => `<path d="M74 92 48 250 66 262 154 262 172 250 146 92z" fill="${tela[2]}"/>${sexo === 'ella' ? '<path d="M84 56C66 90 64 134 76 168c8-10 12-18 18-22l32 0c6 4 10 12 18 22 12-34 10-78-8-112z" fill="#9298b8"/><path d="M84 56C66 90 64 134 76 168c6-8 9-14 13-18-8-30-6-64 4-90z" fill="#d9dcee"/>' : ''}`,
    piernas: ({ tela, t, rib, e }) => `<path d="M84 270h22v10H74c0-6 6-8 10-10zM114 270h22c4 2 10 4 10 10h-32z" fill="${t[2]}"/><path d="M80 170 60 266c30 12 70 12 100 0l-20-96z" fill="${tela[2]}"/><path d="M80 170 60 266c16 6 32 9 50 9V170z" fill="${tela[1]}"/><path d="M82 172 64 264l12 4 18-96z" fill="${tela[0]}" opacity=".75"/><path d="M100 172h20l8 98c-12 2-24 2-36 0z" fill="${t[1]}"/><path d="M100 172h10v99c-6 0-12 0-18-1z" fill="${t[0]}"/>
      <path d="M60 258c32 12 68 12 100 0v9c-32 12-68 12-100 0z" fill="${rib}"/>${[[72, 240], [84, 212], [138, 214], [148, 244]].map(([x, y]) => estrella(x, y, 6, rib)).join('')}${estrella(110, 226, 9, t[3])}${e > 1 ? estrella(110, 200, 5, '#fff') + estrella(110, 248, 5, '#fff') : ''}`,
    torso: ({ tela, t, rib }) => `<path d="M78 98c14-7 50-7 64 0l-4 50 4 30c-20 6-44 6-64 0l4-30z" fill="${tela[2]}"/><path d="M78 98c8-4 20-6 32-6v90c-12 0-22-1-32-4l4-30z" fill="${tela[1]}"/><path d="M98 94h24l-6 86h-12z" fill="${t[1]}"/><path d="M98 94h12v86h-6z" fill="${t[0]}"/><path d="M98 94l12 24 12-24" fill="none" stroke="${rib}" stroke-width="4"/>
      <path d="M78 160c20 7 44 7 64 0l1 14c-20 7-46 7-66 0z" fill="${t[2]}"/><path d="M122 170l14 40-9-4-5 8-6-42z" fill="${t[2]}"/><path d="m116 160 9 8-9 9-9-9z" fill="${rib}"/><path d="M84 172v18h12v-17z" fill="#5a3d25"/><path d="M83 170h14v7H83z" fill="#7b522f"/>`,
    brazos: ({ tela, rib }) => `<path d="M80 98 42 172l20 18 14 2 6-32 14-46z" fill="${tela[2]}"/><path d="M78 100 44 170l12 12 22-40 12-30z" fill="${tela[1]}"/><path d="M42 172l20 18 14 2 1-9-12-3-18-16z" fill="${rib}"/><path d="M140 98l38 74-20 18-14 2-6-32-14-46z" fill="${tela[2]}"/><path d="M178 172l-20 18-14 2-1-9 12-3 18-16z" fill="${rib}"/>
      <path d="M66 94c22-10 66-10 88 0l4 22c-28 12-68 12-96 0z" fill="${tela[2]}"/><path d="M66 94c12-6 28-8 44-8v39c-18 0-34-3-48-9z" fill="${tela[1]}"/><path d="M67 94c8-4 18-6 26-7l-14 34-17-5z" fill="${tela[0]}"/><path d="M62 114c28 12 68 12 96 0" fill="none" stroke="${rib}" stroke-width="4"/>${estrella(80, 104, 5, rib)}${estrella(140, 104, 5, rib)}`,
    otra: ({ mano }) => (mano ? `<ellipse cx="54" cy="150" rx="40" ry="34" fill="${mano[1]}" opacity=".22"/><g transform="rotate(-8 54 160)"><path d="M14 142 54 152 94 142v34L54 188 14 176z" fill="${mano[2]}"/><path d="M18 138c14-4 28 0 36 8v36c-10-7-24-10-36-7z" fill="#f7ecd2"/><path d="M90 138c-14-4-28 0-36 8v36c10-7 24-10 36-7z" fill="#e2d0a8"/><path d="M23 146c8-1 17 1 25 6M23 154c8-1 17 1 25 6M23 162c8-1 17 1 25 6M85 146c-8-1-17 1-25 6M85 154c-8-1-17 1-25 6" fill="none" stroke="#9a7a52" stroke-width="1.800"/>${estrella(73, 168, 6, mano[1])}<path d="M52 144h4v44h-4z" fill="${mano[3]}"/></g>${[[36, 126, 6], [56, 116, 8], [74, 128, 5]].map(([x, y, r]) => estrella(x, y, r, mano[0])).join('')}<circle cx="60" cy="188" r="8.500" fill="${PIEL_O}"/>` : `<circle cx="60" cy="182" r="8.500" fill="${PIEL}"/>`),
    tocado: ({ tela, sexo, t, rib, e }) => `${sexo === 'ella' ? '<path d="M86 48c-6 20-8 46-4 66 6-12 10-30 12-60zM134 48c6 20 8 46 4 66-6-12-10-30-12-60z" fill="#d9dcee"/>' : '<path d="M86 72c0 22 8 50 24 62 16-12 24-40 24-62-6 8-12 10-24 10s-18-2-24-10z" fill="#9298b8"/><path d="M86 72c0 22 8 50 24 62V82c-12 0-18-2-24-10z" fill="#d9dcee"/><path d="M98 80c6-5 18-5 24 0-6 3-18 3-24 0z" fill="#eef0fa"/>'}
      <path d="M52 54C76 40 144 40 168 54c-10 14-106 14-116 0z" fill="${tela[2]}"/><path d="M52 54c14-8 36-11 58-11v20c-26 0-50-2-58-9z" fill="${tela[1]}"/><path d="M80 50C82 24 98 0 136-12c-10 12-4 22 6 26-14 2-8 18-4 36-18 6-40 6-58 0z" fill="${tela[2]}"/><path d="M80 50C82 24 98 2 130-8c-16 14-22 34-22 62-10 0-20-1-28-4z" fill="${tela[1]}"/><path d="M82 48C84 26 96 8 116-1 100 16 95 32 94 52z" fill="${tela[0]}"/><path d="M80 42c18 6 40 6 57 0l2 9c-18 7-42 7-60 0z" fill="${t[1]}"/><path d="M102 41h14v13h-14z" fill="${rib}"/><path d="M106 45h6v5h-6z" fill="${t[2]}"/>${estrella(112, 22, 8, rib)}${e > 0 ? estrella(96, 30, 4, '#fff') + estrella(126, 4, 4, '#fff') : ''}<circle cx="143" cy="15" r="5" fill="${rib}"/>`,
  },
};
const CARA = (sexo, ojos, e, aura, pelo) => `<path d="M100 82h20v16c-6 5-14 5-20 0z" fill="${PIEL_O}"/><path d="M84 58c0-24 52-24 52 0 0 20-8 ${sexo === 'ella' ? 34 : 36}-26 ${sexo === 'ella' ? 34 : 36}S84 78 84 58z" fill="${PIEL}"/><path d="M110 40c26 0 28 12 26 26-2 16-10 28-26 28z" fill="${PIEL_O}" opacity=".55"/>
  ${pelo ? `<path d="M83 64c-2-30 52-34 54-2-6-10-14-14-24-15-12 1-22 6-30 17z" fill="${pelo[1]}"/><path d="M83 64c-1-20 16-28 32-25-14 4-24 12-32 25z" fill="${pelo[0]}"/>` : ''}<path d="M94 66h9M117 66h9" stroke="${ojos}" stroke-width="${e >= 3 ? 5 : 4}" stroke-linecap="round"/>${e >= 3 ? `<path d="M92 66h13M115 66h13" stroke="${aura}" stroke-width="9" opacity=".3" stroke-linecap="round"/>` : ''}
  ${sexo === 'ella' ? '<path d="M93 62c3-3 8-3 11 0l3-2M127 62c-3-3-8-3-11 0l-3-2" fill="none" stroke="#3a2413" stroke-width="2"/><path d="M104 81c4 3 8 3 12 0-3-3-9-3-12 0z" fill="#b5574c"/>' : '<path d="M92 59l12 2M128 59l-12 2" stroke="#4a2f1a" stroke-width="3" stroke-linecap="round"/><path d="M103 81h14" stroke="#8a5f40" stroke-width="2.500" stroke-linecap="round"/>'}`;

// Cuánto se agranda cada arma en su mano; las que no están, 1.05.
const ESCALA_EN_MANO = { arco: 1.3, arcoCorto: 1.35, arcoLargo: 1.15, sable: 1.1, espadon: 1.05, baston: 1.2, vara: 1.25, cetro: 1.05 };

/** `h`: { nivel, piezas, traje, alas, vocacion, sexo }. */
export function laminaHeroe({ nivel, piezas, traje, alas, vocacion, sexo = 'el' }) {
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
  const clase = CLASES[vocacion];
  const mano = enLaOtra(piezas);
  const v = clase && {
    e, sexo, rib: RIBETE[e], tela: t ? C[t.capa].slice(0, 3) : TELA[vocacion], mano: piezas.escudo && mano === { arquero: 'carcaj', mago: 'grimorio' }[vocacion] ? TONOS[piezas.escudo.grado - 1] : null,
    t: piezas.armadura ? TONOS[piezas.armadura.grado - 1] : t ? C[t.ropa].slice(0, 3).concat(C[t.ropa][0]) : { arquero: ['#b98a5a', '#8a6038', '#543820', '#e9dcc0'], caballero: ['#c9d0d4', '#8d99a1', '#4c575e', '#e8b64a'], mago: ['#e4dcf4', '#a99cd0', '#4e4478', '#ffe9bd'] }[vocacion],
  };
  const [pc, pm, po] = metal || [ropa, ropa, ropaO]; // sin armadura, o con una de tela o cuero, se ve su ropa. Con `??` la de cuero rompía la ficha entera
  return `<svg viewBox="0 ${clase ? -14 : 0} 220 ${clase ? 314 : 300}" aria-hidden="true">
    <defs><radialGradient id="lam-a"><stop offset="0" stop-color="${aura}" stop-opacity=".5"/><stop offset="1" stop-color="${aura}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="110" cy="150" rx="${84 + e * 6}" ry="${120 + e * 7}" fill="url(#lam-a)" opacity="${0.35 + e * 0.15}"/>
    <ellipse cx="110" cy="284" rx="62" ry="10" fill="#000" opacity=".55"/>
    ${campo ? `<ellipse cx="110" cy="156" rx="84" ry="132" fill="${campo[1]}" opacity=".13"/><ellipse cx="110" cy="156" rx="84" ry="132" fill="none" stroke="${campo[0]}" stroke-width="2" opacity=".8"/><ellipse cx="110" cy="156" rx="76" ry="122" fill="none" stroke="${campo[3]}" stroke-width="1.500" stroke-dasharray="7 6" opacity=".7"/>` : ''}
    ${e === 4 ? [[40, 90], [180, 70], [30, 170], [192, 160], [60, 40], [160, 34]].map(([x, y]) => `<path d="m${x} ${y - 7} 4 7-4 7-4-7z" fill="#ffe9bd"/>`).join('') : ''}
    ${alas ? [1, -1].map((l) => `<g transform="translate(110 0) scale(${l} 1)"><path d="M22 118C40 60 74 30 106 18 104 44 100 58 94 70c6 0 8 0 12-2-4 22-12 34-22 44 6 2 8 2 12 1-10 22-36 38-66 36z" fill="#241c1a"/><path d="M24 118C42 72 70 44 98 28 88 60 70 92 26 134z" fill="#ff9d3c" opacity=".85"/><path d="M24 118C42 80 62 58 84 44 72 74 54 98 26 124z" fill="#ffe2a1"/></g>`).join('') : ''}
    ${clase ? ['espalda', 'piernas', 'torso', 'brazos'].map((capa) => clase[capa](v)).join('') : `
    <path d="M78 96 44 ${e ? 262 : 226} 66 ${e ? 272 : 232} 88 ${e ? 262 : 226} 110 ${e ? 274 : 236} 132 ${e ? 262 : 226} 154 ${e ? 272 : 232} 176 ${e ? 262 : 226} 142 96z" fill="${capaO}"/>
    <path d="M78 96 44 ${e ? 262 : 226} 66 ${e ? 272 : 232} 90 120z" fill="${capa}"/>
    <path d="M86 184h20l-2 78H82z" fill="${ropaO}"/><path d="M114 184h20l4 78h-22z" fill="${ropaO}"/><path d="M86 184h9l-3 78H82z" fill="${ropa}"/><path d="M114 184h8l2 78h-8z" fill="${ropa}"/>
    <path d="M78 246h27v32H70c0-8 6-10 8-14z" fill="#2b1c12"/><path d="M115 246h27v18c2 4 8 6 8 14h-35z" fill="#2b1c12"/>${bota ? `<path d="M78 246h27v24H72c2-6 4-10 6-14zM115 246h27v12c2 4 5 7 7 12h-34z" fill="${bota[1]}"/><path d="M78 246h9v24H72c2-6 4-10 6-14zM115 246h9v24h-9z" fill="${bota[0]}"/><path d="M77 244h29v7H77zM114 244h29v7h-29z" fill="${bota[3]}"/>` : ''}${e > 1 || metal ? `<path d="M80 226h24v22H80zM116 226h24v22h-24z" fill="${pm}"/><path d="M80 226h9v22h-9zM116 226h9v22h-9z" fill="${pc}"/>` : ''}
    <path d="M74 100c10-8 62-8 72 0l-6 52 6 48c-24 10-48 10-72 0l6-48z" fill="${ropaO}"/><path d="M74 100c8-6 20-7 36-7v112c-14 0-26-2-36-5l6-48z" fill="${ropa}"/>
    ${metal ? `<path d="M80 98c18-7 42-7 60 0l-5 50c-16 9-34 9-50 0z" fill="${po}"/><path d="M80 98c10-4 20-5 30-5v62c-9 0-17-2-25-7z" fill="${pm}"/><path d="M84 101c6-3 12-4 18-4l-10 44-5-3z" fill="${pc}" opacity=".85"/><path d="M85 148c16 9 34 9 50 0l3 24c-18 8-38 8-56 0z" fill="${po}"/><path d="M82 160c18 8 38 8 56 0" stroke="${pc}" stroke-width="2" fill="none"/>` : `<path d="M96 95l14 26 14-26" fill="none" stroke="#e9c9a0" stroke-width="5"/>`}
    <path d="M78 166h64v11H78z" fill="#3b2616"/><path d="M103 164h14v15h-14z" fill="#e8b64a"/><path d="M107 168h6v7h-6z" fill="#3b2616"/>
    <path d="M76 100 56 142l16 26 12-9-8-19 14-30z" fill="${ropaO}"/><path d="M144 100l20 42-16 26-12-9 8-19-14-30z" fill="${ropaO}"/>
    <path d="M62 100c4-14 24-16 30-6l-6 24c-10 4-20 2-26-4z" fill="${po}"/><path d="M64 100c4-10 18-12 24-6l-14 20c-4 0-8-1-11-4z" fill="${pc}"/><path d="M158 100c-4-14-24-16-30-6l6 24c10 4 20 2 26-4z" fill="${po}"/><path d="M134 95c8-4 18 0 21 6l-6 12-13 1z" fill="${pm}"/>
    `}
    ${enMano ? `<g transform="translate(160 172) rotate(8) scale(${ESCALA_EN_MANO[piezas.arma.clase] ?? 1.05})">${enMano.dibujo(hoja)}</g>` : palo ? `<g transform="rotate(8 156 164)"><path d="M160 196 162 46 170 40 174 48 171 196z" fill="${hoja[2]}"/><path d="M162 194 164 48 168 46 166 194z" fill="${hoja[0]}"/><circle cx="167" cy="96" r="4" fill="${hoja[2]}"/></g>` : `<g transform="rotate(8 156 164)"><path d="m156 160 9-122 6-14 6 14-3 124z" fill="${hoja[2]}"/><path d="m159 160 8-122 4-14 1 138z" fill="${hoja[0]}"/><path d="m171 24 6 14-3 122h-3z" fill="${hoja[1]}"/><path d="M142 158h46l-5 9h-36z" fill="${hoja[3]}"/><path d="M161 167h9v24h-9z" fill="#4a2f1a"/><circle cx="165.500" cy="195" r="6" fill="${hoja[1]}"/></g>`}
    <circle cx="154" cy="172" r="8.500" fill="#2b1c12"/>
    ${conEscudo({ piezas }) && !(clase && v.mano) ? `<path d="M22 132 58 122l36 10c0 40-14 60-36 72-22-12-36-32-36-72z" fill="#1c1612"/><path d="M27 136 58 127l31 9c0 34-12 51-31 62-19-11-31-28-31-62z" fill="${e >= 4 ? '#e8b64a' : e >= 2 ? '#8d99a1' : '#8a5a30'}"/><path d="M27 136 58 127v71c-19-11-31-28-31-62z" fill="#fff" opacity=".16"/><path d="m58 143 13 17-13 22-13-22z" fill="#1c1612"/><path d="m58 148 9 12-9 16-9-16z" fill="${aura}"/>` : clase?.otra?.(v) ?? ''}
    ${clase ? CARA(sexo, ojos, e, aura, vocacion === 'arquero' && PELO.arquero) + (vocacion === 'caballero' && sexo === 'el' ? '<path d="M86 70c2 18 10 28 24 28s22-10 24-28c-6 8-12 6-24 6s-18 2-24-6z" fill="#6a4327"/><path d="M103 83h14" stroke="#3c2413" stroke-width="3"/>' : '') + clase.tocado(v) : `
    <path d="M100 82h20v16c-6 5-14 5-20 0z" fill="#c99f74"/>
    <path d="M84 58c0-24 52-24 52 0 0 20-8 36-26 36S84 78 84 58z" fill="#e9c9a0"/><path d="M110 40c26 0 28 12 26 26-2 16-10 28-26 28z" fill="#c99f74" opacity=".55"/>
    <path d="M94 65h9M117 65h9" stroke="${ojos}" stroke-width="${e >= 3 ? 5 : 4}" stroke-linecap="round"/>${e >= 3 ? `<path d="M92 65h13M115 65h13" stroke="${aura}" stroke-width="9" opacity=".3" stroke-linecap="round"/>` : ''}<path d="M103 81h14" stroke="#8a5f40" stroke-width="2.500" stroke-linecap="round"/>
    ${e < 2 ? `<path d="M80 60c-4-34 64-38 60 0-4-10-8-14-14-16-8 6-22 6-32 2-6 2-10 6-14 14z" fill="#5b3a20"/><path d="M84 50c4-18 30-22 40-12-14 0-24 4-40 12z" fill="#7d5330"/>` : `<path d="M110 14c-28 2-38 26-34 62l12 14c-8-26-2-42 22-44 24 2 30 18 22 44l12-14c4-36-6-60-34-62z" fill="${capaO}"/><path d="M110 14c-28 2-38 26-34 62l8 8c-5-32 4-50 26-56z" fill="${capa}"/>`}
    `}
    ${e === 4 && !clase ? '<path d="M82 34 86 6l12 16 12-20 12 20 12-16 4 28c-18-8-38-8-56 0z" fill="#e8b64a"/><path d="M82 34 86 6l12 16 12-20v26c-10 0-20 2-28 6z" fill="#ffe9bd"/>' : ''}
    ${joya ? `<path d="M92 96c4 14 10 20 18 20s14-6 18-20" fill="none" stroke="${joya[0]}" stroke-width="2.500"/><path d="m110 112 7 8-7 11-7-11z" fill="${joya[2]}"/><path d="m110 115 5 6-5 7-5-7z" fill="${joya[1]}"/>` : ''}
  </svg>`;
}
