// Las bombas de luz del héroe: una bolita que sale rebotando, alumbra por donde pasa, se queda quieta y explota.
// Donde explota queda una zona de luz por un rato: no lastima, pero a los monstruos les duelen los ojos y andan más lento.
// La aprende con la segunda hoguera del acto uno. Se recargan solas, de a una. Todo va en cuenta regresiva y no con la hora:
// el héroe pasa de un mapa a otro, y cada mapa tiene su reloj.
import { HEROE } from '../datos.js';
import { bloqueada, cierra, construccionEn } from './estado.js';
import { iluminar } from './luz.js';

const B = HEROE.bomba;
const casilla = (o) => `${Math.round(o.x)},${Math.round(o.y)}`;
const pasa = (estado, x, y) => !bloqueada(estado, Math.round(x), Math.round(y)) && !cierra(construccionEn(estado, Math.round(x), Math.round(y)));

/** Cuántas le quedan. Sin haberla aprendido, ninguna. */
export const cargasDe = (heroe) => heroe.bombas?.cargas ?? 0;
/** ¿Ya le toca saberla? En el acto uno, con dos hogueras que hayan ardido alguna vez; después, siempre. */
const leToca = (estado) => (estado.episodio ?? 1) > 1 || (estado.hogueras ?? []).filter((o) => o.encendidaEn !== undefined).length >= B.hogueras;
/** A qué altura va una bomba en este momento, en casillas: cada rebote, más bajo. */
export const alturaBomba = (b) => (b.salto < B.saltos ? Math.sin(b.va * Math.PI) * B.alto * B.achica ** b.salto : 0);

/** Tira una hacia (dx, dy). */
export function tirarBomba(estado, dx, dy) {
  const h = estado.heroe;
  const largo = Math.hypot(dx, dy);
  if (!h?.bombas || h.cautivo || h.muertoHasta || !largo) return { ok: false, motivo: 'Ahora no puede' };
  const suyas = h.bombas;
  if (!suyas.cargas) return { ok: false, motivo: 'No le quedan bombas de luz: se recargan solas' };
  if (suyas.cargas === B.cargas) suyas.falta = B.recarga; // recién ahora empieza a recargar
  suyas.cargas--;
  (estado.bombas ??= []).push({ x: h.x, y: h.y, dx: dx / largo, dy: dy / largo, salto: 0, va: 0 });
  iluminar(estado);
  return { ok: true };
}

export function pasoBombas(estado, dt, eventos) {
  const h = estado.heroe;
  // La aprende en el mundo, no en una cueva: ahí no hay hogueras que contar. Queda anotada en él, que es quien pasa de un mapa a otro.
  if (h && !h.bombas && !h.cautivo && !estado.huella && leToca(estado)) {
    h.bombas = { cargas: B.cargas, falta: B.recarga };
    eventos.push({ tipo: 'bombaAprendida' });
  }
  const suyas = h?.bombas;
  if (suyas && suyas.cargas < B.cargas && (suyas.falta -= dt) <= 0) { suyas.cargas++; suyas.falta = B.recarga; }
  if (!estado.bombas?.length && !estado.destellos?.length) return;
  let cambio = false;
  for (const b of estado.bombas ?? []) {
    const antes = casilla(b);
    if (b.salto < B.saltos) { // todavía rebota: cada salto, más corto y más rápido
      const tarda = B.tarda * B.acorta ** b.salto;
      const avance = B.largo * B.achica ** b.salto * dt / tarda;
      if (pasa(estado, b.x + b.dx * avance, b.y + b.dy * avance)) [b.x, b.y] = [b.x + b.dx * avance, b.y + b.dy * avance];
      else [b.dx, b.dy] = [-b.dx, -b.dy]; // contra una pared o un muro, vuelve
      if ((b.va += dt / tarda) >= 1) {
        [b.va, b.salto] = [0, b.salto + 1];
        eventos.push({ tipo: 'bombaRebota', x: b.x, y: b.y });
        if (b.salto === B.saltos) b.espera = B.espera;
      }
    } else if ((b.espera -= dt) <= 0) {
      (estado.destellos ??= []).push({ x: b.x, y: b.y, falta: B.dura });
      eventos.push({ tipo: 'bombaExplota', x: b.x, y: b.y });
      b.fue = true;
    }
    cambio ||= b.fue || casilla(b) !== antes;
  }
  for (const d of estado.destellos ?? []) {
    cambio ||= (d.falta -= dt) <= 0;
    // En esa luz les duelen los ojos: andan más lento mientras estén adentro.
    for (const e of estado.enemigos) {
      if ((e.x - d.x) ** 2 + (e.y - d.y) ** 2 > B.radio ** 2) continue;
      e.frenado = Math.max(e.frenadoHasta > estado.tiempo ? e.frenado : 0, B.frena);
      e.frenadoHasta = Math.max(e.frenadoHasta ?? 0, estado.tiempo + 0.4);
    }
  }
  if (!cambio) return;
  estado.bombas = (estado.bombas ?? []).filter((b) => !b.fue);
  estado.destellos = (estado.destellos ?? []).filter((d) => d.falta > 0);
  iluminar(estado);
}
