// Los pantanos con los ojos del héroe: una mancha negra en el piso con un resplandor violeta, y brazos que salen y se vuelven a hundir.
// Se usan pocas piezas, siempre las mismas, que se van llevando a los charcos que el héroe tiene más cerca.
import { distancia } from '../reglas/estado.js';
import { seco } from '../reglas/pantanos.js';
import { ver } from './malla.js';

const [CHARCOS, BRAZOS, SE_VEN] = [10, 18, 16]; // cuántos charcos y brazos se muestran a la vez, y desde cuántas casillas
const [RESPLANDOR, PIEL] = [0x6a3bb0, 0x5d4a7c];

export class Pantanos3D {
  constructor(mundo, terreno) {
    this.terreno = terreno;
    this.charcos = Array.from({ length: CHARCOS }, () => ({
      luz: mundo.addDecal(0, 0, 0, 0, 1, 0, 1, 'luz').setLighting(false).setTint(RESPLANDOR).setVisible(false),
      negro: [0, 1].map(() => mundo.addDecal(0, 0, 0, 0, 1, 0, 1, 'sombra-3d').setLighting(false).setVisible(false)),
    }));
    this.brazos = Array.from({ length: BRAZOS }, () => ({
      brazo: mundo.addCylinder(0, 0, 0, 0.032, 1, null, null, 6).setTint(PIEL).setLighting(false).setVisible(false),
      mano: mundo.addSphere(0, 0, 0, 0.07, null, null, 6).setTint(PIEL).setLighting(false).setVisible(false),
    }));
  }

  mover(estado, h, reloj) {
    const cerca = (estado.pantanos ?? []).filter((m) => distancia(m, h) < SE_VEN && !seco(estado, m)).sort((a, b) => distancia(a, h) - distancia(b, h)).slice(0, CHARCOS);
    this.charcos.forEach(({ luz, negro }, i) => {
      const m = cerca[i];
      for (const pieza of [luz, ...negro]) ver(pieza, Boolean(m));
      if (!m) return;
      const piso = this.terreno.piso(m.x, m.y);
      luz.setPosition(m.x, piso + 0.04, m.y).setScale(m.r * 3, m.r * 3, 1).setAlpha(0.3 + Math.sin(reloj * 0.9 + m.x) * 0.05);
      negro.forEach((n, k) => n.setPosition(m.x, piso + 0.05 + k * 0.01, m.y).setScale(m.r * (2.7 - k * 0.5), m.r * (2.7 - k * 0.5), 1));
    });
    const manos = cerca.flatMap((m) => [1, 2].map((k) => ({ m, k })));
    this.brazos.forEach(({ brazo, mano }, i) => {
      const s = manos[i] && manos[i].m.x * 5.1 + manos[i].m.y * 2.3 + manos[i].k * 2.4;
      const sale = manos[i] ? 0.5 + 0.5 * Math.sin(reloj * 0.7 + s) : 0; // de 0 (hundida) a 1 (afuera del todo)
      ver(brazo, sale > 0.08);
      ver(mano, sale > 0.08);
      if (sale <= 0.08) return;
      const { m } = manos[i];
      const [x, z] = [m.x + Math.cos(s * 1.9) * m.r * 0.6, m.y + Math.sin(s * 1.3) * m.r * 0.55];
      const [largo, ladea, base] = [0.15 + sale * 0.65, Math.sin(reloj * 1.6 + s) * 0.22 * sale, this.terreno.piso(x, z)];
      brazo.setPosition(x - Math.sin(ladea) * largo / 2, base + Math.cos(ladea) * largo / 2, z).setScale(1, largo, 1).setRotation(0, 0, ladea);
      mano.setPosition(x - Math.sin(ladea) * largo, base + Math.cos(ladea) * largo, z);
    });
  }
}
