// 야시장: 바닥, 노점 기둥과 처마, 등불 줄, 자개 테이블, 먼 골목, 안개와 불티
import * as THREE from 'three';
import * as T from './textures.js';
import { V, lerp, surf, tube } from './shapes.js';
import { gold, lacquer, lantern, coin, halo, flame, time, glowTex } from './props.js';

export function envScene() { // 실크와 금속에 비칠 빛판들
  const s = new THREE.Scene(); s.background = new THREE.Color('#0a0716');
  const add = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add('#ffb067', 9, -4, 3, 4, 2.2, 3.4); add('#ff9548', 7, 5, 2.4, 3, 1.6, 3); add('#ffe0b8', 6, 0, 6, 2, 5, 1.2); add('#5b6cff', 3.2, -5, 1.5, -4, 3, 5); add('#42d8cc', 3, 5, 1, -4, 2, 5); add('#6c3fa8', 1.2, 0, -5, 0, 10, 10);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add('#ff9a4c', 14, Math.sin(a) * 6, 2.6 + (i % 3) * .5, Math.cos(a) * 6, .5, .6); }
  return s;
}

export function market(scene, small) {
  const G = new THREE.Group(); scene.add(G); const lamps = [];
  const st = T.stone(), rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); return t; };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 64), new THREE.MeshPhysicalMaterial({ map: rep(T.tex(st.map)), normalMap: rep(T.tex(st.normal, { srgb: false })), roughnessMap: rep(T.tex(st.rough, { srgb: false })), roughness: 1, envMapIntensity: .4, specularIntensity: .55 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);

  const wd = T.tex(T.wood('#24130f', '#6b3d28'), { repeat: [1, 1] }), wm = new THREE.MeshPhysicalMaterial({ map: wd, roughness: .5, clearcoat: .5, clearcoatRoughness: .35 });
  const box = (w, h, d, x, y, z, m = wm) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  for (const x of [-4.3, 4.3]) { box(.24, 4.7, .24, x, 2.35, -1.7); box(.42, .3, .42, x, .15, -1.7, lacquer('#201318')); box(.9, .12, .16, x, 4.32, -1.7); }
  box(9.6, .26, .24, 0, 4.6, -1.7); box(9.6, .1, .14, 0, 4.2, -1.7);
  // 기와 처마
  const tile = new THREE.MeshPhysicalMaterial({ color: '#1c1930', roughness: .42, clearcoat: .3 }), n = 44, cyl = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .09, 1.7, 12), tile, n), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(.115, .115, .07, 20), lacquer('#2a2440'), n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const x = lerp(-5.2, 5.2, i / (n - 1)), up = .5 * Math.pow(Math.abs(x) / 5.2, 3); o.rotation.set(1.1, 0, 0); o.position.set(x, 5.1 + up, -1.55); o.updateMatrix(); cyl.setMatrixAt(i, o.matrix); o.position.set(x, 5.1 + up - .39, -.78); o.updateMatrix(); cap.setMatrixAt(i, o.matrix); }
  G.add(cyl, cap); G.add(new THREE.Mesh(surf(60, 1, (u, v) => { const x = lerp(-5.3, 5.3, u); return V(x, 5.02 + .5 * Math.pow(Math.abs(x) / 5.2, 3) - (v - .5) * .8, -1.55 + (v - .5) * 1.55); }), new THREE.MeshStandardMaterial({ color: '#0f0c1c', roughness: .8, side: THREE.DoubleSide })));
  // 처마 밑 비단 가리개
  const cloth = T.silk({ color: '#4a1030', tint: '#ff9f86', motif: 'cloud', repeat: [1, 1] }), drapes = [];
  for (let i = 0; i < 6; i++) { if (i === 4) continue; /* 달이 보이는 자리 */ const x = lerp(-3.5, 3.5, i / 5) + (i === 5 ? .14 : 0), g = surf(26, 16, (u, v) => V((u - .5) * 1.28, -v * .74 - .05 * Math.sin(u * 3.14), .035 * Math.sin(u * 15 + i) * v), { uv: [1.5, .9] }), m = new THREE.Mesh(g, cloth); m.position.set(x, 4.16, -1.6); m.castShadow = true; G.add(m); drapes.push(m); }
  // 등불
  const L = (x, y, z, r, mark, seed) => { const l = lantern({ r, h: r * 2.05, mark, seed }); l.position.set(x, y, z); G.add(l); lamps.push(l); const len = 4.5 - y - r * 1.2; if (len > 0 && z < -1) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, len, 5), new THREE.MeshBasicMaterial({ color: '#160b0b' })); c.position.set(x, y + r * 1.2 + len / 2, z); G.add(c); } return l; };
  L(-3.45, 3.28, -1.35, .36, 'moon', 1); L(-1.72, 3.62, -1.5, .29, 'cloud', 2); L(0, 3.4, -1.35, .4, 'mask', 3); L(1.72, 3.62, -1.5, .29, 'cloud', 5); L(3.45, 3.28, -1.35, .36, 'moon', 6);
  const pts = [[-3.2, 3.3, -.6, 7], [0, 3.5, -.5, 8], [3.2, 3.3, -.6, 7]].map(([x, y, z, k]) => { const p = new THREE.PointLight('#ff9d52', k, 11, 1.9); p.position.set(x, y, z); p.userData.k = k; scene.add(p); return p; });
  // 골목으로 이어지는 작은 등불 줄
  const far = new THREE.Group(); G.add(far); const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a48').multiplyScalar(2) }), fg = new THREE.SphereGeometry(.13, 14, 10), N = 54, fi = new THREE.InstancedMesh(fg, fm, N), hs = [];
  for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) / (N / 2), z = lerp(-3, -17, k), x = s * lerp(5.6, 2.4, k) + Math.sin(i * 1.7) * .3, y = 3.5 + Math.sin(k * 18) * .3 - k * .5; o.rotation.set(0, 0, 0); o.position.set(x, y, z); o.scale.set(1, 1.18, 1).multiplyScalar(1 - k * .25); o.updateMatrix(); fi.setMatrixAt(i, o.matrix); if (i % 2 === 0 || !small) { const h = halo('#ff7f35', 1.15, .3); h.position.set(x, y, z); far.add(h); hs.push(h); } } o.scale.set(1, 1, 1); far.add(fi);
  for (const [z, y, w, sd, c] of [[-9, 1.55, 25, 3, '#ff9b4a'], [-15, 2.5, 38, 8, '#d96a38'], [-22, 3.7, 54, 14, '#8a4a5a']]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: T.tex(T.roofs(sd, c)), transparent: true, depthWrite: false })); m.position.set(0, y, z); m.renderOrder = z < -20 ? -2.8 : -2; G.add(m); }
  const ringT = T.tex(T.roofs(19, '#c9683a'), { repeat: [2, 1] }), ring = new THREE.Mesh(new THREE.CylinderGeometry(21, 21, 8, 60, 1, true), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false, color: '#8f7fb0' })); ring.position.y = 3.2; ring.renderOrder = -3; G.add(ring);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: T.tex(T.canvas(16, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#0a0720'); q.addColorStop(.36, '#1b1444'); q.addColorStop(.5, '#4a2150'); q.addColorStop(.52, '#140d2c'); g.fillStyle = q; g.fillRect(0, 0, 16, 256); })) })); sky.renderOrder = -4; G.add(sky);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(1.5, 60), new THREE.MeshBasicMaterial({ map: T.tex(T.canvas(256, 256, (g) => { const R = T.rng(6); g.fillStyle = '#ee6a52'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 34; i++) { const x = R() * 256, y = R() * 256, r = 8 + R() * 40, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(150,30,40,.42)'); q.addColorStop(1, 'rgba(150,30,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } })), fog: false })); moon.scale.setScalar(.84); moon.position.set(6.5, 5.45, -20); moon.renderOrder = -2.5; moon.material.transparent = true; moon.material.depthWrite = false; G.add(moon); const mh = halo('#ff4a3c', 7, .5); mh.position.copy(moon.position).z += .2; G.add(mh);

  // 옻칠 테이블: 자개로 새긴 꽃과 구름
  const tb = new THREE.Group(); tb.position.set(0, 0, 1.75); G.add(tb); const R1 = 1.12;
  const inlay = (k) => T.canvas(1024, 1024, (g, w) => { g.fillStyle = k ? '#00b8ff' : '#120a10'; if (k) g.fillStyle = 'rgb(255,34,0)'; g.fillRect(0, 0, w, w); const R = T.rng(21), pc = () => k ? 'rgb(255,40,150)' : `hsl(${150 + R() * 170},${40 + R() * 30}%,${64 + R() * 20}%)`; g.translate(w / 2, w / 2);
    for (const r of [488, 462]) for (let i = 0; i < 150; i++) { g.fillStyle = pc(); g.beginPath(); g.arc(0, 0, r, i / 150 * 6.2832, (i + .82) / 150 * 6.2832); g.arc(0, 0, r - 9, (i + .82) / 150 * 6.2832, i / 150 * 6.2832, true); g.fill(); }
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * 6.2832); g.translate(0, -385); for (let p = 0; p < 6; p++) { g.save(); g.rotate(p / 6 * 6.2832); g.fillStyle = pc(); g.beginPath(); g.ellipse(0, -20, 9, 17, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = pc(); g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.strokeStyle = pc(); g.lineWidth = 4; g.beginPath(); g.arc(98, 6, 56, 3.5, 5.6); g.stroke(); g.restore(); }
    for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * 6.2832); g.fillStyle = pc(); g.beginPath(); g.moveTo(0, -268); g.lineTo(9, -292); g.lineTo(0, -320); g.lineTo(-9, -292); g.fill(); g.restore(); } });
  const im = T.tex(inlay(0)), ir = T.tex(inlay(1), { srgb: false }); const top = new THREE.Mesh(new THREE.CylinderGeometry(R1, R1, .07, 96), [lacquer('#170c12'), new THREE.MeshPhysicalMaterial({ map: im, roughnessMap: ir, metalnessMap: ir, metalness: .75, roughness: 1, clearcoat: 1, clearcoatRoughness: .05, iridescence: .7, iridescenceIOR: 1.6, envMapIntensity: 1 }), lacquer('#170c12')]); top.position.y = .6; top.castShadow = top.receiveShadow = true; tb.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R1, .035, 14, 110), lacquer('#2a0e14')); rim.rotation.x = Math.PI / 2; rim.position.y = .6; tb.add(rim);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, l = new THREE.Mesh(tube([V(Math.sin(a) * .85, .57, Math.cos(a) * .85), V(Math.sin(a) * .98, .35, Math.cos(a) * .98), V(Math.sin(a) * .82, .14, Math.cos(a) * .82), V(Math.sin(a) * .95, .03, Math.cos(a) * .95)], (t) => .075 - .03 * Math.sin(t * 3.14), { nu: 16, nv: 30 }), lacquer('#2a0e14')); l.castShadow = true; tb.add(l); }
  const cb = T.tex(T.cardBack()), cg = new THREE.MeshPhysicalMaterial({ map: cb, roughness: .42, clearcoat: .5, side: THREE.DoubleSide }), side = new THREE.MeshStandardMaterial({ color: '#eadfca' }), ge = new THREE.BoxGeometry(.23, .008, .345), R = T.rng(40);
  const card = (x, z, r, y = .642) => { const c = new THREE.Mesh(ge, [side, side, cg, cg, side, side]); c.position.set(x, y, z); c.rotation.y = r; c.castShadow = c.receiveShadow = true; tb.add(c); };
  for (let i = 0; i < 16; i++) card(-.16 + (R() - .5) * .008, 0, (R() - .5) * .07, .642 + i * .009); for (const [a, b] of [[-2.3, 0], [-.9, 1], [.9, 2], [2.3, 3]]) for (let k = 0; k < 3; k++) { const an = a * .42 + (k - 1) * .2; card(Math.sin(an) * .82, -Math.cos(an) * .74 + .05, -an + (k - 1) * .12, .642 + k * .004); }
  card(.18, .05, .22);
  for (let i = 0; i < 13; i++) { const c = coin(.062); const s = i < 6 ? [.52, .28, i] : i < 10 ? [.67, .38, i - 6] : [[.4, .47], [.78, .2], [-.55, .45]][i - 10]; c.rotation.set(Math.PI / 2, 0, R() * 6); c.position.set(s[0] + (R() - .5) * .012, .646 + (s[2] ?? 0) * .0125, s[1] + (R() - .5) * .012); tb.add(c); }
  // 촛불
  const wax = new THREE.Mesh(surf(30, 20, (u, v) => { const a = u * 6.2832, r = .052 * (1 + .1 * Math.sin(a * 5) * v) * (v > .96 ? .55 : 1); return V(Math.sin(a) * r, v * .2, Math.cos(a) * r); }, { closed: true }), new THREE.MeshPhysicalMaterial({ color: '#f5dcc0', roughness: .45, emissive: '#ff7a30', emissiveIntensity: .22, side: THREE.DoubleSide })); wax.position.set(-.62, .64, .32); tb.add(wax); const pl = new THREE.Mesh(new THREE.CylinderGeometry(.1, .07, .02, 40), gold); pl.position.set(-.62, .642, .32); tb.add(pl); const cf = flame(.15, '#fff6d0', '#ff8a2a', 9); cf.position.set(-.62, .905, .32); tb.add(cf); const ch = halo('#ff9340', .8, .5); ch.position.copy(cf.position); tb.add(ch); const cl = new THREE.PointLight('#ff9a4a', 1.5, 3.4, 2); cl.position.set(-.62, 1.0, 2.0); scene.add(cl);

  // 안개
  const puff = T.tex(T.cloudPuff()), fogs = []; for (let i = 0; i < 16; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: i % 3 ? '#6a5aa8' : '#3f8f98', transparent: true, opacity: .34, depthWrite: false, fog: false })); m.scale.set(6.5, 2, 1); m.position.set((R() - .5) * 14, .28 + R() * .4, -2.3 - R() * 6); m.userData = { x: m.position.x, s: R() * 6, k: .34 }; G.add(m); fogs.push(m); }
  // 불티와 반짝이는 먼지
  const pn = small ? 150 : 300, pg = new THREE.BufferGeometry(), pa = new Float32Array(pn * 3), ps = new Float32Array(pn); for (let i = 0; i < pn; i++) { pa[i * 3] = (R() - .5) * 11; pa[i * 3 + 1] = R() * 5; pa[i * 3 + 2] = -3 + R() * 6.5; ps[i] = R(); } pg.setAttribute('position', new THREE.BufferAttribute(pa, 3)); pg.setAttribute('s', new THREE.BufferAttribute(ps, 1));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time, k: { value: 0 }, m: { value: glowTex }, h: { value: 800 } }, vertexShader: 'attribute float s;uniform float t,h;varying float a;varying float q;void main(){vec3 p=position;p.y=mod(p.y+t*(.06+s*.14),5.);p.x+=sin(t*.5+s*40.)*.35;p.z+=cos(t*.4+s*70.)*.25;vec4 v=modelViewMatrix*vec4(p,1.);q=s;float tw=pow(.5+.5*sin(t*(1.5+s*4.)+s*90.),3.);a=(.2+.8*tw)*smoothstep(5.,4.,p.y)*smoothstep(0.,.5,p.y);gl_PointSize=h*(.016+.03*s*s)/-v.z*(.6+.6*tw);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform sampler2D m;uniform float k;varying float a;varying float q;void main(){vec3 c=mix(mix(vec3(1.,.55,.2),vec3(1.,.85,.5),q),vec3(.3,.95,.85),max(k,step(.86,q)));gl_FragColor=vec4(c*2.,texture2D(m,gl_PointCoord).a*a);}' });
  const sp = new THREE.Points(pg, pm); sp.frustumCulled = false; G.add(sp);

  // 달은 늘 트인 하늘에: 넓은 화면은 걷은 천 사이, 세로로 긴 화면은 기와지붕 위
  const placeMoon = (c, tall) => { const [x, y, z, r] = tall ? [2.35, 6.27, -1.5, .54] : [2.51, 3.7, -1.6, .4], k = (c.z + 20) / (c.z - z); moon.position.set(c.x + (x - c.x) * k, c.y + (y - c.y) * k, -20); moon.scale.setScalar(r * k / 1.5); mh.position.copy(moon.position).z += .2; mh.scale.setScalar(r * k * 5.4); };
  return { moving: [...lamps, ...drapes], sparks: pm, placeMoon, update(t, dark, still) {
    const k = 1 - dark * .965; lamps.forEach((l, i) => { l.userData.set(k * (dark > .05 && dark < .8 ? .55 + .45 * Math.sign(Math.sin(t * 37 + i * 9)) : 1), still ? 0 : t); if (!still) l.rotation.z = Math.sin(t * .8 + i) * .025; });
    pts.forEach((p, i) => { p.intensity = p.userData.k * k * (still ? 1 : .94 + .05 * Math.sin(t * 9 + i * 5) + .03 * Math.sin(t * 21 + i)); }); fm.color.set('#ff9a48').multiplyScalar(2 * k + .03); for (const h of hs) h.material.opacity = .3 * k; cl.intensity = 1.5 * (1 - dark * .6) * (still ? 1 : .9 + .1 * Math.sin(t * 13));
    fogs.forEach((f) => { f.position.x = f.userData.x + (still ? 0 : Math.sin(t * .09 + f.userData.s) * 1.6); f.material.opacity = f.userData.k * (1 + dark * .7); }); drapes.forEach((d, i) => { if (!still) d.rotation.x = Math.sin(t * .9 + i * .7) * .045; }); pm.uniforms.k.value = dark;
  } };
}
