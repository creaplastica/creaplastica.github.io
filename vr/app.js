// CreaPlástica VR · Pinta y anima · beta · Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';
import {OrbitControls} from './lib/OrbitControls.js';
import {GLTFExporter} from './lib/GLTFExporter.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const view = $('#view'), tip = $('#tip');
const PAL = ['#1F2433','#FFFFFF','#B5584A','#E07A5F','#D8B04A','#F2CC8F','#81B29A','#4F6F65','#4E6E9E','#8FA6C4','#9B5DE5','#F4A6C0'];
const say = t => { tip.textContent = t; };

/* ---------- documento ---------- */
const newDoc = () => ({v: 1, fps: 8, n: 1, bg: '#e9edf3', floor: true, lit: true,
  cam: {mode: 'fija', A: {p: [0, 1.45, 2.4], t: [0, 1.15, 0]}, B: {p: [1.6, 1.3, 1.8], t: [0, 1.15, 0]}},
  layers: [{name: 'Fondo', vis: true, hold: true, frames: [[]]}, {name: 'Personaje', vis: true, hold: false, frames: [[]]}]});
let doc = newDoc(), cur = 0, curL = 1, tool = 'paint', brush = 'cinta', color = '#B5584A', onion = true, playing = false, shot = false;
const U = [], R = [];
const snap = () => JSON.stringify(doc);
function push() { U.push(snap()); if (U.length > 80) U.shift(); R.length = 0; }
function undo() { if (!U.length) return say('No hay nada que deshacer.'); R.push(snap()); doc = JSON.parse(U.pop()); afterLoad(); }
function redo() { if (!R.length) return; U.push(snap()); doc = JSON.parse(R.pop()); afterLoad(); }
const fr = (L, i) => L.hold ? (L.frames[0] ||= []) : (L.frames[i] ||= []);
let saveT; function autosave() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('cpvr', snap()); } catch (e) {} }, 700); }

/* ---------- three ---------- */
const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: false});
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
const art = new THREE.Group(); root.add(art);
const live = new THREE.Group(); root.add(live);
const cursor = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 32), new THREE.MeshBasicMaterial({color: 0x343A56, transparent: true, opacity: .6, side: THREE.DoubleSide, depthTest: false}));
cursor.renderOrder = 9; cursor.visible = false; scene.add(cursor);

function resize() { const w = view.clientWidth, h = view.clientHeight; if (recording) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(view);

/* ---------- geometría de trazos ---------- */
const wOf = s => s.w / 600;
function buildGeom(s) {
  const P = s.p, D = s.d, n = P.length / 3, v = new THREE.Vector3(), pos = [], idx = [];
  if (n < 2) return new THREE.SphereGeometry(Math.max(wOf(s) / 2, .003), 8, 6).translate(P[0], P[1], P[2]);
  const pt = i => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), dv = i => new THREE.Vector3(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]);
  const taper = i => .3 + .7 * Math.min(1, i / 2, (n - 1 - i) / 2);
  if (s.b === 'cinta') {
    for (let i = 0; i < n; i++) { const p = pt(i), d = dv(i).multiplyScalar(wOf(s) / 2 * taper(i)); v.copy(p).sub(d); pos.push(v.x, v.y, v.z); v.copy(p).add(d); pos.push(v.x, v.y, v.z);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  } else {
    const RS = s.b === 'linea' ? 4 : 7, r0 = s.b === 'linea' ? Math.max(.0018, wOf(s) / 10) : wOf(s) / 2;
    for (let i = 0; i < n; i++) {
      const p = pt(i), t = pt(Math.min(n - 1, i + 1)).sub(pt(Math.max(0, i - 1))).normalize();
      let nn = dv(i); nn.sub(t.clone().multiplyScalar(nn.dot(t))); if (nn.lengthSq() < 1e-8) nn = new THREE.Vector3(0, 1, 0).cross(t); if (nn.lengthSq() < 1e-8) nn.set(1, 0, 0); nn.normalize();
      const b = new THREE.Vector3().crossVectors(t, nn), r = r0 * (s.b === 'linea' ? 1 : taper(i));
      for (let k = 0; k < RS; k++) { const a = k / RS * Math.PI * 2; v.copy(p).addScaledVector(nn, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r); pos.push(v.x, v.y, v.z); }
      if (i) for (let k = 0; k < RS; k++) { const a = (i - 1) * RS + k, b2 = (i - 1) * RS + (k + 1) % RS; idx.push(a, b2, a + RS, b2, b2 + RS, a + RS); }
    }
    const c0 = pos.length / 3; let p = pt(0); pos.push(p.x, p.y, p.z); p = pt(n - 1); pos.push(p.x, p.y, p.z);
    for (let k = 0; k < RS; k++) { idx.push(c0, (k + 1) % RS, k); const e = (n - 1) * RS; idx.push(c0 + 1, e + k, e + (k + 1) % RS); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const GC = new WeakMap(), MC = new Map();
const geomOf = s => { let g = GC.get(s); if (!g) { g = buildGeom(s); GC.set(s, g); } return g; };
function matOf(s, ghost) {
  const lit = doc.lit && s.b !== 'cinta' && !ghost, k = s.c + s.b + lit + (ghost || '');
  let m = MC.get(k); if (m) return m;
  const col = ghost === 'prev' ? '#e05a5a' : ghost === 'next' ? '#3aa36b' : s.c;
  m = lit ? new THREE.MeshStandardMaterial({color: col, roughness: .75, metalness: 0}) : new THREE.MeshBasicMaterial({color: col, side: THREE.DoubleSide});
  if (ghost) { m.transparent = true; m.opacity = .28; m.depthWrite = false; }
  MC.set(k, m); return m;
}

/* ---------- mostrar el fotograma ---------- */
function show() {
  art.clear();
  doc.layers.forEach((L, li) => {
    if (!L.vis) return;
    fr(L, cur).forEach(s => { const m = new THREE.Mesh(geomOf(s), matOf(s)); m.userData = {s, li}; art.add(m); });
    if (onion && !playing && !recording && !L.hold && li === curL) {
      [['prev', cur - 1], ['next', cur + 1]].forEach(([g, i]) => { if (i < 0 || i >= doc.n) return; (L.frames[i] || []).forEach(s => art.add(new THREE.Mesh(geomOf(s), matOf(s, g)))); });
    }
  });
  if (shot) camShot(doc.n > 1 ? cur / (doc.n - 1) : 0);
  ui();
}

/* ---------- interfaz ---------- */
function ui() {
  $('#hFrame').textContent = `Fotograma ${cur + 1} de ${doc.n}`;
  const L = doc.layers[curL]; $('#hLayer').textContent = 'Capa ' + (L ? L.name : '') + (L && L.hold ? ' · fija' : '');
  const box = $('#frames'); box.innerHTML = '';
  for (let i = 0; i < doc.n; i++) { const b = document.createElement('button'); b.className = 'fr' + (i === cur ? ' on' : '') + (doc.layers.some(L => !L.hold && (L.frames[i] || []).length) ? ' has' : ''); b.textContent = i + 1; b.onclick = () => go(i); box.appendChild(b); }
  box.children[cur]?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  const ly = $('#layers'); ly.innerHTML = '';
  doc.layers.forEach((L, i) => { const d = document.createElement('div'); d.className = 'ly' + (i === curL ? ' on' : '');
    d.innerHTML = `<button title="Ver u ocultar">${L.vis ? '👁' : '◌'}</button><input value="${L.name.replace(/"/g, '&quot;')}" aria-label="Nombre de la capa"><span class="hold${L.hold ? ' on' : ''}" title="Igual en todos los fotogramas">Fija</span><button title="Subir">↑</button><button title="Borrar la capa">✕</button>`;
    d.onclick = e => { if (e.target.tagName !== 'INPUT') { curL = i; show(); } };
    const [eye, , , up, del] = d.children;
    eye.onclick = e => { e.stopPropagation(); push(); L.vis = !L.vis; show(); autosave(); };
    d.querySelector('input').onchange = e => { push(); L.name = e.target.value || 'Capa'; ui(); autosave(); };
    d.querySelector('.hold').onclick = e => { e.stopPropagation(); push(); if (L.hold) { L.hold = false; const f0 = L.frames[0] || []; L.frames = Array.from({length: doc.n}, () => JSON.parse(JSON.stringify(f0))); } else { L.hold = true; L.frames = [JSON.parse(JSON.stringify(fr(L, cur)))]; } show(); autosave(); };
    up.onclick = e => { e.stopPropagation(); if (!i) return; push(); [doc.layers[i - 1], doc.layers[i]] = [doc.layers[i], doc.layers[i - 1]]; curL = i - 1; show(); autosave(); };
    del.onclick = e => { e.stopPropagation(); if (doc.layers.length < 2) return say('Tiene que quedar al menos una capa.'); if (!confirm('¿Borrar la capa «' + L.name + '» con todos sus dibujos?')) return; push(); doc.layers.splice(i, 1); curL = Math.min(curL, doc.layers.length - 1); show(); autosave(); };
    ly.appendChild(d); });
  $('#fps').value = doc.fps; $('#bOnion').classList.toggle('on', onion); $('#bShot').classList.toggle('on', shot);
  $$('#sw button').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === color.toLowerCase())); $('#col').value = color;
  $$('[data-b]').forEach(b => b.classList.toggle('on', b.dataset.b === brush)); $$('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tool));
  hudVR();
}
$('#sw').innerHTML = PAL.map(c => `<button data-c="${c}" style="background:${c}" title="${c}"></button>`).join('');
$('#sw').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { color = b.dataset.c; ui(); } };
$('#col').oninput = e => { color = e.target.value; ui(); };
$$('[data-b]').forEach(b => b.onclick = () => { brush = b.dataset.b; ui(); });
function setTool(t) { tool = t; controls.mouseButtons = {LEFT: t === 'nav' ? THREE.MOUSE.ROTATE : null, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE};
  controls.touches = {ONE: t === 'nav' ? THREE.TOUCH.ROTATE : null, TWO: THREE.TOUCH.DOLLY_ROTATE};
  say({paint: 'Arrastra para pintar. Botón derecho o dos dedos para girar, rueda o pellizco para acercar.', erase: 'Pasa por encima de un trazo para borrarlo, en la capa y el fotograma actuales.', pick: 'Haz clic en un trazo para coger su color.', nav: 'Arrastra para girar alrededor de la escena. Con la rueda acercas.'}[t]); ui(); }
$$('[data-t]').forEach(b => b.onclick = () => setTool(b.dataset.t));
$('#addLayer').onclick = () => { push(); doc.layers.push({name: 'Capa ' + (doc.layers.length + 1), vis: true, hold: false, frames: Array.from({length: doc.n}, () => [])}); curL = doc.layers.length - 1; show(); autosave(); };
$('#bg').oninput = e => { doc.bg = e.target.value; applyScene(); autosave(); };
$('#floor').onchange = e => { doc.floor = e.target.checked; applyScene(); autosave(); };
$('#lit').onchange = e => { doc.lit = e.target.checked; show(); autosave(); };
function applyScene() { scene.background = new THREE.Color(doc.bg); floor.visible = doc.floor; $('#bg').value = doc.bg; $('#floor').checked = doc.floor; $('#lit').checked = doc.lit; $('#camMode').value = doc.cam.mode; }
$('#sideTog').onclick = () => $('#side').classList.toggle('open');
$('#bHelp').onclick = () => $('#help').showModal();

/* ---------- fotogramas ---------- */
function go(i) { cur = (i + doc.n) % doc.n; show(); }
$('#bPrev').onclick = () => go(cur - 1); $('#bNext').onclick = () => go(cur + 1);
function addFrame(copy) { push(); doc.layers.forEach(L => { if (!L.hold) L.frames.splice(cur + 1, 0, copy ? JSON.parse(JSON.stringify(fr(L, cur))) : []); }); doc.n++; cur++; show(); autosave(); say(copy ? 'Fotograma copiado. Cambia un poco el dibujo para que se mueva.' : 'Fotograma vacío. El papel cebolla te enseña el anterior en rojo.'); }
$('#bDup').onclick = () => addFrame(true); $('#bAddF').onclick = () => addFrame(false);
$('#bDelF').onclick = () => { if (doc.n < 2) return say('Tiene que quedar al menos un fotograma.'); push(); doc.layers.forEach(L => { if (!L.hold) L.frames.splice(cur, 1); }); doc.n--; cur = Math.min(cur, doc.n - 1); show(); autosave(); };
$('#bOnion').onclick = () => { onion = !onion; show(); };
$('#fps').onchange = e => { doc.fps = Math.max(1, Math.min(24, +e.target.value || 8)); autosave(); if (playing) { play(); play(); } };
let playT; function play() { playing = !playing; clearInterval(playT); $('#bPlay').innerHTML = playing ? '<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 5v14l11-7z"/></svg>';
  if (playing) playT = setInterval(() => go(cur + 1), 1000 / doc.fps); else show(); }
$('#bPlay').onclick = play;

/* ---------- cámara de rodaje ---------- */
const V = a => new THREE.Vector3(...a);
function camAt(t) { const c = doc.cam, A = {p: V(c.A.p), t: V(c.A.t)};
  if (c.mode === 'giro') { const o = A.p.clone().sub(A.t); o.applyAxisAngle(new THREE.Vector3(0, 1, 0), t * Math.PI * 2 * (doc.n > 1 ? (doc.n - 1) / doc.n : 1)); return {p: A.t.clone().add(o), t: A.t}; }
  if (c.mode === 'trav') return {p: A.p.lerp(V(c.B.p), t), t: A.t.lerp(V(c.B.t), t)};
  return A; }
function camShot(t) { const k = camAt(t); camera.position.copy(k.p); controls.target.copy(k.t); camera.lookAt(k.t); }
const curView = () => ({p: camera.position.toArray().map(x => +x.toFixed(3)), t: controls.target.toArray().map(x => +x.toFixed(3))});
$('#camMode').onchange = e => { push(); doc.cam.mode = e.target.value; autosave(); if (shot) show(); say({fija: 'La cámara se queda quieta en el plano A.', giro: 'La cámara da una vuelta alrededor del punto al que mira el plano A.', trav: 'La cámara va del plano A al plano B durante el corto.'}[doc.cam.mode]); };
$('#camA').onclick = () => { push(); doc.cam.A = curView(); autosave(); say('Plano A guardado con la vista actual.'); };
$('#camB').onclick = () => { push(); doc.cam.B = curView(); doc.cam.mode = 'trav'; applyScene(); autosave(); say('Plano B guardado. El movimiento es ahora un travelling de A a B.'); };
$('#bShot').onclick = () => { shot = !shot; controls.enabled = !shot; if (shot) say('Estás viendo por la cámara de rodaje. Pulsa otra vez para volver a la vista libre.'); show(); };
$('#bFront').onclick = () => { shot = false; controls.enabled = true; camera.position.set(0, 1.25, 2.4); controls.target.set(0, 1.15, 0); show(); };
$('#bTop').onclick = () => { shot = false; controls.enabled = true; camera.position.set(0, 3.6, .01); controls.target.set(0, 1, 0); show(); };

/* ---------- pintar con ratón, lápiz o dedo ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane();
let stroke = null, liveMesh = null, pid = null, pointers = new Set(), lastErase = 0;
function setNDC(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); }
function canvasPlane() { const nrm = camera.position.clone().sub(controls.target).normalize(); const o = controls.target.clone().addScaledVector(nrm, +$('#depth').value / 100); plane.setFromNormalAndCoplanarPoint(nrm, o); return nrm; }
function hitPlane(e) { setNDC(e); const nrm = canvasPlane(), p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return null; return {p: root.worldToLocal(p), nrm}; }
function begin(s) { stroke = s; liveMesh = new THREE.Mesh(new THREE.BufferGeometry(), matOf(s)); live.add(liveMesh); }
function addPt(p, d) { const P = stroke.p, n = P.length / 3; if (n) { const q = new THREE.Vector3(P[n * 3 - 3], P[n * 3 - 2], P[n * 3 - 1]); if (q.distanceTo(p) < Math.max(.0025, wOf(stroke) / 5)) return; }
  P.push(+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4)); stroke.d.push(+d.x.toFixed(3), +d.y.toFixed(3), +d.z.toFixed(3));
  if (n === 1) { stroke.d[0] = stroke.d[3]; stroke.d[1] = stroke.d[4]; stroke.d[2] = stroke.d[5]; }
  liveMesh.geometry.dispose(); liveMesh.geometry = buildGeom(stroke); }
function end() { if (!stroke) return; live.remove(liveMesh); liveMesh.geometry.dispose(); liveMesh = null; const s = stroke; stroke = null;
  if (s.p.length < 3) return; push(); const L = doc.layers[curL]; if (!L.vis) { L.vis = true; } fr(L, cur).push(s);
  if ($('#sym').value === '1') { const m = JSON.parse(JSON.stringify(s)); for (let i = 0; i < m.p.length; i += 3) { m.p[i] = -m.p[i]; m.d[i] = -m.d[i]; } fr(L, cur).push(m); }
  show(); autosave(); }
function pickAt(e) { setNDC(e); const h = ray.intersectObjects(art.children.filter(m => m.userData.s), false)[0]; return h && h.object.userData; }
const cv = renderer.domElement;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  pointers.add(e.pointerId); if (pointers.size > 1) { if (stroke) { live.remove(liveMesh); stroke = null; } return; }
  if (e.button !== 0 || shot || playing) return;
  if (tool === 'paint') { const h = hitPlane(e); if (!h) return; pid = e.pointerId; cv.setPointerCapture(e.pointerId);
    begin({b: brush, c: color, w: +$('#size').value, p: [], d: []}); h.lp = h.p; stroke._last = null; addPt(h.p, new THREE.Vector3(0, 1, 0)); }
  if (tool === 'erase') { pid = e.pointerId; eraseAt(e); }
  if (tool === 'pick') { const u = pickAt(e); if (u) { color = u.s.c; brush = u.s.b; $('#size').value = u.s.w; ui(); setTool('paint'); } }
});
cv.addEventListener('pointermove', e => {
  if (tool === 'paint' && !stroke && pointers.size < 2 && !shot) { const h = hitPlane(e); if (h) { cursor.visible = true; cursor.position.copy(root.localToWorld(h.p.clone())); cursor.lookAt(cursor.position.clone().add(h.nrm)); cursor.scale.setScalar(Math.max(wOf({w: +$('#size').value}) / 2, .004)); } }
  if (e.pointerId !== pid) return;
  if (stroke) { const h = hitPlane(e); if (!h) return; const P = stroke.p, n = P.length / 3, q = new THREE.Vector3(P[n * 3 - 3], P[n * 3 - 2], P[n * 3 - 1]);
    const t = h.p.clone().sub(q); if (t.lengthSq() < 1e-10) return; const d = new THREE.Vector3().crossVectors(h.nrm, t).normalize(); addPt(h.p, d); cursor.position.copy(root.localToWorld(h.p.clone())); }
  else if (tool === 'erase' && e.buttons) eraseAt(e);
});
const up = e => { pointers.delete(e.pointerId); if (e.pointerId === pid) { pid = null; end(); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { cursor.visible = false; });
function eraseAt(e) { const u = pickAt(e); if (!u || u.li !== curL) return; const arr = fr(doc.layers[u.li], cur), i = arr.indexOf(u.s); if (i < 0) return; push(); arr.splice(i, 1); show(); autosave(); }

/* ---------- teclado ---------- */
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === ' ') { e.preventDefault(); play(); } else if (k === 'arrowleft') go(cur - 1); else if (k === 'arrowright') go(cur + 1);
  else if (k === 'p') setTool('paint'); else if (k === 'e') setTool('erase'); else if (k === 'i') setTool('pick'); else if (k === 'v') setTool('nav');
  else if (k === 'd') addFrame(true); else if (k === 'n') addFrame(false); else if (k === 'o') $('#bOnion').click(); else if (k === 'c') $('#bShot').click();
});
$('#bUndo').onclick = undo; $('#bRedo').onclick = redo;

/* ---------- archivos ---------- */
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
$('#bSave').onclick = () => { const nm = (prompt('Nombre del archivo', 'mi-corto') || 'mi-corto').replace(/[^\wáéíóúñü -]/gi, '').trim() || 'mi-corto'; dl(new Blob([snap()], {type: 'application/json'}), nm + '.cpvr'); };
$('#bOpen').onclick = () => $('#fileIn').click();
$('#fileIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text()); if (!d.layers) throw 0; push(); doc = d; cur = 0; curL = Math.min(1, d.layers.length - 1); afterLoad(); say('Escena abierta.'); } catch (_) { alert('Ese archivo no es una escena de Pinta y anima.'); } e.target.value = ''; };
$('#bNew').onclick = () => { if (!confirm('¿Empezar una escena nueva? La actual se borra de este navegador (guárdala antes si la quieres).')) return; push(); doc = newDoc(); cur = 0; curL = 1; afterLoad(); };
$('#bPNG').onclick = () => { renderer.render(scene, camera); renderer.domElement.toBlob(b => dl(b, 'fotograma-' + (cur + 1) + '.png')); };
$('#bGLB').onclick = () => { const g = new THREE.Group(); doc.layers.forEach(L => L.vis && fr(L, cur).forEach(s => g.add(new THREE.Mesh(geomOf(s), new THREE.MeshStandardMaterial({color: s.c, side: THREE.DoubleSide}))))); if (!g.children.length) return say('Este fotograma está vacío.');
  new GLTFExporter().parse(g, r => dl(new Blob([r], {type: 'model/gltf-binary'}), 'fotograma-' + (cur + 1) + '.glb'), err => alert('No se pudo exportar.'), {binary: true}); };
function afterLoad() { cur = Math.min(cur, doc.n - 1); curL = Math.min(curL, doc.layers.length - 1); applyScene(); show(); autosave(); }

/* ---------- grabar vídeo ---------- */
let recording = false;
$('#bRec').onclick = async () => {
  if (recording) return; if (!renderer.domElement.captureStream || !window.MediaRecorder) return alert('Este navegador no puede grabar vídeo. Prueba con Chrome o Edge en el ordenador.');
  if (playing) play();
  const [w, h] = $('#fmt').value.split('x').map(Number), loops = Math.max(1, +$('#loops').value || 1);
  const types = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'], type = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
  recording = true; cursor.visible = false; $('#rec').style.display = 'block'; const keep = {shot, onion}; onion = false;
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const stream = renderer.domElement.captureStream(doc.fps), rec = new MediaRecorder(stream, type ? {mimeType: type, videoBitsPerSecond: 6e6} : undefined), chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const done = new Promise(r => rec.onstop = r); rec.start();
  shot = true; const total = doc.n * loops;
  for (let i = 0; i < total; i++) { cur = i % doc.n; show(); camShot(total > 1 ? i / (total - 1) : 0); renderer.render(scene, camera); await new Promise(r => setTimeout(r, 1000 / doc.fps)); }
  rec.stop(); await done;
  recording = false; shot = keep.shot; onion = keep.onion; controls.enabled = !shot; $('#rec').style.display = 'none';
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); resize(); cur = 0; show();
  dl(new Blob(chunks, {type: type.split(';')[0] || 'video/webm'}), 'mi-corto.' + (type.includes('mp4') ? 'mp4' : 'webm'));
  say('Vídeo descargado. Si tu programa no abre .webm, conviértelo con Shotcut o Kdenlive.');
};

/* ---------- realidad virtual ---------- */
const hand = {};
const hudC = document.createElement('canvas'); hudC.width = 512; hudC.height = 160; const hudT = new THREE.CanvasTexture(hudC);
const hudM = new THREE.Mesh(new THREE.PlaneGeometry(.16, .05), new THREE.MeshBasicMaterial({map: hudT, transparent: true}));
function hudVR() { const x = hudC.getContext('2d'); x.clearRect(0, 0, 512, 160); x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.roundRect(0, 0, 512, 160, 28); x.fill();
  x.fillStyle = color; x.beginPath(); x.arc(80, 80, 46, 0, 7); x.fill(); x.strokeStyle = '#343A56'; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#343A56'; x.font = '600 40px Inter, sans-serif'; x.fillText(`Fotograma ${cur + 1}/${doc.n}`, 150, 68); x.font = '400 32px Inter, sans-serif'; x.fillStyle = '#6B7385';
  x.fillText(`${({cinta: 'Cinta', tubo: 'Tubo', linea: 'Línea'})[brush]} · ${doc.layers[curL]?.name || ''}${playing ? ' · ▶' : ''}`, 150, 115); hudT.needsUpdate = true; }
for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i); scene.add(c);
  const tipM = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({color: 0xffffff})); tipM.position.set(0, 0, -.045); c.add(tipM); c.userData.tip = tipM;
  c.addEventListener('connected', e => { c.userData.hand = e.data.handedness; c.userData.src = e.data; hand[e.data.handedness] = c; if (e.data.handedness === 'left') { hudM.position.set(0, .06, -.06); hudM.rotation.x = -.6; c.add(hudM); hudVR(); } });
  c.addEventListener('disconnected', () => { c.userData.src = null; });
  c.addEventListener('selectstart', () => { if (playing) return; c.userData.drawing = true; begin({b: brush, c: color, w: +$('#size').value, p: [], d: []}); });
  c.addEventListener('selectend', () => { c.userData.drawing = false; end(); });
  c.addEventListener('squeezestart', () => { c.updateMatrixWorld(); c.userData.grab = new THREE.Matrix4().copy(c.matrixWorld).invert().multiply(root.matrix); });
  c.addEventListener('squeezeend', () => { c.userData.grab = null; });
}
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), prevBtn = {};
function vrFrame() {
  for (const c of Object.values(hand)) {
    c.userData.tip.scale.setScalar(Math.max(wOf({w: +$('#size').value}) / 2, .004)); c.userData.tip.material.color.set(color);
    if (c.userData.grab) { root.matrix.copy(c.matrixWorld).multiply(c.userData.grab); root.matrix.decompose(root.position, root.quaternion, root.scale); }
    if (c.userData.drawing && stroke) { c.userData.tip.getWorldPosition(tmpV); const p = root.worldToLocal(tmpV.clone());
      c.getWorldQuaternion(tmpQ); const d = new THREE.Vector3(0, 1, 0).applyQuaternion(tmpQ).applyQuaternion(root.quaternion.clone().invert()); addPt(p, d); }
    const gp = c.userData.src?.gamepad; if (!gp) continue; const hd = c.userData.hand, ax = gp.axes, bt = gp.buttons, pb = prevBtn[hd] ||= {};
    const edge = (k, on) => { const r = on && !pb[k]; pb[k] = on; return r; };
    const sx = ax[2] || 0, sy = ax[3] || 0;
    if (hd === 'left') { if (edge('r', sx > .7)) go(cur + 1); if (edge('l', sx < -.7)) go(cur - 1); if (edge('x', bt[4]?.pressed)) play(); if (edge('y', bt[5]?.pressed)) addFrame(true); }
    if (hd === 'right') { if (Math.abs(sy) > .3) { const s = $('#size'); s.value = Math.max(2, Math.min(80, +s.value - sy * .8)); }
      if (edge('a', bt[4]?.pressed)) undo(); if (edge('b', bt[5]?.pressed)) { color = PAL[(PAL.indexOf(color) + 1) % PAL.length]; ui(); }
      if (edge('br', sx > .7)) { brush = {cinta: 'tubo', tubo: 'linea', linea: 'cinta'}[brush]; ui(); } }
  }
}
const vrBtn = $('#bVR');
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => { if (!ok) return; vrBtn.disabled = false; vrBtn.title = 'Entrar en realidad virtual'; $('#vrTxt').textContent = 'Entrar en VR'; }).catch(() => {});
vrBtn.onclick = async () => {
  const s = renderer.xr.getSession(); if (s) return s.end();
  try { const ses = await navigator.xr.requestSession('immersive-vr', {optionalFeatures: ['local-floor', 'bounded-floor']}); renderer.xr.setReferenceSpaceType('local-floor'); await renderer.xr.setSession(ses);
    root.position.set(0, 0, -.8); root.quaternion.identity(); root.updateMatrix(); cursor.visible = false; $('#vrTxt').textContent = 'Salir de VR';
    ses.addEventListener('end', () => { root.position.set(0, 0, 0); root.quaternion.identity(); $('#vrTxt').textContent = 'Entrar en VR'; resize(); });
  } catch (e) { alert('No se pudo entrar en VR. Abre esta página en el navegador del visor.'); }
};

/* ---------- ejemplo ---------- */
function ribbon(pts, c, w, b = 'cinta', up = [0, 0, 1]) { const p = [], d = []; pts.forEach(q => { p.push(...q.map(v => +v.toFixed(4))); d.push(...up); }); return {b, c, w, p, d}; }
function circle(cx, cy, cz, r, n = 24, sx = 1, sy = 1) { return Array.from({length: n + 1}, (_, i) => { const a = i / n * Math.PI * 2; return [cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r * sy, cz]; }); }
function disc(cx, cy, cz, r, c, sx = 1, sy = 1) { const p = [], d = [], turns = 5, n = 150; for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * Math.PI * 2, rr = r * (.08 + .92 * t);
    p.push(+(cx + Math.cos(a) * rr * sx).toFixed(4), +(cy + Math.sin(a) * rr * sy).toFixed(4), cz); d.push(+(Math.cos(a) * sx).toFixed(3), +(Math.sin(a) * sy).toFixed(3), 0); }
  return {b: 'cinta', c, w: Math.round(r / turns * 600 * 1.5), p, d}; }
$('#bDemo').onclick = () => {
  if (!confirm('Se cargará un ejemplo y se sustituirá la escena actual. ¿Seguimos?')) return; push(); const d = newDoc(); d.n = 8; d.fps = 8;
  const bg = d.layers[0].frames[0]; bg.push(ribbon([[-1.2, 0, 0], [1.2, 0, 0]], '#4F6F65', 40, 'cinta', [0, 0, 1]));
  for (let x = -1; x <= 1.01; x += .5) bg.push(ribbon([[x, 0, -.4], [x + .02, .35, -.4], [x - .03, .6, -.4]], '#81B29A', 30, 'tubo', [1, 0, 0]));
  bg.push(disc(.8, 1.9, -.6, .18, '#D8B04A'));
  const hs = [1.25, .95, .62, .35, .2, .35, .62, .95];
  d.layers[1].name = 'Pelota'; d.layers[1].frames = hs.map((h, i) => { const sq = h < .25 ? [1.35, .7] : h > 1.1 ? [.92, 1.1] : [1, 1], y = h < .25 ? .12 : h;
    return [disc(-.6 + i * .16, y, 0, .12, '#B5584A', sq[0], sq[1]), ribbon(circle(-.6 + i * .16, y, .006, .125, 32, sq[0], sq[1]), '#1F2433', 4, 'linea')]; });
  doc = d; cur = 0; curL = 1; afterLoad(); say('Ejemplo cargado. Pulsa reproducir o recorre los fotogramas con las flechas.');
};

/* ---------- arranque ---------- */
try { const s = localStorage.getItem('cpvr'); if (s) { const d = JSON.parse(s); if (d.layers) doc = d; } } catch (e) {}
renderer.setAnimationLoop(() => { if (renderer.xr.isPresenting) vrFrame(); else if (controls.enabled) controls.update(); if (!recording) renderer.render(scene, camera); });
setTool('paint'); afterLoad(); resize();
window.CPVR = {doc: () => doc, go, show, get cur() { return cur; }, setTool, addFrame};
