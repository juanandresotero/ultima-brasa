// Los seis números del héroe en su pantalla, en un solo tablero. Arriba la vida y el ki, que se gastan: cada uno con un tanque lleno hasta
// donde le queda. Abajo los otros cuatro, con una barrita que dice qué parte es del equipo.
import { atributosHeroe } from '../reglas/heroe.js';

const svg = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const EMBLEMAS = {
  vida: svg(`<path d="M24 42C8 31 4 22 7 14c3-8 13-8 17 1 4-9 14-9 17-1 3 8-1 17-17 28z" fill="#e2483d"/><path d="M24 15c4-9 14-9 17-1 3 8-1 17-17 28z" fill="#a82a2c"/><path d="M11 21c-1-6 2-9 6-9" fill="none" stroke="#ffc2b3" stroke-width="3.200" stroke-linecap="round"/>`),
  ki: svg(`<path d="M25 3c2 9 14 14 14 27a15 15 0 0 1-30 0c0-7 5-10 6-17 3 2 5 4 6 7 4-5 5-10 4-17z" fill="#2f86e0"/><path d="M25 3c2 9 14 14 14 27a15 15 0 0 1-15 15c9-9 8-19 0-25 2-5 2-10 1-17z" fill="#1c57ab"/><path d="M24 21c1 6 7 8 7 14a7 7 0 0 1-14 0c0-4 2-5 3-8 1 1 2 2 2 3 2-3 2-5 2-9z" fill="#8fdcff"/><path d="M24 31c1 3 3 4 3 6a3 3 0 0 1-6 0c0-2 2-3 3-6z" fill="#f2fcff"/>`),
  danio: svg(`<path d="M44 4 41 16 19 38l-9-9L32 7z" fill="#f3f6fa"/><path d="M44 4 41 16 19 38l-4.500-4.500z" fill="#9fb0c2"/><path d="M44 4 14.500 33.500" stroke="#6f8296" stroke-width="1.200"/><path d="m7 26 15 15-3.500 3.500L3.500 29.500z" fill="#ffae45"/><path d="m14.500 33.500 7.500 7.500-3.500 3.500-7.500-7.500z" fill="#c8701f"/><path d="m9 34 5 5-6 6-5-5z" fill="#6b4226"/><circle cx="5" cy="43" r="3.400" fill="#ffae45"/>`),
  cadencia: svg(`<path d="M5 33C9 17 20 7 38 5 25 12 16 21 13 36z" fill="#ffe08a"/><path d="M13 40c4-13 13-21 27-23-10 6-17 13-19 25z" fill="#f2b233"/><path d="M23 44c3-9 9-14 19-15-7 4-11 8-12 16z" fill="#b8741a"/><path d="M8 30C13 17 22 10 33 7" fill="none" stroke="#fffbe8" stroke-width="1.600" stroke-linecap="round"/>`),
  velocidad: svg(`<path d="M18 6h13v19c0 3 2 4 5 5 5 2 8 4 8 9H18z" fill="#58b26a"/><path d="M25 6h6v19c0 3 2 4 5 5 5 2 8 4 8 9H25z" fill="#33784a"/><path d="M17 38h28v5H17z" fill="#6b4226"/><path d="M16.500 4h16v5h-16z" fill="#dff5d8"/><path d="M19 13C13 9 7 9 2 11c3 1 4 2 5 4-2 0-3 0-4 1 3 1 4 2 5 4-1 0-2 0-3 1 5 4 10 4 14 1z" fill="#f4fbf0"/><path d="M19 17c-5-2-9-2-12-2M19 20c-4-1-7-1-11 0" stroke="#9cc7a4" stroke-width="1.300" fill="none"/>`),
  luz: svg(`<g class="rayos" stroke="#ffd36b" stroke-width="2.600" stroke-linecap="round"><path d="M5 13 1.500 11M4 25H.5M6 36l-3 2M43 13l3.500-2M44 25h3.500M42 36l3 2"/></g><path d="M17 10a7 7 0 0 1 14 0" fill="none" stroke="#8a6a3c" stroke-width="2.600"/><path d="M13 14 24 7l11 7z" fill="#a97c3f"/><path d="M13 14h22l-2 24H15z" fill="#ffcf5e"/><path d="M24 14h11l-2 24h-9z" fill="#f0a030"/><path d="M24 17c1 5 6 7 6 12a6 6 0 0 1-12 0c0-5 5-6 6-12z" fill="#fff6d2"/><path d="M12 38h24v5H12z" fill="#a97c3f"/><path d="M24 38h12v5H24zM24 7l11 7H24z" fill="#77552a"/><path d="M18.500 14 19.500 38M29.500 14l-1 24" stroke="#77552a" stroke-width="1.600"/>`),
};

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
  h = { ...h, ki: Infinity }; // lo que pega se muestra con el ki lleno
  const a = atributosHeroe(h);
  const pelado = atributosHeroe({ ...h, piezas: {} });
  return Object.entries(DATOS).map(([k, [nombre, texto, valor, decimales, queda]]) => {
    const n = valor(a);
    const suyo = valor(pelado);
    const mas = Math.round((n / suyo - 1) * 100);
    const equipo = mas ? `${mas > 0 ? '+' : '−'}${Math.abs(mas)} %` : '';
    const lleno = Math.round(Math.min(1, Math.max(0, queda ? queda(h) / n : suyo / n)) * 100);
    const pie = queda ? `Le queda ${Math.ceil(queda(h))} de ${Math.round(n)}.` : '';
    const numero = `<b>${n.toFixed(decimales)}</b><small>${nombre.replace(' por segundo', '/s')}</small>${equipo ? `<em class="${mas < 0 ? 'menos' : ''}">${equipo}</em>` : ''}`;
    const adentro = `<i class="medallon">${EMBLEMAS[k]}</i>${numero}<span class="${queda ? 'tanque' : 'tira'}"><u style="width: ${lleno}%"></u></span>`;
    return `<div class="dato ${k}${queda ? ' vital' : ''}" data-tip="${nombre}|${texto}${pie ? ` ${pie}` : ''}${equipo ? ` Por lo que lleva puesto: ${equipo}.` : ''}">${adentro}</div>`;
  }).join('');
}
