/* 在地直回文字：只把當輪工具結果轉成固定段落，不做 I/O、不推測資料。 */

const { TIDE_MISSING_TEXT, TEMP_MISSING_TEXT, WEATHER_FAILED_TEXT, SEA_WEATHER_FAILED_TEXT } =
  require("./reply-output");

const SEA_MISSING_TEXT = "海況暫無資料";
const WEATHER_MISSING_TEXT = "天氣暫無資料";

function hasValue(value) {
  return value !== null && value !== undefined && value !== "";
}

function firstValue(primary, fallback) {
  return hasValue(primary) ? primary : fallback;
}

function observationTime(value) {
  const text = String(value || "").replace("T", " ");
  return text.length >= 16 ? text.slice(0, 16) : text;
}

function scaleText(scale) {
  return hasValue(scale) ? "（" + scale + " 級）" : "";
}

function windValues(weather) {
  const today = weather.today || {};
  return {
    today: today,
    speed: firstValue(weather.current_wind_speed_kmh, today.wind_speed_kmh),
    scale: firstValue(weather.current_wind_scale, today.wind_scale)
  };
}

function temperatureLine(weather, observation) {
  const temperature = weather.current_temperature_c;
  if (!hasValue(temperature)) return "目前氣溫：" + TEMP_MISSING_TEXT;
  const observedAt = observation && observation.observed_at;
  const time = observedAt ? "（觀測時間：" + observationTime(observedAt) + "）" : "";
  return "目前氣溫：" + temperature + "°C" + time;
}

function highLowLine(today) {
  if (!hasValue(today.high_c) || !hasValue(today.low_c)) return "今日高低溫：暫無資料";
  return "今日高低溫：" + today.high_c + "–" + today.low_c + "°C";
}

function rainLine(today) {
  return "降雨機率：" + (hasValue(today.rain_probability)
    ? today.rain_probability + "%"
    : "暫無資料");
}

function windLine(weather) {
  const values = windValues(weather);
  const today = values.today;
  const direction = firstValue(weather.current_wind_direction_text, today.wind_direction_text) || "";
  if (!hasValue(values.speed)) return "風速風向：暫無資料";
  const parts = [];
  if (direction) parts.push(direction + (direction.slice(-1) === "風" ? "" : "風"));
  parts.push(values.speed + " 公里／小時" + scaleText(values.scale));
  return "風速風向：" + parts.join("，");
}

function weatherReply(local) {
  const weather = local.weather;
  if (!weather) return WEATHER_FAILED_TEXT;
  const today = weather.today || {};
  return [
    (local.city || "這裡") + "天氣：",
    temperatureLine(weather, local.observation),
    "天氣現象：" + (weather.current_weather_text || today.weather_text || "暫無資料"),
    highLowLine(today),
    rainLine(today),
    windLine(weather)
  ].join("\n");
}

function marineLine(label, value, suffix) {
  return label + "：" + (hasValue(value) ? value + suffix : "暫無資料");
}

function marineLines(marine) {
  if (!["wave_height_m", "wave_direction_text", "wave_period_s", "sea_temperature_c"]
    .some(function (key) { return hasValue(marine[key]); })) {
    return [SEA_MISSING_TEXT];
  }
  return [
    marineLine("浪高", marine.wave_height_m, " 公尺"),
    marineLine("浪向", marine.wave_direction_text, ""),
    marineLine("浪週期", marine.wave_period_s, " 秒"),
    marineLine("海溫", marine.sea_temperature_c, "°C")
  ];
}

function seaWindLine(weather) {
  const values = windValues(weather);
  const gust = weather.current_wind_gust_kmh;
  const gustScale = weather.current_wind_gust_scale;
  const parts = [];
  if (hasValue(values.speed)) parts.push("風速 " + values.speed + " 公里／小時" + scaleText(values.scale));
  if (hasValue(gust)) parts.push("陣風 " + gust + " 公里／小時" + scaleText(gustScale));
  return parts.length ? "風速陣風：" + parts.join("，") : "";
}

function timesOf(rows) {
  return (Array.isArray(rows) ? rows : []).map(function (row) {
    return String(row && row.time !== undefined ? row.time : row || "");
  }).filter(Boolean).sort();
}

function tideLines(tide) {
  const today = tide && tide.today;
  if (!today) return [TIDE_MISSING_TEXT];
  const high = timesOf(today.high);
  const low = timesOf(today.low);
  if (!high.length && !low.length) return [TIDE_MISSING_TEXT];
  return [
    "當日滿潮：" + (high.length ? high.join("、") : "暫無資料"),
    "當日乾潮：" + (low.length ? low.join("、") : "暫無資料")
  ];
}

function tideAvailable(tide) {
  const today = tide && tide.today;
  return Boolean(today && (timesOf(today.high).length || timesOf(today.low).length));
}

function seaReply(local) {
  const marine = local.marine;
  const weather = local.weather;
  if (!marine && !weather) {
    return [SEA_WEATHER_FAILED_TEXT]
      .concat(tideAvailable(local.tide) ? [] : [TIDE_MISSING_TEXT])
      .join("\n");
  }
  const lines = [(local.sea_area || local.city || "這裡") + "海況："];
  if (marine) {
    Array.prototype.push.apply(lines, marineLines(marine));
  } else {
    lines.push(SEA_MISSING_TEXT);
  }
  if (weather) {
    const wind = seaWindLine(weather);
    if (wind) lines.push(wind);
    const today = weather.today || {};
    lines.push("該海域天氣：" + (weather.current_weather_text || today.weather_text || "暫無資料"));
  } else {
    lines.push(WEATHER_MISSING_TEXT);
  }
  Array.prototype.push.apply(lines, tideLines(local.tide));
  return lines.join("\n");
}

/* 輸入 get_local_conditions 的結果；天氣與海況各自成段，缺資料只說缺少什麼。 */
function localReply(local) {
  const result = local && local.found === true ? local : null;
  if (!result) return SEA_WEATHER_FAILED_TEXT + "\n" + TIDE_MISSING_TEXT;
  return result.mode === "sea" ? seaReply(result) : weatherReply(result);
}

module.exports = {
  localReply: localReply,
  WEATHER_FAILED_TEXT: WEATHER_FAILED_TEXT,
  SEA_WEATHER_FAILED_TEXT: SEA_WEATHER_FAILED_TEXT
};
