// El mismo mundo, visto con los ojos del héroe. Solo dibuja: las reglas y la partida siguen siendo las de siempre.
// Una casilla mide 1. x del mapa es x acá; y del mapa es z; la altura es y.
import { ARMAS, CONSTRUCCIONES, DIOSES, ENEMIGOS, HEROE, PASO, TRAJES } from '../datos.js';
import { alturaBomba } from '../reglas/bombas.js';
import { COLOR_GOLPE } from './semijefes.js';
import { construccionEn, dentro } from '../reglas/estado.js';
import { casillasDe, esCorazon } from '../reglas/yacimientos.js';
import { amparado } from '../reglas/combate.js';
import { eterna } from '../reglas/eterna.js';
import { rayo } from '../reglas/espejos.js';
import { ponerCarcel } from './carcel3d.js';
import { ella } from '../reglas/final.js';
import { magiaDe } from '../reglas/heroe.js';
import { COLOR_MAGIA } from './botin.js';
import { iluminada, radioNube } from '../reglas/luz.js';
import { Heredado3D } from './heredado.js';
import { alasSueltas } from '../reglas/vuelo.js';
import { miedo } from '../reglas/mascota.js';
import { objetivo } from '../reglas/misiones.js';
import { avanceObra } from '../reglas/obra.js';
import { biomaEn } from '../reglas/mundo.js';
import { colorDe, pintarSimbolo, simboloDe } from './simbolos.js';
import { fijo } from './base.js';
import { GRADO_COLOR } from './heroe.js';
import { salto } from './cueva.js';
import { DESCUBRIR_3D } from './hallazgos.js';
import { Malla, tono, ver } from './malla.js';
import { crearMonstruo, MONSTRUOS_3D, posar, zorro3D } from './monstruos3d.js';
import { derrumbar3D, morir3D } from './muertes3d.js';
import { unionDe } from './modelos.js';
import { ELLA_3D, HALLADO_3D, RECETAS_3D, registrar } from './modelos3d.js';
import { ARMAS_3D, BRAZO_3D, ESCUDO_3D, FLECHA_3D, GRIMORIO_3D, LARGO_FLECHA, MANO_3D, MUNECA, PUNTA_BASTON, PUNTAS_ARCO } from './manos3d.js';
import { conEscudo } from '../reglas/vocacion.js';
import { C } from './plano.js';
import { brotaManantial, caeMeteorito, caeSol, fogonazo, PODER_3D } from './poderes3d.js';
import { PODER_3D_RAMAS } from './poderes3d-ramas.js';
import { Portal3D } from './portal3d.js';
import { Faro3D } from './faro3d.js';
import { EFECTOS_ESENCIA_3D, Esencias3D } from './esencias.js';
import { Altar3D, EFECTOS_LLAMA_3D } from './imbuir.js';
import { Pantanos3D } from './pantanos3d.js';
import { Terreno3D } from './terreno3d.js';
import { bombita3D, tiro3D } from './tiros3d.js';
import { Tiniebla3D } from './tiniebla3d.js';
import { forma } from './torres.js';
import { pintarMotas, Polvo3D, TONO_AIRE, vivir3D } from './vida3d.js';

const MANOS = 0.31; // tamaño de lo que lleva en las manos
const CODO = [0.36, -0.46, 0.04]; // el derecho, visto desde los ojos
// El arco, visto desde los ojos: dónde se agarra, tamaño, inclinación, cuánto se gira de lado para que se le vea la curva, dónde queda la cuerda floja y tensa, y cuánto tarda en volver a tensarse.
const ARCO = { en: [0.2, -0.3, -0.6], enVuelo: 1.35, tam: 0.27, manos: 0.33, inclina: -0.5, deLado: -0.4, floja: -0.55, tensa: -0.36, espera: 0.12, tarda: 0.5, vuela: 46 };
const ALTURA = 0.95; // de los ojos
const DELANTE = 1.6; // a qué distancia de los ojos se dibujan los símbolos de los lugares
const ZORRO = 0.5; // tamaño de Ascua al lado de los monstruos
const ZORRO_LEJOS = 2.7; // lo más cerca de los ojos que se dibuja
const LEJOS = 40; // donde la niebla ya tapa todo
const NIEBLA = 5; // desde dónde empieza, sin sol: este lado del mundo es el de ellos, y es más oscuro que visto desde arriba
const LUCES = 26; // cuántas se prenden a la vez: las más cercanas
const LUZ_LEJOS = 30;
const MONSTRUOS = 70; // cuántos se dibujan a la vez: los más cercanos
const DETALLE = { min: 0.5, max: 1, paso: 0.125, lento: 1 / 38, rapido: 1 / 56, cada: 0.6, espera: 15 };
const NACEN = 4; // monstruos que se arman por cuadro: si aparece una horda, no da un tirón
const POLVO_MAX = 14; // estallidos de partículas por cuadro // resolución que se adapta a la computadora
const TROZO_CULL = 32;
const REVISAR = 0.4; // segundos entre revisiones de lo que hay en el mapa
const ALCANCE_MANO = 6; // hasta dónde se construye
const LUZ_DE = { farolSanador: 0x9be87a, farolHelado: 0x9fe4ff, farolGuerra: 0xff7a55 };

export class Ojos extends Phaser.Scene {
  constructor() {
    super({ key: 'Ojos', active: true });
  }

  create() {
    this.scale.on('resize', () => this.ajustar());
  }

  get puede() {
    return this.renderer.type === Phaser.WEBGL && Boolean(this.add.world3D);
  }

  /** Tamaño del dibujo según `detalle`: con menos puntos la computadora trabaja menos, y se estira a la pantalla. */
  ajustar() {
    if (!this.mundo) return;
    const { width, height } = this.scale;
    this.mundo.setPosition(width / 2, height / 2).resize(Math.round(width * this.detalle), Math.round(height * this.detalle)).setDisplaySize(width, height);
  }

  /** Si viene lento baja la resolución; si sobra, la sube. Después de bajar espera un rato, para no ir y venir. */
  cuidarRitmo(segundos) {
    this.cuadros = (this.cuadros ?? 0) + 1;
    this.pasado = (this.pasado ?? 0) + segundos;
    this.sinSubir = Math.max(0, (this.sinSubir ?? 0) - segundos);
    if (this.pasado < DETALLE.cada) return;
    const cuadro = this.pasado / this.cuadros;
    this.cuadros = this.pasado = 0;
    const antes = this.detalle;
    if (cuadro > DETALLE.lento) { this.detalle = Math.max(DETALLE.min, antes - DETALLE.paso * (cuadro > DETALLE.lento * 1.7 ? 2 : 1)); this.sinSubir = DETALLE.espera; }
    else if (cuadro < DETALLE.rapido && !this.sinSubir) this.detalle = Math.min(DETALLE.max, antes + DETALLE.paso);
    if (this.detalle !== antes) this.ajustar();
  }

  abrir(estado) {
    if (this.estado !== estado) this.armar(estado);
    this.mundo.setVisible(true);
    this.scene.bringToTop();
    this.falta = 0;
  }

  cerrar() {
    this.mundo?.setVisible(false);
  }

  /** Suelta todo lo de una partida anterior. */
  soltar() {
    this.mundo?.destroy();
    this.mundo = null;
    this.estado = null;
    this.deDia = null;
    this.aca = null; // sin mundo no hay dónde mostrar efectos
  }

  armar(estado) {
    this.soltar();
    this.rayos = []; // las cajas del rayo eran del mundo anterior: si quedaban, el rayo de los espejos no se veía más hasta recargar
    this.estado = estado;
    const { width, height } = this.scale;
    const w = this.mundo = this.add.world3D(width / 2, height / 2, width, height);
    w.setBackgroundColor(0x05070d); // el resto del aire lo pone ponerCielo
    w.setCulling(TROZO_CULL); // no dibuja lo que queda fuera de la cámara
    this.detalle ??= DETALLE.max;
    w.camera.setPerspective(74, 0.03, 120);
    w.setTiledLights();
    this.ponerCielo();
    this.modelos = new Map();
    this.piezas = new Map();
    this.bichos = new Map();
    this.efectos = [];
    this.sacude = 0;
    this.golpe = 1;
    this.versionMapa = -1;
    this.terreno = new Terreno3D(w, this.textures, estado);
    this.entrando = true; // la primera vez puede tardar un poco más: la pantalla recién aparece
    this.formas = new Map(); // las de los monstruos, ya registradas
    this.linterna = w.addLight(0, 1.2, 0, 6, 0xffc890, 1.05);
    this.ajustar();
    this.crearManos();
    this.crearElla();
    this.portal = new Portal3D(w, this.textures, 'portal');
    this.salida = estado.episodio === 2 ? new Faro3D(w) : new Portal3D(w, this.textures, 'salida');
    this.tiniebla = new Tiniebla3D(w, this.textures, estado, this.terreno);
    this.fogonazo = w.addLight(0, 0, 0, 10, 0xffffff, 0);
    this.humos = Array.from({ length: 3 }, () => w.addParticles(0, 0, 0, 'luz', { emitting: false, frequency: 150, lifespan: { min: 2600, max: 4400 }, direction: { x: 0.12, y: 1, z: 0.05 }, speed: { min: 0.55, max: 1.15 }, spread: 13, zone: { x: 0.35, y: 0.1, z: 0.35 }, size: { start: 0.55, end: 2.4 }, alpha: { start: 0.5, end: 0 }, tint: { start: 0x4c4444, end: 0x1c1a1e }, maxParticles: 36 }));
    this.balas = Array.from({ length: 16 }, () => ({ malla: w.addSphere(0, 0, 0, 0.2, null, null, 8).setTint(0xff7a4a).setLighting(false).setGlow(1).setVisible(false), luz: w.addLight(0, 0, 0, 4, 0xff6a3a, 0) }));
    // Las bombas de luz del héroe: la bolita y su chispa mientras rebota, y la luz de la zona que deja.
    this.bombas = Array.from({ length: 4 }, () => ({ malla: w.addSphere(0, 0, 0, 0.13, null, null, 8).setTint(0xfff0b0).setLighting(false).setGlow(1).setVisible(false), luz: w.addLight(0, 0, 0, 5, 0xffe2a0, 0) }));
    this.destellos = Array.from({ length: 3 }, () => ({ malla: w.addSphere(0, 0, 0, 0.3, null, null, 8).setTint(0xfff6d8).setLighting(false).setGlow(1).setVisible(false), luz: w.addLight(0, 0, 0, HEROE.bomba.radio * 1.6, 0xfff0c8, 0) }));
    this.heredado = new Heredado3D(w);
    this.esencias = new Esencias3D(w, this.textures);
    this.altar = new Altar3D(w);
    this.zorro = null;
    this.pantanos = new Pantanos3D(w, this.terreno);
    this.marcas = Array.from({ length: 14 }, () => w.addDecal(0, 0.03, 0, 0, 1, 0, 1, 'luz').setLighting(false).setVisible(false));
    this.luzZorro = w.addLight(0, 0.6, 0, 3.5, 0xff8a30, 0);
    this.cuerpo = [w.addCylinder(0, 0, 0, 0.2, 0.95, null, null, 8), w.addSphere(0, 0, 0, 0.19, null, null, 8)].map((m) => m.setTint(0xffb060).setLighting(false).setTransparent().setAlpha(0.8).setVisible(false));
    this.fantasma = w.addBox(0, 0.5, 0, 1.02, 1, 1.02).setLighting(false).setTransparent().setAlpha(0.35).setVisible(false);
    this.guia = w.addBox(0, 20, 0, 0.35, 40, 0.35).setTint(0xffa040).setLighting(false).setTransparent().setAlpha(0.3).setVisible(false);
    this.cartel = w.addBillboard(0, 0, 0, this.simbolo('hoguera')).setOrigin(0.5, 0.5).setLighting(false).setTransparent().setVisible(false);
    this.carteles = Array.from({ length: 5 }, () => w.addBillboard(0, 0, 0, this.simbolo('hoguera')).setOrigin(0.5, 0.5).setLighting(false).setTransparent().setAlpha(0.75).setVisible(false));
    if (!this.textures.exists('mirada-3d')) pintarMirada(this.textures);
    this.acechan = Array.from({ length: 36 }, () => w.addBillboard(0, 0, 0, 'mirada-3d').setSize(0.34, 0.17).setLighting(false).setTransparent().setVisible(false));
    const polvo = (tinte, mas) => w.addParticles(0, 0, 0, 'luz', { emitting: false, lifespan: { min: 300, max: 800 }, speed: { min: 1, max: 4 }, spread: 180, gravityY: -5, size: { start: 0.28, end: 0.02 }, alpha: { start: 1, end: 0 }, tint: tinte, blendMode: 'ADD', maxParticles: 220, ...mas });
    pintarMotas(this.textures);
    this.aire3d = new Polvo3D(w);
    this.polvos = {
      hojas: w.addParticles(0, 0, 0, 'hoja-3d', { emitting: false, lifespan: { min: 700, max: 1700 }, speed: { min: 0.6, max: 2.2 }, spread: 90, gravityY: -2.2, size: { start: 0.14, end: 0.1 }, alpha: { start: 1, end: 0.2 }, tint: { start: 0xa8803c, end: 0x5a6a2a }, rotation: { min: 0, max: 6.28 }, spin: { min: -4, max: 4 }, maxParticles: 90 }),
      tierra: w.addParticles(0, 0, 0, 'luz', { emitting: false, lifespan: { min: 900, max: 1900 }, speed: { min: 0.3, max: 1.2 }, spread: 85, size: { start: 0.5, end: 1.7 }, alpha: { start: 0.42, end: 0 }, tint: { start: 0x656b7c, end: 0x3c4150 }, maxParticles: 60 }),
      arena: w.addParticles(0, 0, 0, 'veta-3d', { emitting: false, lifespan: { min: 350, max: 900 }, speed: { min: 9, max: 17 }, spread: 7, zone: { x: 1.5, y: 1.1, z: 1.5 }, size: { start: 0.045, end: 0.03 }, alpha: { start: 0.85, end: 0 }, tint: { start: 0xe8c48c, end: 0x94703f }, maxParticles: 480 }),
      bruma: w.addParticles(0, 0, 0, 'luz', { emitting: false, lifespan: { min: 700, max: 1300 }, speed: { min: 6, max: 11 }, spread: 12, zone: { x: 4, y: 1, z: 4 }, size: { start: 1.6, end: 3.6 }, alpha: { start: 0.2, end: 0 }, tint: { start: 0xb08a58, end: 0x6a5032 }, maxParticles: 60 }),
      fuego: polvo({ start: 0xffd890, end: 0xff3a10 }), sombra: polvo({ start: 0xb07cff, end: 0x3a1a6a }), claro: polvo({ start: 0xffffff, end: 0xffc060 }), verde: polvo({ start: 0xd8ff9a, end: 0x3fa040 }), hielo: polvo({ start: 0xffffff, end: 0x7fd0ff }, { blendMode: 'NORMAL', size: { start: 0.16, end: 0.02 } }), sangre: polvo({ start: 0xff8a70, end: 0x80100a }, { size: { start: 0.07, end: 0.01 }, alpha: { start: 0.8, end: 0 } }),
      portal: w.addParticles(0, 1.4, 0, 'luz', { emitting: false, frequency: 45, lifespan: { min: 900, max: 1800 }, speed: { min: 0.2, max: 0.9 }, spread: 180, zone: { x: 0.8, y: 2, z: 0.8 }, size: { start: 0.2, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: { start: 0xffd890, end: 0xa060ff }, blendMode: 'ADD', maxParticles: 90 }),
    };
  }

  /** El cielo y la luz general, sin sol o con sol. Solo toca algo cuando cambia. */
  ponerCielo() {
    const { estado, mundo: w } = this;
    const deDia = Boolean(estado.amanecio || estado.luzTotal);
    if (this.deDia === deDia) return;
    this.deDia = deDia;
    const cielo = deDia ? 'cielo-sol-3d' : 'cielo-3d';
    if (!this.textures.exists(cielo)) (deDia ? pintarCieloConSol : pintarCielo)(this.textures, cielo);
    w.setSky(cielo);
    this.aire = null;
    if (deDia) w.setAmbientColor(0x7a7d84).setDirectionalLight(-0.5, -0.8, -0.35, 0xffd9a8, 0.72).setBackgroundColor(0xb4b0a6).setFog(0xb4b0a6, 12, LEJOS);
    else w.setAmbientColor(estado.episodio === 2 ? 0x2a1c33 : 0x1a2136).setDirectionalLight(-0.5, -1, -0.35, estado.episodio === 2 ? 0xc58fb4 : 0x8094d0, 0.34).setBackgroundColor(0x05070d).setFog(estado.episodio === 2 ? 0x0c050f : 0x05080f, NIEBLA, LEJOS);
  }

  /** El aire toma el color de la zona. Dentro de la tiniebla se cierra: se ve menos lejos y más negro. De día o en la cueva no cambia.
   * Cuando cae un rayo, por un instante todo toma su color: se alcanza a ver lo que hay en lo oscuro. */
  cerrarAire(h, segundos) {
    if (this.estado.amanecio || this.estado.luzTotal || !this.zona) return;
    const partes = (c) => [c >> 16, (c >> 8) & 255, c & 255];
    const [niebla, general] = TONO_AIRE[this.zona];
    const quiero = [...partes(niebla), ...partes(general)];
    const antes = this.aire;
    const sombra = Math.max(0, Math.min(1, (antes?.sombra ?? 0) + (h.enSombra ? 1 : -1) * segundos * 1.6));
    // De una zona a la otra pasa de a poco, en un par de segundos.
    const tono = antes ? antes.tono.map((v, i) => (Math.abs(quiero[i] - v) < 0.4 ? quiero[i] : v + (quiero[i] - v) * Math.min(1, segundos * 1.2))) : quiero;
    const rayo = this.tiniebla.relampago;
    const luz = rayo?.fuerza ?? 0;
    this.aire = { sombra, tono, luz };
    if (antes && antes.sombra === sombra && antes.luz === luz && tono.every((v, i) => v === antes.tono[i])) return;
    const juntar = (c) => c.reduce((t, v) => (t << 8) | Math.round(v), 0);
    const hacia = (c, cuanto) => (v, i) => v + (c[i] - v) * cuanto;
    const tinte = rayo ? partes(rayo.color) : [0, 0, 0];
    this.mundo.setFog(juntar(tono.slice(0, 3).map(hacia([5, 3, 10], sombra)).map(hacia(tinte, luz * 0.22))), NIEBLA - sombra * 2, LEJOS - sombra * 5);
    this.mundo.setAmbientColor(juntar(tono.slice(3).map(hacia(tinte, luz * 0.7))));
  }

  /** Algo que pasa cerca por su cuenta: piedras que caen, pájaros, una ráfaga. */
  vivir(suceso) {
    if (this.aca && Math.hypot(suceso.x - this.aca.x, suceso.y - this.aca.y) < LEJOS) vivir3D(this, suceso);
  }

  // ---------- Lo que hay en el mapa ----------
  modelo(clave, receta, d) {
    if (!this.modelos.has(clave)) this.modelos.set(clave, registrar(this.mundo, clave, receta, d));
    return this.modelos.get(clave);
  }

  /** Compara lo dibujado con lo que tendría que haber y cambia solo la diferencia. */
  revisar(estado) {
    this.ponerCielo();
    const quiero = new Map();
    const { x: hx, y: hy } = this.aca;
    // Solo lo que está cerca: el resto lo tapa la niebla.
    const poner = (id, clave, receta, { x, y }, mas = {}) => { if ((x - hx) ** 2 + (y - hy) ** 2 < (LEJOS + 3) ** 2) quiero.set(id, { clave, receta, x, y, ...mas }); };
    for (const c of estado.construcciones) {
      if (c.tipo === 'espejoLuz') continue; // lo pone la cárcel, mirando para donde va
      const { nivel } = c.progreso;
      const mut = estado.mutaciones?.[c.tipo] ?? 0;
      const { luz, paso } = CONSTRUCCIONES[c.tipo];
      const union = paso ? unionDe(estado, c) : 0; // la puerta abre hacia donde no hay muro
      poner(`c${c.id}`, `${c.tipo}-${forma(nivel)}-${nivel >= 7}-${c.recurso ?? ''}-${mut}-${union}`, RECETAS_3D[c.tipo], c, {
        d: { nivel, recurso: c.recurso, mut, union, propio: true }, torre: c.id, tam: c.obra ? 0.35 + Math.floor(avanceObra(estado, c) * 4) * 0.15 : 1, luz: luz && (!c.obra || c.obra.alumbra) && [LUZ_DE[c.tipo] ?? 0xff9a48, luz * 1.35, 1.5, 1.7],
      });
    }
    const suelto = (que, lugar, luz, id = que, zona, tam = 1) => poner(`${id}-${lugar.x}-${lugar.y}`, zona ? `${que}-${zona}` : que, HALLADO_3D[que], lugar, { luz, tam, quemado: que === 'meteorito', d: { zona }, giro: id === 'meteorito' ? 0 : id === 'cofre' ? -(lugar.giro ?? 0) : fijo(lugar.x, lugar.y) * 6 }); // el cofre abierto mira a quien lo abrió
    // Cada casilla del macizo lleva lo suyo. La luz del cristal, una sola por veta: las luces son pocas.
    for (const v of estado.yacimientos) for (const i of casillasDe(estado, v)) {
      const x = i % estado.lado;
      const y = (i - x) / estado.lado;
      if ((x - hx) ** 2 + (y - hy) ** 2 >= (LEJOS + 3) ** 2 || estado.casillas[i]) continue;
      // Corridas, de otro tamaño cada una y más grandes en el corazón: un bosque, no una fila.
      const lugar = { x: x + (fijo(x, y, 41) - 0.5) * 0.44, y: y + (fijo(x, y, 42) - 0.5) * 0.44 };
      suelto(v.tipo, lugar, v.tipo === 'cristal' && x === v.x && y === v.y && [0x6fe3e1, 3, 0.8, 0.7], `${v.tipo}-${i}`, biomaEn(estado, x, y), (esCorazon(estado, v, i) ? 1.12 : 0.8) + fijo(x, y, 43) * 0.3);
    }
    for (const h of estado.hallazgos) if (h.visto && !construccionEn(estado, h.x, h.y)) {
      if (h.que === 'altar') { suelto('altar', h, [0xb89cff, 4, 1.1, 1.1]); continue; }
      const [zona, forma3d] = [biomaEn(estado, h.x, h.y), (h.x + h.y * 2) % 3];
      poner(`ruina-${h.x}-${h.y}`, `ruina-${zona}-${forma3d}`, HALLADO_3D.ruina, h, { d: { zona, forma: forma3d }, giro: fijo(h.x, h.y) * 6 });
      if (h.sinLeer) suelto('carta', h, [0xffb04a, 7, 1.7, 1.7]);
    }
    for (const h of estado.hogueras) if (!h.encendida) suelto('apagada', h);
    for (const s of estado.suelo ?? []) suelto({ mina: 'minaPuesta', brea: 'charco' }[s.que] ?? s.que, s);
    for (const m of estado.meteoritos) if (!(estado.tiempo < m.cae)) suelto('meteorito', m, [0xff8a50, 4.5, 1.3, 0.5]);
    // El humo sale de los tres meteoritos más cercanos.
    const caidos = estado.meteoritos.map((m) => ({ m, d: Math.hypot(m.x - hx, m.y - hy) })).filter((o) => o.d < LEJOS).sort((a, b) => a.d - b.d);
    this.humos.forEach((humo, i) => { const m = caidos[i]?.m; humo.emitting = Boolean(m); if (m) Object.assign(humo, { x: m.x, y: this.terreno.piso(m.x, m.y) + 0.3, z: m.y }); });
    for (const c of estado.caidos) { const magia = magiaDe(c.pieza); suelto(magia === 3 ? 'caidoMagico' : 'caido', c, [COLOR_MAGIA[magia], 1.4 + magia * 0.8, 0.45 + magia * 0.3, 0.6]); } // cuanto más mágico, más luz da
    for (const b of estado.bolsas) suelto('bolsa', b, [0xe8b64a, 3, 1, 0.6]);
    if (alasSueltas(estado)) suelto('alas', estado.alas, [0xff9d3c, 7, 1.8, 1]);
    for (const c of estado.cofres ?? []) suelto(c.abierto ? 'cofreAbierto' : 'cofre', c, !c.abierto && [0xffb445, 3.5, 1, 0.6], 'cofre');
    for (const l of estado.lagrimas ?? []) if (!l.tomada) suelto('lagrima', l, [0xffe27a, 7, 1.8, 1.2]);
    ponerCarcel(estado, (que, lugar, luz, id = que, giro = 0) => poner(`${id}-${lugar.x}-${lugar.y}`, que, HALLADO_3D[que], lugar, { luz, giro }));
    if (estado.piedra && !estado.piedra.rota) suelto('piedraOscura', estado.piedra, [0xff5a45, 6, 1.2, 1]);
    for (const [id, p] of this.piezas) {
      const q = quiero.get(id);
      if (q && q.clave === p.clave && (q.tam ?? 1) === p.tam) quiero.delete(id);
      else { for (const m of p.mallas) m.destroy(); if (p.luz) this.mundo.removeLight(p.luz); this.piezas.delete(id); }
    }
    for (const [id, q] of quiero) this.piezas.set(id, this.crearPieza(q));
    // Cada luz prendida la paga todo lo que toca: quedan las más cercanas.
    const luces = [...this.piezas.values()].filter((p) => p.luz).map((p) => ({ luz: p.luz, d: Math.hypot(p.luz.x - hx, p.luz.z - hy) })).sort((a, b) => a.d - b.d);
    luces.forEach(({ luz, d }, i) => luz.setVisible(i < LUCES * this.detalle ** 1.5 && d < LUZ_LEJOS));
  }

  crearPieza({ clave, receta, x, y, d, tam = 1, torre, luz, giro = 0, quemado }) {
    const w = this.mundo;
    const g = this.modelo(clave, receta, d);
    const mallas = [];
    const base = this.terreno.piso(x, y);
    if (quemado) mallas.push(w.addDecal(x, base + 0.05, y, 0, 1, 0, 4.2, 'quemado-3d').setLighting(false));
    const poner = (parte, alto = 0) => { const m = w.addMesh(x, base + alto * tam, y, parte, 'materia-3d').setScale(tam, tam, tam).setRotation(0, giro, 0); mallas.push(m); return m; };
    if (g.cuerpo) { poner(g.cuerpo); mallas.push(w.addDecal(x, base + 0.035, y, 0, 1, 0, 1.9, 'sombra-3d')); }
    if (g.brillo) poner(g.brillo).setLighting(false).setGlow(0.6);
    const gira = g.giro && poner(g.giro, g.alto);
    if (gira && !torre) gira.setLighting(false).setGlow(0.6); // un cristal que flota, no un arma
    // El resplandor es una mancha de luz: el del motor obligaba a dibujar todo dos veces.
    if (luz) mallas.push(w.addBillboard(x, base + luz[3], y, 'luz').setOrigin(0.5, 0.5).setUpright(false).setSize(1.7, 1.7).setTint(luz[0]).setAlpha(0.4).setLighting(false).setBlendMode('ADD'));

    return { clave, tam, mallas, gira, torre, alto: base + g.alto * tam, luz: luz ? w.addLight(x, base + luz[3], y, luz[1], luz[0], luz[2]) : null };
  }

  // ---------- Manos y Ella ----------
  crearManos() {
    const w = this.mundo;
    this.manos = w.addContainer(0, 0, 0);
    this.puesto = null;
    this.hojaEspada = w.addContainer(0.2, -0.2, -0.36);
    this.brazo = w.addContainer(-0.2, -0.25, -0.38);
    this.antebrazos = w.addContainer(0, 0, 0);
    this.manoCuerda = w.addContainer(0, 0, 0);
    this.manos.add([this.hojaEspada, this.brazo, this.antebrazos, this.manoCuerda]);
  }

  /** El arma, lo de la otra mano y los guantes toman el color del grado de lo que lleva puesto; la manga, el de su ropa. */
  vestir(h) {
    const [arma, escudo, guantes] = ['arma', 'escudo', 'guantes'].map((r) => h.piezas[r]?.grado ?? 0);
    const clase = h.piezas.arma?.clase ?? 'espada';
    const ropa = TRAJES[h.traje]?.ropa ?? 'marron';
    const tapado = conEscudo(h); // lleva escudo; si no, arco a dos manos o el grimorio abierto
    const libro = ARMAS[clase].familia === 'baston'; // quien va de bastón lleva siempre el libro en la otra mano, tenga lo que tenga puesto: un escudo ahí no pega con quien hace magia
    const puesto = `${clase}-${arma}-${escudo}-${guantes}-${ropa}-${tapado}-${libro}`;
    if (puesto === this.puesto) return;
    this.puesto = puesto;
    this.clase = clase;
    this.punta = PUNTA_BASTON[clase]; // solo los bastones: de ahí sale la chispa
    for (const caja of [this.hojaEspada, this.brazo, this.antebrazos, this.manoCuerda]) for (const m of [...caja.children]) m.destroy();
    const tinte = (g, base) => (g ? GRADO_COLOR[g - 1] : base);
    const pieza = (caja, clave, armar) => {
      if (!this.modelos.has(clave)) { const m = new Malla(); armar(m); this.modelos.set(clave, m.crear(this.mundo, clave)); }
      const malla = this.mundo.addMesh(0, 0, 0, this.modelos.get(clave), 'materia-3d').setTint(0xb4aca4).setRotation(0, Math.PI / 2, 0);
      caja.add(malla);
      return malla;
    };
    const guante = { placa: tinte(guantes, 0x8d8478), manga: tono(C[ropa][1], 0.45) };
    const enMano = pieza(this.hojaEspada, `${clase}-${arma}`, (m) => ARMAS_3D[clase](m, tinte(arma, 0xc4ccd2)));
    this.tonoChispa = tinte(arma, 0x9fc4ff);
    const conArco = ARMAS[clase].familia === 'arco';
    if (conArco) enMano.setTint(0xffffff); // el arco con todo su color: con el velo gris de las demás armas se perdía
    const derecha = pieza(conArco ? this.manoCuerda : this.hojaEspada, `mano-d-${guantes}`, (m) => MANO_3D(m, 1, guante));
    // El arco va a dos manos: la izquierda lo sostiene y la derecha tensa. No queda mano para un escudo.
    this.arco = conArco ? {
      desde: 9,
      sosten: pieza(this.hojaEspada, `mano-i-${guantes}`, (m) => MANO_3D(m, -1, guante)),
      flecha: pieza(this.antebrazos, `flecha-${arma}`, (m) => FLECHA_3D(m, tinte(arma, 0xc4ccd2))).setScale(ARCO.tam, ARCO.tam, ARCO.tam).setTint(0xffffff).setLighting(false), // brilla sola, como una brasa
      puntas: PUNTAS_ARCO[clase],
      cuerdas: PUNTAS_ARCO[clase].map(() => pieza(this.antebrazos, 'cuerda', (m) => m.rollo([0, 0, 0], [0, 0, -1], 1, 1, '#efe6cf', null, 5)).setLighting(false).setTint(0xfff1cf)),
    } : null;
    this.brazo.setVisible(!conArco);
    if (libro) pieza(this.brazo, `grimorio-${escudo}`, (m) => GRIMORIO_3D(m, tinte(escudo, 0x7a5ab8)));
    else pieza(this.brazo, `escudo-${tapado ? escudo : 0}`, (m) => ESCUDO_3D(m, tinte(tapado ? escudo : 0, 0x8a5a30)));
    const izquierda = pieza(this.brazo, `mano-i-${guantes}`, (m) => MANO_3D(m, -1, guante)).setPosition(0, -0.1, 0.09);
    this.brazos = [[derecha, 1], [izquierda, -1]].map(([mano, lado]) => ({ mano, lado, malla: pieza(this.antebrazos, `brazo-${guantes}-${ropa}`, (m) => BRAZO_3D(m, guante)).setScale(MANOS, MANOS, MANOS) }));
    const tam = conArco ? ARCO.tam : MANOS;
    this.hojaEspada.setScale(tam, tam, tam);
    // Con el arco las manos van bajas y lejos del centro: más gruesas, para que no parezcan de alambre.
    if (conArco) { const k = ARCO.manos; this.arco.sosten.setScale(k / tam, k / tam, k / tam); for (const b of this.brazos) b.malla.setScale(k, k, k); }
    const cuerda = conArco ? ARCO.manos : MANOS;
    this.manoCuerda.setScale(cuerda, cuerda, cuerda);
    this.brazo.setScale(MANOS, MANOS, MANOS);
  }

  crearElla() {
    const w = this.mundo;
    const g = this.modelo('ella', ELLA_3D);
    this.halo = w.addMesh(0, 0, 0, g.brillo).setLighting(false).setGlow(1);
    this.ojo = w.addSphere(0.42, 3.02, 0, 0.1, null, null, 10).setTint(0xff5030).setLighting(false).setGlow(1);
    this.cuerpoElla = w.addContainer(0, 0, 0);
    this.cuerpoElla.add([w.addMesh(0, 0, 0, g.cuerpo, 'materia-3d'), this.halo, this.ojo]);
    this.cuerpoElla.setVisible(false);
    this.luzElla = w.addLight(0, 2.5, 0, 14, 0xff7030, 0);
    this.rayo = w.addBox(0, 0, 0, 1, 1, 1).setTint(0xffe0b0).setLighting(false).setGlow(1).setVisible(false);
  }

  // ---------- Cuadro a cuadro ----------
  /**
   * `mira`: { giro, alto } hacia dónde se mira. `obra`: { x, y, valida } o null: lo que se está por construir.
   * `fuera`: { x, z, alto } si se mira desde afuera del cuerpo (la pausa con sus ojos): la cámara va ahí y el héroe se queda donde estaba.
   * `enCharla`: segundos que corren solo para los efectos mientras alguien habla: si no, el jefe que acaba de caer se quedaba duro hasta cerrar el diálogo.
   */
  avanzar(segundos, reloj, mira, obra, apuntado, fuera = null, enCharla = 0) {
    const { estado, mundo: w } = this;
    if (segundos) this.cuidarRitmo(segundos);
    const h = estado.heroe;
    const mezcla = Math.min(1, estado.sobrante / PASO);
    const pos = (o) => [o.antesX + (o.x - o.antesX) * mezcla, o.antesY + (o.y - o.antesY) * mezcla];
    const [hx, hz] = pos(h);
    const [x, z] = fuera ? [fuera.x, fuera.z] : [hx, hz];
    // El andar sale de lo que avanzó de verdad: cada paso hunde la vista, la corre a un costado y la ladea.
    const [mx, mz] = this.aca && segundos ? [x - this.aca.x, z - this.aca.y] : [0, 0];
    const avance = Math.hypot(mx, mz) < 1 && !h.volando ? Math.hypot(mx, mz) : 0;
    this.pasos = (this.pasos ?? 0) + avance * PASO_LARGO;
    this.anda = (this.anda ?? 0) + ((avance > 0.0005 ? 1 : 0) - (this.anda ?? 0)) * Math.min(1, segundos * 9);
    const [alLado, pisada] = [Math.sin(this.pasos) * this.anda, Math.abs(Math.sin(this.pasos)) * this.anda];
    const deCostado = segundos ? (-Math.sin(mira.giro) * mx + Math.cos(mira.giro) * mz) / segundos : 0;
    this.ladeo = (this.ladeo ?? 0) + (Math.max(-0.03, Math.min(0.03, deCostado * 0.011)) - (this.ladeo ?? 0)) * Math.min(1, segundos * 6);
    const suelo = this.terreno.piso(x, z);
    this.suelo = (this.suelo ?? suelo) + (suelo - (this.suelo ?? suelo)) * Math.min(1, segundos * 14 || 1);
    const salto = h.saltaHasta > estado.tiempo ? Math.sin(Math.PI * (1 - (h.saltaHasta - estado.tiempo) / HEROE.primera.salto)) * 0.85 : 0;
    this.sacude = Math.max(0, this.sacude - segundos * 2.2);
    const s = this.sacude ** 2 * 0.09;
    const caido = Boolean(h.muertoHasta);
    this.altura = (this.altura ?? ALTURA) + ((caido ? 0.25 : ALTURA) - (this.altura ?? ALTURA)) * Math.min(1, segundos * 5);
    this.vuelo = (this.vuelo ?? 0) + ((h.volando ? Math.max(2.6, this.terreno.alto(x, z) - 0.1) + Math.sin(reloj * 3) * 0.12 : 0) - (this.vuelo ?? 0)) * Math.min(1, segundos * 3.5);
    const y = fuera ? fuera.alto : this.altura + this.suelo + this.vuelo + salto - pisada * 0.06;
    w.camera.setPosition(x - Math.sin(mira.giro) * alLado * 0.03 + Math.sin(reloj * 91) * s, y + Math.sin(reloj * 77) * s, z + Math.cos(mira.giro) * alLado * 0.03 + Math.cos(reloj * 83) * s).setRotation(mira.alto, -mira.giro - Math.PI / 2, caido ? 0.5 : alLado * 0.011 - this.ladeo);
    // Si viajó de un salto, el piso de allá se arma de una vez: si no, por un rato las cosas quedaban flotando sin suelo.
    if (this.aca && Math.hypot(x - this.aca.x, z - this.aca.y) > 8) this.entrando = true;
    this.aca = { x, y: z, alto: y };
    this.giro = mira.giro;
    this.mira = mira;
    this.linterna.setPosition(hx, 1.5 + (fuera ? this.terreno.piso(hx, hz) : this.suelo) + this.vuelo * 0.7, hz).setRadius(caido ? 2 : 4 + h.luz * 1.5 + this.vuelo * 0.8);
    this.zona = estado.huella ? null : biomaEn(estado, Math.round(h.x), Math.round(h.y));
    this.aire3d.avanzar(this.zona, x, this.vuelo * 0.8, z);

    // Al llegar a un lugar arma de un tirón lo de cerca, y por un segundo sigue apurado con lo que rodea: después, de a poquito.
    if (this.entrando) this.apuro = 60;
    if (this.terreno.preparar(x, z, LEJOS, this.entrando ? 400 : this.apuro-- > 0 ? 12 : 2)) this.falta = 0;
    this.entrando = false;
    if ((this.falta -= segundos) <= 0 || this.versionMapa !== estado.versionMapa) {
      this.falta = REVISAR;
      this.versionMapa = estado.versionMapa;
      this.terreno.ocupar(estado.construcciones);
      this.revisar(estado);
      this.terreno.mostrar(x, z, LEJOS);
      this.verAcecho(estado);
    }
    for (const p of this.piezas.values()) {
      if (p.gira && !p.torre) { p.gira.rotationY = reloj * 0.8; p.gira.y = p.alto + Math.sin(reloj * 1.7) * 0.06; }
      if (p.gira && apuntado.has(p.torre)) p.gira.rotationY = -apuntado.get(p.torre);
    }
    this.terreno.correr(reloj);
    this.moverManos(h, segundos, mira, caido || Boolean(fuera));
    // Desde afuera se ve dónde quedó el cuerpo: una figura de brasa, quieta.
    const lejosDelCuerpo = Boolean(fuera) && Math.hypot(x - hx, z - hz, y - (this.terreno.piso(hx, hz) + ALTURA)) > 0.9;
    this.cuerpo.forEach((m, i) => ver(m, lejosDelCuerpo).setPosition(hx, this.terreno.piso(hx, hz) + (i ? 1.22 : 0.55), hz));
    this.moverBichos(estado, pos, reloj, { x, z }, segundos);
    this.moverElla(estado, h, pos, reloj);
    this.marcar([eterna(estado)?.carga, estado.mano?.carga, ...estado.enemigos.map((e) => (ENEMIGOS[e.tipo].guardian || ENEMIGOS[e.tipo].semi) && e.carga)].filter(Boolean), estado.tiempo);
    this.moverPortales(estado, reloj);
    this.pantanos.mover(estado, h, reloj);
    this.esencias.mover(estado, { x, z }, (px, py) => this.terreno.piso(px, py), reloj);
    this.verRayo(estado, reloj);
    this.tiniebla.avanzar(x, z, reloj, this.detalle ** 1.5, mira.giro);
    this.cerrarAire(h, segundos);
    this.fantasma.setVisible(Boolean(obra));
    if (obra) this.fantasma.setPosition(obra.x, 0.51 + this.terreno.piso(obra.x, obra.y), obra.y).setTint(obra.valida ? 0x7ccb6b : 0xff6b57);
    const meta = objetivo(estado);
    const lejos = meta && Math.hypot(meta.x - x, meta.y - z);
    this.guia.setVisible(Boolean(meta) && lejos > 6 && !((estado.mision === 10 || meta.tipo === 'dueno') && lejos < 20));
    if (meta) this.guia.setPosition(meta.x, 20, meta.y).setTint(colorDe(simboloDe(estado)));
    this.colgar(this.cartel, this.guia.visible ? meta : null, x, z, 1.5, simboloDe(estado));
    const apagadas = estado.hogueras?.filter((o) => !o.encendida && o !== meta) ?? [];
    for (const [i, c] of this.carteles.entries()) this.colgar(c, apagadas[i], x, z, 0.9, 'hoguera');
    // Un efecto puede empezar otro: los nuevos se suman al final.
    const siguen = [];
    for (const e of this.efectos.splice(0)) {
      e.edad += fuera?.segundos ?? segundos + enCharla; // fuera del cuerpo el mundo está quieto, pero los poderes que se tiran desde ahí se ven
      const t = e.edad / e.dura;
      if (t < 1) { e.paso(t); siguen.push(e); continue; }
      e.paso(1); // el último paso se da siempre: ahí revientan los tiros, aunque el cuadro haya venido lento
      for (const m of e.mallas) m.destroy();
    }
    this.efectos.unshift(...siguen);
  }

  moverManos(h, segundos, mira, caido) {
    this.vestir(h);
    this.manos.setVisible(!caido);
    const { camera } = this.mundo;
    this.manos.setPosition(camera.x, camera.y, camera.z).setRotation(camera.rotationX, camera.rotationY, 0);
    this.golpe = Math.min(1, this.golpe + segundos * 4);
    this.cubre = (this.cubre ?? 0) + ((this.frenoHasta > performance.now() ? 1 : 0) - (this.cubre ?? 0)) * Math.min(1, segundos * 14); // el escudo sube solo cuando frena un golpe
    const [g, k, paso] = [Math.sin(this.golpe * Math.PI), this.cubre, Math.sin(this.pasos) * 0.016 * this.anda];
    if (this.arco) this.moverArco(segundos, k, paso);
    else if (this.punta) this.hojaEspada.setPosition(0.25 - g * 0.1, -0.27 + paso + g * 0.05, -0.44 - g * 0.12).setRotation(-0.32 - g * 0.5, 0.15, 0.16 + g * 0.2); // el bastón no corta: empuja hacia adelante
    else this.hojaEspada.setPosition(0.21 - g * 0.24 + k * 0.05, -0.21 + paso + g * 0.09 - k * 0.05, -0.38 - g * 0.1).setRotation(-0.55 - g * 0.95, 0.15 + g * 0.5, 0.3 + g * 0.6);
    this.brazo.setPosition(-0.25 + k * 0.15, -0.22 - paso + k * 0.12 - g * 0.12, -0.42 + k * 0.02).setRotation(0, 0.5 - k * 0.45, 0);
    // El antebrazo une siempre la muñeca con el codo, haga lo que haga la mano.
    const [x, y, z] = CODO;
    for (const { mano, lado, malla } of this.brazos) {
      const agarra = this.arco && lado < 0 && k < 0.5 ? this.arco.sosten : mano;
      const m = this.manos.getLocalPoint(...Object.values(agarra.getWorldPoint(MUNECA[0], MUNECA[1], MUNECA[2] * lado)));
      // Con el arco las dos manos van del mismo lado: cada brazo sube derecho desde abajo de su mano, sin cruzar la pantalla.
      const codo = this.arco && k < 0.5 ? this.manos.getWorldPoint(m.x * 0.75 + lado * 0.09, m.y - 0.5, m.z + 0.3) : this.manos.getWorldPoint(x * lado, y, z);
      malla.setPosition(m.x, m.y, m.z).lookAt(codo.x, codo.y, codo.z);
    }
  }

  /** Tensado y apuntando a la mira. Al tirar la cuerda salta, la mano busca otra flecha y vuelve a tensar. */
  moverArco(segundos, k, paso) {
    const { arco, manos } = this;
    arco.desde += segundos;
    this.brazo.setVisible(k > 0.5);
    const tira = Math.max(0, Math.min(1, (arco.desde - ARCO.espera) / ARCO.tarda));
    const tenso = tira * tira * (3 - 2 * tira);
    const salto = arco.desde < ARCO.espera ? Math.sin((arco.desde / ARCO.espera) * Math.PI) : 0;
    const [x, y, z] = ARCO.en;
    this.hojaEspada.setPosition(x + k * 0.14, y + paso - k * 0.75, z - salto * 0.03).setRotation(0, ARCO.deLado, ARCO.inclina - salto * 0.06);
    const enOjos = ([x, y, z]) => { const m = manos.getLocalPoint(...Object.values(this.hojaEspada.getWorldPoint(z, y, -x))); return [m.x, m.y, m.z]; };
    const apoyo = enOjos([0.045, 0.29, -0.075]);
    // La flecha va paralela a la mirada: apunta a la mira, y sale de donde se la ve.
    const nudo = [apoyo[0], apoyo[1], ARCO.floja + (ARCO.tensa - ARCO.floja) * tenso + salto * 0.02];
    const hacia = Object.values(manos.getWorldPoint(...nudo));
    arco.cuerdas.forEach((c, i) => {
      const punta = enOjos(arco.puntas[i]);
      c.setPosition(...punta).setScale(0.003, 0.003, Math.hypot(...punta.map((v, n) => v - nudo[n]))).lookAt(...hacia);
    });
    arco.flecha.setVisible(tenso > 0.04).setPosition(nudo[0], nudo[1], nudo[2] - LARGO_FLECHA * ARCO.tam);
    const lejos = 1 - Math.min(1, tenso * 4);
    this.manoCuerda.setPosition(nudo[0] + 0.004, nudo[1] - 0.034 - lejos * 0.14 - k * 0.1, nudo[2] + 0.012 + lejos * 0.06).setRotation(0, 0, ARCO.inclina * 0.5);
  }

  /** La flecha que estaba en la cuerda vuela hasta el blanco, o hasta donde apunta la mira. En el piso queda clavada un rato. */
  tirarFlecha(e, polvos) {
    const { arco, mundo: w } = this;
    if (!arco) return;
    const de = Object.values(arco.flecha.getWorldPoint(0, 0, 0));
    arco.desde = 0;
    const piso = this.suelo;
    const a = this.haciaDonde(e);
    // Dentro de una caja que mira al blanco: la flecha está dibujada hacia +x, y `lookAt` apunta con -z.
    const caja = w.addContainer(...de);
    caja.add(w.addMesh(0, 0, 0, arco.flecha.geometry, 'materia-3d').setRotation(0, Math.PI / 2, 0).setLighting(false));
    this.sacude = Math.max(this.sacude, 0.16); // el arco patea
    caja.lookAt(...a);
    const lugar = (t) => { const s = ARCO.tam + (ARCO.enVuelo - ARCO.tam) * t; caja.setPosition(...de.map((v, i) => v + (a[i] - v) * t)).setScale(s, s, s); };
    const clavada = !e.pega && a[1] < piso + 0.1;
    const vuela = Math.max(0.07, Math.hypot(...a.map((v, i) => v - de[i])) / ARCO.vuela);
    const estela = w.addBox(...de, 1, 1, 1).setTint(0xffa040).setLighting(false).setBlendMode('ADD').setAlpha(0.8);
    let llego = false;
    this.efecto(clavada ? vuela + 4 : vuela, [caja, estela], (t) => {
      const v = Math.min(1, clavada ? (t * (vuela + 4)) / vuela : t);
      lugar(v);
      const cola = Math.min(v, 0.45); // la estela sigue a la flecha y se apaga al llegar
      estela.setVisible(v < 1 && cola > 0.02).setPosition(...de.map((d, i) => d + (a[i] - d) * (v - cola / 2))).setScale(0.05, 0.05, Math.hypot(...a.map((d, i) => d - de[i])) * cola).lookAt(...a);
      if (v > 0.8 && !llego) {
        llego = true;
        polvos.fuego.explode(e.pega ? 16 : 6, ...a); // siempre se ve dónde pegó
        if (e.pega) { polvos.sangre.explode(12, ...a); fogonazo(this, ...a, 0xffb060, 1.5, 6, 0.25); }
      }
    });
  }

  /** La chispa del bastón: una bolita de luz que sale de la piedra, deja estela y revienta en el blanco. */
  tirarChispa(e, polvos) {
    const { mundo: w } = this;
    if (!this.punta) return;
    const de = Object.values(this.hojaEspada.getWorldPoint(0, this.punta, 0));
    const a = this.haciaDonde(e);
    const tinte = this.tonoChispa;
    const bolas = [0.075, 0.055, 0.04, 0.028].map((r, i) => w.addSphere(...de, r, null, null, 7).setLighting(false).setTint(i ? tinte : 0xffffff));
    const manto = w.addSphere(...de, 0.14, null, null, 9).setLighting(false).setTransparent().setAlpha(0.35).setTint(tinte);
    const vuela = Math.max(0.09, Math.hypot(...a.map((v, i) => v - de[i])) / 20);
    const en = (t) => de.map((v, i) => v + (a[i] - v) * t);
    polvos.claro.explode(4, ...de);
    let llego = false;
    this.efecto(vuela + 0.12, [...bolas, manto], (t) => {
      const v = t * (1 + 0.12 / vuela);
      bolas.forEach((b, i) => { const k = v - i * 0.07; b.setVisible(k > 0 && k < 1).setPosition(...en(Math.max(0, Math.min(1, k)))); });
      manto.setVisible(v < 1).setPosition(...en(Math.min(1, v)));
      if (v < 1 || llego) return;
      llego = true;
      polvos.claro.explode(e.pega ? 14 : 6, ...a);
      if (e.pega) this.onda(a[0], a[2], 0.7, tinte, 0.3);
    });
  }

  /** El punto donde termina un tiro: el blanco, el piso o hasta donde llega, siguiendo la mira. */
  haciaDonde(e) {
    const { aca, mira } = this;
    const [plano, sube, piso] = [Math.cos(mira.alto), Math.sin(mira.alto), this.suelo];
    if (e.pega) return [e.ax, e.vuela ? this.enElAire() : this.terreno.piso(e.ax, e.ay) + 0.65, e.ay];
    const largo = sube < 0 ? Math.min(e.alcance / plano, -(aca.alto - piso) / sube) : e.alcance / plano;
    return [aca.x + Math.cos(mira.giro) * plano * largo, Math.max(piso + 0.05, aca.alto + sube * largo), aca.y + Math.sin(mira.giro) * plano * largo];
  }

  /** A qué altura pelean los que vuelan: la del héroe si está arriba; si no, pasan por encima de él. */
  enElAire() {
    return Math.max(2.9, this.aca.alto) - 0.12;
  }

  moverBichos(estado, pos, reloj, aca, segundos) {
    const w = this.mundo;
    const cerca = [];
    const otros = [...(estado.soldados ?? []), ...(estado.salvados ?? []), ...[estado.llavera, estado.mano].filter(Boolean)]; // caminan con las mismas piezas
    for (const e of otros.length ? [...estado.enemigos, ...otros] : estado.enemigos) {
      if (!MONSTRUOS_3D[e.tipo]) continue; // Ella tiene su propio dibujo
      const d = Math.hypot(e.x - aca.x, e.y - aca.z);
      if (d < LEJOS) cerca.push({ e, d });
    }
    // Si la computadora viene justa, se dibujan los más cercanos y nada más.
    const entran = Math.round(MONSTRUOS * this.detalle ** 1.5);
    if (cerca.length > entran) cerca.sort((a, b) => a.d - b.d).length = entran;
    let nacen = 0;
    const vistos = new Set();
    for (const { e, d } of cerca) {
      if (!this.bichos.has(e.id) && nacen++ >= NACEN) continue;
      vistos.add(e.id);
      const receta = MONSTRUOS_3D[e.tipo];
      const aire = ENEMIGOS[e.tipo]?.guardian ? salto(e, estado.tiempo) : null;
      const [x, z] = aire ? [aire.x, aire.y] : pos(e);
      let b = this.bichos.get(e.id);
      if (!b) {
        b = { ...crearMonstruo(w, e.tipo, receta, this.formas), que: e.tipo, vida: null, fase: e.id % 6.3, anda: 0, x, z, tenia: e.vida, dolor: 0, giro: Math.atan2(aca.z - z, aca.x - x), tinte: 0xffffff, nace: 0, alto: this.enElAire() + 1.5 };
        this.bichos.set(e.id, b);
      }
      const avance = Math.hypot(x - b.x, z - b.z);
      // El paso sale de lo que avanzó: los pies no patinan.
      const { aleteo } = receta;
      b.fase += aleteo ? segundos * aleteo : Math.min(1, avance) * (PASOS_POR_CASILLA[e.tipo] ?? 4.5);
      b.anda += ((aleteo || avance > 0.001 ? 1 : 0) - b.anda) * Math.min(1, segundos * 8);
      // En el aire no pierde de vista al héroe aunque lo rodee de costado.
      const hacia = aleteo && e.sigue ? Math.atan2(aca.z - z, aca.x - x) : avance > 0.004 ? Math.atan2(z - b.z, x - b.x) : d < 2.5 ? Math.atan2(aca.z - z, aca.x - x) : b.giro;
      b.giro += Math.atan2(Math.sin(hacia - b.giro), Math.cos(hacia - b.giro)) * Math.min(1, segundos * 7);
      if (e.vida < b.tenia - e.vidaMax * 0.01) b.dolor = 1;
      b.dolor = Math.max(0, b.dolor - segundos * 5);
      b.nace = Math.min(1, b.nace + segundos * 2.5);
      Object.assign(b, { x, z, tenia: e.vida });
      // Al pegar se abalanza.
      const ataca = b.anda > 0.5 ? 0 : Math.sin(Math.max(0, Math.min(1, (1 - (e.golpeEn - estado.tiempo)) / 0.3)) * Math.PI);
      // Cada uno sube y baja a su ritmo; si el héroe aterrizó, se van para arriba.
      if (aleteo) b.alto += (this.enElAire() + Math.sin(reloj * 1.3 + e.id * 1.9) * Math.min(0.45, d * 0.12) + (e.seVa ? 3 : 0) - b.alto) * Math.min(1, segundos * 3);
      const suelo = this.terreno.piso(x, z);
      const base = aleteo ? b.alto : suelo + (b.nace - 1) * 1.1 + (aire?.alto ?? 0) * 3.2;
      b.alza = (b.alza ?? 0) + ((receta.alza && e.carga ? 1 : 0) - (b.alza ?? 0)) * Math.min(1, segundos * 7);
      const [cx, cz] = [Math.cos(b.giro), Math.sin(b.giro)];
      const k = 1 - b.dolor * 0.12;
      const tam = e.rendida ? 0.5 : e.agachada ? 0.72 : 1; // la Eterna sin fuerzas, y la Llavera cuando se agacha
      b.caja.setPosition(x + cx * (ataca * 0.25 - b.dolor * 0.1), base, z + cz * (ataca * 0.25 - b.dolor * 0.1)).setRotation(0, -b.giro, 0).setScale((1 + b.dolor * 0.1) * tam, k * tam, (1 + b.dolor * 0.1) * tam);
      b.sombra.setPosition(x, suelo + 0.035, z);
      if (d < 9 || this.turno % (d < 20 ? 2 : 4) === e.id % (d < 20 ? 2 : 4)) posar(b, b.fase + (b.anda < 0.1 ? reloj * 1.5 : 0), Math.max(b.anda, ataca * 0.6), b.alza);
      const tinte = b.dolor > 0.4 || e.embiste?.sale > estado.tiempo ? 0xff9a88 : e.arde ? 0xffa060 : e.frenadoHasta > estado.tiempo ? 0x9fdcff : e.veneno ? 0xc0ffb0 : ENEMIGOS[e.tipo]?.amparo && amparado(estado, e) ? 0xc9a0ff : (estado.episodio ?? 1) > 1 && ENEMIGOS[e.tipo]?.guardian && e.tipo !== 'dueno' ? 0x9d86ff : receta.tinte ?? 0xffffff; // en la cárcel los guardianes son recuerdos: violetas
      if (tinte !== b.tinte) { b.tinte = tinte; for (const m of b.pieles) m.setTint(tinte); }
      const herido = e.vida < e.vidaMax && d < 16;
      if (herido) {
        b.vida ??= w.addBillboard(0, 0, 0, '__WHITE').setLighting(false).setTint(e.tipo === 'soldado' ? 0x7ccb6b : 0xff6b57);
        b.vida.setPosition(x, (aleteo ? b.alto : suelo) + (receta.alto ?? (e.tipo === 'jefe' ? 2.65 : 1.3)), z).setSize(Math.max(0.02, (e.vida / e.vidaMax) * (receta.barra ?? (e.tipo === 'jefe' ? 1.4 : 0.7))), 0.05);
      } else if (b.vida) { b.vida.destroy(); b.vida = null; }
    }
    this.turno = (this.turno ?? 0) + 1;
    for (const [id, b] of this.bichos) {
      if (vistos.has(id)) continue;
      b.destruir(); b.vida?.destroy();
      this.bichos.delete(id);
    }
    this.moverZorro(estado, pos, reloj, segundos);
  }

  /** Las reglas lo dejan pasar por encima del héroe: acá se corre a un costado, para no taparle la vista. */
  apartado([x, z]) {
    const { x: cx, z: cz } = this.mundo.camera;
    const d = Math.hypot(x - cx, z - cz);
    if (d >= ZORRO_LEJOS || d < 0.01) return [x, z];
    return [cx + ((x - cx) / d) * ZORRO_LEJOS, cz + ((z - cz) / d) * ZORRO_LEJOS];
  }

  moverZorro(estado, pos, reloj, segundos) {
    const m = estado.mascota;
    const teme = this.teme = (this.teme ?? 0) + (miedo(estado) - (this.teme ?? 0)) * Math.min(1, segundos * 2); // se le achica el fuego
    this.luzZorro.setIntensity(m?.anunciada ? 1.1 * (1 - teme * 0.85) : 0);
    if (!m?.anunciada) return;
    const [x, z] = this.apartado(pos(m));
    const o = this.zorro ??= { ...crearMonstruo(this.mundo, 'zorro', zorro3D(m.pelaje), this.formas), fase: 0, anda: 0, giro: 0, x, z };
    const avance = Math.hypot(x - o.x, z - o.z);
    o.fase += Math.min(1, avance) * 7;
    o.anda += ((avance > 0.002 ? 1 : 0) - o.anda) * Math.min(1, segundos * 8);
    if (avance > 0.004) { const g = Math.atan2(z - o.z, x - o.x); o.giro += Math.atan2(Math.sin(g - o.giro), Math.cos(g - o.giro)) * Math.min(1, segundos * 8); }
    Object.assign(o, { x, z });
    const suelo = this.terreno.piso(x, z);
    o.caja.setPosition(x, suelo, z).setRotation(0, -o.giro, 0).setScale(ZORRO * (1 - teme * 0.35), ZORRO * (1 - teme * 0.42), ZORRO * (1 - teme * 0.35));
    o.sombra.setPosition(x, suelo + 0.035, z);
    posar(o, o.fase + (o.anda < 0.1 ? reloj * 2 : 0), o.anda);
    this.luzZorro.setPosition(x, suelo + 0.6, z);
  }

  /** Ojos en la oscuridad: los nidos dormidos más cercanos. Se apagan si llega la luz o si te acercás. */
  verAcecho(estado) {
    const { x, y } = this.aca;
    const lista = [];
    for (const n of estado.nidos) {
      if (n.despierto || Math.hypot(n.x - x, n.y - y) > LEJOS) continue;
      for (const m of n.miembros) { const d = Math.hypot(m.x - x, m.y - y); if (d > 5 && !iluminada(estado, m.x, m.y)) lista.push({ ...m, d }); }
    }
    lista.sort((a, b) => a.d - b.d);
    this.acechan.forEach((o, i) => {
      const m = lista[i];
      o.setVisible(Boolean(m));
      if (m) o.setPosition(m.x, this.terreno.piso(m.x, m.y) + 0.5 + fijo(m.x, m.y, 70) * 0.3, m.y).setTint(m.tipo === 'jefe' ? 0xff3a2a : 0xffc060);
    });
  }

  moverElla(estado, h, pos, reloj) {
    const e = ella(estado);
    ver(this.cuerpoElla, Boolean(e));
    this.luzElla.setIntensity(e ? 1.3 : 0);
    this.bombas.forEach((b, i) => {
      const o = estado.bombas?.[i];
      ver(b.malla, Boolean(o));
      b.luz.setIntensity(o ? 2 + Math.sin(reloj * 30) * 0.5 : 0);
      if (!o) return;
      const alto = 0.18 + this.terreno.piso(o.x, o.y) + alturaBomba(o);
      b.malla.setPosition(o.x + Math.sin(reloj * 43) * 0.03, alto, o.y + Math.cos(reloj * 37) * 0.03);
      b.luz.setPosition(o.x, alto + 0.2, o.y);
    });
    this.heredado.avanzar(estado.heroe, this.aca, estado.destellos ?? [], (px, py) => this.terreno.piso(px, py), reloj);
    // Las luces son pocas: primero las bombas, después lo último de la estela, que es lo que tiene cerca.
    const alumbran = [...(estado.destellos ?? [])].reverse().sort((a, b) => Boolean(a.rastro) - Boolean(b.rastro));
    this.destellos.forEach(({ malla, luz }, i) => {
      const d = alumbran[i];
      const queda = d ? Math.min(1, d.falta / 1.5) : 0; // al final se va apagando
      ver(malla, Boolean(d) && !d.rastro);
      if (d) luz.setRadius(radioNube(d) * 1.6);
      luz.setIntensity(3.2 * queda * (0.92 + 0.08 * Math.sin(reloj * 7)));
      if (!d) return;
      const alto = this.terreno.piso(d.x, d.y) + 1.4 + Math.sin(reloj * 2) * 0.08;
      malla.setPosition(d.x, alto, d.y).setScale(queda, queda, queda);
      luz.setPosition(d.x, alto + 0.4, d.y);
    });
    const balas = [...(estado.balas ?? []), ...(estado.dardos ?? [])];
    this.balas.forEach((b, i) => {
      const o = balas[i];
      ver(b.malla, Boolean(o));
      b.luz.setIntensity(o && i < 6 ? 1.5 : 0);
      if (!o) return;
      const { tinte, tam, alto } = o.de ? { ...DARDOS[o.de], alto: DARDOS[o.de]?.bajo ? 0.7 + this.terreno.piso(o.x, o.y) : this.enElAire() } : { tinte: 0xff7a4a, tam: 1, alto: 0.95 + this.terreno.piso(o.x, o.y) };
      b.malla.setPosition(o.x, alto, o.y).setScale(tam, tam, tam).setTint(tinte);
      b.luz.setPosition(o.x, alto, o.y);
    });
    if (!e) return;
    const [x, z] = pos(e);
    const carga = e.cargaHasta ? 1 - Math.max(0, e.cargaHasta - estado.tiempo) / 3 : 0;
    this.cuerpoElla.setPosition(x, this.terreno.piso(x, z) + 0.2 + Math.sin(reloj * 1.4) * 0.15, z).setRotation(0, -Math.atan2(h.y - z, h.x - x), 0);
    this.halo.setPosition(0, 0, 0).setTint(e.dormida ? 0x6a5040 : carga ? 0xff5a40 : 0xffffff);
    const o = 0.1 + carga * 0.55 + (e.dormida ? -0.06 : Math.sin(reloj * 6) * 0.015);
    this.ojo.setScale(o / 0.1, o / 0.1, o / 0.1);
    this.luzElla.setPosition(x, 2.8, z).setColor(carga ? 0xff3020 : 0xff8040).setIntensity(e.dormida ? 0.5 : 1.3 + carga * 3);
  }

  /** Los lugares donde van a pegar los guardianes y la Oscuridad Eterna, marcados en el piso. */
  marcar(cargas, tiempo) {
    const lugares = cargas.flatMap((carga) => carga.puntos.map((p) => ({ p, carga })));
    this.marcas.forEach((m, i) => {
      ver(m, i < lugares.length);
      if (i >= lugares.length) return;
      const { p, carga } = lugares[i];
      const listo = Math.min(1, (tiempo - carga.desde) / (carga.hasta - carga.desde));
      m.setPosition(p.x, this.terreno.piso(p.x, p.y) + 0.06, p.y).setScale(carga.radio * 2.6, carga.radio * 2.6, 1).setTint(carga.que === 'eclipse' ? 0xffd27a : carga.que === 'apagon' ? 0xb48cff : 0xff5a2a).setAlpha(0.35 + listo * 0.6);
    });
  }

  moverPortales(estado, reloj) {
    this.altar.avanzar(estado.altar, estado.heroe?.imbuir?.llamas, (x, y) => this.terreno.piso(x, y), reloj);
    this.portal.avanzar(estado.portal, estado.nucleo, reloj);
    this.salida.avanzar(estado.salida, estado.nucleo, reloj);
    for (const [p, lugar] of [[this.portal, estado.portal], [this.salida, estado.salida]]) if (lugar) p.caja.y = this.terreno.piso(lugar.x, lugar.y);
    const { portal } = this.polvos;
    if (!estado.portal || portal.emitting) return;
    Object.assign(portal, { x: estado.portal.x, y: 1.7, z: estado.portal.y, emitting: true });
  }

  // ---------- Mirar y tocar ----------
  /** La casilla a la que apunta la mira, o null si está muy lejos. Frena en lo primero que toca. */
  apuntada(mira, alcance = ALCANCE_MANO) {
    const { x, y, alto } = this.aca;
    const plano = Math.cos(mira.alto);
    const [dx, dy, dz] = [Math.cos(mira.giro) * plano, Math.sin(mira.alto), Math.sin(mira.giro) * plano];
    let previa = null;
    for (let d = 0.6; d < alcance; d += 0.08) {
      const p = { x: Math.round(x + dx * d), y: Math.round(y + dz * d) };
      if (!dentro(this.estado, p.x, p.y)) return previa;
      const h = alto + dy * d;
      const obra = construccionEn(this.estado, p.x, p.y);
      const piso = this.terreno.piso(x + dx * d, y + dz * d);
      if (h <= piso || (obra && h < piso + (CONSTRUCCIONES[obra.tipo].familia === 'muro' ? 1.15 : 1.9))) return p;
      previa = p;
    }
    return null;
  }

  // ---------- Efectos ----------
  efecto(dura, mallas, paso) {
    if (this.efectos.length > 110) { for (const m of mallas) m.destroy(); return; }
    this.efectos.push({ edad: 0, dura, mallas, paso });
    paso(0);
  }

  simbolo(que) {
    const clave = `simbolo-${que}`;
    if (!this.textures.exists(clave)) {
      const lienzo = this.textures.createCanvas(clave, 128, 128);
      pintarSimbolo(lienzo.getContext(), que, 64, 64, 58);
      lienzo.refresh();
    }
    return clave;
  }

  /** Cuelga un símbolo sobre un lugar. Si está lejos lo acerca, siempre para el mismo lado, así la niebla no lo tapa. */
  colgar(cartel, lugar, x, z, tam, que) {
    ver(cartel, Boolean(lugar));
    if (!lugar) return;
    const lejos = Math.hypot(lugar.x - x, lugar.y - z) || 1;
    const d = Math.min(lejos, 9);
    // Se dibuja más cerca y más chico: se ve igual, pero por delante de la nube de la tiniebla.
    const k = Math.min(1, DELANTE / d);
    const { alto } = this.aca;
    const dibujo = this.simbolo(que);
    if (cartel.texture?.key !== dibujo) cartel.setTexture(dibujo);
    cartel.setSize(tam * k, tam * k).setPosition(x + ((lugar.x - x) / lejos) * d * k, alto + (3.6 - alto) * k, z + ((lugar.y - z) / lejos) * d * k);
  }

  /** El rayo que va de espejo en espejo. Cada trecho es una barra de luz que se estira entre los dos. */
  verRayo(estado, reloj) {
    const trechos = rayo(estado);
    this.rayos ??= [];
    while (this.rayos.length < trechos.length) this.rayos.push(this.mundo.addBox(0, 0, 0, 1, 1, 1).setLighting(false).setBlendMode('ADD'));
    this.rayos.forEach((m, i) => {
      ver(m, i < trechos.length);
      if (i >= trechos.length) return;
      const [a, b] = trechos[i];
      const suelto = i === trechos.length - 1 && !estado.rayoLlego;
      const [ya, yb, largo] = [i ? 1.15 : 0.9, suelto ? 0.7 : 1.15, Math.hypot(b.x - a.x, b.y - a.y)];
      const g = 0.09 + Math.sin(reloj * 5 + i) * 0.015;
      m.setPosition((a.x + b.x) / 2, (ya + yb) / 2, (a.y + b.y) / 2).setScale(g, g, largo).lookAt(b.x, yb, b.y).setTint(suelto ? 0xa87a38 : 0xffd890);
    });
  }

  linea(a, b, grosor, tinte, dura) {
    const m = this.mundo.addBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1, 1, 1).setTint(tinte).setLighting(false).setGlow(0.8).lookAt(...b);
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    this.efecto(dura, [m], (t) => m.setScale(grosor * (1 - t), grosor * (1 - t), largo));
  }

  onda(x, y, radio, tinte, dura = 0.6) {
    if (!this.modelos.has('onda')) this.modelos.set('onda', new Malla().aro(0, 0, 0, 1, 0.05, '#ffffff', 28).crear(this.mundo, 'onda'));
    // De luz, no de plástico: suma brillo y se va apagando.
    const m = this.mundo.addMesh(x, this.terreno.piso(x, y) + 0.15, y, 'onda').setTint(tinte).setLighting(false).setBlendMode('ADD');
    this.efecto(dura, [m], (t) => { const r = radio * Math.sqrt(t) + 0.05; m.setScale(r, 4 * (1 - t) + 0.1, r).setAlpha(0.85 * (1 - t * t)); });
  }

  recibir(eventos) {
    if (!this.aca) return;
    const { polvos } = this;
    let van = 0;
    for (const e of eventos) {
      if (e.x !== undefined && Math.hypot(e.x - this.aca.x, e.y - this.aca.y) > (e.tipo === 'disparo' ? 24 : LEJOS)) continue;
      if (['disparo', 'muerte', 'explosion', 'destruida'].includes(e.tipo) && ++van > POLVO_MAX) continue;
      EFECTOS[e.tipo]?.(this, e, polvos);
    }
  }
}

const PASO_LARGO = Math.PI / 1.3; // un paso cada 1,3 casillas, igual que el sonido de las pisadas con sus ojos
const PASOS_POR_CASILLA = { eterna: 1, mano: 1.5, llavera: 8, soldado: 7, comun: 7, rapido: 4.2, blindado: 9, explosivo: 8, jefe: 4.5, corredor: 3.6, escupidor: 7, espinoso: 9, chispero: 7 }; // radianes de paso por casilla que avanzan
const DARDOS = { avispon: { tinte: 0xd8ff5a, tam: 0.45 }, guiverno: { tinte: 0xff8a3a, tam: 1.1 }, escupidor: { tinte: 0xa8ff4a, tam: 0.6, bajo: true }, espinoso: { tinte: 0xf0e2c0, tam: 0.3, bajo: true }, chispero: { tinte: 0x9fd8ff, tam: 0.5, bajo: true } }; // lo que tiran los del cielo y, bajo, los de a pie
const EFECTOS = {
  ...EFECTOS_ESENCIA_3D,
  ...EFECTOS_LLAMA_3D,
  disparo(o, e, p) { tiro3D(o, e, p); },
  explosion(o, e, p) { if (e.desde) return bombita3D(o, e, p); p.fuego.explode(40, e.x, 0.5, e.y); o.onda(e.x, e.y, e.radio, 0xff9d3c); o.sacude = Math.max(o.sacude, 0.8); },
  semijefe(o, e, p) { p.sombra.explode(40, e.x, 0.8, e.y); o.onda(e.x, e.y, 3, 0xff5a4a, 0.9); },
  lluviaCae(o, e, p) { const color = COLOR_GOLPE[e.que] ?? (e.apagon ? 0xb48cff : 0xff9d3c); for (const q of e.puntos) { (e.apagon ? p.sombra : p.fuego).explode(16, q.x, 0.4, q.y); o.onda(q.x, q.y, e.radio, color, 0.5); if (e.que in COLOR_GOLPE) o.onda(q.x, q.y, e.radio * 0.6, 0xffffff, 0.3); } o.sacude = Math.max(o.sacude, 0.7); },
  hallazgo(o, e, p) { DESCUBRIR_3D[e.que](o, e, p); },
  puerta(o, e, p) { p.sombra.explode(90, e.x, 1.2, e.y); o.sacude = 1; },
  espejoGira(o, e, p) { p.sombra.explode(30, e.x, 0.6, e.y); o.onda(e.x, e.y, 4, 0xff6a4a, 0.9); },
  espejoPuesto(o, e, p) { p.claro.explode(50, e.x, 1.2, e.y); o.onda(e.x, e.y, 5, 0xffe2a1, 1.1); },
  espejoRoto(o, e, p) { p.hielo.explode(30, e.x, 1.1, e.y); },
  rayoLlega(o, e, p) { p.fuego.explode(110, e.x, 1, e.y); o.onda(e.x, e.y, 12, 0xffd27a, 1.8); o.sacude = 0.8; },
  llaveraLlega(o, e, p) { p.fuego.explode(40, e.x, 0.8, e.y); o.onda(e.x, e.y, 5, 0xffe2a1, 1.2); },
  llaveraSusto(o, e, p) { p.sombra.explode(30, e.x, 0.6, e.y); o.onda(e.x, e.y, 9, 0xff6a4a, 0.9); },
  mano(o, e, p) { p.sombra.explode(160, e.x, 1.4, e.y); o.onda(e.x, e.y, 14, 0x8fb4ff, 1.8); o.sacude = 1.4; },
  manoGolpe(o, e, p) { p.sombra.explode(70, e.x, 0.6, e.y); o.onda(e.x, e.y, 3.5, 0x8fb4ff, 0.7); o.sacude = Math.max(o.sacude, 1.1); },
  manoTieneLuz(o, e, p) { p.claro.explode(60, e.x, 0.8, e.y); p.sombra.explode(120, e.x, 1.2, e.y); },
  manoSeVa(o, e, p) { p.sombra.explode(140, e.x, 1.2, e.y); },
  salvado(o, e, p) { p.claro.explode(50, e.x, 1, e.y); o.onda(e.x, e.y, 3, 0xffe2a1, 1); },
  seApago(o, e, p) { p.sombra.explode(40, e.x, 1, e.y); },
  eternaRinde(o, e, p) { p.sombra.explode(140, e.x, 2, e.y); o.onda(e.x, e.y, 11, 0xffe2a1, 1.6); o.sacude = 1.5; },
  eternaSeSuelta(o, e, p) { p.sombra.explode(140, e.x, 2, e.y); o.onda(e.x, e.y, 14, 0xff4a34, 1.6); o.sacude = 1.4; },
  eternaEncerrada(o, e, p) { p.claro.explode(200, e.x, 2, e.y); p.fuego.explode(160, e.x, 2, e.y); o.onda(e.x, e.y, 22, 0xffc46b, 3); o.sacude = 2; },
  duenoSale(o, e, p) { p.sombra.explode(160, e.x, 1.6, e.y); o.onda(e.x, e.y, 18, 0x8fb4ff, 2); o.sacude = 1.6; },
  duenoPierde(o, e, p) { p.sombra.explode(90, e.x, 1.6, e.y); o.onda(e.x, e.y, 12, 0x8fb4ff, 1.4); o.sacude = 1.2; },
  duenoCae(o, e, p) { p.claro.explode(200, e.x, 2, e.y); p.hielo.explode(120, e.x, 2, e.y); o.onda(e.x, e.y, 24, 0xdfe9ff, 3); o.sacude = 1.4; },
  eclipseCae(o, e, p) { p.sombra.explode(120, e.x, 2.4, e.y); o.onda(e.x, e.y, e.radio, 0xffd27a, 1.4); o.sacude = Math.max(o.sacude, 1.2); },
  eternaDespierta(o, e) { o.onda(e.x, e.y, 16, 0xff4a34, 1.6); o.sacude = 1.6; },
  muerte(o, e, p) { if (e.que === 'ella') { p.claro.explode(200, e.x, 2, e.y); p.fuego.explode(200, e.x, 2, e.y); o.onda(e.x, e.y, 25, 0xffe2a1, 3); o.sacude = 2; } else morir3D(o, e, p); },
  destruida(o, e, p) { derrumbar3D(o, e, p); },
  espada(o, e, p) { o.golpe = 0; if (e.tira) { if (e.tira === 'flecha') o.tirarFlecha(e, p); else o.tirarChispa(e, p); return; } if (e.pega) { p.sangre.explode(e.vuela ? 18 : 9, e.x + Math.cos(e.angulo) * 1.1, e.vuela ? o.enElAire() : 0.8, e.y + Math.sin(e.angulo) * 1.1); o.sacude = Math.max(o.sacude, 0.35); } },
  poder(o, e) { (PODER_3D[e.id] ?? PODER_3D_RAMAS[e.id])(o, e); },
  meteorito(o, e) { caeMeteorito(o, e); },
  dios(o, e) { if (e.que === 'meteoro') caeMeteorito(o, e, DIOSES.meteoro); else if (e.que === 'sol') caeSol(o, e, DIOSES.sol); else brotaManantial(o, e, DIOSES.manantial); },
  dardo(o, e, p) { (e.que === 'guiverno' ? p.fuego : p.verde).explode(6, e.x, o.enElAire(), e.y); },
  avisa(o, e, p) { p.claro.explode(12, e.x, o.enElAire() + 0.3, e.y); },
  esfuma(o, e, p) { p.sombra.explode(22, e.x, o.enElAire(), e.y); },
  golpeHeroe(o, e, p) { if (e.cubierto && !e.parado) o.frenoHasta = performance.now() + 350; if (e.parado) { const { x, y, alto } = o.aca; const g = o.mira.giro; p.claro.explode(16, x + Math.cos(g) * 0.7, alto - 0.25, y + Math.sin(g) * 0.7); } o.sacude = Math.max(o.sacude, e.parado ? 0.25 : e.cubierto ? 0.4 : 0.9); },
  obraLista(o, e, p) { p.claro.explode(14, e.x, 0.6, e.y); },
  heroeCae(o, e, p) { p.fuego.explode(70, e.x, 0.8, e.y); o.onda(e.x, e.y, 6, 0xff4a52, 1.1); o.sacude = 1.4; },
  campoGolpe(o, e, p) { o.heredado.golpe(); const { x, y, alto } = o.aca; p.hielo.explode(e.roto ? 40 : 14, x + Math.cos(e.angulo) * 1.1, alto - 0.2, y + Math.sin(e.angulo) * 1.1); if (e.roto) o.onda(x, y, 3, 0x5fb4ff, 0.6); o.sacude = Math.max(o.sacude, e.roto ? 0.5 : 0.2); },
  campoVuelve(o, e) { o.heredado.golpe(); o.onda(e.x, e.y, 2, 0x8fd0ff, 0.5); },
  golpeCargado(o, e, p) { p.fuego.explode(45, e.ax, 0.9, e.ay); p.claro.explode(18, e.ax, 1, e.ay); o.onda(e.ax, e.ay, 2.6, 0xff9d3c, 0.5); o.sacude = Math.max(o.sacude, 0.7); },
  heroeRenace(o, e, p) { p.fuego.explode(90, e.x, 0.6, e.y); p.claro.explode(90, e.x, 1.2, e.y); o.onda(e.x, e.y, 7, 0xffe2a1, 1.3); o.onda(e.x, e.y, 4, 0xff8a2a, 0.8); o.sacude = 1.2; },
  heroeVuelve(o, e, p) { p.claro.explode(90, e.x, 1, e.y); o.onda(e.x, e.y, 6, 0xffd27a, 1.1); o.sacude = 1.2; },
  guardianLibre(o, e, p) { p.sombra.explode(60, e.x, 1, e.y); p.claro.explode(90, e.x, 1, e.y); o.onda(e.x, e.y, 7, 0xffd27a, 1.6); },
  hoguera(o, e, p) { p.fuego.explode(80, e.x, 1, e.y); },
  nucleoFuerte(o, e, p) { p.fuego.explode(150, e.x, 1.4, e.y); p.claro.explode(60, e.x, 1.8, e.y); o.onda(e.x, e.y, 9, 0xff9d3c, 1.6); },
  lagrima(o, e, p) { p.claro.explode(90, e.x, 1, e.y); o.onda(e.x, e.y, 5, 0xffe27a, 1.2); },
  cofre(o, e, p) { p.claro.explode(40, e.x, 0.5, e.y); },
  piedraRota(o, e, p) { p.sombra.explode(90, e.x, 1, e.y); o.sacude = 1.4; },
  viaje(o, e, p) { p.claro.explode(50, e.x, 0.9, e.y); o.onda(e.x, e.y, 2.5, 0xc58bff); },
  balaRota(o, e, p) { p.fuego.explode(12, e.x, 0.95, e.y); },
  ellaDespierta(o, e) { o.onda(e.x, e.y, 14, 0xff7a4a, 1.5); o.sacude = 1.5; },
  ellaLlama(o, e, p) { p.sombra.explode(80, e.x, 1.2, e.y); o.onda(e.x, e.y, 5, 0xb07cff); },
  ellaMira(o, e, p) { o.linea([e.x, 3, e.y], [e.ax, 0.9, e.ay], e.cubierto ? 0.35 : 0.7, 0xffd8a0, 0.5); p.fuego.explode(60, e.ax, 0.9, e.ay); o.sacude = e.cubierto ? 0.8 : 1.8; },
};

/** El cielo cuando vuelve el sol: celeste, con nubes y el sol donde estaba el eclipse. */
function pintarCieloConSol(texturas, clave) {
  const lienzo = texturas.createCanvas(clave, 2048, 1024);
  const c = lienzo.getContext();
  const g = c.createLinearGradient(0, 0, 0, 1024);
  for (const [t, k] of [[0, '#3f7fb8'], [0.32, '#7fb4d6'], [0.47, '#f0dcb4'], [0.51, '#c9d2d4'], [1, '#c9d2d4']]) g.addColorStop(t, k);
  c.fillStyle = g;
  c.fillRect(0, 0, 2048, 1024);
  const mancha = (x, y, rx, ry, rgb, alfa) => { c.save(); c.translate(x, y); c.scale(rx, ry); const d = c.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, `rgba(${rgb},${alfa})`); d.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = d; c.fillRect(-1, -1, 2, 2); c.restore(); };
  for (let i = 0; i < 34; i++) for (let k = 0; k < 6; k++) mancha(80 + fijo(i, 1) * 1880 + (fijo(i, k, 2) - 0.5) * 180, 170 + fijo(i, 3) * 270 + (fijo(i, k, 4) - 0.5) * 26, 50 + fijo(i, k, 5) * 70, 14 + fijo(i, k, 6) * 20, '255,250,240', 0.3);
  mancha(1024, 330, 330, 330, '255,226,160', 0.8);
  mancha(1024, 330, 70, 70, '255,252,235', 1);
  mancha(1024, 330, 56, 56, '255,252,235', 1);
  lienzo.refresh();
}

/** Cielo de un mundo sin sol: estrellas, bruma y el eclipse. */
function pintarCielo(texturas) {
  const lienzo = texturas.createCanvas('cielo-3d', 2048, 1024);
  const c = lienzo.getContext();
  const g = c.createLinearGradient(0, 0, 0, 1024);
  for (const [t, k] of [[0, '#020308'], [0.34, '#070b18'], [0.47, '#170f22'], [0.505, '#2a1520'], [0.52, '#05080f'], [1, '#05080f']]) g.addColorStop(t, k);
  c.fillStyle = g;
  c.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = `rgba(255,${225 + fijo(i, 2) * 30},${200 + fijo(i, 3) * 55},${fijo(i, 4) * 0.8})`;
    const r = 0.6 + fijo(i, 5) * 1.4;
    c.fillRect(fijo(i, 0) * 2048, fijo(i, 1) ** 1.3 * 480, r, r);
  }
  const [x, y] = [1024, 330];
  const corona = c.createRadialGradient(x, y, 40, x, y, 250);
  for (const [t, k] of [[0, 'rgba(255,214,150,1)'], [0.08, 'rgba(255,150,60,.75)'], [0.35, 'rgba(200,80,40,.22)'], [1, 'rgba(120,40,60,0)']]) corona.addColorStop(t, k);
  c.fillStyle = corona;
  c.fillRect(x - 260, y - 260, 520, 520);
  c.fillStyle = '#04050a';
  c.beginPath();
  c.arc(x, y, 47, 0, 7);
  c.fill();
  lienzo.refresh();
}

function pintarMirada(texturas) {
  const lienzo = texturas.createCanvas('mirada-3d', 64, 32);
  const c = lienzo.getContext();
  for (const x of [18, 46]) {
    const g = c.createRadialGradient(x, 16, 0, x, 16, 14);
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(x - 16, 0, 32, 32);
  }
  lienzo.refresh();
}
