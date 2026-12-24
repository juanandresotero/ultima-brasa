import { ENEMIGOS, FURIA, HEROE, PODERES } from '../datos.js';
import { bono } from './arbol.js';
import { atributos } from './atributos.js';
import { auras, enZona } from './auras.js';
import { daniarConstruccion } from './combate.js';
import { bloqueada, construccionEn as loQueHay, distancia, indice } from './estado.js';
import { daniarHeroe, vivo } from './heroe.js';
import { iluminada } from './luz.js';
import { crearEnemigo } from './oleadas.js';
import { rutas, rutasHacia } from './rutas.js';

/** Lo que un monstruo ve en esa casilla: hay construcciones que aprenden a pasar inadvertidas. */
function construccionEn(estado, x, y) {
  const c = loQueHay(estado, x, y);
  return c && atributos(c).ignorado ? null : c;
}

const SEGUNDOS_POR_GOLPE = 1;
const CUERPO_A_CUERPO = 0.9;

/** Multiplicador de daño: crece si la noche se estira demasiado. */
export const furia = (estado) =>
  estado.modo === 'expansion' ? 1 : 1 + Math.max(0, estado.tiempo - estado.inicioNoche - FURIA.desde) * FURIA.porSegundo;

export function pasoEnemigos(estado, dt, eventos) {
  const { frenan } = auras(estado);
  const encandilar = bono(estado, 'encandilar');
  for (const e of [...estado.enemigos]) {
    if (estado.fase === 'derrota') return;
    const tipo = ENEMIGOS[e.tipo];
    if (tipo.propia) continue; // se mueve en final.js
    e.antesX = e.x;
    e.antesY = e.y;
    if (e.vida <= 0 || e.quietoHasta > estado.tiempo) continue;
    if (tipo.llama && estado.tiempo >= e.llamaEn) {
      e.llamaEn += tipo.cadaCuanto;
      for (let i = 0; i < tipo.llama; i++) crearEnemigo(estado, 'comun', Math.round(e.x), Math.round(e.y), e.nivel);
    }

    const lento = frenan.reduce((m, f) => (enZona(f, e) ? Math.max(m, f.frena) : m), 0);
    const ciego = encandilar && iluminada(estado, Math.round(e.x), Math.round(e.y)) ? encandilar : 0;
    const avance = tipo.velocidad * dt * (1 - lento) * (1 - ciego);
    if (perseguir(estado, e, tipo, avance, eventos)) continue;
    const cx = Math.round(e.x);
    const cy = Math.round(e.y);
    const cazando = e.caza && !estado.piedra.rota && vivo(estado);
    const sig = (cazando ? rutasHacia(estado, estado.piedra) : rutas(estado))[indice(estado, cx, cy)];
    if (sig < 0) continue;
    const destino = { x: sig % estado.lado, y: Math.floor(sig / estado.lado) };
    // Blindados, explosivos y jefe atacan lo que tengan al lado; el resto, solo lo que les corta el paso.
    const blanco = construccionEn(estado, destino.x, destino.y)
      ?? (tipo.agresivo || tipo.explota ? vecina(estado, cx, cy) : null);
    if (!blanco) mover(estado, e, destino, avance);
    else if (tipo.explota) {
      // Se acerca al centro de su casilla para alcanzar también a las construcciones vecinas.
      const aca = { x: cx, y: cy };
      if (distancia(e, aca) > 0.05) mover(estado, e, aca, avance);
      else explotar(estado, e, tipo, eventos);
    }
    else if (estado.tiempo >= e.golpeEn) {
      e.golpeEn = estado.tiempo + SEGUNDOS_POR_GOLPE;
      daniarConstruccion(estado, blanco, tipo.danio * e.fuerza * furia(estado), eventos, { atacante: e });
    }
  }
}

/** Si ve al héroe, deja su camino y va por él. Así el héroe puede provocar y traer enemigos hacia las torres. */
function perseguir(estado, e, tipo, avance, eventos) {
  const h = vivo(estado);
  if (!h || h.volando) return false;
  const d = distancia(e, h);
  if (d > (h.desafioHasta > estado.tiempo ? PODERES.desafio.radio : h.vista ?? HEROE.vista)) return false;
  if (d > CUERPO_A_CUERPO) {
    const f = Math.min(1, avance / d);
    const [x, y] = [Math.round(e.x + (h.x - e.x) * f), Math.round(e.y + (h.y - e.y) * f)];
    if (bloqueada(estado, x, y) || construccionEn(estado, x, y)) return false; // no atraviesa montes ni muros: sigue su camino normal
    mover(estado, e, h, avance);
  } else if (tipo.explota) explotar(estado, e, tipo, eventos);
  else if (estado.tiempo >= e.golpeEn) {
    e.golpeEn = estado.tiempo + SEGUNDOS_POR_GOLPE;
    daniarHeroe(estado, tipo.danio * e.fuerza, eventos, e);
  }
  return true;
}

function vecina(estado, cx, cy) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const c = construccionEn(estado, cx + dx, cy + dy);
      if (c) return c;
    }
  }
  return null;
}

function mover(estado, e, destino, paso) {
  if (e.frenadoHasta > estado.tiempo) paso *= 1 - e.frenado;
  const d = distancia(e, destino);
  const f = d <= paso ? 1 : paso / d;
  e.x += (destino.x - e.x) * f;
  e.y += (destino.y - e.y) * f;
}

function explotar(estado, e, tipo, eventos) {
  e.vida = 0;
  eventos.push({ tipo: 'explosion', x: e.x, y: e.y, radio: tipo.radio });
  const danio = tipo.danio * e.fuerza * furia(estado);
  for (const c of [...estado.construcciones]) {
    if (distancia(c, e) <= tipo.radio) daniarConstruccion(estado, c, danio, eventos, { explosion: true });
  }
  const h = vivo(estado);
  if (h && !h.volando && distancia(h, e) <= tipo.radio) daniarHeroe(estado, danio, eventos);
}
