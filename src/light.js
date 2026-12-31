// 같은 그림을 덜 계산하고 그린다.
// 1) 움직이지 않는 가게는 원래 화질로 한 번 그려 두고 다시 쓴다
// 2) 상인과 등불은 매번 아주 조금씩 어긋나게 그려 겹친다. 여러 장이 쌓여 가장자리가 매끈해진다
// 카메라가 움직이는 동안은 원래 방식으로 모두 그린다
import * as THREE from 'three';
import { furCut } from './fur.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
const STILL = 1, AIR = 2; // 0: 움직이는 것, 1: 가만히 있는 가게, 2: 안개와 불빛처럼 비치는 것
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
// 계산이 깨진 점(NaN)은 겹치거나 빛이 번질 때 화면 전체로 퍼지므로 여기서 거른다
const BAD = 'bool bad(vec4 c){ uvec3 e = floatBitsToUint(c.rgb) & 0x7f800000u; return e.r == 0x7f800000u || e.g == 0x7f800000u || e.b == 0x7f800000u; }'; // isnan은 일부 인텔 그래픽에서 듣지 않아 비트로 직접 본다
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export class ScenePass extends Pass {
  constructor(S, cam, statics, air) {
    super(); Object.assign(this, { S, cam, needsSwap: false, cache: false, stale: true, w: 4, h: 4, n: 0, full: null });
    for (const o of statics) o.layers.set(STILL); for (const o of air) o.layers.set(AIR); S.traverse((o) => { if (o.isLight) o.layers.enableAll(); });
    const mat = (fragmentShader, uniforms, o) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, toneMapped: false, fog: false, ...o });
    this.copy = mat(BAD + 'uniform sampler2D c; uniform highp sampler2D d; varying vec2 u; void main(){ vec4 x = texture2D(c, u); if (bad(x)) x = vec4(0., 0., 0., 1.); gl_FragColor = x; gl_FragDepth = texture2D(d, u).r; }', { c: { value: null }, d: { value: null } }, { depthFunc: THREE.AlwaysDepth });
    this.mix = mat(BAD + 'uniform sampler2D a, b; uniform float k; varying vec2 u; void main(){ vec4 x = texture2D(a, u), y = texture2D(b, u); if (bad(y)) y = x; if (bad(x)) x = y; if (bad(x)) x = y = vec4(0., 0., 0., 1.); gl_FragColor = mix(x, y, k); }', { a: { value: null }, b: { value: null }, k: { value: 1 } }, { depthTest: false, depthWrite: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.copy); this.quad.frustumCulled = false; this.flat = new THREE.Scene(); this.flat.add(this.quad); this.eye = new THREE.Camera();
  }
  setSize(w, h) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.stale = true; for (const k of ['full', 'now', 'old', 'sum']) { this[k]?.dispose(); this[k] = null; } }
  make() {
    const o = { type: THREE.HalfFloatType }, z = () => new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType), rt = (p) => new THREE.WebGLRenderTarget(this.w, this.h, { ...o, ...p });
    this.full = rt({ samples: 4, depthTexture: z() }); this.now = rt({ depthTexture: z() }); this.old = rt({ depthBuffer: false }); this.sum = rt({ depthBuffer: false });
  }
  blit(R, to, m, set) { for (const k in set) m.uniforms[k].value = set[k]; this.quad.material = m; R.setRenderTarget(to); R.render(this.flat, this.eye); }
  render(R, write, read) {
    const { S, cam } = this, ac = R.autoClear, bg = S.background; R.autoClear = false; if (!this.full) this.make();
    if (!this.cache) { cam.layers.enableAll(); R.setRenderTarget(this.full); R.clear(); R.render(S, cam); this.stale = true; this.blit(R, read, this.copy, { c: this.full.texture, d: this.full.depthTexture }); }
    else {
      if (this.stale) { cam.layers.enableAll(); R.shadowMap.needsUpdate = true; R.setRenderTarget(this.full); R.clear(); R.render(S, cam); /* 상인의 그림자까지 만든 다음 가게만 담는다 */ cam.layers.set(STILL); R.clear(); R.render(S, cam); this.stale = false; this.n = 0; }
      const P = cam.projectionMatrix.elements, p8 = P[8], p9 = P[9], i = this.n % 16 + 1; P[8] += (halton(i, 2) - .5) * 2 / this.w; P[9] += (halton(i, 3) - .5) * 2 / this.h;
      this.blit(R, this.now, this.copy, { c: this.full.texture, d: this.full.depthTexture }); S.background = null; cam.layers.set(0); furCut.value = .5; R.render(S, cam); furCut.value = .04; P[8] = p8; P[9] = p9;
      this.blit(R, this.sum, this.mix, { a: this.old.texture, b: this.now.texture, k: Math.max(.16, 1 / (this.n + 1)) }); [this.old, this.sum] = [this.sum, this.old]; this.n++;
      this.blit(R, read, this.copy, { c: this.old.texture, d: this.now.depthTexture }); cam.layers.set(AIR); R.render(S, cam);
    }
    S.background = bg; cam.layers.enableAll(); R.autoClear = ac;
  }
}
