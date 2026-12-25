// La cueva: un mapa aparte y corto al que entra solo el héroe. Tiene su propio estado, con el mismo héroe adentro;
// mientras tanto el mundo de afuera espera. Sin las chispas del dragón, la última hoguera no enciende.
import { CUEVA as C, ENEMIGOS } from '../datos.js';
import { atributos } from './atributos.js';
import { azar, entero } from './azar.js';
import { bloqueada, crearMapaVacio, distancia, indice } from './estado.js';
import { alLado } from './final.js';
import { crearMagica, daniarHeroe, darMagica, dejarCaer, vivo } from './heroe.js';
import { iluminar } from './luz.js';
import { crearEnemigo } from './oleadas.js';

const D = ENEMIGOS.dragon;
const TIPOS = ['comun', 'comun', 'rapido', 'rapido', 'comun', 'blindado', 'rapido', 'explosivo'];

/** El mapa donde está pasando la partida ahora: la cueva si el héroe está adentro, o el mundo. */
export const activo = (mundo) => (mundo.cueva?.adentro ? mundo.cueva.mapa : mundo);

/** Hogueras que nunca ardieron. */
export const sinEncender = (estado) => estado.hogueras.filter((h) => !h.encendida && h.encendidaEn === undefined);
/** ¿A esa hoguera le faltan las chispas del dragón? Solo a la última, y solo si hay héroe para ir a buscarlas. */
export const faltanChispas = (estado, h) =>
  Boolean(estado.heroe) && !estado.cueva?.vencida && h.encendidaEn === undefined && sinEncender(estado).length === 1;

export function abrirCueva(estado, lugar, eventos) {
  estado.cueva = { ...lugar, adentro: false, lista: true, vencida: false, mapa: null };
  eventos.push({ tipo: 'cueva', ...lugar });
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
  cueva.adentro = true;
  mudar(h, mundo.mascota, cueva.mapa, cueva.mapa.entrada);
  cueva.mapa.seAlejo = false;
  iluminar(cueva.mapa);
  eventos.push({ tipo: 'entraCueva', x: h.x, y: h.y });
}

/** Cada mapa tiene su reloj: al cambiar de uno a otro, las esperas del héroe arrancan de cero. */
function mudar(h, m, mapa, { x, y }) {
  Object.assign(h, {
    x, y, antesX: x, antesY: y, dx: 0, dy: 0, luzPuesta: '', enSombra: false, volando: false, pideVuelo: false, pedido: null,
    golpeEn: 0, listo: {}, desafioHasta: 0, pasoHasta: 0, ultimoGolpe: -Infinity, ultimoPoder: -Infinity,
  });
  if (m) Object.assign(m, { x: x - 1, y, antesX: x - 1, antesY: y, huellas: [], animaHasta: 0, listaEn: 0 });
}

function salir(mundo, eventos) {
  const { cueva, heroe: h } = mundo;
  const { mapa } = cueva;
  const cayo = Boolean(h.muertoHasta);
  const boca = alLado(mundo, cueva, 2);
  // Lo que perdió adentro lo espera en la entrada: no hay que cruzar el bosque desarmado.
  for (const b of mapa.bolsas) mundo.bolsas.push({ ...boca, piezas: b.piezas });
  mapa.bolsas = [];
  for (const e of mapa.enemigos) {
    e.sigue = false;
    if (e.tipo === 'dragon') {
      // Cada caída le deja al dragón la mitad de lo que le sacó: nadie queda trabado para siempre.
      if (cayo) e.tope = (e.vida + (e.tope ?? e.vidaMax)) / 2;
      Object.assign(e, mapa.guarida, { antesX: mapa.guarida.x, antesY: mapa.guarida.y, dormida: true, carga: null });
    }
  }
  Object.assign(cueva, { adentro: false, lista: false, vencida: mapa.chispas?.tomadas ?? false });
  mudar(h, mundo.mascota, mundo, boca);
  if (cayo) h.muertoHasta = mundo.tiempo + C.revive;
  if (cueva.vencida) for (const c of mapa.caidos) dejarCaer(mundo, c.pieza, boca, eventos); // lo que no juntó sale con él
  if (cueva.vencida) cueva.mapa = null; // no se vuelve: así la partida guardada pesa menos
  iluminar(mundo);
  eventos.push({ tipo: 'saleCueva', ...boca, cayo, vencida: cueva.vencida });
}

/** Lo que pasa adentro, además del héroe y los monstruos, que se mueven con las reglas de siempre. */
export function pasoCueva(mundo, dt, eventos) {
  const { mapa } = mundo.cueva;
  const { heroe: h, entrada, chispas } = mapa;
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
    eventos.push({ tipo: 'cofreMagico', x: c.x, y: c.y, texto: darMagica(mapa) });
  }
  const dragon = mapa.enemigos.find((e) => e.tipo === 'dragon' && e.vida > 0);
  if (dragon) pasoDragon(mapa, dragon, h, dt, eventos);
  else if (!chispas) {
    mapa.chispas = { ...mapa.guarida, tomadas: false };
    // A los costados de las chispas, para que se vean.
    for (let i = 0; i < C.magicasDelDragon; i++) dejarCaer(mapa, crearMagica(mapa), { x: mapa.guarida.x + (i % 2 ? 2 : -2), y: mapa.guarida.y + 1 }, eventos);
    eventos.push({ tipo: 'dragonVencido', ...mapa.guarida });
  } else if (!chispas.tomadas && distancia(h, chispas) < C.toca) {
    chispas.tomadas = true;
    mapa.saleEn = mapa.tiempo + C.despedida;
    eventos.push({ tipo: 'chispas', x: chispas.x, y: chispas.y });
  }
  if (mapa.saleEn) return mapa.tiempo >= mapa.saleEn ? salir(mundo, eventos) : undefined;
  if (distancia(h, entrada) > C.alejarse) mapa.seAlejo = true;
  else if (mapa.seAlejo && distancia(h, entrada) < C.toca) salir(mundo, eventos);
}

/** Lo que hay que buscar adentro: el dragón y, vencido, las chispas que deja. */
export const metaDeCueva = (mapa) => (mapa.chispas ? (mapa.chispas.tomadas ? null : mapa.chispas) : mapa.enemigos.find((e) => e.tipo === 'dragon') ?? null);

// --- El dragón ---

export const dentroDelAliento = (e, { x, y }, angulo) => {
  const a = Math.atan2(y - e.y, x - e.x) - angulo;
  return distancia(e, { x, y }) <= D.aliento.radio && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= D.aliento.angulo;
};

/** Avisa cada golpe fuerte antes de darlo: mirando el piso, se esquiva todo menos el mordisco. */
function pasoDragon(mapa, e, h, dt, eventos) {
  e.antesX = e.x;
  e.antesY = e.y;
  const d = distancia(e, h);
  const { tiempo } = mapa;
  if (e.dormida) {
    e.vida = e.tope ?? e.vidaMax;
    if (d > D.despierta) return;
    Object.assign(e, { dormida: false, sigue: true, alientoEn: tiempo + 2.5, saltoEn: tiempo + 7, golpeEn: tiempo + 1, llamadas: e.llamadas ?? 0, carga: null });
    eventos.push({ tipo: 'dragonDespierta', x: e.x, y: e.y });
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
    const { que, angulo, x, y } = e.carga;
    e.carga = null;
    if (que === 'aliento') {
      eventos.push({ tipo: 'dragonAliento', x: e.x, y: e.y, angulo, radio: D.aliento.radio, abre: D.aliento.angulo });
      if (dentroDelAliento(e, h, angulo)) daniarHeroe(mapa, D.aliento.danio * e.fuerza, eventos, null, e);
    } else {
      Object.assign(e, { x, y });
      eventos.push({ tipo: 'dragonCae', x, y, radio: D.salto.radio });
      if (distancia(h, e) <= D.salto.radio) daniarHeroe(mapa, D.salto.danio * e.fuerza, eventos, null, e);
    }
    return;
  }
  if (e.llamadas < 2 && e.vida < e.vidaMax * (0.7 - e.llamadas * 0.35)) {
    e.llamadas++;
    for (let i = 0; i < D.llama; i++) {
      const lugar = lugarCerca(mapa, e, 4);
      crearEnemigo(mapa, i % 2 ? 'rapido' : 'comun', lugar.x, lugar.y, mapa.nivel).sigue = true;
    }
    eventos.push({ tipo: 'dragonLlama', x: e.x, y: e.y });
  }
  if (tiempo >= e.saltoEn) {
    e.saltoEn = tiempo + D.salto.cada * apuro;
    e.carga = { que: 'salto', hasta: tiempo + D.salto.aviso, desde: tiempo, x: Math.round(h.x), y: Math.round(h.y) };
    eventos.push({ tipo: 'dragonSalta', x: e.x, y: e.y });
  } else if (tiempo >= e.alientoEn) {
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

function crearCueva(mundo) {
  const { lado } = C;
  const { heroe } = mundo;
  const mapa = {
    ...crearMapaVacio(lado),
    semilla: mundo.semilla, rng: (mundo.semilla ^ 0x5bd1e995) | 0, modo: 'expansion', dificultad: mundo.dificultad, tamanio: mundo.tamanio, equipo: [],
    // Lo mismo que afuera, no una copia: lo que gane el héroe adentro es suyo.
    heroe, mascota: mundo.mascota, recursos: mundo.recursos, bonos: mundo.bonos, arbol: mundo.arbol, progresos: mundo.progresos, mutaciones: mundo.mutaciones,
    mision: mundo.mision, piedra: { rota: true, vengada: true }, apagadasAfuera: sinEncender(mundo).length,
    huella: new Float32Array(lado * lado).fill(-Infinity), // cuándo pasó el héroe por última vez cerca de cada casilla
    nivel: 1 + heroe.nivel / C.nivelesPorNivel, cofres: [], chispas: null, magicas: [], proximaLuz: 0,
    hogueras: [], nidos: [], hallazgos: [],
  };
  const espejo = azar(mapa) < 0.5 ? (x) => x : (x) => lado - 1 - x;
  const punto = ([x, y]) => ({ x: Math.min(lado - 6, Math.max(5, espejo(x) + entero(mapa, -2, 2))), y: y + entero(mapa, -1, 1) });
  const camino = C.camino.map(punto);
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
  for (const [i, de] of C.cofres) {
    const cofre = punto(de);
    senda(camino[i], cofre, 1.2);
    limpiar(cofre, 2.4);
    mapa.cofres.push({ ...cofre, abierto: false });
  }
  // Árboles sueltos en el camino, sin tapar el paso: nunca dos juntos ni cerca de lo importante.
  const importante = [mapa.entrada, mapa.guarida, ...mapa.cofres];
  for (let i = 0; i < C.arbolesSueltos; i++) {
    const [x, y] = [entero(mapa, 3, lado - 4), entero(mapa, 3, lado - 4)];
    const solo = [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => !bloqueada(mapa, x + dx, y + dy)));
    if (solo && importante.every((p) => distancia(p, { x, y }) > 3)) mapa.terreno[indice(mapa, x, y)] = 1;
  }
  limpiar(mapa.guarida, C.radioGuarida);

  const poner = (centro, cuantos, radio, tipos = TIPOS) => {
    for (let i = 0; i < cuantos; i++) {
      const p = lugarCerca(mapa, centro, radio);
      crearEnemigo(mapa, tipos[entero(mapa, 0, tipos.length - 1)], p.x, p.y, mapa.nivel);
    }
  };
  for (let i = 1; i < camino.length; i++) {
    const [a, b] = [camino[i - 1], camino[i]];
    poner({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, C.manada, 4);
    if (i < camino.length - 1) poner(b, C.manada + 1, 4);
  }
  for (const c of mapa.cofres) poner(c, 3, 2, ['blindado', 'comun']);
  const dragon = crearEnemigo(mapa, 'dragon', mapa.guarida.x, mapa.guarida.y, mapa.nivel);
  dragon.dormida = true;
  mapa.enemigos = mapa.enemigos.filter((e) => e === dragon || (distancia(e, mapa.entrada) > 7 && distancia(e, dragon) > D.despierta + 1));
  return mapa;
}
