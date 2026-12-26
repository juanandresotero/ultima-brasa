// Avivar el Núcleo. Cada tanto se lo puede avivar, y cada vez se elige un solo regalo: abrir algo que tiene candado,
// hacer florecer un recurso cerca de la base, o aprender un poder de dios que después se lanza sobre el mapa.
// Lo que cuesta (brasas y piedras de meteoro) lo cobra quien llama: no son de la partida.
import { AVIVAR as A, CONSTRUCCIONES, DIOSES, ENEMIGOS } from '../datos.js';
import { atributos } from './atributos.js';
import { azar } from './azar.js';
import { daniarEnemigo } from './combate.js';
import { conCandadoAhora } from './desbloqueo.js';
import { bloqueada, construccionEn, dentro, distancia, meteoritoEn, yacimientoEn } from './estado.js';
import { atributosHeroe, vivo } from './heroe.js';
import { iluminada } from './luz.js';

export const RECURSOS = { madera: 'Árboles', piedra: 'Piedra', hierro: 'Hierro', cristal: 'Cristales' };

export const crearAviva = (tiempo = 0) => ({ veces: 0, listoEn: tiempo + A.espera, dioses: [], listos: {} });
/** Lo que lleva avivado. Las partidas de antes arrancan de cero, con la primera espera por delante. */
export const avivaDe = (estado) => (estado.aviva ??= crearAviva(estado.tiempo));

/** Segundos que faltan para poder avivarlo otra vez. */
export const faltaParaAvivar = (estado) => Math.max(0, avivaDe(estado).listoEn - estado.tiempo);

/** Entre qué se puede elegir ahora: lo que tiene candado, los cuatro recursos y los poderes de dios que todavía no sabe. */
export const opcionesAvivar = (estado) => ({
  abrir: conCandadoAhora(estado),
  florecer: Object.keys(RECURSOS),
  dios: Object.keys(DIOSES).filter((id) => !avivaDe(estado).dioses.includes(id)),
});

/** Aviva el Núcleo y da el regalo elegido: `que` es abrir, florecer o dios, y `cual`, cuál de ellos. */
export function avivar(estado, { que, cual }) {
  if (estado.modo !== 'expansion') return { ok: false, motivo: 'El Núcleo solo se aviva en Expansión' };
  const falta = faltaParaAvivar(estado);
  if (falta > 0) return { ok: false, motivo: `El Núcleo todavía se está juntando: falta ${Math.ceil(falta / 60)} min` };
  if (!opcionesAvivar(estado)[que]?.includes(cual)) return { ok: false, motivo: 'Eso no se puede elegir' };
  const a = avivaDe(estado);
  let texto;
  if (que === 'abrir') { estado.abiertas.push(cual); texto = `Ya podés construir: ${CONSTRUCCIONES[cual].nombre}`; }
  else if (que === 'dios') { a.dioses.push(cual); texto = `Poder nuevo: ${DIOSES[cual].nombre}`; }
  else {
    const brotes = florecer(estado, cual);
    if (!brotes) return { ok: false, motivo: 'No hay lugar libre en tu luz, cerca del Núcleo, para que brote nada' };
    texto = `Brotaron ${brotes} de ${RECURSOS[cual].toLowerCase()} cerca del Núcleo`;
  }
  a.veces++;
  a.listoEn = estado.tiempo + A.espera;
  return { ok: true, texto };
}

/** Brotan yacimientos nuevos en la luz, alrededor del Núcleo. Devuelve cuántos. */
function florecer(estado, tipo) {
  const { x, y } = estado.nucleo;
  const [cerca, lejos] = A.dondeBrota;
  let brotes = 0;
  for (let intento = 0; intento < 200 && brotes < A.brotes; intento++) {
    const [angulo, r] = [azar(estado) * Math.PI * 2, cerca + azar(estado) * (lejos - cerca)];
    const [cx, cy] = [Math.round(x + Math.cos(angulo) * r), Math.round(y + Math.sin(angulo) * r)];
    const ocupada = !dentro(estado, cx, cy) || bloqueada(estado, cx, cy) || !iluminada(estado, cx, cy) || construccionEn(estado, cx, cy) || yacimientoEn(estado, cx, cy) || meteoritoEn(estado, cx, cy)
      || [...(estado.hallazgos ?? []), ...(estado.hogueras ?? [])].some((s) => s.x === cx && s.y === cy);
    if (ocupada) continue;
    estado.yacimientos.push({ x: cx, y: cy, tipo });
    brotes++;
  }
  if (brotes) estado.versionMapa++;
  return brotes;
}

/** Segundos que faltan para volver a lanzar un poder de dios. */
export const faltaParaInvocar = (estado, id) => Math.max(0, (avivaDe(estado).listos[id] ?? 0) - estado.tiempo);

/** Lanza un poder de dios sobre una casilla. Pega más cuantas más veces se avivó el Núcleo. */
export function invocar(estado, { id, x, y }, eventos = []) {
  const p = DIOSES[id];
  const a = avivaDe(estado);
  if (!p || !a.dioses.includes(id)) return { ok: false, motivo: 'Ese poder todavía no lo tenés: se aprende avivando el Núcleo' };
  if (faltaParaInvocar(estado, id) > 0) return { ok: false, motivo: `Se está recargando: faltan ${Math.ceil(faltaParaInvocar(estado, id))} s` };
  if (!dentro(estado, x, y)) return { ok: false, motivo: 'Está fuera del mapa' };
  a.listos[id] = estado.tiempo + p.espera;
  (estado.zonas ??= []).push({ que: id, x, y, radio: p.radio, desde: estado.tiempo, cae: estado.tiempo + (p.demora ?? 0), hasta: estado.tiempo + (p.demora ?? 0) + (p.dura ?? 0), fuerza: 1 + A.crece * a.veces });
  eventos.push({ tipo: 'dios', que: id, x, y, radio: p.radio });
  return { ok: true };
}

/** Lo que hacen los poderes de dios mientras duran. */
export function pasoDioses(estado, dt, eventos) {
  if (!estado.zonas?.length) return;
  const adentro = (algo, z) => distancia(algo, z) <= z.radio;
  for (const z of estado.zonas) {
    const p = DIOSES[z.que];
    if (estado.tiempo < z.cae) continue;
    const enemigos = estado.enemigos.filter((e) => e.vida > 0 && !e.dormida && adentro(e, z));
    if (p.danio && !z.cayo) { // el golpe, una sola vez
      z.cayo = true;
      for (const e of enemigos) {
        daniarEnemigo(estado, e, p.danio * z.fuerza, eventos, { ignoraBlindaje: true });
        if (p.aturde && !ENEMIGOS[e.tipo].jefe) e.quietoHasta = Math.max(e.quietoHasta, estado.tiempo + p.aturde);
      }
      eventos.push({ tipo: 'explosion', x: z.x, y: z.y, radio: z.radio });
    }
    if (p.quema) for (const e of enemigos) daniarEnemigo(estado, e, p.quema * z.fuerza * dt, eventos, { ignoraBlindaje: true });
    if (p.cura) {
      for (const c of estado.construcciones) if (adentro(c, z)) c.vida = Math.min(atributos(c).vidaMax, c.vida + atributos(c).vidaMax * p.cura * dt);
      for (const s of estado.soldados ?? []) if (adentro(s, z)) s.vida = Math.min(s.vidaMax, s.vida + s.vidaMax * p.cura * dt);
      const h = vivo(estado);
      if (h && adentro(h, z)) { const { vidaMax } = atributosHeroe(h); h.vida = Math.min(vidaMax, h.vida + vidaMax * p.cura * dt); }
    }
  }
  estado.zonas = estado.zonas.filter((z) => z.hasta > estado.tiempo || !z.cayo && DIOSES[z.que].danio);
}
