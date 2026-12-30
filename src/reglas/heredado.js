// Las pasivas del legado del héroe (LEGADO.muta): se despiertan una vez con piedras de meteoro y crecen solas con cada grado.
// Fuerza: cada tanto, un golpe cargado. Ki: un campo que frena los golpes y se rehace. Aguante: renacer (en heroe.js). Bomba de luz: la estela (en bombas.js).
// Todo va en cuenta regresiva y no con la hora: el héroe pasa de un mapa a otro, y cada mapa tiene su reloj.
import { LEGADO } from '../datos.js';

/** Lo que tiene de esa pasiva con el grado que lleva, un valor por dato; null si no la despertó. */
export function pasiva(h, id) {
  const grado = h.bonos?.general[`pasiva-${id}`];
  if (!grado) return null;
  return Object.fromEntries(Object.entries(LEGADO[id].muta).map(([k, v]) => [k, Array.isArray(v) ? v[grado - 1] : v]));
}

export function pasoHeredado(h, dt, eventos) {
  if (h.acomoda > 0) h.acomoda -= dt;
  const golpe = pasiva(h, 'filo');
  h.carga = golpe ? Math.max(0, Math.min(h.carga ?? golpe.cada, golpe.cada) - dt) : null;
  const campo = pasiva(h, 'sello');
  if (!campo) { h.campo = null; return; }
  const c = h.campo ??= { golpes: campo.golpes, falta: campo.vuelve };
  if (c.golpes >= campo.golpes) { c.falta = campo.vuelve; return; }
  if ((c.falta -= dt) > 0) return;
  c.falta = campo.vuelve;
  if (++c.golpes === 1) eventos.push({ tipo: 'campoVuelve', x: h.x, y: h.y }); // estaba roto
}

/** Cuánto más fuerte sale este golpe: con la carga llena la gasta. */
export function gastarCarga(h) {
  const golpe = pasiva(h, 'filo');
  if (!golpe || h.carga !== 0) return 0;
  h.carga = golpe.cada;
  return golpe.mas;
}

/** El campo frena el golpe y pierde uno de los que aguanta. Devuelve lo que igual le llega: solo de uno enorme pasa algo. */
export function frenarConCampo(h, cantidad, vidaMax, desde, eventos) {
  const campo = pasiva(h, 'sello');
  if (!campo || !h.campo?.golpes) return cantidad;
  h.campo.golpes--;
  eventos.push({ tipo: 'campoGolpe', x: h.x, y: h.y, angulo: desde ? Math.atan2(desde.y - h.y, desde.x - h.x) : -Math.PI / 2, roto: !h.campo.golpes });
  return Math.max(0, cantidad - vidaMax * campo.tope);
}
