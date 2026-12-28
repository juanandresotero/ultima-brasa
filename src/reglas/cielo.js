// La pelea en el aire: los que salen a buscar al héroe cuando vuela lejos de la luz de la base. Cada uno pelea distinto.
// Si el héroe baja, lo dejan y se van: de a pie no hay con qué alcanzarlos, salvo flechas, poderes y torres.
import { BIOMAS, CIELO as C, ENEMIGOS } from '../datos.js';
import { azar, entero } from './azar.js';
import { alAlcance } from './camino.js';
import { dentro, distancia } from './estado.js';
import { daniarHeroe, vivo } from './heroe.js';
import { biomaEn, lejania, nivelEn } from './mundo.js';
import { sinDragon } from './cueva.js';
import { crearEnemigo, multitud } from './oleadas.js';
import { cambiarAliento } from './vuelo.js';

const vuela = (e) => Boolean(ENEMIGOS[e.tipo].vuela);

export function pasoCielo(estado, dt, eventos) {
  const h = vivo(estado);
  const arriba = Boolean(h?.volando);
  if (arriba) salirABuscarlo(estado, h, dt, eventos);
  else if (h?.cielo > 0) h.cielo = 0; // al bajar, la cuenta empieza de nuevo: si no, al despegar le caía una bandada en el acto
  let sobran = false;
  for (const e of estado.enemigos) {
    if (!vuela(e)) continue;
    e.antesX = e.x;
    e.antesY = e.y;
    if (e.vida <= 0) continue;
    if (!arriba) { irse(estado, e, dt); sobran ||= e.seVa <= estado.tiempo; continue; }
    e.seVa = null;
    e.sigue = distancia(e, h) < C.ve;
    if (e.quietoHasta > estado.tiempo) continue;
    if (e.sigue) PELEA[e.tipo](estado, e, ENEMIGOS[e.tipo], h, dt, eventos);
    else ir(estado, e, h, dt);
  }
  if (sobran) estado.enemigos = estado.enemigos.filter((e) => !vuela(e) || e.vida <= 0 || !(e.seVa <= estado.tiempo));
  if (estado.dardos?.length) moverDardos(estado, arriba ? h : null, dt, eventos);
}

/** Fuera de la luz, al rato de estar en el aire aparece una bandada de las que viven en esa zona. */
function salirABuscarlo(estado, h, dt, eventos) {
  if (estado.amanecio) return; // con sol, el cielo quedó limpio
  if (estado.luzBase[Math.round(h.y) * estado.lado + Math.round(h.x)]) return;
  h.cielo = (h.cielo ?? 0) + dt;
  if (h.cielo < C.primera || estado.enemigos.filter(vuela).length > C.quedan) return;
  h.cielo = C.primera - C.cada / sinDragon(estado);
  const tipo = sortear(estado, h);
  const { grupo, junto } = ENEMIGOS[tipo];
  const cuantos = Math.min(C.maximo, Math.round((grupo[0] + entero(estado, 0, grupo[1] - grupo[0])) * (grupo[1] > 1 ? multitud(estado) : 1)));
  const banda = [...Array(cuantos).fill(tipo), ...(junto ? Array(junto[1]).fill(junto[0]) : [])];
  // Vienen de frente, así se los ve llegar.
  const rumbo = Math.hypot(h.dx, h.dy) ? Math.atan2(h.dy, h.dx) : h.mirando;
  const nivel = Math.max(nivelEn(estado, h.x, h.y), Math.round(h.nivel * C.nivel));
  let salieron = 0;
  for (const que of banda) {
    const lugar = lugarEnElCielo(estado, h, rumbo);
    if (!lugar) continue;
    crearEnemigo(estado, que, lugar.x, lugar.y, nivel);
    salieron++;
  }
  if (salieron) eventos.push({ tipo: 'cielo', que: tipo, x: h.x, y: h.y, cantidad: salieron });
}

function sortear(estado, h) {
  const cerca = lejania(estado, h.x, h.y) < C.guivernoDesde * (estado.escala ?? 1);
  const pesos = Object.entries(BIOMAS[biomaEn(estado, Math.round(h.x), Math.round(h.y))].cielo).filter(([t]) => t !== 'guiverno' || !cerca);
  let n = azar(estado) * pesos.reduce((s, [, p]) => s + p, 0);
  return (pesos.find(([, p]) => (n -= p) <= 0) ?? pesos[0])[0];
}

function lugarEnElCielo(estado, h, rumbo) {
  for (let i = 0; i < 12; i++) {
    const a = rumbo + (azar(estado) - 0.5) * (1.2 + i * 0.45);
    const d = C.min + azar(estado) * (C.max - C.min);
    const p = { x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d };
    if (dentro(estado, Math.round(p.x), Math.round(p.y)) && alAlcance(estado, p.x, p.y)) return p;
  }
  return null;
}

// ---------- Moverse ----------
/** Avanza hacia un punto. `veces`: multiplica su velocidad. */
function ir(estado, e, p, dt, veces = 1) {
  const d = distancia(e, p);
  if (d < 0.01) return;
  const freno = e.frenadoHasta > estado.tiempo ? 1 - e.frenado : 1;
  const f = Math.min(1, (ENEMIGOS[e.tipo].velocidad * veces * freno * dt) / d);
  e.x += (p.x - e.x) * f;
  e.y += (p.y - e.y) * f;
}
/** Un lugar alrededor del héroe, distinto para cada uno: así no quedan todos encimados. */
const ronda = (estado, e, h, radio, gira = 0.5) => { const a = e.id * 2.4 + estado.tiempo * gira; return { x: h.x + Math.cos(a) * radio, y: h.y + Math.sin(a) * radio }; };

function irse(estado, e, dt) {
  e.sigue = false;
  e.seVa ??= estado.tiempo + C.seVan;
  const { x, y } = estado.heroe;
  const d = Math.hypot(e.x - x, e.y - y) || 1;
  const p = { x: e.x + ((e.x - x) / d) * 5, y: e.y + ((e.y - y) / d) * 5 };
  if (dentro(estado, Math.round(p.x), Math.round(p.y))) ir(estado, e, p, dt);
}

/** Muerde si lo tiene al lado. Devuelve si pegó. */
function morder(estado, e, T, h, eventos, alcance = C.muerde) {
  if (estado.tiempo < e.golpeEn || distancia(e, h) > alcance) return false;
  e.golpeEn = estado.tiempo + T.cada;
  daniarHeroe(estado, T.danio * e.fuerza, eventos, e);
  return true;
}

function tirar(estado, e, T, h, eventos, abre = 0) {
  e.golpeEn = estado.tiempo + T.cada;
  const a = Math.atan2(h.y - e.y, h.x - e.x) + abre;
  (estado.dardos ??= []).push({ x: e.x, y: e.y, vx: Math.cos(a) * T.tiro.velocidad, vy: Math.sin(a) * T.tiro.velocidad, hasta: estado.tiempo + T.tiro.dura, danio: T.danio * e.fuerza, de: e.tipo });
  eventos.push({ tipo: 'dardo', x: e.x, y: e.y, que: e.tipo });
}

// ---------- Cómo pelea cada uno ----------
const PELEA = {
  // Viene en zigzag, muerde y se aparta: es fácil de matar, pero son muchos.
  murcielago(estado, e, T, h, dt, eventos) {
    if (e.aparta > estado.tiempo) return ir(estado, e, ronda(estado, e, h, 3.4), dt);
    const [dx, dy] = [h.x - e.x, h.y - e.y];
    const zig = Math.sin(estado.tiempo * 5 + e.id) * 0.7;
    if (distancia(e, h) > 0.7) ir(estado, e, { x: h.x - dy * zig, y: h.y + dx * zig }, dt);
    if (morder(estado, e, T, h, eventos)) e.aparta = estado.tiempo + T.aparta;
  },
  // Mantiene distancia y dispara aguijones que se pueden esquivar.
  avispon(estado, e, T, h, dt, eventos) {
    ir(estado, e, ronda(estado, e, h, T.lejos, 0.35), dt);
    if (estado.tiempo >= e.golpeEn && distancia(e, h) < T.tiro.desde) tirar(estado, e, T, h, eventos);
  },
  // Se queda quieta, avisa y embiste en línea recta. Si falla, queda regalada un momento.
  gargola(estado, e, T, h, dt, eventos) {
    const t = estado.tiempo;
    if (e.embiste) {
      const m = e.embiste;
      if (t < m.sale) return;
      if (!m.dx) { const d = distancia(e, h) || 1; [m.dx, m.dy] = [(h.x - e.x) / d, (h.y - e.y) / d]; }
      if (t >= m.hasta) { e.embiste = null; e.descansa = t + T.descansa; return; }
      ir(estado, e, { x: e.x + m.dx * 9, y: e.y + m.dy * 9 }, dt, T.embestida);
      if (!m.pego && distancia(e, h) < C.muerde) { m.pego = true; daniarHeroe(estado, T.danio * e.fuerza, eventos, e); }
      return;
    }
    if (e.descansa > t) return;
    ir(estado, e, ronda(estado, e, h, 3.6), dt);
    if (distancia(e, h) < T.desde) { e.embiste = { sale: t + T.avisa, hasta: t + T.avisa + T.dura }; eventos.push({ tipo: 'avisa', x: e.x, y: e.y }); }
  },
  // Se esfuma y aparece a su espalda. Su golpe duele poco, pero le chupa el aliento que lo sostiene en el aire.
  espectro(estado, e, T, h, dt, eventos) {
    const d = distancia(e, h);
    if (estado.tiempo >= (e.saltaEn ??= estado.tiempo + T.salta * (0.4 + azar(estado) * 0.6)) && d > 1.6) {
      e.saltaEn = estado.tiempo + T.salta;
      e.golpeEn = Math.max(e.golpeEn, estado.tiempo + T.duda); // da tiempo a darse vuelta
      eventos.push({ tipo: 'esfuma', x: e.x, y: e.y });
      Object.assign(e, { x: h.x - Math.cos(h.mirando) * 1.2, y: h.y - Math.sin(h.mirando) * 1.2 });
      Object.assign(e, { antesX: e.x, antesY: e.y });
      eventos.push({ tipo: 'esfuma', x: e.x, y: e.y });
      return;
    }
    if (d > 0.8) ir(estado, e, h, dt);
    if (morder(estado, e, T, h, eventos)) cambiarAliento(h, -T.chupa / 100);
  },
  // Gira alrededor y escupe fuego en abanico. Si lo tiene encima, muerde.
  guiverno(estado, e, T, h, dt, eventos) {
    ir(estado, e, ronda(estado, e, h, T.lejos, 0.55), dt);
    if (morder(estado, e, T, h, eventos, 1.3)) return;
    if (estado.tiempo >= e.golpeEn && distancia(e, h) < T.tiro.desde) for (const abre of [-0.32, 0, 0.32]) tirar(estado, e, T, h, eventos, abre);
  },
};

function moverDardos(estado, h, dt, eventos) {
  estado.dardos = estado.dardos.filter((d) => {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (d.hasta <= estado.tiempo) return false;
    if (!d.danio || !h || !h.volando || distancia(d, h) > C.toca) return true; // sin daño: es solo lo que se ve de un golpe que ya se dio
    daniarHeroe(estado, d.danio, eventos, null, { x: d.x - d.vx, y: d.y - d.vy });
    return false;
  });
}
