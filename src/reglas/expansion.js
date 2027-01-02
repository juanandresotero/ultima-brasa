import { AVIVAR, CONSTRUCCIONES, EXPANSION as X, HEROE, RELATOS, RELATOS_CARCEL } from '../datos.js';
import { bono } from './arbol.js';
import { azar, entero } from './azar.js';
import { agregarConstruccion, bloqueada, construccionEn, distancia, meteoritoEn, yacimientoEn } from './estado.js';
import { abrirPuerta, tramoAbierto } from './camino.js';
import { pozoVencido } from './pozos.js';
import { faltanChispas, sinDragon } from './cueva.js';
import { ganarExperiencia } from './experiencia.js';
import { abrirTorres } from './desbloqueo.js';
import { aprenderPoder, crearPieza, darPieza, entregarPieza, vivo } from './heroe.js';
import { fuentesDeLuz, iluminada, luces as conRadio, radioLuz, iluminar } from './luz.js';
import { repartirGuardianes } from './guardianes.js';
import { lejania, nivelEn, sortear } from './mundo.js';
import { crearEnemigo, multitud } from './oleadas.js';

const F = X.filtraciones;
const M = X.meteoritos;
const REVISION = 5; // segundos entre revisiones de qué zonas volvieron a la oscuridad

/** Al principio la oscuridad no sabe que hay alguien: nadie ataca, nada se despierta y no cae nada del cielo. La primera torre pone a correr el tiempo que queda (`calmaHasta`) y el primer farol la corta ahí mismo. Devuelve si sigue la calma. */
function enCalma(estado, eventos) {
  if (!estado.calma) return false;
  const farol = estado.construcciones.find((c) => CONSTRUCCIONES[c.tipo].familia === 'farol');
  if (estado.calmaHasta === undefined && estado.construcciones.some((c) => CONSTRUCCIONES[c.tipo].torre)) {
    estado.calmaHasta = estado.tiempo + X.calma.torre;
    if (!farol) eventos.push({ tipo: 'cuentaCalma' });
  }
  escuchar(estado, eventos);
  const seAcabo = estado.tiempo >= estado.calmaHasta;
  if (estado.heroe?.cautivo && !farol && !seAcabo) return true;
  estado.calma = false;
  if (!farol && !seAcabo) return false; // un mundo sin héroe por encontrar sigue con sus propios relojes
  estado.luzRevisada = null;
  if (estado.proximoSuelto !== Infinity) estado.proximoSuelto = estado.tiempo + (farol ? X.calma.farol : 0); // Infinity: no salen nunca
  estado.proximoMeteorito = Math.max(estado.proximoMeteorito, estado.tiempo + M.min);
  estado.aviva?.hordas?.forEach((h, i) => { h.en = estado.tiempo + AVIVAR.horda.demora * (i + 1); }); // las que quedaron esperando salen de a una
  eventos.push({ tipo: 'provocada', porFarol: Boolean(farol), x: (farol ?? estado.nucleo).x, y: (farol ?? estado.nucleo).y });
  return false;
}

/** Con la calma no alcanza con no poner torres: el ruido de las minas también los trae. */
function escuchar(estado, eventos) {
  const { avisa, oyen, llegan } = X.calma.ruido;
  const nivel = estado.ruido >= oyen ? 2 : estado.ruido >= avisa ? 1 : 0;
  if (nivel <= (estado.oido ?? 0)) return;
  estado.oido = nivel;
  if (nivel === 2) estado.calmaHasta = Math.min(estado.calmaHasta ?? Infinity, estado.tiempo + llegan);
  eventos.push({ tipo: 'ruido', nivel });
}

/** De 0 a 1, cuánto ruido llevan hecho las minas mientras nadie sabe que estás. */
export const ruidoHecho = (estado) => Math.min(1, (estado.ruido ?? 0) / X.calma.ruido.oyen);

/** Los segundos que quedan de calma, o undefined si todavía no corren o ya se terminó. */
export const faltaDeCalma = (estado) => (estado.calma && estado.calmaHasta !== undefined ? Math.max(0, Math.ceil(estado.calmaHasta - estado.tiempo)) : undefined);

export function pasoExpansion(estado, eventos) {
  if (enCalma(estado, eventos)) {
    if (estado.luzRevisada !== estado.versionLuz) { estado.luzRevisada = estado.versionLuz; descubrir(estado, eventos); }
    return;
  }
  // Encender algo (un hallazgo, una hoguera) puede iluminar más: se revisa recién en el paso siguiente.
  if (estado.luzRevisada !== estado.versionLuz) {
    estado.luzRevisada = estado.versionLuz;
    despertarNidos(estado, eventos);
    descubrir(estado, eventos);
    estado.acechan = cuantos(acechando(estado));
  }
  encenderHogueras(estado, eventos);
  if (estado.tiempo >= estado.proximoSuelto) {
    estado.proximoSuelto = estado.tiempo + filtrar(estado, eventos) * (0.5 + azar(estado));
  }
  if (estado.tiempo >= estado.proximoMeteorito) {
    estado.proximoMeteorito = estado.tiempo + (M.min + azar(estado) * (M.max - M.min)) * (1 - bono(estado, 'cielo'));
    const m = caerMeteorito(estado, eventos);
    if (m) golpear(estado, m);
  }
  if (estado.tiempo >= estado.proximaRevision) {
    estado.proximaRevision = estado.tiempo + REVISION;
    volverNidos(estado, eventos);
  }
}

/** ¿Alguna luz llega hasta ese punto, con `extra` casillas de margen? */
const alcanzado = (luces, { x, y }, extra) => { for (const c of luces) if ((c.x - x) ** 2 + (c.y - y) ** 2 <= (c.radio + extra) ** 2) return true; return false; };
/** Lo mismo, contando también la luz que lleva el héroe. */
function visto(estado, luces, punto, extra) {
  const h = vivo(estado);
  return alcanzado(luces, punto, extra) || Boolean(h && distancia(h, punto) <= h.luz + extra);
}

function despertarNidos(estado, eventos) {
  const luces = conRadio(estado);
  for (const nido of estado.nidos) {
    if (nido.despierto || (nido.tramo && nido.tramo > tramoAbierto(estado)) || !visto(estado, luces, nido, X.nidos.avisa)) continue;
    nido.despierto = true;
    nido.oscuroDesde = null;
    // En las hogueras, el lugar del guardián lo ocupa quien la cuidaba; si son varios, se reparten alrededor.
    const h = estado.hogueras.find((o) => o.nido === nido.id);
    const guardianes = h && repartirGuardianes(estado, h).map((tipo, i) => ({ ...(nido.miembros[i] ?? nido.miembros[0]), tipo }));
    const salen = [...(guardianes ?? []), ...(guardianes ? nido.miembros.slice(1) : nido.miembros), ...refuerzos(estado, nido)];
    for (const m of salen) {
      const e = crearEnemigo(estado, m.tipo, m.x, m.y, nivelEn(estado, m.x, m.y));
      e.nido = nido.id;
      e.quietoHasta = estado.tiempo + X.nidos.espera;
    }
    eventos.push({ tipo: 'despertar', x: nido.x, y: nido.y, cantidad: salen.length, jefe: nido.miembros[0]?.tipo === 'jefe', guardianes: h?.vencida || h?.encendidaEn !== undefined ? undefined : h?.guardianes });
  }
}

/** Los que se suman al nido según la dificultad: repiten a los que ya viven ahí, menos al guardián. */
function refuerzos(estado, { miembros }) {
  const comunes = miembros.filter((m) => m.tipo !== 'jefe');
  const mas = Math.round(comunes.length * (multitud(estado) - 1));
  return Array.from({ length: mas }, () => comunes[entero(estado, 0, comunes.length - 1)]);
}

// Un nido vencido que queda a oscuras un rato vuelve a llenarse: lo que no defendés, lo perdés.
function volverNidos(estado, eventos) {
  if (bono(estado, 'paz') || estado.amanecio) return;
  const luces = conRadio(estado);
  const peleando = new Set(estado.enemigos.map((e) => e.nido));
  let volvio = false;
  for (const nido of estado.nidos) {
    if (!nido.despierto) continue;
    if (peleando.has(nido.id) || visto(estado, luces, nido, X.nidos.avisa)) {
      nido.oscuroDesde = null;
      continue;
    }
    nido.oscuroDesde ??= estado.tiempo;
    if (estado.tiempo - nido.oscuroDesde < X.nidos.regreso * (1 + bono(estado, 'suenio'))) continue;
    nido.despierto = false;
    nido.oscuroDesde = null;
    volvio = true;
    eventos.push({ tipo: 'regreso', x: nido.x, y: nido.y, cantidad: nido.miembros.length });
  }
  if (volvio) estado.versionLuz++; // así se vuelve a contar lo que acecha y la pantalla prende los ojos
}

function descubrir(estado, eventos) {
  for (const h of estado.hallazgos) {
    if (h.visto || !iluminada(estado, h.x, h.y)) continue;
    if (estado.amanecio && !(vivo(estado) && distancia(estado.heroe, h) < 6)) continue; // con sol se ve todo: hay que ir hasta ahí
    h.visto = true;
    h.texto = PREMIOS[h.que](estado, h, eventos);
    eventos.push({ tipo: 'hallazgo', que: h.que, x: h.x, y: h.y, texto: h.texto, relato: h.relato, para: h.para });
  }
}

/** Cuánto rinde un botín: más lejos da más, y el árbol puede sumarle. */
const botin = (estado, lugar, base) => Math.round(base * (1 + lejania(estado, lugar.x, lugar.y) / 30) * (1 + bono(estado, 'botin')));

const PREMIOS = {
  ruina(estado, h) {
    const n = botin(estado, h, 40);
    const cristal = Math.round(n / 8);
    estado.recursos.madera += n;
    estado.recursos.piedra += n;
    estado.recursos.cristal += cristal;
    const relatos = estado.episodio === 2 ? RELATOS_CARCEL : RELATOS;
    if (estado.relatos < relatos.length) Object.assign(h, { carta: estado.relatos, sinLeer: true, relato: relatos[estado.relatos++] }); // queda ahí hasta que alguien la lee
    const pieza = azar(estado) < HEROE.piezaEnRuina ? ` y ${darPieza(estado, h)}` : '';
    return `+${n} madera, +${n} piedra, +${cristal} cristal${pieza}`;
  },
  torre(estado, h) {
    const tipo = ['flechas', 'canon', 'cuartel'][entero(estado, 0, 2)];
    agregarConstruccion(estado, tipo, h.x, h.y);
    return `${CONSTRUCCIONES[tipo].nombre}: ahora es tuya`;
  },
  altar(estado, h, eventos) {
    const conocidas = estado.construcciones.filter((c) => CONSTRUCCIONES[c.tipo].torre);
    if (!conocidas.length) {
      estado.recursos.cristal += 25;
      return '+25 cristal';
    }
    const c = conocidas[entero(estado, 0, conocidas.length - 1)];
    h.para = { x: c.x, y: c.y };
    const puntos = botin(estado, h, 300);
    ganarExperiencia(estado, c, puntos, eventos);
    return `+${puntos} de experiencia para: ${CONSTRUCCIONES[c.tipo].nombre}`;
  },
  santuario(estado, h) {
    agregarConstruccion(estado, 'santuario', h.x, h.y);
    return 'Las torres a 4 casillas hacen 30 % más de daño';
  },
};

function encenderHogueras(estado, eventos) {
  for (const [k, h] of estado.hogueras.entries()) {
    if (estado.puertas && k >= tramoAbierto(estado)) continue; // todavía está detrás de una puerta
    const arde = construccionEn(estado, h.x, h.y)?.tipo === 'hoguera';
    if (h.encendida && !arde) { // la apagaron: hay que esperar y despejar
      h.desde = estado.tiempo + X.hogueras.reencender;
      eventos.push({ tipo: 'hogueraApagada', x: h.x, y: h.y });
    }
    h.encendida = arde;
    if (arde || estado.tiempo < h.desde || !iluminada(estado, h.x, h.y)) continue;
    if (!pozoVencido(h)) continue; // en las islas no hay guardián: el pozo se enciende cuando se le acaban las oleadas (pozos.js)
    if (!estado.nidos[h.nido - 1].despierto || estado.enemigos.some((e) => e.nido === h.nido)) continue;
    if (estado.enemigos.some((e) => distancia(e, h) < X.hogueras.despeje)) continue;
    if (faltanChispas(estado, h)) {
      if (!h.pidio) eventos.push({ tipo: 'faltanChispas', x: h.x, y: h.y });
      h.pidio = true;
      continue;
    }
    agregarConstruccion(estado, 'hoguera', h.x, h.y);
    h.encendida = true;
    const nueva = h.encendidaEn === undefined; // si se la apagan y la vuelve a encender, no enseña otra vez
    h.encendidaEn = estado.tiempo;
    const pieza = nueva ? crearPieza(estado, h, { magia: 1 }) : null; // el equipo también se da una sola vez, y nunca es del montón
    eventos.push({ tipo: 'hoguera', x: h.x, y: h.y, bioma: h.bioma, nueva, torres: abrirTorres(estado), pieza: pieza && { ranura: pieza.ranura, grado: pieza.grado, clase: pieza.clase, texto: entregarPieza(estado, pieza) } });
    if (nueva) aprenderPoder(estado, h, eventos);
    if (nueva) abrirPuerta(estado, estado.hogueras.indexOf(h), eventos);
    if (nueva && estado.islas) iluminar(estado); // el puente recién tendido alumbra
  }
  // Con héroe, la historia sigue: se abre el portal (misiones.js).
  if (!estado.heroe && estado.hogueras.every((h) => h.encendida)) {
    estado.fase = 'victoria';
    eventos.push({ tipo: 'fin', fase: 'victoria' });
  }
}

/** Nidos dormidos lo bastante cerca de alguna luz como para mandar bichos. */
function acechando(estado) {
  const luces = conRadio(estado);
  return estado.nidos.filter((n) => !n.despierto && !(n.tramo && n.tramo > tramoAbierto(estado)) && alcanzado(luces, n, F.alcance));
}

const cuantos = (nidos) => nidos.reduce((s, n) => s + n.miembros.length, 0);

/** Se cuela uno de los que acechan, desde cualquier lado. Devuelve cuánto falta para el próximo. Los nidos no se vacían. */
function filtrar(estado, eventos) {
  const nidos = acechando(estado);
  const total = cuantos(nidos);
  estado.acechan = total;
  if (!total) return F.sinNadie;
  let n = azar(estado) * total;
  const nido = nidos.find((o) => (n -= o.miembros.length) <= 0) ?? nidos[0];
  const { x, y } = nido.miembros[entero(estado, 0, nido.miembros.length - 1)];
  crearEnemigo(estado, sortear(estado, F.tipos), x, y, nivelEn(estado, x, y));
  eventos.push({ tipo: 'suelto', x, y });
  const apuro = (estado.piedra?.rota ? F.piedraRota : 1) * sinDragon(estado);
  return (Math.max(F.minimo, F.ritmo / total) / multitud(estado) / apuro) * (1 + bono(estado, 'vigilia'));
}

// La mitad cae dentro de tu luz y la otra mitad afuera, para tentarte a ir a buscarlos.
function caerMeteorito(estado, eventos, cerca = azar(estado) < M.cerca) {
  if (estado.meteoritos.length >= M.maximo) return;
  const luces = fuentesDeLuz(estado);
  for (let intento = 0; intento < 60; intento++) {
    const c = luces[entero(estado, 0, luces.length - 1)];
    const radio = radioLuz(estado, c.tipo);
    const a = azar(estado) * Math.PI * 2;
    const r = cerca ? azar(estado) * radio : radio + 3 + azar(estado) * M.lejos;
    const x = Math.round(c.x + Math.cos(a) * r);
    const y = Math.round(c.y + Math.sin(a) * r);
    if (bloqueada(estado, x, y) || iluminada(estado, x, y) !== cerca || ocupada(estado, x, y)) continue;
    const m = { x, y, premio: sortear(estado, M.premios) };
    estado.meteoritos.push(m);
    eventos.push({ tipo: 'meteorito', x, y, cerca });
    return m;
  }
}

/** Todavía viene por el aire: cuando pega, lastima a los monstruos que estén abajo. */
function golpear(estado, m) {
  m.cae = estado.tiempo + M.golpe.demora;
  (estado.zonas ??= []).push({ que: 'meteorito', x: m.x, y: m.y, radio: M.golpe.radio, desde: estado.tiempo, cae: m.cae, hasta: m.cae, fuerza: 1 + X.peligro.vidaPorNivel * (nivelEn(estado, m.x, m.y) - 1) }); // lejos los monstruos aguantan más: pega en la misma medida
}

/** Los que trae un comienzo: caen dentro de la luz. No traen piedra de meteoro: si no, alcanzaría con empezar partidas para juntarlas. */
export function sembrarMeteoritos(estado, cantidad) {
  for (let i = 0; i < cantidad; i++) { const m = caerMeteorito(estado, [], true); if (m) m.regalado = true; }
}

const ocupada = (estado, x, y) =>
  construccionEn(estado, x, y) || yacimientoEn(estado, x, y) || meteoritoEn(estado, x, y)
  || [...estado.hallazgos, ...estado.hogueras].some((s) => s.x === x && s.y === y);

/** Devuelve { ok, texto, brasas, piedras } o { ok: false, motivo }. Las brasas y las piedras de meteoro las guarda quien llama: no son de la partida. */
export function recogerMeteorito(estado, x, y) {
  const m = estado.modo === 'expansion' && meteoritoEn(estado, x, y);
  if (!m) return { ok: false, motivo: 'Ahí no hay nada para recoger' };
  if (!iluminada(estado, x, y)) return { ok: false, motivo: 'Está a oscuras: acercá la luz para recogerlo' };
  estado.meteoritos = estado.meteoritos.filter((o) => o !== m);
  return { ok: true, x, y, piedras: m.regalado ? 0 : M.piedras, ...CARGAS[m.premio](estado, m) };
}

const CARGAS = {
  materiales(estado, m) {
    const n = botin(estado, m, 120);
    estado.recursos.madera += n;
    estado.recursos.piedra += n;
    return { texto: `+${n} madera, +${n} piedra` };
  },
  hierro(estado, m) {
    const n = botin(estado, m, 50);
    estado.recursos.hierro += n;
    return { texto: `+${n} hierro` };
  },
  cristal(estado, m) {
    const n = botin(estado, m, 25);
    estado.recursos.cristal += n;
    return { texto: `+${n} cristal` };
  },
  pieza: (estado, m) => ({ texto: darPieza(estado, m) }),
  brasas(estado, m) {
    const brasas = botin(estado, m, 12);
    return { texto: `+${brasas} brasas para la tienda`, brasas };
  },
};
