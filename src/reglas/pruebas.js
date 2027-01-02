// Las partidas de prueba: un mundo armado hasta cierto punto de la historia, para ir a ver algo sin jugar todo lo anterior.
// No se inventa nada: cumple las misiones una por una, con las reglas de siempre, y deja al héroe donde hace falta.
import { equipoInicial } from './vocacion.js';
import { ENEMIGOS, HEROE, RASGOS } from '../datos.js';
import { desempacar, equipaje } from './actos.js';
import { abrirPuerta } from './camino.js';
import { activo } from './cueva.js';
import { empezarAlFinal } from './episodio2.js';
import { cruzarALaNoche, esperarAlDueno, sellarPozo } from './episodio3.js';
import { agregarConstruccion, crearEstado } from './estado.js';
import { alLado, ella } from './final.js';
import { actualizarPoderes, atributosHeroe } from './heroe.js';
import { iluminada } from './luz.js';
import { objetivo } from './misiones.js';
import { avanzar } from './simulacion.js';
import { abrirTodo } from './desbloqueo.js';

/** `mision`: la que está por cumplirse. `enBase`: el héroe queda en la base. `heroe`: nivel, grado del equipo y brasas de quien llega ahí jugando. `fondo`: en el último fogón, antes del jefe. */
export const PARADAS = [
  { id: 'inicio', acto: 1, nombre: 'El comienzo', texto: 'El mundo a oscuras, con el héroe todavía atado.' },
  { id: 'libre', acto: 1, nombre: 'Héroe libre', texto: 'Con el zorro, antes de la primera hoguera.', mision: 3, enBase: true, heroe: [5, 1, 0] },
  { id: 'piedra', acto: 1, nombre: 'La piedra oscura', texto: 'A un paso de romperla, con la venganza por delante.', mision: 4, heroe: [10, 2, 1] },
  { id: 'cueva', acto: 1, nombre: 'Cueva del dragón', texto: 'En la boca de la cueva.', mision: 6, heroe: [18, 4, 3] },
  { id: 'dragon', acto: 1, nombre: 'El dragón', texto: 'Adentro, en el último fogón antes de él.', mision: 6, heroe: [18, 4, 3], fondo: true },
  { id: 'portal', acto: 1, nombre: 'El portal', texto: 'Todas las hogueras encendidas.', mision: 8, heroe: [20, 4, 4] },
  { id: 'ella', acto: 1, nombre: 'Ella', texto: 'Con las lágrimas juntadas, cerca de donde duerme.', mision: 10, heroe: [22, 5, 4] },
  { id: 'laberinto', acto: 2, nombre: 'La cárcel', texto: 'Recién cruzado el portal.', mision: 1 },
  { id: 'llavera', acto: 2, nombre: 'La Llavera', texto: 'A unos pasos de donde espera, antes de la primera hoguera.', mision: 1, cerca: true },
  { id: 'raices', acto: 2, nombre: 'Los atrapados', texto: 'En la boca de los calabozos, con la primera hoguera encendida.', mision: 2 },
  { id: 'tejedora', acto: 2, nombre: 'La Tejedora', texto: 'Adentro, en el último fogón.', mision: 2, fondo: true },
  { id: 'sombras', acto: 2, nombre: 'Los espejos', texto: 'Tercer pabellón, al lado del primero.', mision: 4 },
  { id: 'foso', acto: 2, nombre: 'El foso', texto: 'En la boca, con tres hogueras encendidas.', mision: 6 },
  { id: 'coloso', acto: 2, nombre: 'El Coloso', texto: 'Adentro, en el último fogón.', mision: 6, fondo: true },
  { id: 'mano', acto: 2, nombre: 'La mano', texto: 'Saliendo del foso, camino a la cuarta hoguera.', mision: 7, en: 'foso' },
  { id: 'eterna', acto: 2, nombre: 'La Oscuridad Eterna', texto: 'Con todos los portones abiertos y la celda al fondo.', mision: 8 },
  { id: 'islas', acto: 3, nombre: 'La primera isla', texto: 'Recién llegado, con la base en cero.', mision: 1 },
  { id: 'corazon', acto: 3, nombre: 'El corazón de la noche', texto: 'En la última isla, con dos pozos sellados.', mision: 3 },
  { id: 'dueno', acto: 3, nombre: 'El Dueño de la Noche', texto: 'Con los tres pozos sellados y tiempo para armarte.', mision: 4 },
];
const RESERVA = { madera: 6000, piedra: 6000, hierro: 2500, cristal: 2500 };

/** `bagaje`: el equipaje de un héroe de verdad (actos.js); si falta, va uno como el que llega ahí jugando. */
export function saltarA(id, { semilla, dificultad, tamanio, laberintos, experiencia, equipo, bagaje }) {
  const P = PARADAS.find((p) => p.id === id);
  const opciones = { dificultad, tamanio, laberintos, experiencia, equipo };
  if (P.acto === 3) return enLasIslas(P, semilla, opciones, bagaje);
  const estado = P.acto === 2 ? empezarAlFinal(semilla, opciones) : crearEstado(semilla, 'expansion', opciones);
  estado.prueba = true;
  if (P.mision === undefined) return estado;
  if (bagaje) desempacar(estado, bagaje);
  else if (P.heroe) vestir(estado, P.heroe);
  if (P.cerca) acercar(estado);
  if (P.mision > 1) {
    estado.recursos = { ...RESERVA };
    abrirTodo(estado, ['torre']); // todas las torres que lleva, abiertas
    cumplirHasta(estado, P.mision);
    if (P.en) dejarEn(estado, alLado(estado, estado.lugares[P.en], 3));
    else if (!P.enBase) acercar(estado);
  }
  if (P.fondo) alFondo(estado);
  // Los que esas luces despertaron ya los venció quien llegó jugando: solo quedan los de la historia.
  for (const n of estado.nidos) if (iluminada(estado, n.x, n.y)) Object.assign(n, { despierto: true, miembros: [] });
  estado.enemigos = estado.enemigos.filter((e) => ENEMIGOS[e.tipo].propia);
  curar(estado.heroe);
  return estado;
}

function enLasIslas({ mision }, semilla, opciones, bagaje = equipaje(empezarAlFinal(semilla, opciones))) {
  const estado = (mision === 4 ? esperarAlDueno : cruzarALaNoche)(bagaje, semilla, opciones);
  estado.prueba = true;
  if (mision === 1) return estado;
  estado.recursos = { ...RESERVA };
  if (mision < 4) cumplirHasta(estado, mision);
  acercar(estado);
  curar(estado.heroe);
  return estado;
}

function vestir(estado, [nivel, grado, brasas]) {
  const h = estado.heroe;
  Object.assign(h, { nivel, brasas, poderes: undefined, alas: brasas >= 3 });
  for (const ranura of Object.keys(HEROE.piezas)) h.piezas[ranura] = { ranura, grado, rasgo: Object.keys(RASGOS[ranura])[0], ...(ranura === 'arma' && { clase: 'espada' }) };
  if (h.vocacion) for (const p of equipoInicial(h.vocacion, grado)) h.piezas[p.ranura] = p;
  actualizarPoderes(estado);
}

const curar = (h) => { const a = atributosHeroe(h); Object.assign(h, { vida: a.vidaMax, ki: a.kiMax }); };
const mudar = (o, { x, y }) => Object.assign(o, { x, y, antesX: x, antesY: y });

function encender(estado, h) {
  Object.assign(estado.nidos[h.nido - 1], { despierto: true, miembros: [] });
  agregarConstruccion(estado, 'hoguera', h.x, h.y);
  h.encendidaEn = estado.tiempo;
}

/** Cumple la misión que toca, sin pelear. Lo que hay que hacer está en `CUMPLIDA` (misiones.js). */
const CUMPLIR = {
  1: {
    1: (e) => { e.heroe.cautivo = false; mudar(e.heroe, alLado(e, e.nucleo, 2)); },
    2: (e) => { Object.assign(e.mascota, { anunciada: true, libre: true }); mudar(e.mascota, alLado(e, e.heroe)); },
    3: (e) => encender(e, e.hogueras[0]),
    4: (e) => Object.assign(e.piedra, { rota: true, vengada: true }),
    5: (e) => e.hogueras.slice(1, -1).forEach((h) => encender(e, h)),
    6: (e) => { e.cueva.vencida = true; },
    7: (e) => encender(e, e.hogueras.at(-1)),
    8: (e) => { e.portal.cruzado = true; },
    9: (e) => e.lagrimas.forEach((l) => { l.tomada = true; }),
  },
  2: {
    ...Object.fromEntries([0, 1, 2, 3].map((k) => [2 * k + 1, (e) => { if (!k) e.llavera.llego = true; encender(e, e.hogueras[k]); abrirPuerta(e, k, []); }])),
    2: (e) => { e.cueva.vencida = true; },
    4: (e) => { for (const m of e.espejos) { Object.assign(m, { giro: m.meta, puesto: true }); agregarConstruccion(e, 'espejoLuz', m.x, m.y); } },
    6: (e) => { e.cueva.vencida = true; },
  },
  3: Object.fromEntries([0, 1].map((k) => [k + 1, (e) => sellarPozo(e, k)])),
};

function cumplirHasta(estado, mision) {
  const calma = { proximoSuelto: estado.proximoSuelto, proximoMeteorito: estado.proximoMeteorito };
  while (estado.mision < mision) {
    const va = estado.mision;
    if (!cumplirMision(estado)) throw new Error(`La misión ${va} no se cumplió`);
  }
  Object.assign(estado, calma);
}
/** Da por cumplida la misión que toca. Devuelve si pudo: las últimas de cada acto hay que jugarlas. */
export function cumplirMision(estado) {
  const va = estado.mision;
  const hacer = CUMPLIR[estado.episodio ?? 1][va];
  if (!hacer || activo(estado) !== estado) return false;
  hacer(estado);
  avanzar(estado, 0.1);
  return estado.mision !== va;
}

/** Deja al héroe y a su zorro a unos pasos de lo que hay que hacer ahora. */
function acercar(estado) {
  const meta = objetivo(estado);
  if (!meta || meta === estado.heroe) return;
  const lugar = alLado(estado, { x: Math.round(meta.x), y: Math.round(meta.y) }, ella(estado) === meta || meta.tipo === 'eterna' ? 11 : 4);
  dejarEn(estado, lugar);
}

function dejarEn(estado, lugar) {
  mudar(estado.heroe, lugar);
  mudar(estado.mascota, alLado(estado, lugar));
  // Los que dormían justo ahí no lo reciben a golpes.
  for (const n of estado.nidos) if (!n.despierto && Math.hypot(n.x - lugar.x, n.y - lugar.y) < 7 && !estado.hogueras.some((h) => h.nido === n.id)) Object.assign(n, { despierto: true, miembros: [] });
}

function alFondo(estado) {
  mudar(estado.heroe, estado.cueva);
  avanzar(estado, 0.1);
  const mapa = activo(estado);
  for (const f of mapa.fogones) f.prendido = true;
  mapa.descanso = { x: mapa.fogones.at(-1).x, y: mapa.fogones.at(-1).y };
  mudar(estado.heroe, mapa.descanso);
  mudar(estado.mascota, mapa.descanso);
  mapa.seAlejo = true;
  avanzar(estado, 0.1);
}
