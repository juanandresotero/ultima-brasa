import { COMBINACIONES, CONSTRUCCIONES, ENEMIGOS, EXPANSION, PIEDRA } from '../datos.js';
import { bono } from './arbol.js';
import { atributos } from './atributos.js';
import { auras } from './auras.js';
import { azar } from './azar.js';
import { soltarEspinas } from './bichos.js';
import { bloqueada, construccionEn, dentro, distancia, porId, quitarConstruccion, yacimientoEn } from './estado.js';
import { rendir } from './eterna.js';
import { ganarExperiencia } from './experiencia.js';
import { iluminada } from './luz.js';
import { alCargar, alMorir, alPegar, alRecibir, alTirar, noCae, recordar } from './rarezas.js';
import { guardarRencor } from './rutas.js';
import { puedeHaber, zonasOcupadas } from './zonas.js';

const cerca = (a, b, radio) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= radio * radio;
const DURA_VENENO = 3;
const RADIO_RENACER = 8;
const RADIO_PERFORAR = 1.5;
const RADIO_SALTO = 2.6;
const PIERDE_POR_SALTO = 0.75; // y por rebote
const FRENO_MAX = 0.85;
const FIRME = 1.6; // segundos sin que lo vuelvan a empujar o arrastrar
const CORTA_RACHA = 1.5; // segundos sin tirar para que el molinete o el espejo empiecen de cero
const TOPE_ENFOQUE = 2; // el espejo llega a triple de daño
const TOPE_ACELERA = 3; // el molinete, a cuatro veces la cadencia
const ANCHO_PRISMA = 0.5;
const APERTURA = 0.38; // radianes entre los rayos del prisma abierto
const RADIO_REVIENTA = 1.5;
const REPARTO_COHETES = 2.2;
const RADIO_ZARZA = 3;
const PISA_MINA = 0.6;
const DURA_MINA = 90;
const FIRME_ATURDIDO = 2; // segundos que se aguanta en pie después de un aturdimiento: si no, muchos cañones juntos dejan clavada para siempre a una horda entera
const DESCANSA_ATURDIDO = 2; // segundos sin que una pareja lo vuelva a dejar quieto
const AVISA_PAREJA = 0.7; // segundos entre un aviso y otro de la misma pareja sobre el mismo enemigo
const TOPE_HERIDAS = 5; // las de la cerbatana: cada dardo abre una y renueva todas
const DURA_SANGRE = 4;
const RAFAGA = 0.16; // segundos entre un virote guardado y el siguiente
const VELOZ = 2; // desde qué velocidad un enemigo cuenta como veloz para las boleadoras: rápidos, corredores y todo lo que vuela

// Las parejas que siguen la regla común: quién prepara al enemigo y quién gana algo al pegarle preparado.
const PAREJAS = Object.values(COMBINACIONES).filter((c) => c.ventana);
const PREPARA = Object.fromEntries(PAREJAS.map((c) => [c.torres[0], c]));
const REMATA = Object.fromEntries(PAREJAS.map((c) => [c.torres[1], c]));

/** Deja al enemigo listo para la pareja de esa torre, si tiene una que remate. */
export function preparar(estado, e, tipo) {
  const pareja = PREPARA[tipo];
  if (pareja) (e.preparado ??= {})[pareja.id] = estado.tiempo + pareja.ventana;
}

export function daniarConstruccion(estado, c, cantidad, eventos, { atacante, explosion } = {}) {
  if (c.vida <= 0) return;
  const a = atributos(c);
  if (explosion && a.antibombas) cantidad *= 1 - a.antibombas;
  const danio = Math.max(1, (cantidad - a.defensa) * (1 - bono(estado, 'bastion')));
  c.ultimoGolpe = estado.tiempo;
  eventos.push({ tipo: 'golpe', que: c.tipo, x: c.x, y: c.y, escudo: c.escudo > 0 });
  const recibido = Math.min(danio, c.escudo + c.vida);
  const absorbido = Math.min(c.escudo, danio);
  c.escudo -= absorbido;
  c.vida -= danio - absorbido;
  if (CONSTRUCCIONES[c.tipo].familia === 'muro') ganarExperiencia(estado, c, recibido, eventos);
  if (atacante && a.espinas) daniarEnemigo(estado, atacante, a.espinas, eventos);
  if (atacante?.vida > 0) alRecibir(estado, c, a, atacante);
  if (c.vida <= 0 && !noCae(estado, c, a, eventos)) {
    if (c === estado.nucleo && bono(estado, 'renacer') && !estado.renacio) return renacer(estado, c, a, eventos);
    c.vida = 0;
    eventos.push({ tipo: 'destruida', id: c.id, que: c.tipo, recurso: c.recurso, x: c.x, y: c.y });
    if (c === estado.nucleo) estado.fase = 'derrota';
    else quitarConstruccion(estado, c);
  }
}

/** Segunda brasa: el Núcleo vuelve a encenderse y aturde a los que lo rodean. */
function renacer(estado, nucleo, { vidaMax, escudoMax }, eventos) {
  estado.renacio = true;
  Object.assign(nucleo, { vida: vidaMax, escudo: escudoMax });
  for (const e of estado.enemigos) if (cerca(e, nucleo, RADIO_RENACER)) aturdir(estado, e, 4);
  eventos.push({ tipo: 'renace', x: nucleo.x, y: nucleo.y });
}

/** Sus socios lo cuidan: mientras quede uno de pie, casi no le entra el daño. */
export const amparado = (estado, e) => Boolean(ENEMIGOS[e.tipo].amparo) && estado.enemigos.some((o) => o.vida > 0 && o.nido === e.nido && ENEMIGOS[o.tipo].socio);

/** Encadenados: lo que recibe uno lo sienten los otros de su cadena. Ese eco no se vuelve a repartir. */
function compartir(estado, e, real, eventos, fuente, extra) {
  const { id, parte } = e.cadena;
  for (const o of estado.enemigos) if (o !== e && o.cadena?.id === id && o.cadena.hasta > estado.tiempo) daniarEnemigo(estado, o, real * parte, eventos, { ...extra, fuente, ignoraBlindaje: true, eco: true });
}

export function daniarEnemigo(estado, e, cantidad, eventos, { fuente, ignoraBlindaje, remata = 0, botin = 0, gemas = 0, contraJefes = 0, eco = false } = {}) {
  const { jefe, propia, desdeTorres } = ENEMIGOS[e.tipo];
  if (e.vida <= 0 || e.dormida || e.rendida) return;
  if (propia && fuente) cantidad *= desdeTorres; // a Ella la vence el héroe: las torres apenas ayudan
  // El eco de una cadena ya trae la luz, la marca y lo demás del golpe que lo causó: no se le vuelven a aplicar.
  if (!eco) cantidad *= propia || iluminada(estado, Math.round(e.x), Math.round(e.y)) ? 1 + bono(estado, 'claridad') : EXPANSION.oscuridad.danioRecibido;
  if (e.tipo === 'eterna' && !estado.luzBase[Math.round(e.y) * estado.lado + Math.round(e.x)]) cantidad *= ENEMIGOS.eterna.aOscuras;
  if (jefe && !eco) cantidad *= 1 + bono(estado, 'cazajefes') + contraJefes;
  if (amparado(estado, e)) cantidad *= 1 - ENEMIGOS[e.tipo].amparo;
  const blindaje = ignoraBlindaje ? 0 : Math.max(0, (ENEMIGOS[e.tipo].blindaje ?? 0) - (e.mella ?? 0)); // lo que le abolló el rompecorazas ya no lo cubre
  let danio = Math.max(Math.min(1, cantidad), cantidad - blindaje);
  if (!eco && e.fragil && e.frenadoHasta > estado.tiempo) danio *= 1 + e.fragil;
  if (!eco && e.marcaHasta > estado.tiempo && !propia) danio *= 1 + e.marca;
  const real = Math.min(danio, e.vida, e.entereza ?? Infinity);
  if (e.entereza !== undefined) e.entereza -= real;
  e.vida -= real;
  if (!eco && real > 0 && e.cadena?.hasta > estado.tiempo) compartir(estado, e, real, eventos, fuente, { botin, gemas }); // lo que cae por el eco también deja lo suyo
  if (!jefe && e.vida < e.vidaMax * Math.max(remata, bono(estado, 'remate'))) e.vida = 0;
  if (fuente) {
    ganarExperiencia(estado, fuente, real, eventos);
    guardarRencor(estado, e, fuente);
  }
  if (e.vida <= 0 && e.tipo === 'eterna') return rendir(estado, e, eventos); // a ella no se la mata
  if (e.vida <= 0) {
    estado.bajas++;
    if (bono(estado, 'cosecha') && azar(estado) < bono(estado, 'cosecha')) estado.recursos.cristal++;
    if (gemas && azar(estado) < gemas) estado.recursos.cristal++;
    estado.recursos.madera += botin;
    estado.recursos.piedra += botin;
    eventos.push({ tipo: 'muerte', que: e.tipo, x: e.x, y: e.y });
    if (ENEMIGOS[e.tipo].espinas) soltarEspinas(estado, e, eventos);
    alMorir(estado, e, fuente, danio - real, eventos);
  }
}

/** Los atributos de una torre en este momento: con lo que le suman las que tiene cerca. */
export function enPelea(estado, c, refuerzos = auras(estado).refuerzos) {
  const propios = atributos(c);
  const b = refuerzos.get(c.id);
  return { ...propios, danio: propios.danio * (1 + (b?.danio ?? 0)), cadencia: propios.cadencia * (1 + (b?.cadencia ?? 0)) };
}

const reforzados = new WeakMap(); // refuerzo de una torre -> sus atributos ya sumados
/** Lo mismo que `enPelea`, sin volver a sumar mientras nada cambie: para quien pregunta en cada paso y no los modifica. */
export function enPeleaFijo(estado, c, refuerzos) {
  const propios = atributos(c);
  const b = refuerzos.get(c.id);
  if (!b) return propios;
  let r = reforzados.get(b);
  if (r?.propios !== propios) reforzados.set(b, r = { propios, a: enPelea(estado, c, refuerzos) });
  return r.a;
}

function hayAlguienCerca(estado, c, zonas) {
  const { alcance } = atributos(c);
  if (!puedeHaber(zonas, c.x, c.y, alcance)) return false;
  const r = alcance * alcance;
  for (const e of estado.enemigos) {
    const dx = e.x - c.x;
    const dy = e.y - c.y;
    if (dx * dx + dy * dy <= r && e.vida > 0 && !e.dormida) return true;
  }
  return false;
}

/** Dispara todo lo que tenga cadencia: torres y también alguna mina armada. */
export function pasoTorres(estado, dt, eventos) {
  const { refuerzos } = auras(estado);
  const zonas = zonasOcupadas(estado.enemigos);
  for (const c of estado.construcciones) {
    const tipo = CONSTRUCCIONES[c.tipo];
    if (!tipo.cadencia || tipo.guardia || c.obra) continue; // el cuartel no dispara: pelean sus guerreros (soldados.js)
    c.recarga -= dt;
    if (c.recarga > 1e-9) continue;
    if (!tipo.reserva && !tipo.cargador && !hayAlguienCerca(estado, c, zonas)) { c.recarga = 0; continue; } // la mayoría de las torres casi nunca tiene a quién tirarle: que no cueste nada
    const a = enPelea(estado, c, refuerzos);
    if (tipo.reserva) {
      sembrar(estado, c, a, eventos);
      continue;
    }
    const blancos = elegirBlancos(estado, c, a, tipo);
    if (!blancos.length) {
      if (a.cargador) c.guardados = Math.min(a.cargador, (c.guardados ?? 0) + dt * a.cadencia); // la repetidora carga mientras espera
      c.recarga = 0;
      continue;
    }
    if (a.acelera || a.enfoque) seguirRacha(estado, c, a, blancos[0]);
    alCargar(estado, c, a);
    c.recarga += 1 / a.cadencia;
    if (c.guardados >= 1) { // y cuando llega alguien suelta lo guardado, uno detrás del otro
      c.guardados -= 1;
      c.recarga = RAFAGA;
    }
    c.tiros = (c.tiros ?? 0) + 1; // para saber si se la puede vender como nueva
    const modo = tipo.disparo ?? c.tipo;
    for (const e of blancos) {
      const evento = { tipo: 'disparo', que: modo, id: c.id, x: c.x, y: c.y, ax: e.x, ay: e.y, radio: a.radio, fuego: Boolean(a.quema), vuela: ENEMIGOS[e.tipo].vuela };
      eventos.push(evento);
      const donde = punto(e);
      Object.assign(evento, DISPAROS[modo](estado, c, a, e, eventos));
      if (e === blancos[0]) alTirar(estado, c, a, donde, eventos, evento.puntos);
    }
  }
}

// A quién le apunta primero: gana el número más chico.
const PREFIERE = {
  fuerte: () => (e) => -e.vida,
  debil: () => (e) => e.vida / e.vidaMax,
  lejano: (estado, c) => (e) => -((e.x - c.x) ** 2 + (e.y - c.y) ** 2),
  mismo: (estado, c) => (e) => (e.id === c.racha?.id ? 0 : 1),
  sinMarca: (estado) => (e) => (e.marcaHasta > estado.tiempo ? 1e9 : 0) - e.vida,
  rapido: (estado) => (e) => (e.aturdidoHasta > estado.tiempo ? 100 : 0) - (ENEMIGOS[e.tipo].vuela ? 50 : 0) - ENEMIGOS[e.tipo].velocidad, // primero lo que vuela; al que ya está en el suelo, último
  blindado: () => (e) => -Math.max(0, (ENEMIGOS[e.tipo].blindaje ?? 0) - (e.mella ?? 0)),
  sinCadena: (estado) => (e) => (ENEMIGOS[e.tipo].jefe ? 2 : 0) + (e.cadena?.hasta > estado.tiempo ? 1 : 0),
};

/** Tirar seguido suma: al molinete le acelera la cadencia; al espejo, que además pide el mismo blanco, le sube el daño. */
function seguirRacha(estado, c, a, blanco) {
  const sigue = c.racha && estado.tiempo - c.racha.en < Math.max(CORTA_RACHA, 1.5 / a.cadencia) && (!a.enfoque || c.racha.id === blanco.id);
  c.racha = { id: blanco.id, n: sigue ? c.racha.n + 1 : 0, en: estado.tiempo };
  if (a.acelera) a.cadencia *= 1 + Math.min(TOPE_ACELERA, c.racha.n * a.acelera);
  if (a.enfoque) a.danio *= 1 + Math.min(TOPE_ENFOQUE, c.racha.n * a.enfoque);
}

function elegirBlancos(estado, c, a, tipo) {
  // En Oleadas urge lo más cercano al Núcleo; en Expansión, lo más cercano a la torre.
  const n = estado.modo === 'expansion' ? c : estado.nucleo;
  const alcance = a.alcance * (iluminada(estado, c.x, c.y) ? 1 : EXPANSION.oscuridad.alcance);
  const preferido = PREFIERE[a.enfoque ? 'mismo' : tipo.prefiere]?.(estado, c);
  const lejania = (e) => (e.x - n.x) ** 2 + (e.y - n.y) ** 2;
  const orden = preferido ? (p, q) => preferido(p) - preferido(q) || lejania(p) - lejania(q) : (p, q) => lejania(p) - lejania(q);
  return estado.enemigos
    .filter((e) => e.vida > 0 && !e.dormida && cerca(e, c, alcance) && !(a.alcanceMin && cerca(e, c, a.alcanceMin)))
    .sort(orden)
    .slice(0, a.blancos);
}

/** Una herida más, hasta el tope, y todas vuelven a durar lo mismo. */
export function sangrar(estado, e, a, c) {
  const sigue = e.sangre?.hasta > estado.tiempo;
  e.sangre = { n: Math.min(TOPE_HERIDAS + (a.heridas ?? 0), (sigue ? e.sangre.n : 0) + 1), danio: Math.max(a.sangra, sigue ? e.sangre.danio : 0), hasta: estado.tiempo + DURA_SANGRE, fuente: c };
}

function envenenar(estado, e, a, c) {
  e.veneno = { danio: a.veneno, hasta: estado.tiempo + DURA_VENENO, fuente: c };
}

/** El fuego sobre el ácido: prende al mojado y a los que tenga pegados. No sigue pasando de uno a otro. */
function prender(estado, c, x, eventos) {
  const { danio, dura, radio } = COMBINACIONES.arde;
  x.acidoHasta = 0;
  for (const o of estado.enemigos) if (o.vida > 0 && !o.dormida && cerca(o, x, radio)) o.arde = { danio: danio * fuerzaDe(c), hasta: estado.tiempo + dura, fuente: c };
  eventos.push({ tipo: 'comboArde', x: x.x, y: x.y });
}

/** El cañón sobre lo congelado: lo rompe y los pedazos lastiman a los de al lado. */
function romperHielo(estado, c, a, x, eventos) {
  const { suma, alrededor, radio } = COMBINACIONES.estallido;
  x.congeladoHasta = 0;
  const opciones = { fuente: c, ignoraBlindaje: true };
  daniarEnemigo(estado, x, a.danio * suma, eventos, opciones);
  for (const o of estado.enemigos) if (o !== x && cerca(o, x, radio)) daniarEnemigo(estado, o, a.danio * alrededor, eventos, opciones);
  eventos.push({ tipo: 'comboHielo', x: x.x, y: x.y });
}

/** Cuánto más fuerte que recién hecha pega una torre: lo que suma por nivel y mejoras. */
export const fuerzaDe = (c) => atributos(c).danio / CONSTRUCCIONES[c.tipo].danio;

/** Un golpe de torre con todo lo que trae: frío, marca, veneno, aturdir, empujar, chupar vida, y lo que gana si su pareja lo preparó. */
export function alcanzar(estado, c, a, x, danio, eventos) {
  const pareja = REMATA[c.tipo];
  const listo = pareja && x.vida > 0 && x.preparado?.[pareja.id] > estado.tiempo ? pareja : null;
  if (a.freno) {
    const vigente = x.frenadoHasta > estado.tiempo;
    x.frenado = Math.min(FRENO_MAX, Math.max(vigente ? x.frenado : 0, a.freno));
    x.fragil = Math.max(vigente ? x.fragil : 0, a.fragil ?? 0);
    x.frenadoHasta = Math.max(x.frenadoHasta, estado.tiempo + (a.frenoDura || 1.5));
  }
  if (a.congela && azar(estado) < a.congela) {
    const dura = 1 + (a.congelaDura ?? 0);
    if (aturdir(estado, x, dura)) x.congeladoHasta = estado.tiempo + dura;
  }
  if (a.aturde && !(x.sordoHasta > estado.tiempo)) {
    aturdir(estado, x, Math.max(a.aturde, listo?.aturde ?? 0)); // si su pareja lo preparó, vale el quieto más largo de los dos: aplicados uno detrás del otro, el segundo no entraba
    if (a.sordera) x.sordoHasta = estado.tiempo + a.sordera;
  }
  if (a.mella) x.mella = Math.min(ENEMIGOS[x.tipo].blindaje ?? 0, (x.mella ?? 0) + a.mella);
  if (a.lejania) danio *= 1 + a.lejania * distancia(x, c);
  if (a.veloz && (ENEMIGOS[x.tipo].vuela || ENEMIGOS[x.tipo].velocidad >= VELOZ)) danio *= 1 + a.veloz;
  const opciones = { fuente: c, ignoraBlindaje: a.rompe || listo?.rompe, remata: a.remata + (listo?.remata ?? 0), botin: a.botin, gemas: a.gemas, contraJefes: a.contraJefes };
  if (c.tipo === 'flechas' && x.aturdidoHasta > estado.tiempo) danio *= 1 + COMBINACIONES.blancoFacil.suma;
  if (listo) danio *= 1 + (listo.suma ?? 0);
  recordar(estado, c, a, x);
  const critico = a.critico && azar(estado) < a.critico;
  const antes = x.vida;
  daniarEnemigo(estado, x, danio * (critico ? 3 : 1), eventos, opciones);
  if (a.metralla) daniarEnemigo(estado, x, danio * a.metralla, eventos, opciones);
  if (a.drena) alimentar(estado, c, (antes - Math.max(0, x.vida)) * a.drena * (1 + (listo?.drena ?? 0)));
  if (listo) rematar(estado, c, x, listo, eventos);
  preparar(estado, x, c.tipo);
  if (a.veneno) envenenar(estado, x, a, c);
  if (a.sangra && x.vida > 0) sangrar(estado, x, a, c);
  if (a.revienta && antes > 0 && x.vida <= 0) {
    for (const o of estado.enemigos) if (o !== x && cerca(o, x, RADIO_REVIENTA)) daniarEnemigo(estado, o, a.danio * a.revienta, eventos, { fuente: c });
    eventos.push({ tipo: 'explosion', x: x.x, y: x.y, radio: RADIO_REVIENTA * 0.7 });
  }
  if (c.tipo === 'alambique') x.acidoHasta = estado.tiempo + COMBINACIONES.arde.moja;
  if (c.tipo === 'brasero' && x.acidoHasta > estado.tiempo) prender(estado, c, x, eventos);
  if (a.marca) marcar(estado, x, a.marca, a.marcaDura || 2);
  alPegar(estado, c, a, x);
  if (a.empuje) desplazar(estado, x, c, a.empuje);
  if (a.atrae) desplazar(estado, x, c, -Math.min(a.atrae, distancia(x, c) - 1));
}

/** Lo que le pasa, además del golpe, al que la pareja había preparado. */
function rematar(estado, c, x, pareja, eventos) {
  if (pareja.arde && x.vida > 0) x.arde = { danio: pareja.arde.danio * fuerzaDe(c), hasta: estado.tiempo + pareja.arde.dura, fuente: c };
  if (pareja.aturde && estado.tiempo > (x.aturdidoHasta ?? 0) + DESCANSA_ATURDIDO) aturdir(estado, x, pareja.aturde);
  if (estado.tiempo < (x.avisoPareja ?? 0)) return;
  x.avisoPareja = estado.tiempo + AVISA_PAREJA;
  eventos.push({ tipo: 'pareja', que: pareja.id, x: x.x, y: x.y });
}

/** Marcado: todos le hacen más daño. Queda la marca más fuerte y la que más dura. */
export function marcar(estado, e, cuanto, dura) {
  const vigente = e.marcaHasta > estado.tiempo;
  e.marca = Math.max(vigente ? e.marca : 0, cuanto);
  e.marcaHasta = Math.max(vigente ? e.marcaHasta : 0, estado.tiempo + dura);
}

/** Corre a un enemigo en línea recta desde `c` (negativo: lo acerca) hasta donde haya lugar. Los jefes no se mueven. */
export function desplazar(estado, e, c, cuanto) {
  if (ENEMIGOS[e.tipo].jefe || e.vida <= 0 || e.firmeHasta > estado.tiempo) return;
  e.firmeHasta = estado.tiempo + FIRME;
  const largo = distancia(e, c) || 1;
  const paso = Math.sign(cuanto) * 0.2;
  const [dx, dy] = [((e.x - c.x) / largo) * paso, ((e.y - c.y) / largo) * paso];
  for (let falta = Math.abs(cuanto); falta > 0; falta -= 0.2) {
    const [x, y] = [Math.round(e.x + dx), Math.round(e.y + dy)];
    if (bloqueada(estado, x, y) || construccionEn(estado, x, y)) return;
    e.x += dx;
    e.y += dy;
  }
}

/** La zarza se cura; lo que le sobra va a la vecina más lastimada. */
function alimentar(estado, c, cuanto) {
  const faltaA = (o) => atributos(o).vidaMax - o.vida;
  const propia = Math.min(cuanto, faltaA(c));
  c.vida += propia;
  if (cuanto - propia < 0.01) return;
  const vecina = estado.construcciones.filter((o) => cerca(o, c, RADIO_ZARZA)).sort((p, q) => faltaA(q) - faltaA(p))[0];
  vecina.vida += Math.min(cuanto - propia, faltaA(vecina));
}

function estallar(estado, c, a, centro, danio, eventos) {
  for (const x of estado.enemigos) if (cerca(x, centro, a.radio)) alcanzar(estado, c, a, x, danio, eventos);
}

const punto = ({ x, y }) => ({ x, y });
const enUno = (estado, c, a, e, eventos) => alcanzar(estado, c, a, e, a.danio, eventos);
const enGrupo = (estado, c, a, e, eventos) => estallar(estado, c, a, punto(e), a.danio, eventos);
const enUnoOGrupo = (...todo) => (todo[2].radio ? enGrupo : enUno)(...todo);
/** A todos los que tenga alrededor. */
function enRonda(estado, c, a, e, eventos) {
  for (const x of estado.enemigos) if (cerca(x, c, a.alcance)) alcanzar(estado, c, a, x, a.danio, eventos);
  return { radio: a.alcance };
}

// Lo que devuelven se suma al evento del disparo, para dibujarlo.
/** Al blanco y, si atraviesa, a los que tenga pegados. */
function ensartar(estado, c, a, e, eventos) {
  const otros = a.perfora ? estado.enemigos.filter((o) => o !== e && o.vida > 0 && cerca(o, e, RADIO_PERFORAR)).slice(0, a.perfora) : [];
  for (const x of [e, ...otros]) alcanzar(estado, c, a, x, a.danio, eventos);
}
const desvio = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

const DISPAROS = {
  flechas: ensartar, virote: ensartar, dardo: ensartar,
  bolas: enUnoOGrupo, mazo: enUnoOGrupo,

  // El trabuco: a todos los que estén dentro del abanico que apunta al blanco. Cuanto más cerca, más pega.
  perdigones(estado, c, a, e, eventos) {
    const angulo = Math.atan2(e.y - c.y, e.x - c.x);
    for (const x of estado.enemigos) {
      const d = distancia(x, c);
      if (d <= a.alcance && (x === e || desvio(Math.atan2(x.y - c.y, x.x - c.x), angulo) <= a.cono)) alcanzar(estado, c, a, x, a.danio * (1 + a.cerca * (1 - d / a.alcance)), eventos);
    }
    return { cono: a.cono, largo: a.alcance };
  },

  // Los grilletes: todos los de una misma tanda quedan en la misma cadena. A los jefes no hay cadena que los ate.
  cadena(estado, c, a, e, eventos) {
    alcanzar(estado, c, a, e, a.danio, eventos);
    if (e.vida > 0 && !ENEMIGOS[e.tipo].jefe) e.cadena = { id: `${c.id}-${c.tiros}`, parte: a.comparte, hasta: estado.tiempo + a.cadenaDura };
  },
  bala: enUno, cuervo: enUno, arpon: enUno, haz: enUno, drena: enUno,
  esporas: enGrupo,

  canon(estado, c, a, e, eventos) {
    const centro = punto(e);
    const helados = c.tipo === 'canon' ? estado.enemigos.filter((x) => x.vida > 0 && x.congeladoHasta > estado.tiempo && cerca(x, centro, a.radio)).slice(0, COMBINACIONES.estallido.maximo) : [];
    estallar(estado, c, a, centro, a.danio, eventos);
    for (const x of helados) romperHielo(estado, c, a, x, eventos);
    // Las bombas chicas salen despedidas para todos lados: en cada tiro cambia hacia dónde, hasta dónde, cuándo revientan y qué tan grandes se ven.
    const giro = a.racimo ? azar(estado) * Math.PI * 2 : 0;
    for (let i = 0; i < (a.racimo ?? 0); i++) {
      const angulo = giro + ((i + (azar(estado) - 0.5) * 0.9) / a.racimo) * Math.PI * 2;
      const lejos = a.radio * (0.55 + azar(estado) * 0.9);
      const p = { x: centro.x + Math.cos(angulo) * lejos, y: centro.y + Math.sin(angulo) * lejos };
      estallar(estado, c, a, p, a.danio / 2, eventos);
      eventos.push({ tipo: 'explosion', x: p.x, y: p.y, radio: a.radio * (0.45 + azar(estado) * 0.35), desde: centro, torre: punto(c), demora: azar(estado) * 0.28 });
    }
  },
  hielo: enUnoOGrupo, pocion: enUnoOGrupo, filo: enUnoOGrupo, marca: enUnoOGrupo,
  fuego: enRonda, tajo: enRonda, viento: enRonda, campana: enRonda,

  // El rayo salta al enemigo más a mano, perdiendo fuerza en cada salto.
  rayo(estado, c, a, e, eventos) {
    const tocados = [e];
    let danio = a.danio;
    alcanzar(estado, c, a, e, danio, eventos);
    for (let i = 0; i < a.saltos; i++) {
      const otro = estado.enemigos.find((o) => o.vida > 0 && !tocados.includes(o) && cerca(o, tocados.at(-1), RADIO_SALTO));
      if (!otro) break;
      danio *= PIERDE_POR_SALTO;
      alcanzar(estado, c, a, otro, danio, eventos);
      tocados.push(otro);
    }
    return { puntos: tocados.map(punto) };
  },

  // La piedra pica y sigue de largo en la misma dirección.
  rebote(estado, c, a, e, eventos) {
    const largo = distancia(e, c) || 1;
    const salto = a.radio * 1.4;
    const puntos = Array.from({ length: a.rebotes + 1 }, (_, i) => ({ x: e.x + ((e.x - c.x) / largo) * salto * i, y: e.y + ((e.y - c.y) / largo) * salto * i }));
    puntos.forEach((p, i) => estallar(estado, c, a, p, a.danio * PIERDE_POR_SALTO ** i, eventos));
    return { puntos };
  },

  cohetes(estado, c, a, e, eventos) {
    const centro = punto(e);
    const cercanos = estado.enemigos.filter((x) => cerca(x, centro, REPARTO_COHETES)).map(punto);
    const puntos = Array.from({ length: a.cohetes }, (_, i) => cercanos[i % cercanos.length]);
    puntos.forEach((p, i) => {
      const gordo = a.gordo && i === puntos.length - 1; // el de la mutación
      estallar(estado, c, gordo ? { ...a, radio: a.radio * 1.8 } : a, p, a.danio * (gordo ? a.gordo : 1), eventos);
      if (gordo) eventos.push({ tipo: 'explosion', x: p.x, y: p.y, radio: a.radio * 1.8 });
    });
    return { puntos };
  },

  // A todos los que estén sobre la línea, hasta el final del alcance.
  prisma(estado, c, a, e, eventos) {
    const angulo = Math.atan2(e.y - c.y, e.x - c.x);
    const ancho = ANCHO_PRISMA + (a.ancho ?? 0);
    const rayos = a.abanico ?? 0;
    const puntas = [];
    for (let i = -rayos; i <= rayos; i++) {
      const [ux, uy] = [Math.cos(angulo + i * APERTURA), Math.sin(angulo + i * APERTURA)];
      for (const x of estado.enemigos) {
        const [dx, dy] = [x.x - c.x, x.y - c.y];
        const avance = dx * ux + dy * uy;
        if (avance > 0 && avance <= a.alcance && Math.abs(dx * uy - dy * ux) <= ancho) alcanzar(estado, c, a, x, i ? a.danio / 2 : a.enfoque && x !== e ? a.danio / 3 : a.danio, eventos); // concentrado, a los que solo cruza les hace un tercio
      }
      puntas.push({ x: c.x + ux * a.alcance, y: c.y + uy * a.alcance });
    }
    const [medio] = puntas.splice(rayos, 1);
    return { ax: medio.x, ay: medio.y, costados: puntas };
  },

  brea(estado, c, a, e) {
    estado.suelo.push({ que: 'brea', x: e.x, y: e.y, de: c.id, radio: a.radio, danio: a.danio, freno: a.freno, marca: a.marca, hasta: estado.tiempo + a.dura });
  },
};

const sirveParaMina = (estado, x, y) => dentro(estado, x, y) && !bloqueada(estado, x, y) && !construccionEn(estado, x, y) && !yacimientoEn(estado, x, y) && !estado.suelo.some((s) => s.que === 'mina' && s.x === x && s.y === y);
/** Las casillas libres alrededor de (x, y) donde esa torre puede enterrar. */
export function lugaresDeMina(estado, c, x, y) {
  const r = CONSTRUCCIONES[c.tipo].siembra;
  const entero = Math.floor(r);
  const lista = [];
  for (let cy = y - entero; cy <= y + r; cy++) for (let cx = x - entero; cx <= x + r; cx++) if (distancia({ x: cx, y: cy }, { x, y }) <= r && sirveParaMina(estado, cx, cy)) lista.push({ x: cx, y: cy });
  return lista;
}
/** Entierra donde se le marcó (`c.reunion`, soldados.js). Las que quedaron en otro lado las va mudando de a una: mientras tanto siguen sirviendo. */
function sembrarAhi(estado, c, a, suyas, eventos) {
  const centro = c.reunion;
  const afuera = suyas.find((s) => distancia(s, centro) > CONSTRUCCIONES[c.tipo].siembra);
  if (suyas.length >= a.reserva && !afuera) return;
  const lugares = lugaresDeMina(estado, c, centro.x, centro.y);
  if (!lugares.length) { c.recarga = 1; return; }
  if (suyas.length >= a.reserva) estado.suelo = estado.suelo.filter((s) => s !== afuera);
  const { x, y } = lugares[Math.floor(azar(estado) * lugares.length)];
  enterrar(estado, c, a, x, y, eventos);
}
function enterrar(estado, c, a, x, y, eventos) {
  c.recarga = 1 / a.cadencia;
  estado.suelo.push({ que: 'mina', x, y, de: c.id, hasta: estado.tiempo + DURA_MINA });
  c.tiros = (c.tiros ?? 0) + 1;
  eventos.push({ tipo: 'disparo', que: 'siembra', id: c.id, x: c.x, y: c.y, ax: x, ay: y });
}

/** Entierra una mina en una casilla libre de su alcance, mientras le queden. No hace falta que haya enemigos. */
function sembrar(estado, c, a, eventos) {
  c.recarga = 0;
  const suyas = estado.suelo.filter((s) => s.que === 'mina' && s.de === c.id);
  if (c.reunion) return sembrarAhi(estado, c, a, suyas, eventos);
  if (suyas.length >= a.reserva) return;
  const [angulo, r] = [azar(estado) * Math.PI * 2, 1 + azar(estado) * (a.alcance - 1)];
  const [x, y] = [Math.round(c.x + Math.cos(angulo) * r), Math.round(c.y + Math.sin(angulo) * r)];
  if (!sirveParaMina(estado, x, y)) {
    c.recarga = 0.3; // prueba en otro lado enseguida
    return;
  }
  enterrar(estado, c, a, x, y, eventos);
}

/** Charcos que frenan o queman y minas que esperan una pisada. */
export function pasoSuelo(estado, dt, eventos) {
  if (!estado.suelo.length) return;
  for (const s of estado.suelo) {
    const c = porId(estado, s.de);
    if (!c) s.hasta = 0; // sin su torre, no queda nada
    else if (s.que !== 'mina') { // un charco: brea, o lo que dejan algunas mutaciones (rarezas.js)
      for (const e of estado.enemigos) {
        if (ENEMIGOS[e.tipo].vuela || !cerca(e, s, s.radio)) continue;
        e.frenado = Math.min(FRENO_MAX, Math.max(e.frenadoHasta > estado.tiempo ? e.frenado : 0, s.freno));
        e.frenadoHasta = Math.max(e.frenadoHasta, estado.tiempo + 0.3);
        if (s.marca) marcar(estado, e, s.marca, 0.3);
        if (s.que === 'brea') preparar(estado, e, c.tipo);
        if (s.danio) daniarEnemigo(estado, e, s.danio * dt, eventos, { fuente: c });
      }
    } else if (estado.enemigos.some((e) => e.vida > 0 && !ENEMIGOS[e.tipo].vuela && cerca(e, s, PISA_MINA))) {
      const a = atributos(c);
      if (!(a.gemela && azar(estado) < a.gemela)) s.hasta = 0;
      eventos.push({ tipo: 'explosion', x: s.x, y: s.y, radio: a.radio });
      estallar(estado, c, a, s, a.danio, eventos);
    }
  }
  estado.suelo = estado.suelo.filter((s) => s.hasta > estado.tiempo);
}

/** Devuelve si le hizo efecto. Mientras está aturdido, uno más largo lo estira contando desde que empezó; después aguanta un rato sin que lo vuelvan a clavar. */
export function aturdir(estado, e, segundos) {
  if (ENEMIGOS[e.tipo].jefe) return false;
  const sigue = e.aturdidoHasta > estado.tiempo;
  if (!sigue && estado.tiempo < (e.despiertaHasta ?? 0)) return false;
  if (!sigue) e.aturdidoDesde = estado.tiempo;
  const hasta = (e.aturdidoDesde ?? estado.tiempo) + segundos;
  if (sigue && hasta <= e.aturdidoHasta) return false;
  e.quietoHasta = Math.max(e.quietoHasta, hasta);
  e.aturdidoHasta = hasta;
  e.despiertaHasta = hasta + (e.marea ? PIEDRA.marea.firme : FIRME_ATURDIDO);
  return true;
}

export function pasoVeneno(estado, dt, eventos) {
  for (const e of estado.enemigos) {
    if (e.sangre) {
      daniarEnemigo(estado, e, e.sangre.n * e.sangre.danio * dt, eventos, { fuente: e.sangre.fuente, ignoraBlindaje: true });
      if (e.sangre.hasta <= estado.tiempo) e.sangre = null;
    }
    if (e.arde) {
      daniarEnemigo(estado, e, e.arde.danio * dt, eventos, { fuente: e.arde.fuente, ignoraBlindaje: true });
      if (e.arde.hasta <= estado.tiempo) e.arde = null;
    }
    if (!e.veneno) continue;
    daniarEnemigo(estado, e, e.veneno.danio * dt, eventos, { fuente: e.veneno.fuente, ignoraBlindaje: true });
    if (e.veneno.hasta <= estado.tiempo) e.veneno = null;
  }
}
