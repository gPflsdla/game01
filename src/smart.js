// 어려운 AI. 상대가 이미 쓴 카드를 세고, 드러난 거짓말 기록을 기억하고, 자기 목표를 향해 카드를 산다
import { RULE, KINDS, BLANK, real, why, targets, deckSize, score } from './engine.js';
export const STYLE = { fox: { lie: .1, doubt: 0 }, rabbit: { lie: -.06, doubt: 0 }, cat: { lie: 0, doubt: 0 }, owl: { lie: -.05, doubt: .04 } };
export const W0 = { gold: .55, lead: .5, thr: 0, adapt: .5, lie: 0, hurt: 1.2, bid: 1, blank: 2, black: 1.6, fresh: .5, goal: 1, k상인: 1.3, k도둑: 1.35, k경비: 1.45, k정보상: 1.3, k귀족: 1.5, k자객: 1.4, k사제: 1.75, k광대: 1.6 };
let TABLE = {}, W = W0; export const load = (d) => { TABLE = d.table; W = d.w; };
const norm = (R) => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
const est = (p) => p.vp + p.credit + p.gold / 3; // 목표를 모를 때 보이는 점수
const left = (g) => g.rounds - g.round;
function goldV(g, p, w) { const late = left(g) <= 2 ? 1 / 3 : w.gold; return p.goal === '대부호' && p.gold < 23 ? late + .22 * w.goal : late; }
function harm(g, p, o, w) { const top = Math.max(...g.ps.filter((x) => x.i !== p.i).map(est)); return 1 / (g.n - 1) + (est(o) >= top - .01 ? w.lead * .4 : 0); } // 선두를 깎을수록 이득
function value(g, p, k, R, w) {
  const e = real(k, g.last); if (k === BLANK) return [goldV(g, p, w), null]; if (!e) return [0, null];
  const gv = goldV(g, p, w), best = (f) => { let b = null, m = -1; for (const o of targets(g, g.ps[p.i], k)) { const v = f(o) + R() * .05; if (v > m) { m = v; b = o; } } return [b, Math.max(0, m)]; }, cr = p.goal === '신뢰의 얼굴' ? 1.1 + .9 * w.goal : 1.1;
  if (e === '상인') return [4 * gv, null]; if (e === '경비') return [1 + 2 * gv + .3, null]; if (e === '정보상') return [3 * gv + .3, best(est)[0]]; if (e === '귀족') return [5 - 6 * gv - (p.goal === '대부호' && left(g) <= 2 && p.gold >= 20 && p.gold < 26 ? 3 : 0), null]; if (e === '사제') return [1 + (p.credit < 5 ? cr : 0), null];
  if (e === '도둑') { const [t, h] = best((o) => Math.min(3, o.gold) * (gv + .4 * harm(g, p, o, w))); return [t ? h : 0, t]; }
  const [t, h] = best((o) => Math.min(3, o.vp) * harm(g, p, o, w)); return [1 + (t ? h : 0), t];
}
// 공개 정보만으로 만든 상황표: 아직 안 나온 장수, 덱 크기, 암거래, 손패, 효과 크기
export const keyOf = (g, p, k, v, hs) => { const pub = p.pub[k] || 0, rest = Math.max(0, pub - (p.used[k] || 0)); return [Math.min(rest, 3), pub > 0 && rest === 0 ? 1 : 0, Math.min(3, Math.floor(deckSize(p) / 3)), Math.min(p.hidden, 2), hs, Math.min(Math.floor(v / 1.2), 3), p.fresh === k ? 'n' : ''].join(''); };
export const cell = (key) => TABLE[key] ?? (key.endsWith('n') ? [.95, .04] : key[0] === '0' ? [.3, .5] : [.72, .15]);
const plain = (g, p, k) => { const e = real(k, g.last), t = left(g) <= 2 ? 1 / 3 : .55; return { 상인: 4 * t, 도둑: 3 * t * 1.3, 경비: 1.45 + 2 * t, 정보상: 3 * t + .35, 귀족: 5 - 6 * t, 자객: 2, 사제: 2.2 }[e] ?? 0; };
export function answer(q, R, style, w = W) {
  const { p, g } = q, s = style ?? STYLE[p.id] ?? STYLE.cat, L = left(g);
  if (q.ask === 'goal') { const f = { 암거래상: 3.6, 수집가: 4.4, 대부호: 2.6, '신뢰의 얼굴': 2.8, 사기꾼: 2.6 + s.lie * 3, 명탐정: 2.2 + s.doubt * 4 }; return q.opts.map((o) => [o, f[o] + R() * 1.2]).sort((a, b) => b[1] - a[1])[0][0]; }
  const have = new Set([...p.draw, ...p.disc, ...p.hand]), worth = (x) => { const f = Math.min(1, L / 5); if (x.black) return w.black * f + (p.goal === '암거래상' && p.black < 2 ? 3 * w.goal : 0) + R() * .3; return w['k' + x.k] * f + (have.has(x.k) ? 0 : w.fresh * f + (p.goal === '수집가' ? 1.3 * w.goal : 0)) + R() * .3; };
  const drop = () => w.blank * Math.min(1, L / 5) * (p.pub[BLANK] > 2 ? 1 : .8);
  if (q.ask === 'bid') { if (L <= 1 && !['수집가', '암거래상'].includes(p.goal)) return 0; const v = q.slots.map(worth).sort((a, b) => b - a), fall = Math.max(v[Math.min(v.length - 1, g.n - 1)], p.pub[BLANK] > 0 ? drop() : 0), d = (v[0] - fall) * w.bid / goldV(g, p, w); return Math.max(0, Math.min(p.gold, 4, Math.floor(d * (.55 + R() * .6)))); }
  if (q.ask === 'pick') { const b = q.slots.map((x) => [x.id, worth(x)]).sort((a, c) => c[1] - a[1])[0]; return q.can && drop() + q.bid * goldV(g, p, w) > b[1] ? 'drop' : b[0]; }
  if (q.ask === 'doubt') {
    const o = q.by, pv = plain(g, o, q.k); let tr = cell(keyOf(g, o, q.k, pv, o.hand.length + 1))[0]; if (!o.pub[q.k] && !o.hidden) return true;
    const lo = Math.log(tr / (1 - tr)) + w.adapt * (o.shown[0] - o.shown[1] * 1.3); tr = 1 / (1 + Math.exp(-lo)); const [v] = value(g, { ...o, goal: null }, q.k, () => .5, w), h = harm(g, p, o, w), hit = q.t === p ? (real(q.k, g.last) === '도둑' ? Math.min(3, p.gold) * goldV(g, p, w) : Math.min(3, p.vp)) : 0;
    const gain = 3 + (p.id === 'owl' ? RULE.power.owl * .45 : 0) + RULE.caught.gold * .45 + (v + (o.trick ? 0 : 1.1)) * h + hit + (p.goal === '명탐정' && p.catches < 2 ? 2 * w.goal : 0), loss = 1.5 * h + Math.min(RULE.wrong.gold, p.gold) * .45 + RULE.wrong.credit * (w.hurt + (p.credit === 1 ? 2.4 : 0) + (p.goal === '신뢰의 얼굴' && p.credit <= 4 ? 1.2 * w.goal : 0)); return (1 - tr) * gain - tr * loss + s.doubt - w.thr + norm(R) * .2 > 0;
  }
  let best = null; const own = p.hand.map((h, i) => [i, h === BLANK ? -1 : value(g, p, h, R, w)[0]]).sort((a, b) => a[1] - b[1])[0][0];
  for (const k of [...KINDS, BLANK]) {
    if (k !== BLANK && why(g, p, k)) continue; const [v, t] = value(g, p, k, R, w), has = p.hand.includes(k), pv = k === BLANK ? 0 : plain(g, p, k); let ev, card;
    if (k === BLANK) { ev = v; card = own; } else { let pd = p.credit > 0 ? cell(keyOf(g, p, k, pv, p.hand.length))[1] : 0; if (!p.pub[k] && !p.hidden) pd = .97; pd = Math.min(.97, pd + .05 * p.shown[1]); const c1 = (p.trick ? 0 : w.hurt + (p.credit === 1 ? 2.4 : 0) + (p.goal === '신뢰의 얼굴' && p.credit <= 4 ? 1.2 * w.goal : 0)) + 1 + RULE.caught.vp + RULE.caught.gold * .5; if (has) { card = p.hand.indexOf(k); ev = v + pd * 1.7; } else { card = own; ev = (1 - pd) * (v + (p.goal === '사기꾼' && p.lies < 6 ? .7 * w.goal : 0)) - pd * c1 + s.lie + w.lie; } }
    ev += norm(R) * .15; if (!best || ev > best.ev) best = { ev, claim: k === BLANK ? null : k, card, target: t?.i, v: pv, has };
  } return best;
}
