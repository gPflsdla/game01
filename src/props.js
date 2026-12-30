// 등불, 불꽃, 엽전처럼 장면과 상인이 함께 쓰는 소품
import * as THREE from 'three';
import * as T from './textures.js';
import { V, surf, tube } from './shapes.js';
export const time = { value: 0 };
export const glowTex = T.tex(T.glow());
export const gold = new THREE.MeshPhysicalMaterial({ color: '#e0a63f', metalness: 1, roughness: .27, clearcoat: .4, clearcoatRoughness: .3, envMapIntensity: 3.2, emissive: '#6a3a08', emissiveIntensity: .35 });
export const lacquer = (c = '#3a0d14') => new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: 1.2 });

export function halo(color, size, k = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: k, fog: false })); s.scale.setScalar(size); s.userData.k = k; return s;
}
// 늘 카메라를 보는 일렁이는 불꽃
export function flame(size, inner, outer, seed = 0) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: time, k: { value: 1 }, z: { value: size }, a: { value: new THREE.Color(inner) }, b: { value: new THREE.Color(outer) }, s: { value: seed } },
    vertexShader: 'uniform float z;varying vec2 q;void main(){q=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform float t,k,s;uniform vec3 a,b;varying vec2 q;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 p=q*2.-1.;float y=q.y;p.x+=(n(vec2(p.x*2.+s,y*3.-t*2.4))-.5)*y*1.1;p.y+=(n(vec2(p.x*3.,y*2.-t*3.+s))-.5)*.25;float w=.52*sqrt(max(0.,1.-pow(abs((p.y+.35)/(p.y>-.35?1.25:.6)),1.6)))*(p.y>-.35?1.-(p.y+.35)*.55:1.);float d=w>0.?1.-abs(p.x)/w:-1.;float al=smoothstep(0.,.5,d);vec3 c=mix(b,a,smoothstep(.15,.85,d)*(1.-y*.5));gl_FragColor=vec4(c*al*k*1.6,al*k);}`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.35), m); o.frustumCulled = false; return o;
}

const marks = {
  moon: (g) => { g.beginPath(); g.arc(0, 0, 74, .5, 5.2); g.arc(26, -14, 58, 4.8, .9, true); g.fill(); },
  mask: (g) => { g.lineWidth = 9; g.beginPath(); g.ellipse(0, 12, 66, 56, 0, 0, 7); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 56, -16); g.lineTo(s * 58, -84); g.lineTo(s * 18, -40); g.fill(); g.beginPath(); g.ellipse(s * 24, 14, 7, 10, 0, 0, 7); g.fill(); } },
  cloud: (g) => { g.lineWidth = 9; g.lineCap = 'round'; for (const [x, y, r] of [[-44, 10, 30], [0, -14, 40], [46, 10, 30]]) { g.beginPath(); for (let t = 0; t < 10; t += .2) g.lineTo(x + Math.cos(t) * r * (1 - t / 11), y + Math.sin(t) * r * (1 - t / 11)); g.stroke(); } },
};
const papers = {};
export function lantern({ r = .3, h = .62, tone = 'warm', mark = 'moon', seed = 1 } = {}) {
  const key = tone + mark, ghost = tone === 'ghost';
  papers[key] ??= T.tex(T.paper(ghost ? { base: '#2f9f9a', hot: '#c9fff2', edge: '#0f4350', mark: null } : { mark: marks[mark] }));
  const G = new THREE.Group(), U = { uK: { value: 1 } };
  const mat = new THREE.MeshPhysicalMaterial({ map: papers[key], emissiveMap: papers[key], emissive: '#fff', emissiveIntensity: ghost ? .8 : .95, roughness: .72, sheen: .4, sheenColor: new THREE.Color('#ffd9a0'), side: THREE.DoubleSide, transparent: ghost, opacity: ghost ? .82 : 1 });
  // 종이 한가운데가 더 밝고, 안쪽 불꽃을 따라 밝은 자리가 움직인다
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uT: time }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK,uT;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float fc=pow(clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),1.6); float wob=sin(uT*7.+${seed.toFixed(1)})*.03+sin(uT*11.3+${(seed * 2.3).toFixed(1)})*.02; totalEmissiveRadiance*=uK*(.24+1.15*fc*exp(-pow((vEmissiveMapUv.y-.42-wob)*2.1,2.)));`); };
  mat.customProgramCacheKey = () => 'paper' + seed;
  const prof = (v) => r * (.44 + .56 * Math.pow(Math.sin(Math.PI * (.12 + v * .76)), .72)) * (1 + .018 * Math.abs(Math.sin(v * Math.PI * 14)));
  const body = new THREE.Mesh(surf(56, 84, (u, v) => { const a = u * 6.2832, q = prof(v); return V(Math.sin(a) * q, (v - .5) * h, Math.cos(a) * q); }, { closed: true }), mat); G.add(body);
  const lac = lacquer(ghost ? '#2b0f1c' : '#42100f');
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * .5, r * .56, h * .09, 36), lac); c.position.y = s * h * .52; if (s < 0) c.rotation.x = Math.PI; G.add(c);
    const t = new THREE.Mesh(new THREE.TorusGeometry(r * .55, r * .035, 10, 40), gold); t.rotation.x = Math.PI / 2; t.position.y = s * h * .485; G.add(t);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .13, r * .03, 8, 20), gold); ring.position.y = h * .6; G.add(ring);
  // 비단실 술
  const cord = new THREE.MeshPhysicalMaterial({ color: '#b3202a', roughness: .5, sheen: 1, sheenColor: new THREE.Color('#ff8b80'), sheenRoughness: .3 }), tas = new THREE.Group(); tas.position.y = -h * .56;
  const bead = new THREE.Mesh(new THREE.SphereGeometry(r * .12, 18, 14), gold); bead.position.y = -r * .16; tas.add(bead);
  const th = new THREE.InstancedMesh(new THREE.CylinderGeometry(r * .012, r * .016, r * 1.25, 4), cord, 46), M = new THREE.Matrix4(), R = T.rng(seed * 7 + 3);
  for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r * .11; M.makeRotationFromEuler(new THREE.Euler(Math.sin(a) * d * .6 / r, 0, -Math.cos(a) * d * .6 / r)); M.setPosition(Math.cos(a) * d, -r * .88 + R() * r * .05, Math.sin(a) * d); th.setMatrixAt(i, M); } tas.add(th); G.add(tas);
  const fl = flame(r * (ghost ? 1.35 : 1.0), ghost ? '#eafffb' : '#fff3c4', ghost ? '#2fd8c4' : '#ff7a1f', seed); fl.position.y = -h * .06; fl.renderOrder = 3; if (!ghost) fl.material.depthTest = false; fl.material.uniforms.k.value = ghost ? 1 : .32; G.add(fl);
  const ha = halo(ghost ? '#37cfc0' : '#ff8a34', r * (ghost ? 4.4 : 5.6), ghost ? .26 : .26); G.add(ha);
  if (ghost) for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(r * .07, 12, 10), new THREE.MeshBasicMaterial({ color: '#04201f' })); e.scale.y = 1.4; e.position.set(s * r * .19, -h * .11, r * .985); G.add(e); }
  let lit = 1;
  G.userData = { tas, set(k, t) { lit = k; const f = .9 + .07 * Math.sin(t * 9 + seed * 5) + .05 * Math.sin(t * 23 + seed) + .05 * Math.sin(t * 3.1 + seed * 2); U.uK.value = k * f; ha.material.opacity = ha.userData.k * k * f; fl.material.uniforms.k.value = (ghost ? 1 : .32) * k; tas.rotation.z = Math.sin(t * 1.4 + seed) * .09; return k * f; } };
  return G;
}

export function coin(r = .12) { // 가운데 네모 구멍이 뚫린 엽전
  const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2); const q = r * .27, h = new THREE.Path(); h.moveTo(-q, -q); h.lineTo(-q, q); h.lineTo(q, q); h.lineTo(q, -q); h.closePath(); s.holes.push(h);
  const G = new THREE.Group(), g = new THREE.ExtrudeGeometry(s, { depth: r * .09, bevelEnabled: true, bevelSize: r * .035, bevelThickness: r * .035, bevelSegments: 2, curveSegments: 40 }); g.translate(0, 0, -r * .045);
  const m = new THREE.Mesh(g, gold); m.castShadow = true; G.add(m);
  for (const [d, t] of [[r * .9, r * .055], [r * .43, r * .035]]) for (const z of [-1, 1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(d, t, 8, d > r * .6 ? 44 : 4), gold); if (d < r * .6) o.rotation.z = Math.PI / 4; o.position.z = z * r * .08; G.add(o); }
  for (const z of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, o = new THREE.Mesh(new THREE.BoxGeometry(r * .2, r * .055, r * .05), gold); o.position.set(Math.cos(a) * r * .65, Math.sin(a) * r * .65, z * r * .08); G.add(o); const p = o.clone(); p.rotation.z = Math.PI / 2; p.scale.x = .8; G.add(p); }
  return G;
}
