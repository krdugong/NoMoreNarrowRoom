'use strict';
/* 도시 화면의 큰 지도(MapLibre + OpenFreeMap). 폰은 '지도 보기'를 누를 때, 넓은 화면은 지도가 보일 때 불러와요.
   지도를 불러오지 못해도 목록과 예약 버튼(assets/site.js)은 그대로 동작해요. */
(() => {
  const app = window.NMNR_APP, panel = document.querySelector('#mapPanel'), canvas = document.querySelector('#cityMap');
  if (!app || !panel || !canvas) return;
  const LIB = 'https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl';
  const HASH = {js: 'sha256-6ZgdNFWrBbxJPxG37BYUjURFM1ci3B9I7/uKvM+Jbbk=', css: 'sha256-qx5w1Z7EBGW65+cDDaLzzPKBM/1QLmK9WY7vut/XpzI='};
  const STYLE = 'https://tiles.openfreemap.org/styles/positron';
  // 진한 핀 기준: 인원별로 비교 호텔의 넓은 쪽 4분의 1쯤이에요.
  const WIDE = {2: 20, 3: 30, 4: 40};
  // 건물 자료(data/<도시>-buildings.js)가 있는 도시만 '3D로 보기' 단추가 나와요.
  const CITY = document.body.dataset.city, CAN_3D = ['osaka'].includes(CITY), VERSION = (document.currentScript.src.match(/\?.*/) || [''])[0];
  const $ = s => panel.querySelector(s);
  const openButton = document.querySelector('#mapOpen'), message = $('.map-message'), again = $('.map-again'), pick = $('.map-pick');
  const wideScreen = window.matchMedia('(min-width:1000px)');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const placed = h => h.location && Number.isFinite(h.location.lat) && Number.isFinite(h.location.lng);
  let map = null, loading = null, marks = new Map(), names = [], keepView = false, tall = null, lastLayout = 0, moved = false, still = [];
  const in3d = () => Boolean(tall && tall.on);

  /* 지도 준비 */
  function add(tag, props) {
    return new Promise((done, fail) => { const el = Object.assign(document.createElement(tag), props, {crossOrigin: 'anonymous', onload: done, onerror: () => { el.remove(); fail(new Error('load')); }}); document.head.append(el); });
  }
  // 한글 이름만 남기고, 핀과 겹치기 쉬운 도로 표지와 동네 이름은 빼요. 역 이름은 우리가 직접 놓아요.
  function koreanStyle(style) {
    style.layers = style.layers.filter(l => l.type !== 'symbol' || (!/shield|road_shield|airport|label_other|highway-name/.test(l.id)));
    for (const l of style.layers) if (l.type === 'symbol' && l.layout && l.layout['text-field']) { l.layout['text-field'] = ['coalesce', ['get', 'name:ko'], '']; if (/^label_/.test(l.id)) l.paint = {...l.paint, 'text-color': '#8d9297'}; }
    return style;
  }
  function say(text, retry) {
    message.hidden = !text;
    message.innerHTML = text ? `<p>${text}</p>${retry ? '<button type="button">다시 불러오기</button>' : ''}` : '';
  }
  function load() {
    if (map || loading) return loading;
    say('지도를 불러오고 있어요.');
    loading = (async () => {
      if (!window.maplibregl) await Promise.all([add('link', {rel: 'stylesheet', href: `${LIB}.css`, integrity: HASH.css}), add('script', {src: `${LIB}.js`, integrity: HASH.js})]);
      const reply = await fetch(STYLE);
      if (!reply.ok) throw new Error('style');
      const made = new maplibregl.Map({container: canvas, style: koreanStyle(await reply.json()), bounds: area(), fitBoundsOptions: {padding: space(), maxZoom: 15.5}, minZoom: 6, maxZoom: 18, dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: false,
        locale: {'NavigationControl.ZoomIn': '확대', 'NavigationControl.ZoomOut': '축소', 'Map.Title': '호텔 지도'}});
      made.touchZoomRotate.disableRotation(); made.keyboard.disableRotation();
      made.addControl(new maplibregl.AttributionControl({compact: false}), 'bottom-right');
      if (wideScreen.matches) made.addControl(new maplibregl.NavigationControl({showCompass: false}), 'top-right');
      await new Promise((done, fail) => { made.once('load', done); setTimeout(() => fail(new Error('slow')), 20000); }).catch(error => { made.remove(); throw error; });
      map = made;
      map.on('moveend', event => { layout(); moved = true; if (event.originalEvent) again.hidden = false; });
      map.on('resize', layout);
      map.on('render', follow);
      map.on('click', event => app.select(in3d() ? tall.hit(event.point) : '', 'map'));
      say('');
      if (CAN_3D) addTools();
      draw();
    })().catch(() => { say('지도를 불러오지 못했어요.<br>호텔 목록과 예약 버튼은 그대로 쓸 수 있어요.', true); }).finally(() => { loading = null; });
    return loading;
  }
  message.addEventListener('click', event => { if (event.target.closest('button')) load(); });

  /* 보여 줄 범위 */
  const space = () => wideScreen.matches ? {top: 60, bottom: 60, left: 60, right: 60} : {top: 70, bottom: 70, left: 40, right: 40};
  function area() {
    let spots = app.list().filter(placed).map(h => [h.location.lng, h.location.lat]);
    const near = app.state.near;
    if (near && near.points) spots = spots.concat(near.points.map(([lat, lng]) => [lng, lat]));
    if (!spots.length) spots = app.all().filter(placed).map(h => [h.location.lng, h.location.lat]);
    if (!near && app.state.area === 'all' && spots.length > 8) {
      // 고베처럼 멀리 떨어진 몇 곳 때문에 지도가 너무 작아지지 않게, 호텔이 모인 곳에 맞춰요.
      const mid = i => [...spots].map(s => s[i]).sort((a, b) => a - b)[Math.floor(spots.length / 2)], [x, y] = [mid(0), mid(1)];
      const far = s => Math.hypot((s[0] - x) * 91, (s[1] - y) * 111), limit = Math.max(4, 1.5 * spots.map(far).sort((a, b) => a - b)[Math.floor(spots.length * .75)]);
      spots = spots.filter(s => far(s) <= limit);
    }
    const xs = spots.map(s => s[0]), ys = spots.map(s => s[1]);
    return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
  }

  const fit = duration => in3d() ? tall.frame(app.list().filter(placed), duration) : map.fitBounds(area(), {padding: space(), maxZoom: 15.5, duration});

  /* 3D로 보기: 누를 때만 3D 자료를 받고, 기본은 항상 2D예요. */
  let tools = null, places = null, note = null;
  function addTools() {
    tools = Object.assign(document.createElement('div'), {className: 'map-tools', innerHTML: '<button type="button" class="map-3d">3D로 보기</button><button type="button" class="map-turn" hidden>돌려 보기</button><p class="map-note" role="status" hidden></p>'});
    note = tools.querySelector('.map-note');
    places = Object.assign(document.createElement('div'), {className: 'map-places', hidden: true});
    places.setAttribute('role', 'group'); places.setAttribute('aria-label', '동네로 이동');
    canvas.after(tools); canvas.parentElement.before(places);
    const button = tools.querySelector('.map-3d');
    button.addEventListener('click', () => toggle3d(button));
    // 휴대폰이 그래픽 메모리를 거둬 갔다가 돌려주면 2D로 돌아가고, 다시 누르면 3D를 새로 만들어요.
    map.on('webglcontextlost', () => { button.disabled = true; });
    map.on('webglcontextrestored', () => map.once('idle', () => {
      button.disabled = false;
      const was = in3d();
      if (was) switch3d(button, false);
      tall = null;
      if (was) tell(FAILED);
    }));
    tools.querySelector('.map-turn').addEventListener('click', () => tall.turn());
    places.addEventListener('click', event => {
      const b = event.target.closest('button');
      if (!b) return;
      if (app.selected) app.select('', 'map');
      tall.frame(app.all().filter(h => placed(h) && h.area === b.dataset.area), 900);
      again.hidden = false;
    });
  }
  const tell = text => { note.textContent = text; note.hidden = !text; layout(); };
  const FAILED = '3D를 불러오지 못해서 2D로 보여 드려요.';
  async function toggle3d(button) {
    if (!tall) {
      button.disabled = true; button.textContent = '불러오는 중'; tell('3D 건물을 불러오고 있어요.');
      try {
        const late = new Promise((done, fail) => setTimeout(() => fail(new Error('slow')), 20000));
        const files = [!window.NMNR_BUILDINGS && `data/${CITY}-buildings.js`, !window.NMNR_MAP_3D && 'assets/city-map-3d.js'].filter(Boolean);
        await Promise.race([Promise.all(files.map(src => add('script', {src: src + VERSION}))), late]);
        tall = window.NMNR_MAP_3D(map, app, wideScreen);
      } catch { button.textContent = '3D로 보기'; tell(FAILED); return; } finally { button.disabled = false; }
    }
    switch3d(button, !tall.on);
  }
  function switch3d(button, next) {
    button.textContent = next ? '2D로 보기' : '3D로 보기';
    tools.querySelector('.map-turn').hidden = places.hidden = !next;
    panel.classList.toggle('tall', next);
    // 동네 줄과 높이 안내가 생기거나 없어져 지도 높이가 바뀌어도 보던 곳은 그대로 둬요.
    const center = map.getCenter();
    legend(next);
    map.resize(); map.setCenter(center);
    tall.set(next, app.list().filter(placed));
    draw();
    tell(next ? '3D 건물을 불러오고 있어요.' : '');
    if (next) map.once('idle', () => { if (in3d()) tell(''); });
  }
  // 3D에서 지도가 움직이는 동안 핀이 지붕을 따라가고, 겹치는 이름표를 다시 정리해요.
  function follow() {
    if (!in3d()) return;
    for (const m of marks.values()) raise(m);
    if (moved || (map.isMoving() && (performance.now() - lastLayout > 160 || crash()))) { moved = false; layout(); }
  }
  // 지난번에 정리한 이름표끼리, 또는 지도 위 단추와 부딪치기 시작했는지 봐요.
  function crash() {
    const now = [...still];
    for (const m of [...marks.values(), ...names]) {
      if (!m.rel) continue;
      const {x, y} = spot(m), b = [m.rel[0] + x, m.rel[1] + y, m.rel[2] + x, m.rel[3] + y];
      if (now.some(o => b[0] < o[2] + 2 && b[2] > o[0] - 2 && b[1] < o[3] + 2 && b[3] > o[1] - 2)) return true;
      now.push(b);
    }
    return false;
  }
  function raise(m) {
    m.lift = in3d() ? tall.lift(m) : [0, 0];
    m.el.style.translate = m.lift[0] || m.lift[1] ? `${m.lift[0].toFixed(1)}px ${m.lift[1].toFixed(1)}px` : '';
  }
  const spot = m => { const {x, y} = map.project(m.at), [a, b] = m.lift || [0, 0]; return {x: x + a, y: y + b}; };
  const over = el => { const o = canvas.getBoundingClientRect(), q = el.getBoundingClientRect(); return [q.left - o.left, q.top - o.top, q.right - o.left, q.bottom - o.top]; };

  /* 핀 */
  function mark(at, html, type) {
    const el = document.createElement('div');
    el.className = 'map-mark'; el.innerHTML = html;
    const marker = new maplibregl.Marker({element: el}).setLngLat(at).addTo(map);
    el.removeAttribute('aria-label'); el.removeAttribute('role'); el.removeAttribute('tabindex');
    return {el, top: el.firstElementChild, marker, at, type};
  }
  function draw() {
    legend();
    if (!map) return;
    for (const m of marks.values()) m.marker.remove();
    names.forEach(m => m.marker.remove());
    marks = new Map();
    const inside = app.list().filter(placed), ids = new Set(inside.map(h => h.id)), least = WIDE[app.state.pax];
    for (const h of [...inside, ...app.all().filter(h => placed(h) && !ids.has(h.id))]) {
      const m = app.shownSize(app.sizeOf(h)), bath = app.hasBath(h), size = m === null ? '?' : `${m}㎡`;
      const item = mark([h.location.lng, h.location.lat], `<button type="button" class="mpin${m >= least ? ' wide' : ''}" aria-label="${esc(h.name)}, ${m === null ? '면적 미확인' : size}${bath ? ', 대욕장' : ''}">${CAN_3D ? `<em>${esc(h.name)}</em>` : ''}${bath ? '<i>♨</i>' : ''}<span>${size}</span></button>`);
      item.inside = ids.has(h.id); item.id = h.id;
      item.top.addEventListener('click', event => { event.stopPropagation(); app.select(h.id, 'map'); });
      marks.set(h.id, item);
    }
    const near = app.state.near;
    names = app.stations.map(s => {
      const lat = s.points.reduce((a, p) => a + p[0], 0) / s.points.length, lng = s.points.reduce((a, p) => a + p[1], 0) / s.points.length;
      const item = mark([lng, lat], `<span class="mstation${s === near ? ' on' : ''}">${esc(s.name.replace(/\(.*\)$/, ''))}</span>`);
      item.on = s === near;
      return item;
    });
    if (places) {
      const count = app.all().filter(placed).reduce((a, h) => a.set(h.area, (a.get(h.area) || 0) + 1), new Map());
      places.innerHTML = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')).map(([name]) => `<button type="button" data-area="${esc(name)}">${esc(name.replace(/\(.*/, ''))}</button>`).join('');
    }
    paint3d();
    layout();
  }
  function paint3d() {
    if (!in3d()) return;
    const inside = [...marks.values()].filter(m => m.inside), wide = m => m.top.classList.contains('wide');
    tall.paint(inside.filter(wide).map(m => m.id), inside.filter(m => !wide(m)).map(m => m.id));
  }
  const TURNS = [['top', 'right', 'left', 'bottom'], ['right', 'top', 'left', 'bottom'], ['left', 'top', 'right', 'bottom'], ['bottom', 'right', 'left', 'top']];
  let turn = TURNS[0];
  // 겹치는 핀은 작은 점으로 줄여요. 고른 핀 → 고른 역 → 넓은 방 → 다른 역 → 나머지 순서로 자리를 잡아요.
  function layout() {
    if (!map) return;
    lastLayout = performance.now();
    for (const m of marks.values()) { raise(m); m.top.classList.remove('full'); }
    // 지도 위 단추(3D·확대)와 카드 자리는 비워 둬요.
    const zoomer = canvas.querySelector('.maplibregl-ctrl-group');
    const boxes = tools ? [tools, ...(zoomer ? [zoomer] : []), ...(in3d() && !pick.hidden ? [pick] : [])].map(over) : [], width = canvas.clientWidth, height = canvas.clientHeight;
    still = [...boxes];
    const hit = b => boxes.some(o => b[0] < o[2] + 3 && b[2] > o[0] - 3 && b[1] < o[3] + 3 && b[3] > o[1] - 3);
    const ways = {top: (x, y, w, h) => [x - w / 2, y - h - 8, x + w / 2, y], bottom: (x, y, w, h) => [x - w / 2, y, x + w / 2, y + h + 8], right: (x, y, w, h) => [x, y - h / 2, x + w + 8, y + h / 2], left: (x, y, w, h) => [x - w - 8, y - h / 2, x, y + h / 2], center: (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2]};
    const settle = (item, order, force) => {
      const {x, y} = spot(item), el = item.top;
      el.classList.remove('dot'); el.hidden = false;
      const w = el.offsetWidth, h = el.offsetHeight;
      const way = order.find(k => !hit(ways[k](x, y, w, h))) || (force ? order[0] : '');
      for (const k of Object.keys(ways)) el.classList.toggle(`at-${k}`, k === way);
      if (way && x > -40 && y > -40 && x < width + 40 && y < height + 40) boxes.push(item.box = ways[way](x, y, w, h)); else item.box = null;
      return {way, x, y};
    };
    const list = [...marks.values()], chosen = marks.get(app.selected);
    for (const m of list) { m.top.classList.toggle('sel', m === chosen); m.top.classList.toggle('out', !m.inside); }
    if (chosen) { chosen.top.classList.toggle('full', in3d()); settle(chosen, ['top'], true); chosen.el.style.zIndex = 5; }
    const rest = [], put = m => {
      m.el.style.zIndex = 3;
      if (!m.inside || !settle(m, ['top', 'bottom', 'right', 'left']).way) rest.push(m);
    };
    const others = list.filter(m => m !== chosen), wide = m => m.inside && m.top.classList.contains('wide');
    // 고른 역 이름은 넓은 방 핀이 가장 많이 들어가는 쪽에 둬요.
    const station = names.find(n => n.on), fixed = boxes.length, wides = others.filter(wide);
    if (station) {
      station.el.style.zIndex = 4;
      let best = null;
      for (const k of ['center', 'bottom', 'left', 'right', 'top']) {
        boxes.length = fixed;
        if (!settle(station, [k]).way) continue;
        const fit = wides.filter(m => settle(m, ['top', 'bottom', 'right', 'left']).way).length;
        if (!best || fit > best.fit) best = {k, fit};
      }
      boxes.length = fixed;
      settle(station, [best ? best.k : 'center'], true);
    }
    wides.forEach(put);
    // 다른 역 이름은 호텔 점까지 피해 보고, 빈 곳이 없으면 점 위에 글자가 보이게 둬요.
    const spots = list.map(m => { const {x, y} = spot(m); return [x - 7, y - 7, x + 7, y + 7]; });
    names.filter(n => !n.on).forEach(n => {
      const order = ['center', 'top', 'bottom', 'right', 'left'], real = boxes.length;
      boxes.push(...spots);
      const clear = settle(n, order).way;
      boxes.splice(real, spots.length);
      if (!clear && !settle(n, order).way) n.top.hidden = true;
      n.el.style.zIndex = 2; n.el.style.pointerEvents = 'none';
    });
    others.filter(m => !wide(m)).forEach(put);
    for (const m of rest) {
      m.top.hidden = false; m.top.classList.add('dot'); m.el.style.zIndex = 1;
      for (const k of Object.keys(ways)) m.top.classList.toggle(`at-${k}`, k === 'center');
      const {x, y} = spot(m);
      m.box = null;
      boxes.push([x - 6, y - 6, x + 6, y + 6]);
    }
    if (!in3d()) return;
    // 3D에서는 자리가 남는 호텔부터 이름까지 보여 줘요. 다른 핀·역 이름·단추를 덮거나 화면 밖으로 나가면 크기만 남겨요.
    const logo = canvas.querySelector('.maplibregl-ctrl-attrib');
    if (logo) boxes.push(over(logo));
    const named = [...wides, ...others.filter(m => !wide(m))].filter(m => m.inside && m.box);
    named.forEach(m => m.top.classList.add('full'));
    for (const m of named) m.size = [m.top.offsetWidth, m.top.offsetHeight];
    const real = [...boxes];
    const fill = order => {
      boxes.splice(0, boxes.length, ...real);
      return named.map(m => {
        const {x, y} = spot(m), own = m.box;
        boxes.splice(boxes.indexOf(own), 1);
        const way = order.find(k => { const b = ways[k](x, y, ...m.size); return b[0] > 2 && b[1] > 2 && b[2] < width - 2 && b[3] < height - 2 && !hit(b); });
        const box = way ? ways[way](x, y, ...m.size) : own;
        boxes.push(box);
        return {m, way, box};
      });
    };
    // 지도가 멈추면 이름이 가장 많이 들어가는 방향을 고르고, 움직이는 동안에는 그대로 써요.
    const count = order => fill(order).filter(x => x.way).length;
    if (!map.isMoving()) turn = TURNS.map(order => ({order, n: count(order)})).reduce((a, b) => b.n > a.n ? b : a).order;
    for (const {m, way, box} of fill(turn)) {
      m.top.classList.toggle('full', Boolean(way)); m.box = box;
      if (way) for (const k of Object.keys(ways)) m.top.classList.toggle(`at-${k}`, k === way);
    }
    for (const m of [...list, ...names]) { const {x, y} = spot(m), b = m.box; m.rel = b && [b[0] - x, b[1] - y, b[2] - x, b[3] - y]; }
  }

  /* 지도 위 안내와 카드 */
  function legend(high = in3d()) {
    const {pax, near, area: name} = app.state, n = app.list().length;
    $('.map-where').textContent = `${near ? (near.points ? near.name : '지도에 보이는 곳') : name !== 'all' ? name : document.querySelector('#place').dataset.all} · ${pax}명 · ${n}곳`;
    $('.map-key').innerHTML = `<span><i class="key-wide"></i>${pax}명 방 ${WIDE[pax]}㎡ 이상</span><span><i class="key-bath">♨</i>대욕장</span><span><i class="key-dot"></i>누르면 보여요</span>${high ? '<span>건물 높이는 실제와 다를 수 있어요</span>' : ''}`;
  }
  function showPick() {
    const h = app.selected && [...app.all(), ...app.list()].find(x => x.id === app.selected);
    pick.hidden = !h;
    pick.innerHTML = h ? `${app.cardHtml(h)}<button type="button" class="pick-close" aria-label="카드 닫기">×</button>` : '';
    document.querySelectorAll('#results .hotel').forEach(row => row.classList.toggle('sel', Boolean(h) && row.dataset.hotelId === h.id));
  }
  pick.addEventListener('click', event => { if (event.target.closest('.pick-close')) app.select('', 'map'); });
  document.addEventListener('nmnr:select', () => {
    showPick(); paint3d(); layout();
    const m = marks.get(app.selected);
    if (!map || !m) return;
    // 고른 핀이 아래 카드에 가리면 지도를 조금 올려요.
    const at = spot(m), box = canvas.getBoundingClientRect(), card = pick.getBoundingClientRect(), x = at.x + box.left, y = at.y + box.top;
    // 3D는 일부만 보여서, 목록에서 고른 호텔이 화면 밖이면 그곳으로 가요.
    if (in3d() && (at.x < 20 || at.y < 50 || at.x > box.width - 20 || at.y > box.height - 20)) { map.easeTo({center: m.at, offset: [0, -40], duration: 600}); return; }
    if (y > card.top - 14 && x > card.left - 30 && x < card.right + 30) map.panBy([0, y - card.top + 40], {duration: 250});
  });
  document.addEventListener('nmnr:filterschange', () => {
    again.hidden = true;
    if (app.selected && !app.list().some(h => h.id === app.selected)) app.select('', 'filter'); else showPick();
    draw();
    if (map && !keepView && !(app.state.near && app.state.near.box)) fit(400);
  });
  again.addEventListener('click', () => {
    let b = map.getBounds();
    if (in3d()) {
      // 기울인 지도의 범위는 먼 곳까지 넓게 잡혀서, 실제로 화면에 보이는 호텔만 담아요.
      const seen = [...marks.values()].filter(m => { const {x, y} = map.project(m.at); return x > 0 && y > 0 && x < canvas.clientWidth && y < canvas.clientHeight; });
      if (seen.length) { b = new maplibregl.LngLatBounds(); seen.forEach(m => b.extend(m.at)); }
    }
    keepView = true;
    app.setNear({box: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]});
    keepView = false;
  });
  // 넓은 화면에서 목록에 마우스를 올리면 지도에서 어디인지 보여 줘요(없어도 되는 도움이에요).
  const point = (event, on) => { const row = event.target.closest('.hotel'), m = row && marks.get(row.dataset.hotelId); if (m) { m.top.classList.toggle('hint', on); m.el.style.zIndex = on ? 6 : m.top.classList.contains('dot') ? 2 : 3; } };
  document.querySelector('#results').addEventListener('mouseover', event => point(event, true));
  document.querySelector('#results').addEventListener('mouseout', event => point(event, false));

  /* 폰: 전체 화면으로 열고 닫기. 뒤로 가기를 누르면 목록으로 돌아와요. */
  const isOpen = () => panel.classList.contains('open');
  function show(on) {
    panel.classList.toggle('open', on);
    document.documentElement.classList.toggle('map-on', on);
    if (on) { panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); $('.map-back').focus(); if (map) { map.resize(); fit(0); } else load(); }
    else { panel.removeAttribute('role'); panel.removeAttribute('aria-modal'); if (app.selected) app.select('', 'map'); openButton.focus({preventScroll: true}); }
  }
  if (history.state && history.state.nmnrMap) history.replaceState(null, '');
  openButton.addEventListener('click', () => { history.pushState({nmnrMap: 1}, ''); show(true); });
  const back = () => { if (history.state && history.state.nmnrMap) history.back(); else show(false); };
  $('.map-back').addEventListener('click', back);
  window.addEventListener('popstate', () => { if (isOpen()) show(false); });
  document.addEventListener('keydown', event => { if (event.key !== 'Escape') return; if (app.selected) app.select('', 'map'); else if (isOpen()) back(); });

  legend();
  const seen = new IntersectionObserver(entries => { if (wideScreen.matches && entries.some(e => e.isIntersecting)) { seen.disconnect(); load(); } });
  seen.observe(panel);
  wideScreen.addEventListener('change', () => { if (wideScreen.matches) { if (isOpen()) back(); load(); } });
  // 목록을 지나 아래 글을 읽을 때는 '지도 보기' 단추를 감춰요.
  new IntersectionObserver(entries => { openButton.classList.toggle('away', !entries[entries.length - 1].isIntersecting); }).observe(document.querySelector('.split'));
  // 목록을 내리는 동안에는 가격 버튼을 가리지 않게 감추고, 조금이라도 올리면 다시 보여요.
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (isOpen() || Math.abs(y - lastY) < 6) return;
    openButton.classList.toggle('down', y > lastY && y > 80);
    lastY = y;
  }, {passive: true});
})();
