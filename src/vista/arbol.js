import { ARBOL, CONSTRUCCIONES, RAMAS, RANGOS_PARA_FINAL } from '../datos.js';
import { alcanzables, costoNodo, estadoNodo, finalDe, previoDe, rangoDe, rangosEn } from '../reglas/arbol.js';
import { aprendenJuntas } from '../reglas/actos.js';
import { cuantasEntran, disponibles, sugerida } from '../reglas/mejoras.js';
import { agrupar } from './base.js';
import { htmlCaminos, porElegir, tiposConCamino } from './caminos.js';
import { htmlConstrucciones, textoTienda } from './mejoras.js';

const $ = (id) => document.getElementById(id);

// Símbolos simples, en una grilla de 24.
const SIMBOLOS = {
  llama: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z',
  sol: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 5l1-1 3 3-1 1zM16 17l1-1 3 3-1 1zM4 19l3-3 1 1-3 3zM16 7l3-3 1 1-3 3z',
  luna: 'M15 2a10 10 0 1 0 7 14A9 9 0 0 1 15 2z',
  corazon: 'M12 21 3 12a5.500 5.500 0 0 1 9-7 5.500 5.500 0 0 1 9 7z',
  cruz: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  escudo: 'M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5z',
  ojo: 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z',
  bota: 'M7 2h8v10l6 4v5H7z',
  gota: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z',
  moneda: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4 5 6-5 6-5-6z',
  pico: 'M2 9c6-7 14-7 20 0l-2 1c-2-2-4-3-6-3v15h-4V7C8 7 6 8 4 10z',
  hacha: 'M15 1h4v22h-4zM14 5 5 2C2 6 2 11 5 15l9-3z',
  roca: 'M7 4l8-1 6 8-3 9H6l-4-7z',
  lingote: 'M7 6h10l5 12H2z',
  gema: 'M6 3h12l4 6-10 13L2 9z',
  martillo: 'M11 3l3-2 9 9-2 3-2-1-3 3-7-7 3-3zM10 10l4 4-9 9-4-4z',
  espada: 'M22 2l-1 6L11 18l-5-5L16 3zM4 12l8 8-2 2-3-3-3 3-2-2 3-3-3-3z',
  caja: 'M3 4h18v5H3zM4 11h16v10H4z',
  cometa: 'M22 2 12 8l3-6-8 8a7 7 0 1 0 8 8l7-7-6 2z',
  libro: 'M3 4c4-1 7 0 8 2v15c-2-2-5-2-8-1zM21 4c-4-1-7 0-8 2v15c2-2 5-2 8-1z',
  mira: 'M11 1h2v4a7 7 0 0 1 6 6h4v2h-4a7 7 0 0 1-6 6v4h-2v-4a7 7 0 0 1-6-6H1v-2h4a7 7 0 0 1 6-6zm1 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  rayo: 'M14 1 4 14h7l-2 9 11-14h-7z',
  corona: 'M2 6l5 5 5-8 5 8 5-5-2 14H4z',
  bandera: 'M4 2h3v2h14l-4 5 4 5H7v8H4z',
  muro: 'M2 5h9v4H2zM13 5h9v4h-9zM2 11h5v4H2zM9 11h7v4H9zM18 11h4v4h-4zM2 17h9v4H2zM13 17h9v4h-9z',
  pua: 'M2 21 6 4l4 17zM8 21l4-19 4 19zM14 21l4-17 4 17z',
  calavera: 'M12 2a9 9 0 0 0-6 15.500V22h12v-4.500A9 9 0 0 0 12 2zM8 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm8 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
};

/** Un símbolo de la grilla, listo para poner en la página. */
export const simbolo = (cual) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${SIMBOLOS[cual]}"/></svg>`;

const FILA_MAESTROS = 1;
const POR_RENGLON = 6;
const DE_PESTANIA = { caminos: 'bandera', construcciones: 'gema', luz: 'sol', recursos: 'pico', pelea: 'mira' }; // el símbolo de cada una
const DE_EXPANSION = ['caminos', 'construcciones']; // en Oleadas cada torre crece por su lado y se ve en su panel

/** Ventana de mejoras: los caminos, las construcciones y las tres ramas del árbol, cada una en su pestaña. Cada fila del árbol es un camino que termina en un final. */
export class PantallaArbol {
  constructor(partida, html) {
    this.partida = partida;
    this.html = html;
    this.rama = 'luz';
    this.camino = { tipo: null, confirma: null };
    this.obra = null; // qué tipo se mira en la pestaña Cristal
    this.mirado = null; // la mejora del árbol que se explica abajo: la última por la que pasó el mouse
    const mirar = (e) => {
      const id = e.target.closest('[data-nodo]')?.dataset.nodo;
      if (!id || id === this.mirado) return;
      this.mirado = id;
      this.actualizar(partida.estado);
    };
    for (const cuando of ['pointerover', 'focusin']) $('arbol').addEventListener(cuando, mirar);
    $('arbol').addEventListener('click', (e) => {
      const { rama, nodo, mejorar, tanda, verCamino, verObra, aprender, tipo, nivel, id } = e.target.closest('[data-rama], [data-nodo], [data-mejorar], [data-tanda], [data-ver-camino], [data-ver-obra], [data-aprender]')?.dataset ?? {};
      if (rama) this.rama = rama;
      else if (verObra) this.obra = verObra;
      else if (nodo) partida.ordenar({ tipo: 'arbol', nodo });
      else if (tanda) partida.ordenar({ tipo: 'mejorarTanda', cual: tanda });
      else if (mejorar) partida.ordenar({ tipo: 'mejorar', id: Number(id), atributo: mejorar });
      else if (verCamino) this.camino = { tipo: verCamino, confirma: null };
      else if (aprender) this.aprender(aprender, tipo, Number(nivel));
    });
  }

  /** Se elige para siempre: hay que tocar dos veces. */
  aprender(habilidad, tipo, nivel) {
    if (this.camino.confirma !== habilidad) { this.camino.confirma = habilidad; return; }
    this.camino.confirma = null;
    const una = this.partida.estado.construcciones.find((c) => c.tipo === tipo);
    if (una) this.partida.ordenar({ tipo: 'elegir', id: una.id, nivel, habilidad });
    else this.partida.interfaz.avisar(`Construí ${CONSTRUCCIONES[tipo].nombre} para elegir`);
  }

  /** Al abrir va a donde hay algo para hacer. `donde`: una pestaña en particular. */
  abrirEn(estado, donde) {
    const cuantas = this.cuantas(estado, disponibles(estado));
    this.rama = donde ?? (cuantas[this.rama] ? this.rama : sugerida(estado)?.en ?? this.rama);
    if (DE_EXPANSION.includes(this.rama) && !aprendenJuntas(estado)) this.rama = 'luz';
    this.camino = { tipo: porElegir(estado) ?? (estado.equipo.includes(this.camino.tipo) ? this.camino.tipo : tiposConCamino(estado)[0]), confirma: null };
  }

  /** Cuántas se pueden subir en cada pestaña con el cristal que hay. */
  cuantas(estado, { pendientes, compras, nodos }) {
    return { caminos: pendientes.length, construcciones: cuantasEntran(estado, compras.map((c) => c.costo)), ...Object.fromEntries(Object.entries(nodos).map(([rama, ids]) => [rama, cuantasEntran(estado, ids.map((id) => costoNodo(estado, id)))])) };
  }

  actualizar(estado) {
    if ($('arbol').hidden) return;
    const { rama } = this;
    const hay = disponibles(estado);
    const cuantas = this.cuantas(estado, hay);
    $('arbol').dataset.rama = rama;
    $('arbol-detalle').hidden = DE_EXPANSION.includes(rama);
    $('arbol-final').hidden = !DE_EXPANSION.includes(rama); // en las ramas, lo del final va en la bandeja
    this.html('arbol-cristal', `<i class="punto cristal"></i><b>${Math.floor(estado.recursos.cristal)}</b> de cristal`);
    const pestanias = [...(aprendenJuntas(estado) ? [['caminos', 'Caminos'], ['construcciones', 'Cristal']] : []), ...Object.entries(RAMAS).map(([id, { nombre }]) => [id, nombre])];
    this.html('arbol-pestanias', pestanias.map(([id, nombre]) =>
      `<button data-rama="${id}" class="${id === rama ? 'activo' : ''}" aria-pressed="${id === rama}">${simbolo(DE_PESTANIA[id])}<b>${nombre}</b>${cuantas[id] ? `<em>${cuantas[id]} ${id === 'caminos' ? 'para elegir' : 'para subir'}</em>` : `<small>${DE_EXPANSION.includes(id) ? 'Nada por ahora' : this.avance(estado, id)}</small>`}</button>`).join(''));
    if (rama === 'caminos') {
      this.lista(htmlCaminos(estado, this.camino, this.partida.iconos));
      this.html('arbol-final', estado.experiencia === 'propia' ? 'Cada torre aprende sola. Las minas y los muros siguen subiendo juntos, por tipo.' : 'Cada tipo de construcción sube de nivel con el uso, y todas las de su tipo siguen el mismo camino.');
      return;
    }
    if (rama === 'construcciones') {
      this.lista(htmlConstrucciones(estado, this.partida.iconos, simbolo, this.obra));
      this.html('arbol-final', textoTienda(estado));
      return;
    }
    const filas = this.filas(estado, rama);
    const visibles = filas.flatMap(([, ids]) => ids);
    if (!visibles.includes(this.mirado)) this.mirado = visibles.find((id) => estadoNodo(estado, id).es === 'libre') ?? visibles[0];
    this.html('arbol-ramas', filas.map(([fila, ids]) =>
      `<section class="carril${ids.length > POR_RENGLON ? ' doble' : ''}"><h3>${RAMAS[rama].caminos[fila]}</h3><div class="camino">${ids.map((id) => this.nodo(estado, id)).join('')}</div></section>`).join(''));
    const faltan = RANGOS_PARA_FINAL - rangosEn(estado, rama);
    const elegido = finalDe(estado, rama);
    this.html('arbol-detalle', this.detalle(estado, this.mirado, elegido ? `Tu final en esta rama es ${ARBOL[elegido].nombre}. Entra uno solo.`
      : faltan > 0 ? `Los finales, a la derecha, se abren con ${RANGOS_PARA_FINAL} mejoras en esta rama: te faltan ${faltan}. Podés elegir uno solo.` : 'Podés elegir un solo final en esta rama, y no se puede cambiar después: los otros desaparecen.'));
  }

  /** La bandeja de abajo: qué hace la mejora que se está mirando, cuánto lleva y cuánto cuesta o qué le falta. `nota`: lo del final de la rama. */
  detalle(estado, id, nota) {
    const n = ARBOL[id];
    const { es, motivo } = estadoNodo(estado, id);
    const [rango, rangos] = [rangoDe(estado, id), n.rangos ?? 1];
    const costo = `<i class="punto cristal"></i>${costoNodo(estado, id)}`;
    const pie = es === 'libre' ? `<strong class="libre">${costo}</strong><small>Tocala para subir</small>` : es === 'caro' ? `<strong class="caro">${costo}</strong><small>${motivo}</small>` : `<small>${motivo}</small>`;
    return `<i class="cual ${es}">${n.torre ? `<i class="dibujo ${this.partida.iconos.construccion(n.torre)}"></i>` : simbolo(n.icono)}</i>
      <div><h4>${n.nombre}${rangos > 1 ? `<em>${rango} de ${rangos}</em>` : ''}</h4><p>${n.texto}${rangos > 1 ? ' Se suma cada vez que la subís.' : ''}</p></div><div class="pie">${pie}</div><p class="nota">${nota}</p>`;
  }

  /** Caminos y Cristal: una lista a la izquierda, que se desliza sola. Al redibujarla tiene que quedar donde estaba. */
  lista(contenido) {
    const antes = $('arbol-ramas').querySelector('nav')?.scrollTop ?? 0;
    this.html('arbol-ramas', contenido);
    const nav = $('arbol-ramas').querySelector('nav');
    if (nav && nav.scrollTop !== antes) nav.scrollTop = antes;
  }

  /** Cuánto lleva de lo que puede llegar a tener. De los finales sin elegir cuenta uno. */
  avance(estado, rama) {
    const ids = alcanzables(estado, rama);
    const total = ids.reduce((t, id) => t + (ARBOL[id].final ? 0 : ARBOL[id].rangos ?? 1), ids.some((id) => ARBOL[id].final) ? 1 : 0);
    const lleva = rangosEn(estado, rama);
    return lleva >= total ? 'Completa' : `${lleva} de ${total}`;
  }

  /** Los caminos que tienen algo. Los maestros, de la torre que sean, van juntos, en los renglones que hagan falta; el final cierra el primero. */
  filas(estado, rama) {
    const ids = alcanzables(estado, rama);
    const esMaestro = (id) => Boolean(ARBOL[id].torre);
    const filas = agrupar(ids.filter((id) => !esMaestro(id)), (id) => ARBOL[id].lugar[1]);
    const maestros = ids.filter(esMaestro);
    const final = filas.get(FILA_MAESTROS) ?? [];
    for (const ids of filas.values()) ids.sort((a, b) => Boolean(ARBOL[a].final) - Boolean(ARBOL[b].final));
    if (maestros.length) filas.set(FILA_MAESTROS, [...maestros.slice(0, POR_RENGLON - final.length), ...final, ...maestros.slice(POR_RENGLON - final.length)]);
    return [...filas].sort(([a], [b]) => a - b);
  }

  nodo(estado, id) {
    const n = ARBOL[id];
    const { es } = estadoNodo(estado, id);
    const rango = rangoDe(estado, id);
    const rangos = n.rangos ?? 1;
    const previo = previoDe(estado, id);
    const clases = ['nodo', es, rango && 'tiene', n.final && 'final', id === this.mirado && 'mirado', previo && (rangoDe(estado, previo) ? 'lazo vivo' : 'lazo')].filter(Boolean).join(' ');
    const dibujo = n.torre
      ? `<i class="dibujo ${this.partida.iconos.construccion(n.torre)}"></i>`
      : simbolo(n.icono);
    return `<button class="${clases}" data-nodo="${id}" aria-label="${n.nombre}: ${n.texto}"><span class="hexa"><span>${dibujo}</span></span><b>${n.nombre}</b><small>${
      Array.from({ length: rangos }, (_, i) => `<i class="${i < rango ? 'lleno' : ''}"></i>`).join('')}</small></button>`;
  }
}
