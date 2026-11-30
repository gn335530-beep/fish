/* listing 模式：模型驅動的上架草稿變更與回覆契約。
   只回草稿變更與下一個動作，不寫資料庫、不發布商品；驗證與防護由 listing-result 把關。 */

const toolLoop = require("./tool-loop");
const tools = require("./tools");
const { mapError, failure } = require("./result");
const { historyFor, contextSummary } = require("./history");
const { logReply } = require("./log");
const { remainingMs } = require("../deadline");
const { LISTING_PROMPT } = require("./listing-prompt");
const { parseListingOutput } = require("./listing-validate");
const draftHelpers = require("./listing-draft");
const species = require("./listing-species");
const { buildResult } = require("./listing-result");

function isListingContext(context) {
  return !!context && context.mode === "listing" && !!context.draft;
}

function logListing(baseLog, started, errorCode, report) {
  logReply(Object.assign({}, baseLog, {
    intent: "SELL",
    tokens: report.usage,
    duration_ms: Date.now() - started,
    error_code: errorCode,
    tools: report.toolRuns
  }));
}

/* 模型上下文附上目前草稿魚種的精確候選，讓模型不用猜。 */
async function buildInput(options, config, deadline) {
  const context = contextSummary(options.context);
  const draft = options.context.draft || {};
  context.missing_fields = draftHelpers.missingFields(draft);
  if (draft.fish_species) {
    const budget = Math.min(remainingMs(deadline), 3000);
    const found = await species.lookup(draft.fish_species, budget);
    context.species_lookup = {
      name: draft.fish_species,
      available: found.available,
      candidates: found.candidates
    };
  }
  return {
    model: config.model,
    timeoutMs: remainingMs(deadline),
    system: LISTING_PROMPT,
    context: context,
    messages: historyFor(options.conversation.id, options.message)
  };
}

async function reply(options, config, baseLog, started) {
  const report = { toolRuns: [], usage: { input: 0, output: 0, total: 0 } };
  const deadline = started + config.timeoutMs;
  try {
    const input = await buildInput(options, config, deadline);
    /* 只提供唯讀的官方字典工具；模型不能用 listing 工具做任何寫入。 */
    const loop = await toolLoop.run(input, {
      timeoutMs: remainingMs(deadline),
      searchTimeoutMs: remainingMs(deadline),
      toolDefs: tools.listingDefinitions(),
      toolCtx: { timeoutMs: remainingMs(deadline) }
    }, report);
    const parsed = parseListingOutput(loop.raw.text);
    const result = await buildResult(parsed, options.context, options.message.text, config);
    logListing(baseLog, started, null, report);
    return result;
  } catch (error) {
    const mapped = mapError(error);
    logListing(baseLog, started, mapped.code, report);
    return failure(mapped.code, mapped.retryable);
  }
}

module.exports = {
  isListingContext: isListingContext,
  reply: reply
};
