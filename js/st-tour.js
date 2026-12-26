// استكشف مركز إرث: صورة كبيرة لمدخل المركز (مولّدة، وشعار إرث الأصلي مركّب عليها) تملا مساحة القسم، بمقاس طولي وعرضي.
// الضغط على الصورة يفتح جولة المشي (مجلد walk) فوق الموقع. ملفاتها ما تنزل إلا وقت الفتح.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { damp, clamp, easeOut, crispLayer } from './lib.js';

const H = 5, PX = 900; // ارتفاع الصورة في المشهد، وارتفاعها كعنصر HTML
const PIC = { a: { src: 'assets/img/tour-hero-a.webp', r: 1086 / 1448, y: 0.4, door: 30 }, b: { src: 'assets/img/tour-hero-b.webp', r: 1536 / 1024, y: 0.5, door: 33 } }; // طولي وعرضي: النسبة، ومكان القص من فوق، ومكان الباب من اليسار
const V = window.ERTH_V || '1', UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5.5M5.5 12 12 5.5l6.5 6.5"/></svg>';

let walk = null, busy = false;
const css = () => document.getElementById('walk-css') ? Promise.resolve() : new Promise((ok, no) => { const l = document.createElement('link'); l.id = 'walk-css'; l.rel = 'stylesheet'; l.href = 'walk/walk.css?v=' + V; l.onload = ok; l.onerror = () => { l.remove(); no(new Error('walk.css')); }; document.head.append(l); });

export default function createTour(ctx) {
  const { ui } = ctx, crisp = crispLayer(ctx, 'tour');
  const group = new THREE.Group(), door = new THREE.Group(), pickables = [], it = { door: true }; group.add(door);
  // الصورة: سطح بزوايا مدوّرة، وفوقه نفس الصورة كعنصر HTML واضح
  const mat = new THREE.MeshStandardMaterial({ color: 0x1a1d4c, roughness: 1, metalness: 0, envMapIntensity: 0 }), rim = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, envMapIntensity: 0.8 });
  const face = new THREE.Mesh(new THREE.BufferGeometry(), mat), back = new THREE.Mesh(new THREE.BufferGeometry(), rim); back.position.z = -0.09; for (const m of [face, back]) { m.userData.pick = it; pickables.push(m); door.add(m); }
  door.position.y = H / 2;
  const pic = ui.el('div', 'tdoor', `<img alt="مدخل مركز إرث واستقباله" draggable="false" decoding="async"><b>${UP}<span>ادخل</span></b>`), img = pic.querySelector('img'), o = crisp.add(pic, PX, PX);
  const tex = {}; let W = 0, key = '', wanted = false;
  function plate(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
  // نفس الصورة على المجسم، عشان تبان وهو يتكوّن في الانتقال
  function paint() {
    if (!wanted || !key) return; const p = PIC[key]; if (!img.src.endsWith(p.src)) img.src = p.src;
    const put = (x) => { if (PIC[key] !== p) return; const a = W / H, c = a > p.r ? [1, p.r / a] : [a / p.r, 1]; x.repeat.set(c[0] / W, c[1] / H); x.offset.set(0.5, 1 - p.y * (1 - c[1]) - c[1] / 2); mat.color.set(0); mat.emissive.set(0xffffff); mat.emissiveMap = x; mat.needsUpdate = true; };
    if (tex[key]) put(tex[key]); else new THREE.TextureLoader().load(p.src, (x) => { x.colorSpace = THREE.SRGBColorSpace; tex[p === PIC.a ? 'a' : 'b'] = x; put(x); });
  }
  // مقاس الصورة ياخذ شكل المساحة المتاحة: طولية في الجوال الطويل، وعرضية في الشاشات القصيرة
  function fit() {
    const sp = ctx.stagePx, w = sp.r - sp.l, h = sp.b - sp.t; if (w < 40 || h < 40) return false; let a = clamp(w / h, 0.62, 1.7); if (a > 1.2 && a < 1.4) a = a < 1.3 ? 1.2 : 1.4;
    const nw = H * a; if (Math.abs(nw - W) < 0.04) return false; W = nw; key = a < 1.3 ? 'a' : 'b'; const r = 0.2;
    face.geometry.dispose(); face.geometry = new THREE.ShapeGeometry(plate(W, H, r), 8); back.geometry.dispose(); back.geometry = new THREE.ExtrudeGeometry(plate(W + 0.1, H + 0.1, r + 0.05), { depth: 0.06, bevelEnabled: false, curveSegments: 8 });
    o.resize(Math.round(PX * a), PX); pic.style.borderRadius = Math.round(r / H * PX) + 'px'; pic.style.setProperty('--py', PIC[key].y * 100 + '%'); pic.style.setProperty('--door', PIC[key].door + '%'); paint(); return true;
  }

  let hover = false, k = 0, inT = 9, px = 0, fs = 0, bow = 0;
  function layout() {
    if (!W && !fit()) W = 0;
    const m = ctx.mobile(), w = W || H * 0.8; st.view = { look: [0, H / 2, 0], dir: [m ? 0 : 0.1, 0.01, 1], fitW: w * (m ? 1.03 : 1.1), fitH: H * (m ? 1.03 : 1.12) };
  }
  async function open(btn) {
    if (busy || walk) return; busy = true; const say = btn && btn.isConnected ? btn : null, old = say && say.textContent; if (say) say.textContent = 'جارٍ الفتح...';
    try {
      const [mod] = await Promise.all([import(new URL('walk/main.js?v=' + V, document.baseURI).href), css()]);
      const r = ui.el('div'); r.id = 'walk'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', 'استكشف مركز إرث'); document.body.append(r);
      ui.hideTip(); ctx.sleep(true); setTimeout(() => { if (walk) document.body.classList.add('tour-on'); }, 450);
      // زر الرجوع في الجوال يقفل الجولة بدل ما يطلع من الموقع
      history.pushState({ walk: 1 }, '', location.href); let popped = false; const pop = () => { popped = true; walk && walk.exit(); }; addEventListener('popstate', pop);
      walk = mod.openWalk(r, 'walk/', { leave() { document.body.classList.remove('tour-on'); }, closed(book, again) { removeEventListener('popstate', pop); if (!popped) history.back(); r.remove(); walk = null; ctx.sleep(false); if (again) return open(); if (book) ui.openBooking(); } });
      window.__walk = walk;
      if (say) say.textContent = old;
    } catch (err) { console.warn('walk', err); if (say) { say.textContent = 'تعذّر الفتح، حاول مرة أخرى'; setTimeout(() => { say.textContent = old; }, 4000); } }
    busy = false;
  }
  const st = {
    id: 'tour', group, pickables, view: null, resize: layout, restage() { if (fit()) layout(); },
    prepare() {
      wanted = true; fit(); paint();
    },
    enter() { inT = 0; },
    leave() { hover = false; crisp.hide(); },
    update(dt, t) {
      st.restage(); inT += dt; k = damp(k, hover ? 1 : 0, 6, dt); const inside = ctx.pointer.inside && !ctx.coarse;
      px = damp(px, inside ? ctx.pointer.x : Math.sin(t * 0.5) * 0.35, 3, dt); bow = damp(bow, 0, 4, dt);
      const a = easeOut(clamp((inT - 0.1) / 0.8, 0, 1)); door.rotation.y = px * (ctx.mobile() ? 0.035 : 0.09) + (1 - a) * 0.4 + bow; door.scale.setScalar(1 + k * 0.012);
      // الصورة تقرب بهدوء كأنك تمشي للباب، وتبقى حوافها والشعار كاملة
      const z = 1 + 0.018 * (0.5 - 0.5 * Math.cos(t * 0.45)) + k * 0.012; pic.style.setProperty('--z', z.toFixed(4)); pic.style.setProperty('--x', (px * -0.5).toFixed(2) + '%');
      crisp.show(); if (W) { const f = Math.round(Math.max(31, 15.5 * o.w / (crisp.place(o, face, W / 2, H / 2, 0.01, 1) || o.w))); if (Math.abs(f - fs) > 1) { fs = f; pic.style.setProperty('--fs', f + 'px'); } }
    },
    hover(d) { hover = !!d; },
    click() { open(); },
    drag(dx) { bow = clamp(bow + dx * 0.004, -0.6, 0.6); },
    titleExtra(acts) { const b = ui.button('ابدأ الجولة', 'primary', () => open(b)); acts.append(b); },
  };
  layout();
  return st;
}
