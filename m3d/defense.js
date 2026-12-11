/* Hearthguard — defensive buildings (cannon, archer tower, mortar, arcane tower, wall) for G3.
   All functions take lv 1..6 and return meshes built with G3.build. Local origin = footprint centre at ground.
   API (unchanged): cannon→{base,turret,turretY} archer→{base,top,topY} mortar→{base,tube,tubeY}
                    arcane→{base,crystal,crystalY} wall→{post,conn}. Turret/bow/tube aim along +X. */
(function(){
const HB=window.HB3D=window.HB3D||{};
/* ---------- helpers ---------- */
let S=1;const R=()=>{S=(S*16807)%2147483647;return(S-1)/2147483646;};
const seed=s=>{S=(s|0)||1;};
function sh(c,k){const n=parseInt(c.slice(1),16),f=x=>Math.max(0,Math.min(255,Math.round(x*k)));return'#'+[f(n>>16),f(n>>8&255),f(n&255)].map(q=>q.toString(16).padStart(2,'0')).join('');}
const vr=(c,a)=>sh(c,1+(R()*2-1)*(a==null?.06:a));
const PI=Math.PI;
const P={stone:'#a9a59b',stone2:'#8f8b82',dark:'#6f6b64',wood:'#a8743f',dwood:'#7a4f2a',lwood:'#c08a52',iron:'#4a4f5a',iron2:'#5d6370',
 gold:'#f2c230',dgold:'#c9971e',violet:'#b78af7',mana:'#d23fd6',roofR:'#c8513c',roofB:'#3c7fc8',plum:'#7d55cf',cloth:'#c8322a',team:'#3f6fc8',
 dirt:'#b08a55',skin:'#f0c09a',rope:'#d9b878',sand:'#cdb27c',bore:'#2a2630',leaf:'#4f8f3a',bronze:'#b9803a',fire:'#ff9a2e',fire2:'#ffd860',
 moss:'#6fae3f',moss2:'#5a9636',ember:'#ff6a2a',cream:'#efe4cc'};
function tier(lv){lv=Math.max(1,Math.min(6,Math.round(+lv)||1));return{lv,
 stone:lv>=6?'#a99fbd':lv>=4?'#a6a399':P.stone,
 stone2:lv>=6?'#857b9c':lv>=4?'#8a877f':P.stone2,
 mortar:lv>=6?'#5d5372':'#6a655d',
 trim:lv>=6?P.violet:lv>=5?P.gold:lv>=4?P.iron:P.dwood,
 metal:lv>=6?'#5b4f86':P.iron};}
const lerp=(a,b,t)=>a+(b-a)*t;
/* stone colour with ±tone variation and occasional warm/cool block */
function stoneC(c,i){const r=R();return r<.12?sh(c,.86):r<.22?sh(mixC(c,'#c2a57e',.25),1):r<.3?sh(mixC(c,'#8fa0ad',.22),1):vr(c,.07);}
function mixC(a,b,t){const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);const f=s=>Math.round(((A>>s)&255)*(1-t)+((B>>s)&255)*t);return'#'+[f(16),f(8),f(0)].map(q=>q.toString(16).padStart(2,'0')).join('');}
/* ring of blocks around Y axis; th radial, h tall. o:{cb,fill,skip,em,rough,stone} */
function ring(b,r,y,h,n,col,th,ph,a,o){o=o||{};const w=2*PI*r/n*(o.fill||.93);
 for(let i=0;i<n;i++){if(o.skip&&o.skip(i))continue;const an=(i+(ph||0))/n*PI*2;b.save().rotY(-an).tr(r+(o.rough?(R()-.5)*.04:0),y,0);
  const hh=o.rough?h*(.82+R()*.22):h,ww=o.rough?w*(.85+R()*.2):w;
  const c=typeof col==='function'?col(i):o.stone?stoneC(col):vr(col,a);if(o.cb)b.cbox(th,hh,ww,c,o.cb);else b.box(th,hh,ww,c,o.em?{em:o.em}:undefined);b.restore();}}
/* masonry drum: mortar core + staggered block rows (mortar lines show between blocks) */
function drum(b,r0,r1,y,h,n,t,o){o=o||{};const seg=o.seg||12,rows=o.rows||Math.max(1,Math.round(h/.19)),rh=h/rows;
 b.cyl(r0-.03,r1-.03,h,t.mortar,seg,{y,top:o.top||t.stone,rot:o.rot||0});
 for(let r=0;r<rows;r++){const rr=lerp(r0,r1,(r+.5)/rows);ring(b,rr,y+r*rh+.012,rh-.024,n,o.col||t.stone,.11,r%2*.5+(o.ph||0),.07,{cb:o.cb==null?.022:o.cb,stone:1,rough:o.rough,fill:o.fill||.92});}}
/* seg in XY plane at depth z */
function seg(b,p,q,z,th,col,em){const dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);b.save().tr((p[0]+q[0])/2,(p[1]+q[1])/2,z).rotZ(Math.atan2(-dx,dy));b.box(th,L,th,col,{y:-L/2,em});b.restore();}
/* 3D segment */
function seg3(b,p,q,th,col,em){const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],L=Math.hypot(...d);
 b.save().tr(p[0],p[1],p[2]).rotY(-Math.atan2(d[2],d[0])).rotZ(-Math.acos(Math.max(-1,Math.min(1,d[1]/L))));b.box(th,L,th,col,{em});b.restore();}
/* log along +X centered, radius r, length L (end cap at +X visible) */
function logX(b,r,L,col,end){b.save().rotZ(-PI/2);b.cyl(r,r,L,col,6,{y:-L/2,top:end||'#d9aa6a'});b.restore();}
/* foundation pad */
function pad(b,t,s,inner){s=s||2.72;const lv=t.lv;
 b.cbox(s,.13,s,lv===1?'#8c7c5c':P.dark,.05);
 const n=6,st=s/n,cc=lv===1?'#b9a47c':t.stone;
 for(let e=0;e<4;e++){b.save().rotY(e*PI/2);for(let i=0;i<n;i++){b.save().tr(-s/2+st*(i+.5)+(R()-.5)*.03,.1,s/2-.15);
  b.cbox(st*.88,.08+R()*.035,.27,stoneC(cc),.035);b.restore();}b.restore();}
 if(inner){const m=4,inn=s-.6,q=inn/m;for(let i=0;i<m;i++)for(let j=0;j<m;j++){b.save().tr(-inn/2+q*(i+.5),.12,-inn/2+q*(j+.5));b.cbox(q*.92,.04,q*.92,vr(lv===1?'#a8946c':t.stone2,.07),.015);b.restore();}}
 if(lv<=2)for(const [x,z] of [[1,-1],[-1,1]]){b.save().tr(x*(s/2-.12),.12,z*(s/2-.12));tuft(b,1);b.restore();}
 if(lv>=5)for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]){b.save().tr(x*(s/2-.15),.13,z*(s/2-.15));b.cbox(.26,.12,.26,lv>=6?'#6a5a8c':P.gold,.04,{top:lv>=6?'#7e6aa6':sh(P.gold,1.08)});
  if(lv>=6)b.cyl(.06,0,.16,P.mana,4,{y:.12,em:.9});else b.sphere(.06,P.dgold,6,{cy:.17});b.restore();}
}
function tuft(b,s){for(const [dx,dz,k] of [[0,0,1],[.05,.03,.7],[-.04,.04,.75]]){b.save().tr(dx*s,0,dz*s);b.cyl(.05*s,0,.17*s*k,'#6ab83c',4);b.restore();}}
function ballPile(b,x,z,r,col){b.save().tr(x,.17,z);for(const [a,c] of [[-1,-1],[1,-1],[-1,1],[1,1]]){b.save().tr(a*r,0,c*r);b.sphere(r,col,6,{cy:r});b.restore();}b.sphere(r,col,6,{cy:r*2.4});b.restore();}
function barrel(b,x,z,col,band,y){b.save().tr(x,y==null?.17:y,z);b.cyl(.15,.17,.17,col,8,{});b.cyl(.17,.15,.17,col,8,{y:.17,top:sh(col,1.15)});
 b.cyl(.175,.175,.03,band,8,{y:.06,open:1});b.cyl(.175,.175,.03,band,8,{y:.25,open:1});b.restore();}
function crate(b,x,z,s,col,band,ry,y){b.save().tr(x,y==null?.17:y,z).rotY(ry||0);b.cbox(s,s,s,col,.03);b.box(s+.02,.04,s+.02,band,{y:s*.2});b.box(s+.02,.04,s+.02,band,{y:s*.7});
 b.save().tr(s/2+.005,s*.45,0);b.box(.012,s*.5,.05,band);b.restore();b.restore();}
function sack(b,x,z,ry,col,y){b.save().tr(x,y==null?.17:y,z).rotY(ry||0);b.cbox(.3,.15,.2,vr(col||P.sand,.07),.06);b.box(.04,.02,.21,'#a88a55',{y:.11});b.restore();}
function ropeCoil(b,x,y,z,r){b.save().tr(x,y,z);for(let i=0;i<3;i++)b.cyl(r-i*.02,r-i*.02,.035,i%2?P.rope:sh(P.rope,.88),9,{y:i*.03,open:i<2,top:'#7a5a2a'});b.restore();}
function rivets(b,r,y,n,col,from,to,s){for(let i=0;i<n;i++){const an=lerp(from,to,(i+.5)/n);b.save().rotY(-an).tr(r,y,0);b.box(s||.05,s||.05,s||.05,col);b.restore();}}
/* brazier on the ground at current transform */
function brazier(b,s,fl,metal,trim){b.save().sc(s,s,s);fl=fl||P.fire;metal=metal||P.iron;
 for(let i=0;i<3;i++){const a=i/3*PI*2+.5;b.save().rotY(-a).tr(.1,0,0).rotZ(.22);b.box(.04,.36,.04,metal);b.restore();}
 b.cyl(.09,.2,.13,metal,8,{y:.3,top:'#3a2a22'});b.cyl(.21,.21,.035,trim||sh(metal,1.25),8,{y:.4,open:1});
 b.cyl(.15,.12,.03,P.ember,7,{y:.42,em:.9});
 b.cyl(.14,0,.28,fl,5,{y:.43,em:1});b.cyl(.08,0,.4,fl===P.fire?P.fire2:'#ffb0f6',5,{y:.43,em:1,rot:.6});
 b.restore();}
/* torch on a pole */
function torch(b,h){b.cyl(.03,.025,h,P.dwood,5);b.cyl(.05,.04,.08,P.iron,6,{y:h-.02});b.cyl(.05,0,.16,P.fire,5,{y:h+.05,em:1});b.cyl(.025,0,.1,P.fire2,4,{y:h+.06,em:1});}
/* hanging banner at current transform, cloth in YZ plane facing +X, rod at y=0 */
function banner(b,w,h,cc,trim,emb,eem){b.box(.05,.05,w+.14,trim);b.save().tr(0,0,w/2+.07);b.sphere(.04,trim,5,{});b.restore();b.save().tr(0,0,-w/2-.07);b.sphere(.04,trim,5,{});b.restore();
 b.box(.025,h,w,cc,{y:-h});b.box(.03,.04,w,trim,{y:-h+.06});
 for(const z of [-w/4,w/4]){b.save().tr(0,-h,z).rotX(PI);b.fbox(.025,w/2,.025,0,.16,cc);b.restore();}
 if(emb){b.save().tr(.02,-h*.5,0);b.box(.012,h*.3,w*.4,emb,{em:eem||0});b.save().tr(0,h*.15,0);b.fbox(.012,w*.4,.012,0,.08,emb,{em:eem||0});b.restore();b.restore();}}
/* round shield facing +X */
function shield(b,r,col,rim,boss){b.save().rotZ(-PI/2);b.cyl(r,r,.03,col,8,{y:-.015,top:col});b.cyl(r+.015,r+.015,.035,rim,8,{y:-.02,open:1});b.cyl(.05,.03,.05,boss||rim,6,{y:.015});b.restore();}
/* moss: clump of thin pads on a surface facing +X */
function mossX(b,s){for(let i=0;i<3;i++){b.save().tr(.005,(R()-.5)*s*.5,(R()-.5)*s*.7);b.box(.025,s*(.25+R()*.35),s*(.35+R()*.4),i%2?P.moss:P.moss2);b.restore();}}
function mossTop(b,s){for(let i=0;i<3;i++){b.save().tr((R()-.5)*s*.6,0,(R()-.5)*s*.6);b.cbox(s*(.3+R()*.3),.025,s*(.3+R()*.3),i%2?P.moss:P.moss2,.01);b.restore();}}
/* ivy strand climbing a +X facing surface, height h */
function ivyX(b,h){const n=Math.round(h/.08);let z=0;for(let i=0;i<n;i++){z+=(R()-.5)*.06;b.save().tr(.015,i*.08,z);b.box(.03,.09,.11,i%3?P.moss:i%2?P.moss2:'#86c450');b.restore();
  if(R()<.4){b.save().tr(.015,i*.08+.03,z+(R()<.5?-.08:.08));b.box(.03,.07,.08,P.moss2);b.restore();}}}
/* glowing rune stone facing +X */
function rune(b,s,col){b.box(.03,s,s*.7,'#4a3f63');glyph(b,.018,s*.15,s*.6,col);}
/* angular rune glyph (stem + up-chevron) on a +X face */
function glyph(b,x,y,h,col){col=col||P.mana;b.save().tr(x,y,0);b.box(.01,h,h*.2,col,{em:.9});for(const k of [-1,1]){b.save().tr(0,h*.62,0).rotX(k*.75);b.box(.01,h*.42,h*.16,col,{em:.9});b.restore();}b.restore();}
/* crystal cluster on the ground */
function crystals(b,s,c1,c2){for(const [x,z,h,r,tx,tz] of [[0,0,.5,.09,0,0],[.09,.05,.32,.06,.25,.1],[-.07,.07,.28,.06,-.2,.25],[.02,-.09,.24,.05,.1,-.3]]){b.save().tr(x*s,0,z*s).rotX(tz).rotZ(-tx);b.cyl(r*s,r*s*.8,h*s*.6,c2,5,{em:.55});b.cyl(r*s*.8,0,h*s*.4,c1,5,{y:h*s*.6,em:.7});b.restore();}}
/* square lattice of filigree diamonds on a +X face */
function filigree(b,w,h,col){for(let i=0;i<3;i++){b.save().tr(.008,h/2,(i-1)*w/3).rotX(PI/4);b.box(.012,h*.45,h*.45,col,{y:-h*.225});b.restore();}}

/* =================== CANNON — "Bastion Gun" =================== */
HB.cannon=lv0=>{const t=tier(lv0),lv=t.lv;seed(101+lv);
 const y0=.17,ph=[0,.32,.38,.48,.56,.64,.72][lv],top=y0+ph+.04;
 const base=G3.build(b=>{
  pad(b,t,2.72,lv===1);
  if(lv===1){/* log crib with plank deck */
   const s=1.72;b.box(s-.1,ph,s-.1,P.dwood,{y:y0});
   for(let k=0;k<4;k++){const y=y0+.06+k*.08,al=k%2;for(const o of [-1,1]){b.save().tr(al?0:o*(s/2-.06),y,al?o*(s/2-.06):0);if(!al)b.rotY(-PI/2);logX(b,.06,s+.16,vr(P.wood,.09));b.restore();}}
   for(let k=-4;k<=4;k++){b.save().tr(0,y0+ph-.02,k*.19);b.box(s-.04,.04,.17,vr(P.lwood,.08));b.restore();}
   for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]){b.save().tr(x*(s/2+.02),y0,z*(s/2+.02));b.cyl(.07,.06,ph+.16,P.dwood,6,{top:P.lwood});b.cyl(.08,.08,.05,P.rope,6,{y:ph-.05,open:1});b.cyl(.075,0,.08,P.lwood,6,{y:ph+.16});b.restore();}
   sack(b,1.1,1.0,.3);sack(b,1.05,.75,-.2);sack(b,1.08,.88,.1,null,.32);
   barrel(b,-1.1,1.1,P.wood,P.dwood);ropeCoil(b,1.08,.17,-1.05,.14);
  }else if(lv<=3){/* round fieldstone (2) / dressed stone + merlons (3) */
   drum(b,1.0,.97,y0,ph,lv===2?11:13,t,{rough:lv===2,rows:lv===2?2:3,top:P.lwood});
   b.cyl(1.06,1.04,.07,lv===2?P.dwood:t.stone,lv===2?14:16,{y:y0+ph-.02,top:lv===2?P.wood:sh(t.stone,1.05)});
   if(lv===2){for(let k=-4;k<=4;k++){const z=k*.21,w=2*Math.sqrt(Math.max(0,.96*.96-z*z));b.box(w,.025,.19,vr(P.lwood,.07),{y:y0+ph+.05});}
    b.save().tr(.7,y0+ph,.7);torch(b,.5);b.restore();mossTopAt(b,.75,y0+ph+.05,-.62);}
   else{b.cyl(.86,.86,.02,'#b8b3a6',14,{y:y0+ph+.05});ring(b,1.0,y0+ph+.05,.14,12,t.stone,.13,.5,.06,{cb:.03,fill:.5,stone:1});
    /* front steps */
    for(let i=0;i<3;i++){b.save().tr(0,y0,1.02+.13*(2-i));b.cbox(.5,(i+1)*ph/3.4,.16,stoneC(t.stone2),.02);b.restore();}
    b.save().tr(-.72,y0+ph+.05,-.72);b.cyl(.03,.03,1.2,P.dwood,5);b.save().tr(0,1.12,.02);b.box(.02,.2,.34,P.cloth,{y:-.2,});b.restore();b.restore();
    b.save().rotY(-.3).tr(1.02,y0+.1,0);mossX(b,.22);b.restore();}
  }else{/* octagonal bastion (4) / two-tier keep (5,6) */
   const rot=PI/8,c8=1/Math.cos(rot),two=lv>=5,lowH=two?.26:ph,R0=two?1.14:1.02;
   b.cyl(R0*c8,(R0-.02)*c8,lowH,t.mortar,8,{y:y0,rot,top:t.stone});
   const rows=two?1:3,rh=lowH/rows;
   for(let r=0;r<rows;r++)ring(b,R0-.02,y0+r*rh+.012,rh-.024,16,t.stone,.11,r%2*.5+.5,.07,{cb:.022,stone:1,fill:.9});
   for(let i=0;i<8;i++){const an=rot+i*PI/4;b.save().rotY(-an).tr(R0*c8-.06,y0,0);b.cbox(.2,lowH+.06,.22,stoneC(t.stone2),.03);b.restore();}
   b.cyl(R0*c8+.04,R0*c8+.04,.06,two?t.stone2:t.stone,8,{y:y0+lowH,rot,top:two?sh(t.stone2,1.1):sh(t.stone,1.05)});
   if(!two){b.cyl(1.07*c8,1.07*c8,.07,P.iron,8,{y:y0+ph*.45,rot,open:1});rivets(b,1.08,y0+ph*.45+.01,8,P.iron2,-.4,2.0);
    b.cyl(.84,.84,.025,'#7a7f8a',16,{y:y0+lowH+.06});b.cyl(.88,.88,.03,P.iron,16,{y:y0+lowH+.05,open:1});rivets(b,.88,y0+lowH+.07,10,P.iron2,0,2*PI,.04);
    ring(b,1.0,y0+lowH+.06,.13,8,t.stone,.15,0,.06,{cb:.03,fill:.45,stone:1});
    for(const an of [.15,PI/2-.15]){b.save().rotY(-an).tr(1.1,y0+ph*.7,0);shield(b,.15,P.team,P.iron,P.iron2);b.restore();}
    b.save().rotY(.25).tr(1.06,y0+.08,0);mossX(b,.25);b.restore();b.save().rotY(-1.4).tr(1.06,y0+.1,0);ivyX(b,ph-.05);b.restore();
    b.save().tr(-.95,.17,-.95);brazier(b,.9);b.restore();}
   else{/* upper drum */
    const uy=y0+lowH+.06,uh=ph-lowH-.02;drum(b,.92,.9,uy,uh,14,t,{rows:2,top:t.stone});
    b.cyl(.97,.97,.06,lv>=6?P.violet:P.gold,16,{y:uy+uh*.48,open:1,em:lv>=6?.35:0});
    for(let i=0;i<7;i++){const an=-.5+i*.38;b.save().rotY(-an).tr(.99,uy+uh*.48-.03,0);if(lv>=6)rune(b,.12);else filigree(b,.12,.12,P.dgold);b.restore();}
    b.cyl(.98,.97,.07,t.stone,16,{y:uy+uh-.02,top:sh(t.stone,1.06)});b.cyl(.99,.99,.03,lv>=6?P.violet:P.gold,16,{y:uy+uh+.04,open:1});
    b.cyl(.82,.82,.025,lv>=6?'#6c5f8c':'#8a8476',16,{y:uy+uh+.05});
    ring(b,.94,uy+uh+.05,.15,8,t.stone,.15,0,.05,{cb:.03,fill:.45,stone:1});
    for(let i=0;i<8;i++){const an=i/8*PI*2;b.save().rotY(-an).tr(.94,uy+uh+.2,0);b.cyl(.04,0,.07,lv>=6?P.violet:P.gold,4,{em:lv>=6?.6:0});b.restore();}
    /* banners on the two front faces of the drum */
    for(const an of [.12,PI/2-.12]){b.save().rotY(-an).tr(.98,uy+uh-.04,0);banner(b,.28,.36,lv>=6?P.plum:P.roofB,lv>=6?P.violet:P.gold,lv>=6?P.mana:P.gold,lv>=6?.8:0);b.restore();}
    /* braziers on lower terrace */
    for(const [x,z] of [[.78,.78],[-.95,-.5]]){b.save().tr(x,y0+lowH+.06,z);brazier(b,.62,lv>=6?P.mana:P.fire,lv>=6?'#4c4668':P.iron,lv>=6?P.violet:P.gold);b.restore();}
    if(lv>=6)for(const [x,z] of [[1.1,-1.1],[-1.12,1.08]]){b.save().tr(x,.17,z);crystals(b,1,'#e48cf5','#b05ad8');b.restore();}
   }
  }
  if(lv>=2)ballPile(b,1.1,1.1,.1,lv>=6?'#463c66':'#3b3f47');
  if(lv>=2&&lv<6)barrel(b,-1.1,1.1,lv>=5?'#9a6a3a':P.wood,lv>=5?P.gold:P.iron);
  if(lv>=3&&lv<6)crate(b,1.1,-1.08,.32,P.lwood,lv>=5?P.gold:P.dwood,.3);
  if(lv>=4&&lv<5)barrel(b,-1.12,-.6,P.wood,P.iron);
  if(lv===6){crate(b,-1.1,1.1,.3,'#6a5a8c',P.violet,.2);}
 });
 function mossTopAt(b,x,y,z){b.save().tr(x,y,z);mossTop(b,.3);b.restore();}
 /* ---- turret (aims +X) ---- */
 const L=[0,.92,1.04,1.12,1.2,1.28,1.32][lv],rb=[0,.13,.14,.15,.165,.175,.125][lv];
 const metal=lv>=6?'#4c4668':lv>=5?P.bronze:P.iron,band=lv>=6?P.violet:lv>=5?P.gold:lv>=4?'#2f333b':lv>=2?P.iron2:P.dwood;
 const turret=G3.build(b=>{const k=1.12+lv*.03;b.save().sc(k,k,k);
  const by=lv===1?.3:.44;
  if(lv===1){/* wooden sled + cradle lashed with rope */
   for(const z of [-.22,.22]){b.save().tr(0,0,z);b.cbox(.9,.08,.1,P.dwood,.03);b.save().tr(.45,.04,0);b.cyl(.04,.04,.1,P.dwood,6,{y:-.05});b.restore();b.restore();}
   for(const x of [-.25,.2]){b.save().tr(x,.08,0);b.box(.14,.14,.56,vr(P.wood,.06));b.restore();}
   for(const x of [-.25,.2]){b.save().tr(x,by,0);b.cyl(rb*1.25,rb*1.25,.04,P.rope,8,{open:1,y:-.02,rot:0});b.restore();}
  }else{
   b.cyl(.6,.56,.08,lv>=4?P.iron:P.dwood,12,{top:lv>=4?P.iron2:P.wood});
   if(lv>=5)b.cyl(.61,.61,.03,lv>=6?P.violet:P.gold,12,{y:.05,open:1});
   const carr=lv>=4?P.iron2:P.wood,carrT=lv>=6?P.violet:lv>=5?P.gold:lv>=4?P.iron:P.lwood;
   for(const z of [-.24,.24]){b.save().tr(-.05,.08,z);b.fbox(.8,.1,.42,.1,.36,carr,{ox:-.1,top:carrT});b.restore();
    if(lv>=3)for(const x of [-.3,-.05,.2]){b.save().tr(x,.2,z+Math.sign(z)*.055);b.box(.04,.04,.02,lv>=5?P.gold:'#8a909c');b.restore();}}
   for(const z of [-.33,.33])for(const x of [-.25,.2]){b.save().tr(x,.17,z).rotX(PI/2);b.cyl(.16,.16,.07,lv>=4?P.iron:P.dwood,10,{y:-.035,top:lv>=4?P.iron2:P.wood});
    b.cyl(.05,.05,.1,lv>=5?P.gold:P.iron,6,{y:-.05});if(lv<4)for(let s=0;s<3;s++){b.save().rotY(s*PI/3);b.box(.025,.06,.26,P.dwood,{y:.03});b.restore();}b.restore();}
   if(lv>=3){b.save().tr(-.42,.08,0);b.cbox(.2,.18,.36,P.lwood,.03);b.box(.22,.03,.38,lv>=5?P.gold:P.dwood,{y:.1});b.save().tr(-.02,.18,-.08);b.sphere(.06,'#3b3f47',6,{cy:.05});b.tr(0,0,.14);b.sphere(.06,'#3b3f47',6,{cy:.05});b.restore();b.restore();}
   if(lv>=4){/* gun shield: angled plates in front with barrel notch */
    const sc=lv>=6?'#4c4668':lv>=5?'#3f4552':P.iron;
    for(const z of [-.24,.24]){b.save().tr(.34,.08,z).rotY(z>0?-.45:.45).rotZ(.15);b.box(.05,.56,.36,sc,{top:sc});b.save().tr(0,.56,0);b.fbox(.05,.36,.05,.12,.08,sc,{oz:z>0?.1:-.1});b.restore();
     for(const y of [.1,.38])for(const zz of [-.1,.1]){b.save().tr(.03,y,zz);b.box(.02,.04,.04,lv>=5?P.gold:P.iron2);b.restore();}
     if(lv>=5){b.save().tr(.03,.24,0);filigree(b,.24,.14,lv>=6?P.violet:P.gold);b.restore();}
     b.box(.06,.04,.32,lv>=6?P.violet:lv>=5?P.gold:P.iron2,{y:.47});b.restore();}
   }
   b.save().tr(0,by,-.32).rotX(PI/2);b.cyl(.055,.055,.64,P.iron2,6,{});b.restore();
  }
  const barrels=lv>=6?[-.15,.15]:[0];
  for(const bz of barrels){b.save().tr(0,by+(lv>=6?.02:0),bz).rotZ(-PI/2);
   b.cyl(rb*1.18,rb,L,metal,10,{y:-.34});
   b.cyl(rb*1.3,rb*1.3,.07,band,10,{y:-.26});
   b.cyl(rb*1.12,rb*1.12,.06,band,10,{y:.05});
   if(lv>=3)b.cyl(rb*1.1,rb*1.1,.05,band,10,{y:L*.45-.1,em:lv>=6?.8:0});
   b.cyl(rb*1.05,rb*1.42,.16,lv>=5?(lv>=6?P.violet:P.gold):metal,10,{y:L-.5,top:lv>=6?P.mana:P.bore,em:lv>=6?.3:0});
   b.cyl(rb*.75,rb*.75,.01,lv>=6?P.mana:P.bore,8,{y:L-.34,em:lv>=6?.9:0});
   if(lv>=5)for(let i=0;i<6;i++){const a=i/6*PI*2;b.save().tr(Math.cos(a)*rb*1.32,L-.34,Math.sin(a)*rb*1.32);b.fbox(.05,.05,0,0,.07,lv>=6?P.violet:P.gold);b.restore();}
   b.restore();
   b.save().tr(0,by,bz);b.sphere(rb*.85,metal,8,{cy:0});b.save().tr(-.34-rb*.7,0,0);b.sphere(.06,band,6,{});b.restore();b.restore();}
  if(lv>=6){b.save().tr(-.12,by+.12,0);b.cyl(.05,.07,.06,P.violet,6);b.cyl(.07,0,.2,'#e48cf5',5,{y:.06,em:.85});b.restore();}
  if(lv>=5&&lv<6){b.save().tr(-.08,by+rb+.01,0);b.box(.14,.04,.08,P.gold);b.restore();}
 b.restore();});
 return{base,turret,turretY:top};
};

/* =================== ARCHER TOWER — "Watchspire" =================== */
HB.archer=lv0=>{const t=tier(lv0),lv=t.lv;seed(202+lv);
 const topY=[0,1.5,1.62,1.75,1.9,2.05,2.2][lv];
 const base=G3.build(b=>{
  pad(b,t,2.72,lv===1);
  const y0=.17;
  if(lv<=2){/* timber stage on stilts (1) or on a fieldstone plinth (2) */
   const d=.62,sy=lv===2?.78:y0,hh=topY-.13-sy;
   if(lv===2){drum(b,1.0,.9,y0,sy-y0,11,t,{rough:1,rows:3,top:P.dwood});
    b.save().tr(0,y0,.9);b.box(.38,.42,.12,t.mortar);b.box(.3,.36,.13,P.dwood);b.save().tr(0,.36,0).rotX(PI/2);b.cyl(.15,.15,.13,P.dwood,8,{y:-.065});b.restore();b.restore();
    b.save().rotY(-.2).tr(.97,y0+.05,0);mossX(b,.3);b.restore();}
   for(const x of [-d,d])for(const z of [-d,d]){b.save().tr(x,sy,z);b.cyl(.1,.085,hh,vr(P.wood),7,{top:P.lwood});b.cyl(.13,.13,.08,P.dwood,7,{y:.02});b.cyl(.105,.105,.05,P.rope,7,{y:hh*.5,open:1});b.restore();}
   for(const side of [0,1]){b.save().rotY(side?PI/2:0);
    const nb=lv===2?1:2;for(let k=0;k<nb;k++){const ya=sy+.1+k*hh*.48,yb=ya+hh*(lv===2?.8:.44);
     seg(b,[-d,ya],[d,yb],d+.06,.07,P.dwood);seg(b,[d,ya],[-d,yb],d+.08,.07,P.dwood);}
    b.restore();}
   if(lv===1){for(let i=0;i<7;i++){b.save().tr(0,y0+.15+i*.18,d+.12);b.box(.36,.04,.05,P.lwood);b.restore();}
    for(const x of [-.18,.18]){b.save().tr(x,y0,d+.12);b.box(.05,hh+.05,.05,P.dwood);b.restore();}
    /* hay bale + bucket */
    b.save().tr(1.05,.17,.95).rotY(.4);b.cbox(.42,.24,.28,'#e0c060',.05);b.box(.43,.03,.04,P.rope,{y:.1});b.restore();
    ropeCoil(b,-1.02,.17,1.02,.13);}
   else{/* ladder up the plinth */for(let i=0;i<5;i++){b.save().tr(.12,sy+.1+i*.18,d+.12);b.box(.36,.04,.05,P.lwood);b.restore();}
    for(const x of [-.06,.3]){b.save().tr(x,sy,d+.12);b.box(.05,hh+.05,.05,P.dwood);b.restore();}
    barrel(b,1.08,1.08,P.wood,P.iron);crate(b,-1.08,1.08,.3,P.lwood,P.dwood,.4);}
   /* deck + overhanging gallery */
   const gw=lv===2?1.9:1.62;
   for(let k=-4;k<=4;k++){if(lv===1&&Math.abs(k)>3)continue;b.save().tr(0,topY-.13,k*.205*(lv===2?1.04:1));b.box(gw,.12,.19,vr(P.lwood,.07));b.restore();}
   b.save().tr(0,topY-.15,0);b.box(gw+.08,.05,gw+.08,P.dwood);b.restore();
   if(lv===2)for(let e=0;e<4;e++){b.save().rotY(e*PI/2);for(const x of [-.6,0,.6]){b.save().tr(x,topY-.15,gw/2-.05).rotX(-.6);b.box(.06,.3,.06,P.dwood,{y:-.3});b.restore();}b.restore();}
   const ns=lv===2?9:8,sw=gw/ns;
   for(let e=0;e<4;e++){b.save().rotY(e*PI/2);for(let i=0;i<ns;i++){const x=-gw/2+sw*(i+.5),h=.22+R()*.06+(lv===2?.06:0);b.save().tr(x,topY,gw/2-.04);b.box(sw*.8,h,.08,vr(P.wood,.08));b.fbox(sw*.8,.08,0,0,.08,P.lwood,{y:h});b.restore();}
    b.save().tr(0,topY+.08,gw/2+.01);b.box(gw-.04,.04,.03,P.rope);b.restore();if(lv===2){b.save().tr(0,topY+.2,gw/2+.01);b.box(gw-.04,.04,.03,P.dwood);b.restore();}b.restore();}
   b.save().tr(-gw/2+.08,topY,-gw/2+.08);b.cyl(.03,.03,1.05,P.dwood,5);b.save().tr(0,.98,.02);b.box(.02,.24,.36,P.cloth,{y:-.24});b.save().tr(0,-.24,.1).rotX(PI);b.fbox(.02,.16,.02,0,.1,P.cloth);b.restore();b.restore();b.restore();
   if(lv===2){b.save().tr(gw/2-.1,topY,gw/2-.1);torch(b,.5);b.restore();}
  }else{/* full stone tower */
   const r0=lv>=5?.86:.8,r1=lv>=5?.68:.64,yb=topY-.32,bh=yb-y0;
   b.cyl(1.0,.94,.2,t.mortar,14,{y:y0});ring(b,.97,y0+.01,.18,15,t.stone,.12,0,.07,{stone:1});
   drum(b,r0,r1,y0+.2,bh-.2,lv>=4?12:11,t,{top:t.stone,cb:0,rows:Math.round((bh-.2)/.21)});
   /* door on +Z with arch */
   b.save().tr(0,y0+.2,r0-.02);b.box(.44,.52,.12,t.stone2);b.box(.32,.42,.14,P.dwood);b.save().tr(0,.42,0).rotX(PI/2);b.cyl(.16,.16,.14,P.dwood,8,{y:-.07});b.cyl(.22,.22,.12,t.stone2,8,{y:-.06,open:1});b.restore();
   b.box(.04,.42,.15,'#5e3d20');for(const y of [.1,.3]){b.box(.33,.035,.15,lv>=4?P.iron:'#5e3d20',{y});}b.save().tr(.08,.2,.075);b.box(.04,.04,.02,lv>=5?P.gold:P.iron);b.restore();b.restore();
   for(let i=0;i<2;i++){b.save().tr(0,y0+.2-.07*(i+1),r0+.1+i*.13);b.cbox(.5,.07,.14,stoneC(t.stone2),.02);b.restore();}
   /* slit windows */
   for(const an of [0,PI/4]){const y=y0+bh*.62,rr=lerp(r0,r1,.62);b.save().rotY(-an).tr(rr+.02,y,0);b.box(.07,.32,.18,t.stone2);b.box(.075,.24,.07,lv>=6?P.violet:'#3a2f2a',{em:lv>=6?.7:0});b.box(.08,.04,.2,t.stone2,{y:.3});b.restore();}
   if(lv>=4)for(const f of [.3,.78]){const rr=lerp(r0,r1,f)+.04;b.cyl(rr,rr,.07,P.iron,14,{y:y0+bh*f,open:1});rivets(b,rr+.01,y0+bh*f+.01,5,lv>=5?P.gold:P.iron2,-.3,1.9,.045);}
   if(lv===3||lv===4){b.save().rotY(-1.2).tr(lerp(r0,r1,.1)+.02,y0+.2,0);ivyX(b,bh*.6);b.restore();b.save().rotY(.3).tr(r0+.01,y0+.25,0);mossX(b,.25);b.restore();}
   /* corbels / machicolations */
   const cn=12;for(let i=0;i<cn;i++){const an=i/cn*PI*2;b.save().rotY(-an).tr(r1+.04,yb-.12,0);b.fbox(.06,.1,.2,.1,.14,t.stone2,{ox:.07,top:t.stone});b.restore();}
   b.cyl(.88,.98,.18,t.stone,16,{y:yb+.02,top:lv===3?P.lwood:'#9a8f7a'});
   if(lv>=5)b.cyl(.99,.99,.04,lv>=6?P.violet:P.gold,16,{y:yb+.12,open:1});
   if(lv===3){/* wooden hoarding */ring(b,.9,topY-.12,.34,16,P.wood,.1,0,.08,{fill:.92});b.cyl(.95,.95,.05,P.dwood,16,{y:topY+.18,open:1});b.cyl(.95,.95,.05,P.dwood,16,{y:topY-.04,open:1});}
   else{ring(b,.92,topY-.12,.2,16,t.stone,.14,0,.06,{fill:.98,stone:1});ring(b,.92,topY+.08,.16,8,t.stone,.15,0,.06,{cb:.03,fill:.55,stone:1});
    if(lv>=5)ring(b,.92,topY+.24,.03,8,lv>=6?P.violet:P.gold,.16,0,0,{fill:.55,em:lv>=6?.5:0});}
   /* bartizans (corner turrets) */
   const bz=lv>=5?[-.15,PI/2+.15]:lv>=4?[-.15]:[];
   for(const an of bz){b.save().rotY(-an).tr(r1+.36,0,0);const by=topY-.75;
    b.cyl(.05,.27,.34,t.stone2,8,{y:by});drum(b,.28,.28,by+.34,.5,8,t,{rows:2,seg:8,top:t.stone,cb:0});
    b.save().tr(.27,by+.55,0);b.box(.05,.2,.07,lv>=6?P.violet:'#3a2f2a',{em:lv>=6?.6:0});b.restore();
    const rc=lv>=6?P.plum:lv>=5?P.roofB:P.roofR;b.cyl(.36,0,.5,rc,8,{y:by+.84,rot:PI/8});b.cyl(.37,.37,.04,lv>=5?P.gold:sh(rc,.7),8,{y:by+.83,rot:PI/8,open:1});
    b.cyl(.02,.02,.2,P.dwood,4,{y:by+1.3});b.save().tr(0,by+1.46,.07);b.box(.015,.1,.14,lv>=5?P.gold:P.cloth);b.restore();b.restore();}
   /* hanging banner */
   if(lv>=3){const an=PI/4+.02;b.save().rotY(-an).tr(lerp(r0,r1,.85)+.06,yb-.08,0);
     banner(b,.32,.56,lv>=6?P.plum:lv>=5?P.roofB:P.cloth,lv>=5?(lv>=6?P.violet:P.gold):P.dwood,lv>=6?P.mana:P.gold,lv>=6?.8:0);b.restore();}
   if(lv>=5){b.save().tr(.95,.17,-.95);brazier(b,.85,lv>=6?P.mana:P.fire,lv>=6?'#4c4668':P.iron,lv>=6?P.violet:P.gold);b.restore();}
   if(lv>=6){/* floating rune stones around the shaft */for(let i=0;i<5;i++){const an=-.6+i*.55,y=y0+bh*(.35+.12*(i%2));b.save().rotY(-an).tr(r0+.28,y,0).rotZ(.15);b.cbox(.1,.16,.12,'#5a4f78',.03);b.save().tr(.05,.04,0);b.box(.01,.08,.05,P.mana,{em:.9});b.restore();b.restore();}
    b.save().tr(-1.08,.17,1.05);crystals(b,.9,'#e48cf5','#b05ad8');b.restore();}
   ballPileless();
  }
  /* roof on posts (lv>=3) */
  if(lv>=3){const ph=1.35+(lv-3)*.05,pr=.66,rc=lv>=6?P.plum:lv>=5?P.roofB:P.roofR;
   for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){b.save().tr(x*pr,topY,z*pr);b.box(.09,ph,.09,lv>=4?P.dwood:P.wood);if(lv>=5)b.box(.11,.05,.11,lv>=6?P.violet:P.gold,{y:ph-.14});b.restore();
    seg3(b,[x*pr,topY+ph-.35,z*pr],[x*pr*.4,topY+ph-.04,z*pr*.4],.05,P.dwood);}
   const ry=topY+ph;b.cyl(.7,.7,.08,lv>=4?P.dwood:P.wood,8,{y:ry-.04});
   if(lv===3){b.cyl(.95,0,.62,rc,8,{y:ry,rot:PI/8});b.cyl(.97,.9,.05,sh(rc,.75),8,{y:ry-.01,rot:PI/8,open:1});}
   else{/* flared two-pitch roof */b.cyl(1.08,.7,.2,rc,8,{y:ry-.02,rot:PI/8,open:1});b.cyl(.72,0,.82+(lv-4)*.12,rc,8,{y:ry+.17,rot:PI/8});
    b.cyl(1.1,1.04,.05,lv>=5?(lv>=6?P.violet:P.gold):sh(rc,.72),8,{y:ry-.04,rot:PI/8,open:1});
    for(let i=0;i<8;i++){const a=PI/8+i*PI/4;b.save().tr(Math.cos(a)*.98,ry-.1,Math.sin(a)*.98);b.cyl(.03,0,.12,lv>=5?P.gold:sh(rc,.7),4,{y:-.02});b.restore();}
    /* dormer facing +Z+X */b.save().rotY(-PI/4).tr(.6,ry+.12,0);b.box(.16,.2,.22,sh(rc,.8));b.box(.03,.12,.12,lv>=6?P.violet:'#ffd27a',{y:.03,em:.5});b.save().tr(0,.2,0).rotY(PI/2);b.gable(.26,.2,.12,rc,{side:sh(rc,.8)});b.restore();b.restore();}
   if(lv===3)for(let i=0;i<8;i++){const a=PI/8+i*PI/4;b.save().tr(Math.cos(a)*.5,ry+.25,Math.sin(a)*.5);b.box(.05,.05,.05,sh(rc,.8));b.restore();}
   const apex=ry+(lv===3?.62:.17+.82+(lv-4)*.12);
   if(lv>=6){b.cyl(.06,.04,.12,P.violet,6,{y:apex-.04});b.cyl(.1,0,.4,'#e48cf5',5,{y:apex+.08,em:.85});b.save().tr(0,apex+.08,0).rotX(PI);b.cyl(.1,0,.1,'#b05ad8',5,{em:.85});b.restore();}
   else if(lv>=5){b.cyl(.05,.03,.2,P.gold,6,{y:apex-.04});b.sphere(.08,P.gold,6,{cy:apex+.22});b.cyl(.015,.015,.25,P.gold,4,{y:apex+.28});b.save().tr(0,apex+.48,.1);b.box(.02,.12,.2,P.roofB);b.restore();}
   else{b.cyl(.025,.025,.35,P.dwood,5,{y:apex-.02});b.save().tr(0,apex+.25,.13);b.box(.02,.16,.26,P.cloth);b.restore();}
  }
  function ballPileless(){if(lv>=3&&lv<6){barrel(b,1.08,1.08,P.wood,lv>=5?P.gold:P.iron);crate(b,-1.08,1.08,.3,P.lwood,lv>=5?P.gold:P.dwood,.4);}
   if(lv>=3){/* arrow bundle */b.save().tr(1.1,.17,.65);b.cyl(.08,.07,.22,P.dwood,7,{top:'#4a3020'});for(let i=0;i<5;i++){b.save().tr((i%3-1)*.03,.22,(i>>1)*.03-.02);b.box(.015,.12,.015,P.cream);b.box(.03,.04,.012,P.cloth,{y:.07});b.restore();}b.restore();}}
 });
 const tunic=lv>=6?'#5a45b0':P.team,hood=lv>=6?P.plum:lv>=5?P.team:lv>=3?P.leaf:'#8a5a34',trimC=lv>=5?P.gold:'#d9c08a';
 const top=G3.build(b=>{b.save().sc(1.3,1.3,1.3);
  for(const z of [-.065,.065]){b.save().tr(0,0,z);b.box(.09,.22,.09,'#5a4030');b.box(.11,.05,.12,'#4a3020',{});b.restore();}
  b.fbox(.26,.28,.22,.24,.27,tunic,{y:.2,top:tunic});
  b.box(.27,.045,.29,P.dwood,{y:.27});b.save().tr(.13,.275,0);b.box(.03,.05,.06,trimC);b.restore();
  b.box(.16,.05,.31,trimC,{y:.44});
  if(lv>=4){for(const z of [-.15,.15]){b.save().tr(0,.43,z);b.sphere(.07,lv>=5?trimC:P.iron2,5,{cy:0,sy:.7});b.restore();}}
  b.sphere(.115,P.skin,8,{cy:.58});
  b.save().tr(.1,.6,0);b.box(.02,.03,.12,'#3a2a22',{});b.restore();
  b.save().tr(-.025,.56,0);b.cyl(.14,0,.24,hood,7,{y:.03});b.restore();
  b.save().tr(-.035,.6,0);b.sphere(.125,hood,7,{cy:0,sy:.9});b.restore();
  b.save().tr(.02,.56,0);b.sphere(.118,P.skin,8,{cy:.02});b.restore();
  if(lv>=5){b.save().tr(-.12,.7,0).rotZ(.5);b.box(.02,.14,.04,lv>=6?P.mana:P.cloth,{em:lv>=6?.6:0});b.restore();}
  b.save().tr(-.15,.3,.05).rotZ(.35);b.cyl(.05,.055,.28,P.dwood,6,{top:'#4a3020'});for(const k of [-.02,.02])b.save().tr(k,.28,k),b.box(.02,.08,.02,P.cream),b.restore();b.restore();
  const z=-.11;seg(b,[.02,.43],[.27,.42],z,.07,tunic);b.save().tr(.28,.42,z);b.sphere(.04,P.skin,5,{});b.restore();
  seg(b,[.02,.43],[.11,.43],.1,.07,tunic);seg(b,[.11,.43],[.13,.43],-.02,.06,P.skin);
  const bc=lv>=6?P.violet:lv>=5?P.gold:lv>=3?'#8a4a20':P.dwood,pts=[];
  for(let i=0;i<=6;i++){const s=i/6*2-1;pts.push([.27+.09*(1-s*s),.42+s*.3]);}
  pts[0][0]-=.03;pts[6][0]-=.03;
  for(let i=0;i<6;i++)seg(b,pts[i],pts[i+1],z,.04,bc,lv>=6?.6:0);
  seg(b,pts[0],[.12,.42],z,.012,'#f4ead2');seg(b,pts[6],[.12,.42],z,.012,'#f4ead2');
  seg(b,[.1,.42],[.46,.42],z,.02,P.lwood);b.save().tr(.46,.42,z).rotZ(-PI/2);b.cyl(.03,0,.07,lv>=6?P.mana:'#c0c4cc',4,{em:lv>=6?.8:0});b.restore();
  b.save().tr(.1,.42,z);b.box(.06,.04,.05,P.cloth,{y:-.02});b.restore();
  b.restore();});
 return{base,top,topY};
};

/* =================== MORTAR — "Siege Pit" =================== */
HB.mortar=lv0=>{const t=tier(lv0),lv=t.lv;seed(303+lv);
 const y0=.17,floorY=y0+(lv>=4?.3:.2);
 const base=G3.build(b=>{
  pad(b,t,2.72,false);
  b.cyl(.85,.85,.07,lv===1?P.wood:t.stone2,12,{y:y0,top:lv===1?P.lwood:t.stone});
  if(lv===1){for(let k=-3;k<=3;k++){const z=k*.22,w=2*Math.sqrt(Math.max(0,.8*.8-z*z));b.box(w,.02,.2,vr(P.lwood,.07),{y:y0+.07});}}
  b.cyl(.56,.6,floorY-y0-.07,lv===1?P.dwood:t.stone2,10,{y:y0+.07,top:lv===1?P.wood:lv>=4?P.iron2:t.stone});
  if(lv>=2)ring(b,.58,y0+.07,floorY-y0-.08,10,t.stone,.08,0,.06,{cb:.02,stone:1});
  if(lv>=4){b.cyl(.62,.62,.04,lv>=5?(lv>=6?P.violet:P.gold):P.iron,10,{y:floorY-.04,open:1});rivets(b,.63,floorY-.03,10,lv>=5?P.gold:'#8a909c',0,2*PI,.035);}
  const sandbags=(r,y,n,ph,sc)=>{for(let i=0;i<n;i++){const an=(i+ph)/n*PI*2;b.save().rotY(-an).tr(r,y,0).rotX((R()-.5)*.12);const L=.27*(sc||1.5)/1.5*1.55;b.cbox(.3,.17,L,vr(P.sand,.08),.07);b.box(.31,.04,.035,'#a88a55',{y:.05});b.restore();}};
  const stakes=(r,n,from,to,h)=>{for(let i=0;i<n;i++){const an=lerp(from,to,i/(n-1));b.save().rotY(-an).tr(r,y0,0).rotZ(-.35);b.cyl(.045,.04,h,vr(P.wood,.08),5);b.cyl(.04,0,.12,P.lwood,5,{y:h});b.restore();}};
  if(lv<=2){sandbags(.98,y0,13,0);sandbags(.96,y0+.17,13,.5);sandbags(.94,y0+.34,13,0,1.45);
   if(lv===2){stakes(1.18,9,PI*.75,PI*1.75,.55);b.save().tr(-.6,y0,-.95);b.box(.9,.04,.04,P.rope,{y:.3});b.restore();
    b.save().tr(.9,.17,.9);torch(b,.6);b.restore();}}
  else{const hh=lv>=4?.52:.46,rows=lv>=4?3:2,rh=hh/rows,oct=lv>=4,rot=PI/8,c8=1/Math.cos(rot);
   if(oct){b.cyl(1.08*c8,1.05*c8,hh,t.mortar,8,{y:y0,rot,open:1});b.cyl(.8*c8,.8*c8,hh,t.stone2,8,{y:y0,rot,open:1});for(let r=0;r<rows;r++)ring(b,1.06,y0+r*rh+.012,rh-.024,16,t.stone,.12,r%2*.5+.5,.07,{cb:.025,stone:1,fill:.9});
    for(let i=0;i<8;i++){const an=rot+i*PI/4;b.save().rotY(-an).tr(1.08*c8-.06,y0,0);b.cbox(.2,hh+.08,.22,stoneC(t.stone2),.03);b.restore();}
    ring(b,.93,y0+hh-.01,.07,16,t.stone,.27,0,.05,{cb:.02,stone:1,fill:1.0});}
   else{for(let r=0;r<rows;r++)ring(b,.98,y0+r*rh,rh-.015,14,t.stone,.26,r%2*.5,.07,{cb:.04,fill:1.04,stone:1});}
   if(lv>=5){ring(b,1.0,y0+hh+.06,.16,8,t.stone,.26,.25,.05,{cb:.04,fill:.55,stone:1});ring(b,1.0,y0+hh+.22,.04,8,lv>=6?P.violet:P.gold,.27,.25,0,{fill:.55,em:lv>=6?.6:0});}
   else if(lv===3)sandbags(.97,y0+hh-.02,14,.25,1.3);
   else ring(b,1.0,y0+hh+.06,.1,8,t.stone,.24,.25,.05,{cb:.03,fill:.5,stone:1});
   if(lv>=4){b.cyl(1.17*c8,1.17*c8,.07,P.iron,8,{y:y0+rh-.04,rot,open:1});rivets(b,1.18,y0+rh-.03,8,lv>=5?P.gold:P.iron2,-.5,2.1);}
   if(lv>=5){b.cyl(1.18*c8,1.18*c8,.04,lv>=6?P.violet:P.gold,8,{y:y0+hh-.06,rot,open:1});for(const an of [.25,PI/2-.25]){b.save().rotY(-an).tr(1.2,y0+hh-.02,0);banner(b,.26,.3,lv>=6?P.plum:P.cloth,lv>=6?P.violet:P.gold,lv>=6?P.mana:P.gold,lv>=6?.8:0);b.restore();}}
   if(lv>=6)for(const an of [PI/4,PI/4+PI*.5,-PI/4]){b.save().rotY(-an).tr(1.19,y0+.16,0);rune(b,.16);b.restore();}
   if(lv===3){for(let i=0;i<3;i++){b.save().tr(.15,y0,1.0+.12*(2-i));b.cbox(.44,(i+1)*.13,.14,stoneC(t.stone2),.02);b.restore();}
    b.save().rotY(-.2).tr(1.0,y0+.05,0);mossX(b,.22);b.restore();}
   if(lv===4){b.save().rotY(.2).tr(1.17,y0+.04,0);mossX(b,.28);b.restore();b.save().rotY(-1.35).tr(1.15,y0+.02,0);ivyX(b,hh);b.restore();}
  }
  /* ammo hoist crane at back (lv>=4) */
  if(lv>=4){const cc=lv>=5?P.iron2:P.dwood,cx=-.98,cz=-.98;b.save().tr(cx,.17,cz).rotY(-PI/4);
   for(const z of [-.2,.2])seg3(b,[-.12,0,z],[0,1.25,0],.09,cc);seg3(b,[.2,0,0],[0,1.25,0],.09,cc);
   seg3(b,[-.1,1.2,0],[.78,1.32,0],.1,cc);seg3(b,[.05,.9,0],[.5,1.27,0],.06,cc);if(lv>=5){b.save().tr(.78,1.32,0);b.sphere(.06,lv>=6?P.violet:P.gold,6,{});b.restore();}
   b.save().tr(.74,.72,0);b.box(.015,.56,.015,P.rope);b.sphere(.1,lv>=6?'#463c66':'#3b3f47',7,{cy:-.02});b.save().tr(0,.08,0);b.box(.06,.04,.06,P.iron2);b.restore();if(lv>=6)b.cyl(.105,.105,.03,P.mana,8,{y:-.03,em:.85,open:1});b.restore();
   b.save().tr(0,.45,0).rotX(PI/2);b.cyl(.07,.07,.3,P.wood,8,{y:-.15,top:P.rope});b.restore();b.restore();}
  ballPile(b,1.12,1.12,.1,lv>=6?'#463c66':'#3b3f47');
  if(lv<6)crate(b,-1.1,1.1,.32,P.lwood,lv>=5?P.gold:P.dwood,.2);else{b.save().tr(-1.1,.17,1.1);crystals(b,1,'#e48cf5','#b05ad8');b.restore();}
  if(lv>=3)barrel(b,1.12,-1.1,P.wood,lv>=5?P.gold:P.iron);
  if(lv===1){sack(b,1.1,-1.05,.4);ropeCoil(b,-1.05,.17,-1.05,.13);}
  if(lv>=5){b.save().tr(.62,y0+.01,-.62);brazier(b,.55,lv>=6?P.mana:P.fire,lv>=6?'#4c4668':P.iron,lv>=6?P.violet:P.gold);b.restore();}
 });
 const rb=[0,.2,.215,.23,.25,.27,.29][lv],L=[0,.62,.7,.74,.8,.86,.92][lv];
 const metal=lv>=6?'#4c4668':lv>=5?P.bronze:lv===1?P.wood:P.iron,band=lv>=6?P.violet:lv>=5?P.gold:lv>=4?'#2f333b':lv===1?P.iron:P.dwood;
 const tube=G3.build(b=>{
  b.cyl(.5,.46,.1,lv>=4?P.iron:P.dwood,12,{top:lv>=4?P.iron2:P.wood});
  if(lv>=5)b.cyl(.51,.51,.03,lv>=6?P.violet:P.gold,12,{y:.06,open:1});
  for(const z of [-.27,.27]){b.save().tr(0,.1,z);b.fbox(.5,.09,.26,.09,.3,lv>=4?P.iron2:P.wood,{top:lv>=5?(lv>=6?P.violet:P.gold):lv>=4?P.iron:P.lwood});
   if(lv>=3)for(const x of [-.12,.12]){b.save().tr(x,.1,Math.sign(z)*.05);b.box(.04,.04,.02,lv>=5?P.gold:'#8a909c');b.restore();}b.restore();}
  const py=.34;b.save().tr(0,py,-.33).rotX(PI/2);b.cyl(.06,.06,.66,lv>=5?P.gold:P.iron2,8,{});b.restore();
  b.save().tr(0,py,0).rotZ(-.698);
   b.sphere(rb*.98,metal,8,{cy:-.12});
   if(lv===1){/* wooden staves with iron hoops */b.cyl(rb,rb*1.1,L,P.wood,8,{y:-.12,top:P.dwood});for(let i=0;i<8;i++){const a=i/8*PI*2+PI/8;b.save().tr(Math.cos(a)*rb*1.03,-.12,Math.sin(a)*rb*1.03);b.box(.012,L,.012,P.dwood);b.restore();}
    for(const y of [0,L*.45,L-.2])b.cyl(rb*1.12,rb*1.12,.05,P.iron,8,{y,open:1});}
   else{b.cyl(rb,rb*1.06,L,metal,12,{y:-.12});
   b.cyl(rb*1.12,rb*1.12,.07,band,12,{y:0});
   b.cyl(rb*1.1,rb*1.1,.06,band,12,{y:L*.5-.1,em:lv>=6?.85:0});
   b.cyl(rb*1.08,rb*1.38,.16,lv>=5?(lv>=6?P.violet:P.gold):metal,12,{y:L-.28,top:lv>=6?P.mana:sh(metal,1.2)});
   if(lv>=5)for(let i=0;i<8;i++){const a=i/8*PI*2;b.save().tr(Math.cos(a)*rb*1.36,L-.12,Math.sin(a)*rb*1.36);b.fbox(.05,.05,0,0,.08,lv>=6?P.violet:P.gold);b.restore();}}
   b.cyl(rb*.86,rb*.86,.012,lv>=6?P.mana:P.bore,12,{y:L-.12,em:lv>=6?.9:0});
   if(lv>=3)for(let i=0;i<8;i++){const a=i/8*PI*2;b.save().tr(Math.cos(a)*rb*1.08,L*.2,Math.sin(a)*rb*1.08);b.box(.05,.05,.05,lv>=5?P.gold:P.iron2);b.restore();}
   if(lv>=4){b.save().tr(rb*1.05,L*.62,0);b.box(.05,.14,.06,lv>=5?P.gold:P.iron2);b.restore();}
  b.restore();
 });
 return{base,tube,tubeY:floorY};
};

/* =================== ARCANE TOWER — "Starwell Spire" =================== */
HB.arcane=lv0=>{const t=tier(lv0),lv=t.lv;seed(404+lv);
 const H=[0,1.5,1.72,1.9,2.08,2.26,2.45][lv],y0=.17,rot=PI/8,c8=1/Math.cos(rot);
 const glow=lv>=6?P.mana:P.violet;
 const base=G3.build(b=>{
  pad(b,t,2.72,false);
  if(lv===1){/* standing-stone shrine: rough pillar braced with timber, ring of menhirs */
   for(let i=0;i<5;i++){const an=i/5*PI*2+.3,h=.4+R()*.25;b.save().rotY(-an).tr(1.0,.17,0).rotZ((R()-.5)*.2);b.fbox(.18,.22,.12,.15,h,stoneC(P.stone2),{top:t.stone});
    if(i<3){b.save().tr(.07,h*.45,0);b.box(.02,.12,.05,P.violet,{em:.6});b.restore();}b.restore();}
   const yt=H-.3;b.cyl(.62,.5,.2,t.mortar,8,{y:y0,rot});ring(b,.58,y0+.01,.18,8,t.stone,.12,0,.08,{cb:.03,stone:1,rough:1});
   drum(b,.5,.42,y0+.2,yt-y0-.2,8,t,{rows:4,seg:8,rot,rough:1});
   for(const f of [.3,.7]){const a=lerp(.5,.42,f)+.05;b.cyl(a*c8,a*c8,.06,P.rope,8,{y:y0+.2+(yt-y0-.2)*f,rot,open:1});}
   for(let k=0;k<4;k++){const an=PI/4+k*PI/2;b.save().rotY(-an);seg(b,[.85,y0],[.47,yt-.1],0,.07,P.dwood);b.restore();}
   b.save().rotY(-PI/4).tr(.5,y0+.6,0);b.box(.04,.2,.12,P.violet,{em:.6});b.restore();
   b.cyl(.5*c8,.62*c8,.18,t.stone2,8,{y:yt,rot,top:'#7d786f'});b.cyl(.66*c8,.66*c8,.06,P.dwood,8,{y:yt+.18,rot,top:P.wood});
   b.cyl(.3,.26,.05,glow,8,{y:yt+.22,em:.7});
   for(let i=0;i<3;i++){const an=i/3*PI*2+PI/4;b.save().rotY(-an).tr(.5,yt+.2,0).rotZ(.15);b.cbox(.08,.4,.1,P.wood,.02);b.save().tr(0,.38,0).rotZ(.5);b.fbox(.08,.1,.02,.03,.16,P.dwood);b.restore();b.restore();}
   b.save().tr(1.05,.17,1.0);b.cyl(.12,.15,.12,P.dwood,7,{top:'#5a3a7a'});b.restore();
   return;}
  b.cyl(1.08,1.0,.22,t.mortar,8,{y:y0,rot,top:t.stone});
  ring(b,.99,y0+.02,.17,16,t.stone,.12,.5,.06,{cb:.03,stone:1});
  b.save().tr(0,y0,.98);b.cbox(.5,.12,.26,stoneC(t.stone),.03);b.restore();
  const yb=y0+.22,yt=H-.44,bh=yt-yb,r0=lv>=5?.76:.72,r1=lv>=5?.56:.56;
  b.cyl(r0*c8,r1*c8,bh,t.mortar,8,{y:yb,rot});
  const rows=Math.round(bh/.2),rh=bh/rows;
  for(let r=0;r<rows;r++){const y=yb+r*rh,a=lerp(r0,r1,(r+.5)/rows)+.02;const n=r%2?16:8;ring(b,a,y+.01,rh-.03,n,t.stone,.08,r%2?.5:0,.07,{fill:n===8?.8:.88,stone:1});}
  if(lv>=4)for(const f of [.22,.68]){const a=lerp(r0,r1,f)+.065;b.cyl(a*c8,a*c8,.07,lv>=5?P.gold:P.iron,8,{y:yb+bh*f,rot,open:1});rivets(b,a+.01,yb+bh*f+.01,6,lv>=5?sh(P.gold,1.1):P.iron2,-.2,1.9);}
  /* door on +Z */
  b.save().tr(0,yb,r0-.02);b.box(.38,.44,.1,t.stone2);b.box(.26,.36,.12,lv>=6?'#5a3a7a':P.dwood);b.save().tr(0,.36,0).rotX(PI/2);b.cyl(.13,.13,.12,lv>=6?'#5a3a7a':P.dwood,8,{y:-.06});b.cyl(.19,.19,.1,t.stone2,8,{y:-.05,open:1});b.restore();
  b.save().tr(0,.5,.06);b.box(.06,.06,.02,glow,{em:.8});b.restore();b.restore();
  /* glowing rune windows */
  for(const an of [0,PI/4]){const f=.62,a=lerp(r0,r1,f)+.03;b.save().rotY(-an).tr(a,yb+bh*f,0);b.box(.06,.34,.22,t.stone2);
   b.box(.07,.22,.1,glow,{y:.05,em:.75});b.save().tr(.01,.27,0);b.fbox(.07,.1,.07,0,.06,glow,{em:.7});b.restore();b.restore();}
  for(const an of [PI/2-.2,-.25]){const a=lerp(r0,r1,.3)+.04;b.save().rotY(-an).tr(a,yb+bh*.3,0);b.box(.03,.14,.14,glow,{em:.8});b.restore();}
  if(lv<=3){b.save().rotY(-1.25).tr(r0+.02,yb,0);ivyX(b,bh*.5);b.restore();b.save().rotY(.15).tr(r0+.03,yb+.05,0);mossX(b,.22);b.restore();}
  /* buttresses */
  if(lv>=3)for(let k=0;k<4;k++){const an=PI/4+k*PI/2;b.save().rotY(-an).tr(r0+.08,yb,0);b.fbox(.34,.24,.1,.18,bh*.55,t.stone2,{ox:-.12,top:t.stone});
   b.save().tr(-.06,bh*.55,0);if(lv>=5)b.sphere(.07,lv>=6?P.violet:P.gold,6,{cy:.05,em:lv>=6?.6:0});else b.cbox(.12,.08,.12,t.stone,.02);b.restore();b.restore();}
  /* balcony ring with lanterns (lv>=4) */
  if(lv>=4){const by=yb+bh*.5,br=lerp(r0,r1,.5)+.24;b.cyl(br*c8,(br-.18)*c8,.08,t.stone2,8,{y:by-.08,rot,top:'#8a7a62'});
   for(let i=0;i<16;i++){const an=i/16*PI*2;b.save().rotY(-an).tr(br-.03,by,0);b.box(.03,.18,.03,lv>=5?P.gold:P.iron);b.restore();}
   b.cyl(br*c8,br*c8,.03,lv>=5?P.gold:P.iron,8,{y:by+.18,rot,open:1});
   for(const an of [.25,PI/2-.25]){b.save().rotY(-an).tr(br+.06,by-.1,0);b.box(.1,.03,.03,P.iron);b.save().tr(.05,-.04,0);b.box(.01,.06,.01,P.iron);b.cbox(.1,.12,.1,P.iron,.02,{y:-.17});b.box(.07,.07,.07,lv>=6?P.mana:'#ffd27a',{y:-.15,em:.9});b.restore();b.restore();}}
  /* top bowl + rim */
  b.cyl(r1*c8+.02,.86*c8,.3,t.stone2,8,{y:yt,rot});
  ring(b,.62,yt+.02,.12,8,t.stone,.1,0,.06,{cb:.02,fill:.9,stone:1});
  b.cyl(.88*c8,.88*c8,.08,t.stone2,8,{y:H-.14,rot,top:lv>=6?'#5a4a78':'#7d786f'});
  ring(b,.82,H-.08,.16,8,t.stone,.16,0,.06,{cb:.03,fill:.82,stone:1});
  if(lv>=4)b.cyl(.92*c8,.92*c8,.04,lv>=5?P.gold:P.iron,8,{y:H-.12,rot,open:1});
  if(lv>=5)for(let i=0;i<4;i++){const an=PI/4+i*PI/2-PI/8;b.save().rotY(-an).tr(.92,H-.12,0);filigree(b,.24,.12,P.gold);b.restore();}
  b.cyl(.4,.34,.06,glow,8,{y:H-.06,rot,em:.75});b.cyl(.46,.46,.04,lv>=5?P.gold:t.stone2,8,{y:H-.06,rot,open:1});
  /* prongs */
  const np=lv>=5?6:lv>=3?4:3,pc=lv>=6?P.violet:lv>=5?P.gold:t.stone2,ph=[0,.38,.44,.5,.56,.66,.78][lv];
  for(let i=0;i<np;i++){const an=(i/np)*PI*2+PI/4;b.save().rotY(-an).tr(.62,H-.06,0);
   b.save().rotZ(.12);b.cbox(.12,ph,.14,pc,.03);if(lv>=4){b.save().tr(.065,ph*.5,0);b.box(.01,.12,.06,glow,{em:.8});b.restore();}
   b.save().tr(0,ph-.02,0).rotZ(.55);b.fbox(.12,.14,.02,.04,.24,pc,{em:lv>=6?.5:0});b.restore();b.restore();b.restore();}
  /* floating stones (lv>=3), rune circle (lv>=5) */
  if(lv>=3){const n=lv>=6?6:lv>=5?5:4;for(let i=0;i<n;i++){const an=i/n*PI*2+.4,y=H+.1+(i%2)*.25;b.save().rotY(-an).tr(1.0+(i%2)*.08,y,0).rotY(i).rotZ(.3).sc(1.6,1.6,1.6);
    b.fbox(.14,.12,.1,.08,.1,stoneC(t.stone),{y:-.05,top:lv>=6?glow:t.stone,em:0});b.save().sc(1,-1,1);b.fbox(.14,.12,0,0,.1,t.stone2,{y:.05});b.restore();
    if(lv>=5){b.box(.05,.02,.05,glow,{y:.05,em:.9});}b.restore();}}
  if(lv>=4){const hc=lv>=6?P.violet:lv>=5?P.gold:P.iron2;for(let i=0;i<12;i++){const an=i/12*PI*2;b.save().rotY(-an).tr(1.02,H+.42,0);b.cbox(.08,.07,.4,hc,.02);if(i%2===0){b.save().tr(.03,0,0);b.box(.02,.08,.08,glow,{em:.9});b.restore();}b.restore();}}
  if(lv>=5){for(let i=0;i<12;i++){const an=i/12*PI*2;b.save().rotY(-an).tr(1.18,.14,0);b.box(.1,.02,.16,i%3?glow:(lv>=6?'#e48cf5':P.gold),{em:i%3?.7:.3});b.restore();}}
  if(lv>=5){b.save().rotY(-PI/4).tr(lerp(r0,r1,.45)+.06,yb+bh*.5,0);banner(b,.28,.44,lv>=6?P.plum:'#5a45b0',lv>=6?P.violet:P.gold,glow,.8);b.restore();}
  if(lv>=6)for(const [x,z] of [[1.08,-1.08],[-1.08,1.08]]){b.save().tr(x,.17,z);crystals(b,.9,'#e48cf5','#b05ad8');b.restore();}
  else if(lv>=2){b.save().tr(1.05,.17,1.0);b.cyl(.12,.15,.12,P.dwood,7,{top:'#5a3a7a'});b.save().tr(-.25,0,.05);crate(b,0,0,.24,P.lwood,lv>=5?P.gold:P.dwood,.4,0);b.restore();b.restore();}
 });
 const s=[0,1.0,1.1,1.2,1.3,1.42,1.55][lv],c1=lv>=6?'#e48cf5':'#c9a2ff',c2=lv>=6?'#c050e0':'#9566e6',em=lv>=6?.85:.7;
 const crystal=G3.build(b=>{
  if(lv===1){b.cyl(.16*s,0,.36*s,c1,5,{em});b.save().rotX(PI);b.cyl(.16*s,0,.2*s,c2,5,{em});b.restore();return;}
  b.cyl(.2*s,.17*s,.12*s,c1,6,{em,top:c1});b.cyl(.17*s,0,.4*s,c1,6,{y:.12*s,em});
  b.save().rotX(PI);b.cyl(.2*s,0,.3*s,c2,6,{em});b.restore();
  b.cyl(.21*s,.21*s,.04*s,lv>=5?P.gold:'#e8d8ff',6,{y:-.02*s,em:.3,open:1});
  if(lv>=5){for(let i=0;i<3;i++){b.save().rotY(i*PI*2/3);seg3(b,[.21*s,0,0],[.06*s,.42*s,0],.025,P.gold,.2);b.restore();}}
  if(lv>=3){const n=lv>=6?5:lv>=4?4:3;for(let i=0;i<n;i++){const a=i/n*PI*2;b.save().tr(Math.cos(a)*.42*s,(i%2?.06:-.06),Math.sin(a)*.42*s);
   b.cyl(.06*s,0,.13*s,c1,4,{em});b.save().rotX(PI);b.cyl(.06*s,0,.09*s,c2,4,{em});b.restore();b.restore();}}
 });
 return{base,crystal,crystalY:H+.32*s+.2};
};

/* =================== WALL =================== */
/* tops: 1 palisade spikes → 2 timber-capped fieldstone → 3 crenellations → 4 iron spikes → 5 gold finials → 6 glowing rune stones */
HB.wall=lv0=>{const t=tier(lv0),lv=t.lv;seed(505+lv);
 const h=[0,.75,.8,.86,.9,.94,1.0][lv];
 const stake=(b,x,z,r,hh,col)=>{const tp=r*1.3;b.save().tr(x,0,z);b.cyl(r,r*.92,hh-tp,col,6,{});b.cyl(r*.92,0,tp,P.lwood,6,{y:hh-tp});b.restore();};
 const sc=lv>=6?'#a99fbd':lv>=4?'#a6a399':P.stone;
 const brick=()=>lv===2?stoneC('#b0a48c'):stoneC(sc);
 const spike=(b,x,z,y,col)=>{b.save().tr(x,y,z);b.cyl(.035,.035,.04,P.iron2,5);b.cyl(.035,0,.2,col,5,{y:.04});b.restore();};
 const post=G3.build(b=>{
  if(lv===1){
   b.cbox(.72,.06,.72,P.dirt,.02);
   const ps=[[-.2,-.2,h-.1,.11],[.2,-.2,h-.04,.11],[-.2,.2,h-.06,.11],[.2,.2,h-.12,.11],[0,-.21,h-.02,.1],[0,.21,h-.08,.1],[-.21,0,h-.1,.1],[.21,0,h-.05,.1],[0,0,h+.08,.17]];
   for(const [x,z,hh,r] of ps)stake(b,x,z,r,hh,vr(P.wood,.09));
   for(const yy of [.18,.48])for(let e=0;e<4;e++){b.save().rotY(e*PI/2).tr(0,yy,.33);b.box(.66,.05,.03,P.rope);b.restore();}
   b.save().tr(.3,0,.3);tuft(b,.9);b.restore();
  }else{
   b.cbox(.74,.1,.74,t.mortar,.03);b.box(.68,h-.1,.68,lv===2?'#7a6e5c':t.mortar,{y:.1});
   const capH=lv===2?.08:.1,y1=h-capH,rows=Math.max(3,Math.round((y1-.1)/.2)),rh=(y1-.1)/rows;
   for(let r=0;r<rows;r++){const y=.1+r*rh+.01;
    if(r%2===0){for(const x of [-.165,.165]){b.save().tr(x,y,0);b.cbox(.315,rh-.025,.7,brick(),.025);b.restore();}}
    else{for(const z of [-.165,.165]){b.save().tr(0,y,z);b.cbox(.7,rh-.025,.315,brick(),.025);b.restore();}}}
   if(lv===2){/* plank cap + stubby wooden spikes */b.save().tr(0,y1,0);for(const z of [-.22,0,.22]){b.save().tr(0,0,z);b.box(.78,capH,.21,vr(P.lwood,.08));b.restore();}b.restore();
    for(const [x,z] of [[-.18,-.18],[.18,.18],[.18,-.18],[-.18,.18]]){b.save().tr(x,h,z);b.cyl(.06,0,.16,P.wood,5);b.restore();}
    b.save().tr(.36,.15,.1);mossX(b,.2);b.restore();}
   else{b.save().tr(0,y1,0);b.cbox(.78,capH,.78,sh(sc,1.04),.03);b.restore();}
   if(lv===3){/* corner merlons */for(const [x,z] of [[-.23,-.23],[.23,-.23],[-.23,.23],[.23,.23]]){b.save().tr(x,h,z);b.cbox(.28,.22,.28,stoneC(sc),.035);b.restore();}b.save().tr(.23,h+.22,-.23);mossTop(b,.18);b.restore();b.save().rotY(-PI/2).tr(.37,.12,.1);ivyX(b,.6);b.restore();}
   if(lv>=4){for(const f of [.32,.68]){b.box(.71,.06,.71,P.iron,{y:y1*f});for(const [x,z] of [[.355,0],[0,.355],[.355,.24],[.24,.355],[.355,-.24],[-.24,.355]]){b.save().tr(x,y1*f+.005,z);b.box(.035,.05,.035,lv>=5?P.gold:P.iron2);b.restore();}}}
   if(lv===4){b.fbox(.62,.62,.48,.48,.1,P.iron,{y:h,top:P.iron2});for(const [x,z] of [[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17],[0,0]])spike(b,x,z,h+.1,x||z?'#8a909c':'#b0b6c0');}
   if(lv===5){b.fbox(.62,.62,.2,.2,.16,sc,{y:h,top:sc});b.cyl(.12,.1,.05,P.gold,8,{y:h+.16});b.cyl(.05,.07,.14,P.gold,6,{y:h+.21});b.sphere(.1,P.gold,8,{cy:h+.42});b.cyl(.05,0,.18,P.gold,5,{y:h+.5});
    for(const [x,z] of [[.39,0],[0,.39]]){b.save().tr(x,y1-.08,z).rotY(x?0:-PI/2);b.box(.02,.12,.12,P.gold);b.restore();}}
   if(lv===6){b.fbox(.62,.62,.34,.34,.12,'#6a5a8c',{y:h,top:'#7e6aa6'});
    b.save().tr(0,h+.12,0);b.fbox(.24,.2,.12,.1,.36,'#5a4f78',{top:'#6a5f88'});b.save().tr(0,.36,0);b.fbox(.12,.1,0,0,.1,'#5a4f78');b.restore();
    for(const [x,z,ry] of [[.1,0,0],[0,.12,-PI/2]]){b.save().tr(x,0,z).rotY(ry);glyph(b,0,.06,.2);b.restore();}b.restore();
    for(const [x,z,ry] of [[.36,0,0],[0,.36,-PI/2]]){b.save().tr(x,y1*.5,z).rotY(ry);rune(b,.18);b.restore();}
    for(const [x,z] of [[-.25,.25],[.25,-.25]]){b.save().tr(x,h+.12,z);b.cyl(.04,0,.14,'#e48cf5',4,{em:.8});b.restore();}}
  }
 });
 const ch=h*.8,d=.44;
 const conn=G3.build(b=>{
  if(lv===1){
   b.save().tr(.5,0,0);b.box(1,.04,.5,P.dirt);b.restore();
   for(let i=0;i<7;i++){const x=.14+i*.12;stake(b,x,(i%2)*.04-.02,.085,ch-(i%2)*.07,vr(P.wood,.09));}
   for(const yy of [.16,.42])for(const z of [-.12,.12]){b.save().tr(.5,yy,z);b.box(1,.05,.04,P.dwood);b.restore();}
  }else{
   b.save().tr(.5,0,0);b.cbox(1,.08,d+.06,t.mortar,.02);b.box(1,ch-.08,d-.04,lv===2?'#7a6e5c':t.mortar,{y:.08});b.restore();
   const capH=lv===2?.06:.08,y1=ch-capH,rows=Math.max(2,Math.round((y1-.08)/.2)),rh=(y1-.08)/rows,bl=.25;
   for(let r=0;r<rows;r++){const y=.08+r*rh+.01,st=r%2?-bl/2:0;
    for(let x=st;x<1;x+=bl){const a=Math.max(0,x),c=Math.min(1,x+bl);if(c-a<.05)continue;b.save().tr((a+c)/2,y,0);b.cbox(c-a-.02,rh-.025,d,brick(),.02);b.restore();}}
   if(lv===2){b.save().tr(.5,y1,0);b.box(1,capH,d+.08,vr(P.lwood,.06));b.restore();for(const x of [.3,.7]){b.save().tr(x,ch,0);b.cyl(.05,0,.13,P.wood,5);b.restore();}}
   else{b.save().tr(.5,y1,0);b.cbox(1,capH,d+.06,sh(sc,1.04),.025);b.restore();}
   if(lv===3){b.save().tr(.5,ch,0);b.cbox(.28,.2,d,stoneC(sc),.035);b.restore();}
   if(lv>=4){b.save().tr(.5,y1*.5,0);b.box(1,.05,d+.02,P.iron);b.restore();for(const x of [.2,.5,.8]){b.save().tr(x,y1*.5+.005,d/2+.01);b.box(.04,.04,.02,lv>=5?P.gold:P.iron2);b.restore();}}
   if(lv===4){b.save().tr(.5,ch,0);b.box(1,.05,.16,P.iron);b.restore();for(const x of [.25,.5,.75])spike(b,x,0,ch+.05,'#8a909c');}
   if(lv===5){b.save().tr(.5,ch-.02,0);b.box(1,.025,d+.07,P.gold);b.restore();b.save().tr(.5,ch,0);b.cbox(.22,.1,.22,sc,.03);b.sphere(.06,P.gold,6,{cy:.16});b.restore();}
   if(lv===6){b.save().tr(.5,y1*.5+.06,d/2+.012);b.box(.3,.04,.01,P.mana,{em:.85});b.restore();
    b.save().tr(.5,ch,0);b.cbox(.2,.14,.2,'#5a4f78',.03);glyph(b,.1,.02,.09);b.cyl(.045,0,.12,'#e48cf5',4,{y:.14,em:.8});b.restore();}
  }
 });
 return{post,conn};
};
})();
