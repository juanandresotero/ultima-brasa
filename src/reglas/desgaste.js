// Las torres de pelea se gastan con el tiempo. Nada se gasta hasta que se enciende la primera hoguera: desde ahí cada
// torre aguanta un rato sana, después queda gastada (dispara más lento) y al final se cae. Arreglarla la deja como nueva.
import { CONSTRUCCIONES, DESGASTE as D } from '../datos.js';
import { quitarConstruccion } from './estado.js';

const CADA = 1; // segundos entre una revisión y otra

export const seGasta = (c) => CONSTRUCCIONES[c.tipo].familia === 'torre';

/** Segundos que lleva una torre sin que la arreglen, contados desde que corre el desgaste. Con sol ya no se gasta nada. */
export function edad(estado, c) {
  if (estado.desgasteDesde === undefined || estado.amanecio || !seGasta(c)) return 0;
  return estado.tiempo - Math.max(c.cuidada ?? 0, estado.desgasteDesde);
}

export const gastada = (estado, c) => edad(estado, c) >= D.sana;
/** Segundos que le quedan en pie a una torre gastada. */
export const leQueda = (estado, c) => D.cae - edad(estado, c);
export const gastadas = (estado) => estado.construcciones.filter((c) => gastada(estado, c));

/** La deja como recién puesta. */
export function cuidar(estado, c) {
  c.cuidada = estado.tiempo;
  c.aviso = 0;
}

export function pasoDesgaste(estado, eventos) {
  if (estado.amanecio || !estado.hogueras) return;
  if (estado.desgasteDesde === undefined) {
    if (!estado.hogueras.some((h) => h.encendidaEn !== undefined)) return;
    // En una partida guardada de antes, el reloj arranca ahora: nadie pierde torres por lo que ya jugó.
    estado.desgasteDesde = estado.tiempo;
    eventos.push({ tipo: 'desgasteEmpieza' });
  }
  if (estado.tiempo < (estado.proximoDesgaste ?? 0)) return;
  estado.proximoDesgaste = estado.tiempo + CADA;
  for (const c of [...estado.construcciones]) {
    if (!seGasta(c)) continue;
    const lleva = edad(estado, c);
    if (lleva >= D.cae) {
      eventos.push({ tipo: 'destruida', que: c.tipo, x: c.x, y: c.y, gastada: true });
      quitarConstruccion(estado, c);
      continue;
    }
    // Avisa una vez al gastarse y otra cuando está por caerse.
    const aviso = lleva >= D.cae - D.avisa ? 2 : lleva >= D.sana ? 1 : 0;
    if (aviso > (c.aviso ?? 0)) eventos.push({ tipo: aviso === 2 ? 'porCaer' : 'gastada', id: c.id, x: c.x, y: c.y });
    c.aviso = aviso;
  }
}
