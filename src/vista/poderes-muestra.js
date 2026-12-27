// Las muestras de la ventana de Poderes: cada uno se ve en acción, en chiquito, con los mismos dibujos del mapa.
import { PODERES } from '../datos.js';
import { CRIATURAS, pintarHeroe } from './criaturas.js';
import { Lapiz, LapizSeco } from './lapiz.js';
import { ESTADO_MAPA, PODER_MAPA } from './poderes-mapa.js';

export const MUESTRA = { ancho: 190, alto: 126 }; // en puntos de pantalla
const NITIDEZ = 2;
const ZOOM = 0.52;
const [ALCANCE, LARGO] = [105, 5.8]; // lo que entra en el cuadro: los que llegan más lejos se muestran más cortos
const DURANDO = 2.2; // segundos que se muestra lo que lo envuelve
const PAUSA = 0.6;
const seco = new LapizSeco();
const enRonda = (n, r, giro = 0.5) => Array.from({ length: n }, (_, i) => ({ x: Math.cos(giro + (i / n) * Math.PI * 2) * r, y: Math.sin(giro + (i / n) * Math.PI * 2) * r * 0.75 }));

/** Quién está en la escena: dónde el héroe, dónde pega y a quiénes tiene enfrente. */
function escenaDe(id) {
  const p = PODERES[id];
  if (p.largo) return { heroe: { x: -112, y: 12 }, malos: p.abanico ? [{ x: 40, y: -66 }, { x: 75, y: 14 }, { x: 40, y: 88 }] : [{ x: -20, y: 14 }, { x: 45, y: 10 }, { x: 105, y: 14 }] };
  if (p.lejos) return { heroe: { x: -112, y: 20 }, centro: { x: 45, y: 25 }, malos: enRonda(4, 50).map((m) => ({ x: m.x + 45, y: m.y + 25 })) };
  if (p.salto) return { heroe: { x: 95, y: 22 }, de: { x: -95, y: 22 }, malos: [{ x: 0, y: 26 }] };
  if (p.repara) return { heroe: { x: 0, y: 15 }, malos: [], obras: [{ x: -105, y: 38 }, { x: 105, y: 38 }, { x: 55, y: -45 }] };
  return { heroe: { x: 0, y: 16 }, malos: p.rama === 'vida' ? [] : enRonda(p.radio ? 5 : 3, p.radio ? 84 : 118, 0.2).map((m) => ({ x: m.x, y: m.y + 18 })) };
}

function obra(c, { x, y }) {
  for (const [color, dx, dy, w, h] of [['#1a1f26', -18, -32, 36, 46], ['#77818c', -16, -30, 32, 42], ['#a5afb8', -16, -30, 32, 6], ['#1a1f26', -6, -6, 12, 18]]) { c.fillStyle = color; c.fillRect(x + dx, y + dy, w, h); }
}

/** Dibuja la muestra de un poder tal como se ve a los `reloj` segundos. `heroe`: cómo va vestido el suyo. */
export function pintarMuestra(c, id, heroe, reloj) {
  const [p, ver, dura] = [PODERES[id], PODER_MAPA[id].ver, PODER_MAPA[id].dura];
  const queda = ESTADO_MAPA[id];
  const s = reloj % (dura + (queda ? DURANDO : 0) + PAUSA);
  const quien = escenaDe(id);
  const donde = quien.centro ?? quien.heroe;
  const datos = { angulo: 0, abanico: p.abanico, largo: Math.min(p.largo ?? 0, LARGO), de: quien.de, blancos: quien.obras ?? quien.malos };
  const lapiz = new Lapiz(c);
  const capa = (cual) => {
    const capas = { g: seco, luz: seco, bajo: seco, [cual]: lapiz };
    if (s < dura) ver({ ...capas, x: donde.x, y: donde.y, r: Math.min((p.radio ?? 0) * 40, ALCANCE) }, datos, s / dura);
    if (queda && s > dura * 0.7 && s < dura + DURANDO) queda(capas, quien.heroe.x, quien.heroe.y, reloj, Math.min(1, (s - dura * 0.7) * 4, (dura + DURANDO - s) * 3));
  };
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(NITIDEZ * ZOOM, 0, 0, NITIDEZ * ZOOM, c.canvas.width / 2, c.canvas.height / 2);
  capa('bajo');
  const f = Math.floor(reloj * 8) % 8;
  for (const o of quien.obras ?? []) obra(c, o);
  const gente = [...quien.malos.map((m) => [m, () => { c.scale(m.x > quien.heroe.x ? -1 : 1, 1); CRIATURAS.comun.pintar(c, f); }]), [quien.de && s < dura * 0.15 ? quien.de : quien.heroe, () => { if (id === 'velo' && s > dura * 0.5 && s < dura + DURANDO) c.globalAlpha = 0.4; pintarHeroe(c, heroe, 0, 'paso'); }]];
  for (const [{ x, y }, pintar] of gente.sort(([a], [b]) => a.y - b.y)) { c.save(); c.translate(x, y); pintar(); c.restore(); }
  capa('g');
  c.globalCompositeOperation = 'lighter';
  capa('luz');
  c.globalCompositeOperation = 'source-over';
}

export const lienzoMuestra = (id) => `<canvas data-muestra="${id}" width="${MUESTRA.ancho * NITIDEZ}" height="${MUESTRA.alto * NITIDEZ}" aria-hidden="true"></canvas>`;
