// Builds the search-facing pages for NoMoreNarrowRoom from the hotel data files.
// Run from the repository root: node scripts/build-seo.cjs
// Share images need `sharp`: NODE_PATH=/path/to/node_modules node ... (skipped with a warning if missing).
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

const root = path.resolve(__dirname, '..');            // site source folder
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'seo-config.json'), 'utf8'));
const repo = cfg.basePath ? path.resolve(root, '..') : root;  // folder served at siteUrl/
const BASE = cfg.basePath;                             // '' when the site is served at the domain root
const ORIGIN = cfg.siteUrl;                            // e.g. https://nomorenarrowroom.com
const abs = p => ORIGIN + p;
const ASSET_V = '20270102osaka3d';

// geo: 홈 일본 지도에 찍을 점. 새 도시는 이 줄(geo)만 넣으면 지도에 나와요. label은 점 기준 'r'|'l'|'t'|'b' 또는 [anchor, dx, dy].
const CITIES = [
  {slug: 'fukuoka', name: '후쿠오카', en: 'FUKUOKA', file: 'fukuoka.html', geo: {lat: 33.59, lng: 130.40, label: 'r'}, data: 'data/hotels.js',
    areas: {'하카타': 'hakata', '텐진': 'tenjin', '나카스': 'nakasu'}},
  {slug: 'tokyo', name: '도쿄', en: 'TOKYO', file: 'tokyo.html', geo: {lat: 35.68, lng: 139.69, label: 't'}, data: 'data/tokyo-hotels.js',
    areas: {'칸다': 'kanda', '고탄다': 'gotanda', '긴시초': 'kinshicho', '긴자': 'ginza', '니혼바시': 'nihonbashi', '닛포리': 'nippori', '도요스': 'toyosu', '도쿄역': 'tokyo-station', '롯폰기': 'roppongi', '료고쿠': 'ryogoku', '센다가야': 'sendagaya', '시나가와': 'shinagawa', '시바·다이몬': 'shiba-daimon', '시바공원': 'shibakoen', '시부야': 'shibuya', '시오도메': 'shiodome', '시오미': 'shiomi', '신바시': 'shimbashi', '신주쿠': 'shinjuku', '아사쿠사': 'asakusa', '아카사카': 'akasaka', '아키하바라': 'akihabara', '오시아게': 'oshiage', '오이마치': 'oimachi', '우에노': 'ueno', '이케부쿠로': 'ikebukuro', '츠키지': 'tsukiji', '핫초보리': 'hatchobori', '히비야': 'hibiya', '요코하마': 'yokohama'}},
  {slug: 'sapporo', name: '삿포로', en: 'SAPPORO', file: 'sapporo.html', geo: {lat: 43.06, lng: 141.35, label: 'l'}, data: 'data/sapporo-hotels.js',
    areas: {'삿포로역': 'sapporo-station', '오도리': 'odori', '다누키코지': 'tanukikoji', '스스키노': 'susukino', '나카지마코엔': 'nakajima-koen', '오타루': 'otaru'}},
  {slug: 'osaka', name: '오사카', en: 'OSAKA', file: 'osaka.html', geo: {lat: 34.69, lng: 135.50, label: 'l'}, data: 'data/osaka-hotels.js',
    areas: {'난바': 'namba', '신사이바시': 'shinsaibashi', '우메다': 'umeda', '혼마치': 'honmachi', '요도야바시': 'yodoyabashi', '닛폰바시': 'nipponbashi', '신세카이': 'shinsekai', '유니버설시티': 'universal-city', '텐노지': 'tennoji', '교바시': 'kyobashi', '고베(산노미야)': 'kobe'}},
  {slug: 'nagoya', name: '나고야', en: 'NAGOYA', file: 'nagoya.html', geo: {lat: 35.17, lng: 136.91, label: ['start', 6, 19]}, data: 'data/nagoya-hotels.js',
    areas: {'나고야역': 'nagoya-station', '사카에': 'sakae', '후시미': 'fushimi', '마루노우치': 'marunouchi', '가나야마': 'kanayama'}},
  {slug: 'kyoto', name: '교토', en: 'KYOTO', file: 'kyoto.html', geo: {lat: 35.01, lng: 135.77, label: ['end', -4, -14]}, data: 'data/kyoto-hotels.js',
    areas: {'교토역': 'kyoto-station', '시조·가와라마치': 'shijo-kawaramachi', '가라스마': 'karasuma', '고조': 'gojo', '산조·기온': 'sanjo-gion'}},
  {slug: 'okinawa', name: '오키나와', en: 'OKINAWA', file: 'okinawa.html', geo: {lat: 26.21, lng: 127.68, label: ['start', 11, -2]}, data: 'data/okinawa-hotels.js',
    areas: {'국제거리': 'kokusai-dori', '아사히바시·도마리': 'asahibashi', '오모로마치': 'omoromachi', '차탄': 'chatan', '온나': 'onna'}},
  {slug: 'kumamoto', name: '구마모토', en: 'KUMAMOTO', file: 'kumamoto.html', geo: {lat: 32.55, lng: 130.78, label: 'r'}, data: 'data/kumamoto-hotels.js',
    areas: {'구마모토역': 'kumamoto-station', '사쿠라마치': 'sakuramachi', '시모토리': 'shimotori', '스이도초': 'suidocho'}},
  {slug: 'beppu', name: '벳푸', en: 'BEPPU', file: 'beppu.html', added: true, geo: {lat: 33.28, lng: 131.5, label: 'r'}, data: 'data/beppu-hotels.js',
    areas: {'벳푸역': 'beppu-station', '기타하마': 'kitahama', '간카이지·고지대': 'kankaiji', '칸나와·북부': 'kannawa'}},
  {slug: 'matsuyama', name: '마쓰야마', en: 'MATSUYAMA', file: 'matsuyama.html', added: true, geo: {lat: 33.84, lng: 132.77, label: 'r'}, data: 'data/matsuyama-hotels.js',
    areas: {'오카이도': 'okaido', '마쓰야마역·마쓰야마시역': 'matsuyama-station', '도고온천': 'dogo-onsen'}},
  {slug: 'kagoshima', name: '가고시마', en: 'KAGOSHIMA', file: 'kagoshima.html', added: true, geo: {lat: 31.59, lng: 130.55, label: 'r'}, data: 'data/kagoshima-hotels.js',
    areas: {'가고시마추오역': 'chuo-station', '텐몬칸': 'tenmonkan', '시로야마': 'shiroyama', '요지로·고라이': 'yojiro-korai'}},
  {slug: 'nagasaki', name: '나가사키', en: 'NAGASAKI', file: 'nagasaki.html', added: true, newer: true, geo: {lat: 32.7448, lng: 129.8737, label: 'r'}, data: 'data/nagasaki-hotels.js',
    areas: {'나가사키역': 'nagasaki-station', '차이나타운·시안바시': 'chinatown-shianbashi', '오우라·글로버가든': 'oura-glover-garden', '이나사야마': 'inasayama'}},
  {slug: 'takamatsu', name: '다카마쓰', en: 'TAKAMATSU', file: 'takamatsu.html', added: true, newer: true, geo: {lat: 34.3428, lng: 134.0467, label: 'r'}, data: 'data/takamatsu-hotels.js',
    areas: {'다카마쓰역 주변': 'takamatsu-station', '가타하라마치·효고마치': 'katahara-hyogomachi', '가와라마치': 'kawaramachi', '중앙공원·리쓰린 방면': 'chuo-park'}},
  {slug: 'shizuoka', name: '시즈오카', en: 'SHIZUOKA', file: 'shizuoka.html', added: true, newer: true, geo: {lat: 34.971728, lng: 138.389241, label: 'r'}, data: 'data/shizuoka-hotels.js',
    areas: {'시즈오카역 앞': 'station', '고후쿠초 번화가': 'downtown', '시미즈': 'shimizu', '니혼다이라': 'nihondaira'}},
];
// 렌터카로 다니는 도시만 같은 운영자의 렌트카 정보 사이트(로드트립위키) 해당 지역 글로 한 번 연결한다.
// 링크 문구는 도시마다 다르게 두고, 호텔 상세 페이지에는 넣지 않는다(도시 페이지·무료 주차 페이지만).
const RW = 'https://roadtripwiki.com/rental/japan';
const DRIVE = {
  okinawa: {url: `${RW}/okinawa/`, city: '오키나와는 렌터카로 다니는 여행이 많습니다. 차를 빌릴 계획이면 로드트립위키의 ', anchor: '오키나와 렌트카 비용과 주의사항', parking: '렌터카 보험(NOC)과 주차 위반 과태료는 로드트립위키의 ', parkingAnchor: '오키나와 렌트카 정리'},
  sapporo: {url: `${RW}/hokkaido/`, city: '삿포로에서 오타루·비에이·후라노까지 차로 돌 계획이면 로드트립위키의 ', anchor: '홋카이도 렌트카 비용과 겨울 운전 주의사항'},
  fukuoka: {url: `${RW}/kyushu/`, city: '후쿠오카에서 차를 빌려 유후인·벳푸 등 규슈를 돌 계획이면 로드트립위키의 ', anchor: '후쿠오카·규슈 렌트카 정리'},
  kumamoto: {url: `${RW}/kyushu/`, city: '구마모토에서 아소 쪽까지 차로 다닐 계획이면 로드트립위키의 ', anchor: '규슈 렌트카 비용과 주의사항'},
  beppu: {url: `${RW}/kyushu/`, city: '벳푸에서 유후인·아소까지 렌터카로 둘러보려면 로드트립위키의 ', anchor: '규슈 렌트카 여행 정보'},
  kagoshima: {url: `${RW}/kagoshima/`, city: '가고시마에서 사쿠라지마·이부스키 쪽을 차로 다녀올 생각이라면 로드트립위키의 ', anchor: '가고시마 렌트카 정리'},
};
const driveHtml = (c, kind) => { const d = DRIVE[c.slug]; if (!d) return ''; const lead = kind === 'parking' ? d.parking : d.city; if (!lead) return ''; return `<p class="drive-link">${esc(lead)}<a href="${d.url}">${esc(kind === 'parking' ? d.parkingAnchor : d.anchor)}</a>${kind === 'parking' ? '에 따로 정리해 두었습니다.' : `${hasBatchim(d.anchor) ? '을' : '를'} 참고하세요.`}</p>`; };
const AREA_NOTES = {
  // 삿포로 시내가 아닌 근교 지역은 제목·소개에 위치를 밝혀 둔다(사이트 지역 페이지 제목: kw).
  'osaka/고베(산노미야)': {kw: '오사카 근교 고베 산노미야 호텔', intro: '고베 산노미야는 오사카·우메다에서 전철로 30분 안팎인 오사카 근교입니다. 오사카 일정에 하루 넣거나 오사카 대신 묵을 때 볼 수 있도록'},
  'sapporo/오타루': {kw: '오타루 호텔(삿포로 근교)', intro: '삿포로에서 JR로 약 30~40분 거리인 근교 도시 오타루(오타루역·운하 주변)'},
};
const MIN_LIST = 3;   // landing pages with fewer hotels than this would be thin, so they are not built
const LARGE = 20;     // ㎡ threshold for the "넓은 호텔" pages

// ---------- helpers ----------
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const num = m => Number.isFinite(m);
const median = xs => { const s = xs.filter(num).sort((a, b) => a - b); if (!s.length) return null; const i = s.length >> 1; return s.length % 2 ? s[i] : Math.round((s[i - 1] + s[i]) * 5) / 10; };
const maxDate = list => list.map(h => h.verifiedAt).filter(Boolean).sort().pop() || '2026-10-13';
const monthLabel = d => `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월`;
// 출처 표시: 링크는 걸지 않는다(예약은 트립닷컴 등 제휴 링크로 연결). 확인한 근거가 호텔 공식 페이지인지, 현지 예약 사이트 정보인지만 글자로 알려 준다.
// officialSourceUrl이 예약 사이트 주소인 호텔(じゃらん·라쿠텐 등)은 공식 페이지로 확인한 것으로 세지 않는다.
const OTA_HOST = /(^|\.)(jalan\.net|rakuten\.co\.jp|travelist\.jp|tour\.ne\.jp|knt\.co\.jp)$/i;
const isOfficial = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && !OTA_HOST.test(x.hostname); } catch { return false; } };
const sourceLine = h => {
  const off = isOfficial(h.officialSourceUrl), bath = isOfficial(h.bathSourceUrl), when = h.verifiedAt ? ` · ${monthLabel(h.verifiedAt)} 확인` : '';
  return off ? `${bath ? '면적·대욕장' : '면적'} 출처: 호텔 공식 페이지${when}` : `면적 출처: 현지 예약 사이트 객실 정보${bath ? ' · 대욕장: 호텔 공식 안내' : ''}${when}`;
};
const bathStatus = h => h.bath === true ? 'yes' : h.bath === false ? 'no' : 'unknown';
const bathText = h => ({yes: '대욕장 있음', no: '대욕장 없음', unknown: '대욕장 확인 필요'})[bathStatus(h)];
const byRoom = (a, b) => (num(b.minRoom2Pax) ? b.minRoom2Pax : -1) - (num(a.minRoom2Pax) ? a.minRoom2Pax : -1) || a.name.localeCompare(b.name, 'ko');
const byPopular = (a, b) => (a.popularityRank ?? 999) - (b.popularityRank ?? 999) || byRoom(a, b);
const mentions = h => h.community ? h.community.mentions : 0;
// community.basis/unit/what let a city use a different mention source (나고야: 한국어 여행 블로그 글 수).
const comBasis = h => (h.community && h.community.basis) || '한국 여행자 커뮤니티의 2023년 1월~2026년 10월 게시글';
const comUnit = h => (h.community && h.community.unit) || '건';
const comWhat = h => (h.community && h.community.what) || '이 호텔의 대욕장';
// community.scope/when (교토): 순위를 대욕장 호텔이 아니라 비교 호텔 전체에서 매길 때 쓴다.
const comScope = h => (h.community && h.community.scope) || "대욕장 호텔";
const comWhen = h => (h.community && h.community.when) || "2023~2026년 게시글";
const comSummary = h => h.community && h.community.summary ? ` 자주 나온 평가: ${h.community.summary}.` : '';
const byCommunity = (a, b) => mentions(b) - mentions(a) || byRoom(a, b);   // 후기 언급 수가 많은 순, 같으면 방 넓은 순
const isBoilerplate = note => !note || /일정 중심으로 비교할 호텔$/.test(note);
function roomFeel(m) {
  if (!num(m)) return '공식 면적 확인 중';
  const visible = Math.round(m); // 도시 목록에 보이는 숫자와 같은 기준
  if (visible <= 15) return '캐리어 펴면 길 막힘';
  if (visible < 20) return '둘이 쓰면 조금 타이트';
  if (visible < 25) return '캐리어 2개도 비교적 여유';
  return '일본 도심호텔 기준 넓은 편';
}
const sizeText = h => num(h.minRoom2Pax) ? `${h.minRoom2Pax}㎡` : '면적 확인 중';
function write(rel, content) {
  const file = path.join(repo, rel);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, content);
}
function loadHotels(city) {
  const ctx = vm.createContext({window: {}});
  vm.runInContext(fs.readFileSync(path.join(root, city.data), 'utf8'), ctx);
  return ctx.window.NMNR_HOTELS.map(h => ({...h, citySlug: city.slug}));
}

// ---------- URL plan ----------
const cityUrl = c => `${BASE}/${c.file}`;
const bathUrl = c => `${BASE}/${c.slug}/bath/`;
const largeUrl = c => `${BASE}/${c.slug}/large-room/`;
// Bath feature pages (천연온천·노천탕·사우나) come from h.bathFeatures on hotels with bath === true.
const FEATURES = {
  onsen: {kw: '온천 호텔', label: '천연온천', what: '천연온천 대욕장', ko: '천연온천'},
  rotenburo: {kw: '노천탕 호텔', label: '노천탕', what: '노천탕(露天風呂)', ko: '노천탕'},
  sauna: {kw: '사우나 호텔', label: '사우나', what: '사우나', ko: '사우나'},
};
const hasFeature = (h, k) => h.bath === true && Boolean(h.bathFeatures && h.bathFeatures[k]);
const featureUrl = (c, k) => `${BASE}/${c.slug}/${k}/`;
// 3인·4인 pages: hotels with pax3/pax4 === true (a Jalan plan for that many adults), sorted by that room's size.
const PAX = {3: {slug: 'triple', kw: '3인 숙소', sub: '트리플룸·3인 객실'}, 4: {slug: 'quad', kw: '4인 가족 숙소', sub: '4인 객실'}};
const familyUrl = c => `${BASE}/${c.slug}/family/`;
const parkingUrl = c => `${BASE}/${c.slug}/free-parking/`;   // 주차 정보(details.parking 객체)가 있는 도시만 생긴다
// FAQ 재료: 검색창 자동완성·관련 질문(대욕장 이용방법·옷·문신·준비물·아기, 3인/4인, 숙박세, 객실 유형 차이)에 맞춘 공통 답변.
const TAX = {
  shizuoka: '시즈오카시는 숙박세를 걷지 않습니다. 온천 욕장을 이용하는 숙박객에게는 입탕세가 1인 1일 150엔 붙으며 13세 미만은 면제됩니다. (2026년 12월 기준, 예약 화면의 세금 안내도 확인하세요)',
  takamatsu: '가가와현 숙박세(1인 1박 200엔)는 2026년 12월에 의견을 받으려고 공개한 검토안 단계로, 시행일이 정해지지 않았습니다. 다카마쓰시에서 온천(광천) 대욕장이 있는 곳에 묵으면 입탕세(1인 1일 150엔, 12세 미만과 초등학생 이하 면제)가 붙을 수 있습니다. (2026년 12월 기준, 예약 화면의 세금 안내도 확인하세요)',
  nagasaki: '나가사키시는 숙박세로 1인 1박 요금이 1만 엔 미만이면 100엔, 1만 엔 이상 2만 엔 미만이면 200엔, 2만 엔 이상이면 500엔을 받으며, 2027년 4월 1일 숙박분부터는 6천 엔 미만 100엔, 6천 엔 이상 2만 엔 미만 300엔, 2만 엔 이상 500엔으로 바뀝니다. 온천(광천) 욕장이 있는 숙소에 묵으면 입탕세 1인 1박 150엔이 따로 붙으며 12세 미만은 면제됩니다. (2026년 12월 기준, 예약 화면의 세금 안내도 확인하세요)',
  kagoshima: '가고시마시에는 현재 숙박세가 없지만, 2027년 4월 1일 숙박분부터 1인 1박 200엔이 부과될 예정입니다. 그전에 예약했더라도 4월 1일 이후 숙박에는 적용됩니다(2026년 12월 기준, 예약 화면의 세금 안내도 확인하세요).',
  matsuyama: '마쓰야마에는 현재 숙박세가 없으며, 확정 발표된 도입 일정도 확인되지 않았습니다(2026년 12월 기준, 예약 화면의 세금 안내도 확인하세요).',
  beppu: '벳푸에는 현재 숙박세가 없지만, 2027년 6월 1일 숙박분부터 오이타현 숙박세가 1인 1박 요금(세금 제외)에 따라 100~2,000엔 부과될 예정입니다. 온천 입욕세(입탕세)는 별도이며, 1인 1일 요금이 6,001~50,000엔이면 250엔입니다(2026년 12월 기준, 예약 화면의 세금 안내도 확인하세요).',
  fukuoka: '후쿠오카시 숙박세는 1인 1박 200엔(숙박 요금이 2만 엔 이상이면 500엔)입니다. 예약 요금에 포함되지 않은 경우 체크인 때 호텔에서 따로 냅니다(2026년 10월 기준).',
  tokyo: '도쿄도 숙박세는 1인 1박 요금이 1만 엔 이상 1만 5천 엔 미만이면 100엔, 1만 5천 엔 이상이면 200엔이고 1만 엔 미만은 없습니다(2026년 10월 기준, 인상이 논의되고 있으니 예약 화면의 세금 안내도 확인하세요). 요코하마 지역 호텔은 가나가와현이라 이 숙박세가 적용되지 않습니다.',
  sapporo: '삿포로는 2026년부터 홋카이도 숙박세와 삿포로시 숙박세가 함께 붙어 1인 1박 수백 엔 수준이며, 금액은 숙박 요금 구간에 따라 다릅니다. 정확한 금액은 예약 화면의 세금 안내에서 확인하세요.',
  osaka: '오사카시 숙박세는 1인 1박 요금이 7천 엔 이상 1만 5천 엔 미만이면 100엔, 1만 5천 엔 이상 2만 엔 미만이면 200엔, 2만 엔 이상이면 300엔이고 7천 엔 미만은 없습니다(2026년 10월 기준, 예약 화면의 세금 안내도 확인하세요).',
  okinawa: '오키나와현 숙박세는 2027년 2월 1일 숙박분부터 생깁니다. 1인 1박 숙박 요금의 2%이고 1인 1박 최대 2,000엔이며, 차탄·온나처럼 자체 숙박세가 있는 곳도 현과 나눠 걷어 합계는 2%입니다. 2027년 1월 31일까지 숙박은 숙박세가 없습니다(2026년 12월 기준, 예약 화면의 세금 안내도 확인하세요).',
  nagoya: '나고야시는 2026년 12월 현재 숙박세를 걷지 않습니다(시가 도입을 검토하는 단계입니다). 예약 전에 예약 화면의 세금 안내를 한 번 더 확인하세요.',
  kyoto: '교토시 숙박세는 2026년 3월 1일부터 올랐습니다. 1인 1박 숙박 요금(식사·소비세 제외)이 6천 엔 미만이면 200엔, 6천 엔 이상 2만 엔 미만이면 400엔, 2만 엔 이상 5만 엔 미만이면 1,000엔, 5만 엔 이상 10만 엔 미만이면 4,000엔, 10만 엔 이상이면 10,000엔입니다. 3인이 한 방에 묵으면 3명분이 붙고, 예약 요금에 포함되지 않았다면 체크인 때 호텔에서 따로 냅니다(교토시 공식 안내, 2026년 12월 확인).',
  kumamoto: '구마모토시는 2026년 7월 1일 체크인분부터 숙박세를 걷으며, 숙박 요금과 관계없이 1인 1박 200엔입니다(2026년 12월 기준, 구마모토현 차원의 숙박세는 확인되지 않았습니다). 예약 화면의 세금 안내도 확인하세요.',
};
// 도시별 문구 보강. 교토는 번화가(시조·가와라마치)에 대욕장 호텔이 드물고 3인 숙소 수요가 커서 '대욕장 + 3·4인실' 투 트랙으로 안내한다.
// 여기에 없는 도시는 공통 문구를 그대로 쓴다.
const areaCountText = (c, list) => Object.keys(c.areas).map(a => [a, list.filter(h => h.area === a).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([a, k]) => `${a} ${k}곳`).join(', ');
const DOWNTOWN = {kyoto: ['시조·가와라마치', '산조·기온']};
const CITY_COPY = {
  kyoto: {
    city: ({c, hotels, month}) => {
      const baths = hotels.filter(h => h.bath === true), p3 = hotels.filter(h => h.pax3), p4 = hotels.filter(h => h.pax4);
      const down = DOWNTOWN.kyoto, downBath = baths.filter(h => down.includes(h.area)), downP3 = hotels.filter(h => down.includes(h.area) && h.pax3 && h.bath !== true);
      const onsen = baths.filter(h => hasFeature(h, 'onsen'));
      return {
        title: `${c.name} 호텔 추천 ${hotels.length}곳 - 방 크기·대욕장·3인실 비교 (${month})`,
        desc: `${c.name} 호텔 ${hotels.length}곳의 2인 기본 객실 면적, 대욕장, 3인·4인 객실을 비교하세요. 대욕장 호텔 ${baths.length}곳(${areaCountText(c, baths)})과 3명이 한 방에 묵을 수 있는 호텔 ${p3.length}곳을 지역별로 바로 찾을 수 있습니다.`,
        bathExtra: ` 지역별로는 ${areaCountText(c, baths)}입니다. 교토역 주변에 많고, 번화가인 시조·가와라마치와 산조·기온은 합쳐서 ${downBath.length}곳입니다. 천연온천은 ${onsen.length}곳(${onsen.map(h => h.name).join(', ')})이고 나머지는 일반 대욕장입니다.`,
        faqs: [
          {q: `${c.name} 번화가(시조·가와라마치, 기온)에도 대욕장 호텔이 있나요?`, a: downBath.length ? `비교 중인 호텔 중 ${downBath.map(h => `${h.name}(${h.area}, ${h.bathLabel})`).join(', ')}입니다. 대욕장보다 위치가 중요하면 같은 지역에서 3명이 한 방에 묵을 수 있는 ${downP3.map(h => `${h.name}(${paxRoom(h, 3) || '3인 객실'} ${paxSizeText(h, 3)})`).join(', ') || '호텔'}도 함께 비교해 보세요.` : '이 목록에는 번화가 쪽 대욕장 호텔이 없습니다. 대욕장은 교토역 주변 호텔을 보세요.'},
          {q: `${c.name} 숙소는 교토역 쪽과 시조·가와라마치 쪽 중 어디가 좋나요?`, a: `간사이 공항 특급 하루카와 신칸센은 교토역에 서고, 시조·가와라마치는 한큐 전철로 오사카 우메다와 바로 이어집니다. 이 사이트에서는 교토역 ${hotels.filter(h => h.area === '교토역').length}곳(대욕장 ${baths.filter(h => h.area === '교토역').length}곳), 시조·가와라마치 ${hotels.filter(h => h.area === '시조·가와라마치').length}곳(대욕장 ${baths.filter(h => h.area === '시조·가와라마치').length}곳)을 비교합니다. 대욕장이 중요하면 교토역·고조 쪽, 저녁 산책과 식당가가 중요하면 시조·가와라마치나 산조·기온 쪽이 편합니다.`},
          {q: `${c.name}에서 4인 가족이 한 방에 묵을 수 있는 호텔은?`, a: p4.length ? `${hotels.length}곳 중 ${p4.length}곳입니다: ${[...p4].sort(byPax(4)).slice(0, 6).map(h => `${h.name}(${paxRoom(h, 4) || '4인 객실'} ${paxSizeText(h, 4)})`).join(', ')}${p4.length > 6 ? ' 등' : ''}.` : '이 목록에는 4인 객실이 확인된 곳이 없습니다.'},
        ],
      };
    },
    landing: ({c, kind, hotels, pax}) => {
      if (kind === 'bath') {
        const onsen = hotels.filter(h => hasFeature(h, 'onsen')), p3 = hotels.filter(h => h.pax3);
        return {
          intro: `${c.name}에서 대욕장(온천·스파 포함)이 있는 호텔 ${hotels.length}곳을 한국어 여행 블로그에서 많이 언급된 순서로 정리했습니다(언급이 없는 호텔은 방 넓은 순). 지역별로는 ${areaCountText(c, hotels)}이고, 이 중 3명이 한 방에 묵을 수 있는 곳은 ${p3.length}곳, 2인 기본 객실 면적 중앙값은 ${median(hotels.map(h => h.minRoom2Pax)) ?? '-'}㎡입니다.`,
          guide: `이 목록에서 천연온천은 ${onsen.length}곳(${onsen.map(h => h.name).join(', ')})이고 나머지는 일반 대욕장입니다. 번화가인 시조·가와라마치와 산조·기온에는 대욕장 호텔이 ${hotels.filter(h => DOWNTOWN.kyoto.includes(h.area)).length}곳뿐이라, 대욕장을 원하면 교토역·고조 쪽을, 번화가 접근이 먼저라면 대욕장 없는 3인 객실 호텔을 함께 보세요. 대욕장 호텔은 객실 욕실이 작은 경우가 많으니 기본 객실 면적과 대욕장 이용 조건을 같이 확인하세요.`,
        };
      }
      if (kind === 'pax') return {paxBasis: `일본 현지 예약 사이트에서 성인 ${pax}명으로 검색했을 때 나오는 객실과, 호텔 공식 객실 안내에서 정원이 ${pax}명 이상인 객실 중 가장 작은 방의 면적입니다. 추가 침대나 소파베드를 쓰는 객실이 포함될 수 있습니다.`, guide: pax === 4 ? null : `3인 가능 여부는 일본 현지 예약 사이트에서 성인 3명으로 검색했을 때 예약 플랜이 있는지와 호텔 공식 객실 안내의 정원으로 확인했고, 면적은 그중 가장 작은 방 기준입니다. 교토는 객실이 작은 편이라 트윈에 엑스트라 베드를 넣는 방은 짐을 펼 자리가 거의 없습니다. 한국어 여행 블로그에서도 단풍철(11월)과 벚꽃철에는 3인 객실이 먼저 마감된다는 글이 많으니, 침대 구성과 3인 요금을 예약 화면에서 일찍 확인하세요.`};
      return null;
    },
  },
};
// 요코하마는 가나가와현이라 도쿄 데이터에 '근교 지역'으로 들어간다: 제목·설명에서 도쿄 근교임을 밝히고 도쿄도 숙박세가 적용되지 않음을 알린다.
const NEAR_TOKYO = {'요코하마': {label: '도쿄 근교 요코하마', tax: '요코하마는 도쿄도가 아닌 가나가와현이라 도쿄도 숙박세가 적용되지 않습니다. 가나가와현과 요코하마시는 2026년 12월 현재 숙박세를 걷지 않는 것으로 확인되며, 도입이 논의될 수 있으니 예약 화면의 세금 안내를 한 번 더 확인하세요.'}};
const nearOf = (c, area) => c.slug === 'tokyo' && NEAR_TOKYO[area] || null;
const placeOf = (c, area) => { const n = nearOf(c, area); return n ? n.label : `${c.name} ${area}`; };
const BATH_HOWTO = '객실에서 관내복이나 가운으로 갈아입고 객실 열쇠만 들고 내려가면 됩니다. 수영복은 입을 수 없고 알몸으로 입욕하며, 샴푸·바디워시·드라이어는 대욕장에 비치돼 있습니다. 수건도 대욕장에 두는 호텔이 많지만 객실 수건을 챙겨야 하는 곳도 있으니 안내문을 확인하세요. 문신이 있으면 입장을 제한하는 호텔이 많고 커버 스티커 허용 여부는 호텔마다 다릅니다. 이용 시간은 보통 15시부터 다음 날 10시 전후이고 심야 청소 시간에는 닫습니다.';
const kidsBathText = list => { const lim = list.filter(h => h.bath === true && /세 이상|성인 전용/.test(h.bathLabel || '')); return `기저귀를 찬 아기는 입욕이 안 되는 곳이 대부분이고, 이성 아동 동반은 미취학이나 초등 저학년까지로 제한하는 호텔이 많습니다. 가족 객실을 고르면 객실 욕실도 같이 확인하세요.${lim.length ? ` 연령 제한이 확인된 곳: ${lim.map(h => `${h.name}(${h.bathLabel})`).join(', ')}.` : ''}`; };
const roomTypeCat = t => !t ? '객실 유형 확인 중' : /화양실|패밀리|포스|4베드|쿼드|스위트/.test(t) ? '화양실·패밀리룸' : /트리플/.test(t) ? '트리플룸' : /트윈|더블|퀸|킹|세미/.test(t) ? '트윈·더블에 추가 침대' : '기타 객실';
const catCounts = (list, n) => { const m = {}; list.forEach(h => { const k = roomTypeCat(paxRoom(h, n)); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}곳`).join(', '); };
const baseTypeCounts = list => ['더블', '트윈', '세미더블', '싱글', '퀸', '킹'].map(t => [t, list.filter(h => (h.roomType || '').replace(t === '더블' ? /세미더블/g : /$^/, '').includes(t)).length]).filter(x => x[1]).map(([t, n]) => `${t} ${n}곳`).join(', ');
// 3인·4인 객실을 검색 의도에 맞게 묶는다: 처음부터 N인용 객실(트리플·화양실·패밀리) → 트윈·더블+추가 침대 → 60㎡ 이상 넓은 객실.
const SUITE = 60;
const dedicated = (h, n) => (n === 3 ? /트리플|화양|패밀리|쿼드|포스|4베드|3베드|다다미|와실|일본식|코너|그룹|스위트/ : /쿼드|포스|4베드|화양|패밀리|다다미|와실|일본식|그룹|2베드룸|스위트/).test(paxRoom(h, n) || '');
const paxGroup = (h, n) => num(paxSize(h, n)) && paxSize(h, n) >= SUITE ? 'suite' : dedicated(h, n) ? 'dedicated' : 'extra';
const PAX_GROUPS = n => [
  ['dedicated', n === 3 ? '트리플룸·화양실 (처음부터 3인용, 침대 3개)' : '4인용 객실 (침대 4개·화양실·패밀리룸)'],
  ['extra', n === 3 ? '트윈·더블 + 엑스트라 베드·소파베드' : '트리플·트윈 + 추가 침대'],
  ['suite', `넓은 객실 (${SUITE}㎡ 이상, 스위트·아파트형)`],
];
const GORDER = {dedicated: 0, extra: 1, suite: 2};
const byPaxGroup = n => (a, b) => GORDER[paxGroup(a, n)] - GORDER[paxGroup(b, n)] || byPax(n)(a, b);
const topAreas = (c, list, k = 2) => Object.keys(c.areas).map(a => [a, list.filter(h => h.area === a).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, k).map(x => x[0]);
const groupedCards = (list, n) => PAX_GROUPS(n).map(([g, label]) => { const l = list.filter(h => paxGroup(h, n) === g); return l.length ? `<h3 class="group-title">${esc(label)} <small>${l.length}곳</small></h3>${hotelCards(l, n)}` : ''; }).join('');
const areaSections = (c, list, n) => { const rows = Object.keys(c.areas).map(a => [a, list.filter(h => h.area === a).sort(byPaxGroup(n))]).filter(x => x[1].length >= 2); return rows.length ? `<section class="area-picks"><h2>지역별 ${n}인 숙소</h2>${rows.map(([a, l]) => `<h3>${esc(a)} ${n}인 숙소 <small>${l.length}곳</small></h3><ul class="mini-list">${l.slice(0, 3).map(h => `<li><a href="${hotelUrl(h)}">${esc(h.name)}</a> <span>${esc(paxRoom(h, n) || `${n}인 객실`)} ${esc(paxSizeText(h, n))} · ${esc(bathText(h))}</span></li>`).join('')}</ul>`).join('')}</section>` : ''; };
const paxUrl = (c, n) => `${BASE}/${c.slug}/${PAX[n].slug}/`;
const paxSize = (h, n) => n === 3 ? h.minRoom3Pax : n === 4 ? h.minRoom4Pax : h.minRoom2Pax;
const paxRoom = (h, n) => n === 3 ? h.roomType3Pax : n === 4 ? h.roomType4Pax : h.roomType;
const paxSizeText = (h, n) => num(paxSize(h, n)) ? `${paxSize(h, n)}㎡` : '면적 확인 중';
const byPax = n => (a, b) => (num(paxSize(b, n)) ? paxSize(b, n) : -1) - (num(paxSize(a, n)) ? paxSize(a, n) : -1) || a.name.localeCompare(b.name, 'ko');
// pax3·pax4: true는 가능, false만 '없음', null·undefined는 확인 중이다.
const paxText = (h, n) => h[`pax${n}`] === true ? `${n}인은 ${paxRoom(h, n) || `${n}인 객실`}${num(paxSize(h, n)) ? ` ${paxSize(h, n)}㎡` : ''}` : h[`pax${n}`] === false ? `${n}인 플랜은 없음` : `${n}인 객실은 확인 중`;
const paxAnswer = h => h.pax3 == null && h.pax4 == null ? '3인·4인 객실은 확인 중입니다. 예약 화면에 인원수를 넣어 객실이 나오는지 확인하세요.' : `${paxText(h, 3)}, ${paxText(h, 4)}입니다. ${h.pax3 || h.pax4 ? '침대 구성과 인원별 요금은 예약 화면에서 확인하세요.' : h.pax3 === false && h.pax4 === false ? '2인 객실 2개로 나누어 예약하는 것이 일반적입니다.' : '확인 중인 인원은 예약 화면에 인원수를 넣어 객실이 나오는지 확인하세요.'}`;
const paxDiff = h => {
  if (h.pax3 == null && h.pax4 == null) return ' 3인·4인 객실은 확인 중입니다.';
  const three = h.pax3 ? ` 3인은 ${paxRoom(h, 3) || '3인 객실'} ${paxSizeText(h, 3)},` : h.pax3 === false ? ' 3인 플랜은 없고,' : ' 3인 객실은 확인 중이고,';
  const four = h.pax4 ? ` 4인은 ${paxRoom(h, 4) || '4인 객실'} ${paxSizeText(h, 4)}입니다.` : h.pax4 === false ? ' 4인 플랜은 없습니다.' : ' 4인 객실은 확인 중입니다.';
  return three + four;
};
const featureText = h => h.bathFeatures ? ['onsen', 'rotenburo', 'sauna'].map(k => `${FEATURES[k].ko} ${h.bathFeatures[k] ? '있음' : '없음'}`).join(' · ') : '';
const areaUrl = (c, area) => `${BASE}/${c.slug}/${c.areas[area]}/`;
const hotelSlug = h => h.citySlug === 'fukuoka' ? `fukuoka-${h.id}` : String(h.id).replace(/_/g, '-');
const hotelUrl = h => `${BASE}/hotel/${hotelSlug(h)}/`;
const imgUrl = name => `${BASE}/assets/og/${name}.png`;

// ---------- share images ----------
const images = [];   // {name, title, sub, big, bath}
function card(name, opts) { images.push({name, ...opts}); return imgUrl(name); }
function wrapText(text, maxEm) {
  const width = s => [...s].reduce((w, ch) => w + (/[\u0000-\u00ff]/.test(ch) ? 0.56 : 1), 0);
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + word : word;
    if (width(next) > maxEm && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = next;
  }
  return lines.slice(0, 3);
}
function cardSvg({title, sub, big, bath}) {
  const font = "font-family='Apple SD Gothic Neo, Noto Sans KR, sans-serif'";
  const lines = wrapText(title, big ? 15 : 13);
  const size = big ? 64 : 76;
  const t = lines.map((l, i) => `<text x='72' y='${230 + i * (size + 16)}' ${font} font-weight='800' font-size='${size}' fill='#202124'>${esc(l)}</text>`).join('');
  const subY = 230 + lines.length * (size + 16) + 12;
  return `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='630'>
<rect width='1200' height='630' fill='#f5f6f7'/><rect x='0' y='0' width='1200' height='10' fill='#315e70'/>
<text x='72' y='96' ${font} font-weight='800' font-size='30' fill='#315e70'>NoMoreNarrowRoom</text>
<text x='72' y='134' ${font} font-size='24' fill='#686b70'>일본 호텔 · 방 크기와 대욕장 비교</text>
${t}
<text x='72' y='${subY}' ${font} font-size='34' fill='#43464b'>${esc(sub)}</text>
${big ? `<text x='72' y='560' ${font} font-weight='800' font-size='96' fill='#202124'>${esc(big)}</text>` : ''}
${bath ? `<text x='${big ? 520 : 72}' y='548' ${font} font-weight='700' font-size='42' fill='#315e70'>${esc(bath)}</text>` : ''}
</svg>`;
}
async function renderImages() {
  let sharp;
  try { sharp = require('sharp'); } catch { console.warn('! sharp not found: share images were not regenerated (set NODE_PATH to a node_modules with sharp).'); return; }
  fs.mkdirSync(path.join(root, 'assets/og'), {recursive: true});
  for (const img of images) await sharp(Buffer.from(cardSvg(img))).png({compressionLevel: 9, palette: true}).toFile(path.join(root, 'assets/og', img.name + '.png'));
  console.log(`Rendered ${images.length} share images`);
}

// ---------- page shell ----------
// Google Analytics 4 (gtag.js), on when seo-config.json has googleAnalyticsId.
const gaTag = () => cfg.googleAnalyticsId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(cfg.googleAnalyticsId)}"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(cfg.googleAnalyticsId)}');</script>` : '';
// Naver Analytics (wcslog.js), placed before </body> on every HTML page when seo-config.json has naverAnalyticsId.
const naverTag = () => cfg.naverAnalyticsId ? `<script src="https://wcs.pstatic.net/wcslog.js"></script>
<script>if(!wcs_add) var wcs_add = {};wcs_add["wa"] = "${esc(cfg.naverAnalyticsId)}";if(window.wcs) {wcs_do();}</script>` : '';
// GA4에는 누른 자리(trip_sub2)를 이벤트 이름으로 보낸다(예: trip_landing_list). 자동 링크 클릭은 주소가 100자에서 잘려 자리를 알 수 없다.
// 자체 방문 통계(stats.nomorenarrowroom.com 워커, 소스는 _stats-worker/). 페이지 조회와 트립닷컴 예약 링크 클릭을 보낸다.
const STATS_TAG = `<script>(function(){try{if(!/(^|\\.)nomorenarrowroom\\.com$/.test(location.hostname)||navigator.webdriver)return;var E='https://stats.nomorenarrowroom.com/c',s=function(o){var b=JSON.stringify(o);if(!(navigator.sendBeacon&&navigator.sendBeacon(E,b)))fetch(E,{method:'POST',body:b,keepalive:true,mode:'no-cors'})};s({p:location.pathname,r:document.referrer,q:location.search});document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="trip.com"],a[data-track]');if(!a)return;var l=a.getAttribute('data-track')||(a.getAttribute('aria-label')||'').replace(/ 트립닷컴에서.*$/,'');if(!l){var c=a.closest('.rank-item,article');var h=c&&c.querySelector('h3,strong');l=h?h.textContent:((document.querySelector('h1')||{}).textContent||'').replace(/ 방 크기.*$/,'')}l=l.trim();s({t:'click',p:location.pathname,l:l});var m=/[?&]trip_sub2=([a-z-]+)/.exec(a.href);if(m&&window.gtag)gtag('event','trip_'+m[1].replace(/-/g,'_'),{hotel_name:l})},true)}catch(e){}})();</script>`;
// 모바일 앱처럼 보이는 하단 메뉴(자로자로닷컴과 같은 방식). 가운데 '3D 방' 버튼으로 짐 넣어보기 시뮬레이터를 강조한다.
// 도시는 파일 경로로 정하고, 홈·시뮬레이터처럼 도시가 없는 페이지는 마지막으로 본 도시(localStorage)로 링크를 바꾼다.
const TAB_ICONS = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  city: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V9l5-3v15M9 21V4l6 3v14M15 21v-9l5 2v7M2 21h20"/></svg>',
  sim: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8"/></svg>',
  bath: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18v2a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM6 12V6a2 2 0 0 1 4 0M8 3c0 1 1 1 1 2M12 3c0 1 1 1 1 2"/></svg>',
  family: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="6" r="2.5"/><circle cx="16" cy="6" r="2.5"/><circle cx="12" cy="12" r="2"/><path d="M4 21v-6a4 4 0 0 1 8 0v6M12 21v-4a4 4 0 0 1 8 0v4"/></svg>',
};
function tabbar(rel, html) {
  rel = rel.split(path.sep).join('/');
  const slugs = CITIES.map(c => c.slug).join('|');
  // 도시가 정해진 페이지는 저장만 하고 목록을 쓰지 않으니, 나중에 더한 도시(newer)는 넣지 않아 기존 페이지 스크립트를 그대로 둔다.
  const savedSlugs = CITIES.filter(c => !c.newer).map(c => c.slug).join('|');
  const m = rel.match(new RegExp(`(?:^|/|-)(${slugs})(?=[/._-])`));
  const city = m ? m[1] : 'fukuoka', known = !!m;
  const area = (html.match(/href="\/simulator\.html\?area=([\d.]+)"/) || [])[1];
  const on = /simulator\.html$/.test(rel) ? 'sim' : /\/(bath|onsen|rotenburo|sauna)\//.test(rel) ? 'bath' : /\/(triple|quad|family)\//.test(rel) ? 'family' : rel === 'index.html' ? 'home' : known ? 'city' : '';
  const tabs = [
    ['home', '/', '홈'],
    ['city', known ? `/${city}.html` : '/#cities', '도시'],
    ['sim', area ? `/simulator.html?area=${area}` : '/simulator.html', '3D 방'],
    ['bath', `/${city}/bath/`, '대욕장'],
    ['family', `/${city}/family/`, '가족·3인'],
  ];
  return `<nav class="tabbar" aria-label="바로가기"${known ? ` data-city="${city}"` : ''}>${tabs.map(([k, href, label]) => `<a class="tab-${k}${k === on ? ' on' : ''}" href="${href}"${k === on ? ' aria-current="page"' : ''}>${TAB_ICONS[k]}<span>${label}</span></a>`).join('')}</nav><script>(function(){try{var n=document.currentScript.previousElementSibling,c=n.getAttribute('data-city');if(c){localStorage.setItem('nmnr-city',c);return}c=localStorage.getItem('nmnr-city');if(!c||!/^(${known ? savedSlugs : slugs})$/.test(c))return;n.querySelector('.tab-city').href='/'+c+'.html';n.querySelector('.tab-bath').href='/'+c+'/bath/';n.querySelector('.tab-family').href='/'+c+'/family/'}catch(e){}})();</script>`;
}
function addNaverAnalytics(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!['node_modules', 'assets', 'data', 'scripts', 'tests', '.git', '_stats-worker'].includes(entry.name)) addNaverAnalytics(file); continue; }
    if (!entry.name.endsWith('.html')) continue;
    const html = fs.readFileSync(file, 'utf8');
    let next = replaceBetween(html, '<!-- naver-wa:start -->', '<!-- naver-wa:end -->', naverTag(), (h, block) => h.replace(/<\/body>/, block + '\n</body>'));
    next = replaceBetween(next, '<!-- nmnr-stats:start -->', '<!-- nmnr-stats:end -->', STATS_TAG, (h, block) => h.replace(/<\/body>/, block + '\n</body>'));
    next = replaceBetween(next, '<!-- nmnr-tabbar:start -->', '<!-- nmnr-tabbar:end -->', tabbar(path.relative(root, file), next), (h, block) => h.replace(/<\/body>/, block + '\n</body>'));
    if (next !== html) fs.writeFileSync(file, next);
  }
}
function headTags({title, desc, url, image, updated, jsonld, type = 'website'}) {
  const v = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">`,
    `<link rel="canonical" href="${abs(url)}">`,
    `<link rel="icon" href="${BASE}/favicon.ico" sizes="48x48">`,
    `<link rel="icon" type="image/svg+xml" href="${BASE}/favicon.svg">`,
    `<link rel="apple-touch-icon" href="${BASE}/apple-touch-icon.png">`,
    cfg.naverSiteVerification ? `<meta name="naver-site-verification" content="${esc(cfg.naverSiteVerification)}">` : '',
    cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">` : '',
    gaTag(),
    `<meta property="og:locale" content="ko_KR">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:site_name" content="${esc(cfg.siteName)}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${abs(url)}">`,
    `<meta property="og:image" content="${abs(image)}">`,
    `<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`,
    `<meta property="og:updated_time" content="${updated}T09:00:00+09:00">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<link rel="alternate" type="application/rss+xml" title="${esc(cfg.siteName)}" href="${abs(BASE + '/rss.xml')}">`,
    ...jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
  ];
  return v.filter(Boolean).join('\n  ');
}
// added: true인 새 도시는 기존 도시의 조건별 랜딩 메뉴에서 뺀다(네이버 노출을 보는 동안 그 페이지의 화면 글을 그대로 두기 위해).
const nav = (current, cities = CITIES) => `<header class="top"><div class="wrap topin">
    <a class="brand" href="${BASE}/">NoMoreNarrowRoom<span>일본 호텔 · 방 크기와 대욕장</span></a>
    <nav aria-label="도시 선택"><a href="${BASE}/">홈</a>${cities.map(c => `<a href="${cityUrl(c)}"${c.slug === current ? ' aria-current="page"' : ''}>${c.name}</a>`).join('')}</nav>
  </div></header>`;
function shell({head, current, body, hotel = false, naver = false, cities}) {
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  ${head}
  <link rel="stylesheet" href="${BASE}/assets/site.css?v=${ASSET_V}">
  <link rel="stylesheet" href="${BASE}/assets/seo.css?v=${ASSET_V}">
</head>
<body class="seo-page${hotel ? ' hotel-detail-page' : ''}">
  <a class="skip" href="#content">본문으로 바로가기</a>
  ${nav(current, cities)}
  <main class="wrap seo-main" id="content">
${body}
    ${affiliateNote(naver)}
    <footer><p>객실 면적과 대욕장 정보는 호텔 공식 자료를 우선해 확인합니다. 기본 객실 면적은 2인 투숙 가능한 기본 객실 중 확인된 가장 작은 방 기준이며, 요금은 날짜와 예약 조건에 따라 달라집니다. <a href="${BASE}/guide/room-terms/">침대 사이즈·객실 용어</a></p><span>NoMoreNarrowRoom</span></footer>
  </main>${hotel ? `\n  <script src="${BASE}/assets/hotel-page.js?v=${ASSET_V}" defer></script>` : ''}
</body>
</html>
`;
}
const crumbs = items => `<nav class="crumbs" aria-label="현재 위치">${items.map((it, i) => i === items.length - 1 ? `<span aria-current="page">${esc(it.name)}</span>` : `<a href="${it.url}">${esc(it.name)}</a>`).join('<span aria-hidden="true">›</span>')}</nav>`;
const crumbLd = items => ({'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({'@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.url)}))});
const faqHtml = faqs => `<section class="faq" aria-labelledby="faqTitle"><h2 id="faqTitle">자주 묻는 질문</h2>${faqs.map(f => `<details><summary><h3>${esc(f.q)}</h3></summary><p>${esc(f.a)}</p></details>`).join('')}</section>`;
const faqLd = faqs => ({'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(f => ({'@type': 'Question', name: f.q, acceptedAnswer: {'@type': 'Answer', text: f.a}}))});
const webPageLd = (name, desc, url, updated) => ({'@context': 'https://schema.org', '@type': 'WebPage', name, description: desc, url: abs(url), inLanguage: 'ko-KR', dateModified: updated, isPartOf: {'@type': 'WebSite', name: cfg.siteName, url: abs(BASE + '/')}});
// 한국어 조사: 이름 끝 글자의 받침을 보고 은/는·이/가·을/를을 고른다(숫자·영문은 읽는 소리로 대강 판단).
const hasBatchim = w => { const s = String(w).trim(); const ch = s[s.length - 1] || ''; const c = ch.charCodeAt(0); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 !== 0; if (/[0-9]/.test(ch)) return /[013678]/.test(ch); if (/[a-z]/i.test(ch)) return /[lmnr]/i.test(ch); return false; };
// 객실 이름을 따로 모르는 호텔(roomType이 '2인 기본 객실')은 같은 말이 겹치지 않게 이름을 뺀다.
const baseRoom = h => h.roomType === '2인 기본 객실' ? '' : `${h.roomType} `;
const jo = (w, a, b) => `${w}${hasBatchim(w) ? a : b}`;
// 조건 랜딩 버튼: 네이버 노출 회복을 보는 동안(12/31·1/7 확인) 글과 태그를 개편 전 그대로 둔다. 주소에 trip_sub2만 붙인다.
const landingLink = h => h.tripUrl ? `<a class="booking-link" href="${esc(`${h.tripUrl}&trip_sub2=landing-list`)}" data-track="${esc(h.name)}" target="_blank" rel="sponsored noopener">트립닷컴에서 가격 보기 <span aria-hidden="true">↗</span></a>` : '';
// 후기 링크에도 가격 버튼과 같은 제휴 값을 붙여요(# 앞에 넣어야 해서 URL로 다뤄요).
const reviewUrl = h => { const u = new URL(h.reviewSourceUrl); if (h.tripUrl) { const t = new URL(h.tripUrl).searchParams; for (const k of ['Allianceid', 'SID', 'trip_sub1', 'trip_sub3']) if (t.has(k)) u.searchParams.set(k, t.get(k)); u.searchParams.set('trip_sub2', 'review'); } return u.href; };
const tripLink = (h, slot, text = '가격 보기') => h.tripUrl ? `<a class="booking-link" href="${esc(`${h.tripUrl}&trip_sub2=${slot}`)}" data-track="${esc(h.name)}" aria-label="${esc(h.name)} 트립닷컴에서 가격 보기 · 새 탭" target="_blank" rel="sponsored nofollow noopener">${text}</a>` : '';

// 네이버 정책이 한 페이지에 같은 상품 링크를 거듭 싣는 것을 막아, 호텔마다 한 페이지에 한 번만 넣는다(호텔 상단·도시 목록).
// 네이버 여행 커넥트 제휴 링크(scripts/naver-links.json → apply-naver-links.cjs가 naverUrl로 넣는다). 링크가 없으면 버튼도 없다. 클릭은 이름 뒤 " (네이버)"로 구분해 센다.
const naverLink = h => h.naverUrl ? `<a class="booking-link naver-link" href="${esc(h.naverUrl)}" data-track="${esc(h.name)} (네이버)" aria-label="${esc(h.name)} 네이버에서 보기 · 새 탭" target="_blank" rel="sponsored nofollow noopener">네이버에서 보기</a>` : '';
const NAVER_NOTICE = ' 이 포스팅은 네이버 여행 커넥트 활동의 일환으로, 예약 발생 시 수수료를 제공받습니다.';
const affiliateNote = naver => `<p class="affiliate-note"><b>제휴 안내</b> · 일부 예약 링크는 제휴 링크입니다. 해당 링크를 통해 예약이 이루어지면 운영자에게 수수료가 지급됩니다.${naver ? NAVER_NOTICE : ''}</p>`;

// Ranked hotel cards used on every landing page. Each name links to its own hotel page.
function hotelCards(list, pax = 2) {
  // 목록 한 줄 = 이름 / 면적·객실·대욕장·가까운 역 / 예약 버튼 하나. 상세 내용은 호텔 페이지(이름 링크)에서 본다.
  return `<ol class="rank-list">${list.map((h, i) => {
    const s = bathStatus(h);
    const room = (pax === 2 ? h.roomType : paxRoom(h, pax)) || h.roomType;
    const st = h.details && h.details.access && h.details.access[0];
    const where = st ? accessText({access: [st]}) : h.area;
    const park = parkShort(parkObj(h));
    const bath = s === 'yes' ? `♨ ${h.bathFeatures && h.bathFeatures.onsen ? '온천 대욕장' : '대욕장'}` : bathText(h);
    return `<li class="rank-item"><span class="rank-no">${i + 1}</span><div class="rank-body"><h3><a href="${hotelUrl(h)}">${esc(h.name)}</a></h3><p class="rank-meta"><b>${esc(pax === 2 ? sizeText(h) : paxSizeText(h, pax))}</b> ${esc(room)} · <span class="bath-${s}">${esc(bath)}</span> · ${esc(where)}${park ? ` · ${esc(park)}` : ''}</p>${isBoilerplate(h.reviewNote) ? '' : `<p class="rank-note">${esc(h.reviewNote)}</p>`}</div><div class="rank-actions">${landingLink(h)}</div></li>`;
  }).join('')}</ol>`;
}
const itemListLd = (name, list) => ({'@context': 'https://schema.org', '@type': 'ItemList', name, numberOfItems: list.length, itemListElement: list.map((h, i) => ({'@type': 'ListItem', position: i + 1, name: h.name, url: abs(hotelUrl(h))}))});

// ---------- data ----------
const all = [];
const cityData = CITIES.map(c => { const hotels = loadHotels(c); all.push(...hotels); return {c, hotels}; });
const pages = [];  // for sitemap + rss: {url, title, desc, updated}
const landingLinks = {};  // city slug -> [{url, label, count}]

// ---------- landing pages ----------
function landing({c, hotels, kind, area, feature, pax}) {
  const updated = maxDate(hotels);
  const month = monthLabel(updated);
  const n = hotels.length;
  const med = median(hotels.map(h => h.minRoom2Pax));
  const large = hotels.filter(h => h.minRoom2Pax >= LARGE).length;
  const baths = hotels.filter(h => h.bath === true).length;
  let kw, url, sorted, intro, imgName, guide;
  if (kind === 'bath') {
    kw = `${c.name} 대욕장 호텔`; url = bathUrl(c); sorted = [...hotels].sort(byCommunity); imgName = `${c.slug}-bath`;
    intro = `${c.name}에서 대욕장(온천·스파 포함)이 있는 호텔 ${n}곳을 한국 여행자 커뮤니티 후기에서 대욕장 언급이 많은 순서로 정리했습니다(언급이 없는 호텔은 방 넓은 순). 이 중 2인 기본 객실이 ${LARGE}㎡ 이상인 곳은 ${large}곳이고, 기본 객실 면적 중앙값은 ${med ?? '-'}㎡입니다.`;
    guide = `대욕장 호텔은 객실 욕실이 작은 경우가 많아, 기본 객실 면적과 대욕장 이용 조건을 함께 보는 것이 좋습니다. 일부 호텔은 스파가 특정 객실에만 포함되니 각 호텔 상세의 대욕장 메모를 확인하세요.`;
  } else if (kind === 'large') {
    kw = `${c.name} 넓은 호텔`; url = largeUrl(c); sorted = [...hotels].sort(byRoom); imgName = `${c.slug}-large-room`;
    intro = `${c.name} 비교 호텔 중 2인 기본 객실이 ${LARGE}㎡ 이상인 ${n}곳입니다. 이 중 대욕장이 있는 곳은 ${baths}곳입니다. 일본 도심 비즈니스호텔의 기본 더블룸은 15㎡ 안팎인 경우가 많아, ${LARGE}㎡ 이상이면 캐리어 두 개를 펼쳐도 비교적 여유가 있습니다.`;
    guide = `같은 호텔이어도 객실 타입마다 면적이 다릅니다. 여기 적힌 면적은 2인 투숙 가능한 기본 객실 중 가장 작은 방 기준이라, 예약 화면에서 고른 객실의 면적을 한 번 더 확인하세요.`;
  } else if (kind === 'pax') {
    const P = PAX[pax], pmed = median(hotels.map(h => paxSize(h, pax)));
    kw = `${c.name} ${P.kw}`; url = paxUrl(c, pax); sorted = [...hotels].sort(byPaxGroup(pax)); imgName = `${c.slug}-${P.slug}`;
    const gc = g => hotels.filter(h => paxGroup(h, pax) === g).length;
    intro = `성인 ${pax}명이 한 방에 묵을 수 있는 ${c.name} 숙소 ${n}곳입니다. ${pax === 3 ? '트리플룸·화양실' : '4인용 객실'} ${gc('dedicated')}곳, ${pax === 3 ? '트윈+엑스트라 베드' : '추가 침대 객실'} ${gc('extra')}곳${gc('suite') ? `, ${SUITE}㎡ 이상 ${gc('suite')}곳` : ''}이고 대욕장 있는 곳은 ${baths}곳, ${pax}인 객실 면적 중앙값은 ${pmed ?? '-'}㎡입니다.`;
    guide = `${c.added ? `${pax}인 가능 여부는 일본 현지 예약 사이트의 성인 ${pax}명 검색 결과와 객실별 정원 표기로 확인했고, 면적은 그중` : `${pax}인 가능 여부는 일본 현지 예약 사이트에서 성인 ${pax}명으로 검색했을 때 예약 플랜이 있는지로 확인했고, 면적은 그 플랜에 나오는 객실 중`} 가장 작은 방 기준입니다. 트윈에 추가 침대나 소파베드를 넣는 객실도 포함되니, 침대 구성과 ${pax}인 요금은 예약 화면에서 다시 확인하세요. 트리플룸이 없는 호텔은 방 2개로 나누는 것이 낫습니다.`;
  } else if (kind === 'family') {
    kw = `${c.name} 가족 숙소`; url = familyUrl(c); imgName = `${c.slug}-family`;
    sorted = [...hotels].sort((a, b) => Number(Boolean(b.pax4)) - Number(Boolean(a.pax4)) || (a.pax4 ? byPaxGroup(4)(a, b) : byPaxGroup(3)(a, b)));
    const f4 = hotels.filter(h => h.pax4).length, fb = hotels.filter(h => h.pax4 && h.bath === true).length;
    intro = `${c.name}에서 가족이 한 방에 묵을 수 있는 호텔·숙소 ${n}곳입니다. 4인 가족이 한 방에 묵을 수 있는 곳은 ${f4}곳(이 중 대욕장 있는 곳 ${fb}곳), 3인 가족까지 되는 곳은 ${n - f4}곳입니다. 객실 면적과 침대 구성, 대욕장 아이 동반 규칙을 함께 정리했습니다.`;
    guide = `가족 여행은 침대 수와 욕실을 먼저 보세요. 화양실(다다미+침대)과 패밀리룸은 아이가 바닥에서 놀 수 있어 편하고, 트윈에 추가 침대를 넣는 방은 통로가 좁아집니다. 5인 이상은 이 목록에서 따로 확인하지 않았으니 4인 객실에 미취학 아동 침대 공유(添い寝)가 되는지, 아니면 방 2개로 나눌지 예약 화면에서 확인하세요. ${kidsBathText(hotels)}`;
  } else if (kind === 'feature') {
    const F = FEATURES[feature];
    const others = ['onsen', 'rotenburo', 'sauna'].filter(k => k !== feature).map(k => `${FEATURES[k].ko} ${hotels.filter(h => hasFeature(h, k)).length}곳`).join(', ');
    kw = `${c.name} ${F.kw}`; url = featureUrl(c, feature); sorted = [...hotels].sort(byCommunity); imgName = `${c.slug}-${feature}`;
    intro = `${c.name}에서 ${F.what}이 있는 호텔 ${n}곳을 한국 여행자 커뮤니티 후기에서 대욕장 언급이 많은 순서로 정리했습니다(언급이 없는 호텔은 방 넓은 순). 이 중 2인 기본 객실이 ${LARGE}㎡ 이상인 곳은 ${large}곳이고, ${others}도 함께 있습니다. 기본 객실 면적 중앙값은 ${med ?? '-'}㎡입니다.`;
    guide = feature === 'onsen'
      ? `도심 호텔의 천연온천은 대부분 가열·순환 여과한 온천수를 씁니다. 온천 여부는 일본 현지 예약 사이트 시설 정보의 '温泉' 항목으로 확인했고, 인공온천·탄산천은 천연온천에 넣지 않았습니다. 이용 시간은 보통 15시부터 다음 날 아침까지이며, 문신이 있으면 입장이 제한되는 곳이 많습니다.`
      : feature === 'rotenburo'
      ? `도심 호텔의 노천탕은 최상층 대욕장에 딸린 작은 외탕인 경우가 많아, 풍경보다는 바깥 공기를 쐬는 용도로 보는 것이 좋습니다. 노천탕 여부는 일본 현지 예약 사이트 시설 정보의 '露天' 항목으로 확인했고, 반노천(半露天)만 있는 곳은 넣지 않았습니다.`
      : `사우나 여부는 일본 현지 예약 사이트 시설 정보의 'サウナ' 항목으로 확인했습니다. 남녀 중 한쪽에만 있거나 여성용이 스팀 사우나인 곳도 있으니, 사우나가 중요하면 각 호텔 상세의 대욕장 메모와 호텔 공식 안내를 함께 확인하세요.`;
  } else if (kind === 'parking') {
    kw = `${c.name} 무료 주차 호텔`; url = parkingUrl(c); sorted = [...hotels].sort(byRoom); imgName = `${c.slug}-free-parking`;
    intro = `${c.name} 비교 호텔 중 투숙객 주차가 무료인 ${n}곳입니다. 렌터카로 다니면 1박 주차비가 쌓이니, 방 크기와 함께 주차 조건을 비교해 보세요. 이 중 대욕장이 있는 곳은 ${baths}곳, 4인이 한 방에 묵을 수 있는 곳은 ${hotels.filter(h => h.pax4).length}곳입니다.`;
    guide = `무료 주차여도 대수가 정해져 있어 선착순인 곳이 많고, 높이 제한이나 기계식 주차장은 큰 차가 못 들어갈 수 있습니다. 각 호텔 상세의 주차 항목(대수·방식·높이 제한)을 보고, 체크인 전에 호텔에 한 번 더 확인하세요.`;
  } else {
    const near = nearOf(c, area), an = AREA_NOTES[`${c.slug}/${area}`] || {};
    kw = near ? `${near.label} 호텔` : an.kw || `${area} 호텔`; url = areaUrl(c, area); sorted = [...hotels].sort(byPopular); imgName = `${c.slug}-${c.areas[area]}`;
    intro = near ? `요코하마는 도쿄역에서 JR 열차로 30분 안팎인 가나가와현의 항구 도시로, 도쿄 일정과 묶어 하루 묵거나 도쿄 시내 숙소 대신 고를 수 있는 곳입니다. 요코하마역·미나토미라이·사쿠라기초·간나이 주변 호텔 ${n}곳의 기본 객실 면적과 대욕장 여부를 비교했습니다. 대욕장이 있는 곳은 ${baths}곳, 2인 기본 객실이 ${LARGE}㎡ 이상인 곳은 ${large}곳이며, 기본 객실 면적 중앙값은 ${med ?? '-'}㎡입니다.` : `${an.intro || `${c.name} ${area} 지역`} 호텔 ${n}곳의 기본 객실 면적과 대욕장 여부를 비교했습니다. 대욕장이 있는 곳은 ${baths}곳, 2인 기본 객실이 ${LARGE}㎡ 이상인 곳은 ${large}곳이며, 기본 객실 면적 중앙값은 ${med ?? '-'}㎡입니다.`;
    guide = near ? `${near.tax} 목록은 2인 기본 객실이 넓은 순이고, 대욕장이나 3·4인 객실로 좁히려면 ${c.name} 전체 비교 페이지의 필터를 쓰세요.` : `${area} 호텔은 목록 순서가 후보 선정 기준(인기순)입니다. 방이 넓은 곳을 먼저 보려면 ${c.name} 전체 비교 페이지에서 '방 넓은 순'으로 정렬해 보세요.`;
  }
  const ta = topAreas(c, hotels).join('/');
  const dcount = kind === 'pax' ? hotels.filter(h => paxGroup(h, pax) === 'dedicated').length : 0;
  const title = kind === 'pax' ? (pax === 3 ? `${kw} 추천 ${n}곳 - 트리플룸 ${dcount}곳·대욕장·${ta} 비교 (${month})` : `${kw} 추천 ${n}곳 - 침대 4개·화양실 ${dcount}곳·대욕장·${ta} 비교 (${month})`)
    : kind === 'family' ? `${kw}·호텔 추천 ${n}곳 - 3인·4인 객실·대욕장·아이 동반 비교 (${month})`
    : `${kw} 추천 ${n}곳 - 방 크기·대욕장 비교 (${month})`;
  const desc = kind === 'pax'
    ? `${c.name}에서 성인 ${pax}명이 한 방에 묵을 수 있는 숙소 ${n}곳. ${pax === 3 ? `트리플룸(침대 3개) ${dcount}곳과 트윈+엑스트라 베드` : `침대 4개·화양실 ${dcount}곳과 추가 침대 객실`}을 나눠 ${pax}인 객실 면적(㎡), 대욕장, ${ta.replace('/', '·')} 위치로 비교했습니다. ${month} 기준.`
    : kind === 'family'
    ? `${c.name} 가족 숙소·호텔 ${n}곳의 3인·4인 객실 면적, 침대 구성, 대욕장과 아이 동반 규칙을 비교하세요. 4인 가족이 한 방에 묵을 수 있는 곳 ${hotels.filter(h => h.pax4).length}곳 포함, ${month} 기준.`
    : `${kw} ${n}곳의 2인 기본 객실 면적(㎡)과 대욕장 여부를 한눈에 비교하세요. ${month} 호텔 공식 자료 기준, 넓은 방 순위와 지역별 위치까지 정리했습니다.`;
  const cc = CITY_COPY[c.slug] && CITY_COPY[c.slug].landing && CITY_COPY[c.slug].landing({c, kind, hotels, pax});
  if (cc) { intro = cc.intro || intro; guide = cc.guide || guide; }
  const top = sorted.find(h => num(h.minRoom2Pax));
  const ptop = kind === 'pax' && sorted.find(h => num(paxSize(h, pax)));
  const ded = kind === 'pax' ? sorted.filter(h => paxGroup(h, pax) === 'dedicated') : [];
  const a0 = topAreas(c, hotels, 1)[0];
  const faqs = kind === 'pax' ? [
    {q: pax === 3 ? `${c.name} 트리플룸(침대 3개)이 있는 숙소는 어디인가요?` : `${c.name}에서 침대 4개·화양실 객실이 있는 숙소는?`, a: ded.length ? `${ded.slice(0, 8).map(h => `${h.name}(${paxRoom(h, pax) || `${pax}인 객실`} ${paxSizeText(h, pax)})`).join(', ')}${ded.length > 8 ? ` 등 ${ded.length}곳` : ''}입니다.` : `이 목록에서 처음부터 ${pax}인용인 객실은 확인되지 않았고, 모두 기존 침대에 추가 침대를 넣는 방식입니다.`},
    {q: pax === 3 ? `${c.name} 트리플룸은 어떤 구조로 되어 있나요?` : `${c.name} 4인 객실은 어떤 구조인가요?`, a: `${n}곳 중 ${PAX_GROUPS(pax).map(([g, label]) => [label.replace(/ \(.*\)$/, ''), hotels.filter(h => paxGroup(h, pax) === g).length]).filter(x => x[1]).map(([l, k]) => `${l} ${k}곳`).join(', ')}입니다. ${pax === 3 ? '트리플룸은 싱글 침대 3개이거나 더블+싱글 구성이 많고, 트윈에 엑스트라 베드나 소파베드를 넣는 방은 침대 폭이 100~110cm라 셋이 쓰면 통로가 좁아집니다.' : '4인용 객실은 침대 4개나 화양실(다다미+침대)이 많고, 트리플·트윈에 추가 침대를 넣는 방은 짐을 펼 공간이 거의 없습니다.'}`},
    {q: `${c.name} ${pax}인 숙소에서 추가 인원은 어떻게 하나요? '기준 2인·최대 ${pax}인'은 무슨 뜻인가요?`, a: `일본 호텔은 객실마다 정원(定員)이 정해져 있어 정원이 2명인 방에 ${pax}명이 묵을 수 없습니다. '기준 2인·최대 ${pax}인'은 추가 침대나 소파베드로 ${pax}명까지 받는다는 뜻이고, 예약할 때 성인 ${pax}명으로 검색해야 그 플랜이 나옵니다. 미취학 아동은 침대를 같이 쓰면 무료인 호텔이 많지만 인원에는 넣어야 합니다.`},
    {q: `${c.name} ${pax}인 숙소에 아이와 함께 묵을 때 확인할 점이 있나요?`, a: `${kidsBathText(hotels)} 침대 폭이 좁은 추가 침대 객실보다 화양실·패밀리룸이 아이와 쓰기 편합니다.`},
    a0 && {q: `${c.name} ${a0} ${pax}인 숙소는 어디가 있나요?`, a: `${hotels.filter(h => h.area === a0).sort(byPaxGroup(pax)).slice(0, 5).map(h => `${h.name}(${paxRoom(h, pax) || `${pax}인 객실`} ${paxSizeText(h, pax)}, ${bathText(h)})`).join(', ')}입니다.`},
    {q: `${kw} 중 대욕장이 있는 곳은?`, a: baths ? `${sorted.filter(h => h.bath === true).map(h => h.name).join(', ')}입니다.` : '이 목록에는 대욕장이 확인된 호텔이 없습니다.'},
    pax === 4 && {q: `${c.name} 4인 숙소 중 넓은 방(40㎡ 이상)이나 화장실이 따로 있는 곳은?`, a: `화장실 개수는 따로 확인하지 않았습니다. 4인 객실이 40㎡ 이상인 곳은 ${hotels.filter(h => paxSize(h, 4) >= 40).map(h => `${h.name}(${paxSizeText(h, 4)})`).join(', ') || '없습니다'}${hotels.some(h => paxSize(h, 4) >= 40) ? '이며, 스위트·아파트형은 욕실과 화장실이 분리된 경우가 많으니 객실 설명을 확인하세요' : ''}.`},
    {q: `${pax}인 객실 면적은 어떤 기준인가요?`, a: (cc && cc.paxBasis) || `${c.added ? `일본 현지 예약 사이트의 성인 ${pax}명 검색 결과와 객실별 정원 표기로 확인한 객실` : `일본 현지 예약 사이트에서 성인 ${pax}명으로 검색했을 때 나오는 객실`} 중 가장 작은 방의 면적입니다. 추가 침대나 소파베드를 쓰는 객실이 포함될 수 있습니다.`},
    {q: `${c.name}에서 ${pax}인 객실이 없는 호텔은 어떻게 하나요?`, a: `${c.name} 비교 호텔 ${cityData.find(d => d.c === c).hotels.length}곳 중 ${pax}인 플랜이 확인된 곳은 ${n}곳입니다. 나머지는 2인 객실 2개로 나누어 예약하는 것이 일반적이며, 이때는 2인 기본 객실 면적을 비교하세요.`},
  ].filter(Boolean) : kind === 'family' ? [
    {q: `${c.name}에서 4인 가족이 한 방에 묵을 수 있는 숙소는?`, a: hotels.some(h => h.pax4) ? `${sorted.filter(h => h.pax4).slice(0, 8).map(h => `${h.name}(${paxRoom(h, 4) || '4인 객실'} ${paxSizeText(h, 4)})`).join(', ')}${hotels.filter(h => h.pax4).length > 8 ? ` 등 ${hotels.filter(h => h.pax4).length}곳` : ''}입니다.` : '이 목록에는 4인 객실이 확인된 곳이 없습니다.'},
    {q: `${c.name} 가족 숙소 중 대욕장이 있는 곳은?`, a: `${sorted.filter(h => h.bath === true).slice(0, 10).map(h => h.name).join(', ')}${hotels.filter(h => h.bath === true).length > 10 ? ' 등' : ''}입니다. ${kidsBathText(hotels)}`},
    {q: `${c.name}에서 5인·6인 가족은 어떻게 묵나요?`, a: '이 목록은 성인 3명·4명 기준으로 확인했습니다. 5인 이상은 4인 객실에 미취학 아동 침대 공유(添い寝)가 되는지 확인하거나, 커넥팅룸 또는 방 2개로 나누는 경우가 많습니다. 아파트형 숙소는 5~6인 객실이 있는 곳도 있으니 예약 화면에서 정원을 확인하세요.'},
    {q: '화양실(和洋室)은 어떤 방인가요?', a: '침대가 있는 양실 공간과 다다미가 깔린 화실 공간이 한 방에 있는 객실입니다. 아이가 다다미에서 자거나 놀 수 있어 가족 여행에 인기가 많고, 같은 인원이라도 트윈+추가 침대 방보다 바닥 공간이 넓습니다.'},
    {q: `${c.name} 가족 숙소는 어느 지역이 좋나요?`, a: `${topAreas(c, hotels, 4).map(a => `${a} ${hotels.filter(h => h.area === a).length}곳`).join(', ')}을 비교하고 있습니다. 공항·역 이동이 잦으면 큰 역 근처, 아이와 저녁 산책을 하려면 번화가 근처가 편합니다. 지역별 3인·4인 숙소 목록도 함께 보세요.`},
  ] : [
    top && {q: `${kw} 중 방이 가장 넓은 곳은 어디인가요?`, a: `이 목록에서 2인 기본 객실이 가장 넓은 곳은 ${top.name}(${top.minRoom2Pax}㎡, ${top.roomType})입니다. ${top.bath === true ? `대욕장도 있습니다(${top.bathLabel}).` : `대욕장 정보: ${bathText(top)}.`}`},
    {q: `${kw} 중 ${LARGE}㎡ 이상인 곳은 몇 곳인가요?`, a: `${n}곳 중 ${large}곳입니다${large ? `: ${sorted.filter(h => h.minRoom2Pax >= LARGE).slice(0, 6).map(h => `${h.name}(${h.minRoom2Pax}㎡)`).join(', ')}${large > 6 ? ' 등' : ''}.` : '.'}`},
    kind === 'parking' && {q: `${kw} 중 4인 가족이 한 방에 묵을 수 있는 곳은?`, a: hotels.some(h => h.pax4) ? `${hotels.filter(h => h.pax4).sort(byPax(4)).slice(0, 6).map(h => `${h.name}(${paxRoom(h, 4) || '4인 객실'} ${paxSizeText(h, 4)})`).join(', ')}${hotels.filter(h => h.pax4).length > 6 ? ' 등' : ''}입니다.` : '이 목록에는 4인 플랜이 확인된 호텔이 없습니다.'},
    !['bath', 'feature'].includes(kind) && {q: `${kw} 중 대욕장이 있는 곳은?`, a: baths ? `${sorted.filter(h => h.bath === true).map(h => h.name).join(', ')}입니다.` : '이 목록에는 대욕장이 확인된 호텔이 없습니다.'},
    kind === 'feature' && ['onsen', 'rotenburo', 'sauna'].filter(k => k !== feature).map(k => ({q: `${kw} 중 ${FEATURES[k].ko}도 있는 곳은?`, a: hotels.some(h => hasFeature(h, k)) ? `${sorted.filter(h => hasFeature(h, k)).map(h => h.name).join(', ')}입니다.` : `이 목록에는 ${jo(FEATURES[k].ko, '이', '가')} 확인된 호텔이 없습니다.`})),
    {q: '기본 객실 면적은 어떤 기준인가요?', a: '2인이 투숙할 수 있는 기본 객실 중 호텔 공식 자료 등으로 확인된 가장 작은 방의 면적입니다. 상위 객실은 더 넓을 수 있습니다.'},
    ['bath', 'feature'].includes(kind) && {q: `${kw} 중 3인·4인이 한 방에 묵을 수 있는 곳은?`, a: `${n}곳 중 3인 플랜이 있는 곳은 ${hotels.filter(h => h.pax3).length}곳, 4인은 ${hotels.filter(h => h.pax4).length}곳입니다${hotels.some(h => h.pax3) ? `. 3인 객실이 넓은 순으로 ${[...hotels].filter(h => h.pax3).sort(byPax(3)).slice(0, 5).map(h => `${h.name}(${paxSizeText(h, 3)})`).join(', ')}${hotels.filter(h => h.pax3).length > 5 ? ' 등' : ''}` : ''}.`},
    ['bath', 'feature'].includes(kind) && {q: '대욕장은 어떻게 이용하나요? 옷·수건·문신은요?', a: BATH_HOWTO},
    ['bath', 'feature'].includes(kind) && {q: '아기나 아이와 같이 대욕장에 들어갈 수 있나요?', a: kidsBathText(hotels)},
    ['bath', 'feature'].includes(kind) && {q: `${kw} 중 대욕장이 유료이거나 일부 객실만 쓸 수 있는 곳은?`, a: hotels.some(h => /유료|전용|회원/.test(h.bathLabel || '')) ? `${hotels.filter(h => /유료|전용|회원/.test(h.bathLabel || '')).map(h => `${h.name}(${h.bathLabel})`).join(', ')}입니다. 나머지는 투숙객이 무료로 이용합니다.` : '이 목록의 대욕장은 모두 투숙객이 무료로 이용합니다.'},
  ].flat().filter(Boolean);
  const img = card(imgName, {title: `${kw} ${n}곳`, sub: `방 크기·대욕장 비교 · ${month} 기준`});
  const trail = [{name: '홈', url: `${BASE}/`}, {name: `${c.name} 호텔`, url: cityUrl(c)}, {name: kw, url}];
  const related = landingLinks[c.slug].filter(l => l.url !== url);
  const body = `    ${crumbs(trail)}
    <section class="seo-intro">
      <p class="eyebrow">${c.en} HOTEL GUIDE</p>
      <h1>${esc(kw)} 추천 ${n}곳</h1>
      <p class="lead">${esc(intro)}</p>
      <p class="updated">정보 확인 ${esc(updated)} · 호텔 공식 자료 우선</p>
    </section>
    <section aria-labelledby="listTitle"><h2 id="listTitle">${esc(kw)} ${kind === 'area' ? '목록' : kind === 'pax' ? '객실 유형별 목록' : kind === 'family' ? '인원별 목록' : ['bath', 'feature'].includes(kind) ? '후기 언급 많은 순' : '방 넓은 순'}</h2>${kind === 'pax' ? groupedCards(sorted, pax) : kind === 'family' ? `${sorted.some(h => h.pax4) ? `<h3 class="group-title">4인 가족이 한 방에 <small>${sorted.filter(h => h.pax4).length}곳</small></h3>${hotelCards(sorted.filter(h => h.pax4), 4)}` : ''}${sorted.some(h => !h.pax4) ? `<h3 class="group-title">3인 가족까지 <small>${sorted.filter(h => !h.pax4).length}곳</small></h3>${hotelCards(sorted.filter(h => !h.pax4), 3)}` : ''}` : hotelCards(sorted, 2)}</section>
    ${kind === 'pax' ? areaSections(c, sorted, pax) : kind === 'family' ? areaSections(c, sorted.filter(h => h.pax4), 4) : ''}
    <section class="seo-guide"><h2>${esc(kw)} 고를 때 확인할 점</h2><p>${esc(guide)}</p><p><a href="${cityUrl(c)}">${esc(c.name)} 호텔 ${cityData.find(d => d.c === c).hotels.length}곳 전체 비교 · 필터로 직접 찾기 →</a></p>${kind === 'parking' ? driveHtml(c, kind) : ''}</section>
    ${faqHtml(faqs)}
    <section class="related"><h2>${esc(c.name)} 호텔 더 보기</h2><ul>${related.map(l => `<li><a href="${l.url}">${esc(l.label)} <small>${l.count}곳</small></a></li>`).join('')}</ul></section>`;
  const head = headTags({title, desc, url, image: img, updated, jsonld: [webPageLd(title, desc, url, updated), crumbLd(trail), itemListLd(kw, sorted), faqLd(faqs)]});
  write(url.slice(1) + 'index.html', shell({head, current: c.slug, body, cities: c.added ? CITIES : CITIES.filter(x => !x.added)}));
  pages.push({url, title, desc, updated});
}

// ---------- hotel pages ----------
// 호텔 상세 보강(현지 예약 사이트 시설 정보 기반): 역 도보 시간, 객실 구성, 대욕장 시간·규칙, 비품, 가까운 호텔 거리.
const accessText = d => (d && d.access || []).map(a => num(a.car) ? `${a.station}에서 차로 약 ${a.car}분` : `${a.station} ${a.min === 0 ? '직결' : `도보 ${a.min}분`}`).join(' · ');
const byCar = d => Boolean(d && d.access && d.access.length && d.access.every(a => num(a.car)));
// 주차(렌터카 도시용): details.parking이 객체일 때만 목록·상세에 요금까지 보여 준다. 다른 도시의 true/false 값은 기존 표시 그대로.
const parkObj = h => h.details && h.details.parking && typeof h.details.parking === 'object' ? h.details.parking : null;
const yen = n => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}엔`;
const parkShort = p => !p ? '' : p.available === false ? '주차장 없음' : p.free ? '무료 주차' : num(p.feePerNight) ? `주차 1박 ${yen(p.feePerNight)}` : '주차 가능(요금 확인)';
const parkLong = p => p.available === false ? ['호텔 주차장 없음', p.note].filter(Boolean).join(' · ')
  : [p.free ? '투숙객 무료' : num(p.feePerNight) ? `1박 ${yen(p.feePerNight)}` : '요금 확인 중', num(p.spaces) && `${p.spaces}대`, p.type, p.heightLimit && `높이 제한 ${p.heightLimit}`, p.reservation, p.note].filter(Boolean).join(' · ');
const distM = (a, b) => { if (!a.location || !b.location) return Infinity; const R = 6371000, rad = x => x * Math.PI / 180; const dLat = rad(b.location.lat - a.location.lat), dLng = rad(b.location.lng - a.location.lng); const q = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.location.lat)) * Math.cos(rad(b.location.lat)) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); };
const distText = m => m < 1000 ? `약 ${Math.max(50, Math.round(m / 50) * 50)}m` : `약 ${(m / 1000).toFixed(1)}km`;
function detailHtml(h, c, cityHotels) {
  const d = h.details || {};
  const rows = [];
  if (d.access && d.access.length) rows.push([byCar(d) ? '공항에서' : '가까운 역', accessText(d)]);
  if (d.rooms && d.rooms.total) rows.push(['전체 객실 수', `${d.rooms.total}실${d.rooms.japanese ? ` (화실 ${d.rooms.japanese}실 포함)` : ''}${d.rooms.japaneseWestern ? ` (화양실 ${d.rooms.japaneseWestern}실 포함)` : ''}`]);
  if (bathStatus(h) === 'yes' && h.bathFeatures) rows.push(['대욕장 시설', featureText(h)]);
  if (d.conbini) rows.push(['편의점', '도보 5분 이내']);
  if (parkObj(h)) rows.push(['주차장', parkLong(parkObj(h))]);
  else if (d.parking !== undefined) rows.push(['주차장', d.parking ? '있음(조건은 호텔에 확인)' : '없음']);
  const mix = d.roomMix && d.roomMix.length ? `<h3>${esc(h.name)} 객실 구성</h3><table class="room-table"><thead><tr><th>객실 타입</th><th>객실 수</th><th>면적</th></tr></thead><tbody>${d.roomMix.map(r => `<tr><td>${esc(r.type)}</td><td data-label="객실 수">${num(r.count) ? `${r.count}실` : '-'}</td><td data-label="면적">${r.size ? esc(r.size) + '㎡' : '-'}</td></tr>`).join('')}</tbody></table><p class="room-note">호텔 전체 객실을 타입별로 나눈 수입니다. ${(() => { const top = d.roomMix.filter(r => num(r.count)).sort((a, b) => b.count - a.count)[0]; return top ? `가장 많은 타입은 ${top.type}(${top.count}실)이라, 이 타입이 기본 객실로 배정되는 경우가 많습니다.` : ''; })()}</p>` : '';
  const bath = h.bath === true && (d.bathHours || d.bathRules) ? `<h2>${esc(h.name)} 대욕장 이용 시간과 규칙</h2>${d.bathHours ? `<p><b>이용 시간</b> ${d.bathHours.map(esc).join(', ')}</p>` : ''}${d.bathRules && d.bathRules.length ? `<ul class="rule-list">${d.bathRules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}<p class="room-note">${esc(h.bathLabel)} · 시간과 규칙은 계절·공사로 바뀔 수 있으니 체크인 때 안내문을 확인하세요.</p>` : '';
  const am = d.amenities && (d.amenities.yes.length || d.amenities.no.length) ? `<h2>${esc(h.name)} 객실 비품</h2>${d.amenities.yes.length ? `<p><b>있음</b> ${d.amenities.yes.map(esc).join(', ')}</p>` : ''}${d.amenities.no.length ? `<p><b>없음</b> ${d.amenities.no.map(esc).join(', ')}${d.amenities.no.includes('잠옷') ? ' · 잠옷은 챙기세요' : ''}</p>` : ''}` : '';
  const near = cityHotels.filter(x => x !== h).map(x => [x, distM(h, x)]).filter(x => x[1] < 2500).sort((a, b) => a[1] - b[1]).slice(0, 5);
  const mapHotels = [h, ...near.map(x => x[0])].filter(x => x.location && num(x.location.lat) && num(x.location.lng));
  const mapData = mapHotels.map(x => ({name: x.name, lat: x.location.lat, lng: x.location.lng, n: near.findIndex(([y]) => y === x) + 1, slug: hotelSlug(x)}));
  const nearHtml = near.length ? `<section class="nearby-hotels"><h2>가까운 호텔</h2>${mapData.length ? `<div class="hotel-near-map" data-map="${esc(JSON.stringify(mapData))}" aria-label="가까운 호텔 지도"></div>` : ''}<ul class="near-list">${near.map(([x, m], i) => `<li><i class="near-no" aria-hidden="true">${i + 1}</i><a class="near-name" href="${hotelUrl(x)}">${esc(x.name)}</a><span>${distText(m)} · ${esc(sizeText(x))}${bathStatus(x) === 'yes' ? ' · ♨' : ''}</span>${tripLink(x, 'hotel-near')}</li>`).join('')}</ul></section>` : '';
  return { facts: rows.length ? `<h2>${esc(h.name)} 위치와 객실 정보</h2><dl class="fact-table">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${mix}` : mix, bath, am, nearHtml };
}
function hotelPage(h, c, cityHotels) {
  const updated = h.verifiedAt || maxDate(cityHotels);
  const s = bathStatus(h);
  const sized = cityHotels.filter(x => num(x.minRoom2Pax)).sort(byRoom);
  const rank = sized.indexOf(h) + 1;
  const med = median(cityHotels.map(x => x.minRoom2Pax));
  const areaHotels = cityHotels.filter(x => x.area === h.area);
  const areaRank = areaHotels.filter(x => num(x.minRoom2Pax)).sort(byRoom).indexOf(h) + 1;
  // 검색어에 붙는 객실 타입 단어(트윈·더블·트리플·화양실 등)를 제목·H1·설명에 넣는다. 호텔명+객실타입 검색이 목록 페이지 대신 이 페이지로 오게 하기 위함.
  const roomWords = [...new Set([h.roomType, h.roomType3Pax, h.roomType4Pax].filter(Boolean).flatMap(t => t.match(/세미더블|더블|트윈|트리플|화양실|패밀리|스위트|싱글|퀸|킹|4베드|포스/g) || []))];
  const roomWordText = roomWords.length ? roomWords.join('·') : '객실';
  const kw = `${h.name} 방 크기`;
  // 새 도시에서 대욕장이 없거나 확인 못 한 호텔은 제목과 H1에 '대욕장'을 넣지 않는다.
  const title = `${h.name} ${roomWordText} 방 크기 ${sizeText(h)}${c.added && s !== 'yes' ? '' : ` · ${bathText(h)}`} | ${placeOf(c, h.area)} 호텔`;
  const desc = `${h.details && h.details.access && h.details.access.length ? `${accessText(h.details).split(' · ')[0]}. ` : ''}${h.name}의 2인 기본 객실은 ${baseRoom(h)}${sizeText(h)}입니다(${roomFeel(h.minRoom2Pax)}).${h.pax3 ? ` 3인은 ${paxRoom(h, 3) || '3인 객실'} ${paxSizeText(h, 3)}${h.pax4 ? `, 4인은 ${paxRoom(h, 4) || '4인 객실'} ${paxSizeText(h, 4)}` : ''}.` : ''} ${s === 'yes' ? `대욕장: ${h.bathLabel}.` : `${bathText(h)}.`} ${placeOf(c, h.area)} 호텔 ${areaHotels.length}곳과 방 크기를 비교해 보세요.${h.aliases && h.aliases.length ? ` (${h.aliases.join(', ')}로도 검색)` : ''}`;
  // 머리 요약: 목록·표에 없는 비교만 짧게 적는다.
  const summary = [];
  if (num(h.minRoom2Pax)) {
    const gap = med == null ? 0 : Math.round((h.minRoom2Pax - med) * 10) / 10;
    const cityPart = med == null ? '' : gap === 0 ? `${c.name} 호텔 중앙값과 같` : Math.abs(gap) < 0.5 ? `${c.name} 호텔 중앙값(${med}㎡)과 비슷하` : `${c.name} 호텔 중앙값(${med}㎡)보다 ${Math.abs(gap)}㎡ ${gap > 0 ? '넓' : '좁'}`;
    const areaPart = areaHotels.length > 1 && areaRank ? `${h.area} ${areaHotels.length}곳 중 ${areaRank}번째로 넓어요` : '';
    summary.push(`2인 기본 객실은 ${baseRoom(h)}${sizeText(h)}예요.`);
    if (cityPart || areaPart) summary.push(`${cityPart ? cityPart + (areaPart ? '고, ' : gap > 0 ? '어요' : '아요') : ''}${areaPart}.`.replace('비슷하어요', '비슷해요').replace('비슷하아요', '비슷해요'));
  } else summary.push('기본 객실 면적은 아직 공식 자료로 확인 중이에요.');
  const paxLine = n => `${n}인은 ${paxRoom(h, n) || `${n}인 객실`}${num(paxSize(h, n)) ? ` ${paxSize(h, n)}㎡` : ''}`;
  const paxCheck = h.paxVerifiedAt ? ` (${c.added && isOfficial(h.paxSourceUrl) ? '호텔 공식 안내' : '현지 예약 사이트'} ${h.paxVerifiedAt} 확인)` : '';
  if (h.pax3 && h.pax4) summary.push(`${paxLine(3)}, ${paxLine(4)}에 묵을 수 있어요${paxCheck}.`);
  else if (h.pax3 || h.pax4) summary.push(`${paxLine(h.pax3 ? 3 : 4)}에 묵을 수 있어요${paxCheck}.${h[h.pax3 ? 'pax4' : 'pax3'] === false ? ` ${h.pax3 ? 4 : 3}인 플랜은 없어요.` : ''}`);
  else if (h.pax3 === false && h.pax4 === false) summary.push(`3인이나 4인이 한 방에 묵는 플랜은 없어요${paxCheck}.`);
  const memo = isBoilerplate(h.reviewNote) ? '' : h.reviewNote;
  const summaryText = summary.join(' ');
  const dx = detailHtml(h, c, cityHotels) || {};
  const similar = cityHotels.filter(x => x !== h && num(x.minRoom2Pax) && num(h.minRoom2Pax) && Math.abs(x.minRoom2Pax - h.minRoom2Pax) <= 2.5).sort(byRoom).slice(0, 6);
  const neighbours = areaHotels.filter(x => x !== h).sort(byRoom).slice(0, 6);
  const faqs = [
    {q: `${h.name} 방 크기는 몇 ㎡인가요?`, a: num(h.minRoom2Pax) ? `2인 기본 객실${baseRoom(h) ? `(${h.roomType})` : ''} 기준 ${h.minRoom2Pax}㎡입니다. 상위 객실은 더 넓을 수 있습니다.` : '기본 객실 면적은 확인 중입니다.'},
    {q: `${h.name}에 대욕장이 있나요?`, a: s === 'yes' ? `네, 있습니다(${h.bathLabel}).` : s === 'no' ? '대욕장은 없습니다.' : '대욕장 여부는 확인 중입니다.'},
    s === 'yes' && h.bathFeatures && {q: `${h.name} 대욕장에 온천이나 노천탕, 사우나가 있나요?`, a: `${featureText(h)}입니다.`},
    {q: `${jo(h.name, '은', '는')} 어느 지역에 있나요?`, a: `${placeOf(c, h.area)} 지역에 있습니다. 같은 지역 호텔 ${areaHotels.length}곳과 비교할 수 있습니다.${nearOf(c, h.area) ? ` ${nearOf(c, h.area).tax}` : ''}`},
    (h.pax3 !== undefined || h.pax4 !== undefined) && {q: `${h.name}에 3명이나 4명이 한 방에 묵을 수 있나요?`, a: paxAnswer(h)},
    {q: `${h.name} 객실 유형은 어떤 차이가 있나요?`, a: `2인 기본 객실은 ${baseRoom(h)}${sizeText(h)}입니다.${paxDiff(h)} 상위 객실은 더 넓고, 요금 차이와 침대 구성은 예약 화면에서 확인하세요.`},
    h.details && h.details.access && h.details.access.length && {q: byCar(h.details) ? `${jo(h.name, '은', '는')} 공항에서 얼마나 걸리나요?` : `${h.name}에서 가장 가까운 역은 어디인가요?`, a: `${accessText(h.details)}입니다.${h.details.conbini ? ' 도보 5분 안에 편의점도 있습니다.' : ''}`},
    h.details && h.details.parking !== undefined && {q: `${h.name} 주차장이 있나요? 주차비는 얼마인가요?`, a: parkObj(h) ? (parkObj(h).available === false ? `호텔 전용 주차장은 없습니다.${parkObj(h).note ? ` ${parkObj(h).note}.` : ' 렌터카라면 주변 유료 주차장을 이용해야 합니다.'}` : `있습니다. ${parkLong(parkObj(h))}입니다. 요금과 대수는 바뀔 수 있으니 예약 전에 호텔 안내를 확인하세요.`.replace('..', '.')) : (h.details.parking ? '주차장이 있습니다. 요금과 이용 조건은 호텔에 확인하세요.' : '호텔 전용 주차장은 없습니다.')},
    h.details && h.details.amenities && h.details.amenities.yes.length && {q: `${h.name}에 잠옷이나 칫솔 같은 비품이 있나요?`, a: `객실 비품으로 ${jo(h.details.amenities.yes.slice(0, 8).join(', ') + (h.details.amenities.yes.length > 8 ? ' 등' : ''), '이', '가')} 있습니다.${h.details.amenities.no.length ? ` ${jo(h.details.amenities.no.join(', '), '은', '는')} 없습니다.` : ''}`},
    h.details && h.details.rooms && h.details.rooms.total && {q: `${jo(h.name, '은', '는')} 객실이 몇 개인가요?`, a: `전체 ${h.details.rooms.total}실입니다${h.details.roomMix && h.details.roomMix.length ? `: ${h.details.roomMix.map(r => `${r.type}${num(r.count) ? ` ${r.count}실` : ''}${r.size ? `(${r.size}㎡)` : ''}`).join(', ')}` : ''}.`},
    s === 'yes' && {q: `${h.name} 대욕장 이용 시간과 조건은?`, a: `${/유료|전용|회원|세 이상/.test(h.bathLabel || '') ? `이 호텔은 '${h.bathLabel}' 조건이 있습니다. ` : '투숙객은 무료로 이용합니다. '}${h.details && h.details.bathHours ? `이용 시간은 ${h.details.bathHours.join(', ')}입니다.${h.details.bathRules && h.details.bathRules.length ? ` ${h.details.bathRules.join(', ')}.` : ''}` : '일본 도심 호텔 대욕장은 보통 15시부터 다음 날 10시 전후까지 열고 심야 청소 시간에는 닫으며, 문신이 있으면 입장이 제한될 수 있습니다.'} 시간은 바뀔 수 있으니 체크인 때 안내문을 확인하세요.`},
    h.community && {q: `${h.name}${h.community.scope ? "" : " 대욕장"}, 한국 여행자 후기에서 많이 언급되나요?`, a: `${comBasis(h)} 중 ${h.community.mentions}${comUnit(h)}이 ${comWhat(h)}을 언급해, ${c.name} ${comScope(h)} 중 ${h.community.rank}위입니다.${h.community.summary ? ` 자주 나온 평가는 '${h.community.summary}'입니다.` : ''}`},
  ].filter(Boolean);
  const img = card(`hotel-${hotelSlug(h)}`, {title: h.name, sub: `${placeOf(c, h.area)} · ${h.roomType}`, big: sizeText(h), bath: s === 'yes' ? '♨ 대욕장 있음' : bathText(h), isHotel: true});
  const url = hotelUrl(h);
  const hasArea = areaHotels.length >= MIN_LIST && c.areas[h.area];
  const accessFact = h.details && h.details.access && h.details.access.length && !byCar(h.details) ? `${h.details.access[0].station} ${h.details.access[0].min === 0 ? '직결' : `도보 ${h.details.access[0].min}분`}` : '';
  const trail = [{name: '홈', url: `${BASE}/`}, {name: `${c.name} 호텔`, url: cityUrl(c)}, ...(hasArea ? [{name: `${h.area} 호텔`, url: areaUrl(c, h.area)}] : []), {name: h.name, url}];
  const hotelLd = {'@context': 'https://schema.org', '@type': 'Hotel', name: h.name, ...(h.aliases && h.aliases.length ? {alternateName: h.aliases} : {}), url: abs(url), image: abs(img),
    address: {'@type': 'PostalAddress', addressLocality: nearOf(c, h.area) ? h.area : `${placeOf(c, h.area)}`, addressCountry: 'JP'},
    ...(h.location ? {geo: {'@type': 'GeoCoordinates', latitude: h.location.lat, longitude: h.location.lng}} : {}),
    ...(s !== 'unknown' ? {amenityFeature: [{'@type': 'LocationFeatureSpecification', name: '대욕장', value: s === 'yes'}, ...(s === 'yes' && h.bathFeatures ? ['onsen', 'rotenburo', 'sauna'].map(k => ({'@type': 'LocationFeatureSpecification', name: FEATURES[k].ko, value: Boolean(h.bathFeatures[k])})) : [])]} : {}),
    ...(num(h.minRoom2Pax) ? {containsPlace: [2, 3, 4].filter(n => num(paxSize(h, n)) && (n === 2 || h[`pax${n}`])).map(n => ({'@type': 'HotelRoom', name: paxRoom(h, n) || `${n}인 객실`, occupancy: {'@type': 'QuantitativeValue', value: n}, floorSize: {'@type': 'QuantitativeValue', value: paxSize(h, n), unitCode: 'MTK'}}))} : {})};
  const mini = list => `<ul class="mini-list">${list.map(x => `<li><a href="${hotelUrl(x)}">${esc(x.name)}</a> <span>${esc(sizeText(x))} · ${esc(bathText(x))}</span></li>`).join('')}</ul>`;
  const relatedHtml = (neighbours.length || similar.length) ? `<section class="related hotel-related"><h2>같은 지역·비슷한 크기 호텔</h2>${neighbours.length ? `<h3>같은 지역</h3>${mini(neighbours)}${hasArea ? `<p><a href="${areaUrl(c, h.area)}">${esc(h.area)} 호텔 ${areaHotels.length}곳 전체 보기 →</a></p>` : ''}` : ''}${similar.length ? `<h3>비슷한 크기</h3>${mini(similar)}` : ''}</section>` : '';
  const hotelBar = `<div class="hotel-bar" hidden><span><b>${esc(h.name)}</b><small>${esc(sizeText(h))}</small></span>${tripLink(h, 'hotel-sticky')}</div>`;
  const body = `    ${crumbs(trail)}
    <article class="hotel-page">
      <h1>${esc(h.name)} 방 크기 · ${esc(roomWordText)}${c.added && s !== 'yes' ? '' : ' · 대욕장'}</h1>
      <div class="hotel-facts"><div><span>기본 객실</span><strong>${esc(sizeText(h))}</strong><small>${esc(roomFeel(h.minRoom2Pax))}</small></div><div><span>대욕장</span><strong class="bath-${s}">${s === 'yes' ? '♨ 있음' : s === 'no' ? '없음' : '확인 필요'}</strong><small>${esc(s === 'yes' ? h.bathLabel : '')}</small></div><div><span>${accessFact ? '가까운 역' : '지역'}</span><strong class="fact-place">${accessFact ? accessFact.split(/ (?=도보|직결)/).map(t => `<span>${esc(t)}</span>`).join(' ') : esc(h.area)}</strong><small>${esc(accessFact ? h.area : c.name)}</small></div></div>
      <div class="hotel-cta">${tripLink(h, 'hotel-top')}${naverLink(h)}${num(h.minRoom2Pax) ? `<a class="simulation-link" href="${BASE}/simulator.html?area=${h.minRoom2Pax}">방 크기 3D로 보기</a>` : ''}</div>
      <p class="hotel-text">${memo ? `<b>${esc(memo)}</b><br>` : ''}${esc(summaryText)}</p>
      <h2>${esc(h.name)} 객실 타입별 크기</h2>
      <table class="room-table"><thead><tr><th>투숙 인원</th><th>객실 타입</th><th>면적</th><th>메모</th></tr></thead><tbody>
        <tr><td>2인</td><td data-label="객실">${esc(h.roomType)}</td><td data-label="면적">${esc(sizeText(h))}</td><td data-label="메모">${esc(roomFeel(h.minRoom2Pax))}</td></tr>
        <tr><td>3인</td><td data-label="객실">${esc(h.pax3 ? paxRoom(h, 3) || '3인 객실' : h.pax3 === false ? '3인 플랜 없음' : '미확인')}</td><td data-label="면적">${esc(h.pax3 ? paxSizeText(h, 3) : '-')}</td><td data-label="메모">${esc(h.pax3 ? (/트윈|더블|퀸|킹/.test(paxRoom(h, 3) || '') ? '기존 침대에 추가 침대·소파베드' : '처음부터 3인 기준 객실') : '2인 객실 2개로 나누어 예약')}</td></tr>
        <tr><td>4인</td><td data-label="객실">${esc(h.pax4 ? paxRoom(h, 4) || '4인 객실' : h.pax4 === false ? '4인 플랜 없음' : '미확인')}</td><td data-label="면적">${esc(h.pax4 ? paxSizeText(h, 4) : '-')}</td><td data-label="메모">${esc(h.pax4 ? (/화양실|패밀리|스위트/.test(paxRoom(h, 4) || '') ? '가족 단위에 맞는 넓은 객실' : '4인 기준 객실') : '2인 객실 2개로 나누어 예약')}</td></tr>
      </tbody></table>
      <div class="hotel-cta table-cta">${tripLink(h, 'hotel-table', '이 호텔 가격 보기')}</div>
      <p class="room-note">${esc(roomWords.length ? `${roomWords.join(', ')} 객실이 확인됐습니다. ` : '')}면적은 각 인원으로 예약할 수 있는 객실 중 가장 작은 방 기준이며, 같은 타입이라도 층·전망에 따라 면적이 다를 수 있습니다. <a href="${BASE}/guide/room-terms/">더블·퀸·트윈·엑스트라 베드 뜻 보기 →</a></p>
      <p class="source-line">${sourceLine(h)}</p>
      ${dx.facts || ''}
      ${dx.bath || ''}
      ${dx.am || ''}
      <h2>확인한 정보</h2>
      <dl class="fact-table">${h.community ? `<div><dt>후기 언급</dt><dd>${h.community.mentions}건 · ${esc(c.name)} ${esc(comScope(h))} 중 ${h.community.rank}위 (${esc(comWhen(h))}, ${esc(h.community.checkedAt)} 집계)${esc(comSummary(h))}</dd></div>` : ''}${h.aliases && h.aliases.length ? `<div><dt>다른 표기</dt><dd>${esc(h.aliases.join(', '))}</dd></div>` : ''}<div><dt>확인 근거</dt><dd>${esc(h.verification)}</dd></div><div><dt>정보 확인일</dt><dd>${esc(h.verifiedAt)}</dd></div></dl>
      ${h.reviewSourceUrl ? `<p class="sources"><a href="${esc(reviewUrl(h))}" data-track="${esc(h.name)} (후기)" target="_blank" rel="sponsored nofollow noopener">트립닷컴 후기 ↗</a></p>` : ''}
    </article>
    ${dx.nearHtml || ''}
    ${relatedHtml}
    ${faqHtml(faqs)}
    <section class="related"><h2>${esc(c.name)} 호텔 더 보기</h2><ul>${landingLinks[c.slug].map(l => `<li><a href="${l.url}">${esc(l.label)} <small>${l.count}곳</small></a></li>`).join('')}</ul></section>
    ${hotelBar}`;
  const head = headTags({title, desc, url, image: img, updated, jsonld: [webPageLd(title, desc, url, updated), crumbLd(trail), hotelLd, faqLd(faqs)]});
  write(url.slice(1) + 'index.html', shell({head, current: c.slug, body, hotel: true, naver: Boolean(h.naverUrl)}));
  pages.push({url, title, desc, updated});
}

// ---------- existing interactive pages: prerender list + SEO head/content ----------
function replaceBetween(html, start, end, content, fallback) {
  if (html.includes(start)) return html.slice(0, html.indexOf(start) + start.length) + content + html.slice(html.indexOf(end));
  return fallback(html, start + content + end);
}
function prerenderList(c, hotels, html) {
  const results = {innerHTML: ''}, count = {textContent: ''};
  const renderer = fs.readFileSync(path.join(root, 'assets/site.js'), 'utf8');
  const ctx = vm.createContext({window: {NMNR_HOTELS: hotels}, document: {querySelector: s => s === '#results' ? results : s === '#count' ? count : null, dispatchEvent() {}}, Event: class {}, URL});
  vm.runInContext(renderer.slice(0, renderer.indexOf('function sync()')) + '\nrender();', ctx);
  html = replaceBetween(html, '<!-- hotel-list:start -->', '<!-- hotel-list:end -->', results.innerHTML, (h, block) => h.replace('<div id="results"></div>', `<div id="results">${block}</div>`));
  html = html.replace(/(<p id="count"[^>]*>)[^<]*(<\/p>)/, '$1' + count.textContent + '$2');
  html = html.replace(/(<span id="total">)[^<]*(<\/span>)/, `$1${hotels.length}곳$2`);
  html = html.replace('<noscript><p>호텔 목록과 필터를 보려면 브라우저에서 JavaScript를 켜주세요.</p></noscript>', '<noscript><p>전체 호텔 정보는 목록에서 확인할 수 있습니다. 조건 필터와 시뮬레이션을 사용하려면 JavaScript를 켜주세요.</p></noscript>');
  return html;
}
function cityPage(c, hotels) {
  const file = path.join(root, c.file);
  let html = fs.readFileSync(file, 'utf8');
  const updated = maxDate(hotels), month = monthLabel(updated), n = hotels.length;
  const baths = hotels.filter(h => h.bath === true), large = hotels.filter(h => h.minRoom2Pax >= LARGE);
  const url = cityUrl(c);
  const cp = CITY_COPY[c.slug] && CITY_COPY[c.slug].city ? CITY_COPY[c.slug].city({c, hotels, month}) : {};
  const title = cp.title || `${c.name} 호텔 추천 ${n}곳 - 방 크기·대욕장 비교 (${month})`;
  const desc = cp.desc || `${c.name} 호텔 ${n}곳의 2인 기본 객실 면적과 대욕장을 비교하세요. 대욕장 호텔 ${baths.length}곳, ${LARGE}㎡ 이상 넓은 호텔 ${large.length}곳을 지역·방 크기 조건으로 바로 찾을 수 있습니다.`;
  const widest = [...hotels].sort(byRoom).slice(0, 5);
  const faqs = [
    {q: `${c.name}에서 방이 넓은 호텔은 어디인가요?`, a: `2인 기본 객실 기준으로 ${widest.map(h => `${h.name}(${sizeText(h)})`).join(', ')} 순으로 넓습니다.`},
    {q: `${c.name} 대욕장 호텔은 몇 곳인가요?`, a: `비교 중인 ${n}곳 중 ${baths.length}곳에서 대욕장(온천·스파 포함)을 확인했습니다.${cp.bathExtra || ''}`},
    ...(cp.faqs || []),
    ...(hotels.some(h => h.community) ? [{q: `${c.name}에서 한국 여행자가 많이 찾는 대욕장 호텔은?`, a: `${comBasis(hotels.find(h => h.community))} 언급 수 기준으로 ${hotels.filter(h => h.community && h.bath === true).sort(byCommunity).slice(0, 5).map(h => `${h.name}(${h.community.mentions}${comUnit(h)})`).join(', ')} 순입니다. 대욕장 호텔 페이지는 이 순서로 정렬되어 있습니다.`}] : []),
    {q: `${c.name}에서 3명이 한 방에 묵을 수 있는 호텔은?`, a: `${n}곳 중 ${hotels.filter(h => h.pax3).length}곳에 3인 플랜이 있습니다${hotels.some(h => h.pax3) ? `: ${[...hotels.filter(h => h.pax3)].sort(byPax(3)).slice(0, 5).map(h => `${h.name}(${paxSizeText(h, 3)})`).join(', ')} 등` : ''}. 자세한 목록은 '${c.name} ${PAX[3].kw}' 페이지에서 볼 수 있습니다.`},
    {q: `${c.name} 대욕장 호텔 중 3인·4인이 한 방에 묵을 수 있는 곳은?`, a: `대욕장 호텔 ${baths.length}곳 중 3인 플랜이 있는 곳은 ${baths.filter(h => h.pax3).length}곳, 4인은 ${baths.filter(h => h.pax4).length}곳입니다${baths.some(h => h.pax4) ? `. 4인까지 되는 곳: ${baths.filter(h => h.pax4).sort(byPax(4)).slice(0, 5).map(h => `${h.name}(${paxSizeText(h, 4)})`).join(', ')}${baths.filter(h => h.pax4).length > 5 ? ' 등' : ''}` : ''}. 도시 페이지에서 '투숙 인원'과 '대욕장' 필터를 같이 켜면 바로 추릴 수 있습니다.`},
    {q: `${c.name} 호텔 대욕장은 어떻게 이용하나요? 준비물이 있나요?`, a: BATH_HOWTO},
    {q: `${c.name} 호텔 숙박세는 얼마인가요?`, a: TAX[c.slug] || '숙박세는 예약 화면의 세금 안내에서 확인하세요.'},
    ...(hotels.some(parkObj) ? [{q: `${c.name}에서 주차 무료인 호텔은? 렌터카 주차비는 얼마인가요?`, a: (() => { const P = hotels.filter(parkObj), free = P.filter(h => parkObj(h).free && parkObj(h).available !== false), paid = P.filter(h => num(parkObj(h).feePerNight)).sort((a, b) => parkObj(a).feePerNight - parkObj(b).feePerNight), none = P.filter(h => parkObj(h).available === false); return `비교 중인 ${n}곳 중 투숙객 무료 주차는 ${free.length}곳${free.length ? `(${free.slice(0, 6).map(h => h.name).join(', ')}${free.length > 6 ? ' 등' : ''})` : ''}입니다.${paid.length ? ` 유료 주차는 ${paid.length}곳으로 1박 ${yen(parkObj(paid[0]).feePerNight)}${paid.length > 1 ? `~${yen(parkObj(paid[paid.length - 1]).feePerNight)}` : ''}입니다.` : ''}${none.length ? ` 전용 주차장이 없는 곳은 ${none.length}곳입니다.` : ''} 시내 호텔 주차장은 대수가 적어 선착순인 곳이 많으니, 렌터카라면 도시 페이지의 '주차' 필터로 추려 보고 예약 전에 호텔에 확인하세요.`; })()}] : []),
    {q: `${c.name} 호텔 객실 유형(더블·트윈·트리플·화양실)은 어떻게 다른가요?`, a: `2인 기본 객실은 더블(침대 1개, 140cm 전후)이 가장 작고 트윈(침대 2개)이 조금 더 넓습니다. 비교 중인 ${n}곳의 기본 객실은 ${baseTypeCounts(hotels) || '유형 확인 중'}입니다. 3인은 트윈에 엑스트라 베드나 소파베드를 넣는 방이 많고, 4인은 화양실(다다미+침대)이나 패밀리룸이어야 하는 경우가 대부분입니다. 호텔 상세 페이지에서 2인·3인·4인 객실 면적을 따로 볼 수 있습니다.`},
    {q: `${c.name} 호텔은 어느 지역에 묵는 게 좋나요?`, a: `${Object.keys(c.areas).filter(a => hotels.some(h => h.area === a)).slice(0, 6).map(a => `${a} ${hotels.filter(h => h.area === a).length}곳`).join(', ')}을 비교하고 있습니다. 일정의 중심이 되는 역과 가까운 지역을 고르고, 같은 지역 안에서 방 크기와 대욕장을 비교해 보세요.`},
  ];
  const img = card(`${c.slug}`, {title: `${c.name} 호텔 ${n}곳`, sub: `방 크기·대욕장 비교 · ${month} 기준`});
  const trail = [{name: '홈', url: `${BASE}/`}, {name: `${c.name} 호텔`, url}];
  const head = headTags({title, desc, url, image: img, updated, jsonld: [webPageLd(title, desc, url, updated), crumbLd(trail), itemListLd(`${c.name} 호텔`, [...hotels].sort(byPopular)), faqLd(faqs)]});
  html = replaceBetween(html, '<!-- seo-head:start -->', '<!-- seo-head:end -->', '\n  ' + head + '\n  ', (h, block) => h.replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/, block));
  html = html.replace(/<h1 id="title">[^<]*<span id="total">/, `<h1 id="title">${c.name} 호텔 추천 <span id="total">`);
  html = prerenderList(c, hotels, html);
  html = html.replace(/<p class="affiliate-note">[\s\S]*?<\/p>/, affiliateNote(hotels.some(h => h.naverUrl)));
  // 교토 첫 화면의 투 트랙 바로가기(대욕장 / 3인 / 4인) 개수. 이 표시가 없는 도시 페이지는 바뀌지 않는다.
  const trackCount = {bath: baths.length, pax3: hotels.filter(h => h.pax3).length, pax4: hotels.filter(h => h.pax4).length};
  html = html.replace(/(<small data-track-count="(\w+)">)[^<]*(<\/small>)/g, (m, a, k, b) => `${a}${trackCount[k]}곳${b}`);
  const content = `
    <section class="seo-guide city-guide" aria-labelledby="guideTitle">
      <h2 id="guideTitle">${esc(c.name)} 호텔, 조건별로 바로 보기</h2>
      <p>${esc(c.name)} 호텔 ${n}곳 중 대욕장이 있는 곳은 ${baths.length}곳(천연온천 ${hotels.filter(h => hasFeature(h, 'onsen')).length}곳, 노천탕 ${hotels.filter(h => hasFeature(h, 'rotenburo')).length}곳, 사우나 ${hotels.filter(h => hasFeature(h, 'sauna')).length}곳), 2인 기본 객실이 ${LARGE}㎡ 이상인 곳은 ${large.length}곳, 3인이 한 방에 묵을 수 있는 곳은 ${hotels.filter(h => h.pax3).length}곳, 4인은 ${hotels.filter(h => h.pax4).length}곳입니다. 기본 객실 면적 중앙값은 ${median(hotels.map(h => h.minRoom2Pax))}㎡이며, 정보는 ${esc(updated)} 기준으로 확인했습니다.</p>
      <ul class="guide-links">${landingLinks[c.slug].map(l => `<li><a href="${l.url}">${esc(l.label)} <small>${l.count}곳</small></a></li>`).join('')}</ul>${driveHtml(c)}
      <h2>${esc(c.name)} 호텔별 상세</h2>
      <ul class="hotel-index">${[...hotels].sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(h => `<li><a href="${hotelUrl(h)}">${esc(h.name)} 방 크기</a></li>`).join('')}</ul>
    </section>
    ${faqHtml(faqs)}
    `;
  html = replaceBetween(html, '<!-- seo-content:start -->', '<!-- seo-content:end -->', content, (h, block) => h.replace(/(\s*<footer>)/, '\n    ' + block + '$1'));
  if (!html.includes('assets/seo.css')) html = html.replace(/(<link rel="stylesheet" href="assets\/site\.css[^"]*">)/, `$1\n  <link rel="stylesheet" href="assets/seo.css?v=${ASSET_V}">`);
  fs.writeFileSync(file, html);
  pages.push({url, title, desc, updated});
}

// 객실·침대 용어 페이지: '더블베드 사이즈', '대욕장 뜻', '엑스트라 베드 뜻' 같은 검색에 답하는 한 페이지.
// 침대 폭은 이 사이트가 확인한 일본 호텔 객실 설명에 자주 나온 값이고, 면적 통계는 비교 중인 호텔 데이터에서 계산한다.
function roomTermsPage() {
  // 용어 가이드는 새 도시(added)를 통계·링크에 넣지 않는다(기존 조건 랜딩 nav와 같은 이유).
  const guideData = cityData.filter(x => !x.c.added), guideHotels = guideData.flatMap(x => x.hotels);
  const url = `${BASE}/guide/room-terms/`, updated = maxDate(guideHotels);
  const TYPES = ['세미더블', '더블', '트윈', '퀸', '킹', '싱글'];
  const by = {}; guideHotels.filter(h => num(h.minRoom2Pax)).forEach(h => { const t = TYPES.find(t => (h.roomType || '').includes(t)); if (t) (by[t] = by[t] || []).push(h); });
  const statRow = t => { const l = by[t] || []; return l.length ? `${l.length}곳 · 면적 중앙값 ${median(l.map(h => h.minRoom2Pax))}㎡` : '비교 호텔에 없음'; };
  const beds = [
    ['싱글', '100~110cm', '한 명용. 일본 가구 표준은 97cm지만 호텔은 100cm 이상이 많아요.', '싱글'],
    ['세미더블', '120cm', '혼자 넉넉하게, 둘이면 좁은 폭이에요. 비즈니스호텔 2인 객실에 자주 쓰여요.', '세미더블'],
    ['더블', '140cm', '둘이 한 침대를 쓰는 가장 흔한 폭이에요. 길이는 195~200cm.', '더블'],
    ['퀸', '160cm', '한국 매트리스로 치면 킹(160cm 전후)에 가까워요.', '퀸'],
    ['킹', '180cm 이상', '고급 호텔·상위 객실에 많아요.', '킹'],
    ['트윈', '100~120cm 침대 2개', '침대가 두 개라 따로 자기 편하고, 방이 더블보다 조금 넓은 경우가 많아요.', '트윈'],
  ];
  const terms = [
    ['엑스트라 베드', '기존 객실에 접이식 침대를 하나 더 넣는 것이에요. 보통 싱글보다 좁고, 넣으면 통로가 거의 없어져요. 일본 호텔은 정원이 정해져 있어 예약할 때 인원을 3명으로 넣어야 추가돼요.'],
    ['소파베드', '낮에는 소파, 밤에는 침대로 펴서 쓰는 가구예요. 3인 객실에서 세 번째 자리로 많이 쓰여요.'],
    ['벙크베드', '2층 침대예요. 가족·그룹 객실이나 캡슐형 숙소에 많아요.'],
    ['트리플룸', '처음부터 3명이 자도록 침대 3개(또는 더블+싱글)를 둔 객실이에요. 트윈에 엑스트라 베드를 넣은 방과 달리 바닥 공간이 남아요.'],
    ['화양실(和洋室)', '침대가 있는 양실 공간과 다다미가 깔린 화실 공간이 한 방에 있는 객실이에요. 아이가 다다미에서 자거나 놀 수 있어 가족에게 인기가 많아요.'],
    ['모더레이트', '호텔마다 뜻이 조금 다르지만, 스탠다드보다 작거나 같은 기본 등급 객실 이름으로 많이 쓰여요. 이름보다 면적(㎡)을 보고 판단하세요.'],
    ['스탠다드·슈페리어·디럭스', '보통 이 순서로 등급과 면적이 올라가요. 같은 호텔 안에서만 비교가 맞고, 다른 호텔끼리는 면적이 더 정확해요.'],
    ['대욕장(大浴場)', '호텔 투숙객이 함께 쓰는 남녀 별도 대형 목욕탕이에요. 수영복 없이 들어가고, 샴푸·드라이어가 비치돼 있어요. 이용 시간은 보통 15시부터 다음 날 오전까지예요.'],
    ['노천탕·반노천탕', '노천탕은 바깥 공기에 열린 탕이고, 반노천탕은 지붕이나 벽이 일부 있는 탕이에요.'],
    ['천연온천·인공온천·탄산천', '천연온천은 땅에서 나온 온천수를 쓰고, 인공온천은 광물 등을 넣어 만든 물이에요. 탄산천은 탄산가스를 녹인 탕이에요.'],
    ['소이네(添い寝)', '미취학 아동이 부모와 같은 침대에서 자는 조건으로, 침대를 따로 주지 않는 대신 무료이거나 싸게 받는 제도예요. 인원에는 넣어야 해요.'],
    ['커넥팅룸', '안쪽 문으로 이어진 객실 두 개예요. 4인 이상 가족이 방 두 개를 쓰면서 오갈 때 써요.'],
  ];
  const kw = '호텔 침대 사이즈와 객실 용어';
  const title = '호텔 침대 사이즈·객실 용어 - 더블·퀸·트윈·대욕장 뜻';
  const desc = `더블 140cm, 퀸 160cm처럼 일본 호텔 침대 폭과 엑스트라 베드·화양실·대욕장 뜻을 정리했어요. 비교 호텔 ${guideHotels.length}곳 객실 통계 포함.`;
  const faqs = [
    {q: '더블베드 사이즈는 얼마인가요?', a: '일본 호텔 더블 침대는 폭 140cm, 길이 195~200cm가 가장 흔합니다. 둘이 쓰면 한 사람당 70cm라 한국 퀸(150cm 전후)보다 좁게 느껴질 수 있습니다.'},
    {q: '더블과 퀸은 얼마나 다른가요?', a: '더블은 폭 140cm, 퀸은 160cm로 20cm 차이입니다. 일본 퀸은 한국 매트리스의 킹(160cm 전후)과 비슷합니다.'},
    {q: '엑스트라 베드는 무슨 뜻인가요?', a: terms[0][1]},
    {q: '벙크베드는 무슨 뜻인가요?', a: terms[2][1]},
    {q: '모더레이트 룸은 어떤 방인가요?', a: terms[5][1]},
    {q: '대욕장은 무슨 뜻인가요?', a: terms[7][1]},
    {q: '더블과 트윈 중 어느 쪽이 넓은가요?', a: `이 사이트가 비교하는 호텔 기준으로 기본 객실이 더블인 곳은 ${statRow('더블')}, 트윈인 곳은 ${statRow('트윈')}입니다. 같은 호텔이면 트윈이 조금 넓은 경우가 많습니다.`},
  ];
  const img = card('room-terms', {title: '호텔 침대 사이즈·객실 용어', sub: '더블·퀸·트윈·엑스트라 베드·대욕장'});
  const trail = [{name: '홈', url: `${BASE}/`}, {name: kw, url}];
  const body = `    ${crumbs(trail)}
    <article class="hotel-page guide-page">
      <h1>${esc(kw)}</h1>
      <p class="lead">일본 호텔 더블은 폭 140cm, 퀸은 160cm, 트윈은 100~120cm 침대 두 개가 가장 흔해요. 이름만 보고 고르면 생각보다 좁은 경우가 많아서, 침대 폭과 객실 면적(㎡)을 같이 보는 게 좋아요.</p>
      <h2>일본 호텔 침대 사이즈</h2>
      <table class="room-table bed-table"><thead><tr><th>침대</th><th>폭</th><th>설명</th><th>비교 호텔 기본 객실</th></tr></thead><tbody>${beds.map(([n, w, d, t]) => `<tr><td data-label="침대"><b>${esc(n)}</b></td><td data-label="폭">${esc(w)}</td><td data-label="설명">${esc(d)}</td><td data-label="비교 호텔 기본 객실">${esc(statRow(t))}</td></tr>`).join('')}</tbody></table>
      <p class="room-note">폭은 이 사이트가 확인한 일본 호텔 객실 설명에 자주 나온 값이에요. 같은 이름이라도 호텔마다 다를 수 있으니 객실 설명의 '베드 폭'을 확인하세요. 오른쪽 칸은 비교 중인 호텔 ${guideHotels.length}곳의 2인 기본 객실을 침대 종류별로 센 것이에요.</p>
      <h2>객실·침대 용어</h2>
      <dl class="fact-table term-list">${terms.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <h2>방 크기로 다시 고르기</h2>
      <p>침대 이름보다 면적이 정확해요. 도시별로 2인 기본 객실 면적과 3인·4인 객실을 비교해 보세요.</p>
      <ul class="guide-links">${guideData.flatMap(({c}) => landingLinks[c.slug].filter(l => l.url === paxUrl(c, 3) || l.url === largeUrl(c)).sort((a, b) => Number(a.kind === 'large') - Number(b.kind === 'large')).map(l => `<li><a href="${l.url}">${esc(c.name)} ${l.kind === 'pax' ? esc(PAX[3].kw) : '넓은 호텔'}</a></li>`)).join('')}<li><a href="${BASE}/simulator.html">내 짐을 3D 방에 넣어보기</a></li></ul>
    </article>
    ${faqHtml(faqs)}`;
  const head = headTags({title, desc, url, image: img, updated, jsonld: [webPageLd(title, desc, url, updated), crumbLd(trail), faqLd(faqs)]});
  write(url.slice(1) + 'index.html', shell({head, current: '', body, cities: CITIES.filter(x => !x.added)}));
  pages.push({url, title, desc, updated});
}

function homePage() {
  const file = path.join(root, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  const updated = maxDate(all), url = `${BASE}/`;
  // 홈의 title·description·공유 이미지는 나중에 더한 도시(newer)를 넣지 않아 그대로 둔다. 화면의 지도·목록·합계에는 모든 도시가 나온다.
  const headNames = CITIES.filter(c => !c.newer).map(c => c.name).join('·');
  const headCount = cityData.filter(({c}) => !c.newer).reduce((n, {hotels}) => n + hotels.length, 0);
  const title = `NoMoreNarrowRoom - 일본 호텔 방 크기·대욕장 비교 (${headNames})`;
  const desc = `일본 호텔 ${headCount}곳의 2인 기본 객실 면적과 대욕장을 비교하세요. ${headNames} 대욕장 호텔, 방 넓은 호텔, 지역별 호텔을 호텔 공식 자료 기준으로 정리했습니다.`;
  const img = card('home', {title: '일본 호텔 방 크기·대욕장 비교', sub: `${headNames} ${headCount}곳`});
  const site = {'@context': 'https://schema.org', '@type': 'WebSite', name: cfg.siteName, alternateName: '노모어내로우룸', url: abs(url), inLanguage: 'ko-KR'};
  const head = headTags({title, desc, url, image: img, updated, jsonld: [site, webPageLd(title, desc, url, updated)]});
  html = replaceBetween(html, '<!-- seo-head:start -->', '<!-- seo-head:end -->', '\n' + head + '\n', (h, block) => h.replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/, block));
  const content = `<section class="wrap seo-guide home-guide" aria-labelledby="guideTitle"><h2 id="guideTitle">도시별 호텔 비교 바로가기</h2><div class="home-guide-grid">${cityData.map(({c, hotels}) => `<div><h3><a href="${cityUrl(c)}">${esc(c.name)} 호텔 ${hotels.length}곳</a></h3><ul>${landingLinks[c.slug].map(l => `<li><a href="${l.url}">${esc(l.label)} <small>${l.count}곳</small></a></li>`).join('')}</ul></div>`).join('')}</div></section>`;
  html = replaceBetween(html, '<!-- seo-content:start -->', '<!-- seo-content:end -->', content, (h, block) => h.replace(/(<footer class="home-footer)/, block + '\n$1'));
  const jmap = require('./japan-map.cjs').render(cityData.map(({c, hotels}) => ({slug: c.slug, name: c.name, href: './' + c.file, count: hotels.length, geo: c.geo, added: c.added})));
  html = replaceBetween(html, '<!-- japan-map:start -->', '<!-- japan-map:end -->', jmap, h => h);
  if (!html.includes('assets/seo.css')) html = html.replace(/(<link rel="stylesheet" href="assets\/site\.css[^"]*">)/, `$1<link rel="stylesheet" href="assets/seo.css?v=${ASSET_V}">`);
  // 지도에 모든 도시 링크가 있는지 확인하고, 합계 숫자를 데이터에 맞춘다.
  for (const {c, hotels} of cityData) {
    if (!html.includes(c.added ? `<a href="./${c.file}"><b>` : `href="./${c.file}" style=`) || !html.includes(`<b>${c.name}</b> ${hotels.length}곳</a>`)) throw new Error(`index.html: 지도에 도시 없음 ${c.slug}`);
  }
  html = html.replace(/(<p class="home-facts">)\d+개 도시 · 호텔 \d+곳/, `$1${CITIES.length}개 도시 · 호텔 ${all.length}곳`);
  fs.writeFileSync(file, html);
  pages.unshift({url, title, desc, updated});
}

// ---------- run ----------
(async () => {
  // Decide which landing pages exist first, so every page can link to all of them.
  for (const {c, hotels} of cityData) {
    const links = landingLinks[c.slug] = [];
    const baths = hotels.filter(h => h.bath === true), large = hotels.filter(h => h.minRoom2Pax >= LARGE);
    if (baths.length >= MIN_LIST) links.push({url: bathUrl(c), label: `${c.name} 대욕장 호텔`, count: baths.length, kind: 'bath', list: baths});
    if (large.length >= MIN_LIST) links.push({url: largeUrl(c), label: `${c.name} 넓은 호텔 (${LARGE}㎡+)`, count: large.length, kind: 'large', list: large});
    for (const k of Object.keys(FEATURES)) {
      const list = hotels.filter(h => hasFeature(h, k));
      if (list.length >= MIN_LIST) links.push({url: featureUrl(c, k), label: `${c.name} ${FEATURES[k].label} 호텔`, count: list.length, kind: 'feature', feature: k, list});
    }
    for (const n of [3, 4]) {
      const list = hotels.filter(h => h[`pax${n}`] === true);
      if (list.length >= MIN_LIST) links.push({url: paxUrl(c, n), label: `${c.name} ${PAX[n].kw}`, count: list.length, kind: 'pax', pax: n, list});
    }
    const fam = hotels.filter(h => h.pax3 === true || h.pax4 === true);
    if (fam.length >= MIN_LIST) links.push({url: familyUrl(c), label: `${c.name} 가족 숙소`, count: fam.length, kind: 'family', list: fam});
    const freePark = hotels.filter(h => parkObj(h) && parkObj(h).free && parkObj(h).available !== false);
    if (freePark.length >= MIN_LIST) links.push({url: parkingUrl(c), label: `${c.name} 무료 주차 호텔`, count: freePark.length, kind: 'parking', list: freePark});
    for (const area of Object.keys(c.areas)) {
      const list = hotels.filter(h => h.area === area);
      if (list.length >= MIN_LIST) links.push({url: areaUrl(c, area), label: `${area} 호텔`, count: list.length, kind: 'area', area, list});
    }
  }
  homePage();
  roomTermsPage();
  // The simulator page is hand-written, so only the analytics tag is added to it.
  const simFile = path.join(root, 'simulator.html');
  const sim = fs.readFileSync(simFile, 'utf8');
  fs.writeFileSync(simFile, replaceBetween(sim, '<!-- ga:start -->', '<!-- ga:end -->', gaTag(), (h, block) => h.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + block)));
  for (const {c, hotels} of cityData) {
    cityPage(c, hotels);
    for (const l of landingLinks[c.slug]) landing({c, hotels: l.list, kind: l.kind, area: l.area, feature: l.feature, pax: l.pax});
    for (const h of hotels) hotelPage(h, c, hotels);
  }
  // Sitemap, RSS (네이버 서치어드바이저 제출용), robots.txt at the domain root.
  write(path.join(BASE.slice(1), 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => `  <url><loc>${abs(p.url)}</loc><lastmod>${p.updated}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  const rfc = d => new Date(d + 'T09:00:00+09:00').toUTCString();
  write(path.join(BASE.slice(1), 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(cfg.siteName)} - 일본 호텔 방 크기·대욕장 비교</title><link>${abs(BASE + '/')}</link><description>일본 호텔의 2인 기본 객실 면적과 대욕장 비교</description><language>ko</language><lastBuildDate>${rfc(maxDate(all))}</lastBuildDate>\n${pages.map(p => `<item><title>${esc(p.title)}</title><link>${abs(p.url)}</link><guid>${abs(p.url)}</guid><description>${esc(p.desc)}</description><pubDate>${rfc(p.updated)}</pubDate></item>`).join('\n')}\n</channel></rss>\n`);
  const robots = path.join(repo, 'robots.txt');
  if (!fs.existsSync(robots)) fs.writeFileSync(robots, `User-agent: *\nAllow: /\n\nSitemap: ${abs(BASE + '/sitemap.xml')}\n`);
  addNaverAnalytics(root);
  await renderImages();
  console.log(`Built ${pages.length} pages (${Object.values(landingLinks).flat().length} landing, ${all.length} hotel)`);
})();
