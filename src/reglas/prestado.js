// Lo que hace una esencia mientras dura (ESENCIAS en datos.js). Dejarla ir gasta una; si ya estaba obrando, le suma tiempo.
// Todo va en cuenta regresiva y no con la hora, como lo heredado: el héroe pasa de un mapa a otro, y cada mapa tiene su reloj.
import { ESENCIAS } from '../datos.js';

const { tipos, golpea } = ESENCIAS;

/** Lo que le suman a un número del héroe las esencias que están obrando. */
export const dePrestado = (h, k) => Object.keys(h.prestados ?? {}).reduce((t, id) => t + (tipos[id]?.don?.[k] ?? 0), 0);
/** ¿Alguna de las que obran trae eso? */
export const conPrestado = (h, k) => Object.keys(h.prestados ?? {}).some((id) => tipos[id]?.[k]);
export const cuantasEsencias = (h) => Object.values(h?.esencias ?? {}).reduce((t, n) => t + n, 0);

export function usarEsencia(estado, id) {
  const h = estado.heroe;
  if (!h || h.cautivo || h.muertoHasta) return { ok: false, motivo: 'Tu héroe está caído' };
  if (!Object.hasOwn(tipos, id ?? '') || !h.esencias?.[id]) return { ok: false, motivo: 'De esa esencia no te queda ninguna' };
  if (!--h.esencias[id]) delete h.esencias[id];
  h.prestados = { ...h.prestados, [id]: (h.prestados?.[id] ?? 0) + tipos[id].dura };
  h.recienUsada = id; // el aviso sale en el próximo paso, con los demás eventos
  return { ok: true };
}

/** `alrededor(radio)`: los enemigos que tiene cerca. `pegar(enemigo, danio)`: le pega con la fuerza del héroe. */
export function pasoPrestado(estado, h, dt, { alrededor, pegar }, eventos) {
  if (h.recienUsada) {
    eventos.push({ tipo: 'esenciaUsada', que: h.recienUsada, x: h.x, y: h.y });
    delete h.recienUsada;
  }
  for (const id of Object.keys(h.prestados ?? {})) {
    if (tipos[id] && (h.prestados[id] -= dt) > 0) continue;
    delete h.prestados[id];
    if (tipos[id]) eventos.push({ tipo: 'esenciaTermina', que: id, x: h.x, y: h.y });
  }
  if (h.prestados?.hoguera && (h.quemaEn = (h.quemaEn ?? 0) - dt) <= 0) {
    h.quemaEn = golpea.hoguera.cada;
    for (const e of alrededor(golpea.hoguera.radio)) pegar(e, golpea.hoguera.danio);
  }
  if (h.prestados?.tormenta && (h.rayoEn = (h.rayoEn ?? 0) - dt) <= 0) {
    const { cada, radio, danio, aturde } = golpea.tormenta;
    const [blanco] = alrededor(radio).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    if (!blanco) return; // sin nadie cerca queda listo para el primero que venga
    h.rayoEn = cada;
    pegar(blanco, danio);
    blanco.quietoHasta = Math.max(blanco.quietoHasta ?? 0, estado.tiempo + aturde);
    eventos.push({ tipo: 'rayoEsencia', x: blanco.x, y: blanco.y });
  }
}

/** El que iba a caer y tenía la promesa de volver: se levanta ahí mismo, entero. Devuelve si la tenía. */
export function volverDelGolpe(h, vidaMax, eventos) {
  if (!h.prestados?.regreso) return false;
  delete h.prestados.regreso;
  Object.assign(h, { vida: vidaMax, acomoda: golpea.regreso.acomoda, mareadoHasta: 0 });
  eventos.push({ tipo: 'heroeRenace', x: h.x, y: h.y, enElLugar: true });
  return true;
}
