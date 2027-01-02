// La carta de una pieza de la mochila: su retrato, qué es, lo que da siempre (daño, vida, velocidad…), su magia y qué cambia si se la pone. Cada dato con su dibujo y su número; lo largo, en el cartelito.
import { HEROE, MANOS, ROPA } from '../datos.js';
import { armaDe, fusionesDe, magiaDe, nombrePieza, rasgosDe } from '../reglas/heroe.js';
import { conLaPieza, loSuyo, ventaja } from '../reglas/equipo.js';
import { enLaOtra, rige, sirveAhora } from '../reglas/vocacion.js';
import { dichoDeVeta } from './imbuir.js';
import { laminaPieza } from './laminas.js';

const DIBUJOS = {
  danio: '<path d="M19 2h3v3L11 16l-3-3z"/><path d="M5 12l7 7-2 2-3-3-3 4-2-2 4-3-3-3z"/>',
  cadencia: '<path d="M14 1 4 14h6l-2 9L20 9h-7z"/>',
  alcance: '<path d="M2 11h14V6l6 6-6 6v-5H2z"/><path d="M2 5h2v14H2z"/>',
  blancos: '<circle cx="6" cy="8" r="3.500"/><circle cx="18" cy="8" r="3.500"/><circle cx="12" cy="6" r="4"/><path d="M1 20c0-5 3-7 5-7s3 1 3 2c-1 2-1 3-1 5zM23 20c0-5-3-7-5-7s-3 1-3 2c1 2 1 3 1 5zM9 21c-1-6 1-9 3-9s4 3 3 9z"/>',
  vida: '<path d="M12 22C4 15 1 12 1 7.500 1 1.500 9 .500 12 6c3-5.500 11-4.500 11 1.500 0 4.500-3 7.500-11 14.500z"/>',
  ki: '<path d="M12 1c5 6 8 10 8 14a8 8 0 0 1-16 0c0-4 3-8 8-14z"/>',
  velocidad: '<path d="M8 3h6v9l7 3c2 1 2 5 1 6H8z"/><path d="M1 6h5v2H1zM0 11h6v2H0zM2 16h4v2H2z"/>',
  luz: '<circle cx="12" cy="12" r="5"/><path d="M11 0h2v5h-2zM11 19h2v5h-2zM0 11h5v2H0zM19 11h5v2h-5zM3 4.500 4.500 3 8 6.500 6.500 8zM16 17.500l1.500-1.500 3.500 3.500-1.500 1.500zM3 19.500 6.500 16 8 17.500 4.500 21zM16 6.500 19.500 3 21 4.500 17.500 8z"/>',
  bloqueo: '<path d="M12 1l10 4c0 9-3 15-10 18C5 20 2 14 2 5z"/>',
  poder: '<path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>',
  robo: '<path d="M12 1c5 6 8 10 8 14a8 8 0 0 1-16 0c0-4 3-8 8-14zM11 10v3H8v3h3v3h2v-3h3v-3h-3v-3z" fill-rule="evenodd"/>',
  espinas: '<path d="M12 0l2.500 7L21 3l-4 6.500 7 2.500-7 2.500 4 6.500-6.500-4L12 24l-2.500-7L3 21l4-6.500L0 12l7-2.500L3 3l6.500 4z"/>',
  espera: '<path d="M4 1h16v3c0 4-3 6-5 8 2 2 5 4 5 8v3H4v-3c0-4 3-6 5-8-2-2-5-4-5-8z"/>',
  sombra: '<path d="M15 1a11 11 0 1 0 8 15C14 18 9 9 15 1z"/>',
  recarga: '<path d="M12 2a10 10 0 0 1 8 4l3-2v8h-8l3-3a7 7 0 1 0 1 6h3A10 10 0 1 1 12 2z"/>',
  cura: '<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>',
  sigilo: '<path d="M12 5c6 0 10 5 11 7-1 2-5 7-11 7S2 14 1 12c1-2 5-7 11-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" fill-rule="evenodd"/><path d="M2 20 20 2l2 2L4 22z"/>',
  aturde: '<path d="M12 2l2.500 6.500L21 9l-5 4 2 7-6-4-6 4 2-7-5-4 6.500-.500z"/>',
};
const icono = (cual) => `<svg viewBox="0 0 24 24" aria-hidden="true">${DIBUJOS[cual]}</svg>`;

// Los números del héroe: su dibujo, cómo se llama, cuánto vale, con cuántos decimales y en qué se mide. Con `true`, menos es mejor.
const NUMEROS = [
  ['danio', 'Daño', (a) => a.golpe * a.fuerza, 0], ['cadencia', 'Golpes por segundo', (a) => a.cadencia, 1], ['alcance', 'Alcance', (a) => a.alcance, 1], ['blancos', 'Enemigos a la vez', (a) => a.blancos, 0],
  ['vida', 'Vida', (a) => a.vidaMax, 0], ['ki', 'Ki', (a) => a.kiMax, 0], ['velocidad', 'Velocidad', (a) => a.velocidad, 1], ['luz', 'Luz', (a) => a.luzMax, 1], ['bloqueo', 'Bloqueo al cubrirse', (a) => a.bloqueo * 100, 0, ' %'],
  ['poder', 'Daño de poderes', (a) => a.poder * 100, 0, ' %'], ['bloqueo', 'Frena de cada golpe', (a) => a.freno * 100, 0, ' %'], ['bloqueo', 'Para el golpe entero', (a) => a.para * 100, 0, ' %'],
  ['robo', 'Cura al pegar', (a) => a.robo * 100, 0, ' %'], ['espinas', 'Devuelve el golpe', (a) => a.espinas * 100, 0, ' %'], ['espera', 'Espera de poderes', (a) => a.espera * 100, 0, ' %', true],
  ['sombra', 'Ki que gasta lo oscuro', (a) => (a.kiEnSombra / HEROE.kiEnSombra) * 100, 0, ' %', true], ['recarga', 'Recarga de ki', (a) => (a.kiEnLuz / HEROE.kiEnLuz) * 100, 0, ' %'],
  ['cura', 'Cura en la luz', (a) => (a.curaEnLuz / HEROE.curaEnLuz) * 100, 0, ' %'], ['sigilo', 'Desde dónde lo ven', (a) => a.vista, 1, '', true],
];
// Lo que puede traer una habilidad (los mismos nombres que en RASGOS): su dibujo y cómo se llama. Los que no llevan `suelto` son partes: 0,5 es 50 %.
const MAGIA = {
  danio: ['danio', 'Daño'], filo: ['danio', 'Daño del arma'], cadencia: ['cadencia', 'Golpes por segundo'], largo: ['alcance', 'Alcance', 'suelto'], blancos: ['blancos', 'Enemigos a la vez', 'suelto'],
  vida: ['vida', 'Vida'], ki: ['ki', 'Ki'], velocidad: ['velocidad', 'Velocidad'], luz: ['luz', 'Luz', 'suelto'], bloqueo: ['bloqueo', 'Bloqueo al cubrirse'], freno: ['bloqueo', 'Frena de cada golpe'], para: ['bloqueo', 'Para el golpe entero'],
  poder: ['poder', 'Daño de poderes'], robo: ['robo', 'Cura al pegar'], espinas: ['espinas', 'Devuelve el golpe'], espera: ['espera', 'Espera de poderes'], gastoKi: ['sombra', 'Ki que gasta lo oscuro'], recargaKi: ['recarga', 'Recarga de ki'],
  cura: ['cura', 'Cura en la luz'], sigilo: ['sigilo', 'Sigilo'],
};
const DE_QUIEN = { espada: 'de caballero', arco: 'de arquero', baston: 'de mago' };
const DE_ROPA = { caballero: 'de caballero', arquero: 'de arquero', mago: 'de mago' };
const CON = { espada: 'con espada', arco: 'con arco', baston: 'con bastón', escudo: 'con escudo', carcaj: 'con carcaj', grimorio: 'con grimorio' };

const numero = (n, decimales = 0) => n.toLocaleString('es', { maximumFractionDigits: decimales });
const conSigno = (n, decimales) => `${n < 0 ? '−' : '+'}${numero(Math.abs(n), decimales)}`;
const redondo = (n, decimales) => Number(n.toFixed(decimales));

/** Qué es, en dos palabras: bastón de mago, rodilleras, yelmo de caballero. */
function queEs(p) {
  if (p.ranura === 'arma') return `${armaDe(p).nombre} ${DE_QUIEN[armaDe(p).familia] ?? ''}`;
  return `${MANOS[p.clase]?.nombre ?? HEROE.piezas[p.ranura][0]} ${DE_ROPA[p.de] ?? DE_QUIEN[MANOS[p.clase]?.va] ?? ''}`;
}

/** Lo que da. De un arma, cómo pega él con ella, magia incluida: los mismos números que la ventana del héroe. De lo demás, lo que suma por su nivel. */
function atributos(h, p) {
  const arma = p.ranura === 'arma';
  const [sin, con] = arma ? [null, conLaPieza(h, 'arma', p)] : loSuyo(h, p);
  const lista = (arma ? NUMEROS.slice(0, 4) : NUMEROS).flatMap(([dibujo, nombre, medir, decimales, unidad = '']) => {
    if (arma) return [[dibujo, nombre, numero(medir(con), decimales)]];
    const [a, b] = [sin, con].map((x) => redondo(medir(x), decimales));
    return b <= a ? [] : [[dibujo, nombre, conSigno(redondo(b - a, decimales), decimales) + unidad]];
  });
  const { aturde, poder } = arma ? armaDe(p) : {};
  if (poder) lista.push(['poder', 'Daño de poderes', `+${Math.round(poder * 100)} %`]);
  if (aturde) lista.push(['aturde', 'Deja quieto', `${numero(aturde, 1)} s`]);
  return lista.map(([dibujo, nombre, cuanto]) => `<li>${icono(dibujo)}<b>${cuanto}</b><span>${nombre}</span></li>`).join('');
}

/** Su magia: una placa por cada cosa que suma. Lo que pide algo que no lleva se ve apagado. */
function magia(h, p) {
  const fuentes = [...rasgosDe(p).map((r) => [r, r.nombre, r.texto]), ...(p.de ? [[ROPA[p.de].da, 'Ropa de su clase', ROPA[p.de].texto]] : []), ...fusionesDe(p).map((d, i) => [d, `Fusión +${i + 1}`, `${d.texto}.`])];
  const piezas = { ...h.piezas, [p.ranura]: p };
  const placas = fuentes.flatMap(([da, nombre, texto]) => Object.entries(MAGIA).filter(([k]) => da[k]).map(([k, [dibujo, que, suelto]]) =>
    `<li class="${rige(da, piezas) ? '' : 'apagada'}" data-tip="${nombre}|${texto}">${icono(dibujo)}<b>${suelto ? conSigno(da[k], 2) : `${conSigno(Math.round(da[k] * 100))} %`}</b><span>${que}${da.con && da.solo !== da.con ? ` <em>${CON[da.con]}</em>` : ''}</span></li>`));
  if (p.veta) { const [nombre, texto] = dichoDeVeta(p); placas.unshift(`<li class="de-veta" data-tip="${nombre}|${texto}">${icono('poder')}<b>${nombre}</b><span>Veta ${p.veta}</span></li>`); }
  return placas.join('');
}

/** Qué mejora y qué empeora si se la pone. */
function cambios(h, p) {
  const [antes, despues] = [conLaPieza(h, p.ranura, h.piezas[p.ranura]), conLaPieza(h, p.ranura, p)];
  const grupos = { sube: [], baja: [] };
  for (const [dibujo, nombre, medir, decimales, unidad = '', menosEsMejor] of NUMEROS) {
    const [a, b] = [antes, despues].map((x) => redondo(medir(x), decimales));
    if (a !== b) grupos[(b > a) !== Boolean(menosEsMejor) ? 'sube' : 'baja'].push(`<li data-tip="${nombre}|Pasa de ${numero(a, decimales)}${unidad} a ${numero(b, decimales)}${unidad}.">${icono(dibujo)}<b>${conSigno(redondo(b - a, decimales), decimales)}${unidad}</b><span>${nombre}</span></li>`);
  }
  const fila = (cual, titulo) => (grupos[cual].length ? `<div class="${cual}"><h6>${titulo}</h6><ul>${grupos[cual].join('')}</ul></div>` : '');
  return fila('sube', 'Mejora') + fila('baja', 'Empeora') || '<p>Los números quedan igual.</p>';
}

/** En una palabra, si conviene: contando todo junto. */
function conviene(h, p) {
  if (!h.piezas[p.ranura]) return ['sube', 'Ese lugar está vacío'];
  const v = Math.round(ventaja(h, p) * 100);
  return v > 0 ? ['sube', 'Mejor que la que lleva'] : v < 0 ? ['baja', 'Peor que la que lleva'] : ['', 'Igual que la que lleva'];
}

/** `esquina` y `pie`: los botones, que los arma quien la muestra. `deMochila`: no la lleva puesta, así que se compara. */
export function fichaPieza(h, p, { deMochila, esquina, pie }) {
  const grado = HEROE.magias[magiaDe(p)];
  const [clase, dicho] = deMochila ? conviene(h, p) : ['puesta', 'La lleva puesta'];
  const suya = magia(h, p);
  const aviso = sirveAhora(h, p) ? '' : `<p class="aviso">${MANOS[enLaOtra({ escudo: p })].aviso}</p>`;
  return `<div class="carta-pieza m${magiaDe(p)}" style="--grado: ${grado.color}">
    <div class="retrato"><i>${laminaPieza(p)}</i><div class="nivel" aria-label="Nivel ${p.grado} de ${HEROE.grados.length}"><span>Nivel <b>${p.grado}</b>${p.fusion ? `<em>+${p.fusion}</em>` : ''}</span><i>${HEROE.grados.map((_, i) => `<u class="${i < p.grado ? 'si' : ''}"></u>`).join('')}</i></div></div>
    <div class="titulo"><h4>${nombrePieza(p)}</h4><p><b>${grado.nombre}</b>${queEs(p)}</p></div>
    <ul class="atributos">${atributos(h, p)}</ul>${aviso}
    ${suya ? `<section class="magia"><h5>Su magia</h5><ul>${suya}</ul></section>` : ''}
    <section class="cambia"><h5>${deMochila ? 'Si se la pone' : ''}<strong class="${clase}">${dicho}</strong></h5>${deMochila ? cambios(h, p) : ''}</section>
    ${pie ? `<footer>${pie}</footer>` : ''}<div class="esquina">${esquina}</div></div>`;
}
