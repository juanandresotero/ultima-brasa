// La última parte de Expansión: el portal, los viajes, la vista en primera persona, las lágrimas de sol, los cofres y Ella.
import { CONSTRUCCIONES, ENEMIGOS, FINAL as F, HEROE } from '../datos.js';
import { entero } from './azar.js';
import { daniarConstruccion } from './combate.js';
import { bloqueada, construccionEn, distancia, indice, meteoritoEn, yacimientoEn } from './estado.js';
import { aprenderPoder, daniarHeroe, darPieza, vivo } from './heroe.js';
import { fuentesDeLuz } from './luz.js';
import { nivelEn, sortearEnemigo } from './mundo.js';
import { crearEnemigo } from './oleadas.js';
import { rutas } from './rutas.js';

const E = ENEMIGOS.ella;
const NUEVAS = ['escudo', 'casco', 'guantes', 'rodilleras']; // lo que traen los cofres, por turno

export const cruzoPortal = (estado) => Boolean(estado.portal?.cruzado);
export const ella = (estado) => estado.enemigos.find((e) => e.tipo === 'ella');

const libre = (estado, x, y) =>
  !bloqueada(estado, x, y) && !construccionEn(estado, x, y) && !yacimientoEn(estado, x, y) && !meteoritoEn(estado, x, y)
  && !estado.hogueras.some((h) => h.x === x && h.y === y) && !estado.hallazgos.some((h) => h.x === x && h.y === y);

/** La casilla libre más cercana a un punto, sin contar el punto mismo. */
export function alLado(estado, { x, y }, desde = 1) {
  for (let r = desde; r < 12; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && libre(estado, x + dx, y + dy) && rutas(estado)[indice(estado, x + dx, y + dy)] >= 0) return { x: x + dx, y: y + dy };
      }
    }
  }
  return { x, y };
}

/** Reparte `cuantos` lugares a los que se llega caminando, lejos del Núcleo y entre sí. Si no entran, se van juntando. */
export function repartir(estado, cuantos, lejos, separados, evitar = []) {
  const camino = rutas(estado);
  const lugares = [];
  for (let intento = 0; lugares.length < cuantos && intento < 20000; intento++) {
    const afloja = 1 - Math.min(0.9, intento / 8000);
    const [x, y] = [entero(estado, 2, estado.lado - 3), entero(estado, 2, estado.lado - 3)];
    if (!libre(estado, x, y) || camino[indice(estado, x, y)] < 0 || distancia({ x, y }, estado.nucleo) < lejos * estado.lado * afloja) continue;
    if ([...lugares, ...evitar].every((l) => distancia(l, { x, y }) >= separados * estado.lado * afloja)) lugares.push({ x, y });
  }
  return lugares;
}

/** Se abre junto a la última hoguera encendida y no se cierra más. */
export function abrirPortal(estado, eventos) {
  const ultima = estado.hogueras.reduce((a, b) => ((b.encendidaEn ?? 0) >= (a.encendidaEn ?? 0) ? b : a));
  estado.portal = { ...alLado(estado, ultima, 2), cruzado: false };
  eventos.push({ tipo: 'portal', x: estado.portal.x, y: estado.portal.y });
}

export function esconderLagrimas(estado) {
  estado.lagrimas = repartir(estado, F.lagrimas, 0.22, 0.24).map((l) => ({ ...l, tomada: false, avisada: false }));
  estado.cofres = repartir(estado, F.cofres, 0.12, 0.11, estado.lagrimas).map((c, i) => ({ ...c, ranura: NUEVAS[i % NUEVAS.length], abierto: false }));
}

/** Ella espera en el claro más abierto y alejado de tus luces. */
export function llamarElla(estado, eventos) {
  const luces = fuentesDeLuz(estado);
  const claro = ({ x, y }) => {
    let n = 0;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) n += !bloqueada(estado, x + dx, y + dy);
    return n + 2 * Math.min(20, ...luces.map((l) => distancia(l, { x, y })));
  };
  const lugar = repartir(estado, 40, 0.26, 0).reduce((a, b) => (claro(b) > claro(a) ? b : a));
  const e = crearEnemigo(estado, 'ella', lugar.x, lugar.y, 1);
  Object.assign(e, { dormida: true, rayoEn: 0, miraEn: 0, cargaHasta: 0, llamadas: 0 });
  estado.balas = [];
  eventos.push({ tipo: 'ellaEspera', x: e.x, y: e.y });
}

/** Lo que tapa la vista entre dos puntos: { monte } o { obra }, o null si se ven. */
export function tapa(estado, a, b) {
  const d = distancia(a, b);
  for (let s = 0.7; s < d - 0.6; s += 0.2) {
    const [x, y] = [Math.round(a.x + ((b.x - a.x) * s) / d), Math.round(a.y + ((b.y - a.y) * s) / d)];
    if (estado.terreno[indice(estado, x, y)] === 1) return { monte: true };
    const obra = construccionEn(estado, x, y);
    if (obra) return { obra };
  }
  return null;
}

/** Llegar al portal no alcanza para cruzarlo: avisa, y se decide. Avisa una vez por llegada: para que vuelva a hacerlo hay que alejarse.
 * Ya cruzado, entrar otra vez caminando desde arriba lleva a ver con sus ojos (`ya`). */
function llegarAlPortal({ portal }, h, eventos) {
  if (!h || !portal) return;
  const d = distancia(h, portal);
  if (d > F.seAleja) portal.lista = true;
  if (portal.lista === false || d > F.toca) return;
  if (portal.cruzado && (h.primera || !(h.dx || h.dy))) return; // cruzado, solo si lo lleva quien juega: pelear al lado no cuenta
  portal.lista = false;
  eventos.push({ tipo: 'anteElPortal', ya: Boolean(portal.cruzado), x: portal.x, y: portal.y });
}

/** Sale con el portal a la espalda, hacia donde haya más lugar para mirar. */
function salirDelPortal(estado, h) {
  const { x, y } = estado.portal;
  const tapado = (a, n) => { const [cx, cy] = [Math.round(x + Math.cos(a) * n), Math.round(y + Math.sin(a) * n)]; return bloqueada(estado, cx, cy) || construccionEn(estado, cx, cy); };
  const abierto = (a) => { let n = 1; while (n < 12 && !tapado(a, n)) n++; return n; };
  const lados = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2 - Math.PI);
  const mejor = lados.reduce((p, q) => (abierto(q) > abierto(p) ? q : p));
  const lugar = abierto(mejor) > 2 ? { x: x + Math.cos(mejor) * F.sale, y: y + Math.sin(mejor) * F.sale } : { x: h.x, y: h.y };
  Object.assign(h, { ...lugar, antesX: lugar.x, antesY: lugar.y, mirando: mejor });
}

export function cruzarPortal(estado) {
  const { portal } = estado;
  if (!portal || !vivo(estado)) return { ok: false, motivo: 'No hay portal que cruzar' };
  salirDelPortal(estado, vivo(estado));
  if (!portal.cruzado) Object.assign(portal, { cruzado: true, cruzadoEn: estado.tiempo, recien: true });
  return { ok: true };
}

/** Recién cruzado se lo deja mirar un rato antes de festejar y dar la misión que sigue. */
export const miroDelOtroLado = (estado) => cruzoPortal(estado) && !(estado.tiempo < estado.portal.cruzadoEn + F.pasea);

export function pasoFinal(estado, dt, eventos) {
  const h = vivo(estado);
  llegarAlPortal(estado, h, eventos);
  if (!cruzoPortal(estado)) return;
  if (estado.portal.recien && estado.tiempo >= estado.portal.cruzadoEn + F.calla) { // primero mira, después habla
    delete estado.portal.recien;
    eventos.push({ tipo: 'portalCruzado', x: estado.heroe.x, y: estado.heroe.y });
  }
  if (h) buscar(estado, h, eventos);
  volarBalas(estado, dt, h, eventos);
  const e = ella(estado);
  if (e) pasoElla(estado, e, h, dt, eventos);
  else if (estado.balas) {
    estado.fase = 'victoria';
    eventos.push({ tipo: 'fin', fase: 'victoria' });
  }
}

function buscar(estado, h, eventos) {
  // Desde arriba no se alcanza ni lo uno ni lo otro: hay que ir con sus ojos.
  for (const l of estado.lagrimas ?? []) {
    if (l.tomada) continue;
    const d = distancia(l, h);
    if (!l.avisada && d < F.guardia.radio) {
      l.avisada = true;
      for (let i = 0; i < F.guardia.cuantos; i++) {
        const a = (i / F.guardia.cuantos) * Math.PI * 2;
        const [x, y] = [Math.round(l.x + Math.cos(a) * 3), Math.round(l.y + Math.sin(a) * 3)];
        const lugar = bloqueada(estado, x, y) || construccionEn(estado, x, y) ? l : { x, y };
        crearEnemigo(estado, sortearEnemigo(estado, l.x, l.y), lugar.x, lugar.y, nivelEn(estado, l.x, l.y));
      }
      eventos.push({ tipo: 'guardia', x: l.x, y: l.y });
    }
    if (d > F.toca || !h.primera) continue;
    l.tomada = true;
    eventos.push({ tipo: 'lagrima', x: l.x, y: l.y, faltan: estado.lagrimas.filter((o) => !o.tomada).length });
    aprenderPoder(estado, l, eventos);
  }
  for (const c of estado.cofres ?? []) {
    if (c.abierto || !h.primera || distancia(c, h) > F.toca) continue;
    c.abierto = true;
    c.giro = Math.atan2(h.y - c.y, h.x - c.x); // se abre de frente a quien lo abre: la tapa queda del otro lado
    eventos.push({ tipo: 'cofre', x: c.x, y: c.y, texto: darPieza(estado, c, { ranura: c.ranura, minimo: F.gradoCofre }) });
  }
}

function pasoElla(estado, e, h, dt, eventos) {
  e.antesX = e.x;
  e.antesY = e.y;
  const d = h ? distancia(e, h) : Infinity;
  if (d > (e.dormida ? E.despierta : E.pierde)) {
    if (!e.dormida) e.dormida = true;
    e.vida = Math.min(e.vidaMax, e.vida + e.vidaMax * E.cura * dt);
    e.cargaHasta = 0;
    return;
  }
  if (e.dormida) {
    Object.assign(e, { dormida: false, rayoEn: estado.tiempo + 2, miraEn: estado.tiempo + 7 });
    eventos.push({ tipo: 'ellaDespierta', x: e.x, y: e.y });
  }
  const furiosa = e.vida < e.vidaMax / 2;

  // Junta fuerza unos segundos y después mira: solo salva tener algo en el medio.
  if (e.cargaHasta) {
    if (estado.tiempo < e.cargaHasta) return;
    e.cargaHasta = 0;
    e.miraEn = estado.tiempo + (furiosa ? E.mirada.cada * 0.7 : E.mirada.cada);
    const escudo = tapa(estado, e, h);
    if (escudo?.obra) daniarConstruccion(estado, escudo.obra, E.mirada.obra * e.fuerza, eventos);
    eventos.push({ tipo: 'ellaMira', x: e.x, y: e.y, ax: h.x, ay: h.y, cubierto: Boolean(escudo) });
    if (!escudo) daniarHeroe(estado, E.mirada.danio * e.fuerza, eventos);
    return;
  }
  if (estado.tiempo >= e.miraEn) {
    e.cargaHasta = estado.tiempo + E.mirada.carga;
    eventos.push({ tipo: 'ellaCarga', x: e.x, y: e.y });
    return;
  }

  // Llama a los suyos al perder cada cuarto de vida.
  if (e.llamadas < 3 && e.vida < e.vidaMax * (0.75 - e.llamadas * 0.25)) {
    e.llamadas++;
    for (let i = 0; i < E.llama; i++) {
      const lugar = alLado(estado, { x: Math.round(e.x), y: Math.round(e.y) }, 2 + (i % 2));
      crearEnemigo(estado, i % 2 ? 'rapido' : 'comun', lugar.x, lugar.y, 2);
    }
    eventos.push({ tipo: 'ellaLlama', x: e.x, y: e.y });
  }

  if (d > E.lejos) {
    // Flota: nada le corta el paso.
    e.x += ((h.x - e.x) / d) * E.velocidad * dt;
    e.y += ((h.y - e.y) / d) * E.velocidad * dt;
  }
  if (estado.tiempo >= e.golpeEn) {
    e.golpeEn = estado.tiempo + E.golpe.cada;
    // Aplasta lo construido que tenga debajo: ningún refugio dura para siempre.
    for (const c of [...estado.construcciones]) if (distancia(c, e) < E.cuerpo + 0.5) daniarConstruccion(estado, c, E.golpe.obra * e.fuerza, eventos);
    if (d < E.golpe.alcance) daniarHeroe(estado, E.golpe.danio * e.fuerza, eventos, e);
  }
  if (estado.tiempo >= e.rayoEn) {
    e.rayoEn = estado.tiempo + (furiosa ? E.bala.cada * 0.65 : E.bala.cada);
    const a = Math.atan2(h.y - e.y, h.x - e.x);
    for (const desvio of furiosa ? [-0.22, 0, 0.22] : [0]) {
      const [cx, cy] = [Math.cos(a + desvio), Math.sin(a + desvio)];
      estado.balas.push({ x: e.x + cx, y: e.y + cy, vx: cx * E.bala.velocidad, vy: cy * E.bala.velocidad, hasta: estado.tiempo + E.bala.dura, fuerza: e.fuerza });
    }
    eventos.push({ tipo: 'ellaTira', x: e.x, y: e.y });
  }
}

/** Sus disparos vuelan despacio: se esquivan, se frenan con el escudo o chocan contra lo construido. */
function volarBalas(estado, dt, h, eventos) {
  if (!estado.balas?.length) return;
  estado.balas = estado.balas.filter((b) => {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const [x, y] = [Math.round(b.x), Math.round(b.y)];
    const obra = construccionEn(estado, x, y);
    const pega = h && distancia(b, h) < 0.6;
    if (pega) daniarHeroe(estado, E.bala.danio * b.fuerza, eventos, null, { x: b.x - b.vx, y: b.y - b.vy });
    else if (obra) daniarConstruccion(estado, obra, E.bala.obra * b.fuerza, eventos);
    const sigue = !pega && !obra && estado.tiempo < b.hasta && estado.terreno[indice(estado, x, y)] !== 1;
    if (!sigue) eventos.push({ tipo: 'balaRota', x: b.x, y: b.y });
    return sigue;
  });
}

/** Adónde puede viajar el héroe: a cualquiera de tus luces, y al portal. */
export const destinos = (estado) => [
  ...fuentesDeLuz(estado).map((c) => ({ x: c.x, y: c.y, que: c.tipo, nombre: CONSTRUCCIONES[c.tipo].nombre })),
  ...(estado.portal ? [{ x: estado.portal.x, y: estado.portal.y, que: 'portal', nombre: 'Portal' }] : []),
];

export function viajar(estado, x, y, eventos = []) {
  const h = vivo(estado);
  if (!cruzoPortal(estado)) return { ok: false, motivo: 'Se aprende al cruzar el portal' };
  if (!h) return { ok: false, motivo: 'Tu héroe está caído' };
  if (estado.tiempo < (h.listo.viaje ?? 0)) return { ok: false, motivo: `Podés viajar de nuevo en ${Math.ceil(h.listo.viaje - estado.tiempo)} s` };
  if (!destinos(estado).some((d) => d.x === x && d.y === y)) return { ok: false, motivo: 'Solo se viaja a tus luces o al portal' };
  const lugar = alLado(estado, { x, y });
  Object.assign(h, { ...lugar, antesX: lugar.x, antesY: lugar.y });
  h.listo.viaje = estado.tiempo + HEROE.viaje;
  eventos.push({ tipo: 'viaje', ...lugar });
  return { ok: true };
}

/** Cambia entre ver el mapa desde arriba y ver con los ojos del héroe. Con sus ojos, todo es a mano. */
export function cambiarCamara(estado, primera) {
  const h = estado.heroe;
  if (!cruzoPortal(estado)) return { ok: false, motivo: 'Se aprende al cruzar el portal' };
  Object.assign(h, { primera: Boolean(primera), dx: 0, dy: 0, ataca: false });
  return { ok: true };
}

