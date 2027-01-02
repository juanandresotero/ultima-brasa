// Los capítulos I y II de "El mundo", con dibujos propios para cada toma: el día que se apagó el sol, y las grandes hogueras.
// Cada toma tiene dos cuadros que calzan justo (con luz y sin luz) y se funden por partes. Medidas sobre 1024 x 1024.
// Cómo funcionan por dentro: `escena-pintada.js`.
import { LLAMA } from './cine-brasa.js';
import { brillo, humea, pico, pintada, saltan, suben, tramo } from './escena-pintada.js';
import { AMBAR, ojosEnLoNegro, ROJO } from './ojos-tinieblas.js';

const { sin, min, max, PI } = Math;
const CUADRO = [1024, 1024];
const SOL = [512, 163, 70];

/** El borde del sol muerto, que todavía está caliente. */
const rescoldo = (c, t, cuanto) => brillo(c, SOL[0], SOL[1], 190, '255,70,50', cuanto * (0.2 + 0.07 * sin(t * 1.3)));
/** Ceniza que cae, mecida por el viento. */
function ceniza(c, t, n, cuanto) {
  if (cuanto <= 0.02) return;
  c.save();
  for (let i = 0; i < n; i++) {
    const k = (t * (0.035 + (i % 5) * 0.009) + i * 0.618) % 1, x = (i * 397) % 1024 + sin(t * 0.7 + i) * 26 + k * 50;
    c.fillStyle = `rgba(190,198,216,${cuanto * 0.5 * sin(k * PI)})`;
    c.beginPath(); c.ellipse(x, k * 1040 - 10, 1.4 + (i % 4) * 0.7, 1 + (i % 3) * 0.5, t + i, 0, 7); c.fill();
  }
  c.restore();
}

// ---------- I. La calle: el sol titila, queda rojo y se apaga ----------
/** Cuánta luz da el sol: dos tirones que asustan, un rato a media luz, y nada más. */
const sol = (t) => max(0, 1 - 0.45 * pico(t, 4.2, 0.12, 0.3) - 0.75 * pico(t, 5.5, 0.15, 0.5) - 0.5 * tramo(t, 6.3, 7.8) - 0.5 * tramo(t, 8.4, 10) + (t > 6 && t < 9.6 ? 0.05 * sin(t * 23) : 0));

/** Los pájaros, que se van antes que la luz. */
function pajaros(c, t) {
  const v = t - 5.6;
  if (v < 0 || v > 6) return;
  c.save(); c.strokeStyle = 'rgba(20,18,30,.85)'; c.lineWidth = 2.6; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 250 + i * 31 + v * (150 + (i % 3) * 22), y = 245 - v * (34 + (i * 7) % 11) + sin(i * 2.4) * 34, a = 8 + (i % 3) * 2, bate = sin(t * 13 + i * 1.7) * a * 0.8;
    c.beginPath(); c.moveTo(x - a, y - bate); c.quadraticCurveTo(x - a * 0.4, y - a * 0.3, x, y); c.quadraticCurveTo(x + a * 0.4, y - a * 0.3, x + a, y - bate); c.stroke();
  }
  c.restore();
}

export const CALLE = pintada({
  cuadro: CUADRO, fotos: ['mundo1-calle-2', 'mundo1-calle-1'], // primero la noche: es lo que queda
  camara: (t, bajito) => ({ y: bajito ? 800 - 620 * tramo(t, 0.8, 4) + 620 * tramo(t, 10.6, 14) : 640 - 330 * tramo(t, 1.5, 6) + 250 * tramo(t, 10, 14), cerca: 1.02 + 0.12 * tramo(t, 1, 8) - 0.1 * tramo(t, 9.5, 14) }),
  fragmento: `
uniform float luz;
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  // La ropa: cuelga de la soga y se mece más cuanto más abajo. La otra soga, más lejos, apenas.
  float s = (p.x - 510.) / 290., cae = p.y - (316. - 62. * s * s);
  float tela = smoothstep(0., 14., cae) * (1. - smoothstep(92., 112., cae)) * caja(p, vec2(312., 200.), vec2(715., 430.), 12.);
  q.x += tela * cae * .085 * (sin(t * 1.5 + p.x * .013) + .5 * sin(t * 2.9 + p.x * .03));
  float s2 = (p.x - 530.) / 130., cae2 = p.y - (452. - 12. * s2 * s2);
  q.x += smoothstep(0., 8., cae2) * (1. - smoothstep(56., 66., cae2)) * caja(p, vec2(424., 430.), vec2(612., 515.), 6.) * cae2 * .07 * sin(t * 1.9 + p.x * .03);
  q.x += sin(t * 1.4 + p.y * .03) * 3. * smoothstep(770., 900., p.y) * caja(p, vec2(236., 760.), vec2(318., 915.), 10.); // la capa
  vec3 noche = leer(uno, q).rgb, dia = leer(dos, q).rgb;
  // Mientras se muere, la luz se pone naranja y después roja.
  float medio = luz * (1. - luz) * 4.;
  dia *= mix(vec3(1.), vec3(1.05, .62, .42), medio * .9) * mix(.62, 1., luz);
  float arriba = length((p - vec2(512., 163.)) * vec2(1., .8)) / 1000.;
  float m = clamp(luz * 1.35 - arriba * (1. - luz) * .9, 0., 1.); // lo último en quedar a oscuras es lo que rodea al sol
  vec3 col = mix(noche, dia, m);
  float disco = 1. - smoothstep(66., 71., length(p - vec2(512., 163.)));
  col = mix(col, mix(noche + vec3(.75, .14, .04) * smoothstep(0., .25, luz) * (.7 + .5 * ruido(p * .05 + t * .4)), dia, smoothstep(.45, .8, luz)), disco);
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) { dar('luz', sol(t)); },
  encima(c, t) {
    const l = sol(t);
    brillo(c, SOL[0], SOL[1], 330 + 14 * sin(t * 1.1), '255,214,130', 0.34 * l);
    brillo(c, SOL[0], SOL[1], 240, '255,80,40', 0.5 * l * (1 - l) * 2);
    humea(c, 76, 66, 26, t, 0.8); humea(c, 950, 98, 24, t + 3, 0.7);
    pajaros(c, t);
    rescoldo(c, t, 1 - min(1, l * 3)); ceniza(c, t, 34, tramo(t, 10, 13));
  },
});

// ---------- Las caras: se les va la luz ----------
const OJOS_CARAS = [[166, 499, 4], [250, 500, 4], [470, 421, 4.4], [564, 421, 4.4], [789, 505, 4.6], [884, 505, 4.6]];
const enLaCara = (t) => max(0, 1 - 0.55 * pico(t, 1.8, 0.1, 0.35) - 0.7 * pico(t, 3, 0.12, 0.5) - 0.45 * tramo(t, 3.8, 5) - 0.55 * tramo(t, 5.4, 7));

export const CARAS = pintada({
  cuadro: CUADRO, fotos: ['mundo1-caras-2', 'mundo1-caras-1'],
  camara: (t) => ({ y: 500, cerca: 1.03 + 0.13 * tramo(t, 0, 10), dx: 10 * sin(t * 0.2) }),
  fragmento: `
uniform float luz;
/** Respiran: cada uno a su ritmo, los hombros más que la cara. */
float aire(vec2 p, float x, float fase) { return sin(t * 1.25 + fase) * zona(p, vec2(x, 820.), vec2(170., 330.)); }
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  q.y += aire(p, 130., 0.) * 2.4 + aire(p, 510., 1.4) * 3. + aire(p, 860., 2.9) * 2.6;
  q.x += sin(t * 1.1 + p.y * .02) * 2.4 * zona(p, vec2(735., 820.), vec2(40., 110.)) + sin(t * 1.5) * 2.4 * zona(p, vec2(168., 770.), vec2(34., 50.)); // la trenza y el nudo del pañuelo
  q.x += sin(t * 1.8 + p.y * .03) * 2.2 * zona(p, vec2(510., 285.), vec2(120., 34.)); // el pelo
  vec3 noche = leer(uno, q).rgb, dia = leer(dos, q).rgb;
  float medio = luz * (1. - luz) * 4.;
  dia *= mix(vec3(1.), vec3(1.02, .6, .44), medio * .85) * mix(.66, 1., luz);
  float m = clamp(luz * 1.5 - p.y / 1024. * (1. - luz) * .8, 0., 1.); // la sombra les sube desde el pecho
  gl_FragColor = vec4(mix(noche, dia, m), 1.);
}`,
  mover(dar, t) { dar('luz', enLaCara(t)); },
  encima(c, t) {
    const l = enLaCara(t);
    brillo(c, 512, -60, 620, '255,205,120', 0.22 * l);
    // El sol en los ojos: un punto dorado que se pone rojo y termina en un aro finito.
    for (const [x, y, r] of OJOS_CARAS) {
      brillo(c, x, y - 1, r * 2.2, '255,226,150', 0.75 * l);
      c.save(); c.globalAlpha = 0.85 * tramo(t, 6.4, 7.6); c.strokeStyle = '#ff5240'; c.lineWidth = 1; c.beginPath(); c.arc(x, y - 1, r * 0.55, 0, 7); c.stroke(); c.restore();
    }
    ceniza(c, t, 22, tramo(t, 7, 9));
  },
});

// ---------- El pueblo, esa noche: las velas de los que esperaban, hasta que queda una sola ----------
// [x, y, cuándo se prende, cuándo se apaga]. La quinta no se apaga.
const CASAS = [[330, 626, 2.6, 11.2], [430, 660, 1.2, 13.4], [499, 612, 4.4, 9], [560, 606, 5.2, 10], [632, 668, 1.9, 99], [744, 652, 3.6, 12.3]];
const casa = (t, [, , prende, apaga]) => tramo(t, prende, prende + 0.5) * (1 - tramo(t, apaga, apaga + 0.35));

export const PUEBLO = pintada({
  cuadro: CUADRO, fotos: ['mundo1-pueblo-1', 'mundo1-pueblo-2'],
  camara: (t, bajito) => ({ y: (bajito ? 560 : 480) + (bajito ? 70 : 150) * tramo(t, 0, 6), cerca: 1.02 + 0.42 * tramo(t, 1, 15), dy: 40 * tramo(t, 1, 15), dx: 66 * tramo(t, 9, 16) }),
  fragmento: `
uniform vec3 unas, otras; uniform float helada;
float cerca(vec2 p, vec2 c, float k) { return k * zona(p, c, vec2(62., 66.)); }
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  float mangas = caja(p, vec2(84., 672.), vec2(240., 712.), 8.) * smoothstep(20., 70., abs(p.x - 162.)) + caja(p, vec2(134., 740.), vec2(200., 796.), 6.) * smoothstep(740., 796., p.y);
  q += vec2(sin(t * 2.2 + p.x * .03) * 2.4, sin(t * 2.7 + p.x * .05) * 3.) * mangas;
  q.x += sin(t * 1.9 + p.x * .02) * 2. * smoothstep(900., 800., p.y) * caja(p, vec2(0., 796.), vec2(560., 905.), 12.); // el pasto
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb;
  float m = cerca(p, vec2(330., 626.), unas.x) + cerca(p, vec2(430., 660.), unas.y) + cerca(p, vec2(499., 612.), unas.z) * .9 + cerca(p, vec2(560., 606.), otras.x) + cerca(p, vec2(632., 668.), otras.y) + cerca(p, vec2(744., 652.), otras.z);
  vec3 col = mix(a, b, clamp(m * 1.25, 0., 1.) * (1. + .05 * sin(t * 8. + p.x * .05)));
  float gris = dot(col, vec3(.3, .6, .1));
  col = mix(col, vec3(gris * .82, gris * .98, gris * 1.28), helada * .4 * smoothstep(440., 620., p.y) * (1. - clamp(m, 0., 1.))); // el frío
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) { const k = CASAS.map((x) => casa(t, x)); dar('unas', k[0], k[1], k[2]); dar('otras', k[3], k[4], k[5]); dar('helada', tramo(t, 6, 14)); },
  encima(c, t) {
    rescoldo(c, t, 1);
    CASAS.forEach((x, i) => {
      const k = casa(t, x);
      brillo(c, x[0], x[1], 78, '255,186,90', k * (0.24 + 0.05 * sin(t * 7 + i * 2)));
      if (t > x[3]) humea(c, x[0], x[1] - 46, 9, t, 0.7 * (1 - tramo(t, x[3] + 0.4, x[3] + 3)));
    });
    ceniza(c, t, 60, 0.5 + 0.5 * tramo(t, 5, 12));
  },
});

// ---------- II. La ronda: prenden la gran hoguera ----------
const arde = (t) => 0.1 * tramo(t, 2.6, 3.4) + 0.25 * tramo(t, 3.8, 5) + 0.65 * tramo(t, 5, 7.6);
const OJOS_RONDA = [[110, 470, 12, ROJO, 0.4], [226, 500, 9, AMBAR, 1], [318, 470, 8, ROJO, 1.6], [726, 480, 8, AMBAR, 0.8], [806, 506, 10, ROJO, 1.3], [912, 470, 12, AMBAR, 0.5], [60, 560, 10, ROJO, 1.9], [985, 560, 10, ROJO, 2.1]];

export const RONDA = pintada({
  cuadro: CUADRO, fotos: ['mundo2-ronda-1', 'mundo2-ronda-2'],
  camara: (t) => ({ y: 600, cerca: 1.16 - 0.13 * tramo(t, 3, 11) }),
  fragmento: `
uniform float luz;
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  q += vec2(sin(t * .8 + p.x * .009), cos(t * .6 + p.x * .012)) * vec2(3.2, 2.) * smoothstep(420., 120., p.y) * smoothstep(110., 300., abs(p.x - 512.)); // las ramas
  q.x += sin(t * 1.3 + p.y * .02 + p.x * .01) * 2.6 * (caja(p, vec2(142., 790.), vec2(226., 882.), 8.) + caja(p, vec2(720., 800.), vec2(800., 915.), 8.) + caja(p, vec2(92., 740.), vec2(146., 826.), 8.)) * smoothstep(740., 880., p.y);
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb;
  a *= mix(.8, 1., luz);
  // El fuego empieza abajo, entre los troncos, y sube comiéndose la pila; la luz se abre en ronda.
  float pila = clamp(luz * 2.6 - (690. - p.y) / 270. + (ruido(p * .03 + vec2(0., t * 1.6)) - .5) * .7 - abs(p.x - 512.) / 420., 0., 1.);
  float lejos = length((p - vec2(512., 660.)) * vec2(1., 1.25));
  float ronda = clamp(luz * 1.9 - lejos / 520., 0., 1.); ronda *= ronda * (3. - 2. * ronda);
  float enPila = zona(p, vec2(512., 520.), vec2(190., 240.));
  vec3 col = mix(a, b, mix(ronda, pila, enPila));
  float viva = smoothstep(.45, .8, b.r) * smoothstep(.2, .45, b.r - b.b) * enPila * pila;
  col *= 1. + viva * (.16 * sin(t * 9. + p.y * .05) + .1 * sin(t * 14.3 + p.x * .06)) + ronda * (.04 * sin(t * 8.) + .03 * sin(t * 13.1));
  // Las lenguas: el mismo fuego del dibujo, corrido y ondulado, por encima de los troncos.
  float sube = clamp((700. - p.y) / 400., 0., 1.);
  vec2 w = p + vec2((sin(sube * 9. - t * 6.) * 13. + sin(sube * 17. - t * 10.) * 6.) * sube, 14. * sin(t * 4.1 + p.x * .02) * sube);
  vec3 f = leer(dos, w).rgb;
  float lengua = smoothstep(.62, .85, f.r) * smoothstep(.35, .6, f.r - f.b) * zona(p, vec2(512., 500.), vec2(180., 260.)) * pila;
  gl_FragColor = vec4(mix(col, f, lengua * .85), 1.);
}`,
  mover(dar, t) { dar('luz', arde(t)); },
  encima(c, t) {
    const l = arde(t);
    rescoldo(c, t, 1);
    brillo(c, 512, 560, 470, '255,160,70', 0.34 * l + 0.25 * pico(t, 6.6, 0.8, 1.6));
    brillo(c, 512, 660, 120, '255,110,40', 0.5 * tramo(t, 2.4, 3) * (1 - l));
    saltan(c, 512, 650, t - 2.5, 12, '#ffd27a', 240); saltan(c, 512, 560, t - 5.6, 24, '#ffb04a', 420);
    suben(c, 512, 470, 190, t, 42, l);
    ojosEnLoNegro(c, t, { x: 512, y: 600, alcance: 40 + 900 * l }, OJOS_RONDA);
  },
});

// ---------- El guardián: cabecea, se duerme, y el fuego se va con él ----------
const vivo = (t) => max(0, 1 - 0.3 * tramo(t, 4, 7) - 0.45 * tramo(t, 8, 10.6) - 0.25 * tramo(t, 10.6, 12.2));
const parpado = (t) => min(1, pico(t, 2.6, 0.12, 0.16) + pico(t, 4.9, 0.5, 0.25) + tramo(t, 7, 7.9));
const cabeceo = (t) => 0.5 * pico(t, 5, 0.7, 0.3) + tramo(t, 7.2, 8.6);
const OJOS_GUARDIA = [[196, 250, 11, ROJO, 11], [442, 300, 13, AMBAR, 11.8], [556, 262, 9, ROJO, 12.4], [300, 346, 9, ROJO, 12.9], [500, 372, 8, AMBAR, 13.3], [690, 300, 12, ROJO, 12.1], [60, 330, 14, ROJO, 13.6], [960, 330, 13, AMBAR, 13]];

export const GUARDIA = pintada({
  cuadro: CUADRO, fotos: ['mundo2-guardia-2', 'mundo2-guardia-1'],
  camara: (t, bajito) => ({ y: bajito ? 470 : 520, cerca: 1.04 + 0.1 * tramo(t, 2, 9) - 0.1 * tramo(t, 11, 15), dx: 40 * tramo(t, 2, 8) - 40 * tramo(t, 9, 13) }),
  fragmento: `${LLAMA}
uniform float luz, parpado, cabeceo;
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  q.y += sin(t * 1.05) * 2.6 * zona(p, vec2(850., 600.), vec2(130., 170.)); // respira
  q.y += sin(t * .8 + 1.) * 2.2 * zona(p, vec2(610., 490.), vec2(110., 60.)); // y el que duerme, más lento
  q += vec2(3., -7.) * cabeceo * zona(p, vec2(785., 430.), vec2(95., 120.));
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb;
  float lejos = length((p - vec2(275., 600.)) * vec2(.8, 1.));
  float m = clamp(luz * 2.2 - lejos / 800., 0., 1.); m *= m * (3. - 2. * m);
  // Las brasas laten cuando ya no hay llama.
  a += vec3(.9, .2, .03) * smoothstep(.1, .3, a.r - a.g) * zona(p, vec2(275., 640.), vec2(150., 70.)) * (.25 + .25 * sin(t * 2.2 + p.x * .02));
  a *= mix(.8, 1., m);
  float hueco = caja(p, vec2(118., 270.), vec2(412., 690.), 14.);
  vec3 col = mix(b, a * mix(vec3(1.), vec3(1.7, 1.25, .85), m), hueco * smoothstep(.0, .12, b.r - b.b)); // detrás de la llama del dibujo, lo de la otra noche entibiado
  col = mix(a, col, m);
  // Los ojos del guardián se cierran aparte de la luz.
  float cara = zona(p, vec2(768., 412.), vec2(44., 15.));
  col = mix(col, leer(uno, q).rgb * mix(vec3(1.), vec3(1.28, 1.12, .95), m), cara * parpado);
  col *= 1. + m * (1. - smoothstep(200., 700., lejos)) * (.06 * sin(t * 9.) + .04 * sin(t * 14.3));
  vec4 f = llama(p, vec2(275., 680.), vec2(165., 390.), luz * (1. + .05 * sin(t * 5.)));
  gl_FragColor = vec4(mix(col, f.rgb, f.a), 1.);
}`,
  mover(dar, t) { dar('luz', vivo(t)); dar('parpado', parpado(t)); dar('cabeceo', cabeceo(t)); },
  encima(c, t) {
    const l = vivo(t);
    brillo(c, 275, 560, 400, '255,165,75', l * (0.26 + 0.03 * sin(t * 9)));
    brillo(c, 275, 645, 150, '255,80,40', 0.22 * (1 - l) * (0.8 + 0.2 * sin(t * 2.2)));
    suben(c, 275, 520, 150, t, 26, l); humea(c, 275, 590, 44, t, 0.9 * tramo(t, 11, 13));
    ojosEnLoNegro(c, t, { x: 275, y: 600, alcance: 60 + 900 * l }, OJOS_GUARDIA);
  },
});

/** Las tomas, en orden: [escena, cuánto dura, desde qué momento de la escena]. */
export const TOMAS_SOL = [[CALLE, 14.5, 0], [CARAS, 9.5, 0], [PUEBLO, 17, 0]];
export const TOMAS_HOGUERAS = [[RONDA, 12.5, 0], [GUARDIA, 16.5, 0]];
