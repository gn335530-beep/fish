/* 第一輪工具選擇：平台意圖優先；在地天氣／海況用條件工具，時效與國外地點上網。 */

const { classify, isPlatformText } = require("./local-classification");

function forceToolFor(text, options) {
  const value = String(text || "");
  const webEnabled = Boolean(options && options.webEnabled);
  const info = classify(value);
  if (info.platform) return null;
  if (info.sea) {
    if (info.seaArea) return "get_local_conditions";
    return info.foreignPlace
      ? (webEnabled ? "web_search" : null)
      : "get_local_conditions";
  }
  if (info.weather) {
    return info.foreignPlace
      ? (webEnabled ? "web_search" : null)
      : "get_local_conditions";
  }
  if (info.localInfo) return webEnabled ? "web_search" : null;
  return null;
}

/* 同一則要求來源時，依上一句的問題種類改寫第一輪強制工具。 */
function forceToolForTurn(text, options) {
  const settings = options || {};
  const base = forceToolFor(text, { webEnabled: settings.webEnabled });
  if (!settings.wantsSources) return base;
  if (settings.sourceKind === "web") return settings.webEnabled ? "web_search" : null;
  if (settings.sourceKind === "" && !base && !isPlatformText(text)) {
    return settings.webEnabled ? "web_search" : null;
  }
  return base;
}

module.exports = {
  forceToolFor: forceToolFor,
  forceToolForTurn: forceToolForTurn,
  isPlatformText: isPlatformText
};
