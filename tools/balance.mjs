// 거짓말을 얼마나 하는 사람이 유리한지 AI 난이도별로 잰다
// 사용: node tools/balance.mjs
import { play, rngOf } from '../src/engine.js'; import * as O from '../src/bots.js'; import OT from '../src/table.js'; import * as S from '../src/smart.js'; import B from '../src/brain.js'; O.setTable(OT); S.load(B);
const N=['fox','rabbit','cat','owl'];
const lv={easy:(q,R)=>O.answer(q,R),mid:(q,R)=>R()<.5?O.answer(q,R):S.answer(q,R),hard:(q,R)=>S.answer(q,R)};
const me={'정직(거짓말 0)':{lie:-99,doubt:0},'조금':{lie:-.6,doubt:0},'보통':{lie:0,doubt:0},'많이':{lie:.8,doubt:0},'아주 많이':{lie:2,doubt:0},'매번':{lie:99,doubt:0}};
for(const l in lv){console.log('상대',l);for(const m in me){const R=rngOf(5);let w=0,ly=0,ca=0,cl=0,pt=0,n=3000;for(let i=0;i<n;i++){const k=i%4,it=play(N,i+9e8);let a;for(;;){const x=it.next(a);if(x.done){w+=x.value[0].p.i===k;const z=x.value.find(r=>r.p.i===k);pt+=z.s.total;ly+=z.p.lies;break}const q=x.value;a=undefined;if(q.ask)a=q.p.i===k?S.answer(q,R,me[m]):lv[l](q,R);if(q.ev==='claim'&&q.p.i===k)cl++;if(q.ev==='reveal'&&q.p.i===k&&!q.truth)ca++}}console.log(m.padEnd(9),'승률',(w/n*100).toFixed(0)+'%','거짓말 비율',((ly+ca)/cl*100).toFixed(0)+'%','들킬 확률',((ca/(ly+ca)||0)*100).toFixed(0)+'%','점수',(pt/n).toFixed(1))}}
