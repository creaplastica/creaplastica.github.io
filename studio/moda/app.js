// CreaPlástica Studio · Moda 3D · interfaz, vista 3D, patrón plano y biblioteca
// Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';
import {OrbitControls} from '/3d/lib/OrbitControls.js';
import {GLTFExporter} from '/3d/lib/GLTFExporter.js';
import {PRENDAS, TALLAS, tramoLen, tramoPunto} from './patrones.js?v=1';
import * as T from './tela.js?v=1';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const CPS = window.CPS, esc = CPS.esc;
const nf = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toString().replace('.', ',');

/* ---------------- estado ---------------- */
const CALIDAD = [['Rápida', 3.2], ['Normal', 2.4], ['Fina', 1.7]];
const ESTAMPADOS = ['liso', 'rayas', 'cuadros', 'lunares', 'zigzag', 'flores'];
const ESTN = {liso: 'Liso', rayas: 'Rayas', cuadros: 'Cuadros vichy', lunares: 'Lunares', zigzag: 'Zigzag', flores: 'Flores'};
const TEJD = {algodon: 'Cae recto, poco brillo', seda: 'Fluida y brillante', vaquero: 'Rígido, pliegues anchos', punto: 'Elástico, se ajusta', lana: 'Gruesa y cálida', cuero: 'Muy rígido y pesado'};
const SEAMCOL = ['#2F5FD0', '#D1495B', '#2A9D8F', '#E9A23B', '#7B4FB8', '#3D8BD9', '#C05621', '#2F855A', '#B83280', '#5A67D8', '#319795', '#9C4221'];
const S = {prenda: 'camiseta', P: {}, talla: 'M', tejido: 'algodon', est: 'rayas', col1: '#C8553D', col2: '#F4E9D8', escala: 12, calidad: 1, edits: {}, simetria: true, proyecto: null};
function defP(k) { const P = {}; PRENDAS[k].params.forEach(p => P[p[0]] = p[5]); return P; }
S.P = defP(S.prenda);

/* patrón con los cambios hechos a mano */
function patron() {
  const g = PRENDAS[S.prenda].build(S.P, TALLAS[S.talla]);
  g.pieces.forEach((p, pi) => {
    const e = S.edits[pi]; if (!e) return;
    Object.entries(e.p || {}).forEach(([k, d]) => { const q = p.pts[k]; if (q) { q[0] += d[0]; q[1] += d[1]; } });
    Object.entries(e.c || {}).forEach(([k, d]) => { const s = p.seg[k]; if (s && s.c) { s.c = [s.c[0] + d[0], s.c[1] + d[1]]; } });
  });
  return g;
}
const editable = () => S.prenda !== 'vuelo';

/* ---------------- vista 3D ---------------- */
const view = $('#view');
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); } catch (e) { $('#nogl').style.display = 'block'; }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .05, 50);
camera.position.set(.6, 1.35, 3.4);
let controls;
if (renderer) {
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0, 1.08, 0); controls.enableDamping = true; controls.minDistance = .6; controls.maxDistance = 7; controls.update();
}
scene.add(new THREE.HemisphereLight(0xffffff, 0xB9B2A6, 1.5));
const sol = new THREE.DirectionalLight(0xffffff, 2.1); sol.position.set(1.4, 3.2, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, {left: -1.2, right: 1.2, top: 2.2, bottom: -.2, near: .5, far: 7}); sol.shadow.bias = -.0008; sol.shadow.normalBias = .01; scene.add(sol);
const rel = new THREE.DirectionalLight(0xDDE6FF, .7); rel.position.set(-2, 1.5, -1.5); scene.add(rel);
const suelo = new THREE.Mesh(new THREE.CircleGeometry(1.1, 64), new THREE.ShadowMaterial({opacity: .16})); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; scene.add(suelo);
const peana = new THREE.Mesh(new THREE.CylinderGeometry(.32, .34, .03, 48), new THREE.MeshStandardMaterial({color: 0x343A56, roughness: .6})); peana.position.y = .015; peana.receiveShadow = true; scene.add(peana);

function resize() { if (!renderer) return; const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(view);

/* maniquí */
let man = T.maniqui(1), manMesh = null;
const manMat = new THREE.MeshStandardMaterial({color: 0xE8E2D8, roughness: .75});
function tubo(A, B, r0, r1) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, 24, 1, true); const m = new THREE.Mesh(g, manMat);
  m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const grp = new THREE.Group(); grp.add(m);
  [[a, r0], [b, r1]].forEach(([p, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), manMat); s.position.copy(p); grp.add(s); });
  return grp;
}
function crearManiqui() {
  if (manMesh) { scene.remove(manMesh); manMesh.traverse(o => o.geometry && o.geometry.dispose()); }
  man = T.maniqui(TALLAS[S.talla].k);
  const g = new THREE.Group(), prof = man.prof, n = 48, pos = [], idx = [];
  const th = -.002;   // un pelín más fino que el de colisión
  prof.forEach(([y, a, b]) => { for (let j = 0; j <= n; j++) { const t = j / n * Math.PI * 2; pos.push(Math.sin(t) * (a + th), y, Math.cos(t) * (b + th)); } });
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  // tapas
  const top = pos.length / 3; pos.push(0, prof[prof.length - 1][0], 0); const bot = pos.length / 3; pos.push(0, prof[0][0], 0);
  const L = (prof.length - 1) * (n + 1); for (let j = 0; j < n; j++) { idx.push(top, L + j + 1, L + j); idx.push(bot, j, j + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const tr = new THREE.Mesh(geo, manMat); g.add(tr);
  const cuello = tubo([0, 1.5, 0], [0, 1.6, .005], .058 * man.k, .052 * man.k); g.add(cuello);
  const [H, r] = man.cabeza; const cab = new THREE.Mesh(new THREE.SphereGeometry(r * .97, 32, 24), manMat); cab.position.set(...H); cab.scale.set(.9, 1.12, .98); g.add(cab);
  man.piernas.forEach(([A, B, r0, r1]) => { const t = tubo([A[0], .76, A[2]], B, r0 - .002, r1 - .002); t.children[1].visible = false; g.add(t); });
  man.brazos.forEach(([A, B, r0, r1]) => g.add(tubo(A, B, r0 - .002, r1 - .002)));
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  manMesh = g; scene.add(g);
}

/* estampado como textura repetible */
function textura() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = S.col1; x.fillRect(0, 0, 256, 256); x.fillStyle = S.col2; x.strokeStyle = S.col2;
  if (S.est === 'rayas') for (let i = 0; i < 4; i++) x.fillRect(0, i * 64 + 20, 256, 24);
  if (S.est === 'cuadros') { x.globalAlpha = .55; for (let i = 0; i < 4; i++) { x.fillRect(i * 64, 0, 32, 256); x.fillRect(0, i * 64, 256, 32); } x.globalAlpha = 1; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(i * 64, j * 64, 32, 32); }
  if (S.est === 'lunares') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + (j % 2 ? 48 : 16), j * 64 + 32, 11, 0, 7); x.fill(); }
  if (S.est === 'zigzag') { x.lineWidth = 12; x.lineJoin = 'miter'; for (let j = 0; j < 4; j++) { x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i * 32, j * 64 + (i % 2 ? 14 : 46)); x.stroke(); } }
  if (S.est === 'flores') { const f = (cx, cy, r) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .8, r * .55, a, 0, 7); x.fill(); } x.save(); x.fillStyle = S.col1; x.beginPath(); x.arc(cx, cy, r * .45, 0, 7); x.fill(); x.restore(); };
    [[64, 64, 22], [192, 192, 22], [192, 64, 12], [64, 192, 12], [0, 128, 9], [256, 128, 9], [128, 0, 9], [128, 256, 9]].forEach(a => f(...a)); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  return t;
}
function muestra(est) {   // miniatura para los botones
  const o = S.est; S.est = est; const t = textura(); S.est = o; return t.image.toDataURL();
}
const ACABADO = {algodon: [.92, 0, 0], seda: [.38, .9, .3], vaquero: [.95, 0, 0], punto: [.85, .6, .7], lana: [1, 1, .8], cuero: [.48, 0, 0]};
let mat = null;
function material() {
  const [ro, sh, shr] = ACABADO[S.tejido];
  const m = new THREE.MeshPhysicalMaterial({map: textura(), roughness: ro, side: THREE.DoubleSide, sheen: sh, sheenRoughness: shr, sheenColor: new THREE.Color(0xffffff)});
  if (mat) { if (mat.map) mat.map.dispose(); mat.dispose(); }
  mat = m; if (malla) malla.material = m; return m;
}

/* ---------------- simulación ---------------- */
let c = null, malla = null, costurasVis = null, fase = 'cose', frame = 0, f0 = 0, quieto = 0, corriendo = true, drag = null, alfileres = null;
const chip = (t, ok) => { $('#chipT').textContent = t; $('#chip').classList.toggle('ok', !!ok); };
function hueco() { let m = 0; const p = c.pos, s = c.sw; for (let e = 0; e < s.length / 2; e++) { const a = s[e * 2] * 3, b = s[e * 2 + 1] * 3; m = Math.max(m, Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2])); } return m; }
function construir(guardadas) {
  const g = patron();
  try { c = T.construir(g, CALIDAD[S.calidad][1], man); } catch (e) { console.error(e); chip('Este patrón no se puede coser. Prueba con «Patrón original».'); return; }
  T.aplicarTejido(c, T.TEJIDOS[S.tejido]);
  if (malla) { scene.remove(malla); malla.geometry.dispose(); }
  if (costurasVis) { scene.remove(costurasVis); costurasVis.geometry.dispose(); costurasVis = null; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(c.pos, 3).setUsage(THREE.DynamicDrawUsage));
  const uv = new Float32Array(c.uv.length); for (let i = 0; i < uv.length; i++) uv[i] = c.uv[i] * 100 / S.escala;
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const idx = []; c.piezas.forEach(p => { for (const t of p.tri) idx.push(t); });
  geo.setIndex(c.N > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); geo.computeVertexNormals();
  malla = new THREE.Mesh(geo, mat || material()); malla.castShadow = true; malla.receiveShadow = true; malla.frustumCulled = false; scene.add(malla);
  // hilos que muestran las costuras mientras se cierran
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c.sw.length * 3), 3).setUsage(THREE.DynamicDrawUsage));
  costurasVis = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0xF2C14E})); costurasVis.frustumCulled = false; scene.add(costurasVis);
  fase = 'cose'; frame = 0; quieto = 0; corriendo = true; drag = null; pintarAlfileres(); botonPlay();
  if (guardadas && guardadas.length === c.N * 3) { c.pos.set(guardadas); c.prev.set(guardadas); c.cer = new Uint8Array(c.sw.length / 2).fill(1); fase = 'reposo'; costurasVis.visible = false; actualizar(); chip('En reposo. Arrastra la tela o cambia el tejido', true); }
  else chip('Cosiendo las piezas');
  $('#patInfo').textContent = c.N.toLocaleString('es-ES') + ' puntos de tela';
}
function actualizar() {
  malla.geometry.attributes.position.needsUpdate = true; malla.geometry.computeVertexNormals();
  if (costurasVis && costurasVis.visible) { const a = costurasVis.geometry.attributes.position.array; for (let i = 0; i < c.sw.length; i++) { const k = c.sw[i] * 3; a[i * 3] = c.pos[k]; a[i * 3 + 1] = c.pos[k + 1]; a[i * 3 + 2] = c.pos[k + 2]; } costurasVis.geometry.attributes.position.needsUpdate = true; }
  if (alfileres) pintarAlfileres();
}
function paso() {
  if (!c) return;
  let gs = 1, damp = .004;
  if (fase === 'cose') {
    gs = 0; damp = .05;
    if (frame > 4 && (hueco() < .006 || frame >= 100)) { if (c.cer) c.cer.fill(1); fase = 'cae'; f0 = frame; costurasVis.visible = false; chip('La tela cae sobre el maniquí'); }
  }
  if (fase === 'cae') gs = Math.min(1, (frame - f0) / 30);
  T.paso(c, man, 1 / 60, {sub: 10, zip: 2, gscale: gs, damp, drag: drag && drag.t ? {i: drag.i, t: drag.t} : null});
  frame++;
  if (fase !== 'cose') {
    let av = 0; const v = c.vel; for (let i = 0; i < v.length; i += 3) av += Math.sqrt(v[i] * v[i] + v[i + 1] * v[i + 1] + v[i + 2] * v[i + 2]);
    quieto = av / c.N < .012 && !drag ? quieto + 1 : 0;
    if (fase === 'cae' && frame - f0 > 40) fase = 'vive';
    if (fase === 'vive' && quieto > 45) { fase = 'reposo'; chip('En reposo. Arrastra la tela o cambia el tejido', true); }
  }
  actualizar();
}
function despertar() { if (!c) return; if (fase === 'reposo') { fase = 'vive'; quieto = 0; chip('La tela se mueve'); } if (!corriendo) { corriendo = true; botonPlay(); } }
function botonPlay() { const b = $('#bPlay'); b.querySelector('span').textContent = corriendo ? 'Pausa' : 'Seguir'; b.querySelector('svg').innerHTML = corriendo ? '<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>' : '<path d="M7 4l13 8-13 8z"/>'; }
function bucle() {
  requestAnimationFrame(bucle);
  if (c && corriendo && fase !== 'reposo') paso();
  if (controls) controls.update();
  if (renderer) renderer.render(scene, camera);
}

/* alfileres */
function pintarAlfileres() {
  if (alfileres) { scene.remove(alfileres); alfileres.geometry.dispose(); alfileres = null; }
  if (!c || !c.pinned.size) return;
  const g = new THREE.SphereGeometry(.011, 12, 8), m = new THREE.MeshStandardMaterial({color: 0xD1495B, roughness: .4});
  alfileres = new THREE.InstancedMesh(g, m, c.pinned.size); const M = new THREE.Matrix4(); let k = 0;
  c.pinned.forEach(i => { M.makeTranslation(c.pos[i * 3], c.pos[i * 3 + 1], c.pos[i * 3 + 2]); alfileres.setMatrixAt(k++, M); });
  scene.add(alfileres);
}

/* arrastrar la tela con el ratón */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plano = new THREE.Plane(), tmp = new THREE.Vector3();
function rayo(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); }
function tocar(e) {
  if (!malla) return null; rayo(e); const h = ray.intersectObject(malla, false)[0]; if (!h) return null;
  const f = h.face; let best = f.a, bd = 1e9; [f.a, f.b, f.c].forEach(i => { const d = tmp.set(c.pos[i * 3], c.pos[i * 3 + 1], c.pos[i * 3 + 2]).distanceToSquared(h.point); if (d < bd) { bd = d; best = i; } });
  return {i: best, p: h.point.clone()};
}
view.addEventListener('pointerdown', e => {
  if (!renderer || e.target !== renderer.domElement || e.button !== 0) return;
  const t = tocar(e); if (!t) return;
  e.stopPropagation(); e.preventDefault();
  if (e.shiftKey) {
    if (c.pinned.has(t.i)) c.pinned.delete(t.i); else c.pinned.add(t.i);
    T.aplicarTejido(c, T.TEJIDOS[S.tejido]); pintarAlfileres(); despertar(); CPS.toast(c.pinned.has(t.i) ? 'Alfiler puesto' : 'Alfiler quitado', 1200); return;
  }
  const dir = camera.getWorldDirection(new THREE.Vector3()); plano.setFromNormalAndCoplanarPoint(dir, t.p);
  drag = {i: t.i, t: [c.pos[t.i * 3], c.pos[t.i * 3 + 1], c.pos[t.i * 3 + 2]], id: e.pointerId};
  renderer.domElement.setPointerCapture(e.pointerId); renderer.domElement.style.cursor = 'grabbing'; despertar();
}, true);
view.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) { if (renderer && !drag && e.target === renderer.domElement && e.buttons === 0) renderer.domElement.style.cursor = tocar(e) ? 'grab' : ''; return; }
  rayo(e); if (ray.ray.intersectPlane(plano, tmp)) drag.t = [tmp.x, Math.max(.01, tmp.y), tmp.z];
}, true);
const soltar = e => { if (drag && e.pointerId === drag.id) { drag = null; renderer.domElement.style.cursor = ''; } };
view.addEventListener('pointerup', soltar, true); view.addEventListener('pointercancel', soltar, true);

/* ---------------- patrón plano (SVG) ---------------- */
const svg = $('#svg'), NS = 'http://www.w3.org/2000/svg';
let lay = null;   // colocación de las piezas en el dibujo
function contorno(p, paso = 1) {   // polilínea del contorno en cm
  const out = []; p.pts.forEach((_, k) => { const n = Math.max(2, Math.ceil(tramoLen(p, k) / paso)); for (let j = 0; j < n; j++) out.push(tramoPunto(p, k, j / n)); }); return out;
}
function tramoPts(p, k, paso = 1) { const n = Math.max(2, Math.ceil(tramoLen(p, k) / paso)), o = []; for (let j = 0; j <= n; j++) o.push(tramoPunto(p, k, j / n)); return o; }
function colocarPiezas(g, ancho, sep = 6) {   // en filas, con separación entre piezas
  const out = []; let x = 0, y = 0, fila = 0;
  g.pieces.forEach(p => {
    const q = contorno(p, 2), xs = q.map(v => v[0]), ys = q.map(v => -v[1]);
    const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], w = b[2] - b[0], h = b[3] - b[1];
    if (x > 0 && x + w > ancho) { x = 0; y += fila + sep + 2; fila = 0; }
    out.push({dx: x - b[0], dy: y - b[1], w, h}); x += w + sep; fila = Math.max(fila, h);
  });
  return out;
}
const XY = (o, q) => [q[0] + o.dx, -q[1] + o.dy];
function marcoMirror(g) {   // índice simétrico de cada punto y de cada tramo
  return g.pieces.map(p => {
    const n = p.pts.length, mp = p.pts.map(q => p.pts.findIndex(r => Math.abs(r[0] + q[0]) < .05 && Math.abs(r[1] - q[1]) < .05));
    const ms = p.pts.map((_, k) => { const a = mp[(k + 1) % n], b = mp[k]; if (a < 0 || b < 0) return -1; return (a + 1) % n === b ? a : -1; });
    return {mp, ms};
  });
}
let base = null, MIR = null;
function pintarPatron() {
  const g = patron(); base = PRENDAS[S.prenda].build(S.P, TALLAS[S.talla]); MIR = marcoMirror(base);
  const ancho = Math.max(120, ...g.pieces.map(p => { const xs = contorno(p, 3).map(v => v[0]); return Math.max(...xs) - Math.min(...xs); }));
  lay = colocarPiezas(g, ancho);
  let W = 0, H = 0; g.pieces.forEach((p, i) => { contorno(p, 3).forEach(q => { const [x, y] = XY(lay[i], q); W = Math.max(W, x); H = Math.max(H, y); }); });
  const m = 6; svg.setAttribute('viewBox', `${-m} ${-m} ${W + 2 * m} ${H + 2 * m}`);
  let s = '';
  // piezas
  g.pieces.forEach((p, i) => {
    const o = lay[i], q = contorno(p, 1).map(v => XY(o, v));
    s += `<path class="pz" d="M${q.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L')}Z"/>`;
    const xs = q.map(v => v[0]), ys = q.map(v => v[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    s += `<path class="gr" d="M${cx + 9} ${cy - 9}V${cy + 9}M${cx + 7.6} ${cy - 7.2}L${cx + 9} ${cy - 9}L${cx + 10.4} ${cy - 7.2}M${cx + 7.6} ${cy + 7.2}L${cx + 9} ${cy + 9}L${cx + 10.4} ${cy + 7.2}"/>`;
    s += `<text class="nm" x="${cx - 2}" y="${cy}">${esc(p.name)}</text><text class="sub" x="${cx - 2}" y="${cy + 3}">Talla ${S.talla} · corta 1</text>`;
  });
  // costuras con número y color
  g.seams.forEach((sm, si) => {
    const col = SEAMCOL[si % SEAMCOL.length];
    [sm.a, sm.b].forEach(([pi, k]) => {
      const q = tramoPts(g.pieces[pi], k, 1).map(v => XY(lay[pi], v)); s += `<path class="sm" stroke="${col}" d="M${q.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L')}"/>`;
      const mid = XY(lay[pi], tramoPunto(g.pieces[pi], k, .5)); s += `<circle cx="${mid[0]}" cy="${mid[1]}" r="1.7" fill="${col}"/><text class="nb" x="${mid[0]}" y="${mid[1] + .75}">${si + 1}</text>`;
    });
  });
  // tiradores
  if (editable()) g.pieces.forEach((p, i) => {
    p.seg.forEach((sg, k) => { if (sg && sg.c) { const A = XY(lay[i], p.pts[k]), B = XY(lay[i], p.pts[(k + 1) % p.pts.length]), C = XY(lay[i], sg.c);
      s += `<path class="hl" d="M${A[0]} ${A[1]}L${C[0]} ${C[1]}L${B[0]} ${B[1]}"/><circle class="hc" data-p="${i}" data-c="${k}" cx="${C[0]}" cy="${C[1]}" r="1.15"><title>Curva de ${esc(p.name)}</title></circle>`; } });
    p.pts.forEach((q, k) => { const P = XY(lay[i], q); s += `<circle class="h" data-p="${i}" data-k="${k}" cx="${P[0]}" cy="${P[1]}" r="1.3"><title>Punto de ${esc(p.name)}</title></circle>`; });
  });
  svg.innerHTML = s;
  // leyenda de costuras con sus longitudes
  $('#legend').innerHTML = g.seams.map((sm, si) => {
    const la = tramoLen(g.pieces[sm.a[0]], sm.a[1]), lb = tramoLen(g.pieces[sm.b[0]], sm.b[1]), d = Math.abs(la - lb);
    const quien = sm.a[0] === sm.b[0] ? esc(g.pieces[sm.a[0]].name) + ', se cierra sobre sí misma' : esc(g.pieces[sm.a[0]].name) + ' con ' + esc(g.pieces[sm.b[0]].name.toLowerCase());
    return `<li><b style="background:${SEAMCOL[si % SEAMCOL.length]}">${si + 1}</b><span>${quien} · ${nf(la)} y ${nf(lb)} cm${d > .6 ? ` <span class="w">· difieren ${nf(d)} cm, la tela se fruncirá</span>` : ''}</span></li>`;
  }).join('');
  $('#filaSim').hidden = !editable();
  $('#patNota').textContent = editable() ? 'Arrastra los puntos azules para cambiar la forma y los dorados para curvar escotes y sisas. Al soltar, la prenda se cose otra vez.' : 'La falda de vuelo es un sector de corona circular. Su forma se ajusta con las medidas de la izquierda.';
}
// arrastrar tiradores del patrón
let pd = null;
function svgPt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
svg.addEventListener('pointerdown', e => {
  const t = e.target; if (!t.classList || !(t.classList.contains('h') || t.classList.contains('hc'))) return;
  e.preventDefault(); svg.setPointerCapture(e.pointerId);
  const q = svgPt(e); pd = {pi: +t.dataset.p, k: t.dataset.k !== undefined ? +t.dataset.k : null, ck: t.dataset.c !== undefined ? +t.dataset.c : null, x: q.x, y: q.y, id: e.pointerId, mov: false};
});
svg.addEventListener('pointermove', e => {
  if (!pd || e.pointerId !== pd.id) return;
  const q = svgPt(e), dx = q.x - pd.x, dy = -(q.y - pd.y); pd.x = q.x; pd.y = q.y; if (!dx && !dy) return; pd.mov = true;
  const ed = S.edits[pd.pi] || (S.edits[pd.pi] = {p: {}, c: {}});
  const add = (o, k, a, b) => { const v = o[k] || [0, 0]; o[k] = [v[0] + a, v[1] + b]; };
  if (pd.k !== null) {
    add(ed.p, pd.k, dx, dy);
    const m = S.simetria && MIR[pd.pi].mp[pd.k]; if (S.simetria && m >= 0 && m !== pd.k) add(ed.p, m, -dx, dy); else if (S.simetria && m === pd.k) ed.p[pd.k][0] -= dx;
  } else {
    const m = S.simetria ? MIR[pd.pi].ms[pd.ck] : -1;
    if (m === pd.ck) add(ed.c, pd.ck, 0, dy); else { add(ed.c, pd.ck, dx, dy); if (m >= 0) add(ed.c, m, -dx, dy); }
  }
  pintarPatron();
});
const finPd = e => { if (pd && e.pointerId === pd.id) { const mov = pd.mov; pd = null; if (mov) { construir(); } } };
svg.addEventListener('pointerup', finPd); svg.addEventListener('pointercancel', finPd);

/* ---------------- panel izquierdo ---------------- */
function pintarPrendas() {
  $('#prendas').innerHTML = Object.entries(PRENDAS).map(([k, p]) => `<button data-k="${k}" aria-pressed="${k === S.prenda}"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="${p.icon}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${esc(p.t)}</button>`).join('');
  $$('#prendas button').forEach(b => b.onclick = () => { if (b.dataset.k === S.prenda) return; S.prenda = b.dataset.k; S.P = defP(S.prenda); S.edits = {}; S.proyecto = null; CPS.estado('Sin guardar'); pintarPrendas(); pintarParams(); rehacer(); });
}
function pintarParams() {
  $('#params').innerHTML = PRENDAS[S.prenda].params.map(([k, t, a, b, st]) => `<label class="sl"><span>${esc(t)}</span><output id="o_${k}">${nf(S.P[k])} ${k === 'plato' ? '%' : 'cm'}</output><input type="range" min="${a}" max="${b}" step="${st}" value="${S.P[k]}" data-k="${k}" aria-label="${esc(t)}"></label>`).join('');
  $$('#params input').forEach(i => { i.oninput = () => { S.P[i.dataset.k] = +i.value; $('#o_' + i.dataset.k).textContent = nf(+i.value) + (i.dataset.k === 'plato' ? ' %' : ' cm'); pintarPatron(); rehacerLuego(); }; });
}
function pintarTallas() {
  $('#tallas').innerHTML = Object.keys(TALLAS).map(k => `<button data-k="${k}" aria-pressed="${k === S.talla}">${k}</button>`).join('');
  const t = TALLAS[S.talla]; $('#medTalla').textContent = `Pecho ${t.pecho} · cintura ${t.cintura} · cadera ${t.cadera} cm`;
  $$('#tallas button').forEach(b => b.onclick = () => { S.talla = b.dataset.k; pintarTallas(); crearManiqui(); rehacer(); });
}
function pintarTejidos() {
  $('#tejidos').innerHTML = Object.entries(T.TEJIDOS).map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === S.tejido}">${esc(t.t)}<small>${esc(TEJD[k])} · ${t.gsm} g/m²</small></button>`).join('');
  $$('#tejidos button').forEach(b => b.onclick = () => { S.tejido = b.dataset.k; pintarTejidos(); material(); if (c) { T.aplicarTejido(c, T.TEJIDOS[S.tejido]); despertar(); } });
}
function pintarEstampados() {
  $('#estampados').innerHTML = ESTAMPADOS.map(k => `<button data-k="${k}" aria-pressed="${k === S.est}" title="${ESTN[k]}" aria-label="${ESTN[k]}" style="background-image:url(${muestra(k)})"></button>`).join('');
  $$('#estampados button').forEach(b => b.onclick = () => { S.est = b.dataset.k; pintarEstampados(); material(); });
}
function pintarCalidad() {
  $('#calidad').innerHTML = CALIDAD.map(([t], i) => `<button data-i="${i}" aria-pressed="${i === S.calidad}">${t}</button>`).join('');
  $$('#calidad button').forEach(b => b.onclick = () => { S.calidad = +b.dataset.i; pintarCalidad(); rehacer(); });
}
['col1', 'col2'].forEach(k => $('#' + k).oninput = e => { S[k] = e.target.value; material(); clearTimeout(pintarEstampados.t); pintarEstampados.t = setTimeout(pintarEstampados, 250); });
$('#escala').oninput = e => { S.escala = +e.target.value; if (malla) { const uv = malla.geometry.attributes.uv; for (let i = 0; i < uv.array.length; i++) uv.array[i] = c.uv[i] * 100 / S.escala; uv.needsUpdate = true; } };
$('#sim').onchange = e => { S.simetria = e.target.checked; };
$('#bDeshacer').onclick = () => { S.edits = {}; pintarPatron(); rehacer(); CPS.toast('Patrón original recuperado'); };
function rehacer() { pintarPatron(); construir(); }
let rT = 0; function rehacerLuego() { clearTimeout(rT); rT = setTimeout(construir, 350); }

/* botones de la vista */
$('#bCoser').onclick = () => construir();
$('#bPlay').onclick = () => { corriendo = !corriendo; if (corriendo && fase === 'reposo') { fase = 'vive'; quieto = 0; } botonPlay(); chip(corriendo ? 'La tela se mueve' : 'En pausa', !corriendo); };
$('#bPins').onclick = () => { if (!c) return; c.pinned.clear(); T.aplicarTejido(c, T.TEJIDOS[S.tejido]); pintarAlfileres(); despertar(); };
function vista(v) { const d = 3.4, a = {f: 0, l: Math.PI / 2, b: Math.PI}[v]; camera.position.set(Math.sin(a) * d, 1.3, Math.cos(a) * d); controls.target.set(0, 1.08, 0); controls.update(); }
$$('#vistas [data-v]').forEach(b => b.onclick = () => vista(b.dataset.v));

/* ---------------- exportar ---------------- */
function offsetPoly(q, d) {   // contorno desplazado hacia fuera d cm (q en sentido cualquiera)
  let A = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const sg = A > 0 ? 1 : -1, n = q.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = q[(i - 1 + n) % n], p1 = q[i], p2 = q[(i + 1) % n];
    const n1 = norm2([p1[1] - p0[1], -(p1[0] - p0[0])]), n2 = norm2([p2[1] - p1[1], -(p2[0] - p1[0])]);
    let m = norm2([n1[0] + n2[0], n1[1] + n2[1]]); const cs = Math.max(.35, m[0] * n2[0] + m[1] * n2[1]);
    out.push([p1[0] + m[0] * d / cs * sg, p1[1] + m[1] * d / cs * sg]);
  }
  return out;
}
const norm2 = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
function dibujoPatron() {   // piezas colocadas para imprimir, en cm, y hacia abajo
  const g = patron(), mg = $('#margen').checked ? 1 : 0;
  const anchoMax = Math.max(...g.pieces.map(p => { const xs = contorno(p, 2).map(v => v[0]); return Math.max(...xs) - Math.min(...xs); }));
  const L = colocarPiezas(g, Math.max(36, anchoMax + 2), 4 + 2 * mg).map(o => ({...o, dx: o.dx + mg + 1, dy: o.dy + mg + 1}));
  const piezas = g.pieces.map((p, i) => {
    const raw = contorno(p, .5), q = raw.map(v => XY(L[i], v)), out = mg ? offsetPoly(raw, mg).map(v => XY(L[i], v)) : null;
    const xs = q.map(v => v[0]), ys = q.map(v => v[1]); return {p, q, out, cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2};
  });
  const marcas = [];   // muescas de costura en los extremos
  g.seams.forEach((sm, si) => [sm.a, sm.b].forEach(([pi, k]) => { const m = XY(L[pi], tramoPunto(g.pieces[pi], k, .5)); marcas.push({x: m[0], y: m[1], n: si + 1}); }));
  let W = 0, H = 0; piezas.forEach(o => (o.out || o.q).forEach(v => { W = Math.max(W, v[0]); H = Math.max(H, v[1]); }));
  return {piezas, marcas, W: Math.max(W + mg + 2, 8), H: H + mg + 9, mg, cy: H + mg + 2.5};   // abajo queda sitio para el cuadrado de control
}
function patronSVG() {
  const D = dibujoPatron(), pl = q => 'M' + q.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L') + 'Z';
  let s = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${D.W.toFixed(1)}cm" height="${D.H.toFixed(1)}cm" viewBox="0 0 ${D.W.toFixed(2)} ${D.H.toFixed(2)}">\n<title>Patrón ${esc(PRENDAS[S.prenda].t)} · talla ${S.talla} · escala 1:1 · CreaPlástica Studio</title>\n<g fill="none" stroke="#000" stroke-width=".05">\n`;
  D.piezas.forEach(o => {
    if (o.out) s += `<path d="${pl(o.out)}"/>\n<path d="${pl(o.q)}" stroke-dasharray=".4 .25"/>\n`; else s += `<path d="${pl(o.q)}"/>\n`;
    s += `<path d="M${o.cx + 9} ${o.cy - 9}V${o.cy + 9}M${o.cx + 8.2} ${o.cy - 7.8}L${o.cx + 9} ${o.cy - 9}L${o.cx + 9.8} ${o.cy - 7.8}M${o.cx + 8.2} ${o.cy + 7.8}L${o.cx + 9} ${o.cy + 9}L${o.cx + 9.8} ${o.cy + 7.8}"/>\n`;
  });
  s += `</g>\n<g font-family="Arial, sans-serif" fill="#000" text-anchor="middle">\n`;
  D.piezas.forEach(o => { s += `<text x="${o.cx.toFixed(2)}" y="${o.cy.toFixed(2)}" font-size="1.4">${esc(o.p.name)}</text><text x="${o.cx.toFixed(2)}" y="${(o.cy + 1.8).toFixed(2)}" font-size=".9">Talla ${S.talla} · corta 1 · hilo recto</text>\n`; });
  D.marcas.forEach(m => { s += `<text x="${m.x.toFixed(2)}" y="${(m.y + .35).toFixed(2)}" font-size=".9" font-weight="bold">${m.n}</text>`; });
  s += `\n</g>\n<g fill="none" stroke="#000" stroke-width=".05"><rect x="1" y="${D.cy.toFixed(2)}" width="5" height="5"/></g><text x="3.5" y="${(D.cy + 2.7).toFixed(2)}" font-size=".6" text-anchor="middle" font-family="Arial">5 × 5 cm</text>\n</svg>\n`;
  return s;
}
$('#bSVG').onclick = () => { CPS.descargar(new Blob([patronSVG()], {type: 'image/svg+xml'}), CPS.limpio(nombreBase()) + '-patron.svg'); };
function cargarJsPDF() { return window.jspdf ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = '/studio/lib/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => ko(new Error('No se pudo cargar el generador de PDF')); document.head.appendChild(s); }); }
async function patronPDF() {
  await cargarJsPDF();
  const D = dibujoPatron(), doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', compress: true});
  const M = 10, PW = 190, PH = 277, W = D.W * 10, H = D.H * 10, nx = Math.ceil(W / PW), ny = Math.ceil(H / PH);
  // solo las hojas que tienen algo dibujado
  const hojas = []; for (let r = 0; r < ny; r++) for (let cc = 0; cc < nx; cc++) {
    const x0 = cc * PW / 10, y0 = r * PH / 10, x1 = x0 + PW / 10, y1 = y0 + PH / 10;
    const toca = (cc === 0 && D.cy >= y0 && D.cy <= y1) || D.piezas.some(o => { const q = o.out || o.q; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (Math.max(a[0], b[0]) >= x0 && Math.min(a[0], b[0]) <= x1 && Math.max(a[1], b[1]) >= y0 && Math.min(a[1], b[1]) <= y1) return true; } return false; });
    if (toca) hojas.push([r, cc]);
  }
  hojas.forEach(([r, cc], hi) => {
    if (hi) doc.addPage();
    const ox = M - cc * PW, oy = M - r * PH;
    doc.saveGraphicsState(); doc.rect(M, M, PW, PH, null); doc.clip(); doc.discardPath();
    doc.setLineWidth(.3); doc.setDrawColor(0);
    const linea = (q, dash) => { doc.setLineDashPattern(dash ? [3, 2] : [], 0); const d = []; for (let i = 1; i < q.length; i++) d.push([(q[i][0] - q[i - 1][0]) * 10, (q[i][1] - q[i - 1][1]) * 10]); doc.lines(d, ox + q[0][0] * 10, oy + q[0][1] * 10, [1, 1], 'S', true); };
    D.piezas.forEach(o => { if (o.out) { linea(o.out, false); linea(o.q, true); } else linea(o.q, false);
      doc.setLineDashPattern([], 0); const x = ox + (o.cx + 9) * 10, y0 = oy + (o.cy - 9) * 10, y1 = oy + (o.cy + 9) * 10; doc.line(x, y0, x, y1); doc.line(x - 8, y0 + 12, x, y0); doc.line(x + 8, y0 + 12, x, y0); doc.line(x - 8, y1 - 12, x, y1); doc.line(x + 8, y1 - 12, x, y1);
      doc.setFontSize(14); doc.text(o.p.name, ox + o.cx * 10, oy + o.cy * 10, {align: 'center'}); doc.setFontSize(9); doc.text('Talla ' + S.talla + ' · corta 1 · hilo recto', ox + o.cx * 10, oy + o.cy * 10 + 6, {align: 'center'}); });
    doc.setFontSize(10); D.marcas.forEach(m => doc.text(String(m.n), ox + m.x * 10, oy + m.y * 10 + 1.5, {align: 'center'}));
    { doc.setLineDashPattern([], 0); doc.rect(ox + 10, oy + D.cy * 10, 50, 50); doc.setFontSize(8); doc.text('Cuadrado de control de 5 cm', ox + 35, oy + D.cy * 10 + 26, {align: 'center'}); }
    doc.restoreGraphicsState();
    // marcas de unión y número de hoja
    doc.setLineDashPattern([], 0); doc.setLineWidth(.2); doc.setDrawColor(120);
    [[M, M], [M + PW, M], [M, M + PH], [M + PW, M + PH]].forEach(([x, y]) => { doc.line(x - 4, y, x + 4, y); doc.line(x, y - 4, x, y + 4); });
    doc.setFontSize(8); doc.setTextColor(90); doc.text(`${PRENDAS[S.prenda].t} · talla ${S.talla} · hoja ${hi + 1} de ${hojas.length} · fila ${r + 1}, columna ${cc + 1} · imprimir al 100 %`, 105, 293, {align: 'center'}); doc.setTextColor(0);
  });
  return doc.output('blob');
}
$('#bPDF').onclick = async () => { try { CPS.toast('Preparando el PDF'); CPS.descargar(await patronPDF(), CPS.limpio(nombreBase()) + '-patron-A4.pdf'); } catch (e) { CPS.toast(e.message, 4000); } };
function nombreBase() { return S.proyecto ? S.proyecto.nombre : PRENDAS[S.prenda].t + ' ' + S.talla; }

function grupoExport() {
  const g = new THREE.Group();
  const geo = malla.geometry.clone(); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, malla.material); m.name = PRENDAS[S.prenda].t; g.add(m);
  if (manMesh) { const mm = manMesh.clone(true); mm.name = 'Maniquí'; g.add(mm); }
  return g;
}
function glb() { return new Promise((ok, ko) => { if (!malla) return ko(new Error('Aún no hay prenda.')); new GLTFExporter().parse(grupoExport(), r => ok(new Blob([r], {type: 'model/gltf-binary'})), ko, {binary: true}); }); }
$('#bGLB').onclick = async () => { try { CPS.descargar(await glb(), CPS.limpio(nombreBase()) + '.glb'); } catch (e) { CPS.toast(e.message, 4000); } };
function mini() { renderer.render(scene, camera); return CPS.miniDe(renderer.domElement, 360); }
function medidas() { const b = new THREE.Box3().setFromBufferAttribute(malla.geometry.attributes.position), s = b.getSize(new THREE.Vector3()); return [s.x * 100, s.z * 100, s.y * 100]; }
function fuente() {
  const pos = c ? Array.from(c.pos, v => Math.round(v * 1e4) / 1e4) : null;
  return new Blob([JSON.stringify({v: 1, prenda: S.prenda, P: S.P, talla: S.talla, tejido: S.tejido, est: S.est, col1: S.col1, col2: S.col2, escala: S.escala, calidad: S.calidad, edits: S.edits, pos, pins: c ? [...c.pinned] : []})], {type: 'application/json'});
}
async function guardar(preguntar) {
  if (!malla) return null;
  let nombre = S.proyecto && S.proyecto.nombre;
  if (!nombre || preguntar) { nombre = await CPS.preguntar('Guardar en mi biblioteca', 'Nombre de la prenda', nombre || PRENDAS[S.prenda].t + ' ' + S.talla); if (!nombre) return null; }
  try {
    const id = await CPS.guardar({id: S.proyecto && S.proyecto.id, nombre, herramienta: 'moda', datos: await glb(), fuente: fuente(), fuenteTipo: 'moda', mini: mini(), medidas: medidas(), unidades: 'cm', asignatura: 'Diseño'});
    S.proyecto = {id, nombre}; CPS.estado(nombre + ' · guardado'); CPS.toast('Guardado en tu biblioteca'); return id;
  } catch (e) { CPS.toast('No se ha podido guardar. ' + e.message, 4000); return null; }
}
async function abrir(p) {
  if (p.herramienta !== 'moda' || p.fuenteTipo !== 'moda' || !p.fuente) { CPS.toast('Moda 3D solo abre prendas hechas con Moda 3D. Ese trabajo se abre en su herramienta.', 4500); return; }
  try {
    const d = JSON.parse(await p.fuente.text());
    if (!PRENDAS[d.prenda]) throw new Error('prenda desconocida');
    Object.assign(S, {prenda: d.prenda, P: {...defP(d.prenda), ...d.P}, talla: TALLAS[d.talla] ? d.talla : 'M', tejido: T.TEJIDOS[d.tejido] ? d.tejido : 'algodon', est: d.est || 'liso', col1: d.col1 || S.col1, col2: d.col2 || S.col2, escala: d.escala || 12, calidad: d.calidad ?? 1, edits: d.edits || {}});
    $('#col1').value = S.col1; $('#col2').value = S.col2; $('#escala').value = S.escala;
    pintarTodo(); crearManiqui(); material(); pintarPatron();
    construir(d.pos ? new Float32Array(d.pos) : null);
    if (c && d.pins && d.pins.length) { d.pins.forEach(i => i < c.N && c.pinned.add(i)); T.aplicarTejido(c, T.TEJIDOS[S.tejido]); pintarAlfileres(); }
    S.proyecto = {id: p.id, nombre: p.nombre}; CPS.estado(p.nombre);
  } catch (e) { CPS.toast('No se ha podido abrir esa prenda.', 4000); }
}

/* ---------------- barra, lecciones y atajos ---------------- */
document.getElementById('top').appendChild(CPS.barra('moda', {
  estado: 'Sin guardar', guardar: () => guardar(false),
  vr: async () => { const id = await guardar(false); if (id) CPS.enviarVR(id); },
  entregar: () => CPS.entregar({herramienta: 'moda', actividad: S.proyecto ? S.proyecto.nombre : 'Diseño de una prenda', detalle: PRENDAS[S.prenda].t + ' · talla ' + S.talla + ' · ' + T.TEJIDOS[S.tejido].t, mini: mini(),
    opciones: [{v: 'img', t: 'Captura de la vista', ext: 'png', get: () => new Promise(r => { renderer.render(scene, camera); renderer.domElement.toBlob(r, 'image/png'); })},
      {v: 'svg', t: 'Patrón a escala 1:1 (SVG)', ext: 'svg', get: async () => new Blob([patronSVG()], {type: 'image/svg+xml'})},
      {v: 'glb', t: 'Prenda en 3D (GLB)', ext: 'glb', get: glb}]}),
  ayuda: () => CPS.ayuda('Atajos de Moda 3D', [['Arrastrar la tela', 'Mover la prenda con la mano'], ['Mayús + clic', 'Poner o quitar un alfiler'], ['Arrastrar el fondo', 'Girar alrededor del maniquí'], ['Rueda', 'Acercar y alejar'], ['Espacio', 'Pausar o seguir'], ['R', 'Coser de nuevo y vestir'], ['F', 'Vista de frente']],
    'Cada pieza del patrón se coloca alrededor del maniquí y las costuras del mismo número se unen solas. Después la tela cae con su peso y su rigidez. Si dos costuras que se unen no miden lo mismo, la más larga se frunce.'),
  onAbrir: abrir
}));
window.addEventListener('keydown', e => {
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable) || document.querySelector('.cps-ov')) return;
  if (e.code === 'Space') { e.preventDefault(); $('#bPlay').click(); }
  else if (e.key === 'r' || e.key === 'R') construir();
  else if (e.key === 'f' || e.key === 'F') vista('f');
});
const LEC = [
  {t: 'Tu primera camiseta', nivel: 'Inicial', pasos: ['Elige Camiseta y la talla M.', 'Pulsa Coser y vestir y observa cómo las costuras doradas unen las piezas.', 'Cuando la tela esté en reposo, gira alrededor del maniquí arrastrando el fondo.', 'Cambia el estampado y los dos colores.', 'Guarda la prenda en tu biblioteca con un nombre.']},
  {t: 'Tejidos y caída', nivel: 'Inicial', pasos: ['Con la camiseta puesta, prueba Seda, Vaquero y Cuero sin volver a coser.', 'Fíjate en el tamaño de los pliegues. Un tejido rígido hace pliegues anchos y uno fluido, pliegues finos.', 'Compara el peso en g/m² de cada tejido.', 'Escribe en tu cuaderno qué tejido elegirías para una camisa de verano y por qué.']},
  {t: 'Cambiar el patrón', nivel: 'Medio', pasos: ['Con Simetría activada, arrastra el punto dorado del escote delantero hacia abajo.', 'Suelta y mira cómo se cose de nuevo con el escote más profundo.', 'Mueve un punto azul del bajo para hacer la camiseta más ancha abajo.', 'Revisa la lista de costuras. Si dos lados que se unen no miden lo mismo, la tela se frunce.', 'Pulsa Patrón original para volver a empezar.']},
  {t: 'La falda de vuelo', nivel: 'Medio', pasos: ['Elige Falda de vuelo.', 'Pon el vuelo al 50 % y luego al 100 %. Es una fracción de círculo.', 'Observa que el hueco de la cintura cambia de radio para que la cintura siga midiendo lo mismo.', 'Pon un alfiler con Mayús + clic en el bajo y arrastra la tela para ver cómo se mueve.']},
  {t: 'Del patrón a la tela real', nivel: 'Avanzado', pasos: ['Deja activado el margen de costura de 1 cm.', 'Descarga el PDF en A4 e imprímelo al 100 %, sin ajustar a la página.', 'Mide el cuadrado de control con una regla. Debe medir 5 cm.', 'Une las hojas por las marcas de las esquinas y recorta por la línea continua.', 'Coloca el papel sobre la tela con la flecha paralela al orillo y une las costuras del mismo número.']}
];
$('#lec').onclick = () => CPS.lecciones('Lecciones de Moda 3D', 'moda', LEC);

function pintarTodo() { pintarPrendas(); pintarTallas(); pintarParams(); pintarTejidos(); pintarEstampados(); pintarCalidad(); }
pintarTodo(); crearManiqui(); material(); pintarPatron(); construir(); resize(); bucle();
const ab = CPS.param('abrir'); if (ab) CPS.obtener(ab).then(p => { if (p) abrir(p); else CPS.toast('Ese trabajo no está en la biblioteca de este navegador.'); });
window.CPM = {S, get c() { return c; }, get fase() { return fase; }, avanzar: n => { for (let i = 0; i < n && fase !== "reposo"; i++) paso(); }, construir, patronSVG, patronPDF, glb, guardar};
