// الانتقال الجديد بين الأقسام: مجسمات القسم تتفكك وتتركب بحافة فيروزية مضيئة، مثل موجة تمر عليها.
// الخامات كلها تاخذ نفس الإعدادات (قسم واحد بس ظاهر في كل لحظة)، فتعديل قيمة وحدة يحرك الكل.
import * as THREE from 'three';

export const U = {
  uCut: { value: new THREE.Vector2(-9, 9) }, // الجزء الظاهر من المجسم: بين الحدين. (-9، 9) = ظاهر كامل
  uDO: { value: new THREE.Vector3() }, // نقطة بداية الموجة
  uDA: { value: new THREE.Vector3(0, 1, 0) }, // اتجاهها مقسوم على طول القسم (عشان القيمة تمشي من 0 إلى 1)
  uDR: { value: 0 }, // 0 موجة مستقيمة، 1 دائرية من القلب
  uDC: { value: new THREE.Color(0x40b6b2) }, // لون الحافة
};
export const OFF = () => U.uCut.value.set(-9, 9);

const VH = 'varying vec3 vDisW;';
const VB = `{ vec4 dW = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  dW = instanceMatrix * dW;
#endif
  dW = modelMatrix * dW; vDisW = dW.xyz; }`;
const FH = `varying vec3 vDisW; uniform vec2 uCut; uniform vec3 uDO; uniform vec3 uDA; uniform float uDR; uniform vec3 uDC;
float disH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float disN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(disH(i), disH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(disH(i + vec3(0.0, 1.0, 0.0)), disH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(disH(i + vec3(0.0, 0.0, 1.0)), disH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(disH(i + vec3(0.0, 1.0, 1.0)), disH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }`;
const FC = `float disG = 0.0;
  if (uCut.x > -5.0 || uCut.y < 5.0) {
    vec3 dp = vDisW - uDO; float dv = mix(dot(dp, uDA), length(dp) * length(uDA), uDR);
    float dn = disN(vDisW * 2.6) * 0.65 + disN(vDisW * 7.0) * 0.35; dv = dv * 0.7 + dn * 0.3;
    if (dv < uCut.x || dv > uCut.y) discard;
    float de = min(dv - uCut.x, uCut.y - dv); disG = 1.0 - smoothstep(0.0, 0.085, de); disG *= disG * (3.0 - 2.0 * disG);
  }`;
const FE = 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uDC * 3.2 + vec3(0.6) * disG * disG, disG); gl_FragColor.a = max(gl_FragColor.a, disG);';

const done = new WeakSet();
function patch(m) {
  if (!m || done.has(m) || m.isShaderMaterial || m.isRawShaderMaterial || (m.userData && m.userData.noMorph)) return;
  done.add(m);
  const prev = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
  const prevKey = own ? null : prev ? prev.toString() : '';
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    if (!sh.vertexShader.includes('#include <project_vertex>') || !sh.fragmentShader.includes('#include <clipping_planes_fragment>')) return;
    Object.assign(sh.uniforms, U);
    sh.vertexShader = VH + '\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VB);
    let f = FH + '\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FC);
    if (f.includes('#include <dithering_fragment>')) f = f.replace('#include <dithering_fragment>', FE + '\n#include <dithering_fragment>');
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = function () { return (own ? own.call(this) : prevKey) + '|morph1'; };
  m.needsUpdate = true;
}
// كل خامات المجموعة (مرة وحدة لكل خامة)
export function morphify(root) {
  root.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine)) return;
    if (o.userData && o.userData.noMorph) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(patch);
  });
}

// حدود القسم (بدون حركة الانتقال)، تنحسب مرة وحدة لكل قسم
const _b = new THREE.Box3();
export function bounds(st) {
  if (st._mb) return st._mb;
  _b.makeEmpty(); st.group.updateMatrixWorld(true);
  st.group.traverse((o) => { if ((o.isMesh || o.isPoints) && o.geometry && !(o.userData && o.userData.noMorph)) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (isFinite(bb.min.x) && bb.getSize(new THREE.Vector3()).length() < 60) _b.union(bb); } });
  if (_b.isEmpty()) _b.set(new THREE.Vector3(st.home - 3, 0, -3), new THREE.Vector3(st.home + 3, 6, 3));
  const s = _b.getSize(new THREE.Vector3()).max(new THREE.Vector3(0.5, 0.5, 0.5)), c = _b.getCenter(new THREE.Vector3());
  st._mb = { min: _b.min.clone(), max: _b.max.clone(), s, c };
  return st._mb;
}

// شكل الموجة لكل نوع انتقال: 0 من تحت لفوق، 1 من جنب لجنب، 2 من القلب للخارج
export function aim(st, kind, dir) {
  const b = bounds(st), o = U.uDO.value, a = U.uDA.value;
  if (kind === 1) { o.set(dir > 0 ? b.max.x : b.min.x, b.c.y, b.c.z); a.set(-dir / b.s.x, 0, 0); U.uDR.value = 0; }
  else if (kind === 2) { o.copy(b.c); a.set(1 / (0.62 * Math.max(b.s.x, b.s.y)), 0, 0); U.uDR.value = 1; }
  else { o.set(b.c.x, b.min.y, b.c.z); a.set(0, 1 / b.s.y, 0); U.uDR.value = 0; }
}

// شرار المجسمات: لما الموجة تعدّي على المجسم يتطاير منه شرار فيروزي وبنفسجي، والقسم الجاي يتجمع من شرار يطير لمكانه
const N = 1800, _m4 = new THREE.Matrix4(), _p = new THREE.Vector3(), _a = new THREE.Vector3(), _bb = new THREE.Vector3(), _cc = new THREE.Vector3();
function sample(st) { // نقاط على أسطح مجسمات القسم (مكانها وهو واقف)
  if (st._ms) return st._ms;
  const list = []; let total = 0;
  st.group.updateMatrixWorld(true);
  st.group.traverse((o) => {
    if (!(o.isMesh) || o.isInstancedMesh || !o.visible || !o.geometry || !o.geometry.attributes.position || (o.userData && o.userData.noMorph)) return;
    let vis = true; for (let q = o.parent; q && q !== st.group; q = q.parent) if (!q.visible) { vis = false; break; } if (!vis) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.opacity < 0.2) return;
    const g = o.geometry, tri = g.index ? g.index.count / 3 : g.attributes.position.count / 3; if (tri < 1) return;
    const w = Math.sqrt(tri); list.push({ o, g, tri, w }); total += w;
  });
  const out = new Float32Array(N * 3); if (!list.length) { st._ms = out; return out; }
  let k = 0;
  for (const it of list) {
    const n = it === list[list.length - 1] ? N - k : Math.min(N - k, Math.round((it.w / total) * N)); if (n <= 0) continue;
    const pos = it.g.attributes.position, idx = it.g.index; _m4.copy(it.o.matrixWorld);
    for (let j = 0; j < n; j++) {
      const t = Math.floor(Math.random() * it.tri), i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      _p.fromBufferAttribute(pos, i0); _a.fromBufferAttribute(pos, i1).sub(_p).multiplyScalar(u); _bb.fromBufferAttribute(pos, i2).sub(_p).multiplyScalar(v);
      _p.add(_a).add(_bb).applyMatrix4(_m4); out[k * 3] = _p.x; out[k * 3 + 1] = _p.y; out[k * 3 + 2] = _p.z; k++;
    }
  }
  st._ms = out; return out;
}
const PV = `attribute float aV; attribute vec3 aR; uniform float uC; uniform float uMode; uniform float uSp; uniform float uSize; uniform float uTime; varying float vA; varying float vK;
  void main() {
    float life = uMode < 0.5 ? (uC - aV) / 0.32 : (aV - uC) / 0.32; // 0 لحظة ما تعدّي الموجة، 1 آخر عمر الشرارة
    vA = 0.0; vK = aR.z; vec3 p = position;
    if (life > 0.0 && life < 1.0) {
      float e = uMode < 0.5 ? life : life * life; vec3 d = normalize(aR * 2.0 - 1.0 + vec3(0.0, 0.9, 0.0));
      p += d * uSp * e * (0.6 + aR.x) + vec3(sin(uTime * 3.0 + aR.y * 9.0), 0.0, cos(uTime * 3.0 + aR.x * 9.0)) * uSp * 0.08 * e;
      vA = (1.0 - life) * smoothstep(0.0, 0.08, life);
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
    gl_PointSize = vA > 0.0 ? uSize * (0.5 + aR.y) / -mv.z : 0.0;
  }`;
const PF = `varying float vA; varying float vK; uniform vec3 uC1; uniform vec3 uC2;
  void main() { vec2 q = gl_PointCoord - 0.5; float r = length(q); if (r > 0.5 || vA <= 0.0) discard;
    float a = smoothstep(0.5, 0.1, r) * vA; vec3 c = mix(uC1, uC2, step(0.72, vK)); c = mix(c, vec3(1.0), smoothstep(0.25, 0.0, r) * 0.6);
    gl_FragColor = vec4(c * 1.15, a); }`;
export function createSparks(scene) {
  const mk = () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aV', new THREE.BufferAttribute(new Float32Array(N), 1));
    const r = new Float32Array(N * 3); for (let i = 0; i < r.length; i++) r[i] = Math.random(); g.setAttribute('aR', new THREE.BufferAttribute(r, 3));
    const mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, fog: false,
      uniforms: { uC: { value: -9 }, uMode: { value: 0 }, uSp: { value: 1 }, uSize: { value: 60 }, uTime: { value: 0 }, uC1: { value: new THREE.Color(0x2fb5b0) }, uC2: { value: new THREE.Color(0x5560c4) } } });
    const p = new THREE.Points(g, mat); p.frustumCulled = false; p.visible = false; p.renderOrder = 5; p.matrixAutoUpdate = false; p.userData.noMorph = true; scene.add(p); return p;
  };
  const sys = [mk(), mk()];
  const load = (p, st) => { // نعبّي النقاط وقيمة الموجة لكل نقطة (نفس معادلة التفكك بدون التشويش)
    const src = sample(st), pos = p.geometry.attributes.position, av = p.geometry.attributes.aV, o = U.uDO.value, a = U.uDA.value, rad = U.uDR.value > 0.5, la = a.length();
    pos.array.set(src); for (let i = 0; i < N; i++) { _cc.set(src[i * 3] - o.x, src[i * 3 + 1] - o.y, src[i * 3 + 2] - o.z); const v = rad ? _cc.length() * la : _cc.dot(a); av.array[i] = v * 0.7 + 0.15 + (Math.random() - 0.5) * 0.12; }
    pos.needsUpdate = true; av.needsUpdate = true; const b = bounds(st); p.material.uniforms.uSp.value = Math.max(b.s.x, b.s.y) * 0.28;
  };
  return {
    out(st) { const p = sys[0]; load(p, st); p.userData.st = st; p.material.uniforms.uMode.value = 0; p.material.uniforms.uC.value = -9; p.matrix.identity(); p.matrixWorld.identity(); p.visible = true; },
    in(st) { const p = sys[1]; load(p, st); p.userData.st = st; p.material.uniforms.uMode.value = 1; p.material.uniforms.uC.value = 9; p.matrix.identity(); p.matrixWorld.identity(); p.visible = true; },
    // c: مكان الموجة. follow: نخلي الشرار يمشي مع حركة القسم وهو يطلع
    set(which, c, t, follow) { const p = sys[which]; if (!p.visible) return; const u = p.material.uniforms; u.uC.value = c; u.uTime.value = t; if (follow) { follow.group.updateMatrixWorld(); p.matrix.copy(follow.group.matrixWorld).multiply(_m4.makeTranslation(-follow.home, 0, 0)); p.matrixWorld.copy(p.matrix); } },
    size(px) { sys.forEach((p) => { p.material.uniforms.uSize.value = px; }); },
    hide(which) { if (which == null) sys.forEach((p) => { p.visible = false; }); else sys[which].visible = false; },
  };
}
