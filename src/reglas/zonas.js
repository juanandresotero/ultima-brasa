// Dónde hay enemigos despiertos, a grandes rasgos. Con cientos de torres y cientos de enemigos, medir todas las distancias en cada paso
// es lo más caro del juego: con esto, la pieza que no tiene a nadie cerca se saltea sin medir ninguna.
const TRAMO = 4; // casillas de lado de cada zona
const COLUMNA = 4096;
const MARGEN = 1.5; // lo que se puede correr un enemigo (un empujón) entre que se reparte y se pregunta

/** Las zonas que tienen a alguien despierto. Se arma una vez por paso. */
export function zonasOcupadas(enemigos) {
  const zonas = new Set();
  for (const e of enemigos) if (e.vida > 0 && !e.dormida) zonas.add(Math.floor(e.y / TRAMO) * COLUMNA + Math.floor(e.x / TRAMO));
  return zonas;
}

/** ¿Puede haber alguien a esa distancia? Un "no" es seguro; con un "sí" todavía hay que medir. */
export function puedeHaber(zonas, x, y, radio) {
  const r = radio + MARGEN;
  const [x1, x2, y2] = [Math.floor((x - r) / TRAMO), Math.floor((x + r) / TRAMO), Math.floor((y + r) / TRAMO)];
  for (let j = Math.floor((y - r) / TRAMO); j <= y2; j++) for (let i = x1; i <= x2; i++) if (zonas.has(j * COLUMNA + i)) return true;
  return false;
}
