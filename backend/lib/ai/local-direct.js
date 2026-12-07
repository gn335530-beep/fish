/* 在地工具執行與直回：直接取得結果並用固定格式回覆，不呼叫模型。 */

const conditions = require("./tools/conditions");
const { localReply } = require("./local-reply");
const { directReply } = require("./reply-output");
const { localSources, NO_SOURCE_TEXT } = require("./sources");

function replyText(result, wantsSources, sources) {
  const text = localReply(result);
  return wantsSources && !sources.length ? text + "\n" + NO_SOURCE_TEXT : text;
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
  const sources = options.wantsSources ? localSources(runResult.result) : [];
  return directReply(options.baseLog, options.started,
    replyText(runResult.result, options.wantsSources, sources),
    { local: runResult.result },
    { sources: sources, tools: [runResult.toolRun] });
}

module.exports = { reply: reply, run: run };
