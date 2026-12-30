// Las músicas grabadas, una por situación (las mismas de temas.js). Se bajan de a una apenas empieza a sonar el juego. La que no se pudo bajar,
// o que el navegador no sabe leer, la toca la orquesta fabricada, como antes.

const ESPERA = 25000; // milisegundos que se le da a cada una para bajar
const SIGUE = 90; // segundos: si vuelve antes, sigue por donde iba. Así una pelea que se corta y vuelve no repite siempre el mismo comienzo

/** Quién hizo cada pieza. La licencia pide nombrarlo: se ve en «Cómo se juega», en Créditos. */
export const PIEZAS = {
  portada: 'Lightless Dawn', hogar: 'Teller of the Tales', viaje: 'Lost Frontier', tiniebla: 'Unseen Horrors', cueva: 'Darkest Child',
  ataque: 'Crossing the Chasm', marea: 'Corruption', persecucion: 'Failing Defense', jefe: 'Volatile Reaction', amanecer: 'Tempting Secrets',
};

export class Pistas {
  constructor(ctx, salida) {
    this.ctx = ctx;
    this.salida = salida;
    this.listas = {}; // cual -> { audio, perilla, salio }, o null si no se pudo
    this.suena = null;
    this.ritmo = 1;
  }

  /** Baja todas, de a una; siempre primero la que hace falta ya. */
  async bajar(actual) {
    const faltan = new Set(Object.keys(PIEZAS));
    while (faltan.size) {
      const cual = faltan.has(actual()) ? actual() : [...faltan][0];
      faltan.delete(cual);
      await this.traer(cual);
    }
  }

  async traer(cual) {
    try {
      const r = await fetch(`src/sonidos/musica-${cual}.ogg`, { signal: AbortSignal.timeout(ESPERA) });
      if (!r.ok) throw new Error(r.status);
      const audio = new Audio(URL.createObjectURL(await r.blob()));
      audio.loop = true;
      audio.preservesPitch = false; // al frenarse también baja de tono, como un disco
      await new Promise((bien, mal) => { audio.oncanplaythrough = bien; audio.onerror = mal; audio.load(); });
      const perilla = this.ctx.createGain();
      perilla.gain.value = 0;
      this.ctx.createMediaElementSource(audio).connect(perilla).connect(this.salida);
      this.listas[cual] = { audio, perilla, salio: -Infinity };
    } catch { this.listas[cual] = null; }
  }

  /** undefined: todavía está bajando. */
  tiene(cual) { const pista = this.listas[cual]; return pista === undefined ? undefined : pista !== null; }

  entrar(cual, tarda) {
    const { audio, perilla, salio } = this.listas[cual];
    const t = this.ctx.currentTime;
    if (t - salio > SIGUE) audio.currentTime = 0;
    clearTimeout(this.listas[cual].pausa);
    audio.playbackRate = this.ritmo;
    audio.play().catch(() => {});
    perilla.gain.setTargetAtTime(1, t, tarda / 3);
    this.suena = cual;
  }

  /** Lleva la velocidad de a poquito hasta `meta`, en `tarda` segundos. */
  llevarA(meta, tarda) {
    clearInterval(this.cambio);
    const [desde, empezo] = [this.ritmo, performance.now()];
    this.cambio = setInterval(() => {
      const k = Math.min(1, (performance.now() - empezo) / 1000 / tarda);
      this.ritmo = desde + (meta - desde) * k * k * (3 - 2 * k);
      if (this.suena) this.listas[this.suena].audio.playbackRate = this.ritmo;
      if (k === 1) clearInterval(this.cambio);
    }, 60);
  }

  salir(tarda) {
    if (!this.suena) return;
    const pista = this.listas[this.suena];
    pista.salio = this.ctx.currentTime;
    pista.perilla.gain.setTargetAtTime(0, pista.salio, tarda / 3);
    pista.pausa = setTimeout(() => pista.audio.pause(), tarda * 2000);
    this.suena = null;
  }
}
