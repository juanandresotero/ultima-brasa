// Los semi jefes: con cada misión cumplida cambia el que sale, y es más fuerte. Vienen de a uno, siempre al mismo ritmo, desde donde termina tu luz.
// Pelean con las reglas de los guardianes (guardianes.js); acá está quién toca, cuándo sale y lo que hace cada golpe además de pegar.
import { ENEMIGOS } from '../datos.js';
import { SEMI, TURNO } from '../datos-semijefes.js';
import { azar } from './azar.js';
import { distancia } from './estado.js';
import { atributosHeroe, herir, vivo } from './heroe.js';
import { bordeDeLuz, venganza } from './misiones.js';
import { nivelEn } from './mundo.js';
import { crearEnemigo } from './oleadas.js';

/** Cuál sale ahora: { tipo, fuerza }, o null si todavía no toca. En el episodio 1, uno por misión cumplida; del otro lado del portal vuelven los más fuertes. */
export function semijefeDe({ mision, episodio }) {
  const cumplidas = mision - 1;
  if (!(cumplidas > 0)) return null;
  if (episodio !== 2) return { tipo: TURNO[Math.min(cumplidas, TURNO.length) - 1], fuerza: 1 };
  return { tipo: TURNO[Math.min(cumplidas + 1, TURNO.length - 1)], fuerza: 1 + SEMI.deVuelta * cumplidas };
}

/** Mientras llega la venganza de la piedra, o si nada se cuela (`proximoSuelto` infinito), no salen. */
const descansan = (estado) => !estado.heroe || estado.calma || estado.proximoSuelto === Infinity || estado.amanecio || Boolean(venganza(estado));

export function pasoSemijefes(estado, eventos) {
  arder(estado, eventos);
  const toca = !descansan(estado) && semijefeDe(estado);
  if (!toca) { if (estado.semi) estado.semi.proximo = Math.max(estado.semi.proximo, estado.tiempo + SEMI.primero); return; }
  if (estado.semi?.tipo !== toca.tipo) estado.semi = { tipo: toca.tipo, proximo: estado.tiempo + SEMI.primero, nuevo: true };
  const s = estado.semi;
  if (estado.tiempo < s.proximo) return;
  s.proximo = estado.tiempo + SEMI.cada;
  if (estado.enemigos.filter((e) => ENEMIGOS[e.tipo].semi).length >= SEMI.vivos) return;
  const lugar = bordeDeLuz(estado, azar(estado) * Math.PI * 2, SEMI.borde);
  if (!lugar) return;
  const e = crearEnemigo(estado, toca.tipo, lugar.x, lugar.y, nivelEn(estado, lugar.x, lugar.y));
  Object.assign(e, { vida: e.vida * toca.fuerza, vidaMax: e.vidaMax * toca.fuerza, fuerza: e.fuerza * toca.fuerza });
  if (s.nuevo) eventos.push({ tipo: 'semijefe', que: toca.tipo, x: lugar.x, y: lugar.y });
  delete s.nuevo;
}

/** Lo que dejó prendido el Carbonero: quema de a un segundo. */
function arder(estado, eventos) {
  const h = vivo(estado);
  if (!h?.arde) return;
  if (estado.tiempo >= h.arde.hasta) { h.arde = null; return; }
  if (estado.tiempo < h.arde.en) return;
  h.arde.en += 1;
  herir(estado, h, h.arde.danio, eventos);
}

/** Lo propio de cada golpe. `h`: el héroe si lo alcanzó, con la vida que tenía `antes`. */
export const EFECTOS = {
  frena(estado, e, M, h) { if (h) h.cepo = { hasta: estado.tiempo + M.dura, frena: M.frena }; },
  arde(estado, e, M, h) { if (h && !h.muertoHasta) h.arde = { hasta: estado.tiempo + M.dura, en: estado.tiempo + 1, danio: M.quema * e.fuerza }; },
  ki(estado, e, M, h) { if (h) h.ki = Math.max(0, h.ki - atributosHeroe(h).kiMax * M.ki); },
  anima(estado, e, M) { for (const o of estado.enemigos) if (o !== e && o.vida > 0 && !ENEMIGOS[o.tipo].jefe && distancia(o, e) <= M.radio) o.vida = Math.min(o.vidaMax, o.vida + o.vidaMax * M.cura); },
  chupa(estado, e, M, h) { if (h) e.vida = Math.min(e.vidaMax, e.vida + e.vidaMax * M.chupa); },
};
/** Cuánto le pega al héroe: el Verdugo, el doble si está malherido. */
export const fuerzaDelGolpe = (M, h) => (M.efecto === 'remata' && h.vida < atributosHeroe(h).vidaMax / 2 ? 2 : 1);
