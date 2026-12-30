// Medidas, colores y trazos que comparten todos los dibujos.
export const CASILLA = 40;
export const T = CASILLA;
/** Lo mismo que Map.groupBy, que en celulares de hace unos años todavía no existe. */
export function agrupar(lista, clave) {
  const grupos = new Map();
  for (const x of lista) { const k = clave(x); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); }
  return grupos;
}
export const medio = (n) => (n + 0.5) * T;

export const COLOR = {
  madera: 0xc98d52, piedra: 0xaab4b8, cristal: 0x6fe3e1, hierro: 0xd0794a, brasa: 0xff9d3c, claro: 0xffe2a1, sombra: 0x080c0e, oro: 0xe8b64a,
  losa: 0x6d766f, losaClara: 0x8e988f, oscuro: 0x262c2b, metal: 0x4b5560, hielo: 0x9fe4ff, mal: 0xff6b57, vida: 0x7ccb6b, escudo: 0x63b4ff,
};

export const BIOMA_COLOR = { pradera: [72, 98, 62], bosque: [84, 70, 48], montania: [88, 92, 104], pantano: [44, 80, 72], abismo: [66, 50, 78], desierto: [150, 116, 70] };

/** Número fijo entre 0 y 1 para cada casilla: da variedad sin cambiar entre cuadros. */
export function fijo(x, y, sal = 0) {
  let h = Math.imul(x + 374, 668265263) ^ Math.imul(y + 91, 374761393) ^ Math.imul(sal + 7, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const hacia = (x, y, angulo, d) => [x + Math.cos(angulo) * d, y + Math.sin(angulo) * d];

export function poligono(g, color, x, y, r, lados, giro = 0, alfa = 1) {
  g.fillStyle(color, alfa);
  g.fillPoints(Array.from({ length: lados }, (_, i) => {
    const a = giro + (i / lados) * Math.PI * 2;
    return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
  }), true);
}

/** Polígono con puntos sueltos: figura(g, color, [x, y], [x, y], ...). */
export function figura(g, color, ...puntos) {
  g.fillStyle(color).fillPoints(puntos.map(([x, y]) => ({ x, y })), true);
}

export function barra(g, x, y, ancho, fraccion, color) {
  g.fillStyle(0x0d1411, 0.85).fillRect(x - ancho / 2 - 1, y - 1, ancho + 2, 6);
  g.fillStyle(color).fillRect(x - ancho / 2, y, ancho * Math.max(0, Math.min(1, fraccion)), 4);
}
