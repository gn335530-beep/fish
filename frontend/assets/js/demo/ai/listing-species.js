/* 上架魚種：用名稱查官方代碼；單一候選自動採用，多候選回問，查無也不擋上架。 */

import { lookupSpecies } from "../../api/market.js";
import { candidateQuestion } from "./species-candidates.js";

export async function resolveCandidates(name) {
  const text = String(name || "").trim();
  if (!text) return [];
  try {
    const data = await lookupSpecies(text);
    return (data && data.candidates) || [];
  } catch (error) {
    return [];
  }
}

export function candidateReply(context, name, candidates) {
  return {
    context: Object.assign({}, context, {
      listing_pending: { name: name, candidates: candidates },
      market_quoted: false
    }),
    replies: [{ text: candidateQuestion(name, candidates) }]
  };
}
