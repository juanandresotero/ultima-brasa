// Talla el papel de las cartas: arma la altura de cada punto (arrugas, dobleces, orillas quemadas, y encima el lacre que se le dibuja) y lo
// ilumina con una luz rasante que hace sombra de verdad. Son dos pasadas: la hoja se calcula una vez; la luz, cada vez que cambia lo tallado.
// Ojo al sumar cosas acá: cuando esto también hacía madera y cuero, la placa tardaba 25 segundos en armar el programa y trababa el juego.

const VERTICES = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
const AZAR = `#version 300 es
precision highp float;
uniform vec2 tam; uniform float semilla; out vec4 sale;
float dado(vec2 p){ p = fract(p * vec2(123.34, 456.21) + semilla * .017); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(dado(i), dado(i+vec2(1,0)), f.x), mix(dado(i+vec2(0,1)), dado(i+vec2(1,1)), f.x), f.y); }
float nubes(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * ruido(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;
// Deja: la altura en dos partes (gruesa y fina) y el tono.
const MATERIAL = `${AZAR}
void main(){
  vec2 p = vec2(gl_FragCoord.x, tam.y - gl_FragCoord.y), u = p / tam;
  float arruga = abs(nubes(p * .012) - .5) + abs(nubes(p * .03 + 9.) - .5) * .45;
  float dobla = 0.;
  for (int i = 1; i < 3; i++) dobla += exp(-pow((u.y - float(i) / 3. + (nubes(vec2(p.x * .01, float(i))) - .5) * .008) * tam.y / 5., 2.));
  dobla += exp(-pow((u.x - .5) * tam.x / 5., 2.)) * .7;
  float h = .5 + arruga * .5 - dobla * .075 + (ruido(p * .9) - .5) * .035;
  float orilla = min(min(p.x, tam.x - p.x), min(p.y, tam.y - p.y)) + (nubes(p * .021) - .5) * 58. + (nubes(p * .11) - .5) * 13. - 20.;
  float tono = clamp(orilla / 90., 0., 1.);
  tono *= .82 + .3 * nubes(p * .007 + 3.) - .1 * smoothstep(.62, .7, nubes(p * .009 + 40.));
  h = clamp(h, 0., 1.) * 255.;
  sale = vec4(floor(h) / 255., fract(h), clamp(tono, 0., 1.), 1.);
}`;
// `dibujo`: rojo, la altura (gris medio es la superficie); verde, si es lacre.
const LUZ = `${AZAR}
uniform sampler2D material, dibujo; uniform vec3 foco; uniform vec2 apunta; uniform float oscuro;
vec4 en(sampler2D t, vec2 p){ return texelFetch(t, ivec2(clamp(p, vec2(0.), tam - 1.)), 0); }
float alto(vec2 p){
  vec4 m = en(material, vec2(p.x, tam.y - 1. - p.y)); vec2 d = textureLod(dibujo, p / tam, 0.).rg;
  return mix((m.r * 255. + m.g) / 255. * 20., 10., smoothstep(.1, .4, d.g)) + (d.r - .502) * 44.;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, tam.y - gl_FragCoord.y) - .5;
  float t = en(material, vec2(p.x, tam.y - 1. - p.y)).b, h = alto(p);
  vec4 d = textureLod(dibujo, p / tam, 0.);
  vec3 n = normalize(vec3(alto(p - vec2(1,0)) - alto(p + vec2(1,0)), alto(p - vec2(0,1)) - alto(p + vec2(0,1)), 1.5));
  vec3 hacia = vec3(foco.xy - p, foco.z); float lejos = length(hacia); vec3 l = hacia / lejos;
  vec2 paso = normalize(hacia.xy) * 1.7; float sube = max(.42, foco.z / max(1., length(hacia.xy))) * 1.7, tapa = 0.;
  for (int i = 1; i < 17; i++) tapa = max(tapa, (alto(p + paso * float(i)) - h - sube * float(i)) / (2. + float(i) * .35));
  float sombra = 1. - clamp(tapa, 0., 1.) * .93;
  float rincon = clamp(1. - max(0., textureLod(dibujo, p / tam, 4.).r - d.r) * 2.4, .25, 1.);
  // El haz: entra por arriba, ancho y con hilos de sombra; afuera de él casi no se ve.
  vec2 eje = normalize(apunta - foco.xy), va = normalize(p - foco.xy);
  float gira = atan(eje.x * va.y - eje.y * va.x, dot(eje, va));
  float haz = smoothstep(.62, .03, abs(gira)) * (.55 + .6 * ruido(vec2(gira * 17., 4.)));
  float luz = (oscuro + haz * 2.1) / (1. + pow(lejos / (length(tam) * .62), 2.2));
  float mate = dot(n, l) * .5 + .5; mate = max(0., dot(n, l)) * .82 + mate * mate * .18;
  float brilla = max(0., dot(n, normalize(l + vec3(0., 0., 1.)))), lacre = smoothstep(.12, .4, d.g);
  vec3 color = mix(vec3(.045, .02, .008), vec3(.17, .085, .032), smoothstep(.05, .22, t));
  color = mix(color, vec3(.62, .45, .25), smoothstep(.16, .62, t)); color = mix(color, vec3(.72, .56, .34), smoothstep(.6, 1., t));
  color = mix(color, vec3(.33, .022, .014), lacre);
  vec3 calida = vec3(1., .70, .40) * 5.2, fria = vec3(.26, .34, .50) * .30;
  vec3 sale3 = color * calida * mate * luz * sombra * rincon;
  sale3 += calida * mix(.02, .5, lacre) * pow(brilla, 22.) * luz * sombra * .34;
  sale3 += color * fria * (n.z * .6 + max(0., dot(n, normalize(vec3(.7, -.2, .5)))) * .9) * rincon;
  sale3 = pow(sale3 / (1. + sale3 * .55), vec3(1. / 2.2));
  float alfa = max(smoothstep(.0, .035, t), lacre);
  sale = vec4(sale3 * alfa, alfa);
}`;

let taller; // null: este navegador no puede
/** Le pide a la placa los dos programas sin esperarla: los arma por su cuenta mientras se ve la portada, y la primera carta no frena el juego. */
export function prepararTalla() {
  if (taller !== undefined) return;
  const lienzo = document.createElement('canvas');
  const gl = lienzo.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  if (!gl) { taller = null; return; }
  const deFondo = gl.getExtension('KHR_parallel_shader_compile');
  const programa = (codigo) => {
    const p = gl.createProgram();
    for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, codigo]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    return { p, en: (n) => gl.getUniformLocation(p, n) };
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  lienzo.addEventListener('webglcontextlost', () => { taller = undefined; });
  taller = { gl, lienzo, material: programa(MATERIAL), luz: programa(LUZ), hecho: null };
  if (deFondo) estrenar(deFondo.COMPLETION_STATUS_KHR);
}

/** Apenas están los dos, talla una hojita que nadie ve: la placa deja una parte del trabajo para la primera vez que se dibuja. */
function estrenar(listo) {
  if (!taller || taller.hecho) return; // se perdió la placa, o ya hubo una carta
  if ([taller.material.p, taller.luz.p].every((p) => taller.gl.getProgramParameter(p, listo))) tallar(document.createElement('canvas'), new Gubia(8, 8).lienzo, { foco: [1, -1, 3], apunta: [4, 4] });
  else setTimeout(() => estrenar(listo), 100);
}

function textura(gl, fino) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, fino ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MIN_FILTER, fino ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}

/** La hoja de esa medida: se guarda la última. */
function material(ancho, alto, semilla) {
  const { gl, material: prog, hecho } = taller;
  const clave = [ancho, alto, semilla].join();
  if (hecho?.clave === clave) return hecho.t;
  if (hecho) gl.deleteTexture(hecho.t);
  const t = textura(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ancho, alto, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const marco = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.viewport(0, 0, ancho, alto);
  gl.useProgram(prog.p);
  gl.uniform2f(prog.en('tam'), ancho, alto); gl.uniform1f(prog.en('semilla'), semilla);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(marco);
  taller.hecho = { clave, t };
  return t;
}

/**
 * Pinta en `destino` (un canvas) la hoja tallada. `dibujo`: canvas de la misma medida con las alturas (ver `Gubia`).
 * `foco`: [x, y, alto] de la luz; `apunta`: a dónde mira; `oscuro`: cuánto se ve afuera del haz.
 * Devuelve false si este navegador no puede: quien llama deja el fondo liso.
 */
export function tallar(destino, dibujo, { semilla = 1, foco, apunta, oscuro = 0.3 }) {
  prepararTalla();
  if (!taller) return false;
  const { gl, lienzo, luz } = taller;
  if (![taller.material.p, luz.p].every((p) => gl.getProgramParameter(p, gl.LINK_STATUS))) return false;
  const { width: ancho, height: alto } = dibujo;
  if (lienzo.width !== ancho || lienzo.height !== alto) Object.assign(lienzo, { width: ancho, height: alto });
  const base = material(ancho, alto, semilla);
  const alturas = textura(gl, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, dibujo);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.viewport(0, 0, ancho, alto);
  gl.useProgram(luz.p);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, base);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, alturas);
  gl.uniform1i(luz.en('dibujo'), 0); gl.uniform1i(luz.en('material'), 1);
  gl.uniform2f(luz.en('tam'), ancho, alto); gl.uniform1f(luz.en('semilla'), semilla);
  gl.uniform3f(luz.en('foco'), ...foco); gl.uniform2f(luz.en('apunta'), ...apunta); gl.uniform1f(luz.en('oscuro'), oscuro);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.deleteTexture(alturas);
  if (destino.width !== ancho || destino.height !== alto) Object.assign(destino, { width: ancho, height: alto });
  const c = destino.getContext('2d');
  c.clearRect(0, 0, ancho, alto);
  c.drawImage(lienzo, 0, 0);
  return true;
}

const LISO = 128;
/** Con lo que se cava: cada golpe baja o sube la superficie con un chaflán. */
export class Gubia {
  constructor(ancho, alto) {
    this.lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
    this.c = this.lienzo.getContext('2d');
    this.c.fillStyle = `rgb(${LISO},0,0)`;
    this.c.fillRect(0, 0, ancho, alto);
  }

  /** Va de `de` a `hasta` (0 a 255) en `chaflan` píxeles, siguiendo la forma que dibuja `trazar(c, adentro)`. `lacre`: 0,4 si es lacre. */
  cavar(trazar, de, hasta, chaflan, lacre = 0) {
    const { c } = this;
    for (let i = 0; i <= chaflan; i++) {
      c.fillStyle = `rgb(${Math.round(de + ((hasta - de) * i) / (chaflan || 1))},${Math.round(lacre * 255)},0)`;
      c.beginPath(); trazar(c, i); c.fill();
    }
  }
}
