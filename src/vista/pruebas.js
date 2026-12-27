// El mapa de pruebas: para quien hace el juego. Se elige una parada de la historia y se empieza ahí.
// Está escondido: aparece tocando cinco veces el número de versión, en el menú. Lo que se juega así no se guarda ni da brasas.
import { DIFICULTADES } from '../datos.js';
import { equipaje } from '../reglas/actos.js';
import { PARADAS, saltarA } from '../reglas/pruebas.js';
import { equipoOrdenado, guardarPerfil, perfil } from './perfil.js';

const $ = (id) => document.getElementById(id);
const TOQUES = 5;
const JUNTOS = 3000; // milisegundos para dar los cinco
const ACTOS = { 1: 'El mundo apagado', 2: 'El final de la oscuridad', 3: 'El Faro', 4: 'El Dueño de la Noche' };

export class MapaDePruebas {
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
    this.partida = guardadas.map((g) => g.estado).find((e) => e.heroe && !e.heroe.cautivo && e.mascota);
    if (!this.partida) this.mio = false;
    const boton = (dato, valor, texto, activo) => `<button data-${dato}="${valor}" class="${activo ? 'activo' : ''}">${texto}</button>`;
    $('pruebas-opciones').innerHTML = `
      <div class="opciones"><span>Dificultad</span><div class="grupo">${Object.entries(DIFICULTADES).map(([id, d]) => boton('dura', id, d.nombre, perfil.dificultad === id)).join('')}</div></div>
      <div class="opciones"><span>Héroe</span><div class="grupo">${boton('heroe', 'justo', 'El que llegaría ahí', !this.mio)}${this.partida ? boton('heroe', 'mio', `El tuyo, nivel ${this.partida.heroe.nivel}`, this.mio) : ''}</div></div>`;
    $('pruebas-mapa').innerHTML = Object.entries(ACTOS).map(([acto, nombre]) => `<div><h3>Acto ${acto}<small>${nombre}</small></h3><ol>${
      PARADAS.filter((p) => p.acto === Number(acto)).map((p) => `<li><button data-parada="${p.id}"><b>${p.nombre}</b><small>${p.texto}</small></button></li>`).join('')}</ol></div>`).join('');
  }

  /** Un toque adentro del mapa. Devuelve el mundo armado si se eligió una parada. */
  tocar({ dura, heroe, parada }) {
    if (dura) { perfil.dificultad = dura; guardarPerfil(); }
    if (heroe) this.mio = heroe === 'mio';
    if (!parada) return null;
    const { dificultad, tamanio, laberintos, experiencia } = perfil;
    return saltarA(parada, { semilla: Date.now() % 1e9, dificultad, tamanio, laberintos, experiencia, equipo: equipoOrdenado(), bagaje: this.mio ? equipaje(this.partida) : undefined });
  }
}
