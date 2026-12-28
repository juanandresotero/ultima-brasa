// Los monstruos que llegan con cada misión del primer mundo (BICHOS, en datos.js). Cada uno obliga a defenderse distinto:
// el galgo llega antes que nadie, el escupidor tira por encima de los muros, el espinoso suelta sus púas al caer y el golpe del chispero salta.
import { BICHOS, ENEMIGOS } from '../datos.js';
import { daniarConstruccion } from './combate.js';
import { distancia } from './estado.js';
import { daniarHeroe, vivo } from './heroe.js';
import { esBlanco } from './rutas.js';
import { daniarSoldado } from './soldados.js';

/** Los que ya salen a esta altura del cuento, con lo que pesa cada uno al sortear. Solo en el primer mundo de Expansión. */
export const bichosDeAhora = (estado) => (estado.modo === 'expansion' && (estado.episodio ?? 1) === 1 && !estado.huella
  ? Object.fromEntries(Object.entries(BICHOS).filter(([, [mision]]) => estado.mision >= mision).map(([tipo, [, peso]]) => [tipo, peso])) : {});

/** Algo que vuela de un punto a otro y no lastima por sí solo: el daño ya se hizo. Es lo que se ve. */
function tirarAlgo(estado, de, hacia, velocidad, que) {
  const [a, lejos] = [Math.atan2(hacia.y - de.y, hacia.x - de.x), Math.max(0.3, distancia(de, hacia))];
  (estado.dardos ??= []).push({ x: de.x, y: de.y, vx: Math.cos(a) * velocidad, vy: Math.sin(a) * velocidad, hasta: estado.tiempo + lejos / velocidad, danio: 0, de: que });
}

const MIRA = 0.4; // cada cuánto vuelve a mirar si tiene algo a tiro

/**
 * El escupidor: si tiene a tiro al héroe o a una luz, se planta y escupe, por encima de los muros. Devuelve si se quedó tirando.
 * `fuerza(c)`: cuánto pega ese monstruo contra esa construcción (o contra el héroe, sin nada).
 */
export function escupir(estado, e, { tiro }, fuerza, eventos) {
  if (estado.tiempo < (e.tiraEn ?? 0)) return Boolean(e.apostado);
  const h = vivo(estado);
  const aTiro = (c) => distancia(e, c) <= tiro.alcance;
  const blanco = h && !h.volando && aTiro(h) ? h
    : estado.construcciones.filter((c) => aTiro(c) && esBlanco(estado, c)).sort((a, b) => distancia(e, a) - distancia(e, b))[0];
  e.apostado = Boolean(blanco);
  e.tiraEn = estado.tiempo + (blanco ? tiro.cada : MIRA);
  if (!blanco) return false;
  tirarAlgo(estado, e, blanco, tiro.velocidad, e.tipo);
  eventos.push({ tipo: 'dardo', x: e.x, y: e.y, que: e.tipo });
  if (blanco === h) daniarHeroe(estado, tiro.danio * fuerza(), eventos, null, e);
  else daniarConstruccion(estado, blanco, tiro.danio * fuerza(blanco), eventos, { atacante: e });
  return true;
}

/** El espinoso: al morir suelta sus púas para todos lados. Lastiman al héroe, a los guerreros y, la mitad, a lo construido. */
export function soltarEspinas(estado, e, eventos) {
  const { radio, danio, cuantas } = ENEMIGOS[e.tipo].espinas;
  for (let i = 0; i < cuantas; i++) { const a = (i / cuantas) * Math.PI * 2; tirarAlgo(estado, e, { x: e.x + Math.cos(a) * radio, y: e.y + Math.sin(a) * radio }, 7, e.tipo); }
  eventos.push({ tipo: 'dardo', x: e.x, y: e.y, que: e.tipo });
  const h = vivo(estado);
  if (h && !h.volando && distancia(e, h) <= radio) daniarHeroe(estado, danio * e.fuerza, eventos, null, e);
  for (const s of estado.soldados ?? []) if (s.vida > 0 && distancia(e, s) <= radio) daniarSoldado(estado, s, danio * e.fuerza, eventos);
  for (const c of [...estado.construcciones]) if (distancia(e, c) <= radio) daniarConstruccion(estado, c, danio * e.fuerza * 0.5, eventos, { atacante: e });
}

/** El chispero: su golpe salta de lo que toca a lo que tiene cerca, una cosa tras otra. */
export function chispear(estado, e, tocado, fuerza, eventos) {
  const { saltos, radio, parte } = ENEMIGOS[e.tipo].chispa;
  let desde = tocado;
  const cerca = estado.construcciones.filter((c) => c !== tocado && distancia(c, tocado) <= radio).sort((a, b) => distancia(a, tocado) - distancia(b, tocado)).slice(0, saltos);
  for (const c of cerca) {
    tirarAlgo(estado, desde, c, 16, e.tipo);
    daniarConstruccion(estado, c, ENEMIGOS[e.tipo].danio * parte * fuerza(c), eventos, { atacante: e });
    desde = c;
  }
}
