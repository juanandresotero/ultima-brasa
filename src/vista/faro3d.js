// El lugar donde se arma el Faro, con los ojos del héroe: el basamento y el aparato con las tres piezas, flotando y temblando.
// Se usa igual que Portal3D, que es lo que hay en ese lugar en el episodio 1.
import { Malla } from './malla.js';

const [PIEDRA, CREMA, CARBON, BRONCE] = ['#8a8496', '#d8ccb0', '#2c2a34', '#c08a3e'];
const DORADO = 0xffd27a;
const ALTO = 1.75; // a qué altura flota el aparato

export class Faro3D {
  constructor(mundo) {
    const base = new Malla().tronco(0, 0, 0, 1.25, 1.15, 0.3, PIEDRA, 16).tronco(0, 0.3, 0, 0.95, 0.86, 0.6, CREMA, 16).tronco(0, 0.9, 0, 0.55, 0.55, 0.05, CARBON, 14);
    for (const [x, z, giro] of [[-1.5, 0.5, 0.3], [1.45, 0.75, 0.38], [0.9, -1.4, 0.26]]) base.caja(x, 0, z, giro * 1.5, giro, giro, CREMA);
    const aparato = new Malla().aro(0, 0, 0, 0.42, 0.09, BRONCE, 18, 'x').aro(0, -0.44, 0, 0.24, 0.08, BRONCE);
    const vidrio = new Malla().cristal(0, -0.26, 0, 0.2, 0.52, '#8fdcff');
    this.caja = mundo.addContainer(0, 0, 0);
    this.aparato = mundo.addContainer(0, ALTO, 0);
    this.aparato.add([mundo.addMesh(0, 0, 0, aparato.crear(mundo, 'faro-aparato'), 'materia-3d'), mundo.addMesh(0, 0, 0, vidrio.crear(mundo, 'faro-vidrio', { apaga: 0 })).setLighting(false)]);
    this.brillo = mundo.addBillboard(0, ALTO, 0, 'luz').setOrigin(0.5, 0.5).setSize(3, 3).setTint(DORADO).setLighting(false).setBlendMode('ADD');
    this.caja.add([mundo.addMesh(0, 0, 0, base.crear(mundo, 'faro-base', { apoya: true }), 'materia-3d'), this.aparato, this.brillo]);
    this.luz = mundo.addLight(0, ALTO, 0, 9, DORADO, 0);
    this.caja.setVisible(false);
  }

  avanzar(lugar, frente, reloj) {
    if (Boolean(lugar) !== this.caja.visible) {
      this.caja.setVisible(Boolean(lugar));
      this.luz.setIntensity(lugar ? 2 : 0);
      if (lugar) { this.caja.setPosition(lugar.x, 0, lugar.y); this.luz.setPosition(lugar.x, ALTO, lugar.y); }
    }
    if (!lugar) return;
    this.aparato.setPosition(Math.sin(reloj * 31) * 0.012, ALTO + Math.sin(reloj * 1.8) * 0.08, 0).setRotation(0, reloj * 0.8, 0);
    this.brillo.setAlpha(0.35 + Math.sin(reloj * 2.4) * 0.12);
  }
}
