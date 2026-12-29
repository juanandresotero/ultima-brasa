// El mapa del episodio 2: un laberinto de una sola senda, del borde al centro, cerrado por puertas de sombra.
// `recorrido` dice, para cada casilla, a cuántas casillas de camino está del principio (-1: afuera).
import { EPISODIO2 as E, EXPANSION as X, BIOMAS, LLAVERA } from '../datos.js';
import { azar, entero } from './azar.js';
import { ponerLlavera } from './llavera.js';
import { ruido, sortear, sortearEnemigo } from './mundo.js';
import { ponerYacimiento } from './yacimientos.js';

const [LIBRE, MONTE, AGUA] = [0, 1, 2];
export const PUERTA = 3;
const CODO = 7; // cuántas casillas para cada lado se redondea un codo

// El dibujo del laberinto: [ángulo, anillo], en grados desde donde se empieza. Tres lazos que van y vuelven por los tres anillos sin cruzarse nunca, y terminan en el medio.
const VUELTAS = [[-8, 0], [100, 0], [100, 1], [24, 1], [24, 2], [125, 2], [125, 0], [235, 0], [235, 1], [168, 1], [168, 2], [265, 2], [265, 0], [328, 0], [328, 1], [306, 1], [306, 3]];

/** El centro del camino: un laberinto redondo de una sola senda, que ocupa todo el mapa. Se empieza siempre a la izquierda; puede ir por arriba o por abajo. */
function centro(estado) {
  const medio = (estado.lado - 1) / 2;
  const [sentido, onda] = [azar(estado) < 0.5 ? 1 : -1, azar(estado) * 6.3];
  const crudos = [];
  for (let i = 1; i < VUELTAS.length; i++) {
    const [[a, r], [b, s]] = [VUELTAS[i - 1], VUELTAS[i]].map(([grados, anillo]) => [(grados * Math.PI) / 180, E.anillos[anillo]]);
    const pasos = Math.ceil(Math.max(Math.abs(b - a) * r, Math.abs(s - r)));
    for (let k = 0; k < pasos; k++) crudos.push([a + ((b - a) * k) / pasos, r + ((s - r) * k) / pasos]);
  }
  const enMapa = ([a, r]) => { const lejos = r + Math.min(1, Math.abs(a) * 3) * Math.min(1, r / 40) * Math.sin(a * 5 + onda) * 2.5; return { x: medio - Math.cos(a) * lejos, y: medio + Math.sin(a) * lejos * sentido }; };
  const duros = crudos.map(enMapa);
  // Los codos se redondean promediando cada punto con los de al lado.
  let d = 0;
  return duros.map((_, i) => {
    const m = Math.min(CODO, i, duros.length - 1 - i);
    const cerca = duros.slice(i - m, i + m + 1);
    return { x: cerca.reduce((t, p) => t + p.x, 0) / cerca.length, y: cerca.reduce((t, p) => t + p.y, 0) / cerca.length };
  }).map((p, i, todos) => { if (i) d += Math.hypot(p.x - todos[i - 1].x, p.y - todos[i - 1].y); return { ...p, d }; });
}

export const inicioDelCamino = { x: Math.round((E.lado - 1) / 2 - E.anillos[0]), y: Math.round((E.lado - 1) / 2) };
export const tramoDe = (estado, x, y) => { const r = estado.recorrido[Math.round(y) * estado.lado + Math.round(x)]; return r < 0 ? 0 : Math.min(E.tramos, 1 + Math.floor(r / estado.largoTramo)); };
/** Hasta qué tramo se puede pasar. */
export const tramoAbierto = (estado) => 1 + estado.puertas.filter((p) => p.abierta).length;
/** ¿Ya se puede llegar a ese lugar? En el episodio 1 no hay puertas: siempre. */
export const alAlcance = (estado, x, y) => { if (!estado.puertas) return true; const t = tramoDe(estado, x, y); return t > 0 && t <= tramoAbierto(estado); };

export function crearCamino(estado) {
  const { lado, terreno, nucleo } = estado;
  const puntos = centro(estado);
  const largo = puntos.at(-1).d;
  const L = largo / E.tramos;
  const [rocas, aguas, orilla] = [ruido(estado, 5), ruido(estado, 6), ruido(estado, 7)];
  const recorrido = new Float32Array(lado * lado).fill(-1);
  const al = new Float32Array(lado * lado).fill(Infinity); // distancia al centro
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const i = y * lado + x;
    let mejor = null;
    for (const p of puntos) {
      const e = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (e < al[i]) { al[i] = e; mejor = p; }
    }
    al[i] = Math.sqrt(al[i]);
    const ancho = E.ancho + (orilla[i] - 0.5) * 5 + (mejor.d > largo - E.sala.largo || mejor.d < E.sala.base ? E.sala.suma : 0); // se abre al principio, para la base, y al final, donde se pelea con la Eterna
    if (al[i] < ancho + E.borde) recorrido[i] = mejor.d;
    const orillaMapa = x < 3 || y < 3 || x > lado - 4 || y > lado - 4;
    if (al[i] >= ancho || orillaMapa) { terreno[i] = MONTE; continue; }
    const bioma = BIOMAS[E.biomas[Math.min(E.tramos - 1, Math.floor(mejor.d / L))]];
    const cerca = Math.hypot(x - nucleo.x, y - nucleo.y) < 11 || al[i] < 2.6; // por el medio siempre se pasa
    terreno[i] = cerca ? LIBRE : rocas[i] > bioma.monte - 0.04 ? MONTE : aguas[i] > bioma.agua ? AGUA : LIBRE;
  }
  Object.assign(estado, { recorrido, largoTramo: L, puertas: [], escala: 1, giro: 0, ondas: orilla });
  // La puerta son todas las casillas que tocan al tramo de al lado: así no queda un hueco ni en las curvas.
  const tramo = (i) => (recorrido[i] < 0 || terreno[i] === MONTE ? -1 : Math.min(E.tramos - 1, Math.floor(recorrido[i] / L)));
  const puertas = Array.from({ length: E.tramos - 1 }, () => []);
  for (let i = lado; i < terreno.length - lado; i++) {
    const t = tramo(i);
    if (t < 0) continue;
    const vecinos = [-1, 1, -lado, lado, -lado - 1, -lado + 1, lado - 1, lado + 1].map((d) => tramo(i + d)).filter((v) => v >= 0 && v !== t);
    if (vecinos.length) puertas[Math.min(t, ...vecinos)].push(i);
  }
  puertas.forEach((lista, k) => {
    for (const i of lista) terreno[i] = PUERTA;
    const p = puntos.find((o) => o.d >= (k + 1) * L);
    estado.puertas.push({ x: Math.round(p.x), y: Math.round(p.y), casillas: lista.map((i) => ({ x: i % lado, y: Math.floor(i / lado) })), abierta: false });
  });
  cerrarSueltos(estado);

  const usadas = new Set();
  const clave = (x, y) => y * lado + x;
  const libre = (x, y) => x > 0 && y > 0 && x < lado && y < lado && terreno[clave(x, y)] === LIBRE && !usadas.has(clave(x, y));
  const usar = (x, y) => usadas.add(clave(x, y));
  /** El lugar libre más cercano a esa altura del camino, corrido `costado` casillas hacia un lado. */
  const lugarEn = (d, costado = 0) => {
    const k = puntos.findIndex((p) => p.d >= d);
    const [p, q] = [puntos[k], puntos[Math.min(puntos.length - 1, k + 2)]];
    const n = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const [cx, cy] = [Math.round(p.x - ((q.y - p.y) / n) * costado), Math.round(p.y + ((q.x - p.x) / n) * costado)];
    for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && libre(cx + dx, cy + dy)) return { x: cx + dx, y: cy + dy };
    return { x: Math.round(p.x), y: Math.round(p.y) };
  };

  Object.assign(estado, { hogueras: [], nidos: [], hallazgos: [], relatos: 0, luzRevisada: -1, proximoSuelto: X.filtraciones.primero, proximoMeteorito: X.meteoritos.primero, proximaRevision: 0 });
  const PIDE = ['llave', 'cueva', 'raices', 'cueva'];
  for (let k = 1; k < E.tramos; k++) {
    const lugar = lugarEn(k * L - 10);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) usar(lugar.x + dx, lugar.y + dy);
    estado.hogueras.push({ ...lugar, bioma: E.biomas[k - 1], encendida: false, desde: 0, pide: PIDE[k - 1] });
  }
  const costado = azar(estado) < 0.5 ? 1 : -1;
  estado.lugares = { raices: lugarEn(1.5 * L, 6 * costado), foso: lugarEn(3.5 * L, -6 * costado), eterna: lugarEn(largo - 5), portal: lugarEn(4) };
  // Alrededor de la celda del medio no queda nada en pie: tiene que verse desde que entrás a la sala.
  const { x: ex, y: ey } = estado.lugares.eterna;
  for (let y = Math.max(3, ey - 7); y <= Math.min(lado - 4, ey + 7); y++) for (let x = Math.max(3, ex - 7); x <= Math.min(lado - 4, ex + 7); x++) if (Math.hypot(x - ex, y - ey) <= 7 && recorrido[clave(x, y)] >= 0 && terreno[clave(x, y)] !== PUERTA) terreno[clave(x, y)] = LIBRE;
  for (const l of [estado.lugares.raices, estado.lugares.foso, estado.lugares.eterna, estado.lugares.portal]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) usar(l.x + dx, l.y + dy);
  const espera = lugarEn(LLAVERA.dondeEspera * L);
  usar(espera.x, espera.y);
  ponerLlavera(estado, espera);
  ponerYacimientos(estado, libre, usar);
  for (let k = 0; k < E.tramos * E.hallazgos; k++) {
    const l = lugarEn((k + 0.5 + azar(estado) * 0.4) * (L / E.hallazgos), entero(estado, -8, 8));
    if (Math.hypot(l.x - nucleo.x, l.y - nucleo.y) < 13) continue;
    usar(l.x, l.y);
    estado.hallazgos.push({ ...l, que: sortear(estado, { ruina: 5, altar: 2, torre: 2 }), visto: false });
  }
  ponerNidos(estado, libre);
}

/** Lo que quedó encerrado entre rocas pasa a ser roca. Las puertas cuentan como paso. */
function cerrarSueltos({ lado, terreno, nucleo }) {
  const visto = new Uint8Array(terreno.length);
  const cola = [nucleo.y * lado + nucleo.x];
  visto[cola[0]] = 1;
  while (cola.length) {
    const i = cola.pop();
    for (const j of [i - 1, i + 1, i - lado, i + lado]) if (!visto[j] && (terreno[j] === LIBRE || terreno[j] === PUERTA)) { visto[j] = 1; cola.push(j); }
  }
  for (let i = 0; i < terreno.length; i++) if (terreno[i] === LIBRE && !visto[i]) terreno[i] = MONTE;
}

function ponerYacimientos(estado, libre, usar) {
  const { lado, nucleo } = estado;
  const sirve = (x, y) => libre(x, y) && Math.hypot(x - nucleo.x, y - nucleo.y) >= 3;
  const poner = (x, y, tipo, queda) => ponerYacimiento(estado, x, y, tipo, sirve, queda);
  const cerca = [['madera', 4, 7], ['piedra', 4, 7], ['madera', 5, 9], ['piedra', 5, 9], ['hierro', 7, 11], ['hierro', 7, 11], ['cristal', 8, 12], ['cristal', 8, 12]];
  for (const [tipo, min, max] of cerca) for (let i = 0; i < 300; i++) {
    const [a, r] = [azar(estado) * Math.PI * 2, min + azar(estado) * (max - min)];
    const [x, y] = [Math.round(nucleo.x + Math.cos(a) * r), Math.round(nucleo.y + Math.sin(a) * r)];
    if (poner(x, y, tipo)) break;
  }
  for (let cy = 0; cy < lado; cy += 6) for (let cx = 0; cx < lado; cx += 6) {
    const [x, y] = [cx + entero(estado, 0, 4), cy + entero(estado, 0, 4)];
    if (!libre(x, y) || azar(estado) > 0.62 || Math.hypot(x - nucleo.x, y - nucleo.y) < 11) continue;
    const rica = azar(estado) < X.vetaRica.probabilidad;
    poner(x, y, sortear(estado, { ...BIOMAS[E.biomas[tramoDe(estado, x, y) - 1]].yacimientos }), rica ? X.vetaRica.cantidad : 0);
  }
}

function ponerNidos(estado, libre) {
  const agregar = (x, y, tipos) => {
    const nido = { id: estado.nidos.length + 1, x, y, despierto: false, miembros: [], tramo: Math.max(1, tramoDe(estado, x, y)) };
    for (const tipo of tipos) {
      let lugar = { x, y };
      for (let i = 0; i < 12; i++) {
        const p = { x: x + entero(estado, -3, 3), y: y + entero(estado, -3, 3) };
        if (libre(p.x, p.y) && tramoDe(estado, p.x, p.y) === nido.tramo) { lugar = p; break; }
      }
      nido.miembros.push({ ...lugar, tipo });
    }
    estado.nidos.push(nido);
    return nido;
  };
  const muchos = (x, y, n) => Array.from({ length: n }, () => sortearEnemigo(estado, x, y));
  for (const [k, h] of estado.hogueras.entries()) h.nido = agregar(h.x, h.y, ['jefe', ...muchos(h.x, h.y, E.escolta + k)]).id;
  const { separacion, desde, base, porTramo } = E.nidos;
  for (let cy = 0; cy < estado.lado; cy += separacion) for (let cx = 0; cx < estado.lado; cx += separacion) {
    const [x, y] = [cx + entero(estado, 0, separacion - 2), cy + entero(estado, 0, separacion - 2)];
    if (!libre(x, y) || estado.recorrido[y * estado.lado + x] < desde + 10 || estado.hogueras.some((h) => Math.hypot(h.x - x, h.y - y) < 6)) continue;
    agregar(x, y, muchos(x, y, Math.round(base + tramoDe(estado, x, y) * porTramo) + entero(estado, 0, 1)));
  }
  // El héroe llega libre: su cárcel queda vacía, solo para que las reglas de siempre la encuentren.
  estado.prision = { ...estado.lugares.portal, nido: Object.assign(agregar(estado.lugares.portal.x, estado.lugares.portal.y, []), { despierto: true }).id };
}

/** Abre la puerta que sigue a esa hoguera. */
export function abrirPuerta(estado, cual, eventos) {
  const p = estado.puertas?.[cual];
  if (!p || p.abierta) return;
  p.abierta = true;
  for (const { x, y } of p.casillas) estado.terreno[y * estado.lado + x] = LIBRE;
  estado.versionMapa++;
  estado.versionLuz++; // los nidos del otro lado ya pueden despertar
  eventos.push({ tipo: 'puerta', x: p.x, y: p.y, tramo: cual + 2 });
}
