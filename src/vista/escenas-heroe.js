// Las tarjetas de "El héroe" hechas con dibujos pintados: el ki que se gasta en lo oscuro y vuelve con la luz, las piezas que
// van del piso a él, las cinco piedras de las que elige un poder, las alas y el portal. Todo se mide sobre un cuadro de 1344 x 756.
import { brillo, humea, pico, pintada, saltan, suben, tramo } from './escena-pintada.js';
import { azar } from './escena-piezas.js';
import { AMBAR, ojosEnLoNegro, ROJO } from './ojos-tinieblas.js';

const { sin, cos, min, max, PI } = Math;
const CUADRO = [1344, 756];

/** Un rayo quebrado de (x, y) a (a, b), que cambia de forma varias veces por segundo. */
function rayo(c, x, y, a, b, t, semilla, ancho, alfa) {
  if (alfa <= 0.02) return;
  const paso = Math.floor(t * 14) + semilla * 31, largo = Math.hypot(a - x, b - y), n = max(4, largo / 38 | 0);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y);
  for (let i = 1; i <= n; i++) {
    const k = i / n, lado = i === n ? 0 : (azar(paso + i * 7) - 0.5) * largo * 0.17;
    c.lineTo(x + (a - x) * k - (b - y) / largo * lado, y + (b - y) * k + (a - x) / largo * lado);
  }
  for (const [grosor, color] of [[4.5, `rgba(60,150,255,${alfa * 0.22})`], [2, `rgba(110,215,255,${alfa * 0.6})`], [0.8, `rgba(240,252,255,${alfa})`]]) { c.lineWidth = ancho * grosor; c.strokeStyle = color; c.stroke(); }
  c.restore();
}
/** Un aro que se abre desde (x, y). `v`: segundos desde que empezó. */
function onda(c, x, y, v, r, rgb) {
  if (v <= 0 || v >= 1) return;
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${rgb},${0.6 * (1 - v)})`; c.lineWidth = 14 * (1 - v) + 1;
  c.beginPath(); c.ellipse(x, y, r * (0.15 + 0.85 * v), r * (0.15 + 0.85 * v) * 0.8, 0, 0, 7); c.stroke(); c.restore();
}

// --- El ki ---
// El farol tiembla y se apaga; el ki se va yendo de arriba para abajo; el farol se prende de nuevo y el ki vuelve.
const farol = (t) => max(0, 1 - 0.55 * pico(t, 2.2, 0.08, 0.2) - 0.7 * pico(t, 2.75, 0.06, 0.16) - tramo(t, 3.1, 3.5)) + tramo(t, 8.4, 8.9) + 0.25 * pico(t, 8.9, 0.2, 0.7);
const ki = (t) => 1 - tramo(t, 3.7, 7.2) + tramo(t, 8.9, 10.8);
const OJOS_KI = [[262, 402, 13, ROJO, 4], [1050, 410, 15, AMBAR, 4.4], [1178, 470, 19, ROJO, 5], [452, 330, 9, ROJO, 5.4], [1010, 318, 9, AMBAR, 5.8], [120, 520, 20, AMBAR, 6.1], [1276, 380, 12, ROJO, 6.5]];

export const PINTURA_KI = pintada({
  cuadro: CUADRO, fotos: ['heroe-ki-1', 'heroe-ki-2'],
  camara: (t) => ({ y: 378, cerca: 1.02 + 0.06 * tramo(t, 3, 7.5) - 0.06 * tramo(t, 8.6, 11.4), dx: -30 }),
  fragmento: `
uniform float farol, ki, cara;
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  float copa = smoothstep(330., 90., p.y) * smoothstep(170., 330., abs(p.x - 690.));
  q += vec2(sin(t * .8 + p.x * .009), cos(t * .6 + p.x * .012)) * vec2(3., 2.) * copa;
  vec2 llama = vec2(sin(p.y * .055 + t * 7.), sin(p.y * .04 + t * 5.) * .8) * 3.2 * caja(p, vec2(500., 150.), vec2(925., 600.), 30.);
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb, viva = leer(uno, q + llama).rgb;
  // Lo celeste del primer cuadro es el ki, y va por su lado: se consume desde las puntas hasta los pies.
  float cerca = caja(p, vec2(480., 150.), vec2(950., 625.), 40.);
  float cabeza = 1. - smoothstep(.92, 1.04, length((p - vec2(675., 314.)) / vec2(74., 80.)));
  cerca *= 1. - cabeza;
  float celeste = smoothstep(.1, .3, (viva.b - viva.r) - (b.b - b.r)) * cerca, quieto = smoothstep(.05, .2, (a.b - a.r) - (b.b - b.r)) * cerca;
  float sube = clamp((600. - p.y) / 430., 0., 1.) + (ruido(p * .03 + vec2(0., t * 1.6)) - .5) * .3;
  float queda = smoothstep(-.1, .1, ki * 1.4 - .15 - sube);
  float gesto = 1. - smoothstep(.98, 1.12, length((p - vec2(675., 314.)) / vec2(78., 82.)));
  float calor = clamp(farol, 0., 1.) * smoothstep(1500., 200., length(p - vec2(350., 290.)) * (2. - min(1., farol)));
  float m = mix(calor, cara, gesto);
  vec3 sinki = b * (1. + min(1., farol) * vec3(.75, .6, .3));
  vec3 col = mix(b, mix(a, sinki, quieto * (1. - ki)), m);
  col = mix(col, sinki, quieto * (1. - queda));
  col = mix(col, viva * (1. + .12 * sin(t * 6. + p.y * .02)), celeste * queda);
  col += max(vec3(0.), a - b) * max(0., farol - 1.) * 1.4 * (1. - quieto);
  col *= 1. - .3 * (1. - min(1., farol)) * smoothstep(180., 620., length((p - vec2(672., 420.)) * vec2(1., 1.3)));
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) { dar('farol', farol(t) * (0.96 + 0.04 * sin(t * 11))); dar('ki', ki(t)); dar('cara', 1 - tramo(t, 6, 6.25) + tramo(t, 9.7, 9.95)); },
  encima(c, t) {
    const f = min(1, farol(t)), k = ki(t);
    ojosEnLoNegro(c, t, { x: 352, y: 300, alcance: 1500 * tramo(f, 0.02, 1) }, OJOS_KI);
    brillo(c, 352, 270, 190, '255,190,90', f * 0.34);
    humea(c, 352, 206, 34, t, tramo(t, 3.2, 3.8) * (1 - tramo(t, 6, 8)));
    saltan(c, 352, 272, t - 8.55, 12, '#ffc56a', 190);
    brillo(c, 672, 400, 330, '80,200,255', k * (0.16 + 0.04 * sin(t * 4)));
    // Las luces del ki: suben mientras tiene, y cuando vuelve la luz van del farol a él.
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const v = (t * (0.3 + azar(i) * 0.25) + azar(i + 40)) % 1, x = 672 + (i % 2 ? 1 : -1) * (105 + azar(i + 80) * 75) + sin(t * 2 + i) * 8;
      c.fillStyle = `rgba(130,230,255,${k * sin(v * PI) * 0.9})`; c.beginPath(); c.arc(x, 560 - v * 400, 2 + azar(i + 9) * 2.4, 0, 7); c.fill();
    }
    c.restore();
    for (let i = 0; i < 12; i++) {
      const v = (t - 8.9 - i * 0.13) / 0.8;
      if (v > 0 && v < 1) brillo(c, 352 + 310 * v, 280 + 130 * v - sin(v * PI) * (50 + 60 * azar(i)), 20, v < 0.5 ? '255,210,130' : '130,225,255', 0.95);
    }
    onda(c, 672, 410, (t - 10) / 0.9, 330, '120,220,255');
    // Cuánto ki le queda.
    const [x, y, w] = [770, 246, 170];
    c.fillStyle = 'rgba(4,8,16,.82)'; c.beginPath(); c.roundRect(x - 5, y - 5, w + 10, 24, 12); c.fill();
    if (k > 0.03) { c.fillStyle = k < 0.3 && sin(t * 12) > 0 ? '#bdeeff' : '#4cc4ff'; c.beginPath(); c.roundRect(x, y, max(14, w * k), 14, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.roundRect(x + 5, y + 2.5, max(4, w * k - 10), 3.5, 2); c.fill(); }
  },
});

// --- Equipo ---
// Cada pieza: su lugar en la hoja de recortes, dónde está tirada, a qué parte de él va, cuándo levanta vuelo y su color.
const PIEZAS = [
  { hoja: [0, 0, 265, 150], de: [907.5, 560], a: [826, 400], desde: 1.6, rgb: '110,220,255', gira: 2.66, tam: 0.62 },
  { hoja: [269, 0, 124, 160], de: [428, 485], a: [672, 318], desde: 3.6, rgb: '255,205,95', gira: 0, tam: 1.05 },
  { hoja: [0, 164, 217, 162], de: [316.5, 621], a: [640, 440], desde: 5.6, rgb: '255,205,95', gira: 0, tam: 0.75 },
  { hoja: [221, 164, 212, 136], de: [1046, 628], a: [684, 430], desde: 5.9, rgb: '190,120,255', gira: 0, tam: 0.3 },
];
const VUELO = 0.95;
const puesta = (t, i) => tramo(t, PIEZAS[i].desde + VUELO - 0.04, PIEZAS[i].desde + VUELO + 0.1);

export const PINTURA_EQUIPO = pintada({
  cuadro: CUADRO, fotos: ['heroe-equipo-1', 'heroe-equipo-2'], piezas: 'heroe-piezas',
  camara: (t) => ({ y: 486 - 76 * tramo(t, 5.7, 7.2), cerca: 1 + 0.18 * tramo(t, 6.6, 9) }),
  fragmento: `
uniform vec4 falta, tiene;
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  float hojas = smoothstep(330., 90., p.y) * smoothstep(300., 430., abs(p.x - 700.)) * (1. - caja(p, vec2(760., 60.), vec2(1210., 400.), 30.));
  q += vec2(sin(t * .8 + p.x * .009), cos(t * .6 + p.x * .012)) * vec2(3., 2.) * hojas;
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb;
  float piso = max(max(falta.x * caja(p, vec2(765., 480.), vec2(1042., 645.), 12.) * (1. - max(caja(p, vec2(920., 606.), vec2(1170., 720.), 4.), caja(p, vec2(1010., 566.), vec2(1170., 720.), 4.))), falta.y * caja(p, vec2(345., 395.), vec2(512., 575.), 12.)),
                   max(falta.z * caja(p, vec2(185., 532.), vec2(440., 725.), 12.), falta.w * caja(p, vec2(920., 562.), vec2(1170., 725.), 12.)));
  float yelmo = caja(p, vec2(588., 222.), vec2(757., 391.), 4.), hoja = caja(p, vec2(742., 300.), vec2(915., 512.), 5.);
  float cuerpo = caja(p, vec2(515., 355.), vec2(757., 535.), 6.) * (1. - yelmo) * (1. - hoja);
  float m = max(piso, max(max(yelmo * tiene.y, hoja * tiene.x), cuerpo * tiene.z));
  // Al final brilla lo que tiene puesto, con un reflejo que lo recorre.
  vec3 col = mix(a, b, m);
  float metal = smoothstep(.45, .8, max(b.r, b.b)) * max(max(yelmo, hoja), cuerpo) * tiene.w;
  float pasa = mod(t * 520., 1500.) + 250.;
  col += col * metal * (.1 * sin(t * 3.) + .9 * exp(-pow((p.x + p.y * .5 - pasa) / 26., 2.)));
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) {
    dar('falta', ...PIEZAS.map((p) => tramo(t, p.desde - 0.05, p.desde + 0.12)));
    dar('tiene', ...PIEZAS.map((_, i) => puesta(t, i)));
  },
  encima(c, t, hojaPiezas) {
    PIEZAS.forEach(({ hoja: [sx, sy, w, h], de, a, desde, rgb, gira, tam }, i) => {
      const v = t - desde, k = tramo(v, 0, VUELO);
      if (v < 0) { brillo(c, de[0], de[1], 150, rgb, 0.16 + 0.12 * sin(t * 2.6 + i * 1.6) + 0.4 * tramo(v, -0.6, 0)); return; }
      if (v < VUELO + 0.06) {
        const lugar = (n) => [de[0] + (a[0] - de[0]) * n, de[1] + (a[1] - de[1]) * n - sin(n * PI) * 120];
        for (let j = 1; j < 9; j++) { const n = k - j * 0.045; if (n > 0) brillo(c, ...lugar(n), 46 - j * 4, rgb, 0.5 - j * 0.05); }
        const [x, y] = lugar(k), z = 1 + (tam - 1) * k + 0.18 * sin(k * PI);
        brillo(c, x, y, 150, rgb, 0.45);
        c.save(); c.translate(x, y); c.rotate(gira * k + sin(k * PI) * 0.25 * (de[0] < 672 ? 1 : -1)); c.scale(z, z); c.drawImage(hojaPiezas, sx, sy, w, h, -w / 2, -h / 2, w, h); c.restore();
        return;
      }
      const llega = v - VUELO;
      brillo(c, a[0], a[1], 210, rgb, 0.95 * max(0, 1 - llega / 0.7));
      onda(c, a[0], a[1], llega / 0.7, 190, rgb);
      saltan(c, a[0], a[1], llega, 12, `rgb(${rgb})`, 300);
    });
    const fin = tramo(t, 7, 7.8);
    brillo(c, 672, 410, 380, '255,214,120', fin * (0.2 + 0.05 * sin(t * 3)));
    c.save(); c.globalCompositeOperation = 'lighter'; // destellos en el metal
    [[672, 262], [566, 402], [735, 392], [870, 335], [684, 432], [612, 300], [600, 500]].forEach(([x, y], i) => {
      const r = 26 * fin * max(0, sin(t * 2.4 + i * 2.1)) ** 4;
      if (r > 1) { c.fillStyle = 'rgba(255,248,220,.95)'; c.beginPath(); for (let j = 0; j < 8; j++) c.lineTo(x + cos(j * PI / 4) * (j % 2 ? r * 0.16 : r), y + sin(j * PI / 4) * (j % 2 ? r * 0.16 : r)); c.fill(); }
    });
    c.restore();
  },
});

// --- Poderes ---
// Los cinco dibujos de las piedras se prenden de a uno; elige el rayo: los demás se apagan y el rayo le baja a la espada.
const PIEDRAS = [[223, 346, '255,120,50'], [435, 264, '90,205,255'], [672, 178, '120,235,150'], [912, 264, '170,225,255'], [1125, 347, '255,210,80']];
const RAYO = 1, ELIGE = 5.2, BAJA = 6.2, SUELTA = 8.2;
const PUNTA = [880, 330];
const prendida = (t, i) => {
  const k = tramo(t, 0.9 + i * 0.6, 1.3 + i * 0.6), late = 0.86 + 0.14 * sin(t * 2.6 + i * 1.3);
  return i === RAYO ? k * late * (1 + 0.7 * tramo(t, ELIGE, ELIGE + 0.5) - 0.7 * tramo(t, BAJA + 0.8, BAJA + 1.6)) : k * late * (1 - tramo(t, ELIGE, ELIGE + 0.6));
};
const carga = (t) => tramo(t, BAJA, BAJA + 0.5) * (1 - 0.45 * tramo(t, SUELTA + 0.9, SUELTA + 2.4));

export const PINTURA_PODERES = pintada({
  cuadro: CUADRO, fotos: ['heroe-poderes-1'],
  camara: (t) => { const golpe = pico(t, SUELTA, 0.03, 0.5); return { y: 346, cerca: 1.01 + 0.03 * tramo(t, ELIGE, SUELTA), dx: golpe * 7 * sin(t * 70), dy: golpe * 6 * cos(t * 83) }; },
  fragmento: `
uniform float p0, p1, p2, p3, p4, carga, rayo;
vec3 suma; float trazo;
void piedra(vec2 p, vec3 col, vec2 c, vec2 r, vec3 color, float k) {
  vec2 d = abs(p - c) / r;
  float adentro = 1. - smoothstep(.86, 1.04, max(d.x, d.y)), claro = dot(col, vec3(.33));
  float surco = adentro * smoothstep(.27, .15, claro);
  float halo = zona(p, c, vec2(120., 150.)), roca = smoothstep(.16, .3, claro) * smoothstep(.25, .1, abs(col.b - col.r) - .02);
  trazo = max(trazo, surco * min(1., k)); suma += mix(color, vec3(1.), .35) * surco * k * 1.25 + color * k * (zona(p, c, r * 1.2) * .07 + halo * .13 * roca);
}
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  float pasto = caja(p, vec2(-60., 560.), vec2(270., 800.), 40.) + caja(p, vec2(1090., 560.), vec2(1400., 800.), 40.);
  q.x += sin(t * 1.3 + p.x * .01) * 7. * pasto * smoothstep(756., 580., p.y);
  q.x += sin(t * .12) * 10. * smoothstep(150., 60., p.y);
  vec3 col = leer(uno, q).rgb;
  suma = vec3(0.); trazo = 0.;
  piedra(p, col, vec2(223., 346.), vec2(37., 53.), vec3(1., .42, .12), p0);
  piedra(p, col, vec2(435., 264.), vec2(30., 49.), vec3(.3, .8, 1.), p1);
  piedra(p, col, vec2(672., 178.), vec2(39., 46.), vec3(.4, .95, .5), p2);
  piedra(p, col, vec2(912., 264.), vec2(40., 47.), vec3(.6, .88, 1.), p3);
  piedra(p, col, vec2(1125., 347.), vec2(46., 54.), vec3(1., .8, .25), p4);
  // La hoja de la espada, cargada: el metal se pone celeste.
  vec2 e = p - vec2(790., 440.); float largo = dot(e, vec2(.655, -.756)), lado = abs(dot(e, vec2(.756, .655)));
  float hoja = (1. - smoothstep(15., 19., lado)) * smoothstep(-2., 6., largo) * (1. - smoothstep(142., 152., largo)) * smoothstep(.2, .45, col.b);
  col = mix(col, vec3(.45, .9, 1.) * (.55 + dot(col, vec3(.4))) , hoja * carga);
  float piel = 1. - .75 * smoothstep(.1, .35, col.r - col.b);
  // El resplandor del rayo sobre todo lo que lo rodea.
  float cerca = exp(-length((p - vec2(860., 360.)) / vec2(1., .9)) / 230.);
  col += col * vec3(.25, .8, 1.25) * piel * (carga * cerca * (.8 + .25 * sin(t * 23.)) + rayo * (.35 + .45 * cerca));
  gl_FragColor = vec4(col * (1. - trazo) + suma, 1.);
}`,
  mover(dar, t) { PIEDRAS.forEach((_, i) => dar(`p${i}`, prendida(t, i))); dar('carga', carga(t)); dar('rayo', pico(t, BAJA + 0.1, 0.05, 0.5) * 0.7 + pico(t, SUELTA, 0.04, 0.9)); },
  encima(c, t) {
    PIEDRAS.forEach(([x, y, rgb], i) => {
      const v = t - 0.9 - i * 0.6;
      brillo(c, x, y, 130, rgb, prendida(t, i) * 0.12 + pico(v, 0.2, 0.15, 0.5) * 0.5);
      onda(c, x, y, v / 0.8, 120, rgb);
    });
    const [px, py, rgb] = PIEDRAS[RAYO];
    onda(c, px, py, (t - ELIGE - 0.1) / 0.8, 190, rgb); onda(c, px, py, (t - ELIGE - 0.5) / 0.8, 190, rgb);
    // De la piedra a la espada, por arriba de él.
    const baja = tramo(t, BAJA - 0.12, BAJA) * (1 - tramo(t, BAJA + 0.55, BAJA + 0.85));
    if (baja > 0) { rayo(c, px, py - 20, 640, 96, t, 1, 4, baja); rayo(c, 640, 96, ...PUNTA, t, 2, 4, baja); rayo(c, px, py - 20, ...PUNTA, t, 3, 1.6, baja * 0.6); }
    const k = carga(t);
    brillo(c, 842, 380, 190, '80,190,255', k * 0.5);
    if (k > 0.05) for (let i = 0; i < 4; i++) { // chisporrotea en la hoja
      const n = azar(Math.floor(t * 9) + i * 17), m = azar(Math.floor(t * 9) + i * 29);
      const x = 795 + 88 * n, y = 436 - 104 * n; rayo(c, x, y, x + (m - 0.5) * 110, y + (azar(i + Math.floor(t * 9) * 3) - 0.5) * 100, t, i + 5, 1, k * 0.9);
    }
    // Y lo suelta: rayos para todos lados desde la punta.
    const suelta = tramo(t, SUELTA - 0.05, SUELTA) * (1 - tramo(t, SUELTA + 0.5, SUELTA + 1));
    if (suelta > 0) [[1010, 20], [760, 10], [1290, 130], [1330, 420], [560, 40], [1120, 610]].forEach((fin, i) => rayo(c, ...PUNTA, ...fin, t, i + 11, i < 3 ? 3.4 : 2.2, suelta));
    brillo(c, ...PUNTA, 420, '150,225,255', pico(t, SUELTA, 0.05, 0.8) * 0.5);
    onda(c, ...PUNTA, (t - SUELTA) / 0.9, 620, '130,215,255');
    saltan(c, ...PUNTA, t - SUELTA, 18, '#bff0ff', 460);
    suben(c, PIEDRAS[0][0], PIEDRAS[0][1] + 30, 60, t, 9, min(1, prendida(t, 0)));
  },
});

// --- Ascua y las alas ---
// La zorra lo acompaña; las alas se levantan del pasto, le llegan a la espalda con un destello, y vuela. El lugar es un cuadro y ellos son recortes.
const VOLANDO = [0, 0, 596, 397], PARADO = [615, 0, 189, 362], ALAS = [806, 0, 384, 160];
const SUBEN = 2.6, PUESTAS = 4.2, DESPEGA = 5, BAJA_YA = 11;
const enElAire = (t) => tramo(t, DESPEGA, DESPEGA + 1.5) * (1 - tramo(t, BAJA_YA, BAJA_YA + 1.1));
/** El que vuela, de a tiras paradas: cuanto más lejos del cuerpo, más sube y baja; así aletea sin despegarse. */
function aletea(c, hoja, x, y, fuerza) {
  const [, , w, h] = VOLANDO, PASO = 4;
  for (let i = 0; i < w; i += PASO) {
    const punta = max(0, Math.abs(i - 273) - 80);
    c.drawImage(hoja, i, 0, PASO + 0.6, h, x + i, y + fuerza * punta ** 1.25 * 0.16, PASO + 0.6, h);
  }
}

export const PINTURA_ASCUA = pintada({
  cuadro: CUADRO, fotos: ['heroe-ascua-fondo'], piezas: 'heroe-ascua-piezas',
  camara: (t) => { const aire = enElAire(t); return { y: 400 - 55 * aire, cerca: 1.06 - 0.05 * aire, dx: 10 }; },
  fragmento: `
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p;
  // El fuego de la cola y las orejas ondula; la cola se mece y los yuyos de adelante también.
  float cola = zona(p, vec2(332., 440.), vec2(70., 90.)), orejas = zona(p, vec2(452., 352.), vec2(75., 40.));
  q += vec2(sin(p.y * .06 + t * 6.5), cos(p.x * .05 + t * 5.)) * vec2(4., 2.) * cola * smoothstep(520., 400., p.y);
  q += vec2(sin(p.y * .12 + t * 8.) * 2.4, 0.) * orejas * smoothstep(385., 355., p.y);
  q.x += sin(t * 1.5) * 5. * cola * smoothstep(570., 430., p.y);
  float yuyos = smoothstep(560., 756., p.y) * smoothstep(330., 620., abs(p.x - 672.));
  q.x += sin(t * 1.2 + p.x * .01) * 7. * yuyos * smoothstep(756., 600., p.y);
  q.x += sin(t * .12) * 10. * smoothstep(260., 120., p.y);
  vec3 col = leer(uno, q).rgb;
  float late = .5 + .5 * sin(t * 7.) * sin(t * 4.3);
  col += col * vec3(1., .55, .2) * (.1 + .12 * late) * exp(-pow(length((p - vec2(390., 510.)) * vec2(1., 1.25)) / 210., 2.));
  gl_FragColor = vec4(col, 1.);
}`,
  mover() {},
  encima(c, t, hoja) {
    suben(c, 335, 425, 46, t, 10, 0.9); suben(c, 452, 355, 26, t + 3, 6, 0.8);
    const aire = enElAire(t), tiene = t >= PUESTAS;
    const viaje = tramo(t, SUBEN, PUESTAS), respira = sin(t * 2.2) * 1.6;
    if (!tiene) {
      // Parado, esperando; las alas brillan en el pasto y después van hacia él.
      const [sx, sy, w, h] = PARADO;
      const x = 965 + (690 - 965) * viaje, y = 533 + (415 - 533) * viaje - sin(viaje * PI) * 150, tam = 1 - 0.5 * viaje;
      for (let i = 1; i < 8; i++) { const k = viaje - i * 0.05; if (k > 0) brillo(c, 965 - 275 * k, 533 - 118 * k - sin(k * PI) * 150, 90 - i * 8, '255,226,150', 0.3 - i * 0.03); }
      brillo(c, x, y, 230, '255,226,150', 0.16 + 0.08 * sin(t * 3) + 0.4 * tramo(t, SUBEN - 1, SUBEN + 0.3));
      c.save(); c.translate(x, y + (viaje ? 0 : sin(t * 3) * 1.5)); c.rotate(-0.9 * viaje + sin(t * 16) * 0.05 * viaje); c.scale(tam, tam); c.drawImage(hoja, ALAS[0], ALAS[1], ALAS[2], ALAS[3], -ALAS[2] / 2, -ALAS[3] / 2, ALAS[2], ALAS[3]); c.restore();
      c.drawImage(hoja, sx, sy, w, h, 573, 232 + respira, w, h - respira);
      brillo(c, 690, 400, 300, '255,240,200', 0.95 * tramo(t, PUESTAS - 0.25, PUESTAS));
    } else {
      // Con impulso al despegar, parejo en el aire.
      const sube = pico(t, DESPEGA + 0.5, 0.6, 1.2), ritmo = t * 5.2;
      const y = 139 + 56 - 82 * aire + sin(t * 1.6) * 13 * aire + 12 * pico(t, DESPEGA, 0.35, 0.3) - cos(ritmo) * 5 * aire;
      const x = 425 + sin(t * 0.8 - 4) * 34 * aire;
      brillo(c, x + 273, y + 190, 360, '255,226,150', 0.12 + 0.05 * sin(t * 3));
      aletea(c, hoja, x, y, sin(ritmo) * (0.18 + 0.5 * aire + 0.5 * sube));
      brillo(c, 698, 400, 420, '255,240,200', max(0, 1 - (t - PUESTAS) / 0.7));
      onda(c, 698, 400, (t - PUESTAS) / 0.9, 360, '255,236,190');
      onda(c, 715, 585, (t - DESPEGA - 0.1) / 0.8, 240, '190,230,220');
      // Plumas que se sueltan.
      for (let i = 0; i < 9; i++) {
        const v = (t - PUESTAS - 0.1 - azar(i) * 2.4) / 3.4;
        if (v <= 0 || v >= 1) continue;
        c.save(); c.globalAlpha = sin(v * PI); c.translate(500 + azar(i + 20) * 400 + sin(v * 9 + i) * 26, 260 + v * 330); c.rotate(sin(v * 9 + i) * 0.8);
        c.fillStyle = '#fff3d2'; c.beginPath(); c.ellipse(0, 0, 11, 3.6, 0, 0, 7); c.fill(); c.restore();
      }
    }
    telon(c, t, 13);
  },
});
/** Abre y cierra en negro, para que al repetirse no salte. */
function telon(c, t, dura) {
  const k = max(1 - tramo(t, 0, 0.5), tramo(t, dura - 0.6, dura - 0.05));
  if (k > 0) { c.fillStyle = `rgba(4,6,12,${k})`; c.fillRect(0, 0, ...CUADRO); }
}

// --- El portal ---
// Los símbolos se prenden desde arriba, se abre la luz en el medio, y él camina hasta cruzarla.
const MEDIO = [685, 341];
const ABRE = 2.2, CAMINA = 4, CRUZA = 7.2;
const FUEGOS = [[213, 540, 74], [326, 468, 52], [1025, 466, 52], [1135, 545, 74], [937, 595, 86]];

export const PINTURA_PORTAL = pintada({
  cuadro: CUADRO, fotos: ['heroe-portal-1', 'heroe-portal-2'], piezas: 'heroe-portal-piezas',
  camara: (t) => ({ y: 378 - 10 * tramo(t, ABRE, 4), cerca: 1.01 + 0.12 * tramo(t, CAMINA, CRUZA + 1), dx: 10 * tramo(t, CAMINA, CRUZA) }),
  fragmento: `
uniform float runas, abre, pulso;
void main() {
  vec2 p = vista.xy + v * vista.zw, q = p, c = vec2(${MEDIO[0]}., ${MEDIO[1]}.);
  float f = 0.;
  ${FUEGOS.map(([x, y, r]) => `f += zona(p, vec2(${x}., ${y - Math.round(r * 0.35)}.), vec2(${Math.round(r * 0.62)}., ${r}.)) * smoothstep(${y + Math.round(r * 0.42)}., ${y - Math.round(r * 0.3)}., p.y);`).join('\n  ')}
  q += vec2(sin(p.y * .07 + t * 8. + p.x * .01), cos(p.y * .05 + t * 6.) * .5) * 5. * f;
  float yuyos = smoothstep(600., 756., p.y) * smoothstep(380., 620., abs(p.x - 672.));
  q.x += sin(t * 1.2 + p.x * .01) * 7. * yuyos * smoothstep(756., 620., p.y);
  q.x += sin(t * .12) * 10. * smoothstep(150., 60., p.y);
  vec2 d = (p - c) / vec2(155., 160.);
  float r = length(d), vuelta = abs(atan(d.x, -d.y)) / 3.14159;
  vec3 a = leer(uno, q).rgb, b = leer(dos, q).rgb;
  // La piedra: el resplandor baja por los dos lados del aro. Lo demás se ilumina cuando se abre.
  float aro = smoothstep(.96, 1.02, r) * (1. - smoothstep(1.68, 1.8, r));
  float luz = mix(abre * smoothstep(1.2, 1.5, r), smoothstep(vuelta - .1, vuelta + .02, runas * 1.15), aro);
  vec3 col = mix(a, b, luz);
  col += max(vec3(0.), b - a) * aro * luz * pulso * .5;
  // Adentro: el remolino, que gira más rápido en el medio y se ensancha desde el centro.
  float ang = t * .9 + .5 * (1. - min(r, 1.)) * sin(t * .7);
  vec2 g = vec2(d.x * cos(ang) - d.y * sin(ang), d.x * sin(ang) + d.y * cos(ang)) * .94;
  vec3 giro = leer(dos, c + g * vec2(150., 156.)).rgb * (1. + .16 * pulso);
  float ancho = abre * 1.04 + (ruido(vec2(vuelta * 9., t * 2.)) - .5) * .25 * sin(abre * 3.14);
  float hay = (1. - smoothstep(ancho - .07, ancho + .01, r)) * (1. - smoothstep(.94, 1., r)) * step(.01, abre);
  col = mix(col, giro, hay);
  col += vec3(1., .85, .5) * exp(-pow((r - ancho) * 14., 2.)) * sin(abre * 3.14) * (1. - smoothstep(.98, 1.06, r));
  gl_FragColor = vec4(col, 1.);
}`,
  mover(dar, t) { dar('runas', tramo(t, 0.7, ABRE + 0.2)); dar('abre', tramo(t, ABRE, ABRE + 1.3)); dar('pulso', 0.5 + 0.5 * sin(t * 2.6) + 2 * pico(t, CRUZA, 0.15, 0.9)); },
  encima(c, t, hoja) {
    const abre = tramo(t, ABRE, ABRE + 1.3);
    FUEGOS.forEach(([x, y, r], i) => { brillo(c, x, y - r * 0.2, r * 2.3, '255,150,50', 0.16 + 0.05 * sin(t * 9 + i * 2) * sin(t * 5 + i)); suben(c, x, y - r * 0.2, r * 0.6, t + i * 2, 7, 0.8); });
    brillo(c, ...MEDIO, 460, '255,214,130', abre * (0.2 + 0.04 * sin(t * 2.6)));
    onda(c, ...MEDIO, (t - ABRE - 0.7) / 1, 520, '255,226,150');
    // Lo que el portal chupa: motas que caen en espiral.
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const v = (t * (0.22 + azar(i) * 0.16) + azar(i + 50)) % 1, a = azar(i + 90) * 7 + v * 4, r = 330 * (1 - v) + 20;
      c.fillStyle = `rgba(255,232,170,${abre * sin(v * PI) * 0.8})`; c.beginPath(); c.arc(MEDIO[0] + cos(a) * r, MEDIO[1] + sin(a) * r * 0.95, 1.5 + azar(i + 9) * 2.5, 0, 7); c.fill();
    }
    c.restore();
    // Él: del pasto al aro, más chico a medida que se aleja, y se deshace en luz.
    const anda = tramo(t, CAMINA, CRUZA), entra = tramo(t, CRUZA - 0.35, CRUZA + 0.15);
    if (entra < 1) {
      const tam = 1 - 0.36 * anda, paso = anda > 0 && anda < 1 ? t * 8 : 0;
      const x = 443 + (MEDIO[0] - 443) * anda, pies = 688 - 196 * anda - Math.abs(sin(paso)) * 7 * tam;
      c.fillStyle = `rgba(2,8,12,${0.35 * (1 - entra)})`; c.beginPath(); c.ellipse(x, 688 - 196 * anda, 62 * tam, 11 * tam, 0, 0, 7); c.fill();
      c.save(); c.globalAlpha = 1 - entra; c.translate(x, pies); c.rotate(sin(paso) * 0.045); c.scale(tam, tam); c.drawImage(hoja, -hoja.width / 2, -hoja.height + 4); c.restore();
      brillo(c, x, pies - 150 * tam, 170 * tam, '255,226,150', 0.5 * tramo(t, CRUZA - 1, CRUZA));
    }
    brillo(c, ...MEDIO, 560, '255,244,214', 0.95 * pico(t, CRUZA + 0.05, 0.3, 1));
    onda(c, ...MEDIO, (t - CRUZA - 0.05) / 1.1, 620, '255,236,190');
    telon(c, t, 12);
  },
});
