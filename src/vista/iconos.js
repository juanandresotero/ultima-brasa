import { pintarHeroe, pintarZorro } from './criaturas.js';
import { comoSeVe } from './heroe.js';

const ALTAS = ['farolVigia', 'estandarte']; // necesitan más cielo
const DETALLE = 3; // puntos por pixel, para que no se vean borrosos

/** Fotos de las construcciones y del héroe, hechas con sus propios dibujos, para usar en botones y paneles. */
export class Iconos {
  constructor(modelos) {
    this.modelos = modelos;
    this.listos = new Set();
    this.hoja = document.head.appendChild(document.createElement('style')).sheet;
  }

  /** Clase de CSS que muestra una construcción tal como se ve en ese nivel. */
  construccion(tipo, { recurso = null, nivel = 1, mut = null } = {}) {
    const deQue = tipo.startsWith('mina') ? recurso ?? 'madera' : null;
    const clase = `dib-${tipo}-${deQue ?? 'x'}-${nivel}-${mut ?? 'n'}`;
    if (this.listos.has(clase)) return clase;
    const lado = ALTAS.includes(tipo) || nivel >= 6 ? 88 : 76;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = lado * DETALLE;
    const c = lienzo.getContext('2d');
    c.scale(DETALLE, DETALLE);
    c.translate(lado / 2, lado - 24);
    this.modelos.retrato(c, tipo, { nivel, recurso: deQue, mut });
    return this.publicar(clase, lienzo.toDataURL());
  }

  /** Retrato del héroe con su evolución y lo que lleva puesto. */
  heroe(h) {
    const d = comoSeVe(h);
    const clase = `dib-heroe-${d.etapa}-${d.arma}-${d.armadura}-${d.traje ?? 'n'}`;
    if (this.listos.has(clase)) return clase;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 240;
    const c = lienzo.getContext('2d');
    c.scale(5, 5);
    c.translate(23, 43);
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

  publicar(clase, imagen) {
    this.listos.add(clase);
    this.hoja.insertRule(`.${clase} { background-image: url(${imagen}); }`);
    return clase;
  }
}
