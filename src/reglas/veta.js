// Lo que agrega a cada golpe un arma imbuida (imbuir.js). `golpe` trae lo que ya calculó el héroe al pegar.
import { ARMAS, ENEMIGOS } from '../datos.js';
import { IMBUIR, VETAS } from '../datos-imbuir.js';
import { distancia } from './estado.js';

/** Qué veta despierta la llama en esa arma: 'espada', 'baston', 'hacha'... */
export const vetaDeArma = ({ clase }) => ARMAS[clase]?.familia ?? (VETAS[clase] ? clase : 'espada');
/** Qué parte del golpe vale lo que agrega. 0 si no está imbuida. */
export const parteVeta = (pieza) => (pieza?.veta ? IMBUIR.parte[Math.min(pieza.veta, IMBUIR.parte.length) - 1] : 0);

/** Cuánto hay que correrse para quedar en la línea que sale de `h` hacia `angulo`. Infinity si está atrás. */
function corrido(h, e, angulo) {
  const [dx, dy] = [e.x - h.x, e.y - h.y];
  return dx * Math.cos(angulo) + dy * Math.sin(angulo) <= 0 ? Infinity : Math.abs(dy * Math.cos(angulo) - dx * Math.sin(angulo));
}

const HACE = {
  espada: (g, v) => g.alcanza(g.alcance + v.masLejos).filter((e) => !g.cerca.includes(e)).slice(0, g.blancos).map((e) => g.pegar(e)),
  baston(g, v) {
    const [primero] = g.cerca;
    if (!primero) return [];
    const otro = g.alcanza(g.alcance + v.cerca).filter((e) => !g.cerca.includes(e) && distancia(e, primero) <= v.cerca).sort((p, q) => distancia(p, primero) - distancia(q, primero))[0];
    return [g.pegar(otro ?? primero)];
  },
  arco: (g, v) => [-1, 1].map((lado) => {
    const angulo = g.h.mirando + lado * v.giro * Math.PI / 180;
    const e = g.alcanza(g.alcance).find((o) => o.vida > 0 && corrido(g.h, o, angulo) <= v.ancho + (ENEMIGOS[o.tipo].cuerpo ?? 0));
    if (e) return g.pegar(e);
    const largo = g.blanco ? distancia(g.blanco, g.h) : g.alcance; // no le dio a nadie: se clava a la misma distancia
    return { x: g.h.x + Math.cos(angulo) * largo, y: g.h.y + Math.sin(angulo) * largo };
  }),
  hacha: (g, v) => g.cerca.filter((e) => e.vida > 0).map((e) => {
    const danio = g.total * g.parte * v.arde;
    if (!(e.arde?.danio > danio)) e.arde = { danio, hasta: g.estado.tiempo + v.dura, fuente: null, delHeroe: true };
    return { x: e.x, y: e.y };
  }),
  mazo(g, v) {
    const [primero] = g.cerca;
    if (!primero) return [];
    return g.alcanza(g.alcance + v.radio).filter((e) => !g.cerca.includes(e) && distancia(e, primero) <= v.radio).map((e) => {
      if (!ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, g.estado.tiempo + v.aturde);
      return g.pegar(e);
    });
  },
  pica: (g, v) => g.alcanza(g.alcance + v.masLejos).filter((e) => !g.cerca.includes(e) && corrido(g.h, e, g.h.mirando) <= v.ancho + (ENEMIGOS[e.tipo].cuerpo ?? 0)).slice(0, v.cuantos).map((e) => g.pegar(e)),
  daga: (g) => g.cerca.slice(0, 1).map((e) => g.pegar(e)),
};

/**
 * Después de cada golpe. `alcanza(radio)`: los enemigos a los que llega esa arma hasta ahí, del más cercano al más lejano. `cerca`: a los que ya les pegó.
 * `blanco`: a quién le apuntaba, si había alguien. `total`: lo que hizo el golpe. `pegar(e, danio)`: lastimar.
 */
export function golpeDeVeta(estado, h, golpe, eventos) {
  const parte = parteVeta(h.piezas.arma);
  if (!parte) return;
  const que = vetaDeArma(h.piezas.arma);
  const pegar = (e) => { const punto = { x: e.x, y: e.y }; if (e.vida > 0) golpe.pegar(e, golpe.total * parte); return punto; };
  const puntos = HACE[que]({ ...golpe, estado, h, parte, pegar }, VETAS[que]);
  const centro = golpe.cerca[0] ?? golpe.blanco;
  eventos.push({ tipo: 'veta', que, x: h.x, y: h.y, angulo: h.mirando, alcance: golpe.alcance, puntos, ...(centro && { ax: centro.x, ay: centro.y }) });
}
