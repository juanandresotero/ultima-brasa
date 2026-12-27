import { CONSTRUCCIONES, RUTAS } from '../datos.js';
import { atributos } from './atributos.js';
import { construccionEn, indice } from './estado.js';
import { daLuz } from './luz.js';

/** ¿Van también por la torre que los lastima? Se elige al crear la partida (LABERINTOS); en las de antes de que se pudiera elegir, no. */
export const seVengan = (estado) => estado.laberintos === 'no';

/**
 * Lo que los monstruos vienen a romper: en Expansión, lo que da luz y lo que quedó a oscuras; en los otros modos, el Núcleo.
 * Lo demás no lo tocan, salvo que les corte el único paso: un laberinto, por largo que sea, lo caminan entero.
 */
export const esBlanco = (estado, c) => (estado.modo === 'expansion' ? daLuz(c) || !estado.luzBase[c.y * estado.lado + c.x] : c === estado.nucleo);

const DX = [1, -1, 0, 0, 1, 1, -1, -1]; // los cuatro últimos son diagonales
const DY = [0, 0, 1, -1, 1, -1, 1, -1];
const DIAGONAL = Math.SQRT2;

/** Para cada casilla, cuál es la siguiente en el camino más barato a su meta: lo más cercano que vengan a romper (ver esBlanco). */
export function rutas(estado) {
  if (estado.rutas?.version !== estado.versionMapa) {
    estado.rutas = { version: estado.versionMapa, en: estado.tiempo, siguiente: calcular(estado).siguiente };
  }
  return estado.rutas.siguiente;
}

// Los que caminan no repiensan todo con cada construcción que cae: en una pelea caen muchas seguidas.
const DEMORA = 0.5; // segundos
const sirve = (r, estado) => r && (r.version === estado.versionMapa || estado.tiempo - r.en < DEMORA);

/** Las mismas, para los que caminan. */
export const rutasAlAndar = (estado) => (sirve(estado.rutas, estado) ? estado.rutas.siguiente : rutas(estado));

/** Lo mismo, pero hacia un punto cualquiera. Se guarda en el propio punto. */
export function rutasHacia(estado, punto) {
  if (!sirve(punto.rutas, estado)) punto.rutas = { version: estado.versionMapa, en: estado.tiempo, siguiente: calcular(estado, punto).siguiente };
  return punto.rutas.siguiente;
}

const enPie = (estado, c) => Boolean(c) && construccionEn(estado, c.x, c.y) === c && !atributos(c).ignorado;
/** La torre `c` lastimó al monstruo: si no tiene ya otra entre ceja y ceja, va a ir por ella. La marea no se distrae. */
export function guardarRencor(estado, e, c) {
  if (seVengan(estado) && CONSTRUCCIONES[c.tipo]?.torre && !e.marea && !enPie(estado, e.rencor) && enPie(estado, c)) e.rencor = c;
}
/** La torre por la que va, si sigue en pie. */
export const rencorDe = (estado, e) => (e.rencor && enPie(estado, e.rencor) ? e.rencor : null);

// Los caminos a cada torre con la que hay cuentas pendientes. Pueden ser muchas a la vez: cada uno se calcula solo hasta donde está quien
// lo pide, no se rehace antes de REPIENSA segundos, y en cada paso del juego se hace uno solo; los demás esperan yendo hacia la luz.
const REPIENSA = 1.5;
const aTorres = new WeakMap();
const ultimo = new WeakMap(); // en qué instante de cada partida se hizo el último
function rutasATorre(estado, torre, aca) {
  const r = aTorres.get(torre);
  const alcanza = r?.estado === estado && r.costo[aca] <= r.llego;
  if (alcanza && (r.version === estado.versionMapa || estado.tiempo - r.en < REPIENSA)) return r.siguiente;
  if (ultimo.get(estado) === estado.tiempo) return alcanza ? r.siguiente : null;
  ultimo.set(estado, estado.tiempo);
  const nueva = { estado, version: estado.versionMapa, en: estado.tiempo, ...calcular(estado, torre, aca) };
  aTorres.set(torre, nueva);
  return nueva.siguiente;
}

/** La casilla que le sigue a un monstruo que va a lo suyo: a la torre que lo lastimó, si se vengan y se puede llegar, o a la luz. */
export function pasoSiguiente(estado, e) {
  const aca = indice(estado, Math.round(e.x), Math.round(e.y));
  const torre = rencorDe(estado, e);
  const sig = torre ? rutasATorre(estado, torre, aca)?.[aca] ?? -1 : -1;
  return sig >= 0 ? sig : rutasAlAndar(estado)[aca];
}

// Cola de prioridad (montículo binario) sobre arreglos fijos que se reutilizan: en mundos grandes
// este cálculo corre seguido y crear objetos por cada casilla lo hacía varias veces más lento.
let claves = new Float64Array(0);
let casillasEnCola = new Int32Array(0);

/** `hasta`: se puede dejar de buscar al llegar a esa casilla. `costo` vale para las que cuestan hasta `llego`. */
function calcular(estado, punto, hasta = -1) {
  const { terreno, construcciones, lado: N } = estado;
  const total = N * N;
  if (claves.length < total * 8) {
    claves = new Float64Array(total * 8);
    casillasEnCola = new Int32Array(total * 8);
  }
  const cola = claves;
  const ids = casillasEnCola;
  const costo = new Float64Array(total).fill(Infinity);
  const siguiente = new Int32Array(total).fill(-1);
  const ocupada = new Uint8Array(total);
  const romper = new Float32Array(total); // lo que cuesta abrirse paso por cada construcción
  let n = 0;
  const meter = (clave, id) => {
    let i = n++;
    while (i > 0) {
      const padre = (i - 1) >> 1;
      if (cola[padre] <= clave) break;
      cola[i] = cola[padre];
      ids[i] = ids[padre];
      i = padre;
    }
    cola[i] = clave;
    ids[i] = id;
  };
  const quitarPrimero = () => {
    n--;
    if (!n) return;
    const clave = cola[n];
    const id = ids[n];
    let i = 0;
    for (;;) {
      let hijo = 2 * i + 1;
      if (hijo >= n) break;
      if (hijo + 1 < n && cola[hijo + 1] < cola[hijo]) hijo++;
      if (cola[hijo] >= clave) break;
      cola[i] = cola[hijo];
      ids[i] = ids[hijo];
      i = hijo;
    }
    cola[i] = clave;
    ids[i] = id;
  };

  if (punto) {
    costo[punto.y * N + punto.x] = 0;
    meter(0, punto.y * N + punto.x);
  }
  for (const c of construcciones) {
    const i = c.y * N + c.x;
    if (atributos(c).ignorado) continue; // para los monstruos es como si no estuviera
    ocupada[i] = 1;
    if (!punto && esBlanco(estado, c)) {
      costo[i] = 0;
      meter(0, i);
    } else romper[i] = i === (punto && punto.y * N + punto.x) ? 0 : RUTAS.romper;
  }
  while (n) {
    const d = cola[0];
    const i = ids[0];
    quitarPrimero();
    if (d > costo[i]) continue;
    if (i === hasta) return { siguiente, costo, llego: d };
    const x = i % N;
    const y = (i - x) / N;
    for (let v = 0; v < 8; v++) {
      const vx = x + DX[v];
      const vy = y + DY[v];
      if (vx < 0 || vy < 0 || vx >= N || vy >= N) continue;
      const j = vy * N + vx;
      if (terreno[j]) continue;
      const diagonal = v >= 4;
      // En diagonal no se atraviesan esquinas ni se rompen construcciones.
      if (diagonal && (ocupada[i] || ocupada[y * N + vx] || ocupada[vy * N + x] || terreno[y * N + vx] || terreno[vy * N + x])) continue;
      const nuevo = d + (diagonal ? DIAGONAL : 1) + romper[i];
      if (nuevo < costo[j]) {
        costo[j] = nuevo;
        siguiente[j] = i;
        meter(nuevo, j);
      }
    }
  }
  return { siguiente, costo, llego: Infinity };
}
