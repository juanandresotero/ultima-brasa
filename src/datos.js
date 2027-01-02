// Todos los números ajustables del juego viven acá; los de las torres, en datos-torres.js.
import { CAMINOS } from './datos-caminos.js';
import { DUENO, GUARDIANES } from './datos-guardianes.js';
import { experienciaSemi, piezaSemi, SEMIJEFES } from './datos-semijefes.js';
import { FUSION_MANOS, MAGICAS_CLASE, RASGOS_CLASE, SOLO_ESCUDO } from './datos-vocaciones.js';

export * from './datos-vocaciones.js';
import { conNombres, TORRES } from './datos-torres.js';

export { CAMINOS, COMBINACIONES, parejasDe } from './datos-caminos.js';
export { RAREZAS } from './datos-rarezas.js';
export { MUTACIONES, nombreTorre, PIEDRAS_DE_ANTES, PRECIO_GRADO, PRECIO_GRADO_MURO, textoMutacion, TORRES } from './datos-torres.js';

export const PASO = 1 / 30;

export const MAPA = {
  lado: 48,
  castillo: 3, // en Oleadas, cuántas columnas ocupa la muralla del castillo, a la izquierda del mapa
  alcanceConstruir: 6,
  yacimientos: [
    { tipo: 'madera', cantidad: 6, min: 4, max: 13, cercanos: 2 },
    { tipo: 'piedra', cantidad: 6, min: 4, max: 13, cercanos: 2 },
    { tipo: 'cristal', cantidad: 5, min: 13, max: 20, cercanos: 0 },
    { tipo: 'hierro', cantidad: 4, min: 9, max: 17, cercanos: 0 },
  ],
};

// Cuántas casillas ocupa un yacimiento de cada recurso, de tanto a tanto: los hay de una sola y los hay enormes; en promedio un bosque es grande y una veta de cristal, chica (reglas/yacimientos.js).
export const YACIMIENTOS = { madera: [6, 13], piedra: [2, 10], hierro: [1, 8], cristal: [1, 6] };
// Cómo se llama cada uno, y el que rinde más pero se agota.
export const MACIZOS = { madera: ['Bosque', 'Bosque tupido'], piedra: ['Cantera', 'Cantera rica'], hierro: ['Veta de hierro', 'Veta rica de hierro'], cristal: ['Veta de cristal', 'Veta rica de cristal'] };

export const RECURSOS_INICIALES = { madera: 100, piedra: 60, cristal: 0, hierro: 0 };

export const RITMO = {
  primerDia: 90,
  dia: 60,
  noches: 10,
  duracionAparicion: 30,
};

// familia: qué cupo del equipo ocupa. precio: brasas en la tienda (sin precio = viene de entrada).
// torre: dispara y aprende como torre. disparo: qué mecánica usa (por defecto, la de su nombre).
export const CONSTRUCCIONES = {
  nucleo: { nombre: 'Núcleo', texto: 'Si cae, perdés.', vida: 500, luz: 9, costoReparar: { madera: 50, piedra: 100 } },
  hoguera: { nombre: 'Hoguera', texto: 'Una de las grandes luces del mundo viejo.', costoReparar: { madera: 80, piedra: 80 }, vida: 1500, luz: 11 },
  espejoLuz: { nombre: 'Espejo', texto: 'Lleva la luz hasta el que sigue. Si lo rompen, hay que volver a girarlo.', costoReparar: { piedra: 40, cristal: 5 }, vida: 2600, luz: 6, sinMejoras: true },
  santuario: { nombre: 'Santuario', texto: 'Las torres a 4 casillas hacen 30 % más de daño.', costoReparar: { piedra: 60 }, vida: 600, aura: { radio: 4, danio: 0.3 } },

  mina: { familia: 'mina', nombre: 'Mina', texto: 'Extrae recursos. Tocá un bosque, una cantera o una veta y se pone a su lado: una sola lo trabaja entero.', costo: { madera: 25 }, vida: 80, produccion: 1 },
  minaProfunda: { familia: 'mina', precio: 290, nombre: 'Mina profunda', texto: 'Rinde el doble. Cara y frágil.', costo: { madera: 60, piedra: 30 }, vida: 60, produccion: 2 },
  minaFortin: { familia: 'mina', precio: 350, nombre: 'Mina fortín', texto: 'Mucha vida, escudo y una ballesta chica.', costo: { madera: 40, piedra: 40 }, vida: 220, escudo: 40, produccion: 1, danio: 5, cadencia: 1, alcance: 3.5, disparo: 'flechas' },

  // Ya no se construye: queda para las partidas guardadas que tengan alguno en pie.
  deposito: { familia: 'deposito', soloEn: 'expansion', retirado: true, nombre: 'Depósito', texto: 'Suma 1.500 de lugar para cada recurso.', costo: { madera: 70, piedra: 60 }, vida: 200, guarda: 1500 },

  // Los muros son lo que hace a la fortaleza (pedido del 29/12/2026): el triple de vida que antes y todos con dureza, que le saca 3 a cada golpe (6 el de hierro).
  // Además, a los muros no les llega la fuerza de la dificultad y les pegan de a tres (enemigos.js). Antes, una muralla cerrada no cambiaba nada.
  muro: { familia: 'muro', nombre: 'Muro', texto: 'Frena enemigos y le saca 3 a cada golpe. Todos los muros aprenden juntos.', costo: { piedra: 5 }, vida: 450, defensa: 3 },
  muroPuas: { familia: 'muro', precio: 230, nombre: 'Muro de púas', texto: 'Devuelve 6 de daño por cada golpe, y le saca 3.', costo: { piedra: 8, madera: 4 }, vida: 450, espinas: 6, defensa: 3 },
  // paso: el héroe y los guerreros la cruzan; los monstruos no. Vale lo que su muro (`adaptarPuertas`, en estado.js); estos números son los del muro común.
  puerta: { familia: 'muro', nombre: 'Puerta', texto: 'Un arco en la muralla, con una brasa colgada. Pasan el héroe y tus guerreros; los monstruos, no. Aguanta lo mismo que el muro que tiene al lado: no se mejora aparte.', costo: { piedra: 10, madera: 5 }, vida: 450, defensa: 3, paso: true, sinMejoras: true },
  muroHierro: { familia: 'muro', precio: 350, nombre: 'Muro de hierro', texto: 'Triple de vida que un muro, y le saca 6 a cada golpe.', costo: { piedra: 6, hierro: 4 }, vida: 1350, defensa: 6 },

  ...TORRES,

  estandarte: { familia: 'apoyo', precio: 420, nombre: 'Estandarte', texto: 'No dispara. Las torres a 3 casillas hacen 25 % más de daño.', costo: { madera: 60, hierro: 20 }, vida: 120, aura: { radio: 3, danio: 0.25 } },
  taller: { familia: 'apoyo', precio: 290, nombre: 'Taller', texto: 'Repara 3 de vida por segundo a todo lo que tiene a 3 casillas.', costo: { madera: 50, piedra: 50 }, vida: 150, aura: { radio: 3, repara: 3 } },

  farol: { familia: 'farol', soloEn: 'expansion', nombre: 'Farol', texto: 'Enciende una zona nueva y despierta a lo que vive ahí.', costo: { madera: 40, piedra: 25 }, vida: 220, luz: 7 },
  farolBlindado: { familia: 'farol', soloEn: 'expansion', precio: 320, nombre: 'Farol blindado', texto: 'Alumbra igual que el común y aguanta dos veces y media más. Para avanzar en la niebla.', costo: { madera: 60, piedra: 60 }, vida: 550, luz: 7 },
  farolVigia: { familia: 'farol', soloEn: 'expansion', precio: 290, nombre: 'Farol de vigía', texto: 'Ilumina mucho más lejos, pero es frágil.', costo: { madera: 70, piedra: 20 }, vida: 110, luz: 10 },
  farolSanador: { familia: 'farol', soloEn: 'expansion', precio: 350, nombre: 'Farol sanador', texto: 'Repara 2 de vida por segundo a todo lo que tiene a 6 casillas.', costo: { madera: 60, piedra: 40 }, vida: 220, luz: 6, aura: { radio: 6, repara: 2 } },
  farolHelado: { familia: 'farol', soloEn: 'expansion', precio: 420, nombre: 'Farol helado', texto: 'Los enemigos a 6 casillas van 25 % más lento.', costo: { madera: 50, piedra: 40, cristal: 10 }, vida: 220, luz: 6, aura: { radio: 6, frena: 0.25 } },
  farolGuerra: { familia: 'farol', soloEn: 'expansion', precio: 470, nombre: 'Farol de guerra', texto: 'Las torres a 6 casillas disparan 25 % más rápido.', costo: { madera: 60, piedra: 40, hierro: 15 }, vida: 220, luz: 6, aura: { radio: 6, cadencia: 0.25 } },
};
conNombres(Object.fromEntries(Object.entries(CONSTRUCCIONES).map(([tipo, c]) => [tipo, c.nombre]))); // para nombrar lo que muta sin ser torre

// Cuántos tipos de cada familia entran en el equipo que llevás a una partida.
export const CUPOS = { mina: 2, muro: 3, torre: 6, apoyo: 2, farol: 3, reliquia: 3, comienzo: 1, traje: 1, pelaje: 1 };

// Reliquias de la tienda: mejoras chicas para toda la partida. Se escriben igual que los nodos de ARBOL.
export const RELIQUIAS = {
  brasaVieja: { nombre: 'Brasa vieja', precio: 650, texto: '+25 % de vida al Núcleo.', en: 'nucleo', mult: { vida: 0.25 } },
  argamasaVieja: { nombre: 'Argamasa vieja', precio: 810, texto: '+20 % de vida a los muros.', en: 'muro', mult: { vida: 0.2 } },
  trebol: { nombre: 'Trébol seco', precio: 980, solo: 'expansion', texto: 'Ruinas y meteoritos dan 20 % más.', general: { botin: 0.2 } },
  cantimplora: { nombre: 'Cantimplora', precio: 980, solo: 'expansion', texto: 'El héroe gasta 15 % menos de ki en la oscuridad.', general: { heroeKi: 0.15 } },
  botas: { nombre: 'Botas de peregrino', precio: 980, solo: 'expansion', texto: 'La oscuridad le quita al héroe 25 % menos de fuerza y velocidad.', general: { heroeSombra: 0.25 } },
  iman: { nombre: 'Imán del cielo', precio: 1140, solo: 'expansion', texto: 'Los meteoritos caen 12 % más seguido.', general: { cielo: 0.12 } },
  lampara: { nombre: 'Lámpara de mano', precio: 1300, solo: 'expansion', texto: 'El héroe ilumina 1 casilla más.', general: { heroeLuz: 1 } },
  catalejo: { nombre: 'Catalejo', precio: 1300, texto: '+0,3 de alcance a las torres.', en: 'torre', suma: { alcance: 0.3 } },
  plomada: { nombre: 'Plomada', precio: 1300, texto: 'Construir cuesta 5 % menos.', general: { ahorro: 0.05 } },
  piedraAfilar: { nombre: 'Piedra de afilar', precio: 1460, texto: '+6 % de daño a todo lo que dispara.', mult: { danio: 0.06 } },
  metronomo: { nombre: 'Metrónomo', precio: 1460, texto: '+5 % de cadencia a todo lo que dispara.', mult: { cadencia: 0.05 } },
  cuaderno: { nombre: 'Cuaderno de obra', precio: 1460, texto: 'Las construcciones ganan 10 % más de experiencia.', general: { saber: 0.1 } },
  colmillo: { nombre: 'Colmillo de jefe', precio: 1460, texto: 'Los jefes reciben 15 % más de daño.', general: { cazajefes: 0.15 } },
  hilo: { nombre: 'Hilo de brasa', precio: 1620, texto: 'Todo se repara solo: 0,4 de vida por segundo.', suma: { regenera: 0.4 } },
  craneo: { nombre: 'Cráneo hueco', precio: 1790, texto: 'Uno de cada diez enemigos vencidos deja 1 de cristal.', general: { cosecha: 0.1 } },
  mechaEterna: { nombre: 'Mecha eterna', precio: 2440, solo: 'expansion', texto: 'El Núcleo, los faroles y las hogueras iluminan 1 casilla más.', general: { luz: 1 } },
};
// Lo que el héroe tiene para siempre, en todas las partidas y en las cuevas: cuatro cosas que se templan en la tienda, grado por grado.
// Cada grado suma lo de `general`, además de lo que lleve puesto. PRECIO_LEGADO: las brasas de cada grado.
// `muta`: su pasiva (reglas/heredado.js). Se despierta una sola vez, con piedras de meteoro, y desde ahí crece con cada grado: las listas traen un valor por grado.
export const PRECIO_LEGADO = [200, 390, 650, 1040, 1630];
export const LEGADO = {
  filo: { nombre: 'Fuerza heredada', texto: 'El acero de quienes cuidaban el fuego. Hace más fuerte cualquier arma que use el héroe, y también sus poderes.', cada: '+20 % de daño del héroe', general: { heroeDanio: 0.2 }, grados: ['Hierro viejo', 'Acero limpio', 'Filo de runas', 'Filo de brasa', 'Filo del primer sol'],
    muta: { nombre: 'Golpe cargado', piedras: 8, cada: [15, 12, 10, 8, 6], mas: 0.5, dice: (m) => `Junta energía por dentro: cada ${m.cada} segundos, el próximo golpe pega 50 % más fuerte` } },
  coraza: { nombre: 'Aguante heredado', texto: 'Va debajo de cualquier armadura. El héroe aguanta más, con torres o solo en una cueva.', cada: '+20 % de vida del héroe', general: { heroeVida: 0.2 }, grados: ['Cuero curtido', 'Malla cerrada', 'Placas de runas', 'Placas de brasa', 'Piel del primer sol'],
    muta: { nombre: 'Renacer', piedras: 10, cada: [3, 3, 3, 3, 2], vida: [0.5, 0.75, 1, 1, 1], enElLugar: [false, false, false, true, true], acomoda: 1, dice: (m) => `1 de cada ${m.cada} caídas se levanta en el acto ${m.enElLugar ? 'ahí mismo' : 'junto al Núcleo'}, con ${m.vida < 1 ? `${m.vida * 100} % de` : 'toda'} la vida y sin perder el equipo. Por 1 segundo nada lo toca` } },
  sello: { nombre: 'Ki heredado', texto: 'Lo que sabían de la magia, guardado en una piedra. El héroe tiene más ki y repite antes sus poderes.', cada: '+8 % de ki y poderes 6 % más seguidos', general: { heroeKiMax: 0.08, heroeEspera: 0.06 }, grados: ['Piedra tibia', 'Piedra grabada', 'Sello de runas', 'Sello de brasa', 'Sello del primer sol'],
    muta: { nombre: 'Campo de fuerza', piedras: 8, golpes: [2, 2, 3, 3, 4], vuelve: [6, 5, 5, 4, 3.5], tope: 0.35, dice: (m) => `Lo envuelve un campo que frena ${m.golpes} golpes y recupera uno cada ${String(m.vuelve).replace('.', ',')} segundos` } },
  bomba: { nombre: 'Bomba de luz', texto: 'La luz que el héroe aprendió a hacer con lo oscuro. La nube que deja es más grande y tarda más en apagarse.', cada: 'La nube llega media casilla más lejos y dura 2 segundos más', general: { radioBomba: 0.5, duraBomba: 2 }, grados: ['Chispa guardada', 'Luz apretada', 'Nube de runas', 'Nube de brasa', 'Nube del primer sol'],
    muta: { nombre: 'Estela de luz', piedras: 6, dura: [14, 17, 20, 23, 26], casillas: 1.5, radio: 1.8, queda: [10, 13, 16, 20, 24], dice: (m) => `Si el héroe atraviesa la nube, durante ${m.dura} segundos deja un rastro de esa luz por donde camina, y cada pedazo tarda ${m.queda} en apagarse` } },
};
// Con qué se arranca una partida nueva.
export const COMIENZOS = {
  lenador: { nombre: 'Carro de leña', precio: 350, texto: 'Empezás con 120 de madera extra.', recursos: { madera: 120 } },
  cantero: { nombre: 'Carro de piedra', precio: 350, texto: 'Empezás con 120 de piedra extra.', recursos: { piedra: 120 } },
  herrero: { nombre: 'Yunque', precio: 580, texto: 'Empezás con 60 de hierro.', recursos: { hierro: 60 } },
  joyero: { nombre: 'Bolsa de cristal', precio: 820, texto: 'Empezás con 30 de cristal para el árbol de mejoras.', recursos: { cristal: 30 } },
  astronomo: { nombre: 'Trozo de cielo', precio: 1050, solo: 'expansion', texto: 'Empezás con tres meteoritos caídos cerca del Núcleo.', meteoritos: 3 },
  espadachin: { nombre: 'Espada guardada', precio: 940, solo: 'expansion', texto: 'Tu héroe aparece con una espada de hierro voraz.', piezas: ['arma'], grado: 2 },
  guardian: { nombre: 'Coraza guardada', precio: 940, solo: 'expansion', texto: 'Tu héroe aparece con una armadura de hierro recia.', piezas: ['armadura'], grado: 2 },
  caravana: { nombre: 'Caravana', precio: 1640, texto: 'Empezás con 90 de madera, 90 de piedra, 30 de hierro y 10 de cristal.', recursos: { madera: 90, piedra: 90, hierro: 30, cristal: 10 } },
};
// Solo cambian cómo se ven. `capa`, `ropa` y `pelo` son nombres de la paleta de plano.js.
export const TRAJES = {
  guardabosque: { nombre: 'Guardabosque', precio: 160, texto: 'Capa de musgo, para confundirse con los árboles.', capa: 'musgo', ropa: 'marron' },
  escarcha: { nombre: 'Escarcha', precio: 160, texto: 'Dicen que el frío no le hace nada.', capa: 'celeste', ropa: 'acero' },
  verdugo: { nombre: 'Verdugo', precio: 230, texto: 'Rojo sobre negro. Nadie le pregunta el nombre.', capa: 'rojo', ropa: 'carbon' },
  peregrino: { nombre: 'Peregrino', precio: 230, texto: 'Telas claras, gastadas por el camino.', capa: 'crema', ropa: 'arena' },
  eclipse: { nombre: 'Eclipse', precio: 350, texto: 'Los colores que tenía el cielo el último día.', capa: 'noche', ropa: 'naranja' },
  realeza: { nombre: 'Realeza', precio: 470, texto: 'Violeta y oro, de cuando había reyes.', capa: 'violeta', ropa: 'oro' },
};
export const PELAJES = {
  nieve: { nombre: 'Ascua de nieve', precio: 200, texto: 'Pelo blanco y cola de fuego.', pelo: 'crema', llama: 'fuego' },
  helada: { nombre: 'Ascua helada', precio: 230, texto: 'Arde en azul, y sigue siendo tibia.', pelo: 'celeste', llama: 'azul' },
  nocturna: { nombre: 'Ascua nocturna', precio: 230, texto: 'Casi no se la ve, salvo por la cola.', pelo: 'noche', llama: 'violeta' },
  dorada: { nombre: 'Ascua dorada', precio: 350, texto: 'Brilla como una moneda recién hecha.', pelo: 'oro', llama: 'fuego' },
};
// Las torres, juntas por lo que hacen: así las ordena la tienda.
export const OFICIOS = [
  ['Pegan a uno', 'Para los duros y los jefes', ['flechas', 'cerbatana', 'boleadoras', 'rompecorazas', 'ballesta', 'guillotina', 'molinete', 'espejo', 'repetidora', 'arcoLargo']],
  ['Pegan a varios', 'Para cuando vienen en montón', ['canon', 'trabuco', 'brasero', 'esporas', 'tesla', 'sierra', 'catapulta', 'mortero', 'cuervos', 'minera', 'grilletes', 'prisma', 'cohetes']],
  ['Frenan y mueven', 'Le dan tiempo a las demás', ['cuartel', 'hielo', 'fuelle', 'brea', 'arpon', 'campana']],
  ['Ayudan', 'Curan, marcan o juntan', ['zarza', 'ojo', 'alambique']],
];
export const FAMILIAS = { mina: 'Minas', deposito: 'Depósitos', muro: 'Muros', torre: 'Torres', apoyo: 'Apoyo', farol: 'Faroles' };
// Cómo se agrupan en las listas de Mejoras, en orden. Lo que no tiene familia ya estaba en el mundo: el Núcleo, las hogueras, los santuarios.
export const GRUPOS_MEJORAS = [['Ataque', ['torre']], ['Defensa', ['muro', 'apoyo']], ['Recursos', ['mina', 'deposito']], ['Luz', ['farol']], ['Del mundo', [undefined]]];
// Cómo se agrupan en la barra de construir, en orden. Los grupos chicos van primero para que siempre tengan tecla.
export const CATEGORIAS = {
  luz: { nombre: 'Luz', familias: ['farol'] },
  recursos: { nombre: 'Recursos', familias: ['mina'] },
  pelea: { nombre: 'Torres de pelea', familias: ['torre'], lugares: CUPOS.torre }, // muestra también los lugares libres
  defensa: { nombre: 'Defensa', familias: ['apoyo', 'muro'] },
};
export const EQUIPO_BASE = Object.keys(CONSTRUCCIONES).filter((t) => CONSTRUCCIONES[t].familia && !CONSTRUCCIONES[t].precio && !CONSTRUCCIONES[t].retirado);

// Proporción de lo que rinde una mina según el recurso.
export const RENDIMIENTO = { cristal: 0.25, hierro: 0.5 };

// Construir tarda según lo que cuesta (reglas/obra.js): lo que vale cada recurso, cuánto se levanta por segundo, entre qué tiempos, y con qué parte de la vida arranca.
export const OBRA = { vale: { madera: 1, piedra: 1, hierro: 2, cristal: 3 }, porSegundo: 15, minimo: 1, maximo: 10, vida: 0.15 };
export const REPARAR = { fraccionCosto: 0.5, esperaTrasGolpe: 3 };
// Todo lo que ataca aguanta más golpes: sube la dificultad sin sumar criaturas, que enlentecen la computadora.
export const RESISTENCIA = 1.15;
export const DEVOLUCION_DEMOLER = 0.5;
// Una torre que tiró menos de `tiros` veces y un muro al que nadie le pegó se venden por lo que costaron. Un muro golpeado
// vale según la vida que le queda, elevada a `rotura`: a la mitad de vida, un cuarto; muy roto, casi nada.
export const VENTA = { tiros: 5, rotura: 2 };
export const ESCUDO = { espera: 5, recarga: 5 };

export const EXPERIENCIA = {
  nivelMax: 10,
  costoPorNivel: 60,
  bonoPorNivel: 0.05,
  reparto: 0.3,
  radioReparto: 3,
  factorMuro: 0.25,
  puntosCristal: 4,
  // En la aventura, cuánta más dan los monstruos por cada misión que ya pasó, y cuántas pasaron al empezar cada acto.
  porMision: 0.15, misionesAntes: { 1: 0, 2: 10, 3: 18 },
};

export const MEJORAS = {
  rangoMax: 5,
  costo: 5,
  costoMuro: 15,
  fuerza: 0.15,
  defensa: 1,
  vida: 0.2,
  escudo: 25,
  cadencia: 0.05,
  alcance: 0.2, // casillas
  suerte: 0.04,
  regenera: 0.5, // vida por segundo
  espinas: 1.5,
  aura: 0.4, // casillas
  precio: 0.05,
};
// Qué se le puede mejorar a cada familia: lo que hace a su oficio. `zona`: lo que ayuda a lo que tiene alrededor.
export const MEJORAS_DE = {
  torre: ['fuerza', 'cadencia', 'alcance', 'vida'],
  mina: ['fuerza', 'suerte', 'precio', 'vida'],
  muro: ['vida', 'defensa', 'espinas', 'regenera'],
  farol: ['vida', 'escudo', 'regenera', 'precio'],
  farolBlindado: ['vida', 'defensa', 'espinas', 'regenera'], // va adelante, donde le pegan: se mejora como un muro
  zona: ['aura', 'vida', 'escudo', 'regenera'],
  otra: ['vida', 'escudo', 'defensa', 'regenera'], // el Núcleo y las hogueras
};

// Entre qué se elige al subir de nivel. Se llena más abajo, con los caminos: en el nivel 3 se elige uno de dos.
export const HABILIDADES = {};

export const ENEMIGOS = {
  comun: { nombre: 'Común', vida: 40, danio: 8, velocidad: 1.2, desde: 1, peso: 5 },
  rapido: { nombre: 'Rápido', vida: 25, danio: 5, velocidad: 2.4, desde: 2, peso: 3 },
  blindado: { nombre: 'Blindado', vida: 120, danio: 12, velocidad: 0.8, blindaje: 5, desde: 4, peso: 2, agresivo: true },
  explosivo: { nombre: 'Explosivo', vida: 50, danio: 80, velocidad: 1.4, radio: 1.5, desde: 5, peso: 1.5, explota: true },
  // Solo en la cueva del dragón (reglas/crias.js). `ve`: descubre al héroe de más lejos. `tiro.aviso`: cuánto tiene la boca encendida antes de escupir.
  // Los que llegan con cada misión del primer mundo (BICHOS). tiro: escupe de lejos, también por encima de los muros. espinas: lo que suelta al morir.
  // chispa: a cuántas construcciones más salta su golpe, desde qué distancia y con qué parte del daño.
  corredor: { nombre: 'Galgo de ceniza', vida: 20, danio: 6, velocidad: 4.2, corre: true, truco: 'Corre el doble que cualquiera: llega antes de que tus torres lo apunten.' },
  escupidor: { nombre: 'Escupidor', vida: 55, danio: 9, velocidad: 1.1, tiro: { alcance: 4.5, danio: 11, cada: 2.2, velocidad: 9 }, truco: 'Se planta lejos y escupe por encima de los muros, a tus luces y al héroe.' },
  espinoso: { nombre: 'Espinoso', vida: 90, danio: 10, velocidad: 1, blindaje: 2, espinas: { radio: 2.4, danio: 16, cuantas: 10 }, truco: 'Al caer suelta sus púas para todos lados: matalo lejos de tus muros.' },
  chispero: { nombre: 'Chispero', vida: 70, danio: 12, velocidad: 1.3, chispa: { saltos: 2, radio: 3, parte: 0.6 }, truco: 'Su golpe salta a lo que esté cerca: no pongas todo pegado.' },
  cria: { nombre: 'Cría del dragón', vida: 45, danio: 7, velocidad: 1.7, ve: 7, distancia: 5.5, tiro: { danio: 15, desde: 7.5, velocidad: 6.5, dura: 1.6, aviso: 0.6, cada: 2.6 } },
  jefe: { nombre: 'Jefe', vida: 2500, danio: 50, velocidad: 0.6, agresivo: true, llama: 3, cadaCuanto: 10, jefe: true },
  ...GUARDIANES, // los que cuidan cada hoguera
  ...SEMIJEFES, // los que salen sin parar con cada misión cumplida
  dueno: DUENO,
  // Los del cielo: solo salen cuando el héroe vuela (reglas/cielo.js). grupo: de cuántos a cuántos vienen. cada: segundos entre golpes.
  murcielago: { nombre: 'Murciélago de ceniza', vuela: true, vida: 22, danio: 6, velocidad: 4.6, grupo: [3, 5], cada: 1, aparta: 1.1 },
  avispon: { nombre: 'Avispón del pantano', vuela: true, vida: 36, danio: 9, velocidad: 3.4, grupo: [2, 3], cada: 2.4, lejos: 4.6, tiro: { desde: 9, velocidad: 7, dura: 2 } },
  gargola: { nombre: 'Gárgola', vuela: true, vida: 95, danio: 20, velocidad: 2.8, blindaje: 3, grupo: [1, 2], desde: 6, avisa: 0.75, embestida: 3.6, dura: 0.8, descansa: 1.7 },
  espectro: { nombre: 'Espectro', vuela: true, vida: 50, danio: 7, velocidad: 2.4, grupo: [1, 3], cada: 1.3, salta: 4.5, duda: 0.8, chupa: 10 },
  guiverno: { nombre: 'Guiverno', vuela: true, vida: 260, danio: 15, velocidad: 4, blindaje: 2, grupo: [1, 1], junto: ['murcielago', 2], cada: 2.8, lejos: 3.8, tiro: { desde: 9, velocidad: 5.5, dura: 2.4 } },
  // La última enemiga. Se maneja sola (reglas/final.js). cuerpo: cuánto ocupa. cura: parte de su vida por segundo si te alejás.
  ella: {
    nombre: 'Ella', vida: 15000, danio: 0, velocidad: 0.9, jefe: true, propia: true, soloConOjos: true, cuerpo: 1.2, desdeTorres: 0.25,
    despierta: 13, pierde: 26, lejos: 4, cura: 0.008, llama: 4,
    golpe: { danio: 130, alcance: 3.2, cada: 1.5, obra: 80 },
    bala: { danio: 70, obra: 45, velocidad: 6, cada: 2.4, dura: 5 },
    mirada: { danio: 300, obra: 120, carga: 3, cada: 13 },
  },
  // El dragón de las tinieblas, al fondo de la cueva (reglas/cueva.js). `aviso`: segundos que se marca en el piso antes de pegar.
  dragon: {
    nombre: 'Dragón de las tinieblas', vida: 3200, danio: 0, velocidad: 1.6, jefe: true, propia: true, amo: true, cuerpo: 1.5, desdeTorres: 1,
    despierta: 6, pierde: 15, furia: 0.65, llama: 4,
    golpe: { danio: 24, alcance: 2.8, cada: 1.5 },
    aliento: { danio: 75, radio: 7, angulo: 0.45, aviso: 1.2, cada: 6 },
    salto: { danio: 90, radio: 2.6, aviso: 1.3, cada: 10 },
    lluvia: { danio: 45, radio: 1.3, cuantos: 5, aviso: 1.3, cada: 8 }, // brasas: donde caen, el piso queda ardiendo
    ronda: { balas: 12, danio: 16, velocidad: 4.5, dura: 2.4, cada: 9 }, // bolas de fuego para todos lados
  },
  // Los jefes de las otras cuevas pelean con las mismas reglas que el dragón. lluvia: marca varios lugares cerca del héroe.
  tejedora: {
    nombre: 'Tejedora', vida: 5200, danio: 0, velocidad: 2.3, jefe: true, propia: true, amo: true, cuerpo: 1.3, desdeTorres: 1,
    despierta: 7, pierde: 17, furia: 0.6, llama: 7,
    golpe: { danio: 20, alcance: 2.4, cada: 1 },
    salto: { danio: 70, radio: 2.2, aviso: 1, cada: 7 },
    lluvia: { danio: 50, radio: 1.5, cuantos: 5, aviso: 1.4, cada: 5.5 },
  },
  coloso: {
    nombre: 'El Coloso, carcelero de piedra', vida: 8000, danio: 0, velocidad: 1.2, jefe: true, propia: true, amo: true, cuerpo: 2, desdeTorres: 1,
    despierta: 7, pierde: 18, furia: 0.6, llama: 4,
    golpe: { danio: 34, alcance: 3.2, cada: 1.9 },
    aliento: { danio: 72, radio: 8, angulo: 0.32, aviso: 1.3, cada: 8 },
    salto: { danio: 90, radio: 3.4, aviso: 1.5, cada: 11 },
    lluvia: { danio: 50, radio: 1.7, cuantos: 7, aviso: 1.6, cada: 6.5 },
  },
  // El final del episodio 2 (reglas/eterna.js). aOscuras: qué parte del daño recibe si no le llega la luz de la base.
  // cadena: hasta dónde se aleja de su celda. sale: hasta dónde llega aunque haya luz. Sin fuerzas (`rendida`): va a `rendidaVa` detrás del héroe
  // si lo tiene a `sigueA`, y en `aguanta` segundos se suelta con `vuelve` de su vida. Se cierra con ella a `adentro` del medio y el héroe a `afuera`.
  eterna: {
    nombre: 'La Oscuridad Eterna', vida: 17000, danio: 0, velocidad: 0.7, jefe: true, propia: true, cuerpo: 2.4, desdeTorres: 0.35, aOscuras: 0.15,
    cadena: 16, sale: 10, rendidaVa: 2.4, sigueA: 14, seArrima: 1.6, aguanta: 60, vuelve: 0.4, adentro: 2.6, afuera: 4,
    entereza: { bolsa: 0.2, porSegundo: 0.03 }, // la parte de su vida que se le puede sacar de golpe, y cuánta más cada segundo: nadie la voltea en tres segundos
    despierta: 13, pierde: 24, cura: 0.004, llama: 5, golpe: { danio: 34, alcance: 4, cada: 1.8 },
    lluvia: { danio: 60, radio: 1.8, cuantos: 6, aviso: 1.5, cada: 6.5 },
    apagon: { danio: 0.55, radio: 2.4, heroe: 75, aviso: 2.6, cada: 12, alcance: 20 },
  },
};

export const OLEADAS = {
  base: 6,
  porNoche: 6,
  vidaPorNoche: 0.9,
  deFrente: 1.4, // contra el castillo vienen todos de un solo lado y es más fácil pararlos: por eso son más fuertes
  conHeroe: 2, // cuántos más vienen porque ahora está el héroe; las partidas de antes, sin él, siguen igual
  bordes: (noche) => (noche <= 3 ? 1 : noche <= 7 ? 2 : 4),
};

// Modo Expansión: un mundo a oscuras que solo ataca en serio cuando lo encendés.
export const EXPANSION = {
  recursos: { madera: 140, piedra: 90, cristal: 0, hierro: 0 },
  hogueras: { escolta: 8, reencender: 45, despeje: 8 },
  // Cuántos lugares de cada clase arrancan abiertos, en el orden en que se lleva el equipo; los demás se abren de a uno avivando el Núcleo (reglas/desbloqueo.js).
  espacios: { torre: 2, muro: 2, mina: 1, farol: 1 },
  nidos: { separacion: 7, desde: 13, base: 3, porCasilla: 0.16, avisa: 2, espera: 2.5, regreso: 120 },
  // Caen cada tanto, a veces dentro de tu luz y a veces lejos. Quedan ahí hasta que los recogés.
  // piedras: las de meteoro que deja cada uno, para las mutaciones de la tienda. golpe: lo que les hace a los monstruos que agarra abajo; a lo tuyo, nada.
  // Al empezar nadie ataca. Se termina con lo que pase antes: `farol` segundos después del primer farol, o `torre` segundos después de la primera torre.
  // Minar hace ruido: cada unidad sacada suma. A los `avisa` algo se mueve; a los `oyen` te oyeron y llegan `llegan` segundos después.
  calma: { torre: 300, farol: 8, ruido: { avisa: 1500, oyen: 2500, llegan: 60 } },
  meteoritos: { primero: 90, min: 70, max: 130, maximo: 6, cerca: 0.5, lejos: 16, piedras: 1, golpe: { radio: 2.5, danio: 300, aturde: 2, demora: 0.95 }, premios: { materiales: 4, hierro: 3, cristal: 3, brasas: 3, pieza: 2 } },
  peligro: { desde: 10, casillasPorNivel: 12, vidaPorNivel: 1.8, danioPorNivel: 0.5 },
  // Goteo constante: de a uno se cuelan los que acechan dormidos cerca de tu luz, por todos lados.
  // Segundos entre uno y otro = ritmo / cuántos acechan. Depende de cuántos te rodean, nunca del
  // tiempo: si no te expandís, la oscuridad espera. Solo se cuelan exploradores livianos: mantienen
  // la alerta sin romper una defensa armada; lo pesado llega cuando encendés su nido.
  // `piedraRota`: desde que se rompe la piedra oscura se cuelan esa cantidad de veces más por minuto, para siempre.
  filtraciones: { primero: 60, alcance: 12, ritmo: 330, minimo: 1.5, piedraRota: 1.15, sinDragon: 1.2, sinNadie: 5, tipos: { comun: 3, rapido: 1 } },
  oscuridad: { danioRecibido: 0.6, alcance: 0.6 },
  vetaRica: { avisa: 90, probabilidad: 0.14, desde: 20, cantidad: 600, factor: 4 },
  prision: { guardias: 6 }, // a qué distancia espera el héroe está en MUNDOS
  // Cada construcción del mismo tipo encarece la siguiente: poco al principio, mucho cuando amontonás.
  // Precio = 1 + n * suave + (n / dureza)³ hasta `pareja`; desde ahí cada una suma siempre lo mismo. Con 20 sale el doble; con 60, seis veces; con 100, doce; con 180, veintiséis.
  encarece: { suave: 0.045, dureza: 45, pareja: 60 },
  encareceMuro: 0.02,
  // Lo que se puede guardar de cada recurso. Al llenarse, las minas esperan: no se pierde nada ni hay apuro.
  almacen: { base: 3000, porHoguera: 1000 },
  costoArbol: 3, // el árbol cuesta esto más que en Oleadas, donde el cristal es escaso
  // Experiencia para subir desde el nivel n = costo * n^curva: [costo, curva]. No hay tope: cada nivel cuesta mucho más que el anterior, porque
  // una base grande gana cien veces más que una que empieza. Medido en partidas reales para que el máximo llegue pasada la mitad del acto dos.
  // `apoyo`: los cuarteles y las torres que frenan o debilitan (menos de `apoyo` de daño por segundo) hacen poco daño, y aprenden de eso.
  aprende: { torre: [4000, 4], apoyo: [600, 3], mina: [1300, 3], muro: [100, 3] },
  aprendeSola: { torre: 400, apoyo: 80, curva: 3 }, // si cada torre aprende sola: gana solo por lo que hace ella
  apoyo: 6,
  costoMejora: 20, curvaMejora: 2.5, // cada rango de una mejora compartida cuesta costoMejora * rango^curvaMejora
};

export const BIOMAS = {
  pradera: { nombre: 'Pradera', enemigos: { comun: 5, rapido: 1 }, cielo: { murcielago: 4, avispon: 1, guiverno: 1 }, yacimientos: { madera: 5, piedra: 5 }, monte: 0.8, agua: 0.86 },
  bosque: { nombre: 'Bosque muerto', enemigos: { comun: 3, rapido: 6 }, cielo: { murcielago: 5, espectro: 1, guiverno: 1 }, yacimientos: { madera: 6, piedra: 2, cristal: 2, hierro: 1 }, monte: 0.76, agua: 0.8 },
  montania: { nombre: 'Sierra quebrada', enemigos: { comun: 4, blindado: 5 }, cielo: { gargola: 5, murcielago: 1, guiverno: 2 }, yacimientos: { madera: 2, piedra: 6, cristal: 3, hierro: 4 }, monte: 0.62, agua: 0.9 },
  desierto: { nombre: 'El desierto', enemigos: { comun: 3, rapido: 5, blindado: 2 }, cielo: { avispon: 2, gargola: 2, murcielago: 1, guiverno: 2 }, yacimientos: { madera: 3, piedra: 5, cristal: 2, hierro: 4 }, monte: 0.8, agua: 0.94 },
  abismo: { nombre: 'El abismo', enemigos: { comun: 3, rapido: 3, blindado: 3, explosivo: 3 }, cielo: { espectro: 5, gargola: 1, guiverno: 2 }, yacimientos: { madera: 3, piedra: 3, cristal: 4, hierro: 3 }, monte: 0.8, agua: 0.9 },
  pantano: { nombre: 'Pantano', enemigos: { comun: 5, explosivo: 4, rapido: 1 }, cielo: { avispon: 5, murcielago: 1, guiverno: 1 }, yacimientos: { madera: 4, piedra: 3, cristal: 3, hierro: 2 }, monte: 0.82, agua: 0.62 },
};
// Los monstruos nuevos del primer mundo: [desde qué misión salen, cuánto pesan al sortear contra los de cada zona].
export const BICHOS = { corredor: [3, 2.5], escupidor: [4, 2], espinoso: [5, 1.5], chispero: [7, 1.5] };
export const ENEMIGO_DESDE = { blindado: 20, explosivo: 20, rapido: 14 }; // distancia al Núcleo

export const HALLAZGOS = { // `da` va en su placa del libro y `texto`, en la página; en el mapa alcanza con el nombre y lo que dio
  ruina: { nombre: 'Ruina', peso: 5, da: 'Materiales, equipo y cartas perdidas', texto: 'Restos del mundo viejo. Entre las piedras quedaron materiales y algo escrito.' },
  torre: { nombre: 'Torre abandonada', peso: 3, da: 'Una torre que ahora dispara para vos', texto: 'Quien la cuidaba no volvió, pero la dejó cargada: ahora dispara para vos.' },
  altar: { nombre: 'Altar del saber', peso: 2, da: 'Experiencia de golpe para una de tus torres', texto: 'Quienes cuidaban el fuego dejaban acá lo que habían aprendido. Se lo enseña de golpe a uno de tus tipos de torre.' },
  santuario: { nombre: 'Santuario', peso: 2, da: '+30 % de daño a las torres que tenga cerca', texto: 'Acá se pasaban la guardia, de mano en mano. Queda en pie para siempre: las torres a 4 casillas hacen 30 % más de daño.' },
};

export { RELATOS, RELATOS_CARCEL } from './datos-historia.js';
export { ISLAS, MISIONES3, NOCHE_DICE } from './datos-islas.js';

// Cada torre del mismo tipo encarece la siguiente: conviene variar y mejorar, no amontonar.
export const ENCARECE_TORRE = 0.15;

// Si la noche se estira, los enemigos pegan cada vez más fuerte. Así ninguna noche es eterna.
export const FURIA = { desde: 90, porSegundo: 0.05 };

// Los guerreros del cuartel (reglas/soldados.js). toque: a qué distancia pegan y traban.
// primero: segundos entre uno y otro al formarse. repone: segundos para reemplazar a un caído (lo divide la `leva` de la torre).
// vuelve: a qué parte de su velocidad regresan al puesto. descansa: parte de su vida que recuperan por segundo sin enemigos a la vista.
// reparte: cuántas casillas "pesa" cada compañero que ya va por un enemigo. margen: casillas de más que miran para rodear una muralla.
// desparramo: entre qué distancias del lugar donde esperan se para cada uno, al azar. aparte: lo mínimo que se separan entre sí.
// `zona`: qué parte del alcance de su torre cuidan los guerreros, alrededor de donde esperan. `desparramo`: entre qué distancias de ese punto se paran.
export const GUERREROS = { velocidad: 2.7, toque: 0.9, zona: 0.6, desparramo: [0.4, 1.3], aparte: 0.6, primero: 0.6, repone: 9, vuelve: 0.7, descansa: 0.06, reparte: 1.3, margen: 4, repiensa: 0.5 };

export const DISTANCIA_ENEMIGO = 2; // no se construye más cerca que esto de un enemigo

// Cuánto "cuesta" abrirse paso por una construcción: más que el camino más largo que entre en el mapa. Así solo rompen si no hay otra salida.
// vista: a cuántas casillas de camino una luz más cercana desvía al que ya iba hacia otra. Más lejos ni la ve.
// `muro` y `otra`: lo que cuesta si se eligió que no respeten los muros. Ahí rompen antes que dar una vuelta larga.
export const RUTAS = { romper: 1e5, vista: 8, muro: 15, otra: 10 };
// Las dos reglas que cambian todo el juego. No están desde el principio: se destraban llegando a un acto (reglas/reglas.js) y se eligen al empezar cada uno.
// `prendida` y `apagada`: lo que queda anotado en la partida, y cómo se cuenta cada una. `nueva`: [título, lo que se explica] la primera vez que aparece.
// En `laberintos` hay partidas viejas con 'si': respetan los muros, y van solo a la luz.
export const REGLAS = {
  laberintos: { nombre: 'Los monstruos respetan los muros', prendida: ['no', 'Solo rompen un muro si les tapa del todo el camino a su objetivo: una luz, o la torre que les dispara. Encerrar una luz no los manda a otra: rompen lo que la encierra. Con muros los llevás por donde quieras.'],
    apagada: ['rompen', 'Rompen lo que se les cruza. Solo lo rodean si la vuelta es corta.'],
    nueva: ['La luz los enceguece', 'Acá ya no ven otra cosa. Apagarla les importa tanto que ya no se frenan a romper lo que encuentran: buscan un paso, por largo que sea, y solo rompen un muro si les tapa del todo el camino. Cambia cómo te defendés: con muros los llevás por donde quieras. Armá pasillos largos que pasen frente a tus torres, y dejales siempre una entrada.'] },
  experiencia: { nombre: 'Cada torre aprende sola', prendida: ['propia', 'Cada una gana su propia experiencia y elige su camino. Una flecha verde marca las que pueden elegir.'],
    apagada: ['grupo', 'Las torres del mismo tipo suben todas juntas y siguen un solo camino.'],
    nueva: ['Cada una por su lado', 'Hasta acá las torres del mismo tipo subían todas juntas. Desde este acto podés hacer que cada una gane su propia experiencia y elija su camino: dos torres iguales pueden terminar haciendo cosas distintas. Pide más atención, y rinde más con pocas torres bien puestas.'] },
};

// Torres, minas y muros eligen un camino, una sola vez, en el nivel 3.
for (const [tipo, caminos] of Object.entries(CAMINOS)) HABILIDADES[tipo] = { 3: caminos };

/** Los dos caminos de un tipo: los suyos o los de su familia (minas, muros). */
export const caminosDe = (tipo) => CONSTRUCCIONES[tipo].paso ? undefined : CAMINOS[tipo] ?? CAMINOS[CONSTRUCCIONES[tipo].familia];

/** Entre qué se elige en cada nivel: { nivel: [opciones] }. La del tipo, o la de su familia (minas, muros). */
export function habilidadesTipo(tipo) {
  return CONSTRUCCIONES[tipo].paso ? undefined : HABILIDADES[tipo] ?? HABILIDADES[CONSTRUCCIONES[tipo].familia]; // la puerta no elige nada: sigue a su muro
}

// Árbol de mejoras: se paga con cristal y vale para toda la base. Tres ramas, una por tema; cada fila es un camino.
// lugar: [columna, fila]. pide: el nodo anterior. rangos: cuántas veces se sube (por defecto, una).
// mult y suma: por rango, a las construcciones de `en` (un tipo, una familia o un recurso; sin `en`, a todas).
// general: por rango, todo lo que no es atributo de una construcción (se lee con `bono`).
// final: remate de un camino; entra uno solo por rama. solo: el modo donde existe. torre: hay que tenerla en el equipo.
export const PRECIO_ARBOL = [8, 12, 18, 25, 35, 150]; // cristal del primer rango según la columna; el segundo cuesta el doble, etc.
export const RANGOS_PARA_FINAL = 12; // mejoras que hay que tener en la rama antes de elegir su final
export const RAMAS = {
  luz: { nombre: 'Luz', caminos: ['El faro', 'El Núcleo', 'La sombra'] },
  recursos: { nombre: 'Recursos', caminos: ['La mina', 'El oficio', 'La fortuna'] },
  pelea: { nombre: 'Pelea', caminos: { 0: 'La guerra', 1: 'Maestros', 3: 'La muralla' } },
};
const X = 'expansion';
export const ARBOL = {
  mecha: { rama: 'luz', lugar: [0, 0], solo: X, rangos: 2, icono: 'llama', nombre: 'Mecha larga', texto: 'El Núcleo, los faroles y las hogueras iluminan 1 casilla más.', general: { luz: 1 } },
  aceite: { rama: 'luz', lugar: [1, 0], pide: 'mecha', solo: X, rangos: 4, icono: 'moneda', nombre: 'Aceite barato', texto: 'Los faroles cuestan 7 % menos.', general: { 'ahorro.farol': 0.07 } },
  vidrio: { rama: 'luz', lugar: [2, 0], pide: 'aceite', solo: X, rangos: 4, icono: 'corazon', nombre: 'Vidrio templado', texto: '+25 % de vida a los faroles.', en: 'farol', mult: { vida: 0.25 } },
  pabilo: { rama: 'luz', lugar: [3, 0], pide: 'vidrio', solo: X, rangos: 3, icono: 'cruz', nombre: 'Pabilo vivo', texto: 'Los faroles se reparan solos: 1,5 de vida por segundo.', en: 'farol', suma: { regenera: 1.5 } },
  hogar: { rama: 'luz', lugar: [4, 0], pide: 'pabilo', solo: X, rangos: 3, icono: 'escudo', nombre: 'Gran hogar', texto: '+30 % de vida y +60 de escudo a las hogueras.', en: 'hoguera', mult: { vida: 0.3 }, suma: { escudo: 60 } },
  sol: { rama: 'luz', lugar: [5, 0], pide: 'hogar', solo: X, final: true, icono: 'sol', nombre: 'Sol chico', texto: 'Todas tus luces iluminan 2 casillas más.', general: { luz: 2 } },
  corazon: { rama: 'luz', lugar: [0, 1], rangos: 5, icono: 'corazon', nombre: 'Corazón firme', texto: '+20 % de vida al Núcleo.', en: 'nucleo', mult: { vida: 0.2 } },
  latido: { rama: 'luz', lugar: [1, 1], pide: 'corazon', rangos: 4, icono: 'cruz', nombre: 'Latido', texto: 'El Núcleo recupera 1 de vida por segundo.', en: 'nucleo', suma: { regenera: 1 } },
  manto: { rama: 'luz', lugar: [2, 1], pide: 'latido', rangos: 4, icono: 'escudo', nombre: 'Manto de brasa', texto: '+50 de escudo al Núcleo.', en: 'nucleo', suma: { escudo: 50 } },
  claridad: { rama: 'luz', lugar: [3, 1], pide: 'manto', rangos: 5, icono: 'sol', nombre: 'Claridad', texto: 'Los enemigos iluminados reciben 4 % más de daño.', general: { claridad: 0.04 } },
  encandilar: { rama: 'luz', lugar: [4, 1], pide: 'claridad', rangos: 4, icono: 'ojo', nombre: 'Encandilar', texto: 'Los enemigos iluminados caminan 4 % más lento.', general: { encandilar: 0.04 } },
  segunda: { rama: 'luz', lugar: [5, 1], pide: 'encandilar', final: true, icono: 'llama', nombre: 'Segunda brasa', texto: 'Una vez por partida, si el Núcleo cae, revive con toda su vida y aturde a los que lo rodean.', general: { renacer: 1 } },
  vigilia: { rama: 'luz', lugar: [0, 2], solo: X, rangos: 4, icono: 'luna', nombre: 'Vigilia', texto: 'Los que se cuelan desde la oscuridad tardan 12 % más en venir.', general: { vigilia: 0.12 } },
  pisada: { rama: 'luz', lugar: [1, 2], pide: 'vigilia', solo: X, rangos: 4, icono: 'bota', nombre: 'Pisada firme', texto: 'La oscuridad le quita al héroe 15 % menos de fuerza y velocidad.', general: { heroeSombra: 0.15 } },
  aliento: { rama: 'luz', lugar: [2, 2], pide: 'pisada', solo: X, rangos: 4, icono: 'gota', nombre: 'Aliento', texto: 'El héroe gasta 10 % menos de ki en la oscuridad.', general: { heroeKi: 0.1 } },
  propia: { rama: 'luz', lugar: [3, 2], pide: 'aliento', solo: X, rangos: 3, icono: 'llama', nombre: 'Luz propia', texto: 'El héroe ilumina media casilla más.', general: { heroeLuz: 0.5 } },
  suenio: { rama: 'luz', lugar: [4, 2], pide: 'propia', solo: X, rangos: 4, icono: 'luna', nombre: 'Sueño profundo', texto: 'Los nidos vencidos tardan 25 % más en volver a llenarse.', general: { suenio: 0.25 } },
  paz: { rama: 'luz', lugar: [5, 2], pide: 'suenio', solo: X, final: true, icono: 'sol', nombre: 'Tierra en paz', texto: 'Los nidos que venciste no vuelven a llenarse nunca más.', general: { paz: 1 } },

  picos: { rama: 'recursos', lugar: [0, 0], rangos: 5, icono: 'pico', nombre: 'Picos templados', texto: '+6 % de producción a todas las minas.', en: 'mina', mult: { produccion: 0.06 } },
  hachas: { rama: 'recursos', lugar: [1, 0], pide: 'picos', rangos: 4, icono: 'hacha', nombre: 'Hachas dobles', texto: '+10 % de madera.', en: 'madera', mult: { produccion: 0.1 } },
  cinceles: { rama: 'recursos', lugar: [2, 0], pide: 'hachas', rangos: 4, icono: 'roca', nombre: 'Cinceles', texto: '+10 % de piedra.', en: 'piedra', mult: { produccion: 0.1 } },
  fundicion: { rama: 'recursos', lugar: [3, 0], pide: 'cinceles', rangos: 4, icono: 'lingote', nombre: 'Fundición', texto: '+12 % de hierro.', en: 'hierro', mult: { produccion: 0.12 } },
  pulido: { rama: 'recursos', lugar: [4, 0], pide: 'fundicion', rangos: 4, icono: 'gema', nombre: 'Pulido fino', texto: '+12 % de cristal.', en: 'cristal', mult: { produccion: 0.12 } },
  madre: { rama: 'recursos', lugar: [5, 0], pide: 'pulido', final: true, icono: 'pico', nombre: 'Veta madre', texto: 'Las minas tienen 25 % de probabilidad de sacar el doble.', en: 'mina', suma: { suerte: 0.25 } },
  oficio: { rama: 'recursos', lugar: [0, 1], rangos: 5, icono: 'martillo', nombre: 'Oficio', texto: 'Construir cuesta 3 % menos.', general: { ahorro: 0.03 } },
  almacen: { rama: 'recursos', lugar: [1, 1], pide: 'oficio', solo: X, rangos: 5, icono: 'caja', nombre: 'Estantes', texto: 'El depósito guarda 25 % más de cada recurso.', general: { almacen: 0.25 } },
  puntales: { rama: 'recursos', lugar: [2, 1], pide: 'almacen', rangos: 4, icono: 'corazon', nombre: 'Puntales', texto: '+25 % de vida a las minas.', en: 'mina', mult: { vida: 0.25 } },
  retazos: { rama: 'recursos', lugar: [3, 1], pide: 'puntales', rangos: 4, icono: 'moneda', nombre: 'Retazos', texto: 'Reparar cuesta 15 % menos.', general: { reparar: 0.15 } },
  remiendo: { rama: 'recursos', lugar: [4, 1], pide: 'retazos', rangos: 4, icono: 'cruz', nombre: 'Remiendo', texto: 'Todo se repara solo: 0,5 de vida por segundo.', suma: { regenera: 0.5 } },
  obra: { rama: 'recursos', lugar: [5, 1], pide: 'remiendo', final: true, icono: 'martillo', nombre: 'Gran obra', texto: 'Repetir la misma construcción encarece 35 % menos la siguiente.', general: { obra: 0.35 } },
  botin: { rama: 'recursos', lugar: [0, 2], solo: X, rangos: 5, icono: 'caja', nombre: 'Buen botín', texto: 'Ruinas y meteoritos dan 12 % más.', general: { botin: 0.12 } },
  cielo: { rama: 'recursos', lugar: [1, 2], pide: 'botin', solo: X, rangos: 4, icono: 'cometa', nombre: 'Cielo inquieto', texto: 'Los meteoritos caen 8 % más seguido.', general: { cielo: 0.08 } },
  regateo: { rama: 'recursos', lugar: [2, 2], pide: 'cielo', rangos: 4, icono: 'moneda', nombre: 'Regateo', texto: 'Al vender recuperás 5 % más.', general: { venta: 0.05 } },
  saber: { rama: 'recursos', lugar: [3, 2], pide: 'regateo', rangos: 5, icono: 'libro', nombre: 'Saber viejo', texto: 'Las construcciones ganan 6 % más de experiencia.', general: { saber: 0.06 } },
  vetas: { rama: 'recursos', lugar: [4, 2], pide: 'saber', solo: X, rangos: 4, icono: 'gema', nombre: 'Vetas hondas', texto: 'Las vetas ricas duran 25 % más.', general: { vetas: 0.25 } },
  cosecha: { rama: 'recursos', lugar: [5, 2], pide: 'vetas', final: true, icono: 'gema', nombre: 'Cosecha oscura', texto: 'Uno de cada cuatro enemigos vencidos deja 1 de cristal.', general: { cosecha: 0.25 } },

  punteria: { rama: 'pelea', lugar: [0, 0], rangos: 5, icono: 'mira', nombre: 'Puntería', texto: '+5 % de daño.', mult: { danio: 0.05 } },
  ritmo: { rama: 'pelea', lugar: [1, 0], pide: 'punteria', rangos: 5, icono: 'rayo', nombre: 'Ritmo', texto: '+4 % de cadencia.', mult: { cadencia: 0.04 } },
  ojo: { rama: 'pelea', lugar: [2, 0], pide: 'ritmo', rangos: 3, icono: 'ojo', nombre: 'Ojo largo', texto: '+0,4 de alcance a las torres.', en: 'torre', suma: { alcance: 0.4 } },
  cazajefes: { rama: 'pelea', lugar: [3, 0], pide: 'ojo', rangos: 4, icono: 'corona', nombre: 'Cazajefes', texto: 'Los jefes reciben 10 % más de daño.', general: { cazajefes: 0.1 } },
  bandera: { rama: 'pelea', lugar: [4, 0], pide: 'cazajefes', rangos: 3, icono: 'bandera', nombre: 'Voz de mando', texto: 'Estandartes, talleres, santuarios y faroles especiales llegan media casilla más lejos.', general: { aura: 0.5 } },
  furia: { rama: 'pelea', lugar: [5, 0], pide: 'bandera', final: true, icono: 'llama', nombre: 'Furia', texto: '+25 % de daño y +10 % de cadencia.', mult: { danio: 0.25, cadencia: 0.1 } },
  mFlechas: { rama: 'pelea', lugar: [1, 1], torre: 'flechas', rangos: 5, nombre: 'Maestro arquero', texto: 'Torre de flechas: +5 % de daño y 3 % de probabilidad de golpe triple.', en: 'flechas', mult: { danio: 0.05 }, suma: { critico: 0.03 } },
  mCuartel: { rama: 'pelea', lugar: [1, 8], torre: 'cuartel', rangos: 5, nombre: 'Maestro de armas', texto: 'Cuartel: sus guerreros pegan 5 % más y tienen 6 % más de vida.', en: 'cuartel', mult: { danio: 0.05, aguante: 0.06 } },
  mCanon: { rama: 'pelea', lugar: [2, 1], torre: 'canon', rangos: 5, nombre: 'Maestro artillero', texto: 'Cañón: +5 % de daño y +6 % de radio.', en: 'canon', mult: { danio: 0.05, radio: 0.06 } },
  mHielo: { rama: 'pelea', lugar: [3, 1], torre: 'hielo', rangos: 5, nombre: 'Maestro del frío', texto: 'Torre de hielo: frena 3 % más y el frío dura 0,3 s más.', en: 'hielo', suma: { freno: 0.03, frenoDura: 0.3 } },
  mBrasero: { rama: 'pelea', lugar: [4, 1], torre: 'brasero', rangos: 5, nombre: 'Maestro del fuego', texto: 'Brasero: +5 % de daño y +0,12 de alcance.', en: 'brasero', mult: { danio: 0.05 }, suma: { alcance: 0.12 } },
  remate: { rama: 'pelea', lugar: [5, 1], final: true, icono: 'calavera', nombre: 'Golpe de gracia', texto: 'Todo enemigo que queda con menos de 15 % de vida muere al instante. No vale para jefes.', general: { remate: 0.15 } },
  mEsporas: { rama: 'pelea', lugar: [1, 2], torre: 'esporas', rangos: 5, nombre: 'Maestro del veneno', texto: 'Nido de esporas: +8 % de veneno y +5 % de radio.', en: 'esporas', mult: { veneno: 0.08, radio: 0.05 } },
  mTesla: { rama: 'pelea', lugar: [2, 2], torre: 'tesla', rangos: 3, nombre: 'Maestro del rayo', texto: 'Torre de rayos: +5 % de daño y 1 salto más.', en: 'tesla', mult: { danio: 0.05 }, suma: { saltos: 1 } },
  mBallesta: { rama: 'pelea', lugar: [3, 2], torre: 'ballesta', rangos: 5, nombre: 'Maestro ballestero', texto: 'Ballesta pesada: +8 % de daño y +0,2 de alcance.', en: 'ballesta', mult: { danio: 0.08 }, suma: { alcance: 0.2 } },
  mMortero: { rama: 'pelea', lugar: [4, 2], torre: 'mortero', rangos: 5, nombre: 'Maestro bombardero', texto: 'Mortero: +5 % de radio y +5 % de cadencia.', en: 'mortero', mult: { radio: 0.05, cadencia: 0.05 } },
  // Los de las torres que se compran en la tienda. En pantalla van juntos con los otros maestros, sin importar la fila.
  mFuelle: { rama: 'pelea', lugar: [1, 4], torre: 'fuelle', rangos: 5, nombre: 'Maestro del viento', texto: 'Fuelle: empuja 6 % más lejos y +4 % de cadencia.', en: 'fuelle', mult: { empuje: 0.06, cadencia: 0.04 } },
  mSierra: { rama: 'pelea', lugar: [2, 4], torre: 'sierra', rangos: 5, nombre: 'Maestro aserrador', texto: 'Sierra: +5 % de daño y +0,08 de alcance.', en: 'sierra', mult: { danio: 0.05 }, suma: { alcance: 0.08 } },
  mCatapulta: { rama: 'pelea', lugar: [3, 4], torre: 'catapulta', rangos: 5, nombre: 'Maestro catapultero', texto: 'Catapulta: +5 % de daño y +5 % de radio.', en: 'catapulta', mult: { danio: 0.05, radio: 0.05 } },
  mBrea: { rama: 'pelea', lugar: [4, 4], torre: 'brea', rangos: 5, nombre: 'Maestro de la brea', texto: 'Caldero de brea: +8 % de daño y los charcos duran 8 % más.', en: 'brea', mult: { danio: 0.08, dura: 0.08 } },
  mZarza: { rama: 'pelea', lugar: [1, 5], torre: 'zarza', rangos: 5, nombre: 'Maestro de la zarza', texto: 'Corazón de zarza: +5 % de daño y chupa 5 % más de vida.', en: 'zarza', mult: { danio: 0.05 }, suma: { drena: 0.05 } },
  mArpon: { rama: 'pelea', lugar: [2, 5], torre: 'arpon', rangos: 5, nombre: 'Maestro arponero', texto: 'Arpón: +6 % de daño y arrastra 5 % más.', en: 'arpon', mult: { danio: 0.06, atrae: 0.05 } },
  mGuillotina: { rama: 'pelea', lugar: [3, 5], torre: 'guillotina', rangos: 5, nombre: 'Maestro verdugo', texto: 'Guillotina: +5 % de daño y termina a los que tienen 1 % más de vida.', en: 'guillotina', mult: { danio: 0.05 }, suma: { remata: 0.01 } },
  mCuervos: { rama: 'pelea', lugar: [4, 5], torre: 'cuervos', rangos: 5, nombre: 'Maestro cuervero', texto: 'Torre de cuervos: +5 % de daño y 2 % de probabilidad de golpe triple.', en: 'cuervos', mult: { danio: 0.05 }, suma: { critico: 0.02 } },
  mMolinete: { rama: 'pelea', lugar: [1, 6], torre: 'molinete', rangos: 5, nombre: 'Maestro del molinete', texto: 'Molinete: +4 % de daño y se acelera 6 % más rápido.', en: 'molinete', mult: { danio: 0.04, acelera: 0.06 } },
  mMinera: { rama: 'pelea', lugar: [2, 6], torre: 'minera', rangos: 5, nombre: 'Maestro minador', texto: 'Siembraminas: +6 % de daño y +5 % de radio.', en: 'minera', mult: { danio: 0.06, radio: 0.05 } },
  mEspejo: { rama: 'pelea', lugar: [3, 6], torre: 'espejo', rangos: 5, nombre: 'Maestro del espejo', texto: 'Espejo solar: +4 % de daño y concentra 6 % más.', en: 'espejo', mult: { danio: 0.04, enfoque: 0.06 } },
  mCampana: { rama: 'pelea', lugar: [4, 6], torre: 'campana', rangos: 5, nombre: 'Maestro campanero', texto: 'Campana: aturde 0,08 s más y +0,1 de alcance.', en: 'campana', suma: { aturde: 0.08, alcance: 0.1 } },
  mOjo: { rama: 'pelea', lugar: [1, 7], torre: 'ojo', rangos: 5, nombre: 'Maestro del ojo', texto: 'Ojo maldito: su marca suma 2 % más de daño y dura 6 % más.', en: 'ojo', mult: { marcaDura: 0.06 }, suma: { marca: 0.02 } },
  mPrisma: { rama: 'pelea', lugar: [2, 7], torre: 'prisma', rangos: 5, nombre: 'Maestro de la luz', texto: 'Prisma: +5 % de daño y +0,15 de alcance.', en: 'prisma', mult: { danio: 0.05 }, suma: { alcance: 0.15 } },
  mAlambique: { rama: 'pelea', lugar: [3, 7], torre: 'alambique', rangos: 5, nombre: 'Maestro alquimista', texto: 'Alambique: +6 % de daño y cada vencido deja 0,5 más de madera y piedra.', en: 'alambique', mult: { danio: 0.06 }, suma: { botin: 0.5 } },
  mCohetes: { rama: 'pelea', lugar: [4, 7], torre: 'cohetes', rangos: 5, nombre: 'Maestro cohetero', texto: 'Lanzacohetes: +5 % de daño y +4 % de radio.', en: 'cohetes', mult: { danio: 0.05, radio: 0.04 } },
  mCerbatana: { rama: 'pelea', lugar: [2, 8], torre: 'cerbatana', rangos: 5, nombre: 'Maestro del dardo', texto: 'Cerbatana: +6 % de sangrado y +0,1 de alcance.', en: 'cerbatana', mult: { sangra: 0.06 }, suma: { alcance: 0.1 } },
  mBoleadoras: { rama: 'pelea', lugar: [3, 8], torre: 'boleadoras', rangos: 5, nombre: 'Maestro boleador', texto: 'Boleadoras: +5 % de daño y voltean 0,06 segundos más.', en: 'boleadoras', mult: { danio: 0.05 }, suma: { aturde: 0.06 } },
  mRompecorazas: { rama: 'pelea', lugar: [4, 8], torre: 'rompecorazas', rangos: 5, nombre: 'Maestro herrero', texto: 'Rompecorazas: +5 % de daño y +6 % de vida.', en: 'rompecorazas', mult: { danio: 0.05, vida: 0.06 } },
  mRepetidora: { rama: 'pelea', lugar: [1, 9], torre: 'repetidora', rangos: 3, nombre: 'Maestro armero', texto: 'Repetidora: +5 % de daño y guarda 1 virote más.', en: 'repetidora', mult: { danio: 0.05 }, suma: { cargador: 1 } },
  mArcoLargo: { rama: 'pelea', lugar: [2, 9], torre: 'arcoLargo', rangos: 5, nombre: 'Maestro vigía', texto: 'Arco largo: +4 % de daño y +0,2 de alcance.', en: 'arcoLargo', mult: { danio: 0.04 }, suma: { alcance: 0.2 } },
  mTrabuco: { rama: 'pelea', lugar: [3, 9], torre: 'trabuco', rangos: 5, nombre: 'Maestro trabuquero', texto: 'Trabuco: +5 % de daño y +5 % de apertura.', en: 'trabuco', mult: { danio: 0.05, cono: 0.05 } },
  mGrilletes: { rama: 'pelea', lugar: [4, 9], torre: 'grilletes', rangos: 5, nombre: 'Maestro carcelero', texto: 'Grilletes: la cadena dura 8 % más y comparte 1 % más del daño.', en: 'grilletes', mult: { cadenaDura: 0.08 }, suma: { comparte: 0.01 } },
  cimientos: { rama: 'pelea', lugar: [0, 3], rangos: 5, icono: 'corazon', nombre: 'Cimientos', texto: '+6 % de vida a todo lo construido.', mult: { vida: 0.06 } },
  argamasa: { rama: 'pelea', lugar: [1, 3], pide: 'cimientos', rangos: 5, icono: 'muro', nombre: 'Argamasa', texto: '+12 % de vida a los muros.', en: 'muro', mult: { vida: 0.12 } },
  puas: { rama: 'pelea', lugar: [2, 3], pide: 'argamasa', rangos: 4, icono: 'pua', nombre: 'Púas', texto: 'Los muros devuelven 1,5 de daño por golpe.', en: 'muro', suma: { espinas: 1.5 } },
  escudos: { rama: 'pelea', lugar: [3, 3], pide: 'puas', rangos: 5, icono: 'escudo', nombre: 'Escudos de brasa', texto: '+7 de escudo a todo lo construido.', suma: { escudo: 7 } },
  cantera: { rama: 'pelea', lugar: [4, 3], pide: 'escudos', rangos: 4, icono: 'roca', nombre: 'Cantera propia', texto: 'Los muros cuestan 8 % menos.', general: { 'ahorro.muro': 0.08 } },
  bastion: { rama: 'pelea', lugar: [5, 3], pide: 'cantera', final: true, icono: 'muro', nombre: 'Bastión', texto: 'Todo lo construido recibe 20 % menos de daño.', general: { bastion: 0.2 } },
};

// enemigos: cuánto se multiplican su vida y su daño. En Expansión, además: `cantidad`, cuántos más salen de cada nido y se
// cuelan; `cueva`, cuánto más duro es el dragón y su bosque; `enCueva`, cuántas veces más monstruos hay adentro; `crece`, cuánto más fuertes se hacen entre la primera hoguera y la última, porque el héroe y la base también crecen.
// La medida: Tranquilo se gana sin comprar nada; en Brutal, sin nada de la tienda se pierde siempre y con todo al máximo se puede (tests/expedicion.js, KIT=todo).
// Lo que sube es la fuerza y no la cantidad: más monstruos hacen lento el juego.
// cuevaPega: cuánto más pega lo que hay en la cueva del dragón (él incluido). Sin esto, al héroe que llega bien equipado no lo tocaban:
// medido con un héroe de nivel 16 y equipo de nivel 6 en Brutal, esquivando no bajaba del 62 % de la vida. Desde que la cueva ya no regala equipo celestial por el
// camino (versión 136) se midió con el héroe de una partida real (nivel 16, 5000 de vida): con 2,5 gana cayendo 8 o 9 veces si esquiva, y pierde si no.
// carcelPega y carcelVida: lo mismo para los calabozos y el foso del acto dos, donde además aguantan más. Antes no tenían nada y se hacían caminando: medido con el héroe de una partida real
// (nivel 20, todo el equipo de nivel 8 fusionado, 8300 de vida) no bajaba del 90 %. Con 9 y 3 gana cayendo 2 o 3 veces si esquiva, y pierde si no.
// islas: cuánto más duro es todo en el acto tres. Medido jugándolo entero con el héroe de una partida real (nivel 25, torres de nivel 10): sin esto ganaba en Brutal en 9 minutos, igual que en Normal;
// con 2 todavía gana siempre y con 2,7 no gana nunca.
export const DIFICULTADES = {
  facil: { nombre: 'Tranquilo', texto: 'Se puede ganar con lo que viene de entrada.', enemigos: 1.6, brasas: 1.5, cantidad: 1.8, crece: 1.5, cueva: 1.6, enCueva: 6 },
  normal: { nombre: 'Normal', texto: 'Conviene traer algunas compras de la tienda.', enemigos: 2.35, brasas: 2, cantidad: 1.8, crece: 1.4, cueva: 1.5, enCueva: 6 },
  dificil: { nombre: 'Difícil', texto: 'Hace falta buena parte de la tienda.', enemigos: 2.7, brasas: 2.75, cantidad: 1.8, crece: 1.3, cueva: 1.45, enCueva: 6, cuevaPega: 1.3, carcelPega: 2.5, carcelVida: 1.5, islas: 1.5 },
  brutal: { nombre: 'Brutal', texto: 'Parece imposible. Vení con todo al máximo. Solo acá se fusionan las piezas del héroe.', enemigos: 3.85, brasas: 4, cantidad: 1.8, crece: 1.25, cueva: 1.3, enCueva: 6, cuevaPega: 2.5, carcelPega: 9, carcelVida: 3, islas: 2.25 },
};

// Cuando el héroe anda por la oscuridad: a los `primera` segundos salen los primeros y después cada `cada`. Son `base`, más
// `crece` según cuántas hogueras arden, y la dificultad los multiplica. Aparecen entre `min` y `max` casillas.
// ve: desde dónde lo siguen. enPaz: qué parte queda si eligió Tierra en paz.
// Cuando el héroe vuela fuera de la luz de la base: a los `primera` segundos sale la primera bandada y después cada `cada`, si
// de la anterior no quedan más de `quedan`. Aparecen entre `min` y `max` casillas. seVan: segundos que tardan en irse si baja.
// nivel: van a la par del héroe (su nivel por esto), aunque la zona sea más tranquila.
// ki: parte de todo su aliento que le devuelve cada uno que él remata en el aire, para que la pelea pueda seguir.
export const CIELO = { primera: 4, cada: 13, quedan: 1, maximo: 9, min: 11, max: 15, ve: 14, muerde: 1.05, toca: 0.55, seVan: 4, guivernoDesde: 30, ki: 0.05, nivel: 0.35 };

export const EMBOSCADA = { primera: 7, cada: 13.5, base: 2, crece: 2, maximo: 16, min: 8, max: 12, ve: 20, enPaz: 0.5 };

// primera: a cuántas casillas del Núcleo queda la hoguera más cercana. Sin eso, todas quedan lejos por igual.
// `prision`: a cuántas casillas del Núcleo está atado el héroe. Lejos, para que la primera misión se juegue un buen rato solo con la base.
export const MUNDOS = {
  chico: { nombre: 'Chico', lado: 128, hogueras: 3, prision: 33 },
  grande: { nombre: 'Grande', lado: 192, hogueras: 5, primera: 35, prision: 40 },
};

// Las madrigueras (reglas/madrigueras.js): dos cuevas en la piedra de la pared del borde del mundo. rumbos: en cuántas direcciones se busca dónde ponerlas. pegada: a cuántas
// casillas de la pared, como mucho, tiene que estar el lugar por donde salen. porSegundo: cuántos monstruos salen, sumando todas las que tu luz esté tocando, según la dificultad. porPaso y tope: para no enlentecer la computadora,
// no salen más de tantos por paso del juego ni hay más de tantos de los suyos vivos a la vez.
// Los pantanos (reglas/pantanos.js): charcos de oscuridad en lo que nunca se alumbró. desde: a cuántas casillas del Núcleo empiezan. cuantos: en el mundo chico (crece con el
// tamaño). radio: el de la mancha principal. mas: cuántas manchas más chicas se le pegan. aparte: lo que se separan entre sí. lejos: lo que se apartan de hogueras, cuevas y
// demás. paso: a qué parte de su velocidad camina el héroe adentro.
export const PANTANOS = { desde: 20, cuantos: 34, radio: [1.3, 2.3], mas: [1, 3], aparte: 6, lejos: 5, paso: 0.35 };
export const MADRIGUERAS = { cuantas: 2, rumbos: 120, pegada: 3, porSegundo: { facil: 1 / 3, normal: 0.7, dificil: 1.2, brutal: 2 }, porPaso: 3, tope: 160 };
// Fusionar (reglas/fusion.js): dos piezas iguales hacen una más fuerte. en: la dificultad donde se puede. costo: por cada nivel al que sube, de lo que más sobra.
// da: lo que suma cada nivel, con los mismos nombres que RASGOS. Lo que ya se fusionó vale siempre.
export const FUSION = {
  en: 'brutal', costo: { madera: 1000, piedra: 1000 },
  da: {
    arma: [{ texto: '+12 % de daño', danio: 0.12 }, { texto: '+12 % de golpes por segundo', cadencia: 0.12 }, { texto: 'Cura el 4 % del daño que hace', robo: 0.04 }, { texto: 'Golpea a 1 enemigo más', blancos: 1 }, { texto: '+25 % de daño', danio: 0.25 }],
    armadura: [{ texto: '+12 % de vida', vida: 0.12 }, { texto: 'Devuelve el 25 % de cada golpe', espinas: 0.25 }, { texto: 'En la luz se cura 50 % más', cura: 0.5 }, { texto: 'Camina 8 % más rápido', velocidad: 0.08 }, { texto: '+25 % de vida', vida: 0.25 }],
    amuleto: [{ texto: '+12 % de ki', ki: 0.12 }, { texto: 'Recupera ki 30 % más rápido', recargaKi: 0.3 }, { texto: 'Los poderes se recargan 8 % antes', espera: -0.08 }, { texto: 'Ilumina 1 casilla más', luz: 1 }, { texto: '+25 % de ki', ki: 0.25 }],
    casco: [{ texto: '+8 % de vida', vida: 0.08 }, { texto: '+8 % de ki', ki: 0.08 }, { texto: 'Ilumina media casilla más', luz: 0.5 }, { texto: 'Los poderes se recargan 6 % antes', espera: -0.06 }, { texto: '+15 % de vida', vida: 0.15 }],
    guantes: [{ texto: '+8 % de daño', danio: 0.08 }, { texto: '+8 % de golpes por segundo', cadencia: 0.08 }, { texto: 'Llega un cuarto de casilla más lejos', largo: 0.25 }, { texto: 'Curan el 3 % del daño que hace', robo: 0.03 }, { texto: '+15 % de daño', danio: 0.15 }],
    rodilleras: [{ texto: 'Camina 5 % más rápido', velocidad: 0.05 }, { texto: '+6 % de vida', vida: 0.06 }, { texto: 'La oscuridad le gasta 10 % menos de ki', gastoKi: -0.1 }, { texto: 'Recupera ki 20 % más rápido', recargaKi: 0.2 }, { texto: '+12 % de vida', vida: 0.12 }],
    botas: [{ texto: 'Camina 5 % más rápido', velocidad: 0.05 }, { texto: '+6 % de ki', ki: 0.06 }, { texto: 'Lo descubren desde 15 % más cerca', sigilo: 0.15 }, { texto: '+8 % de golpes por segundo', cadencia: 0.08 }, { texto: '+12 % de daño', danio: 0.12 }],
    escudo: [{ texto: '+6 % de ki', ki: 0.06 }, { texto: 'Devuelve el 15 % de cada golpe', espinas: 0.15 }, { texto: '+6 % de vida', vida: 0.06 }, { texto: 'Recupera ki 20 % más rápido', recargaKi: 0.2 }, { texto: '+12 % de vida', vida: 0.12 }],
  },
};
// Avivar el Núcleo (reglas/nucleo.js). espera: segundos desde que empieza la partida, y entre una vez y otra. brasas y piedras: lo que cuesta
// cada vez, de lo que queda entre partidas. brotes: yacimientos que nacen al hacer florecer un recurso, a `dondeBrota` casillas del Núcleo, de `brote` casillas cada uno.
// crece: cuánto más fuerte pega un poder de dios por cada vez que se avivó.
// esperas: segundos que tarda el Núcleo en juntar cada carga de fuerza (la primera, la segunda, la tercera); luego: lo que tardan todas las que siguen.
// Mientras tenga una sin usar, el reloj no corre: no se acumulan.
// pide: desde qué carga hace falta haber avanzado, y en qué. Hasta entonces el reloj queda quieto; cuando se cumple, recién ahí empieza a contar la espera.
// base: lo que tiene que haber puesto para que empiece a juntar la primera: antes se cargaba solo, sin un farol puesto. Una vez que arrancó, no se frena aunque después le rompan algo.
// maximo: cuántas veces se lo puede avivar en toda la partida; después queda en su máximo esplendor.
// horda: lo que cuesta avivarlo. A los `demora` segundos atacan por los 8 rumbos: cuántos por rumbo y cuántos jefes, según qué vez sea. `por`: cuánto se multiplica
// todo eso, sin contar los jefes. La décima es menos que lo que trae romper la piedra oscura (PIEDRA.venganza), que tiene que seguir siendo lo más grande de la partida.
export const AVIVAR = {
  horda: { demora: 10, por: 1.8, porRumbo: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], jefes: [0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
  pide: { piedra: 3, segundaHoguera: 4, base: { farol: 15, mina: 10, torre: 10 } },
  esperas: [300, 600, 480], luego: 600, maximo: 10, brasas: 10, piedras: 2, brotes: 3, brote: 2, dondeBrota: [3, 9], crece: 0.3,
};
// Los poderes de dios: se aprenden avivando el Núcleo, quedan para toda la partida y se lanzan sobre el mapa. espera: segundos entre un uso y otro; ninguno menos de 7 minutos, que son para el momento bravo y no para cada pelea.
// contraPropios: qué parte del golpe siente un gran jefe de la historia (a ésos los vence el héroe). demora: lo que tarda en caer. dura: cuánto queda la zona. quema: daño por segundo. cura: parte de la vida por segundo.
export const DIOSES = {
  meteoro: { nombre: 'Meteoro', texto: 'Cae un meteorito enorme donde marques: destroza, deja quietos a los que sobreviven y el suelo sigue ardiendo 15 segundos.', espera: 540, radio: 5, danio: 1600, aturde: 3, demora: 1.5, dura: 15, quema: 110, contraPropios: 0.55 },
  sol: { nombre: 'Luz del sol', texto: 'Por 20 segundos cae una luz tan fuerte que quema a todo monstruo que pise la zona.', espera: 480, radio: 4.5, dura: 20, quema: 90 },
  manantial: { nombre: 'Manantial', texto: 'Por 25 segundos, todo lo tuyo que esté en la zona se cura: torres, muros, guerreros y el héroe.', espera: 420, radio: 5, dura: 25, cura: 0.06 },
};

// Las esencias: lo que dejaron las almas que se fueron por miedo. Solo se ven y se juntan con los ojos del héroe (reglas/esencias.js), y cada una se usa una vez.
// tope: cuántas lleva encima, en total. enMapa: cuántas hay a la vez; vuelve: segundos hasta que aparece otra. lejos y separadas: del Núcleo y entre ellas, como parte del mapa. alSalir: a qué distancia del portal van las dos primeras.
// dura: segundos que obra. don: lo que le suma (como el de los poderes). enLuz: la oscuridad no le gasta ki ni lo debilita. golpea: las que pegan solas.
// Fuertes y largas, pero menos que un poder de dios: valen para una pelea entera, no para borrarla del mapa.
export const ESENCIAS = {
  tope: 20, enMapa: 16, vuelve: 40, lejos: 0.08, separadas: 0.07, alSalir: [4, 8],
  peso: { comun: 6, rara: 3, unica: 1 }, rarezas: { comun: 'Común', rara: 'Rara', unica: 'Muy rara' },
  golpea: { hoguera: { cada: 0.5, radio: 3.5, danio: 12 }, tormenta: { cada: 1.4, radio: 9, danio: 110, aturde: 0.6 }, regreso: { acomoda: 2.5 } },
  tipos: {
    coraje: { nombre: 'Coraje del herrero', texto: 'Pegás 80 % más fuerte, con el arma y con los poderes.', dura: 75, rareza: 'comun', color: '#ff7a3c', don: { fuerza: 0.8 } },
    prisa: { nombre: 'Piernas de la mensajera', texto: 'Corrés 50 % más rápido.', dura: 90, rareza: 'comun', color: '#ffe14d', don: { velocidad: 0.5 } },
    espalda: { nombre: 'Espalda del minero', texto: 'Cada golpe te duele la mitad.', dura: 75, rareza: 'comun', color: '#6fb0ff', don: { aguante: 0.5 } },
    canto: { nombre: 'Canto de la partera', texto: 'Te curás solo, sin parar: toda tu vida en medio minuto.', dura: 60, rareza: 'comun', color: '#6df08a', don: { regenera: 0.035 } },
    lampara: { nombre: 'Lámpara del sereno', texto: 'Alumbrás 4 casillas más, y la oscuridad no te gasta ki ni te debilita.', dura: 120, rareza: 'rara', color: '#fff3c0', don: { luz: 4 }, enLuz: true },
    hambre: { nombre: 'Hambre de la cazadora', texto: 'Pegás 50 % más seguido, y te curás un tercio del daño que hacés.', dura: 60, rareza: 'rara', color: '#ff4a6a', don: { cadencia: 0.5, robo: 0.33 } },
    bronca: { nombre: 'Bronca del preso', texto: 'Cada golpe que te dan vuelve triple a quien te pegó.', dura: 75, rareza: 'rara', color: '#c06bff', don: { espinas: 3 } },
    hoguera: { nombre: 'Último fuego de la posada', texto: 'Te rodea un aro de fuego: quema a todo lo que se te arrima.', dura: 60, rareza: 'rara', color: '#ffa726' },
    tormenta: { nombre: 'Trueno del pastor', texto: 'Cada segundo y medio cae un rayo sobre el monstruo más cercano, y lo deja quieto.', dura: 60, rareza: 'unica', color: '#5ff0ff' },
    regreso: { nombre: 'Promesa del que iba a volver', texto: 'Si caés en los próximos 10 minutos, te levantás ahí mismo con toda la vida. Una sola vez.', dura: 600, rareza: 'unica', color: '#ffffff' },
  },
};

// Brasas: lo que ganás jugando y gastás en la tienda. Quedan entre partidas.
export const BRASAS = { inicial: 200, hoguera: 50, piedra: 30, venganza: 60, hallazgo: 3, jefe: 15, ella: 150, dragon: 80, tejedora: 100, coloso: 140, eterna: 300, salvado: 15, llavera: 30, mano: 40, dueno: 400, lagrima: 15, noche: 5, victoria: 100, regla: 60 };

// El héroe (solo en Expansión). Su ki es su maná, su fuerza y su luz: gastarlo o perderlo en la
// oscuridad lo deja más débil y más a ciegas.
export const HEROE = {
  velocidad: 3.2, vida: 200, ki: 100,
  // Las bombas de luz (reglas/bombas.js): cuántas lleva y cada cuántos segundos vuelve una; los rebotes (cuántos, el largo y lo que tarda el primero,
  // cuánto se achica y se apura cada uno, y a qué altura llega); cuánto espera quieta antes de explotar; el radio y lo que dura la luz que deja; lo que alumbra mientras rebota; y lo que les hace a los monstruos que están en esa luz, que les lastima los ojos: cuánto los frena y cuánto más daño reciben.
  // Las hace la primera pieza rara que encuentra (datos-actos.js), con la esencia de lo oscuro. Del acto dos en adelante ya la trae.
  bomba: { cargas: 3, recarga: 18, saltos: 5, largo: 3.2, tarda: 0.5, achica: 0.62, acorta: 0.82, alto: 0.9, espera: 2, radio: 5, dura: 10, chispa: 1.6, frena: 0.4, debilita: 0.25 },
  cuerpo: 0.22, // lo que ocupa visto de arriba: no se cuela entre dos muros en diagonal
  vista: 4.5, // a esta distancia los enemigos lo ven y lo persiguen
  kiEnLuz: 5, kiEnSombra: 9, vidaSinKi: 20, curaEnLuz: 4, // por segundo
  // Lo oscuro gasta `kiEnSombra` por segundo, o lo que haga falta para vaciarlo en `aOscuras` segundos si tiene mucho: un ki enorme no hace que la tiniebla deje de importar.
  // En la cueva gasta más despacio, y solo hasta `minimo`, que es lo que sostiene su propia luz. Entero se recupera junto a los fogones prendidos, no en lo recorrido.
  aOscuras: 22, enCueva: { aOscuras: 120, minimo: 0.7, fogon: 3.5 },
  // Fuera de la luz de la base le pesa todo: camina más lento, pega menos y le duele más. Paso oscuro lo evita.
  sombra: { velocidad: 0.6, fuerza: 0.65, dolor: 1.4 },
  sombraVolando: { velocidad: 0.75, ki: 0.4 }, // por arriba también le pesa, pero menos: cuánto de su velocidad le queda, y qué parte del ki que gastaría a pie
  // Radio de su luz: arranca casi sin nada y crece con su ki máximo, hasta `luzMax` cuando llega a `kiParaLuzMax`.
  luzMin: 1, luzInicial: 1.5, luzMax: 5, kiParaLuzMax: 420,
  espada: { danio: 16, cadencia: 1.6, alcance: 1.7, blancos: 3 },
  escudo: 0.35, frenoMax: 0.75, paraMax: 0.5, // parte de cada golpe que frena el escudo; hasta dónde llega eso, y la suerte de parar uno entero
  fuerzaPorKi: 1.5, // lo que pega con el ki lleno. Baja con la raíz de lo que le queda: con la mitad, 71 %; con un cuarto, 50 %; sin ki no pega
  gastoConLuzPropia: 0.5, // en el acto tres lo oscuro no lo debilita y le gasta la mitad de ki. Lejos de la luz no lo recupera nunca, en ningún acto
  porNivel: { vida: 0.1, danio: 0.1, ki: 0.06 },
  // Con sus ojos: camina apenas más rápido, choca con lo construido (pasa por las puertas) y pega solo adelante.
  // equipo: qué parte de la velocidad que suma lo que lleva puesto vale acá. De cerca, entera, parece que patina.
  primera: { velocidad: 1.15, equipo: 0.5, cuerpo: 0.28, salto: 0.6, angulo: 1, alcance: 0.6, frente: 1.2 },
  bloqueo: 0.55, // con sus ojos, parte del golpe que el escudo frena solo cuando viene de frente; cada grado del escudo suma
  viaje: 8, // segundos entre un viaje y otro
  nivelMax: 25, revive: 20, largoNombre: 16,
  nochesPorPoder: 2, // en Oleadas y Asedio
  costoNivel: 30, curvaNivel: 1.5, // para subir desde el nivel n hacen falta costoNivel * n^curvaNivel puntos
  aventura: { costoNivel: 12, curvaNivel: 2.5 }, // en la aventura, que dura mucho más
  // Experiencia por vencer a cada uno, repartida según el daño que hizo él. No depende de cuánta vida
  // tengan: si no, lejos de la base subiría cada vez más rápido.
  experiencia: { comun: 10, rapido: 8, blindado: 22, explosivo: 14, cria: 18, murcielago: 8, avispon: 14, gargola: 24, espectro: 20, guiverno: 70, jefe: 250, lenador: 250, campanera: 250, farolero: 250, yunque: 150, honda: 150, primero: 400, dueno: 0, ella: 0, dragon: 400, tejedora: 700, coloso: 1100, eterna: 0, ...experienciaSemi },
  experienciaPorNivel: 0.2, // cuánto más vale cada nivel del enemigo
  // Equipo: nombre y cuánto suma cada grado (al daño, a la vida y al ki).
  piezas: { arma: ['Espada', 0.25], armadura: ['Armadura', 0.3], amuleto: ['Amuleto', 0.3], casco: ['Casco', 0.12], guantes: ['Guantes', 0.1], rodilleras: ['Rodilleras', 0.05], botas: ['Botas', 0.05], escudo: ['Escudo', 0.07] },
  piezasDelMundo: ['arma', 'armadura', 'amuleto', 'botas'], // en ruinas y hogueras. Los enemigos sueltan cualquiera
  // Lo que deja cada enemigo al que él lastimó, lo remate quien lo remate. pieza: probabilidad de equipo, que se multiplica
  // por `ayudo` si apenas lo tocó y sube hasta `solo` si le sacó toda la vida. mejor: de que salga un grado más alto.
  botin: {
    pieza: { comun: 0.09, rapido: 0.08, blindado: 0.24, explosivo: 0.16, cria: 0.18, murcielago: 0.07, avispon: 0.12, gargola: 0.24, espectro: 0.18, guiverno: 0.8, jefe: 1, lenador: 1, campanera: 1, farolero: 1, yunque: 1, honda: 1, primero: 1, dueno: 0, ella: 0, dragon: 0, tejedora: 0, coloso: 0, eterna: 0, ...piezaSemi }, mejor: 0.2, piezasDeJefe: 3, nochesPorGrado: 3, // en Oleadas y Asedio, cada tantas noches sale un grado mejor
    ayudo: 1.35, solo: 2, alcanza: 2.2, enPiso: 40, // desde cuántas casillas lo agarra, y cuántas piezas quedan tiradas a la vez
    esencia: 0.3, cura: 0.1, ki: 0.15, // vida y ki que devuelve, como parte del máximo
    cristal: 0.25, cuantoCristal: 4,
  },
  // Volar cansa. Nadie de a pie lo alcanza: ahí pelea con los del cielo (CIELO). A los del piso solo les llegan los poderes y las flechas,
  // que gastan ki; al bajar golpea alrededor.
  // aguante y velocidad: segundos que aguanta volando y cuánto más rápido va, por cada nivel de las alas. costo: el cristal que cuesta cada mejora.
  // recarga: segundos que tarda en recuperar todo el aliento en el piso. minimo: parte del aliento que necesita para volver a despegar.
  // ki: qué parte de todo su ki le cuesta un vuelo completo; en el aire no lo recupera.
  // enSombra: fuera de tu luz se cansa tantas veces más rápido; si se queda sin aliento ahí, cae mareado y tarda `mareo` segundos en recomponerse.
  alas: { desde: 2, min: 5, max: 16, toca: 1.2, aguante: [10, 18, 28, 40, 55], velocidad: [1.5, 1.6, 1.7, 1.8, 1.9], costo: [1000, 2000, 4000, 6000], ki: 0.5, recarga: 8, minimo: 0.2, enSombra: 1.6, mareo: 1.5, flecha: 4, golpe: { radio: 2.6, danio: 70, despuesDe: 1.5 } },
  // Hasta `gradoPleno` cada nivel suma entero; los de más arriba, la mitad.
  grados: ['de madera', 'de hueso', 'de hierro', 'de acero', 'de runas', 'de brasa', 'de luz', 'celestial'], gradoPleno: 5,
  // Cómo se llama cada pieza según su nivel: del trapo al campo de fuerza. Las armas que no son espada llevan su nombre y el de `grados`.
  nombres: {
    arma: ['Palo de madera', 'Garrote', 'Espada de hierro', 'Espada de acero', 'Espada rúnica', 'Espada de brasa', 'Espada de luz', 'Espada celestial'],
    armadura: ['Remera gastada', 'Cuero gastado', 'Cota de cuero', 'Cota de malla', 'Coraza de acero', 'Coraza de brasa', 'Armadura de luz', 'Campo de fuerza'],
    amuleto: ['Piedrita atada', 'Colmillo', 'Dije de hierro', 'Medallón', 'Amuleto rúnico', 'Brasa engarzada', 'Lágrima de luz', 'Estrella cautiva'],
    casco: ['Capucha rota', 'Gorro de cuero', 'Casco de hierro', 'Yelmo de acero', 'Yelmo rúnico', 'Yelmo de brasa', 'Corona de luz', 'Halo celestial'],
    guantes: ['Vendas', 'Mitones de cuero', 'Guantes de hierro', 'Guanteletes', 'Guanteletes rúnicos', 'Puños de brasa', 'Manos de luz', 'Puños celestiales'],
    rodilleras: ['Trapos atados', 'Rodilleras de cuero', 'Rodilleras de hierro', 'Grebas de acero', 'Grebas rúnicas', 'Grebas de brasa', 'Grebas de luz', 'Grebas celestiales'],
    botas: ['Ojotas', 'Botas gastadas', 'Botas herradas', 'Botas de acero', 'Botas rúnicas', 'Botas de brasa', 'Botas de luz', 'Pasos celestiales'],
    escudo: ['Tapa de barril', 'Rodela de madera', 'Escudo de hierro', 'Escudo de acero', 'Escudo rúnico', 'Escudo de brasa', 'Escudo de luz', 'Muro de fuerza'],
  },
  // Los cuatro grados de magia, por cuántas habilidades trae la pieza. El color se ve en su aura, en su luz y en su nombre.
  magias: [{ nombre: 'Normal', color: '#b08a5c' }, { nombre: 'Mágico', color: '#5aa8ff' }, { nombre: 'Especial', color: '#58d67a' }, { nombre: 'Reliquia ancestral', color: '#d6ffe4' }],
  // Probabilidad de cada grado de magia: en lo que suelta un enemigo cualquiera, en lo de un jefe y en lo de los que viven en una cueva.
  suerteMagia: { comun: [0.45, 0.37, 0.14, 0.04], jefe: [0.12, 0.4, 0.32, 0.16], cueva: [0.4, 0.38, 0.17, 0.05] },
  casillasPorGrado: 14, // cuanto más lejos del Núcleo aparece una pieza, mejor es
  piezaEnRuina: 0.4,
  mochila: { ancho: 14, alto: 7, hilerasMas: 5 }, // en casillas; cada brasa del héroe le suma una hilera, hasta cinco
  cristalPorGrado: 10, // lo que da desarmar una pieza
};

// Cuántas casillas de la mochila ocupa cada cosa, [ancho, alto]. Se acomoda como un rompecabezas (reglas/mochila.js).
export const TALLAS = {
  amuleto: [1, 1], casco: [2, 2], guantes: [2, 2], rodilleras: [2, 2], botas: [2, 2], armadura: [2, 3],
  escudo: [2, 3], carcaj: [1, 3], grimorio: [2, 2],
  daga: [1, 2], vara: [1, 2], espada: [1, 3], sable: [1, 3], cetro: [1, 3], pica: [1, 4], baston: [1, 4],
  hacha: [2, 3], mazo: [2, 3], arco: [2, 3], arcoCorto: [2, 3], espadon: [2, 4], arcoLargo: [2, 4],
};

// Qué arma es. `danio` y `cadencia` multiplican a la espada; `alcance` se le suma, en casillas. Solo cuentan para
// sus golpes, no para los poderes. `aturde`: segundos que deja quieto al que golpea, salvo a los jefes.
// `familia`: a qué clase de personaje le rinde más. `tira`: pega de lejos, y qué sale volando. `poder`: lo que suma al daño de los poderes.
export const ARMAS = {
  espada: { nombre: 'Espada', familia: 'espada', texto: 'Pareja en todo.', danio: 1, cadencia: 1, alcance: 0, blancos: 3 },
  sable: { nombre: 'Sable', familia: 'espada', texto: 'Liviano: corta seguido, a dos por vez.', danio: 0.78, cadencia: 1.38, alcance: 0, blancos: 2 },
  espadon: { nombre: 'Espadón', familia: 'espada', texto: 'Enorme y lento: de un golpe barre a cinco.', danio: 1.6, cadencia: 0.64, alcance: 0.3, blancos: 5 },
  daga: { nombre: 'Daga', texto: 'Rapidísima, contra uno solo y de muy cerca.', danio: 0.75, cadencia: 1.7, alcance: -0.2, blancos: 1 },
  hacha: { nombre: 'Hacha', texto: 'Lenta, pero barre a muchos juntos.', danio: 1.25, cadencia: 0.75, alcance: 0, blancos: 6 },
  pica: { nombre: 'Pica', texto: 'Pega antes de que lleguen.', danio: 1, cadencia: 0.9, alcance: 0.9, blancos: 2 },
  mazo: { nombre: 'Mazo', texto: 'Muy lento, pega durísimo y deja quieto al que golpea.', danio: 1.9, cadencia: 0.5, alcance: 0, blancos: 2, aturde: 0.6 },
  arco: { nombre: 'Arco', familia: 'arco', tira: 'flecha', texto: 'Tira de lejos, a uno por vez y con menos fuerza.', danio: 0.8, cadencia: 0.95, alcance: 3.3, blancos: 1, angulo: 0.3 },
  arcoCorto: { nombre: 'Arco corto', familia: 'arco', tira: 'flecha', texto: 'Tira muy seguido, pero hay que estar más cerca.', danio: 0.52, cadencia: 1.55, alcance: 2.3, blancos: 1, angulo: 0.32 },
  arcoLargo: { nombre: 'Arco largo', familia: 'arco', tira: 'flecha', texto: 'Lentísimo de tensar. Llega lejísimos y atraviesa a dos.', danio: 1.3, cadencia: 0.55, alcance: 4.8, blancos: 2, angulo: 0.25 },
  baston: { nombre: 'Bastón', familia: 'baston', tira: 'magia', texto: 'Tira chispas de media distancia y suma 15 % al daño de los poderes.', danio: 0.75, cadencia: 0.95, alcance: 2.6, blancos: 1, angulo: 0.32, poder: 0.15 },
  vara: { nombre: 'Vara', familia: 'baston', tira: 'magia', texto: 'Chispas chicas, una atrás de otra. Suma 8 % al daño de los poderes.', danio: 0.46, cadencia: 1.6, alcance: 2.2, blancos: 1, angulo: 0.34, poder: 0.08 },
  cetro: { nombre: 'Cetro', familia: 'baston', tira: 'magia', texto: 'Pesado: cada chispa estalla en tres. Suma 25 % al daño de los poderes.', danio: 1.05, cadencia: 0.58, alcance: 2.2, blancos: 3, angulo: 0.45, poder: 0.25 },
};

// Cada pieza trae un rasgo al azar; las raras, dos. Los números suman un porcentaje, salvo `largo` y `luz` (casillas) y `blancos` (enemigos).
export const RASGOS = {
  arma: {
    voraz: { nombre: 'Voraz', texto: 'Cura el 6 % del daño que hace.', robo: 0.06 },
    veloz: { nombre: 'Veloz', texto: '+25 % de golpes por segundo.', cadencia: 0.25 },
    larga: { nombre: 'Larga', texto: 'Llega media casilla más lejos.', largo: 0.5 },
    pesada: { nombre: 'Pesada', texto: '+35 % de daño, pero 15 % menos de golpes.', danio: 0.35, cadencia: -0.15 },
    certera: { nombre: 'Certera', texto: '+18 % de daño.', danio: 0.18 },
    barredora: { nombre: 'Barredora', texto: 'Golpea a 2 enemigos más.', blancos: 2 },
    ardiente: { nombre: 'Ardiente', texto: '+10 % de daño e ilumina media casilla más.', danio: 0.1, luz: 0.5 },
  },
  armadura: {
    recia: { nombre: 'Recia', texto: '+25 % de vida.', vida: 0.25 },
    espinosa: { nombre: 'Espinosa', texto: 'Devuelve el 40 % de cada golpe.', espinas: 0.4 },
    ligera: { nombre: 'Ligera', texto: 'Camina 15 % más rápido.', velocidad: 0.15 },
    bendita: { nombre: 'Bendita', texto: 'En la luz se cura el doble.', cura: 1 },
    templada: { nombre: 'Templada', texto: '+15 % de vida y camina 6 % más rápido.', vida: 0.15, velocidad: 0.06 },
    insondable: { nombre: 'Insondable', texto: 'La oscuridad le gasta 20 % menos de ki.', gastoKi: -0.2 },
    feroz: { nombre: 'Feroz', texto: '+12 % de daño.', danio: 0.12 },
  },
  amuleto: {
    profundo: { nombre: 'Profundo', texto: 'La oscuridad le gasta 30 % menos de ki.', gastoKi: -0.3 },
    sereno: { nombre: 'Sereno', texto: 'Recupera ki 50 % más rápido.', recargaKi: 0.5 },
    agudo: { nombre: 'Agudo', texto: 'Los poderes se recargan 20 % antes.', espera: -0.2 },
    vasto: { nombre: 'Vasto', texto: '+25 % de ki.', ki: 0.25 },
    radiante: { nombre: 'Radiante', texto: 'Ilumina 1 casilla más.', luz: 1 },
    iracundo: { nombre: 'Iracundo', texto: '+15 % de daño.', danio: 0.15 },
    vital: { nombre: 'Vital', texto: '+15 % de vida.', vida: 0.15 },
  },
  casco: {
    lucido: { nombre: 'Lúcido', texto: '+15 % de ki.', ki: 0.15 },
    duro: { nombre: 'Duro', texto: '+12 % de vida.', vida: 0.12 },
    vigia: { nombre: 'Vigía', texto: 'Ilumina 1 casilla más.', luz: 1 },
    astuto: { nombre: 'Astuto', texto: 'Los poderes se recargan 10 % antes.', espera: -0.1 },
    fiero: { nombre: 'Fiero', texto: '+10 % de daño.', danio: 0.1 },
    callado: { nombre: 'Callado', texto: 'Los enemigos lo descubren recién desde 15 % más cerca.', sigilo: 0.15 },
  },
  guantes: {
    agiles: { nombre: 'Ágiles', texto: '+15 % de golpes por segundo.', cadencia: 0.15 },
    firmes: { nombre: 'Firmes', texto: '+15 % de daño.', danio: 0.15 },
    avidos: { nombre: 'Ávidos', texto: 'Curan el 4 % del daño que hace.', robo: 0.04 },
    largos: { nombre: 'Largos', texto: 'Llega un tercio de casilla más lejos.', largo: 0.33 },
    diestros: { nombre: 'Diestros', texto: 'Los poderes se recargan 10 % antes.', espera: -0.1 },
    punzantes: { nombre: 'Punzantes', texto: 'Devuelven el 20 % de cada golpe.', espinas: 0.2 },
  },
  rodilleras: {
    veloces: { nombre: 'Veloces', texto: 'Camina 10 % más rápido.', velocidad: 0.1 },
    sombrias: { nombre: 'Sombrías', texto: 'La oscuridad le gasta 20 % menos de ki.', gastoKi: -0.2 },
    benditas: { nombre: 'Benditas', texto: 'En la luz se cura 50 % más.', cura: 0.5 },
    recias: { nombre: 'Recias', texto: '+10 % de vida.', vida: 0.1 },
    tenaces: { nombre: 'Tenaces', texto: 'Recupera ki 20 % más rápido.', recargaKi: 0.2 },
    punzantes: { nombre: 'Con púas', texto: 'Devuelven el 20 % de cada golpe.', espinas: 0.2 },
  },
  botas: {
    aladas: { nombre: 'Livianas', texto: 'Camina 12 % más rápido.', velocidad: 0.12 },
    calladas: { nombre: 'Calladas', texto: 'Los enemigos lo descubren recién desde 35 % más cerca.', sigilo: 0.35 },
    ascuas: { nombre: 'De ascuas', texto: 'Dejan luz: ilumina media casilla más y gasta 10 % menos de ki.', luz: 0.5, gastoKi: -0.1 },
    firmes: { nombre: 'Firmes', texto: '+10 % de vida.', vida: 0.1 },
    batalla: { nombre: 'De batalla', texto: '+8 % de daño y +8 % de golpes por segundo.', danio: 0.08, cadencia: 0.08 },
    hondas: { nombre: 'Hondas', texto: '+12 % de ki.', ki: 0.12 },
  },
  escudo: {
    macizo: { nombre: 'Macizo', texto: 'Con sus ojos, frena 10 % más lo que viene de frente.', bloqueo: 0.1 },
    espejo: { nombre: 'Espejo', texto: 'Devuelve el 30 % de cada golpe.', espinas: 0.3 },
    sagrado: { nombre: 'Sagrado', texto: 'Recupera ki 30 % más rápido.', recargaKi: 0.3 },
    vital: { nombre: 'Vital', texto: '+12 % de vida.', vida: 0.12 },
    luminoso: { nombre: 'Luminoso', texto: 'Ilumina 1 casilla más.', luz: 1 },
    liviano: { nombre: 'Liviano', texto: 'Camina 8 % más rápido.', velocidad: 0.08 },
  },
};

// Una pieza mágica por ranura: solo salen de la cueva del dragón, siempre del grado más alto.
const MAGICAS = {
  arma: { nombre: 'Colmillo del dragón', texto: '+30 % de daño, +20 % de golpes por segundo y cura el 8 % del daño que hace.', danio: 0.3, cadencia: 0.2, robo: 0.08 },
  armadura: { nombre: 'Escamas de tiniebla', texto: '+30 % de vida y devuelve la mitad de cada golpe.', vida: 0.3, espinas: 0.5 },
  amuleto: { nombre: 'Corazón de la noche', texto: '+30 % de ki, y la oscuridad le gasta la mitad.', ki: 0.3, gastoKi: -0.5 },
  casco: { nombre: 'Corona de ascuas', texto: 'Ilumina 2 casillas más y suma 20 % de ki.', luz: 2, ki: 0.2 },
  guantes: { nombre: 'Garras vivas', texto: '+20 % de daño y +20 % de golpes por segundo.', danio: 0.2, cadencia: 0.2 },
  rodilleras: { nombre: 'Huesos de viento', texto: 'Camina 20 % más rápido y los poderes se recargan 15 % antes.', velocidad: 0.2, espera: -0.15 },
  botas: { nombre: 'Pisadas de humo', texto: 'Camina 20 % más rápido y lo descubren desde 40 % más cerca.', velocidad: 0.2, sigilo: 0.4 },
  escudo: { nombre: 'Ala plegada', texto: 'Devuelve el 40 % de cada golpe y recupera ki 50 % más rápido.', espinas: 0.4, recargaKi: 0.5 },
};
for (const [ranura, m] of Object.entries(MAGICAS)) RASGOS[ranura].magica = { ...m, magica: true, deClase: MAGICAS_CLASE };
for (const [ranura, nuevos] of Object.entries(RASGOS_CLASE)) Object.assign(RASGOS[ranura], nuevos);
for (const r of SOLO_ESCUDO) RASGOS.escudo[r].solo = 'escudo';
Object.assign(FUSION.da, FUSION_MANOS);

// La cueva del dragón: un mapa corto y aparte. `camino`: por dónde serpentea el bosque, de la entrada a la guarida.
// `cofres`: [desde qué punto del camino, dónde]. `dura`: segundos que tarda en apagarse lo recorrido.
export const CUEVA = {
  min: 5, max: 16, toca: 1.3, alejarse: 4, pierde: 9, // a `pierde` casillas dejan de seguirlo
  luz: 3.5, dura: 420,
  botin: 1.5, magicasDelDragon: 1, // cuántas veces más sueltan equipo ahí adentro, y cuántas piezas celestiales deja el jefe al caer: es la única forma de conseguirlas
  manada: 6, respiro: 6, // a cuántas casillas de cada monstruo aparecen los que suma la dificultad (`enCueva`), y cuánto se despejan los fogones
  verCaer: 2.5, revive: 10, despedida: 2.5,
  fuegoToca: 0.6, // a cuánto del héroe le pega el fuego de una cría
  // Lo que se marca en el piso de la cueva del dragón (reglas/peligros-cueva.js). aviso: segundos de marca antes de caer. queda y quema: cuánto dura el charco y lo que saca por segundo.
  // suman: cuántos de cada uno se reparten por el camino, por cada vez que la dificultad multiplica a los monstruos (igual que las nubes, hasta `tope`).
  distancia: { escupidor: 5, chispero: 4.5 }, // a cuánto del héroe se plantan a tirar
  peligros: {
    suman: { escupidor: 3, chispero: 3, espinoso: 2 },
    veneno: { radio: 1.35, aviso: 0.95, danio: 14, queda: 5, quema: 9, cada: 3.4, desde: 7.5 },
    balas: { danio: 11, velocidad: 7.5, dura: 1.3, abre: 0.34, cada: 2.9, desde: 7, aviso: 0.55 },
    rayo: { radio: 1.15, aviso: 1.1, danio: 30 },
    fuego: { radio: 1.3, queda: 4, quema: 12 },
    nube: { cuantas: 2, tope: 10, ve: 7, pierde: 15, encima: 1.2, velocidad: 1.5, cada: 3.2, rayos: 3, descargas: 7 },
  },
};
// Cada cueva: su jefe, su camino de la entrada a la guarida, y qué cofres y fogones hay (desde qué punto del camino).
// nivel: la fuerza de todo lo que vive ahí. Es fija: un héroe mejor entrenado la pasa mejor.
// cria: una cría que escupe fuego cada tantos monstruos. manada: monstruos por trecho. arboles: cuántos obstáculos sueltos.
// atrapados: en qué recodos cuelga la gente que hay que soltar.
// deja: lo que queda donde cayó el jefe y hay que tomar para terminar: cómo se lo nombra ("tomá …"), lo que dice al pasarle el mouse y lo que dice el héroe al tomarlo.
// Solo el dragón tenía chispas. En la cárcel es otra cosa cada vez: si se llamara igual, el acto dos parecería el uno repetido.
export const CUEVAS = {
  dragon: {
    nombre: 'El bosque del dragón', jefe: 'dragon', nivel: 3.6, cria: 8, lado: 80, manada: 5, arboles: 520, radioGuarida: 8,
    camino: [[40, 74], [15, 62], [58, 56], [22, 43], [64, 34], [26, 23], [54, 10]],
    cofres: [[1, [7, 48]], [2, [72, 62]], [4, [73, 21]], [5, [9, 13]]], fogones: [3, 5],
    partes: [2, 4], // en qué recodos del camino hay algo raro tirado (reglas/actos.js); la tercera la tapaba el dragón
    deja: { que: 'sus chispas', tip: 'Las chispas: tomalas para poder encender la hoguera.', dice: 'Queman, pero no lastiman. Con esto sí: llevame a la última hoguera. Vamos a encenderla.' },
  },
  raices: {
    nombre: 'Los calabozos', jefe: 'tejedora', nivel: 3.4, lado: 88, manada: 6, arboles: 640, radioGuarida: 9,
    camino: [[12, 78], [34, 66], [12, 50], [40, 42], [18, 26], [46, 14], [62, 34], [54, 56], [76, 70]],
    cofres: [[1, [52, 78]], [2, [7, 36]], [4, [8, 10]], [6, [80, 24]], [7, [36, 58]]], fogones: [3, 6], atrapados: [1, 2, 4, 4, 5, 7],
    deja: { que: 'el calor que se había comido', tip: 'El calor que la Tejedora les fue sacando a todos. Tomalo: sin ella comiéndoselo, la hoguera que sigue vuelve a prender.', dice: 'Esto es lo que les fue sacando a todos: calor. Todavía está tibio. Sin ella comiéndoselo, la hoguera que sigue ya puede arder. Volvamos.' },
  },
  foso: {
    nombre: 'El foso del carcelero', jefe: 'coloso', nivel: 4, lado: 104, manada: 7, arboles: 820, radioGuarida: 10,
    camino: [[52, 98], [20, 88], [74, 78], [92, 58], [54, 62], [16, 58], [30, 36], [62, 42], [88, 28], [56, 13]],
    cofres: [[1, [7, 74]], [2, [95, 90]], [3, [97, 40]], [5, [8, 40]], [6, [10, 20]], [8, [96, 12]]], fogones: [3, 5, 7],
    deja: { que: 'lo que cuidaba', tip: 'Lo que el Coloso cuidaba más que a la puerta. Acercá al héroe.', dice: 'Ya nadie cierra el paso: queda un solo portón antes de la celda. Pero no era eso lo que cuidaba…' },
  },
};

// Los atrapados de la cueva de la Tejedora (reglas/atrapados.js). aguanta: segundos que le quedan a cada uno desde que se lo ve. corta: lo que se tarda en soltarlo.
// danio: qué parte del golpe del héroe pega cada salvado. separa: a cuántas pisadas va uno de otro.
export const ATRAPADOS = { ve: 9, aguanta: 28, toca: 1.7, corta: 1.8, velocidad: 4.6, pisada: 0.4, separa: 3, lejos: 14, pelea: 5, toque: 1, cada: 1.1, danio: 0.12 };

// Los espejos (reglas/espejos.js). largo y corto: entre qué distancias van uno de otro. cerca: desde dónde los gira el héroe. vuelta: cuánto hay que girarlos,
// a `gira` por segundo; alumbra: la luz del rayo donde termina; uno roto, solo `roto` de eso. atacan: cuántos salen al moverlo por primera vez, y a qué distancias.
export const ESPEJOS = { largo: 36, corto: 6, cerca: 1.8, vuelta: 2.6, gira: 0.29, roto: 0.6, atacan: 5, salen: [8, 15], alumbra: 7 };

// La Llavera (reglas/llavera.js). dondeEspera: a qué altura del primer tramo. ve: desde dónde habla; sigue: camina solo si el héroe está a esa distancia; teme: a qué distancia se agacha,
// y aguanta: cuántos segundos como mucho. sustos: a qué altura de su camino la emboscan. salen: cuántos y a qué distancias, solo desde lo oscuro.
export const LLAVERA = { dondeEspera: 0.5, ve: 6, sigue: 8, teme: 3, aguanta: 12, velocidad: 1.75, seDetiene: 3, sustos: [0.22, 0.55, 0.85], salen: { cuantos: 5, entre: [7, 13] } };

// La mano (reglas/mano.js). sale: a qué altura del camino, en tramos. lejos: dónde aparece. dura: segundos hasta que se cansa. huele: desde dónde la atrae una luz nueva.
// agarra, aviso y radio: cuándo se cierra, cuánto avisa y qué alcanza. danio: parte de la vida que saca; ki: parte del ki que se lleva.
export const MANO = { sale: 3.62, lejos: 8, dura: 32, huele: 16, velocidad: 2.4, agarra: 1.2, aviso: 1.4, radio: 2.1, descansa: 2.2, danio: 0.3, ki: 0.6 };

// La historia de Expansión, en orden. Romper la piedra es necesario para ganar.
export const MISIONES = [
  { nombre: 'Encontrá al héroe', texto: 'Está atado lejos, donde no hay hogueras. Armá la base, llevá tu luz hasta él y vencé a sus guardias.' },
  { nombre: 'Encontrá a su guardiana', texto: 'Acercá al héroe hasta su mascota.' },
  { nombre: 'Encendé una hoguera', texto: 'Llevá tu luz hasta una y vencé a su guardián. Cada una que encendés le enseña un poder al héroe.' },
  { nombre: 'Rompé la piedra oscura', texto: 'Solo el héroe puede. Al romperse hay 3 minutos para prepararse, y después llega la oleada más grande de todas, por todos lados.' },
  { nombre: 'Encendé tantas hogueras como puedas', texto: 'Cada una le enseña al héroe un poder nuevo. La última necesita algo más que luz.' },
  { nombre: 'Vencé al dragón de las tinieblas', texto: 'Se tragó las chispas de la última hoguera y duerme al fondo de una cueva, detrás de un bosque lleno de monstruos. El héroe va solo, sin torres.' },
  { nombre: 'Encendé la última hoguera', texto: 'El héroe ya tiene las chispas del dragón. Llevá tu luz hasta ella y vencé a su guardián.' },
  { nombre: 'Cruzá el portal', texto: 'La última hoguera abrió algo. No se va a cerrar. Que el héroe lo atraviese.' },
  { nombre: 'Juntá las tres lágrimas de sol', texto: 'Son las últimas gotas de su luz. Están escondidas y custodiadas. Miralo con los ojos del héroe: hay cofres que desde arriba no se ven.' },
  { nombre: 'Vencé a Ella', texto: 'Cuidaba el sol y se le apagó. Ya no reconoce a nadie: solo si la vencés va a poder descansar. Plantá un farol cerca para no quedarte sin ki. Cuando te mire, poné algo entre los dos: un muro alcanza.' },
];

// Lo que pasa después de la última hoguera.
export const FINAL = { lagrimas: 3, cofres: 10, gradoCofre: 3, toca: 1.2, seAleja: 4, sale: 1.4, calla: 2.6, pasea: 6, guardia: { radio: 9, cuantos: 6 } };

// El episodio 2: un camino largo que se conquista en un solo sentido, partido en tramos por puertas de sombra.
// dureza: cuánto más fuertes son sus monstruos. nivel y porTramo: con qué nivel empiezan y cuánto suben en cada tramo.
// ancho: mitad del camino, en casillas. borde: hasta dónde se dibujan montes a los costados.
// anillos: a qué distancia del centro va cada vuelta del laberinto. sala: los claros de la base (`base`) y del final (`largo`), y cuánto se ensanchan. hallazgos: por tramo.
// crecio: cuánto del `crece` de la dificultad ya viene puesto al llegar, y cuánto hay al final. El episodio 1 termina en 1: sin esto, acá se empezaba más fácil que donde se terminó.
export const EPISODIO2 = {
  nombre: 'El final de la oscuridad', dureza: 1.1, recursos: { madera: 1500, piedra: 1500, hierro: 400, cristal: 100 },
  lado: 192, tramos: 5, biomas: ['pradera', 'bosque', 'montania', 'pantano', 'abismo'], ancho: 8, borde: 7, anillos: [79, 55.5, 32, 0], sala: { largo: 12, base: 24, suma: 6 }, hallazgos: 5, crecio: [1.05, 1.2], nivel: 5.5, porTramo: 1.3,
  nidos: { separacion: 10, desde: 17, base: 3, porTramo: 0.7 }, escolta: 6,
  // Para quien lo empieza desde el menú: un héroe como el que termina el episodio 1.
  veterano: { nivel: 19, grado: 5, brasas: 5, obras: 6, cristal: 1500 },
};
export const MISIONES2 = [
  // En la cárcel las hogueras no devuelven la luz al mundo: son las llaves. Cada una que arde abre el portón que sigue, y por eso la misión se llama por el portón.
  { nombre: 'Abrí el primer portón', texto: 'El pasillo va en un solo sentido y lo cierran portones que solo se abren con fuego: cada hoguera que arde abre el que sigue. La primera está bajo llave, y la llave la tiene alguien que sigue en su puesto: encontrala y acompañala, que sin luz no ve.' },
  { nombre: 'Salvá a los atrapados', texto: 'La Tejedora los colgó en capullos. Desde que los ves, se van apagando: quedate un momento al lado de cada uno para soltarlo. Los que salves pelean con vos contra ella.' },
  { nombre: 'Abrí el segundo portón', texto: 'Se abre encendiendo la hoguera que sigue. Sin la Tejedora, ya puede arder: vencé al recuerdo que la cuida.' },
  { nombre: 'Llevá la luz con los espejos', texto: 'El portón que sigue solo se abre con luz. Quedate al lado de cada espejo hasta que su rayo pegue en el próximo, y defendelos: si rompen uno, se corta.' },
  { nombre: 'Abrí el tercer portón', texto: 'El rayo ya llega hasta su hoguera. Vencé al recuerdo que la cuida y encendela.' },
  { nombre: 'Vencé al carcelero de piedra', texto: 'El Coloso cuida el foso desde que cerraron la cárcel. Lo que cae del techo se marca en el piso antes de caer.' },
  { nombre: 'Abrí el último portón', texto: 'Es el que queda antes de la celda. Vencé al recuerdo que cuida su hoguera y encendela.' },
  { nombre: 'Volvé a encerrar a la Oscuridad Eterna', texto: 'No se la puede matar. Frenala con faroles y debilitala; cuando no tenga fuerzas te va a seguir: cruzá la celda, que entre detrás de vos, y salí por el otro lado.' },
];

export const PIEDRA = {
  vida: 900,
  min: 6, max: 14, lejosDeHogueras: 11, // casillas desde el borde de tu luz, y a las hogueras
  // El primer golpe trae un aviso: uno por cada rumbo, alrededor de la piedra.
  aviso: 1, radioAviso: 10,
  // Al romperse hay `demora` segundos para prepararse y después llega la venganza: una tanda cada `cada` segundos,
  // siempre por los 8 rumbos de la base. `tandas`: cuántos por rumbo. `guardianes`: jefes que suma cada tanda.
  // `fuerza`: cuánto más duros que los de siempre. Desde que los monstruos no rompen torres al pasar (la 99), sin esto se aguantaba en Brutal sin nada de la tienda. `fuerzaSiSeVengan`: lo mismo si se eligió que también vayan por las torres que los lastiman: ahí es más, porque ir por las torres los distrae de la luz. `fuerzaSiRompen`: si no respetan los muros.
  venganza: { demora: 180, cada: 17, fuerza: 1.7, fuerzaSiSeVengan: 2.3, fuerzaSiRompen: 1.35, tandas: [1, 2, 2, 3, 3, 4, 4, 4, 5, 6], guardianes: [0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
  // La marea: una sola masa que se junta en lo oscuro con la tanda `seJunta` y arranca con la siguiente, toda al mismo
  // paso, derecho a la luz mejor defendida. `cuantos`: cuántos vienen. `partes`: de qué está hecha.
  // Es siempre igual para cada dificultad (cambia solo la fuerza de los enemigos): NO mira qué tan buena es tu defensa, así mejorarla siempre rinde. Viene a apagar luces:
  // al Núcleo le pega solo esa parte (`alNucleo`), y cuando no le quedan luces ahí, lo que sobrevivió pierde `seDeshace` de su
  // vida por segundo. Se la puede aturdir, pero cada uno aguanta `firme` segundos hasta que se lo pueda aturdir de nuevo.
  marea: {
    seJunta: 9, cuantos: 70, partes: { blindado: 0.3, explosivo: 0.35, comun: 0.35 },
    velocidad: 1.1, lejos: 12, desdeLaLuz: 3, porCasilla: 3, vecinas: 5, ve: 1.5,
    vida: 5, firme: 3, alNucleo: 0.015, seDeshace: 0.05,
  },
};

// Ascua, la mascota guardiana del héroe: lo sigue sola y lo anima cuando va perdiendo una pelea.
export const MASCOTA = {
  nombre: 'Ascua',
  camino: 0.5, // a qué fracción del camino hacia una hoguera espera
  tardaEnContar: 5, encuentro: 1.6, // segundos y casillas
  teme: 18, // a esta distancia de la Oscuridad Eterna, del Dueño o de su mano se le empieza a achicar el fuego
  velocidad: 5, lejos: 9, pisada: 0.3, atras: 4, pasea: 3.5, // sigue las huellas del héroe, unos pasos atrás
  vidaBaja: 0.5, fuerza: 0.6, dura: 7, espera: 25, // con menos de media vida: +60 % de daño por 7 s, cada 25 s
};

// Criterio del héroe cuando usa los poderes por su cuenta.
export const AUTOMATICO = {
  pausa: 0.8, // segundos entre un poder y otro
  reserva: 0.35, // en la oscuridad guarda esta parte del ki, salvo que esté mal
  vidaBaja: 0.4,
  enemigos: [[50, 4], [30, 3], [0, 2]], // cuántos enemigos justifican un golpe alrededor, según el ki que gasta ([desde tanto, tantos]); un jefe alcanza solo
  provoca: 2, curarse: 0.6, // enemigos pegados que justifican provocar o reforzarse, y con qué parte de la vida se cura
  renacer: 0.4, reparar: 0.75, // con qué parte de la vida se cura del todo, y desde cuánto daño vale la pena reparar lo construido
  kiParaPaso: 0.6, // con menos ki que esto, a oscuras se cubre con Paso oscuro, y en cualquier lado lo recupera
};

// Cada evolución llega con un nivel. Los poderes van aparte: uno por brasa. Desde la tercera pide además un logro (`pide`):
// sin él, el héroe se queda en el nivel anterior.
export const EVOLUCIONES = [
  { nivel: 1, nombre: 'Chispa' },
  { nivel: 5, nombre: 'Portador' },
  { nivel: 10, nombre: 'Centinela', pide: { hogueras: 1, texto: 'encendé una hoguera' } },
  { nivel: 15, nombre: 'Caminante de sombras', pide: { piedra: true, texto: 'rompé la piedra oscura' } },
  { nivel: 20, nombre: 'Brasa viva', pide: { piedra: true, hogueras: 2, texto: 'encendé dos hogueras' } },
];

// El árbol de poderes del héroe: 25, en cinco ramas de cinco. Cada brasa (una hoguera encendida o, después, una lágrima de sol) le deja
// elegir uno de los cinco de su fila: a lo sumo va a tener cinco. Cada uno se puede resetear por separado, pagando cristal.
// ki: lo que gasta. espera: segundos entre un uso y otro. Cómo se ve cada uno está en vista/poderes-mapa.js y vista/poderes3d*.js, y cómo suena en vista/sonido.js.
// Lo que hace, según lo que traiga: radio + danio (golpea alrededor; con `lejos`, alrededor del enemigo más cercano a esa distancia),
// largo + ancho + danio (una línea; con `abanico`, tres), aturde (segundos quietos), quema (por segundo, 4 segundos), empuja (casillas),
// cura y respira (parte de la vida y del ki que devuelve), salto (casillas), repara (parte de la vida de lo construido alrededor),
// provoca (los de lejos vienen por él), sinGasto (la oscuridad no le gasta ki) y don (lo que le suma por `dura` segundos).
export const RAMAS_PODER = { brasa: ['Brasa', 'Fuego alrededor: contra muchos juntos.'], lanza: ['Lanza', 'Luz en línea: de lejos y a través de todos.'], guardia: ['Guardián', 'Aguantar y plantarse adelante.'], sombra: ['Sombra', 'Moverse y pelear lejos de la luz.'], vida: ['Vida', 'Curarse y sostener la base.'] };
export const RESETEAR_PODER = 40; // cristal por cada nivel: el primero cuesta 40 y el quinto 200
export const TECLAS_PODER = ['q', 'e', 'f', 'c', 'v']; // la del primero que aprende, la del segundo...
export const PODERES_CLASICOS = ['destello', 'lanza', 'desafio', 'paso', 'amanecer']; // los que traían, en ese orden, las partidas de antes del árbol
const rama = (cual, ...poderes) => Object.fromEntries(poderes.map(([id, datos], i) => [id, { rama: cual, fila: i + 1, ...datos }]));
export const PODERES = {
  ...rama('brasa',
    ['destello', { nombre: 'Destello', texto: 'Golpea a todo lo que tenés alrededor.', ki: 20, espera: 6, radio: 2.5, danio: 60 }],
    ['llamarada', { nombre: 'Llamarada', texto: 'Una ola de fuego: golpea alrededor y deja ardiendo 4 segundos.', ki: 25, espera: 10, radio: 3, danio: 45, quema: 14 }],
    ['onda', { nombre: 'Onda de ascuas', texto: 'Golpea más lejos y empuja a todos hacia atrás.', ki: 30, espera: 12, radio: 4, danio: 80, empuja: 2 }],
    ['lluvia', { nombre: 'Lluvia de brasas', texto: 'Cae sobre el enemigo más cercano y quema todo lo que tiene alrededor.', ki: 40, espera: 16, lejos: 8, radio: 3, danio: 150 }],
    ['amanecer', { nombre: 'Amanecer', texto: 'Estallás en luz: quema y aturde a todo lo que tenés cerca.', ki: 60, espera: 45, radio: 6, danio: 250, aturde: 2 }]),
  ...rama('lanza',
    ['lanza', { nombre: 'Lanza de luz', texto: 'Un rayo hacia el enemigo más cercano, que atraviesa a todos los que estén en línea.', ki: 25, espera: 8, largo: 7, ancho: 0.9, danio: 90 }],
    ['dardo', { nombre: 'Dardo de luz', texto: 'Fino, llega lejos y casi no tiene espera.', ki: 10, espera: 3, largo: 9, ancho: 0.5, danio: 55 }],
    ['abanico', { nombre: 'Abanico', texto: 'Tres lanzas a la vez, abiertas.', ki: 30, espera: 10, largo: 6, ancho: 0.8, danio: 75, abanico: 0.4 }],
    ['clavo', { nombre: 'Lanza que clava', texto: 'Deja quietos un segundo y medio a los que atraviesa.', ki: 35, espera: 14, largo: 8, ancho: 0.9, danio: 130, aturde: 1.5 }],
    ['juicio', { nombre: 'Juicio', texto: 'Un rayo enorme que atraviesa todo lo que tenés adelante.', ki: 60, espera: 30, largo: 12, ancho: 1.6, danio: 340 }]),
  ...rama('guardia',
    ['desafio', { nombre: 'Desafío', texto: 'Los enemigos de más lejos vienen por vos, y recibís la mitad de daño.', ki: 30, espera: 20, radio: 8, dura: 6, provoca: true }],
    ['piel', { nombre: 'Piel de piedra', texto: 'Por 10 segundos recibís 40 % menos de daño.', ki: 20, espera: 25, dura: 10, don: { aguante: 0.4 } }],
    ['espinas', { nombre: 'Espinas vivas', texto: 'Por 10 segundos devolvés entero cada golpe que te dan.', ki: 25, espera: 25, dura: 10, don: { espinas: 1 } }],
    ['muralla', { nombre: 'Grito de muralla', texto: 'Deja quietos 2,5 segundos a todos los que tenés cerca, y los empuja.', ki: 35, espera: 28, radio: 4, aturde: 2.5, empuja: 1.5 }],
    ['firme', { nombre: 'Inquebrantable', texto: 'Por 6 segundos nada te lastima.', ki: 60, espera: 60, dura: 6, don: { aguante: 1 } }]),
  ...rama('sombra',
    ['paso', { nombre: 'Paso oscuro', texto: 'Por un rato la oscuridad no te gasta ki.', ki: 20, espera: 25, dura: 12, sinGasto: true }],
    ['zancada', { nombre: 'Zancada', texto: 'Saltás 5 casillas hacia donde mirás.', ki: 15, espera: 8, salto: 5 }],
    ['velo', { nombre: 'Velo', texto: 'Por 8 segundos casi no te ven, y corrés 30 % más.', ki: 25, espera: 25, dura: 8, don: { sigilo: 0.8, velocidad: 0.3 } }],
    ['sed', { nombre: 'Sed de sombra', texto: 'Por 10 segundos te curás un cuarto del daño que hacés.', ki: 30, espera: 30, dura: 10, don: { robo: 0.25 } }],
    ['noche', { nombre: 'Noche propia', texto: 'Por 12 segundos pegás 60 % más y corrés 30 % más.', ki: 60, espera: 60, dura: 12, don: { fuerza: 0.6, velocidad: 0.3 } }]),
  ...rama('vida',
    ['aliento', { nombre: 'Aliento', texto: 'Recuperás un cuarto de tu vida.', ki: 25, espera: 20, cura: 0.25 }],
    ['respiro', { nombre: 'Respiro', texto: 'Recuperás la mitad del ki. No cuesta nada.', ki: 0, espera: 40, respira: 0.5 }],
    ['serena', { nombre: 'Luz serena', texto: 'Por 8 segundos te curás solo y alumbrás 2 casillas más.', ki: 30, espera: 30, dura: 8, don: { regenera: 0.05, luz: 2 } }],
    ['bendicion', { nombre: 'Bendición', texto: 'Repara un 30 % a todo lo construido a 5 casillas y cura a tus guerreros.', ki: 40, espera: 40, radio: 5, repara: 0.3 }],
    ['sol', { nombre: 'Sol interior', texto: 'Vida y ki llenos de golpe. Tarda dos minutos en volver.', ki: 0, espera: 120, cura: 1, respira: 1 }]),
};

