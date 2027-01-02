// "La última brasa", el capítulo IV de "El mundo", con dibujos propios para cada toma: la brasa sola entre las ruinas, alguien que la cuida,
// el fuego que vuelve y los faroles que se prenden de a uno. Cada toma tiene dos cuadros que calzan justo (apagado y prendido) y se funden
// por partes. Medidas sobre 1152 x 864. Cómo funcionan por dentro: `escena-pintada.js`.
import { brillo, filmada, pico, pintada, saltan, suben, tramo } from './escena-pintada.js';
import { AMBAR, ojosEnLoNegro, ROJO } from './ojos-tinieblas.js';

const { sin, max } = Math;
const CUADRO = [1152, 864];
const CRISTALES = [[335, 472], [474, 412], [678, 412], [816, 472], [706, 538], [447, 538]]; // en ronda

/** El fuego del segundo cuadro, del tamaño que haga falta: `pie` es la base de la llama y `r` su medio ancho y su alto. */
export const LLAMA = `
vec4 llama(vec2 p, vec2 pie, vec2 r, float crece) {
  float k = (pie.y - p.y) / r.y, sube = max(0., k);
  float onda = sube * smoothstep(0., .25, k) * (sin(k * 7. - t * 6.) * 9. + sin(k * 13. - t * 10.5) * 3.5) * r.y / 130.;
  vec2 q = vec2(pie.x + (p.x + onda - pie.x) / mix(.55, 1., crece), pie.y - k * r.y / max(.05, crece));
  vec3 f = leer(dos, q).rgb;
  float w = caja(q, pie - r * vec2(1., 1.1), pie + vec2(r.x, r.y * .2), 8.);
  return vec4(f, w * smoothstep(.5, .72, f.r) * smoothstep(.22, .42, f.r - f.b) * smoothstep(.03, .14, crece));
}
vec2 ramas(vec2 p) { return vec2(sin(t * .8 + p.x * .009), cos(t * .6 + p.x * .012)) * vec2(3.4, 2.2) * smoothstep(300., 60., p.y) * smoothstep(120., 330., abs(p.x - 576.)); }
`;

// ---------- El altar: primero, la brasa sola; más adelante, el fuego ----------
const PRENDE = 13; // desde acá, el altar que vuelve a arder
const prendido = (t) => tramo(t, PRENDE + 1, PRENDE + 2.6);
/** La brasa: late despacio, y a la mitad casi se va. */
const late = (t) => max(0.04, 0.55 + 0.45 * sin(t * 2.1) - 0.5 * tramo(t, 6.4, 8.2) * (1 - tramo(t, 9.6, 10.2)));
const cristal = (t, i) => tramo(t, PRENDE + 2.6 + i * 0.45, PRENDE + 3.1 + i * 0.45);
const OJOS_ALTAR = [[205, 372, 11, ROJO, 1.8], [948, 366, 12, AMBAR, 2.6], [318, 300, 7, ROJO, 3.4], [836, 290, 7, ROJO, 4.1], [60, 330, 13, AMBAR, 4.9], [1096, 318, 13, ROJO, 5.4], [420, 330, 6, AMBAR, 6], [742, 318, 6, ROJO, 6.5], [214, 642, 17, ROJO, 7.2], [902, 662, 19, ROJO, 7.8], [52, 520, 12, ROJO, 8.2], [1084, 540, 14, AMBAR, 8.6]];

export const ALTAR = pintada({
  cuadro: CUADRO, fotos: ['mundo4-altar-1', 'mundo4-altar-2'],
  camara: (t) => ({ y: 440, cerca: t < PRENDE - 1 ? 1.03 + 0.14 * tramo(t, 0, 13) : 1.16 - 0.12 * tramo(t, PRENDE + 1, PRENDE + 9) }),
  fragmento: `${LLAMA}
uniform float luz, brasa; uniform vec3 unos, otros;
float vela(vec2 p, vec2 c, float k) { vec2 d = (p - c) / vec2(95., 110.); return k * exp(-dot(d, d)); }
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p + ramas(p);
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb;
  a += vec3(.9, .2, .03) * smoothstep(.1, .25, a.r - a.g) * zona(p, vec2(576., 490.), vec2(44., 20.)) * (brasa * 1.1 - .35);
  a *= mix(.72, 1., luz); // antes del fuego la noche está más cerrada
  float lejos = length((p - vec2(576., 500.)) * vec2(1., 1.3));
  float m = clamp(luz * 2. - lejos / 430., 0., 1.); m *= m * (3. - 2. * m);
  // La llama del dibujo se borra de donde está y va aparte, moviéndose.
  float hueco = caja(p, vec2(505., 340.), vec2(648., 494.), 6.);
  vec3 atras = a * mix(vec3(1.), vec3(1.5, 1.2, .9), luz * .7);
  // Los cristales: cada uno prende lo suyo.
  float c = vela(p, vec2(335., 472.), unos.x) + vela(p, vec2(474., 412.), unos.y) + vela(p, vec2(678., 412.), unos.z) + vela(p, vec2(816., 472.), otros.x) + vela(p, vec2(706., 538.), otros.y) + vela(p, vec2(447., 538.), otros.z);
  float todos = (unos.x + unos.y + unos.z + otros.x + otros.y + otros.z) / 6.;
  float suyo = zona(p, vec2(335., 470.), vec2(34., 46.)) * (1. - unos.x) + zona(p, vec2(474., 410.), vec2(30., 42.)) * (1. - unos.y) + zona(p, vec2(678., 410.), vec2(30., 42.)) * (1. - unos.z) + zona(p, vec2(816., 470.), vec2(34., 46.)) * (1. - otros.x) + zona(p, vec2(706., 536.), vec2(34., 48.)) * (1. - otros.y) + zona(p, vec2(447., 536.), vec2(34., 48.)) * (1. - otros.z);
  m = clamp(max(m * (.7 + .3 * todos), c), 0., 1.) * (1. - clamp(suyo, 0., 1.));
  vec3 col = mix(a, b, m);
  col = mix(col, atras, hueco);
  col *= 1. + m * (.04 * sin(t * 9.) + .03 * sin(t * 14.3));
  vec4 f = llama(p, vec2(576., 496.), vec2(66., 130.), luz * (1. + .05 * sin(t * 5.)));
  gl_FragColor = vec4(mix(col, f.rgb, f.a), 1.);
}`,
  mover(dar, t) { const k = CRISTALES.map((_, i) => cristal(t, i)); dar('luz', prendido(t)); dar('brasa', late(t)); dar('unos', k[0], k[1], k[2]); dar('otros', k[3], k[4], k[5]); },
  encima(c, t) {
    const l = prendido(t);
    brillo(c, 576, 488, 70, '255,90,40', 0.34 * late(t) * (1 - l));
    brillo(c, 576, 440, 330, '255,170,80', 0.3 * l + 0.4 * pico(t, PRENDE + 2, 0.3, 1.2));
    suben(c, 576, 480, 26, t, 5, 0.5 * late(t) * (1 - l)); suben(c, 576, 420, 80, t, 22, l);
    saltan(c, 576, 470, t - PRENDE - 1.6, 20, '#ffd27a', 380);
    CRISTALES.forEach(([x, y], i) => brillo(c, x, y, 62, '255,214,120', cristal(t, i) * (0.26 + 0.08 * sin(t * 2.3 + i)) + 0.5 * pico(t, PRENDE + 3 + i * 0.45, 0.15, 0.6)));
    ojosEnLoNegro(c, t, { x: 576, y: 500, alcance: 30 + 900 * l }, OJOS_ALTAR);
  },
});

// ---------- Alguien que la cuida ----------
/** Cuánto creció: la sopla tres veces, y cada vez queda un poco más viva. */
const SOPLA = [2.6, 5, 7.4];
const crecio = (t) => 0.12 * tramo(t, 2.6, 3.2) + 0.2 * tramo(t, 5, 5.7) + 0.68 * tramo(t, 7.5, 9);

export const CUIDA = pintada({
  cuadro: CUADRO, fotos: ['mundo4-cuida-1', 'mundo4-cuida-2'],
  camara: (t) => ({ y: 440, cerca: 1.04 + 0.1 * tramo(t, 0, 12), dx: -20 * tramo(t, 0, 12) }),
  fragmento: `${LLAMA}
uniform float luz, aviva;
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p + ramas(p) * smoothstep(600., 480., p.x);
  // Respira: la espalda y la capucha suben y bajan; las manos, apenas.
  float cuerpo = smoothstep(590., 760., p.x) * smoothstep(864., 620., p.y);
  q += vec2(sin(t * 1.1 - .6) * 1.6, sin(t * 1.1) * 3.4) * cuerpo;
  q.y += sin(t * 1.7 + p.x * .02) * 1.3 * zona(p, vec2(590., 560.), vec2(120., 150.)) * (1. - cuerpo);
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb;
  a += vec3(.9, .22, .03) * smoothstep(.1, .25, a.r - a.g) * zona(p, vec2(400., 566.), vec2(90., 34.)) * (aviva * 1.3 + .25 * sin(t * 2.4) - .1);
  a *= mix(.74, 1., luz);
  float m = clamp(luz * 2.3 - length((p - vec2(395., 540.)) * vec2(.8, 1.)) / 420., 0., 1.); m = m * m * (3. - 2. * m);
  float hueco = caja(p, vec2(325., 405.), vec2(470., 562.), 8.);
  vec3 col = mix(a, b, m);
  col = mix(col, a * mix(vec3(1.), vec3(1.75, 1.25, .8), m), hueco * (1. - smoothstep(540., 562., p.y)));
  col *= 1. + m * (.05 * sin(t * 9.) + .035 * sin(t * 14.3));
  vec4 f = llama(p, vec2(395., 566.), vec2(72., 140.), luz * (1. + .06 * sin(t * 5.) - aviva * .12));
  gl_FragColor = vec4(mix(col, f.rgb, f.a), 1.);
}`,
  mover(dar, t) { dar('luz', crecio(t)); dar('aviva', SOPLA.reduce((v, e) => v + pico(t, e + 0.3, 0.4, 0.9), 0)); },
  encima(c, t) {
    const l = crecio(t), soplo = SOPLA.reduce((v, e) => v + pico(t, e + 0.3, 0.3, 0.8), 0);
    brillo(c, 400, 560, 120, '255,90,40', 0.2 + 0.25 * soplo);
    brillo(c, 395, 520, 420, '255,170,80', 0.3 * l + 0.14 * soplo);
    for (const e of SOPLA) saltan(c, 400, 545, t - e - 0.3, 9, '#ff9c4a', 190);
    suben(c, 395, 520, 90, t, 20, 0.25 + 0.75 * l);
  },
});

/** La misma escena, filmada a partir de los dos dibujos: respira, sopla y la brasa prende. */
export const CUIDA_FILMADA = filmada({
  video: 'mundo4-cuida', recorte: [160, 0, 960, 720], respaldo: CUIDA,
  encima(c, t) { suben(c, 485, 440, 78, t, 16, 0.15 + 0.7 * tramo(t, 3, 5)); },
});

// ---------- Los faroles, de a uno, y lo que había detrás del muro ----------
const FAROLES = [[127, 382], [368, 345], [576, 340], [786, 345], [1026, 382]];
const farol = (t, i) => tramo(t, 3.4 + i * 1.5, 3.7 + i * 1.5) - 0.5 * pico(t, 3.85 + i * 1.5, 0.08, 0.12);
const TODOS = 11.2; // los cristales
const OJOS_MURO = [[62, 300, 12, ROJO, 0.6], [214, 318, 11, AMBAR, 1.2], [300, 282, 8, ROJO, 1.7], [452, 300, 9, ROJO, 0.9], [520, 262, 6, AMBAR, 2], [640, 296, 9, ROJO, 1.5], [716, 268, 7, ROJO, 2.3], [872, 306, 11, AMBAR, 1.1], [950, 282, 9, ROJO, 1.9], [1104, 300, 13, ROJO, 1.4]];

export const FAROLES_PRENDEN = pintada({
  cuadro: CUADRO, fotos: ['mundo4-faroles-1', 'mundo4-faroles-2'],
  // En la ayuda el cuadro es casi cuadrado y las puntas no entran: la mirada sigue a los faroles de izquierda a derecha y vuelve al medio.
  camara: (t) => ({ y: 430, cerca: 1.12 - 0.09 * tramo(t, 9, 14), dx: 150 * (tramo(t, 4, 7) + tramo(t, 6.6, 9.4) - 1 - tramo(t, 11, 14.5)) }),
  fragmento: `${LLAMA}
uniform vec4 faroles; uniform vec2 resto;
float vela(vec2 p, vec2 c, float k) { vec2 d = (p - c) / vec2(150., 170.); return k * exp(-dot(d, d)); }
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p + ramas(p);
  q.x += sin(t * 1.3 + p.y * .02) * 5. * smoothstep(590., 740., p.y) * caja(p, vec2(350., 560.), vec2(410., 750.), 24.); // el ruedo de la capa
  float w = caja(p, vec2(515., 425.), vec2(637., 500.), 8.), k = (500. - p.y) / 90.;
  q.x += w * max(0., k) * (sin(k * 7. - t * 6.) * 7. + sin(k * 13. - t * 10.5) * 3.);
  vec3 a = leer(uno, q).rgb * .84, b = leer(dos, q).rgb;
  a = mix(a, a / .84, zona(p, vec2(576., 520.), vec2(330., 200.)));
  float m = vela(p, vec2(127., 382.), faroles.x) + vela(p, vec2(368., 345.), faroles.y) + vela(p, vec2(576., 340.), faroles.z) + vela(p, vec2(786., 345.), faroles.w) + vela(p, vec2(1026., 382.), resto.x);
  float altar = caja(p, vec2(290., 365.), vec2(860., 860.), 30.); // los cristales y el piso esperan a los faroles
  m = clamp(max(m * (1. - altar), resto.y), 0., 1.);
  vec3 col = mix(a, b, m);
  col *= 1. + zona(p, vec2(576., 500.), vec2(300., 190.)) * (.05 * sin(t * 9.) + .035 * sin(t * 14.3));
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) { const k = FAROLES.map((_, i) => farol(t, i)); dar('faroles', k[0], k[1], k[2], k[3]); dar('resto', k[4], tramo(t, TODOS, TODOS + 1)); },
  encima(c, t) {
    FAROLES.forEach(([x, y], i) => brillo(c, x, y, 120, '255,190,90', farol(t, i) * (0.34 + 0.04 * sin(t * 7 + i * 2)) + 0.5 * pico(t, 3.7 + i * 1.5, 0.1, 0.6)));
    const todos = tramo(t, TODOS, TODOS + 1);
    for (const i of [0, 1, 2, 3, 4]) brillo(c, ...CRISTALES[i], 58, '255,214,120', todos * (0.24 + 0.08 * sin(t * 2.3 + i)));
    brillo(c, 576, 480, 190, '255,160,70', 0.26 + 0.04 * sin(t * 9));
    suben(c, 576, 460, 46, t, 12, 0.8);
    // Lo que miraba desde el bosque se va corriendo con cada farol, de izquierda a derecha.
    const llega = FAROLES.reduce((hasta, [x], i) => hasta + farol(t, i) * (x + 130 - (i ? FAROLES[i - 1][0] + 130 : 0)), 0);
    ojosEnLoNegro(c, t, { x: 0, y: 320, alcance: llega }, OJOS_MURO);
  },
});

/** Las tomas, en orden: [escena, cuánto dura, desde qué momento de la escena]. */
export const TOMAS_BRASA = [[ALTAR, 12, 0], [CUIDA_FILMADA, 9, 0], [ALTAR, 8.5, PRENDE], [FAROLES_PRENDEN, 15, 0]];
