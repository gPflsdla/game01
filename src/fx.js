// 신묘하고 섬뜩한 효과들: 바닥 안개, 반딧불이, 도깨비불, 주술진, 부적, 골목의 그림자, 의심의 파동
import * as THREE from 'three';
import * as T from './textures.js';
import { V, lerp, surf } from './shapes.js';
import { time, halo, flame, glowTex } from './props.js';

const NOISE = 'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.28+n(p*4.3+7.)*.15+n(p*9.)*.07;}';

function sigil() { // 주술진
  return T.canvas(1024, 1024, (g, w) => {
    g.translate(w / 2, w / 2); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
    for (const [r, l] of [[492, 5], [470, 2], [372, 3], [250, 2], [238, 5]]) { g.lineWidth = l; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    const R = T.rng(17);
    for (let i = 0; i < 24; i++) { // 지어낸 부적 글자
      g.save(); g.rotate(i / 24 * 6.2832); g.translate(0, -421); g.lineWidth = 6; const L = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
      L(-17, -24, 17, -24); L(0, -36, 0, 34); if (R() < .6) L(-20, 0, 20, 0); if (R() < .5) { g.beginPath(); g.arc(0, 14, 13, 0, 7); g.stroke(); } else { L(-18, 18, 0, 6); L(18, 18, 0, 6); } if (R() < .5) L(-15, 34, 15, 34); g.restore();
    }
    g.lineWidth = 4; for (const o of [0, Math.PI / 4]) { g.beginPath(); for (let i = 0; i <= 4; i++) g.lineTo(Math.cos(o + i * Math.PI / 2) * 368, Math.sin(o + i * Math.PI / 2) * 368); g.stroke(); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.arc(Math.cos(a) * 310, Math.sin(a) * 310, 24, 0, 7); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * 310, Math.sin(a) * 310, 8, 0, 7); g.fill(); }
  });
}
function lurker(kind) { // 골목 안쪽에 서 있는 것들
  return T.canvas(256, 512, (g) => {
    g.fillStyle = '#05030c'; g.filter = 'blur(5px)'; g.beginPath(); g.moveTo(128, 60); g.bezierCurveTo(214, 60, 196, 170, 186, 186); g.bezierCurveTo(236, 260, 232, 400, 246, 512); g.lineTo(10, 512); g.bezierCurveTo(24, 400, 20, 260, 70, 186); g.bezierCurveTo(60, 170, 42, 60, 128, 60); g.fill();
    if (kind === 1) { g.beginPath(); g.ellipse(128, 84, 122, 17, 0, 0, 7); g.fill(); g.fillRect(88, 12, 80, 72); } if (kind === 2) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 20, 76); g.lineTo(128 + s * 66, 0); g.lineTo(128 + s * 68, 110); g.fill(); }
  });
}

export function effects(scene, small) {
  const G = new THREE.Group(); scene.add(G); const o = new THREE.Object3D(), R = T.rng(99), dk = { value: 0 }, wave = { value: 9 };
  // 1. 바닥에 깔려 흐르는 안개
  const mistG = new THREE.CircleGeometry(11, 48), layers = small ? 3 : 5;
  for (let i = 0; i < layers; i++) {
    const m = new THREE.Mesh(mistG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time, i: { value: i }, d: dk, w: wave }, vertexShader: 'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `uniform float t,i,d,w;varying vec3 p;${NOISE}void main(){vec2 q=p.xz*.42+vec2(t*.05+i*3.1,t*.022*(mod(i,2.)*2.-1.));float a=fb(q+fb(q*1.7-t*.04)*1.3);float r=length(p.xz-vec2(0.,.4));float push=smoothstep(.9,0.,abs(r-w*1.0))*step(w,8.);a=smoothstep(.36,.82,a)*smoothstep(10.5,3.,r)*(.17-i*.018)*(1.+d*.55);a*=1.+push*1.6;float cam=smoothstep(.5,2.6,distance(cameraPosition,p));vec3 c=mix(vec3(.3,.24,.6),vec3(.14,.56,.56),clamp(fb(p.xz*.25+t*.03)*1.5-.25+push,0.,1.));gl_FragColor=vec4(c*(1.-d*.25),a*cam);}` }));
    m.rotation.x = -Math.PI / 2; m.position.y = .05 + i * .1; m.renderOrder = 2 + i; G.add(m);
  }
  // 2. 반딧불이: 제멋대로 떠다니며 숨 쉬듯 깜빡인다
  const N = small ? 64 : 130, fg = new THREE.BufferGeometry(), P = new Float32Array(N * 3), S = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const a = R() * 6.28, r = 1.5 + Math.sqrt(R()) * 5; P.set([Math.sin(a) * r, .25 + Math.pow(R(), 1.5) * 3, Math.cos(a) * r * .75 - .3], i * 3); S.set([R(), R(), R(), R()], i * 4); }
  fg.setAttribute('position', new THREE.BufferAttribute(P, 3)); fg.setAttribute('s', new THREE.BufferAttribute(S, 4));
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time, h: { value: 800 }, m: { value: glowTex }, d: dk },
    vertexShader: 'attribute vec4 s;uniform float t,h;varying float a,k;void main(){vec3 p=position;float q=t*(.16+s.x*.2);p+=vec3(sin(q*1.7+s.y*40.)+.5*sin(q*3.9+s.z*30.),.5*sin(q*2.3+s.w*50.)+.2*sin(q*5.1),cos(q*1.3+s.z*60.)+.4*sin(q*4.3+s.x*20.))*(.5+s.w*.6);p.y=max(p.y,.12);vec4 v=modelViewMatrix*vec4(p,1.);float b=.5+.5*sin(t*(.9+s.y*1.1)+s.z*60.);a=.12+pow(b,2.6)*1.2;k=s.x;gl_PointSize=min(h*(.17+.15*s.w)*(.6+.55*pow(b,3.))/-v.z,h*.13);gl_Position=projectionMatrix*v;}',
    fragmentShader: 'uniform sampler2D m;uniform float d;varying float a,k;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float core=smoothstep(.16,.04,r);float g=texture2D(m,gl_PointCoord).a*smoothstep(1.,.5,r);vec3 c=mix(mix(vec3(.72,1.,.28),vec3(.95,.95,.35),k),vec3(.35,1.,.85),d);gl_FragColor=vec4(c*(g*1.1+core*2.6),(g*.75+core)*a);}' });
  const flies = new THREE.Points(fg, fm); flies.frustumCulled = false; flies.renderOrder = 9; G.add(flies);
  // 3. 떠다니는 도깨비불
  const orbs = []; for (let i = 0; i < (small ? 4 : 6); i++) { const g = new THREE.Group(), v = i % 3 === 2, f = flame(.34, v ? '#f6dcff' : '#e6fffa', v ? '#8a3fe0' : '#1fc9b8', i * 2.7); g.add(f); const ha = halo(v ? '#9a50ff' : '#2fd0c0', 1.25, .4); ha.position.y = -.05; g.add(ha); g.userData = { side: i === 0 ? 1 : i === 1 ? -1 : 0, a: i / 6 * 6.28, r: 3.6 + (i % 3) * .7, y: 1.5 + (i * .77) % 1.7, s: .1 + (i % 4) * .025, ha, f }; G.add(g); orbs.push(g); }
  // 4. 주술진
  const sg = T.tex(sigil()), ring = (r, y, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: sg, alphaMap: null, color: c, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, 1.75); m.renderOrder = 1; G.add(m); return m; };
  const r1 = ring(1.95, .03, '#39e0cc'), r2 = ring(1.2, .035, '#b46bff'); const ul = new THREE.PointLight('#35d8c6', 1.2, 5, 1.8); ul.position.set(0, .45, .75); scene.add(ul);
  // 5. 금줄에 매단 부적
  const tt = T.tex(T.talisman()), tm = new THREE.MeshStandardMaterial({ map: tt, side: THREE.DoubleSide, roughness: .85, emissive: '#ffffff', emissiveMap: tt, emissiveIntensity: .12 }), tg = surf(4, 12, (u, v) => V((u - .5) * .2, -v * .42, .018 * Math.sin(v * 4)), { uv: [1, 1] }); { const q = tg.attributes.uv; for (let i = 0; i < q.count; i++) q.setY(i, 1 - q.getY(i)); }
  const hung = []; const rope = new THREE.MeshStandardMaterial({ color: '#8d6a45', roughness: 1 });
  for (const [a, b, sag, n] of [[V(-4.2, 3.0, -1.55), V(4.2, 3.0, -1.55), .42, 13], [V(-4.2, 3.7, -1.5), V(-5.6, 2.7, 2.6), .35, 6], [V(4.2, 3.7, -1.5), V(5.6, 2.7, 2.6), .35, 6]]) {
    const at = (t) => a.clone().lerp(b, t).add(V(0, -sag * 4 * t * (1 - t), 0)), c = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => at(i / 13))); G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, .014, 6), rope));
    for (let i = 0; i < n; i++) { const t = (i + .6) / (n + .2), m = new THREE.Mesh(tg, tm); m.position.copy(at(t)); m.rotation.y = n < 10 ? (a.x < 0 ? 1.1 : -1.1) : (R() - .5) * .4; m.userData.s = R() * 6; m.scale.setScalar(.85 + R() * .3); G.add(m); hung.push(m); }
  }
  // 6. 의심하면 휘몰아치는 부적
  const K = small ? 16 : 30, storm = new THREE.InstancedMesh(tg, tm, K), sd = Array.from({ length: K }, () => [R() * 6.28, 2.2 + R() * 2.6, R() * 3.3, .5 + R() * .8, R() * 6]); storm.frustumCulled = false; G.add(storm); let whirl = 0;
  // 7. 붉은 꽃잎
  const L = small ? 24 : 46, pm = new THREE.MeshStandardMaterial({ color: '#d8405a', emissive: '#7a1026', emissiveIntensity: .7, side: THREE.DoubleSide, roughness: .6 }), pet = new THREE.InstancedMesh(surf(6, 6, (u, v) => { const w = Math.sin(Math.PI * Math.pow(v, .75)) * .034; return V((u - .5) * 2 * w, v * .085 - .04, .022 * (2 * u - 1) ** 2 + .015 * Math.sin(v * 3)); }), pm, L), pd = Array.from({ length: L }, () => [(R() - .5) * 11, R() * 5, -2.6 + R() * 6, R() * 6.28, .12 + R() * .16]); pet.frustumCulled = false; G.add(pet);
  // 8. 골목의 그림자들
  const lk = []; for (const [x, z, k, s] of [[-2.1, -5.4, 1, 0], [1.9, -6.6, 2, 2.1], [-4.6, -7.2, 0, 4], [5.2, -5.2, 0, 5.4], [.2, -8.4, 1, 3.1]]) {
    const g = new THREE.Group(), b = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.7), new THREE.MeshBasicMaterial({ map: T.tex(lurker(k)), transparent: true, depthWrite: false, fog: false })); b.position.y = 1.35; g.add(b); const es = []; for (const q of [-1, 1]) { const e = halo('#ff5a3c', .17, 1), c = halo('#fff0c0', .06, 1); e.position.set(q * .15, 2.0, .03); c.position.set(q * .15, 2.0, .04); g.add(e, c); es.push(e, c); } g.position.set(x, 0, z); g.userData = { s, b, es, z }; G.add(g); lk.push(g); }
  // 9. 의심의 파동
  const shock = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 90), new THREE.MeshBasicMaterial({ color: '#7dffee', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); shock.rotation.x = -Math.PI / 2; shock.position.set(0, .3, 0); shock.visible = false; G.add(shock); const shock2 = shock.clone(); shock2.material = shock.material.clone(); shock2.material.color.set('#a45cff'); G.add(shock2);
  let was = 0;
  return { size: fm.uniforms.h, shake: 0, update(t, dt, dark, want, still) {
    dk.value = dark; if (want && !was && !still) { wave.value = 0; whirl = 1; } was = want; wave.value = Math.min(9, wave.value + dt * 4.2); this.shake = wave.value < 2.2 ? (1 - wave.value / 2.2) * .03 : 0;
    const w = wave.value; shock.visible = shock2.visible = w < 8; shock.scale.setScalar(.4 + w); shock2.scale.setScalar(Math.max(.01, w * .8)); shock.material.opacity = .8 * (1 - w / 8) ** 2; shock2.material.opacity = .6 * (1 - w / 8) ** 2;
    const pulse = .5 + .5 * Math.sin(t * 1.1); r1.rotation.z = t * .07; r2.rotation.z = -t * .12; r1.material.opacity = .2 + .12 * pulse + dark * .5; r2.material.opacity = .2 + .1 * (1 - pulse) + dark * .45; ul.intensity = .9 + pulse * .5 + dark * 2.6;
    for (const g of orbs) { const u = g.userData, a = u.a + t * u.s; if (u.side) g.position.set(u.side * (4.15 + Math.sin(t * .5) * .25), 1.5 + Math.sin(t * .7 + u.a) * .45, -.5 + Math.cos(t * .43) * .3); else g.position.set(Math.sin(a) * u.r, u.y + .5 + Math.sin(t * .8 + u.a * 3) * .35, -1.75 + Math.cos(a) * .75); /* 얼굴을 가리지 않게 상인들 뒤와 양옆으로만 */ u.ha.material.opacity = (.34 + .1 * Math.sin(t * 5 + u.a)) * (1 + dark * .5); }
    for (const m of hung) { m.rotation.x = still ? 0 : Math.sin(t * 1.3 + m.userData.s) * .16 + Math.sin(t * 9 + m.userData.s) * .12 * dark; m.rotation.z = still ? 0 : Math.sin(t * .9 + m.userData.s * 2) * .08; } tm.emissiveIntensity = .12 + dark * .5;
    whirl = Math.max(want ? .55 : 0, whirl - dt * .28); if (still) whirl = 0; storm.visible = whirl > .01 && dark > .02;
    if (storm.visible) for (let i = 0; i < K; i++) { const [a, r, y, s, p] = sd[i], q = a + t * s * .75, e = Math.min(1, dark * 1.4); o.position.set(Math.sin(q) * r * 1.2, .5 + (y + t * .2 * s) % 3.4, Math.cos(q) * r - .2); o.rotation.set(Math.sin(t * 2 + p) * .7, q + 1.57, Math.cos(t * 1.6 + p) * .8); o.scale.setScalar(e * .72); o.updateMatrix(); storm.setMatrixAt(i, o.matrix); } storm.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < L; i++) { const [x, y, z, p, s] = pd[i], yy = 4.8 - (y + t * s * 1.6) % 4.8; o.position.set(x + Math.sin(t * .7 + p) * .5, yy, z + Math.cos(t * .5 + p * 2) * .3); o.rotation.set(t * s * 7 + p, t * s * 4, p + t); o.scale.setScalar(Math.min(1, yy * 3, (4.8 - yy) * 3)); o.updateMatrix(); pet.setMatrixAt(i, o.matrix); } pet.instanceMatrix.needsUpdate = true;
    for (const g of lk) { const u = g.userData, v = T.smooth01(.15, .75, Math.sin(t * .23 + u.s)), k = Math.max(v, dark); u.b.material.opacity = k * .92; const bl = Math.sin(t * .8 + u.s * 5) > .97 ? .1 : 1; for (const e of u.es) { e.material.opacity = k * (.55 + dark * .45); e.scale.y = e.scale.x * bl; } g.position.z = u.z + dark * 1.5; }
  } };
}
