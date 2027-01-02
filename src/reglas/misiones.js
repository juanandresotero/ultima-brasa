import { CUEVA, MISIONES, MISIONES2, MISIONES3, PIEDRA as P } from '../datos.js';
import { dueno, llamarAlDueno } from './dueno.js';
import { entero } from './azar.js';
import { abrirPortal, ella, esconderLagrimas, llamarElla, miroDelOtroLado } from './final.js';
import { bloqueada, construccionEn, distancia, indice, meteoritoEn, yacimientoEn } from './estado.js';
import { celda, despertarEterna, eterna } from './eterna.js';
import { espejoDeTurno, ponerEspejos } from './espejos.js';
import { abrirCueva, leFalta, metaDeCueva, sinEncender } from './cueva.js';
import { darPieza } from './heroe.js';
import { fuentesDeLuz, iluminada, radioLuz } from './luz.js';
import { nivelEn, sortearEnemigo } from './mundo.js';
import { juntarMarea } from './marea.js';
import { crearEnemigo } from './oleadas.js';
import { rompen, rutas, seVengan } from './rutas.js';
import { alasSueltas, pasoAlas } from './vuelo.js';

const RUMBOS = 8;
const V = P.venganza;

// Cuándo se cumple cada misión, en orden. La última, vencer a Ella, termina la partida: la cierra final.js.
const CUMPLIDA = [
  (e) => !e.heroe.cautivo,
  (e) => e.mascota.libre,
  (e) => e.hogueras.some((h) => h.encendida),
  (e) => Boolean(e.piedra?.rota),
  (e) => sinEncender(e).length <= 1 && !venganza(e),
  (e) => !sinEncender(e).length || Boolean(e.cueva?.vencida),
  (e) => e.hogueras.every((h) => h.encendida),
  miroDelOtroLado,
  (e) => e.lagrimas.every((l) => l.tomada),
];
// Las del episodio 2: el camino.
const hogueras = (n) => (e) => e.hogueras.filter((h) => h.encendidaEn !== undefined).length >= n;
const cuevaVencida = (cual) => (e) => e.cueva?.cual === cual && e.cueva.vencida;
const CUMPLIDA2 = [
  hogueras(1), cuevaVencida('raices'), hogueras(2), (e) => Boolean(e.rayoLlego), hogueras(3), cuevaVencida('foso'), hogueras(4),
];
// Las del acto tres: un pozo sellado por isla. Con el último se levanta el Dueño de la Noche, y al caer él se gana (dueno.js).
const CUMPLIDA3 = [hogueras(1), hogueras(2), hogueras(3)];
const AL_EMPEZAR2 = {
  2: (e, v) => abrirCueva(e, e.lugares.raices, v, 'raices'),
  4: ponerEspejos,
  6: (e, v) => abrirCueva(e, e.lugares.foso, v, 'foso'),
  8: (e, v) => { despertarEterna(e); v.push({ tipo: 'eternaEspera', x: e.lugares.eterna.x, y: e.lugares.eterna.y }); },
};

/** La historia que se está jugando: la del episodio 1 o la del 2. */
export const misionesDe = (estado) => (estado.episodio === 3 ? MISIONES3 : estado.episodio === 2 ? MISIONES2 : MISIONES);

// Lo que aparece en el mundo al empezar algunas misiones.
const AL_EMPEZAR = { 4: ponerPiedra, 6: ponerCueva, 8: abrirPortal, 9: esconderLagrimas, 10: llamarElla };

export function agregarMisiones(estado) {
  estado.mision = 1;
  estado.piedra = null;
}

/** Las misiones 6 y 7 se agregaron después: quien ya iba más adelante conserva su lugar. */
export function actualizarMisiones(estado) {
  if (estado.reglas < 5 && estado.mision >= 6) estado.mision += 2;
  // Donde ahora van los espejos había tres raíces de sombra: a quien estaba arrancándolas le toca llevar la luz.
  if (estado.episodio === 2 && estado.enemigos.some((e) => e.tipo === 'raiz')) estado.enemigos = estado.enemigos.filter((e) => e.tipo !== 'raiz');
  if (estado.episodio === 2 && estado.mision === 4 && !estado.espejos) ponerEspejos(estado, []);
}

function ponerCueva(estado, eventos) {
  if (sinEncender(estado).length) abrirCueva(estado, lugarOscuro(estado, CUEVA.min, CUEVA.max), eventos);
}

export function pasoMisiones(estado, eventos) {
  if (!estado.heroe) return;
  vengarse(estado, eventos);
  if (estado.episodio === 3) return pasoIslas(estado, eventos);
  if (estado.episodio !== 2) pasoAlas(estado, eventos);
  const [cumplida, alEmpezar] = estado.episodio === 2 ? [CUMPLIDA2, AL_EMPEZAR2] : [CUMPLIDA, AL_EMPEZAR];
  while (cumplida[estado.mision - 1]?.(estado)) {
    estado.mision++;
    alEmpezar[estado.mision]?.(estado, eventos);
    eventos.push({ tipo: 'mision', numero: estado.mision });
  }
}

function pasoIslas(estado, eventos) {
  while (CUMPLIDA3[estado.mision - 1]?.(estado)) {
    eventos.push({ tipo: 'mision', numero: ++estado.mision });
    if (estado.mision === MISIONES3.length) llamarAlDueno(estado);
  }
}

/** Las alas que cayeron: mientras esperan, ir a buscarlas va antes que la misión. En la pelea con Ella no distraen. */
export const alasPorBuscar = (estado) => (estado.huella || estado.episodio >= 2 || estado.mision === 10 ? null : alasSueltas(estado));

/** La que ya habías encendido y te la apagaron: su guardián no vuelve, alcanza con llevarle luz y despejar alrededor. */
export const apagada = (h) => !h.encendida && h.encendidaEn !== undefined;

/** La misión de ahora, con su nombre y su texto. Si falta volver a encender alguna, lo dice. */
export function misionActual(estado) {
  const m = misionesDe(estado)[estado.mision - 1];
  const van = estado.episodio >= 2 || estado.mision !== 7 ? 0 : estado.hogueras.filter(apagada).length;
  if (!van) return m;
  const esas = van === 1 ? 'la que te apagaron' : `las ${van} que te apagaron`;
  const otraVez = `${van === 1 ? 'La que te apagaron está marcada en rojo: llevale' : 'Las que te apagaron están marcadas en rojo: llevales'} luz y despejá de monstruos alrededor.`;
  return sinEncender(estado).length
    ? { nombre: `Encendé la última hoguera y ${esas}`, texto: `${m.texto} ${otraVez}` }
    : { nombre: `Volvé a encender ${esas}`, texto: otraVez };
}

/** Adónde hay que ir ahora, o null si todavía no se sabe. */
export function objetivo(estado) {
  const { mision, heroe, mascota, piedra, hogueras, portal, lagrimas } = estado;
  if (!heroe) return null;
  if (estado.huella) return metaDeCueva(estado);
  if (estado.episodio === 3) return hogueras.find((h) => h.encendidaEn === undefined) ?? dueno(estado) ?? (estado.amanecio ? null : estado.viene ?? null);
  if (estado.episodio === 2) {
    if (mision === 1 && leFalta(estado, hogueras[0])) return estado.llavera;
    if (mision === 2 || mision === 6) return estado.cueva;
    if (mision === 4) return espejoDeTurno(estado) ?? hogueras[2];
    if (mision === 8) { const e = eterna(estado); return (e?.rendida ? celda(estado) : e) ?? null; } // sin fuerzas, hay que llevarla a la celda
    return hogueras.find((h) => h.encendidaEn === undefined) ?? null;
  }
  if (mision === 1) return heroe;
  if (alasPorBuscar(estado)) return estado.alas;
  if (mision === 2) return mascota.anunciada ? mascota : null;
  if (mision === 4) return piedra;
  if (mision === 6) return estado.cueva;
  if (mision === 8) return portal;
  if (mision === 9) return cercana(lagrimas.filter((l) => !l.tomada), heroe);
  if (mision === 10) return ella(estado) ?? null;
  return cercana(mision === 5 ? sinEncender(estado) : hogueras.filter((h) => !h.encendida), heroe); // la misión 5 pide nuevas: una apagada no la hace avanzar
}

const cercana = (lugares, a) => (lugares.length ? lugares.reduce((p, q) => (distancia(q, a) < distancia(p, a) ? q : p)) : null);

/** Un lugar al azar a oscuras, a entre `min` y `max` casillas de hasta donde llega tu luz en este momento. */
export function lugarOscuro(estado, min, max) {
  const luces = fuentesDeLuz(estado);
  const camino = rutas(estado);
  const buenos = [];
  let masOscuro = null;
  for (let y = 0; y < estado.lado; y++) {
    for (let x = 0; x < estado.lado; x++) {
      if (bloqueada(estado, x, y) || camino[indice(estado, x, y)] < 0 || ocupado(estado, x, y)) continue;
      const aLaLuz = Math.min(...luces.map((c) => distancia(c, { x, y }) - radioLuz(estado, c.tipo)));
      if (aLaLuz >= min && aLaLuz <= max && !iluminada(estado, x, y)) buenos.push({ x, y });
      if (!masOscuro || aLaLuz > masOscuro.aLaLuz) masOscuro = { x, y, aLaLuz };
    }
  }
  // Si ya iluminaste casi todo, va al rincón que quede más lejos de tus luces.
  const { x, y } = buenos.length ? buenos[entero(estado, 0, buenos.length - 1)] : masOscuro;
  return { x, y };
}

function ponerPiedra(estado) {
  const { x, y } = lugarOscuro(estado, P.min, P.max);
  estado.piedra = { x, y, vida: P.vida, vidaMax: P.vida, golpeada: false, rota: false };
}

const ocupado = (estado, x, y) =>
  construccionEn(estado, x, y) || yacimientoEn(estado, x, y) || meteoritoEn(estado, x, y)
  || estado.hallazgos.some((s) => s.x === x && s.y === y)
  || estado.hogueras.some((h) => distancia(h, { x, y }) < P.lejosDeHogueras);

/** El héroe le pega. El primer golpe trae a los que estaban cerca; al romperse empieza la venganza. */
export function golpearPiedra(estado, danio, eventos) {
  const p = estado.piedra;
  if (!p.golpeada) {
    p.golpeada = true;
    eventos.push({ tipo: 'piedraAviso', x: p.x, y: p.y, cantidad: rodear(estado, p, P.aviso) });
  }
  p.vida = Math.max(0, p.vida - danio);
  if (p.vida) return;
  p.rota = true;
  eventos.push({ tipo: 'piedraRota', x: p.x, y: p.y, texto: `Brasas y ${darPieza(estado, p)}` });
}

// Una sola vez: un rato para prepararse, las tandas, y el premio cuando cae el último.
// También alcanza a quien rompió la piedra antes de que existiera.
function vengarse(estado, eventos) {
  const p = estado.piedra;
  if (!p?.rota || p.vengada) return;
  p.oleadaEn ??= estado.tiempo + V.demora;
  p.tanda ??= 0;
  if (p.tanda < V.tandas.length) {
    if (estado.tiempo < p.oleadaEn) return;
    const nuevos = rodearBase(estado, V.tandas[p.tanda], V.guardianes[p.tanda]);
    const f = rompen(estado) ? V.fuerzaSiRompen : seVengan(estado) ? V.fuerzaSiSeVengan : V.fuerza;
    for (const e of nuevos) Object.assign(e, { venganza: true, vida: e.vida * f, vidaMax: e.vidaMax * f, fuerza: e.fuerza * f });
    const cantidad = nuevos.length;
    p.tanda++;
    p.oleadaEn += V.cada;
    const { x, y } = estado.nucleo;
    eventos.push({ tipo: p.tanda === 1 ? 'oleadaPiedra' : 'tandaPiedra', x, y, cantidad, tanda: p.tanda, ultima: p.tanda === V.tandas.length });
    if (p.tanda === P.marea.seJunta) juntarMarea(estado, V.cada, eventos);
    if (p.marea && p.tanda === P.marea.seJunta + 1) eventos.push({ tipo: 'mareaSale', x: p.marea.desde.x, y: p.marea.desde.y });
  } else if (!estado.enemigos.some((e) => e.venganza)) {
    p.vengada = true;
    eventos.push({ tipo: 'oleadaVencida', x: estado.nucleo.x, y: estado.nucleo.y, texto: `Brasas y ${darPieza(estado, p, { minimo: 2 })}` });
  }
}

/** Cómo va la venganza de la piedra: { faltan } segundos para que empiece, o { tanda, de, quedan }. Si no hay, null. */
export function venganza(estado) {
  const p = estado.piedra;
  if (!p?.rota || p.vengada) return null;
  if (!p.tanda) return { faltan: Math.max(0, Math.ceil((p.oleadaEn ?? estado.tiempo + V.demora) - estado.tiempo)) };
  return { tanda: p.tanda, de: V.tandas.length, quedan: estado.enemigos.filter((e) => e.venganza).length };
}

/** Los primeros golpes a la piedra traen a los que estaban cerca, en círculo. */
function rodear(estado, centro, porRumbo) {
  return porCadaRumbo(estado, centro, (en, sirve) => {
    for (let d = P.radioAviso; d >= 4; d--) if (sirve(en(d))) return en(d);
    return null;
  }, porRumbo).map((e) => { e.caza = true; return e; }).length; // van hacia la piedra mientras siga en pie; después, hacia tu luz
}

/** Salen de donde termina tu luz, por todos lados. Los guardianes, por rumbos al azar. Devuelve los que salieron. */
export function rodearBase(estado, porRumbo, guardianes) {
  const nuevos = porCadaRumbo(estado, estado.nucleo, (en, sirve) => afueraDeLaLuz(estado, en, sirve, 3), porRumbo);
  for (let i = 0; i < guardianes && nuevos.length; i++) {
    const { x, y, nivel } = nuevos[entero(estado, 0, nuevos.length - 1)];
    nuevos.push(crearEnemigo(estado, 'jefe', x, y, nivel));
  }
  return nuevos;
}

/** El primer lugar que sirve, `margen` casillas más allá de donde termina la luz en esa dirección. */
function afueraDeLaLuz(estado, en, sirve, margen) {
  const tope = estado.lado / 2 - 4;
  let borde = 0;
  for (let d = 0; d < tope; d++) { const { x, y } = en(d); if (estado.luzBase[indice(estado, x, y)]) borde = d; }
  for (let d = borde + margen; d < tope; d++) if (sirve(en(d))) return en(d);
  return null;
}
/** Desde dónde puede entrar uno que viene por ese lado: si por ahí no hay lugar, prueba con los que siguen. Null si no hay por ninguno. */
export function bordeDeLuz(estado, angulo, margen) {
  const sirve = lugarLibre(estado);
  for (let r = 0; r < RUMBOS; r++) {
    const lugar = afueraDeLaLuz(estado, haciaRumbo(estado.nucleo, angulo + (r / RUMBOS) * Math.PI * 2), sirve, margen);
    if (lugar) return lugar;
  }
  return null;
}
const haciaRumbo = (centro, a) => (d) => ({ x: Math.round(centro.x + Math.cos(a) * d), y: Math.round(centro.y + Math.sin(a) * d) });
function lugarLibre(estado) {
  const camino = rutas(estado);
  return ({ x, y }) => !bloqueada(estado, x, y) && !construccionEn(estado, x, y) && camino[indice(estado, x, y)] >= 0;
}

/** Crea `porRumbo` enemigos en cada uno de los 8 rumbos, en el lugar que diga `buscar(en, sirve)`. Salen de a uno. Si no es un número entero, lo que sobra se reparte: unos rumbos traen uno más. */
function porCadaRumbo(estado, centro, buscar, porRumbo) {
  const sirve = lugarLibre(estado);
  const nuevos = [];
  for (let r = 0; r < RUMBOS; r++) {
    const a = (r / RUMBOS) * Math.PI * 2;
    const lugar = buscar(haciaRumbo(centro, a), sirve);
    if (!lugar) continue;
    const cuantos = Math.floor((r + 1) * porRumbo) - Math.floor(r * porRumbo);
    for (let i = 0; i < cuantos; i++) {
      const e = crearEnemigo(estado, sortearEnemigo(estado, lugar.x, lugar.y), lugar.x, lugar.y, nivelEn(estado, lugar.x, lugar.y));
      e.quietoHasta = estado.tiempo + i * 1.5;
      nuevos.push(e);
    }
  }
  return nuevos;
}
