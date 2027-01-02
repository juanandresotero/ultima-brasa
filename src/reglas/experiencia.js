import { CONSTRUCCIONES, EXPERIENCIA as X, habilidadesTipo } from '../datos.js';
import { bono } from './arbol.js';
import { aprendenJuntas } from './actos.js';
import { cambiarProgreso, valeComo } from './atributos.js';

const RADIO2 = X.radioReparto ** 2;

/** Experiencia que pide el nivel siguiente. */
export const paraSubir = (p) => Math.round(p.costoNivel * p.nivel ** (p.curva ?? 1));

/** Cuánta más experiencia dan los monstruos por lo que ya se avanzó en la historia. */
export const porMision = (estado) => (aprendenJuntas(estado) ? 1 + X.porMision * (X.misionesAntes[estado.episodio ?? 1] + (estado.mision ?? 1) - 1) : 1);

export function ganarExperiencia(estado, c, puntos, eventos) {
  const { familia, torre } = CONSTRUCCIONES[c.tipo];
  puntos *= (1 + bono(estado, 'saber')) * (familia === 'mina' ? 1 : porMision(estado));
  sumar(estado, c, familia === 'muro' ? puntos * X.factorMuro : puntos, eventos);
  if (!torre || c.progreso.compartido) return;
  const vecinas = estado.construcciones.filter(
    (o) => o !== c && CONSTRUCCIONES[o.tipo].torre && (o.x - c.x) ** 2 + (o.y - c.y) ** 2 <= RADIO2,
  );
  for (const v of vecinas) sumar(estado, v, (puntos * X.reparto) / vecinas.length, eventos);
}

function sumar(estado, c, puntos, eventos) {
  const p = c.progreso;
  const tipo = valeComo(c); // lo que aguanta una puerta se lo enseña a su muro
  if (!habilidadesTipo(tipo) || p.nivel >= X.nivelMax) return;
  p.puntos += puntos;
  while (p.nivel < X.nivelMax && p.puntos >= paraSubir(p)) {
    p.puntos -= paraSubir(p);
    cambiarProgreso(estado, c, () => {
      p.nivel++;
      if (habilidadesTipo(tipo)[p.nivel]) p.pendientes.push(p.nivel);
    });
    eventos.push({ tipo: 'nivel', id: c.id, x: c.x, y: c.y, nivel: p.nivel });
  }
  if (p.nivel >= X.nivelMax) p.puntos = 0;
}
