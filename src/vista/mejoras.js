// La pestaña de construcciones en la ventana de mejoras.
import { CONSTRUCCIONES, MEJORAS, nombreTorre } from '../datos.js';
import { alcanza, costoMejora, mejorasDe, rangoMejora } from '../reglas/ordenes.js';
import { porGrupos, sinLlevar, tandas, tiposConstruidos } from '../reglas/mejoras.js';
import { faltaParaMutar, precioMutacion } from './perfil.js';

// Nombre, lo que suma cada nivel, símbolo y cómo se dice el total que lleva sumado.
const casillas = (n) => `+${n} ${n === '1' ? 'casilla' : 'casillas'}`;
const parte = (n) => `+${n} %`;
const ATRIBUTOS = {
  fuerza: [(c) => (c.recurso ? 'Producción' : 'Daño'), (c) => (c.recurso ? '+15 % de lo que saca' : '+15 % de daño'), (c) => (c.recurso ? 'pico' : 'espada'), parte],
  cadencia: ['Cadencia', '+5 % de tiros por segundo', 'rayo', parte],
  alcance: ['Alcance', '+0,2 casillas de alcance', 'mira', casillas],
  suerte: ['Veta doble', '+4 % de probabilidad de sacar el doble', 'gema', parte],
  precio: ['Más barata', 'las próximas cuestan 5 % menos', 'moneda', (n) => `-${n} %`],
  aura: ['Zona', '+0,4 casillas de zona', 'bandera', casillas],
  defensa: ['Dureza', 'le saca 1 más a cada golpe', 'muro', (n) => `+${n} por golpe`],
  espinas: ['Púas', 'devuelve 1,5 más por golpe', 'pua', (n) => `+${n} por golpe`],
  regenera: ['Se repara', '+0,5 de vida por segundo', 'cruz', (n) => `+${n} por segundo`],
  vida: ['Vida', '+20 % de vida', 'corazon', parte],
  escudo: ['Escudo', '+25, se recarga solo', 'escudo', (n) => `+${n}`],
};

/** Cuánto suma una mejora en ese rango, dicho corto: cada nivel agrega lo mismo que el anterior. */
export function sumado(atributo, rango) {
  const como = ATRIBUTOS[atributo][3];
  const total = MEJORAS[atributo] * rango * (como === parte || atributo === 'precio' ? 100 : 1);
  return como(String(+total.toFixed(1)).replace('.', ',')).replaceAll(' ', '\u00a0'); // sin cortarse entre renglones
}

/** Nombre, efecto y símbolo de una mejora para esa construcción. */
export const verMejora = (c, atributo) => ATRIBUTOS[atributo].slice(0, 3).map((x) => (typeof x === 'function' ? x(c) : x));

export const nombreDe = (estado, tipo) => { const mut = estado.mutaciones?.[tipo] ?? 0; return mut ? nombreTorre(tipo, mut) : CONSTRUCCIONES[tipo].nombre; };

/** La lista de la izquierda en Cristal y en Caminos, con un título por grupo. `boton`: el html de cada tipo. */
export const listaPorGrupos = (tipos, boton) => porGrupos(tipos).map(([nombre, suyos]) => `<h4>${nombre}</h4>${suyos.map(boton).join('')}`).join('');

/**
 * La pestaña Cristal, armada como la de Caminos: a la izquierda cada tipo que tenés construido, y a la derecha el elegido,
 * con sus cuatro mejoras en grande: qué da cada una, cuántas lleva y cuánto cuesta la próxima. `elegido`: el tipo que se está mirando.
 */
export function htmlConstrucciones(estado, iconos, simbolo, elegido) {
  const dibujo = (c) => `<i class="dibujo ${iconos.construccion(c.tipo, { recurso: c.recurso, nivel: c.progreso.nivel, mut: estado.mutaciones?.[c.tipo] ?? 0 })}"></i>`;
  const tipos = tiposConstruidos(estado);
  if (!tipos.length) return '<p class="explica">Todavía no construiste nada: las mejoras aparecen acá cuando tengas algo en pie.</p>';
  const deTipo = (tipo) => tipos.find((o) => o.tipo === tipo);
  const c = deTipo(elegido) ?? deTipo(porGrupos(tipos.map((o) => o.tipo))[0][1][0]);
  const llevadas = (o) => mejorasDe(o).reduce((t, a) => t + rangoMejora(o, a), 0);
  const lista = listaPorGrupos(tipos.map((o) => o.tipo), (tipo) => {
    const o = deTipo(tipo);
    const puede = mejorasDe(o).some((a) => rangoMejora(o, a) < MEJORAS.rangoMax && alcanza(estado, costoMejora(o, a)));
    return `<button data-ver-obra="${o.tipo}" class="${o === c ? 'activo' : ''}${puede ? ' espera' : ''}">${dibujo(o)}<span><b>${nombreDe(estado, o.tipo)}</b><small>${llevadas(o)} de ${mejorasDe(o).length * MEJORAS.rangoMax} mejoras${puede ? ' · podés subir' : ''}</small></span></button>`;
  });
  const tarjetas = mejorasDe(c).map((atributo) => {
    const [rotulo, detalle, icono] = verMejora(c, atributo);
    const rango = rangoMejora(c, atributo);
    const lleno = rango >= MEJORAS.rangoMax;
    const costo = costoMejora(c, atributo);
    const clase = lleno ? 'completo' : alcanza(estado, costo) ? 'alcanza' : 'caro';
    const puntos = Array.from({ length: MEJORAS.rangoMax }, (_, i) => `<i class="${i < rango ? 'si' : ''}"></i>`).join('');
    return `<article class="${clase}">${simbolo(icono)}<h4>${rotulo}</h4><p>Cada nivel: ${detalle}.</p><p class="lleva">${lleno ? `Llevás ${sumado(atributo, rango)}` : `${rango ? `Llevás ${sumado(atributo, rango)}<br>` : ''}Al máximo, ${sumado(atributo, MEJORAS.rangoMax)}`}</p><div class="rangos" aria-label="${rango} de ${MEJORAS.rangoMax}">${puntos}</div>
      <button data-mejorar="${atributo}" data-id="${c.id}" ${lleno || clase === 'caro' ? 'disabled' : ''}>${lleno ? 'Al máximo' : `Subir <i class="punto cristal"></i> ${costo.cristal}`}</button></article>`;
  }).join('');
  return `${htmlTandas(estado)}<div class="mapa-caminos"><nav>${lista}</nav><section><header>${dibujo(c)}<div><h3>${nombreDe(estado, c.tipo)}</h3><small>${sinLlevar(estado, c.tipo) ? 'Sigue en pie, fuera de tu equipo. ' : ''}Cada mejora vale para todas las de su tipo, las que ya hiciste y las que hagas.</small></div></header>
    <div class="mejoras-obra">${tarjetas}</div></section></div>`;
}

/** Los dos botones para subir muchas de un toque, con cuántas son y cuánto cuestan. Si no alcanza para todas, lo dice antes. */
function htmlTandas(estado) {
  const { nivel, todas, piso } = tandas(estado);
  if (!todas.lista.length) return '<div class="tandas"><h3>Subir de a tandas</h3><p class="explica">Ya está todo al máximo.</p></div>';
  const boton = (cual, titulo, { lista, entran, costo }) => {
    const cuantas = entran && entran < lista.length ? `Te alcanza para ${entran} de ${lista.length}` : `${lista.length} ${lista.length === 1 ? 'mejora' : 'mejoras'}`;
    return `<button data-tanda="${cual}" ${entran ? '' : 'disabled'}><b>${titulo}</b><span>${cuantas} · <i class="punto cristal"></i>${costo}</span></button>`;
  };
  return `<div class="tandas"><h3>Subir de a tandas</h3>${boton('todas', 'Todas, un nivel más', todas)}${boton('piso', `Todo a nivel ${nivel} como mínimo`, piso)}</div>`;
}

/** Lo que se mejora afuera de la partida, para que tampoco quede olvidado. */
export function textoTienda(estado) {
  const torres = estado.equipo.filter((t) => CONSTRUCCIONES[t].torre && precioMutacion(t) !== null && !faltaParaMutar(t));
  const fuera = tiposConstruidos(estado).some((c) => sinLlevar(estado, c.tipo)) ? ' Lo que está fuera de tu equipo sigue funcionando; para construir más, sumalo en Mi equipo.' : '';
  const vale = `Cada mejora vale para todas las de su tipo.${fuera}`;
  return torres.length ? `${vale} Además, ya te alcanza para mutar en Mi equipo: ${torres.map((t) => CONSTRUCCIONES[t].nombre).join(', ')}.` : vale;
}
