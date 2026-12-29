import { abrirTorres } from './desbloqueo.js';
import { crearAviva } from './nucleo.js';
import { CONSTRUCCIONES, EPISODIO2, EQUIPO_BASE, ISLAS, EXPANSION, EXPERIENCIA, MAPA, MEJORAS, MUNDOS, RECURSOS_INICIALES, RITMO } from '../datos.js';
import { bono, crearBonos } from './arbol.js';
import { azar } from './azar.js';
import { crearCamino, inicioDelCamino } from './camino.js';
import { crearIslas, inicioDeIslas } from './islas.js';
import { atributos } from './atributos.js';
import { crearHeroe } from './heroe.js';
import { iluminar } from './luz.js';
import { agregarMascota } from './mascota.js';
import { agregarMisiones } from './misiones.js';
import { aprendenJuntas, sumarHeroe } from './actos.js';
import { crearMundo } from './mundo.js';
import { sortearBordes } from './oleadas.js';

export const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const dentro = ({ lado }, x, y) => x >= 0 && y >= 0 && x < lado && y < lado;
export const indice = ({ lado }, x, y) => y * lado + x;
export const familia = (c) => CONSTRUCCIONES[c.tipo].familia;

export const construccionEn = (estado, x, y) => (dentro(estado, x, y) ? estado.casillas[indice(estado, x, y)] : null);
export const bloqueada = (estado, x, y) => !dentro(estado, x, y) || estado.terreno[indice(estado, x, y)] !== 0;
export const yacimientoEn = (estado, x, y) => estado.yacimientos.find((v) => v.x === x && v.y === y);
/** ¿Es una muralla que corta el paso? Las puertas no. */
export const cierra = (c) => Boolean(c) && CONSTRUCCIONES[c.tipo].familia === 'muro' && !CONSTRUCCIONES[c.tipo].paso;
export const meteoritoEn = (estado, x, y) => estado.meteoritos.find((m) => m.x === x && m.y === y);
export const porId = (estado, id) => estado.construcciones.find((c) => c.id === id);

/** `bonos` es el del árbol general: lo comparten todos los progresos de la partida. */
export function crearProgreso(bonos, { compartido = false, costoNivel = EXPERIENCIA.costoPorNivel, costoMejora = MEJORAS.costo, curva = 1 } = {}) {
  return { bonos, compartido, costoNivel, curva, costoMejora, nivel: 1, puntos: 0, habilidades: [], pendientes: [], mejoras: {} }; // mejoras: atributo -> rango; cuáles acepta cada tipo, en MEJORAS_DE
}

/** Lo que necesita cualquier mapa para que corran las reglas, sin nada adentro. */
export const crearMapaVacio = (lado) => ({
  lado,
  tiempo: 0,
  sobrante: 0,
  fase: 'expansion',
  noche: 1,
  suelo: [], // charcos de brea y minas enterradas
  yacimientos: [],
  meteoritos: [],
  construcciones: [],
  casillas: new Array(lado ** 2).fill(null),
  terreno: new Uint8Array(lado ** 2), // 0 libre, 1 monte, 2 agua
  luz: new Uint8Array(lado ** 2),
  luzBase: new Uint8Array(lado ** 2), // la de las construcciones, sin la del héroe
  bolsas: [], // equipo que el héroe dejó al caer
  caidos: [], // piezas que soltaron los enemigos y esperan en el piso
  versionLuz: 0,
  versionMapa: 0,
  enemigos: [],
  soldados: [], // los guerreros de los cuarteles
  porAparecer: [],
  bordes: [],
  proximoId: 1,
  bajas: 0,
});

/** modo: 'oleadas', 'asedio' (oleadas sin fin) o 'expansion'. */
export function crearEstado(semilla = 1, modo = 'oleadas', { dificultad = 'facil', tamanio = 'chico', laberintos = 'si', experiencia = 'grupo', equipo = EQUIPO_BASE, episodio, heroe } = {}) {
  const expansion = modo === 'expansion';
  const lado = episodio === 2 ? EPISODIO2.lado : episodio === 3 && expansion ? ISLAS.lado : expansion ? MUNDOS[tamanio].lado : MAPA.lado;
  const frente = modo === 'oleadas' && !episodio; // el castillo a la espalda y los monstruos, todos de enfrente
  const inicio = episodio === 2 ? inicioDelCamino : episodio === 3 && expansion ? inicioDeIslas : { x: frente ? MAPA.castillo + 1 : lado / 2, y: lado / 2 };
  const estado = {
    ...crearMapaVacio(lado),
    semilla,
    reglas: 5, // versión de las reglas con la que se creó
    modo,
    dificultad,
    tamanio,
    laberintos,
    experiencia,
    equipo: [...equipo],
    rng: semilla | 0,
    fase: expansion ? 'expansion' : 'dia',
    restante: RITMO.primerDia,
    inicioNoche: 0,
    recursos: { ...(expansion ? EXPANSION.recursos : RECURSOS_INICIALES) },
    bonos: crearBonos(),
    arbol: {}, // nodo -> rango
    escala: 2, // con qué dificultades se creó: las de antes de la 98 eran otras (guardado.js)
    legado: {}, // lo que el héroe tiene para siempre: pieza -> grado (se compra en la tienda)
    mutaciones: {}, // tipo de torre -> cuántas mutaciones tiene (se compran en la tienda)
    heroe: null,
    mascota: null,
    progresos: {}, // los que comparten todas las construcciones de un tipo
  };
  if (episodio) estado.episodio = episodio;
  if (frente) {
    estado.frente = true;
    for (let i = 0; i < lado * lado; i++) if (i % lado < MAPA.castillo) estado.terreno[i] = 1;
  }
  estado.nucleo = agregarConstruccion(estado, 'nucleo', inicio.x, inicio.y);
  if (expansion) {
    (episodio === 2 ? crearCamino : episodio === 3 ? crearIslas : crearMundo)(estado);
    estado.heroe = crearHeroe(estado, heroe);
    agregarMascota(estado);
    agregarMisiones(estado);
    estado.abiertas = []; // lo que ya se puede construir de lo que tiene candado
    estado.aviva = crearAviva();
    if (!episodio) estado.calma = true; // nadie ataca hasta un rato después de la primera torre, o hasta el primer farol (expansion.js)
    abrirTorres(estado);
  }
  else {
    crearYacimientos(estado);
    sortearBordes(estado);
    sumarHeroe(estado, heroe);
    iluminar(estado);
  }
  return estado;
}

function crearYacimientos(estado) {
  for (const { tipo, cantidad, min, max, cercanos } of MAPA.yacimientos) {
    for (let i = 0; i < cantidad; i++) {
      // Los primeros quedan cerca para que siempre se pueda empezar.
      const tope = i < cercanos ? MAPA.alcanceConstruir - 1 : max;
      let lugar;
      do {
        const angulo = azar(estado) * Math.PI * 2;
        const radio = min + azar(estado) * (tope - min);
        lugar = {
          x: Math.round(estado.nucleo.x + Math.cos(angulo) * radio),
          y: Math.round(estado.nucleo.y + Math.sin(angulo) * radio),
          tipo,
        };
      } while (!lugarValido(estado, lugar, min, max));
      estado.yacimientos.push(lugar);
    }
  }
}

function lugarValido(estado, lugar, min, max) {
  const d = distancia(lugar, estado.nucleo);
  return d >= min && d <= max && !bloqueada(estado, lugar.x, lugar.y) && estado.yacimientos.every((v) => distancia(v, lugar) >= 2);
}

/** Qué tan rápido aprende un tipo en Expansión, y cuánto cuestan sus mejoras. */
export const ritmoExpansion = (tipo) => ({
  costoNivel: CONSTRUCCIONES[tipo].familia === 'mina' ? EXPANSION.costoNivelMina : EXPANSION.costoNivel,
  curva: EXPANSION.curvaNivel,
  costoMejora: EXPANSION.costoMejora,
});

// En la aventura todo lo de un mismo tipo aprende junto, salvo que se haya elegido que cada torre aprenda sola (REGLAS). En Oleadas y Asedio, solo los muros.
export function progresoPara(estado, tipo) {
  const { bonos, progresos } = estado;
  if (aprendenJuntas(estado) && tipo !== 'nucleo') {
    const grupo = (progresos[tipo] ??= crearProgreso(bonos, { compartido: true, ...ritmoExpansion(tipo) }));
    if (estado.experiencia !== 'propia' || !CONSTRUCCIONES[tipo].torre) return grupo;
    // La suya sola: el nivel y el camino. Nace con lo que se trajo del acto anterior, y las mejoras de cristal siguen siendo de todo el tipo.
    return { ...grupo, propio: true, costoNivel: EXPANSION.costoNivelPropia, puntos: 0, habilidades: [...grupo.habilidades], pendientes: [...grupo.pendientes] };
  }
  if (CONSTRUCCIONES[tipo].familia === 'muro') return (progresos[tipo] ??= crearProgreso(bonos, { compartido: true, costoMejora: MEJORAS.costoMuro }));
  return crearProgreso(bonos);
}

/** Cuánto entra de cada recurso. En Oleadas no hay límite. */
export function tope(estado) {
  if (estado.modo !== 'expansion') return Infinity;
  const { base, porHoguera } = EXPANSION.almacen;
  const lugar = estado.construcciones.reduce((t, c) => t + (CONSTRUCCIONES[c.tipo].guarda ?? 0) + (c.tipo === 'hoguera' ? porHoguera : 0), base);
  return Math.round(lugar * (1 + bono(estado, 'almacen')));
}

export function agregarConstruccion(estado, tipo, x, y) {
  const c = {
    id: estado.proximoId++,
    tipo,
    x,
    y,
    vida: 0,
    escudo: 0,
    ultimoGolpe: -Infinity,
    recarga: 0,
    extraido: 0,
    recurso: CONSTRUCCIONES[tipo].familia === 'mina' ? yacimientoEn(estado, x, y).tipo : null,
    progreso: progresoPara(estado, tipo),
  };
  const a = atributos(c);
  c.vida = a.vidaMax;
  c.escudo = a.escudoMax;
  estado.construcciones.push(c);
  estado.casillas[indice(estado, x, y)] = c;
  estado.versionMapa++;
  if (CONSTRUCCIONES[tipo].luz) iluminar(estado);
  return c;
}

export function quitarConstruccion(estado, c) {
  estado.construcciones = estado.construcciones.filter((otra) => otra !== c);
  estado.casillas[indice(estado, c.x, c.y)] = null;
  estado.versionMapa++;
  if (CONSTRUCCIONES[c.tipo].luz) iluminar(estado);
}
