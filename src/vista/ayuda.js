// "Cómo se juega": El mundo es un cuento por capítulos; las otras pestañas, tarjetas grandes con su dibujo animado; y los controles, que se pueden cambiar.
import { HEROE } from '../datos.js';
import { RECUERDOS } from '../datos-historia.js';
import { ACCIONES, cambiada, cambiarTecla, FIJAS, GRUPOS, nombreTecla, restaurarTeclas, teclaDe } from './controles.js';
import { CRIATURAS } from './criaturas.js';
import { DIBUJOS } from './ayuda-dibujos.js';
import { ESCENAS, escenaRecuerdo } from './ayuda-escenas.js';
import { laminaHeroe } from './lamina-heroe.js';
import { laminaPieza } from './laminas.js';
import { perfil } from './perfil.js';

const $ = (id) => document.getElementById(id);
const SIN_PIEZAS = Object.fromEntries(Object.keys(HEROE.piezas).map((r) => [r, null]));

// "El mundo" es un cuento, de a un capítulo: su dibujo chico (para la lista de abajo), el título, lo que pasó y qué quiere decir eso en el juego.
// El dibujo grande de cada capítulo es su escena animada, de ayuda-escenas.js.
const CUENTO = [
  [{ svg: 'sol' }, 'El día que el sol se apagó', 'Fue una tarde cualquiera. El sol no se puso: se apagó, como una brasa a la que nadie sopla. Todos esperaron que volviera a la mañana. No volvió. La noche que cayó no terminó nunca más.', 'El mundo entero empieza a oscuras. Lo único que se ve es lo que alumbra tu luz.'],
  [{ obra: 'hoguera' }, 'Las grandes hogueras', 'Sin sol, la gente se juntó alrededor de las grandes hogueras del mundo viejo. Las cuidaron por turnos, mientras hubo quién. Después también se apagaron, una por una, y con cada una se perdió una región. Nadie cuenta bien por qué.', 'Tu misión es encontrarlas y volver a encenderlas. Cada una que arde te da un premio y te acerca al final.'],
  [{ svg: 'ojos' }, 'Lo que vive en lo oscuro', 'Donde ya no llegaba ninguna luz despertaron cosas que antes no se animaban a salir. No hablan y no se cansan. Se quedan en el borde de la tiniebla, mirando, y cada tanto alguna se arrima.', 'De la oscuridad se cuelan monstruos todo el tiempo. Y cuando encendés una zona nueva, despertás a todo lo que dormía ahí.'],
  [{ obra: 'nucleo' }, 'La última brasa', 'De todo aquel fuego quedó una sola brasa encendida. La llaman el Núcleo. Alguien tiene que cuidarla, porque si se apaga no queda nada que encender. Ese alguien sos vos.', 'Alrededor del Núcleo armás tu base, y solo se construye donde hay luz: los faroles la llevan más lejos. Si el Núcleo cae, perdés.'],
  [{ heroe: 1 }, 'El que quedó atado', 'Cuentan que, unos días antes, llegó un zorro de fuego con una carta en la boca. Quien la leyó salió esa misma noche, sin decir adónde iba. Lo atraparon y lo dejaron atado lejos, donde no llega ninguna hoguera, con guardias que no duermen. Dicen que sigue vivo.', 'Llevá tu luz hasta él y vencé a sus guardias. Desde ese momento lo manejás vos, y con cada hoguera aprende un poder.'],
  [{ svg: 'portal' }, 'Volver a encender', 'Si todas las hogueras vuelven a arder, la oscuridad ya no tiene dónde sostenerse y se abre un camino hacia el lugar donde estaba el sol. Nadie volvió de ahí para contar cómo es. Todavía.', 'Las misiones te llevan de a una, cada una con su símbolo de luz, que se ve en lo oscuro, en el mapa y en el borde de la pantalla.'],
];
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
/** Lo que todos cuentan y, después, lo que recordó cada uno de los que ya venciste. */
const capitulos = () => [...CUENTO, ...RECUERDOS.filter((r) => perfil.recuerdos.includes(r.de)).map((r) => [{ recuerdo: r.de, ...(CRIATURAS[r.de] ? { criatura: r.de } : { svg: r.de }) }, r.titulo, r.relato, r.queda])];

// Las otras pestañas: tarjetas grandes. Ningún dibujo muestra al héroe, a su equipo ni a las torres ya crecidos: eso se descubre jugando.
// El dibujo es una construcción (tipo y nivel), una pieza de equipo, el héroe, el zorro o uno de los de ayuda-dibujos.js.
const TEMAS = {
  mundo: ['El mundo', []],
  base: ['Tu base', [
    [{ obra: 'mina', nivel: 3 }, 'Minas', 'Van sobre árboles, rocas, hierro o cristales, y no se agotan. Lo que tiene tope es cuánto guardás: sube con cada hoguera.'],
    [{ obra: 'flechas', nivel: 6 }, 'Torres', 'Pelean solas. Llevás hasta seis: empezás con dos y las demás tienen candado. Todo tarda en construirse, de 1 a 10 segundos: cuanto más caro, más tarda.'],
    [{ obra: 'cuartel', nivel: 3 }, 'Guerreros', 'El Cuartel saca guerreros que traban a lo que entra en su zona, mientras tus torres disparan. Tocalo para decirles dónde pararse.'],
    [{ obra: 'puerta' }, 'Murallas y puertas', 'Ni el héroe ni tus guerreros atraviesan una muralla: dejales puertas. Los monstruos no pasan por ellas.'],
    [{ obra: 'muro' }, 'Laberintos', 'Los monstruos van a la luz y no rompen nada más si les queda un camino, por largo que sea. Si los encerrás, rompen lo que les corta el paso. Lo que queda a oscuras también lo rompen. Se puede apagar al crear la partida.'],
    [{ svg: 'llave' }, 'Reparar y vender', 'Con la R se arregla todo lo dañado, si te alcanzan los recursos. Con la X vendés: una torre que casi no disparó o un muro sin golpes te devuelven todo lo que pagaste.'],
    [{ svg: 'meteoro' }, 'Meteoritos', 'Caen cada tanto y traen regalos. Tocalos cuando estén en tu luz: además, cada uno deja una piedra de meteoro.'],
  ]],
  heroe: ['El héroe', [
    [{ heroe: 1 }, 'Está atado', 'Empieza preso en la oscuridad, lejos. Llevá tu luz hasta él y vencé a sus guardias. Desde ahí lo manejás vos.'],
    [{ svg: 'ki' }, 'El ki', 'Es su fuerza y su luz. En la oscuridad lo pierde y camina más lento; en la luz de tu base lo recupera.'],
    [{ pieza: { ranura: 'arma', grado: 2 } }, 'Equipo', 'Lo sueltan los enemigos que él lastima. Cada pieza tiene un nivel (de madera a celestial: cuánto suma), un color de magia (de cero a tres habilidades) y un tipo. La flecha verde marca la que le conviene.'],
    [{ svg: 'poder' }, 'Poderes', 'Con cada hoguera se le ofrecen cinco poderes y elige uno solo. Cada uno se puede resetear por separado, pagando cristal. Llega a tener cinco, y los últimos son los más fuertes.'],
    [{ zorro: true }, 'Ascua y las alas', 'Su guardiana lo sigue sola y le da fuerza cuando va perdiendo. Con la segunda hoguera caen unas alas: con ellas puede volar.'],
    [{ svg: 'portal' }, 'El portal', 'Al encender todo se abre un portal. Al cruzarlo podés ver con sus ojos y viajar entre tus luces. Del otro lado está la respuesta: qué pasó con el sol.'],
  ]],
  crecer: ['Crecer', [
    [{ obra: 'flechas', nivel: 3 }, 'Niveles y caminos', 'Todo lo construido sube de nivel con el uso. En el nivel 3 elige uno de dos caminos, para siempre. Miralos antes de decidir.'],
    [{ svg: 'candado' }, 'Avivar el Núcleo', 'Junta fuerza con el tiempo y a medida que avanzás. Al avivarlo elegís un regalo, pero la oscuridad lo siente: a los 10 segundos ataca una horda por todos lados.'],
    [{ svg: 'llave' }, 'La Forja', 'Está en la ventana del héroe y se abre cuando se pone su primera pieza de nivel 8. Con los materiales que te sobran hace la pieza que elijas, de mejor nivel con cada hoguera encendida.'],
    [{ pieza: { ranura: 'arma', grado: 7 } }, 'Fusión', 'Solo en Brutal, en la ventana del héroe. Dos piezas del mismo tipo y la misma magia hacen una más fuerte, hasta +5. Cada nivel suma algo distinto. Se paga con madera y piedra.'],
    [{ svg: 'pareja' }, 'Parejas', 'Cada torre tiene su pareja: juntas hacen algo más. En la Tienda, al tocar una torre se marca cuál es la suya.'],
    [{ svg: 'cristal' }, 'El árbol de Mejoras', 'Se paga con cristal y vale para toda la base. Tiene tres ramas: Luz, Recursos y Pelea.'],
    [{ svg: 'brasa' }, 'Brasas', 'Las ganás jugando, aunque pierdas. En la Tienda compran torres, reliquias, comienzos, ropa y lo del héroe, que quedan para siempre.'],
    [{ obra: 'flechas', nivel: 1, mut: 1 }, 'Mutaciones', 'Cada torre tiene cinco, que también quedan para siempre. Se pagan con piedras de meteoro y unas pocas brasas.'],
  ]],
  controles: ['Controles', []],
};

export class Ayuda {
  constructor(iconos) {
    this.iconos = iconos;
    this.tema = 'mundo';
    this.pagina = 0; // el capítulo del cuento que se está leyendo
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
  tocar({ ayuda, cambiar, restaurar, pagina }) {
    if (ayuda) this.tema = ayuda;
    else if (pagina !== undefined) this.pagina = Math.max(0, Math.min(capitulos().length - 1, Number(pagina)));
    else if (cambiar) this.cambiando = this.cambiando === cambiar ? null : cambiar;
    else if (restaurar) restaurarTeclas();
    this.aviso = '';
    this.mostrar();
  }

  mostrar() {
    if (this.tema !== 'controles') this.cambiando = null;
    $('ayuda-temas').innerHTML = Object.entries(TEMAS).filter(([k]) => k !== 'episodio2' || perfil.gano).map(([k, [nombre]]) => `<button data-ayuda="${k}" class="${k === this.tema ? 'activo' : ''}">${nombre}</button>`).join('');
    $('ayuda-cuerpo').className = { controles: 'controles', mundo: 'cuento' }[this.tema] ?? 'tarjetas';
    $('ayuda-cuerpo').innerHTML = this.tema === 'controles' ? this.controles() : this.tema === 'mundo' ? this.cuento()
      : TEMAS[this.tema][1].map(([que, titulo, texto], i) => `<article style="--i: ${i}"><div class="dibujo-ayuda">${this.dibujo(que)}</div><h3>${titulo}</h3><p>${texto}</p></article>`).join('');
    // A quien pidió menos movimiento, la escena del cuento se le muestra quieta, en su mejor momento.
    const escena = $('ayuda-cuerpo').querySelector('.escena');
    if (escena && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      escena.pauseAnimations();
      escena.setCurrentTime(Number(escena.dataset.foto));
    }
  }

  /** Un capítulo del cuento, en grande, y abajo todos, para ir a cualquiera. */
  cuento() {
    const todos = capitulos();
    const [{ criatura, recuerdo }, titulo, relato, enJuego] = todos[this.pagina];
    const ultimo = this.pagina === todos.length - 1;
    const lamina = recuerdo ? escenaRecuerdo(recuerdo, criatura && { anda: this.iconos.figura(criatura, 'paso'), golpe: this.iconos.figura(criatura, 'carga') }) : ESCENAS[this.pagina](laminaHeroe({ nivel: 1, piezas: SIN_PIEZAS }));
    return `<div class="lamina">${lamina}</div>
      <div class="relato"><small>Capítulo ${ROMANOS[this.pagina]} de ${ROMANOS[todos.length - 1]}</small><h3>${titulo}</h3><p>${relato}</p>
        <aside><b>${recuerdo ? 'Lo que se supo' : 'En el juego'}</b>${enJuego}</aside>${ultimo && !perfil.recuerdos.includes('ella') ? '<p class="sigue">El cuento sigue: quienes cuidaban las hogueras recuerdan su parte cuando los vencés.</p>' : ''}
        <div class="pasar"><button class="volver" data-pagina="${this.pagina - 1}" ${this.pagina ? '' : 'disabled'}>Antes</button><button class="volver seguir" data-pagina="${ultimo ? 0 : this.pagina + 1}">${ultimo ? 'Leer de nuevo' : 'Seguir'}</button></div></div>
      <nav class="capitulos${todos.length > CUENTO.length ? ' muchos' : ''}">${todos.map(([dibujo, nombre], i) => `<button data-pagina="${i}" title="${nombre}" class="${i === this.pagina ? 'activo' : ''}${i < this.pagina ? ' leido' : ''}"><i>${this.dibujo(dibujo)}</i><b>${ROMANOS[i]}</b><span>${nombre}</span></button>`).join('')}</nav>`;
  }

  dibujo({ obra, nivel = 1, mut, pieza, heroe, zorro, svg, criatura }) {
    if (criatura) return `<i class="dibujo ${this.iconos.criatura(criatura)}"></i>`;
    if (svg) return DIBUJOS[svg]();
    if (obra) return `<i class="dibujo ${this.iconos.construccion(obra, { nivel, mut, recurso: 'madera' })}"></i>`;
    if (pieza) return laminaPieza(pieza);
    if (heroe) return laminaHeroe({ nivel: heroe, piezas: SIN_PIEZAS });
    return `<i class="dibujo ${this.iconos.zorro('fuego')}"></i>`;
  }

  /** La lista de teclas: tocando una se la cambia por la próxima que se apriete. */
  controles() {
    const grupo = (g) => `<section><h3>${GRUPOS[g]}</h3>${Object.entries(ACCIONES).filter(([, [, , suyo]]) => suyo === g).map(([accion, [nombre]]) =>
      `<button data-cambiar="${accion}" class="${this.cambiando === accion ? 'esperando' : ''}${cambiada(accion) ? ' cambiada' : ''}"><span>${nombre}</span><kbd>${this.cambiando === accion ? 'Apretá una tecla…' : nombreTecla(teclaDe(accion))}</kbd></button>`).join('')}</section>`;
    const fijas = `<section><h3>Fijas</h3>${FIJAS.map(([tecla, nombre]) => `<div><span>${nombre}</span><kbd>${tecla}</kbd></div>`).join('')}
      <div><span>Construir, elegir y juntar</span><kbd>Clic</kbd></div><div><span>Con los ojos del héroe: pegar y tirar un poder</span><kbd>Clic y clic derecho</kbd></div></section>`;
    return `<p class="explica">Tocá una acción y después la tecla que querés usar. Si esa tecla ya era de otra, se cambian entre sí. Con Esc se cancela. ${this.aviso ? `<b>${this.aviso}.</b>` : ''}</p>
      <div class="grupos">${Object.keys(GRUPOS).map(grupo).join('')}${fijas}</div><button class="volver" data-restaurar="1">Volver a las teclas de siempre</button>`;
  }
}
