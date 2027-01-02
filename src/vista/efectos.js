import { DURA_IMPACTO } from './meteoro.js';
import { duraCaida } from './derrumbes.js';
import { duraMuerte, muerteDeJefe } from './muertes.js';
import { PODER_MAPA } from './poderes-mapa.js';

const DURACION = {
  flechas: 0.26, canon: 0.3, hielo: 0.42, rayo: 0.24, fuego: 0.4, esporas: 0.6,
  bala: 0.16, tajo: 0.25, viento: 0.45, campana: 0.9, rebote: 0.6, cohetes: 0.55, prisma: 0.22, haz: 0.1, arpon: 0.35, filo: 0.25, cuervo: 0.35, drena: 0.35, marca: 0.4, pocion: 0.25, brea: 0.35, siembra: 0.4,
  dardo: 0.22, virote: 0.2, bolas: 0.4, mazo: 0.35, perdigones: 0.25, cadena: 0.7,
  bombita: 0.2, explosion: 0.5, quemadura: 5, golpe: 0.18, nivel: 1.2,
  despertar: 1.4, hallazgo: 3.6, hoguera: 2.5, agotada: 1, regreso: 1.6, recogido: 0.9,
  tajoGuerrero: 0.16, guerreroCae: 0.55, recluta: 0.6, obraLista: 0.5, pareja: 0.45, nucleoFuerte: 3.6,
  espada: 0.16, golpeHeroe: 0.32, heroeCae: 1.3, heroeLibre: 1.8, heroeVuelve: 1.2, heroeRenace: 1.9, campoGolpe: 0.42, campoVuelve: 0.6, golpeCargado: 0.5,
  poderNuevo: 1.6, portal: 2.5, portalCruzado: 2, viaje: 1, esenciaUsada: 1.1, veta: 0.3, llamaCae: 1.8, imbuida: 1.6, rayoEsencia: 0.35, kiVuelve: 0.55, lagrima: 1.5, cofre: 1, guardia: 1.2, ellaDespierta: 1.8, ellaLlama: 1, ellaMira: 0.6,
  pideMascota: 2.5, mascotaLibre: 1.8, animo: 1, oleadaPiedra: 2, hordaNucleo: 2, tandaPiedra: 1.4, comboHielo: 0.5, comboArde: 0.45, rara: 0.5, mareaAviso: 2.5, mareaSale: 2, hordaAviso: 2.5, hordaSale: 2, hordaVencida: 2.5, oleadaVencida: 2.5, piedraAviso: 1.2, piedraRota: 2,
  puerta: 2.2, fogon: 1.4, espejos: 2, espejoGira: 1, espejoPuesto: 1.4, espejoRoto: 0.8, rayoLlega: 2.4, atrapado: 1.2, salvado: 1.6, llavera: 1.6, llaveraLlega: 2, llaveraSusto: 1.2, mano: 2.2, manoCierra: 0.7, manoGolpe: 0.8, manoTieneLuz: 1.6, manoSeVa: 1.8, seApago: 1.6, eternaRinde: 2, eternaSeSuelta: 1.8, eternaEncerrada: 4, eternaDespierta: 2.5, eternaLlama: 1.4, eternaCarga: 1, lluviaCae: 0.55,
  semijefe: 1.6, cueva: 2.5, entraCueva: 1.2, saleCueva: 1.2, faltanChispas: 1.6, cofreMagico: 1.4, dragonDespierta: 1.8, dragonAliento: 0.7, dragonCae: 0.6, dragonLlama: 1, dragonVencido: 2.5, chispas: 2.2,
  guardianLibre: 2.6, parteFaro: 1.6, armador: 2.2, duenoSale: 2.6, duenoPierde: 2, duenoCae: 5, eclipseCae: 1.4,
  avisa: 0.5, esfuma: 0.45, fuegoChoca: 0.35, peligroCae: 0.45, volar: 0.6, aterrizar: 0.5, alas: 2.5, alasTomadas: 1.8,
};
const MAXIMO = 130;
const [ESCOMBROS, DURAN_ESCOMBROS] = [24, 8]; // lo mismo con lo que queda de cada construcción
const QUEMADURAS = 24; // las marcas en el piso duran mucho: si hay más, la nueva reemplaza a la más vieja

/** Efectos pasajeros: nacen de los eventos de las reglas y no influyen en la partida. */
export class Efectos {
  constructor() {
    this.limpiar();
  }

  limpiar() {
    this.lista = [];
    this.apuntado = new Map(); // id de torre -> ángulo
    this.lados = new Map(); // id de criatura -> 1 si mira a la derecha, -1 a la izquierda
    this.cuerpos = new Map(); // id de criatura -> lo que recuerda entre cuadros para moverse seguido
    this.tiros = new Map(); // id de torre -> segundos desde su último disparo
    this.mayorId = Infinity; // lo que nace después de esto, brota del suelo
  }

  /** Dónde venía una criatura, en qué paso iba y cuánta vida tenía. La primera vez se anota. */
  cuerpo(e, x, y) {
    let c = this.cuerpos.get(e.id);
    if (!c) this.cuerpos.set(e.id, c = { x, y, vida: e.vida, paso: (e.id * 2.37) % 8, golpe: 9, nace: e.id > this.mayorId ? 0 : 9, quieto: 0 });
    c.sinVer = 0;
    return c;
  }

  /** Lo que apareció desde el cuadro anterior es nuevo, aunque todavía no se vea. */
  censar(enemigos) {
    let mayor = this.mayorId === Infinity ? 0 : this.mayorId;
    for (const e of enemigos) {
      if (e.id > this.mayorId) this.cuerpo(e, e.x, e.y);
      if (e.id > mayor) mayor = e.id;
    }
    this.mayorId = mayor;
  }

  /** Hacia dónde mira algo. Si va casi derecho hacia arriba o abajo, sigue mirando como estaba. */
  mirarA(id, dx, primera = 1) {
    if (Math.abs(dx) > 0.004) this.lados.set(id, Math.sign(dx));
    return this.lados.get(id) ?? primera;
  }

  recibir(eventos) {
    for (const e of eventos) {
      if (e.tipo === 'disparo') {
        this.apuntado.set(e.id, Math.atan2(e.ay - e.y, e.ax - e.x));
        this.tiros.set(e.id, 0);
        this.agregar(e.que, e);
        // La bala tarda en llegar: la explosión espera a que caiga.
        if (e.que === 'canon') this.estallar({ x: e.ax, y: e.ay, radio: e.radio }, DURACION.canon * 0.6);
      } else if (e.tipo === 'muerte') {
        const muerte = [{ ...e, ...this.ultimoGesto(e) }, duraMuerte(e.que)];
        if (muerteDeJefe(e.que)) this.lista.push({ clase: 'muerte', datos: muerte[0], edad: 0, dura: muerte[1] }); // la de un jefe entra siempre
        else this.agregar('muerte', muerte[0], 0, muerte[1]);
      } else if (e.tipo === 'destruida') {
        this.agregar('destruida', e, 0, duraCaida(e.que));
        if (e.que !== 'nucleo') this.reemplazar('escombros', ESCOMBROS, e, duraCaida(e.que) * 0.5, DURAN_ESCOMBROS);
      }
      else if (e.tipo === 'explosion' && e.desde) { // una bomba del racimo: espera a que caiga la bala, salta y revienta cuando toca el piso
        const cae = DURACION.canon * 0.6;
        const vuelo = DURACION.bombita + e.demora;
        this.agregar('bombita', { x: e.desde.x, y: e.desde.y, ax: e.x, ay: e.y }, cae);
        if (this.lista.at(-1)?.clase === 'bombita') this.lista.at(-1).dura = vuelo;
        this.estallar(e, cae + vuelo);
      } else if (e.tipo === 'explosion') this.estallar(e);
      else if (e.tipo === 'impacto') this.lista.push({ clase: 'impacto', datos: e, edad: 0, dura: DURA_IMPACTO[e.que] }); // entra siempre, aunque haya mil cosas pasando
      else if (e.tipo === 'poder') this.agregar('poder', e, 0, PODER_MAPA[e.id].dura);
      else if (DURACION[e.tipo]) this.agregar(e.tipo, e);
    }
  }

  /** `espera`: segundos hasta que empieza a verse. */
  agregar(clase, datos, espera = 0, dura = DURACION[clase]) {
    if (this.lista.length < MAXIMO) this.lista.push({ clase, datos, edad: -espera, dura });
  }

  estallar(datos, espera = 0) {
    this.agregar('explosion', datos, espera);
    this.reemplazar('quemadura', QUEMADURAS, datos, espera);
  }

  /** Lo que queda en el piso: si ya hay `tope`, el nuevo toma el lugar del más viejo. */
  reemplazar(clase, tope, datos, espera, dura = DURACION[clase]) {
    const viejas = this.lista.filter((e) => e.clase === clase);
    if (viejas.length >= tope) viejas[0].edad = viejas[0].dura;
    this.agregar(clase, datos, espera, dura);
  }

  /** Hacia dónde miraba y en qué pose estaba el que acaba de caer, para que caiga así. */
  ultimoGesto({ x, y }) {
    for (const [id, c] of this.cuerpos) if (Math.abs(c.x - x) < 0.6 && Math.abs(c.y - y) < 0.6) return { lado: this.lados.get(id) ?? 1, f: Math.floor(c.paso) };
    return { lado: 1, f: 0 };
  }

  avanzar(segundos) {
    for (const [id, c] of this.cuerpos) {
      c.golpe += segundos; c.nace += segundos; c.sinVer += segundos;
      if (c.sinVer > 3) this.cuerpos.delete(id);
    }
    for (const [id, t] of this.tiros) (t > 1 ? this.tiros.delete(id) : this.tiros.set(id, t + segundos));
    for (const e of this.lista) e.edad += segundos;
    this.lista = this.lista.filter((e) => e.edad < e.dura);
  }
}
