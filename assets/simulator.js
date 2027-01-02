import {presets,defaults,normalize,simulate,tripPlan,bodyOf,spawn,walkMove,dragCase,refitCases,allowed,companions,toParams,crewText} from './simulator-core.mjs?v=20270102crew';
const $=id=>document.getElementById(id);
let state=normalize(Object.fromEntries(new URLSearchParams(location.search))),model,group,walker,legs=[],arms=[],shoppingBags=[],trip=null,elapsed=0,route=[],routeLength=0,renderer,scene,camera,controls,THREE,mode='3d',imageURL=null;
// placed: 캐리어가 지금 놓인 자리(사용자가 옮기면 바뀐다). player: 직접 걷는 사람. auto: 자동으로 보기.
const WALL=2;let placed=[],moved=false,player=null,auto=false,goal=0,parts={},caseGroups=[],marker=null,onScreen=true;
const embedded=document.body.classList.contains('sim-embedded');
const SELECTS=['build','skin','hair','hairColor','top','bottom','mate'],NUMBERS=['caseH','caseW','caseD'],CHECKS=['shopping','konbini'];

function fill(){
  $('roomArea').value=state.area;
  for(const key of [...SELECTS,...NUMBERS])$(key).value=state[key];
  for(const key of CHECKS)$(key).checked=state[key];
  syncChips();
}
// 호텔 페이지에서 13.5㎡처럼 들어오면 그 면적 버튼을 하나 더 보여 준다.
function syncChips(){
  const extra=$('areaExtra'),known=[...document.querySelectorAll('[data-set=area]')].some(b=>b!==extra&&Number(b.dataset.value)===state.area);
  extra.hidden=known;if(!known){extra.dataset.value=state.area;extra.textContent=state.area+'㎡';}
  document.querySelectorAll('[data-set]').forEach(b=>{const on=b.dataset.value===String(state[b.dataset.set])&&!b.hidden;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
  for(const key of ['people','kids'])$('count-'+key).textContent=state[key];
  document.querySelectorAll('[data-step]').forEach(b=>{const key=b.dataset.step;b.disabled=b.dataset.by==='1'?state.people+state.kids>=4:state[key]<=(key==='people'?1:0);});
}
// 화면에 없는 값(키 등)은 주소로 받은 그대로 둔다.
function read(){
  const v={...state,area:$('roomArea').value};
  for(const key of [...SELECTS,...NUMBERS])v[key]=$(key).value;
  for(const key of CHECKS)v[key]=$(key).checked;
  state=normalize(v);
}
const isCustomCase=()=>NUMBERS.some((k,i)=>state[k]!==presets[state.size][i]);
function resultTitle(){
  if(!auto&&!reel&&goal===2)return'침대 옆, 욕실 앞 모두 지나갔어요';
  if(model.outside.length)return'캐리어가 다 안 들어가요';
  if(model.kind==='blocked')return model.bags.length?'캐리어에 걸려요':'짐을 들고는 못 지나가요';
  return model.kind==='side'?'옆으로 돌면 지나가요':'지나갈 수 있어요';
}
// 추가 침대를 필요한 만큼 못 놓은 방이면 그 사실을 말해 준다.
const bedNote=()=>{const n=model.extraBeds.length;return n>=model.extraNeeded?'':n?`이 크기에는 추가 침대가 ${n}개만 들어가요.`:'이 크기에는 추가 침대 자리가 없어요.';};
const resultDetail=()=>[bedNote(),walkDetail()].filter(Boolean).join(' ');
function walkDetail(){
  if(model.outside.length)return`캐리어 ${model.outside.length}개는 놓을 자리가 없어서 입구 밖에 뒀어요.`;
  if(!auto&&!reel&&goal===2)return moved?'캐리어를 옮긴 자리 그대로 걸어서 통과했어요.':'이 배치 그대로 걸어서 통과했어요.';
  if(model.kind==='clear')return'침대 옆에서 욕실 앞까지 이어지는 길이 있어요.';
  if(model.kind==='side')return'몸을 옆으로 돌려야 지나가는 좁은 틈이 있어요.';
  return model.bags.length?(state.opened?'캐리어를 끌어서 옮기거나 접어 보세요.':'캐리어를 끌어서 옮겨 보세요.'):'손에 든 봉투를 빼거나 방을 넓혀 보세요.';
}
function updateText(){
  const open=state.opened?'펼침':'접힘',bag=state.cases?`${isCustomCase()?'직접 입력한':state.size+'인치'} 캐리어 ${state.cases}개 ${open}`:'캐리어 없음';
  syncChips();
  $('sceneTitle').textContent=`${state.area}㎡ 방`;
  $('resultLabel').textContent=[crewText(state),model.extraBeds.length&&`추가 침대 ${model.extraBeds.length}개`,bag,state.shopping&&'쇼핑백',state.konbini&&'편의점 봉투'].filter(Boolean).join(' · ');
  $('resultTitle').textContent=resultTitle();$('resultDetail').textContent=resultDetail();
  document.querySelector('.sim-result').classList.toggle('blocked',resultTitle()!=='침대 옆, 욕실 앞 모두 지나갔어요'&&model.kind==='blocked');
  ['goalBed','goalBath'].forEach((id,i)=>{$(id).classList.toggle('done',goal>i);$(id).classList.toggle('now',goal===i);});
  $('shareStatus').textContent='';document.querySelectorAll('.share-actions input').forEach(el=>el.remove());
  if(embedded)window.parent.postMessage({type:'nmnr:simulator',params:toParams(state).toString()},location.origin);
}
function mat(color){return new THREE.MeshStandardMaterial({color,roughness:.78});}
// 캔버스로 만드는 간단한 질감(카펫·벽지·야경·나무)과 얼굴 사진. dispose()에서 지우지 않도록 keepTex에 모아둔다.
const keepTex=new Set();function texCanvas(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;keepTex.add(t);return t;}
let TEX=null;function textures(){if(TEX)return TEX;const carpet=texCanvas(256,(g,s)=>{g.fillStyle='#b4a894';g.fillRect(0,0,s,s);for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'#a99d89':'#bfb3a0';g.fillRect(Math.random()*s,Math.random()*s,2,2);}});carpet.wrapS=carpet.wrapT=THREE.RepeatWrapping;const wall=texCanvas(128,(g,s)=>{g.fillStyle='#f3f0ea';g.fillRect(0,0,s,s);for(let i=0;i<1500;i++){g.fillStyle=Math.random()<.5?'#ede9e2':'#f8f6f1';g.fillRect(Math.random()*s,Math.random()*s,1,1);}});wall.wrapS=wall.wrapT=THREE.RepeatWrapping;const night=texCanvas(256,(g,s)=>{const gr=g.createLinearGradient(0,0,0,s);gr.addColorStop(0,'#0d1b33');gr.addColorStop(.6,'#1d2f50');gr.addColorStop(1,'#2d3550');g.fillStyle=gr;g.fillRect(0,0,s,s);for(let i=0;i<70;i++){const w=6+Math.random()*18,h=30+Math.random()*120,x=Math.random()*s,y=s-h;g.fillStyle='#0a1326';g.fillRect(x,y,w,h);for(let j=0;j<h/8;j++)for(let k=0;k<w/5;k++)if(Math.random()<.35){g.fillStyle=Math.random()<.7?'#f6d98a':'#dfe9ff';g.fillRect(x+k*5+1,y+j*8+2,2,3);}}});const wood=texCanvas(128,(g,s)=>{g.fillStyle='#8a6a4c';g.fillRect(0,0,s,s);for(let i=0;i<40;i++){g.fillStyle=`rgba(60,40,25,${Math.random()*.25})`;g.fillRect(0,Math.random()*s,s,1+Math.random()*2);}});return TEX={carpet,wall,night,wood};}
function tbox(w,h,d,x,y,z,map,color='#ffffff',rough=.9){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,map,roughness:rough}));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;}
// 얼굴 사진: 가운데를 동그랗게 잘라 흰 테두리를 두른 텍스처로 만든다. 파일은 브라우저 메모리에만 있고 어디로도 보내지 않는다.
const faces={me:null,mate:null};
function loadFace(key,file){if(!THREE)return;if(!file){faces[key]=null;build();return;}const url=URL.createObjectURL(file);const img=new Image();img.onload=()=>{URL.revokeObjectURL(url);faces[key]=texCanvas(256,(g,s)=>{g.clearRect(0,0,s,s);g.save();g.beginPath();g.arc(s/2,s/2,s/2-5,0,Math.PI*2);g.clip();const r=Math.max(s/img.width,s/img.height),w=img.width*r,h=img.height*r;g.drawImage(img,(s-w)/2,(s-h)*.35,w,h);g.restore();g.lineWidth=7;g.strokeStyle='#fff';g.beginPath();g.arc(s/2,s/2,s/2-5,0,Math.PI*2);g.stroke();});build();};img.onerror=()=>{URL.revokeObjectURL(url);$('shareStatus').textContent='사진을 읽지 못했어요. 다른 사진을 올려 주세요.';};img.src=url;}
$('faceMe').addEventListener('change',e=>loadFace('me',e.target.files[0]));$('faceMate').addEventListener('change',e=>loadFace('mate',e.target.files[0]));
function box(w,h,d,x,y,z,color,parent=group){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function label(text,x,y,z,{h=.28,bg='#ffffffeb',ink='#39454c',parent=group}={}){const c=document.createElement('canvas'),ctx=c.getContext('2d'),font='600 72px sans-serif';ctx.font=font;c.width=Math.ceil(ctx.measureText(text).width)+64;c.height=128;ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,128);ctx.font=font;ctx.fillStyle=ink;ctx.textAlign='center';ctx.fillText(text,c.width/2,90);const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,toneMapped:false}));sprite.position.set(x,y,z);sprite.scale.set(h*c.width/128,h,1);parent.add(sprite);return sprite;}
const SKIN={light:'#f2d9c4',medium:'#e3b995',tan:'#c48e62',deep:'#8d5a3b'},HAIRC={black:'#1d1a18',brown:'#4a3326',blond:'#c9a25d',gray:'#9a9a9a'},TOPS={navy:'#3c6b7c',white:'#f2f2ee',black:'#2a2d31',beige:'#d9c8a8',pink:'#e8a2b4',green:'#5f8a6a',yellow:'#e6b84a'},BOTTOMS={jeans:'#4b5e7a',black:'#2b2f35',beige:'#cdbb9b',gray:'#777b82'};
const MATES={'long-pink':{hair:'long',hairColor:'brown',top:'pink',bottom:'beige'},'short-white':{hair:'short',hairColor:'black',top:'white',bottom:'jeans'},'cap-black':{hair:'cap',hairColor:'black',top:'black',bottom:'black'},'bob-beige':{hair:'bob',hairColor:'brown',top:'beige',bottom:'gray'}};
const KIDS=[{height:1.15,hair:'short',hairColor:'black',top:'yellow',bottom:'jeans'},{height:1.06,hair:'bob',hairColor:'brown',top:'green',bottom:'beige'},{height:1.2,hair:'long',hairColor:'black',top:'pink',bottom:'gray'}];
// 사람 모델: 피부·머리·옷을 고를 수 있고, 사진이 없으면 눈·입이 있는 기본 얼굴을 그린다. 팔은 어깨, 다리는 엉덩이를 축으로 돌아간다(넘어지는 연출에서 사용).
function person(height,width,look,seated=false,shopping=false,konbini=false,face=null,headScale=1){const g=new THREE.Group(),H=new THREE.Group();H.scale.setScalar(headScale);H.position.y=height*.83*(1-headScale);g.add(H);const skin=mat(SKIN[look.skin]||SKIN.light),shirt=mat(TOPS[look.top]||TOPS.navy),pants=mat(BOTTOMS[look.bottom]||BOTTOMS.jeans),hairM=mat(HAIRC[look.hairColor]||HAIRC.black);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(width*.35,height*.24,4,12),shirt);torso.position.y=height*.62;torso.scale.z=.65;g.add(torso);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(height*.03,height*.035,height*.06,10),skin);neck.position.y=height*.80;g.add(neck);
 const head=new THREE.Mesh(new THREE.SphereGeometry(height*.085,18,14),skin);head.position.y=height*.91;H.add(head);
 for(const s of [-1,1]){const ear=new THREE.Mesh(new THREE.SphereGeometry(height*.018,8,6),skin);ear.position.set(s*height*.083,height*.905,0);H.add(ear);}
 if(face){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:face,transparent:true}));sp.position.set(0,height*.915,0);sp.scale.set(height*.24,height*.24,1);sp.renderOrder=2;H.add(sp);}
 else{for(const s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(height*.009,8,6),mat('#1b1b1b'));eye.position.set(s*height*.03,height*.925,height*.078);H.add(eye);}const mouth=new THREE.Mesh(new THREE.TorusGeometry(height*.018,height*.004,6,12,Math.PI),mat('#b8655a'));mouth.position.set(0,height*.89,height*.08);mouth.rotation.z=Math.PI;H.add(mouth);}
 const hy=height*.915,hs=look.hair||'short';
 if(['short','long','bob'].includes(hs)){const cap=new THREE.Mesh(new THREE.SphereGeometry(height*.09,18,14,0,Math.PI*2,0,Math.PI*(hs==='short'?.5:.6)),hairM);cap.position.set(0,hy,-height*.008);H.add(cap);}
 if(hs==='bob'){const side=new THREE.Mesh(new THREE.CylinderGeometry(height*.093,height*.088,height*.1,18,1,true,Math.PI*.22,Math.PI*1.56),hairM);side.material=hairM.clone();side.material.side=THREE.DoubleSide;side.position.set(0,hy-height*.045,-height*.008);H.add(side);}
 if(hs==='long'){const back=new THREE.Mesh(new THREE.BoxGeometry(height*.15,height*.24,height*.05),hairM);back.position.set(0,hy-height*.13,-height*.075);H.add(back);for(const s of [-1,1]){const strand=new THREE.Mesh(new THREE.BoxGeometry(height*.035,height*.2,height*.07),hairM);strand.position.set(s*height*.085,hy-height*.1,-height*.01);H.add(strand);}}
 if(hs==='cap'){const capM=mat('#c23b3b');const crown=new THREE.Mesh(new THREE.SphereGeometry(height*.093,18,14,0,Math.PI*2,0,Math.PI*.5),capM);crown.position.set(0,hy+height*.004,0);H.add(crown);const brim=new THREE.Mesh(new THREE.BoxGeometry(height*.1,height*.01,height*.085),capM);brim.position.set(0,hy+height*.012,height*.11);H.add(brim);}
 const limbs=[],armMeshes=[],bags=[];
 for(const sign of [-1,1]){const leg=new THREE.Group();leg.position.set(sign*width*.2,height*.42,0);const m=new THREE.Mesh(new THREE.CapsuleGeometry(width*.13,height*.30,3,8),pants);m.position.y=-height*.18;leg.add(m);const shoe=new THREE.Mesh(new THREE.BoxGeometry(width*.22,.08,.26),mat('#34414a'));shoe.position.set(0,-height*.36,.06);leg.add(shoe);g.add(leg);limbs.push(leg);
  const arm=new THREE.Group();arm.position.set(sign*width*.4,height*.74,0);const upper=new THREE.Mesh(new THREE.CapsuleGeometry(width*.11,height*.09,3,8),shirt);upper.position.y=-height*.07;arm.add(upper);const fore=new THREE.Mesh(new THREE.CapsuleGeometry(width*.09,height*.1,3,8),skin);fore.position.y=-height*.19;arm.add(fore);const hand=new THREE.Mesh(new THREE.SphereGeometry(width*.1,8,6),skin);hand.position.y=-height*.27;arm.add(hand);arm.rotation.z=sign*.12;g.add(arm);armMeshes.push(arm);
  if(shopping){const bg=new THREE.Group();bg.position.set(sign*(width*.4+.14),height*.3,0);const bag=new THREE.Mesh(new THREE.BoxGeometry(.32,.40,.23),mat(sign<0?'#f0cd51':'#e9c250'));bag.castShadow=true;bg.add(bag);const handle=new THREE.Mesh(new THREE.TorusGeometry(.095,.014,6,16,Math.PI),mat('#ae8c33'));handle.position.y=.215;bg.add(handle);const fold=new THREE.Mesh(new THREE.BoxGeometry(.012,.32,.235),mat('#c8a648'));bg.add(fold);g.add(bg);bg.userData.home=bg.position.clone();bg.userData.sign=sign;bags.push(bg);}
  if(konbini){const kb=konbiniBag(sign,width,height,shopping);g.add(kb);kb.userData.home=kb.position.clone();kb.userData.sign=sign;bags.push(kb);}}
 if(seated){for(const leg of limbs)leg.rotation.x=-Math.PI/2;g.scale.setScalar(.88);}group.add(g);return{g,limbs,arms:armMeshes,bags};}
// 캐리어 하나를 묶음(Group)으로 만들어 끌 때 통째로 움직인다. 보이지 않는 상자는 손가락으로 잡기 쉽게 넉넉히 둔 영역이다.
// 동행은 침대 위에 앉는다. 첫 번째 어른만 고른 차림과 얼굴 사진을 쓰고, 나머지는 서로 다르게 입힌다.
function seatCompanions(){
  const others=Object.keys(MATES).filter(k=>k!==state.mate);
  for(const c of companions(state,model)){
    const kid=c.kind==='kid',look=kid?KIDS[c.nth]:MATES[c.nth?others[c.nth-1]:state.mate],height=kid?look.height:1.65;
    const {g}=person(height,kid?.32:.46,{skin:state.skin,...look},true,false,false,!kid&&!c.nth?faces.mate:null,kid?1.35:1);
    g.position.set(c.x,(c.extra?.43:.55)-height*.42*.88,c.z);g.rotation.y=c.turn;
  }
}
function extraBed(b){
  const flat=b.w>b.d,cx=b.x+b.w/2,cz=b.z+b.d/2,foot=flat?box(1.1,.03,b.d,b.x+b.w-.55,.405,cz,'#c9b98f'):box(b.w,.03,1.1,cx,.405,b.z+.55,'#c9b98f');
  const pillow=flat?box(.3,.09,.52,b.x+.22,.43,cz,'#f2f2ef'):box(.52,.09,.3,cx,.43,b.z+b.d-.22,'#f2f2ef');
  label('추가 침대',flat?b.x+b.w-.5:cx,.72,flat?cz:b.z+.45,{h:.28});
  return[box(b.w,.2,b.d,cx,.14,cz,'#a39c92'),box(b.w,.15,b.d,cx,.315,cz,'#fffefe'),foot,pillow];
}
function caseModel(a,index){
  const g=new THREE.Group(),cw=state.caseW/100,ch=state.caseH/100,cd=state.caseD/100,color=a.out?'#bb8a74':index%2?'#6b8b99':'#c48c67';
  g.position.set(a.x+a.w/2,0,a.z+a.d/2);group.add(g);
  if(state.opened){for(const sign of [-1,1]){box(cw-.015,cd/2,ch,sign*cw/2,cd/4+.025,0,color,g);box(cw-.08,.018,ch-.10,sign*cw/2,cd/2+.027,0,'#e6ddd3',g);box(cw-.18,.035,ch*.28,sign*cw/2,cd/2+.05,.15,index%2?'#8ca6a9':'#b6b2ab',g);}box(.016,.03,ch,0,.22,0,'#394853',g);}
  else{box(cw,ch,cd,0,ch/2+.055,0,color,g);box(cw*.44,.04,.06,0,ch+.08,0,'#394853',g);for(const sign of [-1,1])box(.055,.055,.08,sign*cw*.36,.03,0,'#394853',g);}
  const tall=state.opened?cd/2+.1:ch+.1,grip=new THREE.Mesh(new THREE.BoxGeometry(a.w+.12,tall,a.d+.12),new THREE.MeshBasicMaterial());
  grip.position.y=tall/2;grip.visible=false;grip.userData.caseIndex=index;g.add(grip);
  return g;
}
// 편의점 전리품: 손에 매달린 흰 비닐봉투. 돈키호테 쇼핑백과 같이 들면 쇼핑백 바깥쪽에 하나 더 매달린다. 안에 든 주먹밥·캔이 살짝 보인다.
function konbiniBag(sign,width,height,outer){const bg=new THREE.Group();bg.position.set(sign*(width*.4+(outer?.4:.14)),height*.26,.04);const bag=new THREE.Mesh(new THREE.BoxGeometry(.26,.30,.20),new THREE.MeshStandardMaterial({color:'#f6f7f8',roughness:.55,transparent:true,opacity:.88}));bag.castShadow=true;bg.add(bag);const stripe=new THREE.Mesh(new THREE.BoxGeometry(.264,.03,.204),mat(sign<0?'#3a6fb0':'#2f8f5b'));stripe.position.y=.02;bg.add(stripe);const knot=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),mat('#e9ebee'));knot.position.y=.17;bg.add(knot);const can=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.1,12),mat('#c9a227'));can.position.set(-.05,.16,.0);bg.add(can);const onigiri=new THREE.Mesh(new THREE.ConeGeometry(.045,.06,3),mat('#fbfbf6'));onigiri.position.set(.06,.15,.02);bg.add(onigiri);return bg;}
function dispose(){if(!group)return;group.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m.map&&!keepTex.has(m.map))m.map.dispose();m.dispose();}}});scene.remove(group);}
const casesOf=l=>[...l.bags.map(b=>({...b,out:false})),...l.outside.map(b=>({...b,out:true}))];
// 캐리어를 처음 자리로, 사람을 입구로 되돌린다(방 크기·개수·캐리어 크기를 바꿨을 때, "처음부터").
function restart(resetCamera=false){const l=simulate(state);placed=casesOf(l);moved=false;goal=0;player=spawn(l,bodyOf(state));elapsed=0;build(resetCamera);}
// 펼치고 접을 때: 사람과 옮겨 둔 자리는 그대로 두고 캐리어만 다시 놓는다.
function refit(){goal=0;const l=simulate(state);placed=refitCases(moved?placed:casesOf(l),state,l,player);build();}
// 체형이나 손에 든 짐이 바뀌면 지금 자리에서 가장 가까운, 몸이 들어가는 곳에 선다.
function settlePlayer(){const body=bodyOf(state);if(player&&player.wish?.full===body.full&&player.wish?.side===body.side&&allowed(player.x,player.z,player.side?player.body.side:player.body.full,model))return;player={...spawn(model,body,player?[player.x,player.z]:model.start),wish:body};}
function build(resetCamera=false){model=simulate(state,placed);trip=tripPlan(model);settlePlayer();updateText();if(!scene)return;dispose();group=new THREE.Group();scene.add(group);const{W,D,bed,bath}=model;const wallLeft=new THREE.Group(),wallBack=new THREE.Group();group.add(wallLeft,wallBack);glowing=null;
 const onLeft=o=>{wallLeft.add(o);return o;},onBack=o=>{wallBack.add(o);return o;};
 const T=textures();T.carpet.repeat.set(W*1.3,D*1.3);T.wall.repeat.set(3,1.6);tbox(W,.10,D,W/2,-.055,D/2,T.carpet,'#ffffff',.96);const grid=new THREE.GridHelper(Math.ceil(Math.max(W,D)),Math.ceil(Math.max(W,D)),'#8f8574','#a89e8c');grid.material.transparent=true;grid.material.opacity=.28;grid.scale.set(W/Math.ceil(Math.max(W,D)),1,D/Math.ceil(Math.max(W,D)));grid.position.set(W/2,.008,D/2);group.add(grid);onLeft(tbox(.1,1.8,D,-.05,.85,D/2,T.wall));onBack(tbox(W,1.8,.1,W/2,.85,D+.05,T.wall));box(.03,.09,D,.015,.045,D/2,'#d9d2c6');box(W,.09,.03,W/2,.045,D-.015,'#d9d2c6');onBack(box(1.4,.85,.03,W*.65,1.22,D-.01,'#f8f8f6'));onBack(tbox(1.3,.75,.03,W*.65,1.22,D-.03,T.night,'#ffffff',.4));onBack(box(1.35,.03,.055,W*.65,.83,D-.025,'#fffefe'));onBack(tbox(bed.w+.12,.95,.05,bed.x+bed.w/2,.5,D-.085,T.wood));onLeft(box(.03,.55,.95,.02,1.35,(bath.d+bed.z)/2,'#1a1d21'));onLeft(box(.012,.49,.86,.04,1.35,(bath.d+bed.z)/2,'#2f3b4a'));
 const lamp=new THREE.PointLight('#ffd9a8',5,9,2);lamp.position.set(W/2,2.0,D/2);group.add(lamp);parts={left:wallLeft,back:wallBack};parts.bath=[box(bath.w,.06,bath.d,bath.w/2,.02,bath.d/2,'#dce5e8'),box(.08,1.0,.25,bath.w,.5,.125,'#d0d9dd'),box(.08,1.0,.50,bath.w,.5,1.30,'#d0d9dd'),box(bath.w,1.0,.08,bath.w/2,.5,bath.d,'#d0d9dd')];box(.62,.30,1.06,.56,.18,.71,'#f7f9fa');label('욕실',.6,1.12,.7);parts.bed=[box(bed.w,.28,bed.d,bed.x+bed.w/2,.17,bed.z+bed.d/2,'#8c857c'),box(bed.w,.18,bed.d,bed.x+bed.w/2,.4,bed.z+bed.d/2,'#fffefe'),box(bed.w,.035,1.15,bed.x+bed.w/2,.505,bed.z+.65,'#b3c1c6')];
 // 벽에 닿으면 그쪽 바닥 가장자리에 띠를 켠다(앞쪽 두 벽은 안이 보이도록 그리지 않으므로).
 const edge=(w,d,x,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,.05,d),new THREE.MeshBasicMaterial({color:'#d9481c'}));o.position.set(x,.04,z);o.visible=false;group.add(o);return o;};parts.edges={left:edge(.07,D,.035,D/2),right:edge(.07,D,W-.035,D/2),front:edge(W,.07,W/2,.035),back:edge(W,.07,W/2,D-.035)};
 for(const dx of [.36,1.13])box(.54,.10,.32,bed.x+dx,.52,bed.z+bed.d-.32,'#f2f2ef');parts.areaLabel=label(`${state.area}㎡ · 욕실 포함`,W/2,.2,-.38);caseGroups=placed.map(caseModel);const actor=person(state.height/100,model.width,state,false,state.shopping,state.konbini,faces.me);walker=actor.g;walker.position.set(player.x,0,player.z);walker.rotation.y=heading;legs=actor.limbs;arms=actor.arms;shoppingBags=actor.bags;walker.rotation.order='YXZ';parts.extra=model.extraBeds.map(extraBed);seatCompanions();
 route=model.path.map(p=>new THREE.Vector3(p[0],.022,p[1]));routeLength=0;for(let i=1;i<route.length;i++)routeLength+=route[i].distanceTo(route[i-1]);if(route.length>1){const geometry=new THREE.BufferGeometry().setFromPoints(route);routeLine=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:model.kind==='blocked'?'#a46b51':'#528592',transparent:true,opacity:.75}));routeLine.visible=auto||reel;group.add(routeLine);}else routeLine=null;
 placeMarker();if(auto||reel)elapsed=0;reelPhase='walk';if(resetCamera)setCamera();}
let routeLine=null,glowing=null,heading=0;

// ---- 릴스 모드: 세로 화면에서 방 크기를 차례로 바꿔가며 자동 재생한다. 결과가 나오는 순간 도장을 찍고, 넘어지면 화면을 흔든다. ----
let reel=false,reelSizes=[12,15,18,24],reelIndex=0,reelPhase='walk',shakeUntil=0;
function reelCaption(){const crew=[crewText(state)],parts=[];if(model.extraBeds.length<model.extraNeeded)crew.push(model.extraBeds.length?`추가 침대 ${model.extraBeds.length}개만`:'추가 침대 자리 없음');if(state.cases)parts.push(`${state.size}인치 ${state.cases}개${state.opened?' 펼침':''}`);if(state.shopping)parts.push('돈키 쇼핑백');if(state.konbini)parts.push('편의점 봉투');$('reelArea').textContent=`${state.area}㎡`;const one=[...crew,...parts].join(' · ');$('reelSub').textContent=one.length>24&&parts.length?crew.join(' · ')+'\n'+parts.join(' · '):one;$('reelDots').innerHTML=reelSizes.map((s,i)=>`<span class="${i===reelIndex?'on':''}">${s}㎡</span>`).join('');}
function reelStamp(show){const el=$('reelStamp');if(!show){el.className='reel-stamp';el.textContent='';return;}const k=model.outside.length?'out':model.kind;el.textContent={clear:'통과!',side:'옆으로 겨우 통과',blocked:'캐리어에 걸림!',out:'짐이 안 들어감'}[k];el.className=`reel-stamp show ${k}`;}
let areaBeforeReel=null;
function setReel(on){if(on===reel)return;reel=on;document.body.classList.toggle('sim-reel',on);$('reelOverlay').hidden=!on;$('reelMode').setAttribute('aria-pressed',String(on));releaseInput();if(on){mode='3d';syncView();areaBeforeReel=state.area;reelIndex=0;state.area=reelSizes[0];if(controls){controls.autoRotate=true;controls.autoRotateSpeed=.5;}}else{state.area=areaBeforeReel;if(controls)controls.autoRotate=false;reelStamp(false);if(scene)scene.position.set(0,0,0);}fill();resize(true);restart(true);if(on)reelCaption();}
function reelStep(){reelIndex=(reelIndex+1)%reelSizes.length;state.area=reelSizes[reelIndex];fill();reelStamp(false);restart(true);reelCaption();}
function reelTick(walkSeconds){if(!reel||!model)return;const resultAt=trip?walkSeconds+2.15:walkSeconds+.15;if(reelPhase==='walk'&&elapsed>=resultAt){reelPhase='stamp';reelStamp(true);if(trip)shakeUntil=elapsed+.7;}if(elapsed<shakeUntil){const k=(shakeUntil-elapsed)/.7;scene.position.set((Math.random()-.5)*.18*k,(Math.random()-.5)*.1*k,(Math.random()-.5)*.18*k);}else scene.position.set(0,0,0);if(reelPhase==='stamp'&&elapsed>=resultAt+2.8)reelStep();}
$('reelMode').addEventListener('click',()=>setReel(!reel));$('reelExit').addEventListener('click',()=>setReel(false));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&reel)setReel(false);});
// 위에서 보기: 3D와 같은 방향(침대 왼쪽, 욕실 오른쪽)으로 눕혀, 목표 칩과 조이스틱을 피한 자리에 방 전체를 맞춘다.
function setTopCamera(){const{W,D}=model,h=$('viewer').clientHeight,w=$('viewer').clientWidth,tan=Math.tan(camera.fov*Math.PI/360),top=52,bottom=getComputedStyle($('stick')).display==='none'?30:136,perMetre=Math.min((w-32)/D,(h-top-bottom)/W),far=h/2/(perMetre*tan)+WALL,floor=h/2/(far*tan),x=W/2+(h/2-top-(h-top-bottom)/2)/floor;
 controls.maxDistance=Math.max(18,far);controls.target.set(x,0,D/2);camera.position.set(x+.001,far,D/2);camera.lookAt(controls.target);controls.update();}
function setCamera(){if(!model)return;if(mode==='top')return setTopCamera();controls.maxDistance=18;const{W,D}=model;controls.target.set(W/2,.45,D/2);camera.position.set(W+3.7,Math.max(D,W)*1.45,-3.2);const factor=Math.max(1,(reel?.9:1.2)/camera.aspect);camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);camera.lookAt(controls.target);controls.update();}
function poseAt(distance){let done=0;for(let i=1;i<route.length;i++){const d=route[i].distanceTo(route[i-1]);if(done+d>=distance){walker.position.lerpVectors(route[i-1],route[i],d?(distance-done)/d:0);walker.position.y=0;const v=route[i].clone().sub(route[i-1]);walker.rotation.y=Math.atan2(v.x,v.z)+(model.kind==='side'?Math.PI/2:0);return;}done+=d;}const last=route.at(-1);if(last)walker.position.set(last.x,0,last.z);}
function animate(now){requestAnimationFrame(animate);if(!renderer)return;const delta=Math.max(0,(now-(animate.last||now))/1000);animate.last=now;if(!onScreen&&!reel)return;if(auto||reel)autoTick(delta);else walkTick(Math.min(delta,.1),now);
 // 시점을 벽 뒤로 돌리면 그 벽은 숨겨서 방 안이 보이게 한다.
 if(parts.areaLabel)parts.areaLabel.visible=mode!=='top';parts.left.visible=camera.position.x>-.1;parts.back.visible=camera.position.z<model.D+.1;
 controls.update();renderer.render(scene,camera);}
function autoTick(delta){elapsed+=delta;const walkSeconds=routeLength/.62;const cycle=walkSeconds+(trip?6.4:3);const local=trip?Math.min(elapsed,walkSeconds+2.7):elapsed%cycle;walker.rotation.x=0;walker.rotation.z=0;arms.forEach((arm,i)=>{arm.rotation.x=0;arm.rotation.z=(i?1:-1)*.12;});shoppingBags.forEach(b=>{b.position.copy(b.userData.home);b.rotation.set(0,0,0);});let moving=local<walkSeconds;poseAt(Math.min(local*.62,routeLength));
 if(trip&&local>=walkSeconds){const t=local-walkSeconds,[dx,dz]=trip.direction;walker.rotation.y=Math.atan2(dx,dz);const origin=new THREE.Vector3(trip.from[0],0,trip.from[1]),contact=new THREE.Vector3(trip.contact[0],0,trip.contact[1]);
  if(t<.8){const f=t/.8;walker.position.lerpVectors(origin,contact,f);moving=true;legs[0].rotation.x=-.65*f;}
  else if(t<1.7){const f=(t-.8)/.9;walker.position.copy(contact);walker.rotation.x=.30*f;walker.rotation.z=Math.sin(f*18)*.13;arms.forEach((a,i)=>{a.rotation.z=(i?1:-1)*(.35+Math.sin(f*20)*.4);a.rotation.x=-.5;});legs[0].rotation.x=-.75;legs[1].rotation.x=.4;}
  else{const fall=Math.min((t-1.7)/.65,1),ease=1-(1-fall)**3;walker.position.copy(contact);walker.position.x+=dx*.18*ease;walker.position.z+=dz*.18*ease;walker.position.y=.14*ease;walker.rotation.x=.30+(Math.PI/2-.30)*ease;arms.forEach((a,i)=>{a.rotation.z=(i?1:-1)*.65;a.rotation.x=-.35;});legs[0].rotation.x=-.35;legs[1].rotation.x=.20;shoppingBags.forEach(b=>{b.position.x+=b.userData.sign*.30*ease;b.position.y-=.12*ease;b.rotation.z=b.userData.sign*1.1*ease;b.rotation.x=.45*ease;});
   if(t>5.2){const f=Math.min((t-5.2)/1.2,1);walker.rotation.x*=1-f;walker.position.lerp(origin,f);}
  }
 }
 if(moving)legs.forEach((leg,n)=>leg.rotation.x=Math.sin(elapsed*7+n*Math.PI)*.28);else if(!trip||local<walkSeconds)legs.forEach(leg=>leg.rotation.x=0);reelTick(walkSeconds);}
// ---- 직접 걷기: 조이스틱·방향키 입력을 지금 카메라 방향 기준으로 바꿔 한 걸음씩 옮긴다. ----
const WALK_SPEED=1.25,held=new Set(),stick={id:null,x:0,y:0};
const KEYS={ArrowUp:[0,1],KeyW:[0,1],ArrowDown:[0,-1],KeyS:[0,-1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
function releaseInput(){held.clear();stick.id=null;stick.x=stick.y=0;$('stickKnob').style.transform='';$('stick').classList.remove('on');}
function inputVector(){let x=stick.x,y=stick.y;for(const code of held){x+=KEYS[code][0];y+=KEYS[code][1];}const size=Math.hypot(x,y);return size>1?[x/size,y/size]:[x,y];}
let stuckFor=0,glowUntil=0,swing=0;
function walkTick(delta,now){
  const [ix,iy]=inputVector(),power=Math.hypot(ix,iy);
  walker.rotation.x=walker.rotation.z=0;
  let going=false;
  if(power>.12){
    const e=camera.matrixWorld.elements,len=Math.hypot(e[0],e[2])||1,rx=e[0]/len,rz=e[2]/len;
    const dx=(rx*ix+rz*iy)/power,dz=(rz*ix-rx*iy)/power,before=player;
    player={...walkMove(player,dx,dz,WALK_SPEED*power*delta,model),wish:player.wish};
    const done=Math.hypot(player.x-before.x,player.z-before.z);going=done>delta*.15;swing+=done*9;
    let want=Math.atan2(dx,dz)+(player.side?Math.PI/2:0),turn=(want-heading)%(Math.PI*2);if(turn>Math.PI)turn-=Math.PI*2;if(turn<-Math.PI)turn+=Math.PI*2;heading+=turn*Math.min(1,delta*14);
    stuckFor=player.blocked?stuckFor+delta:0;
    if(stuckFor>.1)showStuck(player.hit,now);
    else if(player.side&&!before.side)say('좁아서 옆으로 지나가요.',1600);
    if(player.blocked)walker.rotation.x=.1;
    checkGoal();
  }else stuckFor=0;
  if(glowing&&now>glowUntil)glow(null);
  walker.position.set(player.x,0,player.z);walker.rotation.y=heading;
  arms.forEach((arm,i)=>{arm.rotation.x=going?Math.sin(swing+i*Math.PI+Math.PI)*.3:stuckFor>.1?-.9:0;arm.rotation.z=(i?1:-1)*.12;});
  legs.forEach((leg,i)=>leg.rotation.x=going?Math.sin(swing+i*Math.PI)*.45:0);
  shoppingBags.forEach(b=>{b.position.copy(b.userData.home);b.rotation.set(0,0,0);});
  if(marker){marker.userData.pin.position.y=.98+Math.sin(now/260)*.05;}
}
const objectOf=hit=>hit.kind==='case'?caseGroups[placed.findIndex(c=>c.x===hit.box.x&&c.z===hit.box.z&&!c.out)]:hit.kind==='wall'?parts.edges[hit.wall]:hit.kind==='extra'?parts.extra[model.extraBeds.indexOf(hit.box)]:parts[hit.kind];
// 걸린 물건을 붉게 물들인다.
function glow(target){
  if(glowing===target)return;
  const paint=(t,on)=>{if(!t)return;if(Object.values(parts.edges).includes(t)){t.visible=on;return;}for(const o of Array.isArray(t)?t:[t])o.traverse(m=>{if(m.material?.emissive){m.material.emissive.set(on?'#d9481c':'#000000');m.material.emissiveIntensity=on?.55:1;}});};
  paint(glowing,false);paint(target,true);glowing=target;
}
const STUCK={case:'캐리어에 걸렸어요. 끌어서 옮겨 보세요.',bed:'침대에 막혔어요.',extra:'추가 침대에 막혔어요.',bath:'욕실 벽에 막혔어요.',wall:'벽에 막혔어요.'};
function showStuck(hit,now){glow(objectOf(hit));glowUntil=now+1100;say(STUCK[hit.kind],1500,'stuck');}
let sayTimer=0;
function say(text,ms,kind=''){const el=$('toast');clearTimeout(sayTimer);if(el.textContent!==text)el.textContent=text;el.className='toast show '+kind;if(ms)sayTimer=setTimeout(()=>{el.className='toast '+kind;el.textContent='';},ms);}
const goalSpot=()=>goal===0?model.bedGoal:goal===1?model.bathGoal:null;
function placeMarker(){
  if(marker){group.remove(marker);marker=null;}
  const at=goalSpot();if(!at||auto||reel||!group)return;
  marker=new THREE.Group();marker.position.set(at[0],0,at[1]);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.2,.26,40),new THREE.MeshBasicMaterial({color:'#315e70',side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;marker.add(ring);
  const pin=new THREE.Group(),cone=new THREE.Mesh(new THREE.ConeGeometry(.08,.18,16),new THREE.MeshBasicMaterial({color:'#315e70'}));cone.rotation.x=Math.PI;cone.position.y=-.24;pin.add(cone);
  label(goal===0?'침대 옆':'욕실 앞',0,0,0,{bg:'#315e70',ink:'#ffffff',parent:pin});marker.userData.pin=pin;marker.add(pin);group.add(marker);
}
function checkGoal(){
  const at=goalSpot();if(!at||Math.hypot(player.x-at[0],player.z-at[1])>.3)return;
  goal++;placeMarker();updateText();say(goal===1?'침대 옆이에요. 이제 욕실 앞까지 가 보세요.':'모두 지나갔어요!',3200,'good');
}
function setAuto(on){
  if(auto===on)return;auto=on;elapsed=0;releaseInput();glow(null);
  if(!on&&walker){player={...spawn(model,bodyOf(state),[walker.position.x,walker.position.z]),wish:bodyOf(state)};}
  $('autoWalk').textContent=on?'직접 걷기':'자동으로 보기';$('autoWalk').setAttribute('aria-pressed',String(on));$('viewer').classList.toggle('auto',on);say('',1);
  if(routeLine)routeLine.visible=on;if(group)placeMarker();updateText();
}
function startWalking(){if(reel)return false;if(auto)setAuto(false);return true;}

// 조이스틱: 누른 손가락 하나만 따라간다. 3D 화면과 다른 요소라서 시점 돌리기와 섞이지 않는다.
function stickMove(e){const r=$('stick').getBoundingClientRect(),max=r.width*.34;let x=(e.clientX-r.left-r.width/2)/max,y=(e.clientY-r.top-r.height/2)/max;const size=Math.hypot(x,y);if(size>1){x/=size;y/=size;}stick.x=x;stick.y=-y;$('stickKnob').style.transform=`translate(${x*max}px,${y*max}px)`;}
function stickEnd(e){if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;$('stickKnob').style.transform='';$('stick').classList.remove('on');}}
$('stick').addEventListener('pointerdown',e=>{if(stick.id!==null||!startWalking())return;e.preventDefault();stick.id=e.pointerId;try{$('stick').setPointerCapture(e.pointerId);}catch{}$('stick').classList.add('on');stickMove(e);});
$('stick').addEventListener('pointermove',e=>{if(e.pointerId===stick.id)stickMove(e);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('stick').addEventListener(type,stickEnd);
for(const type of ['touchstart','touchmove'])$('stick').addEventListener(type,e=>e.preventDefault(),{passive:false});
$('stick').addEventListener('contextmenu',e=>e.preventDefault());

// 방이 화면에 보일 때만 방향키를 쓴다. 방을 지나 스크롤하면 방향키는 평소처럼 페이지를 움직인다.
addEventListener('keydown',e=>{
  if(!KEYS[e.code]||!scene||!onScreen||e.ctrlKey||e.metaKey||e.altKey||$('imagePreview').open||e.target.closest?.('input:not([type=checkbox]),select,textarea')||!startWalking())return;
  e.preventDefault();held.add(e.code);
});
addEventListener('keyup',e=>held.delete(e.code));
addEventListener('blur',releaseInput);document.addEventListener('visibilitychange',releaseInput);

// ---- 캐리어 끌기: 캐리어 위에서 시작한 손가락은 캐리어만, 빈 곳에서 시작한 손가락은 시점만 움직인다. ----
let drag=null;const touching=new Set();
function rayAt(e){const r=renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);return ray;}
function pickCase(e){const hit=rayAt(e).intersectObjects(caseGroups.map(g=>g.children.at(-1)),false)[0];return hit?{index:hit.object.userData.caseIndex,point:hit.point}:null;}
const inside=skip=>placed.filter((c,i)=>i!==skip&&!c.out);
function dragStart(e){
  if(e.target!==renderer.domElement||reel)return;
  if(e.isPrimary&&!drag)touching.clear();
  if(drag){e.stopPropagation();return;}
  const first=touching.size===0;touching.add(e.pointerId);
  const hit=first&&e.button===0?pickCase(e):null;if(!hit)return;
  e.stopPropagation();e.preventDefault();startWalking();glow(null);say('',1);
  const c=placed[hit.index];
  drag={id:e.pointerId,index:hit.index,was:model.kind,plane:new THREE.Plane(new THREE.Vector3(0,1,0),-hit.point.y),dx:c.x-hit.point.x,dz:c.z-hit.point.z,from:c};
  try{renderer.domElement.setPointerCapture(e.pointerId);}catch{}
  renderer.domElement.style.cursor='grabbing';caseGroups[hit.index].position.y=.05;
}
function dragMove(e){
  if(!drag){if(e.pointerType==='mouse'&&!e.buttons&&!reel)renderer.domElement.style.cursor=pickCase(e)?'grab':'';return;}
  if(e.pointerId!==drag.id)return;
  const at=rayAt(e).ray.intersectPlane(drag.plane,new THREE.Vector3());if(!at)return;
  const c=dragCase(placed[drag.index],at.x+drag.dx,at.z+drag.dz,model,inside(drag.index),player);
  placed[drag.index]=c;caseGroups[drag.index].position.set(c.x+c.w/2,.05,c.z+c.d/2);
  model.bags=inside(-1);model.obstacles=[...model.furniture,...model.bags];
}
function dragEnd(e){
  touching.delete(e.pointerId);if(!drag||e.pointerId!==drag.id)return;
  const c=placed[drag.index],far=Math.hypot(c.x-drag.from.x,c.z-drag.from.z);const was=drag.was;drag=null;renderer.domElement.style.cursor='';
  if(far>.02){moved=true;if(goal===2)goal=0;build();const shut=model.kind==='blocked',opened=was==='blocked'&&!shut;say(shut?'옮겼어요. 아직 길이 막혀 있어요.':opened?'옮겼어요. 이제 지나갈 수 있어요.':'옮겼어요.',2200,opened?'good':'');}
  else{caseGroups.forEach(g=>g.position.y=0);say('캐리어를 잡고 끌면 자리가 바뀌어요.',2000);}
}
function resize(force=false){if(!renderer)return;const el=$('viewer'),key=el.clientWidth+'x'+el.clientHeight;if(!el.clientWidth||(key===resize.key&&force!==true))return;resize.key=key;renderer.setSize(el.clientWidth,el.clientHeight);camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();if(controls&&model)setCamera();}
const syncView=()=>{$('view3d').setAttribute('aria-pressed',String(mode==='3d'));$('viewTop').setAttribute('aria-pressed',String(mode==='top'));};
// 인원이 바뀌어 추가 침대가 달라지면 입구에서 다시 시작하고, 옮겨 둔 캐리어는 되도록 그 자리에 둔다.
function recrew(){
  const l=simulate(state);
  if(JSON.stringify(l.extraBeds)===JSON.stringify(model.extraBeds))build();
  else{goal=0;elapsed=0;player=spawn(l,bodyOf(state));if(moved)placed=refitCases(placed,state,l,player);else placed=casesOf(l);build();}
  const note=bedNote();if(note)say(note,2600);
}
// 무엇이 바뀌었는지에 따라: 방·개수·캐리어 크기는 처음부터, 펼침은 짐만 다시 놓기, 꾸미기는 모습만 바꾸기.
function apply(key){say('',1);if(['area','cases','size'].includes(key))restart(key==='area');else if(key==='people'||key==='kids')recrew();else if(key==='opened'||NUMBERS.includes(key))refit();else build();}
document.querySelectorAll('[data-set]').forEach(b=>b.addEventListener('click',()=>{
  const key=b.dataset.set,next={...state,[key]:b.dataset.value};
  if(key==='size')[next.caseH,next.caseW,next.caseD]=presets[b.dataset.value];
  state=normalize(next);fill();apply(key);
}));
document.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>{const key=b.dataset.step;state=normalize({...state,[key]:state[key]+Number(b.dataset.by)});fill();apply(key);}));
$('settings').addEventListener('input',e=>{if(e.target.type==='number'){read();apply(e.target.id==='roomArea'?'area':e.target.id);}});
$('settings').addEventListener('change',e=>{if(e.target.type==='file')return;if(e.target.type==='number'){fill();return;}read();fill();apply(e.target.id);});
$('resetSim').addEventListener('click',()=>{state={...defaults};fill();restart(true);});
$('replay').addEventListener('click',()=>{heading=0;restart(true);say('',1);});
$('autoWalk').addEventListener('click',()=>setAuto(!auto));
for(const[id,v]of[['view3d','3d'],['viewTop','top']])$(id).addEventListener('click',()=>{mode=v;syncView();if(controls)setCamera();});
fill();restart();
function shareURL(){read();const u=new URL(location.href);u.search=toParams(state).toString();u.hash='';return u;}
$('shareLink').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(shareURL().href);$('shareStatus').textContent='같은 조건으로 열리는 링크를 복사했어요.';}catch{document.querySelectorAll('.share-actions input').forEach(el=>el.remove());const input=document.createElement('input');input.value=shareURL().href;input.setAttribute('aria-label','공유 링크');input.style.width='100%';document.querySelector('.share-actions').append(input);input.select();$('shareStatus').textContent='표시된 링크를 복사해 주세요.';}});
$('saveImage').addEventListener('click',()=>{read();if(!renderer){$('shareStatus').textContent='3D 화면이 준비되면 저장할 수 있어요.';return;}renderer.render(scene,camera);const c=document.createElement('canvas');c.width=1200;c.height=1060;const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#202124';ctx.font='bold 38px sans-serif';ctx.fillText('객실 공간 시뮬레이션',40,65);ctx.font='24px sans-serif';const caseLabel=isCustomCase()?`${state.caseH}×${state.caseW}×${state.caseD}cm`:state.size+'인치';ctx.fillText(`${state.area}㎡ / ${state.height!==defaults.height?state.height+'cm / ':''}${crewText(state)} / ${caseLabel} ${state.cases}개 ${state.opened?'펼침':'접힘'}${state.shopping?' / 쇼핑백':''}${state.konbini?' / 편의점 봉투':''}`,40,112);const source=renderer.domElement;const scale=Math.min(1120/source.width,690/source.height),w=source.width*scale,h=source.height*scale;ctx.drawImage(source,(1200-w)/2,150,w,h);ctx.fillStyle='#315e70';ctx.font='bold 31px sans-serif';ctx.fillText([resultTitle(),bedNote().slice(0,-1)].filter(Boolean).join(' · '),40,900);ctx.fillStyle='#686b70';ctx.font='20px sans-serif';ctx.fillText('실제 호텔 도면이 아니라 면적에 맞춘 예시 배치예요',40,950);ctx.font='bold 23px sans-serif';ctx.fillText('NoMoreNarrowRoom',40,1010);c.toBlob(blob=>{if(!blob)return;if(imageURL)URL.revokeObjectURL(imageURL);imageURL=URL.createObjectURL(blob);$('sharingImage').src=imageURL;$('downloadImage').href=imageURL;$('downloadImage').download=`nmnr-${state.area}sqm.png`;$('imagePreview').showModal();$('shareStatus').textContent='공유 이미지를 만들었어요.';},'image/png');});
$('closePreview').addEventListener('click',()=>$('imagePreview').close());$('downloadImage').addEventListener('click',()=>{$('shareStatus').textContent='이미지 다운로드를 시작했어요.';});
try{THREE=await import('three');const {OrbitControls}=await import('three/addons/controls/OrbitControls.js');scene=new THREE.Scene();scene.background=new THREE.Color('#eef1f3');renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;$('viewer').append(renderer.domElement);renderer.domElement.setAttribute('aria-label','사람과 캐리어가 배치된 3D 객실');camera=new THREE.PerspectiveCamera(36,1,.1,100);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=4;controls.maxDistance=18;controls.maxPolarAngle=Math.PI/2.03;const ambient=new THREE.HemisphereLight('#ffffff','#a5a3a0',1.7);scene.add(ambient);const light=new THREE.DirectionalLight('#fff6ea',2.6);light.position.set(3,9,-3);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-8,right:8,top:8,bottom:-8});light.shadow.bias=-.001;scene.add(light);resize();new ResizeObserver(()=>resize()).observe($('viewer'));build(true);$('loadMessage').hidden=true;$('viewer').classList.add('ready');
  // 부모(#viewer)에서 먼저 받아, 캐리어를 잡은 손가락은 시점 조작(OrbitControls)으로 넘기지 않는다.
  $('viewer').addEventListener('pointerdown',dragStart,true);renderer.domElement.addEventListener('pointermove',dragMove);for(const type of ['pointerup','pointercancel'])addEventListener(type,dragEnd);
  new IntersectionObserver(([en])=>{onScreen=en.intersectionRatio>=.35;if(!onScreen)releaseInput();},{threshold:[0,.35,1]}).observe($('viewer'));
  say(getComputedStyle($('stick')).display==='none'?'방향키나 WASD로 걸어 보세요.':'조이스틱을 밀어서 걸어 보세요.',6000);$('saveImage').disabled=false;requestAnimationFrame(animate);const q=new URLSearchParams(location.search);const sizes=(q.get('sizes')||'').split(',').map(Number).filter(n=>n>=10&&n<=80);if(sizes.length)reelSizes=sizes;if(q.get('reel')==='1')setReel(true);}catch(error){$('loadMessage').textContent='3D 화면을 불러오지 못했어요. 새로고침하거나 다른 브라우저에서 열어 주세요.';console.error(error);}

if(embedded){
  const main=document.querySelector('.sim-main');
  new ResizeObserver(()=>window.parent.postMessage({type:'nmnr:simulator',height:Math.ceil(main.getBoundingClientRect().height+16)},location.origin)).observe(main);
}
