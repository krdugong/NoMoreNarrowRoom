export const presets={20:[55,36,23],24:[67,44,27],28:[76,50,31],32:[86,56,35]};
export const defaults={area:15,height:175,build:'standard',people:2,kids:0,size:28,cases:2,opened:true,shopping:false,konbini:false,caseH:76,caseW:50,caseD:31,skin:'light',hair:'short',hairColor:'black',top:'navy',bottom:'jeans',mate:'long-pink'};
export const LOOKS={skin:['light','medium','tan','deep'],hair:['short','long','bob','cap','bald'],hairColor:['black','brown','blond','gray'],top:['navy','white','black','beige','pink','green'],bottom:['jeans','black','beige','gray'],mate:['long-pink','short-white','cap-black','bob-beige']};
// people는 어른 수, kids는 아이 수, 합쳐서 4명까지. 주소에는 people=2-1(어른 2, 아이 1)처럼 한 값으로 담고, 예전 주소의 숫자 하나는 어른 수로 읽는다.
export function crewOf(raw={}){const [a,k]=String(raw.people??'').split('-'),num=(v,f)=>v!==''&&v!=null&&Number.isFinite(Number(v))?Math.round(Number(v)):f;const people=Math.max(1,Math.min(4,num(a,defaults.people)));return{people,kids:Math.max(0,Math.min(4-people,num(k,num(raw.kids,0))))};}
export const toParams=s=>{const {kids,...rest}=s;return new URLSearchParams({...rest,people:kids?`${s.people}-${kids}`:s.people});};
export const crewText=s=>`어른 ${s.people}${s.kids?` · 아이 ${s.kids}`:''}`;
export function normalize(raw={}){const n=(k,lo,hi,f)=>{const v=Number(raw[k]);return raw[k]!==null&&raw[k]!==''&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):f;};return {area:n('area',10,80,15),height:n('height',140,205,175),build:['slim','standard','broad'].includes(raw.build)?raw.build:'standard',...crewOf(raw),size:[20,24,28,32].includes(Number(raw.size))?Number(raw.size):28,cases:Math.round(n('cases',0,4,2)),opened:raw.opened===false||raw.opened==='false'?false:true,shopping:raw.shopping===true||raw.shopping==='true',konbini:raw.konbini===true||raw.konbini==='true',caseH:n('caseH',35,100,76),caseW:n('caseW',25,70,50),caseD:n('caseD',15,50,31),...Object.fromEntries(Object.entries(LOOKS).map(([k,list])=>[k,list.includes(raw[k])?raw[k]:defaults[k]]))};}
export const overlap=(a,b,pad=0)=>a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.z<b.z+b.d+pad&&a.z+a.d+pad>b.z;
// 150cm 침대에는 둘이 잔다. 남는 사람마다 추가 침대 하나, 아이 둘은 하나를 같이 쓴다.
export const extraBedsNeeded=s=>{const adults=Math.max(0,s.people-2),kids=s.kids-Math.max(0,2-s.people);return adults+Math.ceil(Math.max(0,kids)/2);};
// 추가 침대 자리: 침대·욕실·입구와 겹치지 않고, 넉넉한 체형도 침대 옆과 욕실 앞까지 걸어갈 수 있는 곳만. 없으면 놓지 않는다.
const EXTRA={w:.9,d:1.95},ROOMY=.31;
function placeExtraBeds(count,{W,D,bed,bath,entry,start,bathGoal}){
  const beds=[],goalFor=list=>{const side=list.filter(b=>b.x>=bed.x+bed.w&&b.z<D-1.08+.3&&b.z+b.d>D-1.08-.3).map(b=>b.x),mid=(bed.x+bed.w+Math.min(...side,W))/2;return[Math.min(bed.x+bed.w+.42,mid),D-1.08];};
  const spots=[{x:W-EXTRA.w-.03,z:D-EXTRA.d-.03,...EXTRA}];
  for(let z=bath.d+.05;z<=bed.z-EXTRA.w;z+=.1)spots.push({x:.03,z,w:EXTRA.d,d:EXTRA.w});
  for(let z=D-EXTRA.d-.03;z>=.03;z-=.1)spots.push({x:W-EXTRA.w-.03,z,...EXTRA});
  for(let i=0;i<count;i++){
    const spot=spots.find(a=>{
      if(a.x<.03-1e-9||a.z<.03-1e-9||a.x+a.w>W-.03+1e-9||a.z+a.d>D-.03+1e-9||[bed,bath,entry,...beds].some(b=>overlap(a,b,.04)))return false;
      const room={W,D,obstacles:[bed,bath,...beds,a]},goal=goalFor([...beds,a]);
      return findPath(start,goal,ROOMY,room).reached&&findPath(goal,bathGoal,ROOMY,room).reached;
    });
    if(!spot)break;beds.push(spot);
  }
  return{beds,bedGoal:goalFor(beds)};
}
export function layout(s){const W=Math.sqrt(s.area/1.3),D=s.area/W;const bed={x:.12,z:D-2.12,w:1.5,d:2},bath={x:0,z:0,w:1.45,d:1.55};const entry={x:W-.95,z:0,w:.95,d:.9};const start=[W-.47,.43],bathGoal=[1.45+.42,.62],extraNeeded=extraBedsNeeded(s),{beds:extraBeds,bedGoal}=placeExtraBeds(extraNeeded,{W,D,bed,bath,entry,start,bathGoal}),furniture=[bed,bath,...extraBeds];const fw=s.opened?s.caseW/100*2:s.caseW/100,fd=s.opened?s.caseH/100:s.caseD/100;const bags=[],outside=[];
 for(let i=0;i<s.cases;i++){let found=null;const candidates=[];for(let x=W-fw-.12;x>=.1;x-=.1)for(let z=1.55;z<=D-fd-.08;z+=.1)candidates.push({x,z,w:fw,d:fd});for(let x=W-fw-.12;x>=.1;x-=.1)for(let z=.1;z<=D-fd-.08;z+=.1)candidates.push({x,z,w:fw,d:fd});for(const a of candidates){if(![...furniture,entry,...bags].some(b=>overlap(a,b,.07))){found=a;break;}}if(found)bags.push(found);else outside.push({x:.2+i*(fw+.1),z:-fd-.3,w:fw,d:fd});}
 return{W,D,bed,bath,extraBeds,extraNeeded,furniture,bags,outside,start,bedGoal,bathGoal,obstacles:[...furniture,...bags]};}
// 양손에 든 짐이 몸을 넓힌다: 돈키호테 쇼핑백 +28cm, 편의점 봉투 +16cm (둘 다 들면 합산).
export const carryExtra=s=>(s.shopping?.28:0)+(s.konbini?.16:0);
export function allowed(x,z,r,l){if(x<r+.02||z<r+.02||x>l.W-r-.02||z>l.D-r-.02)return false;for(const b of l.obstacles){const dx=Math.max(b.x-x,0,x-b.x-b.w),dz=Math.max(b.z-z,0,z-b.z-b.d);if(Math.hypot(dx,dz)<r+.018)return false;}return true;}
export function findPath(start,goal,r,l){const step=.075,nx=Math.ceil(l.W/step)+1,nz=Math.ceil(l.D/step)+1;const idx=(x,z)=>z*nx+x,xy=i=>[i%nx,Math.floor(i/nx)],point=i=>{const [x,z]=xy(i);return[x*step,z*step];};const sx=Math.round(start[0]/step),sz=Math.round(start[1]/step),tx=Math.round(goal[0]/step),tz=Math.round(goal[1]/step);const first=idx(sx,sz),target=idx(tx,tz);const parent=new Int32Array(nx*nz).fill(-1);const queue=[first];parent[first]=first;let closest=first,best=Infinity,reached=false;
 if(!allowed(...point(first),r,l))return{points:[start],reached:false};
 for(let q=0;q<queue.length;q++){const i=queue[q],[x,z]=xy(i),dist=(x-tx)**2+(z-tz)**2;if(dist<best){best=dist;closest=i;}if(i===target){reached=true;closest=i;break;}for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const xx=x+dx,zz=z+dz;if(xx<0||zz<0||xx>=nx||zz>=nz)continue;const ni=idx(xx,zz);if(parent[ni]!==-1||!allowed(xx*step,zz*step,r,l))continue;if(dx&&dz&&(!allowed((x+dx)*step,z*step,r,l)||!allowed(x*step,(z+dz)*step,r,l)))continue;parent[ni]=i;queue.push(ni);}}
 const path=[];let i=closest;while(i!==first){path.push(point(i));i=parent[i];}path.push(point(first));return{points:path.reverse(),reached};}
const WIDTH={slim:.4,standard:.48,broad:.62};
// placed를 주면 자동 배치 대신 사용자가 옮겨 둔 캐리어 자리로 계산한다.
export function simulate(s,placed=null){const l=layout(s),width=WIDTH[s.build];if(placed){l.bags=placed.filter(c=>!c.out);l.outside=placed.filter(c=>c.out);l.obstacles=[...l.furniture,...l.bags];}const extra=carryExtra(s);if(extra){const r=width/2+extra;l.start=[l.W-r-.1,r+.1];l.bedGoal=[l.extraBeds.length?Math.min(l.bed.x+l.bed.w+r+.08,l.bedGoal[0]):l.bed.x+l.bed.w+r+.08,l.D-1.08];l.bathGoal=[l.bath.w+r+.08,Math.max(.62,r+.1)];}const walk=r=>{const p=findPath(l.start,l.bedGoal,r,l);if(!p.reached)return p;const b=findPath(l.bedGoal,l.bathGoal,r,l);return{points:[...p.points,...b.points.slice(1)],reached:b.reached};};let result=walk(width/2+extra),kind='clear';if(!result.reached&&!extra){const side=walk(width*.28);if(side.reached){result=side;kind='side';}else kind='blocked';}if(!result.reached)kind='blocked';if(l.outside.length){kind='blocked';result={points:[l.start],reached:false};}return{...l,width,kind,path:result.points,reached:result.reached};}

export function tripPlan(model){
 if(model.kind!=='blocked'||!model.bags.length)return null;
 const from=model.path.at(-1)||model.start;
 let nearest=null,best=Infinity;
 for(const bag of model.bags){const to=[Math.max(bag.x,Math.min(from[0],bag.x+bag.w)),Math.max(bag.z,Math.min(from[1],bag.z+bag.d))];const d=Math.hypot(to[0]-from[0],to[1]-from[1]);if(d<best){best=d;nearest={to,bag};}}
 let dx=nearest.to[0]-from[0],dz=nearest.to[1]-from[1];const length=Math.hypot(dx,dz)||1;dx/=length;dz/=length;
 const contact=[nearest.to[0]-dx*.12,nearest.to[1]-dz*.12];
 return{from,contact,direction:[dx,dz],bag:nearest.bag};
}

// ---- 직접 걷기 ----
// full: 정면으로 걸을 때 반지름. side: 좁은 틈을 옆걸음으로 지날 때 반지름(양손에 짐이 있으면 옆걸음 불가 → 자동 동선 계산과 같은 기준).
export function bodyOf(s){const width=WIDTH[s.build],extra=carryExtra(s);return{full:width/2+extra,side:extra?null:width*.28};}

// 시작 자리: 입구에서 가장 가까운, 몸이 들어가는 곳. 짐을 너무 많이 들어 입구에 못 서면 들어갈 만큼만 몸을 줄인다.
export function spawn(l,body,from=l.start){
  for(let r=body.full;r>.1;r-=.03){
    if(allowed(...from,r,l))return{x:from[0],z:from[1],side:false,body:{...body,full:r}};
    let best=null,near=Infinity;
    for(let x=r+.03;x<l.W-r;x+=.05)for(let z=r+.03;z<l.D-r;z+=.05){
      const d=Math.hypot(x-from[0],z-from[1]);
      if(d<near&&d<1.1&&allowed(x,z,r,l)){near=d;best=[x,z];}
    }
    if(best)return{x:best[0],z:best[1],side:false,body:{...body,full:r}};
  }
  return{x:from[0],z:from[1],side:false,body};
}

// 한 걸음(최대 3cm). 닿은 면의 바깥쪽으로 밀어내서 비스듬히 닿으면 미끄러지고, 정면이면 제자리에 선다.
function slideStep(x,z,dx,dz,r,l){
  const len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,EPS=1e-6;
  let nx=x+dx,nz=z+dz,hit=null,strongest=.05;
  const touch=(px,pz,info)=>{const against=-(ux*px+uz*pz);if(against>strongest){strongest=against;hit=info;}};
  const wall=r+.02+EPS,gap=r+.018+EPS;
  for(let n=0;n<5;n++){
    if(nx<wall){nx=wall;touch(1,0,{kind:'wall',wall:'left'});}
    if(nx>l.W-wall){nx=l.W-wall;touch(-1,0,{kind:'wall',wall:'right'});}
    if(nz<wall){nz=wall;touch(0,1,{kind:'wall',wall:'front'});}
    if(nz>l.D-wall){nz=l.D-wall;touch(0,-1,{kind:'wall',wall:'back'});}
    for(const b of l.obstacles){
      const cx=Math.max(b.x,Math.min(nx,b.x+b.w)),cz=Math.max(b.z,Math.min(nz,b.z+b.d)),d=Math.hypot(nx-cx,nz-cz);
      if(d>=gap||d===0)continue;
      const px=(nx-cx)/d,pz=(nz-cz)/d;nx=cx+px*gap;nz=cz+pz*gap;
      touch(px,pz,{kind:b===l.bed?'bed':b===l.bath?'bath':l.extraBeds.includes(b)?'extra':'case',box:b});
    }
  }
  const ok=(a,b)=>allowed(a,b,r,l)&&Math.hypot(a-x,b-z)<=len*1.001;
  if(ok(nx,nz)&&(nx-x)*ux+(nz-z)*uz>=-EPS)return{x:nx,z:nz,hit};
  if(ok(x+dx,z))return{x:x+dx,z,hit};
  if(ok(x,z+dz))return{x,z:z+dz,hit};
  return{x,z,hit};
}
function slide(x,z,ux,uz,dist,r,l){
  const n=Math.ceil(dist/.03);let hit=null;const x0=x,z0=z;
  for(let i=0;i<n;i++){const s=slideStep(x,z,ux*dist/n,uz*dist/n,r,l);x=s.x;z=s.z;hit=s.hit||hit;}
  return{x,z,hit,progress:(x-x0)*ux+(z-z0)*uz};
}
// p: {x,z,side,body}. (ux,uz)는 길이 1인 방향. blocked가 true면 hit에 걸린 물건이 들어 있다.
export function walkMove(p,ux,uz,dist,l){
  if(!(dist>0))return{...p,hit:null,blocked:false};
  const {full,side}=p.body;
  let s=slide(p.x,p.z,ux,uz,dist,p.side?side:full,l),sideways=p.side;
  if(!p.side&&side&&s.progress<dist*.35&&slide(p.x,p.z,ux,uz,.5,side,l).progress>.35){
    s=slide(p.x,p.z,ux,uz,dist,side,l);sideways=true;
  }
  if(sideways&&allowed(s.x,s.z,full,l))sideways=false;
  return{x:s.x,z:s.z,side:sideways,body:p.body,hit:s.hit,blocked:!!s.hit&&s.progress<dist*.2};
}

// ---- 캐리어 옮기기 ----
export function caseSize(s){return s.opened?{w:s.caseW/100*2,d:s.caseH/100}:{w:s.caseW/100,d:s.caseD/100};}
// 벽·침대·욕실·다른 캐리어·사람과 겹치지 않는 자리인지.
export function caseFits(c,l,others,person=null){
  const m=.03-1e-9;
  if(c.x<m||c.z<m||c.x+c.w>l.W-m||c.z+c.d>l.D-m)return false;
  if([...l.furniture,...others].some(b=>overlap(c,b,.02)))return false;
  if(person){
    const r=(person.side?person.body.side:person.body.full)+.018;
    const dx=Math.max(c.x-person.x,0,person.x-c.x-c.w),dz=Math.max(c.z-person.z,0,person.z-c.z-c.d);
    if(Math.hypot(dx,dz)<r)return false;
  }
  return true;
}
const clampCase=(c,l)=>({...c,x:Math.max(.03,Math.min(l.W-c.w-.03,c.x)),z:Math.max(.03,Math.min(l.D-c.d-.03,c.z))});
// 끌어 온 자리(tx,tz)가 비었으면 그대로 놓고, 아니면 지금 자리에서 그쪽으로 닿는 데까지만 미끄러뜨린다.
export function dragCase(c,tx,tz,l,others,person=null){
  const goal=clampCase({...c,x:tx,z:tz},l);
  if(caseFits(goal,l,others,person))return{...goal,out:false};
  if(c.out)return c;
  const n=Math.max(1,Math.ceil(Math.hypot(goal.x-c.x,goal.z-c.z)/.02)),dx=(goal.x-c.x)/n,dz=(goal.z-c.z)/n;
  let at=c;
  for(let i=0;i<n;i++){
    const next=[[dx,dz],[dx,0],[0,dz]].map(([a,b])=>({...at,x:at.x+a,z:at.z+b})).find(t=>(t.x!==at.x||t.z!==at.z)&&caseFits(t,l,others,person));
    if(!next)break;
    at=next;
  }
  return at;
}
// 펼침·크기가 바뀌었을 때: 있던 자리(가운데 기준)에서 가장 가까운 빈자리로 다시 놓고, 자리가 없으면 입구 밖에 둔다.
export function refitCases(base,s,l,person=null){
  const size=caseSize(s),placed=[];
  base.forEach((b,i)=>{
    const want=clampCase({x:b.out?l.W-size.w:b.x+b.w/2-size.w/2,z:b.out?l.D/2:b.z+b.d/2-size.d/2,...size},l),others=placed.filter(c=>!c.out);
    let best=caseFits(want,l,others,person)?want:null,near=Infinity;
    if(!best)for(let x=.03;x<=l.W-size.w-.03;x+=.06)for(let z=.03;z<=l.D-size.d-.03;z+=.06){
      const t={x,z,...size},d=Math.hypot(x-want.x,z-want.z);
      if(d<near&&caseFits(t,l,others,person)){near=d;best=t;}
    }
    placed.push(best?{...best,out:false}:{x:.2+i*(size.w+.1),z:-size.d-.3,...size,out:true});
  });
  return placed;
}

// ---- 동행 자리 ----
// 조작하는 어른 한 명을 뺀 나머지는 모두 침대 위에 앉는다(바닥 길을 막지 않는다). 큰 침대에 한 명, 나머지는 추가 침대, 자리가 모자라면 큰 침대에 좁혀 앉는다.
export function companions(s,l){
  const crew=[...Array(s.people-1).fill('adult'),...Array(s.kids).fill('kid')],seats=[l.bed,...l.extraBeds].map(b=>({b,who:[]}));
  crew.forEach((kind,i)=>{
    const who={kind,nth:crew.slice(0,i).filter(k=>k===kind).length};
    const seat=seats.find(({b,who:w})=>b===l.bed?!w.length:!w.length||(kind==='kid'&&w.length===1&&w[0].kind==='kid'))||seats[0];
    seat.who.push(who);
  });
  return seats.flatMap(({b,who})=>who.map((w,i)=>{
    const across=Math.min(b.w,b.d),gap=across/who.length,off=who.length===1&&b===l.bed?.38:gap*(i+.5);
    return b.w>b.d?{...w,extra:true,x:b.x+.42,z:b.z+off,turn:Math.PI/2}:{...w,extra:b!==l.bed,x:b.x+off,z:b.z+b.d-.38,turn:Math.PI};
  }));
}
