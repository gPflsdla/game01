import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ScenePass } from './light.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { merchant } from './merchants.js';
import { market, envScene } from './market.js';
import { setup } from './play.js';
import { front } from './front.js';
import { effects } from './fx.js';
import { furLayers, furTime } from './fur.js';
import { time, halo } from './props.js';

const $ = (i) => document.getElementById(i), box = $('stage'), say = (t) => { $('load').firstElementChild.textContent = t; return new Promise((r) => setTimeout(r, 30)); };
const still = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)').matches;
const NAMES = { fox: ['여우 상인', '등불에 도깨비불을 가둬 판다'], rabbit: ['토끼 상인', '보따리 속은 아무도 못 봤다'], cat: ['고양이 상인', '저승길 노잣돈을 센다'], owl: ['부엉이 상인', '모두의 거짓말을 적는다'] };

async function start() {
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, 1.5); R.setPixelRatio(ratio); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.12; box.append(R.domElement);
  R.domElement.setAttribute('role', 'img'); R.domElement.setAttribute('aria-label', '등불 켜진 야시장 테이블에 둘러앉은 가면 쓴 네 상인의 3D 장면');
  const S = new THREE.Scene(); S.background = new THREE.Color('#0d0920'); S.fog = new THREE.FogExp2('#140d2c', .055);
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(envScene(), .03).texture; S.environmentIntensity = .42;
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 80), ctl = new OrbitControls(cam, R.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: .07, enablePan: false, minPolarAngle: .5, maxPolarAngle: 1.62, rotateSpeed: .7 });

  const hemi = new THREE.HemisphereLight('#7a6cff', '#4a2a3a', .9); S.add(hemi);
  const key = new THREE.SpotLight('#fff0de', 104, 18, .62, .7, 1.8); key.position.set(-2.6, 5.4, 6.4); key.target.position.set(0, 1, -.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 2; key.shadow.camera.far = 14; key.shadow.bias = -.0006; key.shadow.normalBias = .025; key.shadow.radius = 5; S.add(key, key.target);
  const rim = new THREE.DirectionalLight('#6f7dff', 1.6); rim.position.set(4, 5, -6); S.add(rim); const rim2 = new THREE.DirectionalLight('#39d6c4', .6); rim2.position.set(-6, 3, -4); S.add(rim2);

  await say('야시장에 등불을 거는 중'); const mk = market(S, touch), statics = [], air = [], clear = (o) => [].concat(o.material).some((m) => m.transparent), sort = (o, still) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { if (clear(o)) air.push(o); else if (still) statics.push(o); } for (const c of o.children) sort(c, still && !mk.moving.includes(c)); }; sort(S, true); const before = new Set(S.children), fx = effects(S, touch); for (const o of S.children) if (!before.has(o)) sort(o, false);
  const seat = { fox: [-2.62, .3, .36], rabbit: [-.88, -.32, .1], cat: [.9, -.32, -.1], owl: [2.66, .3, -.36] }, who = {};
  for (const k in seat) { await say({ fox: '여우의 실크 옷을 짜는 중', rabbit: '토끼 가면에 털을 심는 중', cat: '고양이 꼬리에 불을 붙이는 중', owl: '부엉이 깃털을 꽂는 중' }[k]); const m = merchant(k); m.position.set(seat[k][0], 0, seat[k][1]); m.rotation.y = -seat[k][2] * 0 + (k === 'fox' ? .3 : k === 'rabbit' ? .1 : k === 'cat' ? -.1 : -.3); S.add(m); who[k] = { m, s: 0, on: false }; }
  await say('불을 켜는 중');

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), comp = new EffectComposer(R, rt), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .7, 1); for (const k in who) who[k].m.traverse((o) => { if (o.material && [].concat(o.material).some((m) => m.transparent && m.blending === THREE.AdditiveBlending)) air.push(o); }); const scene = new ScenePass(S, cam, statics, air); comp.addPass(scene); comp.addPass(bloom); comp.addPass(new OutputPass());

  let pick = 'all', view = 'body', fly = null, dark = 0; let game = false, meK = null; const goal = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  const aimAt = (jump) => {
    const asp = cam.aspect, hf = Math.tan(15 * Math.PI / 180);
    const h = box.clientHeight, top = game ? $('hud').offsetHeight : 0, bot = game ? h * .27 : 0;
    if (game) cam.setViewOffset(box.clientWidth, h, 0, (bot - top) / 2, box.clientWidth, h); else cam.clearViewOffset();
    if (pick === 'all') { const d = game ? Math.max(1.42 / hf * h / Math.max(140, h - top - bot), 2.95 / (hf * asp)) : Math.max(3.05 / hf * .62, 4.15 / (hf * asp)); goal.t.set(0, game ? 1.5 : 1.62, 0); goal.p.set(0, 1.62 + d * .1, d); mk.placeMoon(goal.p, d > 17.8); ctl.minDistance = 4; ctl.maxDistance = 26; }
    else {
      const m = who[pick].m, a = m.rotation.y, f = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), side = new THREE.Vector3(f.z, 0, -f.x), n = { body: [1.42, 1.78, .5, .22], face: [1.86, 1.02, .24, .02], silk: [.8, .66, .3, .16] }[view], d = Math.max(n[1] / hf * .86, n[1] * .8 / (hf * asp));
      goal.t.copy(m.position); goal.t.y = n[0]; if (view === 'silk') goal.t.addScaledVector(side, .3).addScaledVector(f, .3); goal.p.copy(goal.t).addScaledVector(f, d).addScaledVector(side, d * n[2] * (pick === 'fox' || pick === 'rabbit' ? -1 : 1)); goal.p.y += d * n[3]; ctl.minDistance = .9; ctl.maxDistance = 12;
    }
    if (jump || still.matches) { cam.position.copy(goal.p); ctl.target.copy(goal.t); fly = null; ctl.update(); } else fly = { a: cam.position.clone(), b: ctl.target.clone(), k: 0 };
  };
  const paint = () => {
    document.querySelectorAll('#view button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === view)); $('view').hidden = pick === 'all';
    $('name').textContent = pick === 'all' ? '가면 야시장' : NAMES[pick][0]; $('line').textContent = pick === 'all' ? '상인을 눌러 가까이 보고, 끌어서 돌려보세요' : NAMES[pick][1];
  };
  const choose = (k) => { pick = k; if (k === 'all') view = 'body'; paint(); aimAt(); };
  $('view').onclick = (e) => { const b = e.target.closest('button'); if (b?.dataset.k === 'back') return choose('all'); if (b) { view = b.dataset.k; paint(); aimAt(); } };
  let down = null; const ray = new THREE.Raycaster(), hit = Object.keys(who).map((k) => { const h = new THREE.Mesh(new THREE.SphereGeometry(.85, 10, 8)); h.position.copy(who[k].m.position).y = 1.4; h.scale.y = 1.6; h.updateMatrixWorld(); h.userData.k = k; return h; });
  R.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; fly = null; }); R.domElement.addEventListener('pointerup', (e) => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = R.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = ray.intersectObjects(hit)[0]; if (game) { if (h) document.querySelector(`#seat-${Object.keys(who).indexOf(h.object.userData.k)}`)?.click(); return; } if (h && h.object.userData.k !== pick) choose(h.object.userData.k); }); R.domElement.addEventListener('wheel', () => { fly = null; }, { passive: true });

  const size = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; cam.aspect = w / h; cam.updateProjectionMatrix(); R.setPixelRatio(ratio); R.setSize(w, h); comp.setPixelRatio(ratio); comp.setSize(w, h); mk.sparks.uniforms.h.value = fx.size.value = h * ratio; };
  size(); let first = true; new ResizeObserver(() => { const a = cam.aspect; size(); if (first || Math.abs(a - cam.aspect) > .02) { aimAt(true); first = false; } }).observe(box); aimAt(true); paint();

  // ---------- 게임과 이어지는 부분 ----------
  const puffs = [], F = front($('front'), still);
  const v3 = new THREE.Vector3(), handOf = (k) => who[k].m.position.clone().add(v3.set(0, .85, .75));
  const api = {
    F, follow: null,
    // 게임에선 내 상인이 자리를 비우고, 나는 맞은편에서 셋을 마주 본다
    mode(on, k) { const turn = { fox: .3, rabbit: .1, cat: -.1, owl: -.3 }; game = on; meK = on ? k : null; $('front').hidden = !on; let i = 0; for (const q in who) { const p = who[q].m.position; if (on && q !== k) { p.set([-1.85, 0, 1.85][i], 0, [.12, -.42, .12][i]); who[q].m.rotation.y = [.22, 0, -.22][i++]; } else { p.set(seat[q][0], 0, seat[q][1]); who[q].m.rotation.y = turn[q]; } } hit.forEach((h) => { h.position.copy(who[h.userData.k].m.position).y = 1.4; h.updateMatrixWorld(); }); if (on) { F.clear(); F.hands(k); F.size(); } choose('all'); aimAt(true); },
    at(x, y) { ray.setFromCamera(new THREE.Vector2(x / box.clientWidth * 2 - 1, 1 - y / box.clientHeight * 2), cam); const h = ray.intersectObjects(hit.filter((o) => o.userData.k !== meK))[0]; return h ? h.object.userData.k : null; },
    project(k, y = 2.75) { v3.copy(who[k].m.position); v3.y = y; v3.z += .4; v3.project(cam); return { x: (v3.x + 1) / 2 * box.clientWidth, y: (1 - v3.y) / 2 * box.clientHeight }; },
    suspect(k, on) { who[k].on = on; }, crown(k) { for (let i = 0; i < 3; i++) api.burst(k); },
    burst(a, b) { if (still.matches) return; for (const [k, c] of [[a, '#ffce6a'], [b, '#b07bff']]) if (k) for (let i = 0; i < 14; i++) { const s = halo(c, .16, 1); s.position.copy(handOf(k)); s.material.depthTest = false; s.userData = { v: new THREE.Vector3((Math.random() - .5) * 2.4, 1 + Math.random() * 2.2, Math.random() * .9), l: 1 }; S.add(s); puffs.push(s); } },
  };
  const play = setup(api); $('play').onclick = () => play.begin(pick);
  const cardStep = (dt, t) => { if (api.follow) api.follow(); 
    for (let i = puffs.length - 1; i >= 0; i--) { const s = puffs[i], u = s.userData; u.l -= dt * .9; u.v.y -= dt * 2.4; s.position.addScaledVector(u.v, dt); s.material.opacity = Math.max(0, u.l); if (u.l <= 0) { S.remove(s); s.material.dispose(); puffs.splice(i, 1); } } };

  R.shadowMap.autoUpdate = false; const clock = new THREE.Clock(); let tick = 0, slow = 0, frames = 0, level = 0, calm = 0; const seen = new Float32Array(34);
  // 카메라와 등불 밝기가 몇 장째 그대로인지 센다. 그대로일 때만 그려 둔 가게를 다시 쓴다
  const watch = () => { cam.updateMatrixWorld(); const a = cam.matrixWorld.elements, b = cam.projectionMatrix.elements; let same = Math.abs(seen[32] - dark) < 1e-4, v = 0, n = 1; for (let i = 0; i < 16; i++) { if (Math.abs(seen[i] - a[i]) > 3e-4 || Math.abs(seen[16 + i] - b[i]) > 1e-5) same = false; seen[i] = a[i]; seen[16 + i] = b[i]; } for (const k in who) { v += who[k].m.visible ? n : 0; n *= 2; } if (seen[33] !== v) same = false; seen[33] = v; seen[32] = dark; calm = same ? calm + 1 : 0; };
  const step = (dt) => {
    const quiet = still.matches; if (!quiet) time.value += dt; furTime.value = time.value; const t = time.value; let want = 0, sus = null;
    for (const k in who) { const w = who[k]; if (w.on) { want = 1; sus = sus === null ? k : 'many'; } w.s = quiet ? +w.on : THREE.MathUtils.clamp(w.s + (w.on ? 1 : -1) * dt * (w.on ? .85 : 1.6), 0, 1); }
    dark = quiet ? want : THREE.MathUtils.clamp(dark + (want ? 1 : -1) * dt * 1.5, 0, 1);
    for (const k in who) { const w = who[k]; let aim = 0; if (sus && sus !== 'many' && sus !== k) { const p = who[sus].m.position, q = w.m.position; aim = THREE.MathUtils.clamp(Math.atan2(p.x - q.x, p.z + 1.6 - q.z) - w.m.rotation.y, -.85, .85); } w.m.userData.update(t, w.s, dt, dark, aim, quiet); }
    mk.update(t, dark, quiet); fx.update(t, dt, dark, want, quiet); key.intensity = 104 * (1 - dark * .8); key.color.set('#fff0de').lerp(new THREE.Color('#8fb4ff'), dark); S.environmentIntensity = .5 - dark * .22; rim2.intensity = .6 + dark * 1.6; rim.intensity = 1.6 + dark * .5; hemi.intensity = .9 + dark * .5; bloom.strength = .38 + dark * .24;
    cardStep(dt, t);
    if (fly) { fly.k = Math.min(1, fly.k + dt / 1.25); const e = 1 - Math.pow(1 - fly.k, 3); cam.position.lerpVectors(fly.a, goal.p, e); ctl.target.lerpVectors(fly.b, goal.t, e); if (fly.k === 1) fly = null; } ctl.update(); S.fog.density = .055 * THREE.MathUtils.clamp(8.5 / cam.position.distanceTo(ctl.target), .28, 1); if (calm < 3) R.shadowMap.needsUpdate = tick++ % 3 === 0; if (pick === 'all') for (const k in who) who[k].m.visible = k !== meK; else { // 고른 상인 앞을 가로막는 상인은 숨긴다
      const c = cam.position, q = who[pick].m.position, dx = q.x - c.x, dz = q.z - c.z, L = Math.hypot(dx, dz) || 1;
      for (const k in who) { const p = who[k].m.position, x = p.x - c.x, z = p.z - c.z, along = (x * dx + z * dz) / L, off = Math.abs(x * dz - z * dx) / L; who[k].m.visible = k === pick || along > L || off > 1.2; } }
    const sh = quiet ? 0 : fx.shake, ox = Math.sin(t * 71) * sh, oy = Math.cos(t * 83) * sh; cam.position.x += ox; cam.position.y += oy; watch(); scene.cache = calm >= 3; comp.render(dt); if (game) F.step(dt); cam.position.x -= ox; cam.position.y -= oy;
  };
  // 휴대폰에서만, 그래도 느리면 해상도와 털 겹 수를 낮춘다. 컴퓨터에서는 화질을 낮추지 않는다
  const tune = (dt) => { if (!touch || document.hidden || ++frames < 20) return; slow = slow * .95 + dt * .05; if (slow > 1 / 26 && level < 4 && frames > 80) { level++; frames = 0; slow = 0; if (level % 2) { ratio = Math.max(.75, ratio * .8); size(); } else furLayers(level === 2 ? .7 : .5); } };
  window.__g = { step, play, api, who, choose, S, cam, scene, comp, ctl, setView: (v) => { view = v; paint(); aimAt(true); }, jump: () => aimAt(true), R };
  step(.016); $('load').remove(); $('ui').hidden = false; document.body.dataset.ready = 1;
  if (!location.search.includes('test')) R.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), .1); tune(dt); step(Math.min(dt, .08)); });
}
start().catch((e) => { console.error(e); $('load').innerHTML = ''; const p = document.createElement('p'); p.textContent = '이 브라우저에서 3D 장면을 열지 못했어요. 최신 크롬이나 사파리에서 다시 열어주세요.'; $('load').append(p); });
