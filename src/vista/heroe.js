// El héroe y Ascua en el mapa: eligen su pose, miran hacia donde van y muestran su estado.
import { EVOLUCIONES, HEROE } from '../datos.js';
import { atributosHeroe, evolucion } from '../reglas/heroe.js';
import { barra, COLOR, medio } from './base.js';
import { pintarHeroe, pintarZorro } from './criaturas.js';

const KI = 0x7fd4ff;
/** Color de cada grado de equipo, del común al de brasa. */
export const GRADO_COLOR = [0xb9a98c, 0xaab4b8, 0xdfe6ea, 0xc58bff, 0xff9d3c];
const AURA = [0xffb658, 0xffb658, 0xffc46b, 0xc58bff, 0xff9d3c];

export const comoSeVe = ({ nivel, piezas, traje }) => ({
  traje,
  etapa: EVOLUCIONES.indexOf(evolucion({ nivel })), arma: piezas.arma?.grado ?? 0, armadura: piezas.armadura?.grado ?? 0,
});
const lugar = (o, mezcla) => [medio(o.antesX + (o.x - o.antesX) * mezcla), medio(o.antesY + (o.y - o.antesY) * mezcla)];

export function dibujarHeroe({ bichos, criaturas, frente }, estado, { mezcla, reloj, efectos }) {
  const h = estado.heroe;
  if (!h || h.muertoHasta) return;
  const [x, y] = lugar(h, mezcla);
  const d = comoSeVe(h);
  const modelo = (pose, f) => [`c-heroe-${d.etapa}-${d.arma}-${d.armadura}-${d.traje ?? ''}-${pose}-${f}`, (c) => pintarHeroe(c, d, f, pose)];
  if (h.cautivo) {
    criaturas.criatura(...modelo('atado', 0), x, y, 1);
    const late = 0.5 + Math.sin(reloj * 2) * 0.5; // su brasa late apenas: se alcanza a ver desde la oscuridad
    frente.fillStyle(0xffb658, 0.1 + late * 0.14).fillCircle(x, y - 6, 15 + late * 7);
    frente.fillStyle(COLOR.claro, 0.5 + late * 0.4).fillCircle(x, y - 6, 2.5);
    return;
  }
  const { vidaMax, kiMax, luzMax } = atributosHeroe(h);
  // El aura es su luz: al principio no se ve, y aparece a medida que crece su ki.
  const brillo = ((luzMax - HEROE.luzInicial) / (HEROE.luzMax - HEROE.luzInicial)) * (h.ki / kiMax);
  if (brillo > 0.02) bichos.fillStyle(AURA[d.etapa], 0.2 * brillo).fillCircle(x, y - 4, 16 + 22 * brillo);
  const pega = efectos.lista.some((e) => e.clase === 'espada');
  const camina = h.dx || h.dy;
  criaturas.criatura(...modelo(pega ? 'golpe' : 'paso', !pega && camina ? Math.floor(reloj * 9) % 4 : 0), x, y, efectos.mirarA('heroe', Math.cos(h.mirando)), 1 + d.etapa * 0.05);
  if (h.desafioHasta > estado.tiempo) frente.lineStyle(2.5, COLOR.mal, 0.85).strokeCircle(x, y - 6, 26 + Math.sin(reloj * 8) * 2);
  if (h.pasoHasta > estado.tiempo) frente.lineStyle(2.5, 0xc58bff, 0.85).strokeCircle(x, y - 6, 26);
  const alto = d.etapa === 4 ? 50 : 40;
  barra(frente, x, y - alto, 30, h.vida / vidaMax, COLOR.vida);
  barra(frente, x, y - alto + 6, 30, h.ki / kiMax, KI);
}

/** El equipo que quedó donde cayó el héroe. Brilla para poder encontrarlo. */
export function dibujarBolsa(g, b, reloj) {
  const [x, y] = [medio(b.x), medio(b.y)];
  const late = (reloj * 0.7 + b.x) % 1;
  g.lineStyle(2, COLOR.oro, 0.8 * (1 - late)).strokeCircle(x, y, 10 + late * 26);
  g.fillStyle(0x28170a).fillEllipse(x, y + 3, 24, 20);
  g.fillStyle(0xa26c3c).fillEllipse(x, y + 2.500, 20, 16);
  g.fillStyle(0xf2bf4a).fillRect(x - 5, y - 8, 10, 4);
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
  const f = Math.floor(reloj * (corre ? 12 : 3)) % 4;
  criaturas.criatura(`c-zorro-${m.pelaje ?? ''}-${pose}-${f}`, (c) => pintarZorro(c, f, pose, m.pelaje), x, y, efectos.mirarA('mascota', Math.abs(vx) > 0.004 ? vx : estado.heroe.x - m.x), anima ? 1.15 : 1);
  if (corre || anima) {
    for (let k = 0; k < 3; k++) {
      const vida = (reloj * 1.7 + k / 3) % 1;
      frente.fillStyle(COLOR.brasa, (1 - vida) * 0.7).fillCircle(x + Math.sin(k * 9 + reloj * 3) * 12, y - 2 - vida * 20, 2.2 * (1 - vida));
    }
  }
}
