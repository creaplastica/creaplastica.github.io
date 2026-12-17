// CreaPlástica Studio · Moda 3D · interfaz, vista 3D, capas de ropa, patrón plano y biblioteca
// Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';
import {OrbitControls} from '/3d/lib/OrbitControls.js';
import {GLTFExporter} from '/3d/lib/GLTFExporter.js';
import {GLTFLoader} from '/vr/lib/GLTFLoader.js';
import {PRENDAS, TALLAS, medidasDe, tramoLen, tramoPunto} from './patrones.js?v=2';
import * as T from './tela.js?v=2';
import {MANIQUIES, cargarManiqui} from './maniquies.js?v=1';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const CPS = window.CPS, esc = CPS.esc;
const nf = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toString().replace('.', ',');
const clon = o => JSON.parse(JSON.stringify(o));

/* ---------------- estado ---------------- */
const CALIDAD = [['Rápida', 3.2], ['Normal', 2.4], ['Fina', 1.7]];
const ESTAMPADOS = ['liso', 'rayas', 'cuadros', 'lunares', 'zigzag', 'flores'];
const ESTN = {liso: 'Liso', rayas: 'Rayas', cuadros: 'Cuadros vichy', lunares: 'Lunares', zigzag: 'Zigzag', flores: 'Flores'};
const TEJD = {algodon: 'Cae recto, poco brillo', seda: 'Fluida y brillante', vaquero: 'Rígido, pliegues anchos', punto: 'Elástico, se ajusta', lana: 'Gruesa y cálida', cuero: 'Muy rígido y pesado'};
const SEAMCOL = ['#2F5FD0', '#D1495B', '#2A9D8F', '#E9A23B', '#7B4FB8', '#3D8BD9', '#C05621', '#2F855A', '#B83280', '#5A67D8', '#319795', '#9C4221'];
const COLORES = [['#C8553D', '#F4E9D8'], ['#2F4A7A', '#DDE6F5'], ['#2A6F5B', '#F2E8CF'], ['#7B4FB8', '#F6EAFB']];
const LIBRE_ICON = 'M7 8h18v18H7zM7 8l4-4M25 8l-4-4M12 14h8M12 19h5';
// dónde empieza cada pieza en «Crear mi prenda»
const SITIOS = {
  delante_hombros: ['Delante, desde los hombros', {type: 'tronco', ang: 0, y: 1.47, R: .24}],
  espalda_hombros: ['Espalda, desde los hombros', {type: 'tronco', ang: Math.PI, y: 1.47, R: .24}],
  delante_cintura: ['Delante, desde la cintura', {type: 'tronco', ang: 0, y: 1.04, R: .21}],
  espalda_cintura: ['Espalda, desde la cintura', {type: 'tronco', ang: Math.PI, y: 1.04, R: .21}],
  manga_izq: ['Brazo izquierdo', {type: 'brazo', lado: 1}],
  manga_der: ['Brazo derecho', {type: 'brazo', lado: -1}],
  pierna_izq_del: ['Pierna izquierda, delante', {type: 'pierna', lado: 1, ang: 0, y: 1.04, R: .15}],
  pierna_izq_tras: ['Pierna izquierda, detrás', {type: 'pierna', lado: 1, ang: Math.PI, y: 1.04, R: .15}],
  pierna_der_del: ['Pierna derecha, delante', {type: 'pierna', lado: -1, ang: 0, y: 1.04, R: .15}],
  pierna_der_tras: ['Pierna derecha, detrás', {type: 'pierna', lado: -1, ang: Math.PI, y: 1.04, R: .15}]
};
const ESPEJO_SITIO = {delante_hombros: 'espalda_hombros', espalda_hombros: 'delante_hombros', delante_cintura: 'espalda_cintura', espalda_cintura: 'delante_cintura', manga_izq: 'manga_der', manga_der: 'manga_izq',
  pierna_izq_del: 'pierna_der_del', pierna_der_del: 'pierna_izq_del', pierna_izq_tras: 'pierna_der_tras', pierna_der_tras: 'pierna_izq_tras'};

function defP(k) { const P = {}; (PRENDAS[k] ? PRENDAS[k].params : []).forEach(p => P[p[0]] = p[5]); return P; }
function capaNueva(prenda, i) { const c = COLORES[(i || 0) % COLORES.length]; return {prenda, P: defP(prenda), edits: {}, tejido: prenda === 'pantalon' ? 'vaquero' : 'algodon', est: i ? 'liso' : 'rayas', col1: c[0], col2: c[1], escala: 12, libre: prenda === 'libre' ? libreInicial() : null}; }
function libreInicial() {   // una falda sencilla de dos piezas para empezar
  const m = medidasDe(S.talla, man.medidas), W = (m.cintura + 4) / 4, H = (m.cadera + 6) / 4;
  const pieza = () => ({pts: [[-W, 0], [W, 0], [H, -18], [H + 3, -55], [-H - 3, -55], [-H, -18]], seg: [null, {c: [H, -5]}, null, null, null, {c: [-H, -5]}]});
  return {pieces: [{name: 'Delantero', ...pieza(), sitio: 'delante_cintura'}, {name: 'Espalda', ...pieza(), sitio: 'espalda_cintura'}],
    seams: [{a: [0, 1], b: [1, 5]}, {a: [0, 2], b: [1, 4]}, {a: [0, 5], b: [1, 1]}, {a: [0, 4], b: [1, 2]}], pretina: [[0, 0], [1, 0]]};
}
const S = {maniqui: 'basico', talla: 'M', calidad: 1, capas: [capaNueva('camiseta', 0)], activa: 0, simetria: true, proyecto: null, modo: 'mover', sel: 0};
const L = () => S.capas[S.activa];
const nombreCapa = c => c.libre ? 'Mi prenda' : PRENDAS[c.prenda].t;

/* patrón de una capa, con los cambios hechos a mano */
function patron(c) {
  c = c || L();
  if (c.libre) {
    const g = clon(c.libre);
    g.pieces.forEach(p => {
      if (p.sitio && SITIOS[p.sitio]) {
        const xs = p.pts.map(q => q[0]), ys = p.pts.map(q => q[1]);
        p.place = {...SITIOS[p.sitio][1], u0: (Math.min(...xs) + Math.max(...xs)) / 2, v0: Math.max(...ys)};
      }
    });
    return g;
  }
  const g = PRENDAS[c.prenda].build(c.P, medidasDe(S.talla, man.medidas));
  g.pieces.forEach((p, pi) => {
    const e = c.edits[pi]; if (!e) return;
    Object.entries(e.p || {}).forEach(([k, d]) => { const q = p.pts[k]; if (q) { q[0] += d[0]; q[1] += d[1]; } });
    Object.entries(e.c || {}).forEach(([k, d]) => { const s = p.seg[k]; if (s && s.c) { s.c = [s.c[0] + d[0], s.c[1] + d[1]]; } });
  });
  return g;
}
const editable = c => (c || L()).libre || (c || L()).prenda !== 'vuelo';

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
  controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0, 1.0, 0); controls.enableDamping = true; controls.minDistance = .6; controls.maxDistance = 7; controls.update();
}
scene.add(new THREE.HemisphereLight(0xffffff, 0xB9B2A6, 1.5));
const sol = new THREE.DirectionalLight(0xffffff, 2.1); sol.position.set(1.4, 3.2, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, {left: -1.2, right: 1.2, top: 2.2, bottom: -.2, near: .5, far: 7}); sol.shadow.bias = -.0008; sol.shadow.normalBias = .01; scene.add(sol);
const rel = new THREE.DirectionalLight(0xDDE6FF, .7); rel.position.set(-2, 1.5, -1.5); scene.add(rel);
const suelo = new THREE.Mesh(new THREE.CircleGeometry(1.1, 64), new THREE.ShadowMaterial({opacity: .16})); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; scene.add(suelo);
const peana = new THREE.Mesh(new THREE.CylinderGeometry(.32, .34, .03, 48), new THREE.MeshStandardMaterial({color: 0x343A56, roughness: .6})); peana.position.y = -.015; peana.receiveShadow = true; scene.add(peana);

function resize() { if (!renderer) return; const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(view);

/* maniquí */
let man = T.maniqui(1), manMesh = null;
const manMat = new THREE.MeshStandardMaterial({color: 0xE8E2D8, roughness: .75});
const glbCache = {};
function tubo(A, B, r0, r1) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), Ln = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, Ln, 24, 1, true); const m = new THREE.Mesh(g, manMat);
  m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const grp = new THREE.Group(); grp.add(m);
  [[a, r0], [b, r1]].forEach(([p, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), manMat); s.position.copy(p); grp.add(s); });
  return grp;
}
function maniquiBasico() {
  const g = new THREE.Group(), prof = man.prof, n = 48, pos = [], idx = [], th = -.002;
  prof.forEach(([y, a, b]) => { for (let j = 0; j <= n; j++) { const t = j / n * Math.PI * 2; pos.push(Math.sin(t) * (a + th), y, Math.cos(t) * (b + th)); } });
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const top = pos.length / 3; pos.push(0, prof[prof.length - 1][0], 0); const bot = pos.length / 3; pos.push(0, prof[0][0], 0);
  const Lr = (prof.length - 1) * (n + 1); for (let j = 0; j < n; j++) { idx.push(top, Lr + j + 1, Lr + j); idx.push(bot, j, j + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, manMat));
  g.add(tubo([0, 1.5, 0], [0, 1.6, .005], .058 * man.k, .052 * man.k));
  const [H, r] = man.cabeza; const cab = new THREE.Mesh(new THREE.SphereGeometry(r * .97, 32, 24), manMat); cab.position.set(...H); cab.scale.set(.9, 1.12, .98); g.add(cab);
  man.piernas.forEach(([A, B, r0, r1]) => { const t = tubo([A[0], .76, A[2]], B, r0 - .002, r1 - .002); t.children[1].visible = false; g.add(t); });
  man.brazos.forEach(([A, B, r0, r1]) => g.add(tubo(A, B, r0 - .002, r1 - .002)));
  return g;
}
async function crearManiqui() {
  const id = S.maniqui, k = TALLAS[S.talla].k;
  let def = null, malla;
  if (id !== 'basico') {
    chip('Cargando el maniquí');
    def = await cargarManiqui(id, u => fetch(u).then(r => { if (!r.ok) throw new Error('no se pudo cargar'); return r.arrayBuffer(); }));
    if (!glbCache[id]) glbCache[id] = await new Promise((ok, ko) => new GLTFLoader().load(def.glb, ok, undefined, ko));
  }
  if (manMesh) { scene.remove(manMesh); if (S.maniqui === 'basico') manMesh.traverse(o => o.geometry && o.geometry.dispose()); }
  man = T.maniqui(k, def);
  if (def) {
    malla = new THREE.Group(); const s = glbCache[id].scene.clone(true);
    s.traverse(o => { if (o.isMesh) { o.material = manMat; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); } });
    s.scale.set(k, 1, k); s.position.z = man.zc * (1 - k); malla.add(s);
  } else malla = maniquiBasico();
  malla.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  manMesh = malla; scene.add(malla);
}

/* estampado como textura repetible */
function textura(c) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
  x.fillStyle = c.col1; x.fillRect(0, 0, 256, 256); x.fillStyle = c.col2; x.strokeStyle = c.col2;
  if (c.est === 'rayas') for (let i = 0; i < 4; i++) x.fillRect(0, i * 64 + 20, 256, 24);
  if (c.est === 'cuadros') { x.globalAlpha = .55; for (let i = 0; i < 4; i++) { x.fillRect(i * 64, 0, 32, 256); x.fillRect(0, i * 64, 256, 32); } x.globalAlpha = 1; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(i * 64, j * 64, 32, 32); }
  if (c.est === 'lunares') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + (j % 2 ? 48 : 16), j * 64 + 32, 11, 0, 7); x.fill(); }
  if (c.est === 'zigzag') { x.lineWidth = 12; x.lineJoin = 'miter'; for (let j = 0; j < 4; j++) { x.beginPath(); for (let i = 0; i <= 8; i++) x.lineTo(i * 32, j * 64 + (i % 2 ? 14 : 46)); x.stroke(); } }
  if (c.est === 'flores') { const f = (cx, cy, r) => { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * .8, r * .55, a, 0, 7); x.fill(); } x.save(); x.fillStyle = c.col1; x.beginPath(); x.arc(cx, cy, r * .45, 0, 7); x.fill(); x.restore(); };
    [[64, 64, 22], [192, 192, 22], [192, 64, 12], [64, 192, 12], [0, 128, 9], [256, 128, 9], [128, 0, 9], [128, 256, 9]].forEach(a => f(...a)); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  return t;
}
const muestra = (est, c) => textura({...c, est}).image.toDataURL();
const ACABADO = {algodon: [.92, 0, 0], seda: [.38, .9, .3], vaquero: [.95, 0, 0], punto: [.85, .6, .7], lana: [1, 1, .8], cuero: [.48, 0, 0]};
function material(c) {
  const [ro, sh, shr] = ACABADO[c.tejido];
  return new THREE.MeshPhysicalMaterial({map: textura(c), roughness: ro, side: THREE.DoubleSide, sheen: sh, sheenRoughness: shr, sheenColor: new THREE.Color(0xffffff)});
}
function refrescarMaterial(i) { const sm = SIM[i]; if (!sm || !sm.malla) return; const old = sm.malla.material; sm.malla.material = material(S.capas[i]); if (old.map) old.map.dispose(); old.dispose(); }

/* ---------------- simulación por capas ---------------- */
// cada capa se viste sobre las de debajo, que ya están quietas
let SIM = [], viste = -1, corriendo = true, drag = null, alfileres = null, gen = 0;
const chip = (t, ok) => { $('#chipT').textContent = t; $('#chip').classList.toggle('ok', !!ok); };
function hueco(c) { let m = 0; const p = c.pos, s = c.sw; for (let e = 0; e < s.length / 2; e++) { const a = s[e * 2] * 3, b = s[e * 2 + 1] * 3; m = Math.max(m, Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2])); } return m; }
function quitarSim(i) { const sm = SIM[i]; if (!sm) return; if (sm.malla) { scene.remove(sm.malla); sm.malla.geometry.dispose(); if (sm.malla.material.map) sm.malla.material.map.dispose(); sm.malla.material.dispose(); } if (sm.vis) { scene.remove(sm.vis); sm.vis.geometry.dispose(); } SIM[i] = null; }
const etiqueta = i => S.capas.length > 1 ? `${nombreCapa(S.capas[i])} (${i + 1} de ${S.capas.length}). ` : '';
function construirCapa(i, guardadas) {
  quitarSim(i);
  const capa = S.capas[i], g = patron(capa);
  let c;
  try { c = T.construir(g, CALIDAD[S.calidad][1], man); if (!c.N || !c.piezas.some(p => p.tri.length)) throw new Error('vacía'); }
  catch (e) { console.error(e); chip(etiqueta(i) + 'Este patrón no se puede coser. Revisa que las piezas no se crucen.'); SIM[i] = null; return false; }
  T.aplicarTejido(c, T.TEJIDOS[capa.tejido]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(c.pos, 3).setUsage(THREE.DynamicDrawUsage));
  const uv = new Float32Array(c.uv.length); for (let j = 0; j < uv.length; j++) uv[j] = c.uv[j] * 100 / capa.escala;
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const idx = []; c.piezas.forEach(p => { for (const t of p.tri) idx.push(t); });
  geo.setIndex(c.N > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); geo.computeVertexNormals();
  const malla = new THREE.Mesh(geo, material(capa)); malla.castShadow = true; malla.receiveShadow = true; malla.frustumCulled = false; malla.userData.capa = i; scene.add(malla);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c.sw.length * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const vis = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0xF2C14E})); vis.frustumCulled = false; scene.add(vis);
  const sm = SIM[i] = {c, malla, vis, fase: 'cose', frame: 0, f0: 0, quieto: 0, capaCol: null};
  if (guardadas && guardadas.length === c.N * 3) { c.pos.set(guardadas); c.prev.set(guardadas); c.cer = new Uint8Array(c.sw.length / 2).fill(1); sm.fase = 'reposo'; vis.visible = false; actualizar(sm); }
  return true;
}
function capasDebajo(i) { const out = []; for (let j = 0; j < i; j++) if (SIM[j] && SIM[j].capaCol) out.push(SIM[j].capaCol); return out; }
function congelar(i) {
  const sm = SIM[i]; if (!sm) return;
  sm.c.w.fill(0); sm.fase = 'quieta'; sm.vis.visible = false; sm.capaCol = T.prepararCapa(man, sm.c.pos, sm.c.N);
}
// vuelve a vestir desde la capa i (las de debajo se quedan como están)
function vestirDesde(i, guardadas) {
  gen++; drag = null;
  for (let j = i; j < SIM.length; j++) quitarSim(j);
  SIM.length = S.capas.length;
  for (let j = 0; j < i; j++) if (SIM[j] && SIM[j].fase !== 'quieta') congelar(j);
  viste = i; corriendo = true; botonPlay();
  if (guardadas) {   // al abrir un trabajo guardado, todas las capas vuelven a su sitio
    for (let j = i; j < S.capas.length; j++) { construirCapa(j, guardadas[j]); if (j < S.capas.length - 1 && SIM[j]) congelar(j); }
    viste = S.capas.length - 1; chip('En reposo. Arrastra la tela o cambia el tejido', true);
  } else empezarCapa(i);
  pintarAlfileres(); pintarCapas();
  $('#patInfo').textContent = SIM.reduce((a, s) => a + (s ? s.c.N : 0), 0).toLocaleString('es-ES') + ' puntos de tela';
}
function empezarCapa(i) {
  if (i >= S.capas.length) return;
  viste = i;
  if (!construirCapa(i)) { if (i + 1 < S.capas.length) { viste = i + 1; empezarCapa(i + 1); } return; }
  chip(etiqueta(i) + 'Cosiendo las piezas');
  $('#patInfo').textContent = SIM.reduce((a, s) => a + (s ? s.c.N : 0), 0).toLocaleString('es-ES') + ' puntos de tela';
}
function actualizar(sm) {
  const c = sm.c; sm.malla.geometry.attributes.position.needsUpdate = true; sm.malla.geometry.computeVertexNormals();
  if (sm.vis.visible) { const a = sm.vis.geometry.attributes.position.array; for (let i = 0; i < c.sw.length; i++) { const k = c.sw[i] * 3; a[i * 3] = c.pos[k]; a[i * 3 + 1] = c.pos[k + 1]; a[i * 3 + 2] = c.pos[k + 2]; } sm.vis.geometry.attributes.position.needsUpdate = true; }
}
function paso() {
  const sm = SIM[viste]; if (!sm) return;
  const c = sm.c, ult = viste === S.capas.length - 1;
  let gs = 1, damp = .004;
  if (sm.fase === 'cose') {
    gs = 0; damp = .05;
    if (sm.frame > 4 && (hueco(c) < .006 || sm.frame >= 100)) { if (c.cer) c.cer.fill(1); sm.fase = 'cae'; sm.f0 = sm.frame; sm.vis.visible = false; chip(etiqueta(viste) + 'La tela cae'); }
  }
  if (sm.fase === 'cae') gs = Math.min(1, (sm.frame - sm.f0) / 30);
  T.paso(c, man, 1 / 60, {sub: 10, zip: 2, gscale: gs, damp, drag: drag && drag.t && drag.capa === viste ? {i: drag.i, t: drag.t} : null, capas: capasDebajo(viste)});
  sm.frame++;
  if (sm.fase !== 'cose') {
    let av = 0; const v = c.vel; for (let i = 0; i < v.length; i += 3) av += Math.sqrt(v[i] * v[i] + v[i + 1] * v[i + 1] + v[i + 2] * v[i + 2]);
    sm.quieto = av / c.N < .012 && !drag ? sm.quieto + 1 : 0;
    if (sm.fase === 'cae' && sm.frame - sm.f0 > 40) sm.fase = 'vive';
    const listo = (sm.fase === 'vive' && sm.quieto > 45) || (!ult && sm.frame > 420);
    if (listo) {
      if (ult) { sm.fase = 'reposo'; chip('En reposo. Arrastra la tela o cambia el tejido', true); }
      else { congelar(viste); empezarCapa(viste + 1); }
    }
  }
  actualizar(sm);
  if (alfileres) pintarAlfileres();
}
function despertar() { const sm = SIM[viste]; if (!sm) return; if (sm.fase === 'reposo') { sm.fase = 'vive'; sm.quieto = 0; chip('La tela se mueve'); } if (!corriendo) { corriendo = true; botonPlay(); } }
function botonPlay() { const b = $('#bPlay'); b.querySelector('span').textContent = corriendo ? 'Pausa' : 'Seguir'; b.querySelector('svg').innerHTML = corriendo ? '<path d="M7 5h3v14H7zM14 5h3v14h-3z"/>' : '<path d="M7 4l13 8-13 8z"/>'; }
function activo() { const sm = SIM[viste]; return sm && sm.fase !== 'reposo' && sm.fase !== 'quieta'; }
function bucle() {
  requestAnimationFrame(bucle);
  if (corriendo && activo()) paso();
  if (controls) controls.update();
  if (renderer) renderer.render(scene, camera);
}

/* alfileres (solo en la prenda de encima, que es la que se mueve) */
function pintarAlfileres() {
  if (alfileres) { scene.remove(alfileres); alfileres.geometry.dispose(); alfileres = null; }
  const sm = SIM[S.capas.length - 1]; if (!sm || !sm.c.pinned.size) return;
  const c = sm.c, g = new THREE.SphereGeometry(.011, 12, 8), m = new THREE.MeshStandardMaterial({color: 0xD1495B, roughness: .4});
  alfileres = new THREE.InstancedMesh(g, m, c.pinned.size); const M = new THREE.Matrix4(); let k = 0;
  c.pinned.forEach(i => { M.makeTranslation(c.pos[i * 3], c.pos[i * 3 + 1], c.pos[i * 3 + 2]); alfileres.setMatrixAt(k++, M); });
  scene.add(alfileres);
}

/* arrastrar la tela con el ratón */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plano = new THREE.Plane(), tmp = new THREE.Vector3();
function rayo(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); }
function tocar(e) {
  const top = S.capas.length - 1, sm = SIM[top]; if (!sm || viste !== top) return null;
  rayo(e); const mallas = SIM.filter(Boolean).map(s => s.malla), h = ray.intersectObjects(mallas, false)[0];
  if (!h || h.object !== sm.malla) return null;
  const c = sm.c, f = h.face; let best = f.a, bd = 1e9; [f.a, f.b, f.c].forEach(i => { const d = tmp.set(c.pos[i * 3], c.pos[i * 3 + 1], c.pos[i * 3 + 2]).distanceToSquared(h.point); if (d < bd) { bd = d; best = i; } });
  return {i: best, p: h.point.clone(), capa: top};
}
view.addEventListener('pointerdown', e => {
  if (!renderer || e.target !== renderer.domElement || e.button !== 0) return;
  const t = tocar(e); if (!t) return;
  e.stopPropagation(); e.preventDefault();
  const c = SIM[t.capa].c;
  if (e.shiftKey) {
    if (c.pinned.has(t.i)) c.pinned.delete(t.i); else c.pinned.add(t.i);
    T.aplicarTejido(c, T.TEJIDOS[S.capas[t.capa].tejido]); pintarAlfileres(); despertar(); CPS.toast(c.pinned.has(t.i) ? 'Alfiler puesto' : 'Alfiler quitado', 1200); return;
  }
  const dir = camera.getWorldDirection(new THREE.Vector3()); plano.setFromNormalAndCoplanarPoint(dir, t.p);
  drag = {i: t.i, capa: t.capa, t: [c.pos[t.i * 3], c.pos[t.i * 3 + 1], c.pos[t.i * 3 + 2]], id: e.pointerId};
  renderer.domElement.setPointerCapture(e.pointerId); renderer.domElement.style.cursor = 'grabbing'; despertar();
}, true);
view.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) { if (renderer && !drag && e.target === renderer.domElement && e.buttons === 0) renderer.domElement.style.cursor = tocar(e) ? 'grab' : ''; return; }
  rayo(e); if (ray.ray.intersectPlane(plano, tmp)) drag.t = [tmp.x, Math.max(.01, tmp.y), tmp.z];
}, true);
const soltar = e => { if (drag && e.pointerId === drag.id) { drag = null; renderer.domElement.style.cursor = ''; } };
view.addEventListener('pointerup', soltar, true); view.addEventListener('pointercancel', soltar, true);

/* ---------------- patrón plano (SVG) ---------------- */
const svg = $('#svg');
let lay = null, actual = null, MIR = null;
function contorno(p, paso = 1) { const out = []; p.pts.forEach((_, k) => { const n = Math.max(2, Math.ceil(tramoLen(p, k) / paso)); for (let j = 0; j < n; j++) out.push(tramoPunto(p, k, j / n)); }); return out; }
function tramoPts(p, k, paso = 1) { const n = Math.max(2, Math.ceil(tramoLen(p, k) / paso)), o = []; for (let j = 0; j <= n; j++) o.push(tramoPunto(p, k, j / n)); return o; }
function colocarPiezas(g, ancho, sep = 6) {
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
function marcoMirror(g) {
  return g.pieces.map(p => {
    const n = p.pts.length, xs = p.pts.map(q => q[0]), c0 = (Math.min(...xs) + Math.max(...xs)) / 2;
    const mp = p.pts.map(q => p.pts.findIndex(r => Math.abs((r[0] - c0) + (q[0] - c0)) < .05 && Math.abs(r[1] - q[1]) < .05));
    const ms = p.pts.map((_, k) => { const a = mp[(k + 1) % n], b = mp[k]; if (a < 0 || b < 0) return -1; return (a + 1) % n === b ? a : -1; });
    return {mp, ms};
  });
}
function pintarPatron() {
  const c = L(), g = actual = patron(c), lib = !!c.libre;
  MIR = marcoMirror(lib ? g : PRENDAS[c.prenda].build(c.P, medidasDe(S.talla, man.medidas)));
  const ancho = Math.max(120, ...g.pieces.map(p => { const xs = contorno(p, 3).map(v => v[0]); return Math.max(...xs) - Math.min(...xs); }));
  lay = colocarPiezas(g, ancho);
  let W = 10, H = 10; g.pieces.forEach((p, i) => { contorno(p, 3).forEach(q => { const [x, y] = XY(lay[i], q); W = Math.max(W, x); H = Math.max(H, y); }); });
  const m = 6; svg.setAttribute('viewBox', `${-m} ${-m} ${W + 2 * m} ${H + 2 * m}`);
  let s = '';
  g.pieces.forEach((p, i) => {
    const o = lay[i], q = contorno(p, 1).map(v => XY(o, v));
    s += `<path class="pz${lib && i === S.sel ? ' sel' : ''}" data-pz="${i}" d="M${q.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L')}Z"/>`;
    const xs = q.map(v => v[0]), ys = q.map(v => v[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    s += `<path class="gr" d="M${cx + 9} ${cy - 9}V${cy + 9}M${cx + 7.6} ${cy - 7.2}L${cx + 9} ${cy - 9}L${cx + 10.4} ${cy - 7.2}M${cx + 7.6} ${cy + 7.2}L${cx + 9} ${cy + 9}L${cx + 10.4} ${cy + 7.2}"/>`;
    s += `<text class="nm" x="${cx - 2}" y="${cy}">${esc(p.name)}</text><text class="sub" x="${cx - 2}" y="${cy + 3}">Talla ${S.talla} · corta 1</text>`;
  });
  (g.pretina || []).forEach(([pi, k]) => { if (!g.pieces[pi] || !g.pieces[pi].pts[k]) return; const q = tramoPts(g.pieces[pi], k, 1).map(v => XY(lay[pi], v)); s += `<path class="pret" d="M${q.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L')}"/>`; });
  (g.seams || []).forEach((sm, si) => {
    const col = SEAMCOL[si % SEAMCOL.length];
    [sm.a, sm.b].forEach(([pi, k]) => {
      if (!g.pieces[pi] || !g.pieces[pi].pts[k]) return;
      const q = tramoPts(g.pieces[pi], k, 1).map(v => XY(lay[pi], v)); s += `<path class="sm" stroke="${col}" d="M${q.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L')}"/>`;
      const mid = XY(lay[pi], tramoPunto(g.pieces[pi], k, .5)); s += `<g class="nbb" data-cs="${si}"><circle cx="${mid[0]}" cy="${mid[1]}" r="1.7" fill="${col}"/><text class="nb" x="${mid[0]}" y="${mid[1] + .75}">${si + 1}</text></g>`;
    });
  });
  if (lib) g.pieces.forEach((p, i) => p.pts.forEach((_, k) => { const q = tramoPts(p, k, 1).map(v => XY(lay[i], v)); const on = coserA && coserA[0] === i && coserA[1] === k; s += `<path class="sg${on ? ' on' : ''}" data-p="${i}" data-sk="${k}" d="M${q.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L')}"/>`; }));
  if (editable(c)) g.pieces.forEach((p, i) => {
    p.seg.forEach((sg, k) => { if (sg && sg.c) { const A = XY(lay[i], p.pts[k]), B = XY(lay[i], p.pts[(k + 1) % p.pts.length]), C = XY(lay[i], sg.c);
      s += `<path class="hl" d="M${A[0]} ${A[1]}L${C[0]} ${C[1]}L${B[0]} ${B[1]}"/><circle class="hc" data-p="${i}" data-c="${k}" cx="${C[0]}" cy="${C[1]}" r="1.15"><title>Curva de ${esc(p.name)}</title></circle>`; } });
    p.pts.forEach((q, k) => { const P = XY(lay[i], q); s += `<circle class="h" data-p="${i}" data-k="${k}" cx="${P[0]}" cy="${P[1]}" r="1.3"><title>Punto de ${esc(p.name)}</title></circle>`; });
  });
  svg.innerHTML = s;
  $('#legend').innerHTML = (g.seams || []).map((sm, si) => {
    const pa = g.pieces[sm.a[0]], pb = g.pieces[sm.b[0]]; if (!pa || !pb) return '';
    const la = tramoLen(pa, sm.a[1]), lb = tramoLen(pb, sm.b[1]), d = Math.abs(la - lb);
    const quien = sm.a[0] === sm.b[0] ? esc(pa.name) + ', se cierra sobre sí misma' : esc(pa.name) + ' con ' + esc(pb.name.toLowerCase());
    return `<li><b style="background:${SEAMCOL[si % SEAMCOL.length]}">${si + 1}</b><span>${quien} · ${nf(la)} y ${nf(lb)} cm${d > .6 ? ` <span class="w">· difieren ${nf(d)} cm, la tela se fruncirá</span>` : ''}</span></li>`;
  }).join('') || '<li><span>Sin costuras todavía. En «Coser», pulsa un lado de una pieza y luego el lado con el que se une.</span></li>';
  $('#filaSim').hidden = !editable(c);
  $('#bDeshacer').hidden = lib; $('#bLibre').hidden = lib;
  $('#patNota').textContent = lib ? NOTA_MODO[S.modo] : editable(c) ? 'Arrastra los puntos azules para cambiar la forma y los dorados para curvar escotes y sisas. Al soltar, la prenda se cose otra vez.' : 'La falda de vuelo es un sector de corona circular. Su forma se ajusta con las medidas de la izquierda. Para cambiarla a mano, pulsa «Editar libremente».';
  pintarLibreBar();
}
const NOTA_MODO = {
  mover: 'Arrastra los puntos azules y dorados. Doble clic en un lado lo cambia de recto a curvo. Pulsa una pieza para elegirla.',
  punto: 'Pulsa sobre un lado de una pieza para añadir un punto ahí.',
  quitar: 'Pulsa un punto para quitarlo o el número de una costura para descoserla.',
  coser: 'Pulsa un lado de una pieza y después el lado con el que se cose. Quedan con el mismo número.',
  cintura: 'Pulsa los lados que van ajustados al cuerpo, como la cinturilla de una falda o de un pantalón.'
};

/* tiradores y edición libre del patrón */
let pd = null, coserA = null;
function svgPt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
function aPatron(q, pi) { return [q.x - lay[pi].dx, -(q.y - lay[pi].dy)]; }
svg.addEventListener('pointerdown', e => {
  const t = e.target, c = L(), lib = !!c.libre, q = svgPt(e);
  const cs = t.closest && t.closest('[data-cs]');
  if (lib && S.modo === 'quitar' && cs) { c.libre.seams.splice(+cs.dataset.cs, 1); cambioPatron(); return; }
  if (t.classList.contains('h') || t.classList.contains('hc')) {
    const pi = +t.dataset.p;
    if (lib && S.modo === 'quitar' && t.classList.contains('h')) { quitarPunto(pi, +t.dataset.k); return; }
    if (lib && S.modo !== 'mover') return;
    e.preventDefault(); svg.setPointerCapture(e.pointerId);
    if (lib) { S.sel = pi; MIR = marcoMirror(c.libre); }
    pd = {pi, k: t.dataset.k !== undefined ? +t.dataset.k : null, ck: t.dataset.c !== undefined ? +t.dataset.c : null, x: q.x, y: q.y, id: e.pointerId, mov: false};
    return;
  }
  if (lib && t.classList.contains('sg')) {
    const pi = +t.dataset.p, k = +t.dataset.sk;
    if (S.modo === 'punto') { anadirPunto(pi, k, aPatron(q, pi)); return; }
    if (S.modo === 'coser') { coser(pi, k); return; }
    if (S.modo === 'cintura') { const P = c.libre.pretina || (c.libre.pretina = []), j = P.findIndex(x => x[0] === pi && x[1] === k); if (j >= 0) P.splice(j, 1); else P.push([pi, k]); cambioPatron(); return; }
  }
  if (lib && t.dataset.pz !== undefined) { S.sel = +t.dataset.pz; pintarPatron(); }
});
svg.addEventListener('dblclick', e => {
  const t = e.target, c = L(); if (!c.libre || S.modo !== 'mover' || !t.classList.contains('sg')) return;
  const p = c.libre.pieces[+t.dataset.p], k = +t.dataset.sk, A = p.pts[k], B = p.pts[(k + 1) % p.pts.length];
  if (p.seg[k]) p.seg[k] = null; else { const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; p.seg[k] = {c: [mx + dy / l * 3, my - dx / l * 3]}; }
  cambioPatron();
});
svg.addEventListener('pointermove', e => {
  if (!pd || e.pointerId !== pd.id) return;
  const q = svgPt(e), dx = q.x - pd.x, dy = -(q.y - pd.y); pd.x = q.x; pd.y = q.y; if (!dx && !dy) return; pd.mov = true;
  const c = L();
  if (c.libre) {
    const p = c.libre.pieces[pd.pi], M = MIR[pd.pi];
    if (pd.k !== null) {
      p.pts[pd.k][0] += dx; p.pts[pd.k][1] += dy; const m = M.mp[pd.k];
      if (S.simetria && m >= 0 && m !== pd.k) { p.pts[m][0] -= dx; p.pts[m][1] += dy; }
    } else {
      const sg = p.seg[pd.ck]; sg.c = [sg.c[0] + dx, sg.c[1] + dy]; const m = M.ms[pd.ck];
      if (S.simetria && m >= 0 && m !== pd.ck && p.seg[m] && p.seg[m].c) p.seg[m].c = [p.seg[m].c[0] - dx, p.seg[m].c[1] + dy];
    }
    pintarPatron(); return;
  }
  const ed = c.edits[pd.pi] || (c.edits[pd.pi] = {p: {}, c: {}});
  const add = (o, k, a, b) => { const v = o[k] || [0, 0]; o[k] = [v[0] + a, v[1] + b]; };
  if (pd.k !== null) {
    add(ed.p, pd.k, dx, dy);
    const m = MIR[pd.pi].mp[pd.k]; if (S.simetria && m >= 0 && m !== pd.k) add(ed.p, m, -dx, dy);
  } else {
    const m = S.simetria ? MIR[pd.pi].ms[pd.ck] : -1;
    if (m === pd.ck) add(ed.c, pd.ck, 0, dy); else { add(ed.c, pd.ck, dx, dy); if (m >= 0) add(ed.c, m, -dx, dy); }
  }
  pintarPatron();
});
const finPd = e => { if (pd && e.pointerId === pd.id) { const mov = pd.mov; pd = null; if (mov) cambioPatron(); } };
svg.addEventListener('pointerup', finPd); svg.addEventListener('pointercancel', finPd);

// operaciones de «Crear mi prenda»
function renumerar(fn) {   // fn(pi, k) → nuevo índice de tramo, o -1 si desaparece
  const lib = L().libre;
  lib.seams = lib.seams.filter(s => { const a = fn(s.a[0], s.a[1]), b = fn(s.b[0], s.b[1]); if (a < 0 || b < 0) return false; s.a = [s.a[0], a]; s.b = [s.b[0], b]; return true; });
  lib.pretina = (lib.pretina || []).flatMap(([pi, k]) => { const r = fn(pi, k, true); return (Array.isArray(r) ? r : [r]).filter(x => x >= 0).map(x => [pi, x]); });
}
function anadirPunto(pi, k, q) {
  const p = L().libre.pieces[pi], n = p.pts.length, A = p.pts[k], B = p.pts[(k + 1) % n], sg = p.seg[k];
  // parámetro más cercano al clic
  let bt = .5, bd = 1e9; for (let i = 1; i < 40; i++) { const t = i / 40, r = tramoPunto(p, k, t), d = Math.hypot(r[0] - q[0], r[1] - q[1]); if (d < bd) { bd = d; bt = t; } }
  let M, s1 = null, s2 = null;
  if (sg && sg.c) { const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], Q0 = lerp(A, sg.c, bt), Q1 = lerp(sg.c, B, bt); M = lerp(Q0, Q1, bt); s1 = {c: Q0}; s2 = {c: Q1}; }
  else M = [A[0] + (B[0] - A[0]) * bt, A[1] + (B[1] - A[1]) * bt];
  p.pts.splice(k + 1, 0, M); p.seg.splice(k, 1, s1, s2);
  renumerar((qi, j, pret) => qi !== pi ? j : j < k ? j : j === k ? (pret ? [k, k + 1] : -1) : j + 1);
  cambioPatron();
}
function quitarPunto(pi, k) {
  const p = L().libre.pieces[pi], n = p.pts.length; if (n <= 3) { CPS.toast('Una pieza necesita al menos tres puntos.'); return; }
  const prev = (k - 1 + n) % n;
  p.seg[prev] = null; p.pts.splice(k, 1); p.seg.splice(k, 1);
  renumerar((qi, j) => qi !== pi ? j : (j === k || j === prev) ? -1 : j < k ? j : j - 1);
  cambioPatron();
}
function coser(pi, k) {
  const lib = L().libre;
  if (!coserA) { coserA = [pi, k]; pintarPatron(); CPS.toast('Ahora pulsa el lado con el que se cose', 1600); return; }
  const a = coserA; coserA = null;
  if (a[0] === pi && a[1] === k) { pintarPatron(); return; }
  lib.seams = lib.seams.filter(s => !([s.a, s.b].some(x => (x[0] === a[0] && x[1] === a[1]) || (x[0] === pi && x[1] === k))));
  lib.seams.push({a, b: [pi, k]}); cambioPatron();
}
function nuevaPieza() {
  const lib = L().libre, n = lib.pieces.length + 1;
  lib.pieces.push({name: 'Pieza ' + n, pts: [[-20, 0], [20, 0], [20, -40], [-20, -40]], seg: [null, null, null, null], sitio: 'delante_cintura'});
  S.sel = lib.pieces.length - 1; cambioPatron();
}
function espejoPieza() {
  const lib = L().libre, p = lib.pieces[S.sel]; if (!p) return;
  const q = clon(p); q.pts = q.pts.map(v => [-v[0], v[1]]); q.seg = q.seg.map(s => s && s.c ? {c: [-s.c[0], s.c[1]]} : s);
  q.name = p.name + ' (simétrica)'; q.sitio = ESPEJO_SITIO[p.sitio] || p.sitio; if (q.place && !q.sitio) q.place = {...q.place, lado: q.place.lado ? -q.place.lado : q.place.lado, ang: q.place.type === 'tronco' ? q.place.ang + Math.PI : q.place.ang};
  lib.pieces.push(q); S.sel = lib.pieces.length - 1; cambioPatron();
}
function borrarPieza() {
  const lib = L().libre; if (lib.pieces.length <= 1) { CPS.toast('La prenda necesita al menos una pieza.'); return; }
  const pi = S.sel; lib.pieces.splice(pi, 1);
  lib.seams = lib.seams.filter(s => s.a[0] !== pi && s.b[0] !== pi).map(s => ({...s, a: [s.a[0] > pi ? s.a[0] - 1 : s.a[0], s.a[1]], b: [s.b[0] > pi ? s.b[0] - 1 : s.b[0], s.b[1]]}));
  lib.pretina = (lib.pretina || []).filter(x => x[0] !== pi).map(x => [x[0] > pi ? x[0] - 1 : x[0], x[1]]);
  S.sel = Math.max(0, pi - 1); cambioPatron();
}
// convierte una prenda de plantilla en una prenda libre, con los cambios ya hechos
function aLibre() {
  const c = L(), g = patron(c), out = {pieces: [], seams: [], pretina: []}, mapa = [];
  g.pieces.forEach((p, pi) => {
    const pts = [], seg = [], m = [];
    p.pts.forEach((q, k) => {
      const s = p.seg[k];
      if (s && s.arc) {   // un arco se convierte en cuatro curvas
        const [r, a0, a1] = s.arc, idx = []; for (let j = 0; j < 4; j++) {
          const t0 = a0 + (a1 - a0) * j / 4, t1 = a0 + (a1 - a0) * (j + 1) / 4, tm = (t0 + t1) / 2, R = r / Math.cos((t1 - t0) / 2 * Math.PI / 180), rad = Math.PI / 180;
          pts.push([r * Math.cos(t0 * rad), r * Math.sin(t0 * rad)]); seg.push({c: [R * Math.cos(tm * rad), R * Math.sin(tm * rad)]}); idx.push(seg.length - 1);
        } m.push(idx);
      } else { pts.push(q.slice()); seg.push(s ? clon(s) : null); m.push([seg.length - 1]); }
    });
    mapa.push(m); out.pieces.push({name: p.name, pts, seg, place: p.place, sitio: null});
  });
  g.seams.forEach(s => { const A = mapa[s.a[0]][s.a[1]], B = mapa[s.b[0]][s.b[1]]; if (A.length === 1 && B.length === 1) out.seams.push({a: [s.a[0], A[0]], b: [s.b[0], B[0]], ...(s.rev !== undefined ? {rev: s.rev} : {})}); });
  (g.pretina || []).forEach(([pi, k]) => mapa[pi][k].forEach(j => out.pretina.push([pi, j])));
  c.libre = out; c.edits = {}; S.sel = 0; S.modo = 'mover';
  CPS.toast('Ahora puedes añadir piezas, puntos y costuras'); pintarPrendas(); pintarCapas(); pintarPatron();
}
function pintarLibreBar() {
  const c = L(), el = $('#libreBar'); if (!c.libre) { el.innerHTML = ''; return; }
  const p = c.libre.pieces[S.sel] || c.libre.pieces[0]; if (!c.libre.pieces[S.sel]) S.sel = 0;
  const modos = [['mover', 'Mover'], ['punto', 'Añadir punto'], ['quitar', 'Quitar'], ['coser', 'Coser'], ['cintura', 'Ajustar']];
  el.innerHTML = `<div class="lb"><div class="seg" role="group" aria-label="Herramienta del patrón">${modos.map(([k, t]) => `<button data-m="${k}" aria-pressed="${S.modo === k}">${t}</button>`).join('')}</div>
<div class="row"><button class="b" id="lbNueva">+ Pieza</button><button class="b" id="lbEsp">Simétrica</button><button class="b" id="lbDel">Borrar pieza</button></div>
<label for="lbNom">Nombre de la pieza elegida</label><input type="text" id="lbNom" maxlength="40" value="${esc(p.name)}">
<label for="lbSit">Dónde empieza en el maniquí</label><select id="lbSit">${p.sitio ? '' : '<option value="">Como en la plantilla</option>'}${Object.entries(SITIOS).map(([k, [t]]) => `<option value="${k}"${p.sitio === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { S.modo = b.dataset.m; coserA = null; pintarPatron(); });
  $('#lbNueva').onclick = nuevaPieza; $('#lbEsp').onclick = espejoPieza; $('#lbDel').onclick = borrarPieza;
  $('#lbNom').onchange = e => { p.name = e.target.value.trim() || p.name; pintarPatron(); };
  $('#lbSit').onchange = e => { p.sitio = e.target.value || null; cambioPatron(); };
}
function cambioPatron() { pintarPatron(); rehacerLuego(S.activa, 120); }

/* ---------------- panel izquierdo ---------------- */
function pintarCapas() {
  $('#capas').innerHTML = S.capas.map((c, i) => `<li data-i="${i}" aria-current="${i === S.activa}"><span class="sw" style="background-image:url(${muestra(c.est, c)})"></span><span class="nm">${i + 1} · ${esc(nombreCapa(c))}<small>${esc(T.TEJIDOS[c.tejido].t)}${i === 0 && S.capas.length > 1 ? ' · pegada al cuerpo' : i === S.capas.length - 1 && i > 0 ? ' · encima de todo' : ''}</small></span>
<button data-a="sube" aria-label="Más adentro" title="Más adentro"${i === 0 ? ' disabled' : ''}>↑</button><button data-a="baja" aria-label="Más afuera" title="Más afuera"${i === S.capas.length - 1 ? ' disabled' : ''}>↓</button><button data-a="del" aria-label="Quitar ${esc(nombreCapa(c))}" title="Quitar"${S.capas.length < 2 ? ' disabled' : ''}>✕</button></li>`).join('');
  $$('#capas li').forEach(li => li.onclick = e => {
    const i = +li.dataset.i, a = e.target.closest('button') && e.target.closest('button').dataset.a;
    if (a === 'sube' || a === 'baja') { const j = a === 'sube' ? i - 1 : i + 1; [S.capas[i], S.capas[j]] = [S.capas[j], S.capas[i]]; S.activa = j; pintarTodo(); vestirDesde(Math.min(i, j)); return; }
    if (a === 'del') { S.capas.splice(i, 1); S.activa = Math.min(S.activa, S.capas.length - 1); pintarTodo(); vestirDesde(Math.min(i, S.capas.length - 1)); return; }
    if (i !== S.activa) { S.activa = i; S.modo = 'mover'; coserA = null; pintarTodo(); pintarPatron(); }
  });
  $('#bAddCapa').disabled = S.capas.length >= 4;
}
$('#bAddCapa').onclick = () => {
  const w = CPS.ventana('Añadir una prenda encima', `<div class="menuP">${[...Object.entries(PRENDAS).map(([k, p]) => [k, p.t, p.icon]), ['libre', 'Mi prenda', LIBRE_ICON]].map(([k, t, ic]) => `<button class="b" data-k="${k}" style="height:auto;padding:10px 4px;display:flex;flex-direction:column;align-items:center;gap:4px"><svg viewBox="0 0 32 32" width="30" height="30" fill="none" aria-hidden="true"><path d="${ic}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${esc(t)}</button>`).join('')}</div>`, false);
  w.body.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    w.close(); const usado = S.capas.some(c => c.prenda === 'pantalon' || c.prenda === 'falda' || c.prenda === 'vuelo');
    S.capas.push(capaNueva(b.dataset.k, S.capas.length)); S.activa = S.capas.length - 1; S.modo = 'mover'; void usado;
    pintarTodo(); pintarPatron(); vestirDesde(S.activa);
  });
};
function pintarPrendas() {
  const c = L(), opts = [...Object.entries(PRENDAS).map(([k, p]) => [k, p.t, p.icon]), ['libre', 'Mi prenda', LIBRE_ICON]];
  $('#prendas').innerHTML = opts.map(([k, t, ic]) => `<button data-k="${k}" aria-pressed="${c.libre ? k === 'libre' : k === c.prenda}"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="${ic}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${esc(t)}</button>`).join('');
  $$('#prendas button').forEach(b => b.onclick = () => {
    const k = b.dataset.k, c = L(); if ((c.libre && k === 'libre') || (!c.libre && k === c.prenda)) return;
    const hacer = () => { const n = capaNueva(k, S.activa); Object.assign(c, {prenda: n.prenda, P: n.P, edits: {}, libre: n.libre}); S.modo = 'mover'; S.sel = 0; pintarTodo(); pintarPatron(); vestirDesde(S.activa); };
    if (!c.libre) return hacer();
    const w = CPS.ventana('Cambiar de prenda', '<p style="margin:0">Se perderán las piezas que has hecho en «Mi prenda». Si quieres conservarlas, añade la otra prenda encima o guarda antes.</p>', true, true);
    const si = document.createElement('button'); si.className = 'cps-btn pri'; si.textContent = 'Cambiar';
    const no = document.createElement('button'); no.className = 'cps-btn'; no.textContent = 'Cancelar';
    w.pie.append(no, si); no.onclick = () => w.close(); si.onclick = () => { w.close(); hacer(); };
  });
}
function pintarParams() {
  const c = L(), pr = c.libre ? null : PRENDAS[c.prenda];
  $('#params').innerHTML = pr ? pr.params.map(([k, t, a, b, st]) => `<label class="sl"><span>${esc(t)}</span><output id="o_${k}">${nf(c.P[k])} ${k === 'plato' ? '%' : 'cm'}</output><input type="range" min="${a}" max="${b}" step="${st}" value="${c.P[k]}" data-k="${k}" aria-label="${esc(t)}"></label>`).join('')
    : '<p class="cps-note" style="margin:0">En «Mi prenda» las medidas se cambian moviendo los puntos del patrón. Cada cuadro de la cuadrícula mide 1 cm.</p>';
  $$('#params input').forEach(i => { i.oninput = () => { c.P[i.dataset.k] = +i.value; $('#o_' + i.dataset.k).textContent = nf(+i.value) + (i.dataset.k === 'plato' ? ' %' : ' cm'); pintarPatron(); rehacerLuego(S.activa); }; });
}
function pintarManiquis() {
  $('#maniquis').innerHTML = Object.entries(MANIQUIES).map(([k, m]) => `<button data-k="${k}" aria-pressed="${k === S.maniqui}">${esc(m.t)}</button>`).join('');
  $$('#maniquis button').forEach(b => b.onclick = async () => { if (b.dataset.k === S.maniqui) return; S.maniqui = b.dataset.k; pintarManiquis(); await cambiarCuerpo(); });
}
function pintarTallas() {
  $('#tallas').innerHTML = Object.keys(TALLAS).map(k => `<button data-k="${k}" aria-pressed="${k === S.talla}">${k}</button>`).join('');
  const t = medidasDe(S.talla, man.medidas); $('#medTalla').textContent = `Pecho ${t.pecho} · cintura ${t.cintura} · cadera ${t.cadera} cm`;
  $$('#tallas button').forEach(b => b.onclick = async () => { S.talla = b.dataset.k; pintarTallas(); await cambiarCuerpo(); });
}
async function cambiarCuerpo() {
  try { await crearManiqui(); } catch (e) { CPS.toast('No se ha podido cargar ese maniquí.', 4000); S.maniqui = 'basico'; pintarManiquis(); await crearManiqui(); }
  pintarTallas(); pintarPatron(); vestirDesde(0);
}
function pintarTejidos() {
  const c = L();
  $('#tejidos').innerHTML = Object.entries(T.TEJIDOS).map(([k, t]) => `<button data-k="${k}" aria-pressed="${k === c.tejido}">${esc(t.t)}<small>${esc(TEJD[k])} · ${t.gsm} g/m²</small></button>`).join('');
  $$('#tejidos button').forEach(b => b.onclick = () => {
    c.tejido = b.dataset.k; pintarTejidos(); pintarCapas(); refrescarMaterial(S.activa);
    const sm = SIM[S.activa];
    if (sm && S.activa === S.capas.length - 1 && viste === S.activa) { T.aplicarTejido(sm.c, T.TEJIDOS[c.tejido]); despertar(); }
    else vestirDesde(S.activa);
  });
}
function pintarEstampados() {
  const c = L();
  $('#estampados').innerHTML = ESTAMPADOS.map(k => `<button data-k="${k}" aria-pressed="${k === c.est}" title="${ESTN[k]}" aria-label="${ESTN[k]}" style="background-image:url(${muestra(k, c)})"></button>`).join('');
  $$('#estampados button').forEach(b => b.onclick = () => { c.est = b.dataset.k; pintarEstampados(); pintarCapas(); refrescarMaterial(S.activa); });
  $('#col1').value = c.col1; $('#col2').value = c.col2; $('#escala').value = c.escala;
}
function pintarCalidad() {
  $('#calidad').innerHTML = CALIDAD.map(([t], i) => `<button data-i="${i}" aria-pressed="${i === S.calidad}">${t}</button>`).join('');
  $$('#calidad button').forEach(b => b.onclick = () => { S.calidad = +b.dataset.i; pintarCalidad(); vestirDesde(0); });
}
['col1', 'col2'].forEach(k => $('#' + k).oninput = e => { L()[k] = e.target.value; refrescarMaterial(S.activa); clearTimeout(pintarEstampados.t); pintarEstampados.t = setTimeout(() => { pintarEstampados(); pintarCapas(); }, 250); });
$('#escala').oninput = e => { const c = L(); c.escala = +e.target.value; const sm = SIM[S.activa]; if (sm) { const uv = sm.malla.geometry.attributes.uv; for (let i = 0; i < uv.array.length; i++) uv.array[i] = sm.c.uv[i] * 100 / c.escala; uv.needsUpdate = true; } };
$('#sim').onchange = e => { S.simetria = e.target.checked; };
$('#bDeshacer').onclick = () => { L().edits = {}; pintarPatron(); vestirDesde(S.activa); CPS.toast('Patrón original recuperado'); };
$('#bLibre').onclick = aLibre;
let rT = 0; function rehacerLuego(i, ms) { clearTimeout(rT); rT = setTimeout(() => vestirDesde(i), ms ?? 350); }

/* botones de la vista */
$('#bCoser').onclick = () => vestirDesde(0);
$('#bPlay').onclick = () => { corriendo = !corriendo; const sm = SIM[viste]; if (corriendo && sm && sm.fase === 'reposo') { sm.fase = 'vive'; sm.quieto = 0; } botonPlay(); chip(corriendo ? 'La tela se mueve' : 'En pausa', !corriendo); };
$('#bPins').onclick = () => { const i = S.capas.length - 1, sm = SIM[i]; if (!sm) return; sm.c.pinned.clear(); T.aplicarTejido(sm.c, T.TEJIDOS[S.capas[i].tejido]); pintarAlfileres(); despertar(); };
function vista(v) { const d = 3.4, a = {f: 0, l: Math.PI / 2, b: Math.PI}[v]; camera.position.set(Math.sin(a) * d, 1.25, Math.cos(a) * d); controls.target.set(0, 1.0, 0); controls.update(); }
$$('#vistas [data-v]').forEach(b => b.onclick = () => vista(b.dataset.v));

/* ---------------- exportar ---------------- */
function offsetPoly(q, d) {
  let A = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; A += a[0] * b[1] - b[0] * a[1]; }
  const sg = A > 0 ? 1 : -1, n = q.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = q[(i - 1 + n) % n], p1 = q[i], p2 = q[(i + 1) % n];
    const n1 = norm2([p1[1] - p0[1], -(p1[0] - p0[0])]), n2 = norm2([p2[1] - p1[1], -(p2[0] - p1[0])]);
    const m = norm2([n1[0] + n2[0], n1[1] + n2[1]]); const cs = Math.max(.35, m[0] * n2[0] + m[1] * n2[1]);
    out.push([p1[0] + m[0] * d / cs * sg, p1[1] + m[1] * d / cs * sg]);
  }
  return out;
}
const norm2 = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
function dibujoPatron() {
  const g = patron(), mg = $('#margen').checked ? 1 : 0;
  const anchoMax = Math.max(...g.pieces.map(p => { const xs = contorno(p, 2).map(v => v[0]); return Math.max(...xs) - Math.min(...xs); }));
  const Lp = colocarPiezas(g, Math.max(36, anchoMax + 2), 4 + 2 * mg).map(o => ({...o, dx: o.dx + mg + 1, dy: o.dy + mg + 1}));
  const piezas = g.pieces.map((p, i) => {
    const raw = contorno(p, .5), q = raw.map(v => XY(Lp[i], v)), out = mg ? offsetPoly(raw, mg).map(v => XY(Lp[i], v)) : null;
    const xs = q.map(v => v[0]), ys = q.map(v => v[1]); return {p, q, out, cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2};
  });
  const marcas = [];
  (g.seams || []).forEach((sm, si) => [sm.a, sm.b].forEach(([pi, k]) => { if (!g.pieces[pi] || !g.pieces[pi].pts[k]) return; const m = XY(Lp[pi], tramoPunto(g.pieces[pi], k, .5)); marcas.push({x: m[0], y: m[1], n: si + 1}); }));
  let W = 0, H = 0; piezas.forEach(o => (o.out || o.q).forEach(v => { W = Math.max(W, v[0]); H = Math.max(H, v[1]); }));
  return {piezas, marcas, W: Math.max(W + mg + 2, 8), H: H + mg + 9, mg, cy: H + mg + 2.5};
}
function patronSVG() {
  const D = dibujoPatron(), pl = q => 'M' + q.map(v => v[0].toFixed(2) + ' ' + v[1].toFixed(2)).join('L') + 'Z';
  let s = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${D.W.toFixed(1)}cm" height="${D.H.toFixed(1)}cm" viewBox="0 0 ${D.W.toFixed(2)} ${D.H.toFixed(2)}">\n<title>Patrón ${esc(nombreCapa(L()))} · talla ${S.talla} · escala 1:1 · CreaPlástica Studio</title>\n<g fill="none" stroke="#000" stroke-width=".05">\n`;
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
  const D = dibujoPatron(), doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', compress: true}), titulo = nombreCapa(L());
  const M = 10, PW = 190, PH = 277, W = D.W * 10, H = D.H * 10, nx = Math.ceil(W / PW), ny = Math.ceil(H / PH);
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
    doc.setLineDashPattern([], 0); doc.setLineWidth(.2); doc.setDrawColor(120);
    [[M, M], [M + PW, M], [M, M + PH], [M + PW, M + PH]].forEach(([x, y]) => { doc.line(x - 4, y, x + 4, y); doc.line(x, y - 4, x, y + 4); });
    doc.setFontSize(8); doc.setTextColor(90); doc.text(`${titulo} · talla ${S.talla} · hoja ${hi + 1} de ${hojas.length} · fila ${r + 1}, columna ${cc + 1} · imprimir al 100 %`, 105, 293, {align: 'center'}); doc.setTextColor(0);
  });
  return doc.output('blob');
}
$('#bPDF').onclick = async () => { try { CPS.toast('Preparando el PDF'); CPS.descargar(await patronPDF(), CPS.limpio(nombreBase()) + '-patron-A4.pdf'); } catch (e) { CPS.toast(e.message, 4000); } };
function nombreBase() { return S.proyecto ? S.proyecto.nombre : S.capas.map(nombreCapa).join(' y ') + ' ' + S.talla; }

function grupoExport() {
  const g = new THREE.Group();
  SIM.forEach((sm, i) => { if (!sm) return; const geo = sm.malla.geometry.clone(); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, sm.malla.material); m.name = nombreCapa(S.capas[i]); g.add(m); });
  if (manMesh) { const mm = manMesh.clone(true); mm.name = 'Maniquí'; g.add(mm); }
  return g;
}
function glb() { return new Promise((ok, ko) => { if (!SIM.some(Boolean)) return ko(new Error('Aún no hay prenda.')); new GLTFExporter().parse(grupoExport(), r => ok(new Blob([r], {type: 'model/gltf-binary'})), ko, {binary: true}); }); }
$('#bGLB').onclick = async () => { try { CPS.descargar(await glb(), CPS.limpio(nombreBase()) + '.glb'); } catch (e) { CPS.toast(e.message, 4000); } };
function mini() { renderer.render(scene, camera); return CPS.miniDe(renderer.domElement, 360); }
function medidas() { const b = new THREE.Box3(); SIM.forEach(sm => sm && b.expandByObject(sm.malla)); const s = b.getSize(new THREE.Vector3()); return [s.x * 100, s.z * 100, s.y * 100]; }
function fuente() {
  return new Blob([JSON.stringify({v: 2, maniqui: S.maniqui, talla: S.talla, calidad: S.calidad, capas: S.capas,
    pos: SIM.map(sm => sm ? Array.from(sm.c.pos, v => Math.round(v * 1e4) / 1e4) : null), pins: SIM.map(sm => sm ? [...sm.c.pinned] : [])})], {type: 'application/json'});
}
async function guardar(preguntar) {
  if (!SIM.some(Boolean)) return null;
  let nombre = S.proyecto && S.proyecto.nombre;
  if (!nombre || preguntar) { nombre = await CPS.preguntar('Guardar en mi biblioteca', 'Nombre de la prenda o del conjunto', nombre || S.capas.map(nombreCapa).join(' y ')); if (!nombre) return null; }
  try {
    const id = await CPS.guardar({id: S.proyecto && S.proyecto.id, nombre, herramienta: 'moda', datos: await glb(), fuente: fuente(), fuenteTipo: 'moda', mini: mini(), medidas: medidas(), unidades: 'cm', asignatura: 'Diseño'});
    S.proyecto = {id, nombre}; CPS.estado(nombre + ' · guardado'); CPS.toast('Guardado en tu biblioteca'); return id;
  } catch (e) { CPS.toast('No se ha podido guardar. ' + e.message, 4000); return null; }
}
async function abrir(p) {
  if (p.herramienta !== 'moda' || p.fuenteTipo !== 'moda' || !p.fuente) { CPS.toast('Moda 3D solo abre prendas hechas con Moda 3D. Ese trabajo se abre en su herramienta.', 4500); return; }
  try {
    const d = JSON.parse(await p.fuente.text());
    let capas, pos, pins;
    if (d.v === 1) {   // trabajos de la primera versión: una sola prenda
      capas = [{prenda: d.prenda, P: {...defP(d.prenda), ...d.P}, edits: d.edits || {}, tejido: d.tejido, est: d.est || 'liso', col1: d.col1, col2: d.col2, escala: d.escala || 12, libre: null}];
      pos = [d.pos]; pins = [d.pins || []];
    } else { capas = d.capas; pos = d.pos || []; pins = d.pins || []; }
    capas = capas.filter(c => c.libre || PRENDAS[c.prenda]).map(c => ({...c, tejido: T.TEJIDOS[c.tejido] ? c.tejido : 'algodon'}));
    if (!capas.length) throw new Error('vacío');
    Object.assign(S, {maniqui: MANIQUIES[d.maniqui] ? d.maniqui : 'basico', talla: TALLAS[d.talla] ? d.talla : 'M', calidad: d.calidad ?? 1, capas, activa: 0, modo: 'mover', sel: 0});
    await crearManiqui(); pintarTodo(); pintarPatron();
    vestirDesde(0, pos.map(a => a ? new Float32Array(a) : null));
    SIM.forEach((sm, i) => { if (sm && pins[i] && pins[i].length) { pins[i].forEach(j => j < sm.c.N && sm.c.pinned.add(j)); if (i === S.capas.length - 1) T.aplicarTejido(sm.c, T.TEJIDOS[S.capas[i].tejido]); } });
    pintarAlfileres();
    S.proyecto = {id: p.id, nombre: p.nombre}; CPS.estado(p.nombre);
  } catch (e) { console.error(e); CPS.toast('No se ha podido abrir esa prenda.', 4000); }
}

/* ---------------- barra, lecciones y atajos ---------------- */
document.getElementById('top').appendChild(CPS.barra('moda', {
  estado: 'Sin guardar', guardar: () => guardar(false),
  vr: async () => { const id = await guardar(false); if (id) CPS.enviarVR(id); },
  entregar: () => CPS.entregar({herramienta: 'moda', actividad: S.proyecto ? S.proyecto.nombre : 'Diseño de una prenda', detalle: S.capas.map(c => nombreCapa(c) + ' de ' + T.TEJIDOS[c.tejido].t.toLowerCase()).join(', ') + ' · talla ' + S.talla, mini: mini(),
    opciones: [{v: 'img', t: 'Captura de la vista', ext: 'png', get: () => new Promise(r => { renderer.render(scene, camera); renderer.domElement.toBlob(r, 'image/png'); })},
      {v: 'svg', t: 'Patrón a escala 1:1 (SVG)', ext: 'svg', get: async () => new Blob([patronSVG()], {type: 'image/svg+xml'})},
      {v: 'glb', t: 'Prenda en 3D (GLB)', ext: 'glb', get: glb}]}),
  ayuda: () => CPS.ayuda('Atajos de Moda 3D', [['Arrastrar la tela', 'Mover la prenda de encima con la mano'], ['Mayús + clic', 'Poner o quitar un alfiler'], ['Arrastrar el fondo', 'Girar alrededor del maniquí'], ['Rueda', 'Acercar y alejar'], ['Espacio', 'Pausar o seguir'], ['R', 'Coser de nuevo y vestir'], ['F', 'Vista de frente'], ['Doble clic en un lado', 'En «Mi prenda», cambiarlo de recto a curvo']],
    'Cada pieza del patrón se coloca alrededor del maniquí y las costuras del mismo número se unen solas. Después la tela cae con su peso y su rigidez. Con varias prendas, se visten por orden y cada una cae sobre la anterior.'),
  onAbrir: abrir
}));
window.addEventListener('keydown', e => {
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable) || document.querySelector('.cps-ov')) return;
  if (e.code === 'Space') { e.preventDefault(); $('#bPlay').click(); }
  else if (e.key === 'r' || e.key === 'R') vestirDesde(0);
  else if (e.key === 'f' || e.key === 'F') vista('f');
  else if (e.key === 'Escape' && coserA) { coserA = null; pintarPatron(); }
});
const LEC = [
  {t: 'Tu primera camiseta', nivel: 'Inicial', pasos: ['Elige Camiseta y la talla M.', 'Pulsa Coser y vestir y observa cómo las costuras doradas unen las piezas.', 'Cuando la tela esté en reposo, gira alrededor del maniquí arrastrando el fondo.', 'Cambia el estampado y los dos colores.', 'Guarda la prenda en tu biblioteca con un nombre.']},
  {t: 'Tejidos y caída', nivel: 'Inicial', pasos: ['Con la camiseta puesta, prueba Seda, Vaquero y Cuero sin volver a coser.', 'Fíjate en el tamaño de los pliegues. Un tejido rígido hace pliegues anchos y uno fluido, pliegues finos.', 'Compara el peso en g/m² de cada tejido.', 'Escribe en tu cuaderno qué tejido elegirías para una camisa de verano y por qué.']},
  {t: 'Un conjunto completo', nivel: 'Medio', pasos: ['Empieza con un pantalón de vaquero.', 'Pulsa «Añadir otra prenda encima» y elige Camiseta.', 'Espera a que el pantalón quede quieto. Después la camiseta cae por encima.', 'Para meter la camiseta por dentro, súbela al primer lugar con la flecha.', 'Prueba el maniquí Realista y compara cómo cae la ropa.']},
  {t: 'Cambiar el patrón', nivel: 'Medio', pasos: ['Con Simetría activada, arrastra el punto dorado del escote delantero hacia abajo.', 'Suelta y mira cómo se cose de nuevo con el escote más profundo.', 'Mueve un punto azul del bajo para hacer la camiseta más ancha abajo.', 'Revisa la lista de costuras. Si dos lados que se unen no miden lo mismo, la tela se frunce.', 'Pulsa Patrón original para volver a empezar.']},
  {t: 'La falda de vuelo', nivel: 'Medio', pasos: ['Elige Falda de vuelo.', 'Pon el vuelo al 50 % y luego al 100 %. Es una fracción de círculo.', 'Observa que el hueco de la cintura cambia de radio para que la cintura siga midiendo lo mismo.', 'Pon un alfiler con Mayús + clic en el bajo y arrastra la tela para ver cómo se mueve.']},
  {t: 'Crear mi prenda', nivel: 'Avanzado', pasos: ['Elige «Mi prenda». Empieza con dos piezas cosidas por los lados, como una falda sencilla.', 'Con «Añadir punto», pon un punto en el bajo de cada pieza y llévalo hacia abajo con «Mover» para hacer una falda de picos.', 'Pulsa «+ Pieza» y elige en «Dónde empieza» un brazo. Será una manga.', 'Con «Coser», une cada lado con su pareja. Se numeran solos.', 'Con «Ajustar», marca los lados que van ceñidos al cuerpo.', 'Si una plantilla se acerca a lo que quieres, elígela y pulsa «Editar libremente».']},
  {t: 'Del patrón a la tela real', nivel: 'Avanzado', pasos: ['Deja activado el margen de costura de 1 cm.', 'Descarga el PDF en A4 e imprímelo al 100 %, sin ajustar a la página.', 'Mide el cuadrado de control con una regla. Debe medir 5 cm.', 'Une las hojas por las marcas de las esquinas y recorta por la línea continua.', 'Coloca el papel sobre la tela con la flecha paralela al orillo y une las costuras del mismo número.']}
];
$('#lec').onclick = () => CPS.lecciones('Lecciones de Moda 3D', 'moda', LEC);

function pintarTodo() { pintarCapas(); pintarPrendas(); pintarManiquis(); pintarTallas(); pintarParams(); pintarTejidos(); pintarEstampados(); pintarCalidad(); }
(async () => {
  pintarTodo(); await crearManiqui(); pintarPatron(); resize(); bucle(); vestirDesde(0);
  const ab = CPS.param('abrir'); if (ab) CPS.obtener(ab).then(p => { if (p) abrir(p); else CPS.toast('Ese trabajo no está en la biblioteca de este navegador.'); });
})();
window.CPM = {S, get SIM() { return SIM; }, get viste() { return viste; }, get c() { return SIM[viste] && SIM[viste].c; }, get fase() { const sm = SIM[viste]; return sm ? sm.fase : 'nada'; },
  avanzar: n => { for (let i = 0; i < n; i++) { if (!activo()) break; paso(); } }, vestirDesde, patronSVG, patronPDF, glb, guardar, aLibre};
