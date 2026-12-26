import { ARMAS, AUTOMATICO as A, CIELO, CONSTRUCCIONES, CUEVA, ENEMIGOS, EVOLUCIONES, HEROE as H, PODERES, RASGOS } from '../datos.js';
import { azar, entero } from './azar.js';
import { daniarEnemigo } from './combate.js';
import { alAlcance, PUERTA } from './camino.js';
import { bloqueada, cierra, construccionEn, dentro, distancia } from './estado.js';
import { iluminar } from './luz.js';
import { golpearPiedra } from './misiones.js';
import { multitud } from './oleadas.js';
import { cambiarAliento, pasoVuelo } from './vuelo.js';

const RANURAS = Object.keys(H.piezas);
const sinPiezas = () => Object.fromEntries(RANURAS.map((r) => [r, null]));
const AL_LADO = 1.1; // a esta distancia recoge su bolsa
const TREGUA = 4; // segundos sin recibir golpes antes de empezar a curarse

/** Arranca cautivo en la prisión del mundo: hay que iluminarlo y vencer a su guardia para poder usarlo. */
export function crearHeroe({ prision: { x, y, nido }, bonos }) {
  return {
    bonos, // lo que le da el árbol de la partida
    cautivo: true, nido,
    x, y, antesX: x, antesY: y, dx: 0, dy: 0, mirando: 0,
    vida: H.vida, ki: H.ki, nivel: 1, puntos: 0, brasas: 0, luz: 0, luzPuesta: '',
    golpeEn: 0, ultimoGolpe: -Infinity, muertoHasta: 0, desafioHasta: 0, pasoHasta: 0,
    listo: {}, pedido: null, animo: 0, // animo: fuerza extra que le da su mascota
    piezas: sinPiezas(), mochila: [],
  };
}

/** Pone al día partidas guardadas de versiones anteriores: poderes que ya no están y equipo de cuando era solo un número por ranura. */
export function actualizarEquipo(estado) {
  const h = estado.heroe;
  if (!PODERES[h.pedido]) h.pedido = null; // pudo quedar pedido un poder que ya no existe
  // Lo mágico es siempre del nivel más alto, también lo que salió cuando había menos niveles.
  const sueltas = [estado, estado.cueva?.mapa].filter(Boolean).flatMap((m) => [...(m.caidos ?? []).map((c) => c.pieza), ...(m.bolsas ?? []).flatMap((b) => (h.mochila ? b.piezas : []))]);
  for (const p of [...sueltas, ...(h.mochila ?? []), ...Object.values(h.piezas)]) if (p?.rasgo && esMagica(p)) p.grado = H.grados.length;
  if (h.mochila) return;
  const aPieza = (piezas) => (ranura) => (piezas[ranura] ? { ranura, grado: piezas[ranura], rasgo: Object.keys(RASGOS[ranura])[0] } : null);
  h.piezas = Object.fromEntries(RANURAS.map((r) => [r, aPieza(h.piezas)(r)]));
  h.mochila = [];
  for (const b of estado.bolsas) b.piezas = RANURAS.map(aPieza(b.piezas)).filter(Boolean);
}

/** El héroe, si está en pie. */
export const vivo = (estado) => (estado.heroe && !estado.heroe.muertoHasta && !estado.heroe.cautivo ? estado.heroe : null);
export const evolucion = (h) => EVOLUCIONES.findLast((e) => e.nivel <= h.nivel);
/** Un poder por cada brasa: en el orden de PODERES. */
export const poderesDe = (h) => Object.keys(PODERES).slice(0, h.brasas);

/** Una brasa nueva le enseña el poder que sigue. Lo aprende aunque esté caído o todavía atado. */
export function aprenderPoder(estado, { x, y }, eventos) {
  const h = estado.heroe;
  const id = h && Object.keys(PODERES)[h.brasas];
  if (!id) return;
  h.brasas++;
  eventos.push({ tipo: 'poderNuevo', x, y, id });
}

/** De dónde sale un poder que todavía no tiene. */
export function comoSeAprende(estado, id) {
  const faltan = Object.keys(PODERES).indexOf(id) - estado.heroe.brasas + 1;
  const apagadas = estado.apagadasAfuera ?? estado.hogueras.filter((h) => h.encendidaEn === undefined).length;
  if (faltan > apagadas) return 'Se aprende con las lágrimas de sol, después del portal';
  return faltan === 1 ? 'Se aprende con la próxima hoguera que enciendas' : `Se aprende al encender ${faltan} hogueras más`;
}

/** Antes los poderes venían con el nivel: en partidas de entonces conserva los que ya tenía. */
export function actualizarPoderes(estado) {
  const h = estado.heroe;
  if (h.brasas !== undefined) return;
  const prendidas = estado.hogueras.filter((o) => o.encendida);
  for (const o of prendidas) o.encendidaEn ??= 0;
  h.brasas = Math.max(prendidas.length, EVOLUCIONES.filter((e) => e.nivel <= h.nivel).length);
}
export const esMagica = (pieza) => Boolean(rasgoDe(pieza).magica);
export const nombrePieza = (pieza) => (esMagica(pieza) ? rasgoDe(pieza).nombre : `${pieza.ranura === 'arma' ? armaDe(pieza).nombre : H.piezas[pieza.ranura][0]} ${H.grados[pieza.grado - 1]}`);
export const rasgoDe = ({ ranura, rasgo }) => RASGOS[ranura][rasgo];
/** Los rasgos de una pieza: uno, o dos si es rara. */
export const rasgosDe = (pieza) => [pieza.rasgo, pieza.rasgo2].filter(Boolean).map((r) => RASGOS[pieza.ranura][r]);
export const esRara = (pieza) => Boolean(pieza.rasgo2);
/** Qué arma es. Las de partidas viejas, y pelear sin nada, cuentan como espada. */
export const armaDe = (pieza) => ARMAS[pieza?.clase ?? 'espada'];
/** Cuántas veces suma lo suyo una pieza de ese nivel. */
export const valorGrado = (grado) => Math.min(grado, H.gradoPleno) + Math.max(0, grado - H.gradoPleno) / 2;

/** Todo lo que vale el héroe ahora: nivel, equipo con sus rasgos, ki y el ánimo de su mascota. */
export function atributosHeroe(h) {
  const n = h.nivel - 1;
  const con = (ranura) => 1 + H.piezas[ranura][1] * valorGrado(h.piezas[ranura]?.grado ?? 0);
  const arma = armaDe(h.piezas.arma);
  const rasgo = (k) => RANURAS.reduce((t, r) => t + (h.piezas[r] ? rasgosDe(h.piezas[r]).reduce((s, x) => s + (x[k] ?? 0), 0) : 0), 0);
  // Lo que le suma de velocidad el equipo. Con sus ojos vale una parte: entero, de cerca, se ve como si patinara.
  const deEquipo = con('rodilleras') * con('botas') * (1 + rasgo('velocidad'));
  const ligereza = h.primera ? 1 + (deEquipo - 1) * H.primera.equipo : deEquipo;
  const don = (k) => h.bonos?.general[k] ?? 0;
  // La oscuridad le quita una parte de cada cosa; el árbol le devuelve algo de lo que pierde.
  const enSombra = (k) => (h.enSombra ? 1 + (H.sombra[k] - 1) * (1 - don('heroeSombra')) : 1);
  const kiMax = H.ki * (1 + H.porNivel.ki * n) * con('amuleto') * (1 + rasgo('ki'));
  const crecio = Math.min(1, (kiMax - H.ki) / (H.kiParaLuzMax - H.ki));
  return {
    vidaMax: H.vida * (1 + H.porNivel.vida * n) * con('armadura') * con('casco') * (1 + rasgo('vida')),
    kiMax,
    luzMax: H.luzInicial + (H.luzMax - H.luzInicial) * crecio + don('heroeLuz') + rasgo('luz'),
    fuerza: (1 + H.porNivel.danio * n) * con('arma') * con('guantes') * (1 + rasgo('danio')) * (1 + (H.fuerzaPorKi * h.ki) / kiMax) * (1 + h.animo) * enSombra('fuerza'),
    golpe: H.espada.danio * arma.danio, // solo para el arma: `fuerza` también vale para los poderes
    cadencia: H.espada.cadencia * arma.cadencia * (1 + rasgo('cadencia')),
    alcance: H.espada.alcance + arma.alcance + rasgo('largo'),
    blancos: arma.blancos + rasgo('blancos'),
    velocidad: H.velocidad * ligereza * (h.volando ? H.alas.velocidad : 1) * enSombra('velocidad'),
    curaEnLuz: H.curaEnLuz * (1 + rasgo('cura')),
    kiEnLuz: H.kiEnLuz * (1 + rasgo('recargaKi')),
    kiEnSombra: H.kiEnSombra * Math.max(0.2, 1 + rasgo('gastoKi')) * (1 - don('heroeKi')),
    dolor: enSombra('dolor'),
    espera: Math.max(0.4, 1 + rasgo('espera')),
    bloqueo: Math.min(0.95, H.bloqueo + con('escudo') - 1 + rasgo('bloqueo')),
    vista: H.vista * Math.max(0.3, 1 - rasgo('sigilo')), // desde dónde lo descubren
    robo: rasgo('robo'),
    espinas: rasgo('espinas'),
  };
}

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
  h.enSombra = !h.volando && !enLuzDeBase(estado, h) && estado.tiempo >= h.pasoHasta;
  const a = atributosHeroe(h);
  h.vista = a.vista;
  caminar(estado, h, a.velocidad * dt);
  const enCasa = enLuzDeBase(estado, h);
  if (enCasa) {
    h.ki = Math.min(a.kiMax, h.ki + a.kiEnLuz * dt);
    if (estado.tiempo - h.ultimoGolpe >= TREGUA) h.vida = Math.min(a.vidaMax, h.vida + a.curaEnLuz * dt);
  } else if (!h.volando && estado.tiempo >= h.pasoHasta) { // arriba solo gasta lo que cuesta volar
    h.ki = Math.max(0, h.ki - a.kiEnSombra * dt);
    if (!h.ki) herir(estado, h, H.vidaSinKi * dt, eventos); // sin ki, la oscuridad lo consume
  }
  if (h.muertoHasta) return;
  pasoVuelo(estado, h, dt, (radio, danio) => { for (const e of alrededor(estado, h, radio)) pegar(estado, h, e, danio * a.fuerza, eventos); }, eventos);
  const encendidas = estado.hogueras.filter((o) => o.encendida).length;
  if (encendidas > (h.logros ?? 0)) h.logros = encendidas;
  if (h.puntos >= paraSubirHeroe(h)) ganarPuntos(estado, h, 0, eventos); // cumplió el logro que le faltaba
  if (h.auto && !h.pedido) decidir(estado, h, a, enCasa);
  if (h.pedido) lanzar(estado, h, eventos);
  golpear(estado, h, eventos);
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

function caminar(estado, h, avance) {
  const largo = Math.hypot(h.dx, h.dy);
  if (!largo) return;
  if (!h.primera) h.mirando = Math.atan2(h.dy, h.dx); // con sus ojos, camina para un lado y mira para otro
  const paso = (avance / largo) * (h.primera ? H.primera.velocidad * (h.cubre ? H.primera.cubierto : 1) : 1);
  // Volando pasa por encima de todo, menos de una puerta de sombra: tampoco la rodea.
  const libre = h.volando ? (x, y) => dentro(estado, Math.round(x), Math.round(y)) && alAlcance(estado, x, y) && estado.terreno[Math.round(y) * estado.lado + Math.round(x)] !== PUERTA : h.primera ? (x, y) => cabe(estado, h, x, y) : (x, y) => !bloqueada(estado, Math.round(x), Math.round(y)) && !tapiado(estado, h, x, y);
  const [nx, ny] = [h.x + h.dx * paso, h.y + h.dy * paso];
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

/** Con sus ojos no atraviesa lo construido, salvo las puertas, pero puede saltar muros y siempre salir de donde está. */
function cabe(estado, h, x, y) {
  const r = H.primera.cuerpo;
  const aca = construccionEn(estado, Math.round(h.x), Math.round(h.y));
  return [[-r, -r], [r, -r], [-r, r], [r, r]].every(([dx, dy]) => {
    const [cx, cy] = [Math.round(x + dx), Math.round(y + dy)];
    if (bloqueada(estado, cx, cy)) return Math.round(h.x + dx) === cx && Math.round(h.y + dy) === cy;
    const c = construccionEn(estado, cx, cy);
    if (!c || c === aca || CONSTRUCCIONES[c.tipo].paso) return true;
    return CONSTRUCCIONES[c.tipo].familia === 'muro' && (h.saltaHasta > estado.tiempo || Boolean(aca));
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
function pegar(estado, h, e, cantidad, eventos) {
  if (ENEMIGOS[e.tipo].soloConOjos && !h.primera) return; // a Ella solo se la hiere viéndola a los ojos
  const antes = e.vida;
  daniarEnemigo(estado, e, cantidad, eventos);
  const hecho = antes - Math.max(0, e.vida);
  e.delHeroe = (e.delHeroe ?? 0) + hecho;
  if (antes > 0 && e.vida <= 0) e.remato = true;
  const { robo, vidaMax } = atributosHeroe(h);
  if (robo) h.vida = Math.min(vidaMax, h.vida + hecho * robo);
  const vale = H.experiencia[e.tipo] * (1 + H.experienciaPorNivel * (e.nivel - 1)) / (ENEMIGOS[e.tipo].jefe ? 1 : multitud(estado));
  ganarPuntos(estado, h, (hecho / e.vidaMax) * vale, eventos);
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
  if (estado.huella && !jefe && azar(estado) < CUEVA.magica) {
    dejarCaer(estado, crearMagica(estado), lugar, eventos);
  } else if (azar(estado) < (B.pieza[tipo] * suerte * (estado.huella ? CUEVA.botin : 1)) / (jefe ? 1 : multitud(estado))) {
    for (let i = 0; i < (jefe ? B.piezasDeJefe : 1); i++) {
      const minimo = 1 + (jefe ? 1 : 0) + (azar(estado) < B.mejor ? 1 : 0);
      const ranura = RANURAS[entero(estado, 0, RANURAS.length - 1)];
      dejarCaer(estado, crearPieza(estado, lugar, { ranura, minimo, rara: jefe ? H.raraDeJefe : H.rara }), lugar, eventos);
    }
  } else if (!remato) return;
  else if (azar(estado) < B.esencia) {
    const { vidaMax, kiMax } = atributosHeroe(h);
    h.vida = Math.min(vidaMax, h.vida + vidaMax * B.cura);
    h.ki = Math.min(kiMax, h.ki + kiMax * B.ki);
    eventos.push({ tipo: 'botin', que: 'esencia', ...lugar, texto: '+vida y ki' });
  } else if (azar(estado) < B.cristal) {
    estado.recursos.cristal += B.cuantoCristal;
    eventos.push({ tipo: 'botin', que: 'cristal', ...lugar, texto: `+${B.cuantoCristal} cristal` });
  }
}

/** La evolución que tiene trabada por falta de un logro, o null. */
export function evolucionTrabada(estado, h) {
  const sigue = EVOLUCIONES.find((e) => e.nivel === h.nivel + 1);
  if (!sigue?.pide) return null;
  const { hogueras = 0, piedra } = sigue.pide;
  // `logros` recuerda el máximo: si después apagan una hoguera, no se pierde.
  // En el episodio 2 no hay piedra oscura: quedó rota en el mundo de antes. Sin esto, allá el héroe no pasaba del nivel 19.
  const listo = (h.logros ?? 0) >= hogueras && (!piedra || estado.piedra?.rota || estado.episodio === 2);
  return listo ? null : sigue;
}

/** Experiencia que pide el nivel siguiente. */
export const paraSubirHeroe = (h) => Math.round(H.costoNivel * h.nivel ** H.curvaNivel);

function ganarPuntos(estado, h, puntos, eventos) {
  if (h.nivel >= H.nivelMax) return;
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

const conArco = (h) => h.piezas.arma?.clase === 'arco';
/** Desde el aire, a los del piso solo les llegan las flechas, y solo si quien juega las tira: gastan ki, que es lo que sostiene el vuelo. */
const tiraVolando = (h) => h.primera && conArco(h) && h.ki >= H.alas.flecha;
/** A los del cielo les pega con cualquier arma si él también vuela; desde el piso, solo con flechas. */
export const llega = (h, e) => (ENEMIGOS[e.tipo].vuela ? h.volando || conArco(h) : !h.volando || tiraVolando(h));

function golpear(estado, h, eventos) {
  if (estado.tiempo < h.golpeEn || (h.primera && (!h.ataca || h.cubre))) return;
  const { cadencia, fuerza, golpe, blancos, ...a } = atributosHeroe(h);
  const arma = armaDe(h.piezas.arma);
  const danio = golpe;
  const alcance = a.alcance + (h.primera ? H.primera.alcance : 0);
  const cerca = alrededor(estado, h, alcance).filter((e) => llega(h, e)).filter((e) => !h.primera || desvio(h, e) <= (arma.angulo ?? H.primera.angulo)).sort((p, q) => distancia(p, h) - distancia(q, h)).slice(0, blancos);
  // Primero los enemigos; si no hay ninguno a mano, la piedra oscura.
  const p = estado.piedra;
  const pegaPiedra = !cerca.length && (!h.volando || tiraVolando(h)) && p && !p.rota && distancia(p, h) <= alcance;
  if (!cerca.length && !pegaPiedra && !h.primera) return;
  if (!cerca.length && h.volando && conArco(h) && !tiraVolando(h)) return; // sin ki no hay flecha para los de abajo
  const blanco = cerca[0] ?? p;
  h.golpeEn = estado.tiempo + 1 / cadencia;
  if (tiraVolando(h) && h.volando && !(blanco && blanco !== p && ENEMIGOS[blanco.tipo].vuela)) h.ki -= H.alas.flecha;
  if (!h.primera) h.mirando = Math.atan2(blanco.y - h.y, blanco.x - h.x);
  for (const e of cerca) {
    pegar(estado, h, e, danio * fuerza, eventos);
    if (arma.aturde && !ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + arma.aturde);
  }
  if (pegaPiedra) golpearPiedra(estado, danio * fuerza, eventos);
  eventos.push({ tipo: 'espada', x: h.x, y: h.y, angulo: h.mirando, pega: cerca.length > 0 || pegaPiedra, con: h.piezas.arma?.clase, alcance: a.alcance, vuela: Boolean(cerca[0] && ENEMIGOS[cerca[0].tipo].vuela), ...(blanco && { ax: blanco.x, ay: blanco.y }) });
}

/** Valida un poder y lo deja pedido: sale en el paso siguiente, así sus efectos se ven y se cuentan. */
export function pedirPoder(estado, id) {
  const h = estado.heroe;
  const p = PODERES[id];
  if (!h || !p) return { ok: false, motivo: 'Ese poder no existe' };
  if (h.cautivo) return { ok: false, motivo: 'Todavía no liberaste al héroe' };
  if (h.muertoHasta) return { ok: false, motivo: 'Tu héroe está caído' };
  if (!poderesDe(h).includes(id)) return { ok: false, motivo: comoSeAprende(estado, id) };
  if (estado.tiempo < (h.listo[id] ?? 0)) return { ok: false, motivo: 'Todavía se está recargando' };
  if (h.ki < p.ki) return { ok: false, motivo: 'No te alcanza el ki: volvé a la luz para recuperarlo' };
  h.pedido = id;
  return { ok: true };
}

/** Elige un poder si vale la pena. Los que no conoce, no están listos o no puede pagar los descarta `pedirPoder`. */
function decidir(estado, h, a, enCasa) {
  if (estado.tiempo - (h.ultimoPoder ?? -Infinity) < A.pausa) return;
  const mal = h.vida < a.vidaMax * A.vidaBaja;
  const puedePagar = (id) => enCasa || mal || h.ki - PODERES[id].ki >= a.kiMax * A.reserva;
  const valen = (enemigos, cuantos) => enemigos.length >= cuantos || enemigos.some((e) => ENEMIGOS[e.tipo].jefe);
  const cerca = (radio) => alrededor(estado, h, radio);
  const quiere = {
    paso: () => !enCasa && !h.volando && estado.tiempo >= h.pasoHasta && h.ki < a.kiMax * A.kiParaPaso,
    amanecer: () => puedePagar('amanecer') && valen(cerca(PODERES.amanecer.radio * 0.8), A.amanecer),
    desafio: () => puedePagar('desafio') && valen(cerca(3), A.desafio),
    destello: () => puedePagar('destello') && (valen(cerca(PODERES.destello.radio), A.destello) || (mal && cerca(PODERES.destello.radio).length > 0)),
  };
  Object.keys(quiere).some((id) => quiere[id]() && pedirPoder(estado, id).ok);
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
  const { fuerza, espera } = atributosHeroe(h); // se mide antes de gastar el ki: con el ki lleno pega más
  h.ki -= p.ki;
  h.listo[id] = estado.tiempo + p.espera * espera;
  h.ultimoPoder = estado.tiempo;
  if (id === 'destello') {
    for (const e of alrededor(estado, h, p.radio)) pegar(estado, h, e, p.danio * fuerza, eventos);
  } else if (id === 'lanza') {
    h.mirando = apuntar(estado, h, p.largo);
    for (const e of enLinea(estado, h, p)) pegar(estado, h, e, p.danio * fuerza, eventos);
  } else if (id === 'desafio') h.desafioHasta = estado.tiempo + p.dura;
  else if (id === 'paso') h.pasoHasta = estado.tiempo + p.dura;
  else if (id === 'amanecer') {
    for (const e of alrededor(estado, h, p.radio)) {
      pegar(estado, h, e, p.danio * fuerza, eventos);
      if (!ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + p.aturde);
    }
  }
  eventos.push({ tipo: 'poder', id, x: h.x, y: h.y, angulo: h.mirando, radio: p.radio });
}

/** Un enemigo le pega al héroe. El escudo frena una parte, y mucho más si se cubre mirando hacia el golpe. `desde`: de dónde vino. */
export function daniarHeroe(estado, cantidad, eventos, atacante, desde = atacante) {
  const h = vivo(estado);
  if (!h) return;
  const { espinas, dolor, bloqueo } = atributosHeroe(h);
  const cubierto = h.cubre && desde && desvio(h, desde) <= H.primera.frente;
  eventos.push({ tipo: 'golpeHeroe', x: h.x, y: h.y, cubierto: Boolean(cubierto) });
  if (atacante && espinas) pegar(estado, h, atacante, cantidad * espinas, eventos);
  herir(estado, h, cantidad * dolor * (1 - H.escudo) * (cubierto ? 1 - bloqueo : 1) * (h.desafioHasta > estado.tiempo ? 0.5 : 1), eventos);
}

function herir(estado, h, cantidad, eventos) {
  h.vida -= cantidad;
  h.ultimoGolpe = estado.tiempo;
  if (h.vida > 0) return;
  // Cae: deja su equipo donde está y conserva el nivel.
  const lugar = { x: Math.round(h.x), y: Math.round(h.y) };
  const cosas = [...RANURAS.map((r) => h.piezas[r]).filter(Boolean), ...h.mochila];
  const llevaba = cosas.length > 0;
  if (llevaba) estado.bolsas.push({ ...lugar, piezas: cosas });
  Object.assign(h, { vida: 0, ki: 0, enSombra: false, volando: false, pideVuelo: false, luz: 0, luzPuesta: '', dx: 0, dy: 0, pedido: null, ataca: false, cubre: false, piezas: sinPiezas(), mochila: [], muertoHasta: estado.tiempo + H.revive });
  iluminar(estado);
  eventos.push({ tipo: 'heroeCae', ...lugar, bolsa: llevaba });
}

function revivir(estado, h, eventos) {
  const a = atributosHeroe(h);
  Object.assign(h, { x: estado.nucleo.x + 1, y: estado.nucleo.y + 1, vida: a.vidaMax, ki: a.kiMax / 2, muertoHasta: 0 });
  h.antesX = h.x;
  h.antesY = h.y;
  eventos.push({ tipo: 'heroeVuelve', x: h.x, y: h.y });
}

function recogerBolsas(estado, h, eventos) {
  for (const b of estado.bolsas) {
    if (distancia(b, h) > AL_LADO) continue;
    for (const pieza of b.piezas) guardarPieza(estado, h, pieza);
    estado.bolsas = estado.bolsas.filter((o) => o !== b);
    eventos.push({ tipo: 'bolsa', x: b.x, y: b.y });
  }
}

/** Una pieza queda en el piso, en `lugar` o en una casilla de al lado si ahí ya hay otra o está el héroe, que la taparía. */
export function dejarCaer(estado, pieza, lugar, eventos) {
  const cerca = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => ({ x: lugar.x + dx, y: lugar.y + dy }));
  const tapada = (p) => vivo(estado) && distancia(p, estado.heroe) < 0.8;
  const libre = cerca.find((p) => !tapada(p) && dentro(estado, p.x, p.y) && !bloqueada(estado, p.x, p.y) && !estado.caidos.some((c) => c.x === p.x && c.y === p.y)) ?? lugar;
  if (estado.caidos.length >= H.botin.enPiso) { // se pierde la más vieja, nunca una mágica ni una bloqueada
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
  estado.caidos = estado.caidos.filter((o) => o !== c);
  return { ok: true, texto: entregar(estado, c.pieza) };
}

/** Aparece una pieza y va directo al héroe. Devuelve cómo contarlo. */
export const darPieza = (estado, lugar, opciones) => entregarPieza(estado, crearPieza(estado, lugar, opciones));

/** Se la da al héroe y cuenta dónde quedó. */
export function entregarPieza(estado, pieza) {
  return estado.heroe ? entregar(estado, pieza) : desarmada(estado, pieza);
}

function entregar(estado, pieza) {
  const nombre = esMagica(pieza) ? nombrePieza(pieza) : `${nombrePieza(pieza)} (${rasgosDe(pieza).map((r) => r.nombre).join(' y ')})`;
  return { puesta: `${nombre}, ya puesta`, guardada: `${nombre}, en la mochila`, llena: `${nombre}, sin lugar` }[guardarPieza(estado, estado.heroe, pieza)];
}

/** Una pieza de equipo con uno o dos rasgos al azar: mejor cuanto más lejos del Núcleo. */
export function crearPieza(estado, lugar, { ranura = H.piezasDelMundo[entero(estado, 0, H.piezasDelMundo.length - 1)], minimo = 1, rara = H.rara } = {}) {
  const grado = Math.min(H.grados.length, minimo + Math.floor(distancia(lugar, estado.nucleo) / H.casillasPorGrado));
  const rasgos = Object.keys(RASGOS[ranura]).filter((r) => !RASGOS[ranura][r].magica);
  const [rasgo] = rasgos.splice(entero(estado, 0, rasgos.length - 1), 1);
  const pieza = { ranura, grado, rasgo };
  if (azar(estado) < rara) pieza.rasgo2 = rasgos[entero(estado, 0, rasgos.length - 1)];
  if (ranura === 'arma') pieza.clase = Object.keys(ARMAS)[entero(estado, 0, Object.keys(ARMAS).length - 1)];
  return pieza;
}

/** Una pieza mágica que todavía no salió en esta cueva. Si ya salieron todas, equipo común del mejor. */
export function crearMagica(estado) {
  const quedan = RANURAS.filter((r) => !estado.magicas.includes(r));
  if (!quedan.length) return crearPieza(estado, estado.heroe, { minimo: H.grados.length });
  const ranura = quedan[entero(estado, 0, quedan.length - 1)];
  estado.magicas.push(ranura);
  return { ranura, grado: H.grados.length, rasgo: 'magica' };
}

/** La mágica de un cofre va directo al héroe. */
export function darMagica(estado) {
  const pieza = crearMagica(estado);
  entregar(estado, pieza);
  return nombrePieza(pieza);
}

/** Se la pone si no llevaba nada ahí; si no, va a la mochila. Si está llena, la peor de las que no están bloqueadas se vuelve cristal. */
function guardarPieza(estado, h, pieza) {
  const puesta = h.piezas[pieza.ranura];
  if (puesta && esMagica(pieza) && !esMagica(puesta)) { // lo mágico se lo pone siempre; lo que llevaba va a la mochila
    cambiarEquipo(h, () => { h.piezas[pieza.ranura] = pieza; });
    guardarPieza(estado, h, puesta);
    return 'puesta';
  }
  if (!h.piezas[pieza.ranura]) {
    cambiarEquipo(h, () => { h.piezas[pieza.ranura] = pieza; });
    return 'puesta';
  }
  if (h.mochila.length < H.mochila) {
    h.mochila.push(pieza);
    return 'guardada';
  }
  const sueltas = h.mochila.filter((p) => !p.fija);
  const peor = sueltas.length ? sueltas.reduce((a, b) => (b.grado < a.grado ? b : a)) : null;
  if (peor && (pieza.fija || peor.grado < pieza.grado)) {
    desarmada(estado, peor);
    h.mochila[h.mochila.indexOf(peor)] = pieza;
    return 'guardada';
  }
  if (pieza.fija) dejarCaer(estado, pieza, { x: Math.round(h.x), y: Math.round(h.y) }, []); // lo bloqueado no se rompe nunca: espera en el piso
  else desarmada(estado, pieza);
  return 'llena';
}

export const cristalDe = (pieza) => pieza.grado * H.cristalPorGrado;

function desarmada(estado, pieza) {
  estado.recursos.cristal += cristalDe(pieza);
  return `+${cristalDe(pieza)} cristal`;
}

// Al cambiarse mantiene la misma proporción de vida y ki: ponerse y sacarse cosas no cura.
function cambiarEquipo(h, cambio) {
  const antes = atributosHeroe(h);
  cambio();
  const ahora = atributosHeroe(h);
  h.vida *= ahora.vidaMax / antes.vidaMax;
  h.ki *= ahora.kiMax / antes.kiMax;
}

/** Se pone una pieza de la mochila; la que llevaba queda en su lugar. */
export function equipar(estado, indice) {
  const h = estado.heroe;
  const pieza = h?.mochila[indice];
  if (!pieza) return { ok: false, motivo: 'Esa pieza ya no está' };
  cambiarEquipo(h, () => {
    const vieja = h.piezas[pieza.ranura];
    h.piezas[pieza.ranura] = pieza;
    h.mochila.splice(indice, 1, ...(vieja ? [vieja] : []));
  });
  return { ok: true };
}

/** Rompe de una vez lo que no mejora lo que lleva puesto. Respeta lo bloqueado, lo mágico, lo raro y las armas de otro tipo del mismo nivel. */
export function desarmarPeores(estado) {
  const h = estado.heroe;
  const sobra = (p) => {
    const { grado = 0, clase } = h.piezas[p.ranura] ?? {};
    return !p.fija && !esMagica(p) && !esRara(p) && (p.grado < grado || (p.grado === grado && (p.clase ?? 'espada') === (clase ?? 'espada')));
  };
  const peores = h?.mochila.filter(sobra) ?? [];
  if (!peores.length) return { ok: false, motivo: 'No hay nada que sobre en la mochila' };
  h.mochila = h.mochila.filter((p) => !sobra(p));
  for (const p of peores) desarmada(estado, p);
  return { ok: true, texto: `+${peores.reduce((t, p) => t + cristalDe(p), 0)} cristal` };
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
