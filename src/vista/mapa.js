import { CONSTRUCCIONES, ENEMIGOS, GUERREROS, HEROE, MAPA } from '../datos.js';
import { alturaBomba } from '../reglas/bombas.js';
import { atributos } from '../reglas/atributos.js';
import { construccionEn, porPoner, yacimientoEn } from '../reglas/estado.js';
import { radioAura } from '../reglas/auras.js';
import { casillasDe, esCorazon, minaDe, vetaDe } from '../reglas/yacimientos.js';
import { avanceObra } from '../reglas/obra.js';
import { iluminada, radioLuz, radioNube } from '../reglas/luz.js';
import { cargas, enEsplendor, seAviva } from '../reglas/nucleo.js';
import { agrupar, barra, COLOR, figura, hacia, medio, poligono, T } from './base.js';
import { CRIATURAS, CUADROS, GUERRERO, TAM_ENEMIGO } from './criaturas.js';
import { dibujarCaidos } from './botin.js';
import { alDescubierto } from '../reglas/eterna.js';
import { GUARDIANES } from '../datos-guardianes.js';
import { TURNO } from '../datos-semijefes.js';
import { COLOR_GOLPE, GOLPE_QUE_BARRE } from './semijefes.js';
import { amparado } from '../reglas/combate.js';
import { contorno } from './luz-sol.js';
import { dibujarCelda, dibujarEspejos, dibujarPorton } from './carcel.js';
import { dibujarBoca, dibujarCueva, dibujarSalida, efectoAliento, enElAire, marcarLugares } from './cueva.js';
import { madriguerasDespiertas } from '../reglas/madrigueras.js';
import { cartaTirada, descubrimiento, respirar } from './hallazgos.js';
import { EFECTOS_HEREDADO } from './heredado.js';
import { EFECTOS_ESENCIA } from './esencias.js';
import { IMBUIR } from '../datos-imbuir.js';
import { dibujarAltar, EFECTOS_LLAMA } from './imbuir.js';
import { dibujarDerrumbes, dibujarEscombros } from './derrumbes.js';
import { dibujarMuertes } from './muertes.js';
import { dibujarPantanos } from './pantanos.js';
import { animarConstruccion, destellarCristal, succionar } from './dibujos.js';
import { marcarYacimiento } from './recursos-mapa.js';
import { dibujarLlavera, dibujarMano } from './encuentros.js';
import { alasSueltas } from '../reglas/vuelo.js';
import { dibujarLlamado } from './llamados.js';
import { dibujarPeligros, dibujarPeligrosAltos, efectoPeligro } from './peligros-mapa.js';
import { dibujarAlas, dibujarBolsa, dibujarHeroe, dibujarMascota, lugar } from './heroe.js';
import { PODER_MAPA } from './poderes-mapa.js';
import { dueno } from '../reglas/dueno.js';
import { caeEclipse, dibujarFaro, dibujarPartes, marcarEclipse } from './faro.js';
import { lucesPrendidas } from './resplandores.js';
import { dibujarOjos } from './oscuridad.js';
import { dibujarAire, dibujarVida } from './vida-mapa.js';
import { dibujarSimbolos } from './simbolos.js';

/** Mancha de luz con borde suave, para teñirla y repetirla. */
/** Cuánto va corrida la mina hacia su yacimiento: queda mitad afuera y mitad adentro, a su salida. */
function haciaSuVeta(estado, c) {
  const veta = vetaDe(estado, c);
  const lado = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => yacimientoEn(estado, c.x + dx, c.y + dy) === veta);
  return lado && veta ? [lado[0] * T * 0.3, lado[1] * T * 0.3] : undefined;
}

export function crearLuz(escena) {
  if (escena.textures.exists('luz')) return;
  const lienzo = escena.textures.createCanvas('luz', 256, 256);
  const ctx = lienzo.getContext();
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  lienzo.refresh();
}

/** `v.ver(x, y)` dice si una casilla entra en pantalla: lo que no se ve no se dibuja. */
export function dibujar(capas, estado, v) {
  const { bajo, obras, bichos, luces, frente, oscuridad, ambiente, modelos, criaturas, destellos } = capas;
  destellos.clear();
  bajo.clear();
  obras.clear();
  bichos.clear();
  frente.clear();
  const { ver, reloj } = v;
  modelos.empezar();
  capas.meteoros.empezar();
  // Un yacimiento es un macizo: cada una de sus casillas lleva su pedazo de bosque o de roca, y la marca (si le falta su mina o si ya se trabaja) es del macizo entero.
  for (const y of estado.yacimientos) {
    let mina; // la que lo trabaja: se busca recién si alguna de sus casillas está en pantalla
    for (const i of casillasDe(estado, y)) {
      const px = i % estado.lado;
      const py = (i - px) / estado.lado;
      if (!ver(px, py) || estado.casillas[i]) continue;
      mina = mina === undefined ? minaDe(estado, y) ?? null : mina;
      const claro = [i - 1, i + 1, i - estado.lado, i + estado.lado].some((j) => estado.casillas[j]?.recurso); // donde está la mina se abre un claro: es la salida
      modelos.macizo(y.tipo, px, py, !claro && esCorazon(estado, y, i), y.tipo === 'madera' && !v.lejos ? Math.sin(reloj * 1.3 + px * 0.7 + py * 0.4) * 0.022 : 0, claro ? 0.62 : 1, Boolean(mina));
      if (y.tipo === 'cristal') destellarCristal(obras, px, py, reloj);
      if (mina && !v.lejos && iluminada(estado, mina.x, mina.y)) succionar(obras, px, py, mina, y.tipo, reloj); // de cada casilla sale lo que la mina se lleva
    }
    if (mina !== undefined) marcarYacimiento(bajo, obras, estado, y, mina, reloj, v.lejos);
  }
  for (const h of estado.hallazgos ?? []) {
    if (!h.visto || !ver(h.x, h.y) || construccionEn(estado, h.x, h.y)) continue;
    const altar = h.que === 'altar';
    modelos.hallado(altar ? 'altar' : 'ruina', h.x, h.y);
    if (altar) modelos.hallado('cristalAltar', h.x, h.y, { sube: 10 + Math.sin(reloj * 1.7 + h.x) * 2.5 });
    if (!v.lejos) respirar(destellos, h, reloj);
  }
  for (const h of estado.hogueras ?? []) if (!h.encendida && ver(h.x, h.y)) { if (h.pozo) dibujarPozo(bajo, frente, h, reloj); else modelos.hallado('apagada', h.x, h.y); }
  const visibles = estado.construcciones.filter((c) => ver(c.x, c.y)).sort((a, b) => a.y - b.y);
  ambiente.dibujar(estado, visibles, v);
  dibujarEscombros(bajo, v.efectos.lista, ver);
  for (const s of estado.suelo ?? []) if (ver(s.x, s.y)) dibujarSuelo(bajo, s, estado, reloj);
  for (const z of estado.zonas ?? []) dibujarZona(capas, z, estado, reloj);
  if (v.dios) dibujarMira(frente, v.dios, reloj);
  if (seAviva(estado) && enEsplendor(estado) && ver(estado.nucleo.x, estado.nucleo.y)) dibujarEsplendor(frente, destellos, estado.nucleo, reloj);
  if (seAviva(estado) && cargas(estado) > 0 && ver(estado.nucleo.x, estado.nucleo.y)) dibujarDesborde(frente, destellos, estado.nucleo, reloj);
  for (const c of visibles) {
    modelos.construccion(estado, c, v.efectos.apuntado.get(c.id) ?? -Math.PI / 2, v.efectos.tiros.get(c.id), c.veta === undefined ? undefined : haciaSuVeta(estado, c));
    if (c.obra) dibujarObra(frente, c, avanceObra(estado, c), reloj);
    else animarConstruccion(obras, c, v);
    if (!v.lejos && !c.obra && estado.raras?.includes(c.tipo)) dibujarRareza(destellos, c, reloj);
  }
  modelos.terminar();
  if (!v.lejos) { dibujarVida(obras, frente, v.vida, ver); dibujarAire(obras, estado, v.vista, reloj); }
  dibujarLuces(luces, estado, visibles, v);
  oscuridad.dibujar(frente, v, estado);
  dibujarPantanos(bajo, frente, estado, v);
  for (const h of estado.hallazgos ?? []) if (h.sinLeer && ver(h.x, h.y)) cartaTirada(frente, h, reloj);
  for (const m of estado.meteoritos) if (ver(m.x, m.y) && !(estado.tiempo < m.cae)) { surcoMeteorito(bajo, m, reloj); dibujarMeteorito(frente, m, reloj); capas.meteoros.clavada(m, reloj); }
  // En las islas no hay portones: del puente que falta no se ve nada, y el que ya se tendió es de luz.
  if (estado.islas) { for (const p of estado.puertas) if (p.abierta) dibujarPuente(bajo, destellos, p, reloj, ver); }
  else for (const p of estado.puertas ?? []) if (!p.abierta) dibujarPorton(frente, p, reloj, ver);
  dibujarEspejos(capas, estado, v);
  if (estado.cueva && ver(estado.cueva.x, estado.cueva.y)) dibujarBoca(frente, estado.cueva, reloj);
  // Las cuevas de la pared que ya se descubrieron: despiertas, en rojo; a oscuras, dormidas.
  for (const m of estado.madrigueras ?? []) if (m.vista && ver(m.x, m.y)) dibujarBoca(frente, { ...m, vencida: !madriguerasDespiertas(estado).includes(m) }, reloj, 0xff5a45, 0xff8a70);
  if (estado.huella) {
    if (ver(estado.entrada.x, estado.entrada.y)) dibujarSalida(obras, estado.entrada, reloj);
    dibujarPeligros(bajo, estado, v);
    dibujarCueva(frente, estado, v);
  }
  dibujarCaidos(frente, estado, v);
  criaturas.empezar();
  dibujarFaro(capas, estado, v);
  dibujarCelda(capas, estado, v);
  if (estado.partes) dibujarPartes(capas, estado, v);
  const cierra = dueno(estado)?.carga;
  if (cierra?.que === 'eclipse') marcarEclipse(frente, cierra, estado.tiempo); // se ve aunque él esté lejos
  const guerreros = [...(estado.soldados ?? []), ...(estado.salvados ?? [])];
  const otros = [...guerreros, ...[estado.llavera, estado.mano].filter(Boolean)];
  v.efectos.censar(otros.length ? [...estado.enemigos, ...otros] : estado.enemigos);
  for (const s of guerreros) if (ver(s.x, s.y)) dibujarGuerrero(criaturas, frente, estado, s, v);
  v.multitud = estado.enemigos.length > MULTITUD && estado.enemigos.filter((e) => ver(e.x, e.y)).length > MULTITUD;
  for (const e of estado.enemigos) if (ver(e.x, e.y)) dibujarEnemigo(criaturas, frente, estado, e, v);
  dibujarCadenas(frente, estado, ver);
  dibujarMuertes(criaturas, frente, destellos, v.efectos.lista, ver);
  dibujarDerrumbes(criaturas, frente, destellos, v.efectos.lista, ver, modelos.puesta);
  if (estado.piedra && !estado.piedra.rota) dibujarPiedra(frente, estado.piedra, reloj);
  if (estado.altar && ver(estado.altar.x, estado.altar.y)) dibujarAltar(frente, destellos, estado.altar, estado.heroe?.imbuir?.llamas, reloj);
  if (estado.portal) dibujarPortal(frente, estado.portal, reloj);
  if (estado.salida && estado.episodio !== 2) dibujarPortal(frente, estado.salida, reloj, true);
  for (const l of estado.lagrimas ?? []) if (!l.tomada && ver(l.x, l.y)) dibujarLagrima(frente, l, reloj);
  for (const d of estado.dardos ?? []) if (ver(d.x, d.y)) dibujarDardo(frente, d);
  if (estado.huella) dibujarPeligrosAltos(frente, estado, v);
  if (estado.heroe?.llamado) dibujarLlamado(frente, estado.heroe.llamado, reloj);
  for (const b of estado.balas ?? []) frente.fillStyle(COLOR.mal, 0.35).fillCircle(medio(b.x), medio(b.y), 13).fillStyle(COLOR.claro).fillCircle(medio(b.x), medio(b.y), 6);
  for (const d of estado.destellos ?? []) dibujarDestello(frente, d, reloj);
  for (const b of estado.bombas ?? []) dibujarBomba(frente, b, reloj);
  const alas = alasSueltas(estado);
  if (alas && ver(alas.x, alas.y)) dibujarAlas(capas, alas, reloj);
  dibujarLlavera(capas, estado, v);
  dibujarMascota(capas, estado, v);
  dibujarHeroe(capas, estado, v);
  dibujarMano(capas, estado, v);
  criaturas.terminar();
  for (const b of estado.bolsas) if (ver(b.x, b.y)) dibujarBolsa(frente, b, reloj);
  capas.avisos.empezar();
  for (const c of visibles) { dibujarMedidores(frente, c); if (c.progreso.pendientes.length && !c.como) (c.progreso.propio ? dibujarSube : dibujarEspera)(capas.avisos, c, reloj, v.lejos); }
  capas.avisos.terminar();
  for (const e of v.efectos.lista) if (e.edad >= 0) e.clase === 'poder' ? dibujarPoder(capas, estado, e, v) : e.clase === 'impacto' ? capas.meteoros.impacto(e.datos, e.edad, destellos) : EFECTOS[e.clase](e.clase === 'quemadura' ? bajo : frente, e.datos, e.edad / e.dura, destellos);
  capas.meteoros.terminar();
  if (estado.fase === 'dia') dibujarAmenaza(frente, estado, reloj);
  if (estado.heroe) dibujarSimbolos(frente, estado, v);
  if (v.elegida) dibujarSeleccion(frente, estado, v.elegida);
  if (v.venta && CONSTRUCCIONES[v.venta.tipo].costo) {
    frente.fillStyle(COLOR.mal, 0.35).fillRect(v.venta.x * T, v.venta.y * T, T, T);
    frente.lineStyle(2, COLOR.mal).strokeRect(v.venta.x * T, v.venta.y * T, T, T);
  }
  if (v.vistaPrevia) dibujarVistaPrevia(frente, estado, v.vistaPrevia);
}

/** Un poder del héroe, con el dibujo suyo. Los que lo envuelven van con él. */
function dibujarPoder({ frente, destellos, bajo }, estado, { datos: d, edad, dura }, v) {
  const { ver, sigue } = PODER_MAPA[d.id];
  const enPuntos = (p) => ({ x: medio(p.x), y: medio(p.y) });
  const [x, y] = sigue && estado.heroe ? lugar(estado.heroe, v.mezcla) : [medio(d.x), medio(d.y)];
  ver({ g: frente, luz: destellos, bajo, x, y, r: (d.radio ?? 0) * T }, { ...d, de: enPuntos(d.de), blancos: d.blancos.map(enPuntos) }, edad / dura);
}

// Color del resplandor. En Expansión solo brilla lo que da luz; en las noches de Oleadas, también las torres.
/** Un pozo de esencia oscura: un agujero negro en la piedra, con el borde que late. Mientras se defiende, late rápido y le sube humo. */
function dibujarPozo(bajo, frente, h, reloj) {
  const [x, y] = [medio(h.x), medio(h.y)];
  const despierto = Boolean(h.oleadas) && !h.oleadas.vencida;
  const late = 0.5 + 0.5 * Math.sin(reloj * (despierto ? 6 : 1.6));
  bajo.fillStyle(0x05020a, 0.96).fillEllipse(x, y, 64, 42);
  for (let i = 0; i < 3; i++) bajo.lineStyle(3 - i * 0.7, despierto ? 0xc04be0 : 0x8a4be0, (0.8 - i * 0.22) * (0.5 + 0.5 * late)).strokeEllipse(x, y, 68 + i * 15 + late * 5, 45 + i * 10 + late * 3);
  const jirones = despierto ? 8 : 3;
  for (let i = 0; i < jirones; i++) {
    const k = (reloj * (despierto ? 0.5 : 0.2) + i / jirones) % 1;
    frente.fillStyle(0x7a3cd0, 0.5 * (1 - k)).fillCircle(x + Math.sin(i * 2.4 + reloj) * 18, y - k * (despierto ? 76 : 40), 6 * (1 - k * 0.6));
  }
}

/** Un puente de luz ya tendido: cada casilla, tibia, y un brillo que lo recorre. */
function dibujarPuente(bajo, destellos, { casillas }, reloj, ver) {
  for (const [i, c] of casillas.entries()) {
    if (!ver(c.x, c.y)) continue;
    const [x, y] = [medio(c.x), medio(c.y)];
    bajo.fillStyle(0xfff0c8, 0.2).fillRect(x - T / 2, y - T / 2, T, T);
    bajo.lineStyle(1, 0xffe2a1, 0.28).strokeRect(x - T / 2 + 1, y - T / 2 + 1, T - 2, T - 2);
    destellos.fillStyle(0xffd27a, 0.05 + 0.05 * Math.sin(reloj * 2.2 - i * 0.35)).fillRect(x - T / 2, y - T / 2, T, T);
  }
}

// Reutiliza las mismas imágenes en cada cuadro en vez de crear nuevas.
function dibujarLuces(grupo, estado, visibles, { oscuridad, reloj }) {
  const fuerza = estado.modo === 'expansion' ? 0.15 : 0.3 * oscuridad;
  const encendidas = fuerza > 0.01 ? lucesPrendidas(estado, visibles, fuerza) : [];
  while (grupo.getLength() < encendidas.length) grupo.create(0, 0, 'luz').setBlendMode(Phaser.BlendModes.ADD).setDepth(6);
  for (const [i, imagen] of grupo.getChildren().entries()) {
    imagen.setVisible(i < encendidas.length);
    if (i >= encendidas.length) continue;
    const l = encendidas[i];
    const tamanio = l.radio * 2 * (1 + Math.sin(reloj * 4 + l.fase) * 0.03);
    imagen.setPosition(medio(l.x), medio(l.y)).setDisplaySize(tamanio, tamanio).setTint(l.color).setAlpha(l.fuerza);
  }
}

const VUELO = 24; // a qué altura se dibujan los que vuelan, como el héroe
const MULTITUD = 60; // con más que estos a la vista, lo chiquito se dibuja más simple
const ENEMIGO_GRANDE = new Set(['jefe', 'ella', 'eterna', 'dueno', ...Object.keys(GUARDIANES), ...TURNO]);
const SEGUNDOS_GOLPE = 1; // cada cuánto pega un enemigo: al pegar, se abalanza
const TAJO = 0.28; // segundos que dura, a la vista, el golpe de un guerrero
const POSES_TAJO = 3; // en cuántos dibujos se reparte

/** Un guerrero del cuartel: camina con su paso, mira al que enfrenta, baja la espada al pegar y muestra su vida si está herido. */
function dibujarGuerrero(criaturas, frente, estado, s, { mezcla, efectos }) {
  const [cx, cy] = [s.antesX + (s.x - s.antesX) * mezcla, s.antesY + (s.y - s.antesY) * mezcla];
  const yo = efectos.cuerpo(s, cx, cy);
  const avance = Math.hypot(cx - yo.x, cy - yo.y);
  if (avance < 2) yo.paso = (yo.paso + (avance / GUERRERO.zancada) * CUADROS) % CUADROS;
  yo.quieto = avance > 0.0004 ? 0 : yo.quieto + 1;
  const camina = yo.quieto < 5;
  if (s.vida < yo.vida - s.vidaMax * 0.012) yo.golpe = 0;
  const lado = estado.tiempo - (s.pegoEn ?? -9) < 1.5 ? s.lado ?? 1 : efectos.mirarA(s.id, camina ? cx - yo.x : 0, s.lado ?? 1);
  Object.assign(yo, { x: cx, y: cy, vida: s.vida });
  const f = camina ? Math.floor(yo.paso) : 0;
  const tajo = Math.min(1, Math.max(0, 1 - (estado.tiempo - (s.pegoEn ?? -9)) / TAJO)); // con tope: de acá sale el nombre de su dibujo, y sin él una hora rara fabricaba uno nuevo por cuadro
  const pose = Math.ceil(tajo * POSES_TAJO);
  const nace = Math.min(1, yo.nace / 0.4);
  const [x, y] = [medio(cx) + lado * tajo * 5, medio(cy)];
  criaturas.criatura(`g-${f}-${pose}`, (c) => GUERRERO.pintar(c, f, pose / POSES_TAJO), x, y, lado, GUERRERO.tam, { sx: 1, sy: 0.3 + 0.7 * nace, alfa: nace, blanco: yo.golpe < 0.07, tinte: null, vuelco: 0 });
  if (s.vida < s.vidaMax) {
    frente.fillStyle(0x0b0d0e, 0.75).fillRect(x - 10, y - 30, 20, 4);
    frente.fillStyle(COLOR.vida, 1).fillRect(x - 9, y - 29, 18 * Math.max(0, s.vida / s.vidaMax), 2);
  }
}

/** Los eslabones entre los que comparten una cadena de los grilletes. */
function dibujarCadenas(g, estado, ver) {
  const atados = estado.enemigos.filter((e) => e.vida > 0 && e.cadena?.hasta > estado.tiempo);
  if (!atados.length) return;
  for (const grupo of agrupar(atados, (e) => e.cadena.id).values()) for (let i = 1; i < grupo.length; i++) {
    const [a, b] = [grupo[i - 1], grupo[i]];
    if (!ver(a.x, a.y) && !ver(b.x, b.y)) continue;
    const n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 3));
    for (let k = 0; k <= n; k++) g.lineStyle(1.5, k % 2 ? 0x3fcf8e : 0xc8ffe2, 0.85).strokeEllipse(medio(a.x + ((b.x - a.x) * k) / n), medio(a.y + ((b.y - a.y) * k) / n) + 8 + Math.sin((k / n) * Math.PI) * 5, 5.2, 5.2, 8); // con ocho lados alcanza: son cientos, y chiquitos
  }
}

function dibujarEnemigo(criaturas, frente, estado, e, { mezcla, reloj, efectos, multitud }) {
  if (ENEMIGOS[e.tipo].amo) return dibujarAmo(criaturas, frente, estado, e, { mezcla, reloj, efectos });
  const { r, ojos, mirada, pintar, zancada, aleteo } = CRIATURAS[e.tipo];
  const carga = ENEMIGOS[e.tipo].guardian || ENEMIGOS[e.tipo].semi ? e.carga : e.apunta; // prepara un golpe
  const cuidado = ENEMIGOS[e.tipo].amparo && amparado(estado, e);
  const [cx, cy] = [e.antesX + (e.x - e.antesX) * mezcla, e.antesY + (e.y - e.antesY) * mezcla];
  const yo = efectos.cuerpo(e, cx, cy);
  // El paso sale de lo que de verdad avanzó: los pies no patinan ni cuando se frena ni cuando el juego va rápido.
  const avance = Math.hypot(cx - yo.x, cy - yo.y);
  if (avance < 2) yo.paso = (yo.paso + (avance / zancada) * CUADROS) % CUADROS;
  yo.quieto = avance > 0.0004 ? 0 : yo.quieto + 1;
  const camina = yo.quieto < 5;
  const lado = efectos.mirarA(e.id, (aleteo || e.apunta) && e.sigue ? estado.heroe.x - cx : camina ? cx - yo.x : 0, Math.sign(estado.nucleo.x - e.x) || 1);
  if (e.vida < yo.vida - e.vidaMax * 0.012) yo.golpe = 0;
  Object.assign(yo, { x: cx, y: cy, vida: e.vida });
  const f = carga ? Math.floor(reloj * 10) % CUADROS : aleteo ? Math.floor(reloj * aleteo + e.id) % CUADROS : ENEMIGOS[e.tipo].velocidad ? (camina ? Math.floor(yo.paso) : 0) : Math.floor(reloj * 5 + e.id) % CUADROS; // lo que no camina, late
  // Gestos: brota del suelo al nacer, se aplasta y se enciende cuando le pegan, respira si está quieto y se abalanza al pegar.
  const nace = Math.min(1, yo.nace / 0.5);
  const dolor = Math.max(0, 1 - yo.golpe / 0.24);
  const ataque = camina ? 0 : Math.sin(Math.max(0, Math.min(1, (SEGUNDOS_GOLPE - (e.golpeEn - estado.tiempo)) / 0.3)) * Math.PI);
  const respira = camina ? 0 : Math.sin(reloj * 3 + e.id) * 0.025;
  const helado = e.frenadoHasta > estado.tiempo;
  const recuerdo = (estado.episodio ?? 1) > 1 && Boolean(ENEMIGOS[e.tipo].guardian) && e.tipo !== 'dueno'; // el Dueño es él mismo, no un recuerdo
  const gesto = {
    sx: 1 + dolor * 0.16 - respira * 0.6, sy: (1 - dolor * 0.14 + respira) * (aleteo ? 1 : 0.25 + 0.75 * nace * (2 - nace)),
    // En la cárcel, los que cuidan las hogueras son recuerdos de los que ya liberaste: se los ve violetas y a medio borrar, no como eran.
    alfa: nace * (recuerdo ? 0.74 : 1), blanco: yo.golpe < 0.07, tinte: helado ? 0xa9dcff : e.embiste?.sale > estado.tiempo ? 0xff9a88 : cuidado ? 0xcfb0ff : e.rendida ? 0x9a8cb0 : recuerdo ? 0x9d86ff : estado.episodio === 2 ? 0xd9a8c8 : null, vuelco: lado * ataque * 0.16,
  };
  const aire = carga?.que && enElAire(e, estado.tiempo);
  if (carga?.que && carga.que !== 'eclipse') marcarLugares(frente, carga, estado.tiempo);
  if (aire) frente.fillStyle(0x000000, 0.4).fillEllipse(aire.x, aire.y + 14, r * 2, r * 0.8);
  const x = aire ? aire.x : medio(cx) + lado * ataque * 8;
  const y = aire ? aire.y - aire.alto : medio(cy) - (aleteo ? VUELO + Math.sin(reloj * 3 + e.id) * 4 : 0);
  if (aleteo) frente.fillStyle(0x000000, 0.35 * nace).fillEllipse(x, medio(cy) + 14, r * 1.8, r * 0.75);
  const tam = (CRIATURAS[e.tipo].tam ?? TAM_ENEMIGO) * (e.rendida ? 0.55 : 1);
  criaturas.criatura(`c-${e.tipo}-${carga ? 'carga-' : ''}${f}`, (c) => pintar(c, f, carga ? 'carga' : 'paso'), x, y, lado, tam, gesto);
  if (cuidado) for (let i = 0; i < 2; i++) frente.lineStyle(2.5, 0xb48cff, 0.6 - i * 0.25).strokeEllipse(x, y - r * 0.8, r * 2.5 + i * 12 + Math.sin(reloj * 3 + i) * 4, r * 3.3 + i * 12); // sus socios lo cuidan
  if (nace > 0.6) dibujarOjos(frente, x + mirada[0] * lado * tam, y + mirada[1] * tam * gesto.sy, e.tipo === 'ella' ? (e.cargaHasta ? 8 : 4.5) : ENEMIGO_GRANDE.has(e.tipo) ? (e.tipo in GUARDIANES || ENEMIGOS[e.tipo].semi ? 2.4 : 3.4) : 1.9, ojos, 1, multitud && !ENEMIGO_GRANDE.has(e.tipo));
  if (nace < 1 && !aleteo) { // la tierra se abre donde sale
    frente.fillStyle(0x0a0710, 0.6 * (1 - nace)).fillEllipse(x, y + 12, r * 2.6, r);
    for (let i = 0; i < 5; i++) { const [px, py] = hacia(x, y + 10, -0.4 - i * 0.6, r * (0.6 + nace * 1.4)); frente.fillStyle(0x3a2c22, 1 - nace).fillCircle(px, py + nace * nace * 14, 2.6); }
  }
  const alto = y - r * 2 * tam;
  if (e.quietoHasta > estado.tiempo && e.nido && !carga) {
    const salto = Math.sin(reloj * 14) * 2;
    figura(frente, COLOR.mal, [x - 3, alto - 18 + salto], [x + 3, alto - 18 + salto], [x + 1.5, alto - 7 + salto], [x - 1.5, alto - 7 + salto]);
    frente.fillCircle(x, alto - 3 + salto, 2);
  }
  if (helado && !multitud) {
    frente.lineStyle(2, COLOR.hielo, 0.8).strokeEllipse(x, y + 11, r * 2.2, r * 0.9);
    for (let i = 0; i < 3; i++) { const [px, py] = hacia(x, y + 11, reloj * 1.4 + i * 2.1, r * 1.1); frente.fillStyle(0xe4f9ff, 0.9).fillRect(px - 1.5, py * 0.45 + (y + 11) * 0.55 - 1.5, 3, 3); }
  }
  if (e.marcaHasta > estado.tiempo) {
    frente.fillStyle(0x2c0a3c, 0.85).fillEllipse(x, alto - 11, 17, 9).fillStyle(0xf7c4ff).fillEllipse(x, alto - 11, 13, 6);
    frente.fillStyle(0x7b2b9c).fillCircle(x, alto - 11, 2.6);
  }
  if (e.congeladoHasta > estado.tiempo) {
    const h = r * 1.5; // un bloque de hielo alrededor
    frente.fillStyle(0xa8e6ff, 0.45).fillPoints([{ x: x - r, y: y + r }, { x: x - r * 1.25, y: y - r * 0.2 }, { x: x - r * 0.4, y: y - h }, { x: x + r * 0.7, y: y - h * 0.85 }, { x: x + r * 1.25, y }, { x: x + r, y: y + r }], true);
    frente.lineStyle(2, 0xeafaff, 0.95).lineBetween(x - r * 0.4, y - h, x - r * 0.1, y + r * 0.4).lineBetween(x + r * 1.25, y, x - r * 0.1, y + r * 0.4);
  }
  if (e.arde) for (let i = 0; i < 4; i++) { const k = (reloj * 1.6 + i / 4) % 1; frente.fillStyle(k < 0.5 ? 0xffd45e : 0xf2541f, 1 - k).fillCircle(x + Math.sin(i * 2.1 + reloj * 4) * r * 0.7, y - k * (r + 18), 4.2 * (1 - k * 0.6)); }
  if (e.sangre) for (let i = 0; i < Math.min(3, e.sangre.n); i++) { const k = (reloj * 1.3 + i / 3) % 1; frente.fillStyle(0xd0203c, 0.95 * (1 - k)).fillCircle(x + (i - 1) * r * 0.5, y + 2 + k * 15, 2.6 - k); }
  if (e.cadena?.hasta > estado.tiempo) frente.lineStyle(2.4, 0x3fcf8e, 0.9).strokeEllipse(x, y + 11, r * 2.4, r);
  if (e.veneno) for (let i = 0; i < 3; i++) { const k = (reloj * 0.9 + i / 3) % 1; frente.fillStyle(0xe2579f, 0.9 * (1 - k)).fillCircle(x + Math.sin(i * 2.4 + reloj) * r * 0.7, y - r - k * 16, 2.6 * (1 - k * 0.5)); }
  if (e.tipo === 'eterna') {
    if (e.carga) marcarLugares(frente, e.carga, estado.tiempo);
    if (e.rendida) for (let i = 0; i < 8; i++) { const k = (reloj * 0.7 + i / 8) % 1; const [hx, hy] = [medio(estado.heroe.x), medio(estado.heroe.y)]; frente.fillStyle(0xffc46b, 0.9 * (1 - k)).fillCircle(x + (hx - x) * (1 - k), y - 20 + (hy - y) * (1 - k), 3.4); } // la brasa de él la llama
    else if (!e.dormida && !alDescubierto(estado, e)) for (let i = 0; i < 3; i++) frente.lineStyle(3, 0x7a3cd0, 0.5 - i * 0.13).strokeEllipse(x, y - 60, 150 + i * 26 + Math.sin(reloj * 3 + i) * 8, 190 + i * 24); // el manto que la protege a oscuras
  }
  if (e.vida < e.vidaMax) barra(frente, x, alto - 4 - (e.tipo === 'eterna' && !e.rendida ? 60 : 0), e.tipo === 'eterna' ? 170 : e.tipo === 'dueno' ? 130 : r * 1.6 + 6, e.rendida ? e.vida / e.vidaMax / ENEMIGOS.eterna.vuelve : e.vida / e.vidaMax, e.rendida ? 0xc58bff : COLOR.mal);
}

/** El golpe de un semi jefe: la onda en el piso, del color de cada uno, y el arma que barre alrededor. */
function golpeSemi(g, { puntos, radio, que }, t, luz) {
  const color = COLOR_GOLPE[que];
  for (const p of puntos) {
    const [x, y, r] = [medio(p.x), medio(p.y), radio * T];
    halo(luz, x, y, r * 1.5, color, 0.8 * (1 - t));
    g.lineStyle(7 * (1 - t) + 1, color, 1 - t).strokeCircle(x, y, r * (0.4 + 0.6 * Math.sqrt(t)));
    if (GOLPE_QUE_BARRE.has(que)) for (let i = 0; i < 9; i++) { // la estela: más finita cuanto más atrás
      const a = t * 9 - i * 0.2; const [ax, ay] = hacia(x, y, a, r * 0.92);
      g.fillStyle(i ? color : 0xffffff, (1 - i / 9) * (1 - t)).fillCircle(ax, ay, 9 - i * 0.8);
    } else for (let i = 0; i < 10; i++) { // cascotes, chispas o lágrimas que saltan
      const [ax, ay] = hacia(x, y, i * 0.63 + 0.3, r * (0.3 + t * 0.8)); const cae = Math.sin(t * Math.PI) * 20;
      g.fillStyle(i % 3 ? color : 0xffffff, 1 - t).fillCircle(ax, ay - cae, 4.5 * (1 - t * 0.6));
    }
  }
}

/** Lo que tiran los del cielo: aguijones y bolas de fuego, a la altura del que vuela. */
const PISO = { escupidor: [0x6fae1e, 0xe6ffa0], espinoso: [0x5a3c1e, 0xf2e6c8, 13], chispero: [0x3f7fe0, 0xe8f8ff, 18] }; // [oscuro, claro, largo de la estela]
function dibujarDardo(g, d) {
  const [x, y] = [medio(d.x), medio(d.y)];
  g.fillStyle(0x000000, 0.3).fillEllipse(x, y + 14, 8, 4);
  if (d.de === 'cria') { // va por el piso, con una cola de fuego
    const v = Math.hypot(d.vx, d.vy);
    for (let i = 4; i >= 0; i--) g.fillStyle([0xfff0b0, 0xff9d3c, 0xff7a2a, 0xf2541f, 0xb8341a][i], 1 - i * 0.18).fillCircle(x - (d.vx / v) * i * 7, y - 6 - (d.vy / v) * i * 7, i ? 9 - i * 1.5 : 5);
    return g.fillStyle(0xff5a1f, 0.28).fillCircle(x, y - 6, 17);
  }
  if (PISO[d.de]) { // lo que tiran los de a pie va bajo: una gota, una púa o una chispa
    const [v, [oscuro, claro, largo]] = [Math.hypot(d.vx, d.vy) || 1, PISO[d.de]];
    if (!largo) return g.fillStyle(oscuro, 0.35).fillCircle(x, y - 8, 11).fillStyle(oscuro).fillCircle(x, y - 8, 6).fillStyle(claro).fillCircle(x - 1.5, y - 9.5, 2.6);
    return g.lineStyle(5, oscuro, 1).lineBetween(x, y - 8, x - (d.vx / v) * largo, y - 8 - (d.vy / v) * largo).lineStyle(2, claro, 1).lineBetween(x, y - 8, x - (d.vx / v) * (largo - 2), y - 8 - (d.vy / v) * (largo - 2));
  }
  if (d.de === 'avispon') { const v = Math.hypot(d.vx, d.vy); g.lineStyle(4, 0x3a4410, 1).lineBetween(x, y - VUELO, x - (d.vx / v) * 14, y - VUELO - (d.vy / v) * 14).lineStyle(2, 0xe4ff7a, 1).lineBetween(x, y - VUELO, x - (d.vx / v) * 12, y - VUELO - (d.vy / v) * 12); return; }
  g.fillStyle(0xff5a1f, 0.35).fillCircle(x, y - VUELO, 13).fillStyle(0xff9d3c).fillCircle(x, y - VUELO, 7).fillStyle(0xfff0b0).fillCircle(x, y - VUELO, 3.5);
}

/** El jefe de una cueva. */
function dibujarAmo(criaturas, frente, estado, e, { mezcla, reloj, efectos }) {
  const { tam, ojos, mirada, pintar } = CRIATURAS[e.tipo];
  const aire = enElAire(e, estado.tiempo);
  const x = aire?.x ?? medio(e.antesX + (e.x - e.antesX) * mezcla);
  const y = aire?.y ?? medio(e.antesY + (e.y - e.antesY) * mezcla);
  const pose = e.dormida ? 'duerme' : e.carga ? 'carga' : 'paso';
  const lado = efectos.mirarA(e.id, e.dormida ? 1 : estado.heroe.x - e.x);
  const f = Math.floor(reloj * (e.dormida ? 2 : 12)) % (e.dormida ? 4 : CUADROS);
  const alto = aire?.alto ?? 0;
  criaturas.criatura(`c-${e.tipo}-${pose}-${f}`, (c) => pintar(c, f, pose), x, y - alto, lado, tam);
  if (e.dormida) return;
  dibujarOjos(frente, x + mirada[0] * lado * tam, y - alto + mirada[1] * tam, 4, ojos);
  barra(frente, x, y - alto - 112 - (e.tipo === 'coloso' ? 38 : 0), 110, e.vida / e.vidaMax, COLOR.mal);
}

/** Charcos de brea y minas enterradas. */
function dibujarSuelo(g, s, estado, reloj) {
  const [x, y] = [medio(s.x), medio(s.y)];
  if (s.que === 'mina') {
    g.fillStyle(0x0c0f13, 0.55).fillEllipse(x, y + 3, 24, 12);
    g.fillStyle(0x20262a).fillEllipse(x, y, 19, 12).fillStyle(0x616b72).fillEllipse(x - 1, y - 1.500, 14, 7);
    g.fillStyle(0xff4a3a, Math.sin(reloj * 5 + s.x * 3) > 0.2 ? 1 : 0.25).fillCircle(x, y - 2, 2.4);
    return;
  }
  const alfa = Math.min(1, (s.hasta - estado.tiempo) / 1.2);
  const r = s.radio * T;
  if (CHARCO[s.que]) return CHARCO[s.que](g, x, y, r, alfa, reloj, s);
  g.fillStyle(0x0f0a07, 0.8 * alfa);
  for (let i = 0; i < 6; i++) { const [px, py] = hacia(x, y, i * 1.05 + s.x, r * 0.5); g.fillEllipse(px, py, r * 1.05, r * 0.8); }
  g.fillStyle(0xe58a1f, 0.75 * alfa);
  for (let i = 0; i < 5; i++) { const f = (reloj * 0.7 + i / 5) % 1; const [px, py] = hacia(x, y, i * 2.4 + s.y, r * 0.6); g.fillCircle(px, py - f * 7, 3 * (1 - f)); }
}

/** Una mancha de bordes desparejos, siempre igual en el mismo lugar. */
function mancha(g, x, y, r, color, alfa, fase) {
  g.fillStyle(color, alfa).fillEllipse(x, y, r * 1.5, r * 1.15);
  for (let i = 0; i < 6; i++) { const [px, py] = hacia(x, y, i * 1.05 + fase, r * 0.55); g.fillEllipse(px, py, r * (0.7 + 0.25 * Math.sin(i * 2.3 + fase)), r * 0.6); }
}
/** Lo que dejan en el piso algunas mutaciones (rarezas.js). */
const CHARCO = {
  // El suelo hirviendo del cañón: tierra al rojo, con el aire que tiembla encima.
  calor(g, x, y, r, alfa, reloj, s) {
    mancha(g, x, y, r, 0x5a1c0a, 0.4 * alfa, s.x);
    mancha(g, x, y, r * 0.7, 0xff6a1f, (0.22 + 0.08 * Math.sin(reloj * 6 + s.y)) * alfa, s.y);
    for (let i = 0; i < 5; i++) { const f = (reloj * 0.9 + i / 5) % 1; const [px, py] = hacia(x, y, i * 2.4 + s.x, r * 0.55); g.lineStyle(2, 0xffc48a, 0.4 * alfa * (1 - f)).lineBetween(px + Math.sin(f * 9 + i) * 3, py - f * 16, px + Math.sin(f * 9 + i + 1) * 3, py - f * 16 - 6); }
  },
  lava(g, x, y, r, alfa, reloj, s) {
    mancha(g, x, y, r, 0x2a0d08, 0.85 * alfa, s.x);
    mancha(g, x, y, r * 0.78, 0xe8440f, 0.8 * alfa, s.y);
    mancha(g, x, y, r * 0.42, 0xffc23d, (0.7 + 0.2 * Math.sin(reloj * 5 + s.x)) * alfa, s.x + 1);
  },
  escarcha(g, x, y, r, alfa, reloj, s) {
    mancha(g, x, y, r, 0x9fdcff, 0.28 * alfa, s.x);
    mancha(g, x, y, r * 0.65, 0xe8f8ff, 0.3 * alfa, s.y);
    for (let i = 0; i < 6; i++) { const [px, py] = hacia(x, y, i * 1.05 + s.x, r * 0.75); g.lineStyle(2, 0xffffff, 0.7 * alfa).lineBetween(x + (px - x) * 0.35, y + (py - y) * 0.35, px, py); }
  },
};
/** Una torre mutada: tres piedritas de meteoro encendidas le dan vueltas. */
function dibujarRareza(luz, c, reloj) {
  const [x, y] = [medio(c.x), medio(c.y)];
  for (let i = 0; i < 3; i++) {
    const a = reloj * 1.1 + c.id + i * 2.094;
    const [px, py] = [x + Math.cos(a) * 20, y + 5 + Math.sin(a) * 9];
    luz.fillStyle(0xb98cff, 0.28).fillCircle(px, py, 5).fillStyle(0xf0e2ff, 0.95).fillCircle(px, py, 1.9);
  }
}

/** Una flecha que salta sobre las que tienen una habilidad para elegir. */
function dibujarEspera(avisos, c, reloj) {
  avisos.poner(avisos.textura('aviso-espera', pintarEspera), medio(c.x) + 14, medio(c.y) - 25 + Math.sin(reloj * 5 + c.x) * 2.5, c.y);
}
const trazo = (c, color, ...puntos) => { c.fillStyle = color; c.beginPath(); for (const [x, y] of puntos) c.lineTo(x, y); c.fill(); };
const redondel = (c, color, r) => { c.fillStyle = color; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
function pintarEspera(c) {
  redondel(c, 'rgba(34,21,10,0.95)', 8);
  redondel(c, '#ff9d3c', 6.5);
  trazo(c, '#22150a', [0, -4.5], [4, 0], [1.4, 0], [1.4, 4], [-1.4, 4], [-1.4, 0], [-4, 0]);
}

/** La flecha verde de la torre que aprendió sola y espera que le elijan un camino. De lejos va más grande, para que se siga viendo. */
function dibujarSube(avisos, c, reloj, lejos) {
  const k = lejos ? 1.9 : 1.15;
  avisos.poner(avisos.textura('aviso-sube', pintarSube), medio(c.x), medio(c.y) - 30 - k * 7 + Math.sin(reloj * 4 + c.x) * 3, c.y, null, k);
}
function pintarSube(c) {
  const flecha = (color, m) => trazo(c, color, [0, -11 - m], [10 + m, m * 0.4], [4 + m, m * 0.4], [4 + m, 9 + m], [-4 - m, 9 + m], [-4 - m, m * 0.4], [-10 - m, m * 0.4]);
  redondel(c, 'rgba(77,255,122,0.14)', 17);
  flecha('#06210e', 2.4);
  flecha('#3ddc62', 0);
  trazo(c, '#c4ffd0', [0, -8], [0, 7], [-2.4, 7], [-2.4, -1.5], [-6, -1.5]);
}

function dibujarMedidores(g, c) {
  const a = atributos(c);
  const [x, y] = [medio(c.x), medio(c.y)];
  if (c.vida < a.vidaMax - 0.5) barra(g, x, y + 20, 32, c.vida / a.vidaMax, COLOR.vida);
  if (a.escudoMax && c.escudo < a.escudoMax) barra(g, x, y + 14, 32, c.escudo / a.escudoMax, COLOR.escudo);
  // La repetidora: una rayita por cada virote que tiene guardado.
  if (a.cargador && c.guardados >= 1) { const n = Math.floor(c.guardados); for (let i = 0; i < n; i++) g.fillStyle(0x3c0614).fillRect(x - n * 2.5 + i * 5 - 1, y + 24, 5, 7).fillStyle(0xffb3c0).fillRect(x - n * 2.5 + i * 5, y + 25, 3, 5); }
}

const anillo = (color, radio) => (g, d, t) => {
  g.lineStyle(4 * (1 - t) + 1, color, 1 - t).strokeCircle(medio(d.x), medio(d.y), radio * T * Math.sqrt(t));
  g.lineStyle(2, color, (1 - t) * 0.5).strokeCircle(medio(d.x), medio(d.y), radio * T * Math.sqrt(t) * 0.75);
};

/** El héroe cae o vuelve: un rayo baja del cielo donde está, el piso estalla y la onda se va lejos. */
function caeRayo(color, claro, radio) {
  return (g, d, t, luz) => {
    const [x, y] = [medio(d.x), medio(d.y)];
    const brillo = t < 0.1 ? 1 : t < 0.15 ? 0.25 : Math.max(0, 1 - (t - 0.15) / 0.4); // golpe, parpadeo y se apaga
    if (brillo) {
      const puntos = Array.from({ length: 12 }, (_, i) => [x + (i === 11 ? 0 : Math.sin(i * 12.9 + d.x * 7 + d.y) * 26 * (1 - i / 12)), y - 460 + (460 * i) / 11]);
      for (const [ancho, tono, alfa] of [[26, color, 0.16], [11, color, 0.5], [4, claro, 1]]) {
        g.lineStyle(ancho, tono, alfa * brillo).beginPath();
        puntos.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
        g.strokePath();
      }
      halo(luz, x, y, T * 3.4, color, brillo);
      halo(luz, x, y - 6, T * 1.3, claro, brillo);
    }
    for (let i = 0; i < 3; i++) {
      const k = (t - i * 0.1) / (1 - i * 0.1);
      if (k > 0) g.lineStyle(6 * (1 - k) + 1, i % 2 ? claro : color, 1 - k).strokeCircle(x, y, T * radio * Math.sqrt(k));
    }
    esquirlas(g, x, y, t, claro, 14, 64, d.x);
  };
}

/** Un número entre 0 y 1 que depende solo del lugar: da variedad sin que el dibujo tiemble de un cuadro a otro. */
const revuelto = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Algo que viaja del disparo al blanco. */
const va = (d, t, arco = 0) => [medio(d.x + (d.ax - d.x) * t), medio(d.y + (d.ay - d.y) * t) - 10 * (1 - t) - Math.sin(t * Math.PI) * arco];
/** Un tramo con el borde encendido. */
const tramo = (g, a, b, ancho, color, claro, alfa) => { g.lineStyle(ancho * 2.6, color, 0.3 * alfa).lineBetween(...a, ...b); g.lineStyle(ancho, claro, alfa).lineBetween(...a, ...b); };
const desde = (d, alto = 12) => [medio(d.x), medio(d.y) - alto];
const hasta = (d) => [medio(d.ax), medio(d.ay)];
/** Resplandor redondo en la capa que suma luz. */
const halo = (luz, x, y, r, color, alfa) => { luz.fillStyle(color, alfa * 0.3).fillCircle(x, y, r); luz.fillStyle(color, alfa * 0.5).fillCircle(x, y, r * 0.55); };
const COLOR_RARA = { luz: [0xffe9a8, 0xffffff], cura: [0x7ce08a, 0xd8ffd0], temblor: [0xc9a06a, 0xf0dcb8], espanto: [0xb89cff, 0xe8dcff], contagio: [0x8fd13a, 0xd8ff9a] };
/** Esquirlas que saltan de un golpe: `k` va de 0 a 1. */
function esquirlas(g, x, y, k, color, n = 6, largo = 12, giro = 0) {
  for (let i = 0; i < n; i++) {
    const a = i * (6.283 / n) + giro + (i % 2) * 0.3;
    g.lineStyle(2.2 * (1 - k) + 0.4, color, 1 - k).lineBetween(...hacia(x, y, a, largo * k * 0.7 + 2), ...hacia(x, y, a, largo * (0.45 + k) + 2));
  }
}
/** Fogonazo en la boca de la torre: dura el primer tercio del disparo. */
function fogonazo(luz, d, t, color, alto = 12, largo = 16) {
  if (t > 0.3) return;
  const k = 1 - t / 0.3;
  const a = Math.atan2(d.ay - d.y, d.ax - d.x);
  const [x, y] = hacia(medio(d.x), medio(d.y) - alto, a, 15);
  halo(luz, x, y, 13 * k + 4, color, k);
  luz.fillStyle(0xfff6dd, k).fillTriangle(...hacia(x, y, a + 1.57, 4.5 * k), ...hacia(x, y, a - 1.57, 4.5 * k), ...hacia(x, y, a, largo * k + 4));
}
/** Lo que deja atrás algo que vuela: puntos cada vez más chicos y más apagados. */
function estela(g, d, t, arco, color, grosor, pasos = 5, atraso = 0.06) {
  for (let i = pasos; i >= 1; i--) g.fillStyle(color, 0.5 * (1 - i / (pasos + 1))).fillCircle(...va(d, Math.max(0, t - i * atraso), arco), grosor * (1 - i / (pasos + 2)));
}
/** Una explosión en cada punto, una detrás de otra. */
function enCadena(g, d, t, luz, pintarViaje) {
  const n = d.puntos.length;
  d.puntos.forEach((p, i) => {
    const mio = t * (n + 1) - i * 0.8;
    const antes = d.puntos[i - 1] ?? d;
    if (mio > 0 && mio < 1) pintarViaje(antes, p, mio);
    else if (mio >= 1 && mio < 2.4) EFECTOS.explosion(g, { ...p, radio: d.radio }, (mio - 1) / 1.4, luz);
  });
}

const EFECTOS = {
  // Las siete de la versión 198.
  dardo(g, d, t) {
    const viaje = Math.min(1, t / 0.7); const a = Math.atan2(d.ay - d.y, d.ax - d.x);
    if (viaje < 1) { const [x, y] = va(d, viaje); g.lineStyle(1.8, 0xeef0a8).lineBetween(...hacia(x, y, a, -9), x, y); g.fillStyle(0xdb4230).fillCircle(...hacia(x, y, a, -10), 1.8); }
    else g.fillStyle(0xd0203c, 1 - (t - 0.7) / 0.3).fillCircle(...hasta(d), 3 + (t - 0.7) * 14);
  },
  virote(g, d, t) {
    const viaje = Math.min(1, t / 0.65); const a = Math.atan2(d.ay - d.y, d.ax - d.x);
    if (viaje < 1) { const [x, y] = va(d, viaje); tramo(g, hacia(x, y, a, -14), [x, y], 2, 0xe03058, 0xfff0e0, 1); }
    else esquirlas(g, ...hasta(d), (t - 0.65) / 0.35, 0xffb3c0, 4, 8, a);
  },
  bolas(g, d, t) {
    const viaje = Math.min(1, t / 0.75); const [x, y] = va(d, viaje, 14); const r = viaje < 1 ? 8 : 8 * (1 - (t - 0.75) / 0.25) + 2;
    for (let i = 0; i < 3; i++) { const [px, py] = hacia(x, y, t * 22 + i * 2.094, r); g.lineStyle(1.4, 0xe6bd92, 0.9).lineBetween(x, y, px, py); g.fillStyle(0x20262a).fillCircle(px, py, 3.6).fillStyle(0x9ca6ab).fillCircle(px - 0.6, py - 0.6, 2.4); }
  },
  mazo(g, d, t) {
    const [x, y] = hasta(d); const k = Math.min(1, t * 3); const ancho = (d.radio ? d.radio * T * 2 : 30) * t + 8;
    g.fillStyle(0x96406f, 0.9 * (1 - t)).fillRect(x - 7, y - 34 + 26 * k, 14, 10);
    g.lineStyle(4 * (1 - t) + 0.6, 0xeab4d6, 0.9 * (1 - t)).strokeEllipse(x, y + 6, ancho, ancho * 0.5);
    if (t > 0.3) esquirlas(g, x, y + 4, (t - 0.3) / 0.7, 0xdbe8f5, 6, 16, d.ax);
  },
  perdigones(g, d, t, luz) {
    fogonazo(luz, d, t, 0xffd27a, 10, 18);
    const a = Math.atan2(d.ay - d.y, d.ax - d.x); const [x, y] = desde(d, 10);
    for (let i = 0; i < 9; i++) {
      const b = a + ((i / 8) * 2 - 1) * d.cono; const lejos = d.largo * T * Math.min(1, t * 2.2) * (0.75 + revuelto(i, d.y) * 0.25);
      g.lineStyle(2, 0xfff3c4, 0.9 * (1 - t)).lineBetween(...hacia(x, y, b, Math.max(10, lejos - 12)), ...hacia(x, y, b, lejos + 4));
    }
  },
  cadena(g, d, t) {
    const k = Math.min(1, t / 0.5); const [x0, y0] = desde(d, 14); const [x1, y1] = hasta(d); const alfa = 1 - Math.max(0, t - 0.5) * 2;
    for (let i = 0; i <= 9 * k; i++) { const f = i / 9; g.lineStyle(1.6, i % 2 ? 0x3fcf8e : 0xc8ffe2, 0.95 * alfa).strokeCircle(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f - Math.sin(f * Math.PI) * 10, 3); }
    if (k >= 1) g.lineStyle(3, 0x3fcf8e, alfa).strokeCircle(x1, y1, 10 + (t - 0.5) * 10);
  },
  bala(g, d, t, luz) {
    fogonazo(luz, d, t, 0xffd27a, 12, 12);
    const viaje = Math.min(1, t / 0.6);
    const a = Math.atan2(d.ay - d.y, d.ax - d.x);
    if (viaje < 1) { const [x, y] = va(d, viaje); tramo(g, hacia(x, y, a, -12), [x, y], 2.2, 0xffb45e, 0xfff3c4, 1); halo(luz, x, y, 6, 0xffd27a, 0.8); }
    else esquirlas(g, ...hasta(d), (t - 0.6) / 0.4, 0xffe9a0, 4, 8, a);
  },
  tajo(g, d, t) { for (const k of [0, 2.1, 4.2]) g.lineStyle(4 * (1 - t) + 1, 0xdbe8f5, 0.8 * (1 - t)).beginPath().arc(medio(d.x), medio(d.y), d.radio * T * (0.75 + t * 0.2), k + t * 3, k + t * 3 + 1.1).strokePath(); },
  viento(g, d, t) {
    for (let i = 0; i < 9; i++) for (const k of [0, 0.25]) {
      const [a, r] = [i * 0.698 + d.x, d.radio * T * Math.max(0, t - k) * 1.15];
      if (r > 4) g.lineStyle(3 * (1 - t) + 0.6, k ? 0x7fe3bb : 0xe0fff0, 0.75 * (1 - t)).beginPath().arc(medio(d.x), medio(d.y), r, a, a + 0.42).strokePath();
    }
  },
  campana(g, d, t) { for (const k of [0, 0.18, 0.36]) { const f = (t - k) / (1 - k); if (f > 0) g.lineStyle(5 * (1 - f) + 0.6, 0xf3d49a, 0.8 * (1 - f)).strokeCircle(medio(d.x), medio(d.y), d.radio * T * f); } },
  rebote: (g, d, t, luz) => enCadena(g, d, t, luz, (a, b, f) => { const v = { x: a.x, y: a.y, ax: b.x, ay: b.y }; estela(g, v, f, 26, 0x9ca6ab, 6, 4); const [x, y] = va(v, f, 26); g.fillStyle(0x20262a).fillCircle(x, y, 7).fillStyle(0x9ca6ab).fillCircle(x - 1, y - 1, 5).fillStyle(0xe1e7e8).fillCircle(x - 2.2, y - 2.2, 1.8); }),
  cohetes(g, d, t, luz) {
    d.puntos.forEach((p, i) => {
      const mio = t * 1.9 - i * 0.12;
      if (mio <= 0) return;
      if (mio >= 1) { if (mio < 1.5) EFECTOS.explosion(g, { ...p, radio: d.radio }, (mio - 1) * 2, luz); return; }
      const [x, y] = va({ x: d.x, y: d.y, ax: p.x, ay: p.y }, mio, 40 + (i % 3) * 18);
      const [ux, uy] = va({ x: d.x, y: d.y, ax: p.x, ay: p.y }, Math.max(0, mio - 0.14), 40 + (i % 3) * 18);
      estela(g, { x: d.x, y: d.y, ax: p.x, ay: p.y }, mio, 40 + (i % 3) * 18, 0x8a8480, 5, 5, 0.05);
      tramo(g, [ux, uy], [x, y], 2.6, 0xff7a78, 0xffe0c0, 1);
      halo(luz, ux, uy, 8, 0xff9d3c, 0.9);
    });
  },
  prisma(g, d, t) { for (const p of d.costados ?? []) g.lineStyle(4, 0xffe9bd, 0.7 * (1 - t)).lineBetween(medio(d.x), medio(d.y) - 14, medio(p.x), medio(p.y)); ['0xff6b5e', '0xffd24a', '0x5fe08a', '0x5aa8ff'].forEach((color, i) => { const a = Math.atan2(d.ay - d.y, d.ax - d.x) + 1.57; const s = (i - 1.5) * 2.6; const [ox, oy] = [Math.cos(a) * s, Math.sin(a) * s]; g.lineStyle(2.6, Number(color), 1 - t).lineBetween(medio(d.x) + ox, medio(d.y) - 14 + oy, medio(d.ax) + ox, medio(d.ay) + oy); }); },
  haz(g, d, t, luz) { tramo(g, desde(d, 16), hasta(d), 3.2, 0xf7e94e, 0xfffde0, 1 - t * 0.6); luz.lineStyle(9, 0xf7e94e, 0.3 * (1 - t)).lineBetween(...desde(d, 16), ...hasta(d)); halo(luz, ...hasta(d), 9 + t * 5, 0xfffde0, 1 - t); esquirlas(g, ...hasta(d), t, 0xfffde0, 4, 7, d.ax); },
  arpon(g, d, t) { const f = t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.6; const p = va(d, f); g.lineStyle(2, 0xb09c78).lineBetween(...desde(d), ...p); const a = Math.atan2(d.ay - d.y, d.ax - d.x); figura(g, 0xdbe8f5, hacia(...p, a, 10), hacia(...p, a + 2.4, 8), hacia(...p, a - 2.4, 8)); },
  filo(g, d, t) { const [x, y] = hasta(d); const k = Math.min(1, t * 2.4); tramo(g, [x - 16, y - 20], [x - 16 + 32 * k, y - 20 + 34 * k], 3.4 * (1 - t) + 0.6, 0xdb4230, 0xffffff, 1 - t); },
  cuervo(g, d, t) { const [x, y] = va(d, t, 22); const ala = Math.sin(t * 26) * 5; figura(g, 0x120822, [x - 9, y - ala], [x, y + 3], [x + 9, y - ala], [x, y - 2]); g.fillStyle(0xffd76a).fillCircle(x + 1, y, 1.2); },
  drena(g, d, t) { tramo(g, desde(d), hasta(d), 2, 0xb3214a, 0xff8fa3, 0.6 * (1 - t)); for (let i = 0; i < 4; i++) { const f = 1 - Math.min(1, t * 1.3 + i * 0.12); g.fillStyle(0xff5a7d, 0.9).fillCircle(...va(d, f), 2.8); } },
  marca(g, d, t) { const [x, y] = hasta(d); g.lineStyle(2.4, 0xf7c4ff, 1 - t).strokeCircle(x, y, 26 * (1 - t) + 8); tramo(g, desde(d, 17), [x, y], 1.4, 0xc353e6, 0xf7c4ff, 0.6 * (1 - t)); },
  pocion(g, d, t) { estela(g, d, t, 12, 0xa8df3a, 4, 4); const [x, y] = va(d, t, 12); g.fillStyle(0x263a06).fillCircle(x, y, 6).fillStyle(0xa8df3a).fillCircle(x, y, 4.4).fillStyle(0xefffa8).fillCircle(x - 1.4, y - 1.4, 1.5); },
  brea(g, d, t) { estela(g, d, t, 24, 0x2c2119, 6, 4); const [x, y] = va(d, t, 24); g.fillStyle(0x0f0a07).fillCircle(x, y, 8).fillStyle(0xe58a1f).fillCircle(x - 1, y - 1, 3.6); },
  siembra(g, d, t) { const [x, y] = va(d, t, 16); g.fillStyle(0x20262a).fillCircle(x, y, 5.500).fillStyle(0xff4a3a).fillCircle(x, y, 2); },
  flechas(g, d, t, luz) {
    const viaje = Math.min(1, t / 0.55);
    const a = Math.atan2(d.ay - d.y, d.ax - d.x);
    if (viaje >= 1) return esquirlas(g, ...hasta(d), (t - 0.55) / 0.45, 0xfff1cf, 5, 9, a);
    const [x, y] = va(d, viaje, 5);
    g.lineStyle(3.4, d.fuego ? 0xff7a1a : 0xfff1cf, d.fuego ? 0.55 : 0.22).lineBetween(...va(d, Math.max(0, viaje - 0.32), 5), x, y);
    const [px, py] = hacia(x, y, a, 8);
    if (d.fuego) halo(luz, px, py, 9, 0xff9a3c, 1);
    const [qx, qy] = hacia(x, y, a, -8);
    g.lineStyle(3, 0x2a1c10).lineBetween(qx, qy, px, py).lineStyle(1.5, 0xd9b98a).lineBetween(qx, qy, px, py);
    figura(g, 0x20262a, hacia(px, py, a, 6.5), hacia(px, py, a + 2.4, 4.6), hacia(px, py, a - 2.4, 4.6));
    figura(g, 0xe9eef2, hacia(px, py, a, 5), hacia(px, py, a + 2.4, 3.2), hacia(px, py, a - 2.4, 3.2));
    for (const lado of [0.55, -0.55]) g.lineStyle(2, 0xd24a3a).lineBetween(qx, qy, ...hacia(qx, qy, a + Math.PI + lado, 5));
  },
  canon(g, d, t, luz) {
    fogonazo(luz, d, t, 0xffb45e, 14, 24);
    const a = Math.atan2(d.ay - d.y, d.ax - d.x);
    const boca = hacia(medio(d.x), medio(d.y) - 14, a, 17);
    for (let i = 0; i < 3; i++) g.fillStyle(0x8a8580, 0.4 * (1 - t)).fillCircle(boca[0] + Math.cos(a + i - 1) * t * 15, boca[1] - t * 16 - i * 3, 4 + t * 9);
    const viaje = Math.min(1, t / 0.6);
    if (viaje >= 1) return;
    estela(g, d, viaje, 16, 0x5a5652, 5.5, 5);
    const [x, y] = va(d, viaje, 16);
    halo(luz, x, y, 11, COLOR.brasa, 0.8);
    g.fillStyle(0x0c0e10).fillCircle(x, y, 6).fillStyle(0x2c3338).fillCircle(x, y, 4.6).fillStyle(0x7d868b).fillCircle(x - 1.6, y - 1.6, 1.8);
  },
  hielo(g, d, t, luz) {
    const [x0, y0] = desde(d, 8);
    const [x1, y1] = hasta(d);
    const a = Math.atan2(y1 - y0, x1 - x0);
    const viaje = Math.min(1, t / 0.4);
    const en = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
    g.lineStyle(6, COLOR.hielo, 0.22 * (1 - t)).lineBetween(x0, y0, ...en(viaje));
    if (viaje < 1) {
      for (let i = 0; i < 3; i++) { // tres esquirlas de hielo en fila
        const k = viaje - i * 0.14;
        if (k <= 0) continue;
        const [x, y] = en(k);
        figura(g, 0x4aa9d8, hacia(x, y, a, 10 - i * 2), hacia(x, y, a + 2.5, 5.5), hacia(x, y, a + Math.PI, 4), hacia(x, y, a - 2.5, 5.5));
        figura(g, 0xe4f9ff, hacia(x, y, a, 8 - i * 2), hacia(x, y, a + 2.5, 3.6), hacia(x, y, a + Math.PI, 2.5), hacia(x, y, a - 2.5, 3.6));
        halo(luz, x, y, 8, COLOR.hielo, 0.6);
      }
      return;
    }
    const k = (t - 0.4) / 0.6; // la escarcha se abre en estrella donde pega
    const r = 7 + 15 * Math.sqrt(k);
    halo(luz, x1, y1, 18 * (1 - k) + 6, COLOR.hielo, 1 - k);
    g.lineStyle(2.4 * (1 - k) + 0.5, 0xe4f9ff, 1 - k);
    for (let i = 0; i < 6; i++) {
      const b = i * 1.047 + 0.3;
      g.lineBetween(x1, y1, ...hacia(x1, y1, b, r));
      const [mx, my] = hacia(x1, y1, b, r * 0.6);
      for (const lado of [0.75, -0.75]) g.lineBetween(mx, my, ...hacia(mx, my, b + lado, r * 0.32));
    }
  },
  /** Una bomba chica del racimo, dando el salto. */
  bombita(g, d, t, luz) {
    const arco = 14 + revuelto(d.ax, d.ay) * 16;
    estela(g, d, t, arco, 0x6a645e, 3, 4, 0.09);
    const [x, y] = va(d, t, arco);
    halo(luz, x, y, 7, COLOR.brasa, 0.7);
    g.fillStyle(0x0c0e10).fillCircle(x, y, 3.6).fillStyle(0x59626a).fillCircle(x - 0.8, y - 0.8, 1.7);
  },
  explosion(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y)];
    const R = d.radio * T;
    const r = R * Math.sqrt(Math.min(1, t * 1.7));
    if (t < 0.28) { // el fogonazo
      const k = 1 - t / 0.28;
      halo(luz, x, y, R * 1.35, 0xffc46b, k);
      g.fillStyle(0xfff6dd, k).fillCircle(x, y, R * 0.42);
    }
    g.fillStyle(COLOR.brasa, 0.38 * (1 - t)).fillCircle(x, y, r);
    for (let i = 0; i < 4; i++) { // lenguas de fuego desparejas: ninguna explosión sale redonda ni igual a otra
      const s = revuelto(d.x + i, d.y);
      g.fillStyle(i % 2 ? 0xffb658 : 0xff7a2a, 0.45 * (1 - t)).fillCircle(...hacia(x, y, i * 1.57 + s * 2.4, r * (0.35 + s * 0.4)), r * (0.24 + s * 0.3));
    }
    g.lineStyle(4 * (1 - t) + 0.5, 0xffe2a1, 1 - t).strokeCircle(x, y, r);
    for (let i = 0; i < 5; i++) { // el humo que queda
      const k = Math.max(0, t - 0.12) / 0.88;
      const [px, py] = hacia(x, y, i * 1.26 + d.y * 3, R * 0.42 * (0.5 + k));
      g.fillStyle(0x2a2624, 0.42 * (1 - k)).fillCircle(px, py * 0.75 + y * 0.25 - k * 22, R * (0.2 + k * 0.3));
    }
    for (let i = 0; i < 8; i++) { // esquirlas que saltan y caen
      const [vx, vy] = hacia(0, 0, i * 0.82 + d.x * 7, R * (0.75 + (i % 3) * 0.3));
      g.fillStyle(i % 2 ? 0xffe2a1 : 0xff7a2a, 1 - t).fillCircle(x + vx * t, y + vy * t * 0.7 - 30 * t + 48 * t * t, 2.8 * (1 - t * 0.5));
    }
  },
  /** La tierra queda chamuscada un rato donde algo explotó. */
  quemadura(g, d, t) {
    const [x, y] = [medio(d.x), medio(d.y)];
    const alfa = Math.min(1, (1 - t) * 3);
    const R = d.radio * T;
    // La mancha es despareja: un centro quemado, bordes comidos y salpicaduras, distintos en cada lugar.
    g.fillStyle(0x0b0907, 0.34 * alfa).fillEllipse(x, y + 3, R * 1.05, R * 0.72);
    for (let i = 0; i < 6; i++) {
      const [s, u] = [revuelto(d.x + i, d.y), revuelto(d.y + i, d.x)];
      const [px, py] = hacia(0, 0, i * 1.05 + u * 1.3, R * (0.28 + s * 0.42));
      g.fillStyle(0x0b0907, (0.14 + u * 0.14) * alfa).fillEllipse(x + px, y + 3 + py * 0.7, R * (0.35 + u * 0.5), R * (0.24 + s * 0.3));
      const [qx, qy] = hacia(0, 0, i * 1.05 + s * 3, R * (0.8 + u * 0.35));
      g.fillStyle(0x0b0907, 0.4 * alfa).fillCircle(x + qx, y + 3 + qy * 0.7, 1 + s * 2.2);
    }
    if (t < 0.35) for (let i = 0; i < 4; i++) g.fillStyle(0xff8a2a, 0.8 * (1 - t / 0.35)).fillCircle(...hacia(x, y + 3, i * 1.7 + d.x, d.radio * T * 0.35), 1.6);
  },
  muerte() {}, // se dibuja con el cuerpo del que cae: ver dibujarMuertes
  golpe(g, d, t) {
    const [x, y] = [medio(d.x), medio(d.y)];
    const color = d.escudo ? COLOR.escudo : COLOR.mal;
    if (d.escudo) g.lineStyle(3 * (1 - t) + 0.5, color, 1 - t).strokeEllipse(x, y - 6, 44 + t * 8, 50 + t * 8);
    else g.lineStyle(2, color, (1 - t) * 0.8).strokeRect(d.x * T + 2, d.y * T + 2, T - 4, T - 4);
    esquirlas(g, x, y - 6, t, d.escudo ? 0xd6ecff : 0xffd0a8, 5, 13, d.x + d.y);
    for (let i = 0; i < 3; i++) g.fillStyle(0x8a8072, 0.45 * (1 - t)).fillCircle(x + (i - 1) * 11 * (0.4 + t), y + 10 - t * 9, 3 + t * 4);
  },
  rayo(g, d, t, luz) {
    let [px, py] = [medio(d.x), medio(d.y) - 27];
    halo(luz, px, py, 15, 0x7fd4ff, 1 - t);
    for (const p of d.puntos) {
      const [qx, qy] = [medio(p.x), medio(p.y)];
      const largo = Math.hypot(qx - px, qy - py) || 1;
      let [ux, uy] = [px, py];
      for (let i = 1; i <= 6; i++) {
        const desvio = i === 6 ? 0 : Math.sin(i * 12.9 + p.x * 78.2 + Math.floor(t * 6) * 3.1) * 10;
        const vx = px + ((qx - px) * i) / 6 - ((qy - py) / largo) * desvio;
        const vy = py + ((qy - py) * i) / 6 + ((qx - px) / largo) * desvio;
        luz.lineStyle(11, 0x4f9dff, 0.28 * (1 - t)).lineBetween(ux, uy, vx, vy);
        g.lineStyle(5, 0x7fd4ff, 0.45 * (1 - t)).lineBetween(ux, uy, vx, vy);
        g.lineStyle(2, 0xf2fbff, 1 - t).lineBetween(ux, uy, vx, vy);
        // De cada quiebre sale una rama corta que no llega a nada.
        if (i % 2 && i < 6) g.lineStyle(1.4, 0xbfe9ff, 0.8 * (1 - t)).lineBetween(vx, vy, ...hacia(vx, vy, Math.atan2(qy - py, qx - px) + (i % 4 === 1 ? 0.9 : -0.9), 12));
        [ux, uy] = [vx, vy];
      }
      halo(luz, qx, qy, 16 * (1 - t) + 5, 0x9fe0ff, 1 - t);
      esquirlas(g, qx, qy, t, 0xf2fbff, 5, 10, p.x * 3);
      [px, py] = [qx, qy];
    }
  },
  fuego(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y)];
    const r = d.radio * T * (0.35 + t * 0.65);
    halo(luz, x, y, r, 0xff8a2a, 0.45 * (1 - t));
    g.lineStyle(3, 0xffc46b, 0.5 * (1 - t)).strokeCircle(x, y, r);
    for (let i = 0; i < 14; i++) { // un anillo de lenguas de fuego que se abre
      const [px, py] = hacia(x, y, i * 0.449 + d.x, r);
      const alto = (10 + (i % 3) * 6) * (1 - t);
      figura(g, i % 2 ? 0xffab3d : 0xe0561c, [px - 4.5, py], [px + 4.5, py], [px + Math.sin(t * 9 + i) * 3, py - alto]);
      if (i % 2) figura(g, 0xfff0b5, [px - 2, py], [px + 2, py], [px, py - alto * 0.5]);
    }
  },
  esporas(g, d, t, luz) {
    const [x0, y0] = [medio(d.ax), medio(d.ay)];
    halo(luz, x0, y0, d.radio * T * Math.sqrt(t), 0x9be04b, 0.35 * (1 - t));
    for (let i = 0; i < 10; i++) {
      const [x, y] = hacia(x0, y0, i * 0.63 + d.ax + t * (i % 2 ? 1.2 : -1.2), d.radio * T * Math.sqrt(t) * (0.35 + (i % 3) * 0.3));
      g.fillStyle(i % 3 ? 0x9be04b : 0xe2579f, 0.5 * (1 - t)).fillCircle(x, y - t * 12, (8 - (i % 3) * 2) * (1 - t * 0.5));
    }
  },
  meteorito() {}, // lo dibuja meteoro.js mientras cae
  espada(g, d, t) {
    if (d.tira) { // la flecha, un trazo corto que vuela hasta el blanco; la chispa del bastón, una luz con estela
      if (d.ax === undefined) return;
      const en = (k) => [medio(d.x) + (medio(d.ax) - medio(d.x)) * k, medio(d.y) + (medio(d.ay) - medio(d.y)) * k];
      const va = Math.min(1, t * 2);
      if (d.tira === 'magia') {
        for (let i = 5; i >= 0; i--) { const [x, y] = en(Math.max(0, va - i * 0.07)); g.fillStyle(i ? 0x8fb4ff : 0xffffff, (1 - i / 7) * (t < 0.5 ? 1 : 2 - t * 2)).fillCircle(x, y, 6.5 - i * 0.8); }
        if (t > 0.5) g.lineStyle(3, 0xbcd6ff, 2 - t * 2).strokeCircle(...en(1), 8 + (t - 0.5) * 34);
        return;
      }
      g.lineStyle(3.5, 0xfff1cf, t < 0.5 ? 1 : 2 - t * 2).lineBetween(...en(Math.max(0, va - 0.25)), ...en(va));
      return;
    }
    g.lineStyle(5 * (1 - t) + 1, 0xfff1cf, 1 - t).beginPath();
    g.arc(medio(d.x), medio(d.y), Math.max(24, (d.alcance ?? 1.7) * 20), d.angulo - 1.1 + t * 0.5, d.angulo + 1.1);
    g.strokePath();
  },
  golpeHeroe(g, d, t) { // solo se dibuja cuando el escudo paró el golpe entero: chispas de metal
    if (!d.parado) return;
    for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.35; const [x, y] = [medio(d.x) - 8, medio(d.y) - 2]; g.lineStyle(3 * (1 - t) + 0.5, i % 2 ? 0xffe27a : 0xffffff, 1 - t).lineBetween(...hacia(x, y, a, 8 + t * 14), ...hacia(x, y, a, 14 + t * 26)); }
  },
  ...EFECTOS_HEREDADO,
  ...EFECTOS_ESENCIA,
  ...EFECTOS_LLAMA,
  heroeCae: caeRayo(0xff4a52, 0xffd2c8, 5),
  heroeLibre: caeRayo(0xffb658, 0xfff8e6, 6),
  heroeVuelve: caeRayo(0xffd27a, 0xfff8e6, 5),
  poderNuevo: anillo(COLOR.claro, 6),
  portal: anillo(0xc58bff, 9),
  portalCruzado: anillo(COLOR.claro, 8),
  viaje: anillo(0xc58bff, 2.5),
  lagrima: anillo(COLOR.claro, 4),
  cofre: anillo(COLOR.oro, 1.5),
  guardia: anillo(COLOR.mal, 5),
  ellaDespierta: anillo(COLOR.mal, 13),
  ellaLlama: anillo(0xc58bff, 5),
  ellaMira(g, d, t) {
    g.lineStyle(16 * (1 - t) + 1, COLOR.claro, 1 - t).lineBetween(medio(d.x), medio(d.y) - 50, medio(d.ax), medio(d.ay));
  },
  cueva: anillo(0x9a5cff, 8),
  entraCueva: anillo(0xcfe4ff, 3),
  saleCueva: anillo(0xcfe4ff, 3),
  faltanChispas: anillo(0x7fa8ff, 4),
  cofreMagico: anillo(0x7df0ff, 3),
  puerta: anillo(0xc58bff, 16),
  fogon: anillo(COLOR.brasa, 6),
  espejos: anillo(COLOR.claro, 7),
  espejoGira: anillo(COLOR.mal, 4),
  espejoPuesto(g, d, t, luz) { halo(luz, medio(d.x), medio(d.y) - 20, T * 4, 0xffe2a1, Math.sin(Math.min(1, t * 1.4) * Math.PI)); anillo(COLOR.claro, 5)(g, d, t); },
  espejoRoto(g, d, t, luz) { esquirlas(g, medio(d.x), medio(d.y) - 16, t, 0xcfe9f0, 12, 60, d.x); anillo(COLOR.mal, 2)(g, d, t, luz); },
  rayoLlega: anillo(COLOR.brasa, 14),
  atrapado: anillo(0xff9d3c, 2.5),
  llavera: anillo(0xffe2a1, 4),
  llaveraLlega(g, d, t, luz) { halo(luz, medio(d.x), medio(d.y) - 10, T * 4, COLOR.brasa, Math.sin(Math.min(1, t * 1.4) * Math.PI)); anillo(COLOR.claro, 5)(g, d, t); },
  llaveraSusto: anillo(COLOR.mal, 8),
  mano: anillo(0x8fb4ff, 14),
  manoCierra: anillo(0x8fb4ff, 2.5),
  manoGolpe(g, d, t, luz) { g.fillStyle(0x070a18, 0.7 * (1 - t)).fillCircle(medio(d.x), medio(d.y), 2.4 * T * Math.sqrt(t)); anillo(0x8fb4ff, 3.4)(g, d, t, luz); },
  manoTieneLuz(g, d, t, luz) { halo(luz, medio(d.x), medio(d.y), T * 3 * (1 - t), COLOR.brasa, 1 - t); anillo(0x8fb4ff, 6)(g, d, t); },
  manoSeVa(g, d, t) { for (let i = 0; i < 9; i++) g.fillStyle(0x070a18, 0.6 * (1 - t)).fillCircle(medio(d.x) + Math.sin(i * 2.1) * (20 + t * 70), medio(d.y) + Math.cos(i * 2.1) * (14 + t * 50), 22 * (1 - t * 0.5)); },
  salvado(g, d, t, luz) { halo(luz, medio(d.x), medio(d.y) - 14, T * 3, COLOR.brasa, Math.sin(Math.min(1, t * 1.5) * Math.PI)); esquirlas(g, medio(d.x), medio(d.y) - 14, t, 0xe6e0ee, 10, 44, d.x); anillo(COLOR.claro, 3)(g, d, t); },
  seApago(g, d, t) { for (let i = 0; i < 7; i++) g.fillStyle(0x1a1622, 0.6 * (1 - t)).fillCircle(medio(d.x) + Math.sin(i * 2 + t * 3) * 13, medio(d.y) - 16 - t * (30 + i * 9), 7 + t * 9); },
  eternaRinde: anillo(0xffe2a1, 11),
  eternaSeSuelta: anillo(COLOR.mal, 14),
  eternaEncerrada(g, d, t, luz) { halo(luz, medio(d.x), medio(d.y), T * 9 * Math.sqrt(t), 0xffc46b, 1 - t); for (const k of [6, 12, 20]) anillo(k > 12 ? COLOR.claro : COLOR.brasa, k)(g, d, t); },
  eternaDespierta: anillo(COLOR.mal, 18),
  eternaLlama: anillo(0xc58bff, 10),
  eternaCarga(g, d, t) { tramo(g, [medio(d.x), medio(d.y) - 80], [medio(d.ax), medio(d.ay)], 3, 0x7a3cd0, 0xff8a7a, 1 - t); },
  semijefe: anillo(COLOR.mal, 4),
  lluviaCae(g, d, t, luz) { if (d.que in COLOR_GOLPE) return golpeSemi(g, d, t, luz); for (const p of d.puntos) if (d.apagon) { g.fillStyle(0x0a0412, 0.8 * (1 - t)).fillCircle(medio(p.x), medio(p.y), d.radio * T * Math.sqrt(t)); anillo(0xc58bff, d.radio)(g, p, t); } else EFECTOS.explosion(g, { ...p, radio: d.radio }, t, luz); },
  dragonDespierta: anillo(COLOR.mal, 9),
  peligroCae: efectoPeligro,
  dragonAliento: efectoAliento,
  dragonCae: anillo(0xff5a2a, 3.2),
  dragonLlama: anillo(0xc58bff, 5),
  dragonVencido: anillo(COLOR.brasa, 10),
  chispas: anillo(COLOR.claro, 9),
  pideMascota: anillo(COLOR.brasa, 6),
  mascotaLibre: anillo(COLOR.brasa, 3),
  // La sombra se le suelta y se va para arriba; lo que queda es la brasa que tenía adentro.
  guardianLibre(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y)];
    halo(luz, x, y, T * 4, COLOR.brasa, Math.sin(Math.min(1, t * 1.4) * Math.PI));
    anillo(COLOR.claro, 6)(g, d, t);
    for (let i = 0; i < 22; i++) {
      const k = (t * 1.5 + i / 22) % 1;
      const [px, py] = [x + Math.sin(i * 2.4 + t * 5) * (14 + (i % 5) * 9), y + 14 - k * 130];
      g.fillStyle(i % 3 ? 0xffc46b : 0x2a1740, (1 - k) * (1 - t)).fillCircle(px, py, i % 3 ? 3 : 7 * (1 - k * 0.5));
    }
  },
  parteFaro: anillo(COLOR.oro, 4),
  armador: anillo(COLOR.oro, 7),
  duenoSale: anillo(0x8fb4ff, 20),
  duenoPierde: anillo(0x8fb4ff, 12),
  eclipseCae: caeEclipse,
  // Se deshace en estrellas que suben.
  duenoCae(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y)];
    halo(luz, x, y - 40, T * 7 * Math.sqrt(t), 0x8fb4ff, 0.8 * (1 - t));
    anillo(0xdfe9ff, 16)(g, d, Math.min(1, t * 1.6));
    for (let i = 0; i < 70; i++) {
      const k = Math.max(0, Math.min(1, t * 1.5 - (i % 10) * 0.04));
      const [px, py] = [x + Math.cos(i * 2.399) * (20 + k * (60 + (i * 53) % 260)), y - 30 + Math.sin(i * 2.399) * 40 - k * (120 + (i * 37) % 330)];
      poligono(g, i % 3 ? 0xdfe9ff : 0xffe2a1, px, py, (3 + (i % 3)) * (1 - t * 0.6), 4, i + t * 3, k ? 1 - t * t : 0);
    }
  },
  animo: anillo(COLOR.brasa, 2.2),
  oleadaPiedra: anillo(COLOR.mal, 16),
  hordaNucleo: anillo(COLOR.mal, 13),
  tandaPiedra: anillo(COLOR.mal, 11),
  comboHielo(g, d, t, luz) { esquirlas(g, medio(d.x), medio(d.y), t, 0xd8f6ff, 9, 46, d.x); anillo(0x9fe8ff, 1.8)(g, d, t, luz); },
  comboArde: anillo(0xff7a1a, 1.6),
  // Lo que hace una mutación en el momento en que pasa.
  rara(g, d, t, luz) {
    const [color, claro] = COLOR_RARA[d.que];
    const [x, y] = [medio(d.x), medio(d.y)];
    if (d.que === 'luz') halo(luz, x, y, d.radio * T * Math.sqrt(t), color, (1 - t) * 1.2);
    else anillo(color, d.radio)(g, d, t);
    esquirlas(g, x, y, t, claro, d.que === 'luz' ? 14 : 8, d.que === 'luz' ? 60 : 26, d.x);
  },
  // Una pareja de torres hizo lo suyo: un destello celeste, del color con que se las muestra juntas.
  pareja(g, d, t, luz) { esquirlas(g, medio(d.x), medio(d.y), t, 0xbff6f5, 6, 30, d.x); anillo(0x6fe3e1, 1.1)(g, d, t, luz); },
  tajoGuerrero(g, d, t) {
    const angulo = Math.atan2(d.ay - d.y, d.ax - d.x);
    g.lineStyle(3.5 * (1 - t) + 1, 0xfff1cf, 1 - t).beginPath();
    g.arc(medio(d.x), medio(d.y), 17, angulo - 1 + t * 0.5, angulo + 1);
    g.strokePath();
  },
  // El Núcleo juntó una carga: primero chupa el calor de alrededor, después estalla en olas, lenguas de fuego y brasas que salen volando.
  nucleoFuerte(g, d, t, luz) {
    const [x, y] = [medio(d.x), medio(d.y)];
    const junta = Math.min(1, t / 0.22); // el primer quinto: se carga
    if (t < 0.22) {
      for (let i = 0; i < 3; i++) { const k = (junta + i / 3) % 1; g.lineStyle(3, 0xffb658, k * 0.8).strokeCircle(x, y, T * 6.5 * (1 - k)); }
      halo(luz, x, y - 8, T * (1 + junta * 2.2), 0xffe9bd, 0.5 + junta * 0.5);
      return;
    }
    const k = (t - 0.22) / 0.78; // el resto: desborda
    const sale = 1 - (1 - k) ** 2.4;
    g.fillStyle(0xff7a1a, 0.2 * (1 - k)).fillCircle(x, y, T * 9 * sale); // el piso queda tibio
    halo(luz, x, y - 8, T * (3.4 - k * 1.6), 0xffe9bd, (1 - k) * 1.6);
    halo(luz, x, y, T * 9 * sale, 0xff8a2a, (1 - k) * 0.5);
    for (let i = 0; i < 4; i++) { // olas de calor, una atrás de otra
      const o = (k - i * 0.14) / (1 - i * 0.14);
      if (o <= 0) continue;
      const va = 1 - (1 - o) ** 2;
      g.lineStyle(7 * (1 - o) + 1.5, i % 2 ? 0xffe2a1 : 0xff9d3c, (1 - o) * 0.95).strokeCircle(x, y, T * (1 + 9.5 * va));
    }
    const largo = T * 5.2 * Math.sin(Math.min(1, k * 1.7) * Math.PI) ** 0.7; // lenguas que salen y se recogen
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.12;
      const [ux, uy, m] = [Math.cos(a), Math.sin(a), largo * (i % 2 ? 0.62 : 1)];
      const [bx, by] = [x + ux * T * 0.9, y + uy * T * 0.9];
      g.fillStyle(0xe0691f, 0.85 * (1 - k)).fillTriangle(bx - uy * 9, by + ux * 9, bx + uy * 9, by - ux * 9, bx + ux * m, by + uy * m);
      g.fillStyle(0xffe2a1, 0.9 * (1 - k)).fillTriangle(bx - uy * 4, by + ux * 4, bx + uy * 4, by - ux * 4, bx + ux * m * 0.62, by + uy * m * 0.62);
    }
    for (let i = 0; i < 46; i++) { // brasas que vuelan y caen
      const [a, lejos] = [i * 2.399, T * (2.2 + ((i * 53) % 80) / 10) * sale];
      g.fillStyle(i % 3 ? 0xffb658 : 0xfff3d0, 1 - k).fillCircle(x + Math.cos(a) * lejos, y + Math.sin(a) * lejos - Math.sin(k * Math.PI) * (14 + (i % 5) * 8), 2 + (i % 3));
    }
  },
  guerreroCae: anillo(COLOR.brasa, 0.9),
  recluta: anillo(COLOR.brasa, 1.1),
  obraLista(g, d, t, luz) { esquirlas(g, medio(d.x), medio(d.y), t, 0xffe2a1, 7, 24, d.x); anillo(COLOR.claro, 0.9)(g, d, t, luz); },
  mareaAviso: anillo(COLOR.mal, 9),
  mareaSale: anillo(COLOR.mal, 14),
  hordaAviso: anillo(COLOR.mal, 9),
  hordaSale: anillo(COLOR.mal, 14),
  oleadaVencida: anillo(COLOR.brasa, 14),
  hordaVencida: anillo(COLOR.brasa, 12),
  piedraAviso: anillo(COLOR.mal, 5),
  piedraRota: anillo(COLOR.claro, 7),
  regreso: anillo(0x8f4b9e, 3.5),
  recogido: anillo(0xc58bff, 1.6),
  volar: anillo(COLOR.brasa, 1.8),
  avisa: anillo(COLOR.mal, 1.2),
  esfuma: anillo(0x9ff4ff, 1),
  fuegoChoca(g, d, t, luz) { esquirlas(g, medio(d.x), medio(d.y) - 6, t, 0xffa14a, 8, 24, d.x); anillo(0xff7a2a, 0.7)(g, d, t, luz); },
  aterrizar: anillo(COLOR.brasa, HEROE.alas.golpe.radio),
  alas: anillo(COLOR.brasa, 6),
  alasTomadas: anillo(COLOR.brasa, 4),
  nivel: anillo(COLOR.brasa, 0.95),
  despertar: anillo(COLOR.mal, 4),
  hallazgo: descubrimiento,
  hoguera: anillo(COLOR.brasa, 11),
  agotada: anillo(COLOR.oro, 1),
  destruida() {}, // ver dibujarDerrumbes
  escombros() {}, // van en el piso: ver dibujarEscombros
};

// Se ve por encima de la oscuridad: una aguja negra con grietas que laten.
function dibujarPiedra(g, p, reloj) {
  const [x, y] = [medio(p.x), medio(p.y)];
  const late = 0.6 + Math.sin(reloj * (p.golpeada ? 9 : 2.5)) * 0.4;
  g.fillStyle(COLOR.mal, 0.08 + late * 0.1).fillCircle(x, y - 6, 34);
  figura(g, 0x3a1a22, [x - 17, y + 13], [x - 13, y - 14], [x - 3, y - 36], [x + 9, y - 21], [x + 17, y + 13]);
  figura(g, 0x0a080c, [x - 14, y + 11], [x - 11, y - 13], [x - 3, y - 32], [x + 7, y - 19], [x + 14, y + 11]);
  g.lineStyle(2, COLOR.mal, late);
  g.lineBetween(x - 3, y - 26, x + 1, y - 13).lineBetween(x + 1, y - 13, x - 6, y - 2).lineBetween(x - 6, y - 2, x + 3, y + 9).lineBetween(x + 1, y - 13, x + 8, y - 7);
  if (p.vida < p.vidaMax) barra(g, x, y - 46, 44, p.vida / p.vidaMax, COLOR.mal);
}

/** Un arco de piedra con un remolino adentro, bastante más alto que el héroe. `oscuro`: el que lleva al episodio 2, negro y rojo. */
function dibujarPortal(g, p, reloj, oscuro = false) {
  const [halo, fondo, velo, luz] = oscuro ? [0xff4a34, 0x0a0204, 0x8f1f10, 0xffb39a] : [0xc58bff, 0x1b0b36, 0x7b3fd0, 0xf3e6ff];
  const [x, piso] = [medio(p.x), medio(p.y) + 20];
  const y = piso - 62; // el centro del remolino
  const [rx, ry] = [33, 52];
  const pulso = Math.sin(reloj * 2.2);
  g.fillStyle(0x000000, 0.45).fillEllipse(x, piso + 3, 124, 26);
  for (const [k, alfa] of [[1.9, 0.07], [1.5, 0.1]]) g.fillStyle(halo, alfa + pulso * 0.02).fillEllipse(x, y, rx * 2 * k, ry * 2 * k * 0.86);
  // Escalones y arco, de bloques sueltos: se ven viejos.
  g.fillStyle(0x1d1a24).fillRect(x - 58, piso - 9, 116, 12).fillStyle(0x6d6878).fillRect(x - 56, piso - 9, 112, 6);
  g.fillStyle(0x1d1a24).fillRect(x - 49, piso - 17, 98, 9).fillStyle(0x8a8496).fillRect(x - 47, piso - 16, 94, 5);
  const BLOQUES = 15;
  for (let i = 0; i < BLOQUES; i++) {
    const [a, b] = [i, i + 0.9].map((n) => Math.PI * (0.8 + (n / BLOQUES) * 1.4));
    const clave = i === (BLOQUES - 1) / 2; // la piedra de arriba, más grande
    const en = (t, k) => [x + Math.cos(t) * (rx + k), y + Math.sin(t) * (ry + k)];
    const grueso = clave ? 24 : 15 + (i % 3) * 2;
    figura(g, 0x1d1a24, en(a - 0.02, 0), en(a - 0.02, grueso + 2), en(b + 0.02, grueso + 2), en(b + 0.02, 0));
    figura(g, clave ? 0xb9b2c6 : [0x77718a, 0x8a8496, 0x6d6878][i % 3], en(a, 3), en(a, grueso), en(b, grueso), en(b, 3));
  }
  poligono(g, halo, x, y - ry - 13, 6 + pulso, 4, 0); // una gema en la clave
  g.fillStyle(luz).fillCircle(x, y - ry - 13, 2);
  // El remolino: brazos que giran hacia adentro.
  g.fillStyle(fondo).fillEllipse(x, y, rx * 2 + 5, ry * 2 + 5);
  for (let brazo = 0; brazo < 4; brazo++) {
    for (let i = 0; i < 13; i++) {
      const k = 1 - i / 13;
      const a = brazo * (Math.PI / 2) + i * 0.33 + reloj * 1.5;
      g.fillStyle(i > 8 ? luz : i > 4 ? halo : velo, 0.3 + (1 - k) * 0.5).fillEllipse(x + Math.cos(a) * rx * k * 0.86, y + Math.sin(a) * ry * k * 0.86, 4 + k * 12, 6 + k * 15);
    }
  }
  g.fillStyle(luz, 0.85).fillEllipse(x, y, 11 + pulso * 3, 18 + pulso * 4);
  g.lineStyle(2.5, halo, 0.9).strokeEllipse(x, y, rx * 2 + 4, ry * 2 + 4);
  for (let i = 0; i < 9; i++) { // motas que el portal se va tragando
    const k = 1 - ((reloj * 0.35 + i / 9) % 1);
    const a = i * 2.4 + (1 - k) * 2;
    g.fillStyle(luz, 1 - k * 0.8).fillCircle(x + Math.cos(a) * (12 + k * 62), y + Math.sin(a) * (16 + k * 66), 2.4 * k + 0.6);
  }
}

function dibujarLagrima(g, l, reloj) {
  const [x, y] = [medio(l.x), medio(l.y) - 8 + Math.sin(reloj * 2) * 3];
  const late = (reloj * 0.6) % 1;
  g.lineStyle(2, COLOR.claro, 0.8 * (1 - late)).strokeCircle(x, y, 12 + late * 36);
  g.fillStyle(0xffe27a, 0.25).fillCircle(x, y, 20);
  figura(g, 0x7a4a10, [x, y - 17], [x + 10, y + 2], [x, y + 13], [x - 10, y + 2]);
  figura(g, 0xffe27a, [x, y - 13], [x + 7, y + 2], [x, y + 9], [x - 7, y + 2]);
  figura(g, 0xffffff, [x, y - 13], [x, y + 9], [x - 7, y + 2]);
}

/** Flechas en los bordes por donde va a venir la próxima oleada. */
function dibujarAmenaza(g, estado, reloj) {
  g.fillStyle(COLOR.mal, 0.55 + Math.sin(reloj * 3) * 0.25);
  const { x, y } = estado.nucleo;
  for (const borde of estado.bordes) {
    const a = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][borde];
    for (const lado of [-3, 0, 3]) {
      const [cx, cy] = hacia(medio(x), medio(y), a, 9 * T);
      const [bx, by] = hacia(cx, cy, a + Math.PI / 2, lado * T * 0.7);
      const [px, py] = hacia(bx, by, a, -20);
      const [qx, qy] = hacia(bx, by, a + Math.PI / 2, 13);
      const [rx, ry] = hacia(bx, by, a - Math.PI / 2, 13);
      g.fillTriangle(px, py, qx, qy, rx, ry);
    }
  }
}

const COLOR_GUERREROS = 0x6fc4ff; // celeste: no se confunde con el alcance de la torre ni con la luz
function dibujarSeleccion(g, estado, c) {
  g.lineStyle(2, 0xffe2a1).strokeRect(c.x * T, c.y * T, T, T);
  const { alcance } = atributos(c);
  const { aura, luz, guardia, siembra } = CONSTRUCCIONES[c.tipo];
  if (alcance) circuloAlcance(g, c.x, c.y, alcance);
  // El círculo grande es hasta dónde se puede mandar a los guerreros; el chico, de otro color, lo que cuidan desde donde esperan.
  if (guardia) circuloAlcance(g, (c.reunion ?? c).x, (c.reunion ?? c).y, alcance * GUERREROS.zona, 0.1, COLOR_GUERREROS);
  if (siembra && c.reunion) circuloAlcance(g, c.reunion.x, c.reunion.y, siembra + 0.3, 0.1, COLOR_GUERREROS);
  if (c.reunion) { // el lugar donde se los mandó a esperar, o donde van las minas: un banderín
    const [x, y] = [medio(c.reunion.x), medio(c.reunion.y)];
    g.lineStyle(1.5, COLOR.brasa, 0.5).lineBetween(medio(c.x), medio(c.y), x, y);
    g.lineStyle(2.5, 0xffe9bd, 1).lineBetween(x, y + 8, x, y - 16).fillStyle(COLOR.brasa, 1).fillTriangle(x, y - 16, x + 13, y - 11, x, y - 6);
    g.lineStyle(2, COLOR.brasa, 0.8).strokeEllipse(x, y + 8, 22, 9);
  }
  if (aura) circuloAlcance(g, c.x, c.y, radioAura(estado, c), 0.1);
  else if (luz && estado.modo === 'expansion') circuloAlcance(g, c.x, c.y, radioLuz(estado, c.tipo), 0.04);
}

/** El Núcleo con una carga sin usar: desborda. Olas de calor que se alejan despacio, brasas que suben y un resplandor que late. */
function dibujarDesborde(g, luz, nucleo, reloj) {
  const [x, y] = [medio(nucleo.x), medio(nucleo.y)];
  halo(luz, x, y - 8, T * (1.9 + Math.sin(reloj * 3.1) * 0.25), 0xffb658, 0.75);
  for (let i = 0; i < 3; i++) {
    const k = (reloj * 0.42 + i / 3) % 1;
    g.lineStyle(2.5, 0xff9d3c, (1 - k) * 0.7).strokeCircle(x, y, T * (0.9 + k * 2.6));
  }
  for (let i = 0; i < 12; i++) {
    const k = (reloj * 0.55 + i * 0.137) % 1;
    const a = i * 2.399 + Math.sin(reloj * 0.7 + i) * 0.2;
    g.fillStyle(i % 3 ? 0xffb658 : 0xfff3d0, 1 - k).fillCircle(x + Math.cos(a) * T * (0.5 + k * 0.9), y - 6 + Math.sin(a) * T * 0.4 - k * 58, 2.6 * (1 - k * 0.5));
  }
}

/** El Núcleo avivado las diez veces: rayos de luz que giran para los dos lados, un resplandor fuerte y brasas doradas que suben sin parar. */
function dibujarEsplendor(g, luz, nucleo, reloj) {
  const [x, y] = [medio(nucleo.x), medio(nucleo.y) - 6];
  halo(luz, x, y, T * (3.1 + Math.sin(reloj * 1.7) * 0.2), 0xffc64a, 0.24);
  halo(luz, x, y, T * 1.2, 0xffd27a, 0.28); // suave: tiene que brillar sin tapar al Núcleo ni al héroe
  for (const [cuantos, largo, giro, ancho, color, alfa] of [[10, 3.4, 0.16, 0.075, 0xffd27a, 0.2], [7, 2.5, -0.24, 0.06, 0xfff3d0, 0.26]]) {
    for (let i = 0; i < cuantos; i++) {
      const a = (i / cuantos) * Math.PI * 2 + reloj * giro;
      const [cerca, r] = [T * 1.05, T * largo * (1 + Math.sin(reloj * 1.3 + i * 2.1) * 0.12)]; // nacen en el borde y se afinan hacia afuera
      luz.fillStyle(color, alfa * 1.6).fillTriangle(x + Math.cos(a - ancho * 1.7) * cerca, y + Math.sin(a - ancho * 1.7) * cerca, x + Math.cos(a + ancho * 1.7) * cerca, y + Math.sin(a + ancho * 1.7) * cerca, x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
  }
  g.lineStyle(2, 0xffe2a1, 0.55 + Math.sin(reloj * 2) * 0.2).strokeCircle(x, y + 6, T * 1.35);
  for (let i = 0; i < 18; i++) {
    const k = (reloj * 0.3 + i * 0.093) % 1;
    const a = i * 2.399 + reloj * 0.25;
    g.fillStyle(i % 2 ? 0xffd27a : 0xfff8e6, (1 - k) * 0.95).fillCircle(x + Math.cos(a) * T * (0.7 + k * 0.7), y + 8 + Math.sin(a) * T * 0.5 - k * 74, 2.4 * (1 - k * 0.4));
  }
}

/** Dónde va a caer el poder de dios que se está por lanzar: su zona, del color del sello, bajo el mouse. */
function dibujarMira(g, { id, x, y, radio, mal, nucleo }, reloj) {
  const [cx, cy, r, color] = [medio(x), medio(y), radio * T, mal ? 0xe0503c : COLOR_DIOS[id]];
  if (nucleo) g.lineStyle(3, COLOR_DIOS[id], 0.5).strokeCircle(medio(nucleo.x), medio(nucleo.y), IMBUIR.lejos * T); // el altar: hasta dónde se puede poner
  if (id !== 'meteoro') { // ni el haz ni la poza son un círculo: el borde se mueve mientras se elige
    const borde = contorno(cx, cy, r, reloj * 0.8);
    g.fillStyle(color, 0.12).fillPoints(borde, true).lineStyle(3, color, 0.65 + Math.sin(reloj * 6) * 0.25).strokePoints(borde, true);
  } else g.fillStyle(color, 0.1).fillCircle(cx, cy, r).lineStyle(3, color, 0.65 + Math.sin(reloj * 6) * 0.25).strokeCircle(cx, cy, r);
  for (let i = 0; i < 4; i++) { const a = reloj * 0.8 + i * Math.PI / 2; g.lineStyle(3, 0xfff8e6, 0.9).lineBetween(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, cx + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 1.08); }
  g.fillStyle(0xfff8e6, 0.9).fillCircle(cx, cy, 3);
}

// Los poderes de dios: el meteoro lo pinta meteoro.js; los que se quedan un rato, zonas-dios.js. Sin placa de video, un círculo.
const COLOR_DIOS = { meteoro: 0xff7a3a, sol: 0xfff3bd, manantial: 0x7ccb6b, altar: 0xff8a2a };
function dibujarZona({ frente: g, meteoros }, z, estado, reloj) {
  if (z.que === 'meteoro' || z.que === 'meteorito') { // ya caído, lo que arde es parte del impacto
    if (estado.tiempo < z.cae) meteoros.caida(g, z, (estado.tiempo - z.desde) / Math.max(0.01, z.cae - z.desde), reloj);
    return;
  }
  if (g.scene.renderer.type === Phaser.WEBGL) return;
  const [x, y, r, color] = [medio(z.x), medio(z.y), z.radio * T, COLOR_DIOS[z.que]];
  const late = 0.5 + Math.sin(reloj * 4) * 0.5;
  g.fillStyle(color, 0.1 + late * 0.07).fillCircle(x, y, r).lineStyle(2.5, color, 0.6 + late * 0.3).strokeCircle(x, y, r);
}

/** Una obra: el andamio de madera, el martillo que pega y un aro que se va cerrando con lo que falta. */
function dibujarObra(g, c, k, reloj) {
  const [x, y] = [medio(c.x), medio(c.y)];
  const [alto, alfa] = [34, 1 - k * 0.55]; // el andamio se va aclarando a medida que aparece lo de adentro
  g.lineStyle(3, 0x3a2616, alfa).lineBetween(x - 17, y + 15, x - 17, y + 15 - alto).lineBetween(x + 17, y + 15, x + 17, y + 15 - alto);
  g.lineStyle(2, 0x8a5a34, alfa).lineBetween(x - 17, y + 15, x - 17, y + 15 - alto).lineBetween(x + 17, y + 15, x + 17, y + 15 - alto);
  g.lineStyle(2.5, 0xa87445, alfa).lineBetween(x - 20, y + 3, x + 20, y + 3).lineBetween(x - 20, y - 11, x + 20, y - 11);
  g.lineStyle(1.5, 0x6b4528, alfa).lineBetween(x - 17, y + 15, x + 17, y + 3).lineBetween(x + 17, y + 3, x - 17, y - 11);
  const golpe = Math.abs(Math.sin(reloj * 7 + c.id)); // el martillo sube y baja; abajo de todo saltan chispas
  const [mx, my] = [x + 9, y - 13 - golpe * 9];
  g.lineStyle(2.5, 0xc9a36a, 1).lineBetween(mx, my, mx + 11, my - 5).fillStyle(0xc9d0d4, 1).fillRect(mx - 5, my - 4, 9, 7);
  if (golpe < 0.3) for (const [dx, dy] of [[-8, -4], [-2, -9], [6, -7]]) g.fillStyle(0xffd27a, 1 - golpe * 3).fillCircle(mx + dx, my + 6 + dy * (1 - golpe), 1.6);
  g.lineStyle(5, 0x0a0806, 0.75).strokeCircle(x, y, 23);
  g.lineStyle(3, 0xffc64a, 1).beginPath();
  g.arc(x, y, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.01, k));
  g.strokePath();
}

// Se dibuja por encima de la oscuridad: un meteorito lejano se ve brillar y tienta a ir a buscarlo.
/** Lo que el meteorito le hizo al suelo: la quemadura y el surco por donde entró. Va en la capa del piso: pasa por debajo de torres y muros. */
function surcoMeteorito(g, m, reloj) {
  const [x, y] = [medio(m.x), medio(m.y)];
  g.fillStyle(0x0b0908, 0.22).fillEllipse(x + 6, y + 1, 92, 50).fillStyle(0x0b0908, 0.3).fillEllipse(x + 2, y + 3, 66, 36);
  // Entró en diagonal: el surco es hondo cerca de la piedra y se afina hasta perderse.
  const PASOS = 9;
  const en = (k) => [x + 12 + k * 62, y - 4 - k * 43 + Math.sin(k * 5 + m.x) * 3];
  for (const [ancho, color, alfa, corre] of [[11, 0x4a3a2c, 0.5, 2.5], [8, 0x17110e, 0.62, 0], [4, 0x060505, 0.6, 0.5]]) {
    for (let i = 0; i < PASOS; i++) {
      const k = i / PASOS;
      const [px, py] = en(k);
      g.fillStyle(color, alfa * (1 - k) ** 0.8).fillEllipse(px, py + corre, ancho * 2 * (1 - k * 0.72), ancho * 1.25 * (1 - k * 0.72));
    }
  }
  for (let i = 0; i < 9; i++) { // terrones que saltaron a los costados, y brasas que siguen prendidas adentro
    const k = 0.08 + (i / 9) * 0.8;
    const [px, py] = en(k);
    const lado = i % 2 ? 1 : -1;
    g.fillStyle(i % 3 ? 0x3d322b : 0x54443a, 0.85 * (1 - k * 0.6)).fillCircle(px + lado * 6 * (1 - k * 0.5), py + lado * 9 * (1 - k * 0.5), 2.6 * (1 - k * 0.5));
    if (i < 6) g.fillStyle(0xff7a2c, (0.45 + Math.sin(reloj * 3 + i * 1.7 + m.x) * 0.3) * (1 - k)).fillCircle(px + Math.sin(i * 4) * 3, py, 1.7);
  }
}

function dibujarMeteorito(g, m, reloj) {
  const [x, y] = [medio(m.x), medio(m.y)];
  const pulso = (reloj * 0.6 + m.x * 0.37) % 1;
  g.fillStyle(0x0b0908, 0.55).fillEllipse(x, y + 5, 40, 22); // el fondo del cráter
  g.lineStyle(2, 0xc58bff, 0.7 * (1 - pulso)).strokeCircle(x, y, 12 + pulso * 34);
  // El borde del cráter. La piedra clavada la pone meteoro.js.
  for (let i = 0; i < 7; i++) { const [px, py] = hacia(x, y + 5, 0.5 + i * 0.52, 19); g.fillStyle(i % 2 ? 0x2a2422 : 0x3d322b).fillCircle(px, py * 0.5 + (y + 5) * 0.5 + 3, 5 + (i % 3)); }
  // El humo sube y se abre.
  for (let i = 0; i < 4; i++) {
    const k = (reloj * 0.33 + i / 4 + m.x * 0.37) % 1;
    g.fillStyle(0x4a4444, 0.34 * (1 - k)).fillCircle(x + 3 + Math.sin(k * 5 + i * 2) * 5 + k * 12, y - 8 - k * 44, 5 + k * 11);
  }
}

function circuloAlcance(g, x, y, alcance, alfa = 0.08, color = 0xffe2a1) {
  g.fillStyle(color, alfa).fillCircle(medio(x), medio(y), alcance * T);
  g.lineStyle(color === 0xffe2a1 ? 1.5 : 2.2, color, color === 0xffe2a1 ? 0.6 : 0.85).strokeCircle(medio(x), medio(y), alcance * T);
}

function dibujarVistaPrevia(g, estado, { que, x, y, valida }) {
  if (estado.modo !== 'expansion') {
    g.lineStyle(1, 0xffe2a1, 0.22);
    for (const c of estado.construcciones) {
      if (CONSTRUCCIONES[c.tipo].familia !== 'muro') g.strokeCircle(medio(c.x), medio(c.y), MAPA.alcanceConstruir * T);
    }
  }
  // La cuadrícula aparece solo alrededor de donde vas a construir, y se pierde hacia afuera.
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
    const alfa = 0.24 * (1 - Math.hypot(i, j) / 4.6);
    if (alfa > 0.01) g.lineStyle(1, 0xffe2a1, alfa).strokeRect((x + i) * T, (y + j) * T, T, T);
  }
  const color = valida ? COLOR.vida : COLOR.mal;
  g.fillStyle(color, 0.35).fillRect(x * T, y * T, T, T);
  g.lineStyle(2, color).strokeRect(x * T, y * T, T, T);
  const nueva = porPoner(estado, que);
  const { luz, aura, guardia } = CONSTRUCCIONES[que];
  const { alcance, alcanceMin } = atributos(nueva); // con las mejoras que ya tiene su tipo: el mismo círculo que se ve al tocarla después de ponerla
  if (alcance) circuloAlcance(g, x, y, alcance);
  if (guardia) circuloAlcance(g, x, y, alcance * GUERREROS.zona, 0.1, COLOR_GUERREROS);
  if (alcanceMin) g.lineStyle(1.5, COLOR.mal, 0.6).strokeCircle(medio(x), medio(y), alcanceMin * T);
  if (luz) circuloAlcance(g, x, y, radioLuz(estado, que), 0.13);
  if (aura && !luz) circuloAlcance(g, x, y, radioAura(estado, nueva), 0.1);
}

/** Una bomba de luz del héroe: una bolita que tiembla, con su sombra en el piso mientras rebota. */
function dibujarBomba(g, b, reloj) {
  const [x, y] = [medio(b.x) + Math.sin(reloj * 43) * 1.6, medio(b.y) - alturaBomba(b) * (medio(1) - medio(0)) + Math.cos(reloj * 37) * 1.6];
  g.fillStyle(0x000000, 0.3).fillEllipse(medio(b.x), medio(b.y) + 3, 12, 5);
  g.fillStyle(0xfff0b0, 0.28).fillCircle(x, y, 15 + Math.sin(reloj * 20) * 3).fillStyle(0xffd27a).fillCircle(x, y, 6).fillStyle(0xffffff).fillCircle(x - 1, y - 1, 3);
}
/** Un pedazo de la estela: un jirón de la misma nube, que se deshace. */
function dibujarRastro(g, x, y, r, queda, reloj) {
  for (let i = 0; i < 6; i++) {
    const fase = x * 0.18 + y * 0.08 + i * 2.4;
    const vive = 0.5 + 0.5 * Math.sin(reloj * (0.6 + i * 0.13) + fase);
    const giro = fase + reloj * 0.14 * (i % 2 ? 1 : -1);
    g.fillStyle(i % 3 ? 0xfff0b0 : 0xffffff, (0.026 + 0.026 * vive) * queda);
    for (const capa of [1, 0.66, 0.36]) g.fillCircle(x + Math.cos(giro) * r * 0.42, y + Math.sin(giro) * r * 0.38, r * (0.4 + 0.2 * vive) * capa);
  }
}
/** La zona que deja al explotar: un fogonazo, y después una nube de luz sin forma, hecha de jirones que crecen y se deshacen cada uno a su ritmo, hasta apagarse. */
function dibujarDestello(g, d, reloj) {
  const dura = d.dura ?? HEROE.bomba.dura;
  const [x, y, r] = [medio(d.x), medio(d.y), radioNube(d) * T];
  if (d.rastro && !d.torre) return dibujarRastro(g, x, y, r, Math.min(1, d.falta / 1.8), reloj);
  const [queda, fogonazo] = [Math.min(1, d.falta / 1.5), Math.max(0, (d.falta - dura + 0.45) / 0.45)];
  for (let i = 0; i < 24; i++) {
    const fase = d.x * 7.3 + d.y * 3.1 + i * 2.4;
    const vive = 0.5 + 0.5 * Math.sin(reloj * (0.45 + (i % 5) * 0.14) + fase);
    const borde = i < 15; // los de afuera hacen el borde, gastado y desparejo; los demás rellenan
    const lejos = r * (borde ? 0.7 + 0.22 * Math.sin(fase * 1.7) + 0.06 * vive : 0.42 * (((i * 37) % 10) / 10));
    const giro = fase + reloj * 0.1 * (i % 2 ? 1 : -1);
    // Cada jirón, en tres capas: se espesa hacia el centro y no se le ve el borde.
    g.fillStyle(i % 3 ? 0xfff0b0 : 0xffffff, (0.012 + 0.016 * vive) * queda * (1 - fogonazo));
    for (const capa of [1, 0.74, 0.5, 0.28]) g.fillCircle(x + Math.cos(giro) * lejos, y + Math.sin(giro) * lejos * 0.92, r * (borde ? 0.22 + 0.2 * vive : 0.38 + 0.16 * vive) * capa);
  }
  if (!fogonazo) return;
  for (let i = 0; i < 7; i++) g.fillStyle(0xffffff, 0.16 * fogonazo).fillCircle(x + Math.cos(i * 0.9) * r * 0.3 * (1 - fogonazo), y + Math.sin(i * 0.9) * r * 0.3 * (1 - fogonazo), r * (0.75 - fogonazo * 0.4));
}
