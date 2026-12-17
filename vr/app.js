// CreaPlástica VR · Pinta y anima · beta 2 · Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';
import {OrbitControls} from './lib/OrbitControls.js';
import {GLTFExporter} from './lib/GLTFExporter.js';
import {GLTFLoader} from './lib/GLTFLoader.js';
import {STLLoader} from './lib/STLLoader.js';
import {TransformControls} from './lib/TransformControls.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const view = $('#view'), tip = $('#tip');
const PAL = ['#1F2433','#FFFFFF','#B5584A','#E07A5F','#D8B04A','#F2CC8F','#81B29A','#4F6F65','#4E6E9E','#8FA6C4','#9B5DE5','#F4A6C0'];
const BR = {cinta: 'Cinta', tubo: 'Tubo', linea: 'Línea', pluma: 'Pluma', relleno: 'Relleno', spray: 'Spray', brillo: 'Brillo'};
const say = t => { tip.textContent = t; };
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- proyecto y escenas ---------- */
const newScene = name => ({name: name || 'Escena 1', fps: 8, n: 1, dur: [1], bg: '#e9edf3', floor: true, lit: true,
  cam: {mode: 'fija', A: {p: [0, 1.45, 2.4], t: [0, 1.15, 0]}, B: {p: [1.6, 1.3, 1.8], t: [0, 1.15, 0]}},
  layers: [{name: 'Fondo', vis: true, hold: true, frames: [[]], kf: {}}, {name: 'Personaje', vis: true, hold: false, frames: [[]], kf: {}}], props: []});
let P = {v: 2, sc: 0, scenes: [newScene()], assets: {}, audio: null, audioName: ''};
let doc = P.scenes[0], cur = 0, curL = 1, tool = 'paint', brush = 'cinta', color = '#B5584A', onion = true, playing = false, shot = false;
let SEL = new Set();
function fix(d) { d.dur ||= []; for (let i = 0; i < d.n; i++) d.dur[i] = d.dur[i] || 1; d.dur.length = d.n; d.props ||= []; d.layers.forEach(L => L.kf ||= {}); d.name ||= 'Escena'; return d; }
const U = [], R = [];
const snap = () => JSON.stringify({sc: P.sc, scenes: P.scenes});
function push() { U.push(snap()); if (U.length > 60) U.shift(); R.length = 0; }
function restore(s) { const o = JSON.parse(s); P.scenes = o.scenes.map(fix); P.sc = Math.min(o.sc, P.scenes.length - 1); doc = P.scenes[P.sc]; SEL.clear(); }
function undo() { if (!U.length) return say('No hay nada que deshacer.'); R.push(snap()); restore(U.pop()); afterLoad(); }
function redo() { if (!R.length) return; U.push(snap()); restore(R.pop()); afterLoad(); }
const fr = (L, i) => L.hold ? (L.frames[0] ||= []) : (L.frames[i] ||= []);
let saveT, warned = false;
function autosave() { histTick(); clearTimeout(saveT); saveT = setTimeout(() => {
  try { localStorage.setItem('cpvr', JSON.stringify(P)); } catch (e) {
    try { localStorage.setItem('cpvr', JSON.stringify({...P, audio: null, assets: {}})); if (!warned) { warned = true; say('El sonido y los decorados pesan mucho para guardarse solos. Usa «Guardar» para no perderlos.'); } } catch (_) {} } }, 700); }

/* ---------- three ---------- */
const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.xr.enabled = true;
view.prepend(renderer.domElement);
const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6)); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); scene.add(sun);
const camera = new THREE.PerspectiveCamera(50, 1, 0.01, 100);
camera.position.set(0, 1.45, 2.4);
const controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0, 1.15, 0); controls.enableDamping = true;
const floor = new THREE.Group(); root.add(floor);
const grid = new THREE.GridHelper(6, 30, 0x8FA6C4, 0xC9D2E0); grid.material.transparent = true; grid.material.opacity = .7; floor.add(grid);
const floorM = new THREE.Mesh(new THREE.CircleGeometry(3, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .35})); floorM.position.y = -.001; floor.add(floorM);
const propsG = new THREE.Group(); root.add(propsG);
let SELP = null;   // objeto 3D elegido
const art = new THREE.Group(); root.add(art);
const live = new THREE.Group(); root.add(live);
const guides = new THREE.Group(); root.add(guides);
const cursor = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 32), new THREE.MeshBasicMaterial({color: 0x343A56, transparent: true, opacity: .6, side: THREE.DoubleSide, depthTest: false}));
cursor.renderOrder = 9; cursor.visible = false; scene.add(cursor);
const canvasGrid = new THREE.GridHelper(2.4, 24, 0x4E6E9E, 0x8FA6C4); canvasGrid.material.transparent = true; canvasGrid.material.opacity = .25; canvasGrid.material.depthWrite = false; canvasGrid.visible = false; scene.add(canvasGrid);
const nikoRef = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide}));
new THREE.TextureLoader().load('niko.webp', t => { t.colorSpace = THREE.SRGBColorSpace; nikoRef.material.map = t; nikoRef.material.needsUpdate = true; const h = 1.25; nikoRef.scale.set(h * t.image.width / t.image.height, h, 1); nikoRef.position.set(0, h / 2, -.02); });
nikoRef.visible = false; guides.add(nikoRef);

function resize() { if (recording) return; const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(view);

/* ---------- geometría de trazos ---------- */
const wOf = s => s.w / 600;
function rnd(i) { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
function buildGeom(s) {
  const P0 = s.p, D = s.d, n = P0.length / 3, v = new THREE.Vector3(), pos = [], idx = [];
  const pt = i => new THREE.Vector3(P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]), dv = i => new THREE.Vector3(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]);
  if (s.b === 'forma') { const r = s.w / 200, c = pt(0), up = dv(0).normalize(), q = s.q ? new THREE.Vector3(...s.q).normalize() : new THREE.Vector3(1, 0, 0);
    const g = {esfera: () => new THREE.SphereGeometry(r, 24, 16), cubo: () => new THREE.BoxGeometry(r * 1.6, r * 1.6, r * 1.6), cilindro: () => new THREE.CylinderGeometry(r * .8, r * .8, r * 2, 24), cono: () => new THREE.ConeGeometry(r, r * 2, 24), toro: () => new THREE.TorusGeometry(r * .8, r * .3, 12, 32), piramide: () => new THREE.ConeGeometry(r, r * 2, 4)}[s.f || 'esfera']();
    const z = new THREE.Vector3().crossVectors(q, up).normalize(), x = new THREE.Vector3().crossVectors(up, z).normalize(); g.applyMatrix4(new THREE.Matrix4().makeBasis(x, up, z).setPosition(c)); return g; }
  if (n < 2 && s.b !== 'spray') return new THREE.SphereGeometry(Math.max(wOf(s) / 2, .003), 8, 6).translate(P0[0], P0[1], P0[2]);
  const taper = i => .3 + .7 * Math.min(1, i / 2, (n - 1 - i) / 2), kk = i => s.k ? (s.k[i] ?? 1) : 1;
  const done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  if (s.b === 'relleno' && n >= 3) {
    const pts = []; for (let i = 0; i < n; i++) pts.push(pt(i));
    const nr = new THREE.Vector3(); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; nr.x += (a.y - b.y) * (a.z + b.z); nr.y += (a.z - b.z) * (a.x + b.x); nr.z += (a.x - b.x) * (a.y + b.y); }
    if (nr.lengthSq() < 1e-10) nr.set(...(s.n || [0, 0, 1])); nr.normalize();
    const ax = Math.abs(nr.y) < .9 ? new THREE.Vector3(0, 1, 0).cross(nr).normalize() : new THREE.Vector3(1, 0, 0).cross(nr).normalize(), ay = new THREE.Vector3().crossVectors(nr, ax);
    const o = pts[0], p2 = pts.map(p => new THREE.Vector2(p.clone().sub(o).dot(ax), p.clone().sub(o).dot(ay)));
    const tri = THREE.ShapeUtils.triangulateShape(p2, []); pts.forEach(p => pos.push(p.x, p.y, p.z)); tri.forEach(t => idx.push(...t));
    return done();
  }
  if (s.b === 'spray') {
    const r = Math.max(.01, wOf(s) * 1.2), d = Math.max(.0016, wOf(s) / 14);
    for (let i = 0; i < n; i++) { const p = pt(i); for (let j = 0; j < 6; j++) { const q = i * 7 + j, a = rnd(q) * 6.283, b = Math.acos(2 * rnd(q + .5) - 1), rr = r * Math.cbrt(rnd(q + .3));
      const c = new THREE.Vector3(p.x + rr * Math.sin(b) * Math.cos(a), p.y + rr * Math.sin(b) * Math.sin(a), p.z + rr * Math.cos(b)), b0 = pos.length / 3;
      [[d, 0, 0], [-d, 0, 0], [0, d, 0], [0, -d, 0], [0, 0, d], [0, 0, -d]].forEach(o => pos.push(c.x + o[0], c.y + o[1], c.z + o[2]));
      [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]].forEach(t => idx.push(b0 + t[0], b0 + t[1], b0 + t[2])); } }
    return done();
  }
  if (s.b === 'cinta' || s.b === 'pluma' || s.b === 'relleno') {
    for (let i = 0; i < n; i++) { const p = pt(i), d = dv(i).multiplyScalar(wOf(s) / 2 * taper(i) * kk(i)); v.copy(p).sub(d); pos.push(v.x, v.y, v.z); v.copy(p).add(d); pos.push(v.x, v.y, v.z);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    return done();
  }
  const RS = s.b === 'linea' ? 4 : 7, r0 = s.b === 'linea' ? Math.max(.0018, wOf(s) / 10) : s.b === 'brillo' ? wOf(s) / 3 : wOf(s) / 2;
  for (let i = 0; i < n; i++) {
    const p = pt(i), t = pt(Math.min(n - 1, i + 1)).sub(pt(Math.max(0, i - 1))).normalize();
    let nn = dv(i); nn.sub(t.clone().multiplyScalar(nn.dot(t))); if (nn.lengthSq() < 1e-8) nn = new THREE.Vector3(0, 1, 0).cross(t); if (nn.lengthSq() < 1e-8) nn.set(1, 0, 0); nn.normalize();
    const b = new THREE.Vector3().crossVectors(t, nn), r = r0 * (s.b === 'linea' ? 1 : taper(i)) * kk(i);
    for (let k = 0; k < RS; k++) { const a = k / RS * Math.PI * 2; v.copy(p).addScaledVector(nn, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r); pos.push(v.x, v.y, v.z); }
    if (i) for (let k = 0; k < RS; k++) { const a = (i - 1) * RS + k, b2 = (i - 1) * RS + (k + 1) % RS; idx.push(a, b2, a + RS, b2, b2 + RS, a + RS); }
  }
  const c0 = pos.length / 3; let p = pt(0); pos.push(p.x, p.y, p.z); p = pt(n - 1); pos.push(p.x, p.y, p.z);
  for (let k = 0; k < RS; k++) { idx.push(c0, (k + 1) % RS, k); const e = (n - 1) * RS; idx.push(c0 + 1, e + k, e + (k + 1) % RS); }
  return done();
}
const GC = new WeakMap(), MC = new Map();
const geomOf = s => { let g = GC.get(s); if (!g) { g = buildGeom(s); GC.set(s, g); } return g; };
function matOf(s, ghost, ord = 0) {
  const o = s.o ?? 1, lit = doc.lit && (s.b === 'tubo' || s.b === 'linea' || s.b === 'forma') && !ghost, k = [s.c, s.b, lit, o, ghost || '', ord].join('|');
  let m = MC.get(k); if (m) return m;
  const col = ghost === 'prev' ? '#e05a5a' : ghost === 'next' ? '#3aa36b' : ghost === 'sel' ? '#F2C94C' : s.c;
  m = lit ? new THREE.MeshStandardMaterial({color: col, roughness: .75, metalness: 0}) : new THREE.MeshBasicMaterial({color: col, side: THREE.DoubleSide});
  if (s.b === 'brillo' && !ghost) { m.transparent = true; m.opacity = .95 * o; m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
  else if (o < 1 && !ghost) { m.transparent = true; m.opacity = o; m.depthWrite = false; }
  if (ghost === 'sel') { m.wireframe = true; m.depthTest = false; m.transparent = true; m.opacity = .9; }
  else if (ghost) { m.transparent = true; m.opacity = .28; m.depthWrite = false; }
  if (ord) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -ord * 4; }
  MC.set(k, m); return m;
}
const glowM = new Map();
function glowOf(s) { let m = glowM.get(s.c); if (!m) { m = new THREE.MeshBasicMaterial({color: s.c, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false}); glowM.set(s.c, m); } return m; }
const GG = new WeakMap();
function glowGeom(s) { let g = GG.get(s); if (!g) { g = buildGeom({...s, b: 'tubo', w: s.w * 2.2}); GG.set(s, g); } return g; }
function strokeMesh(s, ord = 0) { const m = new THREE.Mesh(geomOf(s), matOf(s, null, ord)); m.renderOrder = ord; if (s.b === 'brillo') m.add(new THREE.Mesh(glowGeom(s), glowOf(s))); return m; }

/* ---------- animación de capas (claves) ---------- */
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function xf(L, i) {
  const ks = Object.keys(L.kf || {}).map(Number).sort((a, b) => a - b); if (!ks.length) return null;
  const K = k => L.kf[k]; let a = ks[0], b = ks[ks.length - 1];
  if (i <= a) return K(a); if (i >= b) return K(b);
  for (let j = 0; j < ks.length - 1; j++) if (i >= ks[j] && i <= ks[j + 1]) { a = ks[j]; b = ks[j + 1]; break; }
  const t0 = (i - a) / (b - a), t = L.ease === false ? t0 : ease(t0), A = K(a), B = K(b);
  if (L.curve && ks.length >= 3) { const j = ks.indexOf(a), pts = ks.map(k => new THREE.Vector3(...K(k).t)), cr = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), u = (j + t) / (ks.length - 1); const v = cr.getPoint(Math.min(1, Math.max(0, u)));
    return {t: v.toArray(), r: A.r + (B.r - A.r) * t, s: A.s + (B.s - A.s) * t}; }
  return {t: A.t.map((v, k) => v + (B.t[k] - v) * t), r: A.r + (B.r - A.r) * t, s: A.s + (B.s - A.s) * t};
}
function applyXf(g, L, i) { g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(1); const x = xf(L, i); if (!x) return;
  const piv = L.piv || [0, 1, 0];
  const M = new THREE.Matrix4().makeTranslation(x.t[0] + piv[0], x.t[1] + piv[1], x.t[2] + piv[2]).multiply(new THREE.Matrix4().makeRotationY(x.r * Math.PI / 180)).multiply(new THREE.Matrix4().makeScale(x.s, x.s, x.s)).multiply(new THREE.Matrix4().makeTranslation(-piv[0], -piv[1], -piv[2]));
  M.decompose(g.position, g.quaternion, g.scale); }

/* ---------- mostrar ---------- */
const LG = [];
function show() {
  if (window.CPVRDIB) window.CPVRDIB.frame(doc, cur);
  art.clear(); LG.length = 0;
  doc.layers.forEach((L, li) => {
    const g = new THREE.Group(); LG[li] = g; art.add(g); if (!L.vis) return; applyXf(g, L, cur);
    fr(L, cur).forEach((s, si) => { const m = strokeMesh(s, li * 40 + Math.min(si, 39)); m.userData = {s, li}; g.add(m); if (SEL.has(s)) g.add(new THREE.Mesh(geomOf(s), matOf(s, 'sel'))); });
    if (onion && !playing && !recording && !proj && !L.hold && li === curL) {
      [['prev', cur - 1], ['next', cur + 1]].forEach(([gh, i]) => { if (i < 0 || i >= doc.n) return; const og = new THREE.Group(); applyXf(og, L, i); art.add(og); (L.frames[i] || []).forEach(s => og.add(new THREE.Mesh(geomOf(s), matOf(s, gh)))); });
    }
  });
  if (shot) camShot(doc.n > 1 ? cur / (doc.n - 1) : 0);
  ui();
}

/* ---------- interfaz ---------- */
function ui() {
  $('#hFrame').textContent = `${doc.name} · fotograma ${cur + 1} de ${doc.n}`;
  const L = doc.layers[curL]; $('#hLayer').textContent = 'Capa ' + (L ? L.name : '') + (L && L.hold ? ' · fija' : '');
  const box = $('#frames'); box.innerHTML = '';
  for (let i = 0; i < doc.n; i++) { const b = document.createElement('button'); b.className = 'fr' + (i === cur ? ' on' : '') + (doc.layers.some(L => !L.hold && (L.frames[i] || []).length) ? ' has' : '');
    b.innerHTML = (i + 1) + (doc.dur[i] > 1 ? `<span class="x">×${doc.dur[i]}</span>` : '') + (doc.layers.some(L => L.kf && L.kf[i]) ? '<span class="x" style="left:3px;right:auto">◆</span>' : '');
    b.style.flexBasis = (34 + 8 * Math.min(4, (doc.dur[i] || 1) - 1)) + 'px'; b.onclick = () => go(i); box.appendChild(b); }
  box.children[cur]?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  $('#dur').value = doc.dur[cur] || 1;
  const ly = $('#layers'); ly.innerHTML = '';
  doc.layers.forEach((L, i) => { const d = document.createElement('div'); d.className = 'ly' + (i === curL ? ' on' : '');
    d.innerHTML = `<button title="Ver u ocultar">${L.vis ? '👁' : '◌'}</button><input value="${L.name.replace(/"/g, '&quot;')}" aria-label="Nombre de la capa"><span class="hold${L.hold ? ' on' : ''}" title="Igual en todos los fotogramas">Fija</span><button title="Subir">↑</button><button title="Borrar la capa">✕</button>`;
    d.onclick = e => { if (e.target.tagName === 'BUTTON' || e.target.classList.contains('hold') || i === curL) return; curL = i; SEL.clear(); show(); const inp = $('#layers').children[i]?.querySelector('input'); if (e.target.tagName === 'INPUT' && inp) inp.focus(); };
    const [eye, , , up, del] = d.children;
    eye.onclick = e => { e.stopPropagation(); push(); L.vis = !L.vis; show(); autosave(); };
    d.querySelector('input').onchange = e => { push(); L.name = e.target.value || 'Capa'; ui(); autosave(); };
    d.querySelector('.hold').onclick = e => { e.stopPropagation(); push(); if (L.hold) { L.hold = false; const f0 = L.frames[0] || []; L.frames = Array.from({length: doc.n}, () => clone(f0)); } else { L.hold = true; L.frames = [clone(fr(L, cur))]; } SEL.clear(); show(); autosave(); };
    up.onclick = e => { e.stopPropagation(); if (!i) return; push(); [doc.layers[i - 1], doc.layers[i]] = [doc.layers[i], doc.layers[i - 1]]; curL = i - 1; show(); autosave(); };
    del.onclick = e => { e.stopPropagation(); if (doc.layers.length < 2) return say('Tiene que quedar al menos una capa.'); if (!confirm('¿Borrar la capa «' + L.name + '» con todos sus dibujos?')) return; push(); doc.layers.splice(i, 1); curL = Math.min(curL, doc.layers.length - 1); SEL.clear(); show(); autosave(); };
    ly.appendChild(d); });
  const ob = doc.props || [];
  if (ob.length) { const h = document.createElement('div'); h.className = 'lyh'; h.textContent = 'Objetos 3D'; ly.appendChild(h);
    ob.forEach(pr => { const d = document.createElement('div'); d.className = 'ly obj' + (pr.id === SELP ? ' on' : '');
      d.innerHTML = `<button title="Ver u ocultar">${pr.vis === false ? '◌' : '👁'}</button><span class="pn">${pr.name.replace(/</g, '&lt;')}</span><span class="hold" title="Objeto 3D de la biblioteca o importado">3D</span><button title="Quitar de la escena">✕</button>`;
      const [eye, , , del] = d.children;
      d.onclick = e => { if (e.target.tagName === 'BUTTON') return; if (pr.vis === false) { pr.vis = true; buildProps(); } elegirProp(pr.id); };
      eye.onclick = e => { e.stopPropagation(); push(); pr.vis = pr.vis === false; if (pr.vis === false && SELP === pr.id) soltarProp(); buildProps(); ui(); autosave(); };
      del.onclick = e => { e.stopPropagation(); push(); const i = doc.props.indexOf(pr); if (i >= 0) doc.props.splice(i, 1); if (SELP === pr.id) soltarProp(); buildProps(); propsKey = ''; ui(); autosave(); };
      ly.appendChild(d); }); }
  const kx = L && xf(L, cur), kk = L && L.kf ? Object.keys(L.kf).map(k => +k + 1).sort((a, b) => a - b) : [];
  if (document.activeElement !== $('#kfR')) $('#kfR').value = kx ? kx.r : 0; if (document.activeElement !== $('#kfS')) $('#kfS').value = Math.round((kx ? kx.s : 1) * 100); $('#kfEase').checked = !L || L.ease !== false;
  $('#kfInfo').textContent = kk.length ? 'Claves en los fotogramas ' + kk.join(', ') + (L.kf[cur] ? '. Estás en una clave.' : '.') : 'Esta capa no tiene claves de movimiento.';
  $('#selInfo').textContent = SEL.size ? `${SEL.size} trazo${SEL.size > 1 ? 's' : ''} seleccionado${SEL.size > 1 ? 's' : ''}. Usa Mover para arrastrar.` : 'Nada seleccionado. Con la flecha haz clic en un trazo; con Mayúsculas añades más.';
  $('#fps').value = doc.fps; $('#bOnion').classList.toggle('on', onion); $('#bShot').classList.toggle('on', shot);
  $$('#sw button').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === color.toLowerCase())); $('#col').value = color;
  $$('[data-b]').forEach(b => b.classList.toggle('on', b.dataset.b === brush)); $$('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tool));
  scenesUI(); propsUI(); hudVR(); tutCheck(); if (typeof extraUI === 'function') extraUI();
}
$('#sw').innerHTML = PAL.map(c => `<button data-c="${c}" style="background:${c}" title="${c}"></button>`).join('');
$('#sw').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { color = b.dataset.c; ui(); } };
$('#col').oninput = e => { color = e.target.value; ui(); };
$$('[data-b]').forEach(b => b.onclick = () => { brush = b.dataset.b; if (tool !== 'paint') setTool('paint'); ui(); if (brush === 'relleno') say('Dibuja el contorno de la forma y al soltar se rellena.'); if (brush === 'pluma') say('La pluma hace el trazo más fino cuanto más rápido pintas.'); if (brush === 'brillo') say('El brillo es un trazo de luz. Queda mejor con un fondo oscuro.'); });
const TIPS = {paint: 'Arrastra para pintar. Botón derecho o dos dedos para girar, rueda o pellizco para acercar.', erase: 'Pasa por encima de un trazo para borrarlo, en la capa y el fotograma actuales.', pick: 'Haz clic en un trazo para coger su color y su pincel.', nav: 'Arrastra para girar alrededor de la escena. Con la rueda acercas.', sel: 'Haz clic en un trazo para seleccionarlo. Con Mayúsculas añades más. Clic en el vacío para soltar.', move: 'Arrastra para mover lo seleccionado. Sin nada seleccionado, mueves la capa entera y se guarda una clave en este fotograma.'};
function setTool(t) { tool = t; controls.mouseButtons = {LEFT: t === 'nav' ? THREE.MOUSE.ROTATE : null, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE};
  controls.touches = {ONE: t === 'nav' ? THREE.TOUCH.ROTATE : null, TWO: THREE.TOUCH.DOLLY_ROTATE}; say(TIPS[t]); if (t === 'sel') $('#selBox').open = true; ui(); }
$$('[data-t]').forEach(b => b.onclick = () => setTool(b.dataset.t));
$('#addLayer').onclick = () => { push(); doc.layers.push({name: 'Capa ' + (doc.layers.length + 1), vis: true, hold: false, frames: Array.from({length: doc.n}, () => []), kf: {}}); curL = doc.layers.length - 1; SEL.clear(); show(); autosave(); };
$('#bg').oninput = e => { doc.bg = e.target.value; applyScene(); autosave(); };
$('#floor').onchange = e => { doc.floor = e.target.checked; applyScene(); autosave(); };
$('#lit').onchange = e => { doc.lit = e.target.checked; show(); autosave(); };
$('#gNiko').onchange = e => { nikoRef.visible = e.target.checked; };
function applyScene() { scene.background = new THREE.Color(doc.bg); floor.visible = doc.floor; $('#bg').value = doc.bg; $('#floor').checked = doc.floor; $('#lit').checked = doc.lit; $('#camMode').value = doc.cam.mode; buildProps(); }
$('#sideTog').onclick = () => $('#side').classList.toggle('open');
$('#bHelp').onclick = () => $('#help').showModal();

/* ---------- fotogramas ---------- */
function go(i) { cur = (i + doc.n) % doc.n; SEL.clear(); show(); }
$('#bPrev').onclick = () => go(cur - 1); $('#bNext').onclick = () => go(cur + 1);
function shiftKf(at, by) { doc.layers.forEach(L => { const o = {}; Object.entries(L.kf || {}).forEach(([k, v]) => { k = +k; if (by < 0 && k === at) return; o[k >= at ? k + by : k] = v; }); L.kf = o; }); }
function addFrame(copy) { push(); doc.layers.forEach(L => { if (!L.hold) L.frames.splice(cur + 1, 0, copy ? clone(fr(L, cur)) : []); }); doc.dur.splice(cur + 1, 0, 1); shiftKf(cur + 1, 1); doc.n++; cur++; SEL.clear(); show(); autosave(); say(copy ? 'Fotograma copiado. Cambia un poco el dibujo para que se mueva.' : 'Fotograma vacío. El papel cebolla te enseña el anterior en rojo.'); }
$('#bDup').onclick = () => addFrame(true); $('#bAddF').onclick = () => addFrame(false);
$('#bDelF').onclick = () => { if (doc.n < 2) return say('Tiene que quedar al menos un fotograma.'); push(); doc.layers.forEach(L => { if (!L.hold) L.frames.splice(cur, 1); }); doc.dur.splice(cur, 1); shiftKf(cur, -1); doc.n--; cur = Math.min(cur, doc.n - 1); SEL.clear(); show(); autosave(); };
$('#bOnion').onclick = () => { onion = !onion; show(); };
$('#dur').onchange = e => { push(); doc.dur[cur] = +e.target.value; ui(); autosave(); };
$('#fps').onchange = e => { doc.fps = Math.max(1, Math.min(24, +e.target.value || 8)); autosave(); if (playing) { play(); play(); } };
let playT, tick = 0;
const sceneSecs = d => d.dur.reduce((a, b) => a + b, 0) / d.fps;
const tAt = i => { let t = 0; for (let j = 0; j < P.sc; j++) t += sceneSecs(P.scenes[j]); for (let j = 0; j < i; j++) t += doc.dur[j] / doc.fps; return t; };
function play() { playing = !playing; clearTimeout(playT); $('#bPlay').innerHTML = playing ? '<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 5v14l11-7z"/></svg>';
  if (playing) { SEL.clear(); tick = 0; if (audioEl) { try { audioEl.currentTime = tAt(cur); } catch (e) {} audioEl.play().catch(() => {}); } show();
    const step = () => { if (!playing) return; if (++tick >= (doc.dur[cur] || 1)) { tick = 0; const nx = cur + 1;
        if (nx >= doc.n && proj && P.scenes.length > 1) { P.sc = (P.sc + 1) % P.scenes.length; doc = P.scenes[P.sc]; cur = 0; applyScene(); if (audioEl && P.sc === 0) audioEl.currentTime = 0; }
        else { if (nx >= doc.n && audioEl) audioEl.currentTime = tAt(0); cur = nx % doc.n; } show(); }
      playT = setTimeout(step, 1000 / doc.fps); };
    playT = setTimeout(step, 1000 / doc.fps); }
  else { audioEl?.pause(); show(); } }
$('#bPlay').onclick = play;

/* ---------- escenas ---------- */
function setScene(i) { if (playing) play(); P.sc = i; doc = P.scenes[i]; cur = 0; curL = Math.min(1, doc.layers.length - 1); SEL.clear(); afterLoad(); }
function scenesUI() { const box = $('#scenes'); box.innerHTML = '';
  P.scenes.forEach((d, i) => { const e = document.createElement('div'); e.className = 'sc' + (i === P.sc ? ' on' : '');
    e.innerHTML = `<span class="note" style="margin:0">${i + 1}</span><input value="${d.name.replace(/"/g, '&quot;')}"><span class="note" style="margin:0">${d.n} f</span><button title="Subir">↑</button><button title="Borrar">✕</button>`;
    e.onclick = ev => { if (ev.target.tagName !== 'BUTTON' && i !== P.sc) setScene(i); };
    e.querySelector('input').onchange = ev => { push(); d.name = ev.target.value || 'Escena'; ui(); autosave(); };
    const bs = e.querySelectorAll('button');
    bs[0].onclick = () => { if (!i) return; push(); [P.scenes[i - 1], P.scenes[i]] = [P.scenes[i], P.scenes[i - 1]]; P.sc = P.scenes.indexOf(doc); ui(); autosave(); };
    bs[1].onclick = () => { if (P.scenes.length < 2) return say('Tiene que quedar al menos una escena.'); if (!confirm('¿Borrar la escena «' + d.name + '»?')) return; push(); P.scenes.splice(i, 1); setScene(Math.min(P.sc, P.scenes.length - 1)); };
    box.appendChild(e); }); }
$('#scAdd').onclick = () => { push(); const d = newScene('Escena ' + (P.scenes.length + 1)); d.cam = clone(doc.cam); P.scenes.push(d); setScene(P.scenes.length - 1); say('Escena nueva. Cada escena tiene su decorado y su cámara.'); };
$('#scDup').onclick = () => { push(); const d = clone(doc); d.name = doc.name + ' (copia)'; P.scenes.splice(P.sc + 1, 0, fix(d)); setScene(P.sc + 1); };

/* ---------- cámara de rodaje ---------- */
const V = a => new THREE.Vector3(...a);
function camAt(t, d = doc) { const c = d.cam, A = {p: V(c.A.p), t: V(c.A.t)};
  if (c.mode === 'giro') { const o = A.p.clone().sub(A.t); o.applyAxisAngle(new THREE.Vector3(0, 1, 0), t * Math.PI * 2 * (d.n > 1 ? (d.n - 1) / d.n : 1)); return {p: A.t.clone().add(o), t: A.t}; }
  if (c.mode === 'trav') return {p: A.p.lerp(V(c.B.p), t), t: A.t.lerp(V(c.B.t), t)};
  return A; }
function camShot(t) { const k = camAt(t); camera.position.copy(k.p); controls.target.copy(k.t); camera.lookAt(k.t); }
const curView = () => ({p: camera.position.toArray().map(x => +x.toFixed(3)), t: controls.target.toArray().map(x => +x.toFixed(3))});
$('#camMode').onchange = e => { push(); doc.cam.mode = e.target.value; autosave(); if (shot) show(); say({fija: 'La cámara se queda quieta en el plano A.', giro: 'La cámara da una vuelta alrededor del punto al que mira el plano A.', trav: 'La cámara va del plano A al plano B durante la escena.'}[doc.cam.mode]); };
$('#camA').onclick = () => { push(); doc.cam.A = curView(); autosave(); say('Plano A guardado con la vista actual.'); };
$('#camB').onclick = () => { push(); doc.cam.B = curView(); doc.cam.mode = 'trav'; applyScene(); autosave(); say('Plano B guardado. El movimiento es ahora un travelling de A a B.'); };
$('#bShot').onclick = () => { shot = !shot; controls.enabled = !shot; if (shot) say('Estás viendo por la cámara de rodaje. Pulsa otra vez para volver a la vista libre.'); show(); };
$('#bFront').onclick = () => { shot = false; controls.enabled = true; camera.position.set(0, 1.25, 2.4); controls.target.set(0, 1.15, 0); show(); };
$('#bTop').onclick = () => { shot = false; controls.enabled = true; camera.position.set(0, 3.6, .01); controls.target.set(0, 1, 0); show(); };

/* ---------- pintar, seleccionar y mover ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane();
const prs = e => Math.max(.12, Math.min(1.5, (e.pressure || .5) * 1.5));
let PIV = null, rotD = null, SHAPE = 'esfera', penErase = false, stroke = null, liveMesh = null, pid = null, pointers = new Set(), mv = null, lastT = 0;
function setNDC(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); }
function viewN() { return camera.position.clone().sub(controls.target).normalize(); }
function canvasPlane(through) { const nrm = viewN(); const o = through ? through.clone() : controls.target.clone().addScaledVector(nrm, +$('#depth').value / 100); plane.setFromNormalAndCoplanarPoint(nrm, o); return nrm; }
function hitPlane(e, through) { setNDC(e); const nrm = canvasPlane(through), p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return null; return {p: root.worldToLocal(p), nrm}; }
function begin(s) { stroke = s; const o = curL * 40 + 39; liveMesh = new THREE.Mesh(new THREE.BufferGeometry(), matOf(s, null, o)); liveMesh.renderOrder = o; live.add(liveMesh); }
function addPt(p, d, k) { const P0 = stroke.p, n = P0.length / 3; if (n) { const q = new THREE.Vector3(P0[n * 3 - 3], P0[n * 3 - 2], P0[n * 3 - 1]); if (q.distanceTo(p) < Math.max(.0025, wOf(stroke) / (stroke.b === 'spray' ? 2 : 5))) return; }
  P0.push(+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)); stroke.d.push(+d.x.toFixed(3), +d.y.toFixed(3), +d.z.toFixed(3)); if (stroke.k) stroke.k.push(+(k ?? 1).toFixed(2));
  if (n === 1) { stroke.d[0] = stroke.d[3]; stroke.d[1] = stroke.d[4]; stroke.d[2] = stroke.d[5]; if (stroke.k) stroke.k[0] = stroke.k[1]; }
  liveMesh.geometry.dispose(); liveMesh.geometry = buildGeom(stroke.b === 'relleno' ? {...stroke, b: 'cinta'} : stroke); }
function invLayer(p) { const g = LG[curL]; if (!g) return p; g.updateMatrix(); return p.clone().applyMatrix4(g.matrix.clone().invert()); }
function toLayer(s) { const L = doc.layers[curL], g = LG[curL]; if (!g || !xf(L, cur)) return; g.updateMatrix(); const M = g.matrix.clone().invert(), R3 = new THREE.Matrix3().setFromMatrix4(M);
  for (let i = 0; i < s.p.length; i += 3) { const v = new THREE.Vector3(s.p[i], s.p[i + 1], s.p[i + 2]).applyMatrix4(M), d = new THREE.Vector3(s.d[i], s.d[i + 1], s.d[i + 2]).applyMatrix3(R3).normalize(); s.p.splice(i, 3, +v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)); s.d.splice(i, 3, +d.x.toFixed(3), +d.y.toFixed(3), +d.z.toFixed(3)); } }
function end(vr) { if (!stroke) return; live.remove(liveMesh); liveMesh.geometry.dispose(); liveMesh = null; const s = stroke; stroke = null;
  delete s.pen; if (s.p.length < 3 && s.b !== 'spray') return; push(); const L = doc.layers[curL]; L.vis = true; if (!vr) toLayer(s);
  fr(L, cur).push(s);
  if ($('#sym').value === '1') { const m = clone(s); for (let i = 0; i < m.p.length; i += 3) { m.p[i] = -m.p[i]; m.d[i] = -m.d[i]; } if (m.n) m.n[0] = -m.n[0]; fr(L, cur).push(m); }
  show(); autosave(); }
function pickAt(e) { setNDC(e); const ms = []; LG.forEach(g => g && g.children.forEach(m => m.userData.s && ms.push(m))); const h = ray.intersectObjects(ms, false)[0]; return h && h.object.userData; }
const cv = renderer.domElement;
cv.addEventListener('contextmenu', e => e.preventDefault());
const selCenter = () => { const b = new THREE.Box3(); SEL.forEach(s => { for (let i = 0; i < s.p.length; i += 3) b.expandByPoint(new THREE.Vector3(s.p[i], s.p[i + 1], s.p[i + 2])); }); return b.isEmpty() ? new THREE.Vector3(0, 1, 0) : b.getCenter(new THREE.Vector3()); };
cv.addEventListener('pointerdown', e => {
  pointers.add(e.pointerId); if (pointers.size > 1) { if (stroke) { live.remove(liveMesh); stroke = null; } mv = null; return; }
  if (e.button !== 0 || shot || playing) return;
  if (tcP.dragging || (SELP && tcP.axis)) return;
  if (tool === 'sel' || tool === 'move' || tool === 'nav') { const id = pickProp(e); if (id) { elegirProp(id); return; } if (SELP && tool !== 'nav') soltarProp(); }
  const pen = e.pointerType === 'pen' && $('#press').checked;
  if (e.pointerType === 'pen' && (e.buttons & 32)) { pid = e.pointerId; penErase = true; eraseAt(e); return; }
  if (tool === 'paint') { const h = hitPlane(e); if (!h) return; pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) {} lastT = performance.now();
    begin({b: brush, c: color, w: +$('#size').value, ...(+$('#opa').value < 100 ? {o: +$('#opa').value / 100} : {}), p: [], d: [], ...(brush === 'pluma' || (pen && brush !== 'spray' && brush !== 'relleno') ? {k: []} : {}), ...(pen ? {pen: 1} : {}), ...(brush === 'relleno' ? {n: h.nrm.toArray().map(v => +v.toFixed(3))} : {})});
    addPt(h.p, new THREE.Vector3(0, 1, 0), pen ? prs(e) : 1); }
  if (tool === 'shape') { const h = hitPlane(e); if (!h) return; const up = new THREE.Vector3(0, 1, 0), s0 = {b: 'forma', f: SHAPE, c: color, w: +$('#size').value * 2, ...(+$('#opa').value < 100 ? {o: +$('#opa').value / 100} : {}), p: h.p.toArray().map(v => +v.toFixed(4)), d: [0, 1, 0], q: [1, 0, 0]};
    if (SHAPE !== 'esfera') s0.p[1] = Math.max(s0.p[1], 0); stroke = null; push(); const L = doc.layers[curL]; L.vis = true; toLayer(s0); fr(L, cur).push(s0); SEL = new Set([s0]); show(); autosave(); say('Forma colocada. Con Mover la arrastras y en Selección la giras o la escalas.'); return; }
  if (tool === 'pivot') { setNDC(e); const g = LG[curL]; if (!g) return; g.updateMatrixWorld(); const h = ray.intersectObjects(g.children.filter(m => m.userData.s), false)[0]; let w = h ? h.point.clone() : null; if (!w) { const hp = hitPlane(e); if (!hp) return; w = root.localToWorld(hp.p.clone()); } PIV = g.worldToLocal(w); pivMark(); say('Articulación colocada. Selecciona lo que quieres girar (por ejemplo el brazo) y usa la herramienta Girar.'); return; }
  if (tool === 'rot') { if (!SEL.size) return say('Primero selecciona trazos con la flecha y coloca la articulación.'); pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) {} push(); rotD = {x: e.clientX, a: 0}; return; }
  if (tool === 'erase') { pid = e.pointerId; eraseAt(e); }
  if (tool === 'pick') { const u = pickAt(e); if (u) { color = u.s.c; brush = u.s.b; $('#size').value = u.s.w; $('#opa').value = Math.round((u.s.o ?? 1) * 100); setTool('paint'); } }
  if (tool === 'sel') { const u = pickAt(e); if (!u) { SEL.clear(); } else { if (u.li !== curL) { curL = u.li; SEL.clear(); } if (e.shiftKey) { SEL.has(u.s) ? SEL.delete(u.s) : SEL.add(u.s); } else { SEL.clear(); SEL.add(u.s); } } show(); }
  if (tool === 'move') { const L = doc.layers[curL]; if (!L) return; pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    const g = LG[curL]; g.updateMatrixWorld(); const c = SEL.size ? g.localToWorld(selCenter()) : root.localToWorld(new THREE.Vector3(...(L.piv || [0, 1, 0])).add(new THREE.Vector3(...((xf(L, cur) || {t: [0, 0, 0]}).t))));
    const h = hitPlane(e, c); if (!h) return; push(); mv = {last: h.p, c, sel: SEL.size > 0};
    if (!mv.sel) { L.kf ||= {}; L.kf[cur] = clone(xf(L, cur) || {t: [0, 0, 0], r: 0, s: 1}); } }
});
cv.addEventListener('pointermove', e => {
  if (tool === 'paint' && !stroke && pointers.size < 2 && !shot) { const h = hitPlane(e); if (h) { cursor.visible = true; cursor.position.copy(root.localToWorld(h.p.clone())); cursor.lookAt(cursor.position.clone().add(h.nrm)); cursor.scale.setScalar(Math.max(wOf({w: +$('#size').value}) / 2, .004));
    canvasGrid.visible = $('#gCanvas').checked; if (canvasGrid.visible) { canvasGrid.position.copy(controls.target).addScaledVector(h.nrm, +$('#depth').value / 100); canvasGrid.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), h.nrm); } } }
  if (e.pointerId !== pid) return;
  if (stroke) { const h = hitPlane(e); if (!h) return; const P0 = stroke.p, n = P0.length / 3, q = new THREE.Vector3(P0[n * 3 - 3], P0[n * 3 - 2], P0[n * 3 - 1]);
    const t = h.p.clone().sub(q); if (t.lengthSq() < 1e-10) return; const d = new THREE.Vector3().crossVectors(h.nrm, t).normalize();
    const now = performance.now(), sp = t.length() / Math.max(1, now - lastT) * 1000; lastT = now; addPt(h.p, d, stroke.pen ? prs(e) * (stroke.b === 'pluma' ? Math.max(.4, Math.min(1, 1.3 - sp * .6)) : 1) : Math.max(.25, Math.min(1.4, 1.4 - sp * .9))); cursor.position.copy(root.localToWorld(h.p.clone())); }
  else if (mv) { const h = hitPlane(e, mv.c); if (!h) return; const dlt = h.p.clone().sub(mv.last); mv.last = h.p; mv.c.add(dlt);
    if (mv.sel) { const g = LG[curL]; g.updateMatrix(); const R3 = new THREE.Matrix3().setFromMatrix4(g.matrix.clone().invert()), dl = dlt.clone().applyMatrix3(R3);
      SEL.forEach(s => { for (let i = 0; i < s.p.length; i += 3) { s.p[i] = +(s.p[i] + dl.x).toFixed(4); s.p[i + 1] = +(s.p[i + 1] + dl.y).toFixed(4); s.p[i + 2] = +(s.p[i + 2] + dl.z).toFixed(4); } GC.delete(s); GG.delete(s); }); }
    else { const k = doc.layers[curL].kf[cur]; k.t = k.t.map((v, i) => +(v + dlt.getComponent(i)).toFixed(4)); }
    show(); }
  else if (rotD) { const a = (e.clientX - rotD.x) * .5, da = a - rotD.a; rotD.a = a; if (Math.abs(da) > .01) selXfQuiet(new THREE.Matrix4().makeRotationAxis(viewN(), -da * Math.PI / 180)); }
  else if ((tool === 'erase' || penErase) && e.buttons) eraseAt(e);
});
const up = e => { pointers.delete(e.pointerId); if (e.pointerId === pid) { pid = null; penErase = false; if (rotD) { rotD = null; autosave(); } if (mv) { const was = mv.sel; mv = null; autosave(); if (!was) say('Clave guardada en el fotograma ' + (cur + 1) + '. Pon otra en otro fotograma y el programa hará el movimiento intermedio.'); } end(); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { cursor.visible = false; canvasGrid.visible = false; });
function eraseAt(e) { const u = pickAt(e); if (!u || u.li !== curL) return; const arr = fr(doc.layers[u.li], cur), i = arr.indexOf(u.s); if (i < 0) return; push(); arr.splice(i, 1); SEL.delete(u.s); show(); autosave(); }

/* ---------- acciones con la selección ---------- */
function selXf(M) { if (!SEL.size) return say('Primero selecciona trazos con la flecha.'); push(); const c = PIV ? PIV.clone() : selCenter(), T = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(M).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)), R3 = new THREE.Matrix3().setFromMatrix4(M);
  const sc = new THREE.Vector3().setFromMatrixScale(M).x;
  SEL.forEach(s => { for (let i = 0; i < s.p.length; i += 3) { const v = new THREE.Vector3(s.p[i], s.p[i + 1], s.p[i + 2]).applyMatrix4(T), d = new THREE.Vector3(s.d[i], s.d[i + 1], s.d[i + 2]).applyMatrix3(R3).normalize(); s.p.splice(i, 3, +v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)); s.d.splice(i, 3, +d.x.toFixed(3), +d.y.toFixed(3), +d.z.toFixed(3)); } if (s.q) { const q = new THREE.Vector3(...s.q).applyMatrix3(R3).normalize(); s.q = q.toArray().map(v => +v.toFixed(3)); } s.w = Math.max(1, Math.round(s.w * sc * 10) / 10); GC.delete(s); GG.delete(s); });
  show(); autosave(); }
const rotView = a => new THREE.Matrix4().makeRotationAxis(viewN(), a * Math.PI / 180);
$('#selRotL').onclick = () => selXf(rotView(15)); $('#selRotR').onclick = () => selXf(rotView(-15));
$('#selBig').onclick = () => selXf(new THREE.Matrix4().makeScale(1.1, 1.1, 1.1)); $('#selSmall').onclick = () => selXf(new THREE.Matrix4().makeScale(1 / 1.1, 1 / 1.1, 1 / 1.1));
$('#selAll').onclick = () => { SEL = new Set(fr(doc.layers[curL], cur)); if (tool !== 'move') setTool('move'); show(); };
$('#selNone').onclick = () => { SEL.clear(); show(); };
$('#selDel').onclick = () => { if (!SEL.size) return; push(); const arr = fr(doc.layers[curL], cur); SEL.forEach(s => { const i = arr.indexOf(s); if (i >= 0) arr.splice(i, 1); }); SEL.clear(); show(); autosave(); };
$('#selDup').onclick = () => { if (!SEL.size) return; push(); const arr = fr(doc.layers[curL], cur), nw = [...SEL].map(s => { const c = clone(s); for (let i = 0; i < c.p.length; i += 3) c.p[i] = +(c.p[i] + .05).toFixed(4); return c; }); arr.push(...nw); SEL = new Set(nw); show(); autosave(); };
$('#selCol').onclick = () => { if (!SEL.size) return; push(); SEL.forEach(s => s.c = color); show(); autosave(); };
let kfPushed = 0; function setKf(o) { const L = doc.layers[curL]; if (!L) return; if (performance.now() - kfPushed > 800) push(); kfPushed = performance.now(); L.kf ||= {}; L.kf[cur] = {...clone(xf(L, cur) || {t: [0, 0, 0], r: 0, s: 1}), ...o}; show(); }
$('#kfR').oninput = e => setKf({r: +e.target.value}); $('#kfS').oninput = e => setKf({s: +e.target.value / 100});
$('#kfR').onchange = $('#kfS').onchange = () => autosave();
$('#kfEase').onchange = e => { const L = doc.layers[curL]; push(); L.ease = e.target.checked; show(); autosave(); };
$('#kfDel').onclick = () => { const L = doc.layers[curL]; if (!L.kf || !L.kf[cur]) return say('Este fotograma no tiene clave.'); push(); delete L.kf[cur]; show(); autosave(); };

/* ---------- decorados importados ---------- */
const PC = new Map();
function propObj(pr) { let o = PC.get(pr.id); if (o) return o;
  if (pr.lib || pr.k === 'sala') { o = window.CPVRSTUDIO ? window.CPVRSTUDIO.obj(pr) : null; if (o) PC.set(pr.id, o); return o; }
  const data = pr.url || P.assets[pr.a]; if (!data) return null;
  if (pr.k === 'pj') { o = window.CPVRDIB ? window.CPVRDIB.obj(pr, data) : null; if (o) PC.set(pr.id, o); return o; }
  if (pr.k === 'img') { const t = new THREE.TextureLoader().load(data); t.colorSpace = THREE.SRGBColorSpace; o = new THREE.Mesh(new THREE.PlaneGeometry(pr.ar || 1, 1), new THREE.MeshBasicMaterial({map: t, transparent: true, side: THREE.DoubleSide})); }
  else if (pr.url) { o = new THREE.Group(); fetch(pr.url).then(r => r.arrayBuffer()).then(bin => new GLTFLoader().parse(bin, '', r => { const sc = r.scene, b = new THREE.Box3().setFromObject(sc), sz = b.getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z) || 1; sc.scale.setScalar(1 / m); sc.position.set(-(b.min.x + b.max.x) / 2 / m, -b.min.y / m, -(b.min.z + b.max.z) / 2 / m); o.add(sc); }, () => say('No se pudo leer la pieza.'))).catch(() => say('No se pudo cargar la pieza.')); }
  else { const bin = Uint8Array.from(atob(data.split(',')[1]), c => c.charCodeAt(0)).buffer; o = new THREE.Group();
    if (pr.k === 'stl') { const g = new STLLoader().parse(bin); g.rotateX(-Math.PI / 2); g.computeBoundingBox(); const b = g.boundingBox, sz = b.getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z) || 1; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(1 / m, 1 / m, 1 / m); g.computeVertexNormals(); o.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#C9D2E0', roughness: .7}))); }
    else new GLTFLoader().parse(bin, '', r => { const s = r.scene, b = new THREE.Box3().setFromObject(s), sz = b.getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z) || 1; s.scale.setScalar(1 / m); s.position.set(-(b.min.x + b.max.x) / 2 / m, -b.min.y / m, -(b.min.z + b.max.z) / 2 / m); o.add(s); }, () => say('No se pudo leer la pieza.')); }
  PC.set(pr.id, o); return o; }
function buildProps() { propsG.clear(); (doc.props || []).forEach(pr => { if (pr.vis === false) return; const o = propObj(pr); if (!o) return; o.userData.pid = pr.id; o.position.set(...pr.p); o.rotation.set(0, pr.ry * Math.PI / 180, 0); o.scale.setScalar(pr.s); propsG.add(o); }); reengancharGizmo(); }
let propsKey = '';
function propsUI() { const key = P.sc + ':' + (doc.props || []).map(p => p.id).join(','); if (key === propsKey) return; propsKey = key; const box = $('#props'); box.innerHTML = '';
  (doc.props || []).forEach((pr, i) => { const e = document.createElement('div'); e.className = 'prop';
    const sl = (k, lab, min, max, step, v) => `<div class="row"><label>${lab}</label><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
    e.innerHTML = `<div class="row"><b style="flex:1;color:var(--navy);font-size:13px">${pr.name.replace(/</g, '&lt;')}</b><button class="btn" data-del>✕</button></div>${sl('x', 'Izquierda · derecha', -3, 3, .01, pr.p[0])}${sl('y', 'Altura', -1, 3, .01, pr.p[1])}${sl('z', 'Lejos · cerca', -3, 3, .01, pr.p[2])}${sl('ry', 'Giro', -180, 180, 1, pr.ry)}${sl('s', 'Tamaño', .1, 5, .05, pr.s)}`;
    e.oninput = ev => { const k = ev.target.dataset.k; if (!k) return; const v = +ev.target.value; if (k === 'x') pr.p[0] = v; else if (k === 'y') pr.p[1] = v; else if (k === 'z') pr.p[2] = v; else pr[k] = v; buildProps(); };
    e.onchange = () => autosave();
    e.querySelector('[data-del]').onclick = () => { push(); doc.props.splice(i, 1); buildProps(); ui(); autosave(); };
    box.appendChild(e); }); }
/* ---------- objetos 3D: elegir con un clic y mover, girar o escalar con el gizmo ---------- */
let tcModo = 'translate';
const tcP = new TransformControls(camera, renderer.domElement); tcP.setSize(.9);
const tcH = tcP.getHelper ? tcP.getHelper() : tcP; scene.add(tcH);
const cajaP = new THREE.BoxHelper(undefined, 0xF2C94C); cajaP.visible = false; cajaP.material.depthTest = false; cajaP.renderOrder = 8; scene.add(cajaP);
let sAntes = 1;
tcP.addEventListener('dragging-changed', e => { controls.enabled = !e.value; if (e.value) { push(); const o = tcP.object; sAntes = o ? o.scale.x : 1; } else { leerGizmo(); propsKey = ''; ui(); autosave(); } });
tcP.addEventListener('objectChange', () => leerGizmo());
function propSel() { return (doc.props || []).find(p => p.id === SELP); }
function leerGizmo() {
  const pr = propSel(), o = tcP.object; if (!pr || !o) return;
  if (tcModo === 'scale') { const v = [o.scale.x, o.scale.y, o.scale.z], k = v.reduce((a, b) => Math.abs(b - sAntes) > Math.abs(a - sAntes) ? b : a, sAntes); const s = Math.max(.05, Math.min(10, k)); o.scale.setScalar(s); pr.s = +s.toFixed(3); }
  if (tcModo === 'rotate') { o.rotation.x = 0; o.rotation.z = 0; pr.ry = Math.round(o.rotation.y * 180 / Math.PI); }
  pr.p = [+o.position.x.toFixed(3), +o.position.y.toFixed(3), +o.position.z.toFixed(3)];
}
function modoGizmo(m) { tcModo = m; tcP.setMode(m); tcP.showX = tcP.showZ = m !== 'rotate'; tcP.showY = true; $$('#gizP [data-gm]').forEach(b => b.classList.toggle('on', b.dataset.gm === m)); }
function pickProp(e) {
  setNDC(e); const h = ray.intersectObjects(propsG.children, true).find(x => { let o = x.object; while (o && o.parent !== propsG) o = o.parent; return o && (doc.props || []).some(p => p.id === o.userData.pid && p.k !== 'sala'); });
  if (!h) return null; let o = h.object; while (o.parent !== propsG) o = o.parent; return o.userData.pid;
}
function elegirProp(id) { SELP = id; SEL.clear(); reengancharGizmo(); const pr = propSel(); if (pr) say('«' + pr.name + '» elegido. Arrastra las flechas para moverlo, o cambia a Girar o Tamaño en la barra de arriba.'); show(); }
function soltarProp() { SELP = null; tcP.detach(); cajaP.visible = false; $('#gizP').hidden = true; ui(); }
function reengancharGizmo() {
  if (!SELP) return; const pr = propSel(), o = PC.get(SELP);
  if (!pr || !o || o.parent !== propsG) { SELP = null; tcP.detach(); cajaP.visible = false; const g = $('#gizP'); if (g) g.hidden = true; return; }
  if (tcP.object !== o) tcP.attach(o); cajaP.setFromObject(o); $('#gizP').hidden = false; modoGizmo(tcModo);
}
function gizOff() { tcH.visible = false; cajaP.visible = false; }
{ const g = document.createElement('div'); g.id = 'gizP'; g.hidden = true;
  g.innerHTML = '<button data-gm="translate">Mover</button><button data-gm="rotate">Girar</button><button data-gm="scale">Tamaño</button><button data-gm="x" title="Dejar de editar el objeto">Hecho</button>';
  g.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.gm === 'x') soltarProp(); else modoGizmo(b.dataset.gm); };
  $('#view').appendChild(g); }
$('#bImp').onclick = () => $('#impIn').click();
$('#impIn').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 6e6) return alert('Ese archivo pesa más de 6 MB. Usa una imagen o una pieza más ligera.');
  const ext = f.name.split('.').pop().toLowerCase(), rd = new FileReader();
  rd.onload = () => { const id = uid(); P.assets[id] = rd.result; const pr = {id: uid(), a: id, name: f.name, k: ext === 'stl' ? 'stl' : ext === 'glb' ? 'glb' : 'img', p: [0, 1, -.4], ry: 0, s: 1};
    const fin = () => { push(); doc.props.push(pr); buildProps(); ui(); autosave(); $('#props').closest('details').open = true; say('Importado. Colócalo con los controles del panel.'); };
    if (pr.k === 'img') { const im = new Image(); im.onload = () => { pr.ar = im.width / im.height; pr.p = [0, .5, -.6]; fin(); }; im.src = rd.result; } else { pr.p = [0, 0, -.4]; pr.s = .6; fin(); } };
  rd.readAsDataURL(f); };

/* ---------- sonido ---------- */
let audioEl = null;
function setAudio() { if (audioEl) { audioEl.pause(); audioEl = null; aSrc = null; } if (P.audio) { audioEl = new Audio(P.audio); audioEl.preload = 'auto'; }
  $('#audInfo').textContent = P.audio ? 'Sonido: ' + (P.audioName || 'audio') + '. Empieza con la primera escena.' : 'Sin sonido. Suena al reproducir y se graba con el vídeo.'; $('#bAudDel').hidden = !P.audio; }
$('#bAud').onclick = () => $('#audIn').click();
$('#audIn').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 12e6) return alert('El sonido pesa más de 12 MB. Recórtalo con Audacity.'); const rd = new FileReader(); rd.onload = () => { P.audio = rd.result; P.audioName = f.name; setAudio(); autosave(); }; rd.readAsDataURL(f); };
$('#bAudDel').onclick = () => { P.audio = null; P.audioName = ''; setAudio(); autosave(); };

/* ---------- teclado ---------- */
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (proj && k === 'escape') return projOff();
  if (SELP && k === 'escape') return soltarProp();
  if (SELP && (k === 'delete' || k === 'backspace')) { push(); const i = doc.props.findIndex(p => p.id === SELP); if (i >= 0) doc.props.splice(i, 1); soltarProp(); buildProps(); propsKey = ''; ui(); autosave(); return; }
  if (k === ' ') { e.preventDefault(); play(); } else if (k === 'arrowleft') go(cur - 1); else if (k === 'arrowright') go(cur + 1);
  else if (k === 'p') setTool('paint'); else if (k === 'e') setTool('erase'); else if (k === 'i') setTool('pick'); else if (k === 'v') setTool('nav'); else if (k === 's') setTool('sel'); else if (k === 'm') setTool('move');
  else if (k === 'delete' || k === 'backspace') $('#selDel').click();
  else if (k === 'd') addFrame(true); else if (k === 'n') addFrame(false); else if (k === 'o') $('#bOnion').click(); else if (k === 'c') $('#bShot').click();
});
$('#bUndo').onclick = undo; $('#bRedo').onclick = redo;

/* ---------- archivos ---------- */
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
$('#bSave').onclick = () => { const nm = (prompt('Nombre del archivo', 'mi-corto') || 'mi-corto').replace(/[^\wáéíóúñü -]/gi, '').trim() || 'mi-corto'; dl(new Blob([JSON.stringify(P)], {type: 'application/json'}), nm + '.cpvr'); };
$('#bOpen').onclick = () => $('#fileIn').click();
function loadAny(d) { if (d.scenes) { P = {v: 2, sc: 0, scenes: d.scenes.map(fix), assets: d.assets || {}, audio: d.audio || null, audioName: d.audioName || '', hist: d.hist || [], rotDone: d.rotDone}; } else if (d.layers) { P = {v: 2, sc: 0, scenes: [fix(d)], assets: {}, audio: null, audioName: ''}; } else throw 0; doc = P.scenes[0]; PC.clear(); propsKey = ''; setAudio(); }
$('#fileIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); push(); loadAny(d); cur = 0; curL = Math.min(1, doc.layers.length - 1); afterLoad(); say('Corto abierto.'); } catch (_) { alert('Ese archivo no es una escena de Pinta y anima.'); } e.target.value = ''; };
function fresh(name) { P = {v: 2, sc: 0, scenes: [newScene(name)], assets: {}, audio: null, audioName: '', hist: []}; doc = P.scenes[0]; PC.clear(); propsKey = ''; setAudio(); cur = 0; curL = 1; }
$('#bNew').onclick = () => { if (!confirm('¿Empezar un corto nuevo? El actual se borra de este navegador (guárdalo antes si lo quieres).')) return; push(); fresh(); afterLoad(); };
function framePNG() { cursor.visible = false; gizOff(); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); }
$('#bPNG').onclick = () => { const u = framePNG(); fetch(u).then(r => r.blob()).then(b => dl(b, 'fotograma-' + (cur + 1) + '.png')); };
$('#bGLB').onclick = () => { const g = new THREE.Group(); doc.layers.forEach(L => { if (!L.vis) return; const lg = new THREE.Group(); applyXf(lg, L, cur); fr(L, cur).forEach(s => lg.add(new THREE.Mesh(geomOf(s), new THREE.MeshStandardMaterial({color: s.c, side: THREE.DoubleSide})))); g.add(lg); }); if (!g.children.some(c => c.children.length)) return say('Este fotograma está vacío.');
  new GLTFExporter().parse(g, r => dl(new Blob([r], {type: 'model/gltf-binary'}), 'fotograma-' + (cur + 1) + '.glb'), () => alert('No se pudo exportar.'), {binary: true}); };
function afterLoad() { cur = Math.min(cur, doc.n - 1); curL = Math.max(0, Math.min(curL, doc.layers.length - 1)); applyScene(); show(); autosave(); }

/* ---------- grabar vídeo ---------- */
let recording = false, actx = null, aSrc = null, aDest = null;
$('#bRec').onclick = async () => {
  if (recording) return; if (!renderer.domElement.captureStream || !window.MediaRecorder) return alert('Este navegador no puede grabar vídeo. Prueba con Chrome o Edge en el ordenador.');
  if (playing) play();
  const [w, h] = $('#fmt').value.split('x').map(Number), loops = Math.max(1, +$('#loops').value || 1), all = $('#recWhat').value === 'all';
  const types = ['video/mp4;codecs=avc1,mp4a', 'video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], type = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
  recording = true; gizOff(); cursor.visible = false; canvasGrid.visible = false; $('#rec').style.display = 'block'; const keep = {shot, onion, sc: P.sc}; onion = false; SEL.clear();
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const stream = renderer.domElement.captureStream(30);
  if (audioEl) { try { actx ||= new AudioContext(); if (!aSrc) { aSrc = actx.createMediaElementSource(audioEl); aDest = actx.createMediaStreamDestination(); aSrc.connect(aDest); aSrc.connect(actx.destination); } await actx.resume(); aDest.stream.getAudioTracks().forEach(t => stream.addTrack(t)); audioEl.currentTime = all ? 0 : tAt(0); } catch (e) {} }
  const rec = new MediaRecorder(stream, type ? {mimeType: type, videoBitsPerSecond: 6e6} : undefined), chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const done = new Promise(r => rec.onstop = r); rec.start(); audioEl?.play().catch(() => {});
  shot = true; const list = all ? P.scenes.map((_, i) => i) : [P.sc];
  for (const si of list) { P.sc = si; doc = P.scenes[si]; applyScene(); const total = doc.n * (all ? 1 : loops);
    for (let i = 0; i < total; i++) { cur = i % doc.n; show(); camShot(total > 1 ? i / (total - 1) : 0); renderer.render(scene, camera); await new Promise(r => setTimeout(r, 1000 * (doc.dur[cur] || 1) / doc.fps)); } }
  rec.stop(); await done; audioEl?.pause();
  recording = false; shot = keep.shot; onion = keep.onion; P.sc = keep.sc; doc = P.scenes[P.sc]; controls.enabled = !shot; $('#rec').style.display = 'none';
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); resize(); cur = 0; applyScene(); show();
  dl(new Blob(chunks, {type: type.split(';')[0] || 'video/webm'}), 'mi-corto.' + (type.includes('mp4') ? 'mp4' : 'webm'));
  say('Vídeo descargado. Si tu programa no abre .webm, conviértelo con Shotcut o Kdenlive.');
};

/* ---------- modo proyector ---------- */
let proj = false;
function projOn() { proj = true; $('#app').classList.add('proj'); $('#proj').hidden = false; SEL.clear(); shot = false; controls.enabled = true; setTimeout(resize, 30); if (!playing) play(); }
function projOff() { proj = false; $('#app').classList.remove('proj'); $('#proj').hidden = true; if (playing) play(); setTimeout(resize, 30); }
$('#bProj').onclick = projOn; $('#projX').onclick = projOff;

/* ---------- entregar ---------- */
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
$('#bEnt').onclick = () => { const cl = lsGet('ap.clase'), p = lsGet('ap.perfil') || {}, sh = localStorage.getItem('ap.compartido') === '1';
  $('#entClase').innerHTML = cl && cl.u ? `Se enviará a la clase de <b>${String(cl.p || 'tu profesor').replace(/</g, '&lt;')}</b>.` : 'Todavía no estás conectado a ninguna clase. Abre en este navegador el enlace o el QR que te dé tu profesor en la web CreaPlástica y vuelve aquí. Mientras tanto puedes descargar el archivo.';
  $('#entSend').disabled = !(cl && cl.u); $('#entN').value = sh ? '' : p.n || ''; $('#entG').value = sh ? '' : p.g || ''; $('#entC').value = sh ? '' : p.c || ''; $('#entMsg').textContent = ''; $('#entDlg').showModal(); };
let entFileX = () => entFile();
function entFile() { const name = ($('#entAct').value.trim() || 'corto').replace(/[^\wáéíóúñü -]/gi, '').slice(0, 40) || 'corto';
  if ($('#entWhat').value === 'cpvr') { const t = JSON.stringify({...P, audio: null}); return {data: btoa(unescape(encodeURIComponent(t))), mime: 'application/json', ext: 'cpvr', name, raw: t}; }
  const u = framePNG(); return {data: u.split(',')[1], mime: 'image/png', ext: 'png', name}; }
$('#entDl').onclick = () => { const f = entFile(); dl(f.raw ? new Blob([f.raw], {type: f.mime}) : new Blob([Uint8Array.from(atob(f.data), c => c.charCodeAt(0))], {type: f.mime}), f.name + '.' + f.ext); };
function cpTok(){let t=null;try{t=JSON.parse(localStorage.getItem('ap.tok'));}catch(e){}if(typeof t==='string'&&t.length>=24)return t;const a=new Uint8Array(16);crypto.getRandomValues(a);t=Array.from(a,b=>('0'+b.toString(16)).slice(-2)).join('');try{localStorage.setItem('ap.tok',JSON.stringify(t));}catch(e){}return t;}
function cpMini(src,cb){try{const im=new Image();im.onload=()=>{const k=Math.min(1,180/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.62));};im.onerror=()=>cb('');im.src=src;}catch(e){cb('');}}
function cpLog(it,src){let log=[];try{log=JSON.parse(localStorage.getItem('ap.entregas'))||[];}catch(e){}log.unshift(it);log.forEach((e,i)=>{if(i>=40&&e.mini)delete e.mini;});try{localStorage.setItem('ap.entregas',JSON.stringify(log.slice(0,100)));}catch(e){}
 if(src)cpMini(src,m=>{if(!m)return;try{const L=JSON.parse(localStorage.getItem('ap.entregas'))||[],e=L.find(x=>x.id===it.id);if(e){e.mini=m;localStorage.setItem('ap.entregas',JSON.stringify(L));}}catch(e){}});}
$('#entSend').onclick = () => { const n = $('#entN').value.trim(), g = $('#entG').value.trim(), c = $('#entC').value.trim().toUpperCase(), cl = lsGet('ap.clase');
  if (!n) return $('#entN').focus(); if (!g) return $('#entG').focus(); if (!c) return $('#entC').focus(); if (!cl || !cl.u) return;
  const f = entFileX(); if (f.data.length > 9e6) { $('#entMsg').textContent = 'La escena pesa demasiado para enviarla. Descárgala y súbela a Classroom.'; return; }
  if (localStorage.getItem('ap.compartido') !== '1') lsSet('ap.perfil', {...(lsGet('ap.perfil') || {}), n, g, c});
  const act = 'CreaPlástica VR · ' + ($('#entAct').value.trim() || 'Corto en 3D'), fr0 = P.scenes.reduce((a, d) => a + d.n, 0);
  const d = {fecha: new Date().toLocaleString('es-ES'), nombre: n, grupo: g, codigo: c, actividad: act, resultado: 'Entregado', detalle: `${P.scenes.length} escena(s), ${fr0} fotogramas` + ($('#entCom').value.trim() ? '. Comentario ' + $('#entCom').value.trim() : ''), enlace: '', archivo: f.data, mime: f.mime, eid: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), tok: cpTok()};
  cpLog({id: d.eid, fecha: d.fecha, actividad: act, resultado: d.resultado, enviada: true, sec: 'vr', tipo: 'vr'}, /^image\//.test(f.mime) ? 'data:' + f.mime + ';base64,' + f.data : framePNG());
  $('#entSend').disabled = true; $('#entMsg').textContent = 'Enviando…';
  fetch(cl.u, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(d)}).then(() => { $('#entMsg').textContent = '✓ Entregado a ' + (cl.p || 'tu profesor') + '.'; setTimeout(() => { $('#entDlg').close(); $('#entSend').disabled = false; }, 1500); },
    () => { $('#entMsg').textContent = 'No se ha podido enviar. Comprueba la conexión o descarga el archivo.'; $('#entSend').disabled = false; }); };

/* ---------- tutorial guiado ---------- */
const sig = f => JSON.stringify((f || []).map(s => s.p.slice(0, 6)));
const TUT = [
  {t: 'Paso 1 de 5. Ya tienes el pincel <b>Relleno</b>. Elige un color y, en la capa <b>Personaje</b>, dibuja un círculo: será la pelota.', ok: () => doc.layers.some(L => !L.hold && fr(L, cur).length)},
  {t: 'Paso 2 de 5. Pulsa <b>+ Copia</b> abajo. Se crea el fotograma 2 con la misma pelota.', ok: () => doc.n >= 2 && cur >= 1},
  {t: 'Paso 3 de 5. En el panel <b>Selección</b> pulsa <b>Toda la capa</b> y arrastra la pelota <b>hacia abajo</b>. El papel cebolla te enseña en rojo dónde estaba.', ok: () => doc.n >= 2 && doc.layers.some(L => !L.hold && (L.frames[1] || []).length && sig(L.frames[0]) !== sig(L.frames[1]))},
  {t: 'Paso 4 de 5. Haz dos fotogramas más: la pelota toca el suelo y vuelve a subir. Truco: en el suelo, aplástala con «− 10 %».', ok: () => doc.n >= 4},
  {t: 'Paso 5 de 5. Pulsa <b>▶ Reproducir</b>. ¡Tu pelota bota! Prueba a cambiar los fps o la duración de un fotograma.', ok: () => playing},
  {t: '¡Hecho! Ya sabes animar. Ahora prueba con una capa fija de fondo, o graba el vídeo en «Cámara de rodaje y vídeo».', ok: () => false}];
let tutI = -1, TUTA = TUT;
function tutShow() { tutShowX(); }
function tutCheck() { if (tutI >= 0 && tutI < TUTA.length - 1 && TUTA[tutI].ok()) { tutI++; tutShowX(); } }
$('#bTut').onclick = () => { if (P.scenes.some(d => d.layers.some(L => L.frames.some(f => f.length))) && !confirm('El tutorial empieza un corto nuevo y sustituye al actual. ¿Seguimos? (Guárdalo antes si lo quieres.)')) return; push(); fresh('Pelota'); brush = 'relleno'; setTool('paint'); afterLoad(); tutI = 0; tutShow(); };
$('#tutX').onclick = () => { tutI = -1; tutShow(); };
setInterval(tutCheck, 600);

/* ---------- realidad virtual ---------- */
const hand = {};
const pC = document.createElement('canvas'); pC.width = 640; pC.height = 448; const pT = new THREE.CanvasTexture(pC);
const panel = new THREE.Mesh(new THREE.PlaneGeometry(.2, .14), new THREE.MeshBasicMaterial({map: pT, transparent: true}));
const BTN = []; let hover = null, hoverKey = '';
function hudVR() { const x = pC.getContext('2d'); BTN.length = 0; x.clearRect(0, 0, 640, 448); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.roundRect(0, 0, 640, 448, 30); x.fill();
  x.fillStyle = '#343A56'; x.font = '600 30px Inter, sans-serif'; x.fillText(`${doc.name} · ${cur + 1}/${doc.n}${playing ? '  ▶' : ''}`, 26, 44);
  const add = (r, f, draw, key) => { BTN.push({r, f, key}); const h = hoverKey === key; x.fillStyle = h ? '#EEF2F8' : '#fff'; x.strokeStyle = h ? '#4E6E9E' : '#C9D2E0'; x.lineWidth = 3; x.beginPath(); x.roundRect(...r, 14); x.fill(); x.stroke(); draw(r); };
  PAL.forEach((c, i) => add([20 + (i % 6) * 102, 64 + Math.floor(i / 6) * 72, 90, 62], () => { color = c; ui(); }, r => { x.fillStyle = c; x.beginPath(); x.arc(r[0] + 45, r[1] + 31, 22, 0, 7); x.fill(); if (c === color) { x.strokeStyle = '#343A56'; x.lineWidth = 6; x.stroke(); } }, 'c' + i));
  Object.keys(BR).forEach((b, i) => add([20 + i * 87, 216, 80, 56], () => { brush = b; ui(); }, r => { x.fillStyle = b === brush ? '#4E6E9E' : '#343A56'; x.font = (b === brush ? '700 ' : '600 ') + '19px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(BR[b], r[0] + 40, r[1] + 35); x.textAlign = 'left'; }, 'b' + i));
  [['◀', () => go(cur - 1)], ['▶', () => go(cur + 1)], ['+ Copia', () => addFrame(true)], [playing ? '❚❚' : '▶ Play', play], ['↶', undo], ['−', () => { $('#size').value = Math.max(2, +$('#size').value - 6); ui(); }], ['+', () => { $('#size').value = Math.min(80, +$('#size').value + 6); ui(); }]]
    .forEach(([t, f], i) => add([20 + i * 87, 290, 80, 62], f, r => { x.fillStyle = '#343A56'; x.font = '700 22px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(t, r[0] + 40, r[1] + 40); x.textAlign = 'left'; }, 'a' + i));
  x.fillStyle = '#6B7385'; x.font = '400 22px Inter, sans-serif'; x.fillText(`Capa ${doc.layers[curL]?.name || ''} · grosor ${$('#size').value}`, 26, 400);
  x.fillText('Apunta con la otra mano y pulsa el gatillo', 26, 432); pT.needsUpdate = true; }
const rayLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({color: 0x4E6E9E}));
rayLine.visible = false;
for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i); scene.add(c);
  const tipM = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({color: 0xffffff})); tipM.position.set(0, 0, -.045); c.add(tipM); c.userData.tip = tipM;
  c.addEventListener('connected', e => { c.userData.hand = e.data.handedness; c.userData.src = e.data; hand[e.data.handedness] = c; hand[e.data.handedness] = c; placePanel(); });
  c.addEventListener('disconnected', () => { c.userData.src = null; });
  c.addEventListener('selectstart', () => { if (c.userData.hand === (VRO.zurdo ? 'left' : 'right') && hover) { hover.f(); hudVR(); return; } if (playing) return; c.userData.drawing = true; begin({b: brush, c: color, w: +$('#size').value, ...(+$('#opa').value < 100 ? {o: +$('#opa').value / 100} : {}), p: [], d: [], ...(brush === 'pluma' ? {k: []} : {})}); });
  c.addEventListener('selectend', () => { if (!c.userData.drawing) return; c.userData.drawing = false; end(true); });
  c.addEventListener('squeezestart', () => { c.updateMatrixWorld(); c.userData.grab = new THREE.Matrix4().copy(c.matrixWorld).invert().multiply(root.matrix); twoStart(); });
  c.addEventListener('squeezeend', () => { c.userData.grab = null; two = null; ['left', 'right'].forEach(h => { const o = hand[h]; if (o && o.userData.grab) { o.updateMatrixWorld(); root.updateMatrix(); o.userData.grab = new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(root.matrix); } }); });
}
let two = null;
function twoStart() { const L = hand.left, Rr = hand.right; if (!(L && Rr && L.userData.grab && Rr.userData.grab)) return; const a = L.getWorldPosition(new THREE.Vector3()), b = Rr.getWorldPosition(new THREE.Vector3());
  two = {d0: a.distanceTo(b), s0: root.scale.x, mid0: a.clone().add(b).multiplyScalar(.5), pos0: root.position.clone()}; }
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), prevBtn = {}, rc = new THREE.Raycaster();
function vrFrame() {
  const Rr = hand[VRO.zurdo ? 'left' : 'right']; hover = null;
  if (Rr && panel.parent) { Rr.updateMatrixWorld(); panel.updateMatrixWorld(); rc.ray.origin.setFromMatrixPosition(Rr.matrixWorld); rc.ray.direction.set(0, 0, -1).transformDirection(Rr.matrixWorld);
    const h = rc.intersectObject(panel, false)[0]; rayLine.visible = !!h; if (h) { rayLine.scale.z = h.distance; const u = h.uv.x * 640, v = (1 - h.uv.y) * 448; hover = BTN.find(b => u >= b.r[0] && u <= b.r[0] + b.r[2] && v >= b.r[1] && v <= b.r[1] + b.r[3]) || null; }
    const k = hover ? hover.key : ''; if (k !== hoverKey) { hoverKey = k; hudVR(); } }
  if (two && hand.left && hand.right) { const a = hand.left.getWorldPosition(new THREE.Vector3()), b = hand.right.getWorldPosition(new THREE.Vector3()), k = Math.max(.1, Math.min(10, two.s0 * a.distanceTo(b) / two.d0));
    root.scale.setScalar(k); root.position.copy(two.mid0).add(two.pos0.clone().sub(two.mid0).multiplyScalar(k / two.s0)); }
  for (const c of Object.values(hand)) {
    c.userData.tip.scale.setScalar(Math.max(wOf({w: +$('#size').value}) / 2 * root.scale.x, .004)); c.userData.tip.material.color.set(color);
    if (c.userData.grab && !two) { root.matrix.copy(c.matrixWorld).multiply(c.userData.grab); root.matrix.decompose(root.position, root.quaternion, root.scale); }
    if (c.userData.drawing && stroke) { c.userData.tip.getWorldPosition(tmpV); const p = invLayer(root.worldToLocal(tmpV.clone()));
      c.getWorldQuaternion(tmpQ); const d = new THREE.Vector3(0, 1, 0).applyQuaternion(tmpQ).applyQuaternion(root.quaternion.clone().invert()); addPt(p, d, 1); }
    const gp = c.userData.src?.gamepad; if (!gp) continue; const hd = c.userData.hand, ax = gp.axes, bt = gp.buttons, pb = prevBtn[hd] ||= {};
    const edge = (k, on) => { const r = on && !pb[k]; pb[k] = on; return r; };
    const sx = ax[2] || 0, sy = ax[3] || 0;
    if (hd === 'left') { if (edge('r', sx > .7)) go(cur + 1); if (edge('l', sx < -.7)) go(cur - 1); if (edge('x', bt[4]?.pressed)) play(); if (edge('y', bt[5]?.pressed)) addFrame(true);
      if (Math.abs(sy) > .25) { const cam = renderer.xr.getCamera(); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); f.y = 0; if (f.lengthSq() > 1e-6) { f.normalize(); root.position.addScaledVector(f, sy * .02); } } }
    if (hd === 'right') { if (Math.abs(sy) > .3) { const s = $('#size'); s.value = Math.max(2, Math.min(80, +s.value - sy * .8)); }
      if (edge('a', bt[4]?.pressed)) undo(); if (edge('b', bt[5]?.pressed)) { color = PAL[(PAL.indexOf(color) + 1) % PAL.length]; ui(); }
      if (VRO.snap) { const tr = edge('tr', sx > .7), tl = edge('tl', sx < -.7); if (tr || tl) turnWorld(tr ? -30 : 30); } else if (Math.abs(sx) > .3) turnWorld(-sx * 1.5); } 
  }
}
const vrBtn = $('#bVR');
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok) return; vrBtn.disabled = false; vrBtn.title = 'Entrar en realidad virtual'; $('#vrTxt').textContent = 'Entrar en VR'; }).catch(() => {});
vrBtn.onclick = async () => {
  const s = renderer.xr.getSession(); if (s) return s.end();
  try { const ses = await navigator.xr.requestSession('immersive-vr', {optionalFeatures: ['local-floor', 'bounded-floor']}); renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(ses);
    root.position.set(0, VRO.sentado ? -.4 : 0, -.8); root.quaternion.identity(); root.scale.setScalar(1); cursor.visible = false; canvasGrid.visible = false; $('#vrTxt').textContent = 'Salir de VR';
    ses.addEventListener('end', () => { root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1); $('#vrTxt').textContent = 'Entrar en VR'; resize(); });
  } catch (e) { alert('No se pudo entrar en VR. Abre esta página en el navegador del visor.'); }
};

/* ---------- ejemplo ---------- */
function ribbon(pts, c, w, b = 'cinta', up = [0, 0, 1]) { const p = [], d = []; pts.forEach(q => { p.push(...q.map(v => +v.toFixed(4))); d.push(...up); }); return {b, c, w, p, d}; }
function circle(cx, cy, cz, r, n = 24, sx = 1, sy = 1) { return Array.from({length: n + 1}, (_, i) => { const a = i / n * Math.PI * 2; return [cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r * sy, cz]; }); }
function disc(cx, cy, cz, r, c, sx = 1, sy = 1) { const s = ribbon(circle(cx, cy, cz, r, 32, sx, sy).slice(0, 32), c, 10, 'relleno'); s.n = [0, 0, 1]; return s; }
$('#bDemo').onclick = () => {
  if (!confirm('Se cargará un ejemplo y se sustituirá el corto actual. ¿Seguimos?')) return; push(); const d = newScene('Pelota que bota'); d.n = 8; d.fps = 8; d.dur = [1, 1, 1, 1, 2, 1, 1, 1];
  const bg = d.layers[0].frames[0]; bg.push(ribbon([[-1.2, 0, 0], [1.2, 0, 0]], '#4F6F65', 40, 'cinta', [0, 0, 1]));
  for (let x = -1; x <= 1.01; x += .5) bg.push(ribbon([[x, 0, -.4], [x + .02, .35, -.4], [x - .03, .6, -.4]], '#81B29A', 30, 'tubo', [1, 0, 0]));
  bg.push(disc(.8, 1.9, -.6, .18, '#D8B04A')); bg.push(ribbon(circle(.8, 1.9, -.61, .24), '#F2CC8F', 12, 'brillo'));
  const hs = [1.25, .95, .62, .35, .2, .35, .62, .95];
  d.layers[1].name = 'Pelota'; d.layers[1].frames = hs.map((h, i) => { const sq = h < .25 ? [1.35, .7] : h > 1.1 ? [.92, 1.1] : [1, 1], y = h < .25 ? .12 : h;
    return [disc(-.6 + i * .16, y, 0, .12, '#B5584A', sq[0], sq[1]), ribbon(circle(-.6 + i * .16, y, .006, .125, 32, sq[0], sq[1]), '#1F2433', 4, 'linea')]; });
  d.layers.push({name: 'Nube', vis: true, hold: true, frames: [[disc(-.2, 1.85, -.8, .14, '#FFFFFF', 1.8, .8), disc(-.05, 1.95, -.81, .12, '#FFFFFF', 1.4, .9)]], kf: {0: {t: [-.8, 0, 0], r: 0, s: 1}, 7: {t: [.6, 0, 0], r: 0, s: 1}}, piv: [0, 1.9, -.8]});
  P = {v: 2, sc: 0, scenes: [d], assets: {}, audio: null, audioName: ''}; doc = d; PC.clear(); propsKey = ''; setAudio(); cur = 0; curL = 1; afterLoad(); say('Ejemplo cargado. La nube se mueve sola con dos claves (fotogramas 1 y 8). Pulsa reproducir.');
};

/* ====================== mejoras beta 3 ====================== */
/* ---------- opciones de realidad virtual ---------- */
const VRO = Object.assign({sentado: false, zurdo: false, snap: true}, (() => { try { return JSON.parse(localStorage.getItem('cpvr.vro')) || {}; } catch (e) { return {}; } })());
function saveVRO() { try { localStorage.setItem('cpvr.vro', JSON.stringify(VRO)); } catch (e) {} }
$('#vSit').checked = VRO.sentado; $('#vLeft').checked = VRO.zurdo; $('#vSnap').checked = VRO.snap;
$('#vSit').onchange = e => { const d = (e.target.checked ? -.4 : .4); VRO.sentado = e.target.checked; saveVRO(); if (renderer.xr.isPresenting) root.position.y += d; };
$('#vLeft').onchange = e => { VRO.zurdo = e.target.checked; saveVRO(); placePanel(); };
$('#vSnap').onchange = e => { VRO.snap = e.target.checked; saveVRO(); };
function placePanel() { const pen = hand[VRO.zurdo ? 'left' : 'right'], other = hand[VRO.zurdo ? 'right' : 'left'];
  if (other) { panel.position.set(0, .07, -.08); panel.rotation.set(-.7, 0, 0); other.add(panel); hudVR(); }
  if (pen) pen.add(rayLine); }
function turnWorld(deg) { const cam = renderer.xr.getCamera(), hp = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), deg * Math.PI / 180);
  root.position.sub(hp).applyQuaternion(q).add(hp); root.quaternion.premultiply(q); }

/* ---------- articulación ---------- */
const pivM = new THREE.Mesh(new THREE.SphereGeometry(.012, 16, 12), new THREE.MeshBasicMaterial({color: 0xD8B04A, depthTest: false})); pivM.renderOrder = 99; pivM.visible = false; scene.add(pivM);
function pivMark() { const g = LG[curL]; if (!PIV || !g || recording || proj || playing) { pivM.visible = false; return; } g.updateMatrixWorld(); pivM.position.copy(g.localToWorld(PIV.clone())); pivM.visible = true; }
function selXfQuiet(M) { const c = PIV ? PIV.clone() : selCenter(), T = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(M).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)), R3 = new THREE.Matrix3().setFromMatrix4(M);
  SEL.forEach(s => { for (let i = 0; i < s.p.length; i += 3) { const v = new THREE.Vector3(s.p[i], s.p[i + 1], s.p[i + 2]).applyMatrix4(T), d = new THREE.Vector3(s.d[i], s.d[i + 1], s.d[i + 2]).applyMatrix3(R3).normalize(); s.p.splice(i, 3, +v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)); s.d.splice(i, 3, +d.x.toFixed(3), +d.y.toFixed(3), +d.z.toFixed(3)); }
    if (s.q) s.q = new THREE.Vector3(...s.q).applyMatrix3(R3).normalize().toArray().map(v => +v.toFixed(3)); GC.delete(s); GG.delete(s); });
  FLAG.rot = true; show(); }
TIPS.shape = 'Haz clic donde quieras poner la forma. Elige la forma en el panel Formas y el tamaño con el grosor.';
TIPS.pivot = 'Haz clic en el punto de giro, como el hombro o la rodilla. Se marca con un punto amarillo.';
TIPS.rot = 'Arrastra a izquierda o derecha para girar lo seleccionado alrededor de la articulación.';
addEventListener('keydown', e => { if (e.target.matches('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'f') setTool('shape'); else if (k === 'j') setTool('pivot'); else if (k === 'r') setTool('rot'); });

/* ---------- formas ---------- */
const SHAPES = {esfera: 'Esfera', cubo: 'Cubo', cilindro: 'Cilindro', cono: 'Cono', piramide: 'Pirámide', toro: 'Toro'};
$('#shapes').innerHTML = Object.entries(SHAPES).map(([k, v]) => `<button data-sh="${k}">${v}</button>`).join('');
$('#shapes').onclick = e => { const b = e.target.closest('[data-sh]'); if (!b) return; SHAPE = b.dataset.sh; setTool('shape'); };

/* ---------- biblioteca y plantillas ---------- */
const rib = (pts, c, w, b = 'cinta', up = [0, 0, 1]) => ribbon(pts, c, w, b, up);
const fill = (pts, c) => { const s = ribbon(pts, c, 10, 'relleno'); s.n = [0, 0, 1]; return s; };
const circ = (x, y, z, r, n = 28, sx = 1, sy = 1) => circle(x, y, z, r, n, sx, sy).slice(0, n);
const LIB = {
  arbol: o => [rib([[0, 0, 0], [0, .35, 0], [0, .6, 0]], '#6b4a2b', 26, 'tubo', [1, 0, 0]), fill(circ(0, .75, 0, .22, 28, 1, .9), '#4f8a55'), fill(circ(-.13, .66, .01, .14), '#5d9a62'), fill(circ(.14, .66, .01, .14), '#5d9a62')],
  pino: o => [rib([[0, 0, 0], [0, .2, 0]], '#6b4a2b', 22, 'tubo', [1, 0, 0]), fill([[-.22, .18, 0], [.22, .18, 0], [0, .55, 0]], '#2f6b46'), fill([[-.17, .38, .01], [.17, .38, .01], [0, .75, .01]], '#3a7d52')],
  casa: o => [fill([[-.25, 0, 0], [.25, 0, 0], [.25, .4, 0], [-.25, .4, 0]], '#F2EDE2'), fill([[-.3, .38, .01], [.3, .38, .01], [0, .62, .01]], '#B5584A'), fill([[-.06, 0, .01], [.06, 0, .01], [.06, .2, .01], [-.06, .2, .01]], '#6b4a2b'), fill([[.11, .22, .01], [.2, .22, .01], [.2, .31, .01], [.11, .31, .01]], '#8FA6C4')],
  nube: o => [fill(circ(0, 0, 0, .16, 28, 1.7, .7), '#FFFFFF'), fill(circ(-.1, .07, .005, .1), '#FFFFFF'), fill(circ(.09, .09, .005, .12), '#FFFFFF')],
  sol: o => [fill(circ(0, 0, 0, .14), '#D8B04A'), rib(circle(0, 0, -.005, .2, 32), '#F2CC8F', 10, 'brillo')],
  luna: o => [fill(circ(0, 0, 0, .12), '#F2EDE2'), fill(circ(.05, .03, .005, .1), '#1F2433')],
  estrella: o => [fill(Array.from({length: 10}, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .04 : .1; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), '#F2CC8F')],
  flor: o => [rib([[0, 0, 0], [0, .22, 0]], '#4F6F65', 6, 'tubo', [1, 0, 0]), fill(circ(0, .25, 0, .06), '#F4A6C0'), fill(circ(0, .25, .005, .025), '#D8B04A')],
  montana: o => [fill([[-.8, 0, 0], [.8, 0, 0], [.1, .9, 0]], '#8FA6C4'), fill([[.1, .9, .005], [-.04, .72, .005], [.08, .74, .005], [.24, .72, .005]], '#FFFFFF')],
  valla: o => [...[-.3, -.1, .1, .3].map(x => rib([[x, 0, 0], [x, .25, 0]], '#B08A5B', 14, 'cinta', [0, 0, 1])), rib([[-.36, .17, .005], [.36, .17, .005]], '#B08A5B', 10, 'cinta', [0, 0, 1])],
  farola: o => [rib([[0, 0, 0], [0, .9, 0]], '#343A56', 10, 'tubo', [1, 0, 0]), fill(circ(0, .95, 0, .06), '#F2CC8F'), rib(circle(0, .95, -.005, .1, 24), '#F2CC8F', 8, 'brillo')],
  banco: o => [fill([[-.3, .18, 0], [.3, .18, 0], [.3, .23, 0], [-.3, .23, 0]], '#B08A5B'), rib([[-.25, 0, .005], [-.25, .18, .005]], '#343A56', 8, 'cinta'), rib([[.25, 0, .005], [.25, .18, .005]], '#343A56', 8, 'cinta')]};
const LIBN = {arbol: 'Árbol', pino: 'Pino', casa: 'Casa', nube: 'Nube', sol: 'Sol', luna: 'Luna', estrella: 'Estrella', flor: 'Flor', montana: 'Montaña', valla: 'Valla', farola: 'Farola', banco: 'Banco'};
const MODELOS = {'modelos/ambulancia.glb': ['Ambulancia', 'Car Kit de Kenney (kenney.nl), licencia CC0']};
const NIKOS = {'niko.webp': 'Niko de frente', 'niko-corre.webp': 'Niko corriendo', 'niko-salta.webp': 'Niko saltando', 'niko-jarras.webp': 'Niko en jarras'};
$('#lib').innerHTML = Object.entries(LIBN).map(([k, v]) => `<button data-lib="${k}">${v}</button>`).join('') + Object.entries(NIKOS).map(([k, v]) => `<button data-niko="${k}" title="Imagen de Niko como personaje recortado">${v}</button>`).join('') + Object.entries(MODELOS).map(([k, v]) => `<button data-mod="${k}" title="Modelo 3D · ${v[1]}">${v[0]}</button>`).join('') + '<p class="note" style="grid-column:1/-1;margin:4px 0 0">Modelos 3D de Kenney (kenney.nl), licencia CC0.</p>';
function placeAt(strokes, sky) { const t = controls.target.clone(), off = new THREE.Vector3(t.x, sky ? 1.7 : 0, t.z);
  strokes.forEach(s => { for (let i = 0; i < s.p.length; i += 3) { s.p[i] = +(s.p[i] + off.x).toFixed(4); s.p[i + 1] = +(s.p[i + 1] + off.y).toFixed(4); s.p[i + 2] = +(s.p[i + 2] + off.z).toFixed(4); } toLayer(s); }); return strokes; }
$('#lib').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mod) { push(); const pr = {id: uid(), url: b.dataset.mod, name: MODELOS[b.dataset.mod][0], k: 'glb', p: [controls.target.x, 0, controls.target.z - .4], ry: 0, s: .6}; doc.props.push(pr); buildProps(); propsKey = ''; ui(); autosave(); $('#props').closest('details').open = true; say(pr.name + ' añadida como decorado 3D. Colócala y gírala en «Decorados e imágenes».'); return; } push(); const L = doc.layers[curL]; L.vis = true;
  if (b.dataset.lib) { const k = b.dataset.lib, ss = placeAt(LIB[k](), ['nube', 'sol', 'luna', 'estrella'].includes(k)); fr(L, cur).push(...ss); SEL = new Set(ss); say(LIBN[k] + ' añadido a la capa ' + L.name + '. Está seleccionado, muévelo con Mover.'); }
  else if (b.dataset.mod) { const pr = {id: uid(), url: b.dataset.mod, name: MODELOS[b.dataset.mod][0], k: 'glb', p: [controls.target.x, 0, controls.target.z - .4], ry: 0, s: .6}; doc.props.push(pr); buildProps(); propsKey = ''; ui(); autosave(); $('#props').closest('details').open = true; say(pr.name + ' añadida como decorado 3D. Colócala y gírala en «Decorados e imágenes».'); }
  else { const im = new Image(); im.onload = () => { const pr = {id: uid(), url: b.dataset.niko, name: NIKOS[b.dataset.niko], k: 'img', ar: im.width / im.height, p: [controls.target.x, .6, controls.target.z], ry: 0, s: 1.2}; doc.props.push(pr); buildProps(); propsKey = ''; ui(); autosave(); say('Niko añadido como decorado. Colócalo en «Decorados e imágenes».'); }; im.src = b.dataset.niko; }
  show(); autosave(); };
const TPL = {
  plaza: ['Plaza', '#dfe9f5', d => [...shiftS(LIB.casa(), -.7, 0, -.6), ...shiftS(LIB.casa(), .7, 0, -.7), ...shiftS(LIB.farola(), -.3, 0, -.3), ...shiftS(LIB.banco(), .3, 0, -.2), ...shiftS(LIB.arbol(), 1.2, 0, -.4), ...shiftS(LIB.nube(), -.4, 1.8, -1), fill([[-1.5, .001, -1.2], [1.5, .001, -1.2], [1.5, .001, .8], [-1.5, .001, .8]].map(p => p), '#d8cdb4')]],
  bosque: ['Bosque', '#e3efe6', d => [...[-1.1, -.6, -.1, .5, 1.0].flatMap((x, i) => shiftS(i % 2 ? LIB.pino() : LIB.arbol(), x, 0, -.5 - (i % 3) * .2)), ...shiftS(LIB.flor(), -.3, 0, .1), ...shiftS(LIB.flor(), .2, 0, .15), ...shiftS(LIB.sol(), .9, 1.8, -1)]],
  habitacion: ['Habitación', '#f3ece2', d => [fill([[-1.2, 0, -.8], [1.2, 0, -.8], [1.2, 1.8, -.8], [-1.2, 1.8, -.8]], '#E9DCC6'), fill([[-.35, .7, -.79], [.35, .7, -.79], [.35, 1.3, -.79], [-.35, 1.3, -.79]], '#8FA6C4'), rib([[0, .7, -.78], [0, 1.3, -.78]], '#F2EDE2', 6), rib([[-.35, 1, -.78], [.35, 1, -.78]], '#F2EDE2', 6), fill([[-1, .001, -.8], [1, .001, -.8], [1, .001, .6], [-1, .001, .6]], '#C9A27A')]],
  noche: ['Cielo nocturno', '#1b2033', d => [...shiftS(LIB.luna(), .8, 1.8, -1), ...[[-1, 1.6], [-.5, 2], [0, 1.7], [.3, 2.1], [-.2, 1.4], [1.2, 1.5], [-.8, 1.2]].flatMap(([x, y]) => shiftS(LIB.estrella(), x, y, -1.1)), ...shiftS(LIB.montana(), -.4, 0, -1.2), ...shiftS(LIB.casa(), .5, 0, -.6)]]};
function shiftS(ss, x, y, z) { ss.forEach(s => { for (let i = 0; i < s.p.length; i += 3) { s.p[i] = +(s.p[i] + x).toFixed(4); s.p[i + 1] = +(s.p[i + 1] + y).toFixed(4); s.p[i + 2] = +(s.p[i + 2] + z).toFixed(4); } }); return ss; }
$('#tpl').innerHTML = Object.entries(TPL).map(([k, v]) => `<button data-tpl="${k}">${v[0]}</button>`).join('');
$('#tpl').onclick = e => { const b = e.target.closest('[data-tpl]'); if (!b) return; const [nm, bg, f] = TPL[b.dataset.tpl]; push(); const d = newScene(nm); d.bg = bg; d.layers[0].frames[0] = f(d); d.cam = clone(doc.cam); P.scenes.push(d); setScene(P.scenes.length - 1); FLAG.tpl = true; say('Escena «' + nm + '» creada. El decorado está en la capa Fondo, fija. Anima en la capa Personaje.'); };

/* ---------- camino de la capa ---------- */
const pathLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({color: 0xB5584A, dashSize: .03, gapSize: .02, depthTest: false})); pathLine.renderOrder = 98; pathLine.visible = false; root.add(pathLine);
function pathUI() { const L = doc.layers[curL], ks = L && L.kf ? Object.keys(L.kf).map(Number).sort((a, b) => a - b) : [];
  if (tool !== 'move' || ks.length < 2 || playing || recording) { pathLine.visible = false; return; }
  const piv = new THREE.Vector3(...(L.piv || [0, 1, 0])), pts = []; for (let i = ks[0]; i <= ks[ks.length - 1]; i += .25) { const x = xf(L, Math.min(i, ks[ks.length - 1])); pts.push(new THREE.Vector3(...x.t).add(piv)); }
  pathLine.geometry.dispose(); pathLine.geometry = new THREE.BufferGeometry().setFromPoints(pts); pathLine.computeLineDistances(); pathLine.visible = true; }
$('#kfCurve').onchange = e => { const L = doc.layers[curL]; push(); L.curve = e.target.checked; show(); autosave(); if (e.target.checked) say('Camino curvo activado. Con tres claves o más, el movimiento sigue una curva. La línea roja de puntos enseña el camino con la herramienta Mover.'); };

/* ---------- GIF ---------- */
import('./lib/gifenc.esm.js').then(m => { window.__gif = m; });
$('#bGIF').onclick = async () => { const G = window.__gif; if (!G) return alert('Espera un momento, se está cargando el creador de GIF.'); if (playing) play();
  const W = 480, H = 270, enc = G.GIFEncoder(), keep = {onion, shot}; onion = false; SEL.clear(); say('Creando el GIF…');
  recording = true; gizOff(); renderer.setPixelRatio(1); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); shot = true;
  const cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H; const x2 = cv2.getContext('2d', {willReadFrequently: true});
  for (let i = 0; i < doc.n; i++) { cur = i; show(); camShot(doc.n > 1 ? i / (doc.n - 1) : 0); renderer.render(scene, camera); x2.drawImage(renderer.domElement, 0, 0, W, H);
    const px = x2.getImageData(0, 0, W, H).data, pal = G.quantize(px, 128), idx = G.applyPalette(px, pal); enc.writeFrame(idx, W, H, {palette: pal, delay: Math.round(1000 * (doc.dur[i] || 1) / doc.fps)}); await new Promise(r => setTimeout(r, 0)); }
  enc.finish(); recording = false; onion = keep.onion; shot = keep.shot; controls.enabled = !shot; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); resize(); cur = 0; show();
  dl(new Blob([enc.bytes()], {type: 'image/gif'}), (doc.name || 'corto').replace(/[^\wáéíóúñü -]/gi, '') + '.gif'); say('GIF descargado. Se puede subir a Classroom o a la galería.'); };

/* ---------- proceso ---------- */
P.hist ||= []; let histLast = 0, histDirty = 0;
function histTick() { histDirty++; if (recording || Date.now() - histLast < 120000 || histDirty < 3) return; histNow(); }
function histNow() { if (recording) return; histLast = Date.now(); histDirty = 0; const c = document.createElement('canvas'); c.width = 192; c.height = 108; const x = c.getContext('2d'); cursor.visible = false; gizOff(); renderer.render(scene, camera); const s = renderer.domElement, k = Math.max(192 / s.width, 108 / s.height);
  x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 108); x.drawImage(s, (192 - s.width * k) / 2, (108 - s.height * k) / 2, s.width * k, s.height * k);
  P.hist ||= []; P.hist.push({t: new Date().toLocaleString('es-ES', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}), i: c.toDataURL('image/jpeg', .6)}); if (P.hist.length > 18) P.hist.splice(1, 1); histUI(); }
function histUI() { $('#hist').innerHTML = (P.hist || []).map(h => `<figure style="margin:0"><img src="${h.i}" alt=""><figcaption class="note" style="margin:0;font-size:10.5px">${h.t}</figcaption></figure>`).join('') || '<p class="note">Todavía no hay miniaturas.</p>'; }
$('#histNow').onclick = () => { histNow(); autosave(); };
function tiraPNG() { const H = P.hist || []; if (!H.length) histNow(); const L = P.hist, cols = Math.min(6, L.length), rows = Math.ceil(L.length / cols), c = document.createElement('canvas'); c.width = cols * 200 + 10; c.height = rows * 130 + 60; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#343A56'; x.font = '600 22px Inter, sans-serif'; x.fillText('Proceso del corto · CreaPlástica VR', 12, 34);
  return new Promise(ok => { let n = 0; L.forEach((h, i) => { const im = new Image(); im.onload = () => { const X = 10 + (i % cols) * 200, Y = 50 + Math.floor(i / cols) * 130; x.drawImage(im, X, Y, 192, 108); x.fillStyle = '#6B7385'; x.font = '12px Inter, sans-serif'; x.fillText(h.t, X, Y + 123); if (++n === L.length) ok(c.toDataURL('image/png')); }; im.src = h.i; }); }); }

/* ---------- retos ---------- */
const FLAG = {};
const allS = () => P.scenes.flatMap(d => d.layers.flatMap(L => L.frames.flat()));
const RETOS = [
  ['Pelota que bota', 'Anima una pelota en 6 fotogramas o más, con una pausa (duración ×2 o más) en el suelo.', () => P.scenes.some(d => d.n >= 6 && d.dur.some(v => v >= 2) && d.layers.some(L => !L.hold && L.frames.filter(f => f && f.length).length >= 6))],
  ['Nube viajera', 'Haz que un objeto de una capa fija cruce la escena con dos claves en fotogramas distintos.', () => P.scenes.some(d => d.layers.some(L => L.hold && L.frames[0]?.length && Object.keys(L.kf || {}).length >= 2 && new Set(Object.values(L.kf).map(k => k.t.join())).size >= 2))],
  ['Camino curvo', 'Mueve una capa por un camino curvo con tres claves o más.', () => P.scenes.some(d => d.layers.some(L => L.curve && Object.keys(L.kf || {}).length >= 3))],
  ['Travelling', 'Guarda dos planos distintos, A y B, para que la cámara se desplace.', () => P.scenes.some(d => d.cam.mode === 'trav' && d.cam.A.p.join() !== d.cam.B.p.join())],
  ['Tres escenas', 'Monta un corto con tres escenas o más.', () => P.scenes.length >= 3],
  ['Paleta de pinceles', 'Usa al menos cuatro pinceles o formas distintos.', () => new Set(allS().map(s => s.b)).size >= 4],
  ['Con articulación', 'Gira una parte de un personaje con la articulación y la herramienta Girar.', () => !!FLAG.rot || !!P.rotDone]];
function retosUI() { if (FLAG.rot) P.rotDone = true; $('#retos').innerHTML = RETOS.map(([t, d, ok]) => { const k = ok(); return `<div class="reto${k ? ' done' : ''}"><span class="ok">${k ? '✓' : '·'}</span><div><b>${t}</b><br>${d}</div></div>`; }).join(''); }
const retosOk = () => RETOS.filter(r => r[2]()).map(r => r[0]);

/* ---------- galería ---------- */
function jsonp(url) { return new Promise((ok, ko) => { const cb = 'cpg' + Date.now() + Math.floor(Math.random() * 1e4), s = document.createElement('script'); const t = setTimeout(() => { delete window[cb]; s.remove(); ko(new Error('tiempo')); }, 15000);
  window[cb] = d => { clearTimeout(t); delete window[cb]; s.remove(); ok(d); }; s.onerror = () => { clearTimeout(t); delete window[cb]; s.remove(); ko(new Error('red')); }; s.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb; document.head.appendChild(s); }); }
function thumbJ() { gizOff(); renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = 320; c.height = 200; const x = c.getContext('2d'), s = renderer.domElement, k = Math.max(320 / s.width, 200 / s.height); x.drawImage(s, (320 - s.width * k) / 2, (200 - s.height * k) / 2, s.width * k, s.height * k); return c.toDataURL('image/jpeg', .72); }
$('#galPub').onclick = () => { const cl = lsGet('ap.clase'), p = lsGet('ap.perfil') || {}; if (!cl || !cl.u) return alert('Para publicar, conéctate antes a la clase de tu profesor con su enlace o su QR en la web CreaPlástica.');
  const n = p.n || prompt('Tu nombre'), c = (p.c || prompt('Tu código de clase') || '').trim().toUpperCase(); if (!n || !c) return; const t = (prompt('Título del corto', doc.name) || doc.name).slice(0, 34);
  const modelo = JSON.stringify({cpvr: 1, ...P, audio: null, hist: []}); if (modelo.length > 400000) return alert('El corto es demasiado grande para la galería. Entrégalo con «Entregar».');
  if (localStorage.getItem('ap.compartido') !== '1') lsSet('ap.perfil', {...p, n, c});
  const d = {tipo: 'galeria', fecha: new Date().toLocaleString('es-ES'), nombre: String(n).split(' ')[0], grupo: p.g || '', codigo: c, titulo: '🎬 ' + t, miniatura: thumbJ(), modelo};
  fetch(cl.u, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(d)}).then(() => { say('Publicado en la galería de la clase.'); setTimeout(galUI, 2500); }, () => alert('No se ha podido publicar.')); };
async function galUI() { const el = $('#galList'), cl = lsGet('ap.clase'), p = lsGet('ap.perfil') || {};
  if (!cl || !cl.u) { el.innerHTML = '<p class="note">Para ver la galería, conéctate antes a la clase de tu profesor desde la web CreaPlástica.</p>'; return; }
  if (!p.c) { el.innerHTML = '<p class="note">Escribe tu código de clase al publicar o al entregar y aquí aparecerá la galería de tu grupo.</p>'; return; }
  el.innerHTML = '<p class="note">Cargando la galería…</p>';
  try { const r = await jsonp(cl.u + '?galeria=lista&codigo=' + encodeURIComponent(p.c)); if (!r || !r.ok) { el.innerHTML = `<p class="note">${r && r.error === 'sin-galeria' ? 'Tu profesor todavía no ha activado la galería.' : 'No se ha podido abrir la galería.'}</p>`; return; }
    const it = r.items.filter(i => String(i.titulo).startsWith('🎬'));
    el.innerHTML = it.length ? it.map(i => `<div class="gal"><img src="${String(i.mini).startsWith('data:image/jpeg') ? i.mini : ''}" alt=""><div><b>${String(i.titulo).replace(/</g, '&lt;')}</b><br>${String(i.nombre).replace(/</g, '&lt;')}</div><button class="btn" data-go="${String(i.id).replace(/"/g, '')}">Ver</button></div>`).join('') : '<p class="note">Todavía no hay cortos publicados. ¡Sé el primero!</p>';
    el.querySelectorAll('[data-go]').forEach(b => b.onclick = async () => { if (!confirm('Se abrirá el corto de la galería en lugar del tuyo. Guarda el tuyo antes si lo quieres. ¿Seguimos?')) return; b.disabled = true;
      try { const m = await jsonp(cl.u + '?galeria=' + encodeURIComponent(b.dataset.go) + '&codigo=' + encodeURIComponent(p.c)); if (!m.ok) throw 0; push(); loadAny(JSON.parse(m.modelo)); cur = 0; curL = 1; afterLoad(); say('Corto de la galería abierto.'); } catch (e) { alert('No se ha podido abrir.'); b.disabled = false; } }); }
  catch (e) { el.innerHTML = '<p class="note">No se ha podido conectar con la galería.</p>'; } }
$('#galLoad').onclick = galUI;

/* ---------- tutoriales ---------- */
const TUTS = {
  pelota: ['Haz que la pelota bote', 'Animación fotograma a fotograma con papel cebolla', null, TUT],
  nube: ['Una nube que cruza el cielo', 'Capas fijas, claves e interpolación', () => { fresh('Nube'); }, [
    {t: 'Paso 1 de 5. Pulsa <b>+ Nueva capa</b> y en la capa nueva pulsa <b>Fija</b>. Así el dibujo será el mismo en todos los fotogramas.', ok: () => doc.layers.length >= 3 && doc.layers.slice(2).some(L => L.hold)},
    {t: 'Paso 2 de 5. Con esa capa elegida, abre <b>Biblioteca</b> y pulsa <b>Nube</b>.', ok: () => doc.layers.slice(2).some(L => L.hold && (L.frames[0] || []).length)},
    {t: 'Paso 3 de 5. Pulsa <b>+ Vacío</b> hasta tener 8 fotogramas.', ok: () => doc.n >= 8},
    {t: 'Paso 4 de 5. Ve al fotograma 1, quita la selección (botón Nada) y con <b>Mover</b> arrastra la nube a la izquierda. Se guarda una clave ◆.', ok: () => doc.layers.some(L => L.hold && L.kf && Object.keys(L.kf).length >= 1)},
    {t: 'Paso 5 de 5. Ve al fotograma 8 y arrastra la nube a la derecha. Después pulsa <b>▶</b>. ¡La nube viaja sola!', ok: () => playing && doc.layers.some(L => L.hold && Object.keys(L.kf || {}).length >= 2)},
    {t: '¡Hecho! Eso es la interpolación. Prueba a poner una tercera clave arriba y activa «Camino curvo».', ok: () => false}]],
  salto: ['Un brazo que saluda', 'Articulación y giro de partes', () => { fresh('Saludo'); }, [
    {t: 'Paso 1 de 5. En la capa Personaje, pinta un monigote con un cuerpo y un brazo en trazos separados.', ok: () => fr(doc.layers[1], 0).length >= 2},
    {t: 'Paso 2 de 5. Pulsa <b>+ Copia</b> para tener el fotograma 2.', ok: () => doc.n >= 2 && cur >= 1},
    {t: 'Paso 3 de 5. Con la herramienta <b>Articulación</b> (el punto con cruz) haz clic en el hombro. Sale un punto amarillo.', ok: () => !!PIV},
    {t: 'Paso 4 de 5. Con la <b>flecha</b> selecciona el brazo y con <b>Girar</b> arrastra a un lado. El brazo gira desde el hombro.', ok: () => !!FLAG.rot},
    {t: 'Paso 5 de 5. Copia otro fotograma, gira el brazo al otro lado y pulsa <b>▶</b>.', ok: () => playing && doc.n >= 3},
    {t: '¡Hecho! Así se animan brazos, piernas y cabezas sin repintarlos.', ok: () => false}]],
  camara: ['Rodar con la cámara', 'Plantillas, planos A y B y vídeo', () => { fresh('Rodaje'); }, [
    {t: 'Paso 1 de 5. Abre <b>Biblioteca y plantillas</b> y pulsa <b>Plaza</b>.', ok: () => !!FLAG.tpl},
    {t: 'Paso 2 de 5. Gira la vista con el botón derecho y, en <b>Cámara de rodaje y vídeo</b>, pulsa «plano A».', ok: () => !!FLAG.camA},
    {t: 'Paso 3 de 5. Acércate o gira a otro sitio y pulsa «plano B». La cámara hará un travelling.', ok: () => doc.cam.mode === 'trav'},
    {t: 'Paso 4 de 5. Pulsa el botón de la cámara de la izquierda para <b>ver por la cámara de rodaje</b>, y reproduce.', ok: () => shot},
    {t: 'Paso 5 de 5. Pulsa <b>Grabar el corto en vídeo</b>.', ok: () => !!FLAG.rec},
    {t: '¡Hecho! Ya sabes rodar. Prueba el modo «Giro alrededor».', ok: () => false}]]};
$('#tutList').innerHTML = Object.entries(TUTS).map(([k, v]) => `<button class="btn" data-tu="${k}" style="text-align:left"><b>${v[0]}</b><br><span class="note">${v[1]}</span></button>`).join('');
$('#bTut').onclick = () => $('#tutDlg').showModal();
$('#tutList').onclick = e => { const b = e.target.closest('[data-tu]'); if (!b) return; const [nm, , setup, steps] = TUTS[b.dataset.tu];
  if (P.scenes.some(d => d.layers.some(L => L.frames.some(f => f.length))) && !confirm('El tutorial empieza un corto nuevo y sustituye al actual. ¿Seguimos? (Guárdalo antes si lo quieres.)')) return;
  $('#tutDlg').close(); push(); if (setup) setup(); else { fresh('Pelota'); brush = 'relleno'; } Object.keys(FLAG).forEach(k => delete FLAG[k]); PIV = null; pivM.visible = false; setTool('paint'); afterLoad();
  TUTA = steps; $('#tutTitle').textContent = 'Tutorial · ' + nm.toLowerCase(); tutI = 0; tutShowX(); };
function tutShowX() { $('#tut').hidden = tutI < 0; if (tutI < 0) return; $('#tutT').innerHTML = TUTA[tutI].t; $('#tutN').textContent = tutI < TUTA.length - 1 ? 'Se avanza solo al hacerlo' : ''; $('#tutSkip').textContent = tutI < TUTA.length - 1 ? 'Saltar' : 'Cerrar'; }
$('#tutSkip').onclick = () => { tutI = tutI < TUTA.length - 1 ? tutI + 1 : -1; tutShowX(); };
$('#camA').addEventListener('click', () => { FLAG.camA = true; });
$('#bRec').addEventListener('click', () => { FLAG.rec = true; });

/* ---------- entrega con tira y retos ---------- */
const oldEntSend = $('#entSend').onclick;
$('#entSend').onclick = async () => { if ($('#entWhat').value === 'tira') { TIRA = await tiraPNG(); } const c0 = $('#entCom').value; const r = retosOk(); if (r.length) $('#entCom').value = (c0 ? c0 + '. ' : '') + 'Retos superados ' + r.join(', '); oldEntSend(); $('#entCom').value = c0; };
let TIRA = null; const oldEntDl = $('#entDl').onclick;
$('#entDl').onclick = async () => { if ($('#entWhat').value === 'tira') { const u = await tiraPNG(); fetch(u).then(r => r.blob()).then(b => dl(b, 'proceso.png')); return; } oldEntDl(); };
const _entFile = entFile;
entFileX = () => { if ($('#entWhat').value === 'tira' && TIRA) return {data: TIRA.split(',')[1], mime: 'image/png', ext: 'png', name: 'proceso'}; return _entFile(); };

function extraUI() { pivMark(); pathUI(); retosUI(); const L = doc.layers[curL]; $('#kfCurve').checked = !!(L && L.curve); $$('[data-sh]').forEach(b => b.classList.toggle('on', b.dataset.sh === SHAPE)); }
histUI();

/* ---------- arranque ---------- */
/* Arranque protegido. Si la escena guardada impidió abrir el programa la última vez, o la dirección lleva ?nuevo,
   se abre limpio y se ofrece descargar esa escena para no perderla. */
(() => { let s = null; try { s = localStorage.getItem('cpvr'); } catch (e) {}
  const safe = /[?&]nuevo\b/.test(location.search) || (() => { try { return localStorage.getItem('cpvr.cargando') === '1'; } catch (e) { return false; } })();
  if (s && safe) {
    try { localStorage.setItem('cpvr.rescate', s); } catch (e) {}
    fresh();
    const b = document.createElement('div'); b.id = 'rescue';
    b.style.cssText = 'position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:50;background:#fff;border:2px solid #D8B04A;border-radius:14px;padding:12px 14px;box-shadow:0 8px 30px rgba(0,0,0,.18);max-width:520px;font:14px/1.4 Inter,system-ui,sans-serif;color:#343A56';
    b.innerHTML = '<b>Tu escena guardada no se pudo abrir.</b><br>Para no perderla, descárgala. Después puedes abrirla con «Abrir» o empezar de cero.<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn pri" id="rsDl">Descargar mi escena</button><button class="btn" id="rsTry">Intentar abrirla</button><button class="btn" id="rsX">Empezar de cero</button></div>';
    document.body.appendChild(b);
    $('#rsDl').onclick = () => { const r = localStorage.getItem('cpvr.rescate') || s; dl(new Blob([r], {type: 'application/json'}), 'mi-escena-rescatada.cpvr'); };
    $('#rsTry').onclick = () => { try { localStorage.setItem('cpvr', localStorage.getItem('cpvr.rescate') || s); localStorage.removeItem('cpvr.cargando'); } catch (e) {} location.href = location.pathname; };
    $('#rsX').onclick = () => b.remove();
    try { localStorage.removeItem('cpvr.cargando'); } catch (e) {}
  } else if (s) {
    try { localStorage.setItem('cpvr.cargando', '1'); } catch (e) {}
    try { loadAny(JSON.parse(s)); } catch (e) { fresh(); }
    setTimeout(() => { try { localStorage.removeItem('cpvr.cargando'); } catch (e) {} }, 5000);
  } })();
setAudio();
renderer.setAnimationLoop(() => {
  if (renderer.xr.isPresenting) vrFrame();
  else if (proj) { const t = controls.target, o = camera.position.clone().sub(t); o.applyAxisAngle(new THREE.Vector3(0, 1, 0), .0025); camera.position.copy(t).add(o); camera.lookAt(t); $('#projInfo').textContent = `${doc.name} · ${cur + 1}/${doc.n}`; }
  else if (controls.enabled) controls.update();
  { const ver = !!SELP && !recording && !proj && !playing && !shot && !renderer.xr.isPresenting; tcH.visible = ver; cajaP.visible = ver && !!tcP.object; if (cajaP.visible) cajaP.setFromObject(tcP.object); }
  if (!recording) renderer.render(scene, camera); });
setTool('paint'); afterLoad(); resize();
window.CPVR = {P: () => P, doc: () => doc, go, show, get cur() { return cur; }, setTool, addFrame, SEL: () => SEL,
  get curL() { return curL; }, get playing() { return playing; }, push, autosave, ui, buildProps, fr, ribbon, toLayer, say, uid, controls, camera, root, dropProp: id => PC.delete(id), elegirProp, soltarProp, get color() { return color; }};
