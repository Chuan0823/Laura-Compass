// 最小驗證：node test_sw.js
// 安裝時 addAll 預設會走瀏覽器的 HTTP 快取（GitHub Pages 的 max-age 約 10 分鐘），
// 剛推新版就安裝的手機會把舊檔存進新版號的快取，之後快取優先、永遠不更新。
// 所以核心檔案都要用 cache:"reload" 強制向伺服器重抓。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
const listeners = {};
const added = [];
const fakeCache = { addAll: (reqs) => { added.push(...reqs); return Promise.resolve(); }, put: () => Promise.resolve() };
class FakeRequest { constructor(url, opts) { this.url = url; this.cache = (opts || {}).cache; } }

const ctx = vm.createContext({
  self: {
    addEventListener: (t, f) => { listeners[t] = f; },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
  },
  caches: { open: () => Promise.resolve(fakeCache), keys: () => Promise.resolve([]), delete: () => Promise.resolve(true), match: () => Promise.resolve() },
  fetch: () => Promise.reject(new Error('no net')),
  Request: FakeRequest, Promise, URL,
});
vm.runInContext(src, ctx);

let waited;
listeners.install({ waitUntil: (p) => { waited = p; } });
waited.then(() => {
  assert(added.length > 0, 'addAll 沒收到任何檔案');
  const bad = added.filter((r) => typeof r === 'string' || r.cache !== 'reload');
  assert.strictEqual(bad.length, 0, '這些核心檔案沒有用 cache:"reload" 強制重抓：' + JSON.stringify(bad));
  assert(added.some((r) => /app\.js$/.test(r.url)), 'CORE 少了 app.js');
  console.log('test_sw OK（' + added.length + ' 個核心檔案都強制重抓）');
}).catch((e) => { console.error(e.message); process.exit(1); });
