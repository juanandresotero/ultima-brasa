import { HORDAS } from '../datos-hordas.js';
import { CONSTRUCCIONES, CUEVA, EMBOSCADA, ENEMIGOS, FURIA, HEROE, PIEDRA, PODERES } from '../datos.js';
import { bono } from './arbol.js';
import { atributos } from './atributos.js';
import { auras, enZona } from './auras.js';
import { chispear, escupir } from './bichos.js';
import { daniarConstruccion } from './combate.js';
import { despejado } from './crias.js';
import { bloqueada, construccionEn as loQueHay, distancia, indice } from './estado.js';
import { daniarHeroe, vivo } from './heroe.js';
import { flojera } from './rarezas.js';
import { iluminada } from './luz.js';
import { sortearEnemigo } from './mundo.js';
import { crearEnemigo } from './oleadas.js';
import { blancoDeMarea } from './marea.js';
import { pasoSiguiente, rompen, rutasHacia } from './rutas.js';
import { daniarSoldado, guerreroJunto } from './soldados.js';
import { preparar } from './combate.js';

/** Lo primero que un monstruo pesado tiene al lado. */
function vecina(estado, cx, cy) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const c = construccionEn(estado, cx + dx, cy + dy);
      if (c) return c;
    }
  }
  return null;
}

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
    if (tipo.llama && estado.tiempo >= e.llamaEn) {
      e.llamaEn += tipo.cadaCuanto;
      for (let i = 0; i < tipo.llama; i++) crearEnemigo(estado, 'comun', Math.round(e.x), Math.round(e.y), e.nivel);
    }

    const lento = frenan.reduce((m, f) => (enZona(f, e) ? Math.max(m, f.frena) : m), 0);
    const ciego = encandilar && iluminada(estado, Math.round(e.x), Math.round(e.y)) ? encandilar : 0;
    const enMasa = tipo.corre ? null : e.marea ?? e.horda; // van todos al mismo paso y ocupan el ancho del camino; el galgo no espera a nadie
    const avance = (!enMasa ? tipo.velocidad : e.marea ? PIEDRA.marea.velocidad : HORDAS.velocidad * e.horda.paso) * dt * (1 - lento) * (1 - ciego);
    if (trabado(estado, e, tipo, eventos)) continue;
    if (tipo.tiro && !tipo.propia && !estado.huella && escupir(estado, e, tipo, fuerzaDe(estado, e), eventos)) continue;
    if (perseguir(estado, e, tipo, avance, eventos) || estado.huella) continue; // en la cueva no buscan la luz: esperan al héroe
    const cx = Math.round(e.x);
    const cy = Math.round(e.y);
    const cazando = e.caza && !estado.piedra.rota && vivo(estado);
    const meta = cazando ? estado.piedra : e.marea && blancoDeMarea(estado);
    const sig = meta ? rutasHacia(estado, meta)[indice(estado, cx, cy)] : pasoSiguiente(estado, e);
    if (sig < 0) continue;
    const destino = { x: sig % estado.lado, y: Math.floor(sig / estado.lado) };
    const blanco = construccionEn(estado, destino.x, destino.y) // lo que vino a romper, o lo que le corta el paso
      ?? (rompen(estado) && (tipo.agresivo || tipo.explota) ? vecina(estado, cx, cy) : null);
    if (!blanco) mover(estado, e, enMasa ? { x: destino.x + enMasa.dx, y: destino.y + enMasa.dy } : destino, avance);
    else if (tipo.explota) {
      // Se acerca al centro de su casilla para alcanzar también a las construcciones vecinas.
      const aca = { x: cx, y: cy };
      if (distancia(e, aca) > 0.05) mover(estado, e, aca, avance);
      else explotar(estado, e, tipo, eventos);
    }
    else if (estado.tiempo >= e.golpeEn && (tipo.jefe || tipo.semi || hayLugar(estado, blanco))) { // los jefes no hacen fila: si no, tres comunes que llegaron antes no los dejaban pegar nunca
      e.golpeEn = estado.tiempo + SEGUNDOS_POR_GOLPE;
      const golpe = tipo.danio * (esMuro(blanco) ? 1 : e.fuerza) * furia(estado) * flojera(estado, e) * contra(estado, e, blanco);
      daniarConstruccion(estado, blanco, golpe, eventos, { atacante: e });
      if (tipo.chispa) chispear(estado, e, blanco, fuerzaDe(estado, e), eventos);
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
    daniarSoldado(estado, s, tipo.danio * e.fuerza * furia(estado) * flojera(estado, e), eventos);
  }
  return true;
}

/** Cuánto pega ese monstruo contra una construcción, o contra el héroe si no se le pasa nada. Para los que lastiman de lejos (bichos.js). */
const fuerzaDe = (estado, e) => (c) => e.fuerza * furia(estado) * flojera(estado, e) * (c ? contra(estado, e, c) : 1);

/**
 * La dureza de los muros (versión 200): al golpe de garra o de maza no le suma la fuerza del enemigo (la de la dificultad y también la que gana por el nivel
 * de la zona, las hogueras o los actos: un muro aguanta lo mismo al principio que al final, y lo que lo vuelve más fuerte son sus mejoras), y contra un mismo muro pegan
 * de a tres. Sin esto, en Normal un muro caía en un par de segundos (los enemigos pegan casi el triple, la vida del muro no crece con ellos y
 * se le amontonaban veinte encima) y tener muralla no cambiaba nada: medido, el primer muro caía a los 8 segundos de llegar la primera noche;
 * ahora aguanta más de un minuto. Las explosiones, lo que escupen de lejos y las mañas de los jefes sí les llegan enteros: son los que abren la muralla.
 */
const esMuro = (c) => CONSTRUCCIONES[c.tipo].familia === 'muro';
const A_LA_VEZ = 3;
/** Contra un muro no entran todos: le pegan de a `A_LA_VEZ` por segundo y los demás esperan atrás, empujando. Devuelve si a este le toca. */
function hayLugar(estado, c) {
  if (!esMuro(c)) return true;
  if (!c.turno || estado.tiempo - c.turno.desde >= SEGUNDOS_POR_GOLPE) c.turno = { desde: estado.tiempo, n: 0 };
  return c.turno.n++ < A_LA_VEZ;
}

/** La marea viene a apagar las otras luces: al Núcleo casi no lo lastima. */
const contra = (estado, e, c) => (c !== estado.nucleo ? 1 : e.marea ? PIEDRA.marea.alNucleo : e.horda ? HORDAS.alNucleo : 1);

/** Si ve al héroe, deja su camino y va por él. Así el héroe puede provocar y traer enemigos hacia las torres. */
function perseguir(estado, e, tipo, avance, eventos) {
  const h = vivo(estado);
  if (!h || h.volando) return false;
  const d = distancia(e, h);
  const ve = e.acosa ? EMBOSCADA.ve : h.desafioHasta > estado.tiempo ? PODERES.desafio.radio : e.marea ? PIEDRA.marea.ve : e.horda ? HORDAS.ve : tipo.ve ?? h.vista ?? HEROE.vista;
  if (d > (estado.huella && e.sigue ? CUEVA.pierde : ve)) return e.sigue = false;
  e.sigue = true;
  const lejos = tipo.distancia ?? (estado.huella ? CUEVA.distancia[e.tipo] : 0); // en la cueva, el escupidor y el chispero pelean de lejos
  if (e.apunta || (lejos && d < lejos && (!tipo.tiro || despejado(estado, e, h)))) return true; // pelea de lejos: no se arrima, salvo que un árbol le tape el tiro
  if (d > CUERPO_A_CUERPO) {
    const f = Math.min(1, avance / d);
    const [x, y] = [Math.round(e.x + (h.x - e.x) * f), Math.round(e.y + (h.y - e.y) * f)];
    if (!bloqueada(estado, x, y) && !construccionEn(estado, x, y)) mover(estado, e, h, avance);
    else if (estado.huella) rodear(estado, e, h, avance);
    else return false; // no atraviesa montes ni muros: sigue su camino normal
  } else if (tipo.explota) explotar(estado, e, tipo, eventos);
  else if (estado.tiempo >= e.golpeEn) {
    e.golpeEn = estado.tiempo + SEGUNDOS_POR_GOLPE;
    daniarHeroe(estado, tipo.danio * e.fuerza * flojera(estado, e), eventos, e);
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
  const danio = tipo.danio * e.fuerza * furia(estado) * flojera(estado, e);
  for (const c of [...estado.construcciones]) {
    if (distancia(c, e) <= tipo.radio) daniarConstruccion(estado, c, danio * contra(estado, e, c), eventos, { explosion: true });
  }
  const h = vivo(estado);
  if (h && !h.volando && distancia(h, e) <= tipo.radio) daniarHeroe(estado, danio, eventos);
  for (const s of estado.soldados ?? []) if (distancia(s, e) <= tipo.radio) daniarSoldado(estado, s, danio, eventos);
}
