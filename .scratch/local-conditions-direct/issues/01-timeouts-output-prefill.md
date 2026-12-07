# 01: 期限、輸出上限與預填預設

**What to build:** 一般 LLM 回覆有 15 秒總期限，釣魚建議可使用 12 秒期限，在地直回可使用 6 秒工具期限；模型輸出上限降為 1024 tokens；`LLM_PREFILL_TOOL` 未設定時預設開啟。這是後續直回與釣魚建議的設定基礎，也先讓一般 LLM 問題有更長的完成時間。

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `LLM_TIMEOUT_MS` 預設 15000、`LLM_ADVICE_TIMEOUT_MS` 預設 12000、`LOCAL_TIMEOUT_MS` 預設 6000，且都能用環境變數覆寫。
- [x] `LLM_PREFILL_TOOL` 未設定時視為開啟。
- [x] 模型呼叫的 `maxOutputTokens` 是 1024；500 字以內的回覆仍可完整輸出。
- [x] 用可調期限與假 provider 驗證：模型在舊 8 秒上限之後、新 15 秒上限之前完成時仍成功，不需要實際等待 15 秒。
- [x] 既有一般 LLM 行為、錯誤映射與 429 重試行為不變。

## Comments

- 2026-12-08：已完成。`llmConfig` 新增一般 15 秒、釣魚建議 12 秒、在地工具 6 秒三個期限，`LLM_PREFILL_TOOL` 預設開啟，provider 輸出上限統一 1024。`ai-config.test.js` 驗證預設值、環境變數覆寫與新期限下的假 provider 回覆；既有 429、錯誤映射與 500 字回覆測試維持通過。
