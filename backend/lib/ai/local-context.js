/* 助手地區上下文：只有地區問題才帶縣市；需要縣市卻缺少時反問，暫存在目前對話。 */

const { normalizeRegion } = require("../regions");
const places = require("../conditions/places");
const questions = require("./question-types");
const { classify, cityInText } = require("./local-classification");
const regionStore = require("./region-store");

function cityForTurn(options) {
  return cityInText(options.text) ||
    regionStore.cityOf(options.conversationId) ||
    normalizeRegion(options.user && options.user.city) ||
    "";
}

/* active 決定是否把縣市放進 prompt；needsCity 決定是否反問；usesLocalTool 決定是否開放在地工具。 */
function turn(values) {
  return Object.assign({
    active: false, needsCity: false, usesLocalTool: false, city: "", mode: "", seaArea: "",
    futureWeather: false, askCity: false, askSea: false, ackCity: "", ackSeaArea: ""
  }, values || {});
}

/* 回傳這一輪的在地上下文、縣市與海域，以及是否需要反問或確認。 */
function prepare(options) {
  const conversationId = options.conversationId;
  const text = options.text;
  const asked = regionStore.wasAsked(conversationId);
  const info = classify(text);

  /* 平台意圖永遠優先：不反問縣市、不帶縣市，也不強制在地工具。 */
  if (info.platform) {
    if (asked) regionStore.clearAsked(conversationId);
    return turn();
  }

  const explicit = info.city;
  const sea = info.sea;
  const explicitSea = info.seaArea;

  if (info.foreign) {
    if (asked) regionStore.clearAsked(conversationId);
    return turn();
  }

  const needsCity = questions.isRegionQuestion(text);
  const active = needsCity || questions.isLocalInfoQuestion(text) || Boolean(explicit);
  if (asked && explicit) {
    regionStore.rememberCity(conversationId, explicit);
    regionStore.clearAsked(conversationId);
    if (info.cityOnly) {
      return turn({
        active: true, usesLocalTool: true, city: explicit, ackCity: explicit
      });
    }
  }
  if (asked && explicitSea) {
    regionStore.rememberSeaArea(conversationId, explicitSea);
    regionStore.clearAsked(conversationId);
    if (info.seaOnly) {
      return turn({
        active: true, usesLocalTool: true, seaArea: explicitSea, ackSeaArea: explicitSea
      });
    }
  }
  if (asked && !explicit && !explicitSea && !needsCity) regionStore.clearAsked(conversationId);

  const city = cityForTurn({ text: text, conversationId: conversationId, user: options.user });
  const rememberedSea = regionStore.seaAreaOf(conversationId);
  const seaArea = explicitSea ||
    (sea ? (places.seaAreaForCity(city) || rememberedSea) : "");
  if (needsCity && !city && !(sea && seaArea)) {
    regionStore.markAsked(conversationId);
    return turn({ active: true, needsCity: true, askCity: true });
  }

  if (sea && !seaArea) {
    regionStore.markAsked(conversationId);
    return turn({
      active: true, needsCity: true, usesLocalTool: true, city: city, mode: "sea", askSea: true
    });
  }
  const mode = sea ? "sea" : (info.weather ? "weather" : "");
  return turn({
    active: active, needsCity: needsCity, usesLocalTool: needsCity || info.cityOnly,
    city: city, mode: mode, seaArea: seaArea,
    futureWeather: info.futureWeather && mode === "weather"
  });
}

/* 等待縣市／海域回答時，單純的地名回覆由既有前置流程直接確認。 */
function isPendingAnswer(text, conversationId) {
  if (!conversationId || !regionStore.wasAsked(conversationId)) return false;
  const info = classify(text);
  return info.cityOnly || info.seaOnly;
}

function isDirectCapable(text, conversationId) {
  const info = classify(text);
  if (info.platform || info.foreign) return false;
  if (info.weather || info.sea) return true;
  return isPendingAnswer(info.text, conversationId);
}

function toolContext(local) {
  if (!local || !local.usesLocalTool) return null;
  return { mode: local.mode, city: local.city, seaArea: local.seaArea };
}

function dateLine(at) {
  const time = Number.isFinite(at) ? at : Date.now();
  const date = new Date(time + 8 * 3600 * 1000).toISOString().slice(0, 10);
  return "\n\n目前日期（Asia/Taipei）：" + date + "。";
}

function promptLine(place) {
  return "\n\n本輪在地資訊的地點是「" + place + "」。只使用這個縣市或海域回答天氣、海況或在地資訊，不要自行推測區或地址。";
}

module.exports = {
  prepare: prepare,
  toolContext: toolContext,
  dateLine: dateLine,
  promptLine: promptLine,
  cityForTurn: cityForTurn,
  isPendingAnswer: isPendingAnswer,
  isDirectCapable: isDirectCapable
};
