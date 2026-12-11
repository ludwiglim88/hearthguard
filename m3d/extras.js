/* Hearthguard — extras: traps, obstacles, reward chest, coin pile (G3 builder).
   Origin = footprint centre at ground (y=0) unless noted. */
window.HB3D = window.HB3D || {};
(function () {
const HB = window.HB3D, PI = Math.PI;
/* ---------- helpers (same conventions as defense.js / village.js) ---------- */
let S = 1; const R = () => { S = (S * 16807) % 2147483647; return (S - 1) / 2147483646; };
const seed = s => { S = (s | 0) || 1; };
function sh(c, k) { const n = parseInt(c.slice(1), 16), f = x => Math.max(0, Math.min(255, Math.round(x * k))); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(q => q.toString(16).padStart(2, '0')).join(''); }
const vr = (c, a) => sh(c, 1 + (R() * 2 - 1) * (a == null ? .06 : a));
const rnd = (a, b) => a + (b - a) * R();
const at = (b, x, y, z, fn) => { b.save().tr(x, y, z); fn(); b.restore(); };
const P = { stone: '#a9a59b', stone2: '#8f8b82', dark: '#6f6b64', wood: '#a8743f', dwood: '#7a4f2a', lwood: '#c08a52', iron: '#4a4f5a', iron2: '#5d6370',
  gold: '#f2c230', dgold: '#c9971e', violet: '#b78af7', mana: '#d23fd6', cloth: '#c8322a', dirt: '#b08a55', ddirt: '#8f6c3f', leaf: '#4f8f3a',
  grass: '#7cc84a', grass2: '#6ab83c', bomb: '#3b3f47', ember: '#ff9a2e', cream: '#f3e6c8', ruby: '#e0344a', moss: '#7ab84a' };
/* segment in XY plane from p to q at depth z */
function seg(b, p, q, z, th, col, em) { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); b.save().tr((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z).rotZ(Math.atan2(-dx, dy)); b.box(th, L, th, col, { y: -L / 2, em }); b.restore(); }
/* segment in 3D (square cross-section) */
function seg3(b, p, q, th, col, em) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d);
  b.save().tr(p[0], p[1], p[2]).rotY(-Math.atan2(d[2], d[0])).rotZ(-Math.acos(Math.max(-1, Math.min(1, d[1] / L))));
  b.box(th, L, th, col, { em }); b.restore();
}
/* irregular flat patch (dirt / shadowed ground) lying on y */
function patch(b, r, y, h, col, n, wob, top) {
  const pts = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, k = 1 + (R() - .5) * (wob || .25); pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); }
  const tc = top || col;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % n];
    b.tri([0, y + h, 0], [x1 * .82, y + h, z1 * .82], [x0 * .82, y + h, z0 * .82], tc);
    b.quad([x0, y, z0], [x1, y, z1], [x1 * .82, y + h, z1 * .82], [x0 * .82, y + h, z0 * .82], col);
  }
}
/* chunky rock: two stacked tapered boxes (matches env.js rocks) */
function rock(b, x, z, s, ry, col, mossy, y) {
  at(b, x, y || 0, z, () => {
    b.rotY(ry);
    b.fbox(s * 1.1, s * .9, s * .66, s * .54, s * .55, col, { y: -.03, top: mossy ? P.moss : sh(col, 1.1), ox: s * .08, sides: [sh(col, .95), col, sh(col, 1.04), sh(col, .92)] });
    b.fbox(s * .66, s * .54, s * .28, s * .22, s * .2, mossy ? '#86c450' : sh(col, 1.12), { y: s * .52 - .03, ox: s * .06 });
  });
}
function grassTuft(b, x, z, s, col) { at(b, x, 0, z, () => { b.rotY(R() * 3); for (const [dx, dz, k] of [[0, 0, 1], [.05, .03, .7], [-.04, .04, .75]]) at(b, dx * s, 0, dz * s, () => b.cyl(.05 * s, 0, .17 * s * k, col || P.grass2, 4)); }); }
function rivet(b, x, y, z, col, s) { at(b, x, y, z, () => b.box(s || .035, s || .035, s || .035, col)); }
/* half cylinder along X (rounded chest lid), radius r, length L, from angle 0..PI in YZ plane, base at y=0 */
function halfCyl(b, r, L, col, seg, endCol, em) {
  const pts = []; for (let i = 0; i <= seg; i++) { const a = i / seg * PI; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const X = L / 2;
  for (let i = 0; i < seg; i++) {
    const [z0, y0] = pts[i], [z1, y1] = pts[i + 1];
    b.quad([-X, y0, z0], [X, y0, z0], [X, y1, z1], [-X, y1, z1], col, em);
    b.tri([X, 0, 0], [X, y0, z0], [X, y1, z1], endCol || col, em); b.tri([-X, 0, 0], [-X, y1, z1], [-X, y0, z0], endCol || col, em);
  }
}
/* coin: flat gold disc */
function coin(b, x, y, z, rx, rz, col) { at(b, x, y, z, () => { b.rotX(rx || 0).rotZ(rz || 0); b.cyl(.065, .065, .022, col || vr(P.gold, .05), 8, { y: -.011, top: sh(col || P.gold, 1.08) }); }); }
function gem(b, x, y, z, s, col, em) { at(b, x, y, z, () => { b.fbox(s, s, s * .55, s * .55, s * .45, col, { em, top: sh(col, 1.25) }); b.save().sc(1, -1, 1); b.fbox(s, s, 0, 0, s * .6, sh(col, .8), { em }); b.restore(); }); }

/* =================== BOMB TRAP (1×1) =================== */
HB.bombtrap = lv0 => {
  const lv = Math.max(1, Math.min(3, Math.round(+lv0) || 1)); seed(611 + lv);
  const r = [0, .19, .22, .25][lv], band = lv >= 3 ? P.gold : lv >= 2 ? P.iron2 : null;
  const base = G3.build(b => {
    /* dirt patch with darker crater */
    patch(b, .39, 0, .03, sh(P.dirt, .92), 11, .14, P.dirt);
    patch(b, r + .07, .03, .012, P.ddirt, 9, .15, sh(P.ddirt, .9));
    /* loose clods around the rim */
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + R() * .4, d = Math.min(r + .1, .3) + R() * .05; at(b, Math.cos(a) * d, .02, Math.sin(a) * d, () => { b.rotY(R() * 3); b.cbox(.08 + R() * .05, .05 + R() * .03, .07 + R() * .04, vr(P.dirt, .1), .02); }); }
    /* the bomb dome peeking out of the soil */
    const cy = .09 - r * .5;
    b.sphere(r, P.bomb, 10, { cy, sy: .9 });
    if (band) { b.cyl(r * 1.02, r * .98, .035, band, 12, { y: cy + r * .25, open: 1 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .3; rivet(b, Math.cos(a) * r * .98, cy + r * .27, Math.sin(a) * r * .98, lv >= 3 ? sh(P.gold, 1.1) : P.iron, .03); } }
    if (lv >= 3) b.cyl(r * .86, r * .78, .03, P.gold, 12, { y: cy + r * .58, open: 1 });
    /* highlight */
    at(b, -r * .35, cy + r * .72, r * .35, () => b.sphere(r * .2, '#6b7280', 5, { cy: 0, sy: .6 }));
    /* cap + fuse + ember */
    const ty = cy + r * .93;
    b.cyl(.055, .06, .05, lv >= 2 ? P.iron2 : P.dwood, 8, { y: ty - .01, top: sh(P.iron2, 1.1) });
    if (lv >= 3) b.cyl(.065, .065, .02, P.gold, 8, { y: ty + .015, open: 1 });
    const f = [[0, ty + .03], [.025, ty + .075], [.07, ty + .095], [.105, ty + .08]];
    for (let i = 0; i < f.length - 1; i++) seg(b, f[i], f[i + 1], 0, .022, '#d9b878');
    at(b, .11, ty + .08, 0, () => { b.sphere(.05, P.ember, 6, { cy: 0, em: 1 }); b.sphere(.028, '#fff0b0', 5, { cy: .025, em: 1 }); for (const [dx, dy] of [[.05, .025], [-.035, .02], [.015, .045]]) at(b, dx, dy, 0, () => b.box(.018, .018, .018, '#ffc23a', { em: 1 })); });
    /* pressure plate: round wooden lid pushed aside, leaning on the crater rim */
    at(b, .08, .03, -r - .03, () => {
      b.rotY(PI / 2 + .35).rotZ(.6);
      const lr2 = r * .85;
      b.cyl(lr2, lr2, .035, P.lwood, 10, { top: P.lwood, rot: .3 });
      for (const k of [-1, 0, 1]) at(b, 0, .035, k * lr2 * .52, () => b.box(lr2 * (k ? 1.6 : 1.95), .006, .012, P.dwood));
      b.cyl(lr2 + .012, lr2 + .012, .04, lv >= 3 ? P.gold : lv >= 2 ? P.iron : P.dwood, 10, { open: 1, rot: .3 });
      at(b, 0, .035, 0, () => b.cyl(.04, .04, .025, lv >= 3 ? P.gold : P.iron2, 6));
    });
    /* scattered leaves as camouflage */
    for (let i = 0; i < 7 + lv * 2; i++) { const a = R() * PI * 2, d = .12 + R() * .26; at(b, Math.cos(a) * d, .035 + R() * .01, Math.sin(a) * d, () => { b.rotY(R() * PI).rotX((R() - .5) * .3); b.fbox(.09, .05, 0, .0, .012, [P.leaf, '#7a9a3a', '#b8823a', '#9a6a2a'][i % 4]); b.save().sc(-1, 1, 1); b.fbox(.09, .05, 0, 0, .012, [P.leaf, '#7a9a3a', '#b8823a', '#9a6a2a'][i % 4]); b.restore(); }); }
    if (lv >= 2) { /* tripwire: two stakes with a taut cord across the front */
      for (const [x, z] of [[.36, -.12], [-.1, .38]]) at(b, x, 0, z, () => { b.cyl(.025, .02, .18, P.dwood, 5); b.cyl(.02, 0, .05, P.lwood, 5, { y: .18 }); });
      seg3(b, [.36, .12, -.12], [-.1, .12, .38], .012, '#e8dcc0');
      at(b, .13, .12, .13, () => b.box(.03, .05, .03, lv >= 3 ? P.gold : P.cloth));
    }
    if (lv >= 3) { /* spiked shell: studs around the dome */
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .2; at(b, Math.cos(a) * r * .9, cy + r * .42, Math.sin(a) * r * .9, () => { b.rotY(-a).rotZ(-.9); b.cyl(.025, 0, .08, '#8a909c', 4); }); }
      /* spare powder keg, half dug in */
      at(b, -.3, -.02, -.24, () => { b.rotZ(.5); b.cyl(.08, .09, .16, P.wood, 7, { top: P.lwood }); b.cyl(.095, .095, .02, P.gold, 7, { y: .04, open: 1 }); b.cyl(.095, .095, .02, P.gold, 7, { y: .12, open: 1 }); });
    }
    /* tufts so it reads hidden in grass */
    grassTuft(b, .3, .26, 1); grassTuft(b, -.3, .2, .9); grassTuft(b, .22, -.32, .8);
    if (lv >= 2) grassTuft(b, -.33, -.22, .85, P.grass);
  });
  return { base };
};

/* =================== SPRING TRAP (1×1) =================== */
HB.springtrap = lv0 => {
  const lv = Math.max(1, Math.min(3, Math.round(+lv0) || 1)); seed(711 + lv);
  const fw = .74, plateY = .2, frameC = lv >= 3 ? P.stone : P.dwood, metal = lv >= 3 ? P.gold : P.iron2;
  const base = G3.build(b => {
    patch(b, .42, 0, .02, sh(P.dirt, .9), 12, .08, P.dirt);
    /* sunken frame: four beams (or stone kerbs) around a dark pit */
    b.box(fw - .12, .03, fw - .12, '#3a2c22', { y: 0 });
    for (let e = 0; e < 4; e++) at(b, 0, 0, 0, () => {
      b.rotY(e * PI / 2);
      if (lv >= 3) { for (let i = 0; i < 3; i++) at(b, -fw / 3 + i * fw / 3 + .02, 0, fw / 2 - .05, () => b.cbox(fw / 3 - .02, .1, .11, vr(P.stone, .07), .025)); }
      else at(b, 0, 0, fw / 2 - .05, () => { b.cbox(fw, .1, .1, vr(e % 2 ? P.dwood : P.wood, .06), .02); b.box(fw - .2, .012, .102, sh(P.dwood, .85), { y: .05 }); });
    });
    /* corner brackets */
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) at(b, x * (fw / 2 - .05), 0, z * (fw / 2 - .05), () => {
      b.cbox(.14, .12, .14, lv >= 2 ? P.iron : P.dwood, .03, { top: lv >= 2 ? P.iron2 : P.wood });
      rivet(b, 0, .12, 0, lv >= 3 ? P.gold : lv >= 2 ? '#8a909c' : P.lwood, .04);
    });
    /* coiled spring (helix of short segments) */
    const turns = 3 + (lv >= 2 ? 1 : 0), n = turns * 10, y0 = .03, y1 = plateY - .03, rr = .17;
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const a = i / 10 * PI * 2, p = [Math.cos(a) * rr, y0 + (y1 - y0) * i / n, Math.sin(a) * rr];
      if (prev) seg3(b, prev, p, .035, i % 2 ? P.iron2 : '#6d7482');
      prev = p;
    }
    b.cyl(.2, .2, .03, P.iron, 10, { y: .02 });
    if (lv >= 2) { /* hinge arm at back */ at(b, -fw / 2 + .1, .09, 0, () => { b.rotX(PI / 2); b.cyl(.035, .035, .4, P.iron, 6, { y: -.2 }); });
      /* chain links from the frame to the hinge */
      for (const z of [-.22, .22]) for (let i = 0; i < 4; i++) at(b, -fw / 2 + .06 + i * .045, .1 + (i % 2) * .01, z, () => { b.rotX(i % 2 ? PI / 2 : 0); b.cyl(.022, .022, .015, P.iron2, 6, { open: 1, y: -.007 }); });
    }
    if (lv >= 3) { /* gilded corner spikes */ for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) at(b, x * (fw / 2 - .05), .12, z * (fw / 2 - .05), () => b.cyl(.035, 0, .12, P.gold, 4)); }
    else { /* rope lashing on the beams */ for (const [x, z] of [[fw / 2 - .05, .15], [-.15, fw / 2 - .05]]) at(b, x, .05, z, () => b.box(x > .2 ? .11 : .04, .11, x > .2 ? .04 : .11, '#d9b878')); }
    grassTuft(b, .38, .26, .8); grassTuft(b, -.34, .38, .75);
  });
  const pw = .58;
  const plate = G3.build(b => {
    b.tr(0, -.03, 0);
    /* planks */
    const n = lv >= 2 ? 5 : 4;
    for (let i = 0; i < n; i++) at(b, -pw / 2 + pw / n * (i + .5), 0, 0, () => b.cbox(pw / n - .012, .06, pw, vr(lv >= 3 ? '#b07a42' : P.lwood, .08), .015));
    /* cross battens / iron bands */
    for (const z of [-pw * .32, pw * .32]) at(b, 0, .06, z, () => b.box(pw + .02, .025, .06, lv >= 2 ? P.iron : P.dwood));
    for (const z of [-pw * .32, pw * .32]) for (const x of [-pw * .38, 0, pw * .38]) rivet(b, x, .085, z, lv >= 2 ? (lv >= 3 ? P.gold : '#8a909c') : P.dwood, .03);
    if (lv >= 3) { b.box(pw + .04, .02, pw + .04, P.gold, { y: -.005 }); gem(b, 0, .07, 0, .07, P.cloth, .3); }
    else if (lv >= 2) { at(b, 0, .06, 0, () => b.cyl(.07, .07, .02, P.iron2, 8, { top: '#8a909c' })); }
    else at(b, 0, .06, 0, () => b.box(.08, .02, .08, P.dwood));
    /* hinge knuckles on the back edge */
    for (const z of [-pw * .3, pw * .3]) at(b, -pw / 2 - .02, .03, z, () => { b.rotX(PI / 2); b.cyl(.03, .03, .1, lv >= 3 ? P.gold : P.iron, 6, { y: -.05 }); });
    /* a few leaves on the lid */
    for (let i = 0; i < 4; i++) at(b, (R() - .5) * pw * .8, .062 + (lv >= 2 ? .025 : 0), (R() - .5) * pw * .8, () => { b.rotY(R() * PI); b.fbox(.08, .045, 0, 0, .01, i % 2 ? P.leaf : '#b8823a'); });
  });
  return { base, plate, plateY };
};

/* =================== OBSTACLES =================== */
function obsRock() {
  seed(821);
  return G3.build(b => {
    patch(b, .86, 0, .02, '#8fae4a', 12, .12, '#93b84e');
    const cols = [P.stone, P.stone2, '#9d998f', '#b3afa4'];
    rock(b, -.12, -.18, .95, .4, P.stone2, false);
    rock(b, .34, .3, .66, 1.3, P.stone, true);
    rock(b, -.42, .42, .5, 2.2, '#9d998f', false);
    rock(b, .45, -.4, .45, .9, P.stone, false);
    rock(b, -.06, .02, .45, 2.8, '#b3afa4', true, .42);
    for (let i = 0; i < 7; i++) { const a = R() * PI * 2, d = rnd(.55, .78); rock(b, Math.cos(a) * d, Math.sin(a) * d, rnd(.12, .2), R() * 6, cols[i % 4], false); }
    grassTuft(b, .62, .02, 1.1); grassTuft(b, -.1, .68, 1); grassTuft(b, -.66, -.2, 1);
    /* moss crumbs + tiny flowers */
    for (const [x, z] of [[.1, .62], [.62, .58]]) at(b, x, .02, z, () => { b.box(.06, .05, .06, '#f2c230'); b.box(.04, .07, .04, P.leaf, { y: -.02 }); });
  });
}
function obsBush() {
  seed(833);
  return G3.build(b => {
    patch(b, .44, 0, .015, '#62a536', 10, .15, '#66ad38');
    const g = ['#4f9e34', '#5fae3c', '#6cbc44', '#47923a'];
    const lumps = [[0, 0, .3, .3], [.2, .14, .22, .22], [-.2, .16, .21, .2], [.08, -.2, .22, .22], [-.16, -.12, .2, .2], [.02, .06, .22, .44]];
    lumps.forEach(([x, z, r, cy], i) => at(b, x, 0, z, () => b.sphere(r, g[i % 4], 7, { cy, sy: .85 })));
    /* berries */
    for (let i = 0; i < 14; i++) {
      const a = R() * PI * 2, el = rnd(.15, 1.1), L = lumps[i % lumps.length], r = L[2] + .01;
      const x = L[0] + Math.cos(a) * Math.cos(el) * r, z = L[1] + Math.sin(a) * Math.cos(el) * r, y = L[3] + Math.sin(el) * r * .85;
      if (x - z < -.25 && y < .45) continue;
      at(b, x, y, z, () => { b.sphere(.04, i % 5 ? P.ruby : '#8a3ad0', 5, { cy: 0 }); b.box(.015, .015, .015, '#ffd3d3', { y: .03 }); });
    }
    for (const [x, z] of [[-.05, .32], [.3, -.05]]) at(b, x, .38, z, () => b.box(.1, .02, .05, '#86c450'));
    grassTuft(b, .34, .3, .8); grassTuft(b, -.36, -.3, .8);
  });
}
function obsTree() {
  seed(847);
  return G3.build(b => {
    patch(b, .85, 0, .02, '#5c9c32', 12, .14, '#62a536');
    /* roots */
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * PI * 2 + .3, L = rnd(.45, .62);
      at(b, 0, 0, 0, () => { b.rotY(-a); b.fbox(L * 2, .16, 0.05, .06, .2, i % 2 ? P.dwood : '#6e4524', { ox: L * .45 }); });
    }
    /* gnarled trunk in three tapered chunks */
    b.cyl(.34, .27, .45, '#6e4524', 8, { top: P.dwood });
    at(b, .02, .43, -.01, () => { b.rotZ(-.08); b.cyl(.27, .22, .45, P.dwood, 8, { top: P.dwood }); });
    at(b, .06, .86, -.02, () => { b.rotZ(.06); b.cyl(.22, .17, .35, '#835733', 8); });
    /* bark ridges */
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .5; at(b, Math.cos(a) * .27, .1, Math.sin(a) * .27, () => { b.rotY(-a); b.box(.06, .65, .05, '#5e3d20'); }); }
    /* hollow knot + mushroom shelf */
    at(b, .09, .55, .24, () => { b.rotX(PI / 2); b.cyl(.08, .08, .04, '#3a2618', 8, { y: -.01 }); b.cyl(.1, .1, .03, '#8a5f3a', 8, { y: -.02, open: 1 }); });
    at(b, .26, .3, .02, () => { b.cyl(.09, .1, .03, '#e0b070', 7, { top: '#f0c888' }); });
    /* branches */
    for (const [a, el, L] of [[.4, .75, .6], [2.4, .8, .55], [4.3, .7, .5], [-1.2, .6, .5]]) {
      const p = [Math.cos(a) * .1, 1.05, Math.sin(a) * .1], q = [Math.cos(a) * L * Math.cos(el) * 1.1, 1.05 + L * Math.sin(el), Math.sin(a) * L * Math.cos(el) * 1.1];
      seg3(b, p, q, .1, P.dwood);
    }
    /* canopy */
    const g = ['#4f9e34', '#5aa83a', '#6cbc44', '#47923a', '#58a83a'];
    const C = [[0, 0, .62, 1.45], [.45, .2, .42, 1.3], [-.4, .3, .44, 1.32], [.2, -.45, .44, 1.33], [-.35, -.35, .4, 1.35], [.38, -.12, .4, 1.62], [-.12, .3, .42, 1.72], [.05, -.1, .42, 1.88], [-.25, -.05, .3, 1.98]];
    C.forEach(([x, z, r, cy], i) => at(b, x, 0, z, () => b.sphere(r, g[i % 5], 8, { cy, sy: .82 })));
    /* light top dabs */
    for (const [x, z, cy] of [[.1, .05, 2.17], [.5, .25, 1.6], [-.45, .45, 1.55]]) at(b, x, 0, z, () => b.sphere(.17, '#7ccc4c', 6, { cy, sy: .7 }));
    /* apples */
    for (const [x, y, z] of [[.6, 1.25, .45], [-.3, 1.2, .72], [.66, 1.5, -.2], [.3, 1.1, .62]]) at(b, x, y, z, () => { b.sphere(.055, P.ruby, 6, { cy: 0 }); b.box(.015, .04, .015, P.dwood, { y: .04 }); });
    rock(b, -.55, .55, .22, .8, P.stone2, true);
    grassTuft(b, .6, .45, 1); grassTuft(b, -.62, -.4, 1.1); grassTuft(b, .55, -.55, .9);
  });
}
function obsMushroom() {
  seed(859);
  return G3.build(b => {
    patch(b, .42, 0, .015, '#5c9c32', 10, .15, '#62a536');
    const M = [[.04, -.04, .22, .36], [-.2, .15, .15, .26], [.22, .17, .13, .2], [-.15, -.24, .11, .16], [.27, -.2, .08, .12], [-.02, .3, .07, .1]];
    M.forEach(([x, z, r, h], i) => at(b, x, 0, z, () => {
      b.rotZ((R() - .5) * .2).rotX((R() - .5) * .2);
      b.cyl(r * .55, r * .45, h, P.cream, 7, { top: P.cream });
      b.cyl(r * .5, r * .5, .02, '#e6d2a8', 7, { y: h * .62, open: 1 });
      const cr = i % 3 === 2 ? '#e8701e' : P.cloth;
      b.cyl(r * 1.05, r * .95, r * .2, sh(cr, .85), 9, { y: h - r * .1, top: cr });
      b.sphere(r, cr, 9, { cy: h + r * .1, sy: .58 });
      for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 + i, d = r * (k % 2 ? .62 : .35); at(b, Math.cos(a) * d, h + r * .1 + Math.sqrt(Math.max(0, 1 - (d / r) ** 2)) * r * .58, Math.sin(a) * d, () => b.cyl(r * .15, r * .1, .015, P.cream, 5)); }
    }));
    grassTuft(b, .3, .05, .8); grassTuft(b, -.3, -.05, .8); grassTuft(b, .05, .34, .7);
  });
}
function obsCrystal() {
  seed(877);
  return G3.build(b => {
    patch(b, .38, 0, .02, '#8a7a9a', 10, .14, '#9a8aaa');
    rock(b, -.04, -.05, .5, .5, '#8a8596', false);
    rock(b, .2, .18, .32, 1.7, P.stone2, false);
    const cols = [P.violet, '#c99cff', P.mana, '#a070f0'];
    const X = [[-.05, -.02, .11, .62, 0, 0], [.14, .1, .08, .42, .32, -.25], [-.22, .12, .07, .36, -.25, .35], [.08, -.22, .065, .32, .2, .35], [-.2, -.2, .05, .22, -.3, -.2], [.26, -.06, .05, .2, .45, .1]];
    X.forEach(([x, z, r, h, tz, tx], i) => at(b, x, .08, z, () => {
      b.rotZ(-tz).rotX(tx);
      const c = cols[i % 4];
      b.cyl(r, r * .9, h, c, 6, { em: .5, rot: i, open: 1 });
      b.cyl(r * .9, 0, r * 1.7, sh(c, 1.12), 6, { y: h, em: .55, rot: i });
      b.cyl(r * .5, r * .45, h * .8, sh(c, 1.25), 6, { y: .03, em: .7, rot: i + .5, open: 1 });
    }));
    for (const [x, z] of [[.3, .3], [-.32, .3], [.32, -.3]]) at(b, x, 0, z, () => { b.rotY(R() * 3); gem(b, 0, .03, 0, .06, cols[(x * 10 | 0) & 3], .6); });
  });
}
HB.obstacle = kind => ({ rock: obsRock, bush: obsBush, tree: obsTree, mushroom: obsMushroom, crystal: obsCrystal }[kind] || obsRock)();

/* =================== REWARD CHEST =================== */
HB.chest = open => {
  seed(901);
  const W = .8, D = .52, H = .34, lr = D / 2;
  return G3.build(b => {
    /* body planks */
    b.box(W - .04, H, D - .04, P.dwood);
    for (const s of [-1, 1]) at(b, 0, 0, s * (D / 2 - .025), () => { for (let i = 0; i < 3; i++) b.box(W - .06, H / 3 - .01, .05, vr(P.wood, .08), { y: i * H / 3 + .005 }); });
    for (const s of [-1, 1]) at(b, s * (W / 2 - .025), 0, 0, () => { for (let i = 0; i < 3; i++) b.box(.05, H / 3 - .01, D - .06, vr(P.wood, .08), { y: i * H / 3 + .005 }); });
    /* base trim + feet */
    b.cbox(W + .04, .06, D + .04, P.dgold, .015, { top: P.gold });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) at(b, x * (W / 2 - .02), 0, z * (D / 2 - .02), () => { b.cbox(.1, H + .02, .1, P.gold, .02, { top: sh(P.gold, 1.1) }); });
    /* vertical gold bands */
    for (const x of [-W * .28, W * .28]) at(b, x, 0, 0, () => b.box(.07, H, D + .02, P.gold, { top: P.gold }));
    b.box(W + .02, .05, D + .02, P.dgold, { y: H - .05 });
    /* rivets on bands */
    for (const x of [-W * .28, W * .28]) for (const y of [.1, .22]) rivet(b, x, y, D / 2 + .01, sh(P.gold, 1.15), .03);
    /* lid */
    const lid = (em) => {
      halfCyl(b, lr, W - .04, P.wood, 6, P.dwood);
      b.quad([-W / 2 + .02, .002, -lr], [W / 2 - .02, .002, -lr], [W / 2 - .02, .002, lr], [-W / 2 + .02, .002, lr], '#5e3d20');
      for (let i = 0; i < 6; i++) { /* plank seams */ const a = (i + .5) / 6 * PI; at(b, 0, Math.sin(a) * lr, Math.cos(a) * lr, () => { b.rotX(-(a - PI / 2)); b.box(W - .06, .012, lr * .5, vr(P.lwood, .07), { y: -.002 }); }); }
      for (const x of [-W * .28, W * .28]) at(b, x, 0, 0, () => halfCyl(b, lr + .015, .075, P.gold, 6, P.dgold));
      for (const x of [-W / 2 + .02, W / 2 - .02]) at(b, x, 0, 0, () => halfCyl(b, lr + .012, .06, P.dgold, 6, P.gold));
      b.box(W - .04, .04, D + .02, P.dgold, { y: -.01 });
    };
    if (!open) {
      at(b, 0, H, 0, () => lid());
      /* gem lock on +Z */
      at(b, 0, H - .1, D / 2 + .02, () => {
        b.cbox(.16, .18, .04, P.gold, .015);
        at(b, 0, .12, .025, () => { b.rotX(PI / 2); gem(b, 0, 0, 0, .09, P.ruby, .35); });
        b.box(.03, .05, .02, '#7a5a10', { y: .03 });
      });
    } else {
      /* glowing gold heap inside */
      b.box(W - .1, .02, D - .1, '#ffd65a', { y: H - .06, em: .9 });
      for (const s2 of [-1, 1]) at(b, 0, H - .02, s2 * (D / 2 - .04), () => b.box(W - .1, .02, .03, '#5e3d20'));
      for (let i = 0; i < 16; i++) { const x = rnd(-.3, .3), z = rnd(-.18, .18), dh = .06 * (1 - (x * x / .09 + z * z / .036) * .6); at(b, x, H - .04 + dh, z, () => b.sphere(rnd(.05, .07), i % 3 ? '#ffcf3a' : '#f2b820', 6, { cy: 0, sy: .55, em: .55 })); }
      for (let i = 0; i < 7; i++) coin(b, rnd(-.28, .28), H + .04 + R() * .04, rnd(-.15, .15), rnd(-.6, .6), rnd(-.6, .6), '#ffd65a');
      gem(b, .12, H + .07, .02, .08, P.ruby, .6); gem(b, -.15, H + .06, -.05, .07, '#3fb0e8', .6);
      at(b, 0, H + .05, 0, () => b.sphere(.05, '#fff2b0', 6, { cy: .02, em: 1 }));
      /* hinge at back top, lid swung open (~110°) */
      at(b, 0, H, -D / 2, () => { b.rotX(-1.95); b.tr(0, 0, D / 2); lid(); });
      /* lock plate hanging open */
      at(b, 0, H - .14, D / 2 + .02, () => { b.cbox(.14, .12, .035, P.gold, .015); b.box(.04, .04, .02, '#7a5a10', { y: .04 }); });
      /* spilled coins */
      for (const [x, z, rx] of [[.3, .38, .2], [.42, .3, -.3], [-.38, .36, 0], [.36, .46, 0]]) coin(b, x, .012, z, rx * .2, 0);
    }
  });
};

/* =================== COIN PILE =================== */
HB.coinPile = () => {
  seed(951);
  return G3.build(b => {
    /* mound core */
    b.sphere(.2, P.dgold, 8, { cy: -.01, sy: .85 });
    for (let i = 0; i < 26; i++) {
      const a = R() * PI * 2, d = Math.sqrt(R()) * .2, h = (1 - (d / .21) ** 2) * .18;
      coin(b, Math.cos(a) * d, Math.max(.012, h + .01), Math.sin(a) * d, rnd(-.45, .45), rnd(-.45, .45));
    }
    /* small stacks */
    for (const [x, z, n] of [[.2, .14, 4], [-.18, .15, 3], [.05, -.22, 2]]) for (let k = 0; k < n; k++) coin(b, x + (R() - .5) * .015, .012 + k * .024, z + (R() - .5) * .015, 0, 0, vr(P.gold, .05));
    /* scattered coins */
    for (const [x, z] of [[.26, -.04], [-.25, -.08], [.0, .26]]) coin(b, x, .012, z, 0, 0);
    gem(b, -.03, .21, .03, .08, P.ruby, .3);
  });
};
})();
