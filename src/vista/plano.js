// Estilo de todo lo que tiene que leerse de un vistazo: masas grandes, tres tonos y contorno del mismo color.
// Cada torre y cada criatura es dueña de un color. (0, 0) es el centro de la casilla; hacia arriba, negativo.

/** Luz, medio, sombra y contorno. */
export const C = {
  verde: ['#93e6a8', '#36a866', '#1b6a45', '#0a2c20'], rojo: ['#ff9f8a', '#db4230', '#8f201c', '#38090b'], celeste: ['#f6feff', '#9fe6fc', '#4aa9d8', '#123f5e'],
  naranja: ['#ffd592', '#f68c27', '#b04d12', '#431a06'], violeta: ['#dcbcff', '#905ce2', '#57309c', '#1f0f42'], arena: ['#ffeda6', '#e2b23b', '#98701a', '#3a2806'],
  rosa: ['#ffc6e5', '#e2579f', '#95286a', '#3a0c2a'], azul: ['#abc7ff', '#4172dc', '#234596', '#0b1a42'], carbon: ['#85909c', '#454f5b', '#272e37', '#0c0f13'],
  crema: ['#fffaf0', '#e9dcc0', '#b09c78', '#3b3120'], oro: ['#fff3bd', '#f2bf4a', '#a8741c', '#402a06'], marron: ['#dda66d', '#a26c3c', '#66401f', '#28170a'],
  gris: ['#e1e7e8', '#9ca6ab', '#616b72', '#20262a'], oxido: ['#ffb88f', '#d06c3e', '#863a1c', '#331106'], turquesa: ['#cffff5', '#41d2bf', '#1b857f', '#083836'],
  acero: ['#dbe8f5', '#8098b5', '#46597a', '#151f33'], musgo: ['#bfdb93', '#7c9b53', '#4a632f', '#1c2a12'], ocre: ['#f4c98a', '#c07f3e', '#77481c', '#2c1807'], noche: ['#a98bd0', '#553680', '#301b50', '#120822'],
  menta: ['#e0fff0', '#7fe3bb', '#3b9c7c', '#0f3a2e'], limon: ['#fffde0', '#f7e94e', '#b8a21c', '#4a3e06'], perla: ['#ffffff', '#ddd8f2', '#a19bc8', '#332f52'], brea: ['#8b7560', '#4c3b2e', '#2c2119', '#0f0a07'],
  bronce: ['#f3d49a', '#b98a45', '#765222', '#2b1c08'], malva: ['#f7c4ff', '#c353e6', '#7b2b9c', '#2c0a3c'], vino: ['#ff8fa3', '#b3214a', '#6e0f30', '#2a0412'], lima: ['#efffa8', '#a8df3a', '#66961a', '#263a06'], coral: ['#ffd0cc', '#ff7a78', '#b8404a', '#451218'],
  oliva: ['#eef0a8', '#a9a544', '#6a6722', '#2a280a'], ciruela: ['#eab4d6', '#96406f', '#5c2145', '#240a1a'], grana: ['#ffb3c0', '#e03058', '#96183a', '#3c0614'],
  indigo: ['#c6caff', '#5b62d8', '#343a96', '#11143f'], plomo: ['#c0cbdc', '#64738f', '#3b4762', '#131a2a'], jade: ['#c8ffe2', '#3fcf8e', '#1d8457', '#083420'],
  fuego: ['#fff0b5', '#ffab3d', '#e0561c', '#5a1a05'], piel: ['#ffe0bd', '#e6bd92', '#b58558', '#4a2c16'],
};
const GROSOR = 2;

/** Rellena una silueta con luz a la izquierda y sombra a la derecha. `x0` y `x1`: de dónde a dónde va. */
function masa(c, T, x0, x1, camino, { sombra = 0.62, luz = 0.2, grosor = GROSOR } = {}) {
  c.save();
  c.beginPath(); camino(); c.fillStyle = T[1]; c.fill(); c.clip();
  const w = x1 - x0;
  c.fillStyle = T[2]; c.beginPath(); c.moveTo(x0 + w * (sombra + 0.1), -200); c.lineTo(400, -200); c.lineTo(400, 200); c.lineTo(x0 + w * (sombra - 0.1), 200); c.fill();
  if (luz) { c.fillStyle = T[0]; c.fillRect(x0 - 9, -200, 9 + w * luz, 400); }
  c.restore();
  c.beginPath(); camino(); borde(c, T[3], grosor);
}
export function borde(c, color, grosor = GROSOR) {
  Object.assign(c, { strokeStyle: color, lineWidth: grosor, lineJoin: 'round', lineCap: 'round' });
  c.stroke();
}
const camino = (c, p) => () => { p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
export function pol(c, T, puntos, opciones) {
  const xs = puntos.map(([x]) => x);
  masa(c, T, Math.min(...xs), Math.max(...xs), camino(c, puntos), opciones);
}
export const cap = (c, T, x, y, ancho, alto, radio = 4, opciones) => masa(c, T, x - ancho / 2, x + ancho / 2, () => c.roundRect(x - ancho / 2, y - alto, ancho, alto, radio), opciones);
export function disco(c, T, x, y, r, tono = 0, aplaste = 0.46) {
  c.beginPath(); c.ellipse(x, y, r, r * aplaste, 0, 0, 7); c.fillStyle = T[tono]; c.fill(); borde(c, T[3]);
}
/** Cilindro: `y` es donde apoya; `arriba`, el radio de la punta. */
export function cil(c, T, x, y, r, alto, arriba = r) {
  masa(c, T, x - Math.max(r, arriba), x + Math.max(r, arriba), () => { c.moveTo(x - arriba, y - alto); c.lineTo(x - r, y); c.ellipse(x, y, r, r * 0.46, 0, Math.PI, 0, true); c.lineTo(x + arriba, y - alto); c.closePath(); });
  disco(c, T, x, y - alto, arriba);
}
export function orbe(c, T, x, y, r, grosor = GROSOR) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = T[2]; c.fill(); c.clip();
  c.beginPath(); c.arc(x - r * 0.22, y - r * 0.22, r * 0.92, 0, 7); c.fillStyle = T[1]; c.fill();
  c.beginPath(); c.arc(x - r * 0.38, y - r * 0.4, r * 0.3, 0, 7); c.fillStyle = T[0]; c.fill(); c.restore();
  c.beginPath(); c.arc(x, y, r, 0, 7); borde(c, T[3], grosor);
}
/** Cristal de dos caras. */
export function cris(c, T, x, y, ancho, alto, inclina = 0) {
  const p = (dx, f) => [x + dx * ancho + inclina * f, y - alto * f];
  const forma = [p(-0.36, 0), p(-0.5, 0.66), p(0, 1), p(0.5, 0.66), p(0.36, 0)];
  c.beginPath(); camino(c, forma)(); c.fillStyle = T[1]; c.fill();
  c.beginPath(); camino(c, [p(-0.36, 0), p(-0.5, 0.66), p(0, 1), p(-0.06, 0.56), p(-0.04, 0)])(); c.fillStyle = T[0]; c.fill();
  c.beginPath(); camino(c, [p(0.36, 0), p(0.5, 0.66), p(0, 1), p(0.2, 0.56), p(0.16, 0)])(); c.fillStyle = T[2]; c.fill();
  c.beginPath(); camino(c, forma)(); borde(c, T[3]);
}
/** Cuerno, garra, pétalo o rama: nace gruesa y termina en punta. */
export function punta(c, T, x, y, dx, dy, grosor, comba = 0) {
  const n = Math.hypot(dx, dy); const [px, py] = [(-dy / n) * grosor, (dx / n) * grosor]; const [mx, my] = [x + dx * 0.5 - dy * comba, y + dy * 0.5 + dx * comba];
  const f = () => { c.moveTo(x - px, y - py); c.quadraticCurveTo(mx - px, my - py, x + dx, y + dy); c.quadraticCurveTo(mx + px, my + py, x + px, y + py); c.closePath(); };
  c.beginPath(); f(); c.fillStyle = T[1]; c.fill(); c.save(); c.clip(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, x + dx, y + dy); c.quadraticCurveTo(mx + px * 3, my + py * 3, x + px * 3, y + py * 3); c.fillStyle = T[2]; c.fill(); c.restore();
  c.beginPath(); f(); borde(c, T[3]);
}
export function barra(c, T, a, b, ancho) {
  for (const [w, color] of [[ancho + 3.6, T[3]], [ancho, T[1]]]) { c.beginPath(); c.moveTo(...a); c.lineTo(...b); Object.assign(c, { strokeStyle: color, lineWidth: w, lineCap: 'round' }); c.stroke(); }
  c.beginPath(); c.moveTo(a[0] - ancho * 0.2, a[1] - ancho * 0.2); c.lineTo(b[0] - ancho * 0.2, b[1] - ancho * 0.2); Object.assign(c, { strokeStyle: T[0], lineWidth: ancho * 0.28 }); c.stroke();
}
export function piso(c, rx, ry, y = 12) {
  c.beginPath(); c.ellipse(1, y, rx, ry, 0, 0, 7); c.fillStyle = 'rgba(3,6,8,0.42)'; c.fill();
}
export function luz(c, x, y, r, rgb, alfa = 0.6) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${alfa})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
