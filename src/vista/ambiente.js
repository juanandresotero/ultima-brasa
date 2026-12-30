import { CONSTRUCCIONES, ENEMIGOS } from '../datos.js';
import { daLuz } from '../reglas/luz.js';
import { COLOR, T, medio } from './base.js';
import { FUERA } from './oscuridad.js';

const BRASAS = 46;
const LARGO_SOMBRA = { min: 13, porCasilla: 3.2, max: 36 };

/** Lo que da profundidad: sombras que escapan de la luz, tierra gastada, niebla y brasas flotando. */
export class Ambiente {
  constructor(escena) {
    this.escena = escena;
    if (!escena.textures.exists('niebla')) crearNiebla(escena);
    this.sombras = escena.add.graphics().setDepth(2.4);
    this.patios = escena.add.group();
    this.direcciones = new Map(); // casilla -> sombra ya calculada; se vacía cuando cambia el mapa
    // Dos capas a distinta velocidad: al moverse una sobre la otra parece que tiene volumen.
    this.nieblas = [0.1, 0.075].map((alfa, i) => escena.add.tileSprite(0, 0, 10, 10, 'niebla').setOrigin(0).setDepth(5.5).setAlpha(alfa).setTint(i ? 0x9fb4d8 : 0x7f93a8));
    // Sombras de nubes que cruzan el día de Oleadas: pasan por encima de todo.
    this.nubes = escena.add.tileSprite(0, 0, 10, 10, 'niebla').setOrigin(0).setDepth(4.5).setTint(0x04070c).setTileScale(2.6).setVisible(false);
    this.brasas = Array.from({ length: BRASAS }, () => ({
      imagen: escena.add.image(0, 0, 'luz').setBlendMode(Phaser.BlendModes.ADD).setDepth(6.5).setVisible(false), edad: Math.random() * 4, dura: 0,
    }));
  }

  armar(estado) {
    this.luces = null;
    const expansion = estado.modo === 'expansion';
    const mas = estado.huella ? 0 : FUERA * T; // sigue por fuera del mapa, igual que la oscuridad: si no, se ve dónde termina
    for (const n of this.nieblas) n.setVisible(expansion).setPosition(-mas, -mas).setSize(estado.lado * T + mas * 2, estado.lado * T + mas * 2);
    this.nubes.setVisible(!expansion).setSize(estado.lado * T, estado.lado * T);
  }

  avanzar(estado, segundos, ver) {
    if (this.version !== estado.versionMapa || !this.luces) {
      this.version = estado.versionMapa;
      this.direcciones.clear();
      this.luces = estado.construcciones.filter(daLuz);
    }
    this.nubes.tilePositionX += segundos * 5;
    this.nubes.tilePositionY += segundos * 2;
    this.nieblas[0].tilePositionX += segundos * 9;
    this.nieblas[1].tilePositionX -= segundos * 14;
    this.nieblas[1].tilePositionY += segundos * 5;
    const cerca = this.luces.filter((c) => ver(c.x, c.y));
    for (const b of this.brasas) {
      b.edad += segundos;
      if (b.edad >= b.dura) {
        b.imagen.setVisible(cerca.length > 0);
        if (!cerca.length) continue;
        const c = cerca[Math.floor(Math.random() * cerca.length)];
        const [a, d] = [Math.random() * 6.3, Math.random() * CONSTRUCCIONES[c.tipo].luz * T * 0.6];
        Object.assign(b, { edad: 0, dura: 3 + Math.random() * 4, x: medio(c.x) + Math.cos(a) * d, y: medio(c.y) + Math.sin(a) * d, deriva: (Math.random() - 0.5) * 26, tam: 5 + Math.random() * 9 });
        b.imagen.setTint(Math.random() < 0.7 ? COLOR.brasa : COLOR.claro).setDisplaySize(b.tam, b.tam);
      }
      const f = b.edad / b.dura;
      b.imagen.setPosition(b.x + b.deriva * f + Math.sin(b.edad * 2 + b.deriva) * 6, b.y - f * 70).setAlpha(Math.sin(f * Math.PI) * 0.8);
    }
  }

  /** Sombra de algo parado en (x, y): va para el lado contrario de la luz más cercana. */
  sombra(x, y, ancho, alto = 1) {
    const puntos = this.calcular(x, y, ancho, alto);
    if (puntos) this.volcar(puntos);
  }

  /** Lo mismo para lo que no se mueve: se calcula una sola vez. */
  sombraFija(x, y, ancho, alto) {
    const clave = `${x},${y}`;
    if (!this.direcciones.has(clave)) this.direcciones.set(clave, this.calcular(x, y, ancho, alto));
    const puntos = this.direcciones.get(clave);
    if (puntos) this.volcar(puntos);
  }

  /** La sombra, en tres triángulos: como figura entera, el motor la recorta punto por punto en cada cuadro, y con una base grande son cientos. */
  volcar([a, b, c, d, e]) {
    this.sombras.fillStyle(0x03050a, 0.3).fillTriangle(a.x, a.y, b.x, b.y, e.x, e.y).fillTriangle(b.x, b.y, d.x, d.y, e.x, e.y).fillTriangle(b.x, b.y, c.x, c.y, d.x, d.y);
  }

  calcular(x, y, ancho, alto) {
    let cerca = null;
    let d = Infinity;
    for (const c of this.luces) {
      const e = (c.x - x) ** 2 + (c.y - y) ** 2;
      if (e < d) [cerca, d] = [c, e];
    }
    d = Math.sqrt(d);
    if (!cerca || d < 0.3) return null;
    const [ux, uy] = [(x - cerca.x) / d, (y - cerca.y) / d];
    const largo = Math.min(LARGO_SOMBRA.max, LARGO_SOMBRA.min + d * LARGO_SOMBRA.porCasilla) * alto;
    const [bx, by] = [medio(x), medio(y) + 6];
    const [px, py] = [-uy * ancho, ux * ancho];
    const [tx, ty] = [bx + ux * (largo + ancho * 0.6), by + uy * (largo + ancho * 0.6)];
    return [
      { x: bx + px, y: by + py }, { x: tx + px * 0.7, y: ty + py * 0.7 }, { x: tx + ux * 5, y: ty + uy * 5 }, { x: tx - px * 0.7, y: ty - py * 0.7 }, { x: bx - px, y: by - py },
    ];
  }

  dibujar(estado, visibles, { ver, mezcla, oscuridad }) {
    this.sombras.clear();
    this.nubes.setAlpha(0.5 * (1 - oscuridad));
    // La tierra se gasta donde construís: une las construcciones vecinas en un mismo patio.
    while (this.patios.getLength() < visibles.length) this.patios.create(0, 0, 'luz').setDepth(2.3).setTint(0x2e2215).setAlpha(0.62).setDisplaySize(112, 90);
    for (const [i, imagen] of this.patios.getChildren().entries()) {
      const c = visibles[i];
      imagen.setVisible(Boolean(c));
      if (c) imagen.setPosition(medio(c.x), medio(c.y) + 4);
    }
    for (const c of visibles) this.sombraFija(c.x, c.y, CONSTRUCCIONES[c.tipo].familia === 'muro' ? 15 : 13, CONSTRUCCIONES[c.tipo].familia === 'muro' ? 0.7 : 1);
    for (const y of estado.yacimientos) for (const i of y.casillas ?? [y.y * estado.lado + y.x]) if (!estado.casillas[i] && ver(i % estado.lado, Math.floor(i / estado.lado))) this.sombraFija(i % estado.lado, Math.floor(i / estado.lado), 12, 0.8);
    for (const e of estado.enemigos) if (ver(e.x, e.y)) this.sombra(e.antesX + (e.x - e.antesX) * mezcla, e.antesY + (e.y - e.antesY) * mezcla, e.tipo === 'jefe' || ENEMIGOS[e.tipo].guardian || ENEMIGOS[e.tipo].semi ? 20 : e.tipo === 'dragon' ? 34 : 8, 0.7);
    const h = estado.heroe;
    if (h && !h.muertoHasta) this.sombra(h.antesX + (h.x - h.antesX) * mezcla, h.antesY + (h.y - h.antesY) * mezcla, 8, 0.8);
  }
}

function crearNiebla(escena) {
  const L = 512;
  const lienzo = escena.textures.createCanvas('niebla', L, L);
  const c = lienzo.getContext();
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [Math.random() * L, Math.random() * L, 60 + Math.random() * 90];
    // Repetido en los bordes para que no se note la unión.
    for (const dx of [-L, 0, L]) for (const dy of [-L, 0, L]) {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, 'rgba(255,255,255,0.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  lienzo.refresh();
}
