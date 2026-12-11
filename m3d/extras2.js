/* Hearthguard — extras v3: upgraded obstacles, reward chest and coin pile (G3 builder).
   Loaded AFTER extras.js; overrides HB3D.obstacle / HB3D.chest / HB3D.coinPile only. Origin = footprint centre at ground. */
window.HB3D = window.HB3D || {};
(function () {
const HB = window.HB3D, PI = Math.PI;
let S = 1; const R = () => { S = (S * 16807) % 2147483647; return (S - 1) / 2147483646; };
const seed = s => { S = (s | 0) || 1; };
function sh(c, k) { const n = parseInt(c.slice(1), 16), f = x => Math.max(0, Math.min(255, Math.round(x * k))); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(q => q.toString(16).padStart(2, '0')).join(''); }
const vr = (c, a) => sh(c, 1 + (R() * 2 - 1) * (a == null ? .06 : a));
const rnd = (a, b) => a + (b - a) * R();
const at = (b, x, y, z, fn) => { b.save().tr(x, y, z); fn(); b.restore(); };
const P = { stone: '#a9a59b', stone2: '#8f8b82', dark: '#6f6b64', wood: '#a8743f', dwood: '#7a4f2a', lwood: '#c08a52', iron: '#4a4f5a', iron2: '#5d6370',
  gold: '#f2c230', dgold: '#c9971e', violet: '#b78af7', mana: '#d23fd6', cloth: '#c8322a', dirt: '#b08a55', ddirt: '#8f6c3f', leaf: '#4f9e34',
  grass: '#7cc84a', grass2: '#6ab83c', cream: '#f3e6c8', ruby: '#e0344a', moss: '#7ab84a', moss2: '#8cc850', steel: '#d8dde6' };
const FL = ['#e85a8a', '#f2c230', '#ffffff', '#c86ad8', '#f07a3a'];
function seg3(b, p, q, th, col, em) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d);
  b.save().tr(p[0], p[1], p[2]).rotY(-Math.atan2(d[2], d[0])).rotZ(-Math.acos(Math.max(-1, Math.min(1, d[1] / L))));
  b.box(th, L, th, col, { em }); b.restore();
}
function patch(b, r, y, h, col, n, wob, top) {
  const pts = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, k = 1 + (R() - .5) * (wob || .25); pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); }
  const tc = top || col;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % n];
    b.tri([0, y + h, 0], [x1 * .82, y + h, z1 * .82], [x0 * .82, y + h, z0 * .82], tc);
    b.quad([x0, y, z0], [x1, y, z1], [x1 * .82, y + h, z1 * .82], [x0 * .82, y + h, z0 * .82], col);
  }
}
function tuft(b, x, z, s, col) { at(b, x, 0, z, () => { b.rotY(R() * 3); for (const [dx, dz, k] of [[0, 0, 1], [.05, .03, .7], [-.04, .04, .75]]) at(b, dx * s, 0, dz * s, () => b.cyl(.05 * s, 0, .17 * s * k, col || P.grass2, 4)); }); }
function flower(b, x, z, col, h) { at(b, x, 0, z, () => { b.box(.015, h || .12, .015, P.leaf); b.box(.05, .03, .05, col, { y: h || .12 }); b.box(.022, .022, .022, P.gold, { y: (h || .12) + .025 }); }); }
function rivet(b, x, y, z, col, s) { at(b, x, y, z, () => b.box(s || .035, s || .035, s || .035, col)); }
function gem(b, x, y, z, s, col, em) { at(b, x, y, z, () => { b.fbox(s, s, s * .55, s * .55, s * .45, col, { em, top: sh(col, 1.25) }); b.save().sc(1, -1, 1); b.fbox(s, s, 0, 0, s * .6, sh(col, .8), { em }); b.restore(); }); }
function coin(b, x, y, z, rx, rz, col) { at(b, x, y, z, () => { b.rotX(rx || 0).rotZ(rz || 0); b.cyl(.065, .065, .022, col || vr(P.gold, .05), 8, { y: -.011, top: sh(col || P.gold, 1.1) }); }); }
function halfCyl(b, r, L, col, seg, endCol, em) {
  const pts = []; for (let i = 0; i <= seg; i++) { const a = i / seg * PI; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const X = L / 2;
  for (let i = 0; i < seg; i++) {
    const [z0, y0] = pts[i], [z1, y1] = pts[i + 1];
    b.quad([-X, y0, z0], [X, y0, z0], [X, y1, z1], [-X, y1, z1], col, em);
    b.tri([X, 0, 0], [X, y0, z0], [X, y1, z1], endCol || col, em); b.tri([-X, 0, 0], [-X, y1, z1], [-X, y0, z0], endCol || col, em);
  }
}
/* faceted boulder: tapered core + cap + optional moss blanket and a crack */
function boulder(b, x, z, s, ry, col, moss, y) {
  at(b, x, y || 0, z, () => {
    b.rotY(ry);
    b.fbox(s * 1.05, s * .9, s * 1.15, s * .98, s * .28, sh(col, .9), { y: -.02 });
    b.fbox(s * 1.15, s * .98, s * .78, s * .66, s * .38, col, { y: s * .26, ox: s * .05, sides: [sh(col, .95), col, sh(col, 1.05), sh(col, .92)], top: sh(col, 1.1) });
    b.fbox(s * .78, s * .66, s * .32, s * .26, s * .2, moss ? P.moss : sh(col, 1.12), { y: s * .64, ox: s * .1, top: moss ? P.moss2 : sh(col, 1.15) });
    if (moss) b.fbox(s * .9, s * .76, s * .6, s * .5, s * .06, P.moss, { y: s * .6, ox: s * .06, top: P.moss2 });
    at(b, s * .1, s * .3, s * .53, () => { b.rotZ(.5); b.box(.02, s * .3, .02, sh(col, .72)); at(b, 0, s * .28, 0, () => { b.rotZ(-.9); b.box(.018, s * .16, .02, sh(col, .72)); }); });
  });
}

/* =================== OBSTACLES =================== */
function obsRock() {
  seed(821);
  return G3.build(b => {
    patch(b, .9, 0, .02, '#8fae4a', 12, .12, '#93b84e');
    boulder(b, -.15, -.2, .95, .35, P.stone2, true);
    boulder(b, .38, .28, .62, 1.25, P.stone, true);
    boulder(b, -.45, .42, .48, 2.2, '#9d998f', false);
    boulder(b, .48, -.42, .42, .9, P.stone, false);
    boulder(b, -.05, .0, .4, 2.8, '#b3afa4', true, .55);
    for (let i = 0; i < 8; i++) { const a = R() * PI * 2, d = rnd(.6, .82); at(b, Math.cos(a) * d, 0, Math.sin(a) * d, () => { b.rotY(R() * 3); b.cbox(rnd(.1, .17), rnd(.06, .1), rnd(.1, .15), vr(i % 2 ? P.stone : P.stone2, .1), .02); }); }
    flower(b, .1, .72, FL[0]); flower(b, .2, .66, FL[1], .1); flower(b, .68, .55, FL[2]); flower(b, .7, -.05, FL[3], .1);
    // forgotten pickaxe wedged into the big boulder
    at(b, .25, .62, .05, () => { b.rotZ(-.7); b.rotX(.2); b.box(.04, .5, .04, P.dwood); at(b, 0, .48, 0, () => { b.rotZ(PI / 2); b.fbox(.06, .04, 0, .02, .18, P.iron2); }); at(b, 0, .48, 0, () => { b.rotZ(-PI / 2); b.fbox(.06, .04, 0, .02, .16, P.iron2); }); });
    tuft(b, .66, .1, 1.1); tuft(b, -.1, .74, 1); tuft(b, -.72, -.2, 1); tuft(b, .3, -.72, .9);
  });
}
function obsBush() {
  seed(833);
  return G3.build(b => {
    patch(b, .44, 0, .015, '#62a536', 10, .15, '#66ad38');
    const g = ['#4f9e34', '#5fae3c', '#6cbc44', '#47923a'];
    const lumps = [[0, 0, .3, .3], [.2, .14, .22, .22], [-.2, .16, .21, .2], [.08, -.2, .22, .22], [-.16, -.12, .2, .2], [.02, .06, .22, .44], [.14, -.02, .14, .55]];
    lumps.forEach(([x, z, r, cy], i) => at(b, x, 0, z, () => b.sphere(r, g[i % 4], 7, { cy, sy: .85 })));
    for (let i = 0; i < 10; i++) { const L = lumps[i % lumps.length], a = R() * PI * 2, el = rnd(.2, 1.1), r = L[2]; at(b, L[0] + Math.cos(a) * Math.cos(el) * r, L[3] + Math.sin(el) * r * .85, L[1] + Math.sin(a) * Math.cos(el) * r, () => { b.rotY(a); b.rotZ(.6); b.fbox(.08, .04, 0, 0, .1, '#7ccc4c'); }); }
    for (let i = 0; i < 16; i++) {
      const a = R() * PI * 2, el = rnd(.1, 1.1), L = lumps[i % lumps.length], r = L[2] + .01;
      const x = L[0] + Math.cos(a) * Math.cos(el) * r, z = L[1] + Math.sin(a) * Math.cos(el) * r, y = L[3] + Math.sin(el) * r * .85;
      if (x + z < -.2) continue;
      at(b, x, y, z, () => { b.sphere(.04, i % 5 ? P.ruby : '#6a3ad0', 5, { cy: 0 }); b.box(.015, .015, .015, '#ffd3d3', { y: .03 }); });
    }
    for (const [x, y, z] of [[.28, .3, .2], [-.08, .52, .2], [.3, .42, -.1]]) at(b, x, y, z, () => { b.box(.07, .02, .07, '#fff4f8'); b.box(.025, .025, .025, P.gold, { y: .015 }); });
    // a tiny woven basket of picked berries
    at(b, .32, 0, .3, () => { b.cyl(.07, .09, .08, P.lwood, 7); b.cyl(.09, .09, .015, P.dwood, 7, { y: .08, open: 1 }); for (let k = 0; k < 4; k++) at(b, (k % 2 - .5) * .06, .08, (k >> 1) * .05 - .025, () => b.sphere(.025, P.ruby, 4, { cy: 0 })); });
    tuft(b, -.34, .32, .8); tuft(b, -.36, -.3, .8);
  });
}
function obsTree() {
  seed(847);
  return G3.build(b => {
    patch(b, .88, 0, .02, '#5c9c32', 12, .14, '#62a536');
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + .3, L = rnd(.45, .66); at(b, 0, 0, 0, () => { b.rotY(-a); b.fbox(L * 2, .17, .05, .06, .2, i % 2 ? P.dwood : '#6e4524', { ox: L * .45 }); }); }
    b.cyl(.36, .28, .45, '#6e4524', 8, { top: P.dwood });
    at(b, .03, .43, -.01, () => { b.rotZ(-.1); b.rotY(.3); b.cyl(.28, .22, .45, P.dwood, 8, { top: P.dwood }); });
    at(b, .08, .85, -.03, () => { b.rotZ(.08); b.cyl(.22, .17, .35, '#835733', 8); });
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .5; at(b, Math.cos(a) * .27, .08, Math.sin(a) * .27, () => { b.rotY(-a); b.rotZ(.05); b.box(.06, .7, .05, '#5e3d20'); }); }
    // hollow knot with a pair of curious glowing eyes (an owl lives here)
    at(b, .1, .58, .26, () => { b.rotX(PI / 2); b.cyl(.1, .1, .05, '#2a1a10', 8, { y: -.02 }); b.cyl(.12, .12, .04, '#8a5f3a', 8, { y: -.03, open: 1 }); });
    for (const dx of [-.035, .035]) at(b, .1 + dx, .6, .29, () => b.box(.03, .03, .02, '#ffe066', { em: .9 }));
    // little birdhouse nailed to the trunk (+X side)
    at(b, .3, .95, .05, () => { b.rotY(PI / 2); b.cbox(.16, .18, .14, '#c8513c', .01); b.save().tr(0, .18, 0); b.gable(.2, .2, .1, '#5a8ac8', { side: '#c8513c' }); b.restore(); at(b, 0, .09, .075, () => { b.rotX(PI / 2); b.cyl(.03, .03, .01, '#2a1a10', 6); }); b.box(.02, .02, .06, P.dwood, { y: .04 }); });
    at(b, -.2, .34, .2, () => b.cyl(.08, .09, .03, '#e0b070', 7, { top: '#f0c888' })); at(b, -.24, .44, .16, () => b.cyl(.06, .07, .03, '#e0b070', 7, { top: '#f0c888' }));
    const br = [[.4, .75, .62], [2.4, .8, .55], [4.3, .7, .5], [-1.2, .6, .52], [.9, .35, .68]];
    for (const [a, el, L] of br) { const p = [Math.cos(a) * .1, 1.05, Math.sin(a) * .1], q = [Math.cos(a) * L * Math.cos(el) * 1.1, 1.05 + L * Math.sin(el), Math.sin(a) * L * Math.cos(el) * 1.1]; seg3(b, p, q, .1, P.dwood); }
    // rope swing hanging from the low +X/+Z branch
    { const a = .9, L = .68, el = .35, hx = Math.cos(a) * L * Math.cos(el) * 1.0, hz = Math.sin(a) * L * Math.cos(el) * 1.0, hy = 1.05 + L * Math.sin(el) * .9;
      for (const o of [-.08, .08]) at(b, hx + o * .6, hy, hz - o * .8, () => b.box(.015, hy - .32, .015, '#d8c08a', { y: -(hy - .32) }));
      at(b, hx, .32, hz, () => { b.rotY(-a + PI / 2); b.cbox(.28, .04, .11, P.lwood, .01); }); }
    const g = ['#4f9e34', '#5aa83a', '#6cbc44', '#47923a', '#58a83a'];
    const Cn = [[0, 0, .62, 1.5], [.48, .2, .42, 1.32], [-.42, .3, .44, 1.35], [.2, -.45, .44, 1.36], [-.36, -.36, .4, 1.38], [.38, -.12, .4, 1.68], [-.14, .3, .42, 1.76], [.05, -.1, .44, 1.94], [-.25, -.05, .3, 2.05]];
    Cn.forEach(([x, z, r, cy], i) => at(b, x, 0, z, () => b.sphere(r, g[i % 5], 8, { cy, sy: .8 })));
    for (const [x, z, cy, r] of [[.1, .05, 2.25, .18], [.52, .28, 1.62, .16], [-.46, .46, 1.58, .16], [.3, .3, 1.95, .15]]) at(b, x, 0, z, () => b.sphere(r, '#7ccc4c', 6, { cy, sy: .7 }));
    for (const [x, y, z] of [[.62, 1.25, .46], [-.3, 1.22, .74], [.68, 1.52, -.2], [.3, 1.12, .64], [-.6, 1.4, .2]]) at(b, x, y, z, () => { b.sphere(.055, P.ruby, 6, { cy: 0 }); b.box(.015, .04, .015, P.dwood, { y: .04 }); });
    at(b, .55, .05, .62, () => b.sphere(.05, P.ruby, 6, { cy: 0 }));
    for (const [x, z, s] of [[-.5, .55, 1], [-.42, .64, .7]]) at(b, x, 0, z, () => { b.cyl(.02 * s, .02 * s, .08 * s, P.cream, 5); b.sphere(.05 * s, P.cloth, 6, { cy: .08 * s, sy: .6 }); });
    tuft(b, .66, .44, 1); tuft(b, -.66, -.4, 1.1); tuft(b, .56, -.58, .9); tuft(b, -.1, .8, 1);
  });
}
function obsMushroom() {
  seed(859);
  return G3.build(b => {
    patch(b, .42, 0, .015, '#5c9c32', 10, .15, '#62a536');
    // mossy log the shrooms grow beside
    at(b, -.12, .08, -.2, () => { b.rotY(.5); b.rotZ(PI / 2); b.cyl(.08, .08, .55, '#6e4524', 7, { y: -.28, top: P.lwood }); });
    at(b, -.12, .15, -.2, () => { b.rotY(.5); b.box(.3, .03, .1, P.moss); });
    const M = [[.04, -.02, .22, .36, 1], [-.2, .16, .15, .26, 0], [.22, .18, .13, .2, 0], [-.15, -.24, .1, .16, 0], [.28, -.18, .08, .12, 0], [-.02, .3, .07, .1, 0]];
    M.forEach(([x, z, r, h, lucky], i) => at(b, x, 0, z, () => {
      b.rotZ((R() - .5) * .2).rotX((R() - .5) * .2);
      b.cyl(r * .55, r * .45, h, P.cream, 7, { top: P.cream });
      b.cyl(r * .52, r * .52, .02, '#e6d2a8', 7, { y: h * .62, open: 1 });
      const cr = lucky ? P.gold : i % 3 === 2 ? '#e8701e' : P.cloth;
      b.cyl(r * 1.05, r * .95, r * .2, sh(cr, .82), 9, { y: h - r * .1, top: cr });
      b.sphere(r, cr, 9, { cy: h + r * .1, sy: .6 });
      for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 + i, d = r * (k % 2 ? .62 : .35); at(b, Math.cos(a) * d, h + r * .1 + Math.sqrt(Math.max(0, 1 - (d / r) ** 2)) * r * .6, Math.sin(a) * d, () => b.cyl(r * .15, r * .1, .015, lucky ? '#fff4c0' : P.cream, 5, { em: lucky ? .5 : 0 })); }
      if (lucky) at(b, r * .7, h * .45, r * .5, () => { for (let k = 0; k < 4; k++) { b.save().rotY(k * PI / 2).tr(.03, 0, 0); b.box(.04, .01, .04, '#3fae3a'); b.restore(); } });
    }));
    for (const [x, y, z] of [[.15, .7, .1], [-.1, .58, .05], [.3, .48, .2]]) at(b, x, y, z, () => b.box(.025, .025, .025, '#fff0a0', { em: .9 }));
    tuft(b, .32, .05, .8); tuft(b, -.32, .02, .8); tuft(b, .05, .36, .7);
  });
}
function obsCrystal() {
  seed(877);
  return G3.build(b => {
    patch(b, .4, 0, .02, '#8a7a9a', 10, .14, '#9a8aaa');
    boulder(b, -.06, -.06, .48, .5, '#8a8596', false);
    boulder(b, .22, .2, .3, 1.7, P.stone2, false);
    const cols = [P.violet, '#c99cff', P.mana, '#a070f0'];
    const X = [[-.05, -.02, .11, .66, 0, 0], [.14, .1, .08, .44, .32, -.25], [-.22, .12, .07, .38, -.25, .35], [.08, -.22, .065, .34, .2, .35], [-.2, -.2, .05, .24, -.3, -.2], [.26, -.06, .05, .22, .45, .1]];
    X.forEach(([x, z, r, h, tz, tx], i) => at(b, x, .1, z, () => {
      b.rotZ(-tz).rotX(tx);
      const c = cols[i % 4];
      b.cyl(r, r * .9, h, c, 6, { em: .5, rot: i, open: 1 });
      b.cyl(r * .9, 0, r * 1.7, sh(c, 1.12), 6, { y: h, em: .55, rot: i });
      b.cyl(r * .5, r * .45, h * .8, sh(c, 1.25), 6, { y: .03, em: .7, rot: i + .5, open: 1 });
      if (i < 2) b.cyl(r * 1.08, r * 1.08, .03, P.gold, 6, { y: h * .3, rot: i, open: 1 });
    }));
    at(b, .02, 1.05, .04, () => gem(b, 0, 0, 0, .09, '#e3ccff', .8));
    for (const [x, y, z] of [[.25, .62, .12], [-.2, .74, .08], [.08, .9, -.18], [-.28, .45, .25]]) at(b, x, y, z, () => b.box(.03, .03, .03, '#f0e0ff', { em: 1 }));
    for (const [x, z] of [[.32, .3], [-.33, .3], [.33, -.3]]) at(b, x, 0, z, () => { b.rotY(R() * 3); gem(b, 0, .03, 0, .06, cols[(x * 10 | 0) & 3], .6); });
  });
}
HB.obstacle = kind => ({ rock: obsRock, bush: obsBush, tree: obsTree, mushroom: obsMushroom, crystal: obsCrystal }[kind] || obsRock)();

/* =================== REWARD CHEST =================== */
HB.chest = open => {
  seed(901);
  const W = .8, D = .52, H = .34, lr = D / 2;
  return G3.build(b => {
    b.box(W - .04, H, D - .04, P.dwood);
    for (const s of [-1, 1]) at(b, 0, 0, s * (D / 2 - .025), () => { for (let i = 0; i < 3; i++) b.box(W - .06, H / 3 - .012, .05, vr(P.wood, .1), { y: i * H / 3 + .006 }); });
    for (const s of [-1, 1]) at(b, s * (W / 2 - .025), 0, 0, () => { for (let i = 0; i < 3; i++) b.box(.05, H / 3 - .012, D - .06, vr(P.wood, .1), { y: i * H / 3 + .006 }); });
    b.cbox(W + .05, .06, D + .05, P.dgold, .015, { top: P.gold });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) at(b, x * (W / 2 - .01), 0, z * (D / 2 - .01), () => { b.sphere(.05, P.dgold, 6, { cy: .02, sy: .7 }); b.cbox(.1, H + .02, .1, P.gold, .02, { top: sh(P.gold, 1.1) }); for (const y of [.08, .24]) at(b, x * .052, y, z * .052, () => b.box(.025, .025, .025, '#fff0a0')); });
    for (const x of [-W * .28, W * .28]) at(b, x, 0, 0, () => b.box(.07, H, D + .02, P.gold, { top: P.gold }));
    b.box(W + .02, .05, D + .02, P.dgold, { y: H - .05 });
    for (const x of [-W * .28, W * .28]) for (const y of [.08, .18, .28]) rivet(b, x, y, D / 2 + .012, sh(P.gold, 1.15), .028);
    for (const s of [-1, 1]) at(b, s * (W / 2 + .02), H * .55, 0, () => { b.rotZ(PI / 2); b.cyl(.06, .06, .02, P.dgold, 8, { y: -.01, open: 1 }); b.box(.04, .03, .05, P.gold); });
    const lid = () => {
      halfCyl(b, lr, W - .04, P.wood, 6, P.dwood);
      b.quad([-W / 2 + .02, .002, -lr], [W / 2 - .02, .002, -lr], [W / 2 - .02, .002, lr], [-W / 2 + .02, .002, lr], '#5e3d20');
      for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * PI; at(b, 0, Math.sin(a) * lr, Math.cos(a) * lr, () => { b.rotX(-(a - PI / 2)); b.box(W - .06, .012, lr * .5, vr(P.lwood, .07), { y: -.002 }); }); }
      for (const x of [-W * .28, W * .28]) at(b, x, 0, 0, () => halfCyl(b, lr + .015, .075, P.gold, 6, P.dgold));
      for (const x of [-W / 2 + .02, W / 2 - .02]) at(b, x, 0, 0, () => halfCyl(b, lr + .012, .06, P.dgold, 6, P.gold));
      at(b, 0, lr + .01, 0, () => { b.box(.2, .03, .08, P.gold); for (const dx of [-.07, 0, .07]) at(b, dx, .03, 0, () => b.fbox(.04, .04, 0, 0, dx ? .05 : .07, P.gold)); gem(b, 0, .06, .035, .035, P.ruby, .4); });
      b.box(W - .04, .04, D + .02, P.dgold, { y: -.01 });
    };
    if (!open) {
      at(b, 0, H, 0, () => lid());
      at(b, 0, H - .11, D / 2 + .02, () => {
        b.cbox(.18, .2, .045, P.gold, .015);
        at(b, 0, .13, .028, () => { b.rotX(PI / 2); gem(b, 0, 0, 0, .09, P.ruby, .35); });
        b.box(.03, .05, .02, '#7a5a10', { y: .03 });
      });
    } else {
      b.box(W - .1, .02, D - .1, '#ffd65a', { y: H - .06, em: .9 });
      for (const s2 of [-1, 1]) at(b, 0, H - .02, s2 * (D / 2 - .04), () => b.box(W - .1, .02, .03, '#5e3d20'));
      for (let i = 0; i < 16; i++) { const x = rnd(-.3, .3), z = rnd(-.18, .18), dh = .06 * (1 - (x * x / .09 + z * z / .036) * .6); at(b, x, H - .04 + dh, z, () => b.sphere(rnd(.05, .07), i % 3 ? '#ffcf3a' : '#f2b820', 6, { cy: 0, sy: .55, em: .55 })); }
      for (let i = 0; i < 7; i++) coin(b, rnd(-.28, .28), H + .04 + R() * .04, rnd(-.15, .15), rnd(-.6, .6), rnd(-.6, .6), '#ffd65a');
      gem(b, .12, H + .07, .02, .08, P.ruby, .6); gem(b, -.15, H + .06, -.05, .07, '#3fb0e8', .6); gem(b, .02, H + .08, -.08, .06, '#5ad86a', .6);
      for (let i = 0; i < 7; i++) at(b, -.25 + i * .05, H + .01 - Math.sin(i / 6 * PI) * .06, D / 2 + .01 + Math.sin(i / 6 * PI) * .02, () => b.box(.025, .025, .025, '#fff6e8'));
      at(b, 0, H + .05, 0, () => b.sphere(.05, '#fff2b0', 6, { cy: .02, em: 1 }));
      for (const [x, y, z] of [[.2, H + .28, .1], [-.18, H + .34, .05], [.02, H + .42, -.05]]) at(b, x, y, z, () => b.box(.03, .03, .03, '#fff6c0', { em: 1 }));
      at(b, 0, H, -D / 2, () => { b.rotX(-1.95); b.tr(0, 0, D / 2); lid(); });
      at(b, 0, H - .14, D / 2 + .02, () => { b.cbox(.14, .12, .035, P.gold, .015); b.box(.04, .04, .02, '#7a5a10', { y: .04 }); });
      for (const [x, z, rx] of [[.3, .38, .2], [.42, .3, -.3], [-.38, .36, 0], [.36, .46, 0]]) coin(b, x, .012, z, rx * .2, 0);
    }
  });
};

/* =================== COIN PILE =================== */
HB.coinPile = () => {
  seed(951);
  return G3.build(b => {
    b.sphere(.21, P.dgold, 8, { cy: -.01, sy: .85 });
    for (let i = 0; i < 30; i++) {
      const a = R() * PI * 2, d = Math.sqrt(R()) * .21, h = (1 - (d / .22) ** 2) * .18;
      coin(b, Math.cos(a) * d, Math.max(.012, h + .01), Math.sin(a) * d, rnd(-.45, .45), rnd(-.45, .45));
    }
    for (const [x, z, n] of [[.22, .14, 5], [-.19, .15, 3], [.05, -.23, 2]]) for (let k = 0; k < n; k++) coin(b, x + (R() - .5) * .015, .012 + k * .024, z + (R() - .5) * .015, 0, 0, vr(P.gold, .05));
    for (const [x, z] of [[.28, -.04], [-.26, -.09], [.0, .28], [.18, .3]]) coin(b, x, .012, z, 0, 0);
    gem(b, -.03, .22, .03, .08, P.ruby, .35); gem(b, .12, .14, .1, .05, '#3fb0e8', .4);
    at(b, .04, .3, .02, () => b.box(.03, .03, .03, '#fff6c0', { em: 1 }));
  });
};
})();
