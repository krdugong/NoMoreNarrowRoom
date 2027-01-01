#!/usr/bin/env node
'use strict';
// 도시 html을 "어디 근처·몇 명 → 목록 + 지도" 화면으로 바꿔요. 이미 바뀐 도시는 건드리지 않아요.
// 사용: node scripts/apply-city-map.cjs osaka [fukuoka ...]   (그다음 node scripts/build-seo.cjs)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const V = fs.readFileSync(path.join(__dirname, 'build-seo.cjs'), 'utf8').match(/const ASSET_V = '([^']+)'/)[1];
const NAMES = {fukuoka: '후쿠오카', tokyo: '도쿄', kyoto: '교토', sapporo: '삿포로', osaka: '오사카', nagoya: '나고야', okinawa: '오키나와', kumamoto: '구마모토', beppu: '벳푸', matsuyama: '마쓰야마', kagoshima: '가고시마', nagasaki: '나가사키', takamatsu: '다카마쓰', shizuoka: '시즈오카'};
for (const city of process.argv.slice(2)) {
  const file = path.join(ROOT, `${city}.html`), name = NAMES[city];
  if (!name) throw new Error(`모르는 도시: ${city}`);
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('id="mapPanel"')) { console.log(`${city}: 이미 바뀌어 있어요`); continue; }
  const swap = (from, to) => {
    const found = html.match(new RegExp(from.source, from.flags.replace('g', '') + 'g')) || [];
    if (found.length !== 1) throw new Error(`${city}: ${from} ${found.length}개`);
    html = html.replace(from, to);
  };
  swap(/<body(?: class="([^"]*)")?>/, (_, c) => `<body class="${c ? `${c} ` : ''}with-map" data-city="${city}">`);
  swap(/\n[^\n]*data-chip="area"[^\n]*/, '');
  swap(/\n[^\n]*data-chip="pax"[^\n]*/, '');
  swap(/\n[^\n]*<fieldset id="filter-area"[^\n]*/, '');
  swap(/\n[^\n]*<fieldset id="filter-pax"[^\n]*/, '');
  swap(/(<select id="sort">.*?<option value="small">[^<]*<\/option>)/, '$1<option value="near" hidden disabled>역에서 가까운 순</option>');
  swap(/    <div class="chipbar">([\s\S]*?)\n    <\/div>\n    <div class="explore">[\s\S]*?\n    <\/div>\n(    <div class="toolbar">)/, (_, chips, toolbar) => `    <div class="bars">
    <div class="nearbar" role="group" aria-label="어디 근처, 몇 명">
      <label class="near-place"><span class="sr-only">어디 근처</span><select id="place" data-all="${name} 전체"><option value="">${name} 전체</option></select></label>
      <div class="near-pax" role="group" aria-label="몇 명"><button type="button" data-pax="2">2명</button><button type="button" data-pax="3">3명</button><button type="button" data-pax="4">4명</button></div>
    </div>
    <div class="chipbar">${chips}
    </div>
    </div>
    <div class="split">
    <div class="list-side">
${toolbar}`);
  swap(/(<!-- hotel-list:end --><\/div>\n    <\/section>\n)/, `$1    </div>
    <section id="mapPanel" class="map-panel" aria-labelledby="mapTitle">
      <h2 id="mapTitle" class="sr-only">${name} 숙박 지역 지도</h2>
      <div class="map-top"><button type="button" class="map-back">‹ 목록</button><p class="map-where"></p></div>
      <p class="map-key"></p>
      <div class="map-body"><div id="cityMap"></div><button type="button" class="map-again" hidden>이 근처에서 다시 찾기</button><div class="map-message" role="status" hidden></div><div class="map-pick" hidden></div></div>
    </section>
    </div>
    <button type="button" id="mapOpen" class="map-open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7z M9 4v13 M15 7v13"/></svg>지도 보기</button>
`);
  swap(/(\n[^\n]*)(<link[^>]*assets\/seo\.css[^>]*>)/, `$1$2\n  <link rel="stylesheet" href="assets/city-map.css?v=${V}">`);
  swap(/(<script[^>]*src="[^"]*assets\/)site\.js(?:\?v=[^"]*)?("[^>]*><\/script>)/, (_, a, b) => `<script src="data/stations.js?v=${V}" defer></script>${a}site.js?v=${V}${b}`);
  swap(/hotel-map\.js(?:\?v=[^"]*)?/, `city-map.js?v=${V}`);
  html = html.replace(/(assets\/(?:site|seo)\.css\?v=)[^"]*/g, `$1${V}`);
  fs.writeFileSync(file, html);
  console.log(`${city}: 바꿨어요`);
}
