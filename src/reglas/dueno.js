// El final de la aventura: con el último pozo sellado se levanta el Dueño de la Noche, en la orilla de esa misma isla, y camina hacia el Núcleo.
// Antes habla y da tiempo a prepararse. Sus golpes son los de cualquier guardián (guardianes.js); acá está cuándo llega, cuándo llama a los suyos y qué pasa al caer.
import { ENEMIGOS, ISLAS } from '../datos.js';
import { DUENO_DICE } from '../datos-actos.js';
import { crearEnemigo } from './oleadas.js';
import { orillaDe, salirDeLaOrilla } from './pozos.js';

const D = ISLAS.dueno;
const ULTIMA = ISLAS.tramos - 1;

export const dueno = (estado) => estado.enemigos.find((e) => e.tipo === 'dueno' && e.vida > 0);
/** Cuántos segundos faltan para que se levante, o null si no lo está por hacer. */
export const faltaElDueno = (estado) => (estado.viene && !estado.viene.salio && estado.fase === 'expansion' ? Math.max(0, estado.viene.sale - estado.tiempo) : null);

/** Empieza la cuenta. `espera`: segundos hasta que se levanta. */
export function llamarAlDueno(estado, espera = D.espera) {
  const isla = estado.islas[ULTIMA];
  const { x, y } = orillaDe(estado, isla, ULTIMA, Math.atan2(isla.y - estado.nucleo.y, isla.x - estado.nucleo.x)) ?? isla; // del lado de afuera, lejos de la base
  estado.viene = { x, y, desde: estado.tiempo, sale: estado.tiempo + espera, dijo: 0, salio: false, llamo: 0 };
}

export function pasoDueno(estado, eventos) {
  const v = estado.viene;
  if (!v || estado.fase !== 'expansion' || estado.amanecio) return;
  if (!v.salio) {
    const cada = (v.sale - v.desde) / (DUENO_DICE.antes.length + 1);
    if (v.dijo < DUENO_DICE.antes.length && estado.tiempo >= v.desde + cada * (v.dijo + 0.5)) eventos.push({ tipo: 'duenoDice', vez: v.dijo++ });
    if (estado.tiempo < v.sale) return;
    v.salio = true;
    crearEnemigo(estado, 'dueno', v.x, v.y, D.nivel).fuerza *= D.fuerza;
    eventos.push({ tipo: 'duenoSale', x: v.x, y: v.y });
    return;
  }
  const e = dueno(estado);
  if (!e) { // si cae, cae la noche con él
    for (const o of estado.enemigos) o.vida = 0;
    estado.fase = 'victoria';
    eventos.push({ tipo: 'duenoCae', x: v.x, y: v.y }, { tipo: 'fin', fase: 'victoria' });
    return;
  }
  [v.x, v.y] = [e.x, e.y];
  // Habla al perder un tercio de su vida, y cada vez trae a los suyos de los cuatro lados.
  const { refuerzos, partes } = ENEMIGOS.dueno;
  if (v.llamo < partes.length && e.vida < e.vidaMax * partes[v.llamo]) {
    salirDeLaOrilla(estado, ULTIMA, 4, refuerzos);
    eventos.push({ tipo: 'duenoPierde', x: e.x, y: e.y, vez: v.llamo++ });
  }
}
