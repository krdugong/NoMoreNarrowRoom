'use strict';
/* 도시 지도의 3D 보기. '3D로 보기'를 눌렀을 때만 city-map.js가 이 파일과 건물 자료(data/<도시>-buildings.js)를 불러와요.
   건물 높이는 지도 타일의 render_height를 그대로 써요. */
window.NMNR_MAP_3D = (map, app, wideScreen) => {
  const TILT = 55, TURN = -20, shapes = window.NMNR_BUILDINGS, canvas = map.getCanvas();
  const roof = {}, labels = map.getStyle().layers.filter(l => l.type === 'symbol' && l.id.startsWith('label'));
  for (const f of shapes.features) roof[f.properties.id] = Math.max(roof[f.properties.id] || 0, f.properties.h);
  let matrix = null, on = false, before = null;

  // 앞서 만들다 멈춘 것이 있으면 지우고 다시 만들어요.
  for (const id of ['city-3d', 'hotel-3d', 'eye']) if (map.getLayer(id)) map.removeLayer(id);
  if (map.getSource('hotels')) map.removeSource('hotels');
  // 호텔 건물을 배경 건물보다 아주 조금 크게 그려 두 색이 겹쳐 깜빡이지 않게 해요.
  const swell = f => {
    const ring = f.geometry.coordinates[0], mid = i => { const v = ring.map(p => p[i]); return (Math.min(...v) + Math.max(...v)) / 2; }, x = mid(0), y = mid(1);
    return {...f, geometry: {...f.geometry, coordinates: f.geometry.coordinates.map(r => r.map(p => [x + (p[0] - x) * 1.03, y + (p[1] - y) * 1.03]))}};
  };
  map.setLight({anchor: 'viewport', color: '#ffffff', intensity: .22});
  map.addSource('hotels', {type: 'geojson', data: {...shapes, features: shapes.features.map(swell)}});
  map.addLayer({id: 'city-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13, filter: ['!', ['has', 'hide_3d']], layout: {visibility: 'none'}, paint: {'fill-extrusion-color': '#e6e6e2', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 5], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0]}});
  map.addLayer({id: 'hotel-3d', type: 'fill-extrusion', source: 'hotels', layout: {visibility: 'none'}, paint: {'fill-extrusion-color': '#8db4c2', 'fill-extrusion-height': ['+', ['get', 'h'], 1], 'fill-extrusion-base': ['get', 'base']}});
  // 아무것도 그리지 않고, 지붕 높이를 화면 위치로 바꿀 때 쓰는 행렬만 받아요.
  map.addLayer({id: 'eye', type: 'custom', renderingMode: '3d', onAdd() {}, render(gl, args) { matrix = args.defaultProjectionData.mainMatrix; }});

  // 핀을 땅에서 지붕까지 얼마나 올려야 하는지(px) 돌려줘요.
  function lift(item) {
    const high = roof[item.id];
    if (!on || !matrix || !high) return [0, 0];
    const c = maplibregl.MercatorCoordinate.fromLngLat(item.at, high), m = matrix;
    const at = z => { const w = m[3] * c.x + m[7] * c.y + m[11] * z + m[15]; return [(m[0] * c.x + m[4] * c.y + m[8] * z + m[12]) / w, (m[1] * c.x + m[5] * c.y + m[9] * z + m[13]) / w]; };
    const a = at(0), b = at(c.z);
    return [(b[0] - a[0]) * canvas.clientWidth / 2, (a[1] - b[1]) * canvas.clientHeight / 2];
  }
  // 3D는 건물이 서 보이는 거리에서, 호텔이 가장 많이 모인 곳을 봐요.
  function camera(hotels) {
    const spots = hotels.map(h => [h.location.lng, h.location.lat]);
    const close = spots.map(a => spots.filter(b => Math.hypot((a[0] - b[0]) * .82, a[1] - b[1]) < .0055)).sort((a, b) => b.length - a.length)[0];
    const near = wideScreen.matches ? 15 : 14.7;
    return {...(close ? {center: [0, 1].map(i => close.reduce((sum, c) => sum + c[i], 0) / close.length)} : {}), zoom: near, pitch: TILT, bearing: TURN};
  }
  function go(to, duration) {
    const far = to.center && map.getCenter().distanceTo(maplibregl.LngLat.convert(to.center)) > 9000;
    if (far || !duration) map.jumpTo(to); else map.easeTo({...to, duration});
  }
  // 3D에서 지도를 직접 움직이면, 2D로 돌아갈 때 그 자리에 머물러요.
  map.on('movestart', event => { if (event.originalEvent) before = null; });
  return {
    get on() { return on; },
    lift,
    has: id => Boolean(roof[id]),
    hit: point => (map.queryRenderedFeatures(point, {layers: ['hotel-3d']})[0] || {properties: {id: ''}}).properties.id,
    frame: (hotels, duration) => { before = null; go(camera(hotels), duration); },
    paint(wide, rest) {
      const out = '#d3dbde', pick = (ids, color, other) => ids.length ? ['match', ['get', 'id'], ids, color, other] : other;
      map.setPaintProperty('hotel-3d', 'fill-extrusion-color', pick(app.selected ? [app.selected] : [], '#202124', pick(wide, '#1f5f75', pick(rest, '#8db4c2', out))));
    },
    turn: () => map.easeTo({bearing: map.getBearing() + 60, duration: 900}),
    set(next, hotels) {
      on = next;
      for (const id of ['city-3d', 'hotel-3d']) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
      // 가까이 보면 도시·동네 이름이 건물에 반쯤 가려져서 3D에서는 멀리 볼 때만 보여 줘요.
      for (const l of labels) map.setLayerZoomRange(l.id, Math.min(l.minzoom ?? 0, 13), on ? Math.min(l.maxzoom ?? 24, 13) : l.maxzoom ?? 24);
      for (const k of ['dragRotate', 'touchPitch']) map[k][on ? 'enable' : 'disable']();
      map.touchZoomRotate[on ? 'enableRotation' : 'disableRotation']();
      map.keyboard[on ? 'enableRotation' : 'disableRotation']();
      if (!on) {
        // 3D에서 움직이지도 고르지도 않았으면 처음 보던 2D 화면 그대로 돌아가요.
        const back = before && before.selected === app.selected ? {center: before.center, zoom: before.zoom} : {};
        map.easeTo({...back, pitch: 0, bearing: 0, duration: 600});
        return;
      }
      const was = {center: map.getCenter(), zoom: map.getZoom(), selected: app.selected}, mine = hotels.find(h => h.id === app.selected);
      // 건물이 안 보일 만큼 멀리 보고 있었으면, 보던 화면 안에서 호텔이 모인 곳으로 다가가요.
      const view = map.getBounds(), seen = hotels.filter(h => view.contains([h.location.lng, h.location.lat])), to = camera(seen), close = was.zoom >= 14;
      if (mine) to.center = [mine.location.lng, mine.location.lat]; else if (close || !seen.length) to.center = was.center;
      go({...to, zoom: close ? was.zoom : to.zoom}, 900);
      before = was;
    }
  };
};
