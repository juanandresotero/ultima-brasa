const DURACION = {
  flechas: 0.12, canon: 0.16, hielo: 0.22, rayo: 0.2, fuego: 0.3, esporas: 0.55,
  bala: 0.09, tajo: 0.25, viento: 0.45, campana: 0.9, rebote: 0.6, cohetes: 0.55, prisma: 0.22, haz: 0.1, arpon: 0.35, filo: 0.25, cuervo: 0.35, drena: 0.35, marca: 0.4, pocion: 0.25, brea: 0.35, siembra: 0.4,
  explosion: 0.35, muerte: 0.4, golpe: 0.18, nivel: 1.2, destruida: 0.6,
  despertar: 1.4, hallazgo: 1.6, hoguera: 2.5, agotada: 1, meteorito: 1.1, regreso: 1.6, recogido: 0.9,
  espada: 0.16, poder: 0.6, heroeCae: 1.3, heroeLibre: 1.8, heroeVuelve: 1.2,
  poderNuevo: 1.6, portal: 2.5, portalCruzado: 2, viaje: 1, lagrima: 1.5, cofre: 1, guardia: 1.2, ellaDespierta: 1.8, ellaLlama: 1, ellaMira: 0.6,
  pideMascota: 2.5, mascotaLibre: 1.8, animo: 1, oleadaPiedra: 2, tandaPiedra: 1.4, oleadaVencida: 2.5, piedraAviso: 1.2, piedraRota: 2,
  cueva: 2.5, entraCueva: 1.2, saleCueva: 1.2, faltanChispas: 1.6, cofreMagico: 1.4, dragonDespierta: 1.8, dragonAliento: 0.7, dragonCae: 0.6, dragonLlama: 1, dragonVencido: 2.5, chispas: 2.2,
  volar: 0.6, aterrizar: 0.5, alas: 2.5, alasTomadas: 1.8,
};
const MAXIMO = 250;

/** Efectos pasajeros: nacen de los eventos de las reglas y no influyen en la partida. */
export class Efectos {
  constructor() {
    this.limpiar();
  }

  limpiar() {
    this.lista = [];
    this.apuntado = new Map(); // id de torre -> ángulo
    this.lados = new Map(); // id de criatura -> 1 si mira a la derecha, -1 a la izquierda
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
        this.agregar(e.que, e);
        if (e.que === 'canon') this.agregar('explosion', { x: e.ax, y: e.ay, radio: e.radio });
      } else if (DURACION[e.tipo]) this.agregar(e.tipo, e);
    }
  }

  agregar(clase, datos) {
    if (this.lista.length < MAXIMO) this.lista.push({ clase, datos, edad: 0, dura: DURACION[clase] });
  }

  avanzar(segundos) {
    for (const e of this.lista) e.edad += segundos;
    this.lista = this.lista.filter((e) => e.edad < e.dura);
  }
}
