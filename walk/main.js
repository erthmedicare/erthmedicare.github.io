// The shell of the walk: loading, the finger, the pace, and which pictures stay on the GPU.
// Pictures and camera: engine.js, path.js, keys.js. Signs, points and the closing: boards.js.
import{makeEngine}from'./engine.js';
import{makePath}from'./path.js';
import*as K from'./keys.js';
import{makeBoards}from'./boards.js';
import{UI}from'./tour.js';


const HTML=`<div id="w-stage"><canvas id="w-view" tabindex="0" role="application" aria-label="جولة داخل مركز إرث. سهم الأعلى للتقدّم، وسهم الأسفل للرجوع، وسهما اليمين واليسار لتوجيه النظر"></canvas><div id="w-spots"></div></div>
<div id="w-bar" aria-hidden="true"><div id="w-fill"></div></div>
<div id="w-hint" aria-hidden="true"><i></i><span class="pill w-glass">اسحب للأعلى لتتقدّم</span></div>
<div id="w-cue" class="pill w-glass" aria-hidden="true"><i></i><span>اضغط على الدائرة لترى ما نفحصه</span></div>
<div id="w-turn" class="pill w-glass" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3.500 12h17M7.500 8l-4 4 4 4M16.500 8l4 4-4 4"/></svg><span>اسحب يمينًا ويسارًا لترى المكان</span></div>
<button id="w-again" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.300L4 9.300M4 4.500v4.800h4.8"/></svg><span>ابدأ من البداية</span></button>
<button id="w-book" type="button">احجز زيارتك</button>
<div id="w-ctl" class="w-glass">
 <button id="w-go" type="button" aria-label="إلى الوقفة التالية. استمر بالضغط للمشي"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5.500M5.5 12 12 5.500l6.5 6.5"/></svg></button>
 <button id="w-back" type="button" aria-label="إلى الوقفة السابقة. استمر بالضغط للرجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v13.500M5.5 12l6.5 6.500 6.5-6.5"/></svg></button>
</div>
<div id="w-say" class="sr" aria-live="polite"></div>
<button id="w-exit" class="w-glass" type="button" aria-label="إغلاق الجولة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.500l11 11M17.5 6.500l-11 11"/></svg></button>
<div id="w-veil" hidden></div>
<section id="w-sheet" role="dialog" aria-modal="true" aria-labelledby="w-sheet-t" hidden>
 <header><div><p id="w-sheet-k"></p><h2 id="w-sheet-t"></h2></div><button id="w-x" type="button" aria-label="إغلاق"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.500l11 11M17.5 6.500l-11 11"/></svg></button></header>
 <p id="w-sheet-n"></p>
 <div id="w-sheet-b"></div>
</section>
<div id="w-fade"></div>
<div id="w-load" role="status"><b>امشِ داخل مركز إرث</b><div id="w-lbar"><div id="w-lfill"></div></div></div>`;

// Opens the walk inside `root` (an empty #walk over the app). hooks.closed(book) is called once it is shut.
export function openWalk(root,base,hooks={}){
root.innerHTML=HTML;
const $=id=>root.querySelector('#w-'+id),view=$('view'),load=$('load'),hint=$('hint'),cue=$('cue'),turn=$('turn'),fill=$('fill'),stopAll=new AbortController(),signal=stopAll.signal;
let dead=false;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fail=([a,b])=>{load.classList.remove('off');load.innerHTML='<b></b><p></p>';load.children[0].textContent=a;load.children[1].textContent=b;};

// ---- pace. Everything below is measured in walked metres, read from the camera itself, so it follows the path when that changes.
// The finger: about PER metres for a drag over one screen height. A stretch where the camera hardly moves (a clinic, the
// closing) still gets some finger travel (CALM, in screens), a very long one not more than MOST.
let SEQ=K.SEQ,LAST=K.LAST,N=SEQ.length,place=[],TOTAL=1,ZONES=[],FROM=0,TT,TA,TM;
const PER=2.3,MOST=2.6,H=.1,CALM={hall:1.9,long:1.5,gym:.7,room:.6},CLOSING=1.6,CLOSE_AT=.42;
const table=(A,s)=>{const x=clamp(s,0,LAST)/H,i=Math.min(A.length-2,Math.floor(x));return A[i]+(A[i+1]-A[i])*(x-i);};
const back=(A,v)=>{let a=0,b=A.length-1;if(v<=A[0])return 0;if(v>=A[b])return LAST;while(b-a>1){const c=(a+b)>>1;A[c]<=v?a=c:b=c;}return clamp((a+(v-A[a])/Math.max(1e-9,A[b]-A[a]))*H,0,LAST);};
// at: finger travel (screens) -> place on the walk (s of keys.js). inv: the way back.
const at=t=>back(TT,t),inv=s=>table(TT,s);
function pace(){
 SEQ=P.seq||K.SEQ;LAST=P.LAST||K.LAST;N=SEQ.length;
 // the places. calm stretch: from a (the way into the place is over) to z (its door starts to open, or it starts to give way
 // to the next place). e: the next place is fully there. pass: only a connection, no stop in it.
 place=SEQ.map((q,i)=>{const end=i===N-1,a=i?SEQ[i-1].x[1]:0,z=end?LAST:Math.max(a,q.open?q.open[0]:q.x[0]);return{n:q.n,i,a,z,e:end?LAST:q.x[1],pass:!!q.pass,q};});
 FROM=place[N-1].a+(LAST-place[N-1].a)*CLOSE_AT;
 const n=Math.round(LAST/H),d=new Float64Array(n);
 // metres walked in each little piece. Without P.walked: how far the camera of the place in front moves over the floor
 // (1.5 m = its own height); a frame that closes in counts like walking up to something 3 m away.
 let last=null,j=0;for(let i=0;i<=n;i++){const s=i*H;if(P.walked){const w=P.walked(s);if(i)d[i-1]=Math.max(0,w-last);last=w;continue;}
  while(j<N-1&&s>(SEQ[j].x[0]+SEQ[j].x[1])/2)j++;const c=P.cam(SEQ[j].n,s,.7),l=last;last={j,c};if(!i)continue;
  d[i-1]=l&&l.j===j?1.5*Math.hypot(c.p[0]-l.c.p[0],c.p[2]-l.c.p[2])+3*Math.abs(Math.log(c.ty/l.c.ty)):i>1?d[i-2]:0;}
 const t=new Float64Array(n),u=new Float64Array(n);
 const part=(a,b,min,max,floor)=>{const i0=Math.round(a/H),i1=Math.max(i0,Math.round(b/H)),c=i1-i0;if(!c)return;let m=0;for(let i=i0;i<i1;i++)m+=d[i];const len=clamp(m/PER,min,max);
  for(let i=i0;i<i1;i++){const f=m>1e-6?.72*d[i]/m+.28/c:1/c;t[i]=len*f;u[i]=Math.max(d[i],floor/c);}};
 for(const p of place){if(p.i===N-1){part(p.a,FROM,CALM[p.n]??.45,MOST,1);part(FROM,LAST,CLOSING,CLOSING,3.1);}
  else{part(p.a,p.z,p.pass?.06:CALM[p.n]??.45,MOST,p.pass?.1:.6);part(p.z,p.e,.28,1.1,p.q.open?1.5:.9);}}
 // no jolt where one stretch meets the next
 const soft=A=>{const R=9,k=[];let w=0;for(let i=-R;i<=R;i++){k.push(Math.exp(-i*i/32));w+=k[k.length-1];}return A.map((_,i)=>{let v=0;for(let q=-R;q<=R;q++)v+=A[Math.min(n-1,Math.max(0,i+q))]*k[q+R];return v/w;});};
 const sum=A=>{const o=new Float64Array(n+1);for(let i=0;i<n;i++)o[i+1]=o[i]+Math.max(A[i],1e-6);return o;};
 TT=sum(soft(t));TA=sum(soft(u));TM=sum(d);TOTAL=TT[n];
 for(const p of place){p.ta=inv(p.a);p.tz=inv(p.z);p.te=inv(p.e);}
 // stretches where the picture is between two places: a door half open, one place giving way to the next
 ZONES=[];for(const p of place){if(p.i===N-1)break;const q=p.q,L=q.open?[[q.open[0],q.open[1]],[q.x[0],q.x[1]]]:[[q.x[0],q.x[1]]];
  if(L.length>1&&L[0][1]>=L[1][0]-.05)L.splice(0,2,[L[0][0],L[1][1]]);
  for(const[a,b]of L){const z=[inv(a),inv(b),p.i],y=ZONES[ZONES.length-1];if(y&&z[0]-y[1]<.12)y[1]=z[1];else ZONES.push(z);}}
 // and the last steps of the closing: once the third line is lit the walk carries on to its final picture by itself
 ZONES.push([inv(LAST-(LAST-FROM)*.17),TOTAL,N-1]);
 m.hi=TOTAL;}
const zone=t=>ZONES.find(z=>t>z[0]+1e-4&&t<z[1]-1e-4);
// the time of a swipe is counted in metres too (doors and passages at least as long as it takes to see them): f: travel -> metres, g: back
const WARP={f:t=>table(TA,at(t)),g:v=>inv(back(TA,v)),w:t=>(WARP.f(Math.min(TOTAL,t+.01))-WARP.f(Math.max(0,t-.01)))/.02};

// ---- motion: the finger sets a goal, the camera follows it like something with weight
const m={x:0,v:0,goal:0,hop:null,walk:0,want:0,lo:0,hi:0,dir:1,rest:null};
const WALK=.45,LAG=calm?16:8.5,FMAX=3.4;
let ptr=null,wheel=0,E,P,B,raf=0,last=0,dirty=true,scale=0,slow=0,glide=null,pinned=false;
const pick=(z,t,dir)=>{const f=(t-z[0])/(z[1]-z[0]),to=dir>0?(f>.3?1:0):dir<0?(f<.7?0:1):Math.round(f);return to&&z[1]<=m.hi+1e-6?z[1]:z[0];};
// a walk from one stop to the next: a few steps to get going, an even pace, a few steps to come to rest
const stride=u=>{const r=.3,c=1/(1-r);return u<r?c*u*u/(2*r):u>1-r?1-c*(1-u)*(1-u)/(2*r):c*(u-r/2);};
function step(dt){
 m.walk+=(m.want*WALK-m.walk)*(1-Math.exp(-dt*5));if(!m.want&&Math.abs(m.walk)<1e-4)m.walk=0;
 const g0=m.goal;m.goal+=m.walk*dt;
 // on the way to the next stop: it leaves at the speed of the finger and arrives at rest
 if(m.hop){const h=m.hop,u=h.t=Math.min(1,h.t+dt/h.T);m.goal=u<1?WARP.g(h.a+(h.b-h.a)*stride(u)+h.v*h.T*u*(1-u)*(1-u)):h.to;if(u>=1)m.hop=null;}
 if(ptr&&ptr.axis!=='x'||m.want||wheel)m.rest=null;
 else if(m.rest==null&&!m.hop&&!m.walk){const z=zone(m.goal);if(z)m.rest=pick(z,m.goal,m.dir);}
 // let go inside a melt or a half open door: carry on gently to the nearest calm point
 if(m.rest!=null){const d=m.rest-m.goal,mn=.05*dt;let st=d*(1-Math.exp(-dt*3.2));if(Math.abs(st)<mn)st=Math.sign(d)*Math.min(Math.abs(d),mn);m.goal+=st;if(Math.abs(m.rest-m.goal)<2e-4){m.goal=m.rest;m.rest=null;}}
 if(m.goal>m.hi||m.goal<m.lo){m.goal=clamp(m.goal,m.lo,m.hi);m.hop=null;if(m.rest!=null)m.rest=clamp(m.rest,m.lo,m.hi);}
 if(m.goal!==g0)m.dir=Math.sign(m.goal-g0);
 // critically damped spring, exact for any frame time
 const d=m.x-m.goal,e=Math.exp(-LAG*dt),k=(m.v+LAG*d)*dt;m.x=m.goal+(d+k)*e;m.v=(m.v-LAG*k)*e;
 const still=!m.walk&&!m.hop&&!m.want&&m.rest==null&&Math.abs(m.x-m.goal)<2e-4&&Math.abs(m.v)<4e-4;
 if(still){m.x=m.goal;m.v=0;}
 return !still;}
// ---- stops. A flick, or a tap on an arrow, walks on to the next stop and rests there: a sign at the point where it is read,
// a clinic where its rings are in view, a closed door (REST), the evening in his clinic, the end.
// So every swipe arrives at something, and no sign is passed unread. Dragging, holding and the wheel stay free.
const REST=['sgd'];
let STOPS=[0,TOTAL];
function plan(){const raw=[...B.stops(view.clientWidth/Math.max(1,view.clientHeight)).map(inv),...place.filter(p=>REST.includes(p.n)&&!p.pass&&p.tz>p.ta).map(p=>(p.ta+p.tz)/2)].sort((a,b)=>a-b);
 STOPS=[0];for(const t of raw)if(t-STOPS[STOPS.length-1]>.12&&TOTAL-t>.12)STOPS.push(t);STOPS.push(TOTAL);}
// from: where the swipe began. The next stop is counted from there, so a long swipe and a short one arrive at the same stop;
// only a swipe that already carried the picture past that stop goes on to the one after.
function hop(dir,v=0,from=m.goal){if(!B||!dir)return;const g=m.goal;let to=dir>0?TOTAL:0;if(dir>0){for(const t of STOPS)if(t>from+.1&&t>g+.02){to=t;break;}}else for(let i=STOPS.length-1;i>=0;i--)if(STOPS[i]<from-.1&&STOPS[i]<g-.02){to=STOPS[i];break;}
 stroll(to,v);}
// v: speed of the finger (screens a second)
function stroll(to,v=0){const g=m.goal,far=to;to=clamp(to,m.lo,m.hi);if(Math.abs(to-g)<.01&&far===to)return;moved();m.rest=null;if(to!==far)m.wish=far;if(Math.abs(to-g)<.01)return;
 // an easy walking pace (only the long way along the building takes more than 4 seconds); a quick flick gets there up to a quarter sooner. It leaves at the speed of the finger, but never
 // faster than twice its own average, so the first steps are not a rush. Turned to the side: the view first comes round.
 const a=WARP.f(g),b=WARP.f(to),D=Math.abs(b-a);v=Math.min(Math.abs(v),FMAX);const T=(clamp(.8+D/1.75,1.1,4.2)+clamp((D-6)*.11,0,1.9))*(1-.25*clamp((v-.5)/2))+Math.min(.4,Math.abs(L.x)*1.2);m.hop={a,b,to,v:Math.sign(b-a)*Math.min(v*WARP.w(g),2*D/T),T,t:0};wake();}

// ---- looking left and right. The picture follows the finger; walking on turns the view back to the front.
// x: the angle asked for (radians, right is plus), out: the angle shown, inside what the photos really hold (P.look)
const L={x:0,v:0,goal:0,out:0,key:0,told:0,done:false},GIVE=.02;
const span=()=>{const r=P.look&&TT?P.look(at(m.x),view.width/view.height):null;return r||[0,0];};
const drag=()=>!!ptr&&ptr.axis==='x';
function lookStep(dt){
 const[lo,hi]=span(),walking=m.hop||m.want||m.walk||wheel||glide||m.rest!=null||ptr&&ptr.axis==='y',d=drag();
 if(walking&&!d)L.goal=0;else if(L.key)L.goal+=L.key*.6*dt;
 L.goal=d?clamp(L.goal,lo-.12,hi+.12):clamp(L.goal,lo,hi);
 const k=d?32:walking?7:11,e=Math.exp(-k*dt),o=L.x-L.goal,q=(L.v+k*o)*dt;L.x=L.goal+(o+q)*e;L.v=(L.v-k*q)*e;
 const still=!L.key&&!d&&Math.abs(L.x-L.goal)<2e-4&&Math.abs(L.v)<6e-4;if(still){L.x=L.goal;L.v=0;}
 // a soft edge: it gives a little and comes back
 const r=hi-lo>.03?GIVE:0,soft=v=>r?r*(1-Math.exp(-v/r/2)):0;L.out=L.x>hi?hi+soft(L.x-hi):L.x<lo?lo-soft(lo-L.x):L.x;
 return!still;}
// said once, quietly, at the first stop where there is something to see on both sides
let turnT=0,turnAt=0;
const turnOff=done=>{clearTimeout(turnT);turnT=0;if(turn.classList.contains('on')){turn.classList.remove('on');if(done||performance.now()-turnAt>1500)L.done=true;}else if(done)L.done=true;};
const turnAsk=(ms=700)=>{if(L.done||turnT||!shown||turn.classList.contains('on'))return;turnT=setTimeout(()=>{turnT=0;if(L.done||!P||raf||ptr||m.hop||B.modal||document.hidden)return;
 const[lo,hi]=span();if(lo>-.139||hi<.139||zone(m.x)||at(m.x)>FROM)return;if(hint.classList.contains('on')||cue.classList.contains('on')||m.x<.02&&!m.been)return turnAsk(900);
 turn.classList.add('on');turnAt=performance.now();if(++L.told>2)L.done=true;turnT=setTimeout(()=>{turnT=0;turnOff(true);},7000);},ms);};

const DPR=()=>Math.min(devicePixelRatio||1,2);
let vw=0,vh=0;
function size(){if(!scale)scale=DPR();const cw=view.clientWidth,ch=view.clientHeight,w=Math.max(2,Math.round(cw*scale)),h=Math.max(2,Math.round(ch*scale));if(view.width!==w||view.height!==h){view.width=w;view.height=h;dirty=true;}
 // the screen got its size, or changed it: signs are hung again and the stops found again
 if((cw!==vw||ch!==vh)&&B){vw=cw;vh=ch;B.fit();plan();}}
function paint(dt){
 const s=at(m.x),asp=view.width/view.height,r=P.render(s,asp,B.ex(s),L.out);
 fill.style.transform=`scaleX(${(m.x/TOTAL).toFixed(4)})`;
 return B.frame(s,asp,dt,r,L.out);}
function frame(t){
 const raw=last?t-last:16;last=t;const dt=Math.min(raw,50)/1000;let on=true;const more=tend();
 if(glide){glide.t+=dt/glide.d;const k=clamp(glide.t),e=k*k*k*(k*(k*6-15)+10),to=clamp(glide.b,m.lo,m.hi);m.x=m.goal=glide.a+(to-glide.a)*e;m.v=0;if(k>=1)glide=null;}
 else on=step(dt);
 if(lookStep(dt))on=true;
 size();const busy=paint(dt);dirty=false;if(cue.classList.contains('on')||hint.classList.contains('on'))turnOff(false);
 // weaker phones: draw fewer pixels rather than drop frames
 if(raw>24&&raw<200)slow++;else if(slow>0)slow-=.5;
 if(slow>14&&scale>1&&!pinned){scale=Math.max(1,scale*.8);slow=0;}
 raf=on||dirty||busy||glide||more?requestAnimationFrame(frame):0;if(!raf){last=0;turnAsk();}}
const wake=()=>{if(!raf&&P&&!dead)raf=requestAnimationFrame(frame);};
const moved=()=>{glide=m.wish=null;m.been=true;hint.classList.remove('on');turnOff(false);};

// ---- finger
let hold=0,trail=[],dragged=0;
const travel=()=>Math.max(420,view.clientHeight||innerHeight);
const body=root;
body.addEventListener('pointerdown',e=>{if(ptr||e.button||!P||B.modal||e.target.closest('#w-ctl,#w-load,#w-sheet,#w-again,#w-book,#w-exit'))return;const tap=e.target.closest('button,a');ptr={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false,axis:'',from:m.x,to:m.hop?m.hop.to:null};
 if(!tap)try{body.setPointerCapture(e.pointerId);}catch{}
 glide=m.wish=null;m.hop=null;m.rest=null;m.goal=clamp(m.x+m.v/LAG,m.lo,m.hi);trail=[[e.timeStamp,e.clientY,e.clientX]];
 if(!tap)hold=setTimeout(()=>{if(ptr&&!ptr.moved){m.want=1;moved();wake();}},280);wake();});
body.addEventListener('pointermove',e=>{if(!ptr||e.pointerId!==ptr.id)return;
 const dy=ptr.y-e.clientY,dx=e.clientX-ptr.x;ptr.y=e.clientY;ptr.x=e.clientX;
 // the first 8 px decide: up and down walks, sideways turns the view
 if(!ptr.moved){const ax=Math.abs(e.clientX-ptr.sx),ay=Math.abs(e.clientY-ptr.sy),side=ax>ay*1.15;if(Math.hypot(ax,ay)<(m.want?14:8)||m.want&&!side)return;
  ptr.moved=true;ptr.axis=side?'x':'y';clearTimeout(hold);try{body.setPointerCapture(e.pointerId);}catch{}
  if(side){m.want=m.walk=0;L.goal=L.x;turnOff(true);if(ptr.to!=null){const t=ptr.to;ptr.to=null;stroll(t);}}else if(!m.want)moved();}
 if(ptr.axis==='x'){const c=P.cam(SEQ[idx(at(m.x))].n,at(m.x),view.width/view.height);
  // the thing under the finger stays under it (the lens is c.ty high: half the picture); past the end it follows less and less by itself
  L.goal-=dx/Math.max(1,view.clientHeight)*2*c.ty;}
 else if(!m.want)m.goal=clamp(m.goal+dy/travel(),m.lo,m.hi);
 trail.push([e.timeStamp,e.clientY,e.clientX]);while(trail.length>2&&e.timeStamp-trail[0][0]>90)trail.shift();
 wake();});
const up=e=>{if(!ptr||e.pointerId!==ptr.id)return;clearTimeout(hold);
 if(ptr.moved&&!m.want&&trail.length>1){const a=trail[0],b=trail[trail.length-1],dt=b[0]-a[0];if(dt>8&&e.timeStamp-b[0]<70){if(ptr.axis==='x')L.goal-=clamp((b[2]-a[2])/dt*1000/Math.max(1,view.clientHeight)*.12,-.15,.15);else{const v=(a[1]-b[1])/dt*1000/travel();if(Math.abs(v)>.3)hop(Math.sign(v),v,ptr.from);}}}
 if(ptr.moved)dragged=performance.now();m.want=0;ptr=null;wake();};
for(const n of['pointerup','pointercancel','lostpointercapture'])body.addEventListener(n,up);
root.addEventListener('wheel',e=>{e.preventDefault();if(!shown||!P||B.modal)return;moved();m.rest=m.hop=null;m.goal=clamp(m.goal+clamp(e.deltaY*(e.deltaMode?18:1),-160,160)/travel()*.8,m.lo,m.hi);
 clearTimeout(wheel);wheel=setTimeout(()=>{wheel=0;wake();},170);wake();},{passive:false});
root.addEventListener('contextmenu',e=>e.preventDefault());
for(const n of['touchmove','gesturestart'])root.addEventListener(n,e=>{if(!e.target.closest?.('#w-sheet'))e.preventDefault();},{passive:false});

// ---- buttons and keys
// hold: walk for as long as it is held. A short press: on to the next stop.
let held=0;const TAP=260;
const start_=d=>{moved();m.hop=null;m.want=d;held=performance.now();wake();},stop_=()=>{const d=m.want;m.want=0;if(d&&performance.now()-held<TAP)hop(d);wake();};
const press=(b,d)=>{const off=()=>{b.classList.remove('down');stop_();};
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('down');try{b.setPointerCapture(e.pointerId);}catch{}start_(d);});
 for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,off);
 b.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)start_(d);}});b.addEventListener('keyup',off);b.addEventListener('blur',()=>{b.classList.remove('down');m.want=0;wake();});};
press($('go'),1);press($('back'),-1);
const SIDE={ArrowRight:1,ArrowLeft:-1,d:1,a:-1};
const KEY={ArrowUp:1,w:1,PageUp:1,ArrowDown:-1,s:-1,PageDown:-1};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!(B&&B.modal)&&!e.defaultPrevented){e.preventDefault();return exit();}if(!shown||!P||B.modal||e.metaKey||e.ctrlKey||e.altKey)return;if(KEY[e.key]){e.preventDefault();if(!e.repeat)start_(KEY[e.key]);}else if(SIDE[e.key]){e.preventDefault();if(!e.repeat){L.key=SIDE[e.key];turnOff(true);wake();}}},{signal});
addEventListener('keyup',e=>{if(L.key&&SIDE[e.key]===L.key)L.key=0;if(KEY[e.key]&&m.want===KEY[e.key])stop_();},{signal});
addEventListener('blur',()=>{m.want=L.key=0;wake();},{signal});
function go(x,max=9){moved();m.want=m.walk=0;m.hop=m.rest=null;const d=Math.abs(x-m.x);glide={a:m.x,b:x,t:calm?1:0,d:clamp(d*1.6,.9,max)};wake();}
function set(x){hint.classList.remove('on');turnOff(false);glide=null;m.x=m.goal=clamp(x,0,TOTAL);m.v=m.walk=0;m.hop=m.rest=m.wish=null;m.lo=0;m.hi=TOTAL;L.x=L.v=L.goal=L.out=L.key=0;B&&B.cut();dirty=true;wake();}
// back to the street: the picture goes dark for a moment instead of running backwards through every room
function again(){const f=$('fade');f.classList.add('on');setTimeout(()=>{set(0);const t0=performance.now(),w=()=>{if(E.ready(SEQ[0].n)||performance.now()-t0>6000){f.classList.remove('on');view.focus({preventScroll:true});}else setTimeout(w,60);};w();},calm?0:380);}
addEventListener('resize',()=>{scale=Math.max(scale,1);if(!P)return;vw=0;size();dirty=true;wake();},{signal});
document.addEventListener('visibilitychange',()=>{last=0;dirty=true;wake();},{signal});
view.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0;P=null;});
view.addEventListener('webglcontextrestored',()=>{if(!dead)exit(null,true);});

// ---- pictures: loaded place by place, and only the places around you stay on the GPU
const blob={},file={},live=new Set();let pend=null,shown=false,all=false;
const idx=s=>{let i=0;while(i<N-1&&s>=SEQ[i].x[1])i++;return i;};
const have=i=>file[SEQ[i].n].every(f=>blob[f]);
const decode=async f=>{const b=blob[f];try{return await createImageBitmap(b,{premultiplyAlpha:'none'});}catch{}try{return await createImageBitmap(b);}catch{}
 const u=URL.createObjectURL(b),im=new Image();try{im.src=u;await im.decode();return im;}finally{setTimeout(()=>URL.revokeObjectURL(u),4000);}};
// GPU memory: about 175 MB of photos at most. The places nearest to you, and those ahead before those behind, come first.
const px={},BUDGET=175e6,ORDER=[0,1,-1,2,3,-2],mb=j=>file[SEQ[j].n].reduce((a,f)=>a+(px[f]||0),0);
const toss=j=>{for(const f of file[SEQ[j].n])E.drop(f);B.drop(SEQ[j].n);live.delete(j);};
function room(j,ci){if(live.has(j))return true;const r=k=>{const i=ORDER.indexOf(k-ci);return i<0?99:i;};let t=mb(j);for(const k of live)if(r(k)<r(j))t+=mb(k);if(t>BUDGET&&Math.abs(j-ci)>1)return false;
 let all=mb(j);for(const k of live)all+=mb(k);for(const k of[...live].sort((a,b)=>r(b)-r(a))){if(all<=BUDGET)break;if(r(k)>r(j)){all-=mb(k);toss(k);}}return true;}
// width and height of a webp picture, read from its first bytes
const dims=async b=>{const v=new DataView(await b.slice(0,40).arrayBuffer()),k=String.fromCharCode(v.getUint8(12),v.getUint8(13),v.getUint8(14),v.getUint8(15)),u=i=>v.getUint16(i,true);
 if(k==='VP8 ')return[u(26)&16383,u(28)&16383];if(k==='VP8L'){const n=v.getUint32(21,true);return[(n&16383)+1,(n>>14&16383)+1];}if(k==='VP8X')return[(u(24)|v.getUint8(26)<<16)+1,(u(27)|v.getUint8(29)<<16)+1];return[2000,1333];};
function tend(){
 const ci=idx(at(m.x)),a=Math.max(0,ci-2),b=Math.min(N-1,ci+3),quiet=Math.abs(m.v)<.05&&!m.hop;let work=false;
 for(const j of[...live])if(j<a||j>b)toss(j);
 if(!pend)for(const j of[ci,ci+1,ci-1,ci+2,ci+3,ci-2]){if(j<a||j>b||!have(j))continue;const n=SEQ[j].n,f=file[n].find(f=>!E.T[f]);if(f&&!room(j,ci))continue;
  if(f){live.add(j);pend=decode(f).then(bm=>{if(dead)return;const c=idx(at(m.x));if(j>=c-2&&j<=c+3&&!E.T[f])E.upload(f,bm);bm.close?.();},()=>{}).then(()=>{pend=null;dirty=true;wake();});break;}
  if((quiet||Math.abs(j-ci)<2)&&B.near(n)){work=true;break;}}
 // never walk into a place that is not there yet
 let hi=TOTAL,lo=0;for(let j=ci+1;j<N;j++)if(!E.ready(SEQ[j].n)){hi=place[j-1].tz;break;}
 for(let j=ci-1;j>=0;j--)if(!E.ready(SEQ[j].n)){lo=place[j].te;break;}
 m.hi=Math.max(hi,Math.min(m.x,m.goal));m.lo=Math.min(lo,Math.max(m.x,m.goal));
 // a swipe that had to wait for a picture goes on by itself when the picture is there
 if(m.wish!=null&&!m.hop&&!ptr&&!m.want&&m.wish<=m.hi+1e-6&&m.wish>=m.lo-1e-6)stroll(m.wish);
 if(!shown&&[0,1,2].every(j=>j>=N||E.ready(SEQ[j].n))){shown=true;root.classList.add('on');load.classList.add('off');setTimeout(()=>{if(m.goal<.02&&!m.want&&!m.hop&&!ptr&&!glide)hint.classList.add('on');},900);}
 if(all&&!pend&&root.dataset.ready!=='all'&&E.ready(SEQ[ci].n))root.dataset.ready='all';
 return work;}

// where you stand in front of the closed entrance door: a fraction of the way from the street to the moment it opens.
// P.entrance is a place on the walk (s); out.json counts along its own path, whose door starts to open at door.open[0].
function doorstep(out){const p=place[0];if(P.entrance!=null)return(P.entrance-p.a)/(p.z-p.a);const f=out&&out.stops&&out.stops.entrance,o=out&&out.door&&out.door.open;return f==null?null:f/(o&&o[0]||1);}
async function start(){
 const j=u=>fetch(u,{signal}).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r.json();});
 // out.json: the long way outside, from the street to the entrance door, made apart from the rooms
 const[data,tex,out]=await Promise.all([j(base+'scenes.json'),j(base+'tex.json'),j(base+'out.json').catch(()=>null)]);
 if(dead)return;
 if(out){data.out=out;for(const s of[out.scene,...(out.scenes||[])])if(s&&s.n){const i=data.scenes.findIndex(q=>q.n===s.n);if(i<0)data.scenes.push(s);else data.scenes[i]=s;}Object.assign(tex,out.tex);Object.assign(data.extra,out.extra);}
 E=makeEngine(view,data,tex);if(!E)return fail(UI.noGl);
 for(const n in K.VIEW||{})if(E.S[n])E.S[n].view=K.VIEW[n];
 P=makePath(E,data,K);if(calm)P.steps=false;pace();
 for(const q of SEQ)file[q.n]=[...new Set([...E.S[q.n].layers.map(l=>l.tex),...Object.keys(tex).filter(t=>t.startsWith(q.n+'_')||q.n==='bld'&&t.startsWith('out_'))])];
 const used=new Set(Object.values(file).flat()),loose=Object.keys(tex).filter(t=>!used.has(t));
 B=makeBoards({E,P,root,signal,place,LAST,closing:{n:place[N-1].n,from:FROM,to:LAST},stopsOf:{entrance:doorstep(out)},view,wake,again,calm,scale:()=>scale,dragged:()=>performance.now()-dragged<140});plan();
 // a picture that does not come is asked for again; only the first three places can stop the walk from opening
 const first=SEQ.slice(0,3).flatMap(q=>file[q.n]);let done=0;
 const get=async f=>{for(let k=0;;k++)try{const r=await fetch(base+'t/'+f+'.webp',{signal});if(!r.ok)throw Error(r.status);const b=await r.blob();try{const[w,h]=await dims(b);px[f]=w*h*5.34;}catch{px[f]=2e7;}blob[f]=b;return;}catch(e){if(dead)return;if(k>2&&first.includes(f)&&!shown)throw e;await new Promise(r=>setTimeout(r,Math.min(600*(k+1),6000)));}};
 const jobs=SEQ.map(q=>Promise.all(file[q.n].map(f=>get(f).then(()=>{if(first.includes(f))$('lfill').style.transform=`scaleX(${++done/first.length})`;}))));
 for(const p of jobs)p.catch(()=>{});
 size();raf=requestAnimationFrame(frame);
 for(const p of jobs){await p;if(dead)return;dirty=true;wake();}
 for(const f of loose)get(f).then(()=>decode(f)).then(b=>{if(!dead)E.upload(f,b);b.close?.();}).catch(()=>{});
 all=true;wake();}
start().catch(e=>{if(dead)return;console.error(e);if(!shown)fail(UI.net);});
const api={exit,m,L,at,inv,go,set,again,hop,get place(){return place;},get TOTAL(){return TOTAL;},get ZONES(){return ZONES;},metres:t=>table(TM,at(t)),span,get live(){return[...live].map(j=>SEQ[j].n);},get gpu(){return[...live].reduce((a,j)=>a+mb(j),0)/1e6;},get STOPS(){return STOPS;},get P(){return P;},get E(){return E;},get B(){return B;},get scale(){return scale;},set scale(v){scale=v;pinned=true;size();B&&B.fit();dirty=true;wake();},get busy(){return!!raf;},
 // for tests: the canvas as it is drawn right now, at its own resolution
 snap(){size();paint(0);return view.toDataURL('image/jpeg',.92);},
 // for tests: put the camera at walk position s and tell when that picture is really on screen
 to(s){set(inv(s));return new Promise(r=>{const t0=performance.now(),w=()=>{(!raf&&!pend&&E.ready(SEQ[idx(at(m.x))].n))||performance.now()-t0>20000?r(at(m.x)):setTimeout(w,50);};setTimeout(w,60);});}};

// ---- shutting: everything that listens, loads or sits on the GPU goes with it
function exit(book,again_){if(dead)return;dead=true;cancelAnimationFrame(raf);raf=0;clearTimeout(hold);clearTimeout(wheel);clearTimeout(turnT);stopAll.abort();
 const g=E&&E.g;P=null;root.classList.remove('show');hooks.leave&&hooks.leave();
 setTimeout(()=>{root.innerHTML='';root.classList.remove('on');delete root.dataset.ready;try{g&&g.getExtension('WEBGL_lose_context')?.loseContext();}catch{}hooks.closed&&hooks.closed(!!book,!!again_);},calm||again_?0:400);}
$('exit').addEventListener('click',()=>exit());$('book').addEventListener('click',()=>exit(true));
for(const n of['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchend'])root.addEventListener(n,e=>e.stopPropagation(),{signal,passive:true});
requestAnimationFrame(()=>root.classList.add('show'));setTimeout(()=>{if(!dead)$('exit').focus({preventScroll:true});},200);
return api;}
