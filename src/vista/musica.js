// La música de fondo: qué pieza suena y cuándo se pasa a otra. Las grabadas están en pistas.js; si alguna falta, la toca la orquesta fabricada (temas.js y orquesta.js).
import { Orquesta } from './orquesta.js';
import { Pistas } from './pistas.js';
import { TEMAS } from './temas.js';
import { claveDe } from './personajes.js';

const VOLUMEN = 0.3; // de fondo: lo que pasa en el juego se tiene que oír por encima
const FABRICADA = 1; // la orquesta, al lado de las grabadas
const SOSTIENE = 5; // segundos que tiene que durar una situación más tranquila para cambiar de pieza
const ADELANTO = 1.1; // segundos de notas ya anotadas: si el juego se atrasa un momento, la música no se corta
const DURA_MUESTRA = 20;
const SUAVE = 0.32; // qué parte del volumen queda mientras hay algo para leer
const [BAJA, SUBE] = [0.7, 1.1]; // segundos: a este paso se va acercando. Tarda unas tres veces eso en llegar: nunca de golpe
const PAUSA = 0.35; // lo mismo, en pausa: se aleja en un segundo, y vuelve igual
const EN_ESPERA = 0.3; // qué parte del volumen queda en pausa
const [LEJANA, ABIERTA] = [520, 20000]; // en pausa se oye como de atrás de una puerta: solo lo de abajo de estos hercios. Nada de hacerla más lenta
let baja = false;
let detenido = false; // el juego
let enPausa = false; // la música: con el juego detenido, salvo que se esté probando una pieza
let activa = leer() !== 'no';
let equipo = null;
let sonando = false;
let parlante = null;
/** La música tiene su propio equipo de sonido, con mucha más reserva que los golpes: nadie nota si sale un instante después, y cuando la PC viene cargada no se arrastra. */
function audio() {
  if (!parlante) {
    parlante = new AudioContext({ latencyHint: 0.4 });
    document.addEventListener('visibilitychange', () => (document.hidden ? parlante.suspend() : parlante.resume()));
  }
  if (parlante.state === 'suspended' && !document.hidden) parlante.resume();
  return parlante;
}
let tension = 0; // la que suena: se acerca de a poco a la pedida
let pedida = 0;
const [SE_TENSA, SE_AFLOJA] = [0.3, 0.05]; // parte del camino que recorre cada vuelta (5 por segundo): se tensa en un segundo y afloja en varios
let tema = 'portada';
let candidata = null;
let muestra = null; // la que se está escuchando desde la ayuda

function leer() {
  try { return localStorage.getItem(claveDe('musica')); } catch { return null; }
}

const probando = () => muestra?.hasta > performance.now(); // si se está probando una pieza en la ayuda, se tiene que oír bien

export const musicaActiva = () => activa;

export function alternarMusica() {
  activa = !activa;
  try { localStorage.setItem(claveDe('musica'), activa ? 'si' : 'no'); } catch { /* sin permiso para recordar: vale solo por ahora */ }
  if (activa) arrancar();
  else if (equipo) {
    sonando = false;
    equipo.perilla.gain.setTargetAtTime(0, equipo.ctx.currentTime, 0.4);
  }
}

/** Mientras se lee o se elige algo la música queda atrás, y después vuelve. Se puede pedir en cada cuadro: solo hace algo cuando cambia. */
export function apaciguar(leyendo) {
  const si = leyendo && !probando();
  if (si === baja) return;
  baja = si;
  if (sonando) equipo.perilla.gain.setTargetAtTime(volumenDeseado(), equipo.ctx.currentTime, si ? BAJA : SUBE);
}
const volumenDeseado = () => VOLUMEN * (enPausa ? EN_ESPERA : baja ? SUAVE : 1);

/** El juego está en pausa, o siguió. Se puede pedir en cada cuadro: solo hace algo cuando cambia. */
export function alejarEnPausa(pausa) {
  detenido = pausa;
  const si = pausa && !probando();
  if (si === enPausa) return;
  enPausa = si;
  if (!equipo) return;
  equipo.puerta.frequency.setTargetAtTime(si ? LEJANA : ABIERTA, equipo.ctx.currentTime, PAUSA);
  if (sonando) equipo.perilla.gain.setTargetAtTime(volumenDeseado(), equipo.ctx.currentTime, PAUSA);
}

/** 0 = calma, 1 = te están atacando en serio. */
export function tensar(valor) {
  pedida = valor;
}

/** Pide la pieza de una situación (las de TEMAS). Lo que urge más entra al instante; lo más tranquilo espera a que dure. */
export function ponerTema(cual, ahora = performance.now() / 1000) {
  if (cual !== 'portada' && !detenido) muestra = null; // empezó a jugar: manda lo que pasa
  if (cual === tema) { candidata = null; return; }
  const yaMismo = TEMAS[cual].urge > TEMAS[tema].urge || cual === 'portada' || tema === 'portada';
  if (!yaMismo) {
    if (candidata?.cual !== cual) candidata = { cual, desde: ahora };
    if (ahora - candidata.desde < SOSTIENE) return;
  }
  tema = cual;
  candidata = null;
}
export const temaActual = () => (muestra && muestra.hasta > performance.now() ? muestra.cual : tema);

/** Deja escuchar una pieza un rato, sin esperar a que pase en el juego. */
export function probarTema(cual) {
  if (!activa) alternarMusica();
  muestra = { cual, hasta: performance.now() + DURA_MUESTRA * 1000 };
}

/** Volumen real que está saliendo (0 = silencio). Solo para las pruebas. */
export function nivelMusica() {
  if (!equipo) return 0;
  const datos = new Float32Array(equipo.medidor.fftSize);
  equipo.medidor.getFloatTimeDomainData(datos);
  return Math.sqrt(datos.reduce((s, v) => s + v * v, 0) / datos.length);
}

// Los navegadores solo dejan sonar después de un clic o una tecla.
function arrancar() {
  if (!activa || sonando) return;
  const ctx = audio();
  equipo ??= armar(ctx);
  sonando = true;
  equipo.perilla.gain.setTargetAtTime(volumenDeseado(), ctx.currentTime, 1.5);
}
// En la apertura no: ahí entra al tocar la brasa, y no antes.
for (const evento of ['pointerdown', 'keydown']) addEventListener(evento, () => { if (!document.body.classList.contains('en-apertura')) arrancar(); });
/** Para quien sabe que ya se puede sonar sin esperar un toque (la apertura). */
export const despertarMusica = arrancar;

function armar(ctx) {
  const medidor = ctx.createAnalyser();
  medidor.fftSize = 2048;
  const tope = ctx.createDynamicsCompressor(); // los golpes de las peleas no saturan
  medidor.connect(tope).connect(ctx.destination);
  const perilla = ctx.createGain();
  perilla.gain.value = 0;
  const puerta = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: enPausa ? LEJANA : ABIERTA, Q: 0.4 });
  perilla.connect(puerta).connect(medidor);
  const pistas = new Pistas(ctx, perilla);
  pistas.bajar(temaActual);
  let orquesta = null; // se arma recién si hay que tocar una pieza sin grabar
  let suena = null; // { cual } si es grabada; si no, { cual, banda, paso, proximo }

  const entrar = (cual, t) => {
    const { nivel, entra, golpe } = TEMAS[cual];
    pistas.salir(golpe ? 0.8 : 3);
    if (suena?.banda) {
      const { banda } = suena;
      banda.callar(t, golpe ? 0.5 : 2.5);
      setTimeout(() => banda.soltar(), 7000);
    }
    if (pistas.tiene(cual)) {
      orquesta?.volumen.gain.setTargetAtTime(0, t, 0.8);
      pistas.entrar(cual, golpe ? 0.5 : 3);
      suena = { cual };
      return;
    }
    orquesta ??= new Orquesta(ctx, perilla);
    orquesta.volumen.gain.setTargetAtTime(FABRICADA, t, 0.5);
    const banda = orquesta.banda(nivel);
    if (golpe) { banda.bombo(t + 0.05, 1); banda.aire(t + 0.05, 1.4, 500, 0.4); }
    suena = { cual, banda, paso: 0, proximo: t + entra };
  };

  setInterval(() => {
    if (ctx.state !== 'running') return;
    if (!sonando) { if (suena && !suena.banda) { pistas.salir(1); suena = null; } return; }
    const t = ctx.currentTime;
    const cual = temaActual();
    if (suena?.cual !== cual) {
      if (pistas.tiene(cual) === undefined) return; // está bajando: mientras tanto sigue la que venía
      entrar(cual, t);
    }
    tension += (pedida - tension) * (pedida > tension ? SE_TENSA : SE_AFLOJA);
    if (!suena.banda) return;
    const { paso, fondo, tocar } = TEMAS[cual];
    orquesta.acomodar(fondo, tension, t);
    if (suena.proximo < t - 0.3) suena.proximo = t + 0.05; // estuvo en pausa o en otra pestaña: no se pone al día de golpe
    for (; suena.proximo < t + ADELANTO; suena.proximo += paso) tocar(suena.banda, suena.paso++, suena.proximo, tension);
  }, 200);
  return { ctx, perilla, puerta, medidor, pistas };
}
