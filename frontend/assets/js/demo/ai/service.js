/* 規則式 AI：意圖路由與上架槽位追問。之後換 LLM 只需改這支。 */

import { INTENT } from "./intents.js";
import { detectIntent, isCancelListing } from "./rules.js";
import { mergeDraft } from "./draft.js";
import { normalize, advance, withDraft, startListing, continueListing, requestCancel, dismissCancel } from "./listing.js";
import { editText, editPhoto, askDraftEdit, chooseEditField } from "./editing.js";
import { marketReply } from "./market.js";
import { matchCandidate } from "./species-candidates.js";
import { resetReply } from "./reset.js";
import { GUIDE_TEXT } from "./texts.js";

/* ---- 上架照片 ---- */

export async function handlePhoto(context, photoUrl, user) {
  const ctx = normalize(context);
  const edited = editPhoto(ctx, photoUrl);
  if (edited) return edited;
  if (ctx.mode !== "listing" || !ctx.draft) {
    return { context: ctx, replies: [{ text: "照片收到，但目前沒有進行中的上架。" }] };
  }
  const draft = mergeDraft(ctx.draft, { photo_url: photoUrl });
  return advance(withDraft(ctx, draft), user);
}

/* ---- 對外單一入口 ---- */

export async function handleText(context, text, user) {
  let ctx = normalize(context);
  const source = String(text || "").trim();

  const edited = editText(ctx, source);
  if (edited) {
    if (!edited.refresh_market) return edited;
    const refreshed = await advance(edited.context, user);
    return {
      context: refreshed.context,
      replies: edited.replies.concat(refreshed.replies)
    };
  }

  if (ctx.choosing_edit && isCancelListing(source)) {
    return requestCancel(Object.assign({}, ctx, { choosing_edit: null }));
  }
  if (ctx.choosing_edit) {
    const chosen = chooseEditField(ctx, source);
    if (!chosen.refresh_market) return chosen;
    const refreshed = await advance(chosen.context, user);
    return {
      context: refreshed.context,
      replies: chosen.replies.concat(refreshed.replies)
    };
  }

  if (ctx.listing_pending) {
    const pending = ctx.listing_pending;
    const picked = matchCandidate(source, pending.candidates || []);
    if (picked) {
      const draft = mergeDraft(ctx.draft, { species_code: picked.species_code });
      const next = withDraft(Object.assign({}, ctx, { listing_pending: null }), draft, {
        market_quoted: false
      });
      return advance(next, user);
    }
    ctx = Object.assign({}, ctx, { listing_pending: null });
  }

  if (ctx.market_pending) {
    const pending = await marketReply(source, user, ctx);
    if (pending.handled !== false) return { context: pending.context || ctx, replies: pending.replies };
    ctx = pending.context;
  }

  if (ctx.mode === "listing" && ctx.draft) return continueListing(ctx, source, user);

  const intent = detectIntent(source);
  if (intent === INTENT.SELL) {
    return startListing(source, user, ctx);
  }
  if (intent === INTENT.CANCEL) {
    return resetReply();
  }
  if (intent === INTENT.MARKET) {
    const result = await marketReply(source, user, ctx);
    return { context: result.context || ctx, replies: result.replies };
  }

  return {
    context: ctx,
    replies: [{ text: GUIDE_TEXT }]
  };
}

export {
  askDraftEdit, requestCancel, dismissCancel
};
