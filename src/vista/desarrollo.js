// La ventana del modo desarrollador: a la izquierda, sin frenar el juego, para ver en el acto lo que cambia. Solo está en las partidas de prueba.
// Las reglas están en reglas/desarrollo.js. Los grados y las mutaciones se tocan en el perfil, que en una prueba es prestado: al salir vuelve el de verdad.
import { CATEGORIAS, caminosDe, CONSTRUCCIONES, ENEMIGOS, EXPERIENCIA, HEROE, MEJORAS, MUTACIONES, RAREZAS, VOCACIONES } from '../datos.js';
import * as D from '../reglas/desarrollo.js';
import { nivelAlas } from '../reglas/vuelo.js';
import { perfil } from './perfil.js';
import { sonar } from './sonido.js';

const $ = (id) => document.getElementById(id);
const SOLAPAS = { torres: 'Torres', heroe: 'Héroe', monstruos: 'Monstruos', mundo: 'Mundo' };
const hasta = (n, desde = 0) => Array.from({ length: n - desde + 1 }, (_, i) => i + desde);

export class Desarrollo {
  solapa = 'torres';
  tipo = null; // la construcción que se está tocando
  ropa = { grado: 8, magia: 3, fusion: 0 };
  monstruo = { tipo: 'comun', cuantos: 10, nivel: 10 };

  constructor(partida) {
    this.partida = partida;
    const boton = this.boton = Object.assign(document.createElement('button'), { id: 'ver-desarrollo', textContent: 'Desarrollador', hidden: true });
    const caja = this.caja = Object.assign(document.createElement('aside'), { id: 'desarrollo', className: 'placa', hidden: true });
    document.body.append(boton, caja);
    boton.onclick = () => { sonar('tocar'); this.alternar(); boton.blur(); };
    caja.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      sonar('tocar');
      b.blur(); // si no, la barra espaciadora volvería a apretarlo
      this.tocar(b.dataset);
      this.dibujar();
    };
  }

  get mundo() { return this.partida.mundo; }

  alternar(si = this.caja.hidden) {
    this.caja.hidden = !si;
    if (!si) this.partida.soltando = null;
    else this.dibujar();
  }

  /** En cada cuadro: aparece solo en las de prueba, y sigue a la torre que se toque en el mapa. */
  actualizar() {
    const va = Boolean(this.mundo.desarrollo);
    if (this.boton.hidden === va) { this.boton.hidden = !va; if (!va) this.alternar(false); }
    if (this.caja.hidden) return;
    const { elegida, obra } = this.partida;
    const tipo = this.partida.estado.construcciones.find((c) => c.id === elegida)?.tipo;
    const clave = `${elegida}:${obra}:${Boolean(this.partida.soltando)}`;
    if (clave === this.vista) return;
    this.vista = clave;
    if (tipo && this.mundo.equipo.includes(tipo)) { this.tipo = tipo; this.solapa = 'torres'; }
    this.dibujar();
  }

  tocar(d) {
    const e = this.mundo;
    const p = this.partida;
    const n = Number(d.n);
    const avisar = (texto, bien = true) => p.interfaz.avisar(texto, bien);
    const hacer = {
      cerrar: () => this.alternar(false),
      solapa: () => { this.solapa = d.v; },
      llave: () => { D.ponerLlave(e, d.v, !e.desarrollo[d.v]); if (d.v === 'luz') p.capas.oscuridad.armar(p.estado); }, // la tiniebla se pone o se saca
      // Torres
      tipo: () => { this.tipo = d.v; p.obra = null; p.elegirObra(d.v); },
      nivel: () => D.ponerNivel(e, this.tipo, n),
      camino: () => D.ponerCamino(e, this.tipo, d.v || null),
      mejoras: () => D.ponerMejoras(e, this.tipo, n),
      grado: () => this.perfilar(() => { perfil.mutaciones[this.tipo] = n; }),
      muta: () => this.perfilar(() => { perfil.pasivas = perfil.pasivas.filter((t) => t !== this.tipo); if (n) perfil.pasivas.push(this.tipo); }),
      todas: () => {
        for (const t of e.equipo) (n ? D.alMaximo : D.deCero)(e, t);
        this.perfilar(() => { for (const t of e.equipo) { if (MUTACIONES[t]) perfil.mutaciones[t] = n ? 5 : 0; if (RAREZAS[t]) { perfil.pasivas = perfil.pasivas.filter((o) => o !== t); if (n) perfil.pasivas.push(t); } } });
        avisar(n ? 'Todo al máximo' : 'Todo recién comprado: nivel 1, sin mejoras ni mutaciones');
      },
      una: () => { const r = D.unaDeCada(e); avisar(r.faltan ? `Puse ${r.puestas}. Para ${r.faltan} no hubo lugar con luz: prendé «Todo iluminado» en Mundo` : r.puestas ? `Puse ${r.puestas}, alrededor del Núcleo` : 'Ya hay una de cada una', !r.faltan); },
      // Héroe
      heroeNivel: () => D.nivelHeroe(e, n),
      clase: () => D.claseHeroe(e, d.v),
      ropa: () => { this.ropa[d.v] = n; },
      vestir: () => { D.vestirHeroe(e, this.ropa); avisar('Equipo nuevo puesto'); },
      brasas: () => D.brasasHeroe(e, n),
      olvidar: () => { D.olvidarPoderes(e); avisar('Elegí de nuevo sus poderes, con el botón de siempre'); },
      alas: () => D.alasHeroe(e, n),
      esencias: () => { D.darEsencias(e); avisar('Dos esencias de cada una'); },
      bombas: () => { D.darBombas(e); avisar('Ya sabe hacer bombas de luz'); },
      llamas: () => { D.darLlamas(e); avisar('Tenés el altar, las llamas y los residuos para imbuir tres veces. Se usa del acto dos en adelante'); },
      // Monstruos
      bicho: () => { this.monstruo.tipo = d.v; p.soltarMonstruos(this.monstruo); },
      bichos: () => { this.monstruo[d.v] = n; },
      soltar: () => p.soltarMonstruos(p.soltando ? null : this.monstruo),
      limpiar: () => D.limpiarMonstruos(e),
      // Mundo
      arbol: () => D.ponerArbol(e, Boolean(n)),
      carga: () => { D.darCarga(e); avisar('El Núcleo tiene una carga más'); },
      dioses: () => { D.darDioses(e); avisar('Tenés los tres poderes de dios'); },
      mision: () => avisar(...(D.cumplir(e) ? ['Misión cumplida'] : ['Esta hay que jugarla: es un final, o estás adentro de una cueva', false])),
    };
    hacer[d.hacer]?.();
  }

  /** Cambia el perfil prestado y lo pasa a la partida, como al cerrar la tienda. */
  perfilar(cambio) { cambio(); this.partida.vestir(this.mundo); }

  dibujar() {
    const html = `<header><h2>Desarrollador</h2><button class="cerrar" data-hacer="cerrar" aria-label="Cerrar">×</button></header>
      <nav>${Object.entries(SOLAPAS).map(([id, nombre]) => `<button data-hacer="solapa" data-v="${id}" class="${id === this.solapa ? 'activo' : ''}">${nombre}</button>`).join('')}</nav>${this.solapa === 'torres' ? this.ficha(this.mundo) : ''}
      <section>${this.solapa === 'mundo' ? this.mundoHtml() : this[this.solapa]()}</section>`;
    if (html === this.antes) return;
    this.antes = html;
    const baja = this.caja.querySelector('section')?.scrollTop ?? 0;
    this.caja.innerHTML = html;
    this.caja.querySelector('section').scrollTop = baja;
  }

  /** Una fila de botones: se ve cuál va. `opciones`: [valor, rótulo]. */
  fila(rotulo, hacer, opciones, va, mas = '') {
    return `<div class="fila-d"><span>${rotulo}</span><div>${opciones.map(([v, texto]) => `<button data-hacer="${hacer}" ${mas} ${typeof v === 'number' ? `data-n="${v}"` : `data-v="${v}"`} class="${v === va ? 'activo' : ''}">${texto}</button>`).join('')}</div></div>`;
  }
  llaves(cuales) {
    return cuales.map((id) => { const [nombre, texto] = D.LLAVES_DESARROLLO[id]; const si = Boolean(this.mundo.desarrollo[id]); return `<button class="llave-d${si ? ' si' : ''}" role="switch" aria-checked="${si}" data-hacer="llave" data-v="${id}"><i></i><b>${nombre}</b><small>${texto}</small></button>`; }).join('');
  }

  torres() {
    const e = this.mundo;
    const { iconos } = this.partida;
    const grupos = Object.values(CATEGORIAS).map(({ nombre, familias }) => [nombre, e.equipo.filter((t) => familias.includes(CONSTRUCCIONES[t].familia))]).filter(([, t]) => t.length);
    const estante = grupos.map(([nombre, tipos]) => `<h3>${nombre}</h3><div class="estante-d">${tipos.map((t) => `<button data-hacer="tipo" data-v="${t}" title="${CONSTRUCCIONES[t].nombre}" aria-label="${CONSTRUCCIONES[t].nombre}" class="${t === this.tipo ? 'activo' : ''}"><i class="dibujo ${iconos.construccion(t)}"></i></button>`).join('')}</div>`).join('');
    return `<div class="juntos"><button data-hacer="una">Poner una de cada torre</button><button data-hacer="todas" data-n="1">Todo al máximo</button><button data-hacer="todas" data-n="0">Todo de cero</button></div>${estante}`;
  }
  ficha(e) {
    const t = this.tipo;
    if (!t) return '<p>Tocá una y después el mapa para ponerla. Acá arriba le elegís nivel, grado, mutación y camino. También podés tocar una ya puesta.</p>';
    const va = D.progresoDe(e, t);
    const caminos = caminosDe(t) ?? [];
    return `<div class="ficha-d"><h3>${CONSTRUCCIONES[t].nombre}</h3><small>${this.partida.obra === t ? 'Tocá el mapa para ponerla. Con clic derecho la soltás.' : 'Lo que cambies vale para todas las de este tipo.'}</small>
      ${caminos.length ? this.fila('Nivel', 'nivel', hasta(EXPERIENCIA.nivelMax, 1).map((n) => [n, n]), va.nivel) : ''}
      ${caminos.length ? this.fila('Camino', 'camino', [['', 'Ninguno'], ...caminos.map((c) => [c.id, c.nombre])], va.camino ?? '') : ''}
      ${MUTACIONES[t] ? this.fila('Grado', 'grado', hasta(5).map((n) => [n, n]), e.mutaciones[t] ?? 0) : ''}
      ${RAREZAS[t] ? this.fila('Mutación', 'muta', [[0, 'No'], [1, RAREZAS[t].nombre]], Number(Boolean(e.raras?.includes(t)))) : ''}
      ${this.fila('Cristal', 'mejoras', hasta(MEJORAS.rangoMax).map((n) => [n, n]), va.mejoras)}</div>`;
  }

  heroe() {
    const h = this.mundo.heroe;
    if (!h) return '<p>En esta partida no hay héroe.</p>';
    return `${this.llaves(['vida', 'ki', 'esperas'])}
      ${this.fila('Nivel', 'heroeNivel', [1, 5, 10, 15, 20, HEROE.nivelMax].map((n) => [n, n]), h.nivel)}
      ${this.fila('Clase', 'clase', Object.entries(VOCACIONES).map(([id, v]) => [id, v.nombres[h.sexo ?? 'el']]), h.vocacion)}
      ${this.fila('Poderes', 'brasas', hasta(5).map((n) => [n, n]), h.brasas)}
      ${this.fila('Alas', 'alas', [[0, 'No'], ...hasta(HEROE.alas.aguante.length, 1).map((n) => [n, n])], h.alas ? nivelAlas(h) : 0)}
      <h3>Equipo entero</h3>
      ${this.fila('Nivel', 'ropa', hasta(HEROE.grados.length, 1).map((n) => [n, n]), this.ropa.grado, 'data-v="grado"')}
      ${this.fila('Magia', 'ropa', HEROE.magias.map((m, i) => [i, m.nombre]), this.ropa.magia, 'data-v="magia"')}
      ${this.fila('Fusión', 'ropa', hasta(5).map((n) => [n, n ? `+${n}` : 'No']), this.ropa.fusion, 'data-v="fusion"')}
      <div class="juntos"><button data-hacer="vestir">Ponerle ese equipo</button><button data-hacer="olvidar">Elegir de nuevo sus poderes</button></div>
      <h3>Darle</h3><div class="juntos"><button data-hacer="bombas">Bombas de luz</button><button data-hacer="esencias">Esencias</button><button data-hacer="llamas">Altar y llamas</button></div>`;
  }

  monstruos() {
    const m = this.monstruo;
    const va = Boolean(this.partida.soltando);
    return `<div class="juntos"><button data-hacer="soltar" class="${va ? 'activo' : ''}">${va ? 'Tocá el mapa: caen ahí' : `Soltar ${ENEMIGOS[m.tipo].nombre}`}</button><button data-hacer="limpiar">Borrar a todos</button></div>
      ${this.fila('Cuántos', 'bichos', [1, 5, 10, 30, 80].map((n) => [n, n]), m.cuantos, 'data-v="cuantos"')}
      ${this.fila('Fuerza', 'bichos', [1, 5, 10, 20, 30, 40].map((n) => [n, n]), m.nivel, 'data-v="nivel"')}
      ${this.llaves(['calma'])}
      <h3>Cuál</h3><div class="juntos">${D.SOLTABLES.map((t) => `<button data-hacer="bicho" data-v="${t}" class="${t === m.tipo ? 'activo' : ''}">${ENEMIGOS[t].nombre}</button>`).join('')}</div>
      <p>Los que vuelan se van si el héroe no está volando.</p>`;
  }

  mundoHtml() {
    return `${this.llaves(['recursos', 'obras', 'luz'])}
      <h3>Mejoras</h3><div class="juntos"><button data-hacer="arbol" data-n="1">Árbol completo</button><button data-hacer="arbol" data-n="0">Árbol vacío</button></div>
      <h3>Núcleo</h3><div class="juntos"><button data-hacer="carga">Darle una carga</button><button data-hacer="dioses">Los poderes de dios</button></div>
      <h3>Historia</h3><div class="juntos"><button data-hacer="mision">Dar por cumplida esta misión</button></div>
      <p>Para saltar a otra parte de la historia: Menú, Modo desarrollador.</p>`;
  }
}
