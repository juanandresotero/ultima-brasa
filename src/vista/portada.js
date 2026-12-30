// La escena viva de la portada: un fuerte encendido bajo un sol apagado, y algo mirando.
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2;

export class Portada {
  constructor(lienzo) {
    this.lienzo = lienzo;
    this.ctx = lienzo.getContext('2d');
    this.mouse = { x: -999, y: -999 };
    this.animo = 'expansion'; // cambia al pasar por cada modo
    this.fuerza = 1;
    this.acecho = 0.5;
    addEventListener('resize', () => this.activa && this.medir());
    addEventListener('pointermove', (e) => { this.mouse = { x: e.clientX, y: e.clientY }; });
  }

  /** Devuelve dónde quedó la brasa, en la pantalla. */
  mostrar() {
    if (this.activa) return this.fuego;
    this.activa = true;
    this.tapo ??= document.getElementById('tutorial');
    this.medir();
    this.antes = performance.now();
    const cuadro = (ahora) => {
      if (!this.activa) return;
      if (this.tapo.hidden) this.dibujar(ahora / 1000, Math.min(0.1, (ahora - this.antes) / 1000)); // con el tutorial encima no se ve: que no gaste
      this.antes = ahora;
      requestAnimationFrame(cuadro);
    };
    requestAnimationFrame(cuadro);
    return this.fuego;
  }

  ocultar() {
    this.activa = false;
  }

  medir() {
    const escala = Math.min(devicePixelRatio || 1, 1.5);
    this.W = innerWidth;
    this.H = innerHeight;
    this.lienzo.width = this.W * escala;
    this.lienzo.height = this.H * escala;
    this.ctx.setTransform(escala, 0, 0, escala, 0, 0);
    this.fuego = { x: this.W * 0.69, y: this.H * 0.45 };
    this.u = Math.min(this.W / 1500, this.H / 850); // tamaño del fuerte
    this.fondo = this.pintarFondo(escala);
    let s = 7;
    const n = () => ((s = Math.imul(s, 48271) & 0x7fffffff) / 0x7fffffff);
    // Los ojos evitan el centro del fuerte y se amontonan abajo.
    this.ojos = Array.from({ length: 95 }, () => {
      const cerca = n();
      return { x: n() * this.W, y: this.H * (0.7 + cerca * 0.28), t: 1.4 + cerca * 4.2, fase: n() * TAU, ritmo: 0.2 + n() * 0.5, orden: n(), rojo: n() < 0.25, susto: 0 };
    }).filter((o) => Math.hypot(o.x - this.fuego.x, (o.y - this.H * 0.68) * 2.2) > 190 * this.u);
    this.chispas = Array.from({ length: 46 }, () => ({ vida: n(), x: (n() - 0.5) * 60, v: 0.12 + n() * 0.2, d: (n() - 0.5) * 130, r: 0.8 + n() * 1.6 }));
  }

  pintarFondo(escala) {
    const { W, H, u, fuego } = this;
    const lienzo = document.createElement('canvas');
    lienzo.width = W * escala;
    lienzo.height = H * escala;
    const c = lienzo.getContext('2d');
    c.scale(escala, escala);
    let s = 21;
    const n = () => ((s = Math.imul(s, 48271) & 0x7fffffff) / 0x7fffffff);
    const cielo = c.createLinearGradient(0, 0, 0, H * 0.8);
    cielo.addColorStop(0, '#04060b');
    cielo.addColorStop(0.55, '#0c1420');
    cielo.addColorStop(1, '#23232b');
    c.fillStyle = cielo;
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(190,205,225,${n() * 0.35})`;
      c.fillRect(n() * W, n() * H * 0.5, 1.2, 1.2);
    }
    // El sol muerto: un disco negro con un borde que apenas quema y grietas frías.
    const sol = { x: fuego.x + 55 * u, y: H * 0.33, r: 235 * u };
    const halo = c.createRadialGradient(sol.x, sol.y, sol.r * 0.94, sol.x, sol.y, sol.r * 1.5);
    halo.addColorStop(0, 'rgba(214,122,70,0.42)');
    halo.addColorStop(0.12, 'rgba(150,80,60,0.2)');
    halo.addColorStop(1, 'rgba(120,70,70,0)');
    c.fillStyle = halo;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#05060a';
    c.beginPath(); c.arc(sol.x, sol.y, sol.r, 0, TAU); c.fill();
    c.save();
    c.clip();
    for (let i = 0; i < 9; i++) {
      let [x, y, a] = [sol.x + (n() - 0.5) * sol.r * 1.7, sol.y + (n() - 0.5) * sol.r * 1.7, n() * TAU];
      c.strokeStyle = `rgba(170,84,52,${0.1 + n() * 0.22})`;
      c.lineWidth = 0.8 + n() * 1.4;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 8; k++) { a += (n() - 0.5) * 1.5; x += Math.cos(a) * 20 * u; y += Math.sin(a) * 20 * u; c.lineTo(x, y); }
      c.stroke();
    }
    c.restore();
    c.strokeStyle = 'rgba(238,152,92,0.55)';
    c.lineWidth = 1.4;
    c.beginPath(); c.arc(sol.x, sol.y, sol.r, 0, TAU); c.stroke();

    const sierra = (base, alto, paso, color) => {
      c.fillStyle = color;
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + paso; x += paso) c.lineTo(x, base - n() * alto - Math.sin(x * 0.0041 + base) * alto * 0.5);
      c.lineTo(W, H); c.fill();
    };
    sierra(H * 0.6, H * 0.12, 46, '#161a24');
    sierra(H * 0.67, H * 0.09, 32, '#10141c');
    this.pintarFuerte(c);
    // Bosque de adelante.
    for (const [base, cuantos, alto, color] of [[H * 0.8, 70, 90, '#080b10'], [H * 0.93, 46, 150, '#05070a']]) {
      c.fillStyle = color;
      c.fillRect(0, base, W, H - base);
      for (let i = 0; i < cuantos; i++) {
        const x = n() * W;
        if (base < H * 0.9 && Math.abs(x - fuego.x) < 210 * u) continue;
        const h = alto * u * (0.6 + n() * 0.8);
        const a = h * 0.17;
        c.beginPath();
        c.moveTo(x, base - h);
        for (let k = 1; k <= 4; k++) { c.lineTo(x + a * k * 0.55, base - h + (h * k) / 4.2); c.lineTo(x + a * k * 0.3, base - h + (h * k) / 4.2 - 3); }
        for (let k = 4; k >= 1; k--) { c.lineTo(x - a * k * 0.3, base - h + (h * k) / 4.2 - 3); c.lineTo(x - a * k * 0.55, base - h + (h * k) / 4.2); }
        c.fill();
        c.fillRect(x - 2, base - 12, 4, 14);
      }
    }
    return lienzo;
  }

  pintarFuerte(c) {
    const { H, u, fuego: { x, y } } = this;
    const suelo = H * 0.7;
    c.fillStyle = '#0b0e13';
    c.beginPath();
    c.moveTo(x - 520 * u, H * 0.84);
    c.bezierCurveTo(x - 300 * u, H * 0.8, x - 230 * u, suelo, x - 90 * u, suelo - 12 * u);
    c.lineTo(x + 110 * u, suelo - 12 * u);
    c.bezierCurveTo(x + 250 * u, suelo, x + 330 * u, H * 0.8, x + 560 * u, H * 0.84);
    c.fill();
    const torre = (dx, ancho, alto, ventanas) => {
      const [bx, by] = [x + dx * u, suelo + 6 * u];
      const [a, h] = [ancho * u, alto * u];
      c.fillStyle = '#0d1118';
      c.fillRect(bx - a / 2, by - h, a, h);
      c.fillRect(bx - a * 0.64, by - h - 10 * u, a * 1.28, 13 * u);
      for (let k = -1; k <= 1; k++) c.fillRect(bx + k * a * 0.47 - a * 0.13, by - h - 19 * u, a * 0.26, 11 * u);
      // Borde encendido del lado del fuego.
      c.fillStyle = 'rgba(255,157,60,0.32)';
      c.fillRect(dx < 0 ? bx + a / 2 - 2 * u : bx - a / 2, by - h, 2 * u, h);
      c.fillStyle = '#ffb658';
      for (const [vx, vy] of ventanas) c.fillRect(bx + vx * u - 3 * u, by - h + vy * u, 6 * u, 11 * u);
    };
    c.fillStyle = '#0c1016';
    c.fillRect(x - 215 * u, suelo - 46 * u, 430 * u, 60 * u);
    for (let k = -8; k <= 8; k++) c.fillRect(x + k * 25 * u - 8 * u, suelo - 57 * u, 15 * u, 13 * u);
    torre(-205, 46, 108, [[0, 24]]);
    torre(205, 46, 100, [[0, 22]]);
    torre(-108, 38, 145, [[0, 26], [0, 58]]);
    torre(116, 42, 158, [[0, 24], [-6, 66]]);
    // Torre central: sostiene la brasa.
    const base = suelo + 6 * u;
    c.fillStyle = '#0a0d13';
    c.beginPath();
    c.moveTo(x - 46 * u, base); c.lineTo(x - 25 * u, y + 40 * u); c.lineTo(x - 44 * u, y + 18 * u); c.lineTo(x - 37 * u, y - 4 * u);
    c.lineTo(x - 26 * u, y + 24 * u); c.lineTo(x + 26 * u, y + 24 * u); c.lineTo(x + 37 * u, y - 4 * u); c.lineTo(x + 44 * u, y + 18 * u);
    c.lineTo(x + 25 * u, y + 40 * u); c.lineTo(x + 46 * u, base);
    c.fill();
    c.fillStyle = '#ffb658';
    c.fillRect(x - 3 * u, y + 66 * u, 6 * u, 13 * u);
    c.fillStyle = '#ff9d3c';
    c.beginPath(); c.arc(x, base - 6 * u, 13 * u, Math.PI, 0); c.fill();
    c.fillRect(x - 13 * u, base - 6 * u, 26 * u, 14 * u);
  }

  dibujar(t, dt) {
    const { ctx: c, W, H, u, fuego, mouse } = this;
    if (quieto.matches) t = 2;
    const oleadas = this.animo === 'oleadas';
    this.fuerza += ((oleadas ? 0.72 : 1.18) - this.fuerza) * Math.min(1, dt * 3);
    this.acecho += ((oleadas ? 1 : 0.42) - this.acecho) * Math.min(1, dt * 2);
    c.globalCompositeOperation = 'source-over';
    c.drawImage(this.fondo, 0, 0, W, H);

    const pulso = 1 + Math.sin(t * 2.3) * 0.035 + Math.sin(t * 7.1) * 0.015;
    c.globalCompositeOperation = 'lighter';
    const luz = (x, y, r, a, color = '255,150,62') => {
      if (r <= 0) return; // el primer cuadro puede venir con el reloj atrasado
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${color},${a})`);
      g.addColorStop(0.3, `rgba(${color},${a * 0.36})`);
      g.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    luz(fuego.x, fuego.y, 560 * u * this.fuerza * pulso, 0.42);
    luz(fuego.x, fuego.y, 130 * u * pulso, 0.75, '255,196,110');
    luz(mouse.x, mouse.y, 170, 0.2);
    for (const p of this.chispas) {
      p.vida = (p.vida + dt * p.v) % 1;
      c.fillStyle = `rgba(255,190,100,${Math.sin(p.vida * Math.PI) * 0.9})`;
      c.beginPath();
      c.arc(fuego.x + (p.x + p.d * p.vida + Math.sin(p.vida * 9 + p.d) * 14) * u, fuego.y - p.vida * 330 * u, p.r, 0, TAU);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';

    // La brasa: hexágonos que giran uno contra otro.
    for (const [r, color, giro] of [[27, '#8a2f14', 0.25], [22, '#e0691f', -0.35], [16, '#ff9d3c', 0.5], [9, '#ffe9bd', -0.8]]) {
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i < 6; i++) c.lineTo(fuego.x + Math.cos(i * TAU / 6 + t * giro) * r * u * pulso, fuego.y + Math.sin(i * TAU / 6 + t * giro) * r * u * pulso);
      c.fill();
    }

    for (const o of this.ojos) {
      // Le escapan a la luz del mouse: se cierran cuando la acercás.
      const cerca = Math.hypot(mouse.x - o.x, mouse.y - o.y) < 150;
      o.susto += ((cerca ? 1 : 0) - o.susto) * Math.min(1, dt * (cerca ? 9 : 0.7));
      const abre = Math.min(1, Math.max(0, Math.sin(t * o.ritmo + o.fase) * 2.5 + 1.2)) * (1 - o.susto) * (o.orden < this.acecho ? 1 : 0);
      if (abre < 0.04) continue;
      const color = o.rojo || oleadas ? '255,84,58' : '255,196,92';
      for (const l of [-1, 1]) {
        c.fillStyle = `rgba(${color},${0.13 * abre})`;
        c.beginPath(); c.arc(o.x + l * o.t * 1.8, o.y, o.t * 2.6, 0, TAU); c.fill();
        c.fillStyle = `rgba(${color},0.95)`;
        c.beginPath(); c.ellipse(o.x + l * o.t * 1.8, o.y, o.t, o.t * 0.8 * abre, l * 0.25, 0, TAU); c.fill();
      }
    }
    // Sombra del lado del texto, para que se lea siempre.
    const lado = c.createLinearGradient(0, 0, W * 0.55, 0);
    lado.addColorStop(0, 'rgba(4,6,11,0.88)');
    lado.addColorStop(0.55, 'rgba(4,6,11,0.55)');
    lado.addColorStop(1, 'rgba(4,6,11,0)');
    c.fillStyle = lado;
    c.fillRect(0, 0, W * 0.55, H);
  }
}
