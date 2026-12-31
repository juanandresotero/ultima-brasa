// La mutación de cada torre, muro y puerta: se paga una sola vez, con muchas piedras de meteoro, y le da algo raro que ninguna otra tiene. Igual que las del héroe (LEGADO.muta).
// Los cinco grados (MUTACIONES, en datos-torres.js) son otra cosa: se pagan con brasas y solo suben números.
// `suma`: con qué atributo le llega a la torre. Lo que hace cada uno está en reglas/rarezas.js; los que ya existían (marca, gemas, revienta), en combate.js.
import { TORRES } from './datos-torres.js';

const PRECIO_MURO = 12;
/** Cuanto más cara la torre, más piedras: 8, 10 o 12. */
const piedrasDe = (tipo) => { const t = TORRES[tipo]; return !t ? PRECIO_MURO : (t.precio ?? 0) < 350 ? 8 : t.precio < 520 ? 10 : 12; };

export const RAREZAS = {
  flechas: { nombre: 'Flechas de fuego', texto: 'Al que tocan queda prendido 3 segundos, y mientras arde pega un 30 % más flojo.', suma: { quema: 4, debilita: 0.3 } },
  cuartel: { nombre: 'Sangre de tiniebla', texto: 'La oscuridad se les mete por los poros y los músculos les responden: corren un 70 % más rápido, y lejos de la luz cuidan la misma zona que con luz.', suma: { ligero: 0.7 } },
  canon: { nombre: 'Charco caluroso', texto: 'Donde pega, el suelo queda hirviendo 2 segundos: todo lo que lo pisa anda a la mitad.', suma: { calor: 0.5 } },
  hielo: { nombre: 'Muerte blanca', texto: 'El que muere tocado por su frío, lo mate quien lo mate, deja 4 segundos de hielo en el piso que frena a los que vienen atrás.', suma: { escarcha: 0.55 } },
  brasero: { nombre: 'Humo espeso', texto: 'Adentro de su calor no se ve nada: los monstruos pegan un 40 % más flojo.', suma: { debilita: 0.4 } },
  esporas: { nombre: 'Contagio', texto: 'El envenenado que muere, lo mate quien lo mate, les pasa el veneno a 3 que tenga cerca.', suma: { contagia: 3 } },
  tesla: { nombre: 'Nube cargada', texto: 'Cada seis rayos junta uno gordo: pega el doble y deja quietos por 1 segundo a todos los que toca.', suma: { nubarron: 6 } },
  fuelle: { nombre: 'Vendaval', texto: 'Una de cada tres ráfagas los tira al piso: quedan 1 segundo sin moverse.', suma: { vendaval: 3 } },
  sierra: { nombre: 'Hambre de carne', texto: 'Cada muerte la enloquece: durante 4 segundos corta un 60 % más rápido.', suma: { frenesi: 0.6 } },
  catapulta: { nombre: 'Piedra de lava', texto: 'En cada lugar donde rebota deja 3 segundos de lava, que quema al que la pisa.', suma: { lava: 7 } },
  brea: { nombre: 'Brea con hambre', texto: 'El charco come: cada monstruo que muere adentro lo agranda y lo hace durar 2 segundos más.', suma: { hambre: 0.12 } },
  zarza: { nombre: 'Savia para todos', texto: 'Con cada muerte cura un 8 % de su vida a todo lo construido a 3 casillas.', suma: { savia: 0.08 } },
  ballesta: { nombre: 'Virote del verdugo', texto: 'Si mata, el tiro siguiente sale un tercio antes.', suma: { verdugo: 0.67 } },
  arpon: { nombre: 'Anzuelo maldito', texto: 'Al que engancha le queda el anzuelo clavado: durante 3 segundos todos le hacen un 25 % más de daño.', suma: { marca: 0.25, marcaDura: 3 } },
  guillotina: { nombre: 'Espanto', texto: 'Cuando cae una cabeza, los que lo ven de cerca quedan 1 segundo duros del susto.', suma: { espanto: 1 } },
  mortero: { nombre: 'Bomba de aurora', texto: 'Una de cada cuatro bombas deja un claro de luz por 5 segundos, aunque caiga en lo más oscuro.', suma: { aurora: 4 } },
  cuervos: { nombre: 'Cuervos ladrones', texto: 'Uno de cada ocho monstruos que matan traía algo brillante: te lo dejan en cristal.', suma: { gemas: 0.125 } },
  molinete: { nombre: 'Balas hormiga', texto: 'La luz se les mete adentro. Uno de cada cinco que mata no muere común: explota en una luz grande que dura 5 segundos.', suma: { hormiga: 5 } },
  minera: { nombre: 'Minas gemelas', texto: 'La mitad de las veces, donde explota una mina ya había otra esperando abajo.', suma: { gemela: 0.5 } },
  espejo: { nombre: 'Cuerpo de vidrio', texto: 'Al que derrite lo hace estallar: los pedazos lastiman a los que tiene al lado.', suma: { revienta: 6 } },
  campana: { nombre: 'Canto de cuna', texto: 'Cada campanada, además, cura un 2 % de su vida a todo lo construido que la oye.', suma: { arrulla: 0.02 } },
  ojo: { nombre: 'Mirada heredada', texto: 'Cuando muere un marcado, lo mate quien lo mate, la marca salta a los 2 más cercanos.', suma: { hereda: 2 } },
  prisma: { nombre: 'Luz partida', texto: 'Uno de cada tres rayos se abre en tres. Los de los costados pegan la mitad.', suma: { partida: 3 } },
  alambique: { nombre: 'Oro del pobre', texto: 'Lo que vence deja además 1 de hierro.', suma: { hierro: 1 } },
  cohetes: { nombre: 'El gordo', texto: 'El último cohete de cada andanada es enorme: el triple de daño y casi el doble de explosión.', suma: { gordo: 3 } },
  cerbatana: { nombre: 'Sangre que llama', texto: 'El que muere sangrando, lo mate quien lo mate, le pasa todas sus heridas al más cercano.', suma: { llama: 1 } },
  trabuco: { nombre: 'A quemarropa', texto: 'Al que le tira pegado, a menos de casilla y media, lo deja quieto medio segundo largo.', suma: { bocajarro: 0.6 } },
  boleadoras: { nombre: 'Enredo', texto: 'Al caer arrastra a otros 2 que tenga al lado: también quedan en el piso.', suma: { enreda: 2 } },
  rompecorazas: { nombre: 'Temblor', texto: 'Uno de cada tres mazazos hace temblar el piso: lastima y voltea a todos los de alrededor.', suma: { temblor: 3 } },
  repetidora: { nombre: 'Virote que vuelve', texto: 'La mitad de las veces que mata recupera el virote, y lo tira enseguida.', suma: { vuelve: 0.5 } },
  grilletes: { nombre: 'Condena compartida', texto: 'Si muere uno de la cadena, lo mate quien lo mate, los otros pierden un quinto de lo que era su vida.', suma: { condena: 0.2 } },
  arcoLargo: { nombre: 'Flecha sin fin', texto: 'Si mata, la flecha sigue de largo: lo que le sobró de daño se lo lleva el siguiente.', suma: { sigue: 1 } },
  muro: { nombre: 'Terquedad', texto: 'Cuando tendría que caer no cae: se queda con un tercio de la vida. Una vez cada 45 segundos.', suma: { terco: 0.34 } },
  puerta: { nombre: 'Portazo', texto: 'Uno de cada cinco golpes que recibe lo devuelve: tira para atrás al que le pegó y lo deja quieto 1 segundo.', suma: { portazo: 0.2 } },
  muroPuas: { nombre: 'Púas que quedan', texto: 'Al que le pega se le quiebra una púa adentro, y sangra. Se juntan hasta 5.', suma: { clava: 3 } },
  muroHierro: { nombre: 'Hierro al rojo', texto: 'El que lo toca se quema las manos 3 segundos, y pega un 25 % más flojo.', suma: { alRojo: 6, flojos: 0.25 } },
};
for (const [tipo, r] of Object.entries(RAREZAS)) r.piedras = piedrasDe(tipo);
