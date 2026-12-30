// Los poderes de dios que se quedan un rato en el mapa: cada zona de la partida tiene acá su dibujo, que nace y se va con ella.
import { crearHaz } from './luz-sol.js';
import { crearManantial } from './manantial.js';

const HACER = { sol: crearHaz, manantial: crearManantial };

export class ZonasDeDios {
  dibujos = new Map(); // zona -> su dibujo

  constructor(escena) { this.escena = escena; }

  avanzar({ zonas = [], tiempo }) {
    if (this.escena.renderer.type !== Phaser.WEBGL) return; // sin placa de video queda el círculo de mapa.js
    for (const [z, d] of this.dibujos) if (!zonas.includes(z)) { d.destruir(); this.dibujos.delete(z); }
    for (const z of zonas) {
      if (!HACER[z.que]) continue;
      if (!this.dibujos.has(z)) this.dibujos.set(z, HACER[z.que](this.escena, z));
      this.dibujos.get(z).avanzar(tiempo);
    }
  }
}
