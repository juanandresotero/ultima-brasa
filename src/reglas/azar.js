// Azar con semilla (mulberry32): la misma semilla repite la misma partida.
export function azar(estado) {
  estado.rng = (estado.rng + 0x6d2b79f5) | 0;
  let t = estado.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const entero = (estado, min, max) => min + Math.floor(azar(estado) * (max - min + 1));
