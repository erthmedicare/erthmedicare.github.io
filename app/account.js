/* Erth accounts: sign up, sign in, code, forgotten password, my account, and the member's name everywhere in the app.
   Loaded before the app's own script; the app calls ERTHACC.init(hooks) at its end. */
(function(){
'use strict';
const C=window.ERTH_CONFIG||{},LIVE=!!(C.url&&C.key);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digits=s=>String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const mob=s=>{const m=digits(s).replace(/[\s()-]/g,'').replace(/^(\+|00)?966(?=5)/,'0');return /^05\d{8}$/.test(m)?m:''};
const nm=s=>{const n=String(s||'').replace(/\s+/g,' ').trim();return n.length>=2&&n.length<=80&&!/[<>\u0000-\u001f]/.test(n)?n:''};
const mailOk=s=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const KEEP='erth-signup';                       // the unfinished form (never the password), so leaving for the mail app loses nothing
const keep={get(){try{return JSON.parse(sessionStorage.getItem(KEEP))||{}}catch(e){return{}}},set(o){try{o?sessionStorage.setItem(KEEP,JSON.stringify(o)):sessionStorage.removeItem(KEEP)}catch(e){}}};
let H=null,me=null,signed=false,bookings=[],events=[],keys={},f=keep.get(),pw='',after=null,busy=false,cap='';

/* ---------- where the data goes ---------- */
class Err extends Error{constructor(c){super(c);this.code=c}}
let sb=null;
const rpc=async(n,a)=>{const r=await sb.rpc(n,a);if(r.error)throw new Err(r.error.message||'net');return r.data};
const auth=async p=>{const r=await p;if(r.error)throw new Err(r.error.code||r.error.name||'net');return r.data};
const capOpt=()=>cap?{captchaToken:cap}:{};
const live={
  signUp:(e,p)=>auth(sb.auth.signUp({email:e,password:p,options:capOpt()})),
  signIn:(e,p)=>auth(sb.auth.signInWithPassword({email:e,password:p,options:capOpt()})),
  verify:(e,t,type)=>auth(sb.auth.verifyOtp({email:e,token:t,type})),
  resend:e=>auth(sb.auth.resend({type:'signup',email:e,options:capOpt()})),
  forgot:e=>auth(sb.auth.resetPasswordForEmail(e,capOpt())),
  setPw:p=>auth(sb.auth.updateUser({password:p})).catch(x=>{if(x.code!=='same_password')throw x}),
  complete:o=>rpc('complete_signup',{p_name:o.name,p_mobile:o.mobile,p_privacy_version:C.privacyVersion,p_marketing:!!o.mk}),
  load:()=>rpc('my_account'),
  save:o=>rpc('update_account',{p_name:o.name,p_mobile:o.mobile,p_marketing:!!o.mk}),
  out:()=>sb.auth.signOut({scope:'local'}),
  join:()=>rpc('request_gathering'),
  del:on=>rpc('request_deletion',{p_on:on}),
  book:(w,t)=>rpc('create_booking',{p_specialist:w,p_time:t}),
  ev:k=>rpc('register_event',{p_event:k,p_ack_version:C.ackVersion}),
  evOff:k=>rpc('cancel_event',{p_event:k}),
  counts:()=>rpc('event_counts')
};
/* trial: lives in this page only, forgotten on reload */
let T=null;const ok=async v=>v;
const trial={signUp:()=>ok(),signIn:()=>{T=T||{no:'EG-00001',name:f.name||'سارة أحمد',mobile:'0550000000',email:'sara@example.com',gathering:'member',marketing:false};return ok()},verify:()=>ok(),resend:()=>ok(),forgot:()=>ok(),setPw:()=>ok(),
  complete:o=>{T={no:'EG-00001',name:o.name,mobile:o.mobile,email:o.email||'sara@example.com',gathering:'member',marketing:!!o.mk};return ok()},load:()=>ok({member:T,bookings:trial.b,events:[]}),b:[],
  save:o=>{Object.assign(T,{name:o.name,mobile:o.mobile,marketing:!!o.mk});return ok()},out:()=>{T=null;trial.b=[];return ok()},join:()=>{T.gathering='requested';return ok('requested')},del:on=>{T.deletion_requested_at=on?new Date().toISOString():null;return ok()},
  book:(w,t)=>{trial.b.unshift({id:Date.now(),specialist:w,time:t,status:'new',at:new Date().toISOString()});return ok(1)},ev:()=>ok(''),evOff:()=>ok(),counts:()=>ok([])};
const B=LIVE?live:trial;

/* ---------- words ---------- */
const MSG={bad_name:'اكتب اسمك، من حرفين إلى 80 حرف',bad_mobile:'رقم الجوال يبدأ بـ 05 وفيه 10 أرقام',weak_password:'كلمة السر 8 خانات على الأقل، وفيها حرف إنجليزي ورقم',invalid_credentials:'الإيميل أو كلمة السر مو صحيحة',
  otp_expired:'الرمز غلط أو انتهى وقته، تأكد منه أو اطلب رمز جديد',over_email_send_rate_limit:'أرسلنا لك قبل شوية. انتظر دقيقة وجرّب مرة ثانية',over_request_rate_limit:'محاولات كثيرة. انتظر كم دقيقة وجرّب مرة ثانية',email_address_invalid:'الإيميل مو صحيح، راجعه',validation_failed:'فيه خانة ناقصة أو مو صحيحة، راجعها',
  captcha_failed:'ما اكتمل التحقق، جرّب مرة ثانية',too_many:'وصلت الحد لليوم. كلمنا واتساب ونكمل معاك',not_allowed:'هذي الفعالية للأعضاء المقبولين',no_event:'التسجيل في هذي الفعالية ما فتح لسه',not_signed_in:'انتهى دخولك، سجّل دخولك مرة ثانية',insufficient_aal:'ادخل من لوحة الإدارة أول'};
const say=e=>MSG[e&&(e.code||e.message)]||'ما ضبط الاتصال. تأكد من النت وجرّب مرة ثانية';
const ST={new:'وصلنا',contacted:'تواصلنا معاك',confirmed:'مؤكد ✓',closed:'مقفل'},GT={member:'عضو مجاني',requested:'طلبك تحت المراجعة',accepted:'عضو مقبول ✓',declined:'عضو مجاني'};
const first=()=>me?me.name.split(' ')[0]:'';

/* ---------- small pieces ---------- */
const I=(k,c)=>H.I(k,c),$=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const night=()=>H.app.dataset.tab==='com';
const sheet=h=>{H.openSheet(`<div class="ac${night()?' c-nt':''}">${h}</div>`);widget()};
const head=t=>H.sHead(t);
const field=(id,l,at,v)=>`<label for="${id}">${l}<input id="${id}" value="${esc(v||'')}" ${at}></label>`;
const pwField=(id,l,ac)=>LIVE?`<label for="${id}">${l}<span class="ac-pw"><input id="${id}" type="password" autocomplete="${ac}" dir="ltr" maxlength="72" autocapitalize="off" spellcheck="false"><button type="button" data-a="eye" aria-label="اظهر كلمة السر" aria-pressed="false">اظهر</button></span></label>`
  :`<div class="ac-fk"><span>${l}</span><i aria-hidden="true">••••••••</i><small>في التجربة ما تحتاج كلمة سر</small></div>`;
const err='<p class="err" data-err role="alert"></p>',go=t=>`<div class="act" style="grid-template-columns:1fr"><button class="btn pri" type="submit" data-go-t="${t}">${t}</button></div>`;
const trialNote=()=>LIVE?'':'<p class="ac-try">تجربة: ما ينحفظ ولا ينرسل أي شي.</p>',capBox='<div data-cap></div>';
const fail=(m,id)=>{const e=$('[data-err]',H.sb);if(e)e.textContent=m;if(id){const i=$('#'+id);i&&(i.focus(),i.setAttribute('aria-invalid','true'))}};
function widget(){const b=$('[data-cap]',H.sb);cap='';if(!b||!LIVE||!C.turnstile)return;const put=()=>window.turnstile.render(b,{sitekey:C.turnstile,language:'ar',callback:t=>cap=t,'expired-callback':()=>cap=''});
  if(window.turnstile)return put();const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=put;document.head.append(s)}

/* ---------- sheets ---------- */
function signUp(){sheet(head('سجّل في إرث')+trialNote()+`<p class="ac-lead">مرة وحدة بس، وبعدها بياناتك تتعبى لحالها في كل حجز. وتصير عضو في إرث قاذرنق مجاناً.</p><form data-af="up" novalidate>
  ${field('ac-name','الاسم','autocomplete="name" maxlength="80" placeholder="اسمك الكامل"',f.name)}${field('ac-mob','رقم الجوال','type="tel" inputmode="tel" dir="ltr" autocomplete="tel" maxlength="20" placeholder="05XXXXXXXX"',f.mobile)}
  ${field('ac-mail','الإيميل','type="email" inputmode="email" dir="ltr" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="254" placeholder="name@example.com"',f.email)}${pwField('ac-pw','كلمة السر','new-password')}<p class="ac-h">${LIVE?'8 خانات أو أكثر، فيها حرف إنجليزي ورقم':''}</p>
  <label class="ac-ck"><input type="checkbox" id="ac-ok"${f.ok?' checked':''}><span>قرأت <button type="button" data-a="privacy">سياسة الخصوصية</button> وأوافق إن مركز إرث يحفظ بياناتي للحجز والعضوية</span></label>
  <label class="ac-ck"><input type="checkbox" id="ac-mk"${f.mk?' checked':''}><span>أبغى توصلني عروض وأخبار إرث <small>(اختياري، وتقدر توقفها في أي وقت)</small></span></label>${capBox}${err}${go('سجّلني')}</form><p class="ac-alt">عندك حساب؟ <button data-a="in">ادخل</button></p>`)}
function signIn(){sheet(head('ادخل حسابك')+trialNote()+`<form data-af="in" novalidate>${field('ac-mail','الإيميل','type="email" inputmode="email" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="254" placeholder="name@example.com"',f.email)}${pwField('ac-pw','كلمة السر','current-password')}
  ${capBox}${err}${go('ادخل')}</form><p class="ac-alt"><button data-a="forgot">نسيت كلمة السر</button></p><p class="ac-alt">أول مرة؟ <button data-a="up">سجّل</button></p>`)}
function forgot(){sheet(head('نسيت كلمة السر')+trialNote()+`<p class="ac-lead">اكتب إيميلك ونرسل لك رمز تغيّرها فيه.</p><form data-af="forgot" novalidate>${field('ac-mail','الإيميل','type="email" inputmode="email" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="254" placeholder="name@example.com"',f.email)}${capBox}${err}${go('أرسل الرمز')}</form><p class="ac-alt"><button data-a="in">رجوع للدخول</button></p>`)}
function code(type){const rec=type==='recovery';sheet(head(rec?'اكتب الرمز':'أكّد إيميلك')+trialNote()+`<p class="ac-lead">أرسلنا رمز من 6 أرقام على <b dir="ltr">${esc(f.email||'sara@example.com')}</b></p><form data-af="code" data-type="${type}" novalidate>
  <label for="ac-code" class="ac-cd">الرمز<input id="ac-code" inputmode="numeric" autocomplete="one-time-code" dir="ltr" maxlength="10" placeholder="000000" value="${LIVE?'':'123456'}"></label>${err}${go('أكّد')}</form>
  <p class="ac-alt">ما وصلك؟ شوف الرسائل غير المرغوبة، أو <button data-a="resend" data-type="${type}">أرسله مرة ثانية</button></p>${rec?'':'<p class="ac-alt">يمكن عندك حساب بنفس الإيميل: <button data-a="in">ادخل</button> أو <button data-a="forgot">غيّر كلمة السر</button></p>'}`)}
function newPw(){sheet(head('كلمة سر جديدة')+trialNote()+`<form data-af="newpw" novalidate>${pwField('ac-pw','كلمة السر الجديدة','new-password')}<p class="ac-h">8 خانات أو أكثر، فيها حرف إنجليزي ورقم</p>${err}${go('احفظها')}</form>`)}
function details(){sheet(head('كمّل بياناتك')+`<p class="ac-lead">باقي اسمك وجوالك ويخلص التسجيل.</p><form data-af="details" novalidate>${field('ac-name','الاسم','autocomplete="name" maxlength="80" placeholder="اسمك الكامل"',f.name)}${field('ac-mob','رقم الجوال','type="tel" inputmode="tel" dir="ltr" autocomplete="tel" maxlength="20" placeholder="05XXXXXXXX"',f.mobile)}
  <label class="ac-ck"><input type="checkbox" id="ac-ok"><span>قرأت <button type="button" data-a="privacy">سياسة الخصوصية</button> وأوافق إن مركز إرث يحفظ بياناتي للحجز والعضوية</span></label><label class="ac-ck"><input type="checkbox" id="ac-mk"><span>أبغى توصلني عروض وأخبار إرث <small>(اختياري، وتقدر توقفها في أي وقت)</small></span></label>${err}${go('كمّل')}</form>`)}
function edit(){sheet(head('عدّل بياناتي')+`<form data-af="edit" novalidate>${field('ac-name','الاسم','autocomplete="name" maxlength="80"',me.name)}${field('ac-mob','رقم الجوال','type="tel" inputmode="tel" dir="ltr" autocomplete="tel" maxlength="20"',me.mobile)}
  <label class="ac-ck"><input type="checkbox" id="ac-mk"${me.marketing?' checked':''}><span>أبغى توصلني عروض وأخبار إرث</span></label>${err}${go('احفظ')}</form>`)}
function delAsk(){sheet(head('حذف حسابي')+`<p class="ac-lead">يوصل طلبك لمركز إرث، ويحذفون حسابك وبياناتك وحجوزاتك المحفوظة هنا. ملفك الطبي في المركز إذا كان عندك ملف ما يدخل في هذا الطلب.</p>${err}<div class="act" style="grid-template-columns:1fr 1fr"><button class="btn ac-red" data-a="delyes">اطلب الحذف</button><button class="btn soft" data-close>لا، خليه</button></div>`)}

/* the privacy text: a draft for the centre to approve */
const PV=()=>`<p class="ac-draft">مسودة. لا تُنشر قبل أن يعتمدها مركز إرث.</p>
 <h3>من نحن</h3><p>مركز إرث الرعاية الطبية في جدة هو المسؤول عن بياناتك المسجلة في هذا التطبيق.</p>
 <h3>ماذا نجمع ولماذا</h3><ul><li><b>الاسم:</b> لنعرف لمن الحجز ونخاطبك به.</li><li><b>رقم الجوال:</b> لتأكيد الموعد والتواصل معك.</li><li><b>الإيميل:</b> للدخول إلى حسابك واستعادة كلمة السر.</li><li><b>كلمة السر:</b> تُحفظ مشفّرة، ولا يستطيع أحد في المركز رؤيتها.</li><li><b>حجوزاتك وتسجيلك في الفعاليات:</b> الأخصائي والوقت المناسب والفعالية.</li></ul>
 <p>الخانات كلها مطلوبة للتسجيل، عدا اختيار العروض. لا نحفظ هنا أي معلومة صحية: ما تختاره عن مشكلتك يُكتب في رسالة واتساب التي ترسلها بنفسك للمركز فقط.</p>
 <h3>الأساس الذي نعتمد عليه</h3><p>موافقتك عند التسجيل. ولك أن تسحبها في أي وقت بطلب حذف الحساب.</p>
 <h3>أين تُحفظ ومن يطّلع عليها</h3><p>تُحفظ لدى مزوّد الاستضافة Supabase ${C.region?'في '+esc(C.region):'في [البلد يحدده المركز]'}، أي خارج المملكة، ويرسل رسائل الرموز مزوّد بريد [يُحدد]. يطّلع عليها موظفو المركز المخوّلون فقط، ولا نبيعها ولا نشاركها مع معلنين.</p>
 <h3>مدة الحفظ</h3><p>ما دام حسابك قائماً. وعند طلب الحذف تُحذف خلال [المدة يحددها المركز، وبما لا يتجاوز 30 يوم عمل].</p>
 <h3>العروض والأخبار</h3><p>لا نرسلها إلا إذا اخترتها، وتوقفها من «عدّل بياناتي».</p>
 <h3>حقوقك</h3><p>أن تطّلع على بياناتك وتصححها من صفحة «حسابي»، وأن تطلب نسخة منها أو حذفها، وأن تسحب موافقتك.</p>
 <h3>من هم دون 18 سنة</h3><p>يسجّل عنهم ولي الأمر.</p>
 <h3>للتواصل والشكاوى</h3><p>${esc(H.CONTACT.email||'')} أو ${esc(H.CONTACT.phoneDisplay||'')}. وإذا لم يكفك الرد فلك التقدم بشكوى إلى الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا).</p><p class="ac-h">نسخة ${esc(C.privacyVersion||'')}</p>`;
let back=null;function privacy(){stash();const b=$('form[data-af]',H.sb);back=b?b.dataset.af:null;sheet(head('سياسة الخصوصية')+`<div class="ac-pv">${PV()}</div><div class="act" style="grid-template-columns:1fr"><button class="btn soft" data-a="pvback">رجوع</button></div>`)}
/* keep what they typed (not the password) */
function stash(){const g=i=>$('#'+i);if(g('ac-name'))f.name=g('ac-name').value;if(g('ac-mob'))f.mobile=g('ac-mob').value;if(g('ac-mail'))f.email=g('ac-mail').value.trim().toLowerCase();if(g('ac-ok'))f.ok=g('ac-ok').checked;if(g('ac-mk')&&!me)f.mk=g('ac-mk').checked;if(g('ac-pw')&&g('ac-pw').value)pw=g('ac-pw').value;if(!me)keep.set(f)}

/* ---------- my account ---------- */
const day=t=>new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory',{day:'numeric',month:'long',timeZone:'Asia/Riyadh'}).format(new Date(t));
const accHTML=()=>`<div class="lt"><h1 class="ac-nm">${esc(me.name)}</h1><p>${GT[me.gathering]||''} · <bdi dir="ltr">${esc(me.no)}</bdi></p></div>
 <div class="card list ac-inf"><div class="row"><span>الجوال</span><small dir="ltr">${esc(me.mobile)}</small></div><div class="row"><span>الإيميل</span><small dir="ltr">${esc(me.email)}</small></div><div class="row"><span>العروض والأخبار</span><small>${me.marketing?'توصلني':'ما توصلني'}</small></div><button class="row tap" data-a="edit"><span class="ic" style="background:#4953A1">${I('more')}</span><span>عدّل بياناتي</span>${I('chev','chev')}</button></div>
 <p class="grp">طلبات الحجز</p><div class="card list ac-inf">${bookings.length?bookings.slice(0,5).map(b=>`<div class="row"><span>${esc(b.specialist)}<em>${esc(b.time)} · ${day(b.at)}</em></span><small class="ac-st ${esc(b.status)}">${ST[b.status]||''}</small></div>`).join(''):`<div class="row"><span>ما عندك طلبات لسه</span></div>`}<button class="row tap" data-book><span class="ic" style="background:#13807a">${I('cal')}</span><span>احجز موعد</span>${I('chev','chev')}</button></div>
 <p class="grp">إرث قاذرنق</p><div class="card list ac-inf"><button class="row tap" data-com data-cpane="pf"><span class="ic" style="background:#1f2560">${I('com')}</span><span>ملفي في المجتمع<em>${{member:'عضويتك المجانية شغّالة. تقدر تقدّم على «مقبول».',requested:'طلب «مقبول» وصلنا ونراجعه.',accepted:'تشوف فعاليات المقبولين.',declined:'عضويتك المجانية شغّالة.'}[me.gathering]}</em></span>${I('chev','chev')}</button></div>
 <p class="grp">الحساب</p><div class="card list ac-inf"><button class="row tap" data-a="privacy"><span>سياسة الخصوصية</span>${I('chev','chev')}</button><button class="row tap" data-a="out"><span>تسجيل الخروج</span></button>${me.deletion_requested_at?'<div class="row"><span>طلب حذف حسابك وصلنا</span><button class="ac-lk" data-a="delno">الغِ الطلب</button></div>':'<button class="row tap ac-rt" data-a="del"><span>احذف حسابي</span></button>'}</div>${trialNote()}<div style="height:30px"></div>`;
function accScr(){if(!me){signed?resume():signUp();return}const s=H.push(`<div data-acs>${accHTML()}</div>`,{title:'حسابي'});s.dataset.acc='1'}

/* ---------- the name, everywhere ---------- */
function paint(){document.documentElement.classList.toggle('ac-on',!!me);document.documentElement.classList.toggle('ac-live',LIVE);
  $$('[data-hi]').forEach(b=>{b.innerHTML=me?`<span>هلا،</span> <b>${esc(first())}</b>`:signed?'<span>كمّل تسجيلك</span>':'<span>هلا بك،</span> <b>سجّل</b>';b.setAttribute('aria-label',me?'هلا '+first()+'، افتح حسابي':'سجّل أو ادخل')});
  $$('[data-mename]').forEach(e=>e.textContent=me?me.name:'عضو إرث');$$('[data-meno]').forEach(e=>e.textContent=me?me.no:'EG-00000');$$('[data-memob]').forEach(e=>e.textContent=me?me.mobile:'05X XXX XXXX');
  $$('[data-meini]').forEach(e=>e.textContent=me?[...me.name][0]:'+');$$('[data-mecard]').forEach(e=>e.textContent=me?me.name:'سجّل في إرث');$$('[data-mesub]').forEach(e=>{e.textContent=me?me.no:'مرة وحدة، وحجزك يتعبى لحاله';e.style.direction=me?'':'rtl';e.style.whiteSpace=me?'':'normal'});
  $$('[data-megat]').forEach(e=>e.textContent=me?GT[me.gathering]:'سجّل عشان تصير عضو');$$('[data-acs]').forEach(e=>{if(me)e.innerHTML=accHTML()})}
async function load(){let d=null;try{d=await B.load()}catch(e){if(e.code==='not_signed_in'||/JWT/i.test(e.message)){await B.out()}else throw e}
  me=d&&d.member||null;bookings=d&&d.bookings||[];events=d&&d.events||[];sync()}
function sync(){paint();H.onMember({member:me,events:events.map(e=>({k:keys2[e.key],code:e.code})).filter(e=>e.k!=null),live:LIVE})}
let keys2={};async function counts(){try{const l=await B.counts(),c={};l.forEach(x=>{const k=H.evKey(x.title);if(k!=null){keys[k]=x.key;keys2[x.key]=k;c[k]=+x.registered}});if(LIVE)H.onCounts(c)}catch(e){}}
/* gone from this phone: no name or number stays on any screen */
function left(){if(!signed&&!me)return;wipe();H.closeSheet();H.sb.innerHTML='';H.popAll();sync()}
/* a confirmed address whose password was not set here yet (f.np) must set it before anything else */
const resume=()=>f.np?newPw():details();
function wipe(){me=null;signed=false;bookings=[];events=[];pw='';f={};keep.set(null)}

/* ---------- finishing a sign-up or a sign-in ---------- */
async function entered(msg){signed=true;await load();if(!me){if(f.name&&f.mobile&&f.ok&&nm(f.name)&&mob(f.mobile)){await B.complete({name:nm(f.name),mobile:mob(f.mobile),mk:f.mk,email:f.email});await load()}else{details();return}}
  f={};pw='';keep.set(null);await counts();sync();H.closeSheet();H.toast('هلا '+first(),msg);const g=after;after=null;g&&setTimeout(g,450)}
const setMine=async()=>{await B.setPw(pw);delete f.np;keep.set(f)};
const FORMS={
  async up(){stash();const n=nm(f.name),m=mob(f.mobile);if(!n)return fail(MSG.bad_name,'ac-name');if(!m)return fail(MSG.bad_mobile,'ac-mob');if(LIVE){if(!mailOk(f.email))return fail(MSG.email_address_invalid,'ac-mail');pw=$('#ac-pw').value;if(pw.length<8||!/[A-Za-z]/.test(pw)||!/\d/.test(pw))return fail(MSG.weak_password,'ac-pw')}
    if(!f.ok)return fail('وافق على سياسة الخصوصية عشان نكمل','ac-ok');if(LIVE&&C.turnstile&&!cap)return fail(MSG.captcha_failed);await B.signUp(f.email,pw);code('signup')},
  async in(){stash();if(LIVE){if(!mailOk(f.email))return fail(MSG.email_address_invalid,'ac-mail');pw=$('#ac-pw').value;if(!pw)return fail('اكتب كلمة السر','ac-pw');if(C.turnstile&&!cap)return fail(MSG.captcha_failed)}
    try{await B.signIn(f.email,pw)}catch(e){if(e.code==='email_not_confirmed'){await B.resend(f.email).catch(()=>{});code('signup');return}throw e}await entered('دخلت حسابك')},
  async forgot(){stash();if(LIVE&&!mailOk(f.email))return fail(MSG.email_address_invalid,'ac-mail');if(LIVE&&C.turnstile&&!cap)return fail(MSG.captcha_failed);await B.forgot(f.email);code('recovery')},
  async code(form){const t=digits($('#ac-code').value).replace(/\D/g,''),type=form.dataset.type;if(t.length<6)return fail('الرمز 6 أرقام','ac-code');await B.verify(f.email,t,type);signed=true;if(LIVE){f.np=1;keep.set(f)}
    /* the password typed here always wins: someone else may have started a sign-up with this address before */
    if(type==='recovery'||(LIVE&&!pw))return newPw();if(LIVE){try{await setMine()}catch(e){newPw();fail(say(e));return}}await entered('تم تسجيلك')},
  async newpw(){if(LIVE){pw=$('#ac-pw').value;if(pw.length<8||!/[A-Za-z]/.test(pw)||!/\d/.test(pw))return fail(MSG.weak_password,'ac-pw')}await setMine();if(!LIVE)await B.signIn();await entered('انحفظت كلمة السر')},
  async details(){stash();if(!nm(f.name))return fail(MSG.bad_name,'ac-name');if(!mob(f.mobile))return fail(MSG.bad_mobile,'ac-mob');if(!f.ok)return fail('وافق على سياسة الخصوصية عشان نكمل','ac-ok');await entered('تم تسجيلك')},
  async edit(){const n=nm($('#ac-name').value),m=mob($('#ac-mob').value);if(!n)return fail(MSG.bad_name,'ac-name');if(!m)return fail(MSG.bad_mobile,'ac-mob');await B.save({name:n,mobile:m,mk:$('#ac-mk').checked});await load();H.closeSheet();H.toast('انحفظت بياناتك','حسابي')}
};
async function run(fn,btn){if(busy)return;busy=true;const t=btn&&btn.textContent;if(btn){btn.disabled=true;btn.textContent='لحظة…'}try{await fn()}catch(e){fail(say(e));if(window.turnstile&&C.turnstile){try{window.turnstile.reset()}catch(x){}cap=''}}finally{busy=false;if(btn&&btn.isConnected){btn.disabled=false;btn.textContent=t}}}
document.addEventListener('submit',e=>{const fm=e.target.closest&&e.target.closest('[data-af]');if(!fm)return;e.preventDefault();e.stopImmediatePropagation();fail('');$$('[aria-invalid]',fm).forEach(i=>i.removeAttribute('aria-invalid'));run(()=>FORMS[fm.dataset.af](fm),$('[type=submit]',fm))},true);
const ACT={up:signUp,in:()=>{stash();signIn()},forgot:()=>{stash();forgot()},privacy,acc:accScr,edit,del:delAsk,
  pvback(){({up:signUp,details}[back]||H.closeSheet)()},
  eye(b){const i=b.previousElementSibling,s=i.type==='password';i.type=s?'text':'password';b.textContent=s?'اخفِ':'اظهر';b.setAttribute('aria-pressed',s)},
  resend(b){run(async()=>{await(b.dataset.type==='recovery'?B.forgot(f.email):B.resend(f.email));fail('أرسلنا رمز جديد')},null)},
  out(){run(async()=>{await B.out();left();H.toast('طلعت من حسابك','إرث')})},
  delyes(b){run(async()=>{await B.del(true);await load();H.closeSheet();H.toast('وصلنا طلب الحذف','حسابي')},b)},delno(){run(async()=>{await B.del(false);await load();H.toast('التغى طلب الحذف','حسابي')})}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a]');if(!b||!ACT[b.dataset.a])return;e.preventDefault();ACT[b.dataset.a](b)});

/* ---------- what the app uses ---------- */
window.ERTHACC={live:LIVE,get member(){return me},get name(){return me?me.name:''},get mobile(){return me?me.mobile:''},
  need(fn){if(me)return true;after=fn||null;signed?resume():signUp();return false},
  async book(w,t){if(!me)return false;await B.book(w,t);await load();return true},
  async join(){const s=await B.join();await load();return s},
  async evOn(k){if(!LIVE)return'';if(!keys[k])throw new Err('no_event');const c=await B.ev(keys[k]);await counts();await load();return c},
  async evOff(k){if(LIVE&&keys[k]){await B.evOff(keys[k]);await counts();await load()}},say,
  async init(h){H=h;paint();if(!LIVE)return;
    sb=window.supabase.createClient(C.url,C.key,{auth:{storageKey:'erth-auth',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true},global:{fetch:(u,o)=>fetch(u,{...o,keepalive:true})}});
    sb.auth.onAuthStateChange((ev)=>{if(ev==='SIGNED_OUT'&&signed)left()});
    await counts();const{data}=await sb.auth.getSession();if(data.session){signed=true;try{await load();if(!me)signed=!!(await sb.auth.getSession()).data.session}catch(e){}paint()}else sync()}};
})();
