// Lo que cambia según la clase del héroe y lo que lleva en las manos: qué cuenta, qué suma y qué le toca en el botín.
import { ARMAS, MANOS, ROPA, SUERTE_CLASE as S, VOCACIONES } from '../datos.js';
import { azar } from './azar.js';

export const armaEnMano = (piezas) => ARMAS[piezas.arma?.clase ?? 'espada'];
/** Qué lleva en la otra mano: 'escudo', 'carcaj' o 'grimorio'. Sin nada, cuenta como la tapa de barril de siempre. */
export const enLaOtra = (piezas) => piezas.escudo?.clase ?? 'escudo';
/** ¿Sirve eso en la otra mano con esa arma? */
export const vaCon = (mano, familia) => (MANOS[mano].va ? MANOS[mano].va === familia : MANOS[mano].noVa !== familia);
/** ¿Está usando un escudo? Con arco nunca; con grimorio en uso, tampoco. Si lo que lleva no va con su arma, usa la tapa de barril. */
export function conEscudo({ piezas }) {
  const [mano, { familia }] = [enLaOtra(piezas), armaEnMano(piezas)];
  return vaCon('escudo', familia) && (mano === 'escudo' || !vaCon(mano, familia));
}
/** ¿Le sirve esa pieza con el arma que lleva? Solo importa en la otra mano. */
export const sirveAhora = ({ piezas }, pieza) => pieza.ranura !== 'escudo' || vaCon(pieza.clase ?? 'escudo', armaEnMano(piezas).familia);
/** Por qué no cuenta lo que lleva en la otra mano, o null si cuenta. */
export const noCuenta = ({ piezas }) => (piezas.escudo && !vaCon(enLaOtra(piezas), armaEnMano(piezas).familia) ? MANOS[enLaOtra(piezas)].aviso : null);

/** ¿Vale esa habilidad con lo que lleva? Algunas piden una familia de arma, o algo en la otra mano. */
export function rige(x, piezas) {
  if (!x.con) return true;
  const { familia } = armaEnMano(piezas);
  return x.con === familia || (x.con === enLaOtra(piezas) && vaCon(x.con, familia));
}

/** Lo que suma por su clase y por la ropa de clase que lleva puesta. */
export const deClase = ({ vocacion, piezas }) => [...(VOCACIONES[vocacion]?.da ?? []), ...Object.values(piezas).filter((p) => p?.de).map((p) => ROPA[p.de].da)];

// ---------- El botín ----------
/** Sortea uno de la lista según su peso. */
export function sortearPeso(estado, lista, peso) {
  let n = azar(estado) * lista.reduce((t, x) => t + peso(x), 0);
  return lista.find((x) => (n -= peso(x)) < 0) ?? lista.at(-1);
}
const pesoDe = (h, familia) => (!familia || !h?.vocacion ? S.neutro : VOCACIONES[h.vocacion].familia === familia ? S.propio : S.ajeno);

export const sortearArma = (estado) => sortearPeso(estado, Object.keys(ARMAS), (a) => pesoDe(estado.heroe, ARMAS[a].familia));
/** Lo que sale para la otra mano. Quien no eligió clase sigue encontrando sobre todo escudos. */
export function sortearMano(estado) {
  const suya = VOCACIONES[estado.heroe?.vocacion]?.mano;
  return sortearPeso(estado, Object.keys(MANOS), (m) => (suya ? (m === suya ? S.propio : S.ajeno) : m === 'escudo' ? 1 : S.sinClase.mano));
}
/** Cuánto pesa una habilidad en el sorteo: las que piden otra arma que la suya salen poco. */
export function pesoRasgo(h, { con }) {
  if (!con) return S.neutro;
  const suya = VOCACIONES[h?.vocacion];
  const mia = suya ? con === suya.familia || con === suya.mano : Boolean(h) && rige({ con }, h.piezas);
  return mia ? S.propio / 2 : S.ajeno;
}
/** De qué clase es una prenda, o undefined si es de cualquiera. */
export function sortearRopa(estado) {
  const suya = estado.heroe?.vocacion;
  if (azar(estado) >= (suya ? S.ropa : S.ropaSinClase)) return undefined;
  const todas = Object.keys(ROPA);
  return sortearPeso(estado, todas, (v) => (!suya ? 1 : v === suya ? S.ropaPropia : (1 - S.ropaPropia) / (todas.length - 1)));
}

/** El héroe con lo que se eligió al crearlo. Con clase, arranca con su arma y lo de su otra mano. */
export function vestir(h, { vocacion, sexo, nombre } = {}) {
  if (sexo) h.sexo = sexo;
  if (nombre) h.nombre = nombre;
  if (!VOCACIONES[vocacion]) return h;
  h.vocacion = vocacion;
  for (const p of equipoInicial(vocacion)) h.piezas[p.ranura] ??= p;
  return h;
}
/** Las piezas con las que empieza cada clase. */
export function equipoInicial(vocacion, grado = 1) {
  const { arma, mano } = VOCACIONES[vocacion];
  return [{ ranura: 'arma', grado, clase: arma }, { ranura: 'escudo', grado, ...(mano !== 'escudo' && { clase: mano }) }];
}
export const nombreVocacion = ({ vocacion, sexo }) => VOCACIONES[vocacion]?.nombres[sexo ?? 'el'] ?? null;
