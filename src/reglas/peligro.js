// Cuánto peligro hay ahora: 0, calma; 1, viene una tanda grande; 2, viene algo enorme. Lo usa la música.
import { ENEMIGOS } from '../datos.js';

const CERCA = 5; // casillas desde tu luz: más lejos todavía no es un ataque
const GRANDE = 10;
const ENORME = 45;
const JEFE_VALE = 5;
const EN_CUEVA = 5; // allá el héroe está solo: con menos ya es una pelea grande

function cercaDeLuz({ luzBase, lado }, e) {
  const [x, y] = [Math.round(e.x), Math.round(e.y)];
  return [[0, 0], [CERCA, 0], [-CERCA, 0], [0, CERCA], [0, -CERCA]].some(([dx, dy]) => {
    const [a, b] = [x + dx, y + dy];
    return a >= 0 && b >= 0 && a < lado && b < lado && luzBase[b * lado + a];
  });
}

export function peligro(estado) {
  let n = 0;
  for (const e of estado.enemigos) {
    const tipo = ENEMIGOS[e.tipo];
    if (tipo.propia && !e.dormida && e.sigue) return 2; // despertó un jefe de los que cierran una historia
    if (e.dormida || (e.marea && e.quietoHasta > estado.tiempo)) continue;
    if (e.marea) return 2;
    if (estado.huella ? e.sigue : estado.modo !== 'expansion' || cercaDeLuz(estado, e)) n += tipo.jefe ? JEFE_VALE : 1;
  }
  if (estado.huella) return n >= EN_CUEVA ? 1 : 0;
  return n >= ENORME ? 2 : n >= GRANDE ? 1 : 0;
}
