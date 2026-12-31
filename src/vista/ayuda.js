// "Cómo se juega": El mundo es un cuento por capítulos; las otras pestañas, tarjetas grandes con su escena animada; y los controles, que se pueden cambiar.
import { HEROE } from '../datos.js';
import { RECUERDOS } from '../datos-historia.js';
import { ACCIONES, cambiada, cambiarTecla, conTeclas, FIJAS, GRUPOS, nombreTecla, restaurarTeclas, teclaDe } from './controles.js';
import { CRIATURAS } from './criaturas.js';
import { Cine } from './ayuda-cine.js';
import { DIBUJOS } from './ayuda-dibujos.js';
import { pintarTarjeta } from './ayuda-tarjetas.js';
import { laminaHeroe } from './lamina-heroe.js';
import { perfil, reglaAbierta } from './perfil.js';
import { PIEZAS } from './pistas.js';
import { TEMAS as MUSICAS } from './temas.js';
import { TACTIL } from './tactil.js';
import { Fotos } from './tutorial.js';

// En el teléfono no hay teclas que cambiar: lo que hace cada dedo.
const GESTOS = {
  'El mapa': [['Recorrerlo', 'Arrastrar'], ['Acercar y alejar', 'Dos dedos'], ['Ir a otra parte', 'Tocar el mapita']],
  'Tu base': [['Construir', 'Tocar el botón y después el lugar'], ['Ver o mejorar algo construido', 'Tocarlo'], ['Mandar a unos guerreros', 'Tocar a uno y después el lugar']],
  'El héroe': [['Caminar', 'La palanca'], ['Tirar un poder', 'Tocar su botón'], ['Con sus ojos, mirar', 'Arrastrar'], ['Con sus ojos, pelear', 'Pegar y Poder']],
};

const $ = (id) => document.getElementById(id);
const SIN_PIEZAS = Object.fromEntries(Object.keys(HEROE.piezas).map((r) => [r, null]));

// "El mundo" es un cuento, de a un capítulo: su dibujo chico (para la lista de abajo), el título, lo que pasó (un párrafo por renglón) y qué quiere decir eso en el juego.
// El dibujo grande de cada capítulo es su cine (ayuda-cine.js): una pintura que la cámara recorre, con lo que tiene vivo moviéndose.
const CUENTO = [
  [{ svg: 'sol' }, 'El día que el sol se apagó', [
    'Fue una tarde cualquiera, de las que nadie se acuerda. Había ropa tendida y chicos en la calle. El sol no se puso: se apagó ahí arriba, en medio del cielo, como una brasa a la que nadie sopla. Primero titiló, después quedó rojo, y al final fue un disco negro con el borde todavía caliente.',
    'Nadie gritó. Se quedaron mirando para arriba, esperando que alguien lo volviera a prender. Esa noche se durmieron tarde, convencidos de que a la mañana iba a estar. No volvió. Empezó a hacer frío, las cosechas quedaron a medio crecer, y la noche que cayó no terminó nunca más.',
    'Del sol quedó eso que todavía se ve: un círculo oscuro y agrietado, que no alumbra y no se va.',
  ], 'El mundo entero empieza a oscuras. Lo único que se ve es lo que alumbra tu luz.'],
  [{ obra: 'hoguera' }, 'Las grandes hogueras', [
    'Sin sol, la gente dejó los campos y se juntó alrededor de las grandes hogueras del mundo viejo. Había una por región, tan antiguas que nadie recordaba quién las había encendido. Mientras ardían se podía vivir cerca: había calor, se veían las caras, y lo que andaba en lo oscuro no se arrimaba.',
    'Las cuidaron por turnos, de día y de noche, aunque ya no hubiera día. Cada hoguera tenía su guardián, y cada guardián, su lista de relevos. Duró lo que duró la gente dispuesta a quedarse despierta.',
    'Después también se apagaron, una por una, y con cada una se perdió una región entera: los caminos, las casas, los que no llegaron a irse. Nadie cuenta bien por qué. Los que lo saben no están para decirlo.',
  ], 'Tu misión es encontrarlas y volver a encenderlas. Cada una que arde te da un premio y te acerca al final.'],
  [{ svg: 'ojos' }, 'Lo que vive en lo oscuro', [
    'Donde ya no llegaba ninguna luz despertaron cosas que antes no se animaban a salir. Al principio eran solo ojos, lejos, entre los árboles. Después empezaron a oírse pasos alrededor de las casas, siempre del lado de afuera de la luz.',
    'No hablan y no se cansan. Se quedan en el borde de la tiniebla, mirando, y cada tanto alguna se arrima. La luz les duele, y sin embargo vienen a ella.',
    'Los viejos dicen que no la quieren apagar: que la miran como se mira una casa donde uno vivió. Nadie se quedó a comprobarlo.',
  ], 'De la oscuridad se cuelan monstruos todo el tiempo. Y cuando encendés una zona nueva, despertás a todo lo que dormía ahí.'],
  [{ obra: 'nucleo' }, 'La última brasa', [
    'De todo aquel fuego quedó una sola brasa encendida, sobre un altar de piedra, entre ruinas. La llaman el Núcleo. No da mucha luz: apenas un círculo donde se puede estar de pie sin que nada te toque.',
    'Alguien tiene que cuidarla, porque si se apaga no queda con qué encender lo demás. Hay que levantarle muros, ponerle faroles alrededor para que su luz llegue un poco más lejos, y quedarse despierto.',
    'Ese alguien sos vos. Nadie te eligió: eras quien estaba cerca cuando hizo falta.',
  ], 'Alrededor del Núcleo armás tu base, y solo se construye donde hay luz: los faroles la llevan más lejos. Si el Núcleo cae, perdés.'],
  [{ heroe: 1 }, 'El que quedó atado', [
    'Cuentan que, unos días antes de que el sol se apagara, llegó un zorro de fuego con una carta en la boca. No se la dejó a cualquiera: anduvo de puerta en puerta hasta dar con alguien que supiera leer y que no tuviera miedo.',
    'Quien la leyó no le contó a nadie lo que decía. Juntó sus cosas, dejó la casa abierta y salió esa misma noche, sin decir adónde iba. El zorro fue detrás.',
    'No llegó. Lo atraparon a mitad de camino y lo dejaron atado lejos, donde no alcanza ninguna hoguera, con guardias que no duermen. Dicen que sigue vivo. Y que el zorro lo sigue esperando, encendido en medio de lo negro.',
  ], 'Llevá tu luz hasta él y vencé a sus guardias. Desde ese momento lo manejás vos, y con cada hoguera aprende un poder.'],
  [{ svg: 'portal' }, 'Volver a encender', [
    'Las hogueras no están rotas: están apagadas. Si alguien llega hasta ellas con fuego, vuelven a arder, y con cada una vuelve una región. Se ve el camino, se ven las casas, y lo que vivía ahí en lo oscuro tiene que irse a otra parte, o pelear.',
    'Dicen que si todas vuelven a arder, la oscuridad ya no tiene dónde sostenerse, y se abre un camino hacia el lugar donde estaba el sol.',
    'Nadie volvió de ahí para contar cómo es. Todavía.',
  ], 'Las misiones te llevan de a una, cada una con su símbolo de luz, que se ve en lo oscuro, en el mapa y en el borde de la pantalla.'],
];
const enlace = (a, dice) => `<a href="${a}" target="_blank" rel="noopener">${dice}</a>`;
/** La licencia de la música pide nombrar al autor, el título de cada pieza, la licencia, y avisar que se recortaron. */
const creditos = () => `<h3>Música</h3><p>De Kevin MacLeod (${enlace('https://incompetech.com', 'incompetech.com')}), con licencia ${enlace('https://creativecommons.org/licenses/by/4.0/deed.es', 'Creative Commons Atribución 4.0')}. Algunas piezas están recortadas.</p>
  <ul>${Object.entries(PIEZAS).map(([cual, titulo]) => `<li><b>${titulo}</b><span>${MUSICAS[cual].cuando}</span></li>`).join('')}</ul>
  <h3>Naturaleza</h3><p>El viento, el bosque, el agua, el fuego, los truenos y los animales son grabaciones del Servicio de Parques Nacionales de Estados Unidos (${enlace('https://www.nps.gov/subjects/sound/gallery.htm', 'nps.gov')}), de dominio público.</p>
  <h3>Golpes, pasos y hierros</h3><p>De Kenney (${enlace('https://kenney.nl', 'kenney.nl')}), de uso libre.</p>`;

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
/** Lo que todos cuentan y, después, lo que recordó cada uno de los que ya venciste. */
const capitulos = () => [...CUENTO, ...RECUERDOS.filter((r) => perfil.recuerdos.includes(r.de)).map((r) => [{ recuerdo: r.de, ...(CRIATURAS[r.de] ? { criatura: r.de } : { svg: r.de }) }, r.titulo, [r.relato, r.mas], r.queda])];

// Las otras pestañas: tarjetas grandes, cada una con su escena animada (ayuda-tarjetas.js), su título y lo que hay que saber.
const TEMAS = {
  mundo: ['El mundo', []],
  base: ['Tu base', [
    ['minas', 'Minas', 'Tocá un bosque, una cantera o una veta y la mina se pone sola al costado; o elegí vos la casilla, pegada. Una sola lo trabaja entero, y el que ya se trabaja cambia de color. Los comunes no se agotan; los ricos rinden 4 veces más, pero se acaban. Por adentro no se pasa. Lo que tiene tope es cuánto guardás: sube con cada hoguera.'],
    ['torres', 'Torres', 'Pelean solas. Llevás hasta seis: empezás con dos y las demás tienen candado. Todo tarda en construirse, de 1 a 10 segundos: cuanto más caro, más tarda.'],
    ['guerreros', 'Guerreros', 'El Cuartel saca guerreros que traban a lo que entra en su zona, mientras tus torres disparan. Tocá a cualquiera de ellos y después el lugar donde querés que espere todo su equipo.'],
    ['puertas', 'Murallas y puertas', 'Ni el héroe ni tus guerreros atraviesan una muralla: dejales puertas. Los monstruos no pasan por ellas.'],
    ['laberinto', 'Laberintos', 'Los monstruos van a la luz y no rompen nada más si les queda un camino, por largo que sea. Si los encerrás, rompen lo que les corta el paso. Lo que queda a oscuras también lo rompen. Es una regla que se elige al empezar cada acto.'],
    ['reparar', 'Reparar y vender', 'Con {reparar} se arregla todo lo dañado, si te alcanzan los recursos. Con {vender} vendés y vuelve la mitad; una torre que casi no disparó o un muro sin golpes te devuelven todo lo que pagaste, y un muro roto, mucho menos.'],
    ['meteoro', 'Meteoritos', 'Caen cada tanto y traen regalos. Tocalos cuando estén en tu luz: además, cada uno deja una piedra de meteoro.'],
  ]],
  heroe: ['El héroe', [
    ['atado', 'Está atado', 'Empieza preso en la oscuridad, lejos. Llevá tu luz hasta él y vencé a sus guardias. Desde ahí lo manejás vos.'],
    ['ki', 'El ki', 'Es su fuerza y su luz. Cuanto menos tiene, más suave pega; sin ki solo puede moverse. En la oscuridad y con los poderes lo gasta; en la luz de tu base lo recupera.'],
    ['equipo', 'Equipo', 'Lo sueltan los enemigos que él lastima. Cada pieza tiene un nivel (de madera a celestial: cuánto suma), un color de magia (de cero a tres habilidades) y un tipo. La flecha verde marca la que le conviene.'],
    ['poderes', 'Poderes', 'Con cada hoguera se le ofrecen cinco poderes y elige uno solo. Cada uno se puede resetear por separado, pagando cristal. Llega a tener cinco, y los últimos son los más fuertes.'],
    ['ascua', 'Ascua y las alas', 'Su guardiana lo sigue sola y le da fuerza cuando va perdiendo. Con la segunda hoguera caen unas alas: con ellas puede volar.'],
    ['portal', 'El portal', 'Al encender todo se abre un portal. Al cruzarlo podés ver con sus ojos y viajar entre tus luces. Del otro lado está la respuesta: qué pasó con el sol.'],
  ]],
  crecer: ['Crecer', [
    ['niveles', 'Niveles y caminos', 'Todo lo construido sube de nivel con el uso. En el nivel 3 elige uno de dos caminos, para siempre. Miralos antes de decidir.'],
    ['avivar', 'Avivar el Núcleo', 'Junta fuerza con el tiempo y a medida que avanzás. Al avivarlo elegís un regalo, pero la oscuridad lo siente: a los 10 segundos ataca una horda por todos lados.'],
    ['forja', 'La Forja', 'Está en la ventana del héroe y se abre cuando se pone su primera pieza de nivel 8. Con los materiales que te sobran hace la pieza que elijas, de mejor nivel con cada hoguera encendida.'],
    ['fusion', 'Fusión', 'Solo en Brutal, en la ventana del héroe. Dos piezas del mismo tipo y la misma magia hacen una más fuerte, hasta +5. Cada nivel suma algo distinto. Se paga con madera y piedra.'],
    ['parejas', 'Parejas', 'Cada torre tiene su pareja: juntas hacen algo más. En Mi equipo, al tocar una torre se marca cuál es la suya.'],
    ['arbol', 'El árbol de Mejoras', 'Se paga con cristal y vale para toda la base. Tiene tres ramas: Luz, Recursos y Pelea.'],
    ['brasas', 'Brasas', 'Las ganás jugando, aunque pierdas. En Mi equipo compran torres, reliquias, comienzos, ropa y lo del héroe, que quedan para siempre.'],
    ['mutaciones', 'Mutaciones', 'Cada torre y cada muro muta una sola vez, para siempre, y gana algo que no tiene ningún otro: flechas de fuego, suelo hirviendo, muertos que explotan en luz. Se paga con muchas piedras de meteoro.'],
  ]],
  controles: ['Controles', []],
  creditos: ['Créditos', []],
};

export class Ayuda {
  constructor(iconos) {
    this.iconos = iconos;
    this.fotos = new Fotos(iconos.modelos); // las construcciones ya dibujadas, para las escenas de las tarjetas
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
    this.cine?.parar();
    // El recorrido guiado (tutorial.js) vive acá adentro, primero: en el menú no hay dos botones para lo mismo.
    $('ayuda-temas').innerHTML = '<button id="ver-tutorial" title="El recorrido guiado: la historia, moverse y lo primero que hay que hacer. Unos cinco minutos, con práctica.">Primeros pasos</button>' + Object.entries(TEMAS).filter(([k]) => k !== 'episodio2' || perfil.gano).map(([k, [nombre]]) => `<button data-ayuda="${k}" class="${k === this.tema ? 'activo' : ''}">${nombre}</button>`).join('');
    $('ayuda-cuerpo').className = { controles: 'controles', creditos: 'creditos', mundo: 'cuento' }[this.tema] ?? 'tarjetas';
    $('ayuda-cuerpo').innerHTML = this.tema === 'controles' ? this.controles() : this.tema === 'mundo' ? this.cuento() : this.tema === 'creditos' ? creditos()
      : TEMAS[this.tema][1].filter(([escena]) => escena !== 'laberinto' || reglaAbierta('laberintos')).map(([escena, titulo, texto], i) => `<article style="--i: ${i}"><div class="escenario"><canvas data-escena="${escena}"></canvas><b>${i + 1}</b></div><h3>${titulo}</h3><p>${conTeclas(texto)}</p></article>`).join('');
    this.animar();
    const lienzo = $('ayuda-cuerpo').querySelector('.lamina canvas');
    this.cine = lienzo && new Cine(lienzo, lienzo.dataset.cine);
  }

  /** Las escenas de las tarjetas, todas con un mismo reloj y cada una corrida un poco, para que no arranquen a la vez. */
  animar() {
    cancelAnimationFrame(this.pedido);
    const lienzos = [...$('ayuda-cuerpo').querySelectorAll('.escenario canvas')];
    if (!lienzos.length) return;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let [inicio, vuelta] = [null, 0];
    const cuadro = (ahora) => {
      if (!lienzos[0].isConnected || !lienzos[0].clientWidth) return; // se cerró la ayuda, o se cambió de pestaña
      if (!quieto) this.pedido = requestAnimationFrame(cuadro);
      inicio ??= ahora;
      // Se pintan salteadas, la mitad en cada cuadro: no se nota, y el menú queda liviano.
      vuelta++;
      lienzos.forEach((lienzo, i) => { if (quieto || vuelta < 3 || (i + vuelta) % 2) pintarTarjeta(lienzo, lienzo.dataset.escena, quieto ? null : (ahora - inicio) / 1000 + i * 1.7, this.fotos); });
    };
    this.pedido = requestAnimationFrame(cuadro);
  }

  /** Un capítulo del cuento, en grande, y abajo todos, para ir a cualquiera. */
  cuento() {
    const todos = capitulos();
    const [{ recuerdo }, titulo, relato, enJuego] = todos[this.pagina];
    const ultimo = this.pagina === todos.length - 1;
    return `<div class="lamina"><canvas data-cine="${recuerdo ?? this.pagina}"></canvas></div>
      <div class="relato"><small>Capítulo ${ROMANOS[this.pagina]} de ${ROMANOS[todos.length - 1]}</small><h3>${titulo}</h3>${relato.map((parrafo) => `<p>${parrafo}</p>`).join('')}
        <aside><b>${recuerdo ? 'Lo que se supo' : 'En el juego'}</b>${enJuego}</aside>${ultimo && !perfil.recuerdos.includes('ella') ? '<p class="sigue">El cuento sigue: quienes cuidaban las hogueras recuerdan su parte cuando los vencés.</p>' : ''}
        <div class="pasar"><button class="volver" data-pagina="${this.pagina - 1}" ${this.pagina ? '' : 'disabled'}>Antes</button><button class="volver seguir" data-pagina="${ultimo ? 0 : this.pagina + 1}">${ultimo ? 'Leer de nuevo' : 'Seguir'}</button></div></div>
      <nav class="capitulos${todos.length > CUENTO.length ? ' muchos' : ''}" style="--n: ${Math.max(12, todos.length)}">${todos.map(([dibujo, nombre], i) => `<button data-pagina="${i}" title="${nombre}" class="${i === this.pagina ? 'activo' : ''}${i < this.pagina ? ' leido' : ''}"><i>${this.dibujo(dibujo)}</i><b>${ROMANOS[i]}</b><span>${nombre}</span></button>`).join('')}</nav>`;
  }

  /** El dibujo chico de un capítulo, para la lista de abajo. */
  dibujo({ obra, heroe, svg, criatura }) {
    if (criatura) return `<i class="dibujo ${this.iconos.criatura(criatura)}"></i>`;
    if (svg) return DIBUJOS[svg]();
    if (obra) return `<i class="dibujo ${this.iconos.construccion(obra, { nivel: 1, recurso: 'madera' })}"></i>`;
    return laminaHeroe({ nivel: heroe, piezas: SIN_PIEZAS });
  }

  /** La lista de teclas: tocando una se la cambia por la próxima que se apriete. */
  controles() {
    if (TACTIL) return `<div class="grupos">${Object.entries(GESTOS).map(([titulo, filas]) => `<section><h3>${titulo}</h3>${filas.map(([que, como]) => `<div><span>${que}</span><kbd>${como}</kbd></div>`).join('')}</section>`).join('')}</div>`;
    const grupo = (g) => `<section><h3>${GRUPOS[g]}</h3>${Object.entries(ACCIONES).filter(([, [, , suyo]]) => suyo === g).map(([accion, [nombre]]) =>
      `<button data-cambiar="${accion}" class="${this.cambiando === accion ? 'esperando' : ''}${cambiada(accion) ? ' cambiada' : ''}"><span>${nombre}</span><kbd>${this.cambiando === accion ? 'Apretá una tecla…' : nombreTecla(teclaDe(accion))}</kbd></button>`).join('')}</section>`;
    const fijas = `<section><h3>Fijas</h3>${FIJAS.map(([tecla, nombre]) => `<div><span>${nombre}</span><kbd>${tecla}</kbd></div>`).join('')}
      <div><span>Construir, elegir y juntar</span><kbd>Clic</kbd></div><div><span>Con los ojos del héroe: pegar y tirar un poder</span><kbd>Clic y clic derecho</kbd></div></section>`;
    return `<p class="explica">Tocá una acción y después la tecla que querés usar. Si esa tecla ya era de otra, se cambian entre sí. Con Esc se cancela. ${this.aviso ? `<b>${this.aviso}.</b>` : ''}</p>
      <div class="grupos">${Object.keys(GRUPOS).map(grupo).join('')}${fijas}</div><button class="volver" data-restaurar="1">Volver a las teclas de siempre</button>`;
  }
}
