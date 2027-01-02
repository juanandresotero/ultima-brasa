import { CONSTRUCCIONES, EXPERIENCIA, habilidadesTipo, MEJORAS, RENDIMIENTO } from '../datos.js';

const guardados = new WeakMap(); // progreso -> { tipo: { recurso: atributos ya calculados } }
const BASICOS = ['cadencia', 'alcance', 'alcanceMin', 'radio', 'freno', 'frenoDura', 'espinas', 'veneno', 'saltos',
  'empuje', 'atrae', 'rebotes', 'dura', 'drena', 'remata', 'acelera', 'reserva', 'enfoque', 'aturde', 'sordera', 'marca', 'marcaDura', 'botin', 'cohetes', 'guardia', 'aguante', 'bloqueo', 'leva',
  'sangra', 'veloz', 'mella', 'cargador', 'lejania', 'cono', 'cerca', 'comparte', 'cadenaDura'];
const PARA_TODOS = ['escudo', 'regenera']; // sumas del árbol que valen aunque la construcción no las traiga

/** De qué saca sus números: lo suyo, o lo de su muro si es una puerta. */
export const valeComo = (c) => c.como ?? c.tipo;

/** Valores finales de una construcción: base + nivel + habilidades + mejoras + bonos de toda la partida (árbol, reliquias y mutaciones). */
export function atributos(c) {
  let variantes = guardados.get(c.progreso);
  if (variantes?.version !== c.progreso.bonos.version) guardados.set(c.progreso, variantes = { version: c.progreso.bonos.version });
  return ((variantes[valeComo(c)] ??= {})[c.recurso] ??= calcular(c)); // sin armar un texto para buscar: se pregunta miles de veces por segundo
}

function calcular(c) {
  const { recurso, progreso } = c;
  const tipo = valeComo(c);
  const base = CONSTRUCCIONES[tipo];
  const { nivel, mejoras, bonos } = progreso;
  const mult = {};
  const suma = {};
  for (const { en, mult: m = {}, suma: s = {}, rango } of bonos.lista) {
    if (en && ![tipo, base.familia, recurso].includes(en)) continue;
    for (const [k, v] of Object.entries(m)) mult[k] = (mult[k] ?? 0) + v * rango;
    for (const [k, v] of Object.entries(s)) if (en || base[k] || PARA_TODOS.includes(k)) suma[k] = (suma[k] ?? 0) + v * rango;
  }
  for (const h of habilidadesDe(tipo, progreso)) {
    for (const [k, v] of Object.entries(h.mult ?? {})) mult[k] = (mult[k] ?? 0) + v;
    for (const [k, v] of Object.entries(h.suma ?? {})) suma[k] = (suma[k] ?? 0) + v;
  }
  const porNivel = (nivel - 1) * EXPERIENCIA.bonoPorNivel;
  const valor = (k, extra = 0) => (base[k] ?? 0) * (1 + extra + (mult[k] ?? 0)) + (suma[k] ?? 0);
  const mejora = (k) => (mejoras[k] ?? 0) * MEJORAS[k];
  const fuerza = porNivel + mejora('fuerza');
  const a = { ...suma };
  for (const k of BASICOS) a[k] = valor(k);
  for (const k of ['alcance', 'espinas', 'suerte', 'regenera']) if (mejoras[k]) a[k] = (a[k] ?? 0) + mejora(k);
  if (mejoras.cadencia) a.cadencia = valor('cadencia', mejora('cadencia'));
  return Object.assign(a, {
    vidaMax: valor('vida', porNivel + mejora('vida')),
    escudoMax: valor('escudo') + mejora('escudo'),
    defensa: valor('defensa') + mejora('defensa'),
    danio: valor('danio', fuerza),
    produccion: valor('produccion', fuerza) * (RENDIMIENTO[recurso] ?? 1),
    blancos: (base.blancos ?? 1) + (suma.blancos ?? 0),
  });
}

/** Desde la 200 los muros tienen el triple de vida. A los que ya estaban en pie en una partida guardada se les triplica lo que les quedaba, una sola vez. */
export function reforzarMuros(estado) {
  if (estado.murosFuertes) return;
  estado.murosFuertes = true;
  for (const c of estado.construcciones) if (CONSTRUCCIONES[c.tipo].familia === 'muro') c.vida = Math.min(atributos(c).vidaMax, c.vida * 3);
}

/** Lo que ya sabe hacer. De un camino, los pasos a los que llegó. */
export function habilidadesDe(tipo, { habilidades, nivel }) {
  return Object.values(habilidadesTipo(tipo) ?? {}).flat().filter((h) => habilidades.includes(h.id))
    .flatMap((h) => (h.pasos ? Object.entries(h.pasos).filter(([n]) => nivel >= n).map(([, paso]) => paso) : h));
}

/** Aplica un cambio que toca a varias construcciones y suma a su vida y escudo lo que creció el máximo. */
export function cambiarVarias(construcciones, cambio) {
  const antes = construcciones.map(atributos);
  cambio();
  for (const c of construcciones) guardados.delete(c.progreso);
  construcciones.forEach((c, i) => {
    const ahora = atributos(c);
    c.vida += ahora.vidaMax - antes[i].vidaMax;
    c.escudo += ahora.escudoMax - antes[i].escudoMax;
  });
}

/** Cambia el progreso de una construcción y de todas las que lo comparten, aunque compartan solo las mejoras. */
export function cambiarProgreso(estado, c, cambio) {
  cambiarVarias(estado.construcciones.filter((o) => o.progreso.mejoras === c.progreso.mejoras), () => cambio(c.progreso));
}
