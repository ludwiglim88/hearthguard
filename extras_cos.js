/* Hearthguard: hero skins, castle banners and the weekly event.
   Models live in m3d/cosmetics.js (HCOS3D). Game functions are wrapped by name through window.__hg.__hook, so the game
   code itself is untouched. State: S.cos = {own:{id:1}, skin:{hero:id}, ban:id, seen:{id:1}}; S.wev = {k (ISO year*100+week), pts, got:{tier:1}, hi}.
   Test hook: window.__hg.cos (mock a week rule, add points, unlock, equip). */
(function () {
'use strict';
const hg = () => window.__hg, C3 = () => window.HCOS3D;
const G = n => { try { return hg().__get(n); } catch (e) { return undefined; } };
const S_ = () => hg() && hg().S;
const call = (n, ...a) => { const f = G(n); return typeof f === 'function' ? f(...a) : undefined; };
const $ = id => document.getElementById(id);
const fmt = n => Math.floor(n).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const save = () => { try { call('save'); } catch (e) { } };
const toast = t => { try { call('toast', t); } catch (e) { } };
const modalOn = () => { const m = $('m'); return !!(m && m.classList.contains('on')); };

/* ======================= DATA ======================= */
const HERO_N = { knight: 'Knight', ranger: 'Ranger', mage: 'Mage' };
/* u: unlock route. silver/gold: medals earned in Trophies; camp: campaign chapter fully cleared (5 villages); event: weekly track; chest: Star Chest only */
const SKINS = [
  { id: 'k_frost', k: 'knight', n: 'Frost Guard', d: 'Ice-white plate, a crown of frost crystals and a snowflake cape.', u: { t: 'silver', n: 3 } },
  { id: 'k_ember', k: 'knight', n: 'Ember Paladin', d: 'Blackened steel with molten trims, a flame crest and horns.', u: { t: 'camp', n: 1 } },
  { id: 'k_lion', k: 'knight', n: 'Golden Lion', d: 'Gold plate, a lion mane round the helm and a crimson lion cape.', u: { t: 'gold', n: 2 } },
  { id: 'r_autumn', k: 'ranger', n: 'Autumn Stalker', d: 'Russet leathers, a mantle of fallen leaves and a maple pin.', u: { t: 'camp', n: 1 } },
  { id: 'r_owl', k: 'ranger', n: 'Night Owl', d: 'Dusk-indigo hood with owl tufts and glowing amber eyes.', u: { t: 'silver', n: 3 } },
  { id: 'r_sky', k: 'ranger', n: 'Sky Warden', d: 'White and sky-blue, a winged circlet and a feathered bow.', u: { t: 'gold', n: 2 } },
  { id: 'm_storm', k: 'mage', n: 'Storm Sage', d: 'Slate robes, a thundercloud hat brim and a lightning staff.', u: { t: 'silver', n: 3 } },
  { id: 'm_druid', k: 'mage', n: 'Verdant Druid', d: 'Moss-green robes, branch antlers and a blooming staff.', u: { t: 'camp', n: 1 } },
  { id: 'm_star', k: 'mage', n: 'Starweaver', d: 'Midnight robes, a halo of stars and a crescent-moon staff.', u: { t: 'gold', n: 2 } },
];
const BANNERS = [
  { id: 'b_royal', n: 'Royal Blue', d: 'The Castle colours you started with.', u: { t: 'free' } },
  { id: 'b_sun', u: { t: 'silver', n: 1 } },
  { id: 'b_chev', u: { t: 'camp', n: 2 } },
  { id: 'b_wood', u: { t: 'camp', n: 3 } },
  { id: 'b_frost', u: { t: 'gold', n: 1 } },
  { id: 'b_night', u: { t: 'chest' } },
  { id: 'b_crown', u: { t: 'event' } },
];
const BAN_D = { b_sun: 'Gold rays and a red sun.', b_chev: 'A white chevron and a gold tower.', b_wood: 'A gold oak on green and moss.', b_frost: 'Ice quarters and a snowflake.', b_night: 'A silver moon among stars.', b_crown: 'Gold border and a royal crown.' };
const ITEM = {}; for (const s of SKINS) ITEM[s.id] = Object.assign({ type: 'skin' }, s); for (const b of BANNERS) ITEM[b.id] = Object.assign({ type: 'ban' }, b);
const banName = id => ITEM[id] && (ITEM[id].n || (C3() && C3().BAN[id] && C3().BAN[id].n)) || id;
const itemName = id => ITEM[id] ? (ITEM[id].type === 'ban' ? banName(id) : ITEM[id].n) : id;

/* ======================= STATE ======================= */
function cos() { const S = S_(); if (!S) return null; let c = S.cos; if (!c || typeof c !== 'object') c = S.cos = {};
  if (!c.own || typeof c.own !== 'object') c.own = {}; if (!c.skin || typeof c.skin !== 'object') c.skin = {}; if (!c.seen || typeof c.seen !== 'object') c.seen = {};
  if (c.ban && !ITEM[c.ban]) delete c.ban; return c; }
function medals() { const o = [0, 0, 0]; try { const A = call('achS'), ACH = G('ACH'), mt = G('achMT'); if (!A || !ACH) return o;
  for (const a of ACH) { const g = A.got[a[0]] || 0; for (let i = 0; i < g; i++) o[mt(a, i)]++; } } catch (e) { } return o; }
const CH_N = 5;
function chapCleared(c) { const S = S_(), cp = (S && S.camp) || {}; for (let i = 1; i <= CH_N; i++) if (!((+cp[(c - 1) * CH_N + i] || 0) >= 1)) return false; return true; }
function chapDone(c) { const S = S_(), cp = (S && S.camp) || {}; let n = 0; for (let i = 1; i <= CH_N; i++) if ((+cp[(c - 1) * CH_N + i] || 0) >= 1) n++; return n; }
function chapName(c) { const CH = G('CHAPTERS'); return CH && CH[c - 1] ? CH[c - 1] : ''; }
/* condition met right now (owned items stay owned) */
function condMet(it) { const u = it.u; if (u.t === 'free') return true; if (u.t === 'silver') return medals()[1] >= u.n; if (u.t === 'gold') return medals()[2] >= u.n; if (u.t === 'camp') return chapCleared(u.n); return false; }
function owned(id) { const c = cos(), it = ITEM[id]; if (!c || !it) return false; return !!c.own[id] || it.u.t === 'free'; }
function progTxt(it) { const u = it.u, m = medals();
  if (u.t === 'silver') return 'Earn ' + u.n + ' silver medal' + (u.n > 1 ? 's' : '') + ' in Trophies · ' + Math.min(m[1], u.n) + '/' + u.n;
  if (u.t === 'gold') return 'Earn ' + u.n + ' gold medal' + (u.n > 1 ? 's' : '') + ' in Trophies · ' + Math.min(m[2], u.n) + '/' + u.n;
  if (u.t === 'camp') return 'Clear campaign Chapter ' + u.n + (chapName(u.n) ? ' (' + chapName(u.n) + ')' : '') + ' · ' + chapDone(u.n) + '/' + CH_N + ' villages';
  if (u.t === 'chest') return 'A rare find in the Star Chest';
  if (u.t === 'event') return 'Tier 10 of a weekly event track';
  return ''; }
const alsoTxt = it => it.u.t === 'chest' ? 'Also: the weekly event track.' : 'Also: a rare Star Chest find, or the weekly event track.';
/* grant: returns true if newly owned */
function grant(id, quiet) { const c = cos(); if (!c || !ITEM[id] || owned(id)) return false; c.own[id] = 1; save();
  if (!quiet) { const it = ITEM[id], mine = it.type === 'ban' || it.k === S_().hero; if (mine) toast((it.type === 'skin' ? 'New skin: ' : 'New banner: ') + itemName(id) + '! Equip it in Hero › ' + (it.type === 'skin' ? 'Wardrobe' : 'Banners')); }
  hudCard(); return true; }
/* poll unlock conditions (cheap: runs every 2s on the village) */
let initDone = false;
function checkUnlocks() { const c = cos(); if (!c) return; const quiet = !initDone; initDone = true;
  for (const id in ITEM) { const it = ITEM[id]; if (it.u.t === 'free' || c.own[id]) continue; if (condMet(it)) grant(id, quiet); } }
function lockedFor(type) { const S = S_(); return Object.values(ITEM).filter(it => it.type === type && !owned(it.id) && (type === 'ban' || it.k === S.hero)); }
function equippedSkin(k) { const c = cos(); if (!c) return null; const id = c.skin[k]; return id && ITEM[id] && ITEM[id].k === k && owned(id) ? id : null; }
function equippedBan() { const c = cos(); if (!c) return null; const id = c.ban; return id && id !== 'b_royal' && owned(id) ? id : null; }

/* ======================= 3D HOOKS ======================= */
let force = null, forceBan = undefined; /* preview overrides while drawing a wardrobe/banner preview */
function skinFor(k) { if (force && force.k === k) return force.id; const S = S_(); if (!S || k !== S.hero) return null; return equippedSkin(k); }
function MC() { return hg().__MC; }
/* static decor (the hero statue) is merged into cached map chunks: drop them so the statue redraws in the new colours */
function rebatch() { try { const SBC = G('SBC'); if (!SBC) return; for (const [, c] of SBC) if (c.mesh) G3.free(c.mesh); SBC.clear(); G3.shadowDirty = true; } catch (e) { } }
function hookAll() {
  const h = hg(); if (!h || !h.__hook) return false; const H = (n, w) => { try { return h.__hook(n, w); } catch (e) { return false; } }, ok = {};
  /* hero rig: the equipped skin replaces the base rig everywhere rigOf is used (village, raids, attacks, portraits) */
  ok.rigOf = H('rigOf', f => function (k) { const id = skinFor(k); if (!id || !C3()) return f(k); const key = 'u:' + k + '#' + id, mc = MC(); let r = mc.get(key); if (r) return r;
    try { r = C3().skinRig(k, id); } catch (e) { console.error(e); r = null; } if (!r) return f(k); mc.set(key, r); return r; });
  /* banner on the Castle and Flag Pole decoration; skin colours on the hero statue */
  ok.model = H('model', f => function (t, lv) {
    if (t === 'townhall' || t === 'd_flag') { const id = forceBan !== undefined ? forceBan : equippedBan(); if (!id || !C3()) return f(t, lv); const key = t + ':' + lv + '#' + id, mc = MC(); let m = mc.get(key); if (m) return m;
      const m0 = f(t, lv); if (!m0 || !m0.flag) return m0; m = Object.assign({}, m0, { flag: C3().banner(id, t === 'd_flag' ? 'flag' : 'castle') }); mc.set(key, m); return m; }
    if (t === 'd_statue') { const S = S_(), id = S && S.hero && equippedSkin(S.hero); if (!id || !C3() || lv > 3) return f(t, lv); const key = t + ':' + lv + '#' + id, mc = MC(); let m = mc.get(key); if (m) return m;
      const k0 = t + ':' + lv, old = mc.get(k0); mc.delete(k0); try { m = C3().remap(C3().statuePairs(id), () => f(t, lv), true); } finally { if (old) mc.set(k0, old); else mc.delete(k0); } mc.set(key, m); return m; }
    return f(t, lv); });
  /* rotating previews: drawn right before each frame so the main view repaints over the shared GL canvas */
  ok.render = H('render', f => function (...a) { try { previewTick(); } catch (e) { console.error(e); } return f.apply(this, a); });
  ok.openHero = H('openHero', f => function (...a) { const r = f(...a); injectTabs('hero'); return r; });
  ok.openStar = H('openStar', f => function (...a) { const S = S_(), n0 = S && S.stars || 0, r = f(...a); if (S && (S.stars || 0) < n0) chestRoll(); return r; });
  /* weekly event: points */
  ok.qEv = H('qEv', f => function (id, n) { const r = f(id, n); try { evPts(id, n == null ? 1 : +n); } catch (e) { } return r; });
  ok.qClaim = H('qClaim', f => function (i) { const d = call('qDay'), q = d && d.q[+i], was = q && q.c, r = f(i); if (q && q.c && !was) addPts(PTS.quest, 'quest'); return r; });
  /* weekly event: rules */
  ok.makeWave = H('makeWave', f => function (w) { const r = f(w); if (rule() === 'thief' && r && r.list && w >= 3) { const L = r.list, n = 2 + Math.floor(w / 5), lim = () => r.boss ? L.length - 1 : L.length;
      for (let i = 0; i < n; i++) L.splice(Math.floor(Math.random() * (lim() + 1)), 0, 'thief'); r.thf = n; } return r; });
  ok.applyWager = H('applyWager', f => function (wv) { const r = f(wv), R = hg().R; if (R && !R.atk && rule() === 'giant' && !R.giant) { R.giant = 1; R.hs *= 1.5; R.lootMul = (R.lootMul || 1) * 1.5; } return r; });
  ok.spawn = H('spawn', f => function (it) { const R = hg().R, n = R ? R.en.length : 0, r = f(it); if (R && R.giant) for (let i = n; i < R.en.length; i++) { const e = R.en[i]; e.bsz = (e.bsz || 1) * (e.boss ? 1.25 : 1.5); } return r; });
  ok.rollNight = H('rollNight', f => function (w) { const ru = rule(); if (ru === 'storm') return 'storm'; if (ru === 'blood' && w >= 9 && w !== 10 && Math.random() < 2 / 7) return 'blood'; return f(w); });
  ok.stormBolt = H('stormBolt', f => function (...a) { if (rule() !== 'storm' || Math.random() >= .3) return f(...a);
    const r0 = Math.random; let first = true; Math.random = function () { if (first) { first = false; return .01; } return r0(); }; try { return f(...a); } finally { Math.random = r0; } });
  ok.hurtE = H('hurtE', f => function (e, d) { const r = f(e, d); try { if (e && e.dead && e.loot && e.lootBack && !e.lb2 && rule() === 'thief') { e.lb2 = 1; const L = e.loot, R = hg().R; if (L.amt > 0 && R && !R.atk) { const got = call('gainR', L.res, L.amt) || 0; R.recovered = (R.recovered || 0) + got; R.festival = (R.festival || 0) + got; if (got) { try { G('fl')(e.x, e.y, 80, '+' + fmt(got) + ' festival bonus', L.res === 'gold' ? '#ffd84a' : '#ff8cff', 16); } catch (x) { } } } } } catch (x) { } return r; });
  let noEv = 0;
  ok.decoBonus = H('decoBonus', f => function (k) { const v = f(k); if (noEv) return v; const ru = rule(); if (ru === 'mana' && k === 'mana') return v + 1; if (ru === 'build' && k === 'build') return v + .25; return v; });
  ok.decoSum = H('decoSum', f => function (...a) { noEv++; try { return f(...a); } finally { noEv--; } });
  ok.openRaidPrompt = H('openRaidPrompt', f => function (...a) { const r = f(...a); try { wavePromptNote(); } catch (e) { } return r; });
  COS.hooks = ok; return true;
}

/* ======================= WEEKLY EVENT ======================= */
const RULES = {
  giant: { n: 'Giant Raiders', s: 'Giants', d: 'Raiders are 1.5× bigger with 1.5× HP. Wave loot ×1.5.', def: 1, c: '#d8642a' },
  mana: { n: 'Mana Surge', s: 'Mana ×2', d: 'Mana Pumps make double mana all week.', c: '#c04ad8' },
  blood: { n: 'Blood Moon Week', s: 'Blood Moon', d: 'Blood moons are 3× likelier (from wave 9). Survive one for loot ×2.', def: 1, c: '#c8202a' },
  thief: { n: 'Thief Festival', s: 'Thieves', d: 'More Thieves join each wave (from wave 3). Stolen loot comes back double when you stop them.', def: 1, c: '#5a7a3a' },
  storm: { n: 'Storm Season', s: 'Storms', d: 'A storm rolls in every night, and lightning strikes raiders far more often.', def: 1, c: '#3a5aa8' },
  build: { n: "Builder's Week", s: 'Builders', d: 'Every build and upgrade finishes 25% faster.', c: '#c8962a' },
};
const RORD = ['giant', 'mana', 'blood', 'thief', 'storm', 'build'];
const RICON = {
  giant: '<path d="M7 20v-5l-2-4 3-5h8l3 5-2 4v5z" fill="#c8762a" stroke="#2a1406" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10" cy="10" r="1.2" fill="#2a1406"/><circle cx="14" cy="10" r="1.2" fill="#2a1406"/><path d="M9 14h6" stroke="#2a1406" stroke-width="1.6" stroke-linecap="round"/><path d="M4 6l2 1M20 6l-2 1" stroke="#2a1406" stroke-width="1.6" stroke-linecap="round"/>',
  mana: '<path d="M12 2.5C9 7 6 10.5 6 14a6 6 0 0 0 12 0c0-3.5-3-7-6-11.5z" fill="#e07af0" stroke="#2a1406" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 13.5v3M12 12v6M14 13.5v3" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>',
  blood: '<circle cx="12" cy="12" r="8.5" fill="#d8202a" stroke="#2a1406" stroke-width="1.6"/><circle cx="9.5" cy="10" r="1.8" fill="#a8101a"/><circle cx="14.5" cy="14.5" r="1.3" fill="#a8101a"/><circle cx="14" cy="8.5" r="1" fill="#a8101a"/>',
  thief: '<path d="M5 11a7 7 0 0 1 14 0v2H5z" fill="#4a5a3a" stroke="#2a1406" stroke-width="1.6" stroke-linejoin="round"/><rect x="5" y="11" width="14" height="3.2" rx="1" fill="#2a1406"/><circle cx="9.5" cy="12.6" r="1" fill="#ffd84a"/><circle cx="14.5" cy="12.6" r="1" fill="#ffd84a"/><path d="M8 16.5h8l-1.5 4h-5z" fill="#ffd23a" stroke="#2a1406" stroke-width="1.4" stroke-linejoin="round"/>',
  storm: '<path d="M6 14a4.5 4.5 0 0 1 1.5-8.7A5.5 5.5 0 0 1 18 7a3.6 3.6 0 0 1 .5 7z" fill="#c8d0e0" stroke="#2a1406" stroke-width="1.5" stroke-linejoin="round"/><path d="M13 12l-3.5 5h3l-1.5 5 5-6.5h-3l1.5-3.5z" fill="#ffe14a" stroke="#2a1406" stroke-width="1.2" stroke-linejoin="round"/>',
  build: '<path d="M14 3l7 7-3 3-7-7z" fill="#ffd23a" stroke="#2a1406" stroke-width="1.5" stroke-linejoin="round"/><path d="M12.5 8.5L3.5 17.5l3 3 9-9" fill="#a8743f" stroke="#2a1406" stroke-width="1.5" stroke-linejoin="round"/><path d="M17 18.5l2-4 2 4-2 2z" fill="#fff" stroke="#2a1406" stroke-width="1.1"/>',
};
const rIcon = (k, sz) => '<svg viewBox="0 0 24 24" width="' + (sz || 24) + '" height="' + (sz || 24) + '" aria-hidden="true">' + (RICON[k] || '') + '</svg>';
const PTS = { win: 20, star: 5, kill: 1, boss: 10, quest: 15, camp: 5 };
const TIERS = [30, 80, 150, 240, 350, 480, 630, 800, 1000, 1250];
/* rewards per tier: [kind, scale] */
const TRW = [['gold', 1], ['mana', 1], ['gear', 0], ['both', 1], ['mana', 2], ['gear', 1], ['gold', 3], ['skin'], ['both', 3], ['ban']];
let MOCK = null; /* test: {rule, key} */
function isoWeek(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return { y, w, key: y * 100 + w }; }
/* local Monday 00:00 that starts ISO week `key` */
function weekStart(key) { const y = Math.floor(key / 100), w = key % 100, j4 = new Date(y, 0, 4), dw = j4.getDay() || 7; return new Date(y, 0, 4 - (dw - 1) + (w - 1) * 7); }
function weekEnd(key) { const s = weekStart(key); return new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7).getTime(); }
function ruleOfKey(key) { const y = Math.floor(key / 100), w = key % 100; return RORD[((w * 5 + y * 3) % 6 + 6) % 6]; }
/* the active week never goes backwards: if the clock is rolled back, the latest week seen stays active (no replays) */
function ev() { const S = S_(); if (!S) return null; let e = S.wev; if (!e || typeof e !== 'object') e = S.wev = { k: 0, pts: 0, got: {} };
  const now = MOCK && MOCK.key || isoWeek(new Date()).key;
  if (!e.k || now > e.k) { e.k = now; e.pts = 0; e.got = {}; e.hi = 0; }
  if (!e.got || typeof e.got !== 'object') e.got = {}; e.pts = Math.max(0, +e.pts || 0); return e; }
function rule() { if (MOCK && MOCK.rule) return MOCK.rule; const e = ev(); return e ? ruleOfKey(e.k) : null; }
function tierOf(p) { let t = 0; while (t < TIERS.length && p >= TIERS[t]) t++; return t; }
function claimable() { const e = ev(); if (!e) return 0; let n = 0; for (let i = 0; i < TIERS.length; i++) if (e.pts >= TIERS[i] && !e.got[i]) n++; return n; }
function addPts(n, why) { const e = ev(); if (!e || !(n > 0)) return; const t0 = tierOf(e.pts); e.pts += Math.round(n); const t1 = tierOf(e.pts);
  if (t1 > t0) { e.hi = t1; const R = hg().R; const msg = 'Event tier ' + t1 + ' reached! Claim it from the event card'; if (R && !R.over) pendTier = msg; else toast(msg); }
  hudCard(); }
let pendTier = null;
function evPts(id, n) { const R = hg().R;
  if (id === 'kill') addPts(PTS.kill * n, id); else if (id === 'defwin') addPts(PTS.win, id); else if (id === 'stars') addPts(PTS.star * n, id); else if (id === 'boss') addPts(PTS.boss, id); else if (id === 'camp') addPts(PTS.camp, id);
  void R; }
function thLv() { try { return call('thLv') || 1; } catch (e) { return 1; } }
function rwAmt(sc) { return Math.round((300 + 220 * thLv()) * sc / 10) * 10; }
function rwInfo(i) { const [k, sc] = TRW[i], S = S_();
  if (k === 'gold' || k === 'mana') return { k, txt: fmt(rwAmt(sc)) + ' ' + k, ic: '<i class="' + (k === 'gold' ? 'coin' : 'drop') + '"></i>' };
  if (k === 'both') return { k, txt: fmt(rwAmt(sc)) + ' gold and mana', ic: '<i class="coin"></i>' };
  if (k === 'gear') return { k, txt: sc ? 'Rare or Epic hero gear' : 'Hero gear', ic: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 3l5 2 5-2 4 4-3 3v11H6V10L3 7z" fill="' + (sc ? '#c06aff' : '#5aa8ff') + '" stroke="#3a2a1a" stroke-width="1.4" stroke-linejoin="round"/></svg>' };
  if (k === 'skin') { const it = S && S.hero ? (lockedFor('skin')[0] || null) : null; return { k, id: it && it.id, txt: it ? it.n + ' skin' : 'A hero skin (you own them all: gold instead)', ic: skinDot(it ? it.id : null) }; }
  if (k === 'ban') { const it = ITEM.b_crown && !owned('b_crown') ? ITEM.b_crown : lockedFor('ban')[0]; return { k, id: it && it.id, txt: it ? banName(it.id) + ' banner' : 'A banner (you own them all: gold instead)', ic: it && C3() ? C3().bannerSvg(it.id, 30) : '' }; }
  return { k, txt: '' }; }
function skinDot(id) { const s = id && C3() && C3().SKINS[id]; const c = s ? s.sw : ['#c9ced6', '#9aa1ac', '#f2c230'];
  return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 9a7 7 0 0 1 14 0v4H5z" fill="' + c[0] + '" stroke="#2a1406" stroke-width="1.5"/><rect x="4" y="12" width="16" height="9" rx="3" fill="' + c[1] + '" stroke="#2a1406" stroke-width="1.5"/><path d="M8 9h8" stroke="' + c[2] + '" stroke-width="2.4"/></svg>'; }
function claimTier(i) { const e = ev(); if (!e || e.got[i] || e.pts < TIERS[i]) return; const w = rwInfo(i), [k, sc] = TRW[i]; let msg = '';
  const gR = (r, a) => call('gainR', r, a) || 0;
  if (k === 'gold' || k === 'mana') { const a = rwAmt(sc), g = gR(k, a); msg = '+' + fmt(g) + ' ' + k + (g < a ? ' (storage full)' : ''); }
  else if (k === 'both') { const a = rwAmt(sc), g = gR('gold', a), m = gR('mana', a); msg = '+' + fmt(g) + ' gold, +' + fmt(m) + ' mana'; }
  else if (k === 'gear') { const it = S_().hero ? call('gearDrop', sc ? 'camp' : 'chest') : null; if (it) msg = it.salv ? it.n + ' (bag full, salvaged)' : it.n; else { const g = gR('gold', rwAmt(2)); msg = '+' + fmt(g) + ' gold'; } }
  else if (k === 'skin' || k === 'ban') { if (w.id && grant(w.id, true)) msg = 'Unlocked ' + itemName(w.id) + '!'; else { const g = gR('gold', rwAmt(4)); msg = '+' + fmt(g) + ' gold'; } }
  e.got[i] = 1; save(); try { call('hud', true); } catch (x) { } toast('Tier ' + (i + 1) + ' claimed: ' + msg); hudCard(); }
function cdTxt() { const e = ev(); if (!e) return ''; let s = Math.max(0, (weekEnd(e.k) - Date.now()) / 1000); const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60);
  return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m + 'm ' + Math.floor(s % 60) + 's'; }
function openEvent() { const e = ev(); if (!e) return; const ru = rule(), R0 = RULES[ru], t = tierOf(e.pts), nx = TIERS[t], pv = t ? TIERS[t - 1] : 0, pc = nx ? (e.pts - pv) / (nx - pv) * 100 : 100;
  let h = '<div class="wev-rule" style="--rc:' + R0.c + '">' + rIcon(ru, 44) + '<div><small>This week · week ' + (e.k % 100) + '</small><b>' + R0.n + '</b><p>' + R0.d + '</p></div></div>';
  h += '<p class="wev-cd" role="timer" aria-live="off">Ends in <b id="wevcd">' + cdTxt() + '</b> · a new rule starts each Monday</p>';
  h += '<div class="wev-pts"><b>' + fmt(e.pts) + ' points</b><span>' + (nx ? fmt(nx - e.pts) + ' to tier ' + (t + 1) : 'Track complete!') + '</span></div><div class="capbar wev-bar" role="img" aria-label="Tier ' + t + ' of 10"><span style="width:' + Math.min(100, pc).toFixed(1) + '%"></span></div>';
  h += '<div class="wev-trk">';
  for (let i = 0; i < TIERS.length; i++) { const w = rwInfo(i), got = !!e.got[i], ok = e.pts >= TIERS[i];
    h += '<div class="wev-t' + (got ? ' got' : ok ? ' ok' : '') + (TRW[i][0] === 'skin' || TRW[i][0] === 'ban' ? ' big' : '') + '"><span class="wev-n">' + (i + 1) + '</span><span class="wev-ic">' + w.ic + '</span><div><b>' + esc(w.txt) + '</b><small>' + fmt(TIERS[i]) + ' points</small></div>'
      + (got ? '<span class="wev-ck" aria-label="Claimed">✓</span>' : ok ? '<button class="btn g" data-wev="' + i + '">Claim</button>' : '<span class="wev-lk">' + fmt(TIERS[i] - e.pts) + ' to go</span>') + '</div>'; }
  h += '</div><h4 class="wev-h">How to earn points</h4><ul class="wev-how"><li>Win a defense <b>+' + PTS.win + '</b></li><li>Each star (defense or attack) <b>+' + PTS.star + '</b></li><li>Each raider defeated <b>+' + PTS.kill + '</b></li><li>Defeat a boss <b>+' + PTS.boss + '</b></li><li>Claim a daily quest <b>+' + PTS.quest + '</b></li></ul>';
  call('openModal', 'Weekly event', h); }
/* wave prompt: mention the week's rule when it changes the defense */
function wavePromptNote() { const ru = rule(), R0 = RULES[ru]; if (!R0 || !R0.def) return; const mc = $('mc'); if (!mc || mc.querySelector('.wev-fev')) return; const nw = G('nextWave');
  let d = R0.d; if (ru === 'thief' && nw && nw.thf) d = nw.thf + ' extra Thieves tonight. Stop them and stolen loot comes back double.'; if (ru === 'blood') d = nw && nw.night === 'blood' ? 'Tonight is a blood moon! Survive it for loot ×2.' : 'Blood moons are 3× likelier this week (from wave 9).';
  const el = document.createElement('div'); el.className = 'fev wev-fev'; el.innerHTML = rIcon(ru, 22) + '<span><b>Weekly event: ' + R0.n + '.</b> ' + d + '</span>';
  const at = mc.querySelector('.fside') || mc.querySelector('.wgh'); if (at) at.parentNode.insertBefore(el, at); }
/* HUD card beside the quests button */
function hudCard() { const S = S_(); let el = $('wevc'); if (!S) return;
  if (!el) { el = document.createElement('button'); el.id = 'wevc'; el.type = 'button'; el.addEventListener('click', e => { e.stopPropagation(); openEvent(); }); document.body.appendChild(el); }
  const e = ev(), ru = rule(), R0 = RULES[ru], t = tierOf(e.pts), nx = TIERS[t], pv = t ? TIERS[t - 1] : 0, pc = nx ? (e.pts - pv) / (nx - pv) * 100 : 100, n = claimable();
  const key = ru + '|' + t + '|' + Math.round(pc) + '|' + n;
  if (el.dataset.k !== key) { el.dataset.k = key; el.style.setProperty('--rc', R0.c);
    el.innerHTML = '<span class="wi">' + rIcon(ru, 22) + '</span><span class="wt"><b' + (R0.s.length > 8 ? ' style="font-size:11px"' : '') + '>' + R0.s + '</b><span class="wb"><span style="width:' + Math.min(100, pc).toFixed(0) + '%"></span></span><small>Tier ' + t + '/10</small></span>' + (n ? '<span class="badge2 on">' + n + '</span>' : '');
    el.setAttribute('aria-label', 'Weekly event: ' + R0.n + ', tier ' + t + ' of 10' + (n ? ', ' + n + ' reward' + (n > 1 ? 's' : '') + ' to claim' : '')); }
  placeCard(); }
function placeCard() { const el = $('wevc'), q = $('questb'); if (!el) return; const S = S_(), R = hg().R;
  const show = q && q.offsetParent && !R && !document.body.classList.contains('raid') && !document.body.classList.contains('hgHud') && !(S && S.tut) && hg().__get('mode') === 'base';
  if (!show) { el.style.display = 'none'; return; } el.style.display = '';
  const r = q.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight; el.style.left = Math.round(r.right + 8) + 'px'; el.style.top = Math.round(r.top + r.height / 2 - h / 2) + 'px'; void w; }

/* ======================= STAR CHEST DROP ======================= */
function chestRoll() { const pool = lockedFor('skin').concat(lockedFor('ban')); if (!pool.length) return; const p = pool.some(it => it.u.t === 'chest') ? .3 : .22; if (Math.random() >= (COS.chestP != null ? COS.chestP : p)) return;
  const pri = pool.filter(it => it.u.t === 'chest'), src = pri.length && Math.random() < .5 ? pri : pool, it = src[Math.floor(Math.random() * src.length)] || pool[0];
  grant(it.id, true); const mc = $('mc'), b = mc && mc.querySelector('.btns');
  if (b) { const d = document.createElement('div'); d.className = 'cos-drop'; d.innerHTML = (it.type === 'skin' ? skinDot(it.id) : C3().bannerSvg(it.id, 40)) + '<div><small>Rare find!</small><b>' + esc(itemName(it.id)) + (it.type === 'skin' ? ' skin' : ' banner') + '</b><span>Equip it in Hero › ' + (it.type === 'skin' ? 'Wardrobe' : 'Banners') + '</span></div>'; b.parentNode.insertBefore(d, b); } }

/* ======================= WARDROBE + BANNERS ======================= */
let wSel = null, bSel = null;
function tabsHtml(on) { return '<div class="tabs cos-tabs" role="tablist">' + [['hero', 'Hero'], ['ward', 'Wardrobe'], ['ban', 'Banners']].map(([k, n]) => '<button role="tab" aria-selected="' + (k === on) + '" class="' + (k === on ? 'on' : '') + '" data-hcos="' + k + '">' + n + (k !== 'hero' && newCount(k) ? '<i class="tbdg">' + newCount(k) + '</i>' : '') + '</button>').join('') + '</div>'; }
function newCount(tab) { const c = cos(), S = S_(); if (!c || !S) return 0; let n = 0; for (const id in ITEM) { const it = ITEM[id]; if (it.u.t === 'free' || !owned(id) || c.seen[id]) continue; if (tab === 'ward' && it.type === 'skin' && it.k === S.hero) n++; if (tab === 'ban' && it.type === 'ban') n++; } return n; }
function injectTabs(on) { const b = document.querySelector('#mc .body'); if (!b || b.querySelector('.cos-tabs')) return; b.insertAdjacentHTML('afterbegin', tabsHtml(on)); }
function openWard() { const S = S_(); if (!S.hero) { call('chooseHero'); return; } const k = S.hero, c = cos(), list = [{ id: null, n: 'Classic', d: 'The look ' + (G('HEROES') && G('HEROES')[k] ? G('HEROES')[k].n : 'your hero') + ' first wore into battle.' }].concat(SKINS.filter(s => s.k === k));
  const eq = equippedSkin(k); if (wSel === undefined || (wSel && !ITEM[wSel]) || (wSel && ITEM[wSel].k !== k)) wSel = eq; const cur = wSel ? ITEM[wSel] : list[0], have = !wSel || owned(wSel), isEq = (wSel || null) === (eq || null);
  let h = tabsHtml('ward') + '<div class="cos-stage"><canvas class="cosprev" data-k="' + k + '" data-s="' + (wSel || '') + '" role="img" aria-label="' + esc(cur.n) + ' preview, turning"></canvas>' + (have ? '' : '<span class="cos-lockt">Locked</span>') + '</div>';
  h += '<div class="cos-info"><b>' + esc(cur.n) + '</b><p>' + esc(cur.d) + '</p>' + (have ? (isEq ? '<button class="btn gr" disabled>Equipped</button>' : '<button class="btn g" data-cosq="' + (wSel || 'classic') + '" data-first>Equip</button>') : '<p class="cos-how"><b>How to unlock:</b> ' + esc(progTxt(cur)) + '<br><small>' + alsoTxt(cur) + '</small></p>') + '</div>';
  h += '<div class="cos-grid" role="listbox" aria-label="Skins">' + list.map(s => { const o = !s.id || owned(s.id), on = (s.id || null) === (wSel || null), e = (s.id || null) === (eq || null), nw = s.id && o && !c.seen[s.id];
    return '<button class="cos-card' + (on ? ' on' : '') + (o ? '' : ' lock') + '" role="option" aria-selected="' + on + '"' + (on && !(have && !isEq) ? ' data-first' : '') + ' data-cosw="' + (s.id || 'classic') + '" aria-label="' + esc(s.n) + (o ? (e ? ', equipped' : '') : ', locked: ' + esc(progTxt(s))) + '"><canvas class="cosic" data-k="' + k + '" data-s="' + (s.id || '') + '"></canvas><b>' + esc(s.n) + '</b><small>' + (e ? 'Equipped' : o ? 'Owned' : esc(shortHow(s))) + '</small>' + (o ? '' : '<span class="cos-pad">' + LOCK + '</span>') + (nw ? '<span class="gnw"></span>' : '') + '</button>'; }).join('') + '</div>';
  h += '<p class="hxnote" style="margin-top:10px">Skins are cosmetic only: stats stay the same. Your skin shows in the village, in battles, on portraits and on the Hero Statue.</p>';
  call('openModal', 'Hero', h, true); for (const s of list) if (s.id && owned(s.id)) c.seen[s.id] = 1; snapIcons(); }
function shortHow(it) { const u = it.u; return u.t === 'silver' ? u.n + ' silver medal' + (u.n > 1 ? 's' : '') : u.t === 'gold' ? u.n + ' gold medal' + (u.n > 1 ? 's' : '') : u.t === 'camp' ? 'Clear Chapter ' + u.n : u.t === 'chest' ? 'Star Chest' : u.t === 'event' ? 'Weekly event' : ''; }
const LOCK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="#6b4a2a"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#6b4a2a" stroke-width="2.4"/></svg>';
function openBan() { const c = cos(), eq = c.ban && owned(c.ban) ? c.ban : 'b_royal'; if (!bSel || !ITEM[bSel]) bSel = eq; const cur = ITEM[bSel], have = owned(bSel), isEq = bSel === eq;
  let h = tabsHtml('ban') + '<div class="cos-stage ban"><canvas class="cosban" data-b="' + bSel + '" role="img" aria-label="' + esc(banName(bSel)) + ' on a flag pole"></canvas>' + (have ? '' : '<span class="cos-lockt">Locked</span>') + '</div>';
  h += '<div class="cos-info"><b>' + esc(banName(bSel)) + '</b><p>' + esc(cur.d || BAN_D[bSel] || '') + ' Flies over your Castle and every Flag Pole.</p>' + (have ? (isEq ? '<button class="btn gr" disabled>Flying now</button>' : '<button class="btn g" data-cosb="' + bSel + '" data-first>Raise banner</button>') : '<p class="cos-how"><b>How to unlock:</b> ' + esc(progTxt(cur)) + (cur.u.t === 'event' ? '' : '<br><small>' + alsoTxt(cur) + '</small>') + '</p>') + '</div>';
  h += '<div class="cos-grid bans" role="listbox" aria-label="Banners">' + BANNERS.map(b => { const o = owned(b.id), on = b.id === bSel, e = b.id === eq, nw = o && b.u.t !== 'free' && !c.seen[b.id];
    return '<button class="cos-card' + (on ? ' on' : '') + (o ? '' : ' lock') + '" role="option" aria-selected="' + on + '"' + (on && !(have && !isEq) ? ' data-first' : '') + ' data-cosv="' + b.id + '" aria-label="' + esc(banName(b.id)) + (o ? (e ? ', flying' : '') : ', locked: ' + esc(progTxt(b))) + '">' + (b.id === 'b_royal' ? royalSvg() : C3().bannerSvg(b.id, 64)) + '<b>' + esc(banName(b.id)) + '</b><small>' + (e ? 'Flying' : o ? 'Owned' : esc(shortHow(b))) + '</small>' + (o ? '' : '<span class="cos-pad">' + LOCK + '</span>') + (nw ? '<span class="gnw"></span>' : '') + '</button>'; }).join('') + '</div>';
  call('openModal', 'Hero', h, true); for (const b of BANNERS) if (owned(b.id)) c.seen[b.id] = 1; }
function royalSvg() { return '<svg viewBox="0 0 104 70" width="64" height="43" aria-hidden="true"><rect width="4" height="70" rx="2" fill="#7a4f2a"/><path d="M4 4H86L100 34L86 64H4Z" fill="#3f6fc8" stroke="#2a1406" stroke-width="2.5" stroke-linejoin="round"/><rect x="34" y="24" width="20" height="20" transform="rotate(45 44 34)" fill="#f2c230"/></svg>'; }
/* one-off portraits on the cards */
function snapIcons() { const snap = G('snap3D'), dr = G('drawRig'), EN = G('EN'), rig = G('rigOf'); if (!snap || !dr || !hg().use3D) return; let any = 0;
  for (const cv of document.querySelectorAll('#mc canvas.cosic')) { const k = cv.dataset.k, d = EN[k]; force = { k, id: cv.dataset.s || null }; try { const rg = rig(k), ht = (rg.height || 1.2) * 1.12 + .15, z = Math.min(cv.clientHeight * .9 / (ht * 39.2), cv.clientWidth * .9 / (d.r * 4 * 45));
      snap(cv, () => dr({ k, d, x: 0, y: 0, hd: -Math.PI * .15, seed: 1 }, { idle: 1 }), z, 0, 0, .94); any = 1; } catch (e) { console.error(e); } finally { force = null; } }
  if (any) hg().__render(); }
/* the turning preview, drawn from the render hook while the sheet is open */
let pvT = 0;
function previewTick() { if (!modalOn()) return; const cv = document.querySelector('#mc canvas.cosprev, #mc canvas.cosban'); if (!cv || !cv.clientWidth) return; const now = performance.now(); if (now - pvT < 40) return; pvT = now;
  const snap = G("snap3D"); if (!snap || !hg().use3D) return; const a = COS.pvA != null ? COS.pvA : now / 1000 * .9;
  if (cv.classList.contains('cosprev')) { const k = cv.dataset.k, EN = G('EN'), d = EN[k], dr = G('drawRig'), rg0 = G('rigOf'); force = { k, id: cv.dataset.s || null };
    try { const rg = rg0(k), ht = (rg.height || 1.2) * 1.12 + .25 + (k === 'mage' ? .35 : 0), z = Math.min(cv.clientHeight * .74 / (ht * 39.2), cv.clientWidth * .8 / (d.r * 4 * 45));
      snap(cv, () => { dr({ k, d, x: 0, y: 0, hd: a, seed: 1 }, { idle: 1 }); const fl = G('flat'), disc = G('discM'); if (fl && disc) fl(G3.M4.s(.55, 1, .55), "#000000", .18, disc); }, z, 0, 0, .86); } finally { force = null; } }
  else { const id = cv.dataset.b; forceBan = id === 'b_royal' ? null : id; try { const md = G('model'), m = md('d_flag', 1), M4 = G3.M4, fy = m.flagPos ? m.flagPos[1] : 2, rot = M4.mul(M4.t(0, -fy + .55, 0), M4.ry(Math.PI * .25 + Math.sin(a * .7) * .45)), z = Math.min(cv.clientHeight * .8 / (1.25 * 39.2), cv.clientWidth * .6 / 45);
      snap(cv, () => { G3.add(m.base, rot, {}); if (m.flag && m.flagPos) G3.add(m.flag, M4.mul(rot, M4.mul(M4.t(...m.flagPos), M4.ry(Math.sin(now / 1000 * 3) * .2))), {}); }, z, .3, 0, .62); } finally { forceBan = undefined; } } }
/* clicks */
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-hcos],[data-cosw],[data-cosq],[data-cosv],[data-cosb],[data-wev]'); if (!t || !t.closest('#mc')) return; e.stopPropagation();
  const sc = () => { const b = document.querySelector('#mc .body'); return b ? b.scrollTop : 0; }, keep = (y, fn) => { fn(); const b = document.querySelector('#mc .body'); if (b) b.scrollTop = y; };
  const c = cos(), S = S_();
  if (t.dataset.hcos) { const k = t.dataset.hcos; if (k === 'hero') call('openHero'); else if (k === 'ward') { wSel = undefined; openWard(); } else { bSel = null; openBan(); } return; }
  if (t.dataset.cosw) { const y = sc(); wSel = t.dataset.cosw === 'classic' ? null : t.dataset.cosw; keep(y, openWard); return; }
  if (t.dataset.cosq) { const id = t.dataset.cosq === 'classic' ? null : t.dataset.cosq; if (id && !owned(id)) return; if (id) c.skin[S.hero] = id; else delete c.skin[S.hero]; save(); rebatch();
    toast((id ? ITEM[id].n : 'Classic') + ' look equipped'); try { const al = S.b.find(q => q.t === 'altar'); if (al) call('FXF', 'sparks', al.x + 1, 1.6, al.y + 1, id ? C3().SKINS[id].sw[1] : '#ffd23a', 16); } catch (x) { } const y = sc(); keep(y, openWard); return; }
  if (t.dataset.cosv) { const y = sc(); bSel = t.dataset.cosv; keep(y, openBan); return; }
  if (t.dataset.cosb) { const id = t.dataset.cosb; if (!owned(id)) return; if (id === 'b_royal') delete c.ban; else c.ban = id; save(); toast(banName(id) + ' now flies over your Castle'); try { const th = S.b.find(q => q.t === 'townhall'); if (th) call('FXF', 'sparks', th.x + 2, 3.2, th.y + 2, '#ffd23a', 18); } catch (x) { } const y = sc(); keep(y, openBan); return; }
  if (t.dataset.wev != null) { const y = sc(); claimTier(+t.dataset.wev); keep(y, openEvent); return; }
}, true);

/* ======================= STYLE ======================= */
const st = document.createElement('style'); st.textContent = `
#wevc{position:fixed;z-index:2;display:flex;align-items:center;gap:5px;height:44px;width:112px;padding:0 6px 0 4px;border:3px solid #1a0e05;border-radius:14px;cursor:pointer;color:#fff;
 background:radial-gradient(110% 80% at 50% 0%,color-mix(in srgb,var(--rc) 70%,#fff 10%),transparent 70%),linear-gradient(color-mix(in srgb,var(--rc) 55%,#3a2412),#2a1808);
 box-shadow:inset 0 2px 0 #ffffff55,inset 0 -4px 0 #0006,0 3px 0 #1a0e05,0 6px 10px #0006;text-align:left;font:800 12px Nunito,system-ui,sans-serif;transition:transform .08s}
#wevc:active{transform:scale(.94)}#wevc .wi{flex:none;width:24px;height:24px;border-radius:50%;background:#fff3;display:grid;place-items:center}
#wevc .wt{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}#wevc b{font:12.5px 'Lilita One',ui-rounded,system-ui,sans-serif;letter-spacing:.2px;text-shadow:0 1px 0 #000a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.05}
#wevc small{font:800 9.5px Nunito,system-ui,sans-serif;opacity:.92;line-height:1}#wevc .wb{display:block;height:5px;border-radius:3px;background:#0007;overflow:hidden}#wevc .wb span{display:block;height:100%;background:linear-gradient(#ffe36a,#f0a514)}
#wevc .badge2{position:absolute;top:-8px;right:-8px}
.wev-rule{display:flex;gap:12px;align-items:center;background:color-mix(in srgb,var(--rc) 16%,#fff4dc);border:2px solid color-mix(in srgb,var(--rc) 55%,#c9a76a);border-radius:16px;padding:10px 12px}
.wev-rule svg{flex:none}.wev-rule small{font:800 12px Nunito,system-ui,sans-serif;color:#8a6a45;text-transform:uppercase;letter-spacing:.5px}.wev-rule b{display:block;font:22px 'Lilita One',ui-rounded,system-ui,sans-serif;color:#3b2410}.wev-rule p{margin:2px 0 0;font:700 14px Nunito,system-ui,sans-serif;color:#4a2e14}
.wev-cd{text-align:center;margin:10px 0 6px;font:700 13px Nunito,system-ui,sans-serif;color:#6b4a2a}.wev-cd b{color:#3b2410;font-variant-numeric:tabular-nums}
.wev-pts{display:flex;justify-content:space-between;align-items:baseline;font:700 13px Nunito,system-ui,sans-serif;color:#6b4a2a;margin-top:4px}.wev-pts b{font:18px 'Lilita One',ui-rounded,system-ui,sans-serif;color:#3b2410}
.wev-bar span{background:linear-gradient(#ffe36a,#f0a514)!important}
.wev-trk{display:flex;flex-direction:column;gap:6px;margin-top:10px}
.wev-t{display:flex;align-items:center;gap:10px;background:#f3e3c2;border:2px solid #e2c993;border-radius:14px;padding:6px 8px;min-height:50px}
.wev-t>div{flex:1;min-width:0}.wev-t b{display:block;font:800 14px Nunito,system-ui,sans-serif;color:#3b2410}.wev-t small{font:700 12px Nunito,system-ui,sans-serif;color:#8a6a45}
.wev-t.big{background:#fbeccc;border-color:#d8a84a}.wev-t.ok{border-color:#69c23a;background:#eaf6d6}.wev-t.got{opacity:.62}
.wev-n{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#6b4a2a;color:#fff;font:15px 'Lilita One',system-ui}.wev-t.ok .wev-n{background:#3f8a1e}.wev-t.got .wev-n{background:#a88a63}
.wev-ic{flex:none;width:34px;display:grid;place-items:center}.wev-ic .coin,.wev-ic .drop{transform:scale(1.1)}
.wev-ck{flex:none;font:20px 'Lilita One',system-ui;color:#3f8a1e;width:44px;text-align:center}.wev-lk{flex:none;font:800 12px Nunito,system-ui,sans-serif;color:#8a6a45;white-space:nowrap}
.wev-t .btn{flex:none;min-height:40px;padding:6px 14px}
.wev-h{margin:14px 0 4px}.wev-how{margin:0;padding-left:18px;font:700 14px Nunito,system-ui,sans-serif;color:#4a2e14}.wev-how li{margin:3px 0}
.wev-fev{display:flex;gap:8px;align-items:flex-start;background:#fff0d0;border-color:#d8a84a}.wev-fev svg{flex:none;margin-top:1px}
.cos-tabs{margin-bottom:10px}
.cos-stage{position:relative;height:210px;border-radius:18px;background:radial-gradient(80% 70% at 50% 35%,#fff8e6,#e9d3a4 70%,#d6b77a);border:3px solid #c9a76a;box-shadow:inset 0 -10px 18px #a8843f44;overflow:hidden}
.cos-stage canvas{width:100%;height:100%;display:block}
.cos-lockt{position:absolute;top:10px;left:10px;background:#3b2410cc;color:#fff;font:800 12px Nunito,system-ui,sans-serif;padding:3px 10px;border-radius:999px}
.cos-info{text-align:center;margin:10px 0 6px}.cos-info>b{display:block;font:22px 'Lilita One',ui-rounded,system-ui,sans-serif;color:#3b2410}.cos-info p{margin:4px 0 8px;font:700 14px Nunito,system-ui,sans-serif;color:#4a2e14}
.cos-info .btn{min-width:160px}.cos-how{background:#f3e3c2;border:2px dashed #c9a76a;border-radius:12px;padding:8px 10px}.cos-how small{color:#8a6a45}
.cos-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}.cos-grid.bans{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}
.cos-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;border:3px solid #e2c993;background:#f3e3c2;border-radius:14px;padding:6px 4px 8px;cursor:pointer;min-height:44px;font:inherit;color:#3b2410}
.cos-card canvas{width:100%;height:72px}.cos-card b{font:800 12px Nunito,system-ui,sans-serif;line-height:1.1;text-align:center}.cos-card small{font:700 10.5px Nunito,system-ui,sans-serif;color:#8a6a45;text-align:center;line-height:1.15}
.cos-card.on{border-color:#3f8a1e;background:#eaf6d6;box-shadow:0 0 0 2px #69c23a55}.cos-card.lock canvas,.cos-card.lock svg:first-child{filter:grayscale(.75) brightness(.8)}
.cos-card .cos-pad{position:absolute;top:4px;right:4px;width:22px;height:22px;border-radius:50%;background:#fff8e6;display:grid;place-items:center;box-shadow:0 1px 0 #c9a76a}
.cos-card .gnw{position:absolute;top:4px;left:4px;width:10px;height:10px;border-radius:50%;background:#e5492e;box-shadow:0 0 0 2px #fff}
.cos-drop{display:flex;align-items:center;gap:10px;background:linear-gradient(#fff6d6,#ffe7a0);border:2px solid #d8a84a;border-radius:14px;padding:8px 12px;margin:10px 0;animation:cosPop .5s cubic-bezier(.2,1.6,.4,1)}
.cos-drop small{display:block;font:800 11px Nunito,system-ui,sans-serif;color:#a8641a;text-transform:uppercase}.cos-drop b{display:block;font:18px 'Lilita One',system-ui;color:#3b2410}.cos-drop span{font:700 12px Nunito,system-ui,sans-serif;color:#6b4a2a}
@keyframes cosPop{from{transform:scale(.7);opacity:0}}
@media (max-width:360px){.cos-grid{grid-template-columns:repeat(2,1fr)}}
@media (prefers-reduced-motion: reduce){.cos-drop{animation:none}}
`; document.head.appendChild(st);

/* ======================= BOOT ======================= */
const COS = {
  SKINS, BANNERS, RULES, TIERS, PTS, ITEM, isoWeek, weekEnd, ruleOfKey, medals, chapCleared,
  state: () => ({ cos: cos(), wev: ev(), rule: rule(), tier: tierOf(ev().pts), claimable: claimable() }),
  mock(r, key) { MOCK = r || key ? { rule: r || null, key: key || null } : null; hudCard(); return rule(); },
  addPts, claim: claimTier, openEvent, openWard(id) { wSel = id; openWard(); }, openBan(id) { bSel = id || null; openBan(); }, grant: id => grant(id, true), owned, equippedSkin, equippedBan,
  equip(id) { const c = cos(), S = S_(); if (!id) { delete c.skin[S.hero]; rebatch(); return true; } if (!owned(id) || ITEM[id].k !== S.hero) return false; c.skin[S.hero] = id; save(); rebatch(); return true; },
  raise(id) { const c = cos(); if (!owned(id)) return false; if (id === 'b_royal') delete c.ban; else c.ban = id; save(); return true; },
  check: checkUnlocks, chestP: null, hooks: {},
};
let tries = 0;
function boot() { const h = hg(); if (!h || !h.__hook || !h.S || !window.HCOS3D) { if (tries++ < 100) setTimeout(boot, 100); return; }
  if (!hookAll()) return; h.cos = COS; cos(); ev(); checkUnlocks(); hudCard();
  setInterval(() => { try { const R = h.R; if (!R && h.__get('mode') === 'base') { checkUnlocks(); if (pendTier) { toast(pendTier); pendTier = null; } } hudCard(); const cd = $('wevcd'); if (cd) cd.textContent = cdTxt(); } catch (e) { } }, 1000);
  window.addEventListener('resize', () => setTimeout(placeCard, 60)); }
boot();
})();
