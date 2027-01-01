import { ESCUDO, EXPANSION, EXPERIENCIA, HEROE, PASO, RITMO } from '../datos.js';
import { bono } from './arbol.js';
import { atributos } from './atributos.js';
import { pasoCielo } from './cielo.js';
import { auras, enZona } from './auras.js';
import { azar } from './azar.js';
import { pasoSuelo, pasoTorres, pasoVeneno } from './combate.js';
import { activo, pasoCueva, pasoEntrada } from './cueva.js';
import { pasoEnemigos } from './enemigos.js';
import { construccionEn, quitarConstruccion, tope, yacimientoEn } from './estado.js';
import { quitarYacimiento, vetaDe } from './yacimientos.js';
import { pasoEmboscada } from './emboscada.js';
import { pasoExpansion } from './expansion.js';
import { ganarExperiencia } from './experiencia.js';
import { pasoFinal } from './final.js';
import { pasoEsencias } from './esencias.js';
import { pasoBombas } from './bombas.js';
import { aprenderPoder, dejarBotin, pasoHeroe } from './heroe.js';
import { pasoGuardianes } from './guardianes.js';
import { iluminada } from './luz.js';
import { pasoMascota } from './mascota.js';
import { pasoObra } from './obra.js';
import { pasoMarea } from './marea.js';
import { pasoHordas } from './hordas.js';
import { pasoPozos } from './pozos.js';
import { pasoMadrigueras } from './madrigueras.js';
import { pasoPantanos } from './pantanos.js';
import { pasoMisiones } from './misiones.js';
import { pasoSalida } from './episodio2.js';
import { pasoSalvados } from './atrapados.js';
import { pasoEspejos } from './espejos.js';
import { pasoEterna } from './eterna.js';
import { pasoLlavera } from './llavera.js';
import { pasoMano } from './mano.js';
import { aparecer, prepararOleada, sortearBordes } from './oleadas.js';
import { nochesDe } from './actos.js';
import { pasoDueno } from './dueno.js';
import { pasoDioses } from './nucleo.js';
import { pasoSemijefes } from './semijefes.js';
import { pasoSoldados } from './soldados.js';

export const terminada = (estado) => estado.fase === 'victoria' || estado.fase === 'derrota';

/** Avanza la partida en pasos fijos. Devuelve los eventos ocurridos, para los efectos visuales. */
export function avanzar(estado, segundos) {
  const eventos = [];
  estado.sobrante += segundos;
  while (estado.sobrante >= PASO - 1e-9) {
    estado.sobrante -= PASO;
    if (terminada(estado)) {
      estado.sobrante = 0;
      break;
    }
    if (activo(estado) === estado) {
      paso(estado, PASO, eventos);
      pasoEntrada(estado, eventos);
    } else pasoAdentro(estado, PASO, eventos);
  }
  return eventos;
}

/** Con el héroe en la cueva, el mundo de afuera queda en pausa. */
function pasoAdentro(mundo, dt, eventos) {
  const mapa = activo(mundo);
  mapa.tiempo += dt;
  pasoHeroe(mapa, dt, eventos);
  pasoBombas(mapa, dt, eventos);
  pasoMascota(mapa, dt, eventos);
  pasoSalvados(mapa, dt, eventos);
  pasoEnemigos(mapa, dt, eventos);
  dejarBotin(mapa, eventos);
  mapa.enemigos = mapa.enemigos.filter((e) => e.vida > 0);
  pasoCueva(mundo, dt, eventos);
}

function paso(estado, dt, eventos) {
  estado.tiempo += dt;
  pasoConstrucciones(estado, dt, eventos);
  pasoHeroe(estado, dt, eventos);
  pasoBombas(estado, dt, eventos);
  pasoMascota(estado, dt, eventos);
  pasoSalvados(estado, dt, eventos);
  if (estado.fase === 'dia') {
    pasoSoldados(estado, dt, eventos); // de día se forman y esperan en sus puestos
    estado.restante -= dt;
    if (estado.restante <= 1e-9) empezarNoche(estado, eventos);
    return;
  }
  if (estado.modo === 'expansion') {
    pasoMisiones(estado, eventos);
    pasoMarea(estado, dt);
    pasoExpansion(estado, eventos);
    pasoSemijefes(estado, eventos);
    pasoHordas(estado, eventos);
    pasoPozos(estado, eventos);
    pasoDueno(estado, eventos);
    pasoMadrigueras(estado, eventos);
    pasoPantanos(estado, eventos);
    pasoGuardianes(estado, eventos);
    pasoEmboscada(estado, dt, eventos);
    pasoCielo(estado, dt, eventos);
    pasoFinal(estado, dt, eventos);
    pasoEsencias(estado, eventos);
    pasoSalida(estado, eventos);
    pasoLlavera(estado, dt, eventos);
    pasoEspejos(estado, dt, eventos);
    pasoMano(estado, dt, eventos);
    pasoEterna(estado, dt, eventos);
  } else {
    aparecer(estado);
    pasoGuardianes(estado, eventos);
  }
  pasoEnemigos(estado, dt, eventos);
  if (estado.fase === 'derrota') {
    eventos.push({ tipo: 'fin', fase: 'derrota' });
    return;
  }
  pasoTorres(estado, dt, eventos);
  pasoSoldados(estado, dt, eventos);
  pasoDioses(estado, dt, eventos);
  pasoSuelo(estado, dt, eventos);
  pasoVeneno(estado, dt, eventos);
  dejarBotin(estado, eventos);
  estado.enemigos = estado.enemigos.filter((e) => e.vida > 0);
  if (estado.fase === 'noche' && !estado.enemigos.length && !estado.porAparecer.length) terminarNoche(estado, eventos);
}

function empezarNoche(estado, eventos) {
  estado.fase = 'noche';
  estado.restante = 0;
  estado.inicioNoche = estado.tiempo;
  prepararOleada(estado);
  eventos.push({ tipo: 'noche', noche: estado.noche });
}

// El modo 'asedio' no tiene última noche: se juega hasta caer. En la aventura, los dos terminan.
function terminarNoche(estado, eventos) {
  if (estado.noche >= nochesDe(estado)) {
    estado.fase = 'victoria';
    eventos.push({ tipo: 'fin', fase: 'victoria' });
    return;
  }
  // Sin hogueras que encender, los poderes llegan con las noches: uno después de la primera y otro cada dos.
  if (estado.heroe && estado.noche % HEROE.nochesPorPoder === 1) aprenderPoder(estado, estado.heroe, eventos);
  estado.noche++;
  estado.fase = 'dia';
  estado.restante = RITMO.dia;
  sortearBordes(estado);
  eventos.push({ tipo: 'dia', noche: estado.noche });
}

function pasoConstrucciones(estado, dt, eventos) {
  const lugar = tope(estado);
  for (const c of [...estado.construcciones]) {
    if (c.obra) { pasoObra(estado, c, dt, eventos); continue; }
    const a = atributos(c);
    if (c.recurso && estado.recursos[c.recurso] < lugar) extraer(estado, c, a, dt, eventos);
    if (a.regenera) curar(c, a.regenera * dt);
    if (a.taller) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = construccionEn(estado, c.x + dx, c.y + dy);
          if (v && v !== c) curar(v, a.taller * dt);
        }
      }
    }
    if (c.escudo < a.escudoMax && estado.tiempo - c.ultimoGolpe >= ESCUDO.espera) {
      c.escudo = Math.min(a.escudoMax, c.escudo + ESCUDO.recarga * dt);
    }
  }
  for (const f of auras(estado).reparan) {
    f.cubre ??= estado.construcciones.filter((c) => enZona(f, c)); // las zonas se rehacen cuando cambia lo construido
    for (const c of f.cubre) curar(c, f.repara * dt);
  }
}

function curar(c, cantidad) {
  if (c.obra) return; // su vida la va subiendo la obra
  c.vida = Math.min(atributos(c).vidaMax, c.vida + cantidad);
}

function extraer(estado, c, a, dt, eventos) {
  if (!iluminada(estado, c.x, c.y)) return; // a oscuras nadie trabaja
  const veta = vetaDe(estado, c);
  const rica = veta?.queda > 0;
  c.extraido += a.produccion * (rica ? EXPANSION.vetaRica.factor : 1) * dt;
  while (c.extraido >= 1 - 1e-9) {
    c.extraido -= 1;
    const cantidad = a.suerte && azar(estado) < a.suerte ? 2 : 1;
    estado.recursos[c.recurso] += cantidad;
    if (estado.calma) estado.ruido = (estado.ruido ?? 0) + cantidad;
    ganarExperiencia(estado, c, cantidad * (c.recurso === 'cristal' ? EXPERIENCIA.puntosCristal : 1), eventos);
    if (!rica) continue;
    veta.queda -= cantidad / (1 + bono(estado, 'vetas'));
    if (veta.queda <= EXPANSION.vetaRica.avisa && !veta.avisada) { veta.avisada = true; eventos.push({ tipo: 'porAgotarse', que: veta.tipo, x: c.x, y: c.y }); }
    if (veta.queda <= 0) {
      eventos.push({ tipo: 'agotada', que: veta.tipo, x: c.x, y: c.y });
      quitarConstruccion(estado, c);
      quitarYacimiento(estado, veta);
      return;
    }
  }
}
