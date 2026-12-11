/* Hearthguard — decorations (purely cosmetic). Loaded AFTER special.js.
   Same conventions as village.js: origin = footprint centre at ground, visible faces +Z (screen left) and +X (screen right).
   Optional parts read by drawB3 (existing): flag/flagPos (sway), spin/spinY/spinV (rotate about Y).
   Extra parts read by the decor wrapper of drawB3: sway/swayY (wobble about Z), jet/jetY (pulsing water jet),
   fire/fireY (flickering flames, taller at night), night (soft glow drawn only at night, alpha). */
window.HB3D = window.HB3D || {};
(function () {
  const PI = Math.PI, TAU = PI * 2;
  const C = {
    grass: '#7cc84a', grass2: '#6ab83c', stone: '#a9a59b', stone2: '#8f8b82', dstone: '#6f6b64', wood: '#a8743f', woodD: '#7a4f2a', woodL: '#c89a5e',
    gold: '#f2c230', dgold: '#c9971e', lgold: '#ffe27a', iron: '#4a4f5a', iron2: '#5d6370', cloth: '#c8322a', team: '#3f6fc8', glow: '#ffcf5e',
    leaf: '#4f9e34', leaf2: '#5fae3c', cream: '#f3e6c8', white: '#f4f1ea', marble: '#e9e5dc', marble2: '#d6d0c4', water: '#4aa8e0', water2: '#8fd4f4',
    soil: '#6b4a2e', straw: '#e0c060', burlap: '#c9a46a', red: '#c8382c', ruby: '#e0283c'
  };
  const sh = (c, k) => {
    const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    return '#' + f(n >> 16) + f(n >> 8 & 255) + f(n & 255);
  };
  const rng = s => { s = (s * 9301 + 49297) % 233280 || 7; return () => { s = (s * 16807) % 2147483647; return (s % 100000) / 100000; }; };
  const vr = (R, c, a) => sh(c, 1 + (R() - .5) * (a || .12));
  const at = (b, x, y, z, fn) => { b.save().tr(x, y, z); fn(); b.restore(); };
  const FL = ['#e85a8a', '#f2c230', '#f07a3a', '#c86ad8', '#ffffff', '#6aa8f0'];
  function stud(b, x, y, w, h, dp, col, em) {
    const a = x - w / 2, c = x + w / 2, t = y + h;
    b.quad([a, y, dp], [c, y, dp], [c, t, dp], [a, t, dp], col, em);
    b.quad([a, t, dp], [c, t, dp], [c, t, 0], [a, t, 0], sh(col, 1.04), em);
  }
  /* small grassy plot with a chamfered stone edge and a few pebbles */
  function plot(b, R, w, d, o = {}) {
    const rim = o.rim || C.stone2;
    b.cbox(w, .06, d, sh(rim, .85), .02);
    b.box(w - .1, .035, d - .1, o.fill || C.grass2, { y: .06 });
    const n = o.peb == null ? Math.round(w * d * 3) : o.peb;
    for (let i = 0; i < n; i++) {
      const x = (R() - .5) * (w - .2), z = (R() - .5) * (d - .2);
      if (o.skip && o.skip(x, z)) continue;
      at(b, x, .09, z, () => { b.rotY(R() * 2); const a = .07 + R() * .06; b.fbox(a, a * .8, a * .7, a * .55, .025, vr(R, '#c4b89c', .14)); });
    }
    if (o.tufts) for (let i = 0; i < o.tufts; i++) {
      const s = i % 4, t = (R() - .5) * .8;
      const px = s === 0 ? w / 2 - .07 : s === 1 ? -w / 2 + .07 : t * w, pz = s === 2 ? d / 2 - .07 : s === 3 ? -d / 2 + .07 : t * d;
      at(b, px, .09, pz, () => { b.cyl(.06, 0, .12, i % 2 ? C.grass : '#5fae35', 4); if (i % 3 === 0) b.box(.04, .04, .04, FL[i % FL.length], { y: .1 }); });
    }
    return .095;
  }
  function flower(b, R, x, z, y, col, s) {
    s = s || 1;
    at(b, x, y, z, () => {
      b.sc(s, s, s);
      b.box(.018, .16, .018, '#3f8a2a');
      at(b, .03, .05, 0, () => { b.rotZ(-.7); b.box(.05, .018, .03, C.leaf2); });
      at(b, 0, .16, 0, () => {
        b.rotY(R() * PI);
        for (let k = 0; k < 4; k++) { b.save().rotY(k * PI / 2).tr(0, 0, .035); b.fbox(.04, .05, .05, .055, .02, col); b.restore(); }
        b.box(.035, .03, .035, k2(col));
      });
    });
  }
  const k2 = c => c === '#f2c230' ? '#f07a3a' : '#ffd84a';
  function bush(b, R, x, z, y, s, flowers) {
    at(b, x, y, z, () => { b.sphere(.15 * s, vr(R, C.leaf, .12), 6, { cy: .1 * s }); b.sphere(.11 * s, vr(R, C.leaf2, .12), 6, { cy: .18 * s }); if (flowers) for (let i = 0; i < 3; i++) at(b, Math.cos(i * 2.1) * .1 * s, .17 * s + (i % 2) * .04, Math.sin(i * 2.1) * .1 * s, () => b.box(.045, .045, .045, flowers[i % flowers.length])); });
  }
  function rock(b, R, x, z, y, s, col) {
    at(b, x, y, z, () => { b.rotY(R() * 3); b.fbox(s * 1.1, s * .95, s * .7, s * .6, s * .5, sh(col, .92), { sides: [sh(col, .82), col, sh(col, 1.06), sh(col, .9)], top: sh(col, 1.14) }); });
  }
  function log(b, len, r, col, end) {
    // log lying along X, centred, resting on y=0
    at(b, 0, r, 0, () => { b.rotZ(PI / 2); b.cyl(r, r, len, col || C.wood, 7, { y: -len / 2, top: end || '#d8b080' }); b.save().sc(1, -1, 1); b.cyl(r * .98, r * .98, .001, end || '#d8b080', 7, { y: len / 2 }); b.restore(); });
  }
  /* a stepped stone plinth (square), returns top y */
  function plinth(b, R, w, y, steps, col) {
    for (let i = 0; i < steps.length; i++) {
      const [ww, hh] = steps[i];
      b.cbox(w * ww, hh, w * ww, vr(R, col, .06), .025, { y });
      y += hh;
    }
    return y;
  }

  /* ================= FLOWER BED (1×1) ================= */
  HB3D.d_flowers = () => {
    const R = rng(41);
    const base = G3.build(b => {
      const W = .84;
      // raised plank border
      for (let k = 0; k < 4; k++) { b.save().rotY(k * PI / 2).tr(0, 0, W / 2 - .04); b.cbox(W, .16, .08, vr(R, C.wood, .1), .015); stud(b, 0, .06, W - .04, .025, .045, C.woodD); b.restore(); }
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) at(b, x * (W / 2 - .04), 0, z * (W / 2 - .04), () => { b.box(.1, .2, .1, C.woodD); b.cyl(.04, .04, .02, C.iron2, 5, { y: .2 }); });
      // soil with furrows
      b.box(W - .14, .13, W - .14, C.soil);
      for (let i = 0; i < 3; i++) at(b, 0, .13, -.22 + i * .22, () => b.fbox(.62, .08, .58, .02, .035, sh(C.soil, 1.12)));
      // three rows of flowers, colour per row
      const rows = [['#e85a8a', '#ff8ab0'], ['#f2c230', '#ffffff'], ['#c86ad8', '#6aa8f0']];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
        const x = -.24 + i * .16 + (R() - .5) * .04, z = -.22 + r * .22 + (R() - .5) * .04;
        flower(b, R, x, z, .15, rows[r][i % 2], .9 + R() * .3);
      }
      // leafy fillers
      for (let i = 0; i < 5; i++) at(b, (R() - .5) * .55, .15, (R() - .5) * .55, () => { b.rotY(R() * 3); b.fbox(.08, .08, 0, 0, .06, C.leaf2); });
      // watering can at the front corner
      at(b, .34, .2, .36, () => {
        b.rotY(-.6); b.sc(.7, .7, .7);
        b.cyl(.08, .075, .13, '#5aa0c8', 8); b.cyl(.082, .082, .015, '#3c7fa8', 8, { y: .13, open: 1 });
        at(b, .07, .03, 0, () => { b.rotZ(-.9); b.cyl(.018, .014, .16, '#5aa0c8', 5); b.cyl(.03, .02, .03, '#3c7fa8', 5, { y: .16 }); });
        at(b, -.04, .13, 0, () => { b.rotZ(PI / 2); b.cyl(.06, .06, .015, '#3c7fa8', 8, { y: -.0075, open: 1 }); });
      });
      // a curious snail on the rim
      at(b, -.38, .16, .3, () => { b.rotY(.4); b.sc(.7, .7, .7); b.box(.12, .025, .04, '#c8b890'); b.sphere(.04, '#b06a3a', 6, { cy: .05 }); b.box(.01, .04, .01, '#c8b890', { y: .02 }); at(b, .05, 0, 0, () => b.box(.01, .05, .01, '#c8b890')); });
    });
    return { base, h: .45 };
  };

  /* ================= PARK BENCH (1×1) ================= */
  HB3D.d_bench = () => {
    const R = rng(77);
    const base = G3.build(b => {
      const P = plot(b, R, .94, .94, { tufts: 6, peb: 4 });
      at(b, 0, P, 0, () => {
        b.rotY(PI / 4);
        const L = .78;
        // cast-iron sides with curly armrests
        for (const s of [-1, 1]) at(b, s * (L / 2 - .03), 0, 0, () => {
          b.box(.05, .26, .05, C.iron, { y: 0 }); at(b, 0, 0, -.14, () => b.box(.05, .55, .05, C.iron));
          at(b, 0, .18, .02, () => { b.box(.045, .04, .26, C.iron); });
          at(b, 0, .27, -.02, () => { b.box(.05, .04, .3, C.iron2); b.sphere(.035, C.iron2, 5, { cy: .02 }); });
          at(b, 0, .25, .12, () => { b.rotX(.5); b.cyl(.025, .025, .06, C.iron, 5); });
          b.box(.09, .025, .09, C.iron, { y: 0 });
        });
        // seat slats
        for (let i = 0; i < 4; i++) at(b, 0, .2, .09 - i * .065, () => b.cbox(L, .035, .055, vr(R, C.woodL, .08), .01));
        // back slats (leaning back)
        at(b, 0, .28, -.15, () => { b.rotX(-.2); for (let i = 0; i < 3; i++) b.cbox(L - .04, .05, .03, vr(R, C.woodL, .08), .01, { y: .03 + i * .085 }); });
        // a little bird on the backrest
        at(b, .18, .55, -.2, () => {
          b.rotY(.5);
          b.sphere(.04, '#6a8ad0', 6, { cy: .04 }); b.sphere(.028, '#6a8ad0', 6, { cy: .09 }); b.sphere(.02, '#f0d0a0', 5, { cy: .04 });
          at(b, .03, .09, 0, () => { b.rotZ(-PI / 2); b.cyl(.01, 0, .025, '#f2a030', 4); });
          at(b, -.04, .04, 0, () => { b.rotZ(.8); b.box(.05, .012, .03, '#4a6ab0'); });
        });
        // a book left on the seat
        at(b, -.18, .235, .02, () => { b.rotY(.3); b.box(.11, .025, .08, '#8a3a2a'); b.box(.1, .02, .075, C.cream, { y: .002 }); });
      });
      // lamp-less flowers to the sides
      bush(b, R, -.34, .34, P, .7, ['#ffffff', '#e85a8a']);
      bush(b, R, .36, -.34, P, .6, ['#f2c230']);
    });
    return { base, h: .7 };
  };

  /* ================= LANTERN POST (1×1) ================= */
  HB3D.d_lantern = () => {
    const R = rng(311);
    let LY = 1.2;
    const base = G3.build(b => {
      const P = plot(b, R, .7, .7, { tufts: 4, peb: 2 });
      // octagonal stone foot
      b.cyl(.2, .17, .12, sh(C.stone, .9), 8, { y: P, rot: PI / 8 });
      b.cyl(.15, .13, .08, C.stone, 8, { y: P + .12, rot: PI / 8 });
      // iron post with rings
      const y0 = P + .2, ph = .95;
      b.cyl(.04, .03, ph, C.iron, 6, { y: y0 });
      for (const yy of [.05, .4, .8]) b.cyl(.055, .055, .035, C.iron2, 6, { y: y0 + yy });
      // curled bracket arm toward +X+Z (screen front)
      at(b, 0, y0 + ph - .02, 0, () => {
        b.rotY(-PI / 4);
        b.box(.28, .035, .035, C.iron, { y: 0 });
        for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 1.3; at(b, .1 + Math.cos(a) * .05, -.05 + Math.sin(a) * .05, 0, () => b.box(.025, .025, .025, C.iron)); }
        b.sphere(.03, C.gold, 5, { cy: 0 });
      });
      b.cyl(.05, 0, .1, C.iron, 6, { y: y0 + ph + .01 }); b.sphere(.025, C.gold, 4, { cy: y0 + ph + .13 });
      // hanging lantern
      const lx = Math.cos(PI / 4) * .24, lz = Math.sin(PI / 4) * .24, ly = y0 + ph - .25;
      at(b, lx, ly, lz, () => {
        b.box(.012, .2, .012, C.iron, { y: .14 });
        b.cyl(.085, .085, .03, C.iron, 6, { y: 0, rot: PI / 6 });
        // glass panes (glow is soft by day)
        b.cyl(.07, .075, .16, '#ffe29a', 6, { y: .03, rot: PI / 6, em: .45, open: 1 });
        for (let k = 0; k < 6; k++) { const a = k * TAU / 6; at(b, Math.cos(a) * .078, .03, Math.sin(a) * .078, () => b.box(.016, .16, .016, C.iron)); }
        b.cyl(.1, .04, .07, C.iron2, 6, { y: .19, rot: PI / 6 });
        b.cyl(.04, .0, .05, C.iron, 6, { y: .26 }); b.sphere(.02, C.gold, 4, { cy: .32 });
        b.cyl(.035, .03, .03, C.iron2, 6, { y: -.03 });
      });
      LY = ly + .11;
      // a moth? no — a tiny potted plant at the foot
      at(b, -.22, P, .18, () => { b.cyl(.06, .045, .08, '#c0673a', 6); b.cyl(.055, .055, .01, C.soil, 6, { y: .07 }); b.sphere(.05, C.leaf2, 5, { cy: .12 }); b.box(.03, .03, .03, '#e85a8a', { y: .15 }); });
      LY = { x: lx, y: ly + .11, z: lz };
    });
    const L = LY;
    // night: bright flame core + soft halo
    const night = G3.build(b => {
      at(b, L.x, L.y, L.z, () => { b.sphere(.05, '#fff6c0', 6, { cy: 0, em: 1 }); b.cyl(.068, .072, .15, '#ffd060', 6, { y: -.08, rot: PI / 6, em: 1, open: 1 }); });
    });
    const halo = G3.build(b => { at(b, L.x, L.y, L.z, () => { b.sphere(.24, '#ffc850', 8, { cy: 0, em: 1 }); }); });
    return { base, night, halo, h: L.y + .3, lightY: L.y };
  };

  /* ================= TRAINING DUMMY (1×1) ================= */
  HB3D.d_dummy = () => {
    const R = rng(97);
    const base = G3.build(b => {
      const P = plot(b, R, .9, .9, { fill: '#9ab85a', tufts: 5, peb: 2 });
      // trampled straw patch
      for (let i = 0; i < 9; i++) at(b, (R() - .5) * .5, P, (R() - .5) * .5, () => { b.rotY(R() * PI); b.box(.16, .012, .02, vr(R, C.straw, .2)); });
      // post stump + straw skirt
      b.cyl(.07, .06, .3, C.woodD, 6, { y: P });
      // leaning shield and a wooden sword
      at(b, .34, P + .13, -.02, () => { b.rotY(PI / 4); b.rotX(PI / 2 - .2); b.cyl(.13, .13, .03, C.iron2, 8, { y: -.015 }); b.cyl(.105, .105, .04, '#3f6fc8', 8, { y: -.02 }); b.cyl(.035, .035, .05, C.gold, 6, { y: -.025 }); });
      at(b, -.3, P, .3, () => { b.rotY(.6); b.rotZ(.35); b.box(.035, .3, .015, C.woodL); b.box(.12, .025, .03, C.woodD, { y: .07 }); b.box(.03, .07, .03, C.woodD); });
      // bucket of arrows
      at(b, .28, P, -.3, () => { b.cyl(.07, .08, .12, C.wood, 7); b.cyl(.082, .082, .02, C.iron, 7, { y: .09, open: 1 }); for (let i = 0; i < 4; i++) at(b, (i % 2 - .5) * .05, .1, ((i >> 1) - .5) * .05, () => { b.rotZ((i - 1.5) * .15); b.box(.012, .22, .012, C.woodL); b.box(.03, .04, .005, '#f4f1ea', { y: .18 }); }); });
    });
    // the dummy itself wobbles (sway about its foot)
    const sway = G3.build(b => {
      const y = 0;
      b.cyl(.05, .05, .75, C.wood, 6, { y });
      // straw skirt
      b.cyl(.2, .11, .16, C.straw, 9, { y: y + .22 });
      for (let k = 0; k < 9; k++) { b.save().rotY(k * TAU / 9).tr(0, 0, .19); b.box(.05, .08, .015, sh(C.straw, .9), { y: y + .16 }); b.restore(); }
      // burlap body with a rope belt
      b.cyl(.13, .16, .3, C.burlap, 9, { y: y + .36 });
      b.cyl(.175, .175, .035, '#8a6a3a', 9, { y: y + .4, open: 1 });
      // target on the chest (front +X+Z)
      at(b, 0, y + .52, 0, () => {
        b.rotY(PI / 4); at(b, 0, 0, .155, () => { b.rotX(PI / 2); b.cyl(.09, .09, .012, C.white, 10); b.cyl(.065, .065, .016, C.red, 10); b.cyl(.04, .04, .02, C.white, 10); b.cyl(.02, .02, .024, C.red, 8); });
        // an arrow stuck in it
        at(b, .03, .03, .16, () => { b.rotX(1.25); b.rotZ(.2); b.box(.012, .26, .012, C.woodL, { y: 0 }); b.tri([0, .2, 0], [.04, .26, 0], [0, .26, 0], '#f4f1ea'); b.tri([0, .2, 0], [-.04, .26, 0], [0, .26, 0], '#e0d8c8'); });
      });
      b.cyl(.16, .1, .06, C.burlap, 9, { y: y + .66 });
      // crossbar arms with straw tufts
      at(b, 0, y + .58, 0, () => { b.rotY(PI / 4); b.box(.62, .045, .045, C.woodD); for (const s of [-1, 1]) at(b, s * .32, 0, 0, () => { for (let k = 0; k < 4; k++) at(b, 0, 0, 0, () => { b.rotZ(s * (PI / 2 + (k - 1.5) * .3)); b.box(.018, .1, .018, C.straw); }); b.cyl(.035, .035, .05, '#8a6a3a', 5, { y: -.025 }); }); });
      // sack head with stitched face
      b.cyl(.03, .03, .06, '#8a6a3a', 5, { y: y + .7 });
      b.sphere(.12, sh(C.burlap, 1.06), 8, { cy: y + .86, sy: 1.05 });
      at(b, 0, y + .86, 0, () => {
        b.rotY(PI / 4);
        for (const s of [-1, 1]) at(b, s * .045, .02, .113, () => { b.save().rotZ(PI / 4); b.box(.045, .012, .01, '#3a2a1a', { y: -.006 }); b.restore(); b.save().rotZ(-PI / 4); b.box(.045, .012, .01, '#3a2a1a', { y: -.006 }); b.restore(); });
        for (let i = -2; i <= 2; i++) at(b, i * .018, -.045, .112, () => b.box(.008, .024, .01, '#3a2a1a', { y: -.012 }));
        at(b, 0, -.045, .112, () => b.box(.1, .008, .008, '#3a2a1a'));
      });
      // a little knotted top + dented bucket helmet
      at(b, 0, y + .96, 0, () => { b.rotZ(.25); b.cyl(.1, .085, .09, C.iron2, 8); b.cyl(.105, .105, .015, C.iron, 8, { open: 1 }); b.box(.02, .05, .02, C.woodD, { y: .09 }); });
    });
    return { base, sway, swayY: .14, h: 1.15 };
  };

  /* ================= FLAG POLE (1×1) ================= */
  HB3D.d_flag = () => {
    const R = rng(55);
    const PH = 1.9;
    const base = G3.build(b => {
      const P = plot(b, R, .8, .8, { tufts: 6, peb: 3 });
      const y = plinth(b, R, .56, P, [[1, .1], [.72, .1], [.5, .08]], C.stone);
      // gold crest plaque on the front of the plinth
      at(b, 0, P, 0, () => { b.rotY(PI / 4); stud(b, 0, .12, .16, .06, .205, C.gold); });
      b.cyl(.035, .028, PH, '#e8e4dc', 7, { y });
      for (const yy of [.02, PH * .5]) b.cyl(.048, .048, .03, C.dgold, 7, { y: y + yy });
      b.sphere(.06, C.gold, 7, { cy: y + PH + .05 });
      // halyard rope + cleat
      at(b, .04, y + .25, 0, () => { b.box(.01, PH - .3, .01, '#e8e0c8'); b.box(.02, .06, .03, C.iron); });
      // flowers round the foot
      for (const [x, z, c] of [[.3, .28, '#e85a8a'], [-.28, .3, '#f2c230'], [.3, -.28, '#ffffff']]) bush(b, R, x, z, P, .55, [c]);
    });
    // the banner (swallow-tail, team blue with gold crest), swings about the pole
    const flag = G3.build(b => {
      const w = .62, h = .4, c = C.team, c2 = sh(C.team, .82);
      b.box(.05, .44, .05, C.dgold, { y: -.44 });
      // two-sided cloth with a gentle ripple
      const seg = 5;
      for (let i = 0; i < seg; i++) {
        const x0 = .03 + i * w / seg, x1 = .03 + (i + 1) * w / seg, z0 = Math.sin(i * 1.4) * .03, z1 = Math.sin((i + 1) * 1.4) * .03;
        const col = i % 2 ? c : sh(c, 1.06);
        if (i < seg - 1) { b.quad([x0, -h, z0], [x1, -h, z1], [x1, 0, z1], [x0, 0, z0], col); b.quad([x1, -h, z1 - .004], [x0, -h, z0 - .004], [x0, 0, z0 - .004], [x1, 0, z1 - .004], c2); }
        else { b.tri([x0, -h, z0], [x1, -h, z1], [x1 - .12, -h / 2, (z0 + z1) / 2], col); b.tri([x0, 0, z0], [x0, -h, z0], [x1 - .12, -h / 2, (z0 + z1) / 2], col); b.tri([x0, 0, z0], [x1 - .12, -h / 2, (z0 + z1) / 2], [x1, 0, z1], col);
          b.tri([x1, -h, z1 - .004], [x0, -h, z0 - .004], [x1 - .12, -h / 2, z0 - .004], c2); b.tri([x0, -h, z0 - .004], [x0, 0, z0 - .004], [x1 - .12, -h / 2, z0 - .004], c2); b.tri([x1 - .12, -h / 2, z0 - .004], [x0, 0, z0 - .004], [x1, 0, z1 - .004], c2); }
      }
      // gold trim along the top and the crest (a little castle tower + star)
      b.box(w * .8, .03, .02, C.gold, { y: -.02 }); at(b, .03 + w * .4, -.02, 0, () => b.box(w * .8, .02, .02, C.gold, { y: -h + .01 }));
      for (const zz of [.012, -.016]) at(b, .27, -.31, zz, () => {
        b.box(.12, .13, .008, C.gold);
        for (const xx of [-.045, 0, .045]) at(b, xx, 0, 0, () => b.box(.03, .04, .008, C.gold, { y: .13 }));
        at(b, 0, 0, zz > 0 ? .003 : -.003, () => b.box(.04, .06, .008, sh(C.team, .6)));
      });
    });
    return { base, flag, flagPos: [0, P0() + PH - .02, 0], h: 2.3 };
    function P0() { return .095 + .28; }
  };

  /* ================= CAMPFIRE (2×2) ================= */
  HB3D.d_campfire = () => {
    const R = rng(123);
    const base = G3.build(b => {
      const P = plot(b, R, 1.84, 1.84, { fill: '#8cb84e', tufts: 10, peb: 6, skip: (x, z) => Math.hypot(x, z) < .45 });
      // scorched earth + ash
      b.cyl(.42, .42, .015, '#5a4a3a', 12, { y: P });
      b.cyl(.24, .24, .02, '#3a3028', 10, { y: P + .01 });
      // ring of stones
      for (let k = 0; k < 11; k++) { const a = k * TAU / 11; at(b, Math.cos(a) * .36, P, Math.sin(a) * .36, () => { b.rotY(-a); rock(b, R, 0, 0, 0, .15 + R() * .04, vr(R, C.stone, .2)); }); }
      // crossed logs, tepee style
      for (let k = 0; k < 5; k++) at(b, 0, P + .02, 0, () => { b.rotY(k * TAU / 5 + .3); b.tr(.15, 0, 0); b.rotZ(.9); b.cyl(.04, .035, .32, vr(R, C.woodD, .2), 5, { y: -.05, top: '#3a2a1a' }); });
      // glowing embers
      for (let i = 0; i < 7; i++) at(b, (R() - .5) * .26, P + .03, (R() - .5) * .26, () => b.box(.05, .03, .05, R() < .5 ? '#ff6a1a' : '#ffb030', { em: .9 }));
      // iron tripod with a little cooking pot
      for (let k = 0; k < 3; k++) at(b, 0, P, 0, () => { b.rotY(k * TAU / 3 + .5); b.tr(.3, 0, 0); b.rotZ(.32); b.box(.022, .78, .022, C.iron); });
      b.box(.01, .16, .01, C.iron, { y: P + .58 });
      at(b, 0, P + .46, 0, () => { b.cyl(.09, .11, .1, '#2e3036', 8); b.cyl(.11, .11, .02, C.iron2, 8, { y: .1, open: 1 }); b.cyl(.09, .09, .01, '#c87a3a', 8, { y: .095 }); });
      // log benches on the two back sides + a stump seat at front-left
      at(b, -.62, P, -.15, () => { b.rotY(PI / 2 + .25); log(b, .8, .1, vr(R, C.wood, .1)); });
      at(b, .1, P, -.66, () => { b.rotY(.15); log(b, .8, .1, vr(R, C.wood, .1)); });
      at(b, -.55, P, .55, () => { b.cyl(.13, .14, .2, C.wood, 8, { top: '#d8b080' }); b.cyl(.09, .09, .002, '#b88a5a', 8, { y: .2 }); });
      // firewood pile front-right
      at(b, .6, P, .5, () => { b.rotY(-.6); for (let i = 0; i < 3; i++) at(b, (i - 1) * .1, 0, 0, () => { b.rotY(PI / 2); log(b, .34, .05, vr(R, C.wood, .15)); }); for (let i = 0; i < 2; i++) at(b, (i - .5) * .1, .09, 0, () => { b.rotY(PI / 2); log(b, .32, .05, vr(R, C.woodD, .15)); }); });
      // an axe stuck in the stump
      at(b, -.55, P + .2, .55, () => { b.rotZ(-.4); b.box(.025, .26, .025, C.woodL); b.box(.1, .07, .015, '#9aa0a8', { y: .02, ox: 0 }); });
      // sausages on sticks resting on the log
      for (let i = 0; i < 2; i++) at(b, -.5 + i * .12, P + .2, -.12 - i * .06, () => { b.rotY(.4); b.rotZ(-1.1); b.box(.012, .4, .012, C.woodL); b.cyl(.025, .025, .07, '#a0402a', 5, { y: .33 }); });
    });
    // flames: three nested cones, flicker applied by the wrapper
    const fire = G3.build(b => {
      b.cyl(.15, 0, .38, '#ff6a1a', 6, { em: 1 });
      for (let k = 0; k < 3; k++) at(b, Math.cos(k * 2.1) * .07, 0, Math.sin(k * 2.1) * .07, () => b.cyl(.07, 0, .25 + k * .04, '#ff9a2a', 5, { em: 1 }));
      b.cyl(.08, 0, .26, '#ffe070', 5, { em: 1, y: .02 });
    });
    const halo = G3.build(b => { b.sphere(.45, '#ff9a3a', 8, { cy: .2, em: 1 }); });
    return { base, fire, fireY: .12, halo, haloY: 0, h: 1.0, lightY: .5 };
  };

  /* ================= WELL (2×2) ================= */
  HB3D.d_well = () => {
    const R = rng(208);
    const base = G3.build(b => {
      const P = plot(b, R, 1.6, 1.6, { tufts: 8, peb: 6, skip: (x, z) => Math.hypot(x, z) < .6 });
      // cobbled apron
      b.cyl(.62, .62, .02, '#b9ad94', 12, { y: P });
      // round stone wall in courses
      const r = .44, H = .42, y = P + .02;
      b.cyl(r - .02, r - .02, H, sh(C.stone, .7), 12, { y });
      b.cyl(r - .01, r - .01, H, sh(C.stone, .8), 12, { y, open: 1 });
      for (let i = 0; i < 4; i++) for (let k = -2; k < 9; k++) { const a = k * TAU / 12 + (i % 2) * PI / 12; b.save().rotY(a).tr(0, 0, r - .015); stud(b, 0, y + i * H / 4 + .008, 2 * r * Math.sin(PI / 12) * .96, H / 4 - .016, .03 + R() * .015, vr(R, C.stone, .16)); b.restore(); }
      b.cyl(r + .05, r + .05, .05, sh(C.stone, 1.08), 12, { y: y + H, open: 1 });
      b.cyl(r + .05, r - .06, .001, sh(C.stone, 1.08), 12, { y: y + H + .05, open: 1 });
      // dark water inside with a glint
      b.cyl(r - .07, r - .07, .01, '#1e5a7a', 12, { y: y + H - .12 });
      b.cyl(.08, .08, .002, '#8fd4f4', 6, { y: y + H - .108, em: .5 });
      // two posts + little shingled roof (ridge along the screen diagonal)
      at(b, 0, y, 0, () => {
        b.rotY(PI / 4 + .55);
        for (const s of [-1, 1]) at(b, s * (r + .02), 0, 0, () => { b.box(.07, .95, .07, C.woodD); b.box(.11, .06, .11, C.woodD, { y: H }); });
        // crossbeam, windlass with rope
        b.box(r * 2 + .16, .05, .05, C.woodD, { y: .9 });
        at(b, 0, .66, 0, () => { b.rotZ(PI / 2); b.cyl(.045, .045, r * 2 + .06, C.wood, 7, { y: -(r + .03) }); b.cyl(.052, .052, .14, '#d8c08a', 7, { y: -.07 }); });
        at(b, r + .07, .66, 0, () => { b.box(.03, .03, .16, C.iron, { y: -.015 }); at(b, 0, 0, .08, () => b.box(.12, .03, .03, C.iron, { y: -.015 })); });
        b.box(.012, .1, .012, '#d8c08a', { y: .58 });
        // bucket hanging on the rope
        at(b, 0, .46, 0, () => { b.cyl(.075, .09, .12, C.wood, 8); b.cyl(.092, .092, .02, C.iron, 8, { y: .02, open: 1 }); b.cyl(.08, .08, .02, C.iron, 8, { y: .09, open: 1 }); b.box(.17, .01, .01, C.iron, { y: .14 }); });
        // roof
        at(b, 0, .95, 0, () => {
          b.gable(r * 2 + .44, .74, .42, '#b8543a', { side: '#8a5a32', c2: '#a04a32' });
          for (let i = 0; i < 4; i++) for (const s of [-1, 1]) at(b, 0, .045 + i * .095, s * (.33 - i * .083), () => b.box(r * 2 + .46, .022, .025, sh('#b8543a', .8)));
          b.box(r * 2 + .52, .05, .06, C.woodD, { y: .4 });
          for (const s of [-1, 1]) at(b, s * (r + .22), 0, 0, () => { b.save().rotX(.0); b.box(.03, .03, .78, C.woodD, { y: -.01 }); b.restore(); });
        });
      });
      // spare bucket on the apron + flowers
      at(b, .55, P, .42, () => { b.rotZ(.15); b.cyl(.075, .09, .12, C.wood, 8); b.cyl(.092, .092, .02, C.iron, 8, { y: .03, open: 1 }); b.cyl(.07, .07, .002, '#5ab0e0', 8, { y: .1 }); });
      bush(b, R, -.62, .5, P, .8, ['#e85a8a', '#ffffff']);
      bush(b, R, .58, -.6, P, .75, ['#f2c230']);
      at(b, -.6, P, -.55, () => { b.cyl(.07, .07, .2, C.woodD, 6); });
    });
    return { base, h: 1.75 };
  };

  /* ================= STONE ARCH (2×2) ================= */
  HB3D.d_arch = () => {
    const R = rng(64);
    const base = G3.build(b => {
      const P = plot(b, R, 1.84, 1.84, { tufts: 8, peb: 0 });
      // path of flagstones running under the arch (toward the viewer)
      at(b, 0, P, 0, () => { b.rotY(-PI / 4); for (let i = 0; i < 6; i++) at(b, (R() - .5) * .1, 0, -1.05 + i * .42, () => { b.rotY(R() * .6); b.fbox(.36, .3, .32, .26, .03, vr(R, '#c4b89c', .14)); }); });
      at(b, 0, P, 0, () => {
        b.rotY(PI / 4);
        const span = .95, pw = .3, ph = .95;
        for (const s of [-1, 1]) at(b, s * span, 0, 0, () => {
          b.cbox(pw + .1, .12, pw + .1, sh(C.stone, .85), .03);
          // pillar made of offset blocks
          for (let i = 0; i < 5; i++) at(b, (i % 2 - .5) * .02, .12 + i * (ph - .12) / 5, 0, () => b.cbox(pw - (i % 2) * .03, (ph - .12) / 5 - .01, pw - .02, vr(R, C.stone, .12), .02));
          b.cbox(pw + .08, .08, pw + .08, sh(C.stone, 1.08), .02, { y: ph });
          // ivy climbing on the left pillar
          if (s < 0) for (let i = 0; i < 9; i++) at(b, (R() - .5) * .25, .15 + i * .11, pw / 2 + .01, () => { b.rotZ(R() * 3); b.box(.08, .06, .02, i % 2 ? C.leaf : C.leaf2); });
        });
        // voussoirs around a semicircle, keystone in the middle
        const n = 9, r0 = span - pw / 2 + .02, r1 = span + pw / 2 - .02, cy = ph + .08;
        for (let i = 0; i < n; i++) {
          const a0 = PI - i * PI / n, a1 = PI - (i + 1) * PI / n, am = (a0 + a1) / 2, k = i === (n - 1) / 2;
          const col = k ? sh(C.stone, 1.15) : vr(R, C.stone, .12), rr1 = k ? r1 + .06 : r1, d = k ? .32 : .28;
          const p = (a, r, z) => [Math.cos(a) * r, cy + Math.sin(a) * r, z];
          const g0 = .012;
          const A0 = a0 - g0, A1 = a1 + g0;
          // front, back, inner, outer, sides
          b.quad(p(A0, r0, d / 2), p(A1, r0, d / 2), p(A1, rr1, d / 2), p(A0, rr1, d / 2), col);
          b.quad(p(A1, r0, -d / 2), p(A0, r0, -d / 2), p(A0, rr1, -d / 2), p(A1, rr1, -d / 2), sh(col, .9));
          b.quad(p(A0, r0, -d / 2), p(A1, r0, -d / 2), p(A1, r0, d / 2), p(A0, r0, d / 2), sh(col, .8));
          b.quad(p(A1, rr1, -d / 2), p(A0, rr1, -d / 2), p(A0, rr1, d / 2), p(A1, rr1, d / 2), sh(col, 1.05));
          b.quad(p(A0, r0, -d / 2), p(A0, r0, d / 2), p(A0, rr1, d / 2), p(A0, rr1, -d / 2), sh(col, .92));
          b.quad(p(A1, r0, d / 2), p(A1, r0, -d / 2), p(A1, rr1, -d / 2), p(A1, rr1, d / 2), sh(col, .92));
          if (k) at(b, 0, cy + rr1 - .14, d / 2 + .002, () => { b.save().rotZ(PI / 4); b.box(.1, .1, .02, C.gold, { y: -.05 }); b.restore(); b.box(.04, .04, .03, C.ruby, { y: -.02, em: .3 }); });
        }
        // a hanging bell under the keystone
        at(b, 0, cy + r0 - .02, 0, () => { b.box(.012, .12, .012, C.iron, { y: -.12 }); b.cyl(.07, .035, .1, C.dgold, 8, { y: -.22 }); b.sphere(.02, C.iron, 4, { cy: -.23 }); });
        // ivy trailing over the top
        for (let i = 0; i < 10; i++) { const a = PI * (.55 + R() * .4); at(b, Math.cos(a) * (r1 + .01), cy + Math.sin(a) * (r1 + .01), (R() - .5) * .25, () => { b.rotZ(R() * 3); b.box(.09, .06, .06, i % 2 ? C.leaf : C.leaf2); }); }
        for (let i = 0; i < 3; i++) at(b, -.6 + i * .08, cy + .55 - i * .1, .15, () => b.box(.045, .045, .045, FL[i]));
      });
      // flowers at the pillar feet
      bush(b, R, -.25, .75, P, .7, ['#ffffff', '#e85a8a']);
      bush(b, R, .75, -.25, P, .7, ['#f2c230', '#c86ad8']);
    });
    return { base, h: 2.1 };
  };

  /* ================= HERO STATUE (2×2): lv 1 knight, 2 ranger, 3 mage, 4 crowned founder ================= */
  HB3D.d_statue = (lv) => {
    lv = Math.max(1, Math.min(4, lv | 0));
    const R = rng(500 + lv);
    const M = '#ece6da', M2 = '#d9d2c4', M3 = '#c4bcac', G = C.gold;
    const base = G3.build(b => {
      const P = plot(b, R, 1.84, 1.84, { tufts: 10, peb: 6, rim: '#9a968c' });
      // octagonal stepped plinth
      let y = P;
      for (const [r, h] of [[.8, .09], [.64, .09], [.46, .3]]) { b.cyl(r, r, h, vr(R, '#bdb7aa', .05), 8, { y, rot: PI / 8 }); y += h; }
      b.cyl(.5, .5, .05, '#cfc9bc', 8, { y, rot: PI / 8 });
      b.cyl(.505, .505, .02, G, 8, { y: y - .01, rot: PI / 8, open: 1 });
      y += .05;
      // gold name plaque facing the viewer + laurel sprigs
      at(b, 0, P + .22, 0, () => { b.rotY(PI / 4); at(b, 0, 0, .42, () => { stud(b, 0, 0, .3, .13, .03, G); stud(b, 0, .05, .18, .02, .035, '#8a6a1a'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) at(b, s * (.18 + i * .02), .02 + i * .035, .02, () => { b.rotZ(s * (.6 - i * .3)); b.box(.05, .025, .02, '#6a9e3a'); }); }); });
      // flowers and a wreath left on the steps
      bush(b, R, .55, .38, P + .09, .55, ['#e85a8a']); bush(b, R, .38, .55, P + .09, .5, ['#ffffff', '#f2c230']);
      at(b, -.52, P + .19, .42, () => { b.rotY(PI / 4); b.rotX(-1.2); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; at(b, Math.cos(a) * .08, 0, Math.sin(a) * .08, () => b.box(.05, .03, .03, k % 2 ? '#5f9e3a' : '#78b04a')); } b.box(.05, .04, .04, C.red); });
      // ---- the figure: faces the viewer (local +Z), local +X = screen right ----
      at(b, 0, y, 0, () => {
        b.rotY(PI / 4); b.sc(1.28, 1.28, 1.28);
        const robe = lv === 3 || lv === 4;
        // legs + boots
        if (!robe) for (const sx of [-1, 1]) at(b, sx * .075, 0, 0, () => { b.cbox(.11, .07, .15, M3, .02, { y: 0 }); b.fbox(.1, .11, .09, .1, .3, M2, { y: .06 }); });
        else b.fbox(.42, .34, .3, .2, .4, M2, { y: 0, sides: [M3, M2, M, M2] });
        // torso + belt
        b.fbox(.27, .17, .32, .19, .3, M, { y: .32 });
        b.cyl(.145, .145, .04, lv === 1 ? G : M3, 8, { y: .34, open: 1 });
        at(b, 0, .34, .1, () => b.box(.05, .045, .02, G));
        // cloak hanging at the back
        at(b, 0, .1, -.11, () => b.fbox(.36, .04, .3, .04, .52, M3));
        // neck + head
        b.cyl(.045, .05, .06, M, 6, { y: .62 });
        b.sphere(.095, M, 8, { cy: .76 });
        if (lv === 1) {
          // KNIGHT: great helm with red plume, round shield, sword raised to the sky
          b.cyl(.105, .1, .14, M2, 8, { y: .68 }); b.sphere(.105, M2, 8, { cy: .82, sy: .6 });
          at(b, 0, .76, .1, () => { b.box(.14, .022, .012, '#4a4640'); b.box(.022, .07, .012, '#4a4640', { y: -.05 }); });
          for (let k = 0; k < 5; k++) at(b, 0, .9 + k * .015 - (k > 2 ? (k - 2) * .03 : 0), -k * .035, () => b.sphere(.045 - k * .004, C.red, 5, { cy: 0 }));
          for (const sx of [-1, 1]) at(b, sx * .18, .58, 0, () => b.sphere(.075, M2, 6, { cy: 0, sy: .75 }));
          at(b, -.19, .57, 0, () => { b.rotZ(-.15); b.box(.075, -.24, .075, M); });
          at(b, -.24, .42, .1, () => { b.rotY(-.25); b.rotX(PI / 2); b.cyl(.17, .17, .04, M2, 10, { y: -.02 }); b.cyl(.13, .13, .05, C.team, 10, { y: -.025 }); b.cyl(.05, .05, .07, G, 6, { y: -.035 }); });
          at(b, .19, .58, 0, () => { b.rotZ(-.25); b.box(.075, .28, .075, M); });
          at(b, .27, .86, 0, () => { b.rotZ(-.25); b.box(.05, .08, .05, '#8a6a3a'); b.box(.2, .035, .05, G, { y: .08 }); b.fbox(.06, .02, .015, .01, .6, '#f6f6f2', { y: .11, sides: ['#dadad4', '#f6f6f2', '#ffffff', '#e8e8e2'] }); b.sphere(.03, G, 5, { cy: -.02 }); });
        } else if (lv === 2) {
          // RANGER: hood up, bow drawn to the side, quiver of arrows
          b.sphere(.11, M2, 8, { cy: .78, sy: 1.05 }); at(b, 0, .86, -.04, () => b.cyl(.08, 0, .14, M2, 6));
          at(b, 0, .76, .06, () => b.sphere(.07, M, 6, { cy: 0 }));
          at(b, .02, .6, -.13, () => b.sphere(.08, M3, 6, { cy: 0, sy: .5 }));
          at(b, .08, .32, -.14, () => { b.rotZ(-.35); b.cyl(.055, .06, .4, '#9a6a3a', 7); for (let i = 0; i < 4; i++) at(b, (i - 1.5) * .025, .4, 0, () => { b.box(.012, .1, .012, C.woodL); b.box(.035, .05, .006, C.white, { y: .06 }); }); });
          // bow arm straight out to the left, bow held upright
          at(b, -.17, .6, 0, () => { b.rotZ(PI / 2 - .05); b.box(.07, .3, .07, M); });
          at(b, -.48, .6, .02, () => {
            const seg = 8; let px = 0, py = -.32;
            for (let i = 0; i <= seg; i++) { const t = i / seg, yy = -.32 + t * .64, xx = .1 * Math.sin(t * PI) - .1; at(b, xx, yy, 0, () => b.box(.035, .085, .035, i === 4 ? G : '#a8743f', { y: -.04 })); px = xx; }
            b.box(.006, .64, .006, '#f4f1ea', { y: -.32 });
          });
          // draw arm pulling the string back to the chest
          at(b, .16, .6, 0, () => { b.rotZ(PI / 2 + .3); b.box(.07, .22, .07, M); });
          at(b, -.48, .6, .02, () => { at(b, .26, 0, 0, () => { b.rotZ(PI / 2); b.box(.014, .58, .014, C.woodL, { y: -.29 }); }); at(b, -.05, 0, 0, () => { b.rotZ(PI / 2); b.fbox(.04, .02, 0, 0, .06, '#9aa0a8'); }); });
        } else if (lv === 3) {
          // MAGE: wide-brimmed pointed hat, long beard, flowing robe, staff with a glowing orb
          b.fbox(.3, .2, .24, .15, .28, M2, { y: .34, sides: [M3, M2, M2, M2] });
          b.cyl(.2, .195, .025, M2, 10, { y: .84 }); b.cyl(.115, .03, .32, M2, 8, { y: .86 });
          at(b, 0, 1.17, -.01, () => { b.rotX(-.8); b.cyl(.03, 0, .12, M2, 5); });
          at(b, 0, .86, 0, () => b.cyl(.118, .118, .03, G, 8, { open: 1 }));
          at(b, 0, .72, .075, () => { b.sc(1, -1, 1); b.fbox(.14, .05, .0, .0, .3, '#fbf8f0'); });
          at(b, 0, .77, .09, () => b.box(.12, .022, .02, '#fbf8f0'));
          for (let k = 0; k < 3; k++) at(b, 0, .08 + k * .1, .135 - k * .012, () => b.box(.03, .03, .02, G));
          // wide sleeves
          at(b, -.17, .6, 0, () => { b.rotZ(.25); b.rotX(-.5); b.cyl(.05, .075, -.26, M2, 6); });
          at(b, .17, .6, 0, () => { b.rotX(-.7); b.cyl(.05, .075, -.24, M2, 6); });
          at(b, .22, 0, .16, () => { b.cyl(.022, .028, 1.1, '#b89a6a', 6); for (let k = 0; k < 3; k++) at(b, 0, 1.05, 0, () => { b.rotY(k * TAU / 3); b.rotZ(.45); b.box(.015, .14, .015, G); }); b.cyl(.045, .03, .06, G, 6, { y: 1.06 }); b.sphere(.075, '#ff7a3a', 8, { cy: 1.2, em: .85 }); });
        } else {
          // FOUNDER (no hero yet): crowned figure holding a gold scepter and a book
          b.cyl(.085, .1, .07, G, 8, { y: .84 }); for (let k = 0; k < 6; k++) at(b, Math.cos(k * TAU / 6) * .09, .91, Math.sin(k * TAU / 6) * .09, () => b.cyl(.022, 0, .06, G, 4));
          at(b, 0, .78, .07, () => { b.sc(1, -1, 1); b.fbox(.12, .05, .03, .03, .12, '#f4f0e6'); });
          at(b, .18, .58, 0, () => { b.rotX(-.9); b.box(.075, -.24, .075, M); });
          at(b, .2, .44, .22, () => { b.cyl(.02, .02, .55, G, 6, { y: -.15 }); b.sphere(.045, G, 6, { cy: .42 }); b.box(.02, .1, .02, C.ruby, { y: .45, em: .3 }); });
          at(b, -.18, .58, 0, () => { b.rotX(-.7); b.box(.075, -.22, .075, M); });
          at(b, -.18, .45, .17, () => { b.rotX(-.4); b.box(.16, .03, .12, '#8a3a2a'); b.box(.15, .025, .11, C.cream, { y: .01 }); });
        }
      });
    });
    return { base, h: 2.1 };
  };

  /* ================= FOUNTAIN (2×2) ================= */
  HB3D.d_fountain = () => {
    const R = rng(808);
    let topY = 1;
    const base = G3.build(b => {
      const P = plot(b, R, 1.84, 1.84, { fill: '#c4b89c', rim: C.stone2, peb: 0, tufts: 0 });
      // cobbled square
      for (let i = 0; i < 10; i++) { const a = R() * TAU, r = .78 + R() * .1; at(b, Math.max(-.82, Math.min(.82, Math.cos(a) * r)), P, Math.max(-.82, Math.min(.82, Math.sin(a) * r)), () => { b.rotY(R() * 2); b.fbox(.12, .1, .1, .08, .02, vr(R, '#d4c8ac', .12)); }); }
      // octagonal basin
      const br = .74, bh = .26, y = P;
      b.cyl(br, br, bh, sh(C.marble2, .9), 8, { y, rot: PI / 8 });
      for (let k = 0; k < 8; k++) { b.save().rotY(k * TAU / 8).tr(0, 0, br * Math.cos(PI / 8) - .01); b.cbox(2 * br * Math.sin(PI / 8) * .96, bh - .02, .06, vr(R, C.marble2, .06), .015, { y }); stud(b, 0, .08, .2, .08, .035, '#c8c0b0'); b.restore(); }
      b.cyl(br + .05, br + .05, .06, C.marble, 8, { y: y + bh, rot: PI / 8, open: 1 });
      b.cyl(br + .05, br - .06, .001, C.marble, 8, { y: y + bh + .06, rot: PI / 8, open: 1 });
      // water surface + coins + lily pads
      b.cyl(br - .06, br - .06, .01, C.water, 8, { y: y + bh - .04, rot: PI / 8, em: .15 });
      for (let i = 0; i < 5; i++) { const a = R() * TAU, r = .3 + R() * .3; at(b, Math.cos(a) * r, y + bh - .03, Math.sin(a) * r, () => b.cyl(.028, .028, .006, C.gold, 5, { em: .2 })); }
      for (const [a, r] of [[.6, .5], [2.2, .55], [4.3, .48]]) at(b, Math.cos(a) * r, y + bh - .025, Math.sin(a) * r, () => { b.cyl(.07, .07, .008, '#4f9e34', 7); if (a < 1) b.sphere(.03, '#ff8ab0', 5, { cy: .02, sy: .7 }); });
      // central column with a lower bowl
      b.cyl(.16, .12, .5, C.marble, 8, { y: y + bh - .04 });
      const by = y + bh + .44;
      b.cyl(.12, .42, .12, C.marble, 10, { y: by });
      b.cyl(.43, .43, .04, sh(C.marble, 1.02), 10, { y: by + .12, open: 1 });
      b.cyl(.38, .38, .01, C.water, 10, { y: by + .1, em: .2 });
      // upper bowl + finial
      b.cyl(.06, .06, .3, C.marble, 6, { y: by + .12 });
      const uy = by + .42;
      b.cyl(.05, .22, .08, C.marble, 8, { y: uy });
      b.cyl(.22, .22, .03, sh(C.marble, 1.02), 8, { y: uy + .08, open: 1 });
      b.cyl(.19, .19, .01, C.water, 8, { y: uy + .07, em: .25 });
      b.cyl(.05, .03, .14, C.gold, 6, { y: uy + .08 }); b.sphere(.04, C.gold, 6, { cy: uy + .24 });
      topY = uy + .26;
      // four little fish spouts on the column feeding the basin
      for (let k = 0; k < 4; k++) at(b, 0, y + bh + .18, 0, () => { b.rotY(k * PI / 2 + PI / 4); at(b, 0, 0, .16, () => { b.rotX(.4); b.cyl(.045, .03, .1, C.gold, 6); b.sphere(.04, C.gold, 5, { cy: 0 }); b.box(.012, .012, .012, '#222', { y: .03 }); }); });
      // planters at two corners
      for (const [x, z] of [[.75, .75], [-.75, -.75]]) at(b, x, P, z, () => { b.cbox(.2, .14, .2, '#c0673a', .02); b.box(.16, .02, .16, C.soil, { y: .13 }); b.sphere(.1, C.leaf2, 6, { cy: .2 }); for (let i = 0; i < 3; i++) at(b, Math.cos(i * 2.1) * .07, .26, Math.sin(i * 2.1) * .07, () => b.box(.045, .045, .045, ['#e85a8a', '#ffffff', '#f2c230'][i])); });
    });
    // falling water (rotates slowly so the sheets shimmer), with droplet rings on the basin
    const spin = G3.build(b => {
      const W1 = '#9edcff', W2 = '#cfeeff';
      // sheet off the upper bowl
      for (let k = 0; k < 12; k++) { const a = k * TAU / 12; b.save().rotY(a).tr(0, 0, .205); b.quad([-.055, -.03, 0], [.055, -.03, 0], [.05, .38, 0], [-.05, .38, 0], k % 2 ? W1 : W2, .35); b.restore(); }
      // sheet off the lower bowl
      for (let k = 0; k < 16; k++) { const a = k * TAU / 16 + .1; b.save().rotY(a).tr(0, 0, .425); b.quad([-.075, -.6, .03], [.075, -.6, .03], [.08, 0, 0], [-.08, 0, 0], k % 2 ? W2 : W1, .35); b.restore(); }
      // droplets
      for (let k = 0; k < 12; k++) { const a = k * TAU / 12; at(b, Math.cos(a) * .5, -.56 + (k % 3) * .05, Math.sin(a) * .5, () => b.box(.035, .035, .035, W2, { em: .5 })); }
      // ripple rings
      b.cyl(.5, .5, .008, '#d8f2ff', 14, { y: -.6, em: .3, open: 1 });
      b.cyl(.6, .6, .008, '#d8f2ff', 14, { y: -.605, em: .25, open: 1 });
    });
    // fish-spout arcs + the top jet (pulses)
    const jet = G3.build(b => {
      b.cyl(.03, .015, .22, '#cfeeff', 6, { em: .5 });
      b.sphere(.04, '#e8f8ff', 5, { cy: .24, em: .6 });
      for (let k = 0; k < 4; k++) { b.save().rotY(k * PI / 2 + .3).tr(0, .2, .06); b.box(.03, .03, .03, '#cfeeff', { em: .5 }); b.restore(); }
    });
    const lowY = P0() + .26 + .44 + .12; // = .915 // lower bowl rim height
    return { base, water: spin, waterY: lowY + .02, waterV: .7, jet, jetY: topY, h: topY + .4 };
    function P0() { return .095; }
  };

  /* ================= TROPHY PEDESTAL (1×1) ================= */
  HB3D.d_trophy = () => {
    const R = rng(1234);
    let cy = 1;
    const base = G3.build(b => {
      const P = plot(b, R, .9, .9, { rim: '#8f8b82', fill: '#c8433a', peb: 0, tufts: 0 });
      // velvet carpet with gold edge
      b.box(.72, .012, .72, C.gold, { y: P });
      b.box(.68, .014, .68, '#a8282a', { y: P + .002 });
      // fluted marble column
      let y = P + .02;
      b.cbox(.42, .1, .42, C.marble2, .025, { y }); y += .1;
      b.cbox(.34, .06, .34, C.marble, .02, { y }); y += .06;
      b.cyl(.13, .13, .5, C.marble, 12, { y });
      for (let k = 0; k < 12; k++) { b.save().rotY(k * TAU / 12).tr(0, 0, .128); b.box(.022, .48, .012, '#cfc8ba', { y: y + .01 }); b.restore(); }
      for (const yy of [.04, .46]) b.cyl(.15, .15, .03, C.gold, 12, { y: y + yy, open: 1 });
      y += .5;
      b.cbox(.36, .06, .36, C.marble, .02, { y }); y += .06;
      // gold star plaque on the front
      at(b, 0, P + .14, 0, () => { b.rotY(PI / 4); at(b, 0, 0, .21, () => { for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + PI / 2; b.tri([0, .05, .01], [Math.cos(a) * .045, .05 + Math.sin(a) * .045, .01], [Math.cos(a + .4) * .02, .05 + Math.sin(a + .4) * .02, .01], C.gold); b.tri([0, .05, .01], [Math.cos(a - .4) * .02, .05 + Math.sin(a - .4) * .02, .01], [Math.cos(a) * .045, .05 + Math.sin(a) * .045, .01], C.gold); } }); });
      // velvet cushion with tassels
      b.cbox(.28, .06, .28, '#b8283a', .03, { y });
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) at(b, x * .14, y + .03, z * .14, () => { b.cyl(.015, .025, .05, C.gold, 5, { y: -.05 }); });
      cy = y + .06;
      // laurel wreath leaning on the column
      at(b, .2, P + .02, .2, () => { b.rotY(PI / 4); b.rotX(-.25); for (let k = 0; k < 12; k++) { const a = k * TAU / 12; at(b, Math.cos(a) * .11, .12 + Math.sin(a) * .11, 0, () => { b.rotZ(a); b.box(.05, .025, .02, k % 2 ? '#5f9e3a' : '#78b04a'); }); } at(b, 0, .02, .01, () => b.box(.06, .05, .02, C.red)); });
      // two little velvet rope stanchions
      for (const [x, z] of [[-.34, .34], [.34, -.34]]) at(b, x, P, z, () => { b.cyl(.04, .03, .02, C.gold, 6); b.cyl(.012, .012, .26, C.gold, 5); b.sphere(.025, C.gold, 5, { cy: .27 }); });
    });
    // gold cup slowly turning on its cushion
    const spin = G3.build(b => {
      b.cyl(.09, .07, .03, C.dgold, 8);
      b.cyl(.02, .025, .14, C.gold, 6, { y: .03 });
      b.sphere(.035, C.gold, 6, { cy: .12 });
      b.cyl(.04, .14, .17, C.gold, 10, { y: .14, top: '#7a5a10' });
      b.cyl(.14, .145, .02, C.lgold, 10, { y: .31, open: 1 });
      for (const s of [-1, 1]) at(b, s * .15, .25, 0, () => { for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI / 4; at(b, s * Math.cos(a) * .06, Math.sin(a) * .06, 0, () => b.box(.025, .025, .025, C.gold)); } });
      at(b, 0, .22, .1, () => { b.rotX(-.3); b.box(.06, .06, .012, '#e0283c', { em: .3 }); });
    });
    return { base, spin, spinY: cy, spinV: .6, h: cy + .45 };
  };

  /* ================= GOLDEN DRAGON STATUE (2×2) ================= */
  HB3D.d_dragon = () => {
    const R = rng(4545);
    const G = C.gold;
    const base = G3.build(b => {
      const P = plot(b, R, 1.84, 1.84, { rim: '#8a7a6a', fill: '#7cc84a', tufts: 10, peb: 6 });
      // dark marble plinth with gold trim
      let y = P;
      b.cyl(.8, .8, .1, '#5a5560', 8, { y, rot: PI / 8 }); y += .1;
      b.cyl(.66, .62, .26, '#3e3a46', 8, { y, rot: PI / 8 });
      b.cyl(.67, .67, .03, G, 8, { y: y + .02, rot: PI / 8, open: 1 }); b.cyl(.63, .63, .03, G, 8, { y: y + .22, rot: PI / 8, open: 1 });
      y += .26;
      b.cyl(.64, .64, .04, '#5a5560', 8, { y, rot: PI / 8 }); y += .04;
      // ruby set in the plinth front
      at(b, 0, P + .23, 0, () => { b.rotY(PI / 4); at(b, 0, 0, .61, () => { b.save().rotZ(PI / 4); b.box(.07, .07, .03, C.ruby, { y: -.035, em: .45 }); b.restore(); for (const s of [-1, 1]) at(b, s * .15, 0, 0, () => b.box(.04, .04, .02, G, { y: -.02 })); }); });
      // coins and gems at the dragon's feet
      for (let i = 0; i < 9; i++) { const a = PI * (.05 + R() * .45), r = .38 + R() * .18; at(b, Math.cos(a) * r, y + R() * .02, Math.sin(a) * r, () => { b.rotX((R() - .5) * .5); b.cyl(.045, .045, .015, vr(R, G, .1), 5, { top: C.lgold }); }); }
      for (let i = 0; i < 3; i++) { const a = .2 + i * .55, r = .5; at(b, Math.cos(a) * r, y, Math.sin(a) * r, () => b.fbox(.06, .06, 0, 0, .08, ['#e0283c', '#3c9fe0', '#4fd06a'][i], { em: .35 })); }
      at(b, 0, y, 0, () => { b.rotY(PI / 4); b.sc(1.4, 1.4, 1.4); dragon(b); });
    });
    return { base, h: 2.0 };
  };
  function dragon(b) {
    // seated dragon facing the viewer (local +Z), wings raised; local +X = screen right
    const G = '#f2c230', G2 = '#e0a820', D = '#b8861a', L = '#ffe27a';
    // tail curling round the right side to the front
    const tail = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9, a = -PI * .55 + t * PI * 1.05, r = .3 + t * .12; tail.push([Math.cos(a) * r, .06 - t * .02, Math.sin(a) * r - .02, .1 - t * .065]); }
    tail.forEach(([x, yy, z, rr], i) => at(b, x, yy, z, () => { b.sphere(rr, i % 2 ? G : G2, 6, { cy: 0, sy: .8 }); if (i % 2 === 0 && i < 8) b.cyl(rr * .5, 0, rr * 1.1, D, 4, { y: rr * .5 }); }));
    { const [x, yy, z] = tail[9]; at(b, x, yy, z, () => { b.rotY(-.5); b.fbox(.12, .02, 0, 0, .14, D, { y: -.02 }); }); }
    // haunches + body + chest
    for (const sx of [-1, 1]) at(b, sx * .15, .12, -.08, () => { b.sphere(.12, G2, 7, { cy: 0, sy: .9 }); at(b, 0, -.12, .1, () => { b.box(.09, .04, .12, D); for (const cx of [-.03, 0, .03]) at(b, cx, 0, .06, () => b.cyl(.012, 0, .05, '#fff3c8', 4, { y: 0 })); }); });
    b.sphere(.2, G, 8, { cy: .24, sy: 1.15 });
    at(b, 0, .3, .1, () => b.sphere(.13, L, 7, { cy: 0, sy: 1.1 }));
    for (let k = 0; k < 4; k++) at(b, 0, .16 + k * .07, .2 + (k < 2 ? 0 : -(k - 1) * .02), () => b.box(.14 - k * .015, .03, .03, '#f6dc80'));
    // front legs
    for (const sx of [-1, 1]) at(b, sx * .1, 0, .16, () => { b.cyl(.04, .05, .26, G2, 6); b.box(.09, .04, .1, D, { y: 0 }); for (const cx of [-.03, 0, .03]) at(b, cx, .01, .06, () => b.cyl(.01, 0, .04, '#fff3c8', 4)); });
    // S-shaped neck
    const neck = [[0, .44, .04, .1], [0, .54, .08, .088], [0, .63, .08, .08], [0, .71, .06, .075], [0, .78, .07, .072]];
    neck.forEach(([x, yy, z, rr], i) => at(b, x, yy, z, () => { b.sphere(rr, i % 2 ? G2 : G, 7, { cy: 0 }); b.save().tr(0, rr * .4, -rr * .7); b.rotX(-.5); b.cyl(rr * .35, 0, rr * 1.1, D, 4); b.restore(); }));
    // head looking out at the viewer
    at(b, 0, .86, .1, () => {
      b.sphere(.09, G, 8, { cy: 0, sy: .9 });
      // snout + nostrils
      at(b, 0, -.02, .06, () => { b.fbox(.12, .12, .085, .08, .16, G2, { y: 0, sides: [G2, G2, L, G2] }); });
      at(b, 0, -.02, .06, () => { b.rotX(PI / 2); });
      at(b, 0, -.035, .1, () => { b.box(.11, .045, .14, G2); for (const s of [-1, 1]) at(b, s * .03, .045, .07, () => b.box(.018, .012, .018, '#5a3a10')); });
      // lower jaw (open) with fangs
      at(b, 0, -.07, .08, () => { b.rotX(.35); b.box(.1, .025, .13, D, { y: -.012 }); for (const s of [-1, 1]) at(b, s * .035, .012, .1, () => b.cyl(.012, 0, .035, '#fff8e0', 4)); });
      // ruby eyes with brows
      for (const s of [-1, 1]) at(b, s * .06, .025, .06, () => { b.sphere(.022, C.ruby, 5, { cy: 0, em: .95 }); b.box(.05, .015, .03, D, { y: .022 }); });
      // swept-back horns + ear frills
      for (const s of [-1, 1]) at(b, s * .05, .06, -.02, () => { b.rotX(-1.15); b.rotZ(-s * .35); b.cyl(.022, 0, .2, '#fff3c8', 5); });
      for (const s of [-1, 1]) at(b, s * .085, 0, -.03, () => { b.tri([0, .05, 0], [s * .11, .02, -.07], [0, -.05, 0], D); b.tri([0, -.05, 0], [s * .11, .02, -.07], [0, .05, 0], D); });
      // little crest
      for (let k = 0; k < 3; k++) at(b, 0, .07 - k * .02, -.04 - k * .04, () => b.cyl(.02, 0, .06, D, 4));
    });
    // big raised wings from the shoulders
    for (const s of [-1, 1]) at(b, s * .12, .42, -.1, () => {
      const p = (x, yy, z) => [s * x, yy, z];
      const sh0 = p(0, 0, 0), elbow = p(.2, .26, -.04), tip = p(.46, .44, -.02), f1 = p(.5, .2, -.03), f2 = p(.4, .02, -.03), f3 = p(.22, -.06, -.03);
      const bone = (a, c) => { const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]; b.quad(a, c, [c[0], c[1] + .025, c[2]], [a[0], a[1] + .025, a[2]], D); b.quad([a[0], a[1], a[2] - .02], [a[0], a[1] + .025, a[2] - .02], [c[0], c[1] + .025, c[2] - .02], [c[0], c[1], c[2] - .02], D); return m; };
      bone(sh0, elbow); bone(elbow, tip); bone(elbow, f1); bone(elbow, f2);
      const mem = [[elbow, tip, f1, '#ffd650'], [elbow, f1, f2, '#f4c440'], [elbow, f2, f3, '#ffd650'], [sh0, elbow, f3, '#f4c440']];
      for (const [a, c, d, col] of mem) { b.tri(a, c, d, col, .12); b.tri(a, d, c, col, .12); }
      at(b, tip[0], tip[1], tip[2], () => b.cyl(.02, 0, .07, '#fff3c8', 4));
    });
  }

  /* triangle counter for tests */
  HB3D.decoTris = (k, lv) => { const m = HB3D[k](lv || 1); let n = 0; for (const v of Object.values(m)) if (v && v.n) n += v.n / 3; return Math.round(n); };
})();
