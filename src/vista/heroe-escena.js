// La noche del menú (el sol muerto, las sierras, el bosque negro) como fondo de los tres nichos de elegir clase.
// Se pinta una sola vez, con los mismos pinceles de la apertura.
import { pintarBosque, pintarCielo, pintarDisco, pintarLejos, pintarRayos } from './apertura-pinturas.js';

const SOL = [0, -225, 0.6]; // dónde va y de qué tamaño, contra el del menú: atrás de la cabeza de cada uno
const [A, B] = [400, 470]; // medio ancho y medio alto del pedazo de mundo que entra, en unidades del dibujo

let noche;
/** La noche como imagen de fondo (`url(...)`). Se pinta la primera vez que hace falta. */
export function fondoNoche() {
  if (noche) return noche;
  const [x, y, tam] = SOL;
  const lienzo = Object.assign(document.createElement('canvas'), { width: A * 2, height: B * 2 });
  const c = lienzo.getContext('2d');
  const capa = (pintar) => { c.save(); c.translate(A, B); pintar(); c.restore(); };
  capa(() => pintarCielo(c, A, B));
  for (const pintar of [() => pintarRayos(c, 11, true), () => pintarDisco(c)]) capa(() => { c.translate(x, y); c.scale(tam, tam); pintar(); });
  capa(() => pintarLejos(c, A));
  // El bosque va espejado: enmarca igual de los dos lados y no trae la silueta del héroe del menú.
  for (const lado of [1, -1]) capa(() => { c.beginPath(); c.rect(lado > 0 ? 0 : -A, -B, A, B * 2); c.clip(); c.scale(lado, 1); pintarBosque(c, A); });
  // En chico se pierde lo oscuro: se aclara un poco al pasarla.
  const clara = Object.assign(document.createElement('canvas'), { width: A * 2, height: B * 2 });
  const d = clara.getContext('2d');
  d.filter = 'brightness(1.45) contrast(1.05)';
  d.drawImage(lienzo, 0, 0);
  noche = `url(${clara.toDataURL('image/webp', 0.9)})`;
  return noche;
}
