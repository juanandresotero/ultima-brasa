// Las hordas: cada tanto una masa entera se junta en lo oscuro, de un solo lado, y viene toda a la vez (reglas/hordas.js).
export const HORDAS = {
  aviso: 10, // segundos entre que se las ve juntarse y que arrancan: el mapa marca por dónde
  primera: { 1: 25, 2: 300 }, // después de que aparece Ascua; al llegar al segundo mundo, con todo por construir, bastante más
  respiro: 25, // después de algo que no la dejaba venir: la calma, la piedra, Ella
  cada: 285, // de respiro, desde que cayó la anterior
  aguante: 260, // si a los tantos segundos queda alguno perdido por ahí, ya no cuenta como ataque
  margen: 9, porCasilla: 1.5, // casillas más allá de tu luz, y qué tan apretados vienen (la marea de la piedra, 3)
  velocidad: 1.1, varia: 0.14, ve: 2.5, // caminan casi al mismo paso; descubren al héroe recién de cerca
  // Cuántos vienen según la misión, por episodio. La primera es la 3: la de después de encontrar a Ascua.
  cuantos: { 1: { 3: 20, 4: 30, 5: 44, 6: 64, 7: 86, 8: 106, 9: 128, 10: 150 }, 2: { 1: 60, 2: 80, 3: 105, 4: 130, 5: 155, 6: 175, 7: 195, 8: 215 } },
  crece: 0.12, tope: 3, // cada una de la misma misión trae más que la anterior, hasta la tercera repetida
  // Solos son más blandos que uno suelto: lo que pesa es que son muchos. `vida` y `fuerza`: contra uno común, al empezar y lo que suman con cada misión.
  vida: [0.4, 0.06], fuerza: [0.6, 0.04], alNucleo: 0.07, // y al Núcleo le pegan solo esa parte: vienen por todas tus luces
  // De qué están hechas: cuánto pesa cada uno, y desde qué misión se suma.
  partes: { comun: [5, 0], rapido: [2.5, 0], blindado: [2.2, 5], explosivo: [1, 6], corredor: [1.5, 3], escupidor: [1.2, 4], espinoso: [0.8, 5], chispero: [0.8, 7] },
  premio: { madera: 6, piedra: 6, hierro: 2, cristal: 0.5 }, // por cada uno que vino
};
