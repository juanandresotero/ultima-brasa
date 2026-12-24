import { CONSTRUCCIONES } from '../datos.js';
import { bono } from './arbol.js';

/** En Oleadas todo cuenta como iluminado: la luz solo es regla en Expansión. */
export const iluminada = (estado, x, y) => estado.modo !== 'expansion' || estado.luz[y * estado.lado + x] === 1;

export const fuentesDeLuz = (estado) => estado.construcciones.filter((c) => CONSTRUCCIONES[c.tipo].luz);
export const radioLuz = (estado, tipo) => CONSTRUCCIONES[tipo].luz + bono(estado, 'luz');

export function iluminar(estado) {
  const { luz, lado } = estado;
  luz.fill(0);
  for (const c of fuentesDeLuz(estado)) {
    const r = radioLuz(estado, c.tipo);
    for (let y = Math.max(0, c.y - r); y <= Math.min(lado - 1, c.y + r); y++) {
      for (let x = Math.max(0, c.x - r); x <= Math.min(lado - 1, c.x + r); x++) {
        if ((x - c.x) ** 2 + (y - c.y) ** 2 <= r * r) luz[y * lado + x] = 1;
      }
    }
  }
  // `luzBase` es la luz firme de las construcciones; la del héroe se suma aparte porque va y viene.
  estado.luzBase.set(luz);
  const h = estado.heroe;
  if (h?.luz) {
    const [cx, cy, r] = [Math.round(h.x), Math.round(h.y), h.luz];
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(lado - 1, cy + r); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(lado - 1, cx + r); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) luz[y * lado + x] = 1;
      }
    }
  }
  estado.versionLuz++;
}
