// Las diez piezas del juego. Cada una se toca por pasos: `tocar(b, i, t, tension)` recibe la banda, qué paso es y cuándo suena.
// `tension` va de 0 a 1 y cambia el arreglo: en las tranquilas apaga la melodía y trae voces graves y un latido; en las de pelea suma
// tambores, metales y fuerza. Así una misma pieza suena distinto con dos monstruos que con cuarenta.
// paso: segundos que dura cada uno. nivel: volumen de la pieza. fondo: cuánto suenan el zumbido, la nota agria y el viento.
// entra: segundos que tarda en aparecer. urge: cuanto más alto, más manda; una pieza entra al instante sobre otra que urge menos.
const azar = (n) => Math.random() < n;
const una = (lista) => lista[Math.floor(Math.random() * lista.length)];
const acorde = (acordes, i, cada) => acordes[Math.floor(i / cada) % acordes.length];

/** Toca una melodía escrita como [paso, nota, cuántos pasos dura]. */
function melodia(notas, largo, i, suena) {
  for (const [en, nota, dura] of notas) if (en === i % largo) suena(nota, dura);
}
const vuelta = (i, largo) => Math.floor(i / largo);

export const TEMAS = {
  // La portada: la menor, arpa y una melodía que parece un cuento viejo.
  portada: { nombre: 'La última brasa', cuando: 'En la portada', paso: 0.38, nivel: 0.9, entra: 2, urge: 0, fondo: { zumbido: 0.35, viento: 0.6 },
    tocar(b, i, t) {
      const [raiz, ...voces] = acorde([[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]], i, 8);
      if (i % 8 === 0) { b.cuerdas(t, voces, 3.1, 0.035); b.bajo(t, raiz, 2.8, 0.13, 260); }
      b.pulso(t, voces[[0, 1, 2, 1, 0, 2, 1, 2][i % 8]] + (i % 8 > 3 ? 12 : 0), 1.1, 0.07);
      if (vuelta(i, 64) % 2) melodia([[0, 76, 6], [6, 74, 2], [8, 72, 6], [14, 74, 2], [16, 76, 4], [20, 79, 4], [24, 74, 8], [32, 72, 6], [38, 71, 2], [40, 69, 6], [46, 72, 2], [48, 74, 4], [52, 77, 4], [56, 76, 4], [60, 71, 4]], 64, i, (n, d) => b.flauta(t, n, d * 0.38, 0.1));
    } },

  // La base tranquila: cálida y con aire. Suena horas, así que deja muchos silencios.
  hogar: { nombre: 'Alrededor del fuego', cuando: 'La base está tranquila', paso: 0.42, nivel: 1.25, entra: 3, urge: 0, fondo: { zumbido: 0.3, viento: 0.5 },
    tocar(b, i, t, tension) {
      const [raiz, ...voces] = acorde([[41, 57, 60, 64], [36, 55, 60, 64], [38, 57, 60, 65], [45, 55, 60, 64]], i, 16);
      if (i % 16 === 0) { b.cuerdas(t, voces, 6.2, 0.03, 700); b.bajo(t, raiz, 5, 0.09, 220); }
      const v = vuelta(i, 64) % 3;
      if (v !== 2 && [0, 3, 6, 10].includes(i % 16)) b.pulso(t, voces[(i * 5) % 3] + 12, 1.8, 0.06, 'triangle', 0.6);
      if (tension > 0.12 && i % 32 === 8) b.coro(t, [raiz + 12, raiz + 19], 7, 0.04 + tension * 0.1); // algo se acerca: voces graves debajo
      if (v === 1 && tension < 0.2) melodia([[2, 84, 1], [6, 81, 1], [8, 79, 1], [18, 76, 1], [22, 79, 1], [34, 81, 1], [38, 77, 1], [40, 76, 1], [50, 72, 1], [54, 74, 1], [56, 76, 1]], 64, i, (n) => b.campana(t, n, 0.035));
      if (tension > 0.05 && i % 3 === 0) b.latido(t, 0.1 + tension * 0.4);
    } },

  // Lejos de casa: paso de caminata, tambor de mano y una flauta que mira para todos lados.
  viaje: { nombre: 'Lejos de casa', cuando: 'El héroe se aleja de la base', paso: 0.29, nivel: 1, entra: 2.5, urge: 0, fondo: { zumbido: 0.25, viento: 1 },
    tocar(b, i, t, tension) {
      const [raiz, ...voces] = acorde([[38, 57, 62, 65], [36, 55, 60, 64], [43, 55, 59, 62], [38, 57, 62, 65]], i, 16);
      if (i % 16 === 0) b.cuerdas(t, voces, 4.4, 0.026, 800);
      if (i % 2 === 0) b.bajo(t, raiz + [0, 7, 12, 7, 0, 7, 10, 7][(i / 2) % 8], 0.42, 0.11, 380);
      if ([0, 6, 8, 14].includes(i % 16)) b.timbal(t, 43, (i % 8 ? 0.1 : 0.17) * (1 + tension));
      if (i % 2) b.platillo(t, 0.035);
      if (tension > 0.15 && i % 32 === 8) b.coro(t, [raiz + 12, raiz + 18], 6, 0.03 + tension * 0.09);
      if (vuelta(i, 64) % 2 && tension < 0.25) melodia([[0, 74, 4], [4, 77, 2], [6, 76, 2], [8, 74, 6], [16, 72, 4], [20, 76, 4], [24, 79, 6], [32, 83, 4], [36, 81, 2], [38, 79, 2], [40, 74, 6], [48, 77, 3], [51, 76, 3], [54, 72, 2], [56, 74, 7]], 64, i, (n, d) => b.flauta(t, n, d * 0.29, 0.085));
      if (tension > 0.1 && i % 4 === 0) b.latido(t, 0.08 + tension * 0.4);
    } },

  // A oscuras: no hay ritmo donde apoyarse. Notas que chocan, voces lejanas y el corazón.
  tiniebla: { nombre: 'Donde no llega la luz', cuando: 'El héroe camina a oscuras', paso: 0.5, nivel: 1, entra: 1.2, urge: 1, fondo: { zumbido: 1, agria: 1, viento: 1.2 },
    tocar(b, i, t, tension) {
      if (i % 24 === 4) b.coro(t, una([[45, 46, 52], [44, 45, 51], [45, 51, 52]]), 8, 0.08 + tension * 0.08);
      if (tension > 0.6 && i % 12 === 0) b.timbal(t, 33, 0.12 + tension * 0.2); // ya lo rodean: un tambor lejano
      if (azar(0.08 + tension * 0.1)) { const n = una([57, 58, 60, 64, 65, 69, 70, 72, 75, 76]); b.flauta(t, n, 3.5, 0.06); if (azar(0.35)) b.flauta(t + 0.7, n + 1, 3, 0.045); }
      if (azar(0.04)) b.campana(t, una([39, 45, 51]), 0.09, 5);
      if (azar(0.05)) b.aire(t, 1.6, 300 + Math.random() * 900, 0.05);
      if (i % 3 === 0) b.latido(t, 0.16 + tension * 0.35);
    } },

  // Viene una tanda grande: tambores de marcha y un bajo que insiste.
  ataque: { nombre: 'A las murallas', cuando: 'Atacan la base', paso: 0.27, nivel: 0.8, entra: 0.3, urge: 3, golpe: true, fondo: { zumbido: 0.8 },
    tocar(b, i, t, tension) {
      const [raiz, ...voces] = acorde([[33, 57, 60, 64], [33, 57, 60, 65], [36, 55, 60, 64], [34, 58, 62, 65]], i, 16);
      const a = Math.max(0, (tension - 0.3) / 0.7); // suena desde que hay unos diez encima (0) hasta que son treinta (1)
      const f = 0.55 + 0.45 * a; // con pocos, el bombo espaciado, el bajo y las cuerdas; con muchos, todo
      if ((a > 0.15 ? 'x..x..x.x..x.xx.' : 'x.......x.......')[i % 16] === 'x') b.bombo(t, (i % 8 ? 0.45 : 0.75) * f);
      if (i % 8 === 4) b.caja(t, 0.28 * f);
      if (a > 0.3 && i % 2) b.platillo(t, 0.07);
      if (i % 16 === 0) b.cuerdas(t, voces, 4, 0.04 + a * 0.02, 900 + a * 900);
      b.bajo(t, raiz + (i % 8 === 6 ? 7 : 0), 0.25, (i % 2 ? 0.13 : 0.24) * (0.7 + 0.3 * a), 500 + a * 500);
      b.arco(t, voces[[0, 0, 1, 0, 2, 0, 1, 0][i % 8]] + 12, 0.2, 0.03 + a * 0.04);
      if (vuelta(i, 64) % 2 && a > 0.5) melodia([[0, 69, 3], [3, 72, 1], [4, 76, 6], [12, 74, 2], [14, 72, 2], [16, 77, 6], [22, 76, 2], [24, 72, 6], [32, 79, 4], [36, 76, 2], [38, 72, 2], [40, 67, 6], [48, 70, 4], [52, 74, 4], [56, 73, 7]], 64, i, (n, d) => b.metal(t, n - 12, d * 0.27, 0.075));
    } },

  // Lo enorme: el doble de golpes, acordes que chocan y una sirena.
  marea: { nombre: 'La marea', cuando: 'Viene una marea o algo enorme', paso: 0.2, nivel: 0.47, entra: 0.2, urge: 4, golpe: true, fondo: { zumbido: 1, agria: 1 },
    tocar(b, i, t, tension) {
      const alta = i % 32 >= 16;
      const f = 0.75 + 0.25 * tension;
      if (i % 2 === 0) b.bombo(t, (i % 8 ? 0.6 : 0.95) * f);
      if (i % 4 === 2 || i % 16 === 15) b.caja(t, 0.45 * f);
      if (i % 16 > 11) b.timbal(t, 47 - (i % 4) * 2, 0.4 * f);
      b.bajo(t, (alta ? 34 : 33) + (i % 4 === 3 ? 12 : 0), 0.18, 0.28, 1300);
      if (i % 8 === 0) b.metal(t, alta ? 46 : 45, 1.2, 0.13);
      if (i % 16 === 0) b.coro(t, alta ? [58, 64, 70, 71] : [57, 63, 69, 70], 3, 0.24);
      if (i % 4 === 0) b.arco(t, i % 8 ? 62 : 63, 0.5, 0.07); // dos notas pegadas que no se resuelven: antes era un silbido
    } },

  // La cueva quieta: gotas, un grave larguísimo y casi nada más.
  cueva: { nombre: 'Bajo tierra', cuando: 'El héroe recorre una cueva', paso: 0.6, nivel: 1.1, entra: 1.5, urge: 1, fondo: { zumbido: 0.8, viento: 0.35 },
    tocar(b, i, t, tension) {
      if (i % 16 === 0) b.bajo(t, [33, 34, 31, 33][(i / 16) % 4], 8, 0.12, 180);
      if (azar(0.3)) b.gota(t + Math.random() * 0.4, una([84, 86, 89, 91, 93, 96]), 0.05 + Math.random() * 0.05);
      if (i % 8 === 0 && azar(0.6)) b.campana(t, una([45, 48, 51, 52]), 0.08, 5);
      if (i % 32 === 20) b.coro(t, [45, 52, 57], 7, 0.07);
      if (azar(0.05)) b.flauta(t, una([69, 70, 75, 76]), 3, 0.045);
      if (tension > 0.05 && i % 2 === 0) b.latido(t, 0.12 + tension * 0.4);
    } },

  // Te vieron: tambores que corren y cuerdas cortitas, de a tres.
  persecucion: { nombre: 'Te vieron', cuando: 'Lo persiguen en la cueva o en el cielo', paso: 0.145, nivel: 0.78, entra: 0.2, urge: 3, golpe: true, fondo: { zumbido: 0.3 },
    tocar(b, i, t, tension) {
      const sube = [0, 0, 1, 0, 3, 1][vuelta(i, 24) % 6];
      const f = 0.6 + 0.4 * tension;
      if ([0, 3, 6, 8, 10].includes(i % 12)) b.timbal(t, i % 12 ? 45 : 40, (i % 12 ? 0.32 : 0.6) * f);
      if (tension > 0.3 && i % 12 === 6) b.caja(t, 0.25 * f);
      if (tension > 0.4 && i % 3) b.platillo(t, 0.05);
      b.arco(t, 52 + sube + [0, 12, 0, 1, 12, 0, 0, 12, 0, 4, 3, 1][i % 12], 0.15, 0.09 * f);
      if (i % 6 === 0) b.bajo(t, 28 + sube, 0.7, 0.26 * f, 600);
      if (tension > 0.5 && i % 48 === 24) b.metal(t, 52 + sube, 1.6, 0.1);
      if (tension > 0.5 && i % 48 === 36) b.metal(t, 53 + sube, 1.6, 0.12);
    } },

  // Un jefe despierto: do menor, coro, trompas y tambores enormes. Lenta: pesa.
  jefe: { nombre: 'Cara a cara', cuando: 'Despertó un jefe', paso: 0.24, nivel: 0.8, entra: 0.2, urge: 5, golpe: true, fondo: { viento: 0.4 },
    tocar(b, i, t, tension) {
      const [raiz, ...voces] = acorde([[36, 55, 60, 63], [32, 56, 60, 63], [29, 53, 60, 65], [31, 55, 59, 62]], i, 16);
      const f = 0.7 + 0.3 * tension;
      if (i % 16 === 0) { b.coro(t, voces, 3.8, 0.3 * f); b.cuerdas(t, voces, 3.8, 0.035, 1600); }
      if ([0, 6, 8, 14].includes(i % 16)) b.timbal(t, 36, (i % 8 ? 0.45 : 0.8) * f);
      if (i % 16 === 12 || i % 64 > 59) b.caja(t, 0.4 * f);
      if (i % 2 === 0) b.bajo(t, raiz + (i % 8 === 6 ? 12 : 0), 0.4, 0.24, 700);
      b.arco(t, voces[i % 3] + 12, 0.2, 0.05);
      melodia([[0, 60, 6], [6, 63, 2], [8, 62, 7], [16, 63, 6], [22, 68, 2], [24, 67, 7], [32, 65, 6], [38, 68, 2], [40, 72, 7], [48, 71, 6], [54, 67, 2], [56, 71, 7]], 64, i, (n, d) => b.metal(t, n - 12, d * 0.24, 0.13));
    } },

  // Volvió el sol: re mayor, todo sube.
  amanecer: { nombre: 'Volvió el sol', cuando: 'Después de ganar', paso: 0.34, nivel: 0.85, entra: 3, urge: 0, fondo: { viento: 0.25 },
    tocar(b, i, t) {
      const [raiz, ...voces] = acorde([[38, 57, 62, 66], [37, 57, 61, 64], [35, 59, 62, 66], [43, 55, 59, 62]], i, 8);
      if (i % 8 === 0) { b.cuerdas(t, voces, 2.8, 0.04, 1700); b.bajo(t, raiz, 2.4, 0.12, 320); }
      b.pulso(t, voces[[0, 1, 2, 1][i % 4]] + 12 + (i % 8 > 5 ? 12 : 0), 0.9, 0.055);
      if (i % 32 === 0) b.campana(t, 86, 0.05, 4);
      if (vuelta(i, 64) % 2 === 0) melodia([[0, 74, 3], [3, 78, 1], [4, 81, 4], [8, 80, 2], [10, 78, 2], [12, 76, 4], [16, 78, 3], [19, 81, 1], [20, 83, 4], [24, 79, 4], [28, 78, 2], [30, 76, 2], [32, 81, 6], [38, 83, 2], [40, 85, 6], [48, 86, 6], [54, 83, 2], [56, 79, 4], [60, 81, 4]], 64, i, (n, d) => b.flauta(t, n, d * 0.34, 0.085));
    } },
};
