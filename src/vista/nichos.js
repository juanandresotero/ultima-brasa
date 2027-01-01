// El cuerpo del héroe como un retablo de hierro: una sola chapa labrada, con el sol apagado grabado, y en ella un nicho para cada pieza, con la forma de lo que guarda.

/** La silueta de cada nicho, en un cuadro de 100 x 100 que se estira a la medida del hueco. */
const FORMAS = {
  casco: 'M0 96 V44 C0 18 30 13 50 0 C70 13 100 18 100 44 V96 L94 100 H6Z', // ojiva
  amuleto: 'M50 0 C78 0 100 22 100 50 C100 78 78 100 50 100 C22 100 0 78 0 50 C0 22 22 0 50 0Z', // medallón
  arma: 'M0 97 V17 C3 8 31 6 50 0 C69 6 97 8 100 17 V97 L93 100 H7Z', // ventana alta
  armadura: 'M0 11 C10 10 17 6 21 0 C38 5 62 5 79 0 C83 6 90 10 100 11 V42 C93 52 93 62 98 74 L90 100 H10 L2 74 C7 62 7 52 0 42Z', // torso: hombros, cuello y cintura
  escudo: 'M0 7 C20 8 38 5 50 0 C62 5 80 8 100 7 V80 C96 91 70 95 50 100 C30 95 4 91 0 80Z', // escudo
  guantes: 'M0 10 L10 0 H90 L100 10 V90 L90 100 H30 L0 78Z',
  rodilleras: 'M0 13 L14 0 H86 L100 13 V72 C92 91 70 95 50 100 C30 95 8 91 0 72Z',
  botas: 'M0 10 L10 0 H90 L100 10 V78 L70 100 H10 L0 90Z',
};
const MARCO = ['sombra', 'hierro', 'luz', 'hondo', 'filo']; // de afuera hacia adentro: los trazos que hacen el relieve

const pieza = (d, clase) => `<svg class="${clase}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${MARCO.map((c) => `<path class="${c}" d="${d}"/>`).join('')}</svg>`;

export const nicho = (ranura) => pieza(FORMAS[ranura], 'nicho');

const RAYOS = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2;
  const en = (r) => `${(50 + Math.cos(a) * r).toFixed(1)} ${(44 + Math.sin(a) * r * 0.72).toFixed(1)}`;
  return `M${en(20)}L${en(i % 2 ? 47 : 62)}`;
}).join('');
const CHAPA = 'M0 11 L5 7 H27 C31 2 42 1.500 50 0 C58 1.500 69 2 73 7 H95 L100 11 V96 L95 100 H5 L0 96Z';
/** La chapa donde van todos los nichos. */
export const RETABLO = `<div class="retablo">${pieza(CHAPA, 'chapa')}<svg class="rayos" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${RAYOS}"/></svg>${'<u></u>'.repeat(4)}</div>`;
