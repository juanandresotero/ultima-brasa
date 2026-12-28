// "La historia hasta acá": lo que ya se sabe, contado en orden y sin adelantar nada. Lo muestra vista/cronica.js.
import { MEMORIAS } from './datos-actos.js';
import { HALLAZGOS } from './datos.js';

const llegoA = (n) => (e) => e.mision >= n || Boolean(e.amanecio);
const SIEMPRE = () => true;
const gano = (e) => Boolean(e.todo || e.amanecio);
const libre = (quien) => (e) => Boolean(e.todo || e.hogueras?.some((h) => h.vencida && h.guardianes?.includes(quien)));
const mostro = (i) => (e) => e.noche > i + 1 || e.fase === 'victoria';

// Cada momento: cuándo se sabe (`e` es la partida), su nombre, lo que pasó, la pregunta que deja y su dibujo (vista/cronica-escenas.js).
const momento = (cuando, titulo, texto, duda, dibujo) => ({ cuando, titulo, texto, duda, dibujo });
export const CRONICA = [
  { acto: 1, titulo: 'La última brasa', momentos: [
    momento(SIEMPRE, 'El sol se apagó', 'No hubo golpe ni aviso. Una tarde cualquiera el sol se fue quedando sin fuego, como una brasa a la que nadie sopla, y se rajó en el cielo. La noche que cayó no terminó nunca más.', '¿Por qué se apagó, si nadie lo tocó?', 'arte:apagado'),
    momento(SIEMPRE, 'La carta', 'Unos días antes, cuando todavía había sol, un zorro de fuego cruzó el valle con una carta en la boca y se paró frente a una sola puerta. Quien la leyó salió esa misma noche, sin decir adónde iba, y no volvió. Dicen que sigue con vida, en lo oscuro.', '¿Qué decía esa carta?', 'arte:carta'),
    momento(SIEMPRE, 'Queda una sola luz', 'Después del sol se fueron apagando las hogueras, una por una, hasta que no quedó ninguna. Hoy arde una sola brasa en todo el mundo: el Núcleo. La cuidás vos, y todo lo que quedó a oscuras la está mirando.', '¿Quién apagó las hogueras?', 'arte:nucleo'),
    momento(llegoA(2), 'Alguien seguía vivo', 'Llevaste la luz hasta donde ya no llegaba nadie, y ahí estaba, atado y a oscuras: el que había leído la carta. Lo soltaste, y desde ese día pelea con vos. Le falta alguien: Ascua, la zorra de fuego que se la llevó.', '¿Quién ató al héroe, y para qué?', 'arte:atado'),
    momento(llegoA(3), 'Ascua', 'Lo estuvo esperando todo este tiempo, sola y encendida en medio de lo negro. Ahora caminan juntos: cuando él va perdiendo una pelea, ella le presta su fuego. Les queda lo difícil: devolverle la luz al mundo, hoguera por hoguera.', '¿De dónde sale un zorro hecho de fuego?', 'arte:ascua'),
    momento(llegoA(4), 'La primera hoguera', 'La defendía alguien que la había cuidado toda la vida y se quedó a oscuras al lado de ella. La oscuridad no inventa monstruos: se queda con la gente y le deja una sola idea en la cabeza. Cuando vuelve la luz, los suelta.', '¿Cuántos de los que venciste eran gente?', 'arte:lenador'),
    momento(llegoA(5), 'La piedra negra', 'La oscuridad se sostenía en una piedra, clavada lejos de toda luz. El héroe la partió, y todo lo que dormía ahí afuera se despertó junto y vino a cobrársela. Aguantaron hasta el último.', 'Si ya nada la sostiene, ¿por qué no se va?', 'arte:venganza'),
    momento(llegoA(6), 'El que se tragó el fuego', 'Cuando apagaron la última hoguera, un dragón se tragó sus chispas y bajó a dormir con ellas al fondo de una cueva. Sin esas chispas, esa hoguera no vuelve a prender. Hay que ir a buscarlas, y él no las va a soltar.', null, 'arte:dragon'),
    momento(libre('primero'), 'Las ocho cartas', 'El sol también era una hoguera, y la cuidaba Ella, sola, sin relevo. Pidió ayuda en ocho cartas. El Primer Cuidador escondió siete en un cajón, y cuando el sol se apagó mandó apagar todo lo demás, por miedo a que Ella los encontrara. La octava no la pudo frenar: la llevaba Ascua. El héroe había salido a relevarla. Por eso lo ataron.', '¿Ella sabe que alguien había salido?', 'arte:cartas'),
    momento(llegoA(8), 'Se abrió un portal', 'Todas las hogueras arden otra vez, y por primera vez desde aquella tarde se ve de una punta a la otra del mundo. Al lado de la última se abrió un portal que no se cierra, como si esperara a alguien.', '¿Quién espera del otro lado?', 'arte:portal'),
    momento(llegoA(9), 'Tres lágrimas de sol', 'Son las últimas gotas de su luz. Cayeron del lado de lo oscuro: desde arriba no se las alcanza. Hay que mirar como miran los que la oscuridad se llevó, de cerca y a su altura, para poder tocarlas. Tienen guardia. Con las tres juntas, Ella va a sentir que alguien viene.', null, 'arte:lagrimas'),
    momento(llegoA(10), 'Ella abrió los ojos', 'Lleva tanto tiempo a oscuras que ya no reconoce a nadie. De todo lo que fue le quedó una sola cosa: que pidió ayuda, y nadie fue.', '¿Se puede ayudar a alguien que ya no te escucha?', 'arte:despierta'),
    momento(gano, 'El relevo', 'Ella descansa, por fin. El sol volvió, y ahora lo cuidan por turnos, para que nadie más tenga que hacerlo sin ayuda.', 'El sol parpadea cada tanto. ¿Qué tira de él desde abajo?', 'arte:ella'),
  ] },
  { acto: 2, titulo: 'El final de la oscuridad', momentos: [
    momento(SIEMPRE, 'Del otro lado', 'Un lugar enorme, todo de piedra, con un solo camino y todos los portones cerrados. De acá abajo sale lo que tira del sol. Nadie recuerda quién lo levantó, ni para qué.', '¿Los portones son para que nadie entre, o para que nadie salga?', 'arte:otrolado'),
    momento((e) => llegoA(2)(e) && Boolean(e.llavera), 'La Llavera', 'Seguía en su puesto, con las llaves en la mano y el farol apagado, esperando un relevo que nunca llegó. Caminó a oscuras detrás de tu luz, abrió la primera hoguera y se quedó a cuidarla.', '¿A quién cuidaba?', 'arte:llavera'),
    momento(llegoA(3), 'Los atrapados', 'En los calabozos había gente colgada en capullos, con la brasa de adentro casi apagada. A los que salvaste les volvió el calor, y ahora pelean con vos.', null, 'capullos'),
    momento(llegoA(4), 'Una sola presa', 'Esto es una cárcel, y la levantaron para una sola presa: la Oscuridad Eterna. Los portones no eran para frenarte a vos. Se abren con fuego porque es lo único que ella no tiene.', 'Cada portón que abrís, ¿a quién le abre el camino?', 'presa'),
    momento(llegoA(5), 'Copia las voces', 'Sabe cuál es la voz que más querés escuchar, y te habla con esa. Al héroe lo llamó con la voz de Ella.', '¿Por qué quiere tanto que alguien se acerque?', 'voces'),
    momento(llegoA(7), 'Tres huecos', 'El carcelero de piedra seguía dando su ronda, y cuidaba un aparato con tres huecos. Las piezas que el héroe se guardó por las dudas encajan justo. Pero ahí abajo no prende.', '¿Qué es lo que se arma con esas piezas?', 'aparato'),
    momento((e) => Boolean(e.manoVino), 'La mano', 'Una mano enorme salió de lo oscuro. No atacaba: tanteaba el aire, como quien duerme y tiene frío.', '¿De quién es una mano así?', 'mano'),
    momento(llegoA(8), 'La celda del medio', 'Se abrió el último portón. Los fierros de la celda están doblados desde adentro. No se la puede matar: hay que volver a encerrarla.', null, 'arte:eterna'),
    momento(gano, 'Cerrada', 'La celda quedó cerrada y el sol ya no parpadea. Pero en el bolso del héroe, las tres piezas empezaron a temblar.', '¿Qué quieren volver a ser?', 'sellada'),
  ] },
  { acto: 3, titulo: 'El Faro', momentos: [
    momento(SIEMPRE, 'La torre partida en tres', 'Eso eran las piezas: el Faro, que junta la luz de todas las hogueras en una sola. Ya está encendido, y se lo ve desde cualquier parte. Ahora hay que aguantar hasta que su luz dé la vuelta entera al mundo.', '¿Quién lo había roto?', 'pintura:3'),
    ...[['La primera noche', 'solo'], ['La brasa robada', 'robo'], ['Un fuego que se acuerda', 'vivo'], ['Todo es la misma brasa', 'misma'], ['Para que nadie cuide solo', 'miran']].map(([titulo, dibujo], i) => momento(mostro(i), titulo, MEMORIAS[i], i ? null : '¿Quién era el dueño de la noche?', dibujo)),
  ] },
  { acto: 4, titulo: 'El Dueño de la Noche', momentos: [
    momento(SIEMPRE, 'Alguien se levantó', 'La luz del Faro despertó a quien lo había roto: el dueño de la primera noche. La brasa era suya, y viene a buscarla.', '¿Tiene razón?', 'pintura:4'),
    momento((e) => e.noche > 3 || e.fase === 'victoria', 'Su sombra', 'Lo que encerraron en la cárcel era su sombra. La mano también era suya: dormía, y tenía frío.', '¿Y si no viniera a apagar nada?', 'sombra'),
    momento((e) => e.fase === 'victoria', 'Alcanzaba para todos', 'No venía a apagar el fuego: quería calentarse. Partieron la brasa y le dejaron un pedazo. Desde entonces, la noche tiene estrellas.', null, 'reparto'),
  ] },
];

// Los que se van conociendo. `quien`: su dibujo, y a quién hay que haber liberado para saber su relato (RECUERDOS, datos-historia.js). `acto`: dónde aparece.
const persona = (quien, acto, cuando, nombre, es, texto) => ({ quien, acto, cuando, nombre, es, texto });
export const GENTE = [
  persona('heroe', 1, llegoA(2), 'El héroe', 'Leyó la octava carta', 'Salió la misma noche en que la leyó. No iba a buscar a nadie para castigarlo: lo que decía la carta no le dejó otra. Lo ataron lejos, a oscuras, y aguantó hasta que llegó tu luz.'),
  persona('zorro', 1, llegoA(3), 'Ascua', 'La zorra de fuego', 'Cruzó el mundo con una carta en la boca y eligió a quién dársela. Presta su fuego cuando hace falta. Si algo muy oscuro anda cerca, se achica.'),
  persona('lenador', 1, libre('lenador'), 'El Leñador', 'Cuidaba una hoguera'),
  persona('campanera', 1, libre('campanera'), 'La Campanera', 'Cuidaba una hoguera'),
  persona('farolero', 1, libre('farolero'), 'El Farolero', 'Cuidaba los caminos'),
  persona('yunque', 1, libre('yunque'), 'Los Mellizos', 'Cerraban la puerta'),
  persona('dragon', 1, llegoA(6), 'El dragón de las tinieblas', 'Se tragó las chispas', 'No nació malo ni de lo oscuro: tenía hambre de luz, como todos. Se tragó las chispas de la última hoguera y se durmió arriba de ellas para que nadie se las sacara.'),
  persona('primero', 1, libre('primero'), 'El Primer Cuidador', 'Escondió siete cartas'),
  persona('ella', 1, llegoA(10), 'Ella', 'Cuidaba el sol', 'Lo cuidó sin relevo más años de los que se pueden contar. Una tarde cerró los ojos un momento.'),
  persona('llavera', 2, (e) => Boolean(e.todo || e.llavera?.vista || e.llavera?.llego || (e.llavera && llegoA(2)(e))), 'La Llavera', 'La última carcelera', 'Todos se fueron y nadie le avisó. Siguió en su puesto, con las llaves y el farol apagado. No ve, pero conoce cada cerradura por el ruido.'),
  persona('tejedora', 2, llegoA(3), 'La Tejedora', 'Hizo suyos los calabozos', 'Colgaba a la gente en capullos y dejaba que la brasa se les fuera apagando despacio. No comía carne: comía calor.'),
  persona('coloso', 2, llegoA(7), 'El Coloso', 'El carcelero de piedra', 'Lo pusieron a dar vueltas alrededor del foso el día que cerraron la cárcel. Nunca le dijeron que podía parar.'),
  persona('eterna', 2, llegoA(8), 'La Oscuridad Eterna', 'La única presa', 'No se la puede matar, porque no está viva. Copia voces para que alguien se le acerque. Lo único que la llena es una brasa.'),
  persona('dueno', 4, SIEMPRE, 'El Dueño de la Noche', 'Rompió el Faro', 'Antes del sol hubo una sola noche, y era suya. Tenía una brasa para no pasar frío, y se la llevaron mientras dormía.'),
];

/** ¿Se sabe ya algo de ese acto? De los anteriores, todo lo que se vivió. */
const seSabe = (estado, acto, cuando) => { const va = estado.episodio ?? 1; return acto < va || (acto === va && cuando(estado)); };

/** Los momentos que ya se saben, en orden: { acto, parte (el nombre del acto), titulo, texto, duda, dibujo }. */
export function hastaAca(estado) {
  return CRONICA.flatMap(({ acto, titulo: parte, momentos }) => momentos
    .filter((m) => seSabe(estado, acto, m.cuando))
    .map(({ titulo, texto, duda, dibujo }) => ({ acto, parte, titulo, texto, duda, dibujo })));
}
/** Cómo se llama y qué es lo que se descubrió. En la cárcel no hay ruinas del mundo viejo: hay puestos de guardia. */
export const queEs = (estado, que) => (estado.episodio === 2 && que === 'ruina' ? { nombre: 'Puesto de guardia', texto: 'Hace mucho que no lo cuida nadie. Quedaron materiales, y algo rayado en la piedra.' } : HALLAZGOS[que]);
/** Los lugares descubiertos en esta partida, uno por clase: { que, nombre, texto, dio }. `dio`: lo que entregó cada uno. */
export function lugares(estado) {
  const vistos = (estado.hallazgos ?? []).filter((h) => h.visto && HALLAZGOS[h.que]);
  return Object.keys(HALLAZGOS).filter((que) => vistos.some((h) => h.que === que)).map((que) => ({ que, ...queEs(estado, que), dio: vistos.filter((h) => h.que === que).map((h) => h.texto) }));
}
/** La carta más vieja que se encontró en esta partida y nadie leyó todavía. */
export const cartaSinLeer = (estado) => (estado.hallazgos ?? []).filter((h) => h.sinLeer).sort((a, b) => a.carta - b.carta)[0];

/** Los que ya se conocen, y cuántos quedan por conocer en los actos que se jugaron. */
export function conocidos(estado) {
  const cerca = GENTE.filter((p) => p.acto <= (estado.episodio ?? 1));
  const ya = cerca.filter((p) => seSabe(estado, p.acto, p.cuando));
  return { ya, faltan: cerca.length - ya.length };
}
