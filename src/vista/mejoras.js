// La pestaña de construcciones en la ventana de mejoras, y el recordatorio que avisa cuando hay algo para mejorar.
import { CAMINOS, CONSTRUCCIONES, MEJORAS, nombreTorre } from '../datos.js';
import { alcanza, costoMejora, mejorasDe, rangoMejora } from '../reglas/ordenes.js';
import { sinLlevar, sugerida, tiposConstruidos } from '../reglas/mejoras.js';
import { porElegir } from './caminos.js';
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

/** Una ficha por cada tipo que tenés construido, con lo que se le mejora con cristal. */
export function htmlConstrucciones(estado, iconos, simbolo) {
  const dibujo = (c) => `<i class="dibujo ${iconos.construccion(c.tipo, { recurso: c.recurso, nivel: c.progreso.nivel, mut: estado.mutaciones?.[c.tipo] ?? 0 })}"></i>`;
  const fichas = tiposConstruidos(estado).map((c) => `<div class="tipo-obra">${dibujo(c)}<b>${nombreDe(estado, c.tipo)}${sinLlevar(estado, c.tipo) ? '<small>En pie, fuera de tu equipo</small>' : ''}</b><div>${mejorasDe(c).map((atributo) => {
    const [rotulo, detalle, icono] = verMejora(c, atributo);
    const rango = rangoMejora(c, atributo);
    const lleno = rango >= MEJORAS.rangoMax;
    const costo = costoMejora(c, atributo);
    const clase = lleno ? 'completo' : alcanza(estado, costo) ? 'alcanza' : 'caro';
    return `<button class="${clase}" data-mejorar="${atributo}" data-id="${c.id}" aria-label="${rotulo}" data-tip="${rotulo}: ${nombreDe(estado, c.tipo)}|${detalle}. Tenés ${rango} de ${MEJORAS.rangoMax}." ${
      lleno ? 'data-costo="Ya está al máximo"' : `data-precio="cristal:${costo.cristal}"`}>${simbolo(icono)}<small>${lleno ? 'Máx.' : costo.cristal}</small></button>`;
  }).join('')}</div></div>`).join('');
  return `<div class="tipos-obra">${fichas}</div>`;
}

/** Lo que se mejora afuera de la partida, para que tampoco quede olvidado. */
export function textoTienda(estado) {
  const torres = estado.equipo.filter((t) => CONSTRUCCIONES[t].torre && precioMutacion(t) !== null && precioMutacion(t) <= perfil.brasas);
  const fuera = tiposConstruidos(estado).some((c) => sinLlevar(estado, c.tipo)) ? ' Lo que está fuera de tu equipo sigue funcionando; para construir más, sumalo en la Tienda.' : '';
  const vale = `Cada mejora vale para todas las de su tipo.${fuera}`;
  return torres.length ? `${vale} Además, con tus ${perfil.brasas} brasas podés mutar en la Tienda: ${torres.map((t) => CONSTRUCCIONES[t].nombre).join(', ')}.` : vale;
}

const PRIMERO = 5; // segundos de partida hasta el primer aviso
const DESCANSA = 150; // entre un aviso de cristal y el siguiente
const DURA = 20;

/** Tarjeta que avisa que hay algo para mejorar y lleva a la ventana. Nunca elige ni compra: eso se piensa mirando todo. */
export class Recordatorio {
  constructor(partida, abrir) {
    this.partida = partida;
    $('recordar').onclick = (e) => {
      if (e.target.closest('[data-despues]')) this.posponer(partida.estado);
      else abrir(this.donde);
    };
  }

  /** Se calla por `espera` segundos de partida. */
  posponer(estado, espera = DESCANSA) {
    this.de = estado;
    this.desde = estado.tiempo + espera;
    $('recordar').hidden = true;
  }

  actualizar(estado, hay) {
    if (this.de !== estado) this.posponer(estado, PRIMERO);
    if (estado.tiempo < this.desde) return;
    const primero = porElegir(estado); // el mismo que va a mostrar la ventana al abrirse
    const pendiente = hay.pendientes.find(({ c }) => c.tipo === primero) ?? hay.pendientes[0];
    if (estado.huella || !hay.total) {
      this.desde = estado.tiempo; // todavía no hay nada: se avisa apenas haya
      $('recordar').hidden = true;
      return;
    }
    if (!pendiente && estado.tiempo - this.desde >= DURA) return this.posponer(estado);
    this.donde = pendiente ? 'caminos' : sugerida(estado, hay)?.en;
    $('recordar').hidden = false;
    const [titulo, texto, boton] = pendiente
      ? [`${nombreDe(estado, pendiente.c.tipo)} llegó al nivel ${pendiente.nivel}`, CAMINOS[pendiente.c.tipo] ? 'Tiene dos caminos y elegís uno solo.' : 'Podés elegirle una habilidad.', 'Ver sus caminos']
      : ['Tenés cristal para gastar', `Te alcanza para ${hay.total} ${hay.total === 1 ? 'mejora' : 'mejoras'}.`, 'Ver las mejoras (T)'];
    const html = `<b>${titulo}</b><small>${texto}</small><div><button><b>${boton}</b></button></div><footer><span></span><button data-despues>Después</button></footer>`;
    if (this.dicho === html) return;
    this.dicho = html;
    $('recordar').innerHTML = html;
  }
}
