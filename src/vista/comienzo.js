// Las láminas del cuento: una al empezar cada acto y una en cada vuelta de la historia, con las artes de src/arte.
// Título, una frase, y un toque para seguir. Entra y sale quemándose (quema.js); encima se mueven las brasas, los fuegos, los rayos de luz y el humo.
// Las medidas son las de la apertura: 1600 x 900, con el cero en el medio. No cuenta nada que no se sepa al llegar.
import { Quema, bocanada } from './quema.js';
import { sonar } from './sonido.js';
import { pasoDe } from '../datos-camino.js';
import { colorDe, pintarSimbolo } from './simbolos.js';

const TAU = Math.PI * 2;
const SIN_QUERER = 700; // milisegundos: el mismo toque que la abrió no la cierra
const [ENTRA, SALE] = [2.3, 1.25]; // segundos que tarda en quemarse
const { sin, cos } = Math;
export function resplandor(c, x, y, r, rgb, fuerza) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${fuerza})`); g.addColorStop(0.3, `rgba(${rgb},${fuerza * 0.4})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
function ojos(c, x, y, tam, color) {
  c.fillStyle = color; c.shadowColor = color; c.shadowBlur = tam * 3;
  for (const l of [-1, 1]) { c.beginPath(); c.ellipse(x + l * tam * 1.7, y, tam, tam * 0.7, l * 0.25, 0, TAU); c.fill(); }
  c.shadowBlur = 0;
}
const [FUEGO, SOMBRA, CELESTE] = ['255,140,50', '140,90,255', '143,180,255'];
// Lo que dice cada una y sus luces, que laten: [x, y, radio, color]. `arte`: el nombre de su pintura.
// `ojos`: dónde se abren y se cierran en lo oscuro. `rayo`: cada cuántos segundos hay un refucilo.
// `mision`: [acto, número] de la misión que empieza con ella: es el "1.2" que lleva arriba, para saber por dónde se va.
const ALTO_PLACA = -150; // dónde va el símbolo: arriba del nombre
/** Una placa: lo que todavía no tiene pintura lleva su símbolo, grande, con su luz. */
function placa(simbolo, dice, mision) {
  const color = colorDe(simbolo);
  const rgb = [color >> 16, (color >> 8) & 255, color & 255].join(',');
  return { mision, simbolo, rgb, dice, luces: [[0, ALTO_PLACA, 300, rgb], [-520, 300, 240, FUEGO], [520, 300, 240, FUEGO]] };
}
const LAMINAS = {
  1: { mision: [1, 1], arte: 'nucleo', dice: ['Acto uno', 'La última brasa', 'El sol se apagó. Quedó una sola luz.'], luces: [[4, -30, 340, FUEGO]], gira: [4, -30, 176, 0.22] },
  2: { mision: [2, 1], arte: 'otrolado', dice: ['Acto dos', 'El final de la oscuridad', 'Un solo camino. Y todos los portones, cerrados.'], luces: [[-30, 110, 260, FUEGO]] },
  3: { mision: [3, 1], arte: 'islas', dice: ['Acto tres', 'La Noche Primera', 'La luz de la reliquia lo llevó sola. De acá sale toda la oscuridad.'], sube: 110, luces: [[-141, 50, 300, FUEGO]], llamas: [[-141, 72, 64]] },
  4: { arte: 'dueno', sube: 45, dice: ['Esa brasa era suya', 'El Dueño de la Noche', 'No es un monstruo más. Viene a buscar lo que le sacaron.'], luces: [[-112, 100, 300, FUEGO], [130, -353, 130, CELESTE]], llamas: [[-112, 97, 62]] },
  // Las vueltas del acto uno, una por misión. Las que todavía no tienen pintura propia no se muestran (ver `hayLamina`).
  atado: { mision: [1, 2], arte: 'atado', dice: ['Lo encontraste', 'Alguien seguía vivo', 'Leyó la carta, salió esa noche, y lo ataron lejos de toda luz.'], luces: [[-420, 160, 300, FUEGO]] },
  ascua: { mision: [1, 3], arte: 'ascua', dice: ['Su guardiana', 'Ascua', 'Lo esperó todo este tiempo, encendida en medio de lo negro.'], luces: [[-380, 120, 320, FUEGO]] },
  hoguera: { mision: [1, 4], arte: 'lenador', dice: ['La primera hoguera', 'Vuelve la luz', 'La oscuridad no inventa monstruos: se queda con la gente.'], luces: [[-300, 180, 320, FUEGO]] },
  aguante: { mision: [1, 5], arte: 'aguante', dice: ['Aguantaron', 'Hoguera por hoguera', 'Ya nada sostiene a la oscuridad. Pero tampoco se va.'], luces: [[0, 140, 340, FUEGO]] },
  chispas: { mision: [1, 7], arte: 'chispas', dice: ['Las chispas', 'La última hoguera', 'Salió de la cueva con el fuego que faltaba.'], luces: [[-200, 120, 320, FUEGO]] },
  portal: { mision: [1, 8], arte: 'portal', dice: ['Todas arden', 'Se abrió un portal', 'No se cierra. Del otro lado, alguien espera.'], luces: [[120, -60, 340, CELESTE]] },
  // Enfrente del portal: no abre ninguna misión, pregunta. Es la misma pintura, de más cerca.
  cruce: { arte: 'portal', acerca: [-30, -135, 1.75], pregunta: ['Cruzar el portal', 'Todavía no'], dice: ['La dimensión de ellos', '¿Entramos?', 'No es otro mapa: es este mismo, visto desde adentro, como lo ven ellos. Tu base sigue ahí, y la pueden atacar mientras tanto.'], luces: [[0, 0, 420, CELESTE]] },
  lagrimas: { mision: [1, 9], arte: 'lagrimas', dice: ['Del otro lado', 'Tres lágrimas de sol', 'Son las últimas gotas de su luz.'], luces: [[0, -40, 320, '255,226,140']] },
  despierta: { mision: [1, 10], arte: 'despierta', dice: ['Las tres juntas', 'Ella abrió los ojos', 'Solo recuerda una cosa: que nadie había ido.'], luces: [[0, -80, 340, FUEGO]] },
  venganza: { mision: [1, 5], arte: 'venganza', dice: ['Se rompió la piedra', 'La venganza', 'Todo lo que dormía en lo oscuro viene a cobrarla.'], luces: [[-540, 50, 300, FUEGO], [620, -150, 380, SOMBRA]], rayo: 5.5, ojos: [[-730, 330], [-600, 395], [470, 380], [640, 330], [745, 390]] },
  dragon: { mision: [1, 6], arte: 'dragon', dice: ['La última hoguera', 'El que se tragó el fuego', 'Se llevó las chispas a lo más hondo, y se durmió con ellas.'], luces: [[-330, 250, 300, FUEGO], [190, -350, 260, '255,226,180']] },
  ella: { arte: 'ella', dice: ['El relevo', 'La que cuidaba el sol', 'Nadie había ido a reemplazarla. Hasta hoy.'], luces: [[-520, 210, 260, FUEGO], [250, 60, 170, '255,200,110'], [560, 130, 280, FUEGO]] },
  // Haber ganado un acto. El uno tiene la pintura de Ella; los demás, su placa hasta que llegue la suya.
  'gano:2': { arte: 'celda', dice: ['Acto dos', 'Volvió a su celda', 'Entró sola, detrás de tu brasa. Y la celda se cerró.'], luces: [[-103, 12, 240, FUEGO], [-633, -125, 220, FUEGO], [637, -125, 220, FUEGO], [-108, 347, 150, '255,200,110']], llamas: [[-103, 8, 30], [-633, -128, 44], [-350, -18, 30], [637, -130, 44]] },
  sellado: { mision: [3, 4], arte: 'sellado', dice: ['El último pozo', 'Alguien se levantó', 'Se cerró el corazón de la noche. Y más abajo, algo abrió los ojos.'], sube: 90, luces: [[0, -127, 300, '255,214,140'], [0, -127, 170, '255,236,190']] },
  'gano:3': { arte: 'final', dice: ['El final', 'La noche tiene estrellas', 'No quería el mundo. Tenía frío.'], luces: [[60, -50, 240, FUEGO]], llamas: [[60, -52, 26]] },
  eterna: { mision: [2, 8], arte: 'eterna', dice: ['La celda del medio', 'La Oscuridad Eterna', 'La encerraron porque no la pudieron matar.'], luces: [[-560, -80, 320, FUEGO], [620, -190, 380, SOMBRA]], rayo: 7, ojos: [[-720, 370], [-500, 400], [560, 390], [720, 340]] },
};
const ACTO = ['', 'Acto uno', 'Acto dos', 'Acto tres'];
const LUZ_FRIA = '215,235,255';
// Las misiones que ya tienen pintura (acto dos, hechas con Gemini el 29/12/2026). Llegaron con todos los fuegos apagados: se prenden acá.
// Las medidas son las de la pintura sin correr; `sube` la levanta para que el título no tape lo que arde abajo. `rayos`: [x1, y1, x2, y2] de cada tramo de luz.
const PINTURA_DE_PASO = {
  '2:2': { arte: 'capullos', luces: [[-205, -300, 300, CELESTE], [20, 330, 240, CELESTE]], ojos: [[153, 128]] }, // la Tejedora, al fondo, abre los ojos
  '2:3': { arte: 'porton2', sube: 100, luces: [[96, 235, 320, FUEGO], [-205, -300, 220, CELESTE]], llamas: [[96, 268, 84]] }, // la hoguera, que ya puede arder
  '2:4': { arte: 'espejos', luces: [[-204, 19, 230, LUZ_FRIA], [260, 130, 170, LUZ_FRIA], [49, 161, 130, LUZ_FRIA]], rayos: [[125, -450, 118, -150], [-204, 19, 260, 130], [260, 130, 49, 161]] },
  '2:5': { arte: 'porton3', luces: [[127, 57, 210, SOMBRA], [-717, -150, 220, FUEGO], [667, -150, 220, FUEGO]], llamas: [[-717, -148, 50], [-249, 22, 28], [396, 18, 28], [667, -148, 50]] }, // por la rendija sale el aliento de la que espera
  '2:6': { arte: 'coloso', sube: 100, luces: [[253, 285, 320, FUEGO], [118, -345, 150, CELESTE]], llamas: [[253, 305, 90]], ojos: [[118, -345]] },
  '2:7': { arte: 'boveda', sube: 115, luces: [[0, 0, 260, '255,200,110'], [-572, 125, 260, FUEGO], [592, 125, 260, FUEGO]], llamas: [[-572, 128, 60], [592, 128, 60]] }, // la llave despierta al sol del portón
  '3:2': { arte: 'puente', sube: 70, luces: [[90, -10, 300, LUZ_FRIA], [-165, 105, 120, FUEGO]], rayos: [[-140, 90, 300, -110]] },
  '3:3': { arte: 'pozo-hondo', sube: 80, luces: [[5, 60, 340, SOMBRA], ...[-98, 110].flatMap((x) => [[x, 58, 90, LUZ_FRIA], [x, 58, 34, LUZ_FRIA], [x, 58, 34, LUZ_FRIA]])] }, // allá abajo, dos ojos enormes
};
/** La pintura de una misión, con todo corrido lo que ella sube. */
function pintadaDe({ sube = 0, luces, llamas = [], ojos = [], rayos = [], ...resto }) {
  const corre = ([x, y, ...mas]) => [x, y - sube, ...mas];
  return { ...resto, sube, luces: luces.map(corre), llamas: llamas.map(corre), ojos: ojos.map(corre), rayos: rayos.map(([x1, y1, x2, y2]) => [x1, y1 - sube, x2, y2 - sube]) };
}
/** La lámina de una misión: su pintura si ya la tiene, y si no, su placa. `clave`: 'paso:acto:número'. Dice lo primero que se sabe al llegar. */
function placaDe(clave) {
  const [acto, n] = clave.split(':').slice(1).map(Number);
  const paso = pasoDe(acto, n);
  if (!paso) return null;
  const dice = [ACTO[acto], paso.nombre, paso.relato.split(/(?<=[.?!])\s/)[0]];
  const pintura = PINTURA_DE_PASO[`${acto}:${n}`];
  return pintura ? { ...pintadaDe(pintura), mision: [acto, n], dice, yaDice: true } : placa(paso.que, dice, [acto, n]);
}
function pintarPlaca(c, a, b, { simbolo, rgb }) {
  const fondo = c.createRadialGradient(0, ALTO_PLACA, 30, 0, ALTO_PLACA, 950);
  fondo.addColorStop(0, '#1b1512'); fondo.addColorStop(0.45, '#0b0909'); fondo.addColorStop(1, '#020307');
  c.fillStyle = fondo; c.fillRect(-a, -b, a * 2, b * 2);
  resplandor(c, 0, ALTO_PLACA, 460, rgb, 0.2);
  for (const [r, ancho, alfa] of [[172, 4, 0.75], [196, 1.5, 0.3]]) { c.strokeStyle = `rgba(${rgb},${alfa})`; c.lineWidth = ancho; c.beginPath(); c.arc(0, ALTO_PLACA, r, 0, TAU); c.stroke(); }
  c.fillStyle = '#0a0707'; c.beginPath(); c.arc(0, ALTO_PLACA, 168, 0, TAU); c.fill();
  pintarSimbolo(c, simbolo, 0, ALTO_PLACA, 104);
}
/** La lámina de una clave: la de un acto, la de una vuelta de la historia o la placa de una misión. */
const laminaDe = (clave) => LAMINAS[clave] ?? (String(clave).startsWith('paso:') ? placaDe(clave) : null);
/** Con qué misión empieza esa lámina, [acto, número], si es que abre una. */
export const misionDe = (clave) => laminaDe(clave)?.mision;
const BRASAS = 90;
/** De una pintura, solo lo que es fuego dentro de ese círculo: lo cálido queda y lo demás se vuelve transparente. Así gira el fuego y no el fondo. */
function recortarFuego(img, [x, y, r]) {
  const k = img.naturalWidth / 1600;
  const d = Math.round(r * 2 * k);
  const lienzo = Object.assign(document.createElement('canvas'), { width: d, height: d });
  const c = lienzo.getContext('2d', { willReadFrequently: true }); // sin placa: leerle los puntos a la placa frenaba el arranque dos segundos
  c.drawImage(img, (x - r + 800) * k, (y - r + 450) * k, d, d, 0, 0, d, d);
  const datos = c.getImageData(0, 0, d, d);
  const p = datos.data;
  for (let i = 0; i < p.length; i += 4) {
    const lejos = Math.hypot(((i / 4) % d) - d / 2, Math.floor(i / 4 / d) - d / 2) / (d / 2);
    const fuego = Math.max((p[i] - p[i + 2] - 30) / 55, (p[i] + p[i + 1] + p[i + 2] - 540) / 90); // lo cálido, y también lo que de tan caliente ya es blanco
    p[i + 3] = 255 * Math.max(0, Math.min(1, fuego)) * Math.max(0, Math.min(1, (1 - lejos) / 0.14));
  }
  c.putImageData(datos, 0, 0);
  return lienzo;
}
/**
 * El fuego pintado, ardiendo: vuelve a poner su pedazo de pintura, lo tapa con una penumbra y encima va el fuego recortado. No gira como un disco: da vueltas despacio todo junto,
 * pero por anillos finos que se adelantan y se atrasan en olas (como se retuerce una hoguera), y por encima suben llamaradas, el mismo fuego en tiras que ondean. [x, y, radio, vueltas].
 */
const ANILLOS = 30;
let tiras; // el lienzo donde se arman las llamaradas
function arderFuego(c, img, fuego, [x, y, r, vel], t) {
  const k = img.naturalWidth / 1600;
  const m = r * 1.55; // se repinta más de lo que ocupa el fuego: las llamaradas se salen, y si no se irían sumando cuadro tras cuadro
  c.drawImage(img, (x - m + 800) * k, (y - m + 450) * k, m * 2 * k, m * 2 * k, x - m, y - m, m * 2, m * 2);
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(70,26,8,0.94)'); g.addColorStop(0.62, 'rgba(30,15,10,0.9)'); g.addColorStop(0.86, 'rgba(22,15,14,0.5)'); g.addColorStop(1, 'rgba(20,14,14,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  const late = 1.03 + sin(t * 2.1) * 0.03 + sin(t * 5.3) * 0.012;
  for (let n = ANILLOS - 1; n >= 0; n--) { // de afuera hacia adentro: cada anillo, con su ola
    const [de, a] = [(n / ANILLOS) * r * late, ((n + 1) / ANILLOS) * r * late + 1.5];
    c.save(); c.beginPath(); c.arc(x, y, a, 0, TAU); if (de > 0) c.arc(x, y, de, 0, TAU, true); c.clip();
    c.translate(x, y); c.rotate(t * vel + sin(t * 0.9 - n * 0.3) * 0.22 + sin(t * 0.37 + n * 0.7) * 0.1); c.scale(late, late);
    c.drawImage(fuego, -r, -r, r * 2, r * 2); c.restore();
  }
  // Llamaradas: el mismo fuego en tiras que ondean, más cuanto más arriba. Se arman aparte, punto por punto, para que no queden costuras, y se suman agrandadas y corridas hacia arriba.
  const d = fuego.width;
  tiras ??= document.createElement('canvas');
  if (tiras.width !== d + 40) [tiras.width, tiras.height] = [d + 40, d];
  const a = tiras.getContext('2d');
  a.clearRect(0, 0, d + 40, d);
  for (let j = 0; j < d; j += 3) {
    const alto = 1 - j / d; // 1 arriba, 0 abajo
    a.globalAlpha = 0.25 + alto * 0.75;
    a.drawImage(fuego, 0, j, d, 3, 20 + Math.round((sin(t * 4.6 + j * 0.045) * 10 + sin(t * 7.9 + j * 0.11) * 5) * alto ** 1.4), j, d, 3);
  }
  const R = r * 1.18;
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.42 + sin(t * 6.3) * 0.07 + sin(t * 11.1) * 0.04;
  c.drawImage(tiras, x - R * (1 + 40 / d), y - R * 1.3, R * 2 * (1 + 40 / d), R * 2.25);
  c.restore();
}
/** Chispas que salen del remolino dando vueltas, cada vez más lejos. */
function avivarFuego(c, [x, y, r, vel], t) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 54; i++) {
    const k = (t * (0.15 + (i % 5) * 0.03) + i * 0.618) % 1;
    const a = i * 2.4 + t * vel * 2.2 + k * 3.4;
    const lejos = r * (0.3 + k * 1.15);
    c.fillStyle = `rgba(255,${165 + (i % 3) * 30},80,${sin(k * Math.PI) * 0.9})`;
    c.beginPath(); c.arc(x + Math.cos(a) * lejos, y + Math.sin(a) * lejos * 0.92 - k * 46, 1.5 + (i % 3) * 0.9, 0, TAU); c.fill();
  }
  c.restore();
}
/** Una llama que no estaba en la pintura: tres lenguas, de la naranja a la más clara, que bailan cada una a su ritmo. Las pinturas nuevas traen sus fuegos apagados y se prenden acá. */
export function llamaViva(c, [x, y, tam], t, i) {
  c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
  for (const [k, rgb, alfa] of [[1, '255,110,30', 0.7], [0.66, '255,180,80', 0.8], [0.36, '255,240,200', 0.85]]) {
    const baila = sin(t * (7 + k * 5) + i * 3 + k * 9);
    const [ancho, alto] = [tam * 0.42 * k * (1 - baila * 0.08), tam * k * (1.05 + baila * 0.14)];
    const ladeo = sin(t * 3.1 + i + k * 4) * tam * 0.1 * k;
    c.fillStyle = `rgba(${rgb},${alfa})`;
    c.beginPath(); c.moveTo(-ancho, 0);
    c.bezierCurveTo(-ancho * 1.25, -alto * 0.45, -ancho * 0.25 + ladeo, -alto * 0.62, ladeo, -alto);
    c.bezierCurveTo(ancho * 0.3 + ladeo, -alto * 0.6, ancho * 1.25, -alto * 0.45, ancho, 0);
    c.quadraticCurveTo(0, alto * 0.16, -ancho, 0); c.fill();
  }
  c.restore();
}
let humos; // las bocanadas se hacen una sola vez, con la primera lámina
/** Rayos de luz que salen de un fuego y giran despacio. */
function haces(c, [x, y, r, rgb], t, i) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y);
  for (let n = 0; n < 7; n++) {
    const giro = n * 0.898 + i + t * 0.035 * (n % 2 ? 1 : -1);
    const largo = r * (2.3 + (n % 3) * 0.7);
    const abre = 0.05 + (n % 4) * 0.022;
    const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, largo);
    g.addColorStop(0, `rgba(${rgb},${0.15 * (0.55 + 0.45 * sin(t * 0.7 + n * 2.1))})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(giro - abre) * largo, sin(giro - abre) * largo); c.lineTo(cos(giro + abre) * largo, sin(giro + abre) * largo); c.fill();
  }
  c.restore();
}
/** Un tramo de luz que tiembla, con un destello que lo recorre: el rayo que va de espejo en espejo. */
function rayoDeLuz(c, [x1, y1, x2, y2], t, i) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  const late = 0.55 + 0.25 * sin(t * 3.1 + i) + 0.12 * sin(t * 7.7 + i * 2);
  for (const [ancho, alfa] of [[26, 0.1], [9, 0.25], [3, 0.6]]) { c.strokeStyle = `rgba(${LUZ_FRIA},${alfa * late})`; c.lineWidth = ancho; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  const k = (t * 0.45 + i * 0.33) % 1;
  resplandor(c, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 64, '235,245,255', 0.55 * sin(k * Math.PI));
  c.restore();
}
/** Dos ojos que se abren, miran un rato y se cierran. */
function mirada(c, [x, y], t, i) {
  const k = (t * 0.16 + i * 0.37) % 1;
  const abiertos = Math.min(1, Math.max(0, Math.min(k - 0.25, 0.8 - k) * 14)) * (Math.abs(k - 0.55) < 0.012 ? 0.1 : 1);
  if (!abiertos) return;
  c.save(); c.translate(x + sin(t * 0.5 + i) * 5, y); c.scale(1, abiertos); ojos(c, 0, 0, 4 + (i % 3) * 1.4, i % 2 ? '#ffb84a' : '#ff5a3a'); c.restore();
}
const CALMA = matchMedia('(prefers-reduced-motion: reduce)');

/** Las pinturas que ya están en el juego: una lámina cuya pintura todavía no llegó, no se muestra. */
const PINTADAS = ['dueno', 'boveda', 'puente', 'pozo-hondo', 'capullos', 'porton2', 'espejos', 'porton3', 'coloso', 'celda', 'islas', 'final', 'sellado', 'nucleo', 'atado', 'ascua', 'lenador', 'venganza', 'aguante', 'dragon', 'chispas', 'portal', 'lagrimas', 'despierta', 'ella', 'eterna', 'otrolado'];
/** ¿Hay lámina para esa vuelta de la historia? */
export const hayLamina = (clave) => { const l = laminaDe(clave); return Boolean(l) && (!l.arte || PINTADAS.includes(l.arte)); };

const MEDALLA = [0, -108, 260]; // dónde está la del festejo (hito.css), en las medidas de la lámina: de ahí prende
const direccion = (arte) => new URL(`../arte/${arte}.webp`, import.meta.url).href;

export class Comienzo {
  abierto = false;

  constructor() {
    this.caja = document.getElementById('acto');
    // Se va solo con su botón (o con Enter): antes cualquier tecla o clic la cerraba, y se perdía sin querer en medio de la pelea.
    const seguir = () => { if (this.abierto && !this.sale && !this.alCubrir && performance.now() - this.desde > SIN_QUERER) this.cerrar(); };
    addEventListener('keydown', (e) => {
      if (!this.abierto) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Escape' && this.lamina.pregunta) this.no.click();
      if (e.key === 'Enter' && !e.repeat) seguir();
    }, true);
    this.caja.querySelector('#acto-seguir').addEventListener('click', seguir);
    this.no = this.caja.querySelector('#acto-no');
    this.no.addEventListener('click', () => { this.si = false; seguir(); });
    addEventListener('resize', () => this.abierto && this.pintar());
  }

  /** Va buscando la pintura antes de que haga falta. */
  traer(acto) {
    const { arte } = laminaDe(acto);
    if (arte) new Image().src = direccion(arte);
  }

  /** `acto`: su número, o la clave de una vuelta de la historia. `alSeguir(si)`: lo que se cuenta recién cuando se va; `si` es falso solo si la lámina pregunta algo y se dijo que no. `alCubrir()`: si viene de un festejo, lo que se quema es el festejo, que sigue ahí atrás; avisa cuando ya no queda nada de él. */
  mostrar(acto, alSeguir, alCubrir = null) {
    const lamina = laminaDe(acto);
    Object.assign(this, { acto, lamina, alSeguir, alCubrir, si: true, abierto: true, desde: performance.now(), imagen: null, fuego: null, entra: 0, sale: 0 });
    const { arte, luces, mision, simbolo, dice: [numero, nombre, dice] } = lamina;
    const empieza = mision && !simbolo && !lamina.yaDice && pasoDe(...mision); // la placa y la pintura de una misión ya llevan su nombre: no hace falta repetirlo
    if (!CALMA.matches) this.quema = new Quema(alCubrir ? [MEDALLA] : luces);
    humos ??= [[1, [16, 14, 20]], [2, [150, 140, 150]], [3, [22, 18, 24]], [4, [205, 150, 110]]].map(([n, color]) => bocanada(n, color));
    this.caja.classList.remove('sale');
    for (const clase of ['tapada', 'quema']) this.caja.classList.toggle(clase, !!alCubrir); // `quema`: solo mientras arde
    if (CALMA.matches) this.cubrir();
    for (const [que, texto] of [['i', mision?.join('.') ?? ''], ['small', numero], ['h2', nombre], ['p', dice], ['em', empieza ? `Ahora: ${empieza.nombre}` : '']]) this.caja.querySelector(que).textContent = texto;
    this.caja.querySelector('#acto-seguir').textContent = lamina.pregunta?.[0] ?? 'Continuar con la historia';
    this.no.hidden = !lamina.pregunta;
    this.no.textContent = lamina.pregunta?.[1] ?? '';
    this.caja.dataset.acto = simbolo ? 'placa' : acto;
    this.caja.hidden = false;
    this.pintar();
    this.animar();
    if (!arte) return;
    const imagen = new Image();
    imagen.onload = () => { if (this.abierto && this.acto === acto) { this.imagen = imagen; this.pintar(); } }; // si no llega, queda el nombre sobre negro y se sigue igual
    imagen.onerror = () => { if (this.abierto && this.acto === acto) this.cubrir(); };
    imagen.src = direccion(arte);
  }

  /** Ya no queda nada del festejo. */
  cubrir() {
    this.caja.classList.remove('quema');
    this.alCubrir?.();
    this.alCubrir = this.entera = null;
  }

  pintar() {
    this.dibujar();
    if (!this.alCubrir) return;
    const lienzo = this.caja.querySelector('.pintura'); // mientras arde se le recorta lo que falta, en cada cuadro: hace falta una copia sana
    this.entera = Object.assign(document.createElement('canvas'), { width: lienzo.width, height: lienzo.height });
    this.entera.getContext('2d').drawImage(lienzo, 0, 0);
    if (!this.entra) lienzo.getContext('2d').clearRect(-9999, -9999, 19998, 19998); // hasta que prenda, se ve el festejo entero
  }

  dibujar() {
    const { c, a, b } = this.preparar('.pintura', Math.min(devicePixelRatio || 1, 1.5));
    this.caja.classList.toggle('lista', !this.lamina.arte || !!this.imagen);
    if (this.lamina.arte) { if (this.imagen) this.pintarArte(c); return; }
    pintarPlaca(c, a, b, this.lamina);
  }

  /** La pintura. Con `sube` va corrida hacia arriba, para que el título no tape lo que arde abajo (las luces y las llamas ya vienen con esa corrida); lo que falta abajo se funde a negro. */
  pintarArte(c) {
    const { sube = 0, acerca: [x, y, z] = [0, 0, 1] } = this.lamina;
    c.drawImage(this.imagen, (-800 - x) * z, (-450 - y) * z - sube, 1600 * z, 900 * z);
    if (!sube) return;
    const borde = 450 - sube;
    const g = c.createLinearGradient(0, borde - 170, 0, borde);
    g.addColorStop(0, 'rgba(2,3,7,0)'); g.addColorStop(1, '#020307');
    c.fillStyle = g; c.fillRect(-800, borde - 170, 1600, 170);
    c.fillStyle = '#020307'; c.fillRect(-800, borde - 1, 1600, sube + 2);
  }

  /** Un lienzo del tamaño de la pantalla, con las medidas de siempre. `a` y `b`: cuánto se ve a cada lado y hacia arriba. */
  preparar(cual, esc) {
    const lienzo = this.caja.querySelector(cual);
    const [w, h] = [Math.round(innerWidth * esc), Math.round(innerHeight * esc)];
    if (lienzo.width !== w || lienzo.height !== h) [lienzo.width, lienzo.height] = [w, h];
    const u = Math.max(innerWidth / 1600, innerHeight / 900); // llena la pantalla
    const c = lienzo.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.setTransform(esc * u, 0, 0, esc * u, w / 2, h / 2);
    return { c, a: innerWidth / 2 / u, b: innerHeight / 2 / u };
  }

  /** Lo que se mueve sobre la pintura. Va borroso a propósito: es luz y humo. */
  animar() {
    cancelAnimationFrame(this.pedido);
    if (CALMA.matches) return;
    const paso = (ahora) => {
      if (!this.abierto) return;
      this.pedido = requestAnimationFrame(paso);
      const t = (ahora - this.desde) / 1000;
      const { luces, arte, ojos: miradas = [], rayo, llamas = [], gira, rayos = [] } = this.lamina;
      const { c, a, b } = this.preparar('.vivo', 0.6);
      if (arte && !this.imagen) { if (this.sale) this.terminar(); return; }
      if (!this.entra) { this.entra = ahora; sonar('prende'); }
      if (this.alCubrir) this.reponer();
      if (gira && !this.sale) arderFuego(this.caja.querySelector('.pintura').getContext('2d'), this.imagen, this.fuego ??= recortarFuego(this.imagen, gira), gira, t); // va sobre la pintura misma, nítido
      luces.forEach(([x, y, r, rgb], i) => resplandor(c, x, y, r * (1 + sin(t * 1.3 + i) * 0.08), rgb, 0.17 + sin(t * 7 + i * 2) * 0.04 + sin(t * 11.3 + i) * 0.03));
      luces.forEach((l, i) => haces(c, l, t, i));
      llamas.forEach((l, i) => llamaViva(c, l, t, i));
      rayos.forEach((r, i) => rayoDeLuz(c, r, t, i));
      if (gira) avivarFuego(c, gira, t);
      if (rayo) { const k = (t + 1) % rayo; const fuerza = Math.max(0, 1 - k * 3.2) * (k > 0.09 && k < 0.15 ? 0.2 : 1); if (fuerza) resplandor(c, 350, -330, 1500, '176,150,255', fuerza * 0.42); }
      miradas.forEach((m, i) => mirada(c, m, t, i));
      for (let i = 0; i < 5; i++) { // bruma que cruza despacio
        const ancho = 620 + i * 90;
        const x = ((i * 530 + t * (16 + i * 7)) % (a * 2 + ancho * 2)) - a - ancho;
        c.save(); c.translate(x, b * (0.25 + i * 0.13)); c.scale(1, 0.22);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, ancho); g.addColorStop(0, 'rgba(120,132,165,.085)'); g.addColorStop(1, 'rgba(120,132,165,0)');
        c.fillStyle = g; c.fillRect(-ancho, -ancho, ancho * 2, ancho * 2); c.restore();
      }
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < BRASAS; i++) { // suben desde los fuegos, y algunas desde el piso
        const [x0, y0, r, rgb] = luces[i % (luces.length + 1)] ?? [sin(i * 91.7) * a, b * 0.8, 200, FUEGO];
        const k = (t * (0.07 + (i % 7) * 0.012) + i * 0.618) % 1;
        const x = x0 + sin(i * 37.3) * r * 0.55 + sin(t * 0.9 + i) * 26 * k + k * 70;
        c.fillStyle = `rgba(${rgb},${sin(k * Math.PI) * 0.95})`;
        c.beginPath(); c.arc(x, y0 + 40 - k * 460, 1.3 + (i % 4) * 0.75, 0, TAU); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
      this.humear(c, a, b, t);
      this.arder(c, ahora);
    };
    this.pedido = requestAnimationFrame(paso);
  }

  /** El humo pasa por delante de todo: sube torciéndose, oscuro abajo y encendido donde le da el fuego. */
  humear(c, a, b, t) {
    for (let i = 0; i < 13; i++) {
      const k = (t * (0.028 + (i % 5) * 0.006) + i * 0.618) % 1;
      const tam = 520 + (i % 4) * 190 + k * 420;
      const x = sin(i * 47.1) * a * 1.05 + sin(t * 0.13 + i * 2) * 70 + k * 130;
      const claro = i % 2;
      c.save(); c.translate(x, b * 1.15 - k * b * 2.3); c.rotate(i + t * 0.04 * (i % 3 - 1)); c.globalAlpha = sin(k * Math.PI) * (claro ? 0.5 : 0.8);
      c.globalCompositeOperation = claro ? 'screen' : 'source-over'; c.drawImage(humos[i % 4], -tam / 2, -tam / 2, tam, tam); c.restore();
    }
  }

  reponer() {
    const c = this.caja.querySelector('.pintura').getContext('2d');
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.drawImage(this.entera, 0, 0); c.restore();
  }

  /** Al entrar se quema lo que había: el festejo, que está atrás, o lo negro. Al salir se quema la pintura, y atrás está el mundo. */
  arder(c, ahora) {
    const saliendo = this.sale > 0;
    const k = Math.max(0, saliendo ? (ahora - this.sale) / 1000 / SALE : (ahora - this.entra) / 1000 / ENTRA); // el cuadro puede haber empezado antes que el toque
    if (k >= 1) { if (saliendo) this.terminar(); else if (this.alCubrir) this.cubrir(); return; }
    const calada = saliendo || !!this.alCubrir; // lo que falta quemar está atrás: acá va un agujero
    this.quema.arder(saliendo ? k ** 1.25 : k ** 1.7, saliendo);
    const poner = (en, cual, modo) => { en.globalCompositeOperation = modo; en.drawImage(cual, -800, -450, 1600, 900); en.globalCompositeOperation = 'source-over'; };
    poner(c, this.quema.tapa, calada ? 'destination-out' : 'source-over');
    if (calada) poner(this.caja.querySelector('.pintura').getContext('2d'), this.quema.tapa, 'destination-out');
    poner(c, this.quema.filo, 'source-over');
    const [x, y, r] = this.alCubrir ? MEDALLA : this.lamina.luces[0];
    if (!saliendo) resplandor(c, x, y, r * (1.2 + k * 3), '255,170,80', Math.sin(Math.min(1, k * 1.5) * Math.PI) * 0.85); // el fogonazo con el que prende
  }

  cerrar() {
    if (CALMA.matches) { this.terminar(); return; }
    this.sale = performance.now();
    this.caja.classList.add('sale');
    sonar('apaga');
  }

  terminar() {
    this.abierto = false;
    this.caja.hidden = true;
    this.cubrir();
    this.alSeguir(this.si);
  }
}
