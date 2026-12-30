// 네 상인. 치수와 색은 캐릭터 도면을 따른다
import * as THREE from 'three';
import * as T from './textures.js';
import { V, px, lerp, smooth, surf, head, polar, maskPoint, maskZ, CY, robe, ribbon, tube, TOP, HEM } from './shapes.js';
import { fur } from './fur.js';
import { time, gold, lacquer, halo, flame, lantern, coin } from './props.js';

const D = Math.PI / 180, PM = 55 * D, P0 = 68 * D;
export const DEF = {
  fox: { robe: ['#a3231a', '#ffb48a', 'cloud'], sleeve: '#bb3322', hood: ['#74202f', '#c04a5a'], trim: ['#caa055', '#ffe9b0'], collar: '#f3e4c8', tie: '#b81f28', mask: '#c65a20', ear: '#5e1420' },
  rabbit: { robe: ['#1c5c5e', '#7fe0d6', 'plum'], sleeve: '#2b7675', hood: ['#1d5560', '#4fa3a8'], trim: ['#dca3ae', '#fff0f2'], collar: '#fbecea', tie: '#cf5b72', mask: '#fdeae8', ear: '#ea8fa0' },
  cat: { robe: ['#3f2c78', '#b49cff', 'coin'], sleeve: '#54409a', hood: ['#42307e', '#7d63c8'], trim: ['#d9a53f', '#fff0b0'], collar: '#f3dfa0', tie: '#dba63f', mask: '#cdbfee', ear: '#e07f9c' },
  owl: { robe: ['#374722', '#c3d38a', 'fan'], sleeve: '#4a5c30', hood: ['#553a28', '#9a7355'], trim: ['#cdb884', '#fff6d4'], collar: '#efe3c0', tie: '#d9c998', mask: '#b9824c' },
};
const voidM = new THREE.MeshBasicMaterial({ color: '#05030a' });
const shadowM = new THREE.MeshStandardMaterial({ color: '#0b0716', roughness: 1 });
const beadM = new THREE.MeshPhysicalMaterial({ color: '#0a0710', roughness: .08, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: .55 });
// 빛반사 한 점은 눈알 표면에 새겨서 어느 쪽에서 봐도 떨어지지 않는다
beadM.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=normalize(position);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <opaque_fragment>', `float gl0=distance(normalize(vO),normalize(vec3(-.34,.46,.82))); outgoingLight=mix(min(outgoingLight,vec3(.22)),vec3(1.),smoothstep(.27,.23,gl0));
  #include <opaque_fragment>`); };
const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc43d').multiplyScalar(2.2), toneMapped: true });
const mesh = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; return o; };
const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 28, 20), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; };

function smoke() { // 발 대신 흘러내리는 그림자
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time, s: { value: i * 5.3 } }, vertexShader: 'varying vec2 q;uniform float t,s;void main(){q=uv;vec3 p=position;p.xz*=1.+uv.y*.10*sin(t*.9+uv.x*18.+s);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: `varying vec2 q;uniform float t,s;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){float x=q.x*30.;float a=n(vec2(x+s,q.y*2.2-t*.55))*.6+n(vec2(x*2.3-s,q.y*5.-t*.9))*.4;float e=smoothstep(q.y*1.02-.12,q.y*1.02+.2,a+.08)*smoothstep(1.,.75,q.y);gl_FragColor=vec4(.018,.01,.04,e);}` });
    const o = new THREE.Mesh(surf(72, 10, (u, v) => { const a = u * 6.2832, r = lerp(.5, .6 + i * .05, v) - i * .05; return V(Math.sin(a) * r, lerp(.34, -.01, v), Math.cos(a) * r * .8); }, { closed: true }), m); o.renderOrder = 1; g.add(o);
  } return g;
}
const leaf = (L, w, th) => surf(24, 26, (u, v) => { const a = u * 6.2832, k = Math.pow(Math.sin(Math.PI * Math.pow(v, .62)), .8); return V(L * v, w * k * Math.cos(a) + L * .12 * Math.sin(v * 3), th * k * Math.sin(a) * (1 - .35 * Math.abs(Math.cos(a * 3)) * (1 - v))); }, { closed: true, uv: [1, 1] });
function bow(m, s = 1, tails = true) {
  const g = new THREE.Group();
  for (const k of [1, -1]) { const l = mesh(leaf(.3 * s, .1 * s, .055 * s), m); l.scale.x = k; l.rotation.z = k * .2; g.add(l); if (tails) { const r = mesh(ribbon((t) => V(k * (.03 + .17 * t + .02 * Math.sin(t * 6)) * s, -.4 * t * s, (.03 + .035 * Math.sin(t * 5 + k)) * s), () => V(0, 0, 1), (t) => (.05 + .04 * t) * s, 24, [2, 1]), m); g.add(r); } }
  g.add(ball(.05 * s, m, 0, 0, .03 * s, 1, 1.1, .8)); return g;
}

function ears(kind, d) {
  const spec = { fox: [.165, .64, 40, .3], cat: [.165, .54, 41, .3], rabbit: [.135, .94, 24, .14] }[kind]; if (!spec) return new THREE.Group();
  const [r, L, spread, tilt] = spec, g = new THREE.Group(), inC = new THREE.Color(d.ear), outC = new THREE.Color(d.mask), c = new THREE.Color();
  const prof = kind === 'rabbit' ? (v) => r * Math.pow(Math.sin(Math.PI * lerp(.2, 1, Math.pow(v, .92))), .55) : (v) => r * Math.pow(1 - Math.pow(v, 1.35), .8) * 1.12;
  const geo = surf(40, 34, (u, v) => { const a = u * 6.2832, q = Math.max(prof(v), .001), X = Math.cos(a), Z = Math.sin(a), i = Z > 0 ? smooth(.92, .35, Math.abs(X)) * smooth(1, .7, v) : 0; return V(X * q, v * L, Z * q * .46 - i * q * .52 + v * v * .05); },
    { closed: true, flip: true, extra: (u, v) => { const X = Math.cos(u * 6.2832), Z = Math.sin(u * 6.2832), i = Z > 0 ? smooth(.8, .58, Math.abs(X)) * smooth(.9, .74, v) : 0; c.copy(outC).lerp(inC, i); return { color: [c.r, c.g, c.b], fuv: [u * 6.2832 * r, v * L], comb: [X * .2, .9, 0], grow: [lerp(1, .5, i)] }; } });
  for (const s of [1, -1]) {
    const e = fur(geo, { length: .05, density: 115, vertexColors: true, layers: 20 }), p = maskPoint(kind, 46 * D, (90 + s * spread) * D); // 가면 윗부분의 한 점
    e.position.set(p.x * .97, p.y - CY - .07, p.z - .09); e.rotation.set(-.1, s * -.1, s * tilt); g.add(e);
  }
  return g;
}

function mask(kind, d) {
  const g = new THREE.Group(), f = T.face(kind);
  const geo = surf(96, 44, (u, v) => { const p = maskPoint(kind, v * PM, u * 6.2832); p.y -= CY; return p; }, { closed: true, flip: true, extra: (u, v, p) => { const a = u * 6.2832, py = 600 - (p.y + CY) * 200; return { uv: [(p.x * 200 + 150) / 300, 1 - (py - 100) / 300], fuv: [v * PM * .7 * Math.cos(a), v * PM * .7 * Math.sin(a)], comb: [Math.cos(a) * .55 * v, Math.sin(a) * .4 * v - .55, -.25], grow: [1] }; } });
  g.add(fur(geo, { length: kind === 'owl' ? .062 : .056, density: 128, map: f.map, lenMap: f.len, layers: 28 }));
  // 가면 안쪽과 테두리
  const back = mesh(surf(64, 10, (u, v) => { const p = maskPoint(kind, v * PM, u * 6.2832); p.y -= CY; return p.multiplyScalar(.985); }, { closed: true }), lacquer('#1a1014')); g.add(back);
  g.add(ears(kind, d));
  const at = (x, y, o) => [x, y - CY, maskZ(kind, x, y) + o];
  for (const s of [1, -1]) { const [x, y, z] = at(s * .31, 1.65, .012); g.add(ball(.05, beadM, x, y, z, 1, 1.32, .72)); }
  if (kind === 'owl') {
    const horn = new THREE.MeshPhysicalMaterial({ color: '#d28a22', roughness: .3, clearcoat: .8, clearcoatRoughness: .2 });
    const b = mesh(surf(24, 18, (u, v) => { const a = u * 6.2832, r = .075 * Math.pow(1 - v, .75); return V(Math.cos(a) * r, Math.sin(a) * r * 1.2 - v * v * .085, v * .115); }, { closed: true }), horn); b.position.set(...at(0, 1.575, -.02)); g.add(b);
  } else {
    const n = ball(.034, new THREE.MeshPhysicalMaterial({ color: kind === 'fox' ? '#120a12' : '#c04a62', roughness: .22, clearcoat: 1 }), ...at(0, 1.558, .024), 1.2, .82, .8); g.add(n);
  }
  if (kind === 'cat') for (const s of [1, -1]) for (const [a, b] of [[1.6, .03], [1.54, -.03]]) { const p = V(...at(s * .42, a, .03)); g.add(mesh(tube([p, p.clone().add(V(s * .16, b * .6, .05)), p.clone().add(V(s * .32, b * 1.5 - .02, .02))], (t) => .0055 * (1 - t * .75), { nu: 6, nv: 16 }), whiteThread, false)); }
  return g;
}
const whiteThread = new THREE.MeshStandardMaterial({ color: '#f3ecff', roughness: .4 });

export function merchant(kind) {
  const d = DEF[kind], G = new THREE.Group(), [rc, rt, motif] = d.robe;
  const S = { robe: T.silk({ color: rc, tint: rt, motif, repeat: [1, 1] }), sleeve: T.silk({ color: d.sleeve, tint: rt, motif, repeat: [1, 1] }), hood: T.silk({ color: d.hood[0], tint: d.hood[1], motif, repeat: [1, 1], patternMix: .42 }), trim: T.silk({ color: d.trim[0], tint: d.trim[1], motif: 'key', n: 256, repeat: [1, 1], relief: 1.4, gold: .75, patternMix: .9 }), collar: T.silk({ color: d.collar, tint: '#ffffff', motif: 'dot', n: 256, repeat: [1, 1], patternMix: .1 }), tie: T.silk({ color: d.tie, tint: '#ffd9c8', motif: 'dot', n: 256, repeat: [1, 1], patternMix: .12 }) };
  // 옷자락
  const body = new THREE.Group(); G.add(body);
  body.add(mesh(surf(200, 60, (u, v) => robe(u * 6.2832, lerp(TOP, HEM, v)), { closed: true, flip: true, uv: [7, 2.4] }), S.robe));
  body.add(mesh(surf(200, 8, (u, v) => robe(u * 6.2832, lerp(.4, .29, v), .007 + .008 * Math.sin(v * Math.PI)), { closed: true, flip: true, uv: [34, 1] }), S.trim));
  body.add(mesh(surf(160, 2, (u, v) => robe(u * 6.2832, HEM + v * .5, -.02), { closed: true }), shadowM, false));
  body.add(smoke());
  const nr = (az, y) => { const a = robe(az + .02, y), b = robe(az - .02, y), c = robe(az, y - .02), e = robe(az, y + .02); return a.sub(b).cross(e.sub(c)).normalize(); };
  // 앞섶과 엇갈린 깃
  const line = (az, y, out) => [(t) => robe(az(t), y(t), out), (t) => nr(az(t), y(t))];
  body.add(mesh(ribbon(...line((t) => .05 + .03 * t, (t) => lerp(.95, HEM, t), .008), .03, 60, [10, 1]), S.robe));
  for (const [s, o] of [[-1, .016], [1, .034]]) body.add(mesh(ribbon(...line((t) => s * lerp(2.6, -.1, Math.pow(t, .8)), (t) => lerp(1.25, .93, Math.pow(t, 2.1)), o), .105, 70, [9, 1], .02), S.collar));
  // 허리띠
  body.add(mesh(surf(140, 8, (u, v) => robe(u * 6.2832, lerp(.8, .67, v), .012 + .018 * Math.sin(v * Math.PI)), { closed: true, flip: true, uv: [18, 1] }), S.trim));
  // 소매: 아래로 처지는 넓은 소매, 끝에는 금실 단
  for (const s of [1, -1]) {
    const pts = [V(s * .16, 1.22, -.02), V(s * .38, 1.09, .02), V(s * .5, .92, .16), V(s * .42, .82, .4), ...(kind === 'owl' ? [V(s * .33, .84, .52), V(s * .205, .86, .6)] : [V(s * .2, .8, .52), V(s * .006, .8, .53)])], rad = (v) => lerp(.11, .165, smooth(0, .5, v));
    const calm = (v) => smooth(.1, .5, v) * smooth(.84, .7, v), sh = (th, v) => { const dn = Math.max(0, -Math.cos(th)); return (1 + dn * (.15 + .4 * smooth(.2, .75, v))) * (1 + .05 * Math.sin(th * 5 + v * 9) * calm(v) + .03 * Math.sin(v * 34 + Math.cos(th) * 3) * calm(v)); };
    const o = { nu: 64, nv: 100, shape: sh, cap: false, up: true };
    body.add(mesh(tube(pts, rad, { ...o, uv: [2.6, 2.6] }), S.sleeve), mesh(tube(pts, rad, { ...o, uv: [14, 1], range: [.84, 1], out: .009 }), S.trim), mesh(tube(pts, rad, { ...o, range: [.84, .98], close: 1 }), voidM, false));
  }

  // 머리
  const H = new THREE.Group(); H.position.y = 1.2; G.add(H); const HI = new THREE.Group(); HI.position.y = -1.2; H.add(HI);
  HI.add(mesh(surf(120, 60, (u, v) => { const ph = lerp(P0, Math.PI, v), a = u * 6.2832, p = head(polar(ph, a), 1 + .006 * Math.sin(a * 14 + v * 5) * smooth(0, .3, v) * smooth(1, .6, v)); return p; }, { closed: true, flip: true, uv: [6, 2.6] }), S.hood));
  HI.add(mesh(surf(16, 140, (u, v) => { const th = v * 6.2832, c = head(polar(P0, th)), o = c.clone().sub(V(0, CY, 0)).normalize(), a = u * 6.2832; return c.addScaledVector(o, Math.cos(a) * .042).add(V(0, 0, Math.sin(a) * .042)); }, { uv: [.35, 7], flip: true }), S.hood));
  HI.add(mesh(surf(48, 20, (u, v) => head(polar(v * 82 * D, u * 6.2832), .87), { closed: true, flip: true }), voidM, false));
  const real = new THREE.Group(); for (const s of [1, -1]) { const e = ball(.045, glowM, s * .3, 1.655, .545, 1, 1.35, .6); e.castShadow = false; real.add(e); const h = halo('#ffb52e', .34, .4); h.position.set(s * .3, 1.655, .6); real.add(h); } HI.add(real);
  // 가면 끈과 뒤통수 매듭
  for (const s of [1, -1]) HI.add(mesh(ribbon((t) => { const a = lerp(64, 181, t) * D; return head(V(s * Math.sin(a), -.03 - .05 * Math.sin(t * Math.PI), Math.cos(a)), 1.012); }, (t, p) => p.clone().sub(V(0, CY, 0)), .055, 60, [10, 1], .008), S.tie));
  const bw = bow(S.tie, 1); bw.position.set(0, 1.735, -.68); bw.rotation.y = Math.PI; HI.add(bw);
  const M = new THREE.Group(); M.position.y = CY; HI.add(M); M.add(mask(kind, d));

  // ---------- 캐릭터마다 다른 것 ----------
  const tick = [];
  if (kind === 'fox') {
    const stick = mesh(tube([V(-.02, .72, .56), V(-.45, 1.03, .6), V(-.95, 1.42, .6)], (t) => .02 - .007 * t, { nu: 12, nv: 30 }), new THREE.MeshPhysicalMaterial({ map: T.tex(T.wood('#5a3418', '#a86c36', 8)), roughness: .4, clearcoat: .5 })); G.add(stick);
    const L = lantern({ r: .185, h: .42, tone: 'ghost', seed: 4 }); L.position.set(-.95, 1.13, .6); G.add(L); const li = new THREE.PointLight('#4fe6d2', .8, 3.2, 2); li.position.copy(L.position).z += .1; G.add(li);
    G.add(mesh(tube([V(-.95, 1.42, .6), V(-.95, 1.39, .6), V(-.95, 1.36, .6)], () => .006, { nu: 6, nv: 4 }), whiteThread));
    const pts = [V(.1, .5, -.36), V(.42, .36, -.62), V(.85, .5, -.62), V(1.02, .85, -.5), V(.93, 1.16, -.42), V(.86, 1.34, -.4)], cv = new THREE.CatmullRomCurve3(pts), oc = new THREE.Color('#c65a20'), tc = new THREE.Color('#7fe6d6'), c = new THREE.Color();
    const tg = tube(pts, (v) => .05 + .175 * Math.pow(Math.sin(Math.PI * Math.pow(v, .8)), .85), { nu: 44, nv: 80, extra: (u, v) => { const t = cv.getTangentAt(Math.min(v, 1)); c.copy(oc).multiplyScalar(.82 + .3 * Math.sin(u * 6.28) ** 2).lerp(tc, smooth(.74, .88, v + .035 * Math.sin(u * 37))); return { color: [c.r, c.g, c.b], fuv: [u * 1.05, v * 1.9], comb: [t.x, t.y, t.z], grow: [1] }; } });
    const tail = new THREE.Group(), tf = fur(tg, { length: .13, density: 74, vertexColors: true, layers: 34, droop: 1.1 }); tail.add(tf); G.add(tail);
    const f = flame(.42, '#dffff8', '#27cdb8', 2); f.position.set(.86, 1.42, -.38); tail.add(f); const h = halo('#36d3c0', 1.1, .32); h.position.copy(f.position); tail.add(h);
    tick.push((t, s) => { const k = L.userData.set(1 - s * .97, t); li.intensity = .8 * k; L.rotation.z = Math.sin(t * 1.1) * .05; tail.rotation.y = Math.sin(t * .8) * .09; tail.rotation.z = Math.sin(t * 1.1 + 1) * .025; });
  }
  if (kind === 'rabbit') {
    const cloth = T.silk({ color: '#8e2541', tint: '#ffc56b', motif: 'dot', repeat: [1, 1], patternMix: .95 }); cloth.sheenColor.set('#ff7f96');
    const c0 = V(0, .78, -.62), sac = new THREE.Group(); G.add(sac);
    sac.add(mesh(surf(96, 56, (u, v) => { const a = u * 6.2832, b = (v - .5) * Math.PI, w = 1 + .05 * Math.sin(a * 11) * smooth(.45, 1, v) + .02 * Math.sin(a * 5 + v * 8); return V(c0.x + Math.sin(a) * Math.cos(b) * .56 * w, c0.y + Math.sin(b) * .44 + .1 * Math.pow(Math.max(0, v - .8) * 5, 2), c0.z + Math.cos(a) * Math.cos(b) * .4 * w); }, { closed: true, uv: [5, 2.4] }), cloth));
    const k = bow(cloth, .95, false); k.position.set(0, 1.3, -.64); k.rotation.y = Math.PI; k.rotation.x = -.2; sac.add(k);
    for (const s of [1, -1]) sac.add(mesh(ribbon((t) => { const y = lerp(1.24, 1.1, t); return robe(s * lerp(2.7, .05, t), y, .085 - .03 * t + (s > 0 ? .01 : 0)); }, (t, p) => V(p.x, 0, p.z), .085, 50, [6, 1], .02), cloth));
    const kn = bow(cloth, .42); kn.position.set(0, 1.1, .39); sac.add(kn);
    const peeks = []; for (const [az, el] of [[Math.PI, -.12], [1.75, .02]]) { const n = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), p = V(n.x * .56, n.y * .44, n.z * .4).add(c0), g = new THREE.Group(); g.position.copy(p); g.lookAt(p.clone().add(V(n.x / .56, n.y / .44, n.z / .4)));
      const o = mesh(surf(40, 8, (u, v) => { const a = u * 6.2832; return V(Math.cos(a) * .15 * v, Math.max(-.05, Math.sin(a) * .1 - .0) * v, .02 - .06 * v * v * .6); }, { closed: true }), new THREE.MeshBasicMaterial({ color: '#05030a', side: THREE.DoubleSide }), false); g.add(o);
      g.add(mesh(tube([-1, -.5, 0, .5, 1].map((q) => V(q * .155, .1 * Math.sqrt(1 - q * q * .98) - .012, .012 - .035 * q * q)), () => .018, { nu: 12, nv: 30, uv: [1, 3] }), cloth));
      const ey = new THREE.Group(); for (const s of [1, -1]) { const b = ball(.02, glowM, s * .045, .018, .03, 1, 1.35, .6); ey.add(b); const h = halo('#ffb52e', .16, .4); h.position.set(s * .045, .018, .05); ey.add(h); } g.add(ey); peeks.push(ey); sac.add(g); }
    tick.push((t) => { const q = (t * .37) % 1; peeks.forEach((p, i) => { const b = q > .93 || (q > .5 && q < .53) ? .08 : 1; p.scale.y = lerp(p.scale.y, b, .4); p.position.x = Math.sin(t * .6 + i) * .018; }); });
  }
  if (kind === 'cat') {
    const bell = new THREE.Group(); bell.position.set(0, 1.075, .4); bell.add(ball(.082, gold, 0, 0, 0)); const rg = mesh(new THREE.TorusGeometry(.083, .009, 8, 36), gold); rg.rotation.x = Math.PI / 2; bell.add(rg); const sl = mesh(new THREE.BoxGeometry(.012, .06, .03), voidM); sl.position.set(0, -.045, .068); bell.add(sl); G.add(bell);
    G.add(mesh(ribbon((t) => robe(lerp(-2.9, 2.9, t), 1.17 - .06 * Math.sin(t * Math.PI), .075), (t, p) => V(p.x, 0, p.z), .035, 60, [8, 1]), S.tie));
    const str = new THREE.Group(); str.position.set(-.13, .7, .62); str.add(mesh(tube([V(0, .08, 0), V(0, -.2, .01), V(0, -.52, 0)], () => .01, { nu: 8, nv: 20 }), new THREE.MeshPhysicalMaterial({ color: '#a51d28', roughness: .5, sheen: 1, sheenColor: new THREE.Color('#ff8b80') }))); for (let i = 0; i < 3; i++) { const c = coin(.115); c.position.set((i % 2 ? .012 : -.01), -.1 - i * .15, .02 + i * .012); c.rotation.set(-.05, i * .22 - .2, i * .5); str.add(c); } G.add(str);
    const tails = []; for (const [i, pts] of [[0, [V(.08, .45, -.34), V(.4, .32, -.52), V(.78, .5, -.5), V(.74, .86, -.42), V(.9, 1.12, -.36)]], [1, [V(.06, .38, -.34), V(.5, .2, -.6), V(1.06, .3, -.5), V(1.06, .62, -.4), V(1.2, .84, -.34)]]]) {
      const cv = new THREE.CatmullRomCurve3(pts), c = new THREE.Color(), a = new THREE.Color(d.mask), b = new THREE.Color('#6a4fb0'); const tg = tube(pts, () => .056, { nu: 26, nv: 80, extra: (u, v) => { const q = cv.getTangentAt(v); c.copy(a).lerp(b, smooth(.35, .75, Math.sin(v * 40)) * .55); return { color: [c.r, c.g, c.b], fuv: [u * .42, v * 1.6], comb: [q.x, q.y, q.z], grow: [1] }; } });
      const g = new THREE.Group(); g.add(fur(tg, { length: .045, density: 110, vertexColors: true, layers: 16, droop: .9 })); const f = flame(.3, '#dffff8', '#27cdb8', i * 3 + 1); f.position.copy(pts[4]).y += .1; g.add(f); const h = halo('#36d3c0', .8, .3); h.position.copy(f.position); g.add(h); G.add(g); tails.push(g); }
    tick.push((t) => { tails[0].rotation.y = Math.sin(t * .9) * .1; tails[1].rotation.y = Math.sin(t * 1.3 + 2) * .12; str.rotation.z = Math.sin(t * 1.2) * .05; bell.rotation.z = Math.sin(t * 2.1) * .06; });
  }
  let charm;
  if (kind === 'owl') {
    const ft = T.tex(T.feather()), fm = new THREE.MeshPhysicalMaterial({ map: ft, alphaTest: .35, side: THREE.DoubleSide, roughness: .55, sheen: 1, sheenColor: new THREE.Color('#d9a877'), sheenRoughness: .4, iridescence: .35, iridescenceIOR: 1.4 });
    const fg = surf(6, 10, (u, v) => V((u - .5) * .17, -v * .33, -.05 * (2 * u - 1) ** 2 + .05 * Math.sin(v * 2.4)), { uv: [1, 1] }); { const q = fg.attributes.uv; for (let i = 0; i < q.count; i++) q.setY(i, 1 - q.getY(i)); }
    const list = [], R = T.rng(8), rows = [[.98, .53, 27], [1.06, .47, 25], [1.14, .4, 22], [1.21, .32, 18], [1.27, .25, 14]];
    rows.forEach(([y, r, n], j) => { for (let i = 0; i < n; i++) { const a = .8 + (6.2832 - 1.6) * (i + (j % 2) * .5) / n; list.push([a, y, r, R()]); } });
    const im = new THREE.InstancedMesh(fg, fm, list.length); im.castShadow = im.receiveShadow = true; const o = new THREE.Object3D(); list.forEach(([a, y, r, q], i) => { o.position.set(Math.sin(a) * r * 1.03, y, Math.cos(a) * r * .84); o.rotation.set(0, 0, 0); o.rotation.order = 'YXZ'; o.rotation.y = a + (q - .5) * .18; o.rotation.x = -.3 - q * .1; o.rotation.z = (q - .5) * .16; o.scale.setScalar(.95 + q * .2); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color().setScalar(.62 + q * .5)); }); G.add(im);
    const eyes = new THREE.Group(); for (const [x, y] of [[-.22, .86], [.2, .9], [0, .72]]) for (const s of [1, -1]) { const e = ball(.016, glowM, x + s * .035, y, -.565 + Math.abs(x) * .22, 1, 1.4, .6); eyes.add(e); } G.add(eyes);
    const hair = T.tex(T.horsehair(), { repeat: [1, 1] }); const hm = new THREE.MeshPhysicalMaterial({ color: '#15111f', alphaMap: hair, transparent: true, opacity: .96, side: THREE.DoubleSide, roughness: .35, sheen: 1, sheenColor: new THREE.Color('#8f88c8'), clearcoat: .4 }), hs = lacquer('#14101f');
    const hat = new THREE.Group(); hat.position.set(0, 2.33, .02); hat.rotation.x = -.03; HI.add(hat);
    const brim = (y) => mesh(surf(120, 14, (u, v) => { const a = u * 6.2832, r = lerp(.3, .9, v); return V(Math.sin(a) * r, y + .035 * Math.cos(v * 1.9) - .02, Math.cos(a) * r); }, { closed: true, uv: [26, 5] }), hm); hat.add(brim(0), brim(.008));
    const crown = mesh(surf(80, 24, (u, v) => { const a = u * 6.2832, r = v < .84 ? lerp(.315, .265, v / .84) : .265 * (1 - (v - .84) / .16); return V(Math.sin(a) * Math.max(r, .001), v < .84 ? v / .84 * .48 : .48 + .03 * Math.sin((v - .84) / .16 * 1.57), Math.cos(a) * Math.max(r, .001)); }, { closed: true, uv: [10, 3] }), hm); hat.add(crown);
    const inner = mesh(new THREE.CylinderGeometry(.25, .3, .46, 40), new THREE.MeshStandardMaterial({ color: '#0d0a16', roughness: .8 })); inner.position.y = .23; hat.add(inner);
    for (const [r, t] of [[.9, .011], [.318, .012]]) { const q = mesh(new THREE.TorusGeometry(r, t, 8, 110), hs); q.rotation.x = Math.PI / 2; q.position.y = r > .5 ? -.031 : .01; hat.add(q); }
    hat.add(mesh(surf(80, 6, (u, v) => { const a = u * 6.2832, r = .32 + .006 * Math.sin(v * 3.14); return V(Math.sin(a) * r, .03 + v * .075, Math.cos(a) * r); }, { closed: true, uv: [16, 1] }), T.silk({ color: '#9c1a20', tint: '#ff9a80', motif: 'dot', n: 256, repeat: [1, 1], patternMix: .1 })));
    // 장부
    const bk = new THREE.Group(), cv = T.silk({ color: '#1d3a66', tint: '#7fa8e8', motif: 'cloud', n: 256, repeat: [1, 1] }), bx = mesh(new THREE.BoxGeometry(.32, .42, .075), [cv, cv, cv, cv, cv, cv]); bk.add(bx); const pg = mesh(new THREE.BoxGeometry(.312, .41, .055), new THREE.MeshStandardMaterial({ color: '#efe2c2', roughness: .9 })); pg.position.x = .008; bk.add(pg);
    const lb = mesh(new THREE.PlaneGeometry(.12, .24), new THREE.MeshStandardMaterial({ map: T.tex(T.canvas(120, 240, (g, w, h) => { g.fillStyle = '#f3e7c9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2418'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 9; g.lineCap = 'round'; for (const [a, b, c, e] of [[36, 52, 84, 52], [60, 34, 60, 104], [36, 84, 84, 84], [38, 140, 82, 140], [60, 126, 60, 200], [40, 172, 80, 172]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, e); g.stroke(); } })), roughness: .9 })); lb.position.set(.03, .05, .039); bk.add(lb);
    for (let i = 0; i < 5; i++) { const s = mesh(new THREE.BoxGeometry(.05, .006, .08), whiteThread, false); s.position.set(-.137, -.17 + i * .085, 0); bk.add(s); } bk.position.set(0, .93, .665); bk.rotation.set(-.2, 0, 0); G.add(bk);
    // 책 양옆을 쥔 그림자 손: 손바닥은 옆에서, 손가락 넷은 앞표지, 엄지는 위로
    const hand = new THREE.MeshPhysicalMaterial({ color: '#1a1230', roughness: .55, sheen: 1, sheenColor: new THREE.Color('#7f6cff'), sheenRoughness: .4 });
    for (const s of [1, -1]) { bk.add(ball(.062, hand, s * .185, -.075, .005, .8, 1.35, 1.05)); for (let i = 0; i < 4; i++) { const y = -.005 - i * .046; bk.add(mesh(tube([V(s * .19, y, .02), V(s * .178, y, .066), V(s * .135, y - .003, .066), V(s * (.095 + (i === 3 ? .015 : 0)), y - .008, .054)], () => .021, { nu: 14, nv: 22 }), hand)); } bk.add(mesh(tube([V(s * .19, -.02, -.03), V(s * .17, .02, -.058), V(s * .12, .04, -.055)], () => .023, { nu: 14, nv: 18 }), hand)); }
    // 금을 가린 부적
    charm = mesh(surf(6, 20, (u, v) => V((u - .5) * .21, -v * .44, .02 * Math.sin(v * 3)), { uv: [1, -1] }), new THREE.MeshStandardMaterial({ map: T.tex(T.talisman()), side: THREE.DoubleSide, roughness: .85 })); { const q = charm.geometry.attributes.uv; for (let i = 0; i < q.count; i++) q.setY(i, 1 + q.getY(i)); }
    HI.add(charm); let fall = 0;
    tick.push((t, s, dt, dark) => {
      eyes.visible = dark > .25; eyes.scale.y = 1;
      if (s > .3) fall = Math.min(1, fall + dt * .42); else if (s < .02) fall = 0; const f = fall, sw = Math.sin(f * 15) * (1 - f * .4);
      charm.position.set(.5 + f * .32 + sw * .13 * smooth(0, .2, f), 2.31 - f * f * .4 - f * 1.55, .63 + f * .3); charm.rotation.set(.03 - f * 1.25, sw * .8 * f, -.06 + sw * .7 * f + Math.sin(t * 1.6) * .03 * (1 - f));
    });
  }
  const phase = { fox: 0, rabbit: 1.7, cat: 3.1, owl: 4.6 }[kind]; let look = 0;
  G.userData = {
    kind, M, H,
    update(t, s, dt, dark, aim, still) {
      const b = still ? 0 : Math.sin(t * 1.5 + phase); body.scale.y = 1 + b * .006; H.position.y = 1.2 + b * .012; look += (aim - look) * Math.min(1, dt * 4);
      H.rotation.set(still ? 0 : Math.sin(t * .7 + phase) * .02, look + (still ? 0 : Math.sin(t * .5 + phase) * .06), still ? 0 : Math.sin(t * .9 + phase * 2) * .025);
      const e = smooth(0, 1, s), j = still ? 0 : Math.sin(t * 31) * .012 * e * (1 - e) * 4;
      M.position.set(e * .37 + j, CY + e * .13, e * .13); M.rotation.set(-e * .06, e * .32, -e * .3 + j);
      real.visible = s > .02; for (const o of real.children) { if (o.isSprite) o.material.opacity = .4 * e; else o.scale.y = 1.35 * smooth(.35, .8, s) * (Math.sin(t * .9 + phase) > .985 ? .1 : 1) + .001; }
      for (const f of tick) f(still ? 0 : t, s, dt, dark);
    },
  };
  return G;
}
