// La llama encapsulada: lo que hace crecer un arma que ya es lo mejor que hay. Del acto dos en adelante (reglas/imbuir.js).
// desde: el acto en que empiezan a aparecer llamas y residuos. residuos: los que gasta cada imbuida; los dejan las reliquias al romperlas.
// lejos y cerca: a cuántas casillas del Núcleo, como mucho y como poco, se puede poner el altar. 
// equipo: todo lo puesto tiene que ser reliquia ancestral, y el arma de nivel 8. Del resto se perdonan `flojas` piezas de nivel 7, y `fusionadas` más si están en +5.
// espera: con el equipo listo, segundos hasta que el primer enemigo que venza suelte la primera llama, segura, y el altar. jefe: la suerte de que un jefe suelte otra. tope: las que da un juego entero.
// parte: cuánto del golpe vale lo que agrega la veta, según las veces que se imbuyó.
export const IMBUIR = { desde: 2, residuos: 3, lejos: 30, cerca: 3, equipo: { flojas: 2, fusionadas: 2 }, espera: 150, jefe: 0.25, tope: 3, parte: [0.5, 0.75, 1] };

// El cofre de la base (reglas/cofre.js): hileras de 14 casillas, y a cuántas del Núcleo tiene que estar el héroe para usarlo.
export const COFRE = { hileras: 7, lejos: 30 };

// La veta que despierta la llama en cada arma: una por familia, o la suya si no tiene. Los que pegan de más son los que alcanza esa arma, nunca los de su mismo golpe salvo que se diga.
// masLejos y radio: casillas. cerca: hasta dónde salta la chispa gemela. giro: grados entre flecha y flecha. ancho: lo que abarca cada una. arde: por segundo, como parte del golpe.
export const VETAS = {
  espada: { nombre: 'Hoja fantasma', texto: 'Después de cada golpe, una espada de luz sigue de largo y corta a los que están una casilla más allá', masLejos: 1 },
  baston: { nombre: 'Chispa gemela', texto: 'Tira dos chispas: la segunda busca a otro que esté cerca y, si no hay, va al mismo', cerca: 3 },
  arco: { nombre: 'Tres flechas', texto: 'Cada tiro sale con dos flechas más, una a cada lado', giro: 10, ancho: 0.3 },
  hacha: { nombre: 'Filo encendido', texto: 'Lo que corta queda ardiendo 4 segundos', arde: 0.6, dura: 4 },
  mazo: { nombre: 'Onda de fuego', texto: 'Cada mazazo revienta en una onda que lastima a los de alrededor y los deja quietos', radio: 2.2, aturde: 0.6 },
  pica: { nombre: 'Punta de luz', texto: 'El puntazo sigue de largo y atraviesa hasta a dos de los que vienen atrás', masLejos: 1.5, ancho: 0.5, cuantos: 2 },
  daga: { nombre: 'Doble filo', texto: 'Cada puñalada se repite al instante' },
};
