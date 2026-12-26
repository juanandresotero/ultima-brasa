// La red de seguridad: si algo se rompe, en vez de quedar la pantalla quieta sin explicación aparece un cartel con lo que pasó,
// para poder contarlo. Se muestra una sola vez por cada falla distinta.
import { VERSION } from '../version.js';

const vistas = new Set();

/** Muestra la falla en pantalla. `donde`: en qué parte del juego saltó. */
export function avisarFalla(error, donde = '') {
  const texto = `${error?.message ?? error}`;
  const lugar = `${error?.stack ?? ''}`.split('\n').find((l) => l.includes('/src/'))?.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '') ?? '';
  const clave = `${texto} ${lugar}`;
  if (vistas.has(clave)) return;
  vistas.add(clave);
  console.error(error);
  let cartel = document.getElementById('falla');
  if (!cartel) {
    cartel = Object.assign(document.createElement('div'), { id: 'falla' });
    cartel.style.cssText = 'position:fixed;z-index:9999;left:50%;top:10px;transform:translateX(-50%);max-width:min(760px,94vw);padding:10px 40px 10px 14px;font:14px/1.35 system-ui,sans-serif;color:#ffe9e0;background:#5a140cf2;box-shadow:0 0 0 2px #ff6b57,0 6px 24px #000c;';
    cartel.onclick = (e) => { if (e.target.tagName === 'BUTTON') cartel.remove(); };
    document.body.append(cartel);
  }
  const renglon = document.createElement('p');
  renglon.style.cssText = 'margin:0 0 4px';
  renglon.textContent = `Versión ${VERSION}${donde ? `, ${donde}` : ''}: ${texto}${lugar ? ` (${lugar})` : ''}`;
  if (!cartel.firstChild) cartel.innerHTML = '<b style="display:block;margin-bottom:4px">Algo falló. Sacale una captura a este cartel y mandámela.</b><button aria-label="Cerrar" style="position:absolute;top:6px;right:8px;width:26px;height:26px;padding:0;color:#fff;background:#0006;border:0;cursor:pointer">×</button>';
  cartel.append(renglon);
}

addEventListener('error', (e) => avisarFalla(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => avisarFalla(e.reason, 'al cargar o guardar'));
