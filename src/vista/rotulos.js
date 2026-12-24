/** Textos que flotan sobre el mapa y se van: "+3", "Nivel 4", lo que dio un hallazgo. Reutiliza los mismos objetos. */
export class Rotulos {
  constructor(escena) {
    this.escena = escena;
    this.libres = [];
    this.vivos = [];
  }

  decir(x, y, texto, { color = '#ffe2a1', dura = 1.5, tam = 15 } = {}) {
    const t = this.libres.pop() ?? this.escena.add.text(0, 0, '', {
      fontFamily: 'Bahnschrift, "Segoe UI", sans-serif', fontStyle: 'bold', stroke: '#0b0f0d', strokeThickness: 4, align: 'center',
    }).setOrigin(0.5).setDepth(8);
    t.setText(texto).setFontSize(tam).setColor(color).setPosition(x, y).setAlpha(1).setVisible(true);
    this.vivos.push({ t, y, dura, edad: 0 });
  }

  avanzar(segundos) {
    for (const r of this.vivos) {
      r.edad += segundos;
      const f = r.edad / r.dura;
      r.t.setY(r.y - 30 * f).setAlpha(Math.min(1, (1 - f) * 2.5));
    }
    for (const r of this.vivos) if (r.edad >= r.dura) this.libres.push(r.t.setVisible(false));
    this.vivos = this.vivos.filter((r) => r.edad < r.dura);
  }

  limpiar() {
    for (const r of this.vivos) this.libres.push(r.t.setVisible(false));
    this.vivos = [];
  }
}
