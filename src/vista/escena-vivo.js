// "Alguien sigue vivo": tres dibujos que calzan justo (atado, llega el farol, libre), movidos por partes. Lo que se dobla (cabeza,
// sogas, manos, ramas) y la luz los hace la placa de video; lo que vuela (el farol, el escudo, la espada) son recortes que van encima.
// Todas las medidas son sobre un cuadro de 1672 x 941. Lo que comparte con las otras escenas pintadas está en `escena-pintada.js`.
import { brillo, pico, pintada, saltan, tramo } from './escena-pintada.js';
import { ALTO, ANCHO, ojosEnLoNegro } from './ojos-tinieblas.js';

const { sin, cos, max, PI, exp } = Math;

/** Los momentos de la escena, en segundos. */
export const MOMENTOS = { fuerza: [1.1, 3.6], rendido: 5, farol: 7.2, llega: 10.4, corta: 11.8, armas: 13.2, libre: 14.7 };
const M = MOMENTOS;
const FAROL = { x: 638, y: 350, alcance: 425 };
const HEROE_Y = 480;
// En `vivo-piezas.webp`: [x, y, ancho, alto] del recorte, y dónde va en el cuadro.
const PIEZAS = { farol: [0, 0, 76, 127, 590.9, 265], escudo: [0, 129, 102, 58, 885.8, 610.8], espada: [0, 189, 118, 59, 976.6, 624.5], piso: [0, 250, 250, 104, 864.6, 592.2] };
const K = ANCHO / 1344; // los recortes están al tamaño de los dibujos

const FRAGMENTO = `
uniform vec4 heroe;  // tironeo a los costados, cabeza que cae, párpados, respiración
uniform vec4 cambio; // fondo con el farol puesto, sogas cortadas, libre, sogas que aletean
uniform vec4 farol;  // dónde está, cuánto alumbra, cuánto se hunden las manos
uniform vec3 rayos;
vec2 mano(vec2 p, vec2 c, vec2 eje, float i) {
  float w = zona(p, c, vec2(78., 84.)) * (1. - smoothstep(638., 672., p.y));
  float abre = sin(t * 1.7 + i * 2.) * .5 + sin(t * 2.9 + i) * .3;
  vec2 d = gira(p, eje, (sin(t * 1.1 + i * 3.) * .10 + sin(t * 2.3 + i) * .04));
  d.x -= (p.x - c.x) * abre * .16 * smoothstep(640., 560., p.y);
  d.y -= (p.y - eje.y) * (.05 * sin(t * 1.3 + i) - farol.w * .34);
  return d * w;
}
void main() {
  vec2 p = vista.xy + v * vista.zw;
  vec2 q = p;
  q += mano(p, vec2(432., 600.), vec2(400., 668.), 0.) + mano(p, vec2(1262., 602.), vec2(1292., 668.), 1.7);
  float agua = zona(p, vec2(430., 688.), vec2(215., 48.)) + zona(p, vec2(1290., 684.), vec2(190., 46.));
  q.x += sin(p.y * .32 - t * 2.6) * 1.8 * agua * smoothstep(655., 690., p.y);
  float rama = (1. - smoothstep(180., 400., p.y)) * smoothstep(90., 330., abs(p.x - 840.));
  q += vec2(sin(t * .8 + p.x * .008), cos(t * .63 + p.x * .011)) * vec2(3., 2.2) * rama;
  // El farol ya quieto sigue flotando.
  float flota = zona(p, vec2(638., 345.), vec2(80., 112.));
  vec2 qf = q - vec2(sin(t * .9) * 2., sin(t * 1.6) * 5.) * flota;

  // Atado: tira de las sogas, se le cae la cabeza, pestañea.
  float cuerpo = zona(p, vec2(846., 505.), vec2(150., 84.));
  vec2 q1 = q - vec2(heroe.x * 7., heroe.w * 2.) * cuerpo;
  float cab = zona(p, vec2(848., 415.), vec2(92., 88.));
  q1 += (gira(p, vec2(842., 480.), -heroe.y * .36 - heroe.x * .07) - vec2(heroe.x * 4., heroe.y * 16. + heroe.w * 2.)) * cab;
  vec4 a = leer(uno, q1);
  for (int i = 0; i < 2; i++) {
    vec2 o = q1 - vec2(i == 0 ? 850. : 879., 431.);
    float tapa = (1. - smoothstep(11., 14., length(o))) * smoothstep(.25, .8, heroe.z);
    vec3 piel = leer(uno, vec2(min(q1.x, 878.), 452.)).rgb;
    float raya = 1. - smoothstep(1.2, 2.6, abs(o.y - 2. + o.x * o.x * .035)); raya *= 1. - smoothstep(6., 9., abs(o.x));
    a.rgb = mix(a.rgb, mix(piel, vec3(.09, .05, .04), raya), tapa);
  }
  // La luz del farol mientras viene: calienta lo que toca.
  vec2 df = (p - farol.xy) * vec2(1., 1.12);
  float g = farol.z * exp(-dot(df, df) / 78000.);
  float claro = 1. - .72 * smoothstep(.2, .8, a.g);
  vec3 tibio = a.rgb * (1. + g * claro * vec3(.85, .54, .13)) + g * vec3(.05, .025, 0.);

  // Las sogas cortadas aletean en las puntas.
  vec2 q2 = qf - vec2(0., heroe.w * 2.5) * cuerpo;
  float puntas = zona(p, vec2(1010., 480.), vec2(62., 78.)) + zona(p, vec2(636., 535.), vec2(48., 40.));
  q2.y += sin(t * 9. + p.x * .06) * 7. * cambio.w * puntas;
  vec4 b = leer(dos, q2);
  float enHeroe = max(caja(p, vec2(706., 330.), vec2(1090., 628.), 10.), caja(p, vec2(585., 448.), vec2(1090., 628.), 10.));
  vec3 col = mix(tibio, b.rgb, mix(cambio.x, cambio.y, enHeroe));

  // Libre: respira firme, y la capa se mueve.
  float todo = zona(p, vec2(850., 480.), vec2(175., 165.));
  vec2 q3 = qf + vec2(0., (p.y - 622.) * .016 * heroe.w) * todo;
  q3 += vec2(sin(t * 3.1 + p.y * .05), sin(t * 3.9 + p.x * .07) * 1.3) * 3.2 * zona(p, vec2(690., 512.), vec2(40., 40.));
  col = mix(col, leer(tres, q3).rgb, cambio.z);

  // Los rayos: brillan de a ratos.
  float cielo = 1. - smoothstep(400., 470., p.y);
  float r1 = cielo * (1. - smoothstep(380., 470., p.x)), r2 = cielo * smoothstep(1040., 1100., p.x) * (1. - smoothstep(1310., 1360., p.x)), r3 = cielo * smoothstep(1330., 1400., p.x);
  float rojo = smoothstep(.02, .30, col.r - col.g), lila = smoothstep(.10, .42, col.b - col.g);
  col *= 1. + rojo * (r1 * (rayos.x - 1.) + r3 * (rayos.z - 1.)) + lila * r2 * (rayos.y - 1.);
  gl_FragColor = vec4(col, 1.);
}`;

/** Por dónde anda el farol: entra por la izquierda, flotando, y se queda. */
function dondeFarol(t) {
  const k = tramo(t, M.farol, M.llega), falta = 1 - k;
  return { x: FAROL.x - falta * 760, y: FAROL.y + sin(t * 1.6) * 5 * k + sin(k * PI * 2) * 12 + falta * 60, gira: cos(t * 1.9) * 0.1 * falta };
}
const relampago = (t, i) => { const v = (t * 0.41 + i * 0.37) % 1; return 0.55 + 1.15 * exp(-v * 9) * (0.6 + 0.4 * sin(t * 47 + i)) + 0.5 * exp(-(((v - 0.22) / 0.03) ** 2)) + 0.08 * sin(t * 5 + i * 2); };

function pieza(c, hoja, [sx, sy, w, h, x, y], { dx = 0, dy = 0, gira = 0, tam = 1, alfa = 1 } = {}) {
  const [an, al] = [w * K, h * K];
  c.save(); c.globalAlpha *= alfa; c.translate(x + an / 2 + dx, y + al / 2 + dy); c.rotate(gira); c.scale(tam, tam);
  c.drawImage(hoja, sx, sy, w, h, -an / 2, -al / 2, an, al); c.restore();
}
const golpe = (t) => pico(t, M.corta, 0.02, 0.45) + pico(t, M.libre, 0.02, 0.6) * 1.6;
/** La cámara se arrima despacio y se sacude en los golpes. */
const camara = (t) => ({ y: HEROE_Y, cerca: 1.02 + 0.05 * tramo(t, 0, M.libre) + golpe(t) * 0.012, dx: sin(t * 61) * golpe(t) * 3, dy: cos(t * 53) * golpe(t) * 3 });
const alumbra = (t) => tramo(t, M.farol + 0.3, M.llega);

function mover(dar, t) {
  const f = dondeFarol(t), luz = alumbra(t), corto = tramo(t, M.corta, M.corta + 0.16), libre = tramo(t, M.libre - 0.05, M.libre + 0.12);
  const tira = M.fuerza.reduce((n, a, i) => n + pico(t, a + 0.9, 0.9, 0.7) * (1 - i * 0.35), 0) + tramo(t, M.llega, M.corta) * 0.9;
  const cae = tramo(t, M.rendido, M.rendido + 0.9) * (1 - tramo(t, M.farol + 0.8, M.llega - 0.7)) + pico(t, 2.9, 0.4, 0.5) * 0.35;
  const parpado = max(pico(t, 0.7, 0.09, 0.14), pico(t, 2.2, 0.3, 0.6), pico(t, 4.6, 0.3, 0.5), tramo(t, M.rendido + 0.4, M.rendido + 1) * (1 - tramo(t, M.farol + 0.9, M.farol + 1.4)), tramo(t, M.llega - 0.6, M.llega));
  dar('heroe', tira * sin(t * 15) * 0.55 + tira * sin(t * 3.7) * 0.6, cae, parpado, sin(t * (t < M.libre ? 2.6 : 2)));
  dar('cambio', tramo(t, M.llega, M.llega + 0.7), corto, libre, exp(-max(0, t - M.corta) * 1.1));
  dar('farol', f.x, f.y, luz * (1 + sin(t * 11) * 0.03 + sin(t * 7.3) * 0.03), pico(t, M.llega - 0.6, 1.2, 2.5));
  dar('rayos', relampago(t, 0), relampago(t, 1.3), relampago(t, 2.1));
}

function encima(c, t, hoja) {
  const f = dondeFarol(t), luz = alumbra(t);
  ojosEnLoNegro(c, t, luz ? { ...FAROL, x: f.x, y: f.y, alcance: FAROL.alcance * luz } : null);
  if (t > M.farol && t < M.llega + 0.8) {
    brillo(c, f.x, f.y + 20, 210, '255,176,80', 0.5 * (1 - tramo(t, M.llega, M.llega + 0.7)));
    pieza(c, hoja, PIEZAS.farol, { dx: f.x - FAROL.x, dy: f.y - FAROL.y, gira: f.gira, alfa: 1 - tramo(t, M.llega + 0.55, M.llega + 0.8) });
  }
  if (t > M.llega) brillo(c, f.x, f.y + 20, 170, '255,176,80', 0.1 + sin(t * 8.3) * 0.025 + sin(t * 5.1) * 0.025);

  // El escudo y la espada se levantan del piso y vuelan a sus manos.
  if (t > M.armas && t < M.libre + 0.1) {
    pieza(c, hoja, PIEZAS.piso);
    const sube = tramo(t, M.armas, M.armas + 0.6), va = tramo(t, M.armas + 0.55, M.libre) ** 1.6, vibra = sin(t * 30) * 2 * sube * (1 - va);
    for (const [cual, dx, dy, gira] of [['escudo', -155, -105, -0.5], ['espada', -80, -150, -0.65]]) {
      const [, , an, al, x, y] = PIEZAS[cual], ddx = dx * va + vibra, ddy = -46 * sube * (1 - va) + dy * va - sin(va * PI) * 60;
      brillo(c, x + an * K / 2 + ddx, y + al * K / 2 + ddy, 120, '255,205,110', 0.55 * sube);
      pieza(c, hoja, PIEZAS[cual], { dx: ddx, dy: ddy, gira: gira * va, tam: 1 + 0.06 * sube });
    }
  }
  for (const [x, y] of [[715, 500], [945, 470]]) { brillo(c, x, y, 130, '255,214,140', pico(t, M.corta, 0.03, 0.35)); saltan(c, x, y, t - M.corta, 9, '#d8a867', 230); }
  const flash = pico(t, M.libre, 0.12, 0.7);
  brillo(c, 850, 490, 520, '255,214,130', flash * 0.7); brillo(c, 850, 490, 190, '255,250,225', flash * 0.75);
  saltan(c, 850, 480, t - M.libre, 16, '#ffd27a', 420);
  // Un destello que recorre la espada, cada tanto.
  const filo = t > M.libre + 1 ? ((t - M.libre - 1) % 4.5) / 0.5 : 2;
  if (filo < 1) brillo(c, 940 + 55 * filo, 495 - 95 * filo, 34, '255,255,255', sin(filo * PI) * 0.9);
}

export const VIVO = pintada({ cuadro: [ANCHO, ALTO], fotos: ['vivo-1', 'vivo-2', 'vivo-3'], piezas: 'vivo-piezas', fragmento: FRAGMENTO, camara, mover, encima });
