/* 在地問題分類：平台、國外地點、天氣與海況／潮汐只由這一份決定。 */

const { CITIES, normalizeArea } = require("../regions");
const places = require("../conditions/places");
const questions = require("./question-types");

const PLATFORM = /(我要賣|想賣|上架|販售|下架|取消上架|修改草稿|改尾數|改價格|行情|均價|平均價|魚價|售價|價錢|價格|多少錢)/;

function isPlatformText(text) {
  return PLATFORM.test(String(text || ""));
}

function cityInText(text) {
  const source = normalizeArea(text);
  const exact = CITIES.filter(function (city) {
    return source.indexOf(city) !== -1;
  })[0];
  if (exact) return exact;
  const short = CITIES.filter(function (city) {
    return source.indexOf(city.slice(0, -1)) !== -1;
  })[0];
  return short || "";
}

function cityOnly(text, city) {
  if (!city) return false;
  const rest = normalizeArea(text)
    .split(city).join("")
    .split(city.slice(0, -1)).join("")
    .replace(/[，,。.!！?？、:：;；\s]/g, "");
  return rest === "";
}

/* 只在訊息是單純的縣市或海域名稱時回 true；夾在其他問題中不算。 */
function classify(text) {
  const value = String(text || "");
  const city = cityInText(value);
  const seaArea = places.seaAreaInText(value);
  const foreignPlace = questions.hasForeignPlace(value);
  return {
    text: value,
    platform: isPlatformText(value),
    city: city,
    seaArea: seaArea,
    foreignPlace: foreignPlace,
    foreign: foreignPlace && !city && !seaArea,
    weather: questions.isWeatherQuestion(value),
    futureWeather: questions.isFutureWeatherQuestion(value),
    sea: questions.isSeaTopicQuestion(value),
    localInfo: questions.isLocalInfoQuestion(value),
    cityOnly: Boolean(city) && cityOnly(value, city),
    seaOnly: Boolean(seaArea) && places.isSeaAreaOnly(value)
  };
}

module.exports = {
  classify: classify,
  isPlatformText: isPlatformText,
  cityInText: cityInText
};
