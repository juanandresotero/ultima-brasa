// Talla ventanas: arma la altura de cada punto (tablas viejas, grietas, y encima los huecos y botones que se le dibujan) y la ilumina con
// una luz rasante que hace sombra de verdad. Por eso un botón no va apoyado sobre la madera: está cavado en ella.
// Son dos pasadas: el material se calcula una vez por medida; la luz, cada vez que cambia lo tallado.

const VERTICES = '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';
const AZAR = `#version 300 es
precision highp float;
uniform vec2 tam; uniform float papel, semilla; out vec4 sale;
float dado(vec2 p){ p = fract(p * vec2(123.34, 456.21) + semilla * .017); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(dado(i), dado(i+vec2(1,0)), f.x), mix(dado(i+vec2(0,1)), dado(i+vec2(1,1)), f.x), f.y); }
float nubes(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * ruido(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;
// Deja: la altura en dos partes (gruesa y fina), el tono, y el martillado del hierro.
const MATERIAL = `${AZAR}
uniform float cuero;
void main(){
  vec2 p = vec2(gl_FragCoord.x, tam.y - gl_FragCoord.y);
  float h, tono;
  if (papel > .5) {
    vec2 u = p / tam;
    float arruga = abs(nubes(p * .012) - .5) + abs(nubes(p * .03 + 9.) - .5) * .45;
    float dobla = 0.;
    for (int i = 1; i < 3; i++) dobla += exp(-pow((u.y - float(i) / 3. + (nubes(vec2(p.x * .01, float(i))) - .5) * .008) * tam.y / 5., 2.));
    dobla += exp(-pow((u.x - .5) * tam.x / 5., 2.)) * .7;
    h = .5 + arruga * .5 - dobla * .075 + (ruido(p * .9) - .5) * .035;
    float orilla = min(min(p.x, tam.x - p.x), min(p.y, tam.y - p.y)) + (nubes(p * .021) - .5) * 58. + (nubes(p * .11) - .5) * 13. - 20.;
    tono = clamp(orilla / 90., 0., 1.);
    tono *= .82 + .3 * nubes(p * .007 + 3.) - .1 * smoothstep(.62, .7, nubes(p * .009 + 40.));
  } else {
    float ancho = 148., corre = (nubes(vec2(p.y * .004, 3.)) - .5) * 7.;
    float cual = floor((p.x + corre) / ancho), x = mod(p.x + corre, ancho);
    vec2 q = vec2(p.x, p.y + cual * 617.);
    float nudo = 0.; vec2 lugar = vec2(cual * ancho + 40. + dado(vec2(cual, 2.)) * 70., dado(vec2(cual, 5.)) * tam.y);
    float r = length((p - lugar) * vec2(1., .45)); nudo = exp(-r * r / 520.);
    float tuerce = nubes(vec2(q.x * .012, q.y * .0022) + cual * 7.) * 5.5 + nudo * 2.6;
    float anillo = sin((q.x * .055 + tuerce) * 6.283);
    float veta = nubes(vec2(q.x * .34 + tuerce * 2.5, q.y * .011)), fina = nubes(vec2(q.x * 1.25, q.y * .03) + tuerce);
    float junta = min(x, ancho - x);
    float grieta = smoothstep(.022, 0., abs(nubes(vec2(q.x * .021 + tuerce * .12, q.y * .0016) + cual * 3.) - .47)) * smoothstep(.42, .6, nubes(vec2(cual * 4., p.y * .0035)));
    float golpes = smoothstep(.70, .8, nubes(p * .035 + 60.));
    h = .5 + anillo * .035 + (veta - .5) * .21 + (fina - .5) * .09 - golpes * .05;
    h -= smoothstep(5.5, 0., junta) * .42 + grieta * .34 + nudo * .06;
    h += (dado(vec2(cual, 9.)) - .5) * .12 + (x / ancho - .5) * (dado(vec2(cual, 1.)) - .5) * .16;
    tono = .5 + anillo * .13 + (veta - .5) * .75 + (dado(vec2(cual, 4.)) - .5) * .28 - nudo * .4 - grieta * .5 - smoothstep(8., 0., junta) * .45 + (nubes(p * .006) - .5) * .5;
  }
  if (cuero > .5) { // cuero curtido: poros, arrugas finas y manchas de años
    float poro = ruido(p * .62) * .5 + ruido(p * 1.3 + 7.) * .5, arruga = abs(nubes(p * .034) - .5);
    h = .5 + (poro - .5) * .2 + (nubes(p * .05) - .5) * .3 - smoothstep(.035, 0., arruga) * .16;
    tono = .46 + (nubes(p * .008 + 4.) - .5) * 1.1 + (nubes(p * .06) - .5) * .35 + (poro - .5) * .14;
  }
  float hierro = nubes(p * .07) * .7 + nubes(p * .4) * .3;
  if (cuero > .5) hierro = clamp(nubes(p * .045) * .5 + nubes(p * vec2(.34, .3)) * .34 + ruido(p * 1.1) * .16, 0., 1.);
  h = clamp(h, 0., 1.) * 255.; 
  sale = vec4(floor(h) / 255., fract(h), clamp(tono, 0., 1.), hierro);
}`;
// `dibujo`: rojo, la altura (gris medio es la superficie); verde, de qué es (nada madera, medio lacre, todo hierro).
const LUZ = `${AZAR}
uniform sampler2D material, dibujo; uniform vec3 foco; uniform vec2 apunta; uniform vec4 brasa; uniform float oscuro, ancho, cuero;
vec4 en(sampler2D t, vec2 p){ return texelFetch(t, ivec2(clamp(p, vec2(0.), tam - 1.)), 0); }
float alto(vec2 p){
  vec4 m = en(material, vec2(p.x, tam.y - 1. - p.y)); vec2 d = texture(dibujo, p / tam).rg;
  float hollin = clamp((.49 - d.r) * 5., 0., 1.); // en lo cavado la veta está gastada
  float base = mix((m.r * 255. + m.g) / 255. * mix(12., 4.5, hollin) + hollin * 3.7, m.a * 3.4 + 7., smoothstep(.55, .95, d.g));
  if (cuero > .5) base = mix((m.r * 255. + m.g) / 255. * 3.6, m.a * 2.6, smoothstep(.4, .9, d.g));
  if (papel > .5) base = mix((m.r * 255. + m.g) / 255. * 20., 10., smoothstep(.1, .4, d.g));
  return base + (d.r - .502) * 44.;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, tam.y - gl_FragCoord.y) - .5;
  vec4 m = en(material, vec2(p.x, tam.y - 1. - p.y));
  vec2 tiembla = vec2(ruido(p * .11), ruido(p * .11 + 50.)) - .5; // los bordes, cortados a mano
  vec2 q = p + tiembla * (cuero > .5 ? .7 : 2.2) * (1. - papel);
  float h = alto(q);
  vec3 n = normalize(vec3(alto(q - vec2(1,0)) - alto(q + vec2(1,0)), alto(q - vec2(0,1)) - alto(q + vec2(0,1)), 1.5));
  vec3 hacia = vec3(foco.xy - p, foco.z); float lejos = length(hacia); vec3 l = hacia / lejos;
  vec2 paso = normalize(hacia.xy) * 1.7; float sube = max(.42, foco.z / max(1., length(hacia.xy))) * 1.7, tapa = 0.;
  for (int i = 1; i < 17; i++) tapa = max(tapa, (alto(q + paso * float(i)) - h - sube * float(i)) / (2. + float(i) * .35));
  float sombra = 1. - clamp(tapa, 0., 1.) * .93;
  float hondo = textureLod(dibujo, p / tam, 4.).r - texture(dibujo, q / tam).r;
  float rincon = clamp(1. - max(0., hondo) * 2.4, .25, 1.);
  // El haz: entra por arriba, ancho y con hilos de sombra; afuera de él casi no se ve.
  vec2 eje = normalize(apunta - foco.xy), va = normalize(p - foco.xy);
  float gira = atan(eje.x * va.y - eje.y * va.x, dot(eje, va));
  float haz = smoothstep(ancho, .03, abs(gira)) * (.55 + .6 * ruido(vec2(gira * 17., 4.)));
  float cae = 1. / (1. + pow(lejos / (length(tam) * .62), 2.2));
  float luz = (oscuro + haz * 2.1) * cae;
  float mate = dot(n, l) * .5 + .5; mate = max(0., dot(n, l)) * .82 + mate * mate * .18;
  vec3 medio = normalize(l + vec3(0., 0., 1.)); float brilla = max(0., dot(n, medio));
  float t = m.b, metal = smoothstep(.55, .95, texture(dibujo, q / tam).g), lacre = smoothstep(.12, .4, texture(dibujo, q / tam).g) * (1. - metal);
  vec3 color; float lustre;
  if (papel > .5) {
    color = mix(vec3(.045, .02, .008), vec3(.17, .085, .032), smoothstep(.05, .22, t)); color = mix(color, vec3(.62, .45, .25), smoothstep(.16, .62, t)); color = mix(color, vec3(.72, .56, .34), smoothstep(.6, 1., t));
    lustre = .02;
  } else {
    color = mix(vec3(.030, .017, .010), vec3(.135, .075, .038), t); color = mix(color, vec3(.31, .185, .095), smoothstep(.5, 1., t)); lustre = .10 + t * .1;
  }
  if (papel < .5) color *= mix(1., .30, clamp((.49 - texture(dibujo, q / tam).r) * 4.2, 0., 1.)); // y negra de hollín
  vec3 rojo = vec3(.33, .022, .014), fierro = mix(vec3(.040, .038, .038), vec3(.13, .075, .045), smoothstep(.45, .75, m.a));
  float gasta = 0.;
  if (cuero > .5) {
    lacre = smoothstep(.3, .7, texture(dibujo, q / tam).b) * (1. - metal);
    color = mix(vec3(.0055, .0038, .0032), vec3(.027, .0155, .010), t) * mix(1., .5, clamp((.49 - texture(dibujo, q / tam).r) * 4., 0., 1.)); lustre = .12;
    rojo = mix(vec3(.10, .006, .006), vec3(.24, .016, .012), t);
    gasta = clamp((texture(dibujo, q / tam).r - textureLod(dibujo, p / tam, 2.6).r) * 7., 0., 1.); // lo que sobresale se pule con el roce
    fierro = mix(vec3(.026, .019, .015), vec3(.125, .086, .056), smoothstep(.34, .64, m.a)); fierro = mix(fierro, vec3(.36, .245, .14), gasta * smoothstep(.3, .62, m.a));
  }
  color = mix(color, rojo, lacre); lustre = mix(lustre, cuero > .5 ? .22 : .5, lacre);
  color = mix(color, fierro, metal); lustre = mix(lustre, .75 + gasta * .5, metal);
  vec3 calida = vec3(1., .70, .40) * 5.2, fria = vec3(.26, .34, .50) * .30;
  vec3 sale3 = color * calida * mate * luz * sombra * rincon;
  sale3 += calida * lustre * pow(brilla, mix(22., 46., metal)) * luz * sombra * .34;
  sale3 += color * fria * (n.z * .6 + max(0., dot(n, normalize(vec3(.7, -.2, .5)))) * .9) * rincon;
  float cerca = length((p - brasa.xy) / brasa.z); vec3 lb = normalize(vec3(brasa.xy - p, 70.));
  sale3 += color * vec3(1., .42, .13) * brasa.w * max(0., dot(n, lb)) * exp(-cerca * cerca * 1.6) * 5.;
  sale3 = sale3 / (1. + sale3 * .55); sale3 = pow(sale3, vec3(1. / 2.2));
  float alfa = papel > .5 ? smoothstep(.0, .035, t) : 1.; alfa = max(alfa, lacre);
  if (cuero > .5) { vec3 d = texture(dibujo, p / tam).rgb; alfa = smoothstep(.004, .03, abs(d.r - .502) + d.g + d.b); } // solo lo forjado: alrededor se ve lo que haya atrás
  sale = vec4(sale3 * alfa, alfa);
}`;

let taller = null;
function abrir() {
  const lienzo = document.createElement('canvas');
  const gl = lienzo.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  const programa = (codigo) => {
    const p = gl.createProgram();
    for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, codigo]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`No se pudo tallar: ${gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
    return { p, en: (n) => gl.getUniformLocation(p, n) };
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  lienzo.addEventListener('webglcontextlost', () => { taller = null; });
  return { gl, lienzo, material: programa(MATERIAL), luz: programa(LUZ), hechos: new Map() };
}

function textura(gl, fino) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, fino ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MIN_FILTER, fino ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}

/** El material de esa medida: se guarda el último de cada clase. */
function material(ancho, alto, papel, semilla, cuero) {
  const { gl, material: prog, hechos } = taller;
  const clase = papel ? 'papel' : cuero ? 'cuero' : 'madera';
  const clave = [ancho, alto, semilla].join();
  const hecho = hechos.get(clase);
  if (hecho?.clave === clave) return hecho.t;
  if (hecho) gl.deleteTexture(hecho.t);
  const t = textura(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ancho, alto, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const marco = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.viewport(0, 0, ancho, alto);
  gl.useProgram(prog.p);
  gl.uniform2f(prog.en('tam'), ancho, alto); gl.uniform1f(prog.en('papel'), papel ? 1 : 0); gl.uniform1f(prog.en('semilla'), semilla); gl.uniform1f(prog.en('cuero'), cuero ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(marco);
  hechos.set(clase, { clave, t });
  return t;
}

/**
 * Pinta en `destino` (un canvas) la superficie tallada. `dibujo`: canvas de la misma medida con las alturas (ver `Gubia`).
 * `cuero`: piezas sueltas de metal, esmalte y cuero, sin fondo. `foco`: [x, y, alto] de la luz; `apunta`: a dónde mira; `brasa`: [x, y, radio, fuerza] de un rescoldo; `oscuro`: cuánto se ve afuera del haz.
 * Devuelve false si este navegador no puede: quien llama deja el fondo liso.
 */
export function tallar(destino, dibujo, { papel = false, cuero = false, semilla = 1, foco, apunta, brasa = [0, 0, 1, 0], oscuro = 0.3, ancho: abre = 0.62 }) {
  taller ??= abrir();
  if (!taller) return false;
  const { gl, lienzo, luz } = taller;
  const { width: ancho, height: alto } = dibujo;
  if (lienzo.width !== ancho || lienzo.height !== alto) Object.assign(lienzo, { width: ancho, height: alto });
  const base = material(ancho, alto, papel, semilla, cuero);
  const alturas = textura(gl, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, dibujo);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.viewport(0, 0, ancho, alto);
  gl.useProgram(luz.p);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, base);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, alturas);
  gl.uniform1i(luz.en('dibujo'), 0); gl.uniform1i(luz.en('material'), 1);
  gl.uniform2f(luz.en('tam'), ancho, alto); gl.uniform1f(luz.en('papel'), papel ? 1 : 0); gl.uniform1f(luz.en('semilla'), semilla); gl.uniform1f(luz.en('cuero'), cuero ? 1 : 0);
  gl.uniform3f(luz.en('foco'), ...foco); gl.uniform2f(luz.en('apunta'), ...apunta); gl.uniform4f(luz.en('brasa'), ...brasa); gl.uniform1f(luz.en('oscuro'), oscuro); gl.uniform1f(luz.en('ancho'), abre);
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
  static get LISO() { return LISO; }

  constructor(ancho, alto) {
    this.lienzo = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(ancho)), height: Math.max(1, Math.round(alto)) });
    this.c = this.lienzo.getContext('2d', { willReadFrequently: false });
    this.c.fillStyle = `rgb(${LISO},0,0)`;
    this.c.fillRect(0, 0, this.lienzo.width, this.lienzo.height);
  }

  /** Va de `de` a `hasta` (0 a 255) en `chaflan` píxeles, siguiendo la forma que dibuja `trazar(c, adentro)`. */
  cavar(trazar, de, hasta, chaflan, metal = 0, esmalte = 0) {
    const { c } = this;
    for (let i = 0; i <= chaflan; i++) {
      c.fillStyle = `rgb(${Math.round(de + ((hasta - de) * i) / (chaflan || 1))},${Math.round(metal * 255)},${esmalte * 255})`;
      c.beginPath(); trazar(c, i); c.fill();
    }
  }

  caja(x, y, w, h, r = 4) { return (c, i) => c.roundRect(x + i, y + i, Math.max(0, w - i * 2), Math.max(0, h - i * 2), Math.max(0, r - i * 0.6)); }

  /** `nivel`: a qué altura está lo que se cava, si ya es el fondo de otro hueco. */
  hueco(x, y, w, h, { hondo = 62, chaflan = 5, r = 4, nivel = LISO } = {}) { this.cavar(this.caja(x, y, w, h, r), nivel, nivel - hondo, chaflan); }

  /** Un botón: el surco alrededor y la madera que quedó en el medio. Apretado, el medio queda hundido. */
  boton(x, y, w, h, { apretado = false, r = 5, metal = 0, nivel = LISO } = {}) {
    this.cavar(this.caja(x, y, w, h, r), nivel, nivel - 64, 3);
    this.cavar(this.caja(x + 4, y + 4, w - 8, h - 8, r - 2), nivel - 64, nivel + (apretado ? -44 : 18), 4, metal);
  }

  chapa(x, y, w, h, { sube = 22, r = 2, remaches = 0 } = {}) {
    this.cavar(this.caja(x, y, w, h, r), LISO, LISO + sube, 2, 1);
    for (const [px, py] of remaches ? [[x + remaches, y + remaches], [x + w - remaches, y + remaches], [x + remaches, y + h - remaches], [x + w - remaches, y + h - remaches]] : []) this.remache(px, py, LISO + sube);
  }

  remache(x, y, desde = LISO, r = 5) { this.cavar((c, i) => c.arc(x, y, Math.max(0.4, r - i), 0, 7), desde, desde + 44, r, 1); }
}
