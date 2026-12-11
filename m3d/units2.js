/* Hearthguard 3D characters, part 2: Healer, Wall Jumper (goat rider), Sapper; raiders Shaman, Thief, Shield Bearer.
   Same conventions as m3d/units.js (faces +X, right side +Z, parts with pivots). Wraps HU3D.make so new kinds are built here. */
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
function rig(parts, height, scale) { return { scale: scale || 1, height, parts }; }

const SUN = (b, k, col, em) => {   // flat sun emblem in the XZ plane (rotate it to face out)
  b.cyl(k * .5, k * .5, .012, col, 8, { em });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; at(b, Math.cos(a) * k * .72, 0, Math.sin(a) * k * .72, b => { b.rotY(-a); b.fbox(k * .36, k * .2, 0, 0, .012, col, { em }); }); }
};

/* ======================= PLAYER TROOPS (blue + gold) ======================= */
function healer() {
  const hip = .3, shY = .58, ROBE = '#4a7ad6', ROBED = '#2f569f', WHITE = '#f3eee2', GLOW = '#a8ffc8', HAIR = '#e6c070';
  const cy = .45, r = .18, ny = .27;
  return rig([
    part('cape', [-.15, hip + .3, 0], b => {
      capeShape(b, .5, .32, .46, ROBED, '#1f3d75', { flare: .08, trim: GOLD, clasp: GOLD });
      at(b, -.08, -.26, 0, b => { b.rotZ(Math.PI / 2); SUN(b, .11, GOLD, .25); });
    }),
    part('body', [0, hip, 0], b => {
      b.fbox(.5, .54, .3, .36, .34, ROBE, { y: -.3 });                     // robe skirt
      b.fbox(.51, .55, .49, .53, .045, GOLD, { y: -.3 });                    // gold hem
      at(b, .205, -.3, 0, b => { b.rotZ(.2); b.box(.03, .35, .15, WHITE); b.box(.033, .35, .025, GOLD); }); // front panel
      b.cbox(.28, .28, .36, ROBE, .05, { y: 0 });
      at(b, .14, .03, 0, b => b.box(.02, .22, .13, WHITE));
      at(b, .152, .15, 0, b => { b.rotZ(-Math.PI / 2); SUN(b, .09, GOLD, .3); });
      belt(b, .01, .3, .38, GOLD, '#fff6c0');
      at(b, .07, .02, .19, b => { b.rotX(.15); b.box(.05, .17, .02, GOLD, { y: -.17 }); b.box(.055, .03, .025, '#fff6c0', { y: -.18 }); }); // sash tail
      pouch(b, -.01, .04, -.2, LEATHER, { btn: GOLD, w: .09, h: .09 });
      for (const z of [-.025, .02]) at(b, -.01, .05, -.22 + z, b => { b.rotX(z * 9); b.cyl(.008, .008, .08, '#4a8a3a', 3); b.sphere(.022, '#7ad06a', 4, { cy: .09 }); }); // herbs
      b.fbox(.33, .41, .22, .28, .07, WHITE, { y: .26 });                    // white mantle collar
      for (const s of [-1, 1]) stick(b, [.15, .31, s * .085], [.17, -.02, s * .075], .035, GOLD, .012); // stole
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: .02, mouth: '#c0605a', brow: '#a07030', eh: .32 });
      for (const s of [-1, 1]) at(b, r * .86, cy - r * .28, s * r * .55, b => b.box(.02, .03, .05, '#f0a0a0'));
      at(b, r * .72, cy + r * .48, 0, b => b.box(.06, .05, .25, HAIR));
      at(b, -r * .42, cy + r * .12, 0, b => b.sphere(r * 1.08, ROBED, 8, { cy: 0 }));            // hood
      at(b, r * .3, cy + r * .82, 0, b => { b.box(.16, .035, r * 2.05, ROBED); b.box(.162, .02, r * 2.07, GOLD, { y: -.01 }); }); // hood brim + gold edge
      for (const s of [-1, 1]) at(b, r * .05, cy - r * .1, s * r * 1.02, b => { b.box(.2, r * 1.5, .03, ROBED, { y: -r * .6 }); b.box(.2, r * 1.5, .012, GOLD, { y: -r * .6 }); }); // hood sides
      at(b, -r * 1.2, cy - r * .2, 0, b => { b.rotZ(.9); b.cyl(.07, 0, .2, ROBED, 5); });     // cowl point
      at(b, r * .99, cy + r * .62, 0, b => { b.rotZ(-Math.PI / 2); b.cyl(.035, .035, .015, '#ffe27a', 6, { em: .7 }); }); // circlet gem
      b.cyl(r * 1.01, r * 1.01, .025, GOLD, 10, { y: cy + r * .55, open: 1 });
    }),
    part('legL', [0, hip, -.08], b => leg(b, hip, .1, ROBED, '#6a4a2a', { bootH: .12, toe: GOLD })),
    part('legR', [0, hip, .08], b => leg(b, hip, .1, ROBED, '#6a4a2a', { bootH: .12, toe: GOLD })),
    part('armR', [0, shY, .22], b => {
      b.sphere(.07, ROBE, 7, { cy: -.02 });
      b.fbox(.08, .08, .13, .13, .27, ROBE, { y: -.27 });
      b.fbox(.135, .135, .13, .13, .03, GOLD, { y: -.3 });
      b.sphere(.05, SKIN, 6, { cy: -.31 });
      at(b, .02, -.32, 0, b => {
        b.cyl(.022, .026, .98, WOOD, 6, { y: -.3 });
        for (const y of [.06, .36]) b.cyl(.03, .03, .025, GOLD, 6, { y, open: 1 });
        at(b, 0, .74, 0, b => {
          b.cyl(.03, .045, .05, GOLD, 6, { y: -.04 });
          b.save().rotX(Math.PI / 2); b.cyl(.12, .12, .025, GOLD, 12, { y: -.012, open: 1 }); b.cyl(.1, .1, .027, '#fff0a0', 12, { y: -.013, open: 1 }); b.restore();
          for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; at(b, Math.cos(a) * .155, Math.sin(a) * .155, 0, b => { b.rotZ(a - Math.PI / 2); b.cyl(.018, 0, .06, GOLD, 4); }); }
          b.sphere(.065, GLOW, 8, { cy: 0, em: 1 });
          b.sphere(.03, '#ffffff', 5, { cy: .01, em: 1 });
        });
      });
    }),
    part('armL', [0, shY, -.22], b => {
      b.sphere(.07, ROBE, 7, { cy: -.02 });
      b.fbox(.08, .08, .13, .13, .27, ROBE, { y: -.27 });
      b.fbox(.135, .135, .13, .13, .03, GOLD, { y: -.3 });
      b.sphere(.05, SKIN, 6, { cy: -.31 });
      at(b, .05, -.34, 0, b => {   // little healing lantern
        b.cyl(.006, .006, .06, GOLD, 3, { y: -.06 });
        b.cyl(.05, .04, .02, GOLD, 6, { y: -.08 }); b.cyl(.045, .045, .07, GLOW, 6, { y: -.15, em: .9 }); b.cyl(.05, .05, .02, GOLD, 6, { y: -.17 });
        b.cyl(.04, 0, .04, GOLD, 6, { y: -.06 });
      });
    }),
  ], 1.0);
}

function rider() {   // Wall Jumper: blue-and-gold rider on a nimble mountain goat
  const FURG = '#ece4d2', FURS = '#c8bca4', PATCH = '#9a8468', HOOF = '#3a2a22', HORN = '#d8c8a0', PANTS = '#5b5f78';
  const RH = .72;   // rider hip height
  return rig([
    part('cape', [-.22, RH + .3, 0], b => capeShape(b, .34, .24, .34, BLUE, DBLUE, { flare: .14, trim: GOLD, clasp: GOLD })),
    part('body', [0, 0, 0], b => {
      // ---- goat ----
      at(b, 0, .52, 0, b => { b.sc(1.45, .9, 1); b.sphere(.2, FURG, 8, { cy: 0 }); });
      at(b, .2, .42, 0, b => b.fbox(.12, .16, .2, .24, .14, FURS));                       // chest fluff
      at(b, -.22, .53, 0, b => b.sphere(.16, FURG, 6, { cy: 0 }));                      // rump
      for (const [x, z] of [[-.12, .19], [.05, -.2], [-.25, -.15]]) at(b, x, .5, z, b => b.box(.12, .09, .02, PATCH));
      stick(b, [.2, .55, 0], [.42, .86, 0], .15, FURG, .13);                             // neck
      at(b, .5, .92, 0, b => {   // goat head
        b.sphere(.105, FURG, 6, { cy: 0, sy: .95 });
        at(b, .07, -.03, 0, b => { b.rotZ(-.55); b.cbox(.1, .14, .1, FURG, .03, { y: -.02 }); });
        at(b, .16, -.08, 0, b => b.box(.03, .04, .06, '#3a2a2a'));                       // nose
        for (const s of [-1, 1]) {
          at(b, .06, .02, s * .085, b => { b.box(.03, .035, .03, '#e0a030', { y: -.017 }); b.box(.032, .012, .02, '#201810', { y: -.006 }); }); // amber goat eyes
          at(b, -.03, .02, s * .1, b => { b.rotX(s * 1.25); b.fbox(.04, .03, .02, .02, .1, FURS); });        // ears
          at(b, -.02, .08, s * .05, b => {   // curled horns, gold tips
            b.rotX(s * .35).rotZ(.6); b.cyl(.038, .03, .1, HORN, 4);
            at(b, 0, .1, 0, b => { b.rotZ(1.2); b.cyl(.03, .02, .1, HORN, 4); at(b, 0, .1, 0, b => { b.rotZ(1.1); b.cyl(.02, 0, .07, GOLD, 4); }); });
          });
        }
        at(b, .12, -.15, 0, b => { b.rotX(Math.PI); b.cyl(.03, 0, .09, FURS, 4); });     // beard
        b.cyl(.108, .108, .025, BLUE, 6, { y: -.01, open: 1 });                          // bridle
        for (const s of [-1, 1]) at(b, .1, -.05, s * .06, b => b.box(.03, .03, .02, GOLD));
      });
      // saddle blanket + saddle
      b.box(.34, .03, .44, BLUE, { y: .66 });
      for (const s of [-1, 1]) at(b, -.02, .66, s * .215, b => { b.box(.32, .16, .02, BLUE, { y: -.16 }); b.box(.33, .025, .024, GOLD, { y: -.165 });
        at(b, 0, -.09, s * .012, b => { b.rotZ(Math.PI / 4); b.quad([-.04, -.04, 0], [.04, -.04, 0], [.04, .04, 0], [-.04, .04, 0], GOLD); }); });
      b.cbox(.2, .06, .24, LEATHER, .02, { y: .69 });
      at(b, .1, .7, 0, b => b.box(.05, .1, .06, DLEATHER));
      // ---- rider ----
      b.tr(-.05, 0, 0);
      b.cbox(.22, .1, .28, PANTS, .03, { y: RH - .02 });
      for (const s of [-1, 1]) {
        stick(b, [0, RH + .03, s * .1], [.13, RH - .1, s * .24], .1, PANTS);               // thigh
        stick(b, [.13, RH - .1, s * .24], [.08, RH - .3, s * .25], .09, BOOT);             // shin + boot
        at(b, .11, RH - .34, s * .25, b => { b.cbox(.14, .06, .08, BOOT, .02); b.box(.08, .02, .1, GOLD, { y: -.01 }); }); // boot + stirrup
        at(b, .12, RH - .12, s * .245, b => b.box(.05, .05, .05, GOLD));                   // knee cap
      }
      b.cbox(.24, .24, .3, BLUE, .05, { y: RH + .06 });
      at(b, .12, RH + .06, 0, b => { b.box(.02, .22, .12, LBLUE); b.box(.024, .025, .13, GOLD, { y: .2 }); });
      at(b, .135, RH + .17, 0, b => { b.rotX(Math.PI / 4); b.box(.012, .06, .06, GOLD); });
      belt(b, RH + .06, .26, .32, LEATHER, GOLD);
      b.box(.26, .035, .32, sh(BLUE, .8), { y: RH + .28 });
    }),
    headP(0, RH + .3, b => { b.tr(-.05, 0, 0);
      const cy = RH + .45, r = .16;
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: -.05, brow: '#7a4a22', mouth: '#a0523e' });
      at(b, r * .9, cy - r * .35, 0, b => b.fbox(.04, .2, .03, .14, .05, '#a06030'));
      b.sphere(r * 1.08, STEEL, 6, { cy: cy + .03, sy: .88 });
      b.cyl(r * 1.1, r * 1.1, .035, GOLD, 10, { y: cy + .02, open: 1 });
      at(b, r * 1.0, cy + .04, 0, b => b.box(.03, .1, .035, STEEL, { y: -.08 }));
      for (const s of [-1, 1]) at(b, -.02, cy + .1, s * .14, b => { b.rotX(s * .9).rotZ(.5); b.cyl(.025, 0, .1, GOLD, 4); }); // little goat horns
      at(b, -.03, cy + r * 1.0, 0, b => { b.rotZ(.7); b.fbox(.03, .05, .02, .03, .2, LBLUE, { y: 0 }); });   // plume
    }),
    part('legL', [.2, .44, 0], b => { for (const s of [-1, 1]) at(b, 0, 0, s * .1, b => {     // front legs
      b.box(.075, .36, .075, FURG, { y: -.36 });
      b.box(.085, .025, .085, GOLD, { y: -.33 }); b.cbox(.08, .08, .075, HOOF, .015, { y: -.44 }); }); }),
    part('legR', [-.24, .46, 0], b => { for (const s of [-1, 1]) at(b, 0, 0, s * .1, b => {    // hind legs
      b.fbox(.14, .1, .08, .08, .16, FURG, { y: -.18 }); stick(b, [0, -.15, 0], [-.04, -.38, 0], .07, FURG);
      b.box(.085, .025, .085, GOLD, { y: -.37 }); b.cbox(.08, .08, .075, HOOF, .015, { y: -.46 }); }); }),
    part('tail', [-.34, .6, 0], b => { b.rotZ(.9); b.cyl(.04, .015, .1, FURG, 5); b.sphere(.03, '#ffffff', 4, { cy: .1 }); }),
    part('armR', [-.07, RH + .26, .19], b => {
      shoulderPad(b, .075, STEEL, GOLD, 5);
      const hy = arm(b, .22, .08, BLUE, SKIN, { cuff: LEATHER });
      at(b, 0, hy, 0, b => {   // war hammer
        b.rotZ(-.7);
        b.cyl(.02, .02, .5, DWOOD, 5, { y: -.08 });
        b.cyl(.026, .026, .1, DLEATHER, 5, { y: -.04 });
        at(b, 0, .42, 0, b => { b.cbox(.18, .08, .09, STEEL, .015, { y: -.04 }); b.box(.06, .085, .095, GOLD, { y: -.0425 }); at(b, -.09, 0, 0, b => { b.rotZ(Math.PI / 2); b.cyl(.035, 0, .07, STEEL, 4); }); });
      });
    }),
    part('armL', [-.07, RH + .26, -.19], b => {
      shoulderPad(b, .075, STEEL, GOLD, 5);
      b.save().rotZ(.7); const hy = arm(b, .22, .08, BLUE, SKIN, { cuff: LEATHER }); b.restore();
      const hx = -Math.sin(.7) * hy, hyy = Math.cos(.7) * hy;   // hand position after the tilt
      stick(b, [hx, hyy, 0], [.68, -.06, .12], .015, DLEATHER);   // reins to the bridle
    }),
  ], 1.32);
}

function sapper() {
  const hip = .24, shY = .5, cy = .38, r = .19, ny = .22, BEARD = '#d0702a', CAP = '#2c4f99', LENS = '#9fe0f5';
  return rig([
    part('body', [0, hip, 0], b => {
      b.fbox(.3, .36, .28, .34, .12, '#6b5a48', { y: -.08 });
      b.cbox(.3, .26, .38, BLUE, .06, { y: -.02 });
      at(b, .14, -.12, 0, b => { b.box(.03, .36, .24, LEATHER, { y: 0 }); b.box(.032, .03, .245, GOLD, { y: .3 }); at(b, .02, .12, 0, b => b.box(.01, .08, .1, DLEATHER)); }); // leather apron + pocket
      for (const s of [-1, 1]) stick(b, [.16, .2, s * .1], [-.05, .27, s * .12], .03, LEATHER, .012);   // apron straps
      belt(b, .01, .32, .4, DLEATHER, GOLD);
      for (let i = 0; i < 3; i++) at(b, .04 - i * .06, .03, .2, b => { b.cyl(.022, .022, .12, '#c8322a', 5, { y: -.06 }); b.cyl(.023, .023, .015, GOLD, 5, { y: 0, open: 1 }); }); // charges on hip
      // backpack: rolled tarp + strapped shovel
      at(b, -.18, .0, 0, b => {
        b.cbox(.1, .24, .28, '#7a5a3a', .03); b.box(.11, .03, .29, GOLD, { y: .18 });
        at(b, -.02, .27, 0, b => { b.rotX(Math.PI / 2); b.cyl(.06, .06, .3, '#4a6a9a', 8, { y: -.15 }); for (const y of [-.1, .08]) b.cyl(.063, .063, .02, DLEATHER, 8, { y, open: 1 }); });
        at(b, -.06, -.05, 0, b => { b.rotX(.5); b.cyl(.018, .018, .5, WOOD, 5, { y: -.12 }); at(b, 0, .38, 0, b => { b.fbox(.03, .14, .02, .11, .14, STEEL, { y: 0 }); }); b.cyl(.03, .03, .06, GOLD, 5, { y: -.16 }); });
      });
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN, 10, { cy });
      face(b, cy, r, { skin: SKIN, ey: -.06, brow: '#a05020', browH: .1, nose: .18 });
      at(b, r * .86, cy - r * .02, r * .5, b => b.box(.02, .03, .04, '#8a6a4a'));            // soot smudge
      at(b, r * .5, cy - r * .35, 0, b => { b.fbox(.18, .3, .1, .22, .12, BEARD, { y: -.14 }); b.fbox(.08, .16, .0, .06, .1, BEARD, { y: -.24 }); }); // big beard
      at(b, r * .9, cy - r * .3, 0, b => b.box(.05, .05, .2, sh(BEARD, .85)));
      b.sphere(r * 1.07, CAP, 8, { cy: cy + .04, sy: .85 });                                 // padded cap
      for (const s of [-1, 1]) at(b, -.02, cy, s * r * .98, b => b.box(.12, .14, .03, CAP, { y: -.12 })); // ear flaps
      b.cyl(r * 1.09, r * 1.09, .03, GOLD, 10, { y: cy + .06, open: 1 });
      for (const s of [-1, 1]) at(b, r * .82, cy + .13, s * .07, b => { b.rotZ(-Math.PI / 2 + .5); b.cyl(.05, .05, .05, GOLD, 8); b.cyl(.038, .038, .052, LENS, 8, { em: .35 }); }); // brass goggles
      at(b, r * .78, cy + .15, 0, b => b.box(.03, .02, .05, DGOLD));
      at(b, 0, cy + r * .9, 0, b => b.sphere(.04, GOLD, 5, { cy: 0 }));
    }),
    part('legL', [0, hip, -.09], b => leg(b, hip, .11, '#6b5a48', BOOT, { knee: GOLD, toe: STEEL, cuff: LEATHER })),
    part('legR', [0, hip, .09], b => leg(b, hip, .11, '#6b5a48', BOOT, { knee: GOLD, toe: STEEL, cuff: LEATHER })),
    part('armR', [0, shY, .22], b => {
      shoulderPad(b, .085, BLUE, GOLD);
      const hy = arm(b, .24, .095, BLUE, SKIN, { cuff: LEATHER, studs: GOLD, handK: 1.1 });
      at(b, 0, hy, 0, b => {   // pickaxe
        b.rotZ(-.55);
        b.cyl(.022, .024, .55, WOOD, 5, { y: -.1 });
        b.cyl(.03, .03, .05, GOLD, 5, { y: .36 });
        at(b, 0, .43, 0, b => { b.rotX(Math.PI / 2); b.cyl(.035, .035, .08, IRON, 6, { y: -.04 }); for (const s of [-1, 1]) at(b, 0, s * .04, 0, b => { if (s < 0) b.rotX(Math.PI); b.rotZ(-.25); b.cyl(.032, 0, .2, STEEL, 4); }); });
      });
    }),
    part('armL', [0, shY, -.22], b => {
      shoulderPad(b, .085, BLUE, GOLD);
      const hy = arm(b, .24, .095, BLUE, SKIN, { cuff: LEATHER, handK: 1.1 });
      at(b, .05, hy, 0, b => {   // bundled charge with a lit fuse
        b.rotZ(-.3);
        for (const [x, z] of [[0, -.03], [0, .03], [.04, 0]]) at(b, x, 0, z, b => b.cyl(.028, .028, .16, '#c8322a', 6, { y: -.04 }));
        for (const y of [0, .07]) b.cyl(.065, .065, .02, GOLD, 8, { y, open: 1 });
        at(b, .02, .12, 0, b => { b.rotZ(.4); b.cyl(.006, .006, .06, '#3a3030', 3); b.sphere(.022, '#ffcf4a', 5, { cy: .065, em: 1 }); });
      });
    }),
  ], .86);
}

/* ======================= RAIDERS (rough reds + browns) ======================= */
function shaman() {
  const hip = .28, shY = .5, ROBE = '#7a3a24', ROBED = '#5a2818', FURD = '#6a5038', MAGIC = '#b48cff', PAINTR = '#d42a22';
  const cy = .38, r = .18, ny = .22, nx = .05;
  return rig([
    part('cape', [-.14, hip + .26, 0], b => capeShape(b, .5, .36, .5, FURD, '#4a3424', { flare: .12, tatters: 7 })),
    part('body', [0, hip, 0], b => {
      b.fbox(.4, .44, .26, .34, .3, ROBE, { y: -.27 });
      for (let i = 0; i < 6; i++) { const z = -.2 + i * .08; at(b, .2, -.27, z, b => b.tri([0, .001, -.04], [.01, -.07 - (i % 2) * .04, 0], [0, .001, .04], sh(ROBE, .8))); } // ragged hem
      at(b, .19, -.26, 0, b => { b.rotZ(.15); b.box(.02, .26, .1, PAINTR); for (const y of [.06, .14]) b.box(.024, .02, .1, BONE, { y }); }); // painted apron
      b.save().rotZ(.25); b.cbox(.26, .24, .32, ROBE, .05, { y: 0 }); b.restore();          // hunched torso
      belt(b, .0, .3, .36, DLEATHER, BONE);
      for (let i = 0; i < 2; i++) at(b, .04 - i * .1, -.02, .19, b => { b.cyl(.012, .012, .05, ROPE, 3, { y: -.05 }); b.sphere(.04, i ? '#7ad0a0' : '#c8a070', 5, { cy: -.08 }); }); // gourds
      at(b, .02, .0, -.19, b => { b.sphere(.05, BONE, 6, { cy: -.06 }); eyesGlow(b, .04, -.055, .018, '#3a2a22', .015); }); // small skull charm
      // bone necklace
      for (let i = 0; i < 7; i++) { const a = -1.1 + i * 2.2 / 6; at(b, Math.cos(a) * .17 + .02, .24 - Math.cos(a * 1.4) * .04, Math.sin(a) * .17, b => { b.rotY(-a); b.rotZ(Math.PI); b.cyl(.016, 0, .06, i % 2 ? BONE : '#e8c050', 4); }); }
      b.cyl(.2, .15, .09, FURD, 8, { y: .23 });                                               // fur mantle
      for (let i = 0; i < 6; i++) { const a = Math.PI * .5 + i * Math.PI / 5; at(b, Math.cos(a) * .18, .27, Math.sin(a) * .19, b => { b.rotY(-a).rotZ(1.1); b.cyl(.04, 0, .1, sh(FURD, i % 2 ? 1.12 : .9), 4); }); }
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN_T, 10, { cy });
      at(b, r * .3, cy + .01, 0, b => { b.sc(1, 1.12, 1); b.sphere(r * .98, BONE, 8, { cy: 0 }); });  // skull mask
      eyesGlow(b, r * 1.25, cy + .03, .06, MAGIC, .06);
      for (const s of [-1, 1]) at(b, r * 1.22, cy + .03, s * .06, b => b.box(.012, .07, .08, '#2a1a1a', { y: -.035 }));
      at(b, r * 1.27, cy - .02, 0, b => b.cyl(.025, 0, .05, '#2a1a1a', 3));
      for (let i = 0; i < 4; i++) at(b, r * 1.2, cy - .1, -.045 + i * .03, b => b.box(.02, .035, .018, '#f8f0dc'));  // teeth
      for (const s of [-1, 1]) at(b, r * 1.2, cy + .05, s * .1, b => b.box(.016, .1, .02, PAINTR, { y: -.04 }));    // blood streaks
      at(b, -r * .3, cy + r * .1, 0, b => b.sphere(r * 1.02, '#3a2418', 7, { cy: 0 }));               // matted hair
      for (const z of [-.08, 0, .08]) at(b, -r * .9, cy - r * .2, z, b => { b.rotZ(-.25); b.fbox(.05, .05, .02, .02, .2, '#3a2418', { y: -.2 }); b.sphere(.025, BONE, 4, { cy: -.2 }); }); // braids with bone beads
      b.cyl(r * 1.05, r * 1.02, .05, '#7a5a3a', 10, { y: cy + r * .55 });                    // headband
      for (const s of [-1, 1]) at(b, 0, cy + .1, s * .16, b => { b.rotX(s * 1.0); b.cyl(.04, .03, .1, '#d8c8a0', 5); at(b, 0, .1, 0, b => { b.rotX(-s * .9); b.cyl(.03, 0, .12, '#d8c8a0', 5); }); }); // horns
      for (const [z, a, c] of [[-.07, -.5, PAINTR], [0, 0, '#2a2220'], [.07, .5, PAINTR], [-.03, -.2, '#e8e0cc'], [.04, .25, '#e8e0cc']]) at(b, -.08, cy + r * .8, z, b => { b.rotX(a).rotZ(.35); b.fbox(.012, .06, .012, .03, .26, c); }); // feathers
    }, nx),
    part('legL', [0, hip, -.08], b => leg(b, hip, .1, '#5a3a24', '#4a3020', { wrap: ROPE, bootH: .1 })),
    part('legR', [0, hip, .08], b => leg(b, hip, .1, '#5a3a24', '#4a3020', { wrap: ROPE, bootH: .1 })),
    part('armR', [.04, shY, .21], b => {
      const hy = arm(b, .24, .085, ROBE, SKIN_T, { cuff: FURD, band: BONE });
      at(b, .02, hy, 0, b => {   // crooked staff, skull, floating crystal
        stick(b, [0, -.3, 0], [.02, .1, 0], .045, DWOOD); stick(b, [.02, .1, 0], [-.03, .45, 0], .042, DWOOD); stick(b, [-.03, .45, 0], [.04, .66, 0], .038, DWOOD);
        at(b, .04, .66, 0, b => {
          b.sphere(.07, BONE, 7, { cy: .03 }); eyesGlow(b, .06, .04, .025, MAGIC, .025); b.box(.05, .03, .07, BONE, { y: -.04 });
          b.cyl(.05, 0, .1, MAGIC, 5, { y: .14, em: .9 }); b.save().rotX(Math.PI); b.cyl(.05, 0, .08, sh(MAGIC, .8), 5, { y: -.14, em: .9 }); b.restore();
          for (const s of [-1, 1]) at(b, -.02, -.02, s * .06, b => { b.cyl(.004, .004, .1, ROPE, 3, { y: -.1 }); b.fbox(.01, .03, .01, .015, .09, s > 0 ? PAINTR : '#2a2220', { y: -.19 }); });
        });
      });
    }),
    part('armL', [.04, shY, -.21], b => {
      b.rotZ(.7); const hy = arm(b, .24, .085, ROBE, SKIN_T, { cuff: FURD, band: BONE });
      at(b, .02, hy - .1, 0, b => { b.sphere(.06, MAGIC, 7, { cy: 0, em: 1 }); b.sphere(.09, sh(MAGIC, 1.1), 6, { cy: 0, em: .5 }); });
    }),
  ], 1.0);
}

function thief() {
  const hip = .26, shY = .49, DARK = '#4a3426', TUN = '#6a4a32', BAND = '#c8322a', MASK = '#221a18', SACK = '#b08a5a';
  const cy = .41, r = .17, ny = .23;
  return rig([
    part('body', [0, hip, 0], b => {
      b.fbox(.26, .3, .22, .28, .14, TUN, { y: -.08 });
      b.cbox(.22, .22, .28, DARK, .04, { y: .02 });
      at(b, .11, .04, .04, b => b.box(.02, .07, .06, '#7d5a40'));                            // patch
      stick(b, [.12, .22, .11], [.12, .0, -.12], .035, DLEATHER, .02);                        // sash
      belt(b, .0, .25, .31, DLEATHER, '#b0803a');
      for (const [z, c] of [[.16, '#9a6a3c'], [-.15, '#7a5a3a']]) pouch(b, .04, .01, z, c, { btn: '#e8c050', w: .06, h: .06 });
      at(b, .02, .0, .17, b => b.sphere(.016, GOLD, 4, { cy: -.075, em: .3 }));                // coin poking out
      at(b, -.08, .0, -.15, b => { b.rotX(-.35); b.box(.035, .13, .025, DLEATHER, { y: -.13 }); b.box(.045, .02, .06, IRON); });   // dagger sheath
      // loot sack on the back
      at(b, -.2, .12, 0, b => {
        b.sphere(.17, SACK, 8, { cy: 0, sy: 1.05 });
        for (const [x, z] of [[-.08, .09], [.06, -.11], [-.1, -.05]]) at(b, x, .02, z, b => b.box(.04, .05, .04, sh(SACK, .82)));   // patches
        at(b, .02, .16, 0, b => { b.cyl(.05, .04, .05, sh(SACK, .9), 6); b.cyl(.055, .055, .025, ROPE, 6, { y: .02, open: 1 });
          for (const [x, z] of [[0, 0], [.03, .03], [-.03, .02], [.02, -.03]]) at(b, x, .06, z, b => b.cyl(.025, .025, .01, GOLD, 6, { em: .35 })); });
        at(b, .0, .2, .02, b => { b.rotZ(.5); b.cyl(.022, .022, .01, '#ffe27a', 6, { y: .04, em: .5 }); });
      });
      stick(b, [.12, .25, -.11], [-.12, .24, .06], .03, ROPE);                               // sack rope
    }),
    headP(hip, ny, b => {
      b.sphere(r, SKIN_T, 10, { cy });
      face(b, cy, r, { angry: 1, skin: SKIN_T, ey: .08, eh: .22, nose: .2, mouth: '#5a2a1a' });
      at(b, r * .865, cy + r * .1, 0, b => { b.box(.018, .055, r * 1.5, MASK, { y: -.012 }); for (const s of [-1, 1]) at(b, -.02, 0, s * r * .78, b => { b.rotY(s * .9); b.box(.03, .05, .09, MASK, { y: -.01 }); }); }); // domino eye mask
      at(b, r * .72, cy - r * .55, 0, b => b.box(.04, .06, .18, '#5a4030'));                    // stubble chin
      b.sphere(r * 1.06, DARK, 8, { cy: cy + .05, sy: .78 });                                 // tight cap
      b.cyl(r * 1.08, r * 1.08, .04, BAND, 10, { y: cy + .06, open: 1 });                     // red bandana band
      at(b, -r * 1.0, cy + .08, 0, b => { b.sphere(.04, BAND, 5, { cy: 0 }); for (const s of [-1, 1]) at(b, 0, 0, s * .03, b => { b.rotZ(2.6 + s * .2).rotX(s * .35); b.fbox(.02, .06, .01, .035, .17, sh(BAND, .9)); }); }); // knot + tails
      for (const s of [-1, 1]) at(b, 0, cy, s * r * .95, b => b.sphere(r * .2, SKIN_T, 5, { cy: 0, sy: 1.3 }));
      at(b, 0, cy - .02, -r * 1.12, b => b.cyl(.02, .02, .01, GOLD, 6, { em: .3 }));          // earring
    }),
    part('legL', [0, hip, -.07], b => leg(b, hip, .09, '#3a2a22', DLEATHER, { wrap: '#8a6a4a', toe: DLEATHER })),
    part('legR', [0, hip, .07], b => leg(b, hip, .09, '#3a2a22', DLEATHER, { wrap: '#8a6a4a', toe: DLEATHER })),
    part('armR', [0, shY, .18], b => {
      const hy = arm(b, .22, .08, DARK, SKIN_T, { cuff: BAND });
      at(b, .01, hy, 0, b => {   // curved dagger
        b.rotZ(-1.0);
        b.cyl(.016, .018, .08, DLEATHER, 5, { y: -.04 });
        b.box(.03, .02, .1, '#b0803a', { y: .04 });
        b.save(); b.tr(0, .06, 0); for (let i = 0; i < 3; i++) { b.box(.035 - i * .008, .07, .012, i ? STEEL : '#e8edf2', { y: 0 }); b.tr(.01, .065, 0).rotZ(.25); } b.restore();
      });
    }),
    part('armL', [0, shY, -.18], b => {
      const hy = arm(b, .22, .08, DARK, SKIN_T, { cuff: BAND });
      at(b, .04, hy, 0, b => { b.cyl(.03, .03, .01, GOLD, 8, { y: -.005, em: .4 }); });   // a stolen coin
    }),
  ], .82, .94);
}

function bearer() {
  const hip = .32, shY = .66, AR = '#6e6258', DK = '#3a3030', RUSTR = '#8a3a2a', WOODA = '#8a5a32', WOODB = '#6e4424', BEARD = '#7a4a2a';
  const cy = .5, r = .2, ny = .28;
  return rig([
    part('cape', [-.21, hip + .36, 0], b => capeShape(b, .5, .44, .56, '#6a2418', '#4a1810', { flare: .1, tatters: 6, trim: '#9a7a3a' })),
    part('body', [0, hip, 0], b => {
      b.fbox(.4, .52, .34, .46, .2, DK, { y: -.14 });
      for (const z of [-.16, 0, .16]) at(b, .19, -.18, z, b => { b.box(.04, .2, .14, z ? AR : RUSTR); for (const y of [.03, .15]) b.box(.044, .015, .02, '#b0a89a', { y }); });   // tassets
      b.cbox(.38, .34, .54, RUSTR, .07, { y: .02 });
      at(b, .17, .06, 0, b => { b.cbox(.06, .26, .4, AR, .03); for (const z of [-.15, -.05, .05, .15]) at(b, .03, .22, z, b => b.sphere(.015, '#c8c0b0', 4, { cy: 0 })); }); // breastplate
      belt(b, .02, .4, .56, DLEATHER, '#9a7a3a');
      at(b, .2, .03, 0, b => { b.sphere(.05, BONE, 6, { cy: 0 }); eyesGlow(b, .04, .005, .018, '#3a2a22', .016); });
      pouch(b, .0, .02, .28, LEATHER, { btn: BONE });
      b.cyl(.27, .22, .08, FUR, 8, { y: .34 });                                               // fur collar
    }),
    headP(hip, ny, b => {
      at(b, r * .5, cy - r * .5, 0, b => { b.fbox(.16, .3, .1, .2, .14, BEARD, { y: -.2 }); for (const s of [-1, 1]) at(b, .04, -.2, s * .06, b => { b.rotX(Math.PI); b.cyl(.03, .015, .14, BEARD, 5); b.cyl(.033, .033, .02, '#9a7a3a', 5, { y: .1, open: 1 }); }); }); // braided beard
      b.cyl(r * 1.08, r * 1.02, .3, AR, 10, { y: cy - .12 });                               // bucket helm
      b.sphere(r * 1.02, AR, 10, { cy: cy + .17, sy: .55 });
      b.cyl(r * 1.1, r * 1.1, .04, DK, 10, { y: cy - .1, open: 1 });
      b.cyl(r * 1.1, r * 1.1, .03, '#9a7a3a', 10, { y: cy + .14, open: 1 });
      at(b, r * 1.03, cy + .02, 0, b => { b.box(.03, .04, .26, '#141010'); b.box(.03, .13, .04, '#141010', { y: -.1 }); }); // T-visor
      eyesGlow(b, r * 1.05, cy + .03, .07, '#ff5a2a', .04);
      for (const s of [-1, 1]) at(b, 0, cy + .1, s * r * 1.02, b => { b.rotX(s * 1.2); b.cyl(.045, .03, .1, BONE, 5); at(b, 0, .1, 0, b => { b.rotX(-s * .8); b.cyl(.03, 0, .1, BONE, 5); }); });
      at(b, 0, cy + .25, 0, b => b.cyl(.03, 0, .1, '#b0a89a', 5));
    }),
    part('legL', [0, hip, -.12], b => leg(b, hip, .14, DK, '#2e2626', { cuff: RUSTR, knee: AR, bootH: .15 })),
    part('legR', [0, hip, .12], b => leg(b, hip, .14, DK, '#2e2626', { cuff: RUSTR, knee: AR, bootH: .15 })),
    part('armR', [0, shY, .3], b => {
      shoulderPad(b, .12, AR, '#9a7a3a');
      spikes(b, [[0, .07, .04, .5, 0], [-.05, .05, .03, .4, .5]], '#c8c0b0', .022, .09);
      const hy = arm(b, .3, .12, RUSTR, SKIN_T, { cuff: DK, studs: '#b0a89a', handK: 1.1 });
      at(b, 0, hy, 0, b => {   // spiked club
        b.rotZ(-.5);
        b.cyl(.025, .03, .3, DWOOD, 6, { y: -.06 });
        b.cyl(.06, .08, .22, WOODB, 7, { y: .24 });
        b.cyl(.083, .083, .03, IRON, 7, { y: .3, open: 1 });
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; at(b, Math.cos(a) * .07, .36 + (i % 2) * .05, Math.sin(a) * .07, b => { b.rotY(-a).rotZ(-Math.PI / 2); b.cyl(.016, 0, .06, '#c8c0b0', 4); }); }
      });
    }),
    part('armL', [0, shY, -.3], b => {
      shoulderPad(b, .12, AR, '#9a7a3a');
      b.save().rotZ(.95); arm(b, .28, .12, RUSTR, SKIN_T, { cuff: DK, handK: 1.1 }); b.restore();
      // big tower shield held in front of the body (local frame of the shoulder)
      at(b, .34, -.3, .3, b => {
        const W = .58, Hh = .74, T2 = .05;
        for (let i = 0; i < 4; i++) at(b, 0, 0, -W / 2 + W / 8 + i * W / 4, b => b.box(T2, Hh, W / 4 - .004, i % 2 ? WOODA : WOODB, { y: -Hh / 2 }));
        for (const y of [-Hh / 2, Hh / 2 - .04]) b.box(T2 + .02, .045, W + .02, IRON, { y });
        for (const s of [-1, 1]) at(b, 0, 0, s * (W / 2 + .005), b => b.box(T2 + .02, Hh + .02, .03, IRON, { y: -Hh / 2 - .01 }));
        for (const y of [-.18, .14]) b.box(T2 + .012, .03, W, sh(IRON, 1.15), { y });
        at(b, T2 / 2 + .004, 0, 0, b => {   // red painted fanged-skull emblem
          b.quad([0, .2, -.15], [0, .2, .15], [0, -.08, .12], [0, -.08, -.12], RPAINT);
          b.quad([0, -.08, -.12], [0, -.08, .12], [0, -.2, .06], [0, -.2, -.06], RPAINT);
          for (const s of [-1, 1]) at(b, .002, .07, s * .065, b => b.quad([0, .04, -.035], [0, .04, .035], [0, -.03, .03], [0, -.03, -.03], '#1a1210'));
          for (const z of [-.05, 0, .05]) at(b, .002, -.1, z, b => b.tri([0, .02, -.015], [0, .02, .015], [0, -.05, 0], BONE));
        });
        at(b, T2 / 2, -.25, 0, b => { b.rotZ(-Math.PI / 2); b.cyl(.06, .05, .05, IRON, 7); b.cyl(.03, 0, .08, '#c8c0b0', 5, { y: .05 }); }); // boss spike
        for (const [y, z] of [[.3, -.23], [.3, .23], [-.33, -.23], [-.33, .23]]) at(b, T2 / 2 + .008, y, z, b => b.sphere(.018, '#c8c0b0', 4, { cy: 0 }));
      });
    }),
  ], 1.12);
}

const KINDS = { healer, rider, sapper, shaman, thief, bearer };
const prev = HU.make, prevClear = HU.clear;
HU.kinds = (HU.kinds || []).concat(Object.keys(KINDS));
HU.make = kind => {
  if (!KINDS[kind]) return prev ? prev(kind) : null;
  return cache[kind] || (cache[kind] = KINDS[kind]());
};
HU.clear = () => { if (prevClear) prevClear(); for (const k in cache) { for (const p of cache[k].parts) G3.free(p.mesh); delete cache[k]; } };
HU.tris = kind => { const r = HU.make(kind); return r ? r.parts.reduce((a, p) => a + p.mesh.n / 3, 0) : 0; };
})();
