// La pestaña de construcciones en la ventana de mejoras, y el recordatorio que avisa cuando hay algo para mejorar.
import { ARBOL, CONSTRUCCIONES, habilidadesTipo, MEJORAS, nombreTorre } from '../datos.js';
import { alcanza, costoMejora, mejorasDe, rangoMejora } from '../reglas/ordenes.js';
import { sugerida, tiposConstruidos } from '../reglas/mejoras.js';
import { perfil, precioMutacion } from './perfil.js';

const $ = (id) => document.getElementById(id);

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

const nombreDe = (estado, tipo) => { const mut = estado.mutaciones?.[tipo] ?? 0; return mut ? nombreTorre(tipo, mut) : CONSTRUCCIONES[tipo].nombre; };

/** Primero las habilidades por elegir, que son gratis; después una ficha por cada tipo que tenés construido. */
export function htmlConstrucciones(estado, { pendientes }, iconos, simbolo) {
  const dibujo = (c) => `<i class="dibujo ${iconos.construccion(c.tipo, { recurso: c.recurso, nivel: c.progreso.nivel, mut: estado.mutaciones?.[c.tipo] ?? 0 })}"></i>`;
  const [primera] = pendientes;
  const elegir = primera ? `<div class="por-elegir">${dibujo(primera.c)}<div><b>${nombreDe(estado, primera.c.tipo)}: elegí una habilidad</b><small>Gratis, por llegar al nivel ${primera.nivel}.${
    pendientes.length > 1 ? ` Después ${pendientes.length === 2 ? 'queda 1 más' : `quedan ${pendientes.length - 1} más`}.` : ''}</small></div>${
    habilidadesTipo(primera.c.tipo)[primera.nivel].map((h) => `<button data-elegir="${h.id}" data-nivel="${primera.nivel}" data-id="${primera.c.id}"><b>${h.nombre}</b><small>${h.texto}</small></button>`).join('')}</div>` : '';
  const fichas = tiposConstruidos(estado).map((c) => `<div class="tipo-obra">${dibujo(c)}<b>${nombreDe(estado, c.tipo)}</b><div>${mejorasDe(c).map((atributo) => {
    const [rotulo, detalle, icono] = verMejora(c, atributo);
    const rango = rangoMejora(c, atributo);
    const lleno = rango >= MEJORAS.rangoMax;
    const costo = costoMejora(c, atributo);
    const clase = lleno ? 'completo' : alcanza(estado, costo) ? 'alcanza' : 'caro';
    return `<button class="${clase}" data-mejorar="${atributo}" data-id="${c.id}" aria-label="${rotulo}" data-tip="${rotulo}: ${nombreDe(estado, c.tipo)}|${detalle}. Tenés ${rango} de ${MEJORAS.rangoMax}." ${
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
const DESCANSA = 40; // entre una sugerencia de compra y la siguiente, si no le hacen caso
const DURA = 20;
const DESPUES = 150; // si toca "Después"

/** Tarjeta sobre los botones con una sola cosa para mejorar, que se hace ahí mismo. Las habilidades esperan a que elija; las compras van y vienen. */
export class Recordatorio {
  constructor(partida, abrir) {
    this.partida = partida;
    $('recordar').onclick = (e) => {
      const { ya, despues } = e.target.closest('button')?.dataset ?? {};
      if (ya) this.hacer(this.ordenes[ya]);
      else if (despues !== undefined) this.posponer(partida.estado, DESPUES);
      else abrir(this.que?.en);
    };
  }

  /** Se calla por `espera` segundos de partida. */
  posponer(estado, espera = DESCANSA) {
    this.de = estado;
    this.desde = estado.tiempo + espera;
    this.que = null;
    $('recordar').hidden = true;
  }

  hacer(orden) {
    if (!orden) return;
    this.partida.ordenar(orden);
    this.desde = this.partida.estado.tiempo; // la próxima aparece enseguida
  }

  /** La tecla U: compra lo que muestra la tarjeta. Devuelve false si no hay una compra a la vista. */
  aceptar() {
    if ($('recordar').hidden || !this.que || this.que.nivel) return false;
    this.hacer(this.ordenes[0]);
    return true;
  }

  actualizar(estado, hay) {
    if (this.de !== estado) this.posponer(estado, PRIMERO);
    if (estado.tiempo < this.desde) return;
    const que = estado.huella ? null : sugerida(estado, hay);
    if (!que) this.desde = estado.tiempo; // todavía no hay nada: se avisa apenas haya
    else if (!que.nivel && estado.tiempo - this.desde >= DURA) return this.posponer(estado);
    this.que = que;
    $('recordar').hidden = !que;
    if (!que) return;
    const html = this.html(estado, que, hay);
    if (this.dicho === html) return;
    this.dicho = html;
    $('recordar').innerHTML = html;
  }

  html(estado, que, hay) {
    const { nodo, c, atributo, nivel, costo } = que;
    const mas = hay.total > 1 ? `<small class="mas">${hay.total - 1} más en Mejoras (T)</small>` : '<span></span>';
    const pie = `<footer>${mas}<button data-despues>Después</button></footer>`;
    if (nivel) {
      const opciones = habilidadesTipo(c.tipo)[nivel];
      this.ordenes = opciones.map((h) => ({ tipo: 'elegir', id: c.id, nivel, habilidad: h.id }));
      return `<b>${nombreDe(estado, c.tipo)} llegó al nivel ${nivel}</b><small>Elegí una, es gratis:</small><div>${opciones.map((h, i) => `<button data-ya="${i}"><b>${h.nombre}</b><small>${h.texto}</small></button>`).join('')}</div>${pie}`;
    }
    this.ordenes = [nodo ? { tipo: 'arbol', nodo } : { tipo: 'mejorar', id: c.id, atributo }];
    const [titulo, texto] = nodo ? [ARBOL[nodo].nombre, ARBOL[nodo].texto] : [`${nombreDe(estado, c.tipo)}: ${verMejora(c, atributo)[0]}`, `${verMejora(c, atributo)[1]}.`];
    return `<b>${titulo}</b><small>${texto}</small><div><button data-ya="0"><b>Subir (U)</b><small class="precio"><i class="punto cristal"></i>${costo}</small></button></div>${pie}`;
  }
}
