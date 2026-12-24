'use strict';
(() => {
  // 지역 정보: [이름, 위도, 경도, 역 이름, 말풍선 방향, 주요 지역, 멀리 떨어진 지역]
  const configs={"kyoto":{"zoom":14,"areas":[["교토역",34.9858,135.7588,"교토역 · 하치조구치","left",true],["고조",34.9962,135.7594,"고조역","left",false],["가라스마",35.0037,135.7596,"시조역 · 가라스마역","left",true],["시조·가와라마치",35.0037,135.769,"가와라마치역","right",true],["산조·기온",35.009,135.772,"산조역 · 기온시조역","right",false]]},"nagoya":{"zoom":14,"areas":[["나고야역",35.1709,136.8815,"나고야역 · 메이에키","left",true],["마루노우치",35.1731,136.8986,"마루노우치역","top",false],["후시미",35.1692,136.8975,"후시미역","left",true],["사카에",35.1681,136.9089,"사카에역","right",true],["가나야마",35.1431,136.9008,"가나야마역","right",false]]},"osaka":{"zoom":13,"areas":[["난바",34.6659,135.5012,"난바역","left",true],["신사이바시",34.675,135.501,"신사이바시역","right",true],["우메다",34.7025,135.4959,"우메다역 · 오사카역","top",true],["혼마치",34.6819,135.499,"혼마치역","left",false],["요도야바시",34.693,135.502,"요도야바시역","right",false],["닛폰바시",34.666,135.507,"닛폰바시역","right",false],["신세카이",34.6525,135.5063,"쓰텐카쿠 · 신세카이","right",false],["유니버설시티",34.6667,135.435,"유니버설시티역","left",false],["텐노지",34.6465,135.514,"텐노지역","right",false],["교바시",34.6969,135.5333,"교바시역","right",false],["고베(산노미야)",34.6945,135.195,"산노미야역 · 모토마치","top",false,true]]},"sapporo":{"zoom":16,"areas":[["삿포로역",43.0687,141.3508,"JR 삿포로역","left",true],["오도리",43.0606,141.3533,"오도리역 · 공원","right",true],["다누키코지",43.057,141.352,"다누키코지 4초메","left",true],["스스키노",43.0555,141.3533,"스스키노역","right",true],["나카지마코엔",43.0467,141.3544,"나카지마코엔역","right",false],["오타루",43.1985,140.998,"오타루역 · 운하","top",true,true]]},"fukuoka":{"zoom":15,"areas":[["하카타",33.5902,130.4206,"하카타역","right",true],["텐진",33.5908,130.3997,"텐진역","left",true],["나카스",33.5947,130.4065,"나카스카와바타역","top",true]]},"tokyo":{"zoom":13,"areas":[["이케부쿠로",35.7295,139.7109,"이케부쿠로역","left",false],["닛포리",35.7278,139.7709,"닛포리역","top",false],["우에노",35.7138,139.7773,"우에노역","left",true],["아사쿠사",35.7107,139.7975,"아사쿠사역","right",false],["오시아게",35.7107,139.8133,"오시아게역 · 스카이트리","top",false],["긴시초",35.6968,139.814,"긴시초역","top",false],["료고쿠",35.6967,139.7933,"료고쿠역","left",false],["아키하바라",35.6983,139.773,"아키하바라역","right",false],["신주쿠",35.6907,139.7006,"신주쿠역","left",true],["칸다",35.6918,139.7709,"칸다역","right",false],["니혼바시",35.688,139.7745,"니혼바시 · 고덴마초","right",false],["츠키지",35.6654,139.7707,"츠키지역","right",false],["핫초보리",35.6748,139.7777,"핫초보리역","right",false],["아카사카",35.6727,139.7372,"아카사카역","top",false],["센다가야",35.6812,139.7113,"센다가야 · 국립경기장역","left",false],["도요스",35.655,139.7964,"도요스역","right",false],["도쿄역",35.6812,139.7671,"도쿄역 · 마루노우치·야에스","right",true],["히비야",35.6748,139.7596,"히비야역","top",false],["긴자",35.672,139.7638,"긴자역","top",false],["신바시",35.6662,139.7583,"신바시역","top",false],["시오도메",35.6631,139.7598,"시오도메역","top",false],["롯폰기",35.6628,139.7315,"롯폰기역","right",true],["시부야",35.658,139.7016,"시부야역","left",true],["시바·다이몬",35.6569,139.754,"다이몬역 · 하마마쓰초 주변","top",false],["시바공원",35.6548,139.7492,"시바공원역 · 도쿄타워 주변","top",false],["시오미",35.6589,139.8174,"시오미역","top",false],["시나가와",35.6285,139.7388,"시나가와역","right",true],["고탄다",35.6264,139.7234,"고탄다역","top",false],["오이마치",35.6063,139.7349,"오이마치역","right",false],["요코하마",35.456,139.631,"요코하마역 · 간나이","top",true,true]]},"okinawa":{"zoom":12,"areas":[["국제거리",26.215,127.684,"국제거리 · 겐초마에역","right",true],["아사히바시·도마리",26.2133,127.6748,"아사히바시역 · 도마리항","left",false],["오모로마치",26.2236,127.6973,"오모로마치역","top",false],["차탄",26.3165,127.7575,"아메리칸빌리지","right",true],["온나",26.46,127.82,"온나 리조트 해안","right",true]]},"kumamoto":{"zoom":14,"areas":[["구마모토역",32.7897,130.6894,"JR 구마모토역","right",true],["사쿠라마치",32.7985,130.702,"사쿠라마치 버스터미널","left",true],["시모토리",32.7997,130.7075,"시모토리 · 신시가이","bottom",true],["스이도초",32.8057,130.7143,"스이도초·시청앞","left",true]]}};
  const canvas = document.querySelector('.geographic-map');
  const config = canvas && configs[canvas.dataset.city];
  if (!config) return;
  const hotels = (window.NMNR_HOTELS || []).filter(h => h.location && Number.isFinite(h.location.lat) && Number.isFinite(h.location.lng));
  const areas = new Map(config.areas.map(a => [a[0], {name: a[0], at: [a[1], a[2]], dir: a[4], far: Boolean(a[6])}]));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
  const app = () => window.NMNR_APP || {state: {area: 'all', pax: 2}, list: () => hotels, sizeOf: h => h.minRoom2Pax, select() {}, setArea() {}};
  const sizeOf = h => { const v = app().sizeOf(h); return Number.isFinite(v) ? Math.round(v) : null; };
  const mapped = () => app().list().filter(h => h.location && Number.isFinite(h.location.lat) && Number.isFinite(h.location.lng));

  function fail() {
    const message = document.querySelector('#mapLoadMessage');
    if (message) message.textContent = '지도를 불러오지 못했어요. 위의 지역 조건으로 호텔을 찾을 수 있어요.';
  }
  function load(tag, attrs) {
    return new Promise((resolve, reject) => {
      const el = Object.assign(document.createElement(tag), {crossOrigin: ''}, attrs);
      el.onload = resolve; el.onerror = reject; document.head.appendChild(el);
    });
  }
  let started = false;
  function start() {
    if (started) return;
    started = true;
    Promise.all([
      load('link', {rel: 'stylesheet', href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', integrity: 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='}),
      load('script', {src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', integrity: 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='})
    ]).then(init).catch(fail);
  }
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { seen.disconnect(); start(); } }, {rootMargin: '200px'});
    seen.observe(canvas);
  } else start();

  function init() {
    // 터치 기기에서는 한 손가락이 페이지 스크롤, 두 손가락이 지도 이동·확대예요.
    const touch = window.matchMedia('(pointer:coarse)').matches;
    document.querySelector('#mapLoadMessage')?.remove();
    const map = L.map(canvas, {scrollWheelZoom: false, dragging: !touch, zoomControl: false, zoomSnap: 0.5});
    map.attributionControl.setPrefix(false);
    L.control.zoom({position: 'topright', zoomInTitle: '지도 확대', zoomOutTitle: '지도 축소'}).addTo(map);
    L.tileLayer(canvas.dataset.tiles, {maxZoom: 18, className: 'hotel-base-tiles', attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
    const layer = L.layerGroup().addTo(map);

    const all = document.createElement('button');
    all.type = 'button'; all.className = 'map-all'; all.textContent = '전체 지역 보기'; all.hidden = true;
    canvas.appendChild(all);
    const ruler = document.createElement('div');
    ruler.className = 'map-ruler'; ruler.setAttribute('aria-hidden', 'true');
    canvas.appendChild(ruler);

    let selected = '', shownArea = 'all', overviewZoom = config.zoom, frame = 0, dragEnd = 0;

    const measured = new Map();
    function measure(html) {
      if (!measured.has(html)) { ruler.innerHTML = html; const el = ruler.firstElementChild; measured.set(html, [el.offsetWidth, el.offsetHeight]); ruler.textContent = ''; }
      return measured.get(html);
    }
    // 기준점(x, y)에서 방향별로 상자가 놓이는 자리. CSS의 .at-* transform과 같은 값이에요.
    const boxes = {
      left: (x, y, w, h) => [x - w - 8, y - h / 2, x - 8, y + h / 2],
      right: (x, y, w, h) => [x + 8, y - h / 2, x + w + 8, y + h / 2],
      top: (x, y, w, h) => [x - w / 2, y - h - 8, x + w / 2, y - 8],
      bottom: (x, y, w, h) => [x - w / 2, y + 8, x + w / 2, y + h + 8],
      center: (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
    };
    const hit = (a, b, gap = 2) => a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap;
    function controls() {
      const base = canvas.getBoundingClientRect();
      return [...canvas.querySelectorAll('.leaflet-control'), all].filter(el => el.offsetWidth).map(el => { const r = el.getBoundingClientRect(); return [r.left - base.left, r.top - base.top, r.right - base.left, r.bottom - base.top]; });
    }
    function put(at, html, z) {
      L.marker(at, {interactive: false, keyboard: false, zIndexOffset: z, icon: L.divIcon({className: 'map-mark', html, iconSize: [0, 0]})}).addTo(layer);
    }

    function drawAreas(placed) {
      const groups = new Map();
      for (const h of mapped()) { if (!groups.has(h.area)) groups.set(h.area, []); groups.get(h.area).push(h); }
      const size = map.getSize(), current = hotels.find(h => h.id === selected);
      const items = [...groups].filter(([name]) => areas.has(name)).map(([name, list]) => {
        const p = map.latLngToContainerPoint(areas.get(name).at);
        return {name, list, x: p.x, y: p.y, spot: [p.x - 5, p.y - 5, p.x + 5, p.y + 5]};
      }).filter(i => i.x > -10 && i.y > -10 && i.x < size.x + 10 && i.y < size.y + 10).sort((a, b) => b.list.length - a.list.length);
      // 호텔이 많은 동네가 이름표 자리를 먼저 가져요. 그 아래 가려진 작은 동네는 확대하면 나와요.
      const big = item => item.list.length >= 5, crowded = items.length > 12;
      for (const item of items) {
        item.boxed = true;
        if (!big(item) && placed.some(b => hit(item.spot, b, 0))) continue;
        const {name, list, x, y} = item, on = current && current.area === name ? ' sel' : '';
        const sizes = list.map(sizeOf).filter(Number.isFinite), min = Math.min(...sizes), max = Math.max(...sizes), baths = list.filter(h => h.bath).length;
        const facts = [sizes.length ? `${min === max ? min : `${min}~${max}`}㎡` : '', baths ? `<i>♨</i>${baths}` : ''].filter(Boolean).join(' · ');
        const label = `${name} 호텔 ${list.length}곳${sizes.length ? `, ${min === max ? min : `${min}~${max}`}제곱미터` : ''}${baths ? `, 대욕장 ${baths}곳` : ''}`;
        const button = (cls, body) => `<button type="button" class="${cls}${on}" data-map-area="${esc(name)}" aria-label="${esc(label)}">${body}</button>`;
        const wanted = areas.get(name).dir, dirs = [...new Set([wanted, 'top', 'right', 'left', 'bottom'])].filter(d => boxes[d]);
        const forms = [
          ...(crowded && !big(item) ? [] : [[dir => button(`bubble at-${dir}`, `<b>${esc(name)}</b> ${list.length}곳${facts ? `<small>${facts}</small>` : ''}`), dirs]]),
          [dir => button(`bubble at-${dir}`, `<b>${esc(name)}</b> ${list.length}곳`), dirs],
          [() => button('area-count at-center', list.length), ['center']]
        ];
        let done = null;
        for (const [make, ways, over] of big(item) ? forms.flatMap(form => [form, [...form, true]]) : forms) {
          for (const way of ways) {
            const html = make(way), [w, h] = measure(html), box = boxes[way](x, y, w, h);
            const free = box[0] >= 4 && box[1] >= 4 && box[2] <= size.x - 4 && box[3] <= size.y - 4 && !placed.some(b => hit(box, b)) && !items.some(o => o !== item && !o.boxed && hit(box, o.spot, 0) && !(over && !big(o)));
            if (free) { done = {html, box, way}; break; }
          }
          if (done) break;
        }
        if (done) placed.push(done.box);
        if (!done || done.way !== 'center') { placed.push(item.spot); put(areas.get(name).at, done ? '<span class="area-spot"></span>' : button('area-dot at-center', ''), 0); }
        if (done) put(areas.get(name).at, done.html, on ? 900 : 500);
      }
    }

    function drawHotels(placed) {
      const size = map.getSize(), bounds = map.getBounds().pad(0.05);
      const list = mapped().filter(h => bounds.contains([h.location.lat, h.location.lng]));
      list.sort((a, b) => Number(b.id === selected) - Number(a.id === selected));
      const items = list.map((h, order) => { const p = map.latLngToContainerPoint([h.location.lat, h.location.lng]); return {h, order, x: p.x, y: p.y}; });
      for (const item of items) {
        const {h, x, y, order} = item, m = sizeOf(h), sel = h.id === selected;
        const label = `${h.name}, ${m ? `${m}제곱미터` : '면적 확인 중'}${h.bath ? ', 대욕장 있음' : ''}`;
        const button = (cls, body) => `<button type="button" class="${cls}${h.bath ? ' bath' : ''}${sel ? ' sel' : ''}" data-map-hotel="${esc(h.id)}" aria-label="${esc(label)}" title="${esc(h.name)}">${body}</button>`;
        const pin = button('pin at-top', `${h.bath ? '<i>♨</i>' : ''}${m ? `${m}㎡` : '?'}`), [w, ht] = measure(pin), box = boxes.top(x, y, w, ht);
        const at = [h.location.lat, h.location.lng];
        if (sel || (box[0] >= 2 && box[1] >= 2 && box[2] <= size.x - 2 && !placed.some(b => hit(box, b)))) { placed.push([box[0], box[1], box[2], y]); item.pinned = true; put(at, pin, sel ? 2000 : 1000 - order); }
        else { placed.push([x - 5, y - 5, x + 5, y + 5]); put(at, button('hotel-dot at-center', ''), 0); }
      }
      // 자리가 남는 핀 아래에는 호텔 이름을 적어요. 누르거나 마우스를 올리지 않아도 어디인지 보여요.
      for (const {h, x, y, pinned} of items) {
        if (!pinned) continue;
        const html = `<span class="pin-name${h.id === selected ? ' sel' : ''}">${esc(h.name)}</span>`, [w, ht] = measure(html), box = [x - w / 2, y + 2, x + w / 2, y + 2 + ht];
        if (box[0] < 2 || box[2] > size.x - 2 || box[3] > size.y - 2 || placed.some(b => hit(box, b, 1))) continue;
        placed.push(box); put([h.location.lat, h.location.lng], html, 0);
      }
    }

    const pinMode = () => app().state.area !== 'all' || map.getZoom() >= Math.min(16, Math.max(14.5, overviewZoom + 2));
    function draw() {
      frame = 0;
      const active = canvas.contains(document.activeElement) ? document.activeElement.dataset : null;
      const keep = active && (active.mapArea ? `[data-map-area="${CSS.escape(active.mapArea)}"]` : active.mapHotel ? `[data-map-hotel="${CSS.escape(active.mapHotel)}"]` : '');
      const pins = pinMode();
      all.hidden = !pins && map.getZoom() <= overviewZoom;
      layer.clearLayers();
      (pins ? drawHotels : drawAreas)(controls());
      if (keep) canvas.querySelector(keep)?.focus({preventScroll: true});
    }
    const redraw = () => { if (!frame) frame = requestAnimationFrame(draw); };

    function overview() {
      const near = [...areas.values()].filter(a => !a.far).map(a => a.at);
      map.fitBounds(L.latLngBounds(near), {padding: [44, 44], maxZoom: config.zoom, animate: false});
      overviewZoom = map.getZoom();
    }
    function showArea(name) {
      let points = mapped().filter(h => h.area === name).map(h => [h.location.lat, h.location.lng]);
      if (!points.length) points = [areas.get(name).at];
      map.fitBounds(L.latLngBounds(points), {paddingTopLeft: [44, 56], paddingBottomRight: [44, 34], maxZoom: 16, animate: false});
    }
    function follow() {
      const area = app().state.area;
      if (area !== shownArea) { shownArea = area; if (area === 'all' || !areas.has(area)) overview(); else showArea(area); }
      redraw();
    }

    map.on('moveend resize', redraw);
    map.on('dragend', () => { dragEnd = Date.now(); });
    canvas.addEventListener('click', event => {
      if (Date.now() - dragEnd < 60) return;
      if (event.target.closest('.map-all')) { if (app().state.area === 'all') { overview(); redraw(); } else app().setArea('all'); return; }
      const area = event.target.closest('[data-map-area]'), hotel = event.target.closest('[data-map-hotel]');
      if (area) app().setArea(area.dataset.mapArea);
      else if (hotel) app().select(hotel.dataset.mapHotel, 'map');
    });
    document.addEventListener('nmnr:filterschange', follow);
    document.addEventListener('nmnr:select', event => {
      selected = event.detail.id;
      const h = hotels.find(item => item.id === selected);
      if (h && pinMode() && event.detail.from !== 'map') map.panInside([h.location.lat, h.location.lng], {paddingTopLeft: [40, 60], paddingBottomRight: [40, 30]});
      redraw();
    });
    overview();
    selected = app().selected || '';
    follow();
  }
})();
