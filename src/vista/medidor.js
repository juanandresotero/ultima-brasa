// El diagnóstico de los tirones: el juego mide sus propios cuadros y anota los que tardaron de más, con qué los trabó y qué estaba pasando.
// Todo queda en este navegador; sale solo si se copia desde Mis partidas. Medir cuesta unas pocas millonésimas de segundo por cuadro.
import { VERSION } from '../version.js';
import { relojDelSonido } from './sonido.js';

const CLAVE = 'ultima-brasa-diagnostico';
const TIRON = 60; // milisegundos entre un cuadro y el siguiente: desde acá se nota
const PEORES = 60; // cuántos tirones se guardan
const MINUTOS = 40;
const CADA_CUANTO_ESCRIBE = 15000;

const anterior = leer(); // lo de la vez pasada: se recarga para ver una versión nueva, y si no se perdería
let tirones = [];
let minutos = [];
let tramos = {}; // parte del juego -> milisegundos en este cuadro
let marca = 0;
let antes = 0; // cuándo empezó el cuadro anterior
let escrito = 0;
let minuto = nuevoMinuto();
let sonido = null; // { reloj, en }: para saber si el sonido se atrasa
let contexto = () => null;
let placa = '';

function leer() { try { return localStorage.getItem(CLAVE) ?? ''; } catch { return ''; } }

function nuevoMinuto() { return { cuadros: 0, suma: 0, tirones: 0, peor: 0, cortes: 0, desde: performance.now() }; }

/** Lo que pasó desde la última marca se lo lleva `que`. Sin nombre, solo arranca a contar. */
export function marcar(que) {
  const ahora = performance.now();
  if (que) tramos[que] = (tramos[que] ?? 0) + ahora - marca;
  marca = ahora;
}

function cerrarCuadro(ahora) {
  const pasaron = ahora - antes;
  const c = contexto();
  if (antes && c && pasaron < 5000 && !document.hidden) {
    minuto.cuadros++; minuto.suma += pasaron; minuto.peor = Math.max(minuto.peor, pasaron);
    if (pasaron >= TIRON) {
      minuto.tirones++;
      const contado = Object.values(tramos).reduce((s, n) => s + n, 0);
      const partes = Object.entries({ ...tramos, 'fuera del juego': pasaron - contado }).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${k} ${Math.round(n)}`);
      tirones.push({ ms: Math.round(pasaron), hora: new Date().toLocaleTimeString('es'), partes: partes.join(', '), c });
      if (tirones.length > PEORES) tirones.splice(tirones.reduce((m, t, i) => (t.ms < tirones[m].ms ? i : m), 0), 1); // se va el más leve
    }
  }
  tramos = {};
  antes = ahora;
  oirElSonido(ahora);
  if (ahora - minuto.desde > 60000) {
    if (minuto.cuadros) minutos.push({ ...minuto, hora: new Date().toLocaleTimeString('es'), c, mb: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576) });
    minutos = minutos.slice(-MINUTOS);
    minuto = nuevoMinuto();
  }
  if (ahora - escrito > CADA_CUANTO_ESCRIBE) {
    escrito = ahora;
    const nuevo = texto();
    try { if (nuevo) localStorage.setItem(CLAVE, nuevo); } catch { /* sin lugar: queda en memoria */ }
  }
}

/** El reloj del sonido tiene que andar a la par del nuestro: si se atrasa, hubo un corte. */
function oirElSonido(ahora) {
  if (sonido && ahora - sonido.en < 1000) return;
  const reloj = relojDelSonido();
  if (sonido && reloj !== null && ahora - sonido.en < 3000 && !document.hidden && (ahora - sonido.en) / 1000 - (reloj - sonido.reloj) > 0.06) minuto.cortes++;
  sonido = reloj === null ? null : { reloj, en: ahora };
}

const comoEstaba = (c) => (c ? `${c.torres} torres, ${c.muros} muros, ${c.guerreros} guerreros, ${c.enemigos} enemigos, vel x${c.velocidad}, zoom ${c.zoom}${c.primera ? ', primera persona' : ''}${c.paso ? `; justo: ${c.paso}` : ''}` : '');

export function texto() {
  const m = [...minutos, ...(minuto.cuadros ? [{ ...minuto, hora: 'ahora', c: contexto() }] : [])];
  if (!m.length) return '';
  return [
    `Última Brasa ${VERSION}. ${new Date().toLocaleString('es')}`,
    `Placa: ${placa}. Pantalla ${innerWidth}x${innerHeight} x${devicePixelRatio}. Núcleos ${navigator.hardwareConcurrency}. Memoria ${navigator.deviceMemory ?? '?'} GB.`,
    '', 'POR MINUTO (cuadro medio, peor, tirones, cortes de sonido, memoria)',
    ...m.map((x) => `${x.hora}: ${(x.suma / x.cuadros).toFixed(0)} ms, peor ${Math.round(x.peor)}, ${x.tirones} tirones, ${x.cortes} cortes${x.mb ? `, ${x.mb} MB` : ''}. ${comoEstaba(x.c)}`),
    '', 'LOS PEORES TIRONES (qué se llevó el tiempo, en ms)',
    ...[...tirones].sort((a, b) => b.ms - a.ms).map((t) => `${t.ms} ms a las ${t.hora}: ${t.partes}. ${comoEstaba(t.c)}`),
  ].join('\n');
}

/** Lo que se midió desde que se abrió el juego y, abajo, lo de la vez anterior. */
export function textoDiagnostico() {
  return [texto(), anterior].filter(Boolean).join('\n\n===== LA VEZ ANTERIOR =====\n');
}

/** `que()`: cómo está la partida ahora, o null si no se está jugando. */
export function medir(juego, que) {
  contexto = que;
  const gl = juego.renderer?.gl;
  try { placa = gl ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) : 'sin WebGL'; } catch { placa = '?'; }
  juego.events.on('prestep', () => { const ahora = performance.now(); cerrarCuadro(ahora); marca = ahora; });
  juego.events.on('prerender', () => marcar());
  juego.events.on('postrender', () => marcar('mandar a la placa'));
}
