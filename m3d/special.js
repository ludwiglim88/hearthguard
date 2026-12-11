/* Hearthguard — special buildings (Lighthouse, Healing Shrine, Market) + WX3D night-weather layer.
   Loaded AFTER extras2.js. Models follow village.js conventions: origin = footprint centre at ground,
   visible faces +Z (screen left) and +X (screen right). Optional parts read by drawB3:
   crystal/crystalY (bobbing, spinning), flag/flagPos (swaying), spin/spinY/spinV (rotating about Y). */
window.HB3D = window.HB3D || {};
(function () {
  const PI = Math.PI, TAU = PI * 2;
  const C = {
    grass: '#7cc84a', grass2: '#6ab83c', stone: '#a9a59b', stone2: '#8f8b82', dstone: '#6f6b64', wood: '#a8743f', woodD: '#7a4f2a', woodL: '#c89a5e',
    roof: '#c8513c', gold: '#f2c230', dgold: '#c9971e', iron: '#4a4f5a', iron2: '#5d6370', mana: '#d23fd6', crystal: '#b78af7', cloth: '#c8322a',
    plaster: '#ecd3a0', glow: '#ffcf5e', leaf: '#4f9e34', leaf2: '#5fae3c', cream: '#f3e6c8', white: '#f4f1ea', red: '#c8382c', blue: '#3c7fc8',
    heal: '#5dff8a', heal2: '#b8ffc8', moss: '#7ab84a', rock: '#8c8a84', sea: '#3a8fc8'
  };
  const sh = (c, k) => {
    const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    return '#' + f(n >> 16) + f(n >> 8 & 255) + f(n & 255);
  };
  const rng = s => { s = (s * 9301 + 49297) % 233280 || 7; return () => { s = (s * 16807) % 2147483647; return (s % 100000) / 100000; }; };
  const vr = (R, c, a) => sh(c, 1 + (R() - .5) * (a || .12));
  const at = (b, x, y, z, fn) => { b.save().tr(x, y, z); fn(); b.restore(); };
  const FL = ['#e85a8a', '#f2c230', '#f07a3a', '#c86ad8', '#ffffff'];
  function faces(b, w, d, fn, both) {
    b.save().tr(0, 0, d / 2); fn(w, 0); b.restore();
    b.save().tr(w / 2, 0, 0).rotY(PI / 2); fn(d, 1); b.restore();
    if (both) { b.save().tr(0, 0, -d / 2).rotY(PI); fn(w, 2); b.restore(); b.save().tr(-w / 2, 0, 0).rotY(-PI / 2); fn(d, 3); b.restore(); }
  }
  function stud(b, x, y, w, h, dp, col, em) {
    const a = x - w / 2, c = x + w / 2, t = y + h;
    b.quad([a, y, dp], [c, y, dp], [c, t, dp], [a, t, dp], col, em);
    b.quad([a, t, dp], [c, t, dp], [c, t, 0], [a, t, 0], sh(col, 1.04), em);
  }
  function pad(b, R, w, d, o = {}) {
    const rim = o.rim || C.stone2, fill = o.fill || '#b9a98a';
    b.cbox(w, .1, d, sh(rim, .8), .03);
    b.box(w - .24, .06, d - .24, fill, { y: .1 });
    faces(b, w, d, (len) => {
      let x = -len / 2;
      while (x < len / 2 - .03) {
        const bw = Math.min(.3 + R() * .18, len / 2 - x);
        at(b, x + bw / 2, .07, -.02, () => stud(b, 0, 0, bw - .03, .12 + R() * .03, .04, vr(R, rim, .16)));
        x += bw;
      }
    }, true);
    if (o.cobble !== false) {
      const n = Math.round((w - .4) * (d - .4) * (o.dens || 1.6));
      for (let i = 0; i < n; i++) {
        const x = (R() - .5) * (w - .45), z = (R() - .5) * (d - .45);
        if (o.skip && o.skip(x, z)) continue;
        at(b, x, 0, z, () => { b.rotY(R() * 1.5); const a = .14 + R() * .12, c = .12 + R() * .1; b.fbox(a, c, a - .03, c - .03, .03, vr(R, o.cob || '#c4b89c', .14), { y: .15 }); });
      }
    }
    if (o.tufts) for (let i = 0; i < o.tufts; i++) {
      const s = R() * 4 | 0, t = (R() - .5) * .9, px = [w / 2 + .02, -w / 2 - .02][s & 1], pz = [d / 2 + .02, -d / 2 - .02][s >> 1];
      at(b, s < 2 ? px : t * w, 0, s < 2 ? t * d : pz, () => { b.cyl(.09, 0, .16, i % 2 ? C.grass2 : '#5fae35', 5); if (i % 3 === 0) b.box(.05, .05, .05, FL[i % 4], { y: .14 }); });
    }
    return .16;
  }
  function win(b, x, y, w, h, fc, o = {}) {
    b.save().tr(x, 0, 0);
    if (o.arch) { const r = w / 2 + .05; for (let i = 0; i < 4; i++) { const a0 = i / 4 * PI, a1 = (i + 1) / 4 * PI; b.tri([0, y + h, .035], [Math.cos(a0) * r, y + h + Math.sin(a0) * r, .035], [Math.cos(a1) * r, y + h + Math.sin(a1) * r, .035], fc); } }
    stud(b, 0, y - .05, w + .1, h + .1, .035, fc);
    b.quad([-w / 2, y, .037], [w / 2, y, .037], [w / 2, y + h, .037], [-w / 2, y + h, .037], o.glass || C.glow, o.em == null ? .4 : o.em);
    if (o.arch) { const r = w / 2; for (let i = 0; i < 4; i++) { const a0 = i / 4 * PI, a1 = (i + 1) / 4 * PI; b.tri([0, y + h, .038], [Math.cos(a0) * r, y + h + Math.sin(a0) * r, .038], [Math.cos(a1) * r, y + h + Math.sin(a1) * r, .038], o.glass || C.glow, o.em == null ? .4 : o.em); } }
    stud(b, 0, y, .03, h + (o.arch ? w / 2 : 0), .05, fc);
    b.restore();
  }
  function door(b, w, h, o = {}) {
    const fc = o.frame || C.dstone, dc = o.col || C.woodD;
    at(b, 0, h, 0, () => { b.rotX(PI / 2); b.cyl(w / 2 + .07, w / 2 + .07, .05, fc, 10, { y: -.03 }); });
    for (const s of [-1, 1]) at(b, s * (w / 2 + .035), 0, 0, () => b.box(.07, h, .08, fc));
    b.box(w, h, .06, dc);
    at(b, 0, h, 0, () => { b.rotX(PI / 2); b.cyl(w / 2, w / 2, .06, dc, 10, { y: -.02 }); });
    for (const yy of [.25, .65]) stud(b, 0, h * yy, w, .04, .045, C.iron);
    at(b, w * .28, 0, .04, () => b.box(.04, .04, .04, C.gold, { y: h * .45 }));
  }
  function barrel(b, x, z, y, s = 1, o = {}) {
    at(b, x, y, z, () => { b.sc(s, s, s); b.cyl(.13, .155, .17, o.col || C.wood, 8); b.cyl(.155, .13, .17, o.col || C.wood, 8, { y: .17 }); b.cyl(.16, .16, .03, C.iron, 8, { y: .05, open: 1 }); b.cyl(.16, .16, .03, C.iron, 8, { y: .26, open: 1 }); b.cyl(.12, .12, .01, o.top || C.woodD, 8, { y: .34 }); if (o.fill) b.cyl(.11, .11, .03, o.fill, 8, { y: .33, em: o.em || 0 }); });
  }
  function crate(b, R, x, z, y, s = .3, rot = 0) {
    at(b, x, y, z, () => { b.rotY(rot); b.cbox(s, s, s, vr(R, C.wood, .1), .02); faces(b, s, s, len => { stud(b, 0, .02, len + .02, .04, .03, C.woodD); stud(b, 0, s - .06, len + .02, .04, .03, C.woodD); b.save().rotZ(PI / 4); b.box(.04, s * 1.2, .025, C.woodD, { y: -s * .6 }); b.restore(); }); });
  }
  function sack(b, x, z, y, s = 1, col) {
    at(b, x, y, z, () => { b.sc(s, s, s); b.sphere(.14, col || '#d8c08a', 7, { cy: .12, sy: .9 }); b.cyl(.05, .07, .08, col || '#d8c08a', 6, { y: .22 }); b.cyl(.055, .055, .02, '#8a6a3a', 6, { y: .24 }); });
  }
  function crystal(b, x, y, z, s, col, em) {
    at(b, x, y, z, () => { b.fbox(s, s, 0, 0, s * 1.4, col, { em }); b.save().sc(1, -1, 1); b.fbox(s, s, 0, 0, s * .8, sh(col, .85), { em }); b.restore(); });
  }
  function lantern(b, x, z, y, h, o = {}) {
    at(b, x, y, z, () => { b.box(.06, h, .06, o.post || C.woodD); b.box(.22, .045, .045, o.post || C.woodD, { y: h - .05 }); at(b, .09, h - .25, 0, () => { b.box(.11, .14, .11, o.col || C.glow, { em: .8 }); b.fbox(.15, .15, .02, .02, .07, C.iron, { y: .14 }); b.box(.14, .025, .14, C.iron, { y: -.02 }); }); });
  }
  function pennant(b, x, y, z, col, h) {
    h = h || .4;
    at(b, x, y, z, () => { b.box(.03, h, .03, C.woodD); b.tri([.015, h - .02, 0], [.015, h - .18, 0], [.32, h - .1, 0], col); b.tri([.015, h - .18, 0], [.015, h - .02, 0], [.32, h - .1, 0], sh(col, .8)); b.sphere(.035, C.gold, 4, { cy: h + .02 }); });
  }
  function boulder(b, R, x, z, s, col) {
    at(b, x, 0, z, () => { b.rotY(R() * 3); b.fbox(s * 1.1, s * .95, s * .8, s * .7, s * .45, sh(col, .92), { sides: [sh(col, .85), col, sh(col, 1.06), sh(col, .9)], top: sh(col, 1.12) }); b.fbox(s * .78, s * .68, s * .35, s * .3, s * .25, col, { y: s * .45, top: sh(col, 1.15) }); });
  }
  function bush(b, R, x, z, s, flowers) {
    at(b, x, 0, z, () => { b.sphere(.17 * s, vr(R, C.leaf, .12), 7, { cy: .12 * s }); b.sphere(.13 * s, vr(R, C.leaf2, .12), 6, { cy: .2 * s }); at(b, .12 * s, 0, .05 * s, () => b.sphere(.11 * s, '#5fae35', 6, { cy: .08 * s })); if (flowers) for (let i = 0; i < 3; i++) at(b, Math.cos(i * 2.1) * .12 * s, .2 * s + (i % 2) * .05, Math.sin(i * 2.1) * .12 * s, () => b.box(.05, .05, .05, flowers[i % flowers.length])); });
  }
  // a segment of a cylinder wall made of studs (stone courses) on the visible half
  function roundCourses(b, R, r0, r1, y, h, col, rh) {
    const n = Math.max(1, Math.round(h / (rh || .2))), dh = h / n;
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, r = r0 + (r1 - r0) * t, k = 12;
      for (let j = -2; j <= k / 2 + 1; j++) {
        const a = j * TAU / k + (i % 2) * PI / k;
        b.save().rotY(a).tr(0, 0, r * .99); stud(b, 0, y + i * dh + .012, 2 * r * Math.sin(PI / k) * 1.02, dh - .024, .03 + R() * .012, vr(R, col, .14)); b.restore();
      }
    }
  }

  /* ================= LIGHTHOUSE (2×2) ================= */
  HB3D.lighthouse = (lv) => {
    lv = Math.max(1, Math.min(3, lv | 0));
    const R = rng(911 + lv * 31);
    const H = [1.55, 1.85, 2.15][lv - 1], r0 = .5, r1 = .33;
    const bands = lv === 1 ? [C.white, C.white, C.white, C.white, C.white] : [C.white, C.red, C.white, C.red, C.white, C.red];
    let lampY = 0;
    const base = G3.build(b => {
      const P = pad(b, R, 1.8, 1.8, { rim: C.rock, fill: '#a9a294', cob: '#bdb3a0', dens: 1.1, tufts: 5 });
      // sea rocks at the back corner + a few boulders
      boulder(b, R, -.62, -.6, .38, C.rock); boulder(b, R, -.25, -.74, .26, sh(C.rock, .9)); boulder(b, R, -.74, -.2, .24, sh(C.rock, 1.05));
      if (lv >= 2) boulder(b, R, .7, -.62, .22, C.rock);
      // octagonal stone plinth
      const pr = .64, ph = .28;
      b.cyl(pr, pr, ph, sh(C.stone, .72), 8, { y: P, rot: PI / 8 });
      for (let k = 0; k < 8; k++) { b.save().rotY(k * TAU / 8).tr(0, 0, pr * Math.cos(PI / 8) - .02); b.cbox(2 * pr * Math.sin(PI / 8) * .98, ph - .01, .08, vr(R, C.stone, .1), .02, { y: P }); b.restore(); }
      b.cyl(pr + .04, pr + .04, .05, sh(C.stone, .9), 8, { y: P + ph - .02, rot: PI / 8 });
      // tapered tower in painted bands
      let y = P + ph;
      const nb = bands.length, bh = H / nb;
      for (let i = 0; i < nb; i++) {
        const ra = r0 + (r1 - r0) * i / nb, rb = r0 + (r1 - r0) * (i + 1) / nb;
        b.cyl(ra, rb, bh, bands[i], 14, { y: y + i * bh });
        if (lv === 1) roundCourses(b, R, ra, rb, y + i * bh, bh, '#e9e4d8', .16);
      }
      // trim rings between bands (lv2+)
      if (lv >= 2) for (let i = 1; i < nb; i++) { const rr = r0 + (r1 - r0) * i / nb; b.cyl(rr + .015, rr + .015, .03, lv >= 3 ? C.gold : '#e8e2d6', 14, { y: y + i * bh - .015, open: 1 }); }
      // door (front +Z) with little porch roof
      at(b, 0, y, r0 - .02, () => { b.rotX(-.09); door(b, .26, .34, { frame: C.dstone }); });
      at(b, 0, y + .5, r0 + .02, () => { b.rotX(.5); b.box(.42, .03, .18, C.red, { y: 0 }); });
      lantern(b, .32, r0 + .05, y, .45, {});
      // spiral windows on the visible side
      const wins = [[PI * .32, .42], [PI * .12, .72], [PI * .42, 1.02], [PI * .2, 1.32]].slice(0, lv + 1);
      for (const [a, wy] of wins) { if (wy > H - .2) continue; const t = wy / H, rr = r0 + (r1 - r0) * t; b.save().rotY(a).tr(0, 0, rr - .01); win(b, 0, y + wy, .11, .17, C.dstone, { arch: 1 }); b.restore(); }
      y += H;
      // gallery deck + railing
      const gr = r1 + .2;
      b.cyl(r1 + .02, gr, .1, sh(C.stone, .85), 14, { y: y - .1 });
      b.cyl(gr, gr, .06, lv >= 3 ? C.dgold : C.iron2, 14, { y });
      for (let k = 0; k < 16; k++) { const a = k * TAU / 16; at(b, Math.cos(a) * (gr - .03), y + .06, Math.sin(a) * (gr - .03), () => b.box(.025, .17, .025, C.iron)); }
      b.cyl(gr - .02, gr - .02, .025, lv >= 3 ? C.gold : C.iron, 16, { y: y + .21, open: 1 });
      b.cyl(gr - .02, gr - .02, .02, C.iron, 16, { y: y + .13, open: 1 });
      // lantern room: frame + glowing core
      y += .06;
      const lr = r1 - .04, lh = .36;
      b.cyl(lr + .02, lr + .02, .05, C.iron, 10, { y });
      b.cyl(.15, .15, lh - .04, '#fff3b8', 10, { y: y + .05, em: 1 });
      b.sphere(.13, '#fffbe0', 8, { cy: y + .05 + lh / 2, em: 1 });
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + PI / 8; at(b, Math.cos(a) * lr, y + .05, Math.sin(a) * lr, () => b.box(.03, lh, .03, lv >= 3 ? C.dgold : C.iron)); }
      lampY = y + .05 + lh / 2;
      y += lh + .05;
      // roof dome
      b.cyl(lr + .1, lr + .09, .05, lv >= 3 ? C.gold : C.iron2, 12, { y });
      const rc = lv >= 3 ? C.gold : lv >= 2 ? C.red : C.iron2;
      b.cyl(lr + .08, .1, .26, rc, 12, { y: y + .05 });
      b.cyl(.1, 0, .14, sh(rc, .9), 8, { y: y + .31 });
      b.sphere(.05, C.gold, 6, { cy: y + .47 });
      // weather vane
      at(b, 0, y + .5, 0, () => { b.box(.015, .18, .015, C.iron); b.save().rotY(.6); b.box(.24, .03, .01, C.iron, { y: .13 }); b.tri([.12, .1, 0], [.12, .17, 0], [.2, .135, 0], C.gold); b.restore(); });
      // lv3: gold anchor emblem + flag pennants on the gallery
      if (lv >= 3) {
        at(b, 0, P + ph + .9, 0, () => { b.rotY(PI / 4); at(b, 0, 0, (r0 + (r1 - r0) * .45) - .005, () => { stud(b, 0, 0, .04, .26, .03, C.gold); stud(b, 0, .2, .16, .035, .03, C.gold); stud(b, 0, 0, .2, .04, .03, C.gold); }); });
        pennant(b, gr * .7, P + ph + H + .2, gr * .7, C.blue, .45);
      }
      // rope coil + oil barrels at the foot
      barrel(b, .62, .5, P, .9, { fill: '#3a2a1a' });
      if (lv >= 2) barrel(b, .48, .7, P, .8, {});
      at(b, -.1, P, .72, () => { for (let i = 0; i < 3; i++) b.cyl(.13 - i * .03, .13 - i * .03, .04, '#c8a870', 10, { y: i * .04, open: 0 }); });
      // anchor leaning on the plinth (front-right)
      at(b, .7, P, -.05, () => { b.rotZ(-.25); b.box(.04, .42, .04, C.iron); b.box(.22, .04, .04, C.iron, { y: .3 }); b.cyl(.04, .04, .03, C.iron, 6, { y: .42 }); at(b, 0, .02, 0, () => { b.rotZ(PI / 2); b.cyl(.025, .025, .28, C.iron, 5, { y: -.14 }); }); });
    });
    // rotating lamp shutters (drawB3 spins it about Y)
    const spin = G3.build(b => {
      for (const s of [0, PI]) { b.save().rotY(s).tr(0, 0, .2); b.box(.17, .24, .025, '#fffbe0', { y: -.12, em: 1 }); b.box(.21, .03, .04, '#8a6a2a', { y: .12 }); b.box(.21, .03, .04, '#8a6a2a', { y: -.15 }); b.restore(); }
      for (const s of [PI / 2, -PI / 2]) { b.save().rotY(s).tr(0, 0, .19); b.box(.2, .28, .03, '#2b2e36', { y: -.14 }); b.restore(); }
    });
    return { base, spin, spinY: lampY, spinV: 1.4, lampY, h: lampY };
  };

  /* ================= HEALING SHRINE (2×2) ================= */
  HB3D.shrine = (lv) => {
    lv = Math.max(1, Math.min(3, lv | 0));
    const R = rng(733 + lv * 19);
    let cy = 1;
    const base = G3.build(b => {
      const P = pad(b, R, 1.8, 1.8, { rim: '#8f9a84', fill: '#8fbf6a', cob: '#b7c49a', dens: .8, tufts: 8, skip: (x, z) => Math.hypot(x, z) < .62 });
      const sc = lv >= 3 ? '#d9d4c8' : lv >= 2 ? '#bdb7a8' : '#a9a59b';
      // two-tier round dais
      let y = P;
      for (const [r, h] of [[.72, .12], [.58, .12]]) {
        b.cyl(r, r, h, sh(sc, .75), 16, { y });
        for (let k = 0; k < 16; k++) { b.save().rotY(k * TAU / 16 + y * 3).tr(0, 0, r - .05); b.cbox(2 * r * Math.sin(PI / 16) * .94, h - .01, .12, vr(R, sc, .12), .02, { y }); b.restore(); }
        y += h;
      }
      b.cyl(.5, .5, .02, sh(sc, 1.1), 16, { y });
      // steps on the front
      at(b, 0, P, 0, () => { b.rotY(PI / 4); for (let i = 0; i < 2; i++) at(b, 0, 0, .74 - i * .12, () => b.cbox(.42 - i * .04, (i + 1) * .12, .16, vr(R, sc, .08), .02)); });
      // rune ring on the dais
      for (let i = 0; i < 12; i++) { if (i % 4 === 3) continue; b.save().rotY(i * TAU / 12).tr(0, 0, .44); b.box(.1, .015, .035, C.heal, { y: y + .015, em: .8 }); b.restore(); }
      // basin with glowing water
      b.cyl(.34, .3, .16, sh(sc, .9), 14, { y });
      b.cyl(.36, .36, .04, sh(sc, 1.08), 14, { y: y + .16, open: 1 });
      b.cyl(.3, .3, .03, '#6dffb0', 14, { y: y + .14, em: .85 });
      b.cyl(.12, .12, .02, '#d8ffe6', 10, { y: y + .17, em: 1 });
      // spout (small stone pillar in the basin)
      b.cyl(.07, .06, .2, sc, 6, { y: y + .1 }); b.sphere(.06, '#9dffc0', 6, { cy: y + .33, em: .9 });
      const top = y;
      // standing stones / pillars at the back arc (keeps the front open)
      const n = lv >= 2 ? 4 : 3, pr = .62;
      const angs = n === 4 ? [-PI * .5, -PI * .82, -PI * .18, PI * .85] : [-PI * .75, -PI * .25, PI * .75];
      const ph = lv >= 3 ? 1.05 : lv >= 2 ? .8 : .55;
      angs.forEach((a, i) => at(b, Math.cos(a) * pr, top, Math.sin(a) * pr, () => {
        b.rotY(-a);
        if (lv === 1) { b.rotZ(.05 * (i - 1)); b.fbox(.2, .14, .14, .09, ph, vr(R, C.stone2), { top: C.moss }); at(b, 0, 0, .07, () => stud(b, 0, ph * .45, .06, .12, .02, C.heal, .9)); }
        else {
          b.cbox(.2, .08, .2, sh(sc, .85), .02); b.cyl(.075, .065, ph - .16, sc, 8, { y: .08 });
          for (let k = 0; k < 4; k++) { const vy = .15 + k * (ph - .3) / 4; at(b, 0, vy, 0, () => { b.rotY(k * 1.3); b.box(.09, .06, .02, k % 2 ? C.leaf : C.leaf2, { y: 0 }); }); }
          b.cbox(.19, .08, .19, lv >= 3 ? C.gold : sh(sc, .85), .02, { y: ph - .08 });
          if (lv < 3) crystal(b, 0, ph + .02, 0, .09, C.heal, .7);
        }
      }));
      // lv3: open pavilion roof on the pillars
      if (lv >= 3) {
        const ry = top + ph, rr = .78;
        b.cyl(rr, rr, .08, C.gold, 12, { y: ry });
        b.cyl(rr - .02, .42, .2, '#f4f1ea', 12, { y: ry + .08 });
        b.cyl(.42, .16, .18, '#e8e3d8', 12, { y: ry + .28 });
        for (let k = 0; k < 12; k++) { b.save().rotY(k * TAU / 12).tr(0, 0, rr - .05); b.box(.04, .2, .02, C.heal, { y: ry + .08, em: .35 }); b.restore(); }
        b.cyl(.16, .02, .2, C.gold, 8, { y: ry + .46 }); b.sphere(.06, C.gold, 6, { cy: ry + .68 });
        cy = ry - .38;
      } else cy = top + (lv >= 2 ? .95 : .78);
      // healing herbs & flowers around
      bush(b, R, .7, .45, 1, ['#ffffff', '#e85a8a']); bush(b, R, .45, .72, .9, ['#f2c230']);
      if (lv >= 2) { bush(b, R, -.72, .62, .85, ['#c86ad8', '#ffffff']); bush(b, R, .74, -.6, .8); }
      // little green lanterns on posts
      if (lv >= 2) for (const [x, z] of [[.78, .78]]) at(b, x, P, z, () => { b.box(.05, .42, .05, C.woodD); b.box(.1, .12, .1, '#9dffb8', { y: .42, em: .8 }); b.fbox(.13, .13, .02, .02, .06, C.iron, { y: .54 }); });
    });
    const crystalM = G3.build(b => {
      const c = '#6dffa0';
      b.fbox(.2, .2, 0, 0, .3, c, { em: .75, sides: [c, sh(c, .85), sh(c, 1.1), sh(c, .9)] });
      b.save().sc(1, -1, 1); b.fbox(.2, .2, 0, 0, .2, sh(c, .8), { em: .75 }); b.restore();
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3; at(b, Math.cos(a) * .2, -.05, Math.sin(a) * .2, () => { b.fbox(.06, .06, 0, 0, .1, '#d8ffe6', { em: .9 }); b.save().sc(1, -1, 1); b.fbox(.06, .06, 0, 0, .06, '#b8ffcc', { em: .9 }); b.restore(); }); }
    });
    return { base, crystal: crystalM, crystalY: cy };
  };

  /* ================= MARKET (3×3) ================= */
  function awning(b, R, w, d, h, c1, c2, y) {
    // sloped striped canopy, high at the back (-z), low at the front (+z)
    const n = Math.max(4, Math.round(w / .17)), sw = w / n, L = Math.hypot(d, h), a = Math.atan2(h, d);
    at(b, 0, y + h / 2, 0, () => {
      b.rotX(a);
      for (let i = 0; i < n; i++) at(b, -w / 2 + (i + .5) * sw, 0, 0, () => b.box(sw + .004, .035, L, i % 2 ? c2 : c1, { y: -.0175 }));
    });
    // scalloped valance at the front
    at(b, 0, y, d / 2, () => { for (let i = 0; i < n; i++) at(b, -w / 2 + (i + .5) * sw, 0, .01, () => { b.tri([-sw / 2, 0, 0], [sw / 2, 0, 0], [0, -.1, 0], i % 2 ? c2 : c1); b.tri([sw / 2, 0, 0], [-sw / 2, 0, 0], [0, -.1, -.01], i % 2 ? c2 : c1); }); });
  }
  function stall(b, R, w, d, c1, c2, goods) {
    const ph = .62, ch = .3;
    // counter
    b.cbox(w, ch, .34, vr(R, C.wood, .08), .02, { y: 0 });
    at(b, 0, 0, .17, () => { for (let i = 0; i < Math.round(w / .16); i++) stud(b, -w / 2 + (i + .5) * w / Math.round(w / .16), .02, w / Math.round(w / .16) - .02, ch - .06, .02, vr(R, C.woodL, .12)); });
    b.box(w + .06, .04, .38, C.woodD, { y: ch });
    // posts
    for (const [x, z] of [[-w / 2, .15], [w / 2, .15], [-w / 2, -d + .15], [w / 2, -d + .15]]) at(b, x, 0, z, () => b.box(.06, z < 0 ? ph + .25 : ph, .06, C.woodD));
    // back shelf with goods
    at(b, 0, 0, -d + .2, () => { b.box(w - .1, .05, .2, C.woodD, { y: .42 }); for (let i = 0; i < 4; i++) at(b, -w / 2 + .18 + i * (w - .36) / 3, .47, 0, () => b.cyl(.045, .05, .14, ['#8a5ad8', '#3c9fc8', '#c8382c', '#f2c230'][i], 6, {})); });
    awning(b, R, w + .14, d + .18, .25, c1, c2, ph);
    at(b, 0, ch + .04, .02, goods);
  }
  function coins(b, R, x, z, y, n, s) {
    at(b, x, y, z, () => { s = s || 1; for (let i = 0; i < n; i++) { const a = R() * TAU, rr = R() * .12 * s, hh = (1 - rr / (.13 * s)) * .1 * s; at(b, Math.cos(a) * rr, hh * R(), Math.sin(a) * rr, () => { b.rotX((R() - .5) * .6); b.cyl(.05, .05, .018, vr(R, C.gold, .08), 7, { top: '#ffe27a' }); }); } b.cyl(.13 * s, .02, .08 * s, C.gold, 8, { top: '#ffe27a' }); });
  }
  function scale(b, R, x, z, y, s) {
    at(b, x, y, z, () => {
      b.sc(s, s, s);
      b.cbox(.26, .06, .26, C.woodD, .02); b.cyl(.03, .03, .55, C.dgold, 6, { y: .06 }); b.sphere(.05, C.gold, 6, { cy: .62 });
      b.save().tr(0, .58, 0).rotZ(.12); b.box(.62, .035, .035, C.dgold, { y: -.017 });
      for (const sx of [-1, 1]) at(b, sx * .29, 0, 0, () => {
        for (const [dx, dz] of [[.07, 0], [-.07, 0], [0, .07]]) { b.save().tr(dx * .5, -.12, dz * .5); b.box(.008, .24, .008, C.iron, { y: -.12 }); b.restore(); }
        at(b, 0, -.26, 0, () => { b.rotZ(-.12 * 0); b.cyl(.06, .12, .04, C.dgold, 10, {}); if (sx < 0) { for (let i = 0; i < 4; i++) at(b, (i % 2 - .5) * .07, .04 + (i >> 1) * .02, ((i >> 1) - .5) * .05, () => b.cyl(.035, .035, .015, C.gold, 6, { top: '#ffe27a' })); } else { b.sphere(.06, C.mana, 7, { cy: .1, em: .55 }); b.cyl(.045, 0, .08, C.mana, 6, { y: .14, em: .55 }); } });
      });
      b.restore();
    });
  }
  HB3D.market = (lv) => {
    lv = Math.max(1, Math.min(3, lv | 0));
    const R = rng(517 + lv * 23);
    let flagPos = null;
    const base = G3.build(b => {
      const P = pad(b, R, 2.8, 2.8, { fill: '#c9b48a', cob: '#d6c6a2', dens: 1.7, tufts: 6 });
      // stall 1 (back-left, facing +z)
      at(b, -.42, P, -.3, () => stall(b, R, 1.25, .72, C.red, C.cream, () => {
        for (let i = 0; i < 5; i++) at(b, -.45 + i * .12, 0, (i % 2) * .06 - .03, () => b.sphere(.06, ['#e8442a', '#f2a030', '#8fd04a', '#e8442a', '#f2c230'][i], 6, { cy: .06 }));
        at(b, .3, 0, 0, () => { b.cbox(.28, .1, .2, C.woodL, .02); for (let i = 0; i < 3; i++) at(b, -.08 + i * .08, .1, 0, () => b.sphere(.05, '#c8382c', 6, { cy: .04 })); });
      }));
      // stall 2 (right side, facing +x) at lv2+
      if (lv >= 2) at(b, .72, P, .1, () => { b.rotY(PI / 2); stall(b, R, 1.1, .6, C.blue, C.cream, () => {
        for (let i = 0; i < 3; i++) at(b, -.35 + i * .2, 0, 0, () => { b.rotZ(PI / 2); b.cyl(.06, .06, .18, ['#8a5ad8', '#3cb878', '#e85a8a'][i], 8, { y: -.09 }); });
        at(b, .32, 0, 0, () => { b.cyl(.07, .06, .12, '#cfe8ff', 6, {}); b.sphere(.05, C.mana, 6, { cy: .14, em: .6 }); });
      }); });
      // lv3: covered timber hall roof over the centre with gold trims
      if (lv >= 3) {
        const hy = 1.25;
        for (const [x, z] of [[-1.15, .95], [.95, .95], [-1.15, -1.15], [.95, -1.15]]) at(b, x, P, z, () => { b.cbox(.16, .1, .16, C.stone2, .02); b.box(.1, hy, .1, C.woodD, { y: .1 }); b.box(.13, .05, .13, C.gold, { y: hy * .7 }); });
        at(b, -.1, P + hy + .08, -.1, () => {
          b.box(2.3, .1, 2.3, C.woodD);
          // banded tile roof: alternating rows, gold eave, small cupola on top
          const rows = 5, rh = .11;
          for (let i = 0; i < rows; i++) { const w0 = 2.5 - i * .3, w1 = 2.5 - (i + 1) * .3 + .06, c = i % 2 ? '#38b088' : '#2f9d78'; b.fbox(w0, w0, w1, w1, rh + .02, c, { y: .1 + i * rh, top: sh(c, .85), sides: [sh(c, .82), c, sh(c, 1.08), sh(c, .9)] }); }
          b.box(2.56, .05, 2.56, C.gold, { y: .08 });
          const ty = .1 + rows * rh;
          b.box(1.0, .05, 1.0, C.dgold, { y: ty });
          for (const [x, z] of [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]]) at(b, x, ty, z, () => b.box(.07, .26, .07, C.woodD));
          b.box(.7, .2, .7, '#fff1c8', { y: ty + .04, em: .35 });
          b.fbox(1.05, 1.05, 0, 0, .38, '#38b088', { y: ty + .28, sides: ['#2a8a6a', '#38b088', '#44c098', '#2a8a6a'] });
          b.box(1.08, .04, 1.08, C.gold, { y: ty + .27 });
          b.sphere(.06, C.gold, 6, { cy: ty + .7 });
          b.cyl(.03, .03, .5, C.woodD, 5, { y: ty + .7 });
        });
        flagPos = [-.1, P + hy + .08 + 1.75, -.1];
      }
      // central balance (gold ⇄ mana) on a plinth
      at(b, .18, P, .62, () => { b.cbox(.42, .22, .42, C.stone, .03); b.box(.46, .04, .46, C.dgold, { y: .22 }); });
      scale(b, R, .18, .62, P + .26, lv >= 2 ? 1.15 : 1);
      // goods: crates, sacks, barrels, coin pile, mana jars
      crate(b, R, -1.05, .75, P, .3, .3); crate(b, R, -1.05, .75, P + .3, .24, .9);
      sack(b, -.62, 1.02, P, 1, '#d8c08a'); sack(b, -.85, 1.1, P, .85, '#c8b07a');
      barrel(b, .98, -.98, P, 1, { fill: '#f2c230', em: .2 });
      if (lv >= 2) { barrel(b, 1.08, 1.02, P, .9, { fill: C.mana, em: .5 }); coins(b, R, .72, 1.02, P, 10, 1); }
      if (lv >= 3) { coins(b, R, -.45, .58, P, 14, 1.3); crate(b, R, 1.08, -.55, P, .26, .2); }
      // lanterns and a hanging coin sign
      lantern(b, -1.2, 1.2, P, .75, {});
      if (lv >= 2) lantern(b, 1.22, .55, P, .75, {});
      at(b, -1.1, P, -.25, () => { b.box(.06, .95, .06, C.woodD); b.box(.42, .05, .05, C.woodD, { y: .9 }); at(b, .28, .62, 0, () => { b.box(.01, .22, .01, C.iron, { y: .06 }); b.rotY(PI / 4); b.cbox(.32, .24, .05, C.woodL, .015, { y: -.2 }); at(b, 0, -.08, .03, () => { b.rotX(PI / 2); b.cyl(.075, .075, .02, C.gold, 10, { y: -.01, top: '#ffe27a' }); }); }); });
      if (lv < 3) pennant(b, .2, P + .9, -1.15, lv >= 2 ? C.blue : C.red, .6);
    });
    const flag = lv >= 3 ? G3.build(b => {
      b.box(.03, .42, .05, C.woodD, { y: -.21 });
      at(b, .26, 0, 0, () => b.box(.48, .3, .02, C.gold, { y: -.15 }));
      b.tri([.5, .15, 0], [.5, -.15, 0], [.62, .15, 0], C.gold); b.tri([.5, -.15, 0], [.62, -.15, 0], [.55, 0, 0], C.gold);
      for (const zz of [.012, -.012]) at(b, .26, 0, zz, () => { b.rotX(PI / 2); b.cyl(.08, .08, .006, '#b8862a', 10, { y: -.003 }); });
    }) : null;
    return flag ? { base, flag, flagPos } : { base };
  };
})();

/* ================= WX3D: night weather in 3D (fog banks, snowfall, blood-moon embers, shrine pulses, lighthouse beams) ================= */
(function () {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  let M = null, t = 0, kind = 'calm', mood = 0, cx = 22, cz = 22;
  const flakes = [], fogs = [], embers = [], pulses = [];
  const CAP = { flakes: 70, fogs: 12, embers: 36, pulses: 6 };
  function meshes() {
    if (M || !window.G3 || !G3.ok || !G3.ok()) return M;
    const B = G3.build;
    const disc = (n) => B(b => { for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU; b.tri([0, 0, 0], [Math.cos(a0), 0, Math.sin(a0)], [Math.cos(a1), 0, Math.sin(a1)], '#ffffff', 1); } });
    const ring = (r0, n) => B(b => { for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU; b.quad([Math.cos(a0) * r0, 0, Math.sin(a0) * r0], [Math.cos(a0), 0, Math.sin(a0)], [Math.cos(a1), 0, Math.sin(a1)], [Math.cos(a1) * r0, 0, Math.sin(a1) * r0], '#ffffff', 1); } });
    M = {
      flake: B(b => { b.fbox(1, 1, 0, 0, .7, '#ffffff', { em: 1 }); b.save().sc(1, -1, 1); b.fbox(1, 1, 0, 0, .7, '#ffffff', { em: 1 }); b.restore(); }),
      fog: B(b => { // flat, lobed cloud shape (drawn in 3 shrinking layers for a soft edge)
        const n = 28, kf = a => 1 + .12 * Math.sin(a * 3) + .06 * Math.sin(a * 5 + 1); for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, k0 = kf(a0), k1 = kf(a1); b.tri([0, 0, 0], [Math.cos(a0) * k0, 0, Math.sin(a0) * k0 * .7], [Math.cos(a1) * k1, 0, Math.sin(a1) * k1 * .7], '#ffffff', 1); } }),
      ember: B(b => b.sphere(1, '#ffffff', 6, { cy: 0, em: 1 })),
      disc: disc(40), ring: ring(.9, 56), ringS: ring(.75, 40),
      // light wedge: crossed flat fans (no end cap, so it reads as a soft sweep rather than a tube)
      beam: B(b => { const w = .3, k = 6; for (let i = 0; i < k; i++) { const a = i / k * Math.PI; const c = Math.cos(a) * w, s = Math.sin(a) * w; b.tri([0, 0, 0], [1, c, s], [1, -c, -s], '#ffffff', 1); } })
    };
    return M;
  }
  const T4 = (x, y, z, sx, sy, sz, ry) => { const m = G3.M4; let r = m.t(x, y, z); if (ry) r = m.mul(r, m.ry(ry)); return m.mul(r, m.s(sx, sy == null ? sx : sy, sz == null ? sx : sz)); };
  const WX3D = {
    beams: [],                       // [[x,y,z,ang]] lighthouse lamps (set by the game each frame)
    set(k) { if (k !== kind) { kind = k; flakes.length = 0; fogs.length = 0; embers.length = 0; } },
    pulse(x, z, r, strong) { if (pulses.length >= CAP.pulses) pulses.shift(); pulses.push({ x, z, r, t: 0, life: 1.8, a: strong ? .62 : .32 }); },
    update(dt, k, md, x, z, raid) {
      t += dt; mood = md; if (k) WX3D.set(k); if (x != null) { cx = x; cz = z; }
      if (raid === false) pulses.length = 0;
      const live = mood > .05;
      // snow: flakes fall around the camera centre
      const nf = live && kind === 'snow' ? Math.round(CAP.flakes * Math.min(1, mood / .5)) : 0;
      while (flakes.length < nf) flakes.push({ x: cx + rnd(-13, 13), z: cz + rnd(-13, 13), y: rnd(0, 7), v: rnd(.7, 1.3), s: rnd(.05, .09), ph: rnd(0, TAU) });
      if (flakes.length > nf) flakes.length = nf;
      for (const f of flakes) { f.y -= f.v * dt; f.x += (Math.sin(t * 1.3 + f.ph) * .35 + .25) * dt; f.z += Math.cos(t * 1.1 + f.ph) * .25 * dt; if (f.y < 0) { f.y = rnd(5, 7); f.x = cx + rnd(-13, 13); f.z = cz + rnd(-13, 13); } }
      // fog banks drift slowly across the village
      const ng = live && kind === 'fog' ? CAP.fogs : 0;
      while (fogs.length < ng) fogs.push({ x: cx + rnd(-15, 15), z: cz + rnd(-15, 15), y: rnd(.25, 1.1), r: rnd(2.6, 4.4), v: rnd(.25, .5), ph: rnd(0, TAU) });
      if (fogs.length > ng) fogs.length = ng;
      for (const f of fogs) { f.x += f.v * dt; f.z -= f.v * .35 * dt; if (f.x > cx + 17) { f.x = cx - 17; f.z = cz + rnd(-15, 15); } }
      // blood moon: red embers drift upward
      const ne = live && kind === 'blood' ? Math.round(CAP.embers * Math.min(1, mood / .5)) : 0;
      while (embers.length < ne) embers.push({ x: cx + rnd(-12, 12), z: cz + rnd(-12, 12), y: rnd(0, 3.5), v: rnd(.25, .6), s: rnd(.03, .06), ph: rnd(0, TAU) });
      if (embers.length > ne) embers.length = ne;
      for (const e of embers) { e.y += e.v * dt; e.x += Math.sin(t * 2 + e.ph) * .2 * dt; if (e.y > 4) { e.y = 0; e.x = cx + rnd(-12, 12); e.z = cz + rnd(-12, 12); } }
      for (const p of pulses) p.t += dt;
      for (let i = pulses.length - 1; i >= 0; i--) if (pulses[i].t >= pulses[i].life) pulses.splice(i, 1);
    },
    draw(g3, T) {
      if (!meshes()) return;
      const add = (m, M4, col, a) => g3.add(m, M4, { alpha: a, tint: [col[0], col[1], col[2], 1], noCast: 1 });
      // shrine pulses: soft expanding ring + faint area disc
      for (const p of pulses) {
        const u = p.t / p.life, e = 1 - Math.pow(1 - u, 2), a = p.a * (1 - u);
        add(M.ring, T4(p.x, .07, p.z, p.r * (.15 + .85 * e)), [.45, 1, .6], Math.min(.95, a * 1.6));
        add(M.disc, T4(p.x, .05, p.z, p.r * (.15 + .85 * e)), [.5, 1, .65], a * .35);
        if (u < .5) add(M.ringS, T4(p.x, .06, p.z, p.r), [.6, 1, .7], (1 - u * 2) * .25);
      }
      if (mood < .05 && !WX3D.beams.length) return;
      // each bank = 3 stacked, shrinking layers so the edge fades instead of ending in a hard rim
      for (const f of fogs) { const k = 1 + .06 * Math.sin(t * .5 + f.ph), a = .075 * Math.min(1, mood / .5); for (let j = 0; j < 3; j++) { const s = f.r * k * (1 - j * .26); add(M.fog, T4(f.x + j * .15, f.y + j * .05, f.z, s, 1, s, f.ph + j * .7), [.74, .8, .9], a); } }
      for (const f of flakes) add(M.flake, T4(f.x, f.y, f.z, f.s, f.s, f.s, t * 2 + f.ph), [.95, .97, 1], .92);
      for (const e of embers) { const fl = .6 + .4 * Math.sin(t * 9 + e.ph); add(M.ember, T4(e.x, e.y, e.z, e.s), [1, .35 + .2 * fl, .2], .85 * fl * Math.min(1, (4 - e.y) / 1.5)); }
      // lighthouse beams (two opposite cones following the rotating shutters)
      if (mood > .1) for (const bm of WX3D.beams) for (const s of [0, Math.PI]) {
        const ang = (T || t) * 1.4 + s + Math.PI / 2;
        const L = 5 + bm[3] * 1.2, fm = Math.min(1, mood);
        add(M.beam, T4(bm[0], bm[1], bm[2], L, 1.5, 1.5, ang), [1, .93, .65], .07 * fm);
        add(M.beam, T4(bm[0], bm[1], bm[2], L * .8, .55, .55, ang), [1, .97, .8], .1 * fm);
      }
    },
    get counts() { return { flakes: flakes.length, fogs: fogs.length, embers: embers.length, pulses: pulses.length }; }
  };
  WX3D.CAP = CAP; WX3D.CAP0 = Object.assign({}, CAP); // quality auto-adjust scales these
  window.WX3D = WX3D;
})();
