import { CONSTRUCCIONES, MAPA } from '../datos.js';
import { atributos } from '../reglas/atributos.js';
import { construccionEn } from '../reglas/estado.js';
import { radioLuz } from '../reglas/luz.js';
import { objetivo } from '../reglas/misiones.js';
import { barra, COLOR, figura, hacia, medio, poligono, T } from './base.js';
import { CRIATURAS } from './criaturas.js';
import { animarConstruccion, animarYacimiento } from './dibujos.js';
import { dibujarBolsa, dibujarHeroe, dibujarMascota } from './heroe.js';
import { dibujarOjos } from './oscuridad.js';

/** Mancha de luz con borde suave, para teñirla y repetirla. */
export function crearLuz(escena) {
  if (escena.textures.exists('luz')) return;
  const lienzo = escena.textures.createCanvas('luz', 256, 256);
  const ctx = lienzo.getContext();
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  lienzo.refresh();
}

/** `v.ver(x, y)` dice si una casilla entra en pantalla: lo que no se ve no se dibuja. */
export function dibujar(capas, estado, v) {
  const { obras, bichos, luces, frente, oscuridad, ambiente, modelos, criaturas } = capas;
  obras.clear();
  bichos.clear();
  frente.clear();
  const { ver, reloj } = v;
  modelos.empezar();
  for (const y of estado.yacimientos) {
    if (!ver(y.x, y.y) || construccionEn(estado, y.x, y.y)) continue;
    modelos.hallado(y.tipo, y.x, y.y);
    animarYacimiento(obras, y, reloj);
  }
  for (const h of estado.hallazgos ?? []) if (h.visto && ver(h.x, h.y) && !construccionEn(estado, h.x, h.y)) modelos.hallado(h.que === 'altar' ? 'altar' : 'ruina', h.x, h.y);
  for (const h of estado.hogueras ?? []) if (!h.encendida && ver(h.x, h.y)) modelos.hallado('apagada', h.x, h.y);
  const visibles = estado.construcciones.filter((c) => ver(c.x, c.y)).sort((a, b) => a.y - b.y);
  ambiente.dibujar(estado, visibles, v);
  for (const c of visibles) {
    modelos.construccion(estado, c, v.efectos.apuntado.get(c.id) ?? -Math.PI / 2);
    animarConstruccion(obras, c, v);
  }
  modelos.terminar();
  dibujarLuces(luces, estado, visibles, v);
  oscuridad.dibujar(frente, v);
  for (const m of estado.meteoritos) if (ver(m.x, m.y)) dibujarMeteorito(frente, m, reloj);
  criaturas.empezar();
  for (const e of estado.enemigos) if (ver(e.x, e.y)) dibujarEnemigo(criaturas, frente, estado, e, v);
  if (estado.piedra && !estado.piedra.rota) dibujarPiedra(frente, estado.piedra, reloj);
  if (estado.portal) dibujarPortal(frente, estado.portal, reloj);
  for (const l of estado.lagrimas ?? []) if (!l.tomada && ver(l.x, l.y)) dibujarLagrima(frente, l, reloj);
  for (const b of estado.balas ?? []) frente.fillStyle(COLOR.mal, 0.35).fillCircle(medio(b.x), medio(b.y), 13).fillStyle(COLOR.claro).fillCircle(medio(b.x), medio(b.y), 6);
  dibujarMascota(capas, estado, v);
  dibujarHeroe(capas, estado, v);
  criaturas.terminar();
  for (const b of estado.bolsas) if (ver(b.x, b.y)) dibujarBolsa(frente, b, reloj);
  for (const c of visibles) dibujarMedidores(frente, c);
  for (const e of v.efectos.lista) EFECTOS[e.clase](frente, e.datos, e.edad / e.dura);
  if (estado.fase === 'dia') dibujarAmenaza(frente, estado, reloj);
  if (estado.heroe) dibujarObjetivo(frente, objetivo(estado), v);
  if (v.elegida) dibujarSeleccion(frente, estado, v.elegida);
  if (v.venta && CONSTRUCCIONES[v.venta.tipo].costo) {
    frente.fillStyle(COLOR.mal, 0.35).fillRect(v.venta.x * T, v.venta.y * T, T, T);
    frente.lineStyle(2, COLOR.mal).strokeRect(v.venta.x * T, v.venta.y * T, T, T);
  }
  if (v.vistaPrevia) dibujarVistaPrevia(frente, estado, v.vistaPrevia);
}

// Color del resplandor. En Expansión solo brilla lo que da luz; en las noches de Oleadas, también las torres.
const BRILLO = { hielo: COLOR.hielo, farolHelado: COLOR.hielo, farolSanador: COLOR.vida, farolGuerra: COLOR.mal, tesla: 0x7fd4ff, esporas: 0x9be04b };
const PUNTOS_POR_CASILLA = 36;

function resplandor(estado, c) {
  const tipo = CONSTRUCCIONES[c.tipo];
  if (tipo.luz) return [BRILLO[c.tipo] ?? COLOR.brasa, radioLuz(estado, c.tipo) * PUNTOS_POR_CASILLA];
  if (estado.modo === 'expansion') return null;
  return tipo.cadencia ? [BRILLO[c.tipo] ?? 0xffb45e, 125] : tipo.familia === 'mina' ? [0xffb45e, 75] : null;
}

// Reutiliza las mismas imágenes en cada cuadro en vez de crear nuevas.
function dibujarLuces(grupo, estado, visibles, { oscuridad, reloj }) {
  const expansion = estado.modo === 'expansion';
  const fuerza = expansion ? 0.15 : 0.3 * oscuridad;
  const encendidas = fuerza > 0.01 ? visibles.map((c) => [c, resplandor(estado, c)]).filter(([, r]) => r) : [];
  while (grupo.getLength() < encendidas.length) grupo.create(0, 0, 'luz').setBlendMode(Phaser.BlendModes.ADD).setDepth(6);
  for (const [i, imagen] of grupo.getChildren().entries()) {
    imagen.setVisible(i < encendidas.length);
    if (i >= encendidas.length) continue;
    const [c, [color, radio]] = encendidas[i];
    const tamanio = radio * 2 * (1 + Math.sin(reloj * 4 + c.id) * 0.03);
    imagen.setPosition(medio(c.x), medio(c.y)).setDisplaySize(tamanio, tamanio).setTint(color).setAlpha(fuerza);
  }
}

function dibujarEnemigo(criaturas, frente, estado, e, { mezcla, reloj, efectos }) {
  const { r, ojos, mirada, pintar } = CRIATURAS[e.tipo];
  const x = medio(e.antesX + (e.x - e.antesX) * mezcla);
  const y = medio(e.antesY + (e.y - e.antesY) * mezcla);
  const camina = Math.hypot(e.x - e.antesX, e.y - e.antesY) > 0.002;
  const lado = efectos.mirarA(e.id, camina ? e.x - e.antesX : 0, Math.sign(estado.nucleo.x - e.x) || 1);
  const f = camina ? Math.floor(reloj * (e.tipo === 'rapido' ? 13 : 7) + e.id) % 4 : 0;
  criaturas.criatura(`c-${e.tipo}-${f}`, (c) => pintar(c, f), x, y, lado);
  dibujarOjos(frente, x + mirada[0] * lado, y + mirada[1], e.tipo === 'ella' ? (e.cargaHasta ? 8 : 4.5) : e.tipo === 'jefe' ? 3.4 : 1.9, ojos);
  const alto = y - r * 2;
  if (e.quietoHasta > estado.tiempo && e.nido) {
    const salto = Math.sin(reloj * 14) * 2;
    figura(frente, COLOR.mal, [x - 3, alto - 18 + salto], [x + 3, alto - 18 + salto], [x + 1.5, alto - 7 + salto], [x - 1.5, alto - 7 + salto]);
    frente.fillCircle(x, alto - 3 + salto, 2);
  }
  if (e.frenadoHasta > estado.tiempo) frente.lineStyle(2, COLOR.hielo, 0.8).strokeEllipse(x, y + 11, r * 2.2, r * 0.9);
  if (e.veneno) frente.fillStyle(0xe2579f).fillCircle(x + r, y - r, 3);
  if (e.vida < e.vidaMax) barra(frente, x, alto - 4, r * 1.6 + 6, e.vida / e.vidaMax, COLOR.mal);
}

function dibujarMedidores(g, c) {
  const a = atributos(c);
  const [x, y] = [medio(c.x), medio(c.y)];
  if (c.vida < a.vidaMax - 0.5) barra(g, x, y + 20, 32, c.vida / a.vidaMax, COLOR.vida);
  if (a.escudoMax && c.escudo < a.escudoMax) barra(g, x, y + 14, 32, c.escudo / a.escudoMax, COLOR.escudo);
}

const anillo = (color, radio) => (g, d, t) => {
  g.lineStyle(4 * (1 - t) + 1, color, 1 - t).strokeCircle(medio(d.x), medio(d.y), radio * T * Math.sqrt(t));
  g.lineStyle(2, color, (1 - t) * 0.5).strokeCircle(medio(d.x), medio(d.y), radio * T * Math.sqrt(t) * 0.75);
};

const EFECTOS = {
  flechas(g, d, t) {
    const x = d.x + (d.ax - d.x) * t;
    const y = d.y + (d.ay - d.y) * t;
    const a = Math.atan2(d.ay - d.y, d.ax - d.x);
    const [px, py] = hacia(medio(x), medio(y), a, 13);
    g.lineStyle(2.5, 0xfff1cf).lineBetween(medio(x), medio(y), px, py);
  },
  canon(g, d, t) {
    const [x, y] = [medio(d.x + (d.ax - d.x) * t), medio(d.y + (d.ay - d.y) * t)];
    g.fillStyle(COLOR.brasa, 0.4).fillCircle(x, y, 8);
    g.fillStyle(0x1b2022).fillCircle(x, y, 5);
  },
  hielo(g, d, t) {
    g.lineStyle(7, COLOR.hielo, 0.3 * (1 - t)).lineBetween(medio(d.x), medio(d.y) - 8, medio(d.ax), medio(d.ay));
    g.lineStyle(2.5, 0xe4f9ff, 1 - t).lineBetween(medio(d.x), medio(d.y) - 8, medio(d.ax), medio(d.ay));
  },
  explosion(g, d, t) {
    const r = d.radio * T * Math.sqrt(t);
    g.fillStyle(COLOR.brasa, 0.45 * (1 - t)).fillCircle(medio(d.x), medio(d.y), r);
    g.fillStyle(COLOR.claro, 0.5 * (1 - t)).fillCircle(medio(d.x), medio(d.y), r * 0.5);
    g.lineStyle(3, 0xffe2a1, 1 - t).strokeCircle(medio(d.x), medio(d.y), r);
  },
  muerte(g, d, t) {
    for (let i = 0; i < 7; i++) {
      const [x, y] = hacia(medio(d.x), medio(d.y), i * 0.9 + d.x, 6 + 24 * t);
      g.fillStyle(i % 2 ? CRIATURAS[d.que].color : 0x1a1418, 1 - t).fillCircle(x, y - t * 8, 5 * (1 - t));
    }
  },
  golpe(g, d, t) {
    g.lineStyle(2, d.escudo ? COLOR.escudo : COLOR.mal, 1 - t).strokeRect(d.x * T + 2, d.y * T + 2, T - 4, T - 4);
  },
  rayo(g, d, t) {
    let [px, py] = [medio(d.x), medio(d.y) - 27];
    for (const p of d.puntos) {
      const [qx, qy] = [medio(p.x), medio(p.y)];
      const largo = Math.hypot(qx - px, qy - py) || 1;
      let [ux, uy] = [px, py];
      for (let i = 1; i <= 5; i++) {
        const desvio = i === 5 ? 0 : Math.sin(i * 12.9 + p.x * 78.2 + Math.floor(t * 5) * 3.1) * 9;
        const vx = px + ((qx - px) * i) / 5 - ((qy - py) / largo) * desvio;
        const vy = py + ((qy - py) * i) / 5 + ((qx - px) / largo) * desvio;
        g.lineStyle(6, 0x7fd4ff, 0.3 * (1 - t)).lineBetween(ux, uy, vx, vy);
        g.lineStyle(2, 0xf2fbff, 1 - t).lineBetween(ux, uy, vx, vy);
        [ux, uy] = [vx, vy];
      }
      [px, py] = [qx, qy];
    }
  },
  fuego(g, d, t) {
    const r = d.radio * T * (0.45 + t * 0.55);
    g.fillStyle(COLOR.brasa, 0.2 * (1 - t)).fillCircle(medio(d.x), medio(d.y), r);
    g.lineStyle(3, 0xffc46b, 0.7 * (1 - t)).strokeCircle(medio(d.x), medio(d.y), r);
  },
  esporas(g, d, t) {
    for (let i = 0; i < 8; i++) {
      const [x, y] = hacia(medio(d.ax), medio(d.ay), i * 0.785 + d.ax, d.radio * T * Math.sqrt(t) * (0.4 + (i % 3) * 0.3));
      g.fillStyle(0x9be04b, 0.45 * (1 - t)).fillCircle(x, y - t * 10, 9 * (1 - t * 0.5));
    }
  },
  meteorito(g, d, t) {
    const cae = Math.min(1, t / 0.55);
    const [x, y] = [medio(d.x) + (1 - cae) * 300, medio(d.y) - (1 - cae) * 480];
    if (cae < 1) {
      g.lineStyle(9, 0xc58bff, 0.35).lineBetween(x, y, x + 75, y - 120);
      g.lineStyle(3, 0xf6e8ff, 0.9).lineBetween(x, y, x + 45, y - 72);
      g.fillStyle(0xffffff).fillCircle(x, y, 8);
    } else {
      const s = (t - 0.55) / 0.45;
      g.fillStyle(0xf6e8ff, 0.5 * (1 - s)).fillCircle(x, y, 60 * Math.sqrt(s));
      g.lineStyle(4, 0xc58bff, 1 - s).strokeCircle(x, y, 3.2 * T * Math.sqrt(s));
    }
  },
  espada(g, d, t) {
    g.lineStyle(5 * (1 - t) + 1, 0xfff1cf, 1 - t).beginPath();
    g.arc(medio(d.x), medio(d.y), 34, d.angulo - 1.1 + t * 0.5, d.angulo + 1.1);
    g.strokePath();
  },
  poder(g, d, t) {
    const [x, y] = [medio(d.x), medio(d.y)];
    const color = { destello: COLOR.claro, embestida: 0xffb658, desafio: COLOR.mal, paso: 0xc58bff, amanecer: COLOR.brasa }[d.id];
    if (d.id === 'embestida') {
      g.lineStyle(16 * (1 - t) + 1, color, 0.6 * (1 - t)).lineBetween(medio(d.desde.x), medio(d.desde.y), x, y);
      return;
    }
    const r = (d.radio ?? 1.6) * T * Math.sqrt(t);
    g.fillStyle(color, 0.3 * (1 - t)).fillCircle(x, y, r);
    g.lineStyle(5 * (1 - t) + 1, color, 1 - t).strokeCircle(x, y, r);
  },
  heroeCae: anillo(COLOR.mal, 2.5),
  heroeLibre: anillo(COLOR.brasa, 5),
  heroeVuelve: anillo(COLOR.claro, 2),
  poderNuevo: anillo(COLOR.claro, 6),
  portal: anillo(0xc58bff, 9),
  portalCruzado: anillo(COLOR.claro, 8),
  viaje: anillo(0xc58bff, 2.5),
  lagrima: anillo(COLOR.claro, 4),
  cofre: anillo(COLOR.oro, 1.5),
  guardia: anillo(COLOR.mal, 5),
  ellaDespierta: anillo(COLOR.mal, 13),
  ellaLlama: anillo(0xc58bff, 5),
  ellaMira(g, d, t) {
    g.lineStyle(16 * (1 - t) + 1, COLOR.claro, 1 - t).lineBetween(medio(d.x), medio(d.y) - 50, medio(d.ax), medio(d.ay));
  },
  pideMascota: anillo(COLOR.brasa, 6),
  mascotaLibre: anillo(COLOR.brasa, 3),
  animo: anillo(COLOR.brasa, 2.2),
  oleadaPiedra: anillo(COLOR.mal, 10),
  piedraAviso: anillo(COLOR.mal, 5),
  piedraRota: anillo(COLOR.claro, 7),
  regreso: anillo(0x8f4b9e, 3.5),
  recogido: anillo(0xc58bff, 1.6),
  nivel: anillo(COLOR.brasa, 0.95),
  despertar: anillo(COLOR.mal, 4),
  hallazgo: anillo(COLOR.oro, 2.5),
  hoguera: anillo(COLOR.brasa, 11),
  agotada: anillo(COLOR.oro, 1),
  destruida(g, d, t) {
    for (let i = 0; i < 8; i++) {
      const [x, y] = hacia(medio(d.x), medio(d.y), i * 0.8, 8 + 30 * t);
      poligono(g, i % 2 ? COLOR.losa : 0x3b2616, x, y, 6 * (1 - t), 4, t * 5 + i, 1 - t);
    }
  },
};

// Se ve por encima de la oscuridad: una aguja negra con grietas que laten.
function dibujarPiedra(g, p, reloj) {
  const [x, y] = [medio(p.x), medio(p.y)];
  const late = 0.6 + Math.sin(reloj * (p.golpeada ? 9 : 2.5)) * 0.4;
  g.fillStyle(COLOR.mal, 0.08 + late * 0.1).fillCircle(x, y - 6, 34);
  figura(g, 0x3a1a22, [x - 17, y + 13], [x - 13, y - 14], [x - 3, y - 36], [x + 9, y - 21], [x + 17, y + 13]);
  figura(g, 0x0a080c, [x - 14, y + 11], [x - 11, y - 13], [x - 3, y - 32], [x + 7, y - 19], [x + 14, y + 11]);
  g.lineStyle(2, COLOR.mal, late);
  g.lineBetween(x - 3, y - 26, x + 1, y - 13).lineBetween(x + 1, y - 13, x - 6, y - 2).lineBetween(x - 6, y - 2, x + 3, y + 9).lineBetween(x + 1, y - 13, x + 8, y - 7);
  if (p.vida < p.vidaMax) barra(g, x, y - 46, 44, p.vida / p.vidaMax, COLOR.mal);
}

/** Dos aros que giran sobre un velo violeta. */
function dibujarPortal(g, p, reloj) {
  const [x, y] = [medio(p.x), medio(p.y) - 14];
  g.fillStyle(0x000000, 0.4).fillEllipse(x, y + 40, 60, 16);
  g.fillStyle(0xc58bff, 0.14 + Math.sin(reloj * 3) * 0.04).fillEllipse(x, y, 92, 112);
  g.fillStyle(0x2a1448, 0.95).fillEllipse(x, y, 50, 72);
  g.fillStyle(0xe4d2ff, 0.55).fillEllipse(x, y, 22 + Math.sin(reloj * 2) * 6, 42 + Math.sin(reloj * 2) * 8);
  g.lineStyle(6, 0xffb347).strokeEllipse(x, y, 56, 80);
  g.lineStyle(2.5, 0xffe9bd).strokeEllipse(x, y, 56, 80);
  for (let i = 0; i < 6; i++) { const a = reloj * 0.8 + i * 1.047; poligono(g, 0xffe9bd, x + Math.cos(a) * 28, y + Math.sin(a) * 40, 5, 4, a); }
}

function dibujarLagrima(g, l, reloj) {
  const [x, y] = [medio(l.x), medio(l.y) - 8 + Math.sin(reloj * 2) * 3];
  const late = (reloj * 0.6) % 1;
  g.lineStyle(2, COLOR.claro, 0.8 * (1 - late)).strokeCircle(x, y, 12 + late * 36);
  g.fillStyle(0xffe27a, 0.25).fillCircle(x, y, 20);
  figura(g, 0x7a4a10, [x, y - 17], [x + 10, y + 2], [x, y + 13], [x - 10, y + 2]);
  figura(g, 0xffe27a, [x, y - 13], [x + 7, y + 2], [x, y + 9], [x - 7, y + 2]);
  figura(g, 0xffffff, [x, y - 13], [x, y + 9], [x - 7, y + 2]);
}

/** Marca el objetivo de la misión; si queda fuera de pantalla, una flecha en el borde dice hacia dónde. */
function dibujarObjetivo(g, o, { vista: w, reloj }) {
  if (!o) return;
  const [x, y] = [medio(o.x), medio(o.y)];
  const z = w.width / innerWidth; // para que la flecha mida igual con cualquier acercamiento
  const [x0, x1, y0, y1] = [w.x + 250 * z, w.right - 50 * z, w.y + 150 * z, w.bottom - 100 * z];
  const salto = Math.sin(reloj * 4) * 5 * z;
  if (x >= w.x && x <= w.right && y >= w.y + 70 * z && y <= w.bottom) {
    const alto = y - 58 + salto;
    figura(g, 0x1c1612, [x - 13, alto - 14], [x + 13, alto - 14], [x, alto + 7]);
    figura(g, COLOR.brasa, [x - 9, alto - 12], [x + 9, alto - 12], [x, alto + 3]);
    return;
  }
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const a = Math.atan2(y - cy, x - cx);
  const f = Math.min((x1 - x0) / 2 / Math.abs(Math.cos(a) || 1e-6), (y1 - y0) / 2 / Math.abs(Math.sin(a) || 1e-6));
  const [px, py] = hacia(cx, cy, a, f + salto);
  for (const [r, color] of [[25, 0x1c1612], [18, COLOR.brasa]]) figura(g, color, hacia(px, py, a, r * z), hacia(px, py, a + 2.4, r * z), hacia(px, py, a - 2.4, r * z));
}

/** Flechas en los bordes por donde va a venir la próxima oleada. */
function dibujarAmenaza(g, estado, reloj) {
  g.fillStyle(COLOR.mal, 0.55 + Math.sin(reloj * 3) * 0.25);
  const { x, y } = estado.nucleo;
  for (const borde of estado.bordes) {
    const a = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][borde];
    for (const lado of [-3, 0, 3]) {
      const [cx, cy] = hacia(medio(x), medio(y), a, 9 * T);
      const [bx, by] = hacia(cx, cy, a + Math.PI / 2, lado * T * 0.7);
      const [px, py] = hacia(bx, by, a, -20);
      const [qx, qy] = hacia(bx, by, a + Math.PI / 2, 13);
      const [rx, ry] = hacia(bx, by, a - Math.PI / 2, 13);
      g.fillTriangle(px, py, qx, qy, rx, ry);
    }
  }
}

function dibujarSeleccion(g, estado, c) {
  g.lineStyle(2, 0xffe2a1).strokeRect(c.x * T, c.y * T, T, T);
  const { alcance } = atributos(c);
  const { aura, luz } = CONSTRUCCIONES[c.tipo];
  if (alcance) circuloAlcance(g, c.x, c.y, alcance);
  if (aura) circuloAlcance(g, c.x, c.y, aura.radio, 0.1);
  else if (luz && estado.modo === 'expansion') circuloAlcance(g, c.x, c.y, radioLuz(estado, c.tipo), 0.04);
}

// Se dibuja por encima de la oscuridad: un meteorito lejano se ve brillar y tienta a ir a buscarlo.
function dibujarMeteorito(g, m, reloj) {
  const [x, y] = [medio(m.x), medio(m.y)];
  const pulso = (reloj * 0.6 + m.x * 0.37) % 1;
  g.fillStyle(0xc58bff, 0.16).fillCircle(x, y, 24);
  g.lineStyle(2, 0xc58bff, 0.7 * (1 - pulso)).strokeCircle(x, y, 12 + pulso * 34);
  poligono(g, 0x1d1826, x, y + 3, 14, 7, 0.3);
  poligono(g, 0x5a4a78, x - 1, y, 11, 7, 0.3);
  poligono(g, 0xe9d2ff, x - 1, y - 1, 5, 4, reloj * 1.5);
}

function circuloAlcance(g, x, y, alcance, alfa = 0.08) {
  g.fillStyle(0xffe2a1, alfa).fillCircle(medio(x), medio(y), alcance * T);
  g.lineStyle(1.5, 0xffe2a1, 0.6).strokeCircle(medio(x), medio(y), alcance * T);
}

function dibujarVistaPrevia(g, estado, { que, x, y, valida }) {
  if (estado.modo !== 'expansion') {
    g.lineStyle(1, 0xffe2a1, 0.22);
    for (const c of estado.construcciones) {
      if (CONSTRUCCIONES[c.tipo].familia !== 'muro') g.strokeCircle(medio(c.x), medio(c.y), MAPA.alcanceConstruir * T);
    }
  }
  const color = valida ? COLOR.vida : COLOR.mal;
  g.fillStyle(color, 0.35).fillRect(x * T, y * T, T, T);
  g.lineStyle(2, color).strokeRect(x * T, y * T, T, T);
  const { alcance, alcanceMin, luz, aura } = CONSTRUCCIONES[que];
  if (alcance) circuloAlcance(g, x, y, alcance);
  if (alcanceMin) g.lineStyle(1.5, COLOR.mal, 0.6).strokeCircle(medio(x), medio(y), alcanceMin * T);
  if (luz) circuloAlcance(g, x, y, radioLuz(estado, que), 0.13);
  if (aura && !luz) circuloAlcance(g, x, y, aura.radio, 0.1);
}
