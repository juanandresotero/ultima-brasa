// La pestaña de construcciones en la ventana de mejoras.
import { CONSTRUCCIONES, MEJORAS, nombreTorre } from '../datos.js';
import { alcanza, costoMejora, mejorasDe, rangoMejora } from '../reglas/ordenes.js';
import { porGrupos, sinLlevar, tiposConstruidos } from '../reglas/mejoras.js';
import { faltaParaMutar, precioMutacion } from './perfil.js';

const ATRIBUTOS = {
  fuerza: [(c) => (c.recurso ? 'Producción' : 'Daño'), (c) => (c.recurso ? '+15 % de lo que saca' : '+15 % de daño'), (c) => (c.recurso ? 'pico' : 'martillo')],
  cadencia: ['Cadencia', () => '+5 % de tiros por segundo', 'rayo'],
  alcance: ['Alcance', () => 'Llega 0,2 casillas más lejos', 'mira'],
  suerte: ['Veta doble', () => '+4 % de probabilidad de sacar el doble', 'gema'],
  precio: ['Más barata', () => 'Las próximas cuestan 5 % menos', 'moneda'],
  aura: ['Zona', () => 'Su efecto llega 0,4 casillas más lejos', 'bandera'],
  defensa: ['Dureza', () => 'Resiste 1 más por golpe', 'muro'],
  espinas: ['Púas', () => 'Devuelve 1,5 de daño por golpe', 'pua'],
  regenera: ['Se repara', () => 'Recupera 0,5 de vida por segundo', 'cruz'],
  vida: ['Vida', () => '+20 % de vida', 'corazon'],
  escudo: ['Escudo', () => '+25, se recarga solo', 'escudo'],
};

/** Nombre, efecto y símbolo de una mejora para esa construcción. */
export const verMejora = (c, atributo) => ATRIBUTOS[atributo].map((x) => (typeof x === 'function' ? x(c) : x));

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
    return `<article class="${clase}">${simbolo(icono)}<h4>${rotulo}</h4><p>${detalle}.</p><div class="rangos" aria-label="${rango} de ${MEJORAS.rangoMax}">${puntos}</div>
      <button data-mejorar="${atributo}" data-id="${c.id}" ${lleno || clase === 'caro' ? 'disabled' : ''}>${lleno ? 'Al máximo' : `Subir <i class="punto cristal"></i> ${costo.cristal}`}</button></article>`;
  }).join('');
  return `<div class="mapa-caminos"><nav>${lista}</nav><section><header>${dibujo(c)}<div><h3>${nombreDe(estado, c.tipo)}</h3><small>${sinLlevar(estado, c.tipo) ? 'Sigue en pie, fuera de tu equipo. ' : ''}Cada mejora vale para todas las de su tipo, las que ya hiciste y las que hagas.</small></div></header>
    <div class="mejoras-obra">${tarjetas}</div></section></div>`;
}

/** Lo que se mejora afuera de la partida, para que tampoco quede olvidado. */
export function textoTienda(estado) {
  const torres = estado.equipo.filter((t) => CONSTRUCCIONES[t].torre && precioMutacion(t) !== null && !faltaParaMutar(t));
  const fuera = tiposConstruidos(estado).some((c) => sinLlevar(estado, c.tipo)) ? ' Lo que está fuera de tu equipo sigue funcionando; para construir más, sumalo en la Tienda.' : '';
  const vale = `Cada mejora vale para todas las de su tipo.${fuera}`;
  return torres.length ? `${vale} Además, ya te alcanza para mutar en la Tienda: ${torres.map((t) => CONSTRUCCIONES[t].nombre).join(', ')}.` : vale;
}
