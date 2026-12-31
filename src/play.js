// 게임 화면: 엔진이 묻는 것을 사람과 AI에게 전하고, 일어난 일을 3D와 글로 보여준다
import { FACES } from './faces.js';
import * as E from './engine.js';
import * as B from './bots.js';
import * as S from './smart.js';
import { line, NIGHT } from './talk.js';
import BRAIN from './brain.js';
import TABLE from './table.js';
import { url, icon, SHORT } from './cards.js';
B.setTable(TABLE); S.load(BRAIN);
const LEVEL = { easy: ['쉬움', '처음 배울 때'], mid: ['보통', '가끔 실수해요'], hard: ['어려움', '빈틈을 노려요'] };
const think = (q, R, lv) => (lv === 'easy' || (lv === 'mid' && R() < .5) ? B.answer(q, R) : S.answer(q, R)); // 저장한 판도 같은 씨앗이라 똑같이 이어진다
const WHO = { fox: '도깨비불을 등불에 가둬 파는 여우', rabbit: '보따리 속을 아무에게도 안 보여주는 토끼', cat: '저승길 노잣돈을 세는 고양이', owl: '모두의 거짓말을 적어 두는 부엉이' };
const MODE = { learn: ['튜토리얼', '설명을 보며 천천히'], real: ['실전', '시간 제한 있음'] };
const LIMIT = { goal: 30, bid: 25, pick: 20, act: 35, doubt: 15 }; // 실전에서 생각할 시간(초)
const SEAT = ['fox', 'rabbit', 'cat', 'owl'], NAME = { fox: '여우', rabbit: '토끼', cat: '고양이', owl: '부엉이' }, KEY = 'mask-market-save-7';
const TRAIT = { fox: '거짓말을 즐긴다', rabbit: '조심스럽다', cat: '균형 잡혔다', owl: '의심이 많다' };
const $ = (i) => document.getElementById(i), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const bat = (w) => { const c = w.charCodeAt(w.length - 1) - 44032; return c >= 0 && c % 28 > 0; }, J = (w, a, b) => w + (bat(w) ? a : b); // 조사
const store = { pref(v) { try { if (v) localStorage.setItem('mask-market-pref', JSON.stringify(v)); return JSON.parse(localStorage.getItem('mask-market-pref')); } catch { return null; } }, get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* 저장이 막힌 브라우저 */ } } };
const pic = (k, cls = '') => `<img class="card ${cls}" src="${url(k)}" alt="${k}">`;

export function setup(api) {
  let G = null, me = null, run = 0, real = false, clock = null, auto = false, phase = '', skip = null, log = [], quiet = false, save = null, mk = [], mid = null, tags = {}, onCard = null, onSeat = null, played = 0;
  const F = api.F, L = F.L, nm = (p) => (p.i === me ? '나' : NAME[p.id]), full = (p) => NAME[p.id], who = (p) => (p.i === me ? '내가' : J(full(p), '이', '가')), num = (n) => `${n}${[2, 4, 5, 9].includes(n % 10) ? '를' : '을'}`, q1 = (k) => `“${k}”${bat(k) ? '이라고' : '라고'}`;
  const never = new Promise(() => {}), small = matchMedia('(max-height:500px)'), held = () => !$('sheet').hidden || small.matches;
  // 창을 열어 두면 기다리고, 판을 나갔으면 영원히 멈춰서 지난 판의 장면이 새 판에 끼어들지 않게 한다
  const pace = async (ms) => { if (quiet) return; const id = run; await wait(ms / F.speed); while (id === run && held()) await wait(150); if (id !== run) await never; };
  const say = (t) => { log.push(t); };
  const about = (k) => (k === '암거래' ? '정체는 산 사람만 알아요. 어떤 카드든 될 수 있어서 속이기 좋아져요.' : k === E.BLANK ? '능력이 없는 카드예요. 다른 카드인 척 내면, 들키지 않는 한 그 능력을 쓸 수 있어요.' : E.INFO[k]);
  const tip = (t) => (!real && G.round < 2 ? `<p class="coach">${t}</p>` : '');

  // 상인의 재주. 여우의 불꽃은 아직 남아 있을 때만 이름 옆에 켜진다
  const pow = (p) => E.POWER[p.id], flame = (p) => (p.trick ? ' <svg class="wisp" viewBox="0 0 16 20" role="img" aria-label="도깨비불 남음"><path d="M8 0c1 4 6 6 6 12a6 7 0 0 1-12 1c0-3 2-4 2-7 2 1 2 2 2 4 2-2 3-5 2-10z"/></svg>' : '');
  const bag = (p) => { const c = {}; for (const k of [...p.draw, ...p.disc, ...p.hand]) c[k] = (c[k] || 0) + 1; return Object.keys(c).find((k) => c[k] > (p.pub[k] || 0)); };
  // ---------- 장면 위의 글자: 상자 없이 자막처럼 ----------
  const fuse = () => (clock ? `<div class="fuse${clock.soft ? ' soft' : ''}" role="timer" aria-live="off"><div><i></i></div><b></b></div>` : '');
  const ex = (a, b = '') => (real ? b : a); // 설명은 튜토리얼에서만. 실전에서는 b만 보인다
  const act = (h, dim = false) => { if (quiet) return; $('act').innerHTML = fuse() + h; $('dim').classList.toggle('on', dim); paint(); place(); };
  const cap = (t, sub = '') => act(`<p class="cap">${t}</p>${sub ? `<p class="sub">${sub}</p>` : ''}`);
  function paint() { if (!clock) return; const b = $('act').querySelector('.fuse'); if (!b) return; b.querySelector('div').style.setProperty('--k', Math.max(0, clock.left / clock.all)); b.querySelector('b').textContent = clock.soft ? '' : Math.max(0, Math.ceil(clock.left)); b.classList.toggle('low', !clock.soft && clock.left <= 5); }
  // 규칙 같은 창을 열었거나 다른 탭을 볼 때는 멈춘다
  setInterval(() => { if (!clock) return; const t = performance.now(); if (!held() && !document.hidden) clock.left -= (t - clock.at) / 1000; clock.at = t; paint(); if (clock.left <= 0) { const c = clock; clock = null; c.out(); } }, 100);
  const note = (t) => { say(t); const n = document.createElement('div'); n.className = 'toast'; n.setAttribute('role', 'status'); n.textContent = t; document.body.append(n); setTimeout(() => n.remove(), 2600); };
  const pips = (p) => `<span class="pips" aria-label="신용 ${p.credit}">${Array.from({ length: 5 }, (_, i) => `<u class="${i < p.credit ? 'on' : ''}"></u>`).join('')}</span>`;
  function seats(turn) {
    if (quiet || !G) return; $('round').textContent = `${G.round + 1}/${G.rounds} 라운드`; $('phase').textContent = phase;
    const stat = (p) => `<span class="v">명성 <i>${p.vp}</i></span><span class="g">금화 <i>${p.gold}</i></span>${pips(p)}`;
    $('seats').innerHTML = G.ps.filter((p) => p.i !== me).map((p) => `<button class="seat${turn === p.i ? ' turn' : ''}" data-i="${p.i}" id="seat-${p.i}"><b>${full(p)}${flame(p)}${p.guard ? ' <em>보호 중</em>' : ''}</b>${stat(p)}</button>`).join('');
    const m = G.ps[me], o = E.GOALS[m.goal]; $('mine').innerHTML = `<button class="seat${turn === me ? ' turn' : ''}" data-i="${me}" id="seat-${me}"><b>나${flame(m)}${m.guard ? ' <em>보호 중</em>' : ''}</b>${stat(m)}</button>${o ? `<button class="goal" data-goal><span>${m.goal}</span> <b>${o.now(m)}</b></button>` : ''}`;
  }
  const float = (p, t, bad) => { if (quiet) return; const s = $('seat-' + p.i); if (!s) return; const f = document.createElement('div'), r = s.getBoundingClientRect(), n = document.querySelectorAll(`.float[data-i="${p.i}"]`).length; f.className = 'float' + (bad ? ' bad' : ''); f.textContent = t; f.style.left = r.left + Math.min(r.width / 2, 130) + 'px'; f.style.top = (p.i === me ? r.top - 40 - n * 28 : r.bottom + 6 + n * 28) + 'px'; f.dataset.i = p.i; document.body.append(f); setTimeout(() => f.remove(), 2100); };
  const chest = (p) => (p.i === me ? { x: L.w / 2, y: L.h - 80 } : api.project(p.id, 1.0));
  // 말풍선과 이름표는 상인을 따라다닌다
  let talk = null; const bubble = (p, t) => { if (p?.i === me) t = ''; $('bubble').hidden = !t || quiet; talk = t ? p : null; if (t) $('bubble').textContent = t; };
  function follow() {
    if (!G) return; const top = $('hud').offsetHeight + 50; if (talk) { const q = talk.i === me ? { x: L.w / 2, y: L.top - 6 } : api.project(talk.id), w = $('bubble').offsetWidth / 2 + 8; $('bubble').style.left = Math.max(w, Math.min(L.w - w, q.x)) + 'px'; $('bubble').style.top = Math.max(top, q.y + 14) + 'px'; }
    for (const el of $('tags').children) { const b = $('seat-' + el.dataset.i)?.getBoundingClientRect(), mineT = +el.dataset.i === me; if (!b) continue; el.style.left = (mineT ? 8 + el.offsetWidth / 2 + b.left : b.left + b.width / 2) + 'px'; el.style.top = (mineT ? b.top - el.offsetHeight / 2 - 6 : b.bottom + el.offsetHeight / 2 + 6) + 'px'; }
  }
  const tagsOn = () => { $('tags').innerHTML = quiet ? '' : Object.entries(tags).map(([i, t]) => `<div data-i="${i}" class="${+i === me ? 'me' : ''}">${t}</div>`).join(''); follow(); };

  const voice = (p, ev, k, t) => { if (p.i !== me) bubble(p, line(p.id, ev, k, t && (t.i === me ? '너' : full(t)).replace('너', p.id === 'rabbit' ? NAME[G.ps[me].id] + '님' : p.id === 'owl' ? '그대' : '너'))); };
  // ---------- 탁자 위 배치 ----------
  const midAt = () => { const b = $('act').getBoundingClientRect().top - 10, h = Math.max(70, Math.min(L.stage.h, (b - $('hud').offsetHeight - 8) / 1.06)); return { x: L.w / 2, y: b - h * .53, h, rx: -.12, ry: 0, rz: 0, z: .3, o: 1 }; };
  const rowAt = (i, n) => { const gap = Math.min((L.w - 20) / n, 124), h = Math.max(56, Math.min(L.h * .185, gap * 1.41, ($('act').getBoundingClientRect().top - $('hud').offsetHeight - 16) / 1.04)); return { x: L.w / 2 + (i - (n - 1) / 2) * gap, y: $('act').getBoundingClientRect().top - h * .56 - 10, h, rx: -.16, ry: 0, rz: (i - (n - 1) / 2) * -.018, z: .2, o: 1 }; };
  let picked = null;
  function place(ms = 260) { // 글자 높이가 바뀌면 카드도 따라 움직인다
    $('act').style.bottom = L.h - L.top + 14 + (F.sel >= 0 ? L.ch * .2 : 0) + 'px'; const n = mk.length; mk.forEach((c, i) => { if (c.busy) return; const t = rowAt(i, n), on = picked === c.slot.id; c.glow = on ? 1 : .22; F.to(c, on ? { ...t, h: t.h * 1.14, y: t.y - 10, z: .5 } : t, ms, 'out'); }); if (mid && !mid.busy) F.to(mid, { ...midAt(), ry: mid.s.ry }, ms, 'out');
    const p = (el, q, n, t) => { el.style.left = q.x + 'px'; el.style.top = q.y + q.h * .52 + 4 + 'px'; el.innerHTML = `${t}<b>${n}장</b>`; }; if (G) { p($('n-draw'), L.draw, cnt.d, '뽑을 카드'); p($('n-disc'), L.disc, cnt.c, '버린 카드'); }
  }
  F.resized = () => { if (G && !quiet) { place(0); follow(); } };
  const cnt = { d: 0, c: 0 }, piles = (d, c) => { cnt.d = d; cnt.c = c; F.piles(d, c); place(); };
  const back = { ry: Math.PI };
  function hand() { // 화면의 손패를 실제 손패와 맞춘다
    const a = G.ps[me].hand; if (a.length === F.hold.length && a.every((k, i) => k === F.hold[i].k)) return; for (const c of [...F.hold]) F.kill(c); for (const k of a) F.hold.push(F.card(k, { x: L.w / 2, y: L.base, h: L.ch })); F.fan(0, false, -1); F.hold.forEach(bind);
  }
  const bind = (c) => { c.tap = () => { const i = F.hold.indexOf(c); if (i < 0) return; if (onCard) onCard(i); else look(c.k); }; };
  function stall(slots) { for (const c of mk) F.kill(c); picked = null; mk = slots.map((s, i) => { const c = F.card(s.black ? '암거래' : s.k, { ...rowAt(i, slots.length), y: -160, rz: .4 }); c.slot = s; c.bob = 3; c.tap = () => pickSlot(s.id); return c; }); }
  let pickSlot = () => {}; const slotInfo = (x) => (x.black ? '<b>암거래 카드.</b> 산 사람만 정체를 알아요. 속이기 좋아져요.' : `<b>${x.k}.</b> ${E.INFO[x.k]}`);
  const wipe = () => { for (const c of mk) F.fade(c, { y: c.s.y - 40 }); mk = []; };
  const clearMid = (p) => { const c = mid; mid = null; if (!c) return; c.busy = true; if (p?.i === me) { F.to(c, { ...L.disc, ry: Math.PI, rx: -.35, z: .3 }, 480, 'io', 40).then(() => { F.kill(c); if (G) piles(G.ps[me].draw.length, G.ps[me].disc.length); }); } else { const q = p ? chest(p) : { x: L.w / 2, y: L.h * .4 }; F.fade(c, { x: q.x, y: q.y, h: 40 }, 420); } };
  // 화면 빈 곳을 누르면 상인을 고르거나, 장면을 넘긴다
  F.miss = (x, y) => { if (!G) return; const k = api.at(x, y), p = k && y > $('hud').offsetHeight && y < $('act').getBoundingClientRect().top && G.ps.find((o) => o.id === k); if (p && onSeat) return onSeat(p.i); if (skip) return skip(); if (!clock) F.speed = 5; };

  // 읽을 시간: '다음'을 누르거나 화면을 누르면 넘어간다. 실전에서는 저절로 넘어간다
  const gate = async (h, ms = 2600) => { if (quiet) return; if (auto) { act(h); await pace(ms); return; } await ask(`${h}<div class="row"><button class="go next" data-ok>다음</button></div>`, (p, ok) => { skip = ok; p.querySelector('[data-ok]').focus({ preventScroll: true }); p.onclick = (e) => { if (e.target.closest('[data-ok]')) ok(); }; }, real ? Math.max(3.2, ms / 1000) : 0, null, true); skip = null; };
  // 결과 알림: 튜토리얼은 '다음'을 기다리고, 실전은 잠깐 보여주고 바로 넘어간다
  const tell = async (h, ms, quick) => { if (!real) return gate(h, ms); if (quiet) return; act(h); await pace(quick); };
  const note1 = '능력은 <b>말한 이름</b>대로 나와요. 진짜였는지는 아무도 몰라요.';
  function sheet(h, cls = '') { $('sheet').className = cls; $('sheet').onclick = null; $('sheet').innerHTML = `<div class="scroll"><div class="paper">${h}</div></div>`; $('sheet').hidden = false; ($('sheet').querySelector('.go') ?? $('sheet').querySelector('button'))?.focus({ preventScroll: true }); }
  const shut = () => { $('sheet').hidden = true; };
  function mine() { const m = G.ps[me], c = {}; for (const k of [...m.draw, ...m.disc, ...m.hand]) c[k] = (c[k] || 0) + 1; sheet(`<h2>내 덱 ${E.deckSize(m)}장</h2><p>라운드마다 손이 3장이 되도록 여기서 뽑아요. 다 뽑으면 버린 카드를 섞어요. 경매에서 산 카드는 바로 손에 들어와요.</p><p><b>내 재주, ${pow(m).n}.</b> ${pow(m).d}</p><div class="row wrap">${Object.entries(c).map(([k, n]) => `<figure>${pic(k)}<figcaption>${n}장</figcaption></figure>`).join('')}</div><p><b>빈 가면</b>은 처음부터 들어 있는 효과 없는 카드예요. 다른 이름을 말하며 내면 거짓말이 돼요. 경매에서 카드를 사는 대신 1장씩 없앨 수 있어요.</p>${m.hidden ? '<p>비밀 카드의 정체는 다른 상인들이 몰라요.</p>' : ''}<button class="go" data-x>닫기</button>`); }
  function peep(p) { if (p.i === me) return mine(); const ks = Object.entries(p.pub).filter(([, c]) => c > 0); sheet(`<h2>${full(p)}의 덱</h2><p><b>${pow(p).n}.</b> ${pow(p).d}</p><p>모두가 아는 카드예요. 손패에 무엇이 있는지는 몰라요.</p><div class="row wrap">${ks.map(([k, c]) => `<figure>${pic(k)}<figcaption>${c}장</figcaption></figure>`).join('')}${p.hidden ? `<figure>${pic('암거래')}<figcaption>${p.hidden}장</figcaption></figure>` : ''}</div><p>의심받아 드러난 기록: 진짜 ${p.shown[0]}번, 거짓 ${p.shown[1]}번. ${p.i === me ? '' : TRAIT[p.id] + '.'}</p><button class="go" data-x>닫기</button>`); }
  const look = (k) => sheet(`<div class="about">${pic(k)}<div><h2>${k}</h2><p>${about(k)}</p></div></div><button class="go" data-x>닫기</button>`);
  const skill = (x) => `<div><img src="${FACES[x]}" alt=""><p><b>${NAME[x]}, ${E.POWER[x].n}</b><br>${E.POWER[x].d}</p></div>`;
  const RULES = `<h2>어떻게 하는 게임인가요?</h2><ol><li><b>카드 뽑기.</b> 라운드마다 손에 3장이 되도록 내 덱에서 뽑아요. 그중 2장을 내고, 안 쓴 카드는 다음 라운드까지 손에 남아요. 뽑을 카드가 떨어지면 버린 카드를 섞어 다시 뽑아요.</li><li><b>경매.</b> 모두 몰래 금화를 걸고, 많이 건 순서로 카드를 1장씩 가져가요. 산 카드는 바로 손에 들어와서 이번 라운드부터 쓸 수 있어요. 무엇을 샀는지 모두가 보지만, 암거래 카드는 산 사람만 알아요.</li><li><b>선언.</b> 손패 1장을 뒤집어 내며 이름을 말해요. 거짓말이어도 아무도 의심하지 않으면 그 효과가 그대로 나와요. 한 라운드에 2번 해요.</li><li><b>의심.</b> 거짓말을 잡으면 명성 +3, 들킨 쪽은 신용 -1. 진짜였다면 의심한 쪽이 상대에게 금화 2를 줘요.</li><li><b>신용이 0이 되면</b> 명성 2를 잃고, 그 라운드엔 거짓말과 의심을 못 해요. 다음 라운드에 신용 1로 돌아와요.</li><li><b>여러 명이 의심하면</b> 카드를 낸 사람 다음 차례부터 가장 가까운 한 명만 인정돼요.</li></ol><p><b>점수</b> = 명성 + 신용 + 금화 3개당 1점 + 비밀 목표</p><div class="kinds">${E.KINDS.map((k) => `<div>${pic(k)}<p><b>${k}</b><br>${E.INFO[k]}</p></div>`).join('')}</div><h2>상인의 재주</h2><div class="skills">${SEAT.map(skill).join('')}</div><p>덱의 절반쯤은 효과 없는 '빈 가면'으로 시작해요. 그래서 처음엔 거짓말이 필요해요. 경매에서 카드 대신 빈 가면을 1장씩 없앨 수도 있어요.</p>`;


  // ---------- 사람에게 묻기 ----------
  // limit초가 지나면 late()가 대신 답한다. soft는 읽기만 하는 화면
  const ask = (html, wire, limit = 0, late = null, soft = false, dim = false) => new Promise((res) => { const id = run, p = $('act'), ok = (v) => { p.onclick = null; clock = null; onCard = onSeat = null; pickSlot = (i) => { const c = mk.find((o) => o.slot.id === i); if (c) look(c.k === '암거래' ? '암거래' : c.k); }; $('seats').className = ''; if (id === run) res(v); }; F.speed = 1; clock = limit ? { all: limit, left: limit, at: performance.now(), soft, out: () => { if (id === run) ok(late?.()); } } : null; act(html, dim); wire(p, ok); });
  const cap1 = (k) => (real ? LIMIT[k] : 0);
  const sr = (a) => `<div class="sr">${a.join('')}</div>`; // 키보드와 화면낭독기로도 카드를 고를 수 있게
  const H = {
    goal: (q) => ask(`<h2>오늘 밤, 무엇을 노릴까요?</h2>${ex('<p class="sub">나만 아는 비밀 목표예요. 끝날 때 이루면 점수를 더 받아요.</p>')}<div class="scrolls">${q.opts.map((o) => `<button data-v="${o}"><b>${o}</b><span>${E.GOALS[o].d}</span><i>+${E.GOALS[o].p}점</i></button>`).join('')}</div>`, (p, ok) => { p.onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) ok(b.dataset.v); }; }, cap1('goal'), () => { note(`시간 초과. 첫 번째 목표 ${q.opts[0]}`); return q.opts[0]; }, false, true),
    bid(q) {
      let v = 0; const max = q.p.gold; phase = '경매'; $('phase').textContent = phase;
      return ask(`<h2>금화를 몰래 걸어요</h2><p class="sub" id="tip">${ex('많이 걸수록 먼저 골라요. 카드를 누르면 능력이 보여요.')}</p>${tip('0을 걸어도 남은 카드 1장은 가져가요.')}<div class="row"><button class="coinb" data-d="-1" aria-label="줄이기">−</button><output class="coin" id="bid">0</output><button class="coinb" data-d="1" aria-label="늘리기">+</button><button class="go" data-ok>금화 걸기</button></div>${sr(q.slots.map((s) => `<button data-s="${s.id}">${s.black ? '암거래' : s.k} 능력 보기</button>`))}`, (p, ok) => {
        pickSlot = (id) => { picked = id; $('tip').innerHTML = slotInfo(q.slots.find((o) => o.id === id)); place(); };
        p.onclick = (e) => { const d = e.target.closest('[data-d]'), s = e.target.closest('[data-s]'); if (d) { v = Math.max(0, Math.min(max, v + +d.dataset.d)); $('bid').textContent = v; } if (s) pickSlot(+s.dataset.s); if (e.target.closest('[data-ok]')) { picked = null; F.pay({ x: 90, y: L.h - 40 }, { x: L.w / 2, y: L.h * .42 }, v); ok(v); } }; }, cap1('bid'), () => { picked = null; note(`시간 초과. 금화 ${num(v)} 걸었어요`); return v; });
    },
    pick(q) {
      picked = null; return ask(`<h2>어떤 카드가 탐나요?</h2><p class="sub" id="tip">${ex(q.bid ? `금화 ${num(q.bid)} 내고 한 장 가져가요.` : '한 장 공짜로 가져가요.', q.bid ? `금화 -${q.bid}` : '')}</p>${tip('빈 가면을 없애면 진짜 카드가 더 자주 뽑혀요.')}<div class="row">${q.can ? `<button class="ghost" data-drop>${ex('안 사고 빈 가면 1장 태우기', '빈 가면 태우기')}</button>` : ''}<button class="go" data-ok disabled>가져가기</button></div>${sr(q.slots.map((s) => `<button data-s="${s.id}">${s.black ? '암거래' : s.k}</button>`))}`, (p, ok) => {
        pickSlot = (id) => { if (picked === id) return ok(id); picked = id; $('tip').innerHTML = slotInfo(q.slots.find((o) => o.id === id)); p.querySelector('[data-ok]').disabled = false; place(); };
        p.onclick = (e) => { const s = e.target.closest('[data-s]'); if (s) pickSlot(+s.dataset.s); if (e.target.closest('[data-drop]')) ok('drop'); if (e.target.closest('[data-ok]') && picked !== null) ok(picked); }; }, cap1('pick'), () => { note('시간 초과. 카드를 자동으로 골랐어요'); return picked ?? q.slots[0].id; });
    },
    // 카드를 고르고 → 뭐라고 말할지 고르고 → 대상을 정한다
    act(q) {
      const { p: m, g } = q; let card = -1, claim = null, target = null, ts = [];
      const rest = '<button class="ghost" data-rest>버리고 금화 +1</button>', keys = sr(m.hand.map((k, i) => `<button data-c="${i}">손패 ${k}</button>`));
      const draw = () => {
        if (card < 0) return `<h2>${ex('내 차례, 무엇을 낼까요?', '내 차례!')}</h2>${tip('이번 라운드에 2장까지 낼 수 있고, 안 쓴 카드는 손에 남아요.')}${ex('<p class="sub">손에 쥔 카드를 누르세요</p>')}${keys}`;
        const k = m.hand[card];
        if (!claim) return `<h2>${ex(k === E.BLANK ? '빈 가면이에요. 뭐라고 속일까요?' : `진짜는 ${k}. 뭐라고 말할까요?`, '뭐라고 말할까요?')}</h2>${m.credit > 0 ? '' : `<p class="sub"><b class="lie">신용이 0</b>${ex('이라 이번 라운드엔 거짓말을 못 해요. 진짜 카드를 내거나 버리세요.', ', 거짓말 불가')}</p>`}<div class="names">${E.KINDS.map((x) => `<button data-k="${x}" ${E.why(g, m, x) ? 'disabled' : ''} class="${x === k ? 'real' : ''}"><img src="${icon(x)}" alt=""><b>${x}</b><span>${x === '광대' && g.last ? `${g.last} 따라하기` : SHORT[x].slice(0, 2).join('<br>')}</span></button>`).join('')}</div><div class="row">${rest}</div>${keys}`;
        const truth = k === claim, pub = m.pub[claim] || 0;
        return `<h2>“${claim}” <em class="${truth ? 'true' : 'lie'}">${truth ? '진짜' : '거짓말'}</em></h2>${real ? (truth && claim !== '광대' ? '' : `<p class="sub">${[claim === '광대' ? `${g.last} 따라 하기` : '', truth ? '' : `공개된 내 ${claim} <b>${pub}장</b>${m.hidden ? `, 비밀 <b>${m.hidden}장</b>` : ''}`].filter(Boolean).join(' · ')}</p>`) : `<p class="sub">${claim === '광대' ? `${g.last}: ${E.INFO[g.last]}` : E.INFO[claim]}<br>${truth ? '의심받으면 오히려 명성 +1, 금화 +2예요.' : `${m.trick ? '들켜도 이번엔 도깨비불이 신용을 지켜 줘요.' : '들키면 신용 -1.'} 남들이 아는 내 ${claim} 카드는 <b>${pub}장</b>${m.hidden ? `, 정체 모를 카드 <b>${m.hidden}장</b>` : ''}`}</p>`}${ts.length ? `<div class="row"><span>누구를 노릴까요?</span>${ts.map((o) => `<button class="ghost" data-t="${o.i}" aria-pressed="${o.i === target}">${full(o)}</button>`).join('')}</div>` : ''}<div class="row">${m.credit > 0 ? `<button class="ghost" data-back>${truth ? '다른 이름으로 속이기' : '이름 바꾸기'}</button>` : ''}${rest}<button class="go" data-ok ${ts.length && target === null ? 'disabled' : ''}>${ts.length && target === null ? '대상을 고르세요' : '이렇게 말하기'}</button></div>${keys}`; };
      return ask(draw(), (p, ok) => {
        const again = () => { ts = claim && E.needsTarget(claim, g.last) ? E.targets(g, m, claim) : []; if (ts.length === 1) target = ts[0].i; F.fan(260, true, card); act(draw(), card >= 0 && !claim); $('seats').className = ts.length ? 'aim' : ''; onSeat = ts.length ? (i) => { if (ts.some((o) => o.i === i)) { target = i; again(); } } : null; };
        const done = (v) => { played = v.card; ok(v); };
        onCard = (i) => { card = i; const k = m.hand[i]; claim = k !== E.BLANK && !E.why(g, m, k) ? k : null; target = null; again(); }; F.fan(260, true, -1);
        p.onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
          if (d.c !== undefined) return onCard(+d.c); if ('rest' in d) return done({ claim: null, card: card >= 0 ? card : Math.max(0, m.hand.indexOf(E.BLANK)) }); if ('ok' in d) return done({ claim, card, target });
          if (d.k) { claim = d.k; target = null; if (m.credit <= 0) card = m.hand.indexOf(claim); } if ('back' in d) claim = null; if (d.t !== undefined) target = +d.t; again(); }; }, cap1('act'), () => { note('시간 초과. 카드 1장을 버리고 쉬었어요'); played = Math.max(0, m.hand.indexOf(E.BLANK)); return { claim: null, card: played }; });
    },
    doubt(q) {
      const o = q.by, n = o.pub[q.k] || 0; bubble(null); return ask(`<h2>${full(o)}: ${`“${q.k}”`}${q.t ? ` <small>대상 ${nm(q.t)}</small>` : ''}</h2>${real ? `<p class="sub">${q.k === '광대' ? `${q.g.last} 따라 하기 · ` : ''}덱 ${E.deckSize(o)}장 중 <b>${n}장</b>${o.hidden ? `, 비밀 <b>${o.hidden}장</b>` : ''}</p>` : `<p class="sub">${q.k === '광대' ? `${q.g.last}: ${E.INFO[q.g.last]}` : E.INFO[q.k]}<br>${!n && !o.hidden ? `<b class="lie">${full(o)}의 덱에는 ${q.k} 카드가 없어요!</b>` : `${full(o)}의 덱 ${E.deckSize(o)}장 중 ${q.k} <b>${n}장</b>${o.hidden ? `, 정체 모를 카드 <b>${o.hidden}장</b>` : ''}`}</p>`}<div class="row duel"><button class="call" data-v="1"><b>거짓말!</b><span>${q.p.id === 'owl' ? ex('맞히면 명성 +3, 금화 +2<br>틀리면 금화 -2', '명성 +3, 금화 +2 / 금화 -2') : ex('맞히면 명성 +3<br>틀리면 금화 -2', '명성 +3 / 금화 -2')}</span></button><button class="letgo" data-v="0"><b>믿어준다</b>${ex('<span>그대로 넘어가요</span>')}</button></div>`, (p, ok) => { p.onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) ok(b.dataset.v === '1'); }; }, cap1('doubt'), () => { note('시간 초과. 의심하지 않고 넘어갔어요'); return false; }); },
  };

  // ---------- 카드 뽑기 ----------
  async function deal() {
    const id = run, m = G.ps[me], mix = m.mix, first = G.round === 0 && !real, off = () => id !== run; let d = mix < 0 ? m.draw.length + 3 - m.kept : mix - m.kept, c = mix < 0 ? m.disc.length : m.draw.length + 3 - mix; F.fan(0, false, -1); piles(d, c); cap(`${G.round + 1}라운드`, G.round === G.rounds - 1 ? NIGHT[7] : NIGHT[G.round % 7]); await pace(1500); if (off()) return;
    for (let i = m.kept; i < 3; i++) {
      if (off()) return; if (i === mix) { cap(ex('뽑을 카드가 떨어졌어요', '카드 섞는 중'), ex('버린 카드를 섞어 다시 쌓아요')); await pace(700); await Promise.all(Array.from({ length: Math.min(7, c) }, async (_, j) => { await pace(j * 80); if (off()) return; const x = F.card(null, { ...L.disc, z: .4 }); await F.to(x, { ...L.draw, rz: (j % 2 ? 1 : -1) * 3.1416 }, 520, 'io', 90); F.kill(x); })); if (off()) return; d = c; c = 0; piles(d, c); await pace(350); }
      const k = m.hand[i], x = F.card(k, { ...L.draw, ...back, rx: -.35, z: 1 }); d--; piles(d, c); cap(k, first ? about(k) : ex(SHORT[k].join(', '))); x.glow = .8; await F.to(x, { x: L.w / 2, y: $('act').getBoundingClientRect().top - L.ch * .72, h: L.ch * 1.3, ry: 0, rx: 0, z: 1.4 }, 620, 'out'); if (off()) return; await pace(first ? 1700 : 480); if (off()) return; F.hold.push(x); bind(x); await F.fan(400, false, -1);
    }
    if (off()) return; real ? act('') : cap('모두 손패를 채웠어요'); await Promise.all(G.ps.filter((p) => p.i !== me).flatMap((p) => [0, 1, 2].slice(p.kept).map(async (j) => { await pace(j * 100); if (off()) return; const q = chest(p), x = F.card(null, { x: L.w / 2, y: L.h * .5, h: 60, z: .2 }); await F.to(x, { x: q.x + (j - 1) * 14, y: q.y, h: 44, rz: (j - 1) * -.2 }, 460, 'io', 40); await F.fade(x, {}, 200); })));
  }

  // ---------- 일어난 일 보여주기 ----------
  let passed = false, myLie = false;
  const V = {
    async start() {
      log = []; phase = '비밀 목표'; const m = G.ps[me], w = m.id === 'rabbit' ? bag(m) : ''; if (w) say(`(나만) 보따리 속 카드: ${w}`); if (quiet) return; const mineToo = `<p class="sub">${w ? `보따리 속에는 <b>${w}</b> 카드가 있어요` : `나는 ${full(m)}. ${pow(m).d}`}</p>`;
      if (real) { act(`<h2>${pow(m).n}</h2>${mineToo}`, true); await pace(2600); } else await ask(`<h2>상인마다 재주가 하나씩 있어요</h2><div class="skills onact">${SEAT.map((x) => skill(x).replace('<div>', x === m.id ? '<div class="own">' : '<div>')).join('')}</div>${w ? mineToo : ''}<div class="row"><button class="go next" data-ok>다음</button></div>`, (p, ok) => { p.onclick = (e) => { if (e.target.closest('[data-ok]')) ok(); }; }, 0, null, false, true);
    },
    // 고양이의 노잣돈
    async toll(x) { say(`${nm(x.p)}: 노잣돈 금화 +${x.x}`); if (quiet) return; clearMid(); bubble(null); voice(x.p, 'toll'); cap(`${x.p.i === me ? '노잣돈을 챙겼어요' : `${J(full(x.p), '이', '가')} 노잣돈을 챙겨요`}`, `금화 +${x.x}`); F.pay({ x: L.w / 2, y: L.h * .42 }, chest(x.p), x.x); seats(); float(x.p, `금화 +${x.x}`); await pace(real ? 1100 : 1500); },
    async round(x) { say(`— ${x.g.round + 1}라운드 —`); phase = '카드 뽑기'; tags = {}; if (quiet) return; bubble(null); clearMid(); tagsOn(); seats(); },
    async hands(x) { if (!quiet) { await deal(); if (!G || quiet) return; stall(x.g.slots); phase = '경매'; seats(); cap(ex('경매를 시작해요', '경매 시작'), ex('오늘 밤 들어온 카드들이에요')); await pace(1100); } phase = '경매'; },
    async bids(x) { say(`건 금화: ${x.order.map((p) => `${nm(p)} ${x.bids[p.i]}`).join(', ')}`); if (quiet) return; tags = {}; x.order.forEach((p, i) => { tags[p.i] = `<b>${x.bids[p.i]}</b><span>${i + 1}번째</span>`; }); tagsOn(); cap(ex('금화를 공개해요!', '금화 공개!'), ex(`${x.order.map((p) => nm(p)).join(' › ')} 순으로 골라요`)); await pace(real ? 1800 : 2400); },
    async buy(x) {
      const mineToo = x.p.i === me, b = x.slot.black; say(`${who(x.p)} ${b ? `암거래 카드를 샀어요${mineToo ? ` (정체: ${x.slot.k})` : ''}` : `${J(x.slot.k, '을', '를')} 샀어요`}`); if (quiet) return; seats(x.p.i); const c = mk.find((o) => o.slot === x.slot || o.slot.id === x.slot.id); mk = mk.filter((o) => o !== c); picked = null; c.busy = true; c.tap = null; c.bob = 0; c.glow = .7; if (x.bid) { F.pay(chest(x.p), { x: L.w / 2, y: L.h * .4 }, x.bid); float(x.p, `금화 -${x.bid}`, 1); }
      if (!mineToo) voice(x.p, b ? 'black' : 'buy'); cap(`${who(x.p)} ${b ? '암거래 카드를' : J(x.slot.k, '을', '를')} 샀어요`, ex(mineToo ? '내 손에 들어왔어요. 이번 라운드에 바로 쓸 수 있어요' : b ? '정체는 산 사람만 알아요' : ''));
      if (mineToo) { const s = { x: L.w / 2, y: $('act').getBoundingClientRect().top - L.ch * .72, h: L.ch * 1.25, rx: 0, rz: 0, z: 1.4 }; await F.to(c, s, 420, 'out'); if (b) { await F.to(c, { ry: Math.PI / 2 }, 200); F.look(c, x.slot.k); c.s.ry = -Math.PI / 2; await F.to(c, { ry: 0 }, 240); cap(`정체는 ${x.slot.k}!`, ex('나만 알아요. 내 손에 들어왔어요')); await pace(1300); } await pace(700); c.busy = false; F.hold.push(c); bind(c); await F.fan(520, false, -1); hand(); await pace(500); }
      else { const q = chest(x.p); await F.to(c, { x: q.x, y: q.y, h: 90, z: .4 }, 560, 'io', 30); await pace(500); F.fade(c, { h: 40 }); }
      tags[x.p.i] = `<img src="${icon(b ? '암거래' : x.slot.k)}" alt=""><span>${b ? '암거래' : x.slot.k}</span>`; tagsOn(); await this.sold();
    },
    async drop(x) { say(`${who(x.p)} 카드를 사지 않고 자기 덱의 빈 가면 1장을 없앴어요`); if (quiet) return; seats(x.p.i); voice(x.p, 'drop'); cap(`${who(x.p)} 빈 가면 1장을 태웠어요`, ex('카드를 사는 대신 덱을 가볍게 했어요')); const q = x.p.i === me ? { x: L.w / 2, y: L.top - 90 } : chest(x.p), c = F.card(E.BLANK, { x: q.x, y: q.y, h: 40, z: 1, o: 0 }); await F.to(c, { h: 110, o: 1, y: q.y - 20 }, 420, 'out'); await pace(450); await F.fade(c, { y: q.y - 120, rz: .6, h: 60 }, 600); if (x.p.i === me) piles(G.ps[me].draw.length, G.ps[me].disc.length); tags[x.p.i] = `<img src="${icon(E.BLANK)}" alt=""><span>빈 가면 태움</span>`; tagsOn(); await this.sold(); },
    async sold() { if (Object.values(tags).some((t) => t.startsWith('<b>'))) { await pace(500); return; } bubble(null); await tell(`<h2>경매 끝!</h2>${ex('<p class="sub">누가 뭘 샀는지 기억해 두세요. 거짓말을 잡을 단서예요.</p>')}`, 4500, 2000); wipe(); tags = {}; tagsOn(); },
    async turn(x) { phase = `카드 ${x.g.act + 1}/2`; if (quiet) return; clearMid(); bubble(null); seats(x.p.i); if (x.p.i !== me) { voice(x.p, 'think'); cap(`${full(x.p)}의 차례`); await pace(1300); } },
    async rest(x) { say(`${nm(x.p)}: 카드를 버리고 쉬었어요. 금화 +1`); if (quiet) return; voice(x.p, 'rest'); if (x.p.i === me) { const c = F.hold.splice(played, 1)[0]; c.tap = null; F.fan(260, false, -1); await F.to(c, { ...L.disc, ry: Math.PI, rx: -.35, z: .4 }, 460, 'io', 40); F.kill(c); piles(G.ps[me].draw.length, G.ps[me].disc.length); hand(); } float(x.p, '금화 +1'); F.pay({ x: L.w / 2, y: L.h * .4 }, chest(x.p), 1); seats(x.p.i); await tell(`<h2>${x.p.i === me ? '한숨 돌렸어요' : `${J(full(x.p), '은', '는')} 쉬어 가요`}</h2>${ex('<p class="sub">카드 1장을 버리고 금화 +1</p>')}`, 2600, 1400); },
    async claim(x) {
      say(`${nm(x.p)}: "${x.k}"${x.t ? `, 대상 ${nm(x.t)}` : ''}${x.open ? ' (앞면으로 냄)' : ''}`); if (quiet) return; seats(x.p.i); passed = false; cap(`${nm(x.p)}: “${x.k}”`, [x.t ? `${x.t.i === me ? '나를' : J(full(x.t), '을', '를')} 노려요` : '', x.open ? ex('신용이 0이라 앞면으로 냈어요', '앞면 공개') : ex(x.p.i === me ? '모두가 내 표정을 살펴요' : '믿어도 될까요?')].filter(Boolean).join('. ')); const fib = x.p.i === me && G && F.hold[played]?.k !== x.k; myLie = fib; x.t ? voice(x.p, 'aim', x.k, x.t) : voice(x.p, 'claim', x.k);
      let c; if (x.p.i === me) { c = F.hold.splice(played, 1)[0]; c.tap = null; F.fan(300, false, -1); } else { const q = chest(x.p); c = F.card(x.open ? x.k : null, { x: q.x, y: q.y, h: 40, ...(x.open ? {} : back) }); } c.glow = 0; mid = c; c.busy = true; await F.to(c, { ...midAt(), ry: x.open ? 0 : Math.PI }, 620, 'io', 50); c.busy = false; hand(); place(); await pace(1500);
    },
    async pass(x) { say('아무도 의심하지 않음'); if (quiet) return; passed = true; cap(x.p.i !== me ? '아무도 나서지 않아요' : myLie ? '감쪽같이 속였어요' : '모두 믿어 줬어요', real ? '' : note1); await pace(real ? 900 : 1700); },
    async doubt(x) { say(`${who(x.d)} 의심!`); if (quiet) return; x.d.i === me ? voice(x.p, 'dare') : voice(x.d, 'doubt'); if (x.p.i !== me) api.suspect(x.p.id, true); cap(`${who(x.d)} ${x.p.i === me ? '나를' : J(full(x.p), '을', '를')} 의심해요!`, x.d.i !== me && x.yes.some((o) => o.i === me) ? '나보다 차례가 가까워서 먼저예요' : ex('가면을 벗겨 봅시다…')); if (mid) mid.glow = 1; await pace(real ? 1500 : 1900); },
    async reveal(x) {
      const owl = !x.truth && x.d.id === 'owl', gain = owl ? `, 금화 +${E.RULE.power.owl}` : '', loss = x.saved ? `도깨비불로 신용 유지, 금화 +${E.RULE.power.fox}` : '신용 -1';
      say(x.truth ? `진짜 ${x.k}였음. ${nm(x.d)} 금화 -2` : `거짓말! "${x.k}"${bat(x.k) ? '이라던' : '라던'} 카드는 ${x.card}. ${nm(x.d)} 명성 +3${gain}, ${nm(x.p)} ${loss}`); if (quiet) return; if (mid) { mid.busy = true; F.look(mid, x.card); await F.to(mid, { h: L.stage.h * 1.15, ry: 0, z: 1 }, 620, 'back'); mid.busy = false; } const st = $('stamp'), r = midAt(); st.className = x.truth ? 'ok' : 'no'; st.textContent = x.truth ? '진짜' : '거짓'; st.style.left = r.x + r.h * .3 + 'px'; st.style.top = r.y - r.h * .28 + 'px'; st.hidden = false; await pace(500); seats(x.p.i);
      if (x.truth) { float(x.p, '명성 +1'); float(x.d, '금화 -2', 1); F.pay(chest(x.d), chest(x.p), 2); api.suspect(x.p.id, false); voice(x.p, 'truth'); } else { float(x.d, '명성 +3'); if (owl) { float(x.d, `금화 +${E.RULE.power.owl}`); F.pay({ x: L.w / 2, y: L.h * .42 }, chest(x.d), E.RULE.power.owl); } if (x.saved) { float(x.p, `금화 +${E.RULE.power.fox}`); F.pay({ x: L.w / 2, y: L.h * .42 }, chest(x.p), E.RULE.power.fox); if (x.p.i !== me) api.burst(x.p.id, null, '#4fe6d2'); } else float(x.p, '신용 -1', 1); voice(x.p, x.saved ? 'wisp' : 'caught'); }
      if (x.truth) { cap(`진짜 ${J(x.k, '이었어요', '였어요')}`, ex(`${J(nm(x.d), '은', '는')} 금화 -2 · ${J(nm(x.p), '은', '는')} 명성 +1, 금화 +2`)); await pace(real ? 1900 : 2300); } else await tell(real ? `<h2 class="lie">${x.p.i === me ? '들켰어요!' : `사실은 ${x.card}!`}</h2>${x.saved ? '<p class="sub wisped">도깨비불! 신용을 지켰어요</p>' : ''}` : `<h2 class="lie">${x.p.i === me ? '들켰어요!' : '거짓말이었어요!'}</h2><p class="sub">${J(x.k, '이', '가')} 아니라 <b>${J(x.card, '이었어요', '였어요')}</b>. 능력은 사라져요<br>${J(nm(x.d), '은', '는')} 명성 +3${gain} · ${J(nm(x.p), '은', '는')} ${loss}</p>`, 4200, 2400); st.hidden = true; if (!x.truth) { api.suspect(x.p.id, false); bubble(null); }
    },
    async effect(x) {
      const same = x.k === '광대' ? `광대가 ${J(x.e, '을', '를')} 따라 해요. ` : '', to = x.t && (x.t.i === me ? '나' : full(x.t)), txt = { 상인: '금화 +4', 도둑: x.t ? `${to}에게서 금화 ${num(x.x)} 훔침` : '훔칠 상대가 없음', 경비: '명성 +1, 금화 +2, 공격 막기', 정보상: `금화 +3${x.t ? `, ${to === '나' ? '내' : to + '의'} 손패를 엿봄` : ''}`, 귀족: '금화 -6, 명성 +5', 자객: `명성 +1${x.t ? `, ${to === '나' ? '내' : to + '의'} 명성 -${x.x}` : ''}`, 사제: '명성 +1, 신용 +1' }[x.e]; say(`${same}${x.e}: ${txt}`); if (x.seen && x.p.i === me) say(`(나만) ${full(x.t)}의 손패에서 본 카드: ${x.seen}`); if (quiet) return; bubble(null);
      const mids = { x: L.w / 2, y: L.h * .42 }, me1 = chest(x.p); if (x.e === '도둑' && x.t) F.pay(chest(x.t), me1, x.x); else if (x.e === '귀족') F.pay(me1, mids, 6); else F.pay(mids, me1, { 상인: 4, 경비: 2, 정보상: 3 }[x.e] || 0);
      const f = { 상인: ['금화 +4'], 도둑: x.x ? [`금화 +${x.x}`] : [], 경비: ['명성 +1', '금화 +2'], 정보상: ['금화 +3'], 귀족: ['명성 +5', '금화 -6'], 자객: ['명성 +1'], 사제: ['명성 +1', '신용 +1'] }[x.e]; await pace(350); seats(x.p.i); for (const t of f) float(x.p, t); if (x.t && x.x) float(x.t, `${x.e === '도둑' ? '금화' : '명성'} -${x.x}`, 1); if (x.t && x.x) voice(x.t, 'hit'); if (x.p.i !== me) api.burst(x.p.id, x.t && x.t.i !== me ? x.t.id : null);
      if (x.seen && x.p.i === me) { clearMid(x.p); const q = chest(x.t), c = F.card(x.seen, { x: q.x, y: q.y, h: 40, ...back }); mid = c; c.busy = true; act(`<h2>${full(x.t)}의 손에 ${J(x.seen, '이', '가')} 있어요</h2>${ex('<p class="sub">나만 봤어요. 의심할 때 써먹으세요.</p>')}`); await F.to(c, { ...midAt(), ry: 0 }, 620, 'out'); c.busy = false; await gate(`<h2>${full(x.t)}의 손에 ${J(x.seen, '이', '가')} 있어요</h2>${ex('<p class="sub">나만 봤어요. 의심할 때 써먹으세요.</p>')}`, 4000); clearMid(x.t); }
      else { await tell(`<h2>${nm(x.p)}: ${txt}</h2>${passed && !real && G.round < 3 ? `<p class="sub">${note1}</p>` : ''}`, 2600, 1700); clearMid(x.p); }
    },
    async end() { if (quiet) return; clearMid(); bubble(null); cap('라운드 끝', ex('안 쓴 카드는 손에 남겨 둬요')); await pace(700); seats(); await pace(500); },
    async over(x) { phase = '결과';
      store.set(null); clearMid(); bubble(null); seats(); const w = x.rank[0].p; if (w.i !== me) { api.crown(w.id); voice(w, 'win'); } cap(w.i === me ? '내가 이겼어요!' : `${J(full(w), '이', '가')} 이겼어요`); await pace(2600); bubble(null);
      sheet(`<h2>${w.i === me ? '이겼어요!' : `${full(w)} 상인의 승리`}</h2><table><thead><tr><th>상인</th><th>명성</th><th>신용</th><th>금화</th><th>목표</th><th>합계</th></tr></thead><tbody>${x.rank.map(({ p, s }) => `<tr class="${p.i === me ? 'mine' : ''}"><th>${full(p)}${p.i === me ? ' (나)' : ''}</th><td>${s.vp}</td><td>${s.credit}</td><td>${s.coin}</td><td>${s.goal}</td><td><b>${s.total}</b></td></tr>`).join('')}</tbody></table><ul>${x.rank.map(({ p, s }) => `<li><b>${full(p)}</b> ${p.goal} ${s.hit ? '성공' : '실패'}, 안 들킨 거짓말 ${p.lies}번, 잡은 거짓말 ${p.catches}번</li>`).join('')}</ul><div class="row act"><button data-home>처음으로</button><button class="go" data-again>한 판 더</button></div>`, 'end');
    },
  };

  async function go(cfg) { // cfg: 씨앗, 내 자리, 지금까지의 내 답. 답을 다시 넣으면 같은 판이 이어진다
    const id = ++run; clock = null; onCard = onSeat = skip = null; mk = []; mid = null; tags = {}; $('tags').innerHTML = ''; $('stamp').hidden = true; talk = null; real = cfg.mode === 'real'; $('b-fast').hidden = real; if (real) auto = false; me = cfg.me; save = cfg; quiet = cfg.a.length > 0; const old = [...cfg.a]; cfg.a = [...old]; let used = 0; const it = E.play(SEAT, cfg.seed), R = E.rngOf(cfg.seed + 9); shut(); $('home').hidden = true; $('game').hidden = false; api.mode(true, SEAT[me]); $('act').innerHTML = ''; api.follow = follow;
    let a; while (id === run) { const n = it.next(a); if (n.done) break; const q = n.value; a = undefined; G = q.g; window.__s = { G, me, q };
      if (q.ask) { if (q.p.i === me) { if (used < old.length) a = old[used++]; else { if (quiet) { quiet = false; restage(q); } seats(q.ask === 'doubt' ? q.by.i : q.p.i); a = await H[q.ask](q); if (id !== run) return; cfg.a.push(a); store.set(cfg); } } else { a = think(q, R, cfg.lv); if (q.ask === 'act' && !quiet) await pace(400); } }
      else await V[q.ev]?.(q); }
  }
  // 저장한 판을 이어할 때 탁자를 그때 모습으로 되돌린다
  function restage(q) { const m = G.ps[me]; if (!m.goal) return; hand(); piles(m.draw.length, m.disc.length); if (q.ask === 'bid' || q.ask === 'pick') { phase = '경매'; stall(q.slots); } if (q.ask === 'doubt') { mid = F.card(null, { ...midAt(), ...back }); } }
  function leave() { run++; skip = null; clock = null; onCard = onSeat = null; bubble(null); tags = {}; $('tags').innerHTML = ''; $('stamp').hidden = true; G = null; mk = []; mid = null; api.follow = null; for (const k of SEAT) api.suspect(k, false); F.clear(); $('game').hidden = true; $('home').hidden = false; shut(); api.mode(false); }
  // 시작 창: 가면, 방식, 상대 실력을 고른다
  function begin() {
    const s = store.get(), last = store.pref(), v = { p: SEAT.includes(last?.who) ? last.who : 'fox', m: MODE[last?.mode] ? last.mode : 'learn', lv: LEVEL[last?.lv] ? last.lv : 'easy' };
    const set = (k, x) => { v[k] = x; $('sheet').querySelectorAll(`[data-${k}]`).forEach((b) => b.setAttribute('aria-pressed', b.dataset[k] === x)); if (k === 'p') $('whose').innerHTML = `${WHO[x]}<br><b>${E.POWER[x].n}.</b> ${E.POWER[x].d}`; };
    sheet(`<h2>어떤 가면을 쓸까요?</h2><div class="masks">${SEAT.map((x) => `<button data-p="${x}"><img src="${FACES[x]}" alt=""><b>${NAME[x]}</b></button>`).join('')}</div><p class="whose" id="whose" aria-live="polite"></p>
      <div class="plaques">${Object.entries(MODE).map(([x, [n, d]]) => `<button data-m="${x}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
      <h3>상대의 실력</h3><div class="lamps">${Object.entries(LEVEL).map(([x, [n, d]], i) => `<button data-lv="${x}"><i>${'<u></u>'.repeat(i + 1)}</i><b>${n}</b><span>${d}</span></button>`).join('')}</div>
      <div class="row act"><button data-x>닫기</button><button data-rules>규칙</button>${s ? '<button data-resume>이어하기</button>' : ''}<button class="go" data-start>새 판 시작</button></div>`, 'begin');
    for (const k in v) set(k, v[k]);
    $('sheet').onclick = (e) => {
      const at = (q) => e.target.closest(`[data-${q}]`); for (const k of ['p', 'm', 'lv']) if (at(k)) { set(k, at(k).dataset[k]); if (k === 'm') set('lv', v.m === 'real' ? 'hard' : 'easy'); }
      if (at('rules')) { store.pref({ mode: v.m, lv: v.lv, who: v.p }); sheet(RULES + '<button class="go" data-begin>돌아가기</button>'); }
      if (at('start')) { store.pref({ mode: v.m, lv: v.lv, who: v.p }); go({ mode: v.m, lv: v.lv, seed: Math.floor(Math.random() * 1e9), me: SEAT.indexOf(v.p), a: [] }); }
      if (at('resume') && s) go(s);
    };
  }
  document.addEventListener('click', (e) => { const t = e.target; if (t.closest('[data-begin]')) return begin(); if (t.closest('[data-x]')) shut(); if (t.closest('[data-deck]') && G) mine(); if (t.closest('[data-again]')) go({ mode: save.mode, lv: save.lv, seed: Math.floor(Math.random() * 1e9), me, a: [] }); if (t.closest('[data-home]') || t.closest('[data-quit]')) leave(); const s = t.closest('.seat'); if (s && G) { const i = +s.dataset.i; onSeat && i !== me ? onSeat(i) : peep(G.ps[i]); } if (t.closest('[data-goal]') && G) { const o = G.ps[me].goal; sheet(`<h2>비밀 목표: ${o}</h2><p>${E.GOALS[o].d} 지금 <b>${E.GOALS[o].now(G.ps[me])}</b></p><p>게임이 끝났을 때 이루면 +${E.GOALS[o].p}점이에요. 다른 상인들은 몰라요.</p><button class="go" data-x>닫기</button>`); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('sheet').classList.contains('end')) shut(); });
  $('b-rule').onclick = () => sheet(RULES + '<button class="go" data-x>닫기</button>'); $('b-log').onclick = () => { sheet(`<h2>지금까지 있었던 일</h2><div class="log">${log.map((l) => `<p>${l}</p>`).join('')}</div><button class="go" data-x>닫기</button>`); const l = $('sheet').querySelector('.log'); l.scrollTop = l.scrollHeight; };
  $('b-fast').onclick = () => { auto = !auto; $('b-fast').setAttribute('aria-pressed', auto); if (auto && skip) skip(); }; $('b-quit').onclick = () => sheet('<h2>판을 나갈까요?</h2><p>지금까지 한 내용은 이 브라우저에 저장돼요. 나중에 이어서 할 수 있어요.</p><div class="row act"><button data-x>계속하기</button><button class="go" data-quit>나가기</button></div>');
  return { begin, go, get state() { return { G, me, quiet, log }; } };
}
