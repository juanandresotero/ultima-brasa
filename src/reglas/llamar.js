// Llamar al héroe: se marca un lugar del mapa y va solo hasta ahí. Con las alas va derecho, por encima de todo; a pie, por el camino más corto.
// Cualquier tecla de caminar lo cancela: mover al héroe sigue siendo de quien juega.
import { HEROE as H } from '../datos.js';
import { alAlcance } from './camino.js';
import { bloqueada, cierra, construccionEn, dentro, distancia } from './estado.js';
import { aguante, aliento, conKi, descansado } from './vuelo.js';
import { atributosHeroe, vivo } from './heroe.js';

const LLEGO = 0.35; // casillas
const VALE_VOLAR = 5; // más cerca que esto no despega
const BAJA_CON = 0.12; // con esta parte del aliento o del ki baja solo, antes de caer mareado
const TRABADO = 0.8; // segundos sin avanzar antes de pensar otro camino
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];

const pasa = (estado, x, y) => dentro(estado, x, y) && !bloqueada(estado, x, y) && !cierra(construccionEn(estado, x, y)) && alAlcance(estado, x, y);

/** El camino más corto a pie, casilla por casilla, o null si no se llega. Lo que frena a los enemigos no lo frena a él: solo el terreno y los muros sin puerta. */
export function caminoA(estado, desde, hasta) {
  const { lado } = estado;
  const [inicio, meta] = [desde, hasta].map((p) => Math.round(p.y) * lado + Math.round(p.x));
  const costo = new Float32Array(lado * lado).fill(Infinity), antes = new Int32Array(lado * lado).fill(-1);
  // Por capas de a una casilla (la diagonal vale 1,4): alcanza para el camino más corto sin ordenar nada.
  const capas = [[inicio]];
  costo[inicio] = 0;
  for (let k = 0; k < capas.length; k++) for (const i of capas[k] ?? []) {
    if (i === meta) { k = capas.length; break; }
    if (Math.floor(costo[i]) !== k) continue;
    const [x, y] = [i % lado, Math.floor(i / lado)];
    for (let d = 0; d < 8; d++) {
      const [nx, ny] = [x + DX[d], y + DY[d]];
      if (!pasa(estado, nx, ny) || (d > 3 && !(pasa(estado, nx, y) && pasa(estado, x, ny)))) continue; // en diagonal no se cuela entre dos esquinas
      const [j, c] = [ny * lado + nx, costo[i] + (d > 3 ? Math.SQRT2 : 1)];
      if (c >= costo[j] - 1e-3) continue;
      costo[j] = c; antes[j] = i;
      (capas[Math.floor(c)] ??= []).push(j);
    }
  }
  if (costo[meta] === Infinity) return null;
  const ruta = [];
  for (let i = meta; i !== inicio; i = antes[i]) ruta.push({ x: i % lado, y: Math.floor(i / lado) });
  return ruta.reverse();
}

/** El lugar donde se puede parar más cerca del punto marcado. */
function dondePararse(estado, x, y) {
  for (let r = 0; r < 7; r++) {
    let mejor = null;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !pasa(estado, x + dx, y + dy)) continue;
      const d = Math.hypot(dx, dy);
      if (!mejor || d < mejor.d) mejor = { x: x + dx, y: y + dy, d };
    }
    if (mejor) return { x: mejor.x, y: mejor.y };
  }
  return null;
}

const mal = (motivo) => ({ ok: false, motivo });
const vuelaAca = (estado, h) => Boolean(h.alas) && !estado.huella;

export function llamarHeroe(estado, { x, y }) {
  const h = vivo(estado);
  if (!h) return mal(estado.heroe?.muertoHasta ? 'El héroe cayó: esperá a que vuelva' : 'Todavía no tenés al héroe');
  if (h.primera) return mal('Con sus ojos lo llevás vos');
  const lugar = dentro(estado, x, y) && dondePararse(estado, x, y);
  if (!lugar) return mal('Ahí no se puede parar');
  const ruta = caminoA(estado, h, lugar);
  if (!ruta && !vuelaAca(estado, h)) return mal('No hay camino hasta ahí');
  h.llamado = { ...lugar, ruta, cerca: Infinity, desde: estado.tiempo };
  return { ok: true };
}

/** Hacia dónde va ahora para llegar adonde lo llamaron: [dx, dy], o null si no lo llamó nadie o ya llegó. */
export function rumboLlamado(estado, h) {
  const l = h.llamado;
  if (!l) return null;
  const d = distancia(h, l);
  const llega = d < (h.volando ? LLEGO * 2 : LLEGO);
  if (llega || h.primera) {
    if (h.volando && llega) h.pideVuelo = true;
    h.llamado = null;
    return null;
  }
  // Si hace rato que no se acerca (le pusieron un muro, lo empujaron), piensa otro camino.
  const falta = h.volando ? d : l.ruta ? l.ruta.length + distancia(h, l.ruta[0] ?? l) : Infinity;
  if (falta < l.cerca - 0.1) Object.assign(l, { cerca: falta, desde: estado.tiempo });
  const trabado = estado.tiempo - l.desde > TRABADO;
  if (h.volando) {
    const corto = aliento(h) < aguante(h) * BAJA_CON || h.ki < atributosHeroe(h).kiMax * BAJA_CON * H.alas.ki;
    if (!corto && !trabado) return [l.x - h.x, l.y - h.y];
    Object.assign(l, { ruta: null, cerca: Infinity, desde: estado.tiempo, apie: l.apie || trabado });
    h.pideVuelo = true;
    return null;
  }
  if (!l.apie && vuelaAca(estado, h) && d > VALE_VOLAR && descansado(h) && conKi(h)) {
    Object.assign(l, { cerca: Infinity, desde: estado.tiempo });
    h.pideVuelo = true;
    return null;
  }
  if (!l.ruta || trabado) {
    l.ruta = caminoA(estado, h, l);
    Object.assign(l, { cerca: Infinity, desde: estado.tiempo, vueltas: (l.vueltas ?? 0) + 1 });
    if (!l.ruta && (l.apie || !vuelaAca(estado, h)) || l.vueltas > 12) { h.llamado = null; return null; }
    if (!l.ruta) return null; // espera a recuperar el aliento para seguir por el aire
  }
  while (l.ruta.length && distancia(h, l.ruta[0]) < LLEGO) { l.ruta.shift(); l.cerca = Infinity; }
  const p = l.ruta[0] ?? l;
  return [p.x - h.x, p.y - h.y];
}
