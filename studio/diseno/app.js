/* CreaStudio · Diseño · editor vectorial
   Rubén López Fernández · CC BY-NC-SA 4.0
   Geometría con Paper.js (MIT). Textos con opentype.js (MIT). Todo ocurre en este navegador. */
(function () {
'use strict';
const D = window.DISD, C = window.CPS, P = window.paper, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)], esc = C.esc;
const cv = $('#cv'), ov = $('#ov'), lz = $('#lz'), ox = ov.getContext('2d');
P.setup(cv);
const {Path, CompoundPath, Group, Layer, Raster, Point, Size, Rectangle, Color, Matrix, PathItem} = P;
const MM = 96 / 25.4, RG = 22, AZ = '#2F6FDE', MG = '#D6006C';
const IMG = {}, FONT = {};
/* las fotos nunca se pintan encima, así que las copias comparten la imagen y ocupan mucho menos */
Raster.prototype.copyContent = function (o) { const im = o._image || o._canvas; if (im) this._setImage(im); };
/* el motor recicla el lienzo anterior al cambiar de imagen. Aquí puede estar en uso por otra copia, así que solo se suelta */
const ponIm = Raster.prototype._setImage; Raster.prototype._setImage = function (im) { this._canvas = null; return ponIm.call(this, im); };
const tdu = Raster.prototype.toDataURL;
Raster.prototype.toDataURL = function () {
  const i = this.data && IMG[this.data.img]; if (!i) return tdu.call(this);
  if (!hayAdj(this.data.adj) || !this._canvas) return i.src;
  return this._canvas.toDataURL(i.alfa || this.data.adj.mk ? 'image/png' : 'image/jpeg', .9);
};
const liso = (c, a) => ({t: 'liso', c, a: a == null ? 1 : a}), NO = {t: 'no'};
const S = {doc: {w: 1080, h: 1080, u: 'px', bg: '#FFFFFF', nom: 'Sin título'}, sel: [], ns: [], nit: null, tool: 'sel', tab: 'dis', pt: 'fill',
  est: {fill: liso('#00AEEF'), stroke: NO, sw: 4, cap: 'butt', join: 'miter', dash: 0}, txt: {f: 'lexend', b: 1, s: 64, al: 'left', ls: 0, lh: 1.2},
  forma: 'poli', lados: 6, puntas: 5, pin: {t: 'punta', w: 18}, guias: [], comp: '', rejilla: false, paso: 0, iman: true, reglas: true, escT: true,
  dentro: null, h: [], hi: -1, id: 1, enc: null, reto: null, pid: null, pal: 0};
let op = null, pen = null, sg = [], sucio = true, punt = new Point(0, 0), espacio = false, clip = [], T = false, drag = null, fondo;

/* ================= utilidades de documento ================= */
const nid = () => 'o' + (S.id++);
const capas = () => P.project.layers.filter(l => !l.data.ui);
const hoja = () => new Rectangle(0, 0, S.doc.w, S.doc.h);
const uni = v => S.doc.u === 'mm' ? v / MM : v, px = v => S.doc.u === 'mm' ? v * MM : v;
const num = (v, d) => String(+(+v).toFixed(d == null ? (S.doc.u === 'mm' ? 1 : 0) : d));
const z = () => P.view.zoom;
const s2p = (x, y) => P.view.viewToProject(new Point(x, y)), p2s = p => P.view.projectToView(p);
const di = t => { $('#voz').textContent = ''; setTimeout(() => { $('#voz').textContent = t; }, 30); };
const aviso = (t, ms) => C.toast(t, ms);
const pinta = () => { sucio = true; };
const esG = i => i instanceof Group && !(i instanceof Layer), esT = i => !!(i && i.data && i.data.txt), esR = i => i instanceof Raster;
function hojas(i, o = []) { if (esG(i)) i.children.forEach(c => { if (!c.clipMask) hojas(c, o); }); else o.push(i); return o; }
const vect = i => hojas(i).filter(x => x instanceof PathItem);
const todos = () => capas().flatMap(l => l.children.slice());
const visibles = () => capas().filter(l => l.visible).flatMap(l => l.children.filter(i => i.visible));
const padre = () => S.dentro && S.dentro.parent ? S.dentro : S.capa;
const trs = i => !i ? [] : i instanceof CompoundPath ? i.children : i instanceof Path ? [i] : [];
const nNodos = v => trs(v).reduce((q, t) => q + t.segments.length, 0);
function nombre(i) {
  if (i.data.nom) return i.data.nom;
  if (esT(i)) return '«' + i.data.txt.t.replace(/\s+/g, ' ').slice(0, 24) + '»';
  if (esG(i)) return i.clipped ? 'Recorte' : 'Grupo';
  if (esR(i)) return 'Imagen';
  if (i.data.shape) return FORMA[i.data.shape.k][0];
  return 'Trazado';
}
function capaUI() { fondo = new Layer({insert: false}); fondo.data.ui = 'fondo'; P.project.insertLayer(0, fondo); }
function pintaFondo() {
  fondo.locked = false; fondo.removeChildren(); const n = [];
  const s = new Path.Rectangle({rectangle: hoja(), insert: false}); s.fillColor = '#8b93a8'; s.opacity = .3; s.translate(new Point(4 / z(), 4 / z()));
  const b = new Path.Rectangle({rectangle: hoja(), insert: false}); b.fillColor = S.doc.bg || '#fff'; n.push(s, b);
  if (!S.doc.bg) { const k = Math.max(S.doc.w, S.doc.h) / 24; let d = ''; for (let y = 0; y * k < S.doc.h; y++) for (let x = y % 2; x * k < S.doc.w; x += 2) { const w = Math.min(k, S.doc.w - x * k), h = Math.min(k, S.doc.h - y * k); d += `M${x * k} ${y * k}h${w}v${h}h${-w}z`; } const c = new CompoundPath({pathData: d, insert: false}); c.fillColor = '#E8EBF0'; n.push(c); }
  if (S.reto) { const t = OBJ[S.reto.i](); t.fillColor = '#C6CCD8'; n.push(t); }
  fondo.addChildren(n); fondo.locked = true; if (S.capa && S.capa.project) S.capa.activate();
}
function nuevaCapa(nom) { const l = new Layer(); l.data = {nom: nom || 'Capa ' + capas().length, id: nid()}; S.capa = l; l.activate(); return l; }
function vaciar() { capas().forEach(l => l.remove()); S.sel = []; S.ns = []; S.nit = null; S.dentro = null; pen = null; }
function nuevoDoc(nom, w, h, u, mas) {
  cierraTxt(); vaciar(); S.doc = {w: u === 'mm' ? w * MM : w, h: u === 'mm' ? h * MM : h, u, bg: '#FFFFFF', nom: 'Sin título', f: nom};
  S.guias = []; S.pid = null; S.enc = null; S.reto = null; S.paso = 0; S.est = {fill: liso('#00AEEF'), stroke: {...NO}, sw: 4, cap: 'butt', join: 'miter', dash: 0}; S.pt = 'fill'; S.comp = ''; Object.assign(S.txt, {f: 'lexend', b: 1, al: 'left', ls: 0, lh: 1.2}); Object.assign(S, mas || {}); barraReto(); S.txt.s = Math.round(S.doc.h / 12); S.est.sw = Math.max(1, +(Math.min(S.doc.w, S.doc.h) / 200).toFixed(1)); S.pin.w = Math.max(4, Math.round(Math.min(S.doc.w, S.doc.h) / 40));
  nuevaCapa('Capa 1'); pintaFondo(); encaja(); S.h = []; S.hi = -1; commit(); herr('sel');
}

/* ================= historial ================= */
const fotosDe = (p, f) => p.children.forEach(i => { if (esR(i)) f(i); else if (esG(i)) fotosDe(i, f); });
/* en el historial cada foto guarda la original y sus ajustes, no el resultado, que se rehace al volver */
const ligera = l => { const c = l.clone({insert: false}); fotosDe(c, i => { const g = IMG[i.data.img]; if (g && hayAdj(i.data.adj)) { const m = i.matrix.clone(); i.setImage(g.el); i.matrix = m; } }); return c; };
function foto() { return {capas: capas().map(ligera), doc: {...S.doc}, guias: S.guias.map(g => ({...g})), sel: S.sel.map(i => i.data.id), act: S.capa && S.capa.data.id}; }
function commit() {
  todos().forEach(function f(i) { if (!i.data.id) i.data.id = nid(); if (esG(i)) i.children.forEach(f); });
  S.h = S.h.slice(0, S.hi + 1); S.h.push(foto()); if (S.h.length > 60) S.h.shift(); S.hi = S.h.length - 1;
  clearTimeout(commit.t); commit.t = setTimeout(autoguarda, 900); C.estado('Sin guardar en la biblioteca'); menu(); panel(); pinta();
}
function pon(f) {
  cierraTxt(true); vaciar(); S.doc = {...f.doc}; S.guias = f.guias.map(g => ({...g}));
  f.capas.forEach(l => P.project.addLayer(l.clone({insert: false}))); capas().forEach(l => fotosDe(l, i => { if (hayAdj(i.data.adj)) ajusta(i); }));
  S.capa = capas().find(l => l.data.id === f.act) || capas()[0]; S.capa.activate();
  S.sel = todos().filter(i => f.sel.includes(i.data.id)); if (S.tool === 'nod' && S.sel[0]) ponNodos(S.sel[0]);
  if (S.tool === 'rec' && !recFoto()) herr('sel'); pintaFondo(); menu(); panel(); repinta(); clearTimeout(commit.t); commit.t = setTimeout(autoguarda, 900);
}
function deshacer() { if (pen) return finPluma(true); if (S.hi > 0) { pon(S.h[--S.hi]); di('Deshecho'); } }
function rehacer() { if (S.hi < S.h.length - 1) { pon(S.h[++S.hi]); di('Rehecho'); } }

/* ================= guardar y abrir ================= */
function serie() {
  const im = {}, mk = {};
  const L = capas().map(l => {
    const c = l.clone({insert: false});
    (function f(p) {
      p.children.slice().forEach(i => {
        if (esR(i)) {
          const r = new Path.Rectangle({point: [0, 0], size: [1, 1], insert: false}), m = i.matrix;
          r.data = {...i.data, ras: [m.a, m.b, m.c, m.d, m.tx, m.ty], op: i.opacity, bl: i.blendMode, vi: i.visible, lk: i.locked};
          if (IMG[i.data.img]) im[i.data.img] = {s: IMG[i.data.img].src, a: IMG[i.data.img].alfa}; const q = i.data.adj && i.data.adj.mk; if (q && MASK[q]) mk[q] = maskSrc(q); i.replaceWith(r);
        } else if (esG(i)) f(i);
      });
    })(c);
    const h = c.children.map(i => i.exportJSON({asString: false, precision: 4}));
    return {d: c.data, v: c.visible, k: c.locked, h};
  });
  return JSON.stringify({creadis: 1, doc: S.doc, guias: S.guias, id: S.id, enc: S.enc, n: todos().length, img: im, mas: mk, capas: L});
}
async function carga(txt, pid) {
  const j = JSON.parse(txt); if (!j.creadis || !j.doc || !j.capas) throw new Error('formato');
  await Promise.all(Object.entries(j.img || {}).map(([k, v]) => /^data:image\//.test(v.s) ? cargaImg(k, v.s, v.a) : null)); await Promise.all(Object.entries(j.mas || {}).map(([k, v]) => /^data:image\/png/.test(v) ? cargaMask(k, v) : null));
  cierraTxt(); vaciar(); S.reto = null; barraReto(); S.doc = j.doc; S.guias = j.guias || []; S.id = Math.max(S.id, j.id || 1); S.enc = j.enc == null ? null : j.enc; S.pid = pid || null; S.txt.s = Math.round(S.doc.h / 12);
  j.capas.forEach(k => {
    const l = new Layer(); l.data = k.d || {nom: 'Capa', id: nid()};
    k.h.forEach(o => { const g = new Group({insert: false}), i = g.importJSON(o); if (i) l.addChild(i); }); l.visible = k.v !== false; l.locked = !!k.k;
  });
  const ts = [];
  capas().forEach(function f(p) {
    p.children.slice().forEach(i => {
      if (i.data.ras) {
        const g = IMG[i.data.img]; if (!g) { i.remove(); return; }
        const r = new Raster({insert: false}), {ras, op: o, bl, vi, lk, ...d} = i.data; r.setImage(g.el); r.matrix = new Matrix(...ras); r.opacity = o; r.blendMode = bl; r.data = d; i.replaceWith(r); r.visible = vi !== false; r.locked = !!lk; if (hayAdj(d.adj)) ajusta(r);
      } else if (esG(i)) f(i); else if (esT(i)) ts.push(fuente(i.data.txt.f, i.data.txt.b));
    });
  });
  if (!capas().length) nuevaCapa('Capa 1'); S.capa = capas()[capas().length - 1]; S.capa.activate();
  await Promise.all(ts).catch(() => {});
  pintaFondo(); encaja(); S.h = []; S.hi = -1; commit(); herr('sel');
}
function autoguarda() {
  if (S.reto) return;
  try { if (!todos().length) return localStorage.removeItem('cps.dis.auto'); const t = serie(); if (t.length < 4.2e6) localStorage.setItem('cps.dis.auto', JSON.stringify({pid: S.pid, t})); else localStorage.removeItem('cps.dis.auto'); }
  catch (e) { try { localStorage.removeItem('cps.dis.auto'); } catch (x) {} }
}
async function guardar(otro) {
  cierraTxt(); if (S.reto) { aviso('Los retos no se guardan. Entrégalo o descarga la imagen.'); return null; }
  let n = S.doc.nom; if (!S.pid || otro) { n = await C.preguntar('Guardar en mi biblioteca', 'Nombre del diseño', n === 'Sin título' ? (S.enc != null ? D.ENCARGOS[S.enc].t : S.doc.f || '') : n); if (!n) return null; }
  S.doc.nom = n;
  try {
    const c = await lienzo(420 / Math.max(S.doc.w, S.doc.h), {});
    S.pid = await C.guardar({id: otro ? null : S.pid, nombre: n, herramienta: 'diseno', formato: 'svg', datos: new Blob([svgTxt()], {type: 'image/svg+xml'}), fuente: new Blob([serie()], {type: 'application/json'}), fuenteTipo: 'creadis', mini: C.miniDe(c), medidas: [uni(S.doc.w), uni(S.doc.h)], unidades: S.doc.u, asignatura: otro || !S.pid ? 'Educación Plástica' : undefined});
    clearTimeout(commit.t); autoguarda(); C.estado('Guardado'); aviso('Guardado en tu biblioteca'); menu(); return S.pid;
  } catch (e) { console.error(e); aviso('No se ha podido guardar. Descarga una copia desde Exportar.', 5000); return null; }
}
async function abrir(p) {
  try {
    if (p.fuenteTipo === 'creadis' && p.fuente) { await carga(await p.fuente.text(), p.id); S.doc.nom = p.nombre; }
    else if (p.formato === 'svg' && p.datos) { nuevoDoc('Libre', 297, 210, 'mm'); await entraSVG(await p.datos.text()); S.doc.nom = p.nombre; }
    else return aviso('Ese trabajo se abre en ' + (C.HERR[p.herramienta] || 'otra herramienta') + '.');
    menu(); aviso('Abierto «' + p.nombre + '»'); C.estado('');
  } catch (e) { console.error(e); aviso('No se ha podido abrir ese trabajo.'); }
}

/* ================= color ================= */
const hex = c => { if (!c) return '#000000'; const k = c.convert('rgb'), h = v => ('0' + Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16)).slice(-2); return ('#' + h(k.red) + h(k.green) + h(k.blue)).toUpperCase(); };
const rgba = (c, a) => { const k = new Color(c); k.alpha = a == null ? 1 : a; return k; };
function leePint(i, q) {
  const c = i[q + 'Color']; if (!c || (c.type !== 'gradient' && c.alpha === 0)) return {...NO};
  if (c.type === 'gradient') return {t: c.gradient.radial ? 'rad' : 'lin', st: c.gradient.stops.map((s, k, A) => ({c: hex(s.color), a: s.color.alpha, o: s.offset == null ? k / (A.length - 1) : s.offset}))};
  return {t: 'liso', c: hex(c), a: +c.alpha.toFixed(2)};
}
function ponPint(i, q, p, nuevo) {
  if (!p || p.t === 'no') { i[q + 'Color'] = null; return; }
  if (p.t === 'liso') { i[q + 'Color'] = rgba(p.c, p.a); return; }
  const v = i[q + 'Color'], b = i.bounds; let o, d;
  if (!nuevo && v && v.type === 'gradient' && !!v.gradient.radial === (p.t === 'rad')) { o = v.origin; d = v.destination; }
  else if (p.t === 'rad') { o = b.center; d = b.center.add(new Point(Math.max(b.width, b.height, 1) / 2, 0)); } else { o = b.width ? b.leftCenter : b.topCenter; d = b.width ? b.rightCenter : b.bottomCenter; }
  i[q + 'Color'] = new Color({gradient: {stops: p.st.map(s => [rgba(s.c, s.a), s.o]), radial: p.t === 'rad'}, origin: o, destination: d});
}
const rayas = (d, w, cap) => !d ? [] : d === 1 && cap === 'round' ? [.01, 2 * w] : [d * w, d * w];
function estilo(i, lin) {
  const e = S.est; let f = e.fill, s = e.stroke; if (lin) { if (s.t === 'no') s = f.t === 'no' ? liso('#1F2433') : f; f = NO; }
  ponPint(i, 'fill', f, 1); ponPint(i, 'stroke', s, 1); i.strokeWidth = e.sw || 1; i.strokeCap = e.cap; i.strokeJoin = e.join; i.dashArray = rayas(e.dash, i.strokeWidth, e.cap); i.fillRule = 'nonzero'; return i;
}
function tomaEstilo(i) {
  const v = vect(i)[0]; if (!v) return; const d = v.dashArray, w = v.strokeWidth || 1;
  S.est = {fill: leePint(v, 'fill'), stroke: leePint(v, 'stroke'), sw: v.strokeWidth || S.est.sw, cap: v.strokeCap, join: v.strokeJoin, dash: d && d.length ? (d[0] < .1 * w ? 1 : +(d[0] / w).toFixed(1)) : 0};
}
const lum = h => { const c = new Color(h), f = v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); return .2126 * f(c.red) + .7152 * f(c.green) + .0722 * f(c.blue); };
const contr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
function coloresDoc() {
  const s = new Map(); visibles().forEach(i => vect(i).forEach(v => ['fill', 'stroke'].forEach(q => { if (q === 'stroke' && !v.strokeWidth) return; const p = leePint(v, q); (p.t === 'no' ? [] : p.t === 'liso' ? [p.c] : p.st.map(x => x.c)).forEach(c => s.set(c, (s.get(c) || 0) + 1)); })));
  return [...s.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
function armonias(h) {
  const c = new Color(h).convert('hsl'), m = (g, l) => hex(new Color({hue: (c.hue + g + 360) % 360, saturation: c.saturation, lightness: l == null ? c.lightness : l}));
  return [['Complementario', [h, m(180)]], ['Análogos', [m(-30), h, m(30)]], ['Tríada', [h, m(120), m(240)]], ['Monocromático', [m(0, .2), m(0, .38), m(0, .56), m(0, .74), m(0, .9)]]];
}

/* ================= formas paramétricas ================= */
const pol = (r, a, cx, cy) => new Point((cx || 0) + r * Math.cos(a), (cy || 0) + r * Math.sin(a)), C0 = new Point(0, 0);
function caja(p, s) { const b = p.bounds; p.translate(b.topLeft.multiply(-1)); p.scale(s.w / b.width, s.h / b.height, C0); return p; }
const dePath = (d, s) => caja(new Path({pathData: d, insert: false}), s);
const FORMA = {
  rect: ['Rectángulo', s => new Path.Rectangle({rectangle: new Rectangle(0, 0, s.w, s.h), radius: Math.min(s.r || 0, s.w / 2, s.h / 2), insert: false})],
  elip: ['Elipse', s => new Path.Ellipse({rectangle: new Rectangle(0, 0, s.w, s.h), insert: false})],
  poli: ['Polígono', s => { const p = new Path({insert: false}), n = s.n || 6; for (let i = 0; i < n; i++) p.add(pol(1, -Math.PI / 2 + i * 2 * Math.PI / n)); p.closed = true; return caja(p, s); }],
  estr: ['Estrella', s => { const p = new Path({insert: false}), n = s.n || 5; for (let i = 0; i < 2 * n; i++) p.add(pol(i % 2 ? (s.r || .45) : 1, -Math.PI / 2 + i * Math.PI / n)); p.closed = true; return caja(p, s); }],
  anillo: ['Anillo', s => { const c = new CompoundPath({insert: false}), k = s.r || .6, a = new Path.Ellipse({rectangle: new Rectangle(0, 0, s.w, s.h), insert: false}), b = new Path.Ellipse({rectangle: new Rectangle(s.w * (1 - k) / 2, s.h * (1 - k) / 2, s.w * k, s.h * k), insert: false}); b.reverse(); c.addChildren([a, b]); return c; }],
  sector: ['Sector', s => { const a = Math.min(359, s.n || 90) * Math.PI / 180, p = new Path({insert: false}), q = t => pol(.5, -Math.PI / 2 + t, .5, .5), k = Math.ceil(a / (Math.PI / 2)); p.moveTo(new Point(.5, .5)); p.lineTo(q(0)); for (let i = 1; i <= k; i++) p.arcTo(q(a * (i - .5) / k), q(a * i / k)); p.closePath(); p.scale(s.w, s.h, C0); return p; }],
  flecha: ['Flecha', s => { const p = new Path({insert: false}); [[0, .3], [.58, .3], [.58, 0], [1, .5], [.58, 1], [.58, .7], [0, .7]].forEach(q => p.add(new Point(q[0] * s.w, q[1] * s.h))); p.closed = true; return p; }],
  gota: ['Gota', s => dePath('M50 0C50 0 90 55 90 85A40 40 0 0 1 10 85C10 55 50 0 50 0Z', s)],
  cora: ['Corazón', s => dePath('M50 92C20 68 0 50 0 27C0 11 12 0 26 0C37 0 46 6 50 16C54 6 63 0 74 0C88 0 100 11 100 27C100 50 80 68 50 92Z', s)],
  boca: ['Bocadillo', s => dePath('M14 0H86A14 14 0 0 1 100 14V56A14 14 0 0 1 86 70H46L22 94L26 70H14A14 14 0 0 1 0 56V14A14 14 0 0 1 14 0Z', s)],
  espi: ['Espiral', s => { const p = new Path({insert: false}), n = s.n || 3, N = n * 8; for (let i = 0; i <= N; i++) p.add(pol(.5 * i / N, i * Math.PI / 4, .5, .5)); p.smooth({type: 'continuous'}); p.scale(s.w, s.h, C0); return p; }]
};
const PARAM = {poli: ['n', 'Lados', 3, 16, 1], estr: ['n', 'Puntas', 3, 24, 1], sector: ['n', 'Grados', 5, 355, 5], espi: ['n', 'Vueltas', 1, 10, 1]};

/* ================= texto ================= */
const fDe = f => D.FUENTES.find(x => x[0] === f) || D.FUENTES[0], fK = (f, b) => { const d = fDe(f); return d[0] + '-' + (b && d[3] ? 700 : 400); };
function fuente(f, b) {
  const k = fK(f, b);
  if (!FONT[k]) { const p = FONT[k] = fetch('fonts/' + k + '.woff').then(r => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).then(a => { p.f = window.opentype.parse(a); return p.f; }).catch(e => { delete FONT[k]; aviso('No se ha podido cargar esa tipografía. Comprueba la conexión.'); throw e; }); }
  return FONT[k];
}
function haceTxt(t) {
  const F = FONT[fK(t.f, t.b)] && FONT[fK(t.f, t.b)].f; if (!F) return null;
  const e = t.s / F.unitsPerEm, r = new CompoundPath({insert: false}), ls = t.ls * t.s / 100;
  const linea = s => { const G = F.stringToGlyphs(s), o = []; let x = 0; G.forEach((g, i) => { const w = (g.advanceWidth || 0) * e; o.push({g, x, w}); x += w + ls; if (G[i + 1]) x += (F.getKerningValue(g, G[i + 1]) || 0) * e; }); return {g: o, w: Math.max(0, x - ls)}; };
  if (t.curva) {
    const c = new Path({pathData: t.curva, insert: false}), L = linea(t.t.replace(/\n/g, ' ')), lar = c.length; if (t.inv) c.reverse();
    const ini = lar * (t.ini || 0) / 100 + (t.al === 'center' ? (lar - L.w) / 2 : t.al === 'right' ? lar - L.w : 0);
    L.g.forEach(o => {
      let q = ini + o.x + o.w / 2; if (c.closed) q = ((q % lar) + lar) % lar; if (q < 0 || q > lar) return;
      const p = c.getPointAt(q), a = c.getTangentAt(q), d = p && a && o.g.getPath(0, 0, t.s).toPathData(3); if (!d) return;
      const h = new CompoundPath({pathData: d, insert: false}); h.transform(new Matrix().translate(p).rotate(a.angle, C0).translate(new Point(-o.w / 2, -(t.sep || 0) * t.s / 100))); r.addChildren(h.removeChildren());
    });
  } else {
    let d = ''; const an = t.an || 0, F2 = [];
    t.t.split('\n').forEach(s => {
      if (!an) return F2.push([s, 1]); let q = ''; const P2 = s.split(/ +/);
      P2.forEach(w => { if (!q || linea(q + ' ' + w).w <= an) q = q ? q + ' ' + w : w; else { F2.push([q, 0]); q = w; } while (q.length > 1 && linea(q).w > an) { let k = q.length - 1; while (k > 1 && linea(q.slice(0, k)).w > an) k--; F2.push([q.slice(0, k), 1]); q = q.slice(k); } }); F2.push([q, 1]);
    });
    F2.forEach(([s, ult], n) => { const L = linea(s), h = s.split(' ').length - 1, ex = an && t.al === 'just' && !ult && h ? (an - L.w) / h : 0, x0 = t.al === 'center' ? (an - L.w) / 2 : t.al === 'right' ? an - L.w : 0; let e2 = 0, pj = 0; L.g.forEach(o => { d += o.g.getPath(x0 + o.x + e2, n * t.s * t.lh, t.s).toPathData(3); if (ex && o.g.unicode === 32 && pj < h) { e2 += ex; pj++; } }); });
    if (d) r.pathData = d;
  }
  r.fillRule = 'nonzero'; return r;
}
const M6 = m => [m.a, m.b, m.c, m.d, m.tx, m.ty];
/* pasa la escala de la matriz a las medidas propias, para que las esquinas no se deformen */
function pliega(i) {
  const d = i.data, [a, b, c, e, x, y] = d.m, k1 = Math.hypot(a, b), k2 = Math.hypot(c, e); if (!k1 || !k2) return;
  if (d.shape && Math.abs(a * c + b * e) < 1e-4 * k1 * k2) i.data = {...d, shape: {...d.shape, w: d.shape.w * k1, h: d.shape.h * k2}, m: [a / k1, b / k1, c / k2, e / k2, x, y]};
  else if (d.txt && !d.txt.curva && Math.abs(k1 - k2) < 1e-3 * k1 && Math.abs(a * c + b * e) < 1e-4 * k1 * k2) i.data = {...d, txt: {...d.txt, s: d.txt.s * k1, ...(d.txt.an ? {an: d.txt.an * k1} : {})}, m: [a / k1, b / k1, c / k1, e / k1, x, y]};
}
/* rehace una forma o un texto a partir de sus datos */
function rehace(i) {
  pliega(i); const d = i.data, nu = d.txt ? haceTxt(d.txt) : FORMA[d.shape.k][1](d.shape); if (!nu) return i;
  nu.transform(new Matrix(...d.m)); nu.style = i.style; nu.opacity = i.opacity; nu.blendMode = i.blendMode; nu.data = d; nu.fillRule = 'nonzero'; const cm = i.clipMask, vi = i.visible, lk = i.locked;
  i.replaceWith(nu); if (cm) nu.clipMask = true; nu.visible = vi; nu.locked = lk;
  S.sel = S.sel.map(x => x === i ? nu : x); if (S.nit === i) S.nit = nu; pinta(); return nu;
}
function xf(i, m) {
  const k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  (function f(q) { if (q.data.m) q.data = {...q.data, m: M6(m.appended(new Matrix(...q.data.m)))}; if (esG(q)) q.children.forEach(f); else if (S.escT && q instanceof PathItem && Math.abs(k - 1) > 1e-9) { const d = q.dashArray; q.strokeWidth *= k; if (d && d.length) q.dashArray = d.map(v => v * k); } })(i);
  if (Math.abs(k - 1) > 1e-9) (function f(q) { const s = q.data.so; if (s) q.data = {...q.data, so: {...s, d: s.d * k, b: s.b * k}}; if (esG(q)) q.children.forEach(f); })(i);
  i.transform(m);
}
const mover = (L, v) => { const m = new Matrix().translate(v); L.forEach(i => xf(i, m)); };
const cuadra = L => L.forEach(function f(q) { if (esG(q)) q.children.slice().forEach(f); else if (q.data.shape) rehace(q); else if (q.data.txt) pliega(q); });

/* ================= selección y geometría ================= */
function bb(L) { let b = null; (L || S.sel).forEach(i => { const q = i.bounds; b = b ? b.unite(q) : q.clone(); }); return b; }
function sel(L, calla) {
  S.sel = L.filter(Boolean); if (S.sel.length === 1) { tomaEstilo(S.sel[0]); if (esT(S.sel[0])) { const t = S.sel[0].data.txt; Object.assign(S.txt, {f: t.f, b: t.b, al: t.al, ls: t.ls, lh: t.lh}); } }
  if (S.nit && !S.sel.includes(S.nit)) { S.nit = null; S.ns = []; } if (S.tool === 'nod' && S.sel.length === 1) ponNodos(S.sel[0]); menu(); panel(); pinta();
  if (!calla) di(S.sel.length ? (S.sel.length === 1 ? nombre(S.sel[0]) + ' seleccionado' : S.sel.length + ' objetos seleccionados') : 'Nada seleccionado');
}
function golpe(p, tol) {
  const o = {fill: true, stroke: true, tolerance: (tol || 4) / z()}, L = S.dentro ? [S.dentro] : capas().reverse();
  for (const l of L) { const c = l instanceof Layer ? l : l.layer; if (!c.visible || c.locked) continue; const K = l.children.slice().reverse(); for (const i of K) { if (i.clipMask || i.locked || !i.visible) continue; const h = i.hitTest(p, o); if (h) return h.item.parent instanceof CompoundPath ? h.item.parent : h.item; } }
  return null;
}
function coge(p, tol) { let i = golpe(p, tol); if (!i) return null; while (i.parent && !(i.parent instanceof Layer) && i.parent !== S.dentro) i = i.parent; return i; }
const paso = () => S.paso ? px(S.paso) : (S.doc.u === 'mm' ? (S.doc.w > 200 * MM ? 10 : 5) * MM : Math.max(5, Math.round(S.doc.w / 40)));
function iman(p, ex, dx) {
  sg = []; if (!S.iman && !S.rejilla) return p; const t = 7 / z(), r = p.clone(), [xs, ys] = S.iman ? ex || lineas([]) : [[], []]; let bx = t, by = t, mx, my;
  xs.forEach(x => (dx ? dx[0] : [0]).forEach(o => { const q = Math.abs(p.x + o - x); if (q < bx) { bx = q; mx = [x, x - o]; } }));
  ys.forEach(y => (dx ? dx[1] : [0]).forEach(o => { const q = Math.abs(p.y + o - y); if (q < by) { by = q; my = [y, y - o]; } }));
  if (mx) { r.x = mx[1]; sg.push(['v', mx[0]]); } if (my) { r.y = my[1]; sg.push(['h', my[0]]); }
  if (S.rejilla) { const g = paso(); if (!mx) r.x = Math.round(p.x / g) * g; if (!my) r.y = Math.round(p.y / g) * g; }
  return r;
}
function lineas(ex) {
  const xs = [0, S.doc.w / 2, S.doc.w], ys = [0, S.doc.h / 2, S.doc.h]; S.guias.forEach(g => (g.o === 'v' ? xs : ys).push(g.p));
  if (S.comp) compLin().forEach(l => { if (l[0] === l[2]) xs.push(l[0]); if (l[1] === l[3]) ys.push(l[1]); });
  const L = visibles(); if (L.length < 250) L.forEach(i => { if (ex.includes(i)) return; const b = i.bounds; xs.push(b.left, b.center.x, b.right); ys.push(b.top, b.center.y, b.bottom); });
  return [xs, ys];
}
const margen = () => S.doc.u === 'mm' ? Math.min(5 * MM, S.doc.w * .08) : S.doc.w * .04;
function compLin() {
  const {w, h} = S.doc, L = [], v = x => L.push([x, 0, x, h]), k = y => L.push([0, y, w, y]);
  if (S.comp === 'tercios') [1, 2].forEach(i => { v(w * i / 3); k(h * i / 3); });
  if (S.comp === 'aurea') [.382, .618].forEach(i => { v(w * i); k(h * i); });
  if (S.comp === 'modular') { const c = Math.min(w, h) / 12; for (let x = 0; x <= w + .1; x += c) v(x); for (let y = 0; y <= h + .1; y += c) k(y); }
  if (S.comp === 'columnas') { const m = w * .06, g = w * .03, a = (w - 2 * m - 3 * g) / 4; for (let i = 0; i < 4; i++) { v(m + i * (a + g)); v(m + i * (a + g) + a); } k(m); k(h - m); }
  if (S.comp === 'diagonales') { L.push([0, 0, w, h], [w, 0, 0, h]); v(w / 2); k(h / 2); }
  if (S.comp === 'margen') { const m = margen(); v(m); v(w - m); k(m); k(h - m); }
  return L;
}

/* ================= vista ================= */
function mide() { const w = lz.clientWidth, h = lz.clientHeight, r = devicePixelRatio || 1; if (!w || !h) return; const c = P.view.center; P.view.viewSize = new Size(w, h); if (mide.ya) P.view.center = c; mide.ya = 1; ov.width = w * r; ov.height = h * r; ox.setTransform(r, 0, 0, r, 0, 0); pinta(); }
function encaja(b) { b = b || hoja(); const w = lz.clientWidth - RG, h = lz.clientHeight - RG; if (w < 50 || h < 50) return; P.view.zoom = Math.max(.02, Math.min(40, Math.min((w - 56) / Math.max(b.width, 1), (h - 100) / Math.max(b.height, 1)))); P.view.center = b.center.subtract(new Point(RG / 2 / z(), (RG / 2 - 12) / z())); zt(); }
function zt() { { const t = Math.round(z() * 100) + ' %', b = $('#zt'); b.textContent = t; b.setAttribute('aria-label', t + ', ver la hoja entera'); } if (fondo.children[0]) fondo.children[0].position = hoja().center.add(new Point(4 / z(), 4 / z())); pinta(); }
function zoomEn(sx, sy, f) { const a = s2p(sx, sy); P.view.zoom = Math.max(.02, Math.min(64, z() * f)); const b = s2p(sx, sy); P.view.center = P.view.center.add(a.subtract(b)); zt(); }

/* ================= dibujo de ayudas ================= */
const ASAS = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
const asa = (b, a) => { const s = p2s(new Point(b.center.x + a[0] * b.width / 2, b.center.y + a[1] * b.height / 2)); return new Point(s.x + a[0] * 6, s.y + a[1] * 6); };
const giro = b => { const s = p2s(b.topCenter); return new Point(s.x, s.y - 30); };
function linea(a, b, c, w, d) { ox.beginPath(); ox.moveTo(a.x, a.y); ox.lineTo(b.x, b.y); ox.strokeStyle = c; ox.lineWidth = w || 1; ox.setLineDash(d || []); ox.stroke(); ox.setLineDash([]); }
function trz(i, c, w) { if (esG(i)) return i.children.forEach(q => trz(q, c, w)); if (!(i instanceof PathItem)) return; const m = P.view.matrix, p = new Path2D(i.pathData); ox.save(); ox.transform(m.a, m.b, m.c, m.d, m.tx, m.ty); ox.strokeStyle = c; ox.lineWidth = (w || 1) / z(); ox.stroke(p); ox.restore(); }
function cuadro(p, r, lleno, redondo, c) { ox.beginPath(); if (redondo) ox.arc(p.x, p.y, r, 0, 7); else ox.rect(p.x - r, p.y - r, 2 * r, 2 * r); ox.fillStyle = lleno ? (c || AZ) : '#fff'; ox.fill(); ox.strokeStyle = c || AZ; ox.lineWidth = 1.5; ox.stroke(); }
function etiq(t, x, y) { ox.font = '600 12px Inter,sans-serif'; const w = ox.measureText(t).width; ox.fillStyle = '#272c43'; ox.fillRect(x - 6, y - 13, w + 12, 20); ox.fillStyle = '#fff'; ox.fillText(t, x, y + 1); }
function gradAsas() { if (S.tool !== 'sel' || S.sel.length !== 1 || !(S.sel[0] instanceof PathItem)) return null; const c = S.sel[0][S.pt + 'Color']; return c && c.type === 'gradient' ? [c, p2s(c.origin), p2s(c.destination)] : null; }
function dib() {
  requestAnimationFrame(dib); if (!sucio) return; sucio = false;
  const W = lz.clientWidth, H = lz.clientHeight; ox.clearRect(0, 0, W, H); const h0 = p2s(C0), h1 = p2s(new Point(S.doc.w, S.doc.h));
  if (S.rejilla) { let g = paso(); while (g * z() < 7) g *= 2; ox.beginPath(); for (let x = 0; x <= S.doc.w + .1; x += g) { const s = Math.round(h0.x + x * z()) + .5; ox.moveTo(s, h0.y); ox.lineTo(s, h1.y); } for (let y = 0; y <= S.doc.h + .1; y += g) { const s = Math.round(h0.y + y * z()) + .5; ox.moveTo(h0.x, s); ox.lineTo(h1.x, s); } ox.strokeStyle = 'rgba(47,111,222,.25)'; ox.lineWidth = 1; ox.stroke(); }
  if (S.comp) compLin().forEach(l => linea(p2s(new Point(l[0], l[1])), p2s(new Point(l[2], l[3])), 'rgba(214,0,108,.55)', 1));
  const vh = (o, v, c) => { const p = p2s(new Point(v, v)); if (o === 'v') linea({x: p.x, y: 0}, {x: p.x, y: H}, c); else linea({x: 0, y: p.y}, {x: W, y: p.y}, c); };
  S.guias.forEach(g => vh(g.o, g.p, '#00909E'));
  if (S.dentro && S.dentro.parent) { const b = S.dentro.bounds, a = p2s(b.topLeft), c = p2s(b.bottomRight); ox.setLineDash([5, 4]); ox.strokeStyle = '#8A6A1E'; ox.lineWidth = 1.5; ox.strokeRect(a.x - 9, a.y - 9, c.x - a.x + 18, c.y - a.y + 18); ox.setLineDash([]); }
  if (S.tool === 'nod' && S.nit && S.nit.parent) dibNodos();
  else if (S.sel.length && !pen) {
    if (S.sel.length < 40 && S.tool !== 'rec') S.sel.forEach(i => trz(i, AZ, 1.2)); const b = bb(), a = p2s(b.topLeft), c = p2s(b.bottomRight); ox.strokeStyle = AZ; ox.lineWidth = 1; ox.strokeRect(a.x - 6, a.y - 6, c.x - a.x + 12, c.y - a.y + 12);
    if (S.sel.length === 1 && esT(S.sel[0]) && S.sel[0].data.txt.an) { const q = S.sel[0].data, m = new Matrix(...q.m), t = q.txt, n = Math.max(1, Math.round((S.sel[0].bounds.height) / (t.s * t.lh))), e = [[0, -t.s], [t.an, -t.s], [t.an, (n - 1) * t.s * t.lh + t.s * .35], [0, (n - 1) * t.s * t.lh + t.s * .35]].map(v => p2s(m.transform(new Point(v)))); e.forEach((v, k) => linea(v, e[(k + 1) % 4], '#8A6A1E', 1.2, [5, 4])); }
    if (S.tool === 'sel') { const g = giro(b); linea(g, {x: g.x, y: a.y - 6}, AZ); cuadro(g, 6, 0, 1); ASAS.forEach(k => { if (verAsa(b, k)) cuadro(asa(b, k), 4.5); }); }
    if (op && (op.k === 'esc' || op.k === 'crea')) etiq(num(uni(b.width)) + ' × ' + num(uni(b.height)) + ' ' + S.doc.u, c.x + 14, c.y + 18);
    if (op && op.k === 'gir') etiq(num(op.a, 0) + '°', giro(b).x + 14, giro(b).y);
    const g = gradAsas(); if (g) { linea(g[1], g[2], '#fff', 4); linea(g[1], g[2], '#1F2433', 1.6); const st = g[0].gradient.stops; [[g[1], st[0]], [g[2], st[st.length - 1]]].forEach(([p, s]) => { cuadro(p, 7, 0, 1, '#1F2433'); ox.beginPath(); ox.arc(p.x, p.y, 5, 0, 7); ox.fillStyle = hex(s.color); ox.fill(); }); }
  }
  if (S.tool === 'rec') dibRec(); if (pen) dibPluma();
  if (op && op.marco) { const a = p2s(op.marco.topLeft), c = p2s(op.marco.bottomRight); ox.fillStyle = 'rgba(47,111,222,.1)'; ox.strokeStyle = AZ; ox.lineWidth = 1; ox.fillRect(a.x, a.y, c.x - a.x, c.y - a.y); ox.strokeRect(a.x, a.y, c.x - a.x, c.y - a.y); }
  sg.forEach(([o, v]) => vh(o, v, MG)); if (S.reglas) dibReglas(W, H);
}
const verAsa = (b, k) => !((!k[0] && b.width * z() < 26) || (!k[1] && b.height * z() < 26));
function dibReglas(W, H) {
  ox.fillStyle = '#F5F6F8'; ox.fillRect(0, 0, W, RG); ox.fillRect(0, 0, RG, H); const k = (S.doc.u === 'mm' ? MM : 1) * z(), E = [1, 2, 5]; let i = 0, p = 1; while (p * k < 52) { i++; p = E[i % 3] * Math.pow(10, Math.floor(i / 3)); }
  const n = E[i % 3] === 2 ? 4 : 5, o = p2s(C0), t = v => String(+v.toFixed(2)); ox.strokeStyle = '#8b93a8'; ox.fillStyle = '#40465c'; ox.lineWidth = 1; ox.font = '10px Inter,sans-serif'; ox.beginPath();
  for (let j = Math.floor((RG - o.x) / k / p * n); ; j++) { const x = Math.round(o.x + j * p / n * k) + .5; if (x > W) break; if (x < RG) continue; const g = j % n === 0; ox.moveTo(x, RG); ox.lineTo(x, g ? 6 : 16); if (g) ox.fillText(t(j * p / n), x + 3, 12); }
  for (let j = Math.floor((RG - o.y) / k / p * n); ; j++) { const y = Math.round(o.y + j * p / n * k) + .5; if (y > H) break; if (y < RG) continue; const g = j % n === 0; ox.moveTo(RG, y); ox.lineTo(g ? 6 : 16, y); if (g) { ox.save(); ox.translate(12, y - 3); ox.rotate(-Math.PI / 2); ox.fillText(t(j * p / n), 0, 0); ox.restore(); } }
  ox.stroke(); const m = p2s(punt); linea({x: m.x, y: 0}, {x: m.x, y: RG}, MG); linea({x: 0, y: m.y}, {x: RG, y: m.y}, MG); ox.fillStyle = '#F5F6F8'; ox.fillRect(0, 0, RG, RG); ox.fillStyle = '#40465c'; ox.font = '600 9px Inter,sans-serif'; ox.fillText(S.doc.u, 4, 14);
}

/* ================= nodos ================= */
function ponNodos(i) {
  while (esG(i)) i = i.children.find(c => !c.clipMask && (c instanceof PathItem || esG(c))); S.nit = null; S.ns = []; if (!i || !(i instanceof PathItem)) return;
  if (esT(i)) { $('#pist').textContent = 'Para tocar los nodos de un texto conviértelo antes con Trazado y Convertir en trazado.'; return; } S.nit = i;
}
const suelta = i => { if (i.data.shape) { const {shape, m, ...d} = i.data; i.data = {...d, nom: d.nom || nombre(i)}; } };
const tipoN = s => s.handleIn.isZero() || s.handleOut.isZero() || Math.abs(s.handleIn.normalize().add(s.handleOut.normalize()).length) > .03 ? 'esq' : 'sua';
function dibNodos() {
  trz(S.nit, AZ, 1.6);
  trs(S.nit).forEach(p => p.segments.forEach(s => { const a = p2s(s.point), on = S.ns.includes(s); if (on) ['handleIn', 'handleOut'].forEach(k => { if (s[k].isZero()) return; const h = p2s(s.point.add(s[k])); linea(a, h, AZ); cuadro(h, 4, 1, 1); }); cuadro(a, on ? 5.5 : 4.5, on, tipoN(s) === 'sua'); }));
}
/* las referencias a los nodos se guardan por posición, porque deshacer y rehacer cambian los objetos */
const refN = () => S.ns.map(s => [trs(S.nit).indexOf(s.path), s.index]), vuelveN = ix => { const q = trs(S.nit); S.ns = ix.map(([a, b]) => q[a] && q[a].segments[b]).filter(Boolean); panel(); pinta(); };
const commitN = () => { const ix = refN(); commit(); vuelveN(ix); };
function hazN(t) {
  if (!S.ns.length) return; suelta(S.nit);
  S.ns.forEach(s => { if (t === 'esq') { s.handleIn = C0; s.handleOut = C0; } else { const a = s.previous || s, b = s.next || s, d = b.point.subtract(a.point); if (d.isZero()) return; const u = d.normalize(); s.handleIn = u.multiply(-s.point.getDistance(a.point) / 3); s.handleOut = u.multiply(s.point.getDistance(b.point) / 3); } }); commitN();
}
function borraN() {
  suelta(S.nit); const it = S.nit; S.ns.slice().forEach(s => s.remove()); S.ns = [];
  trs(it).slice().forEach(p => { if (p.segments.length < 2) p.remove(); }); if (!it.parent || (it instanceof CompoundPath && !it.children.length)) { it.remove(); S.sel = []; S.nit = null; } commit();
}
function cortaN() {
  const s = S.ns[0]; if (!s) return; if (S.nit instanceof CompoundPath) return aviso('Separa antes la forma con Trazado y Separar piezas.'); suelta(S.nit); const p = s.path;
  if (p.closed) p.splitAt(p.getOffsetOf(s.point)); else if (s.index > 0 && s.index < p.segments.length - 1) { const q = p.splitAt(s.location); if (q) q.data = {id: nid()}; } S.ns = []; commit();
}

/* ================= pluma ================= */
function dibPluma() {
  const p = pen.p, u = p.lastSegment; if (!u) return; trz(p, AZ, 1.6);
  if (!op && !T) { const g = new Path({insert: false}); g.add(u.clone()); g.add(pen.q || punt); ox.save(); ox.globalAlpha = .6; trz(g, AZ, 1.2); ox.restore(); }
  p.segments.forEach((s, i) => { const a = p2s(s.point), f = i === p.segments.length - 1; if (f || i === 0) ['handleIn', 'handleOut'].forEach(k => { if (!s[k].isZero()) { const h = p2s(s.point.add(s[k])); linea(a, h, AZ); cuadro(h, 3.5, 1, 1); } }); cuadro(a, 4.5, f); });
  if (pen.cierra) { const a = p2s(p.firstSegment.point); ox.beginPath(); ox.arc(a.x, a.y, 10, 0, 7); ox.strokeStyle = MG; ox.lineWidth = 2; ox.stroke(); }
}
function finPluma(anula, cierra) {
  if (!pen) return; const p = pen.p, sigue = pen.sigue; pen = null; sg = [];
  if (sigue && anula) return pon(S.h[S.hi]); if (anula || p.segments.length < 2) { p.remove(); return sel([]); }
  if (cierra) { p.closed = true; if (!sigue) { estilo(p); if (!p.fillColor && !p.strokeColor) p.fillColor = '#1F2433'; } } else if (!sigue) estilo(p, 1);
  S.sel = [p]; commit();
}
const ang45 = (a, b) => { const v = b.subtract(a), g = Math.round(v.angle / 45) * 45; return a.add(new Point({length: v.length, angle: g})); };

/* ================= herramientas ================= */
const TOOLS = [
  ['sel', 'Selección', 'V', '<path d="M6 3l12 9-6 1.4L9 19z"/>', 'Pulsa un objeto para elegirlo. Arrastra para moverlo y tira de las esquinas para cambiar su tamaño. Doble clic entra en un grupo o edita un texto.'],
  ['nod', 'Nodos', 'N', '<path d="M5 18C7 9 13 6 19 6"/><path d="M2.500 16h5v5h-5zM16.500 3.500h5v5h-5z" fill="#fff" stroke="#343A56"/>', 'Arrastra nodos y tiradores. Doble clic en la línea añade un nodo. Doble clic en un nodo lo hace suave o de esquina.'],
  ['plu', 'Pluma', 'P', '<path d="M4 20l3-9 7-6 5 5-6 7z"/><path d="M4 20l6.700-6.700"/><circle cx="11.600" cy="12.400" r="1.200"/>', 'Clic para una esquina. Clic y arrastra para una curva. Pulsa el primer nodo para cerrar o Intro para dejarla abierta.'],
  ['lap', 'Lápiz', 'L', '<path d="M4 20l1.200-4.500L16 4.700a1.800 1.800 0 0 1 2.600 0l.7.7a1.800 1.800 0 0 1 0 2.600L8.500 18.800z"/><path d="M14 7l3 3"/>', 'Dibuja a mano alzada. Al soltar, la línea se alisa con pocos nodos.'],
  ['pin', 'Pincel', 'B', '<path d="M20 4c-5 2-9 6-11 10l2 2c4-2 8-6 9-12z"/><path d="M9 14c-3 0-3 3-5 5 3 1 7 0 7-3"/>', 'Pinta un trazo que engorda y adelgaza. Con lápiz digital responde a la presión.'],
  ['lin', 'Línea', '', '<path d="M5 19L19 5"/>', 'Arrastra para trazar una recta. Con Mayús sale a 45 grados.'],
  ['rect', 'Rectángulo', 'R', '<rect x="4" y="6" width="16" height="12" rx="1"/>', 'Arrastra para dibujar. Con Mayús sale un cuadrado. Con Alt crece desde el centro.'],
  ['elip', 'Elipse', 'E', '<ellipse cx="12" cy="12" rx="9" ry="7"/>', 'Arrastra para dibujar. Con Mayús sale un círculo. Con Alt crece desde el centro.'],
  ['form', 'Más formas', 'F', '<path d="M12 3l2.600 5.600 6 .7-4.500 4.100 1.200 6L12 16.400 6.700 19.400l1.200-6L3.400 9.300l6-.7z"/>', 'Elige la forma en el panel y arrastra en la hoja. Con Mayús mantiene la proporción.'],
  ['txt', 'Texto', 'T', '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', 'Pulsa en la hoja y escribe. Si arrastras, sale una caja y el texto salta de línea solo.'],
  ['cue', 'Cuentagotas', 'I', '<path d="M13 6l5 5M14 9l-8 8-2 3 3-2 8-8M15 5l1.500-1.500a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L19 9z"/>', 'Pulsa un objeto para copiar su color y su trazo a lo que tengas seleccionado.'],
  ['man', 'Mover la vista', 'H', '<path d="M12 3v18M3 12h18M12 3L9.500 5.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/>', 'Arrastra para mover la hoja. También con la barra espaciadora o con dos dedos.']
];
const ic = p => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
function herr(t) {
  if (pen && t !== 'plu') finPluma(); cierraTxt(); S.tool = t; S.ns = []; S.nit = null; $('#pist').textContent = t === 'rec' ? 'Pulsa sobre el color que quieras quitar o repasa con el pincel. Pulsa Esc cuando termines.' : TOOLS.find(x => x[0] === t)[4]; if (t === 'nod' && S.sel[0]) ponNodos(S.sel[0]);
  $$('#tb [data-h]').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === t)); cursor(); panel(); pinta();
}
function cursor(c) { ov.style.cursor = c || (espacio || S.tool === 'man' ? 'grab' : S.tool === 'sel' || S.tool === 'nod' ? 'default' : S.tool === 'txt' ? 'text' : 'crosshair'); }
function barraH() {
  $('#tb').innerHTML = TOOLS.map(t => `<button data-h="${t[0]}" aria-pressed="false" aria-label="${t[1]}" title="${t[1]}${t[2] ? ' (' + t[2] + ')' : ''}">${ic(t[3])}</button>`).join('') + '<button class="pint" id="pint" aria-label="Cambiar entre relleno y trazo" title="Relleno y trazo"><i style="left:14px;top:14px" id="pS"></i><i style="left:3px;top:3px" id="pF"></i></button>';
  $$('#tb [data-h]').forEach(b => { b.onclick = () => herr(b.dataset.h); }); $('#pint').onclick = () => { S.pt = S.pt === 'fill' ? 'stroke' : 'fill'; S.tab = 'dis'; $('#pn').classList.add('ab'); panel(); pinta(); };
}
function muestras() { const f = p => p.t === 'no' ? 'linear-gradient(to top right,#fff 45%,#d22 45%,#d22 55%,#fff 55%)' : p.t === 'liso' ? p.c : 'linear-gradient(90deg,' + p.st.map(s => s.c).join(',') + ')'; const a = $('#pF'), b = $('#pS'); a.style.background = f(S.est.fill); b.style.background = f(S.est.stroke); a.style.zIndex = S.pt === 'fill' ? 2 : 1; b.style.zIndex = S.pt === 'fill' ? 1 : 2; }
const mete = i => { padre().addChild(i); if (!i.data.id) i.data = {...i.data, id: nid()}; return i; };
const libre = () => { if (!S.capa.visible || S.capa.locked) { aviso('La capa activa está oculta o bloqueada.'); return false; } return true; };

/* ---- operaciones con el puntero ---- */
function opMover(p0, alt) {
  let L = S.sel, v = C0, ya = false, copia1 = false; const b = bb(L), lin = lineas(L);
  return {k: 'mov', move(e, p) {
    let d = p.subtract(p0); if (!ya && d.length * z() < 3) return; if (alt && !copia1) { copia1 = true; L = duplica(0); }
    ya = true; if (e.shiftKey) d = Math.abs(d.x) > Math.abs(d.y) ? new Point(d.x, 0) : new Point(0, d.y);
    const q = iman(b.topLeft.add(d), lin, [[0, b.width / 2, b.width], [0, b.height / 2, b.height]]).subtract(b.topLeft); mover(L, q.subtract(v)); v = q; pinta();
  }, end() { if (ya) commit(); }, cancel() { if (copia1) { L.forEach(i => i.remove()); S.sel = []; } else mover(L, v.multiply(-1)); }};
}
function opCaja(a) {
  const it = S.sel[0]; pliega(it); const d0 = it.data, an0 = d0.txt.an; let p0 = null, ya = false;
  const pon1 = (an, dx) => { const i = S.sel[0]; i.data = {...d0, txt: {...d0.txt, an}, m: [...d0.m.slice(0, 4), d0.m[4] + dx, d0.m[5]]}; rehace(i); };
  return {k: 'esc', move(e, p) { if (!p0) p0 = p; ya = true; const an = Math.max(d0.txt.s, an0 + (p.x - p0.x) * a[0]); pon1(an, a[0] < 0 ? an0 - an : 0); }, end() { if (ya) commit(); }, cancel() { pon1(an0, 0); }};
}
function opEscala(a) {
  const u = S.sel[0]; if (S.sel.length === 1 && esT(u) && u.data.txt.an && !a[1] && Math.abs(u.data.m[1]) < 1e-6 && u.data.m[0] > 0) return opCaja(a);
  const L = S.sel, b = bb(L), lin = lineas(L), prop0 = L.every(i => esR(i) || esT(i) || esG(i)), as = new Point(b.center.x + a[0] * b.width / 2, b.center.y + a[1] * b.height / 2); let pm = new Matrix(), ya = false, p0 = null;
  const pon1 = m => { const dl = m.appended(pm.inverted()); L.forEach(i => xf(i, dl)); pm = m; };
  return {k: 'esc', move(e, p) {
    if (!p0) p0 = p; ya = true; const q = iman(as.add(p.subtract(p0)), lin), c = e.altKey ? b.center : new Point(b.center.x - a[0] * b.width / 2, b.center.y - a[1] * b.height / 2);
    const g = (v, n, o) => { const r = Math.abs(n - o) < 1e-6 ? 1 : (v - o) / (n - o); return Math.abs(r) < .004 ? .004 : r; }; let x = a[0] ? g(q.x, as.x, c.x) : 1, y = a[1] ? g(q.y, as.y, c.y) : 1;
    if (e.shiftKey !== prop0 && a[0] && a[1]) { const k = Math.max(Math.abs(x), Math.abs(y)); x = k * Math.sign(x); y = k * Math.sign(y); }
    pon1(new Matrix().scale(x, y, c)); pinta();
  }, end() { if (ya) { cuadra(L); commit(); } }, cancel() { pon1(new Matrix()); }};
}
function opGira(p0) {
  const L = S.sel, c = bb(L).center, a0 = p0.subtract(c).angle; let pa = 0; const pon1 = a => { const m = new Matrix().rotate(a - pa, c); L.forEach(i => xf(i, m)); pa = a; };
  const o = {k: 'gir', a: 0, move(e, p) { let a = p.subtract(c).angle - a0; a = ((a + 540) % 360) - 180; if (e.shiftKey) a = Math.round(a / 15) * 15; else if (Math.abs(a / 45 - Math.round(a / 45)) < .03) a = Math.round(a / 45) * 45; o.a = a; pon1(a); pinta(); }, end() { if (pa) { L.forEach(i => sumaGiro(i, pa)); commit(); } }, cancel() { pon1(0); }}; return o;
}
const sumaGiro = (i, a) => { i.data = {...i.data, rot: (((i.data.rot || 0) + a) % 360 + 360) % 360}; };
function opMarco(p0, fin) { const o = {k: 'marco', marco: null, move(e, p) { o.marco = new Rectangle(p0, p); pinta(); }, end(e) { const m = o.marco; fin(m && (m.width * z() > 3 || m.height * z() > 3) ? m : null, e); }, cancel() {}}; return o; }
function opForma(k, p0) {
  const lin = lineas([]), n = k === 'poli' ? S.lados : k === 'estr' ? S.puntas : k === 'sector' ? 90 : 3; p0 = iman(p0, lin); let it = null;
  return {k: 'crea', move(e, p) {
    p = iman(p, lin); let w = p.x - p0.x, h = p.y - p0.y; if (e.shiftKey) { const m = Math.max(Math.abs(w), Math.abs(h)); w = m * (Math.sign(w) || 1); h = m * (Math.sign(h) || 1); }
    if (Math.abs(w * z()) < 2 && Math.abs(h * z()) < 2) return; let x = p0.x, y = p0.y; if (e.altKey) { x -= w; y -= h; w *= 2; h *= 2; } if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
    if (it) it.remove(); const s = {k, w: Math.max(w, .1), h: Math.max(h, .1)}; if (PARAM[k]) s.n = n; it = FORMA[k][1](s); it.data = {shape: s, m: [1, 0, 0, 1, x, y], id: nid()}; it.translate(new Point(x, y)); mete(it); estilo(it, k === 'espi'); S.sel = [it]; pinta();
  }, end() { if (it) { commit(); herr('sel'); } else sel([]); }, cancel() { if (it) it.remove(); S.sel = []; }};
}
function opLinea(p0) {
  const lin = lineas([]); p0 = iman(p0, lin); let it = null;
  return {k: 'crea', move(e, p) { p = e.shiftKey ? ang45(p0, p) : iman(p, lin); if (it) it.remove(); it = new Path({insert: false}); it.add(p0); it.add(p); it.data = {nom: 'Línea', id: nid()}; mete(it); estilo(it, 1); S.sel = [it]; pinta(); }, end() { if (it && it.length * z() > 3) { commit(); herr('sel'); } else { if (it) it.remove(); sel([]); } }, cancel() { if (it) it.remove(); S.sel = []; }};
}
function opLapiz(p0) {
  const it = new Path({insert: false}); it.add(p0); mete(it); S.sel = []; estilo(it, 1); it.strokeCap = it.strokeJoin = 'round';
  return {k: 'lap', move(e, p) { if (p.getDistance(it.lastSegment.point) * z() > 2) it.add(p); }, end() { if (it.length * z() < 4) { it.remove(); return; } if (it.segments.length > 8 && it.firstSegment.point.getDistance(it.lastSegment.point) * z() < 14) it.closed = true; it.simplify(Math.pow(2.2 / z(), 2) * 2); S.sel = [it]; commit(); }, cancel() { it.remove(); }};
}
function opPincel(p0, e0) {
  const w = S.pin.w, tp = S.pin.t, pts = [], add = (p, e) => pts.push([p, e.pointerType === 'pen' && e.pressure ? .25 + e.pressure * 1.1 : 1]); add(p0, e0); let it = null;
  const hace = fin => {
    const q = new Path({insert: false}); pts.forEach(x => q.add(x[0])); if (pts.length > 2 && fin) q.simplify(Math.pow(2 / z(), 2)); const L = q.length; if (!L) return null;
    if (tp === 'redondo') { q.strokeWidth = w; q.strokeCap = q.strokeJoin = 'round'; return q; }
    const n = Math.max(6, Math.min(120, Math.round(L / (w * .5)))), A = [], B = [], nib = new Point({length: 1, angle: -45});
    for (let i = 0; i <= n; i++) { const t = i / n, p = q.getPointAt(L * t), v = q.getNormalAt(L * t); if (!p || !v) continue; let k = w / 2 * pts[Math.round(t * (pts.length - 1))][1]; k *= tp === 'punta' ? Math.max(.04, Math.pow(Math.sin(Math.PI * (t * .96 + .02)), .7)) : Math.max(.12, Math.abs(v.dot(nib))); A.push(p.add(v.multiply(k))); B.push(p.subtract(v.multiply(k))); }
    const r = new Path({insert: false}); A.concat(B.reverse()).forEach(x => r.add(x)); r.closed = true; if (fin) r.simplify(Math.pow(w * .03, 2)); return r;
  };
  const viste = r => { const c = S.est.fill.t !== 'no' ? S.est.fill : S.est.stroke.t !== 'no' ? S.est.stroke : liso('#1F2433'); ponPint(r, tp === 'redondo' ? 'stroke' : 'fill', c, 1); r.fillRule = 'nonzero'; r.data = {nom: 'Pincelada', id: nid()}; mete(r); };
  return {k: 'pin', move(e, p) { if (p.getDistance(pts[pts.length - 1][0]) * z() < 2) return; add(p, e); if (it) it.remove(); it = hace(0); if (it) viste(it); }, end() { if (it) it.remove(); it = pts.length > 1 ? hace(1) : null; if (it) { viste(it); S.sel = []; commit(); } }, cancel() { if (it) it.remove(); }};
}
const opVista = (sx, sy) => ({k: 'vis', move(e, p, x, y) { P.view.center = P.view.center.subtract(new Point((x - sx) / z(), (y - sy) / z())); sx = x; sy = y; pinta(); }, end() { cursor(); }, cancel() {}});
const opGuia = (g, nueva) => ({k: 'gui', move(e, p) { g.p = px(Math.round(uni(g.o === 'v' ? p.x : p.y))); pinta(); }, end(e, p, x, y) { if (g.o === 'v' ? x < RG : y < RG) S.guias = S.guias.filter(q => q !== g); commit(); }, cancel() { if (nueva) S.guias = S.guias.filter(q => q !== g); }});

function abajoSel(e, p, sp, tol) {
  const g = gradAsas(); if (g) for (const k of [1, 2]) if (g[k].getDistance(sp) < tol + 2) { const it = S.sel[0], q = S.pt + 'Color'; let m = false; return {k: 'gra', move(e2, p2) { m = true; const c = it[q].clone(); if (k === 1) c.origin = p2; else c.destination = p2; it[q] = c; pinta(); }, end() { if (m) commit(); }, cancel() {}}; }
  const b = S.sel.length && bb(); if (b) { if (giro(b).getDistance(sp) < tol + 2) return opGira(p); for (const a of ASAS) if (verAsa(b, a) && asa(b, a).getDistance(sp) < tol) return opEscala(a); }
  let i = coge(p, T ? 12 : 4); if (!i && S.dentro && !S.dentro.bounds.contains(p)) { S.dentro = null; i = coge(p, 4); }
  if (i) { if (e.shiftKey) { sel(S.sel.includes(i) ? S.sel.filter(x => x !== i) : S.sel.concat(i)); return null; } if (!S.sel.includes(i)) sel([i]); return opMover(p, e.altKey); }
  const gu = S.guias.find(q => Math.abs((q.o === 'v' ? p.x : p.y) - q.p) * z() < 5); if (gu) return opGuia(gu);
  return opMarco(p, (m, e2) => {
    if (!m) { if (!e2.shiftKey) sel([]); return; }
    const L = (S.dentro ? S.dentro.children : capas().filter(l => l.visible && !l.locked).flatMap(l => l.children)).filter(q => q.visible && !q.locked && !q.clipMask && (m.contains(q.bounds) || (m.intersects(q.bounds) && !q.bounds.contains(m)))); sel(e2.shiftKey ? [...new Set(S.sel.concat(L))] : L);
  });
}
function abajoNod(e, p, sp, tol) {
  if (S.nit && S.nit.parent) {
    for (const s of S.ns) for (const k of ['handleIn', 'handleOut']) if (!s[k].isZero() && p2s(s.point.add(s[k])).getDistance(sp) < tol) {
      const o = k === 'handleIn' ? 'handleOut' : 'handleIn', sua = tipoN(s) === 'sua'; suelta(S.nit); return {k: 'tir', move(e2, p2) { s[k] = p2.subtract(s.point); if (sua && !e2.altKey && !s[k].isZero()) s[o] = s[k].normalize(s[o].length).multiply(-1); pinta(); }, end: commitN, cancel() {}};
    }
    let mej = null, dm = tol; trs(S.nit).forEach(q => q.segments.forEach(s => { const d = p2s(s.point).getDistance(sp); if (d < dm) { dm = d; mej = s; } }));
    if (mej) {
      if (e.shiftKey) { S.ns = S.ns.includes(mej) ? S.ns.filter(x => x !== mej) : S.ns.concat(mej); panel(); pinta(); return null; } if (!S.ns.includes(mej)) S.ns = [mej]; panel(); pinta();
      const p1 = mej.point.clone(), lin = lineas([S.nit]); let m = false;
      return {k: 'nod', move(e2, p2) { if (!m) { if (p2.subtract(p).length * z() < 3) return; suelta(S.nit); m = true; } let q = p1.add(p2.subtract(p)); q = e2.shiftKey ? ang45(p1, q) : iman(q, lin); const d = q.subtract(mej.point); S.ns.forEach(s => { s.point = s.point.add(d); }); pinta(); }, end() { if (m) commitN(); }, cancel() {}};
    }
  }
  const h = golpe(p, T ? 14 : 5); if (h && h !== S.nit) { S.sel = [h]; ponNodos(h); tomaEstilo(h); menu(); panel(); pinta(); return null; }
  return opMarco(p, m => { S.ns = m ? trs(S.nit).flatMap(q => q.segments.filter(s => m.contains(s.point))) : []; if (!m && !h) { S.nit = null; S.sel = []; menu(); } panel(); pinta(); });
}
function abajoPlu(e, p, sp, tol) {
  let q = pen ? pen.q || p : iman(p);
  if (T && pen) { q = iman(p); pen.cierra = pen.p.segments.length > 1 && p2s(pen.p.firstSegment.point).getDistance(sp) < tol; }
  if (!pen) {
    let ex = null; visibles().filter(i => i instanceof Path && !i.closed && !i.locked && !i.layer.locked).forEach(i => { if (p2s(i.lastSegment.point).getDistance(sp) < tol) ex = i; else if (p2s(i.firstSegment.point).getDistance(sp) < tol) { i.reverse(); ex = i; } });
    if (ex) { suelta(ex); sel([ex], 1); pen = {p: ex, sigue: 1}; pinta(); return null; } S.sel = []; pen = {p: mete(new Path({insert: false}))}; menu(); panel();
  } else if (pen.cierra) { const s = pen.p.firstSegment; return {k: 'plu', move(e2, p2) { const v = p2.subtract(s.point); if (v.length * z() < 4) return; s.handleIn = v.multiply(-1); if (!e2.altKey && !s.handleOut.isZero()) s.handleOut = v.normalize(s.handleOut.length); pinta(); }, end() { finPluma(false, true); }, cancel() {}}; }
  if (e.shiftKey && pen.p.lastSegment) q = ang45(pen.p.lastSegment.point, q); const s = pen.p.add(q); sg = []; pinta();
  return {k: 'plu', move(e2, p2) { let v = p2.subtract(q); if (v.length * z() < 4) return; if (e2.shiftKey) v = ang45(C0, v); s.handleOut = v; if (!e2.altKey) s.handleIn = v.multiply(-1); pinta(); }, end() { menu(); }, cancel() { s.remove(); if (pen && !pen.p.segments.length) { pen.p.remove(); pen = null; } }};
}
function abajo(e) {
  if (e.button === 2) return null; ov.focus({preventScroll: true}); T = e.pointerType === 'touch'; const [sx, sy] = xy(e), p = s2p(sx, sy), sp = new Point(sx, sy), tol = T ? 18 : 9, t = S.tool; punt = p; cierraPop();
  if ($('#edTxt')) { cierraTxt(); if (t === 'txt') { herr('sel'); return null; } }
  if (e.button === 1 || espacio || t === 'man') { cursor('grabbing'); return opVista(sx, sy); }
  if (S.reglas && (sx < RG || sy < RG)) { if (sx < RG && sy < RG) return null; const g = {o: sx < RG ? 'v' : 'h', p: -1e6}; S.guias.push(g); return opGuia(g, 1); }
  if (t === 'rec') return abajoRec(e, p); if (t === 'sel') return abajoSel(e, p, sp, tol); if (t === 'nod') return abajoNod(e, p, sp, tol);
  if (t === 'cue') { const h = golpe(p, 5); if (!h || !(h instanceof PathItem)) return null; const L = S.sel; tomaEstilo(h); if (L.length && !L.includes(h)) { L.forEach(i => vect(i).forEach(v => estilo(v))); commit(); } else panel(); return null; }
  if (!libre()) return null;
  if (t === 'txt') { const i = coge(p, 5); if (esT(i)) { sel([i]); editaTxt(i); return null; } sel([], 1); return opMarco(p, m => { if (m && m.width * z() > 24) nuevoTxt(m.topLeft, null, m.width); else nuevoTxt(p); }); }
  if (t === 'plu') return abajoPlu(e, p, sp, tol); if (t === 'lap') return opLapiz(p); if (t === 'pin') return opPincel(p, e); if (t === 'lin') return opLinea(p);
  return opForma(t === 'form' ? S.forma : t, p);
}
const xy = e => { const r = ov.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const dedos = new Map(); let pel = null; const dosD = () => { const [a, b] = [...dedos.values()]; return {d: Math.hypot(a[0] - b[0], a[1] - b[1]), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]}; };
ov.addEventListener('pointerdown', e => {
  e.preventDefault(); try { ov.setPointerCapture(e.pointerId); } catch (x) {}
  if (e.pointerType === 'touch') { dedos.set(e.pointerId, xy(e)); if (dedos.size === 2) { if (op) { op.cancel(); op = null; sg = []; } pel = dosD(); pinta(); return; } if (dedos.size > 2) return; }
  if (!op) op = abajo(e);
});
ov.addEventListener('pointermove', e => {
  const [x, y] = xy(e); if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [x, y]);
  if (pel) { if (dedos.size !== 2) return; const n = dosD(); P.view.center = P.view.center.subtract(new Point((n.c[0] - pel.c[0]) / z(), (n.c[1] - pel.c[1]) / z())); if (pel.d > 5) zoomEn(n.c[0], n.c[1], n.d / pel.d); pel = n; return; }
  const p = s2p(x, y), s = new Point(x, y); punt = p; pinta(); if (op) { op.move(e, p, x, y); return; }
  if (S.tool === 'plu') { if (pen) { pen.cierra = pen.p.segments.length > 1 && p2s(pen.p.firstSegment.point).getDistance(s) < 10; let q = iman(p); if (e.shiftKey) { q = ang45(pen.p.lastSegment.point, p); sg = []; } pen.q = q; } }
  else if (S.tool === 'sel' && S.sel.length && !espacio) { const b = bb(); if (giro(b).getDistance(s) < 11) return cursor('alias'); const a = ASAS.find(k => verAsa(b, k) && asa(b, k).getDistance(s) < 9); cursor(a ? (a[0] * a[1] > 0 ? 'nwse-resize' : a[0] * a[1] < 0 ? 'nesw-resize' : a[0] ? 'ew-resize' : 'ns-resize') : null); }
});
function arriba(e) { dedos.delete(e.pointerId); if (pel) { if (!dedos.size) pel = null; return; } if (!op) return; const [x, y] = xy(e), o = op; op = null; sg = []; if (e.type === 'pointercancel') o.cancel(); else o.end(e, s2p(x, y), x, y); pinta(); }
ov.addEventListener('pointerup', arriba); ov.addEventListener('pointercancel', arriba);
ov.addEventListener('dblclick', e => {
  const [x, y] = xy(e), p = s2p(x, y), sp = new Point(x, y);
  if (S.tool === 'plu' && pen) { const g = pen.p.segments; if (g.length > 1 && g[g.length - 1].point.getDistance(g[g.length - 2].point) * z() < 4) g[g.length - 1].remove(); return finPluma(); }
  if (S.tool === 'nod' && S.nit) {
    let n = null, m = null; trs(S.nit).forEach(q => q.segments.forEach(s => { if (p2s(s.point).getDistance(sp) < 9) n = s; })); if (n) { S.ns = [n]; return hazN(tipoN(n) === 'sua' ? 'esq' : 'sua'); }
    trs(S.nit).forEach(q => { const l = q.getNearestLocation(p); if (l && (!m || l.distance < m.distance)) m = l; }); if (m && m.distance * z() < 9) { suelta(S.nit); const s = m.path.divideAt(m); if (s) { S.ns = [s]; commitN(); } } return;
  }
  if (S.tool === 'sel') { const i = coge(p, 4); if (!i) return; if (esT(i)) { sel([i]); editaTxt(i); } else if (esG(i)) { S.dentro = i; aviso('Dentro del grupo. Pulsa Esc para salir.'); sel([coge(p, 4)]); } else if (i instanceof PathItem) { sel([i]); herr('nod'); } }
});
ov.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = xy(e); if (e.shiftKey && !e.ctrlKey) { P.view.center = P.view.center.add(new Point((e.deltaX || e.deltaY) / z(), 0)); pinta(); } else zoomEn(x, y, Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? .01 : .003))); }, {passive: false});
ov.addEventListener('contextmenu', e => { e.preventDefault(); if (pen) return; const [x, y] = xy(e), i = coge(s2p(x, y), 5); if (i && !S.sel.includes(i)) sel([i]); abrePop(MENUS.obj(), e.clientX, e.clientY); });

/* ================= editar texto ================= */
async function nuevoTxt(p, texto, an) {
  const t = {t: texto || (an ? 'Escribe aquí el texto de la caja' : 'Texto'), ...S.txt}; if (!an && t.al === 'just') t.al = 'left'; if (an) { t.an = an; t.s = Math.min(t.s, Math.max(S.doc.h / 60, an / 9)); p = p.add(new Point(0, t.s)); } try { await fuente(t.f, t.b); } catch (e) { return; }
  const i = haceTxt(t); i.data = {txt: t, m: [1, 0, 0, 1, p.x, p.y], id: nid()}; i.translate(p); mete(i); estilo(i); i.strokeColor = null; if (!i.fillColor) i.fillColor = '#1F2433'; sel([i]); if (texto) commit(); else editaTxt(i, 1); return i;
}
function editaTxt(i, nuevo) {
  cierraTxt(); const e = document.createElement('div'); e.id = 'edTxt'; e.innerHTML = '<label class="sr" for="edT">Escribe el texto</label><textarea id="edT"></textarea><div><span>Intro salta de línea</span><button class="b pri" type="button">Listo</button></div>'; e._ini = nuevo ? null : i.data.txt.t; lz.appendChild(e);
  const b = p2s(i.bounds.bottomLeft); e.style.left = Math.max(RG + 4, Math.min(lz.clientWidth - 290, b.x)) + 'px'; e.style.top = Math.max(RG + 4, Math.min(lz.clientHeight - 140, b.y + 14)) + 'px';
  const ta = $('#edT'); ta.value = i.data.txt.t; ta.oninput = () => { const x = S.sel[0]; if (!esT(x)) return; x.data = {...x.data, txt: {...x.data.txt, t: ta.value}}; rehace(x); }; ta.onkeydown = q => { q.stopPropagation(); if (q.key === 'Escape') { cierraTxt(); ov.focus(); } };
  $('button', e).onclick = () => { cierraTxt(); herr('sel'); ov.focus(); }; ta.focus(); ta.select(); setTimeout(() => { if (ta.isConnected && document.activeElement !== ta) { ta.focus(); ta.select(); } }, 40);
}
function cierraTxt(calla) {
  const e = $('#edTxt'); if (!e) return; const ini = e._ini; e.remove(); if (calla) return; const i = S.sel[0]; if (!esT(i)) return;
  if (!i.data.txt.t.trim()) { i.remove(); S.sel = []; if (ini == null) { menu(); panel(); pinta(); return; } } if (i.data.txt.t !== ini) commit();
}
async function cambiaTxt(o, fin) {
  Object.assign(S.txt, o); delete S.txt.an; const t0 = S.sel.filter(esT); for (const i of t0) { const t = {...i.data.txt, ...o}; try { await fuente(t.f, t.b); } catch (e) { return; } }
  S.sel.filter(esT).forEach(i => { i.data = {...i.data, txt: {...i.data.txt, ...o}}; rehace(i); }); if (fin && t0.length) commit(); else { pinta(); if (fin) panel(); }
}

/* ================= imágenes ================= */
function cargaImg(id, src, alfa) { return new Promise((ok, ko) => { const e = new Image(); e.onload = () => { IMG[id] = {src, el: e, alfa}; ok(IMG[id]); }; e.onerror = ko; e.src = src; }); }
const hayAdj = a => !!a && !!(a.br || a.co || a.sa || a.gr || a.du || a.en || a.mk);
async function meteImagen(file) {
  if (!libre()) return;
  try {
    const url = URL.createObjectURL(file), e = await new Promise((ok, ko) => { const q = new Image(); q.onload = () => ok(q); q.onerror = ko; q.src = url; }), k = Math.min(1, 1800 / Math.max(e.naturalWidth, e.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(e.naturalWidth * k); c.height = Math.round(e.naturalHeight * k); const x = c.getContext('2d'); x.drawImage(e, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    let alfa = false; if (!/jpe?g/i.test(file.type)) { const d = x.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 40) if (d[i] < 250) { alfa = true; break; } }
    const id = 'i' + Date.now().toString(36) + (S.id++), g = await cargaImg(id, c.toDataURL(alfa ? 'image/png' : 'image/jpeg', .88), alfa), r = new Raster({insert: false}); r.setImage(g.el); r.data = {img: id, id: nid()}; r.scale(Math.min(S.doc.w * .8 / c.width, S.doc.h * .8 / c.height)); r.position = hoja().center; mete(r); S.sel = [r]; commit(); herr('sel');
  } catch (e) { console.error(e); aviso('No se ha podido leer esa imagen.'); }
}
/* color y enfoque primero, recorte después. El paso intermedio se guarda porque al borrar con el pincel se usa en cada movimiento */
function ajusta(r, soloBase) {
  const g = IMG[r.data.img], a = r.data.adj || {}; if (!g) return; const m = r.matrix.clone(), kb = JSON.stringify([r.data.img, a.br || 0, a.co || 0, a.sa || 0, a.gr || 0, a.du || 0, a.en || 0]); let c;
  if (baseC && baseC.k === kb) c = baseC.c; else { c = colorea(g, a); baseC = {k: kb, c}; } if (soloBase) return c;
  if (!hayAdj(a)) r.setImage(g.el); else r.setImage(a.mk && MASK[a.mk] ? conM(c, lienzoM(MASK[a.mk])) : c); r.matrix = m; pinta();
}
function colorea(g, a) {
  const c = document.createElement('canvas'); c.width = g.el.naturalWidth; c.height = g.el.naturalHeight; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(g.el, 0, 0); if (!(a.br || a.co || a.sa || a.gr || a.du)) return enfoca(c, a.en || 0);
  const d = x.getImageData(0, 0, c.width, c.height), q = d.data, br = (a.br || 0) * 1.6, co = Math.pow(1 + (a.co || 0) / 100, 1.6), sa = a.gr ? 0 : 1 + (a.sa || 0) / 100, h = s => { const k = new Color(s); return [k.red * 255, k.green * 255, k.blue * 255]; }, A = a.du && h(a.du[0]), B = a.du && h(a.du[1]);
  for (let i = 0; i < q.length; i += 4) { const l = .299 * q[i] + .587 * q[i + 1] + .114 * q[i + 2]; let v0 = (l + (q[i] - l) * sa - 128) * co + 128 + br, v1 = (l + (q[i + 1] - l) * sa - 128) * co + 128 + br, v2 = (l + (q[i + 2] - l) * sa - 128) * co + 128 + br; if (A) { const t = Math.max(0, Math.min(1, (.299 * v0 + .587 * v1 + .114 * v2) / 255)); v0 = A[0] + (B[0] - A[0]) * t; v1 = A[1] + (B[1] - A[1]) * t; v2 = A[2] + (B[2] - A[2]) * t; } q[i] = v0; q[i + 1] = v1; q[i + 2] = v2; }
  x.putImageData(d, 0, 0); return enfoca(c, a.en || 0);
}
const guion = u => guion[u] || (guion[u] = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete guion[u]; ko(new Error(u)); }; document.head.appendChild(s); }));
const vectDe = g => { const o = []; (function f(i) { if (i instanceof PathItem) o.push(i); else if (i.children) i.children.slice().forEach(f); })(g); return o; };
async function vectoriza(n, blanco, det) {
  const r = S.sel[0]; if (!esR(r)) return; aviso('Vectorizando…'); await guion('lib/imagetracer.js'); await new Promise(q => setTimeout(q, 40));
  const im = r._image || r._canvas, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, 700 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  const s = window.ImageTracer.imagedataToSVG(x.getImageData(0, 0, c.width, c.height), {numberofcolors: n, colorsampling: 2, pathomit: det ? 6 : 24, ltres: det ? .7 : 1.5, qtres: det ? .7 : 1.5, blurradius: det ? 0 : 2, blurdelta: 40, strokewidth: 0, viewbox: true, colorquantcycles: 4}), g = P.project.importSVG(s, {insert: false, expandShapes: true, applyMatrix: true}), G = new Group({insert: false});
  vectDe(g).forEach(p => { const q = p.fillColor; if (p.clipMask || !q || Math.abs(p.area) < 4 || (blanco && lum(hex(q)) > .85)) return; p.fillColor = rgba(hex(q)); p.strokeColor = blanco ? null : rgba(hex(q)); p.strokeWidth = blanco ? 0 : .6; p.data = {}; G.addChild(p); });
  if (!G.children.length) return aviso('No ha salido ninguna forma. Prueba con más colores.'); const m = r.matrix; xf(G, new Matrix(m.a / k, m.b / k, m.c / k, m.d / k, m.tx, m.ty).translate(new Point(-c.width / 2, -c.height / 2))); G.data = {nom: 'Vectorizado', id: nid()}; r.replaceWith(G); S.sel = [G]; commit(); aviso('Hecho. Son ' + G.children.length + ' formas que puedes editar.');
}
/* cada texto de un SVG pasa a ser un texto del programa, con la tipografía propia más parecida */
const parecida = (f, w) => { f = String(f || '').toLowerCase(); const d = D.FUENTES.find(x => f.includes(x[1].toLowerCase())); if (/arial black|impact/.test(f) && !/inter/.test(f)) return ['archivo-black', 0]; return [d ? d[0] : /mono|courier/.test(f) ? 'space-mono' : /times|georgia|garamond|(^|[^-])serif/.test(f) && !/sans/.test(f) ? 'lora' : 'inter', +w >= 600 || w === 'bold' || w === 'bolder' ? 1 : 0]; };
async function entraSVG(t, tal) {
  if (!libre()) return;
  try {
    const x = new DOMParser().parseFromString(t, 'image/svg+xml'); if (x.querySelector('parsererror')) throw new Error('svg'); x.querySelectorAll('script,foreignObject,image').forEach(e => e.remove());
    const g = P.project.importSVG(x.documentElement, {insert: false, expandShapes: true, applyMatrix: true}), G = new Group({insert: false}), tx = []; (g.children ? g.children.slice() : [g]).forEach(i => { if (i.clipMask) i.remove(); else G.addChild(i); });
    (function limpia(i) { i.data = {}; i.name = null; if (i instanceof P.SymbolItem) return i.remove(); if (i instanceof P.PointText) return i.content.trim() ? tx.push(i) : i.remove(); if (i instanceof CompoundPath) return; if (i.children) i.children.slice().forEach(limpia); })(G);
    await Promise.all(tx.map(i => fuente(...parecida(i.fontFamily, i.fontWeight)))); tx.forEach(i => {
      const [f, b] = parecida(i.fontFamily, i.fontWeight), d = {t: i.content, f, b, s: i.fontSize, al: i.justification || 'left', ls: 0, lh: 1.2}, m = i.matrix, q = haceTxt(d); q.data = {txt: d, m: M6(m)}; q.transform(m); const an = i.fillColor ? i.fillColor.clone() : new Color('#000'); q.fillColor = an; q.opacity = i.opacity; i.replaceWith(q);
    });
    const b = G.bounds; if (!vectDe(G).length || !(b.width || b.height)) return aviso('Ese SVG no tiene formas que se puedan editar.');
    if (tal) { xf(G, new Matrix().scale(tal)); S.sel = []; const L = G.children.slice(); L.forEach(function f(i) { if (esG(i) && !i.clipped) return i.children.slice().forEach(f); mete(i); }); cuadra(L.filter(i => i.parent)); return commit(); }
    const k = Math.min(S.doc.w * .85 / Math.max(b.width, .1), S.doc.h * .85 / Math.max(b.height, .1)); if (k < 1 || Math.max(b.width, b.height) < 60) xf(G, new Matrix().scale(k)); mover([G], hoja().center.subtract(G.bounds.center));
    let u = G; while (esG(u) && u.children.length === 1 && !u.clipped) u = u.children[0]; mete(u); if (u === G) G.data = {...G.data, nom: 'SVG importado'}; S.sel = [u]; commit(); herr('sel');
  } catch (e) { console.error(e); aviso('No se ha podido leer ese SVG.'); }
}
async function entra(f) {
  if (!f) return; if (/\.(creadis|json)$/i.test(f.name)) { try { await carga(await f.text()); aviso('Diseño abierto'); } catch (e) { console.error(e); aviso('Ese archivo no es un diseño de CreaStudio.'); } }
  else if (/svg/i.test(f.type) || /\.svg$/i.test(f.name)) await entraSVG(await f.text()); else if (/^image\//.test(f.type)) await meteImagen(f); else aviso('Ese tipo de archivo no se puede abrir aquí.');
}

/* ================= órdenes ================= */
function renueva(i) { i.data = {...i.data, id: nid()}; if (esG(i)) i.children.forEach(renueva); return i; }
const orden = L => L.slice().sort((a, b) => a.isBelow(b) ? -1 : 1);
function duplica(d) { const L = orden(S.sel).map(i => renueva(i.clone({insert: false}))); let a = orden(S.sel).pop(); L.forEach(c => { c.insertAbove(a); a = c; }); if (d) mover(L, new Point(d, d)); S.sel = L; return L; }
function borra() { if (S.tool === 'nod' && S.ns.length) return borraN(); if (!S.sel.length) return; S.sel.forEach(i => i.remove()); const g = S.dentro; if (g && !g.children.some(c => !c.clipMask)) { g.remove(); S.dentro = null; } S.sel = []; S.nit = null; commit(); di('Borrado'); }
function copia() { if (!S.sel.length) return; clip = orden(S.sel).map(i => i.clone({insert: false})); di('Copiado'); }
function pega() { if (!clip.length || !libre()) return; mover(clip, new Point(12 / z(), 12 / z())); S.sel = clip.map(c => { const n = renueva(c.clone({insert: false})); padre().addChild(n); return n; }); commit(); }
function agrupa() { if (S.sel.length < 2) return; const L = orden(S.sel), g = new Group({insert: false}); g.insertAbove(L[L.length - 1]); g.addChildren(L); g.data = {id: nid()}; S.sel = [g]; commit(); }
function desagrupa() {
  const o = []; S.sel.forEach(g => { if (!esG(g)) return o.push(g); const L = g.children.slice(); L.forEach(c => { if (c.clipMask) { c.clipMask = false; const {mk, ...d} = c.data; c.data = d; if (mk && mk.t !== 'no') ponPint(c, 'fill', mk, 1); else { c.strokeColor = '#5C6175'; c.strokeWidth = S.est.sw || 1; } } c.insertBelow(g); o.push(c); }); g.remove(); }); S.dentro = null; S.sel = o; commit();
}
/* une todas las formas de un objeto en una sola, sin insertarla */
function une(i) { let r = null; vect(i).forEach(v => { const c = v.clone({insert: false}); trs(c).forEach(k => k.closePath()); c.fillRule = 'nonzero'; r = r ? r.unite(c, {insert: false}) : c; }); return r; }
function recorta() {
  if (S.sel.length < 2) return; const L = orden(S.sel), m = L.pop(); let f = m; if (!(m instanceof PathItem)) { if (!vect(m).length) return aviso('Arriba tiene que quedar una forma, no una imagen.'); f = une(m); f.data = {id: nid()}; m.remove(); }
  const g = new Group({insert: false}); g.insertAbove(L[L.length - 1]); f.data = {...f.data, mk: leePint(f, 'fill')}; g.addChildren([f, ...L]); f.clipMask = true; g.data = {id: nid(), nom: 'Recorte'}; S.sel = [g]; commit();
}
function ordena(k) {
  const L = orden(S.sel); if (k === 'frente') L.forEach(i => i.bringToFront()); if (k === 'fondo') L.slice().reverse().forEach(i => { i.sendToBack(); const m = i.parent.children.find(c => c.clipMask); if (m) m.sendToBack(); });
  if (k === 'sube') L.slice().reverse().forEach(i => { const n = i.nextSibling; if (n && !L.includes(n)) i.insertAbove(n); }); if (k === 'baja') L.forEach(i => { const n = i.previousSibling; if (n && !n.clipMask && !L.includes(n)) i.insertBelow(n); }); commit();
}
function alinea(k) { if (!S.sel.length) return; const r = S.sel.length > 1 ? bb() : hoja(); S.sel.forEach(i => { const b = i.bounds, v = {iz: [r.left - b.left, 0], ch: [r.center.x - b.center.x, 0], de: [r.right - b.right, 0], ar: [0, r.top - b.top], cv: [0, r.center.y - b.center.y], ab: [0, r.bottom - b.bottom]}[k]; mover([i], new Point(v)); }); commit(); }
function reparte(e) { const q = e === 'x' ? 'width' : 'height', L = S.sel.slice().sort((a, b) => a.bounds.center[e] - b.bounds.center[e]), t = bb(), g = (t[q] - L.reduce((n, i) => n + i.bounds[q], 0)) / (L.length - 1); let c = t[e]; L.forEach(i => { const d = c - i.bounds[e]; c += i.bounds[q] + g; mover([i], e === 'x' ? new Point(d, 0) : new Point(0, d)); }); commit(); }
function refleja(e) { if (!S.sel.length) return; const m = new Matrix().scale(e === 'x' ? -1 : 1, e === 'x' ? 1 : -1, bb().center); S.sel.forEach(i => xf(i, m)); commit(); }
function gira(a) { if (!S.sel.length || !a) return; const m = new Matrix().rotate(a, bb().center); S.sel.forEach(i => { xf(i, m); sumaGiro(i, a); }); commit(); }
function limpiaRes(r) { if (r instanceof CompoundPath) { r.children.slice().forEach(c => { if (Math.abs(c.area) < .02) c.remove(); }); if (r.children.length === 1) { const c = r.children[0]; c.remove(); return c; } } return r; }
const hay = v => v && !v.isEmpty() && Math.abs(v.area) > .02, NI = {insert: false};
function boole(k) {
  const L = orden(S.sel).filter(i => vect(i).length); if (L.length < 2) return aviso('Selecciona dos formas o más.'); const F = L.map(une); let R = [];
  if (k === 'divide') { R = [F[0]]; F.slice(1).forEach(f => { const n = []; let q = f; R.forEach(a => { [a.intersect(f, NI), a.subtract(f, NI)].forEach(v => { if (hay(v)) n.push(v); }); q = q.subtract(a, NI); }); if (hay(q)) n.push(q); R = n; }); }
  else R = [F.slice(1).reduce((a, f) => a[k](f, NI), F[0])];
  R = R.filter(hay).map(limpiaRes); if (!R.length) return aviso('El resultado está vacío. Las formas no se tocan.');
  const b = vect(L[0])[0], top = L[L.length - 1]; R.forEach(r => { r.style = b.style; r.fillRule = 'nonzero'; r.opacity = b.opacity; r.data = {id: nid(), nom: {unite: 'Unión', subtract: 'Resta', intersect: 'Intersección', exclude: 'Exclusión', divide: 'Pieza'}[k]}; r.insertAbove(top); }); L.forEach(i => i.remove()); S.sel = R; commit();
}
function enTrazado() { let n = 0; S.sel.forEach(function f(i) { if (esG(i)) return i.children.forEach(f); if (i.data.shape || i.data.txt) { i.data = {id: i.data.id, nom: nombre(i)}; n++; } }); if (n) { commit(); aviso('Ya puedes editar sus nodos'); } }
function separa() {
  const o = []; S.sel.forEach(i => {
    if (!(i instanceof CompoundPath)) return o.push(i); const L = i.children.slice(), may = L.reduce((a, b) => Math.abs(b.area) > Math.abs(a.area) ? b : a), ex = L.filter(c => c.clockwise === may.clockwise), hu = L.filter(c => c.clockwise !== may.clockwise);
    ex.sort((a, b) => Math.abs(a.area) - Math.abs(b.area)).forEach(c => { const h = hu.filter(q => c.bounds.contains(q.bounds)); let r = c.clone(NI); if (h.length) { r = new CompoundPath(NI); r.addChildren([c.clone(NI), ...h.map(q => { hu.splice(hu.indexOf(q), 1); return q.clone(NI); })]); } r.style = i.style; r.fillRule = 'nonzero'; r.data = {id: nid()}; r.insertBelow(i); o.push(r); }); i.remove();
  }); S.sel = o; commit(); aviso(o.length + ' piezas');
}
function simplifica() { let a = 0, b = 0; S.sel.forEach(i => vect(i).forEach(v => { if (esT(v)) return; suelta(v); trs(v).forEach(p => { const n = p.segments.length, c = p.clone(NI); a += n; p.simplify(Math.pow(Math.max(p.bounds.width, p.bounds.height) * .006, 2)); if (!p.segments.length || p.segments.length > n) p.segments = c.segments; b += p.segments.length; }); })); S.ns = []; if (!a) return aviso('Aquí no hay nodos que simplificar.'); commit(); aviso('De ' + a + ' a ' + b + ' nodos'); }
const PO = () => window.PaperOffset || window.PaperOffsetLib || window['paperjs-offset'];
function contorno(d) {
  const R = []; orden(S.sel).forEach(i => {
    const u = une(i); if (!u) return; let r = null; try { r = PO().PaperOffset.offsetStroke(u, Math.abs(d), {join: 'round', cap: 'round', insert: false}); r = d > 0 ? u.unite(r, NI) : u.subtract(r, NI); } catch (e) { console.error(e); } if (!hay(r)) return; r = limpiaRes(r); const m = armonias(S.est.fill.t === 'liso' ? S.est.fill.c : '#343A56')[3][1]; r.fillColor = m[d > 0 ? 3 : 0]; r.strokeColor = null; r.fillRule = 'nonzero'; r.data = {id: nid(), nom: 'Contorno'}; if (d > 0) r.insertBelow(i); else r.insertAbove(i); R.push(r);
  }); if (!R.length) return aviso('No cabe un contorno con esa medida.'); S.sel = R; commit();
}
function trazoForma() {
  const R = []; S.sel.forEach(i => vect(i).forEach(v => {
    if (!v.strokeColor || !v.strokeWidth) return R.push(v); let r = null; try { trs(v).forEach(p => { const q = PO().PaperOffset.offsetStroke(p, v.strokeWidth / 2, {cap: v.strokeCap === 'round' ? 'round' : 'butt', join: v.strokeJoin === 'round' ? 'round' : v.strokeJoin === 'bevel' ? 'bevel' : 'miter', insert: false}); r = r ? r.unite(q, NI) : q; }); } catch (e) { console.error(e); } if (!hay(r)) return;
    r.strokeColor = null; r.fillColor = v.strokeColor; r.fillRule = 'nonzero'; r.data = {id: nid(), nom: 'Trazo'}; r.insertAbove(v); if (v.fillColor) v.strokeColor = null; else v.remove(); R.push(r);
  })); S.sel = R.filter(r => r.parent instanceof Layer || r.parent === S.dentro); commit();
}
function txtCurva() { const t = S.sel.find(esT), c = S.sel.find(i => i !== t && i instanceof PathItem); if (!t || !c) return aviso('Selecciona un texto y un trazado.'); const p = trs(c)[0]; pliega(t); const m = t.data.m, k = Math.hypot(m[0], m[1]); t.data = {...t.data, txt: {...t.data.txt, s: t.data.txt.curva ? t.data.txt.s : t.data.txt.s * k, an: 0, curva: p.pathData, al: p.closed ? 'left' : 'center', ini: 0, sep: 0, inv: false}, m: [1, 0, 0, 1, 0, 0], rot: 0}; c.remove(); S.sel = [t]; rehace(t); commit(); }
function circulo(n, donde, tot) { const L = orden(S.sel), b = bb(), c = donde === 'hoja' ? hoja().center : donde === 'centro' ? b.center : b.bottomCenter, a = tot >= 360 ? 360 / n : tot / (n - 1), R = L.slice(); for (let k = 1; k < n; k++) { const m = new Matrix().rotate(a * k, c); L.forEach(i => { const q = renueva(i.clone(NI)); padre().addChild(q); xf(q, m); R.push(q); }); } S.sel = R; commit(); }
function cuadricula(f, c, gx, gy, med) { const L = orden(S.sel), b = bb(), R = L.slice(); if (f * c * L.length > 1500) return aviso('Son demasiadas copias. Prueba con menos filas o columnas.'); if (f * c < 2) return; for (let y = 0; y < f; y++) for (let x = 0; x < c; x++) { if (!x && !y) continue; const v = new Point(x * (b.width + gx) + (med && y % 2 ? (b.width + gx) / 2 : 0), y * (b.height + gy)); L.forEach(i => { const q = renueva(i.clone(NI)); padre().addChild(q); mover([q], v); R.push(q); }); } S.sel = R; agrupa(); }

/* ================= sombra ================= */
/* la sombra se guarda como dato {c, a, d, g, b}. En pantalla se pinta el objeto aparte y se proyecta. En los archivos se escribe como filtro SVG */
const dibItem = P.Item.prototype.draw, lienzos = []; let nivel = 0;
const desSom = s => [s.d * Math.cos(s.g * Math.PI / 180), s.d * Math.sin(s.g * Math.PI / 180)];
P.Item.prototype.draw = function (ctx, param, ps) {
  const s = this._data && this._data.so; if (!s || param.clip || !this._visible) return dibItem.call(this, ctx, param, ps);
  const W = ctx.canvas.width, H = ctx.canvas.height, t = ctx.getTransform(), k = Math.hypot(t.a, t.b), c = lienzos[nivel] || (lienzos[nivel] = document.createElement('canvas')); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(t); nivel++; try { dibItem.call(this, x, param, ps); } finally { nivel--; }
  const [dx, dy] = desSom(s); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.shadowColor = rgba(s.c, s.a).toCSS(); ctx.shadowBlur = s.b * k; ctx.shadowOffsetX = dx * k; ctx.shadowOffsetY = dy * k; if (this._blendMode !== 'normal') ctx.globalCompositeOperation = this._blendMode; ctx.drawImage(c, 0, 0); ctx.restore();
};
const repinta = () => { P.project._needsUpdate = true; P.view.requestUpdate(); pinta(); };
const conSombra = () => visibles().some(function f(i) { return !!i.data.so || (esG(i) && i.children.some(f)); });
function filtroSombra(i, n) {
  const s = i.data.so; if (!s) return n; const N = (e, a, p) => { const q = document.createElementNS('http://www.w3.org/2000/svg', e); Object.entries(a).forEach(([k, v]) => q.setAttribute(k, v)); if (p) p.appendChild(q); return q; }, r3 = v => +v.toFixed(3), id = 'sombra-' + i.data.id, [dx, dy] = desSom(s), b = i.strokeBounds.expand(2 * (Math.abs(s.d) + s.b * 2 + 4)), g = N('g', {filter: 'url(#' + id + ')'}), f = N('filter', {id, filterUnits: 'userSpaceOnUse', x: r3(b.x), y: r3(b.y), width: r3(b.width), height: r3(b.height), 'color-interpolation-filters': 'sRGB'}, g);
  N('feGaussianBlur', {in: 'SourceAlpha', stdDeviation: r3(s.b / 2), result: 'b'}, f); N('feOffset', {in: 'b', dx: r3(dx), dy: r3(dy), result: 'o'}, f); N('feFlood', {'flood-color': s.c, 'flood-opacity': s.a}, f); N('feComposite', {in2: 'o', operator: 'in', result: 's'}, f); const m = N('feMerge', {}, f); N('feMergeNode', {in: 's'}, m); N('feMergeNode', {in: 'SourceGraphic'}, m);
  if (n.style && n.style.mixBlendMode) { g.style.mixBlendMode = n.style.mixBlendMode; n.style.mixBlendMode = ''; } if (n.getAttribute('visibility') === 'hidden') g.setAttribute('visibility', 'hidden'); g.appendChild(n); return g;
}

/* ================= recorte del fondo de una foto ================= */
/* cada recorte es una lista de transparencias que no se modifica nunca. Así deshacer solo tiene que volver a la anterior */
const MASK = {}, REC = {m: 'color', tol: 28, tam: 0, unida: true, sua: true}; let baseC = null;
const medM = g => { const w = g.el.naturalWidth, h = g.el.naturalHeight, k = Math.min(1, 1400 / Math.max(w, h)); return [Math.round(w * k), Math.round(h * k)]; };
function ponMask(w, h, d) { const id = 'm' + Date.now().toString(36) + (S.id++); MASK[id] = {w, h, d}; return id; }
function lienzoM(m) { const c = document.createElement('canvas'); c.width = m.w; c.height = m.h; const x = c.getContext('2d'), i = x.createImageData(m.w, m.h); for (let k = 0, q = 3; k < m.d.length; k++, q += 4) i.data[q] = m.d[k]; x.putImageData(i, 0, 0); return c; }
function deLienzoM(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, o = new Uint8ClampedArray(c.width * c.height); for (let k = 0, q = 3; k < o.length; k++, q += 4) o[k] = d[q]; return o; }
const maskSrc = id => MASK[id].src || (MASK[id].src = lienzoM(MASK[id]).toDataURL());
const cargaMask = (id, src) => new Promise((ok, ko) => { const e = new Image(); e.onload = () => { const c = document.createElement('canvas'); c.width = e.naturalWidth; c.height = e.naturalHeight; c.getContext('2d').drawImage(e, 0, 0); MASK[id] = {w: c.width, h: c.height, d: deLienzoM(c), src}; ok(); }; e.onerror = ko; e.src = src; });
const conM = (c, m) => { const o = document.createElement('canvas'); o.width = c.width || c.naturalWidth; o.height = c.height || c.naturalHeight; const x = o.getContext('2d'); x.drawImage(c, 0, 0, o.width, o.height); if (m) { x.globalCompositeOperation = 'destination-in'; x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, o.width, o.height); } return o; };
const maskDe = r => { const g = IMG[r.data.img], a = r.data.adj || {}; if (a.mk && MASK[a.mk]) return MASK[a.mk]; const [w, h] = medM(g); return {w, h, d: new Uint8ClampedArray(w * h).fill(255)}; };
function cambiaMask(r, w, h, d) { r.data = {...r.data, adj: {...(r.data.adj || {}), mk: d ? ponMask(w, h, d) : null}}; ajusta(r); commit(); }
/* desenfoque de caja en tres pasadas, con la transparencia ya multiplicada */
function borroso(d, w, h, rad) {
  let a = new Float32Array(d.length), b = new Float32Array(d.length); for (let i = 0; i < d.length; i += 4) { const k = d[i + 3] / 255; a[i] = d[i] * k; a[i + 1] = d[i + 1] * k; a[i + 2] = d[i + 2] * k; a[i + 3] = d[i + 3]; }
  const pasa = (s, o, n, m, sn, sm) => { const f = 1 / (2 * rad + 1); for (let y = 0; y < m; y++) for (let c = 0; c < 4; c++) { const q = y * sm + c; let v = 0; for (let x = -rad; x <= rad; x++) v += s[q + Math.max(0, Math.min(n - 1, x)) * sn]; for (let x = 0; x < n; x++) { o[q + x * sn] = v * f; v += s[q + Math.min(n - 1, x + rad + 1) * sn] - s[q + Math.max(0, x - rad) * sn]; } } };
  for (let k = 0; k < 3; k++) { pasa(a, b, w, h, 4, 4 * w); pasa(b, a, h, w, 4 * w, 4); }
  for (let i = 0; i < a.length; i += 4) { const k = a[i + 3] ? 255 / a[i + 3] : 0; a[i] *= k; a[i + 1] *= k; a[i + 2] *= k; } return a;
}
function enfoca(c, v) {
  if (!v) return c; const w = c.width, h = c.height; if (v > 0) { const x = c.getContext('2d'), i = x.getImageData(0, 0, w, h), d = i.data, b = borroso(d, w, h, Math.max(1, Math.round(Math.max(w, h) / 900))), k = v / 45; for (let q = 0; q < d.length; q += 4) for (let j = 0; j < 3; j++) d[q + j] = d[q + j] + (d[q + j] - b[q + j]) * k; x.putImageData(i, 0, 0); return c; }
  const R = Math.max(w, h) * Math.pow(-v / 100, 1.6) * .035, f = Math.max(1, R / 4), W = Math.max(2, Math.round(w / f)), H = Math.max(2, Math.round(h / f)), s = document.createElement('canvas'); s.width = W; s.height = H; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, W, H); const i = x.getImageData(0, 0, W, H); i.data.set(borroso(i.data, W, H, Math.max(1, Math.round(R / f)))); x.putImageData(i, 0, 0); const o = document.createElement('canvas'); o.width = w; o.height = h; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(s, 0, 0, w, h); return o;
}
/* quita de la transparencia lo que se parece al color de los puntos de partida */
function quitaColor(r, puntos, auto) {
  const g = IMG[r.data.img], m = maskDe(r), w = m.w, h = m.h, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(g.el, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, z1 = new Uint8Array(w * h), T2 = Math.pow(REC.tol * 2.2, 2), pila = [];
  const dist = (i, C) => { const q = i * 4, a = d[q] - C[0], b = d[q + 1] - C[1], e = d[q + 2] - C[2]; return .9 * a * a + 1.4 * b * b + .7 * e * e; }, media = i => { let a = 0, b = 0, e = 0, n = 0; const X = i % w, Y = (i - X) / w; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const p = X + u, q = Y + v; if (p < 0 || q < 0 || p >= w || q >= h) continue; const k = (q * w + p) * 4; a += d[k]; b += d[k + 1]; e += d[k + 2]; n++; } return [a / n, b / n, e / n]; };
  const llena = (i0, C) => { if (z1[i0] || dist(i0, C) > T2) return; pila.push(i0); z1[i0] = 1; while (pila.length) { const i = pila.pop(), X = i % w; if (X > 0 && !z1[i - 1] && dist(i - 1, C) <= T2) { z1[i - 1] = 1; pila.push(i - 1); } if (X < w - 1 && !z1[i + 1] && dist(i + 1, C) <= T2) { z1[i + 1] = 1; pila.push(i + 1); } if (i >= w && !z1[i - w] && dist(i - w, C) <= T2) { z1[i - w] = 1; pila.push(i - w); } if (i < w * (h - 1) && !z1[i + w] && dist(i + w, C) <= T2) { z1[i + w] = 1; pila.push(i + w); } } };
  if (auto) { const B = []; for (let X = 0; X < w; X += 3) B.push(X, (h - 1) * w + X); for (let Y = 0; Y < h; Y += 3) B.push(Y * w, Y * w + w - 1); const med = j => { const v = B.map(i => d[i * 4 + j]).sort((a, b) => a - b); return v[v.length >> 1]; }, M = [med(0), med(1), med(2)]; B.forEach(i => { if (dist(i, M) <= T2 * 2.2) llena(i, media(i)); }); }
  else puntos.forEach(i => { const C = media(i); if (REC.unida) llena(i, C); else for (let k = 0; k < z1.length; k++) if (dist(k, C) <= T2) z1[k] = 1; });
  /* borde suave. Se mira cuántos vecinos se quitan y se come medio píxel para que no quede halo */
  const o = new Uint8ClampedArray(m.d); let n = 0; for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { const i = Y * w + X; if (z1[i]) { if (o[i]) n++; o[i] = 0; continue; } if (!REC.sua || !o[i]) continue; let v = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = X + a, q = Y + b; if (p >= 0 && q >= 0 && p < w && q < h && z1[q * w + p]) v++; } if (v >= 7) o[i] = 0; else if (v) o[i] = Math.min(o[i], 255 * Math.max(0, 1 - v / 6)); }
  if (!n) return aviso('Ahí no hay nada que quitar. Prueba a subir la tolerancia.'); if (n > .985 * w * h) return aviso('Se borraría toda la foto. Baja la tolerancia.'); cambiaMask(r, w, h, o);
}
const enFoto = (r, p) => { const q = r.matrix.inverseTransform(p), g = IMG[r.data.img], w = g.el.naturalWidth, h = g.el.naturalHeight; return [q.x / w + .5, q.y / h + .5]; };
const recFoto = () => S.tool === 'rec' && S.sel.length === 1 && esR(S.sel[0]) ? S.sel[0] : null;
function abajoRec(e, p) {
  const r = recFoto(); if (!r) { herr('sel'); return null; } const m = maskDe(r), [u, v] = enFoto(r, p);
  if (REC.m === 'color') { if (u < 0 || v < 0 || u >= 1 || v >= 1) return null; quitaColor(r, [Math.floor(v * m.h) * m.w + Math.floor(u * m.w)]); return null; }
  const M = lienzoM(m), x = M.getContext('2d'), base = ajusta(r, 1), k = m.w / IMG[r.data.img].el.naturalWidth / Math.sqrt(Math.abs(r.matrix.a * r.matrix.d - r.matrix.b * r.matrix.c)), R = Math.max(.7, REC.tam / 2 * k * (REC.m === 'recuperar' ? 1.18 : 1)), mt = r.matrix.clone(), da = r.data; let a = [u * m.w, v * m.h], raf = 0;
  x.globalCompositeOperation = REC.m === 'borrar' ? 'destination-out' : 'source-over'; const pon1 = (X, Y) => { const g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, '#000'); g.addColorStop(REC.sua ? .7 : .97, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, 2 * R, 2 * R); };
  const ver = () => { raf = 0; if (!r.parent) return; r.setImage(conM(base, M)); r.matrix = mt; pinta(); }; pon1(...a); ver();
  return {k: 'rec', move(e2, p2) { const [q, s] = enFoto(r, p2), b = [q * m.w, s * m.h], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (R / 4))); for (let i = 1; i <= n; i++) pon1(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); a = b; if (!raf) raf = requestAnimationFrame(ver); }, end() { cancelAnimationFrame(raf); cambiaMask(r, m.w, m.h, deLienzoM(M)); }, cancel() { cancelAnimationFrame(raf); r.data = da; ajusta(r); }};
}
function dibRec() {
  const r = recFoto(); if (!r) return; const g = IMG[r.data.img].el, v = P.view.matrix, m = r.matrix;
  if (REC.m === 'recuperar') { ox.save(); ox.globalAlpha = .3; ox.transform(v.a, v.b, v.c, v.d, v.tx, v.ty); ox.transform(m.a, m.b, m.c, m.d, m.tx, m.ty); ox.drawImage(g, -g.naturalWidth / 2, -g.naturalHeight / 2); ox.restore(); }
  if (REC.m !== 'color' && !T) { const q = p2s(punt), R = REC.tam / 2 * z(); [['#fff', 3], ['#1F2433', 1.2]].forEach(([c, w]) => { ox.beginPath(); ox.arc(q.x, q.y, Math.max(2, R), 0, 7); ox.strokeStyle = c; ox.lineWidth = w; ox.stroke(); }); }
}
function hRec() {
  const r = recFoto(), pin = REC.m !== 'color'; return `<div class="bl"><h3>Quitar el fondo</h3><button class="b w pri" id="rA" style="margin:0 0 10px">Quitar el fondo de los bordes</button>${seg('rm', [['color', 'Por color'], ['borrar', 'Borrar'], ['recuperar', 'Recuperar']], REC.m, 'Forma de recortar')}<p class="mut">${{color: 'Pulsa en la foto sobre el color que quieras quitar. Repite las veces que haga falta.', borrar: 'Pasa el pincel por lo que sobra.', recuperar: 'Pasa el pincel por lo que se haya borrado de más. La foto entera se ve en claro como guía.'}[REC.m]}</p>${pin ? ran('rT', 'Tamaño', 2, Math.round(Math.max(S.doc.w, S.doc.h) / 5), Math.round(REC.tam)) : ran('rO', 'Tolerancia', 4, 90, REC.tol) + `<label class="f" style="margin-top:8px"><input type="checkbox" id="rU" ${REC.unida ? 'checked' : ''}> Solo la zona que toca donde pulsas</label>`}<label class="f" style="margin-top:8px"><input type="checkbox" id="rS" ${REC.sua ? 'checked' : ''}> Borde suave</label><button class="b w" id="rV" ${r.data.adj && r.data.adj.mk ? '' : 'disabled'}>Volver a la foto entera</button><button class="b w" id="rL">Listo</button><p class="mut">Funciona mejor cuando el fondo es liso. Si no lo es, quita lo que puedas por color y repasa con el pincel.</p></div>`;
}
function abreRec() { REC.tam = REC.tam && REC.tam < S.doc.w / 3 ? REC.tam : Math.round(Math.max(S.doc.w, S.doc.h) / 25); S.tab = 'dis'; herr('rec'); }

/* ================= exportar ================= */
function svgNodo(o) {
  o = o || {}; const s = o.sangre || 0, r = o.rect || new Rectangle(-s, -s, S.doc.w + 2 * s, S.doc.h + 2 * s); fondo.remove(); let n;
  try { n = P.project.exportSVG({bounds: r, matrix: new Matrix(), precision: 3, embedImages: true, onExport: filtroSombra}); } finally { P.project.insertLayer(0, fondo); if (S.capa) S.capa.activate(); }
  n.querySelectorAll('[data-paper-data]').forEach(e => e.removeAttribute('data-paper-data')); n.querySelectorAll('[visibility=hidden]').forEach(e => e.remove());
  if (o.bg !== false && S.doc.bg) { const f = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); Object.entries({x: r.x, y: r.y, width: r.width, height: r.height, fill: S.doc.bg}).forEach(([k, v]) => f.setAttribute(k, v)); const g = [...n.children].find(e => e.nodeName !== 'defs'); n.insertBefore(f, g || null); }
  n.setAttribute('width', o.px ? r.width : num(uni(r.width), 3) + S.doc.u); n.setAttribute('height', o.px ? r.height : num(uni(r.height), 3) + S.doc.u); return n;
}
const svgTxt = o => '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svgNodo(o));
async function lienzo(k, o) {
  o = o || {}; const u = URL.createObjectURL(new Blob([svgTxt({...o, px: 1})], {type: 'image/svg+xml'})), e = new Image();
  try { await new Promise((ok, ko) => { e.onload = ok; e.onerror = ko; e.src = u; }); if (e.decode) await e.decode().catch(() => {}); const s = o.sangre || 0, R = o.rect || {width: S.doc.w + 2 * s, height: S.doc.h + 2 * s}, c = document.createElement('canvas'); c.width = Math.max(1, Math.round(R.width * k)); c.height = Math.max(1, Math.round(R.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(e, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(u); }
}
const blob = (c, t, q) => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('grande')), t || 'image/png', q));
const enBlanco = c => { const f = document.createElement('canvas'); f.width = c.width; f.height = c.height; const x = f.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, f.width, f.height); x.drawImage(c, 0, 0); return f.toDataURL('image/jpeg', .93); };
const mezcla = () => visibles().some(function f(i) { return i.blendMode !== 'normal' || (esG(i) && i.children.some(f)); });
async function pdf(o) {
  o = o || {}; await guion('/studio/lib/jspdf.umd.min.js'); await guion('lib/svg2pdf.umd.min.js');
  const W = S.doc.w / MM, H = S.doc.h / MM, s = o.sangre || 0, m = o.marcas ? 7 : 0, e = s + m, w = W + 2 * e, h = H + 2 * e, d = new window.jspdf.jsPDF({unit: 'mm', format: [w, h], orientation: w > h ? 'l' : 'p', compress: true}); d.setProperties({title: S.doc.nom, creator: 'CreaStudio Diseño'});
  let ras = mezcla() || conSombra(); if (!ras) { const n = svgNodo({sangre: s * MM, px: 1}); n.style.cssText = 'position:absolute;left:-99999px;top:0'; document.body.appendChild(n); try { await window.svg2pdf.svg2pdf(n, d, {x: m, y: m, width: W + 2 * s, height: H + 2 * s}); } catch (x) { console.error(x); ras = true; } n.remove(); }
  if (ras) d.addImage(enBlanco(await lienzo(Math.min(300 / 96, 7000 / Math.max(S.doc.w, S.doc.h)), {sangre: s * MM})), 'JPEG', m, m, W + 2 * s, H + 2 * s);
  if (m) { d.setFillColor(255, 255, 255); [[0, 0, w, m], [0, h - m, w, m], [0, 0, m, h], [w - m, 0, m, h]].forEach(q => d.rect(...q, 'F')); d.setDrawColor(0); d.setLineWidth(.15); [e, w - e].forEach(x => { d.line(x, 0, x, m - 1); d.line(x, h - m + 1, x, h); }); [e, h - e].forEach(y => { d.line(0, y, m - 1, y); d.line(w - m + 1, y, w, y); }); }
  return d.output('blob');
}
async function mosaico(nx, ny) {
  await guion('/studio/lib/jspdf.umd.min.js'); const A = [200, 287], pw = nx * A[0], ph = ny * A[1], k = Math.min(pw / S.doc.w, ph / S.doc.h), d = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', compress: true}), c = await lienzo(Math.min(8000 / Math.max(S.doc.w, S.doc.h), k * 200 / 25.4), {}), e = c.width / (S.doc.w * k), x0 = (pw - S.doc.w * k) / 2, y0 = (ph - S.doc.h * k) / 2; let n = 0;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { if (n++) d.addPage('a4', 'p'); const t = document.createElement('canvas'); t.width = Math.round(A[0] * e); t.height = Math.round(A[1] * e); t.getContext('2d').drawImage(c, Math.round((x0 - x * A[0]) * e), Math.round((y0 - y * A[1]) * e)); d.addImage(enBlanco(t), 'JPEG', 5, 5, A[0], A[1]); d.setDrawColor(150); d.setLineWidth(.1); d.rect(5, 5, A[0], A[1]); d.setFontSize(7); d.setTextColor(110); d.text('Hoja ' + n + ' de ' + nx * ny + '. Fila ' + (y + 1) + ', columna ' + (x + 1) + '. Recorta por la línea y une las hojas.', 6, 295); }
  return d.output('blob');
}
function exportar() {
  cierraTxt(); if (pen) finPluma(); const w = C.ventana('Exportar', `<div class="gd" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">${[['png', 'PNG', 'Imagen para pantalla o para insertar en un trabajo.'], ['pngt', 'PNG sin fondo', 'Para poner un logotipo encima de otra cosa.'], ['svg', 'SVG', 'Vectores para seguir en Inkscape u otro programa.'], ['pdf', 'PDF', 'Listo para imprimir en casa o en clase.'], ['pdfi', 'PDF para imprenta', 'Con 3 mm de sangrado y marcas de corte.'], ['mos', 'Cartel por partes', 'Repartido en varias hojas A4 para montarlo en la pared.'], ['crea', 'Copia del diseño', 'Archivo .creadis para seguir otro día en otro ordenador.']].map(x => `<button data-x="${x[0]}"><span><b>${x[1]}</b><span>${x[2]}</span></span></button>`).join('')}</div><div class="g2"><label class="f col">Calidad del PNG<select id="xq"><option value="1">Normal, ${Math.round(S.doc.w)} × ${Math.round(S.doc.h)} px</option><option value="2" selected>Alta, ${Math.round(S.doc.w * 2)} × ${Math.round(S.doc.h * 2)} px</option>${S.doc.u === 'mm' ? '<option value="3.125">Para imprimir a 300 ppp</option>' : ''}</select></label><label class="f col">Hojas del cartel por partes<select id="xm"><option value="2,2">4 hojas (2 × 2)</option><option value="2,1">2 hojas (2 × 1)</option><option value="3,3">9 hojas (3 × 3)</option></select></label></div><p class="mut" id="xs" role="status"></p>`, false);
  $$('[data-x]', w.body).forEach(b => { b.onclick = async () => {
    const k = b.dataset.x, n = C.limpio(S.doc.nom === 'Sin título' ? 'Diseño' : S.doc.nom), st = $('#xs', w.body); st.textContent = 'Preparando…'; b.disabled = true;
    try {
      let q, e = k; if (k === 'png' || k === 'pngt') { q = await blob(await lienzo(Math.min(+$('#xq', w.body).value, 9000 / Math.max(S.doc.w, S.doc.h)), {bg: k === 'png'})); e = 'png'; } if (k === 'svg') q = new Blob([svgTxt()], {type: 'image/svg+xml'});
      if (k === 'pdf' || k === 'pdfi') { q = await pdf(k === 'pdfi' ? {sangre: 3, marcas: 1} : {}); e = 'pdf'; } if (k === 'mos') { q = await mosaico(...$('#xm', w.body).value.split(',').map(Number)); e = 'pdf'; } if (k === 'crea') { q = new Blob([serie()], {type: 'application/json'}); e = 'creadis'; }
      C.descargar(q, n + '.' + e); st.textContent = 'Descargado. Lo tienes en la carpeta Descargas.';
    } catch (x) { console.error(x); st.textContent = 'No se ha podido crear el archivo. Prueba con menos calidad.'; } b.disabled = false;
  }; });
}
async function entregar() {
  cierraTxt(); if (pen) finPluma(); if (!todos().length) return aviso('Todavía no hay nada que entregar.'); let m = ''; try { m = C.miniDe(await lienzo(320 / Math.max(S.doc.w, S.doc.h), {})); } catch (e) {} const r = S.reto && retoNota(), k = 1800 / Math.max(S.doc.w, S.doc.h);
  C.entregar({herramienta: 'diseno', actividad: S.reto ? 'Reto ' + D.RETOS[S.reto.i].t : S.enc != null ? D.ENCARGOS[S.enc].t : S.doc.nom === 'Sin título' ? '' : S.doc.nom, detalle: r ? 'Parecido ' + r.p + ' %, ' + r.n + ' nodos' : num(uni(S.doc.w)) + ' × ' + num(uni(S.doc.h)) + ' ' + S.doc.u, mini: m, opciones: [{v: 'png', t: 'Imagen PNG', ext: 'png', get: async () => blob(await lienzo(k, {}))}, {v: 'pdf', t: 'PDF', ext: 'pdf', get: () => pdf()}, {v: 'svg', t: 'Vectores SVG', ext: 'svg', get: async () => new Blob([svgTxt()], {type: 'image/svg+xml'})}, {v: 'crea', t: 'Diseño editable de CreaStudio', ext: 'creadis', get: async () => new Blob([serie()], {type: 'application/json'})}]});
}

/* ================= ventanas ================= */
function form(t, F, ok, nota) {
  const w = C.ventana(t, `<div style="display:grid;gap:12px">${F.map(([k, n, q, v, mi, ma, st]) => q === 'sel' ? `<label class="f col">${n}<select data-k="${k}">${v.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('')}</select></label>` : q === 'chk' ? `<label class="f"><input type="checkbox" data-k="${k}"${v ? ' checked' : ''}> ${n}</label>` : `<label class="f col">${n}<input type="number" data-k="${k}" value="${v}" min="${mi}" max="${ma}" step="${st || 1}"></label>`).join('')}</div>${nota ? `<p class="mut">${nota}</p>` : ''}`, true, true), b = document.createElement('button'); b.className = 'cps-btn pri'; b.textContent = 'Aceptar'; w.pie.append(b);
  b.onclick = () => { const o = {}; $$('[data-k]', w.body).forEach(e => { o[e.dataset.k] = e.type === 'checkbox' ? e.checked : e.type === 'number' ? Math.max(+e.min, Math.min(+e.max, +e.value || 0)) : e.value; }); w.close(); ok(o); }; w.body.onkeydown = e => { if (e.key === 'Enter' && e.target.type === 'number') b.click(); };
}
const conCuidado = f => { if (todos().length && !S.reto && !S.pid && !confirm('El diseño actual no está guardado en tu biblioteca. ¿Empezar otro de todos modos?')) return; f(); };
function nuevo(ini) {
  const w = C.ventana(ini ? '¿Qué vas a diseñar?' : 'Nuevo diseño', D.FORMATOS.map((g, a) => `<h3>${g[0]}</h3><div class="gd">${g[1].map((f, b) => { const k = 40 / Math.max(f[1], f[2]); return `<button data-f="${a},${b}"><i class="hj" style="width:${f[1] * k}px;height:${f[2] * k}px"></i><span><b>${f[0]}</b><span>${f[1]} × ${f[2]} ${f[3]}</span></span></button>`; }).join('')}</div>`).join('') + `<h3>A tu medida</h3><div class="g3" style="max-width:420px;align-items:end"><label class="f col">Ancho<input type="number" id="nw" value="200" min="5" max="4000"></label><label class="f col">Alto<input type="number" id="nh" value="200" min="5" max="4000"></label><label class="f col">Unidad<select id="nu"><option>mm</option><option>px</option></select></label></div><button class="b pri" id="nl" style="margin-top:10px">Crear</button><h3 style="margin-top:20px">Aprende haciendo</h3><div class="gd"><button data-o="ret"><span><b>Retos</b><span>Construye la figura y se corrige sola</span></span></button><button data-o="enc"><span><b>Encargos</b><span>Diseña para un cliente inventado</span></span></button><button data-o="lec"><span><b>Lecciones</b><span>Once recorridos paso a paso</span></span></button></div>`, false);
  $$('[data-f]', w.body).forEach(b => { b.onclick = () => { const [x, y] = b.dataset.f.split(','); w.close(); conCuidado(() => nuevoDoc(...D.FORMATOS[x][1][y])); }; });
  $('#nl', w.body).onclick = () => { const l = v => Math.max(5, Math.min(4000, +v || 200)), a = l($('#nw').value), b = l($('#nh').value), u = $('#nu').value; w.close(); conCuidado(() => nuevoDoc('Libre', a, b, u)); }; $$('[data-o]', w.body).forEach(b => { b.onclick = () => { w.close(); ({ret: retos, enc: encargos, lec: lecciones})[b.dataset.o](); }; });
}
const lecciones = () => C.lecciones('Lecciones de Diseño', 'diseno', D.LECCIONES);
const ayuda = () => C.ayuda('Ayuda y atajos', D.ATAJOS, 'Un dibujo vectorial está hecho de nodos y curvas, no de píxeles. Por eso se puede ampliar todo lo que quieras sin que se vea borroso.');
function encargos() {
  const w = C.ventana('Encargos', `<p class="mut" style="margin-top:0">Cada encargo abre una hoja del tamaño adecuado. En la pestaña Revisar tienes lo que pide el cliente.</p><div class="gd" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${D.ENCARGOS.map((e, i) => `<button data-e="${i}"><span><b>${e.t}</b><span>${e.b}</span><br><span style="color:#7a5c14">${e.nivel}</span></span></button>`).join('')}</div>`, false);
  $$('[data-e]', w.body).forEach(b => { b.onclick = () => { w.close(); conCuidado(() => abreEnc(+b.dataset.e)); }; });
}
function abreEnc(i) { nuevoDoc(...D.ENCARGOS[i].f, {enc: i}); S.tab = 'rev'; $('#pn').classList.add('ab'); panel(); }
const ENC_CARTEL = D.ENCARGOS.findIndex(e => e.id === 'cartel');
/* boceto que llega desde el simulador de carteles de la web */
async function delBoceto() {
  let o = null; try { o = JSON.parse(localStorage.getItem('cps.dis.entra')); localStorage.removeItem('cps.dis.entra'); } catch (e) {} if (!o || !o.svg) return abreEnc(ENC_CARTEL);
  const m = 15; nuevoDoc('Cartel', o.w, o.h, o.u, {enc: ENC_CARTEL}); S.doc.nom = String(o.nom || 'Cartel').slice(0, 60); S.guias = [{o: 'v', p: px(m)}, {o: 'v', p: px(o.w - m)}, {o: 'h', p: px(m)}, {o: 'h', p: px(o.h - m)}]; await entraSVG(o.svg, S.doc.w / o.w);
  const f = todos()[0]; if (f && f.fillColor && f.bounds.width >= S.doc.w - 1 && f.bounds.height >= S.doc.h - 1) { S.doc.bg = hex(f.fillColor); f.remove(); pintaFondo(); }
  S.h = []; S.hi = -1; commit(); herr('sel'); di('Este es tu boceto. Cambia lo que quieras.');
}

/* ================= probar el diseño ================= */
async function probar() {
  cierraTxt(); const V = visibles(); if (!V.length) return aviso('Dibuja antes algo que probar.'); const b = bb(V), l = Math.max(b.width, b.height) * 1.06, logo = S.doc.w === S.doc.h || Math.max(S.doc.w, S.doc.h) < 110 * MM, r = logo ? new Rectangle(b.center.subtract(new Point(l / 2, l / 2)), new Size(l, l)) : hoja();
  const c = await lienzo(420 / Math.max(r.width, r.height), {rect: r, bg: !logo}), u = c.toDataURL(), LIN = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, SR = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055);
  const DAL = {prot: [.152286, 1.052583, -.204868, .114503, .786281, .099216, -.003882, -.048116, 1.051998], deut: [.367322, .860646, -.227968, .280085, .672501, .047413, -.01182, .04294, .968881], trit: [1.255528, -.076749, -.178779, -.078411, .930809, .147602, .004733, .691367, .3039]};
  const f = k => { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const x = q.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, q.width, q.height), p = d.data, M = DAL[k]; for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const L = .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]; let v = [L, L, L]; if (k === 'tinta') { v = [20, 20, 20]; if (L > 200) p[i + 3] = 0; } if (k === 'nega') { v = [255, 255, 255]; if (L > 200) p[i + 3] = 0; } if (M) { const a = LIN(p[i]), g = LIN(p[i + 1]), e = LIN(p[i + 2]); v = [0, 3, 6].map(n => SR(Math.max(0, Math.min(1, M[n] * a + M[n + 1] * g + M[n + 2] * e)))); } p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; } x.putImageData(d, 0, 0); return q.toDataURL(); };
  const im = (s, w) => `<img src="${s}" alt="" style="width:${w}px;height:auto">`, fig = (t, h, bg) => `<figure><div class="m" style="background:${bg || '#fff'}">${h}</div><figcaption>${t}</figcaption></figure>`;
  C.ventana('Probar mi diseño', `<p class="mut" style="margin-top:0">Un buen diseño aguanta en todas estas situaciones. Si en alguna se pierde, simplifica o cambia los colores.</p><div class="pr">${logo ? fig('De grande a muy pequeño. El último mide 16 píxeles, como el icono de una pestaña', im(u, 96) + im(u, 40) + im(u, 24) + im(u, 16)) + fig('A una tinta, como en un sello', im(f('tinta'), 120)) + fig('En negativo, sobre fondo oscuro', im(f('nega'), 120), '#1F2433') : fig('A tamaño de miniatura. ¿Se entiende el mensaje?', im(u, 64)) + fig('Visto de lejos o sin gafas', `<img src="${u}" alt="" style="width:120px;filter:blur(1.8px)">`)}${fig('En escala de grises. Se ve si hay contraste de luz', im(f('gris'), 120))}${fig('Con protanopia, dificultad para ver el rojo', im(f('prot'), 120))}${fig('Con deuteranopia, dificultad para ver el verde', im(f('deut'), 120))}${fig('Con tritanopia, dificultad para ver el azul', im(f('trit'), 120))}</div><p class="mut">Las simulaciones de daltonismo son aproximadas.</p>`, false).body.tabIndex = 0;
}

/* ================= retos ================= */
const circ = (x, y, r) => new Path.Circle({center: [x, y], radius: r, insert: false}), rec = (x, y, w, h) => new Path.Rectangle({rectangle: new Rectangle(x, y, w, h), insert: false});
const OBJ = [
  () => circ(200, 200, 130).subtract(circ(255, 175, 110), NI),
  () => circ(130, 200, 150).intersect(circ(270, 200, 150), NI),
  () => [circ(205, 175, 80), circ(280, 215, 55), rec(125, 200, 155, 70)].reduce((a, b) => a.unite(b, NI), circ(125, 215, 55)),
  () => { let r = null; for (let i = 0; i < 6; i++) { const e = new Path.Ellipse({center: [200, 130], radius: [38, 70], insert: false}); e.rotate(i * 60, new Point(200, 200)); r = r ? r.unite(e, NI) : e; } return r; },
  () => [rec(185, 185, 160, 30), rec(275, 205, 22, 50), rec(320, 205, 25, 50)].reduce((a, b) => a.unite(b, NI), circ(120, 200, 75).subtract(circ(120, 200, 40), NI)),
  () => new Path({pathData: 'M200 50C200 50 290 175 290 245A90 90 0 0 1 110 245C110 175 200 50 200 50Z', insert: false}),
  () => { const p = FORMA.cora[1]({w: 260, h: 240}); p.translate(new Point(70, 80)); return p; },
  () => new Path({pathData: 'M60 200C110 110 230 110 290 190L350 130C335 180 335 220 350 270L290 210C230 290 110 290 60 200Z', insert: false})
];
function retoNota() {
  const N = 300, k = N / S.doc.w, t1 = L => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', {willReadFrequently: true}); x.scale(k, k); L.forEach(v => { const p = new Path2D(v.pathData); if (v.fillColor) x.fill(p, 'nonzero'); if (v.strokeColor && v.strokeWidth) { x.lineWidth = v.strokeWidth; x.stroke(p); } }); return x.getImageData(0, 0, N, N).data; };
  const V = visibles().flatMap(vect), o = OBJ[S.reto.i](); o.fillColor = '#000'; const a = t1(V), b = t1([o]); let i1 = 0, u = 0; for (let i = 3; i < a.length; i += 4) { const x = a[i] > 127, y = b[i] > 127; if (x && y) i1++; if (x || y) u++; } return {p: Math.round(100 * i1 / (u || 1)), n: V.reduce((s, v) => s + nNodos(v), 0)};
}
function abreReto(i) { nuevoDoc('Reto', 400, 400, 'px', {reto: {i}}); S.est = {fill: liso('#00AEEF', .75), stroke: {...NO}, sw: 3, cap: 'butt', join: 'miter', dash: 0}; S.tab = 'dis'; panel(); }
const hechos = () => { try { return JSON.parse(localStorage.getItem('cps.dis.retos')) || {}; } catch (e) { return {}; } };
function barraReto(m) {
  const v = $('.rtb'); if (v) v.remove(); if (!S.reto) return; const r = D.RETOS[S.reto.i], e = document.createElement('div'); e.className = 'rtb'; e.innerHTML = `<div><b>Reto ${S.reto.i + 1}. ${r.t}</b><p role="status">${m || r.p + ' Cubre la silueta gris. ' + r.d}</p></div><button class="b pri" data-c>Comprobar</button><button class="b" data-s>Otro reto</button>`; lz.appendChild(e);
  $('[data-c]', e).onclick = () => {
    cierraTxt(); if (pen) finPluma(); if (!todos().length) return barraReto('Todavía no has dibujado nada.'); const n = retoNota(), ok = n.p >= 94; let t = `Se parece un ${n.p} % y tiene ${n.n} nodos. `;
    if (ok && n.n <= r.max) { t += '¡Conseguido!'; const h = hechos(); h[S.reto.i] = Math.max(h[S.reto.i] || 0, n.p); try { localStorage.setItem('cps.dis.retos', JSON.stringify(h)); } catch (x) {} } else if (ok) t += `La forma está bien. Ahora intenta hacerla con ${r.max} nodos o menos.`; else t += n.p > 80 ? 'Muy cerca. Acércate con el zoom y ajusta los bordes.' : 'Aún falta. Mira qué zonas no coinciden con la silueta.';
    barraReto(t); $('[data-c]').focus();
  }; $('[data-s]', e).onclick = retos;
}
function retos() {
  const h = hechos(), w = C.ventana('Retos de vectores', `<p class="mut" style="margin-top:0">Cubre la silueta con tu dibujo. Se consigue con un parecido del 94 % y pocos nodos.</p><div class="gd">${D.RETOS.map((r, i) => `<button data-r="${i}"><svg width="46" height="46" viewBox="30 30 340 340" aria-hidden="true" style="flex-shrink:0"><path d="${OBJ[i]().pathData}" fill="${h[i] ? '#2E8B57' : '#343A56'}"/></svg><span><b>${i + 1}. ${r.t}</b><span>${h[i] ? 'Conseguido, ' + h[i] + ' %' : r.p}</span></span></button>`).join('')}</div>`, false);
  $$('[data-r]', w.body).forEach(b => { b.onclick = () => { w.close(); const f = () => abreReto(+b.dataset.r); if (S.reto) f(); else conCuidado(f); }; });
}

/* ================= menús ================= */
const n1 = () => S.sel.length > 0, n2 = () => S.sel.length > 1, tic = (v, t) => (v ? '✓ ' : '') + t;
const mismo = () => { const c = JSON.stringify(leePint(vect(S.sel[0])[0], 'fill')); sel(visibles().filter(i => !i.locked && !i.parent.locked && vect(i)[0] && JSON.stringify(leePint(vect(i)[0], 'fill')) === c)); };
function tamHoja() {
  form('Tamaño de la hoja', [['w', 'Ancho en ' + S.doc.u, 'n', num(uni(S.doc.w)), 5, 4000, .1], ['h', 'Alto en ' + S.doc.u, 'n', num(uni(S.doc.h)), 5, 4000, .1], ['k', 'Ajustar el dibujo al nuevo tamaño', 'chk', 0]], o => { const w = px(o.w), h = px(o.h); if (o.k) { const m = new Matrix().translate(new Point(w / 2, h / 2)).scale(Math.min(w / S.doc.w, h / S.doc.h)).translate(new Point(-S.doc.w / 2, -S.doc.h / 2)); todos().forEach(i => xf(i, m)); cuadra(todos()); } S.doc.w = w; S.doc.h = h; pintaFondo(); encaja(); commit(); });
}
const vecVent = () => form('Vectorizar imagen', [['n', 'Número de colores', 'n', 4, 2, 16], ['b', 'Quitar el fondo blanco', 'chk', 1], ['d', 'Mantener los detalles pequeños', 'chk', 0]], o => vectoriza(o.n, o.b, o.d).catch(e => { console.error(e); aviso('No se ha podido vectorizar.'); }), 'Funciona mejor con dibujos de trazo claro y pocos colores.');
const MENUS = {
  arc: () => [['Nuevo…', '', () => nuevo()], ['Abrir de mi biblioteca…', '', () => C.biblioteca({onAbrir: abrir})], ['Abrir un archivo o colocar una imagen…', '', () => $('#fi').click()], 0, ['Guardar', 'Ctrl S', () => guardar(), !S.reto], ['Guardar una copia…', '', () => guardar(1), !S.reto], ['Exportar…', '', exportar], 0, ['Cambiar el tamaño de la hoja…', '', tamHoja, !S.reto]],
  edi: () => [['Deshacer', 'Ctrl Z', deshacer, S.hi > 0 || !!pen], ['Rehacer', 'Ctrl Mayús Z', rehacer, S.hi < S.h.length - 1], 0, ['Copiar', 'Ctrl C', copia, n1()], ['Cortar', 'Ctrl X', () => { copia(); borra(); }, n1()], ['Pegar', 'Ctrl V', pega, clip.length > 0], ['Duplicar', 'Ctrl D', () => { duplica(14 / z()); commit(); }, n1()], ['Borrar', 'Supr', borra, n1()], 0, ['Seleccionar todo', 'Ctrl A', selTodo], ['Seleccionar el mismo relleno', '', mismo, n1() && !!vect(S.sel[0])[0]]],
  obj: () => [['Agrupar', 'Ctrl G', agrupa, n2()], ['Desagrupar', 'Ctrl Mayús G', desagrupa, S.sel.some(esG)], ['Recortar con la forma', '', recorta, n2()], 0, ['Traer al frente', 'Ctrl Mayús ↑', () => ordena('frente'), n1()], ['Subir', 'Ctrl ↑', () => ordena('sube'), n1()], ['Bajar', 'Ctrl ↓', () => ordena('baja'), n1()], ['Enviar al fondo', 'Ctrl Mayús ↓', () => ordena('fondo'), n1()], 0, ['Reflejar en horizontal', '', () => refleja('x'), n1()], ['Reflejar en vertical', '', () => refleja('y'), n1()], ['Girar 90 grados', '', () => gira(90), n1()], 0,
    ['Repetir en círculo…', '', () => form('Repetir en círculo', [['n', 'Copias en total', 'n', 8, 2, 72], ['d', 'Gira alrededor de', 'sel', [['abajo', 'La parte de abajo del objeto'], ['hoja', 'El centro de la hoja'], ['centro', 'El centro del objeto']]], ['t', 'Grados que recorre', 'n', 360, 10, 360]], o => circulo(o.n, o.d, o.t)), n1()],
    ['Repetir en cuadrícula…', '', () => form('Repetir en cuadrícula', [['f', 'Filas', 'n', 4, 1, 40], ['c', 'Columnas', 'n', 4, 1, 40], ['x', 'Espacio horizontal en ' + S.doc.u, 'n', 0, -500, 1000, .1], ['y', 'Espacio vertical en ' + S.doc.u, 'n', 0, -500, 1000, .1], ['m', 'Desplazar medio módulo las filas pares', 'chk', 0]], o => cuadricula(o.f, o.c, px(o.x), px(o.y), o.m)), n1()], 0,
    ['Bloquear', '', () => { S.sel.forEach(i => { i.locked = true; }); S.sel = []; commit(); }, n1()], ['Desbloquear todo', '', () => { todos().forEach(i => { i.locked = false; }); commit(); }, todos().some(i => i.locked)]],
  tra: () => [['Unir', '', () => boole('unite'), n2()], ['Restar', '', () => boole('subtract'), n2()], ['Intersecar', '', () => boole('intersect'), n2()], ['Excluir', '', () => boole('exclude'), n2()], ['Dividir', '', () => boole('divide'), n2()], 0, ['Convertir en trazado', '', enTrazado, S.sel.some(i => hojas(i).some(q => q.data.shape || q.data.txt))], ['Convertir el trazo en forma', '', trazoForma, S.sel.some(i => vect(i).some(v => v.strokeColor && v.strokeWidth))], ['Crear contorno…', '', () => form('Crear contorno', [['d', 'Distancia en ' + S.doc.u + '. Con signo menos va hacia dentro', 'n', S.doc.u === 'mm' ? 2 : 12, -500, 500, .1]], o => o.d && contorno(px(o.d))), S.sel.some(i => vect(i).length)], ['Simplificar', '', simplifica, S.sel.some(i => vect(i).length)], ['Separar piezas', '', separa, S.sel.some(i => i instanceof CompoundPath && !esT(i))], 0, ['Texto sobre trazado', '', txtCurva, S.sel.some(esT) && n2()], ['Vectorizar imagen…', '', vecVent, S.sel.length === 1 && esR(S.sel[0])]],
  ver: () => [[tic(S.reglas, 'Reglas'), '', () => { S.reglas = !S.reglas; pinta(); }], [tic(S.rejilla, 'Cuadrícula'), '', () => { S.rejilla = !S.rejilla; pinta(); }], ['Medida de la cuadrícula…', '', () => form('Cuadrícula', [['p', 'Tamaño del cuadro en ' + S.doc.u, 'n', num(uni(paso())), .5, 500, .1]], o => { S.paso = o.p; S.rejilla = true; pinta(); })], [tic(S.iman, 'Imán'), '', () => { S.iman = !S.iman; aviso(S.iman ? 'Imán activado' : 'Imán desactivado'); }], ['Quitar las guías', '', () => { S.guias = []; commit(); }, S.guias.length > 0], 0, 'Líneas de composición', ...[['', 'Ninguna'], ['tercios', 'Regla de los tercios'], ['aurea', 'Proporción áurea'], ['modular', 'Rejilla modular'], ['columnas', 'Cuatro columnas'], ['diagonales', 'Diagonales y centro'], ['margen', 'Margen de seguridad']].map(x => [tic(S.comp === x[0], x[1]), '', () => { S.comp = x[0]; pinta(); }]), 0, ['Ver la hoja entera', '0', () => encaja()], ['Ver lo seleccionado', '', () => encaja(bb()), n1()], ['Probar mi diseño…', '', probar]],
  apr: () => [['Lecciones paso a paso', '', lecciones], ['Retos de vectores', '', retos], ['Encargos', '', encargos], 0, ['Ayuda y atajos', '', ayuda]]
};
function selTodo() { if (S.tool === 'nod' && S.nit) { S.ns = trs(S.nit).flatMap(p => p.segments); panel(); return pinta(); } const L = S.dentro ? S.dentro.children.filter(c => !c.clipMask) : capas().filter(l => l.visible && !l.locked).flatMap(l => l.children.filter(i => i.visible && !i.locked)); if (S.tool !== 'sel') herr('sel'); sel(L); }
let popB = null;
function cierraPop(foco) { const p = $('.pop'); if (p) p.remove(); if (popB) { popB.setAttribute('aria-expanded', 'false'); if (foco) popB.focus(); popB = null; } }
function abrePop(M, x, y, b) {
  cierraPop(); const d = document.createElement('div'); d.className = 'pop'; d.setAttribute('role', 'menu');
  M.forEach(m => { if (!m) return d.appendChild(document.createElement('hr')); if (typeof m === 'string') { const h = document.createElement('h4'); h.textContent = m; h.setAttribute('role', 'presentation'); return d.appendChild(h); } const q = document.createElement('button'); q.setAttribute('role', 'menuitem'); q.innerHTML = `<span>${esc(m[0])}</span>${m[1] ? `<kbd>${m[1]}</kbd>` : ''}`; q.disabled = m[3] === false; q.onclick = () => { cierraPop(); m[2](); }; d.appendChild(q); });
  document.body.appendChild(d); d.style.left = Math.max(4, Math.min(innerWidth - d.offsetWidth - 6, x)) + 'px'; d.style.top = Math.max(4, Math.min(innerHeight - d.offsetHeight - 6, y)) + 'px'; if (b) { popB = b; b.setAttribute('aria-expanded', 'true'); }
  const L = $$('button:not(:disabled)', d); if (L[0]) L[0].focus({preventScroll: true}); d.onkeydown = e => { const i = L.indexOf(document.activeElement), n = {ArrowDown: i + 1, ArrowUp: i - 1 + L.length, Home: 0, End: L.length - 1}[e.key]; if (n != null) { e.preventDefault(); L[n % L.length].focus(); } if (e.key === 'Escape') { cierraPop(1); if (!b) ov.focus(); } e.stopPropagation(); };
}
addEventListener('pointerdown', e => { if (!e.target.closest('.pop') && !(popB && popB.contains(e.target))) cierraPop(); }, true);
function menu() {
  const m = $('#menu'); if (!m.children.length) {
    m.innerHTML = [['arc', 'Archivo'], ['edi', 'Edición'], ['obj', 'Objeto'], ['tra', 'Trazado'], ['ver', 'Ver'], ['apr', 'Aprender']].map(x => `<button data-m="${x[0]}" aria-haspopup="menu" aria-expanded="false">${x[1]}</button>`).join('') + `<span class="sep"></span><button id="bU" aria-label="Deshacer" title="Deshacer (Ctrl Z)">${ic('<path d="M8 5L4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')}</button><button id="bR" aria-label="Rehacer" title="Rehacer (Ctrl Mayús Z)">${ic('<path d="M16 5l4 4-4 4"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>')}</button><span class="sep"></span><button id="bP" title="Verlo en pequeño, a una tinta y con daltonismo">Probar</button><button id="bX" class="pri">Exportar</button><button id="bPan">Paneles</button><span class="nom" id="nom"></span>`;
    $$('[data-m]', m).forEach(b => { b.onclick = () => { if (popB === b) return cierraPop(1); cierraTxt(); const r = b.getBoundingClientRect(); abrePop(MENUS[b.dataset.m](), r.left, r.bottom + 4, b); }; }); $('#bU').onclick = deshacer; $('#bR').onclick = rehacer; $('#bP').onclick = probar; $('#bX').onclick = exportar; $('#bPan').onclick = () => $('#pn').classList.toggle('ab');
  }
  $('#bU').disabled = S.hi < 1 && !pen; $('#bR').disabled = S.hi >= S.h.length - 1; $('#nom').textContent = S.reto ? '' : S.doc.nom + ' · ' + num(uni(S.doc.w)) + ' × ' + num(uni(S.doc.h)) + ' ' + S.doc.u;
}

/* ================= paneles ================= */
const IA = {iz: '<path d="M4 3v18M8 7h12M8 16h7" stroke-width="2.200"/>', ch: '<path d="M12 3v18M5 7h14M8 16h8" stroke-width="2.200"/>', de: '<path d="M20 3v18M4 7h12M9 16h7" stroke-width="2.200"/>', ar: '<path d="M3 4h18M7 8v12M16 8v7" stroke-width="2.200"/>', cv: '<path d="M3 12h18M7 5v14M16 8v8" stroke-width="2.200"/>', ab: '<path d="M3 20h18M7 4v12M16 9v7" stroke-width="2.200"/>', rx: '<path d="M4 4v16M20 4v16M12 8v8" stroke-width="2.200"/>', ry: '<path d="M4 4h16M4 20h16M8 12h8" stroke-width="2.200"/>'};
const IB = {unite: ['Unir', '<path d="M3 3h12v6h6v12H9v-6H3z" fill="currentColor"/>'], subtract: ['Restar', '<path d="M3 3h12v6H9v6H3z" fill="currentColor"/><path d="M15 9h6v12H9v-6" stroke-dasharray="2 2"/>'], intersect: ['Intersecar', '<path d="M9 15H3V3h12v6M15 9h6v12H9v-6" stroke-dasharray="2 2"/><path d="M9 9h6v6H9z" fill="currentColor"/>'], exclude: ['Excluir', '<path d="M3 3h12v6H9v6H3zM15 9h6v12H9v-6h6z" fill="currentColor"/>'], divide: ['Dividir', '<path d="M3 3h12v12H3zM9 9h12v12H9z"/>']};
function panel() {
  muestras(); $$('.tabs button').forEach(b => { const o = b.dataset.t === S.tab; b.setAttribute('aria-selected', o); b.tabIndex = o ? 0 : -1; }); const q = $('#pb'), y = q.scrollTop, ac = document.activeElement, k = ac && q.contains(ac) && ac.id; q.setAttribute('aria-labelledby', 't' + S.tab); ({dis: pDis, cap: pCap, rev: pRev})[S.tab](); q.scrollTop = y; if (k && $('#' + k)) $('#' + k).focus({preventScroll: true});
}
const sws = L => `<div class="sw">${L.map(c => `<button data-c="${c}" style="background:${c}" aria-label="Color ${c}" title="${c}"></button>`).join('')}</div>`;
const opc = (L, v) => L.map(d => `<option value="${d[0]}"${d[0] === v ? ' selected' : ''}>${d[1]}</option>`).join('');
const seg = (a, L, v, et) => `<div class="seg" role="group" aria-label="${et}">${L.map(x => `<button data-${a}="${x[0]}" aria-pressed="${x[0] === v}">${x[1]}</button>`).join('')}</div>`;
const ran = (id, t, a, b, v, w) => `<label class="f" style="margin-top:4px"><span style="min-width:${w || 78}px">${t}</span><input type="range" id="${id}" min="${a}" max="${b}" value="${v}"></label>`;
function hNodos() { const n = S.ns.length, tot = nNodos(S.nit), d = n ? '' : 'disabled'; return `<div class="bl"><h3>Nodos <span class="mut" style="margin:0">${n ? n + ' de ' : ''}${tot}</span></h3><div class="g2"><button class="b" id="nE" ${d}>Esquina</button><button class="b" id="nS" ${d}>Suave</button><button class="b" id="nB" ${d}>Borrar nodo</button><button class="b" id="nC" ${n === 1 ? '' : 'disabled'}>Cortar aquí</button><button class="b" id="nX">${trs(S.nit)[0].closed ? 'Abrir' : 'Cerrar'} trazado</button><button class="b" id="nM">Simplificar</button></div></div>`; }
function hFormas() { return `<div class="bl"><h3>Forma</h3><div class="ib">${Object.keys(FORMA).slice(2).map(k => `<button data-fo="${k}" aria-pressed="${S.forma === k}" aria-label="${FORMA[k][0]}" title="${FORMA[k][0]}" style="width:50px;height:46px${S.forma === k ? ';background:var(--sky);border:2px solid var(--navy)' : ''}"><svg width="26" height="26" viewBox="-2 -2 24 24" fill="${k === 'espi' ? 'none' : '#343A56'}" stroke="#343A56" stroke-width="${k === 'espi' ? 2 : 0}" aria-hidden="true"><path d="${FORMA[k][1]({k, w: k === 'gota' ? 14 : 20, h: 20, n: k === 'sector' ? 270 : 0}).pathData}"/></svg></button>`).join('')}</div></div>`; }
function hCaja(i, b) {
  const sh = i && i.data.shape, P1 = sh && PARAM[sh.k]; let h = `<div class="bl"><h3>Posición y tamaño <span class="mut" style="margin:0">${S.doc.u}</span></h3><div class="g2">${[['bx', 'X', b.x, 'Posición horizontal'], ['by', 'Y', b.y, 'Posición vertical'], ['bw', 'An', b.width, 'Ancho'], ['bh', 'Al', b.height, 'Alto']].map(x => `<label class="f" title="${x[3]}"><span>${x[1]}</span><input type="number" id="${x[0]}" aria-label="${x[3]}" step="${S.doc.u === 'mm' ? .1 : 1}" value="${num(uni(x[2]))}"></label>`).join('')}<label class="f"><span>Giro</span><input type="number" id="bg" step="1" value="${i ? num(i.data.rot || 0, 0) : 0}"></label><label class="f"><input type="checkbox" id="pr" ${S.prop ? 'checked' : ''}> Proporción</label></div>`;
  if (P1) h += `<label class="f" style="margin-top:9px"><span style="min-width:62px">${P1[1]}</span><input type="number" id="sn" min="${P1[2]}" max="${P1[3]}" step="${P1[4]}" value="${sh.n}"></label>`; if (sh && sh.k === 'rect') h += ran('sr', 'Esquinas', 0, 100, Math.round(200 * (sh.r || 0) / Math.min(sh.w, sh.h))); if (sh && (sh.k === 'estr' || sh.k === 'anillo')) h += ran('sk', sh.k === 'estr' ? 'Profundidad' : 'Hueco', 10, 95, Math.round(100 * (sh.r || (sh.k === 'estr' ? .45 : .6))));
  return h + '</div>';
}
function hTexto(i) {
  const tx = i && i.data.txt, t = tx || S.txt, k = tx ? Math.hypot(i.data.m[0], i.data.m[1]) : 1, F = fDe(t.f), G = [...new Set(D.FUENTES.map(f => f[2]))];
  return `<div class="bl"><h3>Texto ${tx ? '<button class="b" id="tE" style="min-height:30px;padding:2px 10px">Editar</button>' : ''}</h3><label class="f col">Tipografía<select id="tf">${G.map(g => `<optgroup label="${g}">${opc(D.FUENTES.filter(f => f[2] === g), F[0])}</optgroup>`).join('')}</select></label><div class="g2" style="margin:9px 0"><label class="f"><span>Cuerpo</span><input type="number" id="ts" min="1" max="3000" step="1" value="${num(t.s * k * .75, 1)}" title="En puntos"></label><label class="f"><input type="checkbox" id="tb1" ${t.b && F[3] ? 'checked' : ''} ${F[3] ? '' : 'disabled'}> Negrita</label></div>${seg('al', [['left', 'Izq.'], ['center', 'Centro'], ['right', 'Der.']].concat(t.an ? [['just', 'Justif.']] : []), t.al, 'Alineación')}${tx && !t.curva ? `<label class="f" style="margin:0 0 8px"><input type="checkbox" id="tq" ${t.an ? 'checked' : ''}> Caja con salto de línea</label>` : ''}${ran('tl', 'Entre letras', -10, 60, t.ls, 86)}${t.curva ? ran('ti', 'Recorrido', 0, 100, t.ini || 0, 86) + ran('tp', 'Separación', -100, 100, t.sep || 0, 86) + '<button class="b w" id="tv">Pasar al otro lado de la línea</button>' : ran('th', 'Entre líneas', 70, 220, Math.round(t.lh * 100), 86)}</div>`;
}
function hImagen(i) { const a = i.data.adj || {}; return `<div class="bl"><h3>Imagen</h3>${ran('ajbr', 'Brillo', -100, 100, a.br || 0)}${ran('ajco', 'Contraste', -100, 100, a.co || 0)}${ran('ajsa', 'Saturación', -100, 100, a.sa || 0)}<label class="f" style="margin-top:8px"><input type="checkbox" id="agr" ${a.gr ? 'checked' : ''}> Blanco y negro</label><label class="f" style="margin-top:8px"><input type="checkbox" id="adu" ${a.du ? 'checked' : ''}> Dos tintas</label>${a.du ? `<div class="cc" style="margin-top:8px"><input type="color" id="ad0" value="${a.du[0]}" aria-label="Color de las sombras"><input type="color" id="ad1" value="${a.du[1]}" aria-label="Color de las luces"><span class="mut">Sombras y luces</span></div>` : ''}${ran('ajen', 'Enfoque', -100, 100, a.en || 0)}<button class="b w pri" id="arf">Quitar el fondo…</button><button class="b w" id="avz">Vectorizar…</button><button class="b w" id="aor" ${hayAdj(a) ? '' : 'disabled'}>Volver a la original</button></div>`; }
function hColor() {
  const p = S.est[S.pt]; let h = `<div class="bl"><h3>Color</h3>${seg('pt', [['fill', 'Relleno'], ['stroke', 'Trazo']], S.pt, 'Qué pintas')}${seg('ti', [['no', 'Ninguno'], ['liso', 'Liso'], ['lin', 'Lineal'], ['rad', 'Radial']], p.t, 'Tipo de color')}`;
  if (p.t === 'liso') h += `<div class="cc"><input type="color" id="cc" value="${p.c}" aria-label="Color"><input class="sel" type="text" id="ch" value="${p.c}" maxlength="7" aria-label="Código del color"></div>${ran('ca', 'Opacidad', 1, 100, Math.round(p.a * 100))}`;
  if (p.st) h += p.st.map((s, k) => `<div class="cc" style="margin-bottom:6px"><input type="color" data-gs="${k}" value="${s.c}" aria-label="Color ${k + 1} del degradado"><input type="range" data-ga="${k}" min="0" max="100" value="${Math.round(s.a * 100)}" aria-label="Opacidad del color ${k + 1}">${p.st.length > 2 ? `<button class="mi" data-gx="${k}" aria-label="Quitar color ${k + 1}">×</button>` : ''}</div>`).join('') + `<div class="g2"><button class="b" id="gm" ${p.st.length > 4 ? 'disabled' : ''}>Añadir color</button><button class="b" id="gi">Invertir</button></div><p class="mut">Mueve en la hoja los dos círculos del degradado para cambiar su dirección.</p>`;
  h += `<label class="f col" style="margin-top:10px"><span class="sr">Paleta</span><select id="cp">${opc(D.PALETAS.map((q, k) => [k, q[0]]).concat([['doc', 'Colores del diseño'], ['arm', 'Armonías del color actual']]), S.pal)}</select></label>`;
  if (S.pal === 'doc') { const q = coloresDoc().slice(0, 24); h += q.length ? sws(q) : '<p class="mut">Aún no hay colores.</p>'; } else if (S.pal === 'arm') h += armonias(p.c || '#00AEEF').map(q => `<p class="mut" style="margin-bottom:0">${q[0]}</p>${sws(q[1])}`).join(''); else h += sws(D.PALETAS[S.pal][1]);
  if (S.pt === 'stroke' && p.t !== 'no') { const ds = [0, 1, 2.5, 5].reduce((a, b) => Math.abs(b - S.est.dash) < Math.abs(a - S.est.dash) ? b : a); h += `<div class="g2"><label class="f col">Grosor<input type="number" id="tw" min="0" max="500" step=".1" value="${num(uni(S.est.sw), 2)}"></label><label class="f col">Línea<select id="td">${opc([[0, 'Continua'], [1, 'Puntos'], [2.5, 'Rayas'], [5, 'Rayas largas']], ds)}</select></label><label class="f col">Puntas<select id="tc">${opc([['butt', 'Rectas'], ['round', 'Redondas'], ['square', 'Cuadradas']], S.est.cap)}</select></label><label class="f col">Uniones<select id="tj">${opc([['miter', 'En pico'], ['round', 'Redondas'], ['bevel', 'Cortadas']], S.est.join)}</select></label></div>`; }
  return h + '</div>';
}
function hSombra(i) {
  const s = i.data.so, M = Math.max(S.doc.w, S.doc.h) / 10; return `<div class="bl"><h3>Sombra</h3><label class="f"><input type="checkbox" id="so" ${s ? 'checked' : ''}> Poner sombra</label>${s ? `<div class="cc" style="margin-top:9px"><input type="color" id="soc" value="${s.c}" aria-label="Color de la sombra"><span class="mut">Color</span></div>${ran('soa', 'Opacidad', 5, 100, Math.round(s.a * 100))}${ran('sod', 'Distancia', 0, 100, Math.round(100 * s.d / M))}${ran('sob', 'Difuminado', 0, 100, Math.round(100 * s.b / M))}${ran('sog', 'Dirección', 0, 360, Math.round(((s.g % 360) + 360) % 360))}` : ''}</div>`;
}
function hObjeto(L) {
  return `<div class="bl"><h3>Operaciones con formas</h3><div class="ib">${Object.entries(IB).map(([k, v]) => `<button data-bo="${k}" title="${v[0]}" aria-label="${v[0]}" ${L.length > 1 ? '' : 'disabled'} style="width:49px">${ic(v[1])}</button>`).join('')}</div>${L.length > 1 ? '' : '<p class="mut">Selecciona dos formas o más.</p>'}</div><div class="bl"><h3>Alinear ${L.length > 1 ? 'entre sí' : 'con la hoja'}</h3><div class="ib">${[['iz', 'A la izquierda'], ['ch', 'Centrar en horizontal'], ['de', 'A la derecha'], ['ar', 'Arriba'], ['cv', 'Centrar en vertical'], ['ab', 'Abajo']].map(x => `<button data-a="${x[0]}" title="${x[1]}" aria-label="${x[1]}">${ic(IA[x[0]])}</button>`).join('')}${L.length > 2 ? `<button data-re="x" title="Repartir en horizontal" aria-label="Repartir en horizontal">${ic(IA.rx)}</button><button data-re="y" title="Repartir en vertical" aria-label="Repartir en vertical">${ic(IA.ry)}</button>` : ''}</div></div>
<div class="bl"><h3>Aspecto</h3>${ran('io', 'Opacidad', 0, 100, Math.round(L[0].opacity * 100))}<label class="f" style="margin-top:8px"><span style="min-width:78px">Fusión</span><select id="ib">${opc([['normal', 'Normal'], ['multiply', 'Multiplicar'], ['screen', 'Trama'], ['overlay', 'Superponer'], ['darken', 'Oscurecer'], ['lighten', 'Aclarar'], ['color', 'Color'], ['luminosity', 'Luminosidad']], L[0].blendMode)}</select></label><label class="f" style="margin-top:8px"><input type="checkbox" id="et" ${S.escT ? 'checked' : ''}> Escalar también el trazo</label></div>${hSombra(L[0])}`;
}
function pDis() {
  const L = S.sel, i = L.length === 1 ? L[0] : null, vs = L.flatMap(vect); let h = '';
  if (recFoto()) { $('#pb').innerHTML = hRec(); return enlaza(i, vs); }
  if (S.tool === 'nod' && S.nit) h += hNodos(); if (S.tool === 'form' && !L.length) h += hFormas();
  if (S.tool === 'pin') h += `<div class="bl"><h3>Pincel</h3>${seg('pi', [['punta', 'Punta fina'], ['plumilla', 'Plumilla'], ['redondo', 'Redondo']], S.pin.t, 'Tipo de pincel')}${ran('pw', 'Grosor', 2, Math.round(Math.max(60, S.doc.w / 8)), S.pin.w)}</div>`;
  if (L.length) h += hCaja(i, bb()); if (esT(i) || (S.tool === 'txt' && !L.length)) h += hTexto(i); if (i && esR(i)) h += hImagen(i); if (!L.length || vs.length) h += hColor(); if (L.length) h += hObjeto(L);
  else if (S.tool === 'sel') h += `<div class="bl"><h3>Hoja</h3><div class="cc"><input type="color" id="hb" value="${S.doc.bg || '#FFFFFF'}" aria-label="Color de la hoja"><label class="f"><input type="checkbox" id="hn" ${S.doc.bg ? '' : 'checked'}> Sin fondo</label></div><p class="mut">Selecciona un objeto para ver sus opciones. Si es tu primera vez, abre Aprender y Lecciones.</p></div>`;
  $('#pb').innerHTML = h; enlaza(i, vs);
}
function enlaza(i, vs) {
  const on = (id, ev, f) => { const e = $('#' + id); if (e) e['on' + ev] = () => f(e); }, dos = (id, f) => { const e = $('#' + id); if (e) { e.oninput = () => f(e, 0); e.onchange = () => f(e, 1); } }, dt = (a, f) => $$('[data-' + a + ']', $('#pb')).forEach(b => { b.onclick = () => f(b.dataset[a], b); });
  on('nE', 'click', () => hazN('esq')); on('nS', 'click', () => hazN('sua')); on('nB', 'click', borraN); on('nC', 'click', cortaN); on('nM', 'click', simplifica); on('nX', 'click', () => { suelta(S.nit); trs(S.nit).forEach(q => { q.closed = !q.closed; }); commit(); });
  dt('fo', k => { S.forma = k; panel(); }); dt('pi', k => { S.pin.t = k; panel(); }); on('pw', 'input', e => { S.pin.w = +e.value; });
  const val = k => px(+$('#' + k).value || 0); ['bx', 'by'].forEach(k => on(k, 'change', () => { const b = bb(); mover(S.sel, k === 'bx' ? new Point(val(k) - b.x, 0) : new Point(0, val(k) - b.y)); commit(); }));
  ['bw', 'bh'].forEach(k => on(k, 'change', () => { const b = bb(), t = k === 'bw' ? b.width : b.height, r = t ? Math.max(.01, val(k)) / t : 1, pr = S.prop || S.sel.every(q => esT(q) || esR(q)), m = new Matrix().scale(k === 'bw' || pr ? r : 1, k === 'bh' || pr ? r : 1, b.topLeft); S.sel.forEach(q => xf(q, m)); cuadra(S.sel); commit(); }));
  on('bg', 'change', e => gira((+e.value || 0) - (i ? i.data.rot || 0 : 0))); on('pr', 'change', e => { S.prop = e.checked; });
  const forma = (f, fin) => { const q = S.sel[0]; pliega(q); q.data = {...q.data, shape: {...q.data.shape, ...f(q.data.shape)}}; rehace(q); if (fin) commit(); };
  on('sn', 'change', e => { const n = Math.max(+e.min, Math.min(+e.max, Math.round(+e.value) || +e.min)), k = i.data.shape.k; if (k === 'poli') S.lados = n; if (k === 'estr') S.puntas = n; forma(() => ({n}), 1); }); dos('sr', (e, f) => forma(s => ({r: e.value / 200 * Math.min(s.w, s.h)}), f)); dos('sk', (e, f) => forma(() => ({r: e.value / 100}), f));
  on('tE', 'click', () => editaTxt(S.sel[0])); on('tf', 'change', e => cambiaTxt({f: e.value}, 1)); on('tb1', 'change', e => cambiaTxt({b: e.checked ? 1 : 0}, 1)); on('ts', 'change', e => { const s = Math.max(1, +e.value || 12) / .75, q = S.sel[0]; if (!esT(q)) { S.txt.s = s; return; } pliega(q); cambiaTxt({s: s / Math.hypot(q.data.m[0], q.data.m[1])}, 1); }); dt('al', a => cambiaTxt({al: a}, 1)); on('tq', 'change', e => { const q = S.sel[0]; pliega(q); const t = q.data.txt, w = haceTxt(t).bounds.width; if (e.checked) { const dx = t.al === 'center' ? -w / 2 : t.al === 'right' ? -w : 0; q.data = {...q.data, m: M6(new Matrix(...q.data.m).appended(new Matrix(1, 0, 0, 1, dx, 0)))}; cambiaTxt({an: w * 1.002}, 1); } else { const dx = t.al === 'center' ? t.an / 2 : t.al === 'right' ? t.an : 0; q.data = {...q.data, m: M6(new Matrix(...q.data.m).appended(new Matrix(1, 0, 0, 1, dx, 0)))}; cambiaTxt({an: 0, al: t.al === 'just' ? 'left' : t.al}, 1); } });
  dos('tl', (e, f) => cambiaTxt({ls: +e.value}, f)); dos('th', (e, f) => cambiaTxt({lh: e.value / 100}, f)); dos('ti', (e, f) => cambiaTxt({ini: +e.value}, f)); dos('tp', (e, f) => cambiaTxt({sep: +e.value}, f)); on('tv', 'click', () => cambiaTxt({inv: !S.sel[0].data.txt.inv}, 1));
  const adj = (o, fin) => { const q = S.sel[0]; q.data = {...q.data, adj: {...(q.data.adj || {}), ...o}}; if (fin) { ajusta(q); return commit(); } if (!adj.t) adj.t = requestAnimationFrame(() => { adj.t = 0; if (q.parent) ajusta(q); }); }; ['br', 'co', 'sa', 'en'].forEach(k => dos('aj' + k, (e, f) => adj({[k]: +e.value}, f)));
  on('agr', 'change', e => adj({gr: e.checked ? 1 : 0}, 1)); on('adu', 'change', e => adj({du: e.checked ? ['#2E3192', '#FFF3D6'] : null}, 1)); on('ad0', 'change', e => adj({du: [e.value, S.sel[0].data.adj.du[1]]}, 1)); on('ad1', 'change', e => adj({du: [S.sel[0].data.adj.du[0], e.value]}, 1)); on('avz', 'click', vecVent); on('arf', 'click', abreRec);
  on('rA', 'click', () => quitaColor(recFoto(), [], 1)); dt('rm', k => { REC.m = k; cursor(); panel(); pinta(); }); on('rT', 'input', e => { REC.tam = +e.value; pinta(); }); on('rO', 'input', e => { REC.tol = +e.value; }); on('rU', 'change', e => { REC.unida = e.checked; }); on('rS', 'change', e => { REC.sua = e.checked; }); on('rV', 'click', () => cambiaMask(recFoto())); on('rL', 'click', () => herr('sel')); on('aor', 'click', () => adj({br: 0, co: 0, sa: 0, gr: 0, du: null, en: 0, mk: null}, 1));
  dt('pt', k => { S.pt = k; panel(); pinta(); });
  const act = () => S.est[S.pt], base = () => { const p = act(); return p.c || (p.st ? p.st[0].c : S.pt === 'fill' ? '#00AEEF' : '#1F2433'); };
  const apl = (p, fin, nu) => { const w = S.est.sw || 1; S.est[S.pt] = p; vs.forEach(v => { ponPint(v, S.pt, p, nu); if (S.pt === 'stroke' && p.t !== 'no' && !v.strokeWidth) v.strokeWidth = w; }); muestras(); if (fin && vs.length) commit(); else { pinta(); if (fin) panel(); } };
  dt('ti', k => { const p = act(); if (k === p.t) return; if (k === 'no') return apl({...NO}, 1); if (k === 'liso') return apl(liso(base()), 1); apl({t: k, st: p.st || [{c: base(), a: 1, o: 0}, {c: armonias(base())[1][1][2], a: 1, o: 1}]}, 1, 1); });
  dt('c', c => { const p = act(); apl(p.st ? {...p, st: p.st.map((s, k) => k ? s : {...s, c})} : liso(c, p.a), 1); });
  dos('cc', (e, f) => { const c = e.value.toUpperCase(); $('#ch').value = c; apl(liso(c, act().a), f); }); on('ch', 'change', e => { let v = e.value.trim(); if (v[0] !== '#') v = '#' + v; if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + [...v.slice(1)].map(x => x + x).join(''); if (/^#[0-9a-f]{6}$/i.test(v)) apl(liso(v.toUpperCase(), act().a), 1); else { e.value = act().c; aviso('Escribe un código como #00AEEF'); } }); dos('ca', (e, f) => apl({...act(), a: e.value / 100}, f));
  const st1 = (k, o, f) => apl({...act(), st: act().st.map((s, q) => q === +k ? {...s, ...o} : s)}, f); $$('[data-gs]').forEach(e => { e.oninput = () => st1(e.dataset.gs, {c: e.value.toUpperCase()}, 0); e.onchange = () => st1(e.dataset.gs, {c: e.value.toUpperCase()}, 1); }); $$('[data-ga]').forEach(e => { e.oninput = () => st1(e.dataset.ga, {a: e.value / 100}, 0); e.onchange = () => st1(e.dataset.ga, {a: e.value / 100}, 1); });
  const rep = st => st.map((s, k) => ({...s, o: k / (st.length - 1)})); dt('gx', k => apl({...act(), st: rep(act().st.filter((s, q) => q !== +k))}, 1)); on('gm', 'click', () => apl({...act(), st: rep(act().st.concat({c: '#FFFFFF', a: 1}))}, 1)); on('gi', 'click', () => apl({...act(), st: rep(act().st.slice().reverse())}, 1)); on('cp', 'change', e => { S.pal = isNaN(e.value) ? e.value : +e.value; panel(); });
  const tr = o => { Object.assign(S.est, o); vs.forEach(v => { if ('sw' in o) v.strokeWidth = o.sw; if ('cap' in o) v.strokeCap = o.cap; if ('join' in o) v.strokeJoin = o.join; v.dashArray = rayas(S.est.dash, v.strokeWidth, v.strokeCap); }); if (vs.length) commit(); else pinta(); };
  on('tw', 'change', e => tr({sw: Math.max(0, px(+e.value || 0))})); on('td', 'change', e => tr(+e.value === 1 ? {dash: 1, cap: 'round'} : {dash: +e.value})); on('tc', 'change', e => tr({cap: e.value})); on('tj', 'change', e => tr({join: e.value}));
  dt('bo', boole); dt('a', alinea); dt('re', reparte); dos('io', (e, f) => { S.sel.forEach(q => { q.opacity = e.value / 100; }); if (f) commit(); }); on('ib', 'change', e => { S.sel.forEach(q => { q.blendMode = e.value; }); commit(); }); on('et', 'change', e => { S.escT = e.checked; });
  const M = Math.max(S.doc.w, S.doc.h) / 10, som = (o, fin) => { S.sel.forEach(q => { q.data = {...q.data, so: o ? {c: '#1F2433', a: .4, d: M * .16, g: 45, b: M * .2, ...(q.data.so || {}), ...o} : undefined}; if (!o) delete q.data.so; }); repinta(); if (fin) commit(); };
  on('so', 'change', e => som(e.checked ? {} : null, 1)); dos('soc', (e, f) => som({c: e.value.toUpperCase()}, f)); dos('soa', (e, f) => som({a: e.value / 100}, f)); dos('sod', (e, f) => som({d: M * e.value / 100}, f)); dos('sob', (e, f) => som({b: M * e.value / 100}, f)); dos('sog', (e, f) => som({g: +e.value}, f));
  dos('hb', (e, f) => { S.doc.bg = e.value.toUpperCase(); pintaFondo(); if (f) commit(); }); on('hn', 'change', e => { S.doc.bg = e.checked ? null : '#FFFFFF'; pintaFondo(); commit(); });
}
function pCap() {
  const ojo = v => ic(v ? '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' : '<path d="M3 3l18 18M6 7c-3 2-4 5-4 5s4 7 10 7c2 0 4-1 5-1.700M10 5.200C17 4 22 12 22 12s-1 2-3 4"/>'), can = v => ic('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 ' + (v ? '8 0v3' : '7.500-2') + '"/>'); let n = 0;
  const fil = i => `<div class="ob${S.sel.includes(i) ? ' on' : ''}" draggable="true" data-i="${i.data.id}"><button class="mi${i.visible ? '' : ' off'}" data-v aria-label="${i.visible ? 'Ocultar' : 'Mostrar'} ${esc(nombre(i))}">${ojo(i.visible)}</button><button class="n" data-n>${esc(nombre(i))}</button><button class="mi${i.locked ? ' off' : ''}" data-k aria-label="${i.locked ? 'Desbloquear' : 'Bloquear'} ${esc(nombre(i))}">${can(i.locked)}</button></div>`;
  $('#pb').innerHTML = `<div class="bl" style="border:0"><div class="g2" style="margin-bottom:10px"><button class="b" id="kN">Nueva capa</button><button class="b" id="kB" ${capas().length > 1 ? '' : 'disabled'}>Borrar capa</button></div>${capas().reverse().map(l => `<div class="cap${l === S.capa ? ' on' : ''}" data-l="${l.data.id}"><div class="ch"><button class="mi${l.visible ? '' : ' off'}" data-v aria-label="${l.visible ? 'Ocultar' : 'Mostrar'} ${esc(l.data.nom)}">${ojo(l.visible)}</button><button class="mi${l.locked ? ' off' : ''}" data-k aria-label="${l.locked ? 'Desbloquear' : 'Bloquear'} ${esc(l.data.nom)}">${can(l.locked)}</button><button class="n" data-n ${l === S.capa ? 'aria-current="true"' : ''} title="Pulsa para activarla y otra vez para cambiarle el nombre">${esc(l.data.nom)}</button><button class="mi" data-u aria-label="Subir ${esc(l.data.nom)}">↑</button><button class="mi" data-d aria-label="Bajar ${esc(l.data.nom)}">↓</button></div>${l.children.slice().reverse().map(i => n++ > 250 ? '' : fil(i)).join('')}</div>`).join('')}<p class="mut">Lo que está más arriba en la lista tapa a lo de abajo. Arrastra un objeto para cambiarlo de sitio.</p>${S.sel.length === 1 ? '<button class="b w" id="kR">Cambiar el nombre del objeto</button>' : ''}${S.sel.length && capas().length > 1 ? '<button class="b w" id="kM">Pasar lo seleccionado a la capa activa</button>' : ''}</div>`;
  $('#kN').onclick = () => { nuevaCapa(); commit(); }; $('#kB').onclick = () => { if (S.capa.children.length && !confirm('¿Borrar «' + S.capa.data.nom + '» con todo lo que contiene?')) return; S.capa.remove(); S.capa = capas().pop(); S.capa.activate(); S.sel = []; S.dentro = null; commit(); };
  const kr = $('#kR'), km = $('#kM'); if (kr) kr.onclick = async () => { const i = S.sel[0], v = await C.preguntar('Nombre del objeto', 'Nombre', nombre(i).replace(/[«»]/g, '')); if (v) { i.data = {...i.data, nom: v}; commit(); } }; if (km) km.onclick = () => { orden(S.sel).forEach(i => S.capa.addChild(i)); commit(); };
  $$('.cap').forEach(d => {
    const l = capas().find(x => x.data.id === d.dataset.l), q = s => $('.ch [data-' + s + ']', d), fuera = () => { S.sel = S.sel.filter(i => i.layer !== l); };
    q('v').onclick = () => { l.visible = !l.visible; fuera(); commit(); }; q('k').onclick = () => { l.locked = !l.locked; fuera(); commit(); }; q('n').onclick = async () => { if (l !== S.capa) { S.capa = l; l.activate(); S.dentro = null; return panel(); } const v = await C.preguntar('Nombre de la capa', 'Nombre', l.data.nom); if (v) { l.data = {...l.data, nom: v}; commit(); } };
    const sal = n2 => { const L = capas(), o = L[L.indexOf(l) + n2]; if (!o) return; if (n2 > 0) l.insertAbove(o); else l.insertBelow(o); commit(); }; q('u').onclick = () => sal(1); q('d').onclick = () => sal(-1);
    d.ondragover = e => { if (drag) e.preventDefault(); }; d.ondrop = e => { if (!drag) return; e.preventDefault(); const o = e.target.closest('.ob'), a = drag, t = o && l.children.find(i => i.data.id === o.dataset.i); drag = null; if (t === a) return; if (t) a.insertAbove(t); else l.addChild(a); commit(); };
    $$('.ob', d).forEach(o => {
      const i = l.children.find(x => x.data.id === o.dataset.i); if (!i) return; $('[data-n]', o).onclick = e => { if (i.locked || l.locked) return aviso('Está bloqueado. Pulsa el candado.'); if (S.tool !== 'sel') herr('sel'); S.dentro = null; sel(e.shiftKey ? (S.sel.includes(i) ? S.sel.filter(x => x !== i) : S.sel.concat(i)) : [i]); };
      $('[data-v]', o).onclick = () => { i.visible = !i.visible; S.sel = S.sel.filter(x => x !== i); commit(); }; $('[data-k]', o).onclick = () => { i.locked = !i.locked; S.sel = S.sel.filter(x => x !== i); commit(); }; o.ondragstart = e => { drag = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', nombre(i)); }; o.ondragend = () => { drag = null; }; o.ondragenter = () => { $$('.ob.dr').forEach(x => x.classList.remove('dr')); o.classList.add('dr'); };
    });
  });
}
function examen() {
  const V = visibles(), tx = V.flatMap(i => hojas(i)).filter(esT), co = coloresDoc(), cuer = t => t.data.txt.s * Math.hypot(t.data.m[0], t.data.m[1]), f = [...new Set(tx.map(t => t.data.txt.f))], m = margen(), H = hoja(), nod = V.flatMap(vect).filter(v => !esT(v)).reduce((s, v) => s + nNodos(v), 0), cr = new Map();
  const fuera = tx.filter(t => { const b = t.bounds; return b.left < m - .5 || b.top < m - .5 || b.right > H.width - m + .5 || b.bottom > H.height - m + .5; }), chico = tx.filter(t => S.doc.u === 'mm' ? cuer(t) * .75 < 8 : cuer(t) < S.doc.w * .018);
  const mal = tx.filter(t => { const p = leePint(t, 'fill'); if (p.t !== 'liso') return false; let bg = S.doc.bg || '#FFFFFF'; const c = t.bounds.center; V.forEach(i => { if (i !== t && i.isBelow(t)) vect(i).forEach(v => { if (v.fillColor && v.contains(c)) { const q = leePint(v, 'fill'); if (q.t === 'liso' && q.a > .6) bg = q.c; } }); }); const k = contr(p.c, bg); cr.set(t, k); return k < (cuer(t) * .75 >= 18 ? 3 : 4.5); });
  return {V, tx, co, f, fuera, chico, mal, nod, cr};
}
function pRev() {
  const x = examen(), li = (ok, b, t) => `<div class="rv"><i class="${ok ? 'ok' : 'av'}" role="img" aria-label="${ok ? 'Bien' : 'Aviso'}">${ok ? '✓' : '!'}</i><div><b>${b}</b>${t}</div></div>`, q = S.enc != null && D.ENCARGOS[S.enc], tt = t => '«' + esc(t.data.txt.t.replace(/\s+/g, ' ').slice(0, 22)) + '»', tres = L => L.slice(0, 3).map(tt).join(', '); let h = '';
  if (q) {
    const he = S.doc.enc || {}, A = {colores: n => li(x.co.length && x.co.length <= n, 'Hasta ' + n + ' colores', 'Ahora usas ' + x.co.length + '.'), texto: () => li(x.tx.length, 'Lleva texto', x.tx.length ? 'Sí.' : 'Todavía no.'), sintexto: () => li(!x.tx.length, 'Sin palabras', x.tx.length ? 'Hay texto en el diseño.' : 'Correcto.'), nodos: n => li(x.V.length && x.nod <= n, 'Forma sencilla', 'Tiene ' + x.nod + ' nodos. Procura no pasar de ' + n + '.')};
    h += `<div class="bl"><h3>Encargo</h3><b>${q.t}</b><p class="mut" style="font-size:13.5px;color:#40465c">${q.b}</p>${q.r.map((r, k) => `<div class="rv"><label><input type="checkbox" data-he="${k}"${he[k] ? ' checked' : ''}><span>${r}</span></label></div>`).join('')}${q.a.map(a => { const [k, n] = a.split(':'); return A[k] ? A[k](n) : ''; }).join('')}</div>`;
  }
  h += '<div class="bl"><h3>Revisión del diseño</h3>'; if (!x.V.length) h += '<p class="mut">Cuando dibujes algo, aquí verás si hay detalles que mejorar.</p>'; else {
    h += li(x.co.length <= 5, x.co.length + (x.co.length === 1 ? ' color' : ' colores'), x.co.length <= 5 ? 'Una paleta corta ayuda a que todo parezca del mismo diseño.' : 'Son muchos. Prueba a quedarte con tres o cuatro.') + sws(x.co.slice(0, 16));
    if (x.tx.length) h += li(x.f.length <= 2, x.f.length + (x.f.length === 1 ? ' tipografía' : ' tipografías'), x.f.length <= 2 ? 'Bien. Con una o dos basta.' : 'Usa como mucho dos y cambia el tamaño o el grosor.') + li(!x.chico.length, 'Tamaño del texto', x.chico.length ? 'Se leerá mal ' + tres(x.chico) + '. Hazlo más grande.' : 'Todos los textos tienen un cuerpo legible.') + li(!x.fuera.length, 'Margen', x.fuera.length ? 'Demasiado cerca del borde está ' + tres(x.fuera) + '.' : 'Los textos respetan el margen de seguridad.') + li(!x.mal.length, 'Contraste del texto', x.mal.length ? 'Poco contraste en ' + x.mal.slice(0, 3).map(t => tt(t) + ' (' + x.cr.get(t).toFixed(1).replace('.', ',') + ')').join(', ') + '.' : 'Se distingue bien del fondo.') + '<p class="mut">El contraste se calcula con los colores lisos. Sobre una foto o un degradado, compruébalo tú con la vista.</p>';
    h += li(x.nod < 600, x.nod + ' nodos en las formas', x.nod < 600 ? 'Un dibujo limpio, fácil de editar.' : 'Hay muchos. Trazado y Simplificar puede ayudarte.');
  }
  $('#pb').innerHTML = h + '<button class="b w" id="rP">Probar mi diseño</button></div>'; $$('[data-he]').forEach(e => { e.onchange = () => { S.doc.enc = {...(S.doc.enc || {}), [e.dataset.he]: e.checked}; commit(); }; }); $('#rP').onclick = probar;
  $$('#pb .sw [data-c]').forEach(b => { b.title = 'Seleccionar lo que tiene ' + b.dataset.c; b.setAttribute('aria-label', b.title); b.onclick = () => { if (S.tool !== 'sel') herr('sel'); sel(visibles().filter(i => !i.locked && !i.parent.locked && vect(i).some(v => ['fill', 'stroke'].some(k => { const p = leePint(v, k); return p.c === b.dataset.c || (p.st && p.st.some(s => s.c === b.dataset.c)); })))); }; });
}
$$('.tabs button').forEach((b, k, A) => { b.onclick = () => { S.tab = b.dataset.t; panel(); $('#pb').scrollTop = 0; }; b.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.stopPropagation(); const n = A[(k + d + 3) % 3]; n.click(); n.focus(); } }; });

/* ================= teclado, portapapeles y arrastre ================= */
const escribe = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/^(checkbox|color|range)$/.test(e.target.type);
function flecha(e) {
  const d = px(S.doc.u === 'mm' ? .5 : 1) * (e.shiftKey ? 10 : 1), v = new Point({ArrowUp: [0, -d], ArrowDown: [0, d], ArrowLeft: [-d, 0], ArrowRight: [d, 0]}[e.key]), n = S.tool === 'nod' && S.ns.length; if (n) { suelta(S.nit); S.ns.forEach(s => { s.point = s.point.add(v); }); } else mover(S.sel, v);
  pinta(); clearTimeout(flecha.t); flecha.t = setTimeout(() => { if (n && S.nit) commitN(); else commit(); }, 350);
}
addEventListener('keydown', e => {
  if ($('.cps-ov')) return; const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), A = document.activeElement, enL = A === ov || A === document.body; if (m && k === 's') { e.preventDefault(); return guardar(e.shiftKey); } if (escribe(e)) return;
  if (m) { const f = {z: () => e.shiftKey ? rehacer() : deshacer(), y: rehacer, d: () => { if (S.sel.length) { duplica(14 / z()); commit(); } }, g: () => e.shiftKey ? desagrupa() : agrupa(), a: selTodo, c: copia, x: () => { copia(); borra(); }, arrowup: () => S.sel.length && ordena(e.shiftKey ? 'frente' : 'sube'), arrowdown: () => S.sel.length && ordena(e.shiftKey ? 'fondo' : 'baja')}[k]; if (f) { e.preventDefault(); f(); } return; }
  if (e.key === ' ' && enL) { e.preventDefault(); if (!espacio) { espacio = true; cursor(); } return; }
  if (e.key === 'Escape') { if (op) { op.cancel(); op = null; sg = []; return pinta(); } if (pen) return finPluma(); if (S.dentro) { const g = S.dentro; S.dentro = null; return sel([g]); } if (S.tool !== 'sel') return herr('sel'); return sel([]); }
  if (e.key === 'Enter' && pen) { e.preventDefault(); return finPluma(); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (pen) { pen.p.lastSegment.remove(); if (!pen.p.segments.length) finPluma(true); return pinta(); } return borra(); }
  if (/^Arrow/.test(e.key)) { if (enL && S.sel.length) { e.preventDefault(); flecha(e); } return; }
  if (e.key === 'Tab' && A === ov) { const L = visibles().filter(i => !i.locked && !i.parent.locked), i = L.indexOf(S.sel[0]), n = i < 0 ? (e.shiftKey ? L.length - 1 : 0) : i + (e.shiftKey ? -1 : 1); if (L[n]) { e.preventDefault(); sel([L[n]]); } return; }
  if (e.altKey) return; const t = TOOLS.find(x => x[2] && x[2].toLowerCase() === k); if (t) { e.preventDefault(); herr(t[0]); } const cx = lz.clientWidth / 2, cy = lz.clientHeight / 2; if (k === '0') encaja(); if (k === '+') zoomEn(cx, cy, 1.25); if (k === '-') zoomEn(cx, cy, .8);
});
addEventListener('keyup', e => { if (e.key === ' ') { espacio = false; cursor(); } }); addEventListener('blur', () => { espacio = false; });
addEventListener('paste', e => { if (escribe(e) || $('.cps-ov')) return; const q = e.clipboardData, f = q && [...q.files].find(x => /^image\//.test(x.type)), t = q && q.getData('text/plain'); e.preventDefault(); if (f) entra(f); else if (t && /<svg[\s>]/i.test(t.slice(0, 600))) entraSVG(t); else pega(); });
lz.addEventListener('dragover', e => { if (!drag) e.preventDefault(); }); lz.addEventListener('drop', e => { if (drag) { drag = null; return; } e.preventDefault(); entra(e.dataTransfer.files[0]); });
$('#fi').onchange = e => { const f = e.target.files[0]; entra(f); e.target.value = ''; };
$('#zm').onclick = () => zoomEn(lz.clientWidth / 2, lz.clientHeight / 2, .8); $('#zp').onclick = () => zoomEn(lz.clientWidth / 2, lz.clientHeight / 2, 1.25); $('#zt').onclick = () => encaja();

/* ================= arranque ================= */
$('#bar').replaceWith(C.barra('diseno', {guardar: () => guardar(), entregar, ayuda, onAbrir: abrir}));
capaUI(); barraH(); mide(); let anc = lz.clientWidth; new ResizeObserver(() => { mide(); if (Math.abs(lz.clientWidth - anc) > 120 && !op) encaja(); anc = lz.clientWidth; }).observe(lz);
nuevoDoc('Publicación cuadrada', 1080, 1080, 'px'); clearTimeout(commit.t); C.estado(''); dib();
window.CPDIS = {S, P, D, carga, serie, svgTxt, lienzo, pdf, mosaico, boole, sel, commit, herr, abreReto, retoNota, OBJ, FORMA, nuevoDoc, vectoriza, meteImagen, entraSVG, circulo, cuadricula, contorno, hace: haceTxt, trazoForma, txtCurva, recorta, desagrupa, agrupa, nuevoTxt, cambiaTxt, REC, MASK, abreRec, quitaColor, repinta, pinta, todos, examen, probar, hoja, enTrazado, separa, simplifica, deshacer, rehacer, estilo, mete, p2s, encaja, guardar, abrir, exportar, entregar, retos, encargos, lecciones, nuevo, panel, MENUS};
(async () => {
  const ab = C.param('abrir'); if (ab) { const p = await C.obtener(ab).catch(() => null); if (p) return abrir(p); aviso('Ese trabajo no está en la biblioteca de este navegador.'); }
  const h = location.hash.slice(1), en = /^encargo-(\d)$/.exec(h), v = h === 'cartel' ? delBoceto : en && D.ENCARGOS[en[1]] ? () => abreEnc(+en[1]) : {retos, encargos, lecciones}[h]; let a = null; try { a = JSON.parse(localStorage.getItem('cps.dis.auto')); } catch (e) {}
  if (a && a.t) {
    try { await carga(a.t, a.pid); if (!v) return aviso('Aquí tienes tu último diseño', 3500); } catch (e) { console.error(e); nuevoDoc('Publicación cuadrada', 1080, 1080, 'px'); }
    /* si se llega con un encargo o un boceto, lo que había sin guardar no se pierde */
    if ((h === 'cartel' || en) && todos().length) { const n = S.doc.nom; S.doc.nom = n === 'Sin título' ? 'Diseño sin terminar' : n; S.pid = S.pid || 'd' + Date.now().toString(36); try { const c = await lienzo(420 / Math.max(S.doc.w, S.doc.h), {}), ya = await C.obtener(S.pid).catch(() => null); await C.guardar({id: ya ? S.pid : null, nombre: S.doc.nom, herramienta: 'diseno', formato: 'svg', datos: new Blob([svgTxt()], {type: 'image/svg+xml'}), fuente: new Blob([serie()], {type: 'application/json'}), fuenteTipo: 'creadis', mini: C.miniDe(c), medidas: [uni(S.doc.w), uni(S.doc.h)], unidades: S.doc.u, asignatura: 'Educación Plástica'}); aviso('Tu diseño anterior está en Mi biblioteca', 4500); } catch (e) { console.error(e); return aviso('Guarda antes el diseño que tienes abierto.', 5000); } }
  }
  if (v && h) history.replaceState(null, '', location.pathname); (v || (() => nuevo(1)))();
})();
})();
