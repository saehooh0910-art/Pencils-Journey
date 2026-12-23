/* Pencil's Journey: a graphite platform game.
   World units: x to the right, y down, y = 0 is the desk top. Each sprite sheet holds three
   redrawn frames side by side ("boil"). A day has three parts: desk, inside the bin, lamp. */
const $=id=>document.getElementById(id), cv=$('cv'), c=cv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), hyp=Math.hypot, PI=Math.PI, INK='#2f2e34', CREAM='#f0e6d7';
const ART={};
const NAMES='p_body p_armL p_armR p_legL p_legR eraser mouse papers sheet desk bin bin_front ball1 ball2 ball3 lamp d_drawers d_dark d_lip line1 line2 line3 hatch t_pencil t_eraser t_mouse t_papers t_bin t_lamp sharpener shave1 shave2 shave3 shave4 shave5 shave6 shave7 window sleep t_sharp t_shave t_window t_sleep'.split(' ');
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- the week ----------
   e eraser that slides   b eraser that bounces   m mouse   p pile of papers   P tall pile
   g gap   G wide gap (draw a line)   f flying sheets   h sharpener   c shavings   . space */
const DAYS=[
 {name:'Monday',about:'Cross the desk',map:'..ce.pc.g.cm..Pc.g.ec.h.pe.c.G.cm.pc.e..',climb:5,diary:'Crossed a whole desk. Jumped in the bin on purpose. The lamp was warm.'},
 {name:'Tuesday',about:'The erasers can hop',map:'.cb.c.ge.bc.Pc.G.cb.p.h.e.gcm.bc.pbp.G.c.eb.c.',climb:6,diary:'The erasers have learned to hop. I am a little shorter than I was yesterday.'},
 {name:'Wednesday',about:'Mice on the loose',map:'.cm.c.g.m.pc.m.G.c.mb.h.P.c.m.g.e.cm.G.mc.p.m.c.',climb:7,diary:'If you land on a mouse, it clicks. Nobody warned me. I did it nine more times.'},
 {name:'Thursday',about:'Paperwork',map:'.cp.f.c.Pc.g.pf.h.G.cP.e.fc.G.pPc.b.f.c.g.Pm.c.',climb:8,diary:'Paperwork. It was on the desk, it was in the air, it was in my face.'},
 {name:'Friday',about:'Everything is due',map:'.cb.m.G.cf.P.eb.c.g.mc.h.G.Pf.c.b.m.G.pbp.c.f.h.G.meb.c.P.m.c.',climb:9,diary:'Everything was due at once, so I drew a line under it.'}];
const W0=250, LIVES=3, LINES=2, GRAV=1500, JUMP=575, RUN=205;

/* ---------- saved week ---------- */
const fresh=()=>({day:0,curls:0,sharp:0});
let S=fresh(), mute=false;
try{const o=JSON.parse(localStorage.getItem('pencils-journey'));if(o&&DAYS[o.day])S={...S,...o};mute=localStorage.getItem('pencils-journey-mute')==='1'}catch(e){}
const save=()=>{try{localStorage.setItem('pencils-journey',JSON.stringify(S))}catch(e){}};

/* ---------- pencil sounds ---------- */
let ac,noise;
function wake(){if(ac){if(ac.state==='suspended')ac.resume();return}
 try{ac=new(window.AudioContext||window.webkitAudioContext)();noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ac=null}}
function scratch(f,len,vol){if(!ac||mute)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noise;b.type='bandpass';b.Q.value=1.4;b.frequency.setValueAtTime(f,t);b.frequency.linearRampToValueAtTime(f*1.5,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(b).connect(g).connect(ac.destination);s.start(t,Math.random()*.5,len+.05)}
function note(f,at=0,len=.16,vol=.09){if(!ac||mute)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.02)}
const tune=(...n)=>n.forEach((f,i)=>note(f,i*.11,.26));

/* ---------- building a day ---------- */
let G=null, mode='title', clock=0;
const hero=()=>({x:60,y:0,vx:0,vy:0,on:true,face:1,step:0,rot:0,spin:0,sq:0,hp:LIVES,inv:0,coy:0,buf:0,lines:LINES,safe:60});
function build(i){
 const C=DAYS[i],R=seeded(41+i*97),r=(a,b)=>a+(b-a)*R();
 const o={part:'desk',i,C,desks:[],solids:[],foes:[],winds:[],curls:[],pick:[],lines:[],bits:[],sheets:[],m:hero(),t:0,shake:0,win:0,cam:{x:60,y:0},labels:[]};
 let x=-260,a=x;x=130;let last='';
 const curl=(X,Y)=>o.curls.push({x:X,y:Y,o:o.curls.length%7});
 const pile=(X,n)=>{const h=16+n*46;o.solids.push({x:X,w:n>1?86:78,top:-h,n,j:[0,r(-7,7),r(-6,6),r(-5,5)]});return h};
 for(const k of C.map){
  if(k==='.')x+=80;
  if(k==='c'){for(let j=0;j<4;j++)curl(x+20+j*36,-34-Math.sin(j/3*PI)*34);x+=150}
  if(k==='e'){const f={t:'eraser',x:x+110,cx:x+110,span:62,v:r(70,88)+i*6,ph:r(0,6),y:0};o.foes.push(f);x+=220}
  if(k==='b'){o.foes.push({t:'eraser',hop:1,x:x+95,cx:x+95,span:34,v:r(34,46)+i*4,ph:r(0,6),y:0});curl(x+95,-128);x+=195}
  if(k==='m'){o.foes.push({t:'mouse',x:x+250,home:x+250,v:0,st:0,tm:0,face:-1,y:0});for(let j=0;j<3;j++)curl(x+216+j*34,-178);x+=330}
  if(k==='p'){const h=pile(x+80,1);curl(x+80,-h-34);x+=165}
  if(k==='P'){const h=pile(x+120,3);for(let j=0;j<3;j++)curl(x+90+j*30,-h-34);x+=240}
  if(k==='g'||k==='G'){const w=k==='g'?112:245;o.desks.push([a,x]);for(let j=0;j<(k==='g'?3:5);j++)curl(x+w*(j+.5)/(k==='g'?3:5),-72-Math.sin((j+.5)/(k==='g'?3:5)*PI)*34);if(k==='G')o.wide=o.wide??x;x+=w;a=x}
  if(k==='f'){o.winds.push({a:x-120,b:x+430,t:.4});for(let j=0;j<4;j++)curl(x+60+j*95,-40);x+=430}
  if(k==='h'){o.pick.push({x:x+40,y:-30});x+=80}
  last=k}
 o.desks.push([a,x]);o.end=x;o.bin={x:x+150};o.lamp={x:x+150+335};
 for(const f of o.foes)if(f.t==='mouse'){const d=o.desks.find(d=>f.home>d[0]&&f.home<d[1]);f.lo=d[0]+44;f.hi=d[1]-44;for(const s of o.solids){if(s.x<f.home)f.lo=Math.max(f.lo,s.x+s.w/2+42);else f.hi=Math.min(f.hi,s.x-s.w/2-42)}f.lo=Math.max(f.lo,f.home-330);f.hi=Math.min(f.hi,f.home+110)}
 // your own handwriting on the wall, the first time each thing turns up
 if(!i){o.labels.push(['t_pencil',95,-215,84]);const first=(t,X)=>X!=null&&o.labels.push([t,X,-212,70]);first('t_eraser',o.foes.find(f=>f.t==='eraser')?.cx);first('t_mouse',o.foes.find(f=>f.t==='mouse')?.home+175);first('t_papers',o.solids[0]?.x);if(o.pick[0])o.labels.push(['t_sharp',o.pick[0].x,-150,46]);o.labels.push(['t_shave',o.curls[0].x+42,-150,44])}
 o.labels.push(['t_bin',o.end-40,-205,58],['t_lamp',o.lamp.x+255,-190,104]);
 return o}

// inside the bin: climb the crumpled paper to the light
function dive(top){
 const i=top.i,R=seeded(500+i*31),r=(a,b)=>a+(b-a)*R(),n=top.C.climb,balls=[],curls=[];let y=0,x=r(-60,60),sd=1;
 for(let k=0;k<n;k++){const big=i>0&&k%3===2;y-=big?146:86;sd=-sd;x=sd*(big?r(15,45):r(40,105));const b={x,cx:x,y,w:k%2?66:78,k:1+k%3,move:i>0&&k%3===1?r(28,46):0,ph:r(0,6),rot:r(0,6)};if(b.move)b.cx=clamp(x,-80,80);balls.push(b);curls.push({x:b.cx,y:y-32,o:k%7});if(big)curls.push({x:b.cx*.3,y:y+66,o:(k+3)%7})}
 const m=top.m;Object.assign(m,{x:0,y:-330,vx:0,vy:120,on:false,lines:LINES,rot:0});
 return{part:'bin',top,i,C:top.C,balls,H:-y+64,desks:[[-175,175]],solids:[],foes:[],winds:[],curls,pick:i>1?[{x:balls[n>>1].cx,y:balls[n>>1].y-34}]:[],lines:[],bits:[],sheets:[],drop:2.5,m,t:0,shake:0,win:0,cam:{x:0,y:-200},labels:[],
  heap:Array.from({length:11},(_,k)=>({x:-170+k*34,y:r(4,22),w:r(50,74),k:1+k%3,rot:r(0,6)}))}}

/* ---------- moving between places: the page closes in and opens again ---------- */
let iris=null;
const swap=fn=>{mode='iris';iris={t:0,fn};scratch(500,.35,.35)};

/* ---------- controls ---------- */
const keys={l:0,r:0},touch={l:0,r:0};let jumpHeld=false;
const DIR={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'},UP={Space:1,ArrowUp:1,KeyW:1};
addEventListener('keydown',e=>{if(DIR[e.code]){keys[DIR[e.code]]=1;if(mode==='play')e.preventDefault()}if(UP[e.code]&&mode==='play'){e.preventDefault();if(!e.repeat)press()}});
addEventListener('keyup',e=>{if(DIR[e.code])keys[DIR[e.code]]=0;if(UP[e.code])jumpHeld=false});
const letGo=()=>{keys.l=keys.r=touch.l=touch.r=0;jumpHeld=false;padShow()};
addEventListener('blur',letGo);
const pad=$('pad');let padId=null;
const padShow=()=>{pad.children[0].className=touch.l?'on':'';pad.children[1].className=touch.r?'on':''};
const padAt=e=>{const q=pad.getBoundingClientRect(),right=e.clientX>q.left+q.width/2;touch.l=right?0:1;touch.r=right?1:0;padShow()};
pad.addEventListener('pointerdown',e=>{e.preventDefault();wake();padId=e.pointerId;try{pad.setPointerCapture(padId)}catch(x){}padAt(e)});
pad.addEventListener('pointermove',e=>{if(e.pointerId===padId)padAt(e)});
for(const n of['pointerup','pointercancel'])pad.addEventListener(n,e=>{if(e.pointerId===padId){padId=null;touch.l=touch.r=0;padShow()}});
for(const el of[$('jump'),cv]){el.addEventListener('pointerdown',e=>{e.preventDefault();wake();if(mode==='play')press()});for(const n of['pointerup','pointercancel'])el.addEventListener(n,()=>jumpHeld=false)}
document.addEventListener('contextmenu',e=>e.preventDefault());
function press(){const m=G.m;if(G.win)return;jumpHeld=true;
 if(m.on||m.coy>0)leap();
 else if(m.vy>-330&&m.lines>0)drawLine();
 else m.buf=.14}
function leap(){const m=G.m;m.vy=-JUMP;m.on=false;m.coy=m.buf=0;m.sq=-.16;m.cut=true;scratch(900,.14,.3);note(330,0,.1,.05);note(495,.05,.1,.05)}
// in the air he flips over and draws himself something to stand on
function drawLine(){const m=G.m;m.lines--;G.lines.push({x:m.x+m.face*8,y:m.y+4,w:96,t:0,life:3.4});m.y+=4;m.vy=0;m.on=true;m.air=0;m.spin=1;m.cut=false;G.drew=1;scratch(1500,.26,.75);scratch(2300,.2,.4);puff(m.x,m.y,5);hud()}

/* ---------- one step of the world ---------- */
function step(dt){const o=G,m=o.m;o.t+=dt;
 for(const b of o.bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=420*dt;b.l-=dt}o.bits=o.bits.filter(b=>b.l>0);o.shake=Math.max(0,o.shake-dt*3);
 for(const l of o.lines)l.t+=dt;o.lines=o.lines.filter(l=>l.t<l.life);
 for(const b of o.balls||[])if(b.move){const p=b.x;b.x=b.cx+Math.sin(o.t*1.1+b.ph)*b.move;b.dx=b.x-p}
 m.sq*=Math.exp(-dt*9);m.spin=Math.max(0,m.spin-dt*3.6);m.inv=Math.max(0,m.inv-dt);m.coy-=dt;m.buf-=dt;
 foes(dt);if(o.win){winStep(dt);return}if(mode!=='play')return;
 const d=(keys.r||touch.r?1:0)-(keys.l||touch.l?1:0);m.vx+=(d*RUN-m.vx)*(1-Math.exp(-dt*(m.on?14:8)));if(d)m.face=d;
 const px=m.x,py=m.y;m.x+=m.vx*dt;
 if(m.ride)m.x+=m.ride.dx||0;
 if(m.cut&&!jumpHeld&&m.vy<-230){m.vy=-230;m.cut=false}
 m.vy=Math.min(m.vy+GRAV*dt,820);m.y+=m.vy*dt;
 // sides of the paper piles
 for(const s of o.solids){const w=s.w/2+11;if(Math.abs(m.x-s.x)<w&&m.y>s.top+10&&m.y<40){m.x=px<=s.x?s.x-w:s.x+w;m.vx=0;if(!o.hintP&&o.i===0&&s.n>1){o.hintP=1;hint('Jump, then tap again to draw a line',4.5)}}}
 if(o.part==='bin')m.x=clamp(m.x,-158,158);else m.x=Math.max(m.x,-40);
 // feet: whatever top was crossed on the way down
 const was=m.on;m.on=false;m.ride=null;
 if(m.vy>=0){let best=null;const land=(y,a,b,k)=>{if(m.x>a-9&&m.x<b+9&&py<=y+7&&m.y>=y&&(!best||y<best.y))best={y,k}};
  if(!m.gone)for(const q of o.desks)land(0,q[0],q[1],'desk');
  for(const s of o.solids)land(s.top,s.x-s.w/2,s.x+s.w/2,'pile');for(const l of o.lines)land(l.y,l.x-l.w/2,l.x+l.w/2,'line');for(const b of o.balls||[])land(b.y,b.x-b.w/2+6,b.x+b.w/2-6,b);
  if(best){const v=m.vy;m.y=best.y;m.vy=0;m.on=true;m.coy=.09;if(best.k.move)m.ride=best.k;if(best.k.cx!=null&&!(o.rest&&o.rest.y<best.k.y))o.rest=best.k;if(!was&&v>260){m.sq=.2;scratch(320,.08,.3)}
   if(best.k!=='line'&&m.lines<LINES){m.lines=LINES;hud()}
   if(best.k==='desk'&&o.part==='desk'&&!m.gone){const q=o.desks.find(q=>m.x>q[0]+30&&m.x<q[1]-30);if(q&&!o.foes.some(f=>Math.abs(f.x-m.x)<130||f.t==='mouse'&&f.st&&Math.abs(f.x-m.x)<220))m.safe=m.x}
   if(m.buf>0&&jumpHeld)leap()}}
 if(m.on){const a=m.step;m.step+=Math.abs(m.vx)*dt/30;if(Math.floor(a)!==Math.floor(m.step)&&Math.abs(m.vx)>40)scratch(1500+Math.random()*700,.045,.1)}
 m.rot+=((m.on?m.vx/RUN*.1:m.vx/RUN*.16)-m.rot)*(1-Math.exp(-dt*10));
 // shavings and sharpeners
 const mid=m.y-44;for(const b of o.curls)if(!b.got&&Math.abs(b.x-m.x)<26&&Math.abs(b.y-mid)<56){b.got=1;S.curls++;o.n=(o.n||0)+1;(o.top||o).got=((o.top||o).got||0)+1;note(620+(S.curls%5)*70,0,.12,.07);scratch(2400,.05,.15);puff(b.x,b.y,3);hud()}
 for(const b of o.pick)if(!b.got&&Math.abs(b.x-m.x)<30&&Math.abs(b.y-mid)<62){b.got=1;m.hp=Math.min(LIVES,m.hp+1);tune(523,659,784);scratch(1800,.5,.4);puff(b.x,b.y,12);hint('Sharpened!',1.6);hud()}
 if(o.i===0&&o.part==='desk'){if(!o.h1&&o.foes[0]&&m.x>o.foes[0].cx-260){o.h1=1;hint(matchMedia('(pointer:coarse)').matches?'Tap Jump. Hold it to go higher':'Space to jump. Hold it to go higher',3)}
  if(!o.h2&&o.wide&&m.x>o.wide-210&&m.x<o.wide){o.h2=1;hint('Too wide! Jump, then tap again to draw a line',4.5)}}
 if(o.part==='bin'){if(m.y<-o.H){swap(()=>{const g=o.top;G=g;g.part='lamp';popOut();hint('To the lamp!',2.4)})}return}
 if(o.part==='desk'){
  if(!o.h3&&m.x>o.end-240){o.h3=1;if(!o.i)hint('Now jump in the bin',3)}
  if(m.vy>0&&Math.abs(m.x-o.bin.x)<84&&m.y>62&&m.y<140){m.gone=true;m.vx=0;puff(m.x,60,14);scratch(300,.4,.7);swap(()=>{G=o.inside=dive(o);m.gone=false;m.inv=1;if(!o.i)hint('Climb out!',2.4)});return}}
 else{const L=o.lamp.x;if(m.vy>=0&&py<=38&&m.y>=31&&m.x>L-122&&m.x<L+118){m.y=31;o.win=.001;o.from=m.x;m.vx=m.vy=0;m.on=true;letGo();$('jump').hidden=pad.hidden=true;hint();tune(392,494,587,784);return}}
 if(m.y>W0-4){if(o.part==='lamp'){scratch(300,.2,.5);swap(()=>{popOut();hint('Draw a line on the way over',2.6)})}else hurt(0,true)}
}
function popOut(){const m=G.m;Object.assign(m,{x:G.bin.x,y:60,vx:0,vy:-740,on:false,lines:LINES,cut:false,gone:false,inv:.5,ride:null,rot:0});G.lines=[];G.cam.x=G.bin.x+90;G.cam.y=0;puff(m.x,50,16);scratch(700,.3,.5);hud()}

const hit=(x,y,w,h)=>{const m=G.m;return Math.abs(m.x-x)<w+10&&m.y>y-h&&m.y-88<y};
function foes(dt){const o=G,m=o.m,safe=m.inv>0||m.gone||o.win||mode!=='play';
 for(const f of o.foes){if(Math.abs(f.x-m.x)>900)continue;
  if(f.t==='eraser'){const w=f.v/f.span,p=f.x;f.x=f.cx+Math.sin(o.t*w+f.ph)*f.span;f.d=f.x-p;const was=f.y;f.y=f.hop?-Math.abs(Math.sin(o.t*2.5+f.ph))*74:0;f.sq=f.hop&&f.y>-9?.16:0;
   if(f.hop&&was<-8&&f.y>=-8&&Math.abs(f.x-m.x)<340){scratch(260,.07,.22);note(130,0,.08,.04)}
   if(Math.random()<dt*3&&!f.hop&&Math.abs(f.x-m.x)<420)o.bits.push({x:f.x-Math.sign(f.d)*18,y:-3,vx:-Math.sign(f.d)*30,vy:-60,l:.4,a:Math.random()*3});
   for(const l of o.lines)if(Math.abs(l.x-f.x)<l.w/2+16&&l.y>f.y-58&&l.y<f.y&&l.t<l.life-.2){l.t=l.life-.2;scratch(500,.2,.3)}
   if(!safe&&hit(f.x,f.y,15,52)){hurt(m.x-f.x);if(mode!=='play')return}}
  else{const dx=m.x-f.x;f.tm-=dt;
   if(f.st===0&&Math.abs(dx)<250&&m.y>-190&&m.x>f.lo-60&&m.x<f.hi+60&&f.tm<=0){f.st=1;f.tm=.55;note(880,0,.05,.05);note(880,.1,.05,.05)}
   else if(f.st===1){if(Math.abs(dx)>8)f.face=Math.sign(dx);if(f.tm<=0){f.st=2;f.dir=f.face;f.tm=1.15;scratch(600,.6,.3)}}
   else if(f.st===2){f.v+=(f.dir*(262+o.i*10)-f.v)*(1-Math.exp(-dt*7));if(f.tm<=0||f.x<=f.lo&&f.dir<0||f.x>=f.hi&&f.dir>0){f.st=3;f.v=0;f.tm=.7}}
   else if(f.st===3&&f.tm<=0){const h=f.home-f.x;if(Math.abs(h)<4){f.st=0;f.v=0;f.tm=.5}else{f.face=Math.sign(h);f.v=f.face*70}}
   else if(f.st===4){f.v=0;if(f.tm<=0){f.st=3;f.tm=0}}
   if(f.st===3&&f.tm>0)f.v=0;f.x=clamp(f.x+f.v*dt,f.lo,f.hi);f.sq=(f.sq||0)*Math.exp(-dt*6);
   if(!m.gone&&!o.win&&mode==='play'&&Math.abs(dx)<48&&m.vy>60&&m.y>-46&&m.y<-12){m.vy=-715;m.y=-46;m.on=false;m.cut=false;m.lines=LINES;m.sq=-.2;f.st=4;f.tm=1.6;f.sq=.4;note(1400,0,.03,.12);note(900,.05,.03,.12);scratch(2600,.05,.6);puff(f.x,-40,8);hud()}
   else if(!safe&&f.st!==4&&m.vy<=60&&hit(f.x,0,33,30)){hurt(dx);if(mode!=='play')return}}}
 for(const w of o.winds)if(m.x>w.a&&m.x<w.b){w.t-=dt;if(w.t<=0){w.t=1.75-o.i*.08;const hi=Math.random()<.45;o.sheets.push({x:m.x+W/Z*.75+60,y:hi?-118:-38,vx:-190-o.i*6,ph:Math.random()*6,t:0})}}
 if(o.part==='bin'&&o.i>1){o.drop-=dt;if(o.drop<=0){o.drop=4.6-o.i*.25;o.sheets.push({x:clamp(m.x+(Math.random()-.5)*120,-120,120),y:m.y-560,vy:115,vx:0,ph:Math.random()*6,t:0,cx:0})}}
 for(const s of o.sheets){s.t+=dt;if(s.vy){s.y+=s.vy*dt;s.x+=Math.cos(s.t*2.6+s.ph)*70*dt}else{s.x+=s.vx*dt;s.y+=Math.cos(s.t*3+s.ph)*34*dt}
  if(!safe&&!s.hit&&hit(s.x,s.y+16,16,30)){s.hit=1;hurt(-1);if(mode!=='play')return}}
 o.sheets=o.sheets.filter(s=>s.t<8&&s.x>m.x-900)}
function puff(x,y,n){for(let i=0;i<n;i++){const a=Math.random()*7,v=50+Math.random()*100;G.bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,l:.35+Math.random()*.4,a:Math.random()*3})}}
function hurt(dx,fell){const m=G.m;m.hp--;m.inv=1.6;G.shake=1;puff(m.x,m.y-40,14);scratch(420,.24,.7);note(150,0,.2,.12);try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}hud();
 if(m.hp<=0){S.sharp++;save();card('<h2>Worn down to a stub</h2><p>Nothing a sharpener can’t fix. The lamp will wait.</p><div><button class="go">Sharpen up</button></div>',()=>{m.hp=LIVES;back();resume();hud()});return}
 if(fell)swap(back);else{const k=G.part==='bin'?.35:1;m.vx=(dx<0?-1:1)*300*k;m.vy=-300*k;m.on=false;m.cut=false}}
function back(){const m=G.m;G.sheets=[];G.lines=[];Object.assign(m,{vx:0,vy:0,on:true,inv:2,rot:0,lines:LINES,gone:false,ride:null});if(G.part==='desk'){m.x=m.safe;m.y=0}else if(G.part==='bin'){const b=G.rest;m.x=b?b.x:0;m.y=b?b.y:0;G.drop=4}G.cam.x=m.x;hud()}
function winStep(dt){const o=G,m=o.m,a=o.win;o.win+=dt;const tx=o.lamp.x-4,t=o.win;
 if(t<.8){const u=t/.8;m.x=o.from+(tx-o.from)*u;m.step+=dt*6;m.face=tx>=o.from?1:-1;m.rot=0}else{m.x=tx;m.face=1}m.y=31+clamp((t-.2)/.6,0,1)*29
 if(a<1.1&&t>=1.1){o.lit=.001;note(1200,0,.03,.12);tune(523,659,784,1046)}if(o.lit)o.lit=Math.min(1,o.lit+dt*1.8);
 if(a<2&&t>=2){scratch(900,.16,.35);scratch(1500,.6,.7);scratch(2200,.55,.35)}
 if(t>2&&t<2.75){const v=(t-2)/.75;m.y=60-Math.sin(v*PI)*92;m.on=false;m.spin=1-v}
 if(a<2.75&&t>=2.75){puff(m.x,30,12);scratch(300,.14,.45);note(196,0,.2,.06)}
 if(t>6){mode='card';done()}}

/* ---------- words ---------- */
let after=null;
function card(html,next){mode='card';letGo();after=next;$('card').innerHTML=html;$('veil').hidden=false;$('jump').hidden=pad.hidden=true;hint();$('card').querySelector('button').focus({preventScroll:true})}
function resume(){$('veil').hidden=true;$('jump').hidden=pad.hidden=false;mode='play'}
$('card').addEventListener('click',e=>{if(!e.target.closest('button')||!after)return;wake();scratch(1200,.08,.3);const n=after;after=null;n()});
function done(){const o=G,all=o.curls.length+(o.inside?o.inside.curls.length:0),last=o.i===DAYS.length-1;
 const line=`<h2>${o.C.name}</h2><p>${o.C.diary}</p><p class="s">${o.got||0} of ${all} shavings collected.</p>`;
 if(last)card(line+`<p class="s">That’s the week: ${S.curls} shavings, sharpened ${S.sharp} ${S.sharp===1?'time':'times'}. Goodnight, Pencil.</p><div><button class="go">Close the diary</button></div>`,()=>{S=fresh();save();home()});
 else{S.day++;save();card(line+`<div><button class="go">On to ${DAYS[S.day].name}</button></div>`,begin)}}
let hintT=0;function hint(t,s=0){const e=$('hint').firstElementChild;e.hidden=!t;e.textContent=t||'';hintT=s}
function hud(){const m=G.m;$('lives').innerHTML=Array.from({length:LIVES},(_,i)=>`<i class="${i<m.hp?'':'no'}"></i>`).join('');$('lives').setAttribute('aria-label',`${m.hp} of ${LIVES} lives`);$('ln').innerHTML=Array.from({length:LINES},(_,i)=>`<i class="${i<m.lines?'':'no'}"></i>`).join('');$('cn').textContent=S.curls}
function begin(){iris=null;G=build(S.day);$('title').hidden=true;$('hud').hidden=false;resume();hud();size();hint(S.day?`${DAYS[S.day].name}: ${DAYS[S.day].about}`:matchMedia('(pointer:coarse)').matches?'Hold the arrows to walk':'Arrow keys to walk',S.day?2.8:3.2);save()}
function home(){mode='title';G=null;iris=null;$('veil').hidden=true;$('hud').hidden=$('jump').hidden=pad.hidden=true;hint();$('title').hidden=false;$('fresh').hidden=!S.day;$('play').textContent=S.day?`Carry on with ${DAYS[S.day].name}`:'Start walking'}
$('play').onclick=()=>{wake();begin()};$('fresh').onclick=()=>{wake();S=fresh();begin()};
const showMute=()=>{$('wav').setAttribute('d',mute?'M20 11l7 8M27 11l-7 8':'M20 10q4 5 0 10M24 7q6 8 0 16');$('snd').setAttribute('aria-label',mute?'Turn sound on':'Turn sound off')};
$('snd').onclick=()=>{wake();mute=!mute;showMute();try{localStorage.setItem('pencils-journey-mute',mute?'1':'0')}catch(e){}};

/* ---------- drawing ---------- */
let W=1,H=1,D=1,Z=1,ZB=1,frameDt=.016,hatch;
function size(){D=Math.min(devicePixelRatio||1,2.5);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;Z=ZB=clamp(Math.min(W/400,H/620),.55,1.8)}
addEventListener('resize',size);
const boil=o=>calm?0:(Math.floor(clock*6)+(o||0))%3;
function spr(n,x,y,h,o={}){const im=ART[n],w=im.width/3,s=h/im.height;c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);c.scale((o.flip?-1:1)*(o.sx||1),o.sy||1);if(o.a!=null)c.globalAlpha=o.a;c.drawImage(im,boil(o.o)*w,0,w,im.height,-w*s/2,-h*(o.piv??.98),w*s,h);c.restore()}
// a real graphite stroke from the drawings, laid between two points
function rule(g,tex,x0,y0,x1,y1,th,a=1){const im=ART[tex],L=hyp(x1-x0,y1-y0),k=im.height/th,run=(im.width-8)/k;g.save();g.globalAlpha*=a;g.translate(x0,y0);g.rotate(Math.atan2(y1-y0,x1-x0));for(let p=0,i=0;p<L;p+=run,i++){const w=Math.min(run,L-p);g.save();if(i%2){g.translate(p+w,0);g.scale(-1,1);g.drawImage(im,4+(run-w)*k,0,w*k,im.height,-.4,-th/2,w+.8,th)}else g.drawImage(im,4,0,w*k,im.height,p-.4,-th/2,w+.8,th);g.restore()}g.restore()}
function box(g,x,y,w,h,th,fill){if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h)}rule(g,'line1',x-3,y,x+w+4,y+1,th);rule(g,'line2',x,y+h,x+w,y+h-1,th);rule(g,'line2',x,y-2,x+1,y+h+3,th);rule(g,'line1',x+w,y-3,x+w-1,y+h+2,th)}
const label=(n,x,y,h)=>{const im=ART[n];c.drawImage(im,x-im.width*h/im.height/2,y,im.width*h/im.height,h)};
function shade(x,y,rx,ry,a){c.save();c.globalAlpha=a;c.fillStyle=INK;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.restore()}

// Pencil himself: body, arms and legs cut from the one drawing and jointed. Losing a life wears him shorter.
const HIP=[[86,390],[140,395]],SHO=[[54,196],[165,186]],FEET=451,MID=112;
function pencil(x,y,h,q={}){const s=h/460,b=boil(),fw=ART.p_body.width/3,fh=ART.p_body.height,cut=(LIVES-(q.hp??LIVES))*30,c1=cut*.44,c2=cut*.56,w=q.step||0,air=q.air||0,go=q.go||0;
 c.save();c.translate(x,y);if(q.rot||q.spin){const p=-h*.45;c.translate(0,p);c.rotate((q.rot||0)+(q.spin||0)*2*PI*(q.face||1));c.translate(0,-p)}c.scale((q.face<0?-1:1)*s*(1+(q.sq||0)),s*(1-(q.sq||0)));c.translate(-MID,-FEET);
 const part=(n,p,a,dy=0)=>{c.save();c.translate(p[0],p[1]+dy);c.rotate(a);c.drawImage(ART[n],b*fw,0,fw,fh,-p[0],-p[1],fw,fh);c.restore()};
 const sw=Math.sin(w*PI)*go;part('p_legL',HIP[0],air?.55:sw*.75,air?-6:-Math.max(0,Math.cos(w*PI))*12*go);part('p_legR',HIP[1],air?-.45:-sw*.75,air?-2:-Math.max(0,-Math.cos(w*PI))*12*go);
 const wave=q.wave?Math.sin(clock*7)*.3:0;part('p_armR',SHO[1],air?-1.5:sw*.6-(q.wave?2.1:0)+wave,c2);
 const im=ART.p_body,sl=(y0,y1,dy)=>c.drawImage(im,b*fw,y0,fw,y1-y0,0,y0+dy,fw,y1-y0+.6);const bob=-Math.abs(sw)*5;c.translate(0,bob);
 if(cut){sl(0,125,c1+c2);sl(125+c1,262,c2);sl(262+c2,fh,0)}else c.drawImage(im,b*fw,0,fw,fh,0,0,fw,fh);
 part('p_armL',SHO[0],air?1.5:-sw*.6,c2);c.restore()}

let DECO={};
function sheet(w,h,f,q=2){const k=document.createElement('canvas');k.width=w*q;k.height=h*q;const g=k.getContext('2d');g.scale(q,q);f(g);k.w=w;k.h=h;return k}
function makeBits(){
 const doodle=(w,h,f)=>sheet(w,h,g=>{g.translate(8,8);f(g)},1.6);
 DECO.shelf=doodle(280,130,g=>{let x=14;[[20,74],[15,86],[24,66],[17,80],[13,70],[26,84]].forEach(([w,h],i)=>{box(g,x,96-h,w,h,7,i%2?CREAM:'#bfb2a3');if(i%3===0){g.globalAlpha=.7;rule(g,'line2',x+w/2,96-h+10,x+w/2,86,8);g.globalAlpha=1}x+=w+2});g.save();g.translate(x+4,96);g.rotate(.3);box(g,0,-70,16,68,7,CREAM);g.restore();box(g,0,97,262,13,9,CREAM)});
 DECO.frame=doodle(150,176,g=>{box(g,0,0,132,156,12,CREAM);box(g,17,17,98,122,6,'#ddd2c3');rule(g,'line3',22,120,64,60,10);rule(g,'line3',64,60,110,122,10);rule(g,'line2',80,86,94,64,7);rule(g,'line2',94,64,112,92,7)});
 DECO.clock=doodle(110,110,g=>{g.fillStyle=CREAM;g.beginPath();g.arc(46,46,42,0,7);g.fill();for(let i=0;i<22;i++){const a=i/22*2*PI,b=(i+1.3)/22*2*PI;rule(g,'line2',46+Math.cos(a)*42,46+Math.sin(a)*42,46+Math.cos(b)*42,46+Math.sin(b)*42,9)}for(let i=0;i<12;i++){const a=i/12*2*PI;rule(g,'line2',46+Math.cos(a)*31,46+Math.sin(a)*31,46+Math.cos(a)*36,46+Math.sin(a)*36,4)}});
}
const deco=(n,x,y)=>c.drawImage(DECO[n],x,y,DECO[n].w,DECO[n].h);
// the wall drifts by at half speed, with the evening outside the window
function wall(L,T,vw,vh,camx,u,day){
 c.fillStyle='#cbbdac';c.fillRect(L,T,vw,vh);
 const off=camx*.5,f=Math.floor((L-off)/780),t=Math.ceil((L+vw-off)/780);
 for(let k=f-1;k<=t;k++){const x=off+k*780;
  c.save();c.translate(x+178,-222);c.scale(.8,.8);c.translate(-x-190,246);c.fillStyle='#ddd2c3';c.fillRect(x+92,-512,206,212);c.save();c.beginPath();c.rect(x+92,-512,206,212);c.clip();const sx=x+122+u*150,sy=-448+u*u*130;
  if(u<.86){shade(sx,sy,24,24,.12);c.strokeStyle=INK;c.lineWidth=3.4;c.beginPath();c.arc(sx,sy,18,0,7);c.stroke();for(let i=0;i<9;i++){const a=i/9*2*PI+boil()*.06;c.beginPath();c.moveTo(sx+Math.cos(a)*25,sy+Math.sin(a)*25);c.lineTo(sx+Math.cos(a)*34,sy+Math.sin(a)*34);c.stroke()}}
  else{c.fillStyle=CREAM;c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.arc(x+242,-446,20,.6,4.6);c.quadraticCurveTo(x+233,-439,x+258,-434);c.fill();c.stroke()}c.restore();spr('window',x+190,-246,290);c.restore();if(!day&&k===2)label('t_window',x+178,-214,32);
  deco('shelf',x+372,-385);if((k&1)===0)deco('frame',x+640,-490);
  else{deco('clock',x+650,-450);const ox=x+704,oy=-396,a=u*2*PI*3-1.6,b=-2.9+u*3.6;rule(c,'line2',ox,oy,ox+Math.cos(a)*28,oy+Math.sin(a)*28,6);rule(c,'line2',ox,oy,ox+Math.cos(b)*18,oy+Math.sin(b)*18,8)}}
 // floor
 c.fillStyle='#b5a797';c.fillRect(L,W0-26,vw,T+vh-W0+26);rule(c,'line1',Math.floor(L/900)*900,W0-26,L+vw+20,W0-26,15);for(let j=0,y=W0+6;j<8;j++,y+=24+j*9){rule(c,'line1',Math.floor(L/900)*900,y,L+vw+20,y,9,.5);const g=310+j*50;for(let x=Math.floor(L/g)*g+j*77%g;x<L+vw;x+=g)rule(c,'line2',x,y,x-18,y+24+j*9,7,.5)}
}
function desk(a,b,L,Rr){if(b<L-30||a>Rr+30)return;const top=-15,lip=20,fr=48;
 // front: drawers either end, shadow under the middle
 const pw=136,span=b-a,n=Math.max(2,Math.round(span/620)+1),ped=[];for(let i=0;i<n;i++)ped.push(a+12+(span-24-pw)*i/(n-1));
 for(let i=0;i<n-1;i++){const x0=ped[i]+pw-2,x1=ped[i+1]+2,tw=138;c.save();c.beginPath();c.rect(x0,fr,x1-x0,W0-fr-34);c.clip();for(let x=x0,k=0;x<x1;x+=tw,k++){if(x+tw<L||x>Rr)continue;c.save();c.translate(k%2?x+tw:x,fr);c.scale(k%2?-1:1,1);c.drawImage(ART.d_dark,-.5,0,tw+1,W0-fr);c.restore()}c.fillStyle=INK;c.globalAlpha=.6;c.fillRect(x0,fr,x1-x0,W0-fr);c.restore();rule(c,'line2',x0,W0-34,x1,W0-34,12)}
 for(const x of ped)if(x+pw>L&&x<Rr)c.drawImage(ART.d_drawers,x,fr-6,pw,W0-fr+8);
 // the wooden top
 c.fillStyle='#e6d9c6';c.beginPath();c.moveTo(a+12,top);c.lineTo(b-4,top);c.lineTo(b+8,lip+2);c.lineTo(a-6,lip+2);c.fill();
 const l=Math.max(a,L-40),e=Math.min(b,Rr+40),base=a+Math.floor((l-a)/260)*260;
 for(let x=base;x<e;x+=260){const w=Math.min(260,b-x-6);if(w<30)continue;const s=(x-a)/260%3|0;rule(c,'line1',x+14,-6+s*2,x+w*.8,-7+s*2,5,.42);rule(c,'line3',x+w*.3,4+s,x+w*.95,5+s,5,.38);rule(c,'line1',x+w*.05,13-s,x+w*.6,12-s,5,.42);if(w>200){c.save();c.globalAlpha=.4;c.strokeStyle=INK;c.lineWidth=1.3;c.beginPath();c.ellipse(x+170,2+s*3,13,4,0,0,7);c.ellipse(x+170,2+s*3,6,1.8,0,0,7);c.stroke();c.restore()}}
 for(let x=a-6,k=0;x<b+8;x+=300,k++){const w=Math.min(300,b+8-x);if(x+300<L||x>Rr)continue;c.save();c.translate(k%2?x+w:x,lip);c.scale(k%2?-1:1,1);c.drawImage(ART.d_lip,40,0,1000*w/300,110,-.5,0,w+1,30);c.restore()}
 rule(c,'line1',a+10,top,b-2,top,12);rule(c,'line2',a-6,lip,b+8,lip,11,.8);rule(c,'line2',a+11,top,a-6,lip,10);rule(c,'line2',b-4,top,b+8,lip,10);rule(c,'line2',a-6,lip,a-6,50,10);rule(c,'line2',b+8,lip,b+8,50,10)}
function binInside(o,L,T,vw,vh){const top=-o.H;
 c.fillStyle='#4d4a4d';c.fillRect(L,T,vw,vh);
 // light falls in from the open top
 const g=c.createLinearGradient(0,top-60,0,60);g.addColorStop(0,'#d8cbb9');g.addColorStop(.35,'#a89d91');g.addColorStop(1,'#77706b');c.fillStyle=g;c.fillRect(-190,top-40,380,40-top+T+vh);
 c.fillStyle=hatch;c.globalAlpha=.6;c.fillRect(-190,top-40,380,40-top+T+vh);c.globalAlpha=1;
 for(let y=-110;y>top+60;y-=300)for(const x of[-105,0,105]){c.save();c.globalAlpha=.16;c.fillStyle=INK;c.beginPath();c.roundRect(x-24,y-150,48,170,22);c.fill();c.restore()}
 c.fillStyle='#cbbdac';c.fillRect(L,T,vw,Math.max(0,top-8-T));
 c.fillStyle='#e9decd';c.beginPath();c.ellipse(0,top-8,196,30,0,0,7);c.fill();for(let i=0;i<40;i++){const a=i/40*2*PI,b=(i+1.2)/40*2*PI;rule(c,'line2',Math.cos(a)*196,top-8+Math.sin(a)*30,Math.cos(b)*196,top-8+Math.sin(b)*30,12)}
 for(const s of[-1,1]){rule(c,'line2',s*188,top,s*182,40,24);rule(c,'line1',s*194,top,s*190,40,20)}
}
function ball(b,h){c.save();c.translate(b.x,b.y+h*.47);c.rotate(b.rot+(b.move?(b.x-b.cx)/30:0));spr('ball'+b.k,0,0,h,{piv:.5});c.restore()}
let glowC;
function draw(){
 const zu=o_=>{const u=clamp((o_.win-1.4)/1.6,0,1);return u*u*(3-2*u)};Z=ZB*(1+.36*(G.win?zu(G):0));const o=G,m=o.m,k=o.cam,vw=W/Z,vh=H/Z,s=Z*D,inBin=o.part==='bin',e=1-Math.exp(-frameDt*7);
 let tx,ty;if(inBin){tx=0;ty=Math.min(m.y-10,vh*.18-vh*.34)}else{tx=o.part==='lamp'?(o.win?o.lamp.x:clamp(m.x+70,o.bin.x+40,o.lamp.x)):m.x+m.face*vw*.1+vw*.06;if(o.part==='desk')tx=Math.min(tx,o.bin.x-vw*.5+Math.max(150,vw*.3));tx=Math.max(tx,-150+vw/2);ty=Math.min(0,m.y+190)*.75}
 k.x+=(tx-k.x)*e;k.y+=(ty-k.y)*e;const sh=calm?0:o.shake*5,L=k.x-vw/2+Math.sin(clock*71)*sh,T=k.y-vh*(inBin?.56:.6)+Math.cos(clock*83)*sh,Rr=L+vw,B=T+vh;
 const main=o.top||o,u=inBin?.9:clamp(m.x/o.lamp.x,0,1);
 c.setTransform(s,0,0,s,-L*s,-T*s);const see=(x,p=130)=>x>L-p&&x<Rr+p;
 if(inBin)binInside(o,L,T,vw,vh);else{wall(L,T,vw,vh,k.x,u,o.i);
  if(o.lit){glow(o,1)}
  for(const[n,x,y,h]of o.labels)if(see(x,300))label(n,x,y,h);
  for(const[a,b]of o.desks)desk(a,b,L,Rr);
  if(see(o.bin.x,200)){shade(o.bin.x,W0-3,86,13,.3);spr('bin',o.bin.x,W0+3,238);[[-128,30,2],[-104,2,3],[122,16,1]].forEach(([x,y,n])=>ball({x:o.bin.x+x,y:W0-46+y*.4,k:n,rot:n},50))}
  if(see(o.lamp.x,200)){shade(o.lamp.x,W0,118,15,.3);spr('lamp',o.lamp.x,W0+8,446,{piv:.99});if(o.lit)shadeLight(o.lamp.x,W0+8,1,o.lit)}}
 if(inBin){for(const b of o.balls)ball(b,b.w)}
 for(const p of o.solids)if(see(p.x)){shade(p.x,2,p.w*.6,7,.25);for(let i=0;i<p.n;i++)spr('papers',p.x+p.j[i],4-i*46,80,{flip:i%2===1,o:i})}
 for(const l of o.lines){const g=clamp(l.t/.13,0,1),left=l.life-l.t,a=left<.9?(calm?.5:.35+.4*Math.abs(Math.sin(l.t*14))):1;rule(c,'line2',l.x-l.w/2,l.y+3,l.x-l.w/2+l.w*g,l.y+2,20,a);rule(c,'line3',l.x-l.w/2+5,l.y+5,l.x-l.w/2+5+(l.w-8)*g,l.y+3,14,a)}
 for(const q of o.curls)if(!q.got&&see(q.x))spr('shave'+(q.o+1),q.x,q.y+Math.sin(clock*3+q.x)*2,24,{piv:.5,o:q.o,rot:Math.sin(clock*2+q.x)*.12});
 for(const q of o.pick)if(!q.got&&see(q.x)){c.save();c.translate(q.x,q.y+Math.sin(clock*3)*4);c.rotate(Math.sin(clock*2)*.14);spr('sharpener',0,0,38,{piv:.5});c.restore()}
 for(const f of o.foes)if(see(f.x)){shade(f.x,3,(f.t==='mouse'?44:23)*(1+f.y/220),6,.28);
  if(f.t==='eraser')spr('eraser',f.x,f.y+4,72,{rot:f.hop?Math.sin(o.t*2.5+f.ph)*.12:clamp(f.d*4,-.12,.12)+Math.sin(o.t*11)*.03,sx:1+(f.sq||0),sy:1-(f.sq||0)});
  else{const j=f.st===1&&!calm?Math.sin(clock*70)*2:0;spr('mouse',f.x+j,6,54,{flip:f.face>0,sy:1-(f.sq||0),sx:1+(f.sq||0)*.4});if(f.st===1){c.save();c.strokeStyle=INK;c.lineWidth=4;c.lineCap='round';for(const a of[-.45,0,.45]){c.beginPath();c.moveTo(f.x+Math.sin(a)*46,-20-Math.cos(a)*42);c.lineTo(f.x+Math.sin(a)*60,-20-Math.cos(a)*58);c.stroke()}c.restore()}}}
 // the hero, tucked behind the front of the bin when he drops in
 const pop=o.part==='lamp'&&m.vy<0&&m.y>-70||m.gone;
 const abed=o.win>=2.75;if(o.win>2)bed(o,m);if(!abed&&!(m.inv>0&&!calm&&!o.win&&!pop&&Math.floor(m.inv*11)%2))pencil(m.x,m.y,104,{face:m.face,step:m.step,go:o.win?(o.win<.8?1:0):m.on?clamp(Math.abs(m.vx)/120,0,1):0,air:!m.on,rot:m.rot,spin:m.spin?1-m.spin:0,sq:m.sq,hp:m.hp});
 if(pop)spr('bin_front',o.bin.x,W0+3,238);
 for(const q of o.sheets)spr('sheet',q.x,q.y,62,{piv:.5,rot:Math.sin(q.t*4+q.ph)*.5,sx:.8+.2*Math.cos(q.t*5+q.ph)});
 if(inBin)for(const b of o.heap)ball(b,b.w);
 for(const q of o.bits){c.save();c.translate(q.x,q.y);c.rotate(q.a);c.globalAlpha=clamp(q.l*4,0,1);c.drawImage(ART.line2,60+q.a*90,8,30,44,-5,-7,10,14);c.restore()}
 if(o.win>3.1)[0,1,2].forEach(i=>{const t=(o.win-3.1)*.7-i*.35;if(t<0)return;c.save();c.globalAlpha=clamp(1.6-t,0,1);c.fillStyle=INK;c.font=`700 ${22+i*7}px Gaegu`;c.fillText('z',o.lamp.x+88+i*12,-34-t*34-i*8);c.restore()});
 // dusk gathers as he goes; the lamp pushes it back
 if(!inBin){const a=clamp((u-.3)*.5,0,.32);if(a>.01){if(o.lit){const g=c.createRadialGradient(o.lamp.x-20,-90,40,o.lamp.x-20,-90,120+430*o.lit);g.addColorStop(0,`rgba(38,36,58,0)`);g.addColorStop(.45,`rgba(38,36,58,${a*.15})`);g.addColorStop(1,`rgba(38,36,58,${a})`);c.fillStyle=g}else c.fillStyle=`rgba(38,36,58,${a})`;c.fillRect(L-9,T-9,vw+18,vh+18)}if(o.lit)glow(o,.4);if(o.win>3.6){c.save();c.globalAlpha=clamp((o.win-3.6)*1.5,0,1);label('t_sleep',o.lamp.x-106,-58,56);c.restore()}}
 $('map').querySelector('i').style.left=clamp(inBin?.9+.05*clamp(-m.y/o.H,0,1):m.x/o.lamp.x*(o.part==='desk'?.97:1),0,1)*94+'%';
 const j=$('jump'),dr=!m.on&&m.coy<=0&&mode==='play';j.className='ctl'+(dr?m.lines?' draw':' none':'');const w=dr&&m.lines?'Draw':'Jump';if(j.textContent!==w)j.textContent=w;
 if(iris)drawIris(L,T)}
function shadeLight(x,y,k,a){c.save();c.translate(x,y);c.scale(k,k);c.globalAlpha=.62*a;c.globalCompositeOperation='multiply';c.fillStyle='#ffd257';c.beginPath();c.moveTo(-50,-410);c.quadraticCurveTo(0,-428,58,-402);c.lineTo(66,-316);c.quadraticCurveTo(-5,-268,-70,-297);c.fill();c.restore()}
// he draws himself a bed, left to right, then the covers rise and fall
function bed(o,m){const im=ART.sleep,w=im.width/3,h=118,s=h/im.height,x=o.lamp.x+4,y=74,g=clamp((o.win-2.05)/.6,0,1),b=o.win>2.75&&!calm?Math.sin((o.win-2.75)*2.3)*.022:0,sq=o.win>2.75?Math.exp(-(o.win-2.75)*7)*.13:0;
 c.save();c.translate(x,y);c.scale(1+sq,1+b-sq);c.drawImage(im,boil()*w,0,w*g,im.height,-w*s/2,-h,w*s*g,h);c.restore()}
function glow(o,a){const x=o.lamp.x-20,y=-95,R=430*(.3+.7*o.lit)*(1+(calm?0:Math.sin(clock*5)*.008));const g=c.createRadialGradient(x,y,10,x,y,R);g.addColorStop(0,`rgba(255,214,92,${.95*a*o.lit})`);g.addColorStop(.35,`rgba(255,200,84,${.55*a*o.lit})`);g.addColorStop(1,'rgba(255,196,84,0)');c.fillStyle=g;c.fillRect(x-R,y-R,R*2,R*2)}
function drawIris(L,T){const k=iris.t<.38?1-iris.t/.38:(iris.t-.38)/.42,R=hyp(W,H)*clamp(k,0,1)**1.6,m=G.m,x=(m.x-L)*Z,y=(m.y-44-T)*Z;
 c.setTransform(D,0,0,D,0,0);for(const e of[1.07,1]){c.globalAlpha=e>1?1:.55;c.fillStyle=e>1?INK:'#57545a';c.beginPath();c.rect(0,0,W,H);for(let i=0;i<=44;i++){const t=-i/44*2*PI,z=R*e*(1+Math.sin(i*3.1+boil()*2)*.04);i?c.lineTo(x+Math.cos(t)*z,y+Math.sin(t)*z):c.moveTo(x+Math.cos(t)*z,y+Math.sin(t)*z)}c.fill('evenodd')}c.globalAlpha=1}
// the cover: the drawings themselves on one sheet, the lamp already on
function cover(){
 const u=clamp(Math.min(W/400,H/780),.5,1.5),x0=W/2,y0=H*.74;c.setTransform(D*u,0,0,D*u,x0*D,y0*D);const hw=W/2/u,up=y0/u,dn=(H-y0)/u;
 c.fillStyle='#cbbdac';c.fillRect(-hw,-up,hw*2,up+dn);c.fillStyle='#b5a797';c.fillRect(-hw,-20,hw*2,dn+20);rule(c,'line1',-hw,-20,hw+10,-20,15);for(let j=0,y=14;j<7;j++,y+=26+j*9)rule(c,'line1',-hw,y,hw+10,y,9,.45);
 const lx=122,g=c.createRadialGradient(lx-14,-222,8,lx-14,-222,330);g.addColorStop(0,'rgba(255,214,92,.95)');g.addColorStop(.4,'rgba(255,204,88,.45)');g.addColorStop(1,'rgba(255,196,84,0)');c.fillStyle=g;c.fillRect(-hw,-up,hw*2,up+dn);
 shade(lx,4,84,12,.3);spr('lamp',lx,10,330);shadeLight(lx,10,330/446,1);
 shade(-40,44,190,16,.28);spr('desk',-52,62,212,{piv:1});
 spr('papers',26,-102,58);spr('eraser',-150,-74,54);spr('mouse',-20,-58,34);
 const st=Math.sin(clock*2.4);pencil(-92,-54,150,{wave:1,sq:calm?0:st*.012});
 shade(150,86,48,9,.28);spr('bin',150,90,128);ball({x:84,y:62,k:3,rot:1},32);ball({x:62,y:70,k:2,rot:2},28)}
let prev=0;
function frame(t){const dt=Math.min(.034,(t-prev)/1000||0);prev=t;clock+=dt;frameDt=dt;
 if(hintT>0&&mode==='play'){hintT-=dt;if(hintT<=0)hint()}
 if(iris){iris.t+=dt;if(iris.t>=.38&&iris.fn){const n=iris.fn;iris.fn=null;n()}if(iris.t>=.8){iris=null;if(mode==='iris')mode='play'}}
 if(mode==='play'){step(dt/2);if(mode==='play')step(dt/2)}if(G)draw();else cover();requestAnimationFrame(frame)}
Promise.all([...NAMES.map(n=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{ART[n]=i;ok()};i.onerror=no;i.src='art/'+n+'.png'})),document.fonts.load('700 20px Gaegu').catch(()=>{})]).then(()=>{
 hatch=c.createPattern(ART.hatch,'repeat');if(hatch.setTransform)hatch.setTransform(new DOMMatrix().scale(.6));
 makeBits();{const im=ART.shave2,w=im.width/3,h=58*im.height/w;$('ci').getContext('2d').drawImage(im,0,0,w,im.height,1,30-h/2,58,h)};size();showMute();home();requestAnimationFrame(frame)});
