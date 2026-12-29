// Las hordas: a partir de Ascua, cada tanto se junta una masa en lo oscuro y ataca toda del mismo lado. Con cada misión vienen más y más duros.
// Caminan como cualquier monstruo: respetan o rompen los muros y buscan tu luz según lo que se eligió al crear la partida.
// Acá está también cuándo te están atacando de verdad, sea una horda, la piedra o el Núcleo.
import { BICHOS, ENEMIGOS } from '../datos.js';
import { HORDAS as H } from '../datos-hordas.js';
import { azar } from './azar.js';
import { ella } from './final.js';
import { iluminada } from './luz.js';
import { mancha } from './marea.js';
import { bordeDeLuz, venganza } from './misiones.js';
import { nivelEn, sortear } from './mundo.js';
import { crearEnemigo } from './oleadas.js';

const pasoDe = (estado) => (estado.episodio === 2 ? estado.mision + 3 : estado.mision - 3); // cuántas misiones hace que vienen
const episodio = (estado) => (estado.episodio === 2 ? 2 : 1);

/** Cuántos trae la próxima: lo que toca por la misión, y algo más por cada una que ya vino en esa misma misión. */
export function tamanioDe(estado) {
  const tabla = H.cuantos[episodio(estado)];
  const base = tabla[Math.min(estado.mision, Math.max(...Object.keys(tabla)))];
  const h = estado.hordas;
  return base ? Math.round(base * (1 + H.crece * Math.min(H.tope, h?.mision === estado.mision ? h.van : 0))) : 0;
}

/** Con la piedra vengándose, Ella despierta, el sol de vuelta o la calma del principio, no se junta ninguna. */
const descansan = (estado) => !estado.heroe || estado.calma || estado.proximoSuelto === Infinity || estado.amanecio || Boolean(venganza(estado)) || Boolean(ella(estado) && !ella(estado).dormida);

const deHorda = (estado) => estado.enemigos.filter((e) => e.horda && e.vida > 0);

export function pasoHordas(estado, eventos) {
  if (estado.episodio === 3) return; // en las islas las oleadas las mandan los pozos
  if (!(tamanioDe(estado) > 0)) return;
  const h = (estado.hordas ??= { proxima: estado.tiempo + H.primera[episodio(estado)], n: 0, van: 0, mision: estado.mision });
  if (h.sale && !h.salio && estado.tiempo >= h.sale) {
    h.salio = true;
    eventos.push({ tipo: 'hordaSale', x: h.x, y: h.y, cantidad: h.cuantos, n: h.n });
  }
  if (h.sale) {
    const quedan = deHorda(estado);
    if (quedan.length && estado.tiempo < h.sale + H.aguante) return;
    for (const e of quedan) delete e.horda; // los que se perdieron siguen por su cuenta
    if (!quedan.length) {
      const da = Object.entries(H.premio).map(([r, n]) => [r, Math.round(n * h.cuantos)]);
      for (const [r, n] of da) estado.recursos[r] += n;
      eventos.push({ tipo: 'hordaVencida', x: estado.nucleo.x, y: estado.nucleo.y, cantidad: h.cuantos, n: h.n, texto: da.map(([r, n]) => `+${n} ${r}`).join(', ') });
    }
    Object.assign(h, { sale: null, salio: false, proxima: estado.tiempo + H.cada });
    return;
  }
  if (descansan(estado)) { h.proxima = Math.max(h.proxima, estado.tiempo + H.respiro); return; }
  if (estado.tiempo >= h.proxima) juntarHorda(estado, h, eventos);
}

function juntarHorda(estado, h, eventos) {
  // Nunca dos seguidas del mismo lado.
  const angulo = h.angulo === undefined ? azar(estado) * Math.PI * 2 : h.angulo + Math.PI * (0.45 + azar(estado) * 1.1);
  const desde = bordeDeLuz(estado, angulo, H.margen);
  if (!desde) { h.proxima = estado.tiempo + H.respiro; return; }
  if (h.mision !== estado.mision) Object.assign(h, { mision: estado.mision, van: 0 });
  const cuantos = tamanioDe(estado);
  const lugares = mancha(estado, desde, Math.ceil(cuantos / H.porCasilla), true);
  const nivel = nivelEn(estado, desde.x, desde.y);
  const [paso, sale] = [Math.max(0, pasoDe(estado)), estado.tiempo + H.aviso];
  const pesos = Object.fromEntries(Object.entries(H.partes).filter(([t, [, mision]]) => (episodio(estado) === 2 ? !BICHOS[t] : estado.mision >= mision)).map(([t, [peso]]) => [t, peso])); // los monstruos nuevos del primer mundo no pasan al segundo
  for (let i = 0; i < cuantos; i++) {
    const en = lugares[i % lugares.length];
    const horda = { dx: (azar(estado) - 0.5) * 0.9, dy: (azar(estado) - 0.5) * 0.9, paso: 1 + (azar(estado) - 0.5) * 2 * H.varia };
    const e = crearEnemigo(estado, sortear(estado, pesos), en.x + horda.dx, en.y + horda.dy, nivel);
    const vida = e.vidaMax * (H.vida[0] + H.vida[1] * paso);
    Object.assign(e, { vida, vidaMax: vida, fuerza: e.fuerza * (H.fuerza[0] + H.fuerza[1] * paso), horda, quietoHasta: sale });
  }
  Object.assign(h, { n: h.n + 1, van: h.van + 1, cuantos, sale, salio: false, x: desde.x, y: desde.y, angulo: Math.atan2(desde.y - estado.nucleo.y, desde.x - estado.nucleo.x) });
  eventos.push({ tipo: 'hordaAviso', x: desde.x, y: desde.y, cantidad: cuantos, n: h.n });
}

/** Mientras se junta: por dónde viene, cuántos son y cuánto falta para que arranque. Si no, null. */
export function hordaQueViene(estado) {
  const h = estado.hordas;
  return h?.sale && !h.salio ? { x: h.x, y: h.y, cantidad: h.cuantos, faltan: Math.max(0, h.sale - estado.tiempo) } : null;
}

/** ¿Te están atacando? { que, quedan, total }, desde que arrancan hasta que cae el último. Los que andan sueltos por ahí no son un ataque. */
export function ataque(estado) {
  if (estado.huella || estado.fase === 'victoria' || estado.fase === 'derrota') return null;
  if (estado.modo !== 'expansion') return estado.fase === 'noche' ? { que: 'noche', quedan: estado.enemigos.length + estado.porAparecer.length } : null;
  const v = venganza(estado);
  if (v?.tanda) return { que: 'piedra', quedan: v.quedan, tanda: v.tanda, de: v.de };
  const h = estado.hordas;
  if (h?.sale && h.salio) return { que: 'horda', quedan: deHorda(estado).length, total: h.cuantos };
  const quedan = estado.enemigos.filter((e) => e.asalto).length;
  return quedan ? { que: 'nucleo', quedan } : null;
}

/** Dónde andan ahora: cuántos cruzan las tinieblas y cuántos ya pisan tu luz. Los que duermen no cuentan. */
export function dondeAndan(estado) {
  const [oscuro, luz] = [[], []];
  for (const e of estado.enemigos) if (!e.dormida && e.vida > 0 && !ENEMIGOS[e.tipo].amo) (iluminada(estado, Math.round(e.x), Math.round(e.y)) ? luz : oscuro).push(e);
  return { oscuro: oscuro.length, luz: luz.length };
}

/** Dónde está la horda: el lugar donde se junta, o el medio de la masa mientras avanza. */
export function dondeVaLaHorda(estado) {
  const viene = hordaQueViene(estado);
  if (viene || !estado.hordas?.sale) return viene;
  const masa = deHorda(estado);
  const medio = (eje) => masa.reduce((suma, e) => suma + e[eje], 0) / masa.length;
  return masa.length ? { x: medio('x'), y: medio('y'), cantidad: masa.length } : null;
}
