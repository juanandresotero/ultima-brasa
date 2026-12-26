// Los dibujos de "Cómo se juega" que no son una construcción ni una pieza: hechos en SVG, y animados desde menu.css
// (late, gira, parpadea, cae, sube). Cada uno ocupa un cuadro de 120 x 120.
const svg = (adentro) => `<svg viewBox="0 0 120 120" aria-hidden="true">${adentro}</svg>`;
const halo = (id, color) => `<defs><radialGradient id="ay-${id}"><stop offset="0" stop-color="${color}" stop-opacity=".75"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle class="late" cx="60" cy="60" r="58" fill="url(#ay-${id})"/>`;
const hexagono = (r) => Array.from({ length: 6 }, (_, i) => `${(60 + Math.cos(i * Math.PI / 3) * r).toFixed(1)},${(60 + Math.sin(i * Math.PI / 3) * r).toFixed(1)}`).join(' ');

export const DIBUJOS = {
  /** El sol apagado: un disco negro, agrietado, con el borde que apenas quema. */
  sol: () => svg(`${halo('sol', '#e07a42')}<circle cx="60" cy="60" r="36" fill="#05060a" stroke="#ee985c" stroke-width="1.8"/>
    <path d="M36 46l10 6-3 10 10 5M84 40l-7 11 6 8M50 88l7-9 10 3M30 68l9 2" stroke="#b05a34" stroke-width="1.5" fill="none" opacity=".75"/>`),
  /** Los que miran desde lo oscuro: ojos que se abren y se cierran. */
  ojos: () => svg(`<ellipse cx="60" cy="62" rx="58" ry="48" fill="#06070c"/>${[[34, 46, 5.5, '#ffc45c', 0], [84, 40, 4.5, '#ff543a', 0.9], [62, 76, 7, '#ffc45c', 1.7], [24, 84, 4, '#ff543a', 2.4], [98, 82, 4, '#ffc45c', 0.5]].map(([x, y, r, color, espera]) =>
    `<g class="parpadea" style="animation-delay: ${espera}s"><ellipse cx="${x - r * 1.6}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="${color}"/><ellipse cx="${x + r * 1.6}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="${color}"/></g>`).join('')}`),
  /** El ki: una llama celeste. */
  ki: () => svg(`${halo('ki', '#5ac8ff')}<path class="late" d="M60 16c16 22 26 36 26 52a26 26 0 0 1-52 0c0-16 10-30 26-52z" fill="#3aa0e6"/><path d="M60 44c9 12 14 20 14 28a14 14 0 0 1-28 0c0-8 5-16 14-28z" fill="#bfeaff"/><circle cx="60" cy="76" r="6" fill="#fff"/>`),
  /** Un poder: un destello que gira. No muestra al héroe crecido, para no adelantar cómo termina. */
  poder: () => svg(`${halo('poder', '#ffd27a')}<g class="gira">${Array.from({ length: 8 }, (_, i) => `<path d="M60 ${i % 2 ? 26 : 12}l5 34h-10z" fill="${i % 2 ? '#ff9d3c' : '#ffd27a'}" transform="rotate(${i * 45} 60 60)"/>`).join('')}</g><circle cx="60" cy="60" r="19" fill="#e0691f"/><circle class="late" cx="60" cy="60" r="12" fill="#fff3d0"/>`),
  /** La brasa: hexágonos que giran uno contra otro, como el Núcleo. */
  brasa: () => svg(`${halo('brasa', '#ff9d3c')}<polygon class="gira" points="${hexagono(40)}" fill="#8a2f14"/><polygon class="gira reves" points="${hexagono(31)}" fill="#e0691f"/><polygon class="gira" points="${hexagono(21)}" fill="#ff9d3c"/><polygon class="gira reves" points="${hexagono(11)}" fill="#ffe9bd"/>`),
  /** Cristales: lo que paga el árbol de mejoras. */
  cristal: () => svg(`${halo('cristal', '#41d2bf')}<path d="M40 100 30 58l12-26 12 26z" fill="#1b857f"/><path d="M42 32 54 58 44 100z" fill="#41d2bf"/><path d="M78 100 66 50l14-34 14 34z" fill="#1b857f"/><path d="M80 16l14 34-12 50z" fill="#8ff0ee"/><path d="M58 104 50 76l10-18 10 18z" fill="#cffff5"/><path class="parpadea" d="m92 22 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff"/>`),
  /** El portal: aros de luz que giran. */
  portal: () => svg(`${halo('portal', '#ffd27a')}<ellipse class="gira" cx="60" cy="60" rx="44" ry="50" fill="none" stroke="#ffb658" stroke-width="5" stroke-dasharray="20 12"/><ellipse class="gira reves" cx="60" cy="60" rx="32" ry="38" fill="none" stroke="#ffe9bd" stroke-width="3" stroke-dasharray="10 9"/><ellipse class="late" cx="60" cy="60" rx="20" ry="26" fill="#fff6d8"/>`),
  /** Un meteorito como los del juego: la piedra violeta clavada en su cráter, con las grietas al rojo y el aro que late. */
  meteoro: () => svg(`<ellipse cx="60" cy="86" rx="50" ry="20" fill="#0b0908"/><path d="M70 74 112 22 104 16 60 70z" fill="#0b0908" opacity=".8"/>
    <ellipse class="aro" cx="60" cy="82" rx="30" ry="13" fill="none" stroke="#c58bff" stroke-width="2.500"/>
    ${[[28, 90, 8], [44, 98, 7], [62, 100, 8], [80, 97, 7], [94, 88, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#33291f"/>`).join('')}
    <path d="M38 78 44 54 62 44 82 54 86 78 70 92 48 90z" fill="#15111a"/><path d="M42 76 47 56 62 48 78 56 82 76 68 87 50 86z" fill="#3a2e48"/><path d="M47 56 62 48 60 62 50 70z" fill="#55456b"/>
    <path class="late" d="M52 62l8 9 10-5M60 71l-2 12" stroke="#ff7a2c" stroke-width="3" fill="none" stroke-linecap="round"/><path class="parpadea" d="m58 50 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f1e4ff"/>
    ${[[40, 34, 9, 0], [54, 22, 12, 0.8], [34, 14, 8, 1.6]].map(([x, y, r, espera]) => `<circle class="humo" style="animation-delay: ${espera}s" cx="${x}" cy="${y}" r="${r}" fill="#8a8494"/>`).join('')}`),
  /** Se gastan: un reloj de arena. No es una torre, para que no parezca otra cosa del menú. */
  reloj: () => svg(`${halo('reloj', '#e2b23b')}<path d="M30 14h60v10H30zM30 96h60v10H30z" fill="#7a5533"/><path d="M36 24h48c0 20-14 26-20 36 6 10 20 16 20 36H36c0-20 14-26 20-36-6-10-20-16-20-36z" fill="#e8f1f5" opacity=".28" stroke="#c9d6dc" stroke-width="2"/>
    <path d="M44 30h32c-2 12-10 18-16 26-6-8-14-14-16-26z" fill="#e2b23b"/><path d="M40 94c2-14 12-18 20-22 8 4 18 8 20 22z" fill="#c9952a"/><path class="cae" d="M60 56v22" stroke="#ffe7a0" stroke-width="3" stroke-dasharray="4 5"/>`),
  /** La misión: un símbolo de luz que se ve desde lejos. */
  mision: () => svg(`${halo('mision', '#ffe9bd')}<path class="late" d="M52 110 56 30h8l4 80z" fill="#ffe9bd" opacity=".35"/><path d="m60 14 14 18-14 22-14-22z" fill="#ffb658"/><path d="m60 20 9 12-9 15z" fill="#fff3d0"/><ellipse cx="60" cy="108" rx="22" ry="6" fill="none" stroke="#ffb658" stroke-width="2.500"/>`),
  /** Un candado que se abre: avivar el Núcleo. */
  candado: () => svg(`${halo('candado', '#ff9d3c')}<path class="late" d="M40 56V40a20 20 0 0 1 40 0" fill="none" stroke="#c9d0d4" stroke-width="9" stroke-linecap="round"/><path d="M28 54h64v50H28z" fill="#4a2710"/><path d="M28 54h64v9H28z" fill="#ff9d3c"/><polygon class="gira" points="${hexagono(13).split(' ').map((p) => { const [x, y] = p.split(','); return `${x},${(Number(y) + 22).toFixed(1)}`; }).join(' ')}" fill="#ffe9bd" style="transform-origin: 60px 82px"/>`),
  /** Dos torres con un lazo de luz: las parejas. */
  pareja: () => svg(`${halo('pareja', '#6fe3e1')}<path d="M18 98V46l-6-8h28l-6 8v52zM86 98V56l-6-8h28l-6 8v42z" fill="#2c3540"/><path d="M12 38h28v8H12zM80 48h28v8H80z" fill="#4c5a68"/><path class="cae" d="M36 44C52 20 70 26 86 52" fill="none" stroke="#6fe3e1" stroke-width="3.500" stroke-dasharray="7 6" stroke-linecap="round"/><circle class="late" cx="61" cy="30" r="7" fill="#bff6f5"/>`),
};
