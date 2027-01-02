import { CONSTRUCCIONES, CUEVA, ESPEJOS, HEROE, ISLAS } from '../datos.js';
import { bono } from './arbol.js';

/** En Oleadas todo cuenta como iluminado: la luz solo es regla en Expansión. */
export const iluminada = (estado, x, y) => estado.modo !== 'expansion' || estado.luz[y * estado.lado + x] === 1;

/** Si esa construcción alumbra ahora: en obra todavía no, salvo que esté reemplazando a otra luz. */
export const daLuz = (c) => Boolean(CONSTRUCCIONES[c.tipo].luz) && (!c.obra || c.obra.alumbra);
export const fuentesDeLuz = (estado) => estado.construcciones.filter(daLuz);
/** Todo lo que alumbra firme, con su radio. La hoguera a la que llega el rayo de los espejos ya tiene luz, aunque no arda. */
export function luces(estado) {
  const lista = fuentesDeLuz(estado).map((c) => ({ x: c.x, y: c.y, radio: radioLuz(estado, c.tipo) }));
  const h = estado.rayoLlego && estado.hogueras[2];
  if (h && !h.encendida) lista.push({ x: h.x, y: h.y, radio: ESPEJOS.alumbra });
  // Los puentes de las islas son de luz: una vez tendidos, alumbran solos de punta a punta.
  if (estado.islas) for (const p of estado.puertas) if (p.abierta) for (let i = 0; i < p.casillas.length; i += 4) lista.push({ x: p.casillas[i].x, y: p.casillas[i].y, radio: ISLAS.puenteAlumbra });
  return lista;
}
export const radioLuz = (estado, tipo) => CONSTRUCCIONES[tipo].luz + bono(estado, 'luz');

/** Hasta dónde llega la nube que dejó una bomba, o un pedazo de su estela. */
export const radioNube = (d) => d.radio ?? HEROE.bomba.radio;
/** Lo que alumbran las bombas de luz del héroe (bombas.js): la chispa de las que todavía rebotan y la zona de las que ya explotaron. */
const deBombas = (estado) => [...(estado.bombas ?? []).map((b) => [b.x, b.y, HEROE.bomba.chispa]), ...(estado.destellos ?? []).map((d) => [d.x, d.y, radioNube(d)])];
/** Pone `valor` en todas las casillas de un círculo. */
function pintarDisco(mapa, lado, cx, cy, r, valor) {
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(lado - 1, cy + r); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(lado - 1, cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) mapa[y * lado + x] = valor;
  }
}

/** En la cueva no hay más luz que la del héroe: por donde pasa queda encendido, y se apaga de a poco. */
function iluminarHuella(estado) {
  const { huella, luz, lado, tiempo, heroe: h } = estado;
  if (!h.muertoHasta) {
    const r = Math.max(CUEVA.luz, h.luz);
    for (let y = Math.max(0, Math.floor(h.y - r)); y <= Math.min(lado - 1, h.y + r); y++) {
      for (let x = Math.max(0, Math.floor(h.x - r)); x <= Math.min(lado - 1, h.x + r); x++) if ((x - h.x) ** 2 + (y - h.y) ** 2 <= r * r) huella[y * lado + x] = tiempo;
    }
  }
  for (const [x, y, r] of deBombas(estado)) pintarDisco(huella, lado, x, y, r, tiempo);
  for (let i = 0; i < luz.length; i++) luz[i] = tiempo - huella[i] < CUEVA.dura ? 1 : 0;
  estado.luzBase.set(luz); // en lo recorrido el héroe se recupera como en su base
  estado.versionLuz++;
}

export function iluminar(estado) {
  if (estado.huella) return iluminarHuella(estado);
  const { luz, lado } = estado;
  if (estado.amanecio || estado.luzTotal || estado.modo !== 'expansion') { // ya no queda nada a oscuras; en Oleadas y Asedio, nunca hubo: el héroe está siempre en su casa
    luz.fill(1);
    estado.luzBase.fill(1);
    estado.versionLuz++;
    return;
  }
  luz.fill(0);
  for (const { radio: r, ...c } of luces(estado)) {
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
  for (const [x, y, r] of deBombas(estado)) pintarDisco(luz, lado, x, y, r, 1); // como la del héroe: va y viene
  estado.versionLuz++;
}
