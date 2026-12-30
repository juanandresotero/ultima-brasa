// Los que cuidan las hogueras: quién le toca a cada una, sus golpes y cuándo quedan libres. Caminan y pegan de cerca como cualquier
// enemigo (enemigos.js); acá está lo propio: se plantan, marcan el piso y recién después pegan. Todo se puede esquivar.
import { ENEMIGOS } from '../datos.js';
import { MANIAS, SOCIOS, SOLOS } from '../datos-guardianes.js';
import { EFECTOS, fuerzaDelGolpe } from './semijefes.js';
import { atributos } from './atributos.js';
import { amparado, daniarConstruccion } from './combate.js';
import { bloqueada, construccionEn, distancia, indice } from './estado.js';
import { lluviaSobre } from './eterna.js';
import { daniarHeroe, vivo } from './heroe.js';
import { fuentesDeLuz } from './luz.js';
import { sortearEnemigo } from './mundo.js';
import { crearEnemigo } from './oleadas.js';
import { esBlanco, pasoSiguiente, rencorDe, rompen } from './rutas.js';
import { daniarSoldado } from './soldados.js';

/** Quiénes cuidan la hoguera número `k` de `n`, contando en el orden en que se las va despertando. */
export function guardianesDe(k, n, semilla = 0) {
  if (k >= n - 1) return ['primero', ...SOCIOS];
  if (k === n - 2) return SOCIOS;
  // Si en este mundo no entran todos, cambian de una partida a otra.
  return [SOLOS[(k + (n - 2 < SOLOS.length ? semilla : 0)) % SOLOS.length]];
}

/** Los que despiertan en esa hoguera. Una vez libres no vuelven: si la oscuridad la recupera, manda a uno sin nombre. */
export function repartirGuardianes(estado, h) {
  if (h.vencida || h.encendidaEn !== undefined) return ['jefe'];
  const yaTienen = (o) => o !== h && (o.guardianes || o.encendidaEn !== undefined || estado.nidos[o.nido - 1].despierto);
  h.guardianes ??= guardianesDe(estado.hogueras.filter(yaTienen).length, estado.hogueras.length, estado.semilla);
  return h.guardianes;
}

export function pasoGuardianes(estado, eventos) {
  for (const e of [...estado.enemigos]) if (ENEMIGOS[e.tipo].manias && e.vida > 0) pelear(estado, e, eventos);
  for (const h of estado.hogueras ?? []) {
    if (!h.guardianes || h.vencida || !estado.nidos[h.nido - 1].despierto) continue;
    if (estado.enemigos.some((e) => e.vida > 0 && e.nido === h.nido && ENEMIGOS[e.tipo].guardian)) continue;
    h.vencida = true;
    eventos.push({ tipo: 'guardianLibre', x: h.x, y: h.y, quienes: h.guardianes });
  }
}

function pelear(estado, e, eventos) {
  const { tiempo } = estado;
  const tipo = ENEMIGOS[e.tipo];
  if (e.carga) {
    if (tiempo >= e.carga.hasta) caer(estado, e, eventos);
    return;
  }
  if (amparado(estado, e)) { // manda a sus socios y espera donde está: recién pelea cuando ya no queda ninguno
    e.quietoHasta = tiempo + 0.5;
    return;
  }
  if (e.quietoHasta > tiempo) return;
  e.maniaEn ??= tiempo + 2;
  if (tiempo < e.maniaEn) return;
  const que = tipo.manias[(e.vueltas ?? 0) % tipo.manias.length];
  e.vueltas = (e.vueltas ?? 0) + 1;
  const donde = (MANIAS[que].cerca ? pegado : APUNTAR[que])(estado, e, MANIAS[que]);
  if (!donde) {
    e.maniaEn = tiempo + 0.5; // no tiene a quién: prueba con la que sigue
    return;
  }
  const { aviso, radio } = MANIAS[que];
  e.maniaEn = tiempo + tipo.cada * (apurado(estado, e) ? tipo.furia : 1);
  e.carga = { que, desde: tiempo, hasta: tiempo + aviso, radio, ...donde };
  e.quietoHasta = e.carga.hasta;
  eventos.push({ tipo: 'mania', que, x: e.x, y: e.y });
}

/** Malherido, o sin su hermano, no descansa. */
const apurado = (estado, e) => e.vida < e.vidaMax / 3
  || (ENEMIGOS[e.tipo].socio && !estado.enemigos.some((o) => o !== e && o.vida > 0 && o.nido === e.nido && ENEMIGOS[o.tipo].socio));

const cercano = (lista, e, alcance) => lista.reduce((m, o) => { const d = distancia(o, e); return d <= (m?.d ?? alcance) ? { o, d } : m; }, null)?.o;
/** A quién le pega: al héroe si lo tiene cerca y en el piso; si no, a lo que da luz, a lo que quedó a oscuras, a la torre que lo lastimó (si se vengan) o a lo que le corta el paso. */
function blanco(estado, e, alcance) {
  const h = vivo(estado);
  if (h && !h.volando && distancia(h, e) <= alcance) return h;
  if (rompen(estado)) return cercano(estado.construcciones, e, alcance);
  const sigue = pasoSiguiente(estado, e);
  const torre = rencorDe(estado, e);
  return cercano(estado.construcciones.filter((c) => esBlanco(estado, c) || c === torre || indice(estado, c.x, c.y) === sigue), e, alcance);
}

/** Los semi jefes golpean alrededor suyo, y solo a lo que tienen pegado. */
const pegado = (estado, e, { alcance }) => (blanco(estado, e, alcance) ? { puntos: [{ x: e.x, y: e.y }] } : null);

const VECINAS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const libre = (estado, { x, y }) => !bloqueada(estado, x, y) && !construccionEn(estado, x, y);
// Dónde va a caer cada golpe, o null si no tiene a quién.
const APUNTAR = {
  tala(estado, e, { alcance, cuantos, paso }) {
    const b = blanco(estado, e, alcance);
    if (!b) return null;
    const a = Math.atan2(b.y - e.y, b.x - e.x);
    return { puntos: Array.from({ length: cuantos }, (_, i) => ({ x: e.x + Math.cos(a) * paso * (i + 1), y: e.y + Math.sin(a) * paso * (i + 1) })) };
  },
  campana: (estado, e, { alcance }) => (blanco(estado, e, alcance) ? { puntos: [{ x: e.x, y: e.y }] } : null),
  apagon(estado, e, { alcance }) {
    const farol = cercano(fuentesDeLuz(estado).filter((c) => c !== estado.nucleo && c.tipo !== 'hoguera'), e, alcance);
    return farol ? { puntos: [{ x: farol.x, y: farol.y }] } : null;
  },
  salto(estado, e, { alcance }) {
    const b = blanco(estado, e, alcance);
    if (!b) return null;
    const p = { x: Math.round(b.x), y: Math.round(b.y) };
    // Cae sobre lo que apunta; si es una torre o un muro, al lado, del lado de donde viene. Si no hay lugar, salta donde está.
    const lugares = VECINAS.map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).filter((o) => libre(estado, o));
    const cae = libre(estado, p) ? p : lugares.sort((o, q) => distancia(o, e) - distancia(q, e))[0] ?? { x: e.x, y: e.y };
    return { ...cae, puntos: [p] };
  },
  piedras(estado, e, { alcance, cuantos }) {
    const b = blanco(estado, e, alcance);
    return b ? { puntos: lluviaSobre(estado, b, cuantos) } : null;
  },
  // Se cierra el cielo alrededor suyo: a salvo, solo la luz más cercana de las que él no puede apagar, el Núcleo o un pozo sellado. Si no hay ninguna cerca, no lo hace: no habría adónde correr.
  eclipse(estado, e, { alcance }) {
    const luz = cercano([estado.nucleo, ...(estado.hogueras ?? []).filter((h) => h.encendida)], e, alcance);
    return luz ? { puntos: [{ x: luz.x, y: luz.y }] } : null;
  },
};

function caer(estado, e, eventos) {
  const { que, puntos, radio, x, y } = e.carga;
  const M = MANIAS[que];
  e.carga = null;
  const toca = (o) => (M.afuera ? distancia(e, o) <= M.afuera && !puntos.some((p) => distancia(p, o) <= radio) : puntos.some((p) => distancia(p, o) <= radio));
  if (M.afuera) eventos.push({ tipo: 'eclipseCae', x: puntos[0].x, y: puntos[0].y, radio });
  else eventos.push({ tipo: 'lluviaCae', x: puntos[0].x, y: puntos[0].y, puntos, radio, apagon: que === 'apagon' || que === 'campana', que });
  if (que === 'salto' && libre(estado, { x: Math.round(x), y: Math.round(y) })) // pudieron construir ahí mientras saltaba
    Object.assign(e, { x, y, antesX: x, antesY: y });
  const h = vivo(estado);
  const alcanzado = h && (!h.volando || M.afuera) && toca(h) ? h : null;
  if (alcanzado) daniarHeroe(estado, M.danio * e.fuerza * fuerzaDelGolpe(M, h), eventos, null, e, { atraviesa: M.efecto === 'atraviesa' });
  EFECTOS[M.efecto]?.(estado, e, M, alcanzado);
  for (const c of [...estado.construcciones]) if (toca(c)) daniarConstruccion(estado, c, M.parte ? atributos(c).vidaMax * M.parte : M.obra * e.fuerza, eventos);
  for (const s of estado.soldados ?? []) if (toca(s)) daniarSoldado(estado, s, (M.obra ?? M.danio) * e.fuerza, eventos);
  if (M.llama) llamar(estado, e, M);
}

function llamar(estado, e, { llama, hijos }) {
  const [x, y] = [Math.round(e.x), Math.round(e.y)];
  const faltan = hijos - estado.enemigos.filter((o) => o.deGuardian === e.id).length;
  for (let i = 0; i < Math.min(llama, faltan); i++) crearEnemigo(estado, sortearEnemigo(estado, x, y), x, y, e.nivel).deGuardian = e.id;
}
