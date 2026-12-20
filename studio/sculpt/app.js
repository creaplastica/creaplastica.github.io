// CreaPlástica Studio · Sculpt 3D · Rubén López Fernández · CC BY-NC-SA 4.0
// Interfaz propia sobre el motor de SculptGL (© Stéphane Ginier, licencia MIT, ver LICENSE-SculptGL.txt)
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OBJExporter} from 'three/addons/exporters/OBJExporter.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const API = window.SculptGLApi, T = API.Enums.Tools;
const app = new window.SculptGL();
app.start();
if (!app._gl) { $('#nogl').style.display = 'block'; }
const gui = app.getGui(), sm = app.getSculptManager();
const G = {sculpt: gui._ctrlSculpting, topo: gui._ctrlTopology, rend: gui._ctrlRendering, states: gui._ctrlStates};
const state = {brush: 'arcilla', sym: 'x', proyecto: null, mat: 0};

/* ---------- pinceles ---------- */
const BR = [
  ['dibujar', 'Dibujar', 'D', T.BRUSH, t => { t._clay = false; t._accumulate = false; }],
  ['arcilla', 'Arcilla', 'A', T.BRUSH, t => { t._clay = true; t._accumulate = false; }],
  ['acumulada', 'Arcilla acumulada', 'B', T.BRUSH, t => { t._clay = true; t._accumulate = true; }],
  ['inflar', 'Inflar', 'I', T.INFLATE],
  ['suavizar', 'Suavizar', 'S', T.SMOOTH, t => { t._tangent = false; }],
  ['mover', 'Mover', 'M', T.MOVE],
  ['arrastrar', 'Arrastrar', 'G', T.DRAG],
  ['pellizcar', 'Pellizcar', 'P', T.PINCH],
  ['pliegue', 'Pliegue', 'R', T.CREASE],
  ['aplanar', 'Aplanar', 'L', T.FLATTEN],
  ['pulir', 'Pulir', 'O', T.SMOOTH, t => { t._tangent = true; }],
  ['retorcer', 'Retorcer', 'W', T.TWIST],
  ['escalar', 'Hinchar zona', 'H', T.LOCALSCALE],
  ['colocar', 'Colocar pieza', 'E', T.TRANSFORM],
  ['pintar', 'Pintar color', 'Q', T.PAINT],
  ['mascara', 'Máscara', 'K', T.MASKING]
];
$('#blist').innerHTML = BR.map(([k, n, key]) => `<button class="br" data-b="${k}" aria-pressed="false"><i></i><span>${n}</span><kbd>${key}</kbd></button>`).join('');
const tool = () => sm.getCurrentTool();
function setBrush(k) {
  const b = BR.find(x => x[0] === k); if (!b) return;
  state.brush = k;
  G.sculpt._ctrlSculpt.setValue(b[3]);
  const t = sm.getTool(b[3]); if (b[4]) b[4](t);
  $$('#blist .br').forEach(x => x.setAttribute('aria-pressed', x.dataset.b === k));
  $('#chip').textContent = 'Pincel ' + b[1] + (state.sym !== '0' ? ' · simetría ' + state.sym.toUpperCase() : '');
  $('#paintSec').hidden = k !== 'pintar';
  $('#pzGiz').setAttribute('aria-pressed', k === 'colocar'); $('#pzGiz').style.background = k === 'colocar' ? '#343A56' : ''; $('#pzGiz').style.color = k === 'colocar' ? '#fff' : '';
  if (k === 'colocar') $('#chip').textContent = 'Gizmo · flechas para mover, arcos para girar, cuadrados para escalar en un eje, aro naranja grueso (o teclas + y −) para escalar en los tres ejes';
  syncSliders();
}
function syncSliders() {
  const t = tool(); if (!t) return;
  if (t._radius !== undefined) { $('#rad').value = Math.round(t._radius); $('#radv').textContent = Math.round(t._radius); }
  if (t._intensity !== undefined) { $('#int').value = Math.round(t._intensity * 100); $('#intv').textContent = Math.round(t._intensity * 100); }
  $('#neg').setAttribute('aria-pressed', !!t._negative);
  $('#neg').disabled = t._negative === undefined;
}
$('#blist').onclick = e => { const b = e.target.closest('[data-b]'); if (b) setBrush(b.dataset.b); };
$('#rad').oninput = e => { const t = tool(); if (t && t._radius !== undefined) { t._radius = +e.target.value; $('#radv').textContent = e.target.value; sm.getSelection().setIsEditMode(true); app.renderSelectOverRtt(); } };
$('#int').oninput = e => { const t = tool(); if (t && t._intensity !== undefined) { t._intensity = e.target.value / 100; $('#intv').textContent = e.target.value; } };
$('#neg').onclick = () => { const t = tool(); if (t && t._negative !== undefined) { t._negative = !t._negative; syncSliders(); } };

/* ---------- simetría y presión ---------- */
function applySym() {
  sm._symmetry = state.sym !== '0';
  const n = {x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1]}[state.sym] || [1, 0, 0];
  app.getMeshes().forEach(m => { const v = m.getSymmetryNormal(); v[0] = n[0]; v[1] = n[1]; v[2] = n[2]; });
  $$('[data-sym]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sym === state.sym));
  setBrush(state.brush); app.render();
}
$$('[data-sym]').forEach(b => b.onclick = () => { state.sym = b.dataset.sym; applySym(); });
const PR = {rad: true, int: false};
function applyPr() { API.Tablet.radiusFactor = PR.rad ? 0.75 : 0; API.Tablet.intensityFactor = PR.int ? 0.75 : 0; $$('[data-pr]').forEach(b => b.setAttribute('aria-pressed', PR[b.dataset.pr])); }
$$('[data-pr]').forEach(b => b.onclick = () => { PR[b.dataset.pr] = !PR[b.dataset.pr]; applyPr(); });
applyPr();
$('#undo').onclick = () => { G.states.onUndo(); info(); };
$('#redo').onclick = () => { G.states.onRedo(); info(); };

/* ---------- malla ---------- */
function info() {
  const m = app.getMesh();
  $('#tris').textContent = m ? m.getNbTriangles().toLocaleString('es-ES') : '—';
  const mul = m && m._meshes ? m : null;
  $('#lvl').textContent = mul ? (mul._sel + 1) + ' de ' + mul._meshes.length : (m && m.isDynamic ? 'dinámico' : '1');
  const ms = $('#multi'); if (document.activeElement !== ms) { ms.max = mul ? mul._meshes.length : 1; ms.value = mul ? mul._sel + 1 : 1; } ms.disabled = !mul || mul._meshes.length < 2;
  $('#dyn').checked = !!(m && m.isDynamic); $('#dynRow').hidden = !$('#dyn').checked;
  $('#subd').disabled = !!(m && m.isDynamic); $('#rev').disabled = !!(m && m.isDynamic);
}
function silently(fn) { const c = window.confirm, a = window.alert; window.confirm = () => true; window.alert = () => {}; try { fn(); } finally { window.confirm = c; window.alert = a; } }
$('#subd').onclick = () => {
  const m = app.getMesh(); if (!m) return;
  if (m._meshes && m._sel !== m._meshes.length - 1) { G.topo.onResolutionChanged(m._meshes.length); applyLook(); info(); CPS.toast('Vuelto al nivel más alto de detalle.'); return; }
  const n = m.getNbTriangles() * 4;
  if (n > 1.2e6) { CPS.toast('Con más de un millón de triángulos el ordenador iría muy lento. Usa la topología dinámica para añadir detalle solo donde lo necesitas.', 4200); return; }
  if (n > 400000 && !confirm('La malla pasará a ' + n.toLocaleString('es-ES') + ' triángulos y puede ir lenta. ¿Seguir?')) return;
  { const a = app.getMesh(); heredar(a, () => silently(() => G.topo.subdivide())); } applyLook(); info();
};
$('#rev').onclick = () => { const m = app.getMesh(); if (!m) return; if (m._meshes && m._sel > 0) G.topo.onResolutionChanged(m._sel); else heredar(m, () => silently(() => G.topo.reverse())); applyLook(); info(); };
$('#multi').oninput = e => { const m = app.getMesh(); if (!m || !m._meshes) return; G.topo.onResolutionChanged(+e.target.value); applyLook(); info(); };
$('#multi').onchange = e => e.target.blur();
$('#dyn').onchange = () => { const a = app.getMesh(); heredar(a, () => silently(() => G.topo.dynamicToggleActivate())); applyLook(); applySym(); info(); };
$('#dynd').oninput = e => { API.MeshDynamic.SUBDIVISION_FACTOR = +e.target.value; API.MeshDynamic.DECIMATION_FACTOR = Math.max(0, 100 - +e.target.value); };
API.MeshDynamic.SUBDIVISION_FACTOR = 75; API.MeshDynamic.DECIMATION_FACTOR = 25;
$('#remesh').onclick = () => { const a = app.getMesh(); if (!a) return; heredar(a, () => silently(() => G.topo.remesh())); applyLook(); applySym(); info(); };

/* ---------- material y vista ---------- */
$('#mats').innerHTML = API.ShaderMatcap.matcaps.map((m, i) => `<button data-mat="${i}" aria-pressed="${i === 0}" aria-label="${m.name}" title="${m.name}" style="background-image:url(${m.path})"></button>`).join('');
function applyLook() { app.getMeshes().forEach(m => m.setMatcap(state.mat)); app.render(); }
$('#mats').onclick = e => { const b = e.target.closest('[data-mat]'); if (!b) return; state.mat = +b.dataset.mat; $$('#mats button').forEach(x => x.setAttribute('aria-pressed', x === b)); applyLook(); };
$('#wire').onchange = e => G.rend.onShowWireframe(e.target.checked);
$('#flat').onchange = e => G.rend.onFlatShading(e.target.checked);
$('#pcol').oninput = e => { const c = new THREE.Color(e.target.value).convertSRGBToLinear(); const t = sm.getTool(T.PAINT); t._color[0] = c.r; t._color[1] = c.g; t._color[2] = c.b; };
$('#mInv').onclick = () => { const t = sm.getTool(T.MASKING); if (t.invert) t.invert(); app.render(); };
$('#mClr').onclick = () => { const t = sm.getTool(T.MASKING); if (t.clear) t.clear(); app.render(); };
$$('[data-cam]').forEach(b => b.onclick = () => { const c = app.getCamera(), k = b.dataset.cam;
  if (k === 'front') c.resetViewFront(); else if (k === 'left') c.resetViewLeft(); else if (k === 'top') c.resetViewTop(); else { c.resetView(); if (app.getMeshes().length) app.resetCameraMeshes ? app.resetCameraMeshes(app.getMeshes()) : null; }
  app.render(); });

/* ---------- piezas (como subherramientas) ---------- */
let nPz = 0;
const nombre = m => m._cpNombre || (m._cpNombre = 'Pieza ' + (++nPz));
const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYEX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 4.4-1"/></svg>';
const BIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
let firma = '';
function piezas(forzar) {
  const L = app.getMeshes(), act = app.getMesh();
  const f = L.map(m => nombre(m) + (m.isVisible() ? 1 : 0) + (m === act ? '*' : '')).join('|');
  if (f === firma && !forzar) return; firma = f;
  $('#piezas').innerHTML = L.length ? L.map((m, i) => `<div class="pz${m === act ? ' on' : ''}" role="listitem"><button class="ey" data-ey="${i}" aria-pressed="${m.isVisible()}" aria-label="${m.isVisible() ? 'Ocultar' : 'Mostrar'} ${CPS.esc(nombre(m))}">${m.isVisible() ? EYE : EYEX}</button><button class="nm" data-sel="${i}" title="Doble clic para cambiar el nombre">${CPS.esc(nombre(m))}</button><button class="dl" data-del="${i}" aria-label="Borrar ${CPS.esc(nombre(m))}">${BIN}</button></div>`).join('') : '<p class="cps-note">No hay piezas. Añade una forma.</p>';
}
function heredar(antes, fn) { const n = antes && antes._cpNombre; fn(); const m = app.getMesh(); if (m && n && !m._cpNombre) m._cpNombre = n; }
$('#piezas').onclick = e => {
  const L = app.getMeshes(), ey = e.target.closest('[data-ey]'), se = e.target.closest('[data-sel]'), dl = e.target.closest('[data-del]');
  if (ey) { const m = L[+ey.dataset.ey]; m.setVisible(!m.isVisible()); if (!m.isVisible() && m === app.getMesh()) { const otra = L.find(x => x.isVisible()); app.setOrUnsetMesh(otra || null); } app.render(); piezas(true); info(); }
  else if (se) { const m = L[+se.dataset.sel]; if (!m.isVisible()) m.setVisible(true); app.setOrUnsetMesh(m); applySym(); piezas(true); info(); }
  else if (dl) { const m = L[+dl.dataset.del]; if (!confirm('¿Borrar «' + nombre(m) + '»? Puedes recuperarla con Deshacer.')) return; app.setOrUnsetMesh(m); app.deleteCurrentSelection(); const otra = app.getMeshes().find(x => x.isVisible()); if (otra) app.setOrUnsetMesh(otra); app.render(); piezas(true); info(); }
};
$('#piezas').ondblclick = async e => { const se = e.target.closest('[data-sel]'); if (!se) return; const m = app.getMeshes()[+se.dataset.sel]; const n = await CPS.preguntar('Nombre de la pieza', 'Nombre', nombre(m)); if (n) { m._cpNombre = n.slice(0, 40); piezas(true); } };
function addPlano() { const m = new API.Multimesh(API.Primitives.createPlane(app._gl, -0.5, -0.5, 0, 1, 0, 0, 0, 1, 0)); m.normalizeSize(); app.subdivideClamp(m, true); return app.addNewMesh(m); }
function nuevaPieza(k) {
  const prev = app.getMeshes().filter(m => m.isVisible()), caja = prev.length ? app.computeBoundingBoxMeshes(prev) : null;
  if (k === 'cube') app.addCube(); else if (k === 'cylinder') app.addCylinder(); else if (k === 'torus') app.addTorus(false); else if (k === 'plane') addPlano(); else app.addSphere();
  const m = app.getMesh();
  if (caja && m) { const b = app.computeBoundingBoxMeshes([m]), M = m.getMatrix(); M[12] += caja[3] - b[0] + (b[3] - b[0]) * 0.1; m.updateMatrices && m.updateMatrices(app.getCamera()); }
  m._cpNombre = {sphere: 'Esfera', cube: 'Cubo', cylinder: 'Cilindro', torus: 'Toro', plane: 'Plano'}[k] + ' ' + (++nPz);
  applyLook(); applySym(); app.render(); piezas(true); info();
}
$$('[data-pz]').forEach(b => b.onclick = () => nuevaPieza(b.dataset.pz));
$('#pzDup').onclick = () => { const m = app.getMesh(); if (!m) return; const n = nombre(m); app.duplicateSelection(); const L2 = app.getMeshes(), c = L2[L2.length - 1]; if (c && c !== m) { app.setOrUnsetMesh(c); c._cpNombre = n + ' (copia)'; const b = app.computeBoundingBoxMeshes([c]); c.getMatrix()[12] += (b[3] - b[0]) * 1.1; } applyLook(); applySym(); app.render(); piezas(true); info(); };
$('#pzMerge').onclick = () => { const V = app.getMeshes().filter(m => m.isVisible()); if (V.length < 2) { CPS.toast('Hacen falta al menos dos piezas visibles.'); return; } if (!confirm('¿Unir las ' + V.length + ' piezas visibles en una sola?')) return;
  app.setOrUnsetMesh(V[0]); V.slice(1).forEach(m => app.setOrUnsetMesh(m, true)); G.scene.merge(); const m = app.getMesh(); if (m) m._cpNombre = 'Unión ' + (++nPz); applyLook(); applySym(); app.render(); piezas(true); info(); };
G.scene = gui._ctrlScene;
/* escalar la pieza en los tres ejes a la vez, con un porcentaje exacto */
function escalaUniforme(m, k) { const M = m.getMatrix(), A = new THREE.Matrix4().fromArray(M), b = app.computeBoundingBoxMeshes([m]), c = new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
  const R = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)).multiply(A);
  R.toArray().forEach((v, i) => { M[i] = v; }); if (m.updateMatrices) m.updateMatrices(app.getCamera()); app.render(); info(); }
$('#pzEscGo').onclick = () => { const m = app.getMesh(), pc = +$('#pzEsc').value; if (!m || !(pc > 0)) return; const k = pc / 100; if (Math.abs(k - 1) < 1e-6) return;
  escalaUniforme(m, k); try { app.getStateManager().pushStateCustom(() => escalaUniforme(m, 1 / k), () => escalaUniforme(m, k)); } catch (e) {} $('#pzEsc').value = 100; };
/* deslizador y botones: escalan en vivo y se deshacen de una vez */
const escUndo = (m, k) => { try { app.getStateManager().pushStateCustom(() => escalaUniforme(m, 1 / k), () => escalaUniforme(m, k)); } catch (e) {} };
const escPaso = k => { const m = app.getMesh(); if (!m) { CPS.toast('Elige primero una pieza.'); return; } escalaUniforme(m, k); escUndo(m, k); };
$('#pzMenos').onclick = () => escPaso(1 / 1.1); $('#pzMas').onclick = () => escPaso(1.1);
{ let prev = 100, total = 1, mEsc = null; const R = $('#pzEscR');
  R.oninput = () => { const m = app.getMesh(); if (!m) return; if (mEsc !== m) { mEsc = m; prev = 100; total = 1; } const v = +R.value, k = v / prev; prev = v; total *= k; escalaUniforme(m, k); $('#pzEscV').textContent = v + ' %'; };
  R.onchange = () => { if (mEsc && Math.abs(total - 1) > 1e-6) escUndo(mEsc, total); R.value = 100; prev = 100; total = 1; mEsc = null; $('#pzEscV').textContent = '100 %'; }; }
addEventListener('keydown', e => { if (state.brush !== 'colocar' || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; if (e.key === '+' || e.key === '=') { e.preventDefault(); escPaso(1.1); } else if (e.key === '-') { e.preventDefault(); escPaso(1 / 1.1); } });
$('#pzGiz').onclick = () => setBrush(state.brush === 'colocar' ? 'arcilla' : 'colocar');

/* ---------- empezar ---------- */
$$('[data-add]').forEach(b => b.onclick = () => {
  if (app.getMeshes().length && !confirm('¿Empezar con una forma nueva? Lo que no hayas guardado se perderá.')) return;
  app.clearScene();
  const k = b.dataset.add;
  if (k === 'cube') app.addCube(); else if (k === 'cylinder') app.addCylinder(); else if (k === 'torus') { app.addTorus(false); } else if (k === 'plane') addPlano(); else app.addSphere();
  nPz = 0; const m0 = app.getMesh(); if (m0) m0._cpNombre = {sphere: 'Esfera', cube: 'Cubo', cylinder: 'Cilindro', torus: 'Toro', plane: 'Plano'}[k] + ' ' + (++nPz); piezas(true);
  state.proyecto = null; CPS.estado('Sin guardar'); applyLook(); applySym(); info();
});

/* ---------- datos de la malla ---------- */
function geometria() {
  const meshes = app.getMeshes(); if (!meshes.length) return null;
  const g = new THREE.Group();
  meshes.forEach(m => {
    const v = m.getVertices(), f = m.getFaces(), c = m.getColors(), nv = m.getNbVertices(), nf = m.getNbFaces();
    const M = new THREE.Matrix4().fromArray(m.getMatrix());
    const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), p = new THREE.Vector3();
    for (let i = 0; i < nv; i++) { p.set(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]).applyMatrix4(M); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      col[i * 3] = c ? c[i * 3] : 1; col[i * 3 + 1] = c ? c[i * 3 + 1] : 1; col[i * 3 + 2] = c ? c[i * 3 + 2] : 1; }
    const idx = [];
    for (let i = 0; i < nf; i++) { const a = f[i * 4], b = f[i * 4 + 1], cc = f[i * 4 + 2], d = f[i * 4 + 3]; idx.push(a, b, cc); if (d !== API.Utils.TRI_INDEX) idx.push(a, cc, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx.length > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); geo.computeVertexNormals();
    const pintado = c && Array.from(c.subarray(0, Math.min(c.length, 30000))).some(x => x < 0.98);
    const mat = new THREE.MeshStandardMaterial({color: pintado ? 0xffffff : MATCOL[state.mat], vertexColors: !!pintado, roughness: state.mat === 2 ? 0.35 : 0.8, metalness: state.mat === 2 ? 0.8 : 0});
    g.add(new THREE.Mesh(geo, mat));
  });
  return g;
}
const MATCOL = [0xB98B6A, 0xEEEAE2, 0x8C6A3A, 0xF2F2F0, 0x3B3633, 0xBFC3CA];
function glb() { return new Promise((ok, ko) => { const g = geometria(); if (!g) return ko(new Error('No hay ninguna escultura.')); new GLTFExporter().parse(g, r => ok(new Blob([r], {type: 'model/gltf-binary'})), ko, {binary: true}); }); }
function medidas() { const g = geometria(); if (!g) return null; const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()); return [s.x, s.z, s.y]; }
function mini() { try { app.applyRender(); } catch (e) {} return CPS.miniDe($('#canvas'), 360); }
function sgl() { return API.Export.exportSGL(app.getMeshes(), app); }

/* ---------- biblioteca ---------- */
async function guardar(preguntar) {
  if (!app.getMeshes().length) { CPS.toast('No hay ninguna escultura.'); return null; }
  let nombre = state.proyecto && state.proyecto.nombre;
  if (!nombre || preguntar) { nombre = await CPS.preguntar('Guardar en mi biblioteca', 'Nombre de la escultura', nombre || 'Mi escultura'); if (!nombre) return null; }
  try {
    const id = await CPS.guardar({id: state.proyecto && state.proyecto.id, nombre, herramienta: 'sculpt', datos: await glb(), fuente: sgl(), fuenteTipo: 'sgl', mini: mini(), medidas: medidas(), unidades: 'unidades', asignatura: 'Volumen'});
    state.proyecto = {id, nombre}; CPS.estado(nombre + ' · guardado'); CPS.toast('Guardado en tu biblioteca'); return id;
  } catch (e) { CPS.toast('No se ha podido guardar: ' + e.message, 4000); return null; }
}
async function abrir(p) {
  try {
    if (p.herramienta === 'sculpt' && p.fuente && p.fuenteTipo === 'sgl') { app.clearScene(); app.loadScene(await p.fuente.arrayBuffer(), 'sgl'); }
    else if (p.datos) {
      const buf = await p.datos.arrayBuffer();
      const g = await new Promise((ok, ko) => new GLTFLoader().parse(buf, '', ok, ko));
      const txt = new OBJExporter().parse(g.scene);
      app.clearScene(); app.loadScene(txt, 'obj');
      CPS.toast('Si la pieza tiene pocos polígonos, pulsa Remallar uniforme o Subdividir antes de esculpir.', 4500);
    } else { CPS.toast('Ese trabajo no tiene modelo 3D.'); return; }
    state.proyecto = p.herramienta === 'sculpt' ? {id: p.id, nombre: p.nombre} : null;
    CPS.estado(p.nombre); applyLook(); applySym(); info();
  } catch (e) { CPS.toast('No se ha podido abrir: ' + e.message, 4000); }
}
$('#open').onclick = () => $('#fileopen').click();
$('#fileopen').addEventListener('change', () => setTimeout(() => { state.proyecto = null; applyLook(); applySym(); info(); }, 400));
$('#openLib').onclick = () => CPS.biblioteca({onAbrir: abrir});
$$('[data-dl]').forEach(b => b.onclick = async () => {
  const n = CPS.limpio(state.proyecto ? state.proyecto.nombre : 'escultura'), k = b.dataset.dl, m = app.getMeshes();
  if (!m.length) return;
  if (k === 'stl') CPS.descargar(API.Export.exportBinarySTL(m), n + '.stl');
  else if (k === 'obj') CPS.descargar(API.Export.exportOBJ(m), n + '.obj');
  else CPS.descargar(await glb(), n + '.glb');
});
$('#toMold').onclick = async () => { const id = await guardar(false); if (id) location.href = '/studio/moldes/?abrir=' + encodeURIComponent(id); };

/* ---------- barra común ---------- */
document.getElementById('top').appendChild(CPS.barra('sculpt', {
  estado: 'Sin guardar', guardar: () => guardar(false), vr: async () => { const id = await guardar(false); if (id) CPS.enviarVR(id); },
  entregar: () => CPS.entregar({herramienta: 'sculpt', actividad: state.proyecto ? state.proyecto.nombre : 'Escultura digital', detalle: (app.getMesh() ? app.getMesh().getNbTriangles() : 0) + ' triángulos', mini: mini(),
    opciones: [{v: 'img', t: 'Captura de la vista', ext: 'png', get: () => new Promise(r => { app.applyRender(); $('#canvas').toBlob(r, 'image/png'); })}, {v: 'glb', t: 'Modelo 3D (GLB)', ext: 'glb', get: glb}]}),
  ayuda: () => CPS.ayuda('Atajos de Sculpt 3D', [...BR.map(b => [b[2], b[1]]), ['Mayús', 'Suavizar mientras la mantienes'], ['Alt', 'Hundir en lugar de añadir'], ['Ctrl', 'Pintar máscara'], ['[ y ]', 'Pincel más pequeño o más grande'], ['Ctrl+Z', 'Deshacer'], ['Ctrl+Y', 'Rehacer'], ['F', 'Vista de frente'], ['E', 'Colocar pieza (mover, girar y escalar la pieza activa)'], ['Botón derecho', 'Girar la vista'], ['Rueda', 'Acercar y alejar']],
    'Empieza con poca malla y sube el detalle poco a poco con Subdividir. Para detalles finos en una zona concreta, activa la topología dinámica.'),
  onAbrir: abrir
}));

/* ---------- teclado ---------- */
window.addEventListener('keydown', e => {
  const tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable);
  if (typing || document.querySelector('.cps-ov')) { e.stopImmediatePropagation(); return; }
  if (e.ctrlKey || e.metaKey) {
    if (e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopImmediatePropagation(); (e.shiftKey ? G.states.onRedo() : G.states.onUndo()); info(); }
    else if (e.key.toLowerCase() === 'y') { e.preventDefault(); e.stopImmediatePropagation(); G.states.onRedo(); info(); }
    else if (e.key.toLowerCase() === 's') { e.preventDefault(); e.stopImmediatePropagation(); guardar(false); }
    return;
  }
  if (e.altKey || e.shiftKey) return;
  const k = e.key.toUpperCase(), b = BR.find(x => x[2] === k);
  if (b) { e.preventDefault(); e.stopImmediatePropagation(); setBrush(b[0]); return; }
  if (e.key === '[' || e.key === ']') { e.preventDefault(); e.stopImmediatePropagation(); const r = $('#rad'); r.value = Math.max(5, Math.min(250, +r.value + (e.key === ']' ? 6 : -6))); r.oninput({target: r}); return; }
  if (/^[0-9]$/.test(e.key) || ['C', 'X', 'N', 'E'].includes(k)) e.stopImmediatePropagation();
}, true);

/* los paneles internos del motor bloquean el arrastre de los deslizadores: se aíslan */
['mousemove', 'mouseup'].forEach(ev => document.addEventListener(ev, e => { if (e.target && e.target.closest && e.target.closest('#opts,#side,#brushes,#top,#views,.cps-ov')) e.stopPropagation(); }));
/* ---------- tamaño de la vista ---------- */
new ResizeObserver(() => app.onCanvasResize()).observe($('#viewport'));
setInterval(() => { info(); piezas(); const t = sm.getToolIndex(), cur = BR.find(x => x[0] === state.brush);
  if (cur && cur[3] !== t) { const b = BR.find(x => x[3] === t); if (b) { state.brush = b[0]; $$('#blist .br').forEach(x => x.setAttribute('aria-pressed', x.dataset.b === b[0])); $('#chip').textContent = 'Pincel ' + b[1]; } } }, 400);

/* ---------- inicio ---------- */
setBrush('arcilla'); applySym(); applyLook(); info(); piezas(true);
const ab = CPS.param('abrir'); if (ab) CPS.obtener(ab).then(p => { if (p) abrir(p); else CPS.toast('Ese trabajo no está en la biblioteca de este navegador.'); });
const LEC = [
  {t: 'Una cabeza sencilla', nivel: '1.º y 2.º ESO', pasos: ['Pulsa Esfera en «Empezar con». Deja la simetría en X para que lo que hagas en un lado se repita en el otro.', 'Con Mover (M) y un pincel grande, estira la esfera hacia abajo para hacer la mandíbula y el cuello.', 'Con Arcilla (A) añade volumen en la frente, los pómulos y la nariz. Ve despacio, mejor varias pasadas suaves que una fuerte.', 'Con Hundir activado, o manteniendo Alt, cava las cuencas de los ojos y la boca.', 'Con Pliegue (R) marca la línea de los labios y los párpados. Con Mayús suaviza lo que quede brusco.', 'Pulsa Guardar y ponle tu nombre. Después pulsa Enviar a VR para verla a tamaño real.']},
  {t: 'Relieve de una hoja', nivel: 'ESO · relieve', pasos: ['Empieza con Cubo y desactiva la simetría.', 'Con Aplanar (L) deja la cara de delante bien lisa. Será el fondo del relieve.', 'Con Arcilla dibuja el contorno de la hoja y rellénalo con pasadas suaves.', 'Con Pliegue marca el nervio central y los nervios secundarios.', 'Con Pellizcar (P) afila los bordes de la hoja.', 'Compara el relieve con una hoja real vista de lado: ¿es altorrelieve o bajorrelieve?']},
  {t: 'Personaje de plastilina', nivel: 'ESO · personaje', pasos: ['Empieza con Esfera y simetría en X.', 'Con Mover saca brazos y piernas cortos y gordos, como si fueran de plastilina.', 'Sube el detalle con Subdividir cuando la forma general te guste, no antes.', 'Con Inflar (I) redondea manos y pies. Con Arcilla acumulada (B) añade el pelo por capas.', 'Pinta la ropa con Pintar color (Q). La pintura viaja a la realidad virtual.', 'Envíalo a VR y anímalo junto a tus dibujos.']},
  {t: 'Proporciones del rostro', nivel: 'Bachillerato · retrato', pasos: ['Empieza con Esfera. Mira de frente con el botón Frente y de perfil con Perfil.', 'Los ojos van más o menos a media altura de la cabeza. Marca su línea con Pliegue.', 'La nariz ocupa el tercio central de la cara y la boca queda en el tercio inferior. Coloca sus volúmenes con Arcilla.', 'La separación entre los ojos es aproximadamente el ancho de un ojo. Compruébalo de frente.', 'Revisa el perfil. La frente, la nariz y el mentón no están en la misma vertical.', 'Activa la topología dinámica para añadir detalle fino solo en ojos y boca.', 'Guarda varias versiones mientras avanzas. En Mi biblioteca puedes volver a cualquiera.']},
  {t: 'De la escultura al molde', nivel: 'Bachillerato de Artes · Volumen', pasos: ['Termina una escultura sin agujeros ni partes muy finas, que se puedan desmoldar.', 'Evita entrantes muy profundos, porque en el molde serán contrasalidas.', 'Pulsa «Hacer un molde con esta escultura». Se guarda y se abre en Moldes 3D.', 'En Moldes 3D mira el mapa de contrasalidas y decide cuántos taceles necesitas.']}
];
$('#lec').onclick = () => CPS.lecciones('Lecciones de Sculpt 3D', 'sculpt', LEC);
window.CPSculpt = {app, setBrush, guardar, abrir, glb, info};
