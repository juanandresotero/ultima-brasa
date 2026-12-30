// Pasar a la dimensión de ellos por el portal. El mapa que se estaba viendo se retuerce y se lo traga el portal; adentro hay un túnel hecho con ese
// mismo mundo, del revés; todo se apaga, y se abren otros ojos. Lo que cambia de verdad (la vista) cambia en lo negro, así que nunca se ve el salto.
import { sonar } from './sonido.js';

const CALMA = matchMedia('(prefers-reduced-motion: reduce)');
const { min, max } = Math;
// En segundos, para la primera vez. Las otras van el doble de rápido.
const TRAGA = 2.4;
const [TUNEL, APAGA] = [1.5, 5];
const NEGRO = 5.7;
const CUADROS = 5; // los que se dibujan de la vista nueva antes de abrir los ojos: el primero arma todo y tarda
const [CIERRA, ABRE, PARPADEA] = [0.16, 2.3, 0.45];
const CUENTO = [[2.5, 3.7, 'Es el mismo mundo…'], [3.8, 5.1, '…visto como lo ven ellos.']];
const DETALLE = 0.6; // se ve borroso a propósito, y así la placa no se cansa

const PUNTOS = 'attribute vec2 p; varying vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const COLORES = `precision highp float;
varying vec2 uv; uniform sampler2D mapa; uniform vec2 centro, tam; uniform float t, traga, tunel, apaga, parpado;
float azar(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float ruido(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }
float nube(vec2 p) { return ruido(p) * .55 + ruido(p * 2.1 + 7.) * .3 + ruido(p * 4.3 + 3.) * .15; }
mat2 gira(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 mundo(vec2 q) { q = abs(mod(q + 1., 2.) - 1.); return texture2D(mapa, q).rgb; } // pasando el borde sigue espejado
vec3 delOtroLado(vec3 c) { // lo claro se vuelve oscuro y al revés, en violeta
  float l = 1. - dot(c, vec3(.35, .5, .15)); l = smoothstep(.45, 1., l) * .4 + dot(c, vec3(.85));
  return mix(vec3(.03, .01, .09), vec3(.62, .42, 1.), clamp(l * .62, 0., 1.)) + vec3(.5, .7, 1.) * pow(clamp(dot(c, vec3(.5)), 0., 1.), 2.);
}
void main() {
  float asp = tam.x / tam.y;
  if (parpado >= 0.) { // los ojos: transparente donde ya están abiertos
    vec2 q = uv * 2. - 1.; float borde = parpado * 1.75 * (1. - q.x * q.x * .42 * (2. - parpado)) + (nube(vec2(q.x * 5., t * .6)) - .5) * .13 * parpado;
    float d = borde - abs(q.y), cerrado = 1. - smoothstep(-.02, .2, d); if (parpado <= .001) cerrado = 1.;
    float luz = exp(-abs(d) * 13.) * smoothstep(0., .12, parpado) * (1. - parpado * .7);
    vec3 c = vec3(.012, .005, .03) * cerrado + vec3(.5, .3, 1.) * luz * .8;
    float velo = (1. - parpado) * .45 * (1. - cerrado); // recién abiertos, todo está violeta
    gl_FragColor = vec4(c + vec3(.2, .1, .42) * velo, max(cerrado, velo)); return;
  }
  vec2 medio = mix(centro, vec2(.5), smoothstep(.2, 1., tunel));
  vec2 p = (uv - medio) * vec2(asp, 1.); float r = length(p), g = traga * traga;
  // Afuera: el mapa se enrosca hacia la boca.
  vec2 q = gira(g * 5.5 * exp(-r * 2.6) + g * .5) * p; q *= 1. + g * 1.6 * exp(-r * 1.5) - g * .25;
  vec3 c = mundo(q / vec2(asp, 1.) + medio);
  float onda = traga * 1.7, cerca = smoothstep(onda, onda - .5, r + (nube(p * 5. + t) - .5) * .25);
  c = mix(c, delOtroLado(c), cerca * smoothstep(0., .3, traga));
  float a = atan(p.y, p.x), hebra = nube(vec2(a * 4. + r * 3. - t * .8, r * 2.2 + t * 2.4)); hebra = mix(nube(vec2((a + 6.2832) * 4. + r * 3. - t * .8, r * 2.2 + t * 2.4)), hebra, smoothstep(-3.14, -2.5, a));
  c += vec3(.45, .25, 1.) * pow(hebra, 4.) * traga * 1.2 * smoothstep(1.2, .1, r);
  c *= 1. - g * smoothstep(.25, 1.1, r) * .85;
  // La boca, que crece hasta comerse la pantalla; adentro, el túnel.
  float boca = pow(tunel, 2.2) * 2.6 + .05 * smoothstep(0., .5, traga), orilla = boca + (nube(vec2(cos(a), sin(a)) * 3. + t * 1.4) - .5) * .28 * min(1., boca * 3.);
  if (r < orilla + .3) {
    float z = .33 / (r + .03), corre = t * 1.9 + tunel * tunel * 4.; vec2 v = gira(z * .35 + t * .35) * p; float b = atan(v.y, v.x) / 6.2832;
    vec3 pared = delOtroLado(mundo(vec2(b * 2., z * .32 + corre * .22)));
    vec2 aro = vec2(cos(b * 6.2832), sin(b * 6.2832));
    float n = nube(aro * 2.6 + vec2(0., z * 1.5 + corre)), rayo = pow(1. - abs(nube(aro * 3.4 + vec2(z + corre * 1.3, 4.)) * 2. - 1.), 22.);
    float raya = pow(ruido(aro * 26. + floor(z * .7 + corre) * 3.), 9.);
    vec3 d = pared * (.25 + n * .95) + vec3(.55, .75, 1.) * rayo * .75 + vec3(.8, .7, 1.) * raya * .5;
    d *= smoothstep(0., .5, r) * .95 + .12; // el fondo del túnel es negro: hacia ahí se va
    d += vec3(.5, .35, 1.) * exp(-abs(r - .1) * 26.) * .8; d *= smoothstep(.02, .1, r);
    c = mix(c, d, smoothstep(orilla, orilla - .03, r));
    c += vec3(.75, .6, 1.) * exp(-abs(r - orilla) * 22.) * step(.001, traga) * 1.1 * smoothstep(0., .25, traga);
  }
  float queda = 1.5 * (1. - apaga); c *= smoothstep(queda + .35, queda - .1, 1.5 - r) * step(apaga, .999); // lo negro sale del fondo y llega a los bordes
  gl_FragColor = vec4(c / (1. + c * .45), 1.); // sin quemarse en blanco
}`;
const PERILLAS = ['centro', 'tam', 't', 'traga', 'tunel', 'apaga', 'parpado'];

export class Cruce {
  abierto = false; // hasta que cambia la vista: mientras tanto el juego espera. Los ojos se abren con todo andando

  como = {};

  constructor() {
    this.caja = document.getElementById('cruce');
    this.lienzo = this.caja.querySelector('canvas');
    this.cuento = this.caja.querySelector('p');
  }

  /** Arma el dibujo. Conviene pedirlo un rato antes: la primera vez tarda. Sin él, o si se pidió poco movimiento, es un fundido a negro. */
  preparar() {
    if (this.gl || CALMA.matches) return;
    const gl = this.lienzo.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return;
    const programa = gl.createProgram();
    for (const [que, texto] of [[gl.VERTEX_SHADER, PUNTOS], [gl.FRAGMENT_SHADER, COLORES]]) {
      const parte = gl.createShader(que);
      gl.shaderSource(parte, texto); gl.compileShader(parte); gl.attachShader(programa, parte);
    }
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) { console.warn('El cruce va sin efecto:', gl.getProgramInfoLog(programa)); return; }
    gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(programa, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(programa, 'p'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const eje of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, eje, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    this.donde = Object.fromEntries(PERILLAS.map((n) => [n, gl.getUniformLocation(programa, n)]));
    this.lienzo.addEventListener('webglcontextlost', () => { this.gl = null; }, { once: true });
    this.gl = gl;
  }

  /** El cruce entero. `juego`: su lienzo, recién dibujado. `centro`: dónde está el portal en la pantalla, de 0 a 1. `alPasar()`: cambia la vista; se llama con todo negro. */
  cruzar({ juego, centro, primera, alPasar }) {
    this.empezar(alPasar, { centro, primera, ritmo: primera ? 1 : 2, negro: NEGRO, abre: primera ? ABRE : ABRE / 2 });
    if (this.gl) this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGB, this.gl.RGB, this.gl.UNSIGNED_BYTE, juego);
    sonar(primera ? 'cruce' : 'cruceCorto');
  }

  /** Cambiar de ojos sin portal: un parpadeo. */
  parpadear(alPasar) {
    this.empezar(alPasar, { parpadeo: true, ritmo: 1, negro: CIERRA, abre: PARPADEA });
  }

  empezar(alPasar, como) {
    this.preparar();
    Object.assign(this, { abierto: true, alPasar, como, desde: performance.now(), paso: 0 });
    if (this.gl) {
      [this.lienzo.width, this.lienzo.height] = [innerWidth, innerHeight].map((n) => max(2, Math.round(n * DETALLE)));
      this.gl.viewport(0, 0, this.lienzo.width, this.lienzo.height);
    }
    this.caja.classList.toggle('sin-dibujo', !this.gl);
    this.caja.classList.toggle('entra', !como.parpadeo);
    this.caja.style.opacity = this.gl ? '' : 0;
    this.caja.hidden = false;
    cancelAnimationFrame(this.pedido);
    const cuadro = () => { this.pedido = requestAnimationFrame(cuadro); this.avanzar(); };
    cuadro();
  }

  avanzar() {
    const { como } = this;
    const ahora = performance.now();
    const t = (ahora - this.desde) / 1000 * como.ritmo;
    if (this.abierto) {
      this.contar(como.primera ? CUENTO.find(([de, a]) => t >= de && t < a)?.[2] : '');
      if (t < como.negro) {
        if (como.parpadeo) this.pintar({ t, parpado: 1 - t / como.negro });
        else this.pintar({ t, traga: min(1, t / TRAGA), tunel: min(1, max(0, (t - TUNEL) / (APAGA - 1 - TUNEL))), apaga: min(1, max(0, (t - APAGA + 0.5) / (NEGRO - APAGA))), parpado: -1 }, t / como.negro);
        return;
      }
      this.pintar({ t, parpado: 0 }, 1);
      if (!this.paso++) return; // un cuadro negro en la pantalla antes de cambiar: armar la vista puede tardar
      this.abierto = false;
      this.paso = 0;
      this.alPasar();
      return;
    }
    if (this.paso < CUADROS) { this.paso++; this.abren = ahora; return; }
    const k = (ahora - this.abren) / 1000 / como.abre;
    if (k >= 1) { cancelAnimationFrame(this.pedido); this.caja.hidden = true; if (this.gl) this.lienzo.width = this.lienzo.height = 2; return; }
    // La primera vez se entreabren, se cierran y recién ahí se abren del todo.
    const suave = (v) => v * v * (3 - 2 * v);
    const parpado = !como.primera ? suave(k) : k < 0.3 ? Math.sin((k / 0.3) * Math.PI) * 0.22 : suave((k - 0.3) / 0.7);
    this.pintar({ t, parpado: max(0.002, parpado) }, 1 - k);
  }

  contar(texto = '') {
    this.cuento.classList.toggle('se-ve', Boolean(texto));
    if (texto) this.cuento.textContent = texto;
  }

  /** `negro`: cuánto tapa cuando no hay dibujo. */
  pintar({ t, traga = 0, tunel = 0, apaga = 0, parpado }, negro = 1 - parpado) {
    const { gl, donde: d } = this;
    if (!gl) { this.caja.style.opacity = min(1, negro * 1.3); return; }
    const [x, y] = this.como.centro ?? [0.5, 0.5];
    gl.uniform2f(d.centro, x, 1 - y);
    gl.uniform2f(d.tam, this.lienzo.width, this.lienzo.height);
    for (const [n, v] of Object.entries({ t, traga, tunel, apaga, parpado })) gl.uniform1f(d[n], v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
