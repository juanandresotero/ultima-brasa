// Las alas de ceniza dejan volar al héroe. Aparecen entre la segunda y la tercera hoguera. Si no las tomó, vuelven al cruzar
// el portal: con sus ojos los muros le cortan el paso, y ahí es cuando más sirven.
import { EVOLUCIONES, HEROE as H } from '../datos.js';
import { bloqueada, construccionEn, distancia } from './estado.js';
import { alLado, cruzoPortal } from './final.js';
import { evolucion, vivo } from './heroe.js';
import { lugarOscuro } from './misiones.js';

const A = H.alas;

/** Las hace aparecer, las entrega o las pierde: si se enciende la tercera hoguera antes de tomarlas, se apagan. */
export function pasoAlas(estado, eventos) {
  const encendidas = estado.hogueras.filter((h) => h.encendidaEn !== undefined).length;
  if (cruzoPortal(estado) && !estado.heroe.alas && (!estado.alas || estado.alas.perdida)) {
    estado.alas = { ...lugarOscuro(estado, A.min, A.max), tomada: false, perdida: false, vuelven: true };
    eventos.push({ tipo: 'alas', x: estado.alas.x, y: estado.alas.y, vuelven: true });
    return;
  }
  if (!estado.alas) {
    if (encendidas !== A.desde) return;
    estado.alas = { ...lugarOscuro(estado, A.min, A.max), tomada: false, perdida: false };
    eventos.push({ tipo: 'alas', x: estado.alas.x, y: estado.alas.y });
    return;
  }
  const { alas } = estado;
  if (alas.tomada || alas.perdida) return;
  const h = vivo(estado);
  if (h && distancia(h, alas) < A.toca) {
    alas.tomada = true;
    h.alas = true;
    eventos.push({ tipo: 'alasTomadas', x: alas.x, y: alas.y });
  } else if (encendidas > A.desde && !alas.vuelven) {
    alas.perdida = true;
    eventos.push({ tipo: 'alasPerdidas', x: alas.x, y: alas.y });
  }
}

/** Las alas que todavía esperan en el mundo, o null. */
export const alasSueltas = ({ alas }) => (alas && !alas.tomada && !alas.perdida ? alas : null);

/** Cuántos segundos aguanta volando. Crece con cada forma del héroe. */
export const aguante = (h) => A.aguante[Math.min(A.aguante.length - 1, Math.max(0, EVOLUCIONES.indexOf(evolucion(h))))];
/** El aliento que le queda, en segundos de vuelo. En una partida guardada de antes, lo tiene todo. */
export const aliento = (h) => h.aire ?? aguante(h);
/** ¿Recuperó lo suficiente como para despegar? */
export const descansado = (h) => aliento(h) >= aguante(h) * A.minimo;
/** Le suma o le saca una parte de todo su aliento. */
export function cambiarAliento(h, parte) {
  h.aire = Math.max(0, Math.min(aguante(h), aliento(h) + aguante(h) * parte));
}

/** Pide despegar o bajar: ocurre en el paso siguiente, así se ve y se oye. */
export function volar(estado) {
  const h = vivo(estado);
  if (!h?.alas) return { ok: false, motivo: 'Todavía no tenés las alas' };
  if (estado.huella) return { ok: false, motivo: 'Acá adentro no hay lugar para volar' };
  if (!h.volando && !descansado(h)) return { ok: false, motivo: 'Está recuperando el aliento: en unos segundos puede volver a volar' };
  h.pideVuelo = true;
  return { ok: true };
}

/** `golpear(radio, danio)`: lo que hace al caer sobre los enemigos. */
export function pasoVuelo(estado, h, dt, golpear, eventos) {
  const pide = h.pideVuelo;
  h.pideVuelo = false;
  if (!h.volando) {
    cambiarAliento(h, dt / A.recarga); // en el piso recupera el aliento rápido
    if (!pide || !descansado(h)) return;
    h.volando = true;
    h.vuelaDesde = estado.tiempo;
    eventos.push({ tipo: 'volar', x: h.x, y: h.y });
    return;
  }
  // Volar no gasta ki: cansa. Cuando se queda sin aliento, baja solo.
  h.aire = Math.max(0, aliento(h) - dt);
  if (!pide && h.aire) return;
  if (!h.aire) eventos.push({ tipo: 'cansado', x: h.x, y: h.y });
  h.volando = false;
  const [x, y] = [Math.round(h.x), Math.round(h.y)];
  if (bloqueada(estado, x, y) || (h.primera && construccionEn(estado, x, y))) Object.assign(h, alLado(estado, { x, y }));
  const fuerte = estado.tiempo - h.vuelaDesde >= A.golpe.despuesDe;
  if (fuerte) golpear(A.golpe.radio, A.golpe.danio);
  eventos.push({ tipo: 'aterrizar', x: h.x, y: h.y, radio: fuerte ? A.golpe.radio : 0 });
}
