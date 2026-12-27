// Los materiales viejos con los que está hecho el libro de la historia: roble rajado, pergamino quemado, cuero y bronce con verdín. Se pintan acá, la primera vez que hacen falta: no son imágenes que haya que bajar.
const TAU = Math.PI * 2;

/** Azar propio con semilla: cada mancha cae siempre en el mismo lugar. */
export function dado(semilla) {
  let s = semilla;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return { r, entre: (a, b) => a + r() * (b - a), uno: (v) => v[Math.floor(r() * v.length)] };
}
export function lienzo(ancho, alto) {
  const l = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
  return [l, l.getContext('2d')];
}
const sellos = new Map();
/** Una mancha difusa. Cada color se pinta una vez y después se estampa: hay miles. */
export function mancha(c, x, y, r, color, aplaste = 1) {
  if (!sellos.has(color)) {
    const [l, k] = lienzo(64, 64);
    const g = k.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    k.fillStyle = g;
    k.fillRect(0, 0, 64, 64);
    sellos.set(color, l);
  }
  c.drawImage(sellos.get(color), x - r, y - r * aplaste, r * 2, r * 2 * aplaste);
}
/** Una rajadura: lo hondo en negro y, al lado, el filo que agarra luz. */
function rajadura(c, d, x, y, largo, rumbo, ancho, luz) {
  const p = [[x, y]];
  for (let i = 0; i < largo / 9; i++) { rumbo += d.entre(-0.45, 0.45); x += Math.cos(rumbo) * 9; y += Math.sin(rumbo) * 9; p.push([x, y]); }
  for (const [corrido, color, factor] of [[1.4, luz, 0.7], [0, '#000000d0', 1]]) {
    c.strokeStyle = color;
    for (let i = 1; i < p.length; i++) {
      c.lineWidth = Math.max(0.5, ancho * factor * (1 - i / p.length));
      c.beginPath(); c.moveTo(p[i - 1][0] + corrido, p[i - 1][1] + corrido); c.lineTo(p[i][0] + corrido, p[i][1] + corrido); c.stroke();
    }
  }
}
function remache(c, x, y, r) {
  mancha(c, x + r * 0.3, y + r * 0.6, r * 2, '#000000d9');
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r);
  [[0, '#d8c3a2'], [0.35, '#7d6c5a'], [0.8, '#352b25'], [1, '#120d0a']].forEach(([t, color]) => g.addColorStop(t, color));
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

/** Roble viejo: tablones de distinto ancho, con veta, nudos, rajaduras y clavos. */
function roble(w, h) {
  const [l, c] = lienzo(w, h);
  const d = dado(71);
  for (let x = 0; x < w;) {
    const ancho = d.entre(92, 150);
    const g = c.createLinearGradient(x, 0, x + ancho, 0);
    const [medio, borde] = d.uno([['#33210f', '#1d1209'], ['#2d1d12', '#180f09'], ['#382513', '#1f140b'], ['#2a1c13', '#170f0a']]);
    [[0, borde], [0.12, medio], [0.8, medio], [1, borde]].forEach(([t, color]) => g.addColorStop(t, color));
    c.save();
    c.beginPath(); c.rect(x, 0, ancho, h); c.clip();
    c.fillStyle = g;
    c.fillRect(x, 0, ancho, h);
    const nudos = Array.from({ length: 1 + Math.floor(d.r() * 2) }, () => [x + d.entre(0.25, 0.75) * ancho, d.entre(0, h), d.entre(9, 19)]);
    for (let i = 0; i < 62; i++) {
      const vx = x + d.r() * ancho;
      const onda = d.entre(1, 5);
      const fase = d.r() * 9;
      c.strokeStyle = d.r() < 0.68 ? `rgba(0, 0, 0, ${d.entre(0.12, 0.42)})` : `rgba(206, 150, 88, ${d.entre(0.04, 0.17)})`;
      c.lineWidth = d.entre(0.5, 2);
      c.beginPath();
      for (let y = -10; y <= h + 14; y += 14) {
        let px = vx + Math.sin(y / 120 + fase) * onda;
        for (const [nx, ny, nr] of nudos) { const cerca = Math.exp(-(((y - ny) / (nr * 2.4)) ** 2)); px += Math.sign(px - nx || 1) * nr * 1.25 * cerca * Math.exp(-Math.abs(px - nx) / (nr * 2)); } // la veta rodea al nudo
        c.lineTo(px, y);
      }
      c.stroke();
    }
    for (const [nx, ny, nr] of nudos) {
      mancha(c, nx, ny, nr * 1.5, '#0a0502e0', 1.5);
      for (let k = 3; k > 0; k--) { c.strokeStyle = `rgba(150, 98, 52, ${0.12 * k})`; c.lineWidth = 1.3; c.beginPath(); c.ellipse(nx, ny, (nr * k) / 4, (nr * k) / 2.7, 0.1, 0, TAU); c.stroke(); }
    }
    if (d.r() < 0.8) rajadura(c, d, x + d.entre(0.2, 0.8) * ancho, 0, d.entre(90, 230), Math.PI / 2, 4, '#c08a5040');
    if (d.r() < 0.8) rajadura(c, d, x + d.entre(0.2, 0.8) * ancho, h, d.entre(70, 210), -Math.PI / 2, 4, '#c08a5040');
    c.restore();
    c.fillStyle = '#000000e6'; c.fillRect(x - 2, 0, 4, h);
    c.fillStyle = '#c9915426'; c.fillRect(x + 2, 0, 1.5, h);
    for (const y of [46, h - 46]) for (const f of [0.22, 0.78]) { mancha(c, x + ancho * f, y + 16, 17, '#5a260c55', 2.2); remache(c, x + ancho * f, y, 4.5); }
    x += ancho;
  }
  for (let i = 0; i < 26; i++) mancha(c, d.r() * w, d.r() * h, d.entre(40, 170), d.uno(['#00000059', '#0000004d', '#3a4a2022', '#6b3a1a20']), d.entre(0.5, 1.6));
  for (let i = 0; i < 34; i++) { // arañazos
    const [x, y, a, n] = [d.r() * w, d.r() * h, d.entre(-0.5, 0.9), d.entre(14, 70)];
    c.lineWidth = d.entre(0.5, 1.4); c.strokeStyle = '#d6a56a2e';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * n, y + Math.sin(a) * n); c.stroke();
  }
  const v = c.createRadialGradient(w / 2, h * 0.45, h * 0.3, w / 2, h / 2, w * 0.62);
  v.addColorStop(0, '#00000033'); v.addColorStop(1, '#000000c4');
  c.fillStyle = v; c.fillRect(0, 0, w, h);
  return l;
}

/** Una chapa recortada, con el canto de arriba iluminado y el de abajo en sombra. */
function chapa(c, forma, trama, grueso = 3) {
  c.save(); c.shadowColor = '#000'; c.shadowBlur = 12; c.shadowOffsetY = 5; c.fillStyle = '#1a1512'; c.fill(forma); c.restore();
  c.fillStyle = trama; c.fill(forma);
  c.save(); c.clip(forma);
  for (const [corrido, color] of [[grueso * 0.6, '#f3d9ae70'], [-grueso * 0.6, '#000000b8']]) { c.save(); c.translate(corrido, corrido); c.lineWidth = grueso; c.strokeStyle = color; c.stroke(forma); c.restore(); }
  c.restore();
  c.lineWidth = 1.5; c.strokeStyle = '#080504'; c.stroke(forma);
}

/** El borde de una hoja vieja: comido, con mordiscos. */
function comido(d, w, h, m) {
  const p = new Path2D();
  const lado = (x0, y0, x1, y1, nx, ny) => {
    const pasos = Math.round(Math.hypot(x1 - x0, y1 - y0) / 11);
    for (let i = 0; i < pasos; i++) { const t = i / pasos; const hondo = d.r() < 0.06 ? d.entre(9, 18) : d.entre(0, 5); p.lineTo(x0 + (x1 - x0) * t + nx * hondo, y0 + (y1 - y0) * t + ny * hondo); }
  };
  lado(m, m, w - m, m, 0, 1); lado(w - m, m, w - m, h - m, -1, 0); lado(w - m, h - m, m, h - m, 0, -1); lado(m, h - m, m, m, 1, 0);
  p.closePath();
  return p;
}
function pergamino(w, h) {
  const [l, c] = lienzo(w, h);
  const d = dado(88);
  const hoja = comido(d, w, h, 12);
  c.save(); c.shadowColor = '#000'; c.shadowBlur = 16; c.shadowOffsetY = 6; c.fillStyle = '#b99a63'; c.fill(hoja); c.restore();
  c.save(); c.clip(hoja);
  const g = c.createLinearGradient(0, 0, w, h);
  [[0, '#d5bb84'], [0.45, '#c9ab70'], [1, '#a98549']].forEach(([t, color]) => g.addColorStop(t, color));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) mancha(c, d.r() * w, d.r() * h, d.entre(20, 120), d.uno(['#7a50201c', '#f3dfae24', '#5e3a1420']), d.entre(0.5, 1.5));
  for (let i = 0; i < 700; i++) { c.fillStyle = d.uno(['#5b38171f', '#fff0c824']); c.fillRect(d.r() * w, d.r() * h, d.entre(2, 12), 0.8); }
  for (const [x, y, r] of [[w * 0.86, h * 0.72, 40], [w * 0.8, h * 0.8, 22]]) { c.strokeStyle = '#5e341059'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0.4, 5.6); c.stroke(); mancha(c, x, y, r, '#6e42181f'); }
  for (const x of [w * 0.34, w * 0.67]) { c.fillStyle = '#4b2c1033'; c.fillRect(x, 0, 2, h); c.fillStyle = '#fff2cc47'; c.fillRect(x + 2, 0, 2, h); } // dobleces
  for (const [ancho, color] of [[70, '#4a270a26'], [34, '#3a1c0747'], [13, '#1d0d04a6'], [5, '#0c0502']]) { c.lineWidth = ancho; c.strokeStyle = color; c.stroke(hoja); } // quemado
  c.restore();
  for (const x of [34, w - 34]) remache(c, x, 34, 9);
  return l;
}
/** Una telaraña de esquina, con hilos cortados y polvo pegado. */
export function telarania(n, { rayos = 8, vueltas = 8, semilla = 5, trazo = 0.8 } = {}) {
  const d = dado(semilla * 977);
  const largo = Array.from({ length: rayos }, (_, i) => n * (i % (rayos - 1) ? d.entre(0.62, 0.95) : 1));
  const punta = (i, f) => { const a = (i / (rayos - 1)) * (Math.PI / 2); return [Math.cos(a) * largo[i] * f, Math.sin(a) * largo[i] * f].map((v) => +v.toFixed(1)); };
  let hilos = largo.map((_, i) => `M0 0L${punta(i, 1)}`).join('');
  let polvo = '';
  for (let v = 1; v <= vueltas; v++) {
    const f = (v / (vueltas + 0.6)) ** 1.15;
    for (let i = 0; i < rayos - 1; i++) {
      if (d.r() < 0.05 + 0.24 * f) continue; // se cortó
      const [a, b] = [punta(i, f * d.entre(0.97, 1.02)), punta(i + 1, f)];
      hilos += `M${a}Q${[0, 1].map((k) => (((a[k] + b[k]) / 2) * 0.86).toFixed(1))} ${b}`;
      if (d.r() < 0.16) polvo += `<circle cx="${b[0]}" cy="${b[1]}" r="${d.entre(0.7, 1.6).toFixed(1)}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}"><path d="${hilos}" fill="none" stroke="#e4dccb" stroke-opacity=".5" stroke-width="${trazo}"/><g fill="#f4ecd8" fill-opacity=".6">${polvo}</g></svg>`;
}
export const comoFondo = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const SELLO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><path d="M30 3c7-1 9 5 15 5s9 7 8 13 5 9 3 15-7 8-9 13-10 5-15 7-11-2-17-3-7-8-10-13 1-10-1-16 5-9 8-14 11-6 18-7z" fill="#7c1a12"/><path d="M30 7c6-1 8 4 13 5s7 6 7 11 4 8 2 13-6 6-8 10-8 4-13 6-9-2-14-3-6-7-8-11 1-9 0-13 4-8 7-12 8-5 14-6z" fill="#a52a1c"/><circle cx="30" cy="30" r="16" fill="#8a2016"/><path d="M14 30a16 16 0 0 1 32 0" fill="none" stroke="#5c100a" stroke-width="2.500"/><path d="M14 30a16 16 0 0 0 32 0" fill="none" stroke="#dc6a52" stroke-width="1.500"/><path d="M31 18c1 7 8 9 8 16a9 9 0 0 1-18 0c0-5 4-6 5-10 2 1 3 2 3 4 2-3 2-6 2-10z" fill="#d85c42"/><path d="M31 18c1 7 8 9 8 16a9 9 0 0 1-9 9c5-6 5-16 1-25z" fill="#5c100a" fill-opacity=".45"/><path d="M14 16c4-5 9-7 14-7" stroke="#e98d74" stroke-width="2.500" stroke-linecap="round" fill="none"/></svg>';
const FIRULETE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 90"><g fill="none" stroke="#7a4a1e" stroke-opacity=".62" stroke-width="1.800" stroke-linecap="round"><path d="M4 86V22C4 10 10 4 22 4H86"/><path d="M9 74V30C9 16 16 9 30 9H74"/><path d="M12 12c16 2 26 12 24 24-1 8-12 9-13 1-1-5 5-7 7-3M12 12c2 16 12 26 24 24"/><path d="M38 14c10 0 14 8 24 5 6-2 6-9 1-9M14 38c0 10 8 14 5 24-2 6-9 6-9 1"/></g><g fill="#8f3a18" fill-opacity=".7"><circle cx="12" cy="12" r="3"/><path d="m44 25 4 3-4 3-4-3zM25 44l3 4-3 4-3-4z"/></g></svg>';

/** La hoja del libro: gastada en los bordes, con aureolas de humedad y sin nada que moleste para leer. */
function hoja(w, h) {
  const [l, c] = lienzo(w, h);
  const d = dado(131);
  const g = c.createLinearGradient(0, 0, w, h);
  [[0, '#eddcb1'], [0.5, '#e6d1a0'], [1, '#d6ba80']].forEach(([t, color]) => g.addColorStop(t, color));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 50; i++) mancha(c, d.r() * w, d.r() * h, d.entre(60, 190), d.uno(['#c08a3c0b', '#fff6d81c', '#a8742e0a']), d.entre(0.5, 1.6));
  for (let i = 0; i < 900; i++) { c.fillStyle = d.uno(['#6b431a17', '#fff8dc22', '#4a2c1012']); c.fillRect(d.r() * w, d.r() * h, d.entre(3, 16), 0.8); }
  for (let i = 0; i < 30; i++) mancha(c, d.r() * w, d.r() * h, d.entre(1, 2.4), '#8a5a2470');
  for (let i = 0; i < 80; i++) { const lado = d.r() * (w * 2 + h * 2); const [x, y] = lado < w ? [lado, 0] : lado < w * 2 ? [lado - w, h] : lado < w * 2 + h ? [0, lado - w * 2] : [w, lado - w * 2 - h]; mancha(c, x, y, d.entre(20, 58), d.uno(['#a8681c1f', '#9a5f201c', '#7a45141a'])); }
  for (const [x, y, r] of [[w * 0.88, h * 0.93, 62], [w * 0.1, h * 0.97, 44]]) { c.strokeStyle = '#7a4a1c1c'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  return l;
}
/** Un papelito suelto, de los que se encuentran en las ruinas. */
function papelito(w, h) {
  const [l, c] = lienzo(w, h);
  const d = dado(29);
  const p = comido(d, w, h, 9);
  c.save(); c.shadowColor = '#3a1c06'; c.shadowBlur = 9; c.shadowOffsetY = 3; c.fillStyle = '#e8d5a4'; c.fill(p); c.restore();
  c.save(); c.clip(p);
  for (let i = 0; i < 30; i++) mancha(c, d.r() * w, d.r() * h, d.entre(12, 60), d.uno(['#a8742e24', '#fff6d840', '#7a4a1c1c']));
  c.fillStyle = '#7a4a1c26'; c.fillRect(0, h * 0.5, w, 1.5); c.fillStyle = '#fffbe640'; c.fillRect(0, h * 0.5 + 1.5, w, 1.5);
  for (const [ancho, color] of [[24, '#7a4a1c2e'], [9, '#5a300f61'], [3, '#3a1c06b0']]) { c.lineWidth = ancho; c.strokeStyle = color; c.stroke(p); }
  c.restore();
  return l;
}
/** La tapa: cuero rojo gastado, con dos filetes de oro que ya casi no brillan. */
function tapa(w, h) {
  const [l, c] = lienzo(w, h);
  const d = dado(211);
  c.fillStyle = '#4a1a10'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { c.strokeStyle = d.uno(['#00000038', '#d9805a14']); c.lineWidth = 1.1; const a = d.r() * 6; c.beginPath(); c.arc(d.r() * w, d.r() * h, d.entre(3, 8), a, a + 2.4); c.stroke(); }
  for (let i = 0; i < 70; i++) mancha(c, d.r() * w, d.r() * h, d.entre(30, 140), d.uno(['#0000004d', '#8a3a2026', '#1a060466']));
  for (const [m, g] of [[9, 2], [15, 1]]) { c.lineWidth = g; c.strokeStyle = '#000000a0'; c.strokeRect(m + 1, m + 1, w - m * 2, h - m * 2); c.strokeStyle = '#c9974a8c'; c.strokeRect(m, m, w - m * 2, h - m * 2); }
  for (let i = 0; i < 60; i++) mancha(c, d.uno([d.entre(0, 26), d.entre(w - 26, w), d.r() * w]), d.r() * h, d.entre(4, 15), '#1a0806a0'); // donde se peló el oro
  return l;
}
/** Cantoneras de bronce para las cuatro puntas del libro. */
function cantoneras() {
  const E = 170;
  const n = E * 2 + 20;
  const [l, c] = lienzo(n, n);
  const d = dado(67);
  const [bronce, k] = lienzo(E, E);
  const g = k.createLinearGradient(0, 0, E, E);
  [[0, '#d9b36a'], [0.35, '#8a5f2a'], [0.7, '#5e3d19'], [1, '#a87a3a']].forEach(([t, color]) => g.addColorStop(t, color));
  k.fillStyle = g; k.fillRect(0, 0, E, E);
  for (let i = 0; i < 70; i++) mancha(k, d.r() * E, d.r() * E, d.entre(5, 26), d.uno(['#2f6a5838', '#00000047', '#ffe7a82b'])); // verdín
  const forma = new Path2D('M0 0H150C152 14 140 22 126 20 116 18 112 28 100 32 84 36 82 48 72 56 62 66 66 72 56 82 48 90 36 88 32 100 28 112 18 116 20 126 22 140 14 152 0 150Z');
  for (let i = 0; i < 4; i++) {
    c.save(); c.translate(n / 2, n / 2); c.rotate((i * Math.PI) / 2); c.translate(-n / 2, -n / 2);
    chapa(c, forma, c.createPattern(bronce, 'repeat'), 4);
    c.lineWidth = 2.5; c.lineCap = 'round';
    for (const [corrido, color] of [[1.3, '#ffe9b466'], [0, '#2a1606d9']]) { c.save(); c.translate(corrido, corrido); c.strokeStyle = color; c.stroke(new Path2D('M10 10H126M10 10V126M22 22c30-4 52 8 48 26-3 13-20 12-20 1 0-7 9-9 11-3M22 22c-4 30 8 52 26 48 13-3 12-20 1-20-7 0-9 9-3 11M84 18c8 8 20 8 28-2M18 84c8 8 8 20-2 28')); c.restore(); }
    for (const [x, y, r] of [[19, 19, 9], [118, 11, 4.5], [11, 118, 4.5]]) remache(c, x, y, r);
    c.restore();
  }
  return l;
}

const PINTAR = {
  roble: () => roble(1240, 820), pergamino: () => pergamino(1100, 520),
  hoja: () => hoja(640, 760), papelito: () => papelito(170, 198), tapa: () => tapa(1220, 780), cantoneras,
};
const DIBUJOS = { 'tela-1': () => telarania(60, { rayos: 5, vueltas: 5, semilla: 3 }), sello: () => SELLO, firulete: () => FIRULETE };
const pedidos = new Set();
const cola = [];
/** Deja listos esos materiales como variables de estilo (--a-…). Se pintan de a uno, con un respiro entre medio, y una sola vez. */
export function preparar(...nombres) {
  const dejar = (nombre, valor) => document.documentElement.style.setProperty(`--a-${nombre}`, valor);
  for (const n of nombres) {
    if (pedidos.has(n)) continue;
    pedidos.add(n);
    if (DIBUJOS[n]) dejar(n, comoFondo(DIBUJOS[n]()));
    else cola.push(n);
  }
  const seguir = () => {
    const n = cola.shift();
    if (!n) return;
    PINTAR[n]().toBlob((b) => dejar(n, `url(${URL.createObjectURL(b)})`));
    setTimeout(seguir, 8);
  };
  if (cola.length) seguir();
}
