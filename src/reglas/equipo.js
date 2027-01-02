// Cuánto vale de verdad una pieza de equipo: su nivel y sus habilidades juntos, no solo el nivel.
import { ARMAS } from '../datos.js';
import { atributosHeroe } from './heroe.js';

// Cuánto pesa cada cosa que cambia una pieza. Las que van con logaritmo se comparan por proporción: 10 % más de daño pesa igual con cualquier héroe.
const PESOS = [
  [(a) => Math.log(a.golpe * a.fuerza * a.cadencia), 1], [(a) => Math.log(a.vidaMax), 1], [(a) => Math.log(a.velocidad), 0.8], [(a) => Math.log(a.kiMax), 0.5],
  [(a) => Math.log(a.kiEnSombra), -0.35], [(a) => Math.log(a.kiEnLuz), 0.15], [(a) => Math.log(a.espera), -0.6], [(a) => Math.log(a.vista), -0.25], [(a) => Math.log(a.curaEnLuz), 0.1],
  [(a) => a.alcance, 0.2], [(a) => a.blancos, 0.07], [(a) => a.luzMax, 0.08], [(a) => a.robo, 2], [(a) => a.espinas, 0.4], [(a) => a.veta, 0.35], [(a) => a.bloqueo, 0.8],
  [(a) => Math.log(a.poder), 0.5], [(a) => Math.log(1 - a.freno), -1], [(a) => Math.log(1 - a.para), -1],
];

/** El héroe con esa pieza puesta (o sin ninguna), descansado: con el ki lleno y sin nada pasajero, para que una pieza diga siempre lo mismo. */
export const conLaPieza = (h, ranura, pieza, medida) => atributosHeroe({ ...h, piezas: { ...h.piezas, [ranura]: pieza }, ki: Infinity, animo: 0, enSombra: false, volando: false, dones: [], prestados: null }, medida);
/** Lo que da una pieza solo por ser lo que es y por su nivel, sin su magia: el héroe sin nada en ese lugar, y con ella pelada. */
export const loSuyo = (h, { ranura, grado, clase }) => [null, { ranura, grado, ...(clase && { clase }) }].map((p) => conLaPieza(h, ranura, p));

/** Lo que vale el héroe con esa pieza puesta y el ki lleno. El tipo de arma no cuenta: daga o mazo es cuestión de gusto, así que todas se miden como espadas; lo que sí cuenta es si es la familia que le rinde a su clase. */
function valeCon(h, ranura, pieza) {
  const a = conLaPieza(h, ranura, pieza, ranura === 'arma' ? ARMAS.espada : undefined);
  return PESOS.reduce((t, [medir, peso]) => t + medir(a) * peso, 0);
}

/** Cuánto mejor es que la que lleva puesta: 0,12 es 12 % mejor; negativo, peor. */
export const ventaja = (h, pieza) => Math.exp(valeCon(h, pieza.ranura, pieza) - valeCon(h, pieza.ranura, h.piezas[pieza.ranura])) - 1;
/** Si conviene ponérsela. Por menos de 1 % no vale la pena avisar. */
export const esMejor = (h, pieza) => ventaja(h, pieza) >= 0.01;
