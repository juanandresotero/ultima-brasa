// La pestaña de construcciones en la ventana de mejoras, y el recordatorio que avisa cuando hay algo para mejorar.
import { ARBOL, CONSTRUCCIONES, habilidadesTipo, MEJORAS, nombreTorre } from '../datos.js';
import { alcanza, costoMejora } from '../reglas/ordenes.js';
import { mejorasDe, sugerida, tiposConstruidos } from '../reglas/mejoras.js';
import { perfil, precioMutacion } from './perfil.js';

const $ = (id) => document.getElementById(id);

export const ATRIBUTOS = {
  fuerza: ['Fuerza', (c) => (c.recurso ? '+15 % de producción' : '+15 % de daño'), 'martillo'],
  defensa: ['Defensa', () => '-1 por golpe recibido', 'muro'],
  vida: ['Vida', () => '+20 % de vida', 'corazon'],
  escudo: ['Escudo', () => '+25, se recarga solo', 'escudo'],
};

const nombreDe = (estado, tipo) => { const mut = estado.mutaciones?.[tipo] ?? 0; return mut ? nombreTorre(tipo, mut) : CONSTRUCCIONES[tipo].nombre; };

/** Primero las habilidades por elegir, que son gratis; después una ficha por cada tipo que tenés construido. */
export function htmlConstrucciones(estado, { pendientes }, iconos, simbolo) {
  const dibujo = (c) => `<i class="dibujo ${iconos.construccion(c.tipo, { recurso: c.recurso, nivel: c.progreso.nivel, mut: estado.mutaciones?.[c.tipo] ?? 0 })}"></i>`;
  const [primera] = pendientes;
  const elegir = primera ? `<div class="por-elegir">${dibujo(primera.c)}<div><b>${nombreDe(estado, primera.c.tipo)}: elegí una habilidad</b><small>Gratis, por llegar al nivel ${primera.nivel}.${
    pendientes.length > 1 ? ` Después ${pendientes.length === 2 ? 'queda 1 más' : `quedan ${pendientes.length - 1} más`}.` : ''}</small></div>${
    habilidadesTipo(primera.c.tipo)[primera.nivel].map((h) => `<button data-elegir="${h.id}" data-nivel="${primera.nivel}" data-id="${primera.c.id}"><b>${h.nombre}</b><small>${h.texto}</small></button>`).join('')}</div>` : '';
  const fichas = tiposConstruidos(estado).map((c) => `<div class="tipo-obra">${dibujo(c)}<b>${nombreDe(estado, c.tipo)}</b><div>${mejorasDe(c).map((atributo) => {
    const [rotulo, detalle, icono] = ATRIBUTOS[atributo];
    const rango = c.progreso.mejoras[atributo];
    const lleno = rango >= MEJORAS.rangoMax;
    const costo = costoMejora(c, atributo);
    const clase = lleno ? 'completo' : alcanza(estado, costo) ? 'alcanza' : 'caro';
    return `<button class="${clase}" data-mejorar="${atributo}" data-id="${c.id}" aria-label="${rotulo}" data-tip="${rotulo}: ${nombreDe(estado, c.tipo)}|${detalle(c)}. Tenés ${rango} de ${MEJORAS.rangoMax}." ${
      lleno ? 'data-costo="Ya está al máximo"' : `data-precio="cristal:${costo.cristal}"`}>${simbolo(icono)}<small>${lleno ? 'Máx.' : costo.cristal}</small></button>`;
  }).join('')}</div></div>`).join('');
  return `${elegir}<div class="tipos-obra">${fichas}</div>`;
}

/** Lo que se mejora afuera de la partida, para que tampoco quede olvidado. */
export function textoTienda(estado) {
  const torres = estado.equipo.filter((t) => CONSTRUCCIONES[t].torre && precioMutacion(t) !== null && precioMutacion(t) <= perfil.brasas);
  const vale = 'Cada mejora vale para todas las de su tipo.';
  return torres.length ? `${vale} Además, con tus ${perfil.brasas} brasas podés mutar en la Tienda: ${torres.map((t) => CONSTRUCCIONES[t].nombre).join(', ')}.` : vale;
}

const PRIMERO = 5; // segundos de partida hasta el primer aviso
const CADA = 150; // y entre un aviso y el siguiente, mientras no abra la ventana
const DURA = 14;

/** Cartelito sobre los botones: qué conviene mejorar ahora. Si no le hacen caso se va, y vuelve más tarde. */
export class Recordatorio {
  constructor(abrir) {
    $('recordar').onclick = () => abrir(this.donde);
  }

  /** La persona ya lo vio: abrió la ventana o empezó otra partida. */
  posponer(estado, espera = CADA) {
    this.de = estado;
    this.desde = estado.tiempo + espera;
    $('recordar').hidden = true;
  }

  actualizar(estado, hay) {
    if (this.de !== estado) this.posponer(estado, PRIMERO);
    if (estado.tiempo < this.desde) return;
    const que = estado.huella ? null : sugerida(estado, hay);
    if (!que) this.desde = estado.tiempo; // todavía no hay nada: se avisa apenas haya
    else if (estado.tiempo - this.desde >= DURA) return this.posponer(estado);
    $('recordar').hidden = !que;
    if (!que) return;
    this.donde = que.en;
    const [titulo, texto] = this.decir(estado, que);
    const mas = hay.total > 1 ? ` Y ${hay.total - 1} más.` : '';
    if (this.dicho === titulo + texto + mas) return;
    this.dicho = titulo + texto + mas;
    $('recordar').innerHTML = `<b>${titulo}</b><small>${texto}${mas}</small>`;
  }

  decir(estado, { nodo, c, atributo }) {
    if (nodo) return [`Podés mejorar: ${ARBOL[nodo].nombre}`, ARBOL[nodo].texto];
    if (atributo) return [`Podés mejorar: ${nombreDe(estado, c.tipo)}`, `${ATRIBUTOS[atributo][0]}, ${ATRIBUTOS[atributo][1](c)}.`];
    return [`${nombreDe(estado, c.tipo)}: elegí una habilidad`, 'Es gratis.'];
  }
}
