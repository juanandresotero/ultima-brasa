// La vida de cada lugar: lo que pasa aunque nadie lo provoque. Piedras que se sueltan en la sierra, pájaros que levantan vuelo
// en el bosque, ráfagas de arena en el desierto. No toca la partida: acá se decide qué pasa y dónde, y cada vista lo dibuja.
import { dentro } from '../reglas/estado.js';
import { pasaLaLuz } from '../reglas/espejos.js';
import { vivo } from '../reglas/heroe.js';
import { iluminada } from '../reglas/luz.js';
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
  llamarada: { dura: 1.8 }, miradas: { dura: 4 }, silueta: { dura: 11 },
};
const CADA = [0.7, 1.9]; // segundos entre uno y otro
const JUNTOS = 9;
const INTENTOS = 14; // lugares que se prueban: si ninguno sirve, esta vez no pasa nada

// Quien mira desde lejos: aparece de tanto en tanto, siempre en lo oscuro, y se va si uno se le acerca o le llega la luz.
const SILUETA = { primera: 55, cada: [110, 210], entre: [8.5, 12], huye: 6.5, alto: 5, seVaEn: 0.8, intentos: 40 };

const alAzar = (a, b) => a + Math.random() * (b - a);

export class Vida {
  lista = [];
  falta = 1;
  faltaSilueta = SILUETA.primera;

  /** Avanza lo que está pasando y devuelve lo que empieza ahora. `donde`: { x, y, radio } lo que se está mirando. */
  avanzar(estado, segundos, donde) {
    for (const s of this.lista) s.edad += segundos;
    this.lista = this.lista.filter((s) => s.edad < s.dura);
    if (estado.huella) return []; // adentro de la cueva no hay nada de esto
    const quien = this.asomar(estado, segundos);
    if ((this.falta -= segundos) > 0) return quien;
    this.falta = alAzar(...CADA);
    const nuevo = this.lista.length < JUNTOS && buscar(estado, donde);
    if (nuevo) this.lista.push(nuevo);
    return nuevo ? [...quien, nuevo] : quien;
  }

  asomar(estado, segundos) {
    const h = estado.modo === 'expansion' && !estado.amanecio && !estado.heroe?.cautivo && vivo(estado);
    if (!h) return [];
    for (const s of this.lista) if (s.que === 'silueta' && (iluminada(estado, s.x, s.y) || Math.hypot(s.x - h.x, s.y - h.y) < SILUETA.huye)) s.edad = Math.max(s.edad, s.dura - SILUETA.seVaEn);
    if ((this.faltaSilueta -= segundos) > 0) return [];
    for (let i = 0; i < SILUETA.intentos; i++) {
      const [a, d] = [alAzar(0, 6.28), alAzar(...SILUETA.entre)];
      const [x, y] = [Math.round(h.x + Math.cos(a) * d), Math.round(h.y + Math.sin(a) * d)];
      if (Math.abs(y - h.y) > SILUETA.alto) continue; // desde arriba quedaría fuera de la pantalla
      if (!dentro(estado, x, y) || estado.terreno[y * estado.lado + x] !== PISO || estado.casillas[y * estado.lado + x] || iluminada(estado, x, y) || !pasaLaLuz(estado, h, { x, y })) continue;
      this.faltaSilueta = alAzar(...SILUETA.cada);
      const s = { que: 'silueta', x, y, dura: COMO.silueta.dura, edad: 0, giro: 0, semilla: 1 };
      this.lista.push(s);
      return [s];
    }
    this.faltaSilueta = 6; // está rodeado de luz: más tarde
    return [];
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
