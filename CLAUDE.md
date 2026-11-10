# Laura-Compass 蘿拉避難羅盤

災難當下，一步步帶使用者避難的**離線 PWA**。純靜態（HTML + vanilla JS + JSON），無框架、無後端、無付費 API。設計核心：極簡操作、決策樹引導、應變存檔、離線可用。

## 架構

- `index.html` — app shell（求救條 + `#app` 容器）
- `app.js` — 引擎：首頁、決策樹渲染、存檔、離線問答對話。改像素狗要同步蘿拉設計系統。
  - 存檔：localStorage 寫不進去（無痕/已滿）時退回記憶體存檔並在畫面提示，不可讓按鈕沒反應。舊存檔的節點不存在就回 `start`。
  - 打勾存的是**行動文字**（不是順序編號），改節點行動的文字＝那一格的舊勾選會消失，重排則不受影響。
  - 打勾就地更新，不重畫整頁；只有換步驟才重畫並把焦點移到大標。`aria-live` 只放在 `index.html` 的 `#status`（視覺隱藏），不要再加回 `#app`。
  - 已有存檔時按場景按鈕會先 confirm，取消＝接回舊進度。
- `match.js` — 問答檢索（瀏覽器與 node 共用，故獨立成檔）。先把全形英數轉半形、常見簡體字轉繁體（`S2T` 表，新增關鍵字有簡體寫法就補一對）。多字關鍵字以字數計分；**單字關鍵字（門、熱…）不能單獨命中**，只在同條目已有多字命中時加 0.5。
- `style.css` — 蘿拉設計系統 + 危機調整（大字、大鈕、高對比）
- `data/<場景>.json` — 決策樹；`data/<場景>_faq.json` — 離線問答庫
- `sw.js` — Service Worker 離線快取。`CORE` 用 addAll（全有全無），且每個檔案都包成 `new Request(u, {cache: "reload"})` 強制向伺服器重抓（addAll 預設走瀏覽器 HTTP 快取，GitHub Pages 約 10 分鐘，剛推新版就安裝會把舊檔存進新版號的快取、之後永不更新），7.6 MB 字型放 `FONTS` 另外盡力抓，失敗不影響安裝，之後用到時再補進快取。
- `test_sw.js` — `node test_sw.js`：用假的 `caches` 鎖住「核心檔案都用 cache:reload 強制重抓」
- `test_tree.js` / `test_faq.js` / `test_app.js` — `node` 跑的最小驗證（`test_app.js` 用假 DOM 測存檔失敗、舊節點、載入失敗、打勾存檔、覆蓋確認）

## 資料來源紀律（最重要）

避難內容是保命資訊，**一律引用官方來源**（內政部消防署 消防防災館優先），每個節點/問答條目都要填 `source`，**絕不可憑記憶或訓練知識亂寫**。新增前先上網查證現行官方版本（觀念會更新，如「濕毛巾摀口鼻」已被「濃煙關門」取代）。

## 新增一個災難場景（模版化擴展）

一次做一個場景、做深做通。步驟：

1. `data/<場景>.json`：決策樹。節點格式見下。
2. `data/<場景>_faq.json`：問答庫。條目 `{ id, q, keywords[], a, source }`，`keywords` 是會出現在使用者問句裡的詞，**盡量用兩個字以上**（單字不會單獨命中）。新條目的 `source` 寫「頁面名稱＋網址」。每個條目在 `test_faq.js` 至少要有一句測試問句（測試會檢查）。
3. `app.js` 的 `SCENARIOS` 補一行：`<場景>: "./data/<場景>.json"`。
4. `renderHome()` 把該場景按鈕從 disabled 改成可點（`data-go="<場景>"`）。
5. `sw.js` 的 `CORE` 加兩個新 JSON，並把 `CACHE` 版本號 +1。
6. 補測試案例，跑 `node test_tree.js && node test_faq.js && node test_app.js`。

### 決策樹節點格式

```json
"節點id": {
  "headline": "這一步最重要的一句話（大字顯示）",
  "source": "這一步依據的官方頁面（必填，test_tree.js 會檢查）",
  "tone": "danger | warn | go | safe | shelter",
  "actions": ["可打勾的行動1", "行動2"],
  "question": "狀況分支提問（終點節點留空字串）",
  "options": [ { "label": "狀況選項", "next": "下一個節點id" } ]
}
```
終點節點 `options` 留空陣列 `[]`。`start` 指向起始節點 id。

## 改檔後

動到 `app.js`/`style.css`/`data/*` 任何快取資產，把 `sw.js` 的 `CACHE` 版本號 +1，否則使用者拿到舊快取。

**上線要使用者親手推（2026-10-22 起）**：本專案是公開網站，推送＝上線。已移出每日 git 自動備份名單（`Laura-Daily/scripts/run_git_backup.sh` 的 `BACKUP`，selftest 守住不准加回去），所以改完**不會自動上線**，也不會自動備份。改完交件時：列出改了哪些保命內容、各自的官方出處，給他一條可直貼的 commit＋push 指令，他看過才跑。沙盒連不到 github.com，蘿拉推不了。

## 視覺

套蘿拉設計系統（`~/.claude/laura-design-system.md`）：鈴鐺金、粉圓字體、像素狗。本工具是「使用者 ↔ 蘿拉」一對一，狗放對話頭像與 logo。危機調整：字大、按鈕大、求救條常駐、警示用紅。
