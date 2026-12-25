// Copia de seguridad: todas las partidas, las brasas y lo comprado, en un archivo que se guarda donde la persona quiera.
import { desempacar, empacar } from '../reglas/empaque.js';
import { cargarTodas, reponer } from './guardado.js';
import { guardarPerfil, perfil } from './perfil.js';
import { VERSION } from '../version.js';

const pasar = async (datos, por) => new Uint8Array(await new Response(new Blob([datos]).stream().pipeThrough(por)).arrayBuffer());

/** Baja el archivo. Devuelve cuántas partidas lleva. */
export async function bajarCopia() {
  const partidas = await cargarTodas();
  const texto = JSON.stringify({ juego: 'ultima-brasa', version: VERSION, fecha: Date.now(), perfil, partidas: partidas.map(({ version, fecha, estado }) => ({ version, fecha, estado: empacar(estado) })) });
  const archivo = new Blob([await pasar(texto, new CompressionStream('gzip'))], { type: 'application/octet-stream' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(archivo), download: `ultima-brasa-${new Date().toISOString().slice(0, 10)}.brasa` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return partidas.length;
}

/** Lee el archivo sin tocar nada todavía. Tira un error si no es una copia del juego. */
export async function leerCopia(archivo) {
  const copia = JSON.parse(new TextDecoder().decode(await pasar(archivo, new DecompressionStream('gzip'))));
  if (copia.juego !== 'ultima-brasa' || !Array.isArray(copia.partidas) || typeof copia.perfil?.brasas !== 'number') throw new Error('No es una copia');
  return { ...copia, partidas: copia.partidas.map((p) => ({ ...p, estado: desempacar(p.estado) })) };
}

/** Reemplaza lo que hay por lo de la copia. Después hay que volver a cargar la página. */
export async function ponerCopia(copia) {
  await reponer(copia.partidas);
  for (const k of Object.keys(perfil)) if (k in copia.perfil) perfil[k] = copia.perfil[k];
  guardarPerfil();
}
