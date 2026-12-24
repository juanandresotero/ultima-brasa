import { PIEDRA as P } from '../datos.js';
import { entero } from './azar.js';
import { abrirPortal, cruzoPortal, ella, esconderLagrimas, llamarElla } from './final.js';
import { bloqueada, construccionEn, distancia, indice, meteoritoEn, yacimientoEn } from './estado.js';
import { darPieza } from './heroe.js';
import { fuentesDeLuz, iluminada, radioLuz } from './luz.js';
import { nivelEn, sortearEnemigo } from './mundo.js';
import { crearEnemigo } from './oleadas.js';
import { rutas } from './rutas.js';

const RUMBOS = 8;

// Cuándo se cumple cada misión, en orden. La última, vencer a Ella, termina la partida: la cierra final.js.
const CUMPLIDA = [
  (e) => !e.heroe.cautivo,
  (e) => e.mascota.libre,
  (e) => e.hogueras.some((h) => h.encendida),
  (e) => Boolean(e.piedra?.rota),
  (e) => e.hogueras.every((h) => h.encendida),
  cruzoPortal,
  (e) => e.lagrimas.every((l) => l.tomada),
];
// Lo que aparece en el mundo al empezar algunas misiones.
const AL_EMPEZAR = { 4: ponerPiedra, 6: abrirPortal, 7: esconderLagrimas, 8: llamarElla };

export function agregarMisiones(estado) {
  estado.mision = 1;
  estado.piedra = null;
}

export function pasoMisiones(estado, eventos) {
  if (!estado.heroe) return;
  granOleada(estado, eventos);
  while (CUMPLIDA[estado.mision - 1]?.(estado)) {
    estado.mision++;
    AL_EMPEZAR[estado.mision]?.(estado, eventos);
    eventos.push({ tipo: 'mision', numero: estado.mision });
  }
}

/** Adónde hay que ir ahora, o null si todavía no se sabe. */
export function objetivo(estado) {
  const { mision, heroe, mascota, piedra, hogueras, portal, lagrimas } = estado;
  if (!heroe) return null;
  if (mision === 1) return heroe;
  if (mision === 2) return mascota.anunciada ? mascota : null;
  if (mision === 4) return piedra;
  if (mision === 6) return portal;
  if (mision === 7) return cercana(lagrimas.filter((l) => !l.tomada), heroe);
  if (mision === 8) return ella(estado) ?? null;
  return cercana(hogueras.filter((h) => !h.encendida), heroe);
}

const cercana = (lugares, a) => (lugares.length ? lugares.reduce((p, q) => (distancia(q, a) < distancia(p, a) ? q : p)) : null);

/** La piedra aparece al azar en un lugar a oscuras, según hasta dónde llegó tu luz en ese momento. */
function ponerPiedra(estado) {
  const luces = fuentesDeLuz(estado);
  const camino = rutas(estado);
  const buenos = [];
  let masOscuro = null;
  for (let y = 0; y < estado.lado; y++) {
    for (let x = 0; x < estado.lado; x++) {
      if (bloqueada(estado, x, y) || camino[indice(estado, x, y)] < 0 || ocupado(estado, x, y)) continue;
      const aLaLuz = Math.min(...luces.map((c) => distancia(c, { x, y }) - radioLuz(estado, c.tipo)));
      if (aLaLuz >= P.min && aLaLuz <= P.max && !iluminada(estado, x, y)) buenos.push({ x, y });
      if (!masOscuro || aLaLuz > masOscuro.aLaLuz) masOscuro = { x, y, aLaLuz };
    }
  }
  // Si ya iluminaste casi todo, va al rincón que quede más lejos de tus luces.
  const { x, y } = buenos.length ? buenos[entero(estado, 0, buenos.length - 1)] : masOscuro;
  estado.piedra = { x, y, vida: P.vida, vidaMax: P.vida, golpeada: false, rota: false };
}

const ocupado = (estado, x, y) =>
  construccionEn(estado, x, y) || yacimientoEn(estado, x, y) || meteoritoEn(estado, x, y)
  || estado.hallazgos.some((s) => s.x === x && s.y === y)
  || estado.hogueras.some((h) => distancia(h, { x, y }) < P.lejosDeHogueras);

/** El héroe le pega. El primer golpe trae a los que estaban cerca; al romperse viene la gran oleada. */
export function golpearPiedra(estado, danio, eventos) {
  const p = estado.piedra;
  if (!p.golpeada) {
    p.golpeada = true;
    eventos.push({ tipo: 'piedraAviso', x: p.x, y: p.y, cantidad: rodear(estado, p, P.aviso) });
  }
  p.vida = Math.max(0, p.vida - danio);
  if (p.vida) return;
  p.rota = true;
  estado.fragmentos += P.fragmentos;
  eventos.push({ tipo: 'piedraRota', x: p.x, y: p.y, texto: `+${P.fragmentos} fragmentos y ${darPieza(estado, p)}` });
}

// Una sola vez, unos segundos después de romperse. También alcanza a quien la rompió antes de que existiera.
function granOleada(estado, eventos) {
  const p = estado.piedra;
  if (!p?.rota || p.vengada) return;
  p.oleadaEn ??= estado.tiempo + P.demora;
  if (estado.tiempo < p.oleadaEn) return;
  p.vengada = true;
  const cantidad = rodear(estado, p, P.oleadaPiedra) + rodear(estado, estado.nucleo, P.oleadaBase, true);
  eventos.push({ tipo: 'oleadaPiedra', x: p.x, y: p.y, cantidad });
}

/** Un grupo por cada rumbo. `base`: salen de donde termina la luz; si no, de un círculo alrededor del centro. */
function rodear(estado, centro, porRumbo, base = false) {
  const camino = rutas(estado);
  const sirve = (x, y) => !bloqueada(estado, x, y) && !construccionEn(estado, x, y) && camino[indice(estado, x, y)] >= 0;
  let cantidad = 0;
  for (let r = 0; r < RUMBOS; r++) {
    const a = (r / RUMBOS) * Math.PI * 2;
    const en = (d) => ({ x: Math.round(centro.x + Math.cos(a) * d), y: Math.round(centro.y + Math.sin(a) * d) });
    let lugar = null;
    if (base) {
      let borde = 0;
      for (let d = 0; d < estado.lado / 2 - 4; d++) { const { x, y } = en(d); if (estado.luzBase[indice(estado, x, y)]) borde = d; }
      for (let d = borde + 3; d < estado.lado / 2 - 4 && !lugar; d++) { const l = en(d); if (sirve(l.x, l.y)) lugar = l; }
    } else for (let d = P.radioOleada; d >= 4 && !lugar; d--) { const l = en(d); if (sirve(l.x, l.y)) lugar = l; }
    if (!lugar) continue;
    for (let i = 0; i < porRumbo; i++) {
      const e = crearEnemigo(estado, sortearEnemigo(estado, lugar.x, lugar.y), lugar.x, lugar.y, nivelEn(estado, lugar.x, lugar.y));
      e.caza = !base; // van hacia la piedra mientras siga en pie; después, hacia tu luz
      e.quietoHasta = estado.tiempo + i * 0.6;
      cantidad++;
    }
  }
  return cantidad;
}
