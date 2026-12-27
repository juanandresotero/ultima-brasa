// El diario de cada partida: qué pasó y en qué minuto, para ajustar el juego con partidas de verdad.
// Queda solo en este navegador. Sobrevive aunque la partida se gane, se pierda o se borre.
import { CONSTRUCCIONES, DIFICULTADES, MUNDOS } from '../datos.js';
import { quienCuida } from '../datos-guardianes.js';
import { SEMIJEFES } from '../datos-semijefes.js';
import { distancia } from '../reglas/estado.js';

const CLAVE = 'diario';
const PARTIDAS = 8;
const RENGLONES = 250;
const CADA = 300; // segundos de partida entre un resumen y otro

const lejos = (mundo, { x, y }) => `a ${Math.round(Math.hypot(x - mundo.nucleo.x, y - mundo.nucleo.y))} casillas del Núcleo`;
const encendidas = ({ hogueras }) => `${hogueras.filter((h) => h.encendida).length} de ${hogueras.length}`;
const QUE_PASO = {
  heroeLibre: () => 'Liberó al héroe',
  mascotaLibre: () => 'Encontró a Ascua',
  hoguera: (e, m) => `Encendió una hoguera (${encendidas(m)})`,
  regreso: (e, m) => `Volvió la oscuridad a una zona ${lejos(m, e)}`,
  piedraRota: () => 'Rompió la piedra oscura',
  oleadaVencida: () => 'Aguantó la venganza de la piedra',
  alasTomadas: () => 'Consiguió las alas',
  entraCueva: () => 'Entró a la cueva',
  saleCueva: (e) => (e.vencida ? 'Salió de la cueva con las chispas' : e.cayo ? 'Cayó en la cueva' : 'Salió de la cueva sin terminarla'),
  dragonVencido: () => 'Venció al dragón',
  portalCruzado: () => 'Cruzó el portal',
  parteFaro: (e) => `Se guardó una pieza rara (${e.numero} de 3)`,
  armador: () => 'Se guardó el aparato que las une',
  duenoCae: () => 'Venció al Dueño de la Noche',
  semijefe: (e) => `Empezó a salir ${SEMIJEFES[e.que].nombre}`,
  guardianLibre: (e) => `Liberó a ${quienCuida(e.quienes).nombre}`,
  lagrima: (e) => `Juntó una lágrima (faltan ${e.faltan})`,
  heroeCae: (e, m) => (m.cueva?.adentro ? null : `Cayó el héroe ${lejos(m, e)}`),
  nivelHeroe: (e) => (e.evolucion ? `El héroe es ${e.evolucion} (nivel ${e.nivel})` : null),
  dia: (e) => `Pasó la noche ${e.noche - 1}`,
  fin: (e) => (e.fase === 'victoria' ? 'GANÓ' : 'PERDIÓ'),
};

function leer() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) ?? []; } catch { return []; }
}
const escribir = (lista) => { try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch { /* sin lugar o sin permiso: se juega igual */ } };

/** Una foto de cómo va: lo que tiene, lo que construyó y cómo está el héroe. */
function resumen(m) {
  const cuantas = {};
  for (const c of m.construcciones) if (c !== m.nucleo) cuantas[c.tipo] = (cuantas[c.tipo] ?? 0) + 1;
  const obras = Object.entries(cuantas).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${n} ${CONSTRUCCIONES[t].nombre.toLowerCase()}`).join(', ');
  const luz = m.construcciones.filter((c) => CONSTRUCCIONES[c.tipo].luz).reduce((d, c) => Math.max(d, distancia(c, m.nucleo)), 0);
  const recursos = Object.entries(m.recursos).map(([r, n]) => `${Math.floor(n)} ${r}`).join(', ');
  const h = m.heroe && !m.heroe.cautivo ? ` Héroe nivel ${m.heroe.nivel}, ${Object.values(m.heroe.piezas).filter(Boolean).length} piezas puestas.` : '';
  return `Resumen: ${recursos}. Luz hasta ${Math.round(luz)} casillas. ${obras || 'Nada construido'}. ${Object.values(m.arbol).reduce((t, n) => t + n, 0)} mejoras del árbol, ${m.bajas} bajas, núcleo ${Math.round(m.nucleo.vida)}.${h}`;
}

/** Anota lo importante de este cuadro. `mundo` es siempre el principal, aunque el héroe esté en la cueva. */
export function anotar(mundo, eventos) {
  const nuevos = [];
  for (const e of eventos) {
    const texto = QUE_PASO[e.tipo]?.(e, mundo);
    if (texto) nuevos.push(texto);
  }
  const tramo = Math.floor(mundo.tiempo / CADA);
  if (tramo > (mundo.tramo ?? 0) || eventos.some((e) => e.tipo === 'fin')) nuevos.push(resumen(mundo));
  mundo.tramo = tramo;
  if (!nuevos.length) return;
  const lista = leer();
  mundo.diario ??= Date.now(); // va en la partida guardada: al continuarla sigue en el mismo diario
  let p = lista.find((o) => o.id === mundo.diario);
  if (!p) {
    const donde = mundo.modo === 'expansion' ? `mundo ${MUNDOS[mundo.tamanio].nombre.toLowerCase()}, ` : '';
    p = { id: mundo.diario, titulo: `${mundo.episodio > 2 ? `acto ${mundo.episodio}` : mundo.modo}, ${donde}${DIFICULTADES[mundo.dificultad].nombre.toLowerCase()}, semilla ${mundo.semilla}`, renglones: [] };
    lista.push(p);
  }
  p.renglones.push(...nuevos.map((t) => `${Math.floor(mundo.tiempo / 60)} min: ${t}`));
  p.renglones = p.renglones.slice(-RENGLONES);
  escribir(lista.slice(-PARTIDAS));
}

/** ¿Ganó alguna vez Expansión? Las victorias de otros modos también se anotan, pero no cuentan. */
export const ganoExpansion = () => leer().some((p) => p.titulo.startsWith('expansion') && p.renglones.some((r) => r.endsWith(': GANÓ')));

/** Todo el diario como texto, para copiarlo. Vacío si todavía no se anotó nada. */
export function textoDiario() {
  return leer().map((p) => `== ${p.titulo} (desde ${new Date(p.id).toLocaleString('es')})\n${p.renglones.join('\n')}`).join('\n\n');
}
