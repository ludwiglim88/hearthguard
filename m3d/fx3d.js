/* FX3D — pooled 3D particle / VFX module for Hearthguard (G3 renderer).
   World units = tiles, Y up. Call FX3D.init() after G3.init(); FX3D.update(dt) every tick;
   FX3D.draw(G3, G3.M4) between G3.begin and G3.end (after the scene so translucent FX sort last). */
(function(){
'use strict';
const TAU=Math.PI*2,MAXP=400,MAXD=24;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0];
const VIEW=[.6124,.5,.6124];
let G=null,ME=null,ready=false,T=0;
function col4(c,a){if(c&&c.length===4&&typeof c!=='string')return[c[0],c[1],c[2],c[3]];const k=G.rgb(c||'#ffffff');return[k[0],k[1],k[2],a==null?1:a];}

/* ---------------- meshes (built once) ---------------- */
function buildMeshes(){const B=G.build;const m={};
 const ring=(b,r0,r1,n,col,em)=>{for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU,c0=Math.cos(a0),s0=Math.sin(a0),c1=Math.cos(a1),s1=Math.sin(a1);b.quad([c0*r0,0,s0*r0],[c0*r1,0,s0*r1],[c1*r1,0,s1*r1],[c1*r0,0,s1*r0],col,em);}};
 // soft cartoon puff: 3 merged low-poly balls (unit radius ~1)
 const puff=(col,em)=>B(b=>{b.sphere(.8,col,8,{cy:0,em});b.sphere(.55,col,6,{cy:.38,em});b.save().tr(.45,-.1,.2);b.sphere(.5,col,6,{cy:0,em});b.restore();b.save().tr(-.35,-.05,-.3);b.sphere(.5,col,6,{cy:0,em});b.restore();}); // ~120 tris: puffs are soft & translucent, faceting doesn't read
 m.smoke=puff('#e9e3db',.32);m.smokeD=puff('#7d756e',.22);m.dust=puff('#f3e4c4',.45);m.dustD=puff('#dcc398',.38);
 m.ball=B(b=>b.sphere(1,'#ffffff',8,{cy:0}));                 // shaded white ball (tinted)
 m.fire=B(b=>{b.sphere(1,'#ff5a12',7,{cy:0,em:.8});});
 m.fireY=B(b=>{b.sphere(1,'#ffa318',7,{cy:0,em:.85});});
 m.glow=B(b=>b.sphere(1,'#ffffff',8,{cy:0,em:1}));             // pure emissive (tint = colour)
 m.gem=B(b=>b.sphere(1,'#ffffff',4,{cy:0,em:1}));              // octahedron sparkle
 m.spark=B(b=>b.box(1,1,1,'#ffffff',{y:-.5,em:1}));            // unit cube centred, stretched along X
 m.ring=B(b=>ring(b,.74,1,40,'#ffffff',1));
 m.ringThin=B(b=>ring(b,.88,1,48,'#ffffff',1));
 m.wall=B(b=>b.cyl(1,1,1,'#ffffff',32,{open:1,em:1}));       // open tube for shock walls / light column
 m.cone=B(b=>b.cyl(1,0,1,'#ffffff',24,{open:1,em:1}));
 m.disc=B(b=>{const n=32;for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU;b.tri([0,0,0],[Math.cos(a0),0,Math.sin(a0)],[Math.cos(a1),0,Math.sin(a1)],'#ffffff',1);}});
 m.scorch=[0,1,2].map(()=>B(b=>{const n=18,R=[];for(let i=0;i<n;i++)R.push(rnd(.7,1.05));for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU,r0=R[i],r1=R[(i+1)%n];b.tri([0,0,0],[Math.cos(a0)*r0,0,Math.sin(a0)*r0],[Math.cos(a1)*r1,0,Math.sin(a1)*r1],'#ffffff',1);}
  for(let k=0;k<5;k++){const a=rnd(0,TAU),d=rnd(.9,1.35),r=rnd(.12,.22),cx=Math.cos(a)*d,cz=Math.sin(a)*d;for(let i=0;i<8;i++){const a0=i/8*TAU,a1=(i+1)/8*TAU;b.tri([cx,0,cz],[cx+Math.cos(a0)*r,0,cz+Math.sin(a0)*r],[cx+Math.cos(a1)*r,0,cz+Math.sin(a1)*r],'#ffffff',1);}}}));
 // muzzle flash: cone along +X with a little star
 m.muzzle=B(b=>{b.save().rotZ(-Math.PI/2);b.cyl(.38,0,1,'#ffe27a',7,{em:1});b.restore();b.save().rotZ(-Math.PI/2);b.cyl(.2,0,.6,'#fffbe0',6,{em:1,y:-.05});b.restore();
  for(let i=0;i<4;i++){b.save().rotX(i*Math.PI/2+.4).rotZ(-Math.PI/2+.9);b.cyl(.09,0,.55,'#ffc040',4,{em:1});b.restore();}});
 // debris chunks
 const chunk=(c1,c2)=>B(b=>{b.save().rotY(rnd(0,1)).rotX(rnd(-.3,.3));b.cbox(1,.75,.85,c1,.14,{y:-.37,top:c2});b.restore();});
 m.chunks=[chunk('#a9a59b','#bdb9ae'),chunk('#8f8b82','#a29e95'),chunk('#a8743f','#bf8a50'),chunk('#6f6b64','#837f77')];
 m.plank=B(b=>{b.box(1.6,.32,.5,'#a8743f',{y:-.16,top:'#bf8a50'});});
 // heal plus
 m.plus=B(b=>{b.box(1,.34,.34,'#7dff8a',{y:-.17,em:.75});b.box(.34,1,.34,'#7dff8a',{y:-.5,em:.75});b.box(.34,.34,1,'#7dff8a',{y:-.17,em:.75});});
 // coin & mana drop
 m.coin=B(b=>{b.save().rotX(Math.PI/2);b.cyl(1,1,.28,'#e0a81e',12,{y:-.14,top:'#ffd84a',em:.25});b.restore();b.save().rotX(Math.PI/2);b.cyl(.55,.55,.3,'#f7d24a',10,{y:-.15,top:'#ffe98a',em:.3});b.restore();});
 m.drop=B(b=>{b.sphere(.7,'#e256e6',8,{cy:0,em:.55});b.cyl(.62,0,1.1,'#e256e6',8,{y:.18,em:.55});b.save().tr(-.22,.15,.42);b.sphere(.2,'#ffd8ff',5,{cy:0,em:1});b.restore();});
 const CC=['#ffd23a','#ff6a8a','#6ad1ff','#8fdc55','#ffffff','#c88aff'];
 m.confetti=CC.map(c=>B(b=>{b.box(1,.18,.6,c,{y:-.09,em:.25});}));
 m.star=B(b=>{for(let i=0;i<4;i++){b.save().rotZ(i*Math.PI/2);b.cyl(.28,0,1,'#ffffff',4,{em:1});b.restore();}b.save().rotX(Math.PI/2);b.cyl(.28,0,1,'#ffffff',4,{em:1});b.restore();b.save().rotX(-Math.PI/2);b.cyl(.28,0,1,'#ffffff',4,{em:1});b.restore();});
 // lightning bolts: jagged cross-ribbon from y=0 to y=H with branches
 const ribbon=(b,A,C,w,col)=>{b.quad([A[0]-w,A[1],A[2]],[A[0]+w,A[1],A[2]],[C[0]+w,C[1],C[2]],[C[0]-w,C[1],C[2]],col,1);b.quad([A[0],A[1],A[2]-w],[A[0],A[1],A[2]+w],[C[0],C[1],C[2]+w],[C[0],C[1],C[2]-w],col,1);};
 const boltPts=(H,n,jit)=>{const P=[[0,0,0]];for(let i=1;i<=n;i++){const y=H*i/n,k=i===n?0:jit*(.4+.6*Math.min(1,i/3));P.push([rnd(-k,k),y,rnd(-k,k)]);}return P;};
 const bolt=(w,col,seed)=>{return(b)=>{const P=seed.P;for(let i=0;i<P.length-1;i++)ribbon(b,P[i],P[i+1],w*(1-i/P.length*.5),col);for(const br of seed.br)for(let i=0;i<br.length-1;i++)ribbon(b,br[i],br[i+1],w*.6,col);};};
 m.bolts=[];for(let v=0;v<4;v++){const P=boltPts(14,11,.55),br=[];for(let k=0;k<2;k++){const s=2+((Math.random()*6)|0),o=P[s],q=[o];let p=o;const dx=rnd(-1,1),dz=rnd(-1,1);for(let j=0;j<3;j++){p=[p[0]+dx*.5+rnd(-.25,.25),p[1]-rnd(.6,1),p[2]+dz*.5+rnd(-.25,.25)];q.push(p);}br.push(q);}
  const seed={P,br};m.bolts.push({core:B(bolt(.07,'#ffffff',seed)),glow:B(bolt(.2,'#bfe2ff',seed))});}
 return m;}

/* ---------------- extra meshes (action FX) ---------------- */
const NIGHT=new Map();
function buildMeshes2(m){const B=G.build;
 // melee swing crescent in the XZ plane, centred on +X, radius 1; thick toward the leading (+angle) end
 const cres=(A,wmax,lead)=>B(b=>{const n=18,P=[];for(let i=0;i<=n;i++){const t=i/n,a=-A+2*A*t,w=wmax*Math.pow(Math.sin(Math.PI*t),.6)*(lead+(1-lead)*t);P.push([Math.cos(a),-Math.sin(a),w]);}
  for(let i=0;i<n;i++){const [c0,s0,w0]=P[i],[c1,s1,w1]=P[i+1];b.quad([c0*(1-w0),0,s0*(1-w0)],[c0,0,s0],[c1,0,s1],[c1*(1-w1),0,s1*(1-w1)],'#ffffff',1);}});
 m.slash=cres(1.35,.58,.25);m.slashCore=cres(1.2,.2,.2);
 // arrow along +X (real size, ~0.55 tiles)
 m.arrow=B(b=>{b.box(.46,.035,.035,'#8a5a2e',{y:-.0175});b.save().tr(.23,0,0).rotZ(-Math.PI/2);b.cyl(.055,0,.14,'#d6dae2',4,{em:.25});b.restore();
  for(const sg of[1,-1]){b.quad([-.23,0,0],[-.1,0,0],[-.13,.0,.075*sg],[-.25,0,.08*sg],'#e8e0d0',.2);b.quad([-.23,0,0],[-.1,0,0],[-.13,.075*sg,0],[-.25,.08*sg,0],'#c8322a',.2);}});
 // stone shard (pyramid) for slams
 m.shard=[0,1].map(k=>B(b=>{b.fbox(.5,.42,0,0,1,k?'#8f8b82':'#a9a59b',{sides:k?['#8f8b82','#7a766e','#a29e95','#8f8b82']:['#a9a59b','#938f86','#bdb9ae','#a9a59b']});}));
 // spring trap: coil + wooden pad (height 1)
 m.spring=B(b=>{for(let i=0;i<6;i++){b.save().tr(i%2?.04:-.04,i*.14,0);b.cyl(.3,.3,.07,i%2?'#b7bcc6':'#8d939e',10,{y:.03,top:'#d7dbe2'});b.restore();}
  b.cbox(.9,.12,.9,'#a8743f',.04,{y:.86,top:'#c58a4a'});b.box(.5,.03,.08,'#7a4f2a',{y:.985});b.box(.08,.03,.5,'#7a4f2a',{y:.985});});
 // butterfly: body along X, wings in XZ (flap by scaling Z)
 const bfly=(c1,c2)=>B(b=>{b.box(.22,.05,.05,'#4a3424',{y:-.025});
  for(const sg of[1,-1]){b.quad([-.02,0,0],[.14,0,.03*sg],[.16,0,.3*sg],[-.04,0,.26*sg],c1,.35);b.quad([-.02,0,0],[-.12,0,.04*sg],[-.16,0,.2*sg],[-.04,0,.22*sg],c2,.35);}});
 m.bfly=[bfly('#ff9a2a','#ffd23a'),bfly('#6ad1ff','#c88aff'),bfly('#ff6a8a','#ffe0f0')];
 // leaves (flat diamonds)
 m.leaf=['#8fdc55','#5fb83a','#f2a83a','#d8c04a'].map(c=>B(b=>{b.quad([-1,0,0],[0,0,-.45],[1,0,0],[0,0,.45],c,.3);b.box(1.2,.04,.06,'#6b8a2a',{y:-.02});}));
 // little ghost soul: round head + tapering tail (emissive, tinted)
 m.soul=B(b=>{b.sphere(1,'#ffffff',8,{cy:0,em:1});b.save().rotX(Math.PI);b.cyl(.9,0,1.6,'#ffffff',8,{y:0,em:1});b.restore();});
 // gem (violet) collect pickup
 m.gemC=B(b=>{b.sphere(1,'#b78af7',4,{cy:0,em:.6,sy:1.4});});
 // night colours for light puffs (stop them glowing white in the dark)
 NIGHT.set(m.smoke,[.40,.43,.56]);NIGHT.set(m.smokeD,[.22,.24,.33]);NIGHT.set(m.dust,[.42,.42,.52]);NIGHT.set(m.dustD,[.34,.33,.42]);
 for(const c of m.chunks)NIGHT.set(c,[.3,.32,.42]);NIGHT.set(m.plank,[.3,.27,.32]);for(const c of m.shard)NIGHT.set(c,[.34,.35,.46]);
 for(const c of m.leaf)NIGHT.set(c,[.2,.3,.3]);for(const c of m.bfly)NIGHT.set(c,[.3,.3,.45]);
 return m;}

/* ---------------- pools ---------------- */
function mkP(){return{on:0,mesh:null,M:new Float32Array(16),o:{alpha:1,tint:new Float32Array(4),noCast:1}};}
const pool=[];for(let i=0;i<MAXP;i++)pool.push(mkP());
const decals=[];for(let i=0;i<MAXD;i++)decals.push(mkP());
let cur=0,dcur=0,live=0;
function reset(p,mesh){p.on=1;p.mesh=mesh;p.x=p.y=p.z=0;p.vx=p.vy=p.vz=0;p.g=0;p.drag=0;p.t=0;p.life=1;p.size=1;p.sx=p.sy=p.sz=1;p.sp=0;p.grow=0;p.s1=1;
 p.ry=0;p.rx=0;p.rz=0;p.vry=0;p.vrx=0;p.vrz=0;p.af=0;p.a0=1;p.tc=null;p.tc1=null;p.tcd=0;p.tcs=1;p.bounce=-1;p.rad=0;p.stretch=0;p.ground=0;p.flick=0;p.layer=1;p.fade=.3;p.follow=null;p.tick=null;p.onEnd=null;p.keep=0;p.amb=0;
 const t=p.o.tint;t[0]=t[1]=t[2]=t[3]=0;return p;}
function spawn(mesh){if(live<(FX3D.cap||MAXP))for(let n=0;n<MAXP;n++){const i=(cur+n)%MAXP;if(!pool[i].on){cur=(i+1)%MAXP;live++;return reset(pool[i],mesh);}}
 // full: recycle the oldest-relative particle near the cursor
 let best=cur,bu=-1;for(let n=0;n<48;n++){const i=(cur+n)%MAXP,p=pool[i];if(p.keep)continue;const u=p.t/p.life;if(u>bu){bu=u;best=i;}}if(pool[best].onEnd)pool[best].onEnd=null;cur=(best+1)%MAXP;return reset(pool[best],mesh);}
function spawnDecal(mesh){const p=reset(decals[dcur],mesh);dcur=(dcur+1)%MAXD;p.layer=0;return p;}

/* ---------------- matrix compose: T * Ry * Rz * Rx * S ---------------- */
function compose(o,x,y,z,ry,rz,rx,sx,sy,sz){
 const cy=Math.cos(ry),sy_=Math.sin(ry),cz=Math.cos(rz),sz_=Math.sin(rz),cx=Math.cos(rx),sx_=Math.sin(rx);
 // Ry rows [cy,0,sy_],[0,1,0],[-sy_,0,cy]; Rz rows [cz,-sz_,0],[sz_,cz,0],[0,0,1]; Rx rows [1,0,0],[0,cx,-sx_],[0,sx_,cx]
 const a00=cy*cz,a01=-cy*sz_,a02=sy_,a10=sz_,a11=cz,a12=0,a20=-sy_*cz,a21=sy_*sz_,a22=cy; // Ry*Rz
 const b00=a00,b01=a01*cx+a02*sx_,b02=-a01*sx_+a02*cx,b10=a10,b11=a11*cx+a12*sx_,b12=-a11*sx_+a12*cx,b20=a20,b21=a21*cx+a22*sx_,b22=-a21*sx_+a22*cx;
 o[0]=b00*sx;o[1]=b10*sx;o[2]=b20*sx;o[3]=0;o[4]=b01*sy;o[5]=b11*sy;o[6]=b21*sy;o[7]=0;o[8]=b02*sz;o[9]=b12*sz;o[10]=b22*sz;o[11]=0;o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o;}

/* ---------------- update ---------------- */
let shakeAcc=0,flashAcc=0;
function step(p,dt){p.t+=dt;if(p.t<0)return;if(p.t>=p.life){p.on=0;if(p.onEnd){const f=p.onEnd;p.onEnd=null;f(p);}return;}
 if(p.follow){p.follow(p,dt);return;}
 p.vy+=p.g*dt;if(p.drag){const k=Math.exp(-p.drag*dt);p.vx*=k;p.vz*=k;if(p.drag>0&&!p.g)p.vy*=k;}
 p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.ry+=p.vry*dt;p.rx+=p.vrx*dt;p.rz+=p.vrz*dt;
 if(p.bounce>=0&&p.y<p.rad){p.y=p.rad;if(p.vy<0){p.vy=-p.vy*p.bounce;p.vx*=.6;p.vz*=.6;p.vrx*=.5;p.vry*=.5;p.vrz*=.5;if(p.vy<.6){p.vy=0;p.vrx=p.vrz=0;p.rx=Math.round(p.rx/Math.PI)*Math.PI;p.rz=Math.round(p.rz/Math.PI)*Math.PI;}}}if(p.tick)p.tick(p,dt);}
function update(dt){if(!ready)return;dt=Math.min(dt,.1);T+=dt;live=0;
 for(const p of pool)if(p.on){step(p,dt);if(p.on)live++;}for(const p of decals)if(p.on)step(p,dt);
 budget=0;shakeAcc*=Math.exp(-dt*6);flashAcc=Math.max(0,flashAcc-dt*4);}

/* ---------------- draw ---------------- */
const easeOut=u=>1-(1-u)*(1-u),easeBack=u=>{const c=1.9;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);};
function scaleOf(p,u){switch(p.sp){
 case 1:{const a=Math.min(1,u/.12),inn=a*(2-a);const out=u>1-p.fade?Math.max(0,(1-u)/p.fade):1;return p.size*inn*(1+p.grow*u)*(out*(2-out));} // puff: pop in, grow, shrink out
 case 2:return p.size+(p.s1-p.size)*easeOut(u);                    // eased grow (rings)
 case 3:return p.size*(1-u*u);                                      // shrink away
 case 4:{const k=Math.min(1,u/.15);return p.size*(k<1?easeBack(k):1)*(u>.75?(1-u)/.25:1);} // pop with overshoot, then shrink
 case 5:return p.size*(.6+.4*Math.min(1,u/.2))*(1-u*.4);              // flash
 default:return p.size;}}
function alphaOf(p,u){switch(p.af){
 case 1:return p.a0*(1-u);
 case 2:return p.a0*(u>1-p.fade?(1-u)/p.fade:1);
 case 3:return p.a0*(1-u)*(1-u);
 case 4:return p.a0*Math.min(1,u/.15)*(u>.6?(1-u)/.4:1);
 default:return p.a0;}}
const tlist=[],olist=[];
function prep(p){if(p.t<0)return false;const u=Math.min(.999,p.t/p.life),s=scaleOf(p,u);if(s<=.002)return false;
 let a=alphaOf(p,u);if(p.flick)a*=.55+.45*Math.sin(p.t*60+p.flick)*Math.sin(p.t*37+p.flick*2)+.25;a=Math.min(1,a);if(a<=.01)return false;
 const o=p.o;o.alpha=a>=.995?1:a;o.layer=p.layer;
 if(!p.tc){const t=o.tint;t[0]=t[1]=t[2]=t[3]=0;}
 if(p.tc){const t=o.tint;if(p.tc1){const k=Math.max(0,Math.min(1,(u-p.tcd)*p.tcs));for(let i=0;i<4;i++)t[i]=p.tc[i]+(p.tc1[i]-p.tc[i])*k;}else for(let i=0;i<4;i++)t[i]=p.tc[i];}
 if(FX3D.mood>0&&p.mesh===M.ball){const t=o.tint,k=FX3D.mood*.5;t[0]=t[0]*(1-k)+.2*k;t[1]=t[1]*(1-k)+.24*k;t[2]=t[2]*(1-k)+.4*k;t[3]=Math.max(t[3],k);}
 else if(FX3D.mood>0&&NIGHT.has(p.mesh)){const t=o.tint,k=FX3D.mood*.62,a=t[3],w=a+k,NC=NIGHT.get(p.mesh);for(let i=0;i<3;i++)t[i]=(t[i]*a+NC[i]*k)/w;t[3]=Math.min(1,Math.max(a,k));}
 let sx=s*p.sx,sy=s*p.sy,sz=s*p.sz,ry=p.ry,rz=p.rz;
 if(p.stretch){const sp=Math.hypot(p.vx,p.vy,p.vz);if(sp>.01){ry=Math.atan2(-p.vz,p.vx);rz=Math.asin(Math.max(-1,Math.min(1,p.vy/sp)));sx=s*Math.max(1,sp*p.stretch);}}
 compose(p.M,p.x,p.y,p.z,ry,rz,p.rx,sx,sy,sz);p.key=p.x*VIEW[0]+p.y*VIEW[1]+p.z*VIEW[2];return true;}
function draw(g3){if(!ready)return;g3=g3||G;tlist.length=0;olist.length=0;
 for(const p of decals)if(p.on&&prep(p))g3.add(p.mesh,p.M,p.o);              // ground decals first (translucent)
 for(const p of pool)if(p.on&&prep(p)){if(p.o.alpha<1)tlist.push(p);else olist.push(p);}
 for(const p of olist)g3.add(p.mesh,p.M,p.o);
 tlist.sort((a,b)=>(a.layer-b.layer)||(a.key-b.key));                        // back-to-front (no depth write)
 for(const p of tlist)g3.add(p.mesh,p.M,p.o);}

/* ---------------- helpers ---------------- */
function flash(x,y,z,r,col,life,a){const p=spawn(M.glow);p.x=x;p.y=y;p.z=z;p.size=r;p.sp=5;p.af=3;p.a0=a==null?.85:a;p.life=life||.15;p.tc=col4(col||'#fff6c8');p.layer=2;return p;}
function ring(x,z,r0,r1,col,life,a,mesh,y){const p=spawn(mesh||M.ring);p.x=x;p.y=y==null?.06:y;p.z=z;p.size=r0;p.s1=r1;p.sp=2;p.af=2;p.fade=.7;p.a0=a==null?.9:a;p.life=life;p.tc=col4(col);p.layer=0;return p;}
function scorch(x,z,r,life){const p=spawnDecal(pick(M.scorch));p.x=x;p.y=.035;p.z=z;p.ry=rnd(0,TAU);p.size=r;p.af=2;p.fade=.45;p.a0=.62;p.life=life||7;p.tc=[.17,.12,.08,1];return p;}
function puff(mesh,x,y,z,size,life){const p=spawn(mesh);p.x=x;p.y=y;p.z=z;p.size=size;p.sp=1;p.life=life;p.ry=rnd(0,TAU);p.rx=rnd(-.3,.3);return p;}
function sparkP(x,y,z,col,spd,life){const p=spawn(M.spark);const a=rnd(0,TAU),e=rnd(.15,1.2),v=spd*rnd(.6,1.2);p.x=x;p.y=y;p.z=z;p.vx=Math.cos(a)*Math.cos(e)*v;p.vz=Math.sin(a)*Math.cos(e)*v;p.vy=Math.sin(e)*v;
 p.g=-16;p.size=.085;p.sx=1;p.stretch=1.1;p.sp=3;p.life=life||rnd(.25,.45);p.tc=col;p.bounce=.35;p.rad=.03;p.layer=2;return p;}

/* ---------------- public effects ---------------- */
let M=null;
const FX3D={
 init(canvas){if(canvas)FX3D.fixBlend(canvas);if(ready)return true;G=window.G3;if(!G||!G.ok||!G.ok())return false;ME=G.M4;M=buildMeshes();buildMeshes2(M);FX3D.meshes=M;ready=true;return true;},
 update,draw,
 get count(){return live;},
 /* optional juice hooks for the 2D layer: read & add to camera shake / full-screen flash */
 takeShake(){const s=shakeAcc;shakeAcc=0;return s;},
 get screenFlash(){return Math.min(1,flashAcc);},
 /* G3 blends alpha with SRC_ALPHA/ONE_MINUS_SRC_ALPHA on the colour AND alpha channels, which punches holes in the
    canvas alpha wherever something translucent is drawn (the page/water shows through: FX look pale/blue).
    fixBlend(canvas) patches only that context instance so translucent draws keep destination alpha opaque. */
 fixBlend(canvas){const gl=canvas&&canvas.getContext&&canvas.getContext('webgl');if(!gl||gl.__fxBlend)return;gl.__fxBlend=1;
  gl.blendFunc=function(s,d){gl.blendFuncSeparate(s,d,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);};},
 clear(){AMB.last=-1;for(const p of pool){p.on=0;p.onEnd=null;}for(const p of decals)p.on=0;},

 explosion(x,z,size){if(!ready)return;size=Math.max(.3,Math.min(3,size||1));const s=size;
  flash(x,.45*s,z,.8*s,'#ffe89a',.12,.9);
  const core=spawn(M.fireY);core.x=x;core.y=.35*s;core.z=z;core.size=.6*s;core.sp=4;core.life=.32;core.tc=[1,.98,.85,0];core.tc1=[1,.45,.12,.35];core.tcs=1;
  const nf=Math.round(5+5*s);for(let i=0;i<nf;i++){const a=i/nf*TAU+rnd(-.3,.3),v=rnd(1.2,2.6)*s,p=spawn(Math.random()<.4?M.fireY:M.fire);
   p.x=x+Math.cos(a)*.15*s;p.y=.3*s;p.z=z+Math.sin(a)*.15*s;p.vx=Math.cos(a)*v;p.vz=Math.sin(a)*v;p.vy=rnd(1.4,3.2)*Math.sqrt(s);p.drag=3.2;p.g=1.2;
   p.size=rnd(.24,.34)*s;p.sp=1;p.grow=.6;p.fade=.35;p.life=rnd(.45,.7);p.ry=rnd(0,TAU);
   p.tc=[1,.95,.55,.3];p.tc1=[.4,.4,.42,.86];p.tcd=.22;p.tcs=3.2;}                     // hot yellow -> orange -> soot
  const ns=Math.round(4+3*s);for(let i=0;i<ns;i++){const a=rnd(0,TAU),r=rnd(.2,.7)*s,p=puff(Math.random()<.45?M.smokeD:M.smoke,x+Math.cos(a)*r,.4*s,z+Math.sin(a)*r,rnd(.24,.34)*s,rnd(1.1,1.7));
   p.t=-rnd(.12,.3);p.vx=Math.cos(a)*.6*s;p.vz=Math.sin(a)*.6*s;p.vy=rnd(1,1.8)*s;p.drag=1.6;p.grow=.9;p.fade=.45;p.vry=rnd(-1,1);}
  const nd=Math.round(4+4*s);for(let i=0;i<nd;i++){const a=rnd(0,TAU),v=rnd(1.5,3.4)*Math.sqrt(s),p=spawn(Math.random()<.2?M.plank:pick(M.chunks));
   p.x=x;p.y=.3;p.z=z;p.vx=Math.cos(a)*v;p.vz=Math.sin(a)*v;p.vy=rnd(4,7.5)*Math.sqrt(s);p.g=-22;p.size=rnd(.09,.16)*Math.sqrt(s);p.rad=p.size*.4;p.bounce=.4;
   p.vrx=rnd(-12,12);p.vrz=rnd(-12,12);p.vry=rnd(-6,6);p.sp=4;p.life=rnd(1.1,1.6);}
  for(let i=0;i<Math.round(6*s);i++)sparkP(x,.4*s,z,[1,.75,.3,1],rnd(4,8)*Math.sqrt(s));
  ring(x,z,.3*s,1.6*s,'#fff2c8',.38,.85);ring(x,z,.2*s,1.2*s,'#ffd890',.45,.45,M.wall,0).sy=.25/(s*1.2);
  scorch(x,z,.75*s,8);shakeAcc+=4*s;flashAcc=Math.max(flashAcc,.12*s);},

 dust(x,z,size){if(!ready)return;size=size||1;const n=Math.round(8+4*size);
  for(let i=0;i<n;i++){const a=i/n*TAU+rnd(-.15,.15),r=.35*size,v=rnd(1.6,2.4)*size,p=puff(Math.random()<.35?M.dustD:M.dust,x+Math.cos(a)*r,.12,z+Math.sin(a)*r,rnd(.2,.3)*Math.sqrt(size),rnd(.55,.85));
   p.vx=Math.cos(a)*v;p.vz=Math.sin(a)*v;p.vy=rnd(.4,.9);p.drag=3.5;p.grow=.8;p.fade=.5;}
  ring(x,z,.3*size,1.1*size,'#f4e6c8',.35,.5,M.ringThin);},

 smoke(x,y,z){if(!ready)return;const p=puff(Math.random()<.3?M.smokeD:M.smoke,x+rnd(-.05,.05),y,z+rnd(-.05,.05),rnd(.16,.22),rnd(1.8,2.4));
  p.vy=rnd(.7,1);p.vx=rnd(.1,.3);p.vz=rnd(-.15,.05);p.grow=1.6;p.fade=.5;p.vry=rnd(-.8,.8);return p;},

 sparks(x,y,z,color,count){if(!ready)return;const c=col4(color||'#ffe27a');count=count||8;
  for(let i=0;i<count;i++)sparkP(x,y,z,c,rnd(3,6));flash(x,y,z,.22,color||'#fff6c8',.08,.9);},

 muzzle(x,y,z,ang){if(!ready)return;const dx=Math.cos(ang),dz=-Math.sin(ang);
  const f=spawn(M.muzzle);f.x=x;f.y=y;f.z=z;f.ry=ang;f.rx=rnd(0,TAU);f.size=1.05;f.sx=1.15;f.sp=3;f.life=.11;
  flash(x,y,z,.2,'#fff3b0',.08,.95);
  for(let i=0;i<5;i++){const v=rnd(1.5,3.5),p=puff(M.smoke,x+dx*.3,y,z+dz*.3,rnd(.15,.22),rnd(.55,.9));p.vx=dx*v+rnd(-.4,.4);p.vz=dz*v+rnd(-.4,.4);p.vy=rnd(.2,.7);p.drag=4;p.grow=1.2;p.fade=.5;}
  for(let i=0;i<3;i++){const p=sparkP(x+dx*.2,y,z+dz*.2,[1,.85,.4,1],1,rnd(.15,.25));const v=rnd(4,7);p.vx=dx*v+rnd(-1.2,1.2);p.vz=dz*v+rnd(-1.2,1.2);p.vy=rnd(0,1.5);}},

 lightning(x,z){if(!ready)return;
  for(let k=0;k<3;k++){const b=pick(M.bolts),ry=rnd(0,TAU),dl=k*.07;
   const c=spawn(b.core);c.x=x;c.z=z;c.ry=ry;c.life=.32;c.t=-dl;c.af=1;c.a0=.99;c.flick=rnd(1,9);c.tc=[.92,.97,1,1];c.layer=3;
   const g=spawn(b.glow);g.x=x;g.z=z;g.ry=ry;g.life=.36;g.t=-dl;g.af=1;g.a0=.45;g.flick=c.flick;g.tc=[.55,.8,1,1];g.layer=2;}
  flash(x,.4,z,1.3,'#dff0ff',.22,.85);flash(x,6,z,.9,'#ffffff',.1,.4);
  ring(x,z,.2,2.2,'#bfe4ff',.4,.95);ring(x,z,.2,1.6,'#9fd0ff',.45,.4,M.wall,0).sy=.15;
  for(let i=0;i<14;i++)sparkP(x,.2,z,[.75,.9,1,1],rnd(4,8));
  for(let i=0;i<5;i++){const a=rnd(0,TAU),p=spawn(pick(M.chunks));p.x=x;p.y=.2;p.z=z;const v=rnd(1.5,3);p.vx=Math.cos(a)*v;p.vz=Math.sin(a)*v;p.vy=rnd(4,6);p.g=-22;p.size=rnd(.08,.12);p.rad=.04;p.bounce=.4;p.vrx=rnd(-10,10);p.vrz=rnd(-10,10);p.sp=4;p.life=1.1;}
  for(let i=0;i<4;i++){const p=puff(M.smokeD,x+rnd(-.3,.3),.2,z+rnd(-.3,.3),rnd(.2,.3),rnd(1,1.4));p.t=-.1;p.vy=rnd(.8,1.3);p.grow=1;p.fade=.5;}
  scorch(x,z,.9,8);shakeAcc+=6;flashAcc=1;},

 heal(x,z,r){if(!ready)return;r=r||2;
  const d=spawn(M.disc);d.x=x;d.y=.04;d.z=z;d.size=r;d.af=4;d.a0=.22;d.life=1.5;d.tc=col4('#5dff7a');d.layer=0;
  ring(x,z,r*.2,r,'#7dff8a',.5,.9);const rg=ring(x,z,r,r,'#9dffa8',1.5,.85);rg.af=4;
  const w=spawn(M.wall);w.x=x;w.y=0;w.z=z;w.size=r;w.sy=.35/r;w.af=4;w.a0=.35;w.life=1.5;w.tc=col4('#7dff8a');w.layer=1;
  const np=Math.round(5+r*2);for(let i=0;i<np;i++){const a=rnd(0,TAU),rr=Math.sqrt(Math.random())*r*.85,p=spawn(M.plus);p.x=x+Math.cos(a)*rr;p.y=rnd(.2,.6);p.z=z+Math.sin(a)*rr;
   p.vy=rnd(1,1.6);p.drag=.6;p.size=rnd(.2,.28);p.sp=4;p.life=rnd(1,1.4);p.t=-rnd(0,.5);p.vry=rnd(2,4);p.ry=rnd(0,TAU);p.tc=[.6,1,.65,.15];}
  for(let i=0;i<np*2;i++){const a=rnd(0,TAU),rr=Math.sqrt(Math.random())*r,p=spawn(M.gem);p.x=x+Math.cos(a)*rr;p.y=rnd(0,.4);p.z=z+Math.sin(a)*rr;
   p.vy=rnd(1.2,2.4);p.size=rnd(.04,.07);p.sp=4;p.life=rnd(.7,1.2);p.t=-rnd(0,.6);p.vry=6;p.tc=col4(Math.random()<.5?'#d8ffd0':'#7dff8a');}},

 coinBurst(x,y,z,kind){if(!ready)return;const mana=kind==='mana',n=mana?8:7;
  for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(.8,1.8),p=spawn(mana?M.drop:M.coin);p.x=x;p.y=y;p.z=z;p.vx=Math.cos(a)*v;p.vz=Math.sin(a)*v;p.vy=rnd(5,7);p.g=-20;
   p.size=mana?.15:.17;p.rad=mana?.1:.05;p.bounce=.45;p.sp=4;p.life=rnd(1,1.25);p.t=-i*.025;
   if(mana){p.vry=rnd(-4,4);}else{p.ry=rnd(0,TAU);p.vrx=rnd(10,16)*(Math.random()<.5?-1:1);}}
  for(let i=0;i<6;i++){const p=spawn(M.gem);const a=rnd(0,TAU);p.x=x;p.y=y;p.z=z;p.vx=Math.cos(a)*rnd(1,2);p.vz=Math.sin(a)*rnd(1,2);p.vy=rnd(2,4);p.drag=2;p.size=rnd(.05,.08);p.sp=4;p.life=.6;p.vry=8;p.tc=col4(mana?'#ffb8ff':'#fff2a0');}
  flash(x,y,z,.35,mana?'#ff9cff':'#fff0a0',.12,.7);},

 levelUp(x,z,s){if(!ready)return;s=s||2;const R=s*.5;
  const col=spawn(M.wall);col.x=x;col.y=0;col.z=z;col.size=R*.9;col.sy=7/(R*.9);col.af=4;col.a0=.4;col.life=1.3;col.tc=col4('#ffcf3a');col.layer=1;
  col.follow=(p)=>{const u=p.t/p.life;p.sx=p.sz=1-u*.35;};
  const inner=spawn(M.wall);inner.x=x;inner.z=z;inner.size=R*.5;inner.sy=8/(R*.5);inner.af=4;inner.a0=.6;inner.life=1.1;inner.tc=col4('#fff3c0');inner.layer=2;
  for(let k=0;k<3;k++){const p=ring(x,z,R*1.05,R*.8,'#ffe27a',.9,.9,M.ring,.1);p.t=-k*.18;p.vy=4.5;p.layer=2;}
  ring(x,z,R*.6,R*2.2,'#ffe27a',.5,.9);
  for(let i=0;i<36;i++){const a=rnd(0,TAU),v=rnd(1,2.8),p=spawn(pick(M.confetti));p.x=x+Math.cos(a)*R*.3;p.y=s*.6+rnd(0,.5);p.z=z+Math.sin(a)*R*.3;
   p.vx=Math.cos(a)*v;p.vz=Math.sin(a)*v;p.vy=rnd(5,8);p.g=-9;p.drag=1.8;p.size=rnd(.09,.13);p.sp=4;p.life=rnd(1.6,2.2);p.t=-rnd(0,.15);
   p.vrx=rnd(-9,9);p.vrz=rnd(-9,9);p.vry=rnd(-5,5);p.rx=rnd(0,TAU);p.bounce=.1;p.rad=.02;p.size*=1.5;}
  for(let i=0;i<10;i++){const a=rnd(0,TAU),p=spawn(M.star);p.x=x+Math.cos(a)*R*rnd(.3,1);p.y=rnd(.5,s);p.z=z+Math.sin(a)*R*rnd(.3,1);p.vy=rnd(1.5,2.5);p.size=rnd(.1,.16);p.sp=4;p.life=rnd(.8,1.2);p.t=-rnd(0,.5);p.vry=5;p.tc=col4(Math.random()<.5?'#fff6c8':'#ffd23a');}
  flash(x,s*.5,z,R*1.2,'#fff6c8',.2,.6);},

 shockwave(x,z,r,color){if(!ready)return;r=r||2;color=color||'#ffffff';
  ring(x,z,r*.15,r,color,.45,.95);const w=ring(x,z,r*.12,r*.92,color,.5,.45,M.wall,0);w.sy=.3/(r*.92);},

 /* Building growth: returns a Y-scale in 0..1 for a building whose b.busy={to,end,dur} with b.lv===0 (new construction),
    plus a short squash-pop the first time a building id is seen. Use: M4.mul(base, FX3D.riseMatrix(b)). */
 buildRise(b){if(!b)return 1;let k=1;
  if(b.lv===0&&b.busy&&b.busy.dur>0){const left=Math.max(0,(b.busy.end-Date.now())/1000);k=Math.max(.08,Math.min(1,1-left/b.busy.dur));k=.08+.92*easeOut(k);}
  const st=seen.get(b.id);if(st==null){seen.set(b.id,T);}else{const u=(T-st)/.45;if(u<1)k*=easeBack(Math.max(.01,u));}
  return k;},
 riseMatrix(b){const k=FX3D.buildRise(b),w=1+(1-Math.min(1,k))*.15;return ME.s(Math.min(w,1.15),k,Math.min(w,1.15));}
};
/* ---------------- action FX ---------------- */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function liveN(){let n=0;for(const p of pool)if(p.on)n++;return n;}
let budget=0;               // cheap per-frame limiter for spammy calls (trails/footsteps)
/* crowd level 0..1: secondary bits (sparks, chips, afterimages) thin out as the pool fills so big fights stay readable */
function crowd(){return live/((FX3D.cap||MAXP));}
function cheapOK(){return live+budget<(FX3D.cap||MAXP)-40;}
function dustP(x,y,z,s,life,dark){const p=puff(dark?M.dustD:M.dust,x,y,z,s,life);p.grow=.7;p.fade=.5;return p;}
function ember(x,y,z,v,life){const p=spawn(Math.random()<.5?M.fireY:M.fire);const a=rnd(0,TAU);p.x=x;p.y=y;p.z=z;p.vx=Math.cos(a)*v*rnd(.3,1);p.vz=Math.sin(a)*v*rnd(.3,1);p.vy=rnd(1.5,3.5);p.g=-3;p.drag=2;
 p.size=rnd(.035,.06);p.sp=3;p.life=life||rnd(.5,.9);p.flick=rnd(1,9);p.tc=[1,.85,.4,.5];p.tc1=[1,.35,.1,.3];p.tcs=1.5;p.layer=2;return p;}
function chipP(x,y,z,v,sz,mesh){const a=rnd(0,TAU),p=spawn(mesh||pick(M.chunks));p.x=x;p.y=y;p.z=z;const s=v*rnd(.6,1.1);p.vx=Math.cos(a)*s;p.vz=Math.sin(a)*s;p.vy=rnd(2.5,4.5)*Math.sqrt(v/2);p.g=-22;
 p.size=sz*rnd(.75,1.25);p.rad=p.size*.4;p.bounce=.35;p.vrx=rnd(-12,12);p.vrz=rnd(-12,12);p.sp=4;p.life=rnd(.7,1.1);return p;}
function star(x,y,z,col,s,life){const p=spawn(M.star);p.x=x;p.y=y;p.z=z;p.size=s;p.sp=4;p.life=life;p.vry=6;p.tc=col4(col);p.layer=3;return p;}
function gem(x,y,z,col,s,life){const p=spawn(M.gem);p.x=x;p.y=y;p.z=z;p.size=s;p.sp=4;p.life=life;p.vry=7;p.tc=col4(col);p.layer=2;return p;}
const AMB={t:0,last:-1,ff:0,lf:0,pl:0,bf:0,ch:0};
let ambN=0;

const EXT={
 mood:0,
 /* melee swing arc. angleY: facing like muzzle()/unit.hd (dx=cos, dz=-sin). color: tint of the glow */
 slash(x,y,z,angleY,color){if(!ready)return;const c=col4(color||'#cfeaff'),tilt=(Math.random()<.5?1:-1)*rnd(.35,.75),dir=Math.random()<.5?1:-1,R=.85;
  const ry0=angleY-dir*.85,vry=dir*6.2;
  const g=spawn(M.slash);g.x=x;g.y=y;g.z=z;g.ry=ry0;g.vry=vry;g.rx=tilt+(dir<0?Math.PI:0);g.size=R*.8;g.s1=R*1.12;g.sp=2;g.af=2;g.fade=.45;g.a0=.9;g.life=.3;g.tc=[c[0],c[1],c[2],1];g.layer=2;
  const k=spawn(M.slashCore);k.x=x;k.y=y;k.z=z;k.ry=ry0;k.vry=vry;k.rx=g.rx;k.size=R*.82;k.s1=R*1.14;k.sp=2;k.af=2;k.fade=.5;k.a0=.99;k.life=.24;k.tc=[1,1,.96,1];k.layer=3;
  const cr=crowd();if(cr>.45){if(cr<.7)flash(x+Math.cos(angleY)*R*.6,y,z-Math.sin(angleY)*R*.6,.12,'#ffffff',.07,.7);return;}
  // trailing afterimage
  const h=spawn(M.slash);h.x=x;h.y=y;h.z=z;h.ry=ry0-dir*.35;h.vry=vry*.9;h.rx=g.rx;h.size=R*.7;h.s1=R*1.05;h.sp=2;h.af=3;h.a0=.35;h.life=.3;h.tc=[c[0]*.8,c[1]*.8,c[2]*.9,1];h.layer=1;
  const ta=angleY+dir*.5,tx=x+Math.cos(ta)*R,tz=z-Math.sin(ta)*R;
  for(let i=0;i<3;i++){const p=sparkP(tx,y,tz,[Math.min(1,c[0]+.3),Math.min(1,c[1]+.3),Math.min(1,c[2]+.3),1],rnd(2,4),rnd(.15,.25));p.t=-.06;}
  flash(tx,y,tz,.16,'#ffffff',.08,.8).t=-.05;},
 /* call every frame for a projectile; colour optional ('#rrggbb'); smoky=true for cannonballs */
 arrowTrail(x,y,z,color,smoky){if(!ready||!cheapOK())return;budget++;
  if(smoky){const p=puff(M.smoke,x,y,z,rnd(.07,.1),.45);p.grow=1.2;p.fade=.6;p.vy=.3;return p;}
  const p=spawn(M.glow);p.x=x;p.y=y;p.z=z;p.size=color?.075:.045;p.sp=3;p.af=1;p.a0=color?.75:.55;p.life=color?.28:.18;p.tc=col4(color||'#fff4d8');p.layer=1;return p;},
 /* hit impact: 'blunt' | 'pierce' | 'magic' | 'fire' */
 impact(x,y,z,kind){if(!ready)return;y=y==null?.5:y;
  const cr=crowd(),nk=cr>.7?.34:cr>.45?.6:1;
  if(kind==='pierce'){for(let i=0;i<Math.round(5*nk);i++)sparkP(x,y,z,[1,.95,.75,1],rnd(2.5,4.5),rnd(.15,.28));flash(x,y,z,.16,'#fff6d8',.07,.9);
   const r=ring(x,z,.05,.32,'#fff6d8',.18,.7,M.ringThin,y);r.layer=2;r.rx=Math.PI/2*.7;return;}
  if(kind==='magic'){flash(x,y,z,.34,'#f0d8ff',.12,.95);const r=ring(x,z,.08,.62,'#b04dff',.32,.95,M.ring,y);r.layer=2;r.rx=.9;r.ry=rnd(0,TAU);r.fade=.5;
   const r2=ring(x,z,.05,.45,'#ff7cf0',.26,.95,M.ringThin,y);r2.layer=3;r2.rx=-.6;r2.fade=.5;
   for(let i=0;i<Math.round(7*nk);i++){const a=rnd(0,TAU),v=rnd(1.2,2.4),p=gem(x,y,z,Math.random()<.5?'#d8a8ff':'#ff9cff',rnd(.045,.07),rnd(.35,.55));p.vx=Math.cos(a)*v;p.vz=Math.sin(a)*v;p.vy=rnd(.5,2);p.drag=3;}return;}
  if(kind==='fire'){flash(x,y,z,.3,'#ffd27a',.1,.9);for(let i=0;i<9;i++)ember(x,y,z,2.2);
   for(let i=0;i<2;i++){const p=puff(M.smokeD,x+rnd(-.1,.1),y,z+rnd(-.1,.1),rnd(.1,.14),rnd(.6,.9));p.vy=rnd(.6,1);p.grow=1;p.fade=.5;p.t=-.08;}
   const f=spawn(M.fireY);f.x=x;f.y=y;f.z=z;f.size=.18;f.sp=4;f.life=.22;f.tc=[1,.9,.5,.2];return;}
  // blunt
  flash(x,y,z,.2,'#fff1d0',.07,.8);
  for(let i=0;i<Math.round(4*nk);i++){const a=rnd(0,TAU),p=dustP(x+Math.cos(a)*.08,Math.max(.1,y-.15),z+Math.sin(a)*.08,rnd(.09,.13),rnd(.4,.55),i&1);p.vx=Math.cos(a)*1.6;p.vz=Math.sin(a)*1.6;p.vy=rnd(.3,.8);p.drag=4;}
  for(let i=0;i<Math.round(3*nk);i++)chipP(x,y,z,1.6,.05);
  for(let i=0;i<Math.round(3*nk);i++)sparkP(x,y,z,[1,.92,.7,1],rnd(2,3.5),rnd(.12,.2));},
 /* tiny run dust puff (call every ~0.25s per running unit) */
 footstep(x,z){if(!ready||!cheapOK())return;budget++;const a=rnd(0,TAU),p=dustP(x+rnd(-.08,.08),.05,z+rnd(-.08,.08),rnd(.08,.11),rnd(.4,.5),Math.random()<.4);
  p.vx=Math.cos(a)*.35;p.vz=Math.sin(a)*.35;p.vy=rnd(.15,.35);p.drag=3;p.grow=1.1;},
 /* character death: puff ring + rising soul & sparkles */
 deathPoof(x,z,color){if(!ready)return;const c=color||'#cfe6ff';
  flash(x,.35,z,.42,'#ffffff',.12,.75);
  for(let i=0;i<10;i++){const a=i/10*TAU+rnd(-.2,.2),p=puff(i%3?M.smoke:M.dust,x+Math.cos(a)*.12,.25,z+Math.sin(a)*.12,rnd(.14,.2),rnd(.55,.75));p.vx=Math.cos(a)*2.4;p.vz=Math.sin(a)*2.4;p.vy=rnd(.2,.7);p.drag=4.5;p.grow=.9;p.fade=.55;}
  ring(x,z,.15,.75,'#ffffff',.3,.6,M.ringThin);
  const s=spawn(M.soul);s.x=x;s.y=.45;s.z=z;s.size=.15;s.sy=1.15;s.sp=4;s.af=2;s.fade=.4;s.life=1.25;s.t=-.1;s.tc=col4(c);s.a0=.85;s.layer=3;s.vy=1.25;s.ph=rnd(0,TAU);
  s.tick=(p)=>{p.x=x+Math.sin(p.t*7+p.ph)*.09;p.rz=Math.sin(p.t*7+p.ph)*.25;};
  for(let i=0;i<5;i++){const a=rnd(0,TAU),p=star(x+Math.cos(a)*.25,rnd(.4,.8),z+Math.sin(a)*.25,i&1?'#fff6c8':c,rnd(.06,.09),rnd(.6,.9));p.vy=rnd(.8,1.6);p.t=-rnd(.05,.4);}},
 /* knight ability: golden ground shockwave + flying rocks */
 shieldSlam(x,z,r){if(!ready)return;r=r||2;
  flash(x,.35,z,.9,'#fff2b0',.14,.95);
  ring(x,z,.2*r,r,'#ffc21a',.55,.98).fade=.5;const r2=ring(x,z,.1*r,r*1.2,'#fff3c0',.55,.6,M.ringThin);r2.t=-.06;
  const w=ring(x,z,.15*r,r*.95,'#ffcf3a',.45,.55,M.wall,0);w.sy=.4/(r*.95);
  const d=spawn(M.disc);d.x=x;d.y=.04;d.z=z;d.size=r*.85;d.sp=0;d.af=3;d.a0=.5;d.life=.6;d.tc=col4('#ffd23a');d.layer=0;
  const ns=8;for(let i=0;i<ns;i++){const a=i/ns*TAU+rnd(-.2,.2),rr=r*rnd(.45,.65),p=spawn(pick(M.shard));p.x=x+Math.cos(a)*rr;p.y=0;p.z=z+Math.sin(a)*rr;p.size=rnd(.5,.65);p.sy=rnd(.9,1.3);
   p.rz=-Math.cos(a)*.4;p.rx=Math.sin(a)*.4;p.sp=4;p.life=1.05;p.t=-i*.012-.04;}
  for(let i=0;i<10;i++){const p=chipP(x,.2,z,rnd(2.5,4)*Math.sqrt(r/2),.09);p.vy=rnd(5,8);p.life=rnd(1,1.4);}
  const nd=12;for(let i=0;i<nd;i++){const a=i/nd*TAU+rnd(-.15,.15),p=dustP(x+Math.cos(a)*r*.45,.12,z+Math.sin(a)*r*.45,rnd(.12,.17),rnd(.5,.7),i&1);p.vx=Math.cos(a)*r*1.6;p.vz=Math.sin(a)*r*1.6;p.vy=rnd(.3,.8);p.drag=3.5;}
  for(let i=0;i<10;i++)sparkP(x,.3,z,[1,.85,.3,1],rnd(4,7));
  const sc=scorch(x,z,.55*r,4);sc.tc=[.3,.22,.12,1];shakeAcc+=4;flashAcc=Math.max(flashAcc,.12);},
 /* ranger ability: arrows rain into an area (0.1–0.7s), each with a small impact */
 volley(x,z,r){if(!ready)return;r=r||1.3;const n=Math.round(clamp(7+r*3,8,14));
  const mk=ring(x,z,r,r,'#ffe9a0',.9,.5,M.ringThin);mk.af=4;
  const from=rnd(0,TAU);
  for(let i=0;i<n;i++){const a=rnd(0,TAU),rr=Math.sqrt(Math.random())*r,tx=x+Math.cos(a)*rr,tz=z+Math.sin(a)*rr,tau=rnd(.38,.48),dl=i*.05+rnd(0,.04);
   const sx=tx-1.6+Math.cos(from)*.3,sy=4.2,sz=tz-.8+Math.sin(from)*.3,g=-12;
   const p=spawn(M.arrow);p.keep=1;p.x=sx;p.y=sy;p.z=sz;p.vx=(tx-sx)/tau;p.vz=(tz-sz)/tau;p.vy=(0-sy-.5*g*tau*tau)/tau;p.g=g;p.stretch=1e-4;p.size=1.5;p.life=tau;p.t=-dl;p.layer=2;
   p.tick=(q)=>{if(!cheapOK())return;budget++;const k=spawn(M.spark);k.x=q.x-q.vx*.03;k.y=q.y-q.vy*.03;k.z=q.z-q.vz*.03;k.vx=q.vx*.01;k.vy=q.vy*.01;k.vz=q.vz*.01;k.stretch=45;k.size=.03;k.sy=k.sz=.6;k.af=1;k.a0=.7;k.life=.16;k.tc=[1,.97,.88,1];k.layer=1;};
   p.onEnd=(q)=>{const vx=(tx-sx)/tau,vz=(tz-sz)/tau,vy=(0-sy-.5*g*tau*tau)/tau+g*tau,sp=Math.hypot(vx,vy,vz);
    const s=spawn(M.arrow);s.x=tx-vx/sp*.15;s.y=-vy/sp*.15;s.z=tz-vz/sp*.15;s.ry=Math.atan2(-vz,vx);s.rz=Math.asin(clamp(vy/sp,-1,1));s.size=1.5;s.af=2;s.fade=.3;s.life=1.1;
    EXT.impact(tx,.08,tz,'pierce');const d=dustP(tx,.06,tz,.09,.4,1);d.vy=.4;};}
  shakeAcc+=1;},
 /* mage ability: fire orb travels (x,y,z)->(tx,0,tz) with a flame trail, then a big fiery blast */
 fireball(x,y,z,tx,tz){if(!ready)return;y=y==null?1:y;const d=Math.hypot(tx-x,tz-z),dur=clamp(d/9,.32,.9),arc=Math.max(.6,d*.22);
  flash(x,y,z,.35,'#ffd27a',.12,.9);
  const o=spawn(M.fireY);o.keep=1;o.x=x;o.y=y;o.z=z;o.size=.22;o.sp=0;o.life=dur;o.tc=[1,.92,.55,.35];o.layer=2;o.acc=0;
  const h=spawn(M.glow);h.keep=1;h.size=.4;h.life=dur;h.af=0;h.a0=.45;h.tc=col4('#ff8a2a');h.layer=1;h.flick=3;
  const pos=(u,out)=>{out.x=x+(tx-x)*u;out.z=z+(tz-z)*u;out.y=y*(1-u)+.25*u+Math.sin(Math.PI*u)*arc;};
  h.follow=(q)=>{pos(Math.min(1,o.t/dur),q);};
  o.follow=(q,dt)=>{const u=q.t/dur;pos(u,q);q.ry+=dt*14;q.rx+=dt*9;q.acc+=dt;
   while(q.acc>.012){q.acc-=.012;const f=spawn(Math.random()<.55?M.fire:M.fireY);f.x=q.x+rnd(-.05,.05);f.y=q.y+rnd(-.05,.05);f.z=q.z+rnd(-.05,.05);f.size=rnd(.15,.22);f.sp=3;f.life=rnd(.35,.5);f.vy=rnd(.4,.9);
    f.tc=[1,.9,.5,.3];f.tc1=[.35,.3,.3,.85];f.tcd=.35;f.tcs=2.2;f.ry=rnd(0,TAU);f.layer=1;
    if(Math.random()<.25){const s=puff(M.smokeD,q.x,q.y,q.z,rnd(.08,.12),rnd(.5,.7));s.vy=.6;s.grow=1.2;s.fade=.5;}
    if(Math.random()<.35)ember(q.x,q.y,q.z,.8,.4);}};
  o.onEnd=()=>EXT._blast(tx,tz);},
 _blast(x,z){FX3D.explosion(x,z,1.25);ring(x,z,.2,2,'#ff8a2a',.45,.9);const w=ring(x,z,.2,1.6,'#ffb040',.5,.6,M.wall,0);w.sy=.6/1.6;
  for(let i=0;i<14;i++)ember(x,.3,z,3.5,rnd(.6,1.1));
  const c=spawn(M.cone);c.x=x;c.y=0;c.z=z;c.size=.7;c.sy=2.4/.7;c.sp=3;c.af=1;c.a0=.55;c.life=.3;c.tc=col4('#ffcf5a');c.layer=2;},
 /* traps */
 trapBlast(x,z){if(!ready)return;ring(x,z,.1,1.9,'#ff5a2a',.35,.95);flash(x,.2,z,.6,'#ff9a4a',.1,.95);
  FX3D.explosion(x,z,1.2);
  for(let i=0;i<7;i++){const p=dustP(x+rnd(-.2,.2),.2+i*.18,z+rnd(-.2,.2),rnd(.2,.28),rnd(.7,1),1);p.vy=rnd(2.5,4)-i*.2;p.drag=2.2;p.t=-i*.02;}
  for(let i=0;i<6;i++){const p=chipP(x,.2,z,rnd(1.5,3),.1,M.chunks[2]);p.vy=rnd(6,9);}},
 springPop(x,z){if(!ready)return;const p=spawn(M.spring);p.x=x;p.y=0;p.z=z;p.size=.55;p.life=.9;p.af=2;p.fade=.25;
  p.follow=(q)=>{const t=q.t;q.sy=t<.08?.3+t/.08*1.6:.6+1.3*Math.exp(-t*5)*Math.cos(t*28);q.sx=q.sz=1+(1-q.sy)*.25;q.sy=Math.max(.15,q.sy);};
  ring(x,z,.2,1.1,'#ffe27a',.35,.9,M.ringThin);const r2=ring(x,z,.2,.9,'#ffffff',.4,.6,M.ringThin);r2.t=-.12;
  for(let i=0;i<8;i++){const a=i/8*TAU,q=dustP(x+Math.cos(a)*.3,.08,z+Math.sin(a)*.3,rnd(.11,.15),rnd(.4,.55),i&1);q.vx=Math.cos(a)*1.8;q.vz=Math.sin(a)*1.8;q.vy=.4;q.drag=4;}
  for(let i=0;i<4;i++){const a=rnd(0,TAU),s=star(x,.9,z,'#ffe27a',.09,.6);s.vx=Math.cos(a)*1.2;s.vz=Math.sin(a)*1.2;s.vy=2.2;s.g=-5;s.t=-.05;}},
 /* call ~every 0.3s while a building (footprint s tiles, centred x,z) is upgrading */
 upgradeSparkle(x,z,s){if(!ready||!cheapOK())return;s=s||2;const h=s*.5;budget+=3;
  for(let i=0;i<2;i++){const side=(Math.random()*4)|0,t=rnd(-h,h),px=x+(side===0?-h:side===1?h:t),pz=z+(side===2?-h:side===3?h:t);
   const p=gem(px,rnd(.1,.6),pz,Math.random()<.6?'#ffd23a':'#fff6c8',rnd(.05,.08),rnd(.8,1.1));p.vy=rnd(.8,1.4);p.drag=.5;}
  if(Math.random()<.45){const p=star(x+rnd(-h,h)*.6,s*.55+rnd(.3,.8),z+rnd(-h,h)*.6,'#fff2a0',rnd(.08,.12),.7);p.vy=.6;}
  if(Math.random()<.35){const p=dustP(x+rnd(-h,h),.06,z+h+.05,rnd(.08,.12),.5,1);p.vy=.3;}
  if(Math.random()<.3){const p=sparkP(x+rnd(-h,h)*.5,s*.4,z+h*.8,[1,.85,.4,1],rnd(2,3),.25);}},
 /* coins / drops fly up-screen (towards the HUD); kind 'gold'|'mana'|'gem' */
 collectMagnet(fx,fy,fz,kind){if(!ready)return;const mesh=kind==='mana'?M.drop:kind==='gem'?M.gemC:M.coin,sc=kind==='mana'?.16:kind==='gem'?.13:.17,
   tc=kind==='mana'?'#ffb8ff':kind==='gem'?'#e2c8ff':'#fff2a0',n=8;
  flash(fx,fy,fz,.4,tc,.12,.7);
  for(let i=0;i<n;i++){const a=rnd(0,TAU),sp=rnd(.6,1.2),c1x=fx+Math.cos(a)*sp,c1z=fz+Math.sin(a)*sp,c1y=fy+rnd(1.3,2.2),ex=fx-2.6+rnd(-.3,.3),ey=fy+5.8,ez=fz-2.6+rnd(-.3,.3);
   const p=spawn(mesh);p.keep=1;p.size=sc;p.life=rnd(.75,.9);p.t=-i*.04;p.ry=rnd(0,TAU);p.acc=0;
   p.follow=(q,dt)=>{const u=q.t/q.life,v=u<.35?(u/.35)*.45:.45+.55*Math.pow((u-.35)/.65,1.6),w=1-v;
    q.x=w*w*fx+2*w*v*c1x+v*v*ex;q.y=w*w*fy+2*w*v*c1y+v*v*ey;q.z=w*w*fz+2*w*v*c1z+v*v*ez;
    q.ry+=dt*9;if(mesh===M.coin)q.rx+=dt*14;q.sx=q.sy=q.sz=u<.12?.4+u/.12*.6:1-Math.max(0,u-.75)*2.4;
    q.acc+=dt;if(q.acc>.05&&u>.15){q.acc=0;const g=gem(q.x,q.y,q.z,tc,.045,.3);g.af=1;}};
  }},
 /* base ambience: call every frame. optional (cx,cz,r) area; uses FX3D.chimneys [[x,y,z]..] & FX3D.flowers [[x,z]..] if set */
 ambient(cx,cz,r){if(!ready)return;const A=FX3D.ambientArea||{};cx=cx==null?(A.x==null?22:A.x):cx;cz=cz==null?(A.z==null?22:A.z):cz;r=r||A.r||12;
  const dt=AMB.last<0?0:clamp(T-AMB.last,0,.1);AMB.last=T;if(dt<=0)return;
  ambN=0;const cn=[0,0,0,0,0,0];for(const p of pool)if(p.on&&p.amb){ambN++;cn[p.amb]++;}const bf=cn[2],CAP=[0,28,3,10,10,16];
  const night=(FX3D.mood||0)>.35,room=()=>ambN<40&&live<(FX3D.cap||MAXP)-25;
  const at=()=>{const a=rnd(0,TAU),d=Math.sqrt(Math.random())*r;return[cx+Math.cos(a)*d,cz+Math.sin(a)*d];};
  if(night){AMB.ff+=dt*6;while(AMB.ff>=1){AMB.ff--;if(!room()||cn[1]>=CAP[1])break;cn[1]++;const [x,z]=at(),p=spawn(M.glow);ambN++;p.amb=1;p.x=x;p.z=z;p.y=rnd(.3,1.6);p.size=rnd(.07,.09);p.af=4;p.a0=.95;p.life=rnd(3.5,6);p.flick=rnd(1,9);p.layer=3;
    p.tc=col4(Math.random()<.7?'#d8ff6a':'#fff09a');const ph=rnd(0,TAU),bx=x,bz=z,by=p.y,sp=rnd(.6,1.1);
    p.follow=(q)=>{const t=q.t*sp;q.x=bx+Math.sin(t+ph)*.6+Math.sin(t*2.3)*.15;q.z=bz+Math.cos(t*.8+ph)*.6;q.y=by+Math.sin(t*1.7+ph)*.25;};}}
  else{AMB.lf+=dt*2;while(AMB.lf>=1){AMB.lf--;if(!room()||cn[3]>=CAP[3])break;cn[3]++;const [x,z]=at(),p=spawn(pick(M.leaf));ambN++;p.amb=3;p.x=x;p.z=z;p.y=rnd(1.6,3);p.size=rnd(.1,.14);p.af=4;p.life=rnd(4,5.5);
    p.vy=-rnd(.55,.8);p.vx=rnd(.2,.45);p.vz=rnd(-.1,.2);p.vrx=rnd(-3,3);p.vrz=rnd(-3,3);p.vry=rnd(-2,2);p.ph=rnd(0,TAU);
    p.tick=(q)=>{q.x+=Math.sin(q.t*3+q.ph)*.01;q.z+=Math.cos(q.t*2.6+q.ph)*.008;if(q.y<.03){q.y=.03;q.vy=0;q.vx=q.vz=0;q.vrx=q.vrz=q.vry=0;q.rx=q.rz=0;}};}
   AMB.pl+=dt*3;while(AMB.pl>=1){AMB.pl--;if(!room()||cn[4]>=CAP[4])break;cn[4]++;const [x,z]=at(),p=spawn(M.glow);ambN++;p.amb=4;p.x=x;p.z=z;p.y=rnd(.2,1.2);p.size=rnd(.03,.045);p.af=4;p.a0=.85;p.life=rnd(2.5,4);
    p.vy=rnd(.1,.25);p.vx=rnd(.15,.3);p.vz=rnd(-.1,.1);p.tc=col4(Math.random()<.5?'#fff6c8':'#f2ffb0');p.layer=2;}
   const fl=FX3D.flowers;if(bf<3&&Math.random()<dt*.6&&room()){let x,z;if(fl&&fl.length){const f=pick(fl);x=f[0];z=f[1];}else[x,z]=at();
    const p=spawn(pick(M.bfly));ambN++;p.amb=2;p.x=x;p.z=z;p.y=.5;p.size=rnd(.75,.95);p.life=rnd(7,10);p.af=4;const ph=rnd(0,TAU),hx=x,hz=z;
    p.follow=(q)=>{const t=q.t,u=t*.7+ph;q.x=hx+Math.sin(u)*.9+Math.sin(u*2.7)*.2;q.z=hz+Math.sin(u*1.3)*.7;q.y=.45+Math.abs(Math.sin(t*2.1))*.35;
     const vx=Math.cos(u)*.9*.7,vz=Math.cos(u*1.3)*.91*.7;q.ry=Math.atan2(-vz,vx);q.sz=.15+.85*Math.abs(Math.sin(t*16));q.rx=Math.sin(t*16)*.15;};}}
  const ch=FX3D.chimneys;if(ch&&ch.length){AMB.ch+=dt*Math.min(5,ch.length)*1.6;while(AMB.ch>=1){AMB.ch--;if(!room()||cn[5]>=CAP[5])break;cn[5]++;const c=pick(ch),p=puff(M.smoke,c[0]+rnd(-.03,.03),c[1],c[2]+rnd(-.03,.03),rnd(.1,.14),rnd(2,2.8));
    ambN++;p.amb=5;p.vy=rnd(.45,.65);p.vx=rnd(.1,.22);p.vz=rnd(-.12,0);p.grow=2.2;p.fade=.55;p.af=2;p.a0=.85;p.vry=rnd(-.6,.6);}}},
 /* storm nights: engine calls randomly near camera centre */
 rainSplash(x,z){if(!ready||!cheapOK())return;budget+=4;const r=ring(x,z,.05,.3,'#e2eeff',.32,.9,M.ringThin,.03);r.layer=1;
  for(let i=0;i<3;i++){const a=rnd(0,TAU),p=spawn(M.glow);p.x=x;p.y=.04;p.z=z;p.vx=Math.cos(a)*rnd(.4,.8);p.vz=Math.sin(a)*rnd(.4,.8);p.vy=rnd(1.4,2);p.g=-14;p.size=.032;p.sp=3;p.life=.3;p.tc=col4('#d8e8ff');p.a0=.85;p.af=1;}},
 puddleRipple(x,z){if(!ready||!cheapOK())return;budget+=2;for(let k=0;k<2;k++){const r=ring(x,z,.05,.55-k*.18,'#c8dcff',1,.65,M.ringThin,.025);r.t=-k*.22;r.fade=1;r.af=1;}}
};
Object.assign(FX3D,EXT);
const seen=new Map();
window.FX3D=FX3D;
})();
