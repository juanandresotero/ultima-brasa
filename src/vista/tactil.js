// Controles para pantallas táctiles: palanca para caminar, botones de acción y dos dedos para acercar.
// Quién es táctil lo decide index.html antes de dibujar nada, con la clase `tactil`.
const $ = (id) => document.getElementById(id);
export const TACTIL = document.documentElement.classList.contains('tactil');
const RADIO = 52; // cuánto se corre la palanca, en pixeles
const MUERTA = 0.22; // corrimiento mínimo para empezar a caminar

export class Tactil {
  /** `alActuar(que, apretado)`: 'atacar', 'cubrir' o 'saltar'. */
  constructor(alActuar) {
    this.rumbo = [0, 0]; // [derecha, abajo]
    if (!TACTIL) return;
    const base = $('palanca');
    const mover = (e) => {
      const r = base.getBoundingClientRect();
      const [x, y] = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2];
      const largo = Math.hypot(x, y);
      const corre = Math.min(largo, RADIO) / (largo || 1);
      base.firstElementChild.style.transform = `translate(${x * corre}px, ${y * corre}px)`;
      this.rumbo = largo < RADIO * MUERTA ? [0, 0] : [+(x / largo).toFixed(2), +(y / largo).toFixed(2)];
    };
    const soltar = () => {
      this.rumbo = [0, 0];
      base.firstElementChild.style.transform = '';
    };
    base.addEventListener('pointerdown', (e) => { base.setPointerCapture(e.pointerId); mover(e); });
    base.addEventListener('pointermove', (e) => { if (base.hasPointerCapture(e.pointerId)) mover(e); });
    for (const fin of ['pointerup', 'pointercancel']) base.addEventListener(fin, soltar);
    for (const b of $('t-botones').children) {
      b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); alActuar(b.dataset.accion, true); });
      for (const fin of ['pointerup', 'pointercancel']) b.addEventListener(fin, () => alActuar(b.dataset.accion, false));
    }
  }
}
