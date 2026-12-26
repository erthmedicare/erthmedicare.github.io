/* Erth location map. Street data © OpenStreetMap contributors (ODbL 1.0), fetched 2026-12-25.
   Units: x=(lon-39.15)*1e5, y=(lat-21.62)*1e5. */
(function(){
'use strict';
const RAW=`primary||343,340 350,315 362,288 371,265 375,245 382,197 390,160 398,106 412,-2 427,-88 435,-133 439,-157 449,-199 461,-266 470,-316 471,-319 473,-334 495,-446 508,-493 516,-536 529,-593 532,-606
residential||941,413 894,530 876,572 947,594 1027,617 1095,636
residential||617,417 637,366 658,313 687,238
residential||494,445 505,380 512,324 519,266 525,229 532,190
residential||637,366 512,324
residential||658,313 519,266
residential||727,334 789,356 866,385 941,413 1009,434 1085,461 1221,509 1301,535
residential||530,673 575,545 598,481
residential||592,696 598,681 615,630 642,547 660,502
residential||657,720 685,642 706,571 727,530 749,463 789,356
residential||749,463 687,441 617,417 505,380
residential||687,441 727,334 755,261
tertiary||471,175 469,187 465,219 450,329 434,442 422,511 417,592 408,686 402,739 389,831 391,841 400,847 416,853 440,861 452,865 538,894 594,913 658,933 733,960 872,1011 936,1033 950,1038 976,1046 1082,1082
residential||801,556 727,530 660,502 598,481 494,445 434,442
residential||452,865 452,856 460,785 467,722 474,655 488,517
residential||896,308 893,316 866,385 821,505 804,549 801,556 753,666 828,689 838,693 905,715 912,717 958,733 973,738 1045,761 1117,783
residential||422,511 488,517 575,545
tertiary||434,442 429,441 425,434 426,421 439,328 443,298 444,293 446,276 450,248 456,204 460,174 471,175 511,184 532,190 624,217 687,238 755,261 770,266 864,302 879,308
residential||26,121 5,186 -22,267 11,330 47,398 123,418 305,475 315,478
residential||263,798 270,778 278,729 287,671 312,535 321,491 307,487 243,467 182,449 88,421 37,410 -27,438 -97,470 -159,640
residential||47,398 37,410
residential||37,410 30,396 47,398
residential||-168,335 -99,456 30,396 -33,275 -168,335
tertiary|شارع النعيم|-1116,-251 -1094,-244 -1055,-232 -756,-138 -696,-119 -672,-111 -480,-52 -319,-1 -239,23 -230,27 -89,71 -64,80 -47,85 -12,96 112,135 246,177 269,185 340,207 353,211 366,209 376,205 390,160
tertiary|شارع النعيم|343,340 346,304 348,252 348,240 346,227 338,220 291,205 241,189 107,147 26,121 13,117 -46,98 -93,83 -311,13 -322,11 -335,6 -387,-10 -675,-99 -726,-115 -737,-118 -798,-137 -1069,-220 -1121,-238
residential||27,543 0,489 -27,438
residential||149,566 87,545 59,536 48,535 27,543 10,554 4,563 -18,620
residential||45,644 87,545
residential||126,224 123,233 117,250 118,263 124,274 139,294 147,300 203,318 215,321
residential||172,510 57,475 42,472 25,478 0,489 -43,509 -50,522 -78,597 -102,662
residential||182,449 177,483 172,510 162,536 149,566 131,611 107,667
residential||190,633 229,546 239,510 243,467
residential||64,205 52,237 48,255 48,269 67,303 88,340 98,347 209,381 272,400 321,414 337,419
residential||272,400 284,274 291,205
residential||5,186 64,205 126,224 177,240 222,254 284,274
residential||209,381 215,321 218,290 222,254
residential||124,274 67,303 11,330
motorway_link||384,324 379,304 386,230 390,160
residential||33,36 57,-26 80,-87 104,-151
residential||57,-26 225,26
residential||80,-87 238,-36
residential||-38,14 33,36 136,69 211,93 283,116
residential||136,69 112,135 107,147
residential||211,93 225,26 238,-36 251,-105
motorway|طريق المدينة المنورة|498,-302 466,-102 446,34 434,129 432,140 431,155 414,284 399,405 387,542 380,603
residential||315,478 329,482
residential||850,-143 834,-89 821,-44 819,-36 807,6
residential||819,-36 961,-10 1004,-2 1064,9
residential||1154,85 1101,76 1051,67 813,23 807,6
motorway|طريق المدينة المنورة|355,596 384,324 410,154 424,35 441,-62 448,-104 483,-303
mosque|مسجد طه ياسين|732,572 736,570 732,559 742,556 740,552 749,549 750,554 761,550 772,579 746,587 747,591 742,592 741,588 743,588 740,579 735,580 732,572
mosque||165,273 180,267 183,266 182,262 198,256 199,258 204,256 213,278 210,279 211,281 205,283 206,284 199,287 198,285 192,287 189,280 171,287 165,273
motorway_link||355,596 347,492 341,460 337,419
motorway_link||412,-2 422,-11 428,-23 430,-34 432,-45 434,-51 441,-62
residential||443,116 439,150 439,163 444,170 450,172 460,174
residential||321,491 329,482
residential||269,185 283,116 323,-82 338,-152
tertiary_link||241,189 246,177
residential||535,-11 633,1 730,13
residential||523,95 716,116
residential||457,35 502,40 529,43
residential||722,72 528,52
residential||530,32 725,54
residential||518,138 711,157 716,116 722,72 725,54 730,13 736,-32 538,-52
residential||493,-61 518,-63 540,-64 538,-52 535,-11 530,32 529,43 528,52 523,95 518,138 511,184
motorway_link||399,405 404,470 402,574 399,614
residential||879,308 896,308
residential||893,316 879,308
tertiary||896,308 974,334 1046,358 1109,380 1129,386 1259,429 1318,449 1333,458
tertiary||1333,458 1313,459 1124,395 1112,391 893,316
residential||876,572 804,549
residential||821,505 894,530
service||469,187 486,192 491,194 495,196 498,199 498,205 495,224
service||465,219 495,224 525,229
service||339,408 306,398 302,397 301,394 302,376 306,374 310,373 343,377
service||305,475 321,414
primary_link||422,511 399,614
residential||642,547 706,571
supermarket|الدانوب|403,-39 347,-49 361,-117 420,-108 403,-39
motorway_link||443,116 432,140
park||127,233 175,247 171,270 163,273 169,287 207,289 206,311 149,297 139,291 133,284 121,265 120,254 121,246 127,233
primary||291,821 287,807 288,795 297,743 303,695 317,585 327,504 329,482 337,419 339,408 343,377 343,340
primary||570,-599 556,-535 547,-485 538,-433 507,-284 495,-216 490,-185 475,-74 461,10 457,35 443,116
building||531,85 533,66 611,74 609,93 531,85
building||525,127 527,109 605,116 603,135 525,127
building||522,168 524,149 602,157 600,176 522,168
building||619,177 621,158 699,166 697,184 619,177
building||623,137 625,118 703,126 701,145 623,137
building||628,95 630,76 708,84 706,103 628,95
building||634,33 636,14 714,22 712,41 634,33
building||640,-8 643,-27 721,-19 719,0 640,-8
building||646,-50 648,-68 726,-61 724,-42 646,-50
building||546,-59 549,-78 627,-70 625,-51 546,-59
building||542,-18 545,-37 623,-29 621,-10 542,-18
building||537,22 539,3 617,11 615,30 537,22
fuel|الدريس|319,379 318,393 305,391 306,378 319,379
building||289,397 280,396 284,356 327,360 327,364 323,367 292,364 289,397
motorway_link||446,276 440,272 432,270 426,273 414,284
service||426,192 445,197 446,203
service||446,203 439,245 440,248 446,249 450,248
service||456,204 446,203
service||426,421 423,420 421,419 419,414 434,303 436,299 438,297 443,298
tertiary_link||450,329 439,328
fuel||495,-56 493,-37 511,-34 514,-54 499,-56 495,-56
service||493,-61 499,-56 501,-52 499,-34 490,-31 486,-27
service||486,-27 484,-13 482,-3 479,0 478,0 473,3 467,6 461,10
service||518,-63 510,-11 507,9 502,40
service||510,-11 484,-13
service||507,9 467,6
pitch||791,639 843,660 877,591 815,571 800,605 791,639`;
const K=.934,NS='http://www.w3.org/2000/svg';
const W=RAW.split('\n').map(l=>{const [k,n,p]=l.split('|');return{k,n,pts:p.split(' ').map(s=>{const [x,y]=s.split(',').map(Number);return[x*K,-y]})}});
const PIN=[472*K,-264];   /* Erth, Al Nuzhah: from Claude's lookup, to be confirmed by the centre */
const ROAD={motorway:[24,'#ffe4a8','#e7c271'],motorway_link:[10,'#ffe9b8','#e7c271'],primary:[17,'#fff','#cfd3ea'],primary_link:[9,'#fff','#cfd3ea'],tertiary:[13,'#fff','#d3d7ec'],tertiary_link:[7,'#fff','#d3d7ec'],residential:[8,'#fff','#dadded'],service:[5,'#fbfbfe','#e1e3f0']};
const ORDER=['service','residential','tertiary_link','tertiary','primary_link','primary','motorway_link','motorway'];
const el=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
const d=p=>'M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L');
let bounds=null;
function scene(){
  const g=el('g',{});
  const land=el('g',{}),bld=el('g',{fill:'#dfe2f3',stroke:'#cdd1ea','stroke-width':'1'}),cas=el('g',{fill:'none','stroke-linecap':'round','stroke-linejoin':'round'}),top=el('g',{fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});
  for(const w of W){
    if(w.k==='park')land.append(el('path',{d:d(w.pts)+'Z',fill:'#d4efe3'}));
    else if(w.k==='pitch')land.append(el('path',{d:d(w.pts)+'Z',fill:'#cfeadc',stroke:'#b9dfcb','stroke-width':'1.5'}));
    else if(['building','mosque','supermarket','fuel'].includes(w.k))bld.append(el('path',{d:d(w.pts)+'Z',...(w.k==='mosque'?{fill:'#d9e6f3'}:{})}));
  }
  for(const k of ORDER){const s=ROAD[k];for(const w of W.filter(w=>w.k===k)){cas.append(el('path',{d:d(w.pts),stroke:s[2],'stroke-width':s[0]+3}));top.append(el('path',{d:d(w.pts),stroke:s[1],'stroke-width':s[0]}))}}
  g.append(land,bld,cas,top);return g}
const LABELS=[
  {t:'طريق المدينة المنورة',x:427*K,y:-190,r:-83,c:'#8a6a1f'},
  {t:'طريق المدينة المنورة',x:394*K,y:-470,r:-85,c:'#8a6a1f'},
  {t:'شارع النعيم',x:-400*K,y:27,r:-19,c:'#6b7096'},
  {t:'الدانوب',x:384*K,y:78,r:0,c:'#6b7096'},
  {t:'مسجد طه ياسين',x:752*K,y:-592,r:0,c:'#6b7096'},
  {t:'الدريس',x:300*K,y:-405,r:0,c:'#6b7096'},
  {t:'حي النزهة',x:700*K,y:-380,r:0,c:'#9aa0c4',b:1}];
window.ErthMap=function(host,o={}){
  const mini=!!o.mini;host.classList.add('omap');
  const svg=el('svg',{role:'img','aria-label':'خريطة موقع مركز إرث'});const world=scene();
  const lab=el('g',{'font-family':'Alexandria,system-ui,sans-serif','font-weight':'700','text-anchor':'middle'}),labs=[];
  for(const L of LABELS){const t=el('text',{fill:L.c});t.textContent=L.t;if(L.b)t.setAttribute('font-weight','800');lab.append(t);labs.push([t,L])}
  const pin=el('g',{});pin.innerHTML='<circle r="22" fill="#40B6B2" opacity=".22"><animate attributeName="r" values="14;26;14" dur="2.4s" repeatCount="indefinite"/></circle><path d="M0 0 C-11 -13 -15 -20 -15 -27 a15 15 0 0 1 30 0 c0 7 -4 14 -15 27z" fill="#4953A1" stroke="#fff" stroke-width="2"/><circle cy="-27" r="6" fill="#fff"/>';
  svg.append(world,lab,pin);host.prepend(svg);
  let v={cx:PIN[0],cy:PIN[1]-(mini?25:40),w:mini?600:460};
  const lim={x0:-1000*K,x1:1300*K,y0:-1050,y1:580};
  const draw=()=>{const r=host.getBoundingClientRect();if(!r.width)return;const h=v.w*r.height/r.width;
    v.w=Math.max(140,Math.min(2200,v.w));v.cx=Math.max(lim.x0,Math.min(lim.x1,v.cx));v.cy=Math.max(lim.y0,Math.min(lim.y1,v.cy));
    svg.setAttribute('viewBox',`${v.cx-v.w/2} ${v.cy-h/2} ${v.w} ${h}`);const u=v.w/r.width;
    pin.setAttribute('transform',`translate(${PIN[0]} ${PIN[1]}) scale(${u})`);
    for(const [t,L] of labs){t.setAttribute('font-size',(L.b?13:11)*u);t.setAttribute('transform',`translate(${L.x} ${L.y}) rotate(${L.r})`);t.setAttribute('stroke','#f4f5fb');t.setAttribute('stroke-width',3*u);t.setAttribute('paint-order','stroke')}};
  new ResizeObserver(draw).observe(host);draw();
  const open=()=>{if(o.onTap)return o.onTap();if(!o.href)return;const a=document.createElement('a');a.href=o.href;a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove()};
  if(mini){host.addEventListener('click',open);return}
  svg.style.touchAction='none';
  const P=new Map();let moved=0,t0=0,last=null;
  const pt=e=>{const r=host.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,r]};
  svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1){moved=0;t0=performance.now()}last=null});
  svg.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const r=host.getBoundingClientRect(),u=v.w/r.width,pr=P.get(e.pointerId);
    if(P.size===1){const dx=e.clientX-pr[0],dy=e.clientY-pr[1];moved+=Math.abs(dx)+Math.abs(dy);v.cx-=dx*u;v.cy-=dy*u;P.set(e.pointerId,[e.clientX,e.clientY]);draw();return}
    P.set(e.pointerId,[e.clientX,e.clientY]);const [a,b]=[...P.values()];const dist=Math.hypot(a[0]-b[0],a[1]-b[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(last){const f=last.dist/dist,mx=(mid[0]-r.left)/r.width-.5,my=(mid[1]-r.top)/r.height-.5,h=v.w*r.height/r.width;
      v.cx+=mx*v.w*(1-f)-(mid[0]-last.mid[0])*u;v.cy+=my*h*(1-f)-(mid[1]-last.mid[1])*u;v.w*=f;moved+=99;draw()}
    last={dist,mid}});
  const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);last=null;if(!P.size&&moved<8&&performance.now()-t0<450)open()};
  svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',e=>{P.delete(e.pointerId);last=null;moved=99});
  svg.addEventListener('wheel',e=>{e.preventDefault();const [mx,my,r]=pt(e),f=Math.exp(e.deltaY*.0015),h=v.w*r.height/r.width;v.cx+=(mx-.5)*v.w*(1-f);v.cy+=(my-.5)*h*(1-f);v.w*=f;draw()},{passive:false});
  const z=document.createElement('div');z.className='omap-z';z.innerHTML='<button type="button" aria-label="كبّر">+</button><button type="button" aria-label="صغّر">−</button><button type="button" aria-label="رجّع على المركز" class="c">◎</button>';
  z.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();if(b.classList.contains('c')){v={cx:PIN[0],cy:PIN[1]-40,w:460}}else v.w*=b.textContent==='+'?.7:1.43;draw()});
  host.append(z)};
})();
