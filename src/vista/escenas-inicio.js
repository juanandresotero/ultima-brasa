// Las cuatro primeras escenas de la historia, con dibujos pintados: el sol que se apaga, la carta, las hogueras y el Núcleo.
// Cada una funde sus cuadros por partes y mueve lo que está vivo. Medidas sobre un cuadro de 1344 x 756; los dibujos se arman
// con `docs/guiones/recorta-historia.py`. Cómo funcionan por dentro: `escena-pintada.js`.
import { azar, fuego } from './escena-piezas.js';
import { brillo, humea, pico, pintada, saltan, suben, tramo } from './escena-pintada.js';
import { AMBAR, ojosEnLoNegro, ROJO } from './ojos-tinieblas.js';

const { sin, cos, abs, max, min, PI, exp } = Math;
const CUADRO = [1344, 756];
const mezcla = (a, b, k) => a + (b - a) * k;

// ---------- El sol se queda sin fuego ----------
const SOL = [671, 252];
const EJE = [1022.5, 351.2]; // el de las aspas del molino
const VENTANAS = [13.6, 14.6, 15.4, 17.4]; // cuándo se apaga cada casa
/** Lo que llevan giradas las aspas: van parejas y se frenan a medida que falta el sol. */
const aspas = (t) => { const v = 0.55, frena = 4, para = 11, k = min(1, max(0, (t - frena) / (para - frena))); return v * (min(t, frena) + (para - frena) * (k - k * k / 2)); };

export const PINTURA_SOL = pintada({
  cuadro: CUADRO, fotos: ['historia-sol-1', 'historia-sol-2', 'historia-sol-3', 'historia-aspas'],
  camara: (t) => ({ y: 344, cerca: 1.02 + 0.05 * tramo(t, 0, 18) }),
  fragmento: `
uniform vec4 paso;     // el sol se hace brasa, hasta dónde llegó lo rojo, el sol se hace carbón, hasta dónde llegó la noche
uniform vec4 ventanas; // las de cada casa
uniform vec3 fuego;    // cuánto arden las grietas, la chispa del final, giro de las aspas
void main() {
  vec2 p = vista.xy + v * vista.zw, sol = vec2(671., 252.);
  vec2 q = p;
  float copa = zona(p, vec2(170., 130.), vec2(250., 180.)) + zona(p, vec2(1200., 130.), vec2(230., 180.));
  q += vec2(sin(t * .9 + p.y * .012 + p.x * .008), cos(t * .7 + p.x * .013)) * vec2(4.2, 2.8) * copa;
  q.x += sin(t * 1.6 + p.x * .02) * 5. * smoothstep(620., 756., p.y) * (1. - caja(p, vec2(400., 560.), vec2(880., 800.), 40.));
  float humo = zona(p, vec2(350., 352.), vec2(24., 36.)) + zona(p, vec2(498., 372.), vec2(18., 28.)) + zona(p, vec2(589., 393.), vec2(16., 26.)) + zona(p, vec2(785., 394.), vec2(20., 32.));
  q.x += sin(p.y * .13 + t * 2.2) * 4. * humo;
  float d = length(p - sol), n = ruido(p * .06) * .6 + ruido(p * .15) * .4;
  q.x += sin(t * .16) * 9. * caja(p, vec2(330., 30.), vec2(1010., 200.), 40.) * smoothstep(70., 130., d); // nubes
  vec4 a = leer(uno, q), b = leer(dos, q), c = leer(tres, q);
  float disco = 1. - smoothstep(66., 74., d), ola = d + (ruido(p * .011 + 3.) - .5) * 260. + (ruido(p * .03) - .5) * 60.;
  float m1 = mix(1. - smoothstep(paso.y - 420., paso.y, ola), smoothstep(n - .12, n + .12, paso.x * 1.3 - .13), disco);
  float m2 = mix(1. - smoothstep(paso.w - 420., paso.w, ola), smoothstep(n - .12, n + .12, paso.z * 1.3 - .13), disco);

  // Las aspas, encima de cada cuadro.
  vec2 o = p - vec2(1022.5, 351.2);
  if (dot(o, o) < 9600.) {
    vec2 g = vec2(o.x * cos(fuego.z) + o.y * sin(fuego.z), o.y * cos(fuego.z) - o.x * sin(fuego.z)) + 100.;
    vec4 x1 = texture2D(cuatro, g / vec2(600., 200.)), x2 = texture2D(cuatro, (g + vec2(200., 0.)) / vec2(600., 200.)), x3 = texture2D(cuatro, (g + vec2(400., 0.)) / vec2(600., 200.));
    a.rgb = mix(a.rgb, x1.rgb, x1.a); b.rgb = mix(b.rgb, x2.rgb, x2.a); c.rgb = mix(c.rgb, x3.rgb, x3.a);
  }
  // De día: rayos que giran despacio. En brasa: las grietas laten.
  float ang = atan(p.y - sol.y, p.x - sol.x);
  float rayo = pow(.5 + .5 * sin(ang * 9. + t * .22), 3.) + pow(.5 + .5 * sin(ang * 14. - t * .15), 4.);
  a.rgb += vec3(1., .82, .45) * rayo * .13 * exp(-d / 260.) * (1. - disco) * step(p.y, 470.);
  float grieta = smoothstep(.18, .5, b.r - b.b) * smoothstep(125., 70., d);
  b.rgb *= 1. + grieta * (fuego.x - 1.);
  vec3 col = mix(mix(a.rgb, b.rgb, m1), c.rgb, m2);
  col += vec3(1., .42, .12) * fuego.y * (grieta * disco * .9 + exp(-d / 130.) * .22);
  // Las ventanas siguen prendidas un rato más que el cielo, y se apagan casa por casa.
  float w = caja(p, vec2(285., 395.), vec2(466., 562.), 3.) * ventanas.x + caja(p, vec2(470., 400.), vec2(568., 515.), 3.) * ventanas.y + caja(p, vec2(572., 420.), vec2(655., 512.), 3.) * ventanas.z + caja(p, vec2(668., 425.), vec2(836., 562.), 3.) * ventanas.w;
  col = mix(col, b.rgb * (.94 + .06 * sin(t * 7. + p.x)), w * m2 * smoothstep(.5, .68, b.g) * smoothstep(.15, .3, b.r - b.b));
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) {
    const chispa = pico(t, 16, 0.25, 1.3) * (0.75 + 0.25 * sin(t * 31));
    dar('paso', tramo(t, 3, 5.6), tramo(t, 3.6, 9) * 1560, tramo(t, 10.3, 13), tramo(t, 10.8, 15.6) * 1560);
    dar('ventanas', ...VENTANAS.map((v) => 1 - tramo(t, v, v + 0.25) + pico(t, v + 0.4, 0.05, 0.12) * 0.5));
    dar('fuego', 1 + 0.35 * sin(t * 2.3) + 0.12 * sin(t * 7.1), chispa, aspas(t));
  },
  encima(c, t) {
    const dia = 1 - tramo(t, 3, 5.5), noche = tramo(t, 11, 15.6);
    brillo(c, ...SOL, 190 + sin(t * 1.7) * 10, '255,236,170', 0.16 * dia);
    suben(c, SOL[0], SOL[1] - 20, 120, t, 16, tramo(t, 4.5, 6) * (1 - tramo(t, 11, 13)) + pico(t, 16, 0.2, 1.4));
    // Las hojas se caen cuando llega la noche, y la ceniza del sol no para de bajar.
    for (let i = 0; i < 46; i++) {
      const v = t - 12 - azar(i) * 3.2, izq = i % 2;
      if (v < 0 || v > 5) continue;
      const x = (izq ? 30 + azar(i + 50) * 330 : 1010 + azar(i + 50) * 320) + sin(v * 2 + i) * 26 + v * 10, y = 40 + azar(i + 90) * 230 + v * 92;
      c.save(); c.globalAlpha = min(1, v * 4) * (1 - tramo(v, 3.6, 5)); c.translate(x, y); c.rotate(sin(v * 3 + i) * 1.4); c.scale(1, abs(cos(v * 3.6 + i)) * 0.8 + 0.2);
      c.fillStyle = ['#8a5a2a', '#6d4a26', '#74602c'][i % 3]; c.beginPath(); c.ellipse(0, 0, 7, 3.6, 0, 0, 7); c.fill(); c.restore();
    }
    for (let i = 0; i < 34; i++) {
      const k = (t * 0.06 + i / 34) % 1, a = tramo(t, 7, 10) * sin(k * PI) * 0.55;
      if (a > 0.02) { c.fillStyle = `rgba(${mezcla(190, 96, noche)},${mezcla(150, 104, noche)},${mezcla(140, 124, noche)},${a})`; c.beginPath(); c.arc(azar(i) * 1344 + sin(t * 0.7 + i) * 24, k * 800, 1.6 + azar(i + 5) * 1.6, 0, 7); c.fill(); }
    }
    ojosEnLoNegro(c, t, null, OJOS_SOL);
  },
});
const OJOS_SOL = [[222, 508, 13, AMBAR, 17], [906, 474, 9, ROJO, 17.6], [1142, 512, 14, ROJO, 18], [62, 470, 9, ROJO, 18.4], [602, 545, 7, AMBAR, 18.7], [1250, 455, 9, AMBAR, 19], [262, 362, 7, ROJO, 19.2], [880, 415, 6, ROJO, 19.5]];

// ---------- La carta ----------
const LLEGA = 4.5, LEE = 8.6, NOCHE = 12.6, SALEN = 14;
// En `historia-piezas.webp`: [x, y, ancho, alto].
const RECORTE = { corre: [0, 0, 522, 224], heroe: [0, 228, 88, 170], zorra: [94, 228, 134, 144] };
// El camino que baja del cerro: [x, y, tamaño]. Ascua lo hace corriendo hasta la puerta; después lo hacen de vuelta los dos.
const CAMINO = [[395, 486, 0.12], [325, 512, 0.32], [272, 552, 0.58], [330, 606, 0.86], [470, 638, 1], [585, 652, 1]];
function enCamino(k) {
  const v = min(0.9999, max(0, k)) * (CAMINO.length - 1), i = Math.floor(v), f = v - i;
  const P = [CAMINO[max(0, i - 1)], CAMINO[i], CAMINO[i + 1], CAMINO[min(CAMINO.length - 1, i + 2)]];
  return [0, 1, 2].map((j) => { const [a, b, c, d] = P.map((x) => x[j]); return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3); });
}
/** Un recorte apoyado en (x, y), con su sombra. */
function parado(c, hoja, [sx, sy, w, h], x, y, tam, { lado = 1, gira = 0, alfa = 1 } = {}) {
  c.save(); c.globalAlpha = alfa; c.translate(x, y); c.rotate(gira); c.scale(tam * lado, tam); c.drawImage(hoja, sx, sy, w, h, -w / 2, -h, w, h); c.restore();
}
/** Ascua al galope: el recorte se dibuja en tajadas que se juntan y se estiran, con el lomo que sube y baja. */
function galope(c, hoja, x, y, tam, lado, fase) {
  const [, , w, h] = RECORTE.corre, N = 29, junta = 0.5 + 0.5 * sin(fase), ancho = w / N, salto = max(0, sin(fase + 2.2)) * 26;
  c.save(); c.fillStyle = 'rgba(20,10,20,.3)'; c.beginPath(); c.ellipse(x, y, w * 0.32 * tam, 9 * tam, 0, 0, 7); c.fill();
  c.translate(x, y - salto * tam); c.scale(tam * lado, tam); c.rotate(sin(fase + 0.6) * 0.07);
  const k = 1 - 0.2 * junta;
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N - 0.5, sube = cos(u * PI) * 20 * junta + sin(fase - u * 5) * 5 * (u < -0.2 ? 1.8 : 0.6); c.drawImage(hoja, i * ancho, 0, ancho, h, (u - 0.5 / N) * w * k, -h - sube, ancho * k + 0.8, h); }
  c.restore();
}

export const PINTURA_CARTA = pintada({
  cuadro: CUADRO, fotos: ['historia-carta-1', 'historia-carta-2', 'historia-carta-3', 'historia-carta-4'], piezas: 'historia-piezas',
  camara: (t) => ({ y: 490, cerca: 1.02 + 0.09 * tramo(t, 1, 9) - 0.07 * tramo(t, 12.4, 17) }),
  fragmento: `
uniform vec4 cambio; // cae la tarde, puerta abierta, están los dos en la puerta, lee
uniform vec4 noche;  // la noche, los dos ya salieron, golpe de luz de la puerta, -
void main() {
  vec2 p = vista.xy + v * vista.zw;
  vec2 q = p;
  q += vec2(sin(t * .9 + p.y * .014 + p.x * .01), cos(t * .7 + p.x * .013)) * vec2(3.8, 2.6) * (zona(p, vec2(1090., 90.), vec2(200., 130.)) + zona(p, vec2(645., 310.), vec2(60., 55.)) * .6 + zona(p, vec2(50., 365.), vec2(50., 50.)) * .6);
  q.x += sin(t * 1.6 + p.x * .02) * 4. * smoothstep(650., 756., p.y) * (1. - caja(p, vec2(540., 600.), vec2(900., 800.), 40.));
  q.x += sin(p.y * .10 + t * 2.) * 5. * zona(p, vec2(1105., 98.), vec2(62., 58.));
  q.x += sin(t * .13) * 8. * caja(p, vec2(-60., 20.), vec2(640., 250.), 50.);
  vec4 a = leer(uno, q);
  // Con los dos en la puerta: respiran, y la cola de Ascua arde.
  vec2 h = q;
  float cola2 = zona(p, vec2(522., 548.), vec2(48., 62.)), cola3 = zona(p, vec2(526., 545.), vec2(48., 70.));
  float heroe = zona(p, vec2(765., 500.), vec2(80., 120.));
  h.y += sin(t * 2.) * 1.6 * heroe * smoothstep(630., 520., p.y);
  h += gira(p, vec2(765., 500.), sin(t * 1.1) * .025) * zona(p, vec2(765., 445.), vec2(60., 52.));
  h.y += sin(t * 2.6 + 1.) * 1.2 * zona(p, vec2(620., 540.), vec2(48., 60.));
  vec2 lengua = vec2(sin(p.y * .11 + t * 8.) * 5. + sin(p.y * .2 + t * 13.) * 2., sin(p.x * .1 + t * 9.) * 3.);
  float altoLlama = smoothstep(610., 500., p.y);
  vec4 b = leer(dos, h + lengua * cola2 * altoLlama), c = leer(tres, h + lengua * cola3 * altoLlama), d = leer(cuatro, q);
  // La noche del dibujo trae unas matas adelante que antes no estaban: ahí va el pasto de siempre, oscurecido.
  float matas = max(caja(p, vec2(340., 636.), vec2(580., 800.), 14.), caja(p, vec2(1030., 585.), vec2(1312., 800.), 14.));
  d.rgb = mix(d.rgb, leer(dos, q).rgb * vec3(.70, .84, .93), matas);
  // Las estrellas titilan.
  float cielo = smoothstep(350., 300., p.y) * smoothstep(690., 640., p.x);
  d.rgb *= 1. + cielo * smoothstep(.3, .5, d.r) * (.5 + .7 * sin(t * 2.4 + azar(floor(p / 14.)) * 40.));

  float puerta = caja(p, vec2(766., 366.), vec2(899., 602.), 3.);
  float ellos = max(caja(p, vec2(484., 462.), vec2(700., 668.), 10.), caja(p, vec2(682., 395.), vec2(872., 660.), 8.));
  vec3 fondo = mix(a.rgb, mix(b.rgb, a.rgb * vec3(0.81, 0.7, 0.65), ellos), cambio.x);
  fondo = mix(fondo, d.rgb * vec3(1.08, 1.02, .95), cambio.y * puerta);
  fondo = mix(fondo, b.rgb, max(cambio.z * ellos, cambio.z * puerta));
  // Al que lee lo saca del tercer cuadro, que abajo tiene piedras de más: ahí queda el segundo.
  float limpio = max(1. - smoothstep(572., 604., p.y), caja(p, vec2(494., 540.), vec2(846., 648.), 8.));
  fondo = mix(fondo, c.rgb, cambio.w * limpio);
  // Se hace de noche; los dos dejan la puerta un poco antes de que termine.
  vec3 col = mix(fondo, d.rgb, max(noche.x, noche.y * ellos));
  col *= 1. + (.05 * sin(t * 6.3) + .04 * sin(t * 9.7)) * (zona(p, vec2(1090., 430.), vec2(62., 72.)) + zona(p, vec2(918., 420.), vec2(40., 50.)));
  col += vec3(1., .62, .22) * noche.z * exp(-dot(p - vec2(850., 500.), p - vec2(850., 500.)) / 42000.);
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) {
    dar('cambio', tramo(t, 1, 5.5), tramo(t, 3.5, 3.8), tramo(t, LLEGA, LLEGA + 0.3), tramo(t, LEE, LEE + 0.45));
    dar('noche', tramo(t, NOCHE, NOCHE + 2.6), tramo(t, SALEN - 0.4, SALEN + 0.1), pico(t, 3.8, 0.35, 1.6) * 0.5 + 0.05 * sin(t * 5) * tramo(t, 4, 5), 0);
  },
  encima(c, t, hoja) {
    if (t > 0.5 && t < LLEGA + 0.3) { // Ascua llega corriendo
      const k = tramo(t, 0.2, LLEGA + 0.25), [x, y, tam] = enCamino(k), [x2] = enCamino(k + 0.01), s = tam * 0.5;
      c.globalAlpha = min(1, (t - 0.5) * 3) * (1 - tramo(t, LLEGA, LLEGA + 0.3));
      brillo(c, x, y - 60 * tam, 190 * tam, '255,150,60', 0.3);
      galope(c, hoja, x, y, s, x2 < x ? -1 : 1, t * 15);
      c.globalAlpha = 1;
      suben(c, x - (x2 < x ? -1 : 1) * 200 * s, y - 150 * s, 90 * s, t * 1.8, 8, 0.9);
    }
    const juntos = tramo(t, LLEGA, LLEGA + 0.4) * (1 - tramo(t, SALEN - 0.4, SALEN));
    brillo(c, 525, 560, 170, '255,150,60', juntos * (0.22 + sin(t * 9) * 0.03 + sin(t * 5.3) * 0.03));
    suben(c, 525, 520, 44, t, 9, juntos);
    // La carta: un destello cuando la agarra, y la luz del papel mientras lee.
    brillo(c, 690, 545, 90, '255,240,200', pico(t, LLEGA + 1.6, 0.4, 0.9) * 0.6);
    brillo(c, 738, 530, 120, '255,236,190', pico(t, LEE + 0.4, 0.4, 0.8) * 0.7 + 0.08 * tramo(t, LEE, LEE + 1) * juntos);
    for (let i = 0; i < 3; i++) { const v = t - LEE - 1.6; if (v > 0 && v < 1.1) { c.save(); c.strokeStyle = `rgba(255,244,214,${1 - v / 1.1})`; c.lineWidth = 4; c.lineCap = 'round'; const a = -PI / 2 + (i - 1) * 0.45, r = 72 + v * 14; c.beginPath(); c.moveTo(765 + cos(a) * r, 448 + sin(a) * r); c.lineTo(765 + cos(a) * (r + 20), 448 + sin(a) * (r + 20)); c.stroke(); c.restore(); } }
    if (t > SALEN - 0.3) { // y salen esa misma noche
      const k = tramo(t, SALEN, SALEN + 9) * 0.98, sale = tramo(t, SALEN - 0.3, SALEN + 0.2);
      for (const [cual, atras, corre, paso] of [['heroe', 0, 0, 6.4], ['zorra', 0.09, 104, 9]]) {
        const v = 0.93 - k + atras, [x, y, tam] = enCamino(v), [x2] = enCamino(v - 0.01), dx = corre * tam * (1 - tramo(k, 0.35, 0.7) * 0.55);
        const alfa = sale * tramo(v, 0.02, 0.1), anda = t * paso;
        if (cual === 'zorra') brillo(c, x + dx + 40 * tam, y - 70 * tam, 170 * tam, '255,150,60', 0.4 * alfa);
        parado(c, hoja, RECORTE[cual], x + dx, y - abs(sin(anda)) * 6 * tam, tam * 1.25, { lado: x2 > x + 0.2 ? -1 : 1, gira: sin(anda) * 0.035, alfa });
        if (cual === 'zorra') suben(c, x + dx + 45 * tam * (x2 > x + 0.2 ? -1 : 1), y - 120 * tam, 40 * tam, t, 7, alfa);
      }
    }
  },
});

// ---------- Las hogueras, una por una ----------
// [x, base del fuego, medio ancho, alto, cuándo se apaga], de la más lejana a la más cercana.
const HOGUERAS = [[776, 326, 11, 22, 2.4], [893, 346, 16, 32, 4], [667, 382, 26, 58, 5.6], [1008, 456, 42, 100, 7.4], [499, 590, 92, 240, 9.6]];
/** Cuánto arde: de 1 a 0. La última pelea: parpadea, se recupera un momento y se va. */
const arde = (i, t) => { const e = HOGUERAS[i][4], ultima = i === 4; return max(0, 1 - tramo(t, e, e + (ultima ? 2.6 : 0.8)) + (ultima ? pico(t, e + 1.7, 0.3, 0.7) * 0.4 : 0) - (ultima ? pico(t, e - 0.5, 0.15, 0.4) * 0.35 : 0)); };

export const PINTURA_HOGUERAS = pintada({
  cuadro: CUADRO, fotos: ['historia-hogueras-1', 'historia-hogueras-2'],
  camara: (t) => ({ y: 484, cerca: 1.02 + 0.07 * tramo(t, 0, 14) }),
  fragmento: `
uniform vec4 viva; uniform float ultima;
float vacio = 0.; // dónde se borra el fuego del dibujo: el que se ve se pinta encima, el mismo de siempre
float alza = 1.; // el piso pegado a los leños está más iluminado que lo de atrás de la llama
float una(vec2 p, vec2 c, vec2 r, vec2 luz, float vive) {
  float w = caja(p, c - vec2(r.x * 1.75, r.y * 1.4), c + vec2(r.x * 1.75, r.y * .02), r.x * .6), k = clamp((c.y - p.y) / r.y, 0., 1.);
  alza = mix(alza, 1. - k, step(.01, w));
  vacio = max(vacio, max(smoothstep(0., .5, w), zona(p, c, vec2(r.x * 1.1, r.x * .5))));
  vec2 d = (p - c) / luz; float cae = min(1., 1.3 * exp(-dot(d, d)));
  return 1. - cae * smoothstep(0., .75, vive);
}
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  q.x += sin(t * 1.5 + p.x * .02) * 5. * smoothstep(600., 756., p.y) * smoothstep(120., 420., abs(p.x - 600.));
  q.x += sin(t * .15) * 10. * smoothstep(270., 200., p.y);
  float falta = una(p, vec2(776., 326.), vec2(11., 22.), vec2(85., 34.), viva.x) * una(p, vec2(893., 346.), vec2(16., 32.), vec2(105., 42.), viva.y);
  falta *= una(p, vec2(667., 382.), vec2(26., 58.), vec2(160., 72.), viva.z) * una(p, vec2(1008., 456.), vec2(42., 100.), vec2(260., 125.), viva.w);
  falta *= una(p, vec2(499., 590.), vec2(92., 240.), vec2(560., 270.), ultima);
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb;
  float brasa = smoothstep(.12, .3, b.r - b.g);
  b += vec3(.5, .12, .02) * brasa * (.5 + .5 * sin(t * 1.8 + p.x * .05));
  float luz = 1. - falta;
  a = mix(a, b * mix(vec3(1.25, 1.15, 1.), vec3(1.9, 1.4, 1.05), alza), vacio);
  vec3 col = mix(b, a * (1. + .05 * sin(t * 9.) + .04 * sin(t * 14.3)), luz);
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) { dar('viva', arde(0, t), arde(1, t), arde(2, t), arde(3, t)); dar('ultima', arde(4, t)); },
  encima(c, t) {
    HOGUERAS.forEach(([x, y, r, alto, e], i) => {
      const v = arde(i, t);
      c.save(); c.beginPath(); c.rect(-900, -900, 3600, 900 + y - r * 0.1); c.ellipse(x, y - r * 0.1, r * 0.95, r * 0.36, 0, 0, Math.PI); c.clip(); // el pie, redondo: nace adentro del ruedo de piedras
      fuego(c, x, y + r * 0.16, alto * 0.95 * v); c.restore();
      humea(c, x, y - r * 0.4, r * 0.95, t + i, (1 - v) * (0.55 + 0.45 * (1 - tramo(t, e + 4, e + 9))));
    });
    ojosEnLoNegro(c, t, null, OJOS_HOGUERAS);
  },
});
// Aparecen alrededor de cada hoguera que se apaga; los de adelante, al final.
const OJOS_HOGUERAS = [[742, 318, 5, ROJO, 3.6], [815, 322, 5, AMBAR, 4], [945, 338, 6, ROJO, 5.2], [860, 362, 6, ROJO, 5.7], [604, 372, 8, AMBAR, 6.8], [735, 392, 8, ROJO, 7.2], [560, 398, 7, ROJO, 7.6], [1104, 432, 13, ROJO, 8.7], [928, 428, 11, AMBAR, 9.2], [1180, 402, 9, ROJO, 9.6], [1226, 500, 17, AMBAR, 10.6],
  [250, 440, 14, ROJO, 12.3], [716, 478, 17, ROJO, 12.8], [118, 512, 20, AMBAR, 13.2], [882, 556, 24, ROJO, 13.7], [360, 408, 9, ROJO, 13.4], [40, 420, 10, ROJO, 14], [1110, 570, 15, ROJO, 14.3]];

// ---------- Queda una sola brasa ----------
/** Cuánta luz da el Núcleo: se prende de un golpe, late, casi se va mientras lo miran, y vuelve. */
const nucleo = (t) => {
  const late = pico(t % 1.9, 0.25, 0.2, 1.2) * 0.1 + sin(t * 0.9) * 0.02;
  return max(0.02, 0.12 + 0.1 * pico(t, 0.5, 0.2, 0.6) + 0.72 * tramo(t, 1.5, 2) + pico(t, 2, 0.4, 1.4) * 0.2 - 0.66 * tramo(t, 6, 8.6) * (1 - tramo(t, 11.2, 11.7)) + pico(t, 11.7, 0.4, 1.8) * 0.28 + late * tramo(t, 1.5, 2));
};
const CRISTALES = [[589, 252], [755, 252], [506, 354], [838, 354], [589, 454], [755, 454]];

export const PINTURA_NUCLEO = pintada({
  cuadro: CUADRO, fotos: ['historia-nucleo-1', 'historia-nucleo-2'],
  camara: (t) => ({ y: 400, cerca: 1.02 + 0.06 * tramo(t, 1, 10) + 0.012 * (pico(t, 2, 0.1, 0.5) + pico(t, 11.7, 0.1, 0.6)) }),
  fragmento: `
uniform float luz;
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  float rama = smoothstep(330., 60., p.y) * smoothstep(150., 330., abs(p.x - 672.));
  q += vec2(sin(t * .8 + p.x * .009), cos(t * .6 + p.x * .012)) * vec2(3.6, 2.4) * rama;
  float k = (432. - p.y) / 170., ancho = mix(66., 42., clamp(k * 1.6, 0., 1.)), w = caja(p, vec2(590., 232.), vec2(754., 436.), 10.) * (1. - smoothstep(-8., 6., abs(p.x - 672.) - ancho));
  float onda = max(0., k) * smoothstep(0., .25, k) * (sin(k * 7. + t * 6.) * 9. + sin(k * 13. + t * 10.5) * 3.5);
  float crece = clamp(luz * 1.15 + .05, .15, 1.1), chica = smoothstep(.92, .8, crece);
  vec2 d = (p - vec2(672., 400.)) * vec2(1., 1.35);
  float m = clamp(luz * 2.35 - length(d) / 520., 0., 1.); m = m * m * (3. - 2. * m);
  vec3 a = leer(uno, q + vec2(w * onda, 0.)).rgb, b = leer(dos, q).rgb;
  // Con poca luz, el fuego del dibujo se saca y va uno más chico encima.
  float taza = zona(p, vec2(672., 420.), vec2(74., 34.));
  a = mix(a, b * vec3(1.8, 1.45, 1.05), max(w, taza) * chica);
  vec3 f = leer(uno, vec2(p.x + onda, 432. - max(0., k) * 170. / crece)).rgb;
  float llama = smoothstep(.6, .85, f.r) * max(smoothstep(.25, .45, f.r - f.b), smoothstep(.72, .86, f.g)) * w * chica * smoothstep(.12, .3, luz);
  b += vec3(.55, .12, .02) * smoothstep(.12, .3, b.r - b.g) * (.4 + .6 * sin(t * 3.3));
  vec3 col = mix(b, a, m) + max(vec3(0.), a - b) * m * (max(0., luz - .84) * 1.1 + .03 * sin(t * 9.));
  col = mix(col, f, llama);
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) { dar('luz', nucleo(t)); },
  encima(c, t) {
    const l = nucleo(t), golpe = pico(t, 2, 0.12, 1) + pico(t, 11.7, 0.12, 1.1);
    brillo(c, 672, 372, 210 + l * 60, '255,176,80', l * 0.26);
    brillo(c, 672, 380, 560, '255,206,120', golpe * 0.4);
    suben(c, 672, 330, 90, t, 22, l);
    saltan(c, 672, 380, t - 2, 14, '#ffc56a', 330); saltan(c, 672, 380, t - 11.7, 18, '#ffd27a', 420);
    CRISTALES.forEach(([x, y], i) => brillo(c, x, y, 46, '255,214,120', l * max(0, 0.25 + 0.3 * sin(t * 1.9 + i * 1.05))));
    if (golpe > 0.02) for (const e of [2, 11.7]) { const v = t - e; if (v > 0 && v < 1.4) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,206,120,${0.3 * (1 - v / 1.4)})`; c.lineWidth = 10 * (1 - v / 1.4) + 1; c.beginPath(); c.ellipse(672, 420, 120 + v * 520, (120 + v * 520) * 0.5, 0, 0, 7); c.stroke(); c.restore(); } }
    ojosEnLoNegro(c, t, { x: 672, y: 400, alcance: 60 + 640 * l * exp(-0.1) }, OJOS_NUCLEO);
  },
});
const OJOS_NUCLEO = [[214, 300, 15, ROJO, 3], [1130, 306, 16, AMBAR, 3.6], [166, 384, 18, ROJO, 4.2], [1112, 392, 17, ROJO, 4.6], [176, 232, 10, AMBAR, 5], [1166, 240, 10, ROJO, 5.3],
  [376, 316, 12, ROJO, 7.4], [946, 300, 12, ROJO, 7.8], [300, 432, 17, AMBAR, 8.3], [996, 456, 18, ROJO, 8.6], [462, 290, 8, ROJO, 8.9], [880, 268, 8, AMBAR, 9.1], [180, 520, 21, ROJO, 9.4], [1196, 540, 22, AMBAR, 9.6]];
