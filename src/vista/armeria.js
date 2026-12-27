// La pantalla del héroe es una armería olvidada: lo que cuelga, lo que quedó en el estante y la araña que se mudó. Los materiales están en materiales.js.
import { preparar, telarania } from './materiales.js';

const ARANA = '<svg viewBox="0 0 40 44"><g fill="none" stroke="#0b0807" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path class="patas" d="M17 17 7 11 3 17M17 20 5 20 1 27M17 23 7 28 5 36M18 26l-6 8 1 8"/><path class="patas otras" d="M23 17l10-6 4 6M23 20h12l4 7M23 23l10 5 2 8M22 26l6 8-1 8"/></g><ellipse cx="20" cy="30" rx="8.500" ry="10" fill="#17100d"/><ellipse cx="17" cy="27" rx="3" ry="5" fill="#54443a"/><path d="M20 25l2.500 5-2.500 5-2.500-5z" fill="#c23a22"/><circle cx="20" cy="17" r="5" fill="#1f1612"/><circle cx="18" cy="14.500" r="1" fill="#ff7a45"/><circle cx="22" cy="14.500" r="1" fill="#ff7a45"/></svg>';
/** Lo que quedó en el rincón: un estante con libros, una calavera y la única vela que sigue prendida. */
const RINCON = `<svg viewBox="0 0 262 250">
  <path d="M0 212h262v16H0z" fill="#3b2614"/><path d="M0 212h262v4H0z" fill="#7a5430"/><path d="M0 226h262v5H0z" fill="#120a05"/><path d="M30 221h70M120 223h50M190 220h60" stroke="#1d1109" stroke-width="1.500"/>
  <path d="M26 230h12v16l-6 4-6-4zM224 230h12v16l-6 4-6-4z" fill="#2c2622"/><circle cx="32" cy="237" r="2.500" fill="#97836c"/><circle cx="230" cy="237" r="2.500" fill="#97836c"/>
  <g><path d="M22 190h96v22H22z" fill="#4a1a14"/><path d="M26 194h92v14H26z" fill="#c1a574"/><path d="M26 198h92M26 202h92M26 205h92" stroke="#7d6238" stroke-width="1"/><path d="M22 190h96v5H22z" fill="#7b2f22"/><path d="M22 190c-6 6-6 16 0 22h6c-5-6-5-16 0-22z" fill="#5d221a"/>
  <path d="M32 170h80v20H32z" fill="#1f2f2a"/><path d="M32 174h76v12H32z" fill="#b89b68"/><path d="M32 178h76M32 182h76" stroke="#7d6238" stroke-width="1"/><path d="M32 170h80v4.500H32z" fill="#3a5548"/><path d="M112 170c6 6 6 14 0 20h-6c5-6 5-14 0-20z" fill="#2b4238"/></g>
  <path d="M46 170c-3-7 5-9 6-14V116h28v36c1 6 9 6 7 18z" fill="#e6d3a5"/><path d="M68 116h12v36c1 6 9 6 7 18H70z" fill="#b79a68"/><path d="M52 122c0 12-4 12-4 22 0 5 5 5 5 0M80 120c0 16 5 16 5 27 0 5-5 5-5 0" fill="#f5e8c4"/><ellipse cx="66" cy="117" rx="14" ry="4" fill="#fff1c9"/><path d="M66 117v-9" stroke="#1a1009" stroke-width="2.200"/>
  <g class="llama-vela"><path d="M66 78c2 12 11 16 11 25a11 11 0 0 1-22 0c0-9 9-13 11-25z" fill="#ff8f2e"/><path d="M66 90c1 7 6 9 6 15a6 6 0 0 1-12 0c0-6 5-8 6-15z" fill="#ffe9a3"/></g>
  <path d="M136 178c-9-34 12-58 44-58s53 22 46 56c-2 8-8 10-9 16l-1 10c-12 9-46 10-60 1l-2-11c-2-7-15-6-18-14z" fill="#c8b78f"/><path d="M190 121c26 3 42 24 36 55-2 8-8 10-9 16l-1 10c-7 5-20 8-32 7 16-20 24-56 6-88z" fill="#8d7a55"/>
  <path d="M150 166c2-9 21-10 23 1 1 9-6 14-13 13-6 0-11-6-10-14zM191 167c3-9 21-9 23 0 1 8-4 14-11 14-6 0-13-6-12-14z" fill="#0d0805"/><path d="m182 180-6 14 6-2 6 2z" fill="#1a100a"/><path d="M158 200v9M167 203v9M176 204v9M185 204v9M194 203v8M203 201v8M155 200c18 6 40 6 58 0" stroke="#33251a" stroke-width="2" fill="none"/>
  <path d="m190 121-6 12 8 8-6 12M147 150l-8 4" stroke="#4a3a25" stroke-width="2" fill="none"/><path d="M144 140c6-10 16-14 26-14" stroke="#f3e7c4" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="161" cy="170" r="2" fill="#ff8a3c" class="ojo-hueco"/>
</svg>`;

/** Pide los materiales y cuelga los adornos. Solo trabaja la primera vez. */
export function vestirArmeria() {
  preparar('roble', 'chapa', 'marco', 'nicho', 'pergamino', 'cuero', 'tela-1', 'tela-2', 'cadena', 'estandarte');
  const adornos = document.getElementById('per-adornos');
  if (adornos.firstChild) return;
  adornos.innerHTML = `<i class="rincon">${RINCON}</i><i class="tela a">${telarania(230, { rayos: 10, vueltas: 11, semilla: 5 })}</i><i class="tela b">${telarania(190, { rayos: 9, vueltas: 9, semilla: 12 })}</i><i class="tela c">${telarania(170, { rayos: 8, vueltas: 8, semilla: 21 })}</i>
    <i class="arania"><u></u>${ARANA}</i>${'<i class="mota"></i>'.repeat(9)}<i class="marco"></i>`;
}
