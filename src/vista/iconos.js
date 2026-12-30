import { CRIATURAS, pintarHeroe, pintarZorro } from './criaturas.js';
import { pintarFaro } from './faro.js';
import { claveAspecto, comoSeVe } from './heroe.js';
import { nivelQueSeVe } from './modelos.js';

const ALTAS = ['farolVigia', 'estandarte']; // necesitan más cielo
const EN_MEMORIA = { willReadFrequently: true }; // sin esto el lienzo vive en la placa de video, y leerlo para hacer la imagen frenaba el juego hasta 100 ms
const DETALLE = 2; // puntos por pixel: con más, cada subida de nivel daba un tirón

/** Pinta en una hoja nueva, agrandado y corrido, y la devuelve como imagen. */
function foto(ancho, alto, escala, x, y, pintar) {
  const lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
  const c = lienzo.getContext('2d', EN_MEMORIA);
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
    this.ultima = new Map(); // tipo de construcción -> el último dibujo que se publicó
    this.enCamino = new Set(); // los que se están fabricando
    this.hoja = document.head.appendChild(document.createElement('style')).sheet;
  }

  /** Clase de CSS que muestra una construcción tal como se ve en ese nivel. */
  construccion(tipo, { recurso = null, nivel: suyo = 1, mut = 0 } = {}) {
    const nivel = nivelQueSeVe(tipo, suyo);
    const clase = `dib-${tipo}-${recurso ?? 'x'}-${nivel}-${mut}`;
    if (this.listos.has(clase)) return clase;
    if (this.enCamino.has(clase)) return this.ultima.get(`${tipo}-${recurso ?? 'x'}`);
    const lado = ALTAS.includes(tipo) || nivel >= 6 ? 88 : 76;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = lado * DETALLE;
    const c = lienzo.getContext('2d', EN_MEMORIA);
    c.scale(DETALLE, DETALLE);
    c.translate(lado / 2, lado - 24);
    this.modelos.retrato(c, tipo, { nivel, recurso, mut });
    const familia = `${tipo}-${recurso ?? 'x'}`;
    const antes = this.ultima.get(familia);
    if (!antes) { this.ultima.set(familia, clase); return this.publicar(clase, lienzo.toDataURL()); }
    // Ya tenía uno: el nuevo se fabrica aparte y mientras tanto sigue el de antes. Hecho en el momento, cada subida de nivel de varias torres daba un tirón.
    if (!this.enCamino.has(clase)) {
      this.enCamino.add(clase);
      lienzo.toBlob(async (foto) => {
        if (!foto) return this.enCamino.delete(clase);
        const url = URL.createObjectURL(foto);
        const imagen = new Image();
        imagen.src = url;
        await imagen.decode().catch(() => {}); // recién cuando está lista para verse: así no parpadea
        this.publicar(clase, url);
        this.ultima.set(familia, clase);
        this.enCamino.delete(clase);
      });
    }
    return antes;
  }

  /** Retrato del héroe con su evolución y lo que lleva puesto. */
  heroe(h) {
    const d = comoSeVe(h);
    const clase = `dib-heroe-${claveAspecto(d)}`;
    if (this.listos.has(clase)) return clase;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 240;
    const c = lienzo.getContext('2d', EN_MEMORIA);
    if (d.vocacion) { c.scale(4.3, 4.3); c.translate(26, 51); } else { c.scale(5, 5); c.translate(23, 43); } // el sombrero y el arco largo necesitan más cielo
    pintarHeroe(c, d, 0);
    return this.publicar(clase, lienzo.toDataURL());
  }

  zorro(pelaje) {
    const clase = `dib-zorro-${pelaje}`;
    if (this.listos.has(clase)) return clase;
    const lienzo = document.createElement('canvas');
    lienzo.width = lienzo.height = 240;
    const c = lienzo.getContext('2d', EN_MEMORIA);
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

  publicar(clase, imagen) {
    this.listos.add(clase);
    this.hoja.insertRule(`.${clase} { background-image: url(${imagen}); }`);
    return clase;
  }
}
