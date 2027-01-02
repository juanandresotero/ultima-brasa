// El héroe y Ascua en el mapa: eligen su pose, miran hacia donde van y muestran su estado.
import { miedo } from '../reglas/mascota.js';
import { EVOLUCIONES, HEROE } from '../datos.js';
import { apuroDeVida, atributosHeroe, evolucion } from '../reglas/heroe.js';
import { conEscudo, enLaOtra } from '../reglas/vocacion.js';
import { dibujarHeredado } from './heredado.js';
import { dibujarPrestado } from './esencias.js';
import { barra, COLOR, medio } from './base.js';
import { CUADROS, pintarAlas, pintarHeroe, pintarZorro } from './criaturas.js';
import { ESTADO_MAPA, losQueDuran } from './poderes-mapa.js';
import { TACTIL } from './tactil.js';

const KI = 0x7fd4ff;
/** Color de cada nivel de equipo, de la madera a la luz celestial. */
export const GRADO_COLOR = [0x8f6a42, 0xb08a5c, 0xaab4b8, 0xdfe6ea, 0xc58bff, 0xff9d3c, 0xbfe6ff, 0xfff0a8];
const AURA = [0xffb658, 0xffb658, 0xffc46b, 0xc58bff, 0xff9d3c];

export const comoSeVe = ({ nivel, piezas, traje, vocacion, sexo }) => ({
  traje, vocacion, sexo, mano: conEscudo({ piezas }) ? 'escudo' : enLaOtra(piezas), clase: piezas.arma?.clase ?? 'espada',
  etapa: EVOLUCIONES.indexOf(evolucion({ nivel })), arma: piezas.arma?.grado ?? 0, armadura: piezas.armadura?.grado ?? 0,
});
/** Un nombre distinto para cada aspecto: con él se guarda el dibujo ya hecho. */
export const claveAspecto = (d) => [d.etapa, d.clase, d.arma, d.armadura, d.traje ?? 'n', d.vocacion ?? 'n', d.sexo ?? 'n', d.mano].join('-');
export const lugar = (o, mezcla) => [medio(o.antesX + (o.x - o.antesX) * mezcla), medio(o.antesY + (o.y - o.antesY) * mezcla)];

export function dibujarHeroe({ bajo, bichos, criaturas, frente, destellos }, estado, { mezcla, reloj, efectos }) {
  const h = estado.heroe;
  if (!h || h.muertoHasta) return;
  const [x, y] = lugar(h, mezcla);
  const d = comoSeVe(h);
  const modelo = (pose, f) => [`c-heroe-${claveAspecto(d)}-${pose}-${f}`, (c) => pintarHeroe(c, d, f, pose)];
  if (h.cautivo) {
    criaturas.criatura(...modelo('atado', 0), x, y, 1);
    const late = 0.5 + Math.sin(reloj * 2) * 0.5; // su brasa late apenas: se alcanza a ver desde la oscuridad
    frente.fillStyle(0xffb658, 0.1 + late * 0.14).fillCircle(x, y - 6, 15 + late * 7);
    frente.fillStyle(COLOR.claro, 0.5 + late * 0.4).fillCircle(x, y - 6, 2.5);
    return;
  }
  const a = atributosHeroe(h);
  const { vidaMax, kiMax, luzMax } = a;
  // El aura es su luz: al principio no se ve, y aparece a medida que crece su ki.
  const brillo = ((luzMax - HEROE.luzInicial) / (HEROE.luzMax - HEROE.luzInicial)) * (h.ki / kiMax);
  if (brillo > 0.02) bichos.fillStyle(AURA[d.etapa], 0.2 * brillo).fillCircle(x, y - 4, 16 + 22 * brillo);
  const pega = efectos.lista.some((e) => e.clase === 'espada');
  const camina = h.dx || h.dy;
  // Volando va más alto que su sombra y las alas baten; en tierra las lleva plegadas.
  const alto = h.volando ? 24 + Math.sin(reloj * 7) * 3 : 0;
  const lado = efectos.mirarA('heroe', Math.cos(h.mirando));
  if (h.volando) bichos.fillStyle(0x000000, 0.35).fillEllipse(x, y + 14, 26, 11);
  if (h.alas) {
    const batir = h.volando ? Math.floor(reloj * 10) % 4 : -1;
    criaturas.criatura(`c-alas-${batir}`, (c) => pintarAlas(c, batir), x, y - alto - 0.1, lado, 1 + d.etapa * 0.05);
  }
  const duran = losQueDuran(h, estado.tiempo);
  const velado = duran.some(([id]) => id === 'velo') ? { alfa: 0.45 } : null;
  criaturas.criatura(...modelo(h.volando ? 'vuelo' : pega ? 'golpe' : 'paso', !h.volando && !pega && camina ? Math.floor(reloj * 18) % CUADROS : 0), x, y - alto, lado, 1 + d.etapa * 0.05, velado);
  // Lo que lo envuelve mientras le dura un poder. En el último segundo parpadea: avisa que se termina.
  for (const [id, queda] of duran) ESTADO_MAPA[id]({ g: frente, luz: destellos, bajo }, x, y - alto, reloj, queda < 1 ? 0.35 + 0.4 * Math.abs(Math.sin(queda * 9)) : 1);
  dibujarHeredado(frente, destellos, bajo, h, x, y - alto, reloj);
  dibujarPrestado(frente, destellos, h, x, y - alto, reloj);
  males(frente, h, x, y, estado.tiempo, reloj);
  const techo = y - alto - (d.etapa === 4 ? 50 : 40);
  seMuere(frente, x, y - alto, techo - 8, apuroDeVida(h, a), reloj);
  if (!TACTIL) return; // en PC la vida y el ki están siempre a la vista en los faroles del tablero
  barra(frente, x, techo, 30, h.vida / vidaMax, COLOR.vida);
  barra(frente, x, techo + 6, 30, h.ki / kiMax, KI);
}

/** Le queda poca vida: un corazón sobre la cabeza, que crece y late más rápido cuanto peor está, y un aro que se abre con cada latido. */
function seMuere(g, x, y, arriba, apuro, reloj) {
  if (!apuro) return;
  const late = (reloj * (apuro > 0.5 ? 2 : 1.3)) % 1;
  const t = (8 + apuro * 5) * (1 + 0.25 * Math.exp(-late * 7)); // un golpe, y se afloja
  g.lineStyle(4, 0xff3b3b, 0.9 * (1 - late)).strokeCircle(x, y - 4, 20 + late * (16 + apuro * 16));
  const cy = arriba - t * 0.9;
  const corazon = (r, color) => {
    g.fillStyle(color, 1);
    for (const l of [-1, 1]) g.fillCircle(x + l * r * 0.47, cy - r * 0.3, r * 0.53);
    g.fillTriangle(x - r * 0.94, cy - r * 0.04, x + r * 0.94, cy - r * 0.04, x, cy + r);
  };
  corazon(t + 3, 0x24060a);
  corazon(t, 0xff3d42);
  g.fillStyle(0xffd0c8, 0.95).fillCircle(x - t * 0.5, cy - t * 0.42, t * 0.17);
}

/** Lo que le dejaron los semi jefes: el cepo en los pies y la ropa prendida. */
function males(g, h, x, y, tiempo, reloj) {
  if (h.cepo?.hasta > tiempo) {
    g.lineStyle(5, 0x331106).strokeEllipse(x, y + 13, 30, 13).lineStyle(2.5, 0xd06c3e).strokeEllipse(x, y + 13, 30, 13);
    for (let i = 0; i < 8; i++) { const [cx, cy] = [x + Math.cos(i * 0.785) * 15, y + 13 + Math.sin(i * 0.785) * 6.5]; g.fillStyle(0xe9dcc0).fillTriangle(cx - 2, cy, cx + 2, cy, cx, cy - 6); }
  }
  if (h.arde?.hasta > tiempo) for (let k = 0; k < 7; k++) {
    const vida = (reloj * 1.6 + k / 7) % 1;
    g.fillStyle(k % 2 ? 0xffab3d : 0xe0561c, 1 - vida).fillCircle(x + Math.sin(k * 5 + reloj * 4) * 9, y + 6 - vida * 34, 4.5 * (1 - vida * 0.7));
  }
}

/** Las alas de ceniza esperando en el mundo: laten para que se las vea desde la oscuridad. */
export function dibujarAlas({ criaturas, frente }, { x, y }, reloj) {
  const [cx, cy] = [medio(x), medio(y)];
  const late = (reloj * 0.5) % 1;
  frente.lineStyle(2.5, 0xffb658, 0.8 * (1 - late)).strokeCircle(cx, cy, 14 + late * 44);
  frente.fillStyle(0xff9d3c, 0.16 + Math.sin(reloj * 3) * 0.06).fillCircle(cx, cy - 6, 26);
  criaturas.criatura('c-alas-0', (c) => pintarAlas(c, 0), cx, cy - 4 + Math.sin(reloj * 2) * 3, 1, 1.1);
  for (let k = 0; k < 5; k++) {
    const vida = (reloj * 0.6 + k / 5) % 1;
    frente.fillStyle(0xffd98f, 1 - vida).fillCircle(cx + Math.sin(k * 7 + reloj) * 20, cy + 10 - vida * 46, 2.4 * (1 - vida));
  }
}

/** El equipo que quedó donde cayó el héroe. Brilla para poder encontrarlo. */
export function dibujarBolsa(g, b, reloj) {
  const [x, y] = [medio(b.x), medio(b.y)];
  const late = (reloj * 0.7 + b.x) % 1;
  g.lineStyle(2, COLOR.oro, 0.8 * (1 - late)).strokeCircle(x, y, 18 + late * 30);
  g.fillStyle(0x28170a).fillEllipse(x, y + 5, 40, 32).fillRect(x - 9, y - 19, 18, 12);
  g.fillStyle(0xa26c3c).fillEllipse(x, y + 4, 35, 27).fillRect(x - 6.500, y - 17, 13, 8);
  g.fillStyle(0xc78d55).fillEllipse(x - 7, y, 12, 9);
  g.fillStyle(0xf2bf4a).fillRect(x - 9, y - 11, 18, 5);
}

/** Ascua, el zorro de fuego. Perdida, late en la oscuridad; libre, trota tras el héroe y se sienta cuando paran. */
export function dibujarMascota({ criaturas, frente }, estado, { mezcla, reloj, efectos }) {
  const m = estado.mascota;
  if (!m?.anunciada) return;
  const [x, y] = lugar(m, mezcla);
  const vx = m.x - m.antesX;
  const corre = Math.hypot(vx, m.y - m.antesY) > 0.008;
  const anima = estado.heroe.animo > 0;
  if (!m.libre) {
    const late = (reloj * 0.5) % 1;
    frente.lineStyle(3, COLOR.brasa, 1 - late).strokeCircle(x, y, 14 + late * 50);
    frente.fillStyle(COLOR.brasa, 0.3).fillCircle(x, y, 20);
  } else if (anima) {
    const h = estado.heroe;
    frente.lineStyle(3, COLOR.brasa, 0.45 + Math.sin(reloj * 12) * 0.25).lineBetween(x, y - 4, medio(h.x), medio(h.y) - 6);
  }
  const pose = corre ? 'paso' : 'sentado';
  const teme = miedo(estado); // se le achica el fuego
  const f = Math.floor(reloj * (corre ? 24 : 6)) % CUADROS;
  criaturas.criatura(`c-zorro-${m.pelaje ?? ''}-${pose}-${f}`, (c) => pintarZorro(c, f, pose, m.pelaje), x, y, efectos.mirarA('mascota', Math.abs(vx) > 0.004 ? vx : estado.heroe.x - m.x), (anima ? 1.15 : 1) * (1 - teme * 0.35));
  if (teme > 0.05) frente.fillStyle(0x070a18, teme * 0.4).fillEllipse(x, y - 2, 40, 32);
  if ((corre || anima) && teme < 0.5) {
    for (let k = 0; k < 3; k++) {
      const vida = (reloj * 1.7 + k / 3) % 1;
      frente.fillStyle(COLOR.brasa, (1 - vida) * 0.7).fillCircle(x + Math.sin(k * 9 + reloj * 3) * 12, y - 2 - vida * 20, 2.2 * (1 - vida));
    }
  }
}
