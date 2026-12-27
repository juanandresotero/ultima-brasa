// Los seis números del héroe en su pantalla, en un solo tablero. Arriba la vida y el ki, que se gastan: cada uno con un tanque lleno hasta
// donde le queda. Abajo los otros cuatro, con una barrita que dice qué parte es del equipo.
import { atributosHeroe } from '../reglas/heroe.js';
import { pintada } from './piezas-pintadas.js';

const EMBLEMAS = { vida: 'corazon', ki: 'ki', danio: 'espada', cadencia: 'sable', velocidad: 'alada', luz: 'farol' };

// Nombre, qué quiere decir, cuánto vale, con cuántos decimales y, en los que se gastan, cuánto le queda.
const DATOS = {
  vida: ['Vida', 'Lo que aguanta antes de caer. La luz de la base lo cura.', (a) => a.vidaMax, 0, (h) => h.vida],
  ki: ['Ki', 'Con esto usa sus poderes. En la luz se carga y a oscuras se gasta. Cuanto más tiene, más fuerte pega.', (a) => a.kiMax, 0, (h) => h.ki],
  danio: ['Daño', 'Lo que saca cada golpe. A oscuras pega menos.', (a) => a.golpe * a.fuerza, 0],
  cadencia: ['Golpes por segundo', 'Cuántas veces pega en un segundo. Depende del arma.', (a) => a.cadencia, 1],
  velocidad: ['Velocidad', 'Casillas que camina en un segundo. A oscuras va más lento.', (a) => a.velocidad, 1],
  luz: ['Luz propia', 'Hasta cuántas casillas alumbra. Crece con su ki.', (a) => a.luzMax, 1],
};

/** Las seis placas. La barra de la vida y del ki dice cuánto le queda; la de los demás, qué parte del número es del equipo. */
export function placasHeroe(h) {
  const a = atributosHeroe(h);
  const pelado = atributosHeroe({ ...h, piezas: {} });
  return Object.entries(DATOS).map(([k, [nombre, texto, valor, decimales, queda]]) => {
    const n = valor(a);
    const suyo = valor(pelado);
    const mas = Math.round((n / suyo - 1) * 100);
    const equipo = mas ? `${mas > 0 ? '+' : '−'}${Math.abs(mas)} %` : '';
    const lleno = Math.round(Math.min(1, Math.max(0, queda ? queda(h) / n : suyo / n)) * 100);
    const pie = queda ? `Le queda ${Math.ceil(queda(h))} de ${Math.round(n)}.` : '';
    const numero = `<b>${n.toFixed(decimales)}</b><small>${nombre.replace('segundo', 's')}</small>${equipo ? `<em class="${mas < 0 ? 'menos' : ''}">${equipo}</em>` : ''}`;
    const adentro = `<i class="medallon">${pintada(EMBLEMAS[k])}</i>${numero}<span class="${queda ? 'tanque' : 'tira'}"><u style="width: ${lleno}%"></u></span>`;
    return `<div class="dato ${k}${queda ? ' vital' : ''}" data-tip="${nombre}|${texto}${pie ? ` ${pie}` : ''}${equipo ? ` Por lo que lleva puesto: ${equipo}.` : ''}">${adentro}</div>`;
  }).join('');
}
