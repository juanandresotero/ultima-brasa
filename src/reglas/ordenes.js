import { fusionar } from './fusion.js';
import { imbuir, ponerAltar } from './imbuir.js';
import { acomodarCofre, guardarEnCofre, sacarDelCofre } from './cofre.js';
import { CONSTRUCCIONES, DEVOLUCION_DEMOLER, DISTANCIA_ENEMIGO, VENTA, ENCARECE_TORRE, EXPANSION, habilidadesTipo, MAPA, MEJORAS, MEJORAS_DE, REPARAR } from '../datos.js';
import { bono, subirNodo } from './arbol.js';
import { alAlcance, PUERTA } from './camino.js';
import { atributos, cambiarProgreso } from './atributos.js';
import { agregarConstruccion, bloqueada, construccionEn, dentro, distancia, meteoritoEn, porId, quitarConstruccion, yacimientoEn } from './estado.js';
import { cuandoSeAbre, trabada } from './desbloqueo.js';
import { recogerMeteorito } from './expansion.js';
import { avivar, invocar } from './nucleo.js';
import { minaDe, salidasDe, vetaDe, yacimientoPara } from './yacimientos.js';
import { tandas } from './mejoras.js';
import { reunir } from './soldados.js';
import { cambiarCamara, cruzarPortal, viajar } from './final.js';
import { tirarBomba } from './bombas.js';
import { usarEsencia } from './prestado.js';
import { agarrar, desarmar, desarmarPeores, elegirVocacion, equipar, fijar, cambiarPoder, elegirPoder, moverPieza, pedirPoder, pedirSiguientePoder, quitarPieza, saltar } from './heroe.js';
import { ordenarMochila } from './mochila.js';
import { daLuz, iluminada } from './luz.js';
import { empezarObra } from './obra.js';
import { llamarHeroe } from './llamar.js';
import { pedirAscua } from './mascota.js';
import { mejorarAlas, volar } from './vuelo.js';

const bien = { ok: true };
const mal = (motivo) => ({ ok: false, motivo });
const SE_ENCARECEN = ['torre', 'apoyo', 'farol']; // en Oleadas, cada una del mismo tipo sube el precio de la siguiente

/** Cuántas veces más cuesta la próxima, si ya hay `n` de ese tipo. */
function encarecimiento(estado, familia, n) {
  if (estado.modo !== 'expansion') return SE_ENCARECEN.includes(familia) ? 1 + ENCARECE_TORRE * n : 1;
  if (familia === 'muro') return 1 + EXPANSION.encareceMuro * n;
  const { suave, dureza, pareja } = EXPANSION.encarece;
  const m = Math.min(n, pareja);
  return 1 + suave * n + (m / dureza) ** 3 + (n - m) * 3 * m ** 2 / dureza ** 3; // pasada `pareja` sigue derecho, con la misma pendiente
}

export const alcanza = (estado, costo) => Object.entries(costo).every(([r, n]) => estado.recursos[r] >= n);

function pagar(estado, costo) {
  for (const [r, n] of Object.entries(costo)) estado.recursos[r] -= n;
}

/** Parte del precio que queda después de lo que ahorran el árbol y las mejoras de ese tipo. */
const rebaja = (estado, que) => (1 - bono(estado, 'ahorro') - bono(estado, `ahorro.${CONSTRUCCIONES[que].familia}`)) * (1 - (estado.progresos[que]?.mejoras.precio ?? 0) * MEJORAS.precio);

/** Costo actual de una construcción nueva. */
export function costoConstruir(estado, que) {
  const { costo, familia } = CONSTRUCCIONES[que];
  const repetir = encarecimiento(estado, familia, estado.construcciones.filter((c) => c.tipo === que).length) - 1;
  const factor = (1 + repetir * (1 - bono(estado, 'obra'))) * rebaja(estado, que);
  if (factor === 1) return costo;
  return Object.fromEntries(Object.entries(costo).map(([r, n]) => [r, Math.round(n * factor)]));
}

const YA_TIENE = 'Ese yacimiento ya tiene su mina: una sola lo trabaja entero';
const GRUPO = { apoyo: 'torre' }; // torres y apoyos se pueden cambiar entre sí
const grupo = (tipo) => GRUPO[CONSTRUCCIONES[tipo].familia] ?? CONSTRUCCIONES[tipo].familia;

/** Lo que ya hay en esa casilla, si `que` puede ocupar su lugar: minas por minas, torres por torres, muros por muros. */
export function reemplaza(estado, que, x, y) {
  const c = construccionEn(estado, x, y);
  return c && c.tipo !== que && grupo(c.tipo) && grupo(c.tipo) === grupo(que) ? c : null;
}

/** Costo en ese lugar. Al reemplazar se descuenta lo que vale vender lo viejo: puede quedar a favor (negativo). */
export function costoEn(estado, que, x, y) {
  const costo = { ...costoConstruir(estado, que) };
  const viejo = reemplaza(estado, que, x, y);
  if (viejo) for (const [r, n] of Object.entries(devolucion(estado, viejo))) costo[r] = (costo[r] ?? 0) - n;
  return costo;
}

/**
 * Dónde va a quedar lo que se quiere poner en (x, y). Una mina tocada encima de su yacimiento va sola al costado: a la salida más cercana donde se pueda.
 * Si ya tiene mina y esta es otra mejor, va en el lugar de esa. Todo lo demás va donde se tocó.
 */
export function dondeVa(estado, que, x, y) {
  const veta = CONSTRUCCIONES[que]?.familia === 'mina' && dentro(estado, x, y) ? yacimientoEn(estado, x, y) : null;
  if (!veta?.casillas) return { x, y };
  const puesta = minaDe(estado, veta);
  if (puesta) return reemplaza(estado, que, puesta.x, puesta.y) ? { x: puesta.x, y: puesta.y } : { x, y };
  const lados = salidasDe(estado, veta).filter((p) => yacimientoPara(estado, p.x, p.y) === veta).sort((a, b) => distancia(a, { x, y }) - distancia(b, { x, y }));
  return lados.find((p) => !impedimento(estado, que, p.x, p.y)) ?? lados.find((p) => iluminada(estado, p.x, p.y)) ?? { x, y };
}

/** Devuelve el motivo por el que no se puede construir ahí, o null si se puede. */
export function impedimento(estado, que, x, y) {
  const tipo = CONSTRUCCIONES[que];
  if (!tipo?.costo || (tipo.soloEn && tipo.soloEn !== estado.modo)) return 'Eso no se puede construir';
  if (!estado.equipo.includes(que)) return 'Eso no está en tu equipo';
  if (trabada(estado, que)) return cuandoSeAbre(estado, que);
  if (!dentro(estado, x, y)) return 'Está fuera del mapa';
  if (!iluminada(estado, x, y)) return 'Está a oscuras: acercá la luz con un farol';
  if (!alAlcance(estado, x, y) || estado.terreno[y * estado.lado + x] === PUERTA) return 'Un portón cierra el paso: prendé la hoguera de este tramo';
  const yacimiento = yacimientoEn(estado, x, y);
  const esMina = tipo.familia === 'mina';
  const yaHayMina = esMina && CONSTRUCCIONES[construccionEn(estado, x, y)?.tipo]?.familia === 'mina'; // mejorar una mina que ya está
  if (yacimiento?.casillas && esMina && !yaHayMina) return minaDe(estado, yacimiento) ? YA_TIENE : 'La mina no va encima: ponela al lado, en una casilla libre pegada al macizo';
  if (bloqueada(estado, x, y) && !yaHayMina) return 'El terreno no deja construir ahí';
  if (estado.hogueras?.some((h) => h.x === x && h.y === y)) return 'Ahí hay una hoguera apagada';
  if (estado.espejos?.some((m) => m.x === x && m.y === y)) return 'Ahí va un espejo';
  if (estado.altar?.x === x && estado.altar.y === y) return 'Ahí está el altar de la llama';
  if (estado.piedra && !estado.piedra.rota && estado.piedra.x === x && estado.piedra.y === y) return 'Ahí está la piedra oscura';
  if ([estado.portal, estado.cueva, ...(estado.lagrimas ?? []).filter((l) => !l.tomada), ...(estado.cofres ?? []).filter((c) => !c.abierto)].some((s) => s?.x === x && s.y === y)) return 'Ahí hay algo más importante';
  if (estado.hallazgos?.some((h) => !h.visto && h.x === x && h.y === y)) return 'Ahí hay algo sin explorar: acercá al héroe';
  if (meteoritoEn(estado, x, y)) return 'Hay un meteorito: tocalo para recogerlo';
  if (construccionEn(estado, x, y)?.tipo === que) return 'Ahí ya hay una igual';
  if (construccionEn(estado, x, y) && !reemplaza(estado, que, x, y)) return 'La casilla está ocupada';
  const veta = esMina ? yacimientoPara(estado, x, y) : null;
  if (esMina && !veta) return 'La mina va pegada a un bosque, una cantera o una veta';
  if (!esMina && yacimiento) return 'Ahí solo puede ir una mina';
  if (esMina && !yaHayMina && minaDe(estado, veta)) return YA_TIENE;
  const cerca = (c) => CONSTRUCCIONES[c.tipo].familia !== 'muro' && distancia(c, { x, y }) <= MAPA.alcanceConstruir;
  if (estado.modo !== 'expansion' && !estado.construcciones.some(cerca)) return 'Está muy lejos de tu fuerte';
  if (estado.enemigos.some((e) => distancia(e, { x, y }) < DISTANCIA_ENEMIGO)) return 'Hay un enemigo muy cerca';
  if (!alcanza(estado, costoEn(estado, que, x, y))) return 'No te alcanzan los recursos';
  return null;
}

/** Lo que se recupera al vender una construcción, o null si no se puede vender. */
export function devolucion(estado, c) {
  const { costo, familia } = CONSTRUCCIONES[c.tipo];
  if (!costo) return null;
  if (c.pagado && sinEstrenar(c)) return { ...c.pagado }; // lo que costó, ni más ni menos: mover una torre recién puesta no se castiga
  // Un muro golpeado vale según la vida que le queda: muy roto, casi nada.
  const rotura = familia === 'muro' && c.progreso ? (c.vida / atributos(c).vidaMax) ** VENTA.rotura : 1;
  // Se cuenta sobre el precio ya rebajado: si no, construir y vender daría ganancia.
  const parte = (DEVOLUCION_DEMOLER + bono(estado, 'venta')) * rebaja(estado, c.tipo) * rotura;
  return Object.fromEntries(Object.entries(costo).map(([r, n]) => [r, Math.floor(n * parte + 1e-9)]));
}

/** Una torre que casi no disparó, o un muro al que nadie le pegó. */
const sinEstrenar = (c) => (CONSTRUCCIONES[c.tipo].familia === 'muro' ? c.ultimoGolpe === -Infinity : Boolean(CONSTRUCCIONES[c.tipo].torre) && (c.tiros ?? 0) < VENTA.tiros);

export function costoReparar(estado, c) {
  const { costo, costoReparar: propio } = CONSTRUCCIONES[c.tipo];
  const faltante = 1 - c.vida / atributos(c).vidaMax;
  const total = propio ?? costo;
  return Object.fromEntries(
    Object.entries(total).map(([r, n]) => [r, Math.ceil(n * REPARAR.fraccionCosto * faltante * (1 - bono(estado, 'reparar')) - 1e-9)]),
  );
}

export function costoMejora(c, atributo) {
  const rango = rangoMejora(c, atributo) + 1;
  // Las compartidas mejoran a todas a la vez: cada rango cuesta bastante más que el anterior.
  return { cristal: Math.round((c.progreso.compartido && c.progreso.costoMejora >= EXPANSION.costoMejora ? rango ** EXPANSION.curvaMejora : rango) * c.progreso.costoMejora) };
}

export const rangoMejora = (c, atributo) => c.progreso.mejoras[atributo] ?? 0;
/** Las mejoras de ese tipo, según su oficio. Rebajar el precio solo tiene sentido si vale para las próximas. */
export function mejorasDe({ tipo, progreso }) {
  if (CONSTRUCCIONES[tipo].sinMejoras) return []; // es de la historia, no de la base
  const { familia, aura } = CONSTRUCCIONES[tipo];
  return (aura ? MEJORAS_DE.zona : MEJORAS_DE[tipo] ?? MEJORAS_DE[familia] ?? MEJORAS_DE.otra).filter((a) => a !== 'precio' || progreso.compartido);
}
export const aceptaMejora = (c, atributo) => mejorasDe(c).includes(atributo);

function reparar(estado, c) {
  if (c.obra) return mal('No necesita reparación'); // todavía se está levantando
  if (c.vida >= atributos(c).vidaMax) return mal('No necesita reparación');
  if (estado.tiempo - c.ultimoGolpe < REPARAR.esperaTrasGolpe) return mal('La están atacando');
  const costo = costoReparar(estado, c);
  if (!alcanza(estado, costo)) return mal('No te alcanzan los recursos');
  pagar(estado, costo);
  c.vida = atributos(c).vidaMax;
  return bien;
}

const ORDENES = {
  construir(estado, { que, x, y }) {
    const motivo = impedimento(estado, que, x, y);
    if (motivo) return mal(motivo);
    pagar(estado, costoEn(estado, que, x, y));
    const pagado = { ...costoConstruir(estado, que) }; // lo que vale, sin descontar lo que se reemplaza: es lo que vuelve si se vende sin estrenar
    const viejo = reemplaza(estado, que, x, y);
    const suVeta = viejo && CONSTRUCCIONES[viejo.tipo].familia === 'mina' ? vetaDe(estado, viejo) : undefined;
    if (viejo) quitarConstruccion(estado, viejo);
    const nueva = agregarConstruccion(estado, que, x, y, suVeta);
    nueva.pagado = pagado;
    empezarObra(estado, nueva, Boolean(viejo && daLuz(viejo)));
    return bien;
  },

  demoler(estado, orden, c) {
    const vuelve = devolucion(estado, c);
    if (!vuelve) return mal('Eso no se puede vender');
    for (const [r, n] of Object.entries(vuelve)) estado.recursos[r] += n;
    quitarConstruccion(estado, c);
    return bien;
  },

  reparar: (estado, orden, c) => reparar(estado, c),
  /** Les marca a los guerreros de un cuartel dónde esperar. */
  reunir: (estado, { x, y }, c) => reunir(estado, c, x, y),

  repararTodo(estado) {
    const resultados = estado.construcciones.map((c) => reparar(estado, c));
    if (resultados.some((r) => r.ok)) return bien;
    return resultados.find((r) => r.motivo !== 'No necesita reparación') ?? mal('No hay nada para reparar');
  },

  mejorar(estado, { atributo }, c) {
    if (!aceptaMejora(c, atributo)) return mal('No admite esa mejora');
    if (rangoMejora(c, atributo) >= MEJORAS.rangoMax) return mal('Ya está al máximo');
    const costo = costoMejora(c, atributo);
    if (!alcanza(estado, costo)) return mal('No te alcanza el cristal');
    pagar(estado, costo);
    cambiarProgreso(estado, c, (p) => { p.mejoras[atributo] = (p.mejoras[atributo] ?? 0) + 1; });
    if (atributo === 'aura') estado.versionMapa++; // las zonas se recalculan con el mapa
    return bien;
  },

  /** Muchas mejoras de una vez. `cual`: todas o piso (ver `tandas`). Si el cristal no alcanza, sube las más baratas. */
  mejorarTanda(estado, { cual }) {
    if (cual !== 'todas' && cual !== 'piso') return mal('Tanda desconocida');
    const { lista, entran } = tandas(estado)[cual];
    if (!lista.length) return mal('No queda nada para subir');
    if (!entran) return mal('No te alcanza el cristal');
    for (const { id, atributo } of lista.slice(0, entran)) ORDENES.mejorar(estado, { atributo }, porId(estado, id));
    return { ok: true, texto: entran === 1 ? 'Subiste una mejora' : `Subiste ${entran} mejoras` };
  },

  /** `todas`: lo mismo para todas las de su tipo que estén esperando, si cada una aprende sola. */
  elegir(estado, { nivel, habilidad, todas }, c) {
    if (!c.progreso.pendientes.includes(nivel)) return mal('No hay habilidad para elegir');
    if (!habilidadesTipo(c.tipo)?.[nivel].some((h) => h.id === habilidad)) return mal('Esa habilidad no existe');
    for (const o of todas ? estado.construcciones.filter((o) => o.tipo === c.tipo) : [c]) {
      if (!o.progreso.pendientes.includes(nivel)) continue;
      cambiarProgreso(estado, o, (p) => {
        p.pendientes = p.pendientes.filter((n) => n !== nivel);
        p.habilidades.push(habilidad);
      });
    }
    estado.versionMapa++; // alguna habilidad cambia por dónde pasan los monstruos
    return bien;
  },

  /** El camino de un tipo del que todavía no hay ninguna en pie: las que se construyan ya nacen con él. */
  elegirSinObra(estado, { que, nivel, habilidad }) {
    const p = Object.hasOwn(estado.progresos, que) ? estado.progresos[que] : null;
    if (!p?.pendientes.includes(nivel)) return mal('No hay habilidad para elegir');
    if (!habilidadesTipo(que)?.[nivel].some((h) => h.id === habilidad)) return mal('Esa habilidad no existe');
    p.pendientes = p.pendientes.filter((n) => n !== nivel);
    p.habilidades.push(habilidad);
    estado.bonos.version++; // lo que ya se había calculado para ese tipo no vale más
    return bien;
  },

  /** Sube un rango de un nodo del árbol. */
  arbol(estado, { nodo }) {
    const motivo = subirNodo(estado, nodo);
    return motivo ? mal(motivo) : bien;
  },

  recoger: (estado, { x, y }) => recogerMeteorito(estado, x, y),

  /** Hacia dónde camina el héroe: dx y dy entre -1 y 1. Con sus ojos puede ir en cualquier dirección. */
  mover(estado, { dx, dy }) {
    if (!estado.heroe) return mal('En este modo no hay héroe');
    const paso = (n) => Math.max(-1, Math.min(1, n));
    Object.assign(estado.heroe, { dx: paso(dx), dy: paso(dy) });
    if (dx || dy) estado.heroe.llamado = null; // tomó el mando quien juega
    return bien;
  },

  /** En primera persona: hacia dónde mira y si está atacando o cubriéndose. */
  mirar(estado, { angulo, ataca = false }) {
    if (!estado.heroe?.primera) return mal('Solo en primera persona');
    Object.assign(estado.heroe, { mirando: angulo, ataca });
    return bien;
  },

  /** Va solo hasta ese lugar: volando derecho si tiene alas, o por el camino más corto. */
  llamar: (estado, lugar) => llamarHeroe(estado, lugar),
  saltar,
  volar(estado) {
    if (estado.heroe?.llamado) estado.heroe.llamado.apie = true; // si lo baja quien juega, no vuelve a despegar solo
    return volar(estado);
  },
  camara: (estado, { primera }) => cambiarCamara(estado, primera),
  cruzarPortal,
  viajar(estado, { x, y }) {
    const r = viajar(estado, x, y);
    if (r.ok) estado.heroe.llamado = null;
    return r;
  },

  bomba: (estado, { dx, dy }) => tirarBomba(estado, dx, dy),
  ascua: (estado) => pedirAscua(estado),
  poder: (estado, { id }) => pedirPoder(estado, id),
  /** Deja ir una esencia de las que juntó: hace lo suyo un rato y se pierde. */
  esencia: (estado, { id }) => usarEsencia(estado, id),
  /** El botón derecho con sus ojos: el primero de sus poderes que esté listo. */
  siguientePoder: (estado) => pedirSiguientePoder(estado),
  /** Aviva el Núcleo y da el regalo elegido. */
  avivar: (estado, orden) => avivar(estado, orden),
  /** Lanza un poder de dios sobre una casilla. */
  invocar: (estado, orden) => invocar(estado, orden),
  /** Elige un poder del árbol del héroe, con la brasa que tenga sin usar. */
  elegirPoder: (estado, { id }) => elegirPoder(estado, id),
  /** Resetea un poder: lo cambia por otro de su nivel. */
  cambiarPoder: (estado, { viejo, id }) => cambiarPoder(estado, viejo, id),
  /** Prende o apaga que el héroe use los poderes por su cuenta. */
  automatico(estado) {
    if (!estado.heroe) return mal('En este modo no hay héroe');
    if (estado.heroe.primera) return mal('Con sus ojos, los poderes los tirás vos');
    estado.heroe.auto = !estado.heroe.auto;
    return bien;
  },

  /** La clase del héroe (una sola vez), su nombre y su figura. */
  vocacion: (estado, orden) => elegirVocacion(estado, orden),
  /** Hace una pieza del héroe con materiales. */
  /** Sube una pieza del héroe gastando otra igual. */
  fusionar: (estado, { donde }) => fusionar(estado, donde),
  /** Le da la llama encapsulada a un arma, en el altar. */
  imbuir: (estado, { donde }) => imbuir(estado, donde),
  ponerAltar,
  guardarEnCofre,
  sacarDelCofre,
  acomodarCofre,
  agarrar: (estado, { id }) => agarrar(estado, id),
  equipar: (estado, { indice }) => equipar(estado, indice),
  moverPieza,
  quitarPieza,
  ordenarMochila: ({ heroe }) => (heroe && ordenarMochila(heroe) ? bien : mal('Así como está es como más entra')),
  /** Sube las alas del héroe un nivel, con cristal. */
  mejorarAlas: (estado) => mejorarAlas(estado),
  desarmar: (estado, { indice }) => desarmar(estado, indice),
  desarmarPeores,
  fijar: (estado, { donde }) => fijar(estado, donde),

  adelantar(estado) {
    if (estado.fase !== 'dia') return mal('No es de día');
    const premio = Math.ceil(estado.restante - 1e-6);
    estado.recursos.madera += premio;
    estado.recursos.piedra += premio;
    estado.restante = 0;
    return bien;
  },
};

const SIN_CONSTRUCCION = ['ascua', 'elegirSinObra', 'vocacion', 'esencia', 'bomba', 'mejorarTanda', 'fusionar', 'imbuir', 'ponerAltar', 'guardarEnCofre', 'sacarDelCofre', 'acomodarCofre', 'cambiarPoder', 'avivar', 'invocar', 'construir', 'repararTodo', 'adelantar', 'arbol', 'recoger', 'mover', 'llamar', 'poder', 'siguientePoder', 'elegirPoder', 'automatico', 'mirar', 'saltar', 'camara', 'cruzarPortal', 'viajar', 'equipar', 'desarmar', 'desarmarPeores', 'moverPieza', 'quitarPieza', 'ordenarMochila', 'fijar', 'volar', 'mejorarAlas', 'agarrar'];

const DEL_HEROE = ['ascua', 'vocacion', 'esencia', 'bomba', 'mover', 'llamar', 'poder', 'siguientePoder', 'elegirPoder', 'automatico', 'volar', 'mejorarAlas', 'equipar', 'desarmar', 'desarmarPeores', 'moverPieza', 'quitarPieza', 'ordenarMochila', 'fijar', 'agarrar']; // lo único que vale en la cueva

export function ejecutar(estado, orden) {
  if (estado.fase === 'victoria' || estado.fase === 'derrota') return mal('La partida terminó');
  if (!Object.hasOwn(ORDENES, orden.tipo)) return mal('Orden desconocida');
  if (estado.huella && !DEL_HEROE.includes(orden.tipo)) return mal('En la cueva el héroe está solo');
  const c = porId(estado, orden.id);
  if (!c && !SIN_CONSTRUCCION.includes(orden.tipo)) return mal('Esa construcción ya no existe');
  return ORDENES[orden.tipo](estado, orden, c);
}
