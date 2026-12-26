// The walk, version 4: one person walking from the street to the last clinic.
// Every place is a photo laid on its own true geometry. The camera really moves through it (KEYS: where, and which part of
// the photo is framed); at the spot the photo was taken, looking straight, the picture is the photo itself.
// - Doors are walked through: the camera of the place goes up to the door and through its plane; the next place is drawn
//   behind the opening with its own camera, which comes from behind its first position at the very same speed.
// - Where there is no door, a near wall passes close by and the next place is behind it, already moving.
// - walked(s): metres walked. All cameras move by it, so speed and step never break between two places.
// - look: a true turn of the head about the camera's own position, as far as the photo holds (look(s,asp)).
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t,ease=o=>o*o*(3-2*o);
// turn about the upright axis; plus = to the right
const rotY=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c];};
// smooth (C1) interpolation with monotone tangents: no overshoot, no jumps. m0: the slope it starts with (optional)
function spline(K,m0){const n=K.length,d=K[0][1].length,m=K.map(()=>Array(d).fill(0));if(n<2)return()=>K[0][1];
 for(let i=1;i<n-1;i++)for(let k=0;k<d;k++){const h0=K[i][0]-K[i-1][0],h1=K[i+1][0]-K[i][0],a=(K[i][1][k]-K[i-1][1][k])/h0,b=(K[i+1][1][k]-K[i][1][k])/h1;m[i][k]=a*b<=0?0:3*(h0+h1)/((2*h1+h0)/a+(h1+2*h0)/b);}
 for(let k=0;k<d;k++){const a=(K[1][1][k]-K[0][1][k])/(K[1][0]-K[0][0]);m[0][k]=m0?(a*m0[k]<=0?0:Math.sign(a)*Math.min(Math.abs(m0[k]),3*Math.abs(a))):a;m[n-1][k]=(K[n-1][1][k]-K[n-2][1][k])/(K[n-1][0]-K[n-2][0]);}
 return s=>{s=clamp(s,K[0][0],K[n-1][0]);let i=0;while(i<n-2&&s>K[i+1][0])i++;const h=K[i+1][0]-K[i][0],t=(s-K[i][0])/h,t2=t*t,t3=t2*t;
  return K[i][1].map((a,k)=>(2*t3-3*t2+1)*a+(t3-2*t2+t)*h*m[i][k]+(3*t2-2*t3)*K[i+1][1][k]+(t3-t2)*h*m[i+1][k]);};}
const orth=m=>{const f=unit(m[2]),k=dot(m[0],f),r=unit(m[0].map((v,i)=>v-k*f[i]));return[r,cross(f,r),f];};
const hinge=(h,a)=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,h[0]-c*h[0]-s*h[2],0,h[2]+s*h[0]-c*h[2],1];};
const turnV=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[c*v[0]+s*v[2],0,-s*v[0]+c*v[2]];};
const flat=v=>[v[0],0,v[2]];

export function makePath(E,data,{SEQ,KEYS,VIEW,LAST,UNIT={},STEP={},LOOK={},DOORS={}}){
 const S=E.S,X=data.extra||{},OUT=data.out&&data.out.path&&S.bld?data.out:null;
 // VIEW of keys.js: for an old place the part of the photo the frame may use. A new place (ROOMS) brings its own view (the photo's
 // rectangle, s.view); VIEW then only says how far the frame may run past the photo's sides on wide screens (plain walls carry on there)
 for(const n in VIEW||{})if(S[n]){const s=S[n],V=VIEW[n];if(s.view){const o=s.old||[0,0];s.frame=[Math.min(s.view[0],V[0]+o[0]),s.view[1],Math.max(s.view[2],V[2]+o[0]),s.view[3]];}else s.view=V;}
 const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],I4=T(0,0,0);
 const A=SEQ.map((q,i)=>q.n==='bld'&&!OUT?{n:'bld',fx:'mix',x:[q.x[1]-2,q.x[1]],i}:{...q,i,x:[...q.x]}),N=A.length,at=n=>A.find(q=>q.n===n),arr=A.map((q,i)=>i?A[i-1].x[1]:0);
 const api={steps:true};
 const unitOf=n=>UNIT[n]||(S[n]&&S[n].m)||1.5;
 const axes=n=>{const R=S[n].R;return[0,1,2].map(j=>[R[0][j],R[1][j],R[2][j]]);},AX={};for(const n in S)AX[n]=axes(n);
 // ---- the glass door photo lives inside the corridor photo's world (hall): p_hall = s*Q*p_door + t
 const link=g=>{const q=g.Q;return{s:g.s,out:p=>[0,1,2].map(i=>g.s*dot(q[i],p)+g.t[i]),back:m=>m.map(r=>[0,1,2].map(i=>dot(q[i],r))),in_:p=>{const d=p.map((v,i)=>v-g.t[i]);return[0,1,2].map(j=>(q[0][j]*d[0]+q[1][j]*d[1]+q[2][j]*d[2])/g.s);},m:m=>m.map(r=>[0,1,2].map(j=>q[0][j]*r[0]+q[1][j]*r[1]+q[2][j]*r[2]))};};
 // (X.regh was measured with the first geometry of the door photo, whose opening had the corners OLDH. ROOMS' new door place
 // has the same photo spot but another unit and a slightly other tilt: the link follows from the opening's corners in both.)
 const OLDH=[[-.871,-.671,3.003],[.433,-.653,2.975],[.426,.972,2.976],[-.871,.973,3.003]];
 const relink=g=>{const H=S.door.door&&S.door.door.hole;if(!H)return g;const k=Math.sqrt(H.reduce((a,p)=>a+dot(p,p),0)/OLDH.reduce((a,p)=>a+dot(p,p),0)),cen=P=>unit([0,1,2].map(i=>P[0][i]+P[1][i]+P[2][i]+P[3][i])),
   a=cen(OLDH),b=cen(H),ax=cross(a,b),sn=Math.hypot(...ax),cs=dot(a,b),u=sn>1e-9?ax.map(v=>v/sn):[0,1,0],
   // Rr: the smallest turn that brings the old opening's middle onto the new one (Rodrigues); p_new = k Rr p_old
   Rr=[0,1,2].map(i=>[0,1,2].map(j=>(i===j?cs:0)+(1-cs)*u[i]*u[j]+sn*(i===j?0:(i===0&&j===1?-u[2]:i===1&&j===0?u[2]:i===0&&j===2?u[1]:i===2&&j===0?-u[1]:i===1&&j===2?-u[0]:u[0]))));
  return{s:g.s/k,t:g.t,Q:[0,1,2].map(i=>[0,1,2].map(j=>g.Q[i][0]*Rr[j][0]+g.Q[i][1]*Rr[j][1]+g.Q[i][2]*Rr[j][2]))};};
 const LD=X.regh&&S.hall&&S.door?link(relink(X.regh)):null,RIG=!!(LD&&at('hall')&&at('door')&&at('door').i===at('hall').i+1);
 UNIT={...UNIT};if(RIG&&!UNIT.door)UNIT.door=unitOf('hall')*LD.s;

 // ================================================================ doors
 const quadOn=(s,P,pl)=>{const v=P.map(p=>S[s].hit(p[0],p[1],pl)),m=E.mesh(v.flat(),[0,1,2,0,2,3]);m.pts=v;return m;};
 // a leaf of an old place: the part q of the photo (corners from top left, clockwise) on the plane pl. It turns about a
 // standing hinge on its left or right edge (or a little past it, where that edge is hidden), away from the photographer.
 const leaf=(n,q,pl,side,max,o={})=>{const s=S[n],P=q.map(p=>s.hit(p[0],p[1],pl)),md=(a,b)=>[(a[0]+b[0])/2,0,(a[2]+b[2])/2],l=md(P[0],P[3]),r=md(P[1],P[2]);
  let h=side==='l'?l:r;const e=side==='l'?r:l;if(o.past){const d=unit([h[0]-e[0],0,h[2]-e[2]]);h=h.map((v,i)=>v+d[i]*o.past);}
  const nn=[pl[0],0,pl[2]],cs=Math.sign(-pl[3])||1,e1=turnV([e[0]-h[0],0,e[2]-h[2]],.1),sg=Math.sign((dot(nn,[h[0]+e1[0],0,h[2]+e1[2]])-pl[3])*-cs)||1;
  return{m:E.mesh(P.flat(),[0,1,2,0,2,3]),q,tex:n,h,max:max*sg,front:nn.map(v=>v*cs),shade:o.shade??.28};};
 const turned=(L,o,p)=>{const a=L.max*ease(o),f=turnV(L.front,a);if(dot(f,[p[0]-L.h[0],0,p[2]-L.h[2]])<=0)return[];
  const k=1-L.shade*Math.abs(Math.sin(a));return[{m:L.m,q:L.q,tex:L.tex,proj:L.proj,M:hinge(L.h,a),ex:[k,k,k]}];};
 // what every door gives: hole (mesh with .pts: its four corners in the place), c: its middle, sd(p): how far p is in front
 // of its plane (minus = through), draw(o,p): the leaves when it is open by o, skip: layers that are leaves, far: the hole
 // can be hidden by nearer things of the place (it is then cut into the picture with the depth test on)
 const finish=(D,from=[0,0,0])=>{const P=D.hole.pts,n=unit(cross(sub(P[1],P[0]),sub(P[3],P[0]))),d=dot(n,P[0]),g=Math.sign(dot(n,from)-d)||1;
  D.c=[0,1,2].map(i=>(P[0][i]+P[1][i]+P[2][i]+P[3][i])/4);D.n=n.map(v=>v*g);D.sd=p=>g*(dot(n,p)-d);D.w=Math.hypot(P[1][0]-P[0][0],P[1][2]-P[0][2]);return D;};
 const swing=(n,hole,pl,leaves)=>finish({hole:quadOn(n,hole,pl),draw:(o,p)=>leaves.flatMap(L=>turned(L,o,p)),old:1});
 const DOOR={};
 // new places (ROOMS): s.door={hole:[TL,TR,BR,BL in the place],leaves:[{layers:[names],hinge:[x,z],max}]}; the wall has a real hole
 const newDoor=n=>{const s=S[n],d=s.door,m=E.mesh(d.hole.flat(),[0,1,2,0,2,3]);m.pts=d.hole;
  const ov=DOORS[n]||{},lv=(d.leaves||[]).map((L,j)=>({ls:L.layers.map(nm=>s.layers.find(l=>l.name===nm)).filter(Boolean),h:[L.hinge[0],0,L.hinge[1]],max:(ov.max&&ov.max[j])??L.max,shade:L.shade??.25}));
  return finish({hole:m,far:1,gate:d.gate&&new Set(s.layers.filter(l=>l.gate).map(l=>l.name)),dir:d.gate&&d.dir,skip:new Set((d.leaves||[]).flatMap(L=>L.layers)),line:d.line,
   draw:o=>lv.flatMap(L=>{const a=L.max*ease(o),k=1-L.shade*Math.abs(Math.sin(a));return L.ls.map(l=>({l,M:hinge(L.h,a),ex:[k,k,k]}));})});};
 const oldDoor=n=>{
  if(n==='cor'&&X.cordoor)return swing('cor',X.cordoor,X.corw,[leaf('cor',X.cordoor,X.corw,'r',.8,{past:.13})]);
  if(n==='gx'){const xq=[[[172.2,466.7],[403.5,468.8],[424.3,1070.1],[181.9,1097.2]],[[405.6,468.8],[619.4,472.2],[652.8,1045.1],[425.7,1069.4]]],xp=[0,0,1,5];
   return swing('gx',[xq[0][0],xq[1][1],xq[1][2],xq[0][3]],xp,[leaf('gx',xq[0],xp,'l',1.5),leaf('gx',xq[1],xp,'r',1.5)]);}
  const R3=X.dr||{};
  if((n==='gymd'||n==='sgd')&&R3[n]){const r=R3[n],q=r.hq||r.lq;return swing(n,q,r.lf,[leaf(n,q,r.lf,'l',n==='gymd'?2.5:2.62)]);}
  if(n==='long'&&R3.long)return swing('long',R3.long.q,R3.long.pl,[leaf('long',R3.long.q,R3.long.pl,'r',1.4)]);
  if(n==='door'&&X.f0){
   // Erth glass door: the handles and fittings turn away with the two leaves, the glass itself is clear
   const f0=X.f0,bk=[.03,.03,.035,1],gl=[.75,.8,1,.055];
   const LB=[[[550,377],[607,377],[607,397],[550,397]],[[833,758],[852,758],[854,1104],[835,1104]],[[870,816],[887.5,816],[887.5,873],[870,873]],[[549,1206],[610,1206],[610,1227],[549,1227]],[[858,375],[880,375],[880,402],[858,402]],[[859,1182],[884,1182],[884,1227],[859,1227]]];
   const RB=[[[1166,372],[1222,372],[1222,391],[1166,391]],[[925,759],[942,759],[944,1105],[927,1105]],[[888.5,816],[907,816],[907,873],[888.5,873]],[[1174,1200],[1230,1200],[1230,1222],[1174,1222]]];
   const Lg=quadOn('door',[[549,373],[886,373],[888,1228],[549,1228]],f0),Rg=quadOn('door',[[888,373],[1222,373],[1230,1226],[889,1228]],f0);
   const Lm=LB.map(b=>quadOn('door',b,f0)),Rm=RB.map(b=>quadOn('door',b,f0)),hl=S.door.hit(549,800,f0),hr=S.door.hit(1226,800,f0);
   const glass=o=>{const a=hinge(hl,-ease(o)*1.45),b=hinge(hr,ease(o)*1.45);return[...Lm.map(m=>({m,M:a,flat:bk})),...Rm.map(m=>({m,M:b,flat:bk})),{m:Lg,M:a,flat:gl},{m:Rg,M:b,flat:gl}].map(f=>({...f,top:1}));};
   // what stands behind the glass is only seen through the opening: the wall around it hides the rest
   const dh0=S.door.layers[0].cut,dc=[0,1].map(i=>(dh0[0][i]+dh0[1][i]+dh0[2][i]+dh0[3][i])/4),dh=dh0.map(p=>[dc[0]+(p[0]-dc[0])*1.035,dc[1]+(p[1]-dc[1])*1.035]),dB=[[-4000,-4000],[6000,-4000],[6000,6000],[-4000,6000]],dW=[f0[0],f0[1],f0[2],f0[3]-.02],dv=[...dB,...dh].flatMap(p=>S.door.hit(p[0],p[1],dW));
   const bkp=[f0[0],f0[1],f0[2],-4.64],back=quadOn('door',[[-6000,-6000],[8000,-6000],[8000,8000],[-6000,8000]],bkp);
   return finish({hole:quadOn('door',[[549,373],[1222,373],[1230,1226],[549,1228]],f0),glass,old:1,back,backc:[.63,.51,.32,1],occ:E.mesh(dv,[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]),draw:()=>[]});}
  return null;};
 for(const q of A)if(S[q.n])DOOR[q.n]=S[q.n].door?newDoor(q.n):oldDoor(q.n);
 // the street door comes with the way outside (out.json): two glass leaves that slide apart
 const big=[[-1e5,-1e5],[1e5,-1e5],[1e5,1e5],[-1e5,1e5]];
 if(OUT&&OUT.door){const d=OUT.door,m=E.mesh(d.pts.flat(),[0,1,2,0,2,3]);m.pts=d.pts;
  const lv=(d.leaves||[]).map(l=>({m:l.pts&&(l.tex||!l.layers)?E.mesh(l.pts.flat(),[0,1,2,0,2,3]):null,q:l.q||big,tex:l.tex||S.bld.layers[0].tex,slide:l.slide||[0,0,0],ls:(l.layers||[]).map(nm=>S.bld.layers.find(x=>x.name===nm)).filter(Boolean)}));
  DOOR.bld=finish({hole:m,far:1,out:1,skip:new Set((d.leaves||[]).flatMap(l=>l.layers||[])),
   draw:o=>lv.flatMap(l=>{const k=ease(o),M=T(l.slide[0]*k,l.slide[1]*k,l.slide[2]*k);return l.ls.length?l.ls.map(x=>({l:x,M})):l.m?[{m:l.m,q:l.q,tex:l.tex,M}]:[];})},OUT.path.tall[0].p);}
 // ================================================================ where the camera is
 const H=.05,NW=Math.round(LAST/H),Wt=new Float64Array(NW+1);
 const walked=s=>{const x=clamp(s,0,LAST)/H,i=Math.min(NW-1,Math.floor(x));return Wt[i]+(Wt[i+1]-Wt[i])*(x-i);};
 // a key frame: [s, position, [centre x, centre y, height (, widest it may get)] in photo pixels, (turn of the head in rad)]
 // (position null: the key only frames; frame null: the key only places)
 // position: [x,y,z] in the place, or 'D' = the middle of its door, 'D+.5' = half a unit past it on the same line, 'D-1' before it,
 // 'L' = where the straight way to the door begins
 const F={},pos={},dirIn={};
 const fit=(v,o,asp)=>{const b=o.frame||o.view||[0,0,o.w,o.h],h=Math.min(v[2],v[3]/asp,b[3]-b[1],(b[2]-b[0])/asp),w=h*asp;return[clamp(v[0],b[0]+w/2,b[2]-w/2),clamp(v[1],b[1]+h/2,b[3]-h/2),h];};
 const resolve=n=>{const D=DOOR[n],o=[];for(const k of KEYS[n]){let p=k[1];if(p==null)continue;
   // 'L' = where the straight way to the door begins (door.line[0] of ROOMS; else the spot of the photo)
   if(p==='L')p=D&&D.line?[D.line[0][0],0,D.line[0][1]]:[0,0,0];
   if(typeof p==='string'){const m=/^D([+-][\d.]+)?$/.exec(p);if(!m||!D)throw Error('key '+n+' '+p);
    // the door's middle at eye height (ROOMS may give the line to walk: door.line=[start,middle,.5 behind]); the way on is straight
    const L=D.line,c=L?[L[1][0],0,L[1][1]]:[D.c[0],0,D.c[2]];let u=L?unit([L[2][0]-L[1][0],0,L[2][1]-L[1][1]]):null;
    if(!u){let l=null;for(const q of o)if(Math.hypot(...flat(sub(c,q[1])))>1e-4)l=q;u=l?unit(flat(sub(c,l[1]))):D.n.map(v=>-v);}
    const t=+(m[1]||0);if(t<0&&L){const b=unit([L[1][0]-L[0][0],0,L[1][1]-L[0][1]]);p=add(c,b,t);}else p=add(c,u,t);}
   o.push([k[0],p]);}return o;};
 // the long way outside: cameras come ready from out.json; KEYS.bld=[[s,u],...] only says how far along it we are
 const OP=OUT&&OUT.path;let outU=null;
 const outAt=u=>{const U=OP.u,n=U.length;let i=0;while(i<n-2&&u>U[i+1])i++;return[i,clamp((u-U[i])/(U[i+1]-U[i]))];};
 const outCam=(s,asp)=>{const[i,t]=outAt(outU(s)[0]),w=clamp((asp-.705)/(1.71-.705)),L=(k,j)=>mix(OP.tall[j][k],(OP.wide||OP.tall)[j][k],w),a=OP.tall[i],b=OP.tall[i+1];
  return{p:a.p.map((v,k)=>mix(v,b.p[k],t)),m:orth(a.m.map((r,j)=>r.map((v,k)=>mix(v,b.m[j][k],t)))),ty:mix(L('ty',i),L('ty',i+1),t)*(asp>1.71?1.71/asp:1),sx:mix(L('sx',i),L('sx',i+1),t),sy:mix(L('sy',i),L('sy',i+1),t)};};
 if(OUT){const U=OP.u,D=DOOR.bld,p=u=>{const[i,t]=outAt(u);return OP.tall[i].p.map((v,k)=>mix(v,OP.tall[i+1].p[k],t));};let uc=U[U.length-1];
  if(D&&D.sd(p(uc))<0){let a=U[0],b=uc;for(let i=0;i<40;i++){const h=(a+b)/2;D.sd(p(h))>0?a=h:b=h;}uc=b;}
  // the metres run evenly with s, and we pass through the street door exactly at s = x[1] of bld
  // the metres run evenly with s; over the last stretch (EASE) the pace comes down to that of the corridor behind the street door
  const Dm=OP.dist,dOf=u=>{const[i,t]=outAt(u);return mix(Dm[i],Dm[i+1],t);},x1=A[0].x[1],dc=dOf(uc),uB=unitOf('bld'),KB=KEYS[A[1].n],e0=x1-(A[0].ease||9);
  const vh=KB&&KB.length>1&&Array.isArray(KB[0][1])&&Array.isArray(KB[1][1])?1.15*unitOf(A[1].n)*Math.hypot(...sub(KB[1][1],KB[0][1]))/(KB[1][0]-KB[0][0])/uB:dc/x1,v1=Math.max(vh,(dc-(x1-e0)*vh/2)/(e0+(x1-e0)/2));
  // d(s): units walked outside at s (speed v1, then down to vh along a smooth step); beyond the door on at vh
  const dS=s=>{if(s<=e0)return v1*s;if(s>=x1)return dc+vh*(s-x1);const t=(s-e0)/(x1-e0);return v1*e0+(x1-e0)*(v1*t+(vh-v1)*(t*t*t-t*t*t*t/2));},
   sOf=u=>{const d=dOf(u);let a=0,b=x1+20;for(let i=0;i<40;i++){const h=(a+b)/2;dS(h)<d?a=h:b=h;}return b;};
  outU=s=>{const d=Math.min(Dm[Dm.length-1],Math.max(0,dS(s)));let i=0;while(i<Dm.length-2&&d>Dm[i+1])i++;return[mix(U[i],U[i+1],clamp((d-Dm[i])/Math.max(1e-9,Dm[i+1]-Dm[i])))];};
  if(OUT.door&&OUT.door.open){A[0].open=OUT.door.open.map(sOf);A[0].x[0]=A[0].open[0];}
  // where one stands in front of the closed street door
  if(OUT.stops&&OUT.stops.entrance!=null)api.entrance=sOf(OUT.stops.entrance);}
 for(let i=0;i<N;i++){const q=A[i],n=q.n,a=arr[i],e=i<N-1?q.x[1]:LAST,ia=Math.round(a/H),ie=Math.round(e/H),u=unitOf(n);
  if(!S[n]||!KEYS[n])continue;
  if(n==='bld'&&OUT){const d=s=>{const[j,t]=outAt(outU(s)[0]);return mix(OP.dist[j],OP.dist[j+1],t);};for(let j=ia;j<ie;j++)Wt[j+1]=Wt[j]+Math.max(0,d((j+1)*H)-d(j*H))*u;pos[n]=s=>outCam(s,.705).p;continue;}
  F[n]=spline(KEYS[n].filter(k=>k[2]).map(k=>[k[0],[k[2][0],k[2][1],k[2][2],k[2][3]||1e5,k[3]||0]]));
  const K=resolve(n),fw=unit(flat(AX[n][2])),d=K.length>1&&Math.hypot(...sub(K[1][1],K[0][1]))>1e-6?unit(sub(K[1][1],K[0][1])):fw,s0=K[0][0],w0=Math.min(ia,Math.round(s0/H)),v0=i?(Wt[w0]-Wt[Math.max(0,w0-2)])/(2*H)/u:null;
  const sp=spline(K,v0!=null?d.map(x=>x*v0):null),p0=K[0][1];dirIn[n]=d;
  // before its own first key the camera comes from behind, on the line it will walk, exactly as fast as the walker in front
  const rigged=RIG&&n==='door';
  // (a place of ROOMS says how far behind its first spot it holds (s.walk.back): the camera waits about there while the walker is
  // still far from the door, and comes forward at his very pace over the last stretch)
  const BK=S[n].walk&&S[n].walk.back,far=x=>BK?BK*Math.tanh(x/BK):x;
  pos[n]=s=>s>=s0?sp(s):rigged?LD.in_(pos.hall(s)):add(p0,d,-far((Wt[w0]-walked(s))/u));
  for(let j=ia;j<ie;j++)Wt[j+1]=Wt[j]+u*Math.hypot(...sub(pos[n]((j+1)*H),pos[n](j*H)));}
 for(let j=0;j<NW;j++)if(!(Wt[j+1]>=Wt[j]))Wt[j+1]=Wt[j];
 // ---- a step in the walk: tied to the metres walked, so it never breaks between two places, and still when we stand
 const SL=STEP.len||.7,SV=STEP.up??.016,SH=STEP.side??.009,SN=STEP.nod??.0012;
 // once up and down for every step, once left and right for every two; with it the faintest nod of the head.
 // g: softer where the walk itself is slow (the closing stands still)
 // (outside the way is long and the pace quick: longer steps there, or the picture would tremble)
 const x1b=OUT?A[0].x[1]:0,stepsAt=s=>s>=x1b?walked(s):walked(x1b)-(walked(x1b)-walked(s))*SL/(STEP.out||1.6);
 const bob=(c,s,n)=>{if(!api.steps)return c;const v=walked(s+.5)-walked(s-.5),g=ease(clamp(v/(STEP.full||.06))),f=Math.PI*stepsAt(s)/SL,u=unitOf(n),r=unit(flat(c.m[0]));
  const dy=SV*g*Math.cos(2*f),dx=SH*g*Math.sin(f),a=SN*g*Math.sin(2*f),m=a?orth([c.m[0],c.m[1],c.m[2].map((x,i)=>x+a*c.m[1][i])]):c.m;
  return{...c,m,p:[c.p[0]+r[0]*dx/u,c.p[1]+dy/u,c.p[2]+r[2]*dx/u]};};
 // pan: the head of the walker in front turns by this much more before he is through the door (rad): the place behind the
 // door is seen turned by as much (as a shift of the frame over its photo, softly held inside the photo)
 const base=(n,s,asp,pan=0)=>{if(n==='bld'&&OUT)return outCam(s,asp);const v=F[n](s),o=S[n];let[cx,cy,h]=fit(v,o,asp);
  if(pan){const b=o.frame||o.view||[0,0,o.w,o.h],w=h*asp,x=(cx-o.w/2)/o.f,d=o.f*(Math.tan(clamp(Math.atan(x)+pan,-1.2,1.2))-x),R=Math.max(1,d<0?cx-(b[0]+w/2):b[2]-w/2-cx);cx+=R*Math.tanh(d/R);}
  return{p:pos[n](s),m:v[4]?AX[n].map(r=>rotY(r,v[4])):AX[n],ty:h/2/o.f,sx:(cx-o.w/2)/o.f,sy:(cy-o.h/2)/o.f};};
 // where the middle of the frame looks (rad about the upright axis, in the place's own world)
 const aim=c=>Math.atan2(c.m[2][0]+c.sx*c.m[0][0],c.m[2][2]+c.sx*c.m[0][2]);
 // ---- Erth corridor: the far photo (hall) and the photo taken close to the glass door (door) are one walk, seen by one
 // camera. While the door photo comes in, that camera turns from the one photographer's stance to the other's (a few degrees)
 // and takes the other lens, so at the spot of the door photo the picture is that photo itself.
 const hx=RIG?at('hall').x:null,DAX=RIG?LD.back(AX.door):null;
 const rig=(s,asp)=>{const c=base('hall',s,asp),w=ss(hx[0],hx[1],s);if(w<=0)return{hall:c,door:{...c,p:LD.in_(c.p),m:LD.m(c.m)}};
  const v=F.door(s),o=S.door,[cx,cy,h]=fit(v,o,asp),m=orth(c.m.map((r,j)=>r.map((a,k)=>mix(a,DAX[j][k],w))));
  const d={p:c.p,m,ty:mix(c.ty,h/2/o.f,w),sx:mix(c.sx,(cx-o.w/2)/o.f,w),sy:mix(c.sy,(cy-o.h/2)/o.f,w)};return{hall:d,door:{...d,p:LD.in_(d.p),m:LD.m(d.m)}};};
 const still={};
 const cam0=(n,s,asp,pan=0)=>still[n]?still[n](asp):RIG&&(n==='hall'||(n==='door'&&s<hx[1]))?rig(s,asp)[n]:base(n,s,asp,pan);
 const cam=(n,s,asp,look=0,pan=0)=>{const c=bob(cam0(n,s,asp,pan),s,n);return look?{...c,m:c.m.map(r=>rotY(r,look))}:c;};

 // ================================================================ looking left and right
 // How far the head may turn at s: as long as every ray along the frame's rim meets a part of the place that the photo saw.
 const tris={};
 const meshOf=n=>{if(tris[n])return tris[n];const s=S[n],o=[];for(const l of s.layers){if(!l.v||l.card||l.gate)continue;for(let i=0;i<l.i.length;i+=3)o.push([l.v[l.i[i]],l.v[l.i[i+1]],l.v[l.i[i+2]],l]);}return tris[n]=o;};
 const inView=(s,x,y,pad=0)=>{const b=s.view||[0,0,s.w,s.h];return x>=b[0]-pad&&x<=b[2]+pad&&y>=b[1]-pad&&y<=b[3]+pad;};
 const pix=(s,P)=>{const R=s.R,C=[0,1,2].map(j=>R[0][j]*P[0]+R[1][j]*P[1]+R[2][j]*P[2]);return C[2]>1e-4?[s.w/2+s.f*C[0]/C[2],s.h/2+s.f*C[1]/C[2]]:null;};
 // does the photo hold what a ray from p along d meets?
 const seen=(n,p,d)=>{const s=S[n],M=meshOf(n);
  if(M.length){const hits=[];for(const[a,b,c,l]of M){const e1=sub(b,a),e2=sub(c,a),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-9)continue;const f=1/det,q=sub(p,a),u=f*dot(q,h);if(u<-1e-6||u>1+1e-6)continue;const r=cross(q,e1),v=f*dot(d,r);if(v<-1e-6||u+v>1+1e-6)continue;const t=f*dot(e2,r);if(t>1e-4)hits.push([t,l]);}
   // from the nearest on: a face that puts no picture there (past its own picture's rectangle, or soft-edged away) lets the next one show
   hits.sort((x,y)=>x[0]-y[0]);
   for(const[t,l]of hits){const hit=add(p,d,t),tx=E.tex&&E.tex[l.tex],r=tx&&tx.r,part=!!r&&(r[0]>0||r[1]>0||r[2]<1||r[3]<1);
    if(l.proj){const P=l.proj,e=sub(hit,P.o),C=[0,1,2].map(j=>P.R[0][j]*e[0]+P.R[1][j]*e[1]+P.R[2][j]*e[2]);if(C[2]<=1e-3)continue;if(!part&&!l.fe)return true;
     const u=P.fx*C[0]/C[2]/P.w+.5,v=P.fy*C[1]/C[2]/P.h+.5,R=r||[0,0,1,1];if(u>=R[0]&&u<=R[2]&&v>=R[1]&&v<=R[3])return true;continue;}
    const q=pix(s,hit);if(q&&inView(s,q[0],q[1]))return true;if(part||l.fe)continue;return false;}
   return false;}
  // an old place: every layer is a part of the photo (its box) laid on planes chosen per spot. The ray's true meeting point
  // with a layer is the one that the photo maps back to itself; the nearest of them counts.
  let best=1e9,ok=false;
  for(let li=0;li<s.layers.length;li++){const l=s.layers[li],tx=E.tex&&E.tex[l.tex];if(l.v||l.over||l.keep||!l.regs||(tx&&tx.mask))continue;const done=new Set(),bx=l.box,open=li===0&&(l.ext||l.grow);
   for(const[,pl]of l.regs){const key=pl.join();if(done.has(key))continue;done.add(key);const den=dot(pl,d);if(Math.abs(den)<1e-9)continue;const t=(pl[3]-dot(pl,p))/den;if(t<=1e-4||t>=best)continue;
    const P=add(p,d,t),q=pix(s,P);if(!q)continue;if(!open&&(q[0]<bx[0]||q[0]>bx[2]||q[1]<bx[1]||q[1]>bx[3]))continue;
    const B=E.at(s,q[0],q[1],li);if(Math.hypot(...sub(B,P))>.02*(1+Math.hypot(...P)))continue;best=t;
    // the picture of that layer: all of the photo (or VIEW), or only a part of it
    const r=tx&&tx.r,part=r&&(r[0]!==0||r[1]!==0||r[2]!==1||r[3]!==1);ok=part&&!s.view?q[0]>=r[0]*s.w&&q[0]<=r[2]*s.w&&q[1]>=r[1]*s.h&&q[1]<=r[3]*s.h:inView(s,q[0],q[1]);}}
  return best<1e9&&ok;};
 const RIM=[[-1,-1],[1,-1],[1,1],[-1,1],[0,-1],[0,1],[-1,0],[1,0],[-1,-.5],[-1,.5],[1,-.5],[1,.5],[-.5,-1],[.5,-1],[-.5,1],[.5,1],[-1,-.25],[-1,.25],[-1,-.75],[-1,.75],[1,-.25],[1,.25],[1,-.75],[1,.75],[-1,.12],[1,.12],[-1,.38],[1,.38]];
 const holds=(n,c,asp,a)=>{const m=c.m.map(r=>rotY(r,a));for(const[u,v]of RIM){const x=c.sx+u*c.ty*asp,y=c.sy+v*c.ty,d=[0,1,2].map(i=>m[2][i]+x*m[0][i]+y*m[1][i]);if(!seen(n,c.p,d))return false;}return true;};
 const SPARE=.02,lookMemo={};
 // (a place of ROOMS says itself how far one may look there (s.walk.look, degrees). Where it has plain faces carrying on all
 // round (layers outer*), nothing can be empty and that range is taken as it is; elsewhere it only narrows what the rays find)
 const lookAt=(n,s,asp)=>{const key=n+'|'+Math.round(s*8)+'|'+asp.toFixed(3);if(lookMemo[key])return lookMemo[key];const L=LOOK[n]||{},mx=L.max??.42,c=cam0(n,s,asp),o=[0,0];
  const W=S[n].walk&&S[n].walk.look,wr=W?[W[0]*Math.PI/180,W[1]*Math.PI/180]:null;
  if(wr&&S[n].layers.some(l=>/^outer/.test(l.name||''))){const r=[Math.min(0,Math.max(-mx,wr[0])+SPARE),Math.max(0,Math.min(mx,wr[1])-SPARE)];if(L.l!=null)r[0]=Math.max(r[0],-L.l);if(L.r!=null)r[1]=Math.min(r[1],L.r);return lookMemo[key]=r;}
  for(const g of[-1,1]){let a=0,b=mx;if(holds(n,c,asp,g*mx))a=mx;else if(!holds(n,c,asp,0))a=0;else for(let i=0;i<8;i++){const h=(a+b)/2;holds(n,c,asp,g*h)?a=h:b=h;}o[g<0?0:1]=g*Math.max(0,a-SPARE);}
  if(wr){o[0]=Math.max(o[0],Math.min(0,wr[0]+SPARE));o[1]=Math.min(o[1],Math.max(0,wr[1]-SPARE));}if(L.l!=null)o[0]=Math.max(o[0],-L.l);if(L.r!=null)o[1]=Math.min(o[1],L.r);return lookMemo[key]=o;};
 // calm stretch of a place: from the way in being over to its door starting to open (or it starting to give way)
 const calm=q=>[arr[q.i],q.i===N-1?LAST:Math.max(arr[q.i],q.open?q.open[0]:q.x[0])];
 const look=(s,asp)=>{let i=0;while(i<N-1&&s>=A[i].x[1])i++;const q=A[i];if(q.pass||!S[q.n])return[0,0];const[a,z]=calm(q),L=z-a;if(L<=0)return[0,0];
  // (at the very start and at the very end there is no passage: one may look from the first moment, and at the closing)
  const e=Math.min(2.5,L*.3),g=(q.i?ss(a,a+e,s):1)*(q.i===N-1?1:1-ss(z-e,z,s));if(g<=0)return[0,0];
  const k=s*8,f=k-Math.floor(k),r0=lookAt(q.n,Math.floor(k)/8,asp),r1=lookAt(q.n,(Math.floor(k)+1)/8,asp),o=[mix(r0[0],r1[0],f),mix(r0[1],r1[1],f)],LK=LOOK[q.n]||{};
  // LOOK[n].ls / rs: [[s, most to the left / right (rad)], ...] where a place allows less along a part of its way
  const lin=T=>{let i=0;while(i<T.length-2&&s>T[i+1][0])i++;return mix(T[i][1],T[i+1][1],clamp((s-T[i][0])/(T[i+1][0]-T[i][0])));};
  if(LK.ls)o[0]=Math.max(o[0],-lin(LK.ls));if(LK.rs)o[1]=Math.min(o[1],lin(LK.rs));return[g*o[0],g*o[1]];};

 // ================================================================ drawing
 // the place q with its door open by o; behind(): what is seen through the opening
 // gm: on a wide screen the spot where a gate stands is already in the picture: there its wall comes in from the side
 let gm=null;
 const paint=(q,c,o,ex,behind,fe)=>{const n=q.n,D=DOOR[n],x=ex&&ex(n),s=S[n];
  if(D&&D.old){
   // (an old place has no jamb faces that the photo did not see: where they would be, the plain photo shows through)
   if(!D.glass){E.scene(s,c,{ex:x,fe,whole:1});E.depth();}
   if(D.occ)E.mask(s,c,D.occ);
   if(D.back)E.scene(s,c,{layers:0,leaves:[{m:D.back,M:I4,flat:D.backc}]});
   // the wall with its opening, what lies inside the doorway, and the leaf: shut as in the photo, or turned with the next place behind it
   const open=o>0&&behind;
   E.scene(s,c,{ex:x,fe,fm:[.8,1,.7,.14],leaves:D.glass?D.glass(o):open?[]:D.draw(0,c.p)});
   if(open)E.through(s,c,D.hole,()=>{if(!D.glass){E.scene(s,c,{layers:0,leaves:[{m:D.hole,M:I4,flat:dark(),top:1}]});E.depth();}behind();E.depth();E.scene(s,c,{ex:x,layers:0,leaves:D.draw(o,c.p).map(f=>({...f,top:1}))});});
   return;}
  if(!D){E.scene(s,c,{ex:x,fe});return;}
  // a new place: the wall has a real hole; the leaves are layers of their own, turned on their hinges
  const lv=D.draw(o,c.p);
  // a doorway that no photo shows (gate): it stands beside the way, out of the picture, and is only there while we go through it
  if(D.gate&&!behind){E.scene(s,c,{ex:x,fe,skip:D.gate});return;}
  E.scene(s,c,{ex:x,fe,skip:D.skip,gm:D.gate&&gm,leaves:behind?[]:lv.filter(f=>!(f.l&&f.l.open))});
  if(behind)E.through(s,c,D.hole,()=>{behind();E.depth();E.scene(s,c,{ex:x,layers:0,leaves:lv});},D.far,D.gate&&gm);};
 // A near wall passes close by (no door between two places), as when one walks round the end of a wall: its corner comes in
 // from one side and sweeps across; on the far side of the corner the wall's face, blurred by its nearness, and behind that
 // face the next place, already walking. q.wipe={tex,r:[u0,v0,u1,v1] part of that picture (stretched: that is its blur),
 // dir:-1 corner runs right to left (we turn right) | 1, w: width of the face in screens, rgb, soft: how softly the face ends}
 const eye={p:[0,0,0],m:[[1,0,0],[0,1,0],[0,0,1]],ty:1,sx:0,sy:0};
 const band=(q,k)=>{const W=q.wipe||{},dir=W.dir||-1,w=(W.w||.8)*(.72+.42*k),e=mix(1.03,-w-.03,k);
  // e: where the corner is (0..1 across the screen, for dir -1; mirrored for dir 1). The next place shows from a little behind the corner on.
  // the next place shows behind the far edge of the face (sf: how softly that edge ends, as a part of the face)
  const sf=W.soft??.14,m=Math.min(.84,1-sf)*w;return{W,dir,w,sf,x0:dir<0?e:1-e-w,seam:dir<0?e+m:1-e-m};};
 const wall=(B,asp)=>{const W=B.W,T0=W.tex&&E.T[W.tex]?W.tex:null;if(!T0)return;const hw=B.w*asp,x=(2*(B.x0+B.w/2)-1)*asp,sf=B.sf,sh=W.sharp??.05;
  E.card(eye,T0,[x,0,1],[hw,0,0],[0,1,0],1,{r:W.r,fe:B.dir<0?[sh,sf,0,0]:[sf,sh,0,0],rgb:W.rgb});};
 const lastDoor=DOOR.long?DOOR.long.c:[0,0,0];
 // outside, where the made sky ends (far left on wide screens), its own blue carries on instead of the page's dark ground
 const SKY=(OUT&&OUT.sky)||[.53,.69,.92];
 const NEAR=.03,DARK_=[.05,.06,.12,1],dark=()=>window.__clear?[...window.__clear,1]:DARK_;
 Object.assign(api,{last:lastDoor,doorOf:n=>DOOR[n]&&DOOR[n].hole.pts,door:n=>DOOR[n],cam,camOf:(q,s,asp)=>cam(q.n,s,asp),seq:A,S,AX,LAST,walked,look,pos,
  still(n,p,c,o,asp){still[n]=a=>{const f=fit([c[0],c[1],c[2],c[3]||1e5],S[n],a);return{p,m:AX[n],ty:f[2]/2/S[n].f,sx:(f[0]-S[n].w/2)/S[n].f,sy:(f[1]-S[n].h/2)/S[n].f};};paint({n},cam0(n,0,asp),o||0,null,o>0?()=>{}:null);delete still[n];},
  at(s){let i=0;while(i<N-1&&s>=A[i].x[1])i++;return A[i];},
  // draws the place(s) for s and tells which one is in front
  render(s,asp,ex,lk=0){E.begin(OUT&&s<A[0].x[1]?SKY:null);let i=0;while(i<N-1&&s>=A[i].x[1])i++;const q=A[i],nx=A[i+1],pv=A[i-1];
   if(!S[q.n]||!E.ready(q.n))return{q,k:0};
   if(lk&&!api.free){const r=look(s,asp);lk=clamp(lk,r[0]-SPARE,r[1]+SPARE);}
   const on=nx&&S[nx.n]&&E.ready(nx.n),c=cam(q.n,s,asp,lk),o=q.open&&on?ss(q.open[0],q.open[1],s):0,k=on?clamp((s-q.x[0])/(q.x[1]-q.x[0])):0;
   // a door with the next place behind it, or (q.wipe) a door that only opens: its own inside is seen, and a near post passes
   // (q.wipe.hole: a door in a side wall. It opens and the next place is glimpsed through it, but nobody walks through
   // the picture of it: we turn into it, its post passes close by, and we are inside.)
   const D=q.open&&!q.wipe&&DOOR[q.n],thru=D&&on&&D.sd(c.p)<NEAR,side=!D&&q.open&&q.wipe&&q.wipe.hole&&on&&DOOR[q.n];
   // what is behind the door turns with the head of the one who walks up to it
   let pan=0;if((D||side)&&on&&!thru){pan=aim(cam0(q.n,s,asp))-aim(cam0(q.n,q.x[1],asp));pan=Math.atan2(Math.sin(pan),Math.cos(pan));}
   const next=fe=>paint(nx,cam(nx.n,s,asp,lk),0,ex,null,fe),seenThrough=()=>paint(nx,cam(nx.n,s,asp,lk,pan),0,ex);
   if(thru)next();
   else if(D){const g=D.gate?clamp((asp-.76)/.5)*1.15*(1-ss(q.x[0],q.x[0]+3,s)):0;gm=g?T(D.dir[0]*g,0,D.dir[1]*g):null;paint(q,c,o,ex,o>0?seenThrough:null);}
   else if(q.fx==='rig'||q.fx==='mix'){paint(q,c,0,ex);if(k>0){const dr=q.fx==='rig';E.over(dr?ss(0,.42,k):k,()=>next(dr?.46*Math.pow(1-clamp(k/.8),1.5):0));}}
   else{paint(q,c,o,ex,side&&o>0?seenThrough:null);
    if(k>0){const B=band(q,k);
     // behind the wall that passes: the next place, already walking
     B.dir<0?E.clip(B.seam,1):E.clip(0,B.seam);E.depth();next();E.clip();wall(B,asp);}}
   // the leaves of the door we have just come through still slide past
   if(pv&&pv.open&&DOOR[pv.n]&&!DOOR[pv.n].old&&s<pv.x[1]+(pv.tail||1.2)&&E.ready(pv.n)){E.depth();E.scene(S[pv.n],cam(pv.n,s,asp,lk),{layers:0,leaves:DOOR[pv.n].draw(1)});}
   return{q:k>.5&&!D?nx:q,k};}});
 api._={seen,holds,lookAt,cam0,RIM,pix,aim};
 return api;
}
