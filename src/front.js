// 내 자리: 손, 손에 쥔 카드, 탁자 위 카드, 동전. 야시장 장면 위에 겹쳐 그린다. 위치는 화면 px로 다룬다
import * as THREE from 'three';
import * as T from './textures.js';
import { V, tube, surf, polar } from './shapes.js';
import { fur } from './fur.js';
import { envScene } from './market.js';
import { DEF } from './merchants.js';
import { face } from './cards.js';

export function front(box, still) {
  const R = new THREE.WebGLRenderer({ alpha: true, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.1; box.append(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 60); cam.position.z = 12; S.environment = new THREE.PMREMGenerator(R).fromScene(envScene(), .03).texture; S.environmentIntensity = .75;
  const key = new THREE.DirectionalLight('#ffe2bd', 2.6); key.position.set(-3, 5, 7); const rim = new THREE.DirectionalLight('#8a74ff', 3.4); rim.position.set(3, 4, -4); const fill = new THREE.PointLight('#ffd6a8', 26, 14); fill.position.set(0, -1.6, 4.5); S.add(fill); const low = new THREE.PointLight('#ffb066', 9, 9); low.position.set(0, .6, 2.6); S.add(key, rim, low);
  const HV = 2 * Math.tan(14 * Math.PI / 180) * 12, L = { w: 1, h: 1, u: 1 }, cards = new Set(), tws = new Map(), coins = [], hold = []; let idle = 1, sel = -1, hover = null, hands = null, clockT = 0, live = false;
  const quad = new THREE.PlaneGeometry(2 / 3, 1), maps = {}, map = (k) => maps[k] ??= T.tex(k === 'back' ? T.cardBack() : face(k)), aura = T.tex(T.canvas(160, 224, (g) => { g.shadowColor = '#fff'; g.shadowBlur = 26; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(26, 30, 108, 164, 12); g.fill(); g.fill(); }));

  function size() {
    const w = L.w = box.clientWidth || 1, h = L.h = box.clientHeight || 1; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); L.u = HV / h;
    L.bar = 52; L.ch = Math.min(h * .235, w * .385, 200); L.cw = L.ch / 1.5; L.base = h - L.bar - L.ch * .64; L.top = L.base - L.ch * .62; // 손패 윗선
    const pw = Math.min(L.cw * .62, w / 2 - L.cw * 1.62); L.ph = Math.max(48, pw * 1.5); const px = Math.max(31, w / 2 - Math.max(L.cw * 2.5, 210)); L.draw = { x: px, y: L.base - L.ch * .1, h: L.ph }; L.disc = { x: w - px, y: L.draw.y, h: L.ph };
    L.stage = { x: w / 2, y: 0, h: Math.min(h * .21, 170) }; restack(); fan(0);
  }
  // ---------- 카드 ----------
  function card(k, at) {
    const g = new THREE.Group(), m = (t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), a = new THREE.Mesh(quad, m(map(k ?? 'back'))), b = new THREE.Mesh(quad, m(map('back'))); b.rotation.y = Math.PI;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(160 / 162, 224 / 164), new THREE.MeshBasicMaterial({ map: aura, transparent: true, depthWrite: false, toneMapped: false, color: '#ffc46b', opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); gl.position.z = -.01; g.add(gl, a, b); S.add(g);
    const c = { g, a, b, gl, k, glow: 0, bob: 0, ph: Math.random() * 6, s: { x: 0, y: 0, z: 0, h: L.ch, rx: 0, ry: 0, rz: 0, o: 1, ...at }, tap: null }; g.traverse((o) => { o.userData.c = c; }); cards.add(c); put(c); return c;
  }
  const look = (c, k) => { c.k = k; c.a.material.map = map(k); };
  function put(c) { const s = c.s, b = c.bob ? Math.sin(clockT * 1.7 + c.ph) * c.bob : 0; c.g.position.set((s.x - L.w / 2) * L.u, (L.h / 2 - s.y + b) * L.u, s.z); c.g.scale.setScalar(s.h * L.u); c.g.rotation.set(s.rx, s.ry + (c.bob ? Math.sin(clockT * 1.1 + c.ph) * .09 : 0), s.rz); c.a.material.opacity = c.b.material.opacity = s.o; c.gl.material.opacity = c.glow * s.o * .62 * (.75 + Math.sin(clockT * 3) * .2); }
  const EASE = { io: (k) => (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), out: (k) => 1 - (1 - k) ** 3, back: (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 };
  const to = (c, t, ms = 420, ease = 'io', arc = 0) => new Promise((res) => { tws.get(c)?.res(); const from = {}; for (const k in t) from[k] = c.s[k]; tws.set(c, { from, t, ms: still.matches ? 1 : ms, k: 0, e: EASE[ease], arc, res }); });
  const kill = (c) => { if (!c) return; tws.get(c)?.res(); tws.delete(c); cards.delete(c); S.remove(c.g); c.g.traverse((o) => o.material?.dispose()); const i = hold.indexOf(c); if (i >= 0) hold.splice(i, 1); };
  const fade = async (c, t = {}, ms = 320) => { if (!c) return; c.tap = null; await to(c, { ...t, o: 0 }, ms); kill(c); };

  // ---------- 손패 ----------
  const gap = (n) => (n < 4 ? .88 : L.w < 620 ? .66 : .84);
  function slot(i, n) { const o = i - (n - 1) / 2, up = i === sel, hv = live && hover === hold[i] && !up; return { x: L.w / 2 + o * L.cw * gap(n), y: L.base + o * o * L.ch * .045 - (up ? L.ch * .24 : hv ? L.ch * .1 : 0), h: L.ch * (up ? 1.1 : hv ? 1.04 : 1) * (n > 3 && L.w < 620 ? .85 : 1), rz: up ? 0 : -o * .1, ry: 0, rx: -.06, z: up ? .5 : i * .015, o: 1 }; }
  function fan(ms = 300, on = live, pick = sel) { live = on; sel = pick; return Promise.all(hold.map((c, i) => { c.glow = i === sel ? 1 : 0; const t = slot(i, hold.length); if (!ms) { tws.get(c)?.res(); tws.delete(c); Object.assign(c.s, t); return null; } return to(c, t, ms, 'out'); })); }
  // ---------- 더미 ----------
  const stacks = { draw: [], disc: [] }, count = { draw: 0, disc: 0 };
  function restack() { for (const id of ['draw', 'disc']) { const n = Math.min(6, count[id]), P = L[id]; if (!P) continue; while (stacks[id].length < n) stacks[id].push(card(null)); while (stacks[id].length > n) kill(stacks[id].pop()); stacks[id].forEach((c, i) => { Object.assign(c.s, { x: P.x + i * 1.2, y: P.y - i * 2.6, h: P.h, rx: -.35, ry: 0, rz: id === 'disc' ? Math.sin(i * 7) * .12 : 0, z: -.1 + i * .01, o: 1 }); }); } }
  const piles = (d, c) => { count.draw = d; count.disc = c; restack(); };

  // ---------- 비단 소매와 그림자 손 ----------
  const made = {}; // 한 번 만든 손은 다시 쓴다
  function buildHands(kind) {
    if (hands) S.remove(hands.l, hands.r); if (made[kind]) { hands = made[kind]; S.add(hands.l, hands.r); return; } const d = DEF[kind];
    const sl = T.silk({ color: d.sleeve, tint: d.robe[1], motif: d.robe[2], repeat: [1, 1] }), tr = T.silk({ color: d.trim[0], tint: d.trim[1], motif: 'key', n: 256, repeat: [1, 1], relief: 1.4, gold: .75, patternMix: .9 }), un = T.silk({ color: d.collar, tint: '#ffffff', motif: 'cloud', n: 256, repeat: [1, 1] });
    const dark = new THREE.MeshBasicMaterial({ color: '#07040f' }); for (const m of [sl, tr, un, dark]) m.side = THREE.DoubleSide;
    // 가면과 같은 털로 덮인 도톰한 앞발. 발가락 네 개가 카드 모서리를 감싼다
    const [c0, c1] = { fox: ['#d9702c', '#4a2018'], rabbit: ['#ffe3e2', '#fff6f2'], cat: ['#b7a4ea', '#efe6ff'], owl: ['#b9824c', '#6d4526'] }[kind].map((c) => new THREE.Color(c)), toes = [-.62, -.2, .22, .62];
    const at = (u, v) => { const d = polar(v * Math.PI, u * Math.PI * 2), th = Math.atan2(d.x, d.y); let R0 = .205; if (d.y > -.2) { let b = 0; for (const t of toes) b = Math.max(b, Math.exp(-(((th - t) / .24) ** 2))); const f = Math.max(0, Math.min(1, (d.y - .05) / .5)) * Math.max(0, Math.min(1, .55 + d.z * 1.1)); R0 += f * (.075 * b - .012); } return V(d.x * R0 * 1.12, d.y * R0 * 1.08, d.z * R0 * .74); };
    const paw = surf(120, 80, (u, v) => at(u, 1 - v), { closed: true, extra: (u, v, p) => { const tip = Math.max(0, Math.min(1, (p.y - .03) / .12)), mixc = c0.clone().lerp(c1, kind === 'cat' || kind === 'rabbit' || kind === 'fox' || kind === 'owl' ? tip : 0); let cr = 1; if (p.y > .02 && p.z > 0) { const th = Math.atan2(p.x / 1.12, p.y / 1.08); for (const t of [-.41, .01, .42]) cr = Math.min(cr, 1 - .62 * Math.exp(-(((th - t) / .055) ** 2)) * Math.max(0, Math.min(1, (p.y - .09) / .07))); } return { fuv: [u * 1.5, v], comb: [p.x * .6, .5, .15], grow: [cr < .8 ? .45 : 1], color: [mixc.r * cr, mixc.g * cr, mixc.b * cr] }; } });
    const make = () => {
      const g = new THREE.Group(), add = (geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; }, pw = fur(paw, { length: .034, density: 96, vertexColors: true, layers: 20, droop: .7 }); pw.position.set(.045, -.075, .13); pw.rotation.set(-.12, -.1, .3); g.add(pw);
      const P = [V(1.75, -1.02, .3), V(1.1, -.74, .22), V(.6, -.47, .14), V(.2, -.21, .08)], fold = (th, v) => 1 + .05 * Math.sin(th * 5 + v * 9) * (1 - v * .4) + .03 * Math.sin(th * 9 - v * 14), rad = (v) => .43 - .15 * v + .03 * Math.exp(-(((v - .96) / .06) ** 2)) - .028 * Math.sin(v * 23) * (1 - v), o = { nu: 64, nv: 100, shape: fold, cap: false };
      add(tube(P, rad, { ...o, uv: [2.4, 2.4] }), sl); add(tube(P, rad, { ...o, uv: [16, 1], range: [.89, 1], out: .012 }), tr); add(tube(P, rad, { ...o, uv: [16, .3], range: [.845, .865], out: .012 }), tr); add(tube(P, rad, { ...o, range: [.9, .965], close: 1 }), dark);
      add(tube([V(.42, -.34, .12), V(.27, -.255, .11), V(.13, -.17, .1)], (v) => .215 + .015 * v, { nu: 48, nv: 20, cap: false, uv: [6, 1], shape: (t) => 1 + .025 * Math.sin(t * 9) }), un); return g;
    };
    const r = make(), l = make(); S.add(r, l); hands = made[kind] = { r, l, x: L.cw * 1.3, y: 0 };
  }
  function moveHands(dt) {
    if (!hands) return; const n = Math.max(1, hold.length), k = Math.min(1, dt * 7), wx = ((n - 1) / 2 * gap(n) + .47) * L.cw, wy = L.base + ((n - 1) / 2) ** 2 * L.ch * .045 + L.ch * .53; hands.x += (wx - hands.x) * k; const br = Math.sin(clockT * 1.3) * 2, tilt = (n - 1) / 2 * .1;
    for (const [g, s] of [[hands.r, 1], [hands.l, -1]]) { g.position.set(s * hands.x * L.u, (L.h / 2 - wy + br) * L.u, .02); const q = L.ch * L.u; g.scale.set(s * q, q, q); g.rotation.set(0, 0, -s * (tilt * .8 + Math.sin(clockT * .9 + s) * .012)); }
  }
  // ---------- 동전 ----------
  const cg = new THREE.CylinderGeometry(.5, .5, .13, 30), cm = new THREE.MeshStandardMaterial({ color: '#ffc24a', metalness: 1, roughness: .26, emissive: '#8a4a00', emissiveIntensity: .45 });
  function pay(a, b, n) { if (still.matches) return; for (let i = 0; i < Math.min(n, 8); i++) { const m = new THREE.Mesh(cg, cm); m.visible = false; S.add(m); coins.push({ m, a, b, k: -i * .13, r: Math.random() * 6, dx: (Math.random() - .5) * 50 }); } }

  // ---------- 누르기 ----------
  const ray = new THREE.Raycaster(), p2 = new THREE.Vector2(), find = (e) => { const r = R.domElement.getBoundingClientRect(); p2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(p2, cam); return ray.intersectObjects([...cards].filter((c) => c.tap).map((c) => c.a))[0]?.object.userData.c ?? null; };
  R.domElement.addEventListener('pointermove', (e) => { const c = find(e); if (c !== hover) { hover = c; R.domElement.style.cursor = c ? 'pointer' : ''; if (hold.length && live) fan(180); } }); R.domElement.addEventListener('pointerleave', () => { hover = null; if (live) fan(180); });
  R.domElement.addEventListener('click', (e) => { const c = find(e); if (c) c.tap(c); else F.miss?.(e.clientX, e.clientY); });
  new ResizeObserver(() => { size(); F.resized?.(); }).observe(box);

  const F = { L, card, look, to, kill, fade, fan, piles, hold, pay, size, speed: 1, miss: null, resized: null, draw: true, get sel() { return sel; },
    hands: buildHands, clear() { tws.clear(); /* 지난 판의 움직임은 끝났다고 알리지 않는다 */ for (const c of [...cards]) kill(c); hold.length = 0; stacks.draw = []; stacks.disc = []; count.draw = count.disc = 0; sel = -1; live = false; for (const c of coins) S.remove(c.m); coins.length = 0; F.speed = 1; },
    step(dt) {
      clockT += still.matches ? 0 : dt; for (const [c, w] of [...tws]) { w.k = Math.min(1, w.k + dt * 1000 * F.speed / w.ms); const e = w.e(w.k); for (const k in w.t) c.s[k] = w.from[k] + (w.t[k] - w.from[k]) * e; if (w.arc) c.s.y -= Math.sin(w.k * Math.PI) * w.arc; if (w.k === 1) { if (tws.get(c) === w) tws.delete(c); w.res(); } }
      for (const c of cards) put(c); moveHands(dt);
      for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.k += dt * 1.35; const k = Math.max(0, c.k), e = EASE.io(Math.min(1, k)); c.m.visible = c.k > 0; c.m.position.set((c.a.x + (c.b.x - c.a.x) * e + c.dx * Math.sin(k * 3.14) - L.w / 2) * L.u, (L.h / 2 - (c.a.y + (c.b.y - c.a.y) * e) + Math.sin(Math.min(1, k) * 3.14) * 70) * L.u, 1); c.m.scale.setScalar(26 * L.u); c.m.rotation.set(1.2 + k * 9, c.r, k * 5); if (c.k >= 1) { S.remove(c.m); coins.splice(i, 1); } }
      // 카드나 동전이 움직이지 않으면 가끔만 다시 그린다. 숨 쉬듯 흔들리는 손은 그걸로 충분하다
      const busy = tws.size > 0 || coins.length > 0; idle += dt; if (F.draw && (busy || idle > .11)) { R.render(S, cam); idle = 0; }
    } };
  size(); return F;
}
