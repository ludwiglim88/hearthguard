/* Hearthguard cosmetics, 3D side: hero skins and castle banners.
   HCOS3D.skinRig(kind, id)  -> HU3D-style rig: the hero rebuilt with a recoloured palette, plus accessory parts
                                (same part names and pivots as the base rig, so drawRig animates them with the body).
   HCOS3D.banner(id, where)  -> flag mesh for the Castle ('castle') or the Flag Pole decoration ('flag').
   HCOS3D.remap(pairs, fn, exact) builds meshes inside fn with colours swapped (used for the hero statue).
   Rig conventions (m3d/units.js): character faces +X, right side +Z, head part drawn in body space (origin at hip). */
window.HCOS3D = window.HCOS3D || {};
(function () {
const H = window.HCOS3D, PI = Math.PI, TAU = PI * 2;
const at = (b, x, y, z, fn) => { b.save().tr(x, y, z); fn(b); b.restore(); };
const hx = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
H.mix = mix;

/* ---------- colour remap: every primitive ends in Builder.tri, so wrapping tri on each builder recolours a whole mesh.
   Shaded variants (sh(col,f) in the rig code) map to the same shade of the new colour. ---------- */
function mapper(pairs, exactOnly) {
  const K = pairs.map(p => ({ f: hx(p[0]), t: hx(p[1]), em: p[2] || 0, src: p[0].toLowerCase(), dst: p[1] })), ex = {};
  for (const k of K) ex[k.src] = k;
  const cache = new Map();
  return col => {
    if (typeof col !== 'string' || col.length !== 7 || col[0] !== '#') return null;
    const lc = col.toLowerCase(); let r = cache.get(lc);
    if (r !== undefined) return r;
    r = null; const e = ex[lc];
    if (e) r = { c: e.dst, em: e.em };
    else if (!exactOnly) {
      const c = hx(lc);
      for (const k of K) {
        let f = -1;
        for (let i = 0; i < 3; i++) if (k.f[i] > 30 && c[i] < 255) { f = c[i] / k.f[i]; break; }
        if (f < .45 || f > 1.5 || Math.abs(f - 1) < .01) continue;
        if (k.f.every((v, i) => Math.abs(Math.min(255, Math.round(v * f)) - c[i]) <= 2)) { r = { c: toHex(k.t.map(v => Math.min(255, v * f))), em: k.em }; break; }
      }
    }
    cache.set(lc, r); return r;
  };
}
function remap(pairs, fn, exactOnly) {
  const mf = typeof pairs === 'function' ? pairs : mapper(pairs, exactOnly), B0 = G3.build;
  G3.build = f => B0(b => {
    const t0 = b.tri;
    b.tri = function (a, c, d, col, em) { const r = mf(col); if (r) { col = r.c; em = Math.max(em || 0, r.em || 0); } return t0.call(this, a, c, d, col, em); };
    f(b);
  });
  try { return fn(); } finally { G3.build = B0; }
}
H.remap = remap;

/* ---------- rig measurements of the three heroes (from m3d/units.js) ---------- */
const KD = {
  knight: { hip: .44, ny: .44, cy: .6, r: .19, shY: .86, az: .28, cape: { pv: [-.17, .84, 0], h: .8, wT: .36, wB: .62, fl: .13 } },
  ranger: { hip: .44, ny: .42, cy: .58, r: .18, shY: .84, az: .25, cape: { pv: [-.15, .84, 0], h: .66, wT: .32, wB: .52, fl: .14 } },
  mage: { hip: .36, ny: .44, cy: .62, r: .18, shY: .82, az: .25, cape: { pv: [-.16, .8, 0], h: .78, wT: .34, wB: .66, fl: .1 } },
};
const part = (name, pivot, fn) => ({ name, pivot, mesh: G3.build(fn) });
/* cape pattern frame: local -Y runs down the cape's outer face (X = -.03), Z across; fn(b, L, wAt) */
function capeFace(b, K, fn) {
  const c = K.cape, L = Math.hypot(c.fl, c.h);
  b.rotZ(Math.atan2(-c.fl, c.h));
  fn(b, L, s => c.wT + (c.wB - c.wT) * s);
}
/* a flat piece on the cape face: centre (y,z) in cape frame, size along cape (h) and across (w), rotated in-plane by a */
function patch(b, y, z, w, h, col, em, a) { at(b, -.03, y, z, b => { if (a) b.rotX(a); b.box(.014, h, w, col, { y: -h / 2, em: em || 0 }); }); }
function tri2(b, y, z, w, h, col, em, a) { at(b, -.03, y, z, b => { if (a) b.rotX(a); b.fbox(.014, w, .014, 0, h, col, { y: -h / 2, em: em || 0 }); }); }
/* small 4-point star in the YZ plane (faces ±X) */
function star4(b, s, col, em) { b.box(.012, s * 2, s * .5, col, { y: -s, em }); at(b, 0, 0, 0, b => { b.rotX(PI / 2); b.box(.012, s * 2, s * .5, col, { y: -s, em }); }); }
/* crystal: double pyramid */
function crystal(b, s, h, col, em) { b.fbox(s, s, 0, 0, h, col, { em }); b.save().sc(1, -1, 1); b.fbox(s, s, 0, 0, h * .4, mix(col, '#000000', .15), { em }); b.restore(); }
/* leaf: flattened diamond in the XZ plane */
function leaf(b, l, w, col, em) { b.save().sc(1, .22, 1); b.rotY(PI / 4); b.box(l * .7, w, l * .7, col, { y: -w / 2, em: em || 0 }); b.restore(); }
function feather(b, l, w, col, tip) { b.fbox(.02, w, .02, w * .3, l, col); if (tip) b.fbox(.022, w * .32, .022, 0, l * .25, tip, { y: l }); }

/* ======================= SKINS ======================= */
const SK = {};
/* ---- KNIGHT ---- */
SK.k_frost = {
  kind: 'knight', sw: ['#e6f4fb', '#8fd8ff', '#5aa8d8'],
  pal: [['#c9ced6', '#e8f5fc'], ['#9aa1ac', '#9fc6dc'], ['#f2c230', '#9fe2ff', .45], ['#2c4f99', '#eaf6fc'], ['#1f3a73', '#9cc8e4'], ['#3f6fc8', '#4f9ed0'],
    ['#d4362c', '#c8f0ff', .5], ['#e8483a', '#eefbff', .5], ['#7fd8ff', '#b8f6ff'], ['#c3c9d2', '#dff4ff'], ['#eef2f6', '#ffffff'], ['#5e3a1f', '#3b5a74'], ['#7a5a3a', '#6a8aa4'], ['#2b2a30', '#1f3b52']],
  acc: {
    head(b, K) { const y = K.cy + .17; // crown of frost crystals
      for (let i = 0; i < 7; i++) { const a = PI * .15 + i * (PI * 1.7) / 6; at(b, Math.cos(a) * .13 - .02, y, Math.sin(a) * .15, b => { b.rotX(-Math.sin(a) * .5).rotZ(Math.cos(a) * .45); crystal(b, .055, .13 + (i % 2) * .07, i % 2 ? '#c9f4ff' : '#8fe0ff', .55); }); }
      at(b, -.02, y + .02, 0, b => crystal(b, .08, .3, '#e6fbff', .7));
      for (const s of [-1, 1]) at(b, .05, K.cy + .02, s * (K.r + .02), b => { b.rotX(s * -1.1); crystal(b, .04, .14, '#bff0ff', .5); }); },
    armR(b) { for (let i = 0; i < 3; i++) at(b, -.04 + i * .05, .06, .05, b => { b.rotX(-.6 - i * .15); crystal(b, .045, .13 + (i === 1 ? .06 : 0), '#bff0ff', .5); }); },
    armL(b) { for (let i = 0; i < 3; i++) at(b, -.04 + i * .05, .06, -.05, b => { b.rotX(.6 + i * .15); crystal(b, .045, .13 + (i === 1 ? .06 : 0), '#bff0ff', .5); }); },
    cape(b, K) { capeFace(b, K, (b, L) => { const y = -L * .52;
      for (let i = 0; i < 6; i++) { const a = i * PI / 3; patch(b, y, 0, .026, .34, '#ffffff', .35, a);
        for (const s of [-1, 1]) at(b, 0, y, 0, b => { b.rotX(a); patch(b, .1, s * .03, .02, .08, '#ffffff', .35, s * .8); }); }
      patch(b, y, 0, .06, .06, '#8fe0ff', .7, PI / 4);
      for (let i = 0; i < 9; i++) patch(b, -L * .97, -.28 + i * .07, .05, .05, i % 2 ? '#bff0ff' : '#ffffff', .3, PI / 4); }); },
  },
};
SK.k_ember = {
  kind: 'knight', sw: ['#3f3534', '#ff7a1a', '#8a1e12'],
  pal: [['#c9ced6', '#4d4240'], ['#9aa1ac', '#2f2827'], ['#f2c230', '#ff8a2a', .55], ['#2c4f99', '#8a1e12'], ['#1f3a73', '#3a0d08'], ['#3f6fc8', '#c8321e'],
    ['#d4362c', '#ff5a10', .7], ['#e8483a', '#ffb02a', .75], ['#7fd8ff', '#ffb347'], ['#c3c9d2', '#6e605c'], ['#eef2f6', '#9a8884'], ['#5e3a1f', '#26160f'], ['#7a5a3a', '#3a2a24'], ['#2b2a30', '#ff6a1a', .6]],
  acc: {
    head(b, K) { const y = K.cy + .2; // flame crest and swept horns
      for (let i = 0; i < 6; i++) at(b, .1 - i * .065, y + .02 - i * .012, 0, b => { b.rotZ(.35 + i * .06); b.cyl(.06 - i * .004, 0, .26 - i * .025, i % 2 ? '#ffcf3a' : '#ff6a12', 5, { em: .85 }); b.cyl(.03, 0, .16 - i * .015, '#fff2a0', 4, { em: 1, y: .02 }); });
      for (const s of [-1, 1]) at(b, -.01, K.cy + .1, s * (K.r - .01), b => { b.rotX(-s * .9);
        for (let i = 0; i < 4; i++) { b.rotZ(.32); b.cyl(.045 - i * .009, .036 - i * .009, .09, i === 3 ? '#ffb02a' : '#1e1614', 5, { em: i === 3 ? .8 : 0 }); b.tr(0, .08, 0); } }); },
    armR(b) { at(b, 0, .1, .04, b => { b.cyl(.04, 0, .15, '#ff7a1a', 5, { em: .85 }); b.cyl(.02, 0, .1, '#fff0a0', 4, { em: 1 }); }); },
    armL(b) { at(b, 0, .1, -.04, b => { b.cyl(.04, 0, .15, '#ff7a1a', 5, { em: .85 }); b.cyl(.02, 0, .1, '#fff0a0', 4, { em: 1 }); }); },
    cape(b, K) { capeFace(b, K, (b, L, wAt) => { const w = wAt(1);
      for (let i = 0; i < 7; i++) { const z = -w / 2 + .05 + i * (w - .1) / 6, h = .2 + ((i * 7) % 3) * .08; tri2(b, -L + h / 2 + .02, z, .1, h, i % 2 ? '#ffb02a' : '#ff5a10', .7); tri2(b, -L + h * .35 + .02, z, .05, h * .6, '#fff2a0', .9); }
      patch(b, -L * .4, 0, .03, .26, '#ff8a2a', .6); patch(b, -L * .4, 0, .03, .2, '#ff8a2a', .6, PI / 2); }); },
  },
};
SK.k_lion = {
  kind: 'knight', sw: ['#f2c94a', '#b0202a', '#fff1b0'],
  pal: [['#c9ced6', '#f0c64a'], ['#9aa1ac', '#c08a26'], ['#f2c230', '#fff3c0', .15], ['#2c4f99', '#b0202a'], ['#1f3a73', '#5a0c14'], ['#3f6fc8', '#e8dcc4'],
    ['#d4362c', '#d0842a'], ['#e8483a', '#e8a83a'], ['#7fd8ff', '#ffe27a'], ['#c3c9d2', '#fff4d6'], ['#eef2f6', '#ffffff'], ['#5e3a1f', '#6a3a1a'], ['#7a5a3a', '#8a4a1a'], ['#2b2a30', '#3a2410']],
  acc: {
    head(b, K) { // lion mane around the helm, rounded ears and a ruby brow
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 13; i++) { const a = PI * .42 + i * (PI * 1.16) / 12, rr = K.r + .02 + ring * .03, y = K.cy + .07 - ring * .07;
        at(b, Math.cos(a) * rr, y, Math.sin(a) * rr, b => { b.rotY(-a); b.rotZ(-PI / 2 + .35 + ring * .25); b.cyl(.06, 0, .17 + ring * .05 + (i % 2) * .04, ring ? '#a8561a' : (i % 2 ? '#e8a83a' : '#c8762a'), 5); }); }
      for (const s of [-1, 1]) at(b, -.02, K.cy + .2, s * .11, b => { b.sphere(.05, '#e8a83a', 6, { cy: 0, sy: .8 }); at(b, .02, 0, 0, b => b.sphere(.028, '#7a3a14', 5, { cy: 0, sy: .7 })); });
      at(b, K.r + .01, K.cy + .12, 0, b => { b.rotZ(-PI / 2); b.cyl(.035, 0, .04, '#e0283c', 4, { em: .6 }); }); },
    armR(b) { at(b, 0, .02, .1, b => { b.sphere(.07, '#e8a83a', 6, { cy: 0, sy: .7 }); b.sphere(.04, '#fff1b0', 5, { cy: .03 }); }); },
    armL(b) { at(b, 0, .02, -.1, b => { b.sphere(.07, '#e8a83a', 6, { cy: 0, sy: .7 }); b.sphere(.04, '#fff1b0', 5, { cy: .03 }); }); },
    cape(b, K) { capeFace(b, K, (b, L) => { const y = -L * .5;
      for (let i = 0; i < 14; i++) patch(b, y, 0, .035, .32, i % 2 ? '#e8a83a' : '#c8762a', 0, i * PI / 14);
      at(b, -.036, y, 0, b => { b.rotZ(PI / 2); b.cyl(.11, .11, .012, '#ffd84a', 12, { y: -.006 }); });
      for (const s of [-1, 1]) patch(b, y + .03, s * .04, .025, .025, '#3a1a08', 0);
      patch(b, y - .04, 0, .03, .03, '#7a3a14', 0, PI / 4);
      for (const s of [-1, 1]) patch(b, -L * .96, s * .2, .05, .05, '#ffd84a', .2, PI / 4); }); },
  },
};
/* ---- RANGER ---- */
SK.r_autumn = {
  kind: 'ranger', sw: ['#c8642a', '#e8a020', '#6a3e22'],
  pal: [['#4f8a3a', '#c8642a'], ['#3a6a2c', '#8a3a1e'], ['#2e5424', '#5a2412'], ['#8a5a32', '#6a3e22'], ['#7cff9a', '#ffb347'], ['#c0602a', '#6a3014'],
    ['#f2c230', '#e0a040'], ['#6a5040', '#4a3a2a'], ['#d4362c', '#ffcf3a']],
  acc: {
    body(b) { // mantle of fallen leaves round the shoulders
      const C = ['#e8521a', '#f2a01a', '#c8321a', '#ffcf3a'];
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14; at(b, Math.cos(a) * .18 - .01, .42 - (i % 2) * .03, Math.sin(a) * .21, b => { b.rotY(-a); b.rotZ(-.6); leaf(b, .2 + (i % 3) * .03, .05, C[i % 4], .08); }); } },
    head(b, K) { // maple leaf pinned on the hood, acorn charm
      at(b, K.r * .15, K.cy + K.r * 1.15, K.r * .55, b => { b.rotX(-.5); for (let i = 0; i < 5; i++) at(b, 0, 0, 0, b => { b.rotX((i - 2) * .6); b.fbox(.02, .06, .02, 0, .13 - Math.abs(i - 2) * .025, '#e8461a', { em: .15 }); }); b.box(.015, .08, .015, '#6a3014', { y: -.08 }); });
      at(b, -K.r * 1.1, K.cy + K.r * .1, 0, b => { b.sphere(.035, '#8a5a2a', 6, { cy: -.05 }); b.sphere(.03, '#5a3416', 6, { cy: -.03, sy: .6 }); b.box(.01, .04, .01, '#5a3416', { y: -.01 }); }); },
    cape(b, K) { capeFace(b, K, (b, L, wAt) => { const C = ['#ffcf3a', '#e8521a', '#f29a1a', '#c8321a'];
      for (let i = 0; i < 11; i++) { const s = .15 + (i * .37 % 1) * .8, w = wAt(s); patch(b, -L * s, (((i * 53) % 10) / 10 - .5) * (w - .1), .06, .06, C[i % 4], .1, PI / 4 + i * .3); } }); },
  },
};
SK.r_owl = {
  kind: 'ranger', sw: ['#3a3550', '#ffc83a', '#d8d4e0'],
  pal: [['#4f8a3a', '#3e3858'], ['#3a6a2c', '#26223a'], ['#2e5424', '#161328'], ['#8a5a32', '#4a4058'], ['#7cff9a', '#ffd23a'], ['#c0602a', '#d8d4e0'],
    ['#f2c230', '#c8ccd8'], ['#6a5040', '#2a2838'], ['#6a4026', '#1e1c2a'], ['#e8e0cc', '#f4f2fa'], ['#d4362c', '#ffd23a'], ['#b0523e', '#8a6a7a'], ['#8a3a1a', '#bcb8c8']],
  acc: {
    head(b, K) { // owl ear tufts, a feathered mask with glowing amber eyes
      for (const s of [-1, 1]) at(b, -.04, K.cy + K.r * 1.0, s * .11, b => { b.rotX(-s * .32).rotZ(.12); b.cyl(.075, 0, .27, '#2a2640', 5); at(b, .03, .02, 0, b => b.cyl(.04, 0, .2, '#d8d4e0', 4)); });
      at(b, K.r * .86, K.cy + .015, 0, b => { b.box(.03, .075, .3, '#26223a'); for (const s of [-1, 1]) at(b, .02, .035, s * .065, b => { b.rotZ(-PI / 2); b.cyl(.032, .032, .012, '#ffc83a', 8, { em: .95 }); }); at(b, .02, -.005, 0, b => { b.rotZ(-PI / 2 - .4); b.cyl(.02, 0, .05, '#e8a020', 4); }); }); },
    cape(b, K) { capeFace(b, K, (b, L, wAt) => {
      for (let row = 0; row < 4; row++) { const s = .25 + row * .2, w = wAt(s), n = 3 + (row % 2);
        for (let i = 0; i < n; i++) { const z = -w / 2 + w * (i + .5) / n; for (const sg of [-1, 1]) patch(b, -L * s, z + sg * .022, .018, .08, row % 2 ? '#bcb8c8' : '#f4f2fa', .05, sg * .75); } } }); },
    armR(b) { at(b, .03, -.32, 0, b => { for (const s of [-1, 1]) at(b, .08, s * .5, 0, b => { b.rotZ(s * .5); feather(b, .1, .04, '#f4f2fa', '#3e3858'); }); }); },
  },
};
SK.r_sky = {
  kind: 'ranger', sw: ['#eef4fb', '#7fb6e8', '#ffd84a'],
  pal: [['#4f8a3a', '#ffffff', .12], ['#3a6a2c', '#86bff0', .05], ['#2e5424', '#4a86c8'], ['#8a5a32', '#c8d8ea'], ['#7cff9a', '#7fe8ff'], ['#c0602a', '#f2d06a'],
    ['#f2c230', '#ffd84a', .15], ['#6a5040', '#8aa8c8'], ['#6a4026', '#5a7aa8'], ['#9a6234', '#f4f0e6'], ['#d4362c', '#7fe0ff']],
  acc: {
    head(b, K) { // winged circlet
      at(b, -K.r * .3, K.cy + K.r * .55, 0, b => { b.cyl(K.r * 1.2, K.r * 1.2, .035, '#ffd84a', 12, { open: 1, em: .15 }); at(b, K.r * 1.18, .015, 0, b => { b.rotZ(-PI / 2); b.cyl(.03, 0, .04, '#7fe8ff', 4, { em: .9 }); }); });
      for (const s of [-1, 1]) at(b, -K.r * .4, K.cy + K.r * .6, s * K.r * 1.15, b => { b.rotX(-s * .35);
        for (let i = 0; i < 4; i++) at(b, 0, 0, 0, b => { b.rotZ(.4 + i * .28); feather(b, .27 - i * .04, .07, '#ffffff', i < 2 ? '#9fd8ff' : null); }); }); },
    armR(b) { at(b, .03, -.32, 0, b => { for (const s of [-1, 1]) at(b, .09, s * .52, 0, b => { b.rotZ(-s * .3); b.save().sc(1, s, 1); for (let i = 0; i < 3; i++) at(b, 0, 0, 0, b => { b.rotZ(.3 + i * .35); feather(b, .1 - i * .02, .035, '#ffffff'); }); b.restore(); }); }); },
    cape(b, K) { capeFace(b, K, (b, L, wAt) => { const w = wAt(.85);
      for (let i = 0; i < 5; i++) at(b, -.035, -L * (.78 + (i % 2) * .08), -w / 2 + .06 + i * (w - .12) / 4, b => { b.rotZ(PI / 2); b.cyl(.06 + (i % 2) * .02, .06 + (i % 2) * .02, .012, '#ffffff', 8, { y: -.006 }); });
      at(b, -.036, -L * .35, 0, b => star4(b, .07, '#ffd84a', .5)); }); },
  },
};
/* ---- MAGE ---- */
SK.m_storm = {
  kind: 'mage', sw: ['#4a5468', '#7fe0ff', '#cfe6ff'],
  pal: [['#6a3fa8', '#5a6c8e'], ['#4e2c82', '#3c4864'], ['#5a34a0', '#4a5878'], ['#e07af0', '#7fe0ff'], ['#2e1a52', '#1a2030'], ['#f2c230', '#cfe6ff', .2],
    ['#eee8de', '#f4f6fa'], ['#7a3a8a', '#2a3040'], ['#ffe27a', '#bff4ff'], ['#fff0ff', '#e8fbff'], ['#8a2a2a', '#2a4a6a']],
  acc: {
    head(b, K) { // thundercloud round the hat brim with a hanging bolt
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .3; at(b, Math.cos(a) * .19 - .02, K.cy + .34 + (i % 2) * .04, Math.sin(a) * .19, b => b.sphere(.065 + (i % 3) * .012, i % 2 ? '#c4ccdc' : '#9aa6bc', 6, { cy: 0, sy: .75 })); }
      for (const a of [-PI * .35, PI * .6, PI * 1.25]) at(b, Math.cos(a) * .2 - .02, K.cy + .3, Math.sin(a) * .2, b => { b.rotZ(.3); b.box(.04, .1, .04, '#fff6a0', { y: -.1, em: 1 }); at(b, 0, -.1, 0, b => { b.rotZ(-.8); b.box(.04, .1, .04, '#fff6a0', { y: -.1, em: 1 }); }); }); },
    armR(b) { at(b, .02, -.34 + .73 + .2, 0, b => { // lightning bolt above the crystal
      const Z = [[0, 0, .55], [-.07, .11, -.6], [.0, .21, .55], [-.06, .31, 0]];
      for (const [x, y, a] of Z) at(b, x, y, 0, b => { b.rotY(PI / 4); b.rotZ(a); b.box(.05, .14, .05, '#fff6a0', { y: 0, em: 1 }); });
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4; at(b, Math.cos(a) * .12, .05, Math.sin(a) * .12, b => b.sphere(.04, '#8a94a8', 5, { cy: 0, sy: .7 })); } }); },
    cape(b, K) { capeFace(b, K, (b, L) => { const Z = [[-.08, .2, .55], [.04, .38, -.55], [-.04, .56, .55], [.06, .74, 0]];
      for (const [z, s, a] of Z) patch(b, -L * s, z, .045, .22, '#7fe0ff', .8, a); }); },
  },
};
SK.m_druid = {
  kind: 'mage', sw: ['#4e7a3a', '#9cff6a', '#7a5434'],
  pal: [['#6a3fa8', '#4e7a3a'], ['#4e2c82', '#36592a'], ['#5a34a0', '#6a4a2c'], ['#e07af0', '#9cff6a'], ['#2e1a52', '#1e3418'], ['#f2c230', '#b08a4a'],
    ['#eee8de', '#e8e2d2'], ['#7a3a8a', '#4a3a22'], ['#8a2a2a', '#5a7a2a'], ['#ffe27a', '#d8ff9a'], ['#fff0ff', '#f0ffe0']],
  acc: {
    head(b, K) { // branch antlers growing from the hat, with leaves
      const BR = '#d8b47a', LV = ['#5fae3c', '#8fd04a', '#4f9e34'];
      for (const s of [-1, 1]) at(b, -.04, K.cy + .17, s * .24, b => { b.rotX(s * .45);
        b.cyl(.035, .026, .34, BR, 5); at(b, 0, .34, 0, b => { b.rotX(-s * .5); b.cyl(.026, .014, .2, BR, 4); at(b, 0, .2, 0, b => leaf(b, .14, .04, LV[0], .1)); });
        at(b, 0, .14, 0, b => { b.rotZ(.8); b.cyl(.022, .012, .17, BR, 4); at(b, 0, .17, 0, b => leaf(b, .13, .04, LV[1], .1)); });
        at(b, 0, .24, 0, b => { b.rotZ(-.8); b.cyl(.02, .01, .15, BR, 4); at(b, 0, .15, 0, b => leaf(b, .12, .04, LV[2], .1)); }); });
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; at(b, Math.cos(a) * .2, K.cy + .18, Math.sin(a) * .2, b => { b.rotY(-a); leaf(b, .1, .03, LV[i % 3]); }); } },
    armR(b) { at(b, .02, -.34 + .73 + .14, 0, b => { // leaf wreath and a pink bloom round the crystal
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7; at(b, Math.cos(a) * .1, 0, Math.sin(a) * .1, b => { b.rotY(-a); b.rotZ(.5); leaf(b, .1, .03, i % 2 ? '#5fae3c' : '#8fd04a'); }); }
      at(b, .09, .1, .04, b => { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; at(b, 0, Math.cos(a) * .035, Math.sin(a) * .035, b => b.sphere(.03, '#ff8ac8', 5, { cy: 0 })); } b.sphere(.022, '#ffe27a', 5, { cy: 0, em: .5 }); }); }); },
    cape(b, K) { capeFace(b, K, (b, L, wAt) => {
      for (let i = 0; i < 10; i++) { const s = .12 + i * .085, z = Math.sin(i * 1.3) * .12; patch(b, -L * s, z, .028, .1, '#8fd04a', .1, Math.cos(i * 1.3) * .8);
        if (i % 2) at(b, -.032, -L * s, z + (i % 4 === 1 ? .05 : -.05), b => { b.rotZ(PI / 2); leaf(b, .08, .02, '#bff07a'); }); } }); },
  },
};
SK.m_star = {
  kind: 'mage', sw: ['#1f2a5a', '#fff2a8', '#ffe27a'],
  pal: [['#6a3fa8', '#24306a'], ['#4e2c82', '#141c40'], ['#5a34a0', '#1a2350'], ['#e07af0', '#fff2a8'], ['#2e1a52', '#0a0f26'], ['#f2c230', '#ffe27a', .2],
    ['#eee8de', '#f6f2ff'], ['#7a3a8a', '#2a2f5a'], ['#ffe27a', '#ffffff'], ['#8a2a2a', '#2a3a7a']],
  acc: {
    head(b, K) { // star halo circling the hat
      const y = K.cy + .5;
      for (let i = 0; i < 18; i++) { const a = i * TAU / 18; at(b, Math.cos(a) * .27, y + Math.sin(a * 2) * .015, Math.sin(a) * .27, b => { b.rotY(-a); b.box(.02, .012, .1, '#ffe27a', { em: .6 }); }); }
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .2; at(b, Math.cos(a) * .27, y + .01, Math.sin(a) * .27, b => { b.rotY(-a + PI / 2); star4(b, .05, '#fffbe0', 1); }); } },
    armR(b) { at(b, .02, -.34 + .73 + .3, 0, b => { // crescent moon topper
      b.rotY(-PI / 4);
      for (let i = 0; i < 11; i++) { const a = PI * .5 + i * PI / 10, w = .03 + Math.sin((i / 10) * PI) * .05; at(b, Math.cos(a) * .17 + .04, Math.sin(a) * .17 + .1, 0, b => { b.rotZ(a); b.box(w, .065, .06, '#fff2a8', { y: -.0325, em: .9 }); }); }
      at(b, .1, .22, 0, b => { b.rotY(PI / 2); star4(b, .05, '#ffffff', 1); }); }); },
    cape(b, K) { capeFace(b, K, (b, L) => { // constellation
      const P = [[.15, -.06], [.3, .08], [.45, -.02], [.6, .14], [.75, .04], [.85, -.14]];
      for (let i = 0; i < P.length; i++) { const [s, z] = P[i]; at(b, -.036, -L * s, z, b => star4(b, .035, '#fffbe0', 1));
        if (i) { const [s0, z0] = P[i - 1], dy = -L * (s - s0), dz = z - z0, l = Math.hypot(dy, dz); at(b, 0, -L * s0, z0, b => { b.rotX(Math.atan2(dz, dy)); b.box(.008, l, .008, '#ffe27a', { y: 0, em: .6 }); at(b, -.03, 0, 0, b => b.box(.008, l, .008, '#ffe27a', { y: 0, em: .6 })); }); } } }); },
  },
};
H.SKINS = SK;
H.KD = KD;
/* build a skinned hero rig: recoloured base rig + accessory parts at the base rig's pivots */
H.skinRig = (kind, id) => {
  const s = SK[id], K = KD[kind], U = window.HU3D;
  if (!s || s.kind !== kind || !K || !U || !U.build) return null;
  const base = remap(s.pal, () => U.build(kind));
  if (!base) return null;
  const pv = { head: [0, K.hip + K.ny, 0], body: [0, K.hip, 0], cape: K.cape.pv, armR: [0, K.shY, K.az], armL: [0, K.shY, -K.az] };
  const extra = [];
  for (const n of ['cape', 'body', 'head', 'armR', 'armL']) {
    const f = s.acc[n]; if (!f) continue;
    extra.push(part(n, pv[n], b => { if (n === 'head') b.tr(0, -K.ny, 0); f(b, K); }));
  }
  return { scale: base.scale, height: base.height, ws: base.ws, parts: base.parts.concat(extra), skin: id };
};
/* statue recolour: marble tinted with the skin's colours, accents swapped (exact matches only, the plinth stays stone) */
H.statuePairs = id => { const s = SK[id]; if (!s) return null; const [m, a, t] = s.sw;
  return [['#ece6da', mix('#ece6da', m, .42)], ['#d9d2c4', mix('#d9d2c4', m, .58)], ['#c4bcac', mix('#c4bcac', a, .55)],
    ['#c8382c', a], ['#3f6fc8', a], ['#f2c230', t, .2], ['#ffe27a', t, .5]]; };

/* ======================= BANNERS ======================= */
/* f: field, c2: second colour, tr: trim, pat: pattern, emb: emblem, ec: emblem colour, shape: rect / swallow / pennant */
const BAN = {
  b_sun: { n: 'Sunburst', f: '#f2b632', c2: '#e0602a', tr: '#7a3a10', pat: 'rays', emb: 'sun', ec: '#d8321a', shape: 'swallow' },
  b_chev: { n: 'Crimson Chevron', f: '#b8232a', c2: '#f4efe6', tr: '#f2c230', pat: 'chevron', emb: 'tower', ec: '#f2c230', shape: 'rect' },
  b_night: { n: 'Night Sky', f: '#1c2450', c2: '#2c3870', tr: '#c8ccd8', pat: 'stars', emb: 'moon', ec: '#eef0ff', shape: 'pennant' },
  b_wood: { n: 'Greenwood', f: '#3f8a3a', c2: '#2c6a2a', tr: '#e8c060', pat: 'split', emb: 'tree', ec: '#e8c060', shape: 'swallow' },
  b_frost: { n: 'Frostpeak', f: '#8fd0f0', c2: '#f4fbff', tr: '#3a7ab0', pat: 'quarter', emb: 'flake', ec: '#2a6aa8', shape: 'rect' },
  b_crown: { n: 'Royal Crown', f: '#5a2a8a', c2: '#3e1a66', tr: '#f2c230', pat: 'border', emb: 'crown', ec: '#ffd84a', shape: 'pennant' },
};
H.BAN = BAN;
/* banner drawn in its own 2D space: u along the cloth (0 at the pole), v down (0 top); both faces drawn */
function bannerBuild(d, w, h, x0, stub) {
  return G3.build(b => {
    if (stub) stub(b);
    const X = u => x0 + u * w, Y = v => -v * h;
    const face = (z, pts, col, em) => { const P = pts.map(([u, v]) => [X(u), Y(v), z]); for (let i = 1; i < P.length - 1; i++) { if (z >= 0) b.tri(P[0], P[i], P[i + 1], col, em); else b.tri(P[0], P[i + 1], P[i], col, em); } };
    const poly = (pts, col, em, dz) => { face(.012 + (dz || 0), pts, col, em); face(-.012 - (dz || 0), pts, col, em); };
    const rect = (u0, v0, u1, v1, col, em, dz) => poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], col, em, dz);
    // cloth (with a little thickness so the edges read)
    const end = d.shape === 'swallow' ? .82 : d.shape === 'pennant' ? .7 : 1;
    rect(0, 0, end, 1, d.f, 0, -.006);
    if (d.shape === 'swallow') { poly([[.82, 0], [1, 0], [.82, .5]], d.f, 0, -.006); poly([[.82, .5], [1, 1], [.82, 1]], d.f, 0, -.006); }
    if (d.shape === 'pennant') poly([[.7, 0], [1, .5], [.7, 1]], d.f, 0, -.006);
    at(b, X(end / 2), Y(1), 0, b => b.box(w * end, h, .018, mix(d.f, '#000000', .25)));
    // pattern
    const L2 = .004;
    if (d.pat === 'rays') for (let i = 0; i < 8; i += 2) { const a0 = i * TAU / 8 + .2, a1 = a0 + TAU / 8, c = [.42, .5]; poly([c, [c[0] + Math.cos(a0) * .9, c[1] + Math.sin(a0) * 1.6], [c[0] + Math.cos(a1) * .9, c[1] + Math.sin(a1) * 1.6]].map(([u, v]) => [Math.max(0, Math.min(end, u)), Math.max(0, Math.min(1, v))]), d.c2, 0, L2); }
    if (d.pat === 'chevron') { poly([[0, .55], [.42, .2], [.42, .42], [0, .77]], d.c2, 0, L2); poly([[.42, .2], [end, .55], [end, .77], [.42, .42]], d.c2, 0, L2); }
    if (d.pat === 'split') rect(0, .5, end, 1, d.c2, 0, L2);
    if (d.pat === 'quarter') { rect(0, 0, end / 2, .5, d.c2, 0, L2); rect(end / 2, .5, end, 1, d.c2, 0, L2); }
    if (d.pat === 'border') { rect(0, 0, end, .12, d.tr, 0, L2); rect(0, .88, end, 1, d.tr, 0, L2); rect(0, 0, .06, 1, d.tr, 0, L2); rect(end - .05, 0, end, 1, d.tr, 0, L2); }
    if (d.pat === 'stars') for (const [u, v] of [[.12, .2], [.62, .25], [.55, .78], [.18, .8], [.8, .5]]) { const s = .045; poly([[u - s, v], [u, v - s * 1.8], [u + s, v], [u, v + s * 1.8]], '#ffffff', .6, L2); }
    // trim along the top and bottom edges
    rect(0, 0, end, .07, d.tr, 0, L2 * 2); rect(0, .93, end, 1, d.tr, 0, L2 * 2);
    // emblem (world units around its centre)
    const cu = .38, cv = .5, s = Math.min(h, w) * .36, E = L2 * 3;
    const pe = (pts, col, em) => poly(pts.map(([x, y]) => [cu + x * s / w, cv - y * s / h]), col, em, E);
    const disc = (x, y, r, col, em, n = 12) => { const pts = []; for (let i = 0; i < n; i++) { const a = i * TAU / n; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } pe(pts, col, em); };
    const c = d.ec;
    if (d.emb === 'sun') { for (let i = 0; i < 12; i++) { const a = i * TAU / 12, a1 = a + .2, a2 = a - .2; pe([[Math.cos(a1) * .5, Math.sin(a1) * .5], [Math.cos(a) * .95, Math.sin(a) * .95], [Math.cos(a2) * .5, Math.sin(a2) * .5]], c); } disc(0, 0, .55, c); disc(0, 0, .36, '#ffe27a', .4); }
    if (d.emb === 'tower') { pe([[-.45, -.8], [.45, -.8], [.38, .4], [-.38, .4]], c); for (const x of [-.45, -.1, .25]) pe([[x, .4], [x + .2, .4], [x + .2, .7], [x, .7]], c); pe([[-.12, -.8], [.12, -.8], [.12, -.35], [-.12, -.35]], d.f); }
    if (d.emb === 'moon') { const pts = []; for (let i = 0; i <= 10; i++) { const a = -PI * .75 + i * PI * 1.5 / 10; pts.push([Math.cos(a) * .7, Math.sin(a) * .7]); } for (let i = 10; i >= 0; i--) { const a = -PI * .6 + i * PI * 1.2 / 10; pts.push([Math.cos(a) * .5 + .18, Math.sin(a) * .5]); }
      for (let i = 0; i < 10; i++) pe([pts[i], pts[i + 1], pts[pts.length - 2 - i], pts[pts.length - 1 - i]], c, .3); }
    if (d.emb === 'tree') { pe([[-.1, -.85], [.1, -.85], [.1, -.2], [-.1, -.2]], '#7a4f2a'); pe([[-.7, -.3], [.7, -.3], [0, .35]], c); pe([[-.55, .1], [.55, .1], [0, .7]], c); pe([[-.38, .45], [.38, .45], [0, .95]], c); }
    if (d.emb === 'flake') { for (let i = 0; i < 6; i++) { const a = i * PI / 3, ca = Math.cos(a), sa = Math.sin(a), q = (x, y) => [x * ca - y * sa, x * sa + y * ca];
      pe([q(0, -.06), q(.9, -.06), q(.9, .06), q(0, .06)], c, .2); pe([q(.5, 0), q(.75, .22), q(.7, .28), q(.45, .06)], c, .2); pe([q(.5, 0), q(.75, -.22), q(.7, -.28), q(.45, -.06)], c, .2); } disc(0, 0, .16, '#ffffff', .4, 6); }
    if (d.emb === 'crown') { pe([[-.7, -.5], [.7, -.5], [.7, -.25], [-.7, -.25]], c); pe([[-.7, -.25], [.7, -.25], [.75, .45], [.35, .05], [0, .6], [-.35, .05], [-.75, .45]], c); for (const x of [-.75, 0, .75]) disc(x, x ? .5 : .68, .11, '#ffffff', .3, 8); disc(0, -.37, .09, '#e0283c', .5, 8); }
  });
}
const BCACHE = new Map();
H.banner = (id, where) => {
  const d = BAN[id]; if (!d) return null; const k = id + ':' + where; let m = BCACHE.get(k); if (m) return m;
  if (where === 'flag') m = bannerBuild(d, .64, .42, .03, b => b.box(.05, .46, .05, '#c9971e', { y: -.46 }));
  else m = bannerBuild(d, .7, .36, .02, b => b.box(.04, .4, .06, '#7a4f2a', { y: -.2 }));
  BCACHE.set(k, m); return m;
};
/* SVG of a banner (pickers, rewards) */
H.bannerSvg = (id, sz) => {
  const d = BAN[id]; if (!d) return '';
  const end = d.shape === 'swallow' ? 82 : d.shape === 'pennant' ? 70 : 100, W = 100, Hh = 60;
  const out = d.shape === 'swallow' ? `M4 4H${end}L100 4L${end} 34L100 64H4Z` : d.shape === 'pennant' ? `M4 4H${end}L100 34L${end} 64H4Z` : 'M4 4H100V64H4Z';
  let pat = '';
  if (d.pat === 'rays') for (let i = 0; i < 8; i += 2) { const a0 = i * TAU / 8 + .2, a1 = a0 + TAU / 8; pat += `<path d="M42 34L${42 + Math.cos(a0) * 90} ${34 + Math.sin(a0) * 90}L${42 + Math.cos(a1) * 90} ${34 + Math.sin(a1) * 90}Z" fill="${d.c2}"/>`; }
  if (d.pat === 'chevron') pat = `<path d="M4 41L44 17V31L4 55Z M44 17L${end} 41V55L44 31Z" fill="${d.c2}"/>`;
  if (d.pat === 'split') pat = `<rect x="0" y="34" width="100" height="34" fill="${d.c2}"/>`;
  if (d.pat === 'quarter') pat = `<rect x="0" y="0" width="${end / 2}" height="34" fill="${d.c2}"/><rect x="${end / 2}" y="34" width="60" height="34" fill="${d.c2}"/>`;
  if (d.pat === 'border') pat = `<path d="${out}" fill="none" stroke="${d.tr}" stroke-width="9"/>`;
  if (d.pat === 'stars') pat = [[14, 16], [64, 18], [58, 52], [20, 54], [80, 34]].map(([x, y]) => `<path d="M${x - 4} ${y}L${x} ${y - 6}L${x + 4} ${y}L${x} ${y + 6}Z" fill="#fff"/>`).join('');
  const c = d.ec; let e = '';
  if (d.emb === 'sun') e = `<g fill="${c}">${Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12; return `<path d="M${Math.cos(a + .2) * 7} ${Math.sin(a + .2) * 7}L${Math.cos(a) * 14} ${Math.sin(a) * 14}L${Math.cos(a - .2) * 7} ${Math.sin(a - .2) * 7}Z"/>`; }).join('')}<circle r="8"/></g><circle r="5" fill="#ffe27a"/>`;
  if (d.emb === 'tower') e = `<path d="M-7 12H7L6-6H-6Z M-7-6h3v-5h-3z M-2-6h4v-5h-4z M4-6h3v-5h-3z" fill="${c}"/><path d="M-2 12h4V5h-4z" fill="${d.f}"/>`;
  if (d.emb === 'moon') e = `<path d="M6-9A11 11 0 1 0 6 9A8 8 0 1 1 6-9Z" fill="${c}"/>`;
  if (d.emb === 'tree') e = `<rect x="-1.6" y="3" width="3.2" height="10" fill="#7a4f2a"/><path d="M-11 5H11L0-5Z M-8-1H8L0-10Z M-6-6H6L0-14Z" fill="${c}"/>`;
  if (d.emb === 'flake') e = `<g stroke="${c}" stroke-width="2.4" stroke-linecap="round">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0-13V13M0-7l-4-4M0-7l4-4M0 7l-4 4M0 7l4 4"/>`).join('')}</g>`;
  if (d.emb === 'crown') e = `<path d="M-11 7H11V3L12-8 6-1 0-10-6-1-12-8-11 3Z" fill="${c}"/><circle cx="0" cy="5" r="1.6" fill="#e0283c"/>`;
  return `<svg viewBox="0 0 104 70" width="${sz || 52}" height="${Math.round((sz || 52) * 70 / 104)}" aria-hidden="true"><defs><clipPath id="bc_${id}"><path d="${out}"/></clipPath></defs><rect x="0" y="0" width="4" height="70" rx="2" fill="#7a4f2a"/><g clip-path="url(#bc_${id})"><rect width="104" height="70" fill="${d.f}"/>${pat}<rect x="0" y="4" width="104" height="5" fill="${d.tr}"/><rect x="0" y="59" width="104" height="5" fill="${d.tr}"/><g transform="translate(40 34)">${e}</g></g><path d="${out}" fill="none" stroke="#2a1406" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
};
})();
