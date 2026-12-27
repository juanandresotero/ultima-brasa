import { CONSTRUCCIONES, RUTAS } from '../datos.js';
import { atributos } from './atributos.js';
import { daLuz } from './luz.js';

/** Si los monstruos rompen solo lo que no pueden rodear. Se elige al crear la partida; las de antes de que se pudiera elegir, sí. */
export const respetan = (estado) => estado.laberintos !== 'no';

/**
 * Lo que los monstruos vienen a romper: en Expansión, lo que da luz y lo que quedó a oscuras; en los otros modos, el Núcleo.
 * Lo demás no lo tocan, salvo que les corte el único paso: un laberinto, por largo que sea, lo caminan entero.
 */
export const esBlanco = (estado, c) => (estado.modo === 'expansion' ? daLuz(c) || (respetan(estado) && !estado.luzBase[c.y * estado.lado + c.x]) : c === estado.nucleo);

const DX = [1, -1, 0, 0, 1, 1, -1, -1]; // los cuatro últimos son diagonales
const DY = [0, 0, 1, -1, 1, -1, 1, -1];
const DIAGONAL = Math.SQRT2;

/** Para cada casilla, cuál es la siguiente en el camino más barato a su meta: lo más cercano que vengan a romper (ver esBlanco). */
export function rutas(estado) {
  if (estado.rutas?.version !== estado.versionMapa) {
    estado.rutas = { version: estado.versionMapa, en: estado.tiempo, siguiente: calcular(estado) };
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
  if (!sirve(punto.rutas, estado)) punto.rutas = { version: estado.versionMapa, en: estado.tiempo, siguiente: calcular(estado, punto) };
  return punto.rutas.siguiente;
}

// Cola de prioridad (montículo binario) sobre arreglos fijos que se reutilizan: en mundos grandes
// este cálculo corre seguido y crear objetos por cada casilla lo hacía varias veces más lento.
let claves = new Float64Array(0);
let casillasEnCola = new Int32Array(0);

function calcular(estado, punto) {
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
  const paciencia = respetan(estado);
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
    } else romper[i] = paciencia ? RUTAS.romper : CONSTRUCCIONES[c.tipo].familia === 'muro' ? RUTAS.muro : RUTAS.otra;
  }
  while (n) {
    const d = cola[0];
    const i = ids[0];
    quitarPrimero();
    if (d > costo[i]) continue;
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
  return siguiente;
}
