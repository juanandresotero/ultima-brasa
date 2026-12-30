// Los pozos de esencia oscura del acto tres. Son hogueras (expansion.js las enciende), pero no las cuida nadie: el pozo se defiende solo.
// Cuando el héroe se le para encima con la luz de la base tocándolo, empieza a sellarlo, y el pozo manda oleadas desde la orilla de su isla.
// Vencida la última, se sella: queda encendido, y con eso se abre el puente a la isla que sigue.
import { ISLAS } from '../datos.js';
import { azar } from './azar.js';
import { tramoAbierto } from './camino.js';
import { distancia } from './estado.js';
import { vivo } from './heroe.js';
import { iluminada } from './luz.js';
import { mancha } from './marea.js';
import { nivelEn, sortear } from './mundo.js';
import { crearEnemigo, multitud } from './oleadas.js';

const P = ISLAS.pozo;

/** El pozo que toca ahora: { h, k }, o null si no queda ninguno o todavía no se puede llegar. */
export function pozoDeTurno(estado) {
  if (estado.episodio !== 3 || !estado.hogueras) return null;
  const k = estado.hogueras.findIndex((h) => h.pozo && h.encendidaEn === undefined);
  return k < 0 || k >= tramoAbierto(estado) ? null : { h: estado.hogueras[k], k };
}
/** ¿Ya se defendió del todo? Recién ahí se lo puede encender. */
export const pozoVencido = (h) => !h.pozo || Boolean(h.oleadas?.vencida);
/** Cómo va el sellado: { tanda, de, quedan, faltan } (segundos hasta la que sigue), o null si no empezó o ya terminó. */
export function selladoDe(estado) {
  const t = pozoDeTurno(estado);
  const o = t?.h.oleadas;
  if (!o || o.vencida) return null;
  return { tanda: o.tanda, de: P.tandas[t.k], quedan: delPozo(estado, t.k).length, faltan: o.tanda < P.tandas[t.k] ? Math.max(0, o.proxima - estado.tiempo) : 0 };
}
const delPozo = (estado, k) => estado.enemigos.filter((e) => e.pozo === k + 1 && e.vida > 0);

export function pasoPozos(estado, eventos) {
  const t = pozoDeTurno(estado);
  if (!t || estado.huella) return;
  const { h, k } = t;
  const o = h.oleadas;
  if (!o) {
    const heroe = vivo(estado);
    if (!heroe || distancia(heroe, h) > P.cerca || !iluminada(estado, h.x, h.y)) return;
    h.oleadas = { tanda: 0, proxima: estado.tiempo + P.aviso, salio: estado.tiempo };
    eventos.push({ tipo: 'pozoDespierta', x: h.x, y: h.y, numero: k + 1, tandas: P.tandas[k], lados: P.lados[k] });
    return;
  }
  if (o.vencida) return;
  const quedan = delPozo(estado, k).length;
  if (o.tanda >= P.tandas[k]) {
    if (quedan) return;
    o.vencida = true;
    const da = Object.entries(P.premio).map(([r, n]) => [r, Math.round(n * o.vinieron)]);
    for (const [r, n] of da) estado.recursos[r] += n;
    eventos.push({ tipo: 'pozoVencido', x: h.x, y: h.y, numero: k + 1, texto: da.map(([r, n]) => `+${n} ${r}`).join(', ') });
    return;
  }
  // La que sigue viene a su hora, o antes si de la anterior ya no queda nadie.
  const apurada = o.tanda > 0 && !quedan && estado.tiempo >= o.salio + P.respiro;
  if (estado.tiempo < o.proxima && !apurada) return;
  const cuantos = Math.round(P.cuantos[k] * (1 + P.crece * o.tanda) * multitud(estado));
  const salieron = salirDeLaOrilla(estado, k, P.lados[k], cuantos);
  Object.assign(o, { tanda: o.tanda + 1, proxima: estado.tiempo + P.cada, salio: estado.tiempo, vinieron: (o.vinieron ?? 0) + salieron.cuantos });
  eventos.push({ tipo: 'pozoOleada', x: salieron.x, y: salieron.y, numero: k + 1, tanda: o.tanda, de: P.tandas[k], cantidad: salieron.cuantos });
}

/** Una oleada: sale de la orilla de esa isla, repartida en tantos lados, lo más lejos posible de tu luz. */
export function salirDeLaOrilla(estado, k, lados, cuantos) {
  const isla = estado.islas[k];
  const giro = azar(estado) * Math.PI * 2;
  let [total, primero] = [0, null];
  for (let l = 0; l < lados; l++) {
    const desde = orillaDe(estado, isla, k, giro + (l / lados) * Math.PI * 2);
    if (!desde) continue;
    primero ??= desde;
    const parte = Math.ceil(cuantos / lados);
    const lugares = mancha(estado, desde, Math.ceil(parte / P.porCasilla), false);
    const nivel = nivelEn(estado, desde.x, desde.y);
    for (let i = 0; i < parte; i++) {
      const en = lugares[i % lugares.length];
      const horda = { dx: (azar(estado) - 0.5) * 0.9, dy: (azar(estado) - 0.5) * 0.9, paso: 1 + (azar(estado) - 0.5) * 0.28 };
      const e = crearEnemigo(estado, sortear(estado, P.partes), en.x + horda.dx, en.y + horda.dy, nivel);
      const vida = e.vidaMax * P.vida;
      Object.assign(e, { vida, vidaMax: vida, fuerza: e.fuerza * P.fuerza, horda, pozo: k + 1 });
      total++;
    }
  }
  return { cuantos: total, x: primero?.x ?? isla.x, y: primero?.y ?? isla.y };
}

/** La casilla libre de esa isla más cerca de su orilla hacia ese lado. */
export function orillaDe(estado, isla, k, angulo) {
  const { lado, terreno, recorrido, largoTramo } = estado;
  for (let d = isla.radio + 2; d > 3; d--) {
    const [x, y] = [Math.round(isla.x + Math.cos(angulo) * d), Math.round(isla.y + Math.sin(angulo) * d)];
    const i = y * lado + x;
    if (x > 0 && y > 0 && x < lado && y < lado && terreno[i] === 0 && Math.floor(recorrido[i] / largoTramo) === k && !estado.casillas[i]) return { x, y };
  }
  return null;
}
