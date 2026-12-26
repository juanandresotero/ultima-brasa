// "Cómo se juega": pestañas con tarjetas ilustradas, en vez de un texto largo, y los controles, que se pueden cambiar.
import { HEROE } from '../datos.js';
import { ACCIONES, cambiada, cambiarTecla, FIJAS, GRUPOS, nombreTecla, restaurarTeclas, teclaDe } from './controles.js';
import { laminaHeroe, laminaPieza } from './laminas.js';
import { perfil } from './perfil.js';

const $ = (id) => document.getElementById(id);
const SIN_PIEZAS = Object.fromEntries(Object.keys(HEROE.piezas).map((r) => [r, null]));

// Cada tarjeta: qué se dibuja, título y texto. El dibujo es una construcción (tipo y nivel), una pieza de equipo, el héroe o un símbolo de luz.
const TEMAS = {
  mundo: ['El mundo', [
    [{ luz: '#ff7a1a', negro: true }, 'El sol se apagó', 'No se puso: se apagó. La noche que cayó no terminó más, y de la oscuridad salieron cosas que la luz no dejaba entrar.'],
    [{ obra: 'nucleo' }, 'Queda una brasa', 'El Núcleo es la última luz, y está a tu cuidado. Alrededor armás tu base. Si el Núcleo cae, perdés.'],
    [{ obra: 'hoguera' }, 'Las hogueras', 'Eran las grandes luces del mundo viejo. Encenderlas de nuevo es tu misión: cada una te da un premio y te acerca al final.'],
    [{ obra: 'farol' }, 'Solo se construye en la luz', 'Un farol enciende una zona nueva, pero despierta a todo lo que dormía ahí. Primero las torres, después el farol.'],
    [{ luz: '#c58bff' }, 'La oscuridad no espera', 'De la tiniebla se cuelan monstruos todo el tiempo. Si perdés una luz y no volvés, retoman la zona.'],
    [{ luz: '#ffe9bd' }, 'Las misiones te guían', 'Cada una tiene su símbolo de luz: se ve en lo oscuro, en el mapa y en el borde de la pantalla.'],
  ]],
  base: ['Tu base', [
    [{ obra: 'mina', nivel: 3 }, 'Minas', 'Van sobre árboles, rocas, hierro o cristales, y no se agotan. Lo que tiene tope es cuánto guardás: sube con cada hoguera.'],
    [{ obra: 'flechas', nivel: 6 }, 'Torres', 'Pelean solas. Llevás hasta seis, y cada una tiene su pareja: juntas hacen algo más. En la Tienda se ve cuál es.'],
    [{ obra: 'cuartel', nivel: 3 }, 'Guerreros', 'El Cuartel saca guerreros que traban a lo que entra en su zona, mientras tus torres disparan. Tocalo para decirles dónde pararse.'],
    [{ obra: 'puerta' }, 'Murallas y puertas', 'Ni el héroe ni tus guerreros atraviesan una muralla: dejales puertas. Los monstruos no pasan por ellas.'],
    [{ obra: 'canon', nivel: 9 }, 'Se gastan', 'Después de la primera hoguera las torres se gastan: a los 25 minutos tiran más lento y a los 35 se caen. Se arreglan todas juntas.'],
    [{ luz: '#dcb8ff' }, 'Meteoritos', 'Caen cada tanto y traen regalos. Tocalos cuando estén en tu luz: además, cada uno deja una piedra de meteoro.'],
  ]],
  heroe: ['El héroe', [
    [{ heroe: 1 }, 'Está atado', 'Empieza preso en la oscuridad, lejos. Llevá tu luz hasta él y vencé a sus guardias. Desde ahí lo manejás vos.'],
    [{ luz: '#7fd4ff' }, 'El ki', 'Es su fuerza y su luz. En la oscuridad lo pierde y camina más lento; en la luz de tu base lo recupera.'],
    [{ pieza: { ranura: 'arma', grado: 8 } }, 'Equipo', 'Lo sueltan los enemigos que él lastima. Va del palo de madera a la espada celestial, y tiene cuatro grados de magia: normal, mágico, especial y reliquia.'],
    [{ heroe: 22 }, 'Poderes', 'Con cada hoguera elige un poder de su árbol: son 25, en cinco ramas, y llega a tener cinco. Para aprender uno hay que saber el de arriba.'],
    [{ zorro: true }, 'Ascua y las alas', 'Su guardiana lo sigue sola y le da fuerza cuando va perdiendo. Con la segunda hoguera caen unas alas: con ellas puede volar.'],
    [{ luz: '#ffd27a' }, 'El portal', 'Al encender todo se abre un portal. Al cruzarlo podés ver con sus ojos y viajar entre tus luces. Del otro lado está la que apagó el sol.'],
  ]],
  crecer: ['Crecer', [
    [{ obra: 'tesla', nivel: 9 }, 'Niveles y caminos', 'Todo lo construido sube de nivel con el uso. En el nivel 3 elige uno de dos caminos, para siempre. Miralos antes de decidir.'],
    [{ luz: '#6fe3e1' }, 'El árbol de Mejoras', 'Se paga con cristal y vale para toda la base. Tiene tres ramas: Luz, Recursos y Pelea.'],
    [{ luz: '#ff9d3c' }, 'Brasas', 'Las ganás jugando, aunque pierdas. En la Tienda compran torres, reliquias, comienzos y ropa, que quedan para siempre.'],
    [{ obra: 'flechas', nivel: 9, mut: 5 }, 'Mutaciones', 'Cada torre tiene cinco, que también quedan para siempre. Se pagan con piedras de meteoro y unas pocas brasas.'],
  ]],
  controles: ['Controles', []],
};

export class Ayuda {
  constructor(iconos) {
    this.iconos = iconos;
    this.tema = 'mundo';
    this.cambiando = null; // la acción que espera su tecla nueva
    // Va antes que nadie: la tecla que se aprieta es la que se está eligiendo, no un atajo del menú.
    addEventListener('keydown', (e) => {
      if (!this.cambiando) return;
      e.preventDefault();
      e.stopPropagation();
      this.aviso = e.key === 'Escape' ? '' : cambiarTecla(this.cambiando, e.key.toLowerCase()) ?? '';
      this.cambiando = null;
      this.mostrar();
    }, true);
  }

  /** Lo que se tocó adentro de la ayuda: `datos` es el dataset del botón. */
  tocar({ ayuda, cambiar, restaurar }) {
    if (ayuda) this.tema = ayuda;
    else if (cambiar) this.cambiando = this.cambiando === cambiar ? null : cambiar;
    else if (restaurar) restaurarTeclas();
    this.aviso = '';
    this.mostrar();
  }

  mostrar() {
    if (this.tema !== 'controles') this.cambiando = null;
    $('ayuda-temas').innerHTML = Object.entries(TEMAS).filter(([k]) => k !== 'episodio2' || perfil.gano).map(([k, [nombre]]) => `<button data-ayuda="${k}" class="${k === this.tema ? 'activo' : ''}">${nombre}</button>`).join('');
    $('ayuda-cuerpo').className = this.tema === 'controles' ? 'controles' : 'tarjetas';
    $('ayuda-cuerpo').innerHTML = this.tema === 'controles' ? this.controles() : TEMAS[this.tema][1].map(([que, titulo, texto], i) => `<article style="--i: ${i}"><div class="dibujo-ayuda">${this.dibujo(que)}</div><h3>${titulo}</h3><p>${texto}</p></article>`).join('');
  }

  dibujo({ obra, nivel = 1, mut, pieza, heroe, zorro, luz, negro }) {
    if (obra) return `<i class="dibujo ${this.iconos.construccion(obra, { nivel, mut, recurso: 'madera' })}"></i>`;
    if (pieza) return laminaPieza(pieza);
    if (heroe) return laminaHeroe({ nivel: heroe, piezas: SIN_PIEZAS });
    if (zorro) return `<i class="dibujo ${this.iconos.zorro(perfil.puesto?.find((id) => id.startsWith('pelaje')) ?? 'fuego')}"></i>`;
    return `<i class="luz-ayuda${negro ? ' negro' : ''}" style="--c: ${luz}"></i>`;
  }

  /** La lista de teclas: tocando una se la cambia por la próxima que se apriete. */
  controles() {
    const grupo = (g) => `<section><h3>${GRUPOS[g]}</h3>${Object.entries(ACCIONES).filter(([, [, , suyo]]) => suyo === g).map(([accion, [nombre]]) =>
      `<button data-cambiar="${accion}" class="${this.cambiando === accion ? 'esperando' : ''}${cambiada(accion) ? ' cambiada' : ''}"><span>${nombre}</span><kbd>${this.cambiando === accion ? 'Apretá una tecla…' : nombreTecla(teclaDe(accion))}</kbd></button>`).join('')}</section>`;
    const fijas = `<section><h3>Fijas</h3>${FIJAS.map(([tecla, nombre]) => `<div><span>${nombre}</span><kbd>${tecla}</kbd></div>`).join('')}
      <div><span>Construir, elegir y juntar</span><kbd>Clic</kbd></div><div><span>Con los ojos del héroe: pegar y cubrirse</span><kbd>Clic y clic derecho</kbd></div></section>`;
    return `<p class="explica">Tocá una acción y después la tecla que querés usar. Si esa tecla ya era de otra, se cambian entre sí. Con Esc se cancela. ${this.aviso ? `<b>${this.aviso}.</b>` : ''}</p>
      <div class="grupos">${Object.keys(GRUPOS).map(grupo).join('')}${fijas}</div><button class="volver" data-restaurar="1">Volver a las teclas de siempre</button>`;
  }
}
