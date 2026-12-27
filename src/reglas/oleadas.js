import { DIFICULTADES, ENEMIGOS, EPISODIO2, EXPANSION, MAPA, OLEADAS, RESISTENCIA, RITMO } from '../datos.js';
import { azar, entero } from './azar.js';

export function sortearBordes(estado) {
  const libres = [0, 1, 2, 3]; // arriba, derecha, abajo, izquierda
  estado.bordes = [];
  for (let i = 0; i < OLEADAS.bordes(estado.noche); i++) {
    estado.bordes.push(...libres.splice(entero(estado, 0, libres.length - 1), 1));
  }
}

export function prepararOleada(estado) {
  const { noche } = estado;
  const posibles = Object.entries(ENEMIGOS).filter(([, e]) => e.peso && e.desde <= noche);
  const cantidad = OLEADAS.base + OLEADAS.porNoche * noche;
  estado.porAparecer = [];
  for (let i = 0; i < cantidad; i++) {
    estado.porAparecer.push(aparicion(estado, sortearTipo(estado, posibles), (i / cantidad) * RITMO.duracionAparicion));
  }
  if (estado.modo === 'asedio' ? noche % RITMO.noches === 0 : noche === RITMO.noches) estado.porAparecer.push(aparicion(estado, 'jefe', RITMO.duracionAparicion));
}

function aparicion(estado, tipo, espera) {
  return { tipo, borde: estado.bordes[entero(estado, 0, estado.bordes.length - 1)], en: estado.tiempo + espera };
}

function sortearTipo(estado, posibles) {
  let n = azar(estado) * posibles.reduce((s, [, e]) => s + e.peso, 0);
  for (const [tipo, e] of posibles) if ((n -= e.peso) <= 0) return tipo;
  return posibles[0][0];
}

export function aparecer(estado) {
  const listos = estado.porAparecer.filter((a) => a.en <= estado.tiempo);
  if (!listos.length) return;
  estado.porAparecer = estado.porAparecer.filter((a) => a.en > estado.tiempo);
  const fin = MAPA.lado - 1;
  for (const { tipo, borde } of listos) {
    const p = entero(estado, 6, fin - 6);
    const [x, y] = [[p, 0], [fin, p], [p, fin], [0, p]][borde];
    crearEnemigo(estado, tipo, x, y);
  }
}

/** Cuánto más fuerte que lo normal es un enemigo: por la dificultad y, en Expansión, por cada hoguera que ya se encendió. En la cueva no: ahí se miden con el nivel del héroe. */
export function dureza(estado, tipo) {
  const { enemigos, crece, cueva } = DIFICULTADES[estado.dificultad];
  if (estado.huella) return enemigos * cueva;
  return enemigos * (estado.episodio === 2 ? EPISODIO2.dureza : 1) * (tipo === 'ella' || tipo === 'eterna' ? 1 : 1 + crece * avance(estado)); // las del final ya están medidas
}

/** Qué parte de las hogueras se encendió alguna vez, de 0 a 1. */
const avance = ({ hogueras }) => (hogueras?.length ? hogueras.filter((h) => h.encendidaEn !== undefined).length / hogueras.length : 0);

/** Cuántos enemigos más hay por la dificultad. Lo que el héroe aprende y encuentra se reparte entre todos: más enemigos son más riesgo, no más premio. */
export const multitud = (estado) => (estado.modo === 'expansion' ? DIFICULTADES[estado.dificultad][estado.huella ? 'enCueva' : 'cantidad'] : 1);

export function crearEnemigo(estado, tipo, x, y, nivel = estado.noche) {
  const expansion = estado.modo === 'expansion';
  const duro = dureza(estado, tipo);
  const vida = duro * RESISTENCIA * ENEMIGOS[tipo].vida * (1 + (expansion ? EXPANSION.peligro.vidaPorNivel : OLEADAS.vidaPorNoche) * (nivel - 1));
  const e = {
    id: estado.proximoId++, tipo, x, y, antesX: x, antesY: y, vida, vidaMax: vida, nivel,
    fuerza: duro * (expansion ? 1 + EXPANSION.peligro.danioPorNivel * (nivel - 1) : 1), nido: null,
    golpeEn: 0, frenado: 0, frenadoHasta: 0, fragil: 0, quietoHasta: 0, veneno: null,
    llamaEn: estado.tiempo + (ENEMIGOS[tipo].cadaCuanto ?? 0),
  };
  estado.enemigos.push(e);
  return e;
}
