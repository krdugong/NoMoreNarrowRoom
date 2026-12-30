// scripts/naver-links.json에서 status가 "ok"인 링크를 data/*.js의 호텔에 naverUrl로 넣는다.
// 여러 번 돌려도 결과가 같다. 데이터 파일을 다시 만든 뒤에도 한 번 돌린 다음 빌드한다.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const {links} = JSON.parse(fs.readFileSync(path.join(__dirname, 'naver-links.json'), 'utf8'));
const ok = new Map(links.filter(l => l.status === 'ok').map(l => [l.id, l.url]));
if (ok.size !== links.filter(l => l.status === 'ok').length) throw new Error('같은 호텔 id가 두 번 있어요.');
if (new Set(ok.values()).size !== ok.size) throw new Error('서로 다른 호텔에 같은 링크가 있어요.');
for (const url of ok.values()) if (!/^https:\/\/([a-z0-9-]+\.)*naver\.(com|me)\//.test(url)) throw new Error('네이버 주소가 아니에요: ' + url);

const done = new Set();
for (const file of fs.readdirSync(path.join(root, 'data')).filter(f => f.endsWith('.js'))) {
  const full = path.join(root, 'data', file), src = fs.readFileSync(full, 'utf8');
  let id = null;
  const out = [];
  for (const line of src.split('\n')) {
    if (/^\s*"naverUrl":/.test(line)) continue;
    const m = line.match(/^\s*"id": "([^"]+)"/);
    if (m) id = m[1];
    const t = line.match(/^(\s*)"tripUrl":/);
    if (t && ok.has(id)) { out.push(`${t[1]}"naverUrl": ${JSON.stringify(ok.get(id))},`); done.add(id); }
    out.push(line);
  }
  const next = out.join('\n');
  if (next !== src) fs.writeFileSync(full, next);
}
const missing = [...ok.keys()].filter(id => !done.has(id));
if (missing.length) throw new Error('데이터에서 못 찾은 호텔: ' + missing.join(', '));
console.log(`네이버 링크 ${done.size}곳 반영`);
