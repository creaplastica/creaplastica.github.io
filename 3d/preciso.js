// CreaPlástica CAD · Modo preciso (sólidos B-Rep con replicad y Open CASCADE)
// replicad © Steve Genoud, licencia MIT. Open CASCADE Technology, licencia LGPL 2.1 (archivo .wasm sin modificar).
// Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';

const $ = s => document.querySelector(s);
let R = null, cargando = null;
function motor() {
  if (R) return Promise.resolve(R);
  if (cargando) return cargando;
  cargando = (async () => {
    const [{default: oc}, rep] = await Promise.all([import('./lib/replicad/replicad_single.js'), import('./lib/replicad/replicad.js')]);
    const OC = await oc({locateFile: () => new URL('./lib/replicad/replicad_single.wasm', import.meta.url).href});
    rep.setOC(OC); R = rep; return R;
  })();
  return cargando;
}

/* ---------- pasos ---------- */
const N = (k, t, v, min, max, st) => ({k, t, v, min: min ?? 0.1, max: max ?? 500, st: st ?? 1});
const SEL = (k, t, ops, v) => ({k, t, ops, v, sel: true});
const ARI = SEL('ar', 'Aristas', [['todas', 'Todas'], ['vert', 'Verticales'], ['sup', 'De arriba'], ['inf', 'De abajo']], 'vert');
const PRIM = SEL('pf', 'Forma', [['caja', 'Caja'], ['cil', 'Cilindro'], ['esf', 'Esfera']], 'cil');
const SCH = {
  caja: {t: 'Caja', base: 1, f: [N('a', 'Ancho', 40), N('fo', 'Fondo', 30), N('h', 'Alto', 20)]},
  cilindro: {t: 'Cilindro', base: 1, f: [N('r', 'Radio', 15), N('h', 'Alto', 30)]},
  cono: {t: 'Cono o tronco de cono', base: 1, f: [N('r', 'Radio abajo', 20), N('r2', 'Radio arriba', 6, 0, 500), N('h', 'Alto', 30)]},
  esfera: {t: 'Esfera', base: 1, f: [N('r', 'Radio', 15)]},
  prisma: {t: 'Prisma regular', base: 1, f: [N('n', 'Lados', 6, 3, 24, 1), N('r', 'Radio', 15), N('h', 'Alto', 20)]},
  perfil: {t: 'Extruir el perfil del CAD 2D', base: 1, f: [N('h', 'Altura', 10)], nota: 'Usa los trazos rojos cerrados de la lámina 2D. El contorno mayor es la pieza y los de dentro, agujeros.'},
  revol: {t: 'Revolución del perfil del CAD 2D', base: 1, f: [], nota: 'Dibuja en 2D medio perfil a la derecha del eje vertical x = 0 (el eje de giro).'},
  step: {t: 'Pieza importada (STEP)', base: 1, f: []},
  union: {t: 'Unir otra forma', f: [PRIM, N('d1', 'Medida 1 (ancho o radio)', 10), N('d2', 'Medida 2 (fondo)', 10), N('d3', 'Alto', 10), N('x', 'Posición x', 0, -500, 500), N('y', 'Posición y', 0, -500, 500), N('z', 'Posición z', 0, -500, 500)]},
  resta: {t: 'Restar otra forma', f: [PRIM, N('d1', 'Medida 1 (ancho o radio)', 5), N('d2', 'Medida 2 (fondo)', 10), N('d3', 'Alto', 50), N('x', 'Posición x', 0, -500, 500), N('y', 'Posición y', 0, -500, 500), N('z', 'Posición z', -5, -500, 500)]},
  inter: {t: 'Intersección con otra forma', f: [PRIM, N('d1', 'Medida 1 (ancho o radio)', 18), N('d2', 'Medida 2 (fondo)', 10), N('d3', 'Alto', 60), N('x', 'Posición x', 0, -500, 500), N('y', 'Posición y', 0, -500, 500), N('z', 'Posición z', -5, -500, 500)]},
  redondeo: {t: 'Redondeo de aristas', f: [N('r', 'Radio', 3, 0.1, 100, 0.5), ARI]},
  chaflan: {t: 'Chaflán', f: [N('d', 'Distancia', 2, 0.1, 100, 0.5), ARI]},
  vaciado: {t: 'Vaciado', f: [N('e', 'Grosor de pared', 2, 0.2, 50, 0.2), SEL('ab', 'Cara abierta', [['sup', 'La de arriba'], ['inf', 'La de abajo']], 'sup')]},
  agujero: {t: 'Agujero', f: [N('d', 'Diámetro', 6, 0.2, 400, 0.5), N('p', 'Profundidad (0 = pasante)', 0, 0, 500), N('x', 'Posición x', 0, -500, 500), N('y', 'Posición y', 0, -500, 500)]},
  corte: {t: 'Corte por un plano horizontal', f: [N('z', 'Altura del plano', 10, -500, 500), SEL('q', 'Conservar', [['abajo', 'Lo de abajo'], ['arriba', 'Lo de arriba']], 'abajo')]},
  simetria: {t: 'Simetría', f: [SEL('pl', 'Plano', [['YZ', 'Vertical, de lado a lado (YZ)'], ['XZ', 'Vertical, de delante atrás (XZ)']], 'YZ'), N('pos', 'Posición del plano', 0, -500, 500)]}
};
const nuevo = t => { const o = {t}; SCH[t].f.forEach(f => o[f.k] = f.v); return o; };

/* ---------- evaluación ---------- */
const bb = s => { const b = s.boundingBox.bounds; return {x0: b[0][0], y0: b[0][1], z0: b[0][2], x1: b[1][0], y1: b[1][1], z1: b[1][2]}; };
function prim(p) {
  if (p.pf === 'caja') return R.makeBaseBox(p.d1, p.d2, p.d3).translate([p.x, p.y, p.z]);
  if (p.pf === 'esf') return R.makeSphere(p.d1).translate([p.x, p.y, p.z]);
  return R.makeCylinder(p.d1, p.d3, [p.x, p.y, p.z]);
}
function dibujo(loops) {
  const area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const L = loops.slice().sort((a, b) => area(b) - area(a));
  const d = P => { let w = R.draw(P[0]); for (let i = 1; i < P.length; i++) w = w.lineTo(P[i]); return w.close(); };
  let out = d(L[0]); for (let i = 1; i < L.length; i++) out = out.cut(d(L[i]));
  return out;
}
function filtroAristas(ar, s) { const b = bb(s); if (ar === 'vert') return e => e.inDirection('Z'); if (ar === 'sup') return e => e.inPlane('XY', b.z1); if (ar === 'inf') return e => e.inPlane('XY', b.z0); return undefined; }
async function evaluar(arbol) {
  let s = null;
  for (let i = 0; i < arbol.length; i++) {
    const p = arbol[i];
    try {
      if (p.t === 'caja') s = R.makeBaseBox(p.a, p.fo, p.h);
      else if (p.t === 'cilindro') s = R.makeCylinder(p.r, p.h);
      else if (p.t === 'esfera') s = R.makeSphere(p.r).translate([0, 0, p.r]);
      else if (p.t === 'cono') s = R.drawCircle(p.r).sketchOnPlane('XY').extrude(p.h, {extrusionProfile: {profile: 'linear', endFactor: Math.max(0.001, p.r2 / p.r)}});
      else if (p.t === 'prisma') s = R.drawPolysides(p.r, Math.round(p.n)).sketchOnPlane('XY').extrude(p.h);
      else if (p.t === 'perfil' || p.t === 'revol') {
        const L = p.loops || (window.CP2D && window.CP2D.loops && window.CP2D.loops()) || [];
        if (!L.length) throw new Error('No hay ningún contorno rojo cerrado en el CAD 2D.');
        p.loops = L;
        if (p.t === 'perfil') s = dibujo(L).sketchOnPlane('XY').extrude(p.h);
        else { const minx = Math.min(...L.flat().map(q => q[0])); if (minx < -0.01) throw new Error('El perfil cruza el eje x = 0. Dibuja solo la mitad derecha.'); s = dibujo(L).sketchOnPlane('XZ').revolve(); }
      }
      else if (p.t === 'step') s = await R.importSTEP(new Blob([p.datos]));
      else {
        if (!s) throw new Error('Empieza con una forma base.');
        if (p.t === 'union') s = s.fuse(prim(p));
        else if (p.t === 'resta') s = s.cut(prim(p));
        else if (p.t === 'inter') s = s.intersect(prim(p));
        else if (p.t === 'redondeo') s = s.fillet(p.r, filtroAristas(p.ar, s));
        else if (p.t === 'chaflan') s = s.chamfer(p.d, filtroAristas(p.ar, s));
        else if (p.t === 'vaciado') { const b = bb(s); s = s.shell(p.e, f => f.inPlane('XY', p.ab === 'inf' ? b.z0 : b.z1)); }
        else if (p.t === 'agujero') { const b = bb(s), H = b.z1 - b.z0; s = s.cut(p.p > 0 ? R.makeCylinder(p.d / 2, p.p + 1, [p.x, p.y, b.z1 - p.p]) : R.makeCylinder(p.d / 2, H + 2, [p.x, p.y, b.z0 - 1])); }
        else if (p.t === 'corte') { const b = bb(s), k = R.makeBox([b.x0 - 1, b.y0 - 1, p.z], [b.x1 + 1, b.y1 + 1, b.z1 + 1]), k2 = R.makeBox([b.x0 - 1, b.y0 - 1, b.z0 - 1], [b.x1 + 1, b.y1 + 1, p.z]); s = s.cut(p.q === 'abajo' ? k : k2); }
        else if (p.t === 'simetria') s = s.fuse(s.clone().mirror(p.pl, p.pl === 'YZ' ? [p.pos, 0, 0] : [0, p.pos, 0]));
      }
      p.err = '';
    } catch (e) { p.err = (e && e.message) || 'Este paso no se puede hacer con estas medidas.'; if (/OCJS|number|undefined|null|Standard_/.test(p.err)) p.err = 'Este paso no se puede hacer con estas medidas. Prueba con un valor más pequeño.'; return {s, fallo: i}; }
  }
  return {s, fallo: -1};
}

/* ---------- interfaz ---------- */
function iniciar() {
  const C = window.CP3D, S = window.CPS;
  const css = `#prec{position:fixed;right:12px;top:64px;bottom:12px;width:340px;background:#fff;border:1px solid #E3E7EE;border-radius:14px;box-shadow:0 12px 40px rgba(31,36,51,.18);z-index:60;display:flex;flex-direction:column;font:13px Inter,system-ui,sans-serif;color:#1F2433}
#prec[hidden]{display:none}#prec header{all:unset;display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #E3E7EE}#prec header b{font:600 15px Lexend,Inter,sans-serif;flex:1}
#prec .bd{flex:1;overflow:auto;padding:10px 14px}#prec .ft{padding:10px 14px;border-top:1px solid #E3E7EE;display:flex;flex-wrap:wrap;gap:6px}
#prec .pb{display:inline-flex;align-items:center;justify-content:center;height:34px;padding:0 10px;border-radius:8px;border:1px solid #D5DAE3;background:#fff;font:500 12.5px Inter,sans-serif;cursor:pointer;color:#1F2433}#prec .pb.p{background:#343A56;border-color:#343A56;color:#fff;font-weight:600}#prec .pb.g{background:#D8B04A;border-color:#D8B04A;font-weight:600}
#prec .st{border:1px solid #E3E7EE;border-radius:10px;margin:0 0 8px;overflow:hidden}#prec .st.err{border-color:#d92d20}#prec .sh{display:flex;align-items:center;gap:6px;padding:7px 8px;background:#F5F6F8}#prec .sh b{flex:1;font-size:12.5px}
#prec .sh button{width:26px;height:26px;border-radius:6px;border:1px solid #D5DAE3;background:#fff;cursor:pointer;font-size:12px;padding:0}#prec .sf{padding:6px 8px;display:grid;grid-template-columns:1fr 92px;gap:4px 8px;align-items:center}
#prec .sf label{font-size:12px;color:#5C6175}#prec .sf input,#prec .sf select{height:30px;border:1px solid #D5DAE3;border-radius:6px;padding:0 6px;font:13px Inter,sans-serif;width:100%;box-sizing:border-box}
#prec .em{color:#b42318;font-size:12px;padding:0 8px 8px}#prec .nt{color:#5C6175;font-size:12px;padding:0 8px 8px;line-height:1.4}#prec .msg{font-size:12.5px;color:#5C6175;margin:6px 0;line-height:1.45}#prec select.add{width:100%;height:36px;border-radius:8px;border:1px solid #343A56;font:600 13px Inter,sans-serif;margin:4px 0 10px;padding:0 8px}`;
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
  const P = document.createElement('div'); P.id = 'prec'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Modo preciso');
  P.innerHTML = `<header><b>Modo preciso</b><button class="pb" id="prHelp">Qué es</button><button class="pb" id="prX" aria-label="Cerrar">✕</button></header>
<div class="bd"><p class="msg" id="prMsg">Sólidos exactos, como en un programa de CAD profesional. Cada paso se puede cambiar cuando quieras y la pieza se recalcula.</p>
<select class="add" id="prAdd" aria-label="Añadir un paso"><option value="">+ Añadir un paso…</option><optgroup label="Forma base">${Object.entries(SCH).filter(([k, v]) => v.base && k !== 'step').map(([k, v]) => `<option value="${k}">${v.t}</option>`).join('')}</optgroup><optgroup label="Operaciones">${Object.entries(SCH).filter(([k, v]) => !v.base).map(([k, v]) => `<option value="${k}">${v.t}</option>`).join('')}</optgroup></select>
<div id="prTree"></div><div id="prEdit"></div></div>
<div class="ft"><button class="pb g" id="prPut">Colocar en la escena</button><button class="pb" id="prStep">STEP</button><button class="pb" id="prStl">STL</button><button class="pb" id="prImp">Importar STEP</button><button class="pb" id="prNew">Empezar de nuevo</button></div>`;
  document.body.appendChild(P);
  const fin = document.createElement('input'); fin.type = 'file'; fin.accept = '.step,.stp'; fin.hidden = true; document.body.appendChild(fin);
  let arbol = [nuevo('caja'), nuevo('redondeo')], editando = null, forma = null, vista = null, t0 = null;
  const msg = t => { $('#prMsg').textContent = t; };
  function pintar() {
    $('#prTree').innerHTML = arbol.map((p, i) => { const sc = SCH[p.t]; return `<div class="st${p.err ? ' err' : ''}" data-i="${i}"><div class="sh"><b>${i + 1}. ${sc.t}</b><button data-a="up" aria-label="Subir">↑</button><button data-a="dn" aria-label="Bajar">↓</button><button data-a="del" aria-label="Quitar">✕</button></div>
<div class="sf">${sc.f.map(f => `<label for="pr${i}${f.k}">${f.t}</label>${f.sel ? `<select id="pr${i}${f.k}" data-k="${f.k}">${f.ops.map(([v, t]) => `<option value="${v}"${p[f.k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>` : `<input id="pr${i}${f.k}" data-k="${f.k}" type="number" step="${f.st}" min="${f.min}" max="${f.max}" value="${p[f.k]}">`}`).join('')}</div>${sc.nota ? `<div class="nt">${sc.nota}</div>` : ''}${p.err ? `<div class="em">${S.esc(p.err)}</div>` : ''}</div>`; }).join('');
    const piezas = C.objs().filter(o => o.p && o.p.tree);
    $('#prEdit').innerHTML = piezas.length ? `<p class="msg" style="margin-top:12px"><b>Piezas precisas en la escena</b></p>` + piezas.map(o => `<div class="sh" style="border-radius:8px;margin-bottom:4px"><b>${S.esc(o.name || 'Pieza precisa')}${editando === o ? ' · editando' : ''}</b><button class="pb" style="width:auto" data-ed="${o.id}">Editar</button></div>`).join('') : '';
  }
  $('#prTree').addEventListener('change', e => { const st = e.target.closest('.st'); if (!st || !e.target.dataset.k) return; const p = arbol[+st.dataset.i], k = e.target.dataset.k; p[k] = e.target.tagName === 'SELECT' ? e.target.value : +e.target.value; if (k !== 'loops') delete p.loops; recalcular(); });
  $('#prTree').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const i = +b.closest('.st').dataset.i, a = b.dataset.a;
    if (a === 'del') arbol.splice(i, 1); else if (a === 'up' && i > 0) [arbol[i - 1], arbol[i]] = [arbol[i], arbol[i - 1]]; else if (a === 'dn' && i < arbol.length - 1) [arbol[i + 1], arbol[i]] = [arbol[i], arbol[i + 1]]; recalcular(); });
  $('#prEdit').addEventListener('click', e => { const b = e.target.closest('[data-ed]'); if (!b) return; const o = C.objs().find(x => String(x.id) === b.dataset.ed); if (!o) return; editando = o; arbol = JSON.parse(JSON.stringify(o.p.tree)); recalcular(); msg('Editando «' + (o.name || 'pieza precisa') + '». Pulsa Colocar en la escena para actualizarla.'); });
  $('#prAdd').onchange = e => { const t = e.target.value; e.target.value = ''; if (!t) return; if (SCH[t].base && arbol.length && SCH[arbol[0].t].base) arbol[0] = nuevo(t); else if (SCH[t].base) arbol.unshift(nuevo(t)); else arbol.push(nuevo(t)); recalcular(); };
  function quitarVista() { if (vista) { C.scene.remove(vista); vista.traverse(o => { if (o.geometry) o.geometry.dispose(); }); vista = null; } }
  let tm = null; function recalcular() { pintar(); clearTimeout(tm); tm = setTimeout(calc, 120); }
  async function calc() {
    msg('Calculando…'); await motor(); const t = performance.now();
    const {s, fallo} = await evaluar(arbol); forma = s; pintar();
    quitarVista(); if (!s) { msg(fallo >= 0 ? 'Revisa el paso ' + (fallo + 1) + '.' : 'Añade una forma base.'); return; }
    const m = s.mesh({tolerance: 0.05, angularTolerance: 0.2}), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.vertices, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.normals, 3)); g.setIndex(m.triangles);
    vista = new THREE.Group(); vista.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: 0xD8B04A, roughness: .45, metalness: .1, polygonOffset: true, polygonOffsetFactor: 1})));
    try { const ed = s.meshEdges({tolerance: 0.05, angularTolerance: 0.2}); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(ed.lines, 3)); vista.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0x272c43}))); } catch (e) {}
    if (editando && editando.mesh) vista.position.copy(editando.mesh.position);
    C.scene.add(vista);
    const b = bb(s), f = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
    msg((fallo >= 0 ? 'El paso ' + (fallo + 1) + ' no se ha podido hacer y se muestra la pieza hasta el anterior. ' : '') + 'Pieza de ' + f(b.x1 - b.x0) + ' × ' + f(b.y1 - b.y0) + ' × ' + f(b.z1 - b.z0) + ' mm, ' + (m.triangles.length / 3) + ' triángulos, ' + Math.round(performance.now() - t) + ' ms.');
  }
  const bajar = (blob, n) => S.descargar(blob, n);
  $('#prStep').onclick = () => { if (!forma) return; try { bajar(forma.blobSTEP(), 'pieza_precisa.step'); C.toast('STEP exportado. Se abre en FreeCAD, Fusion, SolidWorks u Onshape.'); } catch (e) { C.toast('No se ha podido exportar el STEP'); } };
  $('#prStl').onclick = () => { if (!forma) return; bajar(forma.blobSTL({tolerance: 0.02, angularTolerance: 0.1}), 'pieza_precisa.stl'); };
  $('#prImp').onclick = () => fin.click();
  fin.onchange = async () => { const f = fin.files[0]; fin.value = ''; if (!f) return; msg('Leyendo el STEP…'); await motor(); arbol = [{t: 'step', datos: await f.text(), nombre: f.name}]; recalcular(); };
  $('#prNew').onclick = () => { editando = null; arbol = [nuevo('caja')]; recalcular(); };
  $('#prPut').onclick = () => {
    if (!forma) return; const m = forma.mesh({tolerance: 0.03, angularTolerance: 0.15});
    const v = Array.from(m.vertices, x => +x.toFixed(3)), t = Array.from(m.triangles);
    const tree = JSON.parse(JSON.stringify(arbol.map(p => { const q = {...p}; delete q.err; return q; })));
    if (editando && C.objs().includes(editando)) { editando.p.v = v; editando.p.t = t; editando.p.tree = tree; C.build(editando); C.commit(); C.toast('Pieza precisa actualizada'); }
    else { const o = C.add('mesh', [0, 0, 0], {v, t, op: 'prec', tree}); o.name = 'Pieza precisa'; o.c = '#D8B04A'; C.build(o); C.select(o); C.commit(); editando = o; C.toast('Pieza colocada. Ya puedes ver sus vistas, acotarla o exportarla.'); }
    quitarVista(); pintar();
  };
  $('#prX').onclick = () => { P.hidden = true; quitarVista(); };
  $('#prHelp').onclick = () => S.ayuda('Modo preciso', [['Forma base', 'Caja, cilindro, cono, esfera, prisma, perfil extruido o revolución del CAD 2D'], ['Operaciones', 'Unir, restar, intersecar, redondear, achaflanar, vaciar, agujerear, cortar y simetría'], ['Árbol', 'Los pasos se aplican en orden. Cambia una medida y todo se recalcula'], ['STEP', 'Formato de intercambio entre programas de CAD profesionales'], ['Colocar', 'Pasa la pieza a la escena para ver sus vistas, acotarla o exportarla']], 'La primera vez se descarga el motor Open CASCADE (unos 7 MB comprimidos). Después el navegador lo guarda.');
  window.CPPrec = {abrir: () => { P.hidden = false; if (!t0) { t0 = 1; msg('Cargando el motor de CAD preciso. Solo tarda la primera vez…'); } recalcular(); }, evaluar: a => motor().then(() => evaluar(a)), arbol: () => arbol, set: a => { arbol = a; recalcular(); }};
}
function listo(f) { if (window.CP3D && window.CP3D.objs && window.CPS) f(); else setTimeout(() => listo(f), 150); }
listo(() => {
  iniciar();
  const ref = document.getElementById('bStuLib') || document.getElementById('bLib');
  const b = document.createElement('button'); b.className = 'ib'; b.id = 'bPrec'; b.title = 'Modo preciso, con redondeos, vaciados, árbol de operaciones y STEP';
  b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V9a5 5 0 0 1 5-5h11"/><path d="M4 14h4M10 4v4"/><circle cx="16" cy="16" r="3"/></svg><span class="t">Preciso</span>';
  b.onclick = () => window.CPPrec.abrir();
  (document.getElementById('bStudio') || ref).before(b);
});
