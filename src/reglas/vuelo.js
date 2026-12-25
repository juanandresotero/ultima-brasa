// Las alas de ceniza dejan volar al héroe. Aparecen entre la segunda y la tercera hoguera. Si no las tomó, vuelven al cruzar
// el portal: con sus ojos los muros le cortan el paso, y ahí es cuando más sirven.
import { HEROE as H } from '../datos.js';
import { bloqueada, construccionEn, distancia } from './estado.js';
import { alLado, cruzoPortal } from './final.js';
import { vivo } from './heroe.js';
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

/** Pide despegar o bajar: ocurre en el paso siguiente, así se ve y se oye. */
export function volar(estado) {
  const h = vivo(estado);
  if (!h?.alas) return { ok: false, motivo: 'Todavía no tenés las alas' };
  if (estado.huella) return { ok: false, motivo: 'Acá adentro no hay lugar para volar' };
  if (!h.volando && h.ki < A.kiMinimo) return { ok: false, motivo: 'No te alcanza el ki para despegar: volvé a la luz para recuperarlo' };
  h.pideVuelo = true;
  return { ok: true };
}

/** `golpear(radio, danio)`: lo que hace al caer sobre los enemigos. */
export function pasoVuelo(estado, h, dt, golpear, eventos) {
  const pide = h.pideVuelo;
  h.pideVuelo = false;
  if (!h.volando) {
    if (!pide) return;
    h.volando = true;
    h.vuelaDesde = estado.tiempo;
    eventos.push({ tipo: 'volar', x: h.x, y: h.y });
    return;
  }
  h.ki = Math.max(0, h.ki - A.ki * dt);
  if (!pide && h.ki) return;
  h.volando = false;
  const [x, y] = [Math.round(h.x), Math.round(h.y)];
  if (bloqueada(estado, x, y) || (h.primera && construccionEn(estado, x, y))) Object.assign(h, alLado(estado, { x, y }));
  const fuerte = estado.tiempo - h.vuelaDesde >= A.golpe.despuesDe;
  if (fuerte) golpear(A.golpe.radio, A.golpe.danio);
  eventos.push({ tipo: 'aterrizar', x: h.x, y: h.y, radio: fuerte ? A.golpe.radio : 0 });
}
