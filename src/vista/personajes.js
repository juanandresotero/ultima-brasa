// Los jugadores (en el código, personajes): hasta cuatro. Cada uno tiene lo suyo y nada más: sus brasas y compras, su diario, sus teclas y opciones, y sus partidas guardadas.
// Siempre se juega como uno de ellos. El primero es el de siempre: usa las mismas claves que antes de que hubiera personajes, así que todo lo que
// ya estaba guardado es suyo sin mover nada de lugar.
const CLAVE = 'personajes';
export const MAXIMO = 4;
const LARGO = 18; // letras de un nombre
/** Lo que cada personaje guarda en el navegador con su propia clave (perfil.js, diario.js, controles.js, sonido.js, musica.js). */
const SUYO = ['perfil', 'diario', 'controles', 'sonido', 'musica'];

function leer() {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE));
    if (g?.lista?.length && g.lista.some((p) => p.id === g.actual)) return g;
  } catch { /* sin permiso o roto: se arranca con uno */ }
  return { actual: 0, lista: [{ id: 0, nombre: '' }] }; // el de siempre, todavía sin nombre: el menú se lo pide antes de dejar seguir
}
const datos = leer();
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* sin permiso para recordar: vale solo por ahora */ } };
const limpiar = (nombre) => String(nombre ?? '').replace(/[<>&"]/g, '').trim().slice(0, LARGO);

/** Todos, en orden: [{ id, nombre, actual }]. */
export const personajes = () => [...datos.lista].sort((a, b) => a.id - b.id).map((p) => ({ ...p, actual: p.id === datos.actual }));
export const personajeActual = () => datos.lista.find((p) => p.id === datos.actual);
/** La clave con la que ese personaje guarda algo en el navegador. La del primero es la de siempre. */
export const claveDe = (nombre, id = datos.actual) => (id ? `${nombre}:${id}` : nombre);

/** Crea uno, de cero, y pasa a ser el de ahora. Devuelve su id, o null si ya hay cuatro o no trae nombre: el nombre es obligatorio. Después hay que volver a cargar la página. */
export function crearPersonaje(nombre) {
  if (datos.lista.length >= MAXIMO || !limpiar(nombre)) return null;
  const id = Array.from({ length: MAXIMO }, (_, i) => i).find((i) => !datos.lista.some((p) => p.id === i));
  olvidar(id); // por si quedó algo de uno borrado
  datos.lista.push({ id, nombre: limpiar(nombre) });
  datos.actual = id;
  guardar();
  return id;
}
/** Pasa a jugar como ese. Después hay que volver a cargar la página. */
export function usarPersonaje(id) {
  if (!datos.lista.some((p) => p.id === id)) return false;
  datos.actual = id;
  guardar();
  return true;
}
export function renombrarPersonaje(id, nombre) {
  const p = datos.lista.find((o) => o.id === id);
  if (!p || !limpiar(nombre)) return false;
  p.nombre = limpiar(nombre);
  guardar();
  return true;
}
/** Borra uno con todo lo suyo (sus partidas las borra guardado.js). El último no se borra: siempre hay uno. Si era el de ahora, pasa a serlo otro. */
export function borrarPersonaje(id) {
  if (datos.lista.length < 2 || !datos.lista.some((p) => p.id === id)) return false;
  datos.lista = datos.lista.filter((p) => p.id !== id);
  if (datos.actual === id) datos.actual = datos.lista[0].id;
  olvidar(id);
  guardar();
  return true;
}
function olvidar(id) {
  try { for (const k of SUYO) localStorage.removeItem(claveDe(k, id)); } catch { /* sin permiso: no había nada */ }
}
/** Lo que se sabe de uno sin entrar: sus brasas y la clase de su héroe, o null si todavía no jugó. */
export function resumenDe(id) {
  try {
    const p = JSON.parse(localStorage.getItem(claveDe('perfil', id)));
    return p ? { brasas: p.brasas ?? 0, vocacion: p.heroe?.vocacion ?? null, gano: Boolean(p.gano) } : null;
  } catch { return null; }
}
