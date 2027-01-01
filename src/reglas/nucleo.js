// Avivar el Núcleo. Junta fuerza con el tiempo, y a partir de la tercera pide avanzar en la partida: cada carga permite avivarlo una vez (hasta que no se usa, no empieza a juntar la que sigue), y cada vez se elige un solo regalo: abrir algo que tiene candado,
// hacer florecer un recurso cerca de la base, o aprender un poder de dios que después se lanza sobre el mapa.
// Lo que cuesta (brasas y piedras de meteoro) lo cobra quien llama: no son de la partida.
import { AVIVAR as A, CONSTRUCCIONES, DIOSES, ENEMIGOS, EXPANSION } from '../datos.js';
import { atributos } from './atributos.js';
import { azar } from './azar.js';
import { daniarEnemigo } from './combate.js';
import { abrirLugar, porAbrir } from './desbloqueo.js';
import { bloqueada, construccionEn, dentro, distancia, meteoritoEn, yacimientoEn } from './estado.js';
import { atributosHeroe, vivo } from './heroe.js';
import { iluminada } from './luz.js';
import { rodearBase } from './misiones.js';
import { ponerYacimiento } from './yacimientos.js';

export const RECURSOS = { madera: 'Árboles', piedra: 'Piedra', hierro: 'Hierro', cristal: 'Cristales' };

/** `juntas`: cuántas cargas juntó. `veces`: cuántas gastó. `reloj`: segundos que lleva hacia la próxima. `hordas`: las que ya vienen, por haberlo avivado. */
export const crearAviva = () => ({ veces: 0, juntas: 0, reloj: 0, hordas: [], dioses: [], listos: {} });
const espera = (n) => A.esperas[n - 1] ?? A.luego;
/** Lo que lleva avivado. Las partidas que no lo tenían arrancan de cero, con la primera espera por delante. */
export function avivaDe(estado) {
  const a = (estado.aviva ??= crearAviva());
  // Antes las cargas salían de cuentas con la hora: las que ya había juntado se conservan, y también lo que llevaba de la próxima.
  if (a.juntas === undefined) {
    a.juntas = Math.max(a.veces, a.avisadas ?? 0, a.listoEn <= estado.tiempo ? a.veces + 1 : 0);
    let empezo = a.desde ?? 0;
    if (a.desde !== undefined) for (let n = 1; n <= a.juntas; n++) empezo += espera(n);
    a.reloj = Math.max(0, Math.min(espera(a.juntas + 1), a.listoEn !== undefined && a.desde === undefined ? espera(a.juntas + 1) - Math.max(0, a.listoEn - estado.tiempo) : estado.tiempo - empezo));
    a.hordas = [];
  }
  return a;
}
/** Dónde se aviva: en Expansión, afuera de las cuevas y en el primer episodio. */
export const seAviva = (estado) => estado.modo === 'expansion' && !estado.huella && (estado.episodio ?? 1) === 1;

const DE_BASE = { farol: ['farol', 'faroles'], mina: ['mina', 'minas'], torre: ['torre', 'torres'] };
/** Lo que le falta poner a la base para que el Núcleo empiece a juntar su primera carga, o null si ya está. */
function faltaDeBase(estado) {
  const hay = {};
  for (const { tipo } of estado.construcciones) { const que = CONSTRUCCIONES[tipo].torre ? 'torre' : CONSTRUCCIONES[tipo].familia; hay[que] = (hay[que] ?? 0) + 1; }
  const faltan = Object.entries(A.pide.base).map(([que, n]) => [que, n - (hay[que] ?? 0)]).filter(([, n]) => n > 0).map(([que, n]) => `${n} ${DE_BASE[que][n > 1 ? 1 : 0]}`);
  return faltan.length ? `Poné ${faltan.length > 1 ? `${faltan.slice(0, -1).join(', ')} y ${faltan.at(-1)}` : faltan[0]} más` : null;
}
const encendidasAlgunaVez = (estado) => (estado.hogueras ?? []).filter((h) => h.encendida || h.encendidaEn !== undefined).length;
/** Qué hay que lograr para que siga juntando fuerza, o null si el reloj corre. */
export function lePide(estado) {
  const a = avivaDe(estado);
  const n = a.juntas + 1;
  if (n === 1 && !a.arranco) { // la primera espera recién empieza cuando hay una base de verdad
    const falta = faltaDeBase(estado);
    if (falta) return falta;
    a.arranco = true;
  }
  if (n >= A.pide.piedra && !estado.piedra?.rota) return estado.piedra ? 'Rompé la piedra oscura' : 'Encendé la primera hoguera';
  return n >= A.pide.segundaHoguera && encendidasAlgunaVez(estado) < 2 ? 'Encendé la segunda hoguera' : null;
}
/** Cuántas veces se lo puede avivar ahora. */
export const cargas = (estado) => { const a = avivaDe(estado); return Math.max(0, a.juntas - a.veces); };
/** Cuántas le quedan en toda la partida, contando las que todavía no juntó. */
export const quedanAvivadas = (estado) => Math.max(0, A.maximo - avivaDe(estado).veces);
/** Ya dio todo lo que tenía: queda prendido al máximo para siempre. */
export const enEsplendor = (estado) => quedanAvivadas(estado) === 0;
/** Segundos que faltan para que junte la próxima carga. Infinito si ya juntó las diez, si tiene una sin usar o si está esperando que la partida avance. */
export function faltaParaLaProxima(estado) {
  const a = avivaDe(estado);
  return a.juntas >= A.maximo || cargas(estado) > 0 || lePide(estado) ? Infinity : Math.max(0, espera(a.juntas + 1) - a.reloj);
}
/** De 0 a 1: cuánto lleva juntado de la próxima carga. */
export const avanceDeCarga = (estado) => { const a = avivaDe(estado); return Math.min(1, a.reloj / espera(a.juntas + 1)); };
/** Segundos que faltan para poder avivarlo: nada, si tiene una carga guardada. */
export const faltaParaAvivar = (estado) => (cargas(estado) > 0 ? 0 : faltaParaLaProxima(estado));

/** Entre qué se puede elegir ahora: lo que tiene candado, los cuatro recursos y los poderes de dios que todavía no sabe. */
export const opcionesAvivar = (estado) => ({
  abrir: porAbrir(estado),
  florecer: Object.keys(RECURSOS),
  dios: Object.keys(DIOSES).filter((id) => !avivaDe(estado).dioses.includes(id)),
});

/** Aviva el Núcleo y da el regalo elegido: `que` es abrir, florecer o dios, y `cual`, cuál de ellos. */
export function avivar(estado, { que, cual }) {
  if (estado.modo !== 'expansion') return { ok: false, motivo: 'El Núcleo solo se aviva en Expansión' };
  if (enEsplendor(estado)) return { ok: false, motivo: 'El Núcleo ya está en su máximo esplendor: dio todo lo que tenía' };
  const falta = faltaParaAvivar(estado);
  if (falta === Infinity) return { ok: false, motivo: `El Núcleo no junta más fuerza por ahora. ${lePide(estado)} y vuelve a juntar` };
  if (falta > 0) return { ok: false, motivo: `El Núcleo todavía se está juntando: falta ${Math.max(1, Math.ceil((falta - 1) / 60))} min` };
  if (!opcionesAvivar(estado)[que]?.includes(cual)) return { ok: false, motivo: 'Eso no se puede elegir' };
  const a = avivaDe(estado);
  let texto;
  if (que === 'abrir') { abrirLugar(estado, cual); texto = `Se abrió un lugar: ya podés construir ${CONSTRUCCIONES[cual].nombre}`; }
  else if (que === 'dios') { a.dioses.push(cual); texto = `Poder nuevo: ${DIOSES[cual].nombre}`; }
  else {
    const brotes = florecer(estado, cual);
    if (!brotes) return { ok: false, motivo: 'No hay lugar libre en tu luz, cerca del Núcleo, para que brote nada' };
    texto = `Brotaron ${brotes} de ${RECURSOS[cual].toLowerCase()} cerca del Núcleo`;
  }
  a.veces++;
  a.hordas.push({ en: estado.tiempo + A.horda.demora, vez: a.veces });
  return { ok: true, texto };
}

/** Brotan yacimientos nuevos en la luz, alrededor del Núcleo. Devuelve cuántos. */
function florecer(estado, tipo) {
  const { x, y } = estado.nucleo;
  const [cerca, lejos] = A.dondeBrota;
  // Donde no hay nada ni nadie: un macizo no se pisa, y no puede brotar encima de alguien ni cerrarle el paso.
  const cosas = [...(estado.hallazgos ?? []), ...(estado.hogueras ?? []), ...estado.enemigos, ...estado.soldados, ...[vivo(estado), estado.mascota].filter(Boolean)].map((s) => Math.round(s.y) * estado.lado + Math.round(s.x));
  const vacia = (cx, cy) => dentro(estado, cx, cy) && !bloqueada(estado, cx, cy) && !construccionEn(estado, cx, cy) && !yacimientoEn(estado, cx, cy) && !meteoritoEn(estado, cx, cy) && !cosas.includes(cy * estado.lado + cx);
  let brotes = 0;
  for (let intento = 0; intento < 400 && brotes < A.brotes; intento++) {
    const [angulo, r] = [azar(estado) * Math.PI * 2, cerca + azar(estado) * (lejos - cerca)];
    const [cx, cy] = [Math.round(x + Math.cos(angulo) * r), Math.round(y + Math.sin(angulo) * r)];
    if (iluminada(estado, cx, cy) && ponerYacimiento(estado, cx, cy, tipo, vacia, 0, A.brote)) brotes++; // un brote es chico, sea de lo que sea: no viene a taparte la base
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
  if (faltaParaInvocar(estado, id) > 0) return { ok: false, motivo: `Se está recargando: faltan ${Math.ceil(faltaParaInvocar(estado, id) / 60)} min` };
  if (!dentro(estado, x, y)) return { ok: false, motivo: 'Está fuera del mapa' };
  a.listos[id] = estado.tiempo + p.espera;
  (estado.zonas ??= []).push({ que: id, x, y, radio: p.radio, desde: estado.tiempo, cae: estado.tiempo + (p.demora ?? 0), hasta: estado.tiempo + (p.demora ?? 0) + (p.dura ?? 0), fuerza: 1 + A.crece * a.veces });
  eventos.push({ tipo: 'dios', que: id, x, y, radio: p.radio });
  return { ok: true };
}

/** El reloj de la próxima carga, que se anuncia al llegar: es el momento en que el Núcleo desborda de calor. */
function juntarFuerza(estado, dt, eventos) {
  if (!seAviva(estado)) return;
  const a = avivaDe(estado);
  if (a.juntas >= A.maximo || cargas(estado) > 0 || lePide(estado)) return;
  a.reloj += dt;
  if (a.reloj < espera(a.juntas + 1) - 1e-6) return; // el reloj suma de a pasos y puede quedar un pelo corto
  a.juntas++;
  a.reloj = 0;
  eventos.push({ tipo: 'nucleoFuerte', x: estado.nucleo.x, y: estado.nucleo.y, cargas: cargas(estado) });
}

/** Cuántos trae la horda de la vez número `vez`, entre los 8 rumbos y sin contar los jefes. */
const cuantosVienen = (vez) => Math.round((A.horda.porRumbo[vez - 1] ?? 0) * 8 * A.horda.por);
/** Lo que cuesta avivarlo: la oscuridad lo siente y ataca por todos lados. */
function soltarHordas(estado, eventos) {
  const a = avivaDe(estado);
  if (!a.hordas?.length || !seAviva(estado) || estado.calma) return;
  for (const { vez } of a.hordas.filter((h) => h.en <= estado.tiempo)) {
    const nuevos = rodearBase(estado, cuantosVienen(vez) / 8, A.horda.jefes[vez - 1]);
    for (const e of nuevos) e.asalto = true;
    const cantidad = nuevos.length;
    eventos.push({ tipo: 'hordaNucleo', x: estado.nucleo.x, y: estado.nucleo.y, cantidad, jefe: A.horda.jefes[vez - 1] > 0 });
  }
  a.hordas = a.hordas.filter((h) => h.en > estado.tiempo);
}
/** Segundos que faltan para que ataque la horda que despertó, o undefined si no viene ninguna. */
export const faltaParaLaHorda = (estado) => { const en = estado.aviva?.hordas?.[0]?.en; return en === undefined || estado.calma ? undefined : Math.max(0, Math.ceil(en - estado.tiempo)); };
/** Cuántos atacan si se lo aviva ahora. */
export const tamanioHorda = (estado) => { const v = avivaDe(estado).veces; return cuantosVienen(v + 1) + (A.horda.jefes[v] ?? 0); };

/** Lo que hace una zona: un poder de dios, o un meteorito de los que caen solos. */
const efectoDe = (z) => DIOSES[z.que] ?? EXPANSION.meteoritos.golpe;

/** El Núcleo junta fuerza, y lo que hacen los poderes de dios mientras duran. */
export function pasoDioses(estado, dt, eventos) {
  juntarFuerza(estado, dt, eventos);
  soltarHordas(estado, eventos);
  if (!estado.zonas?.length) return;
  const adentro = (algo, z) => distancia(algo, z) <= z.radio;
  for (const z of estado.zonas) {
    const p = efectoDe(z);
    if (estado.tiempo < z.cae) continue;
    const enemigos = estado.enemigos.filter((e) => e.vida > 0 && !e.dormida && adentro(e, z));
    if (p.danio && !z.cayo) { // el golpe, una sola vez
      z.cayo = true;
      for (const e of enemigos) {
        daniarEnemigo(estado, e, p.danio * z.fuerza * (ENEMIGOS[e.tipo].propia ? p.contraPropios ?? 1 : 1), eventos, { ignoraBlindaje: true });
        if (p.aturde && !ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + p.aturde);
      }
      eventos.push({ tipo: 'impacto', que: z.que, x: z.x, y: z.y, radio: z.radio, dura: p.dura ?? 0 });
    }
    if (p.quema) for (const e of enemigos) daniarEnemigo(estado, e, p.quema * z.fuerza * dt, eventos, { ignoraBlindaje: true });
    if (p.cura) {
      for (const c of estado.construcciones) if (adentro(c, z)) c.vida = Math.min(atributos(c).vidaMax, c.vida + atributos(c).vidaMax * p.cura * dt);
      for (const s of estado.soldados ?? []) if (adentro(s, z)) s.vida = Math.min(s.vidaMax, s.vida + s.vidaMax * p.cura * dt);
      const h = vivo(estado);
      if (h && adentro(h, z)) { const { vidaMax } = atributosHeroe(h); h.vida = Math.min(vidaMax, h.vida + vidaMax * p.cura * dt); }
    }
  }
  estado.zonas = estado.zonas.filter((z) => z.hasta > estado.tiempo || !z.cayo && efectoDe(z).danio);
}
