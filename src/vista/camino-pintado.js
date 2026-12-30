// "Tu camino" pintado: el valle de cada acto de noche, con un sendero que lo cruza y un lugar por paso. Lo hecho arde y alumbra el camino; lo
// de ahora tiene un haz de luz; de lo que falta solo se ve la niebla. También los lugares que se descubren en el mapa, para el libro.
import { CRIATURAS, CUADROS, pintarHeroe, pintarZorro } from './criaturas.js';
import { pintarAltar, pintarCristal, RUINAS_2D } from './hallazgos.js';
import { apoyo, brillo, caja, cara, fuego, gema, linea, lineal, M, ovalo, penasco, tambor, viga } from './pincel.js';

const TAU = Math.PI * 2;
const { sin, cos, PI, min, max, floor, ceil } = Math;
const tramo = (t, a, b) => { const k = min(1, max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const azar = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
const poner = (c, x, y, tam, pintar) => { c.save(); c.translate(x, y); c.scale(tam, tam); pintar(c); c.restore(); };
const criatura = (c, cual, t, tam) => poner(c, 0, 0, tam, (k) => CRIATURAS[cual].pintar(k, floor(t * 6) % CUADROS));
const HEROE = { etapa: 0, clase: 'espada', arma: 0, armadura: 0, mano: 'escudo' };

/** Cómo es la noche de cada acto. */
const NOCHES = {
  1: { cielo: ['#070b18', '#18213e', '#4a3140'], lejos: ['#1b2440', '#131a30'], suelo: ['#22362d', '#101c1a'], mata: ['#2d5140', '#1a3329'], senda: ['#6b5238', '#30241a'] },
  2: { cielo: ['#0b0910', '#1d1826', '#3d2530'], lejos: ['#2c2734', '#1b1722'], suelo: ['#33303a', '#17151c'], mata: ['#4a4552', '#2b2833'], senda: ['#6d6470', '#302b34'] },
  3: { cielo: ['#050c1c', '#122c4c', '#48647c'], lejos: ['#1d3a58', '#13283f'], suelo: ['#2b4450', '#12222c'], mata: ['#47707a', '#274650'], senda: ['#74695a', '#332d28'] },
  4: { cielo: ['#0d0508', '#331018', '#80301e'], lejos: ['#36141c', '#210b12'], suelo: ['#38241f', '#170d0d'], mata: ['#5a3228', '#331a17'], senda: ['#7a5238', '#33201a'] },
};

// --- Los lugares de cada paso. (0, 0) es el medio de su base; miden unos 60 de alto. `hecho`: ya pasó. ---
const poste = (c, x, alto) => { viga(c, [x, 2], [x, -alto], 6, M.madera); caja(c, x, -alto, 9, 5, 3, M.hierro); };
const lenios = (c) => { for (const [a, b] of [[[-15, 3], [11, -5]], [[15, 3], [-11, -5]], [[-13, -2], [14, -1]]]) viga(c, a, b, 6, M.leña); };
const VINIETAS = {
  hoguera(c, t, hecho) {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; if (sin(a) < 0.3) penasco(c, cos(a) * 21, sin(a) * 8, 5.5, M.roca, i); }
    lenios(c);
    if (hecho) { fuego(c, 0, -2, 34 + sin(t * 9) * 2.5); fuego(c, -8, 0, 18 + sin(t * 11 + 1) * 2); fuego(c, 9, 0, 16 + sin(t * 8 + 2) * 2); }
    else { brillo(c, 0, -3, 22, '255,110,40', 0.5 + sin(t * 3) * 0.2); for (let i = 0; i < 3; i++) { const k = (t * 0.25 + i / 3) % 1; ovalo(c, sin(i * 3 + t) * 5, -10 - k * 44, 4 + k * 8, 4 + k * 7, `rgba(150,150,165,${0.2 * (1 - k)})`); } }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; if (sin(a) >= 0.3) penasco(c, cos(a) * 21, sin(a) * 8, 5.5, M.roca, i); }
  },
  heroe(c, t, hecho) {
    poste(c, hecho ? 19 : 0, 56);
    if (hecho) { poner(c, -4, 2, 1.2, (k) => pintarHeroe(k, HEROE, 0, 'paso')); for (const [x, y] of [[13, -30], [23, -22]]) for (let i = 0; i < 4; i++) ovalo(c, x + sin(i + t) * 1.5, y + i * 5, 2.2, 3, 'transparent', '#9aa6ae', 1.6); return; }
    poner(c, 0, 2, 1.2, (k) => pintarHeroe(k, HEROE, 0, 'paso'));
    for (const y of [-8, -14, -20]) { linea(c, '#2a1a0c', 5, [-12, y], [12, y - 3]); linea(c, '#c9a368', 3, [-12, y], [12, y - 3]); }
  },
  mascota(c, t) {
    cara(c, [[-25, 4], [-23, -16], [-10, -27], [9, -26], [23, -13], [25, 4]], lineal(c, -20, -26, 20, 4, ...M.roca)); ovalo(c, 0, -4, 15, 13, '#0a0706');
    brillo(c, 2, -8, 32, '255,140,60', 0.55); poner(c, 3, 5, 1.35, (k) => pintarZorro(k, floor(t * 9) % CUADROS, 'sentado'));
  },
  piedra(c, t, hecho) {
    const mitad = (p, x, giro) => { c.save(); c.translate(x, 0); c.rotate(giro); cara(c, p, lineal(c, -14, -50, 14, 0, '#5a5468', '#26222f', '#0c0a10')); c.restore(); };
    if (!hecho) { brillo(c, 0, -26, 48, '255,60,50', 0.4 + sin(t * 2) * 0.14); mitad([[-17, 4], [-14, -30], [-3, -60], [9, -48], [16, -18], [17, 4]], 0, 0); linea(c, '#ff5a4a', 2.4, [0, -54], [5, -36], [-4, -22], [4, -8], [0, 2]); linea(c, '#ff8a70', 1.2, [5, -36], [13, -30]); return; }
    mitad([[-15, 4], [-13, -26], [-4, -34], [-6, -14], [1, 4]], -5, -0.16); mitad([[-6, 4], [-2, -16], [8, -44], [15, -20], [16, 4]], 6, 0.3);
    for (const [x, y] of [[-23, 5], [27, 6], [2, 8]]) penasco(c, x, y, 4, ['#6a6478', '#3a3444', '#1c1824', '#0a080c'], x);
  },
  dragon(c, t) {
    cara(c, [[-34, 5], [-31, -26], [-15, -50], [5, -57], [24, -42], [34, -14], [35, 5]], lineal(c, -28, -52, 28, 5, ...M.roca)); ovalo(c, 1, -10, 24, 28, '#070406');
    c.save(); c.beginPath(); c.rect(-40, -60, 80, 64); c.clip(); brillo(c, 0, -10, 32, '255,120,50', 0.5); poner(c, -2, 3, 0.86, (k) => CRIATURAS.dragon.pintar(k, floor(t * 5) % CUADROS)); c.restore();
    for (const x of [-20, -8, 6, 18]) cara(c, [[x - 4, -34 + Math.abs(x) * 0.25], [x + 4, -34 + Math.abs(x) * 0.25], [x, -21 + Math.abs(x) * 0.2]], M.hueso[1]);
  },
  portal(c, t) {
    brillo(c, 0, -26, 46, '170,100,255', 0.6 + sin(t * 2) * 0.12); ovalo(c, 0, -26, 17, 29, lineal(c, 0, -54, 0, 2, '#f1e0ff', '#a45cff', '#3a1680'));
    c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.strokeStyle = `rgba(255,240,255,${0.65 - i * 0.13})`; c.beginPath(); c.ellipse(0, -26, 4 + i * 4, 8 + i * 6.5, 0, t * 1.6 + i, t * 1.6 + i + 3.6); c.stroke(); }
    for (let i = 0; i <= 8; i++) { const a = PI + (i / 8) * PI; c.save(); c.translate(cos(a) * 21, -28 + sin(a) * 30); c.rotate(a + PI / 2); caja(c, 0, 4, 11, 7, 3, M.piedra); c.restore(); }
    for (const x of [-21, 21]) { caja(c, x, 3, 13, 9, 15, M.piedra); caja(c, x, -13, 11, 8, 13, M.roca); }
  },
  lagrima(c, t) {
    for (const [x, y, k] of [[-19, -20, 0.75], [19, -18, 0.7], [0, -30, 1.15]]) { const yy = y + sin(t * 2 + x) * 3; brillo(c, x, yy, 28 * k, '255,216,110', 0.75); cara(c, [[x, yy - 22 * k], [x + 6 * k, yy - 6 * k], [x + 9 * k, yy + 4 * k], [x + 5 * k, yy + 12 * k], [x - 5 * k, yy + 12 * k], [x - 9 * k, yy + 4 * k], [x - 6 * k, yy - 6 * k]], lineal(c, x - 6, yy - 18, x + 8, yy + 12, '#fffbe0', '#ffd65a', '#c9821c'), '#7a4a10', 1.4); linea(c, '#ffffffc0', 1.6 * k, [x - 4 * k, yy - 3 * k], [x - 5 * k, yy + 4 * k]); }
    for (const x of [-19, 0, 19]) tambor(c, x, 3, 7, 6, M.piedra);
  },
  ella(c, t, hecho) { brillo(c, 0, -34, 56, hecho ? '255,214,120' : '255,70,50', 0.55); if (hecho) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.15; linea(c, '#ffd36b', 2.4, [cos(a) * 25, -34 + sin(a) * 25], [cos(a) * (32 + (i % 2) * 5), -34 + sin(a) * (32 + (i % 2) * 5)]); } ovalo(c, 0, -34, 20, 20, lineal(c, -12, -50, 12, -16, '#fffbe0', '#ffd05a', '#e8872a'), '#a8501a', 1.5); for (const x of [-7, 7]) { c.strokeStyle = '#7a3a10'; c.lineWidth = 2; c.beginPath(); c.arc(x, -36, 4, 0.3, PI - 0.3); c.stroke(); } } else criatura(c, 'ella', t, 1.05); },
  capullo(c, t, hecho) {
    poste(c, -24, 52); poste(c, 24, 52); viga(c, [-31, -52], [31, -52], 7, M.madera);
    for (const [x, l] of [[-11, 40], [11, 34]]) {
      const v = sin(t * 1.3 + x) * 1.6; linea(c, '#e6e0ee', 1.4, [x, -50], [x + v, -l]);
      brillo(c, x + v, -l + 16, 18, hecho ? '255,180,90' : '200,190,230', 0.45); ovalo(c, x + v, -l + 16, 8.5, 16, lineal(c, x - 8, 0, x + 8, 0, '#fbf6ff', '#c3b8d4', '#6d6284'), '#2a2238', 1.2);
      for (let i = 0; i < 4; i++) linea(c, '#6d628499', 1, [x + v - 8, -l + 7 + i * 6], [x + v + 8, -l + 10 + i * 6]);
      if (hecho) { cara(c, [[x + v - 3, -l + 5], [x + v + 4, -l + 12], [x + v - 1, -l + 18], [x + v + 3, -l + 28], [x + v - 4, -l + 22], [x + v - 5, -l + 12]], '#1a1020'); }
    }
  },
  espejo(c, t, hecho) {
    if (hecho) { c.fillStyle = `rgba(255,226,122,${0.3 + sin(t * 4) * 0.07})`; c.beginPath(); c.moveTo(-3, -34); c.lineTo(52, -62); c.lineTo(52, -40); c.lineTo(3, -28); c.fill(); }
    caja(c, 0, 4, 26, 11, 5, M.piedra); viga(c, [0, 0], [0, -14], 6, M.cobre); ovalo(c, 0, -34, 18, 22, lineal(c, -16, -52, 16, -14, ...M.oro), '#3a2408', 1.4);
    ovalo(c, 0, -34, 13.5, 17.5, lineal(c, -12, -50, 12, -18, '#ffffff', '#bfe4f2', '#4a7a96')); linea(c, '#ffffffd0', 3, [-7, -34], [4, -46]); linea(c, '#ffffff90', 2, [-5, -27], [8, -41]); brillo(c, 0, -34, 26, '255,230,150', hecho ? 0.6 : 0.25);
  },
  // Un portón de la cárcel. Cerrado: las dos hojas con sus herrajes y la cerradura que pide fuego. Abierto: las hojas contra los pilares, el fuego del otro lado y las antorchas prendidas.
  porton(c, t, hecho) {
    cara(c, [[-17, 4], [-17, -34], [-10, -46], [0, -50], [10, -46], [17, -34], [17, 4]], hecho ? lineal(c, 0, -50, 0, 4, '#ffe2a1', '#e0661c', '#3a1206') : '#08050c');
    if (hecho) brillo(c, 0, -20, 42, '255,150,60', 0.6 + sin(t * 3) * 0.1);
    for (const l of [-1, 1]) {
      cara(c, hecho ? [[l * 17, 4], [l * 17, -34], [l * 24, -39], [l * 24, 9]] : [[l * 0.8, 4], [l * 0.8, -49.5], [l * 10, -46], [l * 17, -34], [l * 17, 4]], lineal(c, 0, -48, 0, 4, ...M.madera), '#1c1008', 1.2);
      if (!hecho) for (const y of [-8, -27]) { linea(c, '#0a0808', 4.4, [l * 2, y], [l * 16, y]); linea(c, '#8d9aa3', 2.2, [l * 2, y], [l * 16, y]); }
    }
    for (const x of [-24, 24]) { caja(c, x, 4, 13, 9, 22, M.piedra); caja(c, x, -19, 13, 9, 22, M.roca); }
    for (let i = 0; i <= 6; i++) { const a = PI + (i / 6) * PI; c.save(); c.translate(cos(a) * 21, -41 + sin(a) * 15); c.rotate(a + PI / 2); caja(c, 0, 4, 11, 7, 3, M.piedra); c.restore(); }
    if (hecho) for (const x of [-24, 24]) fuego(c, x, -42, 13 + sin(t * 9 + x) * 1.5);
    else { brillo(c, 0, -19, 15, '255,110,40', 0.4 + sin(t * 3) * 0.18); ovalo(c, 0, -19, 3, 4.2, '#ff8a3c', '#2a1408', 1); }
  },
  coloso(c, t) { criatura(c, 'coloso', t * 0.5, 0.86); },
  celda(c, t, hecho) {
    cara(c, [[-29, 5], [-29, -36], [-19, -54], [0, -62], [19, -54], [29, -36], [29, 5]], lineal(c, -26, -58, 26, 4, ...M.piedra)); cara(c, [[-19, 4], [-19, -33], [-11, -46], [0, -50], [11, -46], [19, -33], [19, 4]], '#08050c');
    brillo(c, 0, -22, 30, hecho ? '255,180,90' : '150,70,230', 0.5); if (!hecho) for (const x of [-6, 6]) ovalo(c, x, -26, 3, 1.6 + sin(t * 1.7) * 0.6, '#ff6a4a');
    for (const x of [-13, -6.500, 0, 6.500, 13]) { linea(c, '#0a0808', 4.6, [x, 3], [x, -46 + Math.abs(x) * 0.7]); linea(c, '#8d9aa3', 2.4, [x, 3], [x, -46 + Math.abs(x) * 0.7]); } for (const y of [-12, -30]) { linea(c, '#0a0808', 5, [-18, y], [18, y]); linea(c, '#8d9aa3', 2.6, [-18, y], [18, y]); }
    if (hecho) { caja(c, 0, -12, 13, 5, 11, M.oro); ovalo(c, 0, -16, 1.8, 2.4, '#2a1a08'); }
  },
  noche(c, t, hecho) {
    ovalo(c, 13, -52, 11, 11, lineal(c, 4, -62, 22, -42, '#f6f2ff', '#a9bff0')); ovalo(c, 18, -55, 9.5, 9.5, '#141a30'); brillo(c, 13, -52, 26, '169,191,240', 0.4);
    caja(c, 0, 4, 52, 14, 17, M.piedra); for (const x of [-21, -7, 7, 21]) caja(c, x, -13, 8, 10, 7, M.piedra); caja(c, -17, 2, 15, 12, 36, M.roca); for (const x of [-22, -12]) caja(c, x, -33, 5, 9, 6, M.roca); ovalo(c, -17, -21, 2.6, 4.5, hecho ? '#ffd27a' : '#0a0a10');
    if (hecho) for (const x of [2, 19]) fuego(c, x, -17, 12 + sin(t * 9 + x) * 1.5); else linea(c, '#d8b48a', 1.6, [19, -17], [19, -30]);
  },
};
VINIETAS.llave = VINIETAS.celda;
/** Un mojón con el farol apagado: hay algo, y no se sabe qué. */
function mojon(c) { caja(c, 0, 4, 15, 10, 22, M.roca); caja(c, 0, -17, 19, 12, 4, M.piedra); viga(c, [0, -20], [0, -31], 3, M.hierro); cara(c, [[-6, -31], [6, -31], [5, -43], [-5, -43]], '#14181f', '#59646a', 1.6); cara(c, [[-8, -43], [8, -43], [0, -50]], M.negro[2]); }

// --- El paisaje: se pinta una vez por tamaño y por paso, y después solo se copia. ---
const cajon = document.createElement('canvas');
let guardado = '';
function copiar(c, s, clave, pintar) {
  const k = c.getTransform().a;
  const [w, h] = [ceil(s.ancho * 2 * k), ceil((s.abajo - s.arriba) * k)];
  if (guardado !== `${clave}-${w}-${h}`) {
    guardado = `${clave}-${w}-${h}`;
    Object.assign(cajon, { width: w, height: h });
    const f = cajon.getContext('2d');
    f.setTransform(k, 0, 0, k, w / 2, -s.arriba * k);
    pintar(f);
  }
  c.drawImage(cajon, -s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
}
const loma = (c, s, y, alto, semilla, color, paso = 10) => { c.fillStyle = color; c.beginPath(); c.moveTo(-s.ancho, s.abajo); for (let x = -s.ancho; x <= s.ancho + paso; x += paso) c.lineTo(x, y - Math.abs(sin(x * 0.011 + semilla) * 0.6 + sin(x * 0.027 + semilla * 3) * 0.4) * alto); c.lineTo(s.ancho, s.abajo); c.fill(); };
const pino = (c, x, y, k, [luz, sombra]) => { ovalo(c, x + 2, y + 1, 9 * k, 3 * k, '#00000066'); for (const [a, l] of [[0, 20], [-9, 17], [-18, 12]]) { cara(c, [[x - (l / 2) * k, y + a * k], [x, y + (a - 17) * k], [x + (l / 2) * k, y + a * k]], sombra, 'transparent'); cara(c, [[x - (l / 2) * k, y + a * k], [x, y + (a - 17) * k], [x - 1 * k, y + a * k]], luz, 'transparent'); } };
function cieloYSuelo(c, s, acto, horizonte) {
  const p = NOCHES[acto];
  const alto = s.abajo - s.arriba;
  c.fillStyle = lineal(c, 0, s.arriba, 0, horizonte + 14, ...p.cielo); c.fillRect(-s.ancho, s.arriba, s.ancho * 2, alto);
  for (let i = 0; i < 80; i++) { c.fillStyle = `rgba(255,244,220,${0.15 + azar(i) * 0.55})`; const r = 0.4 + azar(i + 40) * 0.8; c.fillRect((azar(i + 90) - 0.5) * s.ancho * 2, s.arriba + azar(i + 7) ** 1.4 * (horizonte - s.arriba), r * 1.5, r * 1.5); }
  loma(c, s, horizonte + 8, 46, acto * 2.1, p.lejos[0], 16); loma(c, s, horizonte + 14, 26, acto * 5.3, p.lejos[1], 12);
  c.fillStyle = lineal(c, 0, horizonte, 0, s.abajo, ...p.suelo);
  c.beginPath(); c.moveTo(-s.ancho, s.abajo); for (let x = -s.ancho; x <= s.ancho + 14; x += 14) c.lineTo(x, horizonte + 10 + sin(x * 0.018 + acto) * 5); c.lineTo(s.ancho, s.abajo); c.fill();
  for (let i = 0; i < 230; i++) { const [x, y] = [(azar(i + 300) - 0.5) * s.ancho * 2, horizonte + 20 + azar(i + 600) * (s.abajo - horizonte - 20)]; c.globalAlpha = 0.35; if (i % 3) linea(c, p.mata[i % 2], 1.2, [x, y], [x + 1.5, y - 3 - azar(i) * 3]); else ovalo(c, x, y, 7 + azar(i) * 20, 2 + azar(i + 1) * 5, p.suelo[i % 2]); c.globalAlpha = 1; }
}
/** Lo que se ve a lo lejos en cada acto. */
function alFondo(c, acto, x, y) {
  if (acto === 2) for (const dx of [-150, -40, 70, 180]) { caja(c, dx, y + 12, 17, 9, 58, ['#4a4456', '#332e3e', '#221e2b', '#0f0d14']); caja(c, dx, y - 46, 25, 11, 6, ['#554e62', '#3b3547', '#26212f', '#0f0d14']); }
  else if (acto === 3) { cara(c, [[x - 12, y + 12], [x - 7, y - 50], [x + 7, y - 50], [x + 12, y + 12]], lineal(c, x - 10, 0, x + 10, 0, '#8fa6b4', '#3a5266')); brillo(c, x, y - 57, 46, '255,226,150', 0.75); caja(c, x, y - 50, 19, 8, 5, M.piedra); ovalo(c, x, y - 58, 5, 6, '#fff3c0'); }
  else if (acto === 4) { ovalo(c, x, y + 8, 62, 66, '#14070d'); for (const dx of [-17, 17]) { brillo(c, x + dx, y - 26, 17, '207,226,255', 0.6); ovalo(c, x + dx, y - 26, 6, 3, '#e6f0ff'); } }
  else { ovalo(c, x, y - 18, 21, 21, '#1a1220'); c.strokeStyle = '#ff9a5a88'; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y - 18, 21, 0, TAU); c.stroke(); brillo(c, x, y - 18, 58, '255,120,70', 0.3); } // el sol apagado
}

// Los actos que ya tienen su paisaje pintado (src/arte): [cuál, a qué altura de la pintura (de 0 a 1) queda el horizonte del dibujo].
const PINTADOS = { 1: ['mapa-valle', 0.27], 2: ['mapa-carcel', 0.33] };
const paisajes = {};
/** El paisaje pintado de un acto, o nada si no tiene o todavía está llegando. */
function paisaje(acto) {
  if (!PINTADOS[acto]) return null;
  const im = paisajes[acto] ??= Object.assign(new Image(), { src: new URL(`../arte/${PINTADOS[acto][0]}.webp`, import.meta.url).href });
  return im.complete && im.naturalWidth ? im : null;
}
function ponerPaisaje(c, im, acto, s, horizonte) {
  const [alto, h] = [s.abajo - s.arriba, PINTADOS[acto][1]];
  const k = max((s.ancho * 2) / 1600, alto / 900, (horizonte - s.arriba) / (900 * h), (s.abajo - horizonte) / (900 * (1 - h))); // cubre todo y deja el horizonte donde va
  c.drawImage(im, -800 * k, horizonte - 900 * h * k, 1600 * k, 900 * k);
}

/** Por dónde pasa el sendero: los lugares y los puntos entre uno y otro. */
function trazado(n, s) {
  const dos = n > 5;
  const porFila = dos ? ceil(n / 2) : n;
  const d = min((s.ancho * 1.62) / porFila, dos ? 116 : 150);
  const lugar = (i) => { const f = floor(i / porFila); const col = (i % porFila) - (porFila - 1) / 2; return [(f ? -col : col) * d, dos ? (f ? 92 : -34) + sin(i * 2.3) * 5 : 48 + sin(i * 2.3) * 9]; };
  const lugares = Array.from({ length: n }, (_, i) => lugar(i));
  const tramos = lugares.slice(1).map(([bx, by], i) => {
    const [ax, ay] = lugares[i];
    const dobla = dos && i + 1 === porFila;
    return Array.from({ length: 19 }, (_, k) => { const u = k / 18; const e = u * u * (3 - 2 * u); return dobla ? [ax + (bx - ax) * u + sin(u * PI) * min(54, s.ancho - ax - 16), ay + (by - ay) * e] : [ax + (bx - ax) * u, ay + (by - ay) * e + sin(u * PI) * (i % 2 ? 11 : -9)]; });
  });
  return { lugares, tramos, tam: dos ? 0.98 : 1.3, horizonte: dos ? -92 : -48 };
}
const senda = (c, puntos, color, ancho) => { c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (const p of puntos) c.lineTo(...p); c.stroke(); };

/** Una cinta con el nombre, como las de los mapas viejos. */
function cinta(c, que, x, y, s, fuerte) {
  c.font = `700 ${fuerte ? 21 : 15}px 'Grenze Gotisch', serif`; c.textAlign = 'center';
  const [w, h] = [c.measureText(que).width / 2 + (fuerte ? 15 : 8), fuerte ? 13 : 9];
  x = max(-s.ancho + w + 14, min(s.ancho - w - 14, x));
  if (fuerte) {
    for (const l of [-1, 1]) cara(c, [[x + l * (w - 7), y - h + 6], [x + l * (w + 13), y - h + 6], [x + l * (w + 6), y + 5], [x + l * (w + 13), y + h + 5], [x + l * (w - 7), y + h + 5]], '#8a5f30', '#2a1808', 1.2);
    cara(c, [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]], lineal(c, 0, y - h, 0, y + h, '#f8e9c0', '#d9b878'), '#2a1808', 1.4);
    c.fillStyle = '#3a1c0a'; c.fillText(que, x, y + 6.5);
  } else { c.strokeStyle = '#05070ce0'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeText(que, x, y + 5); c.fillStyle = '#f0dcb0'; c.fillText(que, x, y + 5); }
}

/** El camino de un acto (`s.camino`, datos-camino.js). `s.elegido`: el paso que se está leyendo; si hay uno, solo ese lleva nombre. */
export const CAMINO = { sonidos: [[0.5, 'pagina']], pintar(c, t, s) {
  const { pasos, van, acto } = s.camino;
  const { lugares, tramos, tam, horizonte } = trazado(pasos.length, s);
  const p = NOCHES[acto];
  const cuando = (i) => 0.25 + i * 0.24;
  const pintado = paisaje(acto);
  copiar(c, s, `camino-${acto}-${pasos.length}-${!!pintado}`, (f) => {
    if (pintado) ponerPaisaje(f, pintado, acto, s, horizonte);
    else { cieloYSuelo(f, s, acto, horizonte); alFondo(f, acto, acto === 1 ? -s.ancho * 0.62 : s.ancho * 0.5, horizonte); }
    const todo = tramos.flat();
    senda(f, todo.map(([x, y]) => [x, y + 5]), '#00000070', 25); senda(f, todo, p.senda[1], 22); senda(f, todo.map(([x, y]) => [x, y - 1]), p.senda[0], 16);
    for (const dx of [-3.500, 3.500]) senda(f, todo.map(([x, y]) => [x, y + dx]), `${p.senda[1]}80`, 1.6);
    todo.forEach(([x, y], i) => { if (i % 3 === 0) penasco(f, x + (azar(i) - 0.5) * 8, y + (i % 2 ? 11 : -10), 1.8 + azar(i + 5) * 2, M.roca, i); });
    const libre = (x, y) => todo.every(([a, b]) => Math.abs(a - x) > 17 || Math.abs(b - y) > 21) && lugares.every(([a, b]) => Math.abs(a - x) > 45 || b - y > 74 || y - b > 48);
    const matas = pintado ? [] : Array.from({ length: 130 }, (_, i) => [(azar(i + 1000) - 0.5) * s.ancho * 1.98, horizonte + 20 + azar(i + 1200) * (s.abajo - horizonte - 12), i]).filter(([x, y]) => libre(x, y)).sort((a, b) => a[1] - b[1]);
    for (const [x, y, i] of matas) { const k = 0.65 + azar(i) * 0.6 + (y - horizonte) / 500; if (acto === 2 || i % 5 === 0) penasco(f, x, y, 6 * k, M.roca, i); else pino(f, x, y, k, p.mata); }
    const v = f.createRadialGradient(0, 0, s.ancho * 0.5, 0, 0, s.ancho * 1.15); v.addColorStop(0, 'transparent'); v.addColorStop(1, '#020308d8'); f.fillStyle = v; f.fillRect(-s.ancho, s.arriba, s.ancho * 2, s.abajo - s.arriba);
  });
  // Lo andado: la senda tibia, con un farolito en el medio de cada tramo y chispas que la recorren.
  tramos.forEach((v, i) => {
    if (i >= van) return;
    const k = tramo(t, cuando(i), cuando(i + 1)); if (!k) return;
    const va = v.slice(0, max(2, ceil(v.length * k)));
    senda(c, va, 'rgba(255,150,60,.2)', 25); senda(c, va, 'rgba(255,190,100,.38)', 11); senda(c, va, 'rgba(255,232,180,.34)', 3.500);
    if (k > 0.5) { const [x, y] = v[9]; viga(c, [x, y - 9], [x, y - 27], 2.6, M.madera); fuego(c, x, y - 26, 8 + sin(t * 10 + i) * 1.2); }
    if (k === 1) { const [x, y] = v[floor((t * 5 + i * 7) % 19)]; brillo(c, x, y - 2, 11, '255,220,150', 0.9); }
  });
  // Los lugares, de atrás para adelante.
  lugares.map((l, i) => [...l, pasos[i], i]).sort((a, b) => a[1] - b[1]).forEach(([x, y, { que, como, corto }, i]) => {
    const falta = como === 'falta';
    const ahora = como === 'ahora';
    const k = falta ? 1 : tramo(t, cuando(i), cuando(i) + 0.4);
    apoyo(c, x, y + 8, 36 * tam, 13 * tam, 0.6); tambor(c, x, y + 7, 31 * tam, 5, M.roca); tambor(c, x, y + 2, 27 * tam, 3.500, falta ? M.negro : M.piedra);
    if (falta) { c.globalAlpha = 0.8; poner(c, x, y, tam, mojon); c.globalAlpha = 1; return; }
    if (ahora) { // el haz que lo señala
      const h = y - s.arriba; c.fillStyle = lineal(c, 0, s.arriba, 0, y, 'rgba(255,214,130,0)', `rgba(255,214,130,${(0.3 + sin(t * 2.4) * 0.07) * k})`); c.beginPath(); c.moveTo(x - 13, y - h); c.lineTo(x + 13, y - h); c.lineTo(x + 31 * tam, y + 3); c.lineTo(x - 31 * tam, y + 3); c.fill();
      const v = (t * 0.55) % 1; c.strokeStyle = `rgba(255,226,161,${(1 - v) * 0.8 * k})`; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, y + 3, (29 + v * 17) * tam, (11 + v * 7) * tam, 0, 0, TAU); c.stroke();
    } else brillo(c, x, y - 18, 50 * tam, '255,170,90', 0.36 * k);
    c.globalAlpha = k; poner(c, x, y, tam * (0.8 + 0.2 * k), (f) => (VINIETAS[que] ?? VINIETAS.hoguera)(f, t, como === 'hecho')); c.globalAlpha = 1;
  });
  // La niebla, sobre todo lo que falta. A veces algo mira desde adentro.
  lugares.forEach(([x, y], i) => {
    if (pasos[i].como !== 'falta') return;
    for (let j = 0; j < 5; j++) { const a = t * 0.22 + j * 1.3 + i; c.fillStyle = c.createRadialGradient(x + cos(a) * 25, y - 14 + sin(a * 1.3) * 12, 0, x + cos(a) * 25, y - 14 + sin(a * 1.3) * 12, 42 * tam); c.fillStyle.addColorStop(0, 'rgba(70,78,104,.42)'); c.fillStyle.addColorStop(1, 'rgba(40,46,66,0)'); c.beginPath(); c.arc(x + cos(a) * 25, y - 14 + sin(a * 1.3) * 12, 42 * tam, 0, TAU); c.fill(); }
    const mira = max(0, sin(t * 0.7 + i * 2.1)) ** 6; if (mira > 0.05) for (const dx of [-4.500, 4.500]) ovalo(c, x + 14 + dx, y - 8, 2.4, 1.7 * mira, `rgba(255,${i % 2 ? 90 : 190},70,${mira})`);
  });
  // Los nombres van encima de todo.
  lugares.forEach(([x, y], i) => {
    const { como, corto } = pasos[i]; if (como === 'falta' || t < cuando(i)) return;
    if (s.elegido === undefined) cinta(c, corto, x, y + 25 * (tam > 1 ? 1.4 : 1), s, false);
    else if (i === s.elegido) { cinta(c, corto, x, y + 36 * (tam > 1 ? 1.4 : 1), s, true); const a = y - 74 * tam + sin(t * 3) * 3; cara(c, [[x, a + 12], [x - 9, a], [x - 3.500, a + 1], [x - 3.500, a - 9], [x + 3.500, a - 9], [x + 3.500, a + 1], [x + 9, a]], lineal(c, 0, a - 9, 0, a + 12, '#fff3c0', '#ffb040'), '#4a2408', 1.4); }
  });
} };

/** Un lugar de los que se descubren en el mapa, en grande y de noche. `que`: ruina, torre, altar o santuario. */
export const lugarPintado = (que, acto = 1) => ({ pintar(c, t, s) {
  copiar(c, s, `lugar-${que}-${acto}`, (f) => {
    cieloYSuelo(f, s, acto, -20); alFondo(f, acto, -s.ancho * 0.6, -20);
    for (let i = 0; i < 46; i++) { const [x, y] = [(azar(i + 50) - 0.5) * s.ancho * 2, 4 + azar(i + 80) * 130]; if (Math.abs(x) > 112) (acto === 2 || i % 4 === 0 ? penasco(f, x, y, 9, M.roca, i) : pino(f, x, y, 1.2 + y / 90, NOCHES[acto].mata)); }
  });
  const violeta = que === 'altar';
  brillo(c, 0, 30, 150, violeta ? '150,110,255' : '255,160,80', 0.38 + sin(t * 2) * 0.05);
  if (que === 'ruina') poner(c, 0, 62, 3.1, RUINAS_2D[acto === 2 ? 1 : 0]);
  else if (violeta) { poner(c, 0, 62, 3.1, pintarAltar); poner(c, 0, 34 + sin(t * 1.7) * 6, 3, pintarCristal); }
  else s.fotos && poner(c, 0, 74, 2.6, (k) => s.fotos.poner(k, que === 'torre' ? 'flechas' : 'santuario', { nivel: 1 }));
  for (let i = 0; i < 9; i++) { const k = (t * 0.14 + i / 9) % 1; brillo(c, sin(i * 2.4 + t * 0.4) * 78, 90 - k * 170, 5, violeta ? '200,180,255' : '255,205,120', sin(k * PI)); }
} });
