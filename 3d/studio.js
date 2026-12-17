// CreaPlástica CAD · conexión con CreaPlástica Studio (biblioteca, Enviar a VR, importar GLB y OBJ)
// Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';
import {GLTFExporter} from './lib/GLTFExporter.js';
import {GLTFLoader} from '/studio/lib/addons/loaders/GLTFLoader.js';
import {OBJLoader} from '/studio/lib/addons/loaders/OBJLoader.js';

const $ = s => document.querySelector(s);
function listo(f) { if (window.CP3D && window.CP3D.serFull && window.CPS) f(); else setTimeout(() => listo(f), 150); }
listo(() => {
  const C = window.CP3D, S = window.CPS, st = {proyecto: null};
  const es2d = () => { const c = document.getElementById('cad2d'); return c && !c.hidden; };
  /* botones en la cabecera */
  const ref = $('#bLib');
  const html = `<div class="sep"></div><a class="ib" id="bStudio" href="/studio/" title="CreaPlástica Studio"><svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M15 10a3.5 3.5 0 1 0 0 4"/></svg></a>
<button class="ib" id="bStuLib" title="Biblioteca del Studio"><svg viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v11H3z"/></svg></button>
<button class="ib" id="bStuSave" title="Guardar en la biblioteca del Studio (Ctrl+Mayús+S)"><svg viewBox="0 0 24 24"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M12 13v5M9.5 15.5L12 18l2.5-2.5"/></svg></button>
<button class="ib" id="bStuVR" title="Enviar a CreaPlástica VR" style="background:#D8B04A;color:#1F2433"><svg viewBox="0 0 24 24"><path d="M3 8h18v9h-6l-3-3-3 3H3z"/><circle cx="8" cy="12" r="1.3"/><circle cx="16" cy="12" r="1.3"/></svg><span class="t">Enviar a VR</span></button>`;
  ref.insertAdjacentHTML('afterend', html);
  const svgOk = el => { el.querySelectorAll('svg').forEach(s => { s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); }); };
  ['#bStudio', '#bStuLib', '#bStuSave', '#bStuVR'].forEach(id => svgOk($(id)));
  $('#bStudio').style.textDecoration = 'none'; $('#bStudio').style.color = 'inherit';
  const ml = document.querySelector('#bLib .t'); if (ml) ml.remove();

  function glb() { return new Promise((ok, ko) => { const g = C.exportGroup(true); if (!g) return ko(new Error('No hay piezas con volumen.')); new GLTFExporter().parse(g, r => ok(new Blob([r], {type: 'model/gltf-binary'})), ko, {binary: true}); }); }
  function mini() { try { const u = C.thumb(); return u; } catch (e) { return ''; } }
  async function guardar2d(pedir) {
    const d = window.CP2D.dump(); if (!d || !d.E || !d.E.length) { C.toast('La lámina está vacía'); return null; }
    let nombre = st.p2 && st.p2.nombre; if (!nombre || pedir) { nombre = await S.preguntar('Guardar en mi biblioteca', 'Nombre de la lámina', nombre || (d.CJ && d.CJ.tit) || 'Lámina'); if (!nombre) return null; }
    let m = ''; try { const svg = window.CP2D.svgTxt(); const img = new Image(); m = await new Promise(r => { img.onload = () => { const c = document.createElement('canvas'); c.width = 360; c.height = Math.round(360 * img.height / img.width) || 254; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); r(c.toDataURL('image/jpeg', .75)); }; img.onerror = () => r(''); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }); } catch (e) {}
    const id = await S.guardar({id: st.p2 && st.p2.id, nombre, herramienta: 'cad2d', formato: 'svg', datos: new Blob([window.CP2D.svgTxt()], {type: 'image/svg+xml'}), fuente: new Blob([JSON.stringify(d)], {type: 'application/json'}), fuenteTipo: 'cp2d', mini: m, unidades: 'mm', asignatura: 'Dibujo Técnico'});
    st.p2 = {id, nombre}; C.toast('Lámina guardada en tu biblioteca'); return id;
  }
  async function guardar(pedir) {
    if (es2d()) return guardar2d(pedir);
    if (!C.solids().length) { C.toast('No hay piezas que guardar'); return null; }
    let nombre = st.proyecto && st.proyecto.nombre; if (!nombre || pedir) { nombre = await S.preguntar('Guardar en mi biblioteca', 'Nombre de la pieza', nombre || 'Mi pieza'); if (!nombre) return null; }
    try {
      const sz = C.bbSize();
      const id = await S.guardar({id: st.proyecto && st.proyecto.id, nombre, herramienta: 'cad3d', datos: await glb(), fuente: new Blob([C.serFull()], {type: 'application/json'}), fuenteTipo: 'cp3d', mini: mini(), medidas: sz.map(Number), unidades: 'mm', asignatura: 'Dibujo Técnico'});
      st.proyecto = {id, nombre}; C.toast('Guardado en tu biblioteca del Studio'); return id;
    } catch (e) { C.toast('No se ha podido guardar: ' + e.message); return null; }
  }
  /* malla externa → pieza del CAD (en mm, eje Z arriba) */
  function aPieza(obj, nombre, yUp) {
    obj.updateMatrixWorld(true);
    const pos = [], v = new THREE.Vector3(), R = new THREE.Matrix4().makeRotationX(yUp ? Math.PI / 2 : 0);
    obj.traverse(o => { if (!o.isMesh) return; const g = o.geometry, pa = g.attributes.position, ix = g.index, n = ix ? ix.count : pa.count;
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(pa, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld).applyMatrix4(R); pos.push(v.x, v.y, v.z); } });
    if (pos.length < 9) { C.toast('Ese modelo no tiene caras'); return; }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g = C.mergeVertices(g, 1e-4);
    const nt = g.index.count / 3; if (nt > 150000) { C.toast('Ese modelo es demasiado pesado (' + nt + ' triángulos). Simplifícalo antes, por ejemplo en Moldes 3D o Sculpt 3D.'); return; }
    g.computeBoundingBox(); const bb = g.boundingBox, sz = bb.getSize(new THREE.Vector3()); let k = 1; const mx = Math.max(sz.x, sz.y, sz.z);
    if (mx < 5) k = 60 / (mx || 1); else if (mx > 3000) k = 1000 / mx;
    const c = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, bb.min.z], pa = g.attributes.position, vv = [];
    for (let i = 0; i < pa.count; i++) vv.push(+((pa.getX(i) - c[0]) * k).toFixed(3), +((pa.getY(i) - c[1]) * k).toFixed(3), +((pa.getZ(i) - c[2]) * k).toFixed(3));
    const o = C.add('mesh', [0, 0, 0], {v: vv, t: Array.from(g.index.array), op: 'stl'}); o.name = nombre; C.build(o); C.select(o); C.commit();
    C.toast('«' + nombre + '» importada' + (k !== 1 ? ' y escalada para que quepa' : '') + '. ' + nt + ' triángulos.');
  }
  async function abrir(p) {
    try {
      if (p.herramienta === 'cad3d' && p.fuenteTipo === 'cp3d' && p.fuente) { C.loadFull(await p.fuente.text()); st.proyecto = {id: p.id, nombre: p.nombre}; window.CP2D && window.CP2D.setMode('3d'); C.toast('«' + p.nombre + '» abierta'); return; }
      if (p.herramienta === 'cad2d' && p.fuenteTipo === 'cp2d' && p.fuente) { window.CP2D.setMode('2d'); window.CP2D.restore(JSON.parse(await p.fuente.text())); st.p2 = {id: p.id, nombre: p.nombre}; C.toast('Lámina «' + p.nombre + '» abierta'); return; }
      if (!p.datos || (p.formato && p.formato !== 'glb')) { C.toast('Ese trabajo no tiene modelo 3D'); return; }
      const g = await new Promise((ok, ko) => new GLTFLoader().parse(await_(p.datos), '', ok, ko));
      window.CP2D && window.CP2D.setMode('3d'); aPieza(g.scene, p.nombre, true);
    } catch (e) { C.toast('No se ha podido abrir: ' + (e.message || e)); }
  }
  let _buf = null; const await_ = () => _buf;
  const abrirP = async p => { if (p.datos) _buf = await p.datos.arrayBuffer(); return abrir(p); };
  $('#bStuLib').onclick = () => S.biblioteca({onAbrir: abrirP});
  $('#bStuSave').onclick = () => guardar(false);
  $('#bStuVR').onclick = async () => { if (es2d()) { C.toast('Pasa la lámina a 3D o cambia a la vista 3D para enviarla a VR'); return; } const id = await guardar(false); if (id) S.enviarVR(id); };
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') { e.preventDefault(); guardar(true); } });
  /* importar GLB y OBJ además de STL */
  const imp = $('#bImp'); if (imp) { imp.title = 'Importar un modelo STL, OBJ o GLB'; const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.glb,.obj'; inp.hidden = true; document.body.appendChild(inp);
    const menu = () => { const w = S.ventana('Importar un modelo', '<p class="cps-note" style="margin-top:0">Elige el formato del archivo.</p>', true, true); const a = document.createElement('button'); a.className = 'cps-btn'; a.textContent = 'STL'; a.onclick = () => { w.close(); document.getElementById('stlIn').click(); };
      const b = document.createElement('button'); b.className = 'cps-btn pri'; b.textContent = 'OBJ o GLB'; b.onclick = () => { w.close(); inp.click(); }; w.pie.append(a, b); };
    imp.onclick = menu;
    inp.onchange = async () => { const f = inp.files[0]; inp.value = ''; if (!f) return; const ext = f.name.split('.').pop().toLowerCase();
      try { if (ext === 'glb') { const g = await new Promise(async (ok, ko) => new GLTFLoader().parse(await f.arrayBuffer(), '', ok, ko)); aPieza(g.scene, f.name.replace(/\.\w+$/, ''), true); }
        else { const o = new OBJLoader().parse(await f.text()); aPieza(o, f.name.replace(/\.\w+$/, ''), true); } } catch (e) { C.toast('No se ha podido leer ese archivo'); } }; }
  const id = S.param('abrir'); if (id) S.obtener(id).then(p => { if (p) abrirP(p); else C.toast('Ese trabajo no está en la biblioteca de este navegador'); });
  window.CP3DStudio = {guardar, abrir: abrirP, glb, aPieza};
});
