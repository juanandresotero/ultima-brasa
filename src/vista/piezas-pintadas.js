// Los íconos pintados: una sola lámina de 8 por 6 (src/arte/piezas.webp) de la que cada uno muestra su cuadro.
const LAMINA = new URL('../arte/piezas.webp', import.meta.url).href;
const [LADO, COLUMNAS, FILAS] = [160, 8, 6];
const LUGARES = `espada sable espadon daga hacha pica mazo casco armadura guantes rodilleras botas escudo amuleto carcaj libro
  arco arcoCorto arcoLargo baston vara cetro palo garrote capucha remera vendas trapos ojotas rodela colmillo grimorio
  casco-arquero armadura-arquero armadura-mago casco-mago guantes-arquero guantes-mago botas-arquero botas-mago
  mochila yunque juntas corazon ki - alada farol`.split(/\s+/);

/** El dibujo de ese nombre. `atras` y `adelante`: dibujo suelto, en un cuadro de 64, que va detrás o encima. `tinte`: filtro de color. */
export function pintada(nombre, { atras = '', adelante = '', tinte = '' } = {}) {
  const n = LUGARES.indexOf(nombre);
  const [x, y] = [(n % COLUMNAS) * LADO, Math.floor(n / COLUMNAS) * LADO];
  const suelto = (d) => (d ? `<g transform="translate(${x} ${y}) scale(${LADO / 64})">${d}</g>` : '');
  return `<svg class="pintada" viewBox="${x} ${y} ${LADO} ${LADO}" aria-hidden="true"${tinte ? ` style="--tinte: ${tinte}"` : ''}>${suelto(atras)}<image href="${LAMINA}" width="${LADO * COLUMNAS}" height="${LADO * FILAS}" style="clip-path: inset(${y}px ${LADO * COLUMNAS - x - LADO}px ${LADO * FILAS - y - LADO}px ${x}px)"/>${suelto(adelante)}</svg>`;
}

// Lo humilde, con lo que se empieza. Las armas de clase no tienen versión humilde: se las reconoce por la forma.
const HUMILDES = { armadura: 'remera', casco: 'capucha', guantes: 'vendas', rodilleras: 'trapos', botas: 'ojotas', escudo: 'rodela', amuleto: 'colmillo' };
const DE_MANO = { carcaj: ['carcaj', 'carcaj'], grimorio: ['libro', 'grimorio'] };
/** Qué cuadro le toca a una pieza. `e`: su etapa, de 0 (humilde) a 3 (hecha de luz). */
export function cualPintada({ ranura, grado, clase, de }, e) {
  if (ranura === 'arma') return clase && clase !== 'espada' ? clase : ['palo', 'garrote'][grado - 1] ?? 'espada';
  if (DE_MANO[clase]) return DE_MANO[clase][e > 1 ? 1 : 0];
  if (!e) return HUMILDES[ranura];
  if (ranura === 'botas' && e === 3) return 'alada';
  return LUGARES.includes(`${ranura}-${de}`) ? `${ranura}-${de}` : ranura;
}

/** El color de cada nivel: hierro opaco, acero, runas violetas, brasa, luz fría y oro celestial. */
export const TINTES = ['saturate(.8) brightness(.95)', 'brightness(1.08)', 'saturate(.75) brightness(1)', 'brightness(1.22) contrast(1.05)',
  'sepia(.55) hue-rotate(225deg) saturate(2.3) brightness(1.2)', 'sepia(.6) hue-rotate(-22deg) saturate(3) brightness(1.15)', 'sepia(.5) hue-rotate(160deg) saturate(1.9) brightness(1.45)', 'sepia(.75) saturate(2.4) brightness(1.5)'];
