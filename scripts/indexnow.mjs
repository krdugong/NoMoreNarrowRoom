// IndexNow: 페이지가 새로 생기거나 바뀌었다고 네이버(와 빙 등)에 한 번에 알려요. 배포(git push)가 끝나 사이트에 올라간 뒤에 돌려요.
// (공식 안내: https://searchadvisor.naver.com/guide/indexnow-request — 한 번에 1만 개까지, 서치어드바이저 수집 요청처럼 하루 50개 제한이 없어요)
// 키 파일은 사이트 맨 위(<키>.txt)에 올라가 있어야 해요. 키는 공개돼도 되는 값이에요.
// 사용: node scripts/indexnow.mjs --since <git 기준점>   → 그 이후 바뀐 페이지만 알림 (예: --since origin/main@{1}, --since HEAD~1)
//       node scripts/indexnow.mjs /kyoto.html /okinawa/   → 적은 주소만 알림
//       node scripts/indexnow.mjs --all                   → 사이트맵 전체 알림 (처음 한 번이나 큰 개편 때만)
//       --dry 를 붙이면 보내지 않고 몇 개인지만 확인해요.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const base = 'https://nomorenarrowroom.com';
const host = new URL(base).hostname;
const keyFile = fs.readdirSync(root).find((f) => /^[0-9a-f]{32}\.txt$/i.test(f));
if (!keyFile) { console.error('저장소 맨 위에 IndexNow 키 파일(<키>.txt)이 없어요'); process.exit(1); }
const key = keyFile.replace(/\.txt$/, '');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const all = args.includes('--all');
const si = args.indexOf('--since');
const since = si >= 0 ? args[si + 1] : '';
const paths = args.filter((a) => a.startsWith('/'));
if (!all && !since && !paths.length) { console.error('--since <기준점>, --all, 또는 주소(/…) 중 하나를 주세요'); process.exit(1); }

// 키 파일이 실제 사이트에 올라가 있는지 먼저 확인 (없으면 네이버가 403으로 거절해요)
const live = await fetch(`${base}/${keyFile}`).then((r) => (r.ok ? r.text() : ''), () => '');
if (live.trim() !== key) { console.error(`키 파일이 아직 사이트에 없어요: ${base}/${keyFile} — 먼저 배포하세요`); process.exit(1); }

const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const inMap = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
let urlList;
if (paths.length) urlList = paths.map((p) => base + p);
else if (all) urlList = [...inMap];
else {
  const files = execFileSync('git', ['diff', '--name-only', since, 'HEAD'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => f.endsWith('.html'));
  urlList = files.map((f) => base + '/' + (f.endsWith('index.html') ? f.slice(0, -'index.html'.length) : f)).filter((u) => inMap.has(u));
}
urlList = [...new Set(urlList)].filter((u) => new URL(u).hostname === host);
console.log(`알릴 주소 ${urlList.length}개 (${host})`);
if (dry || !urlList.length) process.exit(0);

// 네이버에는 직접, 그리고 IndexNow 공용 주소(api.indexnow.org)로도 보내요. 구글은 IndexNow를 받지 않아요(구글은 사이트맵·서치콘솔로).
const meaning = { 200: '전송 성공', 202: '받음(키 확인 중)', 400: '형식 오류', 403: '키가 유효하지 않음', 422: '주소가 키와 맞지 않음', 429: '요청이 너무 많음', 500: '서버 오류' };
const body = JSON.stringify({ host, key, keyLocation: `${base}/${keyFile}`, urlList });
let naverOk = false;
for (const [name, url] of [['네이버', 'https://searchadvisor.naver.com/indexnow'], ['IndexNow 공용(빙 등)', 'https://api.indexnow.org/indexnow']]) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body });
    console.log(`${name} 응답 ${r.status} ${meaning[r.status] ?? ''} ${(await r.text()).slice(0, 200)}`);
    if (name === '네이버') naverOk = r.ok;
  } catch (e) { console.log(`${name} 전송 실패: ${e.message}`); }
}
process.exit(naverOk ? 0 : 1);
