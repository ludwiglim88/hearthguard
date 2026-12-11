/* ==== Story: startup intro, prologue, John Thomas NPC, dialogue + story beats, guided tutorial ====
   State: S.story = {v, seen:{id:1}, log:[ids], pro (prologue seen), tut (tutorial finished)}; S.tut = {g:step, said, m:{}} while the tutorial runs. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const hg=()=>window.__hg,X=()=>window.__hg.story,St=()=>window.__hg&&window.__hg.S;
const modalOn=()=>$('m').classList.contains('on');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const frameP=()=>new Promise(r=>requestAnimationFrame(()=>r()));
let introOn=true,proOn=false,bootDone=false;

/* ---------- styles ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
#hgDlg{position:fixed;inset:0;z-index:40;display:none;-webkit-tap-highlight-color:transparent}#hgDlg.on{display:block}
#hgDlg .db{position:absolute;left:50%;bottom:calc(var(--sa-b) + 12px);transform:translateX(-50%);width:min(560px,calc(100vw - var(--sa-l) - var(--sa-r) - 20px));min-height:96px;background:linear-gradient(#fff8e6,#f6e3bb);border:4px solid var(--wood);border-radius:20px;box-shadow:0 6px 0 #0005,0 14px 30px #0006;padding:12px 16px 14px 104px;box-sizing:border-box;cursor:pointer;animation:hgDin .28s cubic-bezier(.2,1.3,.4,1)}
@keyframes hgDin{from{transform:translate(-50%,40px);opacity:0}}
#hgDlg .dp{position:absolute;left:8px;bottom:8px;width:88px;height:88px;border-radius:16px;background:radial-gradient(circle at 50% 35%,#ffe9b0,#e7b765 70%,#c98a3a);border:3px solid var(--wood);box-shadow:inset 0 -4px 0 #0002}
#hgDlg .dn{position:absolute;left:96px;top:-18px;background:linear-gradient(#8a5530,#6b3e1e);color:#fff;font:19px/1 'Lilita One',ui-rounded,system-ui,sans-serif;letter-spacing:.4px;padding:6px 14px 7px;border-radius:12px;border:3px solid #3a1f0c;text-shadow:0 2px 0 #0008;box-shadow:0 3px 0 #0004}
#hgDlg .dn.gp{background:linear-gradient(#6a5a9a,#4a3a78)}#hgDlg .dn.hr{background:linear-gradient(#3f6fc8,#2c4f99)}
#hgDlg .dt{margin:6px 0 0;font:800 16px/1.38 Nunito,system-ui,sans-serif;color:#3a2410;min-height:44px;overflow-wrap:break-word}
#hgDlg .dm{position:absolute;right:14px;bottom:6px;color:var(--wood);font-size:14px;animation:hgBob .7s ease-in-out infinite alternate;opacity:0}#hgDlg.done .dm{opacity:1}
@keyframes hgBob{to{transform:translateY(3px)}}
@media (max-width:420px){#hgDlg .db{padding-left:90px}#hgDlg .dp{width:74px;height:74px}#hgDlg .dn{left:82px;font-size:17px}#hgDlg .dt{font-size:15px}}
@media (max-height:440px){#hgDlg .db{min-height:82px;padding-top:10px;padding-bottom:10px}#hgDlg .dp{width:72px;height:72px}#hgDlg .dt{font-size:15px;min-height:0}}
#hgPro{position:fixed;inset:0;z-index:45;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:calc(var(--sa-t) + 46px) calc(var(--sa-r) + 14px) calc(var(--sa-b) + 26px) calc(var(--sa-l) + 14px);box-sizing:border-box;background:radial-gradient(120% 90% at 50% 40%,#3a1c0a,#120804 75%);color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent}
#hgPro.on{display:flex}
#hgPro .pi{position:relative;width:min(600px,100%,calc((100dvh - var(--sa-t) - var(--sa-b) - 200px) * 1.7778));aspect-ratio:16/9;border-radius:18px;overflow:hidden;border:4px solid #c98a3a;box-shadow:0 0 0 3px #3a1a06,0 14px 40px #000a;flex:none;background:#1a0e06}
@media (orientation:portrait){#hgPro .pi{aspect-ratio:4/3;width:min(600px,100%,calc((100dvh - var(--sa-t) - var(--sa-b) - 230px) * 1.3333))}#hgPro .pt{font-size:clamp(16px,4.6vw,20px)}}
#hgPro .pi svg{position:absolute;inset:0;width:100%;height:100%;animation:hgPin .6s ease both}
@keyframes hgPin{from{opacity:0;transform:scale(1.06)}}
#hgPro .pt{width:min(600px,100%);margin:0;min-height:4.2em;font:800 clamp(15px,2.2vw + 6px,19px)/1.42 Nunito,system-ui,sans-serif;color:#ffe9c4;text-shadow:0 2px 0 #0008;text-align:center}
#hgPro .pt q{color:#ffd84a;quotes:'\\201C' '\\201D'}
#hgPro .pd{display:flex;gap:7px}#hgPro .pd i{width:9px;height:9px;border-radius:50%;background:#ffffff40}#hgPro .pd i.on{background:#ffd84a;box-shadow:0 0 8px #ffb02a}
#hgPro .ps{position:absolute;top:calc(var(--sa-t) + 10px);right:calc(var(--sa-r) + 12px);font:800 14px Nunito,system-ui,sans-serif;color:#ffe9c4;background:#ffffff1c;border:2px solid #ffffff40;border-radius:999px;padding:8px 16px;min-height:40px;cursor:pointer}
#hgPro .pn{font:800 12px Nunito,system-ui,sans-serif;color:#e8c89a99;letter-spacing:1px;opacity:0;transition:opacity .3s}#hgPro.done .pn{opacity:1}
@media (orientation:landscape) and (max-height:500px){#hgPro{flex-direction:row;flex-wrap:wrap;align-content:center;gap:8px 18px;padding-top:calc(var(--sa-t) + 12px)}#hgPro .pi{width:min(52vw,calc((100dvh - 70px) * 1.7778))}#hgPro .pt{width:min(36vw,360px);text-align:left}#hgPro .pd{flex-basis:100%;justify-content:center}#hgPro .pn{display:none}}
.hgsvg .rain{animation:hgRain .5s linear infinite}@keyframes hgRain{to{transform:translate(-10px,30px)}}
.hgsvg .flash{animation:hgFlash 3.2s infinite}@keyframes hgFlash{0%,86%,100%{opacity:0}88%{opacity:.85}90%{opacity:.1}92%{opacity:.6}}
.hgsvg .flk{transform-box:fill-box;transform-origin:50% 100%;animation:hgFlk .9s ease-in-out infinite alternate}@keyframes hgFlk{to{transform:scale(.9,1.12)}}
.hgsvg .glow{animation:hgGlow 2.4s ease-in-out infinite alternate}@keyframes hgGlow{to{opacity:.55}}
.hgsvg .tw{animation:hgTw 1.6s ease-in-out infinite alternate}@keyframes hgTw{to{opacity:.25}}
.hgsvg .bob{animation:hgTb 1.3s ease-in-out infinite alternate}@keyframes hgTb{to{transform:translateY(-2px)}}
#hgTut{position:fixed;inset:0;z-index:38;pointer-events:none;display:none}#hgTut.on{display:block}
#hgTut .tb{position:absolute;background:rgba(12,6,0,.6);pointer-events:auto}#hgTut.free .tb{display:none}
#hgTut .tr{position:absolute;border-radius:16px;box-shadow:0 0 0 3px #ffd84a,0 0 18px 4px #ffb02a;animation:hgRing 1s ease-in-out infinite alternate}@keyframes hgRing{to{box-shadow:0 0 0 5px #ffe27a,0 0 30px 8px #ffb02a}}
#hgTut .tr.c{border-radius:50%}
#hgTut .th{position:absolute;width:54px;height:54px;margin:-4px 0 0 -14px;animation:hgHand 1s ease-in-out infinite;filter:drop-shadow(0 4px 4px #0008)}@keyframes hgHand{0%,100%{transform:translate(6px,10px)}50%{transform:translate(0,0) scale(.92)}}
#hgTut .tt{position:absolute;max-width:min(300px,80vw);background:#fff8e6;border:3px solid var(--wood);color:#3a2410;font:900 15px/1.25 Nunito,system-ui,sans-serif;padding:7px 12px;border-radius:14px;box-shadow:0 4px 0 #0004;white-space:normal;text-align:center}
#hgTut .tt:empty{display:none}
#hgTsk{position:fixed;z-index:42;left:50%;transform:translateX(-50%);top:calc(var(--sa-t) + 6px);display:none;font:800 12px Nunito,system-ui,sans-serif;color:#fff;background:rgba(28,16,6,.78);border:2px solid #ffffff50;border-radius:999px;padding:6px 14px;min-height:32px;cursor:pointer}#hgTsk.on{display:block}
.set-sec .hgsrow{display:flex;gap:8px;flex-wrap:wrap}.set-sec .hgsrow .btn{flex:1 1 130px;font-size:16px;white-space:nowrap;padding-left:8px;padding-right:8px}
.hgjr{background:#f6e6c4;border-radius:14px;padding:8px 12px;margin-bottom:8px}/*j*/.hgjr>b{display:block;font:18px 'Lilita One',ui-rounded,system-ui,sans-serif;font-weight:400;color:var(--wood)}.hgjr p{margin:3px 0;font-size:14px;color:#5a3a1a}.hgjr p i{color:#6a4a8a;font-style:normal;font-weight:900}
.hgjn{text-align:center;color:#8a6440;font-size:13px}
</style>`);

/* ---------- speakers + portraits (rig rendered into a small canvas, like icons3D) ---------- */
const PC={};
function speaker(w){const S=St();if(w==='grandpa')return{n:'Grandpa Thomas',k:'grandpa',c:'gp'};if(w==='hero'&&S&&S.hero){const h=X().HEROES[S.hero];return{n:h.n,k:S.hero,c:'hr'};}return{n:'John',k:'john',c:''};}
function portrait(kind){if(PC[kind])return PC[kind];const c=document.createElement('canvas');c.style.cssText='position:fixed;left:0;top:0;width:96px;height:96px;opacity:0;pointer-events:none';document.body.appendChild(c);
 try{const x=X();if(!x.use3D)throw 0;x.helpers();const rig=x.rigOf(kind),ht=(rig.height||.62)*(rig.scale||1)*(rig.ws||1);
  const PO=window.__hgPort||(kind==='john'||kind==='grandpa'?{k:.78,by:1.32,hd:.25}:{k:1.05,by:1.38,hd:.25});x.snap3D(c,()=>x.drawRig({k:kind,d:{r:.3,spd:1.4},x:0,y:0,hd:-Math.PI*PO.hd,seed:2,walk:0,hitT:0,swing:0},{idle:1}),96*PO.k/(ht*39.2),0,0,PO.by);x.render();}catch(e){}
 c.remove();c.removeAttribute('style');PC[kind]=c;return c;}
function hname(){const S=St();return S&&S.hero?X().HEROES[S.hero].n:'our hero';}
const fill=t=>String(t).replace(/<hero>/g,hname());

/* ---------- dialogue box: queued, typewriter, tap to advance ---------- */
document.body.insertAdjacentHTML('beforeend','<div id="hgDlg" role="dialog" aria-modal="true" aria-label="Story dialogue"><div class="db"><canvas class="dp" aria-hidden="true"></canvas><div class="dn lil">John</div><p class="dt" aria-live="polite"></p><span class="dm" aria-hidden="true">▼</span></div></div><button id="hgTsk">Skip tutorial</button>');
const D={open:false,q:[],cur:null,i:0,typ:null,full:''};
function say(lines,opt){lines=(lines||[]).filter(Boolean);if(!lines.length)return Promise.resolve();return new Promise(res=>{D.q.push({lines,res,opt:opt||{}});if(!D.open)dNext();});}
const dHook=(k,a)=>{try{const h=window.HGDlgHook;return h&&h[k]?h[k](a):0;}catch(e){return 0;}};/* voices.js: line({who,k,name,text,opt,tut}) -> typewriter ms per 2 chars; end() */
function dNext(){const el=$('hgDlg');if(!D.cur){D.cur=D.q.shift();D.i=0;if(!D.cur){D.open=false;el.classList.remove('on');dHook('end');return;}}
 const L=D.cur.lines[D.i];if(L==null){const c=D.cur;D.cur=null;c.res();dNext();return;}
 const ln=typeof L==='string'?{who:'john',t:L}:L,sp=speaker(ln.who),full=fill(ln.t);D.open=true;el.classList.add('on');el.classList.remove('done');
 const nm=el.querySelector('.dn');nm.textContent=sp.n;nm.className='dn lil '+sp.c;
 const pc=el.querySelector('.dp'),pw=Math.round(pc.clientWidth*(devicePixelRatio||1))||88;pc.width=pc.height=pw;const g=pc.getContext('2d');g.clearRect(0,0,pw,pw);const src=portrait(sp.k);if(src.width)g.drawImage(src,0,0,pw,pw);
 const t=el.querySelector('.dt');D.full=full;t.setAttribute('aria-label',full);clearInterval(D.typ);
 D.sync=0;const ms=+dHook('line',{who:ln.who||'john',k:sp.k,name:sp.n,text:full,opt:D.cur.opt,tut:tutOn()})||34;
 if(RM()){t.textContent=full;el.classList.add('done');return;}
 let n=0;t.textContent='';D.typ=setInterval(()=>{n=Math.max(n+2,D.sync|0);t.textContent=full.slice(0,n);if(n>=full.length){clearInterval(D.typ);D.typ=null;el.classList.add('done');}},ms);}
function dTap(){const el=$('hgDlg');if(D.typ){clearInterval(D.typ);D.typ=null;el.querySelector('.dt').textContent=D.full;el.classList.add('done');return;}D.i++;dNext();}
$('hgDlg').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();dTap();});
function dClear(){clearInterval(D.typ);D.typ=null;dHook('end');const all=[D.cur].concat(D.q).filter(Boolean);D.q=[];D.cur=null;D.open=false;$('hgDlg').classList.remove('on');for(const c of all)c.res();}

/* ---------- story beats ---------- */
function campIdx(){const C=hg().CAMP||[];let d=C.findIndex(c=>c&&c[0]==='Dragonspire');return d>=0?d+1:C.length;}
function campLv(){const D2=campIdx(),a=Math.max(2,Math.round(D2*.2)),b=Math.max(a+1,Math.round(D2*.45)),c=Math.max(b+1,Math.round(D2*.7)),r=Math.max(c+1,D2-1);return{a,b,c,r,f:D2};}
const won=k=>((St().camp||{})[k]||0)>=1,thLv=()=>X().thLv();
function builtCount(){return St().b.filter(b=>b.t!=='altar'&&b.t!=='wall'&&!(X().DEF[b.t]||{}).deco).length;}
const BEATS=[];
function beat(id,title,cond,lines,after){BEATS.push({id,title,cond,lines,after});}
beat('build1','A first new building',()=>builtCount()>(St().story.nb||0),["Look at that! Our very first new building.","Every stone we lay makes the Hearth a little warmer."]);
beat('def1','The first night held',()=>(St().best||0)>=1,["We did it! The raiders ran back into the dark.","Did you see the Hearth flicker? It's getting stronger."]);
beat('loss1','A hard night',()=>(St().lossRun||0)>=1,["Ouch. They got through this time.","Grandpa always said: a fallen wall is just a wall you get to build better.","Let's repair, upgrade, and try again!"]);
const CL={2:["Castle level 2! The Hearth's ember just woke up into a real little flame.","New buildings are ready to unlock. Let's take a look!"],
 3:["Castle level 3! The Hearth glows all the way to the walls now.","Grandpa's journal says the flame remembers its keepers. I think it remembers him."],
 4:["Castle level 4! The nights already feel shorter.","The Ember Clans will notice. Let's be ready for them."],
 5:["Castle level 5! The Hearth is roaring like it did when I was little.","Sometimes it crackles a tune Grandpa used to hum."],
 6:["Castle level 6! The whole valley is lit up. It's beautiful.","Grandpa, wherever you are, I hope you can see this."]};
for(let n=2;n<=15;n++)beat('castle'+n,'Castle level '+n,()=>thLv()>=n,CL[n]||["Castle level "+n+"! The Hearth burns brighter than ever.","Grandpa would never believe how tall our towers are now!"]);
beat('ogre_seen','The Ogre King approaches',()=>(St().wave||1)>=5,["Scouts spotted something huge heading our way: the Ogre King!","He smashes walls like biscuits. Keep him busy with lots of towers."]);
beat('ogre_win','The Ogre King defeated',()=>(St().best||0)>=5,["The Ogre King is stomping home with a sore head!","In his tracks we found a scrap of blue cloth. That's the colour of Grandpa's cloak!"]);
beat('bat_seen','The Bat Queen approaches',()=>(St().wave||1)>=10,["Do you hear that flapping? The Bat Queen is coming!","Bats fly right over walls. Only Archer and Arcane Towers can reach them."]);
beat('bat_win','The Bat Queen defeated',()=>(St().best||0)>=10,["The Bat Queen has flown off!","Her bats were carrying sparks. Sparks from a fire far to the north..."]);
beat('war_seen','The Warlord comes',()=>(St().wave||1)>=15,["This is it. The Warlord himself leads the next raid.","He wants the Hearth more than anything. We won't let him have it!"]);
beat('war_win','The Warlord retreats',()=>(St().best||0)>=15,["The Warlord is retreating! The Ember Clans are scattered.","As he ran he shouted: \"The old keeper's fire is mine!\" What did he mean?"]);
beat('clue1','Clue: the lantern ring',()=>won(campLv().a),["Look what was in that camp: a brass ring from a lantern, just like mine.","Grandpa's lantern had two rings. This is the missing one!"]);
beat('clue2','Clue: the patched boots',()=>won(campLv().b),["These tracks have a patched heel. Grandpa patched his boots himself!","They lead north, toward the mountains."]);
beat('clue3','Clue: the charcoal map',()=>won(campLv().c),["A map, scribbled in charcoal. One peak is circled: Dragonspire.","Why would the Ember Clans care so much about a mountain?"]);
beat('reveal','Grandpa is alive!',()=>won(campLv().r),["A note... in Grandpa's handwriting!",{who:'grandpa',t:"\"To whoever finds this: I am alive. The Warlord keeps me at Dragonspire to feed his forges. Keep the Hearth burning.\""},"He's alive! Grandpa is alive!","Dragonspire is the last camp. Let's bring him home!"]);
beat('finale','Home again',()=>won(campLv().f),["We broke through! There, by the forge... Grandpa!",{who:'grandpa',t:"John? Is that really you? And holding my old lantern!"},"I kept the Hearth burning, Grandpa. We all did.",{who:'grandpa',t:"I felt it, every night. Each time it grew stronger, I knew someone was guarding it."},{who:'grandpa',t:"And you, brave <hero>: thank you for standing with my grandson."},{who:'hero',t:"It was an honour. Let's go home."}],
 ()=>{const x=X(),S=St(),th=S.b.find(b=>b.t==='townhall');x.banner('The Hearth burns bright!','Grandpa is home');if(th){x.celebrate(th);setTimeout(()=>x.celebrate(th),500);}
  return wait(1900).then(()=>say([{who:'grandpa',t:"Now the Hearth has two keepers. I'd say it's never been safer."},"The Ember Clans may come back one day. When they do, we'll be ready.","Thank you, chief. The village keeps going, and so do we!"]));});
function seen(id){return!!(St().story.seen||{})[id];}
function mark(id){const s=St().story;s.seen[id]=1;if(!s.log.includes(id))s.log.push(id);}
function ensureStory(fresh){const S=St();if(!S)return;if(S.story&&S.story.v)return;
 S.story={v:1,seen:{},log:[],nb:builtCount()};
 if(!fresh){S.story.pro=1;S.story.tut=1;for(const b of BEATS){try{if(b.cond())mark(b.id);}catch(e){}}}/* existing saves: skip prologue + tutorial; beats already earned go straight to the journal */
 X().save();}
function canBeat(){const S=St(),x=X(),ab=$('achban');return S&&S.story&&bootDone&&!introOn&&!proOn&&!D.open&&!tutOn()&&!modalOn()&&!hg().R&&x.mode==='base'&&!x.ghost&&!S.thReveal&&!(ab&&ab.classList.contains('on'))&&!document.hidden&&S.story.pro;}
let beatBusy=false;
function beatTick(){if(beatBusy||!canBeat())return;const S=St();if(S.story.nb==null)S.story.nb=builtCount();
 for(const b of BEATS){if(seen(b.id))continue;let ok=false;try{ok=b.cond();}catch(e){}if(!ok)continue;
  mark(b.id);X().save();beatBusy=true;X().select(null);
  say(b.lines).then(()=>b.after?b.after():0).then(()=>{beatBusy=false;try{X().achShow();}catch(e){}});return;}}
setInterval(beatTick,600);

/* ---------- John Thomas NPC near the Castle ---------- */
const J={x:0,y:0,a:null,b:null,to:null,walk:0,hd:-Math.PI*.25,t:2,hop:0,key:'',last:0};
function freeTile(S,x,y){if(x<2.6||y<2.6||x>41.4||y>41.4)return false;const DEF=X().DEF;for(const b of S.b){const s=(DEF[b.t]||{}).s||1;if(x>b.x-.45&&x<b.x+s+.45&&y>b.y-.45&&y<b.y+s+.45)return false;}for(const o of S.obs||[])if(x>o.x-.3&&x<o.x+o.s+.3&&y>o.y-.3&&y<o.y+o.s+.3)return false;return true;}
function jSpots(){const S=St(),th=S.b.find(b=>b.t==='townhall');if(!th)return null;const s=X().DEF.townhall.s,key=S.b.length+':'+th.x+','+th.y+':'+(S.obs||[]).length;if(key===J.key)return J.a;J.key=key;J.a=null;
 const cands=[];for(const d of [.75,1.4,2.1])for(let i=0;i<=s;i+=.5){cands.push([[th.x+i,th.y+s+d],[th.x+i+1.6,th.y+s+d]]);cands.push([[th.x+s+d,th.y+i],[th.x+s+d,th.y+i+1.6]]);cands.push([[th.x+i,th.y-d],[th.x+i+1.6,th.y-d]]);cands.push([[th.x-d,th.y+i],[th.x-d,th.y+i+1.6]]);}
 for(const [a,b] of cands)if(freeTile(S,a[0],a[1])&&freeTile(S,b[0],b[1])&&freeTile(S,(a[0]+b[0])/2,(a[1]+b[1])/2)){J.a=a;J.b=b;J.x=a[0];J.y=a[1];J.to=null;break;}
 if(!J.a){J.a=J.b=[th.x+s+.6,th.y+s+.6];J.x=J.a[0];J.y=J.a[1];}return J.a;}
function jStep(){const now=performance.now(),dt=Math.min(.05,(now-(J.last||now))/1000);J.last=now;if(!jSpots())return false;
 if(J.hop>0)J.hop-=dt;
 if(J.to){const dx=J.to[0]-J.x,dy=J.to[1]-J.y,d=Math.hypot(dx,dy),st=.75*dt;if(d<=st){J.x=J.to[0];J.y=J.to[1];J.to=null;J.t=3+Math.random()*4;J.hd=-Math.PI*.25;}else{J.x+=dx/d*st;J.y+=dy/d*st;J.walk+=dt;J.hd=Math.atan2(-dy,dx);}}
 else{J.t-=dt;if(J.t<=0&&!D.open&&!RM())J.to=Math.hypot(J.x-J.a[0],J.y-J.a[1])<.1?J.b:J.a;}
 return true;}
function npcs(){const S=St();if(!S||!S.story||!X().use3D)return[];if(!jStep())return[];const out=[];
 const u={k:'john',d:{r:.3,spd:1.2},x:J.x,y:J.y,hd:J.hd,seed:3,walk:J.walk,hitT:0,swing:0,lastWalk:J.lw};const o=J.to?{}:{idle:1};if(J.hop>0)o.lift=Math.sin((1-J.hop/.4)*Math.PI)*.35;out.push([u,o]);J.lw=u.lastWalk;
 if(seen('finale')){const g={k:'grandpa',d:{r:.3,spd:1},x:J.a[0]+(J.b[0]-J.a[0])*.5+.35,y:J.a[1]+(J.b[1]-J.a[1])*.5+.55,hd:-Math.PI*.25,seed:7,walk:0,hitT:0,swing:0};if(freeTile(S,g.x,g.y))out.push([g,{idle:1}]);}
 return out;}
function jScreen(){const x=X(),[wx,wy]=x.P(J.x,J.y,22);return[wx*x.cam.z+x.cam.ox,wy*x.cam.z+x.cam.oy];}
function tip(){const S=St(),x=X(),L=[];
 if(S.b.some(b=>x.DEF[b.t]&&x.DEF[b.t].prod&&b.lv>=1&&(b.st||0)>=60))L.push("Our mines and pumps are filling up. Tap them to collect!");
 if(!S.b.some(b=>b.busy))L.push("Our builders are free. How about an upgrade?");
 L.push("Wave "+(S.wave||1)+" is next. Tap Defend whenever you're ready.");
 L.push("Mix your towers: Cannons hit hard, Archer Towers reach far and can hit flyers.");
 L.push("Walls slow raiders down, so your towers get more shots.");
 L.push("Grandpa used to say: a warm Hearth makes a brave village.");
 if(!seen('reveal'))L.push("Raiding the clan camps earns stars and loot. And maybe clues about Grandpa...");else if(!seen('finale'))L.push("Grandpa is waiting at Dragonspire. Let's get strong enough to reach him!");else L.push({who:'grandpa',t:"Don't mind me, I'm just warming my toes by the Hearth."});
 const k=(tip.i=(tip.i||Math.floor(Math.random()*L.length))+1)%L.length;return L[k];}
function tap(sx,sy){const S=St();if(!S||!S.story||introOn||proOn||D.open||tutOn()||!X().use3D)return false;const [jx,jy]=jScreen(),r=Math.max(24,34*X().cam.z);if(Math.hypot(sx-jx,sy-jy)>r)return false;
 J.hop=.4;J.to=null;J.t=4;J.hd=-Math.PI*.25;X().select(null);say([tip()],{tip:1});return true;}

/* ---------- startup intro ---------- */
function today(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function embers(cv){const c=cv.getContext('2d'),P=[];let run=true;
 function loop(){if(!run)return;const w=cv.clientWidth,h=cv.clientHeight,k=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*k)){cv.width=Math.round(w*k);cv.height=Math.round(h*k);}c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);
  if(P.length<70&&Math.random()<.6)P.push({x:Math.random()*w,y:h+10,vx:(Math.random()-.5)*14,vy:-(25+Math.random()*55),r:1+Math.random()*2.6,l:1,f:.15+Math.random()*.3,s:Math.random()*6});
  c.globalCompositeOperation='lighter';for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=(p.vx+Math.sin(p.y*.02+p.s)*10)/60;p.y+=p.vy/60;p.l-=p.f/60;if(p.l<=0||p.y<-10){P.splice(i,1);continue;}
   const a=Math.min(1,p.l*1.4);const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*4);g.addColorStop(0,'rgba(255,220,140,'+a+')');g.addColorStop(.35,'rgba(255,140,40,'+a*.6+')');g.addColorStop(1,'rgba(255,80,20,0)');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,p.r*4,0,6.283);c.fill();}
  requestAnimationFrame(loop);}
 if(!RM())loop();return()=>{run=false;};}
async function runIntro(){const el=$('hgIntro');if(!el){introOn=false;hudIn(true);return;}
 const L=window.__hgLoad||{set(){}};let first=true;try{first=localStorage.getItem('hg-intro-day')!==today();localStorage.setItem('hg-intro-day',today());}catch(e){}
 const minT=RM()?700:first?3300:1500;let skip=false;el.addEventListener('pointerdown',()=>{skip=true;});const stop=embers($('hgEmb'));
 /* real loading: scripts (counted as they load) → font → first 3D frame (models + shaders) → story rigs + portrait */
 L.set(.6);await frameP();
 try{if(document.fonts&&document.fonts.load)await Promise.race([document.fonts.load("40px 'Lilita One'"),wait(1500)]);}catch(e){}
 L.set(.72);await frameP();
 try{X().render();}catch(e){}L.set(.86);await frameP();
 try{const x=X();x.rigOf('john');x.rigOf('grandpa');if(St().hero)x.rigOf(St().hero);}catch(e){}L.set(.93);await frameP();
 try{portrait('john');}catch(e){}L.set(1);
 while(!skip&&performance.now()<minT)await wait(50);
 if(RM()){swoop(true);el.classList.add('out');hudIn(true);await wait(450);}
 else{el.classList.add('fly');await wait(260);el.classList.add('clear');swoop(false);await wait(520);el.classList.add('out');setTimeout(()=>hudIn(false),650);await wait(450);}
 stop();el.remove();introOn=false;}
function swoop(instant){try{const x=X(),S=St(),th=S.b.find(b=>b.t==='townhall');if(!th)return;const near=S.b.filter(b=>Math.abs(b.x-th.x)<11&&Math.abs(b.y-th.y)<11),fr=x.camFrame(near,1.2);if(!fr)return;
 if(instant){x.cam.z=fr.z;x.cam.ox=fr.ox;x.cam.oy=fr.oy;return;}
 const cx=(x.W/2-fr.ox)/fr.z,cy=(x.H/2-fr.oy)/fr.z,z0=Math.max(.16,fr.z*.28);x.cam.z=z0;x.cam.ox=x.W/2-cx*z0;x.cam.oy=x.H/2-(cy-260)*z0;x.camTween(fr.z,fr.ox,fr.oy,1.6);}catch(e){}}
function hudIn(instant){const b=document.body;if(instant||RM()){b.classList.remove('hgHud');return;}
 const els=['#tlh','#crest','.hud.tr','#blh','#brh'].map(s=>document.querySelector(s)).filter(Boolean);els.forEach((e,i)=>e.style.transitionDelay=(i*110)+'ms');
 b.classList.add('hgHudIn');void b.offsetWidth;b.classList.remove('hgHud');setTimeout(()=>{b.classList.remove('hgHudIn');els.forEach(e=>e.style.transitionDelay='');},1300);}

/* ---------- prologue: illustrated story cards ---------- */
const SK='<defs><linearGradient id="hsN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1430"/><stop offset="1" stop-color="#3a2a52"/></linearGradient><linearGradient id="hsS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1f2a"/><stop offset="1" stop-color="#3a4050"/></linearGradient><linearGradient id="hsR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0a14"/><stop offset=".7" stop-color="#6a1a14"/><stop offset="1" stop-color="#c8461a"/></linearGradient><linearGradient id="hsD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4a8a"/><stop offset=".6" stop-color="#e08a5a"/><stop offset="1" stop-color="#ffd08a"/></linearGradient><radialGradient id="hsG"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset=".35" stop-color="#ffb02a" stop-opacity=".55"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient><radialGradient id="hsF" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#fff6c0"/><stop offset=".45" stop-color="#ffb02a"/><stop offset="1" stop-color="#e5492e"/></radialGradient></defs>';
const stars=n=>{let s='';for(let i=0;i<n;i++){const x=(i*97+13)%320,y=(i*53+7)%90,r=(i%3?.8:1.4);s+='<circle class="tw" style="animation-delay:'+(i%7)*.25+'s" cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#fff8d0"/>';}return s;};
const flame=(x,y,k,cls)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><circle r="34" cy="-14" fill="url(#hsG)" class="glow"/><path class="flk" d="M0-40C8-26 16-20 14-6C13 4 7 10 0 10C-8 10-14 4-14-6C-14-16-6-20-5-28C-2-22 0-20 1-20C0-26-2-32 0-40Z" fill="url(#hsF)" stroke="#7a2a0a" stroke-width="1.6"/></g>';
const lantern=(x,y,k,lit)=>'<g transform="translate('+x+' '+y+') scale('+(k||1)+')">'+(lit?'<circle r="16" fill="url(#hsG)" class="glow"/>':'')+'<path d="M-4-13h8M0-16v3" stroke="#c8962a" stroke-width="1.6"/><rect x="-5" y="-12" width="10" height="13" rx="2" fill="'+(lit?'#ffe7a0':'#8a7a5a')+'" stroke="#c8962a" stroke-width="1.6"/><path d="M0-9c2 2 2 5 0 7c-2-2-2-5 0-7z" fill="'+(lit?'#ff9a1a':'#5a4a3a')+'"/><rect x="-6" y="0" width="12" height="2.5" rx="1" fill="#c8962a"/></g>';
const john=(x,y,k,arm)=>'<g transform="translate('+x+' '+y+') scale('+(k||1)+')"><path d="M-9 0l2-22h14l2 22z" fill="#c8562a" stroke="#3a1a06" stroke-width="1.5"/><rect x="-8" y="0" width="6" height="12" fill="#5a6a8a"/><rect x="2" y="0" width="6" height="12" fill="#5a6a8a"/><rect x="-9" y="10" width="8" height="4" rx="2" fill="#5a3a22"/><rect x="1" y="10" width="8" height="4" rx="2" fill="#5a3a22"/><path d="M-9-21h18v4h-18z" fill="#2f8a8a"/><path d="M6-19l6 10-4 1z" fill="#2f8a8a"/><circle cy="-30" r="9" fill="#f2c29b" stroke="#3a1a06" stroke-width="1.5"/><path d="M-9-31c0-9 18-11 18-1c-3-4-7-4-9-3c-3-3-6-1-9 4z" fill="#6a3a1a"/><circle cx="3" cy="-30" r="1.3" fill="#2b2321"/><circle cx="-3" cy="-30" r="1.3" fill="#2b2321"/><path d="M-2-26q2 1.5 4 0" stroke="#a04a3a" stroke-width="1.2" fill="none"/>'+(arm?'<path d="M7-19L15-38" stroke="#c8562a" stroke-width="5" stroke-linecap="round"/>'+lantern(16,-38,1.1,1):'<path d="M7-19L12-6" stroke="#c8562a" stroke-width="5" stroke-linecap="round"/>'+lantern(13,2,1,1))+'</g>';
const gpa=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+(k||1)+')"><path d="M-11 12l3-32h16l3 32z" fill="#6a4a8a" stroke="#2a1a3a" stroke-width="1.5"/><path d="M-12-18c-2 14-2 24 0 30l-4 0c0-10 0-20 4-30z" fill="#3a5a8a"/><circle cy="-27" r="8.5" fill="#f2c29b" stroke="#3a1a06" stroke-width="1.5"/><path d="M-6-23c0 10 12 10 12 0c-2 3-10 3-12 0z" fill="#eceae4" stroke="#bbb" stroke-width=".8"/><path d="M-13-32h26M-7-32c0-9 14-9 14 0" fill="#5a3a22" stroke="#5a3a22" stroke-width="3"/><path d="M10-14L16 12" stroke="#7a4f2a" stroke-width="2.4"/>'+lantern(-14,-4,1,1)+'</g>';
const house=(x,y,k,lit)=>'<g transform="translate('+x+' '+y+') scale('+(k||1)+')"><rect x="-10" y="-12" width="20" height="12" fill="#5a3a2a"/><path d="M-13-12L0-24L13-12z" fill="#7a2a1a"/>'+(lit?'<rect x="-3" y="-9" width="6" height="5" fill="#ffd27a"/>':'<rect x="-3" y="-9" width="6" height="5" fill="#2a1a14"/>')+'</g>';
const raider=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+(k||1)+')" fill="#14080a"><path d="M-6 0l1-14h10l1 14z"/><circle cy="-18" r="5"/><path d="M-5-21l-5-6l3 7zM5-21l5-6l-3 7z"/><path d="M6-12L12-26" stroke="#14080a" stroke-width="2.4"/>'+flame(12,-28,.22)+'</g>';
const SCENES=[
 {t:'On a little island, an ancient flame called <b>the Hearth</b> kept the valley safe through every night. Its keeper was <b>Grandpa Thomas</b>.',
  s:'<rect width="320" height="180" fill="url(#hsN)"/>'+stars(28)+'<circle cx="262" cy="34" r="13" fill="#fff4c8"/><circle cx="268" cy="30" r="11" fill="#1a1a3a" opacity=".35"/><path d="M0 150Q80 110 160 122T320 140V180H0z" fill="#2a3a2a"/>'+house(52,140,1.2,1)+house(92,132,1,1)+house(236,136,1.1,1)+'<path d="M134 128h52v-10h-6v-8h-8v8h-8v-8h-8v8h-8v-8h-8v8h-6z" fill="#6a6a7a" stroke="#2a2a3a"/>'+flame(160,112,1.25)+gpa(204,138,1.1)},
 {t:'One stormy night, Grandpa took his lantern down the cliff path to look for a lost boat... and he never came home.',
  s:'<rect width="320" height="180" fill="url(#hsS)"/><rect class="flash" width="320" height="180" fill="#dfe8ff"/><path class="flash" d="M232 0l-14 40h10l-16 44l28-52h-11l13-32z" fill="#fff8c8"/><path d="M0 120Q60 100 120 112L180 180H0z" fill="#1e2420"/><path d="M180 180Q230 140 320 150V180z" fill="#141a24"/><path d="M0 160q40-6 80 0t80 0t80 0t80 0V180H0z" fill="#1a2a40" opacity=".8"/>'+'<g class="rain" stroke="#a8b8d8" stroke-width="1" opacity=".55">'+Array.from({length:40},(_,i)=>'<path d="M'+((i*37)%340-10)+' '+((i*23)%200-30)+'l-4 12"/>').join('')+'</g>'+gpa(128,112,.7)},
 {t:'In the morning, his grandson <b>John Thomas</b> found only Grandpa\'s lantern on the rocks. It was still warm.',
  s:'<rect width="320" height="180" fill="#5a6a7a"/><rect width="320" height="90" fill="#8a9aaa"/><path d="M0 120Q90 92 180 112T320 104V180H0z" fill="#4a4a46"/><path d="M40 150q30-16 70-8q20 10 0 20q-40 8-70-12z" fill="#6a6a64"/>'+lantern(92,140,2.4,1)+'<g fill="#3a3a36"><ellipse cx="150" cy="150" rx="4" ry="2"/><ellipse cx="166" cy="146" rx="4" ry="2"/><ellipse cx="182" cy="150" rx="4" ry="2"/></g>'+john(238,142,1.5,0)},
 {t:'Without its keeper, the Hearth faded to a single ember. The nights grew long and cold.',
  s:'<rect width="320" height="180" fill="#0e0c18"/>'+stars(14)+'<path d="M0 150Q80 120 160 128T320 146V180H0z" fill="#1c201c"/>'+house(56,144,1.2,0)+house(262,142,1.1,0)+'<path d="M128 134h64v-12h-8v-8h-8v8h-8v-8h-8v8h-8v-8h-8v8h-8z" fill="#3a3a44" stroke="#15151c"/>'+flame(160,128,.42)+john(202,148,1.2,0)},
 {t:'Then torches appeared on the horizon: the <b>Ember Clans</b> and their <b>Warlord</b>, come to steal the last of the flame.',
  s:'<rect width="320" height="180" fill="url(#hsR)"/><path d="M0 128Q80 112 160 120T320 116V180H0z" fill="#1a0a0a"/>'+[30,70,104,140,178,214,250,290].map((x,i)=>raider(x,126-(i%2)*4,.95+(i%3)*.12)).join('')+'<path d="M140 108h40l-6-30h-28z" fill="#14080a"/><path d="M146 78l14-14l14 14" fill="#14080a"/>'+flame(160,62,.35)},
 {t:'John raised Grandpa\'s lantern high. <q>I\'ll rebuild our village into a Castle around the Hearth, and keep it burning!</q> But no keeper can do it alone...',
  s:'<rect width="320" height="180" fill="url(#hsD)"/><circle cx="160" cy="150" r="80" fill="#ffe2a0" opacity=".35"/><path d="M0 150Q80 128 160 134T320 146V180H0z" fill="#3a5a2a"/><g stroke="#7a4f2a" stroke-width="3"><path d="M60 140V80M110 140V80M60 92h50M60 116h50M60 92l50 24"/></g><path d="M64 140h42v-20h-42z" fill="#a9a59b" stroke="#5a5048"/>'+flame(232,136,.6)+john(170,150,1.75,1)}];
function prologue(){const P=window.HGPrologue;if(!P||typeof P.play!=='function')return prologueCards();if(proOn)return Promise.resolve();proOn=true;/* prologue.js: animated cinematic */
 let p;try{p=Promise.resolve(P.play());}catch(e){console.error(e);p=Promise.resolve();}
 return p.catch(e=>console.error(e)).then(()=>{proOn=false;const S=St();if(S&&S.story){S.story.pro=1;X().save();}});}
function prologueCards(){return new Promise(res=>{proOn=true;let i=0,typ=null,full='',done=false;const el=document.createElement('div');el.id='hgPro';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Story prologue');
 el.innerHTML='<button class="ps" type="button">Skip story</button><div class="pi"></div><p class="pt" aria-live="polite"></p><div class="pd" aria-hidden="true">'+SCENES.map(()=>'<i></i>').join('')+'</div><div class="pn" aria-hidden="true">Tap to continue</div>';document.body.appendChild(el);void el.offsetWidth;el.classList.add('on');
 const pt=el.querySelector('.pt');
 function show(){const sc=SCENES[i];el.querySelector('.pi').innerHTML='<svg class="hgsvg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+SK+sc.s+'</svg>';el.querySelectorAll('.pd i').forEach((d,k)=>d.classList.toggle('on',k===i));
  full=sc.t;done=false;el.classList.remove('done');clearInterval(typ);pt.setAttribute('aria-label',full.replace(/<[^>]+>/g,''));
  if(RM()){pt.innerHTML=full;done=true;el.classList.add('done');return;}
  const plain=full.replace(/<[^>]+>/g,'');let n=0;pt.innerHTML='';typ=setInterval(()=>{n+=2;if(n>=plain.length){clearInterval(typ);typ=null;pt.innerHTML=full;done=true;el.classList.add('done');return;}pt.textContent=plain.slice(0,n);},32);}
 function end(){clearInterval(typ);el.classList.remove('on');el.remove();proOn=false;const S=St();if(S&&S.story){S.story.pro=1;X().save();}res();}
 el.addEventListener('pointerdown',e=>{e.preventDefault();if(e.target.closest('.ps')){end();return;}if(!done){clearInterval(typ);typ=null;pt.innerHTML=full;done=true;el.classList.add('done');return;}i++;if(i>=SCENES.length)end();else show();});
 show();});}
function heroPick(){return new Promise(res=>{const x=X();x.chooseHero(()=>res());const m=$('mt');if(m)m.textContent='Who will stand with John?';const p=$('mc').querySelector('.hpick');if(p)p.innerHTML='John Thomas can\'t guard the Hearth alone. Which hero will answer his call and swear to protect it with him? <b>This choice is for the whole game.</b>';});}

/* ---------- guided tutorial ---------- */
const tutOn=()=>{const S=St();return!!(S&&S.tut&&typeof S.tut==='object');};
document.body.insertAdjacentHTML('beforeend','<div id="hgTut" aria-hidden="true"><div class="tb"></div><div class="tb"></div><div class="tb"></div><div class="tb"></div><div class="tr"></div><svg class="th" viewBox="0 0 48 48"><path d="M18 4c3 0 4 2 4 4v13l2-1c2-1 4 0 4 2l1-1c2-1 4 0 4 2l1-1c2-1 4 0 4 3v9c0 6-4 11-10 11h-5c-4 0-7-2-9-5l-7-11c-1-2 0-4 2-4c1 0 2 0 3 1l3 3V8c0-2 1-4 3-4z" fill="#fff" stroke="#3a1a06" stroke-width="2.4" stroke-linejoin="round"/></svg><div class="tt"></div></div>');
const TT={busy:false};
const q=(s,r)=>(r||document).querySelector(s);
const shown=e=>!!(e&&e.getClientRects().length);
const mc=()=>$('mc'),mt=()=>modalOn()&&$('mt')?$('mt').textContent:'';
const infoOn=()=>$('info').style.display&&$('info').style.display!=='none';
const army=()=>Object.values(St().army||{}).reduce((a,b)=>a+(+b||0),0);
function wpt(tx,ty,z,r){const x=X(),[wx,wy]=x.P(tx,ty,z||0);return[wx*x.cam.z+x.cam.ox,wy*x.cam.z+x.cam.oy,r||Math.max(30,40*x.cam.z)];}
function bpt(b){const x=X(),s=x.DEF[b.t].s;return wpt(b.x+s/2,b.y+s/2,x.DEF[b.t].h*.35,Math.max(32,s*24*x.cam.z));}
function tileT(b,tip){const x=X();if(x.sel&&x.sel!==b)x.select(null);const p=bpt(b);if((p[0]<30||p[1]<70||p[0]>innerWidth-30||p[1]>innerHeight-110)&&!(tileT.t>performance.now())){tileT.t=performance.now()+1500;focusB(b,4);}return{pt:p,tip};}
function focusB(b,m){try{const x=X(),fr=x.camFrame([b],m||4);if(fr)x.camAt(fr,Math.max(.75,Math.min(1.05,fr.z*.85)),.7);}catch(e){}}
function topUp(r,n){const S=St();if(S[r]<n)S[r]=n;}
function once(t,k,lines){if(t.m[k])return false;t.m[k]=1;X().save();TT.busy=true;say(lines).then(()=>{TT.busy=false;});return true;}
const closeV=tip=>{const b=q('[data-x]',mc());return b&&shown(b)?{el:b,tip:tip||'Close this for now'}:{};};
function mine(){return St().b.filter(b=>b.t==='goldmine'&&b.lv>=1&&!b.broken&&!b.busy)[0];}
function deployPt(){const S=St();let x0=99,y0=99,x1=0,y1=0;for(const b of S.b){const s=X().DEF[b.t].s;x0=Math.min(x0,b.x);y0=Math.min(y0,b.y);x1=Math.max(x1,b.x+s);y1=Math.max(y1,b.y+s);}
 const cy=(y0+y1)/2,cx=(x0+x1)/2;return x0>3.5?wpt(x0-2.2,cy,0,40):y0>3.5?wpt(cx,y0-2.2,0,40):wpt(x1+2.2,cy,0,40);}
const STEPS=[
 {id:'hello',say:()=>["Hi! I'm John Thomas, keeper of the Hearth. Well... keeper in training.","<hero> and I will show you how the village works. First things first: gold!"],done:()=>true},
 {id:'collect',enter(t){const m=mine();if(m){m.st=Math.max(m.st||0,220);focusB(m,4);}},skip:()=>{const m=mine();return!m||X().cap()-St().gold<60;},
  say:["Our Gold Mine has been digging all night. Tap it to collect the gold!"],
  view(t){const m=mine();if(!m)return{};if(modalOn())return closeV();if((m.st||0)<1)m.st=220;return tileT(m,'Tap the Gold Mine');},
  done(t){const m=mine();return!m||(m.st||0)<15;}},
 {id:'cannon',enter(t){t.c0=X().count('cannon');topUp('gold',X().costOf('cannon',1)+50);},skip(){topUp('gold',X().costOf('cannon',1)+50);const w=X().canBuy('cannon');return!!w&&!/builder/i.test(w);},
  say:["Nice! Now let's build a second Cannon to protect the Hearth.","Open the Shop."],
  view(t){const x=X();if(x.mode==='place'){const gh=x.ghost;return gh&&gh.t==='cannon'?{el:$('pok'),tip:gh.ok?'Tap ✓ to build it here':'Drag it to an empty spot'}:{el:$('px'),tip:'Cancel this one'};}
   if(mt()==='Shop'){const tab=q('[data-tab="Defense"]',mc());if(tab&&!tab.classList.contains('on'))return{el:tab,tip:'Open the Defense tab'};const it=q('.item[data-t="cannon"]',mc());if(it&&!t.m.sc){t.m.sc=1;it.scrollIntoView({block:'nearest'});}return{el:it,tip:'Tap the Cannon'};}
   if(modalOn())return closeV();return{el:$('shopb'),tip:'Open the Shop'};},
  done(t){return X().count('cannon')>t.c0&&X().mode==='base';}},
 {id:'upgrade',enter(t){const S=St(),x=X();const c=S.b.filter(b=>b.t==='cannon'&&!b.busy).sort((a,b)=>a.lv-b.lv||b.id-a.id);let pick=null;for(const b of c){topUp('gold',x.costOf('cannon',b.lv+1)+50);if(!x.upWhy(b)){pick=b;break;}}t.bid=pick?pick.id:0;t.lv0=pick?pick.lv:0;if(pick&&x.sel!==pick)focusB(pick,4);},
  skip(){const S=St(),x=X();return!S.b.some(b=>b.t==='cannon'&&!b.busy&&b.lv<(x.DEF.cannon.max||99)&&(topUp('gold',x.costOf('cannon',b.lv+1)+50),!x.upWhy(b)));},
  say:["Built in a flash! The builders love an audience.","Now let's make it stronger. Tap your Cannon, then Upgrade."],
  view(t){const x=X(),b=St().b.find(q2=>q2.id===t.bid);if(!b)return{};topUp('gold',x.costOf('cannon',b.lv+1)+50);if(modalOn())return closeV();if(x.mode!=='base')return{};
   if(x.sel===b&&infoOn()){const u=q('[data-a="up"]',$('info'));return u?{el:u,tip:'Tap Upgrade'}:{};}return tileT(b,'Tap your Cannon');},
  done(t){const b=St().b.find(q2=>q2.id===t.bid);return!b||b.lv>t.lv0;}},
 {id:'train',enter(t){const S=St(),x=X();t.need=Math.min(army()+5,x.armyCap()||5);let bk=S.b.find(b=>b.t==='barracks');if(!bk){const s=x.DEF.barracks.s,sp=x.freeSpot(s)||[4,4];bk={id:S.nid++,t:'barracks',x:sp[0],y:sp[1],lv:1,pop:.6};S.b.push(bk);x.reindex();t.m.gift=1;x.save();}if(bk.lv<1)bk.lv=1;t.need=Math.min(army()+5,x.armyCap()||5);focusB(bk,4);},
  skip:()=>!(X().TROOPS.warrior),
  say:t=>[t.m.gift?"Next we need fighters for raids. The villagers just raised a Barracks for us!":"Next we need fighters for raids.","Tap the Barracks and train some Warriors."],
  view(t){const S=St(),x=X(),bk=S.b.find(b=>b.t==='barracks');topUp('mana',300);if(!bk)return{};
   if(mt()==='Train troops'){if(army()<t.need){const b=q('[data-tr="+warrior"]',mc());return{el:b,tip:'Train Warriors: '+army()+' / '+t.need};}return closeV('All set! Close this');}
   if(modalOn())return closeV();if(x.mode!=='base')return{};
   if(x.sel===bk&&infoOn()){const b=q('[data-a="train"]',$('info'));return b?{el:b,tip:'Tap Train troops'}:{};}return tileT(bk,'Tap the Barracks');},
  done(t){return army()>=t.need&&!modalOn();}},
 {id:'attack',enter(t){const S=St();t.w0=S.wins||0;t.a0=S.attacks||0;S.heroRest=0;},
  say:()=>["Our scouts found a Training Grounds camp nearby. Perfect for practice!","Tap Attack to raid it."],
  view(t){const R=hg().R,x=X(),S=St();
   if(R&&R.atk){if(R.over){const h=q('.btn[data-go="home"]',mc());return h&&shown(h)?{el:h,tip:'Back to the village'}:{free:1};}
    if(once(t,'r1',["This is their camp. Troops can't land in the red zone around their buildings.","Tap your Warriors below, then tap the grass outside the red area."]))return{};
    const k=Object.keys(R.left||{}).find(k2=>R.left[k2]>0);
    if(k&&!R.deployed){if(R.sel!==k)return{el:q('[data-u="'+k+'"]',$('dbar')),tip:'Tap your troops'};return{pt:deployPt(),free:1,tip:'Tap the grass to send them in'};}
    if(S.hero&&R.heroReady&&!R.heroUsed){if(once(t,'r2',["Great! Now send in <hero>. Tap the hero, then tap the grass."]))return{};if(R.sel!=='hero')return{el:q('[data-u="hero"]',$('dbar')),tip:'Tap '+hname()};return{pt:deployPt(),free:1,tip:'Tap the grass'};}
    if(k&&once(t,'r3',["Send in the rest too! Knock down their Castle for an extra star."]))return{};
    return{free:1};}
   if(R)return{free:1};
   if((S.attacks||0)>t.a0&&(S.wins||0)<=t.w0&&!modalOn()&&x.mode==='base'){t.a0=S.attacks;if(army()<3){t.g=STEPS.findIndex(s=>s.id==='train');t.said=-1;t.m={};X().save();say(["So close! Let's train a few more Warriors and try again."]);return{};}say(["So close! Let's try that again."]);return{};}
   const c1=q('[data-camp="1"]',mc());if(c1&&modalOn()){if(!t.m.sc){t.m.sc=1;c1.scrollIntoView({block:'nearest'});}return{el:c1,tip:'Pick level 1'};}
   const go=q('[data-go="attack"]',mc());if(go&&modalOn())return{el:go,tip:'Attack!'};
   if(modalOn())return closeV();return{el:$('atkb'),tip:'Tap Attack'};},
  done(t){const S=St();return(S.wins||0)>t.w0&&!hg().R&&X().mode==='base'&&!modalOn();}},
 {id:'defend',enter(t){const S=St();t.v0=S.wave||1;S.heroRest=0;topUp('mana',400);},
  say:["Victory! You're a natural, chief.","Uh-oh... look at the horizon. Torches! The raiders are coming for the Hearth.","Tap Defend when you're ready. I'll be right beside you."],
  view(t){const R=hg().R,S=St(),x=X();
   if(R&&!R.atk){if(R.over){const h=q('.btn[data-go="home"]',mc());return h&&shown(h)?{el:h,tip:'Back to the village',free:1}:{free:1};}
    const foe=(R.en||[]).find(e=>!e.dead&&e.t0!==-1);
    if(!t.m.zap){if(!foe)return{free:1};const [fx,fy]=wpt(foe.x,foe.y,16);if(fx<20||fy<60||fx>x.W-20||fy>x.H-120)return{free:1};
     if(once(t,'d1',["Here they come! Your Cannons and <hero> fight on their own.","But you can help too. Tap the Lightning spell, then tap the raiders!"]))return{};
     topUp('mana',400);if((R.scd||{}).lightning>0){t.m.zap=1;R.sel=null;x.save();return{free:1};}
     if(R.sel!=='lightning')return{el:q('[data-u="lightning"]',$('dbar')),tip:'Tap Lightning'};return{pt:[fx,fy,44],free:1,tip:'Tap the raiders!'};}
    const hero=(R.al||[]).find(a=>a.d&&a.d.hero&&!a.dead);
    if(!t.m.steer&&hero){if(once(t,'d2',["Zap! Great shot.","You can also move <hero>. With no spell picked, tap the map and they run there."]))return{};if(R.mark){t.m.steer=1;x.save();return{free:1};}if(R.sel)return{el:q('[data-u="'+R.sel+'"]',$('dbar')),tip:'Tap the spell again to put it away',free:1};const th=S.b.find(b=>b.t==='townhall');return{pt:th?wpt(th.x-1,th.y+2,0,40):null,free:1,tip:'Tap the map to move '+hname()};}
    return{free:1};}
   if(R)return{free:1};
   if((S.lossRun||0)>(t.l0||0)&&!modalOn()&&x.mode==='base'){t.l0=S.lossRun;say(["Don't give up! Let's try that again."]);return{};}
   const go=q('[data-go="raid"]',mc());if(go&&modalOn())return{el:go,tip:'Start the defense!'};
   if(modalOn())return closeV();return{el:$('fight'),tip:'Tap Defend'};},
  done(t){const S=St();return(S.wave||1)>t.v0&&!hg().R&&X().mode==='base'&&!modalOn();}},
 {id:'finish',say(){const x=X(),S=St(),th=S.b.find(b=>b.t==='townhall');x.gainR('gold',500);x.gainR('mana',500);x.hud(true);x.banner('The Hearth grows stronger!','Tutorial complete · +500 gold and mana');if(th){x.celebrate(th);setTimeout(()=>x.celebrate(th),450);}
   return["The Hearth grows stronger! Can you feel how warm it is?","That's everything I know. Build, upgrade, defend, and explore the clan camps, chief.","I'll be by the Castle. Tap me anytime for a tip!"];},done:()=>true}];
function tutStart(){const S=St();S.tut={g:0,m:{}};X().save();}
function tutEnd(skipped){const S=St();if(!S)return;delete S.tut;S.story.tut=1;S.story.nb=Math.min(S.story.nb||0,builtCount());for(const b of BEATS){if(b.id==='finale'||b.id==='reveal')continue;try{if(!seen(b.id)&&b.cond())mark(b.id);}catch(e){}}X().save();tutDraw(null);try{X().hud(true);X().ui();}catch(e){}setTimeout(()=>{try{X().achShow();}catch(e){}},900);}
function tutTick(){const sk=$('hgTsk');if(!tutOn()||introOn||proOn||!bootDone){sk.classList.remove('on');tutDraw(null);return;}
 sk.classList.add('on');const S=St(),t=S.tut;t.m=t.m||{};
 if(D.open||TT.busy){tutDraw(null);return;}
 for(const b of S.b)if(b.busy&&b.busy.end>Date.now())b.busy.end=Date.now();/* instant builds while learning */
 const st=STEPS[t.g];if(!st){tutEnd();return;}
 if(t.said!==t.g){if(st.skip&&st.skip(t)){t.g++;t.m={};X().save();return;}if(st.enter)st.enter(t);t.said=t.g;X().save();const L=typeof st.say==='function'?st.say(t):st.say;if(!hg().R&&X().mode==='base')X().select(null);TT.busy=true;tutDraw(null);say(L).then(()=>{TT.busy=false;});return;}
 if(st.done(t)){t.g++;t.m={};X().save();if(t.g>=STEPS.length)tutEnd();return;}
 tutDraw(st.view?st.view(t):null);}
function tutDraw(v){const el=$('hgTut');if(!v||(!v.el&&!v.pt&&!v.free)){el.classList.remove('on');return;}
 const W=innerWidth,H=innerHeight;let r=null,circ=false;
 if(v.el&&shown(v.el)){const b=v.el.getBoundingClientRect();r={x:b.left-6,y:b.top-6,w:b.width+12,h:b.height+12};}
 else if(v.pt){const [x,y,rad]=v.pt;r={x:x-rad,y:y-rad,w:rad*2,h:rad*2};circ=true;}
 if(!r&&!v.free){el.classList.remove('on');return;}
 el.classList.add('on');el.classList.toggle('free',!!v.free);const [t1,t2,t3,t4]=el.querySelectorAll('.tb'),ring=q('.tr',el),hand=q('.th',el),tt=q('.tt',el);
 if(!r){ring.style.display=hand.style.display='none';for(const b of [t1,t2,t3,t4])b.style.cssText='left:0;top:0;width:100%;height:100%';tt.textContent='';return;}
 const x0=Math.max(0,r.x),y0=Math.max(0,r.y),x1=Math.min(W,r.x+r.w),y1=Math.min(H,r.y+r.h);
 t1.style.cssText='left:0;top:0;width:100%;height:'+y0+'px';t2.style.cssText='left:0;top:'+y1+'px;width:100%;height:'+Math.max(0,H-y1)+'px';t3.style.cssText='left:0;top:'+y0+'px;width:'+x0+'px;height:'+Math.max(0,y1-y0)+'px';t4.style.cssText='left:'+x1+'px;top:'+y0+'px;width:'+Math.max(0,W-x1)+'px;height:'+Math.max(0,y1-y0)+'px';
 ring.style.display=hand.style.display='';ring.className='tr'+(circ?' c':'');ring.style.cssText='left:'+r.x+'px;top:'+r.y+'px;width:'+r.w+'px;height:'+r.h+'px';
 const cx=r.x+r.w/2,cy=r.y+r.h/2;hand.style.left=Math.min(W-50,cx+4)+'px';hand.style.top=(cy+Math.min(r.h/2-10,14))+'px';
 tt.textContent=v.tip||'';if(v.tip){const tw=tt.offsetWidth,th=tt.offsetHeight,above=cy>H*.55;let ty=above?r.y-th-14:r.y+r.h+52;ty=Math.max(8,Math.min(H-th-8,ty));tt.style.left=Math.max(8,Math.min(W-tw-8,cx-tw/2))+'px';tt.style.top=ty+'px';}}
$('hgTsk').addEventListener('click',e=>{e.stopPropagation();if(!tutOn())return;dClear();TT.busy=false;tutEnd(true);say(["No problem! I'll be by the Castle if you want a tip. Just tap me."]);});
(function loop(){try{tutTick();}catch(e){console.error(e);}requestAnimationFrame(loop);})();

/* ---------- boot flow ---------- */
async function boot(fresh,reset){const S=St();ensureStory(fresh);
 if(reset){const el=$('hgIntro');if(el)el.remove();introOn=false;hudIn(true);}else await runIntro();
 const s=St().story;
 if(fresh&&!tutOn()&&!s.tut){St().tut={g:0,m:{}};X().save();}
 if(!s.pro){await prologue();}
 if(!St().hero){await heroPick();await wait(300);if(tutOn())await say([hname()+" the "+X().HEROES[St().hero].title+"! Thank you for answering my call.",{who:'hero',t:"I swear to guard the Hearth with you, John."}]);}
 bootDone=true;
 if(!tutOn())setTimeout(()=>{if(!modalOn()&&!D.open)try{X().dailyCheck();}catch(e){}},500);}

/* ---------- Settings: Story section (replay prologue, journal, replay tutorial) ---------- */
function journal(){const S=St(),s=S.story||{log:[]};const PJ=window.HGPrologue&&HGPrologue.journal;let h='<div class="hgjr"><b>Prologue</b>'+(PJ?PJ().map(t=>'<p>'+esc(t)+'</p>').join(''):SCENES.map(c=>'<p>'+c.t.replace(/<[^>]+>/g,'')+'</p>').join(''))+'</div>';
 for(const id of s.log||[]){const b=BEATS.find(q2=>q2.id===id);if(!b)continue;h+='<div class="hgjr"><b>'+esc(b.title)+'</b>'+b.lines.map(l=>typeof l==='string'?'<p>'+esc(fill(l))+'</p>':'<p><i>'+esc(speaker(l.who).n)+':</i> '+esc(fill(l.t))+'</p>').join('')+'</div>';}
 const left=BEATS.filter(b=>!seen(b.id)&&!/^castle([7-9]|1\d)$/.test(b.id)).length;h+='<p class="hgjn">'+(left?left+' more chapter'+(left>1?'s':'')+' to discover.':'You have seen the whole story!')+'</p>';
 hg().openModal('Story journal',h);}
function addStorySec(){const mcE=mc();if(!mcE||q('[data-hgstory]',mcE))return;const secs=[...mcE.querySelectorAll('.set-sec')],vil=secs.find(s2=>/Village/.test((q('h4',s2)||{}).textContent||''));
 const d=document.createElement('div');d.className='set-sec';d.innerHTML='<h4>Story</h4><div class="set-row"><span><b>John Thomas and the Hearth</b><small>'+((St().story||{}).log||[]).length+' chapters seen</small></span></div><div class="hgsrow"><button class="btn y" data-hgstory="pro">Replay prologue</button><button class="btn b" data-hgstory="jr">Journal</button><button class="btn g" data-hgstory="tut">Replay tutorial</button></div>';
 if(vil)vil.parentNode.insertBefore(d,vil);else(q('.body',mcE)||mcE).appendChild(d);}
const so=window.openSettings;if(so)window.openSettings=function(...a){const r=so.apply(this,a);try{addStorySec();}catch(e){}return r;};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hgstory]');if(!b)return;const k=b.dataset.hgstory;
 if(k==='pro'){hg().closeModal();setTimeout(()=>prologue(),250);}
 else if(k==='jr')journal();
 else if(k==='tut'){if(hg().R){X().toast('Finish this fight first');return;}hg().closeModal();X().select(null);tutStart();}});

window.HGStory={_pc:PC,portrait:k=>{delete PC[k];return portrait(k);},dlgSync:i=>{D.sync=i;},dlgTap:()=>dTap(),boot,npcs,tap,say,busy:()=>introOn||proOn||D.open||tutOn(),get paused(){return D.open||proOn},beats:BEATS,prologue,journal,tutEnd,tutStart,steps:STEPS,ensureStory,get state(){return{introOn,proOn,dlg:D.open,tut:tutOn()&&St().tut}}};
})();
