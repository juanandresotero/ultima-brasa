import { abrirTorres } from './desbloqueo.js';
import { crearAviva } from './nucleo.js';
import { CONSTRUCCIONES, EPISODIO2, EQUIPO_BASE, ISLAS, EXPANSION, EXPERIENCIA, MAPA, MEJORAS, MUNDOS, RECURSOS_INICIALES, RITMO, YACIMIENTOS } from '../datos.js';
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
import { asentar, crecer, ponerYacimiento, yacimientoPara } from './yacimientos.js';

export const distancia = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2); // Math.hypot tarda varias veces más, y esto se llama miles de veces por paso
export const dentro = ({ lado }, x, y) => x >= 0 && y >= 0 && x < lado && y < lado;
export const indice = ({ lado }, x, y) => y * lado + x;
export const familia = (c) => CONSTRUCCIONES[c.tipo].familia;

export const construccionEn = (estado, x, y) => (dentro(estado, x, y) ? estado.casillas[indice(estado, x, y)] : null);
export const bloqueada = (estado, x, y) => !dentro(estado, x, y) || estado.terreno[indice(estado, x, y)] !== 0;
const vetasPorCasilla = new WeakMap(); // para cada lista de yacimientos, cuál hay en cada casilla: se pregunta en cada paso del juego
/** El yacimiento que ocupa esa casilla, si hay. */
export function yacimientoEn(estado, x, y) {
  const lista = estado.yacimientos;
  let r = vetasPorCasilla.get(lista);
  if (!r || r.cuantos !== lista.length) {
    r = { cuantos: lista.length, en: new Map() };
    for (const v of lista) for (const i of v.casillas ?? [v.y * estado.lado + v.x]) r.en.set(i, v);
    vetasPorCasilla.set(lista, r);
  }
  return dentro(estado, x, y) ? r.en.get(y * estado.lado + x) : undefined;
}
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
    reglas: 7, // versión de las reglas con la que se creó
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
    mutaciones: {}, // tipo de torre -> en qué grado va (se compran en la tienda)
    raras: [], // los tipos que despertaron su mutación (rarezas.js)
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
    estado.heroe = { ...crearHeroe(estado, heroe), aventura: expansion };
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
  const { nucleo, lado } = estado;
  const libre = (x, y) => !bloqueada(estado, x, y) && distancia({ x, y }, nucleo) >= 3;
  // Los primeros de cada recurso quedan cerca para que siempre se pueda empezar: alguna de sus casillas, al alcance de la primera mina. Van antes que los demás, mientras hay lugar,
  // son de los chicos (no tapan el frente de la base) y prueban todos los lugares posibles, no algunos al azar: no pueden faltar.
  const aMano = (casillas) => casillas.some((c) => Math.hypot((c % lado) - nucleo.x, Math.floor(c / lado) - nucleo.y) <= MAPA.alcanceConstruir);
  for (const { tipo, min, max, cercanos } of MAPA.yacimientos) {
    for (let i = 0; i < cercanos; i++) {
      const lugares = [];
      for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) if (distancia({ x, y }, nucleo) <= MAPA.alcanceConstruir + 2) lugares.push({ x, y, orden: azar(estado) });
      for (const lugar of lugares.sort((a, b) => a.orden - b.orden)) {
        const casillas = lugarValido(estado, lugar, min, max) && crecer(estado, lugar.x, lugar.y, tipo, libre, YACIMIENTOS[tipo][0]);
        if (!casillas || !aMano(casillas)) continue;
        asentar(estado, lugar.x, lugar.y, tipo, casillas);
        break;
      }
    }
  }
  for (const { tipo, cantidad, min, max, cercanos } of MAPA.yacimientos) {
    for (let i = cercanos; i < cantidad; i++) {
      for (let intento = 0; intento < 900; intento++) {
        const [angulo, radio] = [azar(estado) * Math.PI * 2, min + azar(estado) * (max - min)];
        const lugar = { x: Math.round(nucleo.x + Math.cos(angulo) * radio), y: Math.round(nucleo.y + Math.sin(angulo) * radio) };
        if (lugarValido(estado, lugar, min, max) && ponerYacimiento(estado, lugar.x, lugar.y, tipo, libre)) break;
      }
    }
  }
}

function lugarValido(estado, lugar, min, max) {
  const d = distancia(lugar, estado.nucleo);
  return d >= min && d <= max && !bloqueada(estado, lugar.x, lugar.y) && estado.yacimientos.every((v) => distancia(v, lugar) >= 2);
}

/** Qué tan rápido aprende un tipo en Expansión, y cuánto cuestan sus mejoras. */
export function ritmoExpansion(tipo) {
  const [costoNivel, curva] = EXPANSION.aprende[aprendeComo(tipo)];
  return { costoNivel, curva, costoMejora: EXPANSION.costoMejora };
}
/** Lo mismo para una torre que aprende sola. */
export const ritmoSola = (tipo) => ({ costoNivel: EXPANSION.aprendeSola[aprendeComo(tipo)], curva: EXPANSION.aprendeSola.curva });
function aprendeComo(tipo) {
  const { familia, guardia, danio = 0, cadencia = 0 } = CONSTRUCCIONES[tipo];
  if (EXPANSION.aprende[familia] && familia !== 'torre') return familia;
  return guardia || danio * cadencia < EXPANSION.apoyo ? 'apoyo' : 'torre';
}

// En la aventura todo lo de un mismo tipo aprende junto, salvo que se haya elegido que cada torre aprenda sola (REGLAS). En Oleadas y Asedio, solo los muros.
export function progresoPara(estado, tipo) {
  const { bonos, progresos } = estado;
  if (aprendenJuntas(estado) && tipo !== 'nucleo') {
    const grupo = (progresos[tipo] ??= crearProgreso(bonos, { compartido: true, ...ritmoExpansion(tipo) }));
    if (estado.experiencia !== 'propia' || !CONSTRUCCIONES[tipo].torre) return grupo;
    // La suya sola: el nivel y el camino. Nace con lo que se trajo del acto anterior, y las mejoras de cristal siguen siendo de todo el tipo.
    return { ...grupo, propio: true, ...ritmoSola(tipo), puntos: 0, habilidades: [...grupo.habilidades], pendientes: [...grupo.pendientes] };
  }
  if (CONSTRUCCIONES[tipo].familia === 'muro') return (progresos[tipo] ??= crearProgreso(bonos, { compartido: true, costoMejora: MEJORAS.costoMuro }));
  return crearProgreso(bonos);
}

/** Una construcción que todavía no se puso, con lo que va a traer puesto: para mostrar hasta dónde llegaría. */
export const porPoner = (estado, tipo) => ({ tipo, progreso: estado.progresos[tipo] ?? crearProgreso(estado.bonos) });

/** Cuánto entra de cada recurso. En Oleadas no hay límite. */
export function tope(estado) {
  if (estado.modo !== 'expansion') return Infinity;
  const { base, porHoguera } = EXPANSION.almacen;
  const lugar = estado.construcciones.reduce((t, c) => t + (CONSTRUCCIONES[c.tipo].guarda ?? 0) + (c.tipo === 'hoguera' ? porHoguera : 0), base);
  return Math.round(lugar * (1 + bono(estado, 'almacen')));
}

const masFuerte = (a, b) => CONSTRUCCIONES[b].vida - CONSTRUCCIONES[a].vida || (CONSTRUCCIONES[b].precio ?? 0) - (CONSTRUCCIONES[a].precio ?? 0);

/**
 * Cada puerta vale lo que el muro que tiene al lado: su vida, su dureza, su nivel y todo lo que se le mejoró. Si toca varios, el más fuerte.
 * Si toca solo otra puerta, lo de esa. Sola, lo que ya tenía, o un muro común. Conserva qué parte de la vida le quedaba.
 */
export function adaptarPuertas(estado, cerca) {
  for (const c of estado.construcciones) {
    if (!CONSTRUCCIONES[c.tipo].paso || (cerca && Math.max(Math.abs(c.x - cerca.x), Math.abs(c.y - cerca.y)) > 1)) continue;
    const alLado = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => construccionEn(estado, c.x + dx, c.y + dy))).filter((o) => o && o !== c);
    const como = alLado.filter(cierra).map((o) => o.tipo).sort(masFuerte)[0] ?? alLado.map((o) => o.como).filter(Boolean).sort(masFuerte)[0] ?? c.como ?? 'muro';
    const progreso = progresoPara(estado, como);
    if (c.como === como && c.progreso === progreso) continue;
    const parte = c.vida / atributos(c).vidaMax;
    Object.assign(c, { como, progreso });
    const a = atributos(c);
    Object.assign(c, { vida: a.vidaMax * parte, escudo: Math.min(c.escudo, a.escudoMax) });
  }
}

/** `suVeta`: el macizo que ya trabajaba la mina que se cambia por esta, para que no salte a otro que tenga pegado. */
export function agregarConstruccion(estado, tipo, x, y, suVeta) {
  const veta = CONSTRUCCIONES[tipo].familia === 'mina' ? suVeta ?? yacimientoPara(estado, x, y) : null;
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
    recurso: veta ? veta.tipo : null,
    progreso: progresoPara(estado, tipo),
  };
  if (veta && veta !== yacimientoEn(estado, x, y)) c.veta = veta.y * estado.lado + veta.x; // la mina va al lado: guarda de qué macizo saca
  estado.construcciones.push(c);
  estado.casillas[indice(estado, x, y)] = c;
  if (CONSTRUCCIONES[tipo].familia === 'muro') adaptarPuertas(estado, c);
  const a = atributos(c);
  c.vida = a.vidaMax;
  c.escudo = a.escudoMax;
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
