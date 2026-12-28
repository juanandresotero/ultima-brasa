// Qué está pasando ahora, para que la música acompañe: cuánto peligro hay, dónde está el héroe y si despertó un jefe.
import { ENEMIGOS } from '../datos.js';
import { vivo } from './heroe.js';

const CERCA = 5; // casillas desde tu luz: más lejos todavía no es un ataque
const GRANDE = 10;
const ENORME = 45;
const JEFE_VALE = 5;
const EN_CUEVA = 5; // allá el héroe está solo: con menos ya es una pelea grande
const LO_VIERON = 2; // cuántos tienen que seguirlo para que sea una persecución
const CASA = 9; // casillas desde cualquier construcción: más lejos, el héroe está de viaje

function cercaDeLuz({ luzBase, lado }, e) {
  const [x, y] = [Math.round(e.x), Math.round(e.y)];
  return [[0, 0], [CERCA, 0], [-CERCA, 0], [0, CERCA], [0, -CERCA]].some(([dx, dy]) => {
    const [a, b] = [x + dx, y + dy];
    return a >= 0 && b >= 0 && a < lado && b < lado && luzBase[b * lado + a];
  });
}

/** 0, calma; 1, viene una tanda grande; 2, viene algo enorme. */
export function peligro(estado) {
  let n = 0;
  for (const e of estado.enemigos) {
    const tipo = ENEMIGOS[e.tipo];
    if (tipo.propia && !e.dormida && (e.sigue || !estado.huella)) return 2; // despertó un jefe de los que cierran una historia
    if (tipo.vuela || e.dormida || (e.marea && e.quietoHasta > estado.tiempo)) continue;
    if (e.marea) return 2;
    if (estado.huella ? e.sigue : estado.modo !== 'expansion' || cercaDeLuz(estado, e)) n += tipo.jefe ? JEFE_VALE : 1;
  }
  if (estado.huella) return n >= EN_CUEVA ? 1 : 0;
  return n >= ENORME ? 2 : n >= GRANDE ? 1 : 0;
}

const LLENO = 30; // con tantos encima de tu luz, la tensión está al máximo
const LLENO_EN_CUEVA = 8;

/**
 * De 0 a 1: cuánto aprieta lo que tenés encima. Cuenta lo que ronda tu luz y lo que persigue al héroe (en la cueva y en el cielo, solo eso);
 * lo que duerme lejos no. Un jefe despierto ya es mucho por sí solo. Es para los matices de la música.
 */
export function apremio(estado) {
  const lleno = estado.huella ? LLENO_EN_CUEVA : LLENO;
  let n = 0;
  for (const e of estado.enemigos) {
    const tipo = ENEMIGOS[e.tipo];
    if (e.dormida || e.vida <= 0 || (e.marea && e.quietoHasta > estado.tiempo)) continue;
    const encima = estado.huella || tipo.vuela ? e.sigue : e.sigue || estado.modo !== 'expansion' || cercaDeLuz(estado, e);
    if (encima) n += tipo.propia || tipo.amo || tipo.guardian ? lleno * 0.7 : tipo.jefe ? JEFE_VALE : tipo.vuela ? 3 : 1;
  }
  return Math.min(1, n / lleno);
}

const enElCielo = ({ enemigos }) => enemigos.some((e) => e.vida > 0 && e.sigue && ENEMIGOS[e.tipo].vuela);
// En la cueva el amo persigue (`sigue`); Ella y la Oscuridad Eterna, afuera, pelean desde su lugar.
const jefeDespierto = ({ enemigos, huella }) => enemigos.some((e) => e.vida > 0 && (ENEMIGOS[e.tipo].propia || ENEMIGOS[e.tipo].guardian) && !e.dormida && (e.sigue || !huella));

/** El nombre de lo que está pasando: el mismo que lleva la pieza que lo acompaña en temas.js. */
export function situacion(estado) {
  if (jefeDespierto(estado)) return 'jefe';
  if (estado.huella) return estado.enemigos.filter((e) => e.sigue && e.vida > 0).length >= LO_VIERON ? 'persecucion' : 'cueva';
  const grado = peligro(estado);
  if (grado) return grado === 2 ? 'marea' : 'ataque';
  if (enElCielo(estado)) return 'persecucion';
  if (estado.amanecio) return 'amanecer';
  const h = vivo(estado);
  if (estado.fase === 'derrota' || h?.enSombra) return 'tiniebla';
  const lejos = h && estado.construcciones.every((c) => Math.hypot(c.x - h.x, c.y - h.y) > CASA);
  return lejos ? 'viaje' : 'hogar';
}
