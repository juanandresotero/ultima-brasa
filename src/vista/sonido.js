// Sonidos fabricados en el momento: no hay archivos de audio.
let ctx;
let salida;
let activo = leer() !== 'no';
let ultimoTiro = 0;

function leer() {
  try { return localStorage.getItem('sonido'); } catch { return null; }
}

export const sonidoActivo = () => activo;
export function alternarSonido() {
  activo = !activo;
  try { localStorage.setItem('sonido', activo ? 'si' : 'no'); } catch { /* sin permiso para recordar: vale solo por ahora */ }
}

/** El equipo de sonido, compartido con la música. Se crea recién cuando hace falta. */
export function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    salida = ctx.createGain();
    salida.gain.value = 0.35;
    salida.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  return ctx;
}

function preparar() {
  if (activo) audio();
  return activo;
}

// Con la pestaña oculta no suena nada.
document.addEventListener('visibilitychange', () => ctx && (document.hidden ? ctx.suspend() : ctx.resume()));

function volumen(cuando, dura, fuerza) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, cuando);
  g.gain.exponentialRampToValueAtTime(fuerza, cuando + Math.min(0.03, dura / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, cuando + dura);
  g.connect(salida);
  return g;
}

function nota(desde, hasta, dura, { onda = 'triangle', fuerza = 0.3, espera = 0 } = {}) {
  const t = ctx.currentTime + espera;
  const o = ctx.createOscillator();
  o.type = onda;
  o.frequency.setValueAtTime(desde, t);
  o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  o.connect(volumen(t, dura, fuerza));
  o.start(t);
  o.stop(t + dura);
}

function soplido(dura, desde, hasta, fuerza) {
  const t = ctx.currentTime;
  const datos = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dura), ctx.sampleRate);
  const d = datos.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const fuente = ctx.createBufferSource();
  fuente.buffer = datos;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'lowpass';
  filtro.frequency.setValueAtTime(desde, t);
  filtro.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  fuente.connect(filtro).connect(volumen(t, dura, fuerza));
  fuente.start(t);
}

const SONIDOS = {
  farol() { soplido(0.7, 300, 3000, 0.3); nota(330, 440, 0.6); nota(495, 660, 0.7, { espera: 0.12 }); },
  obra() { soplido(0.09, 900, 200, 0.5); },
  despertar() { nota(95, 42, 1.3, { onda: 'sawtooth', fuerza: 0.4 }); nota(101, 47, 1.3, { onda: 'sawtooth', fuerza: 0.3 }); },
  hallazgo() { [523, 659, 784, 1047].forEach((f, i) => nota(f, f, 0.5, { fuerza: 0.2, espera: i * 0.09 })); },
  hoguera() { soplido(1.8, 200, 2500, 0.4); [131, 196, 262, 330, 392].forEach((f, i) => nota(f, f, 2.2, { fuerza: 0.2, espera: i * 0.12 })); },
  nivel() { nota(440, 440, 0.18, { fuerza: 0.15 }); nota(660, 660, 0.35, { fuerza: 0.15, espera: 0.12 }); },
  destruida() { soplido(0.45, 700, 70, 0.7); },
  noche() { nota(147, 98, 1.6, { fuerza: 0.4 }); },
  explosion() { soplido(0.4, 1200, 60, 0.7); },
  espada() { soplido(0.06, 2600, 800, 0.12); },
  poder() { soplido(0.4, 400, 3200, 0.35); nota(220, 660, 0.35, { fuerza: 0.2 }); },
  nivelHeroe() { nota(523, 523, 0.2, { fuerza: 0.15 }); nota(784, 784, 0.4, { fuerza: 0.15, espera: 0.12 }); },
  heroeCae() { nota(196, 70, 1.1, { onda: 'sawtooth', fuerza: 0.3 }); },
  heroeLibre() { [392, 523, 659, 784].forEach((f, i) => nota(f, f, 0.9, { fuerza: 0.2, espera: i * 0.12 })); },
  pideMascota() { [330, 294, 392].forEach((f, i) => nota(f, f, 0.8, { fuerza: 0.15, espera: i * 0.25 })); },
  mascotaLibre() { [659, 784, 988, 1319].forEach((f, i) => nota(f, f, 0.5, { fuerza: 0.15, espera: i * 0.08 })); },
  mision() { [523, 698, 880].forEach((f, i) => nota(f, f, 0.6, { fuerza: 0.16, espera: i * 0.14 })); },
  oleadaPiedra() { SONIDOS.despertar(); nota(62, 40, 2.4, { onda: 'sawtooth', fuerza: 0.35, espera: 0.4 }); },
  piedraAviso() { SONIDOS.despertar(); },
  piedraRota() { soplido(1.2, 1800, 60, 0.7); nota(180, 45, 1, { fuerza: 0.4 }); },
  animo() { nota(330, 880, 0.4, { fuerza: 0.22 }); nota(440, 1100, 0.5, { fuerza: 0.18, espera: 0.12 }); },
  portal() { soplido(2.2, 150, 2400, 0.4); [196, 294, 392, 587].forEach((f, i) => nota(f, f * 1.02, 2.4, { fuerza: 0.16, espera: i * 0.2 })); },
  portalCruzado() { soplido(1.4, 3000, 200, 0.5); nota(880, 220, 1.4, { fuerza: 0.25 }); },
  viaje() { soplido(0.4, 400, 4000, 0.35); nota(330, 1320, 0.35, { fuerza: 0.16 }); },
  poderNuevo() { [392, 523, 784].forEach((f, i) => nota(f, f, 0.9, { fuerza: 0.16, espera: 0.3 + i * 0.15 })); },
  lagrima() { [659, 831, 988, 1319].forEach((f, i) => nota(f, f, 1.1, { fuerza: 0.18, espera: i * 0.13 })); },
  cofre() { SONIDOS.hallazgo(); },
  guardia() { SONIDOS.despertar(); },
  golpeHeroe() { nota(130, 60, 0.16, { onda: 'square', fuerza: 0.12 }); soplido(0.1, 900, 150, 0.3); },
  ellaDespierta() { SONIDOS.oleadaPiedra(); nota(740, 698, 2.2, { onda: 'sine', fuerza: 0.12 }); },
  ellaCarga() { nota(110, 880, 2.9, { onda: 'sawtooth', fuerza: 0.2 }); nota(113, 905, 2.9, { onda: 'sawtooth', fuerza: 0.16 }); },
  ellaMira() { soplido(0.9, 4000, 60, 0.9); nota(90, 35, 0.9, { fuerza: 0.5 }); },
  ellaTira() { nota(420, 130, 0.25, { onda: 'sawtooth', fuerza: 0.12 }); },
  ellaLlama() { SONIDOS.despertar(); },
  victoria() { [262, 330, 392, 523].forEach((f, i) => nota(f, f, 1.6, { espera: i * 0.2 })); },
  derrota() { [220, 185, 147, 110].forEach((f, i) => nota(f, f * 0.97, 1.4, { espera: i * 0.35 })); },
};

export function sonar(nombre) {
  if (SONIDOS[nombre] && preparar()) SONIDOS[nombre]();
}

/** Un sonido por clase y por cuadro, y los disparos bien espaciados, para que no sature. */
export function sonarEventos(eventos) {
  if (!eventos.length || !preparar()) return;
  const clases = new Set(eventos.map((e) => (e.tipo === 'fin' ? e.fase : e.tipo)));
  for (const c of clases) SONIDOS[c]?.();
  if (clases.has('disparo') && ctx.currentTime - ultimoTiro > 0.12) {
    ultimoTiro = ctx.currentTime;
    const hay = (que) => eventos.some((e) => e.tipo === 'disparo' && e.que === que);
    if (hay('canon')) soplido(0.16, 500, 80, 0.35);
    else if (hay('hielo')) nota(1500, 2100, 0.09, { fuerza: 0.035 });
    else soplido(0.05, 3500, 900, 0.09);
  }
}
