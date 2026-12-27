// La oscuridad no queda vacía: si el héroe se mete en ella, aunque ya haya limpiado los nidos, salen a buscarlo.
import { EMBOSCADA as E } from '../datos.js';
import { bono } from './arbol.js';
import { azar } from './azar.js';
import { alAlcance } from './camino.js';
import { sinDragon } from './cueva.js';
import { bloqueada, construccionEn, dentro, distancia } from './estado.js';
import { vivo } from './heroe.js';
import { iluminada } from './luz.js';
import { nivelEn, sortearEnemigo } from './mundo.js';
import { crearEnemigo, multitud } from './oleadas.js';

export function pasoEmboscada(estado, dt, eventos) {
  const h = vivo(estado);
  const arden = estado.hogueras.filter((o) => o.encendidaEn !== undefined).length;
  if (!h || !arden) return; // antes de la primera hoguera la oscuridad ya es bastante peligrosa
  if (!h.enSombra || h.volando) { // en la luz se olvidan de él, de a poco
    h.acecho = Math.max(0, (h.acecho ?? 0) - dt);
    return;
  }
  h.acecho = (h.acecho ?? 0) + dt;
  if (h.acecho < E.primera) return;
  h.acecho = E.primera - E.cada / multitud(estado) / sinDragon(estado);
  const vivos = estado.enemigos.filter((e) => e.acosa).length;
  const cuantos = Math.round((E.base + (E.crece * arden) / estado.hogueras.length) * multitud(estado) * (bono(estado, 'paz') ? E.enPaz : 1));
  let salieron = 0;
  for (let i = 0; i < cuantos && vivos + salieron < E.maximo; i++) {
    const lugar = lugarOscuro(estado, h);
    if (!lugar) continue;
    crearEnemigo(estado, sortearEnemigo(estado, lugar.x, lugar.y), lugar.x, lugar.y, nivelEn(estado, lugar.x, lugar.y)).acosa = true;
    salieron++;
  }
  if (salieron) eventos.push({ tipo: 'emboscada', x: h.x, y: h.y, cantidad: salieron });
}

/** Un lugar a oscuras alrededor del héroe, ni encima ni tan lejos que no llegue. Null si justo no hay. */
function lugarOscuro(estado, h) {
  for (let i = 0; i < 14; i++) {
    const [a, d] = [azar(estado) * Math.PI * 2, E.min + azar(estado) * (E.max - E.min)];
    const p = { x: Math.round(h.x + Math.cos(a) * d), y: Math.round(h.y + Math.sin(a) * d) };
    if (dentro(estado, p.x, p.y) && !bloqueada(estado, p.x, p.y) && !construccionEn(estado, p.x, p.y) && !iluminada(estado, p.x, p.y) && alAlcance(estado, p.x, p.y) && distancia(p, h) >= E.min - 1) return p;
  }
  return null;
}
