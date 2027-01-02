// El modo desarrollador: para quien hace el juego. Se empieza con todo, con una copia de una partida propia o en una parada de la historia,
// y adentro hay una ventana para cambiar lo que sea (desarrollo.js).
// Está escondido: aparece tocando cinco veces el número de versión, en el menú. Lo que se juega así no se guarda ni da brasas.
import { DIFICULTADES } from '../datos.js';
import { equipaje } from '../reglas/actos.js';
import { prepararDesarrollo } from '../reglas/desarrollo.js';
import { PARADAS, saltarA } from '../reglas/pruebas.js';
import { limpio } from './vocacion.js';
import { equipoOrdenado, guardarPerfil, perfil } from './perfil.js';

const $ = (id) => document.getElementById(id);
const TOQUES = 5;
const JUNTOS = 3000; // milisegundos para dar los cinco
const ACTOS = { 1: 'El mundo apagado', 2: 'El final de la oscuridad', 3: 'La Noche Primera' };

export class MapaDePruebas {
  todo = true; // con todo comprado, o con lo que tiene el jugador
  mio = false; // con el héroe de la última partida en vez del que corresponde a cada parada

  /** `alAbrir()`: mostrar esta sección del menú. */
  constructor(alAbrir) {
    let toques = [];
    $('version').addEventListener('click', () => {
      const ahora = performance.now();
      toques = [...toques.filter((t) => ahora - t < JUNTOS), ahora];
      if (toques.length < TOQUES) return;
      toques = [];
      perfil.pruebas = !perfil.pruebas;
      guardarPerfil();
      this.rotular();
      alAbrir(perfil.pruebas ? 'pruebas' : 'principal');
    });
    this.rotular();
  }

  rotular() {
    $('ver-pruebas').hidden = !perfil.pruebas;
  }

  /** `guardadas`: las del menú, la más reciente primero. */
  mostrar(guardadas) {
    this.guardadas = guardadas.map((g) => g.estado).filter((e) => e.modo === 'expansion' && e.heroe);
    this.partida = guardadas.map((g) => g.estado).find((e) => e.heroe && !e.heroe.cautivo && e.mascota);
    if (!this.partida) this.mio = false;
    const boton = (dato, valor, texto, activo) => `<button data-${dato}="${valor}" class="${activo ? 'activo' : ''}">${texto}</button>`;
    $('pruebas-arranque').innerHTML = `<button data-parada="libre"><b>Empezar con todo</b><small>Un mundo nuevo, con el héroe libre y su zorra, al lado del Núcleo.</small></button>${
      this.guardadas.slice(0, 3).map((e, i) => `<button data-copia="${i}"><b>Copia de ${limpio(e.nombre ?? `Partida ${e.lugar + 1}`)}</b><small>Acto ${e.episodio ?? 1}, ${Math.max(1, Math.round(e.tiempo / 60))} min. La de verdad no se toca.</small></button>`).join('')}`;
    $('pruebas-opciones').innerHTML = `
      <div class="opciones"><span>Arranca con</span><div class="grupo">${boton('todo', 'si', 'Todo comprado', this.todo)}${boton('todo', 'no', 'Lo que tenés', !this.todo)}</div></div>
      <div class="opciones"><span>Dificultad</span><div class="grupo">${Object.entries(DIFICULTADES).map(([id, d]) => boton('dura', id, d.nombre, perfil.dificultad === id)).join('')}</div></div>
      <div class="opciones"><span>Héroe</span><div class="grupo">${boton('heroe', 'justo', 'El que llegaría ahí', !this.mio)}${this.partida ? boton('heroe', 'mio', `El tuyo, nivel ${this.partida.heroe.nivel}`, this.mio) : ''}</div></div>`;
    $('pruebas-mapa').innerHTML = Object.entries(ACTOS).map(([acto, nombre]) => `<div><h3>Acto ${acto}<small>${nombre}</small></h3><ol>${
      PARADAS.filter((p) => p.acto === Number(acto)).map((p) => `<li><button data-parada="${p.id}"><b>${p.nombre}</b><small>${p.texto}</small></button></li>`).join('')}</ol></div>`).join('');
  }

  /** Un toque adentro del mapa. Devuelve el mundo armado si se eligió una parada. */
  tocar({ dura, heroe, parada, todo, copia }) {
    if (todo) this.todo = todo === 'si';
    if (copia) return this.preparar(structuredClone(this.guardadas[copia]));
    if (dura) { perfil.dificultad = dura; guardarPerfil(); }
    if (heroe) this.mio = heroe === 'mio';
    if (!parada) return null;
    const { dificultad, tamanio, laberintos, experiencia } = perfil;
    return this.preparar(saltarA(parada, { semilla: Date.now() % 1e9, dificultad, tamanio, laberintos, experiencia, equipo: equipoOrdenado(), bagaje: this.mio ? equipaje(this.partida) : undefined }));
  }

  preparar(estado) {
    prepararDesarrollo(estado, { todo: this.todo });
    estado.desarrollo.todo = this.todo; // la tienda comprada se pone al abrirla (juego.js): es del perfil, no de la partida
    return estado;
  }
}
