// Los controles: qué tecla hace cada cosa. Se cambian desde el menú (Cómo se juega > Controles) y quedan guardados en este equipo.
// Los números (construir), Esc, Tab, las flechas (cámara) y el mouse son fijos.
import { claveDe } from './personajes.js';
const CLAVE = claveDe('controles'); // cada personaje tiene las suyas

/** Cada acción: cómo se la nombra, su tecla de fábrica y en qué grupo va. */
export const ACCIONES = {
  arriba: ['Caminar hacia arriba', 'w', 'heroe'], abajo: ['Caminar hacia abajo', 's', 'heroe'], izquierda: ['Caminar a la izquierda', 'a', 'heroe'], derecha: ['Caminar a la derecha', 'd', 'heroe'],
  poder1: ['Primer poder', 'q', 'heroe'], poder2: ['Segundo poder', 'e', 'heroe'], poder3: ['Tercer poder', 'f', 'heroe'], poder4: ['Cuarto poder', 'c', 'heroe'], poder5: ['Quinto poder', 'v', 'heroe'],
  volar: ['Volar (con las alas)', 'z', 'heroe'], automatico: ['Poderes automáticos', 'g', 'heroe'], ascua: ['Pedirle fuerza a Ascua', 'o', 'heroe'], equipo: ['Tu héroe y su mochila', 'i', 'heroe'], poderes: ['Árbol de poderes', 'p', 'heroe'], esencias: ['Usar una esencia', 'y', 'heroe'],
  pausa: ['Pausa', ' ', 'base'], mejoras: ['Mejoras', 't', 'base'], sugerida: ['Subir lo sugerido', 'u', 'base'], vender: ['Vender varias', 'x', 'base'], guerreros: ['Mover a los guerreros, o las minas, de la torre elegida', 'l', 'base'], reparar: ['Reparar todo', 'r', 'base'], adelantar: ['Avivar el Núcleo (en Oleadas, adelantar la noche)', 'n', 'base'],
  historia: ['La historia hasta acá', 'j', 'vista'], camara: ['Ver con los ojos del héroe', 'b', 'vista'], viajar: ['Viajar entre tus luces', 'm', 'vista'], ocultar: ['Ocultar la interfaz', 'h', 'vista'], tienda: ['Mi equipo', 'k', 'vista'],
};
export const GRUPOS = { heroe: 'El héroe', base: 'La base', vista: 'La vista' };
export const FIJAS = [['1 a 0', 'Elegir qué construir'], ['Flechas', 'Mover la cámara'], ['Rueda', 'Acercar y alejar'], ['Esc', 'Soltar lo elegido y cerrar ventanas'], ['Tab', 'Con los ojos del héroe: usar el mouse']];
const PROHIBIDAS = /^(\d|escape|tab|arrow.*|shift|control|alt|meta|capslock|f\d+|contextmenu|dead|unidentified)$/;
const NOMBRES = { ' ': 'Espacio', enter: 'Enter', backspace: 'Borrar' };

const deFabrica = () => Object.fromEntries(Object.entries(ACCIONES).map(([accion, [, tecla]]) => [accion, tecla]));
function leer() {
  try { return { ...deFabrica(), ...JSON.parse(localStorage.getItem(CLAVE)) }; } catch { return deFabrica(); }
}
const teclas = leer();
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(teclas)); } catch { /* sin permiso para recordar: vale solo por ahora */ }
}

export const teclaDe = (accion) => teclas[accion];
/** Cómo se muestra una tecla: en mayúscula, y con nombre las que no se ven. */
export const nombreTecla = (tecla) => NOMBRES[tecla] ?? tecla.toUpperCase();
/** Cambia {accion} por la tecla que tenga puesta: así ningún texto nombra una que ya no es. */
export const conTeclas = (texto) => texto.replace(/\{(\w+)\}/g, (todo, accion) => (ACCIONES[accion] ? nombreTecla(teclaDe(accion)) : todo));
export const accionDe = (tecla) => Object.keys(teclas).find((accion) => teclas[accion] === tecla);
export const cambiada = (accion) => teclas[accion] !== ACCIONES[accion][1];

/** Le pone otra tecla a una acción. Si otra la usaba, se quedan cambiadas entre sí. Devuelve el motivo si no se puede, o null. */
export function cambiarTecla(accion, tecla) {
  if (PROHIBIDAS.test(tecla)) return 'Esa tecla no se puede usar: está reservada';
  const otra = accionDe(tecla);
  if (otra && otra !== accion) teclas[otra] = teclas[accion];
  teclas[accion] = tecla;
  guardar();
  return null;
}

export function restaurarTeclas() {
  Object.assign(teclas, deFabrica());
  guardar();
}

// Las que están apretadas ahora, para caminar.
const apretadas = new Set();
addEventListener('keydown', (e) => apretadas.add(e.key.toLowerCase()));
addEventListener('keyup', (e) => apretadas.delete(e.key.toLowerCase()));
addEventListener('blur', () => apretadas.clear());
export const apretada = (accion) => apretadas.has(teclas[accion]);
