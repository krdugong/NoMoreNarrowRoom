'use strict';
// 홈의 "일본 지도로 보기" 블록을 만든다. build-seo.cjs의 CITIES(geo 좌표)와 호텔 data에서 자동으로 채운다.
// - 외부 라이브러리·타일 없이 인라인 SVG 하나만 쓴다(약 5KB). 새 도시는 CITIES에 geo 한 줄만 넣으면 된다.
// - 일본 윤곽은 위도·경도를 같은 투영식으로 옮긴 "간략 윤곽"이라 해안선이 정확하지는 않지만,
//   점(도시)은 같은 투영식으로 찍기 때문에 위치는 서로 맞는다.
const W = 340;                       // viewBox 너비(폰 375px에서 거의 1:1이 되도록)
const LNG0 = 127.4, LNG1 = 146.2;    // 지도 범위(오키나와 본섬~홋카이도 동쪽 끝)
const LAT0 = 25.9, LAT1 = 45.7;
const KX = Math.cos(36 * Math.PI / 180);
const S = W / ((LNG1 - LNG0) * KX);  // 위도 1도당 px
const H = Math.round((LAT1 - LAT0) * S);
const px = (lng, lat) => [(lng - LNG0) * KX * S, (LAT1 - lat) * S];
const f1 = n => (Math.round(n * 10) / 10).toString();

// [경도, 위도] 간략 윤곽. 큰 섬 + 오키나와 본섬.
const OUTLINE = {
  hokkaido: [[141.94, 45.52], [142.6, 44.75], [143.4, 44.3], [144.3, 44.0], [145.0, 44.1], [145.33, 44.35], [145.2, 44.0], [145.0, 43.6], [145.55, 43.3], [145.82, 43.38], [145.1, 43.1], [144.4, 42.97], [143.9, 42.9], [143.4, 42.6], [143.25, 41.93], [142.5, 42.2], [141.6, 42.65], [140.95, 42.3], [140.4, 42.55], [140.6, 42.1], [140.95, 41.8], [140.73, 41.77], [140.2, 41.4], [140.1, 41.5], [140.12, 41.87], [139.85, 42.45], [140.23, 42.8], [140.35, 43.37], [141.0, 43.2], [141.3, 43.25], [141.5, 43.85], [141.63, 43.95], [141.7, 44.35], [141.68, 45.4]],
  honshu: [[141.45, 41.43], [141.55, 40.5], [142.0, 39.6], [141.9, 39.25], [141.55, 38.4], [141.0, 38.25], [141.05, 37.8], [141.0, 37.0], [140.6, 36.4], [140.85, 35.7], [140.3, 35.15], [139.88, 34.9], [139.83, 34.97], [139.8, 35.3], [140.05, 35.6], [139.8, 35.65], [139.65, 35.4], [139.62, 35.14], [139.15, 35.25], [139.08, 35.1], [138.85, 34.6], [138.75, 34.95], [138.7, 35.1], [138.22, 34.6], [137.7, 34.65], [137.0, 34.58], [137.3, 34.8], [136.95, 34.75], [136.85, 35.05], [136.5, 34.7], [136.9, 34.27], [136.2, 34.07], [135.77, 33.43], [135.1, 34.2], [135.4, 34.65], [135.2, 34.68], [134.65, 34.78], [133.95, 34.55], [132.45, 34.35], [132.2, 34.1], [131.8, 34.0], [131.25, 33.95], [130.93, 33.95], [131.4, 34.4], [132.08, 34.9], [133.0, 35.55], [133.33, 35.57], [134.2, 35.55], [134.8, 35.65], [135.2, 35.78], [135.75, 35.5], [136.05, 35.65], [135.95, 36.0], [136.15, 36.25], [136.6, 36.6], [136.75, 37.1], [137.35, 37.5], [137.0, 37.15], [137.2, 36.8], [137.45, 36.8], [138.25, 37.18], [139.05, 37.9], [139.5, 38.2], [139.83, 38.9], [139.7, 39.95], [140.0, 40.2], [140.35, 41.25], [140.75, 40.82], [141.2, 40.95], [141.2, 41.25], [140.9, 41.52]],
  shikoku: [[134.6, 34.2], [134.05, 34.35], [133.65, 34.12], [133.0, 34.1], [132.7, 33.85], [132.35, 33.4], [132.0, 33.35], [132.55, 33.2], [133.02, 32.72], [133.55, 33.5], [134.18, 33.25], [134.5, 33.8]],
  kyushu: [[130.95, 33.95], [131.7, 33.65], [131.5, 33.3], [132.0, 33.25], [131.65, 32.4], [131.45, 31.9], [131.35, 31.37], [130.66, 31.0], [130.8, 31.45], [130.55, 31.6], [130.2, 31.2], [130.2, 31.8], [130.4, 32.2], [130.65, 32.6], [130.3, 32.8], [129.75, 32.65], [129.7, 33.15], [129.55, 33.4], [129.95, 33.5], [130.4, 33.65], [130.8, 33.9]],
  okinawa: [[128.26, 26.87], [128.15, 26.6], [128.05, 26.45], [127.95, 26.3], [127.83, 26.15], [127.7, 26.08], [127.67, 26.2], [127.72, 26.4], [127.85, 26.5], [127.97, 26.68], [128.17, 26.85]],
};
const landPath = Object.values(OUTLINE).map(poly => 'M' + poly.map(([lng, lat]) => px(lng, lat).map(f1).join(' ')).join('L') + 'Z').join('');

// 글자 폭 추정(폰트 13px 기준). 라벨이 서로 겹치는지 빌드에서 검사하는 데만 쓴다.
const FONT = 14;
const textW = s => [...s].reduce((w, ch) => w + (/[가-힣ㄱ-ㅎ]/.test(ch) ? FONT : /\d/.test(ch) ? 7.6 : ch === ' ' ? 3.6 : ch === '·' ? 5 : 8), 0);

// label: 'r' | 'l' | 't' | 'b' (점 기준 방향) 또는 [anchor, dx, dy]. 라벨이 겹치면 CITIES의 geo.label만 바꾸면 된다.
function place(x, y, label) {
  const [anchor, dx, dy] = Array.isArray(label) ? label
    : {r: ['start', 11, 4.5], l: ['end', -11, 4.5], t: ['middle', 0, -12], b: ['middle', 0, 21]}[label || 'r'];
  return [anchor, x + dx, y + dy];
}

function render(items) {
  // items: [{name, href, count, geo: {lat, lng, label}}]
  const pins = items.map(it => {
    const [x, y] = px(it.geo.lng, it.geo.lat);
    const [anchor, tx, ty] = place(x, y, it.geo.label);
    const tail = ` · 호텔 ${it.count}곳`, w = textW(it.name) * 1.05 + textW(tail);
    const x0 = anchor === 'start' ? tx : anchor === 'end' ? tx - w : tx - w / 2;
    return {...it, x, y, tx, ty, anchor, tail, box: [x0 - 3, ty - 14, x0 + w + 3, ty + 5]};
  });
  // 겹침·범위 검사: 빌드는 계속하되 콘솔에 경고를 남긴다.
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  pins.forEach((p, i) => {
    if (p.box[0] < 0 || p.box[2] > W || p.box[1] < 0 || p.box[3] > H) console.warn(`[japan-map] ${p.name} 라벨이 지도 밖으로 나가요. geo.label을 바꿔 주세요.`);
    pins.slice(i + 1).forEach(q => {
      if (hit(p.box, q.box)) console.warn(`[japan-map] ${p.name}·${q.name} 라벨이 겹쳐요. geo.label을 바꿔 주세요.`);
      if (Math.hypot(p.x - q.x, p.y - q.y) < 24) console.warn(`[japan-map] ${p.name}·${q.name} 점이 너무 가까워요(누르기 어려워요). geo.label을 확인해 주세요.`);
    });
    pins.forEach(q => { if (q !== p && hit(p.box, [q.x - 7, q.y - 7, q.x + 7, q.y + 7])) console.warn(`[japan-map] ${p.name} 라벨이 ${q.name} 점을 가려요.`); });
  });
  const esc = v => String(v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const svg = `<svg class="jm-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="일본 지도: 도시를 누르면 호텔 비교로 이동해요"><path class="jm-land" d="${landPath}"/>${pins.map(p => `<a class="jm-pin" href="${esc(p.href)}" aria-label="${esc(p.name)} 호텔 ${p.count}곳 보기"><rect class="jm-hit" x="${f1(p.box[0])}" y="${f1(p.box[1])}" width="${f1(p.box[2] - p.box[0])}" height="${f1(p.box[3] - p.box[1])}" rx="4"/><circle class="jm-hit" cx="${f1(p.x)}" cy="${f1(p.y)}" r="12"/><circle class="jm-dot" cx="${f1(p.x)}" cy="${f1(p.y)}" r="6"/><text class="jm-label" x="${f1(p.tx)}" y="${f1(p.ty)}" text-anchor="${p.anchor}"><tspan class="jm-name">${esc(p.name)}</tspan><tspan class="jm-count">${esc(p.tail)}</tspan></text></a>`).join('')}</svg>`;
  return `<style>${CSS}</style><details class="jm"><summary><span class="jm-open">일본 지도로 보기</span><span class="jm-close">지도 접기</span></summary><div class="jm-body">${svg}<p class="jm-note">점이나 이름을 누르면 그 도시의 호텔 비교로 가요. 해안선은 위치를 알아보기 쉽게 단순화한 그림이에요.</p></div></details>`;
}

const CSS = '.jm{margin:18px 0 0}.jm>summary{list-style:none;display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:12px 16px;border:1px solid var(--ink);border-radius:3px;background:#fff;font-size:14px;font-weight:600}.jm>summary::-webkit-details-marker{display:none}.jm>summary::after{content:"▾";font-size:12px}.jm[open]>summary::after{content:"▴"}.jm>summary:hover{background:var(--soft)}.jm-close,.jm[open] .jm-open{display:none}.jm[open] .jm-close{display:inline}.jm-body{margin-top:12px;border:1px solid var(--line);border-radius:4px;background:#fff;padding:6px 4px}.jm-svg{display:block;width:100%;max-width:440px;height:auto;margin:0 auto;overflow:visible}.jm-land{fill:#e8edf0;stroke:#b7c0c6;stroke-width:1;stroke-linejoin:round}.jm-pin{cursor:pointer;-webkit-tap-highlight-color:transparent}.jm-hit{fill:transparent}.jm-dot{fill:var(--accent);stroke:#fff;stroke-width:2}.jm-label{font-size:14px;fill:var(--ink);paint-order:stroke;stroke:#fff;stroke-width:3.5px;stroke-linejoin:round}.jm-name{font-weight:700}.jm-count{fill:#4a4d52}.jm-pin:hover .jm-dot,.jm-pin:focus-visible .jm-dot{fill:var(--ink)}.jm-pin:hover .jm-name,.jm-pin:focus-visible .jm-name{text-decoration:underline}.jm-pin:focus-visible{outline:none}.jm-pin:focus-visible .jm-hit{stroke:var(--accent);stroke-width:2}.jm-note{margin:6px 4px 2px;font-size:12px;line-height:1.6;color:var(--muted)}';

module.exports = {render, project: px, size: {W, H}};
