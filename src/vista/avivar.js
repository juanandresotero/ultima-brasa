// Avivar el Núcleo: el cartel que muestra cuánta fuerza lleva juntada, la ventana donde se elige el regalo y los sellos de los poderes de dios,
// que se muestran pegados al botón de Mejoras.
import { AVIVAR, CONSTRUCCIONES, DIOSES } from '../datos.js';
import { avanceDeCarga, avivaDe, cargas, enEsplendor, faltaParaAvivar, faltaParaInvocar, lePide, opcionesAvivar, quedanAvivadas, RECURSOS, seAviva, tamanioHorda } from '../reglas/nucleo.js';
import { guardarPerfil, perfil } from './perfil.js';
import { sonar } from './sonido.js';

const $ = (id) => document.getElementById(id);
const reloj = (s) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
const alcanza = () => perfil.brasas >= AVIVAR.brasas && perfil.meteoros >= AVIVAR.piedras;
const PRECIO = `<span class="cuesta"><i class="piedra"></i>${AVIVAR.piedras}<i class="brasa"></i>${AVIVAR.brasas}</span>`;
const [PRIMERA, SEGUNDA, TERCERA, LUEGO] = [...AVIVAR.esperas, AVIVAR.luego].map((s) => s / 60);
const EXPLICA = `El Núcleo junta fuerza con el tiempo: la primera carga a los ${PRIMERA} minutos, la segunda ${SEGUNDA} después. La tercera pide romper la piedra oscura y tarda ${TERCERA}; las demás piden la segunda hoguera y tardan ${LUEGO} cada una. Con cada carga lo avivás y elegís un regalo: abrir algo con candado, hacer florecer un recurso o un poder de dios. Mientras tenga una sin usar, no empieza a juntar la siguiente. Son ${AVIVAR.maximo} en toda la partida: no alcanza para todo. Ojo: cada vez que lo avivás, a los ${AVIVAR.horda.demora} segundos ataca una horda por todos lados, cada vez más grande. Cada una cuesta ${AVIVAR.piedras} piedras de meteoro y ${AVIVAR.brasas} brasas.`;
/** Escribe solo si cambió: así no se cortan las animaciones de al lado. */
const poner = (elemento, texto) => { if (elemento.textContent !== texto) elemento.textContent = texto; };

// Los sellos de los poderes de dios: cada uno con su dibujo, que se mueve cuando está listo, y su color.
const TONO = { meteoro: '#ff7a3a', sol: '#ffe07a', manantial: '#7ccb6b' };
export const SELLOS = {
  meteoro: '<svg viewBox="0 0 48 48" aria-hidden="true"><g class="cae"><path d="M29 7 45 1 38 15 47 13 33 27z" fill="#ff7a1a"/><path d="M31 11 40 6 36 16z" fill="#ffe2a1"/><path d="M11 30 15 20 25 15 34 21 34 34 26 43 15 41z" fill="#7a6a98"/><path d="M15 20 25 15 24 26 17 30z" fill="#ab9cc9"/><path d="M19 28l5 5 6-3M24 33l-1 7" stroke="#ffb060" stroke-width="2.2" fill="none" stroke-linecap="round"/></g></svg>',
  sol: `<svg viewBox="0 0 48 48" aria-hidden="true"><g class="rueda" stroke="#ffd27a" stroke-width="3.2" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => `<path d="M24 ${i % 2 ? 6 : 2}v${i % 2 ? 5 : 8}" transform="rotate(${i * 45} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="10" fill="#ffe07a"/><circle cx="24" cy="24" r="5.5" fill="#fffbe6"/></svg>`,
  manantial: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 33q17 11 34 0l-4 10H11z" fill="#35604a"/><ellipse cx="24" cy="33" rx="17" ry="5.5" fill="#8fe0a8"/><path class="sube" d="M24 6c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="#d9ffd0"/><circle class="sube lenta" cx="11" cy="23" r="2.6" fill="#8fe0a8"/><circle class="sube lenta" cx="38" cy="20" r="2.1" fill="#8fe0a8"/></svg>',
};
const sello = (id) => `<button class="sello" data-dios="${id}" style="--tono: ${TONO[id]}" data-tip="${DIOSES[id].nombre}|${DIOSES[id].texto} Tocá el sello y después el lugar del mapa. Vuelve a los ${DIOSES[id].espera / 60} minutos.">${SELLOS[id]}<b>${DIOSES[id].nombre}</b></button>`;

export class Avivar {
  /** `html(id, contenido)`: escribe solo si cambió. */
  constructor(partida, html) {
    this.partida = partida;
    this.html = html;
    $('aviva').onclick = (e) => e.target.closest('button') && this.pedir();
    $('dioses').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const id = b.dataset.dios; // se elige dónde cae con el próximo toque en el mapa
      if (partida.invocando === id) return partida.soltar(); // tocarlo otra vez lo suelta
      if (faltaParaInvocar(partida.estado, id) > 0) { sonar('error'); return partida.interfaz.avisar(`${DIOSES[id].nombre} se está recargando: faltan ${reloj(faltaParaInvocar(partida.estado, id))}`); }
      partida.soltar();
      partida.invocando = id;
      partida.interfaz.avisar(`${DIOSES[id].nombre}: tocá en el mapa dónde lo querés. Con Esc se cancela.`, true);
    };
    $('ventana-avivar').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('cerrar')) return this.alternar(false);
      const { que, cual } = b.dataset;
      if (!que) return;
      if (!alcanza()) { sonar('error'); return partida.interfaz.avisar('No te alcanza: las piedras de meteoro caen con los meteoritos, y las brasas se ganan jugando'); }
      if (!partida.ordenar({ tipo: 'avivar', que, cual })) return;
      perfil.brasas -= AVIVAR.brasas; // lo que cuesta sale de lo que queda entre partidas
      perfil.meteoros -= AVIVAR.piedras;
      guardarPerfil();
      sonar('hoguera');
      this.alternar(false);
      if (enEsplendor(partida.estado)) { // la décima: el último estallido, y queda brillando para siempre
        const { x, y } = partida.estado.nucleo;
        partida.efectos.agregar('nucleoFuerte', { x, y });
        sonar('nucleoFuerte');
        partida.interfaz.noticia('El Núcleo llegó a su máximo esplendor', 'Diste sus diez avivadas. No tiene más regalos, pero ya no se apaga su brillo.');
      }
    };
  }

  get abierta() {
    return !$('ventana-avivar').hidden;
  }

  /** Abrir o cerrar la ventana, si hay algo que ofrecer. */
  pedir() {
    const { estado, interfaz } = this.partida;
    if (!seAviva(estado)) return interfaz.avisar('El Núcleo se aviva en la superficie, en Expansión');
    if (enEsplendor(estado)) return interfaz.avisar('El Núcleo está en su máximo esplendor: ya dio sus diez regalos', true);
    this.alternar();
  }

  alternar(abrir = !this.abierta) {
    $('ventana-avivar').hidden = !abrir;
    if (abrir) this.partida.interfaz.soloUna('ventana-avivar');
  }

  actualizar(estado) {
    const sirve = seAviva(estado);
    const [caja, sellos] = [$('aviva'), $('dioses')];
    caja.hidden = sellos.hidden = !sirve;
    if (!sirve) return this.alternar(false);
    // El cartel se arma una vez y después solo se le cambian los números: rehacerlo en cada vuelta cortaba las animaciones de los sellos.
    const { dioses } = avivaDe(estado);
    if (this.armado !== dioses.join() || !caja.firstChild) {
      this.armado = dioses.join();
      caja.innerHTML = `<button class="nucleo" data-tip="Avivar el Núcleo|${EXPLICA}"><i class="ascua"></i><b>Avivar el Núcleo</b><small></small><u></u><em></em><kbd data-tecla="adelantar"></kbd></button>`;
      sellos.innerHTML = dioses.map(sello).join(''); // los sellos van pegados al botón de Mejoras
    }
    const [falta, hay, boton] = [faltaParaAvivar(estado), cargas(estado), caja.firstChild];
    const pleno = enEsplendor(estado);
    boton.className = `nucleo ${pleno ? 'pleno' : hay ? (alcanza() ? 'listo' : 'caro') : falta === Infinity ? 'espera pide' : 'espera'}`;
    poner(boton.querySelector('b'), pleno ? 'El Núcleo' : 'Avivar el Núcleo');
    poner(boton.querySelector('small'), pleno ? 'Máximo esplendor' : hay ? (alcanza() ? 'Elegí tu regalo' : 'No te alcanza') : falta === Infinity ? lePide(estado) : `Junta fuerza: ${reloj(falta)}`);
    poner(boton.querySelector('em'), hay > 1 ? `×${hay}` : '');
    boton.querySelector('u').style.setProperty('--a', (hay || pleno ? 1 : avanceDeCarga(estado)).toFixed(3));
    for (const b of sellos.querySelectorAll('.sello')) {
      const id = b.dataset.dios;
      const espera = faltaParaInvocar(estado, id);
      b.className = `sello ${espera ? 'espera' : 'listo'}${this.partida.invocando === id ? ' activo' : ''}`;
      b.style.setProperty('--p', (1 - espera / DIOSES[id].espera).toFixed(3));
      b.dataset.falta = espera ? reloj(espera) : '';
    }
    if (this.abierta) this.html('ventana-avivar', this.ventana(estado, falta, hay));
  }

  ventana(estado, falta, hay) {
    const { iconos } = this.partida;
    const { abrir, florecer, dios } = opcionesAvivar(estado);
    const traba = falta || !alcanza() ? 'disabled' : '';
    const boton = (que, cual, dibujo, nombre, texto) => `<button data-que="${que}" data-cual="${cual}" ${traba}>${dibujo}<span><b>${nombre}</b><small>${texto}</small></span></button>`;
    const obra = (t) => boton('abrir', t, `<i class="dibujo ${iconos.construccion(t, { nivel: 3, mut: estado.mutaciones?.[t] ?? 0 })}"></i>`, CONSTRUCCIONES[t].nombre, CONSTRUCCIONES[t].texto);
    const flor = (r) => boton('florecer', r, `<i class="punto ${r}"></i>`, RECURSOS[r], `Brotan ${AVIVAR.brotes} cerca del Núcleo, listos para una mina.`);
    const poder = (id) => boton('dios', id, `<i class="sello-chico" style="--tono: ${TONO[id]}">${SELLOS[id]}</i>`, DIOSES[id].nombre, `${DIOSES[id].texto} Después tarda ${DIOSES[id].espera / 60} minutos en volver.`);
    const estadoAhora = falta === Infinity ? `${lePide(estado)} para que vuelva a juntar fuerza.` : falta ? `Todavía junta fuerza: falta ${reloj(falta)}.`
      : !alcanza() ? `Te faltan ${[perfil.meteoros < AVIVAR.piedras && 'piedras de meteoro', perfil.brasas < AVIVAR.brasas && 'brasas'].filter(Boolean).join(' y ')}.`
        : hay > 1 ? `El Núcleo guarda ${hay} cargas: podés elegir ${hay} regalos, de a uno.` : quedanAvivadas(estado) === 1 ? 'Elegí tu último regalo.' : `Elegí uno solo. ${lePide(estado) ? `${lePide(estado)} para que junte la próxima.` : 'Hasta que no lo avives, no empieza a juntar la próxima.'}`;
    const quedan = quedanAvivadas(estado);
    const diez = Array.from({ length: AVIVAR.maximo }, (_, i) => `<i class="${i < AVIVAR.maximo - quedan ? 'dada' : ''}"></i>`).join('');
    // Lo que ya se agotó no ocupa una columna vacía: se dice en un renglón.
    const columnas = [['Abrir un candado', abrir.map(obra)], ['Hacer florecer', florecer.map(flor)], ['Un poder de dios', dios.map(poder)]].filter(([, lista]) => lista.length);
    const completo = [!abrir.length && 'ya abriste todos los candados', !dios.length && 'ya tenés los tres poderes de dios'].filter(Boolean).join(' y ');
    return `<button class="cerrar" aria-label="Cerrar">×</button><header><div><h2>Avivar el Núcleo</h2><div class="diez">${diez}<b>Lo avivaste ${AVIVAR.maximo - quedan} de ${AVIVAR.maximo} veces</b><span>${quedan === 1 ? 'Te queda la última' : `Te quedan ${quedan}`}</span></div></div>
        <div class="bolsa"><div>Tenés <span class="cuesta"><i class="piedra"></i>${perfil.meteoros}<i class="brasa"></i>${perfil.brasas}</span></div><div>Cuesta ${PRECIO}</div></div></header>
      <p class="ahora${traba ? ' espera' : ''}">${estadoAhora}</p>
      <p class="horda"><b>La oscuridad lo va a sentir.</b> ${estado.calma ? 'Cuando se termine la calma' : `${AVIVAR.horda.demora} segundos después de avivarlo`} atacan ${tamanioHorda(estado)} criaturas por todos lados.${AVIVAR.horda.jefes[AVIVAR.maximo - quedan] ? ' Una es un guardián.' : ''} Prepará la base antes.</p>
      ${completo ? `<p class="completo">${completo[0].toUpperCase()}${completo.slice(1)}.</p>` : ''}
      <div class="regalos van-${columnas.length}">${columnas.map(([titulo, lista]) => `<section><h3>${titulo}</h3>${lista.join('')}</section>`).join('')}</div>`;
  }
}
