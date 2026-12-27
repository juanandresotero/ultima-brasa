// La cárcel del episodio 2 con los ojos del héroe: muros de bloques con celdas y antorchas, lo que quedó tirado en las losas, y las
// formas de los portones, los espejos, los capullos y la celda del medio.
import { ENEMIGOS } from '../datos.js';
import { fijo } from './base.js';
import { tono } from './malla.js';

export const ALTO_MURO = 2.9;
const PIEDRA = 0x8a8d99;
const HIERRO = 0x7d8592;
const FIERRO = 0x4a505c; // el de los portones: más oscuro que la piedra
const BRONCE = 0xd8a840;
const LADOS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const TAU = Math.PI * 2;
const enRonda = (n, r, f, giro = 0) => { for (let i = 0; i < n; i++) { const a = giro + (i / n) * TAU; f(Math.cos(a) * r, Math.sin(a) * r, i, a); } };

/** Una casilla de muro. `libre(x, y)`: si ahí hay pasillo. `muros` lleva la textura de bloques; `m`, los fierros y los marcos. */
export function muro3D(muros, m, x, y, libre) {
  const tinte = tono(PIEDRA, 0.9 + fijo(x, y, 560) * 0.16);
  const [x0, x1, z0, z1, H] = [x - 0.5, x + 0.5, y - 0.5, y + 0.5, ALTO_MURO];
  muros.cara([[x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1]], tono(tinte, 0.7), [x, 0, y]);
  LADOS.forEach(([dx, dz], i) => {
    if (!libre(x + dx, y + dz)) return;
    /** Un punto de la pared: `u` a lo largo, de -0.5 a 0.5; `h` de alto; `s` cuánto sale hacia el pasillo. */
    const en = (u, h, s = 0) => [x + dx * (0.5 + s) - dz * u, h, y + dz * (0.5 + s) + dx * u];
    const [abajo, arriba] = [tono(tinte, 0.62), tono(tinte, 1.05)];
    muros.tri(en(-0.5, 0), en(0.5, 0), en(0.5, H), [abajo, abajo, arriba], [x, 1, y]);
    muros.tri(en(-0.5, 0), en(0.5, H), en(-0.5, H), [abajo, arriba, arriba], [x, 1, y]);
    m.prisma([en(-0.5, H - 0.12), en(0.5, H - 0.12), en(0.5, H - 0.12, 0.12), en(-0.5, H - 0.12, 0.12)], [en(-0.5, H + 0.14), en(0.5, H + 0.14), en(0.5, H + 0.14, 0.12), en(-0.5, H + 0.14, 0.12)], tono(PIEDRA, 1.05));
    m.prisma([en(-0.5, 0), en(0.5, 0), en(0.5, 0, 0.09), en(-0.5, 0, 0.09)], [en(-0.5, 0.22), en(0.5, 0.22), en(0.5, 0.18, 0.05), en(-0.5, 0.18, 0.05)], tono(PIEDRA, 0.7));
    const suerte = fijo(x * 4 + i, y * 4, 561);
    if (suerte < 0.24) celda(m, en, suerte, x, y);
    else if (suerte < 0.3) antorcha(m, en);
    else if (suerte < 0.37) for (const u of [-0.2, 0.18]) { m.viga(en(u, 2, 0.04), en(u, 1.15 + u, 0.05), 0.035, HIERRO); m.viga(en(u - 0.08, 1.1 + u, 0.06), en(u + 0.08, 1.1 + u, 0.06), 0.06, tono(HIERRO, 0.8)); }
  });
}

function celda(m, en, suerte, x, y) {
  const [A, H, Y] = [0.4, 2.1, [0]];
  const negro = m.luces; // sin luz propia ni ajena: un pozo
  negro.cara([en(-A, Y[0], 0.012), en(A, Y[0], 0.012), en(A, H, 0.012), en(-A, H, 0.012)], 0x030306, en(0, 1, -9));
  for (const u of [-A - 0.04, A + 0.04]) m.viga(en(u, 0, 0.05), en(u, H, 0.05), 0.13, tono(PIEDRA, 0.8));
  m.viga(en(-A - 0.1, H + 0.04, 0.05), en(A + 0.1, H + 0.04, 0.05), 0.18, tono(PIEDRA, 0.95));
  for (let k = 0; k < 5; k++) { const u = -A + 0.08 + (k / 4) * (A * 2 - 0.16); m.viga(en(u, 0, 0.07), en(u, H, 0.07), 0.035, HIERRO); }
  for (const h of [0.55, 1.5]) m.viga(en(-A, h, 0.07), en(A, h, 0.07), 0.045, HIERRO);
  if (suerte < 0.05) for (const u of [-0.07, 0.07]) negro.bola(...en(u, 1.05 + fijo(x, y, 562) * 0.4, 0.02), 0.024, 0xff6a3a, 7);
  else if (suerte < 0.12) { m.bola(...en(0.18, 0.1, 0.13), 0.1, 0xcfc8b0, 7); m.viga(en(-0.2, 0.04, 0.14), en(0.05, 0.06, 0.2), 0.045, 0xcfc8b0); }
}

function antorcha(m, en) {
  m.viga(en(0, 1.35, 0.03), en(0, 1.75, 0.2), 0.07, 0x5a3f2a); m.viga(en(-0.09, 1.5, 0.08), en(0.09, 1.5, 0.08), 0.06, HIERRO);
  const [x, y, z] = en(0, 1.74, 0.2);
  m.luces.cristal(x, y, z, 0.085, 0.36, 0xff8a2a); m.luces.cristal(x, y + 0.02, z, 0.045, 0.22, 0xffe2a1);
}

// ---------- Lo que quedó tirado ----------
const hueso = (m, x, z, s) => { m.viga([x - 0.16 * s, 0.03, z], [x + 0.14 * s, 0.03, z + 0.08 * s], 0.045 * s, 0xcfc8b0); m.viga([x, 0.03, z - 0.12 * s], [x + 0.08 * s, 0.05, z + 0.16 * s], 0.04 * s, 0xb9b29b); };
const craneo = (m, x, z, s) => { m.bola(x, 0.1 * s, z, 0.11 * s, 0xcfc8b0, 8, 0.9); for (const l of [-1, 1]) m.bola(x + 0.085 * s, 0.11 * s, z + l * 0.04 * s, 0.028 * s, 0x15141a, 6); hueso(m, x - 0.2 * s, z + 0.15 * s, s); };
const paja = (m, x, z, s) => { for (let k = 0; k < 16; k++) { const [a, r] = [k * 2.4, (0.1 + fijo(k, 1, 563) * 0.28) * s]; const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r]; m.viga([px - Math.cos(a * 3) * 0.14, 0.025, pz - Math.sin(a * 3) * 0.14], [px + Math.cos(a * 3) * 0.14, 0.05, pz + Math.sin(a * 3) * 0.14], 0.018, [0xb0944e, 0x8a7440, 0xc8a860][k % 3]); } };
const cascote = (m, x, z, s) => { for (const [dx, dz, w, h] of [[0, 0, 0.3, 0.16], [0.26, 0.1, 0.2, 0.12], [-0.1, 0.26, 0.17, 0.1]]) m.caja(x + dx * s, 0, z + dz * s, w * s, h * s, w * 0.7 * s, tono(PIEDRA, 0.72 + dz)); };
const balde = (m, x, z, s) => { m.tronco(x, 0, z, 0.13 * s, 0.17 * s, 0.3 * s, 0x6b5138, 9, 0x1d2a30); for (const h of [0.07, 0.22]) m.aro(x, h * s, z, 0.155 * s, 0.02, HIERRO, 9); };
const cadena = (m, x, z, s) => { for (let k = 0; k < 6; k++) m.aro(x + k * 0.075 * s, 0.03, z + Math.sin(k) * 0.05, 0.04 * s, 0.018, HIERRO, 6); m.aro(x - 0.09 * s, 0.04, z, 0.085 * s, 0.03, tono(HIERRO, 0.8), 8); };
const TIRADO = [hueso, craneo, paja, cascote, balde, cadena, cascote, paja];
/** Lo que hay en una casilla del piso: una forma, o nada. */
export const adorno3D = (x, y) => (fijo(x, y, 2) < 0.085 ? TIRADO[Math.floor(fijo(x, y, 3) * TIRADO.length)] : null);

// ---------- Las formas sueltas ----------
const cuerpoEspejo = (m) => { m.tronco(0, 0, 0, 0.42, 0.36, 0.16, PIEDRA, 8); for (const l of [-1, 1]) m.viga([0, 0.14, l * 0.32], [0, 1.15, l * 0.5], 0.08, BRONCE); m.viga([0, 0.14, 0], [0, 0.6, 0], 0.11, BRONCE); m.aro(0, 1.15, 0, 0.47, 0.09, BRONCE, 18, 'x'); m.rollo([-0.05, 1.15, 0], [-0.02, 1.15, 0], 0.44, 0.44, 0x6a5428, 0x6a5428, 18); };
const brilloEspejo = (tinte) => (m) => m.rollo([-0.01, 1.15, 0], [0.03, 1.15, 0], 0.42, 0.4, tinte, tinte, 18);
const seda = 0xcfc8dc;
const capullo = (vive) => ({
  cuerpo(m) {
    const t = vive ? seda : 0x6b6675;
    m.bola(0, 0.85, 0, 0.42, t, 12, 1.9); for (let k = 0; k < 6; k++) m.aro(0, 0.35 + k * 0.2, 0, 0.42 * Math.sin(0.55 + k * 0.42), 0.035, tono(t, 0.75), 12);
    for (const [dx, dz] of [[0.7, 0.3], [-0.6, 0.5], [0.2, -0.8], [-0.4, -0.6]]) m.viga([dx * 0.3, 1.4, dz * 0.3], [dx * 1.2, 2.9, dz * 1.2], 0.025, t);
    for (const [dx, dz] of [[0.7, -0.4], [-0.7, 0.1]]) m.viga([dx * 0.4, 0.4, dz * 0.4], [dx * 1.2, 0.02, dz * 1.2], 0.025, t);
  },
  ...(vive && { brillo(m) { enRonda(4, 0.4, (x, z) => m.bola(x, 0.95, z, 0.1, 0xff9d3c, 8)); } }),
});
const RADIO = ENEMIGOS.eterna.adentro + 0.7;
export const CARCEL_3D = {
  porton: { cuerpo(m) { for (let k = 0; k < 3; k++) { const u = -0.333 + k * 0.333; m.viga([0, 0, u], [0, 2.75, u], 0.075, FIERRO); m.viga([0, 2.75, u], [0, 3, u], 0.1, FIERRO, 0.005); } for (const h of [0.35, 1.35, 2.35]) m.viga([0, h, -0.5], [0, h, 0.5], 0.11, tono(FIERRO, 0.8)); } },
  cerradura: { cuerpo(m) { m.caja(0, 1.05, 0, 0.42, 0.5, 0.42, BRONCE); }, brillo(m) { for (const [x, z] of [[0.215, 0], [-0.215, 0], [0, 0.215], [0, -0.215]]) m.bola(x, 1.33, z, 0.05, 0xff4a34, 7); } },
  espejoQuieto: { cuerpo: cuerpoEspejo, brillo: brilloEspejo(0x7fa4ac) },
  espejoVivo: { cuerpo: cuerpoEspejo, brillo: brilloEspejo(0xffe9b0) },
  capullo: capullo(true), capulloApagado: capullo(false),
  capulloAbierto: { cuerpo(m) { enRonda(9, 0.36, (x, z, i) => m.viga([x, 0, z], [x * 1.3, 0.25 + (i % 3) * 0.16, z * 1.3], 0.16, seda, 0.02)); } },
  celdaRota: { cuerpo(m) { enRonda(26, RADIO, (x, z, i, a) => { const h = 0.4 + fijo(i, 1, 550) * 0.8; m.viga([x, 0, z], [x + Math.cos(a) * h * 0.7, h, z + Math.sin(a) * h * 0.7], 0.1, HIERRO); }); m.aro(0, 0.03, 0, RADIO, 0.18, tono(PIEDRA, 0.7), 26); } },
  celdaCerrada: {
    cuerpo(m) { enRonda(26, RADIO, (x, z) => m.viga([x, 0, z], [x, 4.4, z], 0.1, 0xa88a58)); m.tronco(0, 0, 0, 1.1, 0.4, 1.7, 0x160c24, 14); m.bola(0, 1.95, 0, 0.55, 0x1c1030, 12, 1.1); },
    brillo(m) { for (const h of [0.05, 2.2, 4.4]) m.aro(0, h, 0, RADIO, 0.1, 0xffb658, 26); enRonda(3, 0.5, (x, z) => m.bola(x, 1.98, z, 0.1, 0xff4a34, 8)); },
  },
};

/** Si el portón va de oeste a este: las barras siguen el ancho del pasillo. */
const alLargo = (casillas) => { const ancho = (eje) => Math.max(...casillas.map((c) => c[eje])) - Math.min(...casillas.map((c) => c[eje])); return ancho('x') > ancho('y'); };
/** Las piezas de la cárcel que tienen que estar puestas ahora. `suelto(que, lugar, luz, id, giro)`. */
export function ponerCarcel(estado, suelto) {
  for (const p of estado.puertas ?? []) if (!p.abierta) { const cruza = alLargo(p.casillas); for (const c of p.casillas) suelto('porton', c, null, 'porton', cruza ? Math.PI / 2 : 0); suelto('cerradura', p.casillas[p.casillas.length >> 1], [0xff6a4a, 4, 0.8, 1.3]); }
  const turno = (estado.espejos ?? []).findIndex((m) => !m.puesto);
  for (const [i, m] of (estado.espejos ?? []).entries()) {
    const vivo = m.puesto || i === turno;
    // Mientras gira se rehace de a pasitos: el paso va en su nombre.
    suelto(vivo ? 'espejoVivo' : 'espejoQuieto', m, vivo && [0xffd890, 6, 1.4, 1.2], `espejo-${Math.round(m.giro * 20)}`, -m.giro);
  }
  for (const c of estado.atrapados ?? []) suelto(c.salvado ? 'capulloAbierto' : c.queda ? 'capullo' : 'capulloApagado', c, !c.salvado && c.queda > 0 && [0xff9d3c, 4.5, 1.3, 1]);
  if (estado.episodio === 2 && estado.lugares?.eterna) suelto(estado.encerrada ? 'celdaCerrada' : 'celdaRota', estado.lugares.eterna, estado.encerrada && [0xffb658, 12, 1.6, 2.5]);
}
