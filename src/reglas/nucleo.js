// Avivar el Núcleo. Junta fuerza con el tiempo y con cada hoguera que se enciende: cada carga permite avivarlo una vez (se guardan si no se usan), y cada vez se elige un solo regalo: abrir algo que tiene candado,
// hacer florecer un recurso cerca de la base, o aprender un poder de dios que después se lanza sobre el mapa.
// Lo que cuesta (brasas y piedras de meteoro) lo cobra quien llama: no son de la partida.
import { AVIVAR as A, CONSTRUCCIONES, DIOSES, ENEMIGOS } from '../datos.js';
import { atributos } from './atributos.js';
import { azar } from './azar.js';
import { daniarEnemigo } from './combate.js';
import { conCandadoAhora } from './desbloqueo.js';
import { bloqueada, construccionEn, dentro, distancia, meteoritoEn, yacimientoEn } from './estado.js';
import { atributosHeroe, vivo } from './heroe.js';
import { iluminada } from './luz.js';

export const RECURSOS = { madera: 'Árboles', piedra: 'Piedra', hierro: 'Hierro', cristal: 'Cristales' };

/** `piso`: las cargas que ya tenía una partida de cuando las diez salían solo por reloj: no se le sacan. `desde`: cuándo empezó a juntar. `veces`: cuántas cargas se gastaron. `avisadas`: cuántas ya se anunciaron. */
export const crearAviva = (tiempo = 0) => ({ veces: 0, piso: 0, desde: tiempo, avisadas: 0, dioses: [], listos: {} });
/** A los cuántos segundos de empezar junta la carga número `n`, contando desde 1. */
export function cuandoSeJunta(n) {
  let t = 0;
  for (let i = 0; i < n; i++) t += A.esperas[i] ?? A.luego;
  return t;
}
/** Lo que lleva avivado. Las partidas que no lo tenían arrancan de cero, con la primera espera por delante. */
export function avivaDe(estado) {
  const a = (estado.aviva ??= crearAviva(estado.tiempo));
  // Antes se guardaba cuándo quedaba listo: se le arma el reloj para que la próxima carga llegue en ese mismo momento.
  if (a.desde === undefined) Object.assign(a, { desde: (a.listoEn ?? estado.tiempo) - cuandoSeJunta(a.veces + 1), avisadas: a.veces });
  a.piso ??= porReloj(a, estado.tiempo, A.maximo);
  return a;
}
/** Dónde se aviva: en Expansión, afuera de las cuevas y en el primer episodio. */
export const seAviva = (estado) => estado.modo === 'expansion' && !estado.huella && estado.episodio !== 2;

/** Cuántas cargas dio el reloj, hasta `tope`. */
function porReloj({ desde }, tiempo, tope) {
  let n = 0;
  while (n < tope && desde + cuandoSeJunta(n + 1) <= tiempo + 1e-6) n++; // el reloj suma de a pasos y puede quedar un pelo corto
  return n;
}
const hogueras = (estado) => estado.hogueras ?? [];
/** Las que ya dieron su carga: aunque después se apaguen, no la devuelven. */
const dadas = (estado) => hogueras(estado).filter((h) => h.encendida || h.encendidaEn !== undefined).length;
/** Cuántas cargas da el reloj en toda la partida: las que no guardan las hogueras. */
export const delReloj = (estado) => A.maximo - hogueras(estado).length;
/** Cuántas cargas juntó hasta ahora, gastadas o no. */
function juntadas(estado) {
  const a = avivaDe(estado);
  return Math.max(a.piso, porReloj(a, estado.tiempo, delReloj(estado)) + dadas(estado));
}
/** Qué carga del reloj es la próxima que suma, contando desde 1. Null si las que faltan las tienen las hogueras. */
function proximaDelReloj(estado) {
  const n = juntadas(estado) + 1 - dadas(estado);
  return n <= delReloj(estado) ? n : null;
}
/** Cuántas veces se lo puede avivar ahora. */
export const cargas = (estado) => Math.max(0, juntadas(estado) - avivaDe(estado).veces);
/** Cuántas le quedan en toda la partida, contando las que todavía no juntó. */
export const quedanAvivadas = (estado) => Math.max(0, A.maximo - avivaDe(estado).veces);
/** Ya dio todo lo que tenía: queda prendido al máximo para siempre. */
export const enEsplendor = (estado) => quedanAvivadas(estado) === 0;
/** Segundos que faltan para que junte la próxima carga. Infinito si el reloj ya dio las suyas: la próxima llega con una hoguera. */
export function faltaParaLaProxima(estado) {
  const n = proximaDelReloj(estado);
  return n === null ? Infinity : Math.max(0, avivaDe(estado).desde + cuandoSeJunta(n) - estado.tiempo);
}
/** De 0 a 1: cuánto lleva juntado de la próxima carga. */
export function avanceDeCarga(estado) {
  const n = proximaDelReloj(estado);
  return n === null ? 0 : Math.max(0, 1 - faltaParaLaProxima(estado) / (cuandoSeJunta(n) - cuandoSeJunta(n - 1)));
}
/** Segundos que faltan para poder avivarlo: nada, si tiene una carga guardada. */
export const faltaParaAvivar = (estado) => (cargas(estado) > 0 ? 0 : faltaParaLaProxima(estado));

/** Entre qué se puede elegir ahora: lo que tiene candado, los cuatro recursos y los poderes de dios que todavía no sabe. */
export const opcionesAvivar = (estado) => ({
  abrir: conCandadoAhora(estado),
  florecer: Object.keys(RECURSOS),
  dios: Object.keys(DIOSES).filter((id) => !avivaDe(estado).dioses.includes(id)),
});

/** Aviva el Núcleo y da el regalo elegido: `que` es abrir, florecer o dios, y `cual`, cuál de ellos. */
export function avivar(estado, { que, cual }) {
  if (estado.modo !== 'expansion') return { ok: false, motivo: 'El Núcleo solo se aviva en Expansión' };
  if (enEsplendor(estado)) return { ok: false, motivo: 'El Núcleo ya está en su máximo esplendor: dio todo lo que tenía' };
  const falta = faltaParaAvivar(estado);
  if (falta === Infinity) return { ok: false, motivo: 'Con el tiempo ya no junta más: la próxima carga la da la próxima hoguera que enciendas' };
  if (falta > 0) return { ok: false, motivo: `El Núcleo todavía se está juntando: falta ${Math.max(1, Math.ceil((falta - 1) / 60))} min` };
  if (!opcionesAvivar(estado)[que]?.includes(cual)) return { ok: false, motivo: 'Eso no se puede elegir' };
  const a = avivaDe(estado);
  let texto;
  if (que === 'abrir') { estado.abiertas.push(cual); texto = `Ya podés construir: ${CONSTRUCCIONES[cual].nombre}`; }
  else if (que === 'dios') { a.dioses.push(cual); texto = `Poder nuevo: ${DIOSES[cual].nombre}`; }
  else {
    const brotes = florecer(estado, cual);
    if (!brotes) return { ok: false, motivo: 'No hay lugar libre en tu luz, cerca del Núcleo, para que brote nada' };
    texto = `Brotaron ${brotes} de ${RECURSOS[cual].toLowerCase()} cerca del Núcleo`;
  }
  a.veces++;
  return { ok: true, texto };
}

/** Brotan yacimientos nuevos en la luz, alrededor del Núcleo. Devuelve cuántos. */
function florecer(estado, tipo) {
  const { x, y } = estado.nucleo;
  const [cerca, lejos] = A.dondeBrota;
  let brotes = 0;
  for (let intento = 0; intento < 200 && brotes < A.brotes; intento++) {
    const [angulo, r] = [azar(estado) * Math.PI * 2, cerca + azar(estado) * (lejos - cerca)];
    const [cx, cy] = [Math.round(x + Math.cos(angulo) * r), Math.round(y + Math.sin(angulo) * r)];
    const ocupada = !dentro(estado, cx, cy) || bloqueada(estado, cx, cy) || !iluminada(estado, cx, cy) || construccionEn(estado, cx, cy) || yacimientoEn(estado, cx, cy) || meteoritoEn(estado, cx, cy)
      || [...(estado.hallazgos ?? []), ...(estado.hogueras ?? [])].some((s) => s.x === cx && s.y === cy);
    if (ocupada) continue;
    estado.yacimientos.push({ x: cx, y: cy, tipo });
    brotes++;
  }
  if (brotes) estado.versionMapa++;
  return brotes;
}

/** Segundos que faltan para volver a lanzar un poder de dios. */
export const faltaParaInvocar = (estado, id) => Math.max(0, (avivaDe(estado).listos[id] ?? 0) - estado.tiempo);

/** Lanza un poder de dios sobre una casilla. Pega más cuantas más veces se avivó el Núcleo. */
export function invocar(estado, { id, x, y }, eventos = []) {
  const p = DIOSES[id];
  const a = avivaDe(estado);
  if (!p || !a.dioses.includes(id)) return { ok: false, motivo: 'Ese poder todavía no lo tenés: se aprende avivando el Núcleo' };
  if (faltaParaInvocar(estado, id) > 0) return { ok: false, motivo: `Se está recargando: faltan ${Math.ceil(faltaParaInvocar(estado, id))} s` };
  if (!dentro(estado, x, y)) return { ok: false, motivo: 'Está fuera del mapa' };
  a.listos[id] = estado.tiempo + p.espera;
  (estado.zonas ??= []).push({ que: id, x, y, radio: p.radio, desde: estado.tiempo, cae: estado.tiempo + (p.demora ?? 0), hasta: estado.tiempo + (p.demora ?? 0) + (p.dura ?? 0), fuerza: 1 + A.crece * a.veces });
  eventos.push({ tipo: 'dios', que: id, x, y, radio: p.radio });
  return { ok: true };
}

/** Cada carga que junta el Núcleo se anuncia una sola vez: es el momento en que desborda de calor. */
function anunciarCargas(estado, eventos) {
  if (!seAviva(estado)) return;
  const [a, n] = [avivaDe(estado), juntadas(estado)];
  if (n <= a.avisadas) return;
  a.avisadas = n;
  eventos.push({ tipo: 'nucleoFuerte', x: estado.nucleo.x, y: estado.nucleo.y, cargas: n - a.veces });
}

/** El Núcleo junta fuerza, y lo que hacen los poderes de dios mientras duran. */
export function pasoDioses(estado, dt, eventos) {
  anunciarCargas(estado, eventos);
  if (!estado.zonas?.length) return;
  const adentro = (algo, z) => distancia(algo, z) <= z.radio;
  for (const z of estado.zonas) {
    const p = DIOSES[z.que];
    if (estado.tiempo < z.cae) continue;
    const enemigos = estado.enemigos.filter((e) => e.vida > 0 && !e.dormida && adentro(e, z));
    if (p.danio && !z.cayo) { // el golpe, una sola vez
      z.cayo = true;
      for (const e of enemigos) {
        daniarEnemigo(estado, e, p.danio * z.fuerza, eventos, { ignoraBlindaje: true });
        if (p.aturde && !ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + p.aturde);
      }
      eventos.push({ tipo: 'explosion', x: z.x, y: z.y, radio: z.radio });
    }
    if (p.quema) for (const e of enemigos) daniarEnemigo(estado, e, p.quema * z.fuerza * dt, eventos, { ignoraBlindaje: true });
    if (p.cura) {
      for (const c of estado.construcciones) if (adentro(c, z)) c.vida = Math.min(atributos(c).vidaMax, c.vida + atributos(c).vidaMax * p.cura * dt);
      for (const s of estado.soldados ?? []) if (adentro(s, z)) s.vida = Math.min(s.vidaMax, s.vida + s.vidaMax * p.cura * dt);
      const h = vivo(estado);
      if (h && adentro(h, z)) { const { vidaMax } = atributosHeroe(h); h.vida = Math.min(vidaMax, h.vida + vidaMax * p.cura * dt); }
    }
  }
  estado.zonas = estado.zonas.filter((z) => z.hasta > estado.tiempo || !z.cayo && DIOSES[z.que].danio);
}
