// app.js 防呆檢查：用假的 DOM／儲存空間／網路跑引擎，不開瀏覽器。
// 跑法：node test_app.js
const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

const read = (f) => fs.readFileSync(__dirname + "/" + f, "utf8");
const tree = JSON.parse(read("data/fire.json"));

function makeEl() {
  return {
    innerHTML: "", textContent: "", value: "", style: {}, dataset: {}, checked: false,
    focus() {}, addEventListener() {}, setAttribute() {},
    querySelector: () => makeEl(), querySelectorAll: () => [],
  };
}

function boot({ storage = {}, setItemThrows = false, fetchOk = true, confirmAnswer = true } = {}) {
  const els = {};
  const ctx = {
    console, Promise, JSON, Date, setTimeout,
    document: { getElementById: (id) => (els[id] = els[id] || makeEl()) },
    localStorage: {
      getItem: (k) => (k in storage ? storage[k] : null),
      setItem: (k, v) => { if (setItemThrows) throw new Error("QuotaExceededError"); storage[k] = v; },
      removeItem: (k) => { delete storage[k]; },
    },
    fetch: async (url) => ({
      ok: fetchOk,
      status: fetchOk ? 200 : 404,
      json: async () => JSON.parse(read(url.replace("./", ""))),
    }),
    confirm: () => confirmAnswer,
    window: { scrollTo() {}, addEventListener() {} },
    navigator: {},
  };
  vm.createContext(ctx);
  vm.runInContext(read("match.js"), ctx);
  vm.runInContext(read("app.js"), ctx);
  return { ctx, els, storage };
}

(async () => {
  // 1. 儲存空間被封鎖／已滿：按「火災」仍要出現第一步，並提示存不了
  {
    const { ctx, els } = boot({ setItemThrows: true });
    await ctx.startScenario("fire");
    assert(els.app.innerHTML.includes(tree.nodes[tree.start].headline), "存檔失敗時按火災應仍顯示第一步");
    assert(els.app.innerHTML.includes("無法存檔"), "存檔失敗應在畫面上提示");
  }

  // 2. 舊存檔的節點在新版不存在：回到第一步，不白畫面
  {
    const save = { disaster: "fire", startedAt: new Date().toISOString(), currentNode: "n_gone", history: ["n_gone2"], done: {}, notes: "" };
    const { ctx, els, storage } = boot({ storage: { compass_save: JSON.stringify(save) } });
    await ctx.resume(ctx.loadSave());
    assert(els.app.innerHTML.includes(tree.nodes[tree.start].headline), "找不到節點時應回到第一步");
    assert.strictEqual(JSON.parse(storage.compass_save).currentNode, tree.start, "存檔應改回起點");
  }

  // 3. 資料載入失敗：畫面上要看得到錯誤訊息
  {
    const { ctx, els } = boot({ fetchOk: false });
    await ctx.startScenario("fire");
    assert(els.app.innerHTML.includes("載入失敗"), "fetch 失敗應顯示錯誤訊息");
  }

  // 4. 打勾以行動文字存檔（重排不會錯位），舊的數字存檔會被轉換
  {
    const n = tree.nodes[tree.start];
    const save = { disaster: "fire", startedAt: new Date().toISOString(), currentNode: tree.start, history: [], done: { [tree.start]: [1] }, notes: "" };
    const { ctx, storage } = boot({ storage: { compass_save: JSON.stringify(save) } });
    await ctx.resume(ctx.loadSave());
    const cb = { checked: true, nextElementSibling: { className: "" } };
    ctx.toggleAction(0, cb);
    const done = JSON.parse(storage.compass_save).done[tree.start];
    assert.deepStrictEqual(done.slice().sort(), [n.actions[0], n.actions[1]].sort(), "done 應存行動文字");
    assert.strictEqual(cb.nextElementSibling.className, "done", "打勾後應就地加刪除線");
  }

  // 5. 已有存檔時按「火災」並選取消：保留舊存檔
  {
    const save = { disaster: "fire", startedAt: "2026-01-01T00:00:00.000Z", currentNode: "n_shelter", history: [tree.start], done: {}, notes: "x" };
    const { ctx, storage } = boot({ storage: { compass_save: JSON.stringify(save) }, confirmAnswer: false });
    await ctx.onScenarioClick("fire");
    assert.strictEqual(JSON.parse(storage.compass_save).currentNode, "n_shelter", "取消時不可覆蓋舊存檔");
  }

  console.log("OK  app.js：存檔失敗、舊節點、載入失敗、打勾存檔、覆蓋確認 5 項防呆通過。");
})().catch((e) => { console.error(e); process.exit(1); });
