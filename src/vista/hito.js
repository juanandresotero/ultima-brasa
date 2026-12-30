// El festejo de una misión cumplida: va antes de la lámina que cuenta lo que sigue. Primero se celebra lo que se logró, con el mapa todavía a la vista;
// recién después llega lo que falta. El tono es el del camino: el héroe se alegra, pero sabe que no terminó.
import { misionDe } from './comienzo.js';
import { pasoDe } from '../datos-camino.js';
import { simboloSVG } from './simbolos.js';
import { sonar } from './sonido.js';

const DURA = 5200;
const SIN_QUERER = 700; // un clic que ya venía de la pelea no lo saltea
const CHISPAS = 26;

// Lo que se logró y lo que dice el héroe. La clave es la misión que se cumplió: 'acto:número'.
const LOGROS = {
  '1:1': ['Lo encontraste', 'Pensé que no iba a venir nadie.'],
  '1:2': ['Otra vez juntos', 'Con ella al lado, todo pesa menos.'],
  '1:3': ['Arde la primera hoguera', 'Es una sola. Pero hasta hoy no había ninguna.'],
  '1:4': ['Rompiste la piedra oscura', 'Cayó. Dejame respirar un segundo, que ahora viene lo peor.'],
  aguante: ['Aguantaron la venganza', 'Seguimos en pie. Todavía no lo puedo creer.'],
  '1:5': ['Volvió la luz a las regiones', 'Mirá cuánta luz. Nos falta una sola.'],
  '1:6': ['Venciste al dragón', 'Traje el fuego que faltaba. Quema, pero es nuestro.'],
  '1:7': ['Arden todas las hogueras', 'No queda una sola fría. Ni una.'],
  '1:8': ['Cruzaste el portal', 'Llegué. No pienso volver con las manos vacías.'],
  '1:9': ['Las tres lágrimas son tuyas', 'Pesan poco, para todo lo que guardan.'],
  '2:1': ['Se abrió el primer portón', 'Uno. Escuchá cómo se queja el que sigue.'],
  '2:2': ['Los atrapados están a salvo', 'Afuera los espera alguien. Por eso bajamos.'],
  '2:3': ['Se abrió el segundo portón', 'Ya se respira distinto acá abajo.'],
  '2:4': ['La luz llegó hasta el fondo', 'De espejo en espejo. Igual que nosotros.'],
  '2:5': ['Se abrió el tercer portón', 'Cada vez más hondo. Y todavía hay fuego.'],
  '2:6': ['Cayó el carcelero de piedra', 'Ya terminó tu ronda. Podés descansar.'],
  '2:7': ['Se abrió el último portón', 'No hay más portones. Solo falta ella.'],
  '3:1': ['Sellaste el primer pozo', 'De acá no sale nada más.'],
  '3:2': ['Sellaste la segunda isla', 'Dos. La noche ya lo está sintiendo.'],
  '3:3': ['Sellaste la tercera isla', 'Cada pozo es más hondo. Yo también.'],
  '3:4': ['Sellaste la cuarta isla', 'Queda uno. El que late.'],
};

/** Qué se festeja antes de esa lámina, o null si no cierra ninguna misión. */
export function logroDe(clave) {
  const [acto, n] = misionDe(clave) ?? [];
  if (!acto || n < 2) return null;
  const paso = pasoDe(acto, n - 1);
  const [titulo, dice] = LOGROS[clave] ?? LOGROS[`${acto}:${n - 1}`] ?? (paso?.que === 'noche' ? [`Pasaste la noche ${n - 1}`, 'Amaneció y seguimos acá.'] : []);
  return titulo ? { numero: `${acto}.${n - 1}`, que: paso?.que ?? 'hoguera', titulo, dice, aguante: clave === 'aguante' } : null;
}

const minutos = (s) => (s < 90 ? `${Math.round(s)} segundos` : `${Math.round(s / 60)} minutos`);

export class Hito {
  abierto = false;

  constructor() {
    this.caja = document.getElementById('hito');
    const saltear = () => { if (performance.now() - this.desde > SIN_QUERER) this.cerrar(); };
    this.caja.addEventListener('click', saltear);
    addEventListener('keydown', (e) => {
      if (!this.abierto) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) saltear();
    }, true);
  }

  /** `mundo.hito` recuerda cómo venía la partida en el festejo anterior: de ahí sale lo que costó este. */
  mostrar(logro, mundo, alSeguir) {
    const antes = mundo.hito ?? { tiempo: 0, bajas: 0 };
    mundo.hito = { tiempo: mundo.tiempo, bajas: mundo.bajas };
    const [tardo, vencidos] = [mundo.tiempo - antes.tiempo, mundo.bajas - antes.bajas];
    const datos = [tardo > 5 && `<span><b>${minutos(tardo)}</b>te llevó</span>`, vencidos > 0 && `<span><b>${vencidos}</b>${vencidos === 1 ? 'monstruo vencido' : 'monstruos vencidos'}</span>`].filter(Boolean).join('');
    const chispas = Array.from({ length: CHISPAS }, (_, i) => `<i style="--a: ${(i * 137.5) % 360}deg; --l: ${120 + ((i * 53) % 190)}px; --e: ${(0.35 + (i % 7) * 0.09).toFixed(2)}s"></i>`).join('');
    this.caja.innerHTML = `<div class="rayos"></div><div class="onda"></div><div class="chispas">${chispas}</div><div class="medalla">${simboloSVG(logro.que)}</div><small>${logro.aguante ? 'Hazaña' : `Misión ${logro.numero} cumplida`}</small><h2>${logro.titulo}</h2><p>“${logro.dice}”</p>${datos && `<div class="cuentas">${datos}</div>`}`;
    Object.assign(this, { abierto: true, alSeguir, desde: performance.now() });
    this.caja.classList.remove('sale');
    this.caja.hidden = false;
    sonar('hito');
    this.reloj = setTimeout(() => this.cerrar(), DURA);
  }

  cerrar() {
    if (!this.abierto || this.caja.classList.contains('sale')) return;
    clearTimeout(this.reloj);
    this.caja.classList.add('sale');
    this.alSeguir(); // la lámina se pone ya, tapada por el festejo: si esperara a que se vaya, en el medio se vería el juego
    setTimeout(() => {
      this.abierto = false;
      this.caja.hidden = true;
      this.caja.innerHTML = '';
    }, 380);
  }
}
