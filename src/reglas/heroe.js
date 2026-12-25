import { AUTOMATICO as A, CONSTRUCCIONES, CUEVA, ENEMIGOS, EVOLUCIONES, HEROE as H, PODERES, RASGOS } from '../datos.js';
import { azar, entero } from './azar.js';
import { daniarEnemigo } from './combate.js';
import { bloqueada, construccionEn, dentro, distancia } from './estado.js';
import { iluminar } from './luz.js';
import { golpearPiedra } from './misiones.js';
import { pasoVuelo } from './vuelo.js';

const RANURAS = Object.keys(H.piezas);
const sinPiezas = () => Object.fromEntries(RANURAS.map((r) => [r, null]));
const AL_LADO = 1.1; // a esta distancia recoge su bolsa
const PASO_EMBESTIDA = 0.5;
const ANCHO_EMBESTIDA = 1.3;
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

/** Pone al día partidas guardadas de cuando el equipo era solo un número por ranura. */
export function actualizarEquipo(estado) {
  const h = estado.heroe;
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
export const nombrePieza = (pieza) => (esMagica(pieza) ? rasgoDe(pieza).nombre : `${H.piezas[pieza.ranura][0]} ${H.grados[pieza.grado - 1]}`);
export const rasgoDe = ({ ranura, rasgo }) => RASGOS[ranura][rasgo];

/** Todo lo que vale el héroe ahora: nivel, equipo con sus rasgos, ki y el ánimo de su mascota. */
export function atributosHeroe(h) {
  const n = h.nivel - 1;
  const con = (ranura) => 1 + H.piezas[ranura][1] * (h.piezas[ranura]?.grado ?? 0);
  const rasgo = (k) => RANURAS.reduce((t, r) => t + (h.piezas[r] ? rasgoDe(h.piezas[r])[k] ?? 0 : 0), 0);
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
    cadencia: H.espada.cadencia * (1 + rasgo('cadencia')),
    alcance: H.espada.alcance + rasgo('largo'),
    velocidad: H.velocidad * con('rodilleras') * con('botas') * (h.volando ? H.alas.velocidad : 1) * (1 + rasgo('velocidad')) * enSombra('velocidad'),
    curaEnLuz: H.curaEnLuz * (1 + rasgo('cura')),
    kiEnLuz: H.kiEnLuz * (1 + rasgo('recargaKi')),
    kiEnSombra: H.kiEnSombra * (1 + rasgo('gastoKi')) * (1 - don('heroeKi')),
    dolor: enSombra('dolor'),
    espera: 1 + rasgo('espera'),
    bloqueo: Math.min(0.95, H.bloqueo + con('escudo') - 1 + rasgo('bloqueo')),
    vista: H.vista * (1 - rasgo('sigilo')), // desde dónde lo descubren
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
  } else if (estado.tiempo >= h.pasoHasta) {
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
  const libre = h.volando ? (x, y) => dentro(estado, Math.round(x), Math.round(y)) : h.primera ? (x, y) => cabe(estado, h, x, y) : (x, y) => !bloqueada(estado, Math.round(x), Math.round(y));
  const [nx, ny] = [h.x + h.dx * paso, h.y + h.dy * paso];
  // Si choca de frente con un monte, resbala por el costado.
  if (libre(nx, ny)) [h.x, h.y] = [nx, ny];
  else if (libre(nx, h.y)) h.x = nx;
  else if (libre(h.x, ny)) h.y = ny;
}

/** Con sus ojos no atraviesa lo construido, pero puede saltar muros y siempre salir de donde está. */
function cabe(estado, h, x, y) {
  const r = H.primera.cuerpo;
  const aca = construccionEn(estado, Math.round(h.x), Math.round(h.y));
  return [[-r, -r], [r, -r], [-r, r], [r, r]].every(([dx, dy]) => {
    const [cx, cy] = [Math.round(x + dx), Math.round(y + dy)];
    if (bloqueada(estado, cx, cy)) return Math.round(h.x + dx) === cx && Math.round(h.y + dy) === cy;
    const c = construccionEn(estado, cx, cy);
    if (!c || c === aca) return true;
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
  const { robo, vidaMax } = atributosHeroe(h);
  if (robo) h.vida = Math.min(vidaMax, h.vida + hecho * robo);
  const vale = H.experiencia[e.tipo] * (1 + H.experienciaPorNivel * (e.nivel - 1));
  ganarPuntos(estado, h, (hecho / e.vidaMax) * vale, eventos);
  if (antes > 0 && e.vida <= 0) soltar(estado, h, e, eventos);
}

/** Lo que deja un enemigo vencido por él: equipo, cristal o esencia, que lo cura y le devuelve ki. */
function soltar(estado, h, { tipo, x, y }, eventos) {
  const B = H.botin;
  const lugar = { x: Math.round(x), y: Math.round(y) };
  const { jefe } = ENEMIGOS[tipo];
  if (estado.huella && !jefe && azar(estado) < CUEVA.magica) {
    eventos.push({ tipo: 'botin', que: 'pieza', ...lugar, texto: darMagica(estado) });
  } else if (azar(estado) < B.pieza[tipo] * (estado.huella ? CUEVA.botin : 1)) {
    for (let i = 0; i < (jefe ? B.piezasDeJefe : 1); i++) {
      const minimo = 1 + (jefe ? 1 : 0) + (azar(estado) < B.mejor ? 1 : 0);
      const ranura = RANURAS[entero(estado, 0, RANURAS.length - 1)];
      eventos.push({ tipo: 'botin', que: 'pieza', ...lugar, orden: i, texto: darPieza(estado, lugar, { ranura, minimo }) });
    }
  } else if (azar(estado) < B.esencia) {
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
  const listo = (h.logros ?? 0) >= hogueras && (!piedra || estado.piedra?.rota);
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

function golpear(estado, h, eventos) {
  if (h.volando || estado.tiempo < h.golpeEn || (h.primera && (!h.ataca || h.cubre))) return;
  const { danio, blancos } = H.espada;
  const { cadencia, fuerza, ...a } = atributosHeroe(h);
  const alcance = a.alcance + (h.primera ? H.primera.alcance : 0);
  const cerca = alrededor(estado, h, alcance).filter((e) => !h.primera || desvio(h, e) <= H.primera.angulo).sort((p, q) => distancia(p, h) - distancia(q, h)).slice(0, blancos);
  // Primero los enemigos; si no hay ninguno a mano, la piedra oscura.
  const p = estado.piedra;
  const pegaPiedra = !cerca.length && p && !p.rota && distancia(p, h) <= alcance;
  if (!cerca.length && !pegaPiedra && !h.primera) return;
  const blanco = cerca[0] ?? p;
  h.golpeEn = estado.tiempo + 1 / cadencia;
  if (!h.primera) h.mirando = Math.atan2(blanco.y - h.y, blanco.x - h.x);
  for (const e of cerca) pegar(estado, h, e, danio * fuerza, eventos);
  if (pegaPiedra) golpearPiedra(estado, danio * fuerza, eventos);
  eventos.push({ tipo: 'espada', x: h.x, y: h.y, angulo: h.mirando, pega: cerca.length > 0 || pegaPiedra });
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
    paso: () => !enCasa && estado.tiempo >= h.pasoHasta && h.ki < a.kiMax * A.kiParaPaso,
    amanecer: () => puedePagar('amanecer') && valen(cerca(PODERES.amanecer.radio * 0.8), A.amanecer),
    desafio: () => puedePagar('desafio') && valen(cerca(3), A.desafio),
    destello: () => puedePagar('destello') && (valen(cerca(PODERES.destello.radio), A.destello) || (mal && cerca(PODERES.destello.radio).length > 0)),
    embestida: () => puedePagar('embestida') && embestidaSegura(estado, h),
  };
  Object.keys(quiere).some((id) => quiere[id]() && pedirPoder(estado, id).ok);
}

// La embestida lo mueve: por su cuenta solo la usa si atraviesa a varios y termina dentro de la luz de la base.
function embestidaSegura(estado, h) {
  const { largo } = PODERES.embestida;
  const [ux, uy] = [Math.cos(h.mirando), Math.sin(h.mirando)];
  const [x, y] = [Math.round(h.x + ux * largo), Math.round(h.y + uy * largo)];
  if (bloqueada(estado, x, y) || !estado.luzBase[y * estado.lado + x]) return false;
  const enCamino = estado.enemigos.filter((e) => {
    const [dx, dy] = [e.x - h.x, e.y - h.y];
    const adelante = dx * ux + dy * uy;
    return e.vida > 0 && adelante > 0 && adelante < largo + 1 && Math.abs(dy * ux - dx * uy) <= ANCHO_EMBESTIDA;
  });
  return enCamino.length >= A.embestida;
}

function lanzar(estado, h, eventos) {
  const id = h.pedido;
  const p = PODERES[id];
  h.pedido = null;
  const { fuerza, espera } = atributosHeroe(h); // se mide antes de gastar el ki: con el ki lleno pega más
  h.ki -= p.ki;
  h.listo[id] = estado.tiempo + p.espera * espera;
  h.ultimoPoder = estado.tiempo;
  const desde = { x: h.x, y: h.y };
  if (id === 'destello') {
    for (const e of alrededor(estado, h, p.radio)) pegar(estado, h, e, p.danio * fuerza, eventos);
  } else if (id === 'embestida') {
    const [ux, uy] = [Math.cos(h.mirando) * PASO_EMBESTIDA, Math.sin(h.mirando) * PASO_EMBESTIDA];
    const tocados = new Set();
    for (let hecho = 0; hecho < p.largo && !bloqueada(estado, Math.round(h.x + ux), Math.round(h.y + uy)); hecho += PASO_EMBESTIDA) {
      h.x += ux;
      h.y += uy;
      for (const e of alrededor(estado, h, ANCHO_EMBESTIDA)) {
        if (tocados.has(e)) continue;
        tocados.add(e);
        pegar(estado, h, e, p.danio * fuerza, eventos);
      }
    }
  } else if (id === 'desafio') h.desafioHasta = estado.tiempo + p.dura;
  else if (id === 'paso') h.pasoHasta = estado.tiempo + p.dura;
  else if (id === 'amanecer') {
    for (const e of alrededor(estado, h, p.radio)) {
      pegar(estado, h, e, p.danio * fuerza, eventos);
      if (!ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + p.aturde);
    }
  }
  eventos.push({ tipo: 'poder', id, x: h.x, y: h.y, desde, radio: p.radio });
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

/** Aparece una pieza de equipo con un rasgo al azar: mejor cuanto más lejos del Núcleo. Devuelve cómo contarlo. */
export function darPieza(estado, lugar, { ranura = H.piezasDelMundo[entero(estado, 0, H.piezasDelMundo.length - 1)], minimo = 1 } = {}) {
  const grado = Math.min(H.grados.length, minimo + Math.floor(distancia(lugar, estado.nucleo) / H.casillasPorGrado));
  const rasgos = Object.keys(RASGOS[ranura]).filter((r) => !RASGOS[ranura][r].magica);
  const pieza = { ranura, grado, rasgo: rasgos[entero(estado, 0, rasgos.length - 1)] };
  const nombre = `${nombrePieza(pieza)} (${rasgoDe(pieza).nombre})`;
  if (!estado.heroe) return desarmada(estado, pieza);
  return { puesta: `${nombre}, ya puesta`, guardada: `${nombre}, en la mochila`, llena: `${nombre}, sin lugar` }[guardarPieza(estado, estado.heroe, pieza)];
}

/** Una pieza mágica que todavía no salió en esta cueva. Si ya salieron todas, equipo común del mejor. */
export function darMagica(estado) {
  const quedan = RANURAS.filter((r) => !estado.magicas.includes(r));
  if (!quedan.length) return darPieza(estado, estado.heroe, { minimo: H.grados.length });
  const ranura = quedan[entero(estado, 0, quedan.length - 1)];
  estado.magicas.push(ranura);
  const pieza = { ranura, grado: H.grados.length, rasgo: 'magica' };
  guardarPieza(estado, estado.heroe, pieza);
  return nombrePieza(pieza);
}

/** Se la pone si no llevaba nada ahí; si no, va a la mochila. Si está llena, la peor de todas se vuelve cristal. */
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
  const peor = h.mochila.reduce((a, b) => (b.grado < a.grado ? b : a));
  if (peor.grado < pieza.grado) {
    desarmada(estado, peor);
    h.mochila[h.mochila.indexOf(peor)] = pieza;
    return 'guardada';
  }
  desarmada(estado, pieza);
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

/** Rompe de una vez todo lo que no mejora el grado de lo que lleva puesto. */
export function desarmarPeores(estado) {
  const h = estado.heroe;
  const sobra = (p) => !esMagica(p) && p.grado <= (h.piezas[p.ranura]?.grado ?? 0);
  const peores = h?.mochila.filter(sobra) ?? [];
  if (!peores.length) return { ok: false, motivo: 'Todo lo de la mochila es mejor que lo puesto' };
  h.mochila = h.mochila.filter((p) => !sobra(p));
  for (const p of peores) desarmada(estado, p);
  return { ok: true, texto: `+${peores.reduce((t, p) => t + cristalDe(p), 0)} cristal` };
}

/** Rompe una pieza de la mochila a cambio de cristal. */
export function desarmar(estado, indice) {
  const [pieza] = estado.heroe?.mochila.splice(indice, 1) ?? [];
  if (!pieza) return { ok: false, motivo: 'Esa pieza ya no está' };
  return { ok: true, texto: desarmada(estado, pieza) };
}
