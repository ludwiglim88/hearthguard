/* ==== Character voices for story dialogue (Web Speech API) ====
   Hooks story.js through window.HGDlgHook: line(a) is called as each dialogue line starts typing and returns the
   typewriter speed (ms per 2 chars); end() when the box closes or is cleared. Setting: S.prefs.voices (default on).
   Test API: window.HGVoices. */
(function(){
'use strict';
const SS=('speechSynthesis' in window)&&window.speechSynthesis&&typeof window.SpeechSynthesisUtterance==='function'?window.speechSynthesis:null;
const St=()=>window.__hg&&window.__hg.S;
const prefs=()=>{const S=St();return S?(S.prefs=S.prefs||{}):{};};
const enabled=()=>!!SS&&prefs().voices!==false;

/* ---------- voice profiles ---------- */
/* names: preferred voices in order (macOS/iOS, Windows/Edge, Chrome, Android). g: m/f fallback by name heuristics. */
const PROF={
 john:{pitch:1.05,rate:1,g:'m',names:['Reed','Junior','Aaron','Daniel','Alex','Tom','Oliver','Guy','Ryan','Google UK English Male','Microsoft Guy','Microsoft Ryan','Microsoft Mark','en-us-x-iom','en-gb-x-gbd','Male']},
 grandpa:{pitch:.7,rate:.82,g:'m',names:['Grandpa','Arthur','Gordon','Fred','Ralph','Daniel','Microsoft George','Microsoft David','Google UK English Male','en-gb-x-rjs','en-us-x-tpd','Male']},
 knight:{pitch:.6,rate:.9,g:'m',names:['Rocko','Gordon','Daniel','Arthur','Thomas','Microsoft Christopher','Microsoft David','Google UK English Male','en-gb-x-gbb','en-us-x-iol','Male']},
 ranger:{pitch:1.2,rate:1.05,g:'f',names:['Samantha','Ava','Allison','Tessa','Karen','Moira','Kate','Serena','Microsoft Aria','Microsoft Jenny','Microsoft Zira','Google US English','Google UK English Female','en-us-x-sfg','en-us-x-tpf','en-gb-x-gba','Female']},
 mage:{pitch:.8,rate:.88,g:'m',names:['Oliver','Arthur','Rishi','Lee','Malcolm','Daniel','Microsoft Guy','Microsoft George','Microsoft Mark','Google UK English Male','en-au-x-aud','en-us-x-iom','Male']},
 narrator:{pitch:.62,rate:.85,g:'m',names:['Arthur','Daniel','Gordon','Microsoft George','Microsoft David','Google UK English Male','en-gb-x-rjs','Male']}};
const FEM=/female|woman|samantha|karen|moira|tessa|fiona|victoria|allison|\bava\b|susan|zira|hazel|serena|\bkate\b|catherine|veena|nicky|joanna|salli|kimberly|\bivy\b|emma|\bamy\b|aria|jenny|libby|sonia|natasha|clara|michelle|martha|kathy|princess|vicki|shelley|sandy|\bflo\b|grandma|kendra|olivia|isabella|siri.*(voice ?[24])|x-(sfg|iob|iog|tpf|tpc|gba|gbc|gbg|afh)/i;
const MAL=/\bmale\b|\bman\b|daniel|\balex\b|\bfred\b|\btom\b|aaron|arthur|gordon|oliver|rishi|\blee\b|malcolm|david|\bmark\b|george|james|ryan|\bguy\b|brian|matthew|joey|justin|thomas|ralph|reed|rocko|eddy|grandpa|junior|christopher|eric|roger|steffan|x-(iol|iom|tpd|gbb|gbd|rjs|aud)/i;
const NOVEL=/bad news|bells|boing|bubbles|cellos|wobble|zarvox|whisper|trinoids|organ|jester|superstar|albert|bahh|good news|hysterical|deranged|^good|^bad/i;
let VS=[],pick={},vsKey='';
function loadVoices(){if(!SS)return;let all=[];try{all=SS.getVoices()||[];}catch(e){all=[];}
 const key=all.map(v=>v.name).join('|');if(key===vsKey)return;vsKey=key;pick={};
 const lang=(navigator.language||'en').slice(0,2).toLowerCase();
 VS=all.filter(v=>v&&v.name&&!NOVEL.test(v.name));
 const en=VS.filter(v=>/^en/i.test(v.lang||''));if(en.length)VS=en;else{const loc=VS.filter(v=>(v.lang||'').slice(0,2).toLowerCase()===lang);if(loc.length)VS=loc;}
 const used=new Set(),gender=v=>FEM.test(v.name)?'f':MAL.test(v.name)?'m':'';
 const local=v=>v.localService?1:0;
 for(const k of ['grandpa','ranger','john','knight','mage','narrator']){const p=PROF[k];let v=null;
  for(const n of p.names){const lo=n.toLowerCase();v=VS.find(x=>!used.has(x)&&x.name.toLowerCase().includes(lo)&&(!/^(male|female)$/i.test(n)||gender(x)===p.g));if(v)break;}
  if(!v)v=VS.filter(x=>!used.has(x)&&gender(x)===p.g).sort((a,b)=>local(b)-local(a))[0];
  if(!v)v=VS.filter(x=>!used.has(x)&&!gender(x)).sort((a,b)=>local(b)-local(a))[0];
  if(!v)v=VS.find(x=>gender(x)===p.g)||VS.find(x=>x.default)||VS[0]||null;/* all taken: share a voice, pitch/rate keep them apart */
  if(v&&k!=='narrator')used.add(v);pick[k]=v;}}
if(SS){loadVoices();try{SS.addEventListener?SS.addEventListener('voiceschanged',loadVoices):(SS.onvoiceschanged=loadVoices);}catch(e){}}

/* the prologue's narrator voice, if the prologue code exposes one */
function narrProf(){try{const H=window.HGStory||{};let n=H.narrVoice||H.narrator||H.narr||window.HGNarrator;if(typeof n==='function')n=n();
  if(n&&typeof n==='object'&&(n.pitch!=null||n.rate!=null||n.voice))return{pitch:n.pitch!=null?+n.pitch:PROF.narrator.pitch,rate:n.rate!=null?+n.rate:PROF.narrator.rate,voice:n.voice&&typeof n.voice==='object'?n.voice:null};}catch(e){}return null;}
function profile(k){loadVoices();const key=PROF[k]?k:'john';const p=PROF[key];
 if(key==='narrator'){const n=narrProf();if(n)return{k:key,voice:n.voice||pick.narrator||null,pitch:n.pitch,rate:n.rate};}
 return{k:key,voice:pick[key]||null,pitch:p.pitch,rate:p.rate};}

/* ---------- music duck ---------- */
let duckT=0;
function duck(on){clearTimeout(duckT);const A=window.HGAudio;if(!A||typeof A.duck!=='function')return;
 if(on){try{A.duck(.35);}catch(e){}}else duckT=setTimeout(()=>{try{if(!SS||!SS.speaking||!cur)A.duck(1);}catch(e){}},260);}

/* ---------- speaking ---------- */
let cur=null,pend=null,gest=!!(navigator.userActivation&&navigator.userActivation.hasBeenActive),seq=0,tutObj=null;
const tutSaid=new Set(),log=[];
function stop(){pend=null;if(!SS)return;const had=cur;cur=null;try{if(had||SS.speaking||SS.pending)SS.cancel();}catch(e){}duck(false);}
function speakNow(u){if(!SS||!u)return;cur=u;try{SS.speak(u);duck(true);}catch(e){cur=null;}}
function mk(text,p,id,showLen){const u=new SpeechSynthesisUtterance(text);if(p.voice){u.voice=p.voice;if(p.voice.lang)u.lang=p.voice.lang;}else u.lang='en-US';
 u.pitch=p.pitch;u.rate=p.rate;u.volume=1;
 const sync=i=>{if(cur!==u)return;try{window.HGStory&&HGStory.dlgSync&&HGStory.dlgSync(i);}catch(e){}};
 u.onboundary=e=>{if(e&&typeof e.charIndex==='number'){const w=e.charLength||((text.slice(e.charIndex).match(/^\S+/)||[''])[0].length);sync(e.charIndex+w);}};
 u.onend=()=>{if(cur!==u)return;sync(showLen);cur=null;duck(false);};
 u.onerror=()=>{if(cur!==u)return;sync(showLen);cur=null;duck(false);};
 log.push({id,text,voice:p.voice?p.voice.name:null,pitch:p.pitch,rate:p.rate,k:p.k});if(log.length>60)log.shift();return u;}
function line(a){stop();if(!a)return 34;
 if(!enabled())return 34;
 const text=String(a.text||'').trim();if(!text)return 34;
 const opt=a.opt||{};if(opt.silent)return 34;
 /* tutorial: each hint is spoken once per run (retries like "So close!" stay silent the second time) */
 if(a.tut){if(a.tut!==tutObj){if(a.tut.g===0)tutSaid.clear();tutObj=a.tut;}if(tutSaid.has(text))return 34;tutSaid.add(text);}
 const k=a.who==='narrator'?'narrator':a.k,p=profile(k);
 let say=text;if(opt.tip){const m=text.match(/^.*?[.!?](?=\s|$)/);if(m&&m[0].length<text.length&&text.length>70)say=m[0];}/* tap tips stay short */
 const u=mk(say,p,++seq,text.length);
 if(gest)speakNow(u);else pend=u;/* iOS: speech has to start inside a user gesture; queued until the first tap */
 /* typewriter pace ~ speech pace (≈14.5 chars/s at rate 1); boundaries pull it forward where supported */
 const cps=14.5*p.rate*(opt.tip?1.05:1);return Math.max(34,Math.min(170,Math.round(2000/cps*.92)));}
function end(){stop();}
window.HGDlgHook={line,end};
function onGesture(e){if(gest&&!pend)return;if(e&&e.isTrusted===false)return;gest=true;if(!SS)return;
 if(pend){const u=pend;pend=null;if(enabled()&&window.HGStory&&HGStory.state&&HGStory.state.dlg)speakNow(u);}
 else{try{const w=new SpeechSynthesisUtterance(' ');w.volume=0;SS.speak(w);}catch(e){}}/* iOS warm-up inside the first gesture */}
for(const ev of ['pointerdown','touchend','keydown','click'])document.addEventListener(ev,onGesture,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
addEventListener('pagehide',()=>stop());

/* ---------- Settings → Story: "Character voices" switch (next to the narration switch, if present) ---------- */
const ROW_ID='hgVoiceRow';
function rowHTML(){const on=enabled(),ok=!!SS;
 return'<div class="set-row" id="'+ROW_ID+'" style="margin-bottom:8px"><span><b>Character voices</b><small>'+(ok?'John, Grandpa and the heroes read their lines aloud':'Not available on this device')+'</small></span><button class="sw'+(on?' on':'')+'" data-hgvoice="1" role="switch" aria-checked="'+on+'" aria-label="Character voices"'+(ok?'':' disabled')+'></button></div>';}
function narrRow(sec){const b=sec.querySelector('[data-hgnarr],[data-narr],[aria-label*="arrat" i]');return b&&b.closest('.set-row')&&b.closest('.set-row').id!==ROW_ID?b.closest('.set-row'):null;}
function placeRow(){const mc=document.getElementById('mc');if(!mc)return;const sb=mc.querySelector('[data-hgstory]');const sec=sb&&sb.closest('.set-sec');if(!sec)return;
 let row=document.getElementById(ROW_ID);const nr=narrRow(sec);
 if(!row){const tmp=document.createElement('div');tmp.innerHTML=rowHTML();row=tmp.firstChild;}
 else if(!sec.contains(row))row.remove();
 if(nr){if(nr.nextElementSibling!==row)nr.after(row);}
 else if(!sec.contains(row)){const btns=sec.querySelector('.hgsrow');if(btns)sec.insertBefore(row,btns);else sec.appendChild(row);}}
const os0=window.openSettings;if(typeof os0==='function')window.openSettings=function(){const r=os0.apply(this,arguments);try{placeRow();}catch(e){}return r;};
{const mc=document.getElementById('mc');if(mc&&window.MutationObserver){let busy=false;new MutationObserver(()=>{if(busy)return;busy=true;try{placeRow();}catch(e){}busy=false;}).observe(mc,{childList:true,subtree:true});}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hgvoice]');if(!b||b.disabled)return;const p=prefs();p.voices=p.voices===false;const on=p.voices!==false;
 b.classList.toggle('on',on);b.setAttribute('aria-checked',on);if(!on)stop();try{window.__hg.story.save();}catch(e2){}});

/* ---------- test API ---------- */
window.HGVoices={PROF,profile,enabled,stop,log,set gest(v){gest=!!v;},refresh:()=>{vsKey='~';loadVoices();return Object.fromEntries(Object.entries(pick).map(([k,v])=>[k,v?v.name:null]));},
 get state(){return{supported:!!SS,gest,speaking:!!cur,pending:!!pend,voices:VS.length,picks:Object.fromEntries(Object.entries(pick).map(([k,v])=>[k,v?v.name:null]))};}};
})();
