/* Hearthguard extras: save backup (copy / load save code, rotating auto-backups) and haptics.
   API: window.HGSave = {makeCode, readCode, snapshot, list, playTick, ...}; window.HGHaptics = {hap, stats}.
   Haptics: navigator.vibrate is wrapped once with a global rate limit (one buzz per 80ms); the existing
   vibration setting (S.prefs.noVib) still swaps navigator.vibrate for a no-op, so everything respects it. */
(function(){
'use strict';
const KEY='hearthguard-v1',BAK=KEY+'-bak',MAXB=3,SNAP_EVERY=600; /* seconds of play */
const hg=()=>window.__hg,S_=()=>hg()&&hg().S;
const $=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ======================= haptics ======================= */
const HP={stats:{calls:0,sent:0,dropped:0,last:null},gap:80};
const vib0=navigator.vibrate?navigator.vibrate.bind(navigator):null;
let lastVib=-1e9;
if(vib0){
  const limited=function(p){HP.stats.calls++;const now=performance.now();
    if(now-lastVib<HP.gap){HP.stats.dropped++;return false;}
    lastVib=now;HP.stats.sent++;HP.stats.last=p;try{return vib0(p);}catch(e){return false;}};
  /* the Settings code keeps navigator.__vib0 and swaps navigator.vibrate for a no-op when vibration is off */
  navigator.__vib0=limited;
  const S=S_();navigator.vibrate=(S&&S.prefs&&S.prefs.noVib)?()=>false:limited;
}
const PAT={light:8,medium:15,roar:[30,40,30],bossDie:[20,30,60],castle:[25,30,25],win:[15,40,15,40,25]};
const per={};/* per-kind limits so steady fire doesn't buzz nonstop */
function hap(kind,minGap){const S=S_();if(!(kind in PAT)||!navigator.vibrate||(S&&S.prefs&&S.prefs.noVib))return false;
  if(minGap){const now=performance.now();if(now-(per[kind]||-1e9)<minGap)return false;per[kind]=now;}
  try{return navigator.vibrate(PAT[kind]);}catch(e){return false;}}
HP.hap=hap;HP.PAT=PAT;window.HGHaptics=HP;

/* light tap on buttons (the three big HUD buttons already buzz on their own) */
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button,.btn,[role=button],[role=tab],.item,.pill');
  if(!b||b.disabled||b.closest('#atkb,#fight,#shopb'))return;hap('light');},{capture:true,passive:true});

function installHaptics(){const h=hg();if(!h||!h.__hook)return false;
  const H=(n,w)=>{try{return h.__hook(n,w);}catch(e){return false;}};
  const R=()=>h.R,S=()=>h.S,G=n=>{try{return h.__get(n);}catch(e){}};
  const DEF=G('DEF')||{},N=G('N')||44;
  HP.hooks={
  place:H('confirmPlace',f=>function(){const n0=S().b.length,g0=G('ghost'),r=f.apply(this,arguments);if(S().b.length>n0||(g0&&g0.ref&&!G('ghost')))hap('light');return r;}),
  /* heavy shot impacts (cannon balls, mortar shells, catapult rocks, fire) */
  proj:H('upProj',f=>function(p){const d0=p&&p.done,r=f.apply(this,arguments);if(p&&!d0&&p.done&&R()&&/^(ball|shell|rock|fire)$/.test(p.k))hap('medium',250);return r;}),
  /* your buildings getting hit while defending; the Castle gets its own heavier buzz */
  hurt:H('hurtB',f=>function(b){const hp0=b&&b.hp,r=f.apply(this,arguments);const rr=R();
    if(b&&rr&&!rr.atk&&b.hp<hp0&&DEF[b.t]&&!DEF[b.t].trap){if(b.t==='townhall')hap('castle',1200);else if(b.t!=='wall')hap('medium',300);}return r;}),
  trap:H('upTrap',f=>function(b){const s0=b&&b.sprung,r=f.apply(this,arguments);if(b&&!s0&&b.sprung&&b.t==='bombtrap')hap('medium');return r;}),
  roar:H('makeBoss',f=>function(){const r=f.apply(this,arguments);hap('roar');return r;}),
  bossDie:H('hurtE',f=>function(e){const d0=e&&e.dead,r=f.apply(this,arguments);if(e&&e.boss&&!d0&&e.dead)hap('bossDie');return r;}),
  bolt:H('stormBolt',f=>function(){let pos=null;const F=window.FX3D,L0=F&&F.lightning;if(F&&L0)F.lightning=function(x,z){pos=[x,z];return L0.apply(this,arguments);};
    let r;try{r=f.apply(this,arguments);}finally{if(F&&L0)F.lightning=L0;}
    if(pos&&Math.hypot(pos[0]-N/2,pos[1]-N/2)<14)hap('medium');return r;}),
  strike:H('castSpell',f=>function(k){const m0=S()&&S().mana,r=f.apply(this,arguments);if(k==='lightning'&&S()&&S().mana<m0)hap('medium');return r;}),
  winD:H('endRaid',f=>function(win){const live=R()&&!R().over,r=f.apply(this,arguments);if(live&&win)hap('win');return r;}),
  winA:H('endAttack',f=>function(){const live=R()&&!R().over,s0=S().stars||0,r=f.apply(this,arguments);if(live&&(S().stars||0)>s0)hap('win');return r;})};
  return true;}

/* ======================= save codes ======================= */
function fnv(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return('0000000'+h.toString(16)).slice(-8);}
function b64(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s);}
function unb64(s){const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;}
async function pipe(u8,T){const st=new Blob([u8]).stream().pipeThrough(T);return new Uint8Array(await new Response(st).arrayBuffer());}
const canZ=()=>typeof CompressionStream==='function',canUnZ=()=>typeof DecompressionStream==='function';
/* format: HG1.<checksum of the rest>.<z|p><base64>  (z = deflate-raw, p = plain) */
async function encode(json){const raw=new TextEncoder().encode(json);let flag='p',bytes=raw;
  if(canZ()){try{bytes=await pipe(raw,new CompressionStream('deflate-raw'));flag='z';}catch(e){bytes=raw;flag='p';}}
  const body=flag+b64(bytes);return'HG1.'+fnv(body)+'.'+body;}
function err(m){const e=new Error(m);e.plain=1;return e;}
async function decode(code){const c=String(code||'').replace(/\s+/g,'');
  if(!c)throw err('Paste a save code first.');
  if(!/^HG1\./i.test(c))throw err('That isn\'t a Hearthguard save code. Codes start with "HG1."');
  const m=/^HG1\.([0-9a-f]{8})\.([zp])([A-Za-z0-9+/=]+)$/i.exec(c);
  if(!m)throw err('This code is incomplete or has extra characters. Copy the whole code and try again.');
  const body=m[2].toLowerCase()+m[3];
  if(fnv(body)!==m[1].toLowerCase())throw err('This code is damaged or incomplete. Copy the whole code and try again.');
  let bytes;try{bytes=unb64(m[3]);}catch(e){throw err('This code is damaged. Copy the whole code and try again.');}
  if(m[2].toLowerCase()==='z'){if(!canUnZ())throw err('This browser can\'t open compressed save codes. Try a newer browser.');
    try{bytes=await pipe(bytes,new DecompressionStream('deflate-raw'));}catch(e){throw err('This code couldn\'t be unpacked. It may be damaged.');}}
  let json,s;try{json=new TextDecoder().decode(bytes);s=JSON.parse(json);}catch(e){throw err('This code couldn\'t be read. It may be damaged.');}
  if(!s||typeof s!=='object'||!Array.isArray(s.b)||!s.b.length||!s.b.some(b=>b&&b.t==='townhall'))throw err('This code doesn\'t contain a village.');
  return{json,s};}
function summary(s){const th=(s.b||[]).find(b=>b&&b.t==='townhall');let hero='None';
  try{const HE=hg().story.HEROES;if(s.hero)hero=(HE[s.hero]&&HE[s.hero].n)||s.hero;}catch(e){if(s.hero)hero=String(s.hero);}
  const camp=Object.values(s.camp||{}).reduce((a,v)=>a+(+v||0),0);
  return{castle:th?th.lv||1:1,wave:s.wave||1,camp,hero,last:s.last||0};}
function curJSON(){try{const sv=hg()&&hg().story&&hg().story.save;if(sv&&!HGSave.lock)sv();}catch(e){}try{return localStorage.getItem(KEY);}catch(e){return null;}}
async function makeCode(){const j=curJSON();if(!j)throw err('There is no saved village yet.');return encode(j);}

/* ======================= auto-backups ======================= */
function list(){try{const a=JSON.parse(localStorage.getItem(BAK)||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
function putList(a){for(let n=a.length;n>0;n--){try{localStorage.setItem(BAK,JSON.stringify(a.slice(0,n)));return true;}catch(e){}}return false;}
/* json is read synchronously by the caller (so Start over can't wipe it first) */
async function snapshot(why,json){json=json==null?curJSON():json;if(!json)return null;let s;try{s=JSON.parse(json);}catch(e){return null;}
  if(!s||!Array.isArray(s.b)||!s.b.length)return null;
  const code=await encode(json),a=list(),sum=code.slice(4,12);
  if(a[0]&&a[0].sum===sum){a[0].t=Date.now();putList(a);return a[0];}
  const m=summary(s),e={t:Date.now(),why:why||'auto',sum,castle:m.castle,wave:m.wave,code};
  a.unshift(e);putList(a.slice(0,MAXB));return e;}
let playS=0;
function playTick(sec){if(document.hidden||HGSave.lock)return;const S=S_();if(!S)return;playS+=sec;if(playS>=SNAP_EVERY){playS=0;snapshot('auto');}}
setInterval(()=>playTick(5),5000);
/* before Start over (the reset wipes the save at once, so grab it now) */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-go="reset"]');if(!t)return;let j=null;try{j=localStorage.getItem(KEY);}catch(_){}if(j)snapshot('reset',j);},true);

let saveHooked=false;
function hookSave(){const h=hg();if(saveHooked||!h||!h.__hook)return;saveHooked=h.__hook('save',f=>function(){if(HGSave.lock)return;return f.apply(this,arguments);});}
async function replaceWith(json){/* keep the current village as a backup, then swap and reload */
  try{await snapshot('load');}catch(e){}
  HGSave.lock=true;hookSave();
  try{localStorage.setItem(KEY,json);}catch(e){HGSave.lock=false;throw err('Not enough storage space on this device to load this save.');}
  /* the game also saves on pagehide (with its own reference to save), so stop any later write of the old village */
  const SP=Storage.prototype,set0=SP.setItem;SP.setItem=function(k,v){if(HGSave.lock&&this===localStorage&&k===KEY&&v!==json)return;return set0.apply(this,arguments);};
  if(!HGSave.noReload)setTimeout(()=>location.reload(),60);return true;}

/* ======================= Settings section ======================= */
document.head.insertAdjacentHTML('beforeend','<style>'
+'.hgsv textarea{width:100%;box-sizing:border-box;min-height:64px;max-height:120px;resize:vertical;border:2px solid #e2c993;border-radius:12px;background:#fffaf0;color:#3b2410;font:600 12px/1.35 ui-monospace,Menlo,Consolas,monospace;padding:8px 10px;word-break:break-all;margin:6px 0}'
+'.hgsv .hgsv-btns{display:flex;gap:8px;flex-wrap:wrap}.hgsv .hgsv-btns .btn{flex:1 1 120px;font-size:16px;padding-left:8px;padding-right:8px;white-space:nowrap}'
+'.hgsv .hgsv-msg{font:800 13px Nunito,system-ui,sans-serif;margin:6px 0 0;min-height:0}.hgsv .hgsv-msg:empty{display:none}.hgsv .hgsv-msg.bad{color:#b3261e}.hgsv .hgsv-msg.ok{color:#2f7a12}'
+'.hgsv .hgsv-part{padding:8px 0}.hgsv .hgsv-part+.hgsv-part{border-top:1px solid #e2c99388}'
+'.hgsv .hgsv-part>b{font:800 15px Nunito,system-ui,sans-serif;color:#3b2410}.hgsv small{display:block;font:700 12px Nunito,system-ui,sans-serif;color:#8a6a45}'
+'.hgsv .hgsv-pv{background:#fff7e6;border:2px solid #e2c993;border-radius:12px;padding:10px;margin:8px 0 0}'
+'.hgsv .hgsv-pv dl{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;margin:0 0 6px;font:700 14px Nunito,system-ui,sans-serif;color:#3b2410}.hgsv .hgsv-pv dt{color:#8a6a45}.hgsv .hgsv-pv dd{margin:0}'
+'.hgsv .hgsv-pv p{margin:0 0 8px;font:800 14px Nunito,system-ui,sans-serif;color:#b3261e}'
+'.hgsv .hgsv-list{list-style:none;margin:6px 0 0;padding:0}.hgsv .hgsv-list li{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px}.hgsv .hgsv-list li+li{border-top:1px dashed #e2c993}'
+'.hgsv .hgsv-list span{font:800 14px Nunito,system-ui,sans-serif;color:#3b2410;min-width:0}.hgsv .hgsv-list .btn{flex:none;font-size:15px;min-height:40px;padding:6px 12px}'
+'.hgsv-note{display:block;font:700 12px Nunito,system-ui,sans-serif;color:#8a6a45;margin-top:4px}'
+'</style>');
const WHY={auto:'Autosave',reset:'Before Start over',load:'Before loading'};
function when(t){const d=new Date(t),now=new Date(),hm=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  if(d.toDateString()===now.toDateString())return'Today '+hm;const y=new Date(now);y.setDate(now.getDate()-1);
  if(d.toDateString()===y.toDateString())return'Yesterday '+hm;return d.toLocaleDateString([],{month:'short',day:'numeric'})+' '+hm;}
function listHTML(){const a=list();if(!a.length)return'<small>No backups yet. One is made every 10 minutes of play, and before Start over or loading a code.</small>';
  return'<ul class="hgsv-list">'+a.map((e,i)=>'<li><span>'+esc(when(e.t))+'<small>'+esc(WHY[e.why]||'Backup')+' · Castle '+(+e.castle||1)+' · Wave '+(+e.wave||1)+'</small></span><button class="btn b" data-hgsv="rs:'+i+'">Restore</button></li>').join('')+'</ul>';}
function secHTML(){return'<h4>Save backup</h4>'
 +'<div class="hgsv-part"><b>Copy save code</b><small>Keep this code somewhere safe to move or rescue your village.</small>'
 +'<textarea id="hgsvOut" readonly aria-label="Your save code" placeholder="Making your code…"></textarea>'
 +'<div class="hgsv-btns"><button class="btn g" data-hgsv="copy">Copy save code</button></div><p class="hgsv-msg" id="hgsvCm" role="status"></p></div>'
 +'<div class="hgsv-part"><b>Load save code</b><small>Paste a code that starts with HG1.</small>'
 +'<textarea id="hgsvIn" aria-label="Paste a save code" placeholder="HG1.…" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>'
 +'<div class="hgsv-btns"><button class="btn b" data-hgsv="load">Load</button></div><p class="hgsv-msg" id="hgsvLm" role="alert"></p><div id="hgsvPv"></div></div>'
 +'<div class="hgsv-part"><b>Restore earlier save</b><small>The last 3 automatic backups on this device.</small><div id="hgsvList">'+listHTML()+'</div><p class="hgsv-msg" id="hgsvRm" role="alert"></p><div id="hgsvRpv"></div></div>';}
let curCode=null,pending=null;
function msg(id,t,ok){const el=document.getElementById(id);if(el){el.textContent=t||'';el.className='hgsv-msg'+(t?(ok?' ok':' bad'):'');}}
function pvHTML(s,what){const m=summary(s);return'<div class="hgsv-pv"><dl><dt>Castle</dt><dd>Level '+(+m.castle)+'</dd><dt>Wave</dt><dd>'+(+m.wave)+'</dd><dt>Campaign stars</dt><dd>'+(+m.camp)+'</dd><dt>Hero</dt><dd>'+esc(m.hero)+'</dd>'
 +(m.last?'<dt>Saved</dt><dd>'+esc(when(m.last))+'</dd>':'')+'</dl><p>This replaces your current village.</p><div class="hgsv-btns"><button class="btn g" data-hgsv="no">Cancel</button><button class="btn r" data-hgsv="yes">'+what+'</button></div></div>';}
function addSec(){const mc=$('#mc');if(!mc||!mc.querySelector('[data-vib]')||mc.querySelector('.hgsv'))return;
  const secs=[...mc.querySelectorAll('.set-sec')],vil=secs.find(s=>/^Village$/.test(((s.querySelector('h4')||{}).textContent||'').trim()));
  const d=document.createElement('div');d.className='set-sec hgsv';d.innerHTML=secHTML();
  if(vil)vil.parentNode.insertBefore(d,vil);else{const b=mc.querySelector('.body')||mc;b.appendChild(d);}
  /* iPhone note under the vibration switch */
  const vr=mc.querySelector('[data-vib]'),sm=vr&&vr.closest('.set-row')&&vr.closest('.set-row').querySelector('small');
  if(sm&&!sm.querySelector('.hgsv-note'))sm.insertAdjacentHTML('beforeend','<span class="hgsv-note">Vibration works on Android; iPhone browsers don\'t support it.</span>');
  pending=null;curCode=null;
  makeCode().then(c=>{curCode=c;const o=document.getElementById('hgsvOut');if(o){o.value=c;o.placeholder='';}}).catch(e=>{const o=document.getElementById('hgsvOut');if(o)o.placeholder='';msg('hgsvCm',e.plain?e.message:'Couldn\'t make a save code.');});}
const os0=window.openSettings;
if(typeof os0==='function')window.openSettings=function(){const r=os0.apply(this,arguments);try{addSec();}catch(e){}return r;};

function doCopy(code){const o=document.getElementById('hgsvOut');if(o){o.value=code;}
  const fail=()=>{if(o){o.focus();o.select();}msg('hgsvCm','Copying isn\'t allowed here. The code is selected above: copy it by hand.');};
  try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(code).then(()=>msg('hgsvCm','Save code copied.',1),fail);}else fail();}catch(e){fail();}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-hgsv]');if(!t)return;const k=t.dataset.hgsv;
  if(k==='copy'){if(curCode)doCopy(curCode);else makeCode().then(c=>{curCode=c;doCopy(c);}).catch(er=>msg('hgsvCm',er.plain?er.message:'Couldn\'t make a save code.'));}
  else if(k==='load'){const i=document.getElementById('hgsvIn');msg('hgsvLm','');document.getElementById('hgsvPv').innerHTML='';pending=null;
    decode(i&&i.value).then(r=>{pending={json:r.json,box:'hgsvPv',m:'hgsvLm'};document.getElementById('hgsvPv').innerHTML=pvHTML(r.s,'Replace village');})
      .catch(er=>msg('hgsvLm',er.plain?er.message:'This code couldn\'t be read.'));}
  else if(k.startsWith('rs:')){const en=list()[+k.slice(3)];msg('hgsvRm','');const box=document.getElementById('hgsvRpv');box.innerHTML='';pending=null;
    if(!en){msg('hgsvRm','That backup is gone. Reopen Settings to see the list.');return;}
    decode(en.code).then(r=>{pending={json:r.json,box:'hgsvRpv',m:'hgsvRm'};box.innerHTML=pvHTML(r.s,'Restore');}).catch(er=>msg('hgsvRm',er.plain?er.message:'This backup couldn\'t be read.'));}
  else if(k==='no'){if(pending){const b=document.getElementById(pending.box);if(b)b.innerHTML='';}pending=null;}
  else if(k==='yes'){if(!pending)return;const p=pending;pending=null;t.disabled=true;
    if(hg()&&hg().R){msg(p.m,'Finish this fight first, then load the save.');t.disabled=false;return;}
    replaceWith(p.json).then(()=>{const b=document.getElementById(p.box);if(b)b.innerHTML='';msg(p.m,'Loading your village…',1);}).catch(er=>{t.disabled=false;msg(p.m,er.plain?er.message:'Loading failed.');});}
});

const HGSave=window.HGSave={lock:false,noReload:false,makeCode,readCode:decode,encode,snapshot,list,playTick,summary,replaceWith,KEY,BAK,
  get playS(){return playS;},set playS(v){playS=v;}};

/* hooks need the game's bridge, which exists by now; retry briefly just in case */
let tries=0;(function go(){if(installHaptics())return;if(++tries<40)setTimeout(go,250);})();
})();
