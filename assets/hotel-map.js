'use strict';
(() => {
  const canvas=document.querySelector('.geographic-map');
  if(!canvas)return;
  const message=document.querySelector('#mapLoadMessage');
  if(!window.L){message.textContent='지도를 불러오지 못했습니다. 위의 지역 필터로 호텔을 찾을 수 있습니다.';return;}
  const configs={"kyoto":{"zoom":14,"areas":[["교토역",34.9858,135.7588,"교토역 · 하치조구치","left",true],["고조",34.9962,135.7594,"고조역","left",false],["가라스마",35.0037,135.7596,"시조역 · 가라스마역","left",true],["시조·가와라마치",35.0037,135.769,"가와라마치역","right",true],["산조·기온",35.009,135.772,"산조역 · 기온시조역","right",false]]},"nagoya":{"zoom":14,"areas":[["나고야역",35.1709,136.8815,"나고야역 · 메이에키","left",true],["마루노우치",35.1731,136.8986,"마루노우치역","top",false],["후시미",35.1692,136.8975,"후시미역","left",true],["사카에",35.1681,136.9089,"사카에역","right",true],["가나야마",35.1431,136.9008,"가나야마역","right",false]]},"osaka":{"zoom":13,"areas":[["난바",34.6659,135.5012,"난바역","left",true],["신사이바시",34.675,135.501,"신사이바시역","right",true],["우메다",34.7025,135.4959,"우메다역 · 오사카역","top",true],["혼마치",34.6819,135.499,"혼마치역","left",false],["요도야바시",34.693,135.502,"요도야바시역","right",false],["닛폰바시",34.666,135.507,"닛폰바시역","right",false],["신세카이",34.6525,135.5063,"쓰텐카쿠 · 신세카이","right",false],["유니버설시티",34.6667,135.435,"유니버설시티역","left",false],["텐노지",34.6465,135.514,"텐노지역","right",false],["교바시",34.6969,135.5333,"교바시역","right",false],["고베(산노미야)",34.6945,135.195,"산노미야역 · 모토마치","top",false,true]]},"sapporo":{"zoom":16,"areas":[["삿포로역",43.0687,141.3508,"JR 삿포로역","left",true],["오도리",43.0606,141.3533,"오도리역 · 공원","right",true],["다누키코지",43.057,141.352,"다누키코지 4초메","left",true],["스스키노",43.0555,141.3533,"스스키노역","right",true],["나카지마코엔",43.0467,141.3544,"나카지마코엔역","right",false],["오타루",43.1985,140.998,"오타루역 · 운하","top",true,true]]},"fukuoka":{"zoom":15,"areas":[["하카타",33.5902,130.4206,"하카타역","right",true],["텐진",33.5908,130.3997,"텐진역","left",true],["나카스",33.5947,130.4065,"나카스카와바타역","top",true]]},"tokyo":{"zoom":13,"areas":[["이케부쿠로",35.7295,139.7109,"이케부쿠로역","left",false],["닛포리",35.7278,139.7709,"닛포리역","top",false],["우에노",35.7138,139.7773,"우에노역","left",true],["아사쿠사",35.7107,139.7975,"아사쿠사역","right",false],["오시아게",35.7107,139.8133,"오시아게역 · 스카이트리","top",false],["긴시초",35.6968,139.814,"긴시초역","top",false],["료고쿠",35.6967,139.7933,"료고쿠역","left",false],["아키하바라",35.6983,139.773,"아키하바라역","right",false],["신주쿠",35.6907,139.7006,"신주쿠역","left",true],["칸다",35.6918,139.7709,"칸다역","right",false],["니혼바시",35.688,139.7745,"니혼바시 · 고덴마초","right",false],["츠키지",35.6654,139.7707,"츠키지역","right",false],["핫초보리",35.6748,139.7777,"핫초보리역","right",false],["아카사카",35.6727,139.7372,"아카사카역","top",false],["센다가야",35.6812,139.7113,"센다가야 · 국립경기장역","left",false],["도요스",35.655,139.7964,"도요스역","right",false],["도쿄역",35.6812,139.7671,"도쿄역 · 마루노우치·야에스","right",true],["히비야",35.6748,139.7596,"히비야역","top",false],["긴자",35.672,139.7638,"긴자역","top",false],["신바시",35.6662,139.7583,"신바시역","top",false],["시오도메",35.6631,139.7598,"시오도메역","top",false],["롯폰기",35.6628,139.7315,"롯폰기역","right",true],["시부야",35.658,139.7016,"시부야역","left",true],["시바·다이몬",35.6569,139.754,"다이몬역 · 하마마쓰초 주변","top",false],["시바공원",35.6548,139.7492,"시바공원역 · 도쿄타워 주변","top",false],["시오미",35.6589,139.8174,"시오미역","top",false],["시나가와",35.6285,139.7388,"시나가와역","right",true],["고탄다",35.6264,139.7234,"고탄다역","top",false],["오이마치",35.6063,139.7349,"오이마치역","right",false],["요코하마",35.456,139.631,"요코하마역 · 간나이","top",true,true]]},"okinawa":{"zoom":12,"areas":[["국제거리",26.215,127.684,"국제거리 · 겐초마에역","right",true],["아사히바시·도마리",26.2133,127.6748,"아사히바시역 · 도마리항","left",false],["오모로마치",26.2236,127.6973,"오모로마치역","top",false],["차탄",26.3165,127.7575,"아메리칸빌리지","right",true],["온나",26.46,127.82,"온나 리조트 해안","right",true]]},"kumamoto":{"zoom":14,"areas":[["구마모토역",32.7897,130.6894,"JR 구마모토역","right",true],["사쿠라마치",32.7985,130.702,"사쿠라마치 버스터미널","left",true],["시모토리",32.7997,130.7075,"시모토리 · 신시가이","bottom",true],["스이도초",32.8057,130.7143,"스이도초·시청앞","left",true]]}};
  const config=configs[canvas.dataset.city];
  if(!config)return;
  const areas=config.areas;
  const map=L.map(canvas,{scrollWheelZoom:false,zoomControl:false});
  L.control.zoom({position:'topright',zoomInTitle:'지도 확대',zoomOutTitle:'지도 축소'}).addTo(map);
  L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
  const tiles=L.tileLayer(canvas.dataset.tiles,{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',className:'hotel-base-tiles'}).addTo(map);
  const bounds=L.latLngBounds(areas.filter(a=>!a[6]).map(a=>[a[1],a[2]]));
  const overview=()=>map.fitBounds(bounds,{padding:[65,45],maxZoom:config.zoom,animate:false});
  const hotelLayer=L.layerGroup().addTo(map);
  const callouts=L.layerGroup().addTo(map);
  let hotelPins=[];
  // Separate overlapping buttons, leaving a dot and connector at the real coordinate.
  function positionPins(){
    callouts.clearLayers();const occupied=[];
    for(const[marker,location]of hotelPins){
      const origin=map.latLngToLayerPoint(location);let point=origin;
      const candidates=[[0,0]];
      for(const distance of [36,72,108])for(const[dx,dy]of [[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,1]])candidates.push([dx*distance,dy*distance]);
      for(const[dx,dy]of candidates){const candidate=origin.add([dx,dy]);if(occupied.every(p=>Math.abs(p.x-candidate.x)>=36||Math.abs(p.y-candidate.y)>=36)){point=candidate;break;}}
      occupied.push(point);const display=map.layerPointToLatLng(point);marker.setLatLng(display);
      if(point.distanceTo(origin)>0){
        L.polyline([location,display],{color:'#315e70',weight:1.5,interactive:false}).addTo(callouts);
        L.circleMarker(location,{radius:3,color:'#315e70',weight:1,fillOpacity:1,interactive:false}).addTo(callouts);
      }
    }
  }
  const highlight=L.layerGroup().addTo(map);
  const hint=document.querySelector('#mapSelection');
  const markers=new Map();
  for(const[name,lat,lng,anchor,direction,major]of areas){
    const count=hotels.filter(h=>h.area===name).length;
    const marker=L.marker([lat,lng],{icon:L.divIcon({className:'area-pin-wrap',html:`<button type="button" class="area-pin" aria-label="${escapeHTML(name)} 지역 호텔 ${count}곳 보기"><span></span></button>`,iconSize:[32,32],iconAnchor:[16,16]}),keyboard:false}).addTo(map);
    const select=()=>document.querySelector(`.filters [data-area="${name}"]`).click();
    marker.bindTooltip(`<button type="button" aria-label="${escapeHTML(name)} 지역 호텔 ${count}곳 보기">${escapeHTML(name)} <span>${count}곳</span></button>`,{interactive:true,permanent:major,direction,className:'area-map-label',offset:[0,0]});
    marker.on('click',select);marker.getTooltip().on('click',select);
    markers.set(name,{marker,anchor,major});
  }
  let lastView='';
  function update(){
    hotelLayer.clearLayers();highlight.clearLayers();callouts.clearLayers();hotelPins=[];
    const item=markers.get(state.area);
    const visible=current().filter(h=>h.location);
    for(const[name,{marker,major}]of markers){
      marker.getElement()?.querySelector('button')?.setAttribute('aria-pressed',String(name===state.area));
      marker.getElement()?.querySelector('button')?.classList.toggle('selected',name===state.area);
      const permanent=item?name===state.area:major||map.getZoom()>=14;
      marker.getTooltip().options.permanent=permanent;
      const count=hotels.filter(h=>h.area===name).length;
      marker.getTooltip().setContent(`<button type="button" aria-label="${escapeHTML(name)} 지역 호텔 ${count}곳 보기">${escapeHTML(item&&name===state.area?markers.get(name).anchor:name)} ${item?'':`<span>${count}곳</span>`}</button>`);
      if(permanent)marker.openTooltip();else marker.closeTooltip();
      marker.getTooltip().getElement()?.classList.toggle('station-map-label',Boolean(item));
    }
    if(item){
      visible.forEach(h=>{
        const label=`${h.name} 위치 보기`;
        const marker=L.marker([h.location.lat,h.location.lng],{keyboard:false,icon:L.divIcon({className:'hotel-pin-wrap',html:`<button type="button" class="hotel-map-pin" aria-label="${escapeHTML(label)}"><span aria-hidden="true"></span></button>`,iconSize:[32,32],iconAnchor:[16,16]})}).addTo(hotelLayer);
        hotelPins.push([marker,L.latLng(h.location.lat,h.location.lng)]);
        marker.bindTooltip(escapeHTML(h.name),{direction:'top',className:'hotel-map-label'});
        marker.bindPopup(`<div class="hotel-map-popup"><strong>${escapeHTML(h.name)}</strong><p>${Number.isFinite(h.minRoom2Pax)?`${h.minRoom2Pax}㎡`:'면적 확인 중'} · ${bathStatus(h)==='yes'?'대욕장 있음':bathStatus(h)==='no'?'대욕장 없음':'대욕장 확인 필요'}</p><button type="button" class="map-show-hotel">목록에서 보기 ↓</button></div>`,{maxWidth:260});
        marker.on('popupopen',()=>{
          const button=marker.getPopup().getElement().querySelector('.map-show-hotel');
          button.addEventListener('click',()=>{
            const row=[...document.querySelectorAll('.hotel')].find(r=>r.querySelector('.hotelname strong')?.textContent===h.name);
            if(row){row.querySelector('details').open=true;row.scrollIntoView({behavior:'smooth',block:'center'});row.querySelector('summary').focus({preventScroll:true});}
          });
        });
      });
      if(visible.length){
        const selectedBounds=L.latLngBounds(visible.map(h=>[h.location.lat,h.location.lng])).extend(item.marker.getLatLng());
        L.rectangle(selectedBounds.pad(.16),{color:'#315e70',weight:1,fillOpacity:.07,interactive:false}).addTo(highlight);
        const key=state.area+visible.map(h=>h.id).sort().join(',');
        if(lastView!==key){map.fitBounds(selectedBounds,{padding:[45,45],maxZoom:17,animate:false});lastView=key;}
      }else if(lastView!==state.area+'empty'){map.setView(item.marker.getLatLng(),16,{animate:false});lastView=state.area+'empty';}
      positionPins();
      hint.textContent=`${state.area} · ${item.anchor} 주변 / 호텔 ${visible.length}곳 · 호텔 점을 누르면 호텔 정보를 볼 수 있습니다.`;
    }else{
      if(lastView!=='all'){overview();lastView='all';}
      hint.textContent='지역 이름을 누르면 해당 호텔들이 점으로 표시됩니다.'+(areas.some(a=>a[6])?` 시내에서 먼 지역(${areas.filter(a=>a[6]).map(a=>a[0]).join('·')})은 지도 밖에 있어 지역 버튼으로 볼 수 있습니다.`:'');
    }
  }
  document.querySelector('#mapOverview').addEventListener('click',()=>{document.querySelector('.filters [data-area="all"]').click();overview();});
  document.querySelector('#mapDetail').addEventListener('click',event=>{
    const active=event.currentTarget.getAttribute('aria-pressed')!=='true';
    event.currentTarget.setAttribute('aria-pressed',String(active));event.currentTarget.textContent=active?'간결한 지도':'도로 자세히';canvas.classList.toggle('map-detailed',active);
  });
  document.addEventListener('nmnr:filterschange',update);
  map.on('zoomend',()=>{
    positionPins();
    if(state.area==='all')for(const{marker,major}of markers.values()){
      const permanent=major||map.getZoom()>=14;marker.getTooltip().options.permanent=permanent;
      if(permanent)marker.openTooltip();else marker.closeTooltip();
    }
  });
  let loaded=false;
  tiles.on('tileload',()=>{loaded=true;message.hidden=true;});
  tiles.on('tileerror',()=>{if(!loaded){message.hidden=false;message.textContent='배경 지도를 불러오지 못했습니다. 호텔 점과 지역 필터는 계속 사용할 수 있습니다.';}});
  update();
})();
