// Las tres clases de personaje: Arquero, Caballero y Mago. Todos pueden usar todo; a cada uno le rinde más lo suyo y lo encuentra más seguido.
// `con`: una habilidad que solo cuenta con esa familia de arma en la mano (arco, espada, baston) o con eso en la otra (escudo, carcaj, grimorio).
// Los números suman lo mismo que en RASGOS, más estos: filo (daño del arma, no de los poderes), poder (daño de los poderes),
// freno (parte de cada golpe que ataja el escudo) y para (probabilidad de frenar un golpe entero).

export const VOCACIONES = {
  arquero: {
    nombres: { el: 'Arquero', ella: 'Arquera' }, familia: 'arco', arma: 'arco', mano: 'carcaj',
    lema: 'Pega primero, desde lejos, y no se queda quieto.',
    ventajas: ['Con arco tira 25 % más rápido y llega media casilla más lejos.', 'Con arco camina 8 % más rápido.', 'Encuentra más seguido arcos, carcajes y ropa de cazador.'],
    contra: 'Con arco no hay escudo: no puede cubrirse y cada golpe le duele más.',
    da: [{ con: 'arco', cadencia: 0.25, largo: 0.5, velocidad: 0.08 }],
  },
  caballero: {
    nombres: { el: 'Caballero', ella: 'Caballera' }, familia: 'espada', arma: 'espada', mano: 'escudo',
    lema: 'Se planta adelante y aguanta lo que venga.',
    ventajas: ['Con espada hace 25 % más de daño.', 'Con escudo frena 10 % más de cada golpe, y 1 de cada 10 lo para entero.', 'Encuentra más seguido espadas, escudos y armadura pesada.'],
    contra: 'Pega de cerca: para lastimar tiene que meterse en la pelea.',
    da: [{ con: 'espada', filo: 0.25 }, { con: 'escudo', freno: 0.1, para: 0.1 }],
  },
  mago: {
    nombres: { el: 'Mago', ella: 'Maga' }, familia: 'baston', arma: 'baston', mano: 'grimorio',
    lema: 'Su fuerza está en los poderes.',
    ventajas: ['Con bastón sus poderes hacen 30 % más de daño.', 'Con bastón sus chispas pegan 20 % más fuerte.', 'Encuentra más seguido bastones, grimorios y túnicas.'],
    contra: 'Con grimorio no lleva escudo, y cada poder le gasta el ki, que es también la fuerza de sus golpes.',
    da: [{ con: 'baston', poder: 0.3, filo: 0.2 }],
  },
};
export const SEXOS = ['el', 'ella'];
export const FAMILIAS = { arco: 'Arcos', espada: 'Espadas', baston: 'Bastones' };

// Qué lleva en la otra mano (la ranura `escudo`). Un escudo no va con arco; un carcaj solo sirve con arco, y un grimorio, con bastón.
// `porGrado`: lo que suma cada nivel de la pieza. El escudo suma lo suyo al cubrirse, como siempre.
export const MANOS = {
  escudo: { nombre: 'Escudo', noVa: 'arco', aviso: 'Con arco no se usa escudo: no cuenta' },
  carcaj: { nombre: 'Carcaj', va: 'arco', aviso: 'Solo cuenta con un arco en la mano', porGrado: { cadencia: 0.03 },
    niveles: ['Manojo de flechas', 'Carcaj de cuero', 'Carcaj herrado', 'Carcaj de acero', 'Carcaj rúnico', 'Carcaj de brasa', 'Carcaj de luz', 'Carcaj celestial'] },
  grimorio: { nombre: 'Grimorio', va: 'baston', aviso: 'Solo cuenta con un bastón en la mano', porGrado: { poder: 0.04 },
    niveles: ['Hojas sueltas', 'Cuaderno de tapas duras', 'Libro herrado', 'Libro de cerrojo', 'Grimorio rúnico', 'Grimorio de brasa', 'Grimorio de luz', 'Grimorio celestial'] },
};
export const SIN_ESCUDO = 0.25; // lo que frena de cada golpe quien no lleva escudo, esquivando

// La ropa de cada clase (`pieza.de`): cómo se llama cada prenda, de qué es según su nivel, y lo que suma además de lo de siempre.
const alto = ['de runas', 'de brasa', 'de luz', 'celestial'];
export const ROPA = {
  arquero: { da: { con: 'arco', cadencia: 0.03 }, texto: 'De cazador: con arco, +3 % de golpes por segundo.',
    prendas: { armadura: 'Jubón', casco: 'Capucha', guantes: 'Mitones de tiro', rodilleras: 'Polainas', botas: 'Abarcas', amuleto: 'Pluma' },
    niveles: ['de arpillera', 'de cuero crudo', 'de cuero curtido', 'de malla fina', ...alto] },
  caballero: { da: { con: 'espada', filo: 0.04 }, texto: 'De armas: con espada, +4 % de daño.',
    prendas: { armadura: 'Coraza', casco: 'Yelmo', guantes: 'Manoplas', rodilleras: 'Quijotes', botas: 'Escarpes', amuleto: 'Blasón' },
    niveles: ['de lata', 'de bronce', 'de hierro', 'de acero', ...alto] },
  mago: { da: { con: 'baston', poder: 0.04 }, texto: 'De mago: con bastón, +4 % de daño de los poderes.',
    prendas: { armadura: 'Túnica', casco: 'Sombrero', guantes: 'Mangas', rodilleras: 'Calzas', botas: 'Babuchas', amuleto: 'Talismán' },
    niveles: ['de retazos', 'de lana', 'de lino', 'de seda', ...alto] },
};

// Con qué peso sale cada cosa en el botín. propio: lo de su clase; neutro: lo de cualquiera; ajeno: lo de las otras dos.
// ropa: la parte de las prendas que salen de una clase; de esas, `ropaPropia` son de la suya. afin: las habilidades que piden otra arma que la que lleva.
export const SUERTE_CLASE = { propio: 4, neutro: 1, ajeno: 0.35, sinClase: { mano: 0.25 }, ropa: 0.55, ropaPropia: 0.8, ropaSinClase: 0.3 };

// Las habilidades nuevas, por ranura. `solo`: en qué clase de pieza puede salir.
const arco = { con: 'arco' }; const espada = { con: 'espada' }; const baston = { con: 'baston' }; const escudo = { con: 'escudo' };
export const RASGOS_CLASE = {
  arma: {
    perforante: { ...arco, solo: 'arco', nombre: 'Perforante', texto: 'Cada flecha atraviesa a 1 enemigo más.', blancos: 1 },
    tensa: { ...arco, solo: 'arco', nombre: 'De cuerda tensa', texto: 'Llega 1 casilla más lejos.', largo: 1 },
    gemela: { ...arco, solo: 'arco', nombre: 'De mano rápida', texto: '+30 % de flechas por segundo.', cadencia: 0.3 },
    filosa: { ...espada, solo: 'espada', nombre: 'Filosa', texto: '+25 % de daño de la espada.', filo: 0.25 },
    defensora: { ...espada, solo: 'espada', nombre: 'Defensora', texto: 'Para entero 1 golpe de cada 12, y suma 10 % de daño de la espada.', para: 0.08, filo: 0.1 },
    sabia: { ...baston, solo: 'baston', nombre: 'Sabia', texto: '+22 % de daño de los poderes.', poder: 0.22 },
    resonante: { ...baston, solo: 'baston', nombre: 'Resonante', texto: 'Los poderes se recargan 15 % antes.', espera: -0.15 },
    bifida: { ...baston, solo: 'baston', nombre: 'Bífida', texto: 'La chispa salta a 1 enemigo más.', blancos: 1 },
  },
  armadura: {
    acechante: { ...arco, nombre: 'Acechante', texto: 'Con arco: +12 % de golpes por segundo y lo descubren desde 15 % más cerca.', cadencia: 0.12, sigilo: 0.15 },
    blasonada: { ...espada, nombre: 'Blasonada', texto: 'Con espada: +12 % de daño y +10 % de vida.', filo: 0.12, vida: 0.1 },
    bordada: { ...baston, nombre: 'Bordada', texto: 'Con bastón: +14 % de daño de los poderes y +8 % de ki.', poder: 0.14, ki: 0.08 },
  },
  amuleto: {
    halcon: { ...arco, nombre: 'Del halcón', texto: 'Con arco: +15 % de daño y llega un tercio de casilla más lejos.', filo: 0.15, largo: 0.33 },
    leon: { ...espada, nombre: 'Del león', texto: 'Con espada: +20 % de daño.', filo: 0.2 },
    luna: { ...baston, nombre: 'De la luna', texto: 'Con bastón: +20 % de daño de los poderes.', poder: 0.2 },
  },
  casco: {
    ojeador: { ...arco, nombre: 'De ojeador', texto: 'Con arco: llega media casilla más lejos.', largo: 0.5 },
    visera: { ...escudo, nombre: 'Con visera', texto: 'Con escudo: para entero 1 golpe de cada 20 y frena 3 % más.', para: 0.05, freno: 0.03 },
    erudito: { ...baston, nombre: 'Erudito', texto: 'Con bastón: los poderes se recargan 12 % antes.', espera: -0.12 },
  },
  guantes: {
    tirador: { ...arco, nombre: 'De tirador', texto: 'Con arco: +20 % de golpes por segundo.', cadencia: 0.2 },
    esgrima: { ...espada, nombre: 'De esgrima', texto: 'Con espada: +20 % de daño.', filo: 0.2 },
    canalizan: { ...baston, nombre: 'Que canalizan', texto: 'Con bastón: +16 % de daño de los poderes.', poder: 0.16 },
  },
  rodilleras: {
    trote: { ...arco, nombre: 'De trote', texto: 'Con arco: camina 14 % más rápido.', velocidad: 0.14 },
    guardia: { ...escudo, nombre: 'De guardia', texto: 'Con escudo: frena 5 % más de cada golpe.', freno: 0.05 },
    vigilia: { ...baston, nombre: 'De vigilia', texto: 'Con bastón: recupera ki 45 % más rápido.', recargaKi: 0.45 },
  },
  botas: {
    rastro: { ...arco, nombre: 'De rastreo', texto: 'Con arco: +10 % de golpes por segundo y camina 6 % más rápido.', cadencia: 0.1, velocidad: 0.06 },
    plante: { ...espada, nombre: 'De plante', texto: 'Con espada: +10 % de daño y +6 % de vida.', filo: 0.1, vida: 0.06 },
    flotan: { ...baston, nombre: 'Que flotan', texto: 'Con bastón: +10 % de daño de los poderes, y la oscuridad le gasta 10 % menos de ki.', poder: 0.1, gastoKi: -0.1 },
  },
  escudo: {
    heraldico: { ...escudo, solo: 'escudo', nombre: 'Heráldico', texto: 'Para entero 1 golpe de cada 14.', para: 0.07 },
    muralla: { ...escudo, solo: 'escudo', nombre: 'Muralla', texto: 'Frena 6 % más de cada golpe.', freno: 0.06 },
    repleto: { con: 'carcaj', solo: 'carcaj', nombre: 'Repleto', texto: '+15 % de flechas por segundo.', cadencia: 0.15 },
    emplumado: { con: 'carcaj', solo: 'carcaj', nombre: 'Emplumado', texto: 'Las flechas llegan media casilla más lejos.', largo: 0.5 },
    puntaHierro: { con: 'carcaj', solo: 'carcaj', nombre: 'De punta afilada', texto: '+16 % de daño de las flechas.', filo: 0.16 },
    anotado: { con: 'grimorio', solo: 'grimorio', nombre: 'Anotado', texto: '+16 % de daño de los poderes.', poder: 0.16 },
    sellado: { con: 'grimorio', solo: 'grimorio', nombre: 'Sellado', texto: '+16 % de ki.', ki: 0.16 },
    prohibido: { con: 'grimorio', solo: 'grimorio', nombre: 'Prohibido', texto: 'Los poderes se recargan 12 % antes.', espera: -0.12 },
  },
};
/** Estas ya estaban y solo tienen sentido en un escudo de verdad. */
export const SOLO_ESCUDO = ['macizo', 'espejo'];
/** La pieza del dragón, según lo que le toque a cada uno: mismo poder, otra forma. */
export const MAGICAS_CLASE = { arco: 'Costilla del dragón', baston: 'Vértebra del dragón', carcaj: 'Buche del dragón', grimorio: 'Piel escrita' };

/** Lo que da cada nivel de fusión en las piezas de la otra mano que no son escudo. */
export const FUSION_MANOS = {
  carcaj: [{ texto: '+6 % de golpes por segundo', cadencia: 0.06 }, { texto: '+8 % de daño del arma', filo: 0.08 }, { texto: '+6 % de vida', vida: 0.06 }, { texto: 'Llega un cuarto de casilla más lejos', largo: 0.25 }, { texto: '+12 % de golpes por segundo', cadencia: 0.12 }],
  grimorio: [{ texto: '+8 % de daño de los poderes', poder: 0.08 }, { texto: '+6 % de ki', ki: 0.06 }, { texto: '+6 % de vida', vida: 0.06 }, { texto: 'Los poderes se recargan 6 % antes', espera: -0.06 }, { texto: '+15 % de daño de los poderes', poder: 0.15 }],
};
