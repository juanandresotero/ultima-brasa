// Lo que la placa de video tarda en preparar, hecho mientras la portada tapa todo. Antes se hacía recién al entrar a la partida, o en plena pelea:
// el motor arma un programa por cada cantidad de texturas que se juntan en una tanda (una, dos… dieciséis), y cada uno frenaba el juego hasta 150 ms.
import { crearHaz } from './luz-sol.js';
import { crearManantial } from './manantial.js';
import { prepararTalla } from './relieve.js';
import { crearTiniebla } from './tiniebla.js';

const POR_CUADRO = 4; // dibujos que se fabrican en cada cuadro
const ESPERA = 240; // cuadros que se le da a la placa para terminar los programas por su cuenta

export class Calentar {
  constructor(escena, modelos) {
    this.escena = escena;
    this.renderer = escena.game.renderer;
    this.modelos = modelos;
    this.cuadros = 0;
    this.falta = this.renderer.type === Phaser.WEBGL;
  }

  /** Qué parte ya está: de 0 a 1. */
  get avance() {
    return this.falta ? 0.9 * (1 - (this.dibujos?.length ?? 1) / (this.total || 1)) : 1;
  }

  /** Un paso por cuadro. Devuelve si en este hay que dibujar el mapa una vez, para que se armen también los programas de las luces y las sombras. */
  paso() {
    const n = this.cuadros++;
    if (n === 0) {
      prepararTalla();
      this.programas = pedirProgramas(this.renderer);
      this.dibujos = this.modelos.porFabricar();
      this.total = this.dibujos.length;
      return false;
    }
    if (n === 1) { // la tiniebla solo está en Expansión, y detrás del menú no hay: se pone un pedacito
      const { textures } = this.escena;
      if (!textures.exists('manto')) textures.createCanvas('manto', 8, 8);
      this.muestra = crearTiniebla(this.escena, 8, 8);
      this.dioses = [crearHaz, crearManantial].map((crear) => crear(this.escena, { x: 0, y: 0, radio: 1, desde: 0, hasta: 1 }));
      return true;
    }
    if (n === 3) { this.muestra?.destroy(); for (const d of this.dioses ?? []) d.destruir(); }
    for (const fabricar of this.dibujos.splice(0, POR_CUADRO)) fabricar();
    this.programas = this.programas.filter((p) => { if (p.compiling) p.checkParallelCompile(); return p.compiling; });
    this.falta = n < 3 || this.dibujos.length > 0 || (this.programas.length > 0 && n < ESPERA);
    return false;
  }
}

/** Le pide a la placa todos los programas juntos y sin esperarla: los arma en paralelo. Si no sabe hacerlo así, quedan para cuando hagan falta, como siempre. */
function pedirProgramas(renderer) {
  const { config } = renderer.game;
  const tandas = renderer.renderNodes.getNode('BatchHandlerQuad');
  renderer.parallelShaderCompileExtension ??= renderer.gl.getExtension('KHR_parallel_shader_compile');
  if (!renderer.parallelShaderCompileExtension) return [];
  const antes = config.skipUnreadyShaders;
  const manejador = tandas.programManager;
  const agregados = [...manejador.currentConfig.additions];
  const pedidos = [];
  config.skipUnreadyShaders = true;
  for (let n = 1; n <= tandas.maxTexturesPerBatch; n++) {
    tandas.finalizeTextureCount(n);
    const { base, additions, features } = manejador.currentConfig;
    pedidos.push(renderer.shaderProgramFactory.getShaderProgram(base, additions, features));
  }
  config.skipUnreadyShaders = antes;
  manejador.currentConfig.additions.splice(0, Infinity, ...agregados);
  return pedidos;
}
