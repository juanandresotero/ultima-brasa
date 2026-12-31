// Cómo muere cada bicho visto desde arriba. Cada uno tiene la suya, según de qué está hecho; los jefes, una más larga y en etapas.
// Una muerte es [segundos, (k, t) => …]: `t` va de 0 a 1 y `k` es la caja de herramientas de acá abajo.
import { ENEMIGOS } from '../datos.js';
import { fijo, hacia, medio } from './base.js';
import { CRIATURAS, TAM_ENEMIGO } from './criaturas.js';

const { sin, cos, PI, min, max, abs, floor } = Math;
const VUELO = 26; // desde qué altura cae el que volaba
const MUCHAS = 14; // con más muertes que estas a la vista, los comunes se parten en menos pedazos
const [HUMO, NOCHE, SANGRE] = [0x120c18, 0x0a0710, 0x3a0d16];

/** Un tramo de la muerte: de 0 a 1 entre los momentos `a` y `b`. */
const tramo = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
const frena = (t) => 1 - (1 - t) ** 3;
/** Cuánto bajó algo que saltó `sube` y cae hasta `piso`, donde se queda. */
export const caida = (t, sube, piso) => min(piso, -4 * sube * t * (1 - t) + piso * t * t * 1.4);

/** Lo que comparten las muertes de los bichos y los derrumbes: todo se dibuja alrededor de (x, y), que es el piso. */
export function herramientas(g, luz, x, y, r, sal) {
  const azar = (i, j = 0) => fijo(sal + i * 7, i + j * 13, j);
  return {
    g, luz, x, y, r, azar,
    humo(t, n = 6, color = HUMO, sube = 24, alfa = 0.5) {
      if (t <= 0 || t >= 1) return;
      for (let i = 0; i < n; i++) {
        const [px, py] = hacia(x, y - r * 0.4, i * (6.283 / n) + sal, r * (0.3 + t * 0.9));
        g.fillStyle(color, alfa * (1 - t)).fillCircle(px, py - t * sube * (0.7 + azar(i) * 0.7), r * (0.3 + t * 0.45));
      }
    },
    /** Pedacitos que saltan y caen. */
    chispas(t, n, color, lejos = r * 2, sube = 26, grosor = 2.6) {
      if (t <= 0 || t >= 1) return;
      for (let i = 0; i < n; i++) {
        const vx = (azar(i, 1) - 0.5) * 2 * lejos;
        g.fillStyle(Array.isArray(color) ? color[i % color.length] : color, 1 - t * t).fillCircle(x + vx * t, y - r * 0.6 + caida(t, sube * (0.5 + azar(i, 2)), r * 0.6 + azar(i, 3) * 9), grosor * (1 - t * 0.5));
      }
    },
    charco(t, color, tam = 1, alfa = 0.75) {
      if (t <= 0) return;
      const [k, se] = [frena(min(1, t * 1.6)), 1 - tramo(t, 0.7, 1)];
      g.fillStyle(color, alfa * se).fillEllipse(x, y + 10, r * 2.3 * k * tam, r * 1.05 * k * tam);
      for (let i = 0; i < 4; i++) { const [px, py] = hacia(0, 0, i * 1.7 + sal, r * tam * (0.9 + azar(i) * 0.5) * k); g.fillEllipse(x + px, y + 10 + py * 0.45, r * 0.6 * k, r * 0.3 * k); }
    },
    aro(t, color, radio, grosor = 4) {
      if (t > 0 && t < 1) g.lineStyle(grosor * (1 - t) + 1, color, 1 - t).strokeEllipse(x, y + 4, radio * 2 * frena(t), radio * 1.4 * frena(t));
    },
    brillo(alfa, color, radio, sube = r * 0.7) {
      if (alfa <= 0) return;
      luz.fillStyle(color, min(1, alfa) * 0.036);
      for (let i = 16; i > 0; i--) luz.fillCircle(x, y - sube, (radio * i) / 16);
    },
    /** Rayos de luz que se le escapan por las grietas. */
    grietas(t, color, n = 7, largo = r * 2.4) {
      if (t <= 0 || t >= 1) return;
      for (let i = 0; i < n; i++) {
        const [a, k] = [i * (6.283 / n) + azar(i) * 0.8, min(1, max(0, t * n * 0.5 - i * 0.35))];
        if (k > 0) luz.fillStyle(color, 0.55 * k * (1 - tramo(t, 0.8, 1))).fillTriangle(x, y - r * 0.8, ...hacia(x, y - r * 0.8, a - 0.09, largo * k), ...hacia(x, y - r * 0.8, a + 0.09, largo * k));
      }
    },
    rayitos(t, color, n = 4, largo = r * 1.8) {
      if (t <= 0 || t >= 1) return;
      const salto = floor(t * 14);
      for (let i = 0; i < n; i++) {
        let [px, py] = [x, y - r * 0.7];
        const a = azar(i, salto) * 6.283;
        for (let j = 1; j < 5; j++) { const [qx, qy] = hacia(x, y - r * 0.7, a + (azar(i + j, salto + 3) - 0.5) * 0.9, (largo * j) / 4); g.lineStyle(2.4, color, 1 - t).lineBetween(px, py, qx, qy); [px, py] = [qx, qy]; }
      }
    },
    /** Lo que sube flotando: almas, estrellas, lágrimas al revés. */
    suben(t, n, color, alto = 60, grosor = 3) {
      if (t <= 0 || t >= 1) return;
      for (let i = 0; i < n; i++) {
        const k = tramo(t, azar(i, 4) * 0.4, 0.6 + azar(i, 4) * 0.4);
        if (k > 0 && k < 1) g.fillStyle(Array.isArray(color) ? color[i % color.length] : color, sin(k * PI)).fillCircle(x + (azar(i, 5) - 0.5) * r * 2.4 + sin(k * 6 + i) * 4, y - k * alto * (0.6 + azar(i, 6) * 0.6), grosor * (1 - k * 0.5));
      }
    },
  };
}

/** Las de un bicho: además, su cuerpo, entero o cortado en pedazos de su propio dibujo. */
function deBicho(criaturas, g, luz, d, apretado) {
  const c = CRIATURAS[d.que];
  const [tam, lado, f] = [c.tam ?? TAM_ENEMIGO, d.lado ?? 1, d.f ?? 0];
  const [x, y] = [medio(d.x), medio(d.y)];
  const amo = Boolean(ENEMIGOS[d.que].amo);
  const clave = amo ? `c-${d.que}-paso-${f}` : `c-${d.que}-${f}`;
  const pintar = (l) => (amo ? c.pintar(l, f, 'paso') : c.pintar(l, f));
  const k = herramientas(g, luz, x, y, c.r * (amo ? tam * 0.75 : 1), floor(d.x * 13 + d.y * 31));
  const [ancho, alto, bajo] = [min(52, c.r * 1.9), min(82, c.r * 2.7), amo ? 36 : 18];
  return Object.assign(k, {
    lado, color: c.color, vuela: Boolean(c.aleteo),
    cuerpo({ dx = 0, dy = 0, sx = 1, sy = 1, vuelco = 0, alfa = 1, blanco = false, tinte = null } = {}) {
      if (alfa > 0.01) criaturas.criatura(clave, pintar, x + dx * lado, y + dy, lado, tam, { sx, sy, alfa, blanco, tinte, vuelco: vuelco * lado });
    },
    /** `mueve(i, j, a, u)`: hacia dónde va el pedazo de la columna i y la fila j (0 es la de arriba). `a` y `u`: su azar, y qué tan al costado estaba (-1 a 1). */
    trozos(columnas, filas, mueve) {
      if (apretado) [columnas, filas] = [min(2, columnas), min(2, filas)];
      criaturas.criatura(clave, pintar, x, y, lado, tam, { alfa: 0 }); // que su dibujo exista antes de cortarlo
      const [w, h] = [(ancho * 2) / columnas, (alto + bajo) / filas];
      for (let i = 0; i < columnas; i++) for (let j = 0; j < filas; j++) {
        const { dx = 0, dy = 0, giro = 0, alfa = 1, tinte = null } = mueve(i, j, k.azar(i, j + 1), columnas > 1 ? (i / (columnas - 1)) * 2 - 1 : 0);
        if (alfa > 0.01) criaturas.trozo(clave, [-ancho + i * w, -alto + j * h, w, h], x, y, { dx: dx * lado, dy, giro, alfa, tinte, tam, lado });
      }
    },
    /** Se parte y cada pedazo salta y queda tirado. */
    estalla(t, columnas, filas, lejos, sube, tinte = null) {
      if (t <= 0) return;
      this.trozos(columnas, filas, (i, j, a, u) => ({ dx: (u * 0.8 + a - 0.5) * lejos * frena(t), dy: caida(t, sube * (0.4 + a), ((filas - 1 - j) * (alto + bajo) * tam) / filas), giro: (a - 0.5) * 7 * frena(t), alfa: 1 - tramo(t, 0.65, 1), tinte }));
    },
  });
}

// ---------- Los comunes ----------
const COMUNES = {
  // Suelta todo, cae de espaldas y se deshace en humo.
  comun: [0.9, (k, t) => { const c = tramo(t, 0, 0.45); k.charco(tramo(t, 0.35, 1), SANGRE, 0.8); k.cuerpo({ dx: -c * 9, dy: -sin(c * PI) * 7, vuelco: -c * c * 1.45, blanco: t < 0.08, alfa: 1 - tramo(t, 0.6, 1), tinte: 0xb0a0a8 }); k.humo(tramo(t, 0.4, 1), 5); }],
  // Venía corriendo: rueda por el piso con lo que traía y levanta tierra.
  rapido: [0.85, (k, t) => { const c = frena(tramo(t, 0, 0.7)); for (let i = 0; i < 5; i++) k.g.fillStyle(0x8a6a48, 0.45 * (1 - t)).fillCircle(k.x + k.lado * c * 38 * (i / 5), k.y + 8 - t * 9 * k.azar(i), 3 + t * 6); k.cuerpo({ dx: c * 40, dy: -abs(sin(c * 7)) * 11 * (1 - c), vuelco: c * 2 * PI + 0.35 * c, alfa: 1 - tramo(t, 0.65, 1), blanco: t < 0.08 }); }],
  // La coraza salta en placas y suenan contra el piso; adentro no había casi nada.
  blindado: [1.1, (k, t) => { if (t < 0.16) return k.cuerpo({ sx: 1 + t, sy: 1 - t * 0.6, blanco: t < 0.07 }); const s = tramo(t, 0.16, 1); k.estalla(s, 3, 3, 78, 34); k.chispas(tramo(t, 0.16, 0.6), 12, [0xfff0c0, 0xff9d3c], 60, 30, 2); k.humo(s, 4, 0x2a3038); }],
  // Se infla, se pone blanco y revienta.
  explosivo: [0.7, (k, t) => { if (t < 0.42) { const c = t / 0.42; return k.cuerpo({ sx: 1 + c * 0.55, sy: 1 + c * 0.45, dx: sin(t * 130) * 2.5, blanco: floor(t * 22) % 2 === 1 }); } const s = tramo(t, 0.42, 1); k.brillo(1 - s, 0xff8a2a, 70); k.aro(s, 0xffd27a, 52, 6); k.chispas(s, 16, [0xff5a2a, 0xffc24a, 0x5a1410], 90, 40, 4); k.humo(s, 6, 0x2a1512, 34); }],
  // Es ceniza: el viento se lo lleva a lo largo, de la cola a la cabeza.
  corredor: [0.95, (k, t) => { k.trozos(7, 1, (i, j, a) => { const s = tramo(t, i * 0.06, 0.5 + i * 0.07); return { dx: -s * s * (34 + a * 30), dy: -s * (6 + a * 16), giro: -s * 0.5, alfa: 1 - s, tinte: 0xc8c8cc }; }); for (let i = 0; i < 14; i++) { const s = tramo(t, k.azar(i) * 0.4, 0.6 + k.azar(i) * 0.4); if (s > 0 && s < 1) k.g.fillStyle(0xb8bcc0, 0.8 * (1 - s)).fillCircle(k.x - k.lado * (s * 60 - 16 + k.azar(i, 2) * 26), k.y - k.azar(i, 3) * 20 - s * 12, 1.8); } }],
  // Se derrite en su propio ácido, que queda hirviendo.
  escupidor: [1.2, (k, t) => { const c = tramo(t, 0, 0.55); k.charco(tramo(t, 0.1, 1), 0x6fae1c, 1.25, 0.85); k.cuerpo({ sx: 1 + c * 0.7, sy: 1 - c * 0.93, dy: c * 7, tinte: 0xc8ff70, alfa: 1 - tramo(t, 0.45, 0.62), blanco: t < 0.05 }); for (let i = 0; i < 7; i++) { const s = (t * 3 + k.azar(i)) % 1; if (t > 0.25) k.g.lineStyle(1.6, 0xe4ff9a, (1 - s) * (1 - tramo(t, 0.75, 1))).strokeCircle(k.x + (k.azar(i, 2) - 0.5) * k.r * 2, k.y + 9 - s * 7, 1 + s * 4); } }],
  // Se cierra en una bola y le saltan todas las púas.
  espinoso: [0.95, (k, t) => { const c = tramo(t, 0, 0.25); const s = tramo(t, 0.25, 0.8); k.cuerpo({ sx: 1 - c * 0.2, sy: 1 - c * 0.35 - s * 0.3, vuelco: s * 0.5, alfa: 1 - tramo(t, 0.55, 1), blanco: t > 0.22 && t < 0.3, tinte: 0xb09a80 }); if (s > 0 && s < 1) for (let i = 0; i < 14; i++) { const a = i * 0.449 + k.azar(i) * 0.2; const d = k.r * 0.6 + frena(s) * (38 + k.azar(i, 2) * 26); const [px, py] = hacia(k.x, k.y - 8, a, d); const [qx, qy] = hacia(px, py, a, 11); k.g.lineStyle(3.4, 0x4a2f18, 1 - s).lineBetween(px, py, qx, qy).lineStyle(1.6, 0xf0e2c0, 1 - s).lineBetween(px, py, qx, qy); } }],
  // Cortocircuito: tiembla lleno de rayos y se funde como un foco.
  chispero: [0.9, (k, t) => { const c = tramo(t, 0, 0.6); k.brillo((1 - t) * (floor(t * 20) % 2 ? 1 : 0.35), 0x6fd0ff, 58); k.cuerpo({ dx: t < 0.6 ? sin(t * 190) * 4 : 0, sy: 1 - tramo(t, 0.6, 0.85) * 0.75, blanco: t < 0.6 && floor(t * 26) % 3 === 0, tinte: t < 0.6 ? 0xa8e4ff : 0x30363f, alfa: 1 - tramo(t, 0.75, 1) }); k.rayitos(c, 0xcffff5, 5); k.humo(tramo(t, 0.6, 1), 4, 0x30363f, 34); }],
  // Hija del dragón: el fuego de adentro la consume de abajo hacia arriba.
  cria: [1, (k, t) => { k.brillo(sin(t * PI) * 0.8, 0xff7a2a, 54); k.trozos(1, 6, (i, j) => { const s = tramo(t, (5 - j) * 0.09, 0.4 + (5 - j) * 0.1); return { dy: -s * 12, alfa: 1 - s, tinte: s > 0 ? 0xff8a40 : null }; }); k.suben(t, 12, [0xff7a2a, 0xffd27a], 54); }],
  // Una vuelta en tirabuzón, y al tocar el piso es un puñado de ceniza.
  murcielago: [0.75, (k, t) => { const c = tramo(t, 0, 0.6); if (c < 1) k.cuerpo({ dx: sin(c * 9) * 11, dy: -VUELO * (1 - c * c), vuelco: c * 11, sx: 1 - c * 0.3, sy: 1 - c * 0.3, blanco: t < 0.1 }); const s = tramo(t, 0.55, 1); k.humo(s, 5, 0x3a2a2e, 12); k.chispas(s, 6, 0x8a7a78, 32, 12, 2); }],
  // Se le van las alas por un lado y el cuerpo cae dando vueltas; revienta verde.
  avispon: [0.9, (k, t) => { const c = tramo(t, 0, 0.55); if (c < 1) { k.cuerpo({ dx: cos(c * 12) * 13 * (1 - c), dy: -VUELO * (1 - c * c), vuelco: c * 5, blanco: t < 0.1 }); } for (const s of [-1, 1]) if (t > 0.08) k.g.fillStyle(0xdfeef0, 0.55 * (1 - t)).fillEllipse(k.x + s * (8 + t * 26) + sin(t * 15 + s) * 6, k.y - VUELO - 10 + t * 30, 13 * abs(cos(t * 12)) + 2, 5); const e = tramo(t, 0.55, 1); k.charco(e, 0x8fae2a, 0.75); k.chispas(e, 9, [0xd8ff5a, 0x8fae2a], 46, 22); }],
  // Se vuelve piedra en el aire, cae a plomo y se hace pedazos.
  gargola: [1.15, (k, t) => { const c = tramo(t, 0.15, 0.42); if (t < 0.42) return k.cuerpo({ dy: -VUELO * (1 - c * c), tinte: 0x8a8f96, blanco: t < 0.06, vuelco: c * 0.3 }); const s = tramo(t, 0.42, 1); k.estalla(s, 3, 3, 64, 18, 0x9a9fa6); k.aro(tramo(t, 0.42, 0.75), 0xb8bcc0, 34); k.humo(s, 6, 0x6a6e74, 14, 0.4); }],
  // Nunca tuvo cuerpo: se estira hacia arriba, cada vez más fino, y se va.
  espectro: [1.1, (k, t) => { const c = frena(t); k.brillo((1 - t) * 0.6, 0x9ff4ff, 46, 34 + c * 40); for (let i = 0; i < 3; i++) k.cuerpo({ dx: sin(t * 8 + i * 2) * 7 * t, dy: -VUELO - c * (22 + i * 18), sx: 1 - c * (0.6 + i * 0.1), sy: 1 + c * (0.9 + i * 0.3), alfa: (1 - t) * (0.75 - i * 0.22), tinte: 0xa8e8ff }); k.suben(t, 8, 0xdffcff, 96, 2.4); }],
  // Grande: se prende fuego arriba, cae en picada, abre un surco y queda humeando.
  guiverno: [1.7, (k, t) => { const c = tramo(t, 0.08, 0.45); if (c < 1) { k.cuerpo({ dx: -10 + c * 34, dy: -VUELO - 14 + c * c * 46, vuelco: c * 1.2, blanco: t < 0.05, tinte: 0xffb08a }); for (let i = 1; i < 8; i++) { const s = c - i * 0.05; if (s > 0) k.g.fillStyle(i % 2 ? 0xff7a2a : 0xffd27a, 0.8 - i * 0.09).fillCircle(k.x + k.lado * (-10 + s * 34), k.y - 40 - VUELO * 0.6 + s * s * 46, 8 - i * 0.7); } return; } const s = tramo(t, 0.45, 1); k.charco(s, NOCHE, 1.2); k.aro(tramo(t, 0.45, 0.8), 0xff9d3c, 80, 6); k.cuerpo({ dx: 24 + frena(s) * 22, dy: 8, vuelco: 1.2 + s * 0.2, sy: 0.85, tinte: 0x6a5a58, alfa: 1 - tramo(s, 0.55, 1) }); k.chispas(tramo(s, 0, 0.6), 16, [0xff7a2a, 0xffd27a, 0x5a4a3a], 100, 44, 3.4); k.humo(s, 8, 0x1c1416, 50); }],
};

// ---------- Los jefes ----------
/** Los que cuidan una hoguera no mueren: se les arranca la sombra que los tenía. Después, cada uno se despide a su manera. */
const liberado = (color, despide) => (k, t) => {
  const s = tramo(t, 0.1, 0.5);
  if (s > 0 && s < 1) for (let i = 0; i < 3; i++) k.cuerpo({ dx: sin(t * 22 + i * 2) * 5, dy: -s * (46 + i * 22), sx: 1 + s * 0.3, sy: 1 + s * 0.6, alfa: (1 - s) * (0.6 - i * 0.15), tinte: 0x1a0f24 }); // la sombra
  k.grietas(tramo(t, 0, 0.5), color);
  k.brillo(sin(min(1, t * 1.3) * PI) * 0.9, color, k.r * 3.2);
  k.aro(tramo(t, 0.42, 0.75), color, k.r * 3.6, 6);
  if (t < 0.45) k.cuerpo({ dx: sin(t * 120) * 2.5 * (1 - s), blanco: t < 0.03, tinte: t > 0.3 ? null : 0xb8a8c8 });
  else despide(k, tramo(t, 0.45, 1));
};
const [ORO, BRASA] = [0xffd98a, 0xff9d3c];

const JEFES = {
  // Tres sacudones, cada uno con más luz por las grietas, y estalla.
  jefe: [2, (k, t) => { const s = tramo(t, 0.55, 1); if (s <= 0) { const p = (t / 0.55) * 3 % 1; k.grietas(t / 0.6, 0xff6a4a, 9); k.brillo(t * 1.4, 0xff4a34, k.r * 2.6); return k.cuerpo({ dx: sin(t * 140) * 3, sy: 1 - t * 0.28 - (1 - p) * 0.05, sx: 1 + t * 0.15, blanco: p < 0.12, tinte: 0xffb0a0 }); } k.brillo(1 - s, 0xff6a3a, k.r * 4); k.aro(s, 0xff8a5a, k.r * 4.4, 8); k.aro(tramo(s, 0.12, 1), 0xb07cff, k.r * 3.2, 5); k.estalla(s, 4, 4, 150, 62, 0xa898b0); k.chispas(s, 22, [0xff5a3a, 0xffc24a, 0x553680], 150, 60, 4); k.humo(s, 9, HUMO, 60); }],

  // El hachazo que le faltaba: se abre al medio, como un tronco.
  lenador: [2.6, liberado(0xffb04a, (k, s) => { k.trozos(2, 1, (i) => ({ dx: (i ? 1 : -1) * frena(s) * 26, dy: s * s * 14, giro: (i ? 1 : -1) * s * s * 1.3, alfa: 1 - tramo(s, 0.55, 1), tinte: ORO })); if (s < 0.25) k.luz.fillStyle(0xfff3d0, 1 - s * 4).fillRect(k.x - 2, k.y - 90, 4, 100); for (let i = 0; i < 16; i++) { const q = tramo(s, k.azar(i) * 0.3, 1); k.g.fillStyle(i % 2 ? 0x7c9b53 : 0xc98d52, sin(q * PI)).fillEllipse(k.x + (k.azar(i, 2) - 0.5) * 100 + sin(q * 8 + i) * 9, k.y - 80 + q * 88, 7, 3.4); } })],
  // Tres campanadas: con cada una queda menos de ella.
  campanera: [3, liberado(0xffe07a, (k, s) => { for (let i = 0; i < 3; i++) { const q = tramo(s, i * 0.27, i * 0.27 + 0.42); k.aro(q, ORO, 60 + i * 34, 5); k.aro(tramo(q, 0.2, 1), 0xfff3d0, 46 + i * 34, 2); } const golpe = floor(s / 0.27); k.cuerpo({ vuelco: sin(s * 23) * 0.13 * (1 - s), alfa: max(0, 0.9 - golpe * 0.32), tinte: ORO, blanco: s % 0.27 < 0.03 }); })],
  // Se hace chiquito hasta ser una luz, y la luz sube como un farol que alguien suelta.
  farolero: [2.8, liberado(0xc58bff, (k, s) => { const c = tramo(s, 0, 0.35); if (c < 1) k.cuerpo({ sx: 1 - c, sy: 1 - c, dy: -c * 30, tinte: 0xffe9bd }); const y = k.y - 30 - tramo(s, 0.3, 1) ** 1.5 * 130; const x = k.x + sin(s * 7) * 8; const a = min(1, s * 4) * (1 - tramo(s, 0.8, 1)); k.luz.fillStyle(0xffc46b, a * 0.1); for (let i = 6; i > 0; i--) k.luz.fillCircle(x, y, i * 9); k.g.fillStyle(0x3a2616, a).fillRect(x - 6, y - 9, 12, 17).fillStyle(0xffe2a1, a).fillRect(x - 4, y - 6, 8, 11); })],
  // Lo aplastan tres martillazos, al rojo, hasta quedar una plancha.
  yunque: [2.3, liberado(0xffa03a, (k, s) => { const n = min(3, floor(s / 0.2) + 1); const p = s < 0.6 ? (s % 0.2) / 0.2 : 1; k.cuerpo({ sx: 1 + n * 0.22, sy: 1 - n * 0.27, dy: n * 3, tinte: s < 0.7 ? 0xff8a50 : 0x70665f, blanco: p < 0.15, alfa: 1 - tramo(s, 0.7, 1) }); if (p < 1) { k.chispas(p, 14, [0xfff3d0, BRASA], 110, 34, 2.8); k.aro(p, BRASA, 46 + n * 14, 5); } })],
  // Se desarma en las piedras que tiraba, que giran alrededor y salen todas juntas.
  honda: [2.3, liberado(0xffa03a, (k, s) => { const c = tramo(s, 0, 0.55); const e = tramo(s, 0.55, 1); k.trozos(4, 4, (i, j, a) => { const giro = i + j * 1.7 + s * 9; const d = c * 34 + frena(e) * (60 + a * 90); return { dx: cos(giro) * d - (i - 1.5) * 18 * c, dy: sin(giro) * d * 0.55 - (j - 1.5) * 16 * c + c * -14 * (1 - e), giro: s * 8 * (a - 0.3), alfa: 1 - e * e, tinte: 0xd8b0e8 }; }); })],
  // El primero de todos: se vuelve una columna de luz.
  primero: [3.2, liberado(0xfff0a0, (k, s) => { const w = sin(min(1, s * 1.15) * PI); for (const [a, b] of [[34, 0.16], [20, 0.25], [8, 0.7]]) k.luz.fillStyle(0xffe9bd, b * w).fillRect(k.x - (a * w) / 2, k.y - 420, a * w, 430); k.cuerpo({ dy: -s * 60, sx: 1 - s * 0.5, sy: 1 + s * 0.3, alfa: 1 - tramo(s, 0.2, 0.8), tinte: 0xfff0c0 }); k.suben(s, 26, [0xfff3d0, 0xffd27a], 170, 3.6); })],
  // La noche se le cae a tiras, y cada tira se va para arriba hecha estrellas (el resto lo pone `duenoCae`).
  dueno: [3, (k, t) => { k.brillo(sin(t * PI), 0x8fb4ff, 130); k.grietas(tramo(t, 0, 0.6), 0xdfe9ff, 11, 130); k.trozos(9, 1, (i, j, a) => { const s = tramo(t, 0.15 + a * 0.3, 0.6 + a * 0.4); return { dy: -s * s * 190, dx: sin(s * 6 + i) * 9 * s, alfa: 1 - s, tinte: 0xcfe2ff }; }); k.suben(t, 34, [0xdfe9ff, 0xffe2a1], 230, 3.2); }],

  // Levanta el farol, que por fin prende, y él se va con la primera luz.
  sereno: [1.9, (k, t) => { const s = tramo(t, 0.3, 1); k.brillo(sin(min(1, t * 1.6) * PI * 0.6) * (1 - s), 0xffe7a0, 96, 44); k.cuerpo({ dy: -s * 10, alfa: 1 - s, tinte: 0xffe7a0, blanco: t < 0.05 }); k.humo(s, 7, 0x4172dc, 50, 0.35); for (let i = 0; i < 4; i++) { const q = tramo(t, 0.35 + i * 0.07, 0.75 + i * 0.07); if (q > 0) k.g.lineStyle(2, 0xe8b64a, 1 - tramo(t, 0.85, 1)).strokeCircle(k.x - 12 + i * 8, k.y - 20 + caida(q, 12, 30), 3); } }], // las llaves quedan en el piso
  // Pisó su propio cepo.
  trampero: [1.8, (k, t) => { const c = tramo(t, 0.12, 0.24); const s = tramo(t, 0.45, 1); k.cuerpo({ sx: 1 - c * 0.18, dy: s * s * 34 - sin(c * PI) * 9, sy: 1 - s * 0.75, blanco: t > 0.2 && t < 0.26, tinte: 0xb8c89a, alfa: 1 - tramo(s, 0.6, 1) }); const [cx, cy, w] = [k.x, k.y + 6, 34]; for (const l of [-1, 1]) for (let i = 0; i < 6; i++) { const a = (1 - c) * 1.25; const bx = cx + l * (w - i * 0) * sin(a + 0.12) + (i - 2.5) * 3 * (1 - c); const by = cy + 4 - i * 9 * c - 8 * (1 - c) + s * s * 26; k.g.fillStyle(i % 2 ? 0x8a4a2a : 0xb8bcc0, 1 - tramo(s, 0.6, 1)).fillTriangle(bx + l * 7, by - 5, bx + l * 7, by + 5, bx - l * 8, by); } k.chispas(tramo(t, 0.22, 0.6), 10, [0xfff0c0, 0xb8bcc0], 70, 28, 2.2); }],
  // Arde desde la bolsa y queda un montón de carbón encendido.
  carbonero: [2, (k, t) => { k.brillo(0.4 + sin(t * 40) * 0.2 - tramo(t, 0.7, 1) * 0.5, 0xff7a2a, 84); k.trozos(5, 5, (i, j, a) => { const s = tramo(t, a * 0.3 + j * 0.04, 0.55 + a * 0.2); return { dy: s * s * (4 - j) * 19, dx: (2 - i) * s * 9, giro: s * (a - 0.5) * 3, tinte: s > 0.05 ? (s > 0.8 ? 0x3a2a24 : 0xff8a40) : null, alfa: 1 - tramo(t, 0.75, 1) }; }); for (let i = 0; i < 9; i++) if (t > 0.45) k.g.fillStyle(sin(t * 30 + i * 2) > 0 ? 0xff7a2a : 0x8a2f14, 1 - tramo(t, 0.85, 1)).fillCircle(k.x + (k.azar(i) - 0.5) * 44, k.y + 8 - k.azar(i, 2) * 9, 3); k.suben(t, 18, [0xff7a2a, 0xffd27a], 100); }],
  // Se vuelve la piedra que picaba, se raja y se viene abajo.
  picapedrero: [2.1, (k, t) => { if (t < 0.45) { const c = t / 0.45; k.cuerpo({ dx: c > 0.6 ? sin(t * 160) * 2 : 0, tinte: c < 0.3 ? 0xd0d0d0 : 0x9a9fa6, blanco: t < 0.04 }); for (let i = 0; i < 5; i++) { const q = tramo(c, 0.35 + i * 0.1, 0.6 + i * 0.1); if (q > 0) { const [ax, ay] = [k.x + (k.azar(i) - 0.5) * 26, k.y - 8 - i * 13]; k.g.lineStyle(2, 0x1a1c1f, 0.9).lineBetween(ax, ay, ax + (k.azar(i, 2) - 0.5) * 30 * q, ay - 15 * q); } } return; } const s = tramo(t, 0.45, 1); k.estalla(s, 5, 5, 84, 14, 0x9a9fa6); k.humo(s, 9, 0x8a8e94, 22, 0.42); k.aro(tramo(s, 0, 0.5), 0xd0d4d8, 70); }],
  // Se deshace en llanto.
  planidera: [2.1, (k, t) => { const c = tramo(t, 0.1, 0.7); k.charco(tramo(t, 0.2, 1), 0x4a7ab8, 1.4, 0.7); k.trozos(7, 1, (i, j, a) => { const s = tramo(c, a * 0.4, 0.6 + a * 0.4); return { dy: s * s * 62, alfa: 1 - s, tinte: 0xabc7ff }; }); for (let i = 0; i < 20; i++) { const q = tramo(t, k.azar(i) * 0.5, 0.35 + k.azar(i) * 0.5); if (q > 0 && q < 1) k.g.fillStyle(0xcfe6ff, 1 - q * 0.4).fillEllipse(k.x + (k.azar(i, 2) - 0.5) * 50, k.y - 60 + q * q * 70, 3, 7); } for (let i = 0; i < 3; i++) k.aro(tramo(t, 0.4 + i * 0.15, 0.7 + i * 0.15), 0x9fd8ff, 34 + i * 16, 2); }],
  // Lo que tenía encerrado se le escapa: el cuerpo se vacía en una bandada.
  domador: [2, (k, t) => { const c = tramo(t, 0.15, 0.7); k.cuerpo({ sx: 1 - c * 0.7, sy: 1 - c * c * 0.85, vuelco: sin(t * 50) * 0.08 * (1 - c), alfa: 1 - tramo(t, 0.55, 0.8), blanco: t < 0.05 }); for (let i = 0; i < 16; i++) { const q = tramo(t, 0.12 + k.azar(i) * 0.35, 0.7 + k.azar(i) * 0.3); if (q <= 0 || q >= 1) continue; const a = i * 2.4; const [px, py] = [k.x + cos(a) * q * 150, k.y - 36 + sin(a) * q * 60 - q * 70]; const ala = sin(t * 60 + i) * 5; k.g.lineStyle(2.4, i % 3 ? 0x1a1014 : 0x8a2f24, 1 - q * q).lineBetween(px - 7, py - ala, px, py).lineBetween(px, py, px + 7, py - ala); } }],
  // Un tajo de lado a lado, un silencio, y la mitad de arriba resbala.
  verdugo: [2, (k, t) => { const s = tramo(t, 0.38, 0.85); if (t < 0.18) { const c = t / 0.18; k.cuerpo({}); k.luz.lineStyle(5 * (1 - c) + 2, 0xffffff, 1).lineBetween(k.x - 60, k.y - 14, k.x - 60 + c * 120, k.y - 14 - c * 34); return; } k.trozos(1, 2, (i, j) => (j ? { dy: s * 5, alfa: 1 - tramo(t, 0.75, 1), tinte: 0xc0a0a8 } : { dx: s * 30, dy: s * s * 46, giro: s * s * 1.2, alfa: 1 - tramo(t, 0.75, 1), tinte: 0xc0a0a8 })); k.chispas(tramo(t, 0.38, 0.9), 12, [0xb3214a, 0x5a1020], 60, 30, 3); k.charco(tramo(t, 0.5, 1), SANGRE, 1.1); }],
  // La fosa que cavó era la suya.
  sepulturero: [2.2, (k, t) => { const a = frena(tramo(t, 0.05, 0.3)); const s = tramo(t, 0.3, 0.7); const cierra = 1 - tramo(t, 0.78, 0.95); k.g.fillStyle(0x050305, 0.95 * cierra).fillEllipse(k.x, k.y + 10, 74 * a, 30 * a).lineStyle(4, 0x4a3524, cierra).strokeEllipse(k.x, k.y + 10, 76 * a, 32 * a); const filas = 7; k.trozos(1, filas, (i, j) => { const dy = s * 100; const piso = (filas - 1 - j) * 14; return { dy, dx: sin(t * 60) * 2 * (1 - s), alfa: dy > piso + 12 ? 0 : 1 }; }); if (t > 0.72) { const q = frena(tramo(t, 0.72, 0.85)); const v = 1 - tramo(t, 0.92, 1); k.g.fillStyle(0x4a3524, v).fillEllipse(k.x, k.y + 10, 62, 22 * q).fillStyle(0x8e988f, v).fillRoundedRect(k.x - 11, k.y + 4 - 34 * q, 22, 34 * q, 8 * q).fillStyle(0x41d2bf, v * q).fillRect(k.x - 1.5, k.y - 24 * q, 3, 14 * q).fillRect(k.x - 5, k.y - 20 * q, 10, 3); } k.chispas(tramo(t, 0.05, 0.4), 12, 0x4a3524, 70, 26, 3.4); }],
  // Devuelve toda la luz que guardaba: un sol chico que se abre en rayos.
  guardiaSol: [2.2, (k, t) => { const c = tramo(t, 0, 0.45); const s = tramo(t, 0.45, 1); k.brillo(c * (1 - s), 0xffc24a, 70 + s * 110, 40); k.cuerpo({ dy: -c * 14, alfa: 1 - tramo(t, 0.4, 0.55), tinte: 0xffe9a0, blanco: t > 0.4 }); for (let i = 0; i < 12; i++) { const a = i * 0.5236 + t * 1.2; const [d0, d1] = [16 + s * 100, 26 + c * 30 + s * 130]; const [cx, cy] = [k.x, k.y - 44]; k.luz.fillStyle(i % 2 ? 0xffd27a : 0xfff3d0, 0.75 * c * (1 - s)).fillTriangle(...hacia(cx, cy, a - 0.1, d0), ...hacia(cx, cy, a + 0.1, d0), ...hacia(cx, cy, a, d1)); } k.aro(s, 0xffd27a, 120, 7); k.suben(s, 14, 0xffe2a1, 90); }],

  // Se le escapa el fuego por las grietas, ruge hacia arriba, y el cuerpo se desploma vacío.
  dragon: [3.2, (k, t) => { k.grietas(tramo(t, 0, 0.5), 0xff8a2a, 13, 190); k.brillo(sin(min(1, t * 1.7) * PI), 0xff6a2a, 190); const f = tramo(t, 0.28, 0.62); if (f > 0 && f < 1) for (let i = 0; i < 34; i++) { const q = (k.azar(i) + t * 5) % 1; k.g.fillStyle([0xfff0b0, 0xff9d3c, 0xf2541f][i % 3], (1 - q) * sin(f * PI)).fillCircle(k.x + k.lado * (40 + q * 30) + (k.azar(i, 2) - 0.5) * 50 * q, k.y - 80 - q * 170, 10 * (1 - q) + 4); } const s = tramo(t, 0.6, 1); if (s <= 0) return k.cuerpo({ dx: sin(t * 90) * 3, vuelco: -f * 0.22, sy: 1 + f * 0.06, tinte: 0xffb890, blanco: t < 0.03 }); const c = frena(min(1, s * 2.4)); k.aro(tramo(s, 0.15, 0.8), BRASA, 190, 9); k.trozos(6, 4, (i, j, a) => ({ dy: c * 12 + tramo(s, 0.3 + a * 0.2, 1) * -26, giro: c * 0.06, alfa: 1 - tramo(s, 0.35 + a * 0.3, 0.75 + a * 0.25), tinte: 0x5a4a58 })); k.suben(s, 40, [0xff7a2a, 0xffd27a, 0x3a2a3a], 150, 4); k.humo(s, 9, HUMO, 70); }],
  // Queda colgada de un hilo, encoge las patas, el hilo se corta y cae hecha un ovillo.
  tejedora: [2.9, (k, t) => { const sube = frena(tramo(t, 0.08, 0.35)); const c = tramo(t, 0.62, 0.76); const alto = -70 * sube + 82 * c * c; const enc = tramo(t, 0.3, 0.6); if (c <= 0) k.g.lineStyle(2.4, 0xf0e8ff, sube * 0.9).lineBetween(k.x, k.y - 420, k.x, k.y - 50 + alto); else for (let i = 0; i < 5; i++) k.g.lineStyle(1.6, 0xf0e8ff, 0.8 * (1 - tramo(t, 0.62, 0.9))).lineBetween(k.x + sin(t * 20 + i) * 14, k.y - 420 + i * 70, k.x + sin(t * 20 + i + 1) * 14, k.y - 350 + i * 70); k.cuerpo({ dy: min(8, alto), dx: sin(t * 9) * 7 * sube * (1 - c), sx: 1 - enc * 0.5, sy: (1 - enc * 0.3) * (c >= 1 ? 0.75 : 1), vuelco: PI * enc * 0.9, alfa: 1 - tramo(t, 0.82, 1), tinte: 0xc8a8d8, blanco: t < 0.03 }); const s = tramo(t, 0.75, 1); k.aro(s, 0xff7ac8, 130, 6); k.charco(s, 0x5a1a4a, 1.3); for (let i = 0; i < 18; i++) if (s > 0) { const a = i * 0.349; const d = 26 + frena(s) * (70 + k.azar(i) * 80); const [px, py] = hacia(k.x, k.y + 6, a, d); k.g.fillStyle(0x2a1430, 1 - s).fillEllipse(px, k.y + 6 + (py - k.y - 6) * 0.6, 6, 4); } }], // las crías que se escapan
  // Una mole: se hinca, se raja y se derrumba piso por piso.
  coloso: [3.4, (k, t) => { const c = frena(tramo(t, 0.05, 0.25)); const s = tramo(t, 0.4, 1); if (s <= 0) { k.cuerpo({ dy: c * 10, sy: 1 - c * 0.12, dx: t > 0.25 ? sin(t * 150) * 3 : 0, tinte: 0xb8b0a8, blanco: t < 0.03 }); k.aro(tramo(t, 0.15, 0.4), 0xb8bcc0, 130, 7); return k.grietas(tramo(t, 0.2, 0.45), 0xffb04a, 9, 170); } k.trozos(6, 6, (i, j, a, u) => { const q = tramo(s, j * 0.07 + a * 0.08, 0.45 + j * 0.05 + a * 0.12); return { dx: u * 34 * frena(q) * (0.4 + a), dy: 10 + caida(q, 10, (5 - j) * 28), giro: (a - 0.5) * 3 * q, alfa: 1 - tramo(s, 0.72, 1), tinte: 0xa8a29a }; }); for (let i = 0; i < 3; i++) k.aro(tramo(s, i * 0.16, i * 0.16 + 0.4), 0xc8c0b0, 110 + i * 34, 7); k.humo(tramo(s, 0.05, 0.9), 11, 0x7a746a, 34, 0.5); k.chispas(tramo(s, 0.1, 0.7), 20, [0x9a948a, 0x616b72], 190, 60, 5); }],
  // Ella no muere: se le apaga lo oscuro y queda la luz que era.
  ella: [4, (k, t) => { const s = tramo(t, 0.35, 1); k.brillo(sin(min(1, t * 1.2) * PI) * 1.1, 0xffc46b, 230, 40 + s * 60); k.grietas(tramo(t, 0, 0.5), 0xffe2a1, 13, 200); k.cuerpo({ dy: -s * 90, sx: 1 - s * 0.35, sy: 1 + s * 0.2, alfa: 1 - s * s, tinte: t < 0.2 ? 0xc8a8b0 : 0xfff0c8, blanco: t < 0.03 }); for (let i = 0; i < 3; i++) k.aro(tramo(t, 0.3 + i * 0.14, 0.65 + i * 0.14), 0xffe2a1, 170 + i * 60, 6); k.suben(t, 46, [0xfff3d0, 0xff9d3c], 260, 4); }],
};

export const MUERTES = { ...COMUNES, ...JEFES };
/** Cuánto dura la de cada uno. Las de los jefes se ven siempre, aunque esté pasando de todo. */
export const duraMuerte = (que) => MUERTES[que]?.[0] ?? 0.7;
export const muerteDeJefe = (que) => que in JEFES;

/** Dibuja las muertes en curso. `luz`: la capa que suma brillo. */
export function dibujarMuertes(criaturas, g, luz, lista, ver) {
  const caen = lista.filter((e) => e.clase === 'muerte' && MUERTES[e.datos.que] && ver(e.datos.x, e.datos.y));
  const apretado = caen.length > MUCHAS;
  for (const { datos, edad, dura } of caen) MUERTES[datos.que][1](deBicho(criaturas, g, luz, datos, apretado && !muerteDeJefe(datos.que)), max(0, edad / dura));
}
