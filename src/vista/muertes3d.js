// Cómo muere cada bicho y cómo cae cada construcción con los ojos del héroe. Se usa el mismo cuerpo que ya estaba parado ahí, que por eso no desaparece de golpe.
import { ENEMIGOS } from '../datos.js';

const { sin, cos, PI, min, max, abs } = Math;
const tramo = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
const frena = (t) => 1 - (1 - t) ** 3;

// Cada manera recibe el cuerpo `b` y el momento `t` (0 a 1). `b.en`: dónde estaba; `b.lejos`: cuánto hay de ahí al piso (los que vuelan).
const MANERAS = {
  cae(b, t) { const c = tramo(t, 0, 0.4) ** 2; b.caja.setRotation(0, -b.giro, c * PI * 0.48); b.y(-b.lejos * c - tramo(t, 0.6, 1) * 0.7); },
  rueda(b, t) { const c = frena(tramo(t, 0, 0.7)); b.anda(c * 1.6); b.caja.setRotation(0, -b.giro, -c * PI * 2 - 0.3 * c); b.y(abs(sin(c * 7)) * 0.35 * (1 - c) - tramo(t, 0.7, 1) * 0.7); },
  pedazos(b, t) { const q = frena(t); b.partes.forEach(({ malla }, i) => { const a = i * 2.4 + b.giro; const [x, y, z] = b.antes[i]; malla.setPosition(x + cos(a) * q * 1.5, max(0.06 - b.lejos, y + 2.4 * t - 5 * t * t), z + sin(a) * q * 1.5).setRotation(t * 9 + i, i, t * 7); }); b.tronco.setRotation(0, 0, tramo(t, 0, 0.5) * 1.3).setPosition(0, -(tramo(t, 0, 0.45) ** 2) * (0.35 + b.lejos), 0); if (t > 0.75) b.y(-tramo(t, 0.75, 1) * 0.5); },
  derrite(b, t) { const c = frena(tramo(t, 0, 0.85)); b.caja.setScale(1 + c * 0.8, max(0.02, 1 - c), 1 + c * 0.8); b.y(-b.lejos * c); },
  ceniza(b, t) { const c = t * t; b.caja.setScale(1 - c, 1 - c * 0.6, 1 - c); b.anda(-c * 1.2); b.y(c * 0.5); },
  sube(b, t) { const c = frena(t); b.caja.setScale(max(0.02, 1 - c), 1 + c * 0.9, max(0.02, 1 - c)); b.y(t * 1.6); },
  revienta(b, t) { const k = t < 0.5 ? 1 + t * 1.1 + sin(t * 90) * 0.05 : max(0.01, 0.2 * (1 - t)); b.caja.setScale(k, k, k); },
  hunde(b, t) { b.y(-tramo(t, 0.1, 0.9) * (b.alto + 0.3)); b.caja.setRotation(0, -b.giro + t * 1.5, sin(t * 40) * 0.05); },
  piedra(b, t) { if (t < 0.35) { b.pintar(0x8a8f96); return b.y(-b.lejos * tramo(t, 0.1, 0.35) ** 2); } MANERAS.pedazos(b, tramo(t, 0.35, 1)); },
  luz(b, t) { b.pintar(t < 0.4 ? 0xb8a8c8 : 0xffe9bd); const c = tramo(t, 0.4, 1); b.caja.setScale(1 - c * 0.95, 1 + c * 0.5 - tramo(c, 0.7, 1), 1 - c * 0.95); b.caja.setRotation(0, -b.giro + c * c * 9, 0); b.y(c * c * 2.2); },
};
// que -> [segundos, manera, qué salta de él, color de la onda si es de los grandes]
const DE = {
  comun: [1, 'cae', 'sombra'], rapido: [0.9, 'rueda', 'sombra'], blindado: [1.1, 'pedazos', 'claro'], explosivo: [0.6, 'revienta', 'fuego'], corredor: [0.8, 'ceniza', 'sombra'], escupidor: [1.1, 'derrite', 'verde'], espinoso: [1, 'pedazos', 'sombra'], chispero: [0.9, 'cae', 'hielo'], cria: [0.9, 'ceniza', 'fuego'],
  murcielago: [0.8, 'cae', 'sombra'], avispon: [0.9, 'pedazos', 'verde'], gargola: [1.2, 'piedra', 'sombra'], espectro: [1, 'sube', 'hielo'], guiverno: [1.6, 'cae', 'fuego', 0xff9d3c],
  jefe: [1.9, 'pedazos', 'fuego', 0xff6a4a],
  lenador: [2.4, 'luz', 'claro', 0xffb04a], campanera: [2.6, 'luz', 'claro', 0xffe07a], farolero: [2.6, 'luz', 'fuego', 0xc58bff], yunque: [2, 'derrite', 'fuego', 0xffa03a], honda: [2, 'pedazos', 'claro', 0xffa03a], primero: [3, 'sube', 'claro', 0xfff0a0], dueno: [3, 'sube', 'hielo', 0x8fb4ff],
  sereno: [1.8, 'luz', 'claro', 0xffe7a0], trampero: [1.6, 'hunde', 'verde', 0xb8bcc0], carbonero: [1.9, 'derrite', 'fuego', 0xff7a2a], picapedrero: [2, 'piedra', 'sombra', 0xb8bcc0], planidera: [2, 'derrite', 'hielo', 0x9fd8ff], domador: [1.8, 'ceniza', 'sombra', 0xdb4230], verdugo: [1.8, 'cae', 'sangre', 0xb3214a], sepulturero: [2, 'hunde', 'sombra', 0x41d2bf], guardiaSol: [2, 'luz', 'fuego', 0xffd27a],
};

/** El que acaba de morir: sale de la lista de los vivos y hace su caída. `o`: la vista con los ojos del héroe. */
export function morir3D(o, e, polvos) {
  const [dura, manera, polvo, onda] = DE[e.que] ?? [0.9, 'cae', 'sombra'];
  const aire = ENEMIGOS[e.que]?.vuela ? o.enElAire() : 0.6;
  polvos[polvo].explode(onda ? 70 : 14, e.x, aire, e.y);
  if (onda) { o.onda(e.x, e.y, 3, onda, dura * 0.4); o.sacude = max(o.sacude, 0.9); }
  let cual = null;
  let cerca = 1.2;
  for (const [id, b] of o.bichos) if (b.que === e.que) { const d = Math.hypot(b.x - e.x, b.z - e.y); if (d < cerca) [cual, cerca] = [id, d]; }
  if (cual === null) return;
  const b = o.bichos.get(cual);
  o.bichos.delete(cual);
  b.vida?.destroy();
  b.vida = null;
  const { x, y, z } = b.caja;
  const piso = o.terreno.piso(b.x, b.z);
  let tinte = null;
  const cuerpo = {
    caja: b.caja, tronco: b.tronco, partes: b.partes, giro: b.giro, lejos: max(0, y - piso), alto: b.receta.alto ?? 1.2, antes: b.partes.map(({ malla }) => [malla.x, malla.y, malla.z]),
    y: (sube) => { b.caja.y = y + sube; }, anda: (d) => { b.caja.x = x + cos(b.giro) * d; b.caja.z = z + sin(b.giro) * d; },
    pintar: (c) => { if (c !== tinte) { tinte = c; for (const m of b.pieles) m.setTint(c); } },
  };
  let remate = Boolean(onda);
  o.efecto(dura, [{ destroy: b.destruir }], (t) => {
    MANERAS[manera](cuerpo, t);
    if (remate && t > 0.45) { remate = false; polvos[polvo].explode(90, b.x, piso + 1, b.z); o.onda(b.x, b.z, 5, onda, 0.8); }
  });
}

const ARDEN = new Set(['canon', 'mortero', 'trabuco', 'cohetes', 'minera', 'brasero', 'brea', 'taller', 'hoguera']);
const DE_VIDRIO = new Set(['hielo', 'espejo', 'prisma', 'alambique', 'santuario', 'farolHelado']);
const VUELCAN = new Set(['flechas', 'arcoLargo', 'arpon', 'boleadoras', 'cuervos', 'guillotina', 'molinete', 'tesla', 'estandarte', 'muroHierro', 'farol', 'farolBlindado', 'farolVigia', 'farolSanador', 'farolHelado', 'farolGuerra']);

/** Una construcción que cae: vuelca o se hunde en su propio cascajo, y el arma salta por su lado. */
export function derrumbar3D(o, e, polvos) {
  (ARDEN.has(e.que) ? polvos.fuego : DE_VIDRIO.has(e.que) ? polvos.hielo : polvos.claro).explode(ARDEN.has(e.que) ? 40 : 22, e.x, 0.7, e.y);
  if (ARDEN.has(e.que)) o.onda(e.x, e.y, 2.5, 0xff9d3c);
  const id = `c${e.id}`;
  const p = o.piezas.get(id);
  if (!p) return;
  o.piezas.delete(id);
  if (p.luz) o.mundo.removeLight(p.luz);
  const piso = o.terreno.piso(e.x, e.y);
  const color = ARDEN.has(e.que) ? 0x2a211d : DE_VIDRIO.has(e.que) ? 0x9fe4ff : VUELCAN.has(e.que) ? 0x8a5a30 : 0x7d8683;
  const cascotes = Array.from({ length: 7 }, (_, i) => { const m = 0.1 + ((i * 37) % 10) / 70; return o.mundo.addBox(e.x, piso, e.y, m * 1.4, m, m).setTint(color); });
  const giros = p.mallas.map((m) => [m.y, m.rotationY]);
  const lado = (e.x + e.y) % 2 ? 1 : -1;
  o.efecto(1.5, [...p.mallas, ...cascotes], (t) => {
    const c = tramo(t, 0, 0.5) ** 2;
    p.mallas.forEach((m, i) => {
      const [y, giro] = giros[i];
      if (m === p.gira) return m.setPosition(e.x + lado * frena(t) * 0.9, max(piso + 0.1, y + 2 * t - 5 * t * t), e.y + frena(t) * 0.5).setRotation(t * 7, giro + t * 4, t * 5);
      if (VUELCAN.has(e.que)) m.setRotation(0, giro, lado * c * 1.5); else m.setRotation(sin(t * 50) * 0.04 * (1 - t), giro, lado * c * 0.16);
      m.y = y - (VUELCAN.has(e.que) ? tramo(t, 0.65, 1) * 0.6 : c * 1.2 + tramo(t, 0.6, 1) * 1.2);
    });
    cascotes.forEach((m, i) => { const a = i * 0.9; const q = frena(min(1, t * 1.6)); m.setPosition(e.x + cos(a) * q * (0.4 + (i % 3) * 0.25), max(piso + 0.05, piso + 0.6 + 2.6 * t - 7 * t * t) - tramo(t, 0.8, 1) * 0.25, e.y + sin(a) * q * (0.4 + (i % 3) * 0.25)).setRotation(t * 6 * (t < 0.6), i, 0); });
  });
}
