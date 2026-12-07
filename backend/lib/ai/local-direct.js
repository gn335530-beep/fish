/* 在地工具執行與直回：直接取得結果並用固定格式回覆，不呼叫模型。 */

const conditions = require("./tools/conditions");
const { localReply } = require("./local-reply");
const { directReply } = require("./reply-output");
const { localSourceParts } = require("./sources");

/* 在地直回文字與來源：工具結果轉固定段落，模型失敗後備也共用。 */
function sourceParts(result, wantsSources) {
  return localSourceParts(localReply(result), result, wantsSources);
}

/* options.local 是本輪已決定的在地模式、縣市或海域。 */
async function run(options) {
  const started = Date.now();
  const result = await conditions.run({}, {
    user: options.user,
    localEnabled: true,
    cwaApiKey: options.cwaApiKey,
    timeoutMs: options.timeoutMs,
    local: options.local
  });
  return {
    result: result,
    toolRun: {
      name: "get_local_conditions",
      duration_ms: Date.now() - started,
      error_code: null
    }
  };
}

async function reply(options) {
  const runResult = await run(options);
  const parts = sourceParts(runResult.result, options.wantsSources);
  return directReply(options.baseLog, options.started, parts.text,
    { local: runResult.result },
    { sources: parts.sources, tools: [runResult.toolRun] });
}

/* 模型在取得在地結果後才失敗：用同一輪結果組後備，不重查上游。 */
function fallback(options) {
  const parts = sourceParts(options.result, options.wantsSources);
  return directReply(options.baseLog, options.started, parts.text,
    { local: options.result },
    {
      sources: parts.sources,
      tools: options.tools || [],
      logErrorCode: options.logErrorCode || null
    });
}

module.exports = { reply: reply, run: run, fallback: fallback };
