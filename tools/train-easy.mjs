// 쉬움 AI가 쓰는 확률표를 만든다. 결과는 src/table.js에 저장된다
// 사용: node tools/train-easy.mjs
import { play, rngOf, score, needsTarget } from '../src/engine.js'; import * as B from '../src/bots.js'; import fs from 'fs';
const N4=['fox','rabbit','cat','owl'], C={}, R=rngOf(5); let learn=true;
function run(names,styles,seed,watch){const it=play(names,seed);let a,q,cur;while(true){const x=it.next(a);if(x.done)return x.value;q=x.value;a=undefined;if(q.ask){a=B.answer(q,R,styles?.[q.p.i]);if(q.ask==='act'&&a.claim){cur={key:B.keyOf(q.g,q.p,a.claim,a.v,q.p.hand.length),has:a.has}}}
 if(watch)watch(q);if(learn&&(q.ev==='pass'||q.ev==='doubt')&&cur){const c=C[cur.key]??=[3,6,2,6];for(let i=0;i<4;i++)c[i]*=.998;c[0]+=cur.has;c[1]++;c[2]+=q.ev==='doubt';c[3]++;B.TABLE[cur.key]=[c[0]/c[1],c[2]/c[3]]}
 if(q.g)for(const p of q.g.ps){if(p.gold<0||p.vp<0||p.credit<0||p.credit>5||Number.isNaN(p.gold+p.vp))throw Error('bad state '+JSON.stringify([q.ev,p]))}}}
const none=[0,1,2,3].map(()=>B.STYLE.none);for(let i=0;i<9000;i++)run(N4,none,i);learn=false;
const T=Object.fromEntries(Object.entries(B.TABLE).map(([k,v])=>[k,v.map(x=>+x.toFixed(3))]));
fs.writeFileSync(new URL('../src/table.js', import.meta.url),'// AI끼리 9천 판을 두며 배운 표: 공개 정보 -> [진짜일 확률, 의심받을 확률]\nexport default '+JSON.stringify(T)+';\n');B.setTable(T);
const w={},st={claims:0,doubt:0,lie:0,zero:0,caught:0},cnt=6000;let avg=0,gap=0;const goal={},seat=[0,0,0,0];
for(let i=0;i<cnt;i++){const r=run(N4,null,1e6+i,q=>{if(q.ev==='claim')st.claims++;if(q.ev==='doubt')st.doubt++;if(q.ev==='reveal'&&!q.truth)st.caught++});w[r[0].p.id]=(w[r[0].p.id]||0)+1;gap+=r[0].s.total-r[1].s.total;for(const x of r){avg+=x.s.total/4;st.lie+=x.p.lies;const o=goal[x.p.goal]??=[0,0];o[0]++;o[1]+=x.s.hit}}
console.log('성향대로 승률',w,'평균',(avg/cnt).toFixed(1),'격차',(gap/cnt).toFixed(1),'의심률',(st.doubt/st.claims).toFixed(3),'거짓말',((st.lie+st.caught)/st.claims).toFixed(3),'의심 적중',(st.caught/st.doubt).toFixed(2),'목표',Object.fromEntries(Object.entries(goal).map(([k,v])=>[k,(v[1]/v[0]).toFixed(2)])),'표 크기',Object.keys(T).length);
const w2=[0,0,0,0];for(let i=0;i<4000;i++)w2[run(N4,none,2e6+i)[0].p.i]++;console.log('같은 성향 자리별',w2);
const s1=run(N4,null,77);// 같은 씨앗이면 같은 판
