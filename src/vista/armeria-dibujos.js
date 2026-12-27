// Los objetos de la pantalla del héroe, dibujados de a uno con la pluma: ninguno comparte material y forma con el de al lado.
import { mancha } from './materiales.js';
import { Pluma, suave, tono } from './pluma.js';

export const AFUERA = 16; // cuánto se sale el marco de la ventana
const TAU = Math.PI * 2;

/** La pared, de a partes: tablones de distinta madera y, alrededor, un marco armado con lo que había. */
export function* pared(w, h) {
  const p = new Pluma(w, h, 3);
  const { d, c } = p;
  const m = AFUERA;
  const maderas = ['#5a4a3a', '#4d4a42', '#63503b', '#4a4c43', '#574437', '#5c5647', '#4b4038'];
  c.fillStyle = '#17110c'; c.fillRect(m, m, w - m * 2, h - m * 2);
  for (let x = m - 6, k = 0; x < w - m; k++) {
    const ancho = d.entre(84, 158);
    p.madera(p.caja(x + 1, m - 4, ancho - 3, h - m * 2 + 8, { corre: 2, panza: 2 }), maderas[k % maderas.length], { parada: true, nudos: 1 + (k % 2), grietas: k % 3 ? 1 : 2, g: 2.6 });
    for (const y of [m + 46, h - m - 44]) if (d.r() < 0.8) p.clavo(x + ancho * d.entre(0.3, 0.7), y + d.entre(-8, 8), d.entre(3.4, 5));
    x += ancho;
    yield; // para no frenar la partida, se pinta un tablón por vez
  }
  const todo = p.caja(m, m, w - m * 2, h - m * 2, { corre: 0, panza: 0 });
  p.rayado(todo, (a, b) => Math.max(Math.abs(a - 0.5), Math.abs(b - 0.5)) ** 5 * 26, { paso: 9, g: 1.5, alfa: 0.55 });
  // Izquierda: un poste atado con soga. Arriba: una viga tallada. Derecha: un fleje de hierro. Abajo: piedras.
  const piedras = ['#6f7069', '#7b7565', '#5f676a', '#71695c', '#666d5f'];
  for (let x = 0, k = 0; x < w - 8; k++) { const l = Math.min(d.entre(44, 118), w - x); p.piedra(suave(p.caja(x + 2, h - d.entre(31, 36), l - 5, 32, { corre: 2, panza: 3 }).filter((_, i) => i % 2 === 0)), piedras[k % 5]); x += l; }
  for (let i = 0; i < 46; i++) { const x = d.r() ** 1.5 * w; const y = h - d.entre(2, 34); mancha(c, x, y, d.entre(5, 13), d.uno(['#5d6b3d80', '#4b5c3a99', '#7a7d4866']), 0.5); for (let k = 0; k < 3; k++) p.linea(x + k * 3, y, x + k * 3 + d.entre(-3, 3), y - d.entre(4, 10), { g: 1.2, color: d.uno(['#3a4526', '#6f7b45']) }); }
  yield;
  p.madera(p.caja(3, 10, 30, h - 26, { corre: 3, panza: 3, mella: 0.06, hondo: -4 }), '#6b533a', { parada: true, nudos: 2, grietas: 2, g: 3 });
  for (const y of [h * 0.2, h * 0.52, h * 0.79]) for (let i = 0; i < 5; i++) soga(p, [[0, y + i * 8 + d.entre(-1, 1)], [18, y + i * 8 + 4], [37, y + i * 8 + d.entre(-1, 2)]], 7);
  p.hierro(p.caja(w - 33, 16, 28, h - 40, { corre: 2, panza: 2, mella: 0.05, hondo: 4 }), '#57585a', { golpes: 7, g: 3 });
  for (let y = 80; y < h - 60; y += d.entre(84, 132)) p.clavo(w - 19 + d.entre(-3, 3), y, d.entre(4.5, 6));
  p.madera(p.caja(0, 3, w - 2, 32, { corre: 3, panza: 3, mella: 0.05, hondo: 5 }), '#75593c', { nudos: 4, grietas: 3, g: 3 });
  for (let x = 74, k = 0; x < w - 190; x += d.entre(24, 34), k++) { // lo que alguien talló con un cuchillo, para contar los días
    const n = { g: 2.6, punta: 0.1 };
    if (k % 9 === 7) p.contorno(p.ronda(x + 3, 18, 7, 7, 0.1), { g: 2.2, lapiz: false });
    else if (k % 6 === 5) p.linea(x - 116, 23 + d.entre(-2, 2), x - 8, 14 + d.entre(-2, 2), n);
    else p.linea(x + d.entre(-2, 2), 11 + d.entre(-1, 2), x + d.entre(-3, 3), 27 + d.entre(-2, 1), n);
  }
  p.hierro([[0, 2], [86, 0], [94, 14], [80, 30], [46, 32], [36, 44], [31, 84], [16, 97], [2, 88]].map(([x, y]) => [x + 1, y + 1]), '#646360', { golpes: 3, g: 3 });
  p.clavo(18, 18, 8); p.clavo(70, 15, 5); p.clavo(16, 72, 5);
  yield;
  p.hiedra([[w - 210, 12], [w - 150, 24], [w - 96, 12], [w - 44, 26], [w - 16, 70], [w - 24, 130], [w - 12, 196]], 14);
  p.hiedra([[w - 60, 18], [w - 30, 44], [w - 34, 84], [w - 20, 112]], 11);
  return p.grano();
}

export function soga(p, pts, g = 8, color = '#a58a5c') {
  const q = suave(pts, false);
  p.trazo(q, { g: g + 3, punta: 0.8 }); p.trazo(q, { g, color, punta: 0.8 });
  for (let i = 1; i < q.length - 1; i += 1) { const [[a, b], [e, f]] = [q[i], q[i + 1]]; const l = Math.hypot(e - a, f - b) || 1; const [u, v] = [(e - a) / l, (f - b) / l]; for (let t = 0; t < l; t += 5) p.linea(a + u * t - v * g * 0.42, b + v * t + u * g * 0.42, a + u * (t + 4) + v * g * 0.42, b + v * (t + 4) - u * g * 0.42, { g: 1.1, alfa: 0.75 }); }
}

/** El nicho del héroe: sillares cada uno de su tamaño y la hiedra que entró por arriba. */
function nicho(w, h) {
  const p = new Pluma(w, h, 11);
  const { d, c } = p;
  c.fillStyle = '#1d1a17'; c.fillRect(3, 3, w - 6, h - 6);
  const colores = ['#77786f', '#868070', '#69716f', '#7d7466', '#6e7566', '#8a8474'];
  for (let y = 2, fila = 0; y < h - 6; fila++) {
    const alto = Math.min(d.entre(30, 46), h - y - 3);
    for (let x = 2 - (fila % 2) * d.entre(14, 30); x < w - 4;) { const l = d.entre(38, 76); const [a, b] = [Math.max(2, x), Math.min(w - 3, x + l)]; if (b - a > 9) p.piedra(suave(p.caja(a + 1.5, y + 1.5, b - a - 3, alto - 3, { corre: 1.6, panza: 1.6 }).filter((_, i) => i % 2 === 0)), d.uno(colores), { g: 1.8 }); x += l; }
    y += alto;
  }
  const [cx, r] = [w / 2, w * 0.31];
  const cy = r + 30;
  const arco = (k) => [[cx - r * k, h + 9], ...Array.from({ length: 19 }, (_, i) => [cx - Math.cos((i / 18) * Math.PI) * r * k, cy - Math.sin((i / 18) * Math.PI) * r * k]), [cx + r * k, h + 9]];
  const hueco = arco(1);
  p.aguada(hueco, '#352d28', { corre: 0, manchas: 1.6 });
  p.dentro(hueco, () => { mancha(c, cx, h * 0.62, r * 1.25, '#a8875a66', 1.3); for (let y = cy - r, k = 0; y < h; y += 27, k++) for (let x = cx - r - (k % 2) * 24; x < cx + r; x += 49) if (d.r() < 0.7) p.contorno(p.caja(x, y, 46, 24, { corre: 2, panza: 1 }), { g: 1, alfa: 0.4, lapiz: false }); });
  p.rayado(hueco, (a, b) => Math.max(Math.abs(a - 0.5) * 2.1, 1 - b * 1.5) ** 2.4, { paso: 5, g: 1.4, alfa: 0.75 });
  p.rayado(hueco, (a, b) => Math.max(Math.abs(a - 0.5) * 2, 1 - b * 1.7) ** 5, { paso: 6, g: 1.3, alfa: 0.7, angulo: 0.7 });
  for (let i = 0; i < 11; i++) { // las piedras del arco, una más larga que otra
    const [a, b] = [Math.PI + (i / 11) * Math.PI + 0.02, Math.PI + ((i + 1) / 11) * Math.PI - 0.02];
    const [x0, x1] = [r - 2, r + (i === 5 ? 32 : d.entre(19, 26))];
    const q = (t, k) => [cx + Math.cos(t) * k, cy + Math.sin(t) * k];
    p.piedra([q(a, x0), q((a + b) / 2, x0), q(b, x0), q(b, x1), q((a + b) / 2, x1 + 2), q(a, x1)], i === 5 ? '#958c78' : d.uno(colores), { g: 2.3 });
  }
  p.hiedra([[6, 4], [40, 16], [66, 8], [92, 22], [104, 52]], 11); p.hiedra([[4, 20], [14, 62], [6, 108], [18, 150]], 10); p.hiedra([[w - 4, h - 6], [w - 18, h - 46], [w - 7, h - 90]], 9);
  p.polvo(p.caja(0, h - 16, w, 14, { corre: 0, panza: 0 }), 1.5);
  p.contorno(p.caja(3, 3, w - 6, h - 6, { corre: 1, panza: 1 }), { g: 3.4 });
  return p.grano();
}

function estandarte(w, h) {
  const p = new Pluma(w, h, 21);
  const { d } = p;
  const rojo = '#8a3a2f';
  for (const [a, b] of [[4, 1], [w - 4, -1]]) p.tela([[a + b * 4, 17], [a + b * 62, 15], [a + b * 60, h - 4], [a + b * 40, h - 8], [a + b * 34, h - 3], [a + b * 16, h - 7], [a, h - 2], [a + b * 13, h * 0.62]], tono(rojo, -0.4));
  const arriba = Array.from({ length: 14 }, (_, i) => [30 + (i / 13) * (w - 60), 7 + Math.sin((i / 13) * Math.PI) * -3 + d.entre(-1, 1)]);
  const abajo = Array.from({ length: 26 }, (_, i) => [w - 30 - (i / 25) * (w - 60), h - 11 - Math.sin((i / 25) * Math.PI) * 3 + (d.r() < 0.3 ? d.entre(-6, 0) : d.entre(-1, 2))]);
  p.tela([...arriba, ...abajo], rojo, { pliegues: 5, g: 2.6 });
  p.costura([[38, 12], [w / 2, 9], [w - 38, 12]], { cerrado: false, color: '#d3a95c', g: 1.8 });
  p.costura([[38, h - 17], [w / 2, h - 20], [w - 38, h - 17]], { cerrado: false, color: '#d3a95c', g: 1.8 });
  const parche = p.caja(w - 74, 14, 25, 21, { corre: 3 });
  p.tela(parche, '#6d5a3f', { pliegues: 1 }); p.costura(parche, { largo: 5, hueco: 4, g: 1.6 });
  return p.grano();
}

// Ocho escudos, uno por pieza. Van casi blancos: el color lo pone la magia de lo que lleva puesto.
const ESCUDOS = [
  [[4, 6], [27, 2], [50, 6], [49, 32], [41, 47], [27, 57], [13, 47], [5, 32]],
  [[4, 3], [17, 9], [27, 3], [37, 9], [50, 3], [50, 34], [40, 49], [27, 57], [14, 49], [4, 34]],
  [[27, 2], [44, 9], [50, 24], [43, 41], [27, 57], [11, 41], [4, 24], [10, 9]],
  [[6, 4], [48, 4], [52, 18], [48, 40], [51, 53], [27, 57], [3, 53], [6, 40], [2, 18]],
  [[3, 4], [38, 2], [40, 12], [51, 13], [51, 38], [40, 51], [26, 57], [10, 49], [3, 36]],
  Array.from({ length: 16 }, (_, i) => [27 + Math.cos((i / 16) * TAU) * 24.5, 30 + Math.sin((i / 16) * TAU) * 26]),
  [[27, 1], [35, 13], [51, 17], [46, 31], [50, 45], [35, 46], [27, 57], [19, 46], [4, 45], [8, 31], [3, 17], [19, 13]],
  [[4, 9], [15, 3], [27, 7], [40, 2], [51, 8], [47, 26], [51, 42], [34, 48], [27, 57], [18, 48], [3, 42], [7, 26]],
];
function escudo(i) {
  const p = new Pluma(54, 60, 31 + i);
  const f = ESCUDOS[i].map(([x, y]) => [x + p.d.entre(-0.7, 0.7), y + p.d.entre(-0.7, 0.7)]);
  p.aguada(f, '#e3d9c4', { corre: 0.4, manchas: 0.6 });
  const chico = f.map(([x, y]) => [27 + (x - 27) * 0.76, 29 + (y - 29) * 0.76]);
  p.aguada(chico, '#a89c86', { corre: 0.4 });
  p.rayado(f, (a, b) => Math.max(0, a + b - 1.1) * 1.3, { paso: 4, g: 1 });
  p.contorno(chico, { g: 1.2, lapiz: false, alfa: 0.7 });
  if (i % 2) p.grieta(p.d.entre(10, 40), 4, 18, 1.4, 1.8); else p.linea(8, 40, 19, 28, { g: 1.8, punta: 0.05 });
  p.contorno(f, { g: 2.6 });
  for (const k of [0, 3, 6]) { const [x, y] = f[Math.floor((k / 9) * f.length)]; p.contorno(p.ronda(27 + (x - 27) * 0.87, 29 + (y - 29) * 0.87, 1.7), { g: 1, lapiz: false }); }
  return p.grano(0.8);
}

/** Un bolsillo de la mochila: el hueco, y las puntadas con que lo cosieron. */
function bolsillo(i) {
  const p = new Pluma(64, 64, 51 + i);
  const f = p.caja(4, 4, 56, 56, { corre: 2.6, panza: 2.4 });
  p.aguada(f, ['#3b3a2c', '#40392c', '#35392f', '#3f3a31', '#393629'][i % 5], { corre: 0, manchas: 0.8 });
  p.rayado(f, (a, b) => Math.max(1 - b * 2.3, 0.75 - a * 2.4, 0) * 1.1, { paso: 4, g: 1.1, alfa: 0.8, angulo: [-0.9, 0.7, -0.7, 0.9, -1.1][i % 5] });
  if (i === 1) { const q = p.caja(34, 36, 19, 17, { corre: 3 }); p.tela(q, '#6a5a3c', { pliegues: 1, g: 1.4 }); p.costura(q, { largo: 4, hueco: 4, g: 1.3 }); }
  if (i === 3) p.grieta(58, 56, 26, -2.5, 1.6);
  p.contorno(f, { g: 1.8 });
  p.costura(p.caja(1.8, 1.8, 60, 60, { corre: 1.2, panza: 1 }), { largo: 5, hueco: 5, g: 1.3, color: '#a9966a' });
  return p.grano(0.8);
}
/** Lo mismo con algo adentro: un retazo claro que toma el color de la pieza. */
function retazo(i) {
  const p = new Pluma(64, 64, 71 + i);
  const f = p.caja(3.5, 3.5, 57, 57, { corre: 3, panza: 2, mella: 0.12, hondo: 3 });
  p.aguada(f, '#e6dcc6', { corre: 0.4, manchas: 0.8 });
  const g = p.ronda(32, 33, 21, 20, 0.09);
  p.aguada(g, '#a3967f', { corre: 0, borde: 0.3 });
  p.rayado(f, (a, b) => Math.max(0, a * 0.7 + b - 0.95) * 1.5, { paso: 4, angulo: -0.9 + i * 0.13 });
  p.contorno(f, { g: 2.4 });
  return p.grano(0.8);
}
function cerrojo(i) {
  const p = new Pluma(64, 64, 91 + i);
  p.madera(p.caja(3, 3, 58, 58, { corre: 2, panza: 1.5 }), ['#5d4a37', '#514a3e', '#65503a'][i], { parada: i === 1, nudos: 1, grietas: 1 });
  p.hierro(p.caja(1, 25 + i, 62, 11, { corre: 1.6, panza: 1.2 }), '#5a5957', { golpes: 1, g: 1.8 });
  return p.grano(0.8);
}

/** La mochila de verdad: lona verde gastada, ribete de cuero y dos correas con hebilla. */
function bolso(w, h) {
  const p = new Pluma(w, h, 101);
  const { d } = p;
  p.cuero(p.caja(5, 7, w - 10, h - 12, { corre: 4, panza: 4 }), '#6b4630', { g: 3 });
  const lona = p.caja(17, 19, w - 34, h - 35, { corre: 3, panza: 3 });
  p.tela(lona, '#5e6148', { pliegues: 7 });
  p.rayado(lona, (a, b) => Math.max(Math.abs(a - 0.5) * 2, 1 - b * 1.1) ** 7, { paso: 5, g: 1.3 });
  p.costura(p.caja(11, 13, w - 22, h - 24, { corre: 1.5, panza: 1.5 }), { largo: 10, hueco: 7, g: 2.2 });
  for (const x of [w * 0.17, w * 0.8]) {
    p.cuero(p.caja(x, 0, 30, 30, { corre: 2 }), '#4e3122', { g: 2.4 });
    const he = p.caja(x - 5, 9, 40, 15, { corre: 2, panza: 1 });
    p.contorno(he, { g: 6.5, lapiz: false }); p.contorno(he, { g: 3.6, lapiz: false, color: '#a08a58' });
    p.linea(x + 15, 5, x + 16 + d.entre(-2, 2), 27, { g: 4 }); p.linea(x + 15, 6, x + 16, 25, { g: 2, color: '#a08a58' });
  }
  return p.grano();
}

/** La nota clavada, con los bocetos de quien la escribió. */
function nota(w, h) {
  const p = new Pluma(w, h, 111);
  const { d } = p;
  p.papel(p.caja(9, 9, w - 18, h - 18, { corre: 6, panza: 5, mella: 0.1, hondo: 12 }), '#d2bd8f');
  const L = { g: 1.4, color: '#4a331d', alfa: 0.5 };
  const [x, y] = [w - 205, h - 142]; // un casco, a medio dibujar
  const casco = suave([[x + 6, y + 96], [x + 2, y + 50], [x + 22, y + 12], [x + 50, y], [x + 78, y + 12], [x + 98, y + 50], [x + 94, y + 96], [x + 66, y + 110], [x + 34, y + 110]]);
  p.contorno(casco, { g: 1.6, color: '#4a331d', alfa: 0.55 });
  p.rayado(casco, (a) => (a > 0.62 ? 0.8 : 0), { ...L, paso: 5, alfa: 0.35 });
  p.trazo([[x + 50, y - 6], [x + 50, y + 110]], { ...L, g: 2 }); p.trazo(suave([[x + 12, y + 50], [x + 46, y + 58], [x + 47, y + 66], [x + 14, y + 61]]), { ...L, g: 3 }); p.trazo(suave([[x + 88, y + 50], [x + 54, y + 58], [x + 53, y + 66], [x + 86, y + 61]]), { ...L, g: 3 });
  for (let i = 0; i < 4; i++) p.linea(x + 26 + i * 5, y + 78 + i * 3, x + 25 + i * 5, y + 92 + i * 2, { ...L, g: 2.2 });
  p.linea(x - 12, y - 4, x - 12, y + 112, { ...L, g: 1, alfa: 0.45 }); p.linea(x - 17, y - 2, x - 7, y - 4, L); p.linea(x - 17, y + 112, x - 7, y + 110, L);
  const garabato = (a, b, n) => { for (let i = 0; i < n; i++) { const l = d.entre(12, 30); p.trazo(Array.from({ length: 8 }, (_, k) => [a + (k / 7) * l, b + (k % 2 ? -3 : 2) * d.entre(0.4, 1.2)]), { ...L, g: 1.1 }); a += l + 6; } };
  garabato(x + 104, y + 22, 2); p.trazo(suave([[x + 102, y + 22], [x + 92, y + 28], [x + 84, y + 24]], false), L); garabato(x + 106, y + 78, 1);
  const [a, b] = [48, h - 52]; // y una espada, acostada
  p.contorno([[a, b], [a + 150, b - 13], [a + 174, b - 9], [a + 151, b - 2], [a + 1, b + 10]], { g: 1.7, color: '#4a331d', alfa: 0.8 });
  p.trazo([[a + 6, b + 4], [a + 146, b - 7]], { ...L, g: 1.2 }); p.trazo([[a - 3, b - 17], [a + 1, b + 27]], { ...L, g: 5 }); p.trazo([[a - 1, b + 5], [a - 27, b + 8]], { ...L, g: 6 });
  garabato(a + 186, b - 4, 3); garabato(a + 190, b + 10, 2);
  p.contorno(p.ronda(w * 0.56, h - 74, 27, 25, 0.03), { g: 3, color: '#7a4f22', alfa: 0.28 }); // donde apoyó el vaso
  p.trazo([[w * 0.5, 14], [w * 0.502, h - 16]], { g: 1.2, color: '#5a3a1a', alfa: 0.35, temblor: 1.4 });
  p.clavo(27, 26, 6); p.clavo(w - 28, 24, 5.5);
  return p.grano();
}
/** Donde se estudian las piezas: un cuero teñido, estirado con sogas. */
function pellejo(w, h) {
  const p = new Pluma(w, h, 121);
  p.cuero(suave([[13, 11], [w * 0.2, 7], [w * 0.5, 11], [w * 0.8, 6], [w - 12, 12], [w - 6, h * 0.35], [w - 11, h * 0.7], [w - 8, h - 11], [w * 0.7, h - 7], [w * 0.35, h - 12], [11, h - 8], [6, h * 0.6], [11, h * 0.3]]), '#3d4440', { g: 3, hilo: '#a99a74', adentro: p.caja(19, 19, w - 38, h - 37, { corre: 2, panza: 2 }) });
  for (const [x, y] of [[19, 19], [w - 20, 19], [w - 18, h - 19], [18, h - 18]]) p.clavo(x, y, 5.5);
  return p.grano();
}

/** Las seis medidas del héroe: un trapo, una pizarra, una chapa golpeada, un cuero arañado, una tabla y un papel. */
const DATOS = [
  (p, w, h) => { p.tela([[6, 8], [w * 0.4, 5], [w - 7, 9], [w - 5, h * 0.5], [w - 9, h - 9], [w * 0.82, h - 6], [w * 0.76, h - 13], [w * 0.6, h - 5], [w * 0.4, h - 8], [w * 0.33, h - 4], [7, h - 9], [4, h * 0.4]], '#7e3a31', { pliegues: 4 }); const q = p.caja(w - 36, h - 36, 24, 20, { corre: 3 }); p.tela(q, '#5c4a4a', { pliegues: 1, g: 1.5 }); p.costura(q, { largo: 5, hueco: 4, g: 1.5 }); p.clavo(12, 13, 3.5); p.clavo(w - 14, 14, 3.5); },
  (p, w, h) => { p.piedra([[5, 9], [w * 0.3, 5], [w * 0.66, 8], [w - 16, 5], [w - 5, 17], [w - 7, h * 0.6], [w - 4, h - 8], [w * 0.55, h - 4], [w * 0.2, h - 7], [11, h - 5], [4, h - 22], [7, h * 0.5]], '#45586a', { tiza: 9 }); p.grieta(w - 10, 9, 44, 2.2, 2.2); },
  (p, w, h) => { p.hierro([[13, 5], [w - 6, 7], [w - 4, h * 0.36], [w - 12, h * 0.42], [w - 5, h * 0.5], [w - 8, h - 6], [w * 0.5, h - 9], [w * 0.45, h - 5], [6, h - 7], [4, 17]], '#605c57', { golpes: 5 }); p.clavo(15, 15, 3.6); p.clavo(w - 15, h - 15, 3.6); },
  (p, w, h) => { p.cuero(suave([[9, 7], [w * 0.5, 9], [w - 8, 5], [w - 5, h * 0.5], [w - 9, h - 6], [w * 0.5, h - 8], [6, h - 6], [8, h * 0.5]]), '#7d602f', { adentro: p.caja(11, 12, w - 22, h - 23, { corre: 1.5 }) }); for (let i = 0; i < 3; i++) p.trazo(suave([[w - 52 + i * 13, 10], [w - 60 + i * 13, h * 0.45], [w - 74 + i * 13, h - 18]], false), { g: 4, punta: 0.03, alfa: 0.55 }); },
  (p, w, h) => { p.madera([[5, 12], [14, 8], [w - 18, 5], [w - 11, 13], [w - 5, 10], [w - 9, h * 0.4], [w - 4, h * 0.6], [w - 12, h - 7], [w * 0.4, h - 5], [15, h - 8], [10, h - 14], [4, h - 9], [8, h * 0.5]], '#56663f', { nudos: 1, grietas: 2 }); p.hoja(w - 30, 20, 13, 0.6, '#8a8a4a'); p.hoja(w - 31, 20, 11, 2.1, '#6c7a40'); },
  (p, w, h) => { p.papel(p.caja(7, 7, w - 14, h - 14, { corre: 4, panza: 3, mella: 0.2, hondo: 9 }), '#d0b77f'); p.clavo(w / 2, 12, 3.8); },
];
function dato(i) { const p = new Pluma(166, 104, 131 + i); DATOS[i](p, 166, 104); return p.grano(); }

/** Los cinco lugares de poder: cinco carteles que no son hermanos. */
const CARTELES = [
  (p, w, h) => p.madera([[4, 9], [w * 0.4, 6], [w - 20, 8], [w - 5, h * 0.42], [w - 16, h - 9], [w * 0.5, h - 6], [7, h - 8], [11, h * 0.55]], '#6a543b', { nudos: 2, grietas: 1 }),
  (p, w, h) => p.tela([[5, 7], [w * 0.5, 9], [w - 6, 6], [w - 8, h - 10], [w * 0.86, h - 5], [w * 0.8, h - 13], [w * 0.62, h - 6], [w * 0.38, h - 10], [w * 0.3, h - 4], [w * 0.12, h - 9], [6, h - 5]], '#4c5769', { pliegues: 6 }),
  (p, w, h) => p.cuero(suave([[8, 8], [w * 0.5, 6], [w - 9, 9], [w - 4, h * 0.5], [w - 10, h - 7], [w * 0.5, h - 9], [7, h - 6], [4, h * 0.5]]), '#70452f', { adentro: p.caja(12, 13, w - 24, h - 25, { corre: 1.5 }) }),
  (p, w, h) => { p.piedra([[8, 6], [w * 0.35, 9], [w - 30, 5], [w - 6, 14], [w - 9, h * 0.6], [w - 5, h - 9], [w * 0.7, h - 5], [w * 0.25, h - 8], [5, h - 6], [7, h * 0.4]], '#5a635a', { tiza: 8 }); p.hiedra([[w - 4, 10], [w - 30, 13], [w - 48, 26], [w - 40, 46]], 9); },
  (p, w, h) => p.papel(p.caja(7, 7, w - 14, h - 14, { corre: 4, panza: 3, mella: 0.14, hondo: 9 }), '#ccb581'),
];
function cartel(i) { const p = new Pluma(294, 76, 151 + i); CARTELES[i](p, 294, 76); if (i !== 3) p.clavo(281, 15, 3.6); return p.grano(); }

/** Botones: tabla, correa, retazo, chapa y hueso. */
const BOTONES = [
  (p, w, h) => p.madera(p.caja(3, 4, w - 6, h - 8, { corre: 2, panza: 1.5, mella: 0.05, hondo: 4 }), '#67513a', { nudos: 1, grietas: 1 }),
  (p, w, h) => p.cuero([[4, 5], [w - 16, 4], [w - 3, h / 2], [w - 15, h - 4], [3, h - 5]], '#6e4029', { adentro: [[9, 9], [w - 18, 9], [w - 11, h / 2], [w - 18, h - 9], [9, h - 9]] }),
  (p, w, h) => p.tela([[4, 5], [w * 0.5, 4], [w - 5, 5], [w - 3, h - 7], [w * 0.8, h - 3], [w * 0.55, h - 6], [w * 0.3, h - 3], [4, h - 6]], '#5b6048', { pliegues: 3 }),
  (p, w, h) => { p.hierro([[9, 3], [w - 5, 4], [w - 3, h - 9], [w - 10, h - 3], [4, h - 4], [3, 10]], '#54565a', { golpes: 2 }); p.clavo(9, h / 2, 2.6); p.clavo(w - 9, h / 2, 2.6); },
];
function boton(i, w, h) { const p = new Pluma(w, h, 171 + i + w); BOTONES[i](p, w, h); return p.grano(); }
/** El elegido no brilla: está pintado de ocre, a brochazos. */
function pintado(w, h, semilla, grietas = 1) {
  const p = new Pluma(w, h, semilla);
  const f = p.caja(3, 4, w - 6, h - 8, { corre: 2.4, panza: 2 });
  p.madera(f, '#c98a3c', { nudos: grietas, grietas });
  p.dentro(f, () => { for (let i = 0; i < h / 3; i++) p.linea(p.d.entre(-9, w * 0.4), i * 3.4, p.d.entre(w * 0.5, w + 9), i * 3.4 + p.d.entre(-2, 2), { g: 3, color: p.d.uno(['#dca557', '#b8752c']), alfa: 0.35 }); });
  p.contorno(f, { g: 2.4 });
  return p.grano();
}

function canaleta(w, h) { const p = new Pluma(w, h, 191); p.madera(p.caja(2, 2, w - 4, h - 4, { corre: 1.5, panza: 1 }), '#6a5139', { nudos: 0, grietas: 1 }); const f = p.caja(9, 7, w - 18, h - 14, { corre: 1, panza: 0.8 }); p.aguada(f, '#241a13', { corre: 0 }); p.contorno(f, { g: 1.6, lapiz: false }); return p.grano(); }
function cuerda(w, h) { const p = new Pluma(w, h, 201); soga(p, [[w / 2, -4], [w / 2 + 2, h * 0.3], [w / 2 - 2, h * 0.7], [w / 2, h + 4]], 7); return p.grano(); }
function raya(w, h) { const p = new Pluma(w, h, 211); p.trazo([[2, h / 2], [w * 0.5, h / 2 - 1], [w - 4, h / 2 + 1]], { g: 3.4, color: '#c39a58', punta: 0.02, temblor: 1.2 }); p.trazo([[14, h / 2 + 4], [w * 0.62, h / 2 + 3]], { g: 1.4, color: '#c39a58', alfa: 0.6, punta: 0.02 }); return p.grano(); }
function redondel(i) { const p = new Pluma(60, 60, 221 + i); const f = p.ronda(30, 30, 26, 26, 0.05); p.aguada(f, '#ddd2bb', { corre: 0.5 }); const g = p.ronda(30, 30, 20, 20, 0.07); p.aguada(g, '#8f846f', { corre: 0 }); p.rayado(f, (a, b) => Math.max(0, a + b - 1.05) * 1.6, { paso: 4 }); p.contorno(g, { g: 1.2, lapiz: false }); p.contorno(f, { g: 2.4 }); return p.grano(); }
function bandeja(w, h) { const p = new Pluma(w, h, 231); const f = p.caja(3, 3, w - 6, h - 6, { corre: 2, panza: 2 }); p.aguada(f, '#262b28', { corre: 0 }); p.rayado(f, (a, b) => Math.max(0, 0.8 - b * 2.4), { paso: 5 }); p.contorno(f, { g: 1.8, color: '#0f0c09' }); return p.grano(); }

const varios = (nombre, n, hacer) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${nombre}-${i + 1}`, () => hacer(i)]));
/** Cada dibujo, con el tamaño con que se ve en pantalla. */
export const ARMERIA = {
  arco: () => nicho(306, 330), trapo: () => estandarte(344, 58), ...varios('escudo', 8, escudo), ...varios('bolsillo', 5, bolsillo), ...varios('retazo', 4, retazo), ...varios('cerrojo', 3, cerrojo),
  bolso: () => bolso(616, 350), nota: () => nota(612, 292), pellejo: () => pellejo(612, 292), ...varios('dato', 6, dato), ...varios('cartel', 5, cartel),
  ...varios('boton', 4, (i) => boton(i, 124, 38)), ...varios('chico', 4, (i) => boton(i, 66, 38)), ocre: () => pintado(110, 38, 181), grande: () => pintado(220, 48, 182, 0), canaleta: () => canaleta(345, 24), cuerda: () => cuerda(16, 480), raya: () => raya(320, 14), ...varios('redondel', 3, redondel), bandeja: () => bandeja(180, 80),
};
