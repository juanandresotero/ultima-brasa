// "La historia hasta acá": lo que ya se sabe, contado en orden y sin adelantar nada. Lo muestra vista/cronica.js.
// Cada renglón: [cuándo se sabe, qué]. `e` es la partida.
import { MEMORIAS } from './datos-actos.js';

const llegoA = (n) => (e) => e.mision >= n || Boolean(e.amanecio);
const SIEMPRE = () => true;

export const CRONICA = [
  { acto: 1, titulo: 'La última brasa', renglones: [
    [SIEMPRE, 'El sol se apagó solo, como una brasa a la que nadie sopla. Después se apagaron las hogueras. Queda una sola luz, y la cuidás vos.'],
    [SIEMPRE, 'Unos días antes, un zorro de fuego había traído una carta. Quien la leyó salió esa misma noche y no volvió. Dicen que sigue con vida, en lo oscuro.'],
    [llegoA(2), 'Lo encontraste y lo soltaste. Está acá por esa carta. Le falta quien se la llevó: Ascua, la zorra de fuego.'],
    [llegoA(3), 'Ascua volvió a su lado. Falta devolverle la luz al mundo, hoguera por hoguera.'],
    [llegoA(4), 'Ardió la primera. La cuidaba alguien que se quedó a oscuras: la oscuridad no inventa monstruos, se queda con la gente y le deja una sola idea. La luz los suelta.'],
    [llegoA(5), 'La oscuridad se sostenía en una piedra negra. El héroe la rompió, y todo lo que dormía ahí afuera vino a cobrárselo.'],
    [llegoA(6), 'Cuando apagaron la última hoguera, un dragón se tragó sus chispas y se fue a dormir con ellas. Sin él, esa hoguera no prende.'],
    [(e) => e.todo || e.hogueras?.some((h) => h.vencida && h.guardianes.includes('primero')), 'El Primer Cuidador confesó. El sol también era una hoguera, y lo cuidaba Ella, sin relevo. Pidió ayuda en ocho cartas: él escondió siete. La octava la llevó Ascua, y el héroe salió a reemplazarla. Por eso lo ataron.'],
    [llegoA(8), 'Todas arden otra vez. Al lado de la última se abrió un portal.'],
    [llegoA(9), 'Del otro lado hay que juntar tres lágrimas de sol: las últimas gotas de su luz. Ella las va a sentir llegar.'],
    [llegoA(10), 'Ella abrió los ojos. Está a oscuras, no reconoce a nadie y solo recuerda una cosa: que nadie había ido.'],
    [(e) => Boolean(e.amanecio), 'Ella descansa. El sol volvió, y ahora lo cuidan por turnos. Pero cada tanto parpadea.'],
  ] },
  { acto: 2, titulo: 'El final de la oscuridad', renglones: [
    [SIEMPRE, 'Algo tira del sol desde abajo. El portal lleva a un lugar enorme, de piedra, con un solo camino y portones cerrados. Nadie recuerda para qué lo hicieron.'],
    [(e) => llegoA(2)(e) && Boolean(e.llavera), 'La Llavera seguía en su puesto, a oscuras, esperando un relevo que nunca llegó. Abrió la primera hoguera y se quedó a cuidarla.'],
    [llegoA(3), 'En los calabozos había gente colgada en capullos. Los que salvaste pelean con vos.'],
    [llegoA(4), 'Es una cárcel, y tiene una sola presa: la Oscuridad Eterna. Los portones no eran para frenarte a vos: eran para que ella no saliera. Y se abren con fuego.'],
    [llegoA(5), 'Copia las voces que más querés escuchar. Llamó con la voz de Ella.'],
    [llegoA(7), 'El carcelero de piedra cuidaba un aparato con tres huecos. Las piezas que guardaste por las dudas encajan, pero ahí abajo no se prende.'],
    [(e) => Boolean(e.manoVino), 'Una mano enorme salió de lo oscuro. No atacaba: buscaba a tientas, como quien duerme y tiene frío.'],
    [llegoA(8), 'Se abrió el último portón. No se la puede matar: hay que volver a encerrarla.'],
    [(e) => Boolean(e.amanecio), 'La celda está cerrada y el sol ya no parpadea. Adentro del bolso, las tres piezas empezaron a temblar.'],
  ] },
  { acto: 3, titulo: 'El Faro', renglones: [
    [SIEMPRE, 'Las tres piezas eran el Faro: una torre que junta la luz de todas las hogueras en una sola. Está encendido, y se ve desde cualquier parte. Hay que aguantar hasta que su luz dé la vuelta al mundo.'],
    ...MEMORIAS.map((m, i) => [(e) => e.noche > i + 1 || e.fase === 'victoria', `Lo que mostró el Faro: ${m}`]),
  ] },
  { acto: 4, titulo: 'El Dueño de la Noche', renglones: [
    [SIEMPRE, 'La luz del Faro despertó a quien lo había roto: el dueño de la primera noche. La brasa era suya, y viene a buscarla.'],
    [(e) => e.noche > 3 || e.fase === 'victoria', 'La presa de la cárcel era su sombra. La mano también era suya: dormía, y tenía frío.'],
    [(e) => e.fase === 'victoria', 'No venía a apagar el fuego: quería calentarse. Le dejaron un pedazo de la brasa. Alcanzaba para todos.'],
  ] },
];

/** Los actos que ya empezaron, con lo que se sabe de cada uno. De los anteriores se sabe todo lo que se vivió. */
export function hastaAca(estado) {
  const va = estado.episodio ?? 1;
  const pasado = { todo: true, mision: 99, noche: 99, amanecio: true, fase: 'victoria', manoVino: true, llavera: true };
  return CRONICA.filter((c) => c.acto <= va).map(({ acto, titulo, renglones }) => ({
    acto, titulo, renglones: renglones.filter(([cuando]) => cuando(acto === va ? estado : pasado)).map(([, que]) => que),
  }));
}
