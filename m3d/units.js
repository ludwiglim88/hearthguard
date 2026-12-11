/* Hearthguard 3D characters. HU3D.make(kind) -> {scale, height, parts:[{name,mesh,pivot}]}
   Local space: origin = feet centre on ground, Y up, character faces +X, its right side is +Z.
   Each part mesh is modelled around its own pivot (local origin).
   Parts: body, legL, legR, armR (weapon arm, swings around local Z), armL, wingL/wingR (bat),
   optional: head (pivot at neck), cape (pivot at shoulders, sways around local Z), tail. */
window.HU3D = window.HU3D || {};
(function () {
const HU = window.HU3D, cache = {};
/* ---------- palette ---------- */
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
function gem(b, r, col, em) { b.cyl(r, 0, r * 1.1, col, 4, { em }); b.save().rotX(Math.PI); b.cyl(r, 0, r * .9, sh(col, .8), 4, { em }); b.restore(); }
function rig(parts, height, scale, ws) { return { scale: scale || 1, height, parts, ws }; } /* ws: extra in-world scale (icons unaffected) */

/* ======================= RAIDERS ======================= */
function brute() {
  const hip = .27, shY = .53, BAND = '#d4362c', HAIR = '#c0602a', PANTS = '#7a5232';
  const cy = .43, r = .2, ny = .25;
  return rig([
    part('body', [0, hip, 0], b => {
      b.cbox(.26, .1, .32, PANTS, .02, { y: -.06 });
      b.cbox(.3, .24, .38, SKIN_T, .05, { y: .04 });                    // bare chest
      b.box(.31, .2, .39, LEATHER, { y: .05 });                          // vest
      at(b, .155, .07, 0, b => b.box(.02, .18, .15, SKIN_T));            // chest through open vest
      for (const z of [-.035, 0, .035]) at(b, .167, .2, z, b => { b.rotX(.25); b.box(.006, .11, .014, PAINT, { y: -.11 }); }); // white claw warpaint
      b.cyl(.215, .17, .06, FUR, 8, { y: .21 });                         // fur collar
      for (const [z, a] of [[.14, .4], [-.14, -.4], [0, 0]]) at(b, -.06, .25, z, b => { b.rotX(a).rotZ(.5); b.cyl(.04, 0, .08, sh(FUR, .9), 4); });
      stick(b, [.165, .25, .13], [.165, .02, -.15], .045, DLEATHER, .02); // chest strap
      for (const t of [.25, .5, .75]) at(b, .178, .25 - .23 * t, .13 - .28 * t, b => b.box(.012, .018, .018, '#b0b4ba'));
      belt(b, -.01, .33, .41, DLEATHER);
      at(b, .17, .02, 0, b => { b.sphere(.045, BONE, 6, { cy: 0 }); eyesGlow(b, .035, .0, .017, '#3a2a22', .02); }); // skull buckle
      pouch(b, .03, .01, .2, '#9a6a3c', { btn: BONE });
      at(b, -.02, .0, -.21, b => { b.rotX(-.3); b.box(.04, .14, .03, DWOOD, { y: -.14 }); b.box(.05, .02, .07, IRON, { y: -.0 }); }); // knife sheath
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN_T, 10, { cy, sy: .95 });
      face(b, cy, r, { angry: 1, skin: SKIN_T, ears: 1, ey: -.02, brow: HAIR, browH: .11, nose: .17 });
      for (const s of [-1, 1]) at(b, r * .84, cy - r * .32, s * r * .42, b => { b.rotX(s * .3); b.box(.03, .07, .02, PAINT); }); // cheek paint
      at(b, r * .55, cy - r * .55, 0, b => b.fbox(.18, .28, .18, .32, .16, HAIR, { y: -.12 }));   // bushy beard
      at(b, r * .95, cy - r * .3, 0, b => b.fbox(.05, .22, .04, .14, .05, sh(HAIR, .85), { y: -.02 })); // mustache
      for (const s of [-1, 1]) at(b, r * .75, cy - r * 1.05, s * .07, b => { b.rotZ(-.2); b.cyl(.025, .02, .14, sh(HAIR, .9), 5, { y: -.14 }); b.sphere(.028, BONE, 5, { cy: -.15 }); });  // braids + beads
      at(b, 0, cy - .01, r * .98, b => b.cyl(.025, .025, .012, GOLD, 6, { y: -.04, open: 1 }));  // earring
      for (const [x, z, a] of [[-.08, 0, .7], [-.02, .1, .5], [-.02, -.1, .5], [-.12, .09, 1], [-.12, -.09, 1], [.04, 0, .2]])
        at(b, x, cy + r * .6, z, b => { b.rotZ(a).rotX(z * 4); b.cyl(.07, 0, .19, HAIR, 5); });
      b.cyl(r * 1.03, r * 1.03, .06, BAND, 10, { y: cy + .07, open: 1 });
      b.cyl(r * .99, r * .9, .02, BAND, 10, { y: cy + .13 });
      at(b, -r, cy + .1, 0, b => { b.sphere(.04, BAND, 6, { cy: 0 }); b.rotZ(.9); b.box(.03, .13, .06, BAND, { y: -.13 }); b.rotX(.5); b.box(.03, .11, .05, sh(BAND, .85), { y: -.11 }); });
    }),
    part('legL', [0, hip, -.09], b => leg(b, hip, .12, PANTS, BOOT, { cuff: FUR, wrap: ROPE })),
    part('legR', [0, hip, .09], b => leg(b, hip, .12, PANTS, BOOT, { cuff: FUR, patch: '#a8844a' })),
    part('armR', [0, shY, .24], b => {
      // mismatched spiked iron pauldron
      shoulderPad(b, .1, IRON, RUST);
      spikes(b, [[0, .04, .03, .5, 0], [-.04, .03, .02, .4, .5], [.04, .03, .02, .4, -.5]], '#cfc6b0', .022, .09);
      const hy = arm(b, .27, .11, SKIN_T, SKIN_T, { cuff: LEATHER, studs: '#b0b4ba' });
      at(b, 0, hy, 0, b => {   // nail-studded club
        b.rotZ(-.3);
        b.cyl(.03, .035, .2, DWOOD, 6, { y: -.05 });
        for (const y of [-.02, .04]) b.cyl(.04, .04, .02, ROPE, 6, { y, open: 1 });
        b.cyl(.06, .12, .32, '#b9844a', 7, { y: .14 });
        b.cyl(.12, .08, .05, '#b9844a', 7, { y: .46 });
        b.cyl(.085, .09, .04, IRON, 7, { y: .18, open: 1 });
        for (const [y, a] of [[.26, 0], [.36, 1.6], [.3, 3.1], [.4, 4.4], [.24, 2.3], [.44, .8]])
          at(b, 0, y, 0, b => { b.rotY(a).rotZ(-Math.PI / 2); b.cyl(.022, 0, .14, '#9a9ea8', 4); });
      });
    }),
    part('armL', [0, shY, -.24], b => {
      b.cyl(.075, .075, .05, DLEATHER, 6, { y: -.05, open: 1 });
      arm(b, .27, .11, SKIN_T, SKIN_T, { cuff: LEATHER, handK: 1.1, band: RPAINT });
    }),
  ], .9);
}

function slinger() {
  const hip = .25, shY = .47, HOOD = '#7a4a2c', TUN = '#9b6a3c', SCARF = '#d4362c';
  const cy = .4, r = .19, ny = .22;
  return rig([
    part('body', [0, hip, 0], b => {
      b.fbox(.32, .36, .24, .3, .22, TUN, { y: -.08 });          // tunic skirt
      // ragged hem
      for (let i = 0; i < 5; i++) { const z = -.15 + i * .075; at(b, .16, -.08, z, b => b.tri([0, .001, -.035], [0, -.06 - (i % 2) * .03, 0], [0, .001, .035], sh(TUN, .85))); }
      b.cbox(.24, .2, .3, TUN, .04, { y: .06 });
      at(b, .12, .08, .07, b => b.box(.02, .06, .06, '#7d5a40'));      // patch
      belt(b, .02, .27, .33, DLEATHER, '#b0803a');
      // bandolier of stones
      stick(b, [.13, .22, -.13], [.13, .02, .14], .04, LEATHER, .02);
      for (const t of [.2, .45, .7]) at(b, .15, .22 - .2 * t, -.13 + .27 * t, b => b.sphere(.026, '#a39e94', 4, { cy: 0 }));
      at(b, .02, -.02, .17, b => { b.sphere(.065, '#c8a070', 6, { cy: 0 }); b.cyl(.03, .02, .04, ROPE, 5, { y: .05 }); }); // pouch of stones
      b.fbox(.32, .38, .2, .26, .08, HOOD, { y: .2 });           // hood cape over shoulders
      for (const z of [-.14, 0, .14]) at(b, -.17, .2, z, b => b.tri([0, .001, -.06], [-.02, -.09, 0], [0, .001, .06], sh(HOOD, .85)));
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN_T, 10, { cy });
      face(b, cy, r, { angry: 1, skin: SKIN_T, ey: .05, eh: .26 });
      for (const s of [-1, 1]) at(b, r * .86, cy - r * .2, s * r * .4, b => b.box(.03, .022, .09, RPAINT)); // warpaint
      at(b, r * .88, cy + r * .2, 0, b => b.box(.02, .03, .3 * r, RPAINT));
      at(b, -r * .35, cy + r * .08, 0, b => b.sphere(r * 1.14, HOOD, 8, { cy: 0 }));
      at(b, -r * .95, cy + r * .55, 0, b => { b.rotZ(1.2); b.cyl(.09, 0, .24, HOOD, 6); });
      at(b, r * .55, cy + r * .78, 0, b => b.box(.1, .03, .3, sh(HOOD, 1.15)));     // hood brim
      at(b, -.02, cy + r * .9, r * .6, b => { b.rotX(-.5).rotZ(.5); b.fbox(.015, .05, .015, .02, .2, '#e8e0cc'); b.fbox(.016, .055, .016, .03, .06, RED, { y: .14 }); }); // feather
      // red bandit scarf over mouth with trailing tail
      at(b, r * .25, cy - r * .55, 0, b => b.fbox(.32, .4, .3, .38, .1, SCARF, { y: 0 }));
      at(b, r * .55, cy - r * .55, 0, b => b.fbox(.12, .26, 0, .2, .1, SCARF, { y: -.1, ox: .02 }));
      at(b, -r * .9, cy - r * .45, .06, b => { b.rotZ(1.1).rotX(.3); b.fbox(.03, .08, .02, .05, .18, sh(SCARF, .85)); });
    }),
    part('legL', [0, hip, -.08], b => leg(b, hip, .1, '#6a4a30', BOOT, { wrap: ROPE })),
    part('legR', [0, hip, .08], b => leg(b, hip, .1, '#6a4a30', BOOT, { wrap: ROPE })),
    part('armR', [0, shY, .2], b => {
      const hy = arm(b, .24, .09, TUN, SKIN_T, { cuff: DLEATHER, studs: '#b0b4ba' });
      at(b, 0, hy, 0, b => {     // sling: two cords and a pouch with a stone
        b.save().rotZ(.35); b.box(.015, .2, .015, ROPE, { y: -.2 }); b.restore();
        b.save().rotZ(-.25); b.box(.015, .2, .015, ROPE, { y: -.2 }); b.restore();
        at(b, .01, -.2, 0, b => { b.sphere(.055, LEATHER, 6, { cy: 0, sy: .7 }); b.sphere(.04, '#9a968c', 6, { cy: .025 }); });
      });
    }),
    part('armL', [0, shY, -.2], b => { const hy = arm(b, .24, .09, TUN, SKIN_T, { cuff: DLEATHER }); b.sphere(.04, '#a39e94', 5, { cy: hy + .03 }); }),
  ], .8);
}

function smasher() {
  const hip = .24, shY = .46, SHIRT = '#b5482e', APRON = '#6e4a30';
  const cy = .4, r = .2, ny = .22;
  return rig([
    part('body', [0, hip, 0], b => {
      b.cbox(.3, .22, .36, SHIRT, .05, { y: -.02 });
      b.fbox(.04, .3, .04, .26, .28, APRON, { y: -.16 }).tr(0, 0, 0);
      at(b, .15, -.16, 0, b => { b.box(.03, .3, .28, APRON); b.box(.032, .03, .29, sh(APRON, .8), { y: .1 }); for (const z of [-.06, .07]) at(b, .016, .2, z, b => b.box(.01, .05, .04, '#3a3434')); }); // leather apron + soot
      belt(b, 0, .31, .37, DLEATHER, '#c9a24a');
      for (const s of [-1, 1]) at(b, .155, .1, s * .07, b => { b.rotX(s * .5); b.box(.02, .26, .045, DLEATHER, { y: -.13 }); });
      for (const z of [-.09, .09]) at(b, .17, .1, z, b => { b.sphere(.04, '#2f2d36', 5, { cy: 0 }); b.cyl(.008, .008, .04, ROPE, 3, { y: .03 }); }); // mini bombs on straps
      // big bomb on the back
      at(b, -.3, .3, 0, b => {
        b.sphere(.25, '#2f2d36', 10, { cy: 0 });
        at(b, .03, .05, .2, b => b.box(.01, .08, .06, '#e8dcc0'));     // chalk skull mark
        b.cyl(.07, .07, .06, IRON, 8, { y: .22 });
        at(b, 0, .28, 0, b => { b.rotZ(.5); b.cyl(.015, .015, .12, ROPE, 4); at(b, 0, .13, 0, b => { b.sphere(.045, '#ffb43a', 6, { cy: 0, em: 1 }); spikes(b, [[0, 0, 0, .8, 0], [0, 0, 0, -.8, .4], [0, 0, 0, 0, -.9]], '#ffe27a', .012, .08); }); });
        b.cyl(.245, .245, .05, DLEATHER, 10, { y: -.06, open: 1 });
        for (const a of [0, 2.1, 4.2]) at(b, Math.cos(a) * .245, -.035, Math.sin(a) * .245, b => b.box(.025, .025, .025, '#b0b4ba'));
      });
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN_T, 10, { cy, sy: .95 });
      face(b, cy, r, { angry: 1, skin: SKIN_T, ears: 1, mouth: '#6a2a22', ey: -.02 });
      at(b, r * .8, cy - r * .3, -r * .45, b => b.box(.03, .06, .06, '#4a3c36'));   // soot smudge
      at(b, r * .78, cy - r * .5, 0, b => { b.box(.04, .03, .12, WH); });          // grin teeth
      b.cyl(r * 1.03, r * 1.03, .05, '#d4362c', 10, { y: cy + .08, open: 1 });
      for (const s of [-1, 1]) at(b, r * .8, cy + .14, s * .07, b => { b.rotZ(-Math.PI / 2 + .3); b.cyl(.05, .05, .05, '#c9a24a', 6); b.cyl(.036, .036, .052, '#8fd0e8', 6, { em: .25 }); });
      at(b, 0, cy - .02, r * .97, b => b.cyl(.025, .025, .012, GOLD, 6, { y: -.04, open: 1 }));
      for (let i = 0; i < 4; i++) at(b, .1 - i * .09, cy + r * .82 - i * .02, 0, b => { b.rotZ(.25 + i * .35); b.fbox(.08, .03, 0, .02, .15 - i * .01, i % 2 ? '#e0702a' : '#c0602a'); });
    }),
    part('legL', [0, hip, -.09], b => leg(b, hip, .11, '#6a4a30', BOOT, { knee: '#8a6a48' })),
    part('legR', [0, hip, .09], b => leg(b, hip, .11, '#6a4a30', BOOT, { knee: '#8a6a48', patch: '#9a7a50' })),
    part('armR', [0, shY, .22], b => {
      const hy = arm(b, .24, .1, SKIN_T, SKIN_T, { cuff: DLEATHER, band: RPAINT });
      at(b, 0, hy, 0, b => {   // torch
        b.rotZ(-.5);
        b.cyl(.025, .03, .24, DWOOD, 6, { y: -.06 });
        b.cyl(.045, .04, .05, '#5a4a3a', 6, { y: .16 });
        b.cyl(.055, 0, .16, '#ff9a2a', 6, { y: .2, em: 1 });
        b.cyl(.032, 0, .1, '#ffe27a', 5, { y: .21, em: 1 });
      });
    }),
    part('armL', [0, shY, -.22], b => { const hy = arm(b, .24, .1, SKIN_T, SKIN_T, { cuff: DLEATHER }); at(b, .05, hy + .02, 0, b => b.sphere(.06, '#2f2d36', 6, { cy: 0 })); }),
  ], .8);
}

function ogre() {
  const hip = .5, shY = 1.08, SK = '#94ad6e', SKD = '#7a9058', CLOTH = '#7a5232';
  const cy = .86, r = .27, ny = .62;
  return rig([
    part('body', [0, hip, 0], b => {
      b.fbox(.62, .74, .5, .62, .28, CLOTH, { y: -.18 });
      at(b, .3, -.22, 0, b => { b.box(.04, .32, .28, sh(CLOTH, .85)); b.box(.045, .1, .1, '#9a7a4a', { y: .12 }); for (let i = 0; i < 4; i++) at(b, .02, -.0, -.12 + i * .08, b => b.tri([0, .001, -.03], [0, -.06, 0], [0, .001, .03], sh(CLOTH, .7))); });
      b.sphere(.43, SK, 10, { cy: .28, sy: .95 });                 // belly
      for (let i = 0; i < 3; i++) at(b, .41, .22 + i * .06, .1, b => b.box(.02, .012, .07, '#5a6a40'));  // stitched scar
      at(b, .405, .26, .1, b => b.box(.02, .14, .014, '#5a6a40', { y: -.04 }));
      b.cbox(.62, .4, .86, SK, .12, { y: .3 });
      for (const s of [-1, 1]) at(b, .3, .5, s * .2, b => { b.rotX(s * .3); b.box(.03, .2, .05, RPAINT, { y: -.18 }); }); // chest paint
      belt(b, -.02, .72, .82, DLEATHER);
      at(b, .37, .0, 0, b => { b.sphere(.08, BONE, 6, { cy: .02 }); eyesGlow(b, .065, .03, .03, '#3a2a22', .03); b.box(.04, .03, .06, BONE, { y: -.07 }); });  // big skull buckle
      for (const z of [-.3, .32]) at(b, .2, -.03, z, b => b.box(.04, .12, .04, BONE, { y: -.12 }));
      // bone necklace
      for (let i = -2; i <= 2; i++) at(b, .31, .58 + Math.abs(i) * .03, i * .12, b => { b.rotX(i * .3); b.cyl(.035, 0, .11, BONE, 4, { y: -.11 }); });
      b.cyl(.3, .3, .02, ROPE, 8, { y: .6, open: 1 });
    }),
    headP(hip, ny, b => {
      at(b, .14, 0, 0, b => {
        b.sphere(r, SK, 10, { cy, sy: .92 });
        face(b, cy, r, { angry: 1, skin: SK, ears: 1, ey: .1, eh: .22, ez: .33, nose: .22, brow: '#4a5a34', browH: .12 });
        at(b, r * 1.0, cy - r * .2, 0, b => { b.rotZ(Math.PI / 2); b.cyl(.04, .04, .015, GOLD, 6, { open: 1, y: -.007 }); }); // nose ring
        at(b, r * .55, cy - r * .55, 0, b => b.cbox(.22, .14, .4, SKD, .03, { y: -.04 }));
        for (const s of [-1, 1]) at(b, r * .85, cy - r * .35, s * .14, b => { b.rotZ(-.25); b.cyl(.045, 0, .17, BONE, 6); });
        for (const s of [-1, 1]) at(b, r * .86, cy - r * .02, s * r * .36, b => b.box(.03, .14, .03, RPAINT, { y: -.1 }));
        at(b, r * .7, cy + r * .45, 0, b => b.box(.04, .03, .28, RPAINT));   // forehead paint band
        for (const s of [-1, 1]) at(b, 0, cy - .03, s * r * 1.15, b => b.cyl(.035, .035, .015, GOLD, 6, { y: -.05, open: 1 }));
        for (let i = 0; i < 4; i++) at(b, .1 - i * .1, cy + r * .78 - Math.abs(i - 1.5) * .02, 0, b => { b.rotZ(.3 + i * .25); b.fbox(.11, .07, 0, .03, .14, '#3a3430'); }); // mohawk
      });
    }, .14),
    part('legL', [0, hip, -.2], b => leg(b, hip, .22, SKD, '#5a4a3a', { bootH: .14, wrap: ROPE })),
    part('legR', [0, hip, .2], b => leg(b, hip, .22, SKD, '#5a4a3a', { bootH: .14, wrap: ROPE })),
    part('armR', [0, shY, .52], b => {
      // mismatched plank pauldron lashed with rope
      shoulderPad(b, .2, '#7a6a5a', RUST, 8);                              // rusty scavenged pauldron
      b.cyl(.205, .205, .04, ROPE, 8, { y: -.01, open: 1 });
      spikes(b, [[0, .1, .06, .5, 0], [-.08, .08, .05, .4, .5], [.08, .08, .05, .4, -.5]], BONE, .035, .15);
      const hy = arm(b, .62, .17, SK, SK, { handK: 1.9, band: RPAINT });
      b.cbox(.24, .12, .24, '#7a7468', .03, { y: -.62 * .78 });             // stone bracer
      at(b, .06, hy, 0, b => { b.cbox(.2, .16, .3, '#8a847a', .04, { y: -.08 }); b.box(.21, .03, .31, ROPE, { y: -.01 }); for (const z of [-.09, 0, .09]) at(b, .1, -.02, z, b => b.cyl(.03, 0, .07, '#6a665e', 4).tr(0, 0, 0)); }); // rock knuckles
    }),
    part('armL', [0, shY, -.52], b => {
      b.sphere(.2, '#7a6450', 7, { cy: -.03, sy: .7 });                   // fur pelt
      arm(b, .62, .17, SK, SK, { handK: 1.9, cuff: DLEATHER });
    }),
  ], 1.6);
}

function bat() {
  const FUR = '#7a4fb0', FURD = '#5c3a8c', MEM = '#9a64c8';
  const wing = s => b => {
    b.save().sc(1, 1, s);
    b.box(.05, .045, .2, FURD, { y: -.02 });
    const D = .2, Y = (x, z) => [x, z * D + (x < -.05 ? -.02 : 0), z];
    const root = Y(-.06, .08);
    const pts = [Y(.06, 0), Y(.12, .24), Y(.1, .44), Y(.02, .62), Y(-.12, .52), Y(-.3, .52), Y(-.24, .4), Y(-.4, .32), Y(-.28, .22), Y(-.36, .08), Y(-.2, 0)];
    b.ctr = [-.05, -1, .3];
    for (let i = 0; i < pts.length - 1; i++) b.tri(root, pts[i], pts[i + 1], i % 2 ? MEM : sh(MEM, .88));
    b.ctr = null;
    at(b, -.15, .02, .3, b => b.box(.06, .012, .05, '#c84a8a'));          // torn patch
    const base = Y(0, .06); base[1] += .015;
    for (const p of [pts[1], pts[2], pts[3], pts[5], pts[7]]) stick(b, base, [p[0], p[1] + .015, p[2]], .026, FURD);
    at(b, ...pts[2], b => b.cyl(.024, 0, .09, '#e8dcc0', 4));
    at(b, ...pts[3], b => { b.rotZ(-.6); b.cyl(.018, 0, .07, '#e8dcc0', 4); });
    b.restore();
  };
  return rig([
    part('body', [0, 0, 0], b => {
      b.sphere(.17, FUR, 10, { cy: 0, sy: .95 });
      at(b, .05, -.04, 0, b => b.sphere(.12, '#b08ad8', 8, { cy: 0 }));
      const cy = .07, r = .17;
      face(b, cy, r, { eye: '#ffd23a', eyeEm: .95, noGlint: 1, angry: 1, brow: '#3a2260', skin: FUR, noNose: 1, eh: .3, ez: .4, browH: .12 });
      at(b, r * .92, cy - .05, 0, b => { b.sphere(.035, '#e48ab0', 5, { cy: 0 }); for (const s of [-1, 1]) at(b, .02, .01, s * .015, b => b.box(.01, .012, .01, '#5a2a4a')); });
      for (const s of [-1, 1]) at(b, r * .86, cy - .1, s * .045, b => { b.rotZ(Math.PI); b.cyl(.016, 0, .05, WH, 4); });
      for (const s of [-1, 1]) at(b, -.02, .12, s * .09, b => { b.rotX(s * .45); b.fbox(.09, .1, 0, 0, .2, FUR, { sides: [FUR, FUR, '#e08ac0', FUR] }); });
      at(b, -.02, .23, .17, b => b.cyl(.025, .025, .01, GOLD, 6, { open: 1 }));  // ear ring
      b.cyl(.1, .03, .1, '#3a2260', 6, { y: .14 }).tr(0, 0, 0);               // little tuft
      at(b, 0, -.03, 0, b => b.cyl(.165, .17, .05, '#d4362c', 10, { open: 1 }));
      at(b, -.17, -.05, 0, b => { b.rotZ(.6); b.fbox(.03, .1, .03, 0, .12, '#d4362c', { y: -.12 }); });
      for (const s of [-1, 1]) at(b, -.06, -.16, s * .05, b => { b.cyl(.025, .015, .06, FURD, 4, { y: -.05 }); b.cyl(.02, 0, .04, '#e8dcc0', 4, { y: -.09 }); });
    }),
    part('tail', [-.15, -.04, 0], b => {
      stick(b, [0, 0, 0], [-.14, -.06, 0], .04, FURD); stick(b, [-.14, -.06, 0], [-.24, -.02, 0], .03, FURD);
      at(b, -.26, -.015, 0, b => { b.rotZ(Math.PI / 2); b.fbox(.08, .02, 0, 0, .06, '#d4362c', { y: -.03 }); });
    }),
    part('wingL', [0, .02, -.12], wing(-1)),
    part('wingR', [0, .02, .12], wing(1)),
  ], .45, 1, .8);
}

function warlord() {
  const hip = .55, shY = 1.06, AR = '#7a2420', ARL = '#9a3226', DK = '#3a3438', BR = '#c9903a', EMB = '#ff6a2a', FURW = '#5a4a3e';
  const cy = .7, r = .22, ny = .52;
  return rig([
    part('cape', [-.2, hip + .5, 0], b => capeShape(b, 1.0, .5, .82, '#5a161a', '#3e1014', { flare: .14, tatters: 7, trim: BR,
      emblem: b => { b.rotZ(-Math.PI / 2); b.cyl(.13, .13, .01, '#2a1e1c', 6); at(b, 0, .012, 0, b => { b.cyl(.06, .06, .01, BONE, 6); }); } })),
    part('body', [0, hip, 0], b => {
      b.fbox(.4, .54, .34, .46, .28, DK, { y: -.24 });
      for (const z of [-.17, 0, .17]) at(b, .19, -.28, z, b => { b.box(.05, .26, .14, z ? AR : ARL); b.box(.055, .03, .145, BR, { y: .02 }); });
      b.cbox(.38, .48, .52, AR, .08, { y: .02 });
      at(b, .19, .18, 0, b => { b.box(.03, .22, .3, ARL); b.box(.035, .04, .32, BR, { y: .22 }); });
      // ember skull emblem
      at(b, .215, .28, 0, b => { b.sphere(.075, BONE, 7, { cy: 0 }); eyesGlow(b, .06, .01, .028, EMB, .035); b.box(.04, .035, .07, BONE, { y: -.09 }); });
      // chain across chest
      for (let i = 0; i < 3; i++) at(b, .2, .38 - i * .1, -.2 + i * .16, b => { b.rotX(.6); b.box(.03, .045, .025, '#8a8e96'); });
      belt(b, .0, .42, .56, DK, BR);
      for (const z of [-.22, .22]) at(b, .14, -.02, z, b => { b.sphere(.05, BONE, 5, { cy: -.06 }); eyesGlow(b, .04, -.055, .018, '#3a2a22', .015); }); // trophy skulls
      b.cbox(.3, .08, .34, DK, .02, { y: .48 });
      // fur mantle
      b.cyl(.36, .28, .1, FURW, 8, { y: .46 });
      for (let i = 0; i < 7; i++) { const a = Math.PI * .55 + i * Math.PI * .9 / 6; at(b, Math.cos(a) * .3, .5, Math.sin(a) * .32, b => { b.rotY(-a).rotZ(1.2); b.cyl(.05, 0, .12, sh(FURW, i % 2 ? 1.1 : .9), 4); }); }
    }),
    headP(hip, ny, b => {
      at(b, 0, cy - .02, 0, b => { b.cyl(r * 1.05, r * 1.0, .24, DK, 10, { y: -.06 }); b.sphere(r * 1.04, DK, 10, { cy: .17, sy: .7 }); });
      at(b, r * .95, cy, 0, b => { b.box(.04, .05, .28, '#1e1a1e', { y: -.02 }); });
      eyesGlow(b, r * 1.0, cy + .005, .065, EMB);
      // fanged face-plate
      at(b, r * .96, cy - .09, 0, b => { b.box(.04, .07, .3, AR); for (const z of [-.08, -.03, .03, .08]) at(b, .02, 0, z, b => { b.rotZ(Math.PI); b.cyl(.016, 0, .06, BONE, 4); }); });
      b.cyl(r * 1.08, r * 1.08, .04, BR, 10, { y: cy + .17, open: 1 });
      b.cyl(r * 1.08, r * 1.08, .03, BR, 10, { y: cy - .08, open: 1 });
      for (const s of [-1, 1]) at(b, 0, cy + .12, s * .2, b => {
        b.rotX(s * 1.1); b.cyl(.07, .055, .13, BONE, 5);
        at(b, 0, .12, 0, b => { b.rotX(-s * .7); b.cyl(.055, .035, .13, BONE, 5); at(b, 0, .12, 0, b => { b.rotX(-s * .6); b.rotZ(.3); b.cyl(.035, 0, .14, BONE, 5); }); });
        b.cyl(.075, .075, .03, BR, 5, { y: .02, open: 1 });
      });
      at(b, 0, cy + .26, 0, b => { b.cyl(.035, 0, .12, BR, 5); });
    }),
    part('legL', [0, hip, -.13], b => leg(b, hip, .17, DK, '#2a262a', { cuff: AR, bootH: .22, knee: AR, toe: BR })),
    part('legR', [0, hip, .13], b => leg(b, hip, .17, DK, '#2a262a', { cuff: AR, bootH: .22, knee: AR, toe: BR })),
    part('armR', [0, shY, .34], b => {
      shoulderPad(b, .17, AR, BR);
      for (let i = 0; i < 3; i++) at(b, -.06 + i * .06, .08, .03, b => { b.rotX(.3); b.cyl(.03, 0, .14, BONE, 4); });
      const hy = arm(b, .48, .14, DK, '#2a262a', { cuff: AR, handK: 1.2, studs: BR });
      at(b, 0, hy, 0, b => {   // giant double-bladed axe with ember runes
        b.rotZ(-.6);
        b.cyl(.035, .035, 1.05, DWOOD, 6, { y: -.35 });
        for (const y of [-.36, -.1, .3]) b.cyl(.045, .045, .05, BR, 6, { y });
        b.cyl(.04, 0, .08, BR, 5, { y: -.43 }).tr(0, 0, 0);
        at(b, 0, .58, 0, b => {
          b.cbox(.1, .14, .08, DK, .02, { y: -.07 });
          for (const s of [-1, 1]) { b.save().sc(s, 1, 1); b.fbox(.06, .05, .06, .02, .02, IRON, { y: -.01 });
            b.quad([.04, .12, .02], [.38, .3, .02], [.38, -.3, .02], [.04, -.12, .02], STEEL);
            b.quad([.04, .12, -.02], [.38, .3, -.02], [.38, -.3, -.02], [.04, -.12, -.02], STEEL);
            b.quad([.38, .3, .02], [.38, .3, -.02], [.38, -.3, -.02], [.38, -.3, .02], '#e8edf2');
            b.quad([.04, .12, .02], [.04, .12, -.02], [.38, .3, -.02], [.38, .3, .02], STEEL);
            b.quad([.04, -.12, .02], [.04, -.12, -.02], [.38, -.3, -.02], [.38, -.3, .02], sh(STEEL, .8));
            b.quad([.06, .1, .021], [.14, .14, .021], [.14, -.14, .021], [.06, -.1, .021], AR);
            for (const zz of [.022, -.022]) b.quad([.2, .05, zz], [.26, .0, zz], [.2, -.05, zz], [.17, 0, zz], EMB, .9);
            b.restore(); }
          b.cyl(.04, 0, .16, IRON, 5, { y: .06 });
        });
      });
    }),
    part('armL', [0, shY, -.34], b => {
      shoulderPad(b, .16, '#6a6470', '#4a4448');
      spikes(b, [[0, .06, -.05, -.5, 0], [-.06, .05, -.03, -.4, .5], [.06, .05, -.03, -.4, -.5]], BONE, .028, .13);
      arm(b, .48, .14, DK, '#2a262a', { cuff: AR, handK: 1.2, studs: BR });
    }),
  ], 1.6);
}

/* ======================= PLAYER TROOPS ======================= */
function warrior() {
  const hip = .27, shY = .53, HELM = '#a9b2bf', MAIL = '#8f96a2';
  const cy = .44, r = .19, ny = .24;
  return rig([
    part('body', [0, hip, 0], b => {
      b.fbox(.32, .38, .28, .34, .14, MAIL, { y: -.08 });              // mail skirt
      for (let i = 0; i < 4; i++) at(b, .16, -.08, -.12 + i * .08, b => b.box(.02, .02, .05, sh(MAIL, 1.15), { y: .0 }));
      b.cbox(.28, .24, .36, BLUE, .05, { y: .04 });
      at(b, .14, -.1, 0, b => { b.box(.025, .34, .16, BLUE, { y: .02 }); b.box(.028, .03, .165, GOLD, { y: .02 }); }); // tabard
      at(b, .155, .13, 0, b => { const q = (k, c) => b.quad([0, 0, k], [0, k, 0], [0, 0, -k], [0, -k, 0], c); q(.05, GOLD); b.tr(.003, 0, 0); q(.025, DBLUE); });
      b.box(.3, .04, .38, sh(BLUE, .8), { y: .26 });
      belt(b, .02, .3, .38, LEATHER, GOLD);
      pouch(b, .06, .03, .19, LEATHER, { btn: GOLD });
      at(b, .02, .02, -.2, b => { b.rotZ(.9); b.box(.04, .3, .05, DLEATHER, { y: -.3 }); b.box(.045, .03, .055, GOLD, { y: -.3 }); b.box(.045, .03, .055, GOLD, { y: -.04 }); }); // scabbard
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: -.05, brow: '#7a4a22' });
      at(b, r * .93, cy - r * .3, 0, b => b.fbox(.05, .22, .04, .16, .05, '#8a5226', { y: -.02 }));   // tidy mustache
      at(b, r * .85, cy - r * .55, 0, b => b.box(.04, .025, .07, '#a0523e'));
      b.sphere(r * 1.08, HELM, 8, { cy: cy + .03, sy: .9 });
      b.cyl(r * 1.1, r * 1.12, .04, GOLD, 10, { y: cy + .02, open: 1 });
      for (const s of [-1, 1]) at(b, .02, cy + .02, s * r * 1.02, b => b.box(.1, .12, .02, HELM, { y: -.12 }));  // cheek guards
      at(b, r * 1.02, cy + .02, 0, b => b.box(.03, .11, .035, HELM, { y: -.07 }));
      b.box(.3, .05, .05, GOLD, { y: cy + r * .88 });
      at(b, -.01, cy + r * 1.08, 0, b => { b.cyl(.025, .025, .04, GOLD, 5); b.rotZ(.5); b.cyl(.07, 0, .2, '#d4362c', 6, { y: .02 }); });
    }),
    part('legL', [0, hip, -.09], b => leg(b, hip, .11, '#6b5a48', BOOT, { cuff: '#8a6a48', knee: HELM })),
    part('legR', [0, hip, .09], b => leg(b, hip, .11, '#6b5a48', BOOT, { cuff: '#8a6a48', knee: HELM })),
    part('armR', [0, shY, .23], b => {
      shoulderPad(b, .09, HELM, GOLD);
      const hy = arm(b, .26, .1, BLUE, SKIN, { cuff: LEATHER, studs: GOLD });
      at(b, 0, hy, 0, b => {
        b.rotZ(-.6);
        b.cyl(.025, .025, .1, DLEATHER, 5, { y: -.05 });
        b.sphere(.032, GOLD, 5, { cy: -.06 });
        b.cbox(.05, .03, .2, GOLD, .01, { y: .05 });
        b.fbox(.03, .09, .03, .09, .34, STEEL, { y: .08, sides: [STEEL, '#e8edf2', STEEL, '#e8edf2'] });
        b.box(.034, .24, .02, '#9aa3b0', { y: .1 });
        b.fbox(.03, .09, 0, 0, .08, STEEL, { y: .42 });
      });
    }),
    part('armL', [0, shY, -.23], b => {
      shoulderPad(b, .09, HELM, GOLD);
      const hy = arm(b, .26, .1, BLUE, SKIN, { cuff: LEATHER });
      at(b, .1, hy + .03, -.05, b => {
        b.rotY(.4).rotZ(-Math.PI / 2);
        b.cyl(.2, .2, .05, '#8a5a32', 10, { y: -.02, top: BLUE });
        b.cyl(.21, .21, .035, GOLD, 10, { y: .0, open: 1 });
        b.cyl(.07, .04, .05, GOLD, 6, { y: .03 });
        b.box(.03, .055, .34, sh(BLUE, 1.25), { y: .025 }).box(.34, .055, .03, sh(BLUE, 1.25), { y: .025 });
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .5; at(b, Math.cos(a) * .17, .03, Math.sin(a) * .17, b => b.box(.025, .03, .025, GOLD)); }
      });
    }),
  ], .9);
}

function archerT() {
  const hip = .26, shY = .5, HOOD = '#2f5bb0', HOODD = '#24488c', HAIR = '#c0602a';
  const cy = .42, r = .19, ny = .22;
  return rig([
    part('body', [0, hip, 0], b => {
      b.fbox(.32, .36, .26, .32, .14, DBLUE, { y: -.08 });
      b.fbox(.33, .37, .32, .36, .025, GOLD, { y: -.08 });
      b.cbox(.26, .22, .33, LBLUE, .05, { y: .04 });
      at(b, .13, .02, 0, b => { b.box(.02, .2, .03, GOLD); for (const y of [.05, .11, .17]) b.box(.024, .012, .05, DLEATHER, { y }); }); // laced front
      belt(b, .02, .28, .35, LEATHER, GOLD);
      pouch(b, .05, .02, .18, LEATHER, { btn: GOLD, w: .06 });
      stick(b, [.14, .22, .13], [.14, .0, -.15], .04, DLEATHER, .02);
      // quiver on back
      at(b, -.16, .1, .05, b => { b.rotX(-.5).rotZ(.15); b.cyl(.065, .06, .32, LEATHER, 7, { y: -.09, top: DLEATHER });
        for (const y of [.18, -.04]) b.cyl(.07, .07, .03, GOLD, 7, { y, open: 1 });
        for (const [x, z] of [[.02, .02], [-.02, -.02], [.0, -.035], [-.025, .025]]) at(b, x, .22, z, b => { b.cyl(.008, .008, .06, DWOOD, 3); b.fbox(.012, .05, .012, .03, .07, '#e8484a', { y: .04 }); }); });
      b.fbox(.32, .4, .2, .28, .08, HOOD, { y: .2 });
      b.fbox(.325, .405, .32, .4, .02, GOLD, { y: .2 });
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: .02, mouth: '#b0524e', brow: '#8a3a1a', eh: .34 });
      for (const s of [-1, 1]) at(b, r * .86, cy - r * .25, s * r * .55, b => b.box(.02, .03, .05, '#f0a0a0'));  // blush
      at(b, -r * .35, cy + r * .1, 0, b => b.sphere(r * 1.14, HOOD, 8, { cy: 0 }));
      at(b, -r * 1.0, cy + r * .5, 0, b => { b.rotZ(1.3); b.cyl(.08, 0, .2, HOOD, 6); });
      at(b, r * .5, cy + r * .78, 0, b => { b.box(.12, .03, .32, HOODD); b.box(.125, .014, .325, GOLD, { y: -.008 }); });
      at(b, r * .72, cy + r * .5, 0, b => b.box(.06, .06, .26, HAIR));
      // long braid with gold tie
      at(b, -r * 1.05, cy - r * .2, 0, b => { b.rotZ(-.35); for (let i = 0; i < 3; i++) b.sphere(.04 - i * .004, HAIR, 5, { cy: -i * .06 }); b.cyl(.025, .025, .03, GOLD, 5, { y: -.2 }); b.cyl(.03, .01, .07, HAIR, 5, { y: -.27 }); });
      at(b, .02, cy + r * 1.0, r * .5, b => { b.rotX(-.6).rotZ(.6); b.fbox(.015, .05, .015, .015, .2, GOLD, { em: .2 }); }); // gold feather
    }),
    part('legL', [0, hip, -.08], b => leg(b, hip, .1, '#5b5f78', BOOT, { cuff: GOLD })),
    part('legR', [0, hip, .08], b => leg(b, hip, .1, '#5b5f78', BOOT, { cuff: GOLD })),
    part('armR', [0, shY, .21], b => {
      const hy = arm(b, .25, .09, LBLUE, SKIN, { cuff: LEATHER, pad: HOOD, studs: GOLD });
      at(b, .02, hy, 0, b => {
        for (const s of [-1, 1]) at(b, 0, 0, 0, b => { b.save().sc(1, s, 1);
          b.save().rotZ(-.25); b.box(.04, .18, .045, '#c08850', { y: 0 }); b.restore();
          at(b, .045, .17, 0, b => { b.rotZ(.4); b.box(.035, .14, .04, '#c08850', { y: 0 }); at(b, 0, .14, 0, b => b.sphere(.022, GOLD, 4, { cy: 0 })); });
          b.restore(); });
        b.box(.005, .6, .006, '#efe6cf', { y: -.3 });
        b.box(.045, .07, .05, GOLD, { y: -.035 });
      });
    }),
    part('armL', [0, shY, -.21], b => { arm(b, .25, .09, LBLUE, SKIN, { cuff: LEATHER, pad: HOOD }); }),
  ], .85);
}

function breaker() {
  const hip = .25, shY = .5;
  const cy = .4, r = .19, ny = .22;
  return rig([
    part('body', [0, hip, 0], b => {
      b.cbox(.28, .24, .34, BLUE, .05, { y: -.02 });
      b.cbox(.18, .26, .3, '#7a5a3a', .04, { y: -.04 }).tr(0, 0, 0);
      at(b, -.17, -.02, 0, b => { b.cbox(.12, .26, .26, '#7a5a3a', .03); b.box(.13, .03, .27, GOLD, { y: .2 });   // backpack
        at(b, -.02, .26, 0, b => { for (let i = 0; i < 3; i++) b.cyl(.09 - i * .015, .09 - i * .015, .02, ROPE, 8, { y: i * .02, open: 1 }); }); });
      belt(b, .0, .3, .36, LEATHER, GOLD);
      at(b, .24, .02, 0, b => {
        b.rotX(Math.PI / 2);
        b.cyl(.14, .16, .14, WOOD, 10, { y: -.14 }); b.cyl(.16, .14, .14, WOOD, 10, { y: 0 });
        for (const y of [-.12, .1]) b.cyl(.163, .163, .03, IRON, 10, { y, open: 1 });
        for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; at(b, Math.cos(a) * .157, 0, Math.sin(a) * .157, b => { b.rotY(-a); b.box(.01, .22, .015, DWOOD, { y: -.11 }); }); }
      });
      at(b, .3, .19, 0, b => { b.rotZ(-.4); b.cyl(.015, .015, .1, ROPE, 4); at(b, 0, .11, 0, b => { b.sphere(.045, '#ffb43a', 6, { cy: 0, em: 1 }); spikes(b, [[0, 0, 0, .8, 0], [0, 0, 0, -.8, .3], [0, 0, 0, 0, -.9]], '#ffe27a', .012, .08); }); });
      at(b, .4, .02, 0, b => { const q = (k, c) => b.quad([.002, 0, k], [.002, k, 0], [.002, 0, -k], [.002, -k, 0], c); q(.08, GOLD); b.rotX(Math.PI / 4); b.tr(.002, 0, 0); q(.06, GOLD); });
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: -.08, ears: 1, brow: '#6a3a1a', browH: .1 });
      b.sphere(r * 1.05, DBLUE, 8, { cy: cy + .05, sy: .82 });
      b.cyl(r * 1.07, r * 1.07, .04, GOLD, 10, { y: cy + .04, open: 1 });
      for (const s of [-1, 1]) at(b, r * .9, cy + .1, s * .07, b => { b.rotZ(-Math.PI / 2 + .3); b.cyl(.048, .048, .05, '#7a5232', 6); b.cyl(.035, .035, .052, '#9fe0f5', 6, { em: .3 }); });
      at(b, r * .5, cy + .02, 0, b => b.box(.12, .03, .3, DBLUE));   // cap brim
      at(b, 0, cy + r * .85, 0, b => b.sphere(.045, GOLD, 5, { cy: 0 }));
      // big curled mustache
      at(b, r * .95, cy - r * .3, 0, b => { b.box(.04, .045, .14, '#8a4a22'); for (const s of [-1, 1]) at(b, 0, .02, s * .09, b => { b.rotX(s * -.8); b.cyl(.025, .008, .07, '#8a4a22', 4); }); });
    }),
    part('legL', [0, hip, -.08], b => leg(b, hip, .1, '#6b5a48', BOOT, { knee: GOLD })),
    part('legR', [0, hip, .08], b => leg(b, hip, .1, '#6b5a48', BOOT, { knee: GOLD })),
    part('armR', [0, shY, .2], b => { b.rotZ(-.75); arm(b, .24, .09, BLUE, SKIN, { cuff: GOLD, band: '#e8e0cc' }); }),
    part('armL', [0, shY, -.2], b => { b.rotZ(-.75); arm(b, .24, .09, BLUE, SKIN, { cuff: GOLD, band: '#e8e0cc' }); }),
  ], .85);
}

function giant() {
  const hip = .5, shY = 1.08, SK = '#f0b98e', PANTS = '#a07a52', HAIR = '#b0602a';
  const cy = .88, r = .28, ny = .62;
  return rig([
    part('body', [0, hip, 0], b => {
      b.cbox(.5, .24, .64, PANTS, .05, { y: -.12 });
      at(b, .25, -.12, .15, b => b.box(.02, .1, .1, '#8a6a46'));
      b.fbox(.48, .66, .56, .84, .36, '#e6d6b4', { y: .1 });
      b.cbox(.56, .14, .84, '#e6d6b4', .07, { y: .46 });
      at(b, .27, .44, 0, b => b.box(.03, .14, .16, SK));
      for (const s of [-1, 1]) at(b, 0, .3, s * .26, b => b.box(.585, .32, .07, BLUE));
      for (const s of [-1, 1]) at(b, .295, .38, s * .26, b => b.box(.02, .04, .05, GOLD));
      b.cbox(.58, .14, .74, BLUE, .03, { y: .02 });
      for (const z of [-.25, -.1, .1, .25]) at(b, .29, .05, z, b => b.box(.02, .08, .02, GOLD)); // stitching
      at(b, .29, .03, 0, b => { b.cbox(.05, .14, .2, GOLD, .02); b.box(.06, .07, .1, DGOLD, { y: .035 }); });
      pouch(b, .1, .0, .38, LEATHER, { btn: GOLD, w: .12, h: .12, d: .07 });
      // rope coil over back
      at(b, -.3, .3, 0, b => { b.rotZ(Math.PI / 2); for (let i = 0; i < 3; i++) b.cyl(.2, .2, .03, ROPE, 8, { y: -.05 + i * .035, open: 1 }); });
    }),
    headP(hip, ny, b => {
      at(b, .08, 0, 0, b => {
        b.sphere(r, SK, 10, { cy, sy: .95 });
        face(b, cy, r, { skin: SK, ears: 1, ey: .05, eh: .24, nose: .19, brow: HAIR, browH: .11 });
        at(b, r * .45, cy - r * .45, 0, b => b.fbox(.24, .42, .26, .52, .2, HAIR, { y: -.16 }));
        at(b, r * .7, cy - r * .95, 0, b => { b.rotZ(-.2); b.cyl(.05, .035, .12, sh(HAIR, .9), 5, { y: -.1 }); b.cyl(.04, .04, .03, GOLD, 5, { y: -.12 }); });  // beard braid
        at(b, r * .8, cy - r * .28, 0, b => b.box(.06, .05, .22, '#a05a22'));
        at(b, r * .86, cy - r * .5, 0, b => b.box(.03, .03, .1, '#c0523e'));        // smile
        b.sphere(r * .98, HAIR, 8, { cy: cy + .08, sy: .7 });
        b.cyl(r * 1.0, r * 1.0, .05, BLUE, 10, { y: cy + .06, open: 1 });           // headband
        at(b, r * .98, cy + .085, 0, b => b.box(.02, .05, .06, GOLD));
        at(b, -.06, cy + r * .9, 0, b => { b.sphere(.09, HAIR, 6, { cy: .06 }); b.cyl(.065, .065, .04, GOLD, 6, { y: 0 }); });
      });
    }, .08),
    part('legL', [0, hip, -.2], b => leg(b, hip, .22, PANTS, BOOT, { bootH: .18, cuff: '#7a5a3a' })),
    part('legR', [0, hip, .2], b => leg(b, hip, .22, PANTS, BOOT, { bootH: .18, cuff: '#7a5a3a', patch: '#8a6a46' })),
    part('armR', [0, shY, .5], b => {
      const hy = arm(b, .62, .18, SK, SK, { handK: 1.7, cuff: BLUE, band: GOLD });
      b.box(.2, .1, .2, ROPE, { y: hy + .02 });                                   // knuckle wraps
    }),
    part('armL', [0, shY, -.5], b => {
      shoulderPad(b, .2, BLUE, GOLD, 8);
      at(b, 0, .1, 0, b => b.sphere(.04, GOLD, 5, { cy: 0 }));
      const hy = arm(b, .62, .18, SK, SK, { handK: 1.7, cuff: BLUE });
      b.box(.2, .1, .2, ROPE, { y: hy + .02 });
    }),
  ], 1.6);
}

/* ======================= HEROES ======================= */
function knight() {
  const hip = .44, shY = .86, PL = '#c9ced6', PLD = '#9aa1ac', GLOW = '#7fd8ff';
  const cy = .6, r = .19, ny = .44;
  return rig([
    part('cape', [-.17, hip + .4, 0], b => capeShape(b, .8, .36, .62, DBLUE, '#1f3a73', { flare: .13, trim: GOLD, clasp: GOLD,
      emblem: b => { b.rotZ(-Math.PI / 2); b.cyl(.09, .09, .01, GOLD, 6); } })),
    part('body', [0, hip, 0], b => {
      b.fbox(.32, .42, .28, .38, .24, PLD, { y: -.2 });
      for (const z of [-.12, .12]) at(b, .16, -.22, z, b => { b.cbox(.04, .2, .14, PL, .01); b.box(.045, .025, .145, GOLD, { y: .0 }); });
      at(b, .16, -.24, 0, b => b.box(.03, .28, .1, BLUE));                // tabard tail
      b.cbox(.3, .38, .42, PL, .07, { y: .02 });
      at(b, .15, .2, 0, b => { b.box(.02, .22, .05, GOLD, { y: -.12 }); b.box(.02, .05, .22, GOLD, { y: .0 }); });
      at(b, .17, .225, 0, b => { b.rotZ(-Math.PI / 2); gem(b, .045, GLOW, .9); });   // glowing heart gem
      at(b, .155, .36, 0, b => b.box(.02, .03, .36, GOLD));
      belt(b, -.02, .33, .45, DLEATHER, GOLD);
      for (const z of [-.15, .15]) at(b, .165, .0, z, b => b.box(.012, .02, .02, GOLD));
      b.cbox(.24, .06, .28, PLD, .02, { y: .4 });
    }),
    headP(hip, ny, b => {
      b.cyl(r, r * 1.02, .3, PL, 10, { y: cy - .15 });
      b.sphere(r * 1.0, PL, 10, { cy: cy + .14, sy: .6 });
      at(b, r * .98, cy + .03, 0, b => { b.box(.03, .035, .26, '#2b2a30'); b.box(.03, .22, .035, GOLD, { y: -.13 }); });
      eyesGlow(b, r * .99, cy + .035, .06, GLOW, .05);
      for (const y of [-.06, -.1]) for (const s of [-1, 1]) at(b, r * .96, cy + y, s * .07, b => b.box(.02, .015, .03, '#3a3a44'));  // breaths
      b.cyl(r * 1.06, r * 1.06, .035, GOLD, 10, { y: cy - .15, open: 1 });
      b.box(.4, .04, .04, GOLD, { y: cy + .2 });                                  // crest ridge
      // crown points
      for (const s of [-1, 0, 1]) at(b, r * .95, cy + .12, s * .08, b => b.cyl(.025, 0, .07, GOLD, 4));
      at(b, 0, cy + .25, 0, b => { b.cyl(.04, .04, .04, GOLD, 6);
        for (let i = 0; i < 5; i++) at(b, -i * .07, .06 + Math.sin(i * .7) * .05, 0, b => { b.rotZ(.4 + i * .3); b.fbox(.09, .06, .03, .03, .18 - i * .015, i % 2 ? '#d4362c' : '#e8483a'); }); });
    }),
    part('legL', [0, hip, -.11], b => leg(b, hip, .13, PLD, PL, { cuff: GOLD, bootH: .2, knee: PL, toe: GOLD })),
    part('legR', [0, hip, .11], b => leg(b, hip, .13, PLD, PL, { cuff: GOLD, bootH: .2, knee: PL, toe: GOLD })),
    part('armR', [0, shY, .28], b => {
      shoulderPad(b, .13, PL, GOLD, 8);
      b.sphere(.1, PL, 7, { cy: .0, sy: .8 }).tr(0, 0, 0);
      at(b, 0, .1, 0, b => b.sphere(.03, GOLD, 5, { cy: 0 }));
      const hy = arm(b, .38, .11, PLD, PL, { cuff: PL, band: GOLD });
      at(b, 0, hy, 0, b => {
        b.rotZ(-.6);
        b.cyl(.025, .025, .14, DLEATHER, 5, { y: -.08 });
        b.sphere(.045, GOLD, 6, { cy: -.09 });
        b.cbox(.06, .04, .32, GOLD, .015, { y: .05 });
        for (const s of [-1, 1]) at(b, 0, .07, s * .16, b => b.sphere(.025, GOLD, 4, { cy: 0 }));
        at(b, 0, .07, 0, b => b.sphere(.032, GLOW, 5, { cy: 0, em: .9 }));
        b.fbox(.035, .12, .035, .1, .6, STEEL, { y: .09, sides: [STEEL, '#eef2f6', STEEL, '#eef2f6'] });
        b.fbox(.035, .1, 0, 0, .12, STEEL, { y: .69 });
        b.box(.04, .46, .02, GLOW, { y: .14, em: .7 });                            // glowing fuller
      });
    }),
    part('armL', [0, shY, -.28], b => {
      shoulderPad(b, .13, PL, GOLD, 8);
      const hy = arm(b, .38, .11, PLD, PL, { cuff: PL });
      at(b, .11, hy + .05, -.06, b => {
        b.rotY(.35);
        const F = .02, pts = [[0, .26], [.17, .2], [.15, -.05], [0, -.32], [-.15, -.05], [-.17, .2]];
        const ring = (x, k, col) => { for (let i = 0; i < 6; i++) { const a = pts[i], c = pts[(i + 1) % 6]; b.tri([x, 0, 0], [x, a[1] * k, a[0] * k], [x, c[1] * k, c[0] * k], col); } };
        ring(F, 1, GOLD); ring(F + .006, .84, BLUE); ring(-F, 1, '#7a5a3a');
        for (let i = 0; i < 6; i++) { const a = pts[i], c = pts[(i + 1) % 6]; b.quad([F, a[1], a[0]], [-F, a[1], a[0]], [-F, c[1], c[0]], [F, c[1], c[0]], sh(GOLD, .8)); }
        at(b, F + .008, 0, 0, b => { b.box(.012, .3, .05, GOLD, { y: -.2 }); b.box(.012, .05, .22, GOLD, { y: .03 }); });
        at(b, F + .02, .055, 0, b => { b.rotZ(-Math.PI / 2); gem(b, .035, GLOW, .9); });
      });
    }),
  ], 1.25);
}

function ranger() {
  const hip = .44, shY = .84, GR = '#4f8a3a', GRD = '#3a6a2c', LE = '#8a5a32', HAIR = '#c0602a', LEAF = '#7cff9a';
  const cy = .58, r = .18, ny = .42;
  return rig([
    part('cape', [-.15, hip + .4, 0], b => capeShape(b, .66, .32, .52, GRD, '#2e5424', { flare: .14, tatters: 5, trim: GOLD, clasp: GOLD })),
    part('body', [0, hip, 0], b => {
      for (const z of [-.09, .09]) at(b, -.15, .25, z, b => { b.rotZ(.25); b.fbox(.07, .1, .08, .1, .3, HAIR, { y: -.28 }); });
      b.fbox(.34, .4, .28, .36, .22, GR, { y: -.18 });
      for (let i = 0; i < 4; i++) at(b, .17, -.18, -.15 + i * .1, b => b.tri([0, .001, -.04], [0, -.06, 0], [0, .001, .04], i % 2 ? GR : GRD));
      b.cbox(.27, .38, .38, GR, .06, { y: .02 });
      at(b, .14, .05, 0, b => b.box(.02, .3, .16, LE));
      for (const y of [.12, .2, .28]) at(b, .155, y, 0, b => b.box(.01, .015, .12, GOLD));
      belt(b, -.02, .3, .4, DLEATHER, GOLD);
      pouch(b, .06, .0, .2, LE, { btn: GOLD });
      at(b, .02, .0, -.2, b => { b.rotX(-.2); b.box(.04, .18, .04, DLEATHER, { y: -.18 }); b.box(.05, .02, .08, GOLD); }); // knife
      at(b, .14, .2, 0, b => { b.rotX(.75); b.box(.02, .48, .045, DLEATHER, { y: -.24 }); });
      at(b, -.18, .2, -.02, b => { b.rotX(.45).rotZ(.2); b.cyl(.065, .055, .42, LE, 8, { y: -.15, top: DLEATHER });
        for (const y of [.24, .0]) b.cyl(.07, .07, .035, GOLD, 8, { y, open: 1 });
        for (const [x, z] of [[.02, .02], [-.02, -.02], [.02, -.035], [-.025, .03]]) at(b, x, .27, z, b => { b.cyl(.008, .008, .06, DWOOD, 3); b.fbox(.012, .06, .012, .03, .08, '#e8e0cc', { y: .03 }); }); });
      b.fbox(.32, .42, .2, .28, .08, GR, { y: .38 });
      at(b, .16, .4, .1, b => { b.rotZ(-Math.PI / 2); gem(b, .04, LEAF, .9); b.cyl(.05, .05, .01, GOLD, 6, { y: -.005 }); }); // leaf brooch
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: -.02, mouth: '#b0523e', brow: '#8a3a1a', browH: .1 });
      for (const s of [-1, 1]) at(b, r * .45, cy + .02, s * r * .82, b => b.fbox(.12, .07, .1, .07, .22, HAIR, { y: -.18 }));
      at(b, -r * .35, cy + r * .1, 0, b => b.sphere(r * 1.16, GR, 8, { cy: 0 }));
      at(b, -r * 1.05, cy + r * .55, 0, b => { b.rotZ(1.35); b.cyl(.07, 0, .24, GR, 6); });
      at(b, r * .5, cy + r * .78, 0, b => { b.box(.12, .03, .33, GRD); b.box(.125, .012, .335, GOLD, { y: -.005 }); });
      at(b, -.02, cy + r * 1.05, -r * .5, b => { b.rotX(.6).rotZ(.5); b.fbox(.02, .06, .015, .02, .22, '#e8e0cc'); b.fbox(.021, .065, .016, .03, .08, '#d4362c', { y: .16 }); });
    }),
    part('legL', [0, hip, -.1], b => leg(b, hip, .12, '#6a5040', '#6a4026', { bootH: .22, cuff: '#8a5a32', wrap: GOLD })),
    part('legR', [0, hip, .1], b => leg(b, hip, .12, '#6a5040', '#6a4026', { bootH: .22, cuff: '#8a5a32', wrap: GOLD })),
    part('armR', [0, shY, .25], b => {
      const hy = arm(b, .36, .1, GR, SKIN, { cuff: LE, pad: GRD, studs: GOLD });
      at(b, .03, hy, 0, b => {
        for (const s of [-1, 1]) { b.save().sc(1, s, 1);
          b.save().rotZ(-.18); b.box(.04, .3, .045, '#9a6234', { y: 0 }); b.restore();
          at(b, .055, .29, 0, b => { b.rotZ(.32); b.box(.034, .24, .04, '#9a6234', { y: 0 }); at(b, 0, .24, 0, b => { b.rotZ(.5); b.fbox(.04, .03, 0, 0, .09, GOLD); }); });
          for (const y of [.14, .24]) at(b, 0, y, 0, b => b.box(.05, .025, .05, GOLD));
          b.restore(); }
        b.box(.005, 1.02, .006, '#efe6cf', { y: -.51 });
        b.box(.05, .09, .05, GOLD, { y: -.045 });
        at(b, .03, 0, 0, b => { b.rotZ(-Math.PI / 2); gem(b, .03, LEAF, .9); });
      });
    }),
    part('armL', [0, shY, -.25], b => { arm(b, .36, .1, GR, SKIN, { cuff: LE, pad: GRD }); }),
  ], 1.25);
}

function mage() {
  const hip = .36, shY = .82, ROBE = '#6a3fa8', ROBED = '#4e2c82', HAT = '#5a34a0', BEARD = '#eee8de', MANA = '#e07af0';
  const cy = .62, r = .18, ny = .44;
  return rig([
    part('cape', [-.16, hip + .44, 0], b => capeShape(b, .78, .34, .66, ROBED, '#2e1a52', { flare: .1, trim: GOLD, clasp: MANA, claspEm: .8,
      emblem: b => { b.rotZ(-Math.PI / 2); for (const [x, z, k] of [[0, 0, .05], [.12, .1, .03], [-.15, -.08, .03], [.2, -.12, .025]]) at(b, x, .005, z, b => { b.quad([k, 0, 0], [0, 0, k], [-k, 0, 0], [0, 0, -k], '#ffe27a', .7); }); } })),
    part('body', [0, hip, 0], b => {
      b.fbox(.52, .58, .3, .36, .42, ROBE, { y: -.34 });
      b.fbox(.53, .59, .52, .58, .05, GOLD, { y: -.34 });
      for (let i = 0; i < 4; i++) at(b, .245 - .002, -.24, -.2 + i * .13, b => b.box(.03, .05, .03, MANA, { em: .8 }));  // glowing hem runes
      at(b, .2, -.3, 0, b => { b.rotZ(.16); b.box(.03, .42, .12, ROBED); b.box(.032, .42, .02, GOLD, { y: 0 }); }); // front panel
      b.cbox(.3, .38, .38, ROBE, .06, { y: .08 });
      belt(b, .1, .32, .4, GOLD, MANA);
      at(b, .02, .08, .21, b => { b.rotX(.2); b.cbox(.12, .14, .05, '#8a2a2a', .01, { y: -.1 }); b.box(.1, .12, .052, '#f0e6cf', { y: -.095 }); b.box(.02, .14, .055, GOLD, { y: -.1 }); }); // spellbook
      for (const z of [-.1, .1]) at(b, .14, .12, z, b => { b.cyl(.025, .025, .08, '#9fe0f5', 5, { y: -.08, em: .4 }); b.cyl(.012, .012, .03, DWOOD, 4); }); // potion vials
      b.fbox(.38, .46, .26, .32, .08, ROBED, { y: .4 });
      b.fbox(.385, .465, .37, .45, .02, GOLD, { y: .4 });
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: .05, brow: '#e8e2d8', nose: .19, browH: .12 });
      at(b, r * .6, cy - r * .2, 0, b => { b.rotZ(-.2); b.fbox(.06, .12, .12, .3, .14, BEARD, { y: -.14 }); b.fbox(.03, .04, .06, .12, .24, BEARD, { y: -.38 }); b.box(.07, .03, .09, GOLD, { y: -.3 }); });
      for (const s of [-1, 1]) at(b, r * .93, cy - r * .3, s * .05, b => { b.rotX(s * 1.1); b.cyl(.03, .012, .1, '#ddd6ca', 4); });
      b.cyl(.36, .34, .03, HAT, 10, { y: cy + .14 });
      b.cyl(.2, .2, .04, GOLD, 10, { y: cy + .16, open: 1 });
      b.cyl(.2, .1, .3, HAT, 10, { y: cy + .16 });
      at(b, .19, cy + .2, 0, b => { b.rotZ(-Math.PI / 2); gem(b, .035, MANA, .9); });
      at(b, -.02, cy + .46, 0, b => { b.rotZ(.5); b.cyl(.1, .03, .2, HAT, 8); at(b, 0, .2, 0, b => { b.rotZ(.6); b.cyl(.03, 0, .12, HAT, 6); at(b, 0, .12, 0, b => b.sphere(.035, GOLD, 5, { cy: 0, em: .6 })); }); });
      const star = (x, y, z, s) => at(b, x, y, z, b => { b.rotY(-Math.atan2(z, x)); const q = (k, c) => b.quad([.01, 0, k], [.01, k, 0], [.01, 0, -k], [.01, -k, 0], c, .6); q(s * .8, GOLD); b.rotX(Math.PI / 4); b.tr(.003, 0, 0); q(s * .55, '#ffe27a'); });
      star(.15, cy + .29, .07, .05); star(.1, cy + .38, -.05, .04); star(.05, cy + .24, .17, .04); star(-.04, cy + .34, .14, .035);
    }),
    part('legL', [0, hip, -.09], b => leg(b, hip, .11, ROBED, '#7a3a8a', { bootH: .16, toe: GOLD })),
    part('legR', [0, hip, .09], b => leg(b, hip, .11, ROBED, '#7a3a8a', { bootH: .16, toe: GOLD })),
    part('armR', [0, shY, .25], b => {
      b.sphere(.08, ROBE, 8, { cy: -.02 });
      b.fbox(.1, .1, .17, .17, .3, ROBE, { y: -.3 });
      b.fbox(.175, .175, .17, .17, .04, GOLD, { y: -.33 });
      b.sphere(.06, SKIN, 6, { cy: -.34 });
      at(b, .02, -.34, 0, b => {
        b.cyl(.025, .03, 1.05, DWOOD, 6, { y: -.32 });
        for (const y of [.1, .4]) b.cyl(.033, .033, .025, GOLD, 6, { y, open: 1 });
        at(b, 0, .73, 0, b => {
          for (let i = 0; i < 3; i++) at(b, 0, 0, 0, b => { b.rotY(i * Math.PI * 2 / 3); b.rotZ(.5); b.box(.03, .16, .03, GOLD, { y: 0 }); });
          at(b, 0, .15, 0, b => { b.cyl(.07, 0, .12, MANA, 5, { em: .85 }); b.save().rotX(Math.PI); b.cyl(.07, 0, .1, sh(MANA, .85), 5, { em: .85 }); b.restore(); });  // crystal
          b.sphere(.04, '#fff0ff', 5, { cy: .17, em: 1 });
          for (const a of [0, 2.1, 4.2]) at(b, Math.cos(a) * .13, .16 + Math.sin(a * 2) * .04, Math.sin(a) * .13, b => b.sphere(.02, '#ffe27a', 4, { cy: 0, em: 1 })); // sparkles
          b.cyl(.04, .05, .04, GOLD, 6, { y: -.02 });
        });
      });
    }),
    part('armL', [0, shY, -.25], b => {
      b.sphere(.08, ROBE, 8, { cy: -.02 });
      b.fbox(.1, .1, .17, .17, .3, ROBE, { y: -.3 });
      b.fbox(.175, .175, .17, .17, .04, GOLD, { y: -.33 });
      b.sphere(.06, SKIN, 6, { cy: -.34 });
      at(b, .06, -.3, 0, b => b.sphere(.05, MANA, 6, { cy: 0, em: .8 }));
    }),
  ], 1.25);
}

function worker() {
  const hip = .21, shY = .4, OV = '#4a78c8', SHIRT = '#e07a3a';
  const cy = .34, r = .17, ny = .2;
  return rig([
    part('body', [0, hip, 0], b => {
      b.cbox(.26, .2, .32, OV, .05, { y: -.04 });
      at(b, .13, .02, 0, b => { b.box(.02, .12, .14, sh(OV, 1.15)); b.box(.022, .02, .14, sh(OV, .85), { y: .1 }); });
      at(b, .135, .06, .03, b => { b.rotX(.2); b.box(.012, .07, .012, '#f2d23a', { y: 0 }); }); // pencil in pocket
      b.cbox(.24, .1, .3, SHIRT, .03, { y: .12 });
      for (const s of [-1, 1]) at(b, .125, .1, s * .08, b => { b.box(.015, .1, .04, OV); b.box(.02, .025, .025, GOLD, { y: .02 }); });
      belt(b, -.02, .28, .34, LEATHER, GOLD);
      pouch(b, .03, .02, .17, DLEATHER, { w: .08, h: .08 });
      at(b, .06, -.01, .175, b => { b.rotZ(.2); b.box(.015, .1, .015, '#8a909c', { y: -.03 }); }); // screwdriver
      at(b, .0, .0, -.17, b => { b.rotX(-.2); b.box(.02, .14, .025, '#8a909c', { y: -.12 }); b.cyl(.03, .03, .02, '#8a909c', 6, { y: -.13 }); }); // wrench
      // backpack with planks
      at(b, -.16, .0, 0, b => { b.cbox(.08, .22, .22, LEATHER, .02); b.box(.09, .03, .23, GOLD, { y: .15 });
        at(b, -.02, .12, 0, b => { b.rotX(.15); b.box(.03, .38, .06, WOOD); at(b, 0, 0, .06, b => b.box(.03, .32, .06, sh(WOOD, .9))); }); });
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ears: 1, ey: -.08, eh: .3, nose: .18, brow: '#6a3a1a' });
      for (const s of [-1, 1]) at(b, r * .84, cy - r * .3, s * r * .55, b => b.box(.02, .03, .05, '#f0a090'));
      at(b, r * .55, cy - r * .45, 0, b => b.fbox(.14, .26, .18, .32, .12, '#8a5a32', { y: -.08 }));
      at(b, r * .9, cy - r * .28, 0, b => b.box(.04, .04, .18, '#7a4a22'));
      at(b, 0, cy - .02, r * .98, b => { b.rotX(1.4).rotZ(.3); b.box(.016, .12, .016, '#f2d23a', { y: -.06 }); }); // pencil behind ear
      b.sphere(r * 1.07, GOLD, 8, { cy: cy + .1, sy: .8 });
      at(b, r * .22, cy + .1, 0, b => b.cyl(r * 1.3, r * 1.3, .03, '#e0ac1e', 10, { y: 0 }));
      b.box(.22, .035, .045, '#ffd84a', { y: cy + .1 + r * .78 });
      at(b, r * 1.0, cy + .14, 0, b => { b.rotZ(-Math.PI / 2); b.cyl(.04, .045, .04, IRON, 6); b.cyl(.03, .03, .042, '#fff2a0', 6, { em: .9 }); }); // helmet lamp
    }),
    part('legL', [0, hip, -.07], b => leg(b, hip, .1, OV, BOOT, { bootH: .1, toe: '#8a909c' })),
    part('legR', [0, hip, .07], b => leg(b, hip, .1, OV, BOOT, { bootH: .1, patch: '#d0b040', toe: '#8a909c' })),
    part('armR', [0, shY, .19], b => {
      const hy = arm(b, .2, .085, SHIRT, SKIN, { cuff: sh(SHIRT, .85) });
      at(b, 0, hy, 0, b => {
        b.rotZ(-.5);
        b.cyl(.025, .025, .3, WOOD, 5, { y: -.06 });
        b.cyl(.03, .03, .08, DLEATHER, 5, { y: -.04 });
        at(b, 0, .23, 0, b => { b.cbox(.1, .09, .2, IRON, .02, { y: -.045 }); b.box(.105, .095, .035, '#8a909c', { y: -.0475 }); at(b, 0, 0, -.1, b => { b.rotX(-.4); b.fbox(.08, .04, .06, 0, .08, IRON, { y: -.04 }).tr(0, 0, 0); }); });
      });
    }),
    part('armL', [0, shY, -.19], b => { arm(b, .2, .085, SHIRT, SKIN, { cuff: sh(SHIRT, .85) }); }),
  ], .7);
}

const KINDS = { brute, slinger, smasher, ogre, bat, warlord, warrior, archerT, breaker, giant, knight, ranger, mage, worker };
HU.kinds = Object.keys(KINDS);
HU.build = kind => KINDS[kind] ? KINDS[kind]() : null; /* uncached build (hero skins in m3d/cosmetics.js rebuild a rig with recoloured materials) */
HU.make = kind => {
  if (cache[kind]) return cache[kind];
  const f = KINDS[kind];
  if (!f) return null;
  return (cache[kind] = f());
};
HU.clear = () => { for (const k in cache) { for (const p of cache[k].parts) G3.free(p.mesh); delete cache[k]; } };
})();
