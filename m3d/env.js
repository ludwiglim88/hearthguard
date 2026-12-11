/* Hearthguard island environment builder.
   HE3D.build(N,B0,B1,GI) -> {ground, deco, trees:[{x,z,mesh}], treeMeshes:[...], pond:{x,z,rx,rz,box}}
   Requires G3 (g3.js). Fully deterministic (seeded RNG). */
window.HE3D = window.HE3D || {};
(function(){
/* ---------- seeded helpers ---------- */
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash2(i,j,s){let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)+Math.imul(s|0,1442695041);h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return (h>>>0)/4294967296;}
function vnoise(x,z,s){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
 const a=hash2(i,j,s),b=hash2(i+1,j,s),c=hash2(i,j+1,s),d=hash2(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,z,s){return vnoise(x,z,s)*.6+vnoise(x*2.1,z*2.1,s+7)*.3+vnoise(x*4.3,z*4.3,s+13)*.1;}
function hx(c){const n=parseInt(c.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255];}
function sh(c,f){const k=Array.isArray(c)?c:hx(c);return[Math.min(1,k[0]*f),Math.min(1,k[1]*f),Math.min(1,k[2]*f)];}
function mix(a,b,t){a=Array.isArray(a)?a:hx(a);b=Array.isArray(b)?b:hx(b);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* up-facing flat triangle / quad (auto winding so normal.y >= 0) */
function ftri(b,A,B,C,col,em){const ny=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);if(ny<0)b.tri(A,C,B,col,em);else b.tri(A,B,C,col,em);}
function fquad(b,A,B,C,D,col,em){ftri(b,A,B,C,col,em);ftri(b,A,C,D,col,em);}

/* ---------- tree meshes (modelled at origin, base y=0) ---------- */
const TRUNK='#7a4f2a';
function decTree(seed,leaf,s,tall,lumps){return G3.build(b=>{const R=mulberry(seed);
 const th=1.0*s*tall;b.cyl(.2*s,.13*s,th,TRUNK,6);
 b.save().rotY(.5);b.fbox(.5*s,.5*s,.2*s,.2*s,.18*s,'#6e4524');b.restore(); // root flare
 const cy=th+.45*s;
 b.sphere(.95*s,leaf[0],8,{cy,sy:.78});
 for(let k=0;k<lumps;k++){const a=k/lumps*6.283+R()*.8,r=.5*s;b.save().tr(Math.cos(a)*r,0,Math.sin(a)*r);b.sphere((.5+R()*.12)*s,leaf[1],6,{cy:cy+(R()-.3)*.25*s,sy:.85});b.restore();}
 b.sphere(.66*s,leaf[1],8,{cy:cy+.5*s,sy:.85});
 b.save().tr(-.1*s,0,.12*s);b.sphere(.4*s,leaf[2],7,{cy:cy+.88*s,sy:.9});b.restore();
});}
function pineTree(leaf,s,tall){return G3.build(b=>{
 b.cyl(.15*s,.11*s,.7*s,'#6b4423',6);
 const tiers=[[1.0,.45,1.15],[.8,1.05,1.05],[.58,1.6,.95],[.36,2.1,.8]];
 tiers.forEach((t,i)=>{b.cyl(t[0]*s,0,t[2]*s*tall,leaf[Math.min(i,2)],8,{y:t[1]*s*tall,rot:i*.4,bottom:true});});
});}

HE3D.build=(N,B0,B1,GI)=>{
 const R=mulberry(424242),rnd=(a,b)=>a+(b-a)*R(),pick=a=>a[(R()*a.length)|0];
 const X0=-GI,X1=N+GI,W=X1-X0,C=(X0+X1)/2,MID=N/2;
 const inBuild=(x,z,m=0)=>x>=B0-m&&x<B1+m&&z>=B0-m&&z<B1+m;
 const buildDist=(x,z)=>Math.max(B0-x,x-B1,B0-z,z-B1); // >0 outside

 /* ---- island mask ---- */
 const land=new Uint8Array(W*W);const L=(i,j)=>(i<X0||j<X0||i>=X1||j>=X1)?0:land[(i-X0)*W+(j-X0)];
 const setL=(i,j,v)=>{land[(i-X0)*W+(j-X0)]=v;};
 const CR=6,HW=W/2;
 for(let i=X0;i<X1;i++)for(let j=X0;j<X1;j++){const cx=i+.5,cz=j+.5;
  const qx=Math.abs(cx-C)-(HW-CR),qz=Math.abs(cz-C)-(HW-CR);
  const sdf=Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-CR;
  const ang=Math.atan2(cz-C,cx-C);let bite=Math.max(0,vnoise(ang*5+20,3.3,5)*4.2-1.3);
  if(Math.abs(cx-MID)<3.5||Math.abs(cz-MID)<3.5)bite=0; // path ends stay intact
  setL(i,j,sdf<-bite?1:0);}
 for(let it=0;it<3;it++)for(let i=X0;i<X1;i++)for(let j=X0;j<X1;j++){const n=L(i+1,j)+L(i-1,j)+L(i,j+1)+L(i,j-1);
  if(L(i,j)&&n<2)setL(i,j,0);else if(!L(i,j)&&n>=3)setL(i,j,1);}
 // distance (in tiles, chebyshev) to the void
 const dist=new Float32Array(W*W).fill(99);const D=(i,j)=>(i<X0||j<X0||i>=X1||j>=X1)?0:dist[(i-X0)*W+(j-X0)];
 {const q=[];for(let i=X0;i<X1;i++)for(let j=X0;j<X1;j++){if(!L(i,j)){dist[(i-X0)*W+(j-X0)]=0;q.push([i,j]);}
   else if(i===X0||j===X0||i===X1-1||j===X1-1){dist[(i-X0)*W+(j-X0)]=1;q.push([i,j]);}}
  for(let h=0;h<q.length;h++){const [i,j]=q[h],d=D(i,j);for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const u=i+a,v=j+c;if(u<X0||v<X0||u>=X1||v>=X1)continue;const k=(u-X0)*W+(v-X0);if(dist[k]>d+1){dist[k]=d+1;q.push([u,v]);}}}}
 const rimDist=(x,z)=>D(Math.floor(x),Math.floor(z));

 /* ---- pond (left corner, outside build area) ---- */
 const P={x:-0.6,z:45.6,rx:2.5,rz:2.1};
 const pr=a=>1+.07*Math.sin(3*a+1.3)+.05*Math.sin(5*a+.4);
 const pPt=(a,k,y)=>[P.x+Math.cos(a)*(P.rx*pr(a)+k),y,P.z+Math.sin(a)*(P.rz*pr(a)+k)];
 const pondE=(x,z)=>{const a=Math.atan2((z-P.z)/P.rz,(x-P.x)/P.rx);const e=Math.hypot((x-P.x)/P.rx,(z-P.z)/P.rz);return e/pr(a);}; // <1 inside water edge
 P.box=[P.x-P.rx*1.15-1,P.z-P.rz*1.15-1,P.x+P.rx*1.15+1,P.z+P.rz*1.15+1];

 /* ---- paths ---- */
 const paths=[]; // each: axis 'z' (runs along z, fixed x) or 'x'; from outer edge to border
 [[ 'z',X0,B0-.3],['z',X1,B1+.3],['x',X0,B0-.3],['x',X1,B1+.3]].forEach((p,k)=>paths.push({ax:p[0],t0:p[1],t1:p[2],ph:k*1.7+.3}));
 const pathC=(p,t)=>{const span=Math.abs(p.t1-p.t0),f=clamp(Math.abs(t-p.t1)/span,0,1);const taper=Math.min(1,f*3);return MID+(.55*Math.sin(t*.33+p.ph)+.2*Math.sin(t*.9+p.ph*2))*taper*clamp(f*2.5,0,1);};
 const onPath=(x,z,m)=>{for(const p of paths){const t=p.ax==='z'?z:x,o=p.ax==='z'?x:z;const lo=Math.min(p.t0,p.t1),hi=Math.max(p.t0,p.t1);
   if(t>=lo-m&&t<=hi+m&&Math.abs(o-pathC(p,clamp(t,lo,hi)))<1.15+m)return true;}return false;};

 /* ---- occupancy for scattered things ---- */
 const placed=[];
 const free=(x,z,r,o={})=>{if(buildDist(x,z)<(o.bm==null?r+.2:o.bm))return false;
  if(rimDist(x,z)<(o.rim||2))return false;
  for(const [a,c] of [[r,0],[-r,0],[0,r],[0,-r]])if(rimDist(x+a,z+c)<1)return false;
  if(onPath(x,z,r))return false;
  if(pondE(x,z)<1.75+r/2)return false;
  for(const q of placed){const dx=q[0]-x,dz=q[1]-z;if(dx*dx+dz*dz<(q[2]+r)*(q[2]+r))return false;}
  return true;};

 /* ================= GROUND ================= */
 const grassA=hx('#6ab83c'),grassB=hx('#7cc84a'),grassY=hx('#93c851');
 const lawn=hx('#84d052');
 const tileCol=(i,j)=>{const n=fbm(i*.13,j*.13,11),y=vnoise(i*.3,j*.3,17);let c=mix(grassA,grassB,clamp(n*1.4-.2,0,1));if(y>.72)c=mix(c,grassY,(y-.72)*2.2);return sh(c,.97+hash2(i,j,3)*.06);};
 const ground=G3.build(b=>{
  // build area: one strip per row (mowed stripes)
  for(let j=B0;j<B1;j++)fquad(b,[B0,0,j],[B1,0,j],[B1,0,j+1],[B0,0,j+1],sh(lawn,j%2?1.04:.96));
  // pond hole test
  const hole=(i,j)=>{for(const [a,c] of [[0,0],[1,0],[0,1],[1,1],[.5,.5],[.5,0],[0,.5],[1,.5],[.5,1]])if(pondE(i+a,j+c)<1.12)return true;return false;};
  const boundary=[];
  for(let i=X0;i<X1;i++)for(let j=X0;j<X1;j++){if(!L(i,j))continue;if(inBuild(i,j))continue;
   let ox=0,oz=0;for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)if((a||c)&&!L(i+a,j+c)){ox+=a;oz+=c;}
   if(ox||oz||(i===X0||j===X0||i===X1-1||j===X1-1)&&(ox||oz)){const l=Math.hypot(ox,oz)||1;boundary.push([i,j,ox/l,oz/l]);continue;}
   if(hole(i,j))continue;
   fquad(b,[i,0,j],[i+1,0,j],[i+1,0,j+1],[i,0,j+1],tileCol(i,j));}
  // cliffs: layered strata per boundary tile
  const lipS=hx('#58a334'),dirt=hx('#a8743f'),tan=hx('#c9a777'),rock=hx('#aaa69d'),drk=hx('#8f8b82');
  for(const [i,j,ox,oz] of boundary){const cx=i+.5,cz=j+.5,v=()=>.93+R()*.14;
   const y1=-.26-R()*.08,y2=-.9-R()*.18,y3=-1.7-R()*.2,yb=-2.8;
   const lay=(off,y0,yt,col,top,ext)=>{b.save().tr(cx+ox*off,0,cz+oz*off);b.box(1+Math.abs(ox)*ext+.02,yt-y0,1+Math.abs(oz)*ext+.02,col,{y:y0,top:top||col});b.restore();};
   // grass lip (overhang)
   b.save().tr(cx+ox*.06,0,cz+oz*.06);b.box(1+Math.abs(ox)*.12,-y1,1+Math.abs(oz)*.12,lipS,{y:y1,top:tileCol(i,j)});b.restore();
   const o1=rnd(.0,.12),o2=rnd(.1,.3),o3=rnd(.22,.5);
   lay(o1,y2,y1-.0,sh(dirt,v()),sh(dirt,1.05),o1);
   lay(o2,y3,y2,sh(mix(tan,dirt,R()*.3),v()),sh(tan,1.08),o2);
   {const tx=-oz,tz=ox;for(const h of [-.25,.25]){const o=o3+rnd(-.08,.1),yy=y3+rnd(-.12,.12);b.save().tr(cx+ox*o+tx*h,0,cz+oz*o+tz*h);
     b.box(Math.abs(ox)*(1+o)+Math.abs(tx)*.53,yy-yb,Math.abs(oz)*(1+o)+Math.abs(tz)*.53,sh(R()<.5?rock:drk,v()),{y:yb,top:sh(rock,1.1)});b.restore();}}
   // grass drips over the lip
   if(R()<.35){b.save().tr(cx+ox*(.6+.06),0,cz+oz*(.6+.06));b.rotY(Math.atan2(ox,oz));b.box(rnd(.25,.5),rnd(.12,.22),.06,sh(lipS,.95),{y:y1-.12});b.restore();}
   // embedded rocks in the face
   if(R()<.22){const o=o2+.45;b.save().tr(cx+ox*o,0,cz+oz*o).rotY(R()*3);b.cbox(rnd(.35,.6),rnd(.3,.5),rnd(.35,.6),sh(rock,v()),.08,{y:y3+rnd(.1,.5)});b.restore();}
   // beach / sand shelf at the foot
   const beach=vnoise(i*.18,j*.18,41);
   if(beach>.5){const o=o3+.55+R()*.3;b.save().tr(cx+ox*o,0,cz+oz*o);b.fbox(1.55,1.55,1.25,1.25,.16,sh('#e6cf95',.97+R()*.06),{y:-2.78+R()*.02});b.restore();}
   // boulders at the foot
   if(R()<.09){const o=o3+.7+R()*.5,s=rnd(.5,1.0);b.save().tr(cx+ox*o,0,cz+oz*o).rotY(R()*3);
    b.fbox(s*1.2,s,s*.7,s*.6,s*.7,sh(rock,v()),{y:-2.85,top:sh(rock,1.12)});b.fbox(s*.7,s*.6,s*.3,s*.25,s*.25,sh(rock,1.08),{y:-2.85+s*.7});b.restore();
    if(R()<.6){b.save().tr(cx+ox*(o+.4)+oz*.5,0,cz+oz*(o+.4)-ox*.5).rotY(R()*3);b.fbox(s*.6,s*.5,s*.35,s*.3,s*.4,sh(drk,v()),{y:-2.85});b.restore();}}
  }
 });

 /* ================= DECO ================= */
 const stoneA=hx('#a9a59b'),stoneB=hx('#8f8b82'),wood=hx('#a8743f'),woodD=hx('#7a4f2a');
 const rockAt=(b,x,z,s,mossy)=>{b.save().tr(x,0,z).rotY(R()*6.28);const c=sh(R()<.5?stoneA:stoneB,.92+R()*.16);
  b.fbox(s*1.1,s*.9,s*.62,s*.5,s*.55,c,{y:-.04,top:mossy?hx('#7ab84a'):sh(c,1.1),ox:s*.08});
  b.fbox(s*.6,s*.5,s*.25,s*.2,s*.18,mossy?hx('#86c450'):sh(c,1.12),{y:s*.51-.04,ox:s*.05});b.restore();};
 const deco=G3.build(b=>{
  /* --- paths --- */
  const dirt=hx('#b08a55');
  for(const p of paths){const dir=Math.sign(p.t1-p.t0),len=Math.abs(p.t1-p.t0),n=Math.ceil(len/.5);
   const pt=(t,side)=>{const c=pathC(p,t),hw=(1.0+.12*Math.sin(t*1.3+p.ph*3))*(side+hash2(Math.round(t*10),side>0?1:2,9)*.08*side);
    return p.ax==='z'?[c+hw,.014,t]:[t,.014,c+hw];};
   for(let k=0;k<n;k++){const ta=p.t0+dir*len*k/n,tb=p.t0+dir*len*(k+1)/n;
    fquad(b,pt(ta,-1),pt(ta,1),pt(tb,1),pt(tb,-1),sh(dirt,.95+hash2(k,p.ph*10|0,5)*.1));
    // darker worn edge strips
    const ea=pt(ta,-1),eb=pt(tb,-1),fa=pt(ta,1),fb=pt(tb,1);const ins=(q,c,f)=>p.ax==='z'?[q[0]+(c-q[0])*f,.018,q[2]]:[q[0],.018,q[2]+(c-q[2])*f];
    const ca=pathC(p,ta),cb=pathC(p,tb);
    fquad(b,ea,ins(ea,ca,.18),ins(eb,cb,.18),eb,sh(dirt,.86));fquad(b,fa,ins(fa,ca,.18),ins(fb,cb,.18),fb,sh(dirt,.86));
    // pebbles
    if(R()<.55){const t=ta+dir*R()*.5,o=pathC(p,t)+rnd(-.7,.7);const x=p.ax==='z'?o:t,z=p.ax==='z'?t:o;b.save().tr(x,.01,z).rotY(R()*3);b.fbox(rnd(.1,.2),rnd(.08,.16),.06,.05,.05,sh(stoneA,1.05+R()*.1));b.restore();}
    // edging stones
    if(R()<.3){const t=ta+dir*R()*.5,s=R()<.5?-1:1,o=pathC(p,t)+s*rnd(1.05,1.2);const x=p.ax==='z'?o:t,z=p.ax==='z'?t:o;if(rimDist(x,z)>=2)rockAt(b,x,z,rnd(.18,.3),false);}
   }
   // lantern posts at the island edge end
   for(const s of [-1,1]){const t=p.t0+dir*1.2,o=pathC(p,t)+s*1.45;const x=p.ax==='z'?o:t,z=p.ax==='z'?t:o;
    b.save().tr(x,0,z);b.cbox(.3,.16,.3,sh(stoneB,1),.05);b.box(.12,1.1,.12,woodD);b.box(.22,.05,.22,hx('#4a4f5a'),{y:1.1});
    b.box(.18,.22,.18,hx('#f2c230'),{y:1.15,em:.7});b.fbox(.3,.3,0,0,.16,hx('#4a4f5a'),{y:1.37});b.restore();placed.push([x,z,.5]);}
   // signpost near the border + fence on the other side
   {const t=p.t1-dir*1.6,o=pathC(p,t)+1.55;const x=p.ax==='z'?o:t,z=p.ax==='z'?t:o;
    b.save().tr(x,0,z);b.box(.12,1.0,.12,woodD);b.save().rotY(p.ax==='z'?0:Math.PI/2);
    b.save().tr(0,.78,0).rotY(.25);b.cbox(.7,.2,.06,wood,.03,{y:0});b.save().tr(.38,0,0);b.fbox(.1,.06,0,.06,.2,wood,{y:0,ox:0});b.restore();b.restore();
    b.save().tr(0,.52,0).rotY(-.3);b.cbox(.6,.18,.06,sh(wood,.92),.03);b.restore();b.restore();b.restore();placed.push([x,z,.5]);}
   {const s=-1,ts=p.t1-dir*1.0;for(let k=0;k<5;k++){const t=ts-dir*k,o=pathC(p,t)+s*1.5,x=p.ax==='z'?o:t,z=p.ax==='z'?t:o;
     if(rimDist(x,z)<2)break;b.save().tr(x,0,z);b.box(.13,.55,.13,woodD,{top:sh(woodD,1.15)});b.fbox(.13,.13,0,0,.08,woodD,{y:.55});b.restore();placed.push([x,z,.4]);
     if(k<4){const t2=t-dir*.5,o2=pathC(p,t2)+s*1.5,x2=p.ax==='z'?o2:t2,z2=p.ax==='z'?t2:o2;const ang=p.ax==='z'?Math.atan2(x-(p.ax==='z'?pathC(p,t-dir)+s*1.5:0),dir):0;
      b.save().tr(x2,0,z2);if(p.ax==='z')b.rotY(Math.PI/2+Math.atan2(pathC(p,t-dir)-pathC(p,t),-dir)*0);
      b.box(p.ax==='z'?.06:1.0,.07,p.ax==='z'?1.0:.06,wood,{y:.38});b.box(p.ax==='z'?.06:1.0,.07,p.ax==='z'?1.0:.06,wood,{y:.18});b.restore();}}}
  }
  /* --- build-area border: low stones --- */
  const edge=(fixed,axis,out)=>{let t=B0+.05;while(t<B1-.1){const l=rnd(.32,.55),c=t+l/2;t+=l+.05;
    if(Math.abs(c-MID)<1.4)continue;const h=rnd(.07,.11),col=sh(R()<.5?stoneA:stoneB,.95+R()*.12);
    const x=axis==='x'?c:fixed+out*.16,z=axis==='x'?fixed+out*.16:c;b.save().tr(x,0,z).rotY(rnd(-.06,.06));
    b.box(axis==='x'?l:.26,h,axis==='x'?.26:l,col,{top:sh(col,1.06)});b.restore();}};
  edge(B0,'x',-1);edge(B1,'x',1);edge(B0,'z',-1);edge(B1,'z',1);
  for(const [x,z] of [[B0-.16,B0-.16],[B1+.16,B0-.16],[B0-.16,B1+.16],[B1+.16,B1+.16]]){b.save().tr(x,0,z);b.cbox(.36,.12,.36,sh(stoneB,1),.04);b.restore();}

  /* --- pond --- */
  {const S=36,ring=(k1,y1,k2,y2,colf)=>{for(let s=0;s<S;s++){const a=s/S*6.2832,c=(s+1)/S*6.2832;fquad(b,pPt(a,k1,y1),pPt(c,k1,y1),pPt(c,k2,y2),pPt(a,k2,y2),colf(s));}};
   ring(2.0,.006,.55,.01,s=>{const q=pPt(s/S*6.2832,1.2,0);return sh(tileCol(Math.floor(q[0]),Math.floor(q[2])),.97);});
   ring(.55,.01,.12,-.06,s=>sh('#c9ad74',.95+hash2(s,2,2)*.1));
   ring(.12,-.06,-.25,-.24,s=>sh('#8a6a44',.95+hash2(s,3,2)*.1));
   const water=hx('#4cb6e8');for(let s=0;s<S;s++){const a=s/S*6.2832,c=(s+1)/S*6.2832;ftri(b,[P.x,-.15,P.z],pPt(a,.02,-.15),pPt(c,.02,-.15),water,.15);}
   // soft lighter inner water
   for(let s=0;s<S;s++){const a=s/S*6.2832,c=(s+1)/S*6.2832,q=(a2,k)=>[P.x+(pPt(a2,0,0)[0]-P.x)*k,-.145,P.z+(pPt(a2,0,0)[2]-P.z)*k];ftri(b,[P.x-.2,-.145,P.z-.2],q(a,.55),q(c,.55),hx('#63c6f0'),.15);}
   // ripples
   for(let k=0;k<4;k++){const a=R()*6.28,r=R()*.5,x=P.x+Math.cos(a)*P.rx*r,z=P.z+Math.sin(a)*P.rz*r;b.save().tr(x,0,z);b.box(rnd(.3,.6),.004,.05,hx('#a9e2f7'),{y:-.142,em:.3});b.restore();}
   // lily pads
   for(let k=0;k<8;k++){const a=R()*6.28,r=rnd(.35,.8),x=P.x+Math.cos(a)*P.rx*r,z=P.z+Math.sin(a)*P.rz*r,s=rnd(.2,.32);
    b.save().tr(x,0,z).rotY(R()*6.28);b.cyl(s,s,.025,sh('#4f9e3a',.95+R()*.15),9,{y:-.15,top:sh('#5fb046',1)});
    if(R()<.4){b.save().tr(s*.3,0,0);b.cyl(.09,.12,.08,hx('#f08ab4'),6,{y:-.13});b.cyl(.04,.04,.03,hx('#f2c230'),5,{y:-.05});b.restore();}b.restore();}
   // reeds
   for(let k=0;k<7;k++){const a=rnd(-2.6,.6)+(k>3?3.14:0),x0=pPt(a,.05,0)[0],z0=pPt(a,.05,0)[2];
    for(let m=0;m<5;m++){const x=x0+rnd(-.25,.25),z=z0+rnd(-.25,.25),h=rnd(.45,.85);b.save().tr(x,0,z).rotZ(rnd(-.12,.12)).rotX(rnd(-.12,.12));
     b.box(.05,h,.05,sh('#4f8f34',.9+R()*.2),{y:-.2});if(R()<.55)b.cyl(.05,.05,.17,hx('#7a4f2a'),5,{y:h-.25});b.restore();}}
   // rim stones
   for(let k=0;k<16;k++){const a=k/16*6.28+R()*.25;if(R()<.25)continue;const p=pPt(a,rnd(.3,.6),0);rockAt(b,p[0],p[2],rnd(.22,.42),R()<.3);}
   placed.push([P.x,P.z,Math.max(P.rx,P.rz)+.8]);}

  /* --- rock clusters --- */
  for(let k=0,tries=0;k<16&&tries<800;tries++){const x=rnd(X0+2,X1-2),z=rnd(X0+2,X1-2);if(!free(x,z,1.1,{bm:1.5}))continue;k++;
   const n=2+(R()*3|0);rockAt(b,x,z,rnd(.6,1.0),R()<.35);for(let m=1;m<n;m++){const a=R()*6.28,r=rnd(.5,.9);rockAt(b,x+Math.cos(a)*r,z+Math.sin(a)*r,rnd(.25,.5),R()<.3);}
   placed.push([x,z,1.1]);}
  /* --- bushes --- */
  const bush=(x,z,s,flow)=>{const g=pick([['#4f9e34','#5fae3c'],['#5aa83a','#6cbc44'],['#47923a','#56a446']]);b.save().tr(x,0,z).rotY(R()*6);
   b.sphere(.5*s,g[0],6,{cy:.32*s,sy:.75});b.save().tr(.38*s,0,.12*s);b.sphere(.36*s,g[1],6,{cy:.26*s,sy:.8});b.restore();b.save().tr(-.3*s,0,.25*s);b.sphere(.32*s,g[1],6,{cy:.22*s,sy:.8});b.restore();
   if(flow){const fc=pick(['#e8504a','#f08ab4','#f6ecd8','#f2c230']);for(let m=0;m<5;m++){const a=R()*6.28,r=rnd(.15,.4)*s;b.box(.08,.08,.08,fc,{y:.45*s+rnd(-.1,.06)*s-(r/s)*.2*s});b.save().tr(Math.cos(a)*r,0,Math.sin(a)*r);b.box(.08,.06,.08,fc,{y:(.5-(r/s)*.45)*s});b.restore();}}
   b.restore();};
  for(let k=0,tries=0;k<46&&tries<2000;tries++){const x=rnd(X0+1,X1-1),z=rnd(X0+1,X1-1);if(!free(x,z,.6,{bm:.8}))continue;k++;bush(x,z,rnd(.8,1.25),R()<.35);placed.push([x,z,.65]);}
  /* --- flower patches --- */
  const FC=['#f2c230','#e8504a','#f6ecd8','#d86ac8','#9a7ae8','#f39a3a','#f08ab4'];
  for(let k=0,tries=0;k<22&&tries<2000;tries++){const x=rnd(X0+1,X1-1),z=rnd(X0+1,X1-1);if(!free(x,z,.9,{bm:.6}))continue;k++;
   const c1=pick(FC),c2=pick(FC);const n=8+(R()*6|0);
   for(let m=0;m<n;m++){const a=R()*6.28,r=Math.sqrt(R())*.9,fx=x+Math.cos(a)*r,fz=z+Math.sin(a)*r;b.save().tr(fx,0,fz).rotY(R()*3);
    b.fbox(.2,.2,0,0,.16,hx('#4f9e34'));const c=R()<.6?c1:c2;b.fbox(.14,.14,.1,.1,.06,c,{y:.13,top:c===FC[0]?hx('#f39a3a'):c});b.restore();}
   placed.push([x,z,.9]);}
  /* --- grass tufts --- */
  for(let k=0,tries=0;k<380&&tries<4000;tries++){const x=rnd(X0+.5,X1-.5),z=rnd(X0+.5,X1-.5);if(buildDist(x,z)<.35||rimDist(x,z)<1||onPath(x,z,.1)||pondE(x,z)<1.5)continue;k++;
   const g=sh(pick(['#5aa335','#6cbc44','#7cc84a','#5f9e3a']),.95+R()*.1);b.save().tr(x,0,z).rotY(R()*6.28);
   for(let m=0;m<3;m++){const a=m*2.1+R()*.5,h=rnd(.16,.3),lx=Math.cos(a)*.05,lz=Math.sin(a)*.05;b.tri([lx-.04*Math.sin(a),0,lz+.04*Math.cos(a)],[lx+.04*Math.sin(a),0,lz-.04*Math.cos(a)],[lx*3.5,h,lz*3.5],g);}b.restore();}
 });

 /* ================= TREES ================= */
 const LEAF={a:['#4f9e34','#5fae3c','#72c24a'],b:['#3f8a32','#4f9a3a','#62ae44'],c:['#6cb83a','#82c846','#98d656'],au:['#d9702a','#e88a32','#f2ac40'],au2:['#c8513c','#dc6e3c','#eea040'],p:['#2e7a3c','#3a8a44','#4a9a4c']};
 const treeMeshes=[decTree(11,LEAF.a,1.0,1.0,3),decTree(12,LEAF.b,1.2,1.1,3),decTree(13,LEAF.a,.8,.9,3),decTree(14,LEAF.c,.95,1.0,3),
  pineTree(LEAF.p,1.0,1.0),pineTree(LEAF.p,1.15,1.25),pineTree(LEAF.p,.8,.95),decTree(15,LEAF.au,1.0,1.0,3),decTree(16,LEAF.au2,.9,1.05,3)];
 const rad=[1.0,1.2,.8,.95,1.0,1.15,.8,1.0,.9];
 const trees=[];
 for(let tries=0;trees.length<140&&tries<30000;tries++){const x=rnd(X0+1,X1-1),z=rnd(X0+1,X1-1);
  const bd=buildDist(x,z);if(bd<1.1)continue;
  const front=(x>B1||z>B1)&&bd<5; // trees in front of the base would hide it: thin out
  const p=(.25+.75*clamp((bd-1)/7,0,1))*(front?(bd<4?.2:.5):1);if(R()>p)continue;
  const pineZone=fbm(x*.1+3,z*.1,29)>.56;let idx;const r0=R();
  if(r0<.06)idx=R()<.5?7:8;else if(pineZone)idx=4+(R()*3|0);else if(R()<.15)idx=4+(R()*3|0);else idx=pick([0,0,1,1,2,3]);
  if(bd<2.2||front&&bd<3.5)idx=[2,6,3][(R()*3)|0]; // small trees near the border
  if(pondE(x,z)<3.6&&(x-P.x)+(z-P.z)>0)continue; // keep the pond visible
  const r=rad[idx]*.95;if(onPath(x,z,r+1.0)||!free(x,z,r,{bm:1.1,rim:2}))continue;
  placed.push([x,z,r*.85]);trees.push({x,z,mesh:treeMeshes[idx]});}
 trees.sort((a,b)=>(a.x+a.z)-(b.x+b.z));
 return {ground,deco,trees,treeMeshes,pond:{x:P.x,z:P.z,rx:P.rx,rz:P.rz,box:P.box}};
};
})();
