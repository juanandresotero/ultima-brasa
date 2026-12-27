// La Llavera: la última que cuidaba la cárcel, sola desde que nadie vino a relevarla. Tiene la llave de la primera hoguera, pero no ve sin luz:
// camina despacio por el pasillo solo si el héroe va con ella, y con monstruos cerca se agacha y espera. No se la puede lastimar: no hay forma de perderla.
import { LLAVERA as L } from '../datos.js';
import { despejado } from './crias.js';
import { emboscar } from './espejos.js';
import { distancia, indice } from './estado.js';
import { vivo } from './heroe.js';
import { rutasHacia } from './rutas.js';

export function ponerLlavera(estado, { x, y }) {
  estado.llavera = { id: 0.0011, tipo: 'llavera', x, y, antesX: x, antesY: y, vida: 1, vidaMax: 1, golpeEn: 0, vista: false, llego: false, agachada: 0, ruta: null, va: 0, sustos: 0 };
}

/** Por dónde va: las casillas hasta quedar a un paso de la hoguera. */
function trazar(estado, l) {
  const { hogueras: [hoguera], lado } = estado;
  const siguiente = rutasHacia(estado, { x: hoguera.x, y: hoguera.y });
  const ruta = [];
  for (let i = indice(estado, l.x, l.y); i >= 0 && ruta.length < 999; i = siguiente[i]) {
    const p = { x: i % lado, y: Math.floor(i / lado) };
    if (distancia(p, hoguera) < L.seDetiene) break;
    ruta.push(p);
  }
  return ruta;
}

export function pasoLlavera(estado, dt, eventos) {
  const l = estado.llavera;
  if (!l) return;
  [l.antesX, l.antesY] = [l.x, l.y];
  if (l.llego) return;
  l.ruta ??= trazar(estado, l);
  if (estado.hogueras[0].encendidaEn !== undefined) { // ya arde: la llave no hace falta
    const { x, y } = l.ruta.at(-1) ?? l;
    Object.assign(l, { x, y, antesX: x, antesY: y, llego: true, agachada: 0 });
    return;
  }
  const h = vivo(estado);
  if (!h) return;
  const d = distancia(h, l);
  if (!l.vista) {
    if (d > L.ve) return;
    l.vista = true;
    eventos.push({ tipo: 'llavera', x: l.x, y: l.y });
  }
  // Si algo quedó dando vueltas y nadie lo saca, al rato junta coraje y sigue: nunca queda trabada.
  const susto = estado.enemigos.some((e) => e.vida > 0 && distancia(e, l) <= L.teme && despejado(estado, e, l));
  l.agachada = susto ? l.agachada + dt : 0;
  if ((susto && l.agachada < L.aguanta) || d > L.sigue) return;
  const meta = l.ruta[l.va];
  if (!meta) {
    l.llego = true;
    eventos.push({ tipo: 'llaveraLlega', x: l.x, y: l.y });
    return;
  }
  const falta = distancia(l, meta);
  const f = Math.min(1, (L.velocidad * dt) / (falta || 1));
  l.x += (meta.x - l.x) * f;
  l.y += (meta.y - l.y) * f;
  if (f === 1 || !falta) l.va++;
  if (l.va / l.ruta.length < (L.sustos[l.sustos] ?? Infinity)) return;
  l.sustos++;
  const cantidad = emboscar(estado, { x: Math.round(l.x), y: Math.round(l.y) }, L.salen);
  if (cantidad) eventos.push({ tipo: 'llaveraSusto', x: l.x, y: l.y, cantidad });
}
