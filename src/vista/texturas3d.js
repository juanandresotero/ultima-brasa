// Texturas del mundo visto con los ojos del héroe. Son grises claras: el color lo pone cada pieza. Se repiten sin que se
// note la unión, porque todo lo que se pinta cerca de un borde se pinta también del otro lado.
import { fijo } from './base.js';

export function crearTexturas3D(texturas) {
  if (texturas.exists('piso-pradera')) return;
  const hacer = (clave, L, pintar) => {
    const lienzo = texturas.createCanvas(clave, L, L);
    const c = lienzo.getContext();
    pintar(c, L, (x, y, f, margen = 80) => { for (const dx of [-L, 0, L]) for (const dy of [-L, 0, L]) if (x + dx > -margen && y + dy > -margen && x + dx < L + margen && y + dy < L + margen) f(x + dx, y + dy); });
    lienzo.refresh();
  };
  const fondo = (c, L, tinte) => { c.fillStyle = tinte; c.fillRect(0, 0, L, L); };
  const manchas = (c, L, repetido, cuantas, r0, r1, clara, oscura, sal) => {
    for (let i = 0; i < cuantas; i++) {
      const [color, r] = [fijo(i, sal) < 0.5 ? clara : oscura, r0 + fijo(i, sal + 1) * r1];
      repetido(fijo(i, sal + 2) * L, fijo(i, sal + 3) * L, (x, y) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${color})`); g.addColorStop(1, `rgba(${color.replace(/[\d.]+$/, '0')})`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }, 110);
    }
  };
  const briznas = (c, L, repetido, n, largo, oscura, clara, sal) => {
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const [a, l] = [-1.57 + (fijo(i, sal) - 0.5) * 1.8, 5 + fijo(i, sal + 1) * largo];
      c.strokeStyle = fijo(i, sal + 2) < 0.5 ? `rgba(${oscura},${0.2 + fijo(i, sal + 3) * 0.3})` : `rgba(${clara},${0.15 + fijo(i, sal + 3) * 0.35})`; c.lineWidth = 1 + fijo(i, sal + 4) * 1.4;
      repetido(fijo(i, sal + 5) * L, fijo(i, sal + 6) * L, (x, y) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }, 24);
    }
  };
  /** Piedras de contorno desparejo, con su sombra abajo y su luz arriba. */
  const cantos = (c, L, repetido, n, r0, r1, sal) => {
    for (let i = 0; i < n; i++) {
      const r = r0 + fijo(i, sal) ** 2 * r1;
      const gris = Math.round(150 + fijo(i, sal + 1) * 85);
      const forma = (x, y, k) => { c.beginPath(); for (let q = 0; q < 7; q++) { const a = (q / 7) * 6.283 + fijo(i, sal + 4) * 6; const d = r * k * (0.75 + fijo(i, q, sal + 5) * 0.4); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85); } c.closePath(); c.fill(); };
      repetido(fijo(i, sal + 2) * L, fijo(i, sal + 3) * L, (x, y) => {
        c.fillStyle = 'rgba(40,42,54,.5)'; forma(x + 1.5, y + 2.5, 1.12);
        c.fillStyle = `rgb(${gris - 6},${gris - 3},${gris + 4})`; forma(x, y, 1);
        c.fillStyle = 'rgba(255,255,255,.3)'; forma(x - r * 0.14, y - r * 0.2, 0.55);
      }, 40);
    }
  };
  /** Grietas que se quiebran. `adentro`: color que asoma en el fondo. */
  const grietas = (c, L, repetido, n, tinte, ancho, sal, adentro) => {
    for (let i = 0; i < n; i++) for (const [color, w] of [[tinte, ancho], ...(adentro ? [[adentro, ancho * 0.35]] : [])]) {
      c.strokeStyle = color;
      repetido(fijo(i, sal) * L, fijo(i, sal + 1) * L, (x, y) => {
        let [u, v, a] = [x, y, fijo(i, sal + 2) * 6.3];
        for (let k = 0; k < 6; k++) { a += (fijo(i, k, sal + 3) - 0.5) * 1.7; const l = 10 + fijo(i, k, sal + 4) * 22; c.lineWidth = w * (1 - k / 7); c.beginPath(); c.moveTo(u, v); u += Math.cos(a) * l; v += Math.sin(a) * l; c.lineTo(u, v); c.stroke(); }
      }, 190);
    }
  };

  hacer('piso-pradera', 512, (c, L, r) => {
    fondo(c, L, '#c4c4bc');
    manchas(c, L, r, 90, 25, 70, '255,255,235,0.22', '60,70,60,0.25', 10);
    briznas(c, L, r, 4200, 14, '70,82,66', '255,255,226', 20);
    cantos(c, L, r, 40, 2, 5, 30);
  });
  hacer('piso-montania', 512, (c, L, r) => {
    fondo(c, L, '#a9acb4');
    manchas(c, L, r, 60, 30, 70, '235,240,250,0.3', '58,62,78,0.3', 110);
    cantos(c, L, r, 420, 3, 17, 120);
    grietas(c, L, r, 16, 'rgba(44,48,62,.5)', 2.4, 130);
    manchas(c, L, r, 26, 16, 48, '250,252,255,0.75', '240,246,255,0.5', 140); // escarcha
    briznas(c, L, r, 260, 9, '84,96,84', '216,226,206', 150);
  });
  hacer('piso-bosque', 512, (c, L, r) => {
    fondo(c, L, '#b3a894');
    manchas(c, L, r, 80, 24, 60, '244,226,190,0.25', '58,44,34,0.32', 210);
    briznas(c, L, r, 900, 22, '66,48,34', '226,204,160', 220); // pinocha
    const HOJAS = ['214,150,84', '236,196,120', '170,104,62', '198,176,130', '128,92,64'];
    for (let i = 0; i < 620; i++) {
      const [l, a] = [5 + fijo(i, 230) * 7, fijo(i, 231) * 6.3];
      r(fijo(i, 232) * L, fijo(i, 233) * L, (x, y) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(38,26,18,.35)'; c.beginPath(); c.ellipse(1.5, 2, l, l * 0.5, 0, 0, 7); c.fill(); c.fillStyle = `rgba(${HOJAS[i % 5]},.9)`; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.8, l, 0); c.quadraticCurveTo(0, l * 0.8, -l, 0); c.fill(); c.strokeStyle = 'rgba(70,44,26,.5)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-l, 0); c.lineTo(l, 0); c.stroke(); c.restore(); }, 20);
    }
  });
  hacer('piso-pantano', 512, (c, L, r) => {
    fondo(c, L, '#a3aca0');
    manchas(c, L, r, 70, 26, 66, '206,236,206,0.3', '34,48,44,0.42', 310);
    briznas(c, L, r, 1500, 12, '48,72,58', '206,240,206', 320);
    for (let i = 0; i < 26; i++) { const [w, h] = [12 + fijo(i, 330) * 26, 6 + fijo(i, 331) * 12]; r(fijo(i, 332) * L, fijo(i, 333) * L, (x, y) => { c.fillStyle = 'rgba(30,46,50,.62)'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(214,244,240,.5)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y - 1, w * 0.8, h * 0.7, 0, 3.5, 5.6); c.stroke(); }, 50); }
    for (let i = 0; i < 460; i++) { const t = 1 + fijo(i, 340) * 2.6; r(fijo(i, 341) * L, fijo(i, 342) * L, (x, y) => { c.fillStyle = fijo(i, 343) < 0.6 ? 'rgba(190,232,170,.55)' : 'rgba(36,50,42,.5)'; c.beginPath(); c.arc(x, y, t, 0, 7); c.fill(); }, 8); }
  });
  hacer('piso-desierto', 512, (c, L, r) => {
    fondo(c, L, '#cdbf9f');
    manchas(c, L, r, 60, 30, 80, '255,240,200,0.3', '120,84,50,0.22', 610);
    // Las ondas que deja el viento: líneas largas que serpentean, con la luz de un lado.
    for (let i = 0; i < 34; i++) for (const [dy0, tinte, w] of [[0, 'rgba(110,76,44,.34)', 3.4], [-3, 'rgba(255,246,216,.4)', 2.2]]) {
      c.strokeStyle = tinte; c.lineWidth = w;
      for (const dy of [-L, 0, L]) { c.beginPath(); for (let x = 0; x <= L; x += 8) { const t = (x / L) * 6.283; c.lineTo(x, (i / 34) * L + dy + dy0 + Math.sin(t * 2 + 1) * 11 + Math.sin(t * 5 + i * 0.35) * 3.5); } c.stroke(); }
    }
    cantos(c, L, r, 34, 1.5, 5, 620);
  });
  hacer('piso-abismo', 512, (c, L, r) => {
    fondo(c, L, '#a79fb0');
    manchas(c, L, r, 70, 26, 70, '226,206,250,0.24', '36,24,50,0.42', 410);
    cantos(c, L, r, 110, 2, 8, 420);
    grietas(c, L, r, 34, 'rgba(26,14,36,.85)', 5, 430, 'rgba(255,120,190,.75)');
    grietas(c, L, r, 40, 'rgba(34,22,46,.5)', 1.6, 440);
  });
  // La cárcel: bloques trabados y losas. Entran justas en el cuadro, así se repiten sin corte.
  const bloques = (c, L, ancho, alto, traba, sal) => {
    fondo(c, L, '#4a4a56');
    for (let f = 0; f < L / alto; f++) for (let k = -1; k < L / ancho; k++) {
      const [x, y] = [k * ancho + (f % 2 ? traba : 0) + 2, f * alto + 2];
      const n = (k + L / ancho) % (L / ancho); // el que se corta en un borde sigue igual del otro lado
      const v = Math.round(176 + fijo(n, f, sal) * 60);
      for (const dx of k < 0 ? [0, L] : [0]) {
        c.fillStyle = `rgb(${v - 4},${v - 3},${v + 3})`; c.fillRect(x + dx, y, ancho - 4, alto - 4);
        c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(x + dx, y, ancho - 4, 4); c.fillRect(x + dx, y, 3, alto - 4);
        c.fillStyle = 'rgba(30,30,44,.34)'; c.fillRect(x + dx, y + alto - 10, ancho - 4, 6); c.fillRect(x + dx + ancho - 8, y, 4, alto - 4);
        for (let i = 0; i < 16; i++) { c.fillStyle = fijo(n * 40 + i, f, sal + 1) < 0.6 ? 'rgba(40,40,56,.2)' : 'rgba(255,255,255,.18)'; c.fillRect(x + dx + 5 + fijo(n * 40 + i, f, sal + 2) * (ancho - 24), y + 5 + fijo(n * 40 + i, f, sal + 3) * (alto - 18), 3 + fijo(i, f, sal + 4) * 9, 2.5); }
      }
    }
  };
  hacer('muro-3d', 512, (c, L, r) => { bloques(c, L, 128, 64, 64, 710); manchas(c, L, r, 30, 24, 70, '255,255,250,0.12', '40,46,54,0.34', 720); grietas(c, L, r, 7, 'rgba(24,24,34,.7)', 3, 730); });
  hacer('piso-losas', 512, (c, L, r) => { bloques(c, L, 128, 128, 0, 740); manchas(c, L, r, 34, 24, 70, '255,255,250,0.14', '44,46,58,0.34', 750); grietas(c, L, r, 9, 'rgba(24,24,34,.6)', 3, 760); });
  // La roca: vetas acostadas, quebradas, con cascotes de luz en los cantos.
  hacer('roca-3d', 512, (c, L, r) => {
    fondo(c, L, '#cfcdcb');
    manchas(c, L, r, 90, 20, 66, '255,255,250,0.32', '70,70,84,0.3', 510);
    for (let i = 0; i < 46; i++) {
      const y0 = fijo(i, 520) * L;
      const oscura = fijo(i, 521) < 0.6;
      c.strokeStyle = oscura ? `rgba(58,56,70,${0.14 + fijo(i, 522) * 0.24})` : `rgba(255,255,248,${0.14 + fijo(i, 522) * 0.25})`; c.lineWidth = 1.5 + fijo(i, 523) * 6;
      for (const dy of [-L, 0, L]) { c.beginPath(); for (let x = 0; x <= L; x += 16) { const t = (x / L) * 6.283; c.lineTo(x, y0 + dy + Math.sin(t + i) * 9 + Math.sin(t * 3 + i * 2.3) * 4); } c.stroke(); }
    }
    // Las quebraduras bajan en zigzag, cortas y finas en las puntas, con el canto de al lado iluminado.
    for (let i = 0; i < 15; i++) r(fijo(i, 530) * L, fijo(i, 531) * L, (x, y) => {
      const cae = (fijo(i, 532) - 0.5) * 0.9;
      const puntos = [[x, y]];
      for (let k = 0; k < 5; k++) { const [u, v] = puntos.at(-1); const l = 12 + fijo(i, k, 533) * 20; puntos.push([u + (cae + (k % 2 ? 0.55 : -0.55)) * l, v + l]); }
      for (const [dx, tinte, w] of [[2.2, '255,255,250,.4', 1.6], [0, '40,38,52,.6', 3]]) puntos.slice(1).forEach(([u, v], k) => { c.strokeStyle = `rgba(${tinte})`; c.lineWidth = w * Math.sin(((k + 0.7) / 5) * Math.PI) + 0.4; c.beginPath(); c.moveTo(puntos[k][0] + dx, puntos[k][1]); c.lineTo(u + dx, v); c.stroke(); });
    }, 190);
  });
  hacer('materia-3d', 512, (c, L, r) => {
    fondo(c, L, '#dcdad6');
    manchas(c, L, r, 120, 18, 60, '255,255,250,0.35', '84,80,92,0.24', 40);
    for (let i = 0; i < 520; i++) { c.strokeStyle = fijo(i, 50) < 0.6 ? `rgba(70,66,76,${0.06 + fijo(i, 51) * 0.16})` : 'rgba(255,255,250,.22)'; c.lineWidth = 1 + fijo(i, 52) * 2.4; const [a, l] = [fijo(i, 53) * 0.7 - 0.35, 14 + fijo(i, 54) * 46]; r(fijo(i, 55) * L, fijo(i, 56) * L, (x, y) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }); }
    for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(46,42,54,.34)'; c.lineWidth = 1.5; r(fijo(i, 60) * L, fijo(i, 61) * L, (x, y) => { c.beginPath(); c.moveTo(x, y); let [u, v] = [x, y]; for (let k = 0; k < 4; k++) { u += (fijo(i, 62 + k) - 0.4) * 34; v += (fijo(i, 66 + k) - 0.5) * 40; c.lineTo(u, v); } c.stroke(); }, 190); }
  });
  hacer('agua-3d', 256, (c, L, r) => {
    fondo(c, L, '#c2cdd0');
    manchas(c, L, r, 40, 18, 44, '255,255,255,0.3', '50,80,96,0.3', 70);
    for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(255,255,255,${0.2 + fijo(i, 80) * 0.45})`; c.lineWidth = 1 + fijo(i, 81) * 1.8; const l = 16 + fijo(i, 82) * 40; r(fijo(i, 83) * L, fijo(i, 84) * L, (x, y) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 6, x + l, y); c.stroke(); }); }
  });
  hacer('sombra-3d', 64, (c, L) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(2,4,8,.72)'); g.addColorStop(0.55, 'rgba(2,4,8,.45)'); g.addColorStop(1, 'rgba(2,4,8,0)'); c.fillStyle = g; c.fillRect(0, 0, L, L); });
}
