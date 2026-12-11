/* Hearthguard — village building models v3 (low-poly, G3 builder). Origin = footprint centre at ground (y=0).
   Visible faces: +Z (screen left) and +X (screen right) and tops. Fronts/doors face +Z. */
window.HB3D = window.HB3D || {};
(function () {
  const PI = Math.PI;
  const C = {
    grass: '#7cc84a', grass2: '#6ab83c', dirt: '#b08a55', dirtD: '#9a7646', stone: '#a9a59b', stone2: '#8f8b82', dstone: '#6f6b64',
    wood: '#a8743f', woodD: '#7a4f2a', woodL: '#c89a5e', roof: '#c8513c', blue: '#3c7fc8', violet: '#7a52c8', gold: '#f2c230', dgold: '#c9971e',
    iron: '#4a4f5a', iron2: '#5d6370', mana: '#d23fd6', crystal: '#b78af7', cloth: '#c8322a', team: '#3f6fc8', plaster: '#ecd3a0',
    glow: '#ffcf5e', dark: '#3a2c22', straw: '#e0c068', thatch: '#d6a84e', char: '#4a4038', leaf: '#4f9e34', leaf2: '#5fae3c', ember: '#ff8a2a',
    pink: '#e85a8a', cream: '#f3e6c8', brick: '#c2603f', steel: '#d8dde6'
  };
  const sh = (c, k) => {
    const n = parseInt(c.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    return '#' + f(n >> 16) + f(n >> 8 & 255) + f(n & 255);
  };
  const rng = s => { s = (s * 9301 + 49297) % 233280 || 7; return () => { s = (s * 16807) % 2147483647; return (s % 100000) / 100000; }; };
  const vr = (R, c, a) => sh(c, 1 + (R() - .5) * (a || .12));

  /* ---------- small helpers ---------- */
  // run fn on the visible faces: +Z (idx 0, len=w) and +X (idx 1, len=d). Local plane z=0, outward +z.
  function faces(b, w, d, fn, both) {
    b.save().tr(0, 0, d / 2); fn(w, 0); b.restore();
    b.save().tr(w / 2, 0, 0).rotY(PI / 2); fn(d, 1); b.restore();
    if (both) { b.save().tr(0, 0, -d / 2).rotY(PI); fn(w, 2); b.restore(); b.save().tr(-w / 2, 0, 0).rotY(-PI / 2); fn(d, 3); b.restore(); }
  }
  const at = (b, x, y, z, fn) => { b.save().tr(x, y, z); fn(); b.restore(); };
  const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  // front(+z)+top-only block on a face plane (4 tris)
  function stud(b, x, y, w, h, dp, col, em) {
    const a = x - w / 2, c = x + w / 2, t = y + h;
    b.quad([a, y, dp], [c, y, dp], [c, t, dp], [a, t, dp], col, em);
    b.quad([a, t, dp], [c, t, dp], [c, t, 0], [a, t, 0], sh(col, 1.04), em);
  }
  // stone courses with random block widths on a face
  function stoneFace(b, R, len, y0, h, col, rh0, o = {}) {
    const n = Math.max(1, Math.round(h / (rh0 || .2))), rh = h / n;
    for (let i = 0; i < n; i++) {
      let x = -len / 2, w = (i % 2) ? .18 : .32;
      while (x < len / 2 - .02) {
        let bw = Math.min(w, len / 2 - x); if (len / 2 - x - bw < .12) bw = len / 2 - x;
        const big = i === 0 && o.base;
        stud(b, x + bw / 2, y0 + i * rh + .016, bw - .032, rh - .032, big ? .05 : .03 + R() * .02, vr(R, col, .16));
        x += bw; w = .24 + R() * .22;
      }
    }
  }
  // quoins: alternating corner blocks on the visible corners
  function quoins(b, R, w, d, y, h, col) {
    const n = Math.round(h / .2), rh = h / n;
    for (const [x, z] of [[1, 1]]) for (let i = 0; i < n; i++) {
      const L = i % 2 ? .2 : .3;
      at(b, x * w / 2, y + i * rh + .01, z * d / 2, () => b.box(i % 2 ? .14 : L * 1.05, rh - .02, i % 2 ? L * 1.05 : .14, vr(R, col, .1)));
    }
  }
  // wall block of given type; y = base height
  function wall(b, R, t, w, h, d, y, o = {}) {
    if (t === 'stone') {
      const col = o.stone || C.stone;
      b.box(w, h, d, sh(col, .7), { y });
      faces(b, w, d, len => stoneFace(b, R, len, y, h, col, o.rh, o), o.all);
      if (o.quoins) quoins(b, R, w + .03, d + .03, y, h, sh(col, 1.08));
      if (!o.noCap) b.box(w + .06, .06, d + .06, sh(col, .9), { y: y + h - .03 });
    } else if (t === 'plank') {
      const col = o.wood || C.wood;
      b.box(w, h, d, sh(col, .75), { y });
      const n = Math.max(2, Math.round(h / .14)), rh = h / n;
      faces(b, w, d, len => { for (let i = 0; i < n; i++) stud(b, (R() - .5) * .04, y + i * rh + .01, len - .03, rh - .022, .04, vr(R, col, .18)); }, o.all);
      for (const [x, z] of corners) at(b, x * w / 2, 0, z * d / 2, () => b.box(.12, h, .12, C.woodD, { y }));
    } else { // timber frame (plaster + beams)
      const pc = o.plaster || C.plaster, wc = o.beam || C.woodD;
      b.box(w, h, d, pc, { y });
      faces(b, w, d, len => {
        stud(b, 0, y + h - .09, len + .02, .09, .05, wc); stud(b, 0, y, len + .02, .09, .05, wc);
        const n = Math.max(1, Math.round(len / .7));
        for (let i = 1; i < n; i++) stud(b, -len / 2 + i * len / n, y, .08, h, .05, wc);
        if (!o.noBrace) {
          const bw = len / n, dg = Math.hypot(bw, h), a = Math.atan2(bw - .12, h - .2);
          for (const s of [-1, 1]) at(b, s * (len / 2 - bw / 2), y + h / 2, 0, () => { b.rotZ(s * a); b.box(.07, dg - .3, .06, wc, { y: -(dg - .3) / 2 }); });
        }
      }, o.all);
      for (const [x, z] of corners) at(b, x * w / 2, 0, z * d / 2, () => b.box(.12, h, .12, wc, { y }));
    }
  }
  function win(b, x, y, w, h, fc, o = {}) {
    b.save().tr(x, 0, 0);
    if (o.arch) { const r = w / 2 + .065; for (let i = 0; i < 4; i++) { const a0 = i / 4 * PI, a1 = (i + 1) / 4 * PI; b.tri([0, y + h, .04], [Math.cos(a0) * r, y + h + Math.sin(a0) * r, .04], [Math.cos(a1) * r, y + h + Math.sin(a1) * r, .04], fc); } }
    stud(b, 0, y - .065, w + .13, h + .13, .04, fc);
    b.quad([-w / 2, y, .041], [w / 2, y, .041], [w / 2, y + h, .041], [-w / 2, y + h, .041], o.glass || C.glow, o.em == null ? .32 : o.em);
    if (o.arch) { const r = w / 2; for (let i = 0; i < 4; i++) { const a0 = i / 4 * PI, a1 = (i + 1) / 4 * PI; b.tri([0, y + h, .042], [Math.cos(a0) * r, y + h + Math.sin(a0) * r, .042], [Math.cos(a1) * r, y + h + Math.sin(a1) * r, .042], o.glass || C.glow, o.em == null ? .32 : o.em); } }
    stud(b, 0, y, .035, h + (o.arch ? w / 2 : 0), .055, fc); stud(b, 0, y + h / 2 - .017, w, .035, .055, fc);
    at(b, 0, 0, .04, () => stud(b, 0, y - .1, w + .22, .05, .08, o.sill || fc));
    if (o.shutter) for (const s of [-1, 1]) at(b, s * (w / 2 + .14), 0, .0, () => { b.box(.13, h + .04, .07, o.shutter, { y: y - .02 }); stud(b, 0, y + h * .3, .1, .03, .045, sh(o.shutter, .7)); });
    if (o.flowers) flowerBox(b, 0, y - .1, w + .14, .1);
    b.restore();
  }
  const FL = ['#e85a8a', '#f2c230', '#f07a3a', '#c86ad8', '#ffffff'];
  function flowerBox(b, x, y, w, z) {
    at(b, x, y, z || .1, () => {
      b.box(w, .1, .13, C.woodD, { y: -.1 });
      b.box(w - .04, .04, .1, C.leaf, { y: 0 });
      const n = Math.max(2, Math.round(w / .1));
      for (let i = 0; i < n; i++) at(b, -w / 2 + (i + .5) * w / n, .05, (i % 2) * .03 - .015, () => b.box(.06, .06, .06, i % 2 ? C.leaf2 : FL[i % 4]));
    });
  }
  function door(b, x, y, w, h, o = {}) {
    const fc = o.frame || C.stone2, dc = o.col || C.woodD;
    b.save().tr(x, 0, 0);
    at(b, 0, y + h, 0, () => { b.rotX(PI / 2); b.cyl(w / 2 + .09, w / 2 + .09, .06, fc, 12, { y: -.04 }); });
    at(b, -w / 2 - .045, 0, 0, () => b.box(.09, h, .1, fc, { y })); at(b, w / 2 + .045, 0, 0, () => b.box(.09, h, .1, fc, { y }));
    b.box(w, h, .07, dc, { y });
    at(b, 0, y + h, 0, () => { b.rotX(PI / 2); b.cyl(w / 2, w / 2, .06, dc, 12, { y: -.03 }); });
    for (const s of [-1, 1]) stud(b, s * w / 4, y, .03, h + w * .3, .05, sh(dc, .8));
    for (const yy of [.22, .62]) stud(b, 0, y + h * yy, w, .05, .055, o.band || C.iron);
    at(b, w * .3, 0, .05, () => b.box(.05, .05, .05, C.gold, { y: y + h * .45 }));
    if (o.key) at(b, 0, y + h + w * .5 + .05, .03, () => b.box(.12, .14, .08, o.key, {}));
    if (o.step !== false) at(b, 0, 0, .15, () => b.cbox(w + .3, y > .05 ? y : .05, .3, C.stone2, .02));
    b.restore();
  }
  // gable roof with staggered tile rows. ridge along X. w (X) x d (Z), height h, at y.
  function roof(b, R, w, d, h, col, y, o = {}) {
    const L = Math.hypot(h, d / 2), th = Math.atan2(h, d / 2), n = Math.max(3, Math.round(L / (o.row || .19)));
    const trim = o.trim || sh(col, .62);
    b.gable(w - .04, d - .04, h - .02, sh(col, .68), { y, side: o.side || C.plaster, c2: sh(col, .8) });
    for (const side of (o.back ? [0, 1] : [0])) {
      b.save(); if (side) b.rotY(PI);
      for (let j = 0; j < n; j++) {
        const t = (j + .5) / n;
        at(b, 0, y + t * h, d / 2 * (1 - t), () => {
          b.rotX(th);
          let x = -w / 2 - .01 + (j % 2) * .12 - .12;
          while (x < w / 2) {
            const x0 = Math.max(x, -w / 2 - .01), x1 = Math.min(x + .34 + R() * .4, w / 2 + .01);
            if (x1 - x0 > .03) { const c = vr(R, j % 2 ? col : sh(col, .9), .1), a = x0 + .008, e = x1 - .008, zd = (L / n + .045) / 2, t = .04 + R() * .012; b.quad([a, t, zd], [e, t, zd], [e, t, -zd], [a, t, -zd], c); b.quad([a, -.01, zd], [e, -.01, zd], [e, t, zd], [a, t, zd], sh(c, .8)); }
            x = x1;
          }
        });
      }
      at(b, 0, y - .02, d / 2, () => { b.rotX(th); b.box(w + .06, .07, .1, trim, { y: -.02 }); });
      b.restore();
    }
    // ridge cap
    b.box(w + .04, .09, .17, trim, { y: y + h - .045 });
    if (o.finial) for (const s of [-1, 1]) at(b, s * (w / 2 + .02), y + h + .04, 0, () => { b.cyl(.035, .035, .12, o.finial, 5); b.sphere(.06, o.finial, 6, { cy: .16 }); });
    if (o.crest) for (let i = 1; i < Math.round(w / .3); i++) at(b, -w / 2 + i * .3, y + h + .04, 0, () => b.fbox(.06, .06, 0, 0, .1, o.crest));
    // gable end boards (+X end visible, -X kept for silhouette)
    for (const s of [-1, 1]) for (const zz of [-1, 1]) at(b, s * (w / 2 + .03), y + h / 2, zz * d / 4, () => { b.rotX(zz * th); b.box(.07, .09, L + .06, o.board || C.woodD, { y: -.05 }); });
    if (o.gableDeco) at(b, w / 2 - .02, y + h * .32, 0, () => { b.rotY(PI / 2); o.gableDeco(); });
  }
  // stepped pyramid roof (square towers). w base, h height.
  function pyrRoof(b, w, h, col, y, o = {}) {
    const n = o.n || 4;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, w0 = w * (1 - t0) + .02, w1 = i === n - 1 ? 0 : w * (1 - t1) + .1;
      b.fbox(w0, w0, w1, w1, h / n + (i < n - 1 ? .02 : 0), i % 2 ? col : sh(col, .9), { y: y + t0 * h, top: sh(col, .8) });
    }
    b.box(w + .06, .06, w + .06, o.trim || sh(col, .62), { y: y - .03 });
    if (o.finial) { b.cyl(.03, .03, .22, o.finial, 5, { y: y + h - .04 }); b.sphere(.055, o.finial, 6, { cy: y + h + .2 }); }
  }
  // banded cone roof (round towers)
  function coneRoof(b, r, h, col, y, o = {}) {
    const n = o.n || 4, seg = o.seg || 10;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, r0 = r * (1 - t0) + .03, r1 = i === n - 1 ? 0 : r * (1 - t1) + .07;
      b.cyl(r0, r1, h / n + (i < n - 1 ? .02 : 0), i % 2 ? col : sh(col, .9), seg, { y: y + t0 * h, top: sh(col, .8) });
    }
    b.cyl(r + .05, r + .04, .07, o.trim || sh(col, .62), seg, { y: y - .035 });
    if (o.finial) { b.cyl(.03, .03, .25, o.finial, 5, { y: y + h - .05 }); b.sphere(.055, o.finial, 6, { cy: y + h + .22 }); }
  }
  function chimney(b, R, x, z, y, h, col, o = {}) {
    at(b, x, 0, z, () => {
      const n = Math.max(2, Math.round(h / .17)), w = o.w || .32;
      for (let i = 0; i < n; i++) b.box(w, h / n - .015, w, vr(R, col || C.stone2, .14), { y: y + i * h / n });
      b.cbox(w + .1, .1, w + .1, C.dstone, .03, { y: y + h }); b.box(w - .1, .02, w - .1, o.ember ? C.ember : '#2a2420', { y: y + h + .1, em: o.ember ? .8 : 0 });
      if (o.ember) at(b, 0, y + h + .1, 0, () => { b.cyl(.08, 0, .16, '#ffb040', 5, { em: .9 }); });
    });
  }
  // round tower body with block courses
  function tower(b, R, x, z, r, h, y, o = {}) {
    const col = o.stone || C.stone;
    at(b, x, 0, z, () => {
      b.cyl(r, r, h, sh(col, .72), 10, { y });
      const n = Math.round(h / (o.rh0 || .24)), rh = h / n;
      for (let i = 0; i < n; i++) for (let k = -1; k <= 5; k++) {
        const a = k * PI / 9 + (i % 2) * PI / 18;
        b.save().rotY(a).tr(0, 0, r * .985); stud(b, 0, y + i * rh + .016, 2 * r * Math.sin(PI / 18) * 1.75, rh - .032, .035 + R() * .015, vr(R, col, .15)); b.restore();
      }
      b.cyl(r + .08, r + .08, .1, o.band || C.dstone, 10, { y: y + h - .1 });
      if (o.win !== false) { b.save().rotY(PI / 4).tr(0, 0, r); win(b, 0, y + h * .55, .18, .28, C.woodD, { arch: 1 }); b.restore(); }
      if (o.crenel) { battleRing(b, R, r + .06, y + h, col, o.crenel); }
      else coneRoof(b, r + .18, o.rh || r * 2.2, o.roof || C.roof, y + h, { trim: o.trim, finial: o.finial || C.gold });
    });
  }
  function battleRing(b, R, r, y, col, n) {
    b.cyl(r + .04, r + .06, .1, sh(col, .85), 10, { y });
    for (let i = 0; i < n; i++) { b.save().rotY(i * 2 * PI / n).tr(0, 0, r - .03); b.cbox(.14, .2, .12, vr(R, col, .1), .02, { y: y + .1 }); b.restore(); }
  }
  // crenellated parapet around a w×d rectangle at y
  function battlements(b, R, w, d, y, col, o = {}) {
    b.box(w + .1, .1, d + .1, sh(col, .82), { y });
    faces(b, w + .1, d + .1, len => {
      const n = Math.max(2, Math.round(len / .3));
      for (let i = 0; i < n; i++) if (i % 2 === 0 || o.solid) at(b, -len / 2 + (i + .5) * len / n, 0, -.05, () => b.box(len / n * (o.solid ? .95 : 1.1), .2, .12, vr(R, col, .1), { y: y + .1, top: sh(col, 1.08) }));
    }, true);
    if (o.gold) faces(b, w + .1, d + .1, len => stud(b, 0, y + .02, len, .04, .02, C.gold), false);
  }
  // ivy patch on a face plane (z=0 outward)
  function ivy(b, R, x, y, w, h) {
    const n = Math.round(w * h * 90);
    for (let i = 0; i < n; i++) {
      const u = R(), v = Math.pow(R(), 1.6);
      const px = x + (u - .5) * w * (1 - v * .6), py = y + v * h;
      stud(b, px, py, .07 + R() * .05, .06 + R() * .04, .03 + R() * .03, [C.leaf, C.leaf2, '#3f8a2c', '#6cbc44'][i % 4]);
    }
  }
  // foundation pad: stone rim + cobble infill. returns top height.
  function pad(b, R, w, d, o = {}) {
    const H = .16, rim = o.rim || C.stone2, fill = o.fill || '#b9a98a';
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
        at(b, x, 0, z, () => { b.rotY(R() * 1.5); const a = .14 + R() * .12, c = .12 + R() * .1; b.fbox(a, c, a - .03, c - .03, .03, vr(R, o.cob || '#c4b89c', .14), { y: .15 }); });
      }
    }
    if (o.tufts) for (let i = 0; i < o.tufts; i++) {
      const s = R() * 4 | 0, t = (R() - .5) * .9, px = [w / 2 + .02, -w / 2 - .02][s & 1], pz = [d / 2 + .02, -d / 2 - .02][s >> 1];
      at(b, s < 2 ? px : t * w, 0, s < 2 ? t * d : pz, () => { b.cyl(.09, 0, .16, i % 2 ? C.grass2 : '#5fae35', 5); if (i % 3 === 0) b.box(.05, .05, .05, FL[i % 4], { y: .14 }); });
    }
    return H;
  }
  function barrel(b, x, z, y, s = 1, o = {}) {
    at(b, x, y, z, () => { b.sc(s, s, s); b.cyl(.13, .155, .17, o.col || C.wood, 8); b.cyl(.155, .13, .17, o.col || C.wood, 8, { y: .17 }); b.cyl(.16, .16, .03, o.band || C.iron, 8, { y: .05, open: 1 }); b.cyl(.16, .16, .03, o.band || C.iron, 8, { y: .26, open: 1 }); b.cyl(.12, .12, .01, o.top || C.woodD, 8, { y: .34 }); });
  }
  function crate(b, R, x, z, y, s = .3, rot = 0) {
    at(b, x, y, z, () => { b.rotY(rot); b.cbox(s, s, s, vr(R, C.wood, .1), .02); faces(b, s, s, len => { stud(b, 0, .02, len + .02, .04, .03, C.woodD); stud(b, 0, s - .06, len + .02, .04, .03, C.woodD); b.save().rotZ(PI / 4); b.box(.04, s * 1.2, .025, C.woodD, { y: -s * .6 }); b.restore(); }); });
  }
  function sack(b, x, z, y, s = 1, col) {
    at(b, x, y, z, () => { b.sc(s, s, s); b.sphere(.14, col || '#d8c08a', 7, { cy: .12, sy: .9 }); b.cyl(.05, .07, .08, col || '#d8c08a', 6, { y: .22 }); b.cyl(.055, .055, .02, '#8a6a3a', 6, { y: .24 }); });
  }
  function logs(b, x, z, y, n, rot) {
    at(b, x, y, z, () => { b.rotY(rot || 0); let k = 0; for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++, k++) at(b, (i - (n - r - 1) / 2) * .14, .07 + r * .12, 0, () => { b.rotX(PI / 2); b.cyl(.065, .065, .5, k % 2 ? C.woodD : '#8a5a30', 6, { y: -.25, top: C.woodL }); }); });
  }
  function lantern(b, x, z, y, h, o = {}) {
    at(b, x, y, z, () => { b.box(.07, h, .07, o.post || C.woodD); b.box(.25, .05, .05, o.post || C.woodD, { y: h - .05 }); at(b, .1, h - .27, 0, () => { b.box(.12, .16, .12, o.col || C.glow, { em: .75 }); b.fbox(.16, .16, .02, .02, .08, o.cap || C.iron, { y: .16 }); b.box(.15, .03, .15, o.cap || C.iron, { y: -.02 }); }); });
  }
  // wall lantern on a face plane
  function wallLamp(b, x, y, o = {}) {
    at(b, x, y, 0, () => { b.box(.04, .04, .14, C.iron, { y: .2 }); at(b, 0, 0, .14, () => { b.box(.1, .14, .1, o.col || C.glow, { em: .75 }); b.fbox(.13, .13, .02, .02, .07, C.iron, { y: .14 }); b.box(.12, .02, .12, C.iron, { y: -.02 }); }); });
  }
  function brazier(b, x, z, y, o = {}) {
    at(b, x, y, z, () => {
      b.cbox(.24, .26, .24, o.stone || C.stone2, .03);
      b.cyl(.08, .17, .12, o.metal || C.iron, 8, { y: .26 }); b.cyl(.18, .18, .03, o.metal || C.iron, 8, { y: .37, top: '#5a3020' });
      b.cyl(.13, 0, .28, o.fire || C.ember, 6, { y: .38, em: .85 }); b.cyl(.07, 0, .2, o.fire2 || '#ffe066', 5, { y: .39, em: .95, rot: .5 });
    });
  }
  function banner(b, x, y, w, h, col, trim, emb) {
    at(b, x, y, 0, () => {
      b.box(w + .12, .05, .05, trim, { y: 0 }); b.save().tr(0, 0, .03);
      b.quad([-w / 2, 0, .01], [w / 2, 0, .01], [w / 2, -h, .01], [-w / 2, -h, .01], col);
      b.tri([-w / 2, -h, .01], [0, -h - w * .45, .01], [-w / 2, -h - w * .45, .01], col); b.tri([w / 2, -h, .01], [w / 2, -h - w * .45, .01], [0, -h - w * .45 + w * .45 * .0 + .0, .01], col);
      b.tri([-w / 2, -h, .01], [w / 2, -h, .01], [0, -h - w * .45, .01], col);
      b.box(w, h, .02, sh(col, .8), { y: -h });
      b.quad([-w / 2 + .03, -.04, .022], [w / 2 - .03, -.04, .022], [w / 2 - .03, -.08, .022], [-w / 2 + .03, -.08, .022], trim);
      b.quad([-w / 2 + .03, -h + .02, .022], [w / 2 - .03, -h + .02, .022], [w / 2 - .03, -h + .06, .022], [-w / 2 + .03, -h + .06, .022], trim);
      if (emb) { b.save().tr(0, -h * .5, .02).rotZ(PI / 4); b.box(w * .3, w * .3, .02, emb, { y: -w * .15 }); b.restore(); b.save().tr(0, -h * .5, .035); b.box(w * .12, w * .12, .02, col, { y: -w * .06 }); b.restore(); }
      b.restore();
    });
  }
  // round shield on a face plane
  function shield(b, x, y, r, col, rim, boss) {
    at(b, x, y, .02, () => { b.rotX(PI / 2); b.cyl(r, r, .04, rim || C.iron, 8, { y: -.02 }); b.cyl(r * .82, r * .82, .05, col, 8, { y: -.02 }); b.cyl(r * .25, r * .2, .09, boss || C.gold, 6, { y: -.02 }); });
  }
  // kite shield on a face plane
  function kite(b, x, y, s, col, trim, emb) {
    at(b, x, y, .02, () => { b.sc(s, s, 1);
      b.quad([-.16, .2, 0], [.16, .2, 0], [.16, 0, 0], [-.16, 0, 0], trim); b.tri([-.16, 0, 0], [.16, 0, 0], [0, -.22, 0], trim);
      b.quad([-.13, .17, .02], [.13, .17, .02], [.13, 0, .02], [-.13, 0, .02], col); b.tri([-.13, 0, .02], [.13, 0, .02], [0, -.18, .02], col);
      if (emb) { b.quad([-.025, .14, .03], [.025, .14, .03], [.025, -.12, .03], [-.025, -.12, .03], emb); b.quad([-.1, .07, .03], [.1, .07, .03], [.1, .03, .03], [-.1, .03, .03], emb); }
    });
  }
  function crystal(b, x, y, z, s, col, em) {
    at(b, x, y, z, () => { b.fbox(s, s, 0, 0, s * 1.4, col, { em }); b.save().sc(1, -1, 1); b.fbox(s, s, 0, 0, s * .8, sh(col, .85), { em }); b.restore(); });
  }
  function flagCloth(col, trim, emb) {
    return G3.build(b => {
      b.box(.04, .38, .06, trim, { y: -.19 });
      at(b, .29, 0, 0, () => b.box(.54, .34, .025, col, { y: -.17 }));
      b.tri([.56, .17, 0], [.56, -.17, 0], [.7, .17, 0], col); b.tri([.56, -.17, 0], [.7, -.17, 0], [.62, 0, 0], col);
      for (const zz of [.014, -.014]) { b.save().tr(.28, 0, zz).rotZ(PI / 4); b.box(.12, .12, .01, emb || trim, { y: -.06 }); b.restore(); }
      if (trim !== C.woodD) for (const yy of [.15, -.17]) at(b, .29, yy, 0, () => b.box(.54, .025, .035, trim));
    });
  }
  function pole(b, x, z, y, h, top) {
    at(b, x, y, z, () => { b.cyl(.05, .04, h, C.woodD, 6); b.sphere(.065, top || C.gold, 6, { cy: h + .04 }); });
  }
  // hanging sign on bracket, face plane; icon fn draws on the board (plane z=.03)
  function sign(b, x, y, w, h, icon, o = {}) {
    at(b, x, y, 0, () => {
      b.box(.05, .05, .32, o.bracket || C.iron, { y: 0 });
      at(b, 0, 0, .27, () => { b.box(.015, .08, .015, C.iron, { y: -.08 }); b.cbox(w, h, .05, o.board || C.woodL, .015, { y: -.08 - h }); b.save().tr(0, -.08 - h / 2, .03); icon(); b.restore(); });
    });
  }
  function stairs(b, R, x, z, w, n, sd, rise, col) {
    for (let i = 0; i < n; i++) at(b, x, i * rise, z - i * sd, () => b.cbox(w - i * .04, rise, sd * (n - i) , vr(R, col, .08), .02, {}));
  }

  /* ================= CASTLE (type id 'townhall') ================= */
  // pointed palisade stake: camera-facing (+Z, +X) faces and tip only (6 tris)
  function stake(b, x, z, y, w, h, col) {
    at(b, x, y, z, () => {
      for (const a of [0, PI / 2]) {
        const c = a ? sh(col, .9) : col;
        b.save().rotY(a).tr(0, 0, w / 2);
        b.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], c);
        b.tri([-w / 2, h, 0], [w / 2, h, 0], [0, h + w * 1.2, -w / 2], sh(c, 1.1));
        b.restore();
      }
    });
  }
  function palisade(b, R, half, y, h, gate) {
    const n = Math.round(2 * half / .19), st = 2 * half / n;
    for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) {
      const u = -half + (i + .5) * st;
      if (s === 0 && Math.abs(u) < gate / 2 + .02) continue;
      const p = [[u, half], [half, u], [u, -half], [-half, u]][s];
      stake(b, p[0], p[1], y, .17, h * (.9 + R() * .22), vr(R, s < 2 ? C.wood : C.woodL, .2));
    }
    // binding rails on the outer visible faces
    const seg = half - gate / 2;
    for (const yy of [.25, .62]) {
      for (const sx of [-1, 1]) at(b, sx * (gate / 2 + seg / 2), y + h * yy, half + .1, () => b.box(seg, .06, .04, C.woodD));
      at(b, half + .1, y + h * yy, 0, () => b.box(.04, .06, 2 * half, C.woodD));
    }
  }
  // crenellated parapet along local X (len) on a thin wall of thickness t, at y
  function crenel(b, R, len, t, y, col, o = {}) {
    b.box(len + .06, .09, t + .08, sh(col, .84), { y });
    const n = Math.max(3, Math.round(len / .27) | 1), st = len / n;
    for (let i = 0; i < n; i += 2) at(b, -len / 2 + (i + .5) * st, 0, 0, () => b.box(st * 1.04, .2, t, vr(R, col, .1), { y: y + .09, top: sh(col, 1.1) }));
    if (o.gold) at(b, 0, 0, t / 2 + .04, () => stud(b, 0, y + .025, len + .04, .045, .015, C.gold));
  }
  // straight curtain wall segment along local X, centred, outward face +Z
  function curtain(b, R, len, h, t, y, col, o = {}) {
    b.box(len, h, t, sh(col, .7), { y });
    at(b, 0, 0, t / 2, () => stoneFace(b, R, len, y, h, col, o.rh || .24, { base: 1 }));
    if (o.inner) at(b, 0, 0, -t / 2, () => { b.rotY(PI); stoneFace(b, R, len, y, h, sh(col, .92), .3); });
    crenel(b, R, len, t, y + h, col, o);
  }
  // arched gateway decal on a face plane (z=0 outward)
  function archGate(b, w, h, y, o = {}) {
    const r = w / 2, fc = o.frame || C.dstone, dk = '#2b211b';
    b.quad([-r, y, .012], [r, y, .012], [r, y + h, .012], [-r, y + h, .012], dk);
    for (let i = 0; i < 6; i++) { const a0 = i / 6 * PI, a1 = (i + 1) / 6 * PI; b.tri([0, y + h, .012], [Math.cos(a0) * r, y + h + Math.sin(a0) * r, .012], [Math.cos(a1) * r, y + h + Math.sin(a1) * r, .012], dk); }
    for (const s of [-1, 1]) stud(b, s * (r + .06), y, .12, h, .06, fc);
    for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * PI; at(b, Math.cos(a) * (r + .06), y + h + Math.sin(a) * (r + .06), .03, () => { b.rotZ(a - PI / 2); b.box(.16, .13, .07, i === 2 && o.key ? o.key : fc, { y: -.065 }); }); }
    if (o.port) { // raised portcullis teeth
      const py = y + h * (o.portUp || .55);
      for (let k = -2; k <= 2; k++) { const x = k * r * .4; const top = y + h + Math.sqrt(Math.max(0, r * r - x * x)) - .02; stud(b, x, py, .035, top - py, .03, C.iron); at(b, x, py - .07, .03, () => b.fbox(.04, .03, 0, 0, .07, C.iron, { y: 0 })); }
      for (const yy of [.15, .45]) { const yv = py + (y + h - py) * yy + .05; stud(b, 0, yv, w * .92, .035, .035, C.iron); }
    }
  }
  // small static pennant on a pole (both sides visible)
  function pennant(b, x, y, z, col, h) {
    h = h || .4;
    at(b, x, y, z, () => { b.box(.03, h, .03, C.woodD); b.tri([.015, h - .02, 0], [.015, h - .18, 0], [.32, h - .1, 0], col); b.tri([.015, h - .18, 0], [.015, h - .02, 0], [.32, h - .1, 0], sh(col, .8)); b.sphere(.035, C.gold, 4, { cy: h + .02 }); });
  }

  HB3D.townhall = (lv) => {
    lv = Math.max(1, Math.min(6, lv | 0));
    const R = rng(101 + lv * 7);
    const S = [null,
      { pal: 1, half: 1.5, palH: .62, kw: 1.2, kh: 1.15, kx: -.18, kz: -.22, cap: 'wood' },
      { pal: 1, half: 1.55, palH: .68, kw: 1.4, kh: 1.5, kx: -.22, kz: -.25, cap: 'pyr', capH: .72, roof: C.roof, gh: .95 },
      { half: 1.28, wh: .78, tr: .34, th: 1.15, kw: 1.36, kh: 1.85, kx: -.3, kz: -.3, cap: 'pyr', capH: .8, roof: C.roof, gh: 1.12 },
      { half: 1.28, wh: .88, tr: .36, th: 1.55, kw: 1.4, kh: 2.1, kx: -.3, kz: -.3, cap: 'pyr', capH: .9, roof: '#b8442f', gh: 1.3, draw: 1, ban: 1, fire: 1 },
      { half: 1.28, wh: .92, tr: .37, th: 1.7, kw: 1.42, kh: 2.25, kx: -.3, kz: -.3, cap: 'pyr', capH: 1.0, roof: C.blue, gh: 1.35, draw: 1, ban: 1, fire: 1, gold: 1, bart: 1, gtur: 1 },
      { half: 1.28, wh: .95, tr: .38, th: 1.85, kw: 1.44, kh: 2.3, kx: -.3, kz: -.3, cap: 'spire', roof: C.violet, gh: 1.4, draw: 1, ban: 1, fire: 1, gold: 1, bart: 1, gtur: 1, pen: 1 }][lv];
    const stoneCol = lv >= 6 ? '#bdb6ad' : lv >= 5 ? '#b0aca4' : C.stone;
    const trim = S.gold ? C.gold : sh(S.roof || C.roof, .62);
    const ban = lv >= 6 ? C.violet : C.cloth;
    let flagPos;
    const base = G3.build(b => {
      const P = pad(b, R, 3.75, 3.75, { fill: S.pal ? '#bfa47a' : '#b9ad94', cob: S.pal ? '#a88c62' : '#c9bea4', tufts: 10, rim: lv >= 5 ? '#9a958b' : C.stone2, dens: S.pal ? 1.3 : .7 });
      const H = S.half;
      // ---------- moat strip + drawbridge (front) ----------
      const gw = lv >= 5 ? 1.0 : .92, gd = .56, gz = H + .02, gf = gz + gd / 2;
      if (S.draw) {
        const mz0 = gf + .02, mz1 = 1.86, mw = 3.2;
        at(b, 0, 0, (mz0 + mz1) / 2, () => {
          b.box(mw, .04, mz1 - mz0, '#2f5f8a', { y: P - .05 });
          b.box(mw - .04, .02, mz1 - mz0 - .08, '#4a9ad6', { y: P - .015 });
          for (let i = 0; i < 5; i++) at(b, (R() - .5) * (mw - .4), P + .005, (R() - .5) * .12, () => b.box(.18, .012, .025, '#a8dcff'));
        });
        // lowered drawbridge
        const L = mz1 - gf + .02;
        at(b, 0, P + .02, gf + L / 2, () => {
          b.box(gw * .86, .06, L, C.woodD, { y: 0 });
          const n = 4; for (let i = 0; i < n; i++) at(b, 0, .06, -L / 2 + (i + .5) * L / n, () => b.box(gw * .82, .03, L / n - .025, vr(R, C.wood, .15)));
          for (const s of [-1, 1]) at(b, s * gw * .4, .07, 0, () => b.box(.05, .03, L * .96, C.iron));
        });
        // chains
        const ch = S.gh * .82, cl = Math.hypot(ch, L);
        for (const s of [-1, 1]) at(b, s * gw * .42, P + .08, gf + L - .02, () => { b.rotX(-Math.atan2(L, ch)); b.box(.035, cl, .035, '#3a3d44'); });
      }
      // ---------- outer defences ----------
      if (S.pal) {
        palisade(b, R, H, P, S.palH, lv === 1 ? .62 : gw - .1);
      } else {
        for (let s = 0; s < 4; s++) {
          const rot = [0, PI / 2, PI, -PI / 2][s];
          b.save().rotY(rot).tr(0, 0, H);
          curtain(b, R, 2 * H, S.wh, .28, P, s < 2 ? stoneCol : sh(stoneCol, .97), { gold: S.gold && s < 2, rh: s < 2 ? .24 : .32 });
          // torches on the outer visible walls
          if (S.fire && s === 1) for (const zz of [-.45, .45]) wallLamp(b, zz, P + S.wh * .45);
          b.restore();
        }
        // wall-walk shadow line inside (just a dark ledge so the courtyard reads)
      }
      // ---------- keep ----------
      const kx = S.kx, kz = S.kz, kw = S.kw, kh = S.kh;
      at(b, kx, 0, kz, () => {
        b.cbox(kw + .14, .12, kw + .14, C.stone2, .03, { y: P });
        wall(b, R, 'stone', kw, kh, kw, P + .1, { stone: stoneCol, rh: .22, quoins: lv >= 3, base: 1, noCap: S.cap !== 'wood' });
        const y0 = P + .1, top = y0 + kh;
        faces(b, kw, kw, (len, k) => {
          const fc = C.dstone;
          if (k === 0) { // front
            if (lv <= 2) door(b, 0, y0, .4, .5, { frame: C.stone2, band: C.iron });
            const rows = lv <= 1 ? [.62] : lv <= 2 ? [.62] : lv <= 4 ? [.48, .76] : [.42, .62, .8];
            rows.forEach((f, ri) => (lv <= 2 ? [-len * .3, len * .3] : ri === rows.length - 1 && lv >= 3 ? [-len * .3, 0, len * .3] : [-len * .28, len * .28]).forEach(xx => win(b, xx, y0 + kh * f, .2, .3, fc, { arch: lv >= 2, shutter: lv === 1 ? C.wood : null })));
            if (S.ban) banner(b, 0, y0 + kh * .7, .28, .55, ban, C.gold, C.gold);
            if (lv === 1) wallLamp(b, .38, y0 + .32);
          } else { // +X: the great hearth window (signature warm glow)
            const hy = lv <= 2 ? y0 + .22 : y0 + kh * .36, hw = lv <= 2 ? .4 : .46, hh = lv <= 2 ? .42 : .55;
            stud(b, 0, hy - .1, hw + .3, hh + .4, .05, C.dstone);
            at(b, 0, 0, .05, () => win(b, 0, hy, hw, hh, S.gold ? C.gold : C.woodD, { arch: 1, glass: '#f08030', em: .9 }));
            if (lv >= 2) win(b, 0, y0 + kh * .8, .2, .26, fc, { arch: 1 });
            if (S.ban && lv >= 5) for (const s of [-1, 1]) banner(b, s * len * .34, y0 + kh * .95, .2, .45, ban, C.gold);
          }
        });
        // ---- crown of the keep ----
        let apex;
        if (S.cap === 'wood') { // lv1: timber hoarding + shingled pyramid roof
          b.box(kw + .2, .16, kw + .2, C.woodD, { y: top - .02 });
          faces(b, kw + .2, kw + .2, len => { for (let i = 0; i < 5; i++) stud(b, -len / 2 + (i + .5) * len / 5, top - .1, .05, .26, .03, C.woodD); });
          pyrRoof(b, kw + .3, .78, C.thatch, top + .12, { trim: C.woodD, n: 4 });
          apex = top + .12 + .78;
        } else {
          battlements(b, R, kw, kw, top, stoneCol, { gold: S.gold });
          if (S.cap === 'pyr') {
            pyrRoof(b, kw - .32, S.capH, S.roof, top + .1, { trim, n: lv >= 4 ? 5 : 4 });
            apex = top + .1 + S.capH;
          } else { // lv6: octagonal drum + tall spire + crystal
            const dr = .46, dh = .55, dy = top + .1;
            b.cyl(dr, dr, dh, stoneCol, 8, { y: dy, rot: PI / 8 });
            for (let i = 0; i < 8; i++) { b.save().rotY(i * PI / 4).tr(0, 0, dr * .92); stud(b, 0, dy + .14, .12, .28, .03, '#ffbe62', .85); b.restore(); }
            b.cyl(dr + .06, dr + .06, .07, C.gold, 8, { y: dy + dh - .04, rot: PI / 8 });
            coneRoof(b, dr + .06, 1.45, S.roof, dy + dh, { trim: C.gold, n: 5, seg: 8 });
            for (let i = 0; i < 4; i++) { b.save().rotY(i * PI / 2 + PI / 4).tr(0, 0, dr * .55); b.box(.05, .05, .05, C.gold, { y: dy + dh + .45 }); b.restore(); }
            apex = dy + dh + 1.45;
            b.cyl(.04, .04, .3, C.gold, 5, { y: apex - .05 });
            crystal(b, 0, apex + .38, 0, .3, '#d4b4ff', .75);
            for (let i = 0; i < 6; i++) { b.save().rotY(i * PI / 3).tr(.36, apex + .45 + (i % 2) * .16, 0); b.box(.07, .07, .07, i % 2 ? C.mana : '#ffd070', { em: .85 }); b.restore(); }
          }
          // bartizans on keep corners
          if (S.bart) for (const [x, z] of corners) at(b, x * kw / 2, top - .25, z * kw / 2, () => {
            b.cyl(.04, .19, .25, stoneCol, 8, { y: -.25 });
            b.cyl(.19, .19, .38, stoneCol, 8);
            b.cyl(.21, .21, .05, C.gold, 8, { y: .36 });
            coneRoof(b, .25, .55, S.roof, .4, { trim: C.gold, n: 2, seg: 8 });
            if (x + z === 2) { b.save().rotY(PI / 4).tr(0, 0, .19); stud(b, 0, .1, .08, .16, .02, C.glow, .7); b.restore(); }
          });
        }
        // main flag: on keep apex except lv6 (spire carries the crystal)
        if (S.cap !== 'spire') { pole(b, 0, 0, apex - .1, .75); flagPos = [kx + .05, apex + .5, kz]; }
      });
      // ---------- corner towers ----------
      if (S.tr) {
        const tops = [];
        // back tower first; order irrelevant for rendering
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          const back = x < 0 && z < 0, th = S.th + (back ? .15 : 0), rh = S.tr * (lv >= 4 ? 2.4 : 2.1);
          tower(b, R, x * H, z * H, S.tr, th, P, { stone: stoneCol, roof: S.roof, trim, rh, band: S.gold ? C.gold : C.dstone, finial: C.gold, win: !back });
          tops.push([x * H, P + th + rh, z * H, back]);
          if (S.fire && x > 0 && z > 0) at(b, x * H, 0, z * H, () => { b.save().rotY(PI / 4).tr(0, 0, S.tr); wallLamp(b, 0, P + th * .28); b.restore(); });
        }
        if (S.pen) tops.forEach(([x, y, z, back], i) => { if (!back && i !== 1) pennant(b, x, y + .2, z, ban, .45); });
        if (lv === 6) { const [x, y, z] = tops[1]; pole(b, x, z, y + .15, .7); flagPos = [x + .05, y + .7, z]; }
      }
      // ---------- gate ----------
      if (S.pal && lv === 1) { // timber gate in the palisade
        const gwid = .62, ph = S.palH + .42;
        at(b, 0, 0, H, () => {
          for (const s of [-1, 1]) at(b, s * (gwid / 2 + .06), 0, 0, () => { b.box(.15, ph, .15, C.woodD, { y: P }); b.fbox(.17, .17, 0, 0, .14, C.woodD, { y: P + ph }); });
          b.box(gwid + .3, .1, .14, C.woodD, { y: P + ph - .16 });
          // open gate leaves swung inward
          for (const s of [-1, 1]) at(b, s * gwid / 2, 0, -.02, () => { b.rotY(s * -1.2); b.box(.05, S.palH * .9, gwid / 2, vr(R, C.wood, .1), { y: P + .03, oz: 0 }); });
          lantern(b, .5, .22, P, .9);
        });
      } else {
        const gh = S.gh;
        at(b, 0, 0, gz, () => {
          wall(b, R, 'stone', gw, gh, gd, P, { stone: sh(stoneCol, 1.03), quoins: lv >= 3, base: 1, noCap: true });
          battlements(b, R, gw, gd, P + gh, stoneCol, { gold: S.gold });
          at(b, 0, 0, gd / 2, () => {
            archGate(b, .48, gh * .42, P, { port: 1, portUp: S.draw ? .75 : .2, key: S.gold ? C.gold : null });
            if (S.ban) banner(b, 0, P + gh - .04, .26, Math.min(.36, gh * .26), ban, C.gold, C.gold);
            else win(b, 0, P + gh * .74, .16, .16, C.dstone, { arch: 1 });
            if (S.fire && !S.gtur) for (const s of [-1, 1]) wallLamp(b, s * .38, P + gh * .45);
          });
          if (S.gtur) for (const s of [-1, 1]) {
            tower(b, R, s * (gw / 2 + .04), gd / 2 - .1, .24, gh + .12, P, { stone: stoneCol, band: C.gold, win: false, crenel: 6, rh0: .3 });
            if (S.pen) pennant(b, s * (gw / 2 + .04), P + gh + .2, gd / 2 - .1, ban, .5);
          }
          if (!S.gtur && lv >= 3) pyrRoof(b, gw - .2, .55, S.roof, P + gh + .1, { trim, finial: C.gold, n: 3 });
        });
        if (S.fire) for (const s of [-1, 1]) brazier(b, s * (gw / 2 + .45), 1.6, P, { metal: S.gold ? C.gold : C.iron });
      }
      // ---------- yard props ----------
      if (S.pal) {
        logs(b, 1.05, .75, P, 3, 1.3);
        barrel(b, -1.05, .75, P);
        if (lv === 2) { crate(b, R, -1.1, 1.08, P, .26, .3); barrel(b, .95, 1.1, P, .9); }
        else { sack(b, -.75, .95, P, .9); at(b, .75, P, 1.05, () => { b.box(.5, .03, .32, '#7a5a34'); for (let i = 0; i < 3; i++) at(b, -.16 + i * .16, .03, 0, () => { b.box(.06, .06, .06, C.leaf2); b.box(.1, .03, .04, C.leaf, { y: .05 }); }); }); }
      } else {
        // courtyard: well / training dummy glimpsed in front of keep
        at(b, .62, P, .62, () => { b.cyl(.2, .2, .22, C.stone2, 8); b.cyl(.15, .15, .01, '#3a6a9a', 8, { y: .22 }); for (const s of [-1, 1]) at(b, s * .17, 0, 0, () => b.box(.04, .38, .04, C.woodD, { y: .2 })); b.fbox(.46, .3, 0, .3, .14, lv >= 5 ? S.roof : C.woodD, { y: .56 }); });
        if (lv >= 6) for (const s of [-1, 1]) at(b, s * 1.62, P, 1.72, () => { b.cbox(.24, .36, .24, stoneCol, .03); b.cyl(.14, .14, .05, C.gold, 8, { y: .36 }); b.sphere(.1, '#c9a6ff', 6, { cy: .52, em: .65 }); });
      }
    });
    const flag = flagCloth(lv >= 5 ? (lv >= 6 ? C.violet : C.cloth) : C.team, lv >= 5 ? C.gold : C.woodD, C.gold);
    return { base, flag, flagPos };
  };
  /* ================= GOLD MINE ================= */
  HB3D.goldmine = (lv) => {
    lv = Math.max(1, Math.min(6, lv | 0));
    const R = rng(202 + lv * 5);
    const frameC = lv >= 5 ? C.iron : C.wood, fTrim = lv >= 5 ? C.gold : C.woodD;
    const tw = lv >= 4 ? .28 : 0;
    let pilePos, wheelPos;
    const base = G3.build(b => {
      const P = pad(b, R, 2.75, 2.75, { fill: C.dirt, cob: C.dirtD, rim: lv >= 3 ? C.stone2 : '#9a8a70', tufts: 8, dens: 1.1 });
      // craggy hill at back-left: stacked tilted slabs around a low core
      const hx = -.38, hz = -.45, hr = .9 + lv * .04, rc = lv >= 6 ? '#9c96a6' : C.stone2;
      at(b, hx, 0, hz, () => {
        b.sphere(hr, sh(rc, .9), 8, { cy: .05, sy: 1.05 });
        const rocks = [[.55, .2, .55, .35, 0], [-.55, .35, .5, .4, 1], [.15, -.45, .6, .55, 2], [.6, -.35, .45, .5, 3], [-.35, .6, .4, .25, 4], [.2, .3, .55, .95, 5], [-.3, -.2, .6, 1.05, 6], [.05, 0, .45, 1.45, 7], [.55, .55, .35, .2, 8]];
        rocks.forEach(([x, z, s, y, i]) => at(b, x * hr / .95, 0, z * hr / .95, () => {
          b.rotY(i * 1.3 + .4); b.rotZ(.25 * ((i % 3) - 1)); b.rotX(.15 * ((i % 2) * 2 - 1));
          b.cbox(s, s * .75, s * .85, vr(R, i % 2 ? C.stone : rc, .14), .06, { y: y * .85, top: i % 3 === 0 && lv < 6 ? '#78b848' : vr(R, C.stone, .1) });
        }));
        // gold veins / nuggets on visible side
        for (let i = 0; i < 5 + lv * 2; i++) {
          const a = .1 + R() * 1.5, el = .15 + R() * .8, rr = hr * 1.02;
          const x = Math.sin(a) * Math.cos(el) * rr, z = Math.cos(a) * Math.cos(el) * rr, y = .05 + Math.sin(el) * rr * 1.05;
          at(b, x, y, z, () => { b.rotY(R() * 3); b.rotX(R()); b.cbox(.1 + R() * .07, .08, .09, R() > .3 ? C.gold : '#ffd95a', .02, { y: -.04 }); });
        }
        if (lv >= 6) { crystal(b, -.1, hr * 1.25, -.15, .34, C.crystal, .55); crystal(b, .35, hr * .95, .05, .22, '#c99cff', .55); crystal(b, -.45, hr * .8, .3, .18, C.crystal, .55); }
        // grass tufts on top
        for (let i = 0; i < 4; i++) at(b, (R() - .5) * .6, hr * 1.05 + .1, (R() - .5) * .6, () => b.cyl(.08, 0, .16, C.grass2, 4));
      });
      // tunnel entrance in hill front
      const ex = -.3, ez = .4;
      at(b, ex, 0, ez, () => {
        b.box(.62, .74, .35, '#22190f', { y: P });
        at(b, 0, 0, .18, () => {
          if (lv >= 3) { // stone portal
            const sc = lv >= 6 ? '#bdb6c8' : C.stone;
            for (let i = 0; i < 4; i++) for (const s of [-1, 1]) at(b, s * .4, 0, 0, () => b.cbox(.21, .19, .22, vr(R, sc), .02, { y: P + i * .2 }));
            at(b, 0, P + .8, 0, () => { for (let i = 0; i < 7; i++) { b.save().rotZ(-PI / 2 + i * PI / 6).tr(0, .44, 0); b.cbox(.18, .19, .24, vr(R, sc), .02, { y: -.09 }); b.restore(); } });
            b.cbox(.22, .22, .26, lv >= 5 ? C.gold : C.stone2, .03, { y: P + 1.12 });
            if (lv >= 5) for (const s of [-1, 1]) at(b, s * .4, 0, .12, () => { b.box(.23, .05, .03, C.gold, { y: P + .25 }); b.box(.23, .05, .03, C.gold, { y: P + .6 }); });
            // hanging lamp in the arch
            at(b, 0, P + .78, .02, () => { b.box(.015, .14, .015, C.iron, { y: 0 }); b.box(.1, .12, .1, C.glow, { y: -.1, em: .8 }); b.box(.12, .03, .12, C.iron, { y: .02 }); });
          } else {
            for (const s of [-1, 1]) at(b, s * .36, 0, 0, () => b.box(.12, .82, .12, vr(R, C.wood), { y: P }));
            b.box(.95, .12, .14, C.wood, { y: P + .82 }); for (const s of [-1, 1]) at(b, s * .22, 0, 0, () => { b.rotZ(s * .7); b.box(.06, .3, .06, C.woodD, { y: P + .5 }); });
            if (lv >= 2) at(b, .38, P + .95, .05, () => { b.box(.14, .14, .14, C.glow, { em: .7, y: 0 }); b.box(.16, .03, .16, C.iron, { y: .14 }); });
            // plank sign "danger" X
            at(b, -.32, P + 1.0, .05, () => { b.rotZ(.12); b.cbox(.36, .16, .04, C.woodL, .01); at(b, 0, .08, .025, () => { b.save().rotZ(.6); b.box(.03, .16, .01, C.cloth, { y: -.08 }); b.restore(); b.save().rotZ(-.6); b.box(.03, .16, .01, C.cloth, { y: -.08 }); b.restore(); }); });
          }
          // shed awning (lv2+)
          if (lv >= 2) at(b, 0, 0, .12, () => {
            const ay = lv >= 3 ? P + 1.32 : P + .96;
            for (const s of [-1, 1]) b.box(.06, .06, .5, C.woodD, { y: ay - .04 }), at(b, s * .45, 0, .22, () => b.box(.07, ay - P, .07, C.woodD, { y: P }));
            b.save().rotY(PI / 2); roof(b, R, .6, 1.15, .32, lv >= 6 ? C.gold : lv >= 5 ? C.blue : C.roof, ay, { trim: fTrim, side: C.woodD, row: .14 }); b.restore();
          });
        });
        // rails + sleepers
        for (const s of [-1, 1]) at(b, s * .16, 0, .72, () => b.box(.04, .05, 1.6, C.iron2, { y: P + .04 }));
        for (let i = 0; i < 6; i++) at(b, 0, 0, .1 + i * .24, () => b.box(.48, .04, .1, vr(R, C.woodD), { y: P }));
        // mine cart
        at(b, 0, P + .09, .95, () => {
          for (const s of [-1, 1]) for (const zz of [-1, 1]) at(b, s * .21, .07, zz * .17, () => { b.rotZ(PI / 2); b.cyl(.08, .08, .05, C.iron, 8, { y: -.025 }); b.cyl(.03, .03, .06, C.gold, 5, { y: -.03 }); });
          b.fbox(.46, .56, .56, .66, .3, lv >= 5 ? '#6a5a48' : C.wood, { y: .06 });
          b.box(.5, .03, .6, C.woodD, { y: .24 });
          faces(b, .56, .66, len => { stud(b, 0, .32, len + .03, .05, .03, lv >= 5 ? C.gold : C.iron); stud(b, 0, .1, len + .03, .05, .03, C.iron); for (const s of [-1, 1]) stud(b, s * len * .4, .1, .04, .26, .035, C.iron); });
          pilePos = [ex, P + .09 + .3, ez + .95];
        });
      });
      // tools leaning on hill: pickaxe + shovel
      at(b, .3, P, .55, () => { b.rotY(-.5); b.rotX(-.25); b.box(.04, .62, .04, C.woodD); at(b, 0, .6, 0, () => { b.rotZ(PI / 2); b.fbox(.06, .04, .0, .02, .22, C.steel, { y: 0 }); b.save().sc(-1, 1, 1); b.restore(); }); at(b, 0, .6, 0, () => { b.rotZ(-PI / 2); b.fbox(.06, .04, 0, .02, .2, C.steel); }); });
      at(b, -.95, P, .55, () => { b.rotY(.4); b.rotX(-.2); b.box(.035, .6, .035, C.woodD, { y: .12 }); b.fbox(.16, .03, .12, .03, .16, C.iron2, { y: -.02 }); });
      // headframe + shaft (right side)
      const sx = .62, sz = -.2, wy = 1.55 + tw;
      at(b, sx, 0, sz, () => {
        b.cbox(.66, .16, .66, lv >= 3 ? C.stone2 : C.wood, .03, { y: P }); b.box(.42, .17, .42, '#22190f', { y: P });
        for (const s of [-1, 1]) for (const zz of [-.16, .16]) at(b, s * .32, P, zz, () => { b.rotZ(s * .2); b.box(.1, wy - P + .05, .1, frameC); });
        for (const yy of [.7, 1.15]) for (const zz of [-.16, .16]) if (yy < wy - P - .1) at(b, 0, 0, zz, () => b.box(.62 - yy * .2, .07, .08, frameC, { y: P + yy }));
        for (const zz of [-.16, .16]) at(b, 0, P + .35, zz, () => { b.rotZ(.75); b.box(.05, .7, .05, sh(frameC, .85), { y: -.35 }); });
        b.box(.3, .1, .45, sh(frameC, .85), { y: wy - .08 });
        if (lv >= 5) for (const s of [-1, 1]) for (const yy of [.7, 1.15]) at(b, s * (.31 - yy * .1), P + yy + .03, .21, () => b.box(.04, .04, .03, C.gold));
        // little roof cap over wheel axle (lv3+)
        if (lv >= 3) { for (const zz of [-.16, .16]) at(b, 0, 0, zz, () => b.box(.07, .5 + tw * .3, .07, frameC, { y: wy })); b.cbox(.2, .08, .5, fTrim, .02, { y: wy + .5 + tw * .3 }); at(b, 0, wy + .45 + tw * .3, 0, () => { b.rotX(PI / 2); b.cyl(.08, .08, .1, lv >= 5 ? C.gold : C.iron, 8, { y: -.05 }); }); if (lv >= 4) b.sphere(.06, lv >= 5 ? C.gold : C.woodD, 6, { cy: wy + .66 + tw * .3 }); }
        // rope + bucket
        at(b, .34 + tw * .3, 0, .0, () => b.box(.025, wy - P - .1, .025, '#d8c08a', { y: P + .1 }));
        at(b, .34 + tw * .3, P + .55, 0, () => { b.cyl(.09, .11, .16, C.wood, 7); b.cyl(.1, .1, .02, C.gold, 7, { y: .16 }); b.sphere(.08, C.gold, 5, { cy: .17, sy: .5 }); });
        wheelPos = [sx, wy, sz + .02];
      });
      // yard props
      if (lv >= 2) { barrel(b, 1.08, .72, P, .9); sack(b, .78, 1.08, P, .85, '#d8c08a'); }
      if (lv >= 3) crate(b, R, 1.05, 1.12, P, .28, .4);
      if (lv >= 3) { // sign post with gold nugget
        at(b, -1.0, P, 1.0, () => { b.box(.07, .7, .07, C.woodD); at(b, 0, .55, .05, () => { b.rotY(-.5); b.cbox(.42, .2, .04, C.woodL, .015); at(b, 0, .1, .025, () => { b.rotZ(PI / 4); b.box(.08, .08, .02, C.gold, { y: -.04 }); }); }); });
      }
      if (lv >= 4) lantern(b, -1.15, .2, P, .8);
      if (lv >= 4) at(b, .42, P, 1.15, () => { b.rotY(.5); for (let i = 0; i < 3; i++) at(b, (i - 1) * .1, i % 2 * .02, 0, () => b.cbox(.12, .08, .2, C.gold, .02)); b.cbox(.1, .08, .18, C.gold, .02, { y: .08 }); }); // gold ingots
      if (lv >= 6) at(b, 1.05, P, .2, () => { b.cbox(.3, .25, .3, C.stone2, .04); b.cyl(.14, .14, .04, C.gold, 8, { y: .25 }); crystal(b, 0, .45, 0, .2, C.crystal, .55); });
    });
    const WR = .36 + tw * .25, wcol = lv >= 6 ? C.gold : lv >= 5 ? C.iron : C.wood;
    const wheel = G3.build(b => {
      const ns = lv >= 4 ? 8 : 6, nr = 12;
      for (let i = 0; i < nr; i++) { b.save().rotZ(i * 2 * PI / nr).tr(0, WR, 0); b.box(2 * WR * Math.sin(PI / nr) + .02, .09, .09, i % 2 ? wcol : sh(wcol, .85), { y: -.045 }); b.restore(); }
      for (let i = 0; i < ns; i++) { b.save().rotZ(i * 2 * PI / ns); b.box(.05, WR, .05, lv >= 5 ? C.iron : C.woodD); b.restore(); }
      b.save().rotX(PI / 2); b.cyl(.09, .09, .14, lv >= 5 ? C.gold : C.iron, 8, { y: -.07 }); b.cyl(.035, .035, .45, C.iron, 6, { y: -.3 }); b.restore();
      if (lv >= 3) for (let i = 0; i < ns; i++) { b.save().rotZ(i * 2 * PI / ns + PI / ns).tr(0, WR, 0); b.box(.05, .05, .11, lv >= 5 ? C.gold : C.iron, { y: -.025 }); b.restore(); }
    });
    const pile = G3.build(b => {
      const R2 = rng(77);
      b.sphere(.2, '#d9a520', 7, { cy: 0, sy: .55 });
      const ns = [[0, .1, 0, .1], [.13, .04, .08, .08], [-.12, .05, .06, .085], [.04, .05, -.13, .08], [-.06, .06, .14, .075], [.16, .02, -.08, .07], [-.15, .02, -.1, .07], [.02, .17, .02, .07], [.08, .12, .1, .06]];
      ns.forEach(([x, y, z, r], i) => at(b, x, y, z, () => { b.rotY(R2() * 3); b.rotZ(R2() - .5); b.cbox(r * 1.6, r * 1.2, r * 1.4, i % 3 ? C.gold : '#ffd95a', r * .3, { y: -r * .4 }); }));
    });
    return { base, wheel, wheelPos, pile, pilePos };
  };

  /* ================= MANA PUMP ================= */
  HB3D.manapump = (lv) => {
    lv = Math.max(1, Math.min(6, lv | 0));
    const R = rng(303 + lv * 3);
    const r = .42 + lv * .045, H = .95 + lv * .1, mc = lv >= 3 ? C.iron : C.wood, trim = lv >= 5 ? C.gold : (lv >= 3 ? '#5c6270' : C.woodD);
    const rcol = lv >= 6 ? C.violet : lv >= 4 ? '#8a3fa8' : C.roof;
    let liquidPos, liquidH, tb;
    const base = G3.build(b => {
      const P = pad(b, R, 2.75, 2.75, { fill: lv >= 4 ? '#b3a9b6' : '#bba98c', cob: lv >= 4 ? '#c4bac8' : '#c4b89c', tufts: 8, dens: 1.1 });
      const cx = -.12, cz = -.1;
      b.save().tr(cx, 0, cz);
      // plinth ring of blocks
      b.cyl(r + .42, r + .48, .14, sh(C.stone2, .9), 12, { y: P });
      for (let i = 0; i < 12; i++) { b.save().rotY(i * PI / 6 + .26).tr(0, 0, r + .37); b.cbox(.36, .17, .2, vr(R, lv >= 4 ? '#a59fb0' : C.stone), .04, { y: P }); b.restore(); }
      b.cyl(r + .3, r + .3, .2, lv >= 4 ? '#a59fb0' : C.stone, 12, { y: P + .1 });
      tb = P + .3;
      b.cyl(r + .08, r + .1, .16, trim, 12, { y: tb - .02 });
      b.cyl(r + .05, r + .05, .04, mc, 12, { y: tb + .14 });
      const t0 = tb + .16;
      liquidPos = [cx, t0, cz]; liquidH = H - .04;
      // top cap: lv1-2 wooden cone, lv3-4 iron dome, lv5+ onion dome
      b.cyl(r + .1, r + .06, .14, trim, 12, { y: t0 + H });
      const ty = t0 + H + .14;
      if (lv <= 2) { coneRoof(b, r + .12, .5, C.wood, ty, { n: 3, seg: 12, trim: C.woodD }); b.sphere(.09, C.mana, 6, { cy: ty + .58, em: .5 }); }
      else if (lv <= 4) { b.cyl(r + .02, .2, .26, mc, 12, { y: ty }); for (let i = 0; i < 12; i++) { b.save().rotY(i * PI / 6).tr(0, 0, r - .04); b.box(.03, .03, .03, C.gold, { y: ty + .05 }); b.restore(); } b.cyl(.1, .1, .2, C.iron, 8, { y: ty + .26 }); b.sphere(.12, C.mana, 6, { cy: ty + .56, em: .5 }); }
      else { b.cyl(r + .02, r * .7, .12, mc, 12, { y: ty }); b.sphere(r * .78, rcol, 10, { cy: ty + .28, sy: 1.0 }); for (let i = 0; i < 6; i++) { b.save().rotY(i * PI / 3); b.box(.04, r * 1.2, .04, C.gold, { y: ty + .1 }); b.restore(); } b.cyl(.09, .015, .55, C.gold, 6, { y: ty + .5 + r * .5 }); if (lv >= 6) crystal(b, 0, ty + r + .95, 0, .26, C.crystal, .6); else b.sphere(.07, C.gold, 6, { cy: ty + r + .62 }); }
      // vertical struts with rivets
      const ns = lv >= 2 ? 4 : 3;
      for (let i = 0; i < ns; i++) { b.save().rotY(PI / 4 + i * 2 * PI / ns).tr(0, 0, r + .07); b.box(.08, H + .02, .08, mc, { y: t0 - .01 }); if (lv >= 3) for (let k = 0; k < 4; k++) b.box(.04, .04, .05, C.gold, { y: t0 + .1 + k * H * .27 }); b.restore(); }
      if (lv >= 3) for (let k = 1; k <= (lv >= 4 ? 2 : 1); k++) { const yy = t0 + H * k / ((lv >= 4 ? 2 : 1) + 1); b.cyl(r + .06, r + .06, .05, trim, 14, { y: yy, open: true }); }
      // gauge dial on front
      at(b, 0, t0 + H * .15, r + .12, () => { b.save().rotX(PI / 2); b.cyl(.1, .1, .05, trim, 10, { y: -.04 }); b.cyl(.08, .08, .06, C.cream, 10, { y: -.04 }); b.restore(); b.save().tr(0, 0, .03).rotZ(-.7); b.box(.015, .07, .01, C.cloth); b.restore(); });
      // catwalk ring with railing (lv4+)
      if (lv >= 4) {
        const cy = t0 + H * .55, cr = r + .3;
        b.cyl(cr, cr, .05, C.iron2, 12, { y: cy });
        for (let i = 0; i < 12; i++) { b.save().rotY(i * PI / 6).tr(0, 0, cr - .02); b.box(.03, .25, .03, trim, { y: cy + .05 }); b.restore(); }
        b.cyl(cr, cr, .03, trim, 12, { y: cy + .28, open: 1 });
        // ladder from ground to catwalk on the front
        at(b, -.35, 0, cr - .02, () => { for (const s of [-1, 1]) at(b, s * .1, 0, 0, () => b.box(.03, cy - P + .3, .03, C.iron, { y: P })); for (let k = 1; k < 6; k++) b.box(.22, .025, .025, C.iron2, { y: P + k * (cy - P) / 6 }); });
      }
      b.restore();
      // pump house (+X side): small timber shed with roof and crank wheel
      at(b, .95, 0, .75, () => {
        const hw = .55, hd = .58, hh = .55;
        wall(b, R, lv >= 3 ? 'stone' : 'plank', hw, hh, hd, P, { stone: '#a59fb0', noCap: 1 });
        at(b, 0, 0, hd / 2, () => { door(b, 0, P, .22, .34, { frame: C.woodD, step: false }); });
        at(b, hw / 2, 0, 0, () => { b.rotY(PI / 2); win(b, 0, P + .25, .16, .16, C.woodD, { glass: '#ff9cff', em: .55 }); });
        b.save().rotY(PI / 2); roof(b, R, hd + .2, hw + .25, .38, rcol, P + hh, { trim, side: lv >= 3 ? C.stone2 : C.wood, row: .14 }); b.restore();
        chimney(b, R, -.12, -.15, P + hh, .5, C.iron2, { w: .14 });
        // crank wheel on the +X wall
        at(b, hw / 2 + .06, P + .3, -.12, () => { b.rotZ(PI / 2); b.cyl(.17, .17, .03, trim, 10, { open: 1 }); b.cyl(.04, .04, .08, C.iron, 6, { y: -.02 }); for (let i = 0; i < 3; i++) { b.save().rotY(i * PI / 3); b.box(.32, .02, .02, mc, { y: .015 }); b.restore(); } });
      });
      // pipe from pump house to tank
      at(b, .55, 0, .58, () => { b.cyl(.06, .06, .5, C.iron, 6, { y: P }); at(b, 0, P + .5, 0, () => { b.rotZ(PI / 2); b.cyl(.06, .06, .8, C.iron, 6, { y: -.02 }); b.cyl(.08, .08, .05, trim, 6, { y: .4 }); }); at(b, -.78, P + .5, 0, () => { b.rotX(PI / 2); b.cyl(.06, .06, .35, C.iron, 6, { y: -.02 }); }); });
      // feed pipe from the ground (-X front)
      at(b, cx - r - .4, 0, .65, () => { b.cyl(.1, .1, .45, mc, 8, { y: P }); b.cyl(.13, .13, .06, trim, 8, { y: P + .42 }); b.cyl(.06, .06, .05, C.mana, 8, { y: P + .48, em: .6 }); at(b, 0, P + .25, 0, () => { b.rotZ(PI / 2); b.cyl(.05, .05, .18, C.cloth, 6, { y: -.09 }); }); });
      // mana crystals sprouting from the ground (lv3+)
      if (lv >= 3) { crystal(b, -1.05, P + .02, .95, .15, C.crystal, .55); crystal(b, -.88, P + .02, 1.1, .1, '#c99cff', .55); }
      // rune stones (lv4+)
      if (lv >= 4) for (const [x, z] of [[-1.05, -1.05], [1.05, -1.0], [-1.1, .2]]) at(b, x, P, z, () => { b.cbox(.18, .42, .14, C.dstone, .03); b.box(.08, .14, .16, C.mana, { y: .17, em: .6 }); });
      if (lv >= 5) for (let ring = 0; ring < (lv >= 6 ? 2 : 1); ring++) at(b, cx, 0, cz, () => {
        const rr = r + .45 + ring * .08, yy = tb + .16 + H * (ring ? .85 : .25), n = 16;
        for (let i = 0; i < n; i++) { if (i % 4 === 3) continue; b.save().rotY(i * 2 * PI / n + ring * .3).tr(0, 0, rr); b.box(2 * rr * Math.sin(PI / n) * .9, .05, .035, ring ? C.crystal : C.mana, { y: yy, em: .6 }); b.restore(); }
      });
      if (lv >= 2) barrel(b, -1.08, -.6, P, .9, { col: '#7a4a8a', top: C.mana });
      if (lv >= 3) crate(b, R, 1.05, -.95, P, .26, .3);
      if (lv >= 2) lantern(b, -.35, 1.12, P, .75, { col: '#ff9cff' });
    });
    const liquid = G3.build(b => { b.cyl(r - .02, r - .02, 1, C.mana, 12, { em: .35 }); b.cyl(r * .45, r * .45, 1.002, sh(C.mana, 1.15), 8, { em: .5, y: -.001 }); for (let i = 0; i < 5; i++) at(b, Math.cos(i * 2.4) * r * .55, .2 + i * .15, Math.sin(i * 2.4) * r * .55, () => b.sphere(.04, '#ffb0ff', 4, { cy: 0, em: .8 })); });
    const glass = G3.build(b => { b.save().tr(-.12, 0, -.1); b.cyl(r + .02, r + .02, H, '#a8d4ee', 14, { y: tb + .16 }); for (let i = 0; i < 2; i++) { b.save().rotY(.35 + i * .3).tr(0, 0, r + .035); b.box(.04 + i * .03, H * .8, .01, '#ffffff', { y: tb + .16 + H * .1 }); b.restore(); } b.restore(); });
    return { base, liquid, liquidPos, liquidH, glass };
  };

  /* ================= BUILDER HUT ================= */
  HB3D.builderhut = (lv) => {
    lv = Math.max(1, Math.min(6, lv | 0));
    const R = rng(404 + lv * 11);
    const rc = lv >= 6 ? C.violet : lv >= 5 ? C.blue : lv >= 3 ? C.roof : '#b5763c';
    const trim = lv >= 5 ? C.gold : C.woodD;
    let flagPos;
    const base = G3.build(b => {
      const P = pad(b, R, 1.8, 1.8, { fill: '#bfa47a', cob: '#a88c62', tufts: 6, rim: lv >= 3 ? C.stone2 : '#9a8a70', dens: 1.2 });
      const W = .95 + (lv >= 4 ? .08 : 0), D = .85, z0 = -.25, x0 = -.22;
      b.save().tr(x0, 0, z0);
      let y = P;
      if (lv >= 3) { wall(b, R, 'stone', W + .04, .22, D + .04, y, { rh: .11 }); y += .22; }
      const wh = lv >= 3 ? .58 : .7;
      wall(b, R, lv >= 2 ? 'timber' : 'plank', W, wh, D, y, { noBrace: true });
      at(b, 0, 0, D / 2, () => {
        door(b, -.2, P, .28, .42, { frame: C.woodD, step: true, col: lv >= 5 ? '#5a6ea8' : C.woodD });
        win(b, .24, y + .14, .18, .2, C.woodD, { shutter: lv < 5 ? '#4f8a3a' : null, flowers: lv >= 2 });
        // big hammer sign over the door
        sign(b, -.2 + .25, P + .78, .3, .18, () => { b.save().rotZ(.6); b.box(.03, .14, .02, C.woodD, { y: -.07 }); b.box(.1, .05, .025, lv >= 5 ? C.gold : C.iron, { y: .05 }); b.restore(); }, { board: lv >= 5 ? '#e8c060' : C.woodL });
      });
      at(b, W / 2, 0, 0, () => { b.rotY(PI / 2); win(b, -.1, y + .14, .2, .22, C.woodD, { flowers: lv >= 4 }); });
      y += wh;
      // roof with a patch of odd tiles at low levels
      roof(b, R, W + .4, D + .36, .6, rc, y, { trim, side: lv >= 2 ? C.plaster : C.wood, row: .15, finial: lv >= 5 ? C.gold : null });
      if (lv >= 4) at(b, .15, y + .06, (D + .36) / 2 - .3, () => { b.box(.3, .32, .3, C.plaster); at(b, 0, 0, .15, () => win(b, 0, .08, .14, .14, C.woodD, {})); b.save().rotY(PI / 2); roof(b, R, .48, .44, .2, rc, .32, { trim, side: C.plaster, row: .12 }); b.restore(); });
      if (lv <= 2) at(b, .15, y + .3, (D + .36) / 4 + .03, () => { b.rotX(Math.atan2(.6, (D + .36) / 2)); b.box(.22, .03, .18, '#8a6a40', { y: .02 }); for (const s of [-1, 1]) b.box(.02, .035, .2, C.iron, { y: .03 }); });
      // crooked chimney
      at(b, -W * .3, 0, -.15, () => { b.rotZ(lv <= 2 ? .1 : 0); chimney(b, R, 0, 0, y - .1, .78, lv >= 3 ? C.stone2 : C.brick); });
      if (lv >= 6) crystal(b, .2, y + .6 + .3, 0, .18, C.crystal, .6);
      pole(b, -W / 2 - .22, 0, y + .6 - .14, .55); flagPos = [x0 - W / 2 - .17, y + .6 + .26, z0];
      b.restore();
      // lean-to workshop awning on the +X side
      at(b, .58, 0, -.05, () => {
        const ah = P + .78;
        for (const zz of [-.3, .3]) at(b, .2, 0, zz, () => b.box(.07, ah - P - .08, .07, C.woodD, { y: P }));
        at(b, .03, ah, 0, () => { b.rotZ(-.35); for (let i = 0; i < 6; i++) at(b, 0, 0, -.33 + i * .132, () => b.box(.55, .035, .125, vr(R, lv >= 5 ? '#6a9ad8' : C.woodL, .12))); });
        // workbench under awning
        at(b, .05, P, 0, () => {
          for (const s of [-1, 1]) for (const zz of [-1, 1]) at(b, s * .12, 0, zz * .22, () => b.box(.05, .3, .05, C.woodD));
          b.cbox(.32, .06, .58, C.wood, .015, { y: .3 });
          at(b, 0, .36, -.1, () => { b.rotY(.3); b.box(.04, .03, .2, C.woodD); b.box(.08, .05, .04, C.iron, { y: .0 }); }); // hammer
          at(b, .02, .36, .15, () => { b.rotY(-.4); b.box(.07, .02, .2, '#c8c8cc'); b.box(.05, .05, .06, C.woodD, { y: 0 }); }); // saw
          if (lv >= 3) at(b, -.05, .36, .02, () => b.cyl(.05, .05, .05, '#d8b07a', 6)); // rope coil
        });
      });
      // ladder leaning on the roof (+Z side)
      at(b, -.75, P, -.45, () => { b.rotZ(.25); for (const s of [-1, 1]) at(b, 0, 0, s * .1, () => b.box(.035, 1.0, .035, C.wood)); for (let i = 1; i < 6; i++) b.box(.03, .025, .2, C.woodD, { y: i * .17 }); });
      // stacks: planks & bricks
      at(b, -.55, P, .6, () => { for (let i = 0; i < 3; i++) at(b, 0, i * .05, 0, () => { b.rotY(.2 + i * .1); b.box(.45, .045, .1, vr(R, '#d8b07a')); }); });
      if (lv >= 2) at(b, .62, P, .65, () => { for (let i = 0; i < 5; i++) at(b, (i % 2) * .12 - .06, (i >> 1) * .07, 0, () => b.cbox(.11, .065, .2, vr(R, C.brick), .01)); });
      // sawhorse with log (lv3+)
      if (lv >= 3) at(b, -.15, P, .7, () => { b.rotY(.15); for (const s of [-1, 1]) at(b, s * .15, 0, 0, () => { for (const t of [-1, 1]) at(b, 0, 0, t * .05, () => { b.rotX(t * .3); b.box(.03, .25, .03, C.woodD); }); }); b.box(.4, .04, .04, C.wood, { y: .22 }); at(b, 0, .3, 0, () => { b.rotZ(PI / 2); b.cyl(.06, .06, .5, '#8a5a30', 6, { y: -.25, top: C.woodL }); }); });
      // wheelbarrow (lv4+)
      if (lv >= 4) at(b, -.72, P, .05, () => { b.rotY(.6); at(b, .2, .09, 0, () => { b.rotX(PI / 2); b.cyl(.09, .09, .04, C.woodD, 8, { y: -.02 }); }); b.fbox(.32, .26, .4, .32, .14, lv >= 5 ? C.iron2 : C.wood, { y: .1 }); for (const s of [-1, 1]) at(b, -.15, .1, s * .1, () => { b.rotZ(-.2); b.box(.3, .03, .03, C.woodD); }); for (let i = 0; i < 3; i++) at(b, (i - 1) * .08, .25, 0, () => b.cbox(.08, .05, .15, vr(R, C.brick), .01)); });
      // small crane (lv5+)
      if (lv >= 5) at(b, .65, P, -.6, () => { b.box(.08, 1.25, .08, lv >= 6 ? C.iron2 : C.wood); b.box(.6, .06, .06, lv >= 6 ? C.iron2 : C.wood, { y: 1.2 }); at(b, .25, 1.2, 0, () => { b.box(.015, .45, .015, '#d8c08a', { y: -.45 }); b.box(.12, .1, .12, C.gold, { y: -.55 }); }); at(b, -.15, 1.03, 0, () => { b.rotZ(.8); b.box(.04, .25, .04, C.woodD); }); });
      if (lv >= 4) lantern(b, -.78, .72, P, .7, {});
      if (lv >= 5) barrel(b, .78, .22, P, .65);
    });
    const flag = flagCloth(lv >= 5 ? '#e09a2a' : '#e0b030', lv >= 5 ? C.gold : C.woodD, C.woodD);
    return { base, flag, flagPos };
  };

  /* ================= BARRACKS ================= */
  HB3D.barracks = (lv) => {
    lv = Math.max(1, Math.min(6, lv | 0));
    const R = rng(505 + lv * 13);
    const rc = lv >= 6 ? C.violet : lv >= 5 ? '#a8382c' : C.roof, trim = lv >= 5 ? C.gold : sh(rc, .62);
    const stoneCol = lv >= 6 ? '#b4aea6' : C.stone;
    let flagPos;
    const base = G3.build(b => {
      const P = pad(b, R, 2.75, 2.75, { fill: C.dirt, cob: C.dirtD, tufts: 8, dens: .9 });
      const W = 1.75 + (lv >= 4 ? .15 : 0), D = 1.2, x0 = -.15, z0 = -.45;
      b.save().tr(x0, 0, z0);
      let y = P;
      const f1 = lv >= 3 ? ['stone', .78] : ['plank', .75], f2 = lv >= 2 ? (lv >= 5 ? ['stone', .52] : ['timber', .5]) : null;
      wall(b, R, f1[0], W, f1[1], D, y, { stone: stoneCol, quoins: lv >= 4, base: 1, noCap: !!f2 });
      at(b, 0, 0, D / 2, () => {
        door(b, 0, P, .5, .56, { frame: lv >= 3 ? C.dstone : C.woodD, band: lv >= 5 ? C.gold : C.iron, key: lv >= 5 ? C.gold : null });
        win(b, -W * .36, P + .28, .2, .28, C.woodD, { arch: lv >= 3 }); win(b, W * .36, P + .28, .2, .28, C.woodD, { arch: lv >= 3 });
        // row of shields on the facade
        const sc = [C.team, C.cloth, C.team, C.cloth];
        if (lv >= 5) { banner(b, -W * .19, P + f1[1] - .04, .2, .38, C.cloth, C.gold, C.gold); banner(b, W * .19, P + f1[1] - .04, .2, .38, C.cloth, C.gold, C.gold); }
        else if (lv >= 2) for (const s of [-1, 1]) shield(b, s * W * .19, P + .55, .11, sc[(s + 1) / 2], lv >= 3 ? C.iron : C.woodD, lv >= 3 ? C.gold : C.iron);
      });
      at(b, W / 2, 0, 0, () => { b.rotY(PI / 2); win(b, -.28, P + .28, .2, .28, C.woodD, { arch: lv >= 3 }); win(b, .28, P + .28, .2, .28, C.woodD, { arch: lv >= 3 }); });
      y += f1[1];
      if (f2) {
        b.box(W + .12, .07, D + .12, lv >= 5 ? C.gold : C.woodD, { y: y - .02 });
        wall(b, R, f2[0], W + .06, f2[1], D + .06, y, { stone: sh(stoneCol, .96) });
        at(b, 0, 0, (D + .06) / 2, () => { for (const xx of [-.5, 0, .5]) win(b, xx * W * .8, y + .12, .17, .22, C.woodD, { flowers: lv < 5, arch: lv >= 5 }); });
        at(b, W / 2 + .03, 0, 0, () => { b.rotY(PI / 2); win(b, 0, y + .12, .18, .24, C.woodD); });
        y += f2[1];
      }
      const RH = lv >= 4 ? .95 : .85;
      roof(b, R, W + .45, D + .55, RH, rc, y, { trim, side: f2 && f2[0] === 'timber' ? C.plaster : f1[0] === 'plank' ? C.wood : C.stone2, finial: lv >= 5 ? C.gold : null, crest: lv >= 6 ? C.gold : null });
      // crossed swords emblem on the +X gable
      at(b, (W + .45) / 2 + .05, y + RH * .34, 0, () => { b.rotY(PI / 2);
        b.save().rotX(PI / 2); b.cyl(.3, .3, .06, lv >= 5 ? C.gold : C.wood, 8, { y: -.03, rot: PI / 8 }); b.cyl(.25, .25, .08, lv >= 3 ? C.team : C.cloth, 8, { y: -.03, rot: PI / 8 }); b.restore();
        for (const s of [-1, 1]) at(b, 0, 0, .06, () => {
          b.rotZ(s * PI / 4); b.box(.07, .5, .03, C.steel, { y: -.2 }); b.box(.2, .045, .05, C.gold, { y: -.22 }); b.box(.05, .12, .05, C.woodD, { y: -.34 }); b.sphere(.04, C.gold, 5, { cy: -.37 });
          b.fbox(.07, .03, 0, 0, .09, C.steel, { y: .3 });
        });
      });
      if (lv >= 2) chimney(b, R, -W * .3, -.25, y, RH + .1);
      b.restore();
      // corner watchtower (lv4+), front-left
      let px = x0 + W / 2 + .2, py = y + RH, pz = z0;
      if (lv >= 4) {
        const tx = -1.0, tz = .62, th = lv >= 5 ? 1.55 : 1.5;
        at(b, tx, 0, tz, () => {
          if (lv >= 5) { wall(b, R, 'stone', .55, th, .55, P, { stone: stoneCol, quoins: 1 }); at(b, 0, 0, .275, () => win(b, 0, P + .8, .12, .22, C.dstone, { arch: 1 })); }
          else { for (const [a, c] of corners) at(b, a * .22, 0, c * .22, () => b.box(.1, th, .1, C.wood, { y: P })); for (const yy of [.45, 1.0]) faces(b, .5, .5, len => { stud(b, 0, P + yy, len, .07, .05, C.woodD); at(b, 0, P + yy + .25, 0, () => { b.rotZ(.7); b.box(.05, .7, .04, C.woodD, { y: -.35 }); }); }, true); }
          b.cbox(.75, .1, .75, C.woodD, .02, { y: P + th });
          if (lv >= 5) battlements(b, R, .65, .65, P + th + .1, stoneCol, { gold: lv >= 6 });
          else faces(b, .72, .72, len => { for (let i = 0; i < 4; i++) at(b, -len / 2 + .09 + i * (len - .18) / 3, 0, 0, () => b.box(.06, .25, .06, C.wood, { y: P + th + .1 })); stud(b, 0, P + th + .3, len, .05, .05, C.wood); }, true);
          for (const [a, c] of corners) at(b, a * .3, 0, c * .3, () => b.box(.05, .32, .05, C.woodD, { y: P + th + .1 }));
          pyrRoof(b, .9, .55, rc, P + th + .42, { n: 3, trim, finial: lv >= 5 ? C.gold : null });
          // horn on the tower
          at(b, .3, P + th + .28, .38, () => { b.rotZ(-1.1); b.cyl(.025, .06, .22, C.cream, 6); });
        });
        px = tx; py = P + th + .97; pz = tz;
      }
      pole(b, px, pz, py - .05, .6); flagPos = [px + .05, py + .37, pz];
      // training yard: dummy (+X,+Z corner)
      at(b, .95, P, .78, () => {
        b.cyl(.13, .15, .06, C.woodD, 6);
        b.cyl(.04, .04, .9, C.woodD, 6);
        b.cyl(.15, .12, .42, C.straw, 7, { y: .32 }); b.cyl(.155, .155, .04, '#a07a40', 7, { y: .5 });
        b.sphere(.13, C.straw, 7, { cy: .87 });
        at(b, 0, .66, 0, () => { b.rotZ(PI / 2); b.cyl(.03, .03, .64, C.woodD, 5, { y: -.32 }); });
        at(b, .05, .9, .11, () => { b.box(.04, .04, .04, C.dark); at(b, -.1, 0, 0, () => b.box(.04, .04, .04, C.dark)); });
        if (lv >= 3) at(b, 0, 1.0, 0, () => { b.cyl(.15, .12, .08, C.iron2, 7); b.sphere(.04, C.cloth, 4, { cy: .1 }); }); // helmet
        at(b, 0, .45, .14, () => { b.save().rotX(PI / 2); b.cyl(.07, .07, .02, C.cloth, 8); b.cyl(.035, .035, .03, C.cream, 8); b.restore(); });
      });
      // archery target (+X side)
      if (lv >= 2) at(b, 1.12, P, -.05, () => { b.rotY(PI / 2 - .4); for (const s of [-1, 1]) at(b, s * .14, 0, -.06, () => { b.rotX(-.2); b.box(.05, .65, .05, C.woodD); }); at(b, 0, .48, .0, () => { b.rotX(PI / 2 - .2); b.cyl(.24, .24, .06, C.straw, 10, { y: -.03 }); b.cyl(.18, .18, .07, C.cream, 10, { y: -.03 }); b.cyl(.12, .12, .08, C.cloth, 10, { y: -.03 }); b.cyl(.05, .05, .09, C.gold, 8, { y: -.03 }); for (const [a, d] of [[.5, .07], [2.3, .1]]) at(b, Math.cos(a) * d, .04, Math.sin(a) * d, () => { b.box(.015, .2, .015, C.woodD); b.box(.04, .04, .01, C.cream, { y: .17 }); }); }); });
      // weapon rack (front-left)
      at(b, -.42, P, .92, () => {
        b.rotY(.25);
        for (const s of [-1, 1]) at(b, s * .32, 0, 0, () => b.box(.06, .6, .06, C.woodD));
        b.box(.72, .05, .07, C.wood, { y: .52 }); b.box(.72, .05, .07, C.wood, { y: .1 });
        for (let i = 0; i < 4; i++) at(b, -.22 + i * .15, 0, .04, () => {
          if (i % 2) { b.box(.03, .75, .03, C.woodD, { y: .06 }); b.fbox(.06, .02, 0, 0, .14, C.steel, { y: .81 }); }
          else { b.box(.04, .45, .02, C.steel, { y: .2 }); b.box(.13, .03, .04, lv >= 5 ? C.gold : C.iron, { y: .18 }); b.box(.035, .12, .035, C.woodD, { y: .06 }); }
        });
        if (lv >= 2) at(b, .48, .0, .05, () => { b.save().rotX(PI / 2 - .3); b.cyl(.17, .17, .05, C.team, 8, { y: 0 }); b.cyl(.06, .06, .07, C.gold, 6); b.restore(); });
      });
      if (lv >= 3) { barrel(b, 1.12, -.75, P, .85); barrel(b, 1.12, -1.08, P, .8); }
      if (lv >= 3) lantern(b, .45, 1.05, P, .8);
      if (lv >= 6) { crystal(b, x0, y + RH + .45, z0, .24, C.crystal, .55); brazier(b, .3, 1.12, P, { metal: C.gold }); }
    });
    const flag = flagCloth(lv >= 5 ? C.cloth : C.team, lv >= 5 ? C.gold : C.woodD, lv >= 5 ? C.gold : '#e8e0c8');
    return { base, flag, flagPos };
  };

  /* ================= HERO ALTAR ================= */
  HB3D.altar = (lv) => {
    lv = Math.max(1, Math.min(6, lv | 0));
    const R = rng(606 + lv * 17);
    let heroY;
    const base = G3.build(b => {
      const P = pad(b, R, 1.8, 1.8, { tufts: 6, cobble: false, fill: lv >= 4 ? '#b3a9b6' : '#b9ad94' });
      const sc = lv >= 6 ? '#bdb6c8' : lv >= 3 ? C.stone : '#b3a896';
      let y = P;
      const tiers = lv >= 3 ? [[.8, .13], [.68, .13], [.57, .14]] : [[.78, .15], [.62, .17]];
      tiers.forEach(([r, h], i) => {
        b.cyl(r, r, h, sh(sc, .8), 14, { y });
        for (let k = 0; k < 14; k++) { b.save().rotY(k * 2 * PI / 14 + i * .2).tr(0, 0, r - .06); b.cbox(2 * r * Math.sin(PI / 14) * .95, h - .01, .14, vr(R, sc, .12), .025, { y }); b.restore(); }
        y += h;
      });
      const tr = tiers[tiers.length - 1][0] - .08;
      b.cyl(tr, tr, .03, sh(sc, 1.08), 14, { y });
      if (lv >= 4) b.cyl(tr + .02, tr + .02, .035, C.gold, 14, { y: y - .005, open: 1 });
      // front steps
      at(b, 0, 0, 0, () => { b.rotY(PI / 4); for (let i = 0; i < tiers.length; i++) at(b, 0, P, tiers[0][0] - .05 - i * .12, () => b.cbox(.42, (i + 1) * (y - P) / tiers.length, .16, vr(R, sc, .08), .02)); });
      // rune ring
      { const n = 12, rr = .4; for (let i = 0; i < n; i++) { if (i % 3 === 2) continue; b.save().rotY(i * 2 * PI / n).tr(0, 0, rr); b.box(.14, .02, .04, lv >= 6 ? C.crystal : lv >= 4 ? C.mana : '#f2a030', { y: y + .02, em: .6 }); b.restore(); } }
      if (lv >= 5) b.cyl(.12, .12, .02, C.gold, 8, { y: y + .02 });
      heroY = y + .03;
      // standing stones / pillars around (back arc so the hero stays visible)
      const nP = lv >= 3 ? 3 : 2, pr = .78;
      const angs = nP === 3 ? [-PI * .75, -PI * .25 - .25, -PI * 1.25 + .25] : [-PI * .25 - .5, -PI * 1.25 + .5];
      angs.forEach((a, i) => (lv >= 5 && i === 0) ? 0 : at(b, Math.cos(a) * pr, P, Math.sin(a) * pr, () => {
        b.rotY(-a);
        const ph = lv >= 5 ? 1.2 : lv >= 3 ? 1.0 : .8;
        if (lv >= 3) { b.cbox(.24, .1, .24, C.dstone, .02); b.cyl(.09, .08, ph - .2, sc, 8, { y: .1 }); for (let k = 0; k < 3; k++) b.cyl(.1, .1, .03, lv >= 5 ? C.gold : C.dstone, 8, { y: .25 + k * (ph - .45) / 2, open: 1 }); b.cbox(.22, .1, .22, lv >= 5 ? C.gold : C.dstone, .02, { y: ph - .1 }); }
        else { b.rotZ(.06); b.fbox(.24, .16, .16, .1, ph, vr(R, C.stone2), { top: '#78b848' }); stud(b, 0, ph * .45, .08, .14, .09, '#f2a030', .6); }
        if (lv >= 3) crystal(b, 0, ph + .12, 0, .13, lv >= 6 ? C.crystal : lv >= 4 ? C.mana : '#f2a030', .6);
      }));
      // back arch (lv5+): two pillars and a lintel behind the dais
      if (lv >= 5) at(b, -.6, P, -.6, () => {
        b.rotY(PI / 4);
        b.cbox(.9, .12, .2, C.dstone, .02, { y: 1.3 }); b.box(.94, .05, .22, C.gold, { y: 1.42 }); b.fbox(.5, .14, 0, .1, .22, sc, { y: 1.47 }); b.sphere(.08, C.gold, 6, { cy: 1.74 });
        for (const s of [-1, 1]) at(b, s * .38, 0, 0, () => { b.cbox(.18, 1.3, .18, sc, .03); b.box(.21, .06, .21, C.gold, { y: 1.12 }); });
        at(b, 0, 1.0, 0, () => { b.box(.7, .02, .02, C.gold, { y: 0 }); banner(b, 0, .25, .28, .42, lv >= 6 ? C.violet : C.cloth, C.gold, C.gold); });
      });
      // braziers on screen left/right
      const fc = lv >= 6 ? C.crystal : '#ff9a2a', fc2 = lv >= 6 ? '#e3ccff' : '#ffe066';
      for (const [bx, bz] of [[.66, -.36], [-.36, .66]]) at(b, bx, P, bz, () => {
        b.cbox(.24, .12, .24, C.dstone, .03);
        const ph = lv >= 4 ? .55 : .38;
        if (lv >= 3) b.cyl(.08, .06, ph, sc, 6, { y: .12 }); else b.box(.1, ph, .1, C.woodD, { y: .12 });
        const by = .12 + ph;
        b.cyl(.08, .18, .13, lv >= 5 ? C.gold : C.iron, 8, { y: by }); b.cyl(.19, .19, .03, lv >= 5 ? C.gold : C.iron, 8, { y: by + .12, top: '#5a3020' });
        b.cyl(.13, 0, .3, fc, 6, { y: by + .14, em: .85 }); b.cyl(.08, 0, .2, fc2, 5, { y: by + .15, em: .95, rot: .5 });
      });
      // floating halo of crystals (lv6)
      if (lv >= 6) for (let i = 0; i < 8; i++) { const a = i * PI / 4; at(b, Math.cos(a) * .55, heroY + 1.15 + (i % 2) * .08, Math.sin(a) * .55, () => crystal(b, 0, 0, 0, .07, i % 2 ? C.crystal : C.gold, .7)); }
      if (lv >= 2) for (const [x, z] of [[.75, .75]]) at(b, x, P, z, () => { b.cbox(.2, .26, .2, C.stone2, .03); b.sphere(.08, lv >= 6 ? C.crystal : lv >= 4 ? C.mana : '#f2a030', 6, { cy: .34, em: .55 }); });
    });
    return { base, heroY };
  };

  /* ================= GUARD POST (2×2) ================= */
  HB3D.guardpost = (lv) => {
    lv = Math.max(1, Math.min(6, lv | 0));
    const R = rng(909 + lv * 19);
    const rc = lv >= 6 ? C.violet : lv >= 5 ? C.blue : C.roof, trim = lv >= 5 ? C.gold : C.woodD;
    const stoneCol = lv >= 6 ? '#b4aea6' : C.stone;
    let flagPos;
    const base = G3.build(b => {
      const P = pad(b, R, 1.72, 1.72, { fill: C.dirt, cob: C.dirtD, tufts: 0, rim: lv >= 3 ? C.stone2 : '#9a8a70', dens: 1.0 });
      const tx = -.18, tz = -.18, w = .95; // platform centre (back-left)
      const ph = lv >= 5 ? 1.05 : lv >= 3 ? .9 : .78; // platform height above pad
      at(b, tx, 0, tz, () => {
        // supports
        if (lv >= 5) { wall(b, R, 'stone', w - .1, ph, w - .1, P, { stone: stoneCol, quoins: 1, rh: .18 }); at(b, 0, 0, (w - .1) / 2, () => { door(b, 0, P, .26, .36, { frame: C.dstone, band: trim, step: false }); }); at(b, (w - .1) / 2, 0, 0, () => { b.rotY(PI / 2); win(b, 0, P + .5, .1, .16, C.dstone, { arch: 1 }); }); }
        else if (lv >= 3) { wall(b, R, 'stone', w - .1, .35, w - .1, P, { stone: stoneCol, rh: .17 }); for (const [a, c] of corners) at(b, a * (w / 2 - .1), 0, c * (w / 2 - .1), () => b.box(.11, ph - .35, .11, C.wood, { y: P + .35 })); faces(b, w - .1, w - .1, len => { at(b, 0, P + .35 + (ph - .35) / 2, 0, () => { b.rotZ(.75); b.box(.05, (ph - .35) * 1.3, .04, C.woodD, { y: -(ph - .35) * .65 }); }); }, true); }
        else { for (const [a, c] of corners) at(b, a * (w / 2 - .1), 0, c * (w / 2 - .1), () => { b.rotZ(-a * .06); b.rotX(c * .06); b.cyl(.06, .055, ph, vr(R, C.wood), 6, { y: P }); }); faces(b, w - .1, w - .1, len => { at(b, 0, P + ph / 2, 0, () => { b.rotZ(.8); b.box(.05, ph * 1.25, .04, C.woodD, { y: -ph * .62 }); }); }, true); }
        // deck
        const dy = P + ph;
        b.cbox(w + .1, .08, w + .1, C.woodD, .02, { y: dy });
        for (let i = 0; i < 6; i++) at(b, -w / 2 + (i + .5) * w / 6 + .0, 0, 0, () => b.box(w / 6 - .015, .025, w + .06, vr(R, C.wood, .14), { y: dy + .08 }));
        // railing / parapet
        if (lv >= 5) battlements(b, R, w, w, dy + .08, stoneCol, { gold: lv >= 6 });
        else if (lv >= 2) faces(b, w + .06, w + .06, len => { for (let i = 0; i < 5; i++) at(b, -len / 2 + .05 + i * (len - .1) / 4, 0, 0, () => b.box(.05, .3, .05, C.woodD, { y: dy + .08 })); stud(b, 0, dy + .34, len + .04, .05, .05, C.wood); stud(b, 0, dy + .2, len, .03, .03, C.wood); }, true);
        else faces(b, w + .06, w + .06, (len, k) => { if (k < 2) for (let i = 0; i < 6; i++) at(b, -len / 2 + .06 + i * (len - .12) / 5, 0, 0, () => { b.cyl(.04, .04, .26 + (i % 2) * .05, vr(R, C.wood), 5, { y: dy + .08 }); b.cyl(.04, 0, .07, C.wood, 5, { y: dy + .34 + (i % 2) * .05 }); }); }, true);
        // shields hung on the railing (front & right faces)
        if (lv >= 3) faces(b, w + .14, w + .14, (len, k) => { const cols = k ? [C.cloth, C.team] : [C.team, C.cloth]; [-.22, .22].forEach((xx, i) => lv >= 5 ? kite(b, xx, dy + .32, .75, cols[i], C.gold, lv >= 6 ? C.gold : C.cream) : shield(b, xx, dy + .25, .1, cols[i], C.iron, lv >= 4 ? C.gold : C.iron)); });
        // roof over deck (lv4+)
        if (lv >= 4) {
          for (const [a, c] of corners) at(b, a * (w / 2 - .02), 0, c * (w / 2 - .02), () => b.box(.06, .62, .06, lv >= 5 ? C.dstone : C.woodD, { y: dy + .08 }));
          pyrRoof(b, w + .3, .55, rc, dy + .7, { n: 3, trim });
        }
        // brazier/lantern on deck
        if (lv >= 5) at(b, .18, dy + .1, .18, () => { b.cyl(.08, .14, .1, C.gold, 8); b.cyl(.1, 0, .22, C.ember, 6, { y: .1, em: .85 }); });
        else if (lv >= 2) at(b, .25, dy + .38, .48, () => { b.box(.1, .12, .1, C.glow, { em: .75 }); b.fbox(.13, .13, .02, .02, .06, C.iron, { y: .12 }); });
        // ladder (front, +Z) for wooden levels
        if (lv < 5) at(b, -.15, P, w / 2 + .12, () => { b.rotX(-.18); for (const s of [-1, 1]) at(b, s * .11, 0, 0, () => b.box(.035, ph + .3, .035, C.wood)); for (let i = 1; i < 6; i++) b.box(.22, .025, .03, C.woodD, { y: i * (ph + .2) / 6 }); });
        // banner pole at back-left corner of deck
        if (lv >= 4) { const fy = dy + .7 + .5; pole(b, 0, 0, fy, .55, lv >= 5 ? C.gold : C.wood); flagPos = [tx + .04, fy + .5, tz]; }
        else { const fx = -w / 2 + .04, fz = -w / 2 + .04, fh = 1.0;
          at(b, fx, dy, fz, () => { b.cyl(.04, .035, fh, C.woodD, 6, { y: 0 }); b.sphere(.06, C.wood, 6, { cy: fh + .04 }); });
          flagPos = [tx + fx + .04, dy + fh - .05, tz + fz]; }
        if (lv >= 6) at(b, 0, 0, (w - .1) / 2, () => { for (const s of [-1, 1]) banner(b, s * .3, dy - .02, .16, .42, C.cloth, C.gold, C.gold); });
      });
      // palisade around the back two edges (lv1-4) / stone low wall (lv5+)
      const ed = lv >= 5 ? .78 : .82;
      if (lv < 5) {
        for (let i = 0; i < 9; i++) { const t = -ed + i * (2 * ed) / 8, h = .38 + (i % 3) * .05; at(b, t, P, -ed, () => { b.cyl(.06, .06, h, vr(R, C.wood), 5); b.cyl(.06, 0, .1, C.woodL, 5, { y: h }); }); at(b, -ed, P, t, () => { b.cyl(.06, .06, h, vr(R, C.wood), 5); b.cyl(.06, 0, .1, C.woodL, 5, { y: h }); }); }
        for (const [x, z, rx] of [[0, -ed + .06, 0], [-ed + .06, 0, 1]]) at(b, x, P + .22, z, () => { if (rx) b.rotY(PI / 2); b.box(1.6, .05, .04, C.woodD); });
      } else {
        for (const [x, z, rx] of [[0, -ed, 0], [-ed, 0, 1]]) at(b, x, 0, z, () => { if (rx) b.rotY(PI / 2); b.box(1.7, .3, .16, sh(stoneCol, .8), { y: P }); stoneFace(b, R, 1.7, P, .3, stoneCol, .15); for (let i = 0; i < 5; i++) at(b, -.75 + i * .375, 0, 0, () => b.cbox(.16, .14, .18, stoneCol, .02, { y: P + .3 })); });
      }
      // weapon rack (front-right)
      at(b, .55, P, .45, () => {
        b.rotY(PI / 2 + .3);
        for (const s of [-1, 1]) at(b, s * .22, 0, 0, () => b.box(.05, .5, .05, C.woodD));
        b.box(.5, .04, .06, C.wood, { y: .44 }); b.box(.5, .04, .06, C.wood, { y: .08 });
        for (let i = 0; i < 3; i++) at(b, -.14 + i * .14, 0, .04, () => { b.box(.025, .66, .025, C.woodD, { y: .05 }); b.fbox(.05, .02, 0, 0, .12, lv >= 5 ? C.gold : C.steel, { y: .71 }); });
      });
      // shield & spear leaning (front-left)
      at(b, -.6, P, .62, () => { b.rotY(.3); b.rotX(-.3); b.save().rotX(PI / 2); b.cyl(.15, .15, .04, lv >= 4 ? C.team : C.wood, 8, { y: -.02 }); b.cyl(.05, .05, .06, lv >= 3 ? C.gold : C.iron, 6, { y: -.03 }); b.restore(); });
      at(b, .2, P, .7, () => { b.rotZ(-.2); b.rotX(-.1); b.box(.03, .9, .03, C.woodD); b.fbox(.05, .02, 0, 0, .14, C.steel, { y: .9 }); });
      if (lv >= 2) crate(b, R, .6, -.55, P, .24, .2);
      if (lv >= 3) barrel(b, .62, -.15, P, .7);
      if (lv >= 4) sack(b, .35, .7, P, .7);
      if (lv >= 6) brazier(b, -.6, .65, P, { metal: C.gold, stone: stoneCol });
    });
    const flag = flagCloth(lv >= 5 ? C.cloth : C.team, lv >= 5 ? C.gold : C.woodD, lv >= 4 ? C.gold : '#e8e0c8');
    return { base, flag, flagPos };
  };

  /* ================= SCAFFOLD (construction site) ================= */
  HB3D.scaffold = (s) => {
    s = Math.max(1, Math.min(4, s | 0));
    const R = rng(707 + s);
    return G3.build(b => {
      const w = s * .92, P = pad(b, R, w, w, { fill: C.dirt, cob: C.dirtD, rim: '#a08a6a', cobble: s > 1 });
      const sw = w * .7, H = .7 + s * .3, lev = s >= 2 ? 2 : 1;
      const pts = [];
      const nx = s >= 3 ? 3 : 2; for (let i = 0; i < nx; i++) pts.push(-sw / 2 + i * sw / (nx - 1));
      // poles
      for (const x of pts) for (const z of [-sw / 2, sw / 2]) at(b, x, P, z, () => b.box(.07, H, .07, C.wood));
      for (const z of pts) for (const x of [-sw / 2, sw / 2]) at(b, x, P, z, () => b.box(.07, H, .07, C.wood));
      // ledgers + planks
      for (let l = 1; l <= lev; l++) {
        const y = P + H * l / (lev + .3);
        faces(b, sw, sw, len => { b.box(len + .1, .05, .05, C.woodD, { y }); }, true);
        // planks on the front and right edge
        faces(b, sw, sw, len => { for (let i = 0; i < 3; i++) at(b, 0, 0, -.06 - i * .1, () => b.box(len + .14, .035, .09, vr(R, '#c89a5e'), { y: y + .05 })); });
      }
      // diagonal braces
      faces(b, sw, sw, len => { const a = Math.atan2(len, H * .8); at(b, -len / 2, P + .05, .03, () => { b.rotZ(-a); b.box(.04, Math.hypot(len, H * .8), .03, C.woodD); }); });
      // ladder
      at(b, sw / 2 + .06, P, sw * .1, () => { b.rotZ(-.12); for (const z of [-.1, .1]) at(b, 0, 0, z, () => b.box(.04, H * .9, .04, C.wood)); for (let i = 1; i < 6; i++) b.box(.03, .03, .22, C.woodD, { y: i * H * .15 }); });
      // half-built wall inside
      if (s >= 2) { b.box(sw * .8, .3, sw * .6, sh(C.stone, .8), { y: P }); stoneFace(b, R, sw * .8, P, .3, C.stone); }
      // crates & bricks
      crate(b, R, -w * .32, w * .32, P, .26, .4);
      if (s >= 2) crate(b, R, -w * .32 + .05, w * .32, P + .26, .2, .9);
      at(b, w * .3, P, w * .3, () => { for (let i = 0; i < (s >= 2 ? 9 : 5); i++) { const r = i < 4 ? 0 : i < 7 ? 1 : 2; at(b, ((i % 3) - 1) * .12 + r * .03, r * .07, ((i >> 1) % 2) * .1 - .05, () => b.cbox(.11, .07, .2, vr(R, '#c2603f', .16), .01)); } });
      if (s >= 2) at(b, w * .05, P, w * .36, () => { for (let i = 0; i < 3; i++) at(b, 0, i * .045, 0, () => { b.rotY(.15 - i * .12); b.box(.6, .04, .1, vr(R, '#d8b07a')); }); });
      if (s >= 3) barrel(b, -w * .34, -w * .3, P, .85);
      // hoist beam with rope & bucket on the top front corner
      at(b, sw / 2, P + H, sw / 2, () => { b.box(.06, .06, .5, C.woodD, { y: -.03 }); at(b, 0, 0, .24, () => { b.box(.015, H * .55, .015, '#d8c08a', { y: -H * .55 }); b.cyl(.07, .09, .12, C.wood, 7, { y: -H * .55 - .1 }); b.cyl(.075, .075, .02, C.iron, 7, { y: -H * .55 + .0 }); }); });
      // tarp draped over the right side
      if (s >= 2) at(b, sw / 2 + .04, 0, -sw * .1, () => { b.rotY(PI / 2); for (let i = 0; i < 4; i++) at(b, (i - 1.5) * sw * .14, 0, 0, () => b.box(sw * .14, H * .45, .02, i % 2 ? '#d8cfb8' : C.team, { y: P + H * .5 })); });
      if (s >= 3) lantern(b, -sw / 2 - .1, sw / 2 + .1, P, .7);
      // little sign: hammer & wrench colours
      at(b, 0, 0, sw / 2 + .03, () => { b.box(.36, .2, .03, '#f2c230', { y: P + H * .45 }); b.save().tr(0, P + H * .55, .02).rotZ(PI / 4); b.box(.04, .14, .01, C.dark, { y: -.07 }); b.restore(); b.save().tr(0, P + H * .55, .02).rotZ(-PI / 4); b.box(.04, .14, .01, C.dark, { y: -.07 }); b.restore(); });
    });
  };

  /* ================= RUBBLE ================= */
  HB3D.rubble = (s) => {
    s = Math.max(1, Math.min(4, s | 0));
    const R = rng(808 + s);
    return G3.build(b => {
      const w = s * .9;
      b.cyl(w * .48, w * .5, .03, '#5a5048', 10, { y: -.005 });
      b.cyl(w * .32, w * .34, .035, '#433a33', 9, { y: 0, rot: .3 });
      // broken stone chunks
      const n = 6 + s * 6;
      for (let i = 0; i < n; i++) {
        const a = R() * 2 * PI, d = Math.sqrt(R()) * w * .45, sz = .1 + R() * .16 * Math.min(1.6, .7 + s * .25);
        at(b, Math.cos(a) * d, 0, Math.sin(a) * d, () => { b.rotY(R() * 3); b.rotX((R() - .5) * .6); b.rotZ((R() - .5) * .6); b.cbox(sz * 1.2, sz * .7, sz, vr(R, i % 3 ? C.stone : C.stone2, .2), sz * .15, { y: -.02 }); });
      }
      // charred beams
      for (let i = 0; i < 2 + s; i++) {
        const a = R() * 2 * PI, d = R() * w * .35;
        at(b, Math.cos(a) * d, .05, Math.sin(a) * d, () => { b.rotY(R() * 3); b.rotZ((R() - .5) * .5); b.box(.08, .08, .4 + s * .1, i % 2 ? '#4f3a28' : C.woodD, { y: -.02 }); });
      }
      // broken wall stub
      at(b, -w * .2, 0, -w * .2, () => { b.box(w * .35, .25, .14, sh(C.stone2, .9)); b.box(w * .2, .1, .14, C.stone2, { y: .25 }); });
      // roof-tile shards and a snapped flag pole
      for (let i = 0; i < 3 + s * 2; i++) at(b, (R() - .5) * w * .7, .03, (R() - .5) * w * .7, () => { b.rotY(R() * 3); b.rotZ((R() - .5) * .5); b.box(.12, .03, .09, vr(R, C.roof, .15)); });
      if (s >= 2) at(b, w * .18, 0, -w * .05, () => { b.rotZ(-.9); b.rotY(.4); b.cyl(.035, .035, .55, C.woodD, 5); at(b, .03, .5, 0, () => b.box(.25, .16, .015, C.team, { y: -.16 })); });
      // embers
      for (let i = 0; i < 3 + s; i++) at(b, (R() - .5) * w * .6, .02, (R() - .5) * w * .6, () => b.box(.05, .03, .05, '#ff7a2a', { em: .7 }));
    });
  };
})();
