import { MASCOTA as M, HEROE } from '../datos.js';
import { bloqueada, construccionEn, distancia, indice, yacimientoEn } from './estado.js';
import { atributosHeroe, vivo } from './heroe.js';
import { rutas } from './rutas.js';

/**
 * Suma la mascota a un mundo de Expansión. No usa el azar: así las semillas siguen dando el mismo
 * mundo y se la puede agregar a partidas guardadas de antes de que existiera.
 */
export function agregarMascota(estado) {
  const { nucleo, prision, hogueras } = estado;
  // Rumbo a la hoguera más alejada de donde estaba el héroe, para que sea otro viaje.
  const meta = hogueras.reduce((a, b) => (distancia(b, prision) > distancia(a, prision) ? b : a));
  const cerca = {
    x: Math.round(nucleo.x + (meta.x - nucleo.x) * M.camino),
    y: Math.round(nucleo.y + (meta.y - nucleo.y) * M.camino),
  };
  const lugar = lugarLibre(estado, cerca);
  estado.heroe.animo = 0;
  estado.mascota = { ...lugar, antesX: lugar.x, antesY: lugar.y, avisaEn: null, anunciada: false, libre: false, animaHasta: 0, listaEn: 0 };
}

function lugarLibre(estado, { x, y }) {
  const camino = rutas(estado);
  const sirve = (cx, cy) =>
    !bloqueada(estado, cx, cy) && camino[indice(estado, cx, cy)] >= 0 && !construccionEn(estado, cx, cy) && !yacimientoEn(estado, cx, cy)
    && ![...estado.hallazgos, ...estado.hogueras].some((s) => s.x === cx && s.y === cy);
  for (let r = 0; r < estado.lado; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (sirve(x + dx, y + dy)) return { x: x + dx, y: y + dy };
  }
  throw new Error('No hay dónde poner a la mascota');
}

export function pasoMascota(estado, dt, eventos) {
  const m = estado.mascota;
  if (!m || estado.heroe.cautivo) return;
  m.antesX = m.x;
  m.antesY = m.y;
  const h = vivo(estado);
  if (!m.anunciada) {
    // El héroe se recupera un momento y después cuenta a quién perdió. Recién ahí aparece en el mapa.
    if (!h) return;
    m.avisaEn ??= estado.tiempo + M.tardaEnContar;
    if (estado.tiempo < m.avisaEn) return;
    m.anunciada = true;
    eventos.push({ tipo: 'pideMascota', x: m.x, y: m.y });
    return;
  }
  if (!m.libre) {
    if (!h || distancia(h, m) > M.encuentro) return;
    m.libre = true;
    eventos.push({ tipo: 'mascotaLibre', x: m.x, y: m.y });
  }
  seguir(estado, m, h, dt);
  animar(estado, m, h, eventos);
}

// Es un espíritu de fuego: pasa por encima de montes y muros, y nadie la ataca.
function seguir(estado, m, h, dt) {
  const duenio = h ?? { x: estado.nucleo.x + 1, y: estado.nucleo.y + 1 };
  m.huellas ??= [];
  if (distancia(m, duenio) > M.lejos) {
    // Quedó muy atrás: reaparece a su lado, sin cruzar el mapa.
    Object.assign(m, { x: duenio.x - 1, y: duenio.y, huellas: [] });
    [m.antesX, m.antesY] = [m.x, m.y];
  }
  const { huellas } = m;
  if (!huellas.length || distancia(huellas.at(-1), duenio) > M.pisada) huellas.push({ x: duenio.x, y: duenio.y });
  if (huellas.length > M.atras) huellas.shift();
  const quieto = !h || (!h.dx && !h.dy);
  let meta = huellas[0];
  let apuro = 1;
  if (estado.heroe.animo) meta = alrededor(duenio, estado.tiempo * 4.5, 1.4);
  else if (quieto) {
    // Pasea: cada tanto elige otro lugar cerca, va despacio y se queda.
    meta = alrededor(duenio, Math.floor(estado.tiempo / M.pasea) * 2.4, 1.5);
    apuro = 0.35;
  }
  const d = distancia(m, meta);
  if (d < 0.05) return;
  const f = Math.min(d, Math.min(M.velocidad, d * 5) * apuro * dt) / d;
  m.x += (meta.x - m.x) * f;
  m.y += (meta.y - m.y) * f;
}

const alrededor = ({ x, y }, angulo, radio) => ({ x: x + Math.cos(angulo) * radio, y: y + Math.sin(angulo) * radio });

/** Cuántos segundos le falta descansar a Ascua para volver a darle fuerza. Una hora de otro mapa (una cueva) no cuenta. */
export const descansaAscua = (estado) => { const falta = estado.mascota.listaEn - estado.tiempo; return falta > 0 && falta <= M.espera ? falta : 0; };

/** Quien juega le pide fuerza a Ascua: lo mismo que da sola cuando va perdiendo, pero en el momento que elija. Es un solo descanso para las dos. */
export function pedirAscua(estado) {
  const h = vivo(estado);
  const m = estado.mascota;
  if (!h || !m?.libre) return { ok: false, motivo: `Le falta su guardiana, ${M.nombre}` };
  const falta = Math.ceil(descansaAscua(estado));
  if (falta) return { ok: false, motivo: `${M.nombre} descansa: faltan ${falta} s` };
  m.pedida = true; // ocurre en el paso siguiente, así se ve y se oye
  return { ok: true };
}

/** Si el héroe va perdiendo una pelea, o si se lo piden, le sube la fuerza por un rato. Después necesita descansar. */
function animar(estado, m, h, eventos) {
  const pierde = h && h.vida < atributosHeroe(h).vidaMax * M.vidaBaja
    && estado.enemigos.some((e) => e.vida > 0 && distancia(e, h) <= HEROE.vista);
  const pide = h && m.pedida;
  m.pedida = false;
  if ((pierde || pide) && !descansaAscua(estado)) {
    m.animaHasta = estado.tiempo + M.dura;
    m.listaEn = estado.tiempo + M.espera;
    eventos.push({ tipo: 'animo', x: h.x, y: h.y });
  }
  estado.heroe.animo = h && estado.tiempo < m.animaHasta && m.animaHasta <= estado.tiempo + M.dura ? M.fuerza : 0;
}

/** Cuánto miedo tiene, de 0 a 1: se le achica el fuego cerca de lo que sale de la noche misma. Solo se ve; no cambia nada más. */
export function miedo(estado) {
  const m = estado.mascota;
  if (!m?.libre) return 0;
  const cerca = [estado.mano, estado.enemigos.find((e) => e.tipo === 'eterna' && !e.rendida), estado.enemigos.find((e) => e.tipo === 'dueno')].filter(Boolean).map((o) => distancia(o, m));
  return Math.max(0, Math.min(1, (M.teme - Math.min(...cerca, M.teme)) / (M.teme - 4)));
}
