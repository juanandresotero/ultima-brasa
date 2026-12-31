// Los dibujos del libro de la historia. Mismo trato que tutorial-escenas.js: { pintar(c, t, s) }, con (0, 0) en el centro.
// Un dibujo se pide por su clave: una escena de acá o del tutorial, o una pintura de src/arte: 'arte:nombre', 'lugar:cual' o 'quien:cual'.
import { pintarZorro } from './criaturas.js';
import { llamaViva, resplandor } from './comienzo.js';
import { pintarAparato, pintarFaro, PIEZAS } from './faro.js';
import { bruma, carcel, cielo, noche, piso, vivaz } from './escena-fondos.js';
import { ahora, azar, cristal, luz } from './escena-piezas.js';
import { orbe } from './plano.js';
import { chispear, construccion, criatura, cuadro, ESCENAS as TUTORIAL, heroe, ojos, oscuridad, poner, suelo, tramo } from './tutorial-escenas.js';

const TAU = Math.PI * 2;
const { sin, cos, PI } = Math;

function estrellas(c, s, t, alfa = 1) {
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(226,234,255,${alfa * (0.25 + azar(i + 7) * 0.6) * (0.7 + sin(t * 1.4 + i) * 0.3)})`; c.beginPath(); c.arc((azar(i) - 0.5) * s.ancho * 2, s.arriba + azar(i + 90) * (20 - s.arriba), 0.7 + azar(i + 30) * 1.1, 0, TAU); c.fill(); }
}
/** Un arco con su reja. `sube`: 0 cerrada y 1 levantada. `atras()` pinta lo que hay del otro lado. */
function porton(c, x, y, w, h, sube, atras) {
  const boca = () => { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h + w / 2); c.arc(x, y - h + w / 2, w / 2, PI, 0); c.lineTo(x + w / 2, y); c.closePath(); };
  boca(); c.fillStyle = '#030207'; c.fill(); c.strokeStyle = '#4a4558'; c.lineWidth = 13; c.stroke(); c.strokeStyle = '#2a2634'; c.lineWidth = 3; c.stroke();
  c.save(); boca(); c.clip(); atras?.();
  const hasta = y - sube * h;
  for (const [ancho, color] of [[9, '#08070c'], [5.5, '#5c5a6c'], [1.6, '#9a98ab']]) {
    c.strokeStyle = color; c.lineWidth = ancho; c.beginPath();
    for (let i = -3; i <= 3; i++) { c.moveTo(x + (i * w) / 7, y - h); c.lineTo(x + (i * w) / 7, hasta); }
    for (const k of [0.16, 0.5, 0.84]) { c.moveTo(x - w / 2, hasta - h * k); c.lineTo(x + w / 2, hasta - h * k); }
    c.stroke();
  }
  c.restore();
}
/** Gente común, de lejos: abrigada, con capucha y un farolito en la mano. */
function gente(c, x, y, tam, color = '#141826', lado = 1) {
  const paso = sin(ahora() * 1.7 + x) * 0.03;
  c.save(); c.translate(x, y); c.scale(tam * lado, tam); c.transform(1, 0, paso, 1, 0, 0);
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(0, 1, 11, 3, 0, 0, TAU); c.fill();
  const manto = () => { c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(-8, -14, -4.5, -22); c.lineTo(5, -22); c.quadraticCurveTo(8, -13, 9.5, 0); c.lineTo(5, -1.5); c.lineTo(1, 0.5); c.lineTo(-4, -1.5); c.closePath(); };
  manto(); c.fillStyle = color; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(-10, -24, 8, 26); c.fillStyle = 'rgba(255,200,130,.22)'; c.fillRect(4, -24, 6, 26); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -20); c.lineTo(1.5, 0); c.stroke(); c.restore();
  c.strokeStyle = '#07060b'; c.lineWidth = 1.2; c.lineJoin = 'round'; manto(); c.stroke();
  c.fillStyle = color; c.beginPath(); c.moveTo(-6.5, -21); c.quadraticCurveTo(-8, -34, 0, -34); c.quadraticCurveTo(7, -33, 6.5, -21); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#d9a877'; c.beginPath(); c.ellipse(2.6, -26.500, 3.1, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#1a1010'; c.beginPath(); c.arc(4, -27, 0.8, 0, TAU); c.fill();
  c.strokeStyle = color; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(3, -17); c.lineTo(10, -14); c.stroke();
  c.restore();
}
const brasa = (c, x, y, r, t) => { luz(c, x, y, r * 7 * (1 + sin(t * 3) * 0.06), '255,150,60', 0.75); orbe(c, ['#fff3c0', '#ffb347', '#e0561c', '#8a2a10'], x, y, r); luz(c, x, y, r * 2.4, '255,240,190', 0.7); };
const zorro = (c, x, y, t, pose, como) => poner(c, x, y, (k) => pintarZorro(k, cuadro(t, 12), pose), { tam: 1.7, ...como });

const PROPIAS = {
  presa(c, t, s) {
    carcel(c, s);
    porton(c, 0, 82, 190, 196, 0, () => { luz(c, 0, -20, 130, '140,60,200', 0.35 + sin(t) * 0.1); criatura(c, 'eterna', 4, 78, t * 0.25, { tam: 2.7 }); });
    for (const l of [-1, 1]) { construccion(c, s, 'hoguera', l * 156, 84, { tam: 1.05 }); luz(c, l * 156, 60, 150, '255,140,50', 0.4); }
    luz(c, 0, -20, 90 + sin(t * 2) * 12, '255,70,60', 0.2);
  },
  // Quien cuida una hoguera de la cárcel tiene la cara de alguien que ya quedó libre: es un recuerdo, violeta y a medio borrar.
  recuerdo(c, t, s) {
    carcel(c, s);
    construccion(c, s, 'hoguera', -6, 88, { tam: 1.1 }); luz(c, -6, 62, 170, '255,140,50', 0.45); chispear(c, -6, 60, t, 90);
    criatura(c, 'lenador', 132, 80, t * 0.3, { tam: 2.6, lado: -1, alfa: 0.45 + sin(t * 0.9) * 0.15 });
    luz(c, 132, 30, 130, '157,134,255', 0.34 + sin(t * 1.3) * 0.06);
    heroe(c, -150, 82, t, { tam: 2, camina: false }); luz(c, -150, 56, 90, '255,160,70', 0.4);
  },
  voces(c, t, s) {
    noche(c, s, '#170e26', '#05040a'); piso(c, s, 80, '#0c0814');
    const muda = 0.5 + sin(t * 0.8) * 0.5; // por momentos parece Ella, y por momentos se ve quién es
    luz(c, 120, -10, 170, '150,90,240', 0.35);
    criatura(c, 'eterna', 120, 72, t * 0.25, { tam: 2.8, alfa: 0.25 + muda * 0.75 }); criatura(c, 'ella', 120, 66, t * 0.25, { tam: 2.5, alfa: Math.max(0.01, 0.8 - muda) });
    for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1; c.strokeStyle = `rgba(200,170,255,${sin(k * PI) * 0.6})`; c.lineWidth = 3; c.beginPath(); c.arc(96, -34, 26 + k * 190, PI * 0.84, PI * 1.12); c.stroke(); }
    heroe(c, -160, 82, t, { tam: 2, camina: false }); luz(c, -160, 56, 90, '255,160,70', 0.45);
  },
  aparato(c, t, s) {
    carcel(c, s);
    criatura(c, 'coloso', 150, 74, t * 0.2, { tam: 2.1 });
    poner(c, -70, 50, pintarAparato, { tam: 2.9 });
    PIEZAS.forEach((pieza, i) => { const k = tramo(t, 0.8 + i * 0.8, 2 + i * 0.8); const a = -PI / 2 + ((i - 1) * PI) / 2.6; const [x, y] = [-70 + cos(a) * (130 - 62 * k), 26 + sin(a) * (130 - 62 * k)]; luz(c, x, y, 44, '255,210,120', 0.6); poner(c, x, y + sin(t * 2 + i) * 3, pieza, { tam: 1.5 }); });
    oscuridad(c, s, [[-70, 20, 170], [150, 20, 90]], 0.8);
  },
  mano(c, t, s) {
    noche(c, s, '#0d1430', '#04050c'); piso(c, s, 84, '#080a14');
    const busca = sin(t * 0.7) * 34; const base = 150 + busca;
    const dedo = (...p) => { for (const [mas, color] of [[7, 'rgba(143,180,255,.55)'], [0, '#0c1230']]) { c.strokeStyle = color; c.lineWidth = p[0] + mas; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(base + p[1], p[2]); for (let i = 3; i < p.length; i += 2) c.lineTo(base + p[i], p[i + 1]); c.stroke(); }
      if (p.length < 7) return; // la luz de arriba, los nudillos y la uña
      const w = p[0]; const [ux, uy] = [base + p.at(-2), p.at(-1)];
      for (const [corre, ancho, color] of [[0.16, 0.5, 'rgba(38,54,120,.55)'], [0.28, 0.16, 'rgba(120,156,250,.5)']]) { c.strokeStyle = color; c.lineWidth = w * ancho; c.beginPath(); c.moveTo(base + p[1], p[2] - w * corre); for (let i = 3; i < p.length; i += 2) c.lineTo(base + p[i], p[i + 1] - w * corre); c.stroke(); }
      c.strokeStyle = 'rgba(143,180,255,.55)'; c.lineWidth = 1.6; for (const k of [-3, 2]) { c.beginPath(); c.arc(base + p[3] + k * 1.6, p[4], w * 0.34, PI * 0.75, PI * 1.35); c.stroke(); }
      c.fillStyle = 'rgba(190,212,255,.8)'; c.beginPath(); c.ellipse(ux - w * 0.18, uy - w * 0.05, w * 0.24, w * 0.17, 0.4, 0, TAU); c.fill(); };
    luz(c, base, -20, 220, '90,130,255', 0.25);
    dedo(110, 260, -70, 120, -30, 40, 0); const m = sin(t * 1.3) * 7;
    dedo(33, 20, -38, -60, -74, -126, -24 + m); dedo(35, 10, -12, -84, -30, -150, 22 + m); dedo(34, 14, 14, -76, 14, -138, 56 - m); dedo(29, 30, 38, -46, 50, -98, 80 - m); dedo(34, 70, -48, 6, -104, -40, -92);
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(214,226,255,${0.2 + azar(i) * 0.5})`; c.beginPath(); c.arc(base + 20 + azar(i + 3) * 150, -50 + azar(i + 8) * 90, 1.1, 0, TAU); c.fill(); }
    construccion(c, s, 'farol', -150, 82, { tam: 1.5 }); luz(c, -150, 40, 120 + sin(t * 5) * 6, '255,160,70', 0.7);
  },
  sellada(c, t, s) {
    carcel(c, s); const cae = 1 - tramo(t, 0.8, 1.4);
    porton(c, -96, 82, 160, 182, cae * 0.8, () => { luz(c, -96, 0, 100, '140,60,200', 0.3); ojos(c, -96, -18, t, { tam: 8, color: '255,84,58' }); });
    const n = tramo(t, 1.8, 3); luz(c, 110, -90, 190, '255,214,130', 0.5 * n);
    heroe(c, 60, 78, t, { tam: 2.1, camina: false });
    PIEZAS.forEach((pieza, i) => { const x = 128 + i * 46; luz(c, x, 40, 46, '255,210,120', 0.7 * n); poner(c, x + sin(t * 31 + i * 2) * 1.6 * n, 46 - n * 14 + sin(t * 2 + i) * 4, pieza, { tam: 1.5 }); });
  },
  solo(c, t, s) {
    noche(c, s, '#04060f', '#02030a'); piso(c, s, 88, '#05070f');
    luz(c, 0, 0, 260, '70,100,210', 0.2); criatura(c, 'dueno', 0, 74, t * 0.2, { tam: 3 });
    brasa(c, 0, 84, 8 + sin(t * 2) * 0.6, t); chispear(c, 0, 78, t, 50);
    for (let i = 0; i < 6; i++) { const k = (t * 0.2 + i / 6) % 1; c.fillStyle = `rgba(190,210,255,${sin(k * PI) * 0.14})`; c.beginPath(); c.arc(34 + k * 70, -64 - k * 20 + sin(i) * 8, 7 + k * 15, 0, TAU); c.fill(); } // el aliento: hace frío
  },
  robo(c, t, s) {
    noche(c, s, '#060918', '#03040a'); piso(c, s, 78, '#070a14');
    c.save(); c.translate(170, 66); c.rotate(0.95); criatura(c, 'dueno', 0, 0, 0, { tam: 2.5 }); c.restore(); // duerme
    luz(c, 170, 20, 170, '80,110,220', 0.2);
    const x = 96 - tramo(t, 0.4, 8) * (s.ancho + 40);
    for (const [d, y, tam] of [[34, 90, 1.5], [66, 84, 1.3], [-34, 92, 1.6]]) gente(c, x + d + 30, y + Math.abs(sin(t * 6 + d)) * -4, tam, '#28304a', -1);
    gente(c, x, 88 - Math.abs(sin(t * 6)) * 4, 1.8, '#4c3026', -1); brasa(c, x - 17, 60 - Math.abs(sin(t * 6)) * 4, 6, t); chispear(c, x - 10, 56, t, 40);
  },
  vivo(c, t, s) {
    suelo(c, s); construccion(c, s, 'hoguera', 60, 50, { tam: 2 }); 
    heroe(c, -100, 62, t, { tam: 2.3, camina: false });
    oscuridad(c, s, [[60, 20, 190], [-100, 40, 120]]);
    for (let i = 0; i < 12; i++) { // el fuego recuerda, y lo devuelve
      const k = (t * 0.16 + i / 12) % 1; const x = 60 - 160 * k; const y = -30 + 60 * k - sin(k * PI) * (80 + (i % 3) * 18); const color = ['255,190,90', '120,220,255', '190,150,255'][i % 3];
      luz(c, x, y, 26 * sin(k * PI), color, 0.8); c.fillStyle = `rgba(255,255,255,${sin(k * PI)})`; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill();
    }
    luz(c, -100, 34, 80, '120,220,255', 0.3 + sin(t * 2) * 0.1);
  },
  misma(c, t, s) {
    cielo(c, s, '#120d1a', '#06050b'); bruma(c, s, 40, '150,110,190', 0.1); estrellas(c, s, t, 0.35);
    for (let i = 0; i < 40; i++) { const a = azar(i) * TAU + t * (0.05 + azar(i + 5) * 0.06); const d = 70 + azar(i + 9) * 190; luz(c, cos(a) * d, 20 + sin(a) * d * 0.42, 5 + azar(i) * 5, '255,170,90', 0.55); } // todo gira alrededor de la brasa
    const lados = [[-190, 26, 'cristal'], [0, -92, 'meteoro'], [190, 26, 'ki']];
    lados.forEach(([x, y, que], i) => {
      c.strokeStyle = `rgba(255,170,80,${0.4 + sin(t * 2 + i) * 0.2})`; c.lineWidth = 3; c.setLineDash([4, 9]); c.lineDashOffset = -t * 22; c.beginPath(); c.moveTo(0, 30); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
      if (que === 'cristal') { luz(c, x, y, 120, '110,227,225', 0.6); cristal(c, x, y + 10, 1.9); }
      else if (que === 'meteoro') { luz(c, x, y, 130, '200,140,255', 0.6); orbe(c, ['#8d7a9c', '#54435f', '#2b2034', '#120c18'], x, y, 24); c.strokeStyle = '#ff9a4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 14, y - 6); c.lineTo(x - 2, y + 3); c.lineTo(x + 3, y - 10); c.moveTo(x - 2, y + 3); c.lineTo(x + 10, y + 13); c.stroke(); }
      else { luz(c, x, y, 140, '90,200,255', 0.7); orbe(c, ['#ffffff', '#9fe6ff', '#4aa9e0', '#1d4f7a'], x, y, 20 + sin(t * 3) * 1.5); }
    });
    brasa(c, 0, 30, 22, t); chispear(c, 0, 14, t, 90);
  },
  miran(c, t, s) {
    noche(c, s, '#0d1428', '#05060c'); estrellas(c, s, t, 0.3); piso(c, s, 80, '#090c16');
    const [x, y] = [0, -72];
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const m of [0, PI]) for (const w of [0.17, 0.11, 0.05]) { const a = t * 0.4 + m; const g = c.createRadialGradient(x, y, 6, x, y, 330); c.globalAlpha = 0.5; g.addColorStop(0, 'rgba(255,226,150,.55)'); g.addColorStop(0.4, 'rgba(255,214,130,.2)'); g.addColorStop(1, 'rgba(255,200,110,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a - w) * 600, y + sin(a - w) * 210); c.lineTo(x + cos(a + w) * 600, y + sin(a + w) * 210); c.fill(); }
    c.restore();
    poner(c, 0, 62, pintarFaro, { tam: 2.3 });
    for (let i = 0; i < 8; i++) { const l = i % 2 ? 1 : -1; const gx = l * (86 + i * 27); const gy = 94 - (i % 3) * 8; gente(c, gx, gy, 1.5, ['#3a3150', '#4c2f2c', '#2d4038', '#44392a'][i % 4], -l); const fx = gx - l * 16; luz(c, fx, gy - 19, 40, '255,180,90', 0.6); c.fillStyle = '#2a1a10'; c.fillRect(fx - 3.5, gy - 25, 7, 10); c.fillStyle = '#ffd98f'; c.fillRect(fx - 2.2, gy - 23, 4.4, 6.5); const k = (t * 0.4 + i * 0.13) % 1; c.fillStyle = `rgba(255,210,130,${sin(k * PI)})`; c.beginPath(); c.arc(gx + (x - gx) * k, gy - 30 + (y - gy + 30) * k, 2.4, 0, TAU); c.fill(); }
  },
  sombra(c, t, s) {
    noche(c, s, '#0c1330', '#04050c'); estrellas(c, s, t, 0.35); piso(c, s, 84, '#080b17');
    criatura(c, 'eterna', -128, 76, t * 0.2, { tam: 3, alfa: 0.62 }); // detrás de él, lo que encerraron
    c.fillStyle = 'rgba(10,6,20,.75)'; c.beginPath(); c.moveTo(118, 84); c.lineTo(-70, 78); c.lineTo(-180, 92); c.lineTo(84, 98); c.fill();
    luz(c, 110, -10, 180, '90,130,255', 0.25); criatura(c, 'dueno', 110, 74, t * 0.25, { tam: 2.8 });
  },
  reparto(c, t, s) {
    const n = tramo(t, 2.4, 5);
    noche(c, s, '#101a3c', '#070912'); estrellas(c, s, t, n); piso(c, s, 82, '#0a0e1a');
    criatura(c, 'dueno', 116, 84, t * 0.2, { tam: 2.5 }); heroe(c, -120, 78, t, { tam: 2.1, camina: false }); zorro(c, -176, 88, t, 'sentado', { tam: 1.5 });
    const k = tramo(t, 1, 2.4);
    luz(c, 0, 40, 190, '255,150,60', 0.3 + 0.1 * n); brasa(c, -62 * k, 50, 15 - 5 * k, t); if (k) brasa(c, 62 * k, 50, 15 - 5 * k, t + 1);
    chispear(c, -62 * k, 40, t, 80); chispear(c, 62 * k, 40, t + 3, 80);
  },
};

// Lo que flota delante de cada pintura. Antes todas tenían brasas subiendo, y en una mañana de sol, bajo la lluvia o en la niebla no iban:
// cada una lleva lo que hay en su aire. Las que no figuran acá tienen fuego en la escena, y llevan brasas.
const AIRE = { carta: 'polen', atado: 'lluvia', apagado: 'ceniza', aguante: 'niebla', despierta: 'niebla', cartas: 'polvo', otrolado: 'polvo', llavera: 'polvo', portal: 'frio', lagrimas: 'oro', eterna: 'sombra', capullos: 'polvo', reliquia: 'sombra', 'quien-tejedora': 'polvo', 'quien-coloso': 'polvo', 'lugar-ruina': 'polvo', 'lugar-altar': 'violeta' };
const mota = (c, x, y, r, rgb, alfa) => { c.fillStyle = `rgba(${rgb},${Math.max(0, alfa)})`; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); };
/** Motas que suben desde abajo y se apagan: de fuego, de frío o de sombra. */
const suben = (rgb, cuantas, paso, fuerza) => (c, t, s) => {
  for (let i = 0; i < cuantas; i++) { const v = (t * (paso + (i % 5) * paso * 0.2) + i * 0.618) % 1; mota(c, (azar(i) - 0.5) * s.ancho * 2 + sin(t + i) * 14, s.abajo - v * 280, 1 + (i % 3) * 0.7, rgb(i), sin(v * PI) * fuerza); }
};
const FLOTA = {
  brasas: suben((i) => `255,${150 + (i % 4) * 22},70`, 20, 0.06, 0.85),
  frio: suben((i) => `${150 + (i % 3) * 20},${205 + (i % 2) * 20},255`, 16, 0.04, 0.7),
  sombra: suben(() => '128,82,200', 16, 0.03, 0.55),
  violeta: suben((i) => `${170 + (i % 3) * 20},140,255`, 18, 0.03, 0.75),
  // Pelusa al sol: cruza despacio, casi sin subir.
  polen(c, t, s) { for (let i = 0; i < 16; i++) mota(c, (((azar(i) + t * (0.012 + (i % 4) * 0.004)) % 1) - 0.5) * s.ancho * 2, s.arriba + azar(i + 50) * (s.abajo - s.arriba) + sin(t * 0.6 + i) * 10, 1.1 + (i % 3) * 0.5, '255,250,222', 0.24 + 0.2 * sin(t * 0.9 + i * 2)); },
  lluvia(c, t, s) {
    c.strokeStyle = 'rgba(190,205,232,.32)'; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 46; i++) { const k = (t * (1.5 + (i % 5) * 0.25) + azar(i)) % 1; const [x, y] = [(azar(i + 9) - 0.5) * s.ancho * 2.4 - k * 40, s.arriba - 10 + k * (s.abajo - s.arriba) * 1.1]; c.moveTo(x, y); c.lineTo(x - 5, y + 16); }
    c.stroke();
  },
  // Lo que cae de un sol que se apagó: copos grises, lentos.
  ceniza(c, t, s) { for (let i = 0; i < 22; i++) { const k = (t * (0.035 + (i % 5) * 0.008) + azar(i)) % 1; mota(c, (azar(i + 3) - 0.5) * s.ancho * 2 + sin(t * 0.7 + i) * 18, s.arriba + k * (s.abajo - s.arriba), 1 + (i % 3) * 0.6, '176,170,164', sin(k * PI) * 0.6); } },
  // Polvo quieto en un lugar cerrado: apenas se mueve y se lo ve cuando le da la luz.
  polvo(c, t, s) { for (let i = 0; i < 14; i++) mota(c, (azar(i) - 0.5) * s.ancho * 2 + sin(t * 0.25 + i * 1.7) * 26, s.arriba + azar(i + 20) * (s.abajo - s.arriba) + Math.cos(t * 0.2 + i) * 16, 1 + (i % 2) * 0.6, '255,226,182', 0.1 + 0.16 * (0.5 + 0.5 * sin(t * 0.8 + i * 3))); },
  niebla(c, t, s) {
    for (let i = 0; i < 5; i++) {
      const ancho = s.ancho * (0.8 + i * 0.14);
      const x = (((i * 0.37 + t * (0.01 + i * 0.004)) % 1.6) - 0.8) * s.ancho * 2;
      c.save(); c.translate(x, s.arriba + (s.abajo - s.arriba) * (0.3 + i * 0.14)); c.scale(1, 0.24);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, ancho); g.addColorStop(0, 'rgba(196,206,228,.11)'); g.addColorStop(1, 'rgba(196,206,228,0)');
      c.fillStyle = g; c.fillRect(-ancho, -ancho, ancho * 2, ancho * 2); c.restore();
    }
  },
  // Destellos de sol: titilan en su lugar y suben apenas.
  oro(c, t, s) { for (let i = 0; i < 14; i++) { const k = (t * 0.02 + azar(i)) % 1; mota(c, (azar(i + 7) - 0.5) * s.ancho * 2, s.abajo - k * (s.abajo - s.arriba), 1.2 + (i % 3) * 0.6, '255,228,150', sin(k * PI) * (0.35 + 0.35 * sin(t * 2.3 + i * 4))); } },
};

// Las pinturas llegaron apagadas: acá se les prende la luz. Medidas de 1600 x 900 con el cero en el medio. `luces`: [x, y, radio, color, fuerza]; `llamas`: [x, y, tamaño];
// `cerca`: [x, y, aumento] de lo que se quiere ver. Los que cuidaban un fuego tienen un hueco en el pecho, y ahí les late la brasa.
const brasaEn = (x, y, r = 1) => [[x, y, 74 * r, '255,150,60', 0.95], [x, y, 260 * r, '255,110,40', 0.34]];
const VIVA = {
  dueno: { luces: [[-112, 145, 300, '255,140,50', 0.5], [130, -308, 90, '170,200,255', 0.5]], llamas: [[-112, 142, 46]] },
  reliquia: { luces: [[0, 10, 240, '140,90,255', 0.5], [-190, -20, 150, '255,200,110', 0.3], [190, -20, 150, '255,200,110', 0.3]] },
  'lugar-ruina': { luces: [[174, 128, 190, '255,214,140', 0.5], [-90, 50, 150, '255,170,80', 0.3]] },
  'lugar-torre': { luces: [[90, -260, 230, '255,170,80', 0.4], [10, 40, 170, '255,140,50', 0.35]] },
  'lugar-altar': { luces: [[0, -200, 300, '160,110,255', 0.6], [0, -200, 110, '225,200,255', 0.6]] },
  'lugar-santuario': { luces: [[0, 30, 420, '255,150,60', 0.55]], llamas: [[0, 42, 92]] },
};
const RETRATOS = {
  zorro: { arte: 'quien-ascua', luces: [[190, 270, 300, '255,130,40', 0.4], [130, -40, 170, '255,140,50', 0.35]] },
  lenador: { arte: 'quien-lenador', luces: brasaEn(8, 88) },
  campanera: { arte: 'quien-campanera', luces: brasaEn(8, 88) },
  farolero: { arte: 'quien-farolero', luces: brasaEn(0, 88, 0.85) },
  yunque: { arte: 'quien-mellizos', luces: [...brasaEn(-146, 20, 0.9), ...brasaEn(164, 40, 0.75)] },
  dragon: { arte: 'quien-dragon', luces: brasaEn(4, 60) },
  primero: { arte: 'quien-cuidador', luces: brasaEn(26, 262, 1.1) },
  ella: { arte: 'ella', cerca: [300, 90, 2.1], luces: [[250, 55, 170, '255,200,110', 0.4]] },
  llavera: { arte: 'llavera', cerca: [-280, -110, 1.35], luces: [] },
  tejedora: { arte: 'quien-tejedora', luces: [[0, 200, 100, '255,80,50', 0.95], [0, 200, 300, '255,50,40', 0.34], [-8, -95, 70, '255,90,80', 0.5]] },
  coloso: { arte: 'quien-coloso', luces: [[-56, -212, 44, '255,120,50', 0.95], [52, -212, 44, '255,120,50', 0.95], [0, -200, 260, '255,110,40', 0.2]] },
  eterna: { arte: 'eterna', cerca: [160, -140, 1.6], luces: [[600, -190, 380, '140,90,255', 0.25]] },
  dueno: { arte: 'dueno', cerca: [170, -190, 1.6], luces: VIVA.dueno.luces, llamas: VIVA.dueno.llamas },
};
/** El retrato grande de alguien. El héroe sigue dibujado: se lo ve con lo que lleva puesto. */
export const retrato = (quien, traje) => (RETRATOS[quien] ? lamina(`quien:${quien}`) : { pintar(c, t, s) {
  noche(c, s, '#241a22', '#0a080d'); piso(c, s, 84, '#120d12');
  luz(c, 0, -10, 190, '255,150,70', 0.3 + sin(t * 1.6) * 0.04);
  heroe(c, 0, 66, t, { tam: 4.4, camina: false, ...(traje && { d: traje }) });
  chispear(c, -110, 90, t, 150); chispear(c, 110, 90, t + 5, 150);
} });

const laminas = new Map();
function lamina(clave) {
  if (laminas.has(clave)) return laminas.get(clave);
  const [clase, cual] = clave.split(':');
  const nombre = clase === 'quien' ? RETRATOS[cual].arte : clase === 'lugar' ? `lugar-${cual}` : cual;
  const { cerca: [cx, cy, z] = [0, 0, 1], luces = [], llamas = [] } = clase === 'quien' ? RETRATOS[cual] : VIVA[nombre] ?? {};
  const imagen = Object.assign(new Image(), { src: new URL(`../arte/${nombre}.webp`, import.meta.url).href });
  const escena = { pintar(c, t, s) {
    cielo(c, s, '#07080e', '#030407');
    if (!(imagen.complete && imagen.naturalWidth)) return; // todavía está llegando
    const k = Math.max((s.ancho * 2) / 1600, (s.abajo - s.arriba) / 900) * z * (1.02 + (1 - Math.cos(t * 0.16)) * 0.035);
    const [ax, ay] = [800 - s.ancho / k, 450 - (s.abajo - s.arriba) / 2 / k]; // hasta dónde se puede correr sin que asome el borde
    c.save();
    c.translate(0, (s.arriba + s.abajo) / 2); c.scale(k, k); c.translate(-Math.max(-ax, Math.min(ax, cx)), -Math.max(-ay, Math.min(ay, cy)));
    c.drawImage(imagen, -800, -450, 1600, 900);
    luces.forEach(([x, y, r, rgb, fuerza], i) => resplandor(c, x, y, r * (1 + sin(t * 1.3 + i) * 0.07), rgb, fuerza * (0.86 + sin(t * 2.1 + i) * 0.1 + sin(t * 7.3 + i * 2) * 0.04)));
    llamas.forEach((l, i) => llamaViva(c, l, t, i));
    c.restore();
    FLOTA[AIRE[nombre] ?? 'brasas'](c, t, s);
  } };
  laminas.set(clave, escena);
  return escena;
}
const DE_CARCEL = ['presa', 'recuerdo', 'aparato', 'sellada'];
const VIVAS = Object.fromEntries(Object.entries(PROPIAS).map(([clave, pintar]) => [clave, vivaz({ pintar }, clave === 'vivo' ? 'bosque' : DE_CARCEL.includes(clave) ? 'carcel' : clave === 'misma' ? null : 'llano')]));
/** La escena de una clave. */
export function escenaDe(clave) {
  if (clave.includes(':')) return lamina(clave);
  return VIVAS[clave] ?? TUTORIAL[clave];
}

// Lo que alguien dibujó al lado de cada carta, a tinta. Van sobre 100 x 100.
const TINTA = {
  vela: 'M40 88h20M44 88V48h12v40M50 48v-6M50 42q-9-9 0-24q9 15 0 24M28 30l-7-4M72 30l7-4M50 10V4',
  ojos: 'M8 34q14-14 28 0q-14 13-28 0M64 34q14-14 28 0q-14 13-28 0M22 31v6M78 31v6M20 62l8 30M36 58l8 32M52 58l7 32M68 60l6 30',
  hacha: 'M28 92L62 24M34 94L68 27M56 22q14-16 30-8q-10 12-4 30q-16-4-22-14zM14 92h34M12 80h14M16 70h10',
  mapa: 'M10 22l26-8 28 8 26-8v64l-26 8-28-8-26 8zM36 14v64M64 22v64M22 40l6 6M28 40l-6 6M50 58q-6-7 0-14q6 7 0 14M76 52l6 6M82 52l-6 6',
  manos: 'M16 92q-6-28 2-42l4-26q4-4 6 0l1 22l3-30q4-4 6 0v30l5-26q5-3 6 1l-3 34q8-10 12-6q-4 26-22 43M70 90q-4-20 4-34l3-18q3-2 4 0l1 16l4-22q4-2 5 1l-1 24l5-14',
  puerta: 'M24 92V30q26-26 52 0v62zM50 18v74M24 54h52M12 60h76v10H12zM40 48v4M60 48v4',
  casa: 'M16 90V46l34-30 34 30v44zM8 50l42-38 42 38M42 90V66h16v24M24 54q6-6 12 0q-6 6-12 0M64 54q6-6 12 0q-6 6-12 0M44 38q6-6 12 0q-6 6-12 0',
  sello: 'M12 24h76v54H12zM12 24l38 32 38-32M12 78l26-32M88 78L62 46M50 50a10 10 0 1 0 .1 0M46 60l4 4 6-8',
  hoguera: 'M18 88l62-14M20 74l62 14M50 72q-26-12-8-38q2 12 8 12q-4-22 12-34q-2 16 10 28q10 22-22 32M50 72q-9-8 0-20q9 12 0 20',
  lista: 'M22 10h56v82H22zM32 26h36M32 38h36M32 50h30M32 62h36M32 74h24M28 24l44 4M28 37l42 3M28 50l38 2',
  carta: 'M20 12h52l10 12v66H20zM72 12v12h10M30 34h40M30 46h40M30 58h30M30 70h14M56 82q6-14 10-2t12-4',
  luna: 'M62 10a30 30 0 1 0 14 40a24 24 0 0 1-14-40M18 78q32 22 64 0l-6-12H24zM28 66v-8M72 66v-8M20 22l3 3M84 20l3 3',
  campana: 'M50 10v8M24 74q8-8 8-26q0-28 18-30q18 2 18 30q0 18 8 26zM42 76q8 14 16 0M54 20l-8 18 10 8-8 26M14 40q-6 10 0 20M86 40q6 10 0 20',
  dormida: 'M12 44q38 34 76 0M20 54l-8 10M34 62l-5 12M50 65v13M66 62l5 12M80 54l8 10M50 14v14M24 18l8 12M76 18l-8 12',
  zorro: 'M22 30l6-20 16 14h12l16-14 6 20q2 20-28 40Q20 50 22 30M38 38v5M62 38v5M46 60h8l-4 6zM34 74h32v18H34zM34 74l16 11 16-11',
  brasa: 'M20 62q30 40 60 0zM14 62h72M50 58q-16-8-5-26q2 9 6 8q-2-14 7-20q0 12 7 18q6 14-15 20M30 30q-4-6 0-12M72 26q4-6 0-12',
  torre: 'M36 92l4-24h20l4 24zM30 60l14-7 18 5M42 48l3-22h12l2 18zM66 40l10 6M22 34l12-4M42 16h18l-9-10zM51 16v8M18 20l12 2M72 14l12-3',
  reja: 'M18 92V40q32-44 64 0v52M30 92V26M42 92V19M54 92V18M66 92V24M18 48h64M18 72h64M40 58q10-10 20 0q-10 9-20 0',
  voz: 'M14 60q-2-36 24-38q24 2 20 26l6 10-7 3v12q-12 4-16 0v12M66 30q10 12 0 26M76 22q16 20 0 42M86 14q22 28 0 58M36 42v4',
  sombra: 'M34 92V60q-4-20 8-22q12 2 8 22v32M42 36a7 7 0 1 0-.1-13a7 7 0 0 0 .1 13M50 92l34-8q8-34-4-50q-14-8-20 10l-2 20M54 80l28-10M58 66l24-14M62 52l18-14',
};
const DE_CARTA = [
  ['vela', 'ojos', 'hacha', 'mapa', 'manos', 'puerta', 'casa', 'sello', 'hoguera', 'lista', 'carta', 'luna', 'campana', 'dormida', 'zorro', 'sello', 'brasa', 'torre', 'hoguera'],
  ['puerta', 'lista', 'voz', 'reja', 'hoguera', 'manos', 'sombra', 'lista'],
];
/** El dibujo a tinta de una carta. `donde`: 0 las ruinas, 1 la cárcel. */
export const tinta = (donde, i) => `<svg viewBox="0 0 100 100" aria-hidden="true">${['aguada', 'sombra', 'trazo'].map((capa) => `<path class="${capa}" d="${TINTA[DE_CARTA[donde][i] ?? 'carta']}"/>`).join('')}</svg>`;
