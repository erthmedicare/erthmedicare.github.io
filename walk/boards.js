// Everything that is written or pressed inside the walk: the signs that hang in the place, the points in the clinics,
// the exercises sheet and the neon closing. Pictures and camera belong to engine.js and path.js; this file only reads them.
import{ICON,SIGNS,KEEP,POINTS,EXERCISES,NEON,UI}from'./tour.js';

const FAM='Alexandria,"Noto Sans Arabic","Geeza Pro",system-ui,sans-serif',font=(w,px)=>`${w} ${px}px ${FAM}`;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
const INDIGO='#4953A1',DEEP='#2c2f6e',TEAL='#40B6B2',MINT='#7fe3dc';

// ---------------------------------------------------------------- drawing (canvas, once per sign)
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();};
const icon=(c,name,x,y,size,color,lw=1.7)=>{c.save();c.translate(x,y);c.scale(size/24,size/24);c.strokeStyle=color;c.lineWidth=lw;c.lineCap=c.lineJoin='round';c.stroke(new Path2D(ICON[name]));c.restore();};
// lines of about the same length, never wider than w
function wrap(c,text,w){const words=text.split(' '),fit=W=>{const L=[];let l='';for(const k of words){const t=l?l+' '+k:k;if(l&&c.measureText(t).width>W){L.push(l);l=k;}else l=t;}L.push(l);return L;};
 const L=fit(w);if(L.length<2)return L;let a=w*.5,b=w;for(let i=0;i<9;i++){const m=(a+b)/2;fit(m).length>L.length||fit(m).some(l=>c.measureText(l).width>w)?a=m:b=m;}return fit(b);}

// A sign is drawn in "design px": one design px is one CSS px when the sign is read on a 381 px wide phone.
export const BW=297,MX=30,MT=16,MB=46;
const PX=21,PT=17,PB=20,BODY=17,LH=27.5,ROW=28.5;
function measure(c,d){
 const w=BW-2*PX,o={rows:[],h:0};let y=PT;
 if(d.kind==='count'){const ws=d.line.split(' '),h=Math.ceil(ws.length/2);o.l1=ws.slice(0,h).join(' ');o.l2=ws.slice(h).join(' ');
  c.font=font(700,20);const lw=Math.max(c.measureText(o.l1).width,(c.font=font(400,BODY),c.measureText(o.l2).width));
  let px=76;c.font=font(700,px);while(px>56&&c.measureText(d.num).width+14+lw>w){px-=2;c.font=font(700,px);}o.px=px;o.nw=c.measureText(d.num).width;o.h=PT+70+13+46+PB;return o;}
 if(d.kind==='line'){const W=BW-28;let px=18;c.font=font(600,px);while(px>16.5&&c.measureText(d.text).width>W){px-=.25;c.font=font(600,px);}
  o.px=px;o.lines=c.measureText(d.text).width>W?wrap(c,d.text,W):[d.text];o.h=15+o.lines.length*27+19;return o;}
 y+=31+7+3+12;                       // title, accent, air
 if(d.icon){let px=25;c.font=font(700,px);while(px>21&&c.measureText(d.title).width>w-33){px-=.5;c.font=font(700,px);}o.tp=px;}
 const y1=y,bw=w-(d.arrow?70:0);
 if(d.body){c.font=font(400,BODY);o.body=wrap(c,d.body,bw);y+=o.body.length*LH;}
 if(d.big)y+=48;
 if(d.arrow)y=Math.max(y,y1+54);
 if(d.lead){c.font=font(400,16.5);o.lead=wrap(c,d.lead,w);y+=o.lead.length*LH+5;}
 if(d.items){y+=d.items.length*ROW-2;}
 if(d.chips){c.font=font(500,BODY);const R=[[]];let x=0;for(const t of d.chips){const cw=Math.ceil(c.measureText(t).width)+30;if(x&&x+cw>w){R.push([]);x=0;}R[R.length-1].push([t,cw]);x+=cw+8;}o.chips=R;y+=R.length*38+(R.length-1)*8;}
 o.h=y+PB;return o;}

export function drawSign(d,U,cv){
 cv=cv||document.createElement('canvas');let c=cv.getContext('2d');c.direction='rtl';
 const m=measure(c,d),H=m.h,W=BW+2*MX,TH=H+MT+MB;cv.width=Math.ceil(W*U);cv.height=Math.ceil(TH*U);
 c=cv.getContext('2d');c.setTransform(U,0,0,U,0,0);c.clearRect(0,0,W,TH);c.direction='rtl';c.textBaseline='alphabetic';
 const x0=MX,y0=MT,R=6;
 // soft shadow: the sign hangs in front of the room
 c.save();c.shadowColor='rgba(14,16,58,.40)';c.shadowBlur=26*U;c.shadowOffsetY=13*U;c.fillStyle='rgba(20,22,70,.9)';rr(c,x0+4,y0+6,BW-8,H-6,R);c.fill();c.restore();
 // thickness: the under edge of the slab
 c.fillStyle='#1b1d52';rr(c,x0,y0+3.2,BW,H,R);c.fill();
 c.fillStyle='rgba(120,134,220,.55)';rr(c,x0+1,y0+H-1.4,BW-2,3.6,2);c.fill();
 // face
 let g=c.createLinearGradient(0,y0,0,y0+H);g.addColorStop(0,'#5762b8');g.addColorStop(.16,INDIGO);g.addColorStop(.72,'#39408c');g.addColorStop(1,'#2f3478');
 c.fillStyle=g;rr(c,x0,y0,BW,H,R);c.fill();
 c.save();rr(c,x0,y0,BW,H,R);c.clip();
 // gloss, like the centre's own acrylic signs
 g=c.createLinearGradient(x0,y0,x0+BW*.62,y0+H*1.25);g.addColorStop(0,'rgba(255,255,255,.17)');g.addColorStop(.42,'rgba(255,255,255,.045)');g.addColorStop(.43,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x0,y0,BW,H);
 g=c.createRadialGradient(x0+BW*.5,y0-30,10,x0+BW*.5,y0-30,BW*.75);g.addColorStop(0,'rgba(150,170,255,.20)');g.addColorStop(1,'rgba(150,170,255,0)');c.fillStyle=g;c.fillRect(x0,y0,BW,H);
 g=c.createLinearGradient(0,y0+H-26,0,y0+H);g.addColorStop(0,'rgba(10,12,50,0)');g.addColorStop(1,'rgba(10,12,50,.24)');c.fillStyle=g;c.fillRect(x0,y0+H-26,BW,26);
 c.restore();
 c.lineWidth=1;c.strokeStyle='rgba(255,255,255,.26)';rr(c,x0+.5,y0+.5,BW-1,H-1,R-.5);c.stroke();
 c.strokeStyle='rgba(255,255,255,.5)';c.beginPath();c.moveTo(x0+R,y0+.6);c.lineTo(x0+BW-R,y0+.6);c.stroke();
 // steel grips where the cables hold it
 for(const gx of GRIP){const x=x0+BW*gx;g=c.createLinearGradient(x-4,0,x+4,0);g.addColorStop(0,'#5d6474');g.addColorStop(.35,'#f1f4f8');g.addColorStop(.6,'#aab1bf');g.addColorStop(1,'#4c5261');
  c.fillStyle=g;rr(c,x-3.6,y0-11,7.2,15.5,1.6);c.fill();c.fillStyle='rgba(20,22,50,.5)';c.fillRect(x-3.6,y0-.4,7.2,1);c.fillStyle='#3a3f4d';c.beginPath();c.arc(x,y0+1.2,1.15,0,7);c.fill();}
 const xr=x0+BW-PX,xl=x0+PX,w=BW-2*PX,white='#fff',soft='rgba(255,255,255,.86)';
 if(d.kind==='count'){
  // the number, what it counts, and something that asks to be pressed
  c.textAlign='right';c.font=font(700,m.px);g=c.createLinearGradient(0,y0+PT,0,y0+PT+70);g.addColorStop(0,'#fff');g.addColorStop(1,'#c4f4ef');c.fillStyle=g;
  const gap=(w-m.nw-Math.max(0,0))*0,tx=xr-m.nw-14;c.direction='ltr';c.fillText(d.num,xr+1,y0+PT+35+m.px*.36);c.direction='rtl';
  c.fillStyle=white;c.font=font(700,20);c.fillText(m.l1,tx,y0+PT+30);c.fillStyle=soft;c.font=font(400,BODY);c.fillText(m.l2,tx,y0+PT+57);
  const by=y0+PT+70+13,bh=46;g=c.createLinearGradient(0,by,0,by+bh);g.addColorStop(0,'#62d3cd');g.addColorStop(1,'#35a7a3');
  c.save();c.shadowColor='rgba(8,10,40,.35)';c.shadowBlur=10*U;c.shadowOffsetY=4*U;c.fillStyle=g;rr(c,xl,by,w,bh,bh/2);c.fill();c.restore();
  c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1;rr(c,xl+.5,by+.5,w-1,bh-1,bh/2-.5);c.stroke();
  c.font=font(700,18);const cw=c.measureText(d.cta).width,cx=x0+BW/2+(cw+34)/2;c.fillStyle='#14163f';c.textAlign='right';c.fillText(d.cta,cx,by+29.5);
  c.beginPath();c.arc(cx-cw-22,by+bh/2,12,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(cx-cw-26,by+bh/2-6);c.lineTo(cx-cw-26,by+bh/2+6);c.lineTo(cx-cw-15.5,by+bh/2);c.closePath();c.fill();
  m.hot=[xl,by,w,bh];
 }else if(d.kind==='line'){
  c.textAlign='center';c.fillStyle=white;c.font=font(600,m.px);m.lines.forEach((l,i)=>c.fillText(l,x0+BW/2,y0+15+i*27+19.5));
  c.save();c.shadowColor='rgba(64,182,178,.8)';c.shadowBlur=7*U;c.fillStyle=TEAL;rr(c,x0+BW/2-17,y0+H-13,34,3,1.5);c.fill();c.restore();
 }else{
  let y=y0+PT;icon(c,d.icon,xr-23,y+4,23,MINT,1.8);c.textAlign='right';c.fillStyle=white;c.font=font(700,m.tp);c.fillText(d.title,xr-33,y+25);y+=31+7;
  c.save();c.shadowColor='rgba(64,182,178,.8)';c.shadowBlur=7*U;c.fillStyle=TEAL;rr(c,xr-34,y,34,3,1.5);c.fill();c.restore();y+=3+12;
  if(m.body){c.fillStyle='rgba(255,255,255,.95)';c.font=font(400,BODY);for(const l of m.body){c.fillText(l,xr,y+19.5);y+=LH;}}
  // one large line under the title
  if(d.big){c.font=font(700,36);g=c.createLinearGradient(0,y,0,y+46);g.addColorStop(0,'#fff');g.addColorStop(1,'#c4f4ef');c.fillStyle=g;c.fillText(d.big,xr+1,y+35);y+=48;}
  // the way in: an arrow that bends down, out of the sign
  if(d.arrow){const ax=xl+5,ay=y0+PT+53,b=54;c.save();c.shadowColor='rgba(64,182,178,.75)';c.shadowBlur=9*U;c.lineCap=c.lineJoin='round';c.lineWidth=6.5;g=c.createLinearGradient(ax+46,ay,ax+14,ay+b);g.addColorStop(0,'#bff5f0');g.addColorStop(1,'#4fd0ca');c.strokeStyle=g;
   c.beginPath();c.moveTo(ax+46,ay+2);c.bezierCurveTo(ax+28,ay+5,ax+17,ay+20,ax+17,ay+b-6);c.moveTo(ax+1,ay+b-21);c.lineTo(ax+17,ay+b-4);c.lineTo(ax+34,ay+b-20);c.stroke();c.restore();}
  if(m.lead){c.fillStyle=soft;c.font=font(400,16.5);for(const l of m.lead){c.fillText(l,xr,y+19.5);y+=LH;}y+=5;}
  if(d.items){c.font=font(500,BODY);for(const t of d.items){c.fillStyle=TEAL;c.beginPath();c.arc(xr-4,y+12.5,3.2,0,7);c.fill();c.fillStyle=white;c.fillText(t,xr-17,y+18.5);y+=ROW;}}
  if(m.chips){c.font=font(500,BODY);for(const row of m.chips){let x=xr;for(const[t,cw]of row){c.fillStyle='rgba(255,255,255,.09)';rr(c,x-cw,y,cw,38,19);c.fill();c.strokeStyle='rgba(127,227,220,.62)';c.lineWidth=1.2;rr(c,x-cw+.6,y+.6,cw-1.2,36.8,18.4);c.stroke();
    c.fillStyle=white;c.textAlign='center';c.fillText(t,x-cw/2,y+25);c.textAlign='right';x-=cw+8;}y+=46;}}
 }
 return{cv,w:W,h:TH,H,hot:m.hot||null};}
export const GRIP=[.16,.84];
// a slanted band of light with clear sides: slid across a sign once, when it settles, like gloss catching a lamp
export function drawSheen(){const cv=document.createElement('canvas');cv.width=256;cv.height=64;const c=cv.getContext('2d');c.transform(1,0,-.9,1,58,0);const g=c.createLinearGradient(96,0,160,0);
 g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(235,242,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(60,0,140,64);return cv;}

// the cable: a thin steel line with soft edges, stretched as long as it needs to be
export function drawCable(){const cv=document.createElement('canvas');cv.width=16;cv.height=8;const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,16,0);
 g.addColorStop(.18,'rgba(70,76,92,0)');g.addColorStop(.34,'rgba(70,76,92,.85)');g.addColorStop(.5,'rgba(236,240,246,.98)');g.addColorStop(.66,'rgba(96,103,120,.85)');g.addColorStop(.82,'rgba(70,76,92,0)');c.fillStyle=g;c.fillRect(0,0,16,8);return cv;}

// ---------------------------------------------------------------- in the place
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
// where a point of the place falls on screen (-1..1, y down) and how far ahead it is
const proj=(c,X,asp)=>{const d=[X[0]-c.p[0],X[1]-c.p[1],X[2]-c.p[2]],z=dot(d,c.m[2]);return[(dot(d,c.m[0])/z-(c.sx||0))/(c.ty*asp),(dot(d,c.m[1])/z-(c.sy||0))/c.ty,z];};
// the point of the place that is at (u,v) on screen, z ahead
const unproj=(c,u,v,z,asp)=>{const a=(c.sx||0)+u*c.ty*asp,b=(c.sy||0)+v*c.ty;return[0,1,2].map(i=>c.p[i]+z*(c.m[2][i]+a*c.m[0][i]+b*c.m[1][i]));};
const smax=(a,b,k)=>.5*(a+b+Math.sqrt((a-b)*(a-b)+k*k));
const svg=(n,cls='')=>`<svg viewBox="0 0 24 24" aria-hidden="true"${cls&&` class="${cls}"`}><path d="${ICON[n]}"/></svg>`;
// how far ahead a sign hangs when it is read (in camera heights)
const AHEAD={hall:4.6,rec:3,cor:3,gym:4.4,sg:3.2,long:3.8};
// the closing: how far into it the walk rests once before the neon is lit (evening has fallen, the sign is down and dark)
const EVE=.34;
// where in its stretch a sign is read: there it has its full size (0 = it comes down, 1 = it goes up)
export const READ=.55;

export function makeBoards({root,signal,E,P,place,LAST,closing,stopsOf={},view,wake,again,calm,scale,dragged}){
 const g=E.g,$=id=>root.querySelector('#w-'+id),spots=$('spots'),sayEl=$('say'),cue=$('cue');
 const at=Object.fromEntries(place.map(p=>[p.n,p]));
 // my pictures have see-through parts: they go to the GPU with colour already multiplied by alpha, which is what E.card expects
 const put=(n,cv)=>{E.drop(n);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);try{E.upload(n,cv);}finally{g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);}};
 const scratch=document.createElement('canvas');
 let fonts=false,sheet=null,spoke='';
 const say=t=>{if(t!==spoke){spoke=t;sayEl.textContent=t;}};
 // The signs are drawn on canvas, so the font must really be there first. The font list arrives with its style sheet, which can
 // come after this script: wait for the faces to exist, then load every weight the signs use. On a slow line the walk does
 // not wait: signs are drawn with what the phone has, and drawn again when the font arrives.
 (async()=>{const nap=t=>new Promise(r=>setTimeout(r,t)),faces=()=>{for(const f of document.fonts)if(/alexandria/i.test(f.family))return true;return false;},
   get=()=>Promise.all([400,500,600,700].map(w=>document.fonts.load(`${w} 20px Alexandria`,'إرث Erth 123'))).then(a=>a.every(l=>l.length>0),()=>false);
  for(let t=0;!faces()&&t<4000;t+=80)await nap(80);
  let ok=faces()&&await Promise.race([get(),nap(5000).then(()=>false)]);fonts=true;wake();
  for(let i=0;!ok&&i<30;i++){await nap(3000);if(faces()&&(ok=await get())){for(const s of signs)s.stale=true;NE.stale=true;wake();}}})();
 put('cable',drawCable());put('sheen',drawSheen());

 // ---- signs
 // the two signs outside follow the spot where the visitor stands in front of the closed door (stopsOf.entrance, 0..1 of the way)
 const doorway=(()=>{const f=stopsOf.entrance;if(!(f>.3&&f<=1))return null;const b=.99,r=Math.min(f,.975),a=Math.max(.3,Math.min((r-READ*b)/(1-READ),.86),r-.11);return{f:r,a,b};})();
 const signs=SIGNS.filter(d=>at[d.n]).map(d=>{if(doorway&&d.n==='bld')d=d.id==='floor'?{...d,at:[doorway.a,doorway.b],read:(doorway.f-doorway.a)/(doorway.b-doorway.a)}:{...d,at:[d.at[0],Math.min(d.at[1],doorway.a-.08)]};
  const p=at[d.n],L=p.z-p.a;return{d,n:d.n,a:p.a+L*d.at[0],b:p.a+L*d.at[1],z:p.z,p:0,on:0,tex:'sign_'+d.id,fit:null,m:null,U:0,stale:false,btn:null,
  text:d.kind==='count'?`${d.num} ${d.line}. ${d.cta}`:d.kind==='line'?d.text:[d.title,d.body,d.big,d.lead,...(d.items||d.chips||[])].filter(Boolean).join('. ')};});
 // how far under the top of the screen a sign hangs when it is read: 38 px on a short phone, more on a taller screen
 let TOP=38,topH=-1;const top=()=>{const H=view.clientHeight;if(H!==topH){topH=H;TOP=clamp(38+(H-540)*.1,38,72)+(parseFloat(getComputedStyle($('bar')).top)||0);}return TOP;};
 const widthOf=()=>{const W=view.clientWidth,H=view.clientHeight;return Math.min(.78*W,430,H*.86);};
 const makeSign=s=>{const U=clamp(1.12*widthOf()*scale()/BW,1.8,3.9);s.m=drawSign(s.d,U,scratch);put(s.tex,scratch);s.U=U;s.stale=false;for(const q of signs)if(q.n===s.n)q.fit=null;scratch.width=scratch.height=1;};
 // where a sign is on screen at walk position s: its centre (-1..1, y down), half its size, how far ahead, and the camera it is seen with
 const pose=(q,f,s,asp,H)=>{const c0=P.cam(q.n,s,asp),c={...c0,p:add(c0.p,c0.m[2],f.adv*(s-f.sr)/(q.b-q.a))},[x,y,z]=proj(c,f.X,asp);if(z<.3)return null;
  const wx=f.hw/(c.ty*asp*z),wy=q.m.H*f.k/2/(c.ty*z),lim=Math.max(.001,1-wx-.035);return{c,c0,x:lim*Math.tanh(x/lim),y:smax(y,-1+2*(top()*.5)/H+wy,.05),z,wx,wy};};
 // how a sign hangs. du: to the side (px), up: higher (px), ks: a little smaller, gmax: how much it may grow while you walk up to it
 const hang=(s,asp,W,H,du=0,up=0,ks=s.d.size||1,gmax=s.d.grow||1.42)=>{
  const m=s.m,wpx=Math.min(widthOf(),(H*.46)*BW/m.H)*ks,sr=lerp(s.a,s.b,s.rd??s.d.read??READ),c=P.cam(s.n,sr,asp),S=E.S[s.n],cA=P.cam(s.n,s.a,asp),cB=P.cam(s.n,s.b,asp),
   // where you really walk a long way while it is down (outside), it hangs further ahead, so it grows no more than elsewhere
   gone=Math.max(0,dot(add(cB.p,cA.p,-1),c.m[2])),D=Math.max(AHEAD[s.n]||3.4,gone/(1-1/Math.min(gmax,1.35)));
  const hw=wpx/W*c.ty*asp*D,k=2*hw/BW,wy=m.H*k/2/(c.ty*D),side=Math.max(0,1-wpx/W-28/W);
  // on a wide screen a sign can hang over a chosen part of the photo (d.px), away from something it should not hide
  const u=s.d.px!=null&&wpx/W<.5?clamp(((s.d.px-S.w/2)/S.f-(c.sx||0))/(c.ty*asp),-1+wpx/W+.04,1-wpx/W-.04):clamp(2*du/W,-side,side),X=unproj(c,u,-1+2*(top()-up)/H+wy,D,asp);
  // it grows as you come closer, as much in a flat place as in a deep one
  const zA=dot(add(X,cA.p,-1),c.m[2]),zB=dot(add(X,cB.p,-1),c.m[2]),R=cB.ty/cA.ty,G=clamp(zB>.3?zA/zB/R:9,Math.min(1.2,gmax),gmax);
  return{X,hw,k,sr,adv:2*(G*R*zB-zA)/(1+G*R),asp,W,H};};
 // Something in the photo that the signs of a place must leave in view (KEEP: its outline on the photo). All the signs of that
 // place then hang the same way: to the side, a little higher, a touch smaller, growing less: the least that keeps every one of
 // them clear of it, with air between, for the whole time it is down. If nothing does, they hang as everywhere else.
 const hung={};
 const roomFor=(n,asp,W,H)=>{
  const list=signs.filter(q=>q.n===n&&q.m&&q.d.px==null),key=[W,H,...list.map(q=>q.d.id+':'+q.m.H)].join(),h=hung[n];if(h&&h.key===key)return h.v;
  const S=E.S[n],pts=[],N=8,air=clamp(Math.min(W,H)*.02-1.5,6,24);
  for(const poly of KEEP[n])for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5));for(let j=0;j<k;j++)pts.push(E.at(S,lerp(a[0],b[0],j/k),lerp(a[1],b[1],j/k),0));}
  // where that outline is on screen at nine moments of each sign's stretch
  const seen=list.map(q=>{const o=[];for(let i=0;i<=N;i++){const c0=P.cam(n,lerp(q.a,q.b,i/N),asp),r=[];for(const v of pts){const[x,y,z]=proj(c0,v,asp),px=(x+1)/2*W,py=(y+1)/2*H;if(z>.1&&px>0&&px<W&&py>0&&py<H)r.push(px,py);}o.push(r);}return o;});
  const hit=(...a)=>{let worst=0;list.forEach((q,qi)=>{const f=hang(q,asp,W,H,...a);for(let i=0;i<=N;i++){const o=pose(q,f,lerp(q.a,q.b,i/N),asp,H);if(!o)continue;
    const L=(o.x-o.wx+1)/2*W,R=(o.x+o.wx+1)/2*W,T=(o.y-o.wy+1)/2*H,B=(o.y+o.wy+1)/2*H,r=seen[qi][i];
    for(let j=0;j<r.length;j+=2){const near=air-Math.hypot(Math.max(L-r[j],0,r[j]-R),Math.max(T-r[j+1],0,r[j+1]-B));if(near>worst)worst=near;}}});return worst;};
  let v=[];
  if(list.length&&hit()>0){let bc=1e9;const wide=Math.max(...list.map(q=>Math.min(widthOf(),(H*.46)*BW/q.m.H)));
   for(const ks of[1,.97,.94,.9,.86,.82])for(const gmax of[1.42,1.2])for(const up of[0,6,12].filter(x=>top()-x>=30||!x)){const lim=Math.max(0,(W-wide*ks)/2-14),step=Math.max(4,lim/24);
    for(let d=0;d<=lim+.01;d+=step)for(const sg of d?[-1,1]:[1]){const cost=d+up*1.5+(1-ks)*600+(gmax<1.42?10:0);if(cost<bc&&hit(sg*d,up,ks,gmax)<=0){v=[sg*d,up,ks,gmax];bc=cost;}}}}
  hung[n]={key,v};return v;};
 // the camera a sign is drawn with when the visitor has turned to the side: the sign itself stays where it hangs
 const turned=(n,s,asp,c,look)=>{if(!look)return c;const a=P.cam(n,s,asp),b=P.cam(n,s,asp,look);return{...b,p:add(c.p,add(b.p,a.p,-1))};};
 function fitSign(s,asp){const W=view.clientWidth,H=view.clientHeight;s.fit=hang(s,asp,W,H,...(KEEP[s.n]&&s.d.px==null?roomFor(s.n,asp,W,H):[]));}
 for(const s of signs)if(s.d.kind==='count'){const b=s.btn=document.createElement('button');b.type='button';b.className='hot';b.tabIndex=-1;b.setAttribute('aria-label',s.text);b.setAttribute('aria-haspopup','dialog');spots.append(b);
  b.addEventListener('click',()=>{if(!dragged())openSheet('ex',b);});}

 // ---- points in the clinics
 const points=POINTS.filter(d=>at[d.n]&&E.S[d.n]).map(d=>{const b=document.createElement('button');b.type='button';b.className='w-pt';b.tabIndex=-1;b.innerHTML='<b></b>';b.setAttribute('aria-label',`${UI.exam}: ${d.title}`);b.setAttribute('aria-haspopup','dialog');spots.append(b);
  const o={d,n:d.n,b,X:null,on:false,key:''};b.addEventListener('click',()=>{if(!dragged()){cueOff(true);openSheet(o,b);}});return o;});
 const spot=(n,[x,y],i=0)=>{const S=E.S[n],L=S.layers[i];if(S.old){x+=S.old[0];y+=S.old[1];}if(!L||x<L.box[0]||x>L.box[2]||y<L.box[1]||y>L.box[3])i=0;return E.at(S,x,y,i);};
 const inside=(x,y,W,H,m=26)=>x>m&&x<W-m&&y>64&&y<H-96;
 // A point sits on its thing. On a narrow screen the thing can stay outside the picture for most of the visit: then the
 // point takes the next spot written for it (alt: another part of the same thing, or what stands next to it) that is in view.
 const where=(o,asp,W,H)=>{const p=at[o.n],end=closing&&o.n===closing.n?closing.from:p.z;let best=null,most=-1;
  for(const[q,l]of[[o.d.px,o.d.layer],...(o.d.alt||[])]){const X=spot(o.n,q,l);let n=0;
   for(let i=0;i<=12;i++){const[x,y,z]=proj(P.cam(o.n,lerp(p.a,end,i/12),asp),X,asp);if(z>.1&&inside((x+1)/2*W,(y+1)/2*H,W,H,46))n++;}
   if(n>=4)return X;if(n>most){most=n;best=X;}}
  return best;};
 let cueState=0,cueT=0,cueAt=0;      // 0 not shown yet, 1 showing, 2 done
 const cueOff=done=>{clearTimeout(cueT);if(cueState===1){cue.classList.remove('on');cueState=done||performance.now()-cueAt>1500?2:0;}else if(done)cueState=2;};

 // ---- the sheet: exercises, or what we examine
 const sh=$('sheet'),veil=$('veil'),shT=$('sheet-t'),shK=$('sheet-k'),shN=$('sheet-n'),shB=$('sheet-b');let opener=null;
 function openSheet(what,from){
  opener=from;sheet=what;shB.textContent='';
  if(what==='ex'){shT.textContent=EXERCISES.title;shN.textContent=EXERCISES.note;shN.hidden=false;shK.hidden=true;
   const ul=document.createElement('ul');ul.className='exs';for(const[t,u]of EXERCISES.list){const li=document.createElement('li'),a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.innerHTML=`<i>${svg('play')}</i><span></span>${svg('out','o')}`;
    a.children[1].textContent=t;if(/^[A-Za-z ]+$/.test(t))a.children[1].lang='en';a.setAttribute('aria-label',`${t}. ${UI.open}`);li.append(a);ul.append(li);}
   const all=document.createElement('a');all.className='all';all.href=EXERCISES.all[1];all.target='_blank';all.rel='noopener';all.innerHTML=`<span></span>${svg('out')}`;all.firstChild.textContent=EXERCISES.all[0];shB.append(ul,all);
  }else{shT.textContent=what.d.title;shN.hidden=true;shK.hidden=false;shK.textContent=UI.exam;what.b.setAttribute('aria-expanded','true');
   const ul=document.createElement('ul');ul.className='chk';
   for(const[i,t]of what.d.items){const li=document.createElement('li');li.innerHTML=`<i>${svg(i)}</i><span></span>`;li.lastChild.textContent=t;ul.append(li);}shB.append(ul);}
  sh.hidden=false;veil.hidden=false;sh.getBoundingClientRect();sh.classList.add('on');veil.classList.add('on');setTimeout(()=>(sh.querySelector('a')||$('x')).focus({preventScroll:true}),calm?0:120);wake();}
 function closeSheet(){if(!sheet)return;if(sheet!=='ex')sheet.b.removeAttribute('aria-expanded');sheet=null;sh.classList.remove('on');veil.classList.remove('on');
  setTimeout(()=>{if(!sheet){sh.hidden=true;veil.hidden=true;}},calm?0:420);(opener&&opener.classList.contains('on')?opener:view).focus({preventScroll:true});opener=null;wake();}
 $('x').addEventListener('click',closeSheet);veil.addEventListener('click',closeSheet);
 addEventListener('keydown',e=>{if(!sheet)return;if(e.key==='Escape'){e.preventDefault();closeSheet();}
  else if(e.key==='Tab'){const f=[...sh.querySelectorAll('a,button')],i=f.indexOf(document.activeElement);if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus();}}},{signal});

 // ---- the closing: evening in his clinic, then the slogan lights up line by line
 const againB=$('again');againB.addEventListener('click',()=>{againB.classList.remove('on');again();});
 const NE={step:0,L:null,back:null,lines:[],U:0,p:0,lit:[0,0,0],t0:[-9,-9,-9],on:[false,false,false],fit:null,done:false,stale:false};
 const AT=[.5,.655,.81],NIGHT=[.15,.165,.33],RGB=NEONC.map(c=>[1,3,5].map(i=>parseInt(c[1].slice(i,i+2),16)/255));
 const neonW=()=>{const W=view.clientWidth,H=view.clientHeight;return Math.min(.84*W,500,NE.L?H*.5*NW/NE.L.h:1e9);};
 function makeNeon(){
  if(NE.step===0){NE.L=neonLayout(scratch.getContext('2d'));NE.U=clamp(1.12*neonW()*scale()/NW,1.6,3.4);NE.back=drawNeonBack(NE.U,NE.L);put('neon_back',NE.back.cv);free(NE.back.cv);NE.back.cv=null;NE.lines=[];}
  else if(NE.step<4){const l=drawNeonLine(NE.step-1,NE.U,NE.L);put('neon_'+(NE.step-1),l.cv);NE.lines.push(l);}
  else{const e=drawNeonEcho(NE.lines);put('neon_echo',e);free(e);for(const l of NE.lines){free(l.cv);l.cv=null;}NE.fit=null;NE.stale=false;}
  NE.step++;}
 function fitNeon(asp){const W=view.clientWidth,H=view.clientHeight,L=NE.L,c=P.cam(closing.n,closing.to,asp),D=2.3,hw=neonW()/W*c.ty*asp*D,k=2*hw/NW,wy=L.h*k/2/(c.ty*D);
  NE.fit={X:unproj(c,0,-1+2*Math.max(top()+2,H*.3-wy*H/2)/H+wy,D,asp),hw,k,asp,W,H};}
 // light that falls on what is already in the picture: wall, wood and bed get brighter in their own colours
 const LP=(()=>{const sh=(t,src)=>{const o=g.createShader(t);g.shaderSource(o,src);g.compileShader(o);return o;},p=g.createProgram();
  g.attachShader(p,sh(g.VERTEX_SHADER,'#version 300 es\nin vec2 p;uniform vec4 r;out vec2 u;void main(){u=p;gl_Position=vec4(r.xy+p*r.zw,0.,1.);}'));
  g.attachShader(p,sh(g.FRAGMENT_SHADER,'#version 300 es\nprecision mediump float;in vec2 u;uniform vec3 k;out vec4 o;void main(){float d=dot(u,u),f=exp(-d*3.2)*(1.-smoothstep(.5,1.,d));o=vec4(k*f,1.);}'));
  g.bindAttribLocation(p,0,'p');g.linkProgram(p);const va=g.createVertexArray(),b=g.createBuffer();g.bindVertexArray(va);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
  g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.bindVertexArray(null);return{p,va,r:g.getUniformLocation(p,'r'),k:g.getUniformLocation(p,'k')};})();
 const light=(x,y,rx,ry,col,I)=>{if(I<.004)return;g.useProgram(LP.p);g.bindVertexArray(LP.va);g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.DST_COLOR,g.ONE);g.uniform4f(LP.r,x,-y,rx,ry);
  for(let n=Math.ceil(I),i=0;i<n;i++){const v=I/n;g.uniform3f(LP.k,col[0]*v,col[1]*v,col[2]*v);g.drawArrays(g.TRIANGLE_STRIP,0,4);}
  g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.enable(g.DEPTH_TEST);g.bindVertexArray(null);};
 // a tube that has just been switched on: it stutters, then holds
 const FLICK=[[0,0],[.03,.9],[.075,.1],[.13,.8],[.175,.16],[.27,1],[.34,.6],[.41,1],[.95,.93],[1.7,1]];
 const flick=t=>{if(calm)return clamp(t/.3);let i=0;while(i<FLICK.length-2&&t>FLICK[i+1][0])i++;const[a,b]=[FLICK[i],FLICK[i+1]];return lerp(a[1],b[1],clamp((t-a[0])/(b[0]-a[0])));};
 const part=s=>closing?clamp((s-closing.from)/(closing.to-closing.from)):0,dimOf=f=>ss(.03,.4,f);
 function closingFrame(s,asp,dt,front,now,look){
  const W=view.clientWidth,H=view.clientHeight,f=front===closing.n?part(s):0;let busy=false;
  const want=f>.2&&NE.step>4&&!NE.stale;if(NE.p!==+want){NE.p=clamp(NE.p+(want?dt/(calm?.25:.8):-dt/(calm?.2:.45)));busy=true;}
  let all=true;
  for(let i=0;i<3;i++){const on=NE.p>.9&&(NE.on[i]?f>AT[i]-.035:f>=AT[i])&&(i===0||(NE.on[i-1]&&now-NE.t0[i-1]>.3));
   if(on&&!NE.on[i])NE.t0[i]=now;NE.on[i]=on;const to=on?flick(now-NE.t0[i]):0;
   if(on?now-NE.t0[i]<1.75:NE.lit[i]>0)busy=true;NE.lit[i]=on?to:Math.max(0,NE.lit[i]-dt/.16);if(NE.lit[i]<.97)all=false;}
  const end=all&&f>.985;if(end!==NE.done){NE.done=end;againB.classList.toggle('on',end);againB.tabIndex=end?0:-1;if(end)say(NEON.join(' '));}
  if(NE.p<=0)return busy;
  if(!NE.fit||NE.fit.asp!==asp||NE.fit.W!==W||NE.fit.H!==H)fitNeon(asp);
  const F=NE.fit,L=NE.L,c=P.cam(closing.n,s,asp),cl=turned(closing.n,s,asp,c,look),lamp=(x,y,rx,ry,col,I)=>{if(cl!==c){const q=proj(cl,unproj(c,x,y,z,asp),asp);x=q[0];y=q[1];}light(x,y,rx,ry,col,I);};let[x,y,z]=proj(c,F.X,asp);if(z<.3)return busy;
  const k=F.k,wx=F.hw/(c.ty*asp*z),wy=L.h*k/2/(c.ty*z),u=1/(c.ty*z),e=calm?1:1-Math.pow(1-NE.p,3),a=clamp(NE.p*2.2);y-=(1-e)*(2*wy+.3);
  const ly=i=>y-wy+(NPAD+(i+.5)*L.pitch-L.F*.08)*k*u,sum=NE.lit[0]+NE.lit[1]+NE.lit[2],mix=[0,1,2].map(j=>(RGB[0][j]*NE.lit[0]+RGB[1][j]*NE.lit[1]+RGB[2][j]*NE.lit[2])/Math.max(sum,.001));
  // the light on the room, before the sign itself
  for(let i=0;i<3;i++)lamp(x,ly(i),wx*1.75,wy*.95,RGB[i],1.5*NE.lit[i]*a);
  lamp(x,y,wx*2.7,wy*2.4,mix,1.05*sum/3*a);lamp(x*.6,y+wy*2.25,wx*1.7,wy*.95,mix,1.25*sum/3*a);
  for(let i=0;i<3;i++)if(NE.lit[i]>0){const yy=y+wy+.05+(y+wy-ly(i))*.5+wy*.16;E.card(cl,'neon_echo',unproj(c,x,yy,z,asp),mul(c.m[0],NE.lines[0].w/2*k*1.04),mul(c.m[1],-NE.lines[0].h/2*k*.8),.3*NE.lit[i]*a,{add:1,r:[0,i/3,1,(i+1)/3]});}
  cables(c,cl,asp,x,y,z,wy,k,a,GRIP,NW);
  const B=NE.back;E.card(cl,'neon_back',add(unproj(c,x,y,z,asp),c.m[1],(B.h/2-B.mt-L.h/2)*k),mul(c.m[0],B.w/2*k),mul(c.m[1],B.h/2*k),a);
  for(let i=0;i<3;i++)if(NE.lit[i]>0)E.card(cl,'neon_'+i,unproj(c,x,ly(i),z,asp),mul(c.m[0],NE.lines[i].w/2*k),mul(c.m[1],NE.lines[i].h/2*k),NE.lit[i]*a,{add:1});
  if(NE.done)againB.style.top=Math.min(H-150,(y+wy+1)/2*H+20).toFixed(0)+'px';
  return busy;}
 const cables=(c,cl,asp,x,y,z,wy,k,a,ins,w=BW)=>{const top=y-wy-10.5*k/(c.ty*z),over=cl===c?1.2:1.5,len=(top+over)*c.ty*z;if(len<=0)return;
  for(const gx of ins){const o=unproj(c,x,top-(top+over)/2,z,asp);E.card(cl,'cable',add(o,c.m[0],(gx-.5)*w*k),mul(c.m[0],1.7*k),mul(c.m[1],len/2),a);}};

 return{
  get modal(){return!!sheet;},get _(){return{NE,signs,points,hung};},
  // evening: the pictures of his clinic are multiplied by this
  ex(s){const d=closing?dimOf(part(s)):0;if(d<=0)return null;const v=NIGHT.map(k=>lerp(1,k,d));return n=>n===closing.n?v:null;},
  // a place came near: draw its signs. Says true when it did some work, so only one thing is made per frame
  near(n){if(!fonts)return false;for(const s of signs)if(s.n===n&&(!E.T[s.tex]||s.stale)){makeSign(s);return true;}
   if(closing&&n===closing.n){if(NE.stale&&NE.step>4)NE.step=0;if(NE.step<5){makeNeon();return true;}}return false;},
  drop(n){for(const s of signs)if(s.n===n){E.drop(s.tex);s.p=0;}if(closing&&n===closing.n){for(const t of['neon_back','neon_0','neon_1','neon_2','neon_echo'])E.drop(t);NE.step=0;NE.p=0;NE.lit=[0,0,0];NE.on=[false,false,false];}},
  // where the walk should come to rest (walk positions): each sign where it is read, each clinic where most of its rings are
  // in view on this screen (the middle of the longest such stretch), and the evening of the closing, the neon still dark
  stops(asp){const W=view.clientWidth,H=view.clientHeight,out=signs.filter(q=>q.d.stop!==false).map(q=>lerp(q.a,q.b,q.d.read??READ));
   for(const n of new Set(points.map(o=>o.n))){const p=at[n],end=closing&&n===closing.n?closing.from:p.z,os=points.filter(o=>o.n===n),K=40,cnt=[];
    for(const o of os){const key=W+'x'+H;if(o.key!==key){o.key=key;o.X=where(o,asp,W,H);}}
    for(let i=0;i<=K;i++){const c=P.cam(n,lerp(p.a,end,i/K),asp);let k=0;for(const o of os){const[x,y,z]=proj(c,o.X,asp);if(z>.1&&inside((x+1)/2*W,(y+1)/2*H,W,H))k++;}cnt.push(k);}
    const most=Math.max(...cnt);let best=[K/2,K/2],from=-1;for(let i=0;i<=K+1;i++){if(i<=K&&cnt[i]===most){if(from<0)from=i;}else if(from>=0){if(i-1-from>best[1]-best[0]||best[0]===best[1]&&cnt[best[0]]!==most)best=[from,i-1];from=-1;}}
    let v=clamp((best[0]+best[1])/2/K,.12,.88);const q=signs.find(q=>q.n===n);
    // a sign hangs there too (his clinic): rest where it is read, as near to that as the rings stay in view, and read it there
    if(q){const w=(lerp(q.a,q.b,READ)-p.a)/(end-p.a),e=Math.min(2,(best[1]-best[0])/2);v=clamp(clamp(w,(best[0]+e)/K,(best[1]-e)/K),.12,.88);const rd=clamp((lerp(p.a,end,v)-q.a)/(q.b-q.a),.12,.9);if(rd!==q.rd){q.rd=rd;q.fit=null;}}
    out.push(lerp(p.a,end,v));}
   return out;},
  fit(){topH=-1;for(const s of signs){s.fit=null;if(E.T[s.tex]&&Math.abs(clamp(1.12*widthOf()*scale()/BW,1.8,3.9)/s.U-1)>.18)s.stale=true;}NE.fit=null;if(NE.step>4&&Math.abs(clamp(1.12*neonW()*scale()/NW,1.6,3.4)/NE.U-1)>.18)NE.stale=true;},
  cut(){for(const s of signs)s.p=0;NE.p=0;NE.lit=[0,0,0];NE.on=[false,false,false];if(NE.done){NE.done=false;againB.classList.remove('on');againB.tabIndex=-1;}},
  frame(s,asp,dt,r,look=0){
   const W=view.clientWidth,H=view.clientHeight,front=r&&r.q?r.q.n:'';let busy=false;
   // ---- signs: one at a time; it comes down on its cables, and goes up again before you reach it
   const cur=signs.find(q=>q.p>0);
   for(const q of signs){
    const want=!sheet||q.btn?s>=q.a&&s<=q.b&&front===q.n&&!!E.T[q.tex]&&!q.stale&&(!cur||cur===q||cur.p<.06):0;
    if(want&&!q.on)say(q.text);q.on=want;
    // the first sign is already up when the walk opens
    if(want&&q.d.up&&q.p===0&&(!root.classList.contains('on')||$('fade').classList.contains('on')))q.p=1;
    if(q.p!==+want){q.p=clamp(q.p+(want?dt/(calm?.25:.62):-dt/(calm?.2:.4)));busy=true;}
    if(q.btn){const live=want&&q.p>.7;if(live!==q.live){q.live=live;q.btn.classList.toggle('on',live);q.btn.tabIndex=live?0:-1;}}
    if(q.p<=0)continue;
    if(!q.fit||q.fit.asp!==asp||q.fit.W!==W||q.fit.H!==H)fitSign(q,asp);
    const f=q.fit,m=q.m,o=pose(q,f,s,asp,H);if(!o)continue;const{c,x,z,wx,wy}=o,cl=turned(q.n,s,asp,c,look);let y=o.y;
    const out=ss(q.z,lerp(q.b,q.z,.3),s),e=calm?1:(1-Math.pow(1-q.p,3))*out,a=clamp(q.p*2.4)*out;if(a<=0)continue;y-=(1-e)*(2*wy+.3);
    cables(c,cl,asp,x,y,z,wy,f.k,a,GRIP);
    E.card(cl,q.tex,add(unproj(c,x,y,z,asp),c.m[1],(m.h/2-MT-m.H/2)*f.k),mul(c.m[0],m.w/2*f.k),mul(c.m[1],m.h/2*f.k),a);
    if(want&&!calm&&q.p>.42&&q.p<1){const t=(q.p-.42)/.58,u=.72-t*.94;E.card(cl,'sheen',unproj(c,x,y,z,asp),mul(c.m[0],(BW/2-3)*f.k),mul(c.m[1],(m.H/2-3)*f.k),Math.sin(Math.PI*t)*.42*a,{add:1,r:[u,0,u+.5,1]});}
    if(q.btn&&q.live){let x0=x-wx,x1=x+wx,y0=y-wy,y1=y+wy;if(cl!==c){const P4=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([u,v])=>proj(cl,unproj(c,u,v,z,asp),asp));x0=Math.min(...P4.map(p=>p[0]));x1=Math.max(...P4.map(p=>p[0]));y0=Math.min(...P4.map(p=>p[1]));y1=Math.max(...P4.map(p=>p[1]));}
     const pw=(x1-x0)/2*W,ph=(y1-y0)/2*H;q.btn.style.cssText=`width:${pw.toFixed(1)}px;height:${ph.toFixed(1)}px;transform:translate(${((x0+1)/2*W).toFixed(1)}px,${((y0+1)/2*H).toFixed(1)}px)`;}
   }
   // ---- points: small rings that sit on the things we examine
   let seen=false;
   for(const o of points){
    const p=at[o.n];let on=front===o.n&&r.k<.02&&s>=p.a&&s<=(closing&&o.n===closing.n?closing.from:p.z)&&!sheet|| (sheet===o);
    if(on){const key=W+'x'+H;if(o.key!==key){o.key=key;o.X=where(o,asp,W,H);}const c=P.cam(o.n,s,asp,look),[x,y,z]=proj(c,o.X,asp),X=(x+1)/2*W,Y=(y+1)/2*H;on=z>.1&&inside(X,Y,W,H);if(on){o.b.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;seen=true;}}
    if(on!==o.on){o.on=on;o.b.classList.toggle('on',on);o.b.tabIndex=on?0:-1;}}
   if(closing&&closingFrame(s,asp,dt,front,performance.now()/1000,look))busy=true;
   if(seen&&cueState===0&&!sheet){cueState=1;cueAt=performance.now();cue.classList.add('on');say(UI.cue);cueT=setTimeout(()=>cueOff(true),9000);}
   else if(!seen&&cueState===1)cueOff(false);
   return busy;}};
}

// ---------------------------------------------------------------- the closing: the slogan in neon
// Drawn once on canvas with layered blurs; while it plays only the brightness of each line changes.
// Design px again: the panel is NW wide when the walk ends on a 381 px phone.
export const NW=320,NPAD=26,NHM=64;                       // panel width, air inside it, room around a line for its glow
const NEONC=[['#3ff0e6','#3fe3f4','#48d2ff'],['#52c6ff','#7696ff','#9a6bff'],['#9a6bff','#c274ff','#ff84d4']];   // right to left, line by line
export function neonLayout(c){let F=60;c.font=font(NWT,F);const w=Math.max(...NEON.map(t=>c.measureText(t).width));F=F*(NW-2*NPAD-34)/w;const pitch=F*1.46;return{F,pitch,h:Math.round(NPAD*2+pitch*3-F*.2)};}
const NWT=400;
// the letters as glass tubes, white on clear: everything else is made from this
function tubes(text,L,U,W,H,fat){const cv=document.createElement('canvas');cv.width=Math.ceil(W*U);cv.height=Math.ceil(H*U);const c=cv.getContext('2d');c.setTransform(U,0,0,U,0,0);c.direction='rtl';c.textAlign='center';c.textBaseline='alphabetic';
 c.font=font(NWT,L.F);c.lineJoin=c.lineCap='round';c.fillStyle=c.strokeStyle='#fff';const y=H/2+L.F*.3;if(fat>0){c.lineWidth=fat;c.strokeText(text,W/2,y);}c.fillText(text,W/2,y);
 if(fat<0){c.globalCompositeOperation='destination-out';c.lineWidth=-fat;c.strokeText(text,W/2,y);}return cv;}
const free=(...a)=>{for(const cv of a)if(cv)cv.width=cv.height=0;};
const tint=(src,paint)=>{const cv=document.createElement('canvas');cv.width=src.width;cv.height=src.height;const c=cv.getContext('2d');c.drawImage(src,0,0);c.globalCompositeOperation='source-in';c.fillStyle=paint(c);c.fillRect(0,0,cv.width,cv.height);return cv;};
const ramp=(cols,U,W)=>c=>{const g=c.createLinearGradient(W*U-NHM*U,0,NHM*U,0);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g;};
// a picture with its own blurred light around it
const haze=(c,src,blur,alpha,n=1)=>{c.save();c.setTransform(1,0,0,1,0,0);c.shadowColor='#fff';c.shadowBlur=blur;c.globalAlpha=alpha;for(let i=0;i<n;i++)c.drawImage(src,0,0);c.restore();};
// one line, lit: a hot core, the coloured glass around it and the light it throws. Meant to be added to the picture.
export function drawNeonLine(i,U,L){
 const W=NW+2*NHM,H=L.pitch+2*NHM,F=L.F,body=tubes(NEON[i],L,U,W,H,F*.075),core=tubes(NEON[i],L,U,W,H,-F*.03),paint=ramp(NEONC[i],U,W);
 const glow=document.createElement('canvas');glow.width=body.width;glow.height=body.height;let c=glow.getContext('2d');
 haze(c,body,F*1.15*U,.6,3);haze(c,body,F*.45*U,.66);haze(c,body,F*.17*U,.82);haze(c,body,F*.055*U,.9);
 const out=document.createElement('canvas');out.width=body.width;out.height=body.height;c=out.getContext('2d');
 const a=tint(glow,paint),b=tint(body,paint);c.drawImage(a,0,0);c.drawImage(b,0,0);
 // the core: almost white, thinner than the glass, so the colour stays at its rim
 c.save();c.shadowColor='rgba(255,255,255,.85)';c.shadowBlur=F*.03*U;c.globalAlpha=.96;c.drawImage(core,0,0);c.restore();free(a,b,glow,body,core);
 return{cv:out,w:W,h:H};}
// what the floor and the bed give back: the three lines small and soft, one under the other
export function drawNeonEcho(lines){const w=Math.ceil(lines[0].cv.width/12),h=Math.ceil(lines[0].cv.height/12),cv=document.createElement('canvas');cv.width=w;cv.height=h*3;const c=cv.getContext('2d');
 lines.forEach((l,i)=>{const t=document.createElement('canvas');t.width=w;t.height=h;t.getContext('2d').drawImage(l.cv,0,0,w,h);c.save();c.beginPath();c.rect(0,i*h,w,h);c.clip();c.globalAlpha=.16;
  for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)if(x*x+y*y<6)c.drawImage(t,x*1.2,i*h+y*1.2);c.restore();free(t);});return cv;}
// the panel that carries it, with the tubes dark
export function drawNeonBack(U,L){
 const MXn=30,MTn=16,MBn=40,W=NW+2*MXn,H=L.h+MTn+MBn,cv=document.createElement('canvas');cv.width=Math.ceil(W*U);cv.height=Math.ceil(H*U);const c=cv.getContext('2d');c.setTransform(U,0,0,U,0,0);
 const x=MXn,y=MTn,R=14;c.save();c.shadowColor='rgba(0,0,10,.5)';c.shadowBlur=30*U;c.shadowOffsetY=14*U;c.fillStyle='rgba(6,8,26,.55)';rr(c,x+6,y+8,NW-12,L.h-10,R);c.fill();c.restore();
 c.globalCompositeOperation='destination-out';rr(c,x,y,NW,L.h,R);c.fill();c.globalCompositeOperation='source-over';
 let g=c.createLinearGradient(0,y,0,y+L.h);g.addColorStop(0,'rgba(17,20,52,.93)');g.addColorStop(1,'rgba(6,7,24,.95)');c.fillStyle=g;rr(c,x,y,NW,L.h,R);c.fill();
 c.save();rr(c,x,y,NW,L.h,R);c.clip();g=c.createLinearGradient(x,y,x+NW*.7,y+L.h);g.addColorStop(0,'rgba(170,200,255,.10)');g.addColorStop(.38,'rgba(170,200,255,.02)');g.addColorStop(.385,'rgba(170,200,255,0)');c.fillStyle=g;c.fillRect(x,y,NW,L.h);c.restore();
 c.lineWidth=1;c.strokeStyle='rgba(160,190,255,.30)';rr(c,x+.5,y+.5,NW-1,L.h-1,R-.5);c.stroke();c.strokeStyle='rgba(200,225,255,.42)';c.beginPath();c.moveTo(x+R,y+.6);c.lineTo(x+NW-R,y+.6);c.stroke();
 for(const[sx,sy]of[[13,13],[NW-13,13],[13,L.h-13],[NW-13,L.h-13]]){g=c.createRadialGradient(x+sx-1,y+sy-1,.3,x+sx,y+sy,3.4);g.addColorStop(0,'#e8edf6');g.addColorStop(1,'#5b6274');c.fillStyle=g;c.beginPath();c.arc(x+sx,y+sy,3.2,0,7);c.fill();}
 for(const gx of GRIP){const X=x+NW*gx;g=c.createLinearGradient(X-4,0,X+4,0);g.addColorStop(0,'#4a5060');g.addColorStop(.35,'#d5dae4');g.addColorStop(.6,'#8d94a4');g.addColorStop(1,'#3b404d');c.fillStyle=g;rr(c,X-3.6,y-11,7.2,15.5,1.6);c.fill();}
 // dark tubes: glass that is waiting
 NEON.forEach((t,i)=>{const Wl=NW+2*NHM,Hl=L.pitch+2*NHM,b=tubes(t,L,U,Wl,Hl,L.F*.075),k=tubes(t,L,U,Wl,Hl,-L.F*.03),ox=(x-NHM)*U,oy=(y+NPAD+i*L.pitch-NHM-L.F*.08)*U;c.save();c.setTransform(1,0,0,1,0,0);
  const tb=tint(b,()=>'rgba(96,112,160,.30)'),tk=tint(k,()=>'rgba(200,214,245,.34)');c.globalAlpha=.9;c.drawImage(tb,ox,oy);c.globalAlpha=.55;c.drawImage(tk,ox-.6*U,oy-.8*U);c.restore();free(b,k,tb,tk);});
 return{cv,w:W,h:H,mx:MXn,mt:MTn};}
