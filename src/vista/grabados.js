// Los sonidos grabados: golpes, pasos y hierros de verdad, elegidos de oído. Son de Kenney (kenney.nl), de uso libre (CC0): "Impact Sounds" y "RPG Audio".
// El trueno, la manada, la lechuza y la bestia (un bisonte) los grabó el Servicio de Parques Nacionales de Estados Unidos, y son de dominio público.
// Cada uno se arma una sola vez, apenas prende el sonido: capas superpuestas, sin agudos donde hace falta y con el eco ya puesto. Después, tocarlo es
// soltar una grabación terminada, que casi no pesa. Mientras no estén listos (o si no se pudieron bajar), sonido.js fabrica los suyos.

// Cada capa: [grabación, velocidad, volumen, demora, tope de agudos en Hz]. `eco`: cuánta sala. `tomas`: cuántas versiones distintas se arman.
const RECETAS = {
  pasto: { eco: 0.05, tomas: 5, capas: [['footstep_grass', 0.9, 0.8, 0]] },
  piedra: { eco: 0.45, tomas: 5, capas: [['footstep_concrete', 0.6, 0.9, 0, 2200], ['impactSoft_medium', 0.5, 0.35, 0, 500]] },
  espada: { eco: 0.2, tomas: 4, capas: [['knifeSlice', 0.9, 0.8, 0], ['impactPunch_medium', 0.8, 0.7, 0.05]] },
  escudo: { eco: 0.25, tomas: 3, capas: [['impactPlate_heavy', 0.8, 0.8, 0]] },
  flecha: { eco: 0.12, tomas: 4, capas: [['impactPlank_medium', 1.2, 0.7, 0]] },
  canon: { eco: 0.4, tomas: 3, capas: [['impactSoft_heavy', 0.35, 1, 0, 500], ['impactPunch_heavy', 0.45, 1, 0, 1200]] },
  golpeMuro: { eco: 0.25, tomas: 5, capas: [['impactMining', 0.8, 0.8, 0]] },
  caeMuro: { eco: 0.35, tomas: 3, capas: [['impactPlank_medium', 0.5, 1, 0], ['impactWood_heavy', 0.6, 0.9, 0.12], ['impactPlank_medium', 0.8, 0.6, 0.27], ['impactWood_light', 0.8, 0.5, 0.42]] },
  muere: { eco: 0.25, tomas: 3, capas: [['impactPunch_heavy', 0.4, 1, 0, 1400], ['impactSoft_heavy', 0.35, 1, 0.35, 500]] },
  construir: { eco: 0.15, tomas: 3, capas: [['impactMining', 0.75, 0.6, 0], ['impactSoft_medium', 0.6, 0.8, 0.05, 900]] },
  porton: { eco: 0.5, tomas: 1, capas: [['creak', 0.35, 0.9, 0, 1800], ['impactPlate_heavy', 0.3, 0.9, 1.4, 900]] },
  alarma: { eco: 0.55, tomas: 1, capas: [['impactBell_heavy', 0.7, 0.8, 0]] },
  equipar: { eco: 0.12, tomas: 2, capas: [['drawKnife', 0.9, 0.8, 0]] },
  boton: { eco: 0.03, tomas: 3, capas: [['impactWood_light', 1.2, 0.45, 0]] },
  trueno: { eco: 0.1, tomas: 1, capas: [['trueno', 1, 1, 0]] },
  aullido: { eco: 0.3, tomas: 3, capas: [['aullido', 1, 1, 0]] },
  lechuza: { eco: 0.3, tomas: 1, capas: [['lechuza', 1, 1, 0]] },
  bestia: { eco: 0.25, tomas: 2, capas: [['bestia', 0.8, 1, 0]] },
};
const COLA = 2.2; // segundos de eco
const SILENCIO = 0.002; // de acá para abajo no se oye: ahí se corta la grabación

const listos = {}; // nombre -> sus tomas

/** Una toma cualquiera de ese sonido, o undefined si todavía no está. */
export const grabado = (nombre) => listos[nombre]?.[Math.floor(Math.random() * listos[nombre].length)];

/** Baja las grabaciones y arma los sonidos de a uno, con todas sus tomas juntas, sin frenar el juego. */
export async function prepararGrabados(ctx) {
  prepararPoderes(ctx);
  try {
    const r = await fetch('src/sonidos/golpes.json');
    if (!r.ok) return;
    const crudos = {};
    await Promise.all(Object.entries(await r.json()).map(async ([grupo, archivos]) => {
      crudos[grupo] = await Promise.all(archivos.map((a) => ctx.decodeAudioData(Uint8Array.from(atob(a), (l) => l.charCodeAt(0)).buffer)));
    }));
    const sala = armarSala(ctx.sampleRate);
    for (const [nombre, receta] of Object.entries(RECETAS)) {
      const tomas = await Promise.all(Array.from({ length: receta.tomas }, (_, i) => mezclar(ctx, receta, crudos, sala, i)));
      emparejar(tomas);
      listos[nombre] = tomas;
    }
  } catch { /* sin internet, o el navegador no sabe leerlas: quedan los fabricados */ }
}

/** Los de los poderes y las armas del mago vienen ya mezclados: solo hay que abrirlos. */
async function prepararPoderes(ctx) {
  try {
    const r = await fetch('src/sonidos/poderes.json');
    if (!r.ok) return;
    for (const [nombre, texto] of Object.entries(await r.json())) listos[nombre] = [desdeQueSuena(await ctx.decodeAudioData(Uint8Array.from(atob(texto), (l) => l.charCodeAt(0)).buffer))];
  } catch { /* igual que los golpes: quedan los fabricados */ }
}

const MUDO_AL_GRABAR = 0.24; // segundos: con esa espera se grabaron. Más no se saca: hay los que arrancan casi en silencio, y su golpe tiene que caer junto con el dibujo
/** Le saca el silencio de los dos lados. */
function desdeQueSuena(buffer) {
  const inicio = Math.min(buffer.getChannelData(0).findIndex((v) => Math.abs(v) > SILENCIO), Math.round(MUDO_AL_GRABAR * buffer.sampleRate));
  if (inicio <= 0) return recortar(buffer);
  const corto = new AudioBuffer({ length: buffer.length - inicio, sampleRate: buffer.sampleRate });
  corto.copyToChannel(buffer.getChannelData(0).subarray(inicio), 0);
  return recortar(corto);
}

/** El eco: ruido que se apaga y se va poniendo sordo. */
function armarSala(ritmo) {
  const sala = new AudioBuffer({ length: Math.floor(ritmo * COLA), sampleRate: ritmo });
  const d = sala.getChannelData(0);
  let y = 0;
  for (let i = 0; i < d.length; i++) {
    const k = i / d.length;
    y += (Math.random() * 2 - 1 - y) * (0.5 - 0.42 * k);
    d[i] = y * (1 - k) ** 3.2;
  }
  return sala;
}

async function mezclar(ctx, { eco, capas }, crudos, sala, toma) {
  const elegidas = capas.map(([grupo, ...resto]) => [crudos[grupo][toma % crudos[grupo].length], ...resto]);
  const dura = Math.max(...elegidas.map(([b, velocidad, , demora]) => demora + b.duration / velocidad)) + COLA;
  const mesa = new OfflineAudioContext(1, Math.ceil(dura * ctx.sampleRate), ctx.sampleRate);
  const reverbera = new ConvolverNode(mesa, { buffer: sala });
  reverbera.connect(new GainNode(mesa, { gain: eco * 0.9 })).connect(mesa.destination);
  for (const [buffer, playbackRate, gain, demora, tope] of elegidas) {
    const fuente = new AudioBufferSourceNode(mesa, { buffer, playbackRate });
    const volumen = new GainNode(mesa, { gain });
    (tope ? fuente.connect(new BiquadFilterNode(mesa, { frequency: tope })) : fuente).connect(volumen);
    volumen.connect(mesa.destination);
    volumen.connect(reverbera);
    fuente.start(demora);
  }
  return recortar(await mesa.startRendering());
}

/** Algunas grabaciones vienen mucho más bajas que sus hermanas: se las sube hasta la más fuerte del grupo. */
function emparejar(tomas) {
  const picos = tomas.map((b) => b.getChannelData(0).reduce((m, v) => Math.max(m, Math.abs(v)), 0));
  const tope = Math.max(...picos);
  tomas.forEach((b, i) => { const d = b.getChannelData(0); const sube = tope / picos[i]; for (let j = 0; j < d.length; j++) d[j] *= sube; });
}

/** Le saca el silencio del final. */
function recortar(buffer) {
  const d = buffer.getChannelData(0);
  let fin = d.length;
  while (fin > 1 && Math.abs(d[fin - 1]) < SILENCIO) fin--;
  const corto = new AudioBuffer({ length: fin, sampleRate: buffer.sampleRate });
  corto.copyToChannel(d.subarray(0, fin), 0);
  return corto;
}
