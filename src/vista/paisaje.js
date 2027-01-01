// El fondo sonoro de cada lugar: viento, grillos, ranas, arena, agua y fuego, según lo que hay alrededor de donde se escucha.
// Al acercar la cámara suena más fuerte y al alejarla se pierde. Son grabaciones de la naturaleza del Servicio de Parques Nacionales de Estados Unidos
// (nps.gov), de dominio público. Si alguna no se puede bajar, se fabrica (CAMAS).
import { CONSTRUCCIONES } from '../datos.js';
import { dentro } from '../reglas/estado.js';
import { daLuz, iluminada } from '../reglas/luz.js';
import { biomaEn } from '../reglas/mundo.js';
import { cercania, MUY_CERCA, sonarEn, sonidoActivo, taller } from './sonido.js';

const CADA = 0.35; // segundos entre una escucha y otra
const SUAVE = 0.7; // segundos que tarda en llegar al volumen nuevo
const RADIO = 13; // casillas alrededor que se escuchan, como mucho
const AGUA = 2;

/** Ruido por un filtro; `mece` lo hace subir y bajar: [veces por segundo, cuánto] en el tono y en la fuerza. */
function aire(t, sale, { paso = 'bandpass', hz, q = 1, fuerza, tono, vaiven }) {
  const { ctx, ruido } = t;
  const fuente = ctx.createBufferSource();
  Object.assign(fuente, { buffer: ruido, loop: true });
  const filtro = ctx.createBiquadFilter();
  filtro.type = paso; filtro.frequency.value = hz; filtro.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = fuerza;
  fuente.connect(filtro).connect(g).connect(sale);
  fuente.start(0, Math.random() * 2);
  if (tono) mecer(ctx, filtro.frequency, ...tono);
  if (vaiven) mecer(ctx, g.gain, ...vaiven);
}
function mecer(ctx, que, veces, cuanto, onda = 'sine') {
  const [o, g] = [ctx.createOscillator(), ctx.createGain()];
  o.type = onda; o.frequency.value = veces; g.gain.value = cuanto;
  o.connect(g).connect(que);
  o.start();
}
/** Un tono que se prende y se apaga: insectos, zumbidos. */
function canto({ ctx }, sale, { hz, onda = 'sine', fuerza, vaiven, tono }) {
  const [o, g] = [ctx.createOscillator(), ctx.createGain()];
  o.type = onda; o.frequency.value = hz; g.gain.value = fuerza;
  o.connect(g).connect(sale);
  o.start();
  for (const v of vaiven ?? []) { const otro = ctx.createGain(); otro.gain.value = 0.5; g.disconnect(); g.connect(otro).connect(sale); mecer(ctx, otro.gain, ...v); }
  if (tono) mecer(ctx, o.frequency, ...tono);
}

const CAMAS = {
  // Nada de tonos puros que se prenden y apagan: suenan a pitido de máquina. Los insectos son aire muy fino que tiembla.
  pradera(t, s) { aire(t, s, { hz: 480, fuerza: 0.22, tono: [0.11, 170], vaiven: [0.17, 0.09] }); aire(t, s, { hz: 4300, q: 9, fuerza: 0.035, tono: [0.23, 300], vaiven: [0.4, 0.03] }); },
  bosque(t, s) { aire(t, s, { paso: 'highpass', hz: 2600, fuerza: 0.075, vaiven: [0.21, 0.045] }); aire(t, s, { hz: 330, fuerza: 0.3, q: 1.4, tono: [0.07, 120], vaiven: [0.13, 0.12] }); },
  montania(t, s) { aire(t, s, { hz: 520, q: 7, fuerza: 0.75, tono: [0.09, 230], vaiven: [0.15, 0.35] }); aire(t, s, { hz: 210, q: 2, fuerza: 0.35, tono: [0.05, 70] }); },
  pantano(t, s) { aire(t, s, { paso: 'lowpass', hz: 260, fuerza: 0.3, vaiven: [0.1, 0.1] }); aire(t, s, { hz: 2750, q: 7, fuerza: 0.03, tono: [0.31, 400], vaiven: [0.27, 0.025] }); },
  desierto(t, s) { aire(t, s, { hz: 1500, q: 0.8, fuerza: 0.16, tono: [0.13, 800], vaiven: [0.19, 0.1] }); aire(t, s, { paso: 'highpass', hz: 5200, fuerza: 0.05, vaiven: [0.31, 0.035] }); aire(t, s, { hz: 300, q: 3, fuerza: 0.35, tono: [0.08, 110] }); },
  abismo(t, s) { canto(t, s, { hz: 46, onda: 'triangle', fuerza: 0.35, tono: [0.09, 3] }); canto(t, s, { hz: 48.7, onda: 'triangle', fuerza: 0.3 }); aire(t, s, { hz: 700, q: 9, fuerza: 0.3, tono: [0.05, 330], vaiven: [0.12, 0.22] }); },
  agua(t, s) { aire(t, s, { hz: 620, q: 0.9, fuerza: 0.22, tono: [0.37, 190], vaiven: [0.51, 0.08] }); aire(t, s, { hz: 1900, q: 2.5, fuerza: 0.06, tono: [1.7, 500], vaiven: [0.83, 0.04] }); },
  // La guerra en pausa: un retumbo muy bajo que se acerca y se aleja, y un murmullo de gente lejos. Solo aire, sin ninguna nota.
  guerra(t, s) { aire(t, s, { paso: 'lowpass', hz: 130, fuerza: 0.9, tono: [0.06, 45], vaiven: [0.11, 0.4] }); aire(t, s, { hz: 340, q: 1.6, fuerza: 0.12, tono: [0.05, 110], vaiven: [0.08, 0.07] }); },
  // El fuego no late parejo: un vaivén lento y otro más lento todavía, que no coinciden. Con uno solo y rápido sonaba a motor.
  fuego(t, s) { aire(t, s, { paso: 'lowpass', hz: 380, fuerza: 0.26, tono: [0.13, 90], vaiven: [0.47, 0.07] }); aire(t, s, { hz: 2400, q: 3, fuerza: 0.035, tono: [0.29, 500], vaiven: [1.3, 0.02] }); },
};

export class Paisaje {
  camas = new Map(); // nombre -> perilla de volumen
  falta = 0;

  /** `oido`: { x, y, alcance }, el mismo de los demás sonidos. Sin estado (en el menú) se calla. */
  avanzar(segundos, estado, oido) {
    if ((this.falta -= segundos) > 0) return;
    this.falta = CADA;
    const suena = estado && sonidoActivo() ? escuchar(estado, oido) : {};
    if (!Object.keys(suena).length && !this.camas.size) return;
    const t = taller();
    if (t.ctx.state !== 'running') return;
    for (const que of Object.keys(suena)) if (suena[que] > 0.01 && !this.camas.has(que)) this.camas.set(que, tender(t, que));
    for (const [que, perilla] of this.camas) perilla.gain.setTargetAtTime(suena[que] ?? 0, t.ctx.currentTime, SUAVE / 2);
    if (estado && sonidoActivo() && !oido.enPausa) trabajar(estado, oido); // en pausa nadie pica
  }
}

/** Un fondo suelto, fuera de la partida (la apertura). Devuelve su perilla de volumen, que arranca en cero. */
export const tenderCama = (cual) => tender(taller(), cual);

const EN_ESPERA = 0.5; // la guerra lejana de la pausa
const EN_LO_ALTO = 0.16; // el viento de cuando se mira desde bien arriba: es lo único que queda, y apenas
const SIN_GRABAR = new Set(['desierto', 'guerra']);
const bajadas = {}; // nombre -> promesa de su grabación
const grabada = (ctx, cual) => (bajadas[cual] ??= fetch(`src/sonidos/cama-${cual}.ogg`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((d) => ctx.decodeAudioData(d)));

function tender(t, cual) {
  const perilla = t.ctx.createGain();
  perilla.gain.value = 0;
  perilla.connect(t.salida);
  if (cual === 'altura') { // el mismo viento de la montaña, sin nada de silbido: un soplo grave y lejano
    const sordo = new BiquadFilterNode(t.ctx, { frequency: 420, Q: 0.3 });
    sordo.connect(perilla);
    grabada(t.ctx, 'montania').then((buffer) => { const fuente = new AudioBufferSourceNode(t.ctx, { buffer, loop: true, playbackRate: 0.75 }); fuente.connect(sordo); fuente.start(); }, () => CAMAS.montania(t, sordo));
  } else if (SIN_GRABAR.has(cual)) CAMAS[cual](t, perilla);
  else grabada(t.ctx, cual).then((buffer) => {
    const fuente = new AudioBufferSourceNode(t.ctx, { buffer, loop: true });
    fuente.connect(perilla);
    fuente.start(0, Math.random() * buffer.duration);
  }, () => CAMAS[cual](t, perilla));
  return perilla;
}

/** Cuánto de cada cosa hay alrededor, de 0 a 1, por lo cerca que se mira. */
export function escuchar(estado, oido) {
  const cerca = Math.min(1.2, cercania(oido) ** 1.3); // el fondo se pierde antes que los golpes: de lejos casi no se oye
  const r = Math.min(RADIO, oido.alcance);
  const suena = {};
  let total = 0;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const [x, y] = [Math.round(oido.x + (i * r) / 3), Math.round(oido.y + (j * r) / 3)];
    if (!dentro(estado, x, y)) continue;
    const pesa = 1 / (1 + Math.hypot(i, j)); // lo de más cerca cuenta más
    total += pesa;
    const zona = estado.huella ? 'abismo' : biomaEn(estado, x, y);
    suena[zona] = (suena[zona] ?? 0) + pesa;
    if (estado.terreno[y * estado.lado + x] === AGUA) suena.agua = (suena.agua ?? 0) + pesa * 2.2;
  }
  for (const que in suena) suena[que] = Math.min(1, suena[que] / total) * cerca;
  const llama = masCerca(estado.construcciones.filter(daLuz), oido, 8);
  if (llama) suena.fuego = (1 - llama.d / 8) ** 1.5 * cerca;
  if (!estado.huella) suena.altura = EN_LO_ALTO * Math.max(0, 1 - cercania(oido) / MUY_CERCA) ** 3; // en la cueva no hay cielo
  if (oido.enPausa) suena.guerra = EN_ESPERA; // se oye igual desde cualquier altura
  return suena;
}

function masCerca(lista, { x, y }, tope) {
  let mejor = null;
  for (const c of lista) { const d = Math.hypot(c.x - x, c.y - y); if (d < (mejor?.d ?? tope)) mejor = { c, d }; }
  return mejor;
}

/** Las minas que trabajan cerca se oyen picar. */
function trabajar(estado, oido) {
  const mina = masCerca(estado.construcciones.filter((c) => c.recurso && iluminada(estado, c.x, c.y)), oido, 9);
  if (mina) sonarEn('pico', mina.c, oido, 4 + Math.random() * 4); // cada tanto y sin compás: parejo cada dos segundos y medio era un martilleo
}
