/* Hearthguard story characters: John Thomas (young Hearth keeper) and his Grandfather.
   Same conventions as m3d/units.js (faces +X, right side +Z, parts with pivots: body, legL, legR, armR, armL, head, cape).
   Wraps HU3D.make so 'john' and 'grandpa' are built here. Load after units.js / units2.js. */
window.HU3D = window.HU3D || {};
(function () {
const HU = window.HU3D, cache = {};
const EYE = '#2b2321', WH = '#f4efe6', SKIN = '#f2c29b', SKIN_T = '#d9966a', RED = '#c8322a', LEATHER = '#8a5a32',
  DLEATHER = '#5e3a1f', WOOD = '#a8743f', DWOOD = '#7a4f2a', IRON = '#4a4f5a', STEEL = '#c3c9d2', GOLD = '#f2c230',
  DGOLD = '#c8962a', BLUE = '#3f6fc8', DBLUE = '#2c4f99', LBLUE = '#5b8be0', BOOT = '#5a3a22', BONE = '#ece0c4',
  PAINT = '#f0e6cf', RPAINT = '#d42a22', RUST = '#8a5a44', FUR = '#b89a72', ROPE = '#d8c49a';
function sh(hex, f) {
  const n = parseInt(hex.slice(1), 16), k = v => Math.max(0, Math.min(255, Math.round(v * f)));
  return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => k(v).toString(16).padStart(2, '0')).join('');
}
const part = (name, pivot, fn) => ({ name, pivot, mesh: G3.build(fn) });
const at = (b, x, y, z, fn) => { b.save().tr(x, y, z); fn(b); b.restore(); };
// head part: pivot at neck (hip+ny); fn draws in body space (origin at hip)
const headP = (hip, ny, fn, nx = 0) => part('head', [nx, hip + ny, 0], b => { b.tr(-nx, -ny, 0); fn(b); });

/* ---------- body-part helpers ---------- */
function face(b, cy, r, o = {}) {
  const ex = r * .86, ez = r * (o.ez || .36), ey = cy + (o.ey || 0) * r, eh = r * (o.eh || .3);
  for (const s of [-1, 1]) {
    at(b, ex, ey, s * ez, b => {
      b.box(.03, eh, r * .2, o.eye || EYE, { y: -eh / 2, em: o.eyeEm || 0 });
      if (!o.noGlint) { const gx = .016, gy = eh * .05, gh = eh * .32, gz = r * .02, gw = r * .08; b.quad([gx, gy, gz], [gx, gy, gz + gw], [gx, gy + gh, gz + gw], [gx, gy + gh, gz], WH, .3); }
      if (!o.noBrow) { b.save().tr(-.01, eh * .62 + r * .03, 0).rotX(o.angry ? -s * .45 : s * .18); b.box(.05, r * (o.browH || .08), r * .32, o.brow || sh(o.skin || SKIN, .55)); b.restore(); }
    });
  }
  if (!o.noNose) at(b, r * .92, cy - r * .08, 0, b => b.sphere(r * (o.nose || .14), sh(o.skin || SKIN, .93), 5, { cy: 0 }));
  if (o.mouth) at(b, r * .84, cy - r * .42, 0, b => b.box(.04, r * .09, r * .34, o.mouth));
  if (o.ears) for (const s of [-1, 1]) at(b, 0, cy, s * r * .95, b => b.sphere(r * .2, o.skin || SKIN, 5, { cy: 0, sy: 1.3 }));
}
function leg(b, len, w, pants, boot, o = {}) {
  const bh = o.bootH || len * .38;
  b.box(w, len - bh + .03, w * .95, pants, { y: -len + bh - .02 });
  if (o.patch) at(b, w * .5, -len * .45, 0, b => b.box(.02, w * .5, w * .5, o.patch));
  if (o.wrap) for (let i = 0; i < 2; i++) b.box(w * 1.08, .025, w * 1.03, o.wrap, { y: -len + bh + .02 + i * .05 });
  if (o.knee) at(b, w * .5, -len + bh + (len - bh) * .45, 0, b => b.cbox(.04, w * .7, w * .8, o.knee, .01, { y: -w * .35 }));
  b.save().tr(w * .18, 0, 0);
  b.cbox(w * 1.45, bh, w * 1.12, boot, w * .12, { y: -len });
  if (o.cuff) b.box(w * 1.2, bh * .25, w * 1.18, o.cuff, { y: -len + bh * .8 });
  if (o.toe) at(b, w * .7, -len, 0, b => b.cbox(w * .3, bh * .45, w * 1.0, o.toe, .01));
  b.restore();
}
function arm(b, len, w, sleeve, hand, o = {}) {
  b.sphere(w * .66, o.pad || sleeve, 6, { cy: -w * .2 });
  b.cbox(w, len * .72, w, sleeve, .015, { y: -len * .76 });
  if (o.cuff) b.box(w * 1.2, len * .16, w * 1.2, o.cuff, { y: -len * .78 });
  if (o.studs) for (const s of [-1, 1]) at(b, w * .6, -len * .7, s * w * .3, b => b.box(.02, .02, .02, o.studs));
  if (o.band) b.box(w * 1.12, .03, w * 1.12, o.band, { y: -len * .38 });
  const hy = -len * .88;
  b.sphere(w * .62 * (o.handK || 1), hand, (o.handK || 1) > 1.5 ? 8 : 6, { cy: hy });
  return hy;
}
function shoulderPad(b, r, col, trim, seg) {
  b.sphere(r, col, seg || 7, { cy: -r * .25, sy: .75 });
  if (trim) b.cyl(r * 1.02, r * 1.02, r * .18, trim, seg || 7, { y: -r * .55, open: 1 });
}
function spikes(b, list, col, r, h) { for (const [x, y, z, ax, az] of list) at(b, x, y, z, b => { b.rotX(ax || 0).rotZ(az || 0); b.cyl(r, 0, h, col, 4); }); }
function belt(b, y, w, d, col, buckle) {
  b.box(w, .07, d, col, { y });
  if (buckle) at(b, w / 2, y + .005, 0, b => { b.box(.03, .06, .08, buckle); b.box(.034, .03, .04, sh(buckle, .7), { y: .015 }); });
}
function pouch(b, x, y, z, col, o = {}) {
  const w = o.w || .07, h = o.h || .07, d = o.d || .05;
  at(b, x, y, z, b => { if (o.ry) b.rotY(o.ry); b.cbox(w, h, d, col, .012, { y: -h }); b.box(w + .012, .025, d + .012, sh(col, .78), { y: -.025 });
    if (o.btn) at(b, w / 2 + .004, -.04, 0, b => b.box(.012, .018, .018, o.btn)); });
}
function eyesGlow(b, x, y, gap, col, w) { for (const s of [-1, 1]) at(b, x, y, s * gap, b => b.box(.03, .04, w || .055, col, { em: .95 })); }
function stick(b, a, c, w, col, w2) {
  const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...u); u[0] /= l; u[1] /= l; u[2] /= l;
  let v = Math.abs(u[1]) < .9 ? [u[2], 0, -u[0]] : [1, 0, 0]; const lv = Math.hypot(...v); v = v.map(q => q / lv * w / 2);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const ln = Math.hypot(...n) || 1; n = n.map(q => q / ln * (w2 || w) / 2);
  const P = (p, s, t) => [p[0] + v[0] * s + n[0] * t, p[1] + v[1] * s + n[1] * t, p[2] + v[2] * s + n[2] * t];
  const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  b.ctr = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
  for (let i = 0; i < 4; i++) { const [s0, t0] = cs[i], [s1, t1] = cs[(i + 1) % 4]; b.quad(P(a, s0, t0), P(a, s1, t1), P(c, s1, t1), P(c, s0, t0), col); }
  b.ctr = null;
}
// cape hanging from its pivot (top centre, behind shoulders), flaring back toward -X
function capeShape(b, h, wTop, wBot, col, inner, o = {}) {
  const fl = o.flare || .12, th = .04;
  b.save().tr(-fl, -h, 0);
  b.fbox(th, wBot, th, wTop, h, col, { ox: fl, sides: [col, inner, col, col], top: col });
  if (o.trim) { b.box(th + .014, .045, wBot + .012, o.trim, { y: 0 }); for (const s of [-1, 1]) stick(b, [0, .02, s * (wBot / 2 + .006)], [fl, h, s * (wTop / 2 + .006)], .024, o.trim); }
  if (o.emblem) at(b, fl * .45 + th / 2 + .004, h * .5, 0, b => o.emblem(b));
  if (o.tatters) { b.ctr = null; const n = o.tatters; for (let i = 0; i < n; i++) { const z0 = -wBot / 2 + wBot * i / n, z1 = z0 + wBot / n, L = .07 + (i * 37 % 5) * .025;
    b.tri([0, .001, z0], [0, -L, (z0 + z1) / 2 + (i % 2 ? .02 : -.02)], [0, .001, z1], i % 2 ? col : sh(col, .85)); } }
  b.restore();
  if (o.clasp) for (const s of [-1, 1]) at(b, .03, -.02, s * wTop * .42, b => b.sphere(.04, o.clasp, 6, { cy: 0, em: o.claspEm || 0 }));
}
function rig(parts, height, scale, ws) { return { scale: scale || 1, height, parts, ws }; }

/* John's lantern: brass cage, warm glowing flame (emissive) — hangs from the hand at the local origin */
function lantern(b, k) {
  k = k || 1;
  b.cyl(.012 * k, .012 * k, .07 * k, DGOLD, 4, { y: -.07 * k });                 // bail
  at(b, 0, -.07 * k, 0, b => {
    b.cyl(.05 * k, .06 * k, .025 * k, DGOLD, 8, { y: -.025 * k });               // cap
    b.cyl(.045 * k, .045 * k, .11 * k, '#ffe7a0', 8, { y: -.135 * k, em: .55 }); // glass
    b.sphere(.034 * k, '#ffb02a', 6, { cy: -.085 * k, sy: 1.5, em: 1 });        // flame
    b.sphere(.018 * k, '#fff6c0', 5, { cy: -.075 * k, sy: 1.6, em: 1 });
    for (const [x, z] of [[.046, 0], [-.046, 0], [0, .046], [0, -.046]]) at(b, x * k, 0, z * k, b => b.box(.012 * k, .12 * k, .012 * k, DGOLD, { y: -.135 * k }));
    b.cyl(.065 * k, .055 * k, .03 * k, DGOLD, 8, { y: -.165 * k });              // base
  });
}

function john() {
  const hip = .3, shY = .6, TUNIC = '#c8562a', TUNIC_D = '#9a3e1c', PANTS = '#5a6a8a', SCARF = '#2f8a8a', SCARF_D = '#226868', HAIR = '#6a3a1a';
  const cy = .44, r = .2, ny = .28;
  return rig([
    // scarf tail flutters behind (uses the 'cape' sway)
    part('cape', [-.12, hip + .3, .05], b => { b.save().rotX(.15); b.fbox(.03, .1, .03, .08, .26, SCARF, { y: -.26, sides: [SCARF, SCARF_D, SCARF, SCARF] });
      b.box(.034, .025, .1, '#f2c230', { y: -.24 }); for (let i = 0; i < 3; i++) at(b, 0, -.27, -.03 + i * .03, b => b.box(.02, .04, .012, '#f2c230')); b.restore(); }),
    part('body', [0, hip, 0], b => {
      b.fbox(.33, .4, .27, .34, .14, TUNIC, { y: -.1 });                          // tunic skirt
      b.cbox(.27, .3, .34, TUNIC, .05, { y: .02 });                                // tunic chest
      at(b, .136, .03, 0, b => { b.box(.012, .25, .06, '#f4e3c0'); for (const y of [.08, .15, .22]) b.box(.016, .018, .018, DGOLD, { y }); }); // shirt placket + buttons
      belt(b, .0, .3, .38, DLEATHER, GOLD);
      stick(b, [.15, .3, .16], [.15, .0, -.17], .04, LEATHER, .02);               // satchel strap
      stick(b, [-.15, .3, .16], [-.15, .0, -.17], .04, LEATHER, .02);
      at(b, .02, .04, -.21, b => { b.cbox(.18, .15, .07, LEATHER, .03, { y: -.1 }); b.box(.185, .07, .075, sh(LEATHER, .82), { y: -.03 });
        at(b, .0, -.035, -.04, b => b.box(.03, .03, .01, GOLD)); at(b, .05, .05, 0, b => { b.rotZ(-.3); b.box(.018, .1, .018, '#e8dcc0'); }); }); // satchel + rolled map
      b.cyl(.19, .15, .07, SCARF, 10, { y: .3 });                                  // scarf wrap
      b.cyl(.17, .17, .04, SCARF_D, 10, { y: .33, open: 1 });
      at(b, .14, .3, .06, b => { b.rotZ(-.3); b.box(.04, .1, .06, SCARF, { y: -.08 }); });
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: -.02, eh: .32, mouth: '#a04a3a', brow: HAIR, browH: .09, ears: 1 });
      for (const s of [-1, 1]) at(b, r * .8, cy - r * .3, s * r * .5, b => b.box(.02, .035, .05, '#f0a090'));  // rosy cheeks
      for (const s of [-1, 1]) at(b, r * .86, cy - r * .12, s * r * .24, b => { b.box(.012, .012, .012, '#c08060'); });  // freckles
      // tousled hair + cowlick
      b.sphere(r * 1.04, HAIR, 9, { cy: cy + .08, sy: .74 });
      at(b, -r * .3, cy - r * .2, 0, b => b.sphere(r * .9, HAIR, 8, { cy: 0, sy: .9 }));
      for (const [x, z, a] of [[r * .55, .07, .5], [r * .6, -.05, .6], [r * .7, .0, .7]]) at(b, x, cy + r * .8, z, b => { b.rotZ(-a); b.fbox(.07, .06, .02, .02, .11, HAIR); });
      at(b, -.02, cy + r * 1.0, .02, b => { b.rotZ(.6).rotX(.3); b.cyl(.025, 0, .12, HAIR, 4); });
      // knit cap folded back with a gold band
      at(b, -r * .25, cy + r * .55, 0, b => { b.rotZ(.45); b.cyl(r * .9, r * .55, .12, '#c8a040', 9); b.cyl(r * .92, r * .92, .035, TUNIC_D, 9, { open: 1 }); b.sphere(.04, '#f4e3c0', 6, { cy: .14 }); });
    }),
    part('legL', [0, hip, -.08], b => leg(b, hip, .11, PANTS, BOOT, { bootH: .12, cuff: LEATHER })),
    part('legR', [0, hip, .08], b => leg(b, hip, .11, PANTS, BOOT, { bootH: .12, cuff: LEATHER, patch: '#c8a040' })),
    part('armR', [0, shY, .21], b => { arm(b, .25, .09, TUNIC, SKIN, { cuff: TUNIC_D }); }),
    part('armL', [0, shY, -.21], b => { const hy = arm(b, .25, .09, TUNIC, SKIN, { cuff: TUNIC_D }); at(b, .05, hy, 0, b => lantern(b, 1.25)); }),
  ], .62, .95, 1.05);
}

function grandpa() {
  const hip = .28, shY = .56, ROBE = '#6a4a8a', ROBE_D = '#4a3468', BEARD = '#eceae4';
  const cy = .44, r = .19, ny = .27;
  return rig([
    part('cape', [-.14, hip + .3, 0], b => capeShape(b, .5, .3, .42, '#3a5a8a', '#2a4268', { flare: .1, trim: GOLD, clasp: GOLD })),
    part('body', [0, hip, 0], b => {
      b.fbox(.32, .4, .28, .36, .18, ROBE, { y: -.16 });
      b.cbox(.28, .3, .36, ROBE, .05, { y: .02 });
      at(b, .14, .04, 0, b => b.box(.014, .28, .05, GOLD));
      belt(b, .0, .31, .4, ROPE);
      pouch(b, .04, .0, .2, LEATHER, { btn: GOLD });
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: -.02, brow: BEARD, browH: .11, nose: .17, ears: 1 });
      at(b, r * .55, cy - r * .5, 0, b => b.fbox(.16, .26, .12, .2, .2, BEARD, { y: -.18 }));      // long beard
      at(b, r * .92, cy - r * .3, 0, b => b.fbox(.05, .24, .04, .14, .05, BEARD, { y: -.02 }));
      at(b, -r * .2, cy + r * .1, 0, b => b.sphere(r * .95, BEARD, 8, { cy: 0, sy: .7 }));           // white hair
      at(b, 0, cy + r * .75, 0, b => { b.cyl(r * 1.25, r * 1.25, .03, '#5a3a22', 10); b.cyl(r * .75, r * .6, .14, '#5a3a22', 9, { y: .02 }); b.cyl(r * .76, r * .76, .03, GOLD, 9, { y: .05, open: 1 }); }); // hat
    }),
    part('legL', [0, hip, -.08], b => leg(b, hip, .1, ROBE_D, BOOT, { bootH: .1 })),
    part('legR', [0, hip, .08], b => leg(b, hip, .1, ROBE_D, BOOT, { bootH: .1 })),
    part('armR', [0, shY, .21], b => { const hy = arm(b, .24, .09, ROBE, SKIN, { cuff: GOLD }); at(b, .02, hy, 0, b => { b.cyl(.02, .02, .7, DWOOD, 5, { y: -.18 }); b.sphere(.04, '#ffb02a', 6, { cy: .54, em: 1 }); }); }), // walking staff with ember
    part('armL', [0, shY, -.21], b => { arm(b, .24, .09, ROBE, SKIN, { cuff: GOLD }); }),
  ], .64, .95, 1.05);
}

const KINDS = { john, grandpa };
const prev = HU.make, prevClear = HU.clear;
HU.kinds = (HU.kinds || []).concat(Object.keys(KINDS));
HU.make = kind => {
  if (!KINDS[kind]) return prev ? prev(kind) : null;
  return cache[kind] || (cache[kind] = KINDS[kind]());
};
HU.clear = () => { if (prevClear) prevClear(); for (const k in cache) { for (const p of cache[k].parts) G3.free(p.mesh); delete cache[k]; } };
})();
