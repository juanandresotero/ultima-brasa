// La luz del sol, uno de los poderes de dios: un haz que baja del cielo y choca contra el piso. Primero un hilo; al tocar, el golpe, y ahí se abre.
// Donde pega no queda un círculo: queda la mancha del haz, despareja, con el borde ardiendo. La oscuridad se perfora con la misma forma (oscuridad.js).
// Lo calcula la placa de video en un solo dibujo que suma luz. El radio de las reglas no cambia: la mancha va un poco por dentro y un poco por fuera.
import { CASILLA as T, medio } from './base.js';
import { prepararTexturas } from './tiniebla.js';

const CAE = 0.28; // segundos que tarda el hilo en llegar al piso
const ABRE = 0.5; // los que tarda en abrirse
const CIERRA = 0.9; // y en cerrarse, al final
const INCLINA = 0.16; // cuánto se corre hacia un costado por cada casilla que sube
const ARRIBA = 19; // casillas de haz que se dibujan hacia el cielo
const PUNTOS = 48;
// La mancha: tres ondas sumadas. Las mismas cuentas están en el dibujo de abajo (silueta).
const ONDAS = [[0.15, 2, 1], [0.1, 3, 1.7], [0.06, 5, 2.9]];

const silueta = (angulo, semilla) => ONDAS.reduce((s, [cuanto, veces, corre]) => s + cuanto * Math.sin(angulo * veces + semilla * corre), 1);
export const semillaDe = (z) => (z.x * 0.73 + z.y * 1.31 + z.desde * 0.37) % 6.28;

/** El borde de la mancha, en casillas. */
export const contorno = (x, y, radio, semilla) => Array.from({ length: PUNTOS }, (_, i) => {
  const a = (i / PUNTOS) * Math.PI * 2;
  const r = radio * silueta(a, semilla);
  return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
});

/** Qué tan abierto está el haz, de 0 a 1 (se pasa apenas al abrirse, como algo que golpea). */
export function apertura({ desde, hasta }, tiempo) {
  const k = Math.min(1, Math.max(0, (tiempo - desde - CAE) / ABRE));
  const abre = k ? 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 : 0;
  return Math.max(0, abre) * Math.min(1, Math.max(0, (hasta - tiempo) / CIERRA)) ** 0.7;
}

/** El agujero que el haz le hace a la oscuridad: su borde, y el tamaño con el que hay que pintarlo. */
export const huecoDelSol = (z, tiempo) => { const abre = apertura(z, tiempo); return abre < 0.02 ? null : contorno(z.x, z.y, z.radio * abre, semillaDe(z)); };

/** La mancha, para los dibujos que calcula la placa. */
export const SILUETA = 'float silueta(float a) { return 1.0 + 0.15 * sin(a * 2.0 + uSemilla) + 0.10 * sin(a * 3.0 + uSemilla * 1.7) + 0.06 * sin(a * 5.0 + uSemilla * 2.9); }';

const HAZ = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uRuido;
uniform vec3 uCaja;    // casillas que abarca: a cada lado, abajo y arriba
uniform vec2 uLados;   // hasta dónde llega la mancha a izquierda y derecha
uniform float uRadio;
uniform float uSemilla;
uniform float uReloj;
uniform float uAbre;
uniform float uHilo;
uniform float uBaja;   // hasta dónde bajó el hilo
uniform float uGolpe;
uniform vec2 uOnda;    // dónde va la onda del golpe, y su fuerza
varying vec2 outTexCoord;

const vec3 BLANCO = vec3(1.0, 0.97, 0.86);
const vec3 ORO = vec3(1.0, 0.76, 0.34);
const vec3 FUEGO = vec3(1.0, 0.40, 0.09);

float suerte(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract(p.x * p.y * 7.31); }
${SILUETA}

void main ()
{
  vec2 q = vec2((outTexCoord.x * 2.0 - 1.0) * uCaja.x, outTexCoord.y * (uCaja.y + uCaja.z) - uCaja.y); // en casillas, con el golpe en 0,0 y el cielo para arriba
  float lejos = length(q);
  float a = atan(-q.y, q.x);
  float forma = silueta(a);
  vec3 grueso = texture2D(uRuido, q / 11.0 + uReloj * vec2(0.012, 0.02)).rgb;
  vec3 fino = texture2D(uRuido, q / 5.0 + (grueso.rb - 0.5) * 0.35 - uReloj * vec2(0.03, 0.017)).rgb;
  vec3 luz = vec3(0.0);

  if (uAbre > 0.01) {
    float d = lejos / (uRadio * forma * uAbre) + (fino.r - 0.5) * 0.13;
    float dentro = 1.0 - smoothstep(0.90, 1.02, d);
    // El piso: blanco de tan caliente en el medio, oro hacia el borde, y la luz que tiembla como en el fondo del agua.
    float agua = smoothstep(0.62, 0.98, fino.g) * 0.7 + smoothstep(0.7, 1.0, grueso.g) * 0.5;
    luz += dentro * (ORO * (0.13 + 0.12 * grueso.r) + BLANCO * 0.17 * pow(max(0.0, 1.0 - d), 1.6) + mix(ORO, BLANCO, 0.4) * agua * 0.24);
    // El borde arde, más en unas partes que en otras.
    float borde = exp(-pow((d - 0.985) * 15.0, 2.0));
    luz += borde * mix(FUEGO, BLANCO, 0.25 + 0.5 * grueso.b) * (0.55 + 0.9 * grueso.r) + exp(-pow((d - 1.05) * 8.0, 2.0)) * FUEGO * 0.35;
    // Lo que se derrama afuera: resplandor y rayos rasantes.
    float rasante = texture2D(uRuido, vec2(a * 0.95, uReloj * 0.03 + uSemilla)).r;
    luz += (1.0 - dentro) * exp(-max(0.0, d - 1.0) * 3.4) * mix(FUEGO, ORO, 0.35) * (0.10 + 0.5 * smoothstep(0.42, 0.85, rasante));

    // El haz: la misma mancha, corrida hacia el cielo. Hecho de láminas de luz verticales que se mueven despacio.
    float x = q.x - ${INCLINA} * max(q.y, 0.0);
    float u = abs(x) / ((x > 0.0 ? uLados.y : uLados.x) * uRadio * uAbre);
    float laminas = texture2D(uRuido, vec2(x * 0.055 + uSemilla, uReloj * 0.012)).r * 0.6 + texture2D(uRuido, vec2(x * 0.17 - uReloj * 0.01, 0.3 + uReloj * 0.02)).b * 0.6;
    laminas = smoothstep(0.38, 0.92, laminas);
    float cuerpo = 1.0 - smoothstep(0.62, 1.0, u + (grueso.b - 0.5) * 0.12);
    float nace = smoothstep(-0.35, 1.25, q.y / (uRadio * uAbre)); // recién sobre el piso es aire: así se ve a quién quema
    float cielo = 1.0 - smoothstep(uCaja.z * 0.35, uCaja.z * 0.98, q.y);
    vec3 columna = mix(ORO, BLANCO, clamp(laminas * 0.8 + exp(-u * u * 7.0) * 0.6, 0.0, 1.0));
    luz += columna * cuerpo * nace * cielo * (0.06 + 0.40 * laminas + 0.12 * exp(-u * u * 7.0));
    luz += ORO * exp(-pow((u - 0.93) * 10.0, 2.0)) * nace * cielo * 0.20;
    // Motas encendidas que suben por adentro.
    vec2 p = vec2(x * 1.7, q.y * 1.1 - uReloj * 1.5);
    vec2 celda = floor(p);
    vec2 en = fract(p) - 0.5 - (vec2(suerte(celda), suerte(celda + 7.7)) - 0.5) * 0.7;
    luz += BLANCO * step(0.72, suerte(celda + 3.1)) * smoothstep(0.13, 0.0, length(en * vec2(1.0, 1.5))) * (1.0 - smoothstep(0.7, 0.95, u)) * cielo * smoothstep(-0.8, 0.0, q.y / uRadio) * 0.9;
  }

  // El hilo que baja primero, y el que queda en el corazón del haz.
  float hx = q.x - ${INCLINA} * max(q.y, 0.0);
  luz += (BLANCO * exp(-abs(hx) * 9.0) + ORO * exp(-abs(hx) * 2.4) * 0.45) * uHilo * smoothstep(uBaja - 0.1, uBaja + 2.2 * step(0.0, uBaja) + 0.5, q.y) * (1.0 - smoothstep(uCaja.z * 0.6, uCaja.z, q.y));
  // El golpe: todo blanco un instante, y una onda despareja que se abre.
  luz += mix(ORO, BLANCO, uGolpe) * exp(-lejos / (uRadio * 0.75)) * uGolpe * 1.5;
  luz += mix(FUEGO, BLANCO, 0.45) * exp(-pow((lejos / forma - uOnda.x) * 2.3, 2.0)) * uOnda.y * (0.6 + 0.7 * grueso.r);

  float orilla = smoothstep(0.0, 0.10, outTexCoord.x) * smoothstep(0.0, 0.10, 1.0 - outTexCoord.x) * smoothstep(0.0, 0.06, outTexCoord.y); // que no se vea dónde termina el dibujo
  gl_FragColor = vec4(min(luz, vec3(1.0)) * orilla, 0.0);
}`;

/** Un haz para una zona. `avanzar` lo deja como va en ese momento; `destruir` lo saca. */
export function crearHaz(escena, z) {
  prepararTexturas(escena.textures);
  const semilla = semillaDe(z);
  const borde = contorno(0, 0, 1, semilla).map((p) => p.x);
  const caja = [z.radio * 2.1 + ARRIBA * INCLINA, z.radio * 2.1, ARRIBA];
  const alto = caja[1] + caja[2];
  let tiempo = z.desde;
  const haz = escena.add.shader({
    name: 'HazDelSol', fragmentSource: HAZ,
    initialUniforms: { uRuido: 0, uCaja: caja, uLados: [-Math.min(...borde), Math.max(...borde)], uRadio: z.radio, uSemilla: semilla },
    setupUniforms: (poner) => {
      const edad = tiempo - z.desde;
      const pego = edad - CAE;
      poner('uReloj', tiempo % 600);
      poner('uAbre', apertura(z, tiempo));
      poner('uBaja', pego < 0 ? ARRIBA * (1 - edad / CAE) ** 2 : -0.2);
      poner('uHilo', pego < 0 ? 1 : Math.max(0.12, 1 - pego * 2.5) * Math.min(1, Math.max(0, z.hasta - tiempo) / 0.3));
      poner('uGolpe', pego < 0 ? 0 : Math.exp(-pego * 5));
      poner('uOnda', pego < 0 ? [0, 0] : [z.radio * (0.3 + 1.7 * (1 - Math.exp(-pego * 3))), Math.exp(-pego * 3.2)]);
    },
  }, medio(z.x), medio(z.y) + (caja[1] - alto / 2) * T, caja[0] * 2 * T, alto * T, ['ruido']).setBlendMode(Phaser.BlendModes.ADD).setDepth(7.03);
  return { avanzar: (t) => { tiempo = t; }, destruir: () => haz.destroy() };
}
