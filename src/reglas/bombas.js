// Las bombas de luz del héroe: una bolita que sale rebotando, alumbra por donde pasa, se queda quieta y explota.
// Donde explota queda una zona de luz por un rato: no lastima, pero a los monstruos les duelen los ojos: andan más lento y se cubren peor.
// Las hace la pieza rara que encuentra en la cueva, antes del dragón: cuando la toca la esencia de lo oscuro, la devuelve hecha luz.
// Por eso se recargan solas, de a una, y cada esencia que junta le da una entera. Todo va en cuenta regresiva y no con la hora:
// el héroe pasa de un mapa a otro, y cada mapa tiene su reloj.
import { HEROE } from '../datos.js';
import { bloqueada, cierra, construccionEn } from './estado.js';
import { pasiva } from './heredado.js';
import { iluminar, radioNube } from './luz.js';

const B = HEROE.bomba;
const casilla = (o) => `${Math.round(o.x)},${Math.round(o.y)}`;
const pasa = (estado, x, y) => !bloqueada(estado, Math.round(x), Math.round(y)) && !cierra(construccionEn(estado, Math.round(x), Math.round(y)));

/** Cuántas le quedan. Sin haberla aprendido, ninguna. */
export const cargasDe = (heroe) => heroe.bombas?.cargas ?? 0;
/** ¿Ya puede hacerlas? En el acto uno, desde que tiene su primera pieza rara; después, siempre. */
const leToca = (estado) => (estado.episodio ?? 1) > 1 || (estado.heroe.partes ?? 0) >= 1;
/** La esencia de un monstruo le hace una bomba, si le falta alguna. Devuelve si se la hizo. */
export function darBomba(heroe) {
  if (!heroe.bombas || heroe.bombas.cargas >= B.cargas) return false;
  heroe.bombas.cargas++;
  return true;
}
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

/** Si despertó la estela y atraviesa una nube, sale dejando un rastro de esa luz por donde camina. El rastro no la renueva: hace falta otra nube. Devuelve si dejó un pedazo. */
function dejarEstela(estado, h, dt) {
  const e = h && !h.cautivo && !h.muertoHasta && pasiva(h, 'bomba');
  if (!e) return false;
  if (estado.destellos?.some((d) => !d.rastro && (d.x - h.x) ** 2 + (d.y - h.y) ** 2 <= radioNube(d) ** 2)) { h.estela = { falta: e.dura, x: h.x, y: h.y }; return false; }
  if (!h.estela || (h.estela.falta -= dt) <= 0) { h.estela = null; return false; }
  if (Math.hypot(h.x - h.estela.x, h.y - h.estela.y) < e.casillas) return false;
  [h.estela.x, h.estela.y] = [h.x, h.y];
  (estado.destellos ??= []).push({ x: h.x, y: h.y, falta: e.queda, dura: e.queda, radio: e.radio, rastro: true });
  return true;
}

export function pasoBombas(estado, dt, eventos) {
  const h = estado.heroe;
  // Queda anotado en él, que es quien pasa de un mapa a otro.
  if (h && !h.bombas && !h.cautivo && leToca(estado)) {
    h.bombas = { cargas: B.cargas, falta: B.recarga };
    eventos.push({ tipo: 'bombaAprendida' });
  }
  const suyas = h?.bombas;
  if (suyas && suyas.cargas < B.cargas && (suyas.falta -= dt) <= 0) { suyas.cargas++; suyas.falta = B.recarga; }
  let cambio = dejarEstela(estado, h, dt);
  if (!estado.bombas?.length && !estado.destellos?.length) return;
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
      const { radioBomba = 0, duraBomba = 0 } = h?.bonos?.general ?? {};
      const [radio, dura] = [B.radio + radioBomba, B.dura + duraBomba];
      (estado.destellos ??= []).push({ x: b.x, y: b.y, falta: dura, dura, radio });
      eventos.push({ tipo: 'bombaExplota', x: b.x, y: b.y });
      b.fue = true;
    }
    cambio ||= b.fue || casilla(b) !== antes;
  }
  for (const d of estado.destellos ?? []) {
    cambio ||= (d.falta -= dt) <= 0;
    // En esa luz les duelen los ojos: mientras estén adentro andan más lento y se cubren peor.
    for (const e of estado.enemigos) {
      if ((e.x - d.x) ** 2 + (e.y - d.y) ** 2 > radioNube(d) ** 2) continue;
      e.frenado = Math.max(e.frenadoHasta > estado.tiempo ? e.frenado : 0, B.frena);
      e.frenadoHasta = Math.max(e.frenadoHasta ?? 0, estado.tiempo + 0.4);
      e.marca = Math.max(e.marcaHasta > estado.tiempo ? e.marca : 0, B.debilita);
      e.marcaHasta = Math.max(e.marcaHasta ?? 0, estado.tiempo + 0.4);
    }
  }
  if (!cambio) return;
  estado.bombas = (estado.bombas ?? []).filter((b) => !b.fue);
  estado.destellos = (estado.destellos ?? []).filter((d) => d.falta > 0);
  iluminar(estado);
}
