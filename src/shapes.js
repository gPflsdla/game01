// 도면 치수로 만드는 곡면들. 도면 1px = 0.005, 바닥 y=600이 0
import * as THREE from 'three';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const px = (x, y, z = 0) => V((x - 200) / 200, (600 - y) / 200, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// f(u,v) -> Vector3 로 격자 곡면을 만든다. closed면 u의 처음과 끝을 이어 붙인다
export function surf(nu, nv, f, { closed = false, uv = [1, 1], flip = false, extra } = {}) {
  const P = [], U = [], I = [], X = {};
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(closed && i === nu ? 0 : u, v); P.push(p.x, p.y, p.z); U.push(u * uv[0], v * uv[1]);
    if (extra) { const e = extra(u, v, p); for (const k in e) (X[k] ??= []).push(...e[k]); }
  }
  const w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  for (const k in X) g.setAttribute(k, new THREE.Float32BufferAttribute(X[k], X[k].length / (P.length / 3)));
  g.computeVertexNormals();
  if (closed) { const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu, n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
  return g;
}

// 찹쌀떡 머리: 옆으로 넓고 볼이 아래쪽에 있는 둥근 덩어리
const A = .775, BT = .665, BB = .56, C = .64, PW = 2.35; export const CY = 1.76;
export function head(d, k = 1) {
  const b = d.y > 0 ? BT : BB;
  const r = Math.pow(Math.abs(d.x / A) ** PW + Math.abs(d.y / b) ** PW + Math.abs(d.z / C) ** PW, -1 / PW) * k;
  return V(d.x * r, CY + d.y * r, d.z * r);
}
export const polar = (phi, th) => V(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi));
const SNOUT = { fox: [.27, .17, .13], rabbit: [.07, .16, .13], cat: [.075, .16, .12], owl: [.03, .2, .2] };
export function maskPoint(kind, phi, th) {
  const p = head(polar(phi, th)), [h, sx, sy] = SNOUT[kind];
  p.z += .055 + h * Math.exp(-((p.x / sx) ** 2) - (((p.y - 1.5) / sy) ** 2)); return p;
}
export function maskZ(kind, x, y) {
  const b = y > CY ? BT : BB, [h, sx, sy] = SNOUT[kind];
  return C * Math.pow(Math.max(0, 1 - Math.abs(x / A) ** PW - Math.abs((y - CY) / b) ** PW), 1 / PW) + .055 + h * Math.exp(-((x / sx) ** 2) - (((y - 1.5) / sy) ** 2));
}

// 옷자락: az는 정면에서 잰 각도. 아래로 갈수록 주름이 깊어진다
export const TOP = 1.3, HEM = .2;
export function robe(az, y, out = 0) {
  const t = Math.min(1, Math.max(0, (TOP - y) / (TOP - HEM))), w = .2 + .37 * Math.pow(t, .74);
  const f = Math.pow(t, 1.7) * (.026 * Math.sin(az * 9 + 1.2) + .014 * Math.sin(az * 17 + 3 + t * 2) + .008 * Math.sin(az * 5 - t * 4));
  const r = w + f + out; return V(Math.sin(az) * r, y, Math.cos(az) * r * .8);
}

// 곡선을 따라가는 납작한 띠 (깃, 끈, 매듭)
export function ribbon(at, normalAt, width, n = 60, uv = [8, 1], crown = .012) {
  const p = [], q = []; for (let i = 0; i <= n; i++) p.push(at(i / n));
  for (let i = 0; i <= n; i++) { const t = p[Math.min(n, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(), m = normalAt(i / n, p[i]).normalize(); q.push([t.cross(m).normalize(), m]); }
  return surf(n, 6, (u, v) => { const i = Math.round(u * n), w = typeof width === 'function' ? width(u) : width, s = v * 2 - 1; return p[i].clone().addScaledVector(q[i][0], s * w / 2).addScaledVector(q[i][1], crown * (1 - s * s)); }, { uv });
}

// 굵기가 변하는 관. shape(각도, t)로 단면을 바꿀 수 있다
export function tube(points, radius, { nu = 28, nv = 60, uv = [2, 3], shape, cap = true, extra, range = [0, 1], out = 0, close = 0, up = false } = {}) {
  const c = new THREE.CatmullRomCurve3(points), fr = [];
  let n = V(0, 1, 0);
  for (let i = 0; i <= nv; i++) { const t = c.getTangentAt(i / nv); if (up) n = V(0, 1, 0); n = n.clone().addScaledVector(t, -n.dot(t)).normalize(); fr.push([c.getPointAt(i / nv), n, t.clone().cross(n)]); }
  // range: 관의 일부만, out: 겉으로 띄우기, close: 끝을 가운데로 오므려 막기
  return surf(nu, range[1] - range[0] < 1 ? 8 : nv, (u, q) => {
    const v = close ? range[1] : range[0] + (range[1] - range[0]) * q;
    const [p, a, b] = fr[Math.round(v * nv)], th = u * Math.PI * 2; let r = (radius(v) + out) * (close ? 1 - q : 1); if (cap) r *= Math.sqrt(Math.max(0, Math.min(1, v * 14, (1 - v) * 14))) || .001;
    const k = shape ? shape(th, v) : 1; return p.clone().addScaledVector(a, Math.cos(th) * r * k).addScaledVector(b, Math.sin(th) * r * k);
  }, { closed: true, uv, extra });
}
