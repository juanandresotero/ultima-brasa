// La mano del Dueño de la Noche. Duerme, y a tientas busca su brasa: sale una sola vez, camino a la última hoguera de la cárcel. No se pelea con ella:
// se la esquiva hasta que se cansa, o se le deja una luz recién puesta, que es lo que busca. Al cerrarse aplasta lo que haya abajo, sea de quien sea.
import { CONSTRUCCIONES, ENEMIGOS, MANO as M } from '../datos.js';
import { daniarConstruccion } from './combate.js';
import { distancia, indice } from './estado.js';
import { atributosHeroe, daniarHeroe, vivo } from './heroe.js';

const lucesDe = (estado) => estado.construcciones.filter((c) => CONSTRUCCIONES[c.tipo].luz);

export function pasoMano(estado, dt, eventos) {
  if (estado.mano) return buscar(estado, estado.mano, dt, eventos);
  if (estado.episodio !== 2 || estado.mision !== 7 || estado.manoVino) return;
  const h = vivo(estado);
  if (!h || estado.recorrido[indice(estado, Math.round(h.x), Math.round(h.y))] < estado.largoTramo * M.sale) return;
  estado.manoVino = true;
  const { x, y } = detras(estado, h);
  // Las luces que ya estaban no le llaman la atención: solo las que se pongan desde ahora.
  estado.mano = { id: 0.0012, tipo: 'mano', x, y, antesX: x, antesY: y, vida: 1, vidaMax: 1, golpeEn: 0, hasta: estado.tiempo + M.dura, sabidas: lucesDe(estado).map((c) => c.id), carga: null };
  eventos.push({ tipo: 'mano', x, y });
}

/** Aparece del lado de donde viene el héroe: escapar es seguir adelante. */
function detras({ recorrido, lado }, h) {
  const aca = recorrido[Math.round(h.y) * lado + Math.round(h.x)];
  let mejor = { x: h.x - M.lejos, y: h.y, falta: Infinity };
  for (let y = Math.max(0, Math.floor(h.y) - 16); y <= Math.min(lado - 1, h.y + 16); y++) for (let x = Math.max(0, Math.floor(h.x) - 16); x <= Math.min(lado - 1, h.x + 16); x++) {
    const r = recorrido[y * lado + x];
    if (r < 0 || r > aca - 4) continue;
    const falta = Math.abs(distancia({ x, y }, h) - M.lejos);
    if (falta < mejor.falta) mejor = { x, y, falta };
  }
  return mejor;
}

function buscar(estado, m, dt, eventos) {
  [m.antesX, m.antesY] = [m.x, m.y];
  const h = vivo(estado);
  if (m.carga) {
    if (estado.tiempo >= m.carga.hasta) cerrar(estado, m, h, eventos);
    return;
  }
  if (!h || estado.tiempo >= m.hasta) {
    estado.mano = null;
    eventos.push({ tipo: 'manoSeVa', x: m.x, y: m.y, cansada: Boolean(h) });
    return;
  }
  const nuevas = lucesDe(estado).filter((c) => !m.sabidas.includes(c.id) && distancia(c, m) <= M.huele);
  const blanco = nuevas.sort((a, b) => distancia(a, m) - distancia(b, m))[0] ?? h;
  const d = distancia(m, blanco);
  if (d > 0.05) {
    const f = Math.min(1, (M.velocidad * dt) / d);
    m.x += (blanco.x - m.x) * f;
    m.y += (blanco.y - m.y) * f;
  }
  if (d > M.agarra || estado.tiempo < m.golpeEn) return;
  m.carga = { que: 'mano', desde: estado.tiempo, hasta: estado.tiempo + M.aviso, radio: M.radio, puntos: [{ x: blanco.x, y: blanco.y }], luz: blanco !== h };
  eventos.push({ tipo: 'manoCierra', x: blanco.x, y: blanco.y });
}

function cerrar(estado, m, h, eventos) {
  const { puntos: [{ x, y }], luz } = m.carga;
  Object.assign(m, { carga: null, golpeEn: estado.tiempo + M.descansa });
  eventos.push({ tipo: 'manoGolpe', x, y });
  for (const e of estado.enemigos) if (distancia(e, { x, y }) <= M.radio && !ENEMIGOS[e.tipo].jefe && !ENEMIGOS[e.tipo].propia) Object.assign(e, { vida: 0, delHeroe: 0 });
  if (h && distancia(h, { x, y }) <= M.radio) {
    h.ki *= 1 - M.ki;
    daniarHeroe(estado, atributosHeroe(h).vidaMax * M.danio, eventos, null, m);
  }
  if (!luz) return;
  for (const c of lucesDe(estado)) if (!m.sabidas.includes(c.id) && distancia(c, { x, y }) <= M.radio) daniarConstruccion(estado, c, 1e9, eventos);
  estado.mano = null;
  eventos.push({ tipo: 'manoTieneLuz', x, y });
}
