// Convierte una partida en texto y la vuelve a armar igual. JSON solo no alcanza: varias cosas de la partida son el mismo
// objeto visto desde dos lados (cada casilla y su construcción, los bonos), y hay listas de números y valores infinitos.
const NUMEROS = { Uint8Array, Float32Array, Float64Array, Int32Array, Uint32Array };
const DE_MAS = new Set(['rutas', 'auras']); // se vuelven a calcular solos
const PROHIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

export function empacar(raiz) {
  const ids = new Map();
  const nodos = [];
  const pendientes = [];
  const poner = (v) => {
    if (v === undefined) return { u: 1 };
    if (typeof v === 'number' && !Number.isFinite(v)) return { n: String(v) };
    if (v === null || typeof v !== 'object') return v;
    if (!ids.has(v)) { ids.set(v, ids.size); pendientes.push(v); }
    return { r: ids.get(v) };
  };
  const inicio = poner(raiz);
  for (let i = 0; i < pendientes.length; i++) {
    const v = pendientes[i];
    const clase = v.constructor?.name;
    if (NUMEROS[clase]) nodos.push({ t: clase, d: Array.from(v, poner) });
    else if (Array.isArray(v)) nodos.push({ a: v.map(poner) });
    else nodos.push({ o: Object.fromEntries(Object.entries(v).filter(([k, x]) => !DE_MAS.has(k) && typeof x !== 'function').map(([k, x]) => [k, poner(x)])) });
  }
  return { inicio, nodos };
}

export function desempacar({ inicio, nodos }) {
  const armados = nodos.map((n) => {
    if (n.a) return new Array(n.a.length);
    if (n.o) return {};
    if (!Object.hasOwn(NUMEROS, n.t)) throw new Error('Copia dañada');
    return new NUMEROS[n.t](n.d.length);
  });
  const leer = (v) => {
    if (v === null || typeof v !== 'object') return v;
    if (v.u) return undefined;
    if (v.n) return Number(v.n);
    if (!Number.isInteger(v.r) || !(v.r in armados)) throw new Error('Copia dañada');
    return armados[v.r];
  };
  nodos.forEach((n, i) => {
    if (n.o) { for (const [k, v] of Object.entries(n.o)) if (!PROHIBIDAS.has(k)) armados[i][k] = leer(v); } else (n.a ?? n.d).forEach((v, k) => { armados[i][k] = leer(v); });
  });
  return leer(inicio);
}
