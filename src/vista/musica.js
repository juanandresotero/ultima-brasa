// Música de fondo fabricada en el momento: un zumbido grave, viento y notas sueltas con eco.
// Tiene tres temas: la calma, el ataque (viene una tanda grande) y la marea (viene algo enorme). Dentro de la calma, con
// unos pocos enemigos sube la tensión: se abre el zumbido y aparece un latido.
import { audio } from './sonido.js';

const VOLUMEN = 0.6;
const NOTAS = [220, 233.08, 261.63, 329.63, 349.23, 440, 466.16, 523.25, 622.25, 659.25]; // la menor con segunda bemol y tritono
let activa = leer() !== 'no';
let nodos = null;
let sonando = false;
let tension = 0;
let tema = 0;
let bajaEn = 0; // cuándo puede volver a uno más tranquilo
const SOSTIENE = 6; // segundos: que no entre y salga con cada enemigo que cae

function leer() {
  try { return localStorage.getItem('musica'); } catch { return null; }
}

export const musicaActiva = () => activa;

export function alternarMusica() {
  activa = !activa;
  try { localStorage.setItem('musica', activa ? 'si' : 'no'); } catch { /* sin permiso para recordar: vale solo por ahora */ }
  if (activa) arrancar();
  else if (nodos) {
    sonando = false;
    nodos.volumen.gain.setTargetAtTime(0, nodos.ctx.currentTime, 0.4);
  }
}

/** 0 = calma, 1 = te están atacando en serio. */
export function tensar(valor) {
  tension = valor;
}

/** Elige el tema según el peligro: 0, calma; 1, ataque; 2, marea. Sube al instante y baja de a poco. */
export function ponerTema(grado) {
  const ahora = performance.now() / 1000;
  if (grado >= tema) bajaEn = ahora + SOSTIENE;
  if (grado > tema || ahora > bajaEn) tema = grado;
}
export const temaActual = () => tema;

/** Volumen real que está saliendo (0 = silencio). Solo para las pruebas. */
export function nivelMusica() {
  if (!nodos) return 0;
  const datos = new Float32Array(nodos.medidor.fftSize);
  nodos.medidor.getFloatTimeDomainData(datos);
  return Math.sqrt(datos.reduce((s, v) => s + v * v, 0) / datos.length);
}

// Los navegadores solo dejan sonar después de un clic o una tecla.
function arrancar() {
  if (!activa || sonando) return;
  const ctx = audio();
  nodos ??= armar(ctx);
  sonando = true;
  nodos.volumen.gain.setTargetAtTime(VOLUMEN, ctx.currentTime, 2.5);
}
for (const evento of ['pointerdown', 'keydown']) addEventListener(evento, arrancar);

function armar(ctx) {
  const nodo = (tipo, valores, destino) => {
    const n = ctx[`create${tipo}`]();
    for (const [k, v] of Object.entries(valores)) (n[k] instanceof AudioParam ? (n[k].value = v) : (n[k] = v));
    if (destino) n.connect(destino);
    if (n.start) n.start();
    return n;
  };
  const medidor = nodo('Analyser', { fftSize: 2048 }, ctx.destination);
  const volumen = nodo('Gain', { gain: 0 }, medidor);

  // Eco largo, para que las notas queden flotando.
  const eco = nodo('Gain', { gain: 1 }, volumen);
  const demora = nodo('Delay', { delayTime: 0.47 }, volumen);
  const retorno = nodo('Gain', { gain: 0.55 }, demora);
  eco.connect(demora);
  demora.connect(nodo('BiquadFilter', { type: 'lowpass', frequency: 1700 }, retorno));

  // Zumbido: dos notas graves casi iguales que "baten" entre sí.
  const grave = nodo('BiquadFilter', { type: 'lowpass', frequency: 170, Q: 3 }, nodo('Gain', { gain: 0.12 }, volumen));
  for (const [type, frequency] of [['sawtooth', 55], ['sawtooth', 55.35], ['triangle', 110.2]]) nodo('Oscillator', { type, frequency }, grave);
  nodo('Oscillator', { frequency: 0.07 }, nodo('Gain', { gain: 55 }, grave.frequency));

  // Una nota que desafina y va y viene sola.
  const agria = nodo('Gain', { gain: 0 }, volumen);
  nodo('Oscillator', { frequency: 116.54 }, agria);
  nodo('Oscillator', { frequency: 0.031 }, nodo('Gain', { gain: 0.045 }, agria.gain));

  // Viento.
  const ruido = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const muestras = ruido.getChannelData(0);
  for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1;
  const silbido = nodo('BiquadFilter', { type: 'bandpass', frequency: 520, Q: 0.9 }, nodo('Gain', { gain: 0.05 }, volumen));
  nodo('BufferSource', { buffer: ruido, loop: true }, silbido);
  nodo('Oscillator', { frequency: 0.09 }, nodo('Gain', { gain: 260 }, silbido.frequency));

  const tono = (frecuencia, cuando, sube, dura, fuerza, destino, cae = 0) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(frecuencia, cuando);
    if (cae) o.frequency.exponentialRampToValueAtTime(cae, cuando + dura);
    else o.detune.linearRampToValueAtTime(-30, cuando + dura); // se va cayendo de a poco: inquieta
    g.gain.setValueAtTime(0.0001, cuando);
    g.gain.exponentialRampToValueAtTime(fuerza, cuando + sube);
    g.gain.exponentialRampToValueAtTime(0.0001, cuando + dura);
    o.connect(g).connect(destino);
    o.start(cuando);
    o.stop(cuando + dura);
  };
  // Los temas de pelea se tocan por pasos: cada letra o número es una corchea.
  const pelea = nodo('Gain', { gain: 0.55 }, volumen);
  const filo = nodo('BiquadFilter', { type: 'lowpass', frequency: 900, Q: 2 }, pelea);
  const nota = (type, frecuencia, cuando, dura, fuerza, destino) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = frecuencia;
    g.gain.setValueAtTime(0.0001, cuando);
    g.gain.exponentialRampToValueAtTime(fuerza, cuando + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, cuando + dura);
    o.connect(g).connect(destino);
    o.start(cuando);
    o.stop(cuando + dura);
  };
  const aire = (cuando, dura, frequency, fuerza) => {
    const f = ctx.createBufferSource();
    const b = ctx.createBiquadFilter();
    const g = ctx.createGain();
    f.buffer = ruido;
    Object.assign(b, { type: 'bandpass' });
    b.frequency.value = frequency;
    g.gain.setValueAtTime(fuerza, cuando);
    g.gain.exponentialRampToValueAtTime(0.0001, cuando + dura);
    f.connect(b).connect(g).connect(pelea);
    f.start(cuando, Math.random() * 2, dura);
  };
  const bombo = (t, fuerza) => tono(105, t, 0.005, 0.26, fuerza, pelea, 36);
  const caja = (t, fuerza) => { aire(t, 0.16, 1700, fuerza); tono(190, t, 0.004, 0.12, fuerza * 0.5, pelea, 110); };
  const TEMAS = {
    // Tambores de marcha y un bajo que insiste: hay que ir a mirar.
    1: { corchea: 0.29, tocar(i, t) {
      if ('x..x..x.x..x.xx.'[i % 16] === 'x') bombo(t, i % 8 ? 0.5 : 0.8);
      if (i % 8 === 4) caja(t, 0.3);
      if (i % 2) aire(t, 0.05, 6500, 0.07);
      nota('sawtooth', [55, 55, 65.41, 58.27][Math.floor(i / 16) % 4] * (i % 8 === 6 ? 1.5 : 1), t, 0.24, i % 2 ? 0.1 : 0.2, filo);
      if (i % 4 === 0) nota('triangle', [220, 233.08, 261.63, 233.08][(i / 4) % 4] * 2, t, 0.5, 0.09, eco);
    } },
    // Más del doble de golpes, acordes que chocan y una sirena: es ahora o nunca.
    2: { corchea: 0.2, tocar(i, t) {
      if (i % 2 === 0) bombo(t, i % 8 ? 0.7 : 1);
      if (i % 4 === 2 || i % 16 === 15) caja(t, 0.5);
      if (i % 16 > 11) tono(150 - (i % 4) * 22, t, 0.005, 0.2, 0.5, pelea, 60);
      nota('sawtooth', (i % 32 < 16 ? 55 : 58.27) * (i % 4 === 3 ? 2 : 1), t, 0.17, 0.26, filo);
      if (i % 8 === 0) for (const f of i % 32 < 16 ? [110, 155.56, 220, 233.08] : [116.54, 164.81, 233.08, 246.94]) nota('sawtooth', f, t, 1.1, 0.13, filo);
      if (i % 4 === 0) nota('square', i % 8 ? 587.33 : 622.25, t, 0.34, 0.035, eco);
    } },
  };
  let sonandoTema = 0;
  let paso = 0;
  let proximoPaso = 0;
  /** Deja anotados los pasos que vienen: si el juego se atrasa un momento, la música no se corta. */
  const marchar = (t) => {
    if (tema !== sonandoTema) {
      if (tema > sonandoTema) { bombo(t + 0.05, 1); aire(t + 0.05, 1.4, 500, 0.5); for (const f of [55, 82.41, 116.54]) nota('sawtooth', f, t + 0.05, 1.8, 0.2, filo); }
      sonandoTema = tema;
      [paso, proximoPaso] = [0, t + (tema ? 0.35 : 0)];
      filo.frequency.setTargetAtTime(tema === 2 ? 1700 : 850, t, 0.4);
    }
    if (!tema) return;
    if (proximoPaso < t - 0.3) proximoPaso = t + 0.05; // estuvo en pausa o en otra pestaña: no se pone al día de golpe
    for (; proximoPaso < t + 0.6; proximoPaso += TEMAS[tema].corchea) TEMAS[tema].tocar(paso++, proximoPaso);
  };
  let proximaNota = ctx.currentTime + 3;
  let proximoLatido = 0;
  setInterval(() => {
    if (!sonando || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    grave.frequency.setTargetAtTime(170 + tension * 230, t, 1.5);
    marchar(t);
    if (tema) proximaNota = t + 3; // los temas de pelea no llevan notas sueltas ni latido
    if (t >= proximaNota) {
      proximaNota = t + (4 + Math.random() * 7) * (1 - tension * 0.5);
      const f = NOTAS[Math.floor(Math.random() * NOTAS.length)];
      tono(f, t, 1.3, 6, 0.07, eco);
      tono(f * 2.01, t, 1.8, 5, 0.018, eco);
      if (Math.random() < 0.25) tono(f * 1.0595, t + 0.7, 1.3, 5, 0.045, eco); // un semitono arriba: choca
    }
    if (!tema && tension > 0.05 && t >= proximoLatido) {
      proximoLatido = t + 1.3 - tension * 0.5;
      tono(62, t, 0.02, 0.22, 0.5 * tension + 0.1, volumen, 36);
      tono(58, t + 0.24, 0.02, 0.2, 0.3 * tension + 0.06, volumen, 34);
    }
  }, 250);
  return { ctx, volumen, medidor };
}
