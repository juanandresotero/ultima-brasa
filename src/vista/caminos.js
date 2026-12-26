// La pestaña "Caminos": todo lo que aprende cada construcción, a la vista desde el principio, y con qué otra torre se combina.
import { CAMINOS, COMBINACIONES, CONSTRUCCIONES, EXPERIENCIA, habilidadesTipo, nombreTorre } from '../datos.js';
import { cuandoSeAbre, trabada } from '../reglas/desbloqueo.js';
import { paraSubir } from '../reglas/experiencia.js';
import { sinLlevar, tiposConstruidos } from '../reglas/mejoras.js';

const SIN_USAR = { nivel: 1, puntos: 0, habilidades: [], pendientes: [] };
const PRIMERO = ['torre', 'mina', 'muro'];

const progresoDe = (estado, tipo) => estado.progresos[tipo] ?? SIN_USAR;
const nombreDe = (estado, tipo) => { const mut = estado.mutaciones?.[tipo] ?? 0; return mut ? nombreTorre(tipo, mut) : CONSTRUCCIONES[tipo].nombre; };

/** Los tipos de tu equipo que aprenden algo, y los que quedaron en pie fuera de él: primero las torres. */
export const tiposConCamino = (estado) => [...estado.equipo, ...tiposConstruidos(estado).map((c) => c.tipo).filter((t) => sinLlevar(estado, t))].filter((t) => habilidadesTipo(t) && PRIMERO.includes(CONSTRUCCIONES[t].familia))
  .sort((a, b) => PRIMERO.indexOf(CONSTRUCCIONES[a].familia) - PRIMERO.indexOf(CONSTRUCCIONES[b].familia));

/** El que conviene mostrar al abrir: uno que esté esperando que elijas. */
export const porElegir = (estado) => tiposConCamino(estado).find((t) => progresoDe(estado, t).pendientes.length && !sinLlevar(estado, t));

const boton = ({ confirma }, tipo, nivel, id) => `<button class="elegir${confirma === id ? ' seguro' : ''}" data-aprender="${id}" data-tipo="${tipo}" data-nivel="${nivel}">${confirma === id ? 'Es para siempre. Tocá otra vez' : 'Elegir'}</button>`;

/** Una torre con dos caminos: cada uno es una fila con sus tres pasos. */
function dosCaminos(estado, tipo, p, vista) {
  const elegido = CAMINOS[tipo].find((c) => p.habilidades.includes(c.id));
  const filas = CAMINOS[tipo].map((c) => {
    const es = !elegido ? '' : elegido === c ? 'mio' : 'perdido';
    const pasos = Object.entries(c.pasos).map(([n, paso]) => `<li class="${es === 'mio' && p.nivel >= n ? 'listo' : ''}"><i>${n}</i><b>${paso.nombre}</b><small>${paso.texto}</small></li>`).join('');
    const pie = es === 'mio' ? '<em>Es tu camino</em>' : es ? '<em>Lo dejaste atrás</em>' : p.pendientes.includes(3) ? boton(vista, tipo, 3, c.id) : '<em>Se elige en el nivel 3</em>';
    return `<div class="ruta ${es}"><div><b>${c.nombre}</b><small>${c.texto}</small>${pie}</div><ol>${pasos}</ol></div>`;
  }).join('');
  return `<p class="explica">${elegido ? 'Los pasos del 6 y del 9 llegan solos al subir de nivel.' : 'Elegís uno solo y no se cambia. El otro se pierde.'}</p>${filas}`;
}

/** Las que todavía eligen una habilidad suelta en cada nivel. */
function sueltas(tipo, p, vista) {
  return `<p class="explica">En cada uno de estos niveles elegís una de dos.</p><div class="niveles">${Object.entries(habilidadesTipo(tipo)).map(([n, opciones]) => {
    const elegida = opciones.find((h) => p.habilidades.includes(h.id));
    return `<div><h4>Nivel ${n}</h4>${opciones.map((h) => `<div class="suelta ${!elegida ? '' : elegida === h ? 'mio' : 'perdido'}"><b>${h.nombre}</b><small>${h.texto}</small>${!elegida && p.pendientes.includes(Number(n)) ? boton(vista, tipo, n, h.id) : ''}</div>`).join('')}</div>`;
  }).join('')}</div>`;
}

function combinaciones(estado, tipo, iconos) {
  return Object.values(COMBINACIONES).filter((c) => c.torres.includes(tipo)).map((c) => {
    const otra = c.torres.find((t) => t !== tipo);
    const tiene = estado.equipo.includes(otra);
    return `<div class="combina${tiene ? '' : ' falta'}"><i class="dibujo ${iconos.construccion(tipo)}"></i><span>+</span><i class="dibujo ${iconos.construccion(otra)}"></i><div><b>${c.nombre}</b><small>${c.texto} ${c.pide}${tiene ? '' : ` No llevás ${CONSTRUCCIONES[otra].nombre} en este equipo: se suma desde la Tienda.`}</small></div></div>`;
  }).join('');
}

/** `vista`: { tipo, confirma }, lo que está mirando y lo que tocó una vez. */
export function htmlCaminos(estado, vista, iconos) {
  const { tipo } = vista;
  const p = progresoDe(estado, tipo);
  const dibujo = (t) => `<i class="dibujo ${iconos.construccion(t, { nivel: progresoDe(estado, t).nivel, mut: estado.mutaciones?.[t] ?? 0 })}"></i>`;
  const lista = tiposConCamino(estado).map((t) => {
    const suyo = progresoDe(estado, t);
    const elegido = CAMINOS[t]?.find((c) => suyo.habilidades.includes(c.id));
    const dice = suyo.pendientes.length ? '¡Podés elegir!' : trabada(estado, t) ? 'Con candado' : elegido ? elegido.nombre : `Nivel ${suyo.nivel}`;
    return `<button data-ver-camino="${t}" class="${t === tipo ? 'activo' : ''}${suyo.pendientes.length ? ' espera' : ''}${trabada(estado, t) ? ' candado' : ''}">${dibujo(t)}<span><b>${nombreDe(estado, t)}</b><small>${dice}</small></span></button>`;
  }).join('');
  const maximo = p.nivel >= EXPERIENCIA.nivelMax;
  const avance = maximo || !p.costoNivel ? '' : `<div class="medidor"><i style="width: ${Math.floor((p.puntos / paraSubir(p)) * 20) * 5}%"></i></div>`;
  return `<div class="mapa-caminos"><nav>${lista}</nav><section><header>${dibujo(tipo)}<div><h3>${nombreDe(estado, tipo)}</h3><small>${trabada(estado, tipo) ? `${cuandoSeAbre(estado, tipo)}.` : `Nivel ${p.nivel} de ${EXPERIENCIA.nivelMax}. Sube con el uso.`}</small></div>${avance}</header>${
    CAMINOS[tipo] ? dosCaminos(estado, tipo, p, vista) : sueltas(tipo, p, vista)}${combinaciones(estado, tipo, iconos)}</section></div>`;
}
