// 이미지 파일 없이 코드로 그리는 재질들: 실크 문양, 한지, 나무, 깃털, 가면 얼굴
import * as THREE from 'three';

export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export const smooth01 = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d', { willReadFrequently: true }), w, h); return c;
}
export function tex(c, { srgb = true, repeat, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = aniso; return t;
}

// 높이 배열 -> 노멀맵 (가장자리가 이어지게)
function normalFrom(H, n, k) {
  return canvas(n, n, (g) => {
    const im = g.createImageData(n, n), d = im.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * k;
      const dy = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * k;
      const l = 1 / Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
      d[i] = (-dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
}

// ---------- 전통 문양: 타일 하나에 그리는 흰 무늬 ----------
const MOTIF = {
  cloud(g, n) { // 여우: 꼬리가 흐르는 구름문
    const c = (x, y, s, f) => {
      g.save(); g.translate(x, y); g.scale(s * f, s); g.lineWidth = 5;
      g.beginPath(); for (let t = 0; t < 11; t += .15) { const q = 4 + t * 2.9; g.lineTo(Math.cos(t) * q, Math.sin(t) * q); } g.bezierCurveTo(30, 34, 62, 20, 104, 32); g.stroke();
      g.beginPath(); g.moveTo(-22, 32); g.bezierCurveTo(14, 58, 52, 34, 88, 48); g.stroke(); g.beginPath(); g.moveTo(30, -18); g.bezierCurveTo(52, -28, 62, 2, 92, 10); g.stroke(); g.restore();
    };
    c(n * .2, n * .24, n / 330, 1); c(n * .8, n * .74, n / 330, -1);
  },
  plum(g, n) { // 토끼: 매화문
    const f = (x, y, s) => {
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57; g.beginPath(); g.arc(x + Math.cos(a) * s * .62, y + Math.sin(a) * s * .62, s * .48, 0, 7); g.fill(); }
      g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x, y, s * .3, 0, 7); g.fill(); g.lineWidth = s * .08;
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57 + .628; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * s * 1.1, y + Math.sin(a) * s * 1.1); g.stroke(); } g.restore();
      g.beginPath(); g.arc(x, y, s * .15, 0, 7); g.fill();
    };
    f(n * .26, n * .27, n * .13); f(n * .75, n * .74, n * .13); f(n * .74, n * .24, n * .055); f(n * .25, n * .76, n * .055);
    g.lineWidth = n * .009; g.beginPath(); g.moveTo(n * .4, n * .36); g.quadraticCurveTo(n * .6, n * .4, n * .7, n * .28); g.moveTo(n * .62, n * .66); g.quadraticCurveTo(n * .42, n * .62, n * .3, n * .72); g.stroke();
  },
  coin(g, n) { // 고양이: 엽전이 맞물린 칠보문
    g.lineWidth = n * .014; const r = n * .25;
    for (let i = -1; i < 4; i++) for (let j = -1; j < 4; j++) { g.beginPath(); g.arc(i * r * 1.0 * 2 * .5, j * r, r * .707, 0, 7); g.stroke(); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) g.fillRect(i * r - n * .022, j * r - n * .022, n * .044, n * .044);
  },
  fan(g, n) { // 부엉이: 물결 비늘문
    const r = n / 4; g.lineWidth = n * .01;
    for (let j = -1; j < 10; j++) for (let i = -1; i < 6; i++) {
      const x = i * r + (j % 2 ? r / 2 : 0), y = j * r / 2;
      for (const k of [.48, .34, .2]) { g.beginPath(); g.arc(x, y, r * k, 0, Math.PI); g.stroke(); }
    }
  },
  dot(g, n) { for (const [x, y] of [[.25, .25], [.75, .75]]) { g.beginPath(); g.arc(n * x, n * y, n * .075, 0, 7); g.fill(); } },
  key(g, n) { // 금실 띠: 번개문
    g.lineWidth = n * .05; const k = n / 2;
    for (let i = 0; i < 2; i++) { const x = i * k; g.beginPath(); for (const [a, b] of [[.05, .82], [.05, .18], [.85, .18], [.85, .7], [.3, .7], [.3, .42], [.6, .42]]) g.lineTo(x + a * k, b * n); g.stroke(); }
    g.fillRect(0, 0, n, n * .05); g.fillRect(0, n * .95, n, n * .05);
  },
};

// 실크: 경사와 위사의 결 + 문양 부분만 매끈하게 짜인 다마스크
export function silk({ color, tint, motif, n = 512, repeat = [4, 2], relief = 1, gold = 0, patternMix = .3 }) {
  const mask = canvas(n, n, (g) => { g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; if (motif !== 'cloud') return MOTIF[motif](g, n);
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.save(); g.translate(ox, oy); MOTIF.cloud(g, n); g.restore(); } });
  const M = mask.getContext('2d').getImageData(0, 0, n, n).data, R = rng(motif.length * 991 + n);
  const H = new Float32Array(n * n), row = [], col = [];
  for (let i = 0; i < n; i++) { row.push(R()); col.push(R()); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const m = M[(y * n + x) * 4 + 3] / 255;
    const warp = Math.sin(x * Math.PI / 1.5) * .5, weft = Math.sin(y * Math.PI / 2) * .5;
    H[y * n + x] = m * 1.5 + (m > .5 ? warp * .3 : weft * .34) + (row[y] - .5) * .5 + (col[x] - .5) * .24 + (R() - .5) * .12;
  }
  const a = new THREE.Color(color), b = new THREE.Color(tint);
  const map = canvas(n, n, (g) => {
    const im = g.createImageData(n, n), c = new THREE.Color();
    for (let i = 0; i < n * n; i++) {
      const m = M[i * 4 + 3] / 255, y = i / n | 0, x = i % n;
      c.copy(a).lerp(b, m * patternMix).multiplyScalar(.93 + row[y] * .1 + col[x] * .05); c.convertLinearToSRGB();
      im.data[i * 4] = c.r * 255; im.data[i * 4 + 1] = c.g * 255; im.data[i * 4 + 2] = c.b * 255; im.data[i * 4 + 3] = 255;
    } g.putImageData(im, 0, 0);
  });
  const rough = canvas(n, n, (g) => {
    const im = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const m = M[i * 4 + 3] / 255; im.data[i * 4] = 255; im.data[i * 4 + 1] = (.62 - m * .3 + (row[i / n | 0] - .5) * .1) * 255; im.data[i * 4 + 2] = m * gold * 255; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
  });
  const rm = tex(rough, { srgb: false, repeat });
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex(map, { repeat }), normalMap: tex(normalFrom(H, n, .55 * relief), { srgb: false, repeat }), normalScale: new THREE.Vector2(.55, .55),
    roughnessMap: rm, roughness: .74, metalnessMap: gold ? rm : null, metalness: gold ? 1 : 0,
    sheen: 1, sheenColor: b.clone().lerp(new THREE.Color('#fff'), .3).multiplyScalar(.6), sheenRoughness: .32, anisotropy: .75, anisotropyRotation: Math.PI / 2,
    specularIntensity: 1, side: THREE.DoubleSide, envMapIntensity: 1.9,
  });
  // 결이 거의 0인 자리에서 튀는 빛을 막고, 비스듬히 볼 때 다른 색 실이 비치게 한다
  const U = { uShot: { value: b.clone() } };
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uShot;').replace('#include <color_fragment>', `#include <color_fragment>
    float sv=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.rgb=mix(diffuseColor.rgb,uShot*.7,smoothstep(.35,1.,sv)*.38);`).replace('#include <opaque_fragment>', `outgoingLight=clamp(outgoingLight,vec3(0.),vec3(3.5)); if(!(outgoingLight.r>=0.)) outgoingLight=vec3(0.);
    #include <opaque_fragment>`); };
  return mat;
}

// 한지: 닥나무 섬유가 비치는 등불 종이. 대나무 살은 어두운 줄로
export function paper({ base = '#ff9b3d', hot = '#fff0b8', edge = '#c43f14', ribs = 14, mark }) {
  const W = 1024, H = 512, R = rng(77);
  return canvas(W, H, (g) => {
    const v = g.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, edge); v.addColorStop(.22, base); v.addColorStop(.6, hot); v.addColorStop(.82, base); v.addColorStop(1, edge);
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { // 섬유
      const x = R() * W, y = R() * H, a = R() * 6.28, l = 8 + R() * 46;
      g.strokeStyle = R() < .55 ? `rgba(255,250,220,${.06 + R() * .2})` : `rgba(110,30,0,${.05 + R() * .16})`; g.lineWidth = .5 + R() * 1.3;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + R() * 12, y + Math.sin(a) * l * .5 + R() * 12, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    for (let i = 0; i < 90; i++) { const x = R() * W, y = R() * H, r = 20 + R() * 70, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, R() < .5 ? 'rgba(255,245,200,.10)' : 'rgba(120,30,0,.10)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 1; i < ribs; i++) { const y = i / ribs * H; g.fillStyle = 'rgba(70,18,0,.55)'; g.fillRect(0, y - 1.6, W, 3.2); g.fillStyle = 'rgba(255,240,190,.28)'; g.fillRect(0, y + 1.6, W, 2.4); }
    if (mark) for (const x of [W * .25, W * .75]) { g.save(); g.translate(x, H * .52); g.fillStyle = g.strokeStyle = 'rgba(92,14,8,.82)'; mark(g); g.restore(); }
  });
}

export function wood(dark = '#1b0f12', light = '#4a2a22', seed = 5) {
  const R = rng(seed);
  return canvas(512, 512, (g, w, h) => {
    g.fillStyle = dark; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { const y = R() * h, a = R() * 9; g.strokeStyle = light; g.globalAlpha = .04 + R() * .22; g.lineWidth = .5 + R() * 2; g.beginPath(); for (let x = -8; x <= w + 8; x += 16) g.lineTo(x, y + Math.sin(x / w * 6.283 + a) * 5 + Math.sin(x / w * 12.566 + a * 2) * 3); g.stroke(); }
  });
}

export function stone() {
  const n = 1024, R = rng(12), H = new Float32Array(n * n);
  const c = canvas(n, n, (g) => {
    g.fillStyle = '#14101f'; g.fillRect(0, 0, n, n); const s = n / 6;
    for (let j = 0; j < 6; j++) for (let i = -1; i < 6; i++) {
      const x = i * s * 1 + (j % 2 ? s / 2 : 0), y = j * s, t = 38 + R() * 26, p = 4 + R() * 4;
      for (const ox of [0, n]) { g.fillStyle = `rgb(${t + 6},${t},${t + 20})`; g.beginPath(); g.roundRect(x + p + (i < 0 ? ox : 0), y + p, s - p * 2, s - p * 2, 14); g.fill(); }
    }
    for (let i = 0; i < 26000; i++) { g.fillStyle = R() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.09)'; const r = R() * 3; g.fillRect(R() * n, R() * n, r, r); }
  });
  const d = c.getContext('2d').getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) H[i] = d[i * 4] / 40;
  const rough = canvas(n, n, (g) => { g.fillStyle = '#00b400'; g.fillRect(0, 0, n, n); for (let i = 0; i < 26; i++) { const x = R() * n, y = R() * n, r = 60 + R() * 170; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, 'rgba(0,62,0,.9)'); q.addColorStop(.6, 'rgba(0,74,0,.6)'); q.addColorStop(1, 'rgba(0,60,0,0)'); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } });
  return { map: c, normal: normalFrom(H, n, 1.4), rough };
}

export function feather() {
  const R = rng(31);
  return canvas(128, 256, (g, w, h) => {
    g.translate(w / 2, 0);
    for (let i = 0; i < 230; i++) for (const s of [-1, 1]) {
      const t = i / 230, y = 8 + t * 236, half = Math.sin(Math.min(1, t * 1.35 + .16) * Math.PI * .5) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 5))) * 56;
      const band = Math.sin(t * 24) > .5 ? .86 : 1, k = (.62 + R() * .5) * band * (.8 + t * .35); g.strokeStyle = `rgb(${150 * k},${108 * k},${78 * k})`; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(0, y - 8); g.quadraticCurveTo(s * half * .6, y - 4, s * half * (.93 + R() * .09), y + 10 * R() + 4); g.stroke();
    }
    g.strokeStyle = '#e9cfa4'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 236); g.stroke();
  });
}

export function horsehair() { // 갓: 말총을 엮은 반투명 그물
  return canvas(256, 256, (g, n) => { g.strokeStyle = '#fff'; g.lineWidth = 2.1; for (let i = -n; i < n * 2; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + n, n); g.moveTo(i + n, 0); g.lineTo(i, n); g.stroke(); } for (let i = 0; i < n; i += 16) { g.beginPath(); g.moveTo(0, i); g.lineTo(n, i); g.stroke(); } });
}

export function talisman() {
  const R = rng(4);
  return canvas(256, 540, (g, w, h) => {
    g.fillStyle = '#eec45e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.strokeStyle = R() < .5 ? 'rgba(255,240,180,.28)' : 'rgba(130,70,10,.16)'; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.lineTo(x + R() * 40 - 20, y + R() * 40 - 20); g.stroke(); }
    g.strokeStyle = '#a81c18'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeRect(18, 18, w - 36, h - 36); g.lineWidth = 15;
    const L = (...p) => { g.beginPath(); p.forEach((q) => g.lineTo(...q)); g.stroke(); };
    L([70, 78], [186, 78]); L([128, 50], [128, 180]); L([80, 128], [176, 128]); g.beginPath(); g.arc(128, 216, 38, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 216, 7, 0, 7); g.stroke();
    L([66, 290], [190, 290], [78, 340], [186, 352], [84, 402], [180, 414], [128, 486]);
  });
}

// ---------- 가면 얼굴. 좌표는 도면 그대로(400x640), 빨강 채널 하나는 털 길이 ----------
export function face(kind) {
  const S = 3, W = 300, X0 = 50, Y0 = 100, size = W * S; // 도면의 (50,100)~(350,400)
  const set = (g) => { g.setTransform(S, 0, 0, S, -X0 * S, -Y0 * S); };
  const E = (g, x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const soft = (g, x, y, r, c, sy = 1) => { g.save(); g.translate(x, y); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, c); q.addColorStop(.55, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
  const base = { fox: '#c65a20', rabbit: '#fdeae8', cat: '#cdbfee', owl: '#b9824c' }[kind];
  const col = canvas(size, size, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, size, size); set(g); g.lineCap = 'round';
    if (kind === 'owl') { g.fillStyle = '#fbeed2'; g.filter = `blur(${S * 2.4}px)`; g.fill(new Path2D('M200 214C180 188 130 186 108 222C88 262 104 322 150 330C176 334 192 326 200 318C208 326 224 334 250 330C296 322 312 262 292 222C270 186 220 188 200 214Z')); g.filter = 'none'; }
    const cheeks = { fox: [104, 21], rabbit: [106, 24], cat: [116, 18], owl: [116, 18] }[kind];
    for (const x of [cheeks[0], 400 - cheeks[0]]) soft(g, x, 304, cheeks[1], kind === 'rabbit' ? '#ee8c9d' : kind === 'fox' ? '#d8372c' : '#f0958c', .72);
    if (kind === 'fox') { g.fillStyle = '#ffe9c9'; g.fill(new Path2D('M200 146C185 166 189 184 200 198C211 184 215 166 200 146Z')); E(g, 150, 226, 11, 7.5, '#ffe9c9'); E(g, 250, 226, 11, 7.5, '#ffe9c9'); }
    if (kind === 'cat') { g.strokeStyle = '#5a4192'; g.lineWidth = 8; for (const [x, a, b] of [[200, 146, 182], [181, 151, 172], [219, 151, 172]]) { g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.stroke(); } }
    if (kind === 'owl') {
      g.fillStyle = '#5b3b28'; for (const m of [1, -1]) { g.save(); if (m < 0) { g.translate(400, 0); g.scale(-1, 1); } g.fill(new Path2D('M178 200C160 186 134 189 114 205C136 211 158 212 178 209Z')); g.restore(); }
      g.fillStyle = g.strokeStyle = '#0c0814'; g.fill(new Path2D('M336 178L292 186L300 202L284 214L306 215L336 232Z')); g.lineWidth = 3.4; g.stroke(new Path2D('M286 214L270 208L263 225L251 222L246 234')); g.stroke(new Path2D('M294 188L282 180L276 186'));
    }
  });
  const len = canvas(size, size, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); set(g);
    for (const x of [138, 262]) soft(g, x, 270, 27, '#1c1c1c'); soft(g, 200, 291, 16, '#3a3a3a');
    if (kind === 'owl') { g.fillStyle = g.strokeStyle = '#000'; g.fill(new Path2D('M340 176L291 185L299 202L283 214L306 216L340 234Z')); g.lineWidth = 5; g.stroke(new Path2D('M286 214L270 208L263 225L251 222L246 234')); g.stroke(new Path2D('M294 188L282 180L276 186')); }
  });
  return { map: tex(col), len: tex(len, { srgb: false }) };
}

export function roofs(seed, glow) { // 멀리 보이는 기와지붕 골목
  const R = rng(seed);
  return canvas(2048, 512, (g, w, h) => {
    let x = -60;
    while (x < w) {
      const b = 170 + R() * 190, y = h * (.42 + R() * .24), rh = 46 + R() * 30;
      g.fillStyle = '#0d0920'; g.fillRect(x + 22, y, b - 44, h);
      g.beginPath(); g.moveTo(x - 26, y - 4); g.quadraticCurveTo(x + b * .2, y - 6, x + b * .24, y - rh); g.lineTo(x + b * .76, y - rh); g.quadraticCurveTo(x + b * .8, y - 6, x + b + 26, y - 4); g.lineTo(x + b + 18, y + 12); g.lineTo(x - 18, y + 12); g.fill();
      for (let i = 0; i < 3; i++) if (R() < .72) { const wx = x + 40 + i * (b - 80) / 3, ww = (b - 110) / 3, wy = y + 34; g.save(); g.shadowColor = glow; g.shadowBlur = 26; g.fillStyle = glow; g.globalAlpha = .35 + R() * .5; g.fillRect(wx, wy, ww, 58); g.restore(); g.fillStyle = '#0d0920'; for (let k = 1; k < 4; k++) g.fillRect(wx + ww * k / 4 - 1.5, wy, 3, 58); g.fillRect(wx, wy + 28, ww, 3); }
      x += b * (.86 + R() * .3);
    }
  });
}

export function cardBack() {
  return canvas(256, 384, (g, w, h) => {
    g.fillStyle = '#3a1020'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#e2b55c'; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 2; g.strokeRect(24, 24, w - 48, h - 48);
    g.lineWidth = 3; g.translate(w / 2, h / 2); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * 6.283); g.beginPath(); g.ellipse(0, -62, 15, 36, 0, 0, 7); g.stroke(); g.restore(); }
    g.beginPath(); g.ellipse(0, 0, 37, 31, 0, 0, 7); g.fill(); g.fillStyle = '#3a1020'; for (const x of [-13, 13]) { g.beginPath(); g.ellipse(x, 2, 4.5, 6, 0, 0, 7); g.fill(); }
  });
}
export function cloudPuff() { const R = rng(9); return canvas(256, 256, (g) => { for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = R() * 70, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .5, r = 24 + R() * 46, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.09)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } }); }
export function glow() { return canvas(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(255,255,255,.42)'); q.addColorStop(.5, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }); }
