// Walk through real photos of the centre: each photo is projected onto its own 3D geometry
// and one camera glides through all of them. Units: camera height of each photo = 1.
const VS=`#version 300 es
in vec3 p;uniform mat4 V;uniform mat4 M;out vec3 P;
void main(){P=p;gl_Position=V*M*vec4(p,1.);}`;
const FS=`#version 300 es
precision highp float;in vec3 P;out vec4 o;
uniform mat3 R;uniform vec3 K,O,ax;uniform vec4 T;uniform sampler2D t;uniform int cm,cn;uniform vec2 c[4],c2[4];uniform vec3 ex;uniform float a,fe,mk,dbg,xt;uniform vec4 flat_,cl,fm;
bool inq(vec2 q){bool s=true;for(int i=0;i<4;i++){vec2 e=c[(i+1)%4]-c[i],d=q-c[i];if(e.x*d.y-e.y*d.x<0.)s=false;}return s;}
bool inr(vec2 q){bool s=true;for(int i=0;i<4;i++){vec2 e=c2[(i+1)%4]-c2[i],d=q-c2[i];if(e.x*d.y-e.y*d.x<0.)s=false;}return s;}
void main(){
 if(flat_.a>0.){o=vec4(flat_.rgb,1.)*flat_.a*a;return;}
 if(dot(cl.xyz,P)>cl.w)discard;
 vec3 C=transpose(R)*(P-O);
 // past the edge of the photo, floors, ceilings and walls carry on straight (mirrored along the depth of the room)
 if(xt>0.){vec2 h=.998*vec2(K.y,K.z)*.5/K.x,g=sign(C.xy);vec2 u=(g*C.xy-h*C.z)/max(h*ax.z-g*ax.xy,.02);float v=max(u.x,u.y);if(v>0.)C+=2.*v*ax;}vec2 q=K.x*C.xy/max(C.z,1e-3);vec2 uv=vec2(q.x/K.y+.5,q.y/K.z+.5);
 if(cm>0){vec2 z=uv*K.yz;bool i=inq(z);if((cm==1)==i)discard;if(cn>0&&inr(z))discard;}
 vec2 w=(uv-T.xy)/(T.zw-T.xy); if(T.x+T.y+(1.-T.z)+(1.-T.w)>0.&&(w.x<0.||w.y<0.||w.x>1.||w.y>1.))discard;
 if(dbg>0.&&(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)&&fe==0.){o=vec4(1.,0.,1.,1.);return;}
 float al=a;if(fe>0.){vec2 e=smoothstep(vec2(0.),max(fe*fm.xy,1e-4),w)*smoothstep(vec2(0.),max(fe*fm.zw,1e-4),1.-w);al*=e.x*e.y;}
 if(mk==0.){w=abs(w);w=1.-abs(1.-w);}
 vec4 k;if(mk>0.){vec2 z=clamp(w,.001,.999);k=vec4(texture(t,vec2(z.x,z.y*.5)).rgb,1.)*texture(t,vec2(z.x,.5+z.y*.5)).g;}else k=vec4(texture(t,w).rgb,1.);
 o=vec4(k.rgb*ex,k.a)*al;if(o.a<.02)discard;}`;
const clamp01=x=>Math.min(1,Math.max(0,x));
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const inside=(P,x,y)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];
 if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])r=!r;}return r;};
export const camMat=(yaw,pitch)=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const f=[sy*cp,-sp,cy*cp],r=[cy,0,-sy];return[r,cross(f,r),f];};
export function makeEngine(canvas,data,tex){const tex_=tex;
 const g=canvas.getContext('webgl2',{antialias:true,alpha:false,stencil:true,powerPreference:'high-performance'});if(!g)return null;
 const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o;};
 const link=(v,f)=>{const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,v));g.attachShader(p,sh(g.FRAGMENT_SHADER,f));g.bindAttribLocation(p,0,'p');g.linkProgram(p);return p;};
 const pr=link(VS,FS),U={};for(const n of['V','M','R','K','T','t','cm','c','a','fe','ex','flat_','mk','dbg','cl','O','c2','cn','xt','ax','fm'])U[n]=g.getUniformLocation(pr,n);
 const cp=link(`#version 300 es
 in vec3 p;out vec2 u;void main(){u=p.xy*.5+.5;gl_Position=vec4(p.xy,0.,1.);}`,`#version 300 es
 precision mediump float;in vec2 u;uniform sampler2D t;uniform float a;uniform vec2 e;uniform vec4 r;uniform float q;uniform vec2 d4[4];uniform vec3 gq;out vec4 o;void main(){float k=a*smoothstep(e.x-e.y,e.x+e.y,u.x);
  if(gq.z>0.){vec2 c=(d4[0]+d4[1]+d4[2]+d4[3])*.25;float d=0.;for(int i=0;i<4;i++){vec2 A=d4[i],E=d4[(i+1)%4]-A,n=vec2(E.y,-E.x);d=max(d,dot(n,u-c)/dot(n,A-c));}k*=smoothstep(gq.x*(1.+gq.y)+1e-4,gq.x,d);}
  if(r.w>0.){vec2 d=(u-r.xy)*vec2(q,1.),m=(vec2(.5)+abs(r.xy-.5))*vec2(q,1.);k*=smoothstep(0.,1.,(r.z*(1.+r.w)-length(d)/length(m))/r.w);}o=texture(t,u)*k;}`),cu={e:g.getUniformLocation(cp,'e'),t:g.getUniformLocation(cp,'t'),a:g.getUniformLocation(cp,'a'),r:g.getUniformLocation(cp,'r'),q:g.getUniformLocation(cp,'q'),d4:g.getUniformLocation(cp,'d4'),gq:g.getUniformLocation(cp,'gq')};
 const mesh=(v,i)=>{const a=g.createVertexArray();g.bindVertexArray(a);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);
  g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);const e=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,e);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint32Array(i),g.STATIC_DRAW);g.bindVertexArray(null);return{a,n:i.length};};
 const quad=mesh([-1,-1,0,1,-1,0,1,1,0,-1,1,0],[0,1,2,0,2,3]);
 const S={};
 for(const s of data.scenes){
  const R=s.R,rt=(x,y)=>{const c=[(x-s.w/2)/s.f,(y-s.h/2)/s.f,1];return R.map(r=>dot(r,c));};s.ray=rt;{const R0=s.R,m=Math.sign(R0[2][2]);s.axisC=[R0[2][0]/R0[2][2],R0[2][1]/R0[2][2],1];}
  s.hit=(x,y,p)=>{const r=rt(x,y),k=p[3]/dot(r,p);return r.map(v=>v*k);};
  for(const L of s.layers){
   if(L.v){L.m=mesh(L.v.flat(),L.i);continue;}
   const gr=(a,b,lim)=>{const n=Math.round((b-a)/L.step),o=[];for(let i=0;i<=n;i++)o.push(a+(b-a)*i/n);if(L.ext||L.grow){for(let h=L.step*2,x=b;x<lim;h*=1.3)o.push(x+=h);for(let h=L.step*2,x=a;x>-lim;h*=1.3)o.unshift(x-=h);}return o;};
   const[x0,y0,x1,y1]=L.box,X=gr(x0,x1,s.f*3.5),Y=gr(y0,y1,s.f*3.5),nx=X.length,ny=Y.length,v=[],ix=[];
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=X[i],y=Y[j],r=rt(x,y);let k=0;
    for(const[P,pl]of L.regs){if(P&&!inside(P,x,y))continue;const d=dot(r,pl),K=pl[3]/d;if(L.auto&&!P){if(K>0&&(!k||K<k))k=K;continue;}k=K;if(!(k>0)||k>90)k=90;break;}
    if(k>90)k=90;
    if(!k)k=30;v.push(r[0]*k,r[1]*k,r[2]*k);}
   for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;ix.push(a,a+1,a+nx,a+1,a+nx+1,a+nx);}
   L.m=mesh(v,ix);}
  S[s.n]=s;}
 const T={},an=g.getExtension('EXT_texture_filter_anisotropic');
 const upload=(n,bmp)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,bmp);g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  if(an)g.texParameterf(g.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));T[n]=t;};
 let fb,rb,db,rt,ft,fw=0,fh=0;
 const target=()=>{const w=canvas.width,h=canvas.height;if(fw===w&&fh===h)return;fw=w;fh=h;
  for(const x of[fb,rt])if(x)g.deleteFramebuffer(x);for(const x of[rb,db])if(x)g.deleteRenderbuffer(x);if(ft)g.deleteTexture(ft);
  const n=Math.min(4,g.getParameter(g.MAX_SAMPLES));fb=g.createFramebuffer();rb=g.createRenderbuffer();db=g.createRenderbuffer();
  g.bindFramebuffer(g.FRAMEBUFFER,fb);g.bindRenderbuffer(g.RENDERBUFFER,rb);g.renderbufferStorageMultisample(g.RENDERBUFFER,n,g.RGBA8,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,rb);
  g.bindRenderbuffer(g.RENDERBUFFER,db);g.renderbufferStorageMultisample(g.RENDERBUFFER,n,g.DEPTH_COMPONENT24,w,h);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,db);
  rt=g.createFramebuffer();ft=g.createTexture();g.bindTexture(g.TEXTURE_2D,ft);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.bindFramebuffer(g.FRAMEBUFFER,rt);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,ft,0);};
 const cd=link(`#version 300 es
 in vec3 p;uniform mat4 V;uniform vec3 o,x,y;out vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=V*vec4(o+x*p.x-y*p.y,1.);}`,`#version 300 es
 precision highp float;in vec2 u;uniform sampler2D t;uniform vec4 k,r,fe;uniform float mk;out vec4 o;void main(){vec2 z=mix(r.xy,r.zw,u);vec4 c=mk>0.?vec4(texture(t,vec2(z.x,z.y*.5)).rgb,1.)*texture(t,vec2(z.x,.5+z.y*.5)).g:texture(t,z);
  float e=smoothstep(0.,max(fe.x,1e-5),u.x)*smoothstep(0.,max(fe.y,1e-5),1.-u.x)*smoothstep(0.,max(fe.z,1e-5),u.y)*smoothstep(0.,max(fe.w,1e-5),1.-u.y);o=vec4(c.rgb*k.rgb,c.a)*k.a*e;}`),cU={};for(const n of['V','o','x','y','t','k','r','fe','mk'])cU[n]=g.getUniformLocation(cd,n);
 // o centre, x half width vector, y half height vector (up), k colour*alpha, add: light instead of paint.
 // q.r: part of the texture, q.fe: [left,right,top,bottom] soft sides (0..1 of the card), q.rgb, q.front:false = hidden by what is nearer
 const card=(c,tex,o,x,y,k=1,q={})=>{if(!T[tex]||k<=0)return;g.useProgram(cd);g.uniformMatrix4fv(cU.V,false,viewM(c));g.uniform3f(cU.o,...o);g.uniform3f(cU.x,...x);g.uniform3f(cU.y,...y);g.uniform4f(cU.k,...(q.rgb||[1,1,1]),k);g.uniform4f(cU.r,...(q.r||[0,0,1,1]));g.uniform4f(cU.fe,...(q.fe||[0,0,0,0]));g.uniform1f(cU.mk,tex in tex_&&tex_[tex].mask?1:0);g.uniform1i(cU.t,0);g.bindTexture(g.TEXTURE_2D,T[tex]);g.enable(g.BLEND);q.front===false?g.enable(g.DEPTH_TEST):g.disable(g.DEPTH_TEST);g.blendFunc(g.ONE,q.add?g.ONE:g.ONE_MINUS_SRC_ALPHA);draw(quad);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.enable(g.DEPTH_TEST);};
 const I4=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 // cam: {p:[x,y,z], m:[right,down,fwd], ty}
 const viewM=c=>{const a=canvas.width/canvas.height,ty=c.ty,tx=ty*a,n=.02,f=1500,w=c.m[2],r=c.m[0].map((v,i)=>v-(c.sx||0)*w[i]),d=c.m[1].map((v,i)=>v-(c.sy||0)*w[i]),t=[-dot(r,c.p),-dot(d,c.p),-dot(w,c.p)],A=(f+n)/(f-n),B=-2*f*n/(f-n);
  return[r[0]/tx,-d[0]/ty,w[0]*A,w[0],r[1]/tx,-d[1]/ty,w[1]*A,w[1],r[2]/tx,-d[2]/ty,w[2]*A,w[2],t[0]/tx,-t[1]/ty,t[2]*A+B,t[2]];};
 const bindScene=(s,c,o)=>{g.useProgram(pr);g.uniformMatrix4fv(U.V,false,viewM(c));g.uniformMatrix4fv(U.M,false,I4);const R=s.R;
  g.uniformMatrix3fv(U.R,false,[R[0][0],R[1][0],R[2][0],R[0][1],R[1][1],R[2][1],R[0][2],R[1][2],R[2][2]]);g.uniform3f(U.K,s.f,s.w,s.h);g.uniform3f(U.O,0,0,0);g.uniform1f(U.a,1);g.uniform1f(U.fe,o.fe||0);g.uniform3f(U.ex,...(o.ex||[1,1,1]));g.uniform1f(U.dbg,window.__magenta||0);g.uniform4f(U.flat_,0,0,0,0);g.uniform1i(U.t,0);g.uniform4fv(U.cl,o.clip||[0,0,0,1]);g.uniform4fv(U.fm,o.fm||[1,1,1,1]);};
 const setTex=n=>{g.bindTexture(g.TEXTURE_2D,T[n]);g.uniform4fv(U.T,tex[n].r);g.uniform1f(U.mk,tex[n].mask||0);};
 const cut=(m,q,n)=>{g.uniform1i(U.cm,m);if(q)g.uniform2fv(U.c,q.flat());g.uniform1i(U.cn,n?1:0);if(n)g.uniform2fv(U.c2,n.flat());};
 const m3=R=>[R[0][0],R[1][0],R[2][0],R[0][1],R[1][1],R[2][1],R[0][2],R[1][2],R[2][2]];
 const draw=m=>{g.bindVertexArray(m.a);g.drawElements(g.TRIANGLES,m.n,g.UNSIGNED_INT,0);};
 const proj=(s,p)=>{if(p){g.uniformMatrix3fv(U.R,false,m3(p.R));g.uniform3f(U.O,...p.o);g.uniform3f(U.K,1,p.w/p.fx,p.h/p.fy);}else{g.uniformMatrix3fv(U.R,false,m3(s.R));g.uniform3f(U.O,0,0,0);g.uniform3f(U.K,s.f,s.w,s.h);}};
 // one layer of a place: its texture, its feather, how it carries on past the photo, what is cut out of it, its own projector (L.proj)
 const layer=(s,l,o)=>{setTex(l.tex);g.uniform1f(U.fe,l.fe||o.fe||0);g.uniform1f(U.xt,l.ext?1:0);if(l.ext){const a=l.axis,v=a?[(a[0]-s.w/2)/s.f,(a[1]-s.h/2)/s.f,1]:s.axisC;g.uniform3f(U.ax,...v);}cut(l.keep?2:l.cut&&!o.whole?1:0,l.keep||l.cut,l.not_);
  if(l.proj)proj(s,l.proj);draw(l.m);if(l.proj)proj(s);};
 // o.skip: names of layers left out (door leaves, drawn apart on their hinges). o.leaves: {l: a layer of the place | m,q,tex | flat} with its matrix M
 function scene(s,c,o={}){
  bindScene(s,c,o);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  if(o.layers!==0)for(const l of s.layers){if(!T[l.tex]||(o.whole&&l.keep)||(o.skip&&o.skip.has(l.name))||(o.only&&!o.only.has(l.name)))continue;
   // over: the layer is the finished photo laid over the place (camera stays where the photo was taken); depth is left as the place has it
   if(l.over){g.depthFunc(g.ALWAYS);g.depthMask(false);}else if(l.front){g.depthFunc(g.ALWAYS);if(o.gm)g.uniformMatrix4fv(U.M,false,o.gm);}layer(s,l,o);if(l.front){g.depthFunc(g.LEQUAL);if(o.gm)g.uniformMatrix4fv(U.M,false,I4);}if(l.over){g.depthFunc(g.LEQUAL);g.depthMask(true);}}
  g.uniform4f(U.cl,0,0,0,1);g.uniform1f(U.xt,0);g.uniform1f(U.fe,o.fe||0);
  for(const f of o.leaves||[]){if(f.l&&!T[f.l.tex])continue;g.uniformMatrix4fv(U.M,false,f.M);g.uniform3f(U.ex,...(f.ex||o.ex||[1,1,1]));if(f.top)g.depthFunc(g.ALWAYS);
   if(f.l){g.uniform4f(U.flat_,0,0,0,0);layer(s,f.l,{whole:1});g.uniform1f(U.xt,0);}
   else{if(f.flat){cut(0);g.uniform4fv(U.flat_,f.flat);}else{g.uniform4f(U.flat_,0,0,0,0);setTex(f.tex);if(f.proj){cut(0);proj(s,f.proj);}else{cut(2,f.q);proj(s);}}draw(f.m);}
   g.depthFunc(g.LEQUAL);}
  g.uniformMatrix4fv(U.M,false,I4);
 }
 // writes only depth: what is drawn after it stays hidden behind the mesh m
 const mask=(s,c,m)=>{bindScene(s,c,{});g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.colorMask(false,false,false,false);g.uniform1i(U.cm,0);g.uniform4f(U.flat_,1,1,1,1);draw(m);g.colorMask(true,true,true,true);};
 return{g,S,T,tex,upload,mesh,scene,card,mask,drop(n){if(T[n]){g.deleteTexture(T[n]);delete T[n];}},
  // draw something only inside the opening m of the scene that is already on screen
  through(s,c,m,fn,far,gm){bindScene(s,c,{});if(gm)g.uniformMatrix4fv(U.M,false,gm);g.enable(g.DEPTH_TEST);g.depthFunc(far?g.LEQUAL:g.ALWAYS);if(far){g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(-2,-8);}g.depthMask(false);g.enable(g.STENCIL_TEST);g.stencilFunc(g.ALWAYS,1,255);g.stencilOp(g.KEEP,g.KEEP,g.REPLACE);g.colorMask(false,false,false,false);cut(0);g.uniform4f(U.flat_,1,1,1,1);draw(m);g.depthMask(true);g.disable(g.POLYGON_OFFSET_FILL);g.colorMask(true,true,true,true);g.stencilFunc(g.EQUAL,1,255);g.stencilOp(g.KEEP,g.KEEP,g.KEEP);g.depthFunc(g.LEQUAL);g.clear(g.DEPTH_BUFFER_BIT);fn();g.disable(g.STENCIL_TEST);},at(s,x,y,i=0){const L=s.layers[i],r=s.ray(x,y);let k=0;for(const[P,pl]of L.regs){if(P&&!inside(P,x,y))continue;const K=pl[3]/dot(r,pl);if(L.auto&&!P){if(K>0&&(!k||K<k))k=K;continue;}k=K;break;}return r.map(v=>v*(k||3));},ready:n=>{const s=S[n];return s&&s.layers.every(l=>T[l.tex])&&['_leaf','_wall','_ceil','_edge'].every(k=>!(n+k in tex)||!!T[n+k]);},
  begin(bg){g.disable(g.SCISSOR_TEST);g.disable(g.STENCIL_TEST);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,canvas.width,canvas.height);const m=window.__magenta,k=window.__clear;k?g.clearColor(k[0],k[1],k[2],1):bg&&!m?g.clearColor(bg[0],bg[1],bg[2],1):g.clearColor(m?1:.05,m?0:.06,m?1:.12,1);g.clearStencil(0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);},
  depth(){g.clear(g.DEPTH_BUFFER_BIT);},
  // only the part x0..x1 of the screen's width is drawn (clip() = all of it again)
  clip(x0,x1){if(x0==null){g.disable(g.SCISSOR_TEST);return;}const W=canvas.width,a=Math.round(clamp01(x0)*W),b=Math.round(clamp01(x1)*W);g.enable(g.SCISSOR_TEST);g.scissor(a,0,Math.max(0,b-a),canvas.height);},
  // iris: [x,y,k,soft] the picture opens from the point x,y (0..1, y up) outwards as k goes 0..1
  // gate: {q:[4 screen points 0..1, y up],g,soft} the picture shows inside that shape grown g times about its middle
  over(alpha,fn,edge=-9,iris,gate){target();g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,fw,fh);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);fn();
   g.bindFramebuffer(g.READ_FRAMEBUFFER,fb);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,rt);g.blitFramebuffer(0,0,fw,fh,0,0,fw,fh,g.COLOR_BUFFER_BIT,g.NEAREST);
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.useProgram(cp);g.bindTexture(g.TEXTURE_2D,ft);g.uniform1i(cu.t,0);g.uniform1f(cu.a,alpha);g.uniform2f(cu.e,edge,.02);g.uniform4fv(cu.r,iris||[0,0,0,0]);g.uniform1f(cu.q,fw/fh);g.uniform3f(cu.gq,gate?gate.g:0,gate?gate.soft:0,gate?1:0);if(gate)g.uniform2fv(cu.d4,gate.q.flat());draw(quad);g.enable(g.DEPTH_TEST);}};
}
