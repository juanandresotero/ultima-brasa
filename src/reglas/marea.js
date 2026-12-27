// La marea: lo peor de la venganza de la piedra. Una masa que se junta en lo oscuro y va derecho a la luz mejor defendida.
import { CONSTRUCCIONES, PIEDRA } from '../datos.js';
import { azar } from './azar.js';
import { atributos } from './atributos.js';
import { bloqueada, construccionEn, distancia, indice, porId } from './estado.js';
import { fuentesDeLuz } from './luz.js';
import { nivelEn } from './mundo.js';
import { crearEnemigo } from './oleadas.js';
import { rutasHacia } from './rutas.js';

const M = PIEDRA.marea;

/** Daño por segundo contra una multitud: cuenta a cuántos alcanza cada tiro. */
const fuerza = (a) => 1 + a.danio * a.cadencia * ((a.blancos || 1) + (a.radio || 0) + (a.perfora || 0) + (a.saltos || 0) / 2);

const otrasLuces = (estado) => fuentesDeLuz(estado).filter((c) => c !== estado.nucleo);

/** La luz, sin contar el Núcleo, que tiene más fuerza alrededor. */
function luzMejorDefendida(estado) {
  const torres = estado.construcciones.filter((c) => CONSTRUCCIONES[c.tipo].torre)
    .map((c) => ({ c, fuerza: fuerza(atributos(c)) }));
  let mejor = null;
  for (const c of otrasLuces(estado)) {
    const suma = torres.reduce((s, o) => (distancia(o.c, c) <= M.vecinas ? s + o.fuerza : s), 0);
    if (suma > (mejor?.suma ?? -1)) mejor = { c, suma };
  }
  return mejor?.c;
}

/** Hacia dónde va la marea: una luz atrás de otra, hasta que no queda ninguna ahí. Después, null: sigue como los demás. */
export function blancoDeMarea(estado) {
  const { marea } = estado.piedra;
  if (!marea.blanco || porId(estado, marea.blanco.id)) return marea.blanco;
  const { blanco } = marea;
  const quedan = otrasLuces(estado).filter((c) => distancia(c, marea.centro) <= M.vecinas);
  const otra = quedan.sort((a, b) => distancia(a, blanco) - distancia(b, blanco))[0];
  marea.blanco = otra ? { x: otra.x, y: otra.y, id: otra.id } : null;
  return marea.blanco;
}

/** Ya rompió lo que vino a romper: lo que queda se va deshaciendo. */
export function pasoMarea(estado, dt) {
  if (!estado.piedra?.marea || blancoDeMarea(estado)) return;
  // Solo saca a los que deshizo ella: los que mató el héroe en este paso todavía tienen que dejar su botín.
  const deshechos = new Set();
  for (const e of estado.enemigos) if (e.marea && e.vida > 0 && (e.vida -= e.vidaMax * M.seDeshace * dt) <= 0) deshechos.add(e);
  estado.enemigos = estado.enemigos.filter((e) => !deshechos.has(e));
}

/** La casilla a oscuras con el camino más corto hasta el blanco, sin quedar pegada a la luz ni a la defensa. */
function dondeJuntarse(estado, blanco) {
  const { lado, luzBase } = estado;
  const siguiente = rutasHacia(estado, blanco);
  const cercaDeLuz = (x, y) => {
    for (let dy = -M.desdeLaLuz; dy <= M.desdeLaLuz; dy++) {
      for (let dx = -M.desdeLaLuz; dx <= M.desdeLaLuz; dx++) if (luzBase[(y + dy) * lado + x + dx]) return true;
    }
    return false;
  };
  const pasos = new Int32Array(lado * lado).fill(-1); // cuánto camina cada casilla hasta el blanco
  const contar = (i) => {
    const camino = [];
    for (; i >= 0 && pasos[i] < 0; i = siguiente[i]) camino.push(i);
    let n = i < 0 ? 0 : pasos[i] + 1;
    for (const j of camino.toReversed()) pasos[j] = n++;
  };
  let mejor = null;
  for (const aOscuras of [true, false]) { // con todo el mundo iluminado, alcanza con que sea lejos
    for (let y = M.desdeLaLuz; y < lado - M.desdeLaLuz; y++) {
      for (let x = M.desdeLaLuz; x < lado - M.desdeLaLuz; x++) {
        const i = indice(estado, x, y);
        if (siguiente[i] < 0 || distancia({ x, y }, blanco) < M.lejos || construccionEn(estado, x, y) || (aOscuras && cercaDeLuz(x, y))) continue;
        if (pasos[i] < 0) contar(i);
        if (!mejor || pasos[i] < mejor.pasos) mejor = { x, y, pasos: pasos[i] };
      }
    }
    if (mejor) return mejor;
  }
  return null;
}

/** Casillas libres pegadas entre sí, de adentro hacia afuera. `aOscuras`: ninguna que alumbre tu base. */
export function mancha(estado, desde, cuantas, aOscuras) {
  const lista = [desde];
  const vistas = new Set([indice(estado, desde.x, desde.y)]);
  for (let i = 0; i < lista.length && lista.length < cuantas; i++) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, y] = [lista[i].x + dx, lista[i].y + dy];
      const id = indice(estado, x, y);
      if (vistas.has(id) || x < 1 || y < 1 || x > estado.lado - 2 || y > estado.lado - 2 || bloqueada(estado, x, y) || construccionEn(estado, x, y) || (aOscuras && estado.luzBase[id])) continue;
      vistas.add(id);
      lista.push({ x, y });
    }
  }
  return lista;
}

/** Aparece entera y quieta: hay `espera` segundos para ver los ojos en la oscuridad y reforzar ese lado. */
export function juntarMarea(estado, espera, eventos) {
  const defensa = luzMejorDefendida(estado);
  if (!defensa) return;
  const { x, y, id } = defensa;
  const blanco = { x, y, id };
  const desde = dondeJuntarse(estado, blanco);
  if (!desde) return;
  const total = M.cuantos;
  const lugares = mancha(estado, desde, Math.ceil(total / M.porCasilla));
  const nivel = nivelEn(estado, desde.x, desde.y);
  const tipos = Object.entries(M.partes).flatMap(([tipo, parte]) => Array(Math.round(total * parte)).fill(tipo));
  tipos.forEach((tipo, i) => {
    const en = lugares[i % lugares.length];
    const marea = { dx: (azar(estado) - 0.5) * 0.8, dy: (azar(estado) - 0.5) * 0.8 };
    const e = crearEnemigo(estado, tipo, en.x + marea.dx, en.y + marea.dy, nivel);
    const vida = e.vida * M.vida;
    Object.assign(e, { vida, vidaMax: vida, marea, venganza: true, quietoHasta: estado.tiempo + espera });
  });
  estado.piedra.marea = { blanco, centro: { x, y }, desde: { x: desde.x, y: desde.y } };
  eventos.push({ tipo: 'mareaAviso', x: desde.x, y: desde.y, cantidad: tipos.length, blanco: { x, y } });
}
