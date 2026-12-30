// Lo que se mueve encima de los modelos: fuego, chispas, humo y paños.
import { COLOR, figura, fijo, hacia, medio, poligono } from './base.js';
import { forma, TORRES } from './torres.js';
import { RADIO_SIERRA } from './torres-tienda.js';

const SE_VE_DE_LEJOS = ['nucleo', 'hoguera', 'brasero', 'sierra', 'estandarte', 'santuario'];

export function animarConstruccion(g, c, { reloj, lejos }) {
  const [x, y] = [medio(c.x), medio(c.y)];
  const { nivel, pendientes, compartido } = c.progreso;
  if (!lejos || SE_VE_DE_LEJOS.includes(c.tipo)) VIDA[c.tipo]?.(g, x, y, { c, nivel, reloj });
  if (pendientes.length && !compartido) {
    const salto = Math.sin(reloj * 5) * 3;
    g.fillStyle(COLOR.brasa).fillTriangle(x - 7, y - 30 + salto, x + 7, y - 30 + salto, x, y - 40 + salto);
  }
}

const LENGUAS = [[1, 0xc9401a], [0.74, 0xf2741f], [0.5, COLOR.brasa], [0.27, COLOR.claro]];
/** Fuego: capas que se afinan hacia arriba y serpentean, con lenguas que se desprenden. */
function llama(g, x, y, alto, reloj) {
  const chica = alto < 12; // las de los faroles son muchas: con menos trazo se ven igual
  const pasos = chica ? 4 : 8;
  for (const [k, color] of chica ? [LENGUAS[1], LENGUAS[3]] : LENGUAS) {
    const [h, w] = [alto * 1.15 * (0.35 + k * 0.65), alto * 0.44 * k];
    const izq = [];
    const der = [];
    for (let i = 0; i <= pasos; i++) {
      const f = i / pasos;
      const panza = Math.pow(1 - f, 0.85) * (0.78 + Math.sin(f * Math.PI) * 0.75);
      const vaiven = Math.sin(reloj * 7.5 - f * 4.4 + x * 0.7 + k) * alto * 0.13 * f + Math.sin(reloj * 13 - f * 7 + k * 3) * alto * 0.04 * f;
      izq.push({ x: x + vaiven - w * panza, y: y - f * h });
      der.push({ x: x + vaiven + w * panza, y: y - f * h });
    }
    g.fillStyle(color).fillPoints([...izq, ...der.reverse()], true);
  }
  if (chica) return;
  for (let i = 0; i < 3; i++) {
    const f = (reloj * 1.1 + i / 3 + x * 0.13) % 1;
    g.fillStyle(f < 0.5 ? COLOR.claro : COLOR.brasa, 1 - f).fillCircle(x + Math.sin(i * 2.6 + reloj * 3 + x) * alto * 0.3, y - alto * (0.7 + f * 0.9), alto * 0.055 * (1.3 - f));
  }
}

function humo(g, x, y, reloj, tam = 1) {
  for (let i = 0; i < 4; i++) {
    const f = (reloj * 0.4 + i / 4) % 1;
    g.fillStyle(0xb9b3ad, 0.34 * (1 - f)).fillCircle(x + Math.sin(f * 5 + i) * 3 + f * 5, y - f * 20, (2.5 + f * 5) * tam);
  }
}

function destello(g, x, y, r, alfa, color = 0xffffff) {
  if (alfa < 0.02) return; // la mitad del tiempo está apagado: no se manda a la placa lo que no se ve
  g.fillStyle(color, alfa).fillTriangle(x - r, y, x, y - r * 0.22, x, y + r * 0.22).fillTriangle(x + r, y, x, y - r * 0.22, x, y + r * 0.22);
  g.fillTriangle(x, y - r, x - r * 0.22, y, x + r * 0.22, y).fillTriangle(x, y + r, x - r * 0.22, y, x + r * 0.22, y);
}

function arcoEntre(g, x0, x1, y, reloj, chispa) {
  let [ax, ay] = [x0, y];
  for (let k = 1; k <= 6; k++) {
    const [bx, by] = [x0 + ((x1 - x0) * k) / 6, k === 6 ? y : y + Math.sin(reloj * 37 + k * 2.7) * 6];
    g.lineStyle(5, 0x7fd4ff, 0.3 * chispa).lineBetween(ax, ay, bx, by);
    g.lineStyle(1.8, 0xf2fbff, chispa).lineBetween(ax, ay, bx, by);
    [ax, ay] = [bx, by];
  }
}

// Una herramienta trabajando en cada tipo de mina.
const OFICIO = {
  madera(g, x, y, reloj, nivel) {
    if (nivel < 6) return;
    for (const [r, color] of [[11, 0x20262a], [9.5, 0xe1e7e8]]) for (const k of [0, 0.524, 1.047]) poligono(g, color, x + 21, y + 6, r, 4, reloj * 5 + k);
    g.fillStyle(nivel >= 9 ? 0xf2bf4a : 0x616b72).fillCircle(x + 21, y + 6, 4);
  },
  piedra(g, x, y, reloj, nivel) {
    if (nivel >= 9) return;
    const golpe = -0.9 + Math.abs(Math.sin(reloj * 4 + x)) * 1.1;
    const [px, py] = hacia(x + 6, y + 15, golpe - 1.2, 16);
    for (const [w, a] of [[5.6, 0x28170a], [3, 0xa26c3c]]) g.lineStyle(w, a).lineBetween(x + 6, y + 15, px, py);
    const [ax, ay] = hacia(px, py, golpe + 0.4, 8);
    const [bx, by] = hacia(px, py, golpe + 3.5, 8);
    for (const [w, a] of [[6.4, 0x20262a], [3.4, 0xe1e7e8]]) g.lineStyle(w, a).lineBetween(ax, ay, bx, by);
  },
  hierro(g, x, y, reloj, nivel) {
    const e = forma(nivel);
    g.fillStyle(0xfff3c4, 0.25 + Math.sin(reloj * 6 + x) * 0.2).fillEllipse(x, y + 11, 12, 9);
    if (e) humo(g, x + 10, y - [0, 28, 36, 38][e], reloj);
    if (e >= 2) humo(g, x - 10, y - 30, reloj + 0.6);
  },
  cristal(g, x, y, reloj) {
    for (const [dx, dy, f] of [[-3, -16, 0], [10, -6, 2.1]]) destello(g, x + dx, y + dy, 6, Math.max(0, Math.sin(reloj * 2 + f + x)) * 0.9);
  },
};
const mina = (g, x, y, { c, nivel, reloj }) => OFICIO[c.recurso](g, x, y, reloj, nivel);

const VIDA = {
  nucleo(g, x, y, { reloj }) {
    const pulso = 1 + Math.sin(reloj * 2.5) * 0.08;
    poligono(g, 0x7d2a14, x, y - 9, 13.5 * pulso, 6, reloj * 0.25);
    poligono(g, 0xd85f22, x, y - 9, 11 * pulso, 6, -reloj * 0.35);
    poligono(g, COLOR.brasa, x, y - 9, 8.4 * pulso, 6, reloj * 0.5);
    poligono(g, COLOR.claro, x, y - 9, 4.8 * pulso, 6, -reloj * 0.7);
  },
  hoguera(g, x, y, { reloj }) {
    llama(g, x - 9, y + 7, 18, reloj);
    llama(g, x + 9, y + 7, 19, reloj + 2);
    llama(g, x, y + 9, 36, reloj + 1);
  },
  brasero(g, x, y, { reloj, nivel }) {
    const e = forma(nivel);
    const base = y + TORRES.brasero.fuegos(e) + 1;
    llama(g, x - 6, base, 13 + e * 2, reloj);
    llama(g, x + 7, base, 14 + e * 2, reloj + 2);
    llama(g, x, base + 1, 24 + e * 5, reloj + 1);
  },
  farol: (g, x, y, { reloj }) => llama(g, x, y - 16, 9, reloj),
  farolVigia: (g, x, y, { reloj }) => llama(g, x, y - 29, 9, reloj),
  farolGuerra: (g, x, y, { reloj }) => llama(g, x, y - 16, 10, reloj * 1.4),
  farolSanador(g, x, y, { reloj }) {
    for (let i = 0; i < 4; i++) {
      const f = (reloj * 0.45 + i / 4) % 1;
      const [px, py] = [x + Math.sin(i * 2.4 + reloj) * 11, y - 8 - f * 28];
      g.fillStyle(0xb8f59a, 0.85 * (1 - f)).fillRect(px - 2.6, py - 0.8, 5.2, 1.6).fillRect(px - 0.8, py - 2.6, 1.6, 5.2);
    }
  },
  farolHelado(g, x, y, { reloj }) {
    for (let i = 0; i < 5; i++) {
      const f = (reloj * 0.3 + i / 5) % 1;
      g.fillStyle(0xe4f9ff, 0.8 * (1 - f)).fillCircle(x + Math.sin(i * 2 + reloj * 1.2) * 14, y - 22 + f * 32, 1.5);
    }
  },
  hielo(g, x, y, { reloj, nivel }) {
    const e = forma(nivel);
    destello(g, x - 2, y - [14, 14, 30, 30][e], 7, Math.max(0, Math.sin(reloj * 1.8 + x)) * 0.95);
    for (let i = 0; i < 3 + e; i++) {
      const f = (reloj * 0.28 + i / (3 + e)) % 1;
      g.fillStyle(0xe4f9ff, 0.75 * (1 - f)).fillCircle(x + Math.sin(i * 2.2 + reloj) * 17, y - 30 + f * 40, 1.6);
    }
  },
  tesla(g, x, y, { reloj, nivel }) {
    const chispa = 0.6 + Math.sin(reloj * 17 + x) * 0.4;
    const e = forma(nivel);
    const alto = y - [26, 33, 31, 22][e];
    if (e === 1) return arcoEntre(g, x - 16, x + 16, y - 14 - ((reloj * 22) % 19), reloj, chispa); // sube por la horquilla
    for (let i = 0; i < [3, 0, 5, 7][e]; i++) {
      const a = reloj * 5 + i * 2.1 + Math.sin(reloj * 31 + i);
      let [ax, ay] = [x, alto];
      for (let k = 1; k <= 3; k++) {
        const [bx, by] = hacia(x, alto, a + Math.sin(reloj * 40 + k * 3 + i) * 0.4, 5 + k * (2 + chispa * (2.4 + e)));
        g.lineStyle(3, 0x7fd4ff, 0.3 * chispa).lineBetween(ax, ay, bx, by);
        g.lineStyle(1.2, 0xf2fbff, chispa).lineBetween(ax, ay, bx, by);
        [ax, ay] = [bx, by];
      }
    }
  },
  esporas(g, x, y, { reloj }) {
    for (let i = 0; i < 6; i++) {
      const f = (reloj * 0.35 + i / 6) % 1;
      g.fillStyle(0xd3ff8a, 0.8 * (1 - f)).fillCircle(x + Math.sin(i * 2.7 + reloj * 0.8) * (6 + f * 13), y - 8 - f * 26, 1.9 * (1 - f * 0.5));
    }
  },
  sierra(g, x, y, { reloj, nivel }) {
    const r = RADIO_SIERRA[forma(nivel)];
    for (const [k, color] of [[1, 0x151f33], [0.9, 0x8098b5]]) for (const a of [0, 0.262, 0.524, 0.785, 1.047, 1.309]) poligono(g, color, x, y - 9, r * k, 4, reloj * 9 + a);
    g.fillStyle(0xdbe8f5, 0.5).fillCircle(x - r * 0.25, y - 9 - r * 0.25, r * 0.3);
    g.fillStyle(0x0c0f13).fillCircle(x, y - 9, r * 0.38).fillStyle(0x454f5b).fillCircle(x, y - 9, r * 0.26);
  },
  brea(g, x, y, { reloj }) {
    for (let i = 0; i < 4; i++) { const f = (reloj * 0.6 + i / 4) % 1; g.fillStyle(0xffd27a, 0.9 * (1 - f)).fillCircle(x + Math.sin(i * 2.3) * 9, y - 9 - f * 5, 1 + f * 2.4); }
  },
  zarza(g, x, y, { reloj }) {
    const f = (reloj * 0.9 + x) % 1;
    g.lineStyle(2, 0xff5a7d, 0.6 * (1 - f)).strokeCircle(x, y - 8, 12 + f * 14);
  },
  fuelle(g, x, y, { reloj }) {
    for (let i = 0; i < 3; i++) { const f = (reloj * 0.8 + i / 3) % 1; g.lineStyle(1.8, 0xe0fff0, 0.6 * (1 - f)).strokeEllipse(x, y - 30 - f * 16, 8 + f * 16, 4 + f * 6); }
  },
  cuervos(g, x, y, { reloj }) {
    for (let i = 0; i < 2; i++) {
      const a = reloj * 1.3 + i * 3.14;
      const [px, py, ala] = [x + Math.cos(a) * 25, y - 34 + Math.sin(a) * 9, Math.sin(reloj * 13 + i) * 4];
      figura(g, 0x120822, [px - 8, py - ala], [px, py + 2], [px + 8, py - ala], [px, py - 1.5]);
    }
  },
  minera(g, x, y, { reloj }) { if (Math.sin(reloj * 5 + x) > 0.3) g.fillStyle(0xff4a3a, 0.35).fillCircle(x, y - 10, 9).fillStyle(0xffb0a0).fillCircle(x, y - 10, 2.4); },
  espejo: (g, x, y, { reloj }) => destello(g, x - 4, y - 21, 12, 0.35 + Math.max(0, Math.sin(reloj * 1.6 + x)) * 0.6, 0xfffce0),
  campana(g, x, y, { reloj }) { const f = (reloj * 0.5) % 1; g.lineStyle(1.6, 0xf3d49a, 0.4 * (1 - f)).strokeEllipse(x, y - 8, 30 + f * 22, 14 + f * 10); },
  ojo(g, x, y, { reloj }) { g.lineStyle(1.8, 0xf7c4ff, 0.35 + Math.sin(reloj * 2.4 + x) * 0.3).strokeCircle(x, y - 17, 21 + Math.sin(reloj * 2.4 + x) * 2); },
  prisma: (g, x, y, { reloj }) => destello(g, x, y - 34, 10, Math.max(0, Math.sin(reloj * 2 + x)) * 0.95),
  alambique(g, x, y, { reloj }) {
    for (let i = 0; i < 5; i++) { const f = (reloj * 0.55 + i / 5) % 1; g.fillStyle(0xefffa8, 0.85 * (1 - f)).fillCircle(x + Math.sin(i * 2.2 + f * 5) * (f < 0.6 ? 6 : 3), y + 8 - f * 42, 1.8); }
  },
  mortero: (g, x, y, { reloj, nivel }) => { if (nivel >= 9) { humo(g, x, y - 28, reloj, 1.3); llama(g, x, y - 22, 14, reloj); } },
  estandarte(g, x, y, { reloj }) {
    // Paño que cuelga del travesaño y ondea desde abajo.
    const onda = (f) => Math.sin(reloj * 2.6 + x - f * 2.4) * 3.2 * f;
    const tiras = 6;
    const fila = (f, borde) => [[x + 1.5 - borde + onda(f), y - 39 + f * 30], [x + 20.5 + borde + onda(f), y - 39 + f * 30]];
    for (const [borde, sombra] of [[1.3, true], [0, false]]) {
      for (let i = 0; i < tiras; i++) {
        const [a, b] = fila(i / tiras, borde);
        const [p, q] = fila((i + 1) / tiras, borde);
        figura(g, sombra ? 0x3b3120 : [0xfffaf0, 0xe9dcc0, 0xe9dcc0, 0xe9dcc0, 0xd6c7a6, 0xc2b18d][i], a, b, q, p);
      }
    }
    const [p, q] = fila(1, 0);
    figura(g, 0xc2b18d, p, [(p[0] + q[0]) / 2, p[1]], [p[0] + 3, p[1] + 7]);
    figura(g, 0xb09c78, [(p[0] + q[0]) / 2, p[1]], q, [q[0] - 3, q[1] + 7]);
    poligono(g, 0x4d340b, x + 11 + onda(0.45), y - 25, 6.6, 4);
    poligono(g, COLOR.oro, x + 11 + onda(0.45), y - 25, 5, 4);
  },
  taller: (g, x, y, { reloj }) => humo(g, x + 11, y - 32, reloj, 0.85),
  santuario(g, x, y, { reloj }) {
    const flota = y - 15 + Math.sin(reloj * 2) * 3;
    g.fillStyle(COLOR.oro, 0.2).fillCircle(x, flota, 14);
    figura(g, 0x4d340b, [x - 7.5, flota], [x, flota - 13], [x + 7.5, flota], [x, flota + 9]);
    figura(g, 0xfff0b8, [x - 6, flota], [x, flota - 11], [x, flota + 7]);
    figura(g, 0xd9992c, [x + 6, flota], [x, flota - 11], [x, flota + 7]);
    destello(g, x - 2, flota - 4, 7, Math.max(0, Math.sin(reloj * 2.3)) * 0.9);
  },
  mina, minaProfunda: mina, minaFortin: mina,
};

/** Las vetas ricas laten en dorado; los cristales sueltos destellan. */
const COLOR_RECURSO = { madera: 0xe0a468, piedra: 0xe6edf0, hierro: 0xf09a68, cristal: 0x8ff0ee };

/**
 * Un recurso que todavía no tiene mina. `aMano`: está en tu luz, o sea que ya se le puede poner una; ahí lleva un aro en el piso
 * y un rombo que flota, del color de lo que da: es la señal de "esto es materia prima", para no confundirlo con una piedra del paisaje.
 */
/** Lo que la mina le saca al yacimiento: de cada casilla sale una mota del color del recurso, que va hasta la mina achicándose. Así se ve que lo trabaja entero. */
export function succionar(g, x, y, mina, tipo, reloj) {
  const k = (reloj * 0.42 + fijo(x, y, 7)) % 1;
  const [cx, cy] = [medio(x) + (fijo(x, y, 8) - 0.5) * 16, medio(y) + (fijo(x, y, 9) - 0.5) * 12];
  const paso = k ** 1.6;
  g.fillStyle(COLOR_RECURSO[tipo], Math.sin(k * Math.PI) * 0.85).fillCircle(cx + (medio(mina.x) - cx) * paso, cy + (medio(mina.y) - cy) * paso - Math.sin(k * Math.PI) * 13, 1.4 + (1 - k) * 2.4);
}

export function animarYacimiento(g, { x, y, tipo, queda }, reloj, aMano = false) {
  const [cx, cy] = [medio(x), medio(y)];
  if (aMano) {
    const tinte = COLOR_RECURSO[tipo];
    const late = 0.5 + Math.sin(reloj * 2.2 + x * 1.7 + y) * 0.5;
    g.fillStyle(tinte, 0.06 + late * 0.05).fillEllipse(cx, cy + 9, 54, 26).lineStyle(2, tinte, 0.45 + late * 0.35).strokeEllipse(cx, cy + 9, 54, 26);
    const alto = cy - 34 - late * 4;
    const rombo = (r) => [{ x: cx, y: alto - r * 1.2 }, { x: cx + r, y: alto }, { x: cx, y: alto + r * 1.2 }, { x: cx - r, y: alto }];
    g.fillStyle(0x0b0d0e, 0.85).fillPoints(rombo(8), true).fillStyle(tinte, 1).fillPoints(rombo(5.5), true);
  }
  if (queda) {
    g.lineStyle(2, COLOR.oro, 0.45 + Math.sin(reloj * 2 + x) * 0.3).strokeEllipse(cx, cy + 5, 56, 34);
    for (let i = 0; i < 3; i++) destello(g, cx + Math.sin(i * 2.6 + x) * 20, cy - 4 + Math.cos(i * 4.1 + y) * 15, 5, Math.max(0, Math.sin(reloj * 2.2 + i * 2)) * 0.95, COLOR.claro);
  }
  if (tipo === 'cristal') destello(g, cx - 2 + fijo(x, y) * 6, cy - 14, 6, Math.max(0, Math.sin(reloj * 1.6 + x * 3)) * 0.9);
}
