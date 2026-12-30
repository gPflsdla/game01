// 어려움 AI를 지금 실력에서 이어서 훈련한다. 결과는 src/brain.js에 저장된다
// 사용: node tools/train.mjs 200   (훈련할 시간, 초)
import { play, rngOf } from '../src/engine.js'; import * as O from '../src/bots.js'; import OT from '../src/table.js'; import * as S from '../src/smart.js'; import fs from 'fs'; O.setTable(OT); 
const N=['fox','rabbit','cat','owl']; let R=rngOf(Date.now() % 1e6), table={}, C={};
// agents: {t:'old'|'new', s, w}
function run(ag,seed,learn){const it=play(N,seed);let a,cur;for(;;){const x=it.next(a);if(x.done)return x.value;const q=x.value;a=undefined;if(q.ask){const g=ag[q.p.i];a=g.t==='old'?O.answer(q,R,g.s):S.answer(q,R,g.s,g.w);if(learn&&q.ask==='act'&&a.claim){const e=q.g,pv=a.v;cur=null;const k=a.claim,L=e.rounds-e.round<=2?1/3:.55,m={상인:4*L,도둑:3*L*1.3,경비:1.45+2*L,정보상:3*L+.35,귀족:5-6*L,자객:2,사제:2.2}[k==='광대'?e.last:k];cur={key:S.keyOf(e,q.p,k,m,q.p.hand.length),has:q.p.hand[a.card]===k}}}
 else if(learn&&cur&&(q.ev==='pass'||q.ev==='doubt')){const c=C[cur.key]??=[2.5,5,2,6];for(let i=0;i<4;i++)c[i]*=.999;c[0]+=cur.has;c[1]++;c[2]+=q.ev==='doubt';c[3]++;table[cur.key]=[c[0]/c[1],c[2]/c[3]]}}}
const olds=()=>({t:'old',s:{lie:-.6+R()*1.5,doubt:-.4+R()*.8}}), news=(w)=>({t:'new',s:{lie:-.15+R()*.3,doubt:-.1+R()*.25},w});
const A0=(await import('../src/brain.js')).default;let w={...A0.w};table=structuredClone(A0.table); const sync=()=>S.load({table,w}); sync();
const train=(n)=>{for(let i=0;i<n;i++)run([0,1,2,3].map(()=>R()<.15?olds():news(w)),(R()*1e9)|0,true);sync()};
// 후보 1명 vs 예전 AI와 현재 최고가 섞인 셋: 승률
const fit=(c,n,base)=>{let win=0;for(let i=0;i<n;i++){const me=i%4,ag=[0,1,2,3].map((j)=>j===me?news(c):((i>>2)%4===1&&j===(me+1+(i>>4)%3)%4)?{t:'old',s:{lie:-.3+((i*7+j*3)%10)/12,doubt:-.2+((i*3+j)%5)/10}}:news(base));win+=run(ag,5e7+i)[0].p.i===me}return win/n};
train(5000); let bestF=fit(w,3000,w); console.log('시작',bestF);
const t0=Date.now(), LIM=(+process.argv[2] || 200) * 1000; let step=0, base={...w};
while(Date.now()-t0<LIM){const c={...w};for(const k in c)if(R()<.3)c[k]+=(k[0]==='k'?.35:k==='thr'||k==='lie'?.25:k==='gold'?.08:.4)*(R()*2-1);c.gold=Math.max(.33,c.gold);c.adapt=Math.max(0,c.adapt);const f=fit(c,1200,base);if(f>bestF-.004){const f2=fit(c,4000,base);if(f2>bestF+.002){w=c;bestF=f2;console.log(step,f2.toFixed(3));}}if(++step%60===0){train(2500);base={...w};bestF=fit(w,4000,base);console.log('갱신',step,bestF.toFixed(3))}}
train(4000);for(const k in w)w[k]=+w[k].toFixed(3);sync();
const T=Object.fromEntries(Object.entries(table).map(([k,v])=>[k,v.map(x=>+x.toFixed(3))]));fs.writeFileSync(new URL('../src/brain.js', import.meta.url),'// 스스로 수십만 판을 두며 맞춘 값\nexport default '+JSON.stringify({w,table:T})+';\n');
const vs=(mk,n)=>{let win=0;for(let i=0;i<n;i++){const me=i%4;win+=run([0,1,2,3].map(j=>j===me?news(w):mk()),9e7+i)[0].p.i===me}return (win/n).toFixed(3)};
console.log('새 AI 1명 vs 예전 AI 3명(기준 .25)',vs(()=>({t:'old',s:null}),4000),'vs 거짓말쟁이 셋',vs(()=>({t:'old',s:{lie:1,doubt:0}}),4000));
// 예전 AI 1명이 새 AI 셋 사이에서
const one=(s)=>{let win=0,n=4000;for(let i=0;i<n;i++){const me=i%4;win+=run([0,1,2,3].map(j=>j===me?{t:'old',s}:news(w)),7e7+i)[0].p.i===me}return (win/n).toFixed(3)};
console.log('예전 AI 1명 vs 새 AI 셋',one({lie:0,doubt:0}),'거짓말 많은 사람 역할',one({lie:.8,doubt:0}),'정직',one({lie:-9,doubt:0}));
let cl=0,db=0,ly=0,ca=0;for(let i=0;i<1500;i++){const it=play(N,i+3e6);let a;for(;;){const x=it.next(a);if(x.done){break}a=undefined;const q=x.value;if(q.ask)a=S.answer(q,R);if(q.ev==='claim')cl++;if(q.ev==='doubt')db++;if(q.ev==='reveal'&&!q.truth)ca++;if(q.ev==='over')ly+=q.g.ps.reduce((s,p)=>s+p.lies,0)}}
console.log('새 AI끼리: 거짓말',((ly+ca)/cl).toFixed(2),'의심',(db/cl).toFixed(2),'의심 적중',(ca/db).toFixed(2),w);
