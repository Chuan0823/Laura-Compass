// 問答檢索檢查：樣本問句要命中預期條目；完全無關問句要回退（null）。
// 跑法：node test_faq.js
const fs = require("fs");
const assert = require("assert");
const { matchFaq } = require("./match.js");

const faqs = JSON.parse(fs.readFileSync(__dirname + "/data/fire_faq.json", "utf8"));

const cases = [
  ["門把好燙怎麼辦", "faq_door_hot"],
  ["我要不要拿濕毛巾摀口鼻", "faq_wet_towel"],
  ["可以躲廁所嗎", "faq_bathroom"],
  ["搭電梯下樓可以嗎", "faq_elevator"],
  ["先收貴重的東西再跑", "faq_belongings"],
  ["到底要往上還是往下逃", "faq_direction"],
  ["緩降機要怎麼操作", "faq_descender"],
  ["打119要講什麼", "faq_call_119"],
  ["逃的時候要不要關門", "faq_close_door"],
  ["要關門嗎", "faq_close_door"],
  ["門要關嗎", "faq_close_door"],
  ["可以用塑膠袋套頭擋煙嗎", "faq_plastic_bag"],
  ["電梯門打不開", "faq_elevator"],
  ["打１１９要講什麼", "faq_call_119"],
  ["电梯可以搭吗", "faq_elevator"],
  ["樓梯有煙", "faq_direction"],
  ["有人受傷", "faq_call_119"],
  ["煙跑進來了怎麼辦", "faq_trapped"],
  ["我出不去了", "faq_trapped"],
  ["窗戶要不要打開", "faq_window"],
  ["身上著火了", "faq_on_fire"],
  ["燒燙傷了怎麼辦", "faq_burn"],
  ["烫伤了怎么办", "faq_burn"],
  ["沖冷水要沖多久", "faq_burn"],
  ["身上燒傷了", "faq_burn"],
  ["門把燙到不能摸", "faq_door_hot"],
];

for (const [q, expected] of cases) {
  const hit = matchFaq(q, faqs);
  assert(hit, `「${q}」應命中卻回退了`);
  assert.strictEqual(hit.id, expected, `「${q}」命中 ${hit.id}，預期 ${expected}`);
}

// 單字關鍵字（門、熱）不能單獨把問句拉到「門燙」那條
for (const q of ["要關門嗎", "門要關嗎", "電梯門打不開", "好熱怎麼辦"]) {
  const hit = matchFaq(q, faqs);
  assert(!hit || hit.id !== "faq_door_hot", `「${q}」不該命中 faq_door_hot`);
}

// 每個條目都有來源，且至少被一個測試問句命中
for (const f of faqs) {
  assert(f.source, `${f.id} 缺 source`);
  assert(cases.some(([, id]) => id === f.id), `${f.id} 沒有測試問句`);
}

// 完全不相關問句要回退
assert.strictEqual(matchFaq("今天午餐吃什麼", faqs), null, "無關問句應回退 null");
assert.strictEqual(matchFaq("", faqs), null, "空字串應回退 null");

console.log(`OK  fire_faq.json：${cases.length} 個問句命中正確，無關問句正確回退。`);
