'use strict';
(() => {
  const maps = [...document.querySelectorAll('.hotel-near-map[data-map]')];
  const leafletCss = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  const leafletJs = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  let leafletPromise;

  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletPromise) return leafletPromise;
    leafletPromise = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = leafletCss;
      css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; css.crossOrigin = '';
      document.head.appendChild(css);
      const script = document.createElement('script');
      script.src = leafletJs; script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; script.crossOrigin = '';
      script.onload = () => window.L ? resolve(window.L) : reject(new Error('Leaflet unavailable'));
      script.onerror = reject;
      document.head.appendChild(script);
    });
    return leafletPromise;
  }
  function showMap(el, L) {
    let data;
    try { data = JSON.parse(el.dataset.map).filter(x => Number.isFinite(x.lat) && Number.isFinite(x.lng)); } catch { el.hidden = true; return; }
    if (!data.length) { el.hidden = true; return; }
    const map = L.map(el, {dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, zoomControl: false, attributionControl: true});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', className: 'hotel-near-tiles'}).addTo(map);
    const bounds = L.latLngBounds(data.map(x => [x.lat, x.lng]));
    map.fitBounds(bounds, {padding: [24, 24], maxZoom: 15, animate: false});
    // 번호는 아래 목록 순서. 너무 붙은 핀은 화면에서 조금씩 벌린다.
    const pins = data.map(item => ({item, w: item.n ? 26 : 62, p: map.latLngToLayerPoint([item.lat, item.lng])}));
    for (let round = 0; round < 40; round++) {
      let moved = false;
      pins.forEach((a, i) => pins.slice(i + 1).forEach(b => {
        const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y;
        const ox = (a.w + b.w) / 2 + 2 - Math.abs(dx), oy = 28 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) return;
        moved = true;
        if (oy <= ox) { const d = (oy / 2 + .5) * (dy < 0 ? -1 : 1); a.p.y -= d; b.p.y += d; }
        else { const d = (ox / 2 + .5) * (dx < 0 ? -1 : 1); a.p.x -= d; b.p.x += d; }
      }));
      if (!moved) break;
    }
    pins.forEach(({item, w, p}) => {
      const icon = L.divIcon({className: `hotel-near-pin-wrap${item.n ? '' : ' current'}`, html: `<span class="hotel-near-pin" title="${escapeHTML(item.name)}">${item.n || '이 호텔'}</span>`, iconSize: [w, 26], iconAnchor: [w / 2, 13]});
      const marker = L.marker(map.layerPointToLatLng(p), {keyboard: false, interactive: Boolean(item.n), icon}).addTo(map);
      if (item.n) marker.on('click', () => { window.location.href = `/hotel/${encodeURIComponent(item.slug)}/`; });
    });
    requestAnimationFrame(() => map.invalidateSize(false));
  }
  function fail(el) { el.hidden = true; }
  const observe = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target; observe.unobserve(el);
      loadLeaflet().then(L => showMap(el, L)).catch(() => fail(el));
    });
  }, {rootMargin: '240px 0px'}) : null;
  maps.forEach(el => observe ? observe.observe(el) : loadLeaflet().then(L => showMap(el, L)).catch(() => fail(el)));

  const bar = document.querySelector('.hotel-bar');
  const tabbar = document.querySelector('.tabbar');
  const prices = [...document.querySelectorAll('.hotel-cta .booking-link')];
  if (!bar || !bar.querySelector('.booking-link') || !prices.length || window.matchMedia('(min-width: 761px)').matches) return;
  const setVisible = visible => {
    bar.hidden = !visible;
    if (tabbar) tabbar.hidden = visible;
  };
  setVisible(false);
  if (typeof IntersectionObserver !== 'function') return;
  const priceObserver = new IntersectionObserver(entries => {
    const shown = entries.some(entry => entry.isIntersecting) || prices.some(price => price.getBoundingClientRect().top < innerHeight && price.getBoundingClientRect().bottom > 0);
    setVisible(!shown);
  }, {threshold: 0.01});
  prices.forEach(price => priceObserver.observe(price));
})();
