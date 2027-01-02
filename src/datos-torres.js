// Las 32 torres y sus mutaciones. Regla del equilibrio (29/12/2026): las dos que vienen de entrada, flechas y cañón, son las más flojas (el cuartel no cuenta: no pega, traba);
// de las que se compran, cuanto más cara, más pega: su daño lleva de 5 % (la más barata) a 40 % (la más cara) más que antes de esa regla. Los campos comunes a toda construcción se explican en datos.js.
// disparo: qué mecánica usa (combate.js). prefiere: a quién le apunta primero (por defecto, al más urgente).
// siembra: a cuántas casillas del lugar que se le marcó entierra sus minas.
// El cuartel no dispara: saca `guardia` guerreros (reglas/soldados.js). Su daño, su cadencia y su alcance son los de ellos: lo que pega cada uno,
// cuántas veces por segundo y hasta dónde cuidan. aguante: vida de cada guerrero. bloqueo: lo que su escudo le saca a cada golpe. leva: qué tan rápido se reponen.
export const TORRES = {
  flechas: { nombre: 'Torre de flechas', texto: 'Rápida. Floja contra blindados.', costo: { madera: 30, piedra: 10 }, vida: 100, danio: 6, cadencia: 2, alcance: 5 },
  cuartel: { nombre: 'Cuartel', texto: 'Saca 5 guerreros con espada y escudo. Cuidan la zona y traban a todo lo que entra.', costo: { madera: 50, piedra: 30 }, vida: 180, danio: 6, cadencia: 1, alcance: 4.5, guardia: 5, aguante: 70, bloqueo: 2, leva: 1, disparo: 'guardia' },
  canon: { nombre: 'Cañón', texto: 'Lento, con daño en área.', costo: { madera: 30, piedra: 50 }, vida: 120, danio: 20, cadencia: 0.5, alcance: 6, radio: 1.2 },
  hielo: { precio: 290, nombre: 'Torre de hielo', texto: 'Frena a los enemigos.', costo: { madera: 30, piedra: 30 }, vida: 100, danio: 4, cadencia: 1, alcance: 4, freno: 0.4, frenoDura: 2 },
  brasero: { precio: 290, nombre: 'Brasero', texto: 'Quema sin parar a todo lo que tiene cerca.', costo: { madera: 60, piedra: 40 }, vida: 160, danio: 6, cadencia: 4, alcance: 2.4, disparo: 'fuego' },
  esporas: { precio: 350, nombre: 'Nido de esporas', texto: 'Envenena a un grupo. El veneno ignora el blindaje.', costo: { madera: 45, piedra: 25 }, vida: 90, danio: 3, cadencia: 0.6, alcance: 5, radio: 1.6, veneno: 10 },
  tesla: { precio: 350, nombre: 'Torre de rayos', texto: 'El rayo salta entre 4 enemigos.', costo: { madera: 40, piedra: 30, hierro: 20 }, vida: 110, danio: 15, cadencia: 0.9, alcance: 4.5, saltos: 3, disparo: 'rayo' },
  fuelle: { precio: 350, nombre: 'Fuelle', texto: 'Una ráfaga que empuja hacia atrás a todo lo que se arrima.', costo: { madera: 60, piedra: 20 }, vida: 130, danio: 6, cadencia: 0.5, alcance: 3.5, empuje: 1.3, disparo: 'viento' },
  sierra: { precio: 420, nombre: 'Sierra', texto: 'Corta fuerte a todo lo que la toca. Muy corta de alcance.', costo: { madera: 40, piedra: 30, hierro: 20 }, vida: 220, danio: 30, cadencia: 1, alcance: 1.9, disparo: 'tajo' },
  catapulta: { precio: 420, nombre: 'Catapulta', texto: 'La piedra rebota: golpea en tres lugares seguidos.', costo: { madera: 80, piedra: 40 }, vida: 110, danio: 30, cadencia: 0.4, alcance: 7, radio: 1.1, rebotes: 2, disparo: 'rebote' },
  brea: { precio: 420, nombre: 'Caldero de brea', texto: 'Deja charcos que frenan y queman a quien los pisa.', costo: { madera: 50, piedra: 40 }, vida: 120, danio: 8, cadencia: 0.25, alcance: 5, radio: 1.4, freno: 0.35, dura: 5, disparo: 'brea' },
  zarza: { precio: 420, nombre: 'Corazón de zarza', texto: 'Chupa vida: se cura, y lo que le sobra cura a una vecina.', costo: { madera: 50, piedra: 30 }, vida: 140, danio: 19, cadencia: 1, alcance: 4, drena: 0.5, disparo: 'drena' },
  ballesta: { precio: 470, nombre: 'Ballesta pesada', texto: 'Un tiro lento y brutal al enemigo más fuerte.', costo: { madera: 70, piedra: 20, hierro: 25 }, vida: 90, danio: 192, cadencia: 0.3, alcance: 8, disparo: 'flechas', prefiere: 'fuerte' },
  arpon: { precio: 470, nombre: 'Arpón', texto: 'Engancha al que está más lejos y lo arrastra hacia tus torres.', costo: { madera: 50, hierro: 20 }, vida: 110, danio: 54, cadencia: 0.4, alcance: 7, atrae: 2.5, disparo: 'arpon', prefiere: 'lejano' },
  guillotina: { precio: 470, nombre: 'Guillotina', texto: 'Busca al más débil. Al que le queda un cuarto de vida, lo termina.', costo: { madera: 40, hierro: 30 }, vida: 130, danio: 48, cadencia: 0.5, alcance: 3.2, remata: 0.25, disparo: 'filo', prefiere: 'debil' },
  mortero: { precio: 520, nombre: 'Mortero', texto: 'Alcance enorme y gran explosión. No dispara de cerca.', costo: { madera: 50, piedra: 80, hierro: 30 }, vida: 120, danio: 87, cadencia: 0.25, alcance: 10, alcanceMin: 3.5, radio: 2.2, disparo: 'canon' },
  cuervos: { precio: 520, nombre: 'Torre de cuervos', texto: 'Suelta tres cuervos por vez, y llegan lejísimos.', costo: { madera: 70, piedra: 20 }, vida: 80, danio: 11, cadencia: 0.8, alcance: 9, blancos: 3, disparo: 'cuervo' },
  molinete: { precio: 520, nombre: 'Molinete', texto: 'Arranca lento y se acelera mientras no pare de tirar.', costo: { madera: 40, hierro: 25 }, vida: 100, danio: 6, cadencia: 2, alcance: 5, acelera: 0.08, disparo: 'bala' },
  minera: { precio: 520, nombre: 'Siembraminas', texto: 'Entierra hasta 5 minas alrededor, o donde le marques. Explotan al pisarlas.', costo: { madera: 30, piedra: 40, hierro: 20 }, vida: 110, danio: 100, cadencia: 0.2, alcance: 5.5, radio: 1.3, reserva: 5, siembra: 2.5, disparo: 'siembra' },
  espejo: { precio: 580, nombre: 'Espejo solar', texto: 'Un rayo fijo que quema más cuanto más tiempo toca al mismo.', costo: { madera: 10, piedra: 50, hierro: 25 }, vida: 90, danio: 7, cadencia: 4, alcance: 5, enfoque: 0.12, disparo: 'haz', prefiere: 'mismo' },
  campana: { precio: 580, nombre: 'Campana', texto: 'Cada campanada deja quietos a todos los que la oyen.', costo: { piedra: 40, hierro: 30 }, vida: 170, danio: 8, cadencia: 0.2, alcance: 4, aturde: 1, sordera: 4, disparo: 'campana' },
  ojo: { precio: 580, nombre: 'Ojo maldito', texto: 'Marca al más fuerte: todos le hacen 30 % más de daño.', costo: { madera: 40, piedra: 40, hierro: 10 }, vida: 90, danio: 5, cadencia: 0.7, alcance: 6.5, marca: 0.3, marcaDura: 4, disparo: 'marca', prefiere: 'sinMarca' },
  prisma: { precio: 650, nombre: 'Prisma', texto: 'Su luz atraviesa a todos los que estén en la misma línea.', costo: { piedra: 60, hierro: 25 }, vida: 80, danio: 33, cadencia: 0.6, alcance: 7, disparo: 'prisma' },
  alambique: { precio: 650, nombre: 'Alambique', texto: 'Cada enemigo que vence deja 3 de madera y 3 de piedra.', costo: { madera: 60, piedra: 60 }, vida: 90, danio: 19, cadencia: 1, alcance: 5, botin: 3, disparo: 'pocion' },
  cohetes: { precio: 700, nombre: 'Lanzacohetes', texto: 'Una andanada de 5 cohetes que caen repartidos.', costo: { madera: 60, piedra: 40, hierro: 35 }, vida: 100, danio: 34, cadencia: 0.2, alcance: 8, radio: 1.1, cohetes: 5, disparo: 'cohetes' },
  // Las siete de la versión 198: cinco que pegan a uno y dos que pegan a varios, cada una en un hueco que no cubría ninguna.
  // La cerbatana es la más barata y la más floja; el arco largo, la más cara y la que más pega (de lejos). Sus reglas están en combate.js.
  // sangra: lo que pierde por segundo por cada herida (se juntan hasta 5). veloz: cuánto más les pega a los veloces (lo que corre a 2 o más, y todo lo que vuela). mella: blindaje que le saca por golpe, para todos.
  // cargador: virotes que guarda mientras no tiene a quién tirarle. lejania: cuánto más pega por cada casilla de distancia.
  // cono: media apertura del abanico, en radianes. cerca: cuánto más pega a quemarropa. comparte: qué parte del daño de un encadenado sienten los otros. cadenaDura: segundos.
  cerbatana: { precio: 230, nombre: 'Cerbatana', texto: 'Dardos rápidos al más fuerte. Cada uno le abre una herida que sangra: se juntan hasta 5.', costo: { madera: 35 }, vida: 70, danio: 3, cadencia: 1.6, alcance: 5.5, sangra: 2, disparo: 'dardo', prefiere: 'fuerte' },
  trabuco: { precio: 260, nombre: 'Trabuco', texto: 'Una perdigonada en abanico. Cuanto más cerca, más pega: a quemarropa, el doble.', costo: { madera: 40, piedra: 20 }, vida: 130, danio: 10, cadencia: 0.65, alcance: 3.6, cono: 0.5, cerca: 1, disparo: 'perdigones' },
  boleadoras: { precio: 380, nombre: 'Boleadoras', texto: 'Van al más rápido y lo voltean. A los veloces (rápidos, corredores y todo lo que vuela) les pegan el doble.', costo: { madera: 45, piedra: 20 }, vida: 110, danio: 22, cadencia: 0.7, alcance: 6, aturde: 0.7, sordera: 3, veloz: 1, disparo: 'bolas', prefiere: 'rapido' },
  rompecorazas: { precio: 420, nombre: 'Rompecorazas', texto: 'Un mazazo de cerca al más blindado. Cada golpe le saca 1 de blindaje, para todas tus torres.', costo: { piedra: 40, hierro: 25 }, vida: 200, danio: 30, cadencia: 0.7, alcance: 2.6, mella: 1, disparo: 'mazo', prefiere: 'blindado' },
  repetidora: { precio: 600, nombre: 'Repetidora', texto: 'Mientras espera guarda virotes, hasta 6. Cuando llega alguien, los suelta todos seguidos.', costo: { madera: 60, hierro: 30 }, vida: 100, danio: 60, cadencia: 1.2, alcance: 6.5, cargador: 6, disparo: 'virote' },
  grilletes: { precio: 620, nombre: 'Grilletes', texto: 'Encadena a 3 enemigos. Lo que recibe uno, los otros dos lo sienten: un tercio.', costo: { piedra: 40, hierro: 40 }, vida: 120, danio: 10, cadencia: 0.3, alcance: 5.5, blancos: 3, comparte: 0.35, cadenaDura: 4, disparo: 'cadena', prefiere: 'sinCadena' },
  arcoLargo: { precio: 720, nombre: 'Arco largo', texto: 'Llega lejísimos y busca al más lejano. Por cada casilla de distancia pega 15 % más.', costo: { madera: 80, hierro: 30 }, vida: 85, danio: 70, cadencia: 0.5, alcance: 10, lejania: 0.15, disparo: 'flechas', prefiere: 'lejano' },
};
for (const t of Object.values(TORRES)) Object.assign(t, { familia: 'torre', torre: true });

// Los grados: se compran en la tienda, uno por uno, y quedan para siempre. [nombre, mult, suma], como en ARBOL.
// Se acumulan. Con el quinto, la torre pasa a llamarse como él.
// Hasta la 245 eran "las mutaciones" (de ahí el nombre de la lista) y además pedían piedras de meteoro. Ahora se pagan solo con brasas, y con las piedras se despierta la mutación de verdad, una por torre (datos-rarezas.js).
export const PRECIO_GRADO = [100, 190, 290, 400, 600];
/** Los de los muros y las puertas: más caros, y el último, mucho más. */
export const PRECIO_GRADO_MURO = [200, 340, 540, 760, 1520];
/** Las piedras que pedía cada uno hasta la 245: se le devuelven a quien los tenía (perfil.js). */
export const PIEDRAS_DE_ANTES = { torre: [1, 2, 3, 4, 6], muro: [2, 3, 5, 7, 14] };
export const MUTACIONES = {
  flechas: [['Cuerda trenzada', { cadencia: 0.1 }], ['Astil largo', {}, { alcance: 0.5 }], ['Punta de acero', { danio: 0.15 }], ['Ojo de cazador', {}, { critico: 0.1 }], ['Nido del halcón', { danio: 0.15 }, { perfora: 1 }]],
  cuartel: [['Cuero curtido', { aguante: 0.15 }], ['Cuerno de llamada', { leva: 0.25 }], ['Acero templado', { danio: 0.15 }], ['Escudos de torre', {}, { bloqueo: 2 }], ['Guardia de la brasa', { aguante: 0.2 }, { guardia: 1 }]],
  canon: [['Pólvora seca', { danio: 0.1 }], ['Bala hueca', { radio: 0.15 }], ['Cureña firme', { cadencia: 0.15 }], ['Bala de plomo', { danio: 0.15 }, { rompe: 1 }], ['Trueno de hierro', { radio: 0.15 }, { aturde: 0.3 }]],
  hielo: [['Frío seco', {}, { frenoDura: 0.5 }], ['Aliento largo', {}, { alcance: 0.5 }], ['Hielo duro', { danio: 0.5 }, { freno: 0.05 }], ['Nevada', {}, { radio: 0.7 }], ['Corazón del invierno', { cadencia: 0.2 }, { congela: 0.1 }]],
  brasero: [['Leña dura', { danio: 0.1 }], ['Boca ancha', {}, { alcance: 0.25 }], ['Hierro al rojo', { danio: 0.15, vida: 0.2 }], ['Aceite hirviendo', {}, { veneno: 4 }], ['Boca del volcán', { danio: 0.2 }, { alcance: 0.35 }]],
  esporas: [['Moho fino', { veneno: 0.1 }], ['Nube densa', { radio: 0.15 }], ['Tallo alto', {}, { alcance: 0.7 }], ['Raíz pegajosa', {}, { freno: 0.2 }], ['Reina de la plaga', { veneno: 0.3, cadencia: 0.2 }]],
  tesla: [['Cobre limpio', { danio: 0.1 }], ['Punta fina', {}, { alcance: 0.4 }], ['Doble bobina', { cadencia: 0.15 }], ['Rama de rayo', {}, { saltos: 1 }], ['Madre tormenta', { danio: 0.15 }, { saltos: 1, aturde: 0.15 }]],
  fuelle: [['Cuero nuevo', { empuje: 0.15 }], ['Fuelle ancho', {}, { alcance: 0.4 }], ['Viento con arena', { danio: 1 }], ['Viento helado', {}, { freno: 0.25 }], ['Boca del huracán', { empuje: 0.3, cadencia: 0.25 }]],
  sierra: [['Dientes afilados', { danio: 0.1 }], ['Eje de hierro', { vida: 0.3 }], ['Disco grande', {}, { alcance: 0.3 }], ['Corte profundo', {}, { veneno: 6 }], ['Devoradora', { danio: 0.2, cadencia: 0.15 }, { rompe: 1 }]],
  catapulta: [['Contrapeso', { danio: 0.1 }], ['Brazo largo', {}, { alcance: 0.7 }], ['Piedra pulida', { radio: 0.15 }], ['Soga tensa', { cadencia: 0.2 }], ['Brazo del gigante', { danio: 0.15 }, { rebotes: 1 }]],
  brea: [['Brea espesa', {}, { freno: 0.06 }], ['Cucharón grande', { radio: 0.15 }], ['Fuego lento', { dura: 0.3 }], ['Brea ardiente', { danio: 0.4 }], ['Pozo sin fondo', { radio: 0.15, cadencia: 0.3 }]],
  zarza: [['Espina fina', { danio: 0.1 }], ['Savia espesa', { vida: 0.3 }], ['Raíces hondas', {}, { drena: 0.2 }], ['Rama larga', {}, { alcance: 0.7 }], ['Corazón hambriento', { danio: 0.2 }, { blancos: 1 }]],
  ballesta: [['Cuerda encerada', { cadencia: 0.1 }], ['Virote pesado', { danio: 0.1 }], ['Mira de bronce', {}, { alcance: 0.6 }], ['Punta rompeblindaje', {}, { rompe: 1 }], ['Matagigantes', { danio: 0.2 }, { critico: 0.12 }]],
  arpon: [['Garfio afilado', { danio: 0.15 }], ['Cadena larga', {}, { alcance: 0.7 }], ['Malacate', { atrae: 0.2 }], ['Punta con veneno', {}, { veneno: 8 }], ['Cazador de abismos', { cadencia: 0.2 }, { blancos: 1 }]],
  guillotina: [['Hoja asentada', { danio: 0.1 }], ['Rieles con grasa', { cadencia: 0.15 }], ['Marco reforzado', { vida: 0.3 }, { alcance: 0.3 }], ['Fallo firme', {}, { remata: 0.08 }], ['Última palabra', { danio: 0.2 }, { blancos: 1 }]],
  mortero: [['Mecha corta', { cadencia: 0.1 }], ['Carga doble', { danio: 0.1 }], ['Casco fino', { radio: 0.12 }], ['Base móvil', { cadencia: 0.1 }, { alcance: 0.7 }], ['Lluvia de estrellas', { radio: 0.1 }, { metralla: 0.3 }]],
  cuervos: [['Pico afilado', { danio: 0.1 }], ['Buena comida', { cadencia: 0.15 }], ['Alas largas', {}, { alcance: 0.8 }], ['Al ojo', {}, { critico: 0.1 }], ['Parlamento de cuervos', { danio: 0.1 }, { blancos: 1 }]],
  molinete: [['Engranaje fino', { acelera: 0.25 }], ['Caño frío', { danio: 0.1 }], ['Trípode', {}, { alcance: 0.5 }], ['Bala dura', { danio: 0.15 }], ['Avispero', { cadencia: 0.2 }, { rompe: 1 }]],
  minera: [['Tapa fina', { danio: 0.1 }], ['Bolsa grande', {}, { reserva: 1 }], ['Pala rápida', { cadencia: 0.25 }], ['Clavos', { radio: 0.2 }], ['Campo sembrado', { danio: 0.15 }, { reserva: 2, aturde: 0.5 }]],
  espejo: [['Vidrio pulido', { danio: 0.1 }], ['Marco de plata', {}, { alcance: 0.5 }], ['Lente curva', { enfoque: 0.25 }], ['Luz blanca', {}, { rompe: 1 }], ['Ojo del mediodía', { danio: 0.15 }, { blancos: 1 }]],
  campana: [['Badajo pesado', { danio: 1 }], ['Bronce viejo', {}, { alcance: 0.4 }], ['Eco', {}, { aturde: 0.3 }], ['Nota grave', {}, { freno: 0.25 }], ['Campana del fin', { cadencia: 0.25 }, { alcance: 0.5, marca: 0.15 }]],
  ojo: [['Mirada fija', { marcaDura: 0.25 }], ['Pupila ancha', {}, { alcance: 0.6 }], ['Parpadeo', { cadencia: 0.3 }], ['Mal de ojo', {}, { marca: 0.08 }], ['El que todo lo ve', {}, { marca: 0.05, blancos: 1 }]],
  prisma: [['Cara limpia', { danio: 0.1 }], ['Vidrio frío', { cadencia: 0.1 }], ['Haz largo', {}, { alcance: 0.8 }], ['Luz que quema', {}, { veneno: 6 }], ['Arcoíris roto', { danio: 0.2, cadencia: 0.15 }]],
  alambique: [['Cobre nuevo', { danio: 0.1 }], ['Doble filtro', {}, { botin: 1 }], ['Vidrio grueso', { cadencia: 0.15 }], ['Ácido', {}, { rompe: 1, veneno: 3 }], ['Piedra filosofal', { danio: 0.15 }, { botin: 2 }]],
  // Los muros y las puertas: aguantan más, resisten por golpe, devuelven daño o se reparan solos. Cuestan más que los de las torres (PRECIO_GRADO_MURO).
  muro: [['Piedra asentada', { vida: 0.15 }], ['Argamasa', { vida: 0.15 }], ['Cantos trabados', {}, { defensa: 1 }], ['Contrafuertes', { vida: 0.25 }], ['Muralla viva', { vida: 0.3 }, { regenera: 1 }]],
  puerta: [['Goznes firmes', { vida: 0.15 }], ['Tranca', { vida: 0.15 }], ['Herrajes', {}, { defensa: 1 }], ['Rastrillo', { vida: 0.25 }], ['Puerta de la brasa', { vida: 0.3 }, { regenera: 1 }]],
  muroPuas: [['Púas largas', {}, { espinas: 2 }], ['Madera dura', { vida: 0.15 }], ['Púas de hierro', {}, { espinas: 3 }], ['Doble hilera', { vida: 0.2 }, { espinas: 2 }], ['Zarzal de acero', { vida: 0.25 }, { espinas: 5 }]],
  muroHierro: [['Remaches', { vida: 0.1 }], ['Chapa doble', {}, { defensa: 1 }], ['Hierro templado', { vida: 0.15 }], ['Nervaduras', {}, { defensa: 1 }], ['Bastión', { vida: 0.25 }, { defensa: 2, regenera: 1 }]],
  cohetes: [['Mecha pareja', { cadencia: 0.1 }], ['Carga prensada', { danio: 0.1 }], ['Aletas', {}, { alcance: 0.6 }], ['Casco grande', { radio: 0.15 }], ['Fin de fiesta', { danio: 0.1 }, { cohetes: 2 }]],
  cerbatana: [['Caña larga', {}, { alcance: 0.5 }], ['Dardo con púas', { sangra: 0.25 }], ['Buen pulmón', { cadencia: 0.15 }], ['Sexta herida', {}, { heridas: 1 }], ['Lengua de víbora', { sangra: 0.25 }, { heridas: 2 }]],
  trabuco: [['Pólvora gruesa', { danio: 0.1 }], ['Boca acampanada', { cono: 0.2 }], ['Caño de bronce', {}, { alcance: 0.4 }], ['Baqueta rápida', { cadencia: 0.15 }], ['Boca del infierno', { danio: 0.15, cono: 0.2 }, { veneno: 5 }]],
  boleadoras: [['Cuero trenzado', { danio: 0.1 }], ['Tiento largo', {}, { alcance: 0.5 }], ['Nudo firme', {}, { aturde: 0.2 }], ['Piedra pesada', { danio: 0.15 }], ['Las Tres Marías', { cadencia: 0.2 }, { veloz: 0.5 }]],
  rompecorazas: [['Cabeza de hierro', { danio: 0.1 }], ['Mango largo', {}, { alcance: 0.3 }], ['Base de piedra', { vida: 0.3 }], ['Golpe seco', { cadencia: 0.15 }], ['Yunque del diablo', { danio: 0.15 }, { mella: 1 }]],
  repetidora: [['Resorte nuevo', { cadencia: 0.1 }], ['Virote fino', { danio: 0.1 }], ['Cargador hondo', {}, { cargador: 2 }], ['Mira de hueso', {}, { alcance: 0.6 }], ['Granizo de acero', { danio: 0.15 }, { cargador: 2, perfora: 1 }]],
  grilletes: [['Eslabón firme', { cadenaDura: 0.25 }], ['Argolla larga', {}, { alcance: 0.6 }], ['Hierro frío', {}, { freno: 0.2 }], ['Yugo', {}, { comparte: 0.05 }], ['Condena', {}, { comparte: 0.05, blancos: 1 }]],
  arcoLargo: [['Cuerda de tripa', { cadencia: 0.1 }], ['Tejo viejo', { danio: 0.1 }], ['Ojo de águila', {}, { alcance: 0.8 }], ['Pluma de ganso', { lejania: 0.2 }], ['Vigía del fin del mundo', { danio: 0.15 }, { critico: 0.12 }]],
};

const EN_PORCENTAJE = { danio: 'daño', cadencia: 'cadencia', vida: 'vida', radio: 'radio', veneno: 'veneno', empuje: 'empuje', atrae: 'arrastre', dura: 'duración de los charcos', acelera: 'aceleración', enfoque: 'concentración', marcaDura: 'duración de la marca', aguante: 'vida de los guerreros', leva: 'rapidez para reponer guerreros',
  sangra: 'sangrado', cono: 'apertura del abanico', cadenaDura: 'duración de la cadena', lejania: 'lo que suma por casilla de distancia' };
const coma = (n) => String(+n.toFixed(2)).replace('.', ',');
const cien = (n) => Math.round(n * 100);
const SUMADO = {
  alcance: (n) => `+${coma(n)} de alcance`, blancos: (n) => `apunta a ${n} más a la vez`, perfora: (n) => `atraviesa a ${n} más`, saltos: (n) => `salta a ${n} más`,
  critico: (n) => `${cien(n)} % de probabilidad de golpe triple`, congela: (n) => `${cien(n)} % de probabilidad de congelar`, rompe: () => 'ignora el blindaje',
  aturde: (n) => `aturde ${coma(n)} s más`, freno: (n) => `frena ${cien(n)} % más`, frenoDura: (n) => `el frío dura ${coma(n)} s más`, veneno: (n) => `deja una herida de ${n} por segundo`,
  radio: (n) => `alcanza a los que están a ${coma(n)} casillas del blanco`, metralla: (n) => `un segundo golpe de ${cien(n)} % del daño`, remata: (n) => `termina al que le queda ${cien(n)} % más de vida`,
  drena: (n) => `recupera ${cien(n)} % más de lo que golpea`, marca: (n) => `los marcados reciben ${cien(n)} % más de daño`, rebotes: (n) => `${n} rebote más`,
  defensa: (n) => `le saca ${n} más a cada golpe`, espinas: (n) => `devuelve ${n} más de daño por golpe`, regenera: (n) => `recupera ${coma(n)} de vida por segundo`,
  bloqueo: (n) => `los escudos resisten ${n} más por golpe`, guardia: (n) => `${n} guerrero más`,
  heridas: (n) => `junta ${n} ${n === 1 ? 'herida' : 'heridas'} más`, veloz: (n) => `${cien(n)} % más de daño a los veloces`, mella: (n) => `saca ${n} más de blindaje por golpe`,
  cargador: (n) => `guarda ${n} virotes más`, comparte: (n) => `los encadenados comparten ${cien(n)} % más del daño`,
  reserva: (n) => `${n} ${n === 1 ? 'mina' : 'minas'} más`, botin: (n) => `+${n} de madera y piedra por enemigo`, cohetes: (n) => `${n} cohetes más`,
};
/** Qué hace un grado, en palabras. */
export function textoMutacion([, mult = {}, suma = {}]) {
  const partes = [...Object.entries(mult).map(([k, n]) => `+${cien(n)} % de ${EN_PORCENTAJE[k]}`), ...Object.entries(suma).map(([k, n]) => SUMADO[k](n))];
  const texto = partes.join(' y ');
  return `${texto[0].toUpperCase()}${texto.slice(1)}.`;
}
/** Cómo se llama una torre según en qué grado va. */
const OTROS_NOMBRES = {}; // los de lo que muta sin ser torre (muros y puertas): los pone datos.js
export const conNombres = (nombres) => Object.assign(OTROS_NOMBRES, nombres);
export const nombreTorre = (tipo, nivel = 0) => (nivel >= PRECIO_GRADO.length ? MUTACIONES[tipo][nivel - 1][0] : TORRES[tipo]?.nombre ?? OTROS_NOMBRES[tipo]);
