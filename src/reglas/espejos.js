// Los espejos del tercer pabellón. La luz de una hoguera encendida viaja de espejo en espejo, por las vueltas del pasillo, hasta la que
// sigue. Cada uno se gira quedándose al lado; cuando su rayo pega en el que sigue, se traba y pasa a ser una construcción más:
// alumbra, se puede defender, y si la rompen hay que volver a girarlo.
import { ESPEJOS as E } from '../datos.js';
import { atributos } from './atributos.js';
import { tramoDe } from './camino.js';
import { agregarConstruccion, construccionEn, distancia, indice } from './estado.js';
import { vivo } from './heroe.js';
import { nivelEn, sortearEnemigo } from './mundo.js';
import { crearEnemigo, multitud } from './oleadas.js';

const LIBRE = 0;
const MONTE = 1;

/** El rayo pasa por encima de todo menos de las paredes. */
export function pasaLaLuz({ terreno, lado }, a, b) {
  const pasos = Math.ceil(distancia(a, b) * 3);
  for (let i = 1; i < pasos; i++) if (terreno[Math.round(a.y + ((b.y - a.y) * i) / pasos) * lado + Math.round(a.x + ((b.x - a.x) * i) / pasos)] === MONTE) return false;
  return true;
}

/** Dónde van: los menos posibles para que cada uno vea al que sigue. `desde` y `hasta` son las dos hogueras. */
export function lugaresDeEspejos(estado, desde, hasta) {
  const { lado, terreno } = estado;
  const tramo = estado.hogueras.indexOf(hasta) + 1;
  const ocupado = new Set([...estado.hallazgos, ...estado.hogueras, ...estado.yacimientos, ...estado.construcciones].map((o) => indice(estado, o.x, o.y)));
  const nodos = [];
  for (let y = 3; y < lado - 3; y += 2) for (let x = 3; x < lado - 3; x += 2) {
    if (tramoDe(estado, x, y) !== tramo || ocupado.has(indice(estado, x, y)) || distancia({ x, y }, hasta) < 7) continue;
    if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => terreno[indice(estado, x + i, y + j)] === LIBRE)) nodos.push({ x, y, de: null, visto: false });
  }
  const buscar = (ve) => {
    for (const n of nodos) Object.assign(n, { de: null, visto: false });
    for (let ronda = [desde]; ronda.length;) {
      const llega = ronda.filter((p) => p !== desde && distancia(p, hasta) <= E.largo && ve(p, hasta)).sort((a, b) => distancia(a, hasta) - distancia(b, hasta))[0];
      if (llega) {
        const fila = [];
        for (let p = llega; p !== desde; p = p.de) fila.unshift({ x: p.x, y: p.y });
        return fila;
      }
      const siguiente = [];
      for (const p of ronda) for (const n of nodos) {
        if (n.visto || distancia(p, n) > E.largo || distancia(p, n) < E.corto || !ve(p, n)) continue;
        Object.assign(n, { visto: true, de: p });
        siguiente.push(n);
      }
      ronda = siguiente;
    }
    return null;
  };
  // Si las rocas no dejan ningún camino a la vista, el rayo las cruza: mejor eso que una historia trabada.
  return buscar((a, b) => pasaLaLuz(estado, a, b)) ?? buscar(() => true) ?? [];
}

export function ponerEspejos(estado, eventos) {
  const [desde, hasta] = [estado.hogueras[1], estado.hogueras[2]];
  const lugares = lugaresDeEspejos(estado, desde, hasta);
  const puntos = [desde, ...lugares, hasta];
  estado.espejos = lugares.map((l, i) => {
    const a = (p) => Math.atan2(p.y - l.y, p.x - l.x);
    const meta = a(puntos[i + 2]);
    // Arranca mirando para otro lado, siempre a la misma vuelta de distancia: todos cuestan parecido.
    return { ...l, meta, giro: meta - (i % 2 ? -1 : 1) * E.vuelta, puesto: false, ataco: false };
  });
  eventos.push({ tipo: 'espejos', ...(lugares[0] ?? hasta), cuantos: lugares.length });
}

/** El que hay que girar ahora: el primero al que le llega la luz y no está en su lugar. */
export const espejoDeTurno = (estado) => estado.espejos?.find((m) => !m.puesto) ?? null;
export const rayoCompleto = (estado) => Boolean(estado.espejos) && !espejoDeTurno(estado);

export function pasoEspejos(estado, dt, eventos) {
  if (!estado.espejos || estado.rayoLlego) return;
  const turno = estado.espejos.findIndex((m) => !m.puesto);
  for (const [i, m] of estado.espejos.entries()) {
    const c = m.puesto && construccionEn(estado, m.x, m.y);
    // El rayo cuida a los que ya dejó atrás, y al que hubo que acomodar dos veces: se defiende el último, no la fila entera ni para siempre.
    if (c?.tipo === 'espejoLuz' && (i < turno - 1 || m.roto)) c.vida = Math.max(c.vida, atributos(c).vidaMax);
    if (!m.puesto || c?.tipo === 'espejoLuz') continue;
    Object.assign(m, { puesto: false, roto: true, giro: m.meta - E.vuelta * E.roto }); // lo rompieron: hay que acomodarlo de nuevo, pero menos
    eventos.push({ tipo: 'espejoRoto', x: m.x, y: m.y });
  }
  const m = espejoDeTurno(estado);
  if (!m) {
    estado.rayoLlego = true;
    eventos.push({ tipo: 'rayoLlega', x: estado.hogueras[2].x, y: estado.hogueras[2].y });
    return;
  }
  const h = vivo(estado);
  m.gira = Boolean(h) && distancia(h, m) <= E.cerca;
  if (!m.gira) return;
  if (!m.ataco) {
    m.ataco = true;
    eventos.push({ tipo: 'espejoGira', x: m.x, y: m.y, cantidad: emboscar(estado, m, { cuantos: E.atacan, entre: E.salen }) });
  }
  const falta = m.meta - m.giro;
  const paso = E.gira * dt;
  if (Math.abs(falta) > paso) { m.giro += Math.sign(falta) * paso; return; }
  Object.assign(m, { giro: m.meta, puesto: true, gira: false });
  agregarConstruccion(estado, 'espejoLuz', m.x, m.y);
  eventos.push({ tipo: 'espejoPuesto', x: m.x, y: m.y, faltan: estado.espejos.filter((o) => !o.puesto).length });
}

/** Salen de lo oscuro, por los dos lados del pasillo, y van derecho al héroe. `entre`: a qué distancias de `m`. Donde hay luz no salen. */
export function emboscar(estado, m, { cuantos: base, entre: [min, max] }) {
  const { recorrido, terreno, lado } = estado;
  const aca = recorrido[indice(estado, m.x, m.y)];
  const lugares = [];
  for (let y = Math.max(0, m.y - max); y <= Math.min(lado - 1, m.y + max); y++) for (let x = Math.max(0, m.x - max); x <= Math.min(lado - 1, m.x + max); x++) {
    const i = indice(estado, x, y);
    const d = distancia({ x, y }, m);
    if (terreno[i] === LIBRE && !estado.luzBase[i] && d >= min && d <= max && Math.abs(recorrido[i] - aca) < max * 1.3 && !construccionEn(estado, x, y)) lugares.push({ x, y });
  }
  if (!lugares.length) return 0;
  // Si ya hay muchos encima, solo completa: la dificultad es girarlo peleando, no una montaña de monstruos.
  const cuantos = Math.max(0, Math.round(base * multitud(estado)) - estado.enemigos.filter((e) => distancia(e, m) <= min).length);
  for (let i = 0; i < cuantos; i++) {
    const p = lugares[Math.floor(((i + 0.5) / cuantos) * lugares.length)];
    crearEnemigo(estado, sortearEnemigo(estado, p.x, p.y), p.x, p.y, nivelEn(estado, p.x, p.y)).acosa = true;
  }
  return cuantos;
}

/** De dónde a dónde se ve el rayo: cada trecho [desde, hasta]. El último sale del espejo de turno y termina donde choca. */
export function rayo(estado) {
  if (!estado.espejos?.length) return [];
  const trechos = [];
  let desde = estado.hogueras[1];
  for (const m of estado.espejos) {
    trechos.push([desde, m]);
    desde = m;
    if (!m.puesto) { trechos.push([m, dondeChoca(estado, m, m.giro)]); return trechos; }
  }
  trechos.push([desde, estado.hogueras[2]]);
  return trechos;
}

function dondeChoca({ terreno, lado }, { x, y }, angulo) {
  const [ux, uy] = [Math.cos(angulo), Math.sin(angulo)];
  let d = 0.6;
  for (; d < E.largo; d += 0.4) { const i = Math.round(y + uy * d) * lado + Math.round(x + ux * d); if (terreno[i] === MONTE || terreno[i] === undefined) break; }
  return { x: x + ux * d, y: y + uy * d };
}

/** Cuánto le falta a un espejo para quedar en su lugar: 1, nada; 0, todo. */
export const avanceEspejo = (m) => (m.puesto ? 1 : 1 - Math.min(1, Math.abs(m.meta - m.giro) / E.vuelta));
