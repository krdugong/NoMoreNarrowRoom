'use strict';
const hotels = window.NMNR_HOTELS || [];
const state = {room: 0, area: 'all', bath: 'all', feature: 'all', pax: 2, parking: 'all', sort: 'community', query: ''};
// 주차(렌터카 도시용): details.parking이 객체인 호텔만 목록에 주차 요금을 보여 주고, 주차 필터 버튼은 그 도시 페이지에만 있다.
const parkOf = h => h.details && h.details.parking && typeof h.details.parking === 'object' ? h.details.parking : null;
const yen = n => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}엔`;
const parkShort = p => !p ? '' : p.available === false ? '주차장 없음' : p.free ? '무료 주차' : Number.isFinite(p.feePerNight) ? `주차 1박 ${yen(p.feePerNight)}` : '주차 가능';
const parkLong = p => p.available === false ? ['호텔 주차장 없음', p.note].filter(Boolean).join(' · ') : [p.free ? '투숙객 무료' : Number.isFinite(p.feePerNight) ? `1박 ${yen(p.feePerNight)}` : '요금 확인 중', Number.isFinite(p.spaces) && `${p.spaces}대`, p.type, p.heightLimit && `높이 제한 ${p.heightLimit}`, p.reservation, p.note].filter(Boolean).join(' · ');
const parkOk = h => state.parking === 'all' || (p => Boolean(p && p.available !== false && (state.parking !== 'free' || p.free)))(parkOf(h));
// 3인·4인 필터는 일본 현지 예약 사이트 성인 N명 검색에 플랜이 있는 호텔만 보여주고, 면적도 그 인원 객실 기준으로 바꿉니다.
const sizeOf = h => state.pax === 3 ? h.minRoom3Pax : state.pax === 4 ? h.minRoom4Pax : h.minRoom2Pax;
const roomOf = h => state.pax === 3 ? h.roomType3Pax : state.pax === 4 ? h.roomType4Pax : h.roomType;
const paxOk = h => state.pax === 2 || (state.pax === 3 ? h.pax3 === true : h.pax4 === true);
const paxCell = n => h => h[`pax${n}`] === undefined ? '미확인' : h[`pax${n}`] ? `${escapeHTML(h[`roomType${n}Pax`] || `${n}인 객실`)}${Number.isFinite(h[`minRoom${n}Pax`]) ? ` ${h[`minRoom${n}Pax`]}㎡` : ''}` : `${n}인 플랜 없음`;
const hasFeature = (h, key) => key === 'all' || Boolean(h.bath === true && h.bathFeatures && h.bathFeatures[key]);
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
function roomFeel(m) {
  if (!Number.isFinite(m)) return '공식 면적 확인 중';
  if (m <= 15) return '캐리어 펴면 길 막힘';
  if (m < 20) return '둘이 쓰면 조금 타이트';
  if (m < 25) return '캐리어 2개도 비교적 여유';
  return '일본 도심호텔 기준 넓은 편';
}
function bathStatus(h) { return h.bath ? 'yes' : /확인 안 됨/.test(h.bathLabel) ? 'unknown' : 'no'; }
function current() {
  const list = hotels.filter(h => (state.area === 'all' || h.area === state.area) && paxOk(h) && (state.room === 0 || (Number.isFinite(sizeOf(h)) && sizeOf(h) >= state.room)) && (state.bath === 'all' || bathStatus(h) === state.bath) && hasFeature(h, state.feature) && parkOk(h) && [h.name, ...(h.aliases || [])].some(n => n.toLocaleLowerCase('ko').includes(state.query.trim().toLocaleLowerCase('ko'))));
  const byName = (a, b) => a.name.localeCompare(b.name, 'ko');
  list.sort((a, b) => {
    if (state.sort === 'community') return ((b.community && b.community.mentions) || 0) - ((a.community && a.community.mentions) || 0) || byName(a,b);
    if (state.sort === 'popular') return (a.popularityRank ?? Infinity) - (b.popularityRank ?? Infinity) || byName(a,b);
    if (['room', 'small', 'bath'].includes(state.sort) && (sizeOf(a) == null || sizeOf(b) == null)) {
      if (sizeOf(a) == null && sizeOf(b) == null) return byName(a,b);
      return sizeOf(a) == null ? 1 : -1;
    }
    if (state.sort === 'room') return sizeOf(b) - sizeOf(a) || byName(a,b);
    if (state.sort === 'small') return sizeOf(a) - sizeOf(b) || byName(a,b);
    if (state.sort === 'bath') return Number(b.bath) - Number(a.bath) || sizeOf(b) - sizeOf(a) || byName(a,b);
    return byName(a,b);
  });
  return list;
}
function render() {
  const list = current();
  document.querySelector('#count').textContent = `${list.length}곳 / 전체 ${hotels.length}곳${state.pax > 2 ? ` · ${state.pax}인 객실 기준` : ''}`;
  document.querySelector('#results').innerHTML = list.length ? list.map((h,index) => {
    const status = bathStatus(h);
    const sz = sizeOf(h);
    const label = status === 'yes' ? '♨ 대욕장 있음' : status === 'unknown' ? '대욕장 확인 필요' : '대욕장 없음';
    const park = parkOf(h);
    return `<article class="hotel"><details class="hotel-info"><summary><span class="hotelname"><strong>${escapeHTML(h.name)}</strong><small class="review-note">${park ? `<b class="park-chip${park.free && park.available !== false ? ' free' : ''}">P ${parkShort(park)}</b> ` : ''}${h.community ? `<span>후기 언급 ${h.community.mentions}건</span> ` : h.reviewSourceUrl ? '<span>후기 참고</span> ' : ''}${escapeHTML(h.reviewNote || h.roomType)} ${h.verifiedAt ? `<span class="vdate">${h.verifiedAt.slice(0, 4)}.${h.verifiedAt.slice(5, 7)} 확인</span>` : ''}</small></span><span class="size"><strong>${Number.isFinite(sz) ? `${sz}<small>㎡</small>` : '<span class="unknown-size">미확인</span>'}</strong><span class="feel">${state.pax > 2 ? `${state.pax}인 · ${escapeHTML(roomOf(h) || '')}` : roomFeel(h.minRoom2Pax)}</span></span><span class="bath ${status}"><b>${label}</b>${status === 'yes' ? `<small>${escapeHTML(h.bathLabel)}</small>` : ''}</span><span class="area">${escapeHTML(h.area)}</span><span class="expand"><span class="sr-only">상세 정보</span></span></summary><div class="detail"><dl><div><dt>확인 객실 타입</dt><dd>${escapeHTML(h.roomType)}</dd></div><div><dt>대욕장 / 온욕시설</dt><dd>${escapeHTML(h.bathLabel)}</dd></div><div><dt>확인 근거</dt><dd>${escapeHTML(h.verification)}</dd></div><div><dt>정보 확인일</dt><dd>${escapeHTML(h.verifiedAt)}</dd></div><div><dt>후기 언급</dt><dd>${h.community ? `${h.community.mentions}건 · ${escapeHTML(h.community.scope||"대욕장 호텔")} 중 ${h.community.rank}위 (${escapeHTML(h.community.when||"2023~2026년 게시글")})` : '상위 20위 밖'}</dd></div>${park ? `<div><dt>주차</dt><dd>${escapeHTML(parkLong(park))}</dd></div>` : ''}<div><dt>3인 객실</dt><dd>${paxCell(3)(h)}</dd></div><div><dt>4인 객실</dt><dd>${paxCell(4)(h)}</dd></div></dl><p>${Number.isFinite(h.minRoom2Pax) ? `기본 객실 면적 ${h.minRoom2Pax}㎡` : '기본 객실 면적 확인 중'} · 2인 투숙 가능한 기본 객실 중 가장 작은 방 기준. 예약 전 선택한 객실의 면적${h.bath ? '과 온욕시설 이용 조건' : ''}을 확인하세요.</p>${h.reviewSourceUrl ? `<p class="review-source">한줄 메모는 후기 일부를 참고해 정리했습니다. <a href="${escapeHTML(h.reviewSourceUrl)}" target="_blank" rel="noopener">트립닷컴 후기 보기 ↗</a> · 확인 ${escapeHTML(h.reviewCheckedAt)}</p>` : ''}</div></details>${Number.isFinite(h.minRoom2Pax) || h.tripUrl ? `<div class="booking-row">${Number.isFinite(h.minRoom2Pax) ? `<button type="button" class="simulation-link" data-sim-area="${h.minRoom2Pax}" data-sim-name="${escapeHTML(h.name)}" aria-expanded="false" aria-controls="inline-sim-${index}" aria-label="${escapeHTML(h.name)} ${h.minRoom2Pax}㎡ 캐리어 시뮬레이션">캐리어 시뮬레이션</button>` : ''}${h.tripUrl ? `<span>날짜별 요금과 예약 가능한 객실 확인</span><a class="booking-link" href="${escapeHTML(h.tripUrl)}" target="_blank" rel="sponsored noopener" aria-label="${escapeHTML(h.name)} 트립닷컴에서 가격 보기 · 새 탭">트립닷컴에서 가격 보기 <span aria-hidden="true">↗</span></a>` : ''}</div>` : ''}${Number.isFinite(h.minRoom2Pax) ? `<section class="inline-simulator" id="inline-sim-${index}" aria-label="${escapeHTML(h.name)} 캐리어 시뮬레이션" hidden></section>` : ''}</article>`;
  }).join('') : '<div class="empty">조건에 맞는 호텔이 없습니다.<br>방 크기나 지역 조건을 조금 넓혀보세요.<button id="emptyReset">조건 초기화</button></div>';
  document.querySelector('#emptyReset')?.addEventListener('click', resetAll);
  document.dispatchEvent(new Event('nmnr:filterschange')); 
}
function sync() {
  for (const key of ['room', 'area', 'bath', 'feature', 'pax', 'parking']) {
    document.querySelectorAll(`[data-${key}]`).forEach(button => {
      const active = String(state[key]) === button.dataset[key];
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  document.querySelector('#sort').value = state.sort;
  document.querySelector('#search').value = state.query;
}
function resetAll() {
  Object.assign(state, {room: 0, area: 'all', bath: 'all', feature: 'all', pax: 2, parking: 'all', sort: 'community', query: ''});
  sync(); render();
}
for (const key of ['room', 'area', 'bath', 'feature', 'pax', 'parking']) {
  document.querySelectorAll(`[data-${key}]`).forEach(button => button.addEventListener('click', () => {
    state[key] = ['room', 'pax'].includes(key) ? Number(button.dataset[key]) : button.dataset[key];
    sync(); render();
  }));
}
document.querySelector('#sort').addEventListener('change', event => { state.sort = event.target.value; render(); });
document.querySelector('#search').addEventListener('input', event => { state.query = event.target.value; render(); });
document.querySelector('#reset').addEventListener('click', resetAll);
document.querySelectorAll('[data-area-count]').forEach(label => {
  label.textContent = `${hotels.filter(h => h.area === label.dataset.areaCount).length}곳`;
});
document.querySelector('#total').textContent = `${hotels.length}곳`;
sync(); render();

function closeInlineSimulator(panel) {
  document.querySelector(`[aria-controls="${panel.id}"]`)?.setAttribute('aria-expanded','false');
  panel.hidden=true;
  panel.replaceChildren();
}
document.querySelector('#results').addEventListener('click',event=>{
  const close=event.target.closest('.inline-sim-close');
  if(close){const panel=close.closest('.inline-simulator');const trigger=document.querySelector(`[aria-controls="${panel.id}"]`);closeInlineSimulator(panel);trigger?.focus();return;}
  const button=event.target.closest('[data-sim-area]');
  if(!button)return;
  const panel=document.getElementById(button.getAttribute('aria-controls'));
  if(!panel.hidden){closeInlineSimulator(panel);return;}
  document.querySelectorAll('.inline-simulator:not([hidden])').forEach(closeInlineSimulator);
  const url=`./simulator.html?area=${encodeURIComponent(button.dataset.simArea)}`;
  panel.innerHTML=`<div class="inline-sim-head"><strong>${escapeHTML(button.dataset.simName)} · ${button.dataset.simArea}㎡</strong><div><a class="inline-sim-full" href="${url}">더 크게 보기 ↗</a><button type="button" class="inline-sim-close">접기</button></div></div><iframe src="${url}&embed=1&v=20261013area" title="${escapeHTML(button.dataset.simName)} 객실 면적의 캐리어 시뮬레이션"></iframe>`;
  panel.hidden=false;
  button.setAttribute('aria-expanded','true');
});
window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.data?.type!=='nmnr:simulator')return;
  const frame=[...document.querySelectorAll('.inline-simulator iframe')].find(frame=>frame.contentWindow===event.source);
  if(!frame)return;
  if(Number.isFinite(event.data.height))frame.style.height=Math.max(300,Math.min(3000,event.data.height))+'px';
  if(typeof event.data.params==='string'){
    const allowed=['area','height','build','people','size','cases','opened','shopping','konbini','caseH','caseW','caseD','skin','hair','hairColor','top','bottom','mate'];
    const params=new URLSearchParams(event.data.params),clean=new URLSearchParams();
    allowed.forEach(key=>{if(params.has(key))clean.set(key,params.get(key));});
    frame.closest('.inline-simulator').querySelector('.inline-sim-full').href='./simulator.html?'+clean;
  }
});
