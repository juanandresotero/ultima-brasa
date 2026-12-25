// El mismo mundo, visto con los ojos del héroe. Solo dibuja: las reglas y la partida siguen siendo las de siempre.
// Una casilla mide 1. x del mapa es x acá; y del mapa es z; la altura es y.
import { CONSTRUCCIONES, HEROE, PASO, PODERES } from '../datos.js';
import { construccionEn, dentro } from '../reglas/estado.js';
import { ella } from '../reglas/final.js';
import { esMagica } from '../reglas/heroe.js';
import { iluminada } from '../reglas/luz.js';
import { alasSueltas } from '../reglas/vuelo.js';
import { objetivo } from '../reglas/misiones.js';
import { colorDe, pintarSimbolo, simboloDe } from './simbolos.js';
import { biomaEn } from '../reglas/mundo.js';
import { BIOMA_COLOR, fijo } from './base.js';
import { CRIATURAS, CUADROS, pintarZorro } from './criaturas.js';
import { GRADO_COLOR } from './heroe.js';
import { Malla, tono } from './malla.js';
import { ADORNOS_3D, ELLA_3D, ARMAS_3D, ESCUDO_3D, HALLADO_3D, RECETAS_3D, registrar } from './modelos3d.js';
import { forma } from './torres.js';

const ALTURA = 0.95; // de los ojos
const TROZO = 16;
const LEJOS = 46; // donde la niebla ya tapa todo
const HOJA = { ancho: 2.7, alto: 3.1, bajo: 0.62 }; // tamaño, en casillas, de los dibujos de criaturas
const REVISAR = 0.4; // segundos entre revisiones de lo que hay en el mapa
const ALCANCE_MANO = 6; // hasta dónde se construye
const LUZ_DE = { farolSanador: 0x9be87a, farolHelado: 0x9fe4ff, farolGuerra: 0xff7a55 };
const BIOMA_ROCA = { pradera: 0x7d867b, bosque: 0x75695a, montania: 0x808793, pantano: 0x5f7a70 };

export class Ojos extends Phaser.Scene {
  constructor() {
    super({ key: 'Ojos', active: true });
  }

  create() {
    this.scale.on('resize', ({ width, height }) => this.mundo?.setPosition(width / 2, height / 2).resize(width, height));
  }

  get puede() {
    return this.renderer.type === Phaser.WEBGL && Boolean(this.add.world3D);
  }

  /** `criatura(clave, pintar)` devuelve la textura de un bicho: es la misma que se usa desde arriba. */
  abrir(estado, criatura) {
    this.criatura = criatura;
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
  }

  armar(estado) {
    this.soltar();
    this.estado = estado;
    const { width, height } = this.scale;
    const w = this.mundo = this.add.world3D(width / 2, height / 2, width, height);
    w.setAmbientColor(0x2b3550).setDirectionalLight(-0.5, -1, -0.35, 0x7f93c8, 0.45).setBackgroundColor(0x0a0e18).setFog(0x0b101c, 9, LEJOS);
    w.camera.setPerspective(74, 0.03, 120);
    w.setTiledLights();
    w.setGlow(0.9);
    if (!this.textures.exists('cielo-3d')) pintarCielo(this.textures);
    w.setSky('cielo-3d');
    this.modelos = new Map();
    this.portalPuesto = false;
    this.piezas = new Map();
    this.bichos = new Map();
    this.efectos = [];
    this.sacude = 0;
    this.golpe = 1;
    this.versionMapa = -1;
    this.crearSuelo(estado);
    this.trozos = this.crearTrozos(estado);
    this.linterna = w.addLight(0, 1.2, 0, 6, 0xffb070, 1.3);
    this.crearManos();
    this.crearElla();
    this.crearPortal();
    this.balas = Array.from({ length: 16 }, () => ({ malla: w.addSphere(0, 0, 0, 0.2, null, null, 8).setTint(0xff7a4a).setLighting(false).setGlow(1).setVisible(false), luz: w.addLight(0, 0, 0, 4, 0xff6a3a, 0) }));
    this.zorro = w.addBillboard(0, 0, 0, this.criatura('c-zorro--sentado-0', (c) => pintarZorro(c, 0, 'sentado'))).setSize(HOJA.ancho * 0.9, HOJA.alto * 0.9).setVisible(false);
    this.luzZorro = w.addLight(0, 0.6, 0, 3.5, 0xff8a30, 0);
    this.fantasma = w.addBox(0, 0.5, 0, 1.02, 1, 1.02).setLighting(false).setTransparent().setAlpha(0.35).setVisible(false);
    this.guia = w.addBox(0, 20, 0, 0.35, 40, 0.35).setTint(0xffa040).setLighting(false).setTransparent().setAlpha(0.3).setVisible(false);
    this.cartel = w.addBillboard(0, 0, 0, this.simbolo('hoguera')).setOrigin(0.5, 0.5).setLighting(false).setTransparent().setVisible(false);
    this.carteles = Array.from({ length: 5 }, () => w.addBillboard(0, 0, 0, this.simbolo('hoguera')).setOrigin(0.5, 0.5).setLighting(false).setTransparent().setAlpha(0.75).setVisible(false));
    if (!this.textures.exists('mirada-3d')) pintarMirada(this.textures);
    this.acechan = Array.from({ length: 36 }, () => w.addBillboard(0, 0, 0, 'mirada-3d').setSize(0.34, 0.17).setLighting(false).setTransparent().setVisible(false));
    const polvo = (tinte, mas) => w.addParticles(0, 0, 0, 'luz', { emitting: false, lifespan: { min: 300, max: 800 }, speed: { min: 1, max: 4 }, spread: 180, gravityY: -5, size: { start: 0.28, end: 0.02 }, alpha: { start: 1, end: 0 }, tint: tinte, blendMode: 'ADD', maxParticles: 220, ...mas });
    this.polvos = {
      fuego: polvo({ start: 0xffd890, end: 0xff3a10 }), sombra: polvo({ start: 0xb07cff, end: 0x3a1a6a }), claro: polvo({ start: 0xffffff, end: 0xffc060 }), verde: polvo({ start: 0xd8ff9a, end: 0x3fa040 }), sangre: polvo({ start: 0xff8a70, end: 0x80100a }, { size: { start: 0.07, end: 0.01 }, alpha: { start: 0.8, end: 0 } }),
      portal: w.addParticles(0, 1.4, 0, 'luz', { emitting: false, frequency: 45, lifespan: { min: 900, max: 1800 }, speed: { min: 0.2, max: 0.9 }, spread: 180, zone: { x: 0.8, y: 2, z: 0.8 }, size: { start: 0.2, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: { start: 0xffd890, end: 0xa060ff }, blendMode: 'ADD', maxParticles: 90 }),
    };
  }

  // ---------- El terreno ----------
  crearSuelo(estado) {
    const { lado } = estado;
    if (this.textures.exists('suelo-3d')) this.textures.remove('suelo-3d');
    const LADO = 2048;
    const lienzo = this.textures.createCanvas('suelo-3d', LADO, LADO);
    const c = lienzo.getContext();
    const chico = new OffscreenCanvas(lado, lado);
    const p = chico.getContext('2d');
    const datos = p.createImageData(lado, lado);
    for (let i = 0; i < lado * lado; i++) {
      const [x, y] = [i % lado, Math.floor(i / lado)];
      const f = 1.35 + fijo(x, y, 40) * 0.25;
      datos.data.set([...BIOMA_COLOR[biomaEn(estado, x, y)].map((k) => k * f), 255], i * 4);
    }
    p.putImageData(datos, 0, 0);
    c.imageSmoothingEnabled = true;
    c.drawImage(chico, 0, 0, LADO, LADO);
    // Grano: manchas chicas claras y oscuras para que el piso no se vea liso al mirar de cerca.
    for (let k = 0; k < 52000; k++) {
      const [a, b, s] = [fijo(k, 1, 50), fijo(k, 2, 51), fijo(k, 3, 52)];
      c.fillStyle = s < 0.6 ? `rgba(8,12,10,${0.08 + s * 0.2})` : `rgba(235,235,190,${(s - 0.55) * 0.22})`;
      c.fillRect(a * LADO, b * LADO, 2 + s * 7, 2 + fijo(k, 4, 53) * 5);
    }
    lienzo.refresh();
    this.mundo.addPlane(lado / 2 - 0.5, 0, lado / 2 - 0.5, lado, lado, 'suelo-3d');
  }

  crearTrozos(estado) {
    const n = Math.ceil(estado.lado / TROZO);
    const ocupadas = new Set([...estado.yacimientos, ...estado.hallazgos, ...estado.hogueras, estado.nucleo].map((v) => v.y * estado.lado + v.x));
    const trozos = [];
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const [tierra, agua] = [new Malla(), new Malla()];
        for (let y = j * TROZO; y < Math.min(estado.lado, (j + 1) * TROZO); y++) {
          for (let x = i * TROZO; x < Math.min(estado.lado, (i + 1) * TROZO); x++) {
            const t = estado.terreno[y * estado.lado + x];
            if (t === 1) monte(tierra, estado, x, y);
            else if (t === 2) agua.cara([[x - 0.5, 0.03, y - 0.5], [x + 0.5, 0.03, y - 0.5], [x + 0.5, 0.03, y + 0.5], [x - 0.5, 0.03, y + 0.5]], fijo(x, y, 60) < 0.5 ? 0x24596a : 0x2a6474, [x, -1, y]);
            else if (!ocupadas.has(y * estado.lado + x) && fijo(x, y, 2) < 0.24) {
              const lista = ADORNOS_3D[biomaEn(estado, x, y)];
              lista[Math.floor(fijo(x, y, 3) * lista.length)](tierra, x + (fijo(x, y, 5) - 0.5) * 0.7, y + (fijo(x, y, 6) - 0.5) * 0.7, 0.7 + fijo(x, y, 4) * 0.6);
            }
          }
        }
        const mallas = [];
        if (tierra.crear(this.mundo, `tierra-${i}-${j}`)) mallas.push(this.mundo.addMesh(0, 0, 0, `tierra-${i}-${j}`));
        if (agua.crear(this.mundo, `agua-${i}-${j}`)) mallas.push(this.mundo.addMesh(0, 0, 0, `agua-${i}-${j}`).setReflection(0.35));
        trozos.push({ x: (i + 0.5) * TROZO, y: (j + 0.5) * TROZO, mallas });
      }
    }
    return trozos;
  }

  // ---------- Lo que hay en el mapa ----------
  modelo(clave, receta, d) {
    if (!this.modelos.has(clave)) this.modelos.set(clave, registrar(this.mundo, clave, receta, d));
    return this.modelos.get(clave);
  }

  /** Compara lo dibujado con lo que tendría que haber y cambia solo la diferencia. */
  revisar(estado) {
    const quiero = new Map();
    const poner = (id, clave, receta, { x, y }, mas = {}) => quiero.set(id, { clave, receta, x, y, ...mas });
    for (const c of estado.construcciones) {
      const { nivel } = c.progreso;
      const mut = estado.mutaciones?.[c.tipo] ?? 0;
      const { luz } = CONSTRUCCIONES[c.tipo];
      poner(`c${c.id}`, `${c.tipo}-${forma(nivel)}-${nivel >= 7}-${c.recurso ?? ''}-${mut}`, RECETAS_3D[c.tipo], c, {
        d: { nivel, recurso: c.recurso, mut }, torre: c.id, luz: luz && [LUZ_DE[c.tipo] ?? 0xff9a48, luz * 1.35, 1.5, 1.7],
      });
    }
    const suelto = (que, lugar, luz, id = que) => poner(`${id}-${lugar.x}-${lugar.y}`, que, HALLADO_3D[que], lugar, { luz, giro: id === 'meteorito' || id === 'cofre' ? 0 : fijo(lugar.x, lugar.y) * 6 });
    for (const v of estado.yacimientos) if (!construccionEn(estado, v.x, v.y)) suelto(v.tipo, v, v.tipo === 'cristal' && [0x6fe3e1, 3, 0.8, 0.7]);
    for (const h of estado.hallazgos) if (h.visto && !construccionEn(estado, h.x, h.y)) suelto(h.que === 'altar' ? 'altar' : 'ruina', h);
    for (const h of estado.hogueras) if (!h.encendida) suelto('apagada', h);
    for (const s of estado.suelo ?? []) suelto(s.que === 'mina' ? 'minaPuesta' : 'charco', s);
    for (const m of estado.meteoritos) suelto('meteorito', m, [0xc58bff, 4, 1.2, 0.6]);
    for (const c of estado.caidos) suelto(esMagica(c.pieza) ? 'caidoMagico' : 'caido', c, [esMagica(c.pieza) ? 0x7df0ff : 0xffe2a1, 2.5, 0.9, 0.6]);
    for (const b of estado.bolsas) suelto('bolsa', b, [0xe8b64a, 3, 1, 0.6]);
    if (alasSueltas(estado)) suelto('alas', estado.alas, [0xff9d3c, 7, 1.8, 1]);
    for (const c of estado.cofres ?? []) suelto(c.abierto ? 'cofreAbierto' : 'cofre', c, !c.abierto && [0xffb445, 3.5, 1, 0.6], 'cofre');
    for (const l of estado.lagrimas ?? []) if (!l.tomada) suelto('lagrima', l, [0xffe27a, 7, 1.8, 1.2]);
    if (estado.piedra && !estado.piedra.rota) suelto('piedraOscura', estado.piedra, [0xff5a45, 6, 1.2, 1]);
    for (const [id, p] of this.piezas) {
      const q = quiero.get(id);
      if (q && q.clave === p.clave && q.tam === p.tam) quiero.delete(id);
      else { for (const m of p.mallas) m.destroy(); if (p.luz) this.mundo.removeLight(p.luz); this.piezas.delete(id); }
    }
    for (const [id, q] of quiero) this.piezas.set(id, this.crearPieza(q));
  }

  crearPieza({ clave, receta, x, y, d, tam = 1, torre, luz, giro = 0 }) {
    const w = this.mundo;
    const g = this.modelo(clave, receta, d);
    const mallas = [];
    const poner = (parte, alto = 0) => { const m = w.addMesh(x, alto * tam, y, parte).setScale(tam, tam, tam).setRotation(0, giro, 0); mallas.push(m); return m; };
    if (g.cuerpo) poner(g.cuerpo);
    if (g.brillo) poner(g.brillo).setLighting(false).setGlow(0.6);
    const gira = g.giro && poner(g.giro, g.alto);
    return { clave, tam, mallas, gira, torre, alto: g.alto * tam, luz: luz ? w.addLight(x, luz[3], y, luz[1], luz[0], luz[2]) : null };
  }

  // ---------- Manos, Ella y portal ----------
  crearManos() {
    const w = this.mundo;
    this.manos = w.addContainer(0, 0, 0);
    this.puesto = null;
    this.hojaEspada = w.addContainer(0.2, -0.2, -0.36);
    this.brazo = w.addContainer(-0.2, -0.25, -0.38);
    this.manos.add([this.hojaEspada, this.brazo]);
  }

  /** El arma y el escudo toman el color del grado de lo que lleva puesto. */
  vestir(h) {
    const [arma, escudo, guantes] = ['arma', 'escudo', 'guantes'].map((r) => h.piezas[r]?.grado ?? 0);
    const clase = h.piezas.arma?.clase ?? 'espada';
    const puesto = `${clase}-${arma}-${escudo}-${guantes}`;
    if (puesto === this.puesto) return;
    this.puesto = puesto;
    for (const caja of [this.hojaEspada, this.brazo]) for (const m of [...caja.children]) m.destroy();
    const tinte = (g, base) => (g ? GRADO_COLOR[g - 1] : base);
    const pieza = (clave, armar) => { if (!this.modelos.has(clave)) { const m = new Malla(); armar(m); this.modelos.set(clave, m.crear(this.mundo, clave)); } return this.mundo.addMesh(0, 0, 0, this.modelos.get(clave)); };
    const mano = (m, z) => { m.bola(0, 0.09, z, 0.075, tinte(guantes, 0x6b4a30), 7); m.viga([0, 0.04, z], [-0.02, -0.45, z * 1.5], 0.13, tono(tinte(guantes, 0x6b4a30), 0.7)); };
    this.hojaEspada.add(pieza(`${clase}-${arma}-${guantes}`, (m) => { ARMAS_3D[clase](m, tinte(arma, 0xc4ccd2)); mano(m, 0); }).setScale(0.31, 0.31, 0.31).setRotation(0, Math.PI / 2, 0));
    this.brazo.add(pieza(`escudo-${escudo}`, (m) => ESCUDO_3D(m, tinte(escudo, 0x8a5a30))).setScale(0.3, 0.3, 0.3).setRotation(0, Math.PI / 2, 0));
  }

  crearElla() {
    const w = this.mundo;
    const g = this.modelo('ella', ELLA_3D);
    this.halo = w.addMesh(0, 0, 0, g.brillo).setLighting(false).setGlow(1);
    this.ojo = w.addSphere(0.42, 3.02, 0, 0.1, null, null, 10).setTint(0xff5030).setLighting(false).setGlow(1);
    this.cuerpoElla = w.addContainer(0, 0, 0);
    this.cuerpoElla.add([w.addMesh(0, 0, 0, g.cuerpo), this.halo, this.ojo]);
    this.cuerpoElla.setVisible(false);
    this.luzElla = w.addLight(0, 2.5, 0, 14, 0xff7030, 0);
    this.rayo = w.addBox(0, 0, 0, 1, 1, 1).setTint(0xffe0b0).setLighting(false).setGlow(1).setVisible(false);
  }

  crearPortal() {
    const w = this.mundo;
    const aro = (clave, r, grosor, tinte) => { new Malla().aro(0, 0, 0, r, grosor, tinte, 18, 'x').crear(w, clave); return w.addMesh(0, 0, 0, clave).setLighting(false).setGlow(1); };
    const base = this.modelo('portal', HALLADO_3D.portal);
    this.aros = [aro('aro-1', 1.35, 0.1, '#ffb347'), aro('aro-2', 1.1, 0.06, '#c58bff')];
    this.velo = w.addBillboard(0, 0, 0, 'luz').setOrigin(0.5, 0.5).setSize(2.5, 2.7).setTint(0xb58cff).setLighting(false).setBlendMode('ADD');
    this.puerta = [w.addMesh(0, 0, 0, base.cuerpo), ...this.aros, this.velo];
    this.luzPortal = w.addLight(0, 1.6, 0, 9, 0xc58bff, 0);
    for (const m of this.puerta) m.setVisible(false);
  }

  // ---------- Cuadro a cuadro ----------
  /** `mira`: { giro, alto } hacia dónde se mira. `obra`: { x, y, valida } o null: lo que se está por construir. */
  avanzar(segundos, reloj, mira, obra, apuntado) {
    const { estado, mundo: w } = this;
    const h = estado.heroe;
    const mezcla = Math.min(1, estado.sobrante / PASO);
    const pos = (o) => [o.antesX + (o.x - o.antesX) * mezcla, o.antesY + (o.y - o.antesY) * mezcla];
    const [x, z] = pos(h);
    const anda = Math.hypot(h.x - h.antesX, h.y - h.antesY) > 0.004;
    this.pasos = (this.pasos ?? 0) + (anda ? segundos * 10 : 0);
    const salto = h.saltaHasta > estado.tiempo ? Math.sin(Math.PI * (1 - (h.saltaHasta - estado.tiempo) / HEROE.primera.salto)) * 0.85 : 0;
    this.sacude = Math.max(0, this.sacude - segundos * 2.2);
    const s = this.sacude ** 2 * 0.09;
    const caido = Boolean(h.muertoHasta);
    this.altura = (this.altura ?? ALTURA) + ((caido ? 0.25 : ALTURA) - (this.altura ?? ALTURA)) * Math.min(1, segundos * 5);
    this.vuelo = (this.vuelo ?? 0) + ((h.volando ? 2.6 + Math.sin(reloj * 3) * 0.12 : 0) - (this.vuelo ?? 0)) * Math.min(1, segundos * 3.5);
    const y = this.altura + this.vuelo + salto + Math.sin(this.pasos) * 0.022;
    w.camera.setPosition(x + Math.sin(reloj * 91) * s, y + Math.sin(reloj * 77) * s, z + Math.cos(reloj * 83) * s).setRotation(mira.alto, -mira.giro - Math.PI / 2, caido ? 0.5 : 0);
    this.aca = { x, y: z, alto: y };
    this.giro = mira.giro;
    this.linterna.setPosition(x, 1.5, z).setRadius(caido ? 2 : 4 + h.luz * 1.5);

    if ((this.falta -= segundos) <= 0 || this.versionMapa !== estado.versionMapa) {
      this.falta = REVISAR;
      this.versionMapa = estado.versionMapa;
      this.revisar(estado);
      for (const t of this.trozos) for (const m of t.mallas) m.setVisible(Math.hypot(t.x - x, t.y - z) < LEJOS + TROZO * 0.75);
      this.verAcecho(estado);
    }
    for (const p of this.piezas.values()) {
      if (p.gira && apuntado.has(p.torre)) p.gira.rotationY = -apuntado.get(p.torre);
    }
    this.moverManos(h, segundos, mira, caido);
    this.moverBichos(estado, pos, reloj, { x, z });
    this.moverElla(estado, h, pos, reloj);
    this.moverPortal(estado, reloj);
    this.fantasma.setVisible(Boolean(obra));
    if (obra) this.fantasma.setPosition(obra.x, 0.51, obra.y).setTint(obra.valida ? 0x7ccb6b : 0xff6b57);
    const meta = objetivo(estado);
    const lejos = meta && Math.hypot(meta.x - x, meta.y - z);
    this.guia.setVisible(Boolean(meta) && lejos > 6 && !(estado.mision === 10 && lejos < 20));
    if (meta) this.guia.setPosition(meta.x, 20, meta.y).setTint(colorDe(simboloDe(estado)));
    this.colgar(this.cartel, this.guia.visible ? meta : null, x, z, 1.5, simboloDe(estado));
    const apagadas = estado.hogueras?.filter((o) => !o.encendida && o !== meta) ?? [];
    for (const [i, c] of this.carteles.entries()) this.colgar(c, apagadas[i], x, z, 0.9, 'hoguera');
    this.efectos = this.efectos.filter((e) => {
      e.edad += segundos;
      const t = e.edad / e.dura;
      if (t < 1) { e.paso(t); return true; }
      for (const m of e.mallas) m.destroy();
      return false;
    });
  }

  moverManos(h, segundos, mira, caido) {
    this.vestir(h);
    this.manos.setVisible(!caido);
    const { camera } = this.mundo;
    this.manos.setPosition(camera.x, camera.y, camera.z).setRotation(camera.rotationX, camera.rotationY, 0);
    this.golpe = Math.min(1, this.golpe + segundos * 4);
    this.cubre = (this.cubre ?? 0) + ((h.cubre ? 1 : 0) - (this.cubre ?? 0)) * Math.min(1, segundos * 14);
    const [g, k, paso] = [Math.sin(this.golpe * Math.PI), this.cubre, Math.sin(this.pasos / 2) * 0.012];
    this.hojaEspada.setPosition(0.21 - g * 0.24 + k * 0.05, -0.21 + paso + g * 0.05 - k * 0.05, -0.36 - g * 0.1).setRotation(-0.55 - g * 0.95, 0.15 + g * 0.5, 0.3 + g * 0.6);
    this.brazo.setPosition(-0.23 + k * 0.17, -0.27 - paso + k * 0.15, -0.36 + k * 0.03).setRotation(0, 0.5 - k * 0.45, 0);
  }

  moverBichos(estado, pos, reloj, aca) {
    const w = this.mundo;
    const vistos = new Set();
    for (const e of estado.enemigos) {
      if (e.tipo === 'ella' || Math.hypot(e.x - aca.x, e.y - aca.z) > LEJOS) continue;
      vistos.add(e.id);
      const { pintar, mirada, ojos, r } = CRIATURAS[e.tipo];
      const camina = Math.hypot(e.x - e.antesX, e.y - e.antesY) > 0.002;
      const f = camina ? Math.floor(reloj * (e.tipo === 'rapido' ? 26 : 14) + e.id) % CUADROS : 0;
      let b = this.bichos.get(e.id);
      if (!b) {
        b = { cuerpo: w.addBillboard(0, 0, 0, this.criatura(`c-${e.tipo}-0`, (c) => pintar(c, 0))).setSize(HOJA.ancho, HOJA.alto), ojos: w.addBillboard(0, 0, 0, 'mirada-3d').setSize(r / 38, r / 76).setTint(ojos).setLighting(false).setTransparent(), vida: w.addBillboard(0, 0, 0, '__WHITE').setLighting(false).setTint(0xff6b57), f: 0 };
        this.bichos.set(e.id, b);
      }
      if (b.f !== f) b.cuerpo.setTexture(this.criatura(`c-${e.tipo}-${f}`, (c) => pintar(c, f)));
      b.f = f;
      const [x, z] = pos(e);
      // Mira hacia donde va, visto desde el héroe.
      const lado = (e.x - e.antesX) * -Math.sin(this.giro ?? 0) + (e.y - e.antesY) * Math.cos(this.giro ?? 0);
      if (Math.abs(lado) > 0.004) b.lado = Math.sign(lado);
      b.cuerpo.setPosition(x, -HOJA.bajo, z).setFlip((b.lado ?? 1) < 0, false).setTint(e.frenadoHasta > estado.tiempo ? 0x9fdcff : e.veneno ? 0xc0ffb0 : 0xffffff);
      // Los ojos van apenas delante del cuerpo, del lado del héroe.
      const d = Math.hypot(aca.x - x, aca.z - z) || 1;
      const [ux, uz] = [(aca.x - x) / d, (aca.z - z) / d];
      const corre = (mirada[0] / 40) * (b.lado ?? 1);
      b.ojos.setPosition(x + ux * 0.12 - uz * corre * -1, 0.3 - mirada[1] / 40, z + uz * 0.12 + ux * corre * -1);
      const herido = e.vida < e.vidaMax && d < 16;
      b.vida.setVisible(herido);
      if (herido) b.vida.setPosition(x, 0.5 + r / 17, z).setSize(Math.max(0.02, (e.vida / e.vidaMax) * r / 18), 0.06);
    }
    for (const [id, b] of this.bichos) {
      if (vistos.has(id)) continue;
      b.cuerpo.destroy(); b.ojos.destroy(); b.vida.destroy();
      this.bichos.delete(id);
    }
    const m = estado.mascota;
    const esta = Boolean(m?.anunciada);
    this.zorro.setVisible(esta);
    this.luzZorro.setIntensity(esta ? 1.1 : 0);
    if (!esta) return;
    const [x, z] = pos(m);
    const pose = Math.hypot(m.x - m.antesX, m.y - m.antesY) > 0.008 ? 'paso' : 'sentado';
    const f = Math.floor(reloj * (pose === 'paso' ? 24 : 6)) % CUADROS;
    this.zorro.setTexture(this.criatura(`c-zorro-${m.pelaje ?? ''}-${pose}-${f}`, (c) => pintarZorro(c, f, pose, m.pelaje))).setPosition(x, -HOJA.bajo * 0.9, z);
    this.luzZorro.setPosition(x, 0.6, z);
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
      if (m) o.setPosition(m.x, 0.5 + fijo(m.x, m.y, 70) * 0.3, m.y).setTint(m.tipo === 'jefe' ? 0xff3a2a : 0xffc060);
    });
  }

  moverElla(estado, h, pos, reloj) {
    const e = ella(estado);
    this.cuerpoElla.setVisible(Boolean(e));
    this.luzElla.setIntensity(e ? 1.3 : 0);
    const balas = estado.balas ?? [];
    this.balas.forEach((b, i) => {
      const o = balas[i];
      b.malla.setVisible(Boolean(o));
      b.luz.setIntensity(o && i < 6 ? 1.5 : 0);
      if (o) { b.malla.setPosition(o.x, 0.95, o.y); b.luz.setPosition(o.x, 0.95, o.y); }
    });
    if (!e) return;
    const [x, z] = pos(e);
    const carga = e.cargaHasta ? 1 - Math.max(0, e.cargaHasta - estado.tiempo) / 3 : 0;
    this.cuerpoElla.setPosition(x, 0.2 + Math.sin(reloj * 1.4) * 0.15, z).setRotation(0, -Math.atan2(h.y - z, h.x - x), 0);
    this.halo.setPosition(0, 0, 0).setTint(e.dormida ? 0x6a5040 : carga ? 0xff5a40 : 0xffffff);
    const o = 0.1 + carga * 0.55 + (e.dormida ? -0.06 : Math.sin(reloj * 6) * 0.015);
    this.ojo.setScale(o / 0.1, o / 0.1, o / 0.1);
    this.luzElla.setPosition(x, 2.8, z).setColor(carga ? 0xff3020 : 0xff8040).setIntensity(e.dormida ? 0.5 : 1.3 + carga * 3);
  }

  moverPortal(estado, reloj) {
    const p = estado.portal;
    if (!p) return;
    if (!this.portalPuesto) {
      this.portalPuesto = true;
      for (const m of this.puerta) m.setVisible(true).setPosition(p.x, m === this.puerta[0] ? 0 : 1.5, p.y);
      this.luzPortal.setPosition(p.x, 1.6, p.y).setIntensity(2);
      const { portal } = this.polvos;
      portal.x = p.x; portal.y = 1.5; portal.z = p.y;
      portal.emitting = true;
    }
    this.aros[0].setRotation(0, reloj * 0.5, 0);
    this.aros[1].setRotation(0, -reloj * 0.9, 0);
    this.velo.setAlpha(0.7 + Math.sin(reloj * 3) * 0.2);
  }

  // ---------- Mirar y tocar ----------
  /** La casilla a la que apunta la mira, o null si está muy lejos. Frena en lo primero que toca. */
  apuntada(mira) {
    const { x, y, alto } = this.aca;
    const plano = Math.cos(mira.alto);
    const [dx, dy, dz] = [Math.cos(mira.giro) * plano, Math.sin(mira.alto), Math.sin(mira.giro) * plano];
    let previa = null;
    for (let d = 0.6; d < ALCANCE_MANO; d += 0.08) {
      const p = { x: Math.round(x + dx * d), y: Math.round(y + dz * d) };
      if (!dentro(this.estado, p.x, p.y)) return previa;
      const h = alto + dy * d;
      if (h <= 0 || (h < 1.3 && construccionEn(this.estado, p.x, p.y))) return p;
      previa = p;
    }
    return null;
  }

  // ---------- Efectos ----------
  efecto(dura, mallas, paso) {
    if (this.efectos.length > 120) { for (const m of mallas) m.destroy(); return; }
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
    cartel.setVisible(Boolean(lugar));
    if (!lugar) return;
    const lejos = Math.hypot(lugar.x - x, lugar.y - z) || 1;
    const d = Math.min(lejos, 9);
    cartel.setTexture(this.simbolo(que)).setSize(tam, tam).setPosition(x + ((lugar.x - x) / lejos) * d, 3.6, z + ((lugar.y - z) / lejos) * d);
  }

  linea(a, b, grosor, tinte, dura) {
    const m = this.mundo.addBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1, 1, 1).setTint(tinte).setLighting(false).setGlow(0.8).lookAt(...b);
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    this.efecto(dura, [m], (t) => m.setScale(grosor * (1 - t), grosor * (1 - t), largo));
  }

  onda(x, y, radio, tinte, dura = 0.6) {
    if (!this.modelos.has('onda')) this.modelos.set('onda', new Malla().aro(0, 0, 0, 1, 0.05, '#ffffff', 28).crear(this.mundo, 'onda'));
    const m = this.mundo.addMesh(x, 0.15, y, 'onda').setTint(tinte).setLighting(false).setGlow(1);
    this.efecto(dura, [m], (t) => { const r = radio * Math.sqrt(t) + 0.05; m.setScale(r, 6 * (1 - t) + 0.1, r); });
  }

  recibir(eventos) {
    if (!this.aca) return;
    const { polvos } = this;
    for (const e of eventos) {
      if (e.x !== undefined && Math.hypot(e.x - this.aca.x, e.y - this.aca.y) > LEJOS) continue;
      EFECTOS[e.tipo]?.(this, e, polvos);
    }
  }
}

const DE_PODER = { destello: 0xffe2a1, lanza: 0xffd27a, desafio: 0xff6b57, paso: 0xc58bff, amanecer: 0xff9d3c };
// Grosor, color y duración de los disparos que en primera persona son una línea.
const RAYOS = { prisma: [0.09, 0xddd8f2, 0.2], haz: [0.06, 0xf7e94e, 0.12], arpon: [0.05, 0xdbe8f5, 0.3], filo: [0.12, 0xffffff, 0.15], cuervo: [0.05, 0x553680, 0.25], drena: [0.05, 0xff5a7d, 0.25], marca: [0.03, 0xc353e6, 0.3], pocion: [0.06, 0xa8df3a, 0.2] };
const EFECTOS = {
  disparo(o, e, polvos) {
    const alto = o.piezas.get(`c${e.id}`)?.alto ?? 1;
    const [a, b] = [[e.x, alto, e.y], [e.ax, 0.5, e.ay]];
    if (e.que === 'canon') { polvos.fuego.explode(14, e.ax, 0.4, e.ay); o.onda(e.ax, e.ay, e.radio, 0xff9d3c, 0.35); } else if (e.que === 'hielo') o.linea(a, b, 0.07, 0x9fe4ff, 0.2);
    else if (e.que === 'rayo') { let previo = a; for (const p of e.puntos) { const q = [p.x, 0.6, p.y]; const medio = previo.map((k, i) => (k + q[i]) / 2 + (Math.random() - 0.5) * 0.5); o.linea(previo, medio, 0.05, 0xd8c8ff, 0.18); o.linea(medio, q, 0.05, 0xd8c8ff, 0.18); previo = q; } } else if (e.que === 'fuego') polvos.fuego.explode(3, e.x, alto, e.y);
    else if (e.que === 'tajo' || e.que === 'viento' || e.que === 'campana') o.onda(e.x, e.y, e.radio, { tajo: 0xdbe8f5, viento: 0x7fe3bb, campana: 0xf3d49a }[e.que], 0.5);
    else if (e.que === 'rebote' || e.que === 'cohetes') for (const p of e.puntos) { polvos.fuego.explode(8, p.x, 0.4, p.y); o.onda(p.x, p.y, e.radio, 0xff9d3c, 0.35); o.linea(a, [p.x, 0.4, p.y], 0.04, 0xffd0a0, 0.15); }
    else if (RAYOS[e.que]) o.linea(a, b, ...RAYOS[e.que]);
    else if (e.que === 'brea' || e.que === 'siembra') o.linea(a, [e.ax, 0.1, e.ay], 0.05, 0x8b7560, 0.2);
    else if (e.que === 'esporas') polvos.verde.explode(8, e.ax, 0.5, e.ay);
    else o.linea(a, b, 0.035, 0xfff1cf, 0.12);
  },
  explosion(o, e, p) { p.fuego.explode(40, e.x, 0.5, e.y); o.onda(e.x, e.y, e.radio, 0xff9d3c); o.sacude = Math.max(o.sacude, 0.8); },
  muerte(o, e, p) { if (e.que === 'ella') { p.claro.explode(200, e.x, 2, e.y); p.fuego.explode(200, e.x, 2, e.y); o.onda(e.x, e.y, 25, 0xffe2a1, 3); o.sacude = 2; } else p.sombra.explode(14, e.x, 0.6, e.y); },
  destruida(o, e, p) { p.claro.explode(16, e.x, 0.6, e.y); },
  espada(o, e, p) { o.golpe = 0; if (e.con === 'arco') { const [a, l] = [e.angulo, e.pega ? Math.hypot(e.ax - e.x, e.ay - e.y) : e.alcance]; const [ux, uy] = [Math.cos(a), Math.sin(a)]; o.linea([e.x + ux * 0.5, 0.75, e.y + uy * 0.5], e.pega ? [e.ax, 0.6, e.ay] : [e.x + ux * l, 0.6, e.y + uy * l], 0.035, 0xfff1cf, 0.15); if (e.pega) p.sangre.explode(9, e.ax, 0.7, e.ay); return; } if (e.pega) { p.sangre.explode(9, e.x + Math.cos(e.angulo) * 1.1, 0.8, e.y + Math.sin(e.angulo) * 1.1); o.sacude = Math.max(o.sacude, 0.35); } },
  poder(o, e, p) {
    if (e.id === 'lanza') {
      const { largo } = PODERES.lanza;
      const [ux, uy] = [Math.cos(e.angulo), Math.sin(e.angulo)];
      o.linea([e.x + ux * 0.6, 0.7, e.y + uy * 0.6], [e.x + ux * largo, 0.7, e.y + uy * largo], 0.16, DE_PODER.lanza, 0.35);
      for (let i = 1; i <= largo; i++) p.claro.explode(5, e.x + ux * i, 0.7, e.y + uy * i);
      return;
    }
    o.onda(e.x, e.y, e.radio ?? 1.6, DE_PODER[e.id], 0.7); if (e.id === 'amanecer' || e.id === 'destello') p.claro.explode(50, e.x, 0.8, e.y);
  },
  golpeHeroe(o, e) { o.sacude = Math.max(o.sacude, e.cubierto ? 0.4 : 0.9); },
  hoguera(o, e, p) { p.fuego.explode(80, e.x, 1, e.y); },
  lagrima(o, e, p) { p.claro.explode(90, e.x, 1, e.y); o.onda(e.x, e.y, 5, 0xffe27a, 1.2); },
  cofre(o, e, p) { p.claro.explode(40, e.x, 0.5, e.y); },
  piedraRota(o, e, p) { p.sombra.explode(90, e.x, 1, e.y); o.sacude = 1.4; },
  viaje(o, e, p) { p.claro.explode(50, e.x, 0.9, e.y); o.onda(e.x, e.y, 2.5, 0xc58bff); },
  balaRota(o, e, p) { p.fuego.explode(12, e.x, 0.95, e.y); },
  ellaDespierta(o, e) { o.onda(e.x, e.y, 14, 0xff7a4a, 1.5); o.sacude = 1.5; },
  ellaLlama(o, e, p) { p.sombra.explode(80, e.x, 1.2, e.y); o.onda(e.x, e.y, 5, 0xb07cff); },
  ellaMira(o, e, p) { o.linea([e.x, 3, e.y], [e.ax, 0.9, e.ay], e.cubierto ? 0.35 : 0.7, 0xffd8a0, 0.5); p.fuego.explode(60, e.ax, 0.9, e.ay); o.sacude = e.cubierto ? 0.8 : 1.8; },
};

/** Una casilla de monte: pared de roca en los bordes, para que tape la vista, y pico en el medio. */
function monte(m, estado, x, y) {
  const es = (a, b) => !dentro(estado, a, b) || estado.terreno[b * estado.lado + a] === 1;
  // Las esquinas se calculan por punto del mapa, así las casillas vecinas coinciden.
  const alto = (a, b) => (es(a - 1, b - 1) && es(a, b - 1) && es(a - 1, b) && es(a, b) ? 1.9 : 1.25) + fijo(a, b, 80) * 0.75;
  const corre = (a, b, s) => (fijo(a, b, s) - 0.5) * 0.24;
  const punto = (a, b) => [a - 0.5 + corre(a, b, 81), alto(a, b), b - 0.5 + corre(a, b, 82)];
  const tinte = tono(BIOMA_ROCA[biomaEn(estado, x, y)], 0.8 + fijo(x, y, 83) * 0.35);
  const e = [punto(x, y), punto(x + 1, y), punto(x + 1, y + 1), punto(x, y + 1)];
  const pico = [x + corre(x, y, 84) * 2, 1.9 + fijo(x, y, 85) * 1.9, y + corre(x, y, 86) * 2];
  const centro = [x, 0, y];
  const lados = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [e[i], e[(i + 1) % 4]];
    m.tri(a, b, pico, tono(tinte, 1 + i * 0.06), centro);
    if (!es(x + lados[i][0], y + lados[i][1])) m.cara([[a[0], 0, a[2]], [b[0], 0, b[2]], b, a], tono(tinte, 0.72), centro);
  }
}

/** Cielo de un mundo sin sol: estrellas, bruma y el eclipse. */
function pintarCielo(texturas) {
  const lienzo = texturas.createCanvas('cielo-3d', 2048, 1024);
  const c = lienzo.getContext();
  const g = c.createLinearGradient(0, 0, 0, 1024);
  for (const [t, k] of [[0, '#05070f'], [0.34, '#0d1428'], [0.47, '#2a2138'], [0.505, '#3d2a35'], [0.52, '#0b101c'], [1, '#0b101c']]) g.addColorStop(t, k);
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
