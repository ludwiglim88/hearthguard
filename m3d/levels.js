/* Hearthguard: legendary building levels (Castle and buildings 7-10; traps and special buildings 4-5).
   Wraps the HB3D.* model functions: builds the highest hand-made level, then adds a consistent "legendary" set:
     tier 1 (lv7)  obsidian trim: dark plinth around the footprint, corner spikes, stone tinted toward obsidian
     tier 2 (lv8)  teal runes: glowing rune marks on the plinth, violet accents swapped to teal
     tier 3 (lv9)  floating crystal shards and a gold crown hovering above (part "lvx", spun by the renderer)
     tier 4 (lv10) flame-white aura ring on the ground, brighter emissives
   Each step adds a few hundred triangles at most (well under +1,200 in total). Load after the other m3d scripts. */
(function(){
'use strict';
const H=window.HB3D,G=window.G3;if(!H||!G||!G.Builder)return;
/* hand-made max level per type; types with a 3-level base (traps, specials) map lv4 to tier 2 and lv5 to tier 4 */
const BASE={townhall:6,cannon:6,archer:6,mortar:6,arcane:6,wall:6,barracks:6,guardpost:6,altar:6,goldmine:6,manapump:6,
 bombtrap:3,springtrap:3,market:3,lighthouse:3,shrine:3};
const tierOf=(t,lv)=>{const b=BASE[t];if(lv<=b)return 0;return b===3?(lv===4?2:4):Math.min(4,lv-b);};
const OBS='#262130',OBS2='#3b3448',OBS3='#4a4158',TEAL='#3ff0d8',GOLD='#f2c230',GOLD2='#c9971e',FLAME='#fff4d6',FLAME2='#ffc861';
const rgb=G.rgb;
/* ---------- mesh helpers ---------- */
function srcOf(m){if(!m)return null;if(m.src&&m.src.p)return{P:m.src.p,N:m.src.n,C:m.src.c,E:m.src.e};if(m.b)return m.b;return null;}
function bnd(m){const s=srcOf(m);const o={x0:1e9,x1:-1e9,y0:1e9,y1:-1e9,z0:1e9,z1:-1e9};if(!s)return null;const P=s.P;
 for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];if(x<o.x0)o.x0=x;if(x>o.x1)o.x1=x;if(y<o.y0)o.y0=y;if(y>o.y1)o.y1=y;if(z<o.z0)o.z0=z;if(z>o.z1)o.z1=z;}return o;}
const hsl=(r,g,b)=>{const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0;if(d>1e-6){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360;}return{h,s:d,l};};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const OB=rgb('#2c2638'),TL=rgb('#27c9b4');
/* recolour a mesh for the tier and append extra geometry; returns a new mesh */
function remake(m,tier,extra){const s=srcOf(m);if(!s)return m;const b=new G.Builder();
 b.P=Array.from(s.P);b.N=Array.from(s.N);const C=Array.from(s.C),E=Array.from(s.E);
 for(let v=0;v<E.length;v++){const i=v*3;let c=[C[i],C[i+1],C[i+2]];const q=hsl(c[0],c[1],c[2]);
  /* obsidian: grey stone darkens toward a cool purple-black */
  if(E[v]<.05&&q.s<.13&&q.l>.3&&q.l<.9)c=mix(c,OB,tier>=4?.42:.34);
  /* runes: violet accents become teal from tier 2 */
  if(tier>=2&&q.s>.2&&q.h>250&&q.h<320)c=mix(c,TL,.8);
  /* flame: every glow burns brighter at tier 4 */
  if(tier>=4&&E[v]>.05)E[v]=Math.min(1,E[v]*1.25+.12);
  C[i]=c[0];C[i+1]=c[1];C[i+2]=c[2];}
 b.C=C;b.E=E;if(extra)extra(b);return G.mesh(b);}
/* octahedral shard, centred, long axis Y */
function shard(b,x,y,z,r,h,col,em){const t=[0,h,0],d=[0,-h*.7,0],q=[[r,0,0],[0,0,r],[-r,0,0],[0,0,-r]];b.save().tr(x,y,z);
 for(let i=0;i<4;i++){const a=q[i],c=q[(i+1)%4];b.tri(a,t,c,col,em);b.tri(c,d,a,col,em);}b.restore();}
/* obsidian plinth along the footprint edges, with corner spikes (tier 1) and rune marks (tier 2) */
function plinth(b,hx,hz,tier,small){const th=small?.07:.13,h=small?.1:.24;
 for(let k=0;k<4;k++){b.save().rotY(k*Math.PI/2);const L=(k%2?hz:hx),D=(k%2?hx:hz);
  b.save().tr(0,0,D);b.box(L*2+th,h,th,OBS,{top:OBS3});b.restore();
  if(tier>=2){const n=small?1:3;for(let i=0;i<n;i++){const u=n===1?0:(i-(n-1)/2)*L*.55;b.save().tr(u,h*.5,D+th/2+.006);
   b.quad([-.05,-.035,0],[.05,-.035,0],[.05,.035,0],[-.05,.035,0],TEAL,.95);b.quad([-.012,-.06,0],[.012,-.06,0],[.012,.06,0],[-.012,.06,0],TEAL,.95);b.restore();}}
  b.restore();}
 if(!small)for(const [x,z] of [[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]]){b.save().tr(x,0,z);b.cyl(.13,.0,.6,OBS2,4,{rot:Math.PI/4});
  if(tier>=2){b.save().tr(0,.62,0);shard(b,0,.08,0,.06,.11,TEAL,.95);b.restore();}b.restore();}}
/* flame-white aura ring on the ground (tier 4) */
function aura(b,R,small){const n=small?12:28,w=small?.05:.1;for(let i=0;i<n;i++){const a0=i/n*Math.PI*2,a1=(i+1)/n*Math.PI*2,r0=R-w,r1=R+w,y=.035;
  b.quad([Math.cos(a0)*r0,y,Math.sin(a0)*r0],[Math.cos(a0)*r1,y,Math.sin(a0)*r1],[Math.cos(a1)*r1,y,Math.sin(a1)*r1],[Math.cos(a1)*r0,y,Math.sin(a1)*r0],FLAME,1);}
 if(!small)for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;b.save().tr(Math.cos(a)*R,.03,Math.sin(a)*R);b.cyl(.08,0,.3+(i%2)*.16,i%2?FLAME:FLAME2,4,{em:1,rot:a});b.restore();}}
/* floating crown + orbiting crystal shards (tier 3+), built as a separate part so it can spin */
function floaters(top,R,tier){return G.build(b=>{const cy=top+.4,cr=.3;
 b.save().tr(0,cy,0);b.cyl(cr,cr*1.12,.1,GOLD,10,{open:1});b.cyl(cr*1.12,cr*1.12,.03,GOLD2,10,{y:.1,open:1});
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2;b.save().tr(Math.cos(a)*cr*1.06,.1,Math.sin(a)*cr*1.06);b.cyl(.055,0,.2,GOLD,4);if(i%2===0){b.tr(0,.21,0);b.sphere(.04,tier>=4?FLAME:'#e0304a',4,{em:.8});}b.restore();}
 b.restore();
 const n=3;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+.4;shard(b,Math.cos(a)*R,top*.62+.25+(i%2)*.2,Math.sin(a)*R,.11,.3,tier>=4?(i===1?FLAME2:FLAME):i===1?'#8ef7ff':TEAL,tier>=4?1:.75);}});}
/* ---------- wrapper ---------- */
function legend(t,lv,orig){const tier=tierOf(t,lv),m=orig(BASE[t]);if(!tier||!m)return m;const o=Object.assign({},m);
 if(t==='wall'){const B=bnd(m.post);if(!B)return m;const hx=(B.x1-B.x0)/2,hz=(B.z1-B.z0)/2,top=B.y1;
  o.post=remake(m.post,tier,b=>{plinth(b,hx+.02,hz+.02,tier,1);
   if(tier>=3)for(const [x,z] of [[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]]){b.save().tr(x+.02*Math.sign(x),.1,z+.02*Math.sign(z));b.cyl(.05,0,.2,GOLD,4,{rot:Math.PI/4});b.restore();}
   if(tier>=4)aura(b,Math.max(hx,hz)*1.25,1);});
  if(m.conn)o.conn=remake(m.conn,tier);return o;}
 const B=bnd(m.base);if(!B)return m;
 const trap=BASE[t]===3&&(t==='bombtrap'||t==='springtrap');
 const hx=Math.min((B.x1-B.x0)/2,1.9),hz=Math.min((B.z1-B.z0)/2,1.9);
 /* height of the whole model: base plus the moving parts at their offsets */
 let top=B.y1;for(const [k,ky] of [['turret','turretY'],['top','topY'],['tube','tubeY'],['crystal','crystalY'],['spin','spinY']]){if(m[k]){const b2=bnd(m[k]);if(b2)top=Math.max(top,(m[ky]||0)+b2.y1);}}
 if(m.flagPos&&m.flag){const b2=bnd(m.flag);top=Math.max(top,m.flagPos[1]+(b2?b2.y1:0));}
 o.base=remake(m.base,tier,b=>{if(trap){if(tier>=2)b.cyl(.42,.42,.02,TEAL,8,{em:.7,y:.02});if(tier>=4)aura(b,.48,1);return;}
  plinth(b,hx+.04,hz+.04,tier,0);if(tier>=4)aura(b,Math.max(hx,hz)*1.1+.04,0);});
 for(const k of ['turret','top','tube','crystal','spin','flag','wheel','plate'])if(m[k]&&m[k].n)o[k]=remake(m[k],tier);
 if(tier>=3&&!trap)o.lvx=floaters(top,Math.max(hx,hz)*.95,tier);
 o.legend=tier;return o;}
for(const t of Object.keys(BASE)){const f=H[t];if(typeof f!=='function'||f.__lv)continue;
 const w=function(lv){lv=Math.max(1,Math.round(+lv)||1);return lv>BASE[t]?legend(t,lv,f):f(lv);};w.__lv=1;w.orig=f;H[t]=w;}
H.legendTier=tierOf;
})();
