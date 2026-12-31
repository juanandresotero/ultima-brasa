// La escena viva de la apertura: una brasa sola bajo el sol apagado. Al encenderla, la luz corre y aparece el mundo.
// El decorado quieto está en apertura-pinturas.js; acá va lo que se mueve. Medidas en unidades del dibujo (1600 x 900, cero en el medio).
import { BRASA, FAROS, HEROE, SOL, entre, pintarBosque, pintarCielo, pintarDisco, pintarFuerte, pintarLejos, pintarNiebla, pintarPunto, pintarRayos, sorteo, suelo } from './apertura-pinturas.js';

const TAU = Math.PI * 2;
const MARGEN = 48; // lo que sobra a cada lado de las capas, para poder correrlas sin que se vea el borde
const CORRE = { sol: 6, lejos: 12, niebla: 15, fuerte: 20, bruma: 30, bosque: 42, frente: 60 }; // cuánto se corre cada capa al mirar de costado
const NEGRO = '2,3,7';
const POZO = 105; // hasta dónde alumbra la brasa antes de encenderla
const HALO = 620; // al abrir alumbra hasta el título; después la oscuridad se cierra hasta el pozo
const CIERRA = [1.1, 4.4]; // segundos entre los que se cierra (las letras acompañan: ap-comer, en apertura.css)
export const COMIDO = 3.6; // desde acá el título ya no se lee
export const SUBE = 1.5; // segundos que tarda la brasa, ya cargado todo, en alumbrar hasta el título. Van antes del cero: `t` empieza en -SUBE
const LLENO = 1500; // y después de encenderla
const TECHO = 22; // altura a la que se apagan las chispas
const TARDA_ARO = [0.5, 2.2]; // segundos, desde que se enciende, entre los que el fuego da la vuelta al sol
const ASOMOS = [[1.7, 0.12, 0.5], [2.05, 0.07, 0.31]]; // las coronas del sol apagado: hasta dónde llegan (en radios suyos), cuánto se ven y a qué ritmo respiran
const FLOJO = 0.5; // lo borroso se pinta a media definición: se ve igual y cuesta la cuarta parte
const APAGA = 2.2; // segundos que tarda lo negro en irse del todo al encender
const HEXAGONOS = [[24, '#8a2f14', 0.25], [19.5, '#e0691f', -0.35], [14, '#ff9d3c', 0.5], [8, '#ffe9bd', -0.8]];

const frena = (v) => 1 - (1 - entre(v)) ** 3; // sale rápido y llega despacio
const mezcla = (a, b, k) => a + (b - a) * k;

/** Un par de ojos ya pintado, abierto: dibujarlos de a uno, con sus cuatro manchas, era lo más caro de cada cuadro. */
function pintarOjos(color) {
  const lienzo = document.createElement('canvas');
  [lienzo.width, lienzo.height] = [90, 54];
  const c = lienzo.getContext('2d');
  c.setTransform(10, 0, 0, 10, 45, 27);
  for (const l of [-1, 1]) {
    c.fillStyle = `rgba(${color},0.13)`;
    c.beginPath(); c.arc(l * 1.8, 0, 2.6, 0, TAU); c.fill();
    c.fillStyle = `rgba(${color},0.95)`;
    c.beginPath(); c.ellipse(l * 1.8, 0, 1, 0.8, l * 0.25, 0, TAU); c.fill();
  }
  return lienzo;
}

export class EscenaApertura {
  mira = 0; // hacia dónde está corrida la vista: -1 a 1
  mouse = null;
  aviva = 0; // 0 a 1: cuánto más prendida está la brasa, a oscuras (al terminar de cargar, y con el mouse encima)

  constructor(fondo, frente) {
    this.lienzos = [fondo, frente];
    this.c = fondo.getContext('2d');
    this.f = frente.getContext('2d');
  }

  /** Arma todo para el tamaño de la ventana. Devuelve cuántos píxeles mide una unidad del dibujo. */
  medir() {
    const esc = Math.min(devicePixelRatio || 1, 1.5);
    const [W, H] = [innerWidth, innerHeight];
    const u = Math.min(W / 1600, H / 900);
    Object.assign(this, { W, H, u, esc, k: esc * u, a: W / 2 / u, b: H / 2 / u });
    const [fondo, frente] = this.lienzos;
    [fondo.width, fondo.height] = [W * esc, H * esc];
    [frente.width, frente.height] = [W * esc * FLOJO, H * esc * FLOJO]; // ceniza y pavesas fuera de foco: no necesitan más
    this.cielo = this.capa(-this.b, false, pintarCielo);
    this.lejos = this.capa(0, true, pintarLejos);
    this.fuerte = this.capa(0, true, pintarFuerte);
    this.bosque = this.capa(-140, true, pintarBosque);
    this.disco = this.suelto(SOL.r + 2, pintarDisco);
    this.rayos = [11, 29].map((semilla, i) => this.suelto(SOL.r * 2.1, (c) => pintarRayos(c, semilla, !i), FLOJO));
    this.niebla ??= pintarNiebla();
    this.punto ??= pintarPunto();
    this.ojo ??= { rojo: pintarOjos('255,84,58'), ambar: pintarOjos('255,196,92') };
    this.frias = [this.cielo.lienzo, this.lejos.lienzo, this.bosque.lienzo, this.niebla, ...this.rayos.map((r) => r.lienzo), this.disco.lienzo];
    this.poblar();
    return u;
  }

  /** Una capa ya pintada. `arriba`: desde qué altura del dibujo hace falta. Con `corre` sobra a los costados. */
  capa(arriba, corre, pintar) {
    const { W, H, k, esc, a, b } = this;
    const lienzo = document.createElement('canvas');
    const sobra = corre ? Math.round(MARGEN * k) : 0;
    const y = Math.max(0, Math.floor((arriba + b) * k));
    lienzo.width = Math.ceil(W * esc) + sobra * 2;
    lienzo.height = Math.max(1, Math.ceil(H * esc) - y);
    const c = lienzo.getContext('2d');
    c.setTransform(k, 0, 0, k, sobra + W * esc / 2, H * esc / 2 - y);
    pintar(c, a + (corre ? MARGEN : 0), b);
    return { lienzo, x: -sobra, y };
  }

  /** Un dibujo redondo suelto (el disco, los rayos), con el cero en su centro. */
  suelto(r, pintar, detalle = 1) {
    const lienzo = document.createElement('canvas');
    const k = this.k * detalle;
    lienzo.width = lienzo.height = Math.ceil(r * 2 * k);
    const c = lienzo.getContext('2d');
    c.setTransform(k, 0, 0, k, lienzo.width / 2, lienzo.height / 2);
    pintar(c);
    return { lienzo, r };
  }

  poblar() {
    const { a, b } = this;
    const n = sorteo(7);
    const lejosMax = Math.hypot(a, b + BRASA.y);
    // Ojos en lo negro. Los de más lejos se abren primero, siguiendo a la oscuridad que se cierra; donde estaba el título, cuando ya se lo comió.
    this.ojos = Array.from({ length: 175 }, (_, i) => {
      const bosque = i < 30;
      const x = (n() - 0.5) * 2 * a;
      const y = bosque ? suelo(x) - 14 - n() * 120 * entre((Math.abs(x) - 250) / 400) : mezcla(-b * 0.94, b, n());
      const d = Math.hypot(x - BRASA.x, y - BRASA.y);
      return { x, y, d, bosque, t: 1.3 + n() * 3.4, fase: n() * TAU, ritmo: 0.2 + n() * 0.5, rojo: n() < 0.28, entra: Math.max(1.6 + (1 - d / lejosMax) * 4.5 + n() * 1.8, Math.abs(x) < 380 && Math.abs(y + 150) < 150 ? COMIDO + 0.2 + n() * 2 : 0), vuelve: 4 + n() * 8, abre: 0 };
    }).filter((o) => o.d > 190 && !(o.bosque && Math.abs(o.x) < 265) && !(Math.abs(o.x) < 260 && Math.abs(o.y - 398) < 34) && Math.hypot(o.x - HEROE.x, o.y - HEROE.y + 60) > 150);
    this.chispas = Array.from({ length: 84 }, () => ({ vida: n(), x: (n() - 0.5) * 22, v: 0.1 + n() * 0.2, d: (n() - 0.5) * 150, r: 0.7 + n() * 1.5, fase: n() * TAU, sube: 0.45 + n() * 0.55, orden: n() }));
    this.esquirlas = Array.from({ length: 80 }, () => ({ a: -Math.PI / 2 + (n() - 0.5) * 4.4, v: 240 + n() * 900, dura: 0.7 + n() * 1.1, r: 0.9 + n() * 1.9 }));
    this.cenizas = Array.from({ length: 130 }, () => ({ x: (n() - 0.5) * 2 * (a + 80), y: (n() - 0.5) * 2 * b, cae: 10 + n() * 26, viento: -6 - n() * 14, ritmo: 0.4 + n() * 1.2, fase: n() * TAU, r: 0.6 + n() * 1.3, alfa: 0.14 + n() * 0.4 }));
    this.pavesas = Array.from({ length: 9 }, () => ({ x: (n() - 0.5) * 2 * a, y: (n() - 0.5) * 2 * b, sube: 12 + n() * 30, ritmo: 0.2 + n() * 0.5, fase: n() * TAU, r: 9 + n() * 24, alfa: 0.07 + n() * 0.13 }));
  }

  /** `t`: segundos desde que se abrió. `e`: desde que se encendió (negativo si todavía no). */
  dibujar(t, dt, e) {
    const { c, k, W, H, esc } = this;
    const luz = frena(e / 1.6); // 0 a oscuras, 1 encendida
    const pulso = 1 + Math.sin(t * 2.3) * 0.035 + Math.sin(t * 7.1) * 0.015;
    const quiere = this.mouse ? (this.mouse.x / W - 0.5) * 2 : Math.sin(t * 0.13) * 0.4;
    this.mira += (quiere - this.mira) * Math.min(1, dt * 2.5);
    const en = (corre) => c.setTransform(k, 0, 0, k, W * esc / 2 - this.mira * corre * k, H * esc / 2);
    const poner = ({ lienzo, x, y }, corre) => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lienzo, x - this.mira * corre * k, y); };

    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    if (e < 0) { // a oscuras solo se ve lo que rodea a la brasa: el resto no hace falta pintarlo
      c.setTransform(1, 0, 0, 1, 0, 0);
      // Lo que aparece al encender se va cargando de a una pintura por cuadro, tapado por lo negro: todas juntas trababan el estallido.
      const fria = this.frias.pop();
      if (fria) c.drawImage(fria, 0, 0);
      c.fillStyle = `rgb(${NEGRO})`;
      c.fillRect(0, 0, W * esc, H * esc);
    } else {
      poner(this.cielo, 0);
      en(CORRE.sol); this.sol(t, e);
      poner(this.lejos, CORRE.lejos);
      en(CORRE.niebla); this.bruma(150, 200, t * 9, 0.6);
    }
    const brasa = Math.max(luz, 0.5 * this.aviva);
    en(CORRE.fuerte); this.resplandor(luz, brasa, pulso);
    poner(this.fuerte, CORRE.fuerte);
    en(CORRE.fuerte); this.luces(t, e); this.fuego(t, dt, e, brasa, pulso);
    if (e >= 0) {
      en(CORRE.bruma); this.bruma(292, 170, 400 - t * 16, 0.42);
      poner(this.bosque, CORRE.bosque);
    }
    en(CORRE.fuerte); this.tapar(t, e);
    en(CORRE.sol); this.asomar(t, e);
    en(CORRE.bosque); this.mirar(t, dt, e);
    en(CORRE.fuerte); this.estallar(e, luz);
    this.adelante(t, dt, e, luz);
  }

  brillo(c, x, y, r, alfa) {
    c.globalAlpha = Math.min(1, alfa);
    c.drawImage(this.punto, x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  }

  sol(t, e) {
    const { c } = this;
    const { x, y, r } = SOL;
    const vivo = entre((e - 0.4) / 2.6); // la corona tarda en prender
    const late = 0.85 + Math.sin(t * 0.7) * 0.1 + Math.sin(t * 1.9) * 0.05;
    c.globalCompositeOperation = 'lighter';
    if (vivo > 0) {
      this.rayos.forEach((rayo, i) => { // dos coronas que giran una contra otra: parece que hierve
        c.save();
        c.translate(x, y);
        c.rotate(t * (i ? -0.011 : 0.016));
        c.globalAlpha = vivo * (i ? 0.75 + Math.sin(t * 0.87 + 1) * 0.25 : late);
        c.drawImage(rayo.lienzo, -rayo.r, -rayo.r, rayo.r * 2, rayo.r * 2);
        c.restore();
      });
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    const { lienzo, r: lado } = this.disco;
    c.drawImage(lienzo, x - lado, y - lado, lado * 2, lado * 2);
    c.globalCompositeOperation = 'lighter';
    if (vivo > 0) { // las grietas laten
      c.globalAlpha = vivo * (0.4 + Math.sin(t * 0.9) * 0.3);
      c.drawImage(lienzo, x - lado, y - lado, lado * 2, lado * 2);
      c.globalAlpha = 1;
    }
    this.aro(t, e, late);
    c.globalCompositeOperation = 'source-over';
  }

  /** El aro de fuego: sale de abajo, donde le llega la brasa, y da la vuelta por los dos lados hasta juntarse arriba. */
  aro(t, e, late) {
    const { c } = this;
    const { x, y, r } = SOL;
    const [sale, llega] = TARDA_ARO;
    const paso = entre((e - sale) / (llega - sale));
    const p = paso * paso * (3 - 2 * paso);
    if (p <= 0) return;
    const arco = (desde, hasta, ancho, color) => { c.strokeStyle = color; c.lineWidth = ancho; c.beginPath(); c.arc(x, y, r, desde, hasta); c.stroke(); };
    const quema = mezcla(1, 0.32, entre((e - llega) / 3)) * late;
    const [desde, hasta] = [Math.PI / 2 - p * Math.PI, Math.PI / 2 + p * Math.PI];
    arco(desde, hasta, 17, `rgba(255,110,40,${0.08 + 0.17 * quema})`);
    arco(desde, hasta, 5, `rgba(255,150,70,${0.25 + 0.45 * quema})`);
    arco(desde, hasta, 1.7, `rgba(255,232,190,${0.45 + 0.5 * quema})`);
    if (p < 1) for (const punta of [desde, hasta]) this.brillo(c, x + Math.cos(punta) * r, y + Math.sin(punta) * r, 52, 0.95);
    else {
      for (let i = 0; i < 3; i++) { // brasas que recorren el borde
        const a = t * (0.05 + i * 0.02) * (i % 2 ? -1 : 1) + i * 2.1;
        arco(a, a + 0.5, 4, 'rgba(255,190,110,0.3)');
        arco(a + 0.12, a + 0.38, 1.8, 'rgba(255,240,210,0.55)');
      }
      // Donde se juntan los dos fuegos queda una perla de luz, como en un eclipse.
      const perla = Math.exp(-(e - llega) * 1.3) + 0.1 + Math.sin(t * 2.6) * 0.03;
      this.brillo(c, x, y - r, 30 + 150 * perla, 0.3 + perla);
      c.fillStyle = `rgba(255,232,196,${Math.min(1, perla * 0.9)})`;
      c.beginPath(); c.ellipse(x, y - r, 26 + 210 * perla, 1.5, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(x, y - r, 1.5, 14 + 120 * perla, 0, 0, TAU); c.fill();
    }
  }

  bruma(y, alto, corrida, alfa) {
    const { c, a } = this;
    const ancho = 1300;
    c.globalAlpha = alfa;
    for (let x = -a - MARGEN - (((corrida % ancho) + ancho) % ancho); x < a + MARGEN; x += ancho) c.drawImage(this.niebla, x, y, ancho + 1, alto);
    c.globalAlpha = 1;
  }

  /** La luz de la brasa sobre la niebla: el fuerte se recorta contra ella. Encendida, además sube una hebra de luz hasta el sol. */
  resplandor(luz, brasa, pulso) {
    const { c } = this;
    const { x, y } = BRASA;
    const r = 400 * mezcla(0.16, 1, brasa) * pulso;
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,150,62,0.5)');
    g.addColorStop(0.3, 'rgba(255,140,60,0.2)');
    g.addColorStop(1, 'rgba(255,140,60,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    if (luz > 0) {
      c.save();
      c.translate(x, y);
      c.scale(0.07, 1);
      const hilo = c.createRadialGradient(0, 0, 0, 0, 0, 340);
      hilo.addColorStop(0, `rgba(255,196,130,${0.4 * luz})`);
      hilo.addColorStop(1, 'rgba(255,150,70,0)');
      c.fillStyle = hilo;
      c.fillRect(-340, -340, 680, 340);
      c.restore();
    }
    c.globalCompositeOperation = 'source-over';
  }

  /** Ventanas, antorchas y faroles: se prenden de a una, de la brasa hacia afuera. */
  luces(t, e) {
    const { c } = this;
    for (const l of FAROS) {
      const prende = entre((e - l.demora) / 0.35);
      if (prende <= 0) continue;
      const fuerza = prende * (0.82 + 0.18 * Math.sin(t * l.ritmo + l.fase));
      c.globalCompositeOperation = 'lighter';
      this.brillo(c, l.x, l.y, l.tam * (5 + 5 * (1 - prende)), 0.55 * fuerza);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = `rgba(255,190,104,${fuerza})`;
      c.beginPath();
      if (l.tipo === 'ventana') c.rect(l.x - l.tam / 2, l.y - l.tam, l.tam, l.tam * 2);
      else if (l.tipo === 'farol') c.arc(l.x, l.y, l.tam * 0.45, 0, TAU);
      else { c.moveTo(l.x - 12, l.y + 17); c.lineTo(l.x - 12, l.y - 8); c.arc(l.x, l.y - 8, 12, Math.PI, 0); c.lineTo(l.x + 12, l.y + 17); }
      c.fill();
    }
  }

  fuego(t, dt, e, luz, pulso) {
    const { c } = this;
    const { x, y } = BRASA;
    c.globalCompositeOperation = 'lighter';
    this.brillo(c, x, y, 30 + 150 * mezcla(0.26, 1, luz) * pulso, 0.85);
    const alto = mezcla(60, 300, luz);
    for (const p of this.chispas) {
      p.vida = (p.vida + dt * p.v) % 1;
      if (p.orden > mezcla(0.2, 1, luz)) continue; // a oscuras apenas suelta alguna
      const sube = y - 6 - p.vida * alto * p.sube;
      const seVe = Math.sin(p.vida * Math.PI) * 0.9 * entre((sube - TECHO) / 50); // se apagan antes de llegar a la frase
      if (seVe <= 0) continue;
      c.fillStyle = `rgba(255,${Math.round(mezcla(235, 120, p.vida))},${Math.round(mezcla(190, 40, p.vida))},${seVe})`;
      c.beginPath();
      c.arc(x + p.x + p.d * p.vida + Math.sin(p.vida * 9 + p.fase) * 14 * p.vida, sube, p.r, 0, TAU);
      c.fill();
    }
    if (e > 0 && e < 1.8) for (const q of this.esquirlas) { // el estallido al encender
      const vida = e / q.dura;
      if (vida >= 1) continue;
      const d = q.v * (1 - Math.exp(-2.4 * e)) / 2.4;
      c.fillStyle = `rgba(255,${Math.round(mezcla(240, 130, vida))},${Math.round(mezcla(200, 50, vida))},${1 - vida})`;
      c.beginPath();
      c.arc(x + Math.cos(q.a) * d, y + Math.sin(q.a) * d + 90 * e * e, q.r, 0, TAU);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    // La brasa: hexágonos que giran uno contra otro, como en el juego.
    const tam = (mezcla(0.62, 1, luz) + 0.6 * entre(1 - e / 0.45) * (e > 0)) * pulso;
    for (const [r, color, giro] of HEXAGONOS) {
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos(i * TAU / 6 + t * giro) * r * tam, y + Math.sin(i * TAU / 6 + t * giro) * r * tam);
      c.fill();
    }
  }

  /** Hasta dónde llega la luz: al abrir, el título; enseguida se cierra a un pozo chico alrededor de la brasa; encendida, casi todo. */
  alcance(t, e) {
    if (t < 0) { const s = entre(1 + t / SUBE); return mezcla(mezcla(40, HALO, s * s * (3 - 2 * s)), LLENO, frena(e / 1.5)); }
    const v = entre((t - CIERRA[0]) / (CIERRA[1] - CIERRA[0]));
    return mezcla(mezcla(HALO, POZO, v * v * (3 - 2 * v)) * (1 + Math.sin(t * 2.3) * 0.05), LLENO, frena(e / 1.5));
  }

  /** Lo que la luz no alcanza queda negro. */
  tapar(t, e) {
    const { c, a, b } = this;
    const { x, y } = BRASA;
    if (e >= APAGA) return; // ya encendida, la sombra de los bordes la pone la hoja de estilo, que no cuesta nada
    const r = this.alcance(t, e);
    const oscuro = mezcla(0.985, 0, entre(e / APAGA));
    const g = c.createRadialGradient(x, y, r * 0.22, x, y, r);
    g.addColorStop(0, `rgba(${NEGRO},0)`);
    g.addColorStop(0.55, `rgba(${NEGRO},${oscuro * 0.5})`);
    g.addColorStop(1, `rgba(${NEGRO},${oscuro})`);
    c.fillStyle = g;
    c.fillRect(-a - MARGEN, -b, (a + MARGEN) * 2, b * 2);
  }

  /** A oscuras, el sol muerto apenas se adivina: un resplandor sin borde que asoma por atrás y lucha por pasar. Al encender lo reemplaza el aro de fuego. */
  asomar(t, e) {
    const { c } = this;
    const fuerza = entre((t - 1) / 5) * entre(1 - e / 0.8);
    if (fuerza <= 0) return;
    c.globalCompositeOperation = 'lighter';
    ASOMOS.forEach(([fuera, alfa, ritmo], i) => { // coronas borrosas que respiran cada una a su tiempo; corridas hacia abajo, donde está la brasa
      const [x, y] = [SOL.x + Math.sin(t * ritmo * 0.7 + i * 2) * 26, SOL.y + 22 + Math.cos(t * ritmo * 0.5 + i) * 14];
      const r = SOL.r * (fuera + Math.sin(t * ritmo + i * 2.1) * 0.12);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      const luz = alfa * fuerza * (0.75 + Math.sin(t * ritmo * 1.3 + i) * 0.25);
      for (const [donde, cuanto] of [[0.3, 0], [0.46, 0.35], [0.58, 1], [0.7, 0.55], [0.84, 0.16], [1, 0]]) g.addColorStop(donde, `rgba(206,96,44,${luz * cuanto})`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    });
    c.globalCompositeOperation = 'source-over';
  }

  /** Los ojos. A oscuras se van abriendo cada vez más cerca; la luz los cierra, y solo vuelven los del bosque. */
  mirar(t, dt, e) {
    const { c, W, H, u } = this;
    const onda = e * 1100; // hasta dónde llegó la luz
    const mouse = this.mouse && e > 0 && { x: (this.mouse.x - W / 2) / u + this.mira * CORRE.bosque, y: (this.mouse.y - H / 2) / u };
    for (const o of this.ojos) {
      let quiere = e < 0 ? t > o.entra : o.bosque && e > o.vuelve ? true : o.d > onda;
      if (mouse && Math.hypot(mouse.x - o.x, mouse.y - o.y) < 130) quiere = false; // le escapan a la luz del mouse
      o.abre += (quiere - o.abre) * Math.min(1, dt * (quiere ? 1.2 : 9));
      const abre = o.abre * entre(Math.sin(t * o.ritmo + o.fase) * 2.5 + 1.6);
      if (abre < 0.04) continue;
      const [ancho, alto] = [o.t * 4.5, o.t * 2.7 * abre]; // el párpado: se achican de alto
      c.drawImage(o.rojo ? this.ojo.rojo : this.ojo.ambar, o.x - ancho, o.y - alto, ancho * 2, alto * 2);
    }
  }

  /** El golpe de luz al encender y la luz del mouse. */
  estallar(e, luz) {
    const { c, a, b, W, H, u } = this;
    const { x, y } = BRASA;
    c.globalCompositeOperation = 'lighter';
    if (e > 0 && e < 1.3) {
      for (const [atraso, fuerza] of [[0, 0.55], [0.16, 0.25]]) {
        const v = (e - atraso) / 1.1;
        if (v <= 0 || v >= 1) continue;
        c.strokeStyle = `rgba(255,190,120,${fuerza * (1 - v)})`;
        c.lineWidth = 2 + 7 * (1 - v);
        c.beginPath(); c.arc(x, y, 1250 * frena(v), 0, TAU); c.stroke();
      }
      if (e < 0.5) { c.fillStyle = `rgba(255,170,90,${0.42 * (1 - e / 0.5)})`; c.fillRect(-a - MARGEN, -b, (a + MARGEN) * 2, b * 2); }
    }
    if (this.mouse && luz > 0.5) this.brillo(c, (this.mouse.x - W / 2) / u + this.mira * CORRE.fuerte, (this.mouse.y - H / 2) / u, 190, 0.22 * luz);
    c.globalCompositeOperation = 'source-over';
  }

  /** Lo que pasa por delante del título: ceniza que cae y pavesas grandes, fuera de foco. */
  adelante(t, dt, e, luz) {
    const { f, k, W, H, esc, a, b } = this;
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.clearRect(0, 0, f.canvas.width, f.canvas.height);
    f.setTransform(k * FLOJO, 0, 0, k * FLOJO, (W * esc / 2 - this.mira * CORRE.frente * k) * FLOJO, H * esc / 2 * FLOJO);
    const r = this.alcance(t, e);
    const ancho = a + 80;
    for (const z of this.cenizas) {
      z.y += dt * z.cae;
      z.x += dt * (z.viento + Math.sin(t * z.ritmo + z.fase) * 9);
      if (z.y > b + 6) z.y = -b - 6;
      if (z.x < -ancho) z.x += ancho * 2;
      const seVe = entre(1.25 - Math.hypot(z.x - BRASA.x, z.y - BRASA.y) / r); // a oscuras solo se ve la que pasa junto a la brasa
      if (seVe <= 0) continue;
      f.fillStyle = `rgba(208,210,220,${z.alfa * seVe})`;
      f.fillRect(z.x, z.y, z.r * 1.6, z.r * 1.6);
    }
    if (luz <= 0) return;
    f.globalCompositeOperation = 'lighter';
    for (const q of this.pavesas) {
      q.y -= dt * q.sube;
      q.x += dt * Math.sin(t * q.ritmo + q.fase) * 14;
      if (q.y < -b - q.r) q.y = b + q.r;
      this.brillo(f, q.x, q.y, q.r, q.alfa * luz);
    }
    f.globalCompositeOperation = 'source-over';
  }

  /** ¿Ese punto de la pantalla es la brasa? Con lugar de sobra para el dedo. */
  esBrasa(x, y) {
    const { W, H, u } = this;
    return Math.hypot(x - W / 2 - (BRASA.x - this.mira * CORRE.fuerte) * u, y - H / 2 - BRASA.y * u) < Math.max(56, 95 * u);
  }

  /** Dibuja el mundo encendido sin que pase el tiempo (se llama tapado de negro): así la placa ya tiene todo cuando se prende de verdad. */
  ensayar(t) {
    for (const e of [0.3, 1, 3]) this.dibujar(t, 0, e);
  }

  /** Devuelve la memoria de los dibujos: ya no hacen falta. */
  soltar() {
    for (const l of this.lienzos) l.width = l.height = 0;
    for (const cual of ['cielo', 'lejos', 'fuerte', 'bosque', 'disco', 'rayos', 'niebla', 'punto', 'ojo', 'frias']) this[cual] = null;
  }
}
