// Casi todo se fabrica en el momento; los golpes, los pasos y los hierros son grabaciones (grabados.js).
import { CONSTRUCCIONES, ENEMIGOS } from '../datos.js';
import { atributos } from '../reglas/atributos.js';
import { apuroDeVida, atributosHeroe } from '../reglas/heroe.js';
import { biomaEn } from '../reglas/mundo.js';
import { grabado, prepararGrabados } from './grabados.js';
import { claveDe } from './personajes.js';

let ctx;
let salida;
let activo = leer() !== 'no';
let nivel = 1; // qué tan fuerte sale lo que se está fabricando, según a qué distancia pasó
let lado = 0; // de qué parlante: -1 izquierda, 1 derecha
let voces = 0;
const VOCES_MAX = 22; // más que esto a la vez es ruido, y pesa
const VOCES_LENTO = 7; // y cuando el juego viene lento, menos: si no, el audio se atrasa y se amontona
const CUADRO_LENTO = 34; // milisegundos entre un cuadro y otro
const AIRE = 0.02; // todo se anota apenas más adelante: lo que se anota «ya» llega tarde, arranca por la mitad y se oye como un chasquido
let cuadroAnterior = 0;
const ultimo = {}; // cuándo sonó por última vez cada uno

function leer() {
  try { return localStorage.getItem(claveDe('sonido')); } catch { return null; }
}

export const sonidoActivo = () => activo;
/** Por dónde va el reloj del sonido, o null si no está sonando. */
export const relojDelSonido = () => (ctx?.state === 'running' ? ctx.currentTime : null);
export function alternarSonido() {
  activo = !activo;
  try { localStorage.setItem(claveDe('sonido'), activo ? 'si' : 'no'); } catch { /* sin permiso para recordar: vale solo por ahora */ }
}

/** El equipo de sonido, compartido con la música. Se crea recién cuando hace falta. */
export function audio() {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 0.09 }); // casi una décima de reserva: si el juego se atrasa un momento, el sonido no se corta
    salida = ctx.createGain();
    salida.gain.value = 0.75; // los ruidos van por delante de la música
    salida.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    prepararGrabados();
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  return ctx;
}

/** Lo que necesita quien fabrica sonidos que no paran (paisaje.js). */
export const taller = () => ({ ctx: audio(), salida, ruido: ruido() });

function preparar() {
  if (activo) audio();
  return activo;
}

// Con la pestaña oculta no suena nada.
document.addEventListener('visibilitychange', () => ctx && (document.hidden ? ctx.suspend() : ctx.resume()));

function volumen(cuando, dura, fuerza) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, cuando);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, fuerza * nivel), cuando + Math.min(0.03, dura / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, cuando + dura);
  if (lado) {
    const p = ctx.createStereoPanner();
    p.pan.value = lado;
    g.connect(p).connect(salida);
  } else g.connect(salida);
  return g;
}

function tocar(fuente, t, dura) {
  voces++;
  fuente.onended = () => voces--;
  fuente.start(t);
  fuente.stop(t + dura);
}

function nota(desde, hasta, dura, { onda = 'triangle', fuerza = 0.3, espera = 0 } = {}) {
  if (voces > VOCES_MAX) return;
  const t = ctx.currentTime + AIRE + espera;
  const o = ctx.createOscillator();
  o.type = onda;
  o.frequency.setValueAtTime(desde, t);
  o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  o.connect(volumen(t, dura, fuerza));
  tocar(o, t, dura);
}

/** Suelta una grabación, cada vez apenas distinta. Devuelve si pudo: si no, quien llama fabrica el sonido. */
function grabacion(nombre, fuerza = 1, espera = 0) {
  const buffer = grabado(nombre);
  if (!buffer) return false;
  if (voces > VOCES_MAX) return true;
  const fuente = new AudioBufferSourceNode(ctx, { buffer, playbackRate: alAzar(0.94, 1.06) });
  fuente.connect(new GainNode(ctx, { gain: fuerza * nivel })).connect(new StereoPannerNode(ctx, { pan: lado })).connect(salida);
  voces++;
  fuente.onended = () => voces--;
  fuente.start(ctx.currentTime + AIRE + espera);
  return true;
}

let siseo; // dos segundos de ruido, siempre el mismo: cada soplido usa un pedazo al azar
function ruido() {
  if (siseo) return siseo;
  siseo = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = siseo.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return siseo;
}

/** Aire, golpes, chispas: ruido por un filtro que se mueve. `paso`: lowpass, o bandpass para silbidos y susurros. */
function soplido(dura, desde, hasta, fuerza, { espera = 0, paso = 'lowpass', q = 1 } = {}) {
  if (voces > VOCES_MAX) return;
  const t = ctx.currentTime + AIRE + espera;
  const fuente = ctx.createBufferSource();
  fuente.buffer = ruido();
  fuente.loop = true;
  fuente.loopStart = Math.random();
  const filtro = ctx.createBiquadFilter();
  filtro.type = paso;
  filtro.Q.value = q;
  filtro.frequency.setValueAtTime(desde, t);
  filtro.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  fuente.connect(filtro).connect(volumen(t, dura, fuerza));
  tocar(fuente, t, dura);
}

/** Garganta: una voz ronca. `boca` es el tono de la boca (más alto, más chico el bicho); `ronca`, cuántas veces por segundo raspa. */
function garganta(desde, hasta, dura, { boca = 500, ronca = 28, fuerza = 0.4, espera = 0 } = {}) {
  if (voces > VOCES_MAX) return;
  const t = ctx.currentTime + AIRE + espera;
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(desde, t);
  o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  const raspa = ctx.createOscillator();
  raspa.type = 'square';
  raspa.frequency.setValueAtTime(ronca, t);
  raspa.frequency.linearRampToValueAtTime(ronca * 0.6, t + dura);
  const corte = ctx.createGain();
  corte.gain.value = 0.55;
  const cuanto = ctx.createGain();
  cuanto.gain.value = 0.45;
  raspa.connect(cuanto).connect(corte.gain);
  const b = ctx.createBiquadFilter();
  b.type = 'bandpass';
  b.Q.value = 3;
  b.frequency.setValueAtTime(boca * 1.5, t);
  b.frequency.exponentialRampToValueAtTime(boca * 0.6, t + dura);
  o.connect(corte).connect(b).connect(volumen(t, dura, fuerza * 1.8));
  tocar(raspa, t, dura);
  tocar(o, t, dura);
}

const alAzar = (a, b) => a + Math.random() * (b - a);
const golpe = (hz, fuerza = 0.5, espera = 0) => nota(hz, hz * 0.4, 0.22, { onda: 'sine', fuerza, espera });
/** Campanazo sucio: parciales que no afinan entre sí. */
const metal = (hz, dura, fuerza, espera = 0) => [1, 2.76, 5.4].forEach((k, i) => nota(hz * k, hz * k * 0.985, dura / (i + 1), { onda: 'sine', fuerza: fuerza / (i + 1), espera }));
/** Notas menores, una atrás de otra. Los premios también inquietan. */
const acorde = (notas, dura, fuerza, cada) => notas.forEach((f, i) => nota(f, f * 0.99, dura, { fuerza, espera: i * cada }));

const SONIDOS = {
  // Construir y manejar
  farol() { soplido(0.7, 300, 3000, 0.3); golpe(80, 0.35); acorde([220, 330], 0.8, 0.2, 0.12); },
  // Terminó una obra: un último martillazo y la madera que se acomoda.
  obraLista() { if (grabacion('construir', 0.7)) return; golpe(120, 0.35); soplido(0.06, 1600, 400, 0.4); soplido(0.14, 700, 160, 0.25, { espera: 0.09 }); },
  obra() { if (grabacion('construir')) return; golpe(95, 0.5); soplido(0.09, 1200, 200, 0.5); soplido(0.07, 900, 200, 0.35, { espera: 0.11 }); },
  tocar() { if (grabacion('boton')) return; golpe(140, 0.16); soplido(0.03, 2500, 700, 0.12); },
  elegir() { if (grabacion('boton')) return; nota(180, 150, 0.09, { fuerza: 0.14 }); soplido(0.04, 1800, 600, 0.1); },
  error() { nota(92, 78, 0.24, { onda: 'square', fuerza: 0.1 }); nota(98, 82, 0.24, { onda: 'square', fuerza: 0.08 }); },
  vender() { soplido(0.35, 1500, 120, 0.45); [0, 0.07, 0.16].forEach((e) => metal(alAzar(900, 1400), 0.12, 0.05, e)); },
  reparar() { [0, 0.16, 0.32].forEach((e) => { metal(alAzar(480, 560), 0.16, 0.12, e); golpe(120, 0.2, e); }); },
  mejorar() { metal(165, 0.9, 0.2); nota(110, 220, 0.5, { onda: 'sawtooth', fuerza: 0.09 }); },
  equipar() { if (grabacion('equipar', 3)) return; soplido(0.12, 3500, 900, 0.2, { paso: 'bandpass', q: 3 }); metal(620, 0.3, 0.07, 0.05); },
  comprar() { golpe(70, 0.5); metal(147, 1.6, 0.22); acorde([294, 349, 440], 1.2, 0.09, 0.1); },
  mutar() { garganta(60, 150, 0.9, { boca: 700, ronca: 18, fuerza: 0.4 }); soplido(0.9, 200, 3500, 0.3); metal(110, 2, 0.25, 0.75); },
  nivel() { acorde([220, 262], 0.35, 0.13, 0.12); },

  // Lo que les pasa a tus cosas
  golpe() { golpe(alAzar(85, 120), 0.32); soplido(0.08, alAzar(700, 1300), 150, 0.3); },
  golpeMuro() { if (!grabacion('golpeMuro', 0.7)) SONIDOS.golpe(); },
  golpeEscudo() { metal(alAzar(700, 820), 0.14, 0.09); },
  golpeNucleo() { golpe(48, 0.9); metal(98, 0.8, 0.18); soplido(0.2, 500, 60, 0.5); },
  destruida() { if (grabacion('caeMuro')) return; soplido(0.5, 900, 60, 0.7); golpe(58, 0.6); [0.12, 0.22, 0.38].forEach((e) => soplido(0.07, alAzar(1200, 2400), 300, 0.25, { espera: e })); },
  renace() { SONIDOS.golpeNucleo(); soplido(2, 100, 3500, 0.5); acorde([110, 165, 220, 262], 2.4, 0.18, 0.15); },
  comboHielo() { [0, 0.04, 0.09, 0.15].forEach((e) => metal(alAzar(1500, 2600), 0.22, 0.09, e)); soplido(0.18, 5200, 1400, 0.35); golpe(90, 0.4); },
  comboArde() { soplido(0.45, 300, 2600, 0.45); golpe(70, 0.3); },
  'rara-luz'() { soplido(0.7, 400, 4200, 0.4); golpe(80, 0.3); },
  'rara-temblor'() { golpe(48, 0.45); soplido(0.25, 400, 60, 0.3); },
  'rara-espanto'() { soplido(0.35, 1800, 300, 0.25); },
  explosion() { soplido(0.5, 1400, 45, 0.8); golpe(62, 0.7); },



  // Criaturas
  muerteComun() { garganta(alAzar(120, 160), 62, 0.38, { boca: 620, fuerza: 0.3 }); soplido(0.12, 700, 120, 0.2, { espera: 0.2 }); },
  muerteRapido() { garganta(alAzar(420, 540), 190, 0.2, { boca: 1700, ronca: 45, fuerza: 0.22 }); },
  muerteBlindado() { metal(alAzar(150, 190), 0.4, 0.16); garganta(82, 44, 0.5, { boca: 340, ronca: 20, fuerza: 0.4 }); },
  muerteExplosivo() { [0, 0.06, 0.13].forEach((e) => nota(alAzar(180, 330), alAzar(400, 620), 0.07, { onda: 'sine', fuerza: 0.16, espera: e })); soplido(0.25, 900, 90, 0.35); },
  muerteJefe() { garganta(95, 28, 2.4, { boca: 420, ronca: 14, fuerza: 0.9 }); golpe(40, 0.9, 1.3); soplido(1.4, 600, 40, 0.6, { espera: 1.2 }); },
  muerteMurcielago() { nota(alAzar(1500, 1900), 700, 0.14, { onda: 'square', fuerza: 0.05 }); soplido(0.2, 900, 300, 0.2, { paso: 'bandpass', q: 1.5 }); },
  muerteAvispon() { nota(210, 60, 0.35, { onda: 'sawtooth', fuerza: 0.16 }); soplido(0.12, 1600, 300, 0.25); },
  muerteGargola() { [0, 0.07, 0.17, 0.3].forEach((e) => { golpe(alAzar(70, 130), 0.4, e); soplido(0.08, alAzar(900, 1800), 200, 0.3, { espera: e }); }); },
  muerteCria() { garganta(alAzar(300, 350), 110, 0.45, { boca: 1100, ronca: 34, fuerza: 0.32 }); soplido(0.3, 1200, 200, 0.22, { espera: 0.2 }); },
  fuegoChoca() { soplido(0.22, 1300, 160, 0.3); golpe(80, 0.18); },
  'peligro-veneno'() { soplido(0.3, 700, 180, 0.4, { paso: 'bandpass', q: 2 }); golpe(95, 0.25); },
  'peligro-rayo'() { soplido(0.09, 5200, 900, 0.55); soplido(0.7, 420, 50, 0.6, { espera: 0.05 }); golpe(48, 0.6, 0.04); },
  nubeCarga() { soplido(0.9, 90, 520, 0.3, { paso: 'bandpass', q: 1.2 }); },
  pisaCharco() { soplido(0.35, 1800, 400, 0.25, { paso: 'bandpass', q: 1.5 }); },
  muerteEspectro() { nota(620, 140, 0.9, { onda: 'sine', fuerza: 0.14 }); nota(640, 150, 0.9, { onda: 'sine', fuerza: 0.1 }); soplido(0.9, 2600, 300, 0.2, { paso: 'bandpass', q: 4 }); },
  muerteGuiverno() { garganta(260, 55, 1.5, { boca: 900, ronca: 24, fuerza: 0.7 }); soplido(1, 900, 60, 0.4, { espera: 0.5 }); golpe(48, 0.7, 1.1); },
  cielo() { [0, 0.22, 0.44].forEach((e) => soplido(0.2, 250, 900, 0.32, { paso: 'bandpass', q: 1.2, espera: e })); garganta(420, 230, 0.6, { boca: 1300, ronca: 38, fuerza: 0.28, espera: 0.3 }); },
  dardo() { soplido(0.16, 3800, 900, 0.22, { paso: 'bandpass', q: 3 }); nota(260, 130, 0.12, { onda: 'sawtooth', fuerza: 0.06 }); },
  avisa() { garganta(170, 320, 0.55, { boca: 900, ronca: 32, fuerza: 0.4 }); },
  esfuma() { soplido(0.4, 700, 3600, 0.2, { paso: 'bandpass', q: 5 }); },
  emboscada() { garganta(64, 40, 1.1, { boca: 420, ronca: 19, fuerza: 0.5 }); garganta(alAzar(90, 120), 60, 0.7, { boca: 620, fuerza: 0.3, espera: 0.4 }); },
  suelto() { garganta(70, 105, 0.7, { boca: 380, ronca: 22, fuerza: 0.25 }); },
  despertar() { garganta(70, 38, 1.5, { boca: 360, ronca: 17, fuerza: 0.65 }); nota(95, 42, 1.3, { onda: 'sawtooth', fuerza: 0.22 }); nota(101, 47, 1.3, { onda: 'sawtooth', fuerza: 0.18 }); },
  regreso() { [0, 0.35, 0.6].forEach((e, i) => garganta(90 - i * 14, 50, 0.7, { boca: 420, fuerza: 0.2, espera: e })); soplido(1.6, 900, 150, 0.2); },
  gruniido() { garganta(alAzar(55, 85), alAzar(38, 60), alAzar(0.5, 1.1), { boca: alAzar(280, 480), ronca: alAzar(16, 26), fuerza: 0.4 }); },

  // El héroe
  // El arco: la cuerda que salta, la flecha que silba, y enseguida la madera que cruje al tensar la que sigue.
  flecha() {
    golpe(alAzar(84, 98), 0.8); // el latigazo: seco y grave, es lo que le da peso
    soplido(0.035, 2800, 900, 0.5); // el chasquido de la cuerda contra la madera
    nota(alAzar(170, 190), 72, 0.2, { onda: 'triangle', fuerza: 0.4 });
    soplido(0.26, 1400, 5200, 0.24, { paso: 'bandpass', q: 2 });
    for (let i = 0; i < 3; i++) soplido(0.05, alAzar(380, 520), alAzar(300, 420), 0.1, { paso: 'bandpass', q: 6, espera: 0.3 + i * 0.09 + alAzar(0, 0.03) });
  },
  flechaDa() { SONIDOS.flecha(); if (!grabacion('flecha', 1, 0.09)) { golpe(alAzar(95, 125), 0.95, 0.09); soplido(0.1, 2000, 220, 0.7, { espera: 0.09 }); } chillido(0.14); },
  // El bastón: aire que se enciende y sale. Nada de campanitas: es un soplo con brasa adentro.
  // La chispa del mago: cada arma suena a lo suyo, y al pegar se le suma el rayo que toca.
  'chispa-baston'() { if (!grabacion('arma-baston', 0.6)) SONIDOS.chispa(); },
  'chispa-vara'() { if (!grabacion('arma-vara', 0.45)) SONIDOS.chispa(); },
  'chispa-cetro'() { if (!grabacion('arma-cetro', 0.7)) SONIDOS.chispa(); },
  chispa() { soplido(0.2, 420, 2600, 0.2, { paso: 'bandpass', q: 1.8 }); soplido(0.06, 3200, 1200, 0.1, { espera: 0.1 }); },
  chispaDa() { SONIDOS.chispa(); soplido(0.18, 2400, 160, 0.5, { espera: 0.1 }); golpe(alAzar(95, 125), 0.5, 0.1); for (let i = 0; i < 3; i++) soplido(0.03, alAzar(1800, 3000), 900, 0.14, { espera: 0.14 + i * 0.05 }); chillido(0.16); },
  // Paró el golpe entero: el escudo lo devuelve seco, con más metal.
  parado() { if (grabacion('escudo', 1.2)) return; golpe(alAzar(100, 125), 0.8); metal(alAzar(190, 240), 0.5, 0.26); soplido(0.1, 3200, 500, 0.5); },
  mazazo() { soplido(0.2, 500, 1500, 0.22, { paso: 'bandpass', q: 1.5 }); },
  mazazoDa() { SONIDOS.mazazo(); golpe(alAzar(50, 64), 1, 0.08); soplido(0.22, 1000, 70, 0.75, { espera: 0.08 }); metal(alAzar(120, 150), 0.25, 0.1, 0.08); chillido(0.16); },
  espada() { soplido(0.12, 5200, 1200, 0.18, { paso: 'bandpass', q: 2.5 }); },
  // Los guerreros del cuartel: todo aire y golpes sordos, sin notas, que son muchos y pegan seguido.
  tajoGuerrero() { soplido(0.1, 4600, 1300, 0.1, { paso: 'bandpass', q: 2.2 }); soplido(0.08, 1600, 300, 0.22, { espera: 0.05 }); },
  golpeGuerrero() { if (grabacion('espada', 0.35)) return; soplido(0.07, 2400, 500, 0.3); golpe(alAzar(120, 150), 0.3, 0.01); },
  guerreroCae() { garganta(alAzar(120, 150), 70, 0.28, { boca: 600, ronca: 24, fuerza: 0.35 }); soplido(0.25, 900, 120, 0.4, { espera: 0.08 }); },
  recluta() { soplido(0.16, 500, 1700, 0.16); soplido(0.06, 3000, 900, 0.2, { espera: 0.16 }); },
  pareja() { soplido(0.3, 700, 4200, 0.3, { paso: 'bandpass', q: 1.6 }); golpe(96, 0.4, 0.04); },
  espadaDa() { if (!grabacion('espada')) { SONIDOS.espada(); metal(alAzar(520, 700), 0.12, 0.07, 0.04); soplido(0.12, 2600, 250, 0.6, { espera: 0.05 }); golpe(alAzar(85, 110), 0.75, 0.05); } chillido(0.12); },
  escudo() { if (grabacion('escudo')) return; golpe(alAzar(80, 100), 0.95); metal(alAzar(260, 340), 0.3, 0.2); soplido(0.14, 1500, 200, 0.55); },
  salto() { soplido(0.16, 400, 1300, 0.18, { paso: 'bandpass', q: 1.5 }); golpe(alAzar(70, 85), 0.3, 0.42); soplido(0.07, 1100, 250, 0.2, { espera: 0.42 }); },
  // Cada suelo suena distinto bajo las botas.
  paso(zona) {
    if (!grabacion(BOTAS[zona] ?? (PISADAS[zona] ? '' : 'pasto'), 0.6)) (PISADAS[zona] ?? PISADAS.pradera)();
  },
  aletazo() { soplido(0.28, 260, 900, 0.3, { paso: 'bandpass', q: 1.2 }); },
  volar() { soplido(1.3, 150, 2600, 0.45); acorde([147, 220, 294, 349], 1.6, 0.16, 0.14); },
  cansado() { soplido(0.5, 900, 300, 0.3, { paso: 'bandpass', q: 2 }); soplido(0.6, 500, 250, 0.25, { paso: 'bandpass', q: 2, espera: 0.55 }); },
  aterrizar() { soplido(0.5, 1400, 120, 0.3); golpe(60, 0.5, 0.25); },
  latido() { [0, 0.95, 1.9].forEach((e) => { golpe(64, 0.7, e); golpe(52, 0.5, e + 0.24); }); },
  respira() { soplido(0.7, 500, 1100, 0.13, { paso: 'bandpass', q: 2 }); soplido(0.9, 900, 350, 0.11, { paso: 'bandpass', q: 2, espera: 0.85 }); },
  nivelHeroe() { golpe(73, 0.5); acorde([294, 349, 440], 0.7, 0.13, 0.1); },
  // Le pegan: el mordisco del que pega, el golpe en el cuerpo y el quejido de él.
  golpeHeroe() { garganta(alAzar(100, 140), 62, 0.2, { boca: 520, ronca: 30, fuerza: 0.5 }); golpe(alAzar(52, 62), 0.95, 0.05); soplido(0.2, 1300, 110, 0.65, { espera: 0.05 }); garganta(alAzar(170, 200), 120, 0.22, { boca: 780, ronca: 34, fuerza: 0.38, espera: 0.16 }); },
  // Cae, vuelve o queda libre: siempre con un trueno encima, para que se sienta.
  heroeCae() { relampago(0); golpe(38, 1); nota(196, 60, 1.6, { onda: 'sawtooth', fuerza: 0.25 }); golpe(50, 0.9); golpe(44, 0.7, 0.55); golpe(40, 0.4, 1.2); },
  heroeRenace() { golpe(46, 0.9); soplido(0.9, 200, 3200, 0.4); if (!grabacion('poder-amanecer', 1, 0.12)) acorde([147, 220, 294], 1, 0.15, 0.13); },
  // El campo de fuerza: un golpe sordo contra algo que cede. Al romperse, además, se desarma.
  campoGolpe() { golpe(alAzar(88, 104), 0.45); soplido(0.16, 1500, 240, 0.4, { paso: 'bandpass', q: 1.2 }); },
  campoRoto() { SONIDOS.campoGolpe(); golpe(52, 0.7, 0.04); for (let i = 0; i < 5; i++) soplido(0.05, alAzar(2200, 4200), 1200, 0.16, { espera: 0.05 + i * 0.045, paso: 'bandpass', q: 2 }); },
  campoVuelve() { soplido(0.45, 260, 1500, 0.22); golpe(74, 0.25, 0.3); },
  golpeCargado() { golpe(56, 0.85, 0.03); soplido(0.35, 3200, 140, 0.6, { espera: 0.03 }); },
  heroeVuelve() { relampago(0.05); golpe(46, 0.9, 0.05); soplido(1, 200, 2400, 0.3); acorde([147, 220, 294], 1, 0.15, 0.13); },
  heroeLibre() { relampago(0.1); golpe(46, 0.9, 0.1); metal(330, 0.5, 0.2); soplido(0.2, 3000, 300, 0.35); acorde([196, 294, 349, 440], 1.1, 0.16, 0.14); },
  botin() { [0, 0.06].forEach((e) => metal(alAzar(520, 760), 0.2, 0.07, e)); golpe(90, 0.22); },
  alas() { soplido(1.6, 300, 2600, 0.35, { paso: 'bandpass', q: 1.5 }); acorde([147, 220, 277, 370], 1.8, 0.14, 0.16); },
  alasTomadas() { SONIDOS.volar(); golpe(55, 0.7); metal(147, 1.8, 0.2, 0.2); },
  alasPerdidas() { soplido(1.4, 2600, 100, 0.4); nota(294, 98, 1.6, { fuerza: 0.2 }); },
  bolsa() { [0, 0.05, 0.11].forEach((e) => metal(alAzar(700, 1100), 0.16, 0.06, e)); golpe(110, 0.2); },
  pideMascota() { [330, 294, 392].forEach((f, i) => nota(f, f * 0.94, 0.8, { fuerza: 0.13, espera: i * 0.25 })); },
  mascotaLibre() { acorde([392, 466, 587, 784], 0.6, 0.13, 0.09); },
  animo() { nota(220, 587, 0.4, { fuerza: 0.18 }); golpe(80, 0.4); },
  poderNuevo() { acorde([196, 294, 466], 1.1, 0.16, 0.15); },

  // El mundo
  hallazgo() { golpe(73, 0.4); acorde([294, 349, 466, 587], 0.8, 0.13, 0.1); },
  // Una hoja que se da vuelta: solo aire.
  pagina() { soplido(0.2, 900, 2600, 0.18); soplido(0.12, 2400, 700, 0.12, { espera: 0.16 }); },
  mision() { golpe(65, 0.4); acorde([220, 330, 349], 0.9, 0.15, 0.16); },
  // El Núcleo junta una carga: toma aire, estalla grave y queda crepitando. Todo ruido, sin notas.
  nucleoFuerte() { soplido(0.85, 90, 1500, 0.5); soplido(2.6, 2400, 90, 0.75, { espera: 0.8 }); golpe(40, 0.9, 0.8); [1.1, 1.35, 1.7, 2, 2.4, 2.9].forEach((e) => soplido(0.05, alAzar(2500, 5200), 900, 0.22, { espera: e, paso: 'bandpass', q: 2 })); },
  /** Misión cumplida: un golpe hondo, el fuego que sube y un acorde mayor, que en este juego casi no se oye. */
  hito() { golpe(52, 0.8); soplido(1.5, 200, 2600, 0.35); acorde([196, 247, 294, 392], 2.3, 0.14, 0.15); },
  // El portal se traga el mundo: aire que sube y sube, golpes hondos cada vez más juntos, el túnel, y de golpe nada. En el silencio, dos latidos; al abrir los ojos, una bocanada.
  cruce() { soplido(2.6, 60, 1700, 0.5); [0, 0.8, 1.4, 1.85, 2.2].forEach((e) => golpe(38, 0.6, e)); soplido(3, 2600, 240, 0.6, { espera: 2.2 }); soplido(2.8, 300, 2400, 0.22, { espera: 2.3, paso: 'bandpass', q: 2 }); golpe(30, 1, 5); [5.55, 5.8].forEach((e) => golpe(44, 0.55, e)); soplido(1.6, 160, 1300, 0.3, { espera: 6 }); },
  cruceCorto() { soplido(1.3, 70, 1800, 0.45); [0, 0.5, 0.85].forEach((e) => golpe(40, 0.5, e)); soplido(1.4, 2400, 200, 0.5, { espera: 1.1 }); golpe(32, 0.8, 2.5); soplido(0.9, 160, 1200, 0.25, { espera: 2.9 }); },
  prende() { golpe(42, 0.8); soplido(1.9, 110, 1900, 0.5); soplido(1.6, 1500, 120, 0.4, { espera: 1.2 }); for (let i = 0; i < 11; i++) soplido(0.04, alAzar(1500, 3400), 700, 0.16, { espera: 0.3 + i * alAzar(0.12, 0.22) }); },
  apaga() { soplido(1.1, 1700, 90, 0.5); golpe(50, 0.45); for (let i = 0; i < 6; i++) soplido(0.04, alAzar(1500, 3000), 700, 0.14, { espera: i * alAzar(0.1, 0.18) }); },
  hoguera() { soplido(2.2, 150, 2800, 0.5); golpe(45, 0.9); acorde([110, 165, 220, 262, 330], 2.4, 0.18, 0.13); },
  impactoMeteoro() { golpe(34, 1); golpe(52, 0.8, 0.06); soplido(1.6, 1800, 35, 1); [0.25, 0.4, 0.62, 0.85].forEach((t) => soplido(0.12, alAzar(700, 1800), 160, 0.35, { espera: t })); soplido(6, 500, 160, 0.16, { espera: 0.8 }); },
  ruido() { soplido(1.4, 160, 500, 0.3); golpe(46, 0.4, 0.9); },
  meteorito() { nota(1500, 160, 1, { onda: 'sine', fuerza: 0.12 }); soplido(1, 3500, 500, 0.25, { paso: 'bandpass', q: 2 }); soplido(0.9, 900, 40, 0.8, { espera: 0.95 }); golpe(42, 0.9, 0.95); },
  agotada() { soplido(0.6, 600, 80, 0.4); nota(147, 98, 0.7, { fuerza: 0.15 }); },
  noche() { metal(73, 3, 0.35); nota(147, 98, 1.6, { fuerza: 0.3 }); SONIDOS.aullido(); },
  dia() { acorde([196, 294, 392], 1.4, 0.11, 0.2); },
  oleadaPiedra() { SONIDOS.despertar(); [0, 1.1, 2.2].forEach((e) => { nota(62, 55, 1, { onda: 'sawtooth', fuerza: 0.35, espera: e }); nota(92.5, 82, 1, { onda: 'sawtooth', fuerza: 0.2, espera: e }); }); },
  tandaPiedra() { nota(73, 49, 1.8, { onda: 'sawtooth', fuerza: 0.3 }); nota(73, 49, 1.4, { onda: 'sawtooth', fuerza: 0.25, espera: 0.7 }); garganta(80, 40, 1.6, { boca: 400, ronca: 16, fuerza: 0.5, espera: 0.5 }); },
  mareaAviso() { SONIDOS.piedraAviso(); [0.6, 1.3, 1.9, 2.4].forEach((e) => garganta(alAzar(44, 60), 34, 1.4, { boca: 300, ronca: 12, fuerza: 0.5, espera: e })); },
  hordaNucleo() { SONIDOS.oleadaPiedra(); },
  provocada() { SONIDOS.despertar(); },
  mareaSale() { SONIDOS.oleadaPiedra(); [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75].forEach((e) => golpe(alAzar(40, 54), 0.7, e)); },
  hordaAviso() { SONIDOS.mareaAviso(); },
  hordaSale() { SONIDOS.mareaSale(); },
  oleadaVencida() { SONIDOS.hoguera(); },
  hordaVencida() { SONIDOS.hoguera(); },
  piedraAviso() { SONIDOS.despertar(); metal(61, 2.5, 0.35); },
  piedraRota() { soplido(1.2, 1800, 60, 0.7); nota(180, 45, 1, { fuerza: 0.4 }); [0.1, 0.25, 0.45].forEach((e) => metal(alAzar(300, 800), 0.3, 0.1, e)); },
  portal() { soplido(2.2, 150, 2400, 0.4); [147, 220, 277, 415].forEach((f, i) => nota(f, f * 1.02, 2.4, { fuerza: 0.16, espera: i * 0.2 })); },
  portalCruzado() { soplido(1.4, 3000, 200, 0.5); nota(880, 110, 1.6, { fuerza: 0.22 }); },
  viaje() { soplido(0.4, 400, 4000, 0.35); nota(220, 880, 0.35, { fuerza: 0.14 }); },
  lagrima() { acorde([587, 698, 880, 1109], 1.3, 0.14, 0.14); golpe(55, 0.5); },
  // Un aliento que se suelta y un golpe hondo; al usarla, el aire que entra de golpe.
  esencia() { soplido(1.3, 500, 2600, 0.4, { paso: 'bandpass', q: 2.5 }); soplido(0.7, 1500, 300, 0.2, { espera: 0.5 }); golpe(62, 0.45); },
  esenciaUsada() { soplido(0.7, 200, 3200, 0.55); golpe(44, 0.9, 0.25); soplido(1.5, 1800, 120, 0.4, { espera: 0.3 }); },
  llamaCae() { SONIDOS.hoguera(); },
  esenciaTermina() { soplido(1, 900, 120, 0.25); },
  rayoEsencia() { soplido(0.18, 6000, 900, 0.4, { paso: 'highpass' }); golpe(70, 0.5); soplido(0.7, 700, 70, 0.3); },
  cofre() { soplido(0.5, 300, 900, 0.25, { paso: 'bandpass', q: 6 }); SONIDOS.hallazgo(); },
  guardia() { SONIDOS.despertar(); },

  // La cueva y el dragón
  cueva() { garganta(48, 30, 2.4, { boca: 240, ronca: 9, fuerza: 0.6 }); soplido(2, 300, 60, 0.35); },
  entraCueva() { soplido(1.6, 900, 70, 0.5); golpe(46, 0.7); [0.5, 0.95, 1.3].forEach((e) => nota(alAzar(900, 1300), alAzar(500, 700), 0.12, { onda: 'sine', fuerza: 0.06, espera: e })); },
  saleCueva() { soplido(1.4, 90, 1800, 0.4); acorde([147, 220, 294], 1, 0.12, 0.14); },
  faltanChispas() { soplido(0.9, 1600, 90, 0.4); nota(147, 87, 0.9, { fuerza: 0.18 }); },
  cofreMagico() { SONIDOS.cofre(); acorde([587, 740, 880, 1175, 1480], 1.2, 0.1, 0.09); },
  puerta() { if (grabacion('porton')) soplido(2.4, 200, 1800, 0.25); else { soplido(2.4, 200, 1800, 0.55); golpe(42, 0.9); metal(82, 2.4, 0.25, 0.3); } acorde([110, 165, 220], 1.8, 0.14, 0.2); },
  fogon() { soplido(1.1, 200, 2200, 0.4); acorde([196, 294, 392], 1.1, 0.13, 0.13); },
  // La cárcel: bronce viejo que chirría, el rayo que calza en su lugar, tela que se corta y fierros que se cierran
  espejos() { metal(98, 1.6, 0.16); soplido(1.4, 300, 1500, 0.25); },
  espejoGira() { [0, 0.28, 0.6].forEach((e) => aire(0.24, alAzar(500, 700), alAzar(900, 1200), 0.35, e, 9)); garganta(60, 44, 1.2, { boca: 300, ronca: 14, fuerza: 0.35, espera: 0.5 }); },
  espejoPuesto() { golpe(90, 0.5); metal(196, 1.1, 0.16); acorde([196, 294, 392, 494], 1.4, 0.12, 0.09); soplido(0.9, 400, 2600, 0.25); },
  espejoRoto() { golpe(70, 0.6); chispas(9, 0, 0.05, 0.3); metal(150, 0.6, 0.14); },
  rayoLlega() { soplido(1.8, 200, 3000, 0.45); acorde([147, 220, 294, 370, 440], 2, 0.14, 0.13); },
  // La Llavera: llaves viejas que se entrechocan. La mano: algo enorme que se arrastra y aprieta.
  llavera() { for (let i = 0; i < 6; i++) aire(0.05, alAzar(2600, 4200), alAzar(1800, 2600), 0.22, i * alAzar(0.09, 0.15), 7); garganta(190, 150, 0.8, { boca: 700, ronca: 12, fuerza: 0.22, espera: 0.5 }); },
  llaveraSusto() { SONIDOS.despertar(); aire(0.4, 1400, 500, 0.3, 0.1, 4); },
  llaveraLlega() { for (let i = 0; i < 5; i++) aire(0.05, alAzar(2600, 4200), 2000, 0.22, i * 0.1, 7); golpe(88, 0.6, 0.55); metal(130, 0.9, 0.18, 0.55); soplido(1.1, 300, 2000, 0.3, { espera: 0.7 }); acorde([196, 294, 392], 1.3, 0.12, 0.14); },
  mano() { golpe(30, 1); garganta(38, 22, 3.4, { boca: 170, ronca: 6, fuerza: 1 }); soplido(3, 240, 50, 0.6); },
  manoCierra() { garganta(52, 30, 1.1, { boca: 230, ronca: 9, fuerza: 0.7 }); soplido(1, 200, 900, 0.3); },
  manoGolpe() { golpe(34, 1); golpe(50, 0.7, 0.05); soplido(0.7, 700, 45, 0.6); },
  manoTieneLuz() { soplido(1.6, 1500, 70, 0.4); garganta(60, 34, 2.6, { boca: 260, ronca: 5, fuerza: 0.6, espera: 0.3 }); },
  manoSeVa() { soplido(2.6, 600, 45, 0.5); garganta(40, 24, 2.6, { boca: 180, ronca: 5, fuerza: 0.6 }); },
  silueta() { SONIDOS.susurro(); },
  atrapado() { aire(0.8, 700, 300, 0.25, 0, 5); garganta(170, 140, 0.7, { boca: 800, ronca: 10, fuerza: 0.2, espera: 0.2 }); },
  salvado() { for (let i = 0; i < 4; i++) aire(0.1, 2600, 900, 0.35, i * 0.09, 3); acorde([220, 294, 370], 1.1, 0.12, 0.12); },
  seApago() { soplido(1.2, 1300, 80, 0.35); garganta(130, 70, 1.2, { boca: 420, ronca: 8, fuerza: 0.25 }); },
  eternaRinde() { garganta(70, 26, 3, { boca: 340, ronca: 7, fuerza: 0.8 }); golpe(38, 0.9, 0.5); soplido(2.2, 900, 60, 0.45); },
  eternaSeSuelta() { SONIDOS.eternaDespierta(); },
  eternaEncerrada() { [0, 0.22, 0.44, 0.66].forEach((e) => { metal(74 + e * 30, 1.4, 0.2, e); golpe(48, 0.8, e); }); golpe(32, 1, 1.1); soplido(3, 1200, 60, 0.5, { espera: 0.9 }); acorde([98, 147, 196, 247, 294, 392], 3.4, 0.12, 0.32); },
  eternaEspera() { garganta(40, 24, 3, { boca: 200, ronca: 7, fuerza: 0.7 }); },
  eternaDespierta() { SONIDOS.oleadaPiedra(); garganta(62, 24, 3.4, { boca: 380, ronca: 10, fuerza: 1 }); },
  eternaCarga() { nota(880, 110, 2.4, { onda: 'sawtooth', fuerza: 0.16 }); soplido(2.2, 3000, 120, 0.3); },
  eternaLlama() { SONIDOS.despertar(); },
  lluviaCae() { soplido(0.6, 900, 45, 0.8); golpe(52, 0.8); golpe(66, 0.5, 0.08); },
  dragonDespierta() { aullidoDragon(0.4); garganta(82, 34, 2.8, { boca: 460, ronca: 13, fuerza: 1 }); nota(61, 34, 2.4, { onda: 'sawtooth', fuerza: 0.35 }); soplido(2.2, 900, 60, 0.6, { espera: 0.3 }); },
  dragonCarga() { soplido(1.1, 120, 1500, 0.45, { paso: 'bandpass', q: 1.5 }); garganta(46, 74, 1.1, { boca: 300, ronca: 20, fuerza: 0.5 }); },
  dragonAliento() { soplido(1, 2600, 90, 0.95); golpe(52, 0.7); garganta(90, 48, 0.8, { boca: 520, ronca: 18, fuerza: 0.5 }); },
  dragonSalta() { soplido(0.5, 200, 1200, 0.5, { paso: 'bandpass', q: 1.2 }); soplido(0.5, 200, 1000, 0.4, { paso: 'bandpass', q: 1.2, espera: 0.5 }); },
  dragonCae() { golpe(38, 1); golpe(60, 0.7, 0.03); soplido(0.7, 800, 45, 0.8); },
  dragonLlama() { SONIDOS.despertar(); },
  muerteDragon() { garganta(100, 24, 3.4, { boca: 480, ronca: 12, fuerza: 1 }); golpe(36, 1, 1.8); soplido(2, 700, 40, 0.7, { espera: 1.6 }); },
  chispas() { acorde([294, 440, 587, 880, 1175], 1.8, 0.15, 0.12); soplido(1.6, 300, 4000, 0.35); },

  // Ella
  ellaDespierta() { SONIDOS.oleadaPiedra(); nota(740, 698, 2.2, { onda: 'sine', fuerza: 0.12 }); risa(1.2, 7); },
  ellaCarga() { nota(110, 880, 2.9, { onda: 'sawtooth', fuerza: 0.2 }); nota(113, 905, 2.9, { onda: 'sawtooth', fuerza: 0.16 }); },
  ellaMira() { soplido(0.9, 4000, 60, 0.9); nota(90, 35, 0.9, { fuerza: 0.5 }); risa(1.1, 5); },
  ellaTira() { nota(420, 130, 0.25, { onda: 'sawtooth', fuerza: 0.12 }); },
  ellaLlama() { SONIDOS.despertar(); },
  balaRota() { soplido(0.12, 2600, 300, 0.25); },
  victoria() { acorde([131, 196, 262, 330, 392, 523], 2.6, 0.2, 0.2); },
  derrota() { [220, 185, 147, 110].forEach((f, i) => nota(f, f * 0.94, 1.6, { espera: i * 0.38 })); garganta(60, 26, 3, { boca: 300, ronca: 12, fuerza: 0.7, espera: 1.2 }); },

  // La vida de cada lugar (vida.js)
  derrumbe() { for (let i = 0; i < 9; i++) { const e = 0.1 + i * 0.13 + alAzar(0, 0.08); golpe(alAzar(70, 170), 0.42 - i * 0.03, e); soplido(0.06, alAzar(900, 2200), 250, 0.3 - i * 0.02, { espera: e }); } soplido(1.7, 700, 90, 0.4, { espera: 0.3 }); },
  pajaros() { for (let i = 0; i < 9; i++) soplido(0.07, 700, 1700, 0.26 - i * 0.022, { paso: 'bandpass', q: 1.3, espera: i * 0.065 }); for (let i = 0; i < 5; i++) { const f = alAzar(2300, 3600); nota(f, f * alAzar(0.7, 1.35), 0.09, { onda: 'sine', fuerza: 0.07, espera: 0.1 + i * alAzar(0.12, 0.2) }); } },
  bandada() { for (let i = 0; i < 4; i++) garganta(alAzar(430, 520), 340, 0.2, { boca: 1200, ronca: 55, fuerza: 0.09, espera: 0.6 + i * alAzar(0.35, 0.6) }); },
  arbusto() { for (let i = 0; i < 6; i++) soplido(alAzar(0.08, 0.2), alAzar(3500, 5200), 2200, 0.17, { paso: 'bandpass', q: 1.2, espera: i * 0.24 + alAzar(0, 0.12) }); },
  bicho() { for (let i = 0; i < 8; i++) { golpe(alAzar(130, 180), 0.09, i * 0.13); soplido(0.05, 3200, 1400, 0.1, { espera: i * 0.13 }); } },
  burbujas() { for (let i = 0; i < 6; i++) { const f = alAzar(170, 380); nota(f, f * 2.1, 0.09, { onda: 'sine', fuerza: 0.2, espera: i * 0.4 + alAzar(0, 0.2) }); } },
  rana() { for (const e of [0, 0.22]) garganta(alAzar(150, 190), 120, 0.16, { boca: 900, ronca: 44, fuerza: 0.3, espera: e }); soplido(0.22, 1600, 350, 0.3, { espera: 0.95 }); },
  rafaga() { soplido(1.3, 350, 3400, 0.5, { paso: 'bandpass', q: 0.8 }); soplido(1.3, 3400, 300, 0.45, { paso: 'bandpass', q: 0.8, espera: 1.1 }); for (let i = 0; i < 12; i++) soplido(0.04, 7000, 4200, 0.17, { paso: 'highpass', espera: 0.7 + i * 0.09 + alAzar(0, 0.05) }); },
  remolino() { for (let i = 0; i < 5; i++) soplido(1.3, i % 2 ? 1300 : 500, i % 2 ? 500 : 1300, 0.26, { paso: 'bandpass', q: 2.4, espera: i * 1.1 }); },
  rodadora() { for (let i = 0; i < 6; i++) soplido(0.13, 2400, 900, 0.17, { paso: 'bandpass', q: 1.4, espera: 0.3 + i * 0.75 }); },
  llamarada() { soplido(1.3, 200, 2300, 0.45); nota(68, 130, 1.1, { onda: 'sawtooth', fuerza: 0.12 }); },
  miradas() { SONIDOS.susurro(); },
  pico() { golpe(alAzar(150, 190), 0.11); soplido(0.05, alAzar(2200, 3000), 600, 0.09); soplido(0.12, 900, 300, 0.08, { espera: 0.05 }); },

  // Lo que se oye en la oscuridad cuando no pasa nada
  rama() { soplido(0.04, 3200, 700, 0.35); soplido(0.05, 2200, 400, 0.22, { espera: alAzar(0.06, 0.2) }); },
  susurro() { for (let i = 0; i < 5; i++) soplido(alAzar(0.08, 0.2), alAzar(1800, 4200), alAzar(1500, 3000), 0.09, { paso: 'bandpass', q: 5, espera: i * 0.17 + alAzar(0, 0.06) }); },
  aullido() { if (grabacion('aullido', 0.6)) return; nota(alAzar(230, 270), 390, 0.7, { onda: 'sine', fuerza: 0.07 }); nota(392, alAzar(190, 240), 1.9, { onda: 'sine', fuerza: 0.08, espera: 0.6 }); },
  lechuza() { grabacion('lechuza', 0.5); },
  raspa() { for (let i = 0; i < 3; i++) soplido(0.22, alAzar(1400, 2000), 2600, 0.1, { paso: 'bandpass', q: 9, espera: i * 0.3 }); },
  pasos() { for (let i = 0; i < 4; i++) golpe(alAzar(50, 62), 0.16 + i * 0.03, i * 0.42); },
  quejido() { nota(alAzar(300, 360), alAzar(180, 230), 1.6, { onda: 'sine', fuerza: 0.05 }); nota(alAzar(310, 372), alAzar(186, 238), 1.6, { onda: 'sine', fuerza: 0.05 }); },
  alarma() { if (grabacion('alarma')) { grabacion('alarma', 0.8, 0.8); return; } metal(82, 1.8, 0.3); metal(82, 1.8, 0.26, 0.55); },
};
/** El quejido del bicho al que le pegaron. */
function chillido(espera = 0) {
  garganta(alAzar(230, 320), alAzar(150, 190), 0.14, { boca: alAzar(800, 1200), ronca: 38, fuerza: 0.4, espera });
}

/** La risa de Ella: una voz de mujer que baja a los saltos, con otra más grave pegada abajo y el aire que queda después. */
function risa(espera = 0, veces = 6) {
  for (let i = 0; i < veces; i++) {
    const [e, f] = [espera + i * (0.17 + i * 0.012), 560 - i * 34 + alAzar(-12, 12)];
    garganta(f, f * 0.78, 0.13, { boca: 1500, ronca: 46, fuerza: 0.3, espera: e });
    garganta(f / 2.02, f * 0.38, 0.15, { boca: 620, ronca: 23, fuerza: 0.16, espera: e + 0.015 });
  }
  const fin = espera + veces * 0.2;
  nota(330, 262, 1.3, { onda: 'sine', fuerza: 0.05, espera: fin }); nota(349, 277, 1.3, { onda: 'sine', fuerza: 0.04, espera: fin });
  soplido(1.1, 2600, 900, 0.07, { paso: 'bandpass', q: 6, espera: fin });
}

/** El aullido del dragón: arranca grave, trepa, se quiebra arriba y cae largo. */
function aullidoDragon(espera = 0) {
  garganta(70, 190, 0.9, { boca: 520, ronca: 16, fuerza: 0.7, espera });
  garganta(190, 250, 0.7, { boca: 900, ronca: 30, fuerza: 0.75, espera: espera + 0.85 });
  garganta(250, 58, 2.2, { boca: 700, ronca: 12, fuerza: 0.8, espera: espera + 1.5 });
  nota(140, 380, 0.9, { onda: 'sawtooth', fuerza: 0.1, espera }); nota(380, 90, 2.4, { onda: 'sawtooth', fuerza: 0.1, espera: espera + 0.9 });
  soplido(2.6, 1200, 90, 0.3, { espera: espera + 1.2 });
}

// Las botas sobre cada suelo: los que tienen grabación, y cómo se fabrica cada uno.
const BOTAS = { pradera: 'pasto', bosque: 'pasto', montania: 'piedra', abismo: 'piedra', cueva: 'piedra' };
const PISADAS = {
  pradera() { golpe(alAzar(62, 78), 0.15); soplido(0.07, alAzar(2200, 3200), 900, 0.1); },
  bosque() { golpe(alAzar(58, 72), 0.14); for (let i = 0; i < 3; i++) soplido(0.03, alAzar(3500, 6000), 1800, 0.1, { espera: i * 0.03 + alAzar(0, 0.02) }); },
  montania() { golpe(alAzar(110, 140), 0.2); soplido(0.03, alAzar(2600, 3600), 900, 0.2); if (Math.random() < 0.35) soplido(0.05, 5000, 2600, 0.08, { espera: 0.08 }); },
  pantano() { golpe(alAzar(55, 68), 0.2); soplido(0.16, 700, 220, 0.22); soplido(0.07, 1300, 500, 0.1, { espera: 0.13 }); },
  desierto() { golpe(alAzar(50, 60), 0.1); soplido(0.16, alAzar(3800, 5200), 1500, 0.09, { paso: 'bandpass', q: 0.8 }); },
  abismo() { golpe(alAzar(84, 98), 0.2); soplido(0.2, 420, 200, 0.07, { espera: 0.05 }); },
  cueva() { golpe(alAzar(95, 120), 0.2); soplido(0.03, 2400, 800, 0.16); soplido(0.25, 500, 250, 0.05, { espera: 0.09 }); },
};

// La voz de cada criatura mientras anda suelta: lo que es, y cómo se porta.
const VOCES = {
  // El común: un cuerpo torpe que arrastra los pies y se queja con la boca abierta.
  comun() { garganta(alAzar(92, 118), alAzar(70, 84), alAzar(0.5, 0.9), { boca: alAzar(420, 560), ronca: 21, fuerza: 0.3 }); if (Math.random() < 0.4) garganta(alAzar(120, 140), 96, 0.22, { boca: 700, ronca: 26, fuerza: 0.18, espera: 0.75 }); },
  // El rápido: chico y nervioso, se ríe como una hiena y castañetea los dientes.
  rapido() { const n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) garganta(alAzar(420, 620), alAzar(520, 760), 0.07, { boca: 2000, ronca: 70, fuerza: 0.16, espera: i * alAzar(0.08, 0.11) }); for (let i = 0; i < 4; i++) soplido(0.02, alAzar(2600, 3400), 1500, 0.1, { espera: 0.5 + i * 0.05 }); },
  // El blindado: resopla adentro del casco y las placas le chocan al andar.
  blindado() { garganta(alAzar(52, 62), 40, 0.9, { boca: 250, ronca: 13, fuerza: 0.5 }); soplido(0.5, 500, 250, 0.16, { paso: 'bandpass', q: 3, espera: 0.2 }); for (const e of [0.15, 0.55]) metal(alAzar(210, 280), 0.18, 0.07, e); },
  // El explosivo: le silba la mecha, gorgotea, y se le escapa una risita.
  explosivo() { soplido(1, alAzar(5200, 6800), 7600, 0.07, { paso: 'bandpass', q: 5 }); for (let i = 0; i < 3; i++) soplido(0.07, alAzar(300, 420), alAzar(600, 800), 0.14, { paso: 'bandpass', q: 3, espera: 0.15 + i * alAzar(0.11, 0.16) }); if (Math.random() < 0.5) for (let i = 0; i < 3; i++) garganta(380 + i * 40, 430 + i * 40, 0.06, { boca: 1600, ronca: 60, fuerza: 0.12, espera: 0.75 + i * 0.09 }); },
  // El jefe: lento y enorme. Respira hondo y brama.
  jefe() { soplido(1.1, 200, 600, 0.3, { paso: 'bandpass', q: 1.5 }); garganta(alAzar(58, 66), 30, 2, { boca: 330, ronca: 10, fuerza: 0.85, espera: 0.9 }); nota(62, 33, 1.8, { onda: 'sawtooth', fuerza: 0.2, espera: 0.95 }); golpe(42, 0.6, 2.6); },
  // Los que cuidaban las hogueras: voces de gente, cada una con lo suyo. El leñador jadea; la campanera llama; el farolero murmura.
  lenador() { garganta(alAzar(88, 100), 66, 0.7, { boca: 520, ronca: 20, fuerza: 0.5 }); soplido(0.5, 500, 1100, 0.2, { paso: 'bandpass', q: 1.5, espera: 0.75 }); garganta(84, 62, 0.5, { boca: 460, ronca: 20, fuerza: 0.4, espera: 1.3 }); },
  campanera() { garganta(alAzar(210, 235), 260, 0.6, { boca: 950, ronca: 34, fuerza: 0.32 }); garganta(255, 170, 1.1, { boca: 800, ronca: 30, fuerza: 0.32, espera: 0.6 }); metal(104, 1.4, 0.08, 0.3); },
  farolero() { for (let i = 0; i < 5; i++) soplido(alAzar(0.09, 0.18), alAzar(900, 1900), alAzar(700, 1500), 0.2, { paso: 'bandpass', q: 5, espera: i * 0.2 }); garganta(72, 58, 1.2, { boca: 380, ronca: 13, fuerza: 0.35, espera: 0.2 }); },
  yunque() { garganta(alAzar(54, 62), 42, 1, { boca: 300, ronca: 12, fuerza: 0.65 }); metal(alAzar(150, 180), 0.25, 0.1, 0.35); golpe(48, 0.5, 0.5); },
  honda() { garganta(alAzar(170, 190), 140, 0.35, { boca: 880, ronca: 30, fuerza: 0.35 }); for (let i = 0; i < 3; i++) soplido(0.16, 500, 1500, 0.2, { paso: 'bandpass', q: 2, espera: 0.4 + i * 0.2 }); },
  // Los semi jefes: gente de oficio. El sereno canta la hora, el trampero chista, el carbonero tose, el picapedrero resopla y pica,
  // la plañidera llora, el domador arenga, el verdugo respira adentro de la capucha, el sepulturero cava y el guardia arrastra la armadura.
  sereno() { garganta(alAzar(128, 140), 150, 0.5, { boca: 640, ronca: 26, fuerza: 0.4 }); garganta(150, 98, 1.1, { boca: 560, ronca: 22, fuerza: 0.4, espera: 0.55 }); for (const e of [0.2, 0.5, 0.8]) metal(alAzar(420, 520), 0.12, 0.04, e); },
  trampero() { soplido(0.35, 4200, 3200, 0.16, { paso: 'bandpass', q: 2 }); soplido(0.45, 4400, 3000, 0.18, { paso: 'bandpass', q: 2, espera: 0.45 }); garganta(alAzar(96, 108), 84, 0.6, { boca: 480, ronca: 24, fuerza: 0.35, espera: 1 }); },
  carbonero() { for (let i = 0; i < 3; i++) garganta(alAzar(115, 135), 78, 0.16, { boca: 620, ronca: 38, fuerza: 0.45, espera: i * 0.24 }); soplido(0.9, 300, 900, 0.2, { espera: 0.8 }); for (let i = 0; i < 6; i++) soplido(0.03, alAzar(1800, 3200), 900, 0.12, { espera: 0.9 + i * alAzar(0.08, 0.13) }); },
  picapedrero() { garganta(alAzar(62, 72), 48, 0.7, { boca: 340, ronca: 15, fuerza: 0.6 }); for (const e of [0.7, 1.05]) { golpe(alAzar(95, 120), 0.45, e); soplido(0.09, 2400, 500, 0.3, { espera: e }); } },
  planidera() { for (let i = 0; i < 3; i++) garganta(alAzar(300, 340), 250, 0.22, { boca: 1000, ronca: 30, fuerza: 0.26, espera: i * 0.3 }); garganta(330, 185, 1.5, { boca: 880, ronca: 22, fuerza: 0.32, espera: 1 }); soplido(1.2, 1400, 600, 0.1, { paso: 'bandpass', q: 2, espera: 1 }); },
  domador() { garganta(alAzar(150, 165), 215, 0.3, { boca: 900, ronca: 30, fuerza: 0.45 }); garganta(180, 120, 0.55, { boca: 760, ronca: 28, fuerza: 0.45, espera: 0.4 }); soplido(0.05, 5200, 900, 0.4, { espera: 1.1 }); golpe(140, 0.3, 1.1); },
  verdugo() { soplido(0.9, 260, 600, 0.3, { paso: 'bandpass', q: 1.6 }); soplido(1, 520, 200, 0.28, { paso: 'bandpass', q: 1.6, espera: 0.95 }); garganta(alAzar(50, 58), 40, 1.1, { boca: 270, ronca: 9, fuerza: 0.65, espera: 0.3 }); },
  sepulturero() { for (const e of [0, 0.75]) { soplido(0.28, 2600, 700, 0.24, { paso: 'bandpass', q: 1.4, espera: e }); soplido(0.2, 700, 160, 0.28, { espera: e + 0.34 }); } garganta(alAzar(66, 74), 46, 1.7, { boca: 380, ronca: 10, fuerza: 0.55, espera: 0.2 }); },
  guardiaSol() { for (const e of [0, 0.42, 0.84]) { metal(alAzar(150, 190), 0.3, 0.08, e); golpe(62, 0.4, e); } garganta(alAzar(84, 94), 62, 1.2, { boca: 420, ronca: 14, fuerza: 0.6, espera: 0.5 }); },
  // Muy grave y con mucho aire: alguien enorme que tiembla de frío.
  dueno() { soplido(1.6, 900, 260, 0.35, { paso: 'bandpass', q: 1.5 }); garganta(alAzar(44, 52), 34, 2.4, { boca: 300, ronca: 7, fuerza: 0.85, espera: 0.7 }); for (let i = 0; i < 4; i++) soplido(0.12, 1500, 700, 0.12, { paso: 'bandpass', q: 3, espera: 2.6 + i * 0.16 }); },
  primero() { soplido(0.9, 300, 700, 0.2, { paso: 'bandpass', q: 1.5 }); garganta(alAzar(70, 78), 52, 1.8, { boca: 440, ronca: 11, fuerza: 0.75, espera: 0.6 }); garganta(142, 104, 1.5, { boca: 700, ronca: 18, fuerza: 0.2, espera: 0.75 }); },
  murcielago() { for (let i = 0; i < 4; i++) soplido(0.04, alAzar(3600, 4800), alAzar(2600, 3200), 0.1, { paso: 'bandpass', q: 5, espera: i * alAzar(0.06, 0.09) }); soplido(0.12, 400, 1100, 0.12, { paso: 'bandpass', q: 1.3 }); },
  avispon() { const f = alAzar(150, 175); nota(f, f * 1.25, 0.5, { onda: 'sawtooth', fuerza: 0.09 }); nota(f * 1.02, f * 0.8, 0.5, { onda: 'sawtooth', fuerza: 0.09, espera: 0.45 }); },
  // La gárgola: piedra contra piedra, y un gruñido que viene de adentro.
  gargola() { for (let i = 0; i < 4; i++) soplido(0.16, alAzar(380, 620), alAzar(220, 320), 0.3, { paso: 'bandpass', q: 7, espera: i * 0.17 }); garganta(alAzar(64, 76), 50, 0.9, { boca: 300, ronca: 9, fuerza: 0.45, espera: 0.3 }); },
  // El espectro: un lamento de dos voces que no terminan de afinar.
  espectro() { const f = alAzar(420, 520); nota(f, f * 0.7, 1.6, { onda: 'sine', fuerza: 0.08 }); nota(f * 1.06, f * 0.73, 1.6, { onda: 'sine', fuerza: 0.07 }); soplido(1.4, 1800, 3200, 0.06, { paso: 'bandpass', q: 7 }); },
  guiverno() { garganta(alAzar(300, 340), 520, 0.35, { boca: 1500, ronca: 40, fuerza: 0.4 }); garganta(520, 210, 0.9, { boca: 1300, ronca: 26, fuerza: 0.5, espera: 0.3 }); soplido(0.4, 250, 800, 0.25, { paso: 'bandpass', q: 1.2, espera: 1 }); },
  // La cría: el rugido del dragón, pero en chiquito y apurado.
  cria() { garganta(alAzar(230, 270), 340, 0.22, { boca: 1200, ronca: 36, fuerza: 0.32 }); soplido(0.3, 400, 1300, 0.18, { paso: 'bandpass', q: 1.4, espera: 0.2 }); },
  // La tejedora: patas que repiquetean y un siseo.
  tejedora() { for (let i = 0; i < 9; i++) soplido(0.025, alAzar(1800, 2600), 900, 0.14, { espera: i * alAzar(0.05, 0.07) }); soplido(0.8, 5000, 7000, 0.12, { paso: 'bandpass', q: 3, espera: 0.5 }); },
  coloso() { golpe(36, 0.9); golpe(34, 0.8, 0.7); garganta(46, 26, 2.2, { boca: 220, ronca: 7, fuerza: 0.8, espera: 0.3 }); },
  eterna() { garganta(alAzar(38, 44), 24, 2.6, { boca: 210, ronca: 6, fuerza: 0.7 }); nota(55, 52, 2.6, { onda: 'sine', fuerza: 0.12 }); },
  dragon() { if (Math.random() < 0.5) aullidoDragon(); else { soplido(1.3, 180, 520, 0.4, { paso: 'bandpass', q: 1.5 }); garganta(56, 40, 1.4, { boca: 280, ronca: 9, fuerza: 0.6, espera: 0.9 }); } },
  ella() { if (Math.random() < 0.6) risa(0, 5 + Math.floor(Math.random() * 4)); else { for (let i = 0; i < 6; i++) soplido(alAzar(0.1, 0.22), alAzar(1800, 3600), alAzar(1500, 2800), 0.12, { paso: 'bandpass', q: 6, espera: i * 0.19 }); nota(784, 740, 1.6, { onda: 'sine', fuerza: 0.05, espera: 0.4 }); } },
};
// Cada cuánto puede volver a hablar cada clase, en segundos. Los grandes hablan poco, y se los oye de más lejos.
const CALLA = { sereno: 7, trampero: 6, carbonero: 6, picapedrero: 6, planidera: 6, domador: 6, verdugo: 7, sepulturero: 7, guardiaSol: 7, jefe: 7, lenador: 6, campanera: 7, farolero: 6, yunque: 6, honda: 5, primero: 7, dueno: 9, dragon: 8, ella: 9, coloso: 7, eterna: 9, tejedora: 5, guiverno: 4 };
const BESTIAS = new Set(['jefe', 'coloso', 'guiverno', 'dragon', 'eterna']); // la mitad de las veces, en vez de su voz, se las oye respirar
const SE_OYE_LEJOS = 2.2;
const VOZ_FUERTE = 1.9; // las voces van bien por encima del resto: es lo que avisa que hay algo cerca
let proximaVoz = 2;
let persiguen = new Set(); // los que ya lo vieron: cuando uno nuevo lo descubre, grita

/** Hace hablar a una criatura desde donde está. `alerta`: acaba de ver al héroe, y antes de su voz suelta un grito corto. */
function hablar(e, d, oido, alerta) {
  const grande = CALLA[e.tipo] !== undefined;
  ubicar(grande ? d / SE_OYE_LEJOS : d, e.x - oido.x, oido);
  nivel = Math.min(1.6, nivel * VOZ_FUERTE) * (e.dormida ? 0.4 : 1); // dormido se lo oye respirar, bajito
  const voz = BESTIAS.has(e.tipo) && Math.random() < 0.5 && grabado('bestia') ? () => grabacion('bestia') : VOCES[e.tipo] ?? (ENEMIGOS[e.tipo] ? SONIDOS.gruniido : null);
  if (nivel > 0.05 && voz) {
    if (alerta) uno('alerta', () => { garganta(alAzar(170, 210), alAzar(300, 380), 0.16, { boca: 1100, ronca: 42, fuerza: 0.55 }); voz(); }, 0.5);
    else uno(`voz-${e.tipo}`, voz, CALLA[e.tipo] ?? 0.9);
  }
  [nivel, lado] = [1, 0];
}

/** Las criaturas que andan cerca de donde se mira se hacen oír, cada una con su voz y desde donde está. */
export function vocear(segundos, estado, oido) {
  if (!activo || !ctx || ctx.state !== 'running') return;
  const cerca = [];
  const ahora = new Set();
  let nuevo = null;
  for (const e of estado.enemigos) {
    const d = Math.hypot(e.x - oido.x, e.y - oido.y);
    if (e.sigue) { ahora.add(e.id); if (!persiguen.has(e.id) && d < oido.alcance * 1.4 && (!nuevo || d < nuevo.d)) nuevo = { e, d }; }
    if (d < oido.alcance * (CALLA[e.tipo] !== undefined ? SE_OYE_LEJOS : 1.15)) cerca.push({ e, d });
  }
  persiguen = ahora;
  if (nuevo) hablar(nuevo.e, nuevo.d, oido, true);
  if ((proximaVoz -= segundos) > 0) return;
  proximaVoz = cerca.length ? alAzar(1.1, 2.6) / Math.min(2, 1 + cerca.length / 8) : 1.2;
  if (!cerca.length) return;
  // Si hay uno grande cerca, es el que más se hace oír.
  const grandes = cerca.filter((o) => CALLA[o.e.tipo] !== undefined);
  const { e, d } = grandes.length && Math.random() < 0.45 ? grandes[Math.floor(Math.random() * grandes.length)] : cerca[Math.floor(Math.random() * cerca.length)];
  hablar(e, d, oido, false);
}

const EN_LO_OSCURO = ['rama', 'rama', 'susurro', 'aullido', 'lechuza', 'raspa', 'pasos', 'quejido', 'gruniido', 'gruniido'];

// Cada torre suena a lo que es.
const TIROS = {
  flechas() { soplido(0.06, 3500, 900, 0.1); },
  bala() { soplido(0.04, 2200, 400, 0.16); },
  canon() { if (grabacion('canon', 0.6)) return; soplido(0.2, 600, 70, 0.38); golpe(70, 0.35); },
  rebote() { golpe(75, 0.4); golpe(64, 0.28, 0.25); golpe(56, 0.2, 0.5); },
  cohetes() { for (let i = 0; i < 3; i++) soplido(0.35, 700, 3200, 0.14, { paso: 'bandpass', q: 2, espera: i * 0.08 }); },
  hielo() { nota(1500, 2100, 0.09, { onda: 'sine', fuerza: 0.04 }); soplido(0.12, 6000, 3000, 0.05); },
  fuego() { soplido(0.22, 700, 250, 0.12); },
  esporas() { soplido(0.2, 350, 900, 0.16); },
  rayo() { nota(alAzar(900, 1400), 70, 0.13, { onda: 'sawtooth', fuerza: 0.12 }); soplido(0.1, 6000, 1200, 0.14); },
  viento() { soplido(0.6, 250, 1100, 0.3, { paso: 'bandpass', q: 1.5 }); },
  tajo() { nota(alAzar(260, 320), 420, 0.25, { onda: 'sawtooth', fuerza: 0.05 }); soplido(0.22, 3200, 5200, 0.08, { paso: 'bandpass', q: 6 }); },
  brea() { [0, 0.09].forEach((e) => nota(alAzar(90, 140), alAzar(200, 260), 0.1, { onda: 'sine', fuerza: 0.2, espera: e })); soplido(0.4, 900, 200, 0.12); },
  drena() { nota(330, 120, 0.3, { onda: 'sine', fuerza: 0.09 }); golpe(60, 0.2); },
  arpon() { [0, 0.05, 0.1, 0.15].forEach((e) => metal(alAzar(500, 700), 0.07, 0.05, e)); soplido(0.1, 2600, 500, 0.2); },
  filo() { soplido(0.14, 5000, 1500, 0.16, { paso: 'bandpass', q: 3 }); metal(210, 0.4, 0.14, 0.09); golpe(72, 0.35, 0.09); },
  cuervo() { garganta(alAzar(480, 560), 380, 0.16, { boca: 1300, ronca: 60, fuerza: 0.14 }); },
  siembra() { golpe(85, 0.25); metal(900, 0.06, 0.05, 0.08); },
  haz() { soplido(0.5, 5200, 3800, 0.022, { paso: 'bandpass', q: 1.6 }); }, // un siseo de luz: la nota fija, repetida cuatro veces por segundo, sonaba a máquina
  campana() { metal(98, 2.4, 0.3); },
  marca() { nota(233, 220, 0.5, { onda: 'sine', fuerza: 0.09 }); nota(247, 233, 0.5, { onda: 'sine', fuerza: 0.07 }); },
  prisma() { [880, 1109, 1319].forEach((f) => nota(f, f * 1.01, 0.22, { onda: 'sine', fuerza: 0.03 })); },
  // Las siete de la versión 198: soplidos, golpes y hierros, nada de notas.
  dardo() { soplido(0.05, 5200, 2600, 0.07, { paso: 'bandpass', q: 4 }); },
  virote() { soplido(0.05, 3000, 700, 0.14); golpe(120, 0.08); },
  bolas() { [0, 0.07, 0.14].forEach((e) => soplido(0.06, 900, 500, 0.1, { paso: 'bandpass', q: 3, espera: e })); },
  mazo() { golpe(58, 0.45); metal(140, 0.25, 0.1, 0.02); },
  perdigones() { soplido(0.16, 1400, 120, 0.34); golpe(90, 0.3); },
  cadena() { [0, 0.06, 0.12, 0.18, 0.24].forEach((e) => metal(alAzar(700, 1100), 0.06, 0.05, e)); },
  pocion() { soplido(0.07, 5000, 2200, 0.12); nota(240, 520, 0.12, { onda: 'sine', fuerza: 0.08 }); },
};

// Las que tiran muy seguido no suenan en cada tiro: repetido parejo, cualquier ruido se vuelve un motor.
const PAUSA_TIRO = { canon: 0.3, haz: 0.45, fuego: 0.4, bala: 0.22, flechas: 0.2, dardo: 0.25, tajo: 0.5 };

/** Toca uno si pasó al menos `pausa` desde la última vez. */
function uno(nombre, que, pausa) {
  if (!que || ctx.currentTime - (ultimo[nombre] ?? -9) < pausa) return;
  ultimo[nombre] = ctx.currentTime;
  que();
}

export function sonar(nombre) {
  if (!SONIDOS[nombre] || !preparar()) return;
  [nivel, lado] = [1, 0];
  uno(nombre, SONIDOS[nombre], 0.04);
}

// Las bocas de cada vocal: dónde resuenan. Con eso un zumbido se vuelve algo parecido a hablar.
const BOCAS = { a: [750, 1250], e: [480, 1850], i: [320, 2200], o: [480, 900], u: [340, 780] };
const SIN_TILDE = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' };
let murmullo = null;

/** Alguien habla: un murmullo con las vocales y las pausas del texto, sin palabras. Devuelve cuántos segundos dura. */
export function murmurar(texto, quien) {
  callarMurmullo();
  const TOPE = 6;
  const tono = quien === 'El héroe' ? 124 : 78 + ([...quien].reduce((s, l) => s + l.charCodeAt(0), 0) % 38); // cada quien con su voz; el resto, más grave
  const silabas = [];
  let dura = 0.08;
  for (const l of texto.toLowerCase()) {
    if (dura > TOPE) break;
    const boca = BOCAS[SIN_TILDE[l] ?? l];
    if (boca) { const largo = alAzar(0.1, 0.17); silabas.push({ boca, desde: dura, largo }); dura += largo; } else dura += { ' ': 0.025, ',': 0.14, '.': 0.24, '…': 0.35, ':': 0.18, '?': 0.24, '!': 0.24 }[l] ?? 0;
  }
  if (!preparar()) return dura;
  const t = ctx.currentTime;
  const [voz, aire, final] = [ctx.createOscillator(), ctx.createGain(), ctx.createGain()];
  voz.type = 'sawtooth';
  aire.gain.setValueAtTime(0.0001, t);
  final.gain.value = 0.34;
  final.connect(salida);
  const bocas = [1, 0.45].map((fuerza) => {
    const [b, g] = [ctx.createBiquadFilter(), ctx.createGain()];
    b.type = 'bandpass'; b.Q.value = 6; g.gain.value = fuerza;
    voz.connect(b).connect(g).connect(aire);
    return b;
  });
  aire.connect(final);
  for (const { boca, desde, largo } of silabas) {
    const cuando = t + desde;
    voz.frequency.setTargetAtTime(tono * alAzar(0.88, 1.16), cuando, 0.035);
    bocas.forEach((b, i) => b.frequency.setTargetAtTime(boca[i] * alAzar(0.94, 1.06), cuando, 0.02));
    aire.gain.setTargetAtTime(alAzar(0.65, 1), cuando, 0.016);
    aire.gain.setTargetAtTime(0.0001, cuando + largo * 0.72, 0.022);
  }
  voz.start(t);
  voz.stop(t + dura + 0.2);
  murmullo = { voz, final };
  return dura;
}

export function callarMurmullo() {
  if (!murmullo) return;
  murmullo.final.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
  murmullo.voz.stop(ctx.currentTime + 0.2);
  murmullo = null;
}

export const MUY_CERCA = 1.35;
const [ZOOM_MUDO, ZOOM_LLENO] = [0.34, 1.1];
/**
 * Cuánto más fuerte se oye todo por mirar de cerca: con la cámara encima pasa de 1, a media altura ya queda en un cuarto, y con el zoom
 * al fondo no se oye nada del suelo: solo el viento (paisaje.js) y los avisos que importan, apagados. Con los ojos del héroe no hay zoom: se oye todo.
 */
export const cercania = ({ zoom = ZOOM_LLENO }) => MUY_CERCA * Math.max(0, Math.min(1, (zoom - ZOOM_MUDO) / (ZOOM_LLENO - ZOOM_MUDO))) ** 1.5;

/** Uno que sale de un lugar del mapa. `pausa`: segundos hasta que puede repetirse. */
export function sonarEn(nombre, lugar, oido, pausa) {
  if (!preparar()) return;
  ubicar(Math.hypot(lugar.x - oido.x, lugar.y - oido.y), lugar.x - oido.x, oido);
  if (nivel > 0.05) uno(nombre, SONIDOS[nombre], pausa);
  [nivel, lado] = [1, 0];
}
function ubicar(d, dx, oido, minimo = 0) {
  nivel = Math.max(minimo, Math.min(1, 1.5 - d / oido.alcance) * cercania(oido));
  lado = Math.max(-0.8, Math.min(0.8, dx / oido.alcance));
}

/**
 * Un rayo en la tiniebla. De cerca chasquea y después retumba; de lejos llega solo el trueno, más tarde y apagado.
 * Todo es ruido filtrado, sin notas. `lugar` y `oido`, en casillas.
 */
export function tronar(lugar, oido) {
  if (!preparar()) return;
  const d = Math.hypot(lugar.x - oido.x, lugar.y - oido.y);
  const cerca = Math.max(0, 1 - d / (oido.alcance * 1.6));
  nivel = cercania(oido) * (0.22 + 0.78 * cerca);
  if (nivel < 0.04) { nivel = 1; return; }
  lado = Math.max(-0.8, Math.min(0.8, (lugar.x - oido.x) / oido.alcance));
  const demora = Math.min(1.5, d * 0.05); // el sonido tarda en llegar
  if (cerca > 0.55) uno('relampago', () => relampago(demora), 0.3);
  else uno('trueno', () => trueno(demora, 0.5 + cerca * 0.6), 0.9);
  [nivel, lado] = [1, 0];
}
function relampago(espera) {
  soplido(0.07, 9500, 2400, 0.6, { espera, paso: 'bandpass', q: 0.6 }); // el chasquido
  soplido(0.32, 5200, 500, 0.45, { espera: espera + 0.03 }); // el aire que se rasga
  trueno(espera + 0.12, 1);
}
function trueno(espera, fuerza) {
  if (grabacion('trueno', fuerza, espera)) return;
  // Tres olas de ruido grave que se pisan: retumba, rueda y se va.
  [[0, 2.1, 330, 0.75], [0.35, 2.4, 210, 0.6], [1, 2.8, 140, 0.45]].forEach(([mas, dura, tono, parte]) => soplido(dura * alAzar(0.85, 1.15), tono * alAzar(0.85, 1.2), 38, parte * fuerza, { espera: espera + mas * alAzar(0.8, 1.3) }));
}

const EN_TODOS_LADOS = 1e6;
// Los poderes del héroe, uno por uno. Hechos de aire, golpes y voces: nada de notas limpias, que suenan a pitido.
const aire = (dura, desde, hasta, fuerza, espera = 0, q = 2) => soplido(dura, desde, hasta, fuerza, { espera, paso: 'bandpass', q });
const chispas = (n, desde, cada, fuerza = 0.2) => { for (let i = 0; i < n; i++) soplido(0.05, alAzar(2200, 5200), 900, fuerza, { espera: desde + i * cada + alAzar(0, cada / 2) }); };
Object.assign(SONIDOS, {
  // Los de dios: el haz tarda un instante en llegar al piso, el agua empuja desde abajo y el meteoro se oye venir.
  'dios-sol'() { aire(0.28, 500, 3500, 0.35, 0, 1.2); if (!grabacion('trueno', 0.9, 0.28)) soplido(1.6, 3600, 60, 0.8, { espera: 0.28 }); golpe(38, 0.9, 0.28); soplido(3, 900, 2600, 0.22, { espera: 0.5 }); },
  'dios-manantial'() { golpe(52, 0.6); soplido(2.8, 260, 1500, 0.3); for (let i = 0; i < 12; i++) aire(0.08, alAzar(700, 1300), alAzar(1500, 2300), 0.2, 0.15 + i * 0.19, 7); },
  'dios-meteoro'() { aire(1.4, 250, 1800, 0.4, 0, 1); soplido(1.4, 90, 700, 0.45); },
  // Brasa: fuego
  'poder-destello'() { golpe(75, 0.6); soplido(0.35, 5200, 300, 0.45); chispas(4, 0.08, 0.05); },
  'poder-llamarada'() { soplido(1.1, 180, 1500, 0.6); aire(0.9, 300, 900, 0.4, 0.1, 1); chispas(9, 0.2, 0.09, 0.16); golpe(55, 0.5); },
  'poder-onda'() { [0, 0.13, 0.26].forEach((e, i) => { golpe(62 - i * 8, 0.7 - i * 0.12, e); soplido(0.35, 900 - i * 200, 70, 0.5, { espera: e }); }); },
  'poder-lluvia'() { for (let i = 0; i < 6; i++) { const e = i * 0.15; aire(0.16, 2600, 500, 0.16, e, 3); soplido(0.16, 1300, 90, 0.42, { espera: e + 0.15 }); golpe(alAzar(60, 90), 0.35, e + 0.15); } },
  'poder-amanecer'() { soplido(0.4, 150, 2600, 0.3); golpe(40, 1, 0.3); soplido(1.6, 2600, 60, 0.75, { espera: 0.3 }); chispas(8, 0.6, 0.11, 0.14); },
  // Lanza: filo y trueno
  'poder-lanza'() { aire(0.3, 700, 4200, 0.45); golpe(85, 0.45, 0.12); soplido(0.2, 2400, 200, 0.35, { espera: 0.14 }); },
  'poder-dardo'() { aire(0.12, 5200, 1500, 0.4, 0, 4); soplido(0.05, 1500, 400, 0.3, { espera: 0.1 }); },
  'poder-abanico'() { [0, 0.07, 0.14].forEach((e, i) => aire(0.24, 1400 + i * 500, 4200, 0.32, e, 3)); golpe(90, 0.4, 0.2); },
  'poder-clavo'() { aire(0.16, 900, 3600, 0.35); [0.16, 0.24, 0.32].forEach((e) => { golpe(alAzar(95, 125), 0.6, e); soplido(0.07, 1800, 250, 0.45, { espera: e }); }); metal(118, 0.5, 0.12, 0.18); },
  'poder-juicio'() { aire(0.25, 250, 3000, 0.35); golpe(34, 1, 0.2); golpe(52, 0.8, 0.24); soplido(1.5, 4200, 50, 0.85, { espera: 0.2 }); aire(0.9, 1800, 400, 0.4, 0.25, 1); },
  // Guardián: voz, piedra y acero
  'poder-desafio'() { garganta(150, 82, 0.85, { boca: 760, ronca: 32, fuerza: 0.55 }); garganta(98, 60, 0.95, { boca: 420, ronca: 22, fuerza: 0.45, espera: 0.04 }); golpe(60, 0.6); },
  'poder-piel'() { [0, 0.11, 0.2, 0.28].forEach((e, i) => { golpe(100 - i * 12, 0.5, e); soplido(0.1, 700, 120, 0.5, { espera: e }); }); soplido(0.4, 400, 70, 0.4, { espera: 0.36 }); },
  'poder-espinas'() { for (let i = 0; i < 6; i++) aire(0.08, alAzar(2400, 4200), 1300, 0.3, i * 0.035, 5); soplido(0.18, 1100, 200, 0.35); golpe(110, 0.35, 0.1); },
  'poder-muralla'() { golpe(38, 1); soplido(0.7, 420, 45, 0.85); garganta(120, 70, 0.6, { boca: 560, ronca: 26, fuerza: 0.4 }); [0.16, 0.25, 0.36].forEach((e) => { golpe(alAzar(65, 85), 0.5, e); soplido(0.09, 900, 150, 0.35, { espera: e }); }); },
  'poder-firme'() { soplido(0.35, 300, 5200, 0.25); golpe(50, 0.8, 0.32); metal(74, 1.5, 0.22, 0.32); soplido(0.12, 6000, 1800, 0.3, { espera: 0.32 }); },
  // Sombra: susurros
  'poder-paso'() { aire(1, 900, 180, 0.5, 0, 2); garganta(70, 48, 0.9, { boca: 260, ronca: 14, fuerza: 0.25 }); },
  'poder-zancada'() { aire(0.16, 300, 2600, 0.5, 0, 1.5); aire(0.22, 2600, 250, 0.45, 0.14, 1.5); golpe(70, 0.4, 0.3); },
  'poder-velo'() { for (let i = 0; i < 4; i++) aire(0.35, alAzar(1500, 2600), 700, 0.22, i * 0.16, 4); soplido(0.9, 500, 120, 0.25); },
  'poder-sed'() { golpe(58, 0.6); golpe(52, 0.45, 0.18); aire(0.7, 350, 1700, 0.4, 0.12, 3); garganta(88, 52, 0.7, { boca: 380, ronca: 18, fuerza: 0.35, espera: 0.15 }); },
  'poder-noche'() { golpe(32, 1); soplido(1.8, 700, 45, 0.65); aire(1.5, 260, 1300, 0.3, 0.2, 4); garganta(54, 40, 1.4, { boca: 220, ronca: 10, fuerza: 0.35, espera: 0.1 }); },
  // Vida: respirar, agua y hojas
  'poder-aliento'() { golpe(56, 0.55); golpe(50, 0.4, 0.16); golpe(56, 0.45, 0.6); golpe(50, 0.35, 0.76); aire(0.9, 400, 1300, 0.25, 0.05, 1.5); },
  'poder-respiro'() { aire(0.65, 300, 1500, 0.4, 0, 1.5); aire(0.8, 1300, 250, 0.35, 0.65, 1.5); for (let i = 0; i < 4; i++) aire(0.06, alAzar(700, 1200), 1700, 0.18, 0.2 + i * 0.17, 8); },
  'poder-serena'() { soplido(1.4, 350, 1100, 0.22); for (let i = 0; i < 7; i++) aire(0.07, alAzar(2600, 4200), 2200, 0.1, 0.1 + i * 0.16, 6); },
  'poder-bendicion'() { acorde([98, 147, 196], 1.6, 0.13, 0.12); soplido(1.3, 250, 3200, 0.25); [0.35, 0.6, 0.85].forEach((e) => golpe(130, 0.22, e)); },
  'poder-sol'() { golpe(45, 0.8); soplido(1.5, 160, 3600, 0.45); acorde([110, 165, 220], 2, 0.14, 0.1); golpe(56, 0.5, 0.5); golpe(56, 0.45, 0.9); },
});

// Los golpes de los que cuidan las hogueras: el aviso, mientras se marca el piso, y la caída.
Object.assign(SONIDOS, {
  'mania-tala'() { garganta(80, 128, 0.6, { boca: 560, ronca: 20, fuerza: 0.55 }); aire(0.8, 250, 1500, 0.3, 0.3, 1.5); },
  'cae-tala'() { aire(0.18, 2600, 400, 0.5, 0, 1.5); for (let i = 0; i < 5; i++) { golpe(alAzar(60, 85), 0.65 - i * 0.07, 0.05 + i * 0.07); soplido(0.12, 1500, 150, 0.45 - i * 0.05, { espera: 0.05 + i * 0.07 }); } },
  'mania-campana'() { garganta(200, 270, 0.8, { boca: 950, ronca: 32, fuerza: 0.4 }); aire(1.2, 200, 700, 0.25, 0.3, 2); },
  'cae-campana'() { golpe(62, 0.8); metal(98, 3, 0.4); metal(73, 3.2, 0.25, 0.04); soplido(0.7, 900, 60, 0.45); },
  'mania-apagon'() { aire(2, 1800, 220, 0.35, 0, 3); garganta(66, 48, 1.7, { boca: 300, ronca: 11, fuerza: 0.35, espera: 0.2 }); },
  'cae-apagon'() { soplido(0.5, 2600, 60, 0.7); golpe(44, 0.8); for (let i = 0; i < 6; i++) aire(0.05, alAzar(3200, 5600), 2600, 0.22, 0.04 + i * 0.05, 6); },
  'mania-salto'() { garganta(70, 120, 0.5, { boca: 420, ronca: 16, fuerza: 0.65 }); golpe(58, 0.6, 0.32); aire(0.8, 300, 1400, 0.35, 0.35, 1.2); },
  'cae-salto'() { golpe(34, 1); golpe(50, 0.8, 0.04); soplido(0.9, 1100, 40, 0.85); metal(92, 0.8, 0.16, 0.03); },
  'mania-piedras'() { for (let i = 0; i < 5; i++) aire(0.2, 400, 1500 + i * 180, 0.24, i * 0.24, 2); },
  'cae-piedras'() { for (let i = 0; i < 4; i++) { golpe(alAzar(85, 130), 0.6, i * 0.08); soplido(0.1, 1900, 200, 0.4, { espera: i * 0.08 }); } },
  // El cielo se cierra: el aire se va de a poco, y cae todo junto.
  'mania-eclipse'() { aire(3.6, 2200, 90, 0.5, 0, 1.2); garganta(54, 30, 3.6, { boca: 260, ronca: 6, fuerza: 0.7 }); for (let i = 0; i < 6; i++) golpe(46, 0.35 + i * 0.09, i * 0.62); },
  eclipseCae() { golpe(30, 1); golpe(41, 0.9, 0.06); soplido(1.6, 1800, 40, 0.95); aire(1.2, 300, 2400, 0.3, 0.3, 1.5); },
  // Bronce viejo que se levanta del piso; el aparato, tres encastres y un soplo tibio.
  parteFaro() { metal(148, 0.8, 0.16); aire(0.25, 2400, 700, 0.3, 0, 3); golpe(90, 0.35, 0.1); },
  armador() { [0, 0.35, 0.7].forEach((e) => { metal(110, 0.5, 0.16, e); golpe(75, 0.5, e); aire(0.08, 3000, 900, 0.35, e, 4); }); soplido(1.6, 160, 1100, 0.35, { espera: 0.9 }); },
  duenoSale() { SONIDOS.mano(); },
  duenoPierde() { SONIDOS.oleadaPiedra(); },
  duenoCae() { golpe(34, 1); soplido(3.4, 1400, 90, 0.55); garganta(70, 38, 2.6, { boca: 420, ronca: 9, fuerza: 0.6 }); acorde([98, 147, 196, 247, 294], 3.4, 0.12, 0.3); },
  // Los semi jefes: cada arma avisa y cae a su manera.
  semijefe() { golpe(40, 0.8); garganta(96, 58, 1.1, { boca: 420, ronca: 14, fuerza: 0.5, espera: 0.15 }); aire(1.2, 900, 200, 0.3, 0.1, 2); },
  muerteSemi() { garganta(alAzar(130, 150), 70, 0.9, { boca: 560, ronca: 18, fuerza: 0.4 }); golpe(55, 0.55, 0.45); soplido(0.9, 900, 120, 0.3, { espera: 0.4 }); },
  'mania-chuzo'() { aire(0.6, 300, 1500, 0.28, 0.25, 2); garganta(130, 170, 0.4, { boca: 640, ronca: 26, fuerza: 0.35 }); },
  'cae-chuzo'() { aire(0.24, 700, 3600, 0.45, 0, 2); soplido(0.1, 2000, 300, 0.35, { espera: 0.08 }); },
  'mania-cepo'() { for (let i = 0; i < 5; i++) metal(alAzar(260, 340), 0.08, 0.07, i * 0.14); },
  'cae-cepo'() { golpe(120, 0.7); metal(180, 0.3, 0.2); soplido(0.06, 3800, 700, 0.5); },
  'mania-brasero'() { soplido(1, 200, 1400, 0.3); for (let i = 0; i < 6; i++) soplido(0.03, alAzar(1800, 3000), 900, 0.18, { espera: i * 0.15 }); },
  'cae-brasero'() { soplido(0.8, 1600, 120, 0.7); golpe(64, 0.7); for (let i = 0; i < 7; i++) soplido(0.03, alAzar(1800, 3400), 900, 0.2, { espera: 0.15 + i * 0.07 }); },
  'mania-maza'() { garganta(66, 110, 0.8, { boca: 380, ronca: 15, fuerza: 0.6 }); aire(0.8, 200, 800, 0.25, 0.4, 1.5); },
  'cae-maza'() { golpe(38, 1); golpe(56, 0.8, 0.04); soplido(0.5, 1500, 80, 0.75); for (let i = 0; i < 5; i++) golpe(alAzar(110, 160), 0.3, 0.15 + i * 0.07); },
  'mania-lamento'() { garganta(230, 370, 1.1, { boca: 1000, ronca: 28, fuerza: 0.4 }); },
  'cae-lamento'() { garganta(400, 190, 1.3, { boca: 1150, ronca: 30, fuerza: 0.5 }); garganta(300, 150, 1.4, { boca: 820, ronca: 24, fuerza: 0.35, espera: 0.05 }); soplido(1, 2400, 300, 0.35); },
  'mania-latigo'() { for (let i = 0; i < 3; i++) aire(0.22, 400, 1700, 0.22, i * 0.28, 2); },
  'cae-latigo'() { soplido(0.04, 6500, 900, 0.75); golpe(150, 0.45); aire(0.25, 3200, 500, 0.3, 0.02, 2); },
  'mania-tajo'() { metal(82, 0.9, 0.12); aire(1, 180, 900, 0.3, 0.3, 1.5); garganta(56, 84, 0.9, { boca: 280, ronca: 10, fuerza: 0.5 }); },
  'cae-tajo'() { aire(0.16, 3600, 500, 0.6, 0, 1.5); golpe(44, 0.95, 0.06); metal(104, 0.7, 0.2, 0.06); soplido(0.3, 1800, 100, 0.6, { espera: 0.06 }); },
  'mania-palada'() { soplido(0.4, 2800, 800, 0.35, { paso: 'bandpass', q: 1.4 }); aire(0.5, 300, 1200, 0.25, 0.5, 2); },
  'cae-palada'() { metal(136, 0.4, 0.2); golpe(60, 0.75); for (let i = 0; i < 6; i++) soplido(0.08, alAzar(700, 1100), 200, 0.3, { espera: 0.08 + i * 0.05 }); },
  'mania-alabarda'() { metal(96, 1, 0.14); golpe(58, 0.5); golpe(58, 0.5, 0.4); golpe(58, 0.5, 0.8); },
  'cae-alabarda'() { aire(0.2, 800, 4200, 0.55, 0, 2); golpe(40, 0.95, 0.08); metal(128, 1.1, 0.24, 0.08); soplido(0.4, 2600, 90, 0.6, { espera: 0.08 }); },
  // Queda libre: la sombra se le va, un suspiro, y prende algo tibio.
  guardianLibre() { aire(1.5, 1600, 200, 0.4, 0, 2); garganta(150, 96, 1.4, { boca: 700, ronca: 16, fuerza: 0.3, espera: 0.5 }); soplido(1.6, 180, 1900, 0.35, { espera: 1.3 }); acorde([98, 147, 196, 247], 2.2, 0.13, 0.14); },
});

// Los que faltaban: las bombas de luz, los pozos, y avisos que antes solo se leían.
Object.assign(SONIDOS, {
  // La bolita: sale con un soplo, pica como una piedra tibia, y al abrirse es un golpe de aire que deja la nube flotando.
  bombaTira() { aire(0.24, 500, 2200, 0.32, 0, 1.4); golpe(96, 0.22); },
  bombaRebota() { golpe(alAzar(105, 135), 0.36); soplido(0.06, 1700, 350, 0.26); chispas(2, 0.02, 0.04, 0.1); },
  bombaExplota() { golpe(54, 0.75); soplido(0.45, 5200, 260, 0.55); soplido(1.9, 420, 2100, 0.2, { espera: 0.15 }); chispas(7, 0.08, 0.08, 0.13); },
  // Se abre una cueva en la pared: cascotes, y algo que respira adentro.
  madriguera() { for (let i = 0; i < 6; i++) { const e = i * 0.11 + alAzar(0, 0.05); golpe(alAzar(75, 140), 0.4 - i * 0.04, e); soplido(0.08, alAzar(900, 1900), 220, 0.28, { espera: e }); } garganta(74, 46, 1.4, { boca: 320, ronca: 11, fuerza: 0.45, espera: 0.7 }); },
  // Se queda sin aire: una bocanada, el cuerpo que cae y dos latidos lejos.
  mareado() { aire(0.5, 1500, 350, 0.45, 0, 1.6); golpe(58, 0.8, 0.45); soplido(0.3, 700, 90, 0.4, { espera: 0.45 }); golpe(44, 0.4, 1.1); golpe(41, 0.3, 1.32); },
  // Empieza la cuenta: un parche hondo, tres veces, cada vez más lejos.
  cuentaCalma() { [0, 0.75, 1.5].forEach((e, i) => { golpe(50, 0.65 - i * 0.16, e); soplido(0.3, 380, 70, 0.3 - i * 0.07, { espera: e }); }); aire(2.2, 260, 700, 0.14, 0.2, 2); },
  ellaEspera() { aire(1.9, 1700, 260, 0.32, 0, 3); garganta(205, 132, 1.7, { boca: 900, ronca: 13, fuerza: 0.24, espera: 0.35 }); golpe(44, 0.55, 1.5); },
  salida() { soplido(1.7, 140, 1500, 0.36); golpe(48, 0.6); garganta(58, 44, 1.6, { boca: 260, ronca: 8, fuerza: 0.3, espera: 0.25 }); },
  // Después del rugido del que muere: el polvo que se asienta y un acorde ancho.
  dragonVencido() { golpe(40, 0.9, 1.7); soplido(2.2, 260, 2300, 0.32, { espera: 1.8 }); [131, 196, 262, 330].forEach((f, i) => nota(f, f * 0.99, 2.2, { fuerza: 0.14, espera: 2 + i * 0.16 })); },
  // Los pozos: el agua negra que se mueve, lo que sube, y el fondo que queda seco.
  pozoDespierta() { golpe(34, 1); soplido(2.4, 90, 620, 0.55); garganta(50, 32, 2.4, { boca: 210, ronca: 7, fuerza: 0.7, espera: 0.4 }); for (let i = 0; i < 7; i++) aire(0.1, alAzar(260, 420), alAzar(600, 900), 0.22, 0.3 + i * 0.22, 6); },
  pozoOleada() { golpe(40, 0.85); soplido(1.1, 110, 950, 0.45); [0.35, 0.6, 0.8].forEach((e) => garganta(alAzar(62, 96), 44, 0.8, { boca: 380, ronca: 17, fuerza: 0.38, espera: e })); },
  pozoVencido() { soplido(1.7, 1300, 60, 0.5); for (let i = 0; i < 5; i++) aire(0.12, alAzar(700, 1000), 260, 0.2, i * 0.2, 6); golpe(46, 0.7, 1.4); },
  esenciasLlenas() { golpe(84, 0.32); aire(0.35, 900, 300, 0.24, 0.04, 2); },
});

for (const arma of ['baston', 'vara', 'cetro']) SONIDOS[`chispa-${arma}Da`] = () => { if (!grabacion('arma-pega', 0.5, 0.08)) return SONIDOS.chispaDa(); SONIDOS[`chispa-${arma}`](); };

// Los que se eligieron de oído entre varios: ya vienen mezclados (grabados.js). Los de arriba quedan para cuando no se pudieron bajar.
const ELEGIDOS = { 'poder-destello': 0.9, 'poder-onda': 1, 'poder-amanecer': 1, 'poder-lanza': 0.9, 'poder-abanico': 0.8, 'poder-desafio': 0.9, 'poder-firme': 1, 'poder-paso': 0.9, 'poder-velo': 0.8, 'poder-aliento': 0.8, 'poder-respiro': 0.8, 'poder-serena': 0.7, 'poder-bendicion': 0.8, 'poder-sol': 1, 'dios-sol': 1.1, 'dios-manantial': 1, 'dios-meteoro': 1 };
for (const [nombre, fuerza] of Object.entries(ELEGIDOS)) { const fabricado = SONIDOS[nombre]; SONIDOS[nombre] = () => grabacion(nombre, fuerza) || fabricado(); }

const PAUSA = { 'peligro-rayo': 0.18, 'peligro-veneno': 0.15, nubeCarga: 0.8, pisaCharco: 0.6, esenciasLlenas: 1.5, madriguera: 0.6, obraLista: 0.25, golpe: 0.16, golpeMuro: 0.22, cuerpo: 0.4, golpeEscudo: 0.2, golpeNucleo: 0.35, explosion: 0.09, comboHielo: 0.12, comboArde: 0.15, 'rara-luz': 0.4, 'rara-temblor': 0.4, 'rara-espanto': 0.5, espada: 0.08, tajoGuerrero: 0.3, golpeGuerrero: 0.35, guerreroCae: 0.4, recluta: 0.5, pareja: 0.6, destruida: 0.25, balaRota: 0.1, suelto: 1.5, nivel: 0.3 };
const LEJOS_SE_OYE = new Set(['dragonVencido', 'pozoDespierta', 'pozoOleada', 'pozoVencido', 'impactoMeteoro', 'mania-eclipse', 'eclipseCae', 'parteFaro', 'armador', 'duenoSale', 'duenoPierde', 'duenoCae', 'guardianLibre', 'nucleoFuerte', 'provocada', 'puerta', 'llavera', 'mano', 'manoSeVa', 'espejoRoto', 'rayoLlega', 'eternaRinde', 'eternaSeSuelta', 'eternaEncerrada', 'eternaEspera', 'eternaDespierta', 'despertar', 'hoguera', 'noche', 'dia', 'meteorito', 'oleadaPiedra', 'hordaNucleo', 'tandaPiedra', 'mareaAviso', 'mareaSale', 'hordaAviso', 'hordaSale', 'hordaVencida', 'oleadaVencida', 'piedraAviso', 'piedraRota', 'heroeCae', 'heroeVuelve', 'heroeLibre', 'mision', 'nivelHeroe', 'alas', 'alasPerdidas', 'destruida', 'golpeNucleo', 'renace', 'portal', 'regreso', 'ellaDespierta', 'cueva', 'faltanChispas', 'dragonDespierta', 'muerteDragon', 'chispas']);

const PESADOS = new Set(['muerteJefe', 'muerteSemi', 'muerteBlindado', 'muerteGargola', 'muerteGuiverno', 'muerteDragon']);

function nombrar(e, estado) {
  if (e.tipo === 'fin') return e.fase;
  if (e.tipo === 'mania') return `mania-${e.que}`;
  if (e.tipo === 'peligroCae') return `peligro-${e.que}`;
  if (e.tipo === 'lluviaCae' && e.que) return `cae-${e.que}`;
  if (e.tipo === 'muerte' && ENEMIGOS[e.que]?.guardian) return 'muerteJefe';
  if (e.tipo === 'muerte' && ENEMIGOS[e.que]?.semi) return 'muerteSemi';
  if (e.tipo === 'muerte') return `muerte${e.que[0].toUpperCase()}${e.que.slice(1)}`;
  if (e.tipo === 'golpe') return e.x === estado.nucleo.x && e.y === estado.nucleo.y ? 'golpeNucleo' : e.escudo ? 'golpeEscudo' : CONSTRUCCIONES[e.que]?.familia === 'muro' ? 'golpeMuro' : 'golpe';
  if (e.tipo === 'espada') return `${e.tira === 'flecha' ? 'flecha' : e.tira === 'magia' ? `chispa-${['vara', 'cetro'].includes(e.con) ? e.con : 'baston'}` : e.con === 'mazo' || e.con === 'espadon' ? 'mazazo' : 'espada'}${e.pega ? 'Da' : ''}`;
  if (e.tipo === 'campoGolpe' && e.roto) return 'campoRoto';
  if (e.tipo === 'golpeHeroe' && e.parado) return 'parado';
  if (e.tipo === 'golpeHeroe' && e.cubierto) return 'escudo';
  if (e.tipo === 'impacto') return e.que === 'meteoro' ? 'impactoMeteoro' : ''; // el que cae solo ya trae su golpe en 'meteorito'
  if (e.tipo === 'ruido' && e.nivel === 2) return 'despertar';
  if (e.tipo === 'poder') return `poder-${e.id}`;
  if (e.tipo === 'dios') return `dios-${e.que}`;
  if (e.tipo === 'rara') return `rara-${e.que}`;
  return e.tipo;
}

/**
 * Lo que pasó en este cuadro. Cada clase suena una vez, desde el lugar más cercano a donde se mira, y con una pausa
 * para que cien flechas no sean cien ruidos. `oido`: { x, y, alcance } en casillas.
 */
export function sonarEventos(eventos, estado, oido) {
  const ahora = performance.now();
  const lento = ahora - cuadroAnterior > CUADRO_LENTO;
  cuadroAnterior = ahora;
  if (!eventos.length || !preparar()) return;
  const clases = new Map(); // nombre -> la más cercana
  for (const e of eventos) {
    const nombre = e.tipo === 'disparo' ? `tiro-${e.que}` : nombrar(e, estado);
    const d = e.x === undefined ? 0 : Math.hypot(e.x - oido.x, e.y - oido.y);
    if (d < (clases.get(nombre)?.d ?? EN_TODOS_LADOS)) clases.set(nombre, { d, dx: e.x === undefined ? 0 : e.x - oido.x });
  }
  for (const [nombre, { d, dx }] of clases) {
    ubicar(d, dx, oido, LEJOS_SE_OYE.has(nombre) ? 0.2 + 0.4 * Math.min(1, cercania(oido)) : 0);
    if (nivel < 0.05 || (lento && voces > VOCES_LENTO && !LEJOS_SE_OYE.has(nombre) && !nombre.startsWith('poder-'))) continue; // el poder que tiró quien juega se oye siempre
    if (nombre.startsWith('tiro-')) uno(nombre, TIROS[nombre.slice(5)], PAUSA_TIRO[nombre.slice(5)] ?? 0.14);
    else uno(nombre, SONIDOS[nombre], PAUSA[nombre] ?? (nombre.startsWith('muerte') ? 0.14 : 0.05));
    if (nombre.startsWith('muerte')) uno('cuerpo', () => grabacion('muere', PESADOS.has(nombre) ? 1.1 : 0.5), PAUSA.cuerpo); // debajo de su voz, el cuerpo que cae
  }
  [nivel, lado] = [1, 0];
}

let proximoRuido = 8;
let andado = 0;
let antes = null;
/** Lo que suena solo: ruidos en la oscuridad, los pasos del héroe, su respiración y la alarma del Núcleo. */
export function ambientar(segundos, estado) {
  if (!activo || !ctx || ctx.state !== 'running') return;
  if (!estado.amanecio && (proximoRuido -= segundos) < 0) {
    const cerca = Math.min(1, estado.enemigos.length / 15);
    proximoRuido = alAzar(5, 14) * (1 - cerca * 0.5);
    [nivel, lado] = [alAzar(0.35, 0.9), alAzar(-0.9, 0.9)];
    SONIDOS[EN_LO_OSCURO[Math.floor(Math.random() * EN_LO_OSCURO.length)]]();
    [nivel, lado] = [1, 0];
  }
  const h = estado.heroe;
  if (h && !h.cautivo && !h.muertoHasta) {
    const d = antes ? Math.hypot(h.x - antes.x, h.y - antes.y) : 0;
    antes = { x: h.x, y: h.y };
    if (d < 2) andado += d;
    if (andado > (h.volando ? 2.2 : h.primera ? 1.3 : 0.95)) { // con sus ojos, al compás del vaivén de la vista
      andado = 0;
      if (h.volando) SONIDOS.aletazo();
      else SONIDOS.paso(estado.huella ? 'cueva' : estado.modo === 'expansion' ? biomaEn(estado, Math.round(h.x), Math.round(h.y)) : 'pradera');
    }
    if (h.saltaHasta > estado.tiempo) uno('salto', SONIDOS.salto, 0.6);
    if (apuroDeVida(h, atributosHeroe(h))) uno('latido', SONIDOS.latido, 12);
    if (h.enSombra) uno('respira', SONIDOS.respira, 3.2);
  }
  if (estado.nucleo.vida > 0 && estado.nucleo.vida < atributos(estado.nucleo).vidaMax * 0.35) uno('alarma', SONIDOS.alarma, 4);
}
