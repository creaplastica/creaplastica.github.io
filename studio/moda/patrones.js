// CreaPlástica Studio · Moda 3D · patrones paramétricos (medidas en cm)
// Rubén López Fernández · CC BY-NC-SA 4.0
// Cada pieza: pts (puntos clave, sentido de recorrido), seg[k] para el tramo pts[k] → pts[k+1]:
//   null = recta, {c:[u,v]} = curva con punto de control, {arc:[r,a0,a1]} = arco centrado en el origen (grados).
// place: dónde empieza la pieza en 3D. Costura: {a:[pieza,tramo], b:[pieza,tramo], rev}

export const TALLAS = {
  S: {k: .94, pecho: 86, cintura: 68, cadera: 94, hombro: 18},
  M: {k: 1, pecho: 92, cintura: 74, cadera: 100, hombro: 19},
  L: {k: 1.07, pecho: 100, cintura: 82, cadera: 108, hombro: 20},
  XL: {k: 1.14, pecho: 108, cintura: 90, cadera: 116, hombro: 21}
};

// medidas de la talla elegida sobre el maniquí elegido
export function medidasDe(talla, med) {
  const k = (TALLAS[talla] || TALLAS.M).k, m = med || TALLAS.M;
  return {k, pecho: Math.round(m.pecho * k), cintura: Math.round(m.cintura * k), cadera: Math.round(m.cadera * k), hombro: Math.round((m.hombro || 19) * k * 10) / 10, talle: m.talle || 42};
}
const mirrorX = p => [-p[0], p[1]];

/* cuerpo superior (delantero o espalda) */
function cuerpo(T, P, espalda, opts) {
  const C4 = (T.pecho + P.holgura) / 4, S2 = opts.hombro ?? T.hombro, N2 = opts.cuello ?? 8;
  const nd = espalda ? 2.5 : (opts.escote ?? 9), sd = 4, sis = opts.sisa ?? 21, L = P.largo;
  const pts = [[-N2, 0], [N2, 0], [S2, -sd], [C4, -sis]];
  const seg = [{c: [0, -nd * 1.15]}, null, {c: [C4 - 1.5, -sis + 7]}];
  if (opts.cintura) {
    const W4 = (T.cintura + P.holgura) / 4, vy = -(T.talle || 42);
    pts.push([W4 + 1, vy]); seg.push({c: [C4 - 1, vy + 12]});
    pts.push([C4 + (opts.vuelo || 0), -L]); seg.push(null);
    seg.push(null);                                       // bajo
    pts.push([-C4 - (opts.vuelo || 0), -L]); pts.push([-W4 - 1, vy]); seg.push(null); seg.push({c: [-C4 + 1, vy + 12]});
  } else {
    pts.push([C4, -L]); seg.push(null);
    seg.push(null);
    pts.push([-C4, -L]); seg.push(null);
  }
  pts.push([-C4, -sis]); pts.push([-S2, -sd]);
  seg.push({c: [-C4 + 1.5, -sis + 7]}); seg.push(null);
  return {pts, seg};
}

export const PRENDAS = {
  camiseta: {
    t: 'Camiseta', icon: 'M8 6l4-2h8l4 2 4 6-4 2-1-2v14H9V12l-1 2-4-2z',
    params: [['largo', 'Largo del cuerpo', 50, 85, 1, 64], ['holgura', 'Holgura de pecho', 2, 24, 1, 10], ['manga', 'Largo de manga', 10, 60, 1, 20], ['puno', 'Ancho del puño', 22, 40, 1, 30]],
    build(P, T) {
      const f = cuerpo(T, P, false, {}), b = cuerpo(T, P, true, {});
      const len = (p, a) => { const s = p.seg[a], A = p.pts[a], B = p.pts[(a + 1) % p.pts.length]; return s && s.c ? curvaLen(A, s.c, B) : Math.hypot(B[0] - A[0], B[1] - A[1]); };
      const arm = (len(f, 2) + len(b, 2)) / 2, capH = 12, half = Math.sqrt(Math.max(36, arm * arm - capH * capH)) * 0.97;
      const manga = () => ({pts: [[-half, -capH], [0, 0], [half, -capH], [P.puno / 2, -P.manga], [-P.puno / 2, -P.manga]], seg: [{c: [-half * 0.45, -1]}, {c: [half * 0.45, -1]}, null, null, null]});
      const pieces = [
        {name: 'Delantero', ...f, place: {type: 'tronco', ang: 0, y: 1.47, R: .24}},
        {name: 'Espalda', ...b, place: {type: 'tronco', ang: Math.PI, y: 1.47, R: .24}},
        {name: 'Manga izquierda', ...manga(), place: {type: 'brazo', lado: 1}},
        {name: 'Manga derecha', ...manga(), place: {type: 'brazo', lado: -1}}
      ];
      const seams = [
        {a: [0, 1], b: [1, 7], rev: true}, {a: [0, 7], b: [1, 1], rev: true},   // hombros
        {a: [0, 3], b: [1, 5], rev: true}, {a: [0, 5], b: [1, 3], rev: true},   // costados
        {a: [2, 1], b: [0, 2], rev: false}, {a: [2, 0], b: [1, 6], rev: false}, // manga izquierda
        {a: [3, 1], b: [0, 6], rev: true}, {a: [3, 0], b: [1, 2], rev: true},   // manga derecha
        {a: [2, 2], b: [2, 4], rev: true}, {a: [3, 2], b: [3, 4], rev: true}    // bajo de las mangas
      ];
      return {pieces, seams};
    }
  },
  vestido: {
    t: 'Vestido', icon: 'M11 4h10l-1 6 3 4-2 1 5 13H6l5-13-2-1 3-4z',
    params: [['largo', 'Largo', 70, 130, 1, 95], ['holgura', 'Holgura', 2, 20, 1, 6], ['vuelo', 'Vuelo del bajo', 0, 30, 1, 10], ['escote', 'Profundidad del escote', 6, 22, 1, 12]],
    build(P, T) {
      const o = {cintura: true, vuelo: P.vuelo, hombro: T.hombro - 5, cuello: 10, escote: P.escote, sisa: 20};
      const f = cuerpo(T, P, false, o), b = cuerpo(T, P, true, o);
      // tramos: 0 escote, 1 hombro D, 2 sisa D, 3 costado D arriba, 4 costado D abajo, 5 bajo, 6 costado I abajo, 7 costado I arriba, 8 sisa I, 9 hombro I
      const pieces = [{name: 'Delantero', ...f, place: {type: 'tronco', ang: 0, y: 1.47, R: .24}}, {name: 'Espalda', ...b, place: {type: 'tronco', ang: Math.PI, y: 1.47, R: .24}}];
      const seams = [{a: [0, 1], b: [1, 9], rev: true}, {a: [0, 9], b: [1, 1], rev: true}, {a: [0, 3], b: [1, 7], rev: true}, {a: [0, 4], b: [1, 6], rev: true}, {a: [0, 6], b: [1, 4], rev: true}, {a: [0, 7], b: [1, 3], rev: true}];
      return {pieces, seams};
    }
  },
  falda: {
    t: 'Falda recta', icon: 'M10 6h12l3 20H7z',
    params: [['largo', 'Largo', 35, 100, 1, 55], ['vuelo', 'Vuelo del bajo', 0, 25, 1, 6], ['holgura', 'Holgura de cadera', 2, 14, 1, 4]],
    build(P, T) {
      const W4 = (T.cintura + 2) / 4, H4 = (T.cadera + P.holgura) / 4, L = P.largo, fl = P.vuelo;
      const pieza = () => ({pts: [[-W4, 0], [W4, 0], [H4, -18], [H4 + fl, -L], [-H4 - fl, -L], [-H4, -18]], seg: [{c: [0, .8]}, {c: [H4, -6]}, null, null, null, {c: [-H4, -6]}]});
      const pieces = [{name: 'Delantero', ...pieza(), place: {type: 'tronco', ang: 0, y: 1.03, R: .21}}, {name: 'Espalda', ...pieza(), place: {type: 'tronco', ang: Math.PI, y: 1.03, R: .21}}];
      const seams = [{a: [0, 1], b: [1, 5], rev: true}, {a: [0, 2], b: [1, 4], rev: true}, {a: [0, 4], b: [1, 2], rev: true}, {a: [0, 5], b: [1, 1], rev: true}];
      return {pieces, seams, pretina: [[0, 0], [1, 0]]};
    }
  },
  vuelo: {
    t: 'Falda de vuelo', icon: 'M12 6h8l9 20H3z',
    params: [['largo', 'Largo', 30, 90, 1, 50], ['plato', 'Vuelo (fracción de círculo)', 50, 100, 5, 100]],
    build(P, T) {
      const k = P.plato / 100, r1 = (T.cintura + 2) / (2 * Math.PI * k), r2 = r1 + P.largo, a = 180 * k, A0 = 270 - a / 2 * 2 / 2;
      // semicírculo (o sector) centrado abajo: de 270-a/2·… a 270+…
      const s0 = 270 - a / 2, s1 = 270 + a / 2, rad = d => d * Math.PI / 180, pt = (r, d) => [r * Math.cos(rad(d)), r * Math.sin(rad(d))];
      const pieza = () => ({pts: [pt(r1, s0), pt(r1, s1), pt(r2, s1), pt(r2, s0)], seg: [{arc: [r1, s0, s1]}, null, {arc: [r2, s1, s0]}, null]});
      void A0;
      const pieces = [{name: 'Delantero', ...pieza(), place: {type: 'cono', lado: 1, y: 1.03, r1, a}}, {name: 'Espalda', ...pieza(), place: {type: 'cono', lado: -1, y: 1.03, r1, a}}];
      const seams = [{a: [0, 1], b: [1, 3], rev: true}, {a: [0, 3], b: [1, 1], rev: true}];
      return {pieces, seams, pretina: [[0, 0], [1, 0]]};
    }
  },
  pantalon: {
    t: 'Pantalón', icon: 'M9 4h14l2 24h-6l-3-15-3 15H7z',
    params: [['largo', 'Largo', 30, 110, 1, 98], ['holgura', 'Holgura de cadera', 2, 16, 1, 6], ['bajo', 'Ancho del bajo', 28, 64, 1, 40], ['tiro', 'Tiro', 22, 34, 1, 28]],
    build(P, T) {
      const L = P.largo, ti = P.tiro, Hq = (T.cadera + P.holgura) / 4, Wq = (T.cintura + 2) / 4;
      // delantero y trasero de la pierna izquierda con el costado hacia +u; la derecha es su simétrica
      const pieza = tras => {
        const ext = tras ? T.cadera / 10 : T.cadera / 16, H = Hq + (tras ? 1 : -1), W = Wq + (tras ? .5 : -.5), hb = P.bajo / 2 + (tras ? 1 : -1);
        const cl = (H - ext) / 2, cb = tras ? 3 : 0;   // raya del pantalón y subida del centro trasero
        const pts = [[0, cb], [W, 0], [H, -18], [cl + hb / 2, -L], [cl - hb / 2, -L], [-ext, -ti], [0, -ti + 8]];
        const seg = [null, {c: [H, -5]}, null, null, {c: [cl - hb / 2 - 1, -ti - 14]}, {c: [-.4, -ti + 1]}, null];
        return {pts, seg, cl};
      };
      const espejo = o => ({pts: o.pts.map(p => [-p[0], p[1]]), seg: o.seg.map(sg => sg && sg.c ? {c: [-sg.c[0], sg.c[1]]} : sg), cl: -o.cl});
      const fI = pieza(false), tI = pieza(true), fD = espejo(fI), tD = espejo(tI);
      const pl = (o, lado, tras) => ({type: 'pierna', lado, ang: tras ? Math.PI : 0, y: 1.04, R: .15, u0: tras ? -o.cl : o.cl});
      const pieces = [
        {name: 'Delantero izquierdo', pts: fI.pts, seg: fI.seg, place: pl(fI, 1, false)},
        {name: 'Delantero derecho', pts: fD.pts, seg: fD.seg, place: pl(fD, -1, false)},
        {name: 'Trasero izquierdo', pts: tD.pts, seg: tD.seg, place: {...pl(tD, 1, true), u0: tD.cl}},
        {name: 'Trasero derecho', pts: tI.pts, seg: tI.seg, place: {...pl(tI, -1, true), u0: tI.cl}}
      ];
      const seams = [
        {a: [0, 1], b: [2, 1]}, {a: [0, 2], b: [2, 2]}, {a: [1, 1], b: [3, 1]}, {a: [1, 2], b: [3, 2]},   // costados
        {a: [0, 4], b: [2, 4]}, {a: [1, 4], b: [3, 4]},                                                 // entrepiernas
        {a: [0, 5], b: [1, 5]}, {a: [0, 6], b: [1, 6]}, {a: [2, 5], b: [3, 5]}, {a: [2, 6], b: [3, 6]}  // tiro delantero y trasero
      ];
      return {pieces, seams, pretina: [[0, 0], [1, 0], [2, 0], [3, 0]]};
    }
  },
  poncho: {
    t: 'Poncho', icon: 'M16 5l13 12-4 9H7l-4-9z',
    params: [['largo', 'Largo', 40, 90, 1, 60], ['ancho', 'Ancho', 70, 130, 1, 100]],
    build(P, T) {
      const w = P.ancho / 2, L = P.largo, n = 11;
      const pieza = nd => ({pts: [[-n, 0], [n, 0], [w, -6], [w, -L], [-w, -L], [-w, -6]], seg: [{c: [0, -nd * 1.15]}, null, null, null, null, null]});
      const pieces = [{name: 'Delantero', ...pieza(10), place: {type: 'tronco', ang: 0, y: 1.49, R: .26}}, {name: 'Espalda', ...pieza(3), place: {type: 'tronco', ang: Math.PI, y: 1.49, R: .26}}];
      const seams = [{a: [0, 1], b: [1, 5], rev: true}, {a: [0, 5], b: [1, 1], rev: true}];
      void T; return {pieces, seams};
    }
  }
};

/* --- geometría de los tramos --- */
export function curvaLen(A, C, B) { let L = 0, p = A; for (let i = 1; i <= 24; i++) { const q = quad(A, C, B, i / 24); L += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return L; }
export const quad = (A, C, B, t) => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]];
export function tramoLen(p, k) { const s = p.seg[k], A = p.pts[k], B = p.pts[(k + 1) % p.pts.length]; if (s && s.arc) return Math.abs(s.arc[2] - s.arc[1]) * Math.PI / 180 * s.arc[0]; if (s && s.c) return curvaLen(A, s.c, B); return Math.hypot(B[0] - A[0], B[1] - A[1]); }
export function tramoPunto(p, k, t) {
  const s = p.seg[k], A = p.pts[k], B = p.pts[(k + 1) % p.pts.length];
  if (s && s.arc) { const [r, a0, a1] = s.arc, d = (a0 + (a1 - a0) * t) * Math.PI / 180; return [r * Math.cos(d), r * Math.sin(d)]; }
  if (s && s.c) return quad(A, s.c, B, t);
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
}
/* parámetro por longitud de arco (para que las muestras queden equiespaciadas) */
export function tramoMuestras(p, k, n) {
  const N = 64, acc = [0]; let prev = tramoPunto(p, k, 0);
  for (let i = 1; i <= N; i++) { const q = tramoPunto(p, k, i / N); acc.push(acc[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1])); prev = q; }
  const tot = acc[N], out = [];
  for (let j = 0; j <= n; j++) { const d = tot * j / n; let i = 1; while (i < N && acc[i] < d) i++; const t = ((i - 1) + (d - acc[i - 1]) / Math.max(1e-9, acc[i] - acc[i - 1])) / N; out.push(tramoPunto(p, k, Math.min(1, t))); }
  return out;
}
export { mirrorX };
