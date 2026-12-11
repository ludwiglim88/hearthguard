/* Hearthguard defense replays.
   Recorder: samples every defense raid every 0.25 s of raid time (units, building HP, key events) into a compact
   binary log (kept in memory, and in localStorage when small enough). Only defense raids are recorded.
   Viewer: plays the log back in the real 3D view without running game logic. For the length of each render call it
   swaps in a stand-in R / S.b (via the __hg.__set bridge), then puts the live values back, so the real save is never touched.
   Analysis: raider-path heatmap on the ground, markers on the first wall breached and first defense lost, and a short tip. */
(function(){
'use strict';
const STEP=.25,BUDGET=195000,LSKEY='hearthguard-replay1',LSMAX=240000,VER=1;
const SIDES=['east','north-east','north','north-west','west','south-west','south','south-east'];
const hg=()=>window.__hg;
const G=n=>{try{return hg().__get(n);}catch(e){}};
const SET=(n,v)=>{try{return hg().__set(n,v);}catch(e){return false;}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let rec=null,last=null,VW=null,lsTried=false,swapping=false;

/* ================= recorder ================= */
function uidOf(r,e){let id=r.umap.get(e);if(id)return id;id=r.nid++;r.umap.set(e,id);
 r.meta[id]=[e.k,e.team?1:0,e.boss||0,+(e.bsz||1).toFixed(2),Math.round(e.t0!=null?e.t0:0)];r.first[id]=r.frames.length;return id;}
function beginRec(R){const S=hg().S;
 rec={R,v:VER,w:R.w,night:R.night||'calm',ev:R.ev||null,at:Date.now(),hero:S.hero||null,
  bl:S.b.slice(),lay:S.b.map(b=>[b.t,b.x,b.y,b.lv|0,b.id,b.pre?1:0,b.busy?1:0]),
  obs:(S.obs||[]).map(o=>[o.k,o.x,o.y,o.s]),meta:{},first:{},nid:1,umap:new WeakMap(),frames:[],evs:[],
  next:0,prevU:new Map(),prevB:null,lastCH:-9,done:false};}
function sample(r,R){const tcs=Math.round(R.t*100),list=[];
 for(const e of R.en)if(!e.dead)list.push(e);if(R.al)for(const a of R.al)if(!a.dead)list.push(a);
 const u=new Uint8Array(list.length*8),dv=new DataView(u.buffer),cur=new Map();let o=0;
 for(const e of list){const id=uidOf(r,e),hp=e.max>0?clamp(Math.ceil(e.hp/e.max*100),1,100):100,hd=e.hd!=null?e.hd:(e.face<0?Math.PI*.75:-Math.PI*.25);
  let ha=Math.round(((hd%(2*Math.PI))+2*Math.PI)%(2*Math.PI)/(2*Math.PI)*128)&127;if(e.tgt)ha|=128;
  dv.setUint16(o,id,true);dv.setInt16(o+2,clamp(Math.round(e.x*100),-32000,32000),true);dv.setInt16(o+4,clamp(Math.round(e.y*100),-32000,32000),true);dv.setUint8(o+6,hp);dv.setUint8(o+7,ha);o+=8;cur.set(id,e);}
 /* units gone since last sample: deaths (raiders) */
 for(const [id,e] of r.prevU)if(!cur.has(id)&&e.dead&&!e.team)r.evs.push([tcs,'rd',id,Math.round(e.x*10),Math.round(e.y*10)]);
 r.prevU=cur;
 const bl=r.bl,b=new Uint8Array(bl.length);
 for(let i=0;i<bl.length;i++){const q=bl[i];b[i]=q.dead?0:(q.max>0&&q.hp!=null?clamp(Math.ceil(q.hp/q.max*100),1,100):100);
  const p=r.prevB?r.prevB[i]:(r.lay[i][5]?0:100);
  if(b[i]===0&&p>0)r.evs.push([tcs,'bd',i]);
  else if(q.t==='townhall'&&b[i]<p&&tcs-r.lastCH>=100){r.lastCH=tcs;r.evs.push([tcs,'ch',b[i]]);}}
 r.prevB=b;r.frames.push({t:tcs,u,b});}
function finishRec(win){const r=rec;if(!r||r.done)return;r.done=true;const R=r.R;
 try{if(R&&r.frames.length&&Math.round(R.t*100)>r.frames[r.frames.length-1].t)sample(r,R);}catch(e){}
 r.res=win?'win':'loss';r.gave=!!(R&&R.gave);r.dur=R?R.t:0;
 try{const enc=encode(r);last=decode(enc.obj);last.bytes=enc.size;
  try{if(enc.size<=LSMAX)localStorage.setItem(LSKEY,JSON.stringify(enc.obj));else localStorage.removeItem(LSKEY);}catch(e){}}catch(e){console.warn('replay encode',e);}
 rec=null;}
function b64(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s);}
function unb64(s){const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;}
/* frames -> compact object; buildings stored as deltas; thinned (every other frame dropped) until it fits the budget */
function encode(r){let fr=r.frames,obj,size;
 for(let pass=0;pass<6;pass++){
  const ft=[],fuc=[],fbc=[],ub=[],bb=[];let prev=null,ul=0,bln=0;
  for(const f of fr){ft.push(f.t);fuc.push(f.u.length/8);ub.push(f.u);ul+=f.u.length;
   const d=[];for(let i=0;i<f.b.length;i++){const p=prev?prev[i]:(r.lay[i][5]?0:100);if(f.b[i]!==p)d.push(i,f.b[i]);}
   const db=new Uint8Array(d.length/2*3),dv=new DataView(db.buffer);for(let k=0,o=0;k<d.length;k+=2,o+=3){dv.setUint16(o,d[k],true);dv.setUint8(o+2,d[k+1]);}
   bb.push(db);bln+=db.length;fbc.push(d.length/2);prev=f.b;}
  const U=new Uint8Array(ul),Bb=new Uint8Array(bln);let o=0;for(const x of ub){U.set(x,o);o+=x.length;}o=0;for(const x of bb){Bb.set(x,o);o+=x.length;}
  obj={v:VER,w:r.w,night:r.night,ev:r.ev,at:r.at,hero:r.hero,res:r.res,gave:r.gave,dur:+r.dur.toFixed(2),lay:r.lay,obs:r.obs,meta:r.meta,first:null,evs:r.evs,ft,fuc,fbc,fu:b64(U),fb:b64(Bb)};
  size=JSON.stringify(obj).length;if(size<=BUDGET||fr.length<8)break;
  fr=fr.filter((f,i)=>i%2===0||i===fr.length-1);}
 return{obj,size};}
function decode(o){const ft=o.ft.map(t=>t/100),n=ft.length,U=unb64(o.fu),Bb=unb64(o.fb),dv=new DataView(U.buffer),bv=new DataView(Bb.buffer);
 const nb=o.lay.length,UF=[],BH=[],first={};let uo=0,bo=0,prev=new Uint8Array(nb);for(let i=0;i<nb;i++)prev[i]=o.lay[i][5]?0:100;
 for(let i=0;i<n;i++){const m=new Map();for(let k=0;k<o.fuc[i];k++,uo+=8){const id=dv.getUint16(uo,true),ha=dv.getUint8(uo+7);
   m.set(id,[dv.getInt16(uo+2,true)/100,dv.getInt16(uo+4,true)/100,dv.getUint8(uo+6),(ha&127)/128*2*Math.PI,ha>>7]);if(first[id]==null)first[id]=i;}
  UF.push(m);const b=prev.slice();for(let k=0;k<o.fbc[i];k++,bo+=3)b[bv.getUint16(bo,true)]=bv.getUint8(bo+2);BH.push(b);prev=b;}
 const bDie=new Float32Array(nb).fill(-1);for(let j=0;j<nb;j++){if(o.lay[j][5]){bDie[j]=-9;continue;}for(let i=0;i<n;i++)if(BH[i][j]===0){bDie[j]=ft[i];break;}}
 const evs=o.evs.map(e=>Object.assign([...e],{t:e[0]/100})).sort((a,b)=>a.t-b.t);
 return{raw:o,w:o.w,night:o.night,res:o.res,gave:o.gave,at:o.at,dur:Math.max(o.dur||0,ft[n-1]||0),lay:o.lay,obs:o.obs,meta:o.meta,ft,UF,BH,bDie,first,evs};}
function loadLast(){if(last||lsTried)return last;lsTried=true;try{const s=localStorage.getItem(LSKEY);if(s){last=decode(JSON.parse(s));last.bytes=s.length;}}catch(e){last=null;}return last;}

/* ================= analysis ================= */
function sideOf(x,y){const N=G('N')||44,dx=x-N/2,dy=y-N/2,sx=dx-dy,sy=dx+dy;const a=Math.atan2(-sy,sx);return((Math.round(a/(Math.PI/4))%8)+8)%8;}
function analyse(rp){const h=hg(),DEF=h.DEF,EN=h.EN||G('EN'),N=G('N')||44;
 const heat=new Float32Array(N*N),cnt=new Array(8).fill(0);let nRaid=0,nAir=0;
 for(const id in rp.meta){const m=rp.meta[id];if(m[1])continue;const f=rp.first[id];if(f==null)continue;const p=rp.UF[f].get(+id);if(!p)continue;nRaid++;if(EN[m[0]]&&EN[m[0]].air)nAir++;cnt[sideOf(p[0],p[1])]++;}
 for(const m of rp.UF)for(const [id,p] of m){const mm=rp.meta[id];if(!mm||mm[1])continue;const x=Math.floor(p[0]),y=Math.floor(p[1]);if(x<0||y<0||x>=N||y>=N)continue;heat[x*N+y]+=1;}
 /* 3x3 blur */
 const hb=new Float32Array(N*N);let mx=0;for(let x=0;x<N;x++)for(let y=0;y<N;y++){let s=0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=N||Y>=N)continue;s+=heat[X*N+Y]*(i||j?.5:1);}hb[x*N+y]=s;if(s>mx)mx=s;}
 if(mx>0)for(let i=0;i<hb.length;i++)hb[i]/=mx;
 const order=cnt.map((c,i)=>[c,i]).sort((a,b)=>b[0]-a[0]),top=order[0],tot=Math.max(1,nRaid);
 const entry=top[0]?top[1]:-1,share=top[0]/tot,second=order[1][0]/tot>=.25?order[1][1]:-1;
 let fw=null,fd=null,castle=null,firstHit=null;
 for(const e of rp.evs){if(e[1]==='bd'){const L=rp.lay[e[2]],d=DEF[L[0]];if(!d)continue;if(L[0]==='wall'&&!fw)fw={i:e[2],t:e.t};if(d.def&&!d.trap&&L[0]!=='wall'&&!fd)fd={i:e[2],t:e.t};if(L[0]==='townhall')castle={i:e[2],t:e.t};}else if(e[1]==='ch'&&!firstHit)firstHit=e.t;}
 /* coverage: raider traffic inside the base that no defense could reach */
 const defs=rp.lay.map((L,i)=>({L,i})).filter(o=>DEF[o.L[0]]&&DEF[o.L[0]].def&&!DEF[o.L[0]].trap&&!o.L[5]&&o.L[3]>=1);
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const L of rp.lay){const s=(DEF[L[0]]||{s:1}).s;x0=Math.min(x0,L[1]);y0=Math.min(y0,L[2]);x1=Math.max(x1,L[1]+s);y1=Math.max(y1,L[2]+s);}
 const gap=new Array(8).fill(0);let traffic=0;
 for(let x=Math.max(0,x0-2);x<Math.min(N,x1+2);x++)for(let y=Math.max(0,y0-2);y<Math.min(N,y1+2);y++){const v=heat[x*N+y];if(!v)continue;traffic+=v;
  let cov=false;for(const o of defs){const d=DEF[o.L[0]],s=d.s,r=(d.def.range||3)+.5;if(Math.hypot(x+.5-(o.L[1]+s/2),y+.5-(o.L[2]+s/2))<=r&&!(d.def.min&&Math.hypot(x+.5-(o.L[1]+s/2),y+.5-(o.L[2]+s/2))<d.def.min)){cov=true;break;}}
  if(!cov)gap[sideOf(x+.5,y+.5)]+=v;}
 let gapSide=-1,gapShare=0;for(let i=0;i<8;i++){const s=gap[i]/Math.max(1,traffic);if(s>gapShare){gapShare=s;gapSide=i;}}if(gapShare<.12)gapSide=-1;
 const wallsIn=s=>rp.lay.filter(L=>L[0]==='wall'&&sideOf(L[1]+.5,L[2]+.5)===s).length;
 const defsIn=s=>defs.filter(o=>{const d=DEF[o.L[0]];return sideOf(o.L[1]+d.s/2,o.L[2]+d.s/2)===s;}).length;
 const nm=i=>{const L=rp.lay[i];return(DEF[L[0]]&&DEF[L[0]].n)||L[0];};
 const airy=nAir/tot>=.3;
 /* tip text */
 let tip='',parts=[];
 if(entry<0)tip='No raiders were recorded in this defense.';
 else{const S1=SIDES[entry];
  parts.push(share>=.55?'Most raiders came from the '+S1:share>=.35?'Raiders mostly came from the '+S1+(second>=0?' and '+SIDES[second]:''):'Raiders came from several sides, most from the '+S1);
  if(fd){const sd=sideOf(rp.lay[fd.i][1]+DEF[rp.lay[fd.i][0]].s/2,rp.lay[fd.i][2]+DEF[rp.lay[fd.i][0]].s/2);parts[0]+='; your '+nm(fd.i)+(sd===entry?' there':' in the '+SIDES[sd])+' fell first.';}
  else if(castle)parts[0]+='; they went straight for your Castle.';
  else parts[0]+='.';
  const tgt=gapSide>=0?gapSide:entry,needWall=wallsIn(entry)<4,lostMortar=fd&&rp.lay[fd.i][0]==='mortar';
  const tower=airy?'an Archer or Arcane Tower':lostMortar?'a Cannon':defsIn(tgt)<1?'a Cannon or Archer Tower':'another tower';
  if(rp.res==='win'&&!fd&&!castle)parts.push(gapSide>=0?'Your defense held, but the '+SIDES[gapSide]+' side had little tower cover. '+cap(tower)+' there would make it safer.':'Your defense held well. Keep upgrading your weakest tower.');
  else parts.push('Try '+(needWall&&!airy?'a wall ring or ':'')+tower+' near the '+SIDES[tgt]+'.'+(gapSide>=0&&gapSide!==entry?' Raiders walked through an undefended gap there.':''));
  if(airy)parts.push('Bats fly over walls; only Archer and Arcane Towers hit them.');
  tip=parts.join(' ');}
 return{heat:hb,entry,share,second,fw,fd,castle,firstHit,gapSide,tip,nRaid,nAir,entrySide:entry>=0?SIDES[entry]:null,gapSideName:gapSide>=0?SIDES[gapSide]:null,
  firstWall:fw&&{name:'Wall',t:fw.t,x:rp.lay[fw.i][1],y:rp.lay[fw.i][2]},firstDefense:fd&&{name:nm(fd.i),t:fd.t,x:rp.lay[fd.i][1],y:rp.lay[fd.i][2]}};}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}

/* ================= viewer ================= */
const CSS=`
body.hgReplay>*:not(canvas):not(#rpUI):not(#m):not(#toast):not(script):not(style):not(link){display:none!important}
#rpUI{position:fixed;inset:0;z-index:4;pointer-events:none;font:800 14px Nunito,system-ui,sans-serif;color:#3b2410}
#rpUI .rp-top{position:absolute;left:calc(var(--sa-l,0px) + 10px);right:calc(var(--sa-r,0px) + 10px);top:calc(var(--sa-t,0px) + 10px);display:flex;flex-direction:column;gap:8px;align-items:stretch;pointer-events:none}
#rpUI .rp-ttl{align-self:center;pointer-events:auto;background:rgba(28,16,6,.82);color:#fff;border-radius:999px;padding:6px 14px;font:16px 'Lilita One',system-ui;letter-spacing:.3px;display:flex;gap:8px;align-items:center;box-shadow:0 3px 0 #0005}
#rpUI .rp-ttl .rp-res{font:800 12px Nunito,system-ui;padding:2px 8px;border-radius:999px;background:#d6361e}#rpUI .rp-ttl .rp-res.win{background:#58b02c}
#rpUI .rp-an{pointer-events:auto;background:#f3e3c2f2;border:2px solid #e2c993;border-radius:16px;padding:10px 12px;box-shadow:0 4px 0 #0004;max-width:560px;align-self:center;width:100%;box-sizing:border-box}
#rpUI .rp-an h4{margin:0;font:18px 'Lilita One',system-ui;color:#5a3417;display:flex;align-items:center;justify-content:space-between;gap:8px}
#rpUI .rp-an p{margin:6px 0 0;font:700 13.5px/1.35 Nunito,system-ui;color:#3b2410}
#rpUI .rp-lg{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font:800 11.5px Nunito,system-ui;color:#6b4a2a}
#rpUI .rp-lg span{display:inline-flex;align-items:center;gap:5px}
#rpUI .rp-lg i{display:inline-block;width:20px;height:9px;border-radius:5px;background:linear-gradient(90deg,#ffe14a,#ff8a1a,#e0141a)}
#rpUI .rp-lg i.rw{width:11px;height:11px;border-radius:50%;background:none;border:2.5px solid #2aa8ff}#rpUI .rp-lg i.rd{width:11px;height:11px;border-radius:50%;background:none;border:2.5px solid #e0141a}
#rpUI .rp-an.min p,#rpUI .rp-an.min .rp-lg{display:none}
#rpUI .rp-mini{border:0;background:#e2c993;color:#5a3417;border-radius:999px;font:800 12px Nunito,system-ui;padding:6px 10px;min-height:32px;cursor:pointer}
#rpUI .rp-bot{position:absolute;left:calc(var(--sa-l,0px) + 8px);right:calc(var(--sa-r,0px) + 8px);bottom:calc(var(--sa-b,0px) + 10px);pointer-events:auto;background:rgba(28,16,6,.86);border-radius:18px;padding:10px 12px;box-shadow:0 4px 0 #0006;display:grid;grid-template-columns:auto 1fr auto auto;grid-template-areas:"tl tl tl tl" "pp tm sp ex";gap:8px 10px;align-items:center;max-width:760px;margin:0 auto;color:#fff}
#rpUI .rp-tl{grid-area:tl;position:relative;height:34px}
#rpUI .rp-tl input{position:absolute;inset:0;width:100%;height:34px;margin:0;background:none;-webkit-appearance:none;appearance:none;cursor:pointer;z-index:2}
#rpUI .rp-tl input::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:transparent}
#rpUI .rp-tl input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:#ffd84a;border:3px solid #6b3e1e;box-shadow:0 2px 0 #0007}
#rpUI .rp-tl input::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#ffd84a;border:3px solid #6b3e1e}
#rpUI .rp-trk{position:absolute;left:11px;right:11px;top:13px;height:8px;border-radius:4px;background:#ffffff30;overflow:visible}
#rpUI .rp-fill{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(#ffe27a,#f29a1a);width:0}
#rpUI .rp-mk{position:absolute;top:-6px;width:3px;height:20px;margin-left:-1.5px;border-radius:2px;background:#ff3a2a;box-shadow:0 0 0 1px #0007}
#rpUI .rp-mk.wl{background:#9aa3ad;height:12px;top:-2px;width:2px}#rpUI .rp-mk.bs{background:#c070ff}#rpUI .rp-mk.ch{background:#ffb02a;height:12px;top:-2px}
#rpUI .rp-mk.sk{width:18px;height:18px;top:-24px;margin-left:-9px;background:none;box-shadow:none}#rpUI .rp-mk.sk svg{width:18px;height:18px;display:block;filter:drop-shadow(0 1px 0 #000)}
#rpUI .rp-pp{grid-area:pp;width:46px;height:46px;border-radius:50%;border:0;background:linear-gradient(#ffd84a,#f0a514);box-shadow:inset 0 -4px 0 #0003,0 3px 0 #0007;display:grid;place-items:center;cursor:pointer}
#rpUI .rp-tm{grid-area:tm;font:800 14px Nunito,system-ui;color:#ffe9c4;white-space:nowrap;font-variant-numeric:tabular-nums}
#rpUI .rp-sp{grid-area:sp;display:flex;background:#ffffff22;border-radius:999px;padding:3px;gap:2px}
#rpUI .rp-sp button{border:0;background:transparent;color:#ffe9c4;font:800 14px Nunito,system-ui;border-radius:999px;padding:6px 10px;min-height:38px;min-width:40px;cursor:pointer}
#rpUI .rp-sp button.on{background:#fff7e6;color:#3b2410}
#rpUI .rp-ex{grid-area:ex;min-height:44px;padding:6px 14px}
#rpUI .rp-flash{position:absolute;left:50%;top:42%;transform:translateX(-50%);background:rgba(28,16,6,.8);color:#fff;font:20px 'Lilita One',system-ui;padding:8px 16px;border-radius:14px;opacity:0;transition:opacity .3s}
#rpUI .rp-flash.on{opacity:1}
#rpUI button:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media (min-width:700px),(max-height:520px){#rpUI .rp-bot{grid-template-columns:auto auto 1fr auto auto;grid-template-areas:"pp tm tl sp ex"}#rpUI .rp-top{align-items:flex-start}#rpUI .rp-an{max-width:340px;align-self:flex-start}#rpUI .rp-ttl{align-self:flex-start}}
@media (max-height:520px){#rpUI .rp-an p{font-size:12.5px}#rpUI .rp-an{padding:8px 10px}#rpUI .rp-top{top:calc(var(--sa-t,0px) + 6px)}}
.btn.rp-hot{animation:rpPulse 1.2s ease-in-out infinite;box-shadow:inset 0 -5px 0 #0003,0 3px 0 #0006,0 0 0 3px #ffd84a}
@keyframes rpPulse{50%{box-shadow:inset 0 -5px 0 #0003,0 3px 0 #0006,0 0 0 6px #ffd84a88}}
@media (prefers-reduced-motion:reduce){.btn.rp-hot{animation:none}}
`;
const SKULL='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5C4.4 1.5 2 4 2 7c0 1.9.9 3.2 2 4v2.2c0 .5.4.8.8.8h6.4c.4 0 .8-.3.8-.8V11c1.1-.8 2-2.1 2-4 0-3-2.4-5.5-6-5.5z" fill="#fff" stroke="#2a0a06" stroke-width="1.2"/><circle cx="5.7" cy="7.4" r="1.6" fill="#2a0a06"/><circle cx="10.3" cy="7.4" r="1.6" fill="#2a0a06"/><path d="M7.2 10.4 8 9.1l.8 1.3z" fill="#2a0a06"/></svg>';
const PLAY='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="#3b2410"/></svg>',PAUSE='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2" fill="#3b2410"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" fill="#3b2410"/></svg>';
const fmtT=s=>{s=Math.max(0,s);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function open(){const h=hg();if(!h||VW)return false;const rp=loadLast();if(!rp){toastMsg('No defense replay yet. Defend a wave first.');return false;}
 const R=G('R');if(R){if(R.over)try{G('endRaidCleanup')();}catch(e){}else{toastMsg('Finish the battle first');return false;}}
 try{h.closeModal&&h.closeModal();}catch(e){}
 const S=h.S,DEF=h.DEF,EN=h.EN||G('EN'),cam=h.story.cam;
 if(!document.getElementById('rpCSS')){const st=document.createElement('style');st.id='rpCSS';st.textContent=CSS;document.head.appendChild(st);}
 const B=rp.lay.map((L,j)=>({t:L[0],x:L[1],y:L[2],lv:L[3],id:L[4],pre:!!L[5],hp:100,max:100,dead:!!L[5],hit:0,dieT:0,rec:0,aim3:null,st:0,rpi:j})).filter(b=>DEF[b.t]);
 const an=analyse(rp);
 VW={rp,an,B,obs:(rp.obs||[]).map(o=>({k:o[0],x:o[1],y:o[2],s:o[3]})),units:new Map(),t:0,tPrev:0,fi:0,ei:0,playing:true,speed:1,showAn:true,
  R:{en:[],al:[],pr:[],q:[],scd:{},over:false,atk:undefined,mark:null,sel:null,night:rp.night,storm:false,t:0,replay:1},
  wxR:{en:[],al:[],pr:[],over:false,storm:false,night:rp.night,replay:1},
  cam0:{z:cam.z,ox:cam.ox,oy:cam.oy},mode0:G('mode'),wx0:G('wxK'),wallG:new Uint8Array((G('N')||44)**2),wallSig:-1,EN,DEF,heatM:[],last:performance.now(),raf:0,smokeT:0};
 buildHeat();SET('mode','replay');try{G('select')(null);}catch(e){}
 if(window.WX3D)try{WX3D.set(NIGHTS()[rp.night]?rp.night:'calm');}catch(e){}
 if(window.FX3D&&FX3D.clear)try{FX3D.clear();}catch(e){}
 try{G('fitTo')(B,3);}catch(e){}
 document.body.classList.add('hgReplay');buildUI();step();VW.raf=requestAnimationFrame(loop);return true;}
function NIGHTS(){return G('NIGHTS')||{};}
function exit(){if(!VW)return;const h=hg(),v=VW;cancelAnimationFrame(v.raf);VW=null;
 const ui=document.getElementById('rpUI');ui&&ui.remove();document.body.classList.remove('hgReplay');
 for(const m of v.heatM)try{G3.free(m.mesh);}catch(e){}
 if(window.FX3D&&FX3D.clear)try{FX3D.clear();}catch(e){}
 SET('mode',v.mode0==='replay'||!v.mode0?'base':v.mode0);if(v.wx0)SET('wxK',v.wx0);
 const cam=h.story.cam;try{h.story.camTween(v.cam0.z,v.cam0.ox,v.cam0.oy,.5);}catch(e){cam.z=v.cam0.z;cam.ox=v.cam0.ox;cam.oy=v.cam0.oy;}
 try{G('ui')();h.hud&&h.hud(true);}catch(e){}if(window.G3)G3.shadowDirty=true;
 const b=document.querySelector('[data-rp]');b&&b.focus&&b.focus();}
function toastMsg(s){try{(G('toast')||hg().story.toast)(s);}catch(e){}}

function buildHeat(){if(!window.G3||!G3.build||!G3.ok||!G3.ok())return;const N=G('N')||44,h=VW.an.heat,lv=[[.08,'#ffe14a',.26],[.25,'#ffb02a',.36],[.5,'#ff6a1a',.46],[.75,'#e0141a',.56]];
 for(let k=0;k<lv.length;k++){const lo=lv[k][0],hi=k+1<lv.length?lv[k+1][0]:2;let any=false;
  const mesh=G3.build(b=>{for(let x=0;x<N;x++)for(let y=0;y<N;y++){const v=h[x*N+y];if(v>=lo&&v<hi){any=true;const Y=.035+k*.004;b.quad([x,Y,y],[x,Y,y+1],[x+1,Y,y+1],[x+1,Y,y],'#ffffff');}}});
  if(any)VW.heatM.push({mesh,col:lv[k][1],a:lv[k][2]});else try{G3.free(mesh);}catch(e){}}}

function buildUI(){const v=VW,rp=v.rp,an=v.an,div=document.createElement('div');div.id='rpUI';
 const marks=[];for(const e of rp.evs){const p=(e.t/rp.dur*100).toFixed(2)+'%';
  if(e[1]==='bd'){const L=rp.lay[e[2]];if(L[0]==='townhall')marks.push('<span class="rp-mk sk" style="left:'+p+'" title="Castle destroyed '+fmtT(e.t)+'">'+SKULL+'</span>');else if(L[0]==='wall')marks.push('<span class="rp-mk wl" style="left:'+p+'"></span>');else if(!(v.DEF[L[0]]&&v.DEF[L[0]].trap))marks.push('<span class="rp-mk" style="left:'+p+'" title="'+esc((v.DEF[L[0]]||{}).n||L[0])+' destroyed '+fmtT(e.t)+'"></span>');}
  else if(e[1]==='bs')marks.push('<span class="rp-mk bs" style="left:'+p+'" title="Boss arrived"></span>');}
 if(an.firstHit!=null)marks.push('<span class="rp-mk ch" style="left:'+(an.firstHit/rp.dur*100).toFixed(2)+'%" title="Castle first hit"></span>');
 const nn=(NIGHTS()[rp.night]||{}).n||'Night';
 div.innerHTML='<div class="rp-top"><div class="rp-ttl" role="status">Replay · Wave '+rp.w+' · '+esc(nn)+' <span class="rp-res'+(rp.res==='win'?' win':'')+'">'+(rp.res==='win'?'Victory':'Defeat')+'</span></div>'
  +'<section class="rp-an" aria-label="Where they broke through"><h4>Where they broke through<button class="rp-mini" data-rpa="an" aria-expanded="true">Hide</button></h4><p class="rp-tip">'+esc(an.tip)+'</p>'
  +'<div class="rp-lg"><span><i></i>Raider paths</span>'+(an.firstWall?'<span><i class="rw"></i>First wall breached '+fmtT(an.firstWall.t)+'</span>':'')+(an.firstDefense?'<span><i class="rd"></i>First defense lost: '+esc(an.firstDefense.name)+' '+fmtT(an.firstDefense.t)+'</span>':'')+'</div></section></div>'
  +'<div class="rp-flash" aria-live="polite"></div>'
  +'<div class="rp-bot" role="region" aria-label="Replay controls"><div class="rp-tl"><div class="rp-trk"><div class="rp-fill"></div>'+marks.join('')+'</div><input type="range" min="0" max="'+rp.dur.toFixed(2)+'" step="0.05" value="0" aria-label="Replay time"></div>'
  +'<button class="rp-pp" data-rpa="pp" aria-label="Pause">'+PAUSE+'</button><span class="rp-tm">0:00 / '+fmtT(rp.dur)+'</span>'
  +'<div class="rp-sp" role="group" aria-label="Playback speed">'+[1,2,4].map(s=>'<button data-rps="'+s+'" class="'+(s===1?'on':'')+'" aria-pressed="'+(s===1)+'">'+s+'×</button>').join('')+'</div>'
  +'<button class="btn r rp-ex" data-rpa="ex">Exit</button></div>';
 document.body.appendChild(div);
 const inp=div.querySelector('input');inp.addEventListener('input',()=>{seek(+inp.value);});
 div.addEventListener('click',e=>{const a=e.target.closest('[data-rpa],[data-rps]');if(!a)return;
  if(a.dataset.rps){setSpeed(+a.dataset.rps);return;}const k=a.dataset.rpa;
  if(k==='pp')toggle();else if(k==='ex')exit();else if(k==='an'){VW.showAn=!VW.showAn;const s=div.querySelector('.rp-an');s.classList.toggle('min',!VW.showAn);a.textContent=VW.showAn?'Hide':'Show';a.setAttribute('aria-expanded',VW.showAn);}});
 div.querySelector('.rp-pp').focus({preventScroll:true});}
function syncUI(){const v=VW;if(!v)return;const ui=document.getElementById('rpUI');if(!ui)return;const inp=ui.querySelector('input'),d=v.rp.dur;
 if(document.activeElement!==inp||!v.drag)inp.value=v.t.toFixed(2);inp.setAttribute('aria-valuetext',fmtT(v.t)+' of '+fmtT(d));
 ui.querySelector('.rp-fill').style.width=(v.t/d*100).toFixed(2)+'%';ui.querySelector('.rp-tm').textContent=fmtT(v.t)+' / '+fmtT(d);
 const pp=ui.querySelector('.rp-pp');const want=v.playing?'Pause':'Play';if(pp.getAttribute('aria-label')!==want){pp.setAttribute('aria-label',want);pp.innerHTML=v.playing?PAUSE:PLAY;}}
function flash(s){const el=document.querySelector('#rpUI .rp-flash');if(!el)return;el.textContent=s;el.classList.add('on');clearTimeout(flash.t);flash.t=setTimeout(()=>el.classList.remove('on'),1600);}
function toggle(){if(!VW)return;if(!VW.playing&&VW.t>=VW.rp.dur-.01)seek(0);VW.playing=!VW.playing;syncUI();}
function setSpeed(s){if(!VW)return;VW.speed=s;for(const b of document.querySelectorAll('#rpUI [data-rps]')){const on=+b.dataset.rps===s;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);}}
function seek(t){if(!VW)return;const t1=clamp(t,0,VW.rp.dur);if(Math.abs(t1-VW.t)>.6&&window.FX3D&&FX3D.clear)try{FX3D.clear();}catch(e){}VW.t=t1;VW.jump=true;VW.ei=0;while(VW.ei<VW.rp.evs.length&&VW.rp.evs[VW.ei].t<=VW.t)VW.ei++;step();syncUI();}
function loop(now){if(!VW)return;const v=VW,dt=Math.min(.1,(now-v.last)/1000);v.last=now;
 if(v.playing){v.t+=dt*v.speed;if(v.t>=v.rp.dur){v.t=v.rp.dur;v.playing=false;}}
 v.rdt=dt*(v.playing?v.speed:0);step();syncUI();v.raf=requestAnimationFrame(loop);}
/* fire event visuals crossed since the last step (not on scrubs) */
function events(){const v=VW,rp=v.rp,FX=window.FX3D&&FX3D.meshes?FX3D:null;
 if(v.jump){v.jump=false;v.tPrev=v.t;return;}
 if(v.t<v.tPrev){v.ei=0;while(v.ei<rp.evs.length&&rp.evs[v.ei].t<=v.t)v.ei++;v.tPrev=v.t;return;}
 while(v.ei<rp.evs.length&&rp.evs[v.ei].t<=v.t){const e=rp.evs[v.ei++];if(v.t-e.t>1)continue;try{
  if(e[1]==='bd'){const L=rp.lay[e[2]],s=(v.DEF[L[0]]||{s:1}).s;if(FX){FX.explosion(L[1]+s/2,L[2]+s/2,s>1?1.4:.5);FX.dust&&FX.dust(L[1]+s/2,L[2]+s/2,s);}if(L[0]==='townhall')flash('The Castle fell');}
  else if(e[1]==='rd'){if(FX&&FX.deathPoof)FX.deathPoof(e[3]/10,e[4]/10);}
  else if(e[1]==='lt'){if(FX)FX.lightning(e[2]/10,e[3]/10);SET('flashL',1);}
  else if(e[1]==='sp'){const x=e[3]/10,y=e[4]/10;if(FX){if(e[2]==='heal')FX.heal(x,y,2.2);else FX.lightning(x,y);}flash(e[2]==='heal'?'Heal spell':'Lightning spell');}
  else if(e[1]==='bs'){const m=rp.UF[Math.min(rp.UF.length-1,rp.ft.findIndex(t=>t>=e.t))];const p=m&&m.get(e[2]);if(FX&&p)FX.shockwave(p[0],p[1],2.5,'#ff5a3a');flash((e[3]||'A boss')+' arrived!');}
 }catch(err){}}
 v.tPrev=v.t;}
/* build the stand-in units/buildings for time v.t */
function step(){const v=VW;if(!v)return;const rp=v.rp,ft=rp.ft,n=ft.length,t=v.t,EN=v.EN;if(!n)return;
 let i=v.fi;while(i<n-1&&ft[i+1]<=t)i++;while(i>0&&ft[i]>t)i--;v.fi=i;
 const A=rp.UF[i],Bn=i<n-1?rp.UF[i+1]:null,a=Bn?clamp((t-ft[i])/Math.max(.01,ft[i+1]-ft[i]),0,1):0,Pv=i>0?rp.UF[i-1]:null;
 const en=[],al=[],seen=new Set();
 for(const [id,s] of A){const nx=Bn&&Bn.get(id);if(!nx&&Bn&&a>.6)continue;const m=rp.meta[id];if(!m)continue;const d=EN[m[0]];if(!d)continue;
  let u=v.units.get(id);if(!u){u={k:m[0],d,team:m[1]?1:0,boss:m[2]||undefined,bsz:m[3]!==1?m[3]:undefined,seed:id%9,walk:0,swing:0,hitT:0,spawnT:0,hp:100,max:100,x:s[0],y:s[1],hd:s[3]};v.units.set(id,u);}
  let x=s[0],y=s[1],hd=s[3];if(nx){x+=(nx[0]-x)*a;y+=(nx[1]-y)*a;let dh=nx[3]-hd;dh=((dh+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;hd+=dh*a;}
  const mv=Math.hypot(x-u.x,y-u.y);if(mv>1e-3&&mv<3){u.walk+=v.rdt||0;}u.x=x;u.y=y;u.hd=hd;u.hp=s[2];
  const f0=rp.first[id];u.spawnT=f0!=null?Math.max(0,.4-(t-ft[f0])):0;
  const p=Pv&&Pv.get(id);u.hitT=p&&p[2]>s[2]&&t-ft[i]<.1?.1-(t-ft[i]):0;
  u.swing=s[4]&&!(nx&&Math.hypot(nx[0]-s[0],nx[1]-s[1])>.05)?.4-((t*1.4+u.seed*.11)%1)*.4:0;
  (u.team?al:en).push(u);seen.add(id);}
 if(v.units.size>seen.size*2+50)for(const id of [...v.units.keys()])if(!seen.has(id))v.units.delete(id);
 v.R.en=en;v.R.al=al;v.R.t=t;
 const BH=rp.BH[i],BP=i>0?rp.BH[i-1]:null,DEF=v.DEF;let sig=0;
 for(const b of v.B){const j=b.rpi,hp=BH[j];b.hp=hp;b.dead=hp===0;const td=rp.bDie[j];b.dieT=b.dead&&td>=0&&t-td<.5?.5-(t-td):0;
  b.hit=BP&&BP[j]>hp&&hp>0&&t-ft[i]<.12?.12-(t-ft[i]):0;if(b.t==='wall'&&b.dead)sig+=j+1;
  const dd=DEF[b.t].def;if(dd&&!b.dead&&!DEF[b.t].trap){const s=DEF[b.t].s,cx=b.x+s/2,cy=b.y+s/2;let bd=(dd.range||5)+.5,tg=null;for(const e of en){const r=Math.hypot(e.x-cx,e.y-cy);if(r<bd&&!(e.d.air&&!dd.air)){bd=r;tg=e;}}b.aim3=tg?Math.atan2(-(tg.y-cy),tg.x-cx):null;}}
 if(sig!==v.wallSig){v.wallSig=sig;const N=G('N')||44;v.wallG.fill(0);for(const b of v.B)if(b.t==='wall'&&!b.dead&&b.x>=0&&b.y>=0&&b.x<N&&b.y<N)v.wallG[b.x*N+b.y]=1;}
 events();
 /* smoke from ruins while playing */
 if(v.rdt>0&&window.FX3D&&FX3D.meshes){v.smokeT-=v.rdt;if(v.smokeT<=0){v.smokeT=.15;const dead=v.B.filter(b=>b.dead&&!b.pre&&b.t!=='wall');if(dead.length){const b=dead[(Math.random()*dead.length)|0],s=DEF[b.t].s;try{FX3D.smoke(b.x+.4+Math.random()*(s-.8),.3,b.y+.4+Math.random()*(s-.8));}catch(e){}}}}}
/* world overlay: heatmap + markers (drawn inside render3D, after static batches) */
function worldOverlay(){const v=VW;if(!v||!v.showAn||!window.G3)return;const M4=G3.M4,I=M4.id(),T=performance.now()/1000;
 for(const h of v.heatM)G3.add(h.mesh,I,{alpha:h.a,tint:hexA(h.col),noCast:1,layer:0});
 const flat=G('flat'),ringM=G('ringM'),discM=G('discM');if(!flat||!ringM)return;
 const mk=(o,col)=>{if(!o)return;const L=v.DEF[o.t]||{s:1},s=L.s||1,cx=o.x+s/2,cz=o.y+s/2,k=s*.75+.35+.12*Math.sin(T*5);flat(M4.mul(M4.t(cx,.07,cz),M4.s(k,1,k)),col,.95,ringM);flat(M4.mul(M4.t(cx,.07,cz),M4.s(k*1.25,1,k*1.25)),col,.45,ringM);if(discM)flat(M4.mul(M4.t(cx,.06,cz),M4.s(k,1,k)),col,.18,discM);};
 const an=v.an;if(an.firstWall)mk({t:'wall',x:an.firstWall.x,y:an.firstWall.y},'#2aa8ff');if(an.firstDefense){const L=v.rp.lay.find(L=>L[1]===an.firstDefense.x&&L[2]===an.firstDefense.y);mk({t:L?L[0]:'cannon',x:an.firstDefense.x,y:an.firstDefense.y},'#ff2a1a');}}
function hexA(c){const k=G3.rgb(c);return[k[0],k[1],k[2],1];}
/* screen labels for the markers (2D overlay canvas, after render) */
function labels(){const v=VW;if(!v||!v.showAn)return;const h=hg(),ctx=G('ctx'),P=h.story.P,cam=h.story.cam,DPR=G('DPR')||1;if(!ctx||!P)return;
 ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.font="800 12px Nunito,system-ui,sans-serif";ctx.textAlign='center';ctx.textBaseline='middle';
 const lab=(o,txt,col,dy)=>{if(!o)return;const L=v.rp.lay.find(L=>L[1]===o.x&&L[2]===o.y),s=L&&v.DEF[L[0]]?v.DEF[L[0]].s:1;const [px,py]=P(o.x+s/2,o.y+s/2,0);let x=cam.ox+px*cam.z;const y=cam.oy+py*cam.z+dy;
  const w=ctx.measureText(txt).width+16,SW=G('W')||innerWidth;if(x<-40||x>SW+40)return;x=clamp(x,w/2+6,SW-w/2-6);let yy=y;for(const q of used)if(Math.abs(q[0]-x)<(q[2]+w)/2+4&&Math.abs(q[1]-yy)<26)yy=q[1]+26;used.push([x,yy,w]);ctx.fillStyle='rgba(28,16,6,.85)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x-w/2,yy-11,w,22,11);else ctx.rect(x-w/2,yy-11,w,22);ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(txt,x,yy);};const used=[];
 const an=v.an;lab(an.firstWall,'First wall breached','#2aa8ff',24);lab(an.firstDefense,'First defense lost','#ff3a2a',24);ctx.restore();}

/* ================= hooks ================= */
let installed=false;
function install(){if(installed)return true;const h=hg();if(!h||!h.__hook||!h.__set||!h.story)return false;installed=true;
 const H=(n,w)=>{let ok=false;try{ok=h.__hook(n,w);}catch(e){}API.hooks[n]=ok;};
 /* recorder */
 H('upRaid',f=>function(dt){const r=f.apply(this,arguments);try{const R=G('R');if(R&&!R.atk&&!R.over){if(!rec||rec.R!==R){if(rec&&!rec.done&&rec.R!==R)rec=null;beginRec(R);}if(!rec.done&&R.t>=rec.next){rec.next=R.t+STEP;sample(rec,R);}}}catch(e){}return r;});
 H('endRaid',f=>function(win){const R0=G('R'),was=R0&&R0.over;const r=f.apply(this,arguments);try{if(rec&&rec.R===R0&&!was)finishRec(win);}catch(e){}return r;});
 H('endRaidCleanup',f=>function(){try{const R=G('R');if(rec&&rec.R===R&&R&&R.over&&!rec.done)finishRec(!R.gave&&!(rec.prevB&&rec.lay.some((L,i)=>L[0]==='townhall'&&rec.prevB[i]===0)));}catch(e){}return f.apply(this,arguments);});
 H('makeBoss',f=>function(e,B){const r=f.apply(this,arguments);try{const R=G('R');if(rec&&R===rec.R&&!R.atk){const id=uidOf(rec,e);rec.meta[id][2]=B.n;rec.meta[id][3]=+(e.bsz||1).toFixed(2);rec.evs.push([Math.round(R.t*100),'bs',id,B.n]);}}catch(err){}return r;});
 H('castSpell',f=>function(k,x,y,free){const R=G('R'),cd=R&&R.scd?R.scd[k]:0;const r=f.apply(this,arguments);try{if(rec&&R===rec.R&&!R.atk&&(free||R.scd[k]!==cd))rec.evs.push([Math.round(R.t*100),'sp',k,Math.round(x*10),Math.round(y*10)]);}catch(e){}return r;});
 H('stormBolt',f=>function(){const R=G('R');let cap=null;const FX=window.FX3D,l0=FX&&FX.lightning;if(FX&&l0)FX.lightning=function(x,z){cap=[x,z];return l0.apply(this,arguments);};
  try{return f.apply(this,arguments);}finally{if(FX&&l0)FX.lightning=l0;try{if(cap&&rec&&R===rec.R)rec.evs.push([Math.round(R.t*100),'lt',Math.round(cap[0]*10),Math.round(cap[1]*10)]);}catch(e){}}});
 /* viewer: swap stand-ins in for one render call, then put the live values back */
 H('render',f=>function(){if(!VW)return f.apply(this,arguments);if(G('R')){exit();return f.apply(this,arguments);}
  const S=h.S,b0=S.b,o0=S.obs,d0=G('decals');swapping=true;SET('R',VW.R);S.b=VW.B;S.obs=VW.obs;SET('decals',[]);
  let r;try{r=f.apply(this,arguments);}finally{SET('R',null);S.b=b0;S.obs=o0;SET('decals',d0);swapping=false;}try{labels();}catch(e){}return r;});
 H('stormTick',f=>function(){if(!VW)return f.apply(this,arguments);SET('R',VW.wxR);try{return f.apply(this,arguments);}finally{SET('R',null);}});
 H('staticDraw',f=>function(){const r=f.apply(this,arguments);if(VW)try{worldOverlay();}catch(e){}return r;});
 H('wallAt',f=>function(x,y){if(VW&&swapping){const N=G('N')||44;return x>=0&&y>=0&&x<N&&y<N&&VW.wallG[x*N+y]===1;}return f.apply(this,arguments);});
 H('tap',f=>function(){if(VW)return;return f.apply(this,arguments);});
 H('save',f=>function(){if(swapping)return;return f.apply(this,arguments);});
 /* result screen: Watch replay button */
 H('openModal',f=>function(title){const r=f.apply(this,arguments);try{const m=/^Wave \d+ (lost|cleared)$/.exec(title||'');if(m&&loadLast()&&!G('R')?.atk){const lost=m[1]==='lost',box=[...document.querySelectorAll('#mc .body .btns.end')].pop();
   if(box&&!box.querySelector('[data-rp]')){const b=document.createElement('button');b.className='btn '+(lost?'b rp-hot':'gr');b.dataset.rp='res';b.innerHTML=PLAY.replace(/#3b2410/g,'#fff').replace('width="22" height="22"','width="18" height="18"')+'Watch replay';b.setAttribute('aria-label','Watch replay of this defense');if(lost)box.insertBefore(b,box.firstChild);else box.appendChild(b);}}}catch(e){}return r;});
 return true;}
/* Settings -> Village: "Last defense replay" */
function wrapSettings(){const o=window.openSettings;if(typeof o!=='function'||o.__rp)return!!o;const w=function(){const r=o.apply(this,arguments);try{addSettingsRow();}catch(e){}return r;};w.__rp=1;window.openSettings=w;return true;}
function addSettingsRow(){const mc=document.getElementById('mc');if(!mc)return;const sec=[...mc.querySelectorAll('.set-sec')].find(s=>{const h=s.querySelector('h4');return h&&h.textContent.trim()==='Village';});if(!sec||sec.querySelector('[data-rp]'))return;
 const rp=loadLast(),R=G('R'),busy=R&&!R.over;const row=document.createElement('div');row.className='set-row';
 const ago=rp?Math.max(0,Math.round((Date.now()-rp.at)/60000)):0,agoT=!rp?'':ago<1?'just now':ago<60?ago+' min ago':ago<1440?Math.round(ago/60)+' h ago':Math.round(ago/1440)+' d ago';
 row.innerHTML='<span><b>Last defense replay</b><small>'+(rp?'Wave '+rp.w+' · '+(rp.res==='win'?'won':'lost')+' · '+fmtT(rp.dur)+' · '+agoT:'Defend a wave to record one')+'</small></span><button class="btn b" data-rp="set"'+(rp&&!busy?'':' disabled aria-disabled="true"')+'>Watch</button>';
 sec.insertBefore(row,sec.querySelector('.set-row'));}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rp]');if(!b||b.disabled)return;e.preventDefault();e.stopPropagation();open();},true);
document.addEventListener('keydown',e=>{if(!VW)return;if(e.key==='Escape'){e.preventDefault();exit();}else if(e.key===' '&&!(e.target&&e.target.closest&&e.target.closest('button,input'))){e.preventDefault();toggle();}});

const API={hooks:{},open,exit,seek,setSpeed,toggle,play(){if(VW&&!VW.playing)toggle();},pause(){if(VW&&VW.playing)toggle();},
 get active(){return!!VW;},get recording(){return!!(rec&&!rec.done);},get last(){return loadLast();},get view(){return VW;},
 get analysis(){return VW?VW.an:(loadLast()?analyse(loadLast()):null);},get size(){const l=loadLast();return l?l.bytes:0;},
 toggleAnalysis(){const b=document.querySelector('#rpUI [data-rpa=an]');b&&b.click();},clear(){last=null;try{localStorage.removeItem(LSKEY);}catch(e){}}};
window.HGReplay=API;
(function boot(n){const ok=install();if(ok&&window.__hg)window.__hg.replay=API;const s=wrapSettings();if((!ok||!s)&&n<200)setTimeout(()=>boot(n+1),50);else if(!s)setTimeout(wrapSettings,500);})(0);
setTimeout(()=>{wrapSettings();},1600);/* the settings script may re-assign openSettings after load */
})();
