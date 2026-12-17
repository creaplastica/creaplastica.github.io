// CreaPlástica Studio · Moda 3D · maniquí, malla de las piezas y simulación de tela (XPBD con pasos pequeños)
// Rubén López Fernández · CC BY-NC-SA 4.0
import {tramoLen, tramoMuestras} from './patrones.js?v=2';

/* ---------------- maniquí (metros, y hacia arriba) ---------------- */
// perfil del tronco: altura, semieje x, semieje z
const PERFIL = [[.72, .15, .12], [.78, .165, .128], [.86, .178, .134], [.93, .176, .132], [1.0, .142, .104], [1.04, .136, .1], [1.1, .142, .106], [1.18, .156, .118], [1.25, .166, .13], [1.32, .166, .122], [1.38, .172, .11], [1.42, .172, .095], [1.45, .14, .08], [1.475, .085, .07], [1.5, .062, .062], [1.58, .055, .057]];
// alturas de referencia del maniquí básico; los demás maniquíes dicen dónde caen las suyas
const ALTURAS_BASE = [0, .78, .9, 1.04, 1.3, 1.45, 1.5, 1.77];
function mapa(ys) { return y => { const A = ALTURAS_BASE, B = ys; if (y <= A[0]) return y - A[0] + B[0]; for (let i = 1; i < A.length; i++) if (y <= A[i] || i === A.length - 1) { const t = (y - A[i - 1]) / (A[i] - A[i - 1]); return B[i - 1] + (B[i] - B[i - 1]) * t; } return y; }; }
export const MEDIDAS_BASE = {pecho: 92, cintura: 74, cadera: 100, hombro: 19};
export function maniqui(k, def) {
  if (def) {   // maniquí a partir de una malla: colisión con su campo de distancias
    const zc = def.zc || 0, sc = (p, r0, r1) => [[p[0][0] * k, p[0][1], zc + (p[0][2] - zc) * k], [p[1][0] * k, p[1][1], zc + (p[1][2] - zc) * k], r0 * k, r1 * k];
    return {k, def, sdf: def.sdf, zc, mapY: mapa(def.alturas), medidas: def.medidas,
      brazos: def.brazos.map(b => sc(b, b[2], b[3])), piernas: def.piernas.map(b => sc(b, b[2], b[3])), cabeza: [def.cabeza[0], def.cabeza[1]]};
  }
  const prof = PERFIL.map(([y, a, b]) => [y, a * k, b * k]);
  const sx = .205 * k;
  return {
    k, prof, zc: 0, mapY: y => y, medidas: MEDIDAS_BASE,
    piernas: [[[.085 * k, .8, 0], [.095 * k, .06, 0], .074 * k, .046 * k], [[-.085 * k, .8, 0], [-.095 * k, .06, 0], .074 * k, .046 * k]],
    brazos: [[[sx, 1.405, 0], [.43 * k, .98, .02], .047 * k, .032 * k], [[-sx, 1.405, 0], [-.43 * k, .98, .02], .047 * k, .032 * k]],
    cabeza: [[0, 1.67, .01], .1]
  };
}
/* campo de distancias (Int8 en mm, x más rápido) con interpolación trilineal y gradiente */
function sdfEn(man, x, y, z, out) {
  const S = man.sdf, k = man.k, zc = man.zc, P = S.paso, [nx, ny, nz] = S.dims;
  let fx = (x / k - S.lo[0]) / P, fy = (y - S.lo[1]) / P, fz = (zc + (z - zc) / k - S.lo[2]) / P;
  if (fx < 0 || fy < 0 || fz < 0 || fx >= nx - 1 || fy >= ny - 1 || fz >= nz - 1) return false;
  const ix = fx | 0, iy = fy | 0, iz = fz | 0; fx -= ix; fy -= iy; fz -= iz;
  const D = S.data, sx = 1, sy = nx, sz = nx * ny, i = ix + iy * sy + iz * sz;
  const c000 = D[i], c100 = D[i + sx], c010 = D[i + sy], c110 = D[i + sx + sy], c001 = D[i + sz], c101 = D[i + sx + sz], c011 = D[i + sy + sz], c111 = D[i + sx + sy + sz];
  const x00 = c000 + (c100 - c000) * fx, x10 = c010 + (c110 - c010) * fx, x01 = c001 + (c101 - c001) * fx, x11 = c011 + (c111 - c011) * fx;
  const y0 = x00 + (x10 - x00) * fy, y1 = x01 + (x11 - x01) * fy;
  out[0] = (y0 + (y1 - y0) * fz) * .001 * k;
  const gx = ((c100 - c000) * (1 - fy) + (c110 - c010) * fy) * (1 - fz) + ((c101 - c001) * (1 - fy) + (c111 - c011) * fy) * fz;
  const gy = (x10 - x00) * (1 - fz) + (x11 - x01) * fz, gz = y1 - y0;
  const l = Math.hypot(gx / k, gy, gz / k) || 1; out[1] = gx / k / l; out[2] = gy / l; out[3] = gz / k / l;
  return true;
}
/* distancia aproximada al cuerpo (para apilar capas de ropa) */
const _o = [0, 0, 0, 0];
export function cuerpoDist(man, x, y, z, out) {
  if (man.sdf) { if (!sdfEn(man, x, y, z, out)) { out[0] = 1; return out; } return out; }
  let best = 1e9;
  const pf = perfilEn(man.prof, y);
  if (pf) { const e = Math.sqrt((x / pf[0]) ** 2 + (z / pf[1]) ** 2), r = Math.sqrt(pf[0] * pf[1]), d = (e - 1) * r; if (d < best) { best = d; const l = Math.hypot(x / (pf[0] * pf[0]), z / (pf[1] * pf[1])) || 1; out[1] = x / (pf[0] * pf[0]) / l; out[2] = 0; out[3] = z / (pf[1] * pf[1]) / l; } }
  for (const [A, B, r0, r1] of man.piernas.concat(man.brazos)) {
    const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l2 = dot(ab, ab); let t = ((x - A[0]) * ab[0] + (y - A[1]) * ab[1] + (z - A[2]) * ab[2]) / l2; t = Math.max(0, Math.min(1, t));
    const cx = x - A[0] - ab[0] * t, cy = y - A[1] - ab[1] * t, cz = z - A[2] - ab[2] * t, dd = Math.hypot(cx, cy, cz), d = dd - (r0 + (r1 - r0) * t);
    if (d < best && dd > 1e-6) { best = d; out[1] = cx / dd; out[2] = cy / dd; out[3] = cz / dd; }
  }
  { const [H, r] = man.cabeza, dx = x - H[0], dy = y - H[1], dz = z - H[2], dd = Math.hypot(dx, dy, dz), d = dd - r; if (d < best && dd > 1e-6) { best = d; out[1] = dx / dd; out[2] = dy / dd; out[3] = dz / dd; } }
  out[0] = best; return out;
}
function perfilEn(prof, y) {
  if (y <= prof[0][0] || y >= prof[prof.length - 1][0]) return null;
  let i = 1; while (prof[i][0] < y) i++;
  const [y0, a0, b0] = prof[i - 1], [y1, a1, b1] = prof[i], t = (y - y0) / (y1 - y0);
  return [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, (a1 - a0) / (y1 - y0), (b1 - b0) / (y1 - y0)];
}

/* ---------------- malla de una prenda ---------------- */
// devuelve {N, pos, prev, vel, w, uv, piezas:[{tri, idx (vértices), uv}], stretch, bend, seams}
export function construir(prenda, h, man) {
  const {pieces} = prenda, seams = prenda.seams || [];
  // número de muestras por tramo (las costuras comparten número)
  const nseg = pieces.map(p => p.pts.map((_, k) => Math.max(1, Math.ceil(tramoLen(p, k) / h))));
  seams.forEach(s => { const n = Math.max(nseg[s.a[0]][s.a[1]], nseg[s.b[0]][s.b[1]]); nseg[s.a[0]][s.a[1]] = nseg[s.b[0]][s.b[1]] = n; });
  const P = [], UV = [], PIECE = [], out = [];
  const segIdx = [];
  pieces.forEach((p, pi) => {
    const base = P.length / 3, bnd = [], bndIdx = [], sIdx = [];
    p.pts.forEach((_, k) => {
      const m = tramoMuestras(p, k, nseg[pi][k]);
      const list = [];
      for (let j = 0; j < m.length; j++) {
        if (j === m.length - 1) { list.push(-1); continue; }       // el último es el primero del tramo siguiente
        list.push(bnd.length); bnd.push(m[j]);
      }
      sIdx.push(list);
    });
    sIdx.forEach((L, k) => { L[L.length - 1] = sIdx[(k + 1) % sIdx.length][0]; });
    // puntos interiores en rejilla triangular
    const xs = bnd.map(q => q[0]), ys = bnd.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const inner = [], dy = h * .866;
    for (let y = y0 + dy * .5, r = 0; y < y1; y += dy, r++) for (let x = x0 + (r % 2 ? h * .5 : 0); x < x1; x += h) {
      if (dentro([x, y], bnd) && distBorde([x, y], bnd) > h * .55) inner.push([x, y]);
    }
    const all = bnd.concat(inner), coords = new Float64Array(all.length * 2);
    all.forEach((q, i) => { coords[i * 2] = q[0]; coords[i * 2 + 1] = q[1]; });
    const d = new window.Delaunator(coords), tri = [];
    for (let t = 0; t < d.triangles.length; t += 3) {
      const a = d.triangles[t], b = d.triangles[t + 1], c = d.triangles[t + 2];
      const cx = (all[a][0] + all[b][0] + all[c][0]) / 3, cy = (all[a][1] + all[b][1] + all[c][1]) / 3;
      if (!dentro([cx, cy], bnd)) continue;
      // descarta triángulos que unen dos puntos de borde no consecutivos atravesando una entrada
      const e = [[a, b], [b, c], [c, a]].some(([u, v]) => u < bnd.length && v < bnd.length && Math.abs(u - v) > 1 && Math.abs(u - v) < bnd.length - 1 && !dentro([(all[u][0] + all[v][0]) / 2, (all[u][1] + all[v][1]) / 2], bnd));
      if (e) continue;
      tri.push(base + a, base + c, base + b);
    }
    all.forEach(q => { const w = colocar(p.place, q[0], q[1], man); P.push(w[0], w[1], w[2]); UV.push(q[0] / 100, q[1] / 100); PIECE.push(pi); });
    segIdx.push(sIdx.map(L => L.map(i => base + i)));
    out.push({tri, base, n: all.length, bnd: bnd.length});
  });
  const N = P.length / 3, pos = new Float32Array(P), w = new Float32Array(N);
  // masas por área (se asignan al definir el tejido)
  const area = new Float32Array(N);
  out.forEach(o => { for (let t = 0; t < o.tri.length; t += 3) { const [a, b, c] = [o.tri[t], o.tri[t + 1], o.tri[t + 2]]; const A = Math.abs((UV[b * 2] - UV[a * 2]) * (UV[c * 2 + 1] - UV[a * 2 + 1]) - (UV[c * 2] - UV[a * 2]) * (UV[b * 2 + 1] - UV[a * 2 + 1])) / 2; area[a] += A / 3; area[b] += A / 3; area[c] += A / 3; } });
  // aristas (estirado) y pares opuestos (flexión)
  const ek = new Map(), st = [], bd = [];
  out.forEach(o => { for (let t = 0; t < o.tri.length; t += 3) { const v = [o.tri[t], o.tri[t + 1], o.tri[t + 2]];
    for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3], c = v[(e + 2) % 3], key = a < b ? a * 1e6 + b : b * 1e6 + a;
      const prev = ek.get(key); if (prev === undefined) { ek.set(key, c); st.push(a, b); } else if (prev >= 0) { bd.push(prev, c); ek.set(key, -1); } } } });
  const rest = (arr, uv) => { const r = new Float32Array(arr.length / 2); for (let i = 0; i < r.length; i++) { const a = arr[i * 2], b = arr[i * 2 + 1]; r[i] = Math.hypot(uv[a * 2] - uv[b * 2], uv[a * 2 + 1] - uv[b * 2 + 1]); } return r; };
  // pretina: el borde de la cintura no da de sí aunque el tejido sea elástico
  const pe = []; (prenda.pretina || []).forEach(([pi, k]) => { const L = segIdx[pi] && segIdx[pi][k]; if (!L) return; for (let j = 0; j < L.length - 1; j++) pe.push(L[j], L[j + 1]); });
  // costuras: pares de vértices
  const sw = [];
  const d3 = (i, j) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]);
  seams.forEach(s => { if (!segIdx[s.a[0]] || !segIdx[s.b[0]] || !segIdx[s.a[0]][s.a[1]] || !segIdx[s.b[0]][s.b[1]]) return;
    const A = segIdx[s.a[0]][s.a[1]], B = segIdx[s.b[0]][s.b[1]].slice();
    let rev = s.rev; if (rev === undefined) { const a0 = A[0], a1 = A[A.length - 1], b0 = B[0], b1 = B[B.length - 1]; rev = d3(a0, b0) + d3(a1, b1) > d3(a0, b1) + d3(a1, b0); }   // sentido automático
    if (rev) B.reverse(); for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) sw.push(A[i], B[i]); });
  // une los pares repetidos (esquinas que caen en dos costuras)
  return {N, pos, prev: new Float32Array(pos), vel: new Float32Array(N * 3), w, area, uv: new Float32Array(UV), piece: PIECE, piezas: out,
    st: new Uint32Array(st), stR: rest(st, UV), bd: new Uint32Array(bd), bdR: rest(bd, UV), sw: new Uint32Array(sw), segIdx, pinned: new Set(), agarre: (() => { const A = new Uint8Array(N); (prenda.pretina || []).forEach(([pi, k]) => segIdx[pi] && segIdx[pi][k] && segIdx[pi][k].forEach(i => A[i] = 1)); return A; })(),
    pe: new Uint32Array(pe), peR: rest(pe, UV)};
}
function dentro(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function distBorde(p, poly) { let m = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l; t = Math.max(0, Math.min(1, t)); m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)); } return m; }

/* colocación inicial de cada pieza alrededor del cuerpo */
function colocar(pl, u, v, man) {
  const k = man.k; u -= pl.u0 || 0; v -= pl.v0 || 0;
  const Y = y => man.mapY(y);
  if (pl.type === 'tronco') { const R = pl.R * k, a = pl.ang + (u / 100) / R; return [R * Math.sin(a), Y(pl.y) + v / 100, (man.zc || 0) + R * Math.cos(a)]; }
  if (pl.type === 'plano') { const s = pl.lado; return [s * u / 100, Y(pl.y) + .02, (man.zc || 0) - s * v / 100]; }
  if (pl.type === 'cono') {   // sector de círculo colgado como un cono (falda de vuelo)
    const r = Math.hypot(u, v) / 100, th = Math.atan2(v, u) * 180 / Math.PI, d = ((th - 270 + 540) % 360) - 180;
    const al = 32 * Math.PI / 180, r1 = pl.r1 / 100, rho0 = 2 * r1 * pl.a / 360, rho = rho0 + (r - r1) * Math.sin(al);
    const phi = (pl.lado > 0 ? 0 : Math.PI) + d / (pl.a / 2) * Math.PI / 2;
    return [rho * Math.sin(phi), Y(pl.y) + .01 - (r - r1) * Math.cos(al), (man.zc || 0) + rho * Math.cos(phi)];
  }
  if (pl.type === 'pierna') {   // pernera: cilindro vertical alrededor de la pierna
    const P = man.piernas[pl.lado > 0 ? 0 : 1], R = pl.R * k, a = pl.ang + (u / 100) / R, y = Y(pl.y) + v / 100;
    const t = Math.max(0, Math.min(1, (P[0][1] - y) / (P[0][1] - P[1][1]))), cx = P[0][0] + (P[1][0] - P[0][0]) * t * .6, cz = P[0][2] + (P[1][2] - P[0][2]) * t * .6;
    return [cx + R * Math.sin(a), y, cz + R * Math.cos(a)];
  }
  if (pl.type === 'brazo') {
    const [S, W] = man.brazos[pl.lado > 0 ? 0 : 1], d = norm(sub(W, S)), up = [0, 1, 0];
    const e1 = norm(sub(up, mul(d, dot(up, d)))); let e2 = cross(d, e1); if (e2[2] < 0) e2 = mul(e2, -1);
    const Ra = (pl.R || .075) * k, a = (u / 100) / Ra, along = -v / 100 - .02;
    return add(add(S, mul(d, along)), add(mul(e1, Ra * Math.cos(a)), mul(e2, Ra * Math.sin(a))));
  }
  return [u / 100, v / 100, .3];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/* ---------------- tejidos ---------------- */
export const TEJIDOS = {
  algodon: {t: 'Algodón', gsm: 150, st: .002, bd: 6, fr: .35},
  seda: {t: 'Seda', gsm: 70, st: .002, bd: 60, fr: .12},
  vaquero: {t: 'Vaquero', gsm: 380, st: 0, bd: 1.2, fr: .5},
  punto: {t: 'Punto elástico', gsm: 200, st: .25, bd: 12, fr: .4},
  lana: {t: 'Lana', gsm: 320, st: .02, bd: 3, fr: .5},
  cuero: {t: 'Cuero', gsm: 700, st: 0, bd: .3, fr: .6}
};
export function aplicarTejido(c, tej) {
  for (let i = 0; i < c.N; i++) { const m = Math.max(1e-5, c.area[i] * tej.gsm / 1000); c.w[i] = c.pinned.has(i) ? 0 : 1 / m; }
  c.tej = tej;
}

/* ---------------- simulación ---------------- */
export function paso(c, man, frameDt, opts) {
  const sub = opts.sub || 10, dt = frameDt / sub, g = -9.81, pos = c.pos, prev = c.prev, vel = c.vel, w = c.w, N = c.N, tej = c.tej;
  const aS = tej.st, aB = tej.bd, zip = opts.zip, gs = opts.gscale ?? 1, damp = 1 - (opts.damp ?? .004);
  const hit = c.hit || (c.hit = new Uint8Array(N));
  for (let s = 0; s < sub; s++) {
    for (let i = 0; i < N; i++) { if (!w[i]) { prev[i * 3] = pos[i * 3]; prev[i * 3 + 1] = pos[i * 3 + 1]; prev[i * 3 + 2] = pos[i * 3 + 2]; continue; }
      vel[i * 3 + 1] += g * gs * dt; prev[i * 3] = pos[i * 3]; prev[i * 3 + 1] = pos[i * 3 + 1]; prev[i * 3 + 2] = pos[i * 3 + 2];
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt; }
    dist(pos, w, c.st, c.stR, aS, 1e9);
    dist(pos, w, c.bd, c.bdR, aB, 1e9);
    const cer = c.cer || (c.cer = new Uint8Array(c.sw.length / 2));
    costuras(pos, w, c.sw, zip * dt, cer, false);
    if (opts.drag) { const i = opts.drag.i, t = opts.drag.t; pos[i * 3] = t[0]; pos[i * 3 + 1] = t[1]; pos[i * 3 + 2] = t[2]; }
    hit.fill(0); const lim = 1 + Math.max(.03, tej.st * 2);
    for (let it = 0; it < (opts.lim ?? 3); it++) { limite(pos, w, c.st, c.stR, lim); if (c.pe.length) limite(pos, w, c.pe, c.peR, 1.02); costuras(pos, w, c.sw, 0, cer, true); colisiones(pos, N, man, hit, opts.grosor || .004, it === (opts.lim ?? 3) - 1 ? prev : null, tej.fr * (opts.roce ?? 1), c.agarre); }
    if (opts.capas && opts.capas.length) capasCol(pos, N, man, opts.capas, hit);
    for (let i = 0; i < N; i++) { if (!w[i]) { vel[i * 3] = vel[i * 3 + 1] = vel[i * 3 + 2] = 0; continue; }
      const f = hit[i] ? (1 - tej.fr * .25) : 1;
      vel[i * 3] = (pos[i * 3] - prev[i * 3]) / dt * damp * f; vel[i * 3 + 1] = (pos[i * 3 + 1] - prev[i * 3 + 1]) / dt * damp * (hit[i] ? (1 - tej.fr * .1) : 1); vel[i * 3 + 2] = (pos[i * 3 + 2] - prev[i * 3 + 2]) / dt * damp * f; }
  }
}
function dist(pos, w, E, R, alpha, maxc) {
  for (let e = 0, n = R.length; e < n; e++) {
    const a = E[e * 2], b = E[e * 2 + 1], wa = w[a], wb = w[b], ws = wa + wb; if (!ws) continue;
    const dx = pos[b * 3] - pos[a * 3], dy = pos[b * 3 + 1] - pos[a * 3 + 1], dz = pos[b * 3 + 2] - pos[a * 3 + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l < 1e-9) continue;
    let C = l - R[e]; const lam = C / (ws * (1 + alpha)); let k = lam / l; if (k * l > maxc) k = maxc / l;
    pos[a * 3] += dx * k * wa; pos[a * 3 + 1] += dy * k * wa; pos[a * 3 + 2] += dz * k * wa;
    pos[b * 3] -= dx * k * wb; pos[b * 3 + 1] -= dy * k * wb; pos[b * 3 + 2] -= dz * k * wb;
  }
}
function limite(pos, w, E, R, f) {   // límite de estirado: el tejido no da más de sí
  for (let e = 0, n = R.length; e < n; e++) {
    const a = E[e * 2], b = E[e * 2 + 1], wa = w[a], wb = w[b], ws = wa + wb; if (!ws) continue;
    const dx = pos[b * 3] - pos[a * 3], dy = pos[b * 3 + 1] - pos[a * 3 + 1], dz = pos[b * 3 + 2] - pos[a * 3 + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz), m = R[e] * f;
    if (l <= m) continue; const k = (l - m) / (l * ws);
    pos[a * 3] += dx * k * wa; pos[a * 3 + 1] += dy * k * wa; pos[a * 3 + 2] += dz * k * wa;
    pos[b * 3] -= dx * k * wb; pos[b * 3 + 1] -= dy * k * wb; pos[b * 3 + 2] -= dz * k * wb;
  }
}
function costuras(pos, w, S, maxStep, cer, soloCerradas) {
  for (let e = 0, n = S.length / 2; e < n; e++) {
    if (soloCerradas && !cer[e]) continue;
    const a = S[e * 2], b = S[e * 2 + 1], wa = w[a], wb = w[b], ws = wa + wb; if (!ws) continue;
    let dx = pos[b * 3] - pos[a * 3], dy = pos[b * 3 + 1] - pos[a * 3 + 1], dz = pos[b * 3 + 2] - pos[a * 3 + 2]; const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (l < .006) cer[e] = 1;   // una vez cosida, la costura ya no se abre
    let k = 1; if (!cer[e] && l > maxStep && maxStep > 0) k = maxStep / l;   // cremallera: se cierra poco a poco
    const fa = wa / ws * k, fb = wb / ws * k;
    pos[a * 3] += dx * fa; pos[a * 3 + 1] += dy * fa; pos[a * 3 + 2] += dz * fa;
    pos[b * 3] -= dx * fb; pos[b * 3 + 1] -= dy * fb; pos[b * 3 + 2] -= dz * fb;
  }
}
function capsula(pos, i, A, B, r0, r1, th) {
  const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
  const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  let t = ((px - A[0]) * ab[0] + (py - A[1]) * ab[1] + (pz - A[2]) * ab[2]) / l2; t = Math.max(0, Math.min(1, t));
  const cx = A[0] + ab[0] * t, cy = A[1] + ab[1] * t, cz = A[2] + ab[2] * t, r = r0 + (r1 - r0) * t + th;
  const dx = px - cx, dy = py - cy, dz = pz - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (d < r && d > 1e-7) { const s = r / d; pos[i * 3] = cx + dx * s; pos[i * 3 + 1] = cy + dy * s; pos[i * 3 + 2] = cz + dz * s; return true; }
  return false;
}
function colisiones(pos, N, man, hit, th, prev, mu, agarre) {
  if (man.sdf) return colisionesSDF(pos, N, man, hit, th + .002, prev, mu, agarre);
  const prof = man.prof, [Hc, Hr] = man.cabeza;
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], h = 0;
    if (y < .001) { pos[i * 3 + 1] = y = .001; h = 1; }
    const pf = perfilEn(prof, y);
    if (pf) {
      const rx = pf[0] + th, rz = pf[1] + th, e = (x / rx) * (x / rx) + (z / rz) * (z / rz);
      if (e < 1) {
        // empuja según la normal de la superficie (incluye la pendiente de hombros y cadera)
        let nx = 2 * x / (rx * rx), nz = 2 * z / (rz * rz), ny = -2 * (x * x * pf[2] / (rx * rx * rx) + z * z * pf[3] / (rz * rz * rz));
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const se = Math.sqrt(e), depth = (1 - se) * Math.sqrt(rx * rz) * .9 + 1e-4;
        if (se < 1e-3) { nx = 0; nz = 1; ny = 0; }
        x += nx * depth; y += ny * depth; z += nz * depth;
        if (prev) {   // rozamiento: el desplazamiento tangencial pequeño se anula (la tela no resbala sola)
          let dx = x - prev[i * 3], dy = y - prev[i * 3 + 1], dz = z - prev[i * 3 + 2]; const dn = dx * nx + dy * ny + dz * nz;
          dx -= dn * nx; dy -= dn * ny; dz -= dn * nz; const dt = Math.hypot(dx, dy, dz), lim = agarre && agarre[i] ? 1 : mu * depth * 4;   // la pretina se agarra al cuerpo
          const f = dt <= lim ? 1 : lim / dt; x -= dx * f; y -= dy * f; z -= dz * f;
        }
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; h = 1;
      }
    }
    for (const [A, B, r0, r1] of man.piernas) if (capsula(pos, i, A, B, r0, r1, th)) h = 1;
    for (const [A, B, r0, r1] of man.brazos) if (capsula(pos, i, A, B, r0, r1, th)) h = 1;
    { const dx = pos[i * 3] - Hc[0], dy = pos[i * 3 + 1] - Hc[1], dz = pos[i * 3 + 2] - Hc[2], d = Math.hypot(dx, dy, dz), r = Hr + th; if (d < r && d > 1e-7) { pos[i * 3] = Hc[0] + dx / d * r; pos[i * 3 + 1] = Hc[1] + dy / d * r; pos[i * 3 + 2] = Hc[2] + dz / d * r; h = 1; } }
    if (h) hit[i] = 1;
  }
}
function colisionesSDF(pos, N, man, hit, th, prev, mu, agarre) {
  const o = _o;
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    if (y < .001) { pos[i * 3 + 1] = y = .001; hit[i] = 1; }
    if (!sdfEn(man, x, y, z, o) || o[0] >= th) continue;
    const depth = th - o[0], nx = o[1], ny = o[2], nz = o[3];
    x += nx * depth; y += ny * depth; z += nz * depth;
    if (prev) {
      let dx = x - prev[i * 3], dy = y - prev[i * 3 + 1], dz = z - prev[i * 3 + 2]; const dn = dx * nx + dy * ny + dz * nz;
      dx -= dn * nx; dy -= dn * ny; dz -= dn * nz; const dt = Math.hypot(dx, dy, dz), lim = agarre && agarre[i] ? 1 : mu * depth * 4;
      const f = dt <= lim ? 1 : lim / dt; x -= dx * f; y -= dy * f; z -= dz * f;
    }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; hit[i] = 1;
  }
}
/* capas: la tela de encima no atraviesa la prenda de debajo (que ya está quieta) */
export function prepararCapa(man, pos, N) {
  const cel = .03, H = new Map(), dB = new Float32Array(N), o = [0, 0, 0, 0];
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; cuerpoDist(man, x, y, z, o); dB[i] = o[0];
    const key = (Math.floor(x / cel) * 73856093) ^ (Math.floor(y / cel + 1000) * 19349663) ^ (Math.floor(z / cel + 1000) * 83492791);
    let L = H.get(key); if (!L) H.set(key, L = []); L.push(i);
  }
  return {pos: new Float32Array(pos.subarray(0, N * 3)), N, H, dB, cel};
}
function capasCol(pos, N, man, capas, hit) {
  const o = [0, 0, 0, 0], gap = .006, r2 = .022 * .022;
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let need = -1;
    for (const C of capas) {
      const cel = C.cel, cx = Math.floor(x / cel), cy = Math.floor(y / cel + 1000), cz = Math.floor(z / cel + 1000);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) {
        const L = C.H.get(((cx + a) * 73856093) ^ ((cy + b) * 19349663) ^ ((cz + d) * 83492791)); if (!L) continue;
        for (const j of L) { const dx = C.pos[j * 3] - x, dy = C.pos[j * 3 + 1] - y, dz = C.pos[j * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < r2 && C.dB[j] + gap > need) need = C.dB[j] + gap; }
      }
    }
    if (need < 0) continue;
    cuerpoDist(man, x, y, z, o); if (o[0] >= need) continue;
    const m = need - o[0]; pos[i * 3] += o[1] * m; pos[i * 3 + 1] += o[2] * m; pos[i * 3 + 2] += o[3] * m; hit[i] = 1;
  }
}
export {perfilEn};
