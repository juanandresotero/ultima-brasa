// Las crías del dragón: se quedan lejos, abren la boca y escupen fuego. El fuego va derecho adonde estaba el héroe:
// moviéndose se esquiva, y los árboles lo frenan. Solo viven en la cueva del dragón.
import { CUEVA, CUEVAS, ENEMIGOS } from '../datos.js';
import { azar } from './azar.js';
import { bloqueada, distancia } from './estado.js';
import { daniarHeroe, vivo } from './heroe.js';

/** ¿Hay camino libre de árboles entre los dos? */
export function despejado(mapa, a, b) {
  const pasos = Math.ceil(distancia(a, b) * 2);
  for (let i = 1; i < pasos; i++) if (bloqueada(mapa, Math.round(a.x + ((b.x - a.x) * i) / pasos), Math.round(a.y + ((b.y - a.y) * i) / pasos))) return false;
  return true;
}

export function pasoCrias(mapa, dt, eventos) {
  const h = vivo(mapa);
  const { tiro } = ENEMIGOS.cria;
  for (const e of mapa.enemigos) {
    if (e.tipo !== 'cria' || e.vida <= 0) continue;
    if (!h || !e.sigue || e.quietoHasta > mapa.tiempo) e.apunta = null; // aturdida, pierde el tiro
    else if (e.apunta) {
      if (mapa.tiempo < e.apunta) continue;
      e.apunta = null;
      const a = Math.atan2(h.y - e.y, h.x - e.x);
      (mapa.dardos ??= []).push({ x: e.x, y: e.y, vx: Math.cos(a) * tiro.velocidad, vy: Math.sin(a) * tiro.velocidad, hasta: mapa.tiempo + tiro.dura, danio: tiro.danio * e.fuerza, de: 'cria' });
      eventos.push({ tipo: 'dardo', x: e.x, y: e.y, que: 'cria' });
    } else if (mapa.tiempo >= (e.tiraEn ??= mapa.tiempo + azar(mapa) * tiro.cada / 2) && distancia(e, h) < tiro.desde && despejado(mapa, e, h)) {
      e.apunta = mapa.tiempo + tiro.aviso;
      e.tiraEn = mapa.tiempo + tiro.cada * (0.85 + azar(mapa) * 0.3); // no todas a la vez
    }
  }
  if (mapa.dardos?.length) mapa.dardos = mapa.dardos.filter((d) => vuela(mapa, d, h, dt, eventos));
}

/** Avanza una bola de fuego. Devuelve si sigue en el aire. */
function vuela(mapa, d, h, dt, eventos) {
  d.x += d.vx * dt;
  d.y += d.vy * dt;
  const toca = h && distancia(d, h) < CUEVA.fuegoToca;
  if (toca) daniarHeroe(mapa, d.danio, eventos, null, { x: d.x - d.vx, y: d.y - d.vy });
  if (!toca && d.hasta > mapa.tiempo && !bloqueada(mapa, Math.round(d.x), Math.round(d.y))) return true;
  eventos.push({ tipo: 'fuegoChoca', x: d.x, y: d.y });
  return false;
}

/** Cuántos monstruos hay por cada cría en esta cueva. Cero: no hay crías. */
export const cadaCuantos = (mapa) => CUEVAS[mapa.cual ?? 'dragon'].cria ?? 0;
