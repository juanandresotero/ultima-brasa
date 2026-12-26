// La vida de cada lugar: lo que pasa aunque nadie lo provoque. Piedras que se sueltan en la sierra, pájaros que levantan vuelo
// en el bosque, ráfagas de arena en el desierto. No toca la partida: acá se decide qué pasa y dónde, y cada vista lo dibuja.
import { dentro } from '../reglas/estado.js';
import { biomaEn } from '../reglas/mundo.js';

const [PISO, MONTE, AGUA] = [0, 1, 2];
/** Qué puede pasar en cada zona y cuántas chances tiene. */
export const SUCESOS = {
  pradera: { mariposas: 4, bandada: 2, bicho: 2, rana: 1 },
  bosque: { pajaros: 4, arbusto: 4, bicho: 3, bandada: 1 },
  montania: { derrumbe: 6, bandada: 1, bicho: 1 },
  pantano: { burbujas: 5, rana: 4, fatuo: 3, arbusto: 1 },
  desierto: { rafaga: 4, remolino: 3, rodadora: 3, bicho: 1, derrumbe: 1 },
  abismo: { llamarada: 5, miradas: 4, fatuo: 1 },
};
/** Segundos que dura, y sobre qué pasa si no es en el piso. */
const COMO = {
  mariposas: { dura: 8 }, bandada: { dura: 8 }, bicho: { dura: 1.8 }, pajaros: { dura: 3.6 }, arbusto: { dura: 2.6 }, derrumbe: { dura: 2.6, en: MONTE },
  burbujas: { dura: 3.2, en: AGUA }, rana: { dura: 1.1, en: AGUA }, fatuo: { dura: 8 }, rafaga: { dura: 2.6 }, remolino: { dura: 6.5 }, rodadora: { dura: 5 },
  llamarada: { dura: 1.8 }, miradas: { dura: 4 },
};
const CADA = [0.7, 1.9]; // segundos entre uno y otro
const JUNTOS = 9;
const INTENTOS = 14; // lugares que se prueban: si ninguno sirve, esta vez no pasa nada

const alAzar = (a, b) => a + Math.random() * (b - a);

export class Vida {
  lista = [];
  falta = 1;

  /** Avanza lo que está pasando y devuelve lo que empieza ahora. `donde`: { x, y, radio } lo que se está mirando. */
  avanzar(estado, segundos, donde) {
    for (const s of this.lista) s.edad += segundos;
    this.lista = this.lista.filter((s) => s.edad < s.dura);
    if (estado.huella || (this.falta -= segundos) > 0) return []; // adentro de la cueva no hay nada de esto
    this.falta = alAzar(...CADA);
    const nuevo = this.lista.length < JUNTOS && buscar(estado, donde);
    if (nuevo) this.lista.push(nuevo);
    return nuevo ? [nuevo] : [];
  }
}

function buscar(estado, donde) {
  for (let i = 0; i < INTENTOS; i++) {
    const [a, d] = [alAzar(0, 6.28), donde.radio * Math.sqrt(alAzar(0.03, 1))];
    const [x, y] = [Math.round(donde.x + Math.cos(a) * d), Math.round(donde.y + Math.sin(a) * d)];
    if (!dentro(estado, x, y)) continue;
    const que = sortear(SUCESOS[biomaEn(estado, x, y)]);
    const { dura, en = PISO } = COMO[que];
    if (estado.terreno[y * estado.lado + x] !== en || estado.casillas[y * estado.lado + x]) continue;
    const s = { que, x, y, dura, edad: 0, giro: alAzar(0, 6.28), semilla: Math.floor(alAzar(0, 1e6)) };
    if (que !== 'derrumbe') return s;
    // Las piedras necesitan una ladera: un lugar libre al lado del monte.
    const abajo = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(([i, j]) => dentro(estado, x + i, y + j) && estado.terreno[(y + j) * estado.lado + x + i] === PISO);
    if (abajo) return { ...s, giro: Math.atan2(abajo[1], abajo[0]) };
  }
  return null;
}

function sortear(pesos) {
  let n = Math.random() * Object.values(pesos).reduce((a, b) => a + b, 0);
  return Object.keys(pesos).find((k) => (n -= pesos[k]) <= 0);
}
