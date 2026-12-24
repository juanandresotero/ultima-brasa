import { CONSTRUCCIONES, ENEMIGOS, EXPANSION } from '../datos.js';
import { bono } from './arbol.js';
import { atributos } from './atributos.js';
import { auras } from './auras.js';
import { azar } from './azar.js';
import { quitarConstruccion } from './estado.js';
import { ganarExperiencia } from './experiencia.js';
import { iluminada } from './luz.js';

const cerca = (a, b, radio) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= radio * radio;
const DURA_VENENO = 3;
const RADIO_RENACER = 8;
const RADIO_PERFORAR = 1.5;
const RADIO_SALTO = 2.6;
const PIERDE_POR_SALTO = 0.75;

export function daniarConstruccion(estado, c, cantidad, eventos, { atacante, explosion } = {}) {
  if (c.vida <= 0) return;
  const a = atributos(c);
  if (explosion && a.antibombas) cantidad *= 1 - a.antibombas;
  const danio = Math.max(1, (cantidad - a.defensa) * (1 - bono(estado, 'bastion')));
  c.ultimoGolpe = estado.tiempo;
  eventos.push({ tipo: 'golpe', x: c.x, y: c.y, escudo: c.escudo > 0 });
  const recibido = Math.min(danio, c.escudo + c.vida);
  const absorbido = Math.min(c.escudo, danio);
  c.escudo -= absorbido;
  c.vida -= danio - absorbido;
  if (CONSTRUCCIONES[c.tipo].familia === 'muro') ganarExperiencia(estado, c, recibido, eventos);
  if (atacante && a.espinas) daniarEnemigo(estado, atacante, a.espinas, eventos);
  if (c.vida <= 0) {
    if (c === estado.nucleo && bono(estado, 'renacer') && !estado.renacio) return renacer(estado, c, a, eventos);
    c.vida = 0;
    eventos.push({ tipo: 'destruida', que: c.tipo, x: c.x, y: c.y });
    if (c === estado.nucleo) estado.fase = 'derrota';
    else quitarConstruccion(estado, c);
  }
}

/** Segunda brasa: el Núcleo vuelve a encenderse y aturde a los que lo rodean. */
function renacer(estado, nucleo, { vidaMax, escudoMax }, eventos) {
  estado.renacio = true;
  Object.assign(nucleo, { vida: vidaMax, escudo: escudoMax });
  for (const e of estado.enemigos) if (cerca(e, nucleo, RADIO_RENACER)) aturdir(estado, e, 4);
  eventos.push({ tipo: 'renace', x: nucleo.x, y: nucleo.y });
}

export function daniarEnemigo(estado, e, cantidad, eventos, { fuente, ignoraBlindaje } = {}) {
  const { jefe, propia, desdeTorres } = ENEMIGOS[e.tipo];
  if (e.vida <= 0 || e.dormida) return;
  if (propia && fuente) cantidad *= desdeTorres; // a Ella la vence el héroe: las torres apenas ayudan
  cantidad *= propia || iluminada(estado, Math.round(e.x), Math.round(e.y)) ? 1 + bono(estado, 'claridad') : EXPANSION.oscuridad.danioRecibido;
  if (jefe) cantidad *= 1 + bono(estado, 'cazajefes');
  const blindaje = ignoraBlindaje ? 0 : ENEMIGOS[e.tipo].blindaje ?? 0;
  let danio = Math.max(Math.min(1, cantidad), cantidad - blindaje);
  if (e.fragil && e.frenadoHasta > estado.tiempo) danio *= 1 + e.fragil;
  const real = Math.min(danio, e.vida);
  e.vida -= real;
  if (!jefe && e.vida < e.vidaMax * bono(estado, 'remate')) e.vida = 0;
  if (fuente) ganarExperiencia(estado, fuente, real, eventos);
  if (e.vida <= 0) {
    estado.bajas++;
    if (bono(estado, 'cosecha') && azar(estado) < bono(estado, 'cosecha')) estado.recursos.cristal++;
    eventos.push({ tipo: 'muerte', que: e.tipo, x: e.x, y: e.y });
  }
}

/** Dispara todo lo que tenga cadencia: torres y también alguna mina armada. */
export function pasoTorres(estado, dt, eventos) {
  const { refuerzos } = auras(estado);
  for (const c of estado.construcciones) {
    const tipo = CONSTRUCCIONES[c.tipo];
    if (!tipo.cadencia) continue;
    c.recarga -= dt;
    if (c.recarga > 1e-9) continue;
    const propios = atributos(c);
    const b = refuerzos.get(c.id);
    const a = b ? { ...propios, danio: propios.danio * (1 + b.danio), cadencia: propios.cadencia * (1 + b.cadencia) } : propios;
    const blancos = elegirBlancos(estado, c, a, tipo);
    if (!blancos.length) {
      c.recarga = 0;
      continue;
    }
    c.recarga += 1 / a.cadencia;
    const modo = tipo.disparo ?? c.tipo;
    for (const e of blancos) {
      const evento = { tipo: 'disparo', que: modo, id: c.id, x: c.x, y: c.y, ax: e.x, ay: e.y, radio: a.radio };
      eventos.push(evento);
      Object.assign(evento, DISPAROS[modo](estado, c, a, e, eventos));
    }
  }
}

function elegirBlancos(estado, c, a, tipo) {
  // En Oleadas urge lo más cercano al Núcleo; en Expansión, lo más cercano a la torre.
  const n = estado.modo === 'expansion' ? c : estado.nucleo;
  const alcance = a.alcance * (iluminada(estado, c.x, c.y) ? 1 : EXPANSION.oscuridad.alcance);
  const lejania = (e) => (e.x - n.x) ** 2 + (e.y - n.y) ** 2;
  const orden = tipo.prefiere === 'fuerte' ? (p, q) => q.vida - p.vida : (p, q) => lejania(p) - lejania(q);
  return estado.enemigos
    .filter((e) => e.vida > 0 && !e.dormida && cerca(e, c, alcance) && !(a.alcanceMin && cerca(e, c, a.alcanceMin)))
    .sort(orden)
    .slice(0, a.blancos);
}

function envenenar(estado, e, a, c) {
  e.veneno = { danio: a.veneno, hasta: estado.tiempo + DURA_VENENO, fuente: c };
}

const DISPAROS = {
  flechas(estado, c, a, e, eventos) {
    const alcanzados = [e];
    if (a.perfora) {
      const otro = estado.enemigos.find((o) => o !== e && o.vida > 0 && cerca(o, e, RADIO_PERFORAR));
      if (otro) alcanzados.push(otro);
    }
    for (const x of alcanzados) {
      const critico = a.critico && azar(estado) < a.critico;
      daniarEnemigo(estado, x, a.danio * (critico ? 3 : 1), eventos, { fuente: c });
      if (a.veneno) envenenar(estado, x, a, c);
    }
  },

  canon(estado, c, a, e, eventos) {
    const centro = { x: e.x, y: e.y };
    for (const x of estado.enemigos) {
      if (!cerca(x, centro, a.radio)) continue;
      const opciones = { fuente: c, ignoraBlindaje: a.rompe };
      daniarEnemigo(estado, x, a.danio, eventos, opciones);
      if (a.metralla) daniarEnemigo(estado, x, a.danio * a.metralla, eventos, opciones);
      if (a.aturde) aturdir(estado, x, a.aturde);
    }
  },

  hielo(estado, c, a, e, eventos) {
    const centro = { x: e.x, y: e.y };
    const alcanzados = a.radio ? estado.enemigos.filter((x) => cerca(x, centro, a.radio)) : [e];
    for (const x of alcanzados) {
      const vigente = x.frenadoHasta > estado.tiempo;
      x.frenado = Math.max(vigente ? x.frenado : 0, a.freno);
      x.fragil = Math.max(vigente ? x.fragil : 0, a.fragil ?? 0);
      x.frenadoHasta = Math.max(x.frenadoHasta, estado.tiempo + a.frenoDura);
      if (a.congela && azar(estado) < a.congela) aturdir(estado, x, 1);
      daniarEnemigo(estado, x, a.danio, eventos, { fuente: c });
    }
  },

  // El rayo salta al enemigo más a mano, perdiendo fuerza en cada salto.
  rayo(estado, c, a, e, eventos) {
    const tocados = [e];
    let danio = a.danio;
    daniarEnemigo(estado, e, danio, eventos, { fuente: c });
    for (let i = 0; i < a.saltos; i++) {
      const otro = estado.enemigos.find((o) => o.vida > 0 && !tocados.includes(o) && cerca(o, tocados.at(-1), RADIO_SALTO));
      if (!otro) break;
      danio *= PIERDE_POR_SALTO;
      daniarEnemigo(estado, otro, danio, eventos, { fuente: c });
      tocados.push(otro);
    }
    return { puntos: tocados.map(({ x, y }) => ({ x, y })) };
  },

  // Quema a todos los que estén en su alcance.
  fuego(estado, c, a, e, eventos) {
    for (const x of estado.enemigos) if (cerca(x, c, a.alcance)) daniarEnemigo(estado, x, a.danio, eventos, { fuente: c });
    return { radio: a.alcance };
  },

  esporas(estado, c, a, e, eventos) {
    const centro = { x: e.x, y: e.y };
    for (const x of estado.enemigos) {
      if (!cerca(x, centro, a.radio)) continue;
      daniarEnemigo(estado, x, a.danio, eventos, { fuente: c });
      envenenar(estado, x, a, c);
    }
  },
};

function aturdir(estado, e, segundos) {
  if (!ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + segundos);
}

export function pasoVeneno(estado, dt, eventos) {
  for (const e of estado.enemigos) {
    if (!e.veneno) continue;
    daniarEnemigo(estado, e, e.veneno.danio * dt, eventos, { fuente: e.veneno.fuente, ignoraBlindaje: true });
    if (e.veneno.hasta <= estado.tiempo) e.veneno = null;
  }
}
