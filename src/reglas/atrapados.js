// La gente que la Tejedora guarda en capullos. Cada uno tiene una brasa en el pecho que se va apagando desde que el héroe lo ve:
// quedándose un momento al lado, lo corta. Los salvados lo siguen y pelean con él hasta el final; a los que se apagan, no se los recupera.
import { ATRAPADOS as A } from '../datos.js';
import { despejado } from './crias.js';
import { bloqueada, distancia, indice } from './estado.js';
import { atributosHeroe, pegar, vivo } from './heroe.js';

/** `lugares`: dónde cuelgan, en el orden en que se los encuentra. */
export function colgar(mapa, lugares) {
  mapa.atrapados = lugares.map(({ x, y }) => ({ x, y, queda: A.aguanta, corte: 0, visto: false, salvado: false }));
}

export const salvadosDe = (estado) => estado.salvados?.length ?? 0;
/** Los que todavía se pueden salvar. */
export const porSalvar = (mapa) => (mapa.atrapados ?? []).filter((c) => !c.salvado && c.queda > 0);

/** Adentro de la cueva: se apagan, y se los corta. */
export function pasoCapullos(mapa, dt, eventos) {
  const h = vivo(mapa);
  if (!h || !mapa.atrapados) return;
  for (const c of porSalvar(mapa)) {
    const d = distancia(c, h);
    if (!c.visto) {
      if (d > A.ve || !despejado(mapa, h, c)) continue;
      c.visto = true;
      eventos.push({ tipo: 'atrapado', x: c.x, y: c.y });
    }
    if (d <= A.toca) {
      c.corte += dt; // mientras lo están cortando no se apaga
      if (c.corte < A.corta) continue;
      c.salvado = true;
      (mapa.salvados ??= []).push(persona(mapa.salvados?.length ?? 0, c));
      eventos.push({ tipo: 'salvado', x: c.x, y: c.y, van: salvadosDe(mapa) });
      continue;
    }
    c.corte = 0;
    c.queda = Math.max(0, c.queda - dt);
    if (!c.queda) eventos.push({ tipo: 'seApago', x: c.x, y: c.y });
  }
}

const persona = (n, { x, y }) => ({ id: (n + 1) / 100, n, tipo: 'soldado', x, y, antesX: x, antesY: y, vida: 1, vidaMax: 1, golpeEn: 0 });

/** Van detrás del héroe, por donde él pisó, y se le tiran a lo que tengan cerca. Nadie los ataca: ya los atraparon una vez. */
export function pasoSalvados(estado, dt, eventos) {
  if (!estado.salvados?.length) return;
  const h = vivo(estado);
  const huellas = (estado.fila ??= []);
  if (h && (!huellas.length || distancia(huellas[0], h) > A.pisada)) {
    huellas.unshift({ x: h.x, y: h.y });
    huellas.length = Math.min(huellas.length, A.separa * (salvadosDe(estado) + 1));
  }
  for (const [i, s] of estado.salvados.entries()) {
    [s.antesX, s.antesY] = [s.x, s.y];
    // Cada mapa tiene su reloj, y ellos pasan de uno a otro con el héroe: una hora que quedó del otro lado se olvida. Sin esto, al bajar al foso no pegaban más.
    if (s.golpeEn > estado.tiempo + A.cada) s.golpeEn = 0;
    if (s.pegoEn > estado.tiempo) s.pegoEn = undefined;
    if (!h) continue;
    if (distancia(s, h) > A.lejos) { // quedó atrás, o el héroe viajó: reaparece a su lado
      Object.assign(s, { x: h.x, y: h.y, antesX: h.x, antesY: h.y });
      huellas.length = 0;
      continue;
    }
    const blanco = masCerca(estado, s, h);
    if (blanco) {
      s.lado = Math.sign(blanco.x - s.x) || s.lado;
      if (distancia(s, blanco) > A.toque) andar(estado, s, blanco, A.velocidad * dt);
      else if (estado.tiempo >= s.golpeEn) {
        Object.assign(s, { golpeEn: estado.tiempo + A.cada, pegoEn: estado.tiempo });
        const a = atributosHeroe(h);
        eventos.push({ tipo: 'tajoGuerrero', x: s.x, y: s.y, ax: blanco.x, ay: blanco.y });
        pegar(estado, h, blanco, a.golpe * a.fuerza * A.danio, eventos);
      }
      continue;
    }
    const lugar = huellas[Math.min(huellas.length - 1, A.separa * (i + 1))];
    if (lugar && distancia(s, lugar) > 0.15) andar(estado, s, lugar, A.velocidad * dt);
  }
}

function masCerca(estado, s, h) {
  let [mejor, menos] = [null, A.pelea];
  for (const e of estado.enemigos) {
    if (e.vida <= 0 || e.dormida || e.rendida || distancia(e, h) > A.pelea + 2) continue;
    const d = distancia(e, s);
    if (d < menos && despejado(estado, s, e)) [mejor, menos] = [e, d];
  }
  return mejor;
}

function andar(estado, s, meta, paso) {
  const d = distancia(s, meta);
  const f = Math.min(1, paso / d);
  const [x, y] = [s.x + (meta.x - s.x) * f, s.y + (meta.y - s.y) * f];
  // Por las huellas del héroe siempre se pasa; solo se frenan ante una pared si van a pelear.
  if (!bloqueada(estado, Math.round(x), Math.round(y)) || estado.terreno[indice(estado, Math.round(s.x), Math.round(s.y))]) [s.x, s.y] = [x, y];
}
