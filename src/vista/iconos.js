import { CRIATURAS, pintarHeroe, pintarZorro } from './criaturas.js';
import { pintarFaro } from './faro.js';
import { claveAspecto, comoSeVe } from './heroe.js';

const ALTAS = ['farolVigia', 'estandarte']; // necesitan más cielo
const DETALLE = 2; // puntos por pixel: con más, cada subida de nivel daba un tirón

/** Pinta en una hoja nueva, agrandado y corrido, y la devuelve como imagen. */
function foto(ancho, alto, escala, x, y, pintar) {
  const lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
  const c = lienzo.getContext('2d');
  c.scale(escala, escala);
  c.translate(x, y);
  pintar(c);
  return lienzo.toDataURL();
}

/** Fotos de las construcciones y del héroe, hechas con sus propios dibujos, para usar en botones y paneles. */
export class Iconos {
  constructor(modelos) {
    this.modelos = modelos;
    this.listos = new Set();
    this.hoja = document.head.appendChild(document.createElement('style')).sheet;
  }

  /** Clase de CSS que muestra una construcción tal como se ve en ese nivel. */
  construccion(tipo, { recurso = null, nivel = 1, mut = 0 } = {}) {
    const clase = `dib-${tipo}-${recurso ?? 'x'}-${nivel}-${mut}`;
    if (this.listos.has(clase)) return clase;
    const lado = ALTAS.includes(tipo) || nivel >= 6 ? 88 : 76;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = lado * DETALLE;
    const c = lienzo.getContext('2d');
    c.scale(DETALLE, DETALLE);
    c.translate(lado / 2, lado - 24);
    this.modelos.retrato(c, tipo, { nivel, recurso, mut });
    return this.publicar(clase, lienzo.toDataURL());
  }

  /** Retrato del héroe con su evolución y lo que lleva puesto. */
  heroe(h) {
    const d = comoSeVe(h);
    const clase = `dib-heroe-${claveAspecto(d)}`;
    if (this.listos.has(clase)) return clase;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 240;
    const c = lienzo.getContext('2d');
    if (d.vocacion) { c.scale(4.3, 4.3); c.translate(26, 51); } else { c.scale(5, 5); c.translate(23, 43); } // el sombrero y el arco largo necesitan más cielo
    pintarHeroe(c, d, 0);
    return this.publicar(clase, lienzo.toDataURL());
  }

  zorro(pelaje) {
    const clase = `dib-zorro-${pelaje}`;
    if (this.listos.has(clase)) return clase;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 240;
    const c = lienzo.getContext('2d');
    c.scale(5, 5);
    c.translate(24, 31);
    pintarZorro(c, 0, 'sentado', pelaje);
    return this.publicar(clase, lienzo.toDataURL());
  }

  /** La cara de uno de los que hablan. */
  criatura(tipo) {
    const clase = `dib-criatura-${tipo}`;
    if (this.listos.has(clase)) return clase;
    const { pintar, mirada: [x, y] } = CRIATURAS[tipo];
    return this.publicar(clase, foto(240, 240, 4.6, 25 - x, 26 - y, (c) => pintar(c, 0)));
  }

  /** La lámpara del Faro, para cuando es él quien cuenta. */
  faro() {
    return this.listos.has('dib-faro') ? 'dib-faro' : this.publicar('dib-faro', foto(240, 240, 3.6, 33, 84, pintarFaro));
  }

  /** De cuerpo entero, como imagen suelta para meter en otro dibujo. `pose`: 'paso' o 'carga'. */
  figura(tipo, pose) {
    return foto(324, 372, 3, 54, 86, (c) => CRIATURAS[tipo].pintar(c, 1, pose));
  }

  publicar(clase, imagen) {
    this.listos.add(clase);
    this.hoja.insertRule(`.${clase} { background-image: url(${imagen}); }`);
    return clase;
  }
}
