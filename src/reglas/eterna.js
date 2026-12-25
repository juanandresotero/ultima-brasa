// La Oscuridad Eterna, al final del camino. No se mueve: lo que hay que mover es la luz. A oscuras casi no se la lastima.
import { ENEMIGOS } from '../datos.js';
import { tramoDe } from './camino.js';
import { atributos } from './atributos.js';
import { entero } from './azar.js';
import { daniarConstruccion } from './combate.js';
import { bloqueada, construccionEn, distancia } from './estado.js';
import { daniarHeroe, vivo } from './heroe.js';
import { fuentesDeLuz } from './luz.js';
import { nivelEn, sortearEnemigo } from './mundo.js';
import { crearEnemigo, multitud } from './oleadas.js';

const E = ENEMIGOS.eterna;
export const eterna = (estado) => estado.enemigos.find((e) => e.tipo === 'eterna');
/** ¿Le llega la luz de la base? La del héroe no alcanza. */
export const alDescubierto = (estado, e) => estado.luzBase[Math.round(e.y) * estado.lado + Math.round(e.x)] === 1;

export function despertarEterna(estado) {
  estado.eternaPuesta = true;
  Object.assign(crearEnemigo(estado, 'eterna', estado.lugares.eterna.x, estado.lugares.eterna.y, 1), { dormida: true, carga: null, llamadas: 0, lluviaEn: 0, apagonEn: 0 });
}

export function pasoEterna(estado, dt, eventos) {
  const e = eterna(estado);
  if (!e) {
    if (!estado.eternaPuesta) return;
    estado.eternaPuesta = false;
    estado.fase = 'victoria';
    eventos.push({ tipo: 'fin', fase: 'victoria' });
    return;
  }
  const h = vivo(estado);
  const d = h ? distancia(h, e) : Infinity;
  const { tiempo } = estado;
  const conLuz = alDescubierto(estado, e);
  if (e.dormida) {
    if (d > E.despierta && !conLuz) return;
    Object.assign(e, { dormida: false, lluviaEn: tiempo + 3, apagonEn: tiempo + 6, golpeEn: tiempo + 1 });
    eventos.push({ tipo: 'eternaDespierta', x: e.x, y: e.y });
  }
  // Cada caída del héroe le deja a ella la mitad de lo que le sacó: nadie queda trabado para siempre.
  if (!h && !e.contada) e.tope = (e.vida + (e.tope ?? e.vidaMax)) / 2;
  e.contada = !h;
  if (d > E.pierde && !conLuz) e.vida = Math.max(e.vida, Math.min(e.tope ?? e.vidaMax, e.vida + e.vidaMax * E.cura * dt)); // se cura si la dejan sola y a oscuras
  const furiosa = e.vida < e.vidaMax / 3;
  if (e.carga) {
    if (tiempo < e.carga.hasta) return;
    caer(estado, e, h, eventos);
    return;
  }
  if (e.llamadas < 4 && e.vida < e.vidaMax * (0.85 - e.llamadas * 0.2)) {
    e.llamadas++;
    llamar(estado, e);
    eventos.push({ tipo: 'eternaLlama', x: e.x, y: e.y });
  }
  if (tiempo >= e.apagonEn) {
    // Elige la luz más cercana y avisa: hay tiempo de correrse y de reparar.
    const blanco = fuentesDeLuz(estado).filter((c) => c !== estado.nucleo && c.tipo !== 'hoguera' && distancia(c, e) < E.apagon.alcance).sort((a, b) => distancia(a, e) - distancia(b, e))[0];
    e.apagonEn = tiempo + E.apagon.cada * (furiosa ? 0.65 : 1);
    if (blanco) {
      e.carga = { que: 'apagon', desde: tiempo, hasta: tiempo + E.apagon.aviso, radio: E.apagon.radio, puntos: [{ x: blanco.x, y: blanco.y }] };
      eventos.push({ tipo: 'eternaCarga', x: e.x, y: e.y, ax: blanco.x, ay: blanco.y });
      return;
    }
  }
  if (h && d < E.pierde && tiempo >= e.lluviaEn) {
    e.lluviaEn = tiempo + E.lluvia.cada * (furiosa ? 0.65 : 1);
    e.carga = { que: 'lluvia', desde: tiempo, hasta: tiempo + E.lluvia.aviso, radio: E.lluvia.radio, puntos: lluviaSobre(estado, h, E.lluvia.cuantos) };
    eventos.push({ tipo: 'dragonCarga', x: e.x, y: e.y });
    return;
  }
  if (h && d < E.golpe.alcance && tiempo >= e.golpeEn) {
    e.golpeEn = tiempo + E.golpe.cada;
    daniarHeroe(estado, E.golpe.danio * e.fuerza, eventos, e);
  }
}

/** Un lugar justo donde está y los demás alrededor. */
export function lluviaSobre(estado, { x, y }, cuantos) {
  return Array.from({ length: cuantos }, (_, i) => (i ? { x: Math.round(x) + entero(estado, -4, 4), y: Math.round(y) + entero(estado, -4, 4) } : { x: Math.round(x), y: Math.round(y) }));
}

function caer(estado, e, h, eventos) {
  const { que, puntos, radio } = e.carga;
  e.carga = null;
  eventos.push({ tipo: 'lluviaCae', x: puntos[0].x, y: puntos[0].y, puntos, radio, apagon: que === 'apagon' });
  if (h && puntos.some((p) => distancia(p, h) <= radio)) daniarHeroe(estado, (que === 'apagon' ? E.apagon.heroe : E.lluvia.danio) * e.fuerza, eventos, null, e);
  if (que === 'apagon') for (const c of [...estado.construcciones]) if (distancia(c, puntos[0]) <= radio) daniarConstruccion(estado, c, atributos(c).vidaMax * E.apagon.danio, eventos);
}

function llamar(estado, e) {
  for (let i = 0, van = 0; i < 90 && van < E.llama * multitud(estado); i++) {
    const [x, y] = [Math.round(e.x) + entero(estado, -9, 9), Math.round(e.y) + entero(estado, -9, 9)];
    if (bloqueada(estado, x, y) || construccionEn(estado, x, y) || distancia({ x, y }, e) < 3 || !tramoDe(estado, x, y)) continue;
    crearEnemigo(estado, sortearEnemigo(estado, x, y), x, y, nivelEn(estado, x, y));
    van++;
  }
}
