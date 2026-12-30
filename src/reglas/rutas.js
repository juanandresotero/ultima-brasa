import { CONSTRUCCIONES, RUTAS } from '../datos.js';
import { atributos } from './atributos.js';
import { construccionEn, indice } from './estado.js';
import { daLuz } from './luz.js';

/** ¿Van también por la torre que los lastima? Se elige al crear la partida (REGLAS); en las de antes de que se pudiera elegir, no. */
export const seVengan = (estado) => estado.laberintos === 'no';
/** ¿Rompen lo que se les cruza antes que dar una vuelta larga? */
export const rompen = (estado) => estado.laberintos === 'rompen';

/**
 * Lo que los monstruos vienen a romper: en Expansión, lo que da luz y lo que quedó a oscuras; en los otros modos, el Núcleo.
 * Lo demás no lo tocan, salvo que les corte el único paso: un laberinto, por largo que sea, lo caminan entero. Si se eligió que rompan, lo que les estorbe.
 */
export const esBlanco = (estado, c) => (estado.modo === 'expansion' ? daLuz(c) || (!rompen(estado) && !estado.luzBase[c.y * estado.lado + c.x]) : c === estado.nucleo);

const DX = [1, -1, 0, 0, 1, 1, -1, -1]; // los cuatro últimos son diagonales
const DY = [0, 0, 1, -1, 1, -1, 1, -1];
const DIAGONAL = Math.SQRT2;

/** Para cada casilla, cuál es la siguiente en el camino más barato a su meta: lo más cercano que vengan a romper (ver esBlanco). */
export function rutas(estado) {
  if (estado.rutas?.cercana === undefined || estado.rutas.version !== estado.versionMapa) { // sin `cercana` es de una versión anterior (si vale null, está hecha: no hay nada que rehacer)
    // `cercana`: cuál es la luz que le queda más cerca a cada casilla aunque esté encerrada. Un muro no esconde una luz.
    estado.rutas = { version: estado.versionMapa, en: estado.tiempo, ...calcular(estado), cercana: estado.modo === 'expansion' && !rompen(estado) ? calcular(estado, null, -1, true).origen : null };
    anotarMetas(estado);
    enObra.delete(estado);
  }
  return estado.rutas.siguiente;
}

// Lo que se calcula hacia un punto no se rehace con cada construcción que cae: en una pelea caen muchas seguidas.
const DEMORA = 0.5; // segundos
// Los que caminan siguen con los caminos que tenían mientras se hacen los nuevos, de a tantas casillas por paso: hechos de una vez, en un mundo grande daban un tirón de 20 ms por cada muro que caía.
const POR_PASO = 3000;
const ABANDONADO = 0.2; // segundos
const usados = new WeakMap(); // estado -> cuándo caminó alguien con ellos por última vez
const metas = new WeakMap(); // unos caminos -> las luces a las que llevan
const anotarMetas = (estado) => metas.set(estado.rutas, estado.construcciones.filter((c) => !atributos(c).ignorado && esBlanco(estado, c)));
const enObra = new WeakMap(); // estado -> los caminos que se están haciendo
const sirve = (r, estado) => r && (r.version === estado.versionMapa || estado.tiempo - r.en < DEMORA);

/** ¿Cayó alguna de las luces a las que llevan los caminos de ahora? */
const seApago = (estado) => (metas.get(estado.rutas) ?? []).some((c) => !enPie(estado, c));
/** Las mismas, para los que caminan. */
export function rutasAlAndar(estado) {
  if (estado.rutas?.cercana === undefined) return rutas(estado); // todavía no hay ninguno
  let obra = enObra.get(estado);
  // Con los viejos solo se sigue si se venían usando recién. Si por un rato no los usó nadie (o cayó la luz que buscaban), cuentan con cosas que ya no están: se hacen de nuevo en el momento.
  const recien = estado.tiempo - (usados.get(estado) ?? -Infinity) <= ABANDONADO;
  usados.set(estado, estado.tiempo);
  if (estado.rutas.version !== estado.versionMapa && !recien) return rutas(estado);
  if (obra && obra.version !== estado.versionMapa && seApago(estado)) return rutas(estado);
  if (!obra && sirve(estado.rutas, estado)) return estado.rutas.siguiente; // y no repiensan más de dos veces por segundo
  if (obra?.en === estado.tiempo) return estado.rutas.siguiente; // en este paso ya se avanzó
  if (!obra) {
    if (seApago(estado)) return rutas(estado); // se quedaron sin la luz que buscaban: esto sí se piensa en el momento, o se amontonan ahí y rompen lo de al lado
    obra = { version: estado.versionMapa, desde: estado.tiempo, a: trazar(estado, null, -1, false, {}), b: estado.modo === 'expansion' && !rompen(estado) ? trazar(estado, null, -1, true, {}) : null };
    enObra.set(estado, obra);
  }
  obra.en = estado.tiempo;
  const falta = obra.a.avanzar(POR_PASO);
  if (falta >= 0 && (!obra.b || obra.b.avanzar(falta) >= 0)) {
    enObra.delete(estado);
    estado.rutas = { version: obra.version, en: obra.desde, ...obra.a.listo(), cercana: obra.b ? obra.b.listo().origen : null };
    anotarMetas(estado);
  }
  return estado.rutas.siguiente;
}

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

// Los caminos a cada torre con la que hay cuentas pendientes, y a cada luz a la que alguien ya iba cuando apareció otra más cerca. Pueden ser muchas a la vez: cada uno se calcula solo hasta donde está quien
// lo pide, no se rehace antes de REPIENSA segundos, y en cada paso del juego se hace uno solo; los demás esperan su turno.
const REPIENSA = 1.5;
const aUna = new WeakMap();
const ultimo = new WeakMap(); // en qué instante de cada partida se hizo el último
function rutasAUna(estado, c, aca) {
  const r = aUna.get(c);
  const alcanza = r?.estado === estado && r.costo[aca] <= r.llego;
  if (alcanza && (r.version === estado.versionMapa || estado.tiempo - r.en < REPIENSA)) return r;
  if (ultimo.get(estado) === estado.tiempo) return alcanza ? r : null;
  ultimo.set(estado, estado.tiempo);
  const nueva = { estado, version: estado.versionMapa, en: estado.tiempo, ...calcular(estado, c, aca) };
  aUna.set(c, nueva);
  return nueva;
}

/**
 * Hacia la luz: cada uno elige la que le queda más cerca, esté encerrada o no, y no la suelta hasta romperla. Otra lo desvía solo si la
 * tiene a la vista (RUTAS.vista). Si a la suya le cierran el paso, rompe lo que la encierra: encerrar una luz no los manda a otra.
 */
function haciaLaLuz(estado, e, aca) {
  const siguiente = rutasAlAndar(estado);
  if (estado.modo !== 'expansion' || rompen(estado)) return siguiente[aca];
  const { origen, costo, cercana } = estado.rutas;
  const aMano = origen[aca] < 0 ? null : estado.casillas[origen[aca]]; // la que alcanza caminando sin romper nada, si hay
  const aLaVista = costo[aca] <= RUTAS.vista;
  if (aLaVista || !e.va || !enPie(estado, e.va) || !esBlanco(estado, e.va)) e.va = aLaVista || cercana[aca] < 0 ? aMano : estado.casillas[cercana[aca]] ?? aMano;
  if (!e.va || e.va === aMano) return siguiente[aca];
  const r = rutasAUna(estado, e.va, aca);
  if (!r) return -1; // le toca en un instante: mejor quieto que dar un paso para el otro lado
  if (r.siguiente[aca] >= 0) return r.siguiente[aca];
  e.va = aMano; // a la suya no hay forma de llegar: el terreno la aisló
  return siguiente[aca];
}

/** La casilla que le sigue a un monstruo que va a lo suyo: a la torre que lo lastimó, si se vengan y se puede llegar, o a la luz. */
export function pasoSiguiente(estado, e) {
  const aca = indice(estado, Math.round(e.x), Math.round(e.y));
  const torre = rencorDe(estado, e);
  const sig = torre ? rutasAUna(estado, torre, aca)?.siguiente[aca] ?? -1 : -1;
  return sig >= 0 ? sig : haciaLaLuz(estado, e, aca);
}

// Cola de prioridad (montículo binario) sobre arreglos fijos que se reutilizan: en mundos grandes
// este cálculo corre seguido y crear objetos por cada casilla lo hacía varias veces más lento.
const comun = {};

/** `hasta`: se puede dejar de buscar al llegar a esa casilla. `costo` vale para las que cuestan hasta `llego`. `origen`: a cuál de todas las metas lleva. `libre`: como si nada estorbara. */
function calcular(estado, punto, hasta = -1, libre = false) {
  const t = trazar(estado, punto, hasta, libre, comun);
  t.avanzar(Infinity);
  return t.listo();
}

/** Lo mismo, para hacerlo por partes. `avanzar(n)`: mira hasta n casillas; devuelve cuántas le sobraron, o -1 si no terminó. `espacio`: dónde guarda la cola; el que se hace por partes necesita el suyo. */
function trazar(estado, punto, hasta, libre, espacio) {
  const { terreno, construcciones, lado: N } = estado;
  const total = N * N;
  const sinPaciencia = rompen(estado);
  if (!espacio.claves || espacio.claves.length < total * 8) {
    espacio.claves = new Float64Array(total * 8);
    espacio.casillas = new Int32Array(total * 8);
  }
  const cola = espacio.claves;
  const ids = espacio.casillas;
  const costo = new Float64Array(total).fill(Infinity);
  const siguiente = new Int32Array(total).fill(-1);
  const origen = punto ? null : new Int32Array(total).fill(-1);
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
      origen[i] = i;
      meter(0, i);
    } else romper[i] = libre || i === (punto && punto.y * N + punto.x) ? 0 : !sinPaciencia ? RUTAS.romper : CONSTRUCCIONES[c.tipo].familia === 'muro' ? RUTAS.muro : RUTAS.otra;
  }
  let llego = Infinity;
  const avanzar = (cuantas) => {
  while (n) {
    if (cuantas-- <= 0) return -1;
    const d = cola[0];
    const i = ids[0];
    quitarPrimero();
    if (d > costo[i]) continue;
    if (i === hasta) { llego = d; n = 0; return cuantas; }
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
        if (origen) origen[j] = origen[i];
        meter(nuevo, j);
      }
    }
  }
  return Math.max(0, cuantas);
  };
  return { avanzar, listo: () => ({ siguiente, costo, origen, llego }) };
}
