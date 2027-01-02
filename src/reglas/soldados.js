// Los guerreros del cuartel. Salen de su torre, se paran alrededor y le hacen frente a todo lo que entra en su zona.
// Al que alcanzan lo traban: deja de caminar y pelea con ellos (enemigos.js), mientras el resto de la base le dispara.
// Son de su torre: pegan con su daño y su cadencia, y lo que la hace más dura los hace más duros. La torre dice hasta dónde se los puede mandar;
// después mandan ellos: cuidan su propia zona, algo más de la mitad de ancho (`GUERREROS.zona`), alrededor de donde esperan. Mandados al borde, pelean más lejos que la torre.
// Como el héroe, pasan entre las torres pero no a través de una muralla: salen por las puertas, y al que no pueden llegar lo dejan.
import { CONSTRUCCIONES, ENEMIGOS, EXPANSION, GUERREROS as G } from '../datos.js';
import { atributos } from './atributos.js';
import { auras } from './auras.js';
import { azar } from './azar.js';
import { alcanzar, enPeleaFijo, lugaresDeMina } from './combate.js';
import { cierra, construccionEn, dentro, distancia, porId } from './estado.js';
import { iluminada } from './luz.js';
import { puedeHaber, zonasOcupadas } from './zonas.js';

const TIPO = 'soldado';
const REHACEN_POR_PASO = 3; // cuántos cuarteles rehacen su mapa en un mismo paso

/** Los guerreros que tiene en pie una torre. */
export const guerrerosDe = (estado, c) => (estado.soldados ?? []).filter((s) => s.de === c.id && s.vida > 0);

/** Cuántos saca esa torre, con sus mejoras. */

/** Vida de cada guerrero: crece con todo lo que le da vida a su torre (nivel, mejoras, mutaciones). */
const vidaDe = (c, a) => a.aguante * (a.vidaMax / CONSTRUCCIONES[c.tipo].vida);

export function pasoSoldados(estado, dt, eventos) {
  const soldados = (estado.soldados ??= []); // las partidas de antes no los tenían
  const cuarteles = estado.construcciones.filter((c) => CONSTRUCCIONES[c.tipo].guardia && !c.obra);
  if (!cuarteles.length && !soldados.length) return;
  const { refuerzos } = auras(estado);
  const porCuartel = new Map(cuarteles.map((c) => [c.id, []]));
  for (const s of soldados) if (s.vida > 0) porCuartel.get(s.de)?.push(s);
  const alcanzables = estado.enemigos.filter((e) => e.vida > 0 && !e.dormida && !ENEMIGOS[e.tipo].vuela);
  const zonas = zonasOcupadas(alcanzables);
  let rehacen = REHACEN_POR_PASO;
  for (const c of cuarteles) {
    const a = enPeleaFijo(estado, c, refuerzos);
    const vidaMax = vidaDe(c, a);
    const suyos = porCuartel.get(c.id);
    reclutar(estado, c, a, suyos, vidaMax, eventos);
    const centro = c.reunion ?? c; // donde esperan: ahí está el medio de la zona que cuidan
    const zona = a.alcance * G.zona * (a.ligero || iluminada(estado, c.x, c.y) ? 1 : EXPANSION.oscuridad.alcance);
    const paso = G.velocidad * (1 + (a.ligero ?? 0)) * dt;
    const radio = Math.ceil(zona) + G.margen;
    // Al cambiar un muro todos los cuarteles rehacían su mapa en el mismo paso, y con muchos se sentía el tirón: de a pocos por paso, y mientras tanto sirve el que tenían.
    const viejo = c.rutas?.version !== estado.versionMapa;
    const sirve = viejo && rehacen <= 0 && c.rutas?.radio === radio && c.rutas.x === centro.x && c.rutas.y === centro.y;
    if (viejo && !sirve) rehacen--;
    const campo = sirve ? c.rutas.campo : desdeSuLugar(estado, c, centro, radio);
    const amenazas = !puedeHaber(zonas, centro.x, centro.y, zona) ? [] : alcanzables.filter((e) => e.vida > 0 && (e.x - centro.x) ** 2 + (e.y - centro.y) ** 2 <= zona * zona && llega(campo, e));
    const encima = new Map(); // enemigo -> cuántos guerreros ya van por él: así se reparten
    for (const s of suyos) {
      [s.antesX, s.antesY] = [s.x, s.y];
      if (vidaMax !== s.vidaMax) { s.vida += Math.max(0, vidaMax - s.vidaMax); s.vidaMax = vidaMax; }
      const blanco = elegir(s, amenazas, encima);
      if (!blanco) {
        // Cada vez que vuelve de pelear, o lo mandan a otro lado, se para en un lugar cualquiera de por ahí: no forman.
        if (!s.lugar || s.peleaba || s.lugar.cx !== centro.x || s.lugar.cy !== centro.y) s.lugar = dondePararse(estado, centro, suyos);
        s.peleaba = false;
        andar(estado, s, s.lugar, G.vuelve * paso);
        s.vida = Math.min(s.vidaMax, s.vida + s.vidaMax * G.descansa * dt);
        continue;
      }
      encima.set(blanco, (encima.get(blanco) ?? 0) + 1);
      s.peleaba = true;
      s.lado = Math.sign(blanco.x - s.x) || s.lado; // para dibujarlo de cara al que enfrenta
      if (distancia(s, blanco) > G.toque) andar(estado, s, blanco, paso, G.toque * 0.8);
      else if (estado.tiempo >= s.golpeEn) pegar(estado, c, a, s, blanco, eventos);
    }
  }
  const enPie = new Set();
  for (const c of estado.construcciones) if (CONSTRUCCIONES[c.tipo].guardia) enPie.add(c.id);
  estado.soldados = soldados.filter((s) => s.vida > 0 && enPie.has(s.de)); // sin su torre, se van
}

/** Repone de a uno. Los primeros salen enseguida; los que reemplazan a un caído tardan. */
function reclutar(estado, c, a, suyos, vidaMax, eventos) {
  const cupo = Math.round(a.guardia);
  if (suyos.length >= cupo) { c.recluta = null; return; }
  c.recluta ??= estado.tiempo + ((c.salieron ?? 0) < cupo ? G.primero : G.repone / a.leva);
  if (estado.tiempo < c.recluta) return;
  c.recluta = null;
  c.salieron = (c.salieron ?? 0) + 1;
  const s = { id: estado.proximoId++, tipo: TIPO, de: c.id, x: c.x, y: c.y, antesX: c.x, antesY: c.y, vida: vidaMax, vidaMax, golpeEn: 0 };
  estado.soldados.push(s);
  suyos.push(s);
  eventos.push({ tipo: 'recluta', x: c.x, y: c.y });
}

/** Por dónde camina un guerrero: ni montes, ni agua, ni murallas (por las puertas sí). */
function libre(estado, x, y) {
  const cx = Math.round(x);
  const cy = Math.round(y);
  return dentro(estado, cx, cy) && pasa(estado, cy * estado.lado + cx);
}
const pasa = (estado, i) => estado.terreno[i] === 0 && !cierra(estado.casillas[i]);

/**
 * A cuántos pasos queda cada casilla de `origen`, caminando, dentro de un cuadrado de `radio` casillas. -1: no se llega.
 * Es lo que hace falta para rodear una muralla y encontrar la puerta.
 * `hasta`: con llegar al lado de esa casilla alcanza, y no se sigue recorriendo el resto.
 */
function pasosDesde(estado, origen, radio, hasta) {
  const x0 = Math.round(origen.x) - radio;
  const y0 = Math.round(origen.y) - radio;
  const ancho = radio * 2 + 1;
  const { lado } = estado;
  const pasos = new Int16Array(ancho * ancho).fill(-1);
  if (cola.length < ancho * ancho) cola = new Int32Array(ancho * ancho);
  cola[0] = radio * ancho + radio;
  pasos[cola[0]] = 0;
  let tope = Infinity;
  for (let i = 0, cuantos = 1; i < cuantos; i++) {
    const n = pasos[cola[i]] + 1;
    if (n > tope) break;
    const x = cola[i] % ancho;
    const y = (cola[i] - x) / ancho;
    for (let k = 0; k < 4; k++) {
      const nx = x + LADO_X[k];
      const ny = y + LADO_Y[k];
      if (nx < 0 || ny < 0 || nx >= ancho || ny >= ancho || pasos[ny * ancho + nx] >= 0) continue;
      const mx = x0 + nx;
      const my = y0 + ny;
      if (mx < 0 || my < 0 || mx >= lado || my >= lado || !pasa(estado, my * lado + mx)) continue;
      pasos[ny * ancho + nx] = n;
      cola[cuantos++] = ny * ancho + nx;
      if (hasta && n < tope && Math.abs(mx - hasta.x) + Math.abs(my - hasta.y) === 1) tope = n;
    }
  }
  return { x0, y0, ancho, pasos };
}
let cola = new Int32Array(0); // la misma para todos los recorridos: solo crece
const [LADO_X, LADO_Y] = [[1, -1, 0, 0], [0, 0, 1, -1]];
const pasosA = ({ x0, y0, ancho, pasos }, x, y) => { const [cx, cy] = [Math.round(x) - x0, Math.round(y) - y0]; return cx < 0 || cy < 0 || cx >= ancho || cy >= ancho ? -1 : pasos[cy * ancho + cx]; };

/** Hasta dónde llegan caminando los guerreros desde donde esperan. Sin murallas cerca no hace falta calcular nada: llegan a todos lados. Se rehace cuando cambia lo construido. */
function desdeSuLugar(estado, c, centro, radio) {
  if (c.rutas?.version !== estado.versionMapa || c.rutas.radio !== radio || c.rutas.x !== centro.x || c.rutas.y !== centro.y) {
    const hayMuralla = estado.construcciones.some((o) => cierra(o) && Math.abs(o.x - centro.x) <= radio && Math.abs(o.y - centro.y) <= radio);
    c.rutas = { version: estado.versionMapa, radio, x: centro.x, y: centro.y, campo: hayMuralla ? pasosDesde(estado, centro, radio) : null }; // `rutas` no se guarda con la partida
  }
  return c.rutas.campo;
}
const llega = (campo, e) => !campo || pasosA(campo, e.x, e.y) >= 0;

/** ¿Se puede ir derecho de un punto al otro? */
function despejado(estado, a, b) {
  const tramos = Math.ceil(distancia(a, b) / 0.35);
  for (let i = 1; i <= tramos; i++) if (!libre(estado, a.x + ((b.x - a.x) * i) / tramos, a.y + ((b.y - a.y) * i) / tramos)) return false;
  return true;
}

/** La casilla vecina por la que conviene seguir para rodear lo que tapa el paso. Null si no hay por dónde. Se recuerda un momento: no cambia en cada paso. */
function desvio(estado, s, meta) {
  if (s.via?.hasta > estado.tiempo && distancia(s, s.via) > 0.05) return s.via;
  const [x, y] = [Math.round(s.x), Math.round(s.y)];
  const radio = Math.ceil(distancia(s, meta)) + G.margen;
  // Al que no tiene por dónde se le buscaba el camino de nuevo en cada paso, que es la búsqueda más larga de todas. Mientras nada cambie, la respuesta es la misma.
  const busca = `${x},${y},${Math.round(meta.x)},${Math.round(meta.y)},${radio},${estado.versionMapa}`;
  const antes = sinCamino.get(s);
  if (antes?.busca === busca && antes.hasta > estado.tiempo) return null;
  const campo = pasosDesde(estado, meta, radio, { x, y });
  let mejor = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const pasos = pasosA(campo, x + dx, y + dy);
    if (pasos >= 0 && (!mejor || pasos < mejor.pasos)) mejor = { x: x + dx, y: y + dy, pasos };
  }
  s.via = mejor && { ...mejor, hasta: estado.tiempo + G.repiensa };
  if (!mejor) sinCamino.set(s, { busca, hasta: estado.tiempo + G.repiensa });
  return s.via;
}
const sinCamino = new WeakMap(); // guerrero -> la última búsqueda que no encontró por dónde

/** Un lugar cualquiera donde esperar, cerca del centro y sin pisar a un compañero. Si no encuentra, el centro mismo. */
function dondePararse(estado, centro, suyos) {
  const [cerca, lejos] = G.desparramo;
  for (let intento = 0; intento < 14; intento++) {
    const [angulo, r] = [azar(estado) * Math.PI * 2, cerca + azar(estado) * (lejos - cerca)];
    const [x, y] = [centro.x + Math.cos(angulo) * r, centro.y + Math.sin(angulo) * r];
    if (!libre(estado, x, y) || construccionEn(estado, Math.round(x), Math.round(y))) continue;
    if (suyos.some((o) => o.lugar && distancia(o.lugar, { x, y }) < G.aparte)) continue;
    return { x, y, cx: centro.x, cy: centro.y };
  }
  return { x: centro.x, y: centro.y, cx: centro.x, cy: centro.y };
}

/** ¿Es de las que se les marca un lugar? El cuartel manda ahí a sus guerreros; el siembraminas, sus minas. */
export const seLeMarca = (c) => Boolean(CONSTRUCCIONES[c.tipo].guardia || CONSTRUCCIONES[c.tipo].siembra);
/** Manda a los guerreros de una torre a esperar en un lugar de su zona, o marca dónde entierra sus minas. Tocando la torre misma, vuelve a ser todo a su alrededor. */
export function reunir(estado, c, x, y) {
  if (!seLeMarca(c)) return { ok: false, motivo: 'A esa torre no se le marca un lugar' };
  if (x === c.x && y === c.y) { delete c.reunion; return { ok: true }; }
  if (distancia({ x, y }, c) > atributos(c).alcance) return { ok: false, motivo: 'Está fuera de la zona de esa torre' };
  if (CONSTRUCCIONES[c.tipo].siembra) { if (!lugaresDeMina(estado, c, x, y).length) return { ok: false, motivo: 'Ahí no hay lugar para enterrar minas' }; }
  else if (!libre(estado, x, y)) return { ok: false, motivo: 'Ahí no se pueden parar' };
  c.reunion = { x, y };
  return { ok: true };
}

/** El más cercano, descontando los que ya tienen quien los atienda. */
function elegir(s, amenazas, encima) {
  let mejor = null;
  let menos = Infinity;
  for (const e of amenazas) {
    const cuesta = distancia(s, e) + (encima.get(e) ?? 0) * G.reparte;
    if (cuesta < menos) [mejor, menos] = [e, cuesta];
  }
  return mejor;
}

/** Camina hacia la meta hasta quedar a `hasta` de ella: derecho si puede, y si no, rodeando. */
function andar(estado, s, meta, paso, hasta = 0) {
  if (distancia(s, meta) <= hasta + 0.02) return;
  const derecho = despejado(estado, s, meta);
  const rumbo = derecho ? meta : desvio(estado, s, meta);
  if (!rumbo) return;
  const d = distancia(s, rumbo);
  if (d < 0.001) return;
  const f = Math.min(derecho ? d - hasta : d, paso) / d;
  const [x, y] = [s.x + (rumbo.x - s.x) * f, s.y + (rumbo.y - s.y) * f];
  if (libre(estado, x, y)) [s.x, s.y] = [x, y];
  else if (libre(estado, x, s.y)) s.x = x;
  else if (libre(estado, s.x, y)) s.y = y;
}

function pegar(estado, c, a, s, blanco, eventos) {
  s.golpeEn = estado.tiempo + 1 / a.cadencia;
  s.pegoEn = estado.tiempo;
  c.tiros = (c.tiros ?? 0) + 1;
  eventos.push({ tipo: 'tajoGuerrero', x: s.x, y: s.y, ax: blanco.x, ay: blanco.y });
  const tocados = a.radio ? estado.enemigos.filter((e) => e.vida > 0 && !e.dormida && !ENEMIGOS[e.tipo].vuela && distancia(e, s) <= a.radio) : [blanco];
  for (const e of tocados) alcanzar(estado, c, a, e, a.danio, eventos);
}

/** Los guerreros repartidos por casilla. La lista se renueva en cada paso de los guerreros, y entre uno y otro no se mueven: vale mientras sea la misma. */
const repartos = new WeakMap();
const COLUMNA = 4096;
function reparto(soldados) {
  let casillas = repartos.get(soldados);
  if (casillas?.cuantos === soldados.length) return casillas;
  repartos.set(soldados, casillas = new Map());
  casillas.cuantos = soldados.length;
  soldados.forEach((s, orden) => {
    const k = Math.floor(s.y / TRAMO) * COLUMNA + Math.floor(s.x / TRAMO);
    if (!casillas.has(k)) casillas.set(k, []);
    casillas.get(k).push({ s, orden });
  });
  return casillas;
}
const TRAMO = G.toque + 0.15; // hasta dónde toca un guerrero: con casillas de ese tamaño alcanza con mirar las nueve de alrededor

/** El guerrero que está tocando a ese enemigo, si hay alguno: es el que lo traba. */
export function guerreroJunto(estado, e) {
  if (!estado.soldados?.length) return null;
  const casillas = reparto(estado.soldados);
  const [cx, cy] = [Math.floor(e.x / TRAMO), Math.floor(e.y / TRAMO)];
  let primero = null; // si lo tocan varios, el que salió antes
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
    for (const g of casillas.get(y * COLUMNA + x) ?? []) if (g.s.vida > 0 && (!primero || g.orden < primero.orden) && distancia(g.s, e) <= TRAMO) primero = g;
  }
  return primero?.s ?? null;
}

/** Un golpe a un guerrero. Su escudo le saca algo a cada uno. */
export function daniarSoldado(estado, s, cantidad, eventos) {
  if (s.vida <= 0) return;
  const torre = porId(estado, s.de);
  s.vida -= Math.max(1, cantidad - (torre ? atributos(torre).bloqueo : 0));
  eventos.push({ tipo: s.vida > 0 ? 'golpeGuerrero' : 'guerreroCae', x: s.x, y: s.y });
}
