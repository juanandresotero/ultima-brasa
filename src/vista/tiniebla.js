// La textura de la oscuridad: humo que repta, vetas como raíces y caras que asoman y se van.
// La calcula la placa de video. Necesita el lienzo 'manto', que dice dónde hay luz.
import { azar } from '../reglas/azar.js';

const N = 256; // lado de la textura de ruido, que se repite sin que se note la unión

const HUMO = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uManto;
uniform sampler2D uRuido;
uniform sampler2D uCaras;
uniform float uLado;
uniform float uMargen; // casillas de tiniebla que se dibujan por fuera del mapa, de cada lado
uniform float uReloj;
varying vec2 outTexCoord;

float suerte(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract(p.x * p.y * 7.31); }

void main ()
{
  vec2 p = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * (uLado + 2.0 * uMargen) - uMargen; // en casillas; fuera del mapa da menos de 0 o más que el lado
  vec3 lento = texture2D(uRuido, p / 23.0 + uReloj * vec2(0.0035, -0.0022)).rgb;
  vec3 fino = texture2D(uRuido, p / 9.0 + (lento.rb - 0.5) * 0.5 - uReloj * vec2(0.005, 0.0031)).rgb;

  // El borde de la luz no es un círculo: la oscuridad mete dedos de humo.
  vec2 dedos = (vec2(fino.r, lento.b) - 0.5) * 2.4 + (vec2(fino.b, fino.r) - 0.5) * 1.1;
  // Por fuera del mapa no hay luz que valga: la tiniebla sigue, cerrada, hasta donde llegue la pantalla.
  vec2 enManto = (vec2(p.x, uLado - p.y) + dedos) / uLado;
  float sombra = (enManto.x < 0.0 || enManto.x > 1.0 || enManto.y < 0.0 || enManto.y > 1.0) ? 0.955 : texture2D(uManto, enManto).a;
  // Y donde termina el mapa se mete para adentro en jirones, sobre la luz, y se cierra del todo: el velo deja adivinar el suelo, y como afuera no hay, se veía el corte derecho.
  float cierra = 0.0;
  if (uMargen > 0.0) {
    float alBorde = min(min(p.x, p.y), min(uLado - p.x, uLado - p.y)) + (lento.r - 0.5) * 1.8 + (fino.r - 0.5) * 1.0; // casillas hasta el final. Franja angosta: lo que se construye ahí tiene que verse
    sombra = max(sombra, 0.955 * (1.0 - smoothstep(0.2, 2.2, alBorde)));
    cierra = max(1.0 - smoothstep(0.2, 2.8, alBorde), step(min(min(p.x, p.y), min(uLado - p.x, uLado - p.y)), 0.35));
  }
  if (sombra < 0.01) { gl_FragColor = vec4(0.0); return; }
  float borde = sombra * (1.0 - sombra) * 4.0;
  float densa = clamp(sombra + (fino.r - 0.5) * 0.7 * borde, 0.0, 1.0);
  float adentro = smoothstep(0.6, 0.95, sombra);

  float humo = smoothstep(0.3, 0.72, lento.r * 0.55 + fino.r * 0.45);
  float pliegue = smoothstep(0.42, 0.62, fino.b) * humo;
  vec3 color = mix(vec3(0.010, 0.010, 0.022), vec3(0.062, 0.052, 0.098), humo) + vec3(0.040, 0.034, 0.052) * pliegue;

  // Vetas: finas, oscuras de sangre, y laten por zonas.
  float veta = smoothstep(0.86, 0.985, fino.g) * smoothstep(0.35, 0.65, lento.b);
  color += vec3(0.150, 0.022, 0.040) * veta * (0.55 + 0.45 * sin(uReloj * 0.9 + lento.r * 18.0)) * adentro;

  // Una cara cada tanto, siempre en otro lugar.
  vec2 celda = floor(p / 8.0);
  float turno = uReloj * 0.045 + suerte(celda) * 7.0;
  float quien = suerte(celda + floor(turno) * 3.7);
  if (quien > 0.62) {
    vec2 q = (p - celda * 8.0 - 2.0 - 2.0 * vec2(suerte(celda + quien), suerte(celda - quien))) / (1.9 + quien) + (fino.rb - 0.5) * 0.13;
    if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
      float cara = texture2D(uCaras, vec2(q.x, 1.0 - q.y)).r - 0.5;
      color += cara * vec3(0.150, 0.140, 0.190) * pow(sin(fract(turno) * 3.14159), 2.0) * adentro;
    }
  }
  float alfa = mix(densa * 0.975, 1.0, cierra);
  gl_FragColor = vec4(max(color, 0.0) * alfa, alfa);
}`;

/** Devuelve el objeto que pinta la oscuridad, o null si esta PC no tiene placa que la calcule. `margen`: casillas que sigue por fuera del mapa. */
export function crearTiniebla(escena, lado, casilla, margen = 0) {
  if (escena.renderer.type !== Phaser.WEBGL) return null;
  prepararTexturas(escena.textures);
  return escena.add.shader({
    name: 'Tiniebla', fragmentSource: HUMO,
    initialUniforms: { uManto: 0, uRuido: 1, uCaras: 2, uLado: lado, uMargen: margen },
    setupUniforms: (poner) => poner('uReloj', escena.game.loop.getDuration() % 7200),
  }, -margen * casilla, -margen * casilla, (lado + margen * 2) * casilla, (lado + margen * 2) * casilla, ['manto', 'ruido', 'caras']).setOrigin(0);
}

export function prepararTexturas(texturas) {
  if (texturas.exists('ruido')) return;
  const ruido = texturas.createCanvas('ruido', N, N);
  const ctx = ruido.getContext();
  const imagen = ctx.createImageData(N, N);
  const [humo, vetas, otro] = [capas(1, 4), capas(2, 4, true), capas(3, 5)];
  for (let i = 0; i < N * N; i++) imagen.data.set([humo[i], vetas[i], otro[i], 255], i * 4);
  ctx.putImageData(imagen, 0, 0);
  ruido.refresh();
  ruido.setWrap(Phaser.Textures.WrapMode.REPEAT);
  dibujarCara(texturas.createCanvas('caras', 128, 128));
}

/** Ruido de varias escalas sumadas, estirado para que use todo el rango. Con `filo`, en vez de manchas quedan líneas. */
function capas(semilla, cuantas, filo = false) {
  const suma = new Float32Array(N * N);
  for (let k = 0; k < cuantas; k++) {
    const celdas = 4 * 2 ** k;
    const dado = { rng: semilla * 97 + k };
    const grilla = Float32Array.from({ length: celdas * celdas }, () => azar(dado));
    const en = (x, y) => grilla[(y % celdas) * celdas + (x % celdas)];
    for (let i = 0; i < N * N; i++) {
      const [x, y] = [((i % N) / N) * celdas, (Math.floor(i / N) / N) * celdas];
      const [cx, cy] = [Math.floor(x), Math.floor(y)];
      const [u, v] = [suave(x - cx), suave(y - cy)];
      const n = (en(cx, cy) * (1 - u) + en(cx + 1, cy) * u) * (1 - v) + (en(cx, cy + 1) * (1 - u) + en(cx + 1, cy + 1) * u) * v;
      suma[i] += n / 2 ** k;
    }
  }
  if (filo) {
    const medio = suma.reduce((a, b) => a + b, 0) / suma.length;
    for (let i = 0; i < suma.length; i++) suma[i] = -Math.abs(suma[i] - medio);
  }
  let [menor, mayor] = [Infinity, -Infinity];
  for (const n of suma) [menor, mayor] = [Math.min(menor, n), Math.max(mayor, n)];
  return suma.map((n) => ((n - menor) / (mayor - menor)) * 255);
}
const suave = (t) => t * t * (3 - 2 * t);

/** Una cara que grita, en grises: el gris medio no se ve, lo claro aclara el humo y lo oscuro lo hunde. */
function dibujarCara(lienzo) {
  const g = lienzo.getContext();
  const mancha = (x, y, rx, ry, tono, alfa) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const d = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    d.addColorStop(0, `rgba(${tono},${tono},${tono},${alfa})`);
    d.addColorStop(0.55, `rgba(${tono},${tono},${tono},${alfa * 0.8})`);
    d.addColorStop(1, `rgba(${tono},${tono},${tono},0)`);
    g.fillStyle = d;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  g.fillStyle = 'rgb(128,128,128)';
  g.fillRect(0, 0, 128, 128);
  mancha(64, 52, 42, 48, 235, 0.75);
  mancha(64, 88, 27, 36, 220, 0.7);
  for (const l of [-1, 1]) {
    mancha(64 + l * 17, 50, 13, 16, 0, 1);
    mancha(64 + l * 25, 78, 8, 20, 60, 0.6); // mejillas hundidas
  }
  mancha(64, 68, 6, 9, 20, 0.8);
  mancha(64, 95, 12, 22, 0, 1);
  lienzo.refresh();
}
