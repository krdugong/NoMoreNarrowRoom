import assert from 'node:assert/strict';
import {simulate,normalize,allowed,overlap,bodyOf,spawn,walkMove,dragCase,refitCases,caseFits,companions,toParams,crewText,extraBedsNeeded} from '../assets/simulator-core.mjs';

let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const radius=p=>p.side?p.body.side:p.body.full;
const start=(s,placed=null)=>{const l=simulate(s,placed);return{l,p:spawn(l,bodyOf(s))};};
const asPlaced=l=>[...l.bags.map(b=>({...b,out:false})),...l.outside.map(b=>({...b,out:true}))];
// 한 걸음 옮기고, 그 사이 어디에서도 벽·가구·짐을 뚫지 않았는지 본다.
function step(p,angle,dist,l){
  const q=walkMove(p,Math.cos(angle),Math.sin(angle),dist,l);
  assert.ok(Math.hypot(q.x-p.x,q.z-p.z)<=dist*1.002,'한 걸음보다 멀리 튀지 않는다');
  assert.ok(allowed(q.x,q.z,radius(q),l),'벽이나 짐 안에 들어가지 않는다');
  for(const b of l.obstacles)for(let t=0;t<=1;t+=.1){
    const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t;
    assert.ok(!(x>b.x&&x<b.x+b.w&&z>b.z&&z<b.z+b.d),'지나간 길이 물건을 가로지르지 않는다');
  }
  return q;
}
// 좌표를 따라 걸어서 도착하는지.
function follow(p,points,l){for(const [x,z] of points)for(let i=0;i<80;i++){const d=Math.hypot(x-p.x,z-p.z);if(d<.02)break;p=step(p,Math.atan2(z-p.z,x-p.x),Math.min(d,.05),l);}return p;}

let configs=0;
for(const area of [12,15,24])for(const cases of [0,2,4])for(const opened of [true,false])for(const build of ['slim','standard','broad']){
  const s=normalize({area,cases,opened,build}),{l,p:p0}=start(s);configs++;
  const name=`${area}㎡ 캐리어 ${cases}개 ${opened?'펼침':'접힘'} ${build}`;
  assert.ok(allowed(p0.x,p0.z,p0.body.full,l),name+': 시작 자리에 설 수 있다');
  assert.equal(p0.body.full,bodyOf(s).full);
  let far=0,p=p0;
  for(let i=0;i<1500;i++){if(i%25===0)seed=(seed+i*31)%2147483646+1;const a=Math.floor(rnd()*16)*Math.PI/8;for(let k=0;k<6;k++){p=step(p,a,.01+rnd()*.07,l);far=Math.max(far,Math.hypot(p.x-p0.x,p.z-p0.z));}}
  assert.ok(far>.3,`${name}: 시작 위치에 갇히지 않는다 (${far.toFixed(2)}m)`);
  // 자동 동선이 "통과"라고 한 방은 손으로 걸어도 침대 옆과 욕실 앞에 닿는다.
  if(l.kind==='clear'){
    const turn=l.path.findIndex(q=>Math.hypot(q[0]-l.bedGoal[0],q[1]-l.bedGoal[1])<.08);
    const bed=follow(p0,l.path.slice(0,turn+1),l);assert.ok(Math.hypot(bed.x-l.bedGoal[0],bed.z-l.bedGoal[1])<.3,name+': 침대 옆');
    const bath=follow(bed,l.path.slice(turn),l);assert.ok(Math.hypot(bath.x-l.bathGoal[0],bath.z-l.bathGoal[1])<.3,name+': 욕실 앞');
  }
}
console.log(`${configs}가지 방에서 무작위로 걸어도 벽·짐을 뚫지 않고, 시작 자리에 갇히지 않아요.`);

{ // 미끄러짐, 정면 막힘, 걸린 물건 알림
  const s=normalize({area:24,cases:0}),l=simulate(s),body=bodyOf(s);
  const atWall={x:l.W-body.full-.021,z:2.2,side:false,body};
  const front=walkMove(atWall,1,0,.05,l);assert.ok(front.blocked&&front.hit.kind==='wall'&&front.hit.wall==='right');assert.ok(Math.abs(front.x-atWall.x)<.002);
  const glance=walkMove(atWall,Math.SQRT1_2,Math.SQRT1_2,.05,l);assert.ok(!glance.blocked&&glance.z-atWall.z>.03,'비스듬히 닿으면 벽을 따라간다');
  const atBed={x:l.bed.x+l.bed.w+body.full+.019,z:l.D-1,side:false,body};assert.equal(walkMove(atBed,-1,0,.05,l).hit.kind,'bed');
  const atBath={x:l.bath.w+body.full+.019,z:.7,side:false,body};assert.equal(walkMove(atBath,-1,0,.05,l).hit.kind,'bath');
  const box={x:2.4,z:2,w:.5,d:.31,out:false},m=simulate(normalize({area:24,cases:1,opened:false}),[box]);
  const atCase=walkMove({x:2.65,z:2-body.full-.019,side:false,body},0,1,.05,m);assert.ok(atCase.blocked&&atCase.hit.kind==='case'&&atCase.hit.box===box);
}
{ // 몸보다 좁고 옆걸음보다 넓은 틈은 옆걸음으로 지나가고, 지나면 다시 정면으로 걷는다
  const s=normalize({area:24,cases:2,opened:false}),W=simulate(s).W,gap=.38;
  const two=[{x:1.7,z:2,w:W-1.7-.03-gap-.9,d:.31,out:false},{x:W-.93,z:2,w:.9,d:.31,out:false}],l=simulate(s,two);
  let p={x:W-.93-gap/2,z:1.5,side:false,body:bodyOf(s)},used=false;
  for(let i=0;i<60;i++){p=step(p,Math.PI/2,.03,l);used||=p.side;}
  assert.ok(used&&p.z>2.5&&!p.side);
  let q={x:W-.93-gap/2,z:1.3,side:false,body:bodyOf(normalize({shopping:true}))};
  for(let i=0;i<60;i++)q=step(q,Math.PI/2,.03,l);assert.ok(q.z<2,'양손에 쇼핑백이면 같은 틈을 못 지난다');
}
{ // 양손에 짐을 들어도 시작 자리에 설 수 있다
  for(const area of [10,12,15,24])for(const cases of [0,2,4])for(const opened of [true,false])for(const build of ['slim','broad']){
    const {l,p}=start(normalize({area,cases,opened,build,shopping:true,konbini:true}));assert.ok(allowed(p.x,p.z,p.body.full,l));
  }
}
let drags=0;
for(const area of [12,15,24])for(const cases of [2,4])for(const opened of [true,false]){
  const s=normalize({area,cases,opened});let {l,p}=start(s),placed=asPlaced(l);
  const check=()=>placed.forEach((c,i)=>{if(!c.out)assert.ok(caseFits(c,l,placed.filter((o,j)=>j!==i&&!o.out),p),'벽·침대·욕실·다른 캐리어·사람과 겹치지 않는다');});
  for(let n=0;n<600;n++){const i=Math.floor(rnd()*cases);placed[i]=dragCase(placed[i],rnd()*(l.W+2)-1.5,rnd()*(l.D+2)-1.5,l,placed.filter((c,j)=>j!==i&&!c.out),p);check();drags++;
    if(n%20===0){const m=simulate(s,placed);for(let k=0;k<30;k++)p=step(p,rnd()*6.28,.05,m);check();}}
  // 펼치고 접기를 되풀이해도 겹치지 않고, 서 있던 사람은 짐에 깔리지 않는다
  for(let n=0;n<10;n++){const t={...s,opened:n%2===0};placed=refitCases(placed,t,l,p);check();assert.equal(placed.length,cases);assert.ok(allowed(p.x,p.z,radius(p),simulate(t,placed)));}
}
{ // 길을 막은 캐리어를 치우면 결과도 바뀐다
  const s=normalize({area:15,cases:1,opened:false}),l=simulate(s),block={x:l.bedGoal[0]-.25,z:l.bedGoal[1]-.15,w:.5,d:.31,out:false};
  assert.equal(simulate(s,[block]).kind,'blocked');
  const moved=dragCase(block,l.W-.55,l.D-.4,l,[]);assert.notEqual(simulate(s,[moved]).kind,'blocked');
  assert.ok(overlap(block,{x:l.bedGoal[0],z:l.bedGoal[1],w:.01,d:.01})&&!overlap(moved,block));
}
console.log(`캐리어를 ${drags}번 끌어도 겹치지 않고, 펼침·접힘과 옆걸음·막힘 판정이 맞아요.`);

let crews=0;
{ // 어른·아이 조합: 고른 수만큼 나오고, 추가 침대가 무엇과도 겹치지 않고, 시작 자리에 갇히지 않는다
  const hit=(a,b)=>overlap(a,b,-1e-9);
  for(const area of [12,15,18,24,30])for(let people=1;people<=4;people++)for(let kids=0;kids<=Math.min(3,4-people);kids++)for(const cases of [0,2,4])for(const opened of [true,false])for(const build of ['standard','broad']){
    const s=normalize({area,people,kids,cases,opened,build}),{l,p:p0}=start(s),name=`${area}㎡ ${crewText(s)} 캐리어 ${cases}개 ${build}`;crews++;
    assert.deepEqual([s.people,s.kids],[people,kids]);
    const mates=companions(s,l);
    assert.equal(mates.filter(m=>m.kind==='adult').length+1,people,name+': 어른 수');assert.equal(mates.filter(m=>m.kind==='kid').length,kids,name+': 아이 수');
    for(const m of mates)assert.ok([l.bed,...l.extraBeds].some(b=>m.x>b.x&&m.x<b.x+b.w&&m.z>b.z&&m.z<b.z+b.d),name+': 동행은 침대 위에 있다');
    for(let i=0;i<mates.length;i++)for(let j=i+1;j<mates.length;j++)assert.ok(Math.hypot(mates[i].x-mates[j].x,mates[i].z-mates[j].z)>.4,name+': 동행끼리 겹치지 않는다');
    const things=[l.bed,l.bath,...l.extraBeds,...l.bags];
    for(let i=0;i<things.length;i++){const a=things[i];assert.ok(a.x>=0&&a.z>=0&&a.x+a.w<=l.W&&a.z+a.d<=l.D,name+': 방 안');for(let j=i+1;j<things.length;j++)assert.ok(!hit(a,things[j]),name+': 겹치지 않는다');}
    assert.ok(l.extraBeds.length<=extraBedsNeeded(s));if(people+kids<=2)assert.equal(l.extraBeds.length,0);
    if(area===12)assert.equal(l.extraBeds.length,0);if(area>=18)assert.equal(l.extraBeds.length,extraBedsNeeded(s),name+': 추가 침대');
    if(!cases)assert.equal(l.kind,'clear',name+': 추가 침대만으로 길이 막히지 않는다');
    assert.ok(allowed(p0.x,p0.z,p0.body.full,l));assert.equal(p0.body.full,bodyOf(s).full);
    let p=p0,far=0;for(let i=0;i<120;i++){const a=Math.floor(rnd()*16)*Math.PI/8;for(let k=0;k<6;k++){p=step(p,a,.05,l);far=Math.max(far,Math.hypot(p.x-p0.x,p.z-p0.z));}}
    assert.ok(far>.3,name+': 갇히지 않는다');
    for(const c of refitCases(asPlaced(l),{...s,opened:!opened},l,p))if(!c.out)assert.ok(l.extraBeds.every(b=>!hit(c,b)),name+': 다시 놓아도 추가 침대와 겹치지 않는다');
  }
  const l=simulate(normalize({area:15,people:2,kids:1,cases:0})),b=l.extraBeds[0],body=bodyOf(normalize({}));
  assert.equal(walkMove({x:b.x-body.full-.019,z:b.z+1,side:false,body},1,0,.05,l).hit.kind,'extra');
  // 예전 주소의 숫자 하나는 어른 수, 새 주소는 그대로 되돌아온다
  for(const n of [1,2,3,4])assert.deepEqual([normalize({people:String(n)}).people,normalize({people:String(n)}).kids],[n,0]);
  for(const [people,kids] of [[2,1],[2,2],[1,3],[3,0]]){const s=normalize({people,kids});assert.deepEqual(normalize(Object.fromEntries(toParams(s))),s);assert.ok(!toParams(s).has('kids'));}
  assert.equal(normalize({people:3,kids:3}).kids,1);assert.equal(normalize({people:'x'}).people,2);assert.equal(toParams(normalize({people:2,kids:1})).get('people'),'2-1');
}
console.log(`${crews}가지 인원·방 조합에서 어른과 아이 수가 맞고, 추가 침대가 겹치거나 길을 막지 않아요.`);
