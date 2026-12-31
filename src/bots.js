// AI 상인. 공개된 정보와 자기 손패만 보고 판단한다
import { RULE, KINDS, BLANK, real, why, targets, needsTarget, deckSize, GOALS } from './engine.js';
export const STYLE = { fox: { lie: -.7, doubt: 0 }, rabbit: { lie: -1, doubt: -.35 }, cat: { lie: -.86, doubt: 0 }, owl: { lie: -.86, doubt: -.1 }, none: { lie: 0, doubt: 0 } };
export let TABLE = {}; export const setTable = (t) => { TABLE = t; };
const worth = (g) => (g.round < g.rounds - 2 ? .55 : 1 / 3), norm = (R) => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
function value(g, p, k, R) {
  const v = worth(g), e = real(k, g.last), n = g.n; if (k === BLANK) return [v, null]; if (!e) return [0, null];
  const T = targets(g, p, k), top = (f) => T.reduce((a, o) => { const s = f(o) + R(); return !a || s > a[1] ? [o, s] : a; }, null)?.[0] ?? null;
  if (e === '상인') return [4 * v, null]; if (e === '경비') return [1 + 2 * v + .45, null]; if (e === '정보상') return [3 * v + .35, top(() => 0)]; if (e === '귀족') return [5 - 6 * v, null]; if (e === '사제') return [1 + (p.credit < 5 ? 1.2 : 0), null];
  if (e === '도둑') { const t = top((o) => Math.min(o.gold, 3) * 10 + o.vp); return [t ? Math.min(3, t.gold) * v * (1 + 1 / (n - 1)) : 0, t]; }
  const t = top((o) => o.vp); return [1 + (t ? Math.min(3, t.vp) / (n - 1) : 0), t];
}
export const keyOf = (g, p, k, v, hs) => [Math.min(p.pub[k] || 0, 4), Math.floor(deckSize(p) / 3), Math.min(p.hidden, 2), hs, Math.min(Math.floor(v / 1.2), 3)].join('');
export const cell = (key) => TABLE[key] ?? (key[0] === '0' ? [.45, .4] : [.72, .15]);
export function answer(q, R, style) {
  const { p, g } = q, s = style ?? STYLE[p.id] ?? STYLE.none;
  if (q.ask === 'goal') { const f = { 사기꾼: s.lie, 명탐정: s.doubt }; return q.opts.map((o) => [o, (f[o] || 0) + R()]).sort((a, b) => b[1] - a[1])[0][0]; }
  if (q.ask === 'bid') { if (g.round === g.rounds - 1) return 0; return Math.min(p.gold, [0, 0, 1, 1, 2, 3][Math.floor(R() * 6)]); }
  if (q.ask === 'pick') { if (q.can && R() < .3) return 'drop'; const base = { 상인: 1.3, 도둑: 1.35, 경비: 1.45, 정보상: 1.3, 귀족: 1.5, 자객: 1.4, 사제: 1.75, 광대: 1.6 }; return q.slots.map((x) => [x.id, x.black ? 1.3 + R() * .9 + (p.goal === '암거래상' ? 1 : 0) : base[x.k] + (p.pub[x.k] ? 0 : .5 + (p.goal === '수집가' ? .6 : 0)) + R() * .8]).sort((a, b) => b[1] - a[1])[0][0]; }
  if (q.ask === 'doubt') {
    const [v] = value(g, q.by, q.k, R); let tr = cell(keyOf(g, q.by, q.k, v, q.by.hand.length + 1))[0]; tr = Math.min(.97, Math.max(.05, tr + .05 * (q.by.shown[0] - q.by.shown[1]))); if (!q.by.pub[q.k] && !q.by.hidden) return true; const n = g.n;
    const gain = 3 + (p.id === 'owl' ? RULE.power.owl * .45 : 0) + (v + 1.2) / (n - 1) + (q.t === p ? 1 : 0) + (p.goal === '명탐정' ? .4 : 0), loss = 1.2 + 1.5 / (n - 1) + Math.min(1, p.gold) * .45 + (p.credit === 1 ? 2 : 0); return (1 - tr) * gain - tr * loss + s.doubt + norm(R) * .3 > 0;
  }
  let best = null;
  for (const k of [...KINDS, BLANK]) {
    if (k !== BLANK && why(g, p, k)) continue; const [v, t] = value(g, p, k, R), weak = p.hand.map((h, i) => [i, h === BLANK ? 0 : value(g, p, h, R)[0]]).sort((a, b) => a[1] - b[1])[0][0]; let ev, card, has = p.hand.includes(k);
    if (k === BLANK) { ev = v; card = weak; } else { let pd = p.credit > 0 ? cell(keyOf(g, p, k, v, p.hand.length))[1] : 0; if (!p.pub[k] && !p.hidden) pd = .97; if (has) { card = p.hand.indexOf(k); ev = v + pd * 1.5; } else { card = weak; ev = (1 - pd) * v - pd * ((p.trick ? 0 : 1.2 + (p.credit === 1 ? 2 : 0)) + 1) + s.lie + (p.goal === '사기꾼' ? .3 : 0); } }
    ev += norm(R) * .2; if (!best || ev > best.ev) best = { ev, claim: k === BLANK ? null : k, card, target: t?.i, v, has };
  } return best;
}
