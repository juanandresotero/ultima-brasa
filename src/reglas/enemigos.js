import { CUEVA, EMBOSCADA, ENEMIGOS, FURIA, HEROE, PIEDRA, PODERES } from '../datos.js';
import { bono } from './arbol.js';
import { atributos } from './atributos.js';
import { auras, enZona } from './auras.js';
import { daniarConstruccion } from './combate.js';
import { despejado } from './crias.js';
import { bloqueada, construccionEn as loQueHay, distancia, indice } from './estado.js';
import { daniarHeroe, vivo } from './heroe.js';
import { iluminada } from './luz.js';
import { sortearEnemigo } from './mundo.js';
import { crearEnemigo } from './oleadas.js';
import { blancoDeMarea } from './marea.js';
import { rutasAlAndar, rutasHacia } from './rutas.js';
import { daniarSoldado, guerreroJunto } from './soldados.js';
import { preparar } from './combate.js';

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
    if (tipo.propia || tipo.vuela) continue; // Ella se mueve en final.js, el dragón en cueva.js y los del cielo en cielo.js
    e.antesX = e.x;
    e.antesY = e.y;
    if (e.vida <= 0 || e.quietoHasta > estado.tiempo) continue;
    if (tipo.quieta) {
      // La raíz: no camina ni pega. Si hay alguien cerca, sigue sacando monstruos hasta su tope.
      const h = vivo(estado);
      const vigilada = estado.luzBase[Math.round(e.y) * estado.lado + Math.round(e.x)] || (h && distancia(h, e) < tipo.cerca);
      if (vigilada && estado.tiempo >= e.llamaEn && estado.enemigos.filter((o) => o.deRaiz === e.id).length < tipo.hijos) {
        e.llamaEn = estado.tiempo + tipo.cadaCuanto;
        for (let i = 0; i < tipo.llama; i++) {
          // Si al costado hay roca o agua, sale de la raíz misma: adentro de la piedra quedaba trabado para siempre.
          const lado = Math.round(e.x) + (i % 2 ? 1 : -1);
          crearEnemigo(estado, sortearEnemigo(estado, e.x, e.y), bloqueada(estado, lado, Math.round(e.y)) ? Math.round(e.x) : lado, Math.round(e.y), e.nivel).deRaiz = e.id;
        }
      }
      continue;
    }
    if (tipo.llama && estado.tiempo >= e.llamaEn) {
      e.llamaEn += tipo.cadaCuanto;
      for (let i = 0; i < tipo.llama; i++) crearEnemigo(estado, 'comun', Math.round(e.x), Math.round(e.y), e.nivel);
    }

    const lento = frenan.reduce((m, f) => (enZona(f, e) ? Math.max(m, f.frena) : m), 0);
    const ciego = encandilar && iluminada(estado, Math.round(e.x), Math.round(e.y)) ? encandilar : 0;
    const avance = (e.marea ? PIEDRA.marea.velocidad : tipo.velocidad) * dt * (1 - lento) * (1 - ciego);
    if (trabado(estado, e, tipo, eventos)) continue;
    if (perseguir(estado, e, tipo, avance, eventos) || estado.huella) continue; // en la cueva no buscan la luz: esperan al héroe
    const cx = Math.round(e.x);
    const cy = Math.round(e.y);
    const cazando = e.caza && !estado.piedra.rota && vivo(estado);
    const meta = cazando ? estado.piedra : e.marea && blancoDeMarea(estado);
    const sig = (meta ? rutasHacia(estado, meta) : rutasAlAndar(estado))[indice(estado, cx, cy)];
    if (sig < 0) continue;
    const destino = { x: sig % estado.lado, y: Math.floor(sig / estado.lado) };
    // Blindados, explosivos y jefe atacan lo que tengan al lado; el resto, solo lo que les corta el paso.
    const blanco = construccionEn(estado, destino.x, destino.y)
      ?? (tipo.agresivo || tipo.explota ? vecina(estado, cx, cy) : null);
    if (!blanco) mover(estado, e, e.marea ? { x: destino.x + e.marea.dx, y: destino.y + e.marea.dy } : destino, avance); // la marea ocupa todo el ancho
    else if (tipo.explota) {
      // Se acerca al centro de su casilla para alcanzar también a las construcciones vecinas.
      const aca = { x: cx, y: cy };
      if (distancia(e, aca) > 0.05) mover(estado, e, aca, avance);
      else explotar(estado, e, tipo, eventos);
    }
    else if (estado.tiempo >= e.golpeEn) {
      e.golpeEn = estado.tiempo + SEGUNDOS_POR_GOLPE;
      daniarConstruccion(estado, blanco, tipo.danio * e.fuerza * furia(estado) * contra(estado, e, blanco), eventos, { atacante: e });
    }
  }
}

/** Si lo alcanzó un guerrero, deja de caminar y pelea con él. A los jefes y a la marea no los frena nadie: los guerreros les pegan igual. */
function trabado(estado, e, tipo, eventos) {
  if (tipo.jefe || e.marea) return false;
  const s = guerreroJunto(estado, e);
  if (!s) return false;
  preparar(estado, e, 'cuartel');
  if (tipo.explota) explotar(estado, e, tipo, eventos);
  else if (estado.tiempo >= e.golpeEn) {
    e.golpeEn = estado.tiempo + SEGUNDOS_POR_GOLPE;
    daniarSoldado(estado, s, tipo.danio * e.fuerza * furia(estado), eventos);
  }
  return true;
}

/** La marea viene a romper la defensa: al Núcleo casi no lo lastima. */
const contra = (estado, e, c) => (e.marea && c === estado.nucleo ? PIEDRA.marea.alNucleo : 1);

/** Si ve al héroe, deja su camino y va por él. Así el héroe puede provocar y traer enemigos hacia las torres. */
function perseguir(estado, e, tipo, avance, eventos) {
  const h = vivo(estado);
  if (!h || h.volando) return false;
  const d = distancia(e, h);
  const ve = e.acosa ? EMBOSCADA.ve : h.desafioHasta > estado.tiempo ? PODERES.desafio.radio : e.marea ? PIEDRA.marea.ve : tipo.ve ?? h.vista ?? HEROE.vista;
  if (d > (estado.huella && e.sigue ? CUEVA.pierde : ve)) return e.sigue = false;
  e.sigue = true;
  if (e.apunta || (tipo.distancia && d < tipo.distancia && (!tipo.tiro || despejado(estado, e, h)))) return true; // pelea de lejos: no se arrima, salvo que un árbol le tape el tiro
  if (d > CUERPO_A_CUERPO) {
    const f = Math.min(1, avance / d);
    const [x, y] = [Math.round(e.x + (h.x - e.x) * f), Math.round(e.y + (h.y - e.y) * f)];
    if (!bloqueada(estado, x, y) && !construccionEn(estado, x, y)) mover(estado, e, h, avance);
    else if (estado.huella) rodear(estado, e, h, avance);
    else return false; // no atraviesa montes ni muros: sigue su camino normal
  } else if (tipo.explota) explotar(estado, e, tipo, eventos);
  else if (estado.tiempo >= e.golpeEn) {
    e.golpeEn = estado.tiempo + SEGUNDOS_POR_GOLPE;
    daniarHeroe(estado, tipo.danio * e.fuerza, eventos, e);
  }
  return true;
}

/** Si un árbol le tapa el paso, resbala por el costado. */
function rodear(estado, e, h, avance) {
  const lados = [{ x: h.x, y: e.y }, { x: e.x, y: h.y }].sort((a, b) => distancia(b, e) - distancia(a, e));
  for (const p of lados) {
    const paso = { x: e.x + Math.sign(p.x - e.x) * avance, y: e.y + Math.sign(p.y - e.y) * avance };
    if (distancia(p, e) > 0.1 && !bloqueada(estado, Math.round(paso.x), Math.round(paso.y))) return mover(estado, e, p, avance);
  }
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
  e.delHeroe = 0; // llegó a explotar: no deja nada
  eventos.push({ tipo: 'explosion', x: e.x, y: e.y, radio: tipo.radio });
  const danio = tipo.danio * e.fuerza * furia(estado);
  for (const c of [...estado.construcciones]) {
    if (distancia(c, e) <= tipo.radio) daniarConstruccion(estado, c, danio * contra(estado, e, c), eventos, { explosion: true });
  }
  const h = vivo(estado);
  if (h && !h.volando && distancia(h, e) <= tipo.radio) daniarHeroe(estado, danio, eventos);
  for (const s of estado.soldados ?? []) if (distancia(s, e) <= tipo.radio) daniarSoldado(estado, s, danio, eventos);
}
