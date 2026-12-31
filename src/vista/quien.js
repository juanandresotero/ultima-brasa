// Lo que está bajo el mouse: su nombre y su vida, en un cartelito que lo sigue. Solo lo que se ve: de lo que está a oscuras no dice nada.
import { ENEMIGOS } from '../datos.js';
import { atributos } from '../reglas/atributos.js';
import { construccionEn, dentro } from '../reglas/estado.js';
import { atributosHeroe, evolucion } from '../reglas/heroe.js';
import { iluminada } from '../reglas/luz.js';
import { T } from './base.js';
import { CRIATURAS, GUERRERO, TAM_ENEMIGO } from './criaturas.js';
import { nombreDe } from './mejoras.js';

const VUELO = 0.6; // casillas: los que vuelan se dibujan más arriba de donde están
const HEROE = { r: 13, tam: 1 };

/** Si el punto cae sobre el dibujo de alguien parado en (x, y): a qué distancia de su medio; si no, null. `r` y `tam`, los de su dibujo; el punto, en casillas. */
function sobre(p, x, y, { r, tam = 1 }, sube = 0) {
  const [ancho, alto] = [Math.max(0.45, (r * tam) / T), (2 * r * tam) / T + 0.15];
  const [dx, dy] = [p.x - x, p.y - (y - sube)];
  return Math.abs(dx) <= ancho && dy <= 0.45 && dy >= -alto ? Math.hypot(dx, dy + alto / 2) : null;
}

/**
 * Qué hay en ese punto del mapa: { nombre, vida, vidaMax, bando }, o null. `p`, en casillas y con decimales (3 es el medio de la casilla 3).
 * Primero los que andan (el más cercano al mouse) y, si no hay nadie, lo construido en esa casilla.
 */
export function loQueHay(estado, p) {
  const [x, y] = [Math.round(p.x), Math.round(p.y)];
  if (!dentro(estado, x, y) || !iluminada(estado, x, y)) return null;
  let mejor = null;
  const probar = (d, nombre, vida, vidaMax, bando) => { if (d !== null && nombre && vidaMax > 0 && d < (mejor?.d ?? Infinity)) mejor = { d, nombre, vida: Math.max(0, vida), vidaMax, bando }; };
  for (const e of estado.enemigos) {
    const C = CRIATURAS[e.tipo];
    if (!C || !(e.vida > 0)) continue;
    probar(sobre(p, e.x, e.y, { r: C.r, tam: (C.tam ?? TAM_ENEMIGO) * (e.rendida ? 0.55 : 1) }, C.aleteo ? VUELO : 0), ENEMIGOS[e.tipo].nombre, e.vida, e.vidaMax, 'mal');
  }
  for (const s of [...(estado.soldados ?? []), ...(estado.salvados ?? [])]) probar(sobre(p, s.x, s.y, GUERRERO), s.nombre ?? 'Guerrero', s.vida, s.vidaMax, 'bien');
  const h = estado.heroe;
  if (h && !h.cautivo && !h.muertoHasta && !h.primera) probar(sobre(p, h.x, h.y, HEROE, h.volando ? VUELO : 0), h.nombre || evolucion(h).nombre, h.vida, atributosHeroe(h).vidaMax, 'bien');
  if (mejor) return mejor;
  const c = construccionEn(estado, x, y);
  if (c) probar(0, nombreDe(estado, c.tipo), c.vida, atributos(c).vidaMax, 'bien');
  const piedra = estado.piedra;
  if (!c && piedra && !piedra.rota && piedra.x === x && piedra.y === y) probar(0, 'La piedra oscura', piedra.vida, piedra.vidaMax, 'mal');
  return mejor;
}

/** El guerrero de una torre que está en ese punto, si no hay nada construido ahí. `p`, en casillas y con decimales. */
export function guerreroEn(estado, p) {
  if (construccionEn(estado, Math.round(p.x), Math.round(p.y))) return null;
  const cerca = (estado.soldados ?? []).filter((s) => s.vida > 0).map((s) => [sobre(p, s.x, s.y, GUERRERO), s]).filter(([d]) => d !== null);
  return cerca.sort(([a], [b]) => a - b)[0]?.[1] ?? null;
}

const miles = (n) => String(Math.ceil(n)).replace(/\B(?=(\d{3})+$)/g, '.');

export class Quien {
  /** `lienzo`: el del juego. Encima de un botón o de una ventana no hay nada que nombrar. */
  constructor(lienzo) {
    this.caja = document.getElementById('quien');
    [this.nombre, this.barra, this.cuenta] = ['b', 'u', 'span'].map((s) => this.caja.querySelector(s));
    this.mouse = null; // dónde está, mientras anda sobre el juego
    document.addEventListener('pointermove', (e) => {
      this.mouse = e.pointerType === 'mouse' && e.target === lienzo ? { x: e.clientX, y: e.clientY } : null;
      if (!this.mouse) this.ver(null);
    });
    document.documentElement.addEventListener('pointerleave', () => { this.mouse = null; this.ver(null); });
  }

  /** `que`: lo que devuelve loQueHay, o null para esconderlo. */
  ver(que) {
    if (!que || !this.mouse) { if (!this.caja.hidden) this.caja.hidden = true; return; }
    const cuenta = `${miles(que.vida)} / ${miles(que.vidaMax)}`;
    if (this.nombre.textContent !== que.nombre) this.nombre.textContent = que.nombre;
    if (this.cuenta.textContent !== cuenta) {
      this.cuenta.textContent = cuenta;
      this.barra.style.width = `${Math.min(100, (que.vida / que.vidaMax) * 100)}%`;
    }
    this.caja.dataset.bando = que.bando;
    this.caja.hidden = false;
    const { offsetWidth: ancho, offsetHeight: alto } = this.caja;
    const x = Math.min(innerWidth - ancho - 8, this.mouse.x + 18);
    const y = this.mouse.y + 24 + alto > innerHeight - 8 ? this.mouse.y - alto - 14 : this.mouse.y + 24;
    this.caja.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
}
