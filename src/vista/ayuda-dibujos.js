// Los dibujos chicos de los capítulos de "Cómo se juega" que no son una construcción ni una criatura: hechos en SVG, y animados desde menu.css
// (late, gira, parpadea). Cada uno ocupa un cuadro de 120 x 120.
const svg = (adentro) => `<svg viewBox="0 0 120 120" aria-hidden="true">${adentro}</svg>`;
const halo = (id, color) => `<defs><radialGradient id="ay-${id}"><stop offset="0" stop-color="${color}" stop-opacity=".75"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle class="late" cx="60" cy="60" r="58" fill="url(#ay-${id})"/>`;

export const DIBUJOS = {
  /** El sol apagado: un disco negro, agrietado, con el borde que apenas quema. */
  sol: () => svg(`${halo('sol', '#e07a42')}<circle cx="60" cy="60" r="36" fill="#05060a" stroke="#ee985c" stroke-width="1.8"/>
    <path d="M36 46l10 6-3 10 10 5M84 40l-7 11 6 8M50 88l7-9 10 3M30 68l9 2" stroke="#b05a34" stroke-width="1.5" fill="none" opacity=".75"/>`),
  /** Los que miran desde lo oscuro: ojos que se abren y se cierran. */
  ojos: () => svg(`<ellipse cx="60" cy="62" rx="58" ry="48" fill="#06070c"/>${[[34, 46, 5.5, '#ffc45c', 0], [84, 40, 4.5, '#ff543a', 0.9], [62, 76, 7, '#ffc45c', 1.7], [24, 84, 4, '#ff543a', 2.4], [98, 82, 4, '#ffc45c', 0.5]].map(([x, y, r, color, espera]) =>
    `<g class="parpadea" style="animation-delay: ${espera}s"><ellipse cx="${x - r * 1.6}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="${color}"/><ellipse cx="${x + r * 1.6}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="${color}"/></g>`).join('')}`),
  /** El Faro: la torre y su haz. */
  faro: () => svg(`${halo('faro', '#ffd27a')}<path class="late" d="M60 34 2 14v34zM60 34l58-20v34z" fill="#ffd27a" opacity=".5"/><path d="M50 46h20l7 60H43z" fill="#e9dcc0"/><path d="M48.600 58h22.800l1.500 13H47zM45.500 84h29l1.500 13H44z" fill="#db4230"/><path d="M46 42h28v6H46z" fill="#454f5b"/><rect x="51" y="26" width="18" height="16" rx="3" fill="#fff0b5"/><path d="M47 27 60 13l13 14z" fill="#b98a45"/>`),
  /** La magia: una brasa con manos alrededor. */
  magia: () => svg(`${halo('magia', '#ff9d3c')}<path class="late" d="M60 26c13 17 21 28 21 41a21 21 0 0 1-42 0c0-13 8-24 21-41z" fill="#ff9d3c"/><path d="M60 48c7 10 11 16 11 22a11 11 0 0 1-22 0c0-6 4-12 11-22z" fill="#fff0b5"/><path d="M18 74c4 20 18 30 36 32M102 74c-4 20-18 30-36 32" stroke="#e6bd92" stroke-width="9" stroke-linecap="round" fill="none"/>`),
  /** El portal: aros de luz que giran. */
  portal: () => svg(`${halo('portal', '#ffd27a')}<ellipse class="gira" cx="60" cy="60" rx="44" ry="50" fill="none" stroke="#ffb658" stroke-width="5" stroke-dasharray="20 12"/><ellipse class="gira reves" cx="60" cy="60" rx="32" ry="38" fill="none" stroke="#ffe9bd" stroke-width="3" stroke-dasharray="10 9"/><ellipse class="late" cx="60" cy="60" rx="20" ry="26" fill="#fff6d8"/>`),
};
