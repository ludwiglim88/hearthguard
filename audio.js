/* ==== Hearthguard audio ====
   Music: the approved soundtrack engine from music/index.html, ported as-is (drum kit D, bass, rhodes, vibe, horn,
   fill engine F, poly layers, five tracks). Only the page UI and the visualiser were removed; each deck gets its own
   gain inputs so two tracks can crossfade.
   SFX: small synthesised voices with per-type rate limits, a global voice cap, shared noise buffers and a limiter.
   Ambience: rain, wind, blood-moon rumble, crickets, daytime birds and the intro fire crackle.
   API: HGAudio.music.play(id)/stop()/volume, HGAudio.sfx(name,opts), HGAudio.unlock(), HGAudio.state(), HGAudio.stats.
   Game hooks are installed through window.__hg.__hook (a one-line bridge in hearthguard.html), so the game code itself
   only needs that bridge plus this script tag. */
(function(){
const HG=window.HGAudio={};
const ACtor=window.AudioContext||window.webkitAudioContext;
let ac=null;

/* ======================= music engine (verbatim port) ======================= */
function makeEngine(ac,bus){
const comp=bus.comp,revIn=bus.rev,drumBus=bus.drum,roomIn=bus.room,noiseBuf=bus.noise;
let openHat=null,cur=null,step=0,nextT=0,startT=0,stopAt=0;
const NOP=()=>{};
const mtof=m=>440*Math.pow(2,(m-69)/12),R=()=>Math.random(),pick=a=>a[Math.floor(R()*a.length)];
function out(g,pan=0,wet=.15){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(comp);if(wet){const w=ac.createGain();w.gain.value=wet;p.connect(w);w.connect(revIn);}return p;}
function dout(g,pan=0,rm=.2){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(drumBus);if(rm){const w=ac.createGain();w.gain.value=rm;p.connect(w);w.connect(roomIn);}return p;}
function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(peak,.0002),t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d);}
function noise(t,dur){const s=ac.createBufferSource();s.buffer=noiseBuf;s.start(t,R()*1.5);s.stop(t+dur);return s;}
/* drums */
const D={
 kick(t,v){v*=.68;const b=ac.createOscillator(),g=ac.createGain();b.frequency.setValueAtTime(92,t);b.frequency.exponentialRampToValueAtTime(57,t+.045);env(g,t,.001,v*1,.32);b.connect(g);dout(g,0,.04);b.start(t);b.stop(t+.4);
   const m=ac.createOscillator(),g1=ac.createGain();m.frequency.setValueAtTime(118,t);m.frequency.exponentialRampToValueAtTime(96,t+.05);env(g1,t,.001,v*.28,.11);m.connect(g1);dout(g1,0,.04);m.start(t);m.stop(t+.18);
   const n=noise(t,.12),lp=ac.createBiquadFilter(),g2=ac.createGain();lp.type='lowpass';lp.frequency.value=190;env(g2,t,.001,v*.55,.07);n.connect(lp);lp.connect(g2);dout(g2,0,.05);
   const c=noise(t,.03),bp=ac.createBiquadFilter(),g3=ac.createGain();bp.type='bandpass';bp.frequency.value=3300;bp.Q.value=1;env(g3,t,.0005,v*(.18+.2*v),.014);c.connect(bp);bp.connect(g3);dout(g3,0,.02);},
 snare(t,v,pan=-.05){const ws=noise(t,.45),hp=ac.createBiquadFilter(),pk=ac.createBiquadFilter(),lp=ac.createBiquadFilter(),g=ac.createGain();hp.type='highpass';hp.frequency.value=1800;pk.type='peaking';pk.frequency.value=5200;pk.gain.value=4;lp.type='lowpass';lp.frequency.value=5200+8000*v;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*.62,t+.002);g.gain.exponentialRampToValueAtTime(v*.18,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.16+.16*v);ws.connect(hp);hp.connect(pk);pk.connect(lp);lp.connect(g);dout(g,pan,.42);
   for(const [fq,lv,dc] of [[186,.55,.13],[291,.26,.08],[338,.2,.06],[446,.1,.05]]){const o=ac.createOscillator(),g2=ac.createGain();o.frequency.setValueAtTime(fq*1.08,t);o.frequency.exponentialRampToValueAtTime(fq,t+.02);env(g2,t,.0008,v*lv,dc);o.connect(g2);dout(g2,pan,.3);o.start(t);o.stop(t+dc+.05);}
   const st=noise(t,.02),sf=ac.createBiquadFilter(),sg=ac.createGain();sf.type='bandpass';sf.frequency.value=6500;sf.Q.value=.8;env(sg,t,.0004,v*.3,.008);st.connect(sf);sf.connect(sg);dout(sg,pan,.1);},
 clap(t,v){for(const d of [0,.009,.018,.03]){const n=noise(t+d,.12),f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.frequency.value=1250;f.Q.value=1.4;env(g,t+d,.001,v*(d===.03?.7:.45),d===.03?.16:.012);n.connect(f);f.connect(g);dout(g,.05,.45);}},
 rim(t,v){const o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();o.type='square';o.frequency.value=1720;f.type='bandpass';f.frequency.value=1900;f.Q.value=3;env(g,t,.0008,v*.4,.03);o.connect(f);f.connect(g);dout(g,.12,.4);o.start(t);o.stop(t+.06);
   const o2=ac.createOscillator(),g2=ac.createGain();o2.type='triangle';o2.frequency.value=510;env(g2,t,.0008,v*.35,.04);o2.connect(g2);dout(g2,.12,.3);o2.start(t);o2.stop(t+.07);},
 metal(t,v,base,hp,dec,pan,keep){const g=ac.createGain(),h=ac.createBiquadFilter();h.type='highpass';h.frequency.value=hp;
   const n=noise(t,dec+.08);for(const [fq,q,lv] of [[hp*1.25,2.2,1],[hp*1.62,2.8,.8],[hp*2.1,1.5,.5]]){const b=ac.createBiquadFilter(),bg=ac.createGain();b.type='bandpass';b.frequency.value=fq;b.Q.value=q;bg.gain.value=lv;n.connect(b);b.connect(bg);bg.connect(h);}
   const f=ac.createBiquadFilter(),fg=ac.createGain();f.type='bandpass';f.frequency.value=hp*1.4;f.Q.value=.7;fg.gain.value=.12;for(const r of [2,3,4.16,5.43,6.79,8.21]){const o=ac.createOscillator();o.type='square';o.frequency.value=base*r*(.99+R()*.02);o.connect(f);o.start(t);o.stop(t+dec+.06);}f.connect(fg);fg.connect(h);
   h.connect(g);env(g,t,.001,v*1.6,dec);dout(g,pan,.18);return g;},
 hat(t,v,open){if(openHat&&!open){try{openHat.gain.cancelScheduledValues(t);openHat.gain.setTargetAtTime(.0001,t,.008);}catch(e){}openHat=null;}const g=D.metal(t,v*.26,54,7600,open?.34:.038,.32);if(open)openHat=g;},
 pedal(t,v){D.metal(t,v*.18,54,7000,.05,.32);},
 ride(t,v,bell){const g=ac.createGain();for(const [fq,lv,dc] of [[367,.18,1.6],[551,.14,1.4],[734,bell?.5:.18,1.2],[1047,bell?.45:.16,1],[1531,.14,.9],[2311,.12,.7],[3107,.1,.6],[4211,.08,.5]]){const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=fq*(.995+R()*.01);env(og,t,.001,v*lv*.12,dc*(bell?1.3:1));o.connect(og);og.connect(g);o.start(t);o.stop(t+dc*1.4+.1);}
   const n=noise(t,1.4),f=ac.createBiquadFilter(),ng=ac.createGain();f.type='highpass';f.frequency.value=5200;env(ng,t,.001,v*.09,1.1);n.connect(f);f.connect(ng);ng.connect(g);
   const c=noise(t,.02),cf=ac.createBiquadFilter(),cg=ac.createGain();cf.type='bandpass';cf.frequency.value=6000;env(cg,t,.0004,v*.2,.01);c.connect(cf);cf.connect(cg);cg.connect(g);g.gain.value=1;dout(g,-.35,.2);},
 crash(t,v){const n=noise(t,2.4),hp=ac.createBiquadFilter(),bp=ac.createBiquadFilter(),g=ac.createGain();hp.type='highpass';hp.frequency.value=3000;bp.type='peaking';bp.frequency.setValueAtTime(9000,t);bp.frequency.exponentialRampToValueAtTime(5000,t+1.5);bp.gain.value=5;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*.32,t+.004);g.gain.exponentialRampToValueAtTime(v*.12,t+.3);g.gain.exponentialRampToValueAtTime(.0001,t+2.2);n.connect(hp);hp.connect(bp);bp.connect(g);dout(g,.45,.3);
   for(const fq of [420,690,1130,1780]){const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=fq;env(og,t,.001,v*.02,1.2);o.connect(og);dout(og,.45,.2);o.start(t);o.stop(t+1.4);}},
 brush(t,v,dur){const n=noise(t,dur+.1),f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.frequency.value=3200;f.Q.value=.5;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.14,t+dur*.55);g.gain.linearRampToValueAtTime(.0001,t+dur);n.connect(f);f.connect(g);dout(g,-.15,.3);},
 shaker(t,v){const n=noise(t,.09),f=ac.createBiquadFilter(),g=ac.createGain();f.type='bandpass';f.frequency.value=7800;f.Q.value=1.2;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.17,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.07);n.connect(f);f.connect(g);dout(g,.45,.15);},
 tom(t,v,fq){for(const [mul,lv,dc] of [[1,.7,.38],[1.52,.22,.16],[2.1,.08,.08]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(fq*mul*1.25,t);o.frequency.exponentialRampToValueAtTime(fq*mul,t+.05);o.frequency.linearRampToValueAtTime(fq*mul*.94,t+dc);env(g,t,.001,v*lv,dc);o.connect(g);dout(g,fq>180?.3:-.3,.35);o.start(t);o.stop(t+dc+.05);}
   const n=noise(t,.05),nf=ac.createBiquadFilter(),ng=ac.createGain();nf.type='bandpass';nf.frequency.value=Math.min(5000,fq*8);nf.Q.value=.8;env(ng,t,.0005,v*.22,.025);n.connect(nf);nf.connect(ng);dout(ng,0,.2);},
 bell(t,v){for(const fq of [562,845]){const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='square';o.frequency.value=fq;f.type='bandpass';f.frequency.value=fq*1.2;f.Q.value=2.5;env(g,t,.001,v*.16,.22);o.connect(f);f.connect(g);dout(g,-.4,.2);o.start(t);o.stop(t+.3);}},
 conga(t,v,hi){const fq=hi?330:220,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(fq*1.35,t);o.frequency.exponentialRampToValueAtTime(fq,t+.025);env(g,t,.001,v*.5,hi?.16:.24);o.connect(g);dout(g,hi?.5:-.5,.3);o.start(t);o.stop(t+.3);
   const n=noise(t,.02),f=ac.createBiquadFilter(),g2=ac.createGain();f.type='bandpass';f.frequency.value=hi?2600:1700;env(g2,t,.0005,v*.25,.015);n.connect(f);f.connect(g2);dout(g2,hi?.5:-.5,.2);},
 block(t,v){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=1080;env(g,t,.0005,v*.3,.05);o.connect(g);dout(g,.6,.35);o.start(t);o.stop(t+.08);}
};
for(const k of Object.keys(D)){if(k==='metal')continue;const f=D[k];D[k]=(t,v,...a)=>f(t+(R()-.5)*.006,v*(.93+R()*.14),...a);}
/* pitched */
function bass(t,m,v,dur,fl=''){const ghost=fl.includes('g'),pop=fl.includes('p'),sl=fl.includes('s');const g=ac.createGain(),f=ac.createBiquadFilter(),fq=mtof(m);f.type='lowpass';f.Q.value=pop?4:1.5;
  const top=ghost?420:pop?3200:1400+v*500;f.frequency.setValueAtTime(top,t);f.frequency.exponentialRampToValueAtTime(ghost?250:pop?700:360,t+(pop?.12:.18));
  for(const [ty,mul,lv] of [['triangle',1,1],['sine',2,.25],[pop?'sawtooth':'sine',1,pop?.25:0]]){if(!lv)continue;const o=ac.createOscillator(),gg=ac.createGain();o.type=ty;
    if(sl){o.frequency.setValueAtTime(fq*mul*Math.pow(2,-2/12),t);o.frequency.exponentialRampToValueAtTime(fq*mul,t+.07);}else o.frequency.value=fq*mul;
    gg.gain.value=lv;o.connect(gg);gg.connect(f);o.start(t);o.stop(t+dur+.12);}
  if(ghost||pop){const n=noise(t,.03),nf=ac.createBiquadFilter(),ng=ac.createGain();nf.type='bandpass';nf.frequency.value=ghost?900:2200;env(ng,t,.0005,v*(ghost?.25:.18),.02);n.connect(nf);nf.connect(ng);out(ng,0,0);}
  f.connect(g);env(g,t,.005,v*(ghost?.35:.55),ghost?.06:dur);out(g,0,.05);}
function rhodes(t,ms,v,dur){for(const m of ms){const c=ac.createOscillator(),mo=ac.createOscillator(),mg=ac.createGain(),g=ac.createGain(),fq=mtof(m);
  c.frequency.value=fq;mo.frequency.value=fq*1;mg.gain.setValueAtTime(fq*2.2,t);mg.gain.exponentialRampToValueAtTime(fq*.15,t+.4);mo.connect(mg);mg.connect(c.frequency);
  env(g,t,.004,v*.09,dur);c.connect(g);out(g,(m%7-3)/9,.3);c.start(t);mo.start(t);c.stop(t+dur+.1);mo.stop(t+dur+.1);}}
function vibe(t,m,v,dur){const g=ac.createGain(),tr=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=5.2;lg.gain.value=.35;l.connect(lg);lg.connect(tr.gain);tr.gain.value=.65;
  for(const [mul,lv] of [[1,1],[4,.12],[10,.03]]){const o=ac.createOscillator(),gg=ac.createGain();o.frequency.value=mtof(m)*mul;gg.gain.value=lv;o.connect(gg);gg.connect(tr);o.start(t);o.stop(t+dur+.1);}
  tr.connect(g);env(g,t,.003,v*.16,dur);out(g,.2,.4);l.start(t);l.stop(t+dur+.1);}
function horn(t,m,v,dur,pan=0){const g=ac.createGain(),f=ac.createBiquadFilter();f.type='lowpass';f.Q.value=2;f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(2600,t+.05);f.frequency.exponentialRampToValueAtTime(900,t+dur);
  for(const d of [-7,7]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=mtof(m);o.detune.value=d;o.connect(f);o.start(t);o.stop(t+dur+.12);}
  f.connect(g);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.07,t+.025);g.gain.setValueAtTime(v*.07,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.1);out(g,pan,.25);}

/* ---------- harmony ---------- */
const NT={C:0,Db:1,D:2,Eb:3,E:4,F:5,Gb:6,G:7,Ab:8,A:9,Bb:10,B:11};
const TY={maj9:[0,4,7,11,14],maj7:[0,4,7,11],'6':[0,4,7,9,14],m7:[0,3,7,10],m9:[0,3,7,10,14],m11:[0,3,7,10,14,17],'7':[0,4,7,10],'9':[0,4,7,10,14],'13':[0,4,10,14,21],'7b9':[0,4,7,10,13],alt:[0,4,10,15,20],m7b5:[0,3,6,10],'maj7#11':[0,4,11,14,18]};
function ch(s){const m=s.match(/^([A-G]b?)(.*)$/);return{n:s,r:NT[m[1]],iv:TY[m[2]]||TY['7']};}
function voicing(c,lo=55,hi=72){const pcs=c.iv.filter(i=>i!==0).map(i=>(c.r+i)%12),out=[];for(const p of pcs){let m=lo+((p-lo)%12+12)%12;if(m>hi)m-=12;out.push(m);}return [...new Set(out)].sort((a,b)=>a-b);}
function tones(c){return c.iv.map(i=>(c.r+i)%12);}
function nearest(pc,ref,lo,hi){let best=null;for(let m=lo;m<=hi;m++)if(m%12===pc&&(best===null||Math.abs(m-ref)<Math.abs(best-ref)))best=m;return best??lo;}

/* ---------- tracks ---------- */
const sw=(c)=>c.split(' ');
const T=[
 {id:'groove',poly:[{v:'conga',every:3,vel:.35,hi:1,when:g=>g%4>=2},{v:'conga',tup:[5,16],vel:.45,when:g=>g%8===5},{v:'block',every:5,off:2,vel:.3,when:g=>g%8>=4}],name:'Hearthside Groove',use:'Village',a:'#ffd66b',b:'#d08a1a',desc:'Laid-back jazz-hop pocket: lazy swung hats, ghost-note snare, Rhodes 9ths and a vibes hook.',bpm:90,sub:4,bar:16,sw:.3,meter:'4/4 swung 16ths',
  prog:[['Abmaj9'],['Gm7'],['Fm9'],['Bb13']],
  drums(t,p,bi,gb,h){if(F(t,p,gb,h,this))return;const fill=gb%4===3&&p>=12;
   if(p===0&&gb%8===0){D.crash(t,.4);h.v('Ride',p,.6);}
   if(!fill){
    const kp=gb%2?[0,7,10,15]:[0,3,10];if(kp.includes(p)){const v=p===0?.85:p===15?.4:.6;D.kick(t,v);h.v('Kick',p,v);}
    if(p===4||p===12){D.snare(t,.75);D.rim(t,.25);h.v('Snare',p,.8);}
    else if([2,6,9,11,14].includes(p)&&R()<.45){D.snare(t,.1+R()*.06);h.v('Snare',p,.15);}
    if(p%2===0){const open=p===14&&gb%2;D.hat(t,p%4===0?.55:.4,open);h.v('Hat',p,open?1:.45);}else if(R()<.55){D.hat(t,.16);h.v('Hat',p,.18);}
    if(gb%4===2&&p%4===2){D.shaker(t,.7);h.v('Perc',p,.5);}
   }else{const f=[['s',.35],['s',.5],['t',220],['t',150]][p-12];if(f[0]==='s'){D.snare(t,f[1]);D.snare(t+h.dt*.5,f[1]*.6);h.v('Snare',p,.6);}else{D.tom(t,.55,f[1]);h.v('Perc',p,.8);}if(p===12){D.kick(t,.6);h.v('Kick',p,.6);}}
  },
  bassRiff:g=>[{0:[0,3,1],3:[12,1,.55,'g'],4:[0,1,.6,'g'],6:[7,1,.75],7:[10,2,.8,'s'],10:[0,1,.7],11:[3,1,.6],12:[5,2,.8,'s'],14:['app',2,.8]},{0:[0,2,1],2:[0,1,.4,'g'],3:[7,1,.7],5:[10,1,.75],6:[12,2,.7,'p'],8:[10,1,.6],9:[7,1,.6],10:[5,1,.6],11:[3,1,.65],12:[0,2,.8],15:['app',1,.8]},{0:[0,3,1],3:[12,1,.55,'g'],4:[0,1,.6,'g'],6:[7,1,.75],7:[10,2,.8,'s'],10:[0,1,.7],11:[3,1,.6],12:[5,2,.8,'s'],14:['app',2,.8]},{0:[0,4,1,'s'],6:[3,1,.7],7:[5,1,.7],8:[7,3,.85],11:[10,1,.7],12:[12,1,.75,'p'],13:[10,1,.6],14:[7,1,.65],15:['app',1,.8]}][g%4],
  keys:{hits:[[0,6,.75],[7,2,.45],[10,5,.6]],lo:55,hi:72},
  mel:{inst:'vibe',every:8,on:[4,5,6,7],bars:[
   [[0,84,3],[3,82,1],[4,79,4],[10,75,2],[12,77,4]],
   [[0,74,2],[2,77,2],[6,79,6],[14,82,2]],
   [[0,80,3],[3,79,1],[4,75,4],[10,77,2],[12,72,4]],
   [[0,74,6],[8,79,2],[10,77,2],[12,74,2],[14,72,2]]]}},
 {id:'lantern',poly:[{v:'block',every:3,vel:.32},{v:'conga',tup:[3,8],vel:.35,when:g=>g%2===1},{v:'conga',every:7,vel:.3,hi:1,when:g=>g%4>=2}],name:'Lantern Low',use:'Calm night',a:'#8fd0ff',b:'#2f6fb4',fillAmt:.55,fillMax:8,desc:'Slow half-time hush: rim on the 3, shaker, deep sub bass, Rhodes pads and a bell motif.',bpm:74,sub:4,bar:16,sw:.22,meter:'4/4 half-time',
  prog:[['Dm9'],['Bbmaj7#11'],['Gm9'],['A7b9']],
  drums(t,p,bi,gb,h){if(F(t,p,gb,h,this))return;
   D.shaker(t,p%4===2?.8:.35);h.v('Perc',p,p%4===2?.6:.25);
   const kp=gb%2?[0,10,11]:[0,6,10];if(kp.includes(p)){const v=p===0?.7:.45;D.kick(t,v);h.v('Kick',p,v);}
   if(p===8){D.rim(t,.75);D.snare(t,.18);h.v('Snare',p,.8);}else if((p===14||p===5)&&R()<.4){D.rim(t,.25);h.v('Snare',p,.3);}
   if(p%4===0){D.hat(t,.25);h.v('Hat',p,.3);}if(p===6&&gb%2===0){D.hat(t,.3,true);h.v('Hat',p,.8);}
   if(gb%4===3&&p>=12){D.tom(t,.35,[180,150,120,95][p-12]);h.v('Perc',p,.7);}
  },
  bassRiff:g=>[{0:[0,6,1],8:[7,2,.6,'s'],10:[10,3,.6],14:['app',2,.7]},{0:[0,4,1],5:[12,1,.4,'g'],6:[7,4,.7],12:[5,2,.6],14:[3,2,.65,'s']}][g%2],
  keys:{hits:[[0,15,.6],[11,3,.35]],lo:52,hi:70},
  mel:{inst:'vibe',every:8,on:[0,1,2,3],bars:[
   [[4,81,4],[8,77,4],[12,76,4]],
   [[0,74,8],[10,77,2],[12,81,4]],
   [[4,82,4],[8,81,4],[12,77,4]],
   [[0,76,6],[8,73,4],[12,70,4]]]}},
 {id:'ember',poly:[{v:'bell',every:3,vel:.6,when:g=>g%8<4},{v:'conga',every:7,off:3,vel:.55,hi:1},{v:'conga',tup:[3,8],vel:.5,when:g=>g%8>=4},{v:'shaker',every:3,vel:.75,when:g=>g%8>=4}],name:'Ember Clans',use:'Defense battle',a:'#ff8a5c',b:'#c2361c',desc:'Driving minor funk at 118: syncopated kick, busy 16th hats, horn riff, linear fills.',bpm:118,sub:4,bar:16,sw:.06,meter:'4/4 funk',
  prog:[['Cm9'],['Fm9'],['Abmaj9'],['Galt']],
  drums(t,p,bi,gb,h){if(F(t,p,gb,h,this))return;const fill=gb%4===3&&p>=8;
   if(p===0&&gb%4===0){D.crash(t,.75);h.v('Ride',p,1);}
   if(!fill){
    const kp=gb%2?[0,3,6,10,11]:[0,3,7,10,13];if(kp.includes(p)){const v=p===0?.95:.65;D.kick(t,v);h.v('Kick',p,v);}
    if(p===4||p===12){D.snare(t,.9);h.v('Snare',p,1);}else if([2,7,9,11,15].includes(p)&&R()<.42){D.snare(t,.12+R()*.08);h.v('Snare',p,.18);}
    if(gb%4===2&&p%4===0){D.ride(t,.55,true);h.v('Ride',p,.6);}
    else{const open=(p===6||p===14)&&R()<.5;D.hat(t,p%2?.3:.65,open);h.v('Hat',p,open?1:.4);}
   }else{const seq=['k','s','s','t','k','t','s','t'],tf=[300,240,180,130];const x=seq[p-8];
    if(x==='k'){D.kick(t,.8);h.v('Kick',p,.8);}else if(x==='s'){D.snare(t,.6+(p-8)*.04);h.v('Snare',p,.7);}else{D.tom(t,.65,tf[(p-8)%4]);h.v('Perc',p,.8);}
    if(p===15){D.snare(t+h.dt*.5,.9);}}
  },
  bassRiff:g=>[{0:[0,1,1],1:[0,1,.4,'g'],3:[12,1,.75,'p'],4:[0,1,.6],6:[10,1,.8],7:[12,1,.7,'p'],8:[7,1,.85],9:[0,1,.4,'g'],10:[0,1,.9],11:[3,1,.7],13:[5,1,.75],14:[6,1,.75],15:[7,1,.8]},{0:[0,2,1],2:[0,1,.4,'g'],3:[3,1,.7],4:[5,1,.7],5:[12,1,.75,'p'],6:[10,1,.7],8:[7,2,.85,'s'],10:[0,1,.9],11:[0,1,.4,'g'],12:[12,1,.8,'p'],13:[10,1,.7],14:[7,1,.7],15:['app',1,.85]}][g%2],
  keys:{hits:[[3,1,.55],[6,1,.5],[11,1,.55],[14,1,.5]],lo:58,hi:74},
  mel:{inst:'horn',every:8,on:[0,1,2,3],bars:[
   [[0,72,2],[3,75,1],[4,77,2],[6,79,2],[10,82,2],[12,79,4]],
   [[0,80,2],[3,79,1],[4,77,2],[6,75,2],[8,72,4]],
   [[0,84,2],[3,82,1],[4,79,2],[6,80,2],[10,75,2],[12,72,4]],
   [[0,83,2],[2,82,2],[4,79,2],[6,77,2],[8,75,2],[10,71,6]]]}},
 {id:'warlord',poly:[{v:'bell',every:5,vel:.4,when:g=>g%4>=2},{v:'tom',tup:[3,16],vel:.55,arg:105,when:g=>g%8===5},{v:'conga',every:3,off:1,vel:.3,hi:1,when:g=>g%8>=4}],name:"Warlord's March",use:'Boss wave',a:'#c99aff',b:'#6a2fb4',desc:'Heavy half-time funk in F minor: linear ghost-note grooves, tom fills, brass stabs.',bpm:96,sub:4,bar:16,meter:'4/4 half-time',
  prog:[['Fm11'],['Fm11'],['Dbmaj9'],['Calt']],
  drums(t,p,bi,gb,h){if(F(t,p,gb,h,this))return;const fill=gb%4===3&&p>=12,ghosts=[3,5,6,11,13,14];
   if(p===0&&gb%4===0){D.crash(t,.8);h.v('Ride',p,1);}
   if(!fill){
    const kp=gb%2?[0,2,10,11]:[0,3,7,10];if(kp.includes(p)){const v=p===0?.95:.6;D.kick(t,v);h.v('Kick',p,v);}
    if(p===8){D.snare(t,.95);h.v('Snare',p,1);for(const m of voicing(h.chord,60,76))horn(t,m,1,.22,.1);}
    else if(ghosts.includes(p)&&R()<.38){D.snare(t,.11+R()*.08);h.v('Snare',p,.15);}
    if(gb%4>=2&&p%4===0){D.ride(t,.6,true);h.v('Ride',p,.6);}
    else if(p!==8||R()<.5){const open=(p===7||p===15)&&R()<.4;D.hat(t,p%2?.35:.75,open);h.v('Hat',p,open?1:.45);}
   }else{
    const seq=[['k',.7],['s',.6],['t',300],['t',220],['k',.8],['t',150],['s',.8],['t',100]];const e=seq[(p-12)*2%8],e2=seq[((p-12)*2+1)%8];
    for(const [x,i] of [[e,0],[e2,.5]]){const tt=t+i*h.dt;if(x[0]==='k'){D.kick(tt,x[1]);h.v('Kick',p,.7);}else if(x[0]==='s'){D.snare(tt,x[1]);h.v('Snare',p,.7);}else{D.tom(tt,.65,x[1]);h.v('Perc',p,.8);}}
   }
  },bassStyle:'funk',comp:'stab',lead:null},
 {id:'strut',poly:[{v:'bell',clave:[0,3,6,10,12],vel:.5},{v:'shaker',every:5,vel:.75},{v:'conga',tup:[3,4],vel:.4,hi:1,when:g=>g%4===1},{v:'conga',tup:[3,4],vel:.4,when:g=>g%4===1&&0}],name:'Victory Strut',use:'Victory',a:'#9be36a',b:'#3f9a24',desc:'Proud funk strut in F with a horn fanfare, handclaps and an open-hat bounce.',bpm:104,sub:4,bar:16,sw:.18,meter:'4/4 funk strut',
  prog:[['Fmaj9'],['D7b9'],['Gm9'],['C13']],
  drums(t,p,bi,gb,h){if(F(t,p,gb,h,this))return;const fill=gb%4===3&&p>=12;
   if(p===0&&gb%4===0){D.crash(t,.7);h.v('Ride',p,1);}
   if(!fill){
    const kp=gb%2?[0,7,10,14]:[0,7,10];if(kp.includes(p)){const v=p===0?.9:.65;D.kick(t,v);h.v('Kick',p,v);}
    if(p===4||p===12){D.snare(t,.8);D.clap(t,.7);D.shaker(t,.9);h.v('Snare',p,.9);}
    else if([6,9,15].includes(p)&&R()<.35){D.snare(t,.12);h.v('Snare',p,.15);}
    if(p%2===0){const open=p===14;D.hat(t,p%4===0?.6:.45,open);h.v('Hat',p,open?1:.45);}
   }else{const f=[['t',260],['t',190],['t',140],['s',.9]][p-12];if(f[0]==='t'){D.tom(t,.65,f[1]);D.tom(t+h.dt*.5,.5,f[1]*.9);h.v('Perc',p,.8);}else{D.snare(t,f[1]);D.kick(t,.8);h.v('Snare',p,1);}}
  },
  bassRiff:g=>[{0:[0,2,1],3:[12,1,.6,'p'],4:[0,1,.5,'g'],6:[10,1,.75],7:[12,1,.7,'p'],8:[7,2,.9],10:[9,1,.7],11:[0,1,.65],12:[4,1,.7],13:[5,1,.7],14:['app',2,.85,'s']},{0:[0,1,1],1:[0,1,.4,'g'],2:[12,1,.7,'p'],4:[7,1,.75],5:[10,1,.7],6:[12,1,.75,'p'],8:[0,2,.9],10:[3,1,.65],11:[4,1,.7],12:[7,2,.8],14:['app',2,.85]}][g%2],
  keys:{hits:[[2,1,.5],[6,2,.55],[10,1,.5],[14,1,.45]],lo:58,hi:74},
  mel:{inst:'horn',every:4,on:[0,1,2,3],bars:[
   [[0,77,2],[2,81,2],[4,84,4],[10,81,2],[12,84,4]],
   [[0,86,2],[2,84,2],[4,78,4],[10,81,2],[12,78,4]],
   [[0,79,2],[2,82,2],[4,86,4],[10,84,2],[12,81,4]],
   [[0,82,4],[6,81,2],[8,79,4],[12,76,4]]]}}
];



/* ---------- fill engine: a new fill every phrase ---------- */
const TOMS=[340,255,190,132];let fc={},crashAt=-1;
const FT=['roll','linear','cascade','ruff','paradiddle','sextet','flamtoms','quint','sept','threes'];
function F(t,p,gb,h,tr){
  if(p===0&&crashAt===gb){D.crash(t,.85*(tr.fillAmt||1));D.kick(t,.9);h.v('Ride',0,1);h.v('Kick',0,.9);crashAt=-1;}
  let f=fc[gb];if(!f){const mx=tr.fillMax||16;let L=gb%16===15?16:gb%8===7?8:gb%4===3?4:(gb%2&&R()<.3?2:0);L=Math.min(L,mx);f=fc[gb]={L,ty:pick(FT)};}
  if(!f.L||p<tr.bar-f.L)return false;
  const k=p-(tr.bar-f.L),n=f.L,pr=(k+1)/n,dt=h.dt,v=tr.fillAmt||1;
  switch(f.ty){
   case 'roll':for(let i=0;i<2;i++){const j=k*2+i;D.snare(t+i*dt/2,(.12+.55*pr)*(j%3===0?1.5:.75)*v);}if(k%4===0){D.kick(t,.6*v);h.v('Kick',p,.6);}h.v('Snare',p,.4+.6*pr);break;
   case 'linear':for(let i=0;i<3;i++){const j=k*3+i,tt=t+i*dt/3,x=j%3;if(x===0)D.snare(tt,(.35+.45*pr)*v);else if(x===1)D.tom(tt,.6*v,TOMS[Math.min(3,Math.floor(pr*4-.01))]);else D.kick(tt,.55*v);}h.v('Snare',p,.6);h.v('Perc',p,.8);h.v('Kick',p,.5);break;
   case 'cascade':for(let i=0;i<2;i++){const j=k*2+i,tt=t+i*dt/2,ti=Math.min(3,Math.floor(j/(n*2)*4));if(j%4===0)D.tom(tt-.018,.22*v,TOMS[ti]);D.tom(tt,(j%2?.45:.75)*v,TOMS[ti]);}if(k%2)D.kick(t,.55*v);h.v('Perc',p,.9);h.v('Kick',p,k%2?.5:0);break;
   case 'ruff':{const acc=k%4===0||k%4===3||k%8===6;if(acc){D.snare(t-dt*.5,.16*v);D.snare(t-dt*.25,.24*v);D.snare(t,.95*v);D.kick(t,.6*v);h.v('Snare',p,1);h.v('Kick',p,.6);}else{D.snare(t,.1*v);D.hat(t+dt*.5,.2);h.v('Snare',p,.15);}}break;
   case 'paradiddle':{const pat=['s','t','s','s','t','s','t','t'];for(let i=0;i<2;i++){const j=k*2+i,tt=t+i*dt/2,x=pat[j%8],a=j%4===0;if(x==='s')D.snare(tt,(a?.85:.28)*v);else D.tom(tt,(a?.85:.45)*v,TOMS[(j>>2)%4]);}if(k%4===0){D.kick(t,.6*v);h.v('Kick',p,.6);}h.v('Snare',p,.5);h.v('Perc',p,.8);}break;
   case 'sextet':for(let i=0;i<3;i++){const tt=t+i*dt/3,x=(k*3+i)%6;if(x===0||x===3)D.snare(tt,(x===0?.8:.45)*v);else if(x===1||x===4)D.tom(tt,.55*v,TOMS[(x===1?0:2)+(k%2)]);else D.kick(tt,.6*v);}h.v('Snare',p,.7);h.v('Perc',p,.7);h.v('Kick',p,.6);break;
   case 'flamtoms':{const ti=[0,1,2,3,3,2,1,0][k%8];D.snare(t-.02,.25*v);D.tom(t,.8*v,TOMS[ti]);D.tom(t+dt*.5,.4*v,TOMS[Math.min(3,ti+1)]);if(k%2===1){D.kick(t+dt*.5,.6*v);h.v('Kick',p,.6);}h.v('Perc',p,1);h.v('Snare',p,.3);}break;
   case 'quint':if(k%4===0){for(let i=0;i<5;i++){const tt=t+i*4*dt/5;if(i===0||i===3)D.snare(tt,(.5+.3*pr)*v);else D.tom(tt,.6*v,TOMS[(i+k/4)%4]);}D.kick(t,.6*v);}h.v('Perc',p,.8);h.v('Snare',p,.5);break;
   case 'sept':if(k%4===0){for(let i=0;i<7;i++){const tt=t+i*4*dt/7;D.snare(tt,(.18+.07*i)*v*(i%7===0?1.6:1));if(i===6)D.tom(tt,.7*v,TOMS[3]);}D.kick(t,.5*v);}h.v('Snare',p,.4+.6*pr);break;
   case 'threes':{const x=k%3;if(x===0){D.snare(t,.85*v);D.kick(t,.3*v);}else if(x===1)D.tom(t,.65*v,TOMS[Math.floor(k/3)%4]);else D.kick(t,.7*v);h.v(['Snare','Perc','Kick'][x],p,.8);}break;
  }
  if(k===n-1){if(f.ty!=='roll'||R()<.6)D.snare(t+dt*.5,.95*v);crashAt=gb+1;}
  return true;}

let lastBass=40,leadNote=74,leadLeft=0;
function chordAt(tr,gb,p){const bar=tr.prog[gb%tr.prog.length],half=bar.length>1&&p>=tr.bar/2?1:0;return ch(bar[half]);}
function nextRootPc(tr,gb,p){const beat=tr.sub,np=p+beat;return np>=tr.bar?chordAt(tr,gb+1,0).r:chordAt(tr,gb,np).r;}
function doBass(tr,t,p,gb,c,dt){const beat=tr.sub,len=dt*beat;
  if(tr.bassRiff){const nr=chordAt(tr,gb+1,0).r,base=nearest(c.r,38,33,44);
    if(gb%8===7&&p>=12){const run=pick([[-5,-3,-2,-1],[-12+7,-12+9,-12+10,-1],[4,3,2,1],[-8,-5,-3,-1]]);const tgt=nearest(nr,base,33,44);bass(t,tgt+run[p-12],.8+(p-12)*.05,dt*.95,p===12?'s':'');return;}
    const r=tr.bassRiff(gb)[p];if(!r)return;let m;if(r[0]==='app'){m=nearest((nr+1)%12,base,31,50);}else m=base+r[0];if(m>55)m-=12;
    bass(t,m,r[2]||.9,dt*r[1]*.95,r[3]||'');return;}
  if(tr.bassStyle==='walk'){
    if(p%beat===0){const first=p===0||(tr.prog[gb%tr.prog.length].length>1&&p===tr.bar/2),last=(p+beat)%(tr.bar/(tr.prog[gb%tr.prog.length].length>1?2:1))===0;
      let pc;if(first)pc=c.r;else if(last){const nr=nextRootPc(tr,gb,p);pc=(nr+(R()<.5?1:11))%12;}else pc=pick(tones(c).slice(1,4));
      lastBass=nearest(pc,lastBass,31,50);bass(t,lastBass,.95,len*.95);}
    else if(p%beat===2&&R()<.12)bass(t,lastBass,.35,dt*.8);
  }else if(tr.bassStyle==='odd'){
    const map={0:c.r,6:(c.r+7)%12,10:c.r,13:(c.r+10)%12};if(p in map){lastBass=nearest(map[p],lastBass,31,48);bass(t,lastBass,p===0?1:.75,p===13?dt:dt*5);}
  }else if(tr.bassStyle==='funk'){
    const pat=gb%2?{0:0,3:12,6:10,8:0,10:7,11:0,14:12}:{0:0,2:0,7:10,10:0,12:3,14:5};
    if(gb%8===7&&p>=12){const tgt=nearest(chordAt(tr,gb+1,0).r,38,33,44);bass(t,tgt+[-5,-3,-2,-1][p-12],.85,dt*.95,p===12?'s':'');return;}
    if(p in pat){const m=nearest((c.r+pat[p])%12,36+pat[p]*.5,29,50);bass(t,m,p===0?1:.7,p===0?dt*3:dt*1.2,pat[p]===12?'p':'');}else if((p===5||p===13)&&R()<.45)bass(t,nearest(c.r,36,29,50),.5,dt*.4,'g');
  }}
let compPlan=[];
function doKeys(tr,t,p,gb,c,dt){
  if(tr.keys){for(const k of tr.keys.hits)if(k[0]===p)rhodes(t,voicing(c,tr.keys.lo,tr.keys.hi),k[2],dt*k[1]);return;}
  if(tr.comp==='swing'){if(p===0)compPlan=pick([[0,5],[2,8],[5,11],[0,8,11],[3,9],[5],[0,6,11]]);
    if(compPlan.includes(p)){const long=R()<.35;rhodes(t,voicing(c),.55+R()*.4,long?dt*6:dt*1.6);}}
  else if(tr.comp==='pad'){if(p===0)rhodes(t,voicing(c,52,70),.7,dt*tr.bar*.98);if(p===10&&R()<.6)rhodes(t,voicing(c,60,76).slice(-2),.4,dt*3);}
  else if(tr.comp==='stab'){if([3,6,11,14].includes(p)&&R()<.55)rhodes(t,voicing(c,56,72),.6,dt*.9);if(p===0)rhodes(t,voicing(c,48,64),.5,dt*7);}
}
function doLead(tr,t,p,gb,c,dt){
  if(tr.mel){const m=tr.mel,pos=gb%m.every;if(!m.on.includes(pos))return;const bar=m.bars[m.on.indexOf(pos)%m.bars.length];
    for(const n of bar)if(n[0]===p){if(m.inst==='vibe')vibe(t,n[1],.85,dt*n[2]*1.5);else{horn(t,n[1],.9,dt*n[2]*.9,-.15);horn(t,n[1]-12,.6,dt*n[2]*.9,.15);}}return;}
  if(!tr.lead)return;if(Math.floor(gb/2)%2===1)return;
  const s=p%tr.sub,busy=tr.lead==='horn';
  if(leadLeft>0){leadLeft--;return;}
  const prob=busy?(s===1?.12:.72):(s===0?.5:s===2?.38:.05);if(R()>prob)return;
  const pcs=tones(c).concat([(c.r+2)%12,(c.r+9)%12]),strong=p%tr.sub===0;
  let cand=[];for(let m=66;m<=86;m++)if(pcs.includes(m%12)&&Math.abs(m-leadNote)<=(busy?4:5))cand.push(m);
  if(strong){const ct=cand.filter(m=>tones(c).includes(m%12));if(ct.length)cand=ct;}
  if(!cand.length)cand=[nearest(c.r,leadNote,66,86)];
  leadNote=pick(cand);const durSteps=busy?1+(R()<.2):1+Math.floor(R()*3);leadLeft=durSteps-1;
  if(tr.lead==='vibe')vibe(t,leadNote,.8,dt*durSteps*1.6);else horn(t,leadNote-12,.75,dt*durSteps*.85,-.2);
}
/* scheduler: same body as the page's tick(), minus the visualiser; the horizon is passed in */
function tick(horizon){
  if(!cur)return;const tr=cur,dt=60/tr.bpm/tr.sub;
  while(cur&&nextT<horizon){
    if(stopAt&&nextT>=stopAt){cur=null;break;}
    const p=step%tr.bar,gb=Math.floor(step/tr.bar),c=chordAt(tr,gb,p);
    let t=nextT;if(tr.sub===4&&p%2===1)t+=dt*(tr.sw??.12);
    const h={dt,chord:c,v:NOP};
    tr.drums(t,p,gb%tr.prog.length,gb,h);
    if(tr.poly)for(const L of tr.poly){if(L.when&&!L.when(gb))continue;const vv=L.vel;
      if(L.every!==undefined&&step%L.every===(L.off||0)){D[L.v](t,vv,L.arg??L.hi);}
      else if(L.tup&&p%L.tup[1]===0){for(let i=0;i<L.tup[0];i++)D[L.v](t+i*L.tup[1]*dt/L.tup[0],vv*(i===0?1.2:.85),L.arg??(L.hi&&i%2===0));}
      else if(L.clave&&L.clave.includes(p)){D[L.v](t,vv,L.arg??L.hi);}}
    doBass(tr,t,p,gb,c,dt);doKeys(tr,t,p,gb,c,dt);doLead(tr,t,p,gb,c,dt);
    nextT+=dt;step++;
  }
}
function start(tr,t0){cur=tr;step=0;fc={};crashAt=-1;openHat=null;compPlan=[];leadLeft=0;nextT=startT=t0;stopAt=0;}
const barLen=()=>cur?60/cur.bpm/cur.sub*cur.bar:2;
return{T,tick,start,
  stop(t){if(cur)stopAt=t;},
  kill(){cur=null;},
  get cur(){return cur;},
  barLen,
  nextBar(t){if(!cur)return t;const b=barLen();return startT+Math.max(0,Math.ceil((t-startT)/b-1e-6))*b;},
  nextBeat(t){if(!cur)return t;const b=60/cur.bpm;return startT+Math.max(0,Math.ceil((t-startT)/b-1e-6))*b;},
  horn,rhodes,vibe,bass,D};
}

/* shared music chain: identical to the page's init() (compressor, 2.2s hall, drum bus saturation + glue, room) */
function musicChain(c,dest){
  const R=()=>Math.random();
  const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=3;
  const master=c.createGain();master.gain.value=.7;comp.connect(master);master.connect(dest);
  const rev=c.createConvolver();const L=c.sampleRate*2.2,ir=c.createBuffer(2,L,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<L;i++)d[i]=(R()*2-1)*Math.pow(1-i/L,2.6);}
  rev.buffer=ir;const revIn=c.createGain();revIn.gain.value=.28;revIn.connect(rev);rev.connect(comp);
  const drumBus=c.createGain();drumBus.gain.value=.9;const ws=c.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*2.2)/Math.tanh(2.2);}ws.curve=cv;ws.oversample='2x';
  const glue=c.createDynamicsCompressor();glue.threshold.value=-20;glue.ratio.value=4;glue.attack.value=.006;glue.release.value=.12;drumBus.connect(ws);ws.connect(glue);glue.connect(comp);
  const room=c.createConvolver();const RL=c.sampleRate*.55,ri=c.createBuffer(2,RL,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ri.getChannelData(ch);for(let i=0;i<RL;i++)d[i]=(R()*2-1)*Math.pow(1-i/RL,4);}room.buffer=ri;const roomIn=c.createGain();roomIn.gain.value=.35;roomIn.connect(room);room.connect(glue);
  return{comp,revIn,drumBus,roomIn,noise:bufs(c).white};
}
/* one deck = an engine whose four inputs (dry, hall, drum bus, room) pass through fade gains */
function makeDeck(c,ch){
  const g=[0,1,2,3].map(()=>{const n=c.createGain();n.gain.value=0;return n;});
  g[0].connect(ch.comp);g[1].connect(ch.revIn);g[2].connect(ch.drumBus);g[3].connect(ch.roomIn);
  const eng=makeEngine(c,{comp:g[0],rev:g[1],drum:g[2],room:g[3],noise:ch.noise});
  return{eng,g,id:null,until:0};
}

/* ======================= shared buffers (made once per context) ======================= */
const BUFS=new WeakMap();
function bufs(c){let b=BUFS.get(c);if(b)return b;const sr=c.sampleRate;
  const white=c.createBuffer(1,sr*2,sr),w=white.getChannelData(0);for(let i=0;i<w.length;i++)w[i]=Math.random()*2-1;
  const brown=c.createBuffer(1,sr*3,sr),bd=brown.getChannelData(0);let l=0;for(let i=0;i<bd.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;bd[i]=l*3.5;}
  b={white,brown,crackle:null};BUFS.set(c,b);return b;}
function crackleBuf(c){const b=bufs(c);if(b.crackle)return b.crackle;const sr=c.sampleRate,buf=c.createBuffer(1,sr*3,sr),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++){if(Math.random()<.0009){const a=.3+Math.random()*.7,len=20+Math.random()*180|0;for(let k=0;k<len&&i+k<d.length;k++)d[i+k]+=(Math.random()*2-1)*a*Math.pow(1-k/len,3);}}
  b.crackle=buf;return buf;}

/* ======================= SFX building blocks ======================= */
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v;
function envG(g,t,a,v,d,hold){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t+a);if(hold)g.gain.setValueAtTime(Math.max(v,.0002),t+a+hold);g.gain.exponentialRampToValueAtTime(.0001,t+a+(hold||0)+d);}
function filt(c,type,f,q,f2,t,sw){const n=c.createBiquadFilter();n.type=type;n.frequency.setValueAtTime(f,t);if(f2)n.frequency.exponentialRampToValueAtTime(f2,t+sw);n.Q.value=q;return n;}
/* tone: one oscillator, optional pitch glide and filter */
function tn(c,out,t,o){const s=c.createOscillator(),g=c.createGain(),a=o.a||.002,end=t+a+(o.h||0)+o.d;s.type=o.w||'sine';
  s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+(o.sw||o.d));
  let n=s;if(o.lp||o.bp||o.hp){const f=filt(c,o.lp?'lowpass':o.bp?'bandpass':'highpass',o.lp||o.bp||o.hp,o.q||(o.bp?2:.7),o.ff2,t,o.sw||o.d);s.connect(f);n=f;}
  envG(g,t,a,o.v,o.d,o.h);n.connect(g);g.connect(o.to||out);s.start(t);s.stop(end+.03);return s;}
/* noise: shared buffer, one filter, envelope */
function nz(c,out,t,o){const B=bufs(c),s=c.createBufferSource(),g=c.createGain(),a=o.a||.002,len=a+(o.h||0)+o.d;s.buffer=o.br?B.brown:B.white;
  if(len>1.7)s.loop=true;const f=filt(c,o.ft||'bandpass',o.f,o.q??.8,o.f2,t,o.sw||len);
  envG(g,t,a,o.v,o.d,o.h);s.connect(f);f.connect(g);g.connect(o.to||out);s.start(t,s.loop?0:Math.random()*Math.max(0,s.buffer.duration-len-.05));s.stop(t+len+.03);return s;}
const ping=(c,out,t,f,v,d,w)=>tn(c,out,t,{w:w||'sine',f,v,d,a:.002});

/* ======================= SFX voices: (ctx, out, time, pitch, opts) -> duration ======================= */
const SFX={
 /* UI */
 tap(c,o,t,p){tn(c,o,t,{w:'triangle',f:720*p,f2:480*p,d:.05,v:.32});nz(c,o,t,{f:3200,q:1.4,d:.02,v:.12});return .08;},
 open(c,o,t,p){nz(c,o,t,{f:380*p,f2:1900*p,q:1.3,a:.07,d:.16,v:.34});tn(c,o,t+.02,{f:330*p,f2:520*p,d:.12,v:.06,a:.03});return .26;},
 close(c,o,t,p){nz(c,o,t,{f:1900*p,f2:360*p,q:1.3,a:.04,d:.16,v:.3});return .22;},
 coin(c,o,t,p){[1568,2093,2637,3136].forEach((f,i)=>ping(c,o,t+i*.055,f*p,.16-i*.015,.22+i*.04,i%2?'triangle':'sine'));nz(c,o,t,{ft:'highpass',f:6500,a:.01,d:.32,v:.05});return .5;},
 mana(c,o,t,p){tn(c,o,t,{f:520*p,f2:1240*p,a:.05,d:.42,v:.12,sw:.3});[1480,1976,2349,2960].forEach((f,i)=>tn(c,o,t+.04+i*.05,{f:f*p,a:.02,d:.45,v:.06}));nz(c,o,t,{f:4200,q:2,a:.12,d:.35,v:.06});return .65;},
 build(c,o,t,p){tn(c,o,t,{f:150*p,f2:55,d:.22,v:.75});nz(c,o,t,{ft:'lowpass',f:500,d:.12,v:.5,br:1});tn(c,o,t+.005,{w:'triangle',f:330*p,f2:260*p,d:.07,v:.22});nz(c,o,t+.03,{f:900,q:.7,d:.25,v:.12,br:1});return .4;},
 hammer(c,o,t,p){for(let i=0;i<3;i++){const tt=t+i*.15,k=i===2?1.15:1;tn(c,o,tt,{w:'triangle',f:1180*p*k,d:.07,v:.16});tn(c,o,tt,{w:'square',f:1870*p*k,d:.045,v:.035,lp:4000});nz(c,o,tt,{f:2600,q:1.2,d:.035,v:.22});tn(c,o,tt,{f:170*p,f2:90,d:.08,v:.3});}return .5;},
 upgraded(c,o,t,p){[523,659,784,1047].forEach((f,i)=>{const tt=t+i*.085,L=i===3?.8:.22;tn(c,o,tt,{w:'triangle',f:f*p,d:L,v:.2});tn(c,o,tt,{f:f*2.76*p,d:L*.5,v:.04});});nz(c,o,t+.25,{ft:'highpass',f:6000,a:.05,d:.6,v:.05});return 1.15;},
 buzz(c,o,t,p){for(let i=0;i<2;i++){const tt=t+i*.13;tn(c,o,tt,{w:'square',f:112,d:.1,v:.1,a:.005,lp:900});tn(c,o,tt,{w:'square',f:118,d:.1,v:.08,a:.005,lp:900});}return .28;},
 achieve(c,o,t,p){[[392,0,.12],[523,.12,.12],[659,.24,.12],[784,.36,.55]].forEach(([f,d,L])=>{for(const dt of [-6,6]){const s=tn(c,o,t+d,{w:'sawtooth',f:f*p,d:L,v:.06,a:.015,lp:1800,q:1.5});s.detune.value=dt;}tn(c,o,t+d,{w:'triangle',f:f*2*p,d:L,v:.06});});[1568,2093,2637].forEach((f,i)=>ping(c,o,t+.4+i*.06,f,.07,.5));return 1.3;},
 levelup(c,o,t,p){tn(c,o,t,{w:'triangle',f:330*p,f2:990*p,a:.02,d:.4,v:.16,sw:.35});[659,784,988,1319].forEach((f,i)=>ping(c,o,t+.12+i*.07,f*p,.13,.35,'triangle'));nz(c,o,t,{f:1200,f2:6000,q:1,a:.2,d:.35,v:.12});return 1;},
 chest(c,o,t,p){tn(c,o,t,{w:'sawtooth',f:85,f2:150,d:.22,v:.08,a:.04,lp:500,q:3});nz(c,o,t+.24,{ft:'lowpass',f:700,d:.1,v:.4,br:1});tn(c,o,t+.24,{f:200,f2:90,d:.12,v:.4});
   for(let i=0;i<7;i++)ping(c,o,t+.3+i*.06+Math.random()*.03,[1568,1760,2093,2349,2637,3136,3520][i]*rnd(.98,1.02),.1,.25,i%2?'triangle':'sine');nz(c,o,t+.3,{ft:'highpass',f:6000,a:.05,d:.6,v:.05});return 1.1;},
 claim(c,o,t,p){ping(c,o,t,1319*p,.16,.25,'triangle');ping(c,o,t+.08,1976*p,.16,.45,'triangle');ping(c,o,t+.08,3951*p,.03,.3);nz(c,o,t+.05,{ft:'highpass',f:7000,a:.02,d:.3,v:.04});return .6;},
 ding(c,o,t,p){ping(c,o,t,1568*p,.09,.3,'triangle');ping(c,o,t+.07,2093*p,.08,.35,'triangle');return .45;},
 ready(c,o,t,p){[880,1319,1760].forEach((f,i)=>ping(c,o,t+i*.06,f*p,.1,.3,'triangle'));tn(c,o,t,{w:'sawtooth',f:2600,f2:500,d:.18,v:.03,bp:2000});return .5;},
 whoosh(c,o,t,p){nz(c,o,t,{f:240,f2:2600,q:1.1,a:.25,d:.35,v:.4,sw:.5});nz(c,o,t,{br:1,ft:'lowpass',f:300,f2:900,a:.2,d:.4,v:.3});tn(c,o,t+.45,{f:180,f2:60,d:.5,v:.35});ping(c,o,t+.5,1047,.05,.8,'triangle');ping(c,o,t+.55,1568,.04,.9,'triangle');return 1.4;},
 /* combat */
 cannon(c,o,t,p){tn(c,o,t,{f:130*p,f2:42,d:.34,v:.85,sw:.18});nz(c,o,t,{ft:'lowpass',f:1400*p,f2:180,d:.26,v:.7,q:.5});nz(c,o,t,{ft:'highpass',f:2200,d:.03,v:.28});return .4;},
 cannonHit(c,o,t,p){nz(c,o,t,{ft:'lowpass',f:900*p,f2:200,d:.16,v:.42,br:1});tn(c,o,t,{f:95*p,f2:50,d:.14,v:.35});return .2;},
 arrow(c,o,t,p){tn(c,o,t,{w:'triangle',f:540*p,f2:380*p,d:.11,v:.18,sw:.06});tn(c,o,t,{w:'sawtooth',f:270*p,f2:262*p,d:.09,v:.05,lp:1600});nz(c,o,t+.01,{f:2600*p,f2:1100,q:1.5,d:.1,v:.12});return .15;},
 arrowHit(c,o,t,p){tn(c,o,t,{w:'triangle',f:760*p,f2:280,d:.05,v:.2});nz(c,o,t,{f:1900*p,q:1.4,d:.03,v:.2});return .08;},
 mortar(c,o,t,p){tn(c,o,t,{f:96*p,f2:46,d:.26,v:.8});nz(c,o,t,{ft:'lowpass',f:600,f2:150,d:.22,v:.55,br:1});nz(c,o,t,{ft:'highpass',f:1500,d:.03,v:.2});
   const w=tn(c,o,t+.22,{f:2300*p,f2:760*p,a:.25,d:.75,v:.035,sw:1});const l=c.createOscillator(),lg=c.createGain();l.frequency.value=7;lg.gain.value=22;l.connect(lg);lg.connect(w.frequency);l.start(t+.22);l.stop(t+1.25);return 1.25;},
 mortarBoom(c,o,t,p){tn(c,o,t,{f:85*p,f2:34,d:.6,v:.9,sw:.35});nz(c,o,t,{ft:'lowpass',f:2600*p,f2:140,d:.65,v:.75,br:1,q:.6});nz(c,o,t,{ft:'highpass',f:1600,d:.05,v:.3});nz(c,o,t+.06,{f:3000,q:.8,a:.02,d:.28,v:.08});return .75;},
 zap(c,o,t,p){tn(c,o,t,{w:'sawtooth',f:1500*p,f2:280*p,d:.18,v:.16,bp:1400,q:3,ff2:600});tn(c,o,t,{w:'square',f:2900*p,f2:900*p,d:.1,v:.03});nz(c,o,t,{ft:'highpass',f:5200,d:.12,v:.1});return .22;},
 zapHit(c,o,t,p){nz(c,o,t,{f:4200*p,q:2,d:.08,v:.16});tn(c,o,t,{w:'square',f:1900*p,f2:700,d:.06,v:.025});return .1;},
 rockHit(c,o,t,p){nz(c,o,t,{f:1100*p,q:1.5,d:.05,v:.22,br:1});tn(c,o,t,{f:240*p,f2:140,d:.05,v:.18});return .08;},
 wallHit(c,o,t,p){tn(c,o,t,{w:'triangle',f:230*p,f2:150,d:.1,v:.32});nz(c,o,t,{f:950*p,q:2,d:.08,v:.32});return .14;},
 bldHit(c,o,t,p){tn(c,o,t,{f:170*p,f2:85,d:.13,v:.38});nz(c,o,t,{ft:'lowpass',f:1300*p,d:.1,v:.3,br:1});tn(c,o,t,{w:'triangle',f:420*p,f2:300,d:.04,v:.1});return .16;},
 crumble(c,o,t,p,x){const big=x&&x.big;nz(c,o,t,{ft:'lowpass',f:(big?1900:1500)*p,f2:180,a:.01,d:big?1.1:.6,v:big?.75:.5,br:1});tn(c,o,t,{f:70*p,f2:30,d:big?.8:.45,v:big?.7:.45});
   for(let i=0;i<(big?6:3);i++)nz(c,o,t+.05+Math.random()*(big?.7:.35),{f:rnd(500,1700),q:2.5,d:.08,v:big?.2:.14});return big?1.2:.7;},
 raiderDie(c,o,t,p){tn(c,o,t,{w:'sawtooth',f:190*p,f2:105*p,d:.15,v:.12,bp:650,q:2.5});tn(c,o,t,{w:'sawtooth',f:190*p,f2:105*p,d:.12,v:.05,bp:1300,q:3});nz(c,o,t+.04,{f:1300,f2:380,q:.9,a:.02,d:.24,v:.24});return .32;},
 troopDie(c,o,t,p){tn(c,o,t,{w:'sawtooth',f:150*p,f2:80*p,d:.18,v:.1,bp:560,q:2.5});nz(c,o,t+.03,{f:900,f2:300,q:.9,a:.02,d:.25,v:.2});return .32;},
 deploy(c,o,t,p){nz(c,o,t,{f:600*p,f2:2200*p,q:1.2,a:.03,d:.1,v:.18});tn(c,o,t+.05,{f:220*p,f2:90,d:.12,v:.38});nz(c,o,t+.05,{ft:'lowpass',f:500,d:.08,v:.3,br:1});return .2;},
 clash(c,o,t,p){tn(c,o,t,{w:'square',f:1780*p,d:.11,v:.05,bp:3200,q:4});tn(c,o,t,{w:'square',f:2640*p,d:.08,v:.04,bp:3200,q:4});nz(c,o,t,{ft:'highpass',f:4200,d:.05,v:.22});return .14;},
 slam(c,o,t,p){tn(c,o,t,{f:105*p,f2:38,d:.42,v:.9});nz(c,o,t,{ft:'lowpass',f:1100,f2:160,d:.36,v:.65,br:1});tn(c,o,t,{w:'triangle',f:690*p,d:.28,v:.1});tn(c,o,t,{w:'triangle',f:1090*p,d:.22,v:.07});return .5;},
 volley(c,o,t,p){tn(c,o,t,{w:'triangle',f:480*p,f2:360*p,d:.14,v:.2});for(let i=0;i<6;i++)nz(c,o,t+.05+i*.09,{f:2700*rnd(.9,1.1),f2:900,q:1.5,d:.08,v:.12});return .7;},
 fireball(c,o,t,p){nz(c,o,t,{f:280*p,f2:1300*p,q:1,a:.12,d:.42,v:.42});tn(c,o,t,{w:'sawtooth',f:85*p,f2:150*p,d:.5,v:.1,lp:600});return .6;},
 fireBoom(c,o,t,p){tn(c,o,t,{f:90*p,f2:38,d:.5,v:.8});nz(c,o,t,{ft:'lowpass',f:2200*p,f2:300,d:.6,v:.7,br:1});nz(c,o,t,{f:3500,q:.7,a:.03,d:.5,v:.14});return .65;},
 rally(c,o,t,p){[[220,0,.22],[330,.24,.62]].forEach(([f,d,L])=>{for(const dt of [-8,8]){const s=tn(c,o,t+d,{w:'sawtooth',f:f*.94*p,f2:f*p,sw:.05,a:.03,d:L,v:.08,lp:1500,q:1.2});s.detune.value=dt;}});return .95;},
 trapShot(c,o,t,p){tn(c,o,t,{w:'square',f:950*p,d:.02,v:.08});tn(c,o,t,{w:'triangle',f:320*p,f2:180,d:.16,v:.25});nz(c,o,t+.02,{f:1500,f2:600,q:1.2,d:.16,v:.2});return .22;},
 frost(c,o,t,p){tn(c,o,t,{f:620*p,f2:190,d:.4,v:.3});nz(c,o,t,{ft:'highpass',f:2800,f2:6500,a:.03,d:.6,v:.22});[2093,2637,3136,4186].forEach((f,i)=>ping(c,o,t+.03+i*.04,f*p,.06,.6));return .75;},
 strike(c,o,t,p){nz(c,o,t,{ft:'highpass',f:1500,d:.09,v:.8});nz(c,o,t+.06,{ft:'highpass',f:2200,d:.05,v:.45});tn(c,o,t,{w:'sawtooth',f:3200*p,f2:180,d:.28,v:.09,lp:5000});
   tn(c,o,t+.02,{f:72*p,f2:30,d:.7,v:.85});nz(c,o,t+.04,{ft:'lowpass',f:700,f2:120,a:.02,d:1.1,v:.55,br:1});return 1.25;},
 heal(c,o,t,p){[523,659,784,1047,1319].forEach((f,i)=>tn(c,o,t+i*.07,{w:'triangle',f:f*p,a:.04,d:.55,v:.08}));nz(c,o,t,{ft:'highpass',f:5000,a:.2,d:.6,v:.05});tn(c,o,t,{f:262*p,a:.15,d:.6,v:.08});return 1;},
 trapBomb(c,o,t,p){tn(c,o,t,{w:'square',f:2100,d:.012,v:.08});const s=t+.06;tn(c,o,s,{f:80*p,f2:30,d:.65,v:.9,sw:.4});nz(c,o,s,{ft:'lowpass',f:3000*p,f2:150,d:.7,v:.8,br:1,q:.6});nz(c,o,s,{ft:'highpass',f:1400,d:.06,v:.35});
   for(let i=0;i<4;i++)nz(c,o,s+.1+Math.random()*.4,{f:rnd(600,1800),q:2.5,d:.06,v:.1});return .9;},
 spring(c,o,t,p){tn(c,o,t,{w:'square',f:1400,d:.015,v:.06});const s=tn(c,o,t+.01,{w:'triangle',f:170*p,f2:520*p,sw:.12,d:.48,v:.34});const l=c.createOscillator(),lg=c.createGain();l.frequency.value=16;lg.gain.setValueAtTime(90,t);lg.gain.exponentialRampToValueAtTime(4,t+.5);l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+.55);return .55;},
 bossRoar(c,o,t,p){const s=tn(c,o,t,{w:'sawtooth',f:98*p,f2:62*p,a:.12,d:1.2,v:.32,bp:600,q:2});tn(c,o,t,{w:'sawtooth',f:146*p,f2:90*p,a:.12,d:1.1,v:.14,bp:1150,q:3});
   const n=c.createBufferSource(),nf=filt(c,'bandpass',380,1,0,t,0),am=c.createGain(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();n.buffer=bufs(c).brown;l.frequency.value=27;lg.gain.value=.5;am.gain.value=.5;l.connect(lg);lg.connect(am.gain);
   envG(g,t,.15,.6,1.1);n.connect(nf);nf.connect(am);am.connect(g);g.connect(o);n.start(t,.3);n.stop(t+1.35);l.start(t);l.stop(t+1.35);tn(c,o,t,{f:48,a:.1,d:1.1,v:.45});return 1.4;},
 bossDeath(c,o,t,p){tn(c,o,t,{f:70,f2:26,d:1.4,v:.9,sw:.9});nz(c,o,t,{ft:'lowpass',f:2400,f2:110,d:1.4,v:.8,br:1,q:.5});nz(c,o,t,{ft:'highpass',f:1500,d:.08,v:.4});
   tn(c,o,t+.05,{w:'sawtooth',f:150*p,f2:42*p,a:.05,d:1.2,v:.14,bp:520,q:2});for(let i=0;i<6;i++)nz(c,o,t+.2+Math.random()*1,{f:rnd(400,1600),q:2.5,d:.08,v:.12});return 1.6;},
 steal(c,o,t,p){[2637,2349,1976,1760].forEach((f,i)=>ping(c,o,t+i*.045,f*p,.1,.16,'triangle'));nz(c,o,t+.12,{f:900,f2:2600,q:1,a:.03,d:.12,v:.12});return .35;},
 shamanHum(c,o,t,p){for(const [f,v] of [[220,.09],[330,.06],[440,.03]]){const s=tn(c,o,t,{f:f*p,a:.18,h:.35,d:.35,v});const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.5;lg.gain.value=f*.012;l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+.95);}
   nz(c,o,t,{f:900,q:3,a:.2,h:.3,d:.3,v:.05});return .95;},
 /* storm thunder: crack (near only), boom, sub and a long rolling rumble. opts.far 0..1 */
 /* prologue: a wave breaking on rocks, then the wash running back */
 wave(c,o,t,p){nz(c,o,t,{br:1,ft:'lowpass',f:260,f2:1400,a:.45,d:.3,v:.55,sw:.5,q:.6});nz(c,o,t+.42,{ft:'bandpass',f:2200*p,f2:600,q:.45,a:.04,d:1.7,v:.32});nz(c,o,t+.45,{br:1,ft:'lowpass',f:700,f2:160,a:.05,d:2,v:.45});nz(c,o,t+1.2,{ft:'highpass',f:3500,a:.3,d:1.2,v:.06});return 3.2;},
 thunder(c,o,t,p,x){const far=clamp(x&&x.far!=null?x.far:.5,0,1),k=1-far;
   if(far<.6){nz(c,o,t,{ft:'highpass',f:1700,d:.12,v:.55*k});nz(c,o,t+.045,{ft:'highpass',f:2400,d:.07,v:.35*k});nz(c,o,t+.11,{ft:'bandpass',f:3000,q:.6,d:.18,v:.25*k});}
   nz(c,o,t+.01,{br:1,ft:'lowpass',f:900-500*far,f2:110,a:.01+.05*far,d:.9,v:.75-.3*far,q:.5});
   tn(c,o,t+.02,{f:58,f2:30,d:1.2,v:.5-.2*far,sw:.8});
   const n=3+Math.floor(Math.random()*3);for(let i=0;i<n;i++)nz(c,o,t+.2+i*rnd(.3,.6),{br:1,ft:'lowpass',f:rnd(180,380),q:.7,a:rnd(.15,.4),d:rnd(1.4,2.6),v:rnd(.3,.45)*(1-.3*far)});
   return 4.6;}
};
/* rate limits: [max sounds, per ms] and priorities (2 = always gets a voice slot) */
const LIM={arrow:[6,100],arrowHit:[6,100],cannon:[3,100],cannonHit:[3,100],mortar:[3,200],mortarBoom:[3,150],zap:[3,100],zapHit:[4,100],rockHit:[4,100],
  wallHit:[3,100],bldHit:[3,120],crumble:[2,200],raiderDie:[4,150],troopDie:[3,150],clash:[4,100],deploy:[4,100],tap:[2,60],coin:[2,120],mana:[2,120],
  thunder:[1,350],wave:[1,800],steal:[2,200],shamanHum:[2,300],open:[1,120],close:[1,120],buzz:[1,250],bossRoar:[1,800]};
const LIM0=[4,100],PRI={bossRoar:2,bossDeath:2,thunder:2,strike:2,achieve:2,levelup:2,upgraded:2,chest:2,claim:2,buzz:2,tap:2,open:2,close:2,trapBomb:2,spring:2,slam:2,volley:2,fireball:2,rally:2,frost:2,trapShot:2,heal:2,whoosh:2};
const MAXV=22;
/* per-voice trims so every effect peaks below -1 dBFS on its own (checked with renderSfx) */
const GAIN={cannon:.6,mortar:.75,mortarBoom:.7,fireBoom:.7,strike:.72,trapBomb:.58,bossDeath:.55,build:.8,slam:.78,crumble:.8,thunder:.75,fireball:1.8,steal:1.4,open:1.3,raiderDie:1.3,troopDie:1.3,zapHit:1.4,ding:1.4};
const stats=HG.stats={calls:{},played:{},dropped:{},maxActive:0};

/* ======================= mixer ======================= */
let mOut,sOut,aOut,sIn,aIn,chain,decks=[],sting=null,timer=null,unlocked=false,voices=[];
const prefs={mus:60,sfx:80,musOff:false,sfxOff:false};
function init(){
  if(ac)return true;if(!ACtor)return false;
  try{ac=new ACtor({latencyHint:'interactive'});}catch(e){try{ac=new ACtor();}catch(e2){return false;}}
  mOut=ac.createGain();mOut.connect(ac.destination);
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-8;lim.knee.value=6;lim.ratio.value=12;lim.attack.value=.002;lim.release.value=.18;lim.connect(ac.destination);
  sOut=ac.createGain();sOut.connect(lim);sIn=ac.createGain();sIn.gain.value=.9;sIn.connect(sOut);
  aOut=ac.createGain();aOut.connect(lim);aIn=ac.createGain();aIn.gain.value=.55;aIn.connect(aOut);
  chain=musicChain(ac,mOut);decks=[makeDeck(ac,chain),makeDeck(ac,chain)];
  const sg=ac.createGain();sg.gain.value=1;sg.connect(chain.comp);sting=makeEngine(ac,{comp:sg,rev:chain.revIn,drum:chain.drumBus,room:chain.roomIn,noise:chain.noise});
  applyVol(true);
  timer=setInterval(loop,50);
  return true;
}
function applyVol(now){if(!ac)return;const t=ac.currentTime,mv=prefs.musOff?0:Math.pow(prefs.mus/100,1.6),sv=prefs.sfxOff?0:Math.pow(prefs.sfx/100,1.6);
  for(const [g,v] of [[mOut,mv*duckK],[sOut,sv],[aOut,sv]]){g.gain.cancelScheduledValues(t);if(now)g.gain.value=v;else{g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(v,t+.08);}}}
function readPrefs(){const S=hgS();if(!S)return;const p=S.prefs||{};const n={mus:p.musVol??60,sfx:p.sfxVol??80,musOff:!!p.musOff,sfxOff:!!p.sfxOff};
  if(n.mus!==prefs.mus||n.sfx!==prefs.sfx||n.musOff!==prefs.musOff||n.sfxOff!==prefs.sfxOff){const was=musicOn();Object.assign(prefs,n);applyVol();if(was&&!musicOn())music.stop(true);}}
const musicOn=()=>!prefs.musOff&&prefs.mus>0;

/* ======================= music player ======================= */
const LA=.2;/* lookahead (s); the scheduler wakes every 50ms */
const M={cur:null,lock:null,want:null,log:[]};
function deckOf(id){return decks.find(d=>d.id===id&&d.eng.cur);}
function setFade(d,t0,from,to,dur){for(const g of d.g){const p=g.gain;p.cancelScheduledValues(ac.currentTime);p.setValueAtTime(p.value,ac.currentTime);if(from!=null)p.setValueAtTime(from,t0);else p.setValueAtTime(p.value,t0);p.linearRampToValueAtTime(to,t0+dur);}}
const music=HG.music={
  play(id,opt){M.want=id;if(!ac||!musicOn()||ac.state!=='running')return false;
    const T=decks[0].eng.T,tr=T.find(x=>x.id===id);if(!tr)return false;
    const now=ac.currentTime,act=decks.find(d=>d.id===M.cur&&d.eng.cur);
    if(act&&act.id===id&&!act.stopping)return true;
    let t0=now+.1;
    if(act){t0=act.eng.nextBar(now+.12);if(t0-now>1.6||(opt&&opt.soon))t0=act.eng.nextBeat(now+.12);}
    const nd=decks.find(d=>d!==act&&!d.eng.cur)||decks.find(d=>d!==act);if(nd.eng.cur){nd.eng.kill();setFade(nd,now,null,0,.04);}
    nd.eng.start(tr,t0);nd.id=id;nd.stopping=false;
    if(act){setFade(nd,t0,.25,1,.6);setFade(act,Math.max(now,t0-.3),null,0,1.2);act.eng.stop(t0+.9);act.stopping=true;}
    else setFade(nd,t0,0,1,(opt&&opt.fadeIn)||.8);
    M.cur=id;M.log.push([+now.toFixed(2),id]);if(M.log.length>40)M.log.shift();return true;},
  stop(quick){M.cur=null;if(!ac)return;const now=ac.currentTime;for(const d of decks)if(d.eng.cur){setFade(d,now,null,0,quick?.3:1.2);d.eng.stop(now+(quick?.35:1.25));d.stopping=true;}},
  get volume(){return prefs.mus;},
  set volume(v){prefs.mus=clamp(+v||0,0,100);const S=hgS();if(S){S.prefs=S.prefs||{};S.prefs.musVol=prefs.mus;}applyVol();},
  get current(){return M.cur;},
  /* end of a fight: victory strut for 2 bars, or a short sad sting; then back to the village groove */
  result(win){if(!ac)return;const rr=hgR();M.lock={R:rr,until:1e9};
    if(win){this.play('strut',{soon:1});const d=deckOf('strut');const end=d?d.eng.nextBar(ac.currentTime+.05)+2*d.eng.barLen():ac.currentTime+4.6;
      setTimeout(()=>{if(M.lock&&M.lock.R===rr){M.lock=null;this.play('groove');}},Math.max(0,(end-ac.currentTime-.45)*1000));}
    else{this.stop(true);playSting(ac.currentTime+.3);setTimeout(()=>{if(M.lock&&M.lock.R===rr){M.lock=null;this.play('groove',{fadeIn:1.6});}},3000);}}
};
function playSting(t){if(!musicOn())return;const e=sting;/* descending horn "wah-wah" over a minor rhodes chord */
  [[67,0,.32],[66,.36,.32],[65,.72,.32],[64,1.08,1.1]].forEach(([m,d,L])=>{e.horn(t+d,m,.9,L,-.15);e.horn(t+d,m-12,.6,L,.15);});
  e.rhodes(t+1.08,[52,55,59,62],.8,1.6);e.bass(t+1.08,40,.9,1.5);e.D.crash(t+1.08,.35);e.D.kick(t+1.08,.7);}

/* desired track from the game state (polled 4x a second) */
function hgR(){try{return window.__hg&&__hg.R;}catch(e){return null;}}
function hgS(){try{return window.__hg&&__hg.S;}catch(e){return null;}}
const introOn=()=>!!document.getElementById('hgIntro');
function wantTrack(){if(HG.scene&&'music' in HG.scene)return HG.scene.music;if(introOn())return null;const R=hgR();
  if(!R)return'groove';if(R.over)return M.cur;if(R.atk)return'ember';
  if(R.bossE&&!R.bossE.dead)return'warlord';
  if(!R.endless&&(R.night==='calm'||R.night==='fog'||R.night==='snow')&&!R.__eng&&R.t<14)return'lantern';
  return'ember';}
function poll(){readPrefs();const R=hgR();
  if(M.lock&&R&&M.lock.R!==R&&!R.over)M.lock=null;
  if(!M.lock&&musicOn()){const w=wantTrack();if(w&&w!==M.cur)music.play(w);else if(!w&&M.cur&&!introOn())music.stop();}
  else if(!musicOn())M.cur=null;
  ambPoll();}
function loop(){if(!ac||ac.state!=='running')return;const h=ac.currentTime+LA;for(const d of decks)if(d.eng.cur)d.eng.tick(h);if(sting.cur)sting.tick(h);
  loop.n=(loop.n||0)+1;if(loop.n%5===0)poll();ambTick();}

/* ======================= ambience ======================= */
const AMB={cur:null,layer:null};
function loopSrc(buf,t){const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.start(t,Math.random()*buf.duration);return s;}
function lfo(f,depth,target,t){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=depth;o.connect(g);g.connect(target);o.start(t);return o;}
const AMBS={
 rain(t,out){const B=bufs(ac),n=[];const a=loopSrc(B.white,t),hp=filt(ac,'highpass',700,.5,0,t,0),lp=filt(ac,'lowpass',6500,.5,0,t,0),g=ac.createGain();g.gain.value=.16;a.connect(hp);hp.connect(lp);lp.connect(g);g.connect(out);
   const b=loopSrc(B.white,t),bp=filt(ac,'bandpass',2600,.6,0,t,0),g2=ac.createGain();g2.gain.value=.08;b.connect(bp);bp.connect(g2);g2.connect(out);n.push(lfo(.13,.04,g2.gain,t));
   const r=loopSrc(B.brown,t),rl=filt(ac,'lowpass',260,.7,0,t,0),g3=ac.createGain();g3.gain.value=.12;r.connect(rl);rl.connect(g3);g3.connect(out);
   return[a,b,r,...n];},
 wind(t,out){const B=bufs(ac),s=loopSrc(B.brown,t),bp=filt(ac,'bandpass',480,.9,0,t,0),g=ac.createGain();g.gain.value=.22;s.connect(bp);bp.connect(g);g.connect(out);
   const s2=loopSrc(B.white,t),bp2=filt(ac,'bandpass',1400,4,0,t,0),g2=ac.createGain();g2.gain.value=.018;s2.connect(bp2);bp2.connect(g2);g2.connect(out);
   return[s,s2,lfo(.08,260,bp.frequency,t),lfo(.11,.09,g.gain,t),lfo(.06,500,bp2.frequency,t)];},
 blood(t,out){const B=bufs(ac),s=loopSrc(B.brown,t),lp=filt(ac,'lowpass',150,.8,0,t,0),g=ac.createGain();g.gain.value=.35;s.connect(lp);lp.connect(g);g.connect(out);
   const o=ac.createOscillator(),og=ac.createGain();o.frequency.value=41;og.gain.value=.07;o.connect(og);og.connect(out);o.start(t);
   return[s,o,lfo(.17,.12,g.gain,t),lfo(.07,.04,og.gain,t)];},
 crickets(t,out){const n=[];for(const [f,pan] of [[4400,-.5],[4950,.45]]){const o=ac.createOscillator(),g=ac.createGain(),p=ac.createStereoPanner();o.frequency.value=f;g.gain.value=0;p.pan.value=pan;o.connect(g);g.connect(p);p.connect(out);o.start(t);o._g=g;o._next=t+Math.random();n.push(o);}
   const s=loopSrc(bufs(ac).brown,t),bp=filt(ac,'bandpass',420,.7,0,t,0),g=ac.createGain();g.gain.value=.05;s.connect(bp);bp.connect(g);g.connect(out);n.push(s);
   n.tick=now=>{for(const o of n.slice(0,2)){if(o._next>now+LA)continue;const t0=Math.max(o._next,now);for(let i=0;i<4;i++){const tt=t0+i*.042;o._g.gain.setValueAtTime(0,tt);o._g.gain.linearRampToValueAtTime(.035,tt+.008);o._g.gain.linearRampToValueAtTime(0,tt+.03);}o._next=t0+(Math.random()<.7?rnd(.5,.9):rnd(1.6,3.2));}};return n;},
 day(t,out){const B=bufs(ac),s=loopSrc(B.brown,t),bp=filt(ac,'bandpass',380,.7,0,t,0),g=ac.createGain();g.gain.value=.09;s.connect(bp);bp.connect(g);g.connect(out);
   const b=ac.createOscillator(),bg=ac.createGain(),p=ac.createStereoPanner();b.type='sine';b.frequency.value=3000;bg.gain.value=0;b.connect(bg);bg.connect(p);p.connect(out);b.start(t);
   const n=[s,b,lfo(.07,140,bp.frequency,t),lfo(.05,.03,g.gain,t)];let next=t+rnd(.8,2.5);
   n.tick=now=>{if(next>now+LA)return;const t0=Math.max(next,now),k=2+Math.floor(Math.random()*4),base=rnd(2400,3600);p.pan.setValueAtTime(rnd(-.7,.7),t0);
     for(let i=0;i<k;i++){const tt=t0+i*rnd(.09,.16),f=base*rnd(.9,1.12);b.frequency.setValueAtTime(f,tt);b.frequency.exponentialRampToValueAtTime(f*rnd(1.2,1.5),tt+.05);bg.gain.setValueAtTime(0,tt);bg.gain.linearRampToValueAtTime(.028,tt+.01);bg.gain.linearRampToValueAtTime(0,tt+.06);}
     next=t0+rnd(1.8,6);};return n;},
 fire(t,out){const s=loopSrc(bufs(ac).brown,t),lp=filt(ac,'lowpass',420,.6,0,t,0),g=ac.createGain();g.gain.value=.3;s.connect(lp);lp.connect(g);g.connect(out);
   const c=loopSrc(crackleBuf(ac),t),hp=filt(ac,'highpass',1300,.6,0,t,0),g2=ac.createGain();g2.gain.value=.5;c.connect(hp);hp.connect(g2);g2.connect(out);return[s,c,lfo(.3,.08,g.gain,t)];}
};
/* prologue: surf (slow swells of brown noise) */
AMBS.surf=function(t,out){const B=bufs(ac),s=loopSrc(B.brown,t),lp=filt(ac,'lowpass',520,.6,0,t,0),g=ac.createGain();g.gain.value=.3;s.connect(lp);lp.connect(g);g.connect(out);
   const w=loopSrc(B.white,t),bp=filt(ac,'bandpass',900,.5,0,t,0),g2=ac.createGain();g2.gain.value=.05;w.connect(bp);bp.connect(g2);g2.connect(out);
   return[s,w,lfo(.11,.18,g.gain,t),lfo(.11,.04,g2.gain,t),lfo(.05,240,lp.frequency,t)];};
const AMB_VOL={surf:1,rain:1,wind:.9,blood:.9,crickets:.8,day:.55,fire:.9};
function ambSet(k){if(k===AMB.cur)return;const t=ac.currentTime,old=AMB.layer;
  if(old){old.g.gain.cancelScheduledValues(t);old.g.gain.setValueAtTime(old.g.gain.value,t);old.g.gain.linearRampToValueAtTime(0,t+1.5);setTimeout(()=>{for(const n of old.n)try{n.stop();}catch(e){}old.g.disconnect();},1700);}
  AMB.cur=k;AMB.layer=null;if(!k)return;const g=ac.createGain();g.gain.value=0;g.connect(aIn);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(AMB_VOL[k]||1,t+1.5);
  AMB.layer={g,n:AMBS[k](t,g)};}
function ambWant(){if(HG.scene&&'amb' in HG.scene)return HG.scene.amb;if(introOn())return'fire';const R=hgR();if(!R||R.atk)return'day';
  return{storm:'rain',fog:'wind',snow:'wind',blood:'blood',calm:'crickets'}[R.storm?'storm':R.night]||'crickets';}
function ambPoll(){if(prefs.sfxOff||prefs.sfx<=0){if(AMB.cur)ambSet(null);return;}ambSet(ambWant());}
function ambTick(){const L=AMB.layer;if(L&&L.n.tick)L.n.tick(ac.currentTime);}

/* ======================= sfx entry ======================= */
function sfx(name,o){o=o||{};stats.calls[name]=(stats.calls[name]||0)+1;
  const fn=SFX[name];if(!fn||!ac||ac.state!=='running'||prefs.sfxOff||prefs.sfx<=0)return false;
  const now=performance.now(),lim=LIM[name]||LIM0,q=sfx.q[name]||(sfx.q[name]=[]);while(q.length&&now-q[0]>lim[1])q.shift();
  const t=ac.currentTime;voices=voices.filter(v=>v>t);
  if(q.length>=lim[0]||(voices.length>=MAXV&&!PRI[name])||voices.length>=MAXV+8){stats.dropped[name]=(stats.dropped[name]||0)+1;return false;}
  q.push(now);const out=ac.createGain();out.gain.value=(o.vol==null?1:o.vol)*(GAIN[name]||1);
  if(o.pan){const p=ac.createStereoPanner();p.pan.value=clamp(o.pan,-1,1);out.connect(p);p.connect(sIn);}else out.connect(sIn);
  const p=(o.pitch||1)*(1+(Math.random()-.5)*(o.var==null?.1:o.var)),t0=t+.005+(o.delay||0);
  let d=.5;try{d=fn(ac,out,t0,p,o)||.5;}catch(e){}
  voices.push(t0+d);stats.played[name]=(stats.played[name]||0)+1;stats.maxActive=Math.max(stats.maxActive,voices.length);
  setTimeout(()=>{try{out.disconnect();}catch(e){}},(t0-t+d+.4)*1000);return true;}
sfx.q={};
HG.sfx=sfx;HG.SFX=SFX;HG.LIM=LIM;HG.MAXV=MAXV;

/* screen pan + distance attenuation for a world tile position */
function at(x,y,o){o=o||{};try{const s=__hg.story;if(!s||!s.P)return o;const [wx,wy]=s.P(x,y),sx=wx*s.cam.z+s.cam.ox,sy=wy*s.cam.z+s.cam.oy,W=s.W,H=s.H;
  o.pan=clamp((sx/W-.5)*1.1,-.8,.8);const off=Math.max(0,-sx,sx-W,-sy,sy-H)/Math.max(W,H);o.vol=(o.vol==null?1:o.vol)*clamp(1-off*1.5,.35,1);}catch(e){}return o;}

/* ======================= unlock, pause ======================= */
function unlock(){if(!init())return;if(ac.state!=='running'){const p=ac.resume();if(p&&p.then)p.then(onRun,()=>{});}else onRun();
  if(!unlocked){try{const b=ac.createBuffer(1,1,22050),s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.start(0);}catch(e){}}}
function onRun(){if(unlocked)return;unlocked=true;readPrefs();const el=document.getElementById('hgIntro');if(el&&/\b(fly|out)\b/.test(el.className))sfx('whoosh');poll();}
HG.unlock=unlock;
/* duck the music (not effects) under speech: HGAudio.duck(.35) ... HGAudio.duck(1). Not saved to prefs. */
let duckK=1;HG.duck=k=>{k=clamp(k==null?1:+k,0,1);if(k===duckK)return;duckK=k;if(!ac)return;const t=ac.currentTime,v=(prefs.musOff?0:Math.pow(prefs.mus/100,1.6))*k;mOut.gain.cancelScheduledValues(t);mOut.gain.setValueAtTime(mOut.gain.value,t);mOut.gain.linearRampToValueAtTime(v,t+(k<1?.18:.6));};
HG.duckLevel=()=>duckK;
for(const ev of ['pointerdown','touchend','keydown','click'])document.addEventListener(ev,()=>{if(document.hidden)return;if(!ac||ac.state!=='running')unlock();},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden){ac.suspend&&ac.suspend().catch(()=>{});}else if(unlocked){ac.resume().catch(()=>{});}});
window.addEventListener('pagehide',()=>{if(ac&&ac.suspend)ac.suspend().catch(()=>{});});
/* desktop browsers may allow audio straight away: try once so the intro fire can crackle */
setTimeout(()=>{if(document.hidden||ac)return;if(navigator.userActivation&&!navigator.userActivation.hasBeenActive){try{const c=new ACtor();const ok=c.state==='running';c.close&&c.close();if(!ok)return;}catch(e){return;}}unlock();},0);

/* intro: logo whoosh when it flies away */
function watchIntro(){const el=document.getElementById('hgIntro');if(!el)return;let done=false;
  new MutationObserver(()=>{if(!done&&/\b(fly|out)\b/.test(el.className)){done=true;sfx('whoosh');}}).observe(el,{attributes:true,attributeFilter:['class']});}
watchIntro();

/* modal open/close whoosh and button taps (no game edits needed) */
function watchModal(){const m=document.getElementById('m');if(!m)return;let on=m.classList.contains('on');
  new MutationObserver(()=>{const n=m.classList.contains('on');if(n!==on){on=n;sfx(n?'open':'close');}}).observe(m,{attributes:true,attributeFilter:['class']});}
watchModal();
document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button,.btn,[role=button],[role=tab],.item,.pill');if(b&&!b.disabled)sfx('tap');},{capture:true,passive:true});

/* ======================= game hooks ======================= */
HG.hooks={};
function installHooks(){const hg=window.__hg;if(!hg||!hg.__hook)return false;
  const H=(n,w)=>{let ok=false;try{ok=hg.__hook(n,w);}catch(e){}HG.hooks[n]=ok;};
  const G=n=>{try{return hg.__get(n);}catch(e){}};
  const DEF=G('DEF')||{},AB2=G('AB2')||{},N=G('N')||44;
  const R=()=>hg.R,S=()=>hg.S;
  const eng=()=>{const r=R();if(r)r.__eng=1;};
  /* defenses firing: cd jumps back up when a shot goes out */
  H('upDefense',f=>function(b,dt){const c0=b.cd,r=f.apply(this,arguments);if(b.cd>c0+1e-6&&R()&&!R().over){const d=DEF[b.t]&&DEF[b.t].def;if(d){const s=DEF[b.t].s||1;sfx(d.p==='ball'?'cannon':d.p==='arrow'?'arrow':d.p==='shell'?'mortar':'zap',at(b.x+s/2,b.y+s/2));if(!R().atk)eng();}}return r;});
  /* projectile impacts */
  const HIT={shell:'mortarBoom',fire:'fireBoom',arrow:'arrowHit',ball:'cannonHit',orb:'zapHit',rock:'rockHit'};
  H('upProj',f=>function(p,dt){const d0=p.done,r=f.apply(this,arguments);if(!d0&&p.done&&!(p.ta&&p.ta.dead)){const k=HIT[p.k];if(k)sfx(k,at(p.tx!=null&&(p.k==='shell'||p.k==='fire')?p.tx:p.x,p.ty!=null&&(p.k==='shell'||p.k==='fire')?p.ty:p.y));}return r;});
  H('hurtB',f=>function(b,d){const dead0=b&&b.dead,hp0=b&&b.hp,r=f.apply(this,arguments);if(b&&R()&&DEF[b.t]&&!DEF[b.t].trap){const s=DEF[b.t].s||1;
    if(!dead0&&b.dead)sfx('crumble',at(b.x+s/2,b.y+s/2,{big:s>1}));else if(b.hp<hp0){sfx(b.t==='wall'?'wallHit':'bldHit',at(b.x+s/2,b.y+s/2,{vol:.8}));if(!R().atk)eng();}}return r;});
  H('hurtE',f=>function(e,d){const dead0=e&&e.dead,r=f.apply(this,arguments);if(e&&!dead0&&e.dead){if(e.boss)sfx('bossDeath');else sfx(e.team?'troopDie':'raiderDie',at(e.x,e.y,{pitch:e.d&&e.d.r>.4?.75:e.d&&e.d.r<.27?1.3:1}));}return r;});
  H('FXF',f=>function(n,a,b,c){if(n==='slash'){sfx('clash',at(a,c,{vol:.8}));eng();}return f.apply(this,arguments);});
  H('makeBoss',f=>function(){const r=f.apply(this,arguments);sfx('bossRoar');return r;});
  H('castSpell',f=>function(k,x,y,free){const m0=S()&&S().mana,c0=R()&&R().scd&&R().scd[k],r=f.apply(this,arguments);
    if(free||(S()&&S().mana<m0)||(R()&&R().scd&&R().scd[k]!==c0))sfx(k==='lightning'?'strike':'heal',at(x,y));return r;});
  H('heroAbility',f=>function(h){const ab=h&&h.d&&h.d.ab,r=f.apply(this,arguments);sfx(ab==='slam'?'slam':ab==='volley'?'volley':'fireball',h?at(h.x,h.y):{});return r;});
  H('useHeroAb2',f=>function(){const mh=G('myHero'),h=mh&&mh(),a0=h?h.ab2||0:0,r=f.apply(this,arguments);if(h&&(h.ab2||0)>a0+1e-6){const A=AB2[S().hero];sfx({rally:'rally',trap:'trapShot',frost:'frost'}[A&&A.k]||'rally',at(h.x,h.y));}return r;});
  H('upTrap',f=>function(b){const s0=b.sprung,r=f.apply(this,arguments);if(!s0&&b.sprung)sfx(b.t==='bombtrap'?'trapBomb':'spring',at(b.x+.5,b.y+.5));return r;});
  /* storm: thunder follows the flash; near bolts crack almost at once, far ones roll in later */
  H('stormBolt',f=>function(){let pos=null;const F=window.FX3D,L0=F&&F.lightning;if(F&&L0)F.lightning=function(x,z){pos=[x,z];return L0.apply(this,arguments);};
    let r;try{r=f.apply(this,arguments);}finally{if(F&&L0)F.lightning=L0;}
    const dist=pos?Math.hypot(pos[0]-N/2,pos[1]-N/2):rnd(14,30),far=clamp((dist-8)/24,0,1);
    sfx('thunder',Object.assign(pos?at(pos[0],pos[1]):{},{far,vol:1,delay:far<.2?rnd(.03,.12):.2+far*1.3+rnd(0,.25)}));HG.lastBolt={dist,far};return r;});
  H('thiefTick',f=>function(e){const l0=e.loot,r=f.apply(this,arguments);if(!l0&&e.loot)sfx('steal',at(e.x,e.y));return r;});
  H('shamanTick',f=>function(e){const s0=e.shT,r=f.apply(this,arguments);if(e.shT>=5.9&&!(s0>=5.9))sfx('shamanHum',at(e.x,e.y));return r;});
  H('raidTap',f=>function(){const r0=R(),n0=r0&&r0.en.length,r=f.apply(this,arguments);if(r0&&r0.atk&&R()===r0&&r0.en.length>n0)sfx('deploy');return r;});
  H('endRaid',f=>function(win){const live=R()&&!R().over,r=f.apply(this,arguments);if(live)music.result(!!win);return r;});
  H('endAttack',f=>function(){const r0=R(),live=r0&&!r0.over;let win=false;if(live){try{win=G('destroyed')()>=.5||!!r0.thDown;}catch(e){}}const r=f.apply(this,arguments);if(live)music.result(win);return r;});
  /* village */
  H('collect',f=>function(b){const k=DEF[b.t]&&DEF[b.t].prod,v0=S()[k],r=f.apply(this,arguments);if(k&&S()[k]>v0)sfx(k==='gold'?'coin':'mana');return r;});
  H('confirmPlace',f=>function(){const n0=S().b.length,g0=G('ghost'),r=f.apply(this,arguments);if(S().b.length>n0||(g0&&g0.ref&&!G('ghost')))sfx('build');return r;});
  H('upgrade',f=>function(b){const bz=b.busy,lv=b.lv,r=f.apply(this,arguments);if(b.busy&&!bz)sfx('hammer');else if(b.lv>lv){sfx('build',{vol:.6});sfx('upgraded',{vol:.7});}return r;});
  H('celebrate',f=>function(){const r=f.apply(this,arguments);if(!R())sfx('upgraded');return r;});
  const BAD=/^(Not enough|Need |Needs |All builders|Limit reached|Can.t |No free|Storage full|Too close|No raiders|Already|Max level|Finish this fight|Last Light unlocks|Army is full)/;
  H('toast',f=>function(t){const s=String(t||'');if(BAD.test(s))sfx('buzz');else if(/^Quest complete/.test(s))sfx('ding');else if(/^Hearth Strike ready/.test(s))sfx('ready');return f.apply(this,arguments);});
  H('achShow',f=>function(){const b0=G('achBusy'),r=f.apply(this,arguments);if(!b0&&G('achBusy'))sfx('achieve');return r;});
  H('heroLevelFx',f=>function(){sfx('levelup');return f.apply(this,arguments);});
  for(const n of ['openStar','openDaily'])H(n,f=>function(){sfx('chest');return f.apply(this,arguments);});
  H('qStreakPay',f=>function(quiet){const r=f.apply(this,arguments);if(!quiet&&r)sfx('chest');return r;});
  H('claimGoal',f=>function(id){const was=S().gq&&S().gq[id],r=f.apply(this,arguments);if(!was&&S().gq&&S().gq[id])sfx('claim');return r;});
  H('qClaim',f=>function(i){let q=null;try{q=G('qDay')().q[+i];}catch(e){}const c0=q&&q.c,r=f.apply(this,arguments);if(q&&!c0&&q.c)sfx('claim');return r;});
  H('achClaim',f=>function(id){let c0=0;try{c0=G('achS')().cl[id]||0;}catch(e){}const r=f.apply(this,arguments);let c1=c0;try{c1=G('achS')().cl[id]||0;}catch(e){}if(c1>c0)sfx('claim');return r;});
  return true;}
HG.hooksOk=installHooks();

/* ======================= settings: Sound section ======================= */
document.head.insertAdjacentHTML('beforeend','<style>.snd-vol{display:flex;align-items:center;gap:10px;padding:0 2px 6px}.snd-vol input{flex:1;accent-color:#69c23a;height:44px;margin:0;cursor:pointer}.snd-vol output{font:800 14px Nunito,system-ui,sans-serif;color:#3b2410;min-width:3.2ch;text-align:right}.snd-vol.off{opacity:.45}.snd-vol+.set-row{border-top:1px solid #e2c99388}</style>');
function sndHTML(){const p=prefs,row=(k,on,n,s,v)=>'<div class="set-row"><span><b>'+n+'</b><small>'+s+'</small></span><button class="sw'+(on?' on':'')+'" data-snd="'+k+'" role="switch" aria-checked="'+on+'" aria-label="'+n+'"></button></div>'
  +'<div class="snd-vol'+(on?'':' off')+'"><input type="range" min="0" max="100" step="1" value="'+v+'" data-sndv="'+k+'" aria-label="'+n+' volume"><output>'+v+'</output></div>';
  return'<div class="set-sec" id="hgSnd"><h4>Sound</h4>'+row('mus',!p.musOff,'Music','Village, night, battle and boss themes',p.mus)+row('sfx',!p.sfxOff,'Effects','Battle, building, weather and button sounds',p.sfx)+'</div>';}
function addSnd(){const mc=document.getElementById('mc'),mt=document.getElementById('mt');if(!mc||!mt||mt.textContent!=='Settings'||document.getElementById('hgSnd'))return;
  readPrefs();const feel=mc.querySelector('[data-vib]'),sec=feel&&feel.closest('.set-sec');if(sec)sec.insertAdjacentHTML('afterend',sndHTML());else{const b=mc.querySelector('.body');b&&b.insertAdjacentHTML('afterbegin',sndHTML());}}
const os0=window.openSettings;if(typeof os0==='function'){window.openSettings=function(){const r=os0.apply(this,arguments);try{addSnd();}catch(e){}return r;};}
/* also catch other code paths that rebuild the sheet */
{const mc=document.getElementById('mc');if(mc)new MutationObserver(()=>{if(!document.getElementById('hgSnd'))try{addSnd();}catch(e){}}).observe(mc,{childList:true});}
function savePrefs(){const S=hgS();if(!S)return;S.prefs=S.prefs||{};Object.assign(S.prefs,{musVol:prefs.mus,sfxVol:prefs.sfx,musOff:prefs.musOff,sfxOff:prefs.sfxOff});try{(window.__hg.__get&&__hg.__get('save')||window.save)();}catch(e){}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-snd]');if(!t)return;const k=t.dataset.snd,key=k==='mus'?'musOff':'sfxOff',was=musicOn();
  prefs[key]=!prefs[key];const on=!prefs[key];t.classList.toggle('on',on);t.setAttribute('aria-checked',on);const v=t.closest('.set-row').nextElementSibling;v&&v.classList.toggle('off',!on);
  applyVol();savePrefs();if(k==='mus'){if(was&&!musicOn())music.stop(true);else if(!was&&musicOn())poll();}else ambPoll();});
document.addEventListener('input',e=>{const t=e.target.closest&&e.target.closest('[data-sndv]');if(!t)return;const k=t.dataset.sndv,was=musicOn();prefs[k]=+t.value;const S=hgS();if(S){S.prefs=S.prefs||{};S.prefs[k==='mus'?'musVol':'sfxVol']=prefs[k];}const o=t.nextElementSibling;if(o)o.textContent=t.value;applyVol();
  if(k==='mus'&&was!==musicOn()){if(!musicOn())music.stop(true);else poll();}});
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('[data-sndv]'))savePrefs();});

/* ======================= test helpers ======================= */
HG.state=()=>({ctx:ac?ac.state:'none',unlocked,track:M.cur,want:wantTrack(),lock:!!M.lock,decks:decks.map(d=>({id:d.id,on:!!d.eng.cur,stopping:!!d.stopping})),amb:AMB.cur,prefs:Object.assign({},prefs),voices:voices.length,log:M.log.slice(-12)});
/* render one SFX (or a few seconds of a music track) offline and measure the level */
function meter(buf){let pk=0,ss=0,n=0;for(let ch=0;ch<buf.numberOfChannels;ch++){const d=buf.getChannelData(ch);for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pk)pk=a;ss+=d[i]*d[i];n++;}}
  const db=v=>v>0?+(20*Math.log10(v)).toFixed(1):-999;return{peak:+pk.toFixed(4),peakDb:db(pk),rmsDb:db(Math.sqrt(ss/n))};}
HG.renderSfx=async(name,o,dur)=>{const fn=SFX[name];if(!fn)return null;const c=new OfflineAudioContext(2,Math.ceil(44100*(dur||2)),44100),out=c.createGain();out.gain.value=GAIN[name]||1;out.connect(c.destination);fn(c,out,.01,1,o||{});return meter(await c.startRendering());};
HG.renderMusic=async(id,secs)=>{secs=secs||6;const c=new OfflineAudioContext(2,Math.ceil(44100*secs),44100),ch=musicChain(c,c.destination),d=makeDeck(c,ch);for(const g of d.g)g.gain.value=1;
  const tr=d.eng.T.find(x=>x.id===id);d.eng.start(tr,.05);d.eng.tick(secs-.3);return meter(await c.startRendering());};
})();
