import { biomaEn } from '../reglas/mundo.js';
import { BIOMA_COLOR, CASILLA as T, fijo } from './base.js';

const TROZO = 16; // casillas por lado de cada grupo que se muestra u oculta junto
const PX = 6; // puntos por casilla del tinte
const MONTES = 6;
const ARBOLES = 5;
const ADORNOS = { pradera: ['mata', 'flor', 'piedrita', 'helecho', 'mata'], bosque: ['tronco', 'arbolMuerto', 'hueso', 'arbolMuerto', 'helecho', 'tocon'], montania: ['piedrita', 'roca', 'hueso', 'roca', 'piedrita'], pantano: ['hongo', 'junco', 'hueso', 'junco', 'helecho', 'tocon'] };

/** El piso: pasto que se repite, tinte según la región, montes, agua y adornos. */
export class Suelo {
  constructor(escena) {
    this.escena = escena;
    if (!escena.textures.exists('pasto')) crearTexturas(escena);
    this.pasto = escena.add.tileSprite(0, 0, 10, 10, 'pasto').setOrigin(0).setDepth(0);
    this.trozos = new Map();
    this.reflejos = escena.add.graphics().setDepth(1.2);
    this.aguas = [];
  }

  /** Reflejos que van y vienen sobre el agua. */
  brillar(reloj, ver) {
    const g = this.reflejos.clear();
    for (const a of this.aguas) {
      if (!ver(a.x, a.y)) continue;
      const f = Math.sin(reloj * 1.1 + a.fase);
      if (f < 0) continue;
      const largo = 6 + f * 11;
      g.lineStyle(2, 0xa8e2e6, f * 0.34).lineBetween(a.px - largo + f * 4, a.py, a.px + largo + f * 4, a.py);
    }
  }

  armar(estado) {
    const { lado } = estado;
    this.pasto.setSize(lado * T, lado * T);
    this.tinte?.destroy();
    this.tinte = null;
    for (const grupo of this.trozos.values()) for (const i of grupo.imagenes) i.destroy();
    this.trozos.clear();
    this.aguas = [];
    const expansion = estado.modo === 'expansion';
    if (expansion) this.pintarTinte(estado);
    const ocupadas = new Set([...estado.yacimientos, ...(estado.hallazgos ?? []), ...(estado.hogueras ?? []), estado.nucleo].map((v) => v.y * lado + v.x));
    for (let y = 0; y < lado; y++) {
      for (let x = 0; x < lado; x++) {
        const i = y * lado + x;
        if (estado.terreno[i] === 1 && estado.huella) {
          this.poner(x, y, `arbol${Math.floor(fijo(x, y) * ARBOLES)}`, 0.85 + fijo(x, y, 1) * 0.35, 2);
        } else if (estado.terreno[i] === 1) {
          if (Math.hypot(x - lado / 2, y - lado / 2) < lado / 2) this.poner(x, y, `monte${Math.floor(fijo(x, y) * MONTES)}`, 0.95 + fijo(x, y, 1) * 0.4, 2);
        } else if (estado.terreno[i] === 2) {
          if (fijo(x, y, 12) < 0.45) this.aguas.push({ x, y, px: (x + fijo(x, y, 13)) * T, py: (y + fijo(x, y, 14)) * T, fase: fijo(x, y, 15) * 6.3 });
        } else if (!estado.terreno[i] && !ocupadas.has(i) && fijo(x, y, 2) < 0.17) {
          const lista = ADORNOS[expansion ? biomaEn(estado, x, y) : 'pradera'];
          this.poner(x, y, lista[Math.floor(fijo(x, y, 3) * lista.length)], 0.7 + fijo(x, y, 4) * 0.4, 1.5);
        }
      }
    }
  }

  poner(x, y, textura, escala, capa) {
    const clave = `${Math.floor(x / TROZO)},${Math.floor(y / TROZO)}`;
    if (!this.trozos.has(clave)) this.trozos.set(clave, { x: Math.floor(x / TROZO), y: Math.floor(y / TROZO), visible: false, imagenes: [] });
    const imagen = this.escena.add.image((x + 0.5 + (fijo(x, y, 5) - 0.5) * 0.3) * T, (y + 0.5) * T, textura);
    imagen.setScale(escala * (fijo(x, y, 6) < 0.5 ? -1 : 1), escala).setDepth(capa + y / 1000).setVisible(false);
    this.trozos.get(clave).imagenes.push(imagen);
  }

  mostrar({ x0, y0, x1, y1 }) {
    for (const t of this.trozos.values()) {
      const visible = t.x * TROZO <= x1 && (t.x + 1) * TROZO >= x0 && t.y * TROZO <= y1 && (t.y + 1) * TROZO >= y0;
      if (visible === t.visible) continue;
      t.visible = visible;
      for (const i of t.imagenes) i.setVisible(visible);
    }
  }

  pintarTinte(estado) {
    const { lado } = estado;
    const { textures, add } = this.escena;
    if (textures.exists('tinte')) textures.remove('tinte');
    const lienzo = textures.createCanvas('tinte', lado * PX, lado * PX);
    const ctx = lienzo.getContext();
    const cada = (f) => { for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) f(x, y, estado.terreno[y * lado + x]); };
    // Un punto por casilla y después se agranda: así las regiones se funden en vez de cortarse en cuadrados.
    const chico = new OffscreenCanvas(lado, lado);
    const base = chico.getContext('2d');
    cada((x, y) => {
      const luz = 0.9 + fijo(x, y, 8) * 0.2;
      base.fillStyle = `rgba(${BIOMA_COLOR[biomaEn(estado, x, y)].map((c) => Math.round(c * luz)).join()},0.62)`;
      base.fillRect(x, y, 1, 1);
    });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(chico, 0, 0, lado * PX, lado * PX);
    const manchas = (tipo, color, r) => {
      ctx.fillStyle = color;
      cada((x, y, t) => {
        if (t !== tipo) return;
        ctx.beginPath();
        ctx.arc((x + 0.5) * PX, (y + 0.5) * PX, r, 0, 7);
        ctx.fill();
      });
    };
    // Vetas suaves más claras y más oscuras, para que ninguna zona sea lisa.
    for (let i = 0; i < lado * lado * 0.22; i++) {
      ctx.fillStyle = fijo(i, 40) < 0.5 ? 'rgba(12,16,14,0.10)' : 'rgba(224,214,170,0.055)';
      ctx.beginPath();
      ctx.ellipse(fijo(i, 41) * lado * PX, fijo(i, 42) * lado * PX, 5 + fijo(i, 43) * 17, 3 + fijo(i, 44) * 9, fijo(i, 45) * 3, 0, 7);
      ctx.fill();
    }
    // Al pie de los montes el suelo se oscurece de a poco.
    manchas(1, 'rgba(8,11,14,0.16)', PX * 1.9);
    manchas(1, 'rgba(8,11,14,0.24)', PX * 1.35);
    manchas(1, 'rgba(14,17,20,0.6)', PX * 0.85);
    // Agua: barro, orilla clara, y más oscura hacia el fondo.
    manchas(2, 'rgba(34,30,20,0.35)', PX * 1.25);
    manchas(2, '#6b7a5a', PX * 1.0);
    manchas(2, '#3d7f86', PX * 0.88);
    manchas(2, '#235661', PX * 0.74);
    // Lo hondo: solo donde hay agua para todos lados.
    ctx.fillStyle = '#1a4552';
    cada((x, y, t) => {
      if (t !== 2 || [1, -1, lado, -lado].some((d) => estado.terreno[y * lado + x + d] !== 2)) return;
      ctx.beginPath();
      ctx.arc((x + 0.5) * PX, (y + 0.5) * PX, PX * 0.95, 0, 7);
      ctx.fill();
    });
    lienzo.refresh();
    this.tinte = add.image(0, 0, 'tinte').setOrigin(0).setScale(T / PX).setDepth(1);
  }
}

function crearTexturas(escena) {
  const hacer = (nombre, ancho, alto, dibujar) => {
    const lienzo = escena.textures.createCanvas(nombre, ancho, alto);
    dibujar(lienzo.getContext());
    lienzo.refresh();
  };
  const LADO = 12 * T;
  hacer('pasto', LADO, LADO, (c) => {
    c.fillStyle = '#42583e';
    c.fillRect(0, 0, LADO, LADO);
    // Cada mancha se repite en los bordes para que no se noten las uniones.
    const repetido = (x, y, f) => { for (const dx of [-LADO, 0, LADO]) for (const dy of [-LADO, 0, LADO]) f(x + dx, y + dy); };
    for (let i = 0; i < 46; i++) {
      c.fillStyle = fijo(i, 0) < 0.5 ? 'rgba(92,122,78,0.2)' : 'rgba(24,38,28,0.2)';
      repetido(fijo(i, 1) * LADO, fijo(i, 2) * LADO, (x, y) => {
        c.beginPath();
        c.ellipse(x, y, 25 + fijo(i, 3) * 60, 18 + fijo(i, 4) * 36, fijo(i, 5) * 3, 0, 7);
        c.fill();
      });
    }
    // Piedritas y tierra suelta.
    for (let i = 0; i < 150; i++) {
      c.fillStyle = fijo(i, 50) < 0.5 ? 'rgba(20,26,20,0.4)' : 'rgba(150,152,128,0.32)';
      c.beginPath(); c.arc(fijo(i, 51) * (LADO - 6) + 3, fijo(i, 52) * (LADO - 6) + 3, 0.7 + fijo(i, 53) * 1.7, 0, 7); c.fill();
    }
    for (let i = 0; i < 460; i++) {
      c.strokeStyle = fijo(i, 6) < 0.5 ? 'rgba(138,164,104,0.5)' : 'rgba(26,42,30,0.6)';
      c.lineWidth = 1.4;
      const h = 4 + fijo(i, 7) * 5;
      repetido(fijo(i, 8) * LADO, fijo(i, 9) * LADO, (x, y) => {
        c.beginPath();
        c.moveTo(x, y); c.lineTo(x - 2, y - h); c.moveTo(x + 2, y); c.lineTo(x + 4, y - h * 0.8);
        c.stroke();
      });
    }
    c.strokeStyle = 'rgba(18,28,22,0.1)';
    c.lineWidth = 1;
    for (let i = 0; i < 12; i++) c.strokeRect(i * T, -1, T, LADO + 2), c.strokeRect(-1, i * T, LADO + 2, T);
  });

  const forma = (c, color, puntos) => {
    c.fillStyle = color;
    c.beginPath();
    puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
  };
  const suave = (c, x, y, rx, ry, alfa) => { c.fillStyle = `rgba(4,6,9,${alfa})`; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  // Montes con dos picos, caras de luz y sombra, vetas y piedras sueltas al pie.
  for (let v = 0; v < MONTES; v++) {
    hacer(`monte${v}`, 72, 78, (c) => {
      const pico = 27 + fijo(v, 1) * 14;
      const alto = 4 + fijo(v, 2) * 12;
      const centro = 44 + fijo(v, 3) * 8;
      const lado = v % 2 ? 1 : -1;
      const chico = 36 + lado * (17 + fijo(v, 4) * 5);
      const altoChico = 28 + fijo(v, 5) * 12;
      suave(c, 38, 69, 34, 8, 0.4);
      forma(c, '#171b20', [[4, 66], [11, 36], [pico, alto], [55, 30], [68, 65], [52, 74], [18, 74]]);
      forma(c, '#5d666d', [[7, 63], [13, 37], [pico, alto + 3], [pico + 4, centro], [22, 71]]);
      forma(c, '#363d44', [[pico, alto + 3], [54, 32], [65, 63], [50, 71], [22, 71], [pico + 4, centro]]);
      forma(c, '#454e55', [[pico, alto + 3], [54, 32], [48, 46], [pico + 4, centro]]);
      forma(c, '#828c92', [[13, 37], [pico, alto + 3], [pico + 1, alto + 18], [19, 46]]);
      forma(c, '#aeb7bb', [[pico - 6, alto + 11], [pico, alto + 3], [pico + 1, alto + 14], [pico - 5, alto + 19]]);
      forma(c, '#171b20', [[chico - 13, 72], [chico - 3, altoChico], [chico + 13, 72]]);
      forma(c, '#6d767c', [[chico - 11, 70], [chico - 3, altoChico + 3], [chico, 70]]);
      forma(c, '#3b434a', [[chico - 3, altoChico + 3], [chico + 11, 70], [chico, 70]]);
      c.strokeStyle = 'rgba(12,15,18,0.45)';
      c.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) {
        const [x, y] = [18 + fijo(v, 10 + k) * 34, 38 + fijo(v, 20 + k) * 22];
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4, y + 7); c.lineTo(x + 1, y + 13); c.stroke();
      }
      c.fillStyle = 'rgba(96,118,78,0.5)';
      for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(12 + fijo(v, 30 + k) * 46, 62 + fijo(v, 36 + k) * 9, 5, 2, 0, 0, 7); c.fill(); }
      for (let k = 0; k < 3; k++) {
        const [x, y] = [8 + fijo(v, 50 + k) * 54, 71 + fijo(v, 54 + k) * 4];
        forma(c, '#20262b', [[x - 4, y + 2], [x, y - 4], [x + 5, y + 2]]);
        forma(c, '#7b858b', [[x - 3, y + 1], [x, y - 3], [x + 1, y + 1]]);
      }
    });
  }
  const circulo = (c, color, x, y, r) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const trazo = (c, color, ancho, ...p) => {
    c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = 'round';
    c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  };
  hacer('arbolMuerto', 56, 72, (c) => {
    suave(c, 32, 65, 18, 5, 0.4);
    const rama = (ancho, ...p) => { trazo(c, '#17100b', ancho + 2.5, ...p); trazo(c, '#4b392a', ancho, ...p); };
    rama(3, [27, 40], [14, 26], [7, 24]); rama(3, [28, 34], [41, 22], [50, 21]); rama(2, [15, 27], [13, 15]); rama(2, [40, 23], [42, 11]);
    rama(7, [28, 64], [27, 46], [29, 28]); rama(3, [29, 30], [25, 14], [29, 5]); rama(1.500, [26, 17], [18, 9]);
    trazo(c, '#7c634b', 1.6, [26, 62], [25, 46], [27, 31]);
    for (const l of [-9, 9]) trazo(c, '#17100b', 3, [28, 63], [28 + l, 68]);
  });
  // El bosque de la cueva: pinos negros y troncos pelados, con la punta corrida para que no parezcan una fila.
  for (let v = 0; v < ARBOLES; v++) {
    hacer(`arbol${v}`, 76, 108, (c) => {
      const cx = 38;
      suave(c, cx, 96, 27, 8, 0.45);
      const [negro, sombra, medio, claro] = [['#0a1012', '#16252a', '#24393c', '#3f5d58'], ['#0c0d16', '#1b1c30', '#2c2d49', '#4d4f74'], ['#0b100c', '#18261a', '#293d2a', '#4a6545']][v % 3];
      if (v > 2) {
        const rama = (ancho, ...p) => { trazo(c, '#0b0908', ancho + 3, ...p); trazo(c, '#382c25', ancho, ...p); };
        const l = v === 3 ? 1 : -1;
        rama(4, [cx, 52], [cx - l * 18, 34], [cx - l * 28, 32]); rama(4, [cx, 42], [cx + l * 16, 24], [cx + l * 27, 24]); rama(2.5, [cx - l * 18, 34], [cx - l * 19, 18]); rama(2.5, [cx + l * 16, 24], [cx + l * 17, 9]);
        rama(10, [cx, 95], [cx - l * 2, 66], [cx + l, 38]); rama(4, [cx + l, 40], [cx - l * 4, 20], [cx, 5]);
        trazo(c, '#6b584a', 2, [cx - 3, 92], [cx - 4 - l, 66], [cx - 2, 42]);
        for (const k of [-13, 13]) trazo(c, '#0b0908', 4, [cx, 93], [cx + k, 99]);
        return;
      }
      trazo(c, '#0b0908', 11, [cx, 97], [cx, 74]); trazo(c, '#33271f', 7, [cx, 96], [cx, 74]);
      for (let k = 0; k < 3; k++) {
        const [base, alto, ancho] = [84 - k * 23, 40 - k * 3, 33 - k * 8];
        const punta = cx + (fijo(v, 60 + k) - 0.5) * 7;
        forma(c, negro, [[cx - ancho - 2, base + 2], [punta, base - alto - 3], [cx + ancho + 2, base + 2], [cx + ancho * 0.35, base - 3], [cx, base + 5], [cx - ancho * 0.4, base - 3]]);
        forma(c, medio, [[cx - ancho, base], [punta, base - alto], [cx, base + 2], [cx - ancho * 0.4, base - 5]]);
        forma(c, sombra, [[cx + ancho, base], [punta, base - alto], [cx, base + 2], [cx + ancho * 0.35, base - 5]]);
        forma(c, claro, [[cx - ancho * 0.8, base - 4], [punta, base - alto], [punta - 1, base - alto * 0.55]]);
      }
    });
  }
  hacer('tocon', 36, 32, (c) => {
    suave(c, 19, 25, 15, 5, 0.38);
    trazo(c, '#1d140d', 4, [9, 25], [14, 20]); trazo(c, '#1d140d', 4, [28, 26], [23, 20]);
    c.fillStyle = '#3f2e20'; c.fillRect(10, 12, 16, 12);
    c.fillStyle = '#8b6b48'; c.beginPath(); c.ellipse(18, 12, 8, 4.5, 0, 0, 7); c.fill();
    c.strokeStyle = '#5a412a'; c.lineWidth = 1; c.beginPath(); c.ellipse(18, 12, 4.500, 2.300, 0, 0, 7); c.stroke();
  });
  hacer('roca', 44, 44, (c) => {
    suave(c, 23, 36, 19, 6, 0.42);
    forma(c, '#1c2126', [[4, 35], [9, 17], [21, 6], [35, 15], [40, 34], [30, 39], [12, 39]]);
    forma(c, '#7d878d', [[7, 33], [11, 18], [21, 8], [23, 22], [15, 37]]);
    forma(c, '#4b545b', [[21, 8], [33, 16], [38, 33], [29, 37], [15, 37], [23, 22]]);
    forma(c, '#a9b2b6', [[11, 18], [21, 8], [22, 15], [14, 24]]);
  });
  hacer('helecho', 36, 36, (c) => {
    suave(c, 18, 28, 13, 4, 0.3);
    for (const [x, y] of [[4, 17], [9, 8], [18, 4], [27, 8], [32, 17]]) {
      trazo(c, '#1f3324', 5, [18, 28], [(18 + x) / 2, (28 + y) / 2 - 3], [x, y]);
      trazo(c, '#4f7a4b', 2.500, [18, 28], [(18 + x) / 2, (28 + y) / 2 - 3], [x, y]);
    }
  });
  hacer('mata', 32, 32, (c) => { circulo(c, '#26392a', 12, 20, 8); circulo(c, '#34503a', 19, 18, 8); circulo(c, '#55744f', 17, 15, 5); });
  hacer('flor', 32, 32, (c) => { for (const [x, y] of [[9, 14], [19, 10], [22, 21]]) { trazo(c, '#35503a', 1.5, [x, y], [x, y + 7]); circulo(c, '#c9b8d8', x, y, 2.6); circulo(c, '#e8b64a', x, y, 1.1); } });
  hacer('piedrita', 32, 32, (c) => { circulo(c, '#4a5259', 12, 19, 6); circulo(c, '#7d868b', 11, 17, 4); circulo(c, '#59626a', 21, 22, 4); });
  hacer('hueso', 32, 32, (c) => { trazo(c, '#b9b29b', 3, [8, 22], [22, 13]); for (const [x, y] of [[7, 21], [9, 24], [21, 11], [24, 14]]) circulo(c, '#cfc8b0', x, y, 2.4); });
  hacer('tronco', 32, 32, (c) => { trazo(c, '#2c2118', 5, [16, 28], [15, 12]); trazo(c, '#2c2118', 2.5, [15, 18], [6, 9]); trazo(c, '#2c2118', 2.5, [15, 14], [23, 5]); trazo(c, '#5b4633', 1.5, [14, 27], [14, 13]); });
  hacer('hongo', 32, 32, (c) => { for (const [x, y, r] of [[11, 14, 6], [21, 19, 4.5]]) { trazo(c, '#a8a68c', 3, [x, y], [x, y + 8]); circulo(c, '#5f4a78', x, y, r); circulo(c, '#a48bc0', x - 1.5, y - 1.5, r * 0.35); } });
  hacer('junco', 32, 32, (c) => { for (const x of [9, 14, 19, 23]) { trazo(c, '#4c6b49', 1.6, [16, 29], [x, 9]); circulo(c, '#6b4a2e', x, 9, 2); } });
}
