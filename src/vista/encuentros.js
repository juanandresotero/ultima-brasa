// Los dos encuentros de la cárcel vistos desde arriba: la Llavera, que camina a tientas, y la mano que busca una luz.
import { LLAVERA, MANO } from '../datos.js';
import { medio, T } from './base.js';
import { CRIATURAS, CUADROS } from './criaturas.js';
import { marcarLugares } from './cueva.js';

const { sin, cos, PI, max, min } = Math;
const [NOCHE, FILO, BRILLO] = [0x070a18, 0x3d57a8, 0x8fb4ff]; // los colores del Dueño: es suya
const en = (o, mezcla) => [o.antesX + (o.x - o.antesX) * mezcla, o.antesY + (o.y - o.antesY) * mezcla];

export function dibujarLlavera({ criaturas, frente, destellos }, estado, { mezcla, reloj, efectos, ver }) {
  const l = estado.llavera;
  if (!l || !ver(l.x, l.y)) return;
  const [cx, cy] = en(l, mezcla);
  const yo = efectos.cuerpo(l, cx, cy);
  const avance = Math.hypot(cx - yo.x, cy - yo.y);
  if (avance < 2) yo.paso = (yo.paso + (avance / 0.7) * CUADROS) % CUADROS;
  yo.quieto = avance > 0.0004 ? 0 : yo.quieto + 1;
  const lado = efectos.mirarA(l.id, yo.quieto ? 0 : cx - yo.x, 1);
  Object.assign(yo, { x: cx, y: cy });
  const pose = l.agachada ? 'agachada' : l.llego ? 'prendida' : 'paso';
  const f = yo.quieto < 5 ? Math.floor(yo.paso) : 0;
  const [x, y] = [medio(cx) + (l.agachada ? sin(reloj * 38) * 0.7 : 0), medio(cy)];
  criaturas.criatura(`c-llavera-${pose}-${f}`, (c) => CRIATURAS.llavera.pintar(c, f, pose), x, y, lado, 1.15, { sx: 1, sy: 1, alfa: 1, blanco: false, tinte: null, vuelco: 0 });
  if (l.llego) destellos.fillStyle(0xff9d3c, 0.12 + sin(reloj * 5) * 0.03).fillCircle(x + lado * 17, y - 8, 34);
  if (l.llego || !l.vista) return;
  // Hasta dónde la acompaña el héroe: si se corta, deja de caminar.
  const h = estado.heroe;
  const sigue = Math.hypot(h.x - l.x, h.y - l.y) <= LLAVERA.sigue;
  if (!sigue) frente.lineStyle(2, 0xffe2a1, 0.5 * (1 - ((reloj * 0.6) % 1))).strokeEllipse(x, y + 10, 30 + ((reloj * 0.6) % 1) * LLAVERA.sigue * 2 * T, 16 + ((reloj * 0.6) % 1) * LLAVERA.sigue * 1.3 * T);
}

// Los dedos: [hacia dónde se abre, largo, dónde nace en la palma]. El último es el pulgar.
const DEDOS = [[-0.42, 74, -0.62], [-0.14, 92, -0.22], [0.12, 88, 0.18], [0.38, 70, 0.56], [1.25, 58, 1.3]];

/** La mano, hecha de noche. `rumbo`: hacia dónde apunta; `cierra`: de 0, abierta, a 1, puño; `alfa`: cuánto se la ve. */
function pintarMano(g, x, y, rumbo, cierra, alfa, reloj) {
  const punto = (a, d, desde = [x, y]) => [desde[0] + cos(a) * d, desde[1] + sin(a) * d * 0.82]; // vista un poco de costado, como todo
  // El brazo viene de lo oscuro y se pierde.
  for (let i = 9; i >= 0; i--) g.fillStyle(NOCHE, alfa * 0.62 * (1 - i / 10)).fillCircle(...punto(rumbo + PI + sin(reloj * 0.9 + i * 0.35) * 0.12, 30 + i * 24), 31 + i * 2.5);
  const dedos = DEDOS.map(([abre, largo, nace], i) => {
    const tiembla = sin(reloj * 2.3 + i * 1.4) * 0.09 * (1 - cierra);
    const base = punto(rumbo + nace, 36);
    const a = rumbo + abre * (1 - cierra * 0.55) + tiembla;
    const nudillo = punto(a, largo * 0.52, base);
    const punta = punto(a + (i === 4 ? -1 : 1) * tiembla * 2 - (i === 4 ? 1.1 * cierra : 0), largo * (0.55 - cierra * 0.75), nudillo); // al cerrarse, la punta vuelve sobre la palma
    return [base, nudillo, punta];
  });
  // Primero todo el filo y después todo lo de adentro: queda una sola silueta, sin costuras en las articulaciones.
  for (const [mas, tinte, k] of [[9, BRILLO, 0.1], [4, FILO, 0.9], [0, NOCHE, 1]]) {
    g.fillStyle(tinte, k * alfa).fillEllipse(x, y, 88 + mas, 76 + mas);
    for (const [base, nudillo, punta] of dedos) for (const [a, b, ancho] of [[base, nudillo, 19 + mas], [nudillo, punta, 13 + mas]]) g.lineStyle(ancho, tinte, k * alfa).lineBetween(...a, ...b).fillCircle(...a, ancho / 2).fillCircle(...b, ancho / 2);
  }
  for (const [, nudillo, punta] of dedos) g.lineStyle(2, FILO, 0.7 * alfa).strokeCircle(...nudillo, 4).fillStyle(BRILLO, 0.6 * alfa).fillCircle(...punta, 3);
  for (let i = 0; i < 7; i++) g.fillStyle(0xdfe9ff, (0.4 + sin(reloj * 2 + i * 2) * 0.35) * alfa).fillCircle(...punto(i * 2.4, 6 + ((i * 17) % 28)), 1.3); // tiene la noche adentro
}

export function dibujarMano({ frente, bajo }, estado, { mezcla, reloj, efectos }) {
  const m = estado.mano;
  if (!m) return;
  const [cx, cy] = en(m, mezcla);
  const yo = efectos.cuerpo(m, cx, cy);
  const blanco = m.carga?.puntos[0] ?? estado.heroe;
  const quiere = Math.atan2(blanco.y - cy, blanco.x - cx);
  yo.rumbo = (yo.rumbo ?? quiere) + Math.atan2(sin(quiere - (yo.rumbo ?? quiere)), cos(quiere - (yo.rumbo ?? quiere))) * 0.08;
  if (m.carga) marcarLugares(frente, m.carga, estado.tiempo);
  const listo = m.carga ? min(1, (estado.tiempo - m.carga.desde) / (m.carga.hasta - m.carga.desde)) : 0;
  const cierra = listo > 0.75 ? (listo - 0.75) * 4 : max(0, 1 - max(0, estado.tiempo - (m.golpeEn - MANO.descansa)) * 1.2) * (m.golpeEn ? 1 : 0); // cae de golpe y se vuelve a abrir despacio
  const alza = m.carga ? sin(min(1, listo / 0.75) * PI * 0.5) * 26 * (1 - cierra) : 0;
  const alfa = min(1, (estado.tiempo - (m.hasta - MANO.dura)) / 0.9, max(0.25, (m.hasta - estado.tiempo) / 2));
  bajo.fillStyle(0x000000, 0.35 * alfa).fillEllipse(medio(cx), medio(cy) + 12, 150, 96);
  pintarMano(frente, medio(cx), medio(cy) - 14 - alza, yo.rumbo, cierra, alfa, reloj);
}

/** Quien mira desde lejos, en lo oscuro. No hace nada: cuando el héroe se acerca, ya no está. */
export function dibujarSilueta(g, x, y, alfa, edad, mira) {
  const [alto, ancho] = [66, 13 + sin(edad * 1.1) * 0.8];
  for (const [k, tinte, a] of [[4, FILO, 0.35], [1.5, 0x1a2550, 0.9], [0, 0x04050c, 1]]) {
    g.fillStyle(tinte, a * alfa).fillPoints([[-ancho - k, 6 + k], [-ancho * 0.72 - k, -alto * 0.55], [-ancho * 0.8 - k, -alto * 0.74 - k], [0, -alto * 0.86 - k], [ancho * 0.8 + k, -alto * 0.74 - k], [ancho * 0.72 + k, -alto * 0.55], [ancho + k, 6 + k]].map(([px, py]) => ({ x: x + px, y: y + py })), true);
    g.fillEllipse(x, y - alto * 0.94, 13 + k * 2, 17 + k * 2);
    for (const l of [-1, 1]) g.lineStyle(3.4 + k * 2, tinte, a * alfa).lineBetween(x + l * ancho * 0.8, y - alto * 0.7, x + l * (ancho + 4), y - 12 + sin(edad + l) * 1.5); // los brazos, demasiado largos
  }
  if (edad % 3.7 < 0.14) return; // parpadea
  for (const l of [-1, 1]) g.fillStyle(0x8fb4ff, 0.25 * alfa).fillCircle(x + l * 2.7 + mira, y - alto * 0.95, 4).fillStyle(0xe6f0ff, alfa).fillCircle(x + l * 2.7 + mira, y - alto * 0.95, 1.4);
}
