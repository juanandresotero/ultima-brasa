// La tienda: temas a la izquierda, lo que hay en el medio, y a la derecha lo elegido en grande con su botón.
import { pasiva } from '../reglas/heredado.js';
import { CONSTRUCCIONES, CUPOS, FAMILIAS, LEGADO, MUTACIONES, nombreTorre, OFICIOS, parejasDe, RAREZAS, textoMutacion } from '../datos.js';
import { simbolo } from './arbol.js';
import { laminaHeroe } from './lamina-heroe.js';
import { OBJETOS } from './objetos.js';
import { EXPANSION } from '../datos.js';
import { alternar, articulo, comprar, equipado, esFijo, EXTRAS, faltaParaMutar, llevados, mover, mutacionDe, mutar, nivelDe, perfil, precioGrado, sinBomba, templar, tiene } from './perfil.js';
import { sonar } from './sonido.js';

const $ = (id) => document.getElementById(id);
// `propio`: muestra solo lo que ya es del jugador. Es "Mi equipo": dónde se elige qué va a cada partida y en qué orden.
const TEMAS = {
  mio: { nombre: 'Mi equipo', icono: 'caja', clases: ['torre', 'muro', 'apoyo', 'mina', 'farol'], propio: true, texto: 'Lo que llevás a cada partida, en el orden en que sale. El candado es del lugar, no de la cosa: en la aventura arrancan abiertos los lugares sin candado y los demás se abren de a uno, en orden, avivando el Núcleo. Lo que pongas en un lugar abierto lo tenés desde el principio.' },
  torres: { nombre: 'Torres', icono: 'mira', clases: ['torre'], texto: 'Hay torres que son pareja: si llevás las dos, juntas hacen algo más. Tocá una y se marca la suya. Cada una se templa con brasas, en cinco grados, y muta una sola vez con piedras de meteoro: ahí gana algo que no tiene ninguna otra.' },
  defensa: { nombre: 'Defensa', icono: 'muro', clases: ['muro', 'apoyo'], texto: 'Los muros también se templan y mutan, como las torres. Cuestan más, sobre todo el último grado. La puerta no: aguanta lo mismo que el muro que tenga al lado.' },
  luz: { nombre: 'Minas y luz', icono: 'llama', clases: ['mina', 'farol'] },
  heroe: { nombre: 'Héroe', icono: 'escudo', clases: ['legado'], texto: 'Lo que el héroe tiene para siempre: vale en todas las partidas, también adentro de las cuevas. Se templa con brasas, en cinco grados, y con piedras de meteoro cada una muta una sola vez: lo que gana ahí crece con los grados.' },
  reliquias: { nombre: 'Reliquias', icono: 'gema', clases: ['reliquia'], texto: 'Ayudan toda la partida. Entran tres a la vez.' },
  comienzos: { nombre: 'Comienzos', icono: 'caja', clases: ['comienzo'], texto: 'Con qué arrancás cada partida nueva. Entra uno.' },
  vestuario: { nombre: 'Vestuario', icono: 'corona', clases: ['traje', 'pelaje'], texto: 'Cambian cómo se ven. No dan ventaja.' },
};
const NOMBRES = { ...FAMILIAS, reliquia: 'Reliquias', comienzo: 'Comienzo', traje: 'Traje del héroe', pelaje: 'Pelaje de Ascua', legado: 'Legado del héroe' };
const SIN_PIEZAS = { arma: null, armadura: null, amuleto: null };
const DATOS = [['guardia', 'Guerreros'], ['danio', 'Daño'], ['cadencia', 'Tiros/s'], ['alcance', 'Alcance'], ['radio', 'Explosión'], ['veneno', 'Veneno'], ['produccion', 'Producción'], ['luz', 'Luz'], ['vida', 'Vida'], ['escudo', 'Escudo'], ['guarda', 'Lugar'], ['espinas', 'Devuelve'], ['defensa', 'Dureza']];
const todos = (clase) => Object.keys(EXTRAS[clase] ?? CONSTRUCCIONES).filter((id) => articulo(id).clase === clase);

/** Los grados en que crece algo, [nombre, qué hace] cada uno. */
const pasosDe = (id) => LEGADO[id]?.grados.map((g) => [g, `${LEGADO[id].cada}.`]) ?? MUTACIONES[id]?.map((m) => [m[0], textoMutacion(m)]);
/** Lo que hace la mutación de algo con ese grado. La de las torres es siempre igual; la del legado crece. */
const textoRareza = (id, grado) => RAREZAS[id]?.texto.replace(/\.$/, '') ?? LEGADO[id].muta.dice(pasiva({ bonos: { general: { [`pasiva-${id}`]: grado } } }, id));
/** Cuántos lugares de esa clase están abiertos en la partida (sin partida, los de una nueva); undefined si esa clase no lleva candado. */
const abiertosEn = (partida, clase) => (!EXPANSION.espacios[clase] ? undefined : !partida ? EXPANSION.espacios[clase] : partida.modo !== 'expansion' ? CUPOS[clase] : partida.espacios?.[clase] ?? EXPANSION.espacios[clase]);
/** Una gema por grado, encendidas las que ya tiene, y al final la violeta: su mutación. */
const gemas = (id) => `<span class="gemas" aria-label="${nivelDe(id)} de ${pasosDe(id).length}">${pasosDe(id).map((_, i) => `<i class="${i < nivelDe(id) ? 'si' : ''}"></i>`).join('')}<i class="rara${perfil.pasivas.includes(id) ? ' si' : ''}"></i></span>`;

/** El dibujo del botón que la abre: un puesto con toldo y una brasa a la venta. */
export const PUESTO = '<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M5 13h30v20H5z" fill="#6b3d1f"/><path d="M8 15h24v10H8z" fill="#2a1510"/><path d="M3.500 25h33v4h-33z" fill="#a8743c"/><path d="M6 29h28v4H6z" fill="#7d4a26"/><path d="M20 13.500c4.200 4 4.800 6.500 3.700 9-1.200 2.700-6.200 2.700-7.400 0-.8-2 0-3.500 1.300-4.700.2 1.400 1 1.900 1.600 1.600.8-1.400-.2-3.400.8-5.900z" fill="#e8641b"/><path d="M20.200 18.700c1.500 1.700 1.600 2.900 1 4-.5.900-2 .900-2.500 0-.4-1.200.6-1.900 1.500-4z" fill="#ffd27a"/><path d="M6 3h28l4 9H2z" fill="#8f3226"/><path d="M11.600 3h5.600L16.400 12H9.200zM22.800 3h5.600l2.400 9h-7.200z" fill="#f3e2b8"/><path d="M2 12h7.200a3.600 3.600 0 0 1-7.200 0zM16.400 12h7.200a3.600 3.600 0 0 1-7.200 0zM30.800 12H38a3.600 3.600 0 0 1-7.200 0z" fill="#8f3226"/><path d="M9.200 12h7.200a3.600 3.600 0 0 1-7.200 0zM23.600 12h7.200a3.600 3.600 0 0 1-7.200 0z" fill="#f3e2b8"/></svg>';

// El botón de llevar: un cajón con una flecha que entra o una que sale, según lo que vaya a pasar.
const botonLlevar = (puesta) => `<button data-hacer="1" class="llevar${puesta ? ' sacar' : ''}"><svg viewBox="0 0 32 32" aria-hidden="true"><path class="bolso" d="M9 16H4v10a2 2 0 0 0 2 2h20a2 2 0 0 0 2-2V16h-5"/><path class="flecha" d="${puesta ? 'M16 21V4M10 10l6-6 6 6' : 'M16 4v17M10 15l6 6 6-6'}"/></svg><span><b>${puesta ? 'Dejar de llevar' : 'Llevar'}</b><small>${puesta ? 'No se pierde: queda guardado' : 'Sumar a mi equipo'}</small></span></button>`;

export class Tienda {
  constructor(iconos) {
    this.iconos = iconos;
    this.tema = 'torres';
    this.elegido = 'flechas';
    $('tienda').addEventListener('click', (e) => {
      const { tema, articulo: id, hacer } = e.target.closest('button')?.dataset ?? {};
      if (tema) this.abrirTema(tema);
      else if (hacer === 'antes' || hacer === 'despues') { this.aviso = mover(this.elegido, hacer === 'antes' ? -1 : 1) ?? ''; sonar(this.aviso ? 'error' : 'equipar'); }
      else if (id) { this.elegido = id; this.aviso = ''; }
      else if (hacer === 'templar') this.templar();
      else if (hacer === 'mutar') this.mutar();
      else if (hacer) this.hacer();
      else return;
      this.mostrar();
    });
  }

  /** Pasa a ese tema, con algo ya elegido: en Mi equipo, la torre del primer espacio. */
  abrirTema(tema) {
    this.tema = tema;
    this.elegido = (TEMAS[tema].propio && llevados(TEMAS[tema].clases[0])[0]) || todos(TEMAS[tema].clases[0])[0];
    this.aviso = '';
  }

  hacer() {
    const id = this.elegido;
    const compra = !tiene(id);
    const motivo = compra ? comprar(id) : alternar(id);
    sonar(motivo ? 'error' : compra ? 'comprar' : 'equipar');
    this.aviso = motivo ?? (compra ? (equipado(id) ? 'Es tuyo, y ya lo llevás puesto.' : 'Es tuyo. Para llevarlo, sacá otro de su clase.') : '');
  }

  templar() {
    const id = this.elegido;
    const motivo = templar(id);
    sonar(motivo ? 'error' : 'mutar');
    const n = nivelDe(id);
    this.aviso = motivo ?? (MUTACIONES[id] && n === MUTACIONES[id].length ? `Ahora es ${nombreTorre(id, n)}.` : `Listo: ${pasosDe(id)[n - 1][0]}.`);
  }

  mutar() {
    const motivo = mutar(this.elegido);
    sonar(motivo ? 'error' : 'mutar');
    this.aviso = motivo ?? `Mutó: ${mutacionDe(this.elegido).nombre}.`;
  }

  mostrar() {
    const { clases, texto, propio } = TEMAS[this.tema];
    document.querySelector('#tienda header h2').textContent = propio ? 'Mi equipo' : 'Tienda';
    document.querySelector('#tienda header p').textContent = propio ? 'Lo tuyo: qué va a cada partida y en qué orden.' : 'Lo que comprás queda para siempre. Las brasas se ganan jugando.';
    $('tienda-brasas').textContent = perfil.brasas;
    $('tienda-piedras').textContent = perfil.meteoros;
    // Dos cosas distintas en la misma columna: lo que ya es tuyo, y el puesto donde se compra. Cada una con su título.
    const titulo = (k) => (k === 'mio' ? '<h4 class="suyo">Lo que llevás</h4>' : k === 'torres' ? '<h4>Comprar en la tienda</h4>' : '');
    $('tienda-temas').innerHTML = Object.entries(TEMAS).map(([k, t]) => {
      const ids = t.clases.flatMap(todos);
      // Mi equipo tiene su botón propio: elegido es grande y muestra las torres que se llevan, en su orden; en otra pestaña se achica como los demás.
      const muestra = t.propio ? `<span class="muestra">${Array.from({ length: CUPOS.torre }, (_, i) => `<span>${llevados('torre')[i] ? this.dibujo(llevados('torre')[i]) : ''}</span>`).join('')}<em>Tocá una para moverla, sacarla o mutarla</em></span>` : '';
      return `${titulo(k)}<button data-tema="${k}" class="${k === this.tema ? 'activo' : ''}${t.propio ? ' propio' : ''}">${simbolo(t.icono)}<b>${t.nombre}</b><small>${t.propio ? `Llevás ${ids.filter(equipado).length}` : k === 'heroe' ? `${ids.reduce((s, id) => s + nivelDe(id), 0)} de ${ids.length * 5} grados` : `${ids.filter(tiene).length} de ${ids.length}`}</small>${muestra}</button>`;
    }).join('');
    $('tienda-cupos').className = propio ? 'formacion' : ''; // en Mi equipo esta es la zona que manda: va grande, clase por clase
    // En Mi equipo no va el párrafo: la zona entera es la formación, y las torres arriba, grandes y con nombre, y lo demás abajo; el número y el candado de cada lugar dicen cuáles arrancan abiertos. La explicación larga queda al pasar el mouse.
    const abre = (c) => (c !== 'torre' ? '' : abiertosEn(this.partida, c) < CUPOS[c] ? '<em>Los lugares con candado se abren de a uno, avivando el Núcleo</em>' : this.partida ? '<em>En tu partida ya abriste todos</em>' : '');
    $('tienda-cupos').innerHTML = clases.filter((c) => CUPOS[c]).map((c) => `<div class="${c}" style="--n: ${CUPOS[c]}"${propio ? ` title="${texto}"` : ''}><span>${NOMBRES[c]}${propio ? `<small>${llevados(c).length} de ${CUPOS[c]}</small>${abre(c)}` : ''}</span>${this.cupos(c)}</div>`).join('') + (texto && !propio ? `<p class="tip"><b>Tip</b>${texto}</p>` : '');
    $('tienda-estante').className = clases.includes('torre') ? 'chico torres' : clases.includes('reliquia') ? 'chico' : '';
    const grupos = propio ? clases.map((c) => [NOMBRES[c], '', todos(c).filter(tiene)]).filter(([, , ids]) => ids.length) : clases.includes('torre') ? OFICIOS.map(([nombre, para, ids]) => [nombre, para, [...ids].sort((p, q) => (articulo(p).precio ?? 0) - (articulo(q).precio ?? 0))]) : clases.map((c) => [clases.length > 1 ? NOMBRES[c] : '', '', todos(c)]);
    $('tienda-estante').innerHTML = grupos.map(([nombre, para, ids]) => `<section>${nombre ? `<h3>${nombre}<small>${propio ? `Llevás ${ids.filter(equipado).length} de ${ids.length}` : `${para ? `${para}. ` : ''}Tenés ${ids.filter(tiene).length} de ${ids.length}`}</small></h3>` : ''}<div class="rejilla">${ids.map((id) => this.tarjeta(id)).join('')}</div></section>`).join('');
    $('tienda-detalle-grande').innerHTML = this.detalle(this.elegido);
  }

  /** Un casillero por cupo: con el dibujo de lo que lleva, o vacío. */
  cupos(clase) {
    const van = llevados(clase);
    // Los lugares van numerados, y el candado marca los que arrancan cerrados en la aventura: es del lugar, esté lo que esté.
    const abiertos = abiertosEn(this.partida, clase);
    const espacio = (i) => (abiertos ? `<u class="${i < abiertos ? 'abierto' : 'cerrado'}">${i + 1}</u>` : '');
    return Array.from({ length: CUPOS[clase] }, (_, i) => (van[i] ? `<button data-articulo="${van[i]}" class="${van[i] === this.elegido ? 'elegido' : ''}" aria-label="${articulo(van[i]).nombre}">${this.dibujo(van[i])}<b>${articulo(van[i]).nombre}</b>${this.uso(van[i])}${espacio(i)}</button>` : `<i>${espacio(i)}</i>`)).join('');
  }

  dibujo(id, grande = false) {
    const { clase } = articulo(id);
    if (clase === 'traje') return grande ? laminaHeroe({ nivel: 12, piezas: SIN_PIEZAS, traje: id }) : `<i class="dibujo ${this.iconos.heroe({ nivel: 12, piezas: SIN_PIEZAS, traje: id })}"></i>`;
    if (clase === 'pelaje') return `<i class="dibujo ${this.iconos.zorro(id)}"></i>`;
    if (OBJETOS[id]) return `<span class="objeto">${OBJETOS[id]}</span>`;
    return `<i class="dibujo ${this.iconos.construccion(id, { nivel: grande ? 7 : clase === 'torre' ? 3 : 1, mut: perfil.mutaciones[id] })}"></i>`;
  }

  /** Lo que sale construirla en la partida, en recursos: va en cada tarjeta, para comparar sin abrirlas una por una. */
  uso(id) {
    const { costo } = articulo(id);
    return costo ? `<span class="uso" title="Lo que sale construirla en la partida">${Object.entries(costo).map(([r, n]) => `<span><i class="punto ${r}"></i>${n}</span>`).join('')}</span>` : '';
  }

  tarjeta(id) {
    const { nombre, precio } = articulo(id);
    const clase = sinBomba(id) ? 'cara' : !tiene(id) ? (perfil.brasas < precio ? 'cara' : 'venta') : equipado(id) ? 'puesta' : 'guardada';
    // En Mi equipo todo lo que se ve es propio: decirlo en cada tarjeta sobra. Solo se marca lo que va equipado.
    const propio = TEMAS[this.tema].propio;
    const pie = { cara: sinBomba(id) ? 'Sin aprender' : `<em>${precio}</em>`, venta: `<em>${precio}</em>`, puesta: propio ? 'Equipado' : 'Lo llevás', guardada: propio ? '' : LEGADO[id] ? 'Sin empezar' : 'Es tuyo' }[clase];
    const pareja = id !== this.elegido && parejasDe(this.elegido).some((p) => p.otra === id);
    return `<button class="articulo ${clase}${id === this.elegido ? ' elegido' : ''}${pareja ? ' pareja' : ''}" data-articulo="${id}">${pareja ? '<u>Su pareja</u>' : ''}${this.dibujo(id)}<b>${nombre}</b><small>${pie}</small>${clase !== 'cara' && clase !== 'venta' && pasosDe(id) ? gemas(id) : ''}${this.uso(id)}</button>`;
  }

  /** El próximo grado, con su precio en brasas. */
  grado(id) {
    const n = nivelDe(id);
    const precio = precioGrado(id);
    if (precio === null) return `<div class="mutacion">${gemas(id)}<b>Al máximo</b></div>`;
    const [nombre, hace] = pasosDe(id)[n];
    const cuesta = `<span class="cuesta"><i class="brasa"></i>${precio}</span>`;
    const falta = precio - perfil.brasas;
    const boton = !tiene(id) ? '' : sinBomba(id) ? '<button disabled>Se aprende jugando: con la primera pieza rara</button>' : falta > 0 ? `<button disabled>Te faltan ${falta} brasas</button>` : '<button data-hacer="templar">Templar</button>';
    return `<div class="mutacion">${gemas(id)}<b>${nombre}</b><small>${hace}</small>${cuesta}${boton}</div>`;
  }

  /** Su mutación: qué hace con el grado que tiene, qué gana con el próximo, y el botón para pagarla. */
  mutacion(id) {
    const { nombre, piedras } = mutacionDe(id);
    const n = nivelDe(id);
    const suya = perfil.pasivas.includes(id);
    const [ahora, sigue] = [textoRareza(id, Math.max(1, n)), n && n < 5 ? textoRareza(id, n + 1) : ''];
    const crece = sigue && sigue !== ahora ? `<small class="sigue">Con el próximo grado: ${sigue[0].toLowerCase()}${sigue.slice(1)}.</small>` : '';
    const boton = suya ? '' : `<span class="cuesta"><i class="piedra"></i>${piedras}</span>${!tiene(id) ? '' : faltaParaMutar(id) ? `<button disabled>${faltaParaMutar(id)}</button>` : '<button data-hacer="mutar">Mutar</button>'}`;
    return `<div class="mutacion pasiva${suya ? ' suya' : ''}"><em>${suya ? 'Mutación despierta' : 'Mutación'}</em><b>${nombre}</b><small>${ahora}.</small>${crece}${boton}</div>`;
  }

  /** Con qué otra torre hace pareja, y si ya la tiene. Tocarla lleva a ella. */
  parejas(id) {
    return parejasDe(id).map(({ otra, combinacion: c }) => {
      const estado = equipado(otra) ? 'La llevás' : tiene(otra) ? 'Es tuya: te falta llevarla' : `Se compra por ${articulo(otra).precio}`;
      return `<button class="pareja-de" data-articulo="${otra}">${this.dibujo(otra)}<span><b>Pareja: ${articulo(otra).nombre}</b><em>${c.nombre}. ${estado}.</em><small>${c.texto}</small></span></button>`;
    }).join('');
  }

  detalle(id) {
    const a = articulo(id);
    const { clase, nombre, texto, precio } = a;
    const falta = precio - perfil.brasas;
    const datos = CONSTRUCCIONES[id] ? DATOS.filter(([k]) => a[k]).slice(0, 4).map(([k, n]) => `<div><b>${a[k]}</b>${n}</div>`).join('') : '';
    const costo = a.costo ? `<p class="costo">Construirla cuesta ${Object.entries(a.costo).map(([r, n]) => `${n} ${r}`).join(', ')}</p>` : '';
    const solo = (a.soloEn ?? a.solo) === 'expansion' ? '<p class="costo">Solo para Expansión</p>' : '';
    const boton = !tiene(id) ? (falta > 0 ? `<button disabled>Te faltan ${falta} brasas</button>` : `<button data-hacer="1" class="comprar">Comprar por ${precio}</button>`)
      : esFijo(id) ? '<button disabled>Va siempre con vos</button>' : botonLlevar(equipado(id));
    // Todo lo que se lleva se puede acomodar: en ese orden sale en la partida. En las torres el lugar es además su espacio, el que decide cuándo se abre.
    const lugar = llevados(clase).indexOf(id);
    const abiertos = abiertosEn(this.partida, clase);
    const cual = `Lugar ${lugar + 1}${!abiertos ? '' : lugar < abiertos ? (this.partida ? ': abierto' : ': arranca abierto') : ': con candado'}`;
    // Lo que pide hierro en un lugar abierto se puede construir, pero al empezar no hay hierro: se avisa, no se impide.
    const ojo = !this.partida && abiertos && lugar >= 0 && lugar < abiertos && a.costo?.hierro ? '<p class="costo">Ojo: pide hierro, y al empezar no hay. Vas a necesitar una mina de hierro antes de construirla.</p>' : '';
    const orden = CONSTRUCCIONES[id] && lugar >= 0 && llevados(clase).length > 1 ? `<div class="orden"><button data-hacer="antes"${lugar === 0 ? ' disabled' : ''}>◀ Antes</button><b>${cual}</b><button data-hacer="despues"${lugar === llevados(clase).length - 1 ? ' disabled' : ''}>Después ▶</button></div>` : '';
    return `<div class="vidriera">${this.dibujo(id, true)}</div><small>${NOMBRES[clase]}</small><h3>${MUTACIONES[id] ? nombreTorre(id, perfil.mutaciones[id]) : nombre}</h3><p>${texto}</p>${datos && `<div class="datos">${datos}</div>`}${LEGADO[id] ? this.grado(id) + this.mutacion(id) : mutacionDe(id) ? this.mutacion(id) + this.grado(id) : ''}${costo}${solo}${orden}${ojo}${clase === 'torre' ? this.parejas(id) : ''}${LEGADO[id] ? '' : boton}<p id="tienda-aviso" role="status">${this.aviso ?? ''}</p>`;
  }
}
