// La Oscuridad Eterna, en el centro de la cárcel. No se la puede matar: se la debilita, se la lleva hasta su celda y se la vuelve a cerrar.
// Suelta, camina hacia la salida por las puertas que abrió el héroe. La luz de la base la frena, y a oscuras casi no se la lastima.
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
/** El medio de la celda: de ahí salió y ahí tiene que volver. */
export const celda = (estado) => estado.lugares.eterna;

export function despertarEterna(estado) {
  estado.eternaPuesta = true;
  Object.assign(crearEnemigo(estado, 'eterna', celda(estado).x, celda(estado).y, 1), { dormida: true, carga: null, llamadas: 0, lluviaEn: 0, apagonEn: 0 });
}

export function pasoEterna(estado, dt, eventos) {
  const e = eterna(estado);
  if (!e) return estado.eternaPuesta ? ganar(estado, eventos) : undefined;
  [e.antesX, e.antesY] = [e.x, e.y];
  const h = vivo(estado);
  const d = h ? distancia(h, e) : Infinity;
  const { tiempo } = estado;
  if (e.rendida) return seguirLaLuz(estado, e, h, d, dt, eventos);
  const conLuz = alDescubierto(estado, e);
  if (e.dormida) {
    if (d > E.despierta && !conLuz) return;
    Object.assign(e, { dormida: false, lluviaEn: tiempo + 3, apagonEn: tiempo + 6, golpeEn: tiempo + 1, entereza: e.vidaMax * E.entereza.bolsa });
    eventos.push({ tipo: 'eternaDespierta', x: e.x, y: e.y });
  }
  if (e.entereza !== undefined) e.entereza = Math.min(e.vidaMax * E.entereza.bolsa, e.entereza + e.vidaMax * E.entereza.porSegundo * dt);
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
  escapar(estado, e, conLuz, dt);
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

/** Va hacia la salida hasta donde le da la cadena. Primero sale de la celda, haya luz o no; después, tu luz la frena. */
function escapar(estado, e, conLuz, dt) {
  const lejos = distancia(e, celda(estado));
  if (lejos > E.cadena || (conLuz && lejos > E.sale)) return;
  const { recorrido, lado } = estado;
  const [cx, cy] = [Math.round(e.x), Math.round(e.y)];
  if (!e.rumbo || distancia(e, e.rumbo) < 0.6) {
    // El medio del pasillo, unos pasos más cerca de la salida.
    const cerca = [];
    for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 5; x <= cx + 5; x++) {
      const r = recorrido[y * lado + x];
      if (x >= 0 && y >= 0 && x < lado && y < lado && r >= 0 && !bloqueada(estado, x, y)) cerca.push({ x, y, r });
    }
    const menor = Math.min(...cerca.map((p) => p.r));
    const punta = cerca.filter((p) => p.r < menor + 1.5);
    e.rumbo = { x: punta.reduce((t, p) => t + p.x, 0) / punta.length, y: punta.reduce((t, p) => t + p.y, 0) / punta.length };
  }
  andar(e, e.rumbo, E.velocidad * dt);
}

function andar(e, meta, paso) {
  const d = distancia(e, meta);
  if (d < 0.01) return;
  const f = Math.min(1, paso / d);
  e.x += (meta.x - e.x) * f;
  e.y += (meta.y - e.y) * f;
}

/** Sin vida no muere: queda sin fuerzas (la llama combate.js). */
export function rendir(estado, e, eventos) {
  Object.assign(e, { vida: e.vidaMax * 0.01, rendida: true, carga: null, rumbo: null });
  estado.vecesRendida = (estado.vecesRendida ?? 0) + 1;
  eventos.push({ tipo: 'eternaRinde', x: e.x, y: e.y });
}

/** Sin fuerzas busca lo único que la puede llenar: la brasa del héroe. Va detrás de él, y si tarda en volver a la celda, se recupera. */
function seguirLaLuz(estado, e, h, d, dt, eventos) {
  const centro = celda(estado);
  if (h && d <= E.sigueA && d > E.seArrima) andar(e, h, E.rendidaVa * dt);
  e.vida += (e.vidaMax * E.vuelve * dt) / E.aguanta;
  if (distancia(e, centro) <= E.adentro && (!h || distancia(h, centro) >= E.afuera)) {
    estado.enemigos = estado.enemigos.filter((o) => o !== e);
    estado.encerrada = { x: centro.x, y: centro.y };
    Object.assign(estado, { eternaPuesta: false });
    eventos.push({ tipo: 'eternaEncerrada', ...estado.encerrada });
    return ganar(estado, eventos);
  }
  if (e.vida < e.vidaMax * E.vuelve) return;
  Object.assign(e, { rendida: false, tope: e.vida, llamadas: 4, lluviaEn: estado.tiempo + 3, apagonEn: estado.tiempo + 5, golpeEn: estado.tiempo + 1 });
  eventos.push({ tipo: 'eternaSeSuelta', x: e.x, y: e.y });
}

function ganar(estado, eventos) {
  estado.eternaPuesta = false;
  estado.fase = 'victoria';
  eventos.push({ tipo: 'fin', fase: 'victoria' });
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
