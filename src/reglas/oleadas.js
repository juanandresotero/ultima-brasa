import { DIFICULTADES, ENEMIGOS, EPISODIO2, EXPANSION, ISLAS, MAPA, OLEADAS, RESISTENCIA, RITMO } from '../datos.js';
import { actoDe, nocheDe, repartoDe } from './actos.js';
import { azar, entero } from './azar.js';

const ENFRENTE = 1; // el lado derecho: el castillo está a la izquierda

export function sortearBordes(estado) {
  if (estado.frente) return void (estado.bordes = [ENFRENTE]);
  const libres = [0, 1, 2, 3]; // arriba, derecha, abajo, izquierda
  estado.bordes = [];
  for (let i = 0; i < (nocheDe(estado)?.bordes ?? OLEADAS.bordes(estado.noche)); i++) {
    estado.bordes.push(...libres.splice(entero(estado, 0, libres.length - 1), 1));
  }
}

export function prepararOleada(estado) {
  const { noche } = estado;
  const plan = nocheDe(estado);
  // Las noches de la aventura están escritas de a una; las otras se sortean.
  const { posibles, cantidad, jefes } = plan ? repartoDe(plan, noche) : {
    posibles: Object.entries(ENEMIGOS).filter(([, e]) => e.peso && e.desde <= noche),
    cantidad: Math.round((OLEADAS.base + OLEADAS.porNoche * noche) * (estado.heroe ? OLEADAS.conHeroe : 1)),
    jefes: (estado.modo === 'asedio' ? noche % RITMO.noches === 0 : noche === RITMO.noches) ? ['jefe'] : [],
  };
  estado.porAparecer = [];
  for (let i = 0; i < cantidad; i++) {
    estado.porAparecer.push(aparicion(estado, sortearTipo(estado, posibles), (i / cantidad) * RITMO.duracionAparicion));
  }
  for (const tipo of jefes) estado.porAparecer.push(aparicion(estado, tipo, RITMO.duracionAparicion));
}

/** Refuerzos en medio de la noche, repartidos entre los cuatro lados o, contra el castillo, de enfrente. */
export function sumarOleada(estado, cantidad) {
  for (let i = 0; i < cantidad; i++) estado.porAparecer.push({ tipo: i % 2 ? 'rapido' : 'comun', borde: estado.frente ? ENFRENTE : i % 4, en: estado.tiempo + i * 0.4 });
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
  if (actoDe(estado)) return enemigos * actoDe(estado).fuerza;
  if (estado.frente) return enemigos * OLEADAS.deFrente;
  const tramos = estado.episodio === 3 ? ISLAS : estado.episodio === 2 ? EPISODIO2 : null; // los mundos de después del primero ya llegan crecidos
  const [desde, hasta] = tramos ? tramos.crecio : [0, 1];
  const crecido = tipo === 'ella' || tipo === 'eterna' ? 1 : 1 + crece * (desde + (hasta - desde) * avance(estado)); // las del final ya están medidas
  return enemigos * (tramos ? tramos.dureza : 1) * crecido;
}

/** Qué parte de las hogueras se encendió alguna vez, de 0 a 1. */
const avance = ({ hogueras }) => (hogueras?.length ? hogueras.filter((h) => h.encendidaEn !== undefined).length / hogueras.length : 0);

/** Cuántos enemigos más hay por la dificultad. Lo que el héroe aprende y encuentra se reparte entre todos: más enemigos son más riesgo, no más premio. */
export const multitud = (estado) => (estado.modo === 'expansion' ? DIFICULTADES[estado.dificultad][estado.huella ? 'enCueva' : 'cantidad'] : 1);

export function crearEnemigo(estado, tipo, x, y, nivel = estado.noche) {
  const expansion = estado.modo === 'expansion';
  const duro = dureza(estado, tipo);
  if (!expansion) nivel += actoDe(estado)?.nivel ?? 0;
  const D = DIFICULTADES[estado.dificultad];
  const enCarcel = estado.huella && (estado.cual ?? 'dragon') !== 'dragon'; // los calabozos y el foso del acto dos
  const vida = duro * (enCarcel ? D.carcelVida ?? 1 : 1) * RESISTENCIA * ENEMIGOS[tipo].vida * (1 + (expansion ? EXPANSION.peligro.vidaPorNivel : OLEADAS.vidaPorNoche) * (nivel - 1));
  const e = {
    id: estado.proximoId++, tipo, x, y, antesX: x, antesY: y, vida, vidaMax: vida, nivel,
    fuerza: duro * (estado.huella ? (enCarcel ? D.carcelPega : D.cuevaPega) ?? 1 : 1) * (expansion ? 1 + EXPANSION.peligro.danioPorNivel * (nivel - 1) : 1), nido: null,
    golpeEn: 0, frenado: 0, frenadoHasta: 0, fragil: 0, quietoHasta: 0, veneno: null,
    llamaEn: estado.tiempo + (ENEMIGOS[tipo].cadaCuanto ?? 0),
  };
  estado.enemigos.push(e);
  return e;
}
