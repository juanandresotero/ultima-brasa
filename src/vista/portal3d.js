// El portal con los ojos del héroe: el mismo arco de piedra que se ve desde arriba, con un remolino adentro.
import { Malla, tono } from './malla.js';

const PIEDRAS = ['#77718a', '#8a8496', '#6d6878'];
const [ANCHO, ALTO, CENTRO] = [0.95, 1.4, 1.75]; // medio ancho y medio alto del hueco, y a qué altura está su centro
const TAMANIO = 0.8;
const ESTILOS = {
  portal: { halo: 0xc58bff, claro: '#e8d4ff', velo: '#7b3fd0', fondo: '#160a2c', piedra: 1 },
  salida: { halo: 0xff5a40, claro: '#ffc4ae', velo: '#9a2212', fondo: '#100305', piedra: 0.62 },
};

export class Portal3D {
  constructor(mundo, texturas, cual) {
    const e = ESTILOS[cual];
    if (!texturas.exists(`remolino-${cual}`)) pintarRemolino(texturas, `remolino-${cual}`, e);
    const piedra = new Malla();
    const luz = new Malla();
    armarArco(piedra, e.piedra);
    luz.cristal(0, CENTRO + ALTO + 0.12, 0.27, 0.1, 0.3, e.halo);
    luz.cristal(0, CENTRO + ALTO + 0.12, -0.27, 0.1, 0.3, e.halo);
    this.caja = mundo.addContainer(0, 0, 0);
    const hueco = mundo.addContainer(0, CENTRO, 0).setScale(ANCHO, ALTO, 1);
    const disco = (z, tam) => mundo.addQuad(0, 0, z, tam, tam, `remolino-${cual}`).setDoubleSided().setLighting(false);
    // El de atrás es macizo: tapa lo que hay del otro lado. Los de los costados giran al revés, transparentes.
    this.discos = [disco(0, 2.16), disco(0.05, 1.6).setTransparent().setAlpha(0.6), disco(-0.05, 1.6).setTransparent().setAlpha(0.6)];
    hueco.add(this.discos);
    this.caja.add([mundo.addMesh(0, 0, 0, piedra.crear(mundo, `arco-${cual}`, { apoya: true }), 'materia-3d'), mundo.addMesh(0, 0, 0, luz.crear(mundo, `gema-${cual}`)).setLighting(false), hueco]);
    this.brillo = mundo.addBillboard(0, 0, 0, 'luz').setOrigin(0.5, 0.5).setSize(3.8, 4.2).setTint(e.halo).setLighting(false).setBlendMode('ADD').setVisible(false);
    this.luz = mundo.addLight(0, 1.6, 0, 9, e.halo, 0);
    this.caja.setVisible(false);
  }

  /** `lugar`: { x, y } o nada. `frente`: hacia dónde mira, así se lo ve de frente al llegar. */
  avanzar(lugar, frente, reloj) {
    if (Boolean(lugar) !== Boolean(this.puesto)) {
      this.puesto = lugar;
      this.caja.setVisible(Boolean(lugar));
      this.brillo.setVisible(Boolean(lugar));
      this.luz.setIntensity(lugar ? 2 : 0);
      if (lugar) {
        this.caja.setPosition(lugar.x, 0, lugar.y).setScale(TAMANIO, TAMANIO, TAMANIO).setRotation(0, Math.atan2(frente.x - lugar.x, frente.y - lugar.y), 0);
        this.brillo.setPosition(lugar.x, CENTRO * TAMANIO, lugar.y);
        this.luz.setPosition(lugar.x, 1.6, lugar.y);
      }
    }
    if (!lugar) return;
    this.discos[0].rotationZ = -reloj * 0.7;
    this.discos[1].rotationZ = -reloj * 1.5;
    this.discos[2].rotationZ = reloj * 1.5;
    this.brillo.setAlpha(0.3 + Math.sin(reloj * 2.2) * 0.07);
  }
}

/** Dos escalones y un arco de bloques sueltos, con una piedra más grande en la clave. */
function armarArco(m, f) {
  m.caja(0, 0, 0, 3.1, 0.14, 1.5, tono(PIEDRAS[2], f));
  m.caja(0, 0.14, 0, 2.6, 0.14, 1.05, tono(PIEDRAS[1], f));
  const BLOQUES = 15;
  const en = (a, k) => [Math.cos(a) * (ANCHO + k), Math.max(0.26, CENTRO + Math.sin(a) * (ALTO + k))];
  for (let i = 0; i < BLOQUES; i++) {
    const [a, b] = [i, i + 0.93].map((n) => Math.PI * (-0.32 + (n / BLOQUES) * 1.64));
    const clave = i === (BLOQUES - 1) / 2;
    const grueso = clave ? 0.52 : 0.34 + (i % 3) * 0.04;
    const fondo = clave ? 0.27 : 0.2 + (i % 2) * 0.03;
    const cara = (z) => [en(a, -0.02), en(a, grueso), en(b, grueso), en(b, -0.02)].map(([x, y]) => [x, y, z]);
    m.prisma(cara(-fondo), cara(fondo), tono(clave ? '#b9b2c6' : PIEDRAS[i % 3], f));
  }
}

/** Cuatro brazos que giran hacia un centro claro. */
function pintarRemolino(texturas, clave, { claro, velo, fondo }) {
  const L = 256;
  const lienzo = texturas.createCanvas(clave, L, L);
  const c = lienzo.getContext();
  c.translate(L / 2, L / 2);
  c.beginPath(); c.arc(0, 0, L / 2 - 2, 0, 7); c.clip();
  const g = c.createRadialGradient(0, 0, 8, 0, 0, L / 2);
  g.addColorStop(0, claro); g.addColorStop(0.2, velo); g.addColorStop(0.75, fondo); g.addColorStop(1, velo);
  c.fillStyle = g;
  c.fillRect(-L / 2, -L / 2, L, L);
  c.lineCap = 'round';
  for (let brazo = 0; brazo < 4; brazo++) for (let i = 0; i < 40; i++) {
    const k = 1 - i / 40;
    const a = brazo * (Math.PI / 2) + i * 0.095;
    c.globalAlpha = 0.12 + (1 - k) * 0.35;
    c.fillStyle = i % 5 < 2 ? claro : velo;
    c.beginPath(); c.ellipse(Math.cos(a) * k * 118, Math.sin(a) * k * 118, 5 + k * 17, 3 + k * 7, a + 1.25, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  lienzo.refresh();
}
