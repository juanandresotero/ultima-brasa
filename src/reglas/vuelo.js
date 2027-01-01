// Las alas de ceniza dejan volar al héroe. Aparecen entre la segunda y la tercera hoguera. Si no las tomó, vuelven al cruzar
// el portal: con sus ojos los muros le cortan el paso, y ahí es cuando más sirven. Al principio aguanta poco: se mejoran con cristal.
// Fuera de tu luz casi no se puede volar: se cansa mucho más rápido y, si se queda sin aliento ahí, cae mareado.
import { HEROE as H } from '../datos.js';
import { bloqueada, cierra, construccionEn, distancia, indice, tope } from './estado.js';
import { alLado, cruzoPortal } from './final.js';
import { atributosHeroe, vivo } from './heroe.js';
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

/** El nivel de sus alas, de 1 al más alto. Las de partidas de antes de que se mejoraran son de nivel 1. */
export const nivelAlas = (h) => Math.min(A.aguante.length, Math.max(1, h.alasNivel ?? 1));
/** Cuántos segundos aguanta volando, y cuántas veces más rápido va que a pie. Crecen con el nivel de las alas. */
export const aguante = (h) => A.aguante[nivelAlas(h) - 1];
export const velocidadAlas = (h) => A.velocidad[nivelAlas(h) - 1];
/** Lo que cuesta la próxima mejora, o null si ya están al máximo. */
export const costoAlas = (h) => A.costo[nivelAlas(h) - 1] ?? null;

/** Sube las alas un nivel con cristal: aguanta más y va un poco más rápido. */
export function mejorarAlas(estado) {
  const h = estado.heroe;
  if (!h?.alas) return { ok: false, motivo: 'Todavía no tenés las alas' };
  const costo = costoAlas(h);
  if (costo === null) return { ok: false, motivo: 'Las alas ya están al máximo' };
  if (costo > tope(estado)) return { ok: false, motivo: `Hacen falta ${costo} de cristal y solo te entran ${tope(estado)}: subí Estantes en Mejoras o encendé otra hoguera` };
  if (estado.recursos.cristal < costo) return { ok: false, motivo: `Hacen falta ${costo} de cristal` };
  estado.recursos.cristal -= costo;
  h.alasNivel = nivelAlas(h) + 1;
  h.aire = aguante(h); // las alas nuevas llegan descansadas
  return { ok: true };
}
/** El aliento que le queda, en segundos de vuelo. En una partida guardada de antes, lo tiene todo. */
export const aliento = (h) => h.aire ?? aguante(h);
/** ¿Recuperó lo suficiente como para despegar? */
export const descansado = (h) => aliento(h) >= aguante(h) * A.minimo;
/** ¿Le alcanza el ki para despegar? Pide lo mismo que el aliento: una parte de un vuelo. */
export const conKi = (h) => h.ki >= atributosHeroe(h).kiMax * A.ki * A.minimo;
/** Le suma o le saca una parte de todo su aliento. */
export function cambiarAliento(h, parte) {
  h.aire = Math.max(0, Math.min(aguante(h), aliento(h) + aguante(h) * parte));
}

/** Pide despegar o bajar: ocurre en el paso siguiente, así se ve y se oye. */
export function volar(estado) {
  const h = vivo(estado);
  if (!h?.alas) return { ok: false, motivo: 'Todavía no tenés las alas' };
  if (estado.huella) return { ok: false, motivo: 'Acá adentro no hay lugar para volar' };
  if (h.mareadoHasta > estado.tiempo && h.mareadoHasta <= estado.tiempo + A.mareo) return { ok: false, motivo: 'Está mareado: en un momento se recompone' };
  if (!h.volando && !descansado(h)) return { ok: false, motivo: 'Está recuperando el aliento: en unos segundos puede volver a volar' };
  if (!h.volando && !conKi(h)) return { ok: false, motivo: 'No le alcanza el ki para volar: se recupera en tu luz' };
  h.pideVuelo = true;
  return { ok: true };
}

/** `golpear(radio, danio)`: lo que hace al caer sobre los enemigos. */
export function pasoVuelo(estado, h, dt, golpear, eventos) {
  const pide = h.pideVuelo;
  h.pideVuelo = false;
  if (!h.volando) {
    cambiarAliento(h, dt / A.recarga); // en el piso recupera el aliento rápido
    if (!pide || !descansado(h) || !conKi(h)) return;
    h.volando = true;
    h.vuelaDesde = estado.tiempo;
    eventos.push({ tipo: 'volar', x: h.x, y: h.y });
    return;
  }
  // Volar cansa y gasta ki. Cuando se queda sin una de las dos cosas, baja solo. Fuera de tu luz se cansa mucho más rápido, y si se le acaba ahí cae mareado.
  const aOscuras = estado.modo === 'expansion' && !estado.luzBase?.[indice(estado, Math.round(h.x), Math.round(h.y))];
  const gasto = dt * (aOscuras ? A.enSombra : 1);
  if (!h.primera) h.aire = Math.max(0, aliento(h) - gasto); // con sus ojos volar no cansa, solo gasta ki: ver así ya es bastante más difícil
  h.ki = Math.max(0, h.ki - (atributosHeroe(h).kiMax * A.ki * gasto) / aguante(h));
  const queda = Math.min(aliento(h), h.ki);
  if (!pide && queda) return;
  const mareado = !queda && aOscuras;
  if (mareado) h.mareadoHasta = estado.tiempo + A.mareo;
  if (!queda) eventos.push({ tipo: mareado ? 'mareado' : 'cansado', x: h.x, y: h.y, sinKi: !h.ki });
  h.volando = false;
  const [x, y] = [Math.round(h.x), Math.round(h.y)];
  if (bloqueada(estado, x, y) || (h.primera && cierra(construccionEn(estado, x, y)))) Object.assign(h, alLado(estado, { x, y }));
  const fuerte = !mareado && estado.tiempo - h.vuelaDesde >= A.golpe.despuesDe; // el que cae mareado no golpea a nadie
  if (fuerte) golpear(A.golpe.radio, A.golpe.danio);
  eventos.push({ tipo: 'aterrizar', x: h.x, y: h.y, radio: fuerte ? A.golpe.radio : 0 });
}
