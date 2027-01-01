// La pestaña "Caminos": los dos caminos de cada construcción, a la vista desde el principio, y con qué otra torre hace pareja.
import { caminosDe, CONSTRUCCIONES, EXPERIENCIA, habilidadesTipo, parejasDe } from '../datos.js';
import { cuandoSeAbre, trabada } from '../reglas/desbloqueo.js';
import { paraSubir } from '../reglas/experiencia.js';
import { esperan, sinLlevar, tiposConstruidos } from '../reglas/mejoras.js';
import { listaPorGrupos, nombreDe } from './mejoras.js';

const SIN_USAR = { nivel: 1, puntos: 0, habilidades: [], pendientes: [] };
const PRIMERO = ['torre', 'mina', 'muro'];

/** Lo de ese tipo. Si cada torre aprende sola no hay nada en común para mostrar: `solas` son las que hay en pie. */
const progresoDe = (estado, tipo) => (estado.experiencia === 'propia' && CONSTRUCCIONES[tipo].torre ? { ...SIN_USAR, solas: estado.construcciones.filter((c) => c.tipo === tipo) } : estado.progresos[tipo] ?? SIN_USAR);
const cuantasEsperan = (n) => (n === 1 ? '1 espera que elijas' : `${n} esperan que elijas`);

/** Los tipos de tu equipo que aprenden algo, y los que quedaron en pie fuera de él: primero las torres. */
export const tiposConCamino = (estado) => [...estado.equipo, ...tiposConstruidos(estado).map((c) => c.tipo).filter((t) => sinLlevar(estado, t))].filter((t) => habilidadesTipo(t) && PRIMERO.includes(CONSTRUCCIONES[t].familia))
  .sort((a, b) => PRIMERO.indexOf(CONSTRUCCIONES[a].familia) - PRIMERO.indexOf(CONSTRUCCIONES[b].familia));

/** El que conviene mostrar al abrir: uno que esté esperando que elijas. */
export const porElegir = (estado) => tiposConCamino(estado).find((t) => progresoDe(estado, t).pendientes.length && !sinLlevar(estado, t));

const boton = ({ confirma }, tipo, nivel, id) => `<button class="elegir${confirma === id ? ' seguro' : ''}" data-aprender="${id}" data-tipo="${tipo}" data-nivel="${nivel}">${confirma === id ? 'Es para siempre. Tocá otra vez' : 'Elegir'}</button>`;

/** Los dos caminos: cada uno es una fila con sus tres pasos. */
function dosCaminos(estado, tipo, p, vista) {
  const elegido = caminosDe(tipo).find((c) => p.habilidades.includes(c.id));
  const filas = caminosDe(tipo).map((c) => {
    const es = !elegido ? '' : elegido === c ? 'mio' : 'perdido';
    const pasos = Object.entries(c.pasos).map(([n, paso]) => `<li class="${es === 'mio' && p.nivel >= n ? 'listo' : ''}"><i>${n}</i><b>${paso.nombre}</b><small>${paso.texto}</small></li>`).join('');
    const pie = es === 'mio' ? '<em>Es tu camino</em>' : es ? '<em>Lo dejaste atrás</em>' : p.pendientes.includes(3) ? boton(vista, tipo, 3, c.id) : p.solas ? `<em>${p.solas.filter((t) => t.progreso.habilidades.includes(c.id)).length} lo siguen</em>` : '<em>Se elige en el nivel 3</em>';
    return `<div class="ruta ${es}"><div><b>${c.nombre}</b><small>${c.texto}</small>${pie}</div><ol>${pasos}</ol></div>`;
  }).join('');
  return `<p class="explica">${p.solas ? 'Cada torre elige el suyo en el nivel 3: tocá en el mapa la que tenga la flecha verde. Es para siempre.' : elegido ? 'Los pasos del 6 y del 9 llegan solos al subir de nivel.' : 'Elegís uno solo y no se cambia. El otro se pierde.'}</p>${filas}`;
}

/** Con qué otra torre hace pareja, y qué pasa cuando las dos le pegan al mismo enemigo. */
function combinaciones(estado, tipo, iconos) {
  return parejasDe(tipo).map(({ otra, combinacion: c }) => {
    const tiene = estado.equipo.includes(otra);
    return `<div class="combina${tiene ? '' : ' falta'}"><i class="dibujo ${iconos.construccion(tipo)}"></i><span>+</span><i class="dibujo ${iconos.construccion(otra)}"></i><div><b>Pareja con ${CONSTRUCCIONES[otra].nombre}: ${c.nombre}</b><small>${c.texto} ${c.pide ?? ''}${tiene ? '' : ` No llevás ${CONSTRUCCIONES[otra].nombre} en este equipo: se suma desde Mi equipo.`}</small></div></div>`;
  }).join('');
}

/** De qué nivel son las que hay en pie, cuando cada una aprende sola. */
function deCadaUna(estado, tipo, solas) {
  if (!solas.length) return 'Cada torre sube sola, con lo que hace ella. Todavía no hiciste ninguna.';
  const niveles = solas.map((c) => c.progreso.nivel);
  const [menos, mas] = [Math.min(...niveles), Math.max(...niveles)];
  const espera = esperan(estado, tipo).length;
  return `${solas.length} en pie, ${menos === mas ? `de nivel ${mas}` : `del nivel ${menos} al ${mas}`}${espera ? `. ${cuantasEsperan(espera)}` : ''}.`;
}

/** `vista`: { tipo, confirma }, lo que está mirando y lo que tocó una vez. */
export function htmlCaminos(estado, vista, iconos) {
  const { tipo } = vista;
  const p = progresoDe(estado, tipo);
  const dibujo = (t) => `<i class="dibujo ${iconos.construccion(t, { nivel: progresoDe(estado, t).nivel, mut: estado.mutaciones?.[t] ?? 0 })}"></i>`;
  const lista = listaPorGrupos(tiposConCamino(estado), (t) => {
    const suyo = progresoDe(estado, t);
    const elegido = caminosDe(t)?.find((c) => suyo.habilidades.includes(c.id));
    const espera = suyo.solas ? esperan(estado, t).length : 0;
    const dice = espera ? cuantasEsperan(espera) : suyo.solas && !trabada(estado, t) ? `${suyo.solas.length} en pie` : suyo.pendientes.length ? '¡Podés elegir!' : trabada(estado, t) ? 'Con candado' : elegido ? elegido.nombre : suyo.solas ? `Nivel ${suyo.nivel}` : `Sin camino: nivel ${suyo.nivel}`;
    const hecho = elegido && !suyo.pendientes.length; // ya eligió: su nombre con la tilde, y cuáles de los tres pasos tiene
    const pasos = hecho ? `<em class="pasos" data-tip="${elegido.nombre}|Ya es tu camino. Tenés ${Object.keys(elegido.pasos).filter((n) => suyo.nivel >= n).length} de sus 3 pasos.">${Object.keys(elegido.pasos).map((n) => `<i class="${suyo.nivel >= n ? 'listo' : ''}">${n}</i>`).join('')}</em>` : '';
    return `<button data-ver-camino="${t}" class="${t === tipo ? 'activo' : ''}${suyo.pendientes.length ? ' espera' : ''}${trabada(estado, t) ? ' candado' : ''}${hecho ? ' hecho' : ''}">${dibujo(t)}<span><b>${nombreDe(estado, t)}</b><small>${dice}</small></span>${pasos}</button>`;
  });
  const maximo = p.nivel >= EXPERIENCIA.nivelMax;
  const avance = maximo || p.solas || !p.costoNivel ? '' : `<div class="medidor"><i style="width: ${Math.floor((p.puntos / paraSubir(p)) * 20) * 5}%"></i></div>`;
  return `<div class="mapa-caminos"><nav>${lista}</nav><section><header>${dibujo(tipo)}<div><h3>${nombreDe(estado, tipo)}</h3><small>${trabada(estado, tipo) ? `${cuandoSeAbre(estado, tipo)}.` : p.solas ? deCadaUna(estado, tipo, p.solas) : `Nivel ${p.nivel} de ${EXPERIENCIA.nivelMax}. Sube con el uso.`}</small></div>${avance}</header>${
    dosCaminos(estado, tipo, p, vista)}${combinaciones(estado, tipo, iconos)}</section></div>`;
}
