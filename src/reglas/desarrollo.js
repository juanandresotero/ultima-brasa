// El modo desarrollador: en una partida de prueba (pruebas.js), cambiar a gusto lo que normalmente lleva una hora ganar.
// Nada de esto corre en una partida de verdad: todo cuelga de `estado.desarrollo`, que solo tienen las de prueba, y esas no se guardan.
// Los grados y las mutaciones de las torres no están acá: salen del perfil, que en una prueba es prestado (perfil.js).
import { ARBOL, caminosDe, CONSTRUCCIONES, DIOSES, ENEMIGOS, ESENCIAS, EXPERIENCIA, habilidadesTipo, HEROE, MEJORAS, RAMAS, VOCACIONES } from '../datos.js';
import { IMBUIR } from '../datos-imbuir.js';
import { nodosDe, recalcular } from './arbol.js';
import { atributos, cambiarVarias } from './atributos.js';
import { darBomba } from './bombas.js';
import { activo } from './cueva.js';
import { abrirTodo } from './desbloqueo.js';
import { agregarConstruccion, distancia, progresoPara } from './estado.js';
import { actualizarPoderes, atributosHeroe, cambiarEquipo, crearPieza, dadoPorFusion, poderesDe } from './heroe.js';
import { iluminada, iluminar } from './luz.js';
import { avivaDe } from './nucleo.js';
import { crearEnemigo } from './oleadas.js';
import { mejorasDe, impedimento } from './ordenes.js';
import { cumplirMision } from './pruebas.js';
import { enLaOtra, equipoInicial } from './vocacion.js';

const LLENO = 50000; // alcanza para pagar cualquier cosa
const SEPARADAS = 2; // casillas entre las torres que se ponen solas

/** Lo que se prende y se apaga: { id: [nombre, qué hace] }. */
export const LLAVES_DESARROLLO = {
  recursos: ['Recursos sin fin', 'Madera, piedra, hierro y cristal siempre llenos.'],
  obras: ['Construir al instante', 'Lo que ponés queda listo enseguida.'],
  luz: ['Todo iluminado', 'Se ve todo el mapa y se puede construir en cualquier lado.'],
  vida: ['Héroe invencible', 'Nada le saca vida.'],
  ki: ['Ki sin fin', 'El ki no baja nunca.'],
  esperas: ['Sin esperas', 'Los poderes, las bombas y los poderes de dios vuelven al instante.'],
  calma: ['Solo los monstruos que ponga yo', 'Los que salen solos desaparecen. Quedan los que duermen, los guardianes y los jefes de la historia.'],
};

/** Todo lo que se puede construir en esa partida. */
export const construibles = (estado) => Object.keys(CONSTRUCCIONES).filter((t) => {
  const { costo, retirado, soloEn, familia } = CONSTRUCCIONES[t];
  return costo && familia && !retirado && (soloEn ?? estado.modo) === estado.modo;
});
/** Los monstruos que se pueden soltar. Los jefes de la historia no: solo funcionan en su lugar. */
export const SOLTABLES = Object.keys(ENEMIGOS).filter((t) => !ENEMIGOS[t].propia && t !== 'dueno');

/** Deja lista una partida de prueba: se puede construir todo. `todo`: además, con todo lo que se compra con recursos ya comprado. */
export function prepararDesarrollo(estado, { todo } = {}) {
  estado.prueba = true;
  estado.desarrollo ??= {};
  estado.equipo = construibles(estado);
  abrirTodo(estado);
  if (!todo) return;
  Object.assign(estado.desarrollo, { recursos: true, obras: true });
  for (const tipo of estado.equipo) alMaximo(estado, tipo);
  ponerArbol(estado, true);
}

// ---------- Las torres, los muros, las minas y las luces ----------
/** Cambia el progreso de un tipo: el que comparten todas y, si cada una aprende sola, también el de cada una. */
function cambiarTipo(estado, tipo, cambio) {
  if (CONSTRUCCIONES[tipo].paso) return; // la puerta sigue a su muro
  progresoPara(estado, tipo); // lo crea, si todavía no hay ninguna
  const suyas = estado.construcciones.filter((c) => c.tipo === tipo);
  cambiarVarias(suyas, () => {
    for (const p of new Set([estado.progresos[tipo], ...suyas.map((c) => c.progreso)])) {
      cambio(p);
      p.pendientes = Object.keys(habilidadesTipo(tipo) ?? {}).map(Number).filter((n) => n <= p.nivel && !habilidadesTipo(tipo)[n].some((h) => p.habilidades.includes(h.id)));
    }
    recalcular(estado); // así nada se queda con las cuentas viejas
  });
  estado.versionMapa++;
}
/** Cómo va un tipo: { nivel, camino, mejoras }. */
export function progresoDe(estado, tipo) {
  progresoPara(estado, tipo);
  const p = estado.progresos[tipo];
  const camino = (caminosDe(tipo) ?? []).find((c) => p.habilidades.includes(c.id))?.id ?? null;
  return { nivel: p.nivel, camino, mejoras: Math.min(MEJORAS.rangoMax, ...mejorasDe({ tipo, progreso: p }).map((k) => p.mejoras[k] ?? 0)) };
}
export const ponerNivel = (estado, tipo, nivel) => cambiarTipo(estado, tipo, (p) => { Object.assign(p, { nivel, puntos: 0 }); if (nivel < 3) p.habilidades = []; });
/** Elige su camino, o ninguno con null. Si le falta nivel para tenerlo, se lo sube. */
export const ponerCamino = (estado, tipo, id) => cambiarTipo(estado, tipo, (p) => { p.habilidades = id ? [id] : []; if (id) p.nivel = Math.max(3, p.nivel); });
export const ponerMejoras = (estado, tipo, rango) => cambiarTipo(estado, tipo, (p) => { for (const k of mejorasDe({ tipo, progreso: p })) p.mejoras[k] = rango; });
/** Nivel y mejoras al máximo. Conserva el camino que tenía; si no tenía, le toca el primero. */
export function alMaximo(estado, tipo) {
  if (!habilidadesTipo(tipo)) return ponerMejoras(estado, tipo, MEJORAS.rangoMax);
  ponerNivel(estado, tipo, EXPERIENCIA.nivelMax);
  ponerMejoras(estado, tipo, MEJORAS.rangoMax);
  if (!progresoDe(estado, tipo).camino) ponerCamino(estado, tipo, caminosDe(tipo)?.[0].id ?? null);
}
export function deCero(estado, tipo) {
  ponerNivel(estado, tipo, 1);
  ponerMejoras(estado, tipo, 0);
}
/** El árbol de Mejoras entero, con el primer final de cada rama, o vacío. */
export function ponerArbol(estado, lleno) {
  cambiarVarias(estado.construcciones, () => {
    estado.arbol = {};
    if (lleno) for (const rama of Object.keys(RAMAS)) {
      const nodos = nodosDe(estado, rama);
      const final = nodos.find((id) => ARBOL[id].final);
      for (const id of nodos) if (!ARBOL[id].final || id === final) estado.arbol[id] = ARBOL[id].rangos ?? 1;
    }
    recalcular(estado);
  });
  estado.versionMapa++;
  iluminar(estado);
}
/** Pone una de cada torre que falte, cerca del Núcleo y separadas. Devuelve cuántas puso. */
export function unaDeCada(estado) {
  const lugares = [];
  for (let y = 0; y < estado.lado; y++) for (let x = 0; x < estado.lado; x++) if (iluminada(estado, x, y)) lugares.push({ x, y, d: distancia({ x, y }, estado.nucleo) });
  lugares.sort((a, b) => a.d - b.d);
  const faltan = estado.equipo.filter((t) => ['torre', 'apoyo'].includes(CONSTRUCCIONES[t].familia) && !estado.construcciones.some((c) => c.tipo === t));
  const recursos = { ...estado.recursos };
  let puestas = 0;
  for (const tipo of faltan) {
    for (const r of Object.keys(recursos)) estado.recursos[r] = LLENO;
    const i = lugares.findIndex(({ x, y, d }) => d >= SEPARADAS && !impedimento(estado, tipo, x, y) && !estado.construcciones.some((c) => distancia(c, { x, y }) < SEPARADAS));
    if (i < 0) break;
    const [{ x, y }] = lugares.splice(i, 1);
    agregarConstruccion(estado, tipo, x, y);
    puestas++;
  }
  Object.assign(estado.recursos, recursos);
  return { puestas, faltan: faltan.length - puestas };
}

// ---------- El héroe ----------
const curar = (h) => { const a = atributosHeroe(h); Object.assign(h, { vida: a.vidaMax, ki: a.kiMax }); };
export function nivelHeroe(estado, nivel) { Object.assign(estado.heroe, { nivel, puntos: 0 }); curar(estado.heroe); }
/** Cambia de clase y le da las armas de esa clase, del mismo nivel que las que tenía. */
export function claseHeroe(estado, vocacion) {
  const h = estado.heroe;
  h.vocacion = vocacion;
  for (const p of equipoInicial(vocacion, h.piezas.arma?.grado ?? 1)) h.piezas[p.ranura] = p;
  curar(h);
}
/** Lo viste entero: todo de ese nivel, con esa magia (0 a 3 habilidades por pieza) y esa fusión. Las armas, del mismo tipo que lleva. */
export function vestirHeroe(estado, { grado, magia, fusion }) {
  const h = estado.heroe;
  const lleva = { arma: h.piezas.arma?.clase ?? VOCACIONES[h.vocacion]?.arma ?? 'espada', escudo: VOCACIONES[h.vocacion]?.mano ?? enLaOtra(h.piezas) };
  cambiarEquipo(h, () => {
    for (const ranura of Object.keys(HEROE.piezas)) {
      let pieza;
      // El tipo de arma sale sorteado, y de él dependen las habilidades: se prueba hasta que sale la suya.
      for (let i = 0; i < 400; i++) { pieza = crearPieza(estado, estado.nucleo, { ranura, minimo: grado, magia, suerte: [1] }); if (!lleva[ranura] || (pieza.clase ?? ranura) === lleva[ranura]) break; }
      if (fusion) pieza.fusion = Math.min(fusion, dadoPorFusion(pieza).length);
      h.piezas[ranura] = pieza;
    }
  });
  curar(h);
}
/** Cuántos poderes puede tener. Conserva los que ya eligió y entran. */
export function brasasHeroe(estado, brasas) { const h = estado.heroe; h.poderes = poderesDe(h).slice(0, brasas); h.brasas = brasas; actualizarPoderes(estado); }
export const olvidarPoderes = (estado) => { Object.assign(estado.heroe, { poderes: [], listo: {}, dones: [] }); };
/** 0: sin alas. De 1 a 5, su nivel. */
export function alasHeroe(estado, nivel) { Object.assign(estado.heroe, { alas: nivel > 0, alasNivel: Math.max(1, nivel), aire: HEROE.alas.aguante[Math.max(0, nivel - 1)] }); }
export function darEsencias(estado) { estado.heroe.esencias = Object.fromEntries(Object.keys(ESENCIAS.tipos).map((id) => [id, ESENCIAS.tope / Object.keys(ESENCIAS.tipos).length])); }
export const darBombas = (estado) => { (estado.heroe.bombas ??= { falta: HEROE.bomba.recarga, contada: true }).cargas = HEROE.bomba.cargas; };
/** Lo que pide imbuir un arma tres veces. */
export const darLlamas = (estado) => { estado.heroe.imbuir = { ...estado.heroe.imbuir, altar: true, llamas: IMBUIR.tope, residuos: IMBUIR.residuos * IMBUIR.tope }; };

// ---------- El mundo ----------
/** Suelta monstruos donde se tocó. Devuelve cuántos. */
export function soltarMonstruos(mundo, { tipo, cuantos, nivel, x, y }) {
  const mapa = activo(mundo);
  for (let i = 0; i < cuantos; i++) {
    const [a, r] = [i * 2.4, Math.sqrt(i) * 0.45]; // en espiral: no nacen todos encima
    crearEnemigo(mapa, tipo, x + Math.cos(a) * r, y + Math.sin(a) * r, nivel).puesto = true;
  }
  return cuantos;
}
export function limpiarMonstruos(mundo) { const mapa = activo(mundo); mapa.enemigos = mapa.enemigos.filter((e) => ENEMIGOS[e.tipo].propia || ENEMIGOS[e.tipo].guardian || e.dormida); }
export const darCarga = (estado) => { avivaDe(estado).juntas++; };
export const darDioses = (estado) => { Object.assign(avivaDe(estado), { dioses: Object.keys(DIOSES), listos: {} }); };
export function ponerLlave(estado, llave, si) {
  estado.desarrollo[llave] = si;
  if (llave === 'luz') { estado.luzTotal = si; iluminar(estado); }
  if (llave === 'vida') estado.heroe.invencible = si;
}
export const cumplir = (estado) => cumplirMision(estado);

/** Después de cada paso del juego: sostiene lo que está prendido. */
export function sostener(mundo) {
  const d = mundo.desarrollo;
  if (!d) return;
  const h = mundo.heroe;
  const mapa = activo(mundo);
  if (d.recursos) for (const r of Object.keys(mundo.recursos)) mundo.recursos[r] = LLENO;
  if (d.obras) for (const c of mundo.construcciones) if (c.obra) c.obra.hasta = Math.min(c.obra.hasta, mundo.tiempo);
  if (h && !h.muertoHasta) {
    if (d.ki) h.ki = atributosHeroe(h).kiMax;
    if (d.esperas) { h.listo = {}; if (h.bombas) while (darBomba(h)); }
  }
  if (d.esperas && mundo.aviva) mundo.aviva.listos = {};
  if (d.calma) mapa.enemigos = mapa.enemigos.filter((e) => e.puesto || e.dormida || ENEMIGOS[e.tipo].propia || ENEMIGOS[e.tipo].guardian);
}
