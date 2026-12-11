/* ==== Animated story prologue: "Hearthguard: The Story of John Thomas" ====
   A ~55 s cinematic of layered SVG scenes (Ken Burns camera + parallax), canvas particles (embers, rain, snow, spray,
   light bloom), letterbox bars and subtitles synced to a deep narrator voice (Web Speech API).
   story.js calls window.HGPrologue.play() (returns a Promise) from its prologue(); it marks S.story.pro when done.
   Setting: S.prefs.narr (default on), switch [data-hgnarr] in Settings → Story. HGStory.narrVoice is read by voices.js. */
(function(){
'use strict';
const SS=('speechSynthesis' in window)&&window.speechSynthesis&&typeof window.SpeechSynthesisUtterance==='function'?window.speechSynthesis:null;
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const St=()=>window.__hg&&window.__hg.S;
const prefs=()=>{const S=St();return S?(S.prefs=S.prefs||{}):{};};
const narrOn=()=>prefs().narr!==false;
const A=()=>window.HGAudio||null;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,ease=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,eOut=k=>1-Math.pow(1-k,3);
const PITCH=.6,RATE=.86;

/* ======================= narrator voice ======================= */
const PREF=['Daniel','Aaron','Arthur','Fred','Rocko','Reed','Google UK English Male','Microsoft George','Microsoft Guy','Microsoft David','Microsoft Christopher','Microsoft Ryan','Microsoft Mark','Gordon','Oliver','Alex','Tom','en-gb-x-rjs','en-us-x-tpd','en-gb-x-gbd','en-us-x-iom'];
const MAL=/\bmale\b|daniel|aaron|arthur|\bfred\b|rocko|reed|gordon|oliver|\balex\b|\btom\b|rishi|\blee\b|malcolm|david|\bmark\b|george|james|ryan|\bguy\b|brian|matthew|justin|thomas|ralph|eddy|christopher|eric|roger|x-(iol|iom|tpd|gbb|gbd|rjs|aud)/i;
const FEM=/female|woman|samantha|karen|moira|tessa|fiona|victoria|allison|\bava\b|susan|zira|hazel|serena|\bkate\b|catherine|veena|joanna|salli|kimberly|emma|\bamy\b|aria|jenny|libby|sonia|natasha|martha|grandma|shelley|sandy|\bflo\b/i;
const NOVEL=/bad news|bells|boing|bubbles|cellos|wobble|zarvox|whisper|trinoids|organ|jester|superstar|albert|bahh|good news|hysterical|deranged|junior|grandpa/i;
let vKey='',vPick=null;
function voices(){try{return(SS&&SS.getVoices())||[];}catch(e){return[];}}
function pickVoice(){const all=voices(),key=all.map(v=>v.name).join('|');if(key===vKey)return vPick;vKey=key;vPick=null;
 const ok=all.filter(v=>v&&v.name&&!NOVEL.test(v.name)),en=ok.filter(v=>/^en/i.test(v.lang||'')),pool=en.length?en:ok;
 const nm=v=>v.name.toLowerCase(),loc=v=>v.localService?1:0;
 for(const n of PREF){const lo=n.toLowerCase(),c=pool.filter(v=>nm(v)===lo||nm(v).startsWith(lo+' ')||nm(v).startsWith(lo+'(')||(lo.length>5&&nm(v).includes(lo))).sort((a,b)=>(/en-gb/i.test(b.lang)-/en-gb/i.test(a.lang))||loc(b)-loc(a));if(c.length){vPick=c[0];return vPick;}}
 vPick=pool.filter(v=>MAL.test(v.name)&&!FEM.test(v.name)).sort((a,b)=>loc(b)-loc(a))[0]||pool.filter(v=>!FEM.test(v.name))[0]||pool[0]||all[0]||null;return vPick;}
if(SS){try{SS.addEventListener?SS.addEventListener('voiceschanged',()=>{vKey='~';}):0;}catch(e){}}

/* ======================= narration script ======================= */
/* t: spoken text ("..." = pause); s: subtitle (defaults to t with … ); one scene per group */
const LINES={
 hearth:[{t:'Long ago, on a lonely island... one flame kept the darkness away.'},{t:'They called it... the Hearth.'},{t:'And its keeper was Grandpa Thomas.'}],
 storm:[{t:'Then, one stormy night... a boat was lost on the rocks.'},{t:'Grandpa took his lantern, and went down the cliff path.'},{t:'He never came home.',hold:.8}],
 rocks:[{t:'At dawn, his grandson John found only the lantern.'},{t:'It was still warm.',hold:1.6}],
 ember:[{t:'Without its keeper, the Hearth faded... to a single ember.'},{t:'And the nights grew long... and cold.'}],
 torches:[{t:'Then, torches appeared on the horizon.'},{t:'The Ember Clans... and their Warlord. They want the last flame.'}],
 vow:[{t:'John lifted Grandpa\'s lantern high.'},{q:1,t:'"I will rebuild our village. And I will keep the Hearth burning."'},{t:'But no keeper... can stand alone.'}]};
const sub=t=>t.replace(/\.\.\./g,'…');
const journal=()=>Object.values(LINES).map(g=>g.map(l=>sub(l.t).replace(/…\s*/g,'… ')).join(' '));

/* ======================= art helpers (world 1600 x 1000, horizon ~600) ======================= */
let seed=1;const R=()=>((seed=seed*16807%2147483647)-1)/2147483646;const rs=s=>{seed=s;};
const f1=n=>Math.round(n*10)/10;
function stars(n,x0,x1,y0,y1,s,dim){rs(s);let o='';for(let i=0;i<n;i++){const x=f1(lerp(x0,x1,R())),y=f1(lerp(y0,y1,Math.pow(R(),1.4))),r=f1(.7+R()*R()*2.4),d=f1(R()*3),du=f1(1.2+R()*2.2);
  o+='<circle class="tw" style="animation-delay:-'+d+'s;animation-duration:'+du+'s" cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(R()<.2?'#ffe6c0':'#eef2ff')+'" opacity="'+f1((dim||1)*(.5+R()*.5))+'"/>';
  if(r>2.1)o+='<path class="tw" style="animation-delay:-'+d+'s;animation-duration:'+du+'s" d="M'+x+' '+f1(y-r*4)+'V'+f1(y+r*4)+'M'+f1(x-r*4)+' '+y+'H'+f1(x+r*4)+'" stroke="#eef2ff" stroke-width=".7" opacity=".6"/>';}return o;}
function cloud(x,y,w,h,fill,op,cls,dur,s){rs(s||((x*7+y)|0)+3);let o='<g class="'+(cls||'')+'" style="animation-duration:'+(dur||70)+'s" opacity="'+op+'" fill="'+fill+'">';const n=5+((w/120)|0);
 for(let i=0;i<n;i++){const k=i/(n-1),cx=f1(x-w/2+k*w),ry=f1(h*(.45+Math.sin(k*Math.PI)*.55)*(.7+R()*.4)),rx=f1(w/n*1.2+R()*w*.06);o+='<ellipse cx="'+cx+'" cy="'+f1(y-ry*.35)+'" rx="'+rx+'" ry="'+ry+'"/>';}
 return o+'<rect x="'+f1(x-w/2)+'" y="'+f1(y-h*.2)+'" width="'+w+'" height="'+f1(h*.3)+'" rx="'+f1(h*.15)+'"/></g>';}
function pine(x,y,h,c){const w=h*.42;return'<path d="M'+x+' '+f1(y-h)+'L'+f1(x+w*.55)+' '+f1(y-h*.55)+'H'+f1(x+w*.3)+'L'+f1(x+w)+' '+f1(y-h*.12)+'H'+f1(x+w*.12)+'V'+y+'H'+f1(x-w*.12)+'V'+f1(y-h*.12)+'H'+f1(x-w)+'L'+f1(x-w*.3)+' '+f1(y-h*.55)+'H'+f1(x-w*.55)+'Z" fill="'+c+'"/>';}
/* cottage: lit windows glow; pal: wall, roof, trim */
function house(x,y,k,lit,pal,cls){pal=pal||['#4a3226','#6e2a1c','#2a1a12'];const g='<g transform="translate('+x+' '+y+') scale('+k+')">';
 const win=(wx,wy)=>(lit?'<circle cx="'+(wx+7)+'" cy="'+(wy+8)+'" r="30" fill="url(#cGw)" opacity=".55" class="'+(cls||'')+'"/>':'')+'<rect x="'+wx+'" y="'+wy+'" width="14" height="16" rx="2" fill="'+(lit?'#ffcf6a':'#151826')+'" class="'+(lit?cls||'':'')+'"/><path d="M'+(wx+7)+' '+wy+'v16M'+wx+' '+(wy+8)+'h14" stroke="'+pal[2]+'" stroke-width="2"/>';
 return g+'<rect x="-46" y="-62" width="92" height="62" fill="'+pal[0]+'"/><path d="M-46-30h92M-46-62v62M46-62v62M0-62v62" stroke="'+pal[2]+'" stroke-width="3" opacity=".7"/><rect x="18" y="-98" width="12" height="30" fill="'+pal[2]+'"/>'+
  '<path d="M-58-58L0-104L58-58Z" fill="'+pal[1]+'"/><path d="M-58-58L0-104" stroke="#0004" stroke-width="5"/><rect x="-10" y="-34" width="20" height="34" rx="9" fill="'+pal[2]+'"/>'+win(-36,-52)+win(22,-52)+'</g>';}
function smoke(x,y,c){return'<g transform="translate('+x+' '+y+')" fill="'+(c||'#8890b0')+'">'+[0,1,2].map(i=>'<circle class="smk" style="animation-delay:-'+(i*2)+'s" r="'+(8+i*3)+'" opacity=".0"/>').join('')+'</g>';}
/* flame: layered, flickering; group origin at its base */
function flame(x,y,k,ref,o){o=o||{};return'<g transform="translate('+x+' '+y+') scale('+k+')"><g data-r="'+(ref||'')+'" class="flr">'+(o.noglow?'':'<circle r="190" cy="-70" fill="url(#cGw)" class="fgl" opacity=".9"/>')+
 '<path class="f1" d="M0 4C-54 4-70-36-56-80C-46-110-24-118-22-160C-8-136 4-126 8-104C14-128 26-146 20-190C52-156 72-110 64-62C60-20 44 4 0 4Z" fill="url(#cFo)"/>'+
 '<path class="f2" d="M0 2C-38 2-50-28-40-60C-32-82-16-92-12-122C-2-104 6-96 8-80C14-98 24-112 22-136C42-110 52-80 46-50C42-16 30 2 0 2Z" fill="url(#cFm)"/>'+
 '<path class="f3" d="M0 0C-24 0-32-20-26-42C-20-58-8-66-6-86C2-74 8-66 10-56C16-66 20-76 18-92C32-74 36-52 32-34C28-10 18 0 0 0Z" fill="url(#cFi)"/>'+
 '<ellipse class="f4" cx="2" cy="-18" rx="12" ry="20" fill="#fffbe6" opacity=".9"/></g></g>';}
/* stone hearth pedestal + iron brazier; the flame sits at (x, y-150*k) */
function hearth(x,y,k,ref,fk,cold){const st=cold?['#4a5068','#363b52','#262a3c']:['#7a6a62','#5e4f4a','#3e3230'];
 let o='<g transform="translate('+x+' '+y+') scale('+k+')"><ellipse cy="4" rx="130" ry="18" fill="#0006"/>'+
 '<path d="M-110 0L-92-70H92L110 0Z" fill="'+st[1]+'"/><path d="M-92-70H92L86-84H-86Z" fill="'+st[0]+'"/>';
 for(let r=0;r<2;r++)for(let i=0;i<5;i++){const bx=-100+i*40+(r?20:0)+r*2,by=-14-r*34;o+='<rect x="'+bx+'" y="'+(by-20)+'" width="'+(i===4&&r?28:36)+'" height="30" rx="4" fill="'+(((i+r)%2)?st[0]:st[1])+'" stroke="'+st[2]+'" stroke-width="3"/>';}
 const rim=cold?'#5a6480':'#c07040';
 o+='<path d="M-58-84L-42-130H42L58-84Z" fill="'+st[2]+'"/><path d="M-52-100H52M-47-116H47" stroke="'+st[1]+'" stroke-width="4"/>'+
 '<path d="M-86-160Q-80-186-58-190H58Q80-186 86-160Z" fill="#140e0c"/><ellipse cy="-162" rx="70" ry="12" fill="'+(cold?'#4a1c10':'#ff8a2a')+'" opacity=".9"/>'+
 flame(0,-160,fk==null?1:fk,ref)+
 '<path d="M-92-162H92Q88-136 62-128H-62Q-88-136-92-162Z" fill="#2a201c" stroke="'+rim+'" stroke-width="4"/><path d="M-86-152H86" stroke="'+(cold?'#7080a0':'#ffb066')+'" stroke-width="3" opacity=".55"/>'+
 '<path d="M-70-128L-66-84M70-128L66-84" stroke="#2a201c" stroke-width="10"/></g>';return o;}
/* lantern: origin at the top ring; ref'd group can swing */
function lantern(x,y,k,lit,ref,cls,glowR){const body=lit?'url(#cLg)':'#4a4438';return'<g transform="translate('+x+' '+y+') scale('+k+')"><g data-r="'+(ref||'')+'" class="'+(cls||'')+'">'+
 (lit?'<circle cy="44" r="'+(glowR||110)+'" fill="url(#cGw)" class="lgl" opacity=".85"/>':'')+
 '<circle cy="0" r="7" fill="none" stroke="#c8962a" stroke-width="3"/><path d="M-14 18L-8 8H8L14 18Z" fill="#8a5a22" stroke="#4a2a0a" stroke-width="2"/>'+
 '<rect x="-16" y="18" width="32" height="44" rx="5" fill="'+body+'" stroke="#4a2a0a" stroke-width="3"/>'+
 (lit?'<path class="lfl" d="M0 30C6 38 6 48 0 54C-6 48-6 38 0 30Z" fill="#ff9a1a"/><ellipse cx="0" cy="48" rx="3" ry="5" fill="#fff6c8"/>':'')+
 '<path d="M-8 18V62M8 18V62" stroke="#6a4a1a" stroke-width="2.4"/><rect x="-19" y="60" width="38" height="8" rx="3" fill="#8a5a22" stroke="#4a2a0a" stroke-width="2"/></g></g>';}
/* Grandpa Thomas, facing left; feet at (0,0), ~190 tall */
function grandpa(x,y,k,o){o=o||{};return'<g transform="translate('+x+' '+y+') scale('+k+')"><g data-r="'+(o.ref||'gp')+'">'+
 '<ellipse cy="2" rx="46" ry="8" fill="#0005"/>'+
 '<path d="M-6-140C-40-110-52-50-50 0H-26C-30-50-24-104 0-136Z" fill="#2c4a7e"/>'+
 '<path d="M-36 0C-32-60-26-112-18-140H22C28-112 34-60 40 0Z" fill="url(#cRb)"/>'+
 '<path d="M-36 0C-34-8 36-8 40 0" stroke="#d6a84a" stroke-width="4" fill="none"/>'+
 '<rect x="-24" y="-98" width="50" height="9" rx="3" fill="#6a4122"/><rect x="-4" y="-99" width="10" height="11" rx="2" fill="#e0b44a"/>'+
 '<path d="M30-122L40 2" stroke="#7a4f2a" stroke-width="8" stroke-linecap="round"/><circle cx="31" cy="-124" r="7" fill="#9a6a3a"/>'+
 '<path d="M14-134C24-128 30-122 30-112" stroke="#563a78" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="31" cy="-110" r="7" fill="#e8b48f"/>'+
 '<path d="M-10-134C-24-124-34-112-40-100" stroke="#563a78" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="-41" cy="-98" r="7" fill="#e8b48f"/>'+
 lantern(-41,-98,.62,o.lit!==false,'gpl','swing',o.glow||150)+
 '<circle cy="-158" r="19" fill="#e8b48f"/><circle cx="-17" cy="-156" r="6" fill="#d99a78"/>'+
 '<path d="M-16-152C-22-130-14-104-2-98C2-112 10-130 14-150C4-142-8-144-16-152Z" fill="#f1eee6"/><path d="M-18-150C-10-146-2-146 4-150" stroke="#f1eee6" stroke-width="6" stroke-linecap="round"/>'+
 '<path d="M-14-166h10" stroke="#f1eee6" stroke-width="4" stroke-linecap="round"/><circle cx="-9" cy="-160" r="2.2" fill="#2b2321"/>'+
 '<ellipse cy="-172" rx="40" ry="8" fill="#4a2e1a"/><path d="M-20-174C-20-196-10-206 4-206C16-206 22-196 22-174Z" fill="#5a3a22"/><path d="M-20-180H22" stroke="#2a1a0c" stroke-width="5"/>'+
 '</g></g>';}
/* John Thomas, facing right; feet at (0,0), ~180 tall; arm (data-r=arm) pivots at the shoulder */
function john(x,y,k,o){o=o||{};const fl=o.flip?' scale(-1 1)':'';return'<g transform="translate('+x+' '+y+') scale('+k+')'+fl+'"><g data-r="'+(o.ref||'jn')+'">'+
 '<ellipse cy="2" rx="40" ry="7" fill="#0005"/>'+
 '<path d="M-16-62L-18-6H-4L-2-62ZM2-62L4-6H18L16-62Z" fill="#3c5684"/><path d="M-22-8H-2V2H-24ZM2-8H22L26 2H2Z" fill="#4a2e1a"/>'+
 '<path d="M-12-122C-30-112-34-90-34-80" stroke="#b84a22" stroke-width="14" stroke-linecap="round" fill="none"/><circle cx="-34" cy="-76" r="7" fill="#f0c29b"/>'+
 '<path d="M-26-56C-26-90-22-120-14-128H16C22-120 28-90 26-56Z" fill="url(#cTu)"/>'+
 '<rect x="-26" y="-74" width="53" height="8" rx="3" fill="#5a3a22"/><rect x="-3" y="-76" width="11" height="12" rx="2" fill="#e0b44a"/>'+
 '<path d="M-16-132C-6-124 10-124 20-132L22-120C10-114-6-114-18-120Z" fill="#2f9a9a"/><path class="scf" d="M-14-124C-30-120-44-110-52-98L-42-94C-34-104-24-112-10-116Z" fill="#2a8888"/>'+
 '<circle cy="-150" r="21" fill="#f0c29b"/><circle cx="14" cy="-146" r="4" fill="#e8a888" opacity=".7"/>'+
 '<path d="M-20-152C-26-170-12-182 4-180C16-180 26-172 22-158C16-168 8-168 2-164C0-172-8-170-12-164C-14-160-18-156-20-152Z" fill="#6a3a1a"/>'+
 '<circle cx="10" cy="-152" r="2.6" fill="#2b2321"/><path d="M8-140q5 3 10 0" stroke="#a04a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>'+
 '<g data-r="arm" transform="translate(10 -122)"><path d="M0 0C8 14 12 30 12 44" stroke="#c8562a" stroke-width="14" stroke-linecap="round" fill="none"/><circle cx="12" cy="48" r="7" fill="#f0c29b"/>'+
 (o.lantern===false?'':'<g data-r="jl" transform="translate(12 48)">'+lantern(0,0,.62,o.lit!==false,'jlb',o.swing?'swing':'',o.glow||130)+'</g>')+'</g>'+
 '</g></g>';}
/* raider silhouette with a torch (torch flame from flame()) */
function raider(x,y,k,s){rs(s);const h=R()<.5;return'<g transform="translate('+x+' '+y+') scale('+k+')"><g class="mar" style="animation-delay:-'+f1(R())+'s"><g fill="#120408">'+
 '<path d="M-14 0L-10-50H12L16 0H6L2-24L-2 0Z"/><path d="M-14-48C-16-70-8-84 2-84C14-84 18-70 14-48Z"/><circle cy="-94" r="13"/>'+(h?'<path d="M-10-100L-24-120L-6-106ZM10-100L24-120L6-106Z"/>':'<path d="M-12-102L0-124L12-102Z"/>')+
 '<path d="M10-70L30-112" stroke="#120408" stroke-width="6" stroke-linecap="round"/><path d="M-12-70L-26-40" stroke="#120408" stroke-width="7" stroke-linecap="round"/>'+(R()<.4?'<path d="M-26-40L-30 6" stroke="#120408" stroke-width="3"/><path d="M-30-40L-6-50L-30-24Z"/>':'')+'</g>'+
 flame(31,-114,.17,'',{})+'</g></g>';}
function warlord(x,y,k){return'<g transform="translate('+x+' '+y+') scale('+k+')"><g fill="#0c0206">'+
 '<path d="M-60 0C-50-40-44-90-30-120H30C44-90 52-40 64 0Z"/><path d="M-30-120C-80-100-90-40-100 0H-60Z" opacity=".9"/><path d="M-40-118H40L50-140H-50Z"/><circle cy="-158" r="24"/>'+
 '<path d="M-18-170C-40-180-56-200-52-232C-42-206-30-194-12-186ZM18-170C40-180 56-200 52-232C42-206 30-194 12-186Z"/>'+
 '<path d="M40-130L74-40" stroke="#0c0206" stroke-width="10" stroke-linecap="round"/><path d="M66-64L96-100L86-44Z"/></g>'+
 '<path d="M-60 0C-50-40-44-90-30-120H30C44-90 52-40 64 0M-30-120C-80-100-90-40-100 0M-18-170C-40-180-56-200-52-232M18-170C40-180 56-200 52-232" stroke="#ff6a2a" stroke-width="2.5" fill="none" opacity=".55"/><circle cx="-8" cy="-158" r="3.4" fill="#ff5a1a"/><circle cx="8" cy="-158" r="3.4" fill="#ff5a1a"/></g>';}
/* rock + sea helpers */
function rock(x,y,w,h,c,hl,s){rs(s);const p=[];const n=7;for(let i=0;i<=n;i++){const k=i/n,a=Math.PI*(1-k);p.push(f1(x+Math.cos(a)*w/2*(1+(R()-.5)*.15))+' '+f1(y-Math.sin(a)*h*(.75+R()*.35)));}
 return'<path d="M'+p.join('L')+'Z" fill="'+c+'"/>'+(hl?'<path d="M'+p.slice(1,5).join('L')+'" stroke="'+hl+'" stroke-width="5" fill="none" opacity=".5" stroke-linecap="round"/>':'');}
function waves(y0,rows,c1,c2,cls){let o='';for(let r=0;r<rows;r++){const y=y0+r*r*7+r*14,a=5+r*3,l=60+r*26;let d='M-500 '+(y+40)+'V'+y;for(let x=-500;x<=2100;x+=l)d+='q'+f1(l/4)+' '+(-a)+' '+f1(l/2)+' 0t'+f1(l/2)+' 0';d+='V'+(y+40)+'Z';
  o+='<path class="'+(cls||'')+'" style="animation-delay:-'+r*.7+'s;animation-duration:'+(5+r)+'s" d="'+d+'" fill="'+(r%2?c1:c2)+'"/>';}return o;}

/* shared gradient defs (one hidden svg; url(#id) resolves across the document) */
const DEFS='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+
 '<radialGradient id="cGw"><stop offset="0" stop-color="#fff1c4" stop-opacity=".95"/><stop offset=".25" stop-color="#ffb84a" stop-opacity=".5"/><stop offset=".6" stop-color="#ff7a1a" stop-opacity=".14"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="cGc"><stop offset="0" stop-color="#e8f0ff" stop-opacity=".9"/><stop offset=".3" stop-color="#b8c8ff" stop-opacity=".3"/><stop offset="1" stop-color="#8090d0" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="cGs"><stop offset="0" stop-color="#fff6d8"/><stop offset=".2" stop-color="#ffd89a" stop-opacity=".8"/><stop offset=".5" stop-color="#ff9a5a" stop-opacity=".25"/><stop offset="1" stop-color="#ff7a4a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="cGf"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".55" stop-color="#f0f6ff" stop-opacity=".7"/><stop offset="1" stop-color="#dce8f8" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="cFo" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c8260c"/><stop offset=".5" stop-color="#f0501a"/><stop offset="1" stop-color="#ff7a2a" stop-opacity=".6"/></linearGradient>'+
 '<linearGradient id="cFm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6a10"/><stop offset="1" stop-color="#ffa82a"/></linearGradient>'+
 '<linearGradient id="cFi" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd23a"/><stop offset="1" stop-color="#fff0a0"/></linearGradient>'+
 '<linearGradient id="cLg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c0"/><stop offset="1" stop-color="#ffb040"/></linearGradient>'+
 '<linearGradient id="cRb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a3270"/><stop offset=".6" stop-color="#6a4a98"/><stop offset="1" stop-color="#8a64b8"/></linearGradient>'+
 '<linearGradient id="cTu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8401c"/><stop offset=".7" stop-color="#d0602c"/><stop offset="1" stop-color="#e87a3a"/></linearGradient>'+
 '<linearGradient id="kN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03050f"/><stop offset=".45" stop-color="#0d1238"/><stop offset=".78" stop-color="#2a2458"/><stop offset="1" stop-color="#5a3a5a"/></linearGradient>'+
 '<linearGradient id="kS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070c"/><stop offset=".6" stop-color="#1a222e"/><stop offset="1" stop-color="#2e3846"/></linearGradient>'+
 '<linearGradient id="kD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3a5c"/><stop offset=".45" stop-color="#7d8aa6"/><stop offset=".75" stop-color="#d8b4a0"/><stop offset="1" stop-color="#ffd2a0"/></linearGradient>'+
 '<linearGradient id="kC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#010208"/><stop offset=".6" stop-color="#0a1028"/><stop offset="1" stop-color="#1c2848"/></linearGradient>'+
 '<linearGradient id="kB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0208"/><stop offset=".45" stop-color="#3a0a14"/><stop offset=".75" stop-color="#a02a16"/><stop offset=".92" stop-color="#f06a24"/><stop offset="1" stop-color="#ffb04a"/></linearGradient>'+
 '<linearGradient id="kP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0e26"/><stop offset=".6" stop-color="#23305a"/><stop offset="1" stop-color="#4a4a78"/></linearGradient>'+
 '<linearGradient id="kG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a7a"/><stop offset=".45" stop-color="#b06a7a"/><stop offset=".75" stop-color="#ffa060"/><stop offset="1" stop-color="#ffe0a0"/></linearGradient>'+
 '<linearGradient id="sN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1e48"/><stop offset="1" stop-color="#070a1c"/></linearGradient>'+
 '<linearGradient id="sD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa6bc"/><stop offset="1" stop-color="#3a4a62"/></linearGradient>'+
 '<linearGradient id="sB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a3a"/><stop offset=".3" stop-color="#6a1a14"/><stop offset="1" stop-color="#1a0408"/></linearGradient>'+
 '<linearGradient id="sG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc890"/><stop offset=".4" stop-color="#7a6a90"/><stop offset="1" stop-color="#2a2a50"/></linearGradient>'+
 '</defs></svg>';

const BIG='x="-700" y="-800" width="3000" height="2600"';
const ground=(y,c,amp,s)=>{rs(s);let d='M-700 '+y;for(let x=-700;x<=2300;x+=200)d+='Q'+f1(x+100)+' '+f1(y-amp*(R()-.3))+' '+(x+200)+' '+f1(y+amp*(R()-.5)*.6);return'<path d="'+d+'V1800H-700Z" fill="'+c+'"/>';};
function village(pal,lit,cls){/* far village row on the island (p .7 layer) */
 let o='';const H=[[330,640,.9],[455,628,.75],[1180,636,.85],[1300,646,1],[1440,652,.8],[210,652,.8]];
 o+=ground(640,pal.hill,40,11);
 for(const [x,y,k] of [[120,650,150],[560,630,120],[620,640,150],[1080,640,140],[1530,650,170],[-80,660,180],[1700,650,160]])o+=pine(x,y,k,pal.tree);
 for(const [x,y,k] of H)o+=house(x,y,k,lit,pal.house,cls);
 if(lit)o+=smoke(354,540)+smoke(1324,540);return o;}

/* ======================= scenes ======================= */
/* layer: [depth p, svg inner]; lines: cam {x,y,w} (+ optional from, py = portrait y); tick(sc, st, li, lt) */
const PAL_W={hill:'#16221c',tree:'#0d1712',house:['#4a3226','#6e2a1c','#2a1a12']};
const PAL_C={hill:'#121a26',tree:'#0a101a',house:['#2a3040','#2c3048','#161a26']};
const SCENES=[
{id:'hearth',amb:'fire',trans:'fade',
 layers:[[.08,'<rect '+BIG+' fill="url(#kN)"/>'+stars(150,-600,2200,-700,520,5)+'<circle cx="1180" cy="150" r="230" fill="url(#cGc)" opacity=".5"/><circle cx="1180" cy="150" r="44" fill="#fbf4dc"/><circle cx="1166" cy="140" r="9" fill="#e4dcc0"/><circle cx="1194" cy="162" r="6" fill="#e4dcc0"/>'],
  [.2,cloud(300,200,700,70,'#262a5a',.55,'drift',90)+cloud(1500,300,800,60,'#2c2a5e',.5,'drift2',110)+cloud(900,40,900,60,'#1e2250',.6,'drift',130)],
  [.4,'<path d="M-700 600H2300V1400H-700Z" fill="url(#sN)"/><path d="M-700 604C-300 560 0 590 300 596S800 570 1000 600 1500 560 2300 600V610H-700Z" fill="#141638"/>'+[0,1,2,3,4,5,6].map(i=>'<rect class="shim" style="animation-delay:-'+i*.4+'s" x="'+(1140-i*6)+'" y="'+(612+i*14)+'" width="'+(80+i*14)+'" height="3" rx="1.5" fill="#dfe4ff" opacity=".35"/>').join('')],
  [.7,village(PAL_W,1,'wl')],
  [1,ground(700,'#1e2c22',30,21)+'<ellipse cx="800" cy="720" rx="620" ry="120" fill="url(#cGw)" opacity=".55" class="fgl"/>'+hearth(800,720,1,'hf',1.05)+grandpa(1040,760,1.1)],
  [1.35,'<path d="M-700 960C-300 900 200 930 500 950S1300 900 2300 940V1800H-700Z" fill="#0a120c"/>'+[[-120,930],[140,940],[1500,925],[1720,935]].map(([x,y])=>'<path d="M'+x+' '+y+'l14-70l10 66l16-90l8 94l18-60l6 62z" fill="#0a120c"/>').join('')+'<path d="M80 930V820M240 940V830M80 850H240M80 890H240" stroke="#0a120c" stroke-width="16"/>']],
 lines:[{from:{x:800,y:470,w:1650,py:560},cam:{x:800,y:520,w:1400,py:590}},{cam:{x:820,y:580,w:820,py:610}},{cam:{x:930,y:620,w:640,py:640,px:990}}],
 tick(sc,st,li,lt){sc.emit('ember',800,720-1.05*150-60,1,6);sc.glow(800,560,1,1.1);sc.glow(1000,690,1,.25);}},
{id:'storm',amb:'rain',trans:'fade',flashes:[2.2,6,10,13.8],
 layers:[[.08,'<rect '+BIG+' fill="url(#kS)"/><rect data-r="lit" '+BIG+' fill="#9fb0d8" opacity="0"/>'],
  [.18,cloud(200,120,1100,130,'#1c2430',.95,'drift3',40)+cloud(1300,60,1200,140,'#161c26',.95,'drift3',34)+'<path data-r="bolt" d="M1180-60L1150 120L1190 130L1130 330L1170 338L1110 560L1230 290L1190 282L1240 110L1200 104L1230-60Z" fill="#f4f6ff" opacity="0"/>'+cloud(600,260,1400,110,'#232c3a',.9,'drift3',28)],
  [.45,'<path d="M-700 610H2300V1400H-700Z" fill="#141c26"/>'+waves(612,6,'#18222e','#1e2a38','wv')+'<g transform="translate(1160 640)"><g class="boat"><path d="M-60-6H60L44 20H-44Z" fill="#2a1e18"/><path d="M0-6V-110" stroke="#2a1e18" stroke-width="5"/><path d="M4-104L50-20H4Z" fill="#59606a"/><circle cx="-30" cy="-16" r="26" fill="url(#cGw)" opacity=".5"/><circle cx="-30" cy="-16" r="3" fill="#ffd27a"/></g></g>'],
  [.8,'<path d="M-700 300H380C460 300 500 330 560 420C620 520 700 600 760 700L820 1400H-700Z" fill="#141a1a"/><path d="M380 300C460 300 500 330 560 420C620 520 700 600 760 700" stroke="#2a3636" stroke-width="8" fill="none"/>'+
   '<path d="M120 300L250 360L180 430L360 500L300 580L520 650L620 720" stroke="#262e2c" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'+pine(40,300,140,'#0c1212')+pine(-60,300,180,'#0c1212')+grandpa(0,0,1,{ref:'gw',glow:220})],
  [1.25,waves(860,3,'#0e161e','#121c26','wv2')+rock(120,960,520,180,'#080c10','#2a3440',7)+rock(1500,980,600,160,'#080c10','#2a3440',9)]],
 lines:[{from:{x:950,y:380,w:1700,py:480,px:800},cam:{x:900,y:460,w:1500,py:520,px:720}},{cam:{x:360,y:470,w:700,py:500}},{cam:{x:620,y:600,w:1200,py:620}}],
 tick(sc,st,li,lt){const P=[[120,300],[250,360],[180,430],[360,500],[300,580],[520,650]];const k=clamp(st/14,0,1)*(P.length-1),i=Math.min(P.length-2,k|0),f=k-i;const x=lerp(P[i][0],P[i+1][0],f),y=lerp(P[i][1],P[i+1][1],f);
  const g=sc.r('gw');if(g){g.setAttribute('transform','translate('+f1(x)+' '+f1(y)+') scale('+(P[i+1][0]<P[i][0]?-.5:.5)+' .5)');g.style.opacity=li>=2?clamp(1-lt/2.6,0,1):1;}
  sc.rain(1);const fl=sc.flash(),bo=sc.r('bolt'),li2=sc.r('lit');if(bo)bo.setAttribute('opacity',fl>.5?1:0);if(li2)li2.setAttribute('opacity',f1(fl*.55*10)/10);
  if(li<2||lt<2.6)sc.glow(x+(P[i+1][0]<P[i][0]?20:-20),y-40,.8,.4*(li>=2?clamp(1-lt/2.6,0,1):1));}},
{id:'rocks',amb:'surf',trans:'black',
 layers:[[.08,'<rect '+BIG+' fill="url(#kD)"/><circle cx="1250" cy="560" r="360" fill="url(#cGs)" opacity=".9"/><circle cx="1250" cy="580" r="54" fill="#fff0d0"/>'+cloud(400,300,900,40,'#e8c0b0',.5,'drift',160)+cloud(1300,420,700,30,'#c89aa0',.6,'drift2',140)+cloud(1100,200,800,50,'#8a90aa',.45,'drift',150)],
  [.35,'<path d="M-700 590H2300V1400H-700Z" fill="url(#sD)"/>'+[0,1,2,3,4,5].map(i=>'<rect class="shim" style="animation-delay:-'+i*.5+'s" x="'+(1200-i*14)+'" y="'+(598+i*12)+'" width="'+(100+i*28)+'" height="3" rx="1.5" fill="#fff4dc" opacity=".55"/>').join('')+waves(640,4,'#5a6a80','#64748a','wv')],
  [.7,rock(1330,720,380,190,'#2a2e36','#8a96aa',3)+rock(180,730,420,150,'#262a32','#8a96aa',5)+'<g data-r="foam" transform="translate(1260 660)" opacity="0">'+[[0,-40,110],[-90,-20,80],[90,-26,85],[-40,-110,80],[50,-130,70],[0,-190,60],[-110,-80,50],[120,-90,45],[-20,-240,40]].map(([x,y,r])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#cGf)"/>').join('')+'</g>'+waves(720,2,'#4a5a70','#56667c','wv2')],
  [1,'<path d="M-700 760C-200 720 300 740 700 750S1400 730 2300 770V1800H-700Z" fill="#3a3c40"/><path d="M-700 760C-200 720 300 740 700 750S1400 730 2300 770" stroke="#a8b0bc" stroke-width="5" fill="none" opacity=".5"/>'+
   '<ellipse cx="900" cy="800" rx="160" ry="16" fill="#8a96aa" opacity=".35"/><ellipse cx="420" cy="830" rx="120" ry="12" fill="#8a96aa" opacity=".3"/>'+
   [0,1,2,3].map(i=>'<ellipse cx="'+(640+i*44)+'" cy="'+(788+(i%2)*10)+'" rx="10" ry="4" fill="#26282c"/>').join('')+
   '<g transform="translate(830 772) rotate(78)">'+lantern(0,-36,1.25,1,'rl','',170)+'</g>'+[0,1,2].map(i=>'<path class="stm" style="animation-delay:-'+i*1.1+'s" d="M'+(820+i*16)+' 760c-10-20 10-30 0-50s10-30 0-50" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity="0"/>').join('')+
   john(480,800,1.25,{lantern:false})],
  [1.3,rock(-100,1040,700,200,'#16181c','#5a6070',13)+rock(1720,1040,700,220,'#16181c','#5a6070',17)+'<path d="M300 1000c20-60 0-90 30-130M340 1000c0-50 30-70 20-110" stroke="#1c3a2a" stroke-width="10" fill="none" class="sway"/>']],
 lines:[{from:{x:760,y:560,w:1500,py:640,px:700},cam:{x:740,y:620,w:1150,py:680,px:640}},{cam:{x:820,y:742,w:360,py:742}}],
 tick(sc,st,li,lt){const per=4.6,ph=(st+1.2)%per,n=Math.floor((st+1.2)/per),fo=sc.r('foam');
  if(fo){const k=ph<1.6?Math.sin(ph/1.6*Math.PI):0;fo.setAttribute('opacity',f1(k*10)/10);fo.setAttribute('transform','translate(1260 650) scale('+f1(.7+k*.4)+' '+f1(.15+k*.95)+')');}
  if(n!==sc._wn){sc._wn=n;if(st>.3){sc.sfx('wave',{vol:.8,pan:.4});sc.burst('spray',1260,560,.7,34);}}
  sc.glow(830,800,1,.5+.08*Math.sin(st*3));}},
{id:'ember',amb:'wind',trans:'match',
 layers:[[.08,'<rect '+BIG+' fill="url(#kC)"/>'+stars(70,-600,2200,-700,520,9,.6)+'<path d="M1210 130a40 40 0 1 0 30 60a34 34 0 1 1-30-60z" fill="#dfe6ff" opacity=".8"/>'],
  [.2,cloud(400,240,900,60,'#101830',.7,'drift',120)+cloud(1400,160,900,60,'#0e1428',.7,'drift2',140)],
  [.4,'<path d="M-700 600H2300V1400H-700Z" fill="#070a18"/><path d="M-700 604C-300 560 0 590 300 596S800 570 1000 600 1500 560 2300 600V610H-700Z" fill="#0a0e22"/>'],
  [.7,village(PAL_C,0)],
  [1,ground(700,'#141c26',30,21)+'<path d="M-700 712C-200 690 300 700 800 706S1600 690 2300 712" stroke="#6a7a9a" stroke-width="3" fill="none" opacity=".35"/><ellipse data-r="eg" cx="800" cy="720" rx="420" ry="90" fill="url(#cGw)" opacity=".35"/>'+hearth(800,720,1,'hf',.9,1)+john(1110,760,1.05,{flip:1,glow:70})],
  [1.35,'<path d="M-700 960C-300 900 200 930 500 950S1300 900 2300 940V1800H-700Z" fill="#05080e"/><path d="M80 930V820M240 940V830M80 850H240M80 890H240" stroke="#05080e" stroke-width="16"/>']],
 lines:[{from:{x:800,y:560,w:360,py:560},cam:{x:800,y:560,w:900,py:600}},{cam:{x:850,y:520,w:1500,py:600,px:880}}],
 tick(sc,st,li,lt){const k=li===0?lerp(.9,.16,eOut(clamp(lt/4.2,0,1))):.16,f=sc.r('hf');const fk=k*(1+.08*Math.sin(st*7)*Math.sin(st*2.3));
  if(f)f.setAttribute('transform','scale('+f1(fk*100)/100+')');const eg=sc.r('eg');if(eg)eg.setAttribute('opacity',f1(k*.4*100)/100);
  sc.emit('ember',800,560,1,k*5);sc.glow(800,555,1,.25+k*.9);sc.snow(1);}},
{id:'torches',amb:'blood',trans:'fade',
 layers:[[.08,'<rect '+BIG+' fill="url(#kB)"/><circle cx="800" cy="600" r="520" fill="url(#cGs)" opacity=".55"/>'+cloud(300,260,1000,50,'#3a0c14',.8,'drift',120)+cloud(1300,200,1000,50,'#2a0810',.8,'drift2',100)+cloud(800,420,1600,30,'#5a1a14',.6,'drift',140)],
  [.3,'<path d="M-700 560L-400 470L-200 520L0 440L250 520L420 480L640 540L900 470L1100 530L1300 460L1500 520L1800 470L2300 540V1400H-700Z" fill="#3a0c12"/>'],
  [.6,'<path d="M-700 560C-300 540 200 548 800 552S1800 540 2300 560V1400H-700Z" fill="#1c060a"/><path d="M1080 552C1120 520 1180 480 1260 470C1320 480 1360 520 1400 552Z" fill="#1c060a"/><g data-r="march">'+[...Array(16)].map((_,i)=>raider(-260+i*120+(i%3)*18,556-(i%2)*4,.62+(i%3)*.06,i+3)).join('')+'</g><g data-r="wl" opacity="0">'+warlord(1260,478,.85)+flame(1337,442,.36,'',{})+'</g>'],
  [1,'<path d="M-700 1000V760C-500 740-300 720-120 730L40 700L120 740H200V680H240V700H280V672H330V700H360V740C500 760 600 800 700 1000Z" fill="#0c0306"/>'+hearth(250,692,.35,'he',.18,1)+john(150,736,.55,{flip:0,lit:false,lantern:false,ref:'js'})],
  [1.35,'<path d="M-700 1000C-200 960 600 980 1200 990S2000 960 2300 980V1800H-700Z" fill="#070104"/>'+[[1300,990],[1500,985],[1700,990],[900,1000]].map(([x,y])=>'<path d="M'+x+' '+y+'l10-80l6 76l14-100l8 104l14-70l6 70z" fill="#070104"/>').join('')]],
 lines:[{from:{x:500,y:520,w:1300,py:600,px:260},cam:{x:860,y:540,w:1300,py:580,px:700}},{cam:{x:1180,y:450,w:720,py:440,px:1262,p:.6}}],
 tick(sc,st,li,lt){const m=sc.r('march');if(m)m.setAttribute('transform','translate('+f1(st*22)+' 0)');const w=sc.r('wl');if(w)w.setAttribute('opacity',li>=1?f1(clamp(lt/1.6,0,1)*100)/100:0);
  for(let i=0;i<16;i++)if(R()<.25)sc.emit('spark',-260+i*120+(i%3)*18+st*22+19,556-(i%2)*4-72,.6,1,1);
  sc.glow(250,640,1,.12);}},
{id:'vow',amb:'fire',trans:'black',
 layers:[[.08,'<rect '+BIG+' fill="url(#kP)"/><rect data-r="gold" '+BIG+' fill="url(#kG)" opacity="0"/>'+stars(60,-600,2200,-700,380,13,.6).replace(/<circle/g,'<circle data-st="1"')+'<g data-r="sun" transform="translate(0 120)"><circle cx="560" cy="600" r="420" fill="url(#cGs)" opacity=".8"/><circle cx="560" cy="612" r="60" fill="#fff0c8"/></g>'],
  [.25,cloud(300,280,900,50,'#3a3a6a',.6,'drift',120)+cloud(1300,200,900,50,'#3a3a6a',.6,'drift2',100)],
  [.45,'<path d="M-700 620L-300 540L0 600L300 520L600 600L1000 540L1300 610L1700 530L2300 610V1400H-700Z" fill="#2a2a4a" data-r="mtn"/><path d="M-700 640H2300V1400H-700Z" fill="#1c2240"/>'],
  [.72,village({hill:'#1a2230',tree:'#121a24',house:['#3a3040','#4a2a30','#1e1a26']},1,'wl')],
  [1,ground(730,'#1c2a24',26,31)+'<ellipse data-r="hg" cx="1140" cy="740" rx="560" ry="140" fill="url(#cGw)" opacity="0"/>'+hearth(1140,744,.9,'hf',1)+john(720,800,1.6,{glow:200})],
  [1.35,'<path d="M-700 980C-300 930 200 950 500 970S1300 930 2300 960V1800H-700Z" fill="#0c120e"/>'+[[-60,960],[1560,950]].map(([x,y])=>'<path d="M'+x+' '+y+'l14-70l10 66l16-90l8 94l18-60l6 62z" fill="#0c120e"/>').join('')]],
 lines:[{from:{x:760,y:620,w:560,py:640},cam:{x:740,y:600,w:640,py:620}},{cam:{x:930,y:580,w:1100,py:620},relight:1},{cam:{x:860,y:500,w:1700,py:560}}],
 tick(sc,st,li,lt){const arm=sc.r('arm'),jl=sc.r('jl');const up=li===0?eOut(clamp((lt-.4)/2.2,0,1)):1;const a=lerp(0,-128,up);
  if(arm)arm.setAttribute('transform','translate(10 -122) rotate('+f1(a)+')');if(jl)jl.setAttribute('transform','translate(12 48) rotate('+f1(-a)+')');
  const rl=li>=1?clamp((sc.lineT(1))/2.4,0,1):0,fk=lerp(.12,1.15,eOut(rl)),f=sc.r('hf');if(f)f.setAttribute('transform','scale('+f1(fk*(1+.04*Math.sin(st*6))*100)/100+')');
  if(li>=1&&!sc._lit){sc._lit=1;sc.sfx('fireball',{vol:.7});sc.sfx('whoosh');sc.bloom(1);sc.burst('ember',1140,744-135,1,60);}
  const g=sc.r('gold');if(g)g.setAttribute('opacity',f1(rl*.95*100)/100);const sn=sc.r('sun');if(sn)sn.setAttribute('transform','translate(0 '+f1(lerp(120,-30,clamp((sc.lineT(1)||0)/9,0,1)*(li>=1)))+')');
  const hg=sc.r('hg');if(hg)hg.setAttribute('opacity',f1(rl*.8*100)/100);sc.root.querySelectorAll('.wl').forEach(e=>e.style.opacity=rl);
  const hand=sc.handPos();if(hand)sc.glow(hand[0]+10,hand[1]+28,1,.3+.2*up);
  sc.glow(1140,600,1,.15+rl*1.6);sc.emit('ember',1140,744-135-40*fk,1,1+fk*7);}}
];
const ALL_LINES=[];SCENES.forEach((s,si)=>{s.lines.forEach((l,i)=>{Object.assign(l,LINES[s.id][i]);l.si=si;l.i=i;l.s=sub(l.t);ALL_LINES.push(l);});});
/* expected speaking time at rate .86, plus pauses for "..." */
const estDur=l=>{const w=l.t.split(/\s+/).length,p=(l.t.match(/\.\.\./g)||[]).length;return w/2.35+p*.5+.5;};

/* ======================= styles ======================= */
document.head.insertAdjacentHTML('beforeend',`<style>
#hgCin{position:fixed;inset:0;z-index:46;background:#000;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;cursor:pointer;-webkit-tap-highlight-color:transparent;color:#fff}
#hgCin .sc{position:absolute;inset:0;opacity:1}
#hgCin .ly{position:absolute;left:0;top:0;width:1600px;height:1000px;transform-origin:0 0}
#hgCin .ly svg{overflow:visible;display:block}
#hgCin canvas.pc{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#hgCin .vg{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 90% at 50% 50%,transparent 55%,rgba(0,0,0,.55))}
#hgCin .fx,#hgCin .bk{position:absolute;inset:0;pointer-events:none;opacity:0}#hgCin .fx{background:#eef3ff}#hgCin .bk{background:#000}
#hgCin .bar{position:absolute;left:0;right:0;background:#000;transition:transform 1.2s cubic-bezier(.3,.7,.2,1)}#hgCin .bt{top:0}#hgCin .bb{bottom:0}
#hgCin.pre .bt{transform:translateY(-100%)}#hgCin.pre .bb{transform:translateY(100%)}
#hgCin .sub{position:absolute;left:50%;transform:translateX(-50%);width:min(860px,calc(100% - 36px - var(--sa-l) - var(--sa-r)));margin:0;text-align:center;font:600 clamp(17px,1.6vw + 9px,27px)/1.38 Georgia,'Times New Roman',serif;color:#fff3dc;letter-spacing:.2px;text-shadow:0 2px 3px #000,0 0 18px #000c;transition:opacity .45s;opacity:0;pointer-events:none;text-wrap:balance}
#hgCin .sub.on{opacity:1}#hgCin .sub.q{color:#ffd77a;font-style:italic}
#hgCin .ctl{position:absolute;top:calc(var(--sa-t) + 8px);right:calc(var(--sa-r) + 10px);display:flex;gap:8px;z-index:3}
#hgCin .ctl button{font:800 14px Nunito,system-ui,sans-serif;color:#ffe9c4;background:#0008;border:2px solid #ffffff38;border-radius:999px;padding:0 16px;min-height:40px;min-width:40px;cursor:pointer;backdrop-filter:blur(4px)}
#hgCin .ctl .mu{padding:0;width:40px;display:grid;place-items:center}#hgCin .ctl .mu svg{width:20px;height:20px}
#hgCin .ttl{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;pointer-events:none;opacity:0;transition:opacity .6s;padding:0 20px}
#hgCin .ttl.on{opacity:1}#hgCin .ttl.end{justify-content:flex-start;padding-top:16vh}
#hgCin.pre{background:radial-gradient(75% 45% at 50% 100%,#4a1c06,#120602 60%,#000)}
#hgCin .ttl h1{margin:0;font:400 clamp(44px,8vw + 10px,104px)/1 'Lilita One',ui-rounded,system-ui,sans-serif;letter-spacing:2px;color:#ffd66a;background:linear-gradient(#fff4c8,#ffc04a 55%,#e8762a);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 4px 0 #5a2a0a) drop-shadow(0 0 26px #ff8a2a88)}
#hgCin .ttl p{margin:0;font:italic 600 clamp(17px,1.4vw + 10px,26px)/1.3 Georgia,serif;color:#ffe9c4;text-shadow:0 2px 6px #000}
#hgCin .ttl .tp{margin-top:26px;font:800 15px Nunito,system-ui,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#ffe9c4;font-style:normal;animation:cinTp 1.4s ease-in-out infinite alternate}
@keyframes cinTp{from{opacity:.35}to{opacity:1}}
#hgCin .tw{animation:cinTw 2s ease-in-out infinite alternate}@keyframes cinTw{to{opacity:.15}}
#hgCin .drift{animation:cinDr 90s ease-in-out infinite alternate}@keyframes cinDr{to{transform:translateX(160px)}}
#hgCin .drift2{animation:cinDr2 110s ease-in-out infinite alternate}@keyframes cinDr2{to{transform:translateX(-180px)}}
#hgCin .drift3{animation:cinDr3 30s linear infinite}@keyframes cinDr3{from{transform:translateX(-120px)}to{transform:translateX(220px)}}
#hgCin .shim{animation:cinSh 1.8s ease-in-out infinite alternate}@keyframes cinSh{to{opacity:.05;transform:translateX(14px)}}
#hgCin .flr .f1,#hgCin .flr .f2,#hgCin .flr .f3,#hgCin .flr .f4{transform-box:fill-box;transform-origin:50% 100%}
#hgCin .flr .f1{animation:cinF1 .62s ease-in-out infinite alternate}@keyframes cinF1{0%{transform:scale(1,1) skewX(0)}50%{transform:scale(1.05,.93) skewX(3deg)}100%{transform:scale(.95,1.08) skewX(-4deg)}}
#hgCin .flr .f2{animation:cinF2 .47s ease-in-out infinite alternate}@keyframes cinF2{0%{transform:scale(1,1) skewX(2deg)}100%{transform:scale(.92,1.12) skewX(-3deg)}}
#hgCin .flr .f3{animation:cinF3 .33s ease-in-out infinite alternate}@keyframes cinF3{to{transform:scale(1.08,.9) skewX(4deg)}}
#hgCin .flr .f4{animation:cinF3 .26s ease-in-out infinite alternate}
#hgCin .fgl,#hgCin .lgl{animation:cinGl 1.7s ease-in-out infinite alternate}@keyframes cinGl{to{opacity:.6}}
#hgCin .lfl{transform-box:fill-box;transform-origin:50% 100%;animation:cinF2 .4s ease-in-out infinite alternate}
#hgCin .swing{animation:cinSw 2.4s ease-in-out infinite alternate;transform-origin:0 0}@keyframes cinSw{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}
#hgCin .boat{animation:cinBt 3s ease-in-out infinite alternate;transform-origin:0 10px}@keyframes cinBt{from{transform:rotate(-9deg) translateY(-6px)}to{transform:rotate(11deg) translateY(10px)}}
#hgCin .wv{animation:cinWv 5s ease-in-out infinite alternate}@keyframes cinWv{to{transform:translate(-40px,8px)}}
#hgCin .wv2{animation:cinWv2 3.4s ease-in-out infinite alternate}@keyframes cinWv2{to{transform:translate(60px,-14px)}}
#hgCin .mar{animation:cinMr .5s ease-in-out infinite alternate}@keyframes cinMr{to{transform:translateY(-4px) rotate(1.5deg)}}
#hgCin .smk{animation:cinSm 6s linear infinite}@keyframes cinSm{0%{transform:translate(0,0) scale(.6);opacity:0}15%{opacity:.35}100%{transform:translate(40px,-140px) scale(2.4);opacity:0}}
#hgCin .stm{animation:cinSt 3.3s ease-out infinite}@keyframes cinSt{0%{transform:translateY(10px);opacity:0}30%{opacity:.4}100%{transform:translateY(-50px);opacity:0}}
#hgCin .scf{transform-box:fill-box;transform-origin:100% 0;animation:cinSc 1.1s ease-in-out infinite alternate}@keyframes cinSc{to{transform:rotate(-10deg) scaleX(1.08)}}
#hgCin .sway{transform-box:fill-box;transform-origin:50% 100%;animation:cinSy 2.6s ease-in-out infinite alternate}@keyframes cinSy{to{transform:skewX(8deg)}}
@media (prefers-reduced-motion:reduce){#hgCin *{animation:none!important}#hgCin .bar{transition:none}}
</style>`);

/* ======================= particles ======================= */
function sprite(stops,n){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);stops.forEach(([o,col])=>r.addColorStop(o,col));g.fillStyle=r;g.fillRect(0,0,n,n);return c;}
let SPR=null;const spr=()=>SPR||(SPR={
 ember:sprite([[0,'rgba(255,246,200,1)'],[.25,'rgba(255,170,60,.9)'],[.6,'rgba(255,90,20,.25)'],[1,'rgba(255,60,10,0)']],64),
 glow:sprite([[0,'rgba(255,236,170,.9)'],[.18,'rgba(255,180,80,.55)'],[.5,'rgba(255,110,30,.16)'],[1,'rgba(255,80,20,0)']],256),
 snow:sprite([[0,'rgba(240,246,255,1)'],[.5,'rgba(200,220,255,.5)'],[1,'rgba(200,220,255,0)']],32),
 spray:sprite([[0,'rgba(255,255,255,.95)'],[.5,'rgba(230,240,255,.5)'],[1,'rgba(220,235,255,0)']],32)});

/* ======================= player ======================= */
let cur=null;
function play(){if(cur)return cur.p;let res;const p=new Promise(r=>{res=r;});cur={p};run(res).catch(e=>{console.error(e);try{teardown();}catch(e2){}res();});return p;}
let teardown=()=>{};

async function run(done){
 const rm=RM();
 const el=document.createElement('div');el.id='hgCin';el.className='pre';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Story prologue');
 el.innerHTML=DEFS+'<div class="scs"></div><canvas class="pc" aria-hidden="true"></canvas><div class="vg"></div><div class="fx"></div><div class="bk"></div><div class="bar bt"></div><div class="bar bb"></div>'+
  '<p class="sub" aria-live="polite"></p><div class="ttl"><h1>Hearthguard</h1><p>The Story of John Thomas</p><p class="tp">Tap to begin</p></div>'+
  '<div class="ctl"><button class="mu" type="button" aria-label="Narration voice" aria-pressed="true"></button><button class="ps" type="button">Skip story</button></div>';
 document.body.appendChild(el);
 const $=s=>el.querySelector(s),scs=$('.scs'),cv=$('canvas.pc'),cx=cv.getContext('2d'),subEl=$('.sub'),fx=$('.fx'),bk=$('.bk'),ttl=$('.ttl'),mu=$('.mu');
 const muIcon=()=>{const on=narrOn()&&speechOK;mu.setAttribute('aria-pressed',on);mu.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#ffe9c4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#ffe9c4"/>'+(on?'<path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>':'<path d="M16 9l5 6M21 9l-5 6"/>')+'</svg>';mu.style.display=SS&&speechOK?'':'none';};
 let speechOK=!!SS;muIcon();
 const st={clock:0,li:-1,lt:0,lineStart:0,scene:null,old:null,trans:null,ended:false,paused:false,parts:[],speaking:false,waitT:0,hold:0,lineDur:0,tok:0,lineTimes:{}};
 window.HGPrologue.state=()=>({line:st.li,scene:st.scene&&st.scene.def.id,clock:+st.clock.toFixed(2),speech:speechOK&&narrOn(),voice:(pickVoice()||{}).name||null,ended:st.ended,paused:st.paused});

 /* ---------- layout: bars, picture box, subtitles ---------- */
 let L={};
 function layout(){const W=innerWidth,H=innerHeight;if(L.W===W&&L.H===H)return L;const port=W<H*.9;let bt,bb;
  if(port){bt=Math.round(H*.1);bb=Math.round(H*.17);}else{const b=clamp((H-W/2.2)/2,14,H*.12);bt=bb=Math.round(b);}
  L={W,H,port,bt,bb,pw:W,ph:H-bt-bb,cx:W/2,cy:bt+(H-bt-bb)/2};
  $('.bt').style.height=bt+'px';$('.bb').style.height=bb+'px';
  if(bb>=80){subEl.style.bottom='';subEl.style.top=(H-bb+8)+'px';subEl.style.maxHeight=(bb-16)+'px';}else{subEl.style.top='';subEl.style.bottom=Math.max(bb+10,14)+'px';subEl.style.maxHeight='';}
  const k=Math.min(2,devicePixelRatio||1);cv.width=Math.round(W*k);cv.height=Math.round(H*k);L.k=k;return L;}
 function fit(c){const l=layout();if(l.port){return{s:l.pw/(c.w*.52),x:c.px!=null?c.px:c.x,y:c.py!=null?c.py:c.y};}return{s:Math.min(l.pw/c.w,l.ph/(c.w*.5625)),x:c.x,y:c.y};}

 /* ---------- scene instance ---------- */
 function mount(si){const def=SCENES[si],root=document.createElement('div');root.className='sc';
  root.innerHTML=def.layers.map(([p,svg])=>'<div class="ly" data-p="'+p+'"><svg viewBox="0 0 1600 1000" width="1600" height="1000" aria-hidden="true">'+svg+'</svg></div>').join('');
  scs.appendChild(root);const lys=[...root.querySelectorAll('.ly')].map(d=>({d,p:+d.dataset.p}));const refs={};
  const sc={def,si,root,t:0,cam:null,base:null,from:null,to:null,camT0:0,camDur:1,M:[1,0,0],fired:{},
   r:k=>refs[k]!==undefined?refs[k]:(refs[k]=root.querySelector('[data-r="'+k+'"]')),
   lineT:i=>{const k=def.lines[i];const a=st.lineTimes[ALL_LINES.indexOf(k)];return a==null?0:st.clock-a;},
   ws(x,y,p){p=p==null?1:p;const c=sc.cam,b=sc.base,l=layout(),s=b.s*Math.pow(c.s/b.s,p),cxw=b.x+(c.x-b.x)*p,cyw=b.y+(c.y-b.y)*p;return[l.cx+(x-cxw)*s,l.cy+(y-cyw)*s,s];},
   emit(kind,x,y,p,rate,small){if(rm)return;let n=rate*dtNow;while(n>0){if(Math.random()<n)spawn(kind,sc,x,y,p,small);n--;}},
   burst(kind,x,y,p,n){if(rm)return;for(let i=0;i<n;i++)spawn(kind,sc,x,y,p,0,1);},
   glow(x,y,p,a){sc.glows.push([x,y,p,a]);},glows:[],rainK:0,snowK:0,
   rain(k){sc.rainK=k;},snow(k){sc.snowK=k;},
   flash(){if(rm)return 0;let v=0;for(const T of def.flashes||[]){const d=sc.t-T;if(d<0||d>.9)continue;v=Math.max(v,d<.06?1:d<.13?.25:d<.22?.85:.85*Math.max(0,1-(d-.22)/.6));}return v;},
   bloom(k){if(!rm)st.bloom=Math.max(st.bloom||0,k);},
   sfx(n,o){try{const a=A();if(a&&a.sfx)a.sfx(n,o||{});}catch(e){}},
   handPos(){const j=sc.r('jlb');if(!j||!j.getScreenCTM)return null;try{const m=j.getScreenCTM(),r=el.getBoundingClientRect();const x=m.e-r.left,y=m.f-r.top;const s=sc.ws(0,0,1)[2];return[sc.inv(x,y)[0],sc.inv(x,y)[1]];}catch(e){return null;}},
   inv(sx,sy){const c=sc.cam,l=layout();return[c.x+(sx-l.cx)/c.s,c.y+(sy-l.cy)/c.s];}};
  sc.lys=lys;const c0=def.lines[0].from||def.lines[0].cam;const f=fit(c0);sc.cam={...f};sc.base={...f};sc.from={...f};sc.to={...f};return sc;}
 function target(sc,c){const f=fit(c);if(!c.p||c.p===1)return f;const b=sc.base;return{x:b.x+(f.x-b.x)/c.p,y:b.y+(f.y-b.y)/c.p,s:b.s*Math.pow(f.s/b.s,1/c.p)};}
 function camTo(sc,c,dur){sc.from={...sc.cam};sc.to=target(sc,c);sc.toDef=c;sc.camT0=sc.t;sc.camDur=Math.max(.8,dur);}
 function place(sc){const l=layout();if(sc.toDef&&sc._lw!==l.W+'x'+l.H){sc._lw=l.W+'x'+l.H;const b0=sc.def.lines[0].from||sc.def.lines[0].cam;sc.base=fit(b0);sc.to=target(sc,sc.toDef);}
  let k=clamp((sc.t-sc.camT0)/sc.camDur,0,1);if(rm)k=1;const e=ease(k);
  const c=sc.cam;c.x=lerp(sc.from.x,sc.to.x,e);c.y=lerp(sc.from.y,sc.to.y,e);c.s=Math.exp(lerp(Math.log(sc.from.s),Math.log(sc.to.s),e));
  if(!rm){const over=Math.max(0,sc.t-sc.camT0-sc.camDur);c.s*=1+over*.006;c.x+=Math.sin(sc.t*.31)*3;c.y+=Math.sin(sc.t*.23+1)*2;}/* slow drift after the move */
  const b=sc.base;for(const {d,p} of sc.lys){const s=b.s*Math.pow(c.s/b.s,p),x=b.x+(c.x-b.x)*p,y=b.y+(c.y-b.y)*p;d.style.transform='matrix('+s.toFixed(5)+',0,0,'+s.toFixed(5)+','+(l.cx-x*s).toFixed(2)+','+(l.cy-y*s).toFixed(2)+')';}}

 /* ---------- particles ---------- */
 const PS=st.parts,TS={ws:(x,y)=>[x,y,1],root:null};
 function spawn(kind,sc,x,y,p,small,burst){if(PS.length>420)return;const [sx,sy,s]=sc.ws(x,y,p);const u=Math.max(.35,s);
  if(kind==='ember'||kind==='spark'){const sp=burst?1:0;PS.push({k:'ember',sc,x:sx+(Math.random()-.5)*(small?8:80)*u,y:sy+(Math.random()-.5)*14*u,vx:(Math.random()-.5)*(sp?260:30)*u,vy:-(sp?120+Math.random()*320:50+Math.random()*90)*u,r:(small?1.4:1.2+Math.random()*2.2)*u,l:1,f:sp?.5+Math.random()*.4:.28+Math.random()*.35,w:Math.random()*6,g:sp?60*u:0});}
  else if(kind==='spray'){PS.push({k:'spray',sc,x:sx+(Math.random()-.5)*200*u,y:sy+(Math.random()-.3)*40*u,vx:(Math.random()-.5)*300*u,vy:-(160+Math.random()*420)*u,r:(3+Math.random()*7)*u,l:1,f:.8+Math.random()*.6,w:0,g:520*u});}}
 const rainP=[],snowP=[];
 function drawParts(dt,sc){const l=layout(),k=l.k;cx.setTransform(k,0,0,k,0,0);cx.clearRect(0,0,l.W,l.H);const S=spr();
  const opa=s=>!s||!s.root?1:s.root.style.opacity===''?1:+s.root.style.opacity;
  const alpha=x=>{const s=x.sc;if(!s||!s.root)return 1;let a=opa(s);if(s===st.old&&st.scene)a*=1-opa(st.scene);return a;};
  cx.globalCompositeOperation='lighter';
  /* light bloom from glows of visible scenes */
  for(const s of [st.old,st.scene])if(s){const a0=alpha({sc:s});for(const [x,y,p,a] of s.glows){const [gx,gy,gs]=s.ws(x,y,p);const R2=Math.max(60,520*gs)*(1+.04*Math.sin(st.clock*5+x));cx.globalAlpha=clamp(a*a0,0,1)*(.85+.15*Math.sin(st.clock*9+y));cx.drawImage(S.glow,gx-R2,gy-R2,R2*2,R2*2);}s.glows=[];}
  for(let i=PS.length-1;i>=0;i--){const q=PS[i];q.vy+=q.g*dt;q.x+=(q.vx+Math.sin(st.clock*2+q.w)*18)*dt;q.y+=q.vy*dt;q.vx*=.99;q.l-=q.f*dt;if(q.l<=0||q.y<-40||q.y>l.H+40){PS.splice(i,1);continue;}
   const a=Math.min(1,q.l*1.6)*alpha(q);if(a<=0)continue;cx.globalAlpha=a;const im=q.k==='spray'?S.spray:S.ember,r=q.r*4;
   if(q.k==='spray'){cx.globalCompositeOperation='source-over';cx.drawImage(im,q.x-r/2,q.y-r/2,r,r);cx.globalCompositeOperation='lighter';}else cx.drawImage(im,q.x-r,q.y-r,r*2,r*2);}
  cx.globalCompositeOperation='source-over';
  const rk=Math.max(st.scene?st.scene.rainK*alpha({sc:st.scene}):0,st.old?st.old.rainK*alpha({sc:st.old}):0);
  if(rk>0&&!rm){while(rainP.length<260)rainP.push({x:Math.random()*l.W*1.3,y:Math.random()*l.H,v:900+Math.random()*700,z:.4+Math.random()*.8});
   cx.strokeStyle='rgba(190,206,235,1)';cx.lineCap='round';for(const q of rainP){q.y+=q.v*q.z*dt;q.x-=q.v*.28*q.z*dt;if(q.y>l.H+20){q.y=-30;q.x=Math.random()*l.W*1.3;}if(q.x<-30)q.x+=l.W*1.3;
    cx.globalAlpha=rk*.22*q.z;cx.lineWidth=q.z*1.4;cx.beginPath();cx.moveTo(q.x,q.y);cx.lineTo(q.x+.28*26*q.z,q.y-26*q.z);cx.stroke();}}
  const sk=Math.max(st.scene?st.scene.snowK*alpha({sc:st.scene}):0,st.old?st.old.snowK*alpha({sc:st.old}):0);
  if(sk>0&&!rm){while(snowP.length<90)snowP.push({x:Math.random()*l.W,y:Math.random()*l.H,v:14+Math.random()*30,z:.4+Math.random(),w:Math.random()*6});
   for(const q of snowP){q.y+=q.v*q.z*dt;q.x+=Math.sin(st.clock*.8+q.w)*12*dt;if(q.y>l.H+10){q.y=-10;q.x=Math.random()*l.W;}cx.globalAlpha=sk*.55*q.z;const r=2.2*q.z+1;cx.drawImage(S.snow,q.x-r*2,q.y-r*2,r*4,r*4);}}
  /* relight bloom: warm full-screen wash */
  if(st.bloom>0){cx.globalCompositeOperation='lighter';cx.globalAlpha=Math.min(1,st.bloom)*.55;const R2=Math.max(l.W,l.H)*1.1;const [hx,hy]=st.scene?st.scene.ws(1140,620,1):[l.W/2,l.H/2];cx.drawImage(S.glow,hx-R2,hy-R2,R2*2,R2*2);st.bloom=Math.max(0,st.bloom-dt*.45);cx.globalCompositeOperation='source-over';}
  cx.globalAlpha=1;}

 /* ---------- speech ---------- */
 let duckT=0;
 function duck(on){clearTimeout(duckT);const a=A();if(!a||!a.duck)return;if(on)a.duck(.3);else duckT=setTimeout(()=>{try{a.duck(1);}catch(e){}},400);}
 function stopSpeech(){st.tok++;st.speaking=false;if(SS){try{SS.cancel();}catch(e){}}duck(false);}
 function speakLine(l){const tok=++st.tok;if(!SS||!speechOK||!narrOn())return false;
  try{const u=new SpeechSynthesisUtterance(l.t.replace(/"/g,''));const v=pickVoice();if(v){u.voice=v;if(v.lang)u.lang=v.lang;}else u.lang='en-GB';u.pitch=PITCH;u.rate=RATE;u.volume=1;
   u.onend=u.onerror=()=>{if(tok!==st.tok)return;st.speaking=false;duck(false);st.waitT=st.clock+.45+(l.hold||0);};
   SS.speak(u);st.speaking=true;duck(true);return true;}catch(e){return false;}}

 /* ---------- line / scene control ---------- */
 function setSub(l){subEl.classList.remove('on');setTimeout(()=>{if(st.li!==ALL_LINES.indexOf(l))return;subEl.textContent=l.s;subEl.classList.toggle('q',!!l.q);subEl.classList.add('on');},rm?0:160);}
 function startLine(i){if(st.ended)return;stopSpeech();st.li=i;const l=ALL_LINES[i];if(!l){finish();return;}
  const delay=goScene(l.si);st.lineStart=st.clock+delay;st.lineTimes[i]=st.lineStart;st.lineDur=estDur(l);st.waitT=0;st.started=false;st.pendLine=l;
  const sc=st.scene;camTo(sc,l.cam,st.lineDur+(l.i===sc.def.lines.length-1?1.2:.6));sc.camT0=Math.max(sc.t,sc.t+delay*.5);}
 function beginLine(){const l=st.pendLine;if(!l)return;st.pendLine=null;st.started=true;setSub(l);const sp=speakLine(l);
  /* no speech: timed advance; with speech: onend advances, this is the safety net */
  st.endBy=st.clock+(sp?st.lineDur*1.9+2.5:st.lineDur+.35+(l.hold||0));}
 function goScene(si){if(st.scene&&st.scene.si===si)return 0;const prev=st.scene,sc=mount(si),def=sc.def;
  A()&&(A().scene={music:'lantern',amb:def.amb});
  if(!prev){st.scene=sc;sc.root.style.opacity=0;st.trans={k:'in',t0:st.clock,d:rm?1:1.6};return rm?.6:.9;}
  if(st.old)st.old.root.remove();st.old=prev;st.scene=sc;let k=rm?'fade':def.trans,d={fade:1.6,black:1.8,match:.5}[k]||1.4;
  if(k==='match'){/* hard cut on the matching glow: a warm pulse hides the seam */sc.root.style.opacity=1;prev.root.remove();st.old=null;st.bloom=Math.max(st.bloom||0,.5);st.trans={k:'match',t0:st.clock,d};return .3;}
  if(k==='black'&&prev.def.flashes){st.trans={k:'flash',t0:st.clock,d:2};sc.root.style.opacity=0;return 1.6;}
  sc.root.style.opacity=0;st.trans={k,t0:st.clock,d};return k==='black'?1.3:.7;}
 function stepTrans(){const T=st.trans;if(!T)return;const k=clamp((st.clock-T.t0)/T.d,0,1),sc=st.scene,old=st.old;
  if(T.k==='in'){sc.root.style.opacity=ease(k);}
  else if(T.k==='fade'){sc.root.style.opacity=ease(k);}
  else if(T.k==='black'){bk.style.opacity=k<.45?ease(k/.45):k<.6?1:1-ease((k-.6)/.4);if(k>=.45&&old){old.root.remove();st.old=null;}sc.root.style.opacity=k>=.45?1:0;}
  else if(T.k==='flash'){const fl=k<.06?1:k<.12?.3:k<.2?.95:0;fx.style.opacity=fl;bk.style.opacity=k<.2?0:k<.62?1:1-ease((k-.62)/.38);if(k>=.2&&old){old.root.remove();st.old=null;}sc.root.style.opacity=k>=.2?1:0;
   if(!T.snd){T.snd=1;st.scene.sfx('thunder',{far:.05,vol:1});}}
  if(k>=1){st.trans=null;bk.style.opacity=0;if(T.k!=='flash')fx.style.opacity=0;if(st.old){st.old.root.remove();st.old=null;}sc.root.style.opacity=1;}}
 function next(){if(st.ended)return;if(st.li>=ALL_LINES.length-1){finish();return;}startLine(st.li+1);}
 /* the closing title */
 function finish(){if(st.ending)return;st.ending=true;stopSpeech();subEl.classList.remove('on');st.li=ALL_LINES.length;ttl.querySelector('.tp').style.display='none';ttl.classList.add('end');ttl.style.transition='opacity 1.4s';ttl.classList.add('on');st.closeAt=st.clock+(rm?3:4.2);}

 /* ---------- main loop ---------- */
 let last=performance.now(),raf=0,dtNow=0;
 function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;if(st.paused||document.hidden){return;}dtNow=dt;st.clock+=dt;layout();
  if(!st.scene&&!rm&&Math.random()<dt*16){const l=layout();spawn('ember',TS,Math.random()*l.W,l.H*(.9+Math.random()*.1),1);}
  if(st.started===false&&st.pendLine&&st.clock>=st.lineStart)beginLine();
  if(st.started&&!st.ending){if(st.waitT&&st.clock>=st.waitT)next();else if(st.clock>=st.endBy)next();}
  if(st.ending&&st.clock>=st.closeAt)close(false);
  stepTrans();
  for(const s of [st.old,st.scene])if(s){s.t+=dt;const li=s===st.scene?ALL_LINES[st.li]&&ALL_LINES[st.li].si===s.si?ALL_LINES[st.li].i:s.def.lines.length-1:s.def.lines.length-1;
   const lt=s===st.scene?Math.max(0,st.clock-st.lineStart):99;try{s.def.tick(s,s.t,li,lt);}catch(e){console.error(e);}place(s);
   if(s.def.flashes&&!rm){const f=s.flash();if(s===st.scene&&(!st.trans||st.trans.k!=='flash'))fx.style.opacity=f*.5;for(const T of s.def.flashes)if(s.t>=T&&!s.fired[T]){s.fired[T]=1;s.sfx('thunder',{far:T>9?.12:.4,vol:.95,delay:T>9?.05:.4});}}}
  drawParts(dt);}

 /* ---------- open / close ---------- */
 let closing=false;
 function close(skipped){if(closing)return;closing=true;st.ended=true;stopSpeech();try{const a=A();if(a){a.scene=null;a.duck(1);}}catch(e){}
  el.style.transition='opacity '+(skipped?.4:.9)+'s';el.style.opacity=0;setTimeout(()=>{teardown();done();},skipped?420:950);}
 teardown=()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',onVis);removeEventListener('pagehide',onHide);el.remove();cur=null;window.HGPrologue.state=()=>({ended:true});};
 function onVis(){if(document.hidden){if(st.speaking||st.started){stopSpeech();st.resume=true;}st.paused=true;}else if(st.paused){st.paused=false;last=performance.now();if(st.resume&&!st.ending&&st.li>=0&&st.li<ALL_LINES.length){st.resume=false;st.pendLine=ALL_LINES[st.li];st.started=false;st.waitT=0;st.lineStart=st.clock+.4;}}}
 function onHide(){stopSpeech();}
 document.addEventListener('visibilitychange',onVis);addEventListener('pagehide',onHide);

 el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();
  if(e.target.closest('.ps')){close(true);return;}
  if(e.target.closest('.mu')){const p=prefs();p.narr=!narrOn();try{window.__hg.story.save();}catch(e2){}muIcon();if(!narrOn()){stopSpeech();if(st.started&&!st.ending){const left=Math.max(0,st.lineDur-(st.clock-st.lineStart));st.endBy=st.clock+left+.3;st.waitT=0;}}syncSwitch();return;}
  if(!st.go){begin();return;}
  if(st.ending){close(false);return;}
  if(st.li>=0&&!st.pendLine&&st.clock-st.lineStart>.6)next();});
 el.addEventListener('keydown',e=>{if(e.key==='Escape')close(true);});

 /* title card: on iOS speech must start inside a tap; elsewhere, once the page has had a gesture, start straight away */
 layout();last=performance.now();raf=requestAnimationFrame(frame);
 const prime=()=>{if(!SS)return;try{const w=new SpeechSynthesisUtterance(' ');w.volume=0;SS.speak(w);}catch(e){}};
 async function begin(){if(st.go)return;st.go=true;ttl.classList.remove('on');try{const a=A();if(a&&a.unlock)a.unlock();}catch(e){}
  if(SS){try{SS.cancel();}catch(e){}prime();}
  if(SS&&!voices().length){/* voices can arrive a moment late (Chrome) */await new Promise(r=>{let n=0;const iv=setInterval(()=>{if(voices().length||++n>8){clearInterval(iv);r();}},100);});}
  speechOK=!!SS&&voices().length>0;muIcon();
  setTimeout(()=>{el.classList.remove('pre');startLine(0);},rm?200:650);}
 const auto=navigator.userActivation&&navigator.userActivation.hasBeenActive&&!/iP(hone|ad|od)|Macintosh.*Mobile/.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent));
 ttl.classList.add('on');
 if(auto){ttl.querySelector('.tp').style.display='none';setTimeout(()=>{if(!st.go)begin();},1400);}
 try{el.tabIndex=-1;el.focus({preventScroll:true});}catch(e){}}

/* ======================= Settings → Story: "Narration voice" switch ======================= */
function narrRowHTML(){const on=narrOn();return'<div class="set-row" id="hgNarrRow"><span><b>Narration voice</b><small>'+(SS?'A deep narrator reads the story prologue':'Not available on this device')+'</small></span><button class="sw'+(on?' on':'')+'" data-hgnarr="1" role="switch" aria-checked="'+on+'" aria-label="Narration voice"'+(SS?'':' disabled')+'></button></div>';}
function addNarrRow(){const mc=document.getElementById('mc');if(!mc||document.getElementById('hgNarrRow'))return;const sb=mc.querySelector('[data-hgstory]');const sec=sb&&sb.closest('.set-sec');if(!sec)return;
 const t=document.createElement('div');t.innerHTML=narrRowHTML();const row=t.firstChild;const btns=sec.querySelector('.hgsrow');if(btns)sec.insertBefore(row,btns);else sec.appendChild(row);}
function syncSwitch(){const b=document.querySelector('[data-hgnarr]');if(b){const on=narrOn();b.classList.toggle('on',on);b.setAttribute('aria-checked',on);}}
const os0=window.openSettings;if(typeof os0==='function')window.openSettings=function(){const r=os0.apply(this,arguments);try{addNarrRow();}catch(e){}return r;};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-hgnarr]');if(!b||b.disabled)return;const p=prefs();p.narr=!narrOn();syncSwitch();if(!narrOn()&&SS&&cur)try{SS.cancel();}catch(e2){}try{window.__hg.story.save();}catch(e2){}});

/* ======================= exports ======================= */
window.HGPrologue={play,journal,lines:ALL_LINES,scenes:SCENES,pickVoice,estDur,state:()=>({idle:true})};
const narrVoice=()=>({voice:pickVoice(),pitch:PITCH,rate:RATE});
if(window.HGStory){HGStory.narrVoice=narrVoice;}
else{let tries=0;const iv=setInterval(()=>{if(window.HGStory){HGStory.narrVoice=narrVoice;clearInterval(iv);}else if(++tries>50)clearInterval(iv);},100);}
})();
