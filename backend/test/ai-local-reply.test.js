/* 在地直回 formatter：工具結果轉固定文字；缺資料、方向、小數與潮汐排序。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { localReply } = require("../lib/ai/local-reply");
const { weather, weatherLocal, seaLocal } = require("./ai-local-reply-helpers");

test("完整天氣輸出縣市、觀測時間、現象、高低溫、降雨與風", function () {
  assert.equal(localReply(weatherLocal()), [
    "澎湖縣天氣：",
    "目前氣溫：21.9°C（觀測時間：2026-12-01 20:00）",
    "天氣現象：陰",
    "今日高低溫：22–22°C",
    "降雨機率：0%",
    "風速風向：東北風，11 公里／小時（2 級）"
  ].join("\n"));
});

test("沒有觀測氣溫時一定標示目前氣溫暫無資料", function () {
  const text = localReply(weatherLocal({
    weather: weather({ current_temperature_c: null }),
    observation: null,
    observation_error: "UPSTREAM_TIMEOUT"
  }));

  assert.equal(text.split("\n")[1], "目前氣溫暫無資料");
  assert.doesNotMatch(text, /目前氣溫：目前氣溫/);
  assert.match(text, /天氣現象：陰/);
  assert.match(text, /今日高低溫：22–22°C/);
  assert.match(text, /降雨機率：0%/);
});

test("完整海況輸出浪況、風速陣風、海域天氣與排序後的滿乾潮", function () {
  assert.equal(localReply(seaLocal()), [
    "澎湖海面海況：",
    "浪高：0.66 公尺",
    "浪向：東北",
    "浪週期：4.2 秒",
    "海溫：25°C",
    "風速陣風：風速 23.2 公里／小時（4 級），陣風 33.1 公里／小時（5 級）",
    "該海域天氣：陰天",
    "當日滿潮：03:33、16:49",
    "當日乾潮：10:05、22:47"
  ].join("\n"));
});

test("缺海況時標示海況暫無資料，仍列天氣與潮汐", function () {
  const text = localReply(seaLocal({ marine: null }));

  assert.match(text, /海況暫無資料/);
  assert.doesNotMatch(text, /浪高|浪向|浪週期|海溫/);
  assert.match(text, /風速陣風：風速 23\.2/);
  assert.match(text, /該海域天氣：陰天/);
  assert.match(text, /當日滿潮：03:33、16:49/);
});

test("缺天氣時標示天氣暫無資料，仍列浪況與潮汐", function () {
  const text = localReply(seaLocal({ weather: null }));

  assert.match(text, /天氣暫無資料/);
  assert.doesNotMatch(text, /風速陣風|該海域天氣：/);
  assert.match(text, /浪高：0\.66 公尺/);
  assert.match(text, /當日乾潮：10:05、22:47/);
});

test("缺潮汐時一定追加潮汐暫無資料，且只出現一次", function () {
  const text = localReply(seaLocal({ tide: null, errors: { tide: "NOT_CONFIGURED" } }));

  assert.equal((text.match(/潮汐暫無資料/g) || []).length, 1);
  assert.match(text, /浪高：0\.66 公尺/);
});

test("海況部分欄位缺少時逐項標示暫無資料，不省略", function () {
  const text = localReply(seaLocal({
    marine: {
      wave_height_m: null,
      wave_direction_text: "東北",
      wave_period_s: null,
      sea_temperature_c: 25
    }
  }));

  assert.match(text, /浪高：暫無資料/);
  assert.match(text, /浪向：東北/);
  assert.match(text, /浪週期：暫無資料/);
  assert.match(text, /海溫：25°C/);
});

test("潮汐只有部分時段時，缺的時段標示暫無資料", function () {
  const text = localReply(seaLocal({
    tide: {
      today: {
        date: "2026-12-01",
        high: [{ time: "03:33" }],
        low: []
      }
    }
  }));

  assert.match(text, /當日滿潮：03:33/);
  assert.match(text, /當日乾潮：暫無資料/);
  assert.doesNotMatch(text, /潮汐暫無資料/);
});

test("海況與天氣都缺時回查不到，並補潮汐暫無資料", function () {
  assert.equal(localReply(seaLocal({ marine: null, weather: null, tide: null })),
    "查不到海況與天氣，請稍後再試。\n潮汐暫無資料");
});

test("海況與天氣都缺但潮汐可用時，只回查不到，不混入潮汐數字", function () {
  assert.equal(localReply(seaLocal({ marine: null, weather: null })),
    "查不到海況與天氣，請稍後再試。");
});

test("天氣預報為 null 時回查不到即時天氣", function () {
  assert.equal(localReply(weatherLocal({ weather: null })), "查不到即時天氣，請稍後再試。");
});

test("小數不進位、方向文字原樣輸出、潮汐時間排序", function () {
  const text = localReply(seaLocal());

  assert.match(text, /浪高：0\.66 公尺/);
  assert.match(text, /浪週期：4\.2 秒/);
  assert.match(text, /浪向：東北/);
  assert.ok(text.indexOf("03:33") < text.indexOf("16:49"));
  assert.ok(text.indexOf("10:05") < text.indexOf("22:47"));
});
