// CreaPlástica Studio · Moda 3D · maniquíes disponibles
// Rubén López Fernández · CC BY-NC-SA 4.0
// «basico»: maniquí geométrico propio. «realista»: cuerpo aportado para CreaPlástica, con campo de distancias precalculado.
export const MANIQUIES = {
  basico: {t: 'Básico'},
  realista: {
    t: 'Realista', glb: 'maniquies/realista.glb?v=1', sdfUrl: 'maniquies/realista-sdf.bin?v=1',
    sdf: null, SDFMETA: {lo: [-0.57513, -0.05626, -0.20362], paso: 0.012, dims: [97, 157, 40]},
    alturas: [0, .83, .88, 1.14, 1.31, 1.52, 1.56, 1.76],
    medidas: {pecho: 88, cintura: 68, cadera: 98, hombro: 18, talle: 37},
    zc: .015,
    brazos: [[[.18, 1.405, -.05], [.52, 1.0, 0], .05, .03], [[-.18, 1.405, -.05], [-.52, 1.0, 0], .05, .03]],
    piernas: [[[.104, .8, .005], [.156, .1, -.085], .085, .035], [[-.104, .8, .005], [-.156, .1, -.085], .085, .035]],
    cabeza: [[0, 1.66, .03], .1]
  }
};
export async function cargarManiqui(id, leer) {
  const d = MANIQUIES[id]; if (!d || id === 'basico' || d.sdf) return d;
  const buf = await leer(d.sdfUrl);
  d.sdf = {...d.SDFMETA, data: new Int8Array(buf)};
  return d;
}
