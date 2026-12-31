// 규칙 엔진. 화면을 모른다: 물어볼 일(ask)과 일어난 일(ev)을 차례로 내보내는 제너레이터
export const KINDS = ['상인', '도둑', '경비', '정보상', '귀족', '자객', '사제', '광대'];
export const BLANK = '빈 가면';
export const INFO = {
  상인: '금화 +4', 도둑: '한 명의 금화를 3까지 훔친다', 경비: '명성 +1, 금화 +2. 내 다음 차례나 라운드 끝까지 도둑과 자객을 막는다', 정보상: '금화 +3. 한 명의 손패 1장을 몰래 본다',
  귀족: '금화 6을 내고 명성 +5', 자객: '명성 +1. 한 명의 명성 -3', 사제: '명성 +1, 신용 +1', 광대: '이번 라운드에 마지막으로 발동한 효과를 따라 한다', [BLANK]: '아무 효과가 없다. 거짓말로만 쓸 수 있다',
};
export const GOALS = {
  명탐정: { d: '거짓말을 2번 이상 잡는다', p: 7, now: (p) => `${p.catches} / 2`, ok: (p) => p.catches >= 2 },
  수집가: { d: '빈 가면을 뺀 카드를 7종 이상 가진다', p: 7, now: (p) => `${kinds(p)} / 7`, ok: (p) => kinds(p) >= 7 },
  '신뢰의 얼굴': { d: '게임이 끝날 때 신용이 4 이상이다', p: 6, now: (p) => `${p.credit} / 4`, ok: (p) => p.credit >= 4 },
  사기꾼: { d: '들키지 않은 거짓말을 6번 이상 한다', p: 5, now: (p) => `${p.lies} / 6`, ok: (p) => p.lies >= 6 },
  대부호: { d: '게임이 끝날 때 금화가 20 이상이다', p: 4, now: (p) => `${p.gold} / 20`, ok: (p) => p.gold >= 20 },
  암거래상: { d: '암거래 카드를 2장 이상 산다', p: 4, now: (p) => `${p.black} / 2`, ok: (p) => p.black >= 2 },
};
// 상인마다 하나씩 가진 재주. 거짓말이었는지 드러내는 효과는 넣지 않는다
export const POWER = {
  fox: { n: '도깨비불', d: '라운드마다 한 번, 거짓말을 들켜도 신용을 잃지 않고 금화 2를 챙긴다' },
  rabbit: { n: '수상한 보따리', d: '빈 가면 1장 대신 나만 아는 비밀 카드를 갖고 시작한다' },
  cat: { n: '노잣돈', d: '2라운드마다 금화 +1' },
  owl: { n: '거짓말 장부', d: '거짓말을 잡으면 금화 2를 더 받는다' },
};
export const RULE = { power: { fox: 2, rabbit: 1, cat: 1, every: 2, owl: 2 },  wrong: { credit: 0, gold: 2 }, caught: { credit: 1, vp: 0, gold: 0 }, rounds: { 3: 9, 4: 8 }, hand: 3, acts: 2, gold: 4, credit: 3, maxCredit: 5, start: { 상인: 2, 도둑: 1, 경비: 1, [BLANK]: 4 } };
const all = (p) => [...p.draw, ...p.disc, ...p.hand], kinds = (p) => new Set(all(p).filter((k) => k !== BLANK)).size;
export const deckSize = (p) => p.draw.length + p.disc.length + p.hand.length;
export function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const real = (k, last) => (k === '광대' ? last : k);
export const needsTarget = (k, last) => ['도둑', '자객', '정보상'].includes(real(k, last));
export function targets(g, p, k) { const q = real(k, g.last); return g.ps.filter((o) => o !== p && (q === '정보상' || !o.guard)); }
// 이 이름을 지금 선언할 수 없는 이유. 가능하면 ''
export function why(g, p, k) {
  if (p.said.has(k)) return '이번 라운드에 이미 선언했다';
  if (k === '광대' && !g.last) return '아직 따라 할 효과가 없다';
  if (real(k, g.last) === '귀족' && p.gold < 6) return '금화 6이 필요하다';
  if (p.credit <= 0 && !p.hand.includes(k)) return '신용이 0이라 거짓말할 수 없다';
  return '';
}
export function score(p) { const o = GOALS[p.goal], hit = o.ok(p); return { vp: p.vp, credit: p.credit, coin: Math.floor(p.gold / 3), goal: hit ? o.p : 0, hit, total: p.vp + p.credit + Math.floor(p.gold / 3) + (hit ? o.p : 0) }; }

export function* play(names, seed) {
  const R = rngOf(seed), n = names.length;
  const ps = names.map((id, i) => ({ id, i, gold: RULE.gold, credit: RULE.credit, vp: 0, draw: shuffle(Object.entries(RULE.start).flatMap(([k, c]) => Array(c).fill(k)), R), disc: [], hand: [], pub: { ...RULE.start }, hidden: 0, guard: false, said: new Set(), lies: 0, catches: 0, black: 0, goal: null, shown: [0, 0], used: {}, trick: false }));
  for (const p of ps) if (p.id === 'rabbit') for (let i = 0; i < RULE.power.rabbit; i++) { p.draw[p.draw.indexOf(BLANK)] = KINDS[Math.floor(R() * 8)]; p.pub[BLANK]--; p.hidden++; } // 보따리
  const g = { ps, R, n, round: 0, rounds: RULE.rounds[n], last: null, first: 0, act: 0 };
  const lose = (p) => { p.credit--; if (p.credit === 0) p.vp = Math.max(0, p.vp - 2); };
  yield { ev: 'start', g };
  for (const p of ps) { const o = shuffle(Object.keys(GOALS), R).slice(0, 2); const a = yield { ask: 'goal', p, g, opts: o }; p.goal = o.includes(a) ? a : o[0]; }
  for (let r = 0; r < g.rounds; r++) {
    g.round = r; g.first = r % n; g.last = null; const order0 = ps.map((_, j) => ps[(g.first + j) % n]);
    // 경매
    let slots = [...order0.map(() => ({ k: KINDS[Math.floor(R() * 8)], black: false })), { k: KINDS[Math.floor(R() * 8)], black: true }]; slots.forEach((s, i) => { s.id = i; });
    g.slots = slots; yield { ev: 'round', g, slots };
    // 손패: 라운드를 시작하며 먼저 뽑는다. mix = 몇 장째에서 쓴 카드를 다시 섞었는지
    for (const p of ps) { p.guard = false; p.trick = p.id === 'fox' && RULE.power.fox > 0; p.said = new Set(); p.mix = -1; p.kept = p.hand.length; p.fresh = null; while (p.hand.length < RULE.hand) { if (!p.draw.length) { p.mix = p.hand.length; p.draw = shuffle(p.disc, R); p.disc = []; p.used = {}; } p.hand.push(p.draw.pop()); } }
    yield { ev: 'hands', g };
    const bids = {}; for (const p of ps) { const b = yield { ask: 'bid', p, g, slots }; bids[p.i] = Math.max(0, Math.min(p.gold, Math.floor(b) || 0)); }
    const order = [...order0].sort((a, b) => bids[b.i] - bids[a.i] || a.vp - b.vp); yield { ev: 'bids', g, bids, order };
    for (const p of order) {
      const can = p.draw.includes(BLANK) || p.disc.includes(BLANK), a = yield { ask: 'pick', p, g, slots, can, bid: bids[p.i] };
      if (a === 'drop' && can) { const pile = p.disc.includes(BLANK) ? p.disc : p.draw; pile.splice(pile.indexOf(BLANK), 1); p.pub[BLANK]--; yield { ev: 'drop', g, p }; continue; }
      const s = slots.find((x) => x.id === a) ?? slots[0]; slots = slots.filter((x) => x !== s); g.slots = slots; p.gold -= bids[p.i]; p.hand.push(s.k); p.fresh = s.black ? null : s.k; // 산 카드는 바로 손에 들어온다. fresh = 이번에 샀다고 모두가 아는 카드
      if (s.black) { p.hidden++; p.black++; } else p.pub[s.k] = (p.pub[s.k] || 0) + 1; yield { ev: 'buy', g, p, slot: s, bid: bids[p.i] };
    }
    for (let a = 0; a < RULE.acts; a++) for (const p of order0) {
      p.guard = false; g.act = a; yield { ev: 'turn', g, p };
      const m = yield { ask: 'act', p, g }; let ci = Math.max(0, Math.min(p.hand.length - 1, m.card | 0)); const k = m.claim;
      if (!k || why(g, p, k)) { const c = p.hand.splice(ci, 1)[0]; p.disc.push(c); p.gold++; // 쉬면 고른 카드 1장을 버린다
        yield { ev: 'rest', g, p }; continue; }
      const open = p.credit <= 0; if (open) ci = p.hand.indexOf(k); const c = p.hand.splice(ci, 1)[0], truth = c === k, ts = needsTarget(k, g.last) ? targets(g, p, k) : [], t = ts.length ? ts.find((o) => o.i === m.target) ?? ts[0] : null; p.disc.push(c); p.said.add(k);
      yield { ev: 'claim', g, p, k, t, open };
      let d = null; if (!open) { const yes = []; for (let j = 1; j < n; j++) { const o = ps[(p.i + j) % n]; if (o.credit > 0 && (yield { ask: 'doubt', p: o, g, by: p, k, t })) yes.push(o); } d = yes[0] || null; if (yes.length) yield { ev: 'doubt', g, p, d, yes, k }; else yield { ev: 'pass', g, p, k }; }
      let ok = true, saved = false;
      if (d) {
        if (truth) { p.shown[0]++; const pay = Math.min(RULE.wrong.gold, d.gold); d.gold -= pay; p.gold += pay; p.vp++; if (RULE.wrong.credit) lose(d); } else { p.shown[1]++; ok = false; if (p.trick) { p.trick = false; saved = true; p.gold += RULE.power.fox; } else lose(p); p.vp = Math.max(0, p.vp - RULE.caught.vp); const pay = Math.min(RULE.caught.gold, p.gold); p.gold -= pay; d.gold += pay; d.vp += 3; d.catches++; if (d.id === 'owl') d.gold += RULE.power.owl; }
        yield { ev: 'reveal', g, p, d, k, card: c, truth, saved };
      } else if (!truth) p.lies++;
      if (p.fresh === k) p.fresh = null;
      if (!ok) { p.used[c] = (p.used[c] || 0) + 1; continue; } p.used[k] = (p.used[k] || 0) + 1; // 덱을 다시 섞은 뒤로 이미 나온 이름
      const e = real(k, g.last); let x = 0, seen = null;
      if (e === '상인') p.gold += 4; else if (e === '도둑') { if (t) { x = Math.min(3, t.gold); t.gold -= x; p.gold += x; } } else if (e === '경비') { p.vp++; p.gold += 2; p.guard = true; } else if (e === '정보상') { p.gold += 3; if (t && t.hand.length) seen = t.hand[Math.floor(R() * t.hand.length)]; }
      else if (e === '귀족') { p.gold -= 6; p.vp += 5; } else if (e === '자객') { p.vp++; if (t) { x = Math.min(3, t.vp); t.vp -= x; } } else if (e === '사제') { p.vp++; p.credit = Math.min(RULE.maxCredit, p.credit + 1); }
      if (k !== '광대') g.last = k; yield { ev: 'effect', g, p, k, e, t, x, seen };
    }
    for (const p of ps) { if (p.credit <= 0) p.credit = 1; p.guard = false; }
    for (const p of ps) if (p.id === 'cat' && RULE.power.cat && (r + 1) % RULE.power.every === 0) { p.gold += RULE.power.cat; yield { ev: 'toll', g, p, x: RULE.power.cat }; }
    yield { ev: 'end', g };
  }
  const rank = ps.map((p) => ({ p, s: score(p) })).sort((a, b) => b.s.total - a.s.total || b.p.gold - a.p.gold); yield { ev: 'over', g, rank }; return rank;
}
