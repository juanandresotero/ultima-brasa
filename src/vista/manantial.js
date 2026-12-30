// El manantial, otro de los poderes de dios: brota agua del centro, se hace una poza despareja que late con luz, y alrededor crece un jardín
// en el rato que dura: helechos, juncos, nenúfares y flores que se abren de adentro hacia afuera. Al final las plantas se guardan y el agua se va.
// La poza y el resplandor los calcula la placa de video; las plantas son dibujos hechos una sola vez que acá se agrandan y se hamacan.
import { CASILLA as T, fijo, medio } from './base.js';
import { SILUETA, contorno, semillaDe } from './luz-sol.js';
import { prepararTexturas } from './tiniebla.js';

const { sin, cos, min, max, PI } = Math;
const NACE = 1.1; // lo que tarda el agua en llegar al borde
const MUERE = 1.3; // lo que tarda en irse
const MARGEN = 1.45; // el dibujo abarca un poco más que la zona
const PLANTAS = 74;
const PETALOS = 26;

const rebota = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
/** Hasta dónde llegó el agua, de 0 a 1. */
export const crecida = ({ desde, hasta }, t) => (1 - (1 - min(1, max(0, (t - desde) / NACE))) ** 3) * min(1, max(0, (hasta - t) / MUERE)) ** 0.6;

const CABEZA = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uRuido;
uniform float uRadio;
uniform float uSemilla;
uniform float uReloj;
uniform float uCrece;
varying vec2 outTexCoord;
${SILUETA}`;

// El piso: la poza en el medio, los hilos de agua que salen de ella y el pasto nuevo hasta el borde de la zona.
const POZA = `${CABEZA}
void main ()
{
  vec2 q = (outTexCoord * 2.0 - 1.0) * uRadio * ${MARGEN};
  float lejos = length(q);
  float a = atan(-q.y, q.x);
  float forma = silueta(a);
  vec3 grueso = texture2D(uRuido, q / 9.0 + uSemilla).rgb;
  vec3 onda = texture2D(uRuido, q / 6.0 + uReloj * vec2(0.021, -0.016)).rgb;
  vec3 fino = texture2D(uRuido, q / 3.6 + (onda.rg - 0.5) * 0.30 - uReloj * vec2(0.018, 0.026)).rgb;
  float d = lejos / (uRadio * forma * max(uCrece, 0.001));

  // Pasto tierno: más tupido adentro, deshilachado en el borde.
  float verde = 1.0 - smoothstep(0.66, 1.04, d + (grueso.g - 0.5) * 0.42);
  vec3 color = mix(vec3(0.12, 0.44, 0.19), vec3(0.50, 0.80, 0.30), smoothstep(0.25, 0.8, grueso.r));
  float alfa = verde * 0.78;
  // El agua: poza e hilos que serpentean hacia afuera.
  float w = d / 0.56 + (grueso.r - 0.5) * 0.30 + (onda.g - 0.5) * 0.06;
  float poza = 1.0 - smoothstep(0.96, 1.02, w);
  float giro = a + sin(lejos * 1.3 + uSemilla) * 0.22 + (grueso.b - 0.5) * 0.5;
  float hilo = abs(sin(giro * 3.5 + uSemilla)) * lejos;
  float arroyo = (1.0 - smoothstep(0.16, 0.30, hilo)) * (1.0 - smoothstep(0.80, 0.98, d));
  float agua = max(poza, arroyo);
  float hondo = clamp(1.0 - w, 0.0, 1.0);
  vec3 mar = mix(vec3(0.24, 0.80, 0.70), vec3(0.03, 0.40, 0.50), smoothstep(0.0, 0.62, hondo));
  float red = 1.0 - smoothstep(0.0, 0.10, abs(fino.g - 0.5)); // la red de luz del fondo
  mar += vec3(0.45, 0.80, 0.62) * red * (0.22 + 0.30 * onda.r);
  float aros = pow(0.5 + 0.5 * sin(lejos * 5.2 - uReloj * 4.2 + (onda.r - 0.5) * 2.5), 9.0) * exp(-lejos * 0.42); // las ondas del chorro
  mar += vec3(0.75, 1.0, 0.88) * aros * 0.55;
  mar += vec3(0.80, 1.0, 0.75) * exp(-lejos * lejos * 0.55) * (0.75 + 0.15 * sin(uReloj * 3.0));
  color = mix(color, mar, agua);
  alfa = mix(alfa, 0.90, agua);
  // Espuma en la orilla, y tierra mojada apenas por fuera.
  float orilla = exp(-pow((w - 0.98) * 17.0, 2.0)) * smoothstep(0.30, 0.65, fino.r + 0.12);
  color = mix(color, vec3(0.92, 1.0, 0.94), orilla * 0.85);
  alfa = max(alfa, orilla * 0.8);
  color *= 1.0 - (1.0 - agua) * (1.0 - smoothstep(1.02, 1.16, w)) * 0.45;
  // El frente que avanza cuando brota.
  float frente = exp(-pow((d - 0.98) * 9.0, 2.0)) * (1.0 - smoothstep(0.75, 1.0, uCrece));
  color += vec3(0.6, 1.0, 0.6) * frente;
  alfa = max(alfa, frente * 0.8) * smoothstep(0.0, 0.08, uCrece);
  gl_FragColor = vec4(min(color, vec3(1.0)) * alfa, alfa);
}`;

// Por encima de todo: el resplandor que sube del agua, en velos, y el borde de la zona encendido.
const VELO = `${CABEZA}
void main ()
{
  vec2 q = (outTexCoord * 2.0 - 1.0) * uRadio * ${MARGEN};
  vec3 luz = vec3(0.0);
  for (int i = 0; i < 5; i++) { // cinco capas, cada una un poco más arriba: parece que se levanta
    float n = float(i);
    vec2 p = q - vec2(0.0, n * 0.30);
    float a = atan(-p.y, p.x);
    float d = length(p) / (uRadio * silueta(a) * max(uCrece, 0.001));
    float cinta = texture2D(uRuido, vec2(a * 0.48 + n * 0.013, uReloj * 0.035 + uSemilla)).r;
    float borde = exp(-pow((d - 0.97) * (13.0 + n * 2.0), 2.0));
    luz += mix(vec3(0.62, 1.0, 0.52), vec3(0.22, 0.90, 0.72), n / 4.0) * borde * smoothstep(0.32, 0.78, cinta) * (0.42 - n * 0.07);
    luz += vec3(0.12, 0.30, 0.17) * (1.0 - smoothstep(0.2, 1.0, d)) * 0.10;
  }
  gl_FragColor = vec4(min(luz, vec3(1.0)) * smoothstep(0.0, 0.2, uCrece), 0.0);
}`;

const HOJAS = ['#2f7d3c', '#4fa548', '#86c95a'];
const FLORES = [['#fff4f8', '#f39ab8', '#ffd35e'], ['#fff6c9', '#ffc24a', '#e8792e'], ['#eef0ff', '#9d92f0', '#ffe48a'], ['#ffffff', '#bfeadb', '#ffd35e']];

function hoja(c, x, y, giro, largo, ancho, color) {
  c.save(); c.translate(x, y); c.rotate(giro);
  c.fillStyle = color; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(ancho, -largo * 0.45, 0, -largo); c.quadraticCurveTo(-ancho, -largo * 0.45, 0, 0); c.fill();
  c.strokeStyle = 'rgba(235,255,205,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -1); c.lineTo(0, -largo * 0.86); c.stroke();
  c.restore();
}
function corola(c, x, y, r, [claro, tono, centro], petalos) {
  for (const [vuelta, tam, color] of [[0, 1, tono], [PI / petalos, 0.72, claro]]) for (let i = 0; i < petalos; i++) hoja(c, x, y, vuelta + (i / petalos) * PI * 2, r * tam, r * 0.42 * tam, color);
  c.fillStyle = centro; c.beginPath(); c.arc(x, y, r * 0.2, 0, PI * 2); c.fill();
}
function helecho(c) {
  for (const [giro, largo] of [[-1.05, 40], [1.05, 40], [-0.55, 50], [0.55, 50], [0, 56]]) {
    c.save(); c.translate(48, 90); c.rotate(giro);
    c.strokeStyle = HOJAS[0]; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -largo); c.stroke();
    for (let y = 8; y < largo; y += 6) for (const lado of [-1, 1]) hoja(c, 0, -y, lado * 1.05, 17 * (1 - y / (largo * 1.15)) + 3, 4, HOJAS[y % 12 ? 1 : 2]);
    c.restore();
  }
}
function juncos(c) {
  for (const [x, giro, largo] of [[40, -0.22, 62], [56, 0.24, 58], [48, 0.02, 76], [44, -0.42, 42], [54, 0.45, 40]]) hoja(c, x, 90, giro, largo, 6, HOJAS[largo % 3]);
  c.fillStyle = '#7a4c2a'; c.beginPath(); c.ellipse(49, 20, 4, 11, 0.03, 0, PI * 2); c.fill();
}
/** Los dibujos de las plantas, de 96 x 96 y parados sobre el borde de abajo. Se hacen una sola vez. */
export function plantas(texturas) {
  const claves = [...FLORES.map((_, i) => `vida-flor${i}`), 'vida-helecho', 'vida-juncos', 'vida-nenufar', 'vida-petalo'];
  if (texturas.exists(claves[0])) return;
  const nueva = (clave, pintar) => { const t = texturas.createCanvas(clave, 96, 96); pintar(t.getContext()); t.refresh(); };
  FLORES.forEach((f, i) => nueva(`vida-flor${i}`, (c) => {
    c.strokeStyle = HOJAS[0]; c.lineWidth = 3; c.beginPath(); c.moveTo(48, 92); c.quadraticCurveTo(42, 66, 48, 38); c.stroke();
    hoja(c, 46, 78, -1, 26, 8, HOJAS[1]); hoja(c, 46, 70, 1.05, 24, 8, HOJAS[2]);
    corola(c, 48, 34, 27, f, 5 + (i % 3));
  }));
  nueva('vida-helecho', helecho);
  nueva('vida-juncos', juncos);
  nueva('vida-nenufar', (c) => {
    c.fillStyle = HOJAS[0]; c.beginPath(); c.ellipse(48, 72, 38, 18, 0, 0.35, PI * 2 - 0.1); c.lineTo(50, 72); c.fill();
    c.fillStyle = HOJAS[1]; c.beginPath(); c.ellipse(48, 70, 35, 15, 0, 0.35, PI * 2 - 0.1); c.lineTo(50, 70); c.fill();
    corola(c, 44, 60, 20, FLORES[0], 8);
  });
  nueva('vida-petalo', (c) => hoja(c, 48, 88, 0, 80, 34, '#ffffff'));
}

/** Dónde crece cada planta, en casillas desde el centro: nenúfares en el agua, juncos en la orilla, helechos y flores en el pasto. */
export function jardin(z) {
  const borde = contorno(0, 0, 1, semillaDe(z));
  return Array.from({ length: PLANTAS }, (_, i) => {
    const a = i * 2.39996 + z.x;
    const lejos = 0.2 + 0.76 * Math.sqrt((i + 0.5) / PLANTAS) + (fijo(i, 3) - 0.5) * 0.08;
    const p = borde[Math.floor((((a / (PI * 2)) % 1) + 1) % 1 * borde.length)];
    const suerte = fijo(i, 11);
    const que = lejos < 0.46 ? 'nenufar' : lejos < 0.6 ? (suerte < 0.6 ? 'juncos' : 'helecho') : suerte < 0.34 ? 'helecho' : `flor${i % FLORES.length}`;
    return { que: `vida-${que}`, x: p.x * lejos * z.radio, y: p.y * lejos * z.radio, tam: (que === 'nenufar' ? 0.62 : 0.72) + fijo(i, 5) * 0.42, nace: 0.35 + lejos * 1.7 + fijo(i, 8) * 0.7, giro: fijo(i, 2) * 6.28 };
  }).sort((p, q) => p.y - q.y);
}

/** Un manantial para una zona. `avanzar` lo deja como va en ese momento; `destruir` lo saca. */
export function crearManantial(escena, z) {
  prepararTexturas(escena.textures);
  plantas(escena.textures);
  const [cx, cy, lado] = [medio(z.x), medio(z.y), z.radio * MARGEN * 2 * T];
  let t = z.desde;
  const capa = (name, fragmentSource) => escena.add.shader({
    name, fragmentSource, initialUniforms: { uRuido: 0, uRadio: z.radio, uSemilla: semillaDe(z) },
    setupUniforms: (poner) => { poner('uReloj', t % 600); poner('uCrece', crecida(z, t)); },
  }, cx, cy, lado, lado, ['ruido']);
  const poza = capa('Manantial', POZA).setDepth(2.36);
  const velo = capa('VeloDelManantial', VELO).setDepth(7.02).setBlendMode(Phaser.BlendModes.ADD);
  const verdes = jardin(z).map((p) => ({ ...p, imagen: escena.add.image(cx + p.x * T, cy + p.y * T, p.que).setOrigin(0.5, p.que === 'vida-nenufar' ? 0.72 : 0.94).setDepth(2.92 + p.y / 1000).setScale(0) }));
  const petalos = Array.from({ length: PETALOS }, (_, i) => escena.add.image(0, 0, 'vida-petalo').setDepth(7.04).setTint([0xffc2d6, 0xfff0b0, 0xb8f0a0, 0xd9d2ff][i % 4]));
  const chorro = escena.add.graphics().setDepth(7.03).setBlendMode(Phaser.BlendModes.ADD);
  const avanzar = (ahora) => {
    t = ahora;
    const [edad, queda, crece] = [t - z.desde, z.hasta - t, crecida(z, t)];
    for (const p of verdes) {
      const k = rebota((edad - p.nace) / 0.6) * min(1, max(0, (queda - 0.3 - (1.8 - min(1.8, p.nace)) * 0.3) / 0.6));
      const mece = sin(t * 1.7 + p.giro + p.x * 0.6) * 0.09;
      p.imagen.setVisible(k > 0.01).setScale(p.tam * k * 0.5, p.tam * k * 0.5).setRotation(p.que === 'vida-nenufar' ? mece * 0.5 : mece);
      if (p.que === 'vida-nenufar') p.imagen.y = cy + p.y * T + sin(t * 2 + p.giro) * 1.5;
    }
    petalos.forEach((m, i) => { // suben girando en espiral desde el agua
      const k = (t * (0.13 + fijo(i, 4) * 0.07) + fijo(i, 9)) % 1;
      const a = i * 2.4 + t * 0.35 + k * 2.6;
      const r = z.radio * T * (0.2 + 0.72 * fijo(i, 6)) * (0.75 + k * 0.35);
      m.setPosition(cx + cos(a) * r, cy + sin(a) * r * 0.8 - k * 120).setRotation(a * 2 + t).setScale(0.13 + fijo(i, 1) * 0.07, (0.13 + fijo(i, 1) * 0.07) * (0.35 + 0.65 * Math.abs(sin(t * 2.2 + i)))).setAlpha(crece * sin(k * PI) * 0.95);
    });
    // El chorro: gotas que saltan en corona, y un golpe más alto cuando recién brota.
    chorro.clear();
    const alto = (30 + 46 * Math.exp(-edad * 1.6) + sin(t * 3) * 3) * crece;
    if (alto < 2) return;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2 + 0.3;
      for (let j = 0; j < 9; j++) {
        const k = (j / 9 + t * 0.9 + i * 0.07) % 1;
        const [x, y] = [cx + cos(a) * k * 46 * crece, cy + sin(a) * k * 28 * crece - 4 * k * (1 - k) * alto * (0.8 + fijo(i, 7) * 0.5)];
        chorro.fillStyle(j % 3 ? 0x8ff0dc : 0xf2fff6, 0.75 * (1 - k * 0.6)).fillEllipse(x, y, 3.4 - k * 1.4, 6.5 - Math.abs(k - 0.5) * 6);
      }
    }
    chorro.fillStyle(0xd8fff0, 0.3 * crece).fillEllipse(cx, cy - alto * 0.35, 9, alto * 0.9).fillStyle(0xffffff, 0.35 * crece).fillEllipse(cx, cy - alto * 0.3, 4, alto * 0.7);
  };
  const destruir = () => { for (const m of [poza, velo, chorro, ...petalos, ...verdes.map((p) => p.imagen)]) m.destroy(); };
  avanzar(t);
  return { avanzar, destruir };
}
