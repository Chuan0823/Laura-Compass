// 離線問答檢索：比對每個條目的 keywords 是否出現在使用者問句裡，分數最高者勝。
// 中文不切詞，純 substring 比對。瀏覽器與 node 共用同一份邏輯。
// ponytail: 關鍵字 substring 比對，FAQ 量小時足夠；條目暴增到排序失準再考慮 TF-IDF。

// 只收關鍵字與常見問句會用到的字；新增關鍵字若有簡體寫法，在這裡補一對。
var S2T = {
  "电": "電", "吗": "嗎", "门": "門", "烟": "煙", "关": "關", "热": "熱", "烫": "燙",
  "楼": "樓", "头": "頭", "贵": "貴", "钱": "錢", "东": "東", "财": "財", "缓": "緩",
  "机": "機", "难": "難", "绳": "繩", "报": "報", "话": "話", "说": "說", "么": "麼",
  "湿": "濕", "捂": "摀", "厕": "廁", "间": "間", "顶": "頂", "随": "隨", "胶": "膠",
  "户": "戶", "开": "開", "着": "著", "伤": "傷", "进": "進", "来": "來", "讲": "講",
  "该": "該", "还": "還", "滚": "滾", "烧": "燒", "办": "辦", "阳": "陽",
  "从": "從", "备": "備", "层": "層",
  "冲": "沖", "脱": "脫", "盖": "蓋"
};

function normalize(s) {
  return String(s || "")
    .replace(/[！-～]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
    .replace(/[　\s]+/g, "")
    .toLowerCase()
    .replace(/[^\x00-\x7F]/g, function (c) { return S2T[c] || c; });
}

// 計分：多字關鍵字以字數計分；單字關鍵字（門、熱…）太廣，只在同條目已有多字命中時加 0.5 當加權，
// 不能單獨讓條目勝出。同分時，命中最長關鍵字者勝；再同分照檔案順序。
function matchFaq(query, faqs) {
  query = normalize(query);
  if (!query) return null;
  var best = null, bestScore = 0, bestLongest = 0;
  for (var i = 0; i < faqs.length; i++) {
    var f = faqs[i], multi = 0, single = 0, longest = 0;
    for (var j = 0; j < f.keywords.length; j++) {
      var k = normalize(f.keywords[j]);
      if (!k || query.indexOf(k) === -1) continue;
      if (k.length > 1) { multi += k.length; if (k.length > longest) longest = k.length; }
      else single += 0.5;
    }
    var score = multi > 0 ? multi + single : 0;
    if (score > bestScore || (score > 0 && score === bestScore && longest > bestLongest)) {
      best = f; bestScore = score; bestLongest = longest;
    }
  }
  return best;
}

if (typeof module !== "undefined" && module.exports) module.exports = { matchFaq: matchFaq, normalize: normalize };
