// Los que cuidaban las hogueras y se quedaron a oscuras. Cada hoguera tiene el suyo; pelean con reglas/guardianes.js.
// manias: sus golpes, en el orden en que los usa. cada: segundos entre uno y otro. distancia: no se arrima más que eso al héroe.
// amparo: qué parte del daño no le entra mientras sus socios sigan de pie; hasta que caen, espera y no pelea. furia: cuánto se apura al quedar solo o malherido.
// aparece, truco y cae: lo que se lee al despertarlo, cómo se lo enfrenta y lo que recuerda al quedar libre.
import { GOLPES_SEMI } from './datos-semijefes.js';
const base = { danio: 50, velocidad: 0.65, agresivo: true, jefe: true, guardian: true, furia: 0.7 };

export const GUARDIANES = {
  lenador: { ...base, nombre: 'El Leñador', vida: 2500, cada: 6.5, manias: ['tala'],
    aparece: '«Leña… hace falta más leña…»', truco: 'Sus hachazos parten el piso en línea recta: salí de la fila marcada.',
    cae: 'Salí a buscar leña para que la hoguera no se apagara. La luz se me terminó en medio del bosque… y seguí hachando a oscuras, no sé cuántos años. ¿Todavía arde? Dejame verla.' },
  campanera: { ...base, nombre: 'La Campanera', vida: 2300, danio: 38, cada: 9, manias: ['campana'],
    aparece: '«¡Vuelvan! ¡Es por acá!»', truco: 'Cada campanada golpea a su alrededor y trae más monstruos: vencela primero.',
    cae: 'Tocaba la campana para que los perdidos supieran volver. Una noche contestó algo que no era gente, y ya no pude parar de llamar. Se terminó. No la toco más.' },
  farolero: { ...base, nombre: 'El Farolero', vida: 2400, danio: 42, velocidad: 0.75, cada: 8, manias: ['apagon', 'tala'],
    aparece: '«Apagar. Hay que apagar todo.»', truco: 'Rompe tus faroles: el círculo violeta marca el próximo. Reparalos enseguida.',
    cae: 'Yo prendía los faroles del camino. Un día llegó la orden de apagarlos. Los apagué uno por uno, y atrás mío quedaba gente. La orden tenía el sello del Primer Cuidador. Yo obedecí, nada más.' },
  yunque: { ...base, nombre: 'Yunque', socio: true, vida: 1000, danio: 34, velocidad: 0.8, cada: 9, manias: ['salto'] },
  honda: { ...base, nombre: 'Honda', socio: true, vida: 800, danio: 20, velocidad: 0.75, distancia: 4.2, cada: 8, manias: ['piedras'] },
  primero: { ...base, nombre: 'El Primer Cuidador', vida: 1800, danio: 45, amparo: 0.7, cada: 8, manias: ['tala', 'piedras', 'apagon', 'campana'],
    aparece: '«Apáguenla… que nos va a ver.»', truco: 'Manda a los Mellizos y espera. Mientras sigan de pie casi no le entra el daño: vencelos primero y repará todo, porque después viene él, con las mañas de todos los que mandó.',
    cae: 'Ella cuidaba el sol. Sola, desde siempre. Mandaba cartas pidiendo que alguien la relevara, y yo las escondí, porque nadie quería ir. Cuando el sol se apagó tuve miedo de que viniera a buscarnos, y mandé apagar todo. No me perdones. Andá vos… y decile que las leí.' },
};
// El que rompió el Faro. Viene una sola vez, en la última noche de la aventura (reglas/actos.js).
// partes: a qué parte de su vida habla y trae refuerzos. refuerzos: cuántos.
export const DUENO = { ...base, nombre: 'El Dueño de la Noche', vida: 4800, danio: 60, velocidad: 0.5, cada: 6.5, furia: 0.75, partes: [0.66, 0.33], refuerzos: 16, manias: ['piedras', 'eclipse', 'tala', 'salto', 'eclipse', 'campana'] };
// Los Mellizos vienen juntos: hablan de a dos.
export const MELLIZOS = { nombre: 'Los Mellizos', aparece: '«Nadie sale. Nadie entra.»', truco: 'Yunque salta y aplasta; Honda tira piedras desde lejos. Cuando cae uno, el otro se enfurece.',
  cae: 'Cerrábamos la puerta, para que nadie saliera a avivar el fuego. ¿Querés saber por qué se apagó todo? Preguntale a él. Nos está llamando otra vez… y todavía no sabemos decirle que no.' };

// Quién cuida cada hoguera: uno distinto en cada una; en la penúltima, los dos socios; en la última, el que dio la orden, con ellos.
export const SOLOS = ['lenador', 'campanera', 'farolero'];
export const SOCIOS = ['yunque', 'honda'];

// Los golpes. Todos se marcan en el piso `aviso` segundos antes. danio: al héroe. obra: a lo construido. alcance: desde dónde los usa.
export const MANIAS = {
  tala: { aviso: 1.3, radio: 1, cuantos: 5, paso: 1.3, danio: 60, obra: 30, alcance: 6.5 },
  campana: { aviso: 1.7, radio: 3.6, danio: 45, obra: 12, alcance: 10, llama: 3, hijos: 9 },
  apagon: { aviso: 2.4, radio: 1.6, danio: 45, parte: 0.4, alcance: 10 }, // parte: cuánto de su vida pierde lo que toca
  salto: { aviso: 1.3, radio: 2.1, danio: 70, obra: 32, alcance: 8 },
  piedras: { aviso: 1.5, radio: 1.1, cuantos: 4, danio: 40, obra: 15, alcance: 9 },
  eclipse: { aviso: 4.5, radio: 4.5, danio: 150, obra: 14, alcance: 16, afuera: 24 }, // afuera: pega en todo lo que esté a esa distancia de él, menos adentro del círculo
  ...GOLPES_SEMI,
};

/** Quién da la cara por los que cuidan una hoguera. `id`: su capítulo en el cuento. */
export function quienCuida(tipos) {
  if (tipos.includes('primero')) return { id: 'primero', ...GUARDIANES.primero };
  return tipos.length > 1 ? { id: 'yunque', ...MELLIZOS } : { id: tipos[0], ...GUARDIANES[tipos[0]] };
}
