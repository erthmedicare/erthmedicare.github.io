// جولة داخل المركز: باب بإطار أبيض، ومن خلاله ممر إرث الحقيقي وشعاره المضيء، وقدامه خطوات من نقاط الشعار تنوّر بالترتيب.
// الضغط على الباب يفتح جولة المشي (مجلد walk) فوق الموقع. ملفاتها ما تنزل إلا وقت الفتح.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, damp, clamp, easeOut, podium, crispLayer } from './lib.js';

const W = 2.9, H = 4.35, T = 0.24, D = 0.5; // فتحة الباب، وسماكة إطاره وعمقه
const V = window.ERTH_V || '1', UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5.5M5.5 12 12 5.5l6.5 6.5"/></svg>';

let walk = null, busy = false;
const css = () => document.getElementById('walk-css') ? Promise.resolve() : new Promise((ok, no) => { const l = document.createElement('link'); l.id = 'walk-css'; l.rel = 'stylesheet'; l.href = 'walk/walk.css?v=' + V; l.onload = ok; l.onerror = () => { l.remove(); no(new Error('walk.css')); }; document.head.append(l); });

export default function createTour(ctx) {
  const { ui } = ctx, crisp = crispLayer(ctx, 'tour');
  const group = new THREE.Group(), door = new THREE.Group(), pickables = [], it = { door: true }; group.add(door);
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0, envMapIntensity: 0.7 }), teal = new THREE.MeshStandardMaterial({ color: C.teal, roughness: 0.4, metalness: 0, emissive: C.teal, emissiveIntensity: 0.35 });
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.18), m); o.position.set(x, y, z); o.userData.pick = it; pickables.push(o); door.add(o); return o; };
  box(T, H + T, D, -(W + T) / 2, (H + T) / 2, 0, white); box(T, H + T, D, (W + T) / 2, (H + T) / 2, 0, white); box(W + T * 2, T, D, 0, H + T / 2, 0, white);
  // خط فيروزي على حافة الفتحة من الداخل
  const e = 0.05; box(e, H, 0.06, -W / 2 + e / 2, H / 2, D / 2, teal); box(e, H, 0.06, W / 2 - e / 2, H / 2, D / 2, teal); box(W, e, 0.06, 0, H - e / 2, D / 2, teal);
  // الصورة: سطح داخل الباب، وفوقه نفس الصورة كعنصر HTML واضح
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ color: 0x1a1d4c, roughness: 1, metalness: 0, envMapIntensity: 0 })); face.position.set(0, H / 2, D / 2 - 0.1); face.userData.pick = it; pickables.push(face); door.add(face);
  const pic = ui.el('div', 'tdoor', `<img alt="" draggable="false" decoding="async"><b>${UP}<span>ادخل</span></b>`), img = pic.querySelector('img'), pw = 440, ph = Math.round(pw * H / W), o = crisp.add(pic, pw, ph);
  const pod = podium(2.25); group.add(pod); door.position.z = -0.75;
  // خطوات قدام الباب
  const steps = [0, 1, 2].map((i) => { const m = new THREE.MeshStandardMaterial({ color: i % 2 ? C.purple : C.teal, roughness: 0.4, metalness: 0, emissive: i % 2 ? C.purple : C.teal, emissiveIntensity: 0.1 }), s = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.05, 0.4, 3, 0.02), m); s.rotation.y = Math.PI / 4; s.position.set((i % 2 ? 0.24 : -0.24), 0.03, 1.25 - i * 0.55); group.add(s); return { s, m }; });

  let hover = false, k = 0, inT = 9, px = 0, py = 0, bow = 0;
  function layout() {
    const m = ctx.mobile();
    st.view = m ? { look: [0, 2.2, 0], dir: [0, 0.07, 1], fitW: 4.7, fitH: 5.7 } : { look: [0, 2.1, 0], dir: [0.16, 0.07, 1], fitW: 6.6, fitH: 6.0 };
  }
  async function open(btn) {
    if (busy || walk) return; busy = true; const say = btn && btn.isConnected ? btn : null, old = say && say.textContent; if (say) say.textContent = 'جارٍ الفتح...';
    try {
      const [mod] = await Promise.all([import(new URL('walk/main.js?v=' + V, document.baseURI).href), css()]);
      const r = ui.el('div'); r.id = 'walk'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', 'جولة داخل مركز إرث'); document.body.append(r);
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
    id: 'tour', group, pickables, view: null, resize: layout,
    prepare() {
      if (img.src) return; img.src = 'assets/img/tour-door.webp';
      // نفس الصورة على المجسم، عشان تبان وهو يتكوّن في الانتقال
      new THREE.TextureLoader().load(img.src, (x) => { x.colorSpace = THREE.SRGBColorSpace; x.repeat.set(0.87, 0.87); x.offset.set(0.062, 0.058); const m = face.material; m.color.set(0); m.emissive.set(0xffffff); m.emissiveMap = x; m.needsUpdate = true; });
    },
    enter() { inT = 0; },
    leave() { hover = false; crisp.hide(); },
    update(dt, t) {
      inT += dt; k = damp(k, hover ? 1 : 0, 6, dt); const inside = ctx.pointer.inside && !ctx.coarse;
      px = damp(px, inside ? ctx.pointer.x : Math.sin(t * 0.5) * 0.35, 3, dt); py = damp(py, inside ? ctx.pointer.y : 0, 3, dt); bow = damp(bow, 0, 4, dt);
      const a = easeOut(clamp((inT - 0.1) / 0.8, 0, 1)); door.rotation.y = px * 0.12 + (1 - a) * 0.5 + bow; door.scale.setScalar(1 + k * 0.025);
      steps.forEach(({ m }, i) => { const w = (t * 0.9 - i * 0.28) % 1.6; m.emissiveIntensity = 0.08 + 0.8 * Math.max(0, 1 - Math.abs(((w + 1.6) % 1.6) - 0.3) * 3.2); });
      teal.emissiveIntensity = 0.35 + k * 0.5;
      // المشهد ورا الباب يقرب بهدوء كأنك تمشي له
      const z = 1.02 + 0.07 * (0.5 - 0.5 * Math.cos(t * 0.45)) + k * 0.06; pic.style.setProperty('--z', z.toFixed(4)); pic.style.setProperty('--x', (px * -1.6).toFixed(2) + '%'); pic.style.setProperty('--y', (py * 1.0).toFixed(2) + '%');
      crisp.show(); crisp.place(o, face, W / 2 - e, (H - e) / 2, 0.02, 1);
    },
    hover(d) { hover = !!d; },
    click() { open(); },
    drag(dx) { bow = clamp(bow + dx * 0.004, -0.6, 0.6); },
    titleExtra(acts) { const b = ui.button('ابدأ الجولة', 'primary', () => open(b)); acts.append(b); },
  };
  layout();
  return st;
}
