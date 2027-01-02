// La cueva: un mapa aparte y corto al que entra solo el héroe. Tiene su propio estado, con el mismo héroe adentro;
// mientras tanto el mundo de afuera espera. Sin las chispas del dragón, la última hoguera no enciende.
import { CUEVA as C, CUEVAS, ENEMIGOS, EXPANSION } from '../datos.js';
import { juntarPartes, tomarArmador } from './actos.js';
import { atributos } from './atributos.js';
import { cadaCuantos, pasoCrias } from './crias.js';
import { dejarCharco, limpiarPeligros, pasoPeligros, repartirPeligros } from './peligros-cueva.js';
import { colgar, pasoCapullos } from './atrapados.js';
import { azar, entero } from './azar.js';
import { bloqueada, crearMapaVacio, distancia, indice } from './estado.js';
import { lluviaSobre } from './eterna.js';
import { alLado } from './final.js';
import { atributosHeroe, daniarHeroe, darDeCofre, darMagica, dejarCaer, vivo } from './heroe.js';
import { iluminar } from './luz.js';
import { crearEnemigo, multitud } from './oleadas.js';

const TIPOS = ['comun', 'comun', 'rapido', 'rapido', 'comun', 'blindado', 'rapido', 'explosivo'];

/** El mapa donde está pasando la partida ahora: la cueva si el héroe está adentro, o el mundo. */
export const activo = (mundo) => (mundo.cueva?.adentro ? mundo.cueva.mapa : mundo);

/** Hogueras que nunca ardieron. */
export const sinEncender = (estado) => estado.hogueras.filter((h) => !h.encendida && h.encendidaEn === undefined);
/** ¿A esa hoguera le faltan las chispas del dragón? Solo a la última, y solo si hay héroe para ir a buscarlas. */
export const faltanChispas = (estado, h) =>
  (estado.episodio === 3 ? false : estado.episodio === 2 ? Boolean(leFalta(estado, h)) : Boolean(estado.heroe) && !estado.cueva?.vencida && h.encendidaEn === undefined && sinEncender(estado).length === 1);
/** En el episodio 2, por qué no enciende: 'llave', 'cueva', 'raices' o null. */
export const leFalta = (estado, h) => {
  if (h.encendidaEn !== undefined || !h.pide) return null;
  if (h.pide === 'llave') return estado.llavera?.llego ? null : h.pide;
  const k = estado.hogueras.indexOf(h);
  return estado.mision >= 2 * k + 1 ? null : h.pide;
};

/** Vencido el dragón, la oscuridad manda más seguido: a la base, a buscar al héroe y por el aire. */
export const sinDragon = ({ cueva }) => (cueva?.vencida && (cueva.cual ?? 'dragon') === 'dragon' ? EXPANSION.filtraciones.sinDragon : 1);

export function abrirCueva(estado, lugar, eventos, cual = 'dragon') {
  estado.cueva = { ...lugar, cual, adentro: false, lista: true, vencida: false, mapa: null };
  eventos.push({ tipo: 'cueva', ...lugar, cual });
}

/** Afuera: entra al acercarse. Al salir tiene que alejarse un poco antes de poder volver a entrar. */
export function pasoEntrada(mundo, eventos) {
  const { cueva } = mundo;
  const h = vivo(mundo);
  if (!cueva || cueva.vencida || !h) return;
  const d = distancia(h, cueva);
  if (d > C.alejarse) cueva.lista = true;
  if (!cueva.lista || d > C.toca) return;
  cueva.mapa ??= crearCueva(mundo);
  poblar(cueva.mapa);
  cueva.adentro = true;
  cueva.conOjos = Boolean(h.primera); // adentro se juega desde arriba; al salir vuelve a como estaba
  h.primera = false;
  const { mapa } = cueva;
  mudar(h, mundo.mascota, mapa, mapa.descanso ?? mapa.entrada);
  cueva.mapa.seAlejo = false;
  iluminar(cueva.mapa);
  eventos.push({ tipo: 'entraCueva', x: h.x, y: h.y, cual: cueva.cual ?? 'dragon', sigue: Boolean(mapa.descanso) });
}

/** Cada mapa tiene su reloj: al cambiar de uno a otro, las esperas del héroe arrancan de cero. */
function mudar(h, m, mapa, { x, y }) {
  Object.assign(h, {
    x, y, antesX: x, antesY: y, dx: 0, dy: 0, luzPuesta: '', llamado: null, enSombra: false, volando: false, pideVuelo: false, pedido: null,
    golpeEn: 0, listo: {}, desafioHasta: 0, pasoHasta: 0, ultimoGolpe: -Infinity, ultimoPoder: -Infinity,
    // Lo que venía con hora del otro mapa: si no se borra, allá queda mareado, frenado o con un don por horas.
    mareadoHasta: 0, saltaHasta: 0, cepo: null, arde: null, dones: [], pantano: false,
  });
  if (m) Object.assign(m, { x: x - 1, y, antesX: x - 1, antesY: y, huellas: [], animaHasta: 0, listaEn: 0 });
}

function salir(mundo, eventos) {
  const { cueva, heroe: h } = mundo;
  const { mapa } = cueva;
  limpiarPeligros(mapa);
  const cayo = Boolean(h.muertoHasta);
  const boca = alLado(mundo, cueva, 2);
  mundo.salvados = mapa.salvados ?? mundo.salvados;
  // Lo que perdió adentro lo espera en la entrada: no hay que cruzar el bosque desarmado.
  for (const b of mapa.bolsas) mundo.bolsas.push({ ...boca, piezas: b.piezas });
  mapa.bolsas = [];
  for (const e of mapa.enemigos) {
    e.sigue = false;
    if (ENEMIGOS[e.tipo].amo) {
      // Cada caída le deja al dragón la mitad de lo que le sacó: nadie queda trabado para siempre.
      if (cayo) e.tope = (e.vida + (e.tope ?? e.vidaMax)) / 2;
      Object.assign(e, mapa.guarida, { antesX: mapa.guarida.x, antesY: mapa.guarida.y, dormida: true, carga: null });
    }
  }
  Object.assign(cueva, { adentro: false, lista: false, vencida: mapa.chispas?.tomadas ?? false });
  mudar(h, mundo.mascota, mundo, boca);
  h.primera = Boolean(cueva.conOjos);
  if (cayo) h.muertoHasta = mundo.tiempo + C.revive;
  if (cueva.vencida) for (const c of mapa.caidos) dejarCaer(mundo, c.pieza, boca, eventos); // lo que no juntó sale con él
  if (cueva.vencida) cueva.mapa = null; // no se vuelve: así la partida guardada pesa menos
  iluminar(mundo);
  eventos.push({ tipo: 'saleCueva', ...boca, cayo, vencida: cueva.vencida, descanso: Boolean(mapa.descanso) });
}

/** Lo que pasa adentro, además del héroe y los monstruos, que se mueven con las reglas de siempre. */
export function pasoCueva(mundo, dt, eventos) {
  const { mapa } = mundo.cueva;
  const { heroe: h, entrada, chispas } = mapa;
  if (!mapa.conPeligros) poblar(mapa); // una partida guardada adentro, de antes de que los hubiera
  if (mapa.tiempo >= mapa.proximaLuz) {
    mapa.proximaLuz = mapa.tiempo + 1;
    iluminar(mapa); // la huella se va apagando
  }
  if (h.muertoHasta) {
    mapa.cayoEn ??= mapa.tiempo;
    if (mapa.tiempo - mapa.cayoEn < C.verCaer) return;
    mapa.cayoEn = null;
    return salir(mundo, eventos);
  }
  for (const c of mapa.cofres) {
    if (c.abierto || distancia(c, h) > C.toca) continue;
    c.abierto = true;
    eventos.push({ tipo: 'cofreMagico', x: c.x, y: c.y, texto: darDeCofre(mapa, c) });
  }
  for (const f of mapa.fogones ?? []) {
    if (f.prendido || distancia(f, h) > C.toca) continue;
    f.prendido = true;
    mapa.descanso = { x: f.x, y: f.y };
    const a = atributosHeroe(h);
    Object.assign(h, { vida: a.vidaMax, ki: a.kiMax });
    eventos.push({ tipo: 'fogon', x: f.x, y: f.y });
  }
  for (const p of mapa.partes ?? []) {
    if (p.tomada || distancia(p, h) > C.toca) continue;
    p.tomada = true;
    juntarPartes(mapa, p, eventos);
  }
  pasoCapullos(mapa, dt, eventos);
  pasoCrias(mapa, dt, eventos);
  pasoPeligros(mapa, dt, eventos);
  const jefe = amoDe(mapa);
  if (jefe?.vida > 0) pasoAmo(mapa, jefe, h, dt, eventos);
  else if (!chispas) {
    mapa.chispas = { ...mapa.guarida, tomadas: false };
    for (let i = 0; i < C.magicasDelDragon; i++) eventos.push({ tipo: 'cofreMagico', ...mapa.guarida, texto: darMagica(mapa), delJefe: true });
    eventos.push({ tipo: 'dragonVencido', ...mapa.guarida, que: CUEVAS[mapa.cual ?? 'dragon'].jefe });
  } else if (!chispas.tomadas && distancia(h, chispas) < C.toca) {
    chispas.tomadas = true;
    mapa.saleEn = mapa.tiempo + C.despedida;
    eventos.push({ tipo: 'chispas', x: chispas.x, y: chispas.y, cual: mapa.cual ?? 'dragon' });
    // Lo del Faro no se puede perder: lo que no vio en el camino estaba acá, abajo del jefe.
    if ((mapa.cual ?? 'dragon') === 'dragon') juntarPartes(mapa, chispas, eventos, true);
    if (mapa.cual === 'foso') tomarArmador(mapa, chispas, eventos);
    if (mapa.cual === 'raices' && !h.alas) { // quien llegó sin alas las encuentra acá
      h.alas = true;
      eventos.push({ tipo: 'alasTomadas', x: h.x, y: h.y });
    }
  }
  if (mapa.saleEn) return mapa.tiempo >= mapa.saleEn ? salir(mundo, eventos) : undefined;
  if (distancia(h, entrada) > C.alejarse) mapa.seAlejo = true;
  else if (mapa.seAlejo && distancia(h, entrada) < C.toca) salir(mundo, eventos);
}

/** Lo que hay que buscar adentro: el dragón y, vencido, las chispas que deja. */
export const metaDeCueva = (mapa) => (mapa.chispas ? (mapa.chispas.tomadas ? null : mapa.chispas) : amoDe(mapa) ?? null);
/** El jefe de la cueva, dormido o despierto. */
export const amoDe = (mapa) => mapa.enemigos.find((e) => ENEMIGOS[e.tipo].amo);

// --- El jefe ---

export const dentroDelAliento = (e, { x, y }, angulo) => {
  const a = Math.atan2(y - e.y, x - e.x) - angulo;
  const { aliento } = ENEMIGOS[e.tipo];
  return distancia(e, { x, y }) <= aliento.radio && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= aliento.angulo;
};

/** Avisa cada golpe fuerte antes de darlo: mirando el piso, se esquiva todo menos el mordisco. */
function pasoAmo(mapa, e, h, dt, eventos) {
  const D = ENEMIGOS[e.tipo];
  e.antesX = e.x;
  e.antesY = e.y;
  const d = distancia(e, h);
  const { tiempo } = mapa;
  if (e.dormida) {
    e.vida = e.tope ?? e.vidaMax;
    if (d > D.despierta) return;
    Object.assign(e, { dormida: false, sigue: true, alientoEn: tiempo + 2.5, saltoEn: tiempo + 7, lluviaEn: tiempo + 4, golpeEn: tiempo + 1, llamadas: e.llamadas ?? 0, carga: null });
    eventos.push({ tipo: 'dragonDespierta', x: e.x, y: e.y, que: e.tipo });
    return;
  }
  if (d > D.pierde) {
    // Lo perdió: vuelve a su guarida, se cura y se duerme.
    const { guarida } = mapa;
    const falta = distancia(e, guarida);
    const f = Math.min(1, (D.velocidad * 1.5 * dt) / (falta || 1));
    Object.assign(e, { x: e.x + (guarida.x - e.x) * f, y: e.y + (guarida.y - e.y) * f, vida: e.tope ?? e.vidaMax, llamadas: 0, carga: null, dormida: falta < 0.1, sigue: falta >= 0.1 });
    return;
  }
  const furioso = e.vida < e.vidaMax / 3;
  const apuro = furioso ? D.furia : 1;
  if (e.carga) {
    if (tiempo < e.carga.hasta) return;
    const { que, angulo, x, y, puntos, radio } = e.carga;
    e.carga = null;
    if (que === 'aliento') {
      eventos.push({ tipo: 'dragonAliento', x: e.x, y: e.y, angulo, radio: D.aliento.radio, abre: D.aliento.angulo });
      if (dentroDelAliento(e, h, angulo)) daniarHeroe(mapa, D.aliento.danio * e.fuerza, eventos, null, e);
    } else if (que === 'lluvia') {
      eventos.push({ tipo: 'lluviaCae', x: puntos[0].x, y: puntos[0].y, puntos, radio, que: e.tipo });
      if (e.tipo === 'dragon') for (const p of puntos) dejarCharco(mapa, 'fuego', p, e.fuerza);
      if (puntos.some((p) => distancia(p, h) <= radio)) daniarHeroe(mapa, D.lluvia.danio * e.fuerza, eventos, null, e);
    } else {
      Object.assign(e, { x, y });
      eventos.push({ tipo: 'dragonCae', x, y, radio: D.salto.radio });
      if (distancia(h, e) <= D.salto.radio) daniarHeroe(mapa, D.salto.danio * e.fuerza, eventos, null, e);
    }
    return;
  }
  if (e.llamadas < 2 && e.vida < e.vidaMax * (0.7 - e.llamadas * 0.35)) {
    e.llamadas++;
    for (let i = 0; i < D.llama * Math.max(1, multitud(mapa) / 2); i++) {
      const lugar = lugarCerca(mapa, e, 4);
      crearEnemigo(mapa, cadaCuantos(mapa) && i % 4 === 0 ? 'cria' : i % 2 ? 'rapido' : 'comun', lugar.x, lugar.y, mapa.nivel).sigue = true;
    }
    eventos.push({ tipo: 'dragonLlama', x: e.x, y: e.y, que: e.tipo });
  }
  if (D.lluvia && tiempo >= (e.lluviaEn ?? 0)) {
    e.lluviaEn = tiempo + D.lluvia.cada * apuro;
    e.carga = { que: 'lluvia', hasta: tiempo + D.lluvia.aviso, desde: tiempo, radio: D.lluvia.radio, puntos: lluviaSobre(mapa, h, D.lluvia.cuantos) };
    eventos.push({ tipo: 'dragonCarga', x: e.x, y: e.y });
  } else if (tiempo >= e.saltoEn) {
    e.saltoEn = tiempo + D.salto.cada * apuro;
    e.carga = { que: 'salto', hasta: tiempo + D.salto.aviso, desde: tiempo, x: Math.round(h.x), y: Math.round(h.y) };
    eventos.push({ tipo: 'dragonSalta', x: e.x, y: e.y });
  } else if (D.aliento && tiempo >= e.alientoEn) {
    e.alientoEn = tiempo + D.aliento.cada * apuro;
    e.carga = { que: 'aliento', hasta: tiempo + D.aliento.aviso, desde: tiempo, angulo: Math.atan2(h.y - e.y, h.x - e.x) };
    eventos.push({ tipo: 'dragonCarga', x: e.x, y: e.y });
  } else if (d > D.golpe.alcance * 0.8) {
    const f = Math.min(1, (D.velocidad * dt) / d);
    const [x, y] = [e.x + (h.x - e.x) * f, e.y + (h.y - e.y) * f];
    if (!bloqueada(mapa, Math.round(x), Math.round(y))) Object.assign(e, { x, y });
  }
  if (d <= D.golpe.alcance && tiempo >= e.golpeEn) {
    e.golpeEn = tiempo + D.golpe.cada;
    daniarHeroe(mapa, D.golpe.danio * e.fuerza, eventos, e);
  }
}

// --- El mapa ---

/** Una casilla libre al azar a no más de `radio` del punto. */
function lugarCerca(mapa, { x, y }, radio) {
  for (let i = 0; i < 40; i++) {
    const p = { x: Math.round(x) + entero(mapa, -radio, radio), y: Math.round(y) + entero(mapa, -radio, radio) };
    if (!bloqueada(mapa, p.x, p.y) && distancia(p, { x, y }) <= radio) return p;
  }
  return { x: Math.round(x), y: Math.round(y) };
}

/** Llena la cueva según la dificultad: alrededor de cada monstruo aparecen más. Una sola vez, también en las cuevas a medio recorrer de antes. */
function poblar(mapa) {
  endurecer(mapa);
  const amo = amoDe(mapa);
  const libre = (p) => distancia(p, mapa.entrada) > 7 && distancia(p, mapa.heroe) > 8 && (!amo || distancia(p, amo) > ENEMIGOS[amo.tipo].despierta + 1) && !mapa.fogones.some((f) => distancia(p, f) < C.respiro);
  const sumar = (e, tipo) => {
    const p = lugarCerca(mapa, e, C.manada);
    if (libre(p)) crearEnemigo(mapa, tipo, p.x, p.y, mapa.nivel);
  };
  const otros = () => mapa.enemigos.filter((o) => o !== amo);
  if (!mapa.poblada) for (const e of otros()) for (let i = 1; i < multitud(mapa); i++) sumar(e, e.tipo);
  if (!mapa.conCrias && cadaCuantos(mapa)) otros().forEach((e, i) => { if (i % cadaCuantos(mapa) === 0) sumar(e, 'cria'); });
  if (!mapa.conPeligros && amo?.tipo === 'dragon') repartirPeligros(mapa, otros(), multitud(mapa) ** 1.3, sumar, (e) => { const p = lugarCerca(mapa, e, 3); return libre(p) ? p : null; }, amo.fuerza);
  Object.assign(mapa, { poblada: true, conCrias: true, conPeligros: true });
}

/** Una cueva a medio recorrer, guardada cuando era más fácil, se pone a la altura de ahora. */
function endurecer(mapa) {
  const { nivel } = CUEVAS[mapa.cual ?? 'dragon'];
  if (mapa.nivel >= nivel) return;
  const { vidaPorNivel, danioPorNivel } = EXPANSION.peligro;
  const veces = (porNivel) => (1 + porNivel * (nivel - 1)) / (1 + porNivel * (mapa.nivel - 1));
  const [vida, danio] = [veces(vidaPorNivel), veces(danioPorNivel)];
  for (const e of mapa.enemigos) {
    for (const cual of ['vida', 'vidaMax', 'tope']) if (e[cual]) e[cual] *= vida;
    Object.assign(e, { fuerza: e.fuerza * danio, nivel });
  }
  mapa.nivel = nivel;
}

/** Contra una pared del recodo: se lo ve al llegar, y hay que desviarse para soltarlo. */
function dondeCuelga(mapa, p, n) {
  const usados = mapa.dondeCuelgan ??= [];
  for (let r = 3; r >= 0; r--) for (let k = 0; k < 8; k++) {
    const a = ((n * 3 + k) / 8) * Math.PI * 2;
    const l = { x: Math.round(p.x + Math.cos(a) * r), y: Math.round(p.y + Math.sin(a) * r) };
    if (bloqueada(mapa, l.x, l.y) || usados.some((u) => distancia(u, l) < 2)) continue;
    usados.push(l);
    return l;
  }
  return p;
}

function crearCueva(mundo) {
  const cual = mundo.cueva.cual ?? 'dragon';
  const Q = CUEVAS[cual];
  const { lado } = Q;
  const { heroe } = mundo;
  const mapa = {
    ...crearMapaVacio(lado), cual, episodio: mundo.episodio,
    semilla: mundo.semilla, rng: (mundo.semilla ^ 0x5bd1e995) + Object.keys(CUEVAS).indexOf(cual) * 7919 | 0, modo: 'expansion', dificultad: mundo.dificultad, tamanio: mundo.tamanio, equipo: [],
    // Lo mismo que afuera, no una copia: lo que gane el héroe adentro es suyo.
    heroe, mascota: mundo.mascota, salvados: (mundo.salvados ??= []), recursos: mundo.recursos, bonos: mundo.bonos, arbol: mundo.arbol, progresos: mundo.progresos, mutaciones: mundo.mutaciones, raras: mundo.raras,
    mision: mundo.mision, piedra: { rota: true, vengada: true }, apagadasAfuera: sinEncender(mundo).length,
    huella: new Float32Array(lado * lado).fill(-Infinity), // cuándo pasó el héroe por última vez cerca de cada casilla
    nivel: Q.nivel, cofres: [], fogones: [], chispas: null, magicas: [], proximaLuz: 0,
    hogueras: [], nidos: [], hallazgos: [],
  };
  const espejo = azar(mapa) < 0.5 ? (x) => x : (x) => lado - 1 - x;
  const punto = ([x, y]) => ({ x: Math.min(lado - 6, Math.max(5, espejo(x) + entero(mapa, -2, 2))), y: y + entero(mapa, -1, 1) });
  const camino = Q.camino.map(punto);
  mapa.entrada = camino[0];
  mapa.guarida = camino.at(-1);
  mapa.nucleo = { ...mundo.nucleo, ...mapa.entrada, vida: atributos(mundo.nucleo).vidaMax };

  mapa.terreno.fill(1);
  const limpiar = (p, r) => {
    for (let y = Math.max(1, Math.floor(p.y - r)); y <= Math.min(lado - 2, p.y + r); y++) {
      for (let x = Math.max(1, Math.floor(p.x - r)); x <= Math.min(lado - 2, p.x + r); x++) if (distancia(p, { x, y }) <= r) mapa.terreno[indice(mapa, x, y)] = 0;
    }
  };
  const senda = (a, b, ancho) => {
    const pasos = Math.ceil(distancia(a, b));
    for (let i = 0; i <= pasos; i++) limpiar({ x: a.x + ((b.x - a.x) * i) / pasos, y: a.y + ((b.y - a.y) * i) / pasos }, ancho + azar(mapa) * 1.4);
  };
  for (let i = 1; i < camino.length; i++) senda(camino[i - 1], camino[i], 2.2);
  for (const p of camino.slice(1, -1)) limpiar(p, 4.2);
  for (const [i, de] of Q.cofres) {
    const cofre = punto(de);
    senda(camino[i], cofre, 1.2);
    limpiar(cofre, 2.4);
    mapa.cofres.push({ ...cofre, abierto: false });
  }
  for (const i of Q.fogones) mapa.fogones.push({ ...camino[i], prendido: false });
  mapa.partes = (Q.partes ?? []).map((i) => ({ ...camino[i], tomada: false }));
  // Árboles sueltos en el camino, sin tapar el paso: nunca dos juntos ni cerca de lo importante.
  const importante = [mapa.entrada, mapa.guarida, ...mapa.cofres, ...mapa.fogones];
  for (let i = 0; i < Q.arboles; i++) {
    const [x, y] = [entero(mapa, 3, lado - 4), entero(mapa, 3, lado - 4)];
    const solo = [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => !bloqueada(mapa, x + dx, y + dy)));
    if (solo && importante.every((p) => distancia(p, { x, y }) > 3)) mapa.terreno[indice(mapa, x, y)] = 1;
  }
  limpiar(mapa.guarida, Q.radioGuarida);

  const poner = (centro, cuantos, radio, tipos = TIPOS) => {
    for (let i = 0; i < cuantos; i++) {
      const p = lugarCerca(mapa, centro, radio);
      crearEnemigo(mapa, tipos[entero(mapa, 0, tipos.length - 1)], p.x, p.y, mapa.nivel);
    }
  };
  for (let i = 1; i < camino.length; i++) {
    const [a, b] = [camino[i - 1], camino[i]];
    poner({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, Q.manada, 4);
    if (i < camino.length - 1 && !Q.fogones.includes(i)) poner(b, Q.manada + 1, 4); // alrededor de un fogón se puede respirar
  }
  for (const c of mapa.cofres) poner(c, 3, 2, ['blindado', 'comun']);
  if (Q.atrapados) colgar(mapa, Q.atrapados.map((i, n) => dondeCuelga(mapa, camino[i], n)));
  const dragon = crearEnemigo(mapa, Q.jefe, mapa.guarida.x, mapa.guarida.y, mapa.nivel);
  dragon.dormida = true;
  mapa.enemigos = mapa.enemigos.filter((e) => e === dragon || (distancia(e, mapa.entrada) > 7 && distancia(e, dragon) > ENEMIGOS[Q.jefe].despierta + 1));
  return mapa;
}
