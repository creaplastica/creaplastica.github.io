// CreaPlástica VR · conexión con la biblioteca del Studio y sala de exposición
// Rubén López Fernández · CC BY-NC-SA 4.0
import * as THREE from 'three';
import {GLTFLoader} from './lib/GLTFLoader.js';

const C = window.CPVR, S = window.CPS;
if (C && S) {
  const $ = s => document.querySelector(s);
  /* pieza de la biblioteca: se lee del navegador al dibujarla, no se copia en el proyecto VR */
  function libObj(pr) {
    const o = new THREE.Group();
    S.obtener(pr.lib).then(p => {
      if (!p || !p.datos) { C.say('La pieza «' + (pr.name || '') + '» ya no está en la biblioteca de este navegador.'); return; }
      return p.datos.arrayBuffer().then(bin => new GLTFLoader().parse(bin, '', r => {
        const s = r.scene, b = new THREE.Box3().setFromObject(s), sz = b.getSize(new THREE.Vector3()), m = pr.real ? 1 : (Math.max(sz.x, sz.y, sz.z) || 1);   // Moda 3D viene a tamaño real, en metros
        s.scale.setScalar(1 / m); s.position.set(-(b.min.x + b.max.x) / 2 / m, -b.min.y / m, -(b.min.z + b.max.z) / 2 / m);
        s.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
        o.add(s);
      }, () => C.say('No se pudo leer la pieza.')));
    }).catch(() => C.say('No se pudo abrir la biblioteca del Studio.'));
    return o;
  }
  /* sala: suelo, tres paredes y peanas en semicírculo */
  const PEANAS = n => Array.from({length: n}, (_, i) => { const a = Math.PI * (0.15 + 0.7 * (n === 1 ? .5 : i / (n - 1))); return [Math.cos(a) * 2.2, -Math.sin(a) * 2.2 + 0.4]; });
  function salaObj(pr) {
    const g = new THREE.Group(), n = pr.n || 6;
    const suelo = new THREE.Mesh(new THREE.BoxGeometry(7, .04, 6), new THREE.MeshStandardMaterial({color: 0xC9B79C, roughness: .85})); suelo.position.set(0, -.02, -1.2); suelo.receiveShadow = true; g.add(suelo);
    const pm = new THREE.MeshStandardMaterial({color: 0xF2F0EC, roughness: .95});
    [[0, 1.5, -4.2, 7, 3, .1], [-3.5, 1.5, -1.2, .1, 3, 6], [3.5, 1.5, -1.2, .1, 3, 6]].forEach(([x, y, z, w, h, d]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pm); p.position.set(x, y, z); p.receiveShadow = true; g.add(p); });
    const zocalo = new THREE.MeshStandardMaterial({color: 0x343A56, roughness: .7});
    [[0, .06, -4.14, 7, .12, .02], [-3.44, .06, -1.2, .02, .12, 6], [3.44, .06, -1.2, .02, .12, 6]].forEach(([x, y, z, w, h, d]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), zocalo); p.position.set(x, y, z); g.add(p); });
    const pe = new THREE.MeshStandardMaterial({color: 0xFFFFFF, roughness: .6});
    PEANAS(n).forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.45, .9, .45), pe); m.position.set(x, .45, z); m.castShadow = m.receiveShadow = true; g.add(m); });
    const luz = new THREE.HemisphereLight(0xffffff, 0xC9B79C, .6); g.add(luz);
    return g;
  }
  window.CPVRSTUDIO = {obj: pr => pr.k === 'sala' ? salaObj(pr) : libObj(pr)};

  function addLib(p, colocar) {
    const doc = C.doc(); doc.props = doc.props || [];
    const t = C.controls.target, real = p.herramienta === 'moda';
    const pr = {id: C.uid(), lib: p.id, name: p.nombre, k: 'glb', p: colocar || [t.x, 0, t.z - .4], ry: 0, s: colocar ? .5 : real ? 1 : .6, ...(real ? {real: 1} : {})};
    C.push(); doc.props.push(pr); C.buildProps(); C.ui(); C.autosave();
    if (real && !colocar) { C.controls.target.set(pr.p[0], 1, pr.p[2]); C.camera.position.set(pr.p[0] + .4, 1.3, pr.p[2] + 3.2); }
    if (C.elegirProp) C.elegirProp(pr.id);
    C.say('«' + p.nombre + '» está en la escena «' + (doc.name || 'Escena') + '»' + (real ? ', a tamaño real' : '') + '. Aparece en Capas, dentro de «Objetos 3D». Con un clic sobre ella la mueves, la giras o cambias su tamaño.');
    return pr;
  }
  function montarSala() {
    const doc = C.doc(); doc.props = doc.props || [];
    let sala = doc.props.find(x => x.k === 'sala');
    const piezas = doc.props.filter(x => x.k === 'glb' || x.k === 'stl');
    C.push();
    if (!sala) { sala = {id: C.uid(), k: 'sala', name: 'Sala de exposición', p: [0, 0, 0], ry: 0, s: 1, n: Math.max(4, Math.min(8, piezas.length || 6))}; doc.props.unshift(sala); }
    const pos = PEANAS(sala.n);
    piezas.slice(0, sala.n).forEach((pr, i) => { pr.p = [pos[i][0], .9, pos[i][1]]; pr.s = .5; pr.ry = Math.round(-Math.atan2(pos[i][0], 1.6 - pos[i][1]) * 180 / Math.PI); });
    C.dropProp(sala.id); C.buildProps(); C.ui(); C.autosave();
    C.controls.target.set(0, 1.1, -.8); C.camera.position.set(0, 1.6, 2.6);
    C.say(piezas.length ? 'Sala montada con ' + Math.min(piezas.length, sala.n) + ' piezas sobre peanas. Trae más con «Traer de mi biblioteca» y vuelve a pulsar «Montar una sala».' : 'Sala montada. Trae tus piezas con «Traer de mi biblioteca» y vuelve a pulsar «Montar una sala» para ponerlas en las peanas.');
  }
  const bl = $('#bLib'); if (bl) bl.onclick = () => S.biblioteca({onAbrir: p => addLib(p)});
  const bs = $('#bSala'); if (bs) bs.onclick = montarSala;
  /* llegada desde «Enviar a VR» */
  const id = S.param('abrir');
  if (id) S.obtener(id).then(p => {
    if (!p) { C.say('Esa pieza no está en la biblioteca de este navegador.'); return; }
    const doc = C.doc();
    const ya = (doc.props || []).find(x => x.lib === id); if (ya) { if (ya.vis === false) ya.vis = true; C.buildProps(); if (C.elegirProp) C.elegirProp(ya.id); C.say('«' + p.nombre + '» ya estaba en la escena «' + (doc.name || 'Escena') + '». La tienes elegida para moverla.'); return; }
    addLib(p);
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  });
  window.CPVRStudio = {addLib, montarSala};
  C.buildProps();
}
