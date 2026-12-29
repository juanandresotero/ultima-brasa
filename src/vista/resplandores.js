// El resplandor de lo construido cuando es de noche: qué luces hay que prender. Sin dibujo: lo pinta mapa.js.
import { CONSTRUCCIONES } from '../datos.js';
import { radioLuz } from '../reglas/luz.js';
import { COLOR } from './base.js';

const BRILLO = { hielo: COLOR.hielo, farolHelado: COLOR.hielo, farolSanador: COLOR.vida, farolGuerra: COLOR.mal, tesla: 0x7fd4ff, esporas: 0x9be04b };
const PUNTOS_POR_CASILLA = 36;

function resplandor(estado, c) {
  const tipo = CONSTRUCCIONES[c.tipo];
  if (tipo.luz) return [BRILLO[c.tipo] ?? COLOR.brasa, radioLuz(estado, c.tipo) * PUNTOS_POR_CASILLA];
  if (estado.modo === 'expansion') return null;
  return tipo.cadencia ? [BRILLO[c.tipo] ?? 0xffb45e, 125] : tipo.familia === 'mina' ? [0xffb45e, 75] : null;
}

const JUNTAS = 3; // casillas: las torres y las minas de un mismo cuadro de ese lado comparten un solo resplandor
const DE_MAS = 0.1; // lo que suma cada una al resplandor compartido, hasta cuatro: cien torres pegadas no encandilan

/**
 * Las luces que hay que prender: [{ x, y, color, radio, fuerza, fase }], en casillas. Lo que alumbra de verdad (faroles, el Núcleo) lleva la suya;
 * los resplandores de torres y minas se juntan por cuadro, con el color mezclado, porque las luces se suman y un bloque apretado quedaba en blanco.
 */
export function lucesPrendidas(estado, visibles, fuerza) {
  const sueltas = [];
  const cuadros = new Map();
  for (const c of visibles) {
    const r = !c.obra || c.obra.alumbra ? resplandor(estado, c) : null;
    if (!r) continue;
    const [color, radio] = r;
    if (CONSTRUCCIONES[c.tipo].luz) { sueltas.push({ x: c.x, y: c.y, color, radio, fuerza, fase: c.id }); continue; }
    const clave = Math.floor(c.x / JUNTAS) * 4096 + Math.floor(c.y / JUNTAS);
    const q = cuadros.get(clave) ?? cuadros.set(clave, { x: 0, y: 0, n: 0, rojo: 0, verde: 0, azul: 0, radio: 0, fase: c.id }).get(clave);
    Object.assign(q, { x: q.x + c.x, y: q.y + c.y, n: q.n + 1, rojo: q.rojo + (color >> 16), verde: q.verde + ((color >> 8) & 255), azul: q.azul + (color & 255), radio: Math.max(q.radio, radio) });
  }
  for (const { x, y, n, rojo, verde, azul, radio, fase } of cuadros.values()) {
    sueltas.push({ x: x / n, y: y / n, color: (Math.round(rojo / n) << 16) | (Math.round(verde / n) << 8) | Math.round(azul / n), radio, fuerza: fuerza * (1 + Math.min(n - 1, 4) * DE_MAS), fase });
  }
  return sueltas;
}
