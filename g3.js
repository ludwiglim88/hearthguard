/* G3: tiny WebGL renderer for Hearthguard. Iso orthographic camera matching P(): sx=32(X-Z), sy=16(X+Z)-39.2Y.
   World: X = tile x, Z = tile y, Y = up (1 unit ≈ 39.2 old pixels). */
(function(){
const G3={};
/* ---------- math ---------- */
const M4={
 id(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);},
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;},
 t(x,y,z){const m=M4.id();m[12]=x;m[13]=y;m[14]=z;return m;},
 s(x,y,z){const m=M4.id();m[0]=x;m[5]=y==null?x:y;m[10]=z==null?x:z;return m;},
 ry(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m;},
 rx(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m;},
 rz(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m;},
 ap(m,x,y,z){return[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];},
 an(m,x,y,z){const v=[m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z],l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];}
};
G3.M4=M4;
/* ---------- colours ---------- */
function rgb(c){if(Array.isArray(c))return c;const n=parseInt(c.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255];}
G3.rgb=rgb;
/* ---------- geometry builder ---------- */
class Builder{
 constructor(){this.P=[];this.N=[];this.C=[];this.E=[];this.st=[M4.id()];}
 get m(){return this.st[this.st.length-1];}
 save(){this.st.push(this.m.slice());return this;}
 restore(){this.st.pop();return this;}
 tr(x,y,z){this.st[this.st.length-1]=M4.mul(this.m,M4.t(x,y,z));return this;}
 rotY(a){this.st[this.st.length-1]=M4.mul(this.m,M4.ry(a));return this;}
 rotX(a){this.st[this.st.length-1]=M4.mul(this.m,M4.rx(a));return this;}
 rotZ(a){this.st[this.st.length-1]=M4.mul(this.m,M4.rz(a));return this;}
 sc(x,y,z){this.st[this.st.length-1]=M4.mul(this.m,M4.s(x,y,z));return this;}
 /* one flat triangle in local coords */
 tri(a,b,c,col,em){const m=this.m,A=M4.ap(m,...a),B=M4.ap(m,...b),C=M4.ap(m,...c);
  const u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[C[0]-A[0],C[1]-A[1],C[2]-A[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);
  if(this.ctr){const K=M4.ap(m,...this.ctr),g=[(A[0]+B[0]+C[0])/3-K[0],(A[1]+B[1]+C[1])/3-K[1],(A[2]+B[2]+C[2])/3-K[2]];if(n[0]*g[0]+n[1]*g[1]+n[2]*g[2]<0)n=n.map(q=>-q);}
  const k=rgb(col),e=em||0;for(const p of [A,B,C]){this.P.push(...p);this.N.push(...n);this.C.push(...k);this.E.push(e);}return this;}
 quad(a,b,c,d,col,em){return this.tri(a,b,c,col,em).tri(a,c,d,col,em);}
 /* tapered box: bottom w×d at y=0, top tw×td at y=h, centred; optional top offset (ox,oz) */
 fbox(w,d,tw,td,h,col,o={}){this.ctr=[(o.ox||0)/2,(o.y||0)+h*(tw||td?.5:.3),(o.oz||0)/2];const W=w/2,D=d/2,TW=tw/2,TD=td/2,ox=o.ox||0,oz=o.oz||0,y0=o.y||0,y1=y0+h,em=o.em||0;
  const b=[[-W,y0,-D],[W,y0,-D],[W,y0,D],[-W,y0,D]],t=[[-TW+ox,y1,-TD+oz],[TW+ox,y1,-TD+oz],[TW+ox,y1,TD+oz],[-TW+ox,y1,TD+oz]];
  const sides=o.sides||[col,col,col,col],top=o.top||col;
  // faces: -Z, +X, +Z, -X
  this.quad(b[1],b[0],t[0],t[1],sides[0],em);this.quad(b[2],b[1],t[1],t[2],sides[1],em);this.quad(b[3],b[2],t[2],t[3],sides[2],em);this.quad(b[0],b[3],t[3],t[0],sides[3],em);
  if(tw>0||td>0)this.quad(t[3],t[2],t[1],t[0],top,em);if(o.bottom)this.quad(b[0],b[1],b[2],b[3],col,em);this.ctr=null;return this;}
 box(w,h,d,col,o={}){return this.fbox(w,d,w,d,h,col,o);}
 /* chamfered box: box with bevelled top edge */
 cbox(w,h,d,col,bev,o={}){bev=bev==null?Math.min(w,d,h)*.15:bev;const y=o.y||0;this.box(w,h-bev,d,col,{y,sides:o.sides});this.fbox(w,d,w-2*bev,d-2*bev,bev,o.top||col,{y:y+h-bev,top:o.top||col});return this;}
 /* cylinder / cone / frustum along Y. seg segments, r1 bottom, r2 top */
 cyl(r1,r2,h,col,seg=12,o={}){this.ctr=[0,(o.y||0)+h*(r2>0?.5:.3),0];const y0=o.y||0,y1=y0+h,em=o.em||0,top=o.top||col;const pts=[];for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2+(o.rot||0);pts.push([Math.cos(a),Math.sin(a)]);}
  for(let i=0;i<seg;i++){const [c0,s0]=pts[i],[c1,s1]=pts[(i+1)%seg];const A=[c0*r1,y0,s0*r1],B=[c1*r1,y0,s1*r1],C=[c1*r2,y1,s1*r2],D=[c0*r2,y1,s0*r2];
   if(r2>0)this.quad(A,D,C,B,col,em);else this.tri(A,[0,y1,0],B,col,em);
   if(r2>0&&!o.open)this.tri([0,y1,0],[c1*r2,y1,s1*r2],[c0*r2,y1,s0*r2],top,em);if(o.bottom)this.tri([0,y0,0],[c0*r1,y0,s0*r1],[c1*r1,y0,s1*r1],col,em);}
  this.ctr=null;return this;}
 /* low-poly sphere (lat-long), centred at y=r by default unless o.c */
 sphere(r,col,seg=8,o={}){this.ctr=[0,o.cy||0,0];const cy=o.cy==null?0:o.cy,em=o.em||0,rings=Math.max(3,(seg/2)|0),sy=o.sy||1;
  const v=(i,j)=>{const th=i/rings*Math.PI,ph=j/seg*Math.PI*2;return[Math.sin(th)*Math.cos(ph)*r,cy+Math.cos(th)*r*sy,Math.sin(th)*Math.sin(ph)*r];};
  for(let i=0;i<rings;i++)for(let j=0;j<seg;j++){const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);if(i===0)this.tri(a,c,b,col,em);else if(i===rings-1)this.tri(a,d,b,col,em);else this.quad(a,d,c,b,col,em);}
  this.ctr=null;return this;}
 /* gable roof: ridge along X, width w (X) depth d (Z), height h, overhang */
 gable(w,d,h,col,o={}){this.ctr=[0,(o.y||0)+h*.3,0];const y=o.y||0,W=w/2,D=d/2,em=0,side=o.side||col,c2=o.c2||col;
  const a=[-W,y,-D],b=[W,y,-D],c=[W,y,D],e=[-W,y,D],r1=[-W,y+h,0],r2=[W,y+h,0];
  this.quad(b,a,r1,r2,c2);this.quad(e,c,r2,r1,col);this.tri(a,e,r1,side);this.tri(c,b,r2,side);this.ctr=null;return this;}
 merge(other){this.P.push(...other.P);this.N.push(...other.N);this.C.push(...other.C);this.E.push(...other.E);return this;}
}
G3.Builder=Builder;
G3.build=fn=>{const b=new Builder();fn(b);return G3.mesh(b);};
/* ---------- GL ---------- */
let gl,prog,sprog,shFB,shTex,shRB,SH=2048,meshes=[],iext=null,iprog=null,ibuf=null,idata=new Float32Array(21*128);G3.instancing=true;
const VS=`attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float e;
uniform mat4 VP;uniform mat4 M;uniform mat4 LVP;uniform float sway;uniform float time;uniform float nOff;
varying vec3 vN;varying vec3 vC;varying float vE;varying vec4 vL;varying vec3 vW;
void main(){vec4 w=M*vec4(p,1.);if(sway>0.)w.x-=sin(time*1.2+w.x*.35+w.z*.5)*sway*max(w.y,0.);vW=w.xyz;vN=normalize(mat3(M)*n);vC=c;vE=e;vL=LVP*vec4(w.xyz+vN*nOff,1.);gl_Position=VP*w;}`;
const FS=`precision mediump float;
varying vec3 vN;varying vec3 vC;varying float vE;varying vec4 vL;varying vec3 vW;
uniform sampler2D sh;uniform vec4 pl[6];uniform vec3 plc[6];uniform float mood;uniform float flash;uniform vec3 sun;uniform vec3 view;uniform float alpha;uniform vec4 tint;uniform float useSh;uniform float shSize;uniform vec4 grade;
float up(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shadow(){vec3 l=vL.xyz/vL.w*.5+.5;if(useSh<.5||l.x<0.||l.x>1.||l.y<0.||l.y>1.||l.z>1.)return 1.;if(useSh>1.5)return (l.z-.0012>up(texture2D(sh,l.xy)))?0.:1.;float s=0.;float o=1./shSize;
 for(int i=0;i<2;i++)for(int j=0;j<2;j++){float d=up(texture2D(sh,l.xy+(vec2(float(i),float(j))-.5)*o*1.4));s+=(l.z-.0012>d)?0.:1.;}return s/4.;}
void main(){vec3 N=normalize(vN);float nd=dot(N,sun);float dif=nd>0.?nd*shadow():0.;
 float hemi=.5+.5*N.y;vec3 amb=mix(vec3(.46,.40,.36),vec3(.66,.74,.88),hemi);
 vec3 sc=mix(vec3(1.,.92,.78),vec3(.42,.52,.9),mood);amb*=mix(vec3(1.),vec3(.34,.40,.68),mood);
 vec3 col=vC*(amb*.72+sc*dif*.78)+vC*flash*.55*vec3(.85,.9,1.);
 float rim=pow(1.-max(dot(N,view),0.),2.+1.-mood)*(.18+.4*mood);col+=rim*mix(vec3(1.,.95,.85),vec3(.55,.7,1.),mood);
 if(mood>.01)for(int i=0;i<6;i++){if(pl[i].w<=0.)continue;vec3 dv=pl[i].xyz-vW;float d=length(dv);if(d>=pl[i].w)continue;col+=vC*plc[i]*mood*(1.-d/pl[i].w)*max(.3,dot(N,dv/max(d,.001)));}
 float fr=grade.w*smoothstep(.45,.85,N.y)*(1.-vE);col=mix(col,vec3(.9,.94,1.)*(amb*.95+sc*dif*.55)+.04,fr);
 col*=mix(.72,1.,clamp(vW.y*2.2+.35,0.,1.));
 float lum=dot(col,vec3(.3,.59,.11));col=mix(col,lum*grade.rgb,.42*mood);
 col=mix(col,vC*(1.35+mood*.6)+.08,vE);
 col=mix(col,tint.rgb,tint.a);
 gl_FragColor=vec4(col,alpha);}`;
/* instanced variant (ANGLE_instanced_arrays): per-instance matrix, tint and alpha; used for particles, ground discs and any mesh repeated >=4 times */
const IVS=`attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float e;attribute vec4 i0;attribute vec4 i1;attribute vec4 i2;attribute vec4 i3;attribute vec4 it;attribute float ia;
uniform mat4 VP;uniform mat4 LVP;uniform float nOff;
varying vec3 vN;varying vec3 vC;varying float vE;varying vec4 vL;varying vec3 vW;varying float vA;varying vec4 vT;
void main(){mat4 M=mat4(i0,i1,i2,i3);vec4 w=M*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(M)*n);vC=c;vE=e;vL=LVP*vec4(w.xyz+vN*nOff,1.);vA=ia;vT=it;gl_Position=VP*w;}`;
const IFS=FS.replace('uniform float alpha;uniform vec4 tint;','').replace('precision mediump float;','precision mediump float;\nvarying float vA;varying vec4 vT;\n#define alpha vA\n#define tint vT\n');
const SVS=`attribute vec3 p;uniform mat4 LVP;uniform mat4 M;void main(){gl_Position=LVP*M*vec4(p,1.);}`;
const SFS=`precision highp float;vec4 pk(float d){vec4 e=fract(d*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);return e;}void main(){gl_FragColor=pk(gl_FragCoord.z);}`;
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
function program(vs,fs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const loc={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const u=gl.getActiveUniform(p,i);loc[u.name]=gl.getUniformLocation(p,u.name);}
 const at={};const na=gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);for(let i=0;i<na;i++){const a=gl.getActiveAttrib(p,i);at[a.name]=gl.getAttribLocation(p,a.name);}return{p,loc,at};}
G3.init=canvas=>{gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false});if(!gl)return false;
 prog=program(VS,FS);sprog=program(SVS,SFS);
 iext=gl.getExtension('ANGLE_instanced_arrays');if(iext){try{iprog=program(IVS,IFS);ibuf=gl.createBuffer();}catch(e){console.warn('G3 instancing off',e);iprog=null;}}
 SH=Math.min((window.devicePixelRatio>=3||innerWidth<500)?1024:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
 shTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SH,SH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const rb=gl.createRenderbuffer();shRB=rb;gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,SH,SH);
 shFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shFB);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shTex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);return true;};
let UID=0;G3.mesh=b=>{const m={n:b.P.length/3,bufs:{},uid:++UID};if(!gl){m.b=b;return m;}m.src={};for(const [k,arr,sz] of [['p',b.P,3],['n',b.N,3],['c',b.C,3],['e',b.E,1]]){const f=arr instanceof Float32Array?arr:new Float32Array(arr);m.src[k]=f;const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);m.bufs[k]=[buf,sz];}
 const P=m.src.p;let y1=0,x0=1e9,y0=1e9,z0=1e9,x1=-1e9,yy1=-1e9,z1=-1e9;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1],z=P[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>yy1)yy1=y;if(z<z0)z0=z;if(z>z1)z1=z;if(y>y1)y1=y;}m.h=y1;
 if(P.length){const cx=(x0+x1)/2,cy=(y0+yy1)/2,cz=(z0+z1)/2;let r=0;for(let i=0;i<P.length;i+=3){const d=(P[i]-cx)**2+(P[i+1]-cy)**2+(P[i+2]-cz)**2;if(d>r)r=d;}m.bs=[cx,cy,cz,Math.sqrt(r)];}return m;};
/* merge many [mesh,M] pairs into one static mesh (pre-transformed). Used for walls, traps, static decor and merged unit poses. */
G3.merge=items=>{let n=0;for(const it of items)if(it[0]&&it[0].src)n+=it[0].n;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),E=new Float32Array(n);let o=0;
 for(const [mesh,M] of items){if(!mesh||!mesh.src)continue;const sp=mesh.src.p,sn=mesh.src.n,sc=mesh.src.c,se=mesh.src.e,k=mesh.n;
  for(let i=0;i<k;i++){const a=i*3,x=sp[a],y=sp[a+1],z=sp[a+2],q=(o+i)*3;P[q]=M[0]*x+M[4]*y+M[8]*z+M[12];P[q+1]=M[1]*x+M[5]*y+M[9]*z+M[13];P[q+2]=M[2]*x+M[6]*y+M[10]*z+M[14];
   const nx=sn[a],ny=sn[a+1],nz=sn[a+2];let u=M[0]*nx+M[4]*ny+M[8]*nz,v=M[1]*nx+M[5]*ny+M[9]*nz,w=M[2]*nx+M[6]*ny+M[10]*nz;const l=Math.hypot(u,v,w)||1;N[q]=u/l;N[q+1]=v/l;N[q+2]=w/l;
   C[q]=sc[a];C[q+1]=sc[a+1];C[q+2]=sc[a+2];E[o+i]=se[i];}o+=k;}
 return G3.mesh({P,N,C,E});};
G3.free=m=>{if(gl&&m&&m.bufs)for(const k in m.bufs)gl.deleteBuffer(m.bufs[k][0]);};
/* ---------- camera / lights ---------- */
const VIEW=[.6124,.5,.6124],L=(()=>{const v=[.32,-1.05,-.8],l=Math.hypot(...v);return v.map(q=>q/l);})(),SUN=L.map(q=>-q);
G3.camVP=(zoom,ox,oy,W,H)=>{const a=2*zoom/W,b=2*zoom/H,m=new Float32Array(16);
 // clipX = a*(32X-32Z)+2ox/W-1 ; clipY = -b*(16X-39.2Y+16Z)-2oy/H+1 ; clipZ=-(v-30)/48
 m[0]=a*32;m[4]=0;m[8]=-a*32;m[12]=2*ox/W-1;
 m[1]=-b*16;m[5]=b*39.2;m[9]=-b*16;m[13]=1-2*oy/H;
 m[2]=-VIEW[0]/48;m[6]=-VIEW[1]/48;m[10]=-VIEW[2]/48;m[14]=30/48;
 m[3]=0;m[7]=0;m[11]=0;m[15]=1;return m;};
G3.lightVP=(cx,cz,S)=>{const f=L,up=[0,1,0];let r=[f[1]*up[2]-f[2]*up[1],f[2]*up[0]-f[0]*up[2],f[0]*up[1]-f[1]*up[0]];let l=Math.hypot(...r);r=r.map(q=>q/l);const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
 const c=[cx,0,cz],D=60,m=new Float32Array(16);const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 m[0]=r[0]/S;m[4]=r[1]/S;m[8]=r[2]/S;m[12]=-dot(r,c)/S;
 m[1]=u[0]/S;m[5]=u[1]/S;m[9]=u[2]/S;m[13]=-dot(u,c)/S;
 m[2]=f[0]/D;m[6]=f[1]/D;m[10]=f[2]/D;m[14]=-dot(f,c)/D;
 m[3]=0;m[7]=0;m[11]=0;m[15]=1;return m;};
/* ---------- frame ---------- */
let VPm,LVPm,useShadow=true,moodV=0,flashV=0,frameN=0,PL=new Float32Array(24),PLC=new Float32Array(18);
G3.setLights=(arr)=>{PL.fill(0);PLC.fill(0);arr.slice(0,6).forEach((l,i)=>{PL[i*4]=l[0];PL[i*4+1]=l[1];PL[i*4+2]=l[2];PL[i*4+3]=l[3];PLC[i*3]=l[4];PLC[i*3+1]=l[5];PLC[i*3+2]=l[6];});};
let SE=1;G3.shadowEveryMin=1;Object.defineProperty(G3,'shadowEvery',{get(){return SE;},set(v){SE=Math.max(v|0||1,G3.shadowEveryMin||1);}});
G3.setMood=v=>{moodV=v;};let GR=new Float32Array([.62,.74,1.15,0]);G3.setGrade=(r,g,b,f)=>{GR[0]=r;GR[1]=g;GR[2]=b;GR[3]=f||0;};G3.setFlash=v=>{flashV=v;};
G3.setShadow=v=>{useShadow=v;};
/* render-resolution scale (quality auto-adjust lowers it; the canvas is CSS-stretched to the screen) */
G3.resScale=1;G3.cull=true;G3.stats={draws:0,tris:0,culled:0,shadowDraws:0};
G3.begin=(W,H,DPR,zoom,ox,oy,cx,cz,S)=>{const c=gl.canvas,k=DPR*G3.resScale;if(c.width!==Math.round(W*k)||c.height!==Math.round(H*k)){c.width=Math.round(W*k);c.height=Math.round(H*k);}
 VPm=G3.camVP(zoom,ox,oy,W,H);
 /* fit the shadow frustum to what is on screen (sharper shadows when zoomed in), snapped to shadow texels so it doesn't shimmer */
 if(useShadow&&G3.fitShadow!==false&&S>12){const f=fitLight(VPm,S);LVPm=f.m;if(Math.abs(f.S-shS)>shS*.04||Math.hypot(f.a-shA,f.b-shB)>shS*.12)G3.shadowDirty=true;fitCur=f;}
 else{LVPm=G3.lightVP(cx,cz,S);fitCur=null;}G3.list=[];
 /* NDC half-extent of one world unit, for conservative bounding-sphere culling */
 cullX=Math.abs(VPm[0])+Math.abs(VPm[4])+Math.abs(VPm[8]);cullY=Math.abs(VPm[1])+Math.abs(VPm[5])+Math.abs(VPm[9]);};
let cullX=1,cullY=1,fitCur=null,shS=0,shA=0,shB=0,LVPsh=null;
const LR=(()=>{const f=L,up=[0,1,0];let r=[f[1]*up[2]-f[2]*up[1],f[2]*up[0]-f[0]*up[2],f[0]*up[1]-f[1]*up[0]];const l=Math.hypot(...r);r=r.map(q=>q/l);const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];return{r,u};})();
function fitLight(V,Smax){
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const r=LR.r,u=LR.u;let ra0=1e9,ra1=-1e9,ub0=1e9,ub1=-1e9;
 for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=(sx-V[12])/V[0],qq=(sy-V[13])/V[1];/* p=X-Z, qq=X+Z on the ground plane */
  const X=(p+qq)/2,Z=(qq-p)/2;
  for(const [dx,dz,dy] of [[0,0,0],[2.5,2.5,0],[-2,-2,0],[0,0,4]]){const wx=X+dx,wz=Z+dz,wy=dy;const pr=r[0]*wx+r[1]*wy+r[2]*wz,pu=u[0]*wx+u[1]*wy+u[2]*wz;if(pr<ra0)ra0=pr;if(pr>ra1)ra1=pr;if(pu<ub0)ub0=pu;if(pu>ub1)ub1=pu;}}
 let S=Math.max(ra1-ra0,ub1-ub0)/2+1.5;S=Math.min(Smax,Math.max(6,Math.ceil(S/1.5)*1.5));
 const tx=2*S/SH;let ca=Math.round((ra0+ra1)/2/tx)*tx,cb=Math.round((ub0+ub1)/2/tx)*tx;
 const f=L,D=60,m=new Float32Array(16),cX=0,cZ=0;
 m[0]=r[0]/S;m[4]=r[1]/S;m[8]=r[2]/S;m[12]=-ca/S;
 m[1]=u[0]/S;m[5]=u[1]/S;m[9]=u[2]/S;m[13]=-cb/S;
 /* depth: centre the 60-unit range on the ground point under the view centre */
 const gx=(r[0]*ca+u[0]*cb),gz=(r[2]*ca+u[2]*cb);const fd=f[0]*gx+f[2]*gz;
 m[2]=f[0]/D;m[6]=f[1]/D;m[10]=f[2]/D;m[14]=-fd/D;m[3]=0;m[7]=0;m[11]=0;m[15]=1;return{m,S,a:ca,b:cb};}
function visible(mesh,M){const b=mesh.bs;if(!b)return true;const x=b[0],y=b[1],z=b[2];
 const wx=M[0]*x+M[4]*y+M[8]*z+M[12],wy=M[1]*x+M[5]*y+M[9]*z+M[13],wz=M[2]*x+M[6]*y+M[10]*z+M[14];
 const sc=Math.max(Math.abs(M[0])+Math.abs(M[1])+Math.abs(M[2]),Math.abs(M[4])+Math.abs(M[5])+Math.abs(M[6]),Math.abs(M[8])+Math.abs(M[9])+Math.abs(M[10])),r=b[3]*sc;
 const cx=VPm[0]*wx+VPm[4]*wy+VPm[8]*wz+VPm[12],cy=VPm[1]*wx+VPm[5]*wy+VPm[9]*wz+VPm[13];
 /* shadows reach ~2 units beyond a caster: keep a margin so off-screen casters still shade the edge */
 return Math.abs(cx)-(r+1.6)*cullX<=1&&Math.abs(cy)-(r+1.6)*cullY<=1;}
const NOOPT={};
G3.add=(mesh,M,o)=>{if(mesh&&mesh.n){if(G3.cull&&!visible(mesh,M)){G3.stats.culled++;return;}G3.list.push({mesh,M,o:o||NOOPT});}};
/* shadow-map resolution (quality auto-adjust) */
G3.setShadowSize=n=>{if(!gl)return;n=Math.min(n,gl.getParameter(gl.MAX_TEXTURE_SIZE));if(n===SH)return;SH=n;gl.bindTexture(gl.TEXTURE_2D,shTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SH,SH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.bindRenderbuffer(gl.RENDERBUFFER,shRB);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,SH,SH);G3.shadowDirty=true;};
G3.shadowSize=()=>SH;
let lastMesh=null,lastProg=null;
function bind(pr,mesh,attrs){if(mesh===lastMesh&&pr===lastProg)return;lastMesh=mesh;lastProg=pr;for(const k of attrs){const loc=pr.at[k];if(loc==null||loc<0)continue;const [buf,sz]=mesh.bufs[k];gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,sz,gl.FLOAT,false,0,0);}}
G3.end=()=>{const list=G3.list;G3.lastList=list;G3.world=0;G3.stats.culled0=G3.stats.culled;G3.stats.culled=0;lastMesh=null;lastProg=null;
 frameN++;if(useShadow&&(frameN%G3.shadowEvery===0||G3.shadowDirty||!LVPsh)){G3.shadowDirty=false;LVPsh=LVPm;if(fitCur){shS=fitCur.S;shA=fitCur.a;shB=fitCur.b;}else shS=0;gl.bindFramebuffer(gl.FRAMEBUFFER,shFB);gl.viewport(0,0,SH,SH);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(sprog.p);gl.uniformMatrix4fv(sprog.loc.LVP,false,LVPm);gl.disable(gl.BLEND);
  let sd=0;for(const it of list){if(it.o.noCast||it.o.alpha<1)continue;gl.uniformMatrix4fv(sprog.loc.M,false,it.M);bind(sprog,it.mesh,PA);gl.drawArrays(gl.TRIANGLES,0,it.mesh.n);sd++;}G3.stats.shadowDraws=sd;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
 gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const fl=flashV,tm=(performance.now()/1000)%1000;flashV=0;
 const frameU=pr=>{const U=pr.loc;gl.uniformMatrix4fv(U.VP,false,VPm);gl.uniformMatrix4fv(U.LVP,false,useShadow&&LVPsh?LVPsh:LVPm);gl.uniform3fv(U.sun,SUN);gl.uniform3fv(U.view,VIEW);gl.uniform1f(U.useSh,useShadow?(G3.shadowTaps===1?2:1):0);gl.uniform1f(U.mood,moodV);if(U['pl[0]'])gl.uniform4fv(U['pl[0]'],PL);if(U['plc[0]'])gl.uniform3fv(U['plc[0]'],PLC);gl.uniform1f(U.flash,fl);gl.uniform1f(U.shSize,SH);if(U.grade)gl.uniform4fv(U.grade,GR);if(U.sh)gl.uniform1i(U.sh,0);if(U.time)gl.uniform1f(U.time,tm);if(U.nOff)gl.uniform1f(U.nOff,G3.normalOffset==null?1.5*2*(shS||36)/SH:G3.normalOffset);};
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shTex);
 const inst=!!(iprog&&G3.instancing);let iU=false;if(inst){gl.useProgram(iprog.p);frameU(iprog);}
 gl.useProgram(prog.p);lastMesh=null;const U=prog.loc;frameU(prog);
 /* redundant-uniform elimination: most draws share alpha 1 / no tint */
 let lA=-1,lS=-1,t0=-1,t1=-1,t2=-1,t3=-1,tris=0,calls=0;
 const drawInst=(items,i0,n)=>{const mesh=items[i0].mesh;if(idata.length<n*21)idata=new Float32Array(n*42);
  for(let j=0;j<n;j++){const it=items[i0+j],M=it.M,o=j*21,t=it.o.tint||Z4;for(let k=0;k<16;k++)idata[o+k]=M[k];idata[o+16]=t[0];idata[o+17]=t[1];idata[o+18]=t[2];idata[o+19]=t[3];idata[o+20]=it.o.alpha==null?1:it.o.alpha;}
  gl.useProgram(iprog.p);lastMesh=null;bind(iprog,mesh,MA);gl.bindBuffer(gl.ARRAY_BUFFER,ibuf);gl.bufferData(gl.ARRAY_BUFFER,idata.subarray(0,n*21),gl.STREAM_DRAW);
  const A=iprog.at,ls=[];for(let k=0;k<4;k++){const l=A['i'+k];gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,84,k*16);iext.vertexAttribDivisorANGLE(l,1);ls.push(l);}
  gl.enableVertexAttribArray(A.it);gl.vertexAttribPointer(A.it,4,gl.FLOAT,false,84,64);iext.vertexAttribDivisorANGLE(A.it,1);ls.push(A.it);
  gl.enableVertexAttribArray(A.ia);gl.vertexAttribPointer(A.ia,1,gl.FLOAT,false,84,80);iext.vertexAttribDivisorANGLE(A.ia,1);ls.push(A.ia);
  iext.drawArraysInstancedANGLE(gl.TRIANGLES,0,mesh.n,n);for(const l of ls){iext.vertexAttribDivisorANGLE(l,0);gl.disableVertexAttribArray(l);}
  gl.useProgram(prog.p);lastMesh=null;lastProg=null;tris+=mesh.n*n;calls++;};
 const draw=it=>{gl.uniformMatrix4fv(U.M,false,it.M);const a=it.o.alpha==null?1:it.o.alpha;if(a!==lA){lA=a;gl.uniform1f(U.alpha,a);}
  const t=it.o.tint||Z4;if(t[0]!==t0||t[1]!==t1||t[2]!==t2||t[3]!==t3){t0=t[0];t1=t[1];t2=t[2];t3=t[3];gl.uniform4fv(U.tint,t);}
  const sw=it.o.sway||0;if(sw!==lS){lS=sw;gl.uniform1f(U.sway,sw);}
  bind(prog,it.mesh,MA);gl.drawArrays(gl.TRIANGLES,0,it.mesh.n);tris+=it.mesh.n;calls++;};
 gl.disable(gl.BLEND);OP.length=0;TR.length=0;for(const it of list)(it.o.alpha<1?TR:OP).push(it);OP.sort(byUid);
 /* opaque: runs of the same mesh (sorted by uid) of 4+ become one instanced draw (no sway in the instanced path) */
 for(let i=0;i<OP.length;){let j=i+1;const m=OP[i].mesh;while(j<OP.length&&OP[j].mesh===m)j++;let n=j-i;
  if(inst&&n>=4){let k=i;while(k<j){if(OP[k].o.sway){draw(OP[k]);k++;continue;}let e=k;while(e<j&&!OP[e].o.sway)e++;if(e-k>=4)drawInst(OP,k,e-k);else for(let q=k;q<e;q++)draw(OP[q]);k=e;}}else for(let q=i;q<j;q++)draw(OP[q]);i=j;}
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 /* translucent: stable-sorted by layer (0 ground decals .. 3 sparks); inside a layer every mesh used 4+ times is drawn instanced where its first item sits */
 for(const it of TR)it.L=it.o.layer==null?1:it.o.layer;TR.sort(byLayer);
 if(inst){CNT.clear();for(const it of TR){const k=it.mesh.uid*8+it.L;CNT.set(k,(CNT.get(k)||0)+1);}
  for(let i=0;i<TR.length;i++){const it=TR[i];if(it.done)continue;const k=it.mesh.uid*8+it.L;if(!it.o.sway&&CNT.get(k)>=4){GRP.length=0;for(let j=i;j<TR.length&&TR[j].L===it.L;j++){const q=TR[j];if(!q.done&&q.mesh===it.mesh&&!q.o.sway){GRP.push(q);q.done=1;}}drawInst(GRP,0,GRP.length);}else draw(it);}
  for(const it of TR)it.done=0;}
 else for(const it of TR)draw(it);
 gl.depthMask(true);gl.disable(gl.BLEND);
 G3.stats.draws=list.length;G3.stats.calls=calls;G3.stats.tris=tris/3|0;};
const Z4=new Float32Array(4),PA=['p'],MA=['p','n','c','e'],OP=[],TR=[],GRP=[],CNT=new Map(),byUid=(a,b)=>(a.mesh.uid||0)-(b.mesh.uid||0),byLayer=(a,b)=>a.L-b.L;
G3.ok=()=>!!gl;
window.G3=G3;
})();
