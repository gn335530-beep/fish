/* 在地直回：直接執行在地工具並用固定格式回覆，不呼叫模型。 */

const conditions = require("./tools/conditions");
const { localReply } = require("./local-reply");
const { directReply } = require("./reply-output");
const { localSources, NO_SOURCE_TEXT } = require("./sources");

function replyText(result, wantsSources, sources) {
  const text = localReply(result);
  return wantsSources && !sources.length ? text + "\n" + NO_SOURCE_TEXT : text;
}

/* options.localTool 是本輪已決定的在地模式、縣市或海域。 */
async function reply(options) {
  const started = Date.now();
  const result = await conditions.run({}, {
    user: options.user,
    localEnabled: true,
    cwaApiKey: options.cwaApiKey,
    timeoutMs: options.timeoutMs,
    local: options.localTool
  });
  const toolRun = {
    name: "get_local_conditions",
    duration_ms: Date.now() - started,
    error_code: null
  };
  const sources = options.wantsSources ? localSources(result) : [];
  return directReply(options.baseLog, options.started,
    replyText(result, options.wantsSources, sources),
    { local: result },
    { sources: sources, tools: [toolRun] });
}

module.exports = { reply: reply };
