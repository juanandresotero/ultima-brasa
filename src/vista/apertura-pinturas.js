// El decorado de la apertura: lo que se pinta una sola vez. Todo dibujado en el momento, sin imágenes.
// Las medidas están en unidades del dibujo: 1600 x 900, con el cero en el medio de la pantalla y la y hacia abajo.
const TAU = Math.PI * 2;
export const BRASA = { x: 0, y: 188 };
export const SOL = { x: 0, y: -140, r: 275 };
const BASE = 308; // donde se apoya el fuerte
export const HEROE = { x: -452, y: 343, tam: 1.3 };
const SOMBRA = '#020306';
const FONDO = 9000; // bien abajo de cualquier pantalla: hasta ahí se rellena cada capa

export const sorteo = (s) => () => ((s = Math.imul(s, 48271) & 0x7fffffff) / 0x7fffffff);
export const entre = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const loma = (x) => BASE + 170 * entre((Math.abs(x) - 285) / 560) ** 2;
export const suelo = (x) => 374 - 62 * entre((Math.abs(x) - 260) / 600);

// Las torres: [x, ancho, alto, con aguja, a qué altura tiene ventanas].
const TORRES = [[-262, 54, 118, false, [30]], [262, 54, 110, false, [28]], [-148, 44, 172, true, [30, 66]], [152, 46, 186, true, [28, 74]]];
const ANTORCHAS = [22, 62, 118].map((baja, i) => ({ y: BASE + baja, x: 18 + baja * 0.44, alto: 14 + i * 5 }));
const FAROLES = [-690, -540, -400, 400, 540, 690];

/** Las luces del fuerte, que se prenden una por una cuando les llega la de la brasa. */
export const FAROS = [
  { tipo: 'porton', x: 0, y: BASE - 14, tam: 5 },
  { tipo: 'ventana', x: 0, y: BASE - 50, tam: 4 },
  ...TORRES.flatMap(([x, , alto, , ventanas]) => ventanas.map((baja) => ({ tipo: 'ventana', x, y: BASE - alto + baja, tam: 5 }))),
  ...ANTORCHAS.flatMap(({ x, y, alto }, i) => [-1, 1].map((lado) => ({ tipo: 'farol', x: lado * x, y: y - alto, tam: 3 + i }))),
  ...FAROLES.map((x) => ({ tipo: 'farol', x, y: loma(x) - 27, tam: 4 })),
].map((l, i) => ({ ...l, demora: 0.3 + Math.hypot(l.x - BRASA.x, l.y - BRASA.y) / 430, ritmo: 3 + (i * 7 % 5), fase: i * 1.9 }));

export function pintarCielo(c, a, b) {
  const n = sorteo(3);
  const cielo = c.createLinearGradient(0, -b, 0, 230);
  cielo.addColorStop(0, '#04060c');
  cielo.addColorStop(0.5, '#0b111d');
  cielo.addColorStop(0.84, '#1c1a27');
  cielo.addColorStop(1, '#30252c');
  c.fillStyle = cielo;
  c.fillRect(-a, -b, a * 2, b * 2);
  // Jirones de nube, apenas más claros que el cielo.
  for (let i = 0; i < 16; i++) {
    const [x, y, r] = [(n() - 0.5) * 2 * a, -b + n() * (b + 120), 90 + n() * 190];
    c.save();
    c.translate(x, y);
    c.scale(3.4, 1);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(86,78,112,${0.05 + n() * 0.07})`);
    g.addColorStop(1, 'rgba(86,78,112,0)');
    c.fillStyle = g;
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
  }
  for (let i = 0; i < 190; i++) {
    c.fillStyle = `rgba(196,208,232,${0.12 + n() * 0.5})`;
    c.beginPath();
    c.arc((n() - 0.5) * 2 * a, -b + n() ** 1.4 * (b + 140), 0.45 + n() * 0.9, 0, TAU);
    c.fill();
  }
  // La luz de la brasa sobre el cielo. El sol va delante, así que queda negro contra ella.
  c.globalCompositeOperation = 'lighter';
  const luz = c.createRadialGradient(BRASA.x, BRASA.y, 0, BRASA.x, BRASA.y, 680);
  luz.addColorStop(0, 'rgba(255,150,62,0.42)');
  luz.addColorStop(0.3, 'rgba(255,140,60,0.17)');
  luz.addColorStop(1, 'rgba(255,140,60,0)');
  c.fillStyle = luz;
  c.fillRect(BRASA.x - 680, BRASA.y - 680, 1360, 1360);
}

/** El sol muerto: un disco negro, agrietado desde el borde. */
export function pintarDisco(c) {
  const n = sorteo(17);
  const { r } = SOL;
  const fondo = c.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
  fondo.addColorStop(0, '#0b0a0e');
  fondo.addColorStop(1, '#040406');
  c.fillStyle = fondo;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 8; i++) {
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.beginPath(); c.ellipse((n() - 0.5) * r * 1.5, (n() - 0.5) * r * 1.5, r * (0.12 + n() * 0.25), r * (0.07 + n() * 0.14), n() * 3, 0, TAU); c.fill();
  }
  c.lineCap = 'round';
  const grieta = (x, y, rumbo, pasos, ancho, fuerza) => {
    c.strokeStyle = `rgba(222,98,44,${fuerza})`;
    c.lineWidth = ancho;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < pasos; k++) {
      rumbo += (n() - 0.5) * 1.3;
      x += Math.cos(rumbo) * r * 0.045; y += Math.sin(rumbo) * r * 0.045;
      c.lineTo(x, y);
      if (k === 3 && pasos > 5 && n() < 0.6) { c.stroke(); grieta(x, y, rumbo + (n() < 0.5 ? 0.9 : -0.9), 4, ancho * 0.6, fuerza * 0.7); c.strokeStyle = `rgba(222,98,44,${fuerza})`; c.lineWidth = ancho; c.beginPath(); c.moveTo(x, y); }
    }
    c.stroke();
  };
  for (let i = 0; i < 19; i++) {
    const a = n() * TAU;
    grieta(Math.cos(a) * r, Math.sin(a) * r, a + Math.PI, 5 + Math.floor(n() * 6), 0.8 + n() * 1.5, 0.14 + n() * 0.2);
  }
  // El borde, por dentro, todavía quema un poco.
  const limbo = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r);
  limbo.addColorStop(0, 'rgba(255,120,50,0)');
  limbo.addColorStop(1, 'rgba(255,120,50,0.2)');
  c.fillStyle = limbo;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}

/** Los rayos de la corona: lenguas finas que salen del borde. Con `halo`, además el resplandor que rodea al disco. */
export function pintarRayos(c, semilla, halo) {
  const n = sorteo(semilla);
  const { r } = SOL;
  c.globalCompositeOperation = 'lighter';
  if (halo) {
    const g = c.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 1.8);
    g.addColorStop(0, 'rgba(232,124,66,0.5)');
    g.addColorStop(0.3, 'rgba(160,70,58,0.2)');
    g.addColorStop(1, 'rgba(110,50,60,0)');
    c.fillStyle = g;
    c.fillRect(-r * 1.8, -r * 1.8, r * 3.6, r * 3.6);
  }
  for (let i = 0; i < 120; i++) {
    const [a, largo, ancho, fuerza] = [n() * TAU, r * (0.1 + n() ** 2.2 * 0.95), r * (0.012 + n() * 0.05), 0.05 + n() * 0.14];
    c.save();
    c.rotate(a);
    const g = c.createLinearGradient(r * 0.97, 0, r * 0.97 + largo, 0);
    g.addColorStop(0, `rgba(255,150,92,${fuerza})`);
    g.addColorStop(1, 'rgba(190,64,60,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(r * 0.97, -ancho); c.lineTo(r * 0.97 + largo, 0); c.lineTo(r * 0.97, ancho); c.fill();
    c.restore();
  }
}

/** Las sierras del fondo, cada vez más oscuras hacia adelante, y unas ruinas entre medio. */
export function pintarLejos(c, a) {
  const n = sorteo(21);
  const sierra = ({ base, alto, paso, arriba, abajo, valle, f }) => {
    const g = c.createLinearGradient(0, base - alto, 0, base + 90);
    g.addColorStop(0, arriba);
    g.addColorStop(1, abajo);
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-a, FONDO);
    for (let x = -a; x <= a + paso; x += paso) {
      const k = valle ? 0.35 + 0.65 * entre(Math.abs(x) / 620) : 1; // en el medio baja: deja ver el sol entero
      c.lineTo(x, base - k * alto * (0.5 * (0.5 + 0.5 * Math.sin(x * 0.0057 + f)) + 0.32 * (0.5 + 0.5 * Math.sin(x * 0.019 + f * 2.3)) + 0.18 * n()));
    }
    c.lineTo(a + paso, FONDO); c.fill();
  };
  sierra({ base: 185, alto: 170, paso: 30, arriba: '#1b2132', abajo: '#2e2834', valle: true, f: 1.3 });
  // Lo que quedó de antes: una torre partida y un acueducto caído.
  c.fillStyle = '#141928';
  c.beginPath(); c.moveTo(-578, 300); c.lineTo(-578, 132); c.lineTo(-570, 118); c.lineTo(-563, 128); c.lineTo(-556, 104); c.lineTo(-549, 122); c.lineTo(-545, 300); c.fill();
  c.fillRect(498, 142, 124, 8);
  for (const x of [500, 538, 576, 612, 668]) c.fillRect(x, x > 620 ? 170 : 142, 10, 160);
  sierra({ base: 240, alto: 110, paso: 22, arriba: '#131827', abajo: '#231f2a', valle: true, f: 4.1 });
  sierra({ base: 292, alto: 62, paso: 16, arriba: '#0c1019', abajo: '#16141c', f: 0.4 });
}

/** La loma y el fuerte: muralla, cuatro torres y, en el medio, las garras que sostienen la brasa. */
export function pintarFuerte(c, a) {
  const n = sorteo(5);
  c.fillStyle = '#07090f';
  c.beginPath(); c.moveTo(-a, FONDO);
  for (let x = -a; x <= a + 12; x += 12) c.lineTo(x, loma(x) + (Math.abs(x) > 300 ? n() * 3 : 0));
  c.lineTo(a + 12, FONDO); c.fill();

  // El camino que baja del portón, con sus escalones.
  const camino = c.createLinearGradient(0, BASE, 0, BASE + 150);
  camino.addColorStop(0, '#1d1e25');
  camino.addColorStop(1, '#0a0c11');
  c.fillStyle = camino;
  c.save();
  c.beginPath(); c.moveTo(-12, BASE); c.lineTo(12, BASE); c.lineTo(87, BASE + 170); c.lineTo(-87, BASE + 170); c.fill();
  c.clip();
  c.fillStyle = '#05070b';
  for (let i = 1, y = BASE + 8; y < BASE + 170; i++, y += 5 + i * 2.2) c.fillRect(-90, y, 180, 1.2 + i * 0.25);
  c.restore();
  c.fillStyle = '#080a10';
  for (const { x, y, alto } of ANTORCHAS) for (const lado of [-1, 1]) c.fillRect(lado * x - 1, y - alto, 2, alto + 2);
  for (const x of FAROLES) { c.fillRect(x - 1, loma(x) - 27, 2, 30); c.fillRect(x - 4, loma(x) - 31, 8, 2); }

  c.fillStyle = '#0a0d14';
  c.fillRect(-262, BASE - 56, 524, 60);
  for (let x = -262; x < 255; x += 21) c.fillRect(x, BASE - 66, 13, 11);
  const filo = c.createLinearGradient(-262, 0, 262, 0);
  filo.addColorStop(0, 'rgba(255,150,60,0)');
  filo.addColorStop(0.5, 'rgba(255,150,60,0.45)');
  filo.addColorStop(1, 'rgba(255,150,60,0)');
  c.fillStyle = filo;
  c.fillRect(-262, BASE - 56, 524, 1.6);

  for (const [x, ancho, alto, aguja] of TORRES) {
    const [izq, arriba, alero] = [x - ancho / 2, BASE - alto, ancho * 0.62];
    const punta = arriba - 9 - ancho * 1.5;
    c.fillStyle = '#0b0e15';
    c.fillRect(izq, arriba, ancho, alto + 4);
    c.fillRect(x - alero, arriba - 9, alero * 2, 11);
    if (aguja) {
      c.beginPath(); c.moveTo(x - alero, arriba - 9); c.lineTo(x, punta); c.lineTo(x + alero, arriba - 9); c.fill();
      c.fillRect(x - 0.8, punta - 24, 1.6, 26);
      c.beginPath(); c.moveTo(x, punta - 24); c.lineTo(x - 17, punta - 19); c.lineTo(x, punta - 13); c.fill(); // el banderín, al viento
    } else for (const lado of [-1, 0, 1]) c.fillRect(x + lado * ancho * 0.46 - ancho * 0.13, arriba - 19, ancho * 0.26, 11);
    // El lado que mira a la brasa queda encendido.
    c.fillStyle = c.strokeStyle = 'rgba(255,150,60,0.36)';
    c.fillRect(x < 0 ? izq + ancho - 1.8 : izq, arriba, 1.8, alto);
    if (aguja) { c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, punta); c.lineTo(x - Math.sign(x) * alero, arriba - 9); c.stroke(); }
  }

  // La torre del medio.
  const { y } = BRASA;
  c.fillStyle = '#090c12';
  c.beginPath(); c.moveTo(-54, BASE + 4); c.lineTo(-30, y + 46); c.lineTo(30, y + 46); c.lineTo(54, BASE + 4); c.fill();
  c.fillRect(-42, y + 38, 84, 9);
  for (const l of [-1, 1]) {
    c.beginPath(); c.moveTo(l * 42, y + 39); c.quadraticCurveTo(l * 54, y + 12, l * 37, y - 14); c.quadraticCurveTo(l * 40, y + 14, l * 27, y + 39); c.fill();
    c.strokeStyle = 'rgba(255,160,70,0.6)';
    c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(l * 37, y - 14); c.quadraticCurveTo(l * 40, y + 14, l * 27, y + 39); c.stroke();
  }
  c.beginPath(); c.moveTo(-28, y + 39); c.quadraticCurveTo(0, y + 24, 28, y + 39); c.fill();
  c.fillStyle = '#04050a';
  c.beginPath(); c.moveTo(-16, BASE + 4); c.lineTo(-16, BASE - 22); c.arc(0, BASE - 22, 16, Math.PI, 0); c.lineTo(16, BASE + 4); c.fill();
}

function pino(c, x, y, alto) {
  const ancho = alto * 0.16;
  c.beginPath();
  c.moveTo(x, y - alto);
  for (let k = 1; k <= 5; k++) { c.lineTo(x + ancho * k * 0.5, y - alto + (alto * k) / 5.4); c.lineTo(x + ancho * k * 0.26, y - alto + (alto * k) / 5.4 - alto * 0.02); }
  for (let k = 5; k >= 1; k--) { c.lineTo(x - ancho * k * 0.26, y - alto + (alto * k) / 5.4 - alto * 0.02); c.lineTo(x - ancho * k * 0.5, y - alto + (alto * k) / 5.4); }
  c.fill();
  c.fillRect(x - alto * 0.012 - 1, y - alto * 0.12, alto * 0.024 + 2, alto * 0.14);
}

/** Un árbol seco: tronco y ramas que se abren. */
export function seco(c, n, x, y, alto) {
  const rama = (x, y, rumbo, largo, ancho, nivel) => {
    const [hastaX, hastaY] = [x + Math.cos(rumbo) * largo, y + Math.sin(rumbo) * largo];
    c.lineWidth = ancho;
    c.beginPath(); c.moveTo(x, y); c.lineTo(hastaX, hastaY); c.stroke();
    if (!nivel) return;
    rama(hastaX, hastaY, rumbo - 0.3 - n() * 0.5, largo * 0.68, ancho * 0.62, nivel - 1);
    rama(hastaX, hastaY, rumbo + 0.3 + n() * 0.5, largo * 0.66, ancho * 0.6, nivel - 1);
  };
  rama(x, y, -Math.PI / 2 + (n() - 0.5) * 0.24, alto * 0.4, alto * 0.045 + 1, 4);
}

/** El héroe y su mascota, de espaldas, mirando la única luz que queda. */
export function pintarHeroe(c, { x, y, tam, solo } = HEROE) {
  c.save();
  c.translate(x, y);
  c.scale(tam, tam);
  c.fillStyle = c.strokeStyle = SOMBRA;
  c.lineCap = 'round';
  if (!solo) { c.beginPath(); c.moveTo(-100, 46); c.lineTo(-60, 9); c.lineTo(-30, 0); c.lineTo(54, 0); c.lineTo(72, 11); c.lineTo(118, 46); c.fill(); } // la roca
  c.beginPath(); // el cuerpo, envuelto en la capa, y la capucha
  c.moveTo(-12, 1); c.quadraticCurveTo(-17, -40, -10, -66); c.lineTo(-5, -73);
  c.quadraticCurveTo(-9, -88, 1, -93); c.quadraticCurveTo(10, -89, 7, -73);
  c.lineTo(11, -66); c.quadraticCurveTo(17, -40, 13, 1); c.fill();
  c.beginPath(); c.moveTo(-11, -54); c.quadraticCurveTo(-34, -32, -46, -9); c.quadraticCurveTo(-31, -15, -25, 1); c.lineTo(-10, 1); c.fill(); // la capa al viento
  c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(13, -96); c.quadraticCurveTo(31, -52, 16, -6); c.stroke(); // el arco
  c.lineWidth = 0.7;
  c.beginPath(); c.moveTo(13, -96); c.lineTo(16, -6); c.stroke();
  // La mascota, sentada al lado.
  c.beginPath(); c.ellipse(40, -9, 7, 10, 0.1, 0, TAU); c.fill();
  c.beginPath(); c.arc(44, -22, 5.6, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(40, -25); c.lineTo(40.5, -34); c.lineTo(44.5, -27); c.moveTo(45, -27); c.lineTo(48.5, -34); c.lineTo(49.5, -24); c.fill();
  c.beginPath(); c.moveTo(48, -24); c.lineTo(54.5, -20.5); c.lineTo(48.5, -18.5); c.fill();
  c.beginPath(); c.moveTo(35, -1); c.quadraticCurveTo(22, -3, 24, -17); c.quadraticCurveTo(30, -9, 37, -8); c.fill();
  // El filo de luz del lado de la brasa.
  c.strokeStyle = 'rgba(255,160,80,0.62)';
  c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(7, -73); c.quadraticCurveTo(10, -89, 3, -92.5); c.moveTo(11, -66); c.quadraticCurveTo(17, -40, 13, -2); c.stroke();
  c.beginPath(); c.arc(44, -22, 5.6, -1.2, 0.9); c.stroke();
  c.beginPath(); c.ellipse(40, -9, 7, 10, 0.1, -1.1, 1.2); c.stroke();
  c.restore();
}

/** Lo de adelante: el bosque muerto que enmarca todo, más alto hacia los costados. */
export function pintarBosque(c, a) {
  const n = sorteo(9);
  c.fillStyle = c.strokeStyle = SOMBRA;
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(-a, FONDO);
  for (let x = -a; x <= a + 10; x += 10) c.lineTo(x, suelo(x) - n() * 4);
  c.lineTo(a + 10, FONDO); c.fill();
  for (let x = -a; x < a; x += 5 + n() * 9) { // pasto
    const [y, alto] = [suelo(x), 5 + n() * 13];
    c.beginPath(); c.moveTo(x - 1.4, y + 2); c.lineTo(x + (n() - 0.5) * 6, y - alto); c.lineTo(x + 1.4, y + 2); c.fill();
  }
  for (let x = -a - 20; x < a + 20; x += 20 + n() * 34) {
    const lejos = Math.abs(x) - 235;
    const [porte, cual] = [0.5 + n() * 0.6, n()];
    if (lejos < 0 || Math.abs(x - HEROE.x - 12) < 125) continue;
    const alto = (60 + 330 * entre(lejos / 520) ** 0.8) * porte;
    if (cual < 0.58) pino(c, x, suelo(x) + 6, alto);
    else seco(c, n, x, suelo(x) + 6, alto);
  }
  pintarHeroe(c);
}

/** Niebla que se puede repetir de costado: manchas blandas, más juntas en el medio. */
export function pintarNiebla() {
  const lienzo = document.createElement('canvas');
  [lienzo.width, lienzo.height] = [1024, 256];
  const c = lienzo.getContext('2d');
  const n = sorteo(13);
  for (let i = 0; i < 90; i++) {
    const [x, y, r, fuerza] = [n() * 1024, 128 + (n() - 0.5) * 120, 36 + n() * 86, 0.05 + n() * 0.09];
    for (const corrida of [-1024, 0, 1024]) {
      const g = c.createRadialGradient(x + corrida, y, 0, x + corrida, y, r);
      g.addColorStop(0, `rgba(176,166,184,${fuerza})`);
      g.addColorStop(1, 'rgba(176,166,184,0)');
      c.fillStyle = g;
      c.fillRect(x + corrida - r, y - r, r * 2, r * 2);
    }
  }
  return lienzo;
}

/** Un punto de luz blando, para no fabricar un degradé por cada chispa. */
export function pintarPunto() {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 128;
  const c = lienzo.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,214,150,1)');
  g.addColorStop(0.28, 'rgba(255,150,62,0.36)');
  g.addColorStop(1, 'rgba(255,150,62,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return lienzo;
}
