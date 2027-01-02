// Lo que hace peligrosa a la cueva del dragón, además de los que muerden: escupidores que dejan charcos de veneno, chisperos que tiran
// de a tres, nubes negras que persiguen y descargan rayos, y el fuego que el dragón desparrama. Todo se marca en el piso antes de caer: mirando, se esquiva.
import { CUEVA, ENEMIGOS } from '../datos.js';
import { azar } from './azar.js';
import { distancia } from './estado.js';
import { despejado } from './crias.js';
import { daniarHeroe, herir, vivo } from './heroe.js';

const P = CUEVA.peligros;

/** Marca un lugar donde va a caer algo. `de`: desde dónde viene, para dibujarlo en el aire. */
const marcar = (mapa, que, { x, y }, fuerza, de = null) => (mapa.avisos ??= []).push({ que, x, y, de, radio: P[que].radio, desde: mapa.tiempo, hasta: mapa.tiempo + P[que].aviso, danio: P[que].danio * fuerza, fuerza });
/** Deja el piso ardiendo o envenenado un rato. */
export const dejarCharco = (mapa, que, { x, y }, fuerza) => (mapa.charcos ??= []).push({ que, x, y, radio: P[que].radio, hasta: mapa.tiempo + P[que].queda, danio: P[que].quema * fuerza });
/** Una ronda o un abanico de balas desde `e`, que siguen derecho: las mueve crias.js. */
function tirar(mapa, e, angulos, { velocidad, dura, danio }, de) {
  for (const a of angulos) (mapa.dardos ??= []).push({ x: e.x, y: e.y, vx: Math.cos(a) * velocidad, vy: Math.sin(a) * velocidad, hasta: mapa.tiempo + dura, danio: danio * e.fuerza, de });
}

/** El que tira: se planta, avisa y suelta. Devuelve si le toca tirar ahora. */
function turno(mapa, e, h, { cada, desde, aviso = 0 }) {
  if (!h || !e.sigue || e.quietoHasta > mapa.tiempo) { e.apunta = null; return false; } // aturdido, pierde el tiro
  if (e.apunta) { if (mapa.tiempo < e.apunta) return false; e.apunta = null; return true; }
  e.tiraEn ??= mapa.tiempo + azar(mapa) * cada;
  if (mapa.tiempo < e.tiraEn || distancia(e, h) > desde || !despejado(mapa, e, h)) return false;
  e.tiraEn = mapa.tiempo + cada * (0.85 + azar(mapa) * 0.3); // no todos a la vez
  if (!aviso) return true;
  e.apunta = mapa.tiempo + aviso;
  return false;
}

export function pasoPeligros(mapa, dt, eventos) {
  const h = vivo(mapa);
  for (const e of mapa.enemigos) {
    if (e.vida <= 0) continue;
    if (e.tipo === 'escupidor' && turno(mapa, e, h, P.veneno)) {
      marcar(mapa, 'veneno', h, e.fuerza, { x: e.x, y: e.y });
      eventos.push({ tipo: 'dardo', x: e.x, y: e.y, que: 'escupidor' });
    } else if (e.tipo === 'chispero' && turno(mapa, e, h, P.balas)) {
      const a = Math.atan2(h.y - e.y, h.x - e.x);
      tirar(mapa, e, [a - P.balas.abre, a, a + P.balas.abre], P.balas, 'chispero');
      eventos.push({ tipo: 'dardo', x: e.x, y: e.y, que: 'chispero' });
    } else if (ENEMIGOS[e.tipo].ronda && !e.dormida && e.sigue && !e.carga && h) {
      const { ronda } = ENEMIGOS[e.tipo];
      e.rondaEn ??= mapa.tiempo + ronda.cada / 2;
      if (mapa.tiempo < e.rondaEn) continue;
      e.rondaEn = mapa.tiempo + ronda.cada;
      const gira = azar(mapa) * 6.3;
      tirar(mapa, e, Array.from({ length: ronda.balas }, (_, i) => gira + (i / ronda.balas) * Math.PI * 2), ronda, 'cria');
      eventos.push({ tipo: 'dardo', x: e.x, y: e.y, que: 'cria' });
    }
  }
  if (mapa.nubes?.length) mapa.nubes = mapa.nubes.filter((n) => pasoNube(mapa, n, h, dt, eventos));
  if (mapa.avisos?.length) mapa.avisos = mapa.avisos.filter((a) => a.hasta > mapa.tiempo || caer(mapa, a, h, eventos));
  if (mapa.charcos?.length) pisar(mapa, h, dt, eventos);
}

/** La nube duerme hasta que pasa el héroe. Después lo sigue despacio y descarga; cuando se queda sin rayos, se deshace. */
function pasoNube(mapa, n, h, dt, eventos) {
  const N = P.nube;
  if (!h) return true;
  const d = distancia(n, h);
  if (!n.despierta) {
    if (d < N.ve) Object.assign(n, { despierta: true, rayoEn: mapa.tiempo + N.cada / 2 });
    return true;
  }
  if (d > N.pierde) { n.despierta = false; return true; }
  if (d > N.encima) { n.x += ((h.x - n.x) / d) * N.velocidad * dt; n.y += ((h.y - n.y) / d) * N.velocidad * dt; }
  if (mapa.tiempo < n.rayoEn) return true;
  n.rayoEn = mapa.tiempo + N.cada;
  for (let i = 0; i < N.rayos; i++) { // uno sobre él y los otros alrededor, para que no alcance con dar un paso a cualquier lado
    const [a, r] = [azar(mapa) * 6.3, i ? 1.6 + azar(mapa) * 1.4 : 0];
    marcar(mapa, 'rayo', { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r }, n.fuerza, { x: n.x, y: n.y });
  }
  eventos.push({ tipo: 'nubeCarga', x: n.x, y: n.y });
  return ++n.van < N.descargas;
}

function caer(mapa, a, h, eventos) {
  eventos.push({ tipo: 'peligroCae', que: a.que, x: a.x, y: a.y, radio: a.radio });
  if (h && distancia(h, a) <= a.radio) daniarHeroe(mapa, a.danio, eventos, null, a);
  if (P[a.que].queda) dejarCharco(mapa, a.que, a, a.fuerza);
  return false;
}

/** Parado en un charco, pierde vida de a poco. Varios encimados no suman. */
function pisar(mapa, h, dt, eventos) {
  mapa.charcos = mapa.charcos.filter((c) => c.hasta > mapa.tiempo);
  const en = h && mapa.charcos.filter((c) => distancia(c, h) <= c.radio).sort((a, b) => b.danio - a.danio)[0];
  if (!en) { mapa.pisa = null; return; }
  if (mapa.pisa !== en.que) eventos.push({ tipo: 'pisaCharco', x: h.x, y: h.y, que: en.que });
  mapa.pisa = en.que;
  herir(mapa, h, en.danio * dt, eventos);
}

/** Reparte lo peligroso entre los que ya hay, del principio al fondo. `sumar(e, tipo)`: pone uno cerca de `e`. `cerca(e)`: un lugar libre al lado. */
export function repartirPeligros(mapa, otros, veces, sumar, cerca, fuerza) {
  for (const [tipo, cuantos] of Object.entries(P.suman)) {
    const n = Math.min(Math.round(cuantos * veces), Math.floor(otros.length / 3));
    for (let i = 0; i < n; i++) sumar(otros[Math.floor(((i + 0.5) / n) * otros.length)], tipo);
  }
  const n = Math.min(P.nube.tope, Math.round(P.nube.cuantas * veces), Math.floor(otros.length / 5));
  mapa.nubes = [];
  for (let i = 0; i < n; i++) {
    const desde = Math.floor((i / n) * otros.length);
    for (let k = 0; k < 8; k++) { // si justo ahí no puede ir (un fogón, la guarida), prueba con los que siguen
      const p = cerca(otros[(desde + k * 3) % otros.length]);
      if (!p) continue;
      mapa.nubes.push({ ...p, van: 0, fuerza });
      break;
    }
  }
}
/** Al salir no queda nada en el aire. */
export const limpiarPeligros = (mapa) => Object.assign(mapa, { avisos: [], charcos: [], dardos: [] });
