/* 在地直回 formatter：工具結果轉固定文字；缺資料、方向、小數與潮汐排序。 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { localReply } = require("../lib/ai/local-reply");

function weather(overrides) {
  return Object.assign({
    current_temperature_c: 21.9,
    current_weather_text: "陰",
    current_wind_speed_kmh: 11,
    current_wind_scale: 2,
    current_wind_direction_text: "東北",
    current_wind_gust_kmh: null,
    current_wind_gust_scale: null,
    today: {
      date: "2026-12-01",
      weather_text: "陰",
      high_c: 22,
      low_c: 22,
      rain_probability: 0,
      wind_speed_kmh: 11,
      wind_scale: 2,
      wind_direction_text: "東北"
    },
    days: []
  }, overrides || {});
}

function weatherLocal(overrides) {
  const local = {
    found: true,
    mode: "weather",
    city: "澎湖縣",
    timezone: "Asia/Taipei",
    weather: weather(),
    observation: {
      station_name: "澎湖測站",
      observed_at: "2026-12-01T20:00:00+08:00",
      temperature_c: 21.9
    },
    observation_error: null
  };
  return Object.assign(local, overrides || {});
}

function seaWeather(overrides) {
  return weather(Object.assign({
    current_temperature_c: null,
    current_weather_text: "陰天",
    current_wind_speed_kmh: 23.2,
    current_wind_scale: 4,
    current_wind_gust_kmh: 33.1,
    current_wind_gust_scale: 5,
    today: {
      date: "2026-12-01",
      weather_text: "陰天",
      high_c: 22,
      low_c: 22,
      rain_probability: 0,
      wind_speed_kmh: 23.2,
      wind_scale: 4,
      wind_direction_text: "東北"
    }
  }, overrides || {}));
}

function seaLocal(overrides) {
  const local = {
    found: true,
    mode: "sea",
    city: "澎湖縣",
    sea_area: "澎湖海面",
    timezone: "Asia/Taipei",
    marine: {
      wave_height_m: 0.66,
      wave_direction_text: "東北",
      wave_period_s: 4.2,
      sea_temperature_c: 25
    },
    weather: seaWeather(),
    tide: {
      station: "澎湖",
      location: "澎湖縣馬公市",
      today: {
        date: "2026-12-01",
        high: [{ time: "16:49" }, { time: "03:33" }],
        low: [{ time: "22:47" }, { time: "10:05" }]
      },
      tomorrow: null
    },
    errors: { marine: null, weather: null, tide: null }
  };
  return Object.assign(local, overrides || {});
}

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

  assert.match(text, /目前氣溫暫無資料/);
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

test("海況與天氣都缺時回查不到，並補潮汐暫無資料", function () {
  assert.equal(localReply(seaLocal({ marine: null, weather: null, tide: null })),
    "查不到海況與天氣，請稍後再試。\n潮汐暫無資料");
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
