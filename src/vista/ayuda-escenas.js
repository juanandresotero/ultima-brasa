// Los dibujitos del cuento de "Cómo se juega": una escena por capítulo, que cuenta lo que pasó en unos veinte segundos
// y vuelve a empezar. Son SVG animados por dentro, así cada escena lleva su propio reloj y arranca de cero al cambiar de capítulo.
// Todas se dibujan en un cuadro de 400 x 480; lo importante va lejos de los bordes, que se recortan según la pantalla.

const n = (v) => +v.toFixed(3);

/** Los cuadros de una animación, [segundo, valor]: se completa sola al principio y al final, y da la vuelta con la escena. */
function tiempos(cuadros, dura, suave) {
  const c = cuadros.map(([t, v]) => [Math.min(t, dura), v]);
  if (c[0][0] > 0) c.unshift([0, c[0][1]]);
  if (c.at(-1)[0] < dura) c.push([dura, c.at(-1)[1]]);
  const curva = suave ? ` calcMode="spline" keySplines="${c.slice(1).map(() => '.4 0 .6 1').join(';')}"` : '';
  return `values="${c.map(([, v]) => v).join(';')}" keyTimes="${c.map(([t]) => n(t / dura)).join(';')}" dur="${dura}s" repeatCount="indefinite"${curva}`;
}
const cambia = (que, cuadros, dura) => `<animate attributeName="${que}" ${tiempos(cuadros, dura)}/>`;
const mueve = (tipo, cuadros, dura, suave = true) => `<animateTransform attributeName="transform" type="${tipo}" additive="sum" ${tiempos(cuadros, dura, suave)}/>`;
/** Las animaciones de una escena que dura `T` segundos: aparecer, cambiar algo, ir, crecer y girar. */
const reloj = (T) => ({
  op: (c) => cambia('opacity', c, T),
  pinta: (que, c) => cambia(que, c, T),
  va: (c, suave) => mueve('translate', c, T, suave),
  es: (c) => mueve('scale', c, T),
  gi: (c) => mueve('rotate', c, T, false),
});
/** Un movimiento corto que se repite solo, sin mirar el reloj de la escena: el fuego, un paso, un parpadeo. */
const vaiven = (tipo, valores, dura, espera = 0) => `<animateTransform attributeName="transform" type="${tipo}" additive="sum" values="${valores}" dur="${dura}s" begin="${-espera}s" repeatCount="indefinite"/>`;
const late = (valores, dura) => `<animate attributeName="opacity" values="${valores}" dur="${dura}s" repeatCount="indefinite"/>`;

const luz = (id, color, fuerza) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${fuerza}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const suelo = (id, centro, borde) => `<radialGradient id="${id}"><stop offset="0" stop-color="${centro}" stop-opacity=".95"/><stop offset=".7" stop-color="${borde}" stop-opacity=".8"/><stop offset="1" stop-color="${borde}" stop-opacity="0"/></radialGradient>`;
const DEFS = luz('es-calor', '#ffb35c', 0.85) + luz('es-rescoldo', '#e0691f', 0.6) + luz('es-ki', '#5ac8ff', 0.7) + luz('es-dia', '#fff0b0', 0.95)
  + suelo('es-tierra', '#5a4a2c', '#3a3320') + suelo('es-prado', '#56703c', '#2f4028')
  + '<linearGradient id="es-tarde" x2="0" y2="1"><stop offset="0" stop-color="#3f6fa8"/><stop offset=".5" stop-color="#e99a62"/><stop offset=".78" stop-color="#ffd9a0"/></linearGradient>'
  + '<linearGradient id="es-noche" x2="0" y2="1"><stop offset="0" stop-color="#0b1320"/><stop offset=".6" stop-color="#05070c"/></linearGradient>'
  + '<filter id="es-humo" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="13"/></filter>';

/** La escena entera: el telón negro la abre y la cierra, para que la vuelta no se note. `foto` es el segundo que se muestra quieto a quien pidió menos movimiento. */
const escena = (dura, foto, adentro) => `<svg class="escena" viewBox="0 0 400 480" preserveAspectRatio="xMidYMid slice" data-foto="${foto}" aria-hidden="true"><defs>${DEFS}</defs>${adentro}
  <rect width="400" height="480" fill="#05070c">${cambia('opacity', [[0, 1], [1, 0], [dura - 1, 0], [dura, 1]], dura)}</rect></svg>`;

// --- Las piezas que se repiten de una escena a otra ---

const GOTA = 'M0 0C-15-4-13-22 0-42 13-22 15-4 0 0z';
/** Una llama que baila, parada en (x, y). `adentro` son las animaciones del conjunto: crecer, achicarse, apagarse. */
function llama(x, y, tam = 1, adentro = '') {
  const capa = (color, escala, dura) => `<g transform="scale(${escala})"><path d="${GOTA}" fill="${color}">${vaiven('scale', '1 1;.9 1.14;1.07 .93;1 1', dura)}</path></g>`;
  return `<g transform="translate(${x} ${y}) scale(${tam})">${adentro}${capa('#d8421c', 1, 0.9)}${capa('#ff9d3c', 0.7, 0.7)}${capa('#ffe9bd', 0.4, 0.5)}</g>`;
}

/** Una hoguera con su ronda de piedras. `fuego` anima la llama. */
function hoguera(x, y, tam, fuego = '') {
  const piedra = (dx, dy, i) => `<ellipse cx="${dx}" cy="${n(dy)}" rx="7.5" ry="5.5" fill="${['#a9a6a0', '#8d8a86'][i % 2]}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${tam})">${[-20, -8, 8, 20].map((dx, i) => piedra(dx, -5, i)).join('')}
    <path d="M-20 3 15-8l3 5-35 11z" fill="#5a3a22"/><path d="M20 3-15-8l-3 5 35 11z" fill="#6b4528"/>
    ${llama(0, -2, 1, fuego)}${[-27, -16, -5, 6, 17, 27].map((dx, i) => piedra(dx, 5 - Math.abs(dx) / 7, i + 1)).join('')}</g>`;
}

/** Alguien de capa, parado en (x, y). */
const persona = (x, y, tam, color, adentro = '') => `<g transform="translate(${x} ${y}) scale(${tam})">${adentro}<path d="M-8 0-6-22Q0-30 6-22L8 0z" fill="${color}"/><circle cy="-29" r="5.5" fill="${color}"/></g>`;
const paso = vaiven('translate', '0 0;0 -1.6;0 0', 0.42);

/** Un par de ojos que parpadea. `adentro` anima el par entero. */
const ojos = (x, y, r, color, adentro = '', espera = 0) => `<g transform="translate(${x} ${y})">${adentro}<g><ellipse cx="${n(-r * 1.6)}" rx="${r}" ry="${n(r * 0.7)}" fill="${color}"/><ellipse cx="${n(r * 1.6)}" rx="${r}" ry="${n(r * 0.7)}" fill="${color}"/>
  <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .1;1 1;1 1" keyTimes="0;.44;.5;.56;1" dur="${3 + (x % 5) * 0.5}s" begin="${-espera}s" repeatCount="indefinite"/></g></g>`;

/** Una cosa de lo oscuro, parada en (x, y). `mira`: 1 hacia la izquierda, -1 hacia la derecha. */
const bicho = (x, y, tam, mira, adentro = '', ojo = '#ff543a') => `<g transform="translate(${x} ${y}) scale(${tam * mira} ${tam})">${adentro}
  <path d="M-26 0C-32-18-22-40-2-44 16-47 32-36 35-18 36-8 35 0 31 0L26-11 20 0 8 0 4-11-2 0-14 0-18-12-22 0z" fill="#090c13" stroke="#232a38"/>
  <path d="M-4-43l5-10 4 9 6-9 3 10 7-6 0 9z" fill="#090c13"/><circle cx="-27" cy="-38" r="13" fill="#090c13" stroke="#232a38"/>
  <path d="M-36-47l-7-15 12 9zM-21-49l5-15 5 13z" fill="#090c13"/>
  <ellipse cx="-32" cy="-39" rx="3" ry="2.2" fill="${ojo}"/><ellipse cx="-22" cy="-39" rx="3" ry="2.2" fill="${ojo}"/>
  <path d="M-36-31l3 4 3-4 3 4 3-4 3 4" stroke="#c9c3b2" fill="none" opacity=".7"/></g>`;

/** El sol apagado: un disco negro, agrietado, con el borde que apenas quema. */
const solMuerto = (x, y, r, adentro = '') => `<g transform="translate(${x} ${y})">${adentro}<circle r="${n(r * 1.7)}" fill="url(#es-rescoldo)" opacity=".45"/>
  <circle r="${r}" fill="#04050a" stroke="#d4733f" stroke-width="${n(r / 20)}"><animate attributeName="stroke-opacity" values=".95;.45;.95" dur="4s" repeatCount="indefinite"/></circle>
  <g transform="scale(${n(r / 36)})"><path d="M-24-14l10 6-3 10 10 5M24-20l-7 11 6 8M-10 28l7-9 10 3M-30 8l9 2" stroke="#8a4526" stroke-width="1.5" fill="none"/></g></g>`;

const hexa = (r) => Array.from({ length: 6 }, (_, i) => `${n(Math.cos(i * Math.PI / 3) * r)},${n(Math.sin(i * Math.PI / 3) * r)}`).join(' ');
const gira = (dura, reves) => `<animateTransform attributeName="transform" type="rotate" from="0" to="${reves ? -360 : 360}" dur="${dura}s" repeatCount="indefinite"/>`;
/** El Núcleo: hexágonos que giran uno contra otro. */
const brasa = (r) => [['#8a2f14', 1, 16], ['#e0691f', 0.78, 11], ['#ff9d3c', 0.52, 16], ['#ffe9bd', 0.28, 11]].map(([color, parte, dura], i) => `<polygon points="${hexa(r * parte)}" fill="${color}">${gira(dura, i % 2)}</polygon>`).join('');

const arbolSeco = (x, base, alto, ancho, color) => `<g fill="none" stroke="${color}" stroke-linecap="round"><path d="M${x} ${base}V${base - alto}" stroke-width="${ancho}"/>
  <path d="M${x} ${n(base - alto * 0.5)}l${n(-ancho * 2.4)} ${n(-alto * 0.2)}l${n(-ancho * 0.6)} ${n(-alto * 0.14)}M${x} ${n(base - alto * 0.66)}l${n(ancho * 2.8)} ${n(-alto * 0.18)}l${n(ancho * 0.4)} ${n(-alto * 0.13)}M${x} ${n(base - alto * 0.84)}l${n(-ancho * 1.7)} ${n(-alto * 0.15)}" stroke-width="${n(ancho * 0.42)}"/></g>`;
const pino = (x, base, alto, color) => `<path d="M${x - 3} ${base}v${-alto * 0.2}h6v${alto * 0.2}z" fill="#4a3424"/><path d="M${x} ${base - alto}l${alto * 0.26} ${alto * 0.5}h${-alto * 0.1}l${alto * 0.12} ${alto * 0.34}h${-alto * 0.56}l${alto * 0.12} ${-alto * 0.34}h${-alto * 0.1}z" fill="${color}"/>`;
const farol = (x, y, tam = 1) => `<g transform="translate(${x} ${y}) scale(${tam})"><path d="M-2 0v-44h4v44z" fill="#4a3424"/><path d="M-9-44h18v-3H-9z" fill="#2c2018"/><path d="M-7-66h14v19H-7z" fill="#ffd27a"/><path d="M-7-66h14v19H-7z" fill="none" stroke="#2c2018" stroke-width="2"/><path d="M-10-66 0-76l10 10z" fill="#2c2018"/><circle cy="-56" r="3.5" fill="#fff6d8">${late('1;.6;1', 0.8)}</circle></g>`;
/** El héroe del juego, metido en la escena. */
const encaja = (dibujo, x, y, ancho, alto) => dibujo.replace('<svg ', `<svg x="${x}" y="${y}" width="${ancho}" height="${alto}" `);

// --- Capítulo I: una tarde cualquiera, el sol se queda sin aire y se apaga ---
function elSolSeApaga() {
  const T = 20, { op, pinta, va, gi } = reloj(T);
  const SOL = [200, 140], titila = [[5, 1], [5.4, 0.5], [5.7, 0.9], [6.6, 0.4], [6.9, 0.75], [7.8, 0.25], [8.1, 0.5], [9, 0]];
  const casas = [[62, 377, 36, 26], [118, 371, 30, 24], [286, 398, 34, 26], [340, 399, 28, 22]];
  const ventanas = ([x, y, w, h], color, adentro = '') => [-1, 1].map((l) => `<rect x="${x + l * w / 4 - 3}" y="${n(y - h * 0.72)}" width="6" height="8" fill="${color}">${adentro}</rect>`).join('');
  const casa = (c) => { const [x, y, w, h] = c; return `<path d="M${x - w / 2} ${y}v${-h}h${w}v${h}z" fill="#a06e4a"/><path d="M${x - w / 2 - 4} ${y - h}L${x} ${y - h - 15}L${x + w / 2 + 4} ${y - h}z" fill="#74382a"/>${ventanas(c, '#4a3020')}`; };
  const ave = (x, y, espera) => `<g>${va([[0, `${x} ${y}`], [6, `${x + 250} ${y - 20}`], [8.6, `${x + 540} ${y - 190}`]], false)}<path d="M-7 0q3.5-5 7 0q3.5-5 7 0" stroke="#3a2c26" stroke-width="1.7" fill="none">${vaiven('scale', '1 1;1 -.5;1 1', 0.5, espera)}</path></g>`;
  const nube = (x, y, tam) => `<g transform="translate(${x} ${y}) scale(${tam})" fill="#fff3e0" opacity=".85">${va([[0, '0 0'], [T, '26 0']], false)}<ellipse rx="30" ry="9"/><ellipse cx="-12" cy="-7" rx="15" ry="9"/><ellipse cx="10" cy="-9" rx="17" ry="11"/></g>`;
  const gente = [[150, 436, '#5a4030', -60], [176, 439, '#6b4a36', -34], [252, 436, '#4a3628', 46]];
  const ceniza = Array.from({ length: 14 }, (_, i) => { const t = 9.4 + i * 0.55, fin = Math.min(t + 6, 19.5); return `<circle cx="${164 + (i * 37) % 76}" cy="${150 + (i * 13) % 30}" r="${1.2 + (i % 3) * 0.5}" fill="#ffb070">${op([[0, 0], [t, 0], [t + 0.3, 0.9], [fin - 0.6, 0.5], [fin, 0]])}${va([[t, '0 0'], [fin, `${(i % 5 - 2) * 12} 250`]], false)}</circle>`; }).join('');
  const humo = [9.3, 10.4, 11.5, 12.6, 13.7, 14.8].map((t, i) => `<circle cx="${196 + i * 2}" cy="98" r="${9 + i}" fill="#6b6470">${op([[0, 0], [t, 0], [t + 0.6, 0.4], [t + 4.4, 0]])}${va([[t, '0 0'], [t + 4.4, `${i % 2 ? 22 : -16} -90`]], false)}</circle>`).join('');
  return escena(T, 12, `<rect width="400" height="480" fill="url(#es-tarde)"/>
    <circle cx="${SOL[0]}" cy="${SOL[1]}" r="170" fill="url(#es-dia)">${op(titila)}</circle>
    <g transform="translate(${SOL})">${op(titila)}<g stroke="#fff3c4" stroke-width="3" stroke-linecap="round">${gira(40)}${Array.from({ length: 12 }, (_, i) => `<path d="M0-54V-${i % 2 ? 66 : 74}" transform="rotate(${i * 30})"/>`).join('')}</g></g>
    <circle cx="${SOL[0]}" cy="${SOL[1]}" r="44" fill="#fff3c4">${pinta('fill', [[5, '#fff3c4'], [5.4, '#ffb04a'], [5.7, '#ffe9a0'], [6.6, '#ff8a3a'], [6.9, '#ffc56a'], [7.8, '#d8421c'], [8.1, '#ff8a3a'], [9, '#3a0d06'], [9.5, '#04050a']])}</circle>
    ${nube(84, 92, 1)}${nube(318, 196, 0.8)}${nube(300, 64, 0.6)}${ave(-30, 120, 0)}${ave(-52, 134, 0.2)}${ave(-58, 108, 0.35)}${ave(-90, 150, 0.1)}
    <path d="M0 322Q100 268 200 306T400 288V480H0z" fill="#7d9a68"/><path d="M0 392Q110 346 230 382T400 372V480H0z" fill="#557a4a"/>
    ${pino(26, 386, 44, '#2f5236')}${pino(168, 372, 38, '#2f5236')}${pino(374, 380, 50, '#2f5236')}${pino(242, 388, 30, '#3a6040')}
    ${casas.map(casa).join('')}
    <path d="M196 378l4-44h10l4 44z" fill="#c9b79a"/><g transform="translate(205 332)"><g fill="#f1e4c8" stroke="#8a6a4a">${gi([[0, 0], [8.2, 300], [10.5, 336]])}${[0, 90, 180, 270].map((a) => `<path d="M-3-4h6l2-26h-10z" transform="rotate(${a})"/>`).join('')}</g><circle r="3" fill="#5a4030"/></g>
    <path d="M0 432Q200 410 400 430V480H0z" fill="#3d5c38"/>
    ${gente.map(([x, y, color, desde]) => persona(x, y, 1.15, color, va([[0, `${desde} 0`], [5, '0 0']], false) + vaiven('translate', '0 0;0 -1.4;0 0', 0.42) )).join('')}
    <rect width="400" height="480" fill="#04060b">${op([[5, 0], [5.4, 0.35], [5.7, 0.08], [6.6, 0.45], [6.9, 0.2], [7.8, 0.6], [8.1, 0.4], [9, 0.9]])}</rect>
    ${humo}${solMuerto(SOL[0], SOL[1], 44, op([[8.8, 0], [9.3, 1]]))}
    <circle cx="${SOL[0]}" cy="${SOL[1]}" r="44" fill="none" stroke="#ffb35c" stroke-width="3">${pinta('r', [[9, 44], [10.6, 160]])}${op([[0, 0], [8.95, 0], [9, 0.9], [10.6, 0]])}</circle>
    ${ceniza}
    ${casas.map((c, i) => `<g>${op([[0, 0], [11.2 + i * 0.9, 0], [11.4 + i * 0.9, 1]])}<circle cx="${c[0]}" cy="${n(c[1] - c[3] * 0.6)}" r="26" fill="url(#es-calor)" opacity=".5"/>${ventanas(c, '#ffc45c')}</g>`).join('')}
    ${gente.map(([x, y], i) => `<g>${op([[0, 0], [12.4 + i * 0.8, 0], [12.7 + i * 0.8, 1]])}<circle cx="${x + 10}" cy="${y - 18}" r="24" fill="url(#es-calor)" opacity=".7"/><circle cx="${x + 10}" cy="${y - 18}" r="2.4" fill="#fff0c0">${late('1;.6;1', 0.9)}</circle></g>`).join('')}`);
}

// --- Capítulo II: la gente junto a las hogueras, que se apagan una por una ---
function lasHogueras() {
  const T = 22, { op, va, es } = reloj(T);
  const lejana = (x, y, tam, muere) => `<g transform="translate(${x} ${y}) scale(${tam})">
    <circle r="78" fill="url(#es-calor)">${op([[muere - 1, 1], [muere, 0]])}</circle>
    <g>${op([[muere - 2.4, 1], [muere - 1.2, 0]])}${[[-34, 6], [-20, 12], [22, 12], [36, 5]].map(([dx, dy]) => persona(dx, dy, 0.9, '#4a3423')).join('')}</g>
    <g>${op([[muere - 0.6, 1], [muere + 0.4, 0.25]])}${hoguera(0, 0, 0.8, es([[muere - 1.4, 1], [muere, 0]]))}</g>
    ${[0, 0.7, 1.4].map((mas, i) => `<circle cy="-14" r="${9 + i * 3}" fill="#7a7480">${op([[0, 0], [muere + mas, 0], [muere + mas + 0.5, 0.45], [muere + mas + 3.2, 0]])}${va([[muere + mas, '0 0'], [muere + mas + 3.2, `${i * 10 - 6} -70`]], false)}</circle>`).join('')}</g>`;
  // Quién está junto al fuego grande: dónde, de qué tamaño, de qué color, cuándo se va y hacia qué lado.
  const ronda = [[120, 400, 1.5, '#7a5436', 9.5, -1], [282, 400, 1.5, '#7a5436', 15.5, 1], [314, 420, 1.8, '#5e3f27', 11.5, 1], [140, 448, 2.1, '#1c120b', 13.5, -1], [262, 448, 2.1, '#1c120b', 18.6, 1]];
  const seVa = (t, lado) => op([[t, 1], [t + 1.6, 0]]) + va([[t, '0 0'], [t + 1.6, `${lado * 26} 0`]]);
  const chispas = Array.from({ length: 9 }, (_, i) => `<circle cx="${(i * 17) % 30 - 15}" cy="-30" r="1.6" fill="#ffd27a"><animate attributeName="opacity" values="0;1;0" dur="2.4s" begin="${-i * 0.27}s" repeatCount="indefinite"/>${vaiven('translate', `0 0;${i % 2 ? 14 : -12} -110`, 2.4, i * 0.27)}</circle>`).join('');
  const sinFuego = [[16.5, 1], [19.3, 0.3], [20.6, 0.14]];
  return escena(T, 6, `<rect width="400" height="480" fill="url(#es-noche)"/>${solMuerto(304, 72, 22)}
    <path d="M0 252Q80 216 170 246T330 226T400 240V480H0z" fill="#0c131d"/>${lejana(62, 250, 0.36, 8.5)}${lejana(334, 232, 0.3, 10.5)}
    <path d="M0 302Q120 262 230 298T400 282V480H0z" fill="#0a1018"/>${lejana(254, 292, 0.5, 12.5)}${lejana(112, 306, 0.56, 14.5)}
    <path d="M0 366Q200 338 400 362V480H0z" fill="#070b11"/>
    <g>${op(sinFuego)}<ellipse cx="200" cy="424" rx="215" ry="74" fill="url(#es-tierra)"/><circle cx="200" cy="392" r="205" fill="url(#es-calor)">${late('1;.86;1;.92;1', 1.3)}</circle></g>
    ${ronda.slice(0, 2).map(([x, y, tam, color, t, lado]) => persona(x, y, tam, color, seVa(t, lado))).join('')}
    ${persona(88, 420, 1.8, '#5e3f27', seVa(17, -1) + va([[3, '0 0'], [4.2, '36 0'], [4.9, '36 0'], [6.1, '0 0']]) + `<path d="M4-16h13v4H4z" fill="#6b4528">${op([[4.3, 1], [4.5, 0], [6.4, 0], [6.6, 1]])}</path>`)}
    ${persona(ronda[2][0], ronda[2][1], ronda[2][2], ronda[2][3], seVa(ronda[2][4], ronda[2][5]))}
    ${hoguera(200, 424, 2, es([[4.3, 1], [4.7, 1.28], [5.6, 1], [16.5, 1], [19.3, 0.24], [20.6, 0.1]]))}
    <ellipse cx="200" cy="426" rx="66" ry="24" fill="#05070c">${op([[16.5, 0], [20.6, 0.72]])}</ellipse>
    <circle cx="200" cy="420" r="16" fill="url(#es-rescoldo)">${op([[0, 0], [18.5, 0], [20, 1]])}${late('1;.5;1', 1.4)}</circle>
    <g transform="translate(200 424)">${op([[4.2, 0.5], [4.6, 1], [6, 0.5], [16.5, 0.5], [19, 0]])}${chispas}</g>
    ${ronda.slice(3).map(([x, y, tam, color, t, lado]) => persona(x, y, tam, color, seVa(t, lado))).join('')}
    ${[[46, 332, 3.5, '#ffc45c', 19.3], [352, 318, 3.5, '#ff543a', 19.7], [96, 258, 2.5, '#ffc45c', 20]].map(([x, y, r, color, t]) => ojos(x, y, r, color, op([[0, 0], [t, 0], [t + 0.4, 1]]))).join('')}`);
}

// --- Capítulo III: lo que mira desde el borde de la luz, y cada tanto se arrima ---
function loOscuro() {
  const T = 20, { op, va, es } = reloj(T);
  const miran = [[52, 300, 4, '#ffc45c', 3], [346, 282, 3.5, '#ff543a', 4], [110, 216, 3, '#ffc45c', 5], [300, 192, 3, '#ffc45c', 5.8], [30, 384, 3.5, '#ff543a', 6.5], [372, 366, 3.5, '#ffc45c', 7.2], [200, 152, 2.5, '#ff543a', 7.8], [74, 150, 2.5, '#ffc45c', 8.3], [330, 112, 2.5, '#ff543a', 8.8]];
  return escena(T, 12, `<rect width="400" height="480" fill="#04060a"/>
    ${[[40, 14], [150, 9], [262, 11], [366, 15]].map(([x, ancho]) => arbolSeco(x, 420, 440, ancho, '#0a1019')).join('')}
    ${[[96, 22], [210, 18], [318, 24]].map(([x, ancho]) => arbolSeco(x, 440, 470, ancho, '#070b12')).join('')}
    <path d="M0 428Q200 412 400 428V480H0z" fill="#06090e"/>
    <g transform="translate(200 396)"><g>${es([[12.9, 1], [13.15, 1.3], [13.9, 1], [17, 1], [18.6, 0.7]])}${op([[17, 1], [17.3, 0.7], [17.5, 1], [17.9, 0.6], [18.6, 0.75]])}
      <ellipse cy="38" rx="150" ry="36" fill="url(#es-tierra)"/><circle r="128" fill="url(#es-calor)">${late('1;.88;1;.94;1', 1.7)}</circle></g></g>
    <path d="M150 440v-14h3v5h14v-5h3v14h-3v-5h-14v5zM232 442v-14h3v5h14v-5h3v14h-3v-5h-14v5z" fill="#3a2a1c"/>
    ${farol(200, 438, 1.25)}
    ${persona(222, 440, 1.2, '#6b4a36', vaiven('translate', '0 0;.8 0;-.8 0;0 0', 0.18) )}
    ${miran.map(([x, y, r, color, t]) => ojos(x, y, r, color, op([[0, 0], [t, 0], [t + 0.35, 1]]) + es([[18.3, 1], [19.5, 1.5]]), t)).join('')}
    ${bicho(326, 440, 1.3, 1, op([[0, 0], [8.9, 0], [9.3, 1], [13.6, 1], [14, 0]]) + va([[9, '70 0'], [11.5, '0 0'], [12.8, '-12 0'], [13.15, '-12 0'], [13.7, '80 0']]) + vaiven('translate', '0 0;0 -1.5;0 0', 0.7))}
    ${bicho(70, 442, 1.5, -1, op([[0, 0], [14.2, 0], [14.6, 1]]) + va([[14.3, '56 0'], [16.5, '0 0'], [17.4, '0 0'], [18.9, '-22 0']]) + vaiven('translate', '0 0;0 -1.5;0 0', 0.8), '#ffc45c')}`);
}

// --- Capítulo IV: queda una sola brasa; alguien la cuida y arma su base alrededor ---
function laUltimaBrasa() {
  const T = 20, { op, va, es, pinta } = reloj(T);
  const sale = (t) => es([[0, 0], [t, 0], [t + 0.3, 1.18], [t + 0.55, 1]]);
  const fria = (x, y, tam) => `<g transform="translate(${x} ${y}) scale(${tam})">${[-18, -6, 6, 18].map((dx, i) => `<ellipse cx="${dx}" cy="${3 - Math.abs(dx) / 9}" rx="7" ry="5" fill="${['#343d49', '#2a323d'][i % 2]}"/>`).join('')}<path d="M-12 2 9-5l2 3-21 7zM12 2-9-5l-2 3 21 7z" fill="#1c1712"/><circle cy="-10" r="7" fill="#6b6672">${late('0;.4;0', 5)}${vaiven('translate', '0 0;5 -44', 5)}</circle></g>`;
  const TORRE = [92, 408], blancos = [[42, 254, 16.2], [366, 246, 17.4]];
  const tiro = ([x, y, t]) => { const dx = x - TORRE[0], dy = y - (TORRE[1] - 70); return `<g transform="translate(${TORRE[0]} ${TORRE[1] - 70})">${op([[0, 0], [t - 0.01, 0], [t, 1], [t + 0.24, 1], [t + 0.28, 0]])}<path d="M0 0L${n(dx * 0.1)} ${n(dy * 0.1)}" stroke="#ffe9bd" stroke-width="2.4" stroke-linecap="round">${va([[t, '0 0'], [t + 0.24, `${n(dx * 0.9)} ${n(dy * 0.9)}`]], false)}</path></g>
    <circle cx="${x}" cy="${y}" r="3" fill="none" stroke="#ff9d3c" stroke-width="2.5">${pinta('r', [[t + 0.22, 3], [t + 0.8, 22]])}${op([[0, 0], [t + 0.2, 0], [t + 0.24, 1], [t + 0.8, 0]])}</circle>`; };
  return escena(T, 15, `<rect width="400" height="480" fill="url(#es-noche)"/>${solMuerto(92, 78, 24)}
    <path d="M0 262Q110 226 210 250T400 236V480H0z" fill="#090e16"/>${fria(70, 268, 1)}${fria(330, 254, 0.85)}${fria(210, 240, 0.7)}
    <path d="M0 330Q200 300 400 326V480H0z" fill="#06090e"/>
    <g transform="translate(200 356)"><g>${es([[1, 0.2], [7, 0.2], [9.2, 1]])}<ellipse cy="52" rx="206" ry="84" fill="url(#es-tierra)"/><circle r="196" fill="url(#es-calor)">${late('1;.84;1', 2.6)}</circle></g></g>
    <g transform="translate(318 396)"><g>${es([[0, 0], [13.3, 0], [14, 1]])}<circle cy="-24" r="96" fill="url(#es-calor)" opacity=".8"/></g></g>
    <g transform="translate(296 322)"><g>${sale(12)}<path d="M-30 0-22-18-6-26 12-20 28-8 32 0z" fill="#5d6570"/><path d="M-22-18-6-26-2-10-16-2z" fill="#7b838c"/><path d="M-14 0-4-34h8L14 0h-6L0-22-8 0z" fill="#8a5a3c"/><path d="M-10-34h20v5h-20z" fill="#6b4528"/>
      <g transform="translate(18 -12)"><g>${vaiven('rotate', '-30;25;-30', 1.1)}<path d="M-1 0v-22h2v22z" fill="#c9a36a"/><path d="M-9-20q9-7 18 0l-2 2q-7-4-14 0z" fill="#c9d0d4"/></g></g></g></g>
    <path d="M176 392h48l6 14h-60z" fill="#59616b"/><path d="M182 378h36l6 14h-48z" fill="#7b838c"/><path d="M182 378h36v4h-36z" fill="#9aa2aa"/>
    <g transform="translate(200 346)"><g>${es([[1, 0.42], [7, 0.42], [9.2, 1]])}${brasa(26)}</g></g>
    ${persona(140, 404, 2.2, '#4a3626', va([[2.5, '-80 0'], [6.5, '0 0']], false) + es([[6.6, '1 1'], [7.2, '1 .8'], [8.8, '1 .8'], [9.4, '1 1']]) + `<path d="M9 2 13-40" stroke="#8a6a44" stroke-width="2" stroke-linecap="round"/>`)}
    <g transform="translate(${TORRE})"><g>${sale(10)}<path d="M-18 0-14-40h28l4 40z" fill="#737b85"/><path d="M-14-40h10l-2 40h-12z" fill="#8d959e"/><path d="M-2-28h4v12h-4z" fill="#20252c"/><path d="M-20-40h40v-13h-8v6h-8v-6h-8v6h-8v-6h-8z" fill="#8a5a3c"/>
      <path d="M-22-53 0-78l22 25z" fill="#a93c26"/><path d="M0-78v-14" stroke="#c9d0d4" stroke-width="1.6"/><path d="M0-92l12 4-12 5z" fill="#ff9d3c"/></g></g>
    ${[238, 264, 290].map((x, i) => `<g transform="translate(${x} 446)"><g>${sale(11 + i * 0.22)}<path d="M-12 0v-18h24V0z" fill="#737b85"/><path d="M-12-18h24v-5h-8v3h-8v-3h-8z" fill="#9aa2aa"/><path d="M-12-9h24M0-18v9M-6-9V0M6-9V0" stroke="#59616b"/></g></g>`).join('')}
    <g transform="translate(318 420)"><g>${sale(13)}${farol(0, 0, 1)}</g></g>
    ${blancos.map(([x, y, t], i) => ojos(x, y, 3.5, i ? '#ffc45c' : '#ff543a', op([[0, 0], [14.5 + i * 0.5, 0], [14.9 + i * 0.5, 1], [t + 0.22, 1], [t + 0.3, 0]]))).join('')}
    ${ojos(214, 176, 2.5, '#ff543a', op([[0, 0], [15.6, 0], [16, 1]]))}${blancos.map(tiro).join('')}`);
}

// --- Capítulo V: quien leyó la carta, salió esa noche y quedó atado lejos ---
function elAtado(heroe) {
  const T = 22, { op, va, es } = reloj(T);
  const acechan = [[250, 330, 3, '#ffc45c', 5.2], [330, 380, 3.5, '#ff543a', 5.7], [368, 300, 3, '#ffc45c', 6.2], [300, 250, 2.5, '#ff543a', 6.6], [200, 290, 2.5, '#ffc45c', 7], [384, 420, 3, '#ff543a', 7.3]];
  const casita = (x, y, w, h) => `<path d="M${x - w / 2} ${y}v${-h}h${w}v${h}z" fill="#1c1611"/><path d="M${x - w / 2 - 4} ${y - h}L${x} ${y - h - 14}L${x + w / 2 + 4} ${y - h}z" fill="#120e0b"/><rect x="${x - 3}" y="${n(y - h * 0.7)}" width="6" height="8" fill="#ffc45c"/>`;
  const guardia = (x, lado, espera) => `<g>${vaiven('translate', '0 0;14 0;0 0;-10 0;0 0', 6, espera)}<path d="M${x + lado * 36} 432V326" stroke="#3a4150" stroke-width="3"/><path d="M${x + lado * 36} 308l-6 20h12z" fill="#8f98a3"/>${bicho(x, 432, 1.7, lado)}</g>`;
  return escena(T, 15, `<rect width="400" height="480" fill="url(#es-noche)"/>
    <g>${op([[9.2, 1], [10.2, 0]])}${solMuerto(316, 84, 24)}
      <circle cx="10" cy="410" r="170" fill="url(#es-calor)" opacity=".75"/>
      <path d="M0 440Q200 420 400 438V480H0z" fill="#0b0f16"/><path d="M0 446Q70 436 150 444L140 480H0z" fill="#3a2c1a" opacity=".7"/>
      ${casita(28, 440, 34, 26)}${casita(78, 442, 28, 22)}
      ${[[190, 10], [262, 13], [338, 11], [392, 15]].map(([x, ancho]) => arbolSeco(x, 436, 380, ancho, '#090e16')).join('')}
      <g transform="translate(74 440)">${va([[1, '0 0'], [6.6, '176 0'], [8.6, '190 0']], false)}${op([[8.6, 1], [9.4, 0]])}
        <g transform="translate(0 -38)"><g>${es([[7.6, 1], [8.9, 0]])}<ellipse cy="40" rx="84" ry="18" fill="url(#es-tierra)"/><circle r="88" fill="url(#es-calor)">${late('1;.85;1', 0.9)}</circle></g></g>
        <g>${paso}${encaja(heroe, -31, -80, 62, 84)}<path d="M25-34 30-70" stroke="#6b4528" stroke-width="3" stroke-linecap="round"/>${llama(30, -69, 0.44, es([[7.6, 1], [8.9, 0]]))}</g></g>
      ${acechan.map(([x, y, r, color, t]) => ojos(x, y, r, color, op([[0, 0], [t, 0], [t + 0.3, 1]]) + va([[7.8, '0 0'], [9.2, `${n((264 - x) * 0.45)} ${n((410 - y) * 0.45)}`]]), t)).join('')}</g>
    <g>${op([[0, 0], [10.6, 0], [12, 1]])}
      <circle cx="200" cy="330" r="150" fill="url(#es-ki)">${late('.5;.95;.5', 1.6)}</circle>
      <path d="M0 424Q200 406 400 424V480H0z" fill="#0d1622"/>
      <path d="M186 424l4-236h20l4 236z" fill="#1d2532"/><path d="M190 188h8l-3 236h-9z" fill="#2a3444"/><path d="M178 188h44v-10h-44z" fill="#2a3444"/>
      ${encaja(heroe, 150, 288, 100, 137)}
      <g fill="none" stroke="#9aa3ae" stroke-width="4.5" stroke-dasharray="7 3" stroke-linecap="round"><path d="M158 336Q200 352 242 372"/><path d="M242 336Q200 352 158 372"/><path d="M160 398h80"/>
        <g transform="translate(158 372)"><path d="M0 0v26">${vaiven('rotate', '-9;9;-9', 2.2)}</path></g><g transform="translate(242 372)"><path d="M0 0v26">${vaiven('rotate', '8;-8;8', 2.6)}</path></g></g>
      ${guardia(58, -1, 0)}${guardia(342, 1, 3)}
      <g transform="translate(6 446)"><g>${es([[0, 0], [17.5, 0], [20.6, 1]])}<circle r="130" fill="url(#es-calor)"/><circle r="6" fill="#fff0c0"/></g></g></g>`);
}

// --- Capítulo VI: las hogueras vuelven a arder y se abre el camino hacia donde estaba el sol ---
function volverAEncender(heroe) {
  const T = 22, { op, va, es, pinta } = reloj(T);
  const sitios = [[64, 394, 2.5], [338, 388, 4.5], [104, 306, 6.5], [332, 294, 8.5], [190, 258, 10.5]];
  const camino = 'M200 398C232 362 214 330 240 300S264 244 268 218';
  const sitio = ([x, y, t]) => `<g transform="translate(${x} ${y})"><g>${es([[0, 0], [t, 0], [t + 0.9, 1]])}<ellipse cy="10" rx="96" ry="54" fill="url(#es-prado)"/><circle r="84" fill="url(#es-calor)" opacity=".7"/></g>
    <circle r="8" fill="none" stroke="#ffe9bd" stroke-width="2">${pinta('r', [[t, 8], [t + 1.2, 92]])}${op([[0, 0], [t - 0.01, 0], [t, 0.9], [t + 1.2, 0]])}</circle>
    <g>${op([[t, 0.35], [t + 0.4, 1]])}${hoguera(0, 0, 0.8, es([[0, 0], [t, 0], [t + 0.5, 1.25], [t + 0.9, 1]]))}</g>
    <g>${op([[t - 0.1, 1], [t + 0.25, 0]])}<g>${vaiven('translate', '0 0;0 -5;0 0', 1.8, x % 3)}<path d="m0-52 8 11-8 14-8-14z" fill="#ffb658"/><path d="m0-48 5 7-5 9z" fill="#fff3d0"/></g></g></g>`;
  return escena(T, 18, `<rect width="400" height="480" fill="url(#es-noche)"/><rect width="400" height="220" fill="#22344e">${op([[11.2, 0], [13.2, 0.5]])}</rect>
    ${solMuerto(290, 92, 38)}
    <g transform="translate(290 92)"><g>${es([[0, '1 0'], [16.8, '1 0'], [17.6, '1 1'], [20, '1 1'], [20.7, '1 .45']])}<path d="M-22 2Q-13-8-4 3-13 8-22 2z" fill="#ff543a"/><path d="M22 2Q13-8 4 3 13 8 22 2z" fill="#ff543a"/><ellipse cx="-12" cy="2" rx="2" ry="4" fill="#1a0504"/><ellipse cx="12" cy="2" rx="2" ry="4" fill="#1a0504"/></g></g>
    <path d="M0 216Q200 198 400 216V480H0z" fill="#070a10"/><path d="M0 216Q200 198 400 216V480H0z" fill="#3d5230">${op([[11.2, 0], [13.2, 0.6]])}</path>
    ${[[30, 338, 2.5], [372, 326, 4.5], [158, 340, 6.5], [276, 344, 8.5], [120, 244, 10.5], [36, 262, 6.5], [380, 250, 8.5]].map(([x, y, t], i) => ojos(x, y, 3, i % 2 ? '#ff543a' : '#ffc45c', op([[t - 0.1, 1], [t + 0.4, 0]]), i)).join('')}
    ${[...sitios].sort((a, b) => a[1] - b[1]).map(sitio).join('')}
    <g fill="none" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><path d="${camino}" pathLength="1" stroke="#ffb35c" stroke-width="10" opacity=".3">${pinta('stroke-dashoffset', [[12, 1], [14.5, 0]])}</path>
      <path d="${camino}" pathLength="1" stroke="#ffe9bd" stroke-width="3">${pinta('stroke-dashoffset', [[12, 1], [14.5, 0]])}</path></g>
    <g transform="translate(268 200)"><g>${es([[0, 0], [14.3, 0], [15, 1.15], [15.4, 1], [19.1, 1], [19.4, 1.5], [20, 1]])}<ellipse rx="40" ry="52" fill="url(#es-calor)"/><ellipse rx="16" ry="24" fill="#fff6d8">${late('1;.7;1', 1.6)}</ellipse>
      <ellipse rx="21" ry="30" fill="none" stroke="#ffb658" stroke-width="4" stroke-dasharray="12 8"><animate attributeName="stroke-dashoffset" from="0" to="-40" dur="2s" repeatCount="indefinite"/></ellipse>
      <ellipse rx="27" ry="37" fill="none" stroke="#ffe9bd" stroke-width="2" stroke-dasharray="6 7"><animate attributeName="stroke-dashoffset" from="0" to="39" dur="3s" repeatCount="indefinite"/></ellipse></g></g>
    <g>${op([[19, 1], [19.5, 0]])}<animateMotion dur="${T}s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;${n(15.2 / T)};${n(19.2 / T)};1" path="${camino}"/>
      <g>${es([[15.2, 1], [19.2, 0.6]])}<g>${paso}${encaja(heroe, -22, -58, 44, 60)}</g></g></g>
    <g transform="translate(200 430)"><ellipse cy="6" rx="84" ry="40" fill="url(#es-prado)"/><circle r="74" fill="url(#es-calor)">${late('1;.84;1', 2.6)}</circle><path d="M-18 6h36l4 10h-44z" fill="#737b85"/>${brasa(15)}</g>`);
}

// --- Los capítulos que se ganan: el que cuidaba la hoguera, solo en la oscuridad, hasta que alguien lo libera ---
/** `anda` y `golpe`: el dibujo del guardián en cada pose. `cosas(reloj)`: lo que cuenta su historia, atrás de él. */
function elGuardian({ anda, golpe }, cosas) {
  const T = 20, r = reloj(T), { op, va, es } = r;
  const LIBRE = 13; // cuándo se le va la sombra
  const quien = (img, adentro) => `<image href="${img}" x="-141" y="-224" width="282" height="324">${adentro}</image>`;
  const jiron = Array.from({ length: 12 }, (_, i) => { const t = LIBRE - 0.4 + (i % 6) * 0.25; return `<circle cx="${(i * 47) % 130 - 65}" cy="${-20 - (i * 31) % 120}" r="${15 + (i % 4) * 6}" fill="#0b0714">${op([[0, 0.75], [t, 0.75], [t + 2, 0]])}${va([[t, '0 0'], [t + 2, `${(i % 5 - 2) * 26} -190`]])}</circle>`; }).join('');
  return escena(T, 17, `<rect width="400" height="480" fill="url(#es-noche)"/>${solMuerto(330, 70, 20)}
    ${[[36, 13], [118, 9], [300, 10], [372, 15]].map(([x, ancho]) => arbolSeco(x, 420, 400, ancho, '#090e16')).join('')}
    <path d="M0 412Q200 392 400 412V480H0z" fill="#070b11"/>${cosas(r)}
    <g transform="translate(200 390)"><g>${es([[0, 0], [LIBRE, 0], [LIBRE + 1.6, 1]])}<ellipse cy="40" rx="230" ry="60" fill="url(#es-tierra)"/><circle cy="-40" r="230" fill="url(#es-calor)">${late('1;.86;1', 1.8)}</circle></g></g>
    <g transform="translate(200 412)"><g>${op([[0, 0.55], [LIBRE, 0.55], [LIBRE + 1.4, 1]])}
      <g>${va([[0, '-46 0'], [4, '16 0'], [8, '-16 0'], [9, '0 0']])}${vaiven('translate', '0 0;0 -4;0 0', 1.1)}${quien(anda, op([[4, 1], [4.05, 0], [5.6, 0], [5.65, 1], [9.6, 1], [9.65, 0], [11.4, 0], [11.45, 1]]))}${quien(golpe, op([[0, 0], [4, 0], [4.05, 1], [5.6, 1], [5.65, 0], [9.6, 0], [9.65, 1], [11.4, 1], [11.45, 0]]))}<g filter="url(#es-humo)">${jiron}</g></g></g></g>
    ${ojos(52, 300, 3.5, '#ff543a', op([[0, 1], [LIBRE + 0.6, 1], [LIBRE + 1, 0]]))}${ojos(352, 326, 3.5, '#ffc45c', op([[0, 1], [LIBRE + 0.9, 1], [LIBRE + 1.3, 0]]), 1)}${ojos(300, 250, 2.5, '#ff543a', op([[0, 1], [LIBRE + 1.2, 1], [LIBRE + 1.6, 0]]), 2)}
    ${hoguera(66, 446, 1.15, es([[0, 0], [LIBRE + 1.4, 0], [LIBRE + 1.9, 1.3], [LIBRE + 2.4, 1]]))}`);
}
// Lo que rodea a cada uno.
const HISTORIAS = {
  lenador: () => [[96, 410, 1], [320, 416, 1.2], [270, 398, 0.8]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-15 0-12-22h24l3 22z" fill="#2a1d14"/><ellipse cy="-22" rx="12" ry="5" fill="#5a3f28"/><ellipse cy="-22" rx="6" ry="2.4" fill="none" stroke="#3a281a"/></g>`).join(''),
  campanera: ({ pinta, op }) => [4.1, 4.9, 9.7, 10.5].map((t) => `<circle cx="232" cy="230" r="10" fill="none" stroke="#ffd27a" stroke-width="3">${pinta('r', [[t, 10], [t + 2.2, 230]])}${op([[0, 0], [t - 0.01, 0], [t, 0.8], [t + 2.2, 0]])}</circle>`).join(''),
  farolero: ({ op }) => [[60, 340, 0.8, 3], [122, 352, 0.95, 4.6], [292, 352, 0.95, 7], [350, 338, 0.8, 10]].map(([x, y, k, t]) => `<g><circle cx="${x}" cy="${y - 45}" r="60" fill="url(#es-calor)">${op([[t, 0.9], [t + 0.4, 0], [15, 0], [16, 0.9]])}</circle>${farol(x, y, k)}<rect x="${x - 8}" y="${n(y - 66 * k)}" width="16" height="${n(20 * k)}" fill="#0b0f16">${op([[0, 0], [t, 0], [t + 0.4, 0.9], [15, 0.9], [16, 0]])}</rect></g>`).join(''),
  yunque: ({ va, op }) => `<g transform="translate(200 400)"><path d="M-98 0v-230h196V0z" fill="#1c222c"/><path d="M-80 0v-212H80V0z" fill="#ffb35c">${op([[0, 0], [13.4, 0], [14.6, 0.75]])}</path>${[-1, 1].map((l) => `<g>${va([[13, '0 0'], [15, `${l * 66} 0`]])}<path d="M0 0v-212h${l * 80}V0z" fill="#33261b"/><path d="M${l * 14}-206V-6M${l * 40}-206V-6M${l * 66}-206V-6" stroke="#231910" stroke-width="3"/></g>`).join('')}<path d="M-86-120H86v16H-86z" fill="#59616b">${op([[12.6, 1], [13, 0]])}</path></g>`,
  dueno: ({ op }) => Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 97) % 396 + 2}" cy="${(i * 53) % 330 + 6}" r="${n(0.8 + (i % 4) * 0.5)}" fill="${i % 5 ? '#dfe9ff' : '#ffe2a1'}">${op([[0, 0.15], [13 + (i % 8) * 0.3, 0.15], [14 + (i % 8) * 0.3, 1]])}</circle>`).join(''),
  primero: ({ va, op }) => Array.from({ length: 11 }, (_, i) => { const t = 0.8 + i * 1.05; return `<g transform="translate(${38 + (i * 83) % 330} 60)"><g>${op([[0, 0], [t, 0], [t + 0.4, 1], [t + 5, 1], [t + 6, 0]])}${va([[t, '0 -40'], [t + 5, `${i % 2 ? 26 : -26} 330`]])}<g>${vaiven('rotate', '-24;24;-24', 1.6, i * 0.3)}<path d="M-15-10h30v20h-30z" fill="#e9dcc0"/><path d="M-15-10 0 3 15-10" fill="none" stroke="#8a7550" stroke-width="1.6"/><circle cy="3" r="3.6" fill="#b3214a"/></g></g></g>`; }).join(''),
};

// --- El último: quien cuidaba el sol, sola, hasta que cerró los ojos; y la fila de gente que esta vez sí fue ---
function laQueCuidabaElSol() {
  const T = 22, { op, va, es, pinta } = reloj(T);
  const [FIN, VUELVE] = [9, 17.6];
  const fila = [[70, 13], [106, 13.4], [142, 13.8], [300, 13.2], [336, 13.6]];
  return escena(T, 20, `<rect width="400" height="480" fill="url(#es-noche)"/><rect width="400" height="480" fill="url(#es-tarde)">${op([[0, 0.9], [7, 0.8], [FIN, 0], [VUELVE, 0], [19, 1]])}</rect>
    <circle cx="200" cy="190" r="210" fill="url(#es-dia)">${op([[0, 0.9], [6.5, 0.8], [7, 0.4], [7.6, 0.6], [FIN, 0], [VUELVE, 0], [19, 1]])}</circle>
    <g transform="translate(200 190)"><g>${es([[6, 1], [FIN, 0.86], [VUELVE, 0.86], [18.6, 1.08], [19.4, 1]])}<g stroke="#fff3c4" stroke-width="4" stroke-linecap="round">${op([[6, 1], [FIN - 0.6, 0], [VUELVE, 0], [18.8, 1]])}${gira(44)}${Array.from({ length: 14 }, (_, i) => `<path d="M0-102V-${i % 2 ? 118 : 130}" transform="rotate(${n(i * 25.714)})"/>`).join('')}</g>
      <circle r="88" fill="#fff3c4">${pinta('fill', [[5, '#fff3c4'], [6.6, '#ffb04a'], [7.6, '#d8421c'], [FIN, '#04050a'], [VUELVE, '#04050a'], [18.2, '#d8421c'], [18.8, '#ffb04a'], [19.4, '#fff3c4']])}</circle></g></g>
    ${solMuerto(200, 190, 76, op([[0, 0], [FIN - 0.2, 0], [FIN + 0.3, 1], [VUELVE, 1], [VUELVE + 0.4, 0]]))}
    ${ojos(200, 186, 9, '#ff543a', op([[0, 0], [10.2, 0], [10.8, 1], [15.6, 1], [16.6, 0]]))}
    ${[1.4, 3, 4.6].map((t, i) => `<g transform="translate(222 330)"><g>${op([[0, 0], [t, 0], [t + 0.3, 1], [t + 2.4, 0]])}${va([[t, '0 0'], [t + 2.4, `${150 + i * 20} ${40 - i * 30}`]])}<path d="M-11-7h22v14h-22z" fill="#fffaf0"/><path d="M-11-7 0 2 11-7" fill="none" stroke="#8a7550" stroke-width="1.4"/></g></g>`).join('')}
    <path d="M0 402Q200 330 400 402V480H0z" fill="#0c1119"/><path d="M0 402Q200 330 400 402V480H0z" fill="#5d6d3c">${op([[0, 0.9], [7, 0.8], [FIN, 0], [VUELVE, 0], [19, 0.95]])}</path>
    <g>${op([[8, 1], [FIN + 0.6, 0], [16.4, 0], [17.2, 1]])}${persona(200, 368, 2.3, '#b3214a', es([[5.6, '1 1'], [7.4, '1.05 .84'], [16.4, '1.05 .84'], [17.6, '1 1']]) + `<path d="M8-14 18-44" stroke="#8a6a44" stroke-width="2" stroke-linecap="round"/>`)}</g>
    ${fila.map(([x, t], i) => `<g>${op([[0, 0], [t, 0], [t + 0.5, 1]])}${va([[t, `${x < 200 ? -120 : 120} 26`], [t + 3, '0 0']])}<circle cx="${x + 12}" cy="${n(386 - Math.abs(200 - x) * -0.12 - 44)}" r="34" fill="url(#es-calor)"/>${persona(x, n(390 + Math.abs(200 - x) * 0.12), 1.8, ['#7a5436', '#5e3f27', '#6b4a36'][i % 3], paso)}${llama(x + 14, n(352 + Math.abs(200 - x) * 0.12), 0.34)}</g>`).join('')}`);
}

// --- Los que se ganan al final: la torre rota en tres, y la brasa que se llevaron ---
/** Una torre a rayas. `y`: donde apoya. */
const torre = (x, y, k, luces = '') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-22 0-14-120h28L22 0z" fill="#d9ccb0"/><path d="M-20.500-22h41l-1.500-22h-38zM-17.500-66h35l-1.500-22h-32z" fill="#b33527"/><path d="M4-120h10L22 0H6z" fill="#1a1420" opacity=".4"/><path d="M-20-120h40v8h-40z" fill="#2d333c"/>${luces}</g>`;
const copa = '<path d="M-12-120v-22h24v22z" fill="#59616b"/><path d="M-18-142 0-162l18 20z" fill="#8a6430"/>';
function laTorreRota() {
  const T = 22, { op, va, es, gi } = reloj(T);
  const [ROMPE, VUELVE] = [7, 15.5];
  const haces = (cuando) => `<g transform="translate(200 212)"><g>${op(cuando)}<g><animateTransform attributeName="transform" type="scale" values="1 1;-1 1;1 1" dur="9s" repeatCount="indefinite"/><path d="M0 0-330-70v110zM0 0l330-70v110z" fill="#ffd27a" opacity=".34"/></g><circle r="120" fill="url(#es-calor)"/><circle r="13" fill="#fff6d8"/></g></g>`;
  const prende = [[0, 1], [ROMPE - 0.2, 1], [ROMPE, 0], [VUELVE + 1.6, 0], [VUELVE + 2, 1]];
  const pedazo = (dibujo, dx, giro, t) => `<g>${va([[ROMPE, '0 0'], [ROMPE + 2.2, `${dx} 150`], [VUELVE - 1 + t, `${dx} 150`], [VUELVE + 0.8 + t * 0.5, '0 0']])}<g transform="translate(200 212)"><g>${gi([[ROMPE, 0], [ROMPE + 2.2, giro], [VUELVE - 1 + t, giro], [VUELVE + 0.8 + t * 0.5, 0]])}${dibujo}</g></g></g>`;
  const gente = [[60, 420], [104, 436], [296, 436], [342, 420]];
  return escena(T, 19, `<rect width="400" height="480" fill="url(#es-noche)"/>${haces(prende)}<path d="M0 404Q200 372 400 404V480H0z" fill="#0c1119"/>
    <circle cx="200" cy="380" r="190" fill="url(#es-calor)">${op(prende)}</circle>${torre(200, 398, 1.35)}
    ${pedazo('<path d="M-17 13V-6A17 17 0 0 1 17-6V13" fill="none" stroke="#b98a45" stroke-width="6"/>', -120, -200, 0)}${pedazo('<path d="M-11 10-13-6-2-14 12-8 9 6 0 13z" fill="#9fe6fc" stroke="#123f5e" stroke-width="2"/>', 8, 150, 0.4)}${pedazo('<path d="M-24-13 0-40 24-13z" fill="#a8741c" stroke="#402a06" stroke-width="2"/>', 130, 240, 0.8)}
    <g>${op([[0, 0], [ROMPE - 1.6, 0], [ROMPE - 0.4, 0.95], [ROMPE + 1.2, 0.95], [ROMPE + 2.6, 0]])}<path d="M0 0h400v150Q300 250 236 206 200 190 164 206 100 250 0 150z" fill="#05060f"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 89) % 390 + 5}" cy="${(i * 47) % 150 + 8}" r="${1 + (i % 3) * 0.5}" fill="#dfe9ff"/>`).join('')}</g>
    ${gente.map(([x, y], i) => `<g>${op([[0, 1], [ROMPE + 1, 1], [ROMPE + 2.4, 0.25], [VUELVE + 2, 0.25], [VUELVE + 3, 1]])}${persona(x, y, 1.9, ['#7a5436', '#5e3f27', '#6b4a36'][i % 3])}</g>`).join('')}
    <g transform="translate(200 212)"><circle r="20" fill="none" stroke="#fff3d0" stroke-width="5">${es([[0, 0], [VUELVE + 1.7, 0], [VUELVE + 4, 16]])}${op([[0, 0], [VUELVE + 1.7, 0], [VUELVE + 1.8, 1], [VUELVE + 4, 0]])}</circle></g>`);
}
function laBrasaRobada() {
  const T = 22, { op, va, es } = reloj(T);
  const [LLEGAN, SALEN, SOL] = [3.5, 7, 15.5];
  const fuegos = [[56, 402, 9.6], [126, 428, 10.6], [274, 428, 11.6], [346, 402, 12.6]];
  const estrellas = Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 396 + 2}" cy="${(i * 61) % 300 + 4}" r="${n(0.8 + (i % 4) * 0.4)}" fill="#dfe9ff" opacity="${n(0.4 + (i % 5) * 0.12)}"/>`).join('');
  return escena(T, 14, `<rect width="400" height="480" fill="#070a1c"/>${estrellas}<rect width="400" height="480" fill="url(#es-tarde)">${op([[0, 0], [SOL, 0], [SOL + 2.4, 0.95], [21.4, 0.95], [22, 0]])}</rect>
    <g transform="translate(200 120)"><g>${es([[0, 0], [SOL, 0], [SOL + 2.4, 1], [21.4, 1], [22, 0]])}<circle r="140" fill="url(#es-dia)"/><circle r="46" fill="#fff3c4"/></g></g>
    <g>${op([[0, 1], [SOL, 1], [SOL + 2, 0.25], [21.4, 0.25], [22, 1]])}<path d="M44 372Q70 250 150 196 200 150 250 196 330 250 356 372z" fill="#141c44" stroke="#26346e" stroke-width="3"/><circle cx="200" cy="196" r="34" fill="#0a0f2a" stroke="#26346e" stroke-width="3"/>
      <path d="M168 170a34 34 0 0 0 64 0q-32 22-64 0z" fill="#ddd8f2"/><path d="M182 202q8 5 14 0M206 202q8 5 14 0" stroke="#cfe2ff" stroke-width="3" stroke-linecap="round" fill="none"/>${Array.from({ length: 22 }, (_, i) => `<circle cx="${n(200 + Math.cos(i * 2.4) * (30 + (i * 31) % 90))}" cy="${n(300 + Math.sin(i * 2.4) * 52)}" r="1.500" fill="#dfe9ff"/>`).join('')}</g>
    <path d="M0 392Q200 366 400 392V480H0z" fill="#0a0e16"/><path d="M0 392Q200 366 400 392V480H0z" fill="#5d6d3c">${op([[0, 0], [SOL, 0], [SOL + 2.4, 0.9], [21.4, 0.9], [22, 0]])}</path>
    <g>${op([[0, 1], [SALEN + 2.2, 1], [SALEN + 2.7, 0], [21.6, 0], [22, 1]])}${va([[SALEN, '0 0'], [SALEN + 2.4, '0 58']])}<g transform="translate(200 330)"><circle r="90" fill="url(#es-calor)">${late('1;.75;1', 2)}</circle>${brasa(15)}</g></g>
    ${[[-1, 0], [1, 0.4]].map(([l, t]) => `<g>${op([[0, 0], [LLEGAN + t, 0], [LLEGAN + 0.5 + t, 1], [21, 1], [21.6, 0]])}${va([[LLEGAN + t, `${l * 150} 20`], [SALEN - 0.4, `${l * 20} 0`], [SALEN + 0.4, `${l * 20} 0`], [SALEN + 2.6, `${l * 44} 26`]])}${persona(200 + l * 20, 396, 2, l < 0 ? '#7a5436' : '#5e3f27')}</g>`).join('')}
    ${fuegos.map(([x, y, t]) => hoguera(x, y, 0.85, es([[0, 0], [t, 0], [t + 0.5, 1.3], [t + 0.9, 1], [21.4, 1], [22, 0]]))).join('')}`);
}

/** Una por capítulo, en el orden del cuento. Reciben el dibujo del héroe, para las que lo muestran. */
export const ESCENAS = [elSolSeApaga, lasHogueras, loOscuro, laUltimaBrasa, elAtado, volverAEncender];
/** La de cada capítulo que se gana. `dibujos`: el guardián en sus dos poses. */
const PROPIAS = { ella: laQueCuidabaElSol, faro: laTorreRota, magia: laBrasaRobada };
export const escenaRecuerdo = (de, dibujos) => PROPIAS[de]?.() ?? elGuardian(dibujos, HISTORIAS[de]);
