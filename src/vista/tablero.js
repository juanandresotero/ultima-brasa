// Todo lo de abajo en una sola pieza de hierro: el mapa, el farol de la vida, el héroe con sus poderes, lo que se construye, el farol del ki y el mando.
// Solo en la computadora: en el celular cada cosa va suelta, contra los bordes. Los botones son los de siempre: acá se los muda de lugar y se dibuja la chapa a su medida.
import { TACTIL } from './tactil.js';

const $ = (id) => document.getElementById(id);
const TRAZOS = ['sombra', 'hierro', 'luz', 'hondo', 'filo']; // de afuera hacia adentro: los que hacen el relieve, como en el retablo del héroe
const FALDA = 38; // cuánto se abre hacia los costados cada bajada de la chapa
const [ARRIBA, ABAJO] = [56, 138]; // dónde empieza el vidrio de un farol y dónde lo tapa la placa del número

const VIDRIO = 'M24 52H108L122 108 106 162H26L10 108Z';
const PLACA = 'M20 139H112L122 156 112 173H20L10 156Z';
// Lo grabado en el vidrio, para saber cuál es cuál sin leer: un corazón y una llama.
const GRABADO = { vida: 'M66 122C50 109 47 101 48 93 50 84 61 83 66 92 71 83 82 84 84 93 85 101 82 109 66 122Z', ki: 'M68 78C70 92 84 96 82 110 80 122 52 122 50 109 49 101 57 98 57 90 62 93 63 97 63 100 68 94 69 86 68 78Z' };
const farol = (id, nombre, tip, [hondo, medio, claro]) => `<div class="farol" id="farol-${id}" data-tip="${tip}"><svg viewBox="0 0 132 190" aria-hidden="true">
  <defs><clipPath id="vidrio-${id}"><path d="${VIDRIO}"/></clipPath>
    <linearGradient id="agua-${id}" x2="0" y2="1"><stop stop-color="${claro}"/><stop offset=".25" stop-color="${medio}"/><stop offset="1" stop-color="${hondo}"/></linearGradient>
    <linearGradient id="hierro-${id}"><stop stop-color="#20272f"/><stop offset=".3" stop-color="#7d8997"/><stop offset=".55" stop-color="#3b4550"/><stop offset="1" stop-color="#12171d"/></linearGradient></defs>
  <circle cx="66" cy="14" r="8" fill="none" stroke="#000" stroke-width="7"/><circle cx="66" cy="14" r="8" fill="none" stroke="#c98a4a" stroke-width="3.500"/>
  <path d="${VIDRIO}" fill="#070a0f"/>
  <g clip-path="url(#vidrio-${id})"><g class="agua"><path d="M0 0q16 -7 33 0t33 0 33 0 33 0V120H0z" fill="url(#agua-${id})"/><path d="M0 0q16 -7 33 0t33 0 33 0 33 0v7H0z" fill="${claro}" opacity=".85"/></g>
    <ellipse cx="66" cy="120" rx="40" ry="44" fill="${claro}" opacity=".16"/><path d="M28 56H40L30 108 40 158H30L14 108Z" fill="#fff" opacity=".16"/><path class="grabado" d="${GRABADO[id]}"/></g>
  <g fill="none" stroke-linejoin="round"><path d="${VIDRIO}" stroke="#000" stroke-width="11"/><path d="${VIDRIO}" stroke="url(#hierro-${id})" stroke-width="8"/><path d="M28 56H104L117 108 102 158H30L15 108Z" stroke="#c98a4a" stroke-width="1.300"/>
    <path d="M46 52 38 108 46 162M86 52 94 108 86 162" stroke="#000" stroke-width="5"/><path d="M46 52 38 108 46 162M86 52 94 108 86 162" stroke="#5d6875" stroke-width="2.800"/></g>
  <path d="M14 54 40 24H92L118 54Z" fill="url(#hierro-${id})" stroke="#000" stroke-width="2"/><path d="M20 51H112" stroke="#c98a4a" stroke-width="2"/>
  <path d="M18 160H114L124 190H8Z" fill="url(#hierro-${id})" stroke="#000" stroke-width="2"/><path d="M19 165H113" stroke="#c98a4a" stroke-width="2"/>
  <path d="${PLACA}" fill="url(#placa)" stroke="#000" stroke-width="6"/><path d="${PLACA}" fill="none" stroke="#c98a4a" stroke-width="3"/><path d="M22.500 143.500H109.500L116.500 156 109.500 168.500H22.500L15.500 156Z" fill="none" stroke="#ffd9a0" stroke-width=".8" opacity=".55"/>
  <circle cx="20" cy="156" r="2.200" fill="#ffd9a0"/><circle cx="112" cy="156" r="2.200" fill="#ffd9a0"/>
  <text class="cuanto" x="66" y="165"></text><text class="que" x="66" y="45">${nombre}</text></svg></div>`;

export class Tablero {
  constructor() {
    if (TACTIL) return;
    const caja = this.caja = document.createElement('div');
    caja.id = 'tablero';
    caja.innerHTML = `<svg id="tablero-chapa" aria-hidden="true"><defs><linearGradient id="fierro" x2="0" y2="1"><stop stop-color="#262e39"/><stop offset=".4" stop-color="#12171e"/><stop offset="1" stop-color="#080a0e"/></linearGradient>
      <linearGradient id="placa" x2="0" y2="1"><stop stop-color="#07090d"/><stop offset="1" stop-color="#232b35"/></linearGradient><linearGradient id="bronce" x2="0" y2="1"><stop offset=".2" stop-color="#fff6dc"/><stop offset="1" stop-color="#ffb658"/></linearGradient></defs>${TRAZOS.map((t) => `<path class="${t}"/>`).join('')}</svg>
      <div id="tablero-mapa"></div>${farol('vida', 'Vida', 'Vida del héroe|Lo que aguanta antes de caer. La luz de la base lo cura.', ['#5c0f0c', '#c92a20', '#ff8a6a'])}
      <div id="tablero-centro"></div>${farol('ki', 'Ki', 'Ki|Es su maná, su fuerza y su luz. Se recarga en la luz de tu base.', ['#0b2a5c', '#1f6fd0', '#8fd0ff'])}`;
    $('mando').before(caja);
    $('tablero-mapa').append($('minimapa'), $('cuantos'));
    $('tablero-centro').append($('heroe'), $('menu'));
    $('mando').append($('heroe-portal'), $('heroe-esencias'));
    caja.append($('mando'));
    // La chapa se vuelve a dibujar solo cuando algo cambia de tamaño.
    const mira = new ResizeObserver(() => this.dibujar());
    for (const x of [caja, ...['minimapa', 'heroe', 'menu', 'mando'].map($)]) mira.observe(x);
  }

  /** La silueta: sube en el mapa, en el héroe y en el mando, a la altura de lo que haya en cada uno. */
  dibujar() {
    const r = this.caja.getBoundingClientRect();
    const [ancho, alto] = [this.caja.clientWidth, this.caja.clientHeight];
    if (!r.width || !ancho) return;
    const escala = r.width / ancho;
    const medir = (id) => { const q = $(id).getBoundingClientRect(); return { x: (q.left - r.left) / escala, y: (q.top - r.top) / escala, ancho: q.width / escala, alto: q.height / escala }; };
    const [mapa, heroe, menu, mando] = ['minimapa', 'heroe', 'menu', 'mando'].map(medir);
    const n = (v) => v.toFixed(1);
    const piso = menu.alto ? menu.y - 7 : alto - 16;
    let d = `M-14 ${alto + 14}`;
    if (mapa.ancho) {
      const medio = mapa.x + mapa.ancho / 2;
      const fin = mapa.x + mapa.ancho + 34;
      d += `V${n(piso)}C-8 ${n(mapa.y + 30)} ${n(medio - 62)} ${n(mapa.y - 9)} ${n(medio)} ${n(mapa.y - 9)}C${n(medio + 62)} ${n(mapa.y - 9)} ${n(fin - 14)} ${n(piso - 46)} ${n(fin)} ${n(piso)}`;
    } else d += `V${n(piso)}`;
    if (heroe.ancho) d += `H${n(heroe.x - 16 - FALDA)}L${n(heroe.x - 16)} ${n(heroe.y - 9)}H${n(heroe.x + heroe.ancho + 16)}L${n(heroe.x + heroe.ancho + 16 + FALDA)} ${n(piso)}`;
    const techo = mando.alto > 30 ? Math.min(piso, mando.y) : piso;
    d += `H${n(mando.x - 12)}L${n(mando.x + 12)} ${n(techo)}H${ancho + 14}V${alto + 14}Z`;
    $('tablero-chapa').setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    for (const p of $('tablero-chapa').querySelectorAll('path')) p.setAttribute('d', d);
  }

  /** Lo que marcan los faroles. Sin héroe, o con él atado, no están. */
  actualizar(h, a, caido) {
    if (!this.caja) return;
    const hay = Boolean(h && !h.cautivo);
    this.caja.classList.toggle('con-heroe', hay);
    if (!hay) return;
    this.llenar('farol-vida', caido ? 0 : h.vida, a.vidaMax);
    this.llenar('farol-ki', caido ? 0 : h.ki, a.kiMax);
  }

  /** Le volvió ki: el farol destella una vez. */
  brillarKi() {
    if (!this.caja) return;
    $('farol-ki').querySelector('svg').animate([{ filter: 'drop-shadow(0 0 18px #5fb4ff) brightness(1.6)' }, { filter: 'drop-shadow(0 4px 8px #000b)' }], { duration: 700, easing: 'ease-out' });
  }

  llenar(id, valor, max) {
    const parte = Math.max(0, Math.min(1, valor / max));
    const clave = `${Math.round(valor)}:${Math.round(parte * 200)}`;
    const f = $(id);
    if (f.dataset.va === clave) return;
    f.dataset.va = clave;
    f.classList.toggle('poco', parte < 0.25);
    f.querySelector('.agua').style.transform = `translateY(${(ABAJO + 2 - (ABAJO + 2 - ARRIBA) * parte).toFixed(1)}px)`;
    f.querySelector('.cuanto').textContent = Math.max(0, Math.round(valor));
  }
}
