// CreaPlástica VR · Del dibujo al 3D (trazos, personaje con volumen y esqueleto) · Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';
import {GLTFExporter} from './lib/GLTFExporter.js';

const V = () => window.CPVR;
const $ = s => document.querySelector(s);
const MAXP = 420;            // resolución de análisis
const MESHR = 150;           // resolución de la malla (lado mayor)

/* ================= utilidades de imagen ================= */
function loadImg(src) { return new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; }); }
function raster(im, max) { const k = Math.min(1, max / Math.max(im.width, im.height)), w = Math.max(8, Math.round(im.width * k)), h = Math.max(8, Math.round(im.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
  return {w, h, d: x.getImageData(0, 0, w, h).data, c}; }
// tinta: píxeles oscuros o con color intenso
function inkMask(R, th, lineOnly) { const {w, h, d} = R, m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = .299 * r + .587 * g + .114 * b, sat = Math.max(r, g, b) - Math.min(r, g, b);
    m[i] = lineOnly ? (l < th && sat < 60 ? 1 : 0) : ((l < th || sat > 70) ? 1 : 0); }
  return m; }
// figura: todo lo que no es fondo conectado con el borde, quedándose con la mancha más grande
function figureMask(ink, w, h) { const bg = new Uint8Array(w * h), st = [];
  const add = i => { if (!bg[i] && !ink[i]) { bg[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); } for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
  while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; if (x) add(i - 1); if (x < w - 1) add(i + 1); if (y) add(i - w); if (y < h - 1) add(i + w); }
  const f = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) f[i] = bg[i] ? 0 : 1;
  // mayor componente
  const lab = new Int32Array(w * h); let best = 0, bestN = 0, n = 0;
  for (let s = 0; s < w * h; s++) { if (!f[s] || lab[s]) continue; n++; let cnt = 0; const q = [s]; lab[s] = n;
    while (q.length) { const i = q.pop(); cnt++; const x = i % w, y = (i / w) | 0;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && f[j] && !lab[j]) { lab[j] = n; q.push(j); } }
    if (cnt > bestN) { bestN = cnt; best = n; } }
  for (let i = 0; i < w * h; i++) f[i] = lab[i] === best ? 1 : 0;
  return {m: f, n: bestN}; }
// transformada de distancia euclídea exacta (Felzenszwalb)
function edt(mask, w, h) { const INF = 1e12, f = new Float64Array(Math.max(w, h)), D = new Float64Array(w * h);
  const d1 = (n) => { const v = new Int32Array(n), z = new Float64Array(n + 1), out = new Float64Array(n); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p); if (s <= z[k]) k--; else break; } while (k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; out[q] = (q - p) * (q - p) + f[p]; } return out; };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = mask[y * w + x] ? INF : 0; const o = d1(h); for (let y = 0; y < h; y++) D[y * w + x] = o[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = D[y * w + x]; const o = d1(w); for (let x = 0; x < w; x++) D[y * w + x] = Math.sqrt(o[x]); }
  return D; }
function maxFilter(A, w, h, r) { const T = new Float64Array(w * h), O = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, A[y * w + k]); T[y * w + x] = m; }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { let m = 0; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, T[k * w + x]); O[y * w + x] = m; }
  return O; }

/* ================= 1 · dibujo → trazos ================= */
function thin(m, w, h) { // Zhang-Suen
  const a = m.slice(); let ch = true; const P = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : a[y * w + x];
  while (ch) { ch = false;
    for (let pass = 0; pass < 2; pass++) { const del = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!a[y * w + x]) continue;
        const p = [P(x, y - 1), P(x + 1, y - 1), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1), P(x - 1, y + 1), P(x - 1, y), P(x - 1, y - 1)];
        const B = p.reduce((s, v) => s + v, 0); if (B < 2 || B > 6) continue; let A = 0; for (let i = 0; i < 8; i++) if (!p[i] && p[(i + 1) % 8]) A++; if (A !== 1) continue;
        if (pass === 0 ? (p[0] * p[2] * p[4] === 0 && p[2] * p[4] * p[6] === 0) : (p[0] * p[2] * p[6] === 0 && p[0] * p[4] * p[6] === 0)) del.push(y * w + x); }
      if (del.length) { ch = true; del.forEach(i => a[i] = 0); } } }
  return a; }
function tracePaths(sk, w, h) { const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  const nb = i => { const x = i % w, y = (i / w) | 0, o = []; for (const [dx, dy] of N8) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && sk[Y * w + X]) o.push(Y * w + X); } return o; };
  const used = new Set(), key = (a, b) => a < b ? a + ',' + b : b + ',' + a, paths = [];
  const walk = (s, n0) => { const p = [s]; let prev = s, c = n0; used.add(key(s, n0));
    for (;;) { p.push(c); const ns = nb(c).filter(j => j !== prev && !used.has(key(c, j))); if (nb(c).length !== 2 || !ns.length) break; const nx = ns[0]; used.add(key(c, nx)); prev = c; c = nx; }
    return p; };
  const pix = []; for (let i = 0; i < w * h; i++) if (sk[i]) pix.push(i);
  for (const i of pix) { if (nb(i).length === 2) continue; for (const j of nb(i)) if (!used.has(key(i, j))) paths.push(walk(i, j)); }
  for (const i of pix) for (const j of nb(i)) if (!used.has(key(i, j))) paths.push(walk(i, j)); // ciclos
  let P = paths.map(p => p.map(i => [i % w, (i / w) | 0]));
  // unir tramos cuyos extremos se tocan, para que las líneas no salgan cortadas
  const near = (a, b) => Math.abs(a[0] - b[0]) <= 2 && Math.abs(a[1] - b[1]) <= 2;
  for (let changed = true; changed;) { changed = false;
    outer: for (let i = 0; i < P.length; i++) for (let j = 0; j < P.length; j++) { if (i === j) continue; const A = P[i], Bp = P[j];
      let m = null; if (near(A[A.length - 1], Bp[0])) m = A.concat(Bp); else if (near(A[A.length - 1], Bp[Bp.length - 1])) m = A.concat(Bp.slice().reverse()); else if (near(A[0], Bp[0]) && A !== Bp) m = A.slice().reverse().concat(Bp);
      if (m) { P[i] = m; P.splice(j, 1); changed = true; break outer; } } }
  return P; }
function rdp(pts, eps) { if (pts.length < 3) return pts; const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1]; let dm = 0, im = 0;
  for (let i = 1; i < pts.length - 1; i++) { const [px, py] = pts[i], L = Math.hypot(bx - ax, by - ay) || 1, d = Math.abs((by - ay) * px - (bx - ax) * py + bx * ay - by * ax) / L; if (d > dm) { dm = d; im = i; } }
  if (dm > eps) { const A = rdp(pts.slice(0, im + 1), eps), B = rdp(pts.slice(im), eps); return A.slice(0, -1).concat(B); } return [pts[0], pts[pts.length - 1]]; }
function smoothPts(p, it = 2) { for (let k = 0; k < it; k++) p = p.map((q, i) => i === 0 || i === p.length - 1 ? q : [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4]); return p; }
const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
function strokesFromImage(R, th, opt) { const {w, h, d} = R, ink = inkMask(R, Math.min(th, 120), true);
  const sk = thin(ink, w, h); const paths = tracePaths(sk, w, h).filter(p => p.length >= 4);
  const S = 1 / Math.max(w, h) * opt.size, out = [];
  for (let p of paths) { // color medio del trazo en la imagen
    let r = 0, g = 0, b = 0; p.forEach(([x, y]) => { const o = (y * w + x) * 4; r += d[o]; g += d[o + 1]; b += d[o + 2]; }); r /= p.length; g /= p.length; b /= p.length;
    const c = opt.useColor ? (Math.max(r, g, b) < 80 ? '#1F2433' : hex(r, g, b)) : opt.color;
    p = smoothPts(rdp(p, 1.1), 1);
    if (p.length < 2) continue;
    const pts = p.map(([x, y]) => [(x - w / 2) * S, (h - y) * S + opt.y0, 0]);
    out.push(V().ribbon(pts, c, opt.width, opt.brush, [0, 0, 1])); }
  return out; }

/* ================= 2 · personaje con volumen ================= */
const JN = ['hips', 'chest', 'neck', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'hiL', 'knL', 'ftL', 'hiR', 'knR', 'ftR'];
const JL = {hips: 'Cadera', chest: 'Pecho', neck: 'Cuello', head: 'Cabeza', shL: 'Hombro izq.', elL: 'Codo izq.', haL: 'Mano izq.', shR: 'Hombro der.', elR: 'Codo der.', haR: 'Mano der.', hiL: 'Cadera izq.', knL: 'Rodilla izq.', ftL: 'Pie izq.', hiR: 'Cadera der.', knR: 'Rodilla der.', ftR: 'Pie der.'};
// huesos: [nombre, desde, hasta, padre]
const BN = [['root', 'hips', null, -1], ['spine', 'hips', 'chest', 0], ['neck', 'chest', 'neck', 1], ['head', 'neck', 'head', 2],
  ['clavL', 'chest', 'shL', 1], ['armL', 'shL', 'elL', 4], ['foreL', 'elL', 'haL', 5], ['clavR', 'chest', 'shR', 1], ['armR', 'shR', 'elR', 7], ['foreR', 'elR', 'haR', 8],
  ['pelL', 'hips', 'hiL', 0], ['thighL', 'hiL', 'knL', 10], ['shinL', 'knL', 'ftL', 11], ['pelR', 'hips', 'hiR', 0], ['thighR', 'hiR', 'knR', 13], ['shinR', 'knR', 'ftR', 14]];
const BL = {spine: 'Tronco', neck: 'Cuello', head: 'Cabeza', armL: 'Brazo izq.', foreL: 'Antebrazo izq.', armR: 'Brazo der.', foreR: 'Antebrazo der.', thighL: 'Muslo izq.', shinL: 'Pierna izq.', thighR: 'Muslo der.', shinR: 'Pierna der.', root: 'Todo el cuerpo'};
// plantilla de esqueleto según la caja de la figura (coordenadas 0..1 de la imagen; «izquierda» del personaje = derecha de la imagen)
function defaultJoints(mask, w, h) { let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const cx = (x0 + x1) / 2 / w, T = y0 / h, H = (y1 - y0) / h, W = (x1 - x0) / w, aw = Math.min(W / 2, H * .38), Y = f => T + H * f, X = f => cx + f;
  return {head: [X(0), Y(.06)], neck: [X(0), Y(.2)], chest: [X(0), Y(.3)], hips: [X(0), Y(.55)],
    shR: [X(-aw * .42), Y(.27)], elR: [X(-aw * .72), Y(.42)], haR: [X(-aw * .92), Y(.56)], shL: [X(aw * .42), Y(.27)], elL: [X(aw * .72), Y(.42)], haL: [X(aw * .92), Y(.56)],
    hiR: [X(-aw * .2), Y(.58)], knR: [X(-aw * .22), Y(.78)], ftR: [X(-aw * .24), Y(.97)], hiL: [X(aw * .2), Y(.58)], knL: [X(aw * .22), Y(.78)], ftL: [X(aw * .24), Y(.97)]}; }

const CACHE = new Map(); // id → {group, bones, mesh, rest}
function segD(px, py, ax, ay, bx, by) { const ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey; let t = l ? ((px - ax) * ex + (py - ay) * ey) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - ex * t, py - ay - ey * t); }
function buildCharacter(pr, R) {
  const {w, h} = R, ink = inkMask(R, pr.th ?? 140), F = figureMask(ink, w, h).m;
  const D = edt(F, w, h); let Dmax = 0; for (let i = 0; i < w * h; i++) if (D[i] > Dmax) Dmax = D[i];
  const Rl = maxFilter(D, w, h, Math.max(2, Math.round(Dmax * .45)));
  const S = 1 / h;                       // 1 unidad = alto de la imagen
  const inf = (pr.gro ?? 1) * .85;
  const vid = new Int32Array(w * h).fill(-1), vidB = new Int32Array(w * h).fill(-1), pos = [], uv = [], idx = [];
  const isEdge = i => { const x = i % w, y = (i / w) | 0; return x === 0 || y === 0 || x === w - 1 || y === h - 1 || !F[i - 1] || !F[i + 1] || !F[i - w] || !F[i + w]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!F[i]) continue;
    const d = D[i] - .5, r = Math.max(Rl[i], D[i]), z = isEdge(i) ? 0 : Math.sqrt(Math.max(0, 2 * r * d - d * d)) * inf;
    vid[i] = pos.length / 3; pos.push((x - w / 2) * S, (h - y) * S, z * S); uv.push((x + .5) / w, 1 - (y + .5) / h);
    if (z === 0) vidB[i] = vid[i]; else { vidB[i] = pos.length / 3; pos.push((x - w / 2) * S, (h - y) * S, -z * S); uv.push((x + .5) / w, 1 - (y + .5) / h); } }
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const a = y * w + x, b = a + 1, c = a + w, d = c + 1, A = F[a], B = F[b], C = F[c], Dd = F[d];
    const tri = (p, q, r) => { idx.push(vid[p], vid[r], vid[q]); idx.push(vidB[p], vidB[q], vidB[r]); };
    if (A && B && C && Dd) { tri(a, b, d); tri(a, d, c); } else if (A && B && C) tri(a, b, c); else if (A && B && Dd) tri(a, b, d); else if (A && C && Dd) tri(a, d, c); else if (B && C && Dd) tri(b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // textura: el propio dibujo
  const tex = new THREE.CanvasTexture(R.c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({map: tex, roughness: .82, metalness: 0, side: THREE.DoubleSide});
  const J = pr.j || defaultJoints(F, w, h), jp = k => new THREE.Vector3((J[k][0] - .5) * w * S, (1 - J[k][1]) * h * S, 0);
  const group = new THREE.Group();
  if (!pr.rig) { const m = new THREE.Mesh(g, mat); m.castShadow = true; group.add(m); return {group, bones: null, size: [w * S, 1], J}; }
  // esqueleto
  const bones = BN.map(([n]) => { const b = new THREE.Bone(); b.name = n; return b; });
  BN.forEach(([n, from, to, par], i) => { const p = jp(from); if (par < 0) bones[i].position.copy(p); else bones[i].position.copy(p.sub(jp(BN[par][1]))); if (par >= 0) bones[par].add(bones[i]); });
  // pesos: distancia a cada segmento de hueso en el plano del dibujo
  const nv = pos.length / 3, si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), segs = BN.map(([n, f, t]) => t ? [jp(f), jp(t)] : null);
  const scale = h * S;
  for (let v = 0; v < nv; v++) { const px = pos[v * 3], py = pos[v * 3 + 1], ws = [];
    BN.forEach(([n], bi) => { const sg = segs[bi]; if (!sg || n.startsWith('clav') || n.startsWith('pel')) return; const dd = segD(px, py, sg[0].x, sg[0].y, sg[1].x, sg[1].y) / scale; ws.push([bi, 1 / Math.pow(dd + .012, 4)]); });
    ws.sort((a, b) => b[1] - a[1]); const top = ws.slice(0, 3), tot = top.reduce((s, q) => s + q[1], 0);
    top.forEach((q, k) => { si[v * 4 + k] = q[0]; sw[v * 4 + k] = q[1] / tot; }); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const mesh = new THREE.SkinnedMesh(g, mat); mesh.castShadow = true; mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones), mesh.matrixWorld); mesh.frustumCulled = false;
  group.add(mesh);
  const rest = bones.map(b => ({p: b.position.clone(), q: b.quaternion.clone()}));
  return {group, bones, mesh, rest, size: [w * S, 1], J}; }

/* ================= animaciones ================= */
const R2 = Math.PI / 180;
const ANIMS = {quieto: 'Quieto', respirar: 'Respirar', saludar: 'Saludar', caminar: 'Caminar', saltar: 'Saltar', bailar: 'Bailar', poses: 'Mis poses'};
// devuelve {hueso: [x, y, z] en grados} y desplazamiento de la cadera
function animPose(name, t) { const s = Math.sin, c = Math.cos, o = {}, P = Math.PI * 2; let dy = 0;
  if (name === 'respirar') { o.spine = [0, 0, s(t * P * .5) * 2]; o.head = [s(t * P * .5) * 3, 0, 0]; o.armL = [0, 0, -4 + s(t * P * .5) * 2]; o.armR = [0, 0, 4 - s(t * P * .5) * 2]; }
  if (name === 'saludar') { o.armR = [0, 0, -100]; o.foreR = [0, 0, -20 + s(t * P * 2) * 28]; o.head = [0, 0, s(t * P) * 6]; o.spine = [0, 0, -4]; }
  if (name === 'caminar') { const a = s(t * P); o.thighL = [a * 28, 0, 0]; o.thighR = [-a * 28, 0, 0]; o.shinL = [Math.max(0, -a) * 35, 0, 0]; o.shinR = [Math.max(0, a) * 35, 0, 0];
    o.armL = [-a * 25, 0, -6]; o.armR = [a * 25, 0, 6]; o.spine = [0, a * 6, 0]; dy = Math.abs(c(t * P)) * .015; }
  if (name === 'saltar') { const ph = (t % 1), up = Math.max(0, s(ph * Math.PI)), cr = ph < .2 ? s(ph / .2 * Math.PI) : 0;
    dy = up * .25 - cr * .04; o.thighL = [-(cr * 35 + up * 15), 0, 0]; o.thighR = o.thighL; o.shinL = [cr * 55 + up * 20, 0, 0]; o.shinR = o.shinL;
    o.armL = [0, 0, 30 + up * 120]; o.armR = [0, 0, -30 - up * 120]; }
  if (name === 'bailar') { const a = s(t * P), b = s(t * P * 2); o.root = [0, 0, a * 8]; o.spine = [0, 0, -a * 10]; o.head = [0, 0, a * 8];
    o.armL = [0, 0, 70 + b * 40]; o.foreL = [0, 0, 40]; o.armR = [0, 0, -70 + b * 40]; o.foreR = [0, 0, -40]; o.thighL = [Math.max(0, b) * 25, 0, 0]; o.shinL = [Math.max(0, b) * 35, 0, 0]; dy = Math.abs(b) * .02; }
  return {o, dy}; }
function posesAt(pr, f) { const ks = Object.keys(pr.poses || {}).map(Number).sort((a, b) => a - b); if (!ks.length) return {o: {}, dy: 0};
  if (f <= ks[0]) return {o: pr.poses[ks[0]], dy: 0}; if (f >= ks[ks.length - 1]) return {o: pr.poses[ks[ks.length - 1]], dy: 0};
  let a = ks[0], b = ks[1]; for (let i = 0; i < ks.length - 1; i++) if (f >= ks[i] && f <= ks[i + 1]) { a = ks[i]; b = ks[i + 1]; break; }
  const t0 = (f - a) / (b - a), t = t0 < .5 ? 2 * t0 * t0 : 1 - Math.pow(-2 * t0 + 2, 2) / 2, A = pr.poses[a], B = pr.poses[b], o = {};
  new Set([...Object.keys(A), ...Object.keys(B)]).forEach(k => { const x = A[k] || [0, 0, 0], y = B[k] || [0, 0, 0]; o[k] = x.map((v, i) => v + (y[i] - v) * t); }); return {o, dy: 0}; }
function applyPose(rig, pose) { if (!rig || !rig.bones) return; rig.bones.forEach((b, i) => { b.position.copy(rig.rest[i].p); b.quaternion.copy(rig.rest[i].q); const r = pose.o[b.name]; if (r) b.rotation.set(r[0] * R2, r[1] * R2, r[2] * R2); });
  rig.bones[0].position.y += pose.dy || 0; }
function poseFor(pr, f, fps) { if (pr.anim === 'poses') return posesAt(pr, f); const t = f / (fps || 8) * (pr.vel || 1); const p = animPose(pr.anim || 'quieto', t);
  if (pr.edit && pr.poses && pr.poses[f]) return {o: pr.poses[f], dy: 0}; return p; }

/* ================= integración con el VR ================= */
const RCACHE = new Map();
async function rasterFor(pr, data) { const k = pr.a; if (RCACHE.has(k)) return RCACHE.get(k); const im = await loadImg(data), R = raster(im, MESHR); RCACHE.set(k, R); return R; }
window.CPVRDIB = {
  obj(pr, data) { const holder = new THREE.Group(); holder.userData.pj = pr.id;
    rasterFor(pr, data).then(R => { const rig = buildCharacter(pr, R); CACHE.set(pr.id, rig); holder.add(rig.group); const D = V().doc(); applyPose(rig, poseFor(pr, V().cur, D.fps)); renderList(); }).catch(() => V().say('No se pudo construir el personaje.'));
    return holder; },
  frame(doc, f) { (doc.props || []).forEach(pr => { if (pr.k !== 'pj') return; const rig = CACHE.get(pr.id); if (rig) applyPose(rig, poseFor(pr, f, doc.fps)); }); }
};

/* ================= interfaz ================= */
const css = `
#dibModal{position:fixed;inset:0;background:rgba(31,36,51,.55);z-index:200;display:flex;align-items:center;justify-content:center;padding:12px}
#dibModal[hidden]{display:none}
#dibBox{background:#fff;border-radius:18px;max-width:880px;width:100%;max-height:94vh;overflow:auto;padding:18px 20px;box-shadow:0 20px 60px rgba(0,0,0,.3);font:14px Inter,sans-serif;color:var(--ink)}
#dibBox h3{font:600 20px Lexend,sans-serif;color:var(--navy);margin:0 0 4px}
#dibBox .note{color:var(--gray);font-size:13px;margin:4px 0}
.dibCols{display:grid;grid-template-columns:1.3fr 1fr;gap:16px;margin-top:10px}
.dibStage{position:relative;background:#f2f4f8;border-radius:12px;min-height:220px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.dibStage canvas,.dibStage img{max-width:100%;max-height:60vh;display:block}
.dibStage svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.dibStage svg circle{cursor:grab}
.dibOpts label{display:flex;justify-content:space-between;gap:8px;align-items:center;margin:8px 0;font-size:13px;font-weight:600;color:var(--navy)}
.dibOpts input[type=range]{flex:1;max-width:170px}
.dibBtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.dibBtns .btn{min-height:40px}
.dibBig{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.dibBig button{border:2px solid var(--line);background:#fff;border-radius:14px;padding:12px;text-align:left;cursor:pointer;font:inherit}
.dibBig button:hover{border-color:var(--blue)}.dibBig b{display:block;color:var(--navy);font-size:15px}.dibBig small{color:var(--gray)}
.dibPj{border:1px solid var(--line);border-radius:12px;padding:8px;margin:8px 0;font-size:13px}
.dibPj b{color:var(--navy)}.dibPj .row{display:flex;gap:6px;align-items:center;margin:5px 0;flex-wrap:wrap}.dibPj select,.dibPj input[type=range]{flex:1;min-width:90px}
@media(max-width:720px){.dibCols{grid-template-columns:1fr}.dibBig{grid-template-columns:1fr}}`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
document.body.insertAdjacentHTML('beforeend', `<div id="dibModal" hidden role="dialog" aria-modal="true" aria-labelledby="dibT"><div id="dibBox"></div></div>`);
const det = document.createElement('details'); det.id = 'dibDet';
det.innerHTML = `<summary>Del dibujo al 3D</summary><button class="btn full" id="dibOpen">Convertir un dibujo</button>
 <p class="note">Haz una foto de tu dibujo (mejor con línea negra sobre papel blanco). Puedes convertirlo en trazos 3D o en un personaje con volumen, esqueleto y movimiento.</p><div id="dibList"></div>`;
const anchor = $('#props') && $('#props').closest('details'); if (anchor) anchor.after(det); else document.body.appendChild(det);
const M = $('#dibModal'), B = $('#dibBox');
let ST = null; // estado del asistente
const close = () => { M.hidden = true; ST = null; };
M.addEventListener('click', e => { if (e.target === M) close(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !M.hidden) close(); });
$('#dibOpen').onclick = () => step1();

function step1() { M.hidden = false;
  B.innerHTML = `<h3 id="dibT">Del dibujo al 3D</h3><p class="note">1 · Elige la foto de tu dibujo. Funciona mejor con el papel bien iluminado, sin sombras y con la línea marcada.</p>
  <div class="dibBtns"><label class="btn primary" style="cursor:pointer">Elegir o hacer una foto<input type="file" accept="image/*" id="dibFile" hidden></label><button class="btn" id="dibX">Cerrar</button></div>`;
  $('#dibX').onclick = close;
  $('#dibFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; const url = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); });
    const im = await loadImg(url); const c = document.createElement('canvas'), k = Math.min(1, 900 / Math.max(im.width, im.height)); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    ST = {src: c.toDataURL('image/jpeg', .86), th: 140}; ST.im = await loadImg(ST.src); ST.R = raster(ST.im, MAXP); step2(); }; }

function preview() { const {R, th} = ST, {w, h} = R, cv = $('#dibCv'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); const out = x.createImageData(w, h);
  const ink = inkMask(R, th), F = figureMask(ink, w, h).m;
  for (let i = 0; i < w * h; i++) { const o = i * 4; if (ink[i]) { out.data[o] = 31; out.data[o + 1] = 36; out.data[o + 2] = 51; } else if (F[i]) { out.data[o] = 216; out.data[o + 1] = 226; out.data[o + 2] = 240; } else { out.data[o] = out.data[o + 1] = out.data[o + 2] = 252; } out.data[o + 3] = 255; }
  x.putImageData(out, 0, 0); ST.F = F; }
function step2() {
  B.innerHTML = `<h3 id="dibT">Del dibujo al 3D</h3><p class="note">2 · Ajusta la detección. En oscuro, las líneas; en azul claro, la figura que se convertirá en volumen.</p>
  <div class="dibCols"><div class="dibStage"><canvas id="dibCv"></canvas></div><div class="dibOpts">
   <label>Sensibilidad de la línea <input type="range" id="dibTh" min="60" max="230" value="${ST.th}"></label>
   <p class="note">Si salen manchas del papel, bájala. Si se pierden líneas finas, súbela.</p>
   <div class="dibBig"><button id="dibGoS"><b>Trazos 3D</b><small>Las líneas del dibujo pasan a ser trazos del VR, en la capa y el fotograma actuales.</small></button>
   <button id="dibGoP"><b>Personaje con volumen</b><small>La figura se hincha como un globo, con los colores del dibujo, y se le puede poner esqueleto.</small></button></div>
   <div class="dibBtns"><button class="btn" id="dibBack">Otra foto</button><button class="btn" id="dibX">Cancelar</button></div></div></div>`;
  preview(); $('#dibTh').oninput = e => { ST.th = +e.target.value; preview(); };
  $('#dibBack').onclick = step1; $('#dibX').onclick = close; $('#dibGoS').onclick = stepStrokes; $('#dibGoP').onclick = stepRig; }

function stepStrokes() {
  B.innerHTML = `<h3 id="dibT">Trazos 3D</h3><p class="note">3 · Elige cómo serán los trazos. Se colocarán delante de la cámara, en la capa y el fotograma en los que estás.</p>
  <div class="dibOpts"><label>Pincel <select id="dibBr"><option value="tubo">Tubo (con volumen)</option><option value="cinta">Cinta</option><option value="linea">Línea</option><option value="brillo">Brillo</option></select></label>
  <label>Grosor <input type="range" id="dibW" min="4" max="40" value="14"></label>
  <label>Tamaño (alto en metros) <input type="range" id="dibSz" min="0.3" max="2.5" step="0.05" value="1.2"></label>
  <label>Colores <select id="dibCol"><option value="1">Los del dibujo</option><option value="0">El color elegido en el VR</option></select></label></div>
  <div class="dibBtns"><button class="btn primary" id="dibDoS">Crear los trazos</button><button class="btn" id="dibBack">Atrás</button></div><p class="note" id="dibMsg"></p>`;
  $('#dibBack').onclick = step2;
  $('#dibDoS').onclick = () => { const C = V(); $('#dibMsg').textContent = 'Calculando…';
    setTimeout(() => { const sz = +$('#dibSz').value, R = raster(ST.im, 300);
      const ss = strokesFromImage(R, ST.th, {size: sz * Math.max(R.w, R.h) / R.h, width: +$('#dibW').value, brush: $('#dibBr').value, useColor: $('#dibCol').value === '1', color: C.color, y0: .25});
      if (!ss.length) { $('#dibMsg').textContent = 'No se han encontrado líneas. Sube la sensibilidad o prueba con otra foto.'; return; }
      const t = C.controls.target; ss.forEach(s => { for (let i = 0; i < s.p.length; i += 3) { s.p[i] = +(s.p[i] + t.x).toFixed(4); s.p[i + 2] = +(s.p[i + 2] + t.z).toFixed(4); } C.toLayer(s); });
      C.push(); const L = C.doc().layers[C.curL]; L.vis = true; C.fr(L, C.cur).push(...ss); C.show(); C.autosave();
      close(); C.say(ss.length + ' trazos creados en la capa ' + L.name + '. Puedes moverlos, borrarlos o animarlos como cualquier trazo.'); }, 30); }; }

function stepRig() { const {R} = ST; ST.j = ST.j || defaultJoints(ST.F, R.w, R.h);
  B.innerHTML = `<h3 id="dibT">Personaje con volumen</h3><p class="note">3 · Arrastra cada punto a su articulación: cabeza, cuello, pecho, hombros, codos, manos, cadera, rodillas y pies. Los puntos azules son el lado izquierdo del personaje (a tu derecha al mirarlo).</p>
  <div class="dibCols"><div class="dibStage" id="dibSt"><img id="dibImg" src="${ST.src}" alt="Tu dibujo"><svg id="dibSvg"></svg></div><div class="dibOpts">
   <label>Volumen <input type="range" id="dibGro" min="0.2" max="2" step="0.05" value="1"></label>
   <label>Movimiento inicial <select id="dibAn">${Object.entries(ANIMS).filter(a => a[0] !== 'poses').map(([k, v]) => `<option value="${k}" ${k === 'saludar' ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
   <label>Nombre <input type="text" id="dibNm" value="Mi personaje" maxlength="40" style="flex:1"></label>
   <p class="note">Consejo: funciona mejor con el personaje de pie, de frente y con los brazos algo separados del cuerpo.</p>
   <div class="dibBtns"><button class="btn primary" id="dibDoP">Crear el personaje</button><button class="btn" id="dibNoRig">Sin esqueleto (figura fija)</button><button class="btn" id="dibReset">Recolocar puntos</button><button class="btn" id="dibBack">Atrás</button></div><p class="note" id="dibMsg"></p></div></div>`;
  const img = $('#dibImg'), svg = $('#dibSvg');
  const draw = () => { const r = img.getBoundingClientRect(), sr = $('#dibSt').getBoundingClientRect(), ox = r.left - sr.left, oy = r.top - sr.top, W = r.width, H = r.height;
    svg.setAttribute('viewBox', `0 0 ${sr.width} ${sr.height}`); const P = k => [ox + ST.j[k][0] * W, oy + ST.j[k][1] * H];
    let s = BN.filter(b => b[2]).map(([n, f, t]) => { const a = P(f), b = P(t); return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#D8B04A" stroke-width="3" stroke-linecap="round"/>`; }).join('');
    s += JN.map(k => { const p = P(k); const col = k.endsWith('L') ? '#4E6E9E' : k.endsWith('R') ? '#B5584A' : '#343A56'; return `<circle data-j="${k}" cx="${p[0]}" cy="${p[1]}" r="8" fill="${col}" stroke="#fff" stroke-width="2.5"><title>${JL[k]}</title></circle>`; }).join('');
    svg.innerHTML = s; ST.geo = {ox, oy, W, H}; };
  img.onload = draw; if (img.complete) setTimeout(draw, 20); window.addEventListener('resize', draw);
  let drag = null; svg.addEventListener('pointerdown', e => { const c = e.target.closest('[data-j]'); if (!c) return; drag = c.dataset.j; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', e => { if (!drag) return; const sr = $('#dibSt').getBoundingClientRect(), g = ST.geo; ST.j[drag] = [Math.max(0, Math.min(1, (e.clientX - sr.left - g.ox) / g.W)), Math.max(0, Math.min(1, (e.clientY - sr.top - g.oy) / g.H))]; draw(); });
  svg.addEventListener('pointerup', () => { drag = null; });
  $('#dibReset').onclick = () => { ST.j = defaultJoints(ST.F, ST.R.w, ST.R.h); draw(); };
  $('#dibBack').onclick = step2;
  const crear = rig => { const C = V(), P = C.P(), id = C.uid(); P.assets[id] = ST.src; const t = C.controls.target;
    const pr = {id: C.uid(), a: id, k: 'pj', name: $('#dibNm').value.trim() || 'Mi personaje', p: [+t.x.toFixed(3), 0, +t.z.toFixed(3)], ry: 0, s: 1, th: ST.th, gro: +$('#dibGro').value, rig, j: ST.j, anim: rig ? $('#dibAn').value : 'quieto', vel: 1, poses: {}};
    C.push(); C.doc().props.push(pr); C.buildProps(); C.ui(); C.autosave(); close(); renderList();
    C.say(rig ? 'Personaje creado con esqueleto. Pulsa reproducir para verlo moverse, o cambia su movimiento en «Del dibujo al 3D».' : 'Figura con volumen creada. Colócala con los controles de «Decorados e imágenes».'); };
  $('#dibDoP').onclick = () => crear(true); $('#dibNoRig').onclick = () => crear(false); }

/* ---- lista de personajes y editor de poses ---- */
function rebuild(pr) { const C = V(); CACHE.delete(pr.id); C.dropProp(pr.id); C.buildProps(); }
function renderList() { const C = V(); if (!C) return; const box = $('#dibList'); if (!box) return; const D = C.doc(), list = (D.props || []).filter(p => p.k === 'pj');
  const key = list.map(p => p.id + p.anim + p.rig + (p.edit ? 1 : 0) + Object.keys(p.poses || {}).join(',')).join('|') + ':' + C.P().sc; if (box.dataset.k === key) return; box.dataset.k = key;
  box.innerHTML = list.length ? '' : '<p class="note">Aún no hay personajes en esta escena.</p>';
  list.forEach(pr => { const e = document.createElement('div'); e.className = 'dibPj';
    const opts = Object.entries(ANIMS).map(([k, v]) => `<option value="${k}" ${pr.anim === k ? 'selected' : ''}>${v}</option>`).join('');
    const bones = Object.entries(BL).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    e.innerHTML = `<b>${pr.name.replace(/</g, '&lt;')}</b>${pr.rig ? `
      <div class="row"><label>Movimiento</label><select data-a>${opts}</select></div>
      <div class="row"><label>Velocidad</label><input type="range" data-v min="0.25" max="2.5" step="0.05" value="${pr.vel || 1}"></div>
      <details ${pr.edit ? 'open' : ''} data-ed><summary>Mis poses (animar a mano)</summary>
       <p class="note">Elige una parte, gírala y guarda la pose en este fotograma. Entre poses, el movimiento se calcula solo.</p>
       <div class="row"><select data-b>${bones}</select></div>
       <div class="row"><label>Adelante · atrás</label><input type="range" data-r="0" min="-180" max="180" value="0"></div>
       <div class="row"><label>Giro</label><input type="range" data-r="1" min="-180" max="180" value="0"></div>
       <div class="row"><label>Lado</label><input type="range" data-r="2" min="-180" max="180" value="0"></div>
       <div class="row"><button class="btn" data-save>Guardar pose aquí</button><button class="btn" data-clr>Quitar pose de este fotograma</button></div>
       <p class="note" data-inf>${Object.keys(pr.poses || {}).length ? 'Poses en los fotogramas ' + Object.keys(pr.poses).map(n => +n + 1).join(', ') + '.' : 'Sin poses guardadas.'}</p></details>` : '<p class="note">Figura fija, sin esqueleto.</p>'}
      <div class="row"><label>Volumen</label><input type="range" data-g min="0.2" max="2" step="0.05" value="${pr.gro ?? 1}"></div>
      <div class="row">${pr.rig ? '<button class="btn" data-glb>Descargar con su movimiento (GLB)</button>' : ''}<button class="btn" data-del>Quitar</button></div>`;
    const sel = () => e.querySelector('[data-b]').value, cur = () => { const P = (pr.poses || {})[C.cur] || {}; return P[sel()] || [0, 0, 0]; };
    const syncR = () => { const r = cur(); e.querySelectorAll('[data-r]').forEach(i => i.value = r[+i.dataset.r]); };
    if (pr.rig) {
      e.querySelector('[data-a]').onchange = ev => { C.push(); pr.anim = ev.target.value; pr.edit = pr.anim === 'poses'; C.show(); C.autosave(); renderList(); };
      e.querySelector('[data-v]').onchange = ev => { pr.vel = +ev.target.value; C.show(); C.autosave(); };
      e.querySelector('[data-ed]').ontoggle = ev => { pr.edit = ev.target.open; if (pr.edit && pr.anim !== 'poses') { pr.anim = 'poses'; e.querySelector('[data-a]').value = 'poses'; } if (pr.edit) syncR(); C.show(); };
      e.querySelector('[data-b]').onchange = syncR;
      e.querySelectorAll('[data-r]').forEach(i => i.oninput = () => { pr.poses ||= {}; const f = C.cur, P = pr.poses[f] = {...(pr.poses[f] || posesAt(pr, f).o)}; const r = (P[sel()] || [0, 0, 0]).slice(); r[+i.dataset.r] = +i.value; P[sel()] = r; C.show(); });
      e.querySelector('[data-save]').onclick = () => { C.push(); pr.poses ||= {}; pr.poses[C.cur] = {...(pr.poses[C.cur] || posesAt(pr, C.cur).o)}; pr.anim = 'poses'; C.show(); C.autosave(); renderList(); C.say('Pose guardada en el fotograma ' + (C.cur + 1) + '.'); };
      e.querySelector('[data-clr]').onclick = () => { if (!pr.poses || !pr.poses[C.cur]) return C.say('Este fotograma no tiene pose.'); C.push(); delete pr.poses[C.cur]; C.show(); C.autosave(); renderList(); };
      e.querySelector('[data-glb]').onclick = () => exportGLB(pr);
      if (pr.edit) setTimeout(syncR, 0); }
    e.querySelector('[data-g]').onchange = ev => { C.push(); pr.gro = +ev.target.value; rebuild(pr); C.autosave(); };
    e.querySelector('[data-del]').onclick = () => { C.push(); const D = C.doc(); D.props.splice(D.props.indexOf(pr), 1); CACHE.delete(pr.id); C.buildProps(); C.ui(); C.autosave(); renderList(); };
    box.appendChild(e); }); }
setInterval(renderList, 700);

function exportGLB(pr) { const C = V(), rig = CACHE.get(pr.id); if (!rig || !rig.bones) return C.say('El personaje aún se está construyendo.');
  const fps = 24, dur = pr.anim === 'poses' ? Math.max(1, (Math.max(0, ...Object.keys(pr.poses || {}).map(Number)) + 1) / (C.doc().fps || 8)) : 2 / (pr.vel || 1), n = Math.round(dur * fps) + 1, times = [], tracks = [];
  const Q = rig.bones.map(() => []), Y = [];
  for (let k = 0; k < n; k++) { const t = k / fps; times.push(t); const f = t * (C.doc().fps || 8); applyPose(rig, poseFor({...pr, edit: false}, f, C.doc().fps)); rig.bones.forEach((b, i) => Q[i].push(...b.quaternion.toArray())); Y.push(...rig.bones[0].position.toArray()); }
  rig.bones.forEach((b, i) => tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, Q[i])));
  tracks.push(new THREE.VectorKeyframeTrack(rig.bones[0].name + '.position', times, Y));
  const clip = new THREE.AnimationClip(ANIMS[pr.anim] || 'Movimiento', dur, tracks);
  C.show();
  new GLTFExporter().parse(rig.group, r => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r], {type: 'model/gltf-binary'})); a.download = (pr.name || 'personaje').replace(/[^\w-]+/g, '_') + '.glb'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); },
    () => C.say('No se pudo exportar.'), {binary: true, animations: [clip]}); }

// personajes que ya estaban en el proyecto guardado
setTimeout(() => { const C = V(); if (C) { C.buildProps(); C.show(); renderList(); } }, 300);
