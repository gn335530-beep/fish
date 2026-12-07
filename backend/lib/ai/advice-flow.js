/* 釣魚建議前置：先取得完整海況包；缺資料或模型不可用時直接回資料，不呼叫模型。 */

const advice = require("./fishing-advice");
const localDirect = require("./local-direct");
const { localReply } = require("./local-reply");
const { directReply } = require("./reply-output");
const { localSources, NO_SOURCE_TEXT } = require("./sources");

const FALLBACK_TEXT = "這輪無法產生釣魚建議，先提供海況資料。";

function sourceParts(text, wantsSources, local) {
  const sources = wantsSources ? localSources(local) : [];
  return {
    text: wantsSources && !sources.length ? text + "\n" + NO_SOURCE_TEXT : text,
    sources: sources
  };
}

function direct(options, text, local, tools, logErrorCode) {
  const parts = sourceParts(text, options.wantsSources, local);
  return directReply(options.baseLog, options.started, parts.text, { local: local }, {
    sources: parts.sources,
    tools: tools || [],
    logErrorCode: logErrorCode || null
  });
}

function fallback(options) {
  const text = localReply(options.local) + "\n" + FALLBACK_TEXT;
  return direct(options, text, options.local, options.tools, options.logErrorCode);
}

/* 回傳 { reply } 代表已可直接回覆；否則回傳可供模型預填的完整資料。 */
async function prepare(options) {
  const run = await localDirect.run({
    user: options.user,
    cwaApiKey: options.cwaApiKey,
    timeoutMs: options.timeoutMs,
    local: options.local
  });
  const missing = advice.missingText(run.result);
  if (missing) {
    return { reply: direct(options, missing, run.result, [run.toolRun]) };
  }
  if (options.configError) {
    return { reply: fallback({
      baseLog: options.baseLog,
      started: options.started,
      wantsSources: options.wantsSources,
      local: run.result,
      tools: [run.toolRun]
    }) };
  }
  return { local: run.result, toolRun: run.toolRun };
}

module.exports = {
  prepare: prepare,
  fallback: fallback,
  FALLBACK_TEXT: FALLBACK_TEXT
};
