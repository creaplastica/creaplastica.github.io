/* CreaStudio · módulo común (biblioteca, barra, Enviar a VR, entregar)
   Rubén López Fernández · CC BY-NC-SA 4.0
   Todo se guarda en este navegador (IndexedDB). Nada sale del dispositivo salvo al entregar al profesor. */
(function () {
  'use strict';
  if (window.CPS) return;
  const DBN = 'creaplastica-studio', MAXV = 12;
  const HERR = {cad2d: 'CAD 2D', cad3d: 'CAD 3D', sculpt: 'Sculpt 3D', moldes: 'Moldes 3D', moda: 'Moda 3D', diseno: 'Diseño', vr: 'VR'};
  const URLS = {inicio: '/studio/', cad2d: '/3d/#2d', cad3d: '/3d/', sculpt: '/studio/sculpt/', moldes: '/studio/moldes/', moda: '/studio/moda/', diseno: '/studio/diseno/', vr: '/vr/'};
  const ASIG = ['Sin asignatura', 'Dibujo Técnico', 'Educación Plástica', 'Volumen', 'Diseño', 'Cerámica', 'Proyectos'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- base de datos ---------- */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((ok, ko) => {
      if (!window.indexedDB) return ko(new Error('Este navegador no guarda datos.'));
      const r = indexedDB.open(DBN, 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('proyectos')) d.createObjectStore('proyectos', {keyPath: 'id'});
        if (!d.objectStoreNames.contains('versiones')) { const v = d.createObjectStore('versiones', {keyPath: 'k'}); v.createIndex('pid', 'pid'); }
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    return dbp;
  }
  function tx(st, mode, fn) {
    return db().then(d => new Promise((ok, ko) => {
      const t = d.transaction(st, mode); let out;
      t.oncomplete = () => ok(out); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error || new Error('Sin espacio para guardar.'));
      out = fn(t);
    }));
  }
  const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function autor() { try { const p = JSON.parse(localStorage.getItem('ap.perfil')) || {}; return p.n || ''; } catch (e) { return ''; } }

  async function lista() {
    const d = await db();
    const all = await req(d.transaction('proyectos').objectStore('proyectos').getAll());
    return all.map(p => { const c = Object.assign({}, p); delete c.datos; delete c.fuente; return c; }).sort((a, b) => (b.actualizado || 0) - (a.actualizado || 0));
  }
  async function obtener(id) { const d = await db(); return req(d.transaction('proyectos').objectStore('proyectos').get(id)); }
  /* guardar({id?, nombre, herramienta, formato:'glb', datos:Blob, fuente?:Blob, fuenteTipo?, mini?, medidas?:[x,y,z], unidades?, asignatura?}) */
  async function guardar(o) {
    const ahora = Date.now();
    let p = o.id ? await obtener(o.id) : null;
    if (!p) p = {id: o.id || uid(), creado: ahora, version: 0, autor: autor(), asignatura: o.asignatura || 'Sin asignatura'};
    p.nombre = (o.nombre || p.nombre || 'Sin título').slice(0, 80);
    p.herramienta = o.herramienta || p.herramienta || 'cad3d';
    p.formato = o.formato || 'glb';
    p.unidades = o.unidades || p.unidades || 'mm';
    if (o.medidas) p.medidas = o.medidas.map(v => Math.round(v * 10) / 10);
    if (o.asignatura) p.asignatura = o.asignatura;
    if (o.mini) p.mini = o.mini;
    if (o.datos) p.datos = o.datos;
    if (o.fuente !== undefined) { p.fuente = o.fuente; p.fuenteTipo = o.fuenteTipo || p.fuenteTipo; }
    if (!p.autor) p.autor = autor();
    p.version = (p.version || 0) + 1; p.actualizado = ahora; p.tam = p.datos ? p.datos.size : 0;
    await tx(['proyectos', 'versiones'], 'readwrite', t => {
      t.objectStore('proyectos').put(p);
      t.objectStore('versiones').put({k: p.id + '#' + p.version, pid: p.id, version: p.version, fecha: ahora, datos: p.datos, fuente: p.fuente, fuenteTipo: p.fuenteTipo, mini: p.mini, medidas: p.medidas, herramienta: p.herramienta});
    });
    // conservar solo las últimas versiones
    try {
      const vs = await versiones(p.id);
      const sobran = vs.slice(MAXV);
      if (sobran.length) await tx('versiones', 'readwrite', t => sobran.forEach(v => t.objectStore('versiones').delete(v.k)));
    } catch (e) {}
    avisar();
    return p.id;
  }
  async function versiones(id) {
    const d = await db();
    const vs = await req(d.transaction('versiones').objectStore('versiones').index('pid').getAll(id));
    return vs.sort((a, b) => b.version - a.version);
  }
  async function restaurar(id, version) {
    const d = await db();
    const v = await req(d.transaction('versiones').objectStore('versiones').get(id + '#' + version));
    if (!v) throw new Error('Esa versión ya no está.');
    return guardar({id, datos: v.datos, fuente: v.fuente, fuenteTipo: v.fuenteTipo, mini: v.mini, medidas: v.medidas});
  }
  async function borrar(id) {
    const vs = await versiones(id);
    await tx(['proyectos', 'versiones'], 'readwrite', t => { t.objectStore('proyectos').delete(id); vs.forEach(v => t.objectStore('versiones').delete(v.k)); });
    avisar();
  }
  async function renombrar(id, nombre, asignatura) {
    const p = await obtener(id); if (!p) return;
    if (nombre) p.nombre = nombre.slice(0, 80); if (asignatura) p.asignatura = asignatura;
    await tx('proyectos', 'readwrite', t => t.objectStore('proyectos').put(p)); avisar();
  }
  async function borrarTodo() { await tx(['proyectos', 'versiones'], 'readwrite', t => { t.objectStore('proyectos').clear(); t.objectStore('versiones').clear(); }); avisar(); }
  function avisar() { try { const bc = new BroadcastChannel('cps'); bc.postMessage('cambio'); bc.close(); } catch (e) {} document.dispatchEvent(new CustomEvent('cps-cambio')); }

  /* ---------- utilidades ---------- */
  function miniDe(canvas, max) {
    max = max || 320;
    try {
      const k = Math.min(1, max / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(canvas.width * k)); c.height = Math.max(1, Math.round(canvas.height * k));
      const x = c.getContext('2d'); x.fillStyle = '#EAF0F8'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', .72);
    } catch (e) { return ''; }
  }
  function toast(t, ms) {
    const d = document.createElement('div'); d.className = 'cps-toast'; d.setAttribute('role', 'status'); d.textContent = t;
    document.body.appendChild(d); setTimeout(() => d.remove(), ms || 2600);
  }
  function descargar(blob, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  const limpio = s => (String(s || 'modelo').replace(/[^\wáéíóúñüÁÉÍÓÚÑÜ -]/g, '').trim().slice(0, 50) || 'modelo');
  function b64(blob) { return new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = ko; r.readAsDataURL(blob); }); }
  function fecha(t) { const d = new Date(t), h = new Date(); if (d.toDateString() === h.toDateString()) return 'hoy ' + d.toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'}); return d.toLocaleDateString('es-ES', {day: 'numeric', month: 'short'}); }
  function urlAbrir(herr, id) { const u = URLS[herr] || '/studio/'; const base = u.split('#')[0]; return base + '?abrir=' + encodeURIComponent(id) + (u.includes('#') ? '#' + u.split('#')[1] : ''); }
  function enviarVR(id) { const w = window.open('/vr/?abrir=' + encodeURIComponent(id), '_blank'); if (!w) location.href = '/vr/?abrir=' + encodeURIComponent(id); }
  function param(n) { try { return new URLSearchParams(location.search).get(n); } catch (e) { return null; } }

  /* ---------- barra superior común ---------- */
  const IC = {
    lib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h6l2 2h10v11H3z"/></svg>',
    vr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8h18v9h-6l-3-3-3 3H3z"/><circle cx="8" cy="12" r="1.3"/><circle cx="16" cy="12" r="1.3"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-6h8v6"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12l16-8-6 16-2-6z"/></svg>'
  };
  const LOGO = '<svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true"><path d="M15 2l11.3 6.5v13L15 28 3.7 21.5v-13z" fill="none" stroke="#D8B04A" stroke-width="2.4"/><path d="M19.5 11.2a5.6 5.6 0 1 0 0 7.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
  /* barra(activa, {guardar, vr, entregar, ayuda, estado}) → elemento */
  function barra(activa, op) {
    op = op || {};
    const el = document.createElement('header'); el.className = 'cps-bar';
    const nav = [['inicio', 'Inicio'], ['diseno', 'Diseño'], ['cad2d', 'CAD 2D'], ['cad3d', 'CAD 3D'], ['sculpt', 'Sculpt 3D'], ['moldes', 'Moldes 3D'], ['moda', 'Moda 3D'], ['vr', 'VR']];
    el.innerHTML = `<a class="cps-b cps-back" href="/" data-s="Web" aria-label="Volver a la web CreaPlástica" title="Volver a la web CreaPlástica"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 6l-6 6 6 6M4 12h16"/></svg><span class="t">Web</span></a><a class="cps-logo" href="/studio/" title="CreaStudio" aria-label="CreaStudio, inicio">${LOGO}<span>Crea<b>Studio</b></span></a>
<nav class="cps-nav" aria-label="Herramientas de CreaStudio">${nav.map(([k, t]) => `<a href="${URLS[k]}"${k === activa ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<div class="cps-acts"><span class="cps-st" id="cpsEstado">${esc(op.estado || '')}</span>
${op.ayuda ? `<button class="cps-b" id="cpsAyuda" data-s="Ayuda" aria-label="Ayuda y atajos">${IC.help}</button>` : ''}
<button class="cps-b" id="cpsLib" data-s="Biblioteca" aria-label="Mi biblioteca">${IC.lib}<span class="t">Mi biblioteca</span></button>
${op.guardar ? `<button class="cps-b" id="cpsGuardar" data-s="Guardar" aria-label="Guardar">${IC.save}<span class="t">Guardar</span></button>` : ''}
${op.entregar ? `<button class="cps-b" id="cpsEntregar" data-s="Entregar" aria-label="Entregar">${IC.send}<span class="t">Entregar</span></button>` : ''}
${op.vr ? `<button class="cps-b gold" id="cpsVR" data-s="A VR" aria-label="Enviar a VR">${IC.vr}<span class="t">Enviar a VR</span></button>` : ''}</div>`;
    const on = (id, f) => { const b = el.querySelector(id); if (b && f) b.onclick = f; };
    on('#cpsLib', () => biblioteca({onAbrir: op.onAbrir}));
    on('#cpsGuardar', op.guardar); on('#cpsVR', op.vr); on('#cpsEntregar', op.entregar); on('#cpsAyuda', op.ayuda);
    return el;
  }
  function estado(t) { const s = document.getElementById('cpsEstado'); if (s) s.textContent = t; }

  /* ---------- ventanas ---------- */
  function ventana(titulo, cuerpo, pie, sm) {
    const ov = document.createElement('div'); ov.className = 'cps-ov';
    ov.innerHTML = `<div class="cps-win${sm ? ' sm' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="cps-wh"><h2>${esc(titulo)}</h2><button class="cps-x" aria-label="Cerrar">×</button></div><div class="cps-wb"></div>${pie !== false ? '<div class="cps-wf"></div>' : ''}</div>`;
    const body = ov.querySelector('.cps-wb'); if (typeof cuerpo === 'string') body.innerHTML = cuerpo; else if (cuerpo) body.appendChild(cuerpo);
    const close = () => { ov.remove(); document.removeEventListener('keydown', k); };
    const k = e => { if (e.key === 'Escape') close(); };
    ov.querySelector('.cps-x').onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
    document.addEventListener('keydown', k); document.body.appendChild(ov);
    setTimeout(() => { const f = ov.querySelector('input,button:not(.cps-x)'); if (f) f.focus(); }, 30);
    return {ov, body, pie: ov.querySelector('.cps-wf'), close};
  }
  function ayuda(titulo, filas, nota) {
    ventana(titulo || 'Ayuda y atajos', `<div class="cps-kbd">${filas.map(([k, t]) => `<kbd>${esc(k)}</kbd><span>${esc(t)}</span>`).join('')}</div>${nota ? `<p class="cps-note" style="margin-top:14px">${nota}</p>` : ''}`, false, true);
  }
  function preguntar(titulo, etiqueta, valor) {
    return new Promise(ok => {
      const w = ventana(titulo, `<label class="cps-lab" for="cpsQ">${esc(etiqueta)}</label><input class="cps-in" id="cpsQ" maxlength="80" value="${esc(valor || '')}">`, true, true);
      const b = document.createElement('button'); b.className = 'cps-btn pri'; b.textContent = 'Aceptar';
      const c = document.createElement('button'); c.className = 'cps-btn'; c.textContent = 'Cancelar';
      w.pie.append(c, b); const inp = w.body.querySelector('input');
      const fin = v => { w.close(); ok(v); };
      b.onclick = () => fin(inp.value.trim() || null); c.onclick = () => fin(null);
      inp.onkeydown = e => { if (e.key === 'Enter') b.click(); };
      setTimeout(() => { inp.focus(); inp.select(); }, 40);
    });
  }

  /* ---------- biblioteca ---------- */
  /* biblioteca({onAbrir(proyecto), herramienta}) */
  async function biblioteca(op) {
    op = op || {};
    const w = ventana('Mi biblioteca', '', true);
    let filtro = 'todo', asig = 'todas';
    const nota = document.createElement('p'); nota.className = 'cps-note'; nota.style.margin = '0';
    nota.textContent = 'Tus trabajos se guardan en este navegador. Descarga una copia de los importantes. Solo salen de aquí cuando los entregas a tu profesor.';
    const borrarT = document.createElement('button'); borrarT.className = 'cps-btn del'; borrarT.textContent = 'Borrar mis trabajos de este ordenador';
    borrarT.onclick = async () => { if (confirm('¿Borrar todos tus trabajos de CreaStudio en este navegador? No se puede deshacer.')) { await borrarTodo(); pintar(); toast('Biblioteca vaciada'); } };
    w.pie.style.justifyContent = 'space-between'; w.pie.append(nota, borrarT);
    async function pintar() {
      let L = [];
      try { L = await lista(); } catch (e) { w.body.innerHTML = '<div class="cps-empty">Este navegador no permite guardar trabajos.</div>'; return; }
      const herrs = ['todo', ...Object.keys(HERR).filter(h => L.some(p => p.herramienta === h))];
      const asigs = ['todas', ...ASIG.filter(a => L.some(p => (p.asignatura || 'Sin asignatura') === a))];
      const vis = L.filter(p => (filtro === 'todo' || p.herramienta === filtro) && (asig === 'todas' || (p.asignatura || 'Sin asignatura') === asig));
      w.body.innerHTML = `<div class="cps-filt" role="group" aria-label="Herramienta">${herrs.map(h => `<button data-f="${h}" aria-pressed="${h === filtro}">${h === 'todo' ? 'Todo' : HERR[h]}</button>`).join('')}</div>
${asigs.length > 2 ? `<div class="cps-filt" role="group" aria-label="Asignatura">${asigs.map(a => `<button data-a="${esc(a)}" aria-pressed="${a === asig}">${a === 'todas' ? 'Todas las asignaturas' : esc(a)}</button>`).join('')}</div>` : ''}
${vis.length ? `<div class="cps-grid">${vis.map(p => `<div class="cps-card" data-id="${esc(p.id)}">${p.mini ? `<img src="${p.mini}" alt="">` : '<div class="ph"></div>'}<div class="ci"><b>${esc(p.nombre)}</b>${esc(HERR[p.herramienta] || '')} · ${fecha(p.actualizado)} · v${p.version}${p.medidas ? `<br>${p.medidas.map(v => String(v).replace('.', ',')).join(' × ')} ${esc(p.unidades || 'mm')}` : ''}<br>${esc(p.asignatura || 'Sin asignatura')}</div>
<div class="ca">${op.onAbrir ? '<button class="gold" data-ac="usar">Abrir aquí</button>' : ''}<button data-ac="ir">Abrir en ${esc(HERR[p.herramienta] || 'su herramienta')}</button>${p.herramienta === 'diseno' ? '' : '<button data-ac="vr">Enviar a VR</button>'}<button data-ac="ver">Versiones</button><button data-ac="dl">Descargar</button><button data-ac="ren">Renombrar</button><button data-ac="asig">Asignatura</button><button data-ac="del" aria-label="Borrar ${esc(p.nombre)}">Borrar</button></div></div>`).join('')}</div>` : '<div class="cps-empty">Aún no hay trabajos guardados. Pulsa Guardar en cualquier herramienta de CreaStudio.</div>'}`;
      w.body.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtro = b.dataset.f; pintar(); });
      w.body.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { asig = b.dataset.a; pintar(); });
      w.body.querySelectorAll('.cps-card').forEach(c => c.querySelectorAll('[data-ac]').forEach(b => b.onclick = () => accion(c.dataset.id, b.dataset.ac)));
    }
    async function accion(id, ac) {
      const p = await obtener(id); if (!p) return;
      if (ac === 'usar') { w.close(); op.onAbrir(p); }
      else if (ac === 'ir') location.href = urlAbrir(p.herramienta, id);
      else if (ac === 'vr') enviarVR(id);
      else if (ac === 'dl') { if (p.datos) descargar(p.datos, limpio(p.nombre) + '.' + (p.formato || 'glb')); if (p.fuente) descargar(p.fuente, limpio(p.nombre) + '.' + (p.fuenteTipo || 'dat')); }
      else if (ac === 'ren') { const n = await preguntar('Renombrar', 'Nombre del trabajo', p.nombre); if (n) { await renombrar(id, n); pintar(); } }
      else if (ac === 'asig') {
        const v = ventana('Asignatura', `<div class="cps-filt">${ASIG.map(a => `<button data-s="${esc(a)}" aria-pressed="${a === (p.asignatura || 'Sin asignatura')}">${esc(a)}</button>`).join('')}</div>`, false, true);
        v.body.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => { await renombrar(id, null, b.dataset.s); v.close(); pintar(); });
      }
      else if (ac === 'del') { if (confirm('¿Borrar «' + p.nombre + '» y todas sus versiones?')) { await borrar(id); pintar(); } }
      else if (ac === 'ver') {
        const vs = await versiones(id);
        const v = ventana('Versiones de «' + p.nombre + '»', vs.map(x => `<div class="cps-ver">${x.mini ? `<img src="${x.mini}" alt="">` : '<img alt="">'}<div><b>Versión ${x.version}</b><br>${new Date(x.fecha).toLocaleString('es-ES')}</div>${x.version === p.version ? '<span class="cps-note">Actual</span>' : `<button class="cps-btn" data-v="${x.version}">Recuperar</button>`}</div>`).join('') + '<p class="cps-note">Se guardan las últimas ' + MAXV + ' versiones. Al recuperar una, se crea una versión nueva con ese contenido.</p>', false, true);
        v.body.querySelectorAll('[data-v]').forEach(b => b.onclick = async () => { await restaurar(id, +b.dataset.v); v.close(); pintar(); toast('Versión recuperada'); });
      }
    }
    pintar();
    const re = () => { if (document.body.contains(w.ov)) pintar(); else document.removeEventListener('cps-cambio', re); };
    document.addEventListener('cps-cambio', re);
    return w;
  }

  /* ---------- entregar al profesor (mismo sistema que la web) ---------- */
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function tok() { let t = lsGet('ap.tok'); if (typeof t === 'string' && t.length >= 24) return t; const a = new Uint8Array(16); crypto.getRandomValues(a); t = Array.from(a, b => ('0' + b.toString(16)).slice(-2)).join(''); lsSet('ap.tok', t); return t; }
  /* entregar({herramienta, actividad, detalle, opciones:[{v,t,get:async()=>Blob,ext}], mini}) */
  function entregar(o) {
    const cl = lsGet('ap.clase'), p = lsGet('ap.perfil') || {}, shared = localStorage.getItem('ap.compartido') === '1';
    const w = ventana('Entregar a tu profesor', `${cl && cl.u ? `<p class="cps-note" style="margin-top:0">Se enviará a la clase de <b>${esc(cl.p || 'tu profesor')}</b>.</p>` : '<p class="cps-note" style="margin-top:0">Todavía no estás conectado a ninguna clase. Abre en este navegador el enlace o el QR que te dé tu profesor en la web CreaPlástica. Mientras tanto puedes descargar el archivo.</p>'}
<label class="cps-lab" for="cpsN">Nombre y apellidos</label><input class="cps-in" id="cpsN" value="${shared ? '' : esc(p.n || '')}">
<div style="display:flex;gap:10px"><div style="flex:1"><label class="cps-lab" for="cpsG">Grupo</label><input class="cps-in" id="cpsG" value="${shared ? '' : esc(p.g || '')}"></div><div style="flex:1"><label class="cps-lab" for="cpsC">Código de clase</label><input class="cps-in" id="cpsC" value="${shared ? '' : esc(p.c || '')}"></div></div>
<label class="cps-lab" for="cpsA">Actividad</label><input class="cps-in" id="cpsA" value="${esc(o.actividad || '')}">
<label class="cps-lab" for="cpsW">Qué envías</label><select class="cps-in" id="cpsW">${o.opciones.map(x => `<option value="${x.v}">${esc(x.t)}</option>`).join('')}</select>
<label class="cps-lab" for="cpsM">Comentario (opcional)</label><input class="cps-in" id="cpsM">
<p class="cps-note" id="cpsMsg" role="status"></p>`, true, true);
    const dl = document.createElement('button'); dl.className = 'cps-btn'; dl.textContent = 'Descargar';
    const go = document.createElement('button'); go.className = 'cps-btn pri'; go.textContent = 'Entregar'; go.disabled = !(cl && cl.u);
    w.pie.append(dl, go);
    const opt = () => o.opciones.find(x => x.v === w.body.querySelector('#cpsW').value);
    const msg = t => { w.body.querySelector('#cpsMsg').textContent = t; };
    dl.onclick = async () => { const x = opt(); const b = await x.get(); if (b) descargar(b, limpio(w.body.querySelector('#cpsA').value) + '.' + x.ext); };
    go.onclick = async () => {
      const v = id => w.body.querySelector(id).value.trim();
      const n = v('#cpsN'), g = v('#cpsG'), c = v('#cpsC').toUpperCase();
      if (!n) return w.body.querySelector('#cpsN').focus(); if (!g) return w.body.querySelector('#cpsG').focus(); if (!c) return w.body.querySelector('#cpsC').focus();
      if (!shared) lsSet('ap.perfil', Object.assign({}, p, {n, g, c}));
      go.disabled = true; msg('Preparando…');
      const x = opt(); let blob;
      try { blob = await x.get(); } catch (e) { blob = null; }
      if (!blob) { msg('No hay nada que enviar todavía.'); go.disabled = false; return; }
      if (blob.size > 24e6) { msg('El archivo es demasiado grande para enviarlo. Descárgalo y entrégalo a mano, o envía una captura.'); go.disabled = false; return; }
      const act = 'CreaStudio · ' + (HERR[o.herramienta] || '') + ' · ' + (v('#cpsA') || 'Trabajo');
      const d = {fecha: new Date().toLocaleString('es-ES'), nombre: n, grupo: g, codigo: c, actividad: act, resultado: 'Entregado',
        detalle: (o.detalle || '') + (v('#cpsM') ? '. Comentario ' + v('#cpsM') : ''), enlace: '', archivo: await b64(blob), mime: blob.type || 'application/octet-stream',
        eid: uid(), tok: tok()};
      try {
        const log = lsGet('ap.entregas') || []; log.unshift({id: d.eid, fecha: d.fecha, actividad: act, resultado: d.resultado, enviada: true, sec: o.herramienta === 'cad2d' || o.herramienta === 'cad3d' ? 'cad' : 'studio', tipo: o.herramienta === 'vr' ? 'vr' : 'cad', mini: o.mini || undefined});
        log.forEach((e, i) => { if (i >= 40 && e.mini) delete e.mini; }); lsSet('ap.entregas', log.slice(0, 100));
      } catch (e) {}
      msg('Enviando…');
      fetch(cl.u, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(d)})
        .then(() => { msg('✓ Entregado a ' + (cl.p || 'tu profesor') + '.'); toast('Entregado'); setTimeout(w.close, 1500); },
          () => { msg('No se ha podido enviar. Comprueba la conexión o descarga el archivo.'); go.disabled = false; });
    };
  }


  /* ---------- lecciones paso a paso ---------- */
  /* lecciones(titulo, clave, [{t, nivel, pasos:[...]}]) */
  function lecciones(titulo, clave, L) {
    const k = 'cps.lec.' + clave; let hecho = lsGet(k) || {};
    const w = ventana(titulo, '', false);
    const pintar = () => {
      const n = L.filter((x, i) => hecho[i]).length;
      w.body.innerHTML = `<p class="cps-note" style="margin-top:0">${n} de ${L.length} lecciones hechas. Ábrelas y sigue los pasos con la herramienta abierta al lado.</p>` + L.map((x, i) => `<details style="border:1px solid #E3E7EE;border-radius:10px;padding:10px 12px;margin-bottom:8px"${i === 0 && !n ? ' open' : ''}><summary style="cursor:pointer;font-weight:600">${hecho[i] ? '✓ ' : ''}${esc(x.t)} <span class="cps-note">· ${esc(x.nivel)}</span></summary><ol style="margin:10px 0 8px;padding-left:20px;line-height:1.55;font-size:14px">${x.pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol><label class="cps-note" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-l="${i}"${hecho[i] ? ' checked' : ''}> La he terminado</label></details>`).join('');
      w.body.querySelectorAll('[data-l]').forEach(c => c.onchange = () => { hecho[c.dataset.l] = c.checked; lsSet(k, hecho); pintar(); });
    };
    pintar(); return w;
  }

  window.CPS = {lecciones, HERR, URLS, ASIG, db, lista, obtener, guardar, versiones, restaurar, borrar, renombrar, borrarTodo,
    barra, estado, ventana, ayuda, preguntar, biblioteca, entregar, enviarVR, urlAbrir, param, miniDe, toast, descargar, limpio, esc};
})();
