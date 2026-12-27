// El fondo de la ventana del héroe: el mundo del menú (el sol muerto, las sierras, el bosque negro) con él solo adelante.
// Se pinta una sola vez, con los mismos pinceles de la apertura; lo que se mueve (ojos, brasas, murciélagos, relámpago) va en personaje.css.
// La misma noche hace de fondo a los tres nichos de elegir clase.
import { pintarBosque, pintarCielo, pintarDisco, pintarLejos, pintarRayos } from './apertura-pinturas.js';

// Dónde va el sol y de qué tamaño (contra el del menú). En los nichos de elegir clase, atrás de la cabeza; en el retrato, asomando sobre el hombro.
const SOLES = { nicho: [0, -225, 0.6], retrato: [-215, -265, 0.46] };
const [A, B] = [400, 470]; // medio ancho y medio alto del pedazo de mundo que entra, en unidades del dibujo
const OJOS = [[7, 60, 1], [17, 73, 0.7], [83, 63, 0.9], [91, 76, 0.65], [73, 80, 0.55], [3, 84, 0.6]]; // dónde se abren, en % del cuadro, y de qué tamaño
const MURCIELAGO = "url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 40 16%22%3E%3Cpath fill=%22%23020306%22 d=%22M20 5l2-3 1 3 4-4 5 2 8 6-7-2-3 3-3-3-3 5-4 3-4-3-3-5-3 3-3-3-7 2 8-6 5-2 4 4 1-3z%22/%3E%3C/svg%3E')";

const noches = {};
/** La noche del menú como imagen de fondo (`url(...)`), con el sol donde pide ese encuadre. Se pinta la primera vez que hace falta. */
export function fondoNoche(encuadre = 'nicho') {
  if (noches[encuadre]) return noches[encuadre];
  const [x, y, tam] = SOLES[encuadre];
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
  noches[encuadre] = `url(${clara.toDataURL('image/webp', 0.9)})`;
  return noches[encuadre];
}

export function vestirEscena() {
  const aire = document.getElementById('per-aire');
  if (aire.firstChild) return;
  document.getElementById('per-escena').style.setProperty('--noche', fondoNoche('retrato'));
  aire.innerHTML = `<i class="rayo"></i>${OJOS.map(([x, y, s], i) => `<i class="ojos" style="left: ${x}%; top: ${y}%; scale: ${s}; animation-delay: ${-i * 2.7}s; animation-duration: ${11 + i * 2}s"></i>`).join('')}
    ${[0, 1].map((i) => `<i class="murcielago m${i}" style="background-image: ${MURCIELAGO}"></i>`).join('')}
    ${Array.from({ length: 14 }, (_, i) => `<i class="mota" style="--x: ${6 + ((i * 37) % 88)}%; --d: ${(i * 1.9) % 11}s; --v: ${7 + (i % 5)}s"></i>`).join('')}`;
}
