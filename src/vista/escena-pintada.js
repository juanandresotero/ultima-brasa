// Lo que comparten las escenas de la historia hechas con dibujos pintados: varios cuadros que calzan justo entre sí, que la placa
// de video dobla y funde por partes, y encima lo que vuela (recortes, chispas, humo, ojos), en un lienzo común.
const { sin, cos, min, max } = Math;
export const tramo = (v, a, b) => { const k = min(1, max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const pico = (v, a, sube, baja) => tramo(v, a - sube, a) * (1 - tramo(v, a, a + baja));

const CUADROS = ['uno', 'dos', 'tres', 'cuatro'];
/** Lo que tienen a mano todos los fragmentos: `leer` un cuadro, y manchas suaves para mover solo una parte. */
const comun = ([ancho, alto]) => `
precision highp float;
varying vec2 v; uniform sampler2D ${CUADROS.join(', ')}; uniform vec4 vista; uniform float t;
vec4 leer(sampler2D s, vec2 p) { return texture2D(s, clamp(p / vec2(${ancho}., ${alto}.), 0., 1.)); }
float zona(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; float k = dot(d, d); return exp(-k * k); }
float caja(vec2 p, vec2 a, vec2 b, float s) { vec2 k = smoothstep(a - s, a + s, p) * (1. - smoothstep(b - s, b + s, p)); return k.x * k.y; }
vec2 gira(vec2 p, vec2 eje, float a) { p -= eje; return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)) - p; }
float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(azar(i), azar(i + vec2(1., 0.)), f.x), mix(azar(i + vec2(0., 1.)), azar(i + 1.), f.x), f.y); }
`;

/** Prepara la placa de video sin frenar la página: si el navegador sabe armar el programa de fondo, espera a que termine. */
async function placa(fotos, fragmento) {
  const lienzo = document.createElement('canvas');
  const gl = lienzo.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;
  const p = gl.createProgram();
  for (const [tipo, texto] of [[gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, fragmento]]) {
    const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p);
  const deFondo = gl.getExtension('KHR_parallel_shader_compile');
  while (deFondo && !gl.isContextLost() && !gl.getProgramParameter(p, deFondo.COMPLETION_STATUS_KHR)) await new Promise((listo) => setTimeout(listo, 40));
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  fotos.forEach((f, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f);
    gl.uniform1i(gl.getUniformLocation(p, CUADROS[i]), i);
  });
  const donde = new Map();
  const dar = (n, ...x) => { if (!donde.has(n)) donde.set(n, gl.getUniformLocation(p, n)); gl[`uniform${x.length}f`](donde.get(n), ...x); };
  return { lienzo, gl, dar };
}

const apagar = (p) => p?.gl.getExtension('WEBGL_lose_context')?.loseContext();
const bajar = (n) => { const f = new Image(); f.src = new URL(`../arte/${n}.webp`, import.meta.url); return f.decode().then(() => f); };

/**
 * Una escena pintada. `cuadro`: [ancho, alto] en que se mide todo; `fotos`: hasta cuatro dibujos de `src/arte`; `piezas`: el de los recortes;
 * `camara(t, bajito)`: { y, cerca, dx, dy } de lo que se mira (`bajito`: el cuadro apaisado del celular, donde no entra todo el alto); `mover(dar, t)`: le pasa los números al fragmento; `encima(c, t, piezas)`: lo que vuela.
 * Devuelve { preparar, pintar }: `preparar` los baja y los deja listos por adelantado, y `pintar` devuelve false si no se puede ver (y va la escena de antes).
 */
export function pintada({ cuadro, fotos, piezas, fragmento, camara, mover, encima }) {
  const [ANCHO, ALTO] = cuadro;
  let pedido = 0; // para no quedarse con lo que termina de bajar después de soltarla
  let todo; // sin pedir; 'bajando'; null si no se puede; o { lienzo, gl, dar, piezas }
  const preparar = () => {
    if (todo !== undefined) return;
    todo = 'bajando';
    const este = ++pedido;
    Promise.all([...fotos, ...(piezas ? [piezas] : [])].map(bajar)).then(async (f) => { const p = await placa(f.slice(0, fotos.length), comun(cuadro) + fragmento); if (este === pedido) todo = p && { ...p, piezas: f[fotos.length] }; else apagar(p); }).catch(() => { if (este === pedido) todo = null; });
  };
  /** Devuelve la placa de video: el navegador aguanta pocas a la vez. La próxima vez que se pinte, se prepara de nuevo. */
  const soltar = () => { pedido++; if (todo?.gl) apagar(todo); todo = undefined; };
  /** 'bajando', 'lista', o 'no' si no se va a poder ver. */
  const estado = () => (todo === undefined || todo === 'bajando' ? 'bajando' : todo && !todo.gl.isContextLost() ? 'lista' : 'no');
  const pintar = (c, t, s) => {
    preparar();
    if (!todo || todo.gl?.isContextLost()) return false;
    const alto = s.abajo - s.arriba, ancho = s.ancho * 2;
    c.fillStyle = '#05050b'; c.fillRect(-s.ancho, s.arriba, ancho, alto);
    if (todo === 'bajando') return true;

    // Lo que se ve: el cuadro entero de ancho, a la altura que pide la escena.
    const { y, cerca = 1.02, dx = 0, dy = 0 } = camara(t, alto < ancho * 0.45);
    const u = max(ancho / ANCHO, alto / ALTO) * cerca;
    const [w, h] = [ancho / u, alto / u];
    const x0 = min(ANCHO - w, max(0, ANCHO / 2 - w / 2 + dx)), y0 = min(ALTO - h, max(0, y - h / 2 + dy));
    const { lienzo, gl, dar } = todo;
    const px = Math.round(min(1672, ancho * c.getTransform().a)), py = Math.round(px * alto / ancho);
    if (lienzo.width !== px || lienzo.height !== py) { lienzo.width = px; lienzo.height = py; gl.viewport(0, 0, px, py); }
    dar('vista', x0, y0, w, h); dar('t', t % 600);
    mover(dar, t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    c.drawImage(lienzo, -s.ancho, s.arriba, ancho, alto);

    c.save();
    c.beginPath(); c.rect(-s.ancho, s.arriba, ancho, alto); c.clip();
    c.translate(-s.ancho - x0 * u, s.arriba - y0 * u); c.scale(u, u);
    encima(c, t, todo.piezas);
    c.restore();
    return true;
  };
  return { preparar, pintar, soltar, estado };
}

/**
 * Una escena filmada (un .mp4 mudo de `src/arte`), con la misma forma que las pintadas. `recorte`: [x, y, ancho, alto] de lo que vale del cuadro;
 * `respaldo`: la escena pintada que va si el video no se puede ver. Se baja entero: así se puede volver al principio sin pedirle nada a la red.
 */
export function filmada({ video, recorte: [rx, ry, rw, rh], respaldo, encima }) {
  let pedido = 0, v = null, url = '', como = ''; // como: '', 'bajando', 'lista' o 'respaldo'
  const soltar = () => {
    pedido++;
    if (v) { v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
    v = null; como = '';
    respaldo.soltar();
  };
  const preparar = () => {
    if (como === 'respaldo') return respaldo.preparar();
    if (como) return;
    como = 'bajando';
    const este = ++pedido;
    const fallo = () => { if (este === pedido) { como = 'respaldo'; respaldo.preparar(); } };
    fetch(new URL(`../arte/${video}.mp4`, import.meta.url)).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => {
      if (este !== pedido) return;
      url = URL.createObjectURL(b);
      v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', onerror: fallo, onloadeddata: () => { if (este === pedido) como = 'lista'; }, src: url });
    }).catch(fallo);
  };
  const estado = () => (como === 'respaldo' ? respaldo.estado() : como === 'lista' ? 'lista' : 'bajando');
  const pintar = (c, t, s) => {
    preparar();
    if (como === 'respaldo') return respaldo.pintar(c, t, s);
    const [ancho, alto] = [s.ancho * 2, s.abajo - s.arriba];
    c.fillStyle = '#05050b'; c.fillRect(-s.ancho, s.arriba, ancho, alto);
    if (como !== 'lista') return true;
    const va = min(t, v.duration - 0.05);
    if (Math.abs(v.currentTime - va) > 0.5 && !v.seeking) v.currentTime = va;
    if (t < v.duration - 0.1) { if (v.paused) v.play().catch(() => {}); } else v.pause();
    const u = max(ancho / rw, alto / rh) * (1.01 + 0.05 * tramo(t, 0, v.duration)), [w, h] = [ancho / u, alto / u];
    c.drawImage(v, rx + (rw - w) / 2, ry + (rh - h) / 2, w, h, -s.ancho, s.arriba, ancho, alto);
    c.save();
    c.beginPath(); c.rect(-s.ancho, s.arriba, ancho, alto); c.clip();
    c.scale(u, u); c.translate(-rx - rw / 2, (s.arriba + alto / 2) / u - ry - rh / 2);
    encima?.(c, t);
    c.restore();
    return true;
  };
  return { preparar, pintar, soltar, estado };
}

export function brillo(c, x, y, r, rgb, alfa) {
  if (alfa <= 0.01) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alfa})`); g.addColorStop(0.35, `rgba(${rgb},${alfa * 0.4})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
/** Lo que salta de un golpe: `n` pedacitos desde (x, y) que vuelan y caen. `v`: segundos desde el golpe. */
export function saltan(c, x, y, v, n, color, fuerza) {
  if (v < 0 || v > 1.3) return;
  c.save(); c.fillStyle = color; c.globalAlpha = 1 - v / 1.3;
  for (let i = 0; i < n; i++) {
    const a = i * 2.399, f = fuerza * (0.4 + ((i * 7) % 10) / 14);
    c.save(); c.translate(x + cos(a) * (38 + f * v), y + sin(a) * (38 + f * v * 0.7) - f * 0.3 * v + 260 * v * v); c.rotate(a + v * 9); c.fillRect(-5, -1.6, 10, 3.2); c.restore();
  }
  c.restore();
}
/** Chispas que suben de un fuego de tamaño `r`. `fuerza` de 0 a 1. */
export function suben(c, x, y, r, t, n, fuerza) {
  if (fuerza <= 0.03) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const k = (t * (0.28 + ((i * 13) % 7) / 30) + i * 0.618) % 1, lado = ((i * 0.382) % 1 - 0.5) * r;
    c.fillStyle = `rgba(255,${190 - 90 * k | 0},70,${fuerza * sin(k * Math.PI)})`;
    c.beginPath(); c.arc(x + lado + sin(t * 1.7 + i * 2.1) * r * 0.25 * k, y - k * r * 2.6, max(0.8, r * 0.03 * (1.2 - k)), 0, 7); c.fill();
  }
  c.restore();
}
/** Una columna de humo desde (x, y). */
export function humea(c, x, y, r, t, alfa) {
  if (alfa <= 0.02) return;
  c.save();
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.16 + i / 9) % 1, tam = r * (0.25 + k * 0.95), px = x + sin(k * 5 + i + t * 0.4) * r * 0.35 * k + r * 0.5 * k, py = y - k * r * 3.6;
    const g = c.createRadialGradient(px, py, 0, px, py, tam);
    g.addColorStop(0, `rgba(150,156,176,${alfa * 0.34 * sin(k * Math.PI)})`); g.addColorStop(1, 'rgba(150,156,176,0)');
    c.fillStyle = g; c.fillRect(px - tam, py - tam, tam * 2, tam * 2);
  }
  c.restore();
}
