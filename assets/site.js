'use strict';
const hotels = window.NMNR_HOTELS || [];
const state = {room: 0, area: 'all', bath: 'all', feature: 'all', pax: 2, parking: 'all', sort: 'community', query: '', near: null};
const parkOf = h => h.details && h.details.parking && typeof h.details.parking === 'object' ? h.details.parking : null;
const yen = n => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}엔`;
const parkShort = p => !p ? '' : p.available === false ? '주차장 없음' : p.free ? '무료 주차' : Number.isFinite(p.feePerNight) ? `주차 1박 ${yen(p.feePerNight)}` : '주차 가능';
const parkLong = p => p.available === false ? ['호텔 주차장 없음', p.note].filter(Boolean).join(' · ') : [p.free ? '투숙객 무료' : Number.isFinite(p.feePerNight) ? `1박 ${yen(p.feePerNight)}` : '요금 확인 중', Number.isFinite(p.spaces) && `${p.spaces}대`, p.type, p.heightLimit && `높이 제한 ${p.heightLimit}`, p.reservation, p.note].filter(Boolean).join(' · ');
const parkOk = h => state.parking === 'all' || (p => Boolean(p && p.available !== false && (state.parking !== 'free' || p.free)))(parkOf(h));
const sizeOf = h => state.pax === 3 ? h.minRoom3Pax : state.pax === 4 ? h.minRoom4Pax : h.minRoom2Pax;
const roomOf = h => state.pax === 3 ? h.roomType3Pax : state.pax === 4 ? h.roomType4Pax : h.roomType;
const paxOk = h => state.pax === 2 || (state.pax === 3 ? h.pax3 === true : h.pax4 === true);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const paxCell = n => h => h[`pax${n}`] == null ? '미확인' : h[`pax${n}`] ? `${escapeHTML(h[`roomType${n}Pax`] || `${n}인 객실`)}${Number.isFinite(h[`minRoom${n}Pax`]) ? ` ${h[`minRoom${n}Pax`]}㎡` : ''}` : `${n}인 플랜 없음`;
const hasFeature = (h, key) => key === 'all' || Boolean(h.bath === true && h.bathFeatures && h.bathFeatures[key]);
// 호텔 페이지 주소. scripts/build-seo.cjs의 hotelSlug와 같은 규칙이에요(후쿠오카만 id에 도시 이름이 없어요).
const hotelSlug = h => /^(tokyo|osaka|kyoto|sapporo|nagoya|okinawa|kumamoto|beppu|matsuyama|kagoshima|nagasaki|takamatsu|shizuoka)_/.test(h.id) ? h.id.replace(/_/g, '-') : `fukuoka-${h.id}`;
const hotelUrl = h => `/hotel/${hotelSlug(h)}/`;
// trip_sub2로 어느 자리에서 눌렀는지 구분해요.
const tripLink = (h, slot) => h.tripUrl ? `<a class="price-button" href="${escapeHTML(`${h.tripUrl}&trip_sub2=${slot}`)}" data-track="${escapeHTML(h.name)}" target="_blank" rel="sponsored nofollow noopener" aria-label="${escapeHTML(h.name)} 트립닷컴에서 가격 보기 · 새 탭">가격 보기</a>` : '';
// 후기 링크에도 가격 버튼과 같은 제휴 값을 붙여요(# 앞에 넣어야 해서 URL로 다뤄요).
const reviewUrl = h => { const u = new URL(h.reviewSourceUrl); if (h.tripUrl) { const t = new URL(h.tripUrl).searchParams; for (const k of ['Allianceid', 'SID', 'trip_sub1', 'trip_sub3']) if (t.has(k)) u.searchParams.set(k, t.get(k)); u.searchParams.set('trip_sub2', 'review'); } return u.href; };
const naverLink = h => h.naverUrl ? `<a class="price-button naver-button" href="${escapeHTML(h.naverUrl)}" data-track="${escapeHTML(h.name)} (네이버)" target="_blank" rel="sponsored nofollow noopener" aria-label="${escapeHTML(h.name)} 네이버에서 보기 · 새 탭">네이버에서 보기</a>` : '';
const shownSize = m => Number.isFinite(m) ? Math.round(m) : null;
const roomFeel = m => { const n = shownSize(m); return n === null ? '공식 면적 확인 중' : n <= 15 ? '캐리어 펴면 길 막힘' : n < 20 ? '둘이 쓰면 조금 타이트' : n < 25 ? '캐리어 2개도 비교적 여유' : '일본 도심호텔 기준 넓은 편'; };
const sizeHtml = h => { const n = shownSize(sizeOf(h)); return n === null ? '<b class="unknown-size">면적 미확인</b>' : `<b>${n}<small>㎡</small></b>`; };
const bathStatus = h => h.bath ? 'yes' : /확인 안 됨/.test(h.bathLabel || '') ? 'unknown' : 'no';
const BATH = {yes: '있음', no: '없음', unknown: '확인 필요'};
function accessText(h) {
  const a = h.details && h.details.access && h.details.access[0];
  if (!a || !a.station) return h.area;
  if (Number.isFinite(a.min)) return a.min === 0 ? `${a.station} 직결` : `${a.station} 도보 ${a.min}분`;
  return Number.isFinite(a.car) ? `${a.station} 차로 약 ${a.car}분` : a.station;
}
// 고른 역(또는 지도에 보이는 범위) 근처인지 봐요. 역은 승강장이 여러 곳이라 가장 가까운 점에서 재요.
const NEAR_M = 800;
const metersTo = (h, points) => {
  if (!h.location || !Number.isFinite(h.location.lat)) return Infinity;
  const r = Math.PI / 180, {lat, lng} = h.location;
  return Math.min(...points.map(([a, b]) => Math.hypot((lng - b) * r * Math.cos((a + lat) / 2 * r), (lat - a) * r) * 6371000));
};
const inBox = (h, [west, south, east, north]) => Boolean(h.location) && h.location.lat >= south && h.location.lat <= north && h.location.lng >= west && h.location.lng <= east;
const nearOk = h => !state.near || (state.near.points ? metersTo(h, state.near.points) <= NEAR_M : inBox(h, state.near.box));
const nearText = h => state.near && state.near.points ? `${state.near.name.replace(/\(.*\)$/, '')} 직선 ${Math.max(50, Math.round(metersTo(h, state.near.points) / 10) * 10)}m` : '';
const mentionText = h => h.community && h.community.mentions ? `후기 ${h.community.mentions}건` : '';
function current() {
  const list = hotels.filter(h => (state.area === 'all' || h.area === state.area) && nearOk(h) && paxOk(h) && (state.room === 0 || (Number.isFinite(sizeOf(h)) && sizeOf(h) >= state.room)) && (state.bath === 'all' || bathStatus(h) === state.bath) && hasFeature(h, state.feature) && parkOk(h) && [h.name, ...(h.aliases || [])].some(n => n.toLocaleLowerCase('ko').includes(state.query.trim().toLocaleLowerCase('ko'))));
  const byName = (a, b) => a.name.localeCompare(b.name, 'ko');
  list.sort((a, b) => {
    if (state.sort === 'community') return ((b.community && b.community.mentions) || 0) - ((a.community && a.community.mentions) || 0) || byName(a, b);
    if (state.sort === 'near' && state.near && state.near.points) return metersTo(a, state.near.points) - metersTo(b, state.near.points) || byName(a, b);
    if (state.sort === 'popular') return (a.popularityRank ?? Infinity) - (b.popularityRank ?? Infinity) || byName(a, b);
    if (['room', 'small', 'bath'].includes(state.sort) && (sizeOf(a) == null || sizeOf(b) == null)) return sizeOf(a) == null && sizeOf(b) == null ? byName(a, b) : sizeOf(a) == null ? 1 : -1;
    if (state.sort === 'room') return sizeOf(b) - sizeOf(a) || byName(a, b);
    if (state.sort === 'small') return sizeOf(a) - sizeOf(b) || byName(a, b);
    if (state.sort === 'bath') return Number(b.bath) - Number(a.bath) || sizeOf(b) - sizeOf(a) || byName(a, b);
    return byName(a, b);
  });
  return list;
}
function detailHtml(h, park) {
  return `<div class="detail"><dl><div><dt>지역</dt><dd>${escapeHTML(h.area)}</dd></div><div><dt>확인 객실 타입</dt><dd>${escapeHTML(h.roomType)}</dd></div><div><dt>대욕장 / 온욕시설</dt><dd>${BATH[bathStatus(h)]}${h.bathLabel && !/^대욕장 없음$/.test(h.bathLabel) ? ` · ${escapeHTML(h.bathLabel)}` : ''}</dd></div><div><dt>확인 근거</dt><dd>${escapeHTML(h.verification)}</dd></div><div><dt>정보 확인일</dt><dd>${escapeHTML(h.verifiedAt)}</dd></div><div><dt>후기 언급</dt><dd>${h.community ? `${h.community.mentions}건 · ${escapeHTML(h.community.scope || '대욕장 호텔')} 중 ${h.community.rank}위 (${escapeHTML(h.community.when || '2023~2026년 게시글')})` : '상위 20위 밖'}</dd></div>${park ? `<div><dt>주차</dt><dd>${escapeHTML(parkLong(park))}</dd></div>` : ''}<div><dt>3인 객실</dt><dd>${paxCell(3)(h)}</dd></div><div><dt>4인 객실</dt><dd>${paxCell(4)(h)}</dd></div></dl><p>${Number.isFinite(h.minRoom2Pax) ? `기본 객실 면적 ${h.minRoom2Pax}㎡` : '기본 객실 면적 확인 중'} · 2인 투숙 가능한 기본 객실 중 가장 작은 방 기준. 예약 전 선택한 객실의 면적${h.bath ? '과 온욕시설 이용 조건' : ''}을 확인하세요.</p>${h.reviewSourceUrl ? `<p class="review-source">한줄 메모는 후기 일부를 참고해 정리했습니다. <a href="${escapeHTML(reviewUrl(h))}" data-track="${escapeHTML(h.name)} (후기)" target="_blank" rel="sponsored nofollow noopener">트립닷컴 후기 보기 ↗</a> · 확인 ${escapeHTML(h.reviewCheckedAt)}</p>` : ''}</div>`;
}
function hotelHtml(h, index) {
  const park = parkOf(h), sim = Number.isFinite(h.minRoom2Pax);
  const meta = [bathStatus(h) === 'yes' && '<b class="has-bath">♨ 대욕장</b>', escapeHTML(nearText(h)), escapeHTML(accessText(h)), park && escapeHTML(parkShort(park)), mentionText(h)].filter(Boolean).map(t => `<span>${t}</span>`).join(' · ');
  return `<article class="hotel" data-hotel-id="${escapeHTML(h.id)}"><div class="hotel-head"><h3><a href="${hotelUrl(h)}">${escapeHTML(h.name)}</a></h3><p class="hotel-size">${sizeHtml(h)}<span class="feel">${state.pax > 2 ? `${state.pax}인 · ${escapeHTML(roomOf(h) || '')}` : roomFeel(h.minRoom2Pax)}</span></p><p class="hotel-meta">${meta}</p><p class="hotel-note">${escapeHTML(h.reviewNote || h.roomType)}</p></div><div class="hotel-actions">${tripLink(h, 'city-list')}${naverLink(h)}${sim ? `<button type="button" class="room-3d" data-sim-area="${h.minRoom2Pax}" data-sim-name="${escapeHTML(h.name)}" aria-expanded="false" aria-controls="inline-sim-${index}" aria-label="${escapeHTML(h.name)} ${h.minRoom2Pax}㎡ 방 크기 3D로 보기">방 크기 3D</button>` : ''}</div><details class="hotel-info"><summary>자세히</summary>${detailHtml(h, park)}</details>${sim ? `<section class="inline-simulator" id="inline-sim-${index}" aria-label="${escapeHTML(h.name)} 캐리어 시뮬레이션" hidden></section>` : ''}</article>`;
}
function render() {
  const list = current();
  document.querySelector('#count').textContent = state.near ? `${state.near.points ? `${state.near.name} 800m 안` : '지도에 보이는 곳'} · ${state.pax > 2 ? `${state.pax}명 방 ` : ''}${list.length}곳` : `${list.length}곳 / 전체 ${hotels.length}곳${state.pax > 2 ? ` · ${state.pax}인 객실 기준` : ''}`;
  document.querySelector('#results').innerHTML = list.length ? list.map(hotelHtml).join('') : '<div class="empty">조건에 맞는 호텔이 없어요.<br>방 크기나 지역 조건을 조금 넓혀 보세요.<button id="emptyReset" type="button">조건 초기화</button></div>';
  document.querySelector('#emptyReset')?.addEventListener('click', resetAll);
  document.dispatchEvent(new Event('nmnr:filterschange'));
}
// ↑ 여기까지는 빌드(scripts/build-seo.cjs)가 목록을 미리 그릴 때도 실행해요. 화면 조작은 모두 아래에 둬요.
function sync() {
  for (const key of FILTERS) document.querySelectorAll(`[data-${key}]`).forEach(button => { const active = String(state[key]) === button.dataset[key]; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
  const sort = document.querySelector('#sort'), search = document.querySelector('#search');
  if (sort) sort.value = state.sort;
  if (search && search.value !== state.query) search.value = state.query;
  document.querySelectorAll('[data-chip]').forEach(chip => {
    const [text, on] = CHIPS[chip.dataset.chip]();
    chip.classList.toggle('active', on);
    if (chip.dataset.chip === 'bath') chip.setAttribute('aria-pressed', String(on)); else chip.textContent = text;
  });
  syncNear();
  document.querySelector('.sort-chip')?.classList.toggle('active', state.sort !== START.sort);
  document.querySelector('#reset').hidden = Object.keys(START).every(key => state[key] === START[key]);
}
const START = {...state}, FILTERS = ['room', 'area', 'bath', 'feature', 'pax', 'parking'];
const CHIPS = {
  bath: () => ['', state.bath === 'yes'],
  pax: () => state.pax > 2 ? [`${state.pax}명`, true] : ['인원', false],
  room: () => state.room ? [`${state.room}㎡ 이상`, true] : ['방 크기', false],
  area: () => state.area !== 'all' ? [state.area, true] : ['지역', false],
  feature: () => state.feature !== 'all' ? [{onsen: '천연온천', rotenburo: '노천탕', sauna: '사우나'}[state.feature], true] : ['온천·사우나', false],
  parking: () => state.parking !== 'all' ? [state.parking === 'free' ? '무료 주차' : '주차장 있음', true] : ['주차', false],
  search: () => state.query.trim() ? [`‘${state.query.trim()}’`, true] : ['이름 검색', false]
};
function openPanel(chip) {
  document.querySelectorAll('[data-chip][aria-controls]').forEach(other => {
    const panel = document.getElementById(other.getAttribute('aria-controls')), open = other === chip && other.getAttribute('aria-expanded') !== 'true';
    other.setAttribute('aria-expanded', String(open));
    if (panel) panel.hidden = !open;
    if (open && other.dataset.chip === 'search') document.querySelector('#search').focus();
  });
}
function apply() {
  sync(); render();
  // 목록을 보다가 조건을 바꾸면 새 목록의 처음으로 데려가요.
  const bar = document.querySelector(!place ? '.chipbar' : sideBySide.matches ? '.bars' : '.nearbar').getBoundingClientRect(), top = document.querySelector('.toolbar').getBoundingClientRect().top;
  if (top < bar.bottom) window.scrollBy({top: top - bar.height});
}
function setFilter(key, value) { state[key] = value; autoSort(); openPanel(null); apply(); }
function resetAll() { sortPicked = false; Object.assign(state, START); openPanel(null); apply(); }

/* 어디 근처 / 몇 명 (이 칸이 있는 도시만). 고르면 넓은 방부터 보여 주고, 정렬을 직접 고른 뒤에는 그대로 둬요. */
const place = document.querySelector('#place');
const stations = ((window.NMNR_STATIONS || {})[document.body.dataset.city] || []).map(([name, points]) => ({name, points}));
let sortPicked = false;
function autoSort() {
  if (!place) return;
  if (!sortPicked) state.sort = state.near || state.area !== 'all' || state.pax > 2 ? 'room' : START.sort;
  if (state.sort === 'near' && !(state.near && state.near.points)) { state.sort = 'room'; sortPicked = false; }
}
function setNear(near, area = 'all') { state.near = near; state.area = area; autoSort(); openPanel(null); apply(); }
function syncNear() {
  if (!place) return;
  const fit = hotels.filter(paxOk), option = (value, text) => `<option value="${escapeHTML(value)}">${escapeHTML(text)}</option>`;
  const areas = [...new Set(hotels.map(h => h.area))].map(name => [name, fit.filter(h => h.area === name).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  place.innerHTML = option('', place.dataset.all) + (state.near && state.near.box ? option('box', '지도에 보이는 곳') : '')
    + `<optgroup label="역에서 800m 안">${stations.map((s, i) => [i, s, fit.filter(h => metersTo(h, s.points) <= NEAR_M).length]).filter(([, , n]) => n).map(([i, s, n]) => option(`s${i}`, `${s.name} ${n}곳`)).join('')}</optgroup>`
    + `<optgroup label="지역">${areas.map(([name, n]) => option(`a${name}`, `${name} ${n}곳`)).join('')}</optgroup>`;
  place.value = state.near ? (state.near.box ? 'box' : `s${stations.indexOf(state.near)}`) : state.area !== 'all' ? `a${state.area}` : '';
  const nearSort = document.querySelector('#sort option[value="near"]');
  if (nearSort) nearSort.hidden = nearSort.disabled = !(state.near && state.near.points);
  document.querySelector('.nearbar').classList.toggle('picked', Boolean(state.near) || state.area !== 'all');
}
place?.addEventListener('change', () => {
  const v = place.value;
  if (v === 'box') return;
  if (v[0] === 's') setNear(stations[Number(v.slice(1))]); else setNear(null, v ? v.slice(1) : 'all');
});

/* 지도 아래(넓은 화면은 옆) 카드 줄 */
const rail = document.querySelector('#rail'), RAIL_MAX = 20;
const sideBySide = window.matchMedia('(min-width:1000px)');
let selectedId = '', quietUntil = 0, railTimer = 0;
function cardHtml(h) {
  const facts = [escapeHTML(nearText(h)), bathStatus(h) === 'yes' && '<b class="has-bath">♨ 대욕장</b>', mentionText(h)].filter(Boolean).join(' · ');
  return `<article class="rail-card${h.id === selectedId ? ' sel' : ''}" data-hotel-id="${escapeHTML(h.id)}"><h3>${escapeHTML(h.name)}</h3><p class="rail-size">${sizeHtml(h)}<span>${escapeHTML(accessText(h))}</span></p><p class="rail-facts">${facts || escapeHTML(roomFeel(sizeOf(h)))}</p><div class="rail-actions">${tripLink(h, 'city-card')}<a class="rail-more" href="${hotelUrl(h)}" aria-label="${escapeHTML(h.name)} 자세히">자세히</a></div></article>`;
}
function renderRail() {
  const list = current();
  if (!list.some(h => h.id === selectedId)) selectedId = '';
  quietUntil = Date.now() + 400;
  rail.innerHTML = list.slice(0, RAIL_MAX).map(cardHtml).join('');
  rail.hidden = !list.length;
  rail.scrollTo({left: 0, top: 0});
}
function showCard(id) {
  let card = rail.querySelector(`[data-hotel-id="${CSS.escape(id)}"]`);
  if (!card) { rail.insertAdjacentHTML('afterbegin', cardHtml(hotels.find(h => h.id === id))); card = rail.firstElementChild; }
  quietUntil = Date.now() + 900;
  rail.scrollTo({left: card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2, top: card.offsetTop - (rail.clientHeight - card.offsetHeight) / 2, behavior: 'smooth'});
}
function selectHotel(id, from) {
  if (from === 'map' && rail) showCard(id);
  if (id === selectedId) return;
  selectedId = id;
  document.querySelectorAll('.rail-card').forEach(card => card.classList.toggle('sel', card.dataset.hotelId === id));
  document.dispatchEvent(new CustomEvent('nmnr:select', {detail: {id, from}}));
}
if (rail) {
  document.addEventListener('nmnr:filterschange', renderRail);
  rail.addEventListener('click', event => { const card = event.target.closest('.rail-card'); if (card && !event.target.closest('a')) selectHotel(card.dataset.hotelId, 'card'); });
  rail.addEventListener('scroll', () => {
    clearTimeout(railTimer);
    if (Date.now() < quietUntil || sideBySide.matches || rail.clientWidth > 600) return;
    railTimer = setTimeout(() => {
      const middle = rail.scrollLeft + rail.clientWidth / 2, off = card => Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
      const card = [...rail.children].reduce((a, b) => off(b) < off(a) ? b : a);
      selectHotel(card.dataset.hotelId, 'rail');
    }, 120);
  }, {passive: true});
}
window.NMNR_APP = {state, stations, list: current, all: () => { const {near, area} = state; Object.assign(state, {near: null, area: 'all'}); const list = current(); Object.assign(state, {near, area}); return list; }, sizeOf, shownSize, hasBath: h => bathStatus(h) === 'yes', cardHtml, setNear, near: nearOk, select: selectHotel, setArea: name => setFilter('area', name), get selected() { return selectedId; }};

for (const key of FILTERS) document.querySelectorAll(`[data-${key}]`).forEach(button => button.addEventListener('click', () => setFilter(key, ['room', 'pax'].includes(key) ? Number(button.dataset[key]) : button.dataset[key])));
document.querySelectorAll('[data-chip]').forEach(chip => chip.addEventListener('click', () => chip.dataset.chip === 'bath' ? setFilter('bath', state.bath === 'yes' ? 'all' : 'yes') : openPanel(chip)));
document.addEventListener('click', event => { if (!event.target.closest('.chipbar')) openPanel(null); });
document.addEventListener('keydown', event => { if (event.key !== 'Escape') return; const open = document.querySelector('[data-chip][aria-expanded="true"]'); if (open) { openPanel(null); open.focus(); } });
document.querySelector('#sort')?.addEventListener('change', event => { state.sort = event.target.value; sortPicked = true; openPanel(null); apply(); });
document.querySelector('#search')?.addEventListener('input', event => { state.query = event.target.value; apply(); });
document.querySelector('#search')?.addEventListener('keydown', event => { if (event.key === 'Enter') { event.target.blur(); openPanel(null); } });
document.querySelector('#reset')?.addEventListener('click', resetAll);
document.querySelectorAll('[data-area-count]').forEach(label => { label.textContent = `${hotels.filter(h => h.area === label.dataset.areaCount).length}곳`; });
document.querySelector('#total').textContent = `${hotels.length}곳`;
// 홈에서 고른 인원(#pax=3)을 이어받아요.
const fromHome = /^#pax=([34])$/.exec(location.hash);
if (fromHome) { state.pax = Number(fromHome[1]); autoSort(); }
sync(); render();

/* 방 크기 3D */
function closeInlineSimulator(panel) { document.querySelector(`[aria-controls="${panel.id}"]`)?.setAttribute('aria-expanded', 'false'); panel.hidden = true; panel.replaceChildren(); }
document.querySelector('#results')?.addEventListener('click', event => {
  const close = event.target.closest('.inline-sim-close');
  if (close) { const panel = close.closest('.inline-simulator'); closeInlineSimulator(panel); document.querySelector(`[aria-controls="${panel.id}"]`)?.focus(); return; }
  const button = event.target.closest('[data-sim-area]');
  const panel = button && document.getElementById(button.getAttribute('aria-controls'));
  if (!panel) return;
  if (!panel.hidden) { closeInlineSimulator(panel); return; }
  document.querySelectorAll('.inline-simulator:not([hidden])').forEach(closeInlineSimulator);
  const url = `./simulator.html?area=${encodeURIComponent(button.dataset.simArea)}`;
  panel.innerHTML = `<div class="inline-sim-head"><strong>${escapeHTML(button.dataset.simName)} · ${button.dataset.simArea}㎡</strong><div><a class="inline-sim-full" href="${url}">더 크게 보기 ↗</a><button type="button" class="inline-sim-close">접기</button></div></div><iframe src="${url}&embed=1&v=20261013area" title="${escapeHTML(button.dataset.simName)} 객실 면적의 캐리어 시뮬레이션"></iframe>`;
  panel.hidden = false; button.setAttribute('aria-expanded', 'true');
});
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.data?.type !== 'nmnr:simulator') return;
  const frame = [...document.querySelectorAll('.inline-simulator iframe')].find(item => item.contentWindow === event.source);
  if (!frame) return;
  if (Number.isFinite(event.data.height)) frame.style.height = Math.max(300, Math.min(3000, event.data.height)) + 'px';
  if (typeof event.data.params === 'string') {
    const allowed = ['area', 'height', 'build', 'people', 'size', 'cases', 'opened', 'shopping', 'konbini', 'caseH', 'caseW', 'caseD', 'skin', 'hair', 'hairColor', 'top', 'bottom', 'mate'];
    const params = new URLSearchParams(event.data.params), clean = new URLSearchParams();
    allowed.forEach(key => { if (params.has(key)) clean.set(key, params.get(key)); });
    frame.closest('.inline-simulator').querySelector('.inline-sim-full').href = './simulator.html?' + clean;
  }
});
