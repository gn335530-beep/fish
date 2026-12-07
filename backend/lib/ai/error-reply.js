/* AI 回覆失敗：在地結果後備、未來天氣與國外天氣例外，其餘映射成既有錯誤。 */

const adviceFlow = require("./advice-flow");
const localDirect = require("./local-direct");
const { directReply, foreignWeatherFailure, WEATHER_FAILED_TEXT } = require("./reply-output");
const { withSourceNote } = require("./sources");
const { failure, mapError, webFailureCode } = require("./result");
const { logReply } = require("./log");

function futureWeatherFailure(options) {
  return directReply(options.baseLog, options.started,
    withSourceNote(WEATHER_FAILED_TEXT, options.wantsSources), {}, {
      tools: options.tools || [],
      logErrorCode: options.logErrorCode || null
    });
}

/* 非可重試錯誤才用已取得的在地資料；429 等錯誤保留重試語意。 */
function fallbackForLocalError(options, mapped) {
  if (options.futureWeather) {
    return futureWeatherFailure({
      baseLog: options.baseLog,
      started: options.started,
      wantsSources: options.wantsSources,
      tools: options.report.toolRuns,
      logErrorCode: mapped.code
    });
  }
  if (options.fishingTurn && options.adviceData && options.adviceData.local) {
    return adviceFlow.fallback({
      baseLog: options.baseLog,
      started: options.started,
      wantsSources: options.wantsSources,
      localResult: options.adviceData.local,
      tools: options.report.toolRuns,
      logErrorCode: mapped.code
    });
  }
  if (!options.report.local) return null;
  return localDirect.fallback({
    baseLog: options.baseLog,
    started: options.started,
    wantsSources: options.wantsSources,
    result: options.report.local,
    tools: options.report.toolRuns,
    logErrorCode: mapped.code
  });
}

function replyForError(options) {
  const mapped = mapError(options.error);
  if (!mapped.retryable) {
    const local = fallbackForLocalError(options, mapped);
    if (local) return local;
  }
  const webFailure = options.foreignWeather ? webFailureCode(options.report) : "";
  if (webFailure) {
    return directReply(options.baseLog, options.started,
      foreignWeatherFailure(options.wantsSources), {}, { logErrorCode: webFailure });
  }
  logReply(Object.assign({}, options.baseLog, {
    intent: options.intent,
    tokens: options.report.usage,
    duration_ms: Date.now() - options.started,
    error_code: mapped.code,
    tools: options.report.toolRuns
  }));
  return failure(mapped.code, mapped.retryable);
}

module.exports = {
  futureWeatherFailure: futureWeatherFailure,
  replyForError: replyForError
};
