// Los semi jefes: gente que la oscuridad se quedó en el camino. Con cada misión cumplida empieza a salir uno distinto, más fuerte que el
// anterior, sin parar (reglas/semijefes.js). Pegan solo a lo que tienen pegado: su golpe marca las casillas de alrededor y nada más.
// aparece: lo que dice al llegar. truco: qué tiene de distinto.
const base = { semi: true, agresivo: true, furia: 0.75, cada: 5 };

export const SEMIJEFES = {
  sereno: { ...base, nombre: 'El Sereno', vida: 130, danio: 10, velocidad: 0.95, manias: ['chuzo'],
    aparece: '«Las doce han dado… y nublado.»', truco: 'Barre con el chuzo a los que tiene pegados.' },
  trampero: { ...base, nombre: 'El Trampero', vida: 190, danio: 12, velocidad: 1, manias: ['cepo'],
    aparece: '«Quieto. Quietito ahí.»', truco: 'Si te agarra su cepo, un rato caminás a la mitad.' },
  carbonero: { ...base, nombre: 'El Carbonero', vida: 260, danio: 14, velocidad: 0.85, manias: ['brasero'],
    aparece: '«Todavía queda algo por quemar.»', truco: 'Lo que toca su fuego sigue ardiendo.' },
  picapedrero: { ...base, nombre: 'El Picapedrero', vida: 370, danio: 17, velocidad: 0.7, blindaje: 3, manias: ['maza'],
    aparece: '«Esa pared está mal hecha.»', truco: 'Rompe muros y torres: no lo dejes llegar.' },
  planidera: { ...base, nombre: 'La Plañidera', vida: 480, danio: 18, velocidad: 0.95, manias: ['lamento'],
    aparece: '«¿Y a ustedes quién los llora?»', truco: 'Su llanto te deja sin ki.' },
  domador: { ...base, nombre: 'El Domador', vida: 640, danio: 20, velocidad: 0.9, manias: ['latigo'],
    aparece: '«¡Arriba, mis fieras!»', truco: 'Con cada latigazo cura a los monstruos que tiene al lado.' },
  verdugo: { ...base, nombre: 'El Verdugo', vida: 830, danio: 25, velocidad: 0.8, blindaje: 4, manias: ['tajo'],
    aparece: '«No es nada personal.»', truco: 'Pega el doble si te queda menos de media vida.' },
  sepulturero: { ...base, nombre: 'El Sepulturero', vida: 1080, danio: 28, velocidad: 0.8, manias: ['palada'],
    aparece: '«Ya te hice lugar.»', truco: 'Lo que te saca se lo queda él.' },
  guardiaSol: { ...base, nombre: 'El Guardia del Sol', vida: 1400, danio: 34, velocidad: 0.85, blindaje: 6, manias: ['alabarda'],
    aparece: '«Tengo orden de no dejar pasar a nadie.»', truco: 'Su alabarda atraviesa los escudos: esquivala.' },
};
/** En el orden en que van saliendo. */
export const TURNO = Object.keys(SEMIJEFES);

// Los golpes. `radio` es una casilla a la redonda, contando las esquinas: más lejos no llegan nunca. `efecto`: lo que hace además de pegar.
const pegado = { aviso: 1, radio: 1.45, alcance: 1.3, cerca: true };
export const GOLPES_SEMI = {
  chuzo: { ...pegado, danio: 24, obra: 14 },
  cepo: { ...pegado, danio: 26, obra: 14, efecto: 'frena', dura: 2.5, frena: 0.5 },
  brasero: { ...pegado, aviso: 1.1, danio: 26, obra: 26, efecto: 'arde', dura: 4, quema: 6 },
  maza: { ...pegado, aviso: 1.3, danio: 38, obra: 42 },
  lamento: { ...pegado, aviso: 1.2, danio: 39, obra: 16, efecto: 'ki', ki: 0.3 },
  latigo: { ...pegado, danio: 42, obra: 20, efecto: 'anima', cura: 0.25 },
  tajo: { ...pegado, aviso: 1.3, danio: 46, obra: 26, efecto: 'remata' },
  palada: { ...pegado, aviso: 1.1, danio: 52, obra: 28, efecto: 'chupa', chupa: 0.12 },
  alabarda: { ...pegado, aviso: 1.2, danio: 60, obra: 34, efecto: 'atraviesa' },
};

// cada: segundos entre uno y otro (cinco por minuto). primero: lo que tarda el primero de cada misión. vivos: cuántos puede haber a la vez.
// deVuelta: del otro lado del portal vuelven los más fuertes, y cada misión de allá les suma esa parte de fuerza.
// alla: lo que cambia del otro lado del portal: qué parte de su vida traen y cuántos puede haber a la vez. Allá todo crece mucho más (la dificultad, el nivel de la zona
// y `deVuelta`, uno encima del otro). Medido el 29/12/2026 en una partida real, en Brutal, con todo comprado y 333 torres al máximo: con deVuelta 0,1, la vida entera y
// 10 a la vez, cada Guardia del Sol traía 520.000 de vida, la base mataba uno cada dos minutos y había siempre diez encima. Con vida 0,4 (148.000) mataba cinco en dos minutos
// y quedaban dos; quedó en 0,535 (unos 198.000 cada Guardia) porque Brutal gustaba difícil.
export const SEMI = { cada: 12, primero: 8, vivos: 10, borde: 3, deVuelta: 0.03, alla: { vida: 0.535, vivos: 5 }, experiencia: 45, porTurno: 12, pieza: 0.35 };
/** Lo que deja vencer a cada uno, en el formato que usa HEROE. */
export const experienciaSemi = Object.fromEntries(TURNO.map((t, i) => [t, SEMI.experiencia + SEMI.porTurno * i]));
export const piezaSemi = Object.fromEntries(TURNO.map((t) => [t, SEMI.pieza]));
