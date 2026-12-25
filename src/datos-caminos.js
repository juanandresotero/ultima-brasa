// Los caminos de las torres: en el nivel 3 se elige uno de dos y el otro se pierde. Los pasos del 6 y del 9 llegan solos.
// Cada paso se escribe como una habilidad (mult, suma); los campos se explican en datos.js y combate.js.
const camino = (id, nombre, texto, ...pasos) => ({ id, nombre, texto, pasos: Object.fromEntries(pasos.map((p, i) => [(i + 1) * 3, p])) });

export const CAMINOS = {
  flechas: [
    camino('flechas-tirador', 'Tirador certero', 'Pocos tiros, todos graves. Para cazar a los duros.',
      { nombre: 'Flecha pesada', texto: '+70 % de daño y +1 de alcance.', mult: { danio: 0.7 }, suma: { alcance: 1 } },
      { nombre: 'Al ojo', texto: 'Uno de cada cuatro tiros pega el triple.', suma: { critico: 0.25 } },
      { nombre: 'Tiro de gracia', texto: 'Ignora el blindaje y termina al que le queda 15 % de vida.', suma: { rompe: 1, remata: 0.15 } }),
    camino('flechas-lluvia', 'Lluvia de flechas', 'Tapa el cielo. Para las multitudes.',
      { nombre: 'Dos cuerdas', texto: 'Dispara a 2 enemigos a la vez.', suma: { blancos: 1 } },
      { nombre: 'Tres cuerdas', texto: 'Dispara a 3 enemigos a la vez.', suma: { blancos: 1 } },
      { nombre: 'Diluvio', texto: 'Cada flecha atraviesa y pega a otro que esté cerca.', suma: { perfora: 1 } }),
  ],
  canon: [
    camino('canon-demoledora', 'Bala demoledora', 'Un golpe enorme. Voltea blindados y jefes.',
      { nombre: 'Bala maciza', texto: '+50 % de daño, e ignora el blindaje.', mult: { danio: 0.5 }, suma: { rompe: 1 } },
      { nombre: 'Estruendo', texto: 'Aturde medio segundo a los que toca. No afecta a los jefes.', suma: { aturde: 0.5 } },
      { nombre: 'Matagigantes', texto: '+40 % de daño, y el doble contra los jefes.', mult: { danio: 0.4 }, suma: { contraJefes: 1 } }),
    camino('canon-racimo', 'Bala de racimo', 'La bala se abre en pedazos. Limpia zonas enteras.',
      { nombre: 'Más pólvora', texto: 'La explosión llega 40 % más lejos.', mult: { radio: 0.4 } },
      { nombre: 'Racimo', texto: 'Al caer suelta 2 bombas más, con la mitad del daño.', suma: { racimo: 2 } },
      { nombre: 'Lluvia de hierro', texto: 'Suelta 4 bombas en vez de 2.', suma: { racimo: 2 } }),
  ],
  hielo: [
    camino('hielo-cero', 'Cero absoluto', 'Congela de verdad: el bicho queda duro. Prepara el golpe del cañón.',
      { nombre: 'Escarcha viva', texto: 'Uno de cada cinco tiros congela 1 segundo.', suma: { congela: 0.2 } },
      { nombre: 'Aliento blanco', texto: 'Congela casi dos de cada cinco.', suma: { congela: 0.18 } },
      { nombre: 'Cero absoluto', texto: 'Apunta a 2 a la vez y los congela 2 segundos.', suma: { blancos: 1, congelaDura: 1 } }),
    camino('hielo-ventisca', 'Ventisca', 'Frena a grupos enteros para que tus torres tiren más tiempo.',
      { nombre: 'Ráfaga', texto: 'Afecta a todos los que están a 1,2 casillas del blanco.', suma: { radio: 1.2 } },
      { nombre: 'Invierno largo', texto: 'Frena más, y el frío dura 2 segundos más.', suma: { freno: 0.15, frenoDura: 2 } },
      { nombre: 'Hielo quebradizo', texto: 'Los frenados reciben 25 % más de daño, y alguno queda congelado.', suma: { fragil: 0.25, congela: 0.06 } }),
  ],
  brasero: [
    camino('fuego-manso', 'Fuego manso', 'Los monstruos no lo ven. Se pone en el medio del camino.',
      { nombre: 'Fuego manso', texto: 'Los monstruos lo ignoran: pasan de largo y nunca lo atacan.', suma: { ignorado: 1 } },
      { nombre: 'Aire pesado', texto: 'Los que pasan van 25 % más lento.', suma: { freno: 0.25, frenoDura: 0.5 } },
      { nombre: 'Brasa escondida', texto: '+70 % de daño.', mult: { danio: 0.7 } }),
    camino('brasero-infierno', 'Infierno', 'Fuego a la vista de todos. Para plantarse adelante.',
      { nombre: 'Llama viva', texto: '+40 % de daño.', mult: { danio: 0.4 } },
      { nombre: 'Llamarada', texto: '+0,7 de alcance y +60 % de vida.', mult: { vida: 0.6 }, suma: { alcance: 0.7 } },
      { nombre: 'Revientan', texto: 'Los que vence explotan y queman a los de al lado.', suma: { revienta: 6 } }),
  ],
  campana: [
    camino('campana-silencio', 'Toque de silencio', 'Los deja quietos más tiempo. Prepara el golpe de las flechas.',
      { nombre: 'Nota larga', texto: 'Aturde medio segundo más.', suma: { aturde: 0.5 } },
      { nombre: 'Se oye lejos', texto: '+0,8 de alcance.', suma: { alcance: 0.8 } },
      { nombre: 'Toque de muerte', texto: 'Los que la oyen reciben 25 % más de daño por 2 segundos.', suma: { marca: 0.25, marcaDura: 2 } }),
    camino('campana-onda', 'Onda de choque', 'Deja de avisar y empieza a pegar. Aleja a todo lo que se arrima.',
      { nombre: 'Badajo de guerra', texto: 'Pega cuatro veces más fuerte.', mult: { danio: 3 } },
      { nombre: 'Onda', texto: 'Empuja a todos una casilla hacia atrás.', suma: { empuje: 1 } },
      { nombre: 'A rebato', texto: 'Suena 60 % más seguido.', mult: { cadencia: 0.6 } }),
  ],
  alambique: [
    camino('alambique-acido', 'Ácido fuerte', 'Come armaduras. Prepara al bicho para el fuego.',
      { nombre: 'Corrosivo', texto: 'Deja una herida de 8 por segundo que ignora el blindaje.', suma: { veneno: 8 } },
      { nombre: 'Come hierro', texto: 'El tocado recibe 20 % más de daño de todos.', suma: { marca: 0.2, marcaDura: 3 } },
      { nombre: 'Salpica', texto: 'El ácido alcanza a todos los que están a 1,2 casillas.', suma: { radio: 1.2 } }),
    camino('alambique-oro', 'Gran alquimia', 'Convierte monstruos en recursos.',
      { nombre: 'Doble destilado', texto: 'Cada enemigo que vence deja 3 más de madera y piedra.', suma: { botin: 3 } },
      { nombre: 'Mano rápida', texto: '+50 % de cadencia.', mult: { cadencia: 0.5 } },
      { nombre: 'Polvo de cristal', texto: 'Uno de cada cinco que vence deja 1 de cristal.', suma: { gemas: 0.2 } }),
  ],
  prisma: [
    camino('prisma-foco', 'Rayo concentrado', 'Se queda en uno y quema cada vez más. Derrite jefes.',
      { nombre: 'Foco', texto: 'Cada tiro seguido al mismo enemigo pega 35 % más, hasta el triple.', suma: { enfoque: 0.35 } },
      { nombre: 'Luz pura', texto: 'Ignora el blindaje.', suma: { rompe: 1 } },
      { nombre: 'Derrite jefes', texto: '+50 % de daño a los jefes.', suma: { contraJefes: 0.5 } }),
    camino('prisma-abanico', 'Rayo abierto', 'La luz se parte en colores. Barre multitudes.',
      { nombre: 'Tres colores', texto: 'Suma 2 rayos a los costados, con la mitad del daño.', suma: { abanico: 1 } },
      { nombre: 'Luz ancha', texto: 'Los rayos son el doble de anchos.', suma: { ancho: 0.5 } },
      { nombre: 'Cinco colores', texto: 'Suma 2 rayos más.', suma: { abanico: 1 } }),
  ],
};

// Lo que pasa cuando dos torres le pegan al mismo enemigo. Las reglas están en combate.js.
export const COMBINACIONES = {
  estallido: { torres: ['hielo', 'canon'], nombre: 'Estallido de hielo', texto: 'La torre de hielo lo congela. Si el cañón le pega mientras está congelado, estalla: recibe el doble y lastima a los de al lado.', pide: 'La torre de hielo congela desde el nivel 3.', suma: 1, alrededor: 0.4, radio: 1.8, maximo: 3 },
  arde: { torres: ['alambique', 'brasero'], nombre: 'Fuego que se contagia', texto: 'El alambique lo moja con ácido. Al pasar por el brasero se prende fuego y contagia a los de al lado.', pide: '', danio: 14, dura: 3, moja: 4, radio: 1.6 },
  blancoFacil: { torres: ['campana', 'flechas'], nombre: 'Blanco fácil', texto: 'La campana los deja quietos. A los que están quietos, las flechas les pegan el doble.', pide: '', suma: 1 },
};
