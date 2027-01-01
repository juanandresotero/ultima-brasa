import { CONSTRUCCIONES, MEJORAS } from '../datos.js';
import { bono } from './arbol.js';

/** Hasta dónde llega su zona, con lo que ya se mejoró. */
export const radioAura = (estado, { tipo, progreso }) => CONSTRUCCIONES[tipo].aura.radio + bono(estado, 'aura') + (progreso.mejoras.aura ?? 0) * MEJORAS.aura;

/** Efectos de zona de estandartes, talleres, faroles especiales y santuarios. Se recalcula cuando cambia el mapa. */
export function auras(estado) {
  if (estado.auras?.version !== estado.versionMapa) estado.auras = { version: estado.versionMapa, ...calcular(estado) };
  return estado.auras;
}

function calcular(estado) {
  const { construcciones } = estado;
  const fuentes = construcciones.filter((c) => CONSTRUCCIONES[c.tipo].aura && !c.obra).map((c) => {
    const { aura } = CONSTRUCCIONES[c.tipo];
    return { x: c.x, y: c.y, ...aura, radio: radioAura(estado, c) };
  });
  const refuerzos = new Map(); // id de quien dispara -> { danio, cadencia }. De cada clase vale la mejor: no se suman.
  for (const f of fuentes) {
    if (!f.danio && !f.cadencia) continue;
    for (const c of construcciones) {
      if (!CONSTRUCCIONES[c.tipo].cadencia || (c.x - f.x) ** 2 + (c.y - f.y) ** 2 > f.radio ** 2) continue;
      const b = refuerzos.get(c.id) ?? { danio: 0, cadencia: 0 };
      b.danio = Math.max(b.danio, f.danio ?? 0);
      b.cadencia = Math.max(b.cadencia, f.cadencia ?? 0);
      refuerzos.set(c.id, b);
    }
  }
  return { refuerzos, reparan: fuentes.filter((f) => f.repara), frenan: fuentes.filter((f) => f.frena) };
}

export const enZona = (f, punto) => (punto.x - f.x) ** 2 + (punto.y - f.y) ** 2 <= f.radio ** 2;
