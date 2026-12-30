// 카드 앞면 그림. 3D 카드와 화면 속 카드가 같은 그림을 쓴다
import * as T from './textures.js';
const C = { 상인: '#a8741a', 도둑: '#3f4f86', 경비: '#2f7a6d', 정보상: '#7a3f8f', 귀족: '#a83240', 자객: '#3a3440', 사제: '#c0661f', 광대: '#b03a78', '빈 가면': '#5b5470', 암거래: '#1f6f6d' };
const el = (g, x, y, a, b = a) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); };
const D = {
  상인(g) { for (const [x, y] of [[-26, 22], [26, 22], [0, -20]]) { el(g, x, y, 34); g.fillStyle = '#e2ac3c'; g.fill(); g.stroke(); el(g, x, y, 25); g.lineWidth = 3; g.stroke(); g.lineWidth = 6; g.fillStyle = '#fff3d6'; g.fillRect(x - 9, y - 9, 18, 18); g.strokeRect(x - 9, y - 9, 18, 18); } },
  도둑(g) { g.fillStyle = '#7f8fcb'; g.beginPath(); g.moveTo(-16, -34); g.bezierCurveTo(-70, 0, -62, 58, 0, 58); g.bezierCurveTo(62, 58, 70, 0, 16, -34); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-26, -56); g.quadraticCurveTo(0, -40, 26, -56); g.lineTo(16, -34); g.lineTo(-16, -34); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e2ac3c'; el(g, 0, 16, 19); g.fill(); g.stroke(); g.fillStyle = '#3a2a30'; g.fillRect(-5, 11, 10, 10); },
  경비(g) { g.fillStyle = '#62b8a6'; g.beginPath(); g.moveTo(0, -60); g.quadraticCurveTo(30, -42, 54, -42); g.quadraticCurveTo(58, 34, 0, 62); g.quadraticCurveTo(-58, 34, -54, -42); g.quadraticCurveTo(-30, -42, 0, -60); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-24, 0); g.lineTo(-6, 20); g.lineTo(28, -20); g.lineWidth = 11; g.stroke(); },
  정보상(g) { g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(-66, 0); g.quadraticCurveTo(0, -62, 66, 0); g.quadraticCurveTo(0, 62, -66, 0); g.fill(); g.stroke(); g.fillStyle = '#a765c0'; el(g, 0, 0, 27); g.fill(); g.stroke(); g.fillStyle = '#2a1620'; el(g, 0, 0, 12); g.fill(); g.fillStyle = '#fff'; el(g, -9, -10, 6); g.fill(); },
  귀족(g) { g.fillStyle = '#d9525f'; g.beginPath(); g.moveTo(0, 52); g.lineTo(-68, -14); g.quadraticCurveTo(0, -78, 68, -14); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 4; for (const x of [-42, -21, 0, 21, 42]) { g.beginPath(); g.moveTo(0, 52); g.lineTo(x * 1.12, -30 - (42 - Math.abs(x)) * .35); g.stroke(); } g.fillStyle = '#e2ac3c'; el(g, 0, 52, 9); g.fill(); g.stroke(); },
  자객(g) { g.save(); g.rotate(.6); g.fillStyle = '#d8dbe6'; g.beginPath(); g.moveTo(0, -72); g.lineTo(13, -52); g.lineTo(11, 14); g.lineTo(-11, 14); g.lineTo(-13, -52); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e2ac3c'; g.fillRect(-28, 14, 56, 12); g.strokeRect(-28, 14, 56, 12); g.fillStyle = '#8c2030'; g.fillRect(-9, 26, 18, 38); g.strokeRect(-9, 26, 18, 38); g.restore(); },
  사제(g) { g.fillStyle = '#e2ac3c'; g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(48, -56, 38, 14, 60, 34); g.lineTo(-60, 34); g.bezierCurveTo(-38, 14, -48, -56, 0, -56); g.fill(); g.stroke(); g.fillStyle = '#8c4a16'; el(g, 0, 46, 12); g.fill(); g.stroke(); el(g, 0, -63, 9); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(-42, 12); g.lineTo(42, 12); g.stroke(); },
  광대(g) { g.fillStyle = '#e67ab0'; el(g, 0, 2, 52, 58); g.fill(); g.stroke(); g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 21, -6, 12, 3.4, 6.0); g.stroke(); } g.beginPath(); g.arc(0, 12, 26, .3, 2.84); g.stroke(); g.fillStyle = '#c22a2a'; el(g, 0, -34, 7); g.fill(); el(g, -34, 16, 7); g.fill(); el(g, 34, 16, 7); g.fill(); },
  '빈 가면'(g) { g.fillStyle = '#fbf6ee'; el(g, 0, 2, 50, 58); g.fill(); g.stroke(); g.fillStyle = '#0c0814'; for (const s of [-1, 1]) { el(g, s * 20, 0, 8, 12); g.fill(); } },
  암거래(g) { g.fillStyle = '#7fe6d6'; g.font = '110px Jua,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 6); },
};
export const SHORT = { 상인: ['금화 +4'], 도둑: ['상대 금화', '3 훔치기'], 경비: ['명성 +1', '금화 +2', '공격 막기'], 정보상: ['금화 +3', '손패 엿보기'], 귀족: ['금화 -6', '명성 +5'], 자객: ['명성 +1', '상대 명성 -3'], 사제: ['명성 +1', '신용 +1'], 광대: ['앞 효과', '따라 하기'], '빈 가면': ['능력 없음', '속일 때 쓰기'], 암거래: ['정체 비밀'] };
const cache = {};
export function face(k) {
  return cache[k] ??= T.canvas(480, 720, (g) => { const w = 240, h = 360; g.scale(2, 2);
    const dark = k === '암거래', R = T.rng(k.length * 91 + 5); g.beginPath(); g.roundRect(0, 0, w, h, 22); g.clip(); g.fillStyle = dark ? '#0f1f2b' : '#f3e4c4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.strokeStyle = dark ? 'rgba(127,230,214,.07)' : R() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(120,80,30,.12)'; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 40 - 20, y + R() * 40 - 20); g.stroke(); }
    g.strokeStyle = C[k]; g.lineWidth = 12; g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 16); g.stroke(); g.lineWidth = 2; g.beginPath(); g.roundRect(23, 23, w - 46, h - 46, 8); g.stroke();
    g.save(); g.translate(w / 2, 104); g.scale(.98, .98); g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#2a1620'; D[k](g); g.restore();
    g.fillStyle = C[k]; g.beginPath(); g.roundRect(23, 178, w - 46, 56, 8); g.fill(); g.fillStyle = '#fff7e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; const f = (s) => { g.font = `${s}px Jua,'Noto Sans KR',sans-serif`; }; f(k.length > 3 ? 40 : 44); g.fillText(k, w / 2, 208);
    // 능력을 카드에 바로 적는다
    const L = SHORT[k], s = L.length > 2 ? 32 : 39; g.fillStyle = dark ? '#c9f5ed' : '#2a1620'; f(s); const m = Math.max(...L.map((t) => g.measureText(t).width)); if (m > 184) f(s * 184 / m); L.forEach((t, n) => g.fillText(t, w / 2, (L.length > 2 ? 286 : 281) + (n - (L.length - 1) / 2) * (s + 1)));
  });
}
const urls = {}; export const url = (k) => urls[k] ??= face(k).toDataURL('image/png');

let bk; export const back = () => bk ??= T.cardBack().toDataURL('image/png');
const ics = {}; export const icon = (k) => ics[k] ??= T.canvas(144, 144, (g) => { g.translate(72, 72); g.scale(.98, .98); g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#2a1620'; D[k](g); }).toDataURL('image/png');
