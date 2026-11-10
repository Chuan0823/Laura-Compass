// 離線快取：第一次載入後，App 與避難資料全離線可用。改檔後把 CACHE 版本號 +1。
const CACHE = "compass-v6";
// 核心：少一個就不能用，addAll 全有全無（任一檔非 200 就整個重來）
const CORE = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./match.js",
  "./manifest.json",
  "./data/fire.json",
  "./data/fire_faq.json",
  "./icons/icon.svg"
];
// 字型 7.6 MB：盡力而為。下載失敗只是退回系統字體，不能拖垮整個安裝
const FONTS = ["./fonts/jf-openhuninn-1.1.ttf"];

function cacheFonts(c) {
  return Promise.all(FONTS.map(function (u) {
    return fetch(u).then(function (res) { if (res.ok) return c.put(u, res); }).catch(function () {});
  }));
}

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      // cache:"reload"：addAll 預設走瀏覽器 HTTP 快取，剛推新版就安裝會把舊檔存進新版號的快取，之後永遠不更新
      .then(function (c) {
        return c.addAll(CORE.map(function (u) { return new Request(u, { cache: "reload" }); }))
          .then(function () { return cacheFonts(c); });
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// 快取優先；沒網路時導覽請求退回 index.html。
// 安裝時沒抓到的字型，之後有網路被用到時再補進快取（只收 200）。
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        var isFont = FONTS.some(function (u) { return new URL(u, self.location).href === e.request.url; });
        if (isFont && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () {
        if (e.request.mode === "navigate") return caches.match("./index.html");
      });
    })
  );
});
