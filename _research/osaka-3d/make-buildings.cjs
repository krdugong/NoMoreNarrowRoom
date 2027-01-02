'use strict';
/* 오사카 3D 시험용: OpenFreeMap 건물 타일에서 우리 호텔이 서 있는 건물 모양과 높이를 뽑아 buildings.js로 저장해요.
   쓰는 법: @mapbox/vector-tile@1.3.1 과 pbf@3.2.1 을 설치한 폴더를 NODE_PATH로 주고 실행해요.
   건물 자료: © OpenStreetMap contributors (ODbL), OpenMapTiles, OpenFreeMap */
const fs = require('fs'), path = require('path');
const {VectorTile} = require('@mapbox/vector-tile'), Pbf = require('pbf');
global.window = {};
require('../../data/osaka-hotels.js');
const Z = 14, N = 2 ** Z, EMPTY = 5; // 층수·높이가 비어 있으면 타일에는 5m로 들어 있어요.
const tx = lng => (lng + 180) / 360 * N, ty = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N;
const lng = x => x / N * 360 - 180, lat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / N))) * 180 / Math.PI;
const turn = r => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p.x * q.y - q.x * p.y; }, 0);
const holds = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i].y > p.y) !== (r[j].y > p.y) && p.x < (r[j].x - r[i].x) * (p.y - r[i].y) / (r[j].y - r[i].y) + r[i].x) c = !c; return c; };
(async () => {
  const meta = await (await fetch('https://tiles.openfreemap.org/planet')).json(), cache = new Map();
  const tile = async (x, y) => {
    const key = `${x}/${y}`;
    if (!cache.has(key)) {
      const layer = new VectorTile(new Pbf(Buffer.from(await (await fetch(meta.tiles[0].replace('{z}', Z).replace('{x}', x).replace('{y}', y))).arrayBuffer()))).layers.building, all = [];
      // 한 도형에 같은 높이의 건물이 여러 채 묶여 있어서 바깥선마다 한 채로 나눠요.
      for (let i = 0; i < layer.length; i++) {
        const f = layer.feature(i); let now = null;
        if (f.properties.hide_3d) continue;
        for (const ring of f.loadGeometry()) { if (turn(ring) > 0) all.push(now = {rings: [ring], h: f.properties.render_height || 0, base: f.properties.render_min_height || 0}); else if (now) now.rings.push(ring); }
      }
      cache.set(key, {all, extent: layer.extent});
    }
    return cache.get(key);
  };
  const features = [], areas = {}, flat = [], none = [];
  for (const h of window.NMNR_HOTELS) {
    const fx = tx(h.location.lng), fy = ty(h.location.lat), x = Math.floor(fx), y = Math.floor(fy), {all, extent} = await tile(x, y);
    const at = {x: (fx - x) * extent, y: (fy - y) * extent}, meter = 40075016 * Math.cos(h.location.lat * Math.PI / 180) / N / extent;
    const a = areas[h.area] ||= {hotels: 0, found: 0, flat: 0, seen: new Set(), empty: new Set()};
    a.hotels++;
    for (const b of all) if (Math.hypot(b.rings[0][0].x - at.x, b.rings[0][0].y - at.y) * meter < 300) { a.seen.add(b); if (b.h === EMPTY) a.empty.add(b); }
    const mine = all.filter(b => holds(at, b.rings[0]) && !b.rings.slice(1).some(r => holds(at, r)));
    if (!mine.length) { none.push(h.name); continue; }
    a.found++;
    if (Math.max(...mine.map(b => b.h)) <= EMPTY) { a.flat++; flat.push(h.name); }
    for (const b of mine) features.push({type: 'Feature', properties: {id: h.id, h: b.h, base: b.base}, geometry: {type: 'Polygon', coordinates: b.rings.map(r => r.map(p => [+lng(x + p.x / extent).toFixed(6), +lat(y + p.y / extent).toFixed(6)]))}});
  }
  for (const [k, a] of Object.entries(areas)) console.log(`${k}: 주변 건물 ${a.seen.size}채 중 높이 빈 곳 ${a.empty.size}채(${Math.round(a.empty.size / a.seen.size * 100)}%), 호텔 ${a.hotels}곳 중 건물 찾음 ${a.found}, 그중 높이 빈 곳 ${a.flat}`);
  console.log(`높이 빈 호텔 ${flat.length}: ${flat.join(', ')}\n건물 못 찾은 호텔 ${none.length}: ${none.join(', ')}`);
  fs.writeFileSync(path.join(__dirname, 'buildings.js'), `// make-buildings.cjs가 만든 파일이에요. 건물 모양·높이: © OpenStreetMap contributors (ODbL), OpenFreeMap\nwindow.OSAKA_3D_BUILDINGS = ${JSON.stringify({type: 'FeatureCollection', features})};\n`);
  // 정식 오사카 지도의 '3D로 보기'가 쓰는 파일이에요.
  fs.writeFileSync(path.join(__dirname, '../../data/osaka-buildings.js'), `// _research/osaka-3d/make-buildings.cjs가 만든 파일이에요. 건물 모양·높이: © OpenStreetMap contributors (ODbL), OpenFreeMap\nwindow.NMNR_BUILDINGS = ${JSON.stringify({type: 'FeatureCollection', features})};\n`);
})();
