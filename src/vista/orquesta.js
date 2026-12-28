// Los instrumentos de la música, fabricados en el momento: no hay ninguna grabación.
// Las notas van con su número de piano: 57 es el la de 220 Hz, y cada unidad es un semitono.
const MINIMO = 0.0001;
export const frecuencia = (nota) => 440 * 2 ** ((nota - 69) / 12);
const COLOR = [2600, 9000]; // hasta qué agudo deja pasar la música en plena calma y con todo encima

/** La respuesta de una sala grande: ruido que se apaga solo, cada vez más oscuro. Sin grabaciones. */
function cola(ctx, segundos) {
  const largo = Math.floor(ctx.sampleRate * segundos);
  const sala = ctx.createBuffer(2, largo, ctx.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const d = sala.getChannelData(canal);
    let previa = 0;
    for (let i = 0; i < largo; i++) {
      const parte = i / largo;
      const suave = 0.25 + 0.6 * parte; // cuanto más tarde, más tapado
      previa += (1 - suave) * ((Math.random() * 2 - 1) - previa);
      d[i] = i < ctx.sampleRate * 0.012 ? 0 : previa * (1 - parte) ** 2.4;
    }
  }
  return sala;
}

export class Orquesta {
  constructor(ctx, salida) {
    this.ctx = ctx;
    this.volumen = this.nodo('Gain', { gain: 0 }, salida);
    // Todo pasa por un filtro que se abre con la tensión: en calma la música suena tapada y lejana; cuando aprieta, presente y con filo.
    this.color = this.nodo('BiquadFilter', { type: 'lowpass', frequency: COLOR[0], Q: 0.5 }, this.volumen);
    this.mezcla = this.nodo('Gain', { gain: 1 }, this.color);
    // La sala: una cola larga y oscura, como de piedra, para que las notas queden flotando; y un eco suave que las repite lejos.
    this.eco = this.nodo('Gain', { gain: 1 });
    const sala = this.nodo('Convolver', { buffer: cola(ctx, 3.6) }, this.nodo('Gain', { gain: 0.9 }, this.mezcla));
    this.eco.connect(sala);
    const demora = this.nodo('Delay', { delayTime: 0.47 }, this.nodo('Gain', { gain: 0.6 }, this.mezcla));
    const retorno = this.nodo('Gain', { gain: 0.35 }, demora);
    this.eco.connect(demora);
    demora.connect(this.nodo('BiquadFilter', { type: 'lowpass', frequency: 1700 }, retorno));
    this.ruido = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const muestras = this.ruido.getChannelData(0);
    for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1;
    this.fondo();
  }

  nodo(tipo, valores, destino) {
    const n = this.ctx[`create${tipo}`]();
    for (const [k, v] of Object.entries(valores)) (n[k] instanceof AudioParam ? (n[k].value = v) : (n[k] = v));
    if (destino) n.connect(destino);
    if (n.start) n.start();
    return n;
  }

  /** Lo que suena siempre, más o menos fuerte según la pieza: un zumbido grave que late, una nota agria y el viento. */
  fondo() {
    this.zumbido = this.nodo('Gain', { gain: 0 }, this.mezcla);
    this.grave = this.nodo('BiquadFilter', { type: 'lowpass', frequency: 170, Q: 3 }, this.zumbido);
    for (const [type, frequency] of [['sawtooth', 55], ['sawtooth', 55.35], ['triangle', 110.2]]) this.nodo('Oscillator', { type, frequency }, this.grave);
    this.nodo('Oscillator', { frequency: 0.07 }, this.nodo('Gain', { gain: 55 }, this.grave.frequency));
    this.agria = this.nodo('Gain', { gain: 0 }, this.mezcla);
    this.nodo('Oscillator', { frequency: 116.54 }, this.agria);
    this.viento = this.nodo('Gain', { gain: 0 }, this.mezcla);
    const silbido = this.nodo('BiquadFilter', { type: 'bandpass', frequency: 520, Q: 0.9 }, this.viento);
    this.nodo('BufferSource', { buffer: this.ruido, loop: true }, silbido);
    this.nodo('Oscillator', { frequency: 0.09 }, this.nodo('Gain', { gain: 260 }, silbido.frequency));
  }

  /** Acomoda el fondo a una pieza. `tension`, de 0 a 1: el zumbido crece y se abre, asoma la nota agria aunque la pieza sea tranquila, y todo gana filo. */
  acomodar({ zumbido = 0, agria = 0, viento = 0 }, tension, t) {
    this.zumbido.gain.setTargetAtTime((zumbido + tension * 0.5) * 0.12, t, 1.2);
    this.agria.gain.setTargetAtTime((agria + tension * 0.45) * 0.045, t, 1.5);
    this.viento.gain.setTargetAtTime(viento * 0.05, t, 1.2);
    this.grave.frequency.setTargetAtTime(170 + tension * 230, t, 1.5);
    this.color.frequency.setTargetAtTime(COLOR[0] + (COLOR[1] - COLOR[0]) * tension ** 1.3, t, 1.2);
  }

  banda(nivel) {
    return new Banda(this, nivel);
  }
}

/** Los músicos de una pieza. Cada pieza tiene los suyos: al cambiar, unos se apagan mientras entran los otros. */
class Banda {
  constructor(orquesta, nivel = 1) {
    this.o = orquesta;
    this.ctx = orquesta.ctx;
    this.sala = orquesta.nodo('Gain', { gain: nivel }, orquesta.mezcla);
    this.lejos = orquesta.nodo('Gain', { gain: nivel }, orquesta.eco);
  }

  callar(t, tarda) {
    for (const g of [this.sala, this.lejos]) g.gain.setTargetAtTime(0, t, tarda / 3);
  }

  soltar() {
    this.sala.disconnect();
    this.lejos.disconnect();
  }

  /** Volumen de una nota: sube, y baja hasta apagarse. `queda`: en qué parte de su duración empieza a bajar. */
  forma(t, sube, dura, fuerza, queda = 0) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(MINIMO, t);
    g.gain.exponentialRampToValueAtTime(fuerza, t + sube);
    if (queda) g.gain.setValueAtTime(fuerza, t + Math.max(sube, dura * queda));
    g.gain.exponentialRampToValueAtTime(MINIMO, t + dura);
    return g;
  }

  tono(type, f, t, dura, destino, { desafina = 0, hasta } = {}) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
    o.detune.value = desafina;
    o.connect(destino);
    o.start(t);
    o.stop(t + dura);
    return o;
  }

  filtro(type, frequency, destino, Q = 1) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = Q;
    f.connect(destino);
    return f;
  }

  salir(g, eco = 0) {
    g.connect(this.sala);
    if (!eco) return;
    const e = this.ctx.createGain();
    e.gain.value = eco;
    g.connect(e).connect(this.lejos);
  }

  /** Acorde de cuerdas: entra y se va despacio. */
  cuerdas(t, notas, dura, fuerza, brillo = 900) {
    const g = this.forma(t, dura * 0.3, dura * 1.15, fuerza, 0.65);
    const f = this.filtro('lowpass', brillo, g);
    for (const n of notas) for (const d of [-7, 7]) this.tono('sawtooth', frecuencia(n), t, dura * 1.15, f, { desafina: d });
    this.salir(g, 0.25);
  }

  /** Voces que hacen "ooo". */
  coro(t, notas, dura, fuerza) {
    const g = this.forma(t, dura * 0.25, dura * 1.2, fuerza, 0.6);
    const [boca, garganta] = [this.filtro('bandpass', 480, g, 1.6), this.filtro('bandpass', 860, g, 3)];
    for (const n of notas) for (const d of [-9, 0, 8]) for (const f of [boca, garganta]) this.tono('sawtooth', frecuencia(n), t, dura * 1.2, f, { desafina: d });
    this.salir(g, 0.5);
  }

  /** Nota corta, como de arpa: entra sin chasquido y sin los agudos que la hacían sonar a pitido. */
  pulso(t, nota, dura, fuerza, type = 'triangle', eco = 0.35) {
    const g = this.forma(t, 0.018, dura, fuerza);
    this.tono(type, frecuencia(nota), t, dura, this.filtro('lowpass', type === 'triangle' ? 2400 : 1500, g));
    this.salir(g, eco);
  }

  /** Golpe de arco: cuerdas cortas y secas, para lo que corre o empuja. */
  arco(t, nota, dura, fuerza) {
    const g = this.forma(t, 0.02, dura, fuerza, 0.3);
    const f = this.filtro('lowpass', 1300, g, 0.8);
    for (const d of [-6, 6]) this.tono('sawtooth', frecuencia(nota), t, dura, f, { desafina: d });
    this.salir(g, 0.2);
  }

  bajo(t, nota, dura, fuerza, brillo = 420) {
    const g = this.forma(t, 0.02, dura, fuerza, 0.4);
    const f = this.filtro('lowpass', brillo, g, 2);
    this.tono('sawtooth', frecuencia(nota), t, dura, f);
    this.tono('sine', frecuencia(nota), t, dura, g);
    this.salir(g);
  }

  campana(t, nota, fuerza, dura = 3) {
    for (const [parte, f, d] of [[1, 1, 1], [2.76, 0.35, 0.6], [5.4, 0.12, 0.3]]) {
      const g = this.forma(t, 0.005, dura * d, fuerza * f);
      this.tono('sine', frecuencia(nota) * parte, t, dura * d, g);
      this.salir(g, 0.5);
    }
  }

  /** Melodía suave, con un temblor que aparece cuando la nota ya está puesta. */
  flauta(t, nota, dura, fuerza) {
    const f = frecuencia(nota);
    const g = this.forma(t, Math.min(0.12, dura * 0.3), dura * 1.1, fuerza, 0.6);
    const voces = [this.tono('sine', f, t, dura * 1.1, g), this.tono('triangle', f, t, dura * 1.1, this.filtro('lowpass', f * 2.5, g))];
    const tiembla = this.ctx.createGain();
    tiembla.gain.setValueAtTime(0, t);
    tiembla.gain.linearRampToValueAtTime(f * 0.006, t + dura);
    for (const v of voces) tiembla.connect(v.frequency);
    this.tono('sine', 5.2, t, dura * 1.1, tiembla);
    this.salir(g, 0.45);
  }

  /** Trompa grave: se abre al sonar. */
  metal(t, nota, dura, fuerza) {
    const g = this.forma(t, 0.05, dura, fuerza, 0.6);
    const f = this.filtro('lowpass', 250, g, 1.5);
    f.frequency.setValueAtTime(250, t);
    f.frequency.exponentialRampToValueAtTime(1500, t + Math.min(0.25, dura * 0.5));
    f.frequency.exponentialRampToValueAtTime(400, t + dura);
    for (const d of [-8, 8]) this.tono('sawtooth', frecuencia(nota), t, dura, f, { desafina: d });
    this.salir(g, 0.25);
  }

  aire(t, dura, frequency, fuerza) {
    const f = this.ctx.createBufferSource();
    f.buffer = this.o.ruido;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(fuerza, t);
    g.gain.exponentialRampToValueAtTime(MINIMO, t + dura);
    f.connect(this.filtro('bandpass', frequency, g));
    g.connect(this.sala);
    f.start(t, Math.random() * 2, dura);
  }

  golpe(t, de, a, dura, fuerza, eco = 0) {
    const g = this.forma(t, 0.005, dura, fuerza);
    this.tono('sine', de, t, dura, g, { hasta: a });
    this.salir(g, eco);
  }

  bombo(t, fuerza) { this.golpe(t, 105, 36, 0.26, fuerza); }
  caja(t, fuerza) { this.aire(t, 0.16, 1700, fuerza); this.golpe(t, 190, 110, 0.12, fuerza * 0.5); }
  platillo(t, fuerza) { this.aire(t, 0.05, 6500, fuerza); }
  /** Tambor de parche grande. */
  timbal(t, nota, fuerza) { this.golpe(t, frecuencia(nota) * 1.7, frecuencia(nota), 0.55, fuerza, 0.2); this.aire(t, 0.05, 420, fuerza * 0.5); }
  gota(t, nota, fuerza) { this.golpe(t, frecuencia(nota), frecuencia(nota) * 1.35, 0.09, fuerza, 1); }
  latido(t, fuerza) { this.golpe(t, 62, 36, 0.22, fuerza); this.golpe(t + 0.24, 58, 34, 0.2, fuerza * 0.65); }
}
