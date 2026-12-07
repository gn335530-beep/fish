/* AI 回覆流程：開關、設定、歷史、輸出驗證、log 與錯誤映射；工具迴圈見 tool-loop。 */

const { llmConfig, configError } = require("./config");
const localContext = require("./local-context");
const localDirect = require("./local-direct");
const adviceFlow = require("./advice-flow");
const advice = require("./fishing-advice");
const sourceRequest = require("./source-request");
const { parseOutput, normalizeOutput, finalIntent, isPlatformIntent } = require("./validate");
const tools = require("./tools");
const toolLoop = require("./tool-loop");
const { logReply } = require("./log");
const { failure, mapError, webFailureCode } = require("./result");
const { llmError } = require("./error");
const listing = require("./listing");
const { directReply, foreignWeatherFailure, localFallback, replySuffix, NO_PRODUCTS_TEXT } =
  require("./reply-output");
const { prepareTurn } = require("./prepare");

function failReply(code, retryable, baseLog, started, intent) {
  logReply(Object.assign({}, baseLog, {
    intent: intent || null,
    duration_ms: Date.now() - started,
    error_code: code
  }));
  return failure(code, retryable);
}

async function reply(options) {
  const started = Date.now();
  const config = llmConfig();
  const configProblem = configError(config);
  const baseLog = {
    request_id: options.requestId,
    user_id: options.user && options.user.id,
    conversation_id: options.conversation.id
  };
  const report = { toolRuns: [], usage: { input: 0, output: 0, total: 0 } };
  let intent = null;

  /* 上架草稿仍需要模型；關閉或缺少金鑰時維持原本的靜默 fallback。 */
  if (listing.isListingContext(options.context)) {
    if (configProblem) return failReply(configProblem, false, baseLog, started);
    return listing.reply(options, config, baseLog, started);
  }

  /* 只有天氣、海況、潮汐（含反問縣市／海域與地名回答）能在 LLM 關閉時繼續。 */
  if (configProblem &&
    !localContext.isDirectCapable(options.message.text, options.conversation.id)) {
    return failReply(configProblem, false, baseLog, started);
  }

  const webEnabled = config.webSearch && Boolean(config.tavilyApiKey);
  const prepared = await prepareTurn(options, config, webEnabled, baseLog, started);
  if (prepared.reply) return prepared.reply;
  const { input, local, wantsSources, foreignWeather, wantsAdvice, forceTool } = prepared;
  const toolBase = {
    user: options.user,
    cwaApiKey: config.cwaApiKey,
    local: localContext.toolContext(local)
  };

  /* 天氣、海況、潮汐直回：不呼叫模型，也不受 LLM 開關與金鑰影響。 */
  if (local.mode && !wantsAdvice) {
    try {
      return await localDirect.reply(Object.assign({
        baseLog: baseLog, started: started, wantsSources: wantsSources,
        timeoutMs: config.localTimeoutMs
      }, toolBase));
    } catch (error) {
      const mapped = mapError(error);
      return failReply(mapped.code, mapped.retryable, baseLog, started, "CHAT");
    }
  }

  /* 釣魚建議先取得資料；缺資料或無法使用模型時直接回缺少項目／後備資料。 */
  const fishingTurn = Boolean(wantsAdvice && local.mode === "sea");
  const adviceDeadline = started + config.adviceTimeoutMs;
  if (configProblem && !fishingTurn) return failReply(configProblem, false, baseLog, started);

  let adviceData = null;
  try {
    if (fishingTurn) {
      adviceData = await adviceFlow.prepare(Object.assign({
        baseLog: baseLog, started: started, wantsSources: wantsSources, configError: configProblem
      }, toolBase, {
        timeoutMs: Math.max(1, Math.min(config.localTimeoutMs, adviceDeadline - Date.now()))
      }));
      if (adviceData.reply) return adviceData.reply;
    }

    const advicePrefill = fishingTurn && config.prefillTool;
    if (fishingTurn && !advicePrefill) report.toolRuns.push(adviceData.toolRun);

    const loop = await toolLoop.run(input, {
      timeoutMs: fishingTurn ? Math.max(1, adviceDeadline - Date.now()) : config.timeoutMs,
      searchTimeoutMs: config.searchTimeoutMs,
      toolDefs: advicePrefill ? [] :
        tools.definitions({ webEnabled: webEnabled, localEnabled: !foreignWeather }),
      forceTool: advicePrefill ? null : forceTool,
      prefillTool: config.prefillTool,
      prefilledLocal: advicePrefill ? adviceData.local : null,
      prefilledRun: advicePrefill ? adviceData.toolRun : null,
      localTimeoutMs: config.localTimeoutMs,
      toolCtx: Object.assign({
        webEnabled: webEnabled, localEnabled: !foreignWeather, tavilyApiKey: config.tavilyApiKey
      }, toolBase)
    }, report);

    if (foreignWeather && !loop.webResults.length) {
      return directReply(baseLog, started, foreignWeatherFailure(wantsSources));
    }

    const parsed = parseOutput(loop.raw.text);
    if (!isPlatformIntent(parsed.intent)) {
      const fallback = localFallback(loop.toolResults.local, {
        wantsAdvice: wantsAdvice,
        wantsSources: wantsSources
      });
      if (fallback) {
        return directReply(baseLog, started, fallback.text, fallback.toolResults);
      }
    }

    const productToolUsed = report.toolRuns.some(function (run) {
      return run.name === "search_products" && !run.error_code;
    });
    if (parsed.intent === "PRODUCT_RECOMMEND" && !productToolUsed) {
      throw llmError("LLM_GUARD_REJECTED");
    }
    const products = Array.isArray(loop.toolResults.products) ? loop.toolResults.products : [];
    if (parsed.intent === "PRODUCT_RECOMMEND" && productToolUsed && !products.length) {
      /* 有查商品但沒有符合結果：回文字，不進商品推薦卡流程。 */
      parsed.intent = "CHAT";
      parsed.reply_text = NO_PRODUCTS_TEXT;
    }

    intent = finalIntent(parsed.intent, loop.webResults);
    const scope = loop.productRegion || "全省";
    const includeSources = wantsSources && !isPlatformIntent(parsed.intent);
    const sources = includeSources
      ? sourceRequest.sourcesFromTools({
        local: loop.toolResults.local,
        webResults: loop.webResults
      })
      : [];
    const output = normalizeOutput(Object.assign({}, parsed, { intent: intent }), {
      userText: options.message.text, localMode: local.mode,
      toolResults: loop.toolResults,
      toolNames: report.toolRuns.filter(function (run) { return !run.error_code; })
        .map(function (run) { return run.name; }),
      webResults: loop.webResults,
      includeSources: includeSources,
      sources: sources,
      replySuffix: replySuffix(intent, parsed.reply_text, scope)
    });
    if (loop.toolResults.market && loop.toolResults.market.found === false) {
      const text = output.reply_text || "";
      if (text && (/\d/.test(text) || text.indexOf("暫無行情") === -1)) {
        throw llmError("LLM_GUARD_REJECTED");
      }
    }
    if (intent === "WEB" && !loop.webResults.length) throw llmError("LLM_GUARD_REJECTED");
    if (wantsAdvice || (local.active && local.mode)) {
      advice.assertSafe(output.reply_text, { advice: wantsAdvice });
    }

    logReply(Object.assign({}, baseLog, {
      intent: output.intent,
      tokens: report.usage,
      duration_ms: Date.now() - started,
      error_code: null,
      tools: report.toolRuns
    }));
    return Object.assign({ handled: true }, output, { error_code: null, retryable: false });
  } catch (error) {
    const mapped = mapError(error);
    if (fishingTurn && adviceData && adviceData.local && !mapped.retryable) {
      return adviceFlow.fallback({
        baseLog: baseLog, started: started, wantsSources: wantsSources,
        localResult: adviceData.local, tools: report.toolRuns, logErrorCode: mapped.code
      });
    }
    const webFailure = foreignWeather ? webFailureCode(report) : "";
    if (webFailure) {
      return directReply(baseLog, started, foreignWeatherFailure(wantsSources), {},
        { logErrorCode: webFailure });
    }
    logReply(Object.assign({}, baseLog, {
      intent: intent,
      tokens: report.usage,
      duration_ms: Date.now() - started,
      error_code: mapped.code,
      tools: report.toolRuns
    }));
    return failure(mapped.code, mapped.retryable);
  }
}

module.exports = { reply: reply };
