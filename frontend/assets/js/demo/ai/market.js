/* 行情問答：名稱先查官方代碼字典，再用代碼查價格；多候選時回問。 */

import { getMarketQuote, getMarketQuoteByCode } from "../../api/market.js";
import { findRegion, normalizeCityName } from "../../shared/regions.js";
import { ensureCatalog, findSpeciesMention, findCatalogName } from "./species-catalog.js";
import { hintedSpecies } from "./llm-slots.js";
import { buildMarketQuoteCard } from "./market-quote-card.js";
import { candidateCode, candidateQuestion, matchCandidate, selectedName } from "./species-candidates.js";
import { INTENT } from "./intents.js";
import { detectIntent } from "./rules.js";

/* 先把縣市從句子拿掉，避免把「澎湖縣」當魚名。 */
function withoutRegion(text) {
  const region = findRegion(text);
  let rest = text;
  if (region) {
    rest = rest.replace(region, " ");
    const short = region.replace(/[市縣]$/, "");
    if (short) rest = rest.replace(short, " ");
  }
  return rest;
}

function replyWith(ctx, replies) {
  return { context: Object.assign({}, ctx, { market_pending: null }), replies: replies };
}

function candidateReply(ctx, name, candidates, requestedRegion) {
  return {
    context: Object.assign({}, ctx, {
      market_pending: {
        query: name,
        candidates: candidates,
        region: requestedRegion || null
      }
    }),
    replies: [{ text: candidateQuestion(name, candidates) }]
  };
}

async function quoteFor(query, byCode, ctx, requestedRegion, usedName) {
  let data;
  try {
    data = byCode
      ? await getMarketQuoteByCode(query, requestedRegion || null, 30)
      : await getMarketQuote(query, requestedRegion || null, 30);
  } catch (error) {
    const body = error && error.data ? error.data : {};
    if (body.code === "AMBIGUOUS_SPECIES") {
      return candidateReply(ctx, query, body.candidates || [], requestedRegion);
    }
    if (body.code === "SPECIES_NOT_FOUND") {
      return replyWith(ctx, [{ text: "查無此魚種代碼：「" + query + "」。" }]);
    }
    if (body.code === "CATALOG_UNAVAILABLE") {
      return replyWith(ctx, [{ text: "目前無法取得官方魚種代碼，請稍後再試。" }]);
    }
    return replyWith(ctx, [{ text: "暫無行情" }]);
  }
  if (!data || !data.found) return replyWith(ctx, [{ text: "暫無行情" }]);
  return replyWith(ctx, [{
    card: buildMarketQuoteCard(data, { speciesName: usedName })
  }]);
}

export async function marketReply(text, user, context, hints) {
  let ctx = context || {};
  const source = String(text || "").trim();

  if (ctx.market_pending) {
    const pending = ctx.market_pending;
    const picked = matchCandidate(source, pending.candidates || []);
    if (picked) {
      const usedName = selectedName(source, picked) ||
        (candidateCode(source) ? pending.query : "");
      return quoteFor(String(picked.species_code), true, ctx, pending.region, usedName);
    }
    ctx = Object.assign({}, ctx, { market_pending: null });
    if (detectIntent(source) !== INTENT.MARKET) return { handled: false, context: ctx };
  }

  const rest = withoutRegion(source);
  const hint = hintedSpecies(hints);
  const requestedRegion = findRegion(source) ||
    findRegion((hints && hints.region) || "") ||
    normalizeCityName((user && user.city) || "").trim();

  /* 模型給了官方代碼就依代碼查價，最精確；名稱與規則式抽取只是 fallback。 */
  if (hint.code) {
    return quoteFor(hint.code, true, ctx, requestedRegion, hint.name || findSpeciesMention(rest));
  }

  let name = hint.name;
  let catalogOk = true;
  if (!name) {
    name = findSpeciesMention(rest);
    if (!name) {
      catalogOk = await ensureCatalog();
      name = findCatalogName(rest);
    }
  }

  const codeMatch = source.match(/(?:^|[^\d])(\d{2,6})(?:[^\d]|$)/);
  if (!name && codeMatch) {
    return quoteFor(codeMatch[1], true, ctx, requestedRegion, "");
  }
  if (!name) {
    if (!catalogOk) {
      return replyWith(ctx, [{ text: "目前無法取得官方魚種代碼，請稍後再試。" }]);
    }
    return { context: ctx, replies: [{ text: "請問想查哪一種魚的行情？" }] };
  }

  return quoteFor(name, false, ctx, requestedRegion, name);
}
