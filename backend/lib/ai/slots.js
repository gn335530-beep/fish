/* 一般 AI 輸出的 slots 驗證：白名單欄位、型別與長度；供 validate.js 使用。 */

const { isPlainObject } = require("./json");
const { llmError } = require("./error");
const { MAX_CONDITION } = require("../condition-rules");

/* EDIT_FIELDS 與前端 llm-slots.js 的 DRAFT_SLOTS 有重疊欄位，改任一邊要同步另一邊。 */
const EDIT_FIELDS = ["fish_species", "quantity", "condition", "photo_url", "price"];

function invalidOutput() {
  return llmError("LLM_INVALID_OUTPUT");
}

function validString(value, max) {
  return typeof value === "string" && value.trim() !== "" && value.length <= max;
}

function sanitizeSlots(raw) {
  if (raw == null) return {};
  if (!isPlainObject(raw)) throw invalidOutput();
  const slots = {};

  if (raw.fish_species !== undefined) {
    if (!validString(raw.fish_species, 30)) throw invalidOutput();
    slots.fish_species = raw.fish_species.trim();
  }
  if (raw.species_code !== undefined && raw.species_code !== null) {
    if (!Number.isInteger(Number(raw.species_code)) || Number(raw.species_code) <= 0) {
      throw invalidOutput();
    }
    slots.species_code = Number(raw.species_code);
  }
  if (raw.quantity !== undefined) {
    if (!Number.isInteger(raw.quantity) || raw.quantity <= 0) throw invalidOutput();
    slots.quantity = raw.quantity;
  }
  if (raw.condition !== undefined) {
    if (!validString(raw.condition, MAX_CONDITION)) throw invalidOutput();
    slots.condition = raw.condition.trim();
  }
  ["price", "price_per_taijin"].forEach(function (key) {
    if (raw[key] === undefined) return;
    if (!Number.isFinite(raw[key]) || raw[key] <= 0) throw invalidOutput();
    slots[key] = raw[key];
  });
  if (raw.region !== undefined) {
    if (!validString(raw.region, 20)) throw invalidOutput();
    slots.region = raw.region.trim();
  }
  if (raw.edit_field !== undefined) {
    if (EDIT_FIELDS.indexOf(raw.edit_field) === -1) throw invalidOutput();
    slots.edit_field = raw.edit_field;
  }
  if (raw.edit_value !== undefined) {
    if (raw.edit_field === undefined) throw invalidOutput();
    const typed = typeof raw.edit_value;
    if (typed !== "string" && typed !== "number") throw invalidOutput();
    if (raw.edit_field === "quantity" || raw.edit_field === "price") {
      const numeric = Number(raw.edit_value);
      if (!Number.isFinite(numeric) || numeric <= 0) throw invalidOutput();
      slots.edit_value = numeric;
    } else {
      slots.edit_value = raw.edit_value;
    }
  }
  return slots;
}

module.exports = {
  sanitizeSlots: sanitizeSlots
};
