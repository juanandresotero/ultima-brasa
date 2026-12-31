// Lo que hacen las mutaciones de las torres y los muros (datos-rarezas.js). Cada una llega como un atributo más de su torre, y acá se la usa en su momento:
// al tirar, al pegar, al matar, cuando muere uno que había tocado, y al recibir un golpe.
import { CONSTRUCCIONES, ENEMIGOS } from '../datos.js';
import { atributos } from './atributos.js';
import { azar } from './azar.js';
import { alcanzar, aturdir, daniarEnemigo, desplazar, fuerzaDe, marcar, sangrar } from './combate.js';
import { distancia, porId } from './estado.js';
import { iluminar } from './luz.js';

const DURA = 3; // segundos que dura lo que se le pega a un enemigo: el fuego, la flojera
const LUZ = { radio: 4.5, dura: 5, maximo: 6 }; // maximo: cuántos claros de torres a la vez, en todo el mapa
const RADIO = { contagio: 2.2, salto: 3.5, espanto: 2, enredo: 1.8, temblor: 2.5, savia: 3, pozo: 1.4, lava: 0.9, sigue: 3 };
const POZO = 4; // segundos de hielo en el piso
const CALOR = 2;
const POZO_MAX = 2.6; // hasta dónde crece un charco de brea
const TERCO_CADA = 45;
const RECUERDA = 4; // segundos en que una muerte todavía cuenta como de alguien que la torre había tocado

const avisar = (eventos, que, { x, y }, radio) => eventos.push({ tipo: 'rara', que, x, y, radio });
/** Los `cuantos` enemigos en pie más cercanos a `e`, sin contarlo. */
const cercanos = (estado, e, radio, cuantos = Infinity) => estado.enemigos.filter((o) => o !== e && o.vida > 0 && !o.dormida && distancia(o, e) <= radio).sort((p, q) => distancia(p, e) - distancia(q, e)).slice(0, cuantos);

/** Pega más flojo por un rato. Queda la flojera más grande. */
function aflojar(estado, e, cuanto) {
  e.flojo = Math.max(e.flojoHasta > estado.tiempo ? e.flojo : 0, cuanto);
  e.flojoHasta = estado.tiempo + DURA;
}
/** Por cuánto se multiplica lo que pega un enemigo. */
export const flojera = (estado, e) => (e.flojoHasta > estado.tiempo ? 1 - e.flojo : 1);

function encender(estado, c, e, danio) {
  const sigue = e.arde?.hasta > estado.tiempo;
  if (!sigue || e.arde.danio <= danio) e.arde = { danio, hasta: estado.tiempo + DURA, fuente: c };
}
/** Un claro de luz de verdad, como el de las bombas del héroe pero sin estela: alumbra, frena y deja al descubierto (bombas.js). */
function aclarar(estado, { x, y }, eventos) {
  const suyos = (estado.destellos ??= []).filter((d) => d.torre);
  const pegado = suyos.find((d) => distancia(d, { x, y }) < LUZ.radio / 2);
  if (pegado) { pegado.falta = LUZ.dura; return; } // ya hay uno ahí: se aviva, no se encima
  if (suyos.length >= LUZ.maximo) return;
  estado.destellos.push({ x, y, falta: LUZ.dura, dura: LUZ.dura, radio: LUZ.radio, rastro: true, torre: true });
  iluminar(estado);
  avisar(eventos, 'luz', { x, y }, LUZ.radio);
}
const encharcar = (estado, c, que, { x, y }, radio, dura, mas) => estado.suelo.push({ que, x, y, de: c.id, radio, danio: 0, freno: 0, ...mas, hasta: estado.tiempo + dura });
/** Cura esa parte de su vida a todo lo construido que esté cerca. */
function curarAlrededor(estado, c, radio, parte) {
  for (const o of estado.construcciones) if (!o.obra && distancia(o, c) <= radio) { const { vidaMax } = atributos(o); o.vida = Math.min(Math.max(o.vida, vidaMax), o.vida + vidaMax * parte); }
}

/** Antes de cada tiro: lo que cambia ese tiro en particular. `a` son los atributos de este disparo, y se pueden tocar. */
export function alCargar(estado, c, a) {
  if (a.frenesi && c.frenesiHasta > estado.tiempo) a.cadencia *= 1 + a.frenesi;
  const toca = (cada) => cada && ((c.tiros ?? 0) + 1) % cada === 0;
  if (toca(a.nubarron)) { a.danio *= 2; a.aturde = Math.max(a.aturde, 1); }
  if (toca(a.vendaval)) a.aturde = Math.max(a.aturde, 1);
  if (toca(a.partida)) a.abanico = Math.max(a.abanico ?? 0, 1);
}

/** Después de cada tiro, donde cayó. */
export function alTirar(estado, c, a, donde, eventos, puntos) {
  if (a.calor) encharcar(estado, c, 'calor', donde, a.radio * 1.15, CALOR, { freno: a.calor });
  if (a.lava) for (const p of puntos ?? [donde]) encharcar(estado, c, 'lava', p, RADIO.lava, DURA, { danio: a.lava * fuerzaDe(c) });
  if (a.aurora && c.tiros % a.aurora === 0) aclarar(estado, donde, eventos);
  if (a.arrulla) { curarAlrededor(estado, c, a.alcance, a.arrulla); avisar(eventos, 'cura', c, a.alcance); }
  if (a.temblor && c.tiros % a.temblor === 0) {
    for (const o of cercanos(estado, donde, RADIO.temblor)) { daniarEnemigo(estado, o, a.danio / 3, eventos, { fuente: c }); aturdir(estado, o, 0.7); }
    avisar(eventos, 'temblor', donde, RADIO.temblor);
  }
}

/** Con cada golpe que llega a un enemigo. */
export function alPegar(estado, c, a, e) {
  if (a.enreda && e.aturdidoHasta > estado.tiempo) for (const o of cercanos(estado, e, RADIO.enredo).filter((o) => !(o.sordoHasta > estado.tiempo)).slice(0, a.enreda)) { aturdir(estado, o, a.aturde); o.sordoHasta = estado.tiempo + a.sordera; }
  if (e.vida <= 0) return;
  if (a.bocajarro && distancia(e, c) <= 1.6) aturdir(estado, e, a.bocajarro);
  if (a.quema) encender(estado, c, e, a.quema * fuerzaDe(c));
  if (a.debilita) aflojar(estado, e, a.debilita);
}
/** Los que hacen algo cuando muere alguien que tocaron, aunque lo mate otro. Va antes del daño: así cuenta también el golpe que lo mata. */
export function recordar(estado, c, a, e) {
  if (a.escarcha || a.contagia || a.hereda || a.llama || a.condena) (e.lleva ??= {})[c.tipo] = { de: c.id, hasta: estado.tiempo + RECUERDA };
}

/** Murió un enemigo. `fuente`: la construcción que lo mató, si fue una. `sobra`: el daño que ya no hizo falta. */
export function alMorir(estado, e, fuente, sobra, eventos) {
  for (const { de, hasta } of Object.values(e.lleva ?? {})) {
    const c = hasta > estado.tiempo && porId(estado, de);
    if (c) HERENCIA[c.tipo]?.(estado, c, atributos(c), e, eventos);
  }
  if (!fuente) return;
  const a = atributos(fuente);
  const cada = (n) => (fuente.muertes = (fuente.muertes ?? 0) + 1) % n === 0;
  if (a.hormiga && cada(a.hormiga)) aclarar(estado, e, eventos);
  if (a.frenesi) fuente.frenesiHasta = estado.tiempo + 4;
  if (a.verdugo) fuente.recarga *= a.verdugo;
  if (a.hierro) estado.recursos.hierro += a.hierro;
  if (a.savia) { curarAlrededor(estado, fuente, RADIO.savia, a.savia); avisar(eventos, 'cura', fuente, RADIO.savia); }
  if (a.vuelve && azar(estado) < a.vuelve) fuente.guardados = Math.min(a.cargador, (fuente.guardados ?? 0) + 1);
  if (a.espanto) { for (const o of cercanos(estado, e, RADIO.espanto)) aturdir(estado, o, a.espanto); avisar(eventos, 'espanto', e, RADIO.espanto); }
  if (a.sigue && sobra >= 1) { const [o] = cercanos(estado, e, RADIO.sigue, 1); if (o) daniarEnemigo(estado, o, sobra, eventos, { fuente }); }
  if (a.hambre) for (const s of estado.suelo) if (s.que === 'brea' && s.de === fuente.id && distancia(s, e) <= s.radio) { s.radio = Math.min(POZO_MAX, s.radio * (1 + a.hambre)); s.hasta += 2; }
}

const HERENCIA = {
  hielo(estado, c, a, e) { encharcar(estado, c, 'escarcha', e, RADIO.pozo, POZO, { freno: a.escarcha }); },
  esporas(estado, c, a, e, eventos) {
    if (!e.veneno) return;
    for (const o of cercanos(estado, e, RADIO.contagio, a.contagia)) { o.veneno = { ...e.veneno, hasta: estado.tiempo + DURA }; recordar(estado, c, a, o); }
    avisar(eventos, 'contagio', e, RADIO.contagio);
  },
  ojo(estado, c, a, e) { for (const o of cercanos(estado, e, RADIO.salto, a.hereda)) { marcar(estado, o, a.marca, a.marcaDura); recordar(estado, c, a, o); } },
  cerbatana(estado, c, a, e) {
    const [o] = e.sangre ? cercanos(estado, e, RADIO.salto, 1) : [];
    if (!o) return;
    o.sangre = { ...e.sangre, n: Math.max(e.sangre.n, o.sangre?.n ?? 0), hasta: estado.tiempo + RECUERDA };
    recordar(estado, c, a, o);
  },
  grilletes(estado, c, a, e, eventos) {
    const { id } = e.cadena ?? {};
    for (const o of estado.enemigos) if (o !== e && id && o.vida > 0 && o.cadena?.id === id && o.cadena.hasta > estado.tiempo) daniarEnemigo(estado, o, e.vidaMax * a.condena, eventos, { fuente: c, ignoraBlindaje: true, eco: true });
  },
};

/** Un enemigo le pegó a un muro o a una puerta. */
export function alRecibir(estado, c, a, atacante, eventos) {
  if (a.alRojo) { encender(estado, c, atacante, a.alRojo); aflojar(estado, atacante, a.flojos); }
  if (a.clava) sangrar(estado, atacante, { sangra: a.clava }, c);
  if (a.portazo && azar(estado) < a.portazo) { aturdir(estado, atacante, 1); desplazar(estado, atacante, c, 1.2); avisar(eventos, 'temblor', atacante, 0.8); }
}
/** Le toca caer. Devuelve si aguantó. */
export function noCae(estado, c, a, eventos) {
  if (!a.terco || estado.tiempo < (c.tercoEn ?? 0)) return false;
  c.tercoEn = estado.tiempo + TERCO_CADA;
  c.vida = a.vidaMax * a.terco;
  avisar(eventos, 'cura', c, 0.9);
  return true;
}
