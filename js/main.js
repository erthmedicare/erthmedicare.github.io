// المحرك: المشهد، الكاميرا، التنقل بين الأقسام، والتقاط المجسمات بالماوس واللمس.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { STATIONS } from './content.js';
import * as ui from './ui.js';
import { makeBackground, makeDust, damp, clamp, easeOut, C, setTextureHook, fastPick } from './lib.js';
import createHero from './st-hero.js';
import createAbout from './st-about.js';
import createTour from './st-tour.js';
import createBody, { createBodyWait } from './st-body.js';
import createTools from './st-tools.js';
import createTeam from './st-team.js';
import createPodcast from './st-podcast.js';
import createLibrary from './st-library.js';
import createPartners from './st-partners.js';
import createContact from './st-contact.js';
import { createFx, OUT, IN } from './fx.js';
import { createPost } from './post.js';
import { U as MU, OFF as morphOff, morphify, aim, createSparks } from './morph.js';

const canvas = document.getElementById('gl');
const SP = 80; // المسافة بين الأقسام
let W = innerWidth, H = innerHeight;
const mobile = () => ui.isPhone();
const coarse = matchMedia('(pointer: coarse)').matches;

// نقيس سرعة الشاشة (60 أو 90 أو 120 فريم) من أول لحظة، عشان نعرف كم وقت معنا لكل فريم
const probe = []; let probeLast = 0, probing = true;
requestAnimationFrame(function p(t) { if (!probing) return; if (probeLast) probe.push(t - probeLast); probeLast = t; requestAnimationFrame(p); });
const lowPct = (arr) => { const d = arr.filter((x) => x > 3 && x < 40).sort((a, b) => a - b); if (d.length < 45) return 0; const lo = d[Math.floor(d.length * 0.25)], md = d[Math.floor(d.length * 0.5)], hi = d[Math.floor(d.length * 0.75)]; return hi / lo < 1.22 ? md / 1000 : 0; }; // سرعة الشاشة: الوسيط، وبس لو الفريمات منتظمة فعلاً. لو متذبذبة ما نصدقها ونبقى على 60

// ── المشهد ──
const CPR = Math.min(devicePixelRatio || 1, coarse ? 2 : 1.5); // دقة الشاشة النهائية (الكلام والحبيبات). الجوال شاشته أكثف فياخذ سقف أعلى
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(CPR); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0; // ألوان صريحة على خلفية فاتحة
renderer.shadowMap.enabled = true; // الظل شغال على كل الأجهزة: هو اللي يعطي المجسمات عمق ويثبتها على منصتها renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xffffff, 0.02); scene.fog.color.setRGB(1.06, 1.07, 1.12); // نفس لون الخلفية
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 900);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.5;

const bg = makeBackground(); scene.add(bg);
const sparks = createSparks(scene); // شرار التفكك والتركيب
const dust = makeDust(coarse ? 500 : 1100, -30, SP * (STATIONS.length - 1) + 30), DUST = dust.material.opacity; scene.add(dust); dust.visible = false; // النقاط الطايرة انشالت: الخلفية نظيفة، والهوية في حلقات الأرضية
// إضاءة استوديو نهارية: ضوء رئيسي يرمي ظل ناعم، تعبئة قوية عشان ما في جهة سوداء، ولمسة فيروزية من الخلف
const key = new THREE.DirectionalLight(0xfff6ea, 2.3); const fill = new THREE.DirectionalLight(0xc3caff, 0.9); const rim = new THREE.DirectionalLight(C.teal, 1.1);
key.castShadow = true; key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 2.2;
Object.assign(key.shadow.camera, { left: -5.6, right: 5.6, top: 5.6, bottom: -5.6, near: 1, far: 44 });
scene.add(key, key.target, fill, fill.target, rim, rim.target, new THREE.HemisphereLight(0xffffff, 0xc4c9e6, 1.5));
function placeLights(st) { // الإضاءة ثابتة على القسم، ما تتحرك مع الكاميرا. تتوجه لمكان المجسمات الفعلي في القسم (عشان ظلها يقع داخل مساحة الظل)
  const x = st.home, z = st.view && st.view.look ? st.view.look[2] * 0.75 : 0;
  key.position.set(x + 5.5, 9, 7.5 + z); key.target.position.set(x, 2, z);
  fill.position.set(x - 8, 3, 5 + z); fill.target.position.set(x, 2, z);
  rim.position.set(x - 4, 6, -9 + z); rim.target.position.set(x, 2, z);
}

// المشهد ينرسم في هدف واحد، ثم التوهج وتعتيم الأطراف والحبيبات في مرور أخير خفيف
const post = createPost(renderer, { samples: coarse ? 2 : 4, bloom: false, vignette: [0.9, 0.91, 0.97], grain: 0 }); // بدون توهج: على الأبيض ما يبان ويثقّل
let fx = null; // الانتقال بين الأقسام، ينضاف بعد تحميل الهيكل

// ── الجودة تتكيف مع الجهاز: نقيس وقت كرت الشاشة لكل فريم ونعدّل دقة المشهد عشان الحركة تبقى ناعمة ──
const PR_MIN = Math.min(CPR, 0.6);
let pr = Math.min(CPR, 1), refresh = 1 / 60, div = 1, cool = 1.2, gpuAvg = 0, gpuPrev = 0, lagT = 0, tier = 0, shadowEvery = coarse ? 3 : 2, budgetK = 0.6;
const memo = [], recent = []; let prCeil = CPR, calmT = 0;
function setPR(v, force) { v = clamp(v, PR_MIN, CPR); if (!force && Math.abs(v - pr) < 0.03) return false; pr = v; post.setSize(W * pr, H * pr); return true; }
post.onSample = (ms) => { const g = Math.max(ms, gpuPrev); gpuPrev = ms; gpuAvg = gpuAvg ? gpuAvg + (g - gpuAvg) * 0.12 : g; };
function govern(raw) {
  // سرعة الشاشة: أقصر فترة تتكرر بين الفريمات
  if (div === 1) { recent.push(raw * 1000); if (recent.length >= 120) { const r = lowPct(recent); recent.length = 0; if (r && r < refresh * 0.85) refresh = Math.max(r, 1 / 165); } }
  if (!started || switching || enterT < 1.2 || raw > 0.25) return;
  lagT = raw > refresh * div * 1.45 ? lagT + raw : Math.max(0, lagT - raw * 2);
  cool -= raw; if (cool > 0) return;
  const budget = refresh * div * 1000 * budgetK;
  if (post.hasTimer && gpuAvg) {
    const k = gpuAvg / budget;
    if (k > 1.1) {
      if (pr > PR_MIN + 0.01) { const f = clamp(1 / Math.sqrt(k), 0.72, 0.94); if (setPR(pr * f)) gpuAvg *= f * f; cool = 0.5; }
      else if (tier < 1) { tier = 1; post.setSamples(2); gpuAvg *= 0.8; cool = 1; }
      // الشاشة سريعة (90 أو 120) والقسم أثقل من إنه يلحقها: نثبت على نص سرعتها بخطوات متساوية، بدل ما نخرّب الشكل
      else if (k > 1.25 && div < 2 && refresh < 1 / 75) { div = 2; tier = 0; post.setSamples(coarse ? 2 : 4); setPR(pr * 1.3, true); gpuAvg = 0; cool = 1.2; }
      else cool = 2;
    } else if (k < 0.78 && lagT < 0.1) {
      if (pr < CPR - 0.01) { const f = Math.min(1.14, Math.sqrt(0.88 / k)); if (setPR(pr * f)) gpuAvg *= f * f; cool = 1.6; }
      else if (tier > 0 && k < 0.6) { tier = 0; post.setSamples(coarse ? 2 : 4); gpuAvg *= 1.3; cool = 2; }
      else if (div > 1 && k < 0.42) { div = 1; gpuAvg = 0; cool = 2; }
      else cool = 1;
    } else if (lagT > 0.8 && budgetK > 0.36) { budgetK *= 0.88; lagT = 0; cool = 0.6; } // كرت الشاشة مشغول بأشياء ثانية: نترك له مجال أكبر
  } else if (!post.hasTimer && lagT < 0.05 && pr < prCeil - 0.02) { // الحركة ناعمة وفيه مجال: نرفع الدقة شوي شوي لين سقف الشاشة
    calmT += 1; cool = 0.5; if (calmT >= 4) { calmT = 0; setPR(Math.min(prCeil, pr * 1.1)); cool = 1.4; }
  } else if (lagT > 0.5) { // المتصفح ما يعطي قياس مباشر: نراقب تأخر الفريمات ونخفف بالتدريج
    lagT = 0; cool = 1; calmT = 0;
    if (pr > PR_MIN + 0.01) { prCeil = Math.max(PR_MIN, pr * 0.92); setPR(pr * 0.85); } // وما نرجع نطلع فوق المستوى اللي علّق عنده
    else if (tier < 3) { tier++; if (tier === 1) post.setSamples(2); else if (tier === 2) shadowEvery = 4; else post.bloom = false; }
  }
}

// ── تحميل المجسمات ──
const loadbar = document.getElementById('loadbar');
const gltf = new GLTFLoader(); gltf.setMeshoptDecoder(MeshoptDecoder);
const B64 = document.documentElement.hasAttribute('data-models-b64'); // نسخة المعاينة تحمّل المجسمات كنص
const loadGLB = (url, onProg) => B64
  ? fetch(url + '.txt').then((r) => r.text()).then((t) => { const bin = atob(t.trim()), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); onProg && onProg(1); return new Promise((res, rej) => gltf.parse(u.buffer, '', (g) => res(g.scene), rej)); })
  : new Promise((res, rej) => gltf.load(url, (g) => res(g.scene), (e) => onProg && e.total && onProg(e.loaded / e.total), rej));

// ملف ينزل مع عدّاد (البايتات اللي وصلت)
async function loadBin(url, onBytes) {
  if (B64) { const bin = atob((await (await fetch(url + '.txt')).text()).trim()), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); onBytes(u.length); return u.buffer; }
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); if (!r.body || !r.body.getReader) return r.arrayBuffer();
  const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes(n); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer;
}

// ── أدوات يستخدمها كل قسم ──
const _v = new THREE.Vector3(), _cp = new THREE.Vector3(), _cq = new THREE.Quaternion();
const pointer = { x: 0, y: 0, px: -9999, py: -9999, inside: false };
const ctx = {
  THREE, scene, camera, renderer, mobile, coarse, ui, pointer, loadGLB, assets: {}, stagePx: { l: 0, r: 1, t: 0, b: 1 },
  project(world, out = {}) { _v.copy(world).project(camera); out.x = (_v.x * 0.5 + 0.5) * W; out.y = (-_v.y * 0.5 + 0.5) * H; out.behind = _v.z > 1; return out; },
  go: (id) => go(typeof id === 'number' ? id : STATIONS.findIndex((s) => s.id === id)),
  station: (id) => stations[STATIONS.findIndex((s) => s.id === id)],
  // الجولة مفتوحة فوق الموقع: نوقف الرسم ونترك ذاكرة كرت الشاشة لها، ونرجعها لما تنقفل
  sleep(v) { ui.state.walkOpen = v; if (v) post.setSize(16, 16); else { resize(); shadowNow = true; } },
  // تجهيز خامات مجموعة قبل ما تظهر، عشان ما يصير تقطيع أول مرة
  compile(group) { const v = group.visible; group.visible = true; renderer.compile(scene, camera); group.visible = v; },
};
setTextureHook((tex) => renderer.initTexture(tex));

let needBody = () => {}; // تحميل مجسمات الجسم عند القرب منه، تتعرّف في start
const BODY_BYTES = 4798280;
let stations = [], current = 0, switching = false, hovered = null, started = false;
const camPos = new THREE.Vector3(0, 1.5, 14), camLook = new THREE.Vector3(), stage = { cx: 0.5, cy: 0.5, w: 0.6, h: 0.8 };
const tPos = new THREE.Vector3(), tLook = new THREE.Vector3(), dir = new THREE.Vector3();

const fxS = { cx: 0.5, cy: 0.5 };
const _stage = { cx: 0.5, cy: 0.5, w: 0.6, h: 0.8 };
function stageFor(st) { // مساحة المجسمات كنسبة من الشاشة، محسوبة من مكان عمود الكلام الفعلي
  const r = ui.stageRect(mobile(), !!st.tools); Object.assign(ctx.stagePx, r);
  _stage.cx = (r.l + r.r) / 2 / W; _stage.cy = (r.t + r.b) / 2 / H; _stage.w = Math.max(0.2, (r.r - r.l) / W); _stage.h = Math.max(0.2, (r.b - r.t) / H);
  return _stage;
}
function viewTarget(st) {
  const v = st.focus || st.view;
  const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const d = Math.max(v.fitH / 2 / Math.tan(vf / 2) / stage.h, v.fitW / 2 / Math.tan(hf / 2) / stage.w);
  tLook.set(v.look[0] + st.home, v.look[1], v.look[2]); // مكان القسم الثابت، مو مكان المجسم وهو يتحرك في الانتقال
  dir.set(v.dir[0], v.dir[1], v.dir[2]).normalize(); tPos.copy(tLook).addScaledVector(dir, d);
}

// الانتقال: مجسمات القسم الحالي تطلع من المسرح والقسم الجديد يدخل بحركة مختلفة في كل مرة.
// الخلفية ما تتغطى أبداً، والحركة بين كل قسمين لها شكلها: طلوع، ابتعاد في الضباب، لفّة، انسحاب للجنب...
const MOVE = { y: 3.4, z: -9, s: 0.9 };
// الانتقال الجديد: ثلاث شخصيات تتبادل، كل قسم له دخلته. المجسمات تتفكك على شكل موجة بحافة فيروزية، والقسم الجاي يتركب بنفس الموجة
const KINDS = [
  { mv: { y: 1.1, z: -1.2, s: 0.97 } }, // 0 موجة صاعدة: تتكوّن من تحت لفوق، والصورة تتموّج بحلقة من مكان الضغطة
  { mv: { x: 2.2, ry: 0.5, s: 0.97 } }, // 1 مسح جانبي: خط ضوء يعبر المسرح
  { mv: { ry: 1.0, y: 0.35, s: 0.88 } }, // 2 دوامة: تتجمع من القلب وتلف
];
const kindOf = (i) => { const k = STATIONS.findIndex((s) => s.id === 'tour'); return i === k ? 0 : (i > k ? i - 1 : i) % 3; }; // كل قسم يحتفظ بانتقاله المعتمد، وقسم الجولة له الموجة
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tap = { x: 0.5, y: 0.5, t: -9 };
function trMove(kind, dir) { const m = KINDS[kind].mv; return { x: (m.x || 0) * dir, y: m.y || 0, z: m.z || 0, ry: m.ry || 0, s: m.s || 1 }; } // حركة وحدة خفيفة لكل الانتقالات: القسم ينسحب بهدوء، والتنويع يجي من دخلة كل قسم بمحتواه (ownIntro)
let enterT = 9, shadowNow = true, trans = null, railPt = null; const railT = { x: 0, y: 0, r: 8 };
// المقدمة عند أول فتح للموقع: الكاميرا تبدأ قريبة من الحوض وتطلع مع العمود وهو يتركب فقرة فقرة، بعدين تبعد ويدخل الكلام
const INTRO = 3.6; let introT = 9, introRate = 1;
if (!location.hash || location.hash === '#hero') document.body.classList.add('intro');
function endIntro() { const c = document.body.classList; if (c.contains('intro')) { c.remove('intro'); c.add('intro-done'); } ui.stageDirty(2500); }
addEventListener('pointerdown', () => { if (introT < INTRO) { introRate = 3.5; const s0 = stations[0]; s0 && s0.rush && s0.rush(); } }, { passive: true }); // ضغطة وقت المقدمة تسرّعها
function pose(st, mv, k, flip) { // k: 0 في مكانه، 1 برا المسرح. flip يعكس الاتجاه الرأسي واللفّة (الدخول عكس الخروج)
  const g = st.group; if (!mv || k <= 0) { g.position.set(st.home, 0, 0); g.rotation.y = 0; g.scale.setScalar(1); return; }
  g.position.set(st.home + (mv.x || 0) * k, (mv.y || 0) * k * flip, (mv.z || 0) * k); g.rotation.y = (mv.ry || 0) * k * flip; g.scale.setScalar(1 + ((mv.s || 1) - 1) * k);
}
function go(i) {
  i = clamp(i, 0, stations.length - 1); if (!started || i === current || switching) return;
  if (Math.abs(i - STATIONS.findIndex((s) => s.id === 'body')) <= 1) needBody(); // قرب من قسم الجسم (اللي قبله أو بعده أو هو نفسه)
  ui.closePanel(); ui.hideTip(); setHover(null); switching = true; ui.setFxLabel(i); ui.fxOn(true);
  const dirT = i > current ? 1 : -1, kind = kindOf(i); trans = { to: i, t: 0, phase: 0, mv: trMove(kind, dirT), dir: dirT, kind };
  const fresh = performance.now() - tap.t < 450; post.tr.uTrO.value.set(fresh ? tap.x : stage.cx, fresh ? tap.y : 1 - stage.cy); post.tr.uTrK.value = kind; post.tr.uTrD.value = dirT;
  if (!REDUCED) { aim(stations[current], kind, dirT); try { sparks.out(stations[current]); } catch (e) { console.warn('sparks', e); } }
  fx && fx.play(i, i < current);
  // خانة القسم الجديد في العمود الصغير: الفقرة تروح لها وتركب فيها آخر الانتقال
  const di = document.querySelectorAll('#dots button i')[i], rc = di && di.getBoundingClientRect(); railPt = rc && rc.width ? { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2, r: Math.max(6, rc.width * 0.5) } : null; if (fx) fx.target = null;
}
function trFx() { if (trans.soft) return; // التموّج على الشاشة: يكبر لين لحظة التبديل ويهدأ مع دخول القسم الجديد
  if (REDUCED) { post.tr.uTr.value = 0; return; }
  const all = trans.phase === 0 ? trans.t : OUT + trans.t, P = clamp(all / (OUT + IN), 0, 1), pc = OUT / (OUT + IN);
  post.tr.uTrP.value = P; post.tr.uTr.value = P < pc ? Math.pow(P / pc, 1.6) : Math.pow(1 - (P - pc) / (1 - pc), 1.4);
}
function runTrans(dt) {
  trans.t += dt; shadowNow = true; trFx();
  if (trans.phase === 0) {
    const k = Math.pow(clamp(trans.t / OUT, 0, 1), 2.2); pose(stations[current], trans.mv, k, trans.dir); dust.material.opacity = DUST * (1 - k);
    if (!REDUCED) { const cx = -0.2 + 1.4 * Math.pow(clamp(trans.t / OUT, 0, 1), 1.15); MU.uCut.value.set(cx, 9); sparks.set(0, cx, time, stations[current]); }
    if (trans.t >= OUT) { const old = stations[current]; jump(trans.to); pose(old, null); trans.phase = 1; trans.t = 0; if (!mobile()) ui.fxOn(false); ui.fxIn(true); if (!REDUCED) { aim(stations[current], trans.kind, trans.dir); MU.uCut.value.set(-9, -0.2); try { sparks.in(stations[current]); } catch (e) { console.warn('sparks', e); } } }
  }
  if (trans.phase === 1) {
    if (trans.t > 0.52) ui.fxOn(false); // على الجوال كلام القسم وأزراره يظهروا بعد ما يخف الرقم وتنزل الفقرة، فما يركبوا على بعض
    const st = stations[current], k = 1 - easeOut(clamp(trans.t / IN, 0, 1)); if (!st.ownIntro) pose(st, trans.mv, k, -trans.dir); dust.material.opacity = DUST * (1 - k);
    if (!REDUCED) { const cy = -0.2 + 1.45 * Math.pow(clamp(trans.t / (IN * 0.92), 0, 1), 0.85); MU.uCut.value.set(-9, cy); sparks.set(1, cy, time); sparks.set(0, 1.2 + trans.t / IN, time); }
    if (trans.t >= IN) { pose(st, null); dust.material.opacity = DUST; const fin = trans.done; trans = null; fin && fin(); switching = false; ui.fxIn(false); morphOff(); post.tr.uTr.value = 0; sparks.hide(); }
  }
}
function jump(i) {
  const prev = stations[current]; if (prev !== stations[i]) { prev.leave && prev.leave(); prev.group.visible = false; pose(prev, null); memo[current] = { pr, div }; try { localStorage.setItem('erthPR', pr.toFixed(2)); } catch (e) { /* التخزين مقفول */ } }
  if (introT < INTRO) { introT = 9; endIntro(); }
  current = i; activate(); enterT = 0; shadowNow = true;
  if (memo[i]) { div = memo[i].div; if (setPR(memo[i].pr)) gpuAvg = 0; cool = 1.2; } else div = 1; // كل قسم يتذكر الدقة اللي تناسبه
  const st = stations[i]; Object.assign(stage, stageFor(st)); st.restage && st.restage(); viewTarget(st);
  camLook.copy(tLook); camPos.copy(tPos); // الكاميرا تنتقل مباشرة، والحركة كلها من المجسمات نفسها
}
function activate(same) { // same: نفس القسم بس وصلت مجسماته، فالعنوان ما ينعاد
  const st = stations[current]; morphify(st.group); st.group.visible = true; st.prepare && st.prepare(); const nx = stations[current + 1]; nx && nx.prepare && nx.prepare();
  st.enter && st.enter(); if (!same) ui.setStation(current, st.titleExtra ? (a, t) => st.titleExtra(a, t) : null); ui.setTools(st.tools || null);
}

// ── الالتقاط ──
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(px, py) {
  const st = stations[current]; if (!st.pickables || !st.pickables.length) return null;
  ndc.set((px / W) * 2 - 1, -(py / H) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = st.fastPick && !coarse ? fastPick(ray.ray, st.pickables) : ray.intersectObjects(st.pickables, false);
  if (!hits.length) return null;
  return st.resolve ? st.resolve(hits) : { data: hits[0].object.userData.pick, hit: hits[0] };
}
function setHover(res) {
  const data = res ? res.data : null; if (data === hovered) return; hovered = data;
  const st = stations[current]; st.hover && st.hover(data, res && res.hit);
  canvas.style.cursor = data ? 'pointer' : st.drag ? 'grab' : '';
}

// ── الإدخال ──
let down = null, pickDirty = false, pickAt = 0;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false, type: e.pointerType, axis: null }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  pointer.px = e.clientX; pointer.py = e.clientY; pointer.x = (e.clientX / W) * 2 - 1; pointer.y = -(e.clientY / H) * 2 + 1; pointer.inside = true;
  if (down) {
    const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY;
    const tx = e.clientX - down.x, ty = e.clientY - down.y;
    if (!down.moved && Math.hypot(tx, ty) > 7) { down.moved = true; down.axis = Math.abs(tx) > Math.abs(ty) * 0.9 ? 'x' : 'y'; setHover(null); ui.hideTip(); }
    const st = stations[current];
    if (down.moved && st.drag && (down.type === 'mouse' || down.axis === 'x')) { st.drag(dx, dy); canvas.style.cursor = 'grabbing'; }
  } else if (e.pointerType === 'mouse') pickDirty = true;
});
canvas.addEventListener('pointerup', (e) => {
  tap.x = e.clientX / W; tap.y = 1 - e.clientY / H; tap.t = performance.now();
  if (!down) return; const d = down; down = null; canvas.style.cursor = '';
  const tx = e.clientX - d.x, ty = e.clientY - d.y;
  if (!d.moved) { // ضغطة
    const res = pick(e.clientX, e.clientY); const st = stations[current];
    if (res && res.data) { if (d.type !== 'mouse') { hovered = null; } st.click && st.click(res.data, res.hit); }
    else if (ui.state.panelOpen) ui.closePanel();
    else st.clickEmpty && st.clickEmpty();
  } else if (d.type !== 'mouse' && d.axis === 'y' && Math.abs(ty) > 70 && performance.now() - d.t < 700 && !ui.state.panelOpen) {
    go(current + (ty < 0 ? 1 : -1)); // سحب للأعلى = القسم التالي
  }
});
canvas.addEventListener('pointerleave', () => { pointer.inside = false; if (!down) { setHover(null); ui.hideTip(); } });
let wheelLock = 0, wheelAcc = 0;
addEventListener('wheel', (e) => {
  if ((e.target.closest && e.target.closest('#panel, #modal, #menu')) || ui.blocking()) return;
  const now = performance.now(); if (now < wheelLock) return;
  wheelAcc += e.deltaY; if (Math.abs(wheelAcc) < 60) return;
  if (ui.state.panelOpen) { ui.closePanel(); } else go(current + (wheelAcc > 0 ? 1 : -1));
  wheelAcc = 0; wheelLock = now + 900;
}, { passive: true });
addEventListener('keydown', (e) => {
  if (ui.blocking() || (e.target.closest && e.target.closest('input, textarea, select'))) return;
  if (['ArrowDown', 'PageDown', 'ArrowLeft'].includes(e.key)) go(current + 1);
  if (['ArrowUp', 'PageUp', 'ArrowRight'].includes(e.key)) go(current - 1);
});
addEventListener('hashchange', () => { const i = STATIONS.findIndex((s) => '#' + s.id === location.hash); if (i >= 0) go(i); });
addEventListener('resize', resize);
function resize() {
  W = innerWidth; H = innerHeight; camera.aspect = W / H; camera.fov = mobile() ? 44 : 38;
  renderer.setSize(W, H, false); post.setSize(W * pr, H * pr); stations.forEach((s) => s.resize && s.resize()); fx && fx.resize(W, H, camera.fov); shadowNow = true;
}

// ── الحلقة ──
let time = 0, lastNow = 0, frameNo = 0, wasBlocked = false;
let paused = false; // للفحص: نوقف الحركة ونحرك الإطارات يدوياً
const draw = () => post.render(scene, camera, fx && fx.drawn ? fx : null, time);
let rafNo = 0, late = 0;
function frame(now) { requestAnimationFrame(frame); if (div > 1 && rafNo++ % div) return; step(now); }
function step(now) {
  // وقت الفريم من ساعة الشاشة نفسها (مو من ساعة الكود)، عشان الحركة تمشي بخطوات متساوية
  const raw = lastNow ? (now - lastNow) / 1000 : 1 / 60; lastNow = now;
  if (paused) { draw(); return; }
  if (ui.blocking()) { wasBlocked = true; return; } // القائمة أو نافذة الحجز تغطي المشهد: نوقف الرسم
  if (wasBlocked) { wasBlocked = false; tick(1 / 60); return; }
  govern(raw);
  let dt = Math.min(0.05, raw);
  // دخول باب الجولة يمشي بالساعة: لو الجهاز ضعيف وتأخر الرسم أكثر من 0.6 ثانية نلحق الوقت، فما يبقى القسم فاضي قدام الزائر
  if (stations[current].id === 'tour' && (trans ? trans.phase === 1 : enterT < 2.5)) { late += raw - dt; if (late > 0.6) { const x = Math.min(late - 0.6, 1); dt += x; late -= x; } } else late = 0;
  tick(dt);
}
function tick(dt) {
  time += dt; if (trans) runTrans(dt); const t = time, st = stations[current];
  if (enterT < 9) enterT += dt;
  const sg = stageFor(st); for (const k of ['cx', 'cy', 'w', 'h']) stage[k] = damp(stage[k], sg[k], 4, dt);
  viewTarget(st);
  if (introT < INTRO) {
    introT += dt * introRate; const u = clamp(introT / INTRO, 0, 1), k = u * u * (3 - 2 * u), r = 0.5 + 0.5 * k, lift = (1 - k) * 2.7;
    const lx = tLook.x * k; // الكاميرا تبدأ أقرب شوي وعند أعلى العمود، وتنزل معه بهدوء وهو يتركب من فوق لتحت
    camLook.set(lx, tLook.y + lift, tLook.z);
    camPos.set(lx + (tPos.x - tLook.x) * r + (1 - k) * 0.3, tLook.y + (tPos.y - tLook.y) * r + lift + (1 - k) * 0.3, tLook.z + (tPos.z - tLook.z) * r);
    if (u > 0.7) endIntro();
  } else {
  camPos.x = damp(camPos.x, tPos.x, 2.8, dt); camPos.y = damp(camPos.y, tPos.y, 2.8, dt); camPos.z = damp(camPos.z, tPos.z, 2.8, dt); camLook.x = damp(camLook.x, tLook.x, 3.4, dt); camLook.y = damp(camLook.y, tLook.y, 3.4, dt); camLook.z = damp(camLook.z, tLook.z, 3.4, dt);
  }
  const camD = camPos.distanceTo(camLook); scene.fog.density = Math.min(0.02, 0.2 / Math.max(camD, 1)); // الضباب يتبع بعد الكاميرا: المجسم اللي نشوفه يبقى واضح حتى لو الكاميرا بعيدة (الجوال)
  const par = coarse ? 0 : camD * 0.022;
  // حركة كاميرا خفيفة مع الانتقال: تبعد شوي والقسم يطلع، وتقرّب بنعومة والجديد يتركب (والدوامة فيها ميلان بسيط)
  let dol = 0, roll = 0;
  if (trans && !REDUCED && !trans.soft) { if (trans.phase === 0) dol = 0.1 * Math.pow(clamp(trans.t / OUT, 0, 1), 2); else { const e = 1 - easeOut(clamp(trans.t / IN, 0, 1)); dol = 0.14 * e; if (trans.kind === 2) roll = 0.07 * trans.dir * e; } }
  const cx = camLook.x + (camPos.x - camLook.x) * (1 + dol), cy = camLook.y + (camPos.y - camLook.y) * (1 + dol), cz = camLook.z + (camPos.z - camLook.z) * (1 + dol);
  camera.position.set(cx + pointer.x * par, cy + pointer.y * par * 0.6, cz); camera.lookAt(camLook); if (roll) camera.rotateZ(roll);
  camera.setViewOffset(W, H, (0.5 - stage.cx) * W, (0.5 - stage.cy) * H, W, H);
  for (const k of ['cx', 'cy']) fxS[k] = trans ? damp(fxS[k], stage[k], 3, dt) : stage[k]; // الفقرة تنتقل بنعومة لو مساحة القسم الجديد مختلفة
  if (fx && fx.drawn) { fx.camera.setViewOffset(W, H, (0.5 - fxS.cx) * W, (0.5 - fxS.cy) * H, W, H); if (railPt) { railT.x = ((railPt.x + (0.5 - fxS.cx) * W) / W) * 2 - 1; railT.y = -(((railPt.y + (0.5 - fxS.cy) * H) / H) * 2 - 1); railT.r = railPt.r; fx.target = railT; } } // الفقرة في نص المسرح، مو نص الشاشة
  bg.position.copy(camera.position); bg.material.uniforms.time.value = t;
  if (trans) sparks.size(0.05 * (H * pr * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  placeLights(st);
  camera.updateMatrixWorld();
  if (st.toolsAnchor && !mobile()) { // الشاشات الكبيرة: أزرار القسم تلزق تحت منصته مباشرة بدل ما تبقى بعيدة تحت. نحسب مكان حافة المنصة بدون أثر حركة الماوس عشان الأزرار ما تهتز
    _cp.copy(camera.position); _cq.copy(camera.quaternion); camera.position.copy(camPos); camera.lookAt(camLook); camera.updateMatrixWorld();
    _v.set(st.home + st.toolsAnchor[0], st.toolsAnchor[1], st.toolsAnchor[2]).project(camera); ui.toolsTop((-_v.y * 0.5 + 0.5) * H);
    camera.position.copy(_cp); camera.quaternion.copy(_cq); camera.updateMatrixWorld();
  } else ui.toolsTop(null);
  if (pickDirty && !down && !switching && !ui.blocking()) { const now = performance.now(); if (now - pickAt > 45) { pickAt = now; pickDirty = false; setHover(pick(pointer.px, pointer.py)); } }
  st.update(dt, t, true);
  ui.update();
  fx && fx.update(dt);
  // الظل يتحدّث فريم ويرتاح فريم: الفرق ما ينشاف، والحمل ينزل للنص. والقسم الثقيل يحدّث ظله بس لما يتحرك
  // على الجوال: وقت الانتقال بين الأقسام الظل يخفت وما ينحسب (حسابه والمجسمات كلها تتحرك هو أثقل شي في الانتقال)، ويرجع أول ما يستقر القسم
  key.shadow.intensity = damp(key.shadow.intensity, switching ? 0 : 1, switching ? 14 : 5, dt); // الظل ما يتبع التفكك، فيخفت وقت الانتقال ويرجع لما يستقر القسم
  if (!(coarse && switching) && (shadowNow || (st.shadowDirty ? st.shadowDirty() : frameNo % shadowEvery === 0))) { renderer.shadowMap.needsUpdate = true; shadowNow = false; }
  frameNo++;
  draw();
}

// ── البداية ──
// كل مجسم معتم يرمي ظل ويستقبله
function shadowize(root) {
  root.traverse((o) => { if (o.userData.noShadow) return; if (o.isMesh && !o.isInstancedMesh && o.material && !Array.isArray(o.material) && !o.material.transparent && o.material.isMeshStandardMaterial) { o.castShadow = true; o.receiveShadow = true; } else if (o.isMesh && (Array.isArray(o.material) || o.isInstancedMesh)) { o.castShadow = true; o.receiveShadow = true; } });
}
async function start() {
  const TM = (window.__erthT = { t0: Math.round(performance.now()) }), mark = (k) => { TM[k] = Math.round(performance.now() - TM.t0); }; // توقيت مراحل الفتح (للفحص)
  ui.init({ go, near: () => needBody(), next: () => go(current + 1), prev: () => go(current - 1), current: 0 });
  const bar = (v) => { loadbar.style.width = `${Math.round(v * 100)}%`; }, prog = (a, b) => (p) => bar(a + (b - a) * p);
  // فتح سريع: ما ننتظر إلا العمود (البداية تحتاجه). مجسمات الجسم (4.8 ميجا) ما تنزل إلا لما يقرب الزائر من قسم الجسم (needBody)،
  // وباقي الأقسام تتجهز لكرت الشاشة واحد واحد بعد المقدمة بدل ما الزائر ينتظرها كلها قدام شاشة تحميل.
  const pS = loadGLB('assets/models/spine.glb', prog(0.05, 0.9)); // نسخة خفيفة فيها العمود والحوض بس (خُمس حجم الهيكل الكامل): هذا كل اللي تحتاجه البداية
  ctx.assets.spine = await pS; mark('skeleton');
  try { ctx.assets.spine.updateMatrixWorld(true); fx = createFx({ scene, skeleton: ctx.assets.spine, textEl: document.getElementById('fxText') }); } catch (e) { console.warn('fx', e); fx = null; }
  await Promise.race([document.fonts.ready.catch(() => {}), new Promise((r) => setTimeout(r, 1200))]); mark('fonts');
  const makers = [createHero, createAbout, createTour, createBody, createTools, createTeam, createPodcast, createLibrary, createPartners, createContact], BODY = makers.indexOf(createBody);
  const mount = (st, i) => { st.home = i * SP; st.group.position.x = st.home; st.group.visible = false; scene.add(st.group); shadowize(st.group); morphify(st.group); return st; };
  const bodyStub = () => createBodyWait(ctx, () => needBody());
  stations = makers.map((mk, i) => mount(i === BODY ? bodyStub() : mk(ctx), i)); mark('stations');
  const h = STATIONS.findIndex((x) => '#' + x.id === location.hash); current = h > 0 ? h : 0;
  const r0 = lowPct(probe); probing = false; if (r0) refresh = clamp(r0, 1 / 165, 1 / 50);
  resize(); camera.updateProjectionMatrix();
  const st = stations[current]; st.group.visible = true; st.prepare && st.prepare();
  Object.assign(stage, stageFor(st)); viewTarget(st); camPos.copy(tPos).add(new THREE.Vector3(0, 1, 6)); camLook.copy(tLook);
  camera.position.copy(camPos); camera.lookAt(camLook); camera.updateMatrixWorld(); placeLights(st);
  try { await renderer.compileAsync(st.group, camera, scene); } catch (e) { console.warn(e); } mark('compile'); // القسم الحالي بس، والباقي في الخلفية
  started = true; activate();
  // دقة البداية: آخر دقة ناسبت هذا الجهاز لو زارنا قبل، وإلا قيمة متوسطة والضابط يعدّلها خلال ثواني
  let saved = 0; try { saved = +localStorage.getItem('erthPR') || 0; } catch (e) { /* التخزين مقفول */ }
  setPR(saved ? clamp(saved, PR_MIN, CPR) : post.hasTimer ? Math.min(CPR, 1) : coarse ? CPR * 0.85 : Math.min(CPR, 1), true);
  // أول فريمات تنرسم ورا شاشة الشعار: رفع المجسم لكرت الشاشة وتجهيز الرسم يصير هنا، مو والحركة شغالة
  for (let i = 0; i < 3; i++) { renderer.shadowMap.needsUpdate = true; try { draw(); } catch (e) { console.warn(e); } await new Promise((r) => { let ok = false; const f = () => { if (!ok) { ok = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 70); }); }
  bar(1); mark('ready');
  window.__erth = { tick: (n = 60, dt = 1 / 30) => { for (let i = 0; i < n; i++) tick(dt); }, go, jump, ctx, pick, stations, pause: (v = true) => { paused = v; }, setPR, step, dbg: { post, key, scene, renderer }, get stats() { return { pr: +pr.toFixed(2), hz: Math.round(1 / refresh), gpuMs: +gpuAvg.toFixed(1), tier, div, budgetK: +budgetK.toFixed(2) }; }, get fx() { return fx; }, get current() { return current; } }; // للفحص والتجربة
  // شعار الفتح يكمل تركيبه أول (لو الموقع جهز قبله)، بعدين يطير لمكانه في أعلى الصفحة والقسم يبدأ حركته من أولها
  const LI = window.__logoIntro; if (LI && LI.ready) { try { await LI.ready; } catch (e) { /* نكمل بدونه */ } } mark('logo');
  // مساحة المجسمات تنقاس من جديد الآن: القياس الأول صار قبل ما ينكتب عنوان القسم وتتحمل الخطوط، فكان الكلام يتراكب مع المجسم عند أول فتح
  ui.stageDirty(4000); document.fonts.ready.then(() => ui.stageDirty(2500)).catch(() => {}); addEventListener('load', () => ui.stageDirty(2500)); addEventListener('orientationchange', () => ui.stageDirty(2500));
  if (window.__erthPlain) window.__erthPlain.hide(); // الموقع جهز: لو الصفحة البديلة ظاهرة ترجع تختفي
  requestAnimationFrame(frame);
  { if (LI && LI.leave) LI.leave(); else document.getElementById('loader').classList.add('done'); const s0 = stations[current]; s0.enter && s0.enter(); enterT = 0; if (s0.ownIntro && document.body.classList.contains('intro')) introT = 0; else endIntro(); if (!s0.ownIntro) { const kd = kindOf(current); trans = { to: current, t: 0, phase: 1, mv: trMove(kd, 1), dir: 1, kind: kd }; post.tr.uTrK.value = kd; post.tr.uTrD.value = 1; post.tr.uTrO.value.set(stage.cx, 1 - stage.cy); if (!REDUCED) { aim(s0, kd, 1); MU.uCut.value.set(-9, -0.2); try { sparks.in(s0); } catch (e) { console.warn('sparks', e); } } switching = true; ui.fxIn(true); } }
  // ── في الخلفية ──
  const calm = () => new Promise((res) => { const w = () => (introT < INTRO || switching || enterT < 1.2 ? setTimeout(w, 300) : res()); w(); }); // ننتظر لين تهدأ الحركة عشان التجهيز ما يقطّعها
  const warmRT = new THREE.WebGLRenderTarget(64, 64);
  const ready = async (s0) => {
    s0.prepare && s0.prepare(); try { await renderer.compileAsync(s0.group, camera, scene); } catch (e) { console.warn(e); }
    await calm(); if (s0 === stations[current]) return;
    try { // رسمة وحدة مخفية للقسم: ترفع مجسماته وصوره لكرت الشاشة الآن والزائر واقف، بدل ما تنرفع لحظة الانتقال وتثقّله
      const cp = camera.position.clone(), cq = camera.quaternion.clone(), cur = stations[current];
      cur.group.visible = false; s0.group.visible = true; viewTarget(s0); camera.position.copy(tPos); camera.lookAt(tLook); camera.updateMatrixWorld(); placeLights(s0); renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(warmRT); renderer.render(scene, camera); renderer.setRenderTarget(null);
      s0.group.visible = false; cur.group.visible = true; camera.position.copy(cp); camera.quaternion.copy(cq); camera.updateMatrixWorld(); viewTarget(cur); placeLights(cur); shadowNow = true;
    } catch (e) { console.warn(e); }
  };
  // قسم الجسم: ينزل مرة وحدة أول ما يقرب الزائر منه. لين يوصل يشوف العمود ونسبة التحميل، وبعدها الجسم يتركب حوله
  const still = () => new Promise((res) => { const w = () => (introT < INTRO || switching ? setTimeout(w, 120) : res()); w(); });
  let bodyJob = null;
  needBody = () => bodyJob || (bodyJob = (async () => {
    const wait = stations[BODY]; wait.progress(0);
    try {
      const got = {}, tell = () => wait.progress(clamp(Object.values(got).reduce((a, b) => a + b, 0) / BODY_BYTES, 0, 0.99));
      const files = await Promise.all(['skeleton', 'muscles', 'skin'].map((n) => loadBin(`assets/models/${n}.glb`, (b) => { got[n] = b; tell(); })));
      await still(); // فك الملفات ثقيل، فما نسويه والحركة شغالة
      const [sk, m, k] = await Promise.all(files.map((f) => new Promise((res, rej) => gltf.parse(f, '', (g) => res(g.scene), rej))));
      ctx.assets.skeleton = sk; ctx.assets.muscles = m; ctx.assets.skin = k; mark('models');
      if (current !== BODY) await calm();
      const body = mount(createBody(ctx), BODY); body.resize && body.resize(); mark('body');
      if (current !== BODY) { if (wait.picked) body.selectLater(wait.picked); stations[BODY] = body; scene.remove(wait.group); await ready(body); return; }
      try { body.group.visible = true; await renderer.compileAsync(body.group, camera, scene); } catch (e) { console.warn(e); } finally { body.group.visible = false; }
      await still(); stations[BODY] = body; memo[BODY] = null;
      if (current !== BODY) { scene.remove(wait.group); return; }
      if (wait.picked) body.selectLater(wait.picked); activate(true); shadowNow = true;
      if (REDUCED) { scene.remove(wait.group); return; }
      // العمود يبقى واقف، والجسم يتركب حوله من تحت لفوق بنفس حركة الانتقالات
      wait.hold(); aim(body, 0, 1); MU.uCut.value.set(-9, -0.2); try { sparks.in(body); } catch (e) { console.warn('sparks', e); }
      trans = { to: BODY, t: 0, phase: 1, mv: null, dir: 1, kind: 0, soft: true, done: () => scene.remove(wait.group) }; switching = true; ui.fxIn(true);
    } catch (e) { console.warn('body', e); bodyJob = null; wait.progress(-1); } // النت وقف: يطلع زر يعيد المحاولة
  })());
  if (Math.abs(current - BODY) <= 1) needBody();
  (async () => { // باقي الأقسام: خاماتها وبرامج الرسم تتجهز واحد واحد
    await calm();
    if (fx) { try { fx.resize(W, H, camera.fov); await renderer.compileAsync(fx.scene, fx.camera); } catch (e) { console.warn(e); } }
    for (let i = 0; i < stations.length; i++) { const s0 = stations[i]; if (i === current) continue; await calm(); await ready(s0); await new Promise((r) => setTimeout(r, 250)); }
    mark('warm');
  })();
}
start().catch((e) => { console.error(e); if (window.__erthPlain) window.__erthPlain.show(); document.getElementById('loader').classList.add('err'); document.getElementById('loadtxt').textContent = 'تعذّر فتح الموقع. حدّث الصفحة وحاول مرة ثانية.'; });
