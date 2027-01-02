// La tiniebla vista con los ojos del héroe: el piso se ennegrece donde no llega la luz de la base, y en el borde flota
// una nube de polvo negro. Marca lo mismo que miden las reglas: del otro lado del polvo el héroe pierde ki.
// Adentro caen rayos violetas y rojizos, que por un instante alumbran lo que hay alrededor.
import { fijo } from './base.js';
import { ver } from './malla.js';
import { brilloRayo, RAYO } from './oscuridad.js';
import { tronar } from './sonido.js';

const LEJOS = 24; // hasta dónde se ve el polvo
const NUBES = 64; // cuántas hay a la vez, como mucho
const HONDO = 3; // casillas que el polvo entra en lo oscuro
const MANTO = 2.3; // a qué altura queda la tapa de la tiniebla, que solo se ve desde arriba
const TINTA = '6,4,12';
const DIBUJOS_RAYO = 3; // formas distintas de rayo
const CERCA = [5, 10]; // a qué distancia de los ojos cae un rayo cercano
const LEJOS_CAE = [13, 32]; // y uno lejano, que se ve a través de la niebla
const CERCANOS = 0.35; // qué parte cae cerca
const OIDO = 14; // hasta dónde se oye bien, en casillas

export class Tiniebla3D {
  /** `terreno`: de él salen las alturas del piso. */
  constructor(mundo, texturas, estado, terreno) {
    this.estado = estado;
    this.terreno = terreno;
    // En la cueva la luz es la huella del héroe y se apaga sola: ahí no hay borde que marcar.
    this.hay = estado.modo === 'expansion' && !estado.huella;
    if (!this.hay) return;
    if (!texturas.exists('polvo-3d')) pintarPolvo(texturas);
    const { lado } = estado;
    this.puntos = Math.min(1024, lado * 6);
    if (texturas.exists('tiniebla-piso')) texturas.remove('tiniebla-piso');
    this.lienzo = texturas.createCanvas('tiniebla-piso', this.puntos, this.puntos);
    this.chico = new OffscreenCanvas(lado, lado);
    // Una hoja que copia las lomas del piso, apenas por encima.
    const [n, v, uv, caras] = [lado + 1, [], [], []];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { v.push(i - 0.5, terreno.altos[j * n + i] + 0.06, j - 0.5); uv.push(i / lado, j / lado); }
    for (let j = 0; j < lado; j++) for (let i = 0; i < lado; i++) { const k = j * n + i; caras.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
    mundo.createGeometry('tiniebla-hoja', v, uv, caras);
    // Va como calcomanía: se dibuja después de lo sólido y antes de todo lo transparente. Como hoja común, según para dónde se mirara
    // tapaba de negro los ojos que acechan y el brillo de lo que hay tirado en lo oscuro.
    this.piso = mundo.addMesh(0, 0, 0, 'tiniebla-hoja', 'tiniebla-piso').setLighting(false).setTransparent().setDoubleSided().setDecal();
    // Volando no se puede espiar adentro de lo oscuro: desde arriba, la tiniebla es un manto cerrado a la altura de la nube.
    // Es un plano que mira para arriba: de a pie no se ve, y son dos triángulos, así que no pesa nada.
    this.manto = mundo.addPlane((lado - 1) / 2, MANTO, (lado - 1) / 2, lado, lado, 'tiniebla-piso').setLighting(false);
    this.nubes = Array.from({ length: NUBES }, () => mundo.addBillboard(0, 0, 0, 'polvo-3d').setLighting(false).setTransparent().setVisible(false));
    this.borde = [];
    this.version = -1;
    if (!texturas.exists('rayo-3d-0')) pintarRayos(texturas);
    // Cada rayo: su dibujo, el resplandor que le pinta la nube de atrás y una luz que alumbra de golpe lo que tiene cerca.
    const brilla = (dibujo) => mundo.addBillboard(0, 0, 0, dibujo).setLighting(false).setTransparent().setBlendMode('ADD').setVisible(false);
    this.rayos = Array.from({ length: 3 }, () => ({ nace: -9, x: 0, z: 0, color: 0, malla: brilla('rayo-3d-0'), nube: brilla('luz').setOrigin(0.5, 0.5).setUpright(false), luz: mundo.addLight(0, 0, 0, 16, 0xffffff, 0).setVisible(false) }));
    this.proximoRayo = 2;
  }

  aOscuras(x, y) {
    const { luzBase, lado } = this.estado;
    return x >= 0 && y >= 0 && x < lado && y < lado && !luzBase[y * lado + x];
  }

  /** `calidad`: de 0 a 1, según lo que aguanta la computadora. `giro`: hacia dónde se mira. */
  avanzar(x, z, reloj, calidad, giro = 0) {
    if (!this.hay) return;
    const { estado } = this;
    const hay = !estado.amanecio && !estado.luzTotal;
    ver(this.piso, hay);
    ver(this.manto, hay);
    if (!hay) { this.relampago = null; for (const n of this.nubes) ver(n, false); for (const r of this.rayos) { ver(r.malla, false); ver(r.nube, false); r.luz.setVisible(false); } return; }
    this.tronar(x, z, reloj, giro);
    const casilla = `${Math.round(x)}-${Math.round(z)}`;
    if (this.version !== estado.versionLuz || casilla !== this.casilla) {
      if (this.version !== estado.versionLuz && this.cambioLaLuz()) this.pintarPiso();
      this.version = estado.versionLuz;
      this.casilla = casilla;
      this.buscarBorde(Math.round(x), Math.round(z));
    }
    const entran = Math.round(NUBES * calidad);
    const adentro = this.aOscuras(Math.round(x), Math.round(z)) ? 0.6 : 1; // desde adentro tiene que verse por dónde salir
    this.nubes.forEach((n, i) => {
      const b = i < entran ? this.borde[i] : null;
      ver(n, Boolean(b));
      if (!b) return;
      const px = b.x + Math.sin(reloj * 0.45 + b.fase) * 0.3;
      const pz = b.y + Math.cos(reloj * 0.38 + b.fase * 1.7) * 0.3;
      const d = Math.hypot(px - x, pz - z);
      const late = 1 + Math.sin(reloj * 0.8 + b.fase * 2.3) * 0.08;
      // La que está encima de los ojos se abre, para no pelear a ciegas; la de lejos se pierde en la niebla.
      const alfa = Math.min(1, Math.max(0, (d - 0.7) / 1.7)) * Math.min(1, (LEJOS - d) / 5);
      n.setPosition(px, this.terreno.piso(px, pz) - 0.12, pz).setSize(b.ancho * late, b.alto * late).setAlpha(Math.max(0, alfa) * b.fuerza * adentro * this.despeja(px, pz, x, z));
    });
  }

  /** Los poderes de dios abren la nube donde caen, y la que queda entre ellos y los ojos se afina para que se vean. */
  despeja(px, pz, x, z) {
    for (const s of this.estado.zonas ?? []) {
      if (s.que !== 'sol' && s.que !== 'manantial') continue;
      if (Math.hypot(px - s.x, pz - s.y) < s.radio * 1.25) return 0;
      const [dx, dz] = [s.x - x, s.y - z];
      const k = Math.min(1, Math.max(0, ((px - x) * dx + (pz - z) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x + dx * k - px, z + dz * k - pz) < s.radio) return 0.25;
    }
    return 1;
  }

  /** Cada tanto cae un rayo en lo oscuro, más o menos hacia donde se mira. */
  tronar(x, z, reloj, giro) {
    this.relampago = null; // { fuerza, color }: cuánto alumbra el aire el rayo más fuerte de este instante
    for (const r of this.rayos) {
      const brillo = brilloRayo(reloj - r.nace);
      const fuerza = brillo * Math.max(0.15, Math.min(1, 1 - (Math.hypot(r.x - x, r.z - z) - CERCA[0]) / 26));
      if (fuerza > (this.relampago?.fuerza ?? 0)) this.relampago = { fuerza, color: r.color };
      ver(r.malla, brillo > 0);
      ver(r.nube, brillo > 0);
      r.malla.setAlpha(brillo);
      r.nube.setAlpha(brillo * 0.5);
      r.luz.setVisible(brillo > 0).setIntensity(brillo * 3); // apagada no se cuenta: las luces prendidas se pagan en cada punto de la pantalla
    }
    if (reloj < this.proximoRayo) return;
    // Metido en lo oscuro caen más seguido: ahí son el clima del lugar.
    const [minimo, maximo] = this.aOscuras(Math.round(x), Math.round(z)) ? RAYO.adentro : RAYO.cada;
    this.proximoRayo = reloj + minimo + Math.random() * (maximo - minimo);
    const libre = this.rayos.find((r) => !brilloRayo(reloj - r.nace));
    const [desde, hasta] = Math.random() < CERCANOS ? CERCA : LEJOS_CAE;
    for (let intento = 0; libre && intento < 8; intento++) {
      const [rumbo, lejos] = [giro + (Math.random() - 0.5) * 2.6, desde + Math.random() * (hasta - desde)];
      const [px, pz] = [x + Math.cos(rumbo) * lejos, z + Math.sin(rumbo) * lejos];
      if (!this.aOscuras(Math.round(px), Math.round(pz))) continue;
      this.caer(libre, px, pz, reloj);
      tronar({ x: px, y: pz }, { x, y: z, alcance: OIDO });
      return;
    }
  }

  /** Planta un rayo en (px, pz): del cielo al piso, con su color y su luz. */
  caer(r, px, pz, reloj) {
    const [color] = RAYO.colores[Math.random() < 0.5 ? 0 : 1];
    const alto = 9 + Math.random() * 4;
    Object.assign(r, { nace: reloj, x: px, z: pz, color });
    r.malla.setTexture(`rayo-3d-${Math.floor(Math.random() * DIBUJOS_RAYO)}`).setTint(color).setSize(alto * 0.3, alto).setFlip(Math.random() < 0.5, false).setPosition(px, this.terreno.piso(px, pz) - 0.2, pz);
    r.nube.setTint(color).setSize(alto * 1.5, alto * 1.5).setPosition(px, this.terreno.piso(px, pz) + alto * 0.6, pz);
    r.luz.setColor(color).setPosition(px, this.terreno.piso(px, pz) + 2.5, pz);
  }

  /** La luz del héroe también cambia la versión, pero no mueve el borde. */
  cambioLaLuz() {
    const { luzBase } = this.estado;
    if (this.previa?.every((v, i) => v === luzBase[i])) return false;
    this.previa = luzBase.slice();
    return true;
  }

  /** Las casillas oscuras pegadas a la luz, y algunas más adentro, de la más cercana a la más lejana. */
  buscarBorde(cx, cy) {
    const { lado, terreno } = this.estado;
    const lista = [];
    for (let y = cy - LEJOS; y <= cy + LEJOS; y++) for (let x = cx - LEJOS; x <= cx + LEJOS; x++) {
      if (!this.aOscuras(x, y) || terreno[y * lado + x] === 1) continue;
      const lejos = Math.hypot(x - cx, y - cy);
      if (lejos > LEJOS) continue;
      const hondo = this.hastaLaLuz(x, y);
      if (hondo > HONDO || (hondo > 1 && fijo(x, y, 61) > 0.34)) continue;
      const crece = hondo > 1 ? 1.35 : 1;
      lista.push({ x: x + (fijo(x, y, 62) - 0.5) * 0.6, y: y + (fijo(x, y, 63) - 0.5) * 0.6, d: lejos, fase: fijo(x, y, 64) * 6.3, ancho: (2.1 + fijo(x, y, 65) * 1.1) * crece, alto: (2.1 + fijo(x, y, 66) * 0.8) * crece, fuerza: 0.7 + fijo(x, y, 67) * 0.25 });
    }
    this.borde = lista.sort((a, b) => a.d - b.d);
  }

  hastaLaLuz(x, y) {
    const { luzBase, lado } = this.estado;
    for (let r = 1; r <= HONDO; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const [a, b] = [x + i, y + j];
      if (a >= 0 && b >= 0 && a < lado && b < lado && luzBase[b * lado + a]) return r;
    }
    return HONDO + 1;
  }

  /** Un punto por casilla, estirado: los bordes quedan suaves. */
  pintarPiso() {
    const { luzBase, lado } = this.estado;
    const c = this.chico.getContext('2d');
    const datos = c.createImageData(lado, lado);
    for (let i = 0; i < luzBase.length; i++) datos.data.set([6, 4, 12, luzBase[i] ? 0 : 205], i * 4);
    c.putImageData(datos, 0, 0);
    const g = this.lienzo.getContext();
    g.clearRect(0, 0, this.puntos, this.puntos);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.chico, 0, 0, this.puntos, this.puntos);
    this.lienzo.refresh();
  }
}

/** Unos pocos rayos distintos, en blanco: el color se lo da cada uno al caer. Bajan quebrados, con una rama, y arriba se pierden en el cielo. */
function pintarRayos(texturas) {
  for (let k = 0; k < DIBUJOS_RAYO; k++) {
    const lienzo = texturas.createCanvas(`rayo-3d-${k}`, 128, 512);
    const c = lienzo.getContext();
    const camino = (x, y0, y1, semilla, corre) => {
      const [puntos, pasos] = [[[x, y0]], Math.round((y1 - y0) / 34)];
      for (let i = 1; i <= pasos; i++) { x = Math.max(18, Math.min(110, x + (fijo(i, semilla, 90 + k) - 0.5) * 48 + corre)); puntos.push([x, y0 + ((y1 - y0) * i) / pasos]); }
      return puntos;
    };
    const tronco = camino(64, 0, 512, 1, 0);
    const nudo = tronco[4 + k];
    const rama = camino(nudo[0], nudo[1], nudo[1] + 150, 2, k % 2 ? 10 : -10);
    c.lineJoin = c.lineCap = 'round';
    for (const [ancho, alfa] of [[24, 0.1], [11, 0.3], [4.5, 1]]) {
      c.strokeStyle = `rgba(255,255,255,${alfa})`;
      for (const [puntos, parte] of [[tronco, 1], [rama, 0.55]]) { c.lineWidth = ancho * parte; c.beginPath(); puntos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
    }
    c.globalCompositeOperation = 'destination-in';
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.16, '#000');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 512);
    c.globalCompositeOperation = 'source-over';
    lienzo.refresh();
  }
}

/** Humo de bolas encimadas, casi negro, con un filo violeta arriba para que se recorte contra la noche. */
function pintarPolvo(texturas) {
  const lienzo = texturas.createCanvas('polvo-3d', 256, 256);
  const c = lienzo.getContext();
  const bola = (x, y, r, tinte, alfa) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${tinte},${alfa})`); g.addColorStop(0.55, `rgba(${tinte},${alfa * 0.6})`); g.addColorStop(1, `rgba(${tinte},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // El doble de alto con el doble de bolas: más alta, igual de densa.
  const montones = Array.from({ length: 56 }, (_, i) => { const x = 44 + fijo(i, 1, 70) * 168; const cima = 1 - (Math.abs(x - 128) / 128) ** 2; return [x, 216 - fijo(i, 2, 70) * 172 * cima, 19 + fijo(i, 3, 70) * 22]; });
  for (const [x, y, r] of montones) bola(x, y - 5, r + 1, '112,84,160', 0.2);
  for (const [x, y, r] of montones) bola(x, y + 2, r, TINTA, 0.62);
  // Ningún borde recto: se desvanece contra los cuatro lados.
  c.globalCompositeOperation = 'destination-in';
  for (const [x1, y1] of [[256, 0], [0, 256]]) {
    const g = c.createLinearGradient(0, 0, x1, y1);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.14, '#000'); g.addColorStop(0.86, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  }
  c.globalCompositeOperation = 'source-over';
  lienzo.refresh();
}
