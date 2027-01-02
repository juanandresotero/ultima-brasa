import { AUTOMATICO as A, CIELO, CONSTRUCCIONES, CUEVA, ENEMIGOS, EVOLUCIONES, FUSION, HEROE as H, MANOS, PANTANOS, PODERES, PODERES_CLASICOS, RASGOS, RESETEAR_PODER, ROPA, SIN_ESCUDO, TECLAS_PODER, VOCACIONES } from '../datos.js';
import { IMBUIR } from '../datos-imbuir.js';
import { atributos } from './atributos.js';
import { azar, entero } from './azar.js';
import { daniarEnemigo } from './combate.js';
import { alAlcance, PUERTA } from './camino.js';
import { esMejor } from './equipo.js';
import { porMision } from './experiencia.js';
import { darBomba } from './bombas.js';
import { bloqueada, cierra, construccionEn, dentro, distancia } from './estado.js';
import { rumboLlamado } from './llamar.js';
import { frenarConCampo, gastarCarga, pasiva, pasoHeredado } from './heredado.js';
import { iluminar } from './luz.js';
import { golpearPiedra } from './misiones.js';
import { acomodar, entraEnMochila, lugarPara, meter, ordenarMochila, ubicar } from './mochila.js';
import { multitud } from './oleadas.js';
import { conPrestado, dePrestado, pasoPrestado, volverDelGolpe } from './prestado.js';
import { golpeDeVeta, parteVeta } from './veta.js';
import { armaEnMano, conEscudo, deClase, enLaOtra, equipoInicial, pesoRasgo, rige, sirveAhora, sortearArma, sortearMano, sortearPeso, sortearRopa, vaCon, vestir } from './vocacion.js';
import { cambiarAliento, pasoVuelo, velocidadAlas } from './vuelo.js';

const RANURAS = Object.keys(H.piezas);
const sinPiezas = () => Object.fromEntries(RANURAS.map((r) => [r, null]));
const AL_LADO = 1.1; // a esta distancia recoge su bolsa
const TREGUA = 4; // segundos sin recibir golpes antes de empezar a curarse

/** Arranca cautivo en la prisión del mundo: hay que iluminarlo y vencer a su guardia para poder usarlo. */
export function crearHeroe({ prision: { x, y, nido }, bonos }, quien) {
  return vestir({
    bonos, // lo que le da el árbol de la partida
    cautivo: true, nido,
    x, y, antesX: x, antesY: y, dx: 0, dy: 0, mirando: 0,
    vida: H.vida, ki: H.ki, nivel: 1, puntos: 0, brasas: 0, luz: 0, luzPuesta: '',
    golpeEn: 0, ultimoGolpe: -Infinity, muertoHasta: 0, desafioHasta: 0, pasoHasta: 0,
    listo: {}, pedido: null, animo: 0, // animo: fuerza extra que le da su mascota
    poderes: [], dones: [], // los que eligió en su árbol, y lo que algún poder le está sumando por un rato
    piezas: sinPiezas(), mochila: [],
    auto: true, // usa los poderes por su cuenta; con sus ojos espera, y al volver a la vista de arriba sigue como estaba
  }, quien);
}

/** Pone al día partidas guardadas de versiones anteriores: poderes que ya no están y equipo de cuando era solo un número por ranura. */
export function actualizarEquipo(estado) {
  const h = estado.heroe;
  h.auto ??= true; // antes venía apagado: el que nunca lo tocó lo tiene como los de ahora
  if (!PODERES[h.pedido]) h.pedido = null; // pudo quedar pedido un poder que ya no existe
  // Lo mágico es siempre del nivel más alto, también lo que salió cuando había menos niveles.
  const sueltas = [estado, estado.cueva?.mapa].filter(Boolean).flatMap((m) => [...(m.caidos ?? []).map((c) => c.pieza), ...(m.bolsas ?? []).flatMap((b) => (h.mochila ? b.piezas : []))]);
  for (const p of [...sueltas, ...(h.mochila ?? []), ...Object.values(h.piezas)]) if (p?.rasgo && esMagica(p)) p.grado = H.grados.length;
  if (h.mochila) return soltarSobrantes(estado);
  const aPieza = (piezas) => (ranura) => (piezas[ranura] ? { ranura, grado: piezas[ranura], rasgo: Object.keys(RASGOS[ranura])[0] } : null);
  h.piezas = Object.fromEntries(RANURAS.map((r) => [r, aPieza(h.piezas)(r)]));
  h.mochila = [];
  for (const b of estado.bolsas) b.piezas = RANURAS.map(aPieza(b.piezas)).filter(Boolean);
}

/** Lo que no entra en la mochila (de una partida de cuando iba por cantidad, o lo que se junta al cruzar de acto) queda en el piso, alrededor de él. Se guarda primero lo que más vale. */
export function soltarSobrantes(estado) {
  const h = estado.heroe;
  const orden = new Map([...h.mochila].sort((a, b) => Boolean(b.fija) - Boolean(a.fija) || esMagica(b) - esMagica(a) || valorPieza(b) - valorPieza(a)).map((p, i) => [p, i]));
  const { sobran } = acomodar({ ...h, mochila: [...orden.keys()] });
  if (!sobran.length) return;
  h.mochila = h.mochila.filter((p) => !sobran.includes(p));
  const mapa = estado.cueva?.adentro ? estado.cueva.mapa : estado;
  for (const p of sobran) dejarCaer(mapa, p, { x: Math.round(h.x), y: Math.round(h.y) }, [], { tope: Infinity });
}

/** El héroe, si está en pie. */
export const vivo = (estado) => (estado.heroe && !estado.heroe.muertoHasta && !estado.heroe.cautivo ? estado.heroe : null);
/** Cuánto apura la vida del héroe: 0 con más de un tercio, y sube hasta 1 cuando le queda la décima parte. */
export const apuroDeVida = (h, { vidaMax }) => (h.cautivo || h.muertoHasta ? 0 : Math.min(1, Math.max(0, (0.35 - h.vida / vidaMax) / 0.25)));
export const evolucion = (h) => EVOLUCIONES.findLast((e) => e.nivel <= h.nivel);
/** Los poderes que sabe, en el orden en que los eligió: ese orden es el de sus teclas. Las partidas de antes del árbol traían los cinco de siempre, uno por brasa. */
export const poderesDe = (h) => h.poderes ?? PODERES_CLASICOS.slice(0, h.brasas);
/** Cuántos le falta elegir: uno por cada brasa que todavía no usó. */
export const porElegir = (h) => Math.max(0, Math.min(TECLAS_PODER.length, h.brasas ?? 0) - poderesDe(h).length);
const ORDINAL = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto'];
/** Los cinco que ofrece la brasa número `n`, contando desde 1: uno de cada rama. */
export const deBrasa = (n) => Object.keys(PODERES).filter((id) => PODERES[id].fila === n);

/** Una brasa nueva le deja elegir un poder entre los cinco que trae: los otros cuatro se pierden. La gana aunque esté caído o todavía atado. */
export function aprenderPoder(estado, { x, y }, eventos) {
  const h = estado.heroe;
  if (!h || h.brasas >= TECLAS_PODER.length) return;
  h.poderes ??= poderesDe(h);
  h.brasas++;
  eventos.push({ tipo: 'poderNuevo', x, y });
}

/** De dónde sale el próximo poder: "Se gana…". */
export const comoSeGana = (estado) => (estado.modo === 'expansion' ? 'con otra hoguera' : 'aguantando más noches');

/** Por qué no puede aprender ese poder ahora, o null si puede. */
export function comoSeAprende(estado, id) {
  const h = estado.heroe;
  const mios = poderesDe(h);
  if (mios.includes(id)) return 'Ya lo sabe';
  const { fila } = PODERES[id];
  if (fila <= mios.length) return 'Descartado: en su lugar eligió otro';
  if (fila > mios.length + 1) return `Se ofrece como ${ORDINAL[fila - 1]} poder`;
  if (porElegir(h)) return null;
  if (estado.modo !== 'expansion') return 'Se elige aguantando más noches';
  const apagadas = estado.apagadasAfuera ?? estado.hogueras.filter((o) => o.encendidaEn === undefined).length;
  return apagadas ? 'Se elige con la próxima hoguera que enciendas' : 'Se elige con las lágrimas de sol, después del portal';
}

/** Elige un poder de los cinco de su brasa. */
export function elegirPoder(estado, id) {
  const h = estado.heroe;
  if (!h || !PODERES[id]) return { ok: false, motivo: 'Ese poder no existe' };
  const motivo = comoSeAprende(estado, id);
  if (motivo) return { ok: false, motivo };
  h.poderes = [...poderesDe(h), id];
  return { ok: true };
}

export const costoResetear = (id) => RESETEAR_PODER * PODERES[id].fila;

/** Resetea un solo poder: lo cambia por otro de los cinco de su mismo nivel. Los demás no se tocan y el nuevo queda en la misma tecla. */
export function cambiarPoder(estado, viejo, nuevo) {
  const h = estado.heroe;
  const mios = h ? poderesDe(h) : [];
  if (!mios.includes(viejo)) return { ok: false, motivo: 'Ese poder no lo tiene' };
  if (!PODERES[nuevo] || PODERES[nuevo].fila !== PODERES[viejo].fila) return { ok: false, motivo: 'Se cambia por otro del mismo nivel' };
  if (mios.includes(nuevo)) return { ok: false, motivo: 'Ya lo sabe' };
  const costo = costoResetear(viejo);
  if (estado.recursos.cristal < costo) return { ok: false, motivo: `Te falta cristal: cambiarlo cuesta ${costo}` };
  estado.recursos.cristal -= costo;
  h.poderes = mios.map((id) => (id === viejo ? nuevo : id));
  h.dones = (h.dones ?? []).filter((d) => d.id !== viejo);
  h.listo[nuevo] = Math.max(h.listo[nuevo] ?? 0, estado.tiempo + PODERES[nuevo].espera); // arranca recargando: cambiar no sirve para tirar dos seguidos
  return { ok: true, texto: `${PODERES[nuevo].nombre} en lugar de ${PODERES[viejo].nombre}` };
}

/** Antes los poderes venían con el nivel: en partidas de entonces conserva los que ya tenía. */
export function actualizarPoderes(estado) {
  const h = estado.heroe;
  if (h.brasas !== undefined) { h.poderes ??= poderesDe(h); return; } // las de antes del árbol se quedan con los que tenían, y eligen los que falten
  const prendidas = estado.hogueras.filter((o) => o.encendida);
  for (const o of prendidas) o.encendidaEn ??= 0;
  h.brasas = Math.max(prendidas.length, EVOLUCIONES.filter((e) => e.nivel <= h.nivel).length);
  h.poderes = poderesDe(h);
}
export const esMagica = (pieza) => Boolean(rasgoDe(pieza)?.magica);
/** Las piezas del dragón tienen nombre propio. Las demás se llaman según su nivel: del palo de madera a la espada celestial. */
export const nombrePieza = (pieza) => nombreBase(pieza) + (pieza.fusion ? ` +${pieza.fusion}` : '');
function nombreBase(pieza) {
  const { ranura, grado, clase, de } = pieza;
  if (esMagica(pieza)) return rasgoDe(pieza).deClase[ranura === 'arma' ? armaDe(pieza).familia : clase] ?? rasgoDe(pieza).nombre;
  if (ranura === 'arma' && (clase ?? 'espada') !== 'espada') return `${armaDe(pieza).nombre} ${H.grados[grado - 1]}`;
  if (de && ROPA[de].prendas[ranura]) return `${ROPA[de].prendas[ranura]} ${ROPA[de].niveles[grado - 1]}`;
  return (MANOS[clase]?.niveles ?? H.nombres[ranura])[grado - 1];
}
export const rasgoDe = ({ ranura, rasgo }) => RASGOS[ranura][rasgo];
/** Las habilidades de una pieza. Si trae una que ya no existe (de una partida vieja), no cuenta: antes rompía todo lo que la mirara. */
export const rasgosDe = (pieza) => [pieza.rasgo, pieza.rasgo2, pieza.rasgo3].map((r) => r && RASGOS[pieza.ranura]?.[r]).filter(Boolean);
/** Su grado de magia, de 0 (normal) a 3 (reliquia ancestral). Las piezas del dragón son reliquias. */
export const magiaDe = (pieza) => (esMagica(pieza) ? H.magias.length - 1 : rasgosDe(pieza).length);
/** Los regalos de fusión que le tocan: los de su ranura o, en la otra mano, los de lo que sea. */
export const dadoPorFusion = ({ ranura, clase }) => FUSION.da[MANOS[clase] ? clase : ranura];
/** Lo que suma por estar fusionada (fusion.js): un regalo por nivel. */
export const fusionesDe = (pieza) => (pieza.fusion ? dadoPorFusion(pieza).slice(0, pieza.fusion) : []);
export const esRara = (pieza) => magiaDe(pieza) >= 2;
/** ¿Es un arma que puede recibir la llama encapsulada? Del nivel más alto y reliquia ancestral (imbuir.js). */
export const llamaPara = (pieza) => pieza?.ranura === 'arma' && pieza.grado >= H.grados.length && magiaDe(pieza) >= H.magias.length - 1;
/** Qué le falta al equipo puesto para que aparezcan llamas encapsuladas, o null si ya está. */
export function faltaParaLlama({ piezas }) {
  const puestas = RANURAS.map((r) => piezas[r]);
  const faltan = puestas.filter((p) => !p || magiaDe(p) < H.magias.length - 1).length;
  if (faltan) return `${faltan === 1 ? 'una pieza que no es' : `${faltan} piezas que no son`} reliquia ancestral`;
  if (!llamaPara(piezas.arma)) return `un arma de nivel ${H.grados.length}`;
  const bajas = puestas.filter((p) => p.grado < H.grados.length);
  const { flojas, fusionadas } = IMBUIR.equipo;
  if (bajas.some((p) => p.grado < H.grados.length - 1)) return `todo de nivel ${H.grados.length - 1} para arriba`;
  const sinFusion = bajas.filter((p) => (p.fusion ?? 0) < dadoPorFusion(p).length).length;
  const sobran = Math.max(sinFusion - flojas, bajas.length - flojas - fusionadas);
  return sobran > 0 ? `subir ${sobran === 1 ? 'una pieza' : `${sobran} piezas`} a nivel ${H.grados.length}` : null;
}
export const seImbuye = (estado) => estado.modo === 'expansion' && estado.episodio >= IMBUIR.desde;
/** Qué arma es. Las de partidas viejas, y pelear sin nada, cuentan como espada. */
export const armaDe = (pieza) => armaEnMano({ arma: pieza });
/** Cuántas veces suma lo suyo una pieza de ese nivel. */
export const valorGrado = (grado) => Math.min(grado, H.gradoPleno) + Math.max(0, grado - H.gradoPleno) / 2;

/**
 * Todo lo que vale el héroe ahora: nivel, clase, equipo con sus rasgos, ki y el ánimo de su mascota. Lo que lleva en la otra mano no cuenta si no va con su arma.
 * `medida`: el arma con la que se sacan las cuentas, para comparar piezas sin que pese el tipo de arma (equipo.js).
 */
export function atributosHeroe(h, medida) {
  const n = h.nivel - 1;
  const arma = medida ?? armaDe(h.piezas.arma);
  const mano = enLaOtra(h.piezas);
  const usa = Boolean(medida) || vaCon(mano, arma.familia);
  const escudo = medida ? mano === 'escudo' : conEscudo(h);
  const puestas = RANURAS.map((r) => h.piezas[r]).filter((p) => p && (p.ranura !== 'escudo' || usa));
  const con = (ranura) => 1 + H.piezas[ranura][1] * valorGrado(h.piezas[ranura]?.grado ?? 0);
  const suman = [...puestas.flatMap((p) => [...rasgosDe(p), ...fusionesDe(p)]), ...deClase(h)].filter((x) => rige(x, h.piezas));
  const deMano = usa && h.piezas.escudo ? MANOS[mano].porGrado ?? {} : {};
  const rasgo = (k) => suman.reduce((t, x) => t + (x[k] ?? 0), (deMano[k] ?? 0) * valorGrado(h.piezas.escudo?.grado ?? 0));
  // Lo que le suma de velocidad el equipo. Con sus ojos vale una parte: entero, de cerca, se ve como si patinara.
  const deEquipo = con('rodilleras') * con('botas') * (1 + rasgo('velocidad'));
  const ligereza = h.primera ? 1 + (deEquipo - 1) * H.primera.equipo : deEquipo;
  const don = (k) => h.bonos?.general[k] ?? 0;
  const dePoder = (k) => (h.dones ?? []).reduce((t, d) => t + (d[k] ?? 0), dePrestado(h, k)); // lo que le suma un poder o una esencia mientras dura
  // La oscuridad le quita una parte de cada cosa; el árbol le devuelve algo de lo que pierde.
  const pesa = (parte) => 1 + (parte - 1) * (1 - don('heroeSombra'));
  const enSombra = (k) => (h.enSombra ? pesa(H.sombra[k]) : 1);
  const kiMax = H.ki * (1 + H.porNivel.ki * n) * con('amuleto') * (1 + rasgo('ki')) * (1 + don('heroeKiMax'));
  const conKi = H.fuerzaPorKi * Math.sqrt(Math.min(1, Math.max(0, h.ki / kiMax))); // el ki es la fuerza de todo lo que hace: golpes, tiros y poderes
  const crecio = Math.min(1, (kiMax - H.ki) / (H.kiParaLuzMax - H.ki));
  return {
    vidaMax: H.vida * (1 + H.porNivel.vida * n) * con('armadura') * con('casco') * (1 + rasgo('vida')) * (1 + don('heroeVida')),
    kiMax,
    luzMax: H.luzInicial + (H.luzMax - H.luzInicial) * crecio + don('heroeLuz') + rasgo('luz') + dePoder('luz'),
    fuerza: (1 + H.porNivel.danio * n) * con('arma') * con('guantes') * (1 + rasgo('danio')) * (1 + don('heroeDanio')) * conKi * (1 + h.animo) * (1 + dePoder('fuerza')) * enSombra('fuerza'),
    golpe: H.espada.danio * arma.danio * (1 + rasgo('filo')), // solo para el arma: `fuerza` también vale para los poderes
    poder: (1 + (arma.poder ?? 0)) * (1 + rasgo('poder')), // y esto, solo para los poderes
    cadencia: H.espada.cadencia * arma.cadencia * (1 + rasgo('cadencia') + dePoder('cadencia')),
    alcance: H.espada.alcance + arma.alcance + rasgo('largo'),
    blancos: arma.blancos + rasgo('blancos'),
    velocidad: H.velocidad * ligereza * (h.volando ? velocidadAlas(h) * (h.vuelaOscuro ? pesa(H.sombraVolando.velocidad) : 1) : 1) * (1 + dePoder('velocidad')) * enSombra('velocidad'),
    curaEnLuz: H.curaEnLuz * (1 + rasgo('cura')),
    kiEnLuz: H.kiEnLuz * (1 + rasgo('recargaKi')),
    kiEnSombra: H.kiEnSombra * Math.max(0.2, 1 + rasgo('gastoKi')) * (1 - don('heroeKi')),
    dolor: enSombra('dolor') * Math.max(0, 1 - dePoder('aguante')),
    regenera: dePoder('regenera'), // parte de su vida que recupera por segundo
    espera: Math.max(0.4, 1 + rasgo('espera')) * (1 - don('heroeEspera')),
    freno: Math.min(H.frenoMax, (escudo ? H.escudo : SIN_ESCUDO) + rasgo('freno')), // de cada golpe, sin hacer nada
    bloqueo: escudo ? Math.min(0.95, H.bloqueo + con('escudo') - 1 + rasgo('bloqueo')) : 0, // al cubrirse
    para: escudo ? Math.min(H.paraMax, rasgo('para')) : 0, // la suerte de frenar uno entero
    vista: H.vista * Math.max(0.12, 1 - rasgo('sigilo') - dePoder('sigilo')), // desde dónde lo descubren
    robo: rasgo('robo') + dePoder('robo'),
    espinas: rasgo('espinas') + dePoder('espinas'),
    veta: parteVeta(h.piezas.arma), // lo que agrega a cada golpe un arma imbuida
  };
}

/** El ki por segundo que le saca lo oscuro. Crece con su ki, así aguanta parecido tenga el que tenga; los rasgos que lo bajan siguen valiendo. */
export const gastoEnSombra = (a, cueva = false) => (a.kiEnSombra / H.kiEnSombra) * (cueva ? a.kiMax / H.enCueva.aOscuras : Math.max(H.kiEnSombra, a.kiMax / H.aOscuras));

export function pasoHeroe(estado, dt, eventos) {
  const h = estado.heroe;
  if (!h) return;
  h.antesX = h.x;
  h.antesY = h.y;
  if (h.cautivo) return liberar(estado, h, eventos);
  if (h.muertoHasta) {
    if (estado.tiempo >= h.muertoHasta) revivir(estado, h, eventos);
    return;
  }
  pasoHeredado(h, dt, eventos);
  pasoPrestado(estado, h, dt, { alrededor: (radio) => alrededor(estado, h, radio), pegar: (e, danio) => pegar(estado, h, e, danio * atributosHeroe(h).fuerza, eventos) }, eventos);
  const luzPropia = estado.episodio === 3 && estado.modo === 'expansion'; // con lo que le dejó la reliquia lleva su propia luz: lo oscuro no lo debilita y lo gasta menos
  const leLlega = !enLuzDeBase(estado, h) && estado.tiempo >= h.pasoHasta && !conPrestado(h, 'enLuz'); // la oscuridad lo alcanza
  h.enSombra = !luzPropia && !h.volando && leLlega;
  h.vuelaOscuro = !luzPropia && Boolean(h.volando) && leLlega;
  if (h.dones?.length) h.dones = h.dones.filter((d) => d.hasta > estado.tiempo);
  const a = atributosHeroe(h);
  if (a.regenera) h.vida = Math.min(a.vidaMax, h.vida + a.vidaMax * a.regenera * dt);
  h.vista = a.vista;
  // Cayó sin aliento en la oscuridad: un momento sin moverse ni pelear. Un mareo que termina más lejos de lo que dura uno es una hora vieja,
  // de otro mapa o de una partida guardada antes: no cuenta. Sin esto, al entrar a una cueva después de haberse mareado afuera quedaba clavado.
  const mareado = h.mareadoHasta > estado.tiempo && h.mareadoHasta <= estado.tiempo + H.alas.mareo;
  const pantano = h.pantano && !h.volando && !estado.huella ? PANTANOS.paso : 1; // metido en un charco de oscuridad casi no avanza (pantanos.js)
  const llamado = mareado || h.dx || h.dy ? null : rumboLlamado(estado, h);
  caminar(estado, h, mareado ? 0 : a.velocidad * dt * pantano * (h.cepo?.hasta > estado.tiempo ? 1 - h.cepo.frena : 1), llamado ?? [h.dx, h.dy]);
  const cueva = Boolean(estado.huella);
  const enCasa = cueva ? (estado.fogones ?? []).some((f) => f.prendido && distancia(f, h) < H.enCueva.fogon) : enLuzDeBase(estado, h);
  if (enCasa) {
    if (!h.volando) h.ki = Math.min(a.kiMax, h.ki + a.kiEnLuz * dt);
    if (estado.tiempo - h.ultimoGolpe >= TREGUA) h.vida = Math.min(a.vidaMax, h.vida + a.curaEnLuz * dt);
  } else if (h.volando) { // se suma a lo que cuesta volar (vuelo.js), y si se queda sin ki, ahí mismo cae
    if (leLlega) h.ki = Math.max(0, h.ki - gastoEnSombra(a) * H.sombraVolando.ki * (luzPropia ? H.gastoConLuzPropia : 1) * dt);
  } else if (estado.tiempo >= h.pasoHasta && !conPrestado(h, 'enLuz')) {
    const habia = h.ki > 0;
    const piso = cueva ? a.kiMax * H.enCueva.minimo : 0;
    h.ki = h.ki < piso ? Math.min(piso, h.ki + a.kiEnLuz * dt) : Math.max(piso, h.ki - gastoEnSombra(a, cueva) * (luzPropia ? H.gastoConLuzPropia : 1) * dt);
    if (!h.ki && habia) eventos.push({ tipo: 'sinKi', x: h.x, y: h.y });
    if (!h.ki) herir(estado, h, H.vidaSinKi * dt, eventos); // sin ki, la oscuridad lo consume
  }
  if (h.muertoHasta) return;
  pasoVuelo(estado, h, dt, (radio, danio) => { for (const e of alrededor(estado, h, radio)) pegar(estado, h, e, danio * a.fuerza, eventos); }, eventos);
  const encendidas = estado.hogueras.filter((o) => o.encendida).length;
  if (encendidas > (h.logros ?? 0)) h.logros = encendidas;
  if (!Number.isFinite(h.puntos)) h.puntos = 0;
  if (h.puntos >= paraSubirHeroe(h)) ganarPuntos(estado, h, 0, eventos); // cumplió el logro que le faltaba
  if (h.auto && !h.primera && !h.pedido && !mareado) decidir(estado, h, a, enCasa);
  if (h.pedido && !mareado) lanzar(estado, h, eventos);
  if (!mareado) golpear(estado, h, eventos);
  recogerBolsas(estado, h, eventos);
  alumbrar(estado, h, a);
}

// Queda libre cuando la luz de tu base llega hasta él y ya no queda ninguno de sus guardias.
function liberar(estado, h, eventos) {
  if (!estado.luzBase[h.y * estado.lado + h.x]) return;
  if (!estado.nidos[h.nido - 1].despierto || estado.enemigos.some((e) => e.nido === h.nido)) return;
  Object.assign(h, { cautivo: false, dx: 0, dy: 0 });
  eventos.push({ tipo: 'heroeLibre', x: h.x, y: h.y });
}

const enLuzDeBase = (estado, { x, y }) => estado.luzBase[Math.round(y) * estado.lado + Math.round(x)] === 1;

function caminar(estado, h, avance, [dx, dy]) {
  const largo = Math.hypot(dx, dy);
  if (!largo) return;
  if (!h.primera) h.mirando = Math.atan2(dy, dx); // con sus ojos, camina para un lado y mira para otro
  const paso = (avance / largo) * (h.primera ? H.primera.velocidad : 1);
  // Volando pasa por encima de todo, menos de una puerta de sombra: tampoco la rodea.
  const libre = h.volando ? (x, y) => dentro(estado, Math.round(x), Math.round(y)) && alAlcance(estado, x, y) && estado.terreno[Math.round(y) * estado.lado + Math.round(x)] !== PUERTA : h.primera ? (x, y) => cabe(estado, h, x, y) : (x, y) => !bloqueada(estado, Math.round(x), Math.round(y)) && !tapiado(estado, h, x, y);
  const [nx, ny] = [h.x + dx * paso, h.y + dy * paso];
  // Si choca de frente con un monte, resbala por el costado.
  if (libre(nx, ny)) [h.x, h.y] = [nx, ny];
  else if (libre(nx, h.y)) h.x = nx;
  else if (libre(h.x, ny)) h.y = ny;
  if (!h.volando && !h.primera && tapiado(estado, h, nx, ny)) h.topoMuro = estado.tiempo; // para avisarle que hacen falta puertas
}

const ESQUINAS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
/** Visto de arriba pasa entre las torres, pero no a través de una muralla: para eso están las puertas. De una en la que quedó metido, siempre puede salir. */
function tapiado(estado, h, x, y) {
  const r = H.cuerpo;
  return ESQUINAS.some(([dx, dy]) => {
    const c = construccionEn(estado, Math.round(x + dx * r), Math.round(y + dy * r));
    return cierra(c) && c !== construccionEn(estado, Math.round(h.x + dx * r), Math.round(h.y + dy * r));
  });
}

/** Con sus ojos pasa a través de torres, minas y faroles, igual que visto de arriba: lo único construido que lo frena es un muro, y para eso están las puertas. De donde quedó metido, siempre puede salir. */
function cabe(estado, h, x, y) {
  const r = H.primera.cuerpo;
  return [[-r, -r], [r, -r], [-r, r], [r, r]].every(([dx, dy]) => {
    const [cx, cy] = [Math.round(x + dx), Math.round(y + dy)];
    const yaEstaba = Math.round(h.x + dx) === cx && Math.round(h.y + dy) === cy;
    return yaEstaba || (!bloqueada(estado, cx, cy) && !cierra(construccionEn(estado, cx, cy)));
  });
}

export function saltar(estado) {
  const h = vivo(estado);
  if (!h?.primera) return { ok: false, motivo: 'Solo se salta en primera persona' };
  if (!(h.saltaHasta > estado.tiempo)) h.saltaHasta = estado.tiempo + H.primera.salto;
  return { ok: true };
}

// Su luz crece con el ki. Solo se recalcula cuando cambia de casilla o de tamaño.
function alumbrar(estado, h, a) {
  h.luz = Math.round((H.luzMin + (a.luzMax - H.luzMin) * (h.ki / a.kiMax)) * 2) / 2;
  const puesta = `${Math.round(h.x)},${Math.round(h.y)},${h.luz}`;
  if (puesta === h.luzPuesta) return;
  h.luzPuesta = puesta;
  iluminar(estado);
}

/** Pega a un enemigo y gana la parte de su experiencia que corresponde al daño que hizo. */
export function pegar(estado, h, e, cantidad, eventos) {
  if (ENEMIGOS[e.tipo].soloConOjos && !h.primera) return; // a Ella solo se la hiere viéndola a los ojos
  const antes = e.vida;
  daniarEnemigo(estado, e, cantidad, eventos);
  const hecho = antes - Math.max(0, e.vida);
  e.delHeroe = (e.delHeroe ?? 0) + hecho;
  if (antes > 0 && e.vida <= 0) e.remato = true;
  const { robo, vidaMax } = atributosHeroe(h);
  if (robo) h.vida = Math.min(vidaMax, h.vida + hecho * robo);
  const vale = H.experiencia[e.tipo] * (1 + H.experienciaPorNivel * (e.nivel - 1)) / (ENEMIGOS[e.tipo].jefe ? 1 : multitud(estado));
  ganarPuntos(estado, h, (hecho / e.vidaMax) * vale * porMision(estado), eventos);
}

/** Los que murieron en este paso y él había lastimado dejan algo, aunque los haya rematado una torre. */
export function dejarBotin(estado, eventos) {
  for (const e of estado.enemigos) if (e.vida <= 0 && e.delHeroe > 0) {
    const h = estado.heroe;
    if (h.volando && e.remato && ENEMIGOS[e.tipo].vuela) cambiarAliento(h, CIELO.ki); // cada uno que remata arriba le devuelve aliento
    soltar(estado, h, e, eventos);
  }
}

/** Equipo, que cae al piso; o, si lo remató él, cristal o esencia, que lo cura y le devuelve ki. */
function soltar(estado, h, { tipo, x, y, delHeroe, vidaMax: vida, remato }, eventos) {
  const B = H.botin;
  const lugar = { x: Math.round(x), y: Math.round(y) };
  const { jefe } = ENEMIGOS[tipo];
  const suerte = B.ayudo + (B.solo - B.ayudo) * Math.min(1, delHeroe / vida);
  soltarLlama(estado, h, lugar, jefe, eventos);
  if (azar(estado) < (B.pieza[tipo] * suerte * (estado.huella ? CUEVA.botin : 1)) / (jefe ? 1 : multitud(estado))) {
    for (let i = 0; i < (jefe ? B.piezasDeJefe : 1); i++) {
      const minimo = 1 + (jefe ? 1 : 0) + (estado.modo === 'expansion' ? 0 : Math.floor(estado.noche / B.nochesPorGrado)) + (azar(estado) < B.mejor ? 1 : 0);
      const ranura = RANURAS[entero(estado, 0, RANURAS.length - 1)];
      dejarCaer(estado, crearPieza(estado, lugar, { ranura, minimo, suerte: H.suerteMagia[jefe ? 'jefe' : estado.huella ? 'cueva' : 'comun'] }), lugar, eventos);
    }
  } else if (!remato || (estado.huella && azar(estado) > 1 / multitud(estado))) return; // en la cueva son muchos más: si cada uno curara, más bichos serían más vida
  else if (azar(estado) < B.esencia) {
    const { vidaMax, kiMax } = atributosHeroe(h);
    h.vida = Math.min(vidaMax, h.vida + vidaMax * B.cura);
    const tenia = h.ki;
    h.ki = Math.min(kiMax, h.ki + kiMax * B.ki);
    eventos.push({ tipo: 'botin', que: 'esencia', ...lugar, ki: Math.round(h.ki - tenia), texto: darBomba(h) ? '+vida, ki y una bomba de luz' : '+vida y ki' });
  } else if (azar(estado) < B.cristal) {
    estado.recursos.cristal += B.cuantoCristal;
    eventos.push({ tipo: 'botin', que: 'cristal', ...lugar, texto: `+${B.cuantoCristal} cristal` });
  }
}

/** Una llama encapsulada, solo con el equipo listo. La primera es segura a los pocos minutos, y trae el altar; las demás, por suerte y de los jefes. */
function soltarLlama(estado, h, lugar, jefe, eventos) {
  if (!seImbuye(estado) || faltaParaLlama(h)) return;
  const tiene = (h.imbuir = { residuos: 0, llamas: 0, dadas: 0, ...h.imbuir });
  const primera = !tiene.dadas;
  if (primera) {
    if (!(tiene.desde <= estado.tiempo)) tiene.desde = estado.tiempo; // desde cuándo lo tiene listo; en otro mundo el reloj empieza de nuevo
    if (estado.tiempo - tiene.desde < IMBUIR.espera) return;
  } else if (!jefe || tiene.dadas >= IMBUIR.tope || azar(estado) >= IMBUIR.jefe) return;
  Object.assign(tiene, { llamas: tiene.llamas + 1, dadas: tiene.dadas + 1, altar: true });
  eventos.push({ tipo: 'llamaCae', ...lugar, primera });
}

/** La evolución que tiene trabada por falta de un logro, o null. */
export function evolucionTrabada(estado, h) {
  const sigue = EVOLUCIONES.find((e) => e.nivel === h.nivel + 1);
  if (!sigue?.pide) return null;
  const { hogueras = 0, piedra } = sigue.pide;
  // `logros` recuerda el máximo: si después apagan una hoguera, no se pierde.
  // En el episodio 2 no hay piedra oscura: quedó rota en el mundo de antes. Sin esto, allá el héroe no pasaba del nivel 19.
  // En Oleadas y Asedio no hay hogueras que encender ni piedra que romper.
  const listo = estado.modo !== 'expansion' || (h.logros ?? 0) >= hogueras && (!piedra || estado.piedra?.rota || estado.episodio === 2);
  return listo ? null : sigue;
}

/** Experiencia que pide el nivel siguiente. */
export function paraSubirHeroe(h) {
  const { costoNivel, curvaNivel } = h.aventura ? H.aventura : H;
  return Math.round(costoNivel * h.nivel ** curvaNivel);
}

function ganarPuntos(estado, h, puntos, eventos) {
  if (h.nivel >= H.nivelMax) return;
  if (!Number.isFinite(h.puntos)) h.puntos = 0; // una cuenta que alguna vez no dio un número lo dejaba sin subir nunca más ("le faltan NaN de experiencia")
  if (!Number.isFinite(puntos)) return;
  h.puntos += puntos;
  while (h.nivel < H.nivelMax && h.puntos >= paraSubirHeroe(h)) {
    if (evolucionTrabada(estado, h)) {
      h.puntos = paraSubirHeroe(h); // la barra queda llena, esperando el logro
      return;
    }
    h.puntos -= paraSubirHeroe(h);
    const antes = atributosHeroe(h).vidaMax;
    h.nivel++;
    h.vida += atributosHeroe(h).vidaMax - antes;
    const nueva = EVOLUCIONES.find((e) => e.nivel === h.nivel);
    eventos.push({ tipo: 'nivelHeroe', x: h.x, y: h.y, nivel: h.nivel, evolucion: nueva?.nombre });
  }
}

const alrededor = (estado, h, radio) => estado.enemigos.filter((e) => e.vida > 0 && distancia(e, h) - (ENEMIGOS[e.tipo].cuerpo ?? 0) <= radio);
/** Cuánto se aparta un punto de hacia donde mira, en radianes. */
const desvio = (h, p) => Math.abs(Math.atan2(Math.sin(Math.atan2(p.y - h.y, p.x - h.x) - h.mirando), Math.cos(Math.atan2(p.y - h.y, p.x - h.x) - h.mirando)));

/** ¿Su arma pega de lejos? Los arcos y los bastones. */
export const tiraLejos = (h) => Boolean(armaDe(h.piezas.arma).tira);
/** Desde el aire, a los del piso solo les llegan las flechas y las chispas, y solo si quien juega las tira: gastan ki, que es lo que sostiene el vuelo. */
const tiraVolando = (h) => h.primera && tiraLejos(h) && h.ki >= H.alas.flecha;
/** A los del cielo les pega con cualquier arma si él también vuela; desde el piso, solo si su arma tira de lejos. */
export const llega = (h, e) => (ENEMIGOS[e.tipo].vuela ? h.volando || tiraLejos(h) : !h.volando || tiraVolando(h));

function golpear(estado, h, eventos) {
  if (h.ki <= 0 || estado.tiempo < h.golpeEn || (h.primera && !h.ataca)) return; // sin ki solo puede moverse
  const { cadencia, fuerza, golpe, blancos, ...a } = atributosHeroe(h);
  const arma = armaDe(h.piezas.arma);
  const danio = golpe;
  const alcance = a.alcance + (h.primera ? H.primera.alcance : 0);
  const alcanza = (radio, angulo = H.primera.angulo) => alrededor(estado, h, radio).filter((e) => llega(h, e)).filter((e) => !h.primera || desvio(h, e) <= angulo).sort((p, q) => distancia(p, h) - distancia(q, h));
  const cerca = alcanza(alcance, arma.angulo).slice(0, blancos);
  // Primero los enemigos; si no hay ninguno a mano, la piedra oscura.
  const p = estado.piedra;
  const pegaPiedra = !cerca.length && (!h.volando || tiraVolando(h)) && p && !p.rota && distancia(p, h) <= alcance;
  if (!cerca.length && !pegaPiedra && !h.primera) return;
  if (!cerca.length && h.volando && tiraLejos(h) && !tiraVolando(h)) return; // sin ki no hay flecha para los de abajo
  const blanco = cerca[0] ?? p;
  h.golpeEn = estado.tiempo + 1 / cadencia;
  if (tiraVolando(h) && h.volando && !(blanco && blanco !== p && ENEMIGOS[blanco.tipo].vuela)) h.ki -= H.alas.flecha;
  if (!h.primera) h.mirando = Math.atan2(blanco.y - h.y, blanco.x - h.x);
  const cargado = cerca.length || pegaPiedra ? gastarCarga(h) : 0;
  const total = danio * fuerza * (1 + cargado);
  for (const e of cerca) {
    pegar(estado, h, e, total, eventos);
    if (arma.aturde && !ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + arma.aturde);
  }
  golpeDeVeta(estado, h, { cerca, alcanza, alcance, blancos, total, blanco: cerca[0] ?? (pegaPiedra ? p : undefined), pegar: (e, cuanto) => pegar(estado, h, e, cuanto, eventos) }, eventos);
  if (pegaPiedra) golpearPiedra(estado, total, eventos);
  if (cargado) eventos.push({ tipo: 'golpeCargado', x: h.x, y: h.y, ax: blanco.x, ay: blanco.y, angulo: h.mirando, alcance: arma.tira ? 0 : a.alcance });
  eventos.push({ tipo: 'espada', x: h.x, y: h.y, angulo: h.mirando, pega: cerca.length > 0 || pegaPiedra, con: h.piezas.arma?.clase, tira: arma.tira, alcance: a.alcance, vuela: Boolean(cerca[0] && ENEMIGOS[cerca[0].tipo].vuela), ...(blanco && { ax: blanco.x, ay: blanco.y }) });
}

/** Valida un poder y lo deja pedido: sale en el paso siguiente, así sus efectos se ven y se cuentan. */
export function pedirPoder(estado, id) {
  const h = estado.heroe;
  const p = PODERES[id];
  if (!h || !p) return { ok: false, motivo: 'Ese poder no existe' };
  if (h.cautivo) return { ok: false, motivo: 'Todavía no liberaste al héroe' };
  if (h.muertoHasta) return { ok: false, motivo: 'Tu héroe está caído' };
  if (!poderesDe(h).includes(id)) return { ok: false, motivo: comoSeAprende(estado, id) ?? 'Todavía no lo eligió: está en su árbol de poderes' };
  if (estado.tiempo < (h.listo[id] ?? 0)) return { ok: false, motivo: 'Todavía se está recargando' };
  if (h.ki < p.ki) return { ok: false, motivo: 'No te alcanza el ki: volvé a la luz para recuperarlo' };
  h.pedido = id;
  return { ok: true };
}

/** El primero de sus poderes que está listo y puede pagar, en el orden en que los eligió. */
export function poderAMano(estado) {
  const h = vivo(estado);
  return h ? poderesDe(h).find((id) => estado.tiempo >= (h.listo[id] ?? 0) && h.ki >= PODERES[id].ki) : undefined;
}

/** Un solo botón para todos: tira el principal y, si está recargando, el que sigue, y así. */
export function pedirSiguientePoder(estado) {
  const h = vivo(estado);
  if (!h) return { ok: false, motivo: 'Tu héroe está caído' };
  if (!poderesDe(h).length) return { ok: false, motivo: 'Todavía no tiene poderes' };
  const id = poderAMano(estado);
  return id ? pedirPoder(estado, id) : { ok: false, motivo: 'Todos sus poderes se están recargando' };
}

/**
 * Fuera del cuerpo (la pausa con sus ojos) el poder sale ya, desde el punto y hacia el lado que se le dice, aunque el tiempo esté quieto.
 * El cuerpo no se mueve de donde quedó: por eso los que lo corren de lugar no valen. Como el reloj no corre, cada poder se tira una vez por pausa.
 */
export function lanzarDesde(estado, id, { x, y, angulo }, eventos) {
  if (PODERES[id]?.salto) return { ok: false, motivo: 'Fuera del cuerpo ese no sirve: te mueve, y el cuerpo está quieto' };
  const r = pedirPoder(estado, id);
  if (!r.ok) return r;
  const h = estado.heroe;
  const suyo = { x: h.x, y: h.y, mirando: h.mirando, primera: h.primera };
  Object.assign(h, { x, y, mirando: angulo, primera: true }); // como con sus ojos: va hacia donde mira, no al enemigo más cercano
  lanzar(estado, h, eventos);
  Object.assign(h, suyo);
  return { ok: true };
}

/** Los que lo corren de lugar no salen nunca solos: mover al héroe es de quien juega. */
export const siempreAMano = (id) => Boolean(PODERES[id].salto);

/** Elige un poder si vale la pena. Los que no conoce, no están listos o no puede pagar los descarta `pedirPoder`. */
function decidir(estado, h, a, enCasa) {
  if (estado.tiempo - (h.ultimoPoder ?? -Infinity) < A.pausa) return;
  const mal = h.vida < a.vidaMax * A.vidaBaja;
  const puedePagar = (id) => enCasa || mal || h.ki - PODERES[id].ki >= a.kiMax * A.reserva;
  const valen = (enemigos, cuantos) => enemigos.length >= cuantos || enemigos.some((e) => ENEMIGOS[e.tipo].jefe || ENEMIGOS[e.tipo].semi);
  const cerca = (radio) => alrededor(estado, h, radio);
  const umbral = (p) => A.enemigos.find(([ki]) => p.ki >= ki)[1];
  // Cada poder sale cuando lo que hace sirve.
  const quiere = (id, p = PODERES[id]) => {
    if (siempreAMano(id)) return false;
    if (p.sinGasto) return !enCasa && !h.volando && estado.tiempo >= h.pasoHasta && h.ki < a.kiMax * A.kiParaPaso;
    if (p.respira && !p.cura) return h.ki < a.kiMax * A.kiParaPaso;
    if (p.cura) return h.vida < a.vidaMax * (p.cura >= 1 ? A.renacer : A.curarse);
    if (!puedePagar(id)) return false;
    if (p.repara) return estado.construcciones.some((c) => distancia(c, h) <= p.radio && c.vida < atributos(c).vidaMax * A.reparar);
    if (p.provoca) return valen(cerca(3), A.provoca);
    if (p.largo) return valen(enLinea(estado, { ...h, mirando: apuntar(estado, h, p.largo) }, p), umbral(p));
    if (p.lejos) return valen(alrededor(estado, h, p.lejos), umbral(p));
    if (p.radio) return valen(cerca(p.radio * 0.85), umbral(p)) || (mal && p.ki < A.enemigos[1][0] && cerca(p.radio).length > 0); // si está mal, lo barato sale por uno solo
    if (p.don?.aguante || p.don?.espinas || p.don?.regenera) return valen(cerca(3), h.vida < a.vidaMax * A.curarse ? 1 : A.enemigos[1][1]); // con pocos encima, solo si ya viene lastimado
    return valen(cerca(4), A.provoca); // lo que lo hace pegar más o moverse mejor: cuando hay pelea
  };
  // Primero el que hace más que no usa, así salen todos; si nunca los usó, el que cuesta más.
  const listoDesde = (id) => h.listo[id] ?? -Infinity;
  [...poderesDe(h)].sort((p, q) => (listoDesde(p) === listoDesde(q) ? PODERES[q].ki - PODERES[p].ki : listoDesde(p) - listoDesde(q))).some((id) => quiere(id) && pedirPoder(estado, id).ok);
}

/** Hacia dónde sale la lanza: al enemigo más cercano. En primera persona, o si no hay ninguno a tiro, hacia donde mira. */
function apuntar(estado, h, largo) {
  if (h.primera) return h.mirando;
  const [blanco] = alrededor(estado, h, largo).sort((p, q) => distancia(p, h) - distancia(q, h));
  return blanco ? Math.atan2(blanco.y - h.y, blanco.x - h.x) : h.mirando;
}

/** Los enemigos que toca una línea recta que sale del héroe hacia donde mira. */
function enLinea(estado, h, { largo, ancho }) {
  const [ux, uy] = [Math.cos(h.mirando), Math.sin(h.mirando)];
  return estado.enemigos.filter((e) => {
    const [dx, dy, cuerpo] = [e.x - h.x, e.y - h.y, ENEMIGOS[e.tipo].cuerpo ?? 0];
    const adelante = dx * ux + dy * uy;
    return e.vida > 0 && adelante > -cuerpo && adelante <= largo + cuerpo && Math.abs(dy * ux - dx * uy) <= ancho + cuerpo;
  });
}

function lanzar(estado, h, eventos) {
  const id = h.pedido;
  const p = PODERES[id];
  h.pedido = null;
  const { fuerza, espera, poder } = atributosHeroe(h); // se mide antes de gastar el ki: con el ki lleno pega más
  h.ki -= p.ki;
  h.listo[id] = estado.tiempo + p.espera * espera;
  h.ultimoPoder = estado.tiempo;
  const de = { x: h.x, y: h.y };
  // A quiénes toca: a los de una línea (o tres), o a los que rodean al héroe o al enemigo más cercano.
  let centro = h;
  let tocados = [];
  if (p.largo) {
    h.mirando = apuntar(estado, h, p.largo);
    const hacia = h.mirando;
    for (const giro of p.abanico ? [-p.abanico, 0, p.abanico] : [0]) { h.mirando = hacia + giro; tocados.push(...enLinea(estado, h, p)); }
    h.mirando = hacia;
  } else if (p.radio && (p.danio || p.aturde || p.empuja)) {
    if (p.lejos) centro = alrededor(estado, h, p.lejos).sort((x, y) => distancia(x, h) - distancia(y, h))[0] ?? h;
    centro = { x: centro.x, y: centro.y };
    tocados = alrededor(estado, centro, p.radio);
  }
  for (const e of tocados) {
    if (p.danio) pegar(estado, h, e, p.danio * fuerza * poder, eventos);
    if (ENEMIGOS[e.tipo].jefe || e.vida <= 0) continue;
    if (p.aturde) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + p.aturde);
    if (p.quema) e.arde = { danio: p.quema * fuerza * poder, hasta: estado.tiempo + QUEMA, fuente: null };
    if (p.empuja) alejar(estado, e, centro, p.empuja);
  }
  // Lo que le hace a él y a su base.
  const a = atributosHeroe(h);
  if (p.cura) h.vida = Math.min(a.vidaMax, h.vida + a.vidaMax * p.cura);
  if (p.respira) h.ki = Math.min(a.kiMax, h.ki + a.kiMax * p.respira);
  if (p.provoca) h.desafioHasta = estado.tiempo + p.dura;
  if (p.sinGasto) h.pasoHasta = estado.tiempo + p.dura;
  if (p.don) h.dones = [...(h.dones ?? []).filter((d) => d.id !== id), { id, hasta: estado.tiempo + p.dura, ...p.don }];
  if (p.salto) zancada(estado, h, p.salto);
  let blancos = p.provoca ? alrededor(estado, h, p.radio) : tocados; // sobre quiénes se dibuja
  if (p.repara) {
    blancos = estado.construcciones.filter((c) => distancia(c, h) <= p.radio && c.vida < atributos(c).vidaMax);
    for (const c of blancos) c.vida = Math.min(atributos(c).vidaMax, c.vida + atributos(c).vidaMax * p.repara);
    for (const g of estado.soldados ?? []) if (distancia(g, h) <= p.radio) g.vida = g.vidaMax;
  }
  blancos = [...new Set(blancos)].slice(0, 12).map(({ x, y }) => ({ x, y }));
  eventos.push({ tipo: 'poder', id, x: centro.x, y: centro.y, de, blancos, angulo: h.mirando, radio: p.radio, largo: p.largo, abanico: p.abanico });
}

const QUEMA = 4; // segundos que arde lo que prende un poder

/** Corre a un enemigo, derecho, alejándolo de un punto, hasta donde haya lugar. */
function alejar(estado, e, centro, cuanto) {
  const largo = distancia(e, centro) || 1;
  const [dx, dy] = [((e.x - centro.x) / largo) * 0.25, ((e.y - centro.y) / largo) * 0.25];
  for (let falta = cuanto; falta > 0; falta -= 0.25) {
    if (bloqueada(estado, Math.round(e.x + dx), Math.round(e.y + dy)) || construccionEn(estado, Math.round(e.x + dx), Math.round(e.y + dy))) return;
    e.x += dx; e.y += dy;
  }
}

/** Salta hacia donde mira, hasta donde no haya monte, agua ni muralla. */
function zancada(estado, h, casillas) {
  const [ux, uy] = [Math.cos(h.mirando), Math.sin(h.mirando)];
  for (let falta = casillas; falta > 0; falta -= 0.25) {
    const [x, y] = [h.x + ux * 0.25, h.y + uy * 0.25];
    if (!dentro(estado, Math.round(x), Math.round(y)) || bloqueada(estado, Math.round(x), Math.round(y)) || cierra(construccionEn(estado, Math.round(x), Math.round(y)))) return;
    [h.x, h.y] = [x, y];
  }
}

/** Un enemigo le pega al héroe. El escudo frena una parte, a veces todo; con sus ojos, además, se cubre solo de lo que le viene de frente. `desde`: de dónde vino. `atraviesa`: el escudo no sirve. */
export function daniarHeroe(estado, cantidad, eventos, atacante, desde = atacante, { atraviesa = false } = {}) {
  const h = vivo(estado);
  if (!h || h.acomoda > 0) return;
  const { vidaMax, espinas, dolor, bloqueo, freno, para } = atributosHeroe(h);
  const parado = !atraviesa && desde && para > 0 && azar(estado) < para;
  const cubierto = !atraviesa && bloqueo > 0 && h.primera && desde && desvio(h, desde) <= H.primera.frente;
  if (atacante && espinas) pegar(estado, h, atacante, cantidad * espinas, eventos);
  const golpe = parado ? 0 : cantidad * dolor * (atraviesa ? 1 : 1 - freno) * (cubierto ? 1 - bloqueo : 1) * (h.desafioHasta > estado.tiempo ? 0.5 : 1);
  const llega = parado ? 0 : frenarConCampo(h, golpe, vidaMax, desde, eventos);
  if (llega < golpe && !llega) return; // lo paró entero el campo de fuerza
  eventos.push({ tipo: 'golpeHeroe', x: h.x, y: h.y, cubierto: Boolean(cubierto || parado), ...(parado && { parado: true }) });
  if (!parado) herir(estado, h, llega, eventos);
}

export function herir(estado, h, cantidad, eventos) {
  if (h.acomoda > 0 || h.invencible) return; // recién renacido, o en el modo desarrollador
  h.vida -= cantidad;
  h.ultimoGolpe = estado.tiempo;
  if (h.vida > 0) return;
  h.arde = h.cepo = null;
  if (volverDelGolpe(h, atributosHeroe(h).vidaMax, eventos) || renacer(estado, h, eventos)) return;
  // Cae: deja su equipo donde está y conserva el nivel.
  const lugar = { x: Math.round(h.x), y: Math.round(h.y) };
  const cosas = [...RANURAS.map((r) => h.piezas[r]).filter(Boolean), ...h.mochila];
  const llevaba = cosas.length > 0;
  if (llevaba) estado.bolsas.push({ ...lugar, piezas: cosas });
  Object.assign(h, { vida: 0, ki: 0, enSombra: false, volando: false, pideVuelo: false, luz: 0, luzPuesta: '', dx: 0, dy: 0, llamado: null, pedido: null, ataca: false, piezas: sinPiezas(), mochila: [], muertoHasta: estado.tiempo + H.revive });
  iluminar(estado);
  eventos.push({ tipo: 'heroeCae', ...lugar, bolsa: llevaba });
}

/** Con el aguante heredado despierto, 1 de cada tantas caídas no es caída: se levanta en el acto, con todo puesto y un momento sin que nada lo toque. */
function renacer(estado, h, eventos) {
  const r = pasiva(h, 'coraza');
  if (!r) return false;
  if (h.caidas > 0) { h.caidas--; return false; }
  h.caidas = r.cada - 1;
  const { vidaMax, kiMax } = atributosHeroe(h);
  Object.assign(h, { vida: vidaMax * r.vida, ki: Math.max(h.ki, kiMax / 2), acomoda: r.acomoda, mareadoHasta: 0 });
  if (!r.enElLugar) {
    const lugar = estado.huella ? estado.descanso ?? estado.entrada : { x: estado.nucleo.x + 1, y: estado.nucleo.y + 1 }; // en una cueva, por donde entró
    Object.assign(h, { x: lugar.x, y: lugar.y, antesX: lugar.x, antesY: lugar.y, dx: 0, dy: 0, volando: false, pideVuelo: false, luzPuesta: '' });
    if (estado.huella) estado.seAlejo = false; // como recién llegado: estar en la boca no lo saca
  }
  eventos.push({ tipo: 'heroeRenace', x: h.x, y: h.y, enElLugar: r.enElLugar });
  return true;
}

function revivir(estado, h, eventos) {
  const a = atributosHeroe(h);
  Object.assign(h, { x: estado.nucleo.x + 1, y: estado.nucleo.y + 1, vida: a.vidaMax, ki: a.kiMax / 2, muertoHasta: 0, campo: null });
  h.antesX = h.x;
  h.antesY = h.y;
  eventos.push({ tipo: 'heroeVuelve', x: h.x, y: h.y });
}

/** Levanta lo que dejó al caer. Lo que no entra en la mochila sigue esperando ahí. */
function recogerBolsas(estado, h, eventos) {
  for (const b of estado.bolsas) {
    if (distancia(b, h) > AL_LADO) continue;
    const quedan = b.piezas.filter((pieza) => !guardarPieza(h, pieza));
    if (quedan.length === b.piezas.length && quedan.length) continue;
    b.piezas = quedan;
    if (!quedan.length) estado.bolsas = estado.bolsas.filter((o) => o !== b);
    eventos.push({ tipo: 'bolsa', x: b.x, y: b.y });
  }
}

// Las casillas de alrededor, de la más cercana a la más lejana.
const ALREDEDOR = Array.from({ length: 81 }, (_, i) => [(i % 9) - 4, Math.floor(i / 9) - 4]).sort(([a, b], [c, d]) => Math.hypot(a, b) - Math.hypot(c, d));

/** Una pieza queda en el piso, en `lugar` o en la casilla libre más cercana si ahí ya hay otra o está el héroe, que la taparía. */
export function dejarCaer(estado, pieza, lugar, eventos, { tope = H.botin.enPiso } = {}) {
  delete pieza.en;
  const cerca = ALREDEDOR.map(([dx, dy]) => ({ x: lugar.x + dx, y: lugar.y + dy }));
  const tapada = (p) => vivo(estado) && distancia(p, estado.heroe) < 0.8;
  const libre = cerca.find((p) => !tapada(p) && dentro(estado, p.x, p.y) && !bloqueada(estado, p.x, p.y) && !estado.caidos.some((c) => c.x === p.x && c.y === p.y)) ?? lugar;
  if (estado.caidos.length >= tope) { // se pierde la más vieja, nunca una mágica ni una bloqueada
    const vieja = estado.caidos.findIndex((c) => !esMagica(c.pieza) && !c.pieza.fija);
    if (vieja >= 0) estado.caidos.splice(vieja, 1);
  }
  estado.caidos.push({ id: estado.proximoId++, x: libre.x, y: libre.y, pieza });
  eventos.push({ tipo: 'botin', que: 'pieza', x: libre.x, y: libre.y, magica: esMagica(pieza), texto: nombrePieza(pieza) });
}

/** La pieza tirada más cercana a ese punto, si hay alguna a mano. */
export const caidoEn = (estado, p, radio = 0.8) => estado.caidos.filter((c) => distancia(c, p) <= radio).sort((a, b) => distancia(a, p) - distancia(b, p))[0] ?? null;
export const alcanzaCaido = (estado, c) => Boolean(vivo(estado)) && distancia(estado.heroe, c) <= H.botin.alcanza;

/** El héroe levanta una pieza del piso, si está cerca. */
export function agarrar(estado, id) {
  const c = estado.caidos.find((o) => o.id === id);
  if (!c) return { ok: false, motivo: 'Eso ya no está' };
  if (!vivo(estado)) return { ok: false, motivo: 'Tu héroe está caído' };
  if (!alcanzaCaido(estado, c)) return { ok: false, motivo: 'Está lejos: acercá al héroe para agarrarlo' };
  if (!entraPieza(estado, c.pieza)) return { ok: false, motivo: 'No entra en la mochila: ordenala o rompé algo' };
  estado.caidos = estado.caidos.filter((o) => o !== c);
  const texto = entregar(estado, c.pieza);
  // Lo único que se avisa aparte es lo que no se espera: que se la puso.
  return { ok: true, texto, nota: /ya puesta/.test(texto) ? 'Ya la lleva puesta' : '' };
}

/** Aparece una pieza y va directo al héroe. Devuelve cómo contarlo. */
export const darPieza = (estado, lugar, opciones) => entregarPieza(estado, crearPieza(estado, lugar, opciones));

/** Cómo se nombra una pieza al conseguirla: qué es y qué nivel de magia tiene. "Dije de hierro (Mágico)". */
export const rotuloPieza = (pieza) => `${nombrePieza(pieza)} (${H.magias[magiaDe(pieza)].nombre})`;

/** Se la da al héroe y cuenta dónde quedó. */
export function entregarPieza(estado, pieza) {
  return estado.heroe ? entregar(estado, pieza) : desarmada(estado, pieza);
}

function entregar(estado, pieza) {
  const h = estado.heroe;
  const donde = guardarPieza(h, pieza);
  if (!donde) dejarCaer(estado, pieza, { x: Math.round(h.x), y: Math.round(h.y) }, []);
  return `${rotuloPieza(pieza)}, ${donde ?? 'en el piso: no entra en la mochila'}`;
}

/**
 * Una pieza de equipo: mejor cuanto más lejos del Núcleo, y con tantas habilidades al azar como su grado de magia.
 * `suerte`: la probabilidad de cada grado. `magia`: el mínimo que trae seguro.
 */
export function crearPieza(estado, lugar, { ranura = H.piezasDelMundo[entero(estado, 0, H.piezasDelMundo.length - 1)], minimo = 1, suerte = H.suerteMagia.comun, magia = 0 } = {}) {
  const grado = Math.min(H.grados.length, minimo + Math.floor(distancia(lugar, estado.nucleo) / H.casillasPorGrado));
  // Primero qué es: de eso depende qué habilidades le pueden tocar. A quien eligió una clase le sale más seguido lo suyo.
  const clase = ranura === 'arma' ? sortearArma(estado) : ranura === 'escudo' ? sortearMano(estado) : undefined;
  const tipo = ranura === 'arma' ? armaDe({ clase }).familia : clase;
  const rasgos = Object.keys(RASGOS[ranura]).filter((r) => !RASGOS[ranura][r].magica && (!RASGOS[ranura][r].solo || RASGOS[ranura][r].solo === tipo));
  let tirada = azar(estado);
  const cuantas = Math.max(magia, suerte.findIndex((p) => (tirada -= p) < 0));
  const pieza = { ranura, grado, ...(clase && clase !== 'escudo' && { clase }) };
  ['rasgo', 'rasgo2', 'rasgo3'].slice(0, cuantas).forEach((campo) => {
    pieza[campo] = sortearPeso(estado, rasgos, (r) => pesoRasgo(estado.heroe, RASGOS[ranura][r]));
    rasgos.splice(rasgos.indexOf(pieza[campo]), 1);
  });
  const de = ROPA.arquero.prendas[ranura] && sortearRopa(estado);
  if (de) pieza.de = de;
  return pieza;
}

/** Una pieza mágica que todavía no salió en esta cueva. Si ya salieron todas, otra reliquia del mejor equipo. */
export function crearMagica(estado) {
  const quedan = RANURAS.filter((r) => !estado.magicas.includes(r));
  if (!quedan.length) return crearPieza(estado, estado.heroe, { minimo: H.grados.length, magia: H.magias.length - 1 });
  const ranura = quedan[entero(estado, 0, quedan.length - 1)];
  estado.magicas.push(ranura);
  const suya = VOCACIONES[estado.heroe?.vocacion]; // toma la forma de lo que usa su clase
  const clase = ranura === 'arma' ? suya?.arma : ranura === 'escudo' && suya?.mano !== 'escudo' ? suya?.mano : undefined;
  return { ranura, grado: H.grados.length, rasgo: 'magica', ...(clase && { clase }) };
}

/** La pieza celestial que deja el jefe de una cueva va directo al héroe: es la única segura, no puede quedar tirada. */
export function darMagica(estado) {
  const pieza = crearMagica(estado);
  entregar(estado, pieza);
  return nombrePieza(pieza);
}

/** Lo que guarda un cofre de cueva va directo al héroe: una pieza de las de ahí, nunca de las comunes. Las celestiales las deja solo el jefe. */
export function darDeCofre(estado, lugar) {
  const pieza = crearPieza(estado, lugar, { ranura: RANURAS[entero(estado, 0, RANURAS.length - 1)], minimo: 2, suerte: H.suerteMagia.cueva, magia: 1 });
  entregar(estado, pieza);
  return nombrePieza(pieza);
}

/** Se la pone solo si no llevaba nada ahí; lo que lleva puesto no se lo cambia nadie más que el jugador, por buena que sea la nueva. Si no, va a la mochila. Devuelve cómo contarlo, o null si no entra. Nada se rompe solo. */
function guardarPieza(h, pieza) {
  if (!h.piezas[pieza.ranura] && sirveAhora(h, pieza)) { // un carcaj sin arco, a la mochila
    delete pieza.en;
    cambiarEquipo(h, () => { h.piezas[pieza.ranura] = pieza; });
    return 'ya puesta';
  }
  return meter(h, pieza) ? 'en la mochila' : null;
}

/** Si el héroe puede quedarse con esa pieza: se la pone o le entra en la mochila. */
export const entraPieza = ({ heroe: h }, pieza) => (!h.piezas[pieza.ranura] && sirveAhora(h, pieza)) || entraEnMochila(h, pieza);

/** Cuánto vale, a ojo: cada habilidad vale más o menos lo que un nivel. */
export const valorPieza = (pieza) => pieza.grado + magiaDe(pieza) + ((pieza.fusion ?? 0) + (pieza.veta ?? 0)) * 3;
export const cristalDe = (pieza) => pieza.grado * H.cristalPorGrado * (1 + (pieza.fusion ?? 0));

function desarmada(estado, pieza) {
  estado.recursos.cristal += cristalDe(pieza);
  const h = estado.heroe;
  if (!h || !seImbuye(estado) || magiaDe(pieza) < H.magias.length - 1) return `+${cristalDe(pieza)} cristal`;
  h.imbuir = { llamas: 0, dadas: 0, ...h.imbuir, residuos: (h.imbuir?.residuos ?? 0) + 1 }; // las reliquias dejan con qué imbuir un arma
  return `+${cristalDe(pieza)} cristal y un residuo de reliquia`;
}

// Al cambiarse mantiene la misma proporción de vida y ki: ponerse y sacarse cosas no cura.
export function cambiarEquipo(h, cambio) {
  const antes = atributosHeroe(h);
  cambio();
  const ahora = atributosHeroe(h);
  h.vida *= ahora.vidaMax / antes.vidaMax;
  h.ki *= ahora.kiMax / antes.kiMax;
}


/** Se pone una pieza de la mochila; la que llevaba va al hueco que dejó, o a donde entre. Si no entra ni ordenando, queda en el piso. */
export function equipar(estado, indice) {
  const h = estado.heroe;
  const pieza = h?.mochila[indice];
  if (!pieza) return { ok: false, motivo: 'Esa pieza ya no está' };
  cambiarEquipo(h, () => {
    const vieja = h.piezas[pieza.ranura];
    h.piezas[pieza.ranura] = pieza;
    h.mochila.splice(indice, 1);
    const prefiere = pieza.en;
    delete pieza.en;
    if (!vieja || meter(h, vieja, { prefiere, indice })) return;
    ordenarMochila(h);
    if (!meter(h, vieja, { indice })) dejarCaer(estado, vieja, { x: Math.round(h.x), y: Math.round(h.y) }, []);
  });
  return { ok: true };
}

/** Cambia de lugar una pieza de la mochila. Las que pise se corren, si tienen dónde. */
export function moverPieza(estado, { indice, x, y }) {
  const h = estado.heroe;
  const pieza = h?.mochila[indice];
  if (!pieza) return { ok: false, motivo: 'Esa pieza ya no está' };
  return ubicar(h, pieza, [x, y]) ? { ok: true } : { ok: false, motivo: 'Ahí no entra' };
}

/** Se saca lo que lleva puesto y lo guarda en ese lugar de la mochila. */
export function quitarPieza(estado, { ranura, x, y }) {
  const h = estado.heroe;
  const pieza = h?.piezas[ranura];
  if (!pieza) return { ok: false, motivo: 'No lleva nada ahí' };
  const en = x === undefined ? lugarPara(h, pieza) : [x, y]; // sin decir dónde, al primer lugar libre
  if (!en || !ubicar(h, pieza, en)) return { ok: false, motivo: en ? 'Ahí no entra' : 'No hay lugar en la mochila' };
  cambiarEquipo(h, () => { h.piezas[ranura] = null; h.mochila.push(pieza); });
  return { ok: true };
}

/** Rompe de una vez lo que no mejora lo que lleva puesto. Respeta lo bloqueado, lo fusionado, lo mágico, lo raro y las armas de otro tipo del mismo nivel. Con `ranura` (y `clase`, en las armas), mira solo ésas. */
export function desarmarPeores(estado, { ranura, clase } = {}) {
  const h = estado.heroe;
  const sobra = (p) => {
    if (ranura && p.ranura !== ranura || clase && (p.clase ?? 'espada') !== clase) return false;
    const puesta = h.piezas[p.ranura];
    const otroTipo = (p.clase ?? 'espada') !== (puesta?.clase ?? 'espada') && p.grado >= (puesta?.grado ?? 0);
    return !p.fija && !p.fusion && !esMagica(p) && !esRara(p) && !otroTipo && !esMejor(h, p);
  };
  const peores = h?.mochila.filter(sobra) ?? [];
  if (!peores.length) return { ok: false, motivo: ranura ? 'De eso no sobra nada en la mochila' : 'No hay nada que sobre en la mochila' };
  h.mochila = h.mochila.filter((p) => !sobra(p));
  for (const p of peores) desarmada(estado, p);
  return { ok: true, texto: `+${peores.reduce((t, p) => t + cristalDe(p), 0)} cristal` };
}

/** Elige la clase, una sola vez, o cambia el nombre y la figura cuando se quiera. Si es una partida empezada, lo suyo va a la mochila. */
export function elegirVocacion(estado, { vocacion, sexo, nombre }) {
  const h = estado.heroe;
  if (!h) return { ok: false, motivo: 'En este modo no hay héroe' };
  if (vocacion && h.vocacion) return { ok: false, motivo: 'La clase se elige una sola vez' };
  if (vocacion && !VOCACIONES[vocacion]) return { ok: false, motivo: 'Esa clase no existe' };
  if (sexo) h.sexo = sexo;
  if (nombre !== undefined) h.nombre = String(nombre).trim().slice(0, H.largoNombre) || null;
  if (vocacion) {
    cambiarEquipo(h, () => { h.vocacion = vocacion; });
    for (const p of equipoInicial(vocacion, 2)) entregar(estado, p);
  }
  return { ok: true };
}

/** Bloquea una pieza para no perderla al romper, o la suelta. `donde`: su lugar en la mochila, o la ranura si la lleva puesta. */
export function fijar(estado, donde) {
  const h = estado.heroe;
  const pieza = h?.mochila[donde] ?? h?.piezas[donde];
  if (!pieza) return { ok: false, motivo: 'Esa pieza ya no está' };
  pieza.fija = !pieza.fija;
  return { ok: true };
}

/** Rompe una pieza de la mochila a cambio de cristal. */
export function desarmar(estado, indice) {
  const pieza = estado.heroe?.mochila[indice];
  if (!pieza) return { ok: false, motivo: 'Esa pieza ya no está' };
  if (pieza.fija) return { ok: false, motivo: 'Está bloqueada: desbloqueala para romperla' };
  estado.heroe.mochila.splice(indice, 1);
  return { ok: true, texto: desarmada(estado, pieza) };
}
