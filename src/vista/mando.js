// Los controles de la primera persona y lo que se ve encima: mira, brújula y la vida de Ella.
import { CONSTRUCCIONES, ENEMIGOS, ESENCIAS } from '../datos.js';
import { atributosHeroe, llega } from '../reglas/heroe.js';
import { ella } from '../reglas/final.js';
import { fuentesDeLuz, radioLuz } from '../reglas/luz.js';
import { objetivo } from '../reglas/misiones.js';
import { dondeVaLaHorda } from '../reglas/hordas.js';
import { simboloDe, simboloSVG } from './simbolos.js';
import { dondeVa, impedimento } from '../reglas/ordenes.js';
import { TACTIL } from './tactil.js';

const $ = (id) => document.getElementById(id);
const SENSIBLE = 0.0022; // giro por punto de mouse
const SENSIBLE_DEDO = 0.0045;
const TOPE_ALTO = 1.25;
const VUELTA = Math.PI * 2;
const CAMPO = 1.9; // ángulo que abarca la brújula
const ALCANCE_FUERA = 18; // fuera del cuerpo se construye desde el aire: hace falta llegar más lejos
const SE_SIENTEN = 34; // casillas a las que la brújula marca una esencia
const AYUDA = 12000; // milisegundos que se ven las teclas al entrar; después quedan en el cartel de pausa
const RECUERDA = 90000; // milisegundos entre un aviso escrito de que atacan la base y otro
const RUMBOS = [['E', 0], ['S', Math.PI / 2], ['O', Math.PI], ['N', -Math.PI / 2]];
const alFrente = (a) => ((((a + Math.PI) % VUELTA) + VUELTA) % VUELTA) - Math.PI;

export class Mando {
  constructor(partida) {
    this.partida = partida;
    this.activo = false;
    this.mira = { giro: 0, alto: 0 };
    this.sinCandado = false; // el navegador no deja atrapar el mouse: se juega igual, moviéndolo
    const lienzo = $('juego');
    if (TACTIL) this.prepararDedo(lienzo);
    lienzo.addEventListener('mousedown', (e) => {
      if (TACTIL || !this.activo || partida.ocupada) return;
      if (!this.jugando) return this.agarrar();
      if (e.button === 2 && !partida.obra) partida.espiritu ? partida.poderDesdeAfuera() : partida.ordenar({ tipo: 'siguientePoder' }); // el principal y, si está recargando, el que sigue
      if (e.button === 2 && partida.obra) partida.soltar();
      if (e.button === 0 && !partida.tirarBomba()) this.actuar();
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.ataca = false; });
    addEventListener('mousemove', (e) => {
      if (this.jugando && !TACTIL) this.girar(e.movementX * SENSIBLE, e.movementY * SENSIBLE);
    });
    addEventListener('wheel', (e) => { if (this.jugando) this.rueda(Math.sign(e.deltaY)); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      if (!this.atrapado) this.frenar();
      else if (!partida.cruce.abierto && (!this.activo || partida.ocupada)) document.exitPointerLock(); // llegó tarde: ya había salido
    });
    addEventListener('blur', () => { if (this.activo) this.soltar(); });
    $('suelta').onclick = () => this.agarrar();
  }

  girar(lado, abajo) {
    this.mira.giro = alFrente(this.mira.giro + lado);
    this.mira.alto = Math.max(-TOPE_ALTO, Math.min(TOPE_ALTO, this.mira.alto - abajo));
  }

  /** Vende, construye o pega, según lo que tenga en la mano. */
  actuar() {
    const { partida } = this;
    if (!partida.vendiendo && !partida.obra && !partida.invocando) { this.ataca = !partida.espiritu; return; } // fuera del cuerpo no se lastima a nadie
    const p = this.apuntada();
    if (!p) return;
    if (partida.invocando) { if (partida.ordenar({ tipo: 'invocar', id: partida.invocando, ...p })) partida.invocando = null; return; } // un poder del Núcleo cae donde mira
    if (partida.vendiendo) partida.venderEn(p, true);
    else partida.construirEn(p, true);
  }

  /** Sin mouse, se mira arrastrando un dedo por la pantalla. */
  prepararDedo(lienzo) {
    let dedo = null;
    lienzo.addEventListener('pointerdown', (e) => { if (this.jugando) dedo ??= { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', (e) => {
      if (dedo?.id !== e.pointerId) return;
      if (this.jugando) this.girar((e.clientX - dedo.x) * SENSIBLE_DEDO, (e.clientY - dedo.y) * SENSIBLE_DEDO);
      dedo = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    for (const fin of ['pointerup', 'pointercancel']) addEventListener(fin, (e) => { if (dedo?.id === e.pointerId) dedo = null; });
  }

  get atrapado() {
    return document.pointerLockElement === $('juego');
  }

  /** ¿El mouse mueve la mirada? Si no, la partida espera. */
  get jugando() {
    return this.activo && !this.partida.ocupada && (this.atrapado || this.sinCandado);
  }

  abrir(giro) {
    if (!this.activo) this.mira = { giro, alto: 0 };
    this.activo = true;
    this.ayudaHasta = performance.now() + AYUDA;
    document.body.classList.add('con-ojos');
    this.agarrar();
  }

  cerrar() {
    this.activo = false;
    document.body.classList.remove('con-ojos');
    this.soltar();
  }

  async agarrar() {
    this.partida.interfaz.cerrarPaneles();
    if (TACTIL) { this.sinCandado = this.activo; return; }
    try {
      await $('juego').requestPointerLock();
    } catch { /* hace falta un clic: queda el cartel que lo pide */ }
  }

  /** Devuelve el mouse para usar los botones. La partida queda en pausa. */
  soltar() {
    this.sinCandado = false;
    if (this.atrapado) document.exitPointerLock();
    this.frenar();
  }

  frenar() {
    this.ataca = false;
  }

  /** La rueda recorre lo que se puede construir; pasando el último vuelve a la espada. */
  rueda(paso) {
    const { partida } = this;
    const lista = [null, ...partida.obras];
    const i = (lista.indexOf(partida.obra) + paso + lista.length) % lista.length;
    if (lista[i]) partida.elegirObra(lista[i]);
    else partida.soltar();
  }

  apuntada() {
    return this.partida.ojos.apuntada(this.mira, this.partida.espiritu ? ALCANCE_FUERA : undefined);
  }

  /** Pasa a las reglas hacia dónde mira y camina. `letras`: [derecha - izquierda, abajo - arriba]. */
  mandar(ordenar, letras) {
    const { giro } = this.mira;
    const [lado, frente] = this.jugando && !this.partida.espiritu ? [letras[0], -letras[1]] : [0, 0]; // fuera del cuerpo, el cuerpo no camina
    const [c, s] = [Math.cos(giro), Math.sin(giro)];
    ordenar({ tipo: 'mirar', angulo: giro, ataca: this.ataca });
    ordenar({ tipo: 'mover', dx: c * frente - s * lado, dy: s * frente + c * lado });
  }

  /** Lo que se está por construir, para dibujarlo en el lugar. */
  obra(estado) {
    const { obra, vendiendo } = this.partida;
    if (!obra && !vendiendo) return null;
    const mira = this.apuntada();
    const p = mira && obra ? dondeVa(estado, obra, mira.x, mira.y) : mira;
    return p && { ...p, valida: Boolean(obra) && !impedimento(estado, obra, p.x, p.y) };
  }

  mostrar(estado) {
    const { interfaz, obra, vendiendo } = this.partida;
    const fuera = this.partida.espiritu;
    $('ojos').classList.toggle('construye', Boolean(obra || vendiendo));
    $('ojos').classList.toggle('fuera', Boolean(fuera));
    $('suelta').hidden = this.jugando || this.partida.ocupada || interfaz.hayPanel;
    const h = estado.heroe;
    const { giro } = this.mira;
    const marca = (clase, texto, a) => {
      const d = alFrente(a - giro);
      const borde = Math.abs(d) > CAMPO / 2;
      if (borde && clase === 'rumbo') return '';
      return `<i class="${clase}${borde ? ' borde' : ''}" style="left:${(50 + (Math.max(-CAMPO / 2, Math.min(CAMPO / 2, d)) / CAMPO) * 88).toFixed(1)}%">${texto}</i>`;
    };
    const meta = objetivo(estado);
    const horda = estado.huella ? null : dondeVaLaHorda(estado);
    const a = atributosHeroe(h);
    const oscuro = Boolean(h.enSombra) && !h.muertoHasta;
    const casa = oscuro && !estado.huella ? this.luzCercana(estado) : null;
    this.mostrarLuz(estado, a, oscuro);
    const ataque = estado.huella ? null : this.partida.alarmas.lejosDe(h);
    const base = ataque ?? estado.nucleo;
    const lejosBase = estado.huella ? 0 : Math.round(Math.hypot(base.x - h.x, base.y - h.y));
    $('mira').classList.toggle('blanco', this.alAlcance(estado, a.alcance));
    interfaz.html('brujula', RUMBOS.map(([n, a]) => marca('rumbo', n, a)).join('')
      + (lejosBase > 3 ? marca(ataque ? 'base ataque' : 'base', `${ataque ? (ataque.que === 'nucleo' ? '¡Atacan el Núcleo!' : '¡Atacan tu base!') : 'Tu base'} ${lejosBase}`, Math.atan2(base.y - h.y, base.x - h.x)) : '')
      + (meta ? marca('meta', `${simboloSVG(simboloDe(estado))}${Math.round(Math.hypot(meta.x - h.x, meta.y - h.y))}`, Math.atan2(meta.y - h.y, meta.x - h.x)) : '')
      + (horda ? marca('horda', horda.faltan === undefined ? `Horda ${horda.cantidad}` : `Horda en ${Math.ceil(horda.faltan)}`, Math.atan2(horda.y - h.y, horda.x - h.x)) : '')
      + this.almas(estado, giro)
      + (casa ? marca('casa', `Luz ${casa.lejos}`, Math.atan2(casa.y - h.y, casa.x - h.x)) : ''));
    this.avisarAtaque(ataque);
    const e = ella(estado);
    $('ella').hidden = !e || e.dormida;
    if (e && !e.dormida) {
      $('ella-vida').style.width = `${(e.vida / e.vidaMax) * 100}%`;
      interfaz.html('ella-aviso', e.cargaHasta ? 'Te va a mirar: ¡poné algo entre los dos!' : '');
    }
    $('ojos').classList.toggle('peligro', Boolean(e?.cargaHasta));
    const falta = Math.ceil((h.listo.viaje ?? 0) - estado.tiempo);
    interfaz.html('ojos-teclas', fuera && !obra && !vendiendo ? (fuera.fase === 'espera' ? '<b>En pausa</b> Todo está quieto.' : '<b>Fuera del cuerpo</b> Todo está quieto: volá, construí y tirá un poder con clic derecho. <kbd>{pausa}</kbd> para volver.') : vendiendo ? '<b>Vendiendo</b> Clic para vender lo que apuntás. {vender} para terminar.'
      : obra ? `<b>${CONSTRUCCIONES[obra].nombre}</b> Clic para ponerlo, clic derecho para volver a tu arma.`
        : performance.now() > this.ayudaHasta ? '' : `<kbd>Clic</kbd> pegar <kbd>Clic der.</kbd> poder <kbd>{viajar}</kbd> viajar${falta > 0 ? ` (${falta} s)` : ''} <kbd>Tab</kbd> usar el mouse <kbd>{camara}</kbd> ver desde arriba`);
  }

  /** Las tres esencias más cercanas, si están a la mano: un punto de su color. */
  almas({ esencias, heroe: h }, giro) {
    return (esencias ?? []).map((e) => ({ e, d: Math.hypot(e.x - h.x, e.y - h.y), a: alFrente(Math.atan2(e.y - h.y, e.x - h.x) - giro) }))
      .filter(({ d, a }) => d < SE_SIENTEN && Math.abs(a) < CAMPO / 2).sort((p, q) => p.d - q.d).slice(0, 3)
      .map(({ e, a }) => `<i class="alma" style="--c:${ESENCIAS.tipos[e.que].color};left:${(50 + (a / CAMPO) * 88).toFixed(1)}%"></i>`).join('');
  }

  /** Mirando con sus ojos es fácil creer que la base quedó en pausa: la primera vez que la atacan, y cada tanto, se lo dice con todas las letras. */
  avisarAtaque(ataque) {
    if (!ataque || performance.now() < (this.avisoEn ?? 0)) return;
    this.avisoEn = performance.now() + RECUERDA;
    this.partida.interfaz.noticia('Están atacando tu base', 'Es el mismo mapa: lo que rompan allá, se rompe. {viajar} para viajar a una de tus luces, {camara} para verla desde arriba.', { mal: true });
  }

  /** La luz de la base que queda más cerca: a dónde escapar. */
  luzCercana(estado) {
    const { x, y } = estado.heroe;
    let mejor = null;
    for (const c of fuentesDeLuz(estado)) {
      const lejos = Math.max(1, Math.round(Math.hypot(c.x - x, c.y - y) - radioLuz(estado, c.tipo)));
      if (!mejor || lejos < mejor.lejos) mejor = { x: c.x, y: c.y, lejos };
    }
    return mejor;
  }

  /** Dice si está en la luz o en la tiniebla, y para cuánto le alcanza el ki. */
  mostrarLuz(estado, a, oscuro) {
    const { interfaz } = this.partida;
    const h = estado.heroe;
    $('ojos').classList.toggle('oscuro', oscuro);
    const queda = Math.ceil(h.ki / a.kiEnSombra);
    interfaz.html('ojos-luz', estado.amanecio || h.muertoHasta ? '' : !oscuro ? (h.volando ? 'Volando' : h.ki < a.kiMax - 1 ? 'En la luz: recuperás ki' : 'En la luz')
      : h.pantano ? '<b>En el pantano</b> casi no avanzás' : queda > 0 ? `<b>En la tiniebla</b> ki para ${queda} s` : '<b>Sin ki</b> la tiniebla te lastima');
    $('ojos-luz').classList.toggle('urge', oscuro && queda <= 4);
  }

  /** ¿Hay un enemigo donde llega el arma, justo adelante? */
  alAlcance(estado, alcance) {
    const { x, y } = estado.heroe;
    return estado.enemigos.some((e) => {
      if (!llega(estado.heroe, e)) return false;
      const d = Math.hypot(e.x - x, e.y - y) - (ENEMIGOS[e.tipo].cuerpo ?? 0);
      return d < alcance && Math.abs(alFrente(Math.atan2(e.y - y, e.x - x) - this.mira.giro)) < 0.6;
    });
  }


  recibir(eventos) {
    const golpe = eventos.find((e) => (e.tipo === 'golpeHeroe' && !e.parado) || (e.tipo === 'ellaMira' && !e.cubierto));
    const brillo = eventos.some((e) => ['viaje', 'portalCruzado'].includes(e.tipo));
    if (!golpe && !brillo) return;
    const clase = brillo ? 'destello' : golpe.cubierto ? 'freno' : 'dolor';
    const o = $('ojos-golpe');
    o.className = '';
    void o.offsetWidth; // reinicia la animación
    o.className = clase;
  }
}
