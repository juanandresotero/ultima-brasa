import { BIOMAS, ENEMIGO_DESDE, EPISODIO2, EXPANSION as X, HALLAZGOS, ISLAS, MUNDOS } from '../datos.js';
import { azar, entero } from './azar.js';
import { bichosDeAhora } from './bichos.js';
import { tramoDe } from './camino.js';
import { ponerYacimiento } from './yacimientos.js';

const MONTE = 1;
const AGUA = 2;
const SECTORES = ['bosque', 'montania', 'pantano'];
const SECTORES_CON_DESIERTO = ['bosque', 'montania', 'desierto', 'pantano']; // las partidas viejas no lo tienen: su mundo no cambia
const M = X.meteoritos;

/** Arma el mundo de Expansión: la distancia dice qué tan difícil es; la dirección, qué hay. */
export function crearMundo(estado) {
  estado.escala = estado.lado / 128; // el mundo grande es el mismo viaje, pero más largo
  estado.desierto = true;
  estado.giro = azar(estado) * Math.PI * 2;
  estado.ondas = ruido(estado, 9);
  const accesible = crearTerreno(estado);
  const usadas = new Set();
  const libre = (x, y) => accesible[y * estado.lado + x] === 1 && !usadas.has(y * estado.lado + x);
  const usar = (x, y) => usadas.add(y * estado.lado + x);

  Object.assign(estado, {
    hogueras: [], nidos: [], hallazgos: [], relatos: 0, luzRevisada: -1,
    proximoSuelto: X.filtraciones.primero, proximoMeteorito: M.primero, proximaRevision: 0,
  });
  crearHogueras(estado, libre, usar);
  crearYacimientos(estado, libre, usar);
  crearHallazgos(estado, libre, usar);
  crearNidos(estado, libre);
}

export const lejania = ({ nucleo }, x, y) => Math.hypot(x - nucleo.x, y - nucleo.y);
export const radioMundo = (estado) => estado.lado / 2 - 3;
const deTramos = (estado) => (estado.episodio === 3 ? ISLAS : EPISODIO2); // los dos mundos partidos en tramos
export const nivelEn = (estado, x, y) => (estado.recorrido ? deTramos(estado).nivel + deTramos(estado).porTramo * Math.max(0, estado.recorrido[Math.round(y) * estado.lado + Math.round(x)] / estado.largoTramo)
  : 1 + Math.max(0, lejania(estado, x, y) - X.peligro.desde) / (X.peligro.casillasPorNivel * estado.escala));

export function biomaEn(estado, x, y) {
  if (estado.huella) return 'bosque'; // la cueva
  if (estado.recorrido) return deTramos(estado).biomas[Math.max(1, tramoDe(estado, x, y)) - 1];
  const { nucleo, giro, ondas } = estado;
  if (!ondas) return 'pradera'; // Oleadas y Asedio: un solo campo, sin zonas
  if (lejania(estado, x, y) < 13 + ondas[y * estado.lado + x] * 4) return 'pradera';
  const angulo = Math.atan2(y - nucleo.y, x - nucleo.x) + giro + (ondas[y * estado.lado + x] - 0.5) * 0.9;
  const vuelta = (((angulo / (Math.PI * 2)) % 1) + 1) % 1;
  const sectores = estado.desierto ? SECTORES_CON_DESIERTO : SECTORES;
  return sectores[Math.floor(vuelta * sectores.length)];
}

/** Manchas suaves entre 0 y 1; `paso` es el tamaño de cada mancha en casillas. */
export function ruido(estado, paso) {
  const { lado } = estado;
  const n = Math.ceil(lado / paso) + 2;
  const nudos = Array.from({ length: n * n }, () => azar(estado));
  const suave = (t) => t * t * (3 - 2 * t);
  const salida = new Float32Array(lado * lado);
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const [i, j] = [Math.floor(x / paso), Math.floor(y / paso)];
      const [u, v] = [suave(x / paso - i), suave(y / paso - j)];
      const a = nudos[j * n + i] * (1 - u) + nudos[j * n + i + 1] * u;
      const b = nudos[(j + 1) * n + i] * (1 - u) + nudos[(j + 1) * n + i + 1] * u;
      salida[y * lado + x] = a * (1 - v) + b * v;
    }
  }
  return salida;
}

/** Pone montes y agua. Devuelve qué casillas se pueden alcanzar caminando desde el Núcleo. */
function crearTerreno(estado) {
  const { lado, terreno, nucleo } = estado;
  const montes = ruido(estado, 6);
  const aguas = ruido(estado, 8);
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const i = y * lado + x;
      const d = lejania(estado, x, y);
      const bioma = BIOMAS[biomaEn(estado, x, y)];
      if (d > radioMundo(estado)) terreno[i] = MONTE;
      else if (d < 11) terreno[i] = 0;
      else if (montes[i] > bioma.monte) terreno[i] = MONTE;
      else if (aguas[i] > bioma.agua) terreno[i] = AGUA;
    }
  }
  const accesible = new Uint8Array(lado * lado);
  const cola = [nucleo.y * lado + nucleo.x];
  accesible[cola[0]] = 1;
  while (cola.length) {
    const i = cola.pop();
    for (const j of [i - 1, i + 1, i - lado, i + lado]) {
      if (accesible[j] || terreno[j]) continue;
      accesible[j] = 1;
      cola.push(j);
    }
  }
  for (let i = 0; i < terreno.length; i++) if (!accesible[i] && !terreno[i]) terreno[i] = MONTE;
  return accesible;
}

// Una hoguera por rumbo, repartidas en ronda, a unos tres cuartos del camino al borde. En el mundo grande la primera
// queda mucho más cerca: así los poderes, la piedra y lo que sigue no tardan media partida en aparecer.
function crearHogueras(estado, libre, usar) {
  const { hogueras: cuantas, primera } = MUNDOS[estado.tamanio];
  const r = radioMundo(estado);
  const { nucleo } = estado;
  for (let h = 0; h < cuantas; h++) {
    const rumbo = estado.giro + (h / cuantas) * Math.PI * 2;
    const [cerca, lejos] = primera && h === 0 ? [primera - 3, primera + 3] : [r * 0.7, r * 0.82];
    let lugares = [];
    for (let ancho = 0.6; !lugares.length; ancho *= 2) {
      for (let y = 0; y < estado.lado; y++) {
        for (let x = 0; x < estado.lado; x++) {
          const d = lejania(estado, x, y);
          const a = Math.atan2(y - nucleo.y, x - nucleo.x) - rumbo;
          const desvio = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
          if (d >= cerca && d <= lejos && desvio <= (Math.PI / cuantas) * ancho && libre(x, y)) lugares.push({ x, y });
        }
      }
    }
    // Lo más despejado posible, para que se pueda armar una defensa alrededor.
    const espacio = ({ x, y }) => {
      let n = 0;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) n += libre(x + dx, y + dy);
      return n;
    };
    const muestra = Array.from({ length: 25 }, () => lugares[entero(estado, 0, lugares.length - 1)]);
    const lugar = muestra.reduce((a, b) => (espacio(b) > espacio(a) ? b : a));
    usar(lugar.x, lugar.y);
    estado.hogueras.push({ ...lugar, bioma: biomaEn(estado, lugar.x, lugar.y), encendida: false, desde: 0 });
  }
}

/** Reparte puntos por todo el mundo, uno por cuadro de `separacion`, corridos al azar. */
function* repartir(estado, separacion, libre) {
  for (let cy = 0; cy < estado.lado; cy += separacion) {
    for (let cx = 0; cx < estado.lado; cx += separacion) {
      const x = cx + entero(estado, 0, separacion - 2);
      const y = cy + entero(estado, 0, separacion - 2);
      if (x < estado.lado && y < estado.lado && libre(x, y)) yield { x, y, d: lejania(estado, x, y) };
    }
  }
}

export function sortear(estado, pesos) {
  let n = azar(estado) * Object.values(pesos).reduce((s, p) => s + p, 0);
  for (const [k, p] of Object.entries(pesos)) if ((n -= p) <= 0) return k;
  return Object.keys(pesos)[0];
}

function crearYacimientos(estado, libre, usar) {
  // Ni pegados al Núcleo ni encima de una hoguera: ahí hace falta lugar para defender.
  const sirve = (x, y) => libre(x, y) && lejania(estado, x, y) >= 3 && estado.hogueras.every((h) => Math.hypot(h.x - x, h.y - y) >= 4);
  const poner = (x, y, tipo, queda) => {
    const v = ponerYacimiento(estado, x, y, tipo, sirve, queda);
    for (const i of v?.casillas ?? []) usar(i % estado.lado, Math.floor(i / estado.lado));
    return v;
  };
  const ponerCerca = (tipo, min, max, angulo) => {
    for (let intento = 0; intento < 400; intento++) {
      const a = angulo === undefined ? azar(estado) * Math.PI * 2 : angulo + (azar(estado) - 0.5) * 1.6;
      const r = min + azar(estado) * (max - min);
      const x = Math.round(estado.nucleo.x + Math.cos(a) * r);
      const y = Math.round(estado.nucleo.y + Math.sin(a) * r);
      if (poner(x, y, tipo)) return;
    }
  };
  for (const tipo of ['madera', 'piedra', 'madera', 'piedra']) ponerCerca(tipo, 4, 7);
  for (const tipo of ['madera', 'piedra']) ponerCerca(tipo, 7, 10);
  for (let i = 0; i < 2; i++) ponerCerca('hierro', 10, 15);
  // Un cristal a mano hacia cada hoguera: ningún rumbo arranca en desventaja.
  for (const h of estado.hogueras) ponerCerca('cristal', 13, 18, Math.atan2(h.y - estado.nucleo.y, h.x - estado.nucleo.x));
  for (const { x, y, d } of repartir(estado, 6, libre)) {
    if (d < 10 || azar(estado) > 0.55) continue;
    const pesos = { ...BIOMAS[biomaEn(estado, x, y)].yacimientos };
    if (d < 14) delete pesos.cristal;
    const rica = d >= X.vetaRica.desde && azar(estado) < X.vetaRica.probabilidad;
    poner(x, y, sortear(estado, pesos), rica ? X.vetaRica.cantidad : 0);
  }
}

function crearHallazgos(estado, libre, usar) {
  const pesos = Object.fromEntries(Object.entries(HALLAZGOS).map(([k, h]) => [k, h.peso]));
  for (const { x, y, d } of repartir(estado, 9, libre)) {
    if (d < 13 || azar(estado) > 0.7) continue;
    usar(x, y);
    estado.hallazgos.push({ x, y, que: sortear(estado, pesos), visto: false });
  }
}

export function sortearEnemigo(estado, x, y) {
  const d = lejania(estado, x, y);
  const pesos = Object.fromEntries(Object.entries(BIOMAS[biomaEn(estado, x, y)].enemigos).filter(([t]) => d >= (ENEMIGO_DESDE[t] ?? 0)));
  return sortear(estado, { ...pesos, ...bichosDeAhora(estado) }); // con cada misión se suman monstruos nuevos
}

function crearNidos(estado, libre) {
  const agregar = (x, y, tipos) => {
    const nido = { id: estado.nidos.length + 1, x, y, despierto: false, miembros: [] };
    for (const tipo of tipos) {
      let lugar = { x, y };
      for (let i = 0; i < 12; i++) {
        const p = { x: x + entero(estado, -3, 3), y: y + entero(estado, -3, 3) };
        if (p.x < 1 || p.y < 1 || p.x > estado.lado - 2 || p.y > estado.lado - 2 || !libre(p.x, p.y)) continue;
        lugar = p;
        break;
      }
      nido.miembros.push({ ...lugar, tipo });
    }
    estado.nidos.push(nido);
    return nido;
  };
  const muchos = (x, y, n) => Array.from({ length: n }, () => sortearEnemigo(estado, x, y));
  for (const h of estado.hogueras) h.nido = agregar(h.x, h.y, ['jefe', ...muchos(h.x, h.y, X.hogueras.escolta)]).id;
  for (const { x, y, d } of repartir(estado, X.nidos.separacion, libre)) {
    if (d < X.nidos.desde || estado.hogueras.some((h) => Math.hypot(h.x - x, h.y - y) < 6)) continue;
    const n = X.nidos.base + Math.floor(((d - X.peligro.desde) * X.nidos.porCasilla) / estado.escala) + entero(estado, 0, 1);
    agregar(x, y, muchos(x, y, n));
  }

  // El héroe: atado lejos y con su guardia, en el hueco más ancho entre dos hogueras. No queda de paso hacia ninguna.
  const { nucleo } = estado;
  const rumbos = estado.hogueras.map((h) => Math.atan2(h.y - nucleo.y, h.x - nucleo.x)).sort((a, b) => a - b);
  const huecos = rumbos.map((a, i) => ({ a, ancho: (rumbos[i + 1] ?? rumbos[0] + Math.PI * 2) - a }));
  const { a, ancho } = huecos.reduce((p, q) => (q.ancho > p.ancho ? q : p));
  const lejos = MUNDOS[estado.tamanio].prision;
  const mx = Math.round(nucleo.x + Math.cos(a + ancho / 2) * lejos);
  const my = Math.round(nucleo.y + Math.sin(a + ancho / 2) * lejos);
  let lugar = null;
  for (let r = 0; !lugar; r++) {
    for (let dy = -r; dy <= r && !lugar; dy++) for (let dx = -r; dx <= r && !lugar; dx++) if (libre(mx + dx, my + dy)) lugar = { x: mx + dx, y: my + dy };
  }
  estado.prision = { ...lugar, nido: agregar(lugar.x, lugar.y, muchos(lugar.x, lugar.y, X.prision.guardias)).id };
}
