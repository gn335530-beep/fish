# 0015 上架草稿改由模型驅動：模型只回變更，程式驗證與基本模式

> **部分被 ADR-0017 取代（2026-12-08）**：交易房已移除；模型驅動上架仍有效。

## 背景

助手房的上架流程原本完全由規則引擎主導：釣客照固定順序回答魚種、尾數、處理方式、照片與售價，魚種或處理方式打錯字不會被修正，改草稿要先按「修改草稿」再逐項回答。即使 `LLM_ENABLED=true`，模型也只能回 `intent` 與 `slots`，草稿更新仍由規則決定，不能自然對話、不能修正錯字。

平台不能讓模型亂改價格、尾數或魚種，也不能讓模型代替釣客發布商品。因此需要一個折衷：模型理解釣客、回傳「草稿變更」與下一個動作，實際驗證、寫入與卡片時機仍由程式把關；模型失效時要能退回規則，不擋住交易。

## 決策

- **listing 模式改由模型驅動。** 當 conversation context 的 `mode === "listing"` 且草稿存在時，`POST /api/ai/reply` 改用 listing 契約：模型回傳 `reply_text`、`corrections`、`draft_changes`、`protected_names`、`condition_proposal`、`condition_ask` 與 `next_action`，後端再累積出 `correction_history` 與 `condition_ask_count`，取代原本的 `intent`／`slots`。
- **模型只回變更，程式寫入。** 模型不能直接寫資料庫、不能發布／下架／刪除商品；`draft_changes` 只接受 `fish_species`、`quantity`、`condition`、`price`、`price_per_taijin` 五個白名單欄位，官方代碼與照片不由模型提供。草稿寫入仍由前端套用並存進 conversation context。
- **數字嚴格防護。** `quantity`、`price`、`price_per_taijin` 必須出現在釣客這一則訊息，否則整輪丟棄（`LLM_GUARD_REJECTED`）。
- **魚種以官方代碼字典為唯一權威。** 合法別名保留原文；只有唯一候選才由後端帶入官方代碼，商品名稱仍是原文。多候選回問、查無問一次、釣客可保留原字串。錯字修正需原字串查無、修正後唯一候選、原值等於草稿、原字串不在 `protected_names`，後端會再驗一次。listing 只提供唯讀 `lookup_species` 工具，精確比對、不做模糊搜尋。
- **處理方式保留原句。** 只接受編輯距離 2 以內的錯字修正（草稿已有處理方式時原文須等於草稿現值，草稿還沒有時原文須來自釣客這一則訊息）；超過 10 字或只有數字／單位時整輪丟棄，由模型回問並顯示字數。縮短版存在 `condition_proposal`，只在 `condition_ask_count` 達兩次後接受、未達兩次時丟棄並降級為回問，釣客明確同意後才套用；長度縮短不寫入 `corrections`，`corrections` 只接受魚種與處理方式欄位。
- **卡片時機由程式把關，階段決定下一步。** `next_action` 只有 `ask`／`show_market_card`／`show_draft_card`／`none` 四種，但實際值由後端依草稿與 `market_quoted` 推導的四階段決定：收集（缺非價格欄位）→ 行情（`market_quoted` 為 `false`）→ 價格（價格為空）→ 草稿（全部完成）。模型輸出的 `next_action` 只作參考與 log；模型回 `ask`／`none` 但欄位已齊、回 `show_draft_card` 但行情卡未顯示、或回 `ask` 問價但照片未完成時，都由後端改回目前階段的正確動作。行情卡一定先於價格問題，查無行情顯示「暫無行情」後仍可問價；提前給價時保留價格，先補行情卡再直接顯示草稿卡。收集階段會移除模型的價格問句與按鈕指示，缺少固定問句時由後端補上。
- **回覆與草稿矛盾時重問一次。** 後端對模型回覆做通用矛盾檢查（回覆說「太長」但候選值合法、說還缺某欄位但草稿已有、說已更新但草稿沒變），也把守門驗證失敗的具體原因納入；檢查以句子為單位，避免後端補上的追問句被當成宣稱。發現問題就把「事實＋行動」回饋給模型、重問一次，第二次仍矛盾回 `LLM_GUARD_REJECTED` 退回規則。逾時、429、上游錯誤與格式錯誤不重問，剩餘時間不足也跳過。
- **基本模式。** 模型逾時、429、無金鑰、上游錯誤或格式錯誤時，前端把該房 `basic_mode` 設為 `true`、顯示一次「AI 暫時無法協助，已切換基本模式；你仍可完成上架」，改走規則引擎，草稿卡恢復「修改草稿」；`basic_mode` 寫進 context，開新助手房才重試模型。欄位驗證失敗只丟棄該輪、改用規則，不切換基本模式。`LLM_ENABLED=false` 是正常規則模式，不算故障、不顯示提示。
- **草稿卡按鈕由卡片資料決定。** 模型模式草稿卡只有「確認上架」與「取消上架」，不顯示「修改草稿」；基本／規則模式恢復「修改草稿」。
- **交易房不變。** 交易房永遠不呼叫 LLM；此限制沿用 ADR-0011。

## 取捨

- **好處**：釣客可用自然語言一次說出多個欄位、修正錯字；平台流程仍可預測、可測試，模型故障或額度用完時仍能完成上架；模型只碰白名單 context 與唯讀工具。
- **代價**：listing 每則訊息都會呼叫模型，免費層額度壓力增加；模型文字每次不同，測試只能驗欄位與行為；修正告知與卡片時機仍可能被模型誤導，需後端二次驗證。
- **刻意不做**：模型直接發布／下架／刪除商品；新增功能旗標；串流回覆；自動重試或排隊。

## 替代方案

- **模型＋寫入工具**：最自由，但需要完整權限與稽核，任何幻覺都可能造成實際交易錯誤。
- **維持規則引擎**：最穩定，但無法自然對話、無法修錯字。
- **模型回 `intent`／`slots` 但由前端理解上架**：與現狀相同，草稿更新仍由規則決定，無法做到「模型直接覆寫草稿」。

## 隱私

- 上架草稿欄位本來就是白名單摘要，已送給模型；`correction_history`、`protected_names`、`condition_proposal`、`condition_ask_count` 同屬白名單欄位，先經個資遮蔽再送出。
- 交易房對話仍不外送給任何 LLM。

**Status**: accepted（2026-11-22）

**Considered Options**:

- 模型＋寫入工具。
- 維持規則引擎。
- 模型回 `intent`／`slots` 但由前端理解上架。

**Consequences**:

- 取代 ADR-0011 對「上架流程由規則引擎執行」的限制；交易房不呼叫 LLM 的限制不變。
- `POST /api/ai/reply` 在 listing 模式新增 `listing` 契約；失敗仍回 200 + `handled:false`，錯誤碼維持既有語意（`LLM_INVALID_OUTPUT` 為格式錯誤，`LLM_GUARD_REJECTED` 為欄位驗證失敗）。
- conversation context 新增 `basic_mode`、`correction_history`、`protected_names`、`condition_proposal`、`condition_ask_count`；listing 模型 context 另含推導的 `stage` 與 `market_quoted`、`missing_fields`，`stage` 不寫入資料庫；舊草稿缺欄位視為空值，不需遷移。
- 草稿卡在模型模式不顯示「修改草稿」，由卡片資料 `hide_edit` 標記決定。
