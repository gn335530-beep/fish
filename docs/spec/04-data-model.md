# 04 資料模型

資料存在 `backend/db.json`（json-server 的 lowdb 執行時檔，不進版控）。可提交的示範資料在 `backend/db.seed.json`，第一次啟動時複製成執行時檔。種子圖片放在 `backend/seed-assets/`（進版控），掛在 `/uploads` 下提供；只有使用者執行時上傳的圖片寫入不進版控的 `backend/uploads/`。沒有資料庫、沒有遷移工具；改 schema 就是改 JSON。

## 1. 集合總覽

| 集合 | 筆數（2026-11-10） | 狀態 |
| --- | ---: | --- |
| `users` | 4 | ✅ |
| `products` | 12 | ✅ |
| `counters` | 1（`products_20261110`） | ✅ 每日商品流水號；硬刪後不重用 |
| `conversations` | 5 | ✅（助手房可多間；交易房由開啟交易房建立） |
| `messages` | 210 | ✅ |
| `deals` | 7 | ✅ 草稿由開啟交易房建立；種子另有 7 筆 `CONFIRMED` 示範訂單 |
| `reviews` | 10 | ✅ 成交後由 `POST /api/reviews/submit` 寫入；種子有 10 筆雙向示範評價 |
| `market_prices` | 0（第一次查詢後建立） | ✅ 只存平均價、交易量與養殖旗標；以 `species_code` 為鍵 |
| `market_species_catalog` | 0（第一次查詢後建立） | ✅ 官方新鮮代碼字典 |
| `market_catalog_state` | 0（第一次查詢後建立） | ✅ 字典同步狀態與 24 小時快取 |
| `market_locations` | 21 | ✅ 21 個市場對照；未確認市場不參與縣市加權 |
| `market_fetch_state` | 0（第一次查詢後建立） | ✅ 每個官方代碼一筆快取狀態 |

> `db.json` 是開發資料，筆數會隨測試變動；上表只是寫這份文件時的快照。個人資訊頁的示範資料另需補 `CONFIRMED` 訂單、訂單項目與 reviews，見 `.scratch/personal-profile/spec.md`。

## 2. 識別碼與序號

| 對象 | 格式 | 規則 |
| --- | --- | --- |
| 使用者 | 整數 | 目前最大值 + 1 |
| 商品 | `prd_YYYYMMDD_NNN` | 以台灣時間取日期；`max(當日現有最大流水號, counters 值) + 1`，並寫回 `counters`。硬刪後不重用 |
| 對話 | `conv_YYYYMMDD_NNN` | 同上 |
| 訊息 | `msg_YYYYMMDD_NNN` + `seq` | `seq` 是**全域**單調遞增，不是每個房間各自編號 |
| 訂單 | `deal_YYYYMMDD_NNN` | 同上（草稿已實作） |
| 評價 | `rev_YYYYMMDD_NNN` | 同上（目標） |

`seq` 全域遞增是刻意的：輪詢用「大於上次序號」取增量，同毫秒的多則訊息也不會漏。

**商品流水號計數器**：`counters` 只存每日商品流水號，不保留商品內容。

```jsonc
{ "id": "products_20261108", "value": 3 }
```

## 3. `users`

| 欄位 | 型態 | 說明 |
| --- | --- | --- |
| `id` | number | |
| `username` | string | 手機號碼，唯一；可透過設定頁修改，登入帳號也跟著改變 |
| `password` | string | **明文**（已知缺陷） |
| `display_name` | string | 暱稱 |
| `avatar_url` | string | 頭像網址（`/uploads/...`）；可為空，空時顯示名字首字 |
| `is_verified` | boolean | |
| `completed_deals` | number | 成交筆數 |
| `rating_score` | number | 平均星等 |
| `review_count` | number | 評價數 |
| `no_show_count` | number | 臨時放鳥次數 |
| `is_blacklisted` | boolean | 未到 3 次後為真 |
| `city` / `district` / `address_line` | string | 地址三段；`city` 註冊時必填，區可後補；`address_line` 保留舊資料，設定頁不再編輯 |
| `seller_terms_accepted_at` | string \| null | 第一次販賣確認時間；有值就永久跳過法規告知 |
| `bank_code` / `bank_account` / `bank_account_name` | string | 不對外回傳 |

**回應時衍生**（不落庫）：`display_address` = 三段串接；`region` = `city`。密碼與三個銀行欄位一律移除。

**公開個人資訊**（`GET /api/users/:id`）只回 `id`、`display_name`、`avatar_url`、`region`、`is_verified`、`completed_deals` 與角色評分；**不回** `username`、`password`、地址、銀行欄位、`seller_terms_accepted_at`。

**角色評分**（不落庫）：整體 `rating_score`／`review_count` 保留；作為釣客的評分用 `reviewer_role = buyer` 的評價計算，作為買家的評分用 `reviewer_role = seller` 的評價計算。角色評分只在讀取時算，不新增欄位。

## 4. `products`

| 欄位 | 型態 | 說明 |
| --- | --- | --- |
| `id` | string | |
| `seller_id` | number | 由 Token 決定，不由 client 傳 |
| `client_request_id` | string \| null | 內部發布識別碼；同釣客同值重送只建立一筆，商品 API 不外露 |
| `title` | string | 伺服器產生：`{魚種}（{尾數}尾 / {處理}）` |
| `fish_species` | string | 使用者說的魚種名稱（未知魚種也存這裡） |
| `species_code` | number \| null | 對到官方代碼才有；未回填舊商品 |
| `weight_kg` | number \| null | 選填／legacy；新商品可省略，舊資料保留但不顯示 |
| `quantity` | number | 總尾數 |
| `sold_quantity` | number | 已成交尾數，系統維護 |
| `condition` | string | 自由文字，最多 10 字 |
| `photo_url` | string | `/uploads/xxx.jpg`；種子圖來自 `backend/seed-assets/`，使用者上傳來自 `backend/uploads/` |
| `price` | number | **上架整批售價（元）**；必填，使用者明確輸入時原樣保留（可含小數），訂單／協議使用 |
| `price_per_taijin` | number \| null | 上架每台斤售價（元）；可空 |
| `price_auto` | boolean | legacy；新商品一律 `false`，舊資料可能為 `true`，畫面不顯示 |
| `region` | string | 縣市 |
| `location` | string | 完整地點，預設為個人地址 |
| `catch_time` | string | ISO 時間 |
| `created_at` | string | ISO 時間 |
| `listed_at` | string | 最近一次上架時間；建立時等於 `created_at`，重新上架時更新為 now |
| `delisted_at` | string \| null | 下架時間；未下架為 `null`，重新上架時清空 |

**衍生**（讀取時算，不落庫）：`reserved_quantity`、`available`、`unit_price`、`avg_weight_kg`、`status`。

**變更（#24、#27、2026-10-28）**：新增 `price_per_taijin`、`price_auto`；移除 `market_reference_price`、`market_snapshot`；`condition` 不再限定四種。

**變更（交易房改版）**：`price` 改為必填；`price_per_taijin` 選填；不再自動計算整批，`price_auto` 只保留舊資料。`weight_kg` 改為選填／legacy。標題格式改為 `{魚種}（{尾數}尾 / {處理}）`。

**變更（2026-10-29）**：商品移除 `species_id` 與 `species_latin`，新增可選 `species_code`。啟動正規化會清除舊欄位、保留 `fish_species`，並把舊商品的 `species_code` 設為 `null`，不自動回填。

**變更（2026-11-08）**：新增 `listed_at`、`delisted_at`；既有商品啟動時回填 `listed_at = created_at`。商品可下架、重新上架與硬刪；刪除不新增 `deleted_at`，也不刪照片檔。商品 ID 另存於 `counters`，避免硬刪後重用。

**變更（2026-11-17）**：新增內部 `client_request_id`；同一釣客重送相同值時回傳第一次建立的商品，不再新增。沒有此欄位的舊商品維持原行為；硬刪商品後不保留額外識別碼紀錄。

**索引需求**：`seller_id`、`region`、`fish_species`、`listed_at`、`created_at`（目前是線性掃描，資料量小可接受）。

## 5. `conversations`

| 欄位 | 型態 | 助手房 | 交易房 |
| --- | --- | --- | --- |
| `id` | string | ✓ | ✓ |
| `type` | `assistant` \| `deal` | `assistant` | `deal` |
| `user_ids` | number[] | `[userId]` | `[buyerId, sellerId]` |
| `buyer_id` | number \| null | `null` | 買家 |
| `seller_id` | number \| null | `null` | 釣客 |
| `mode` | `AI` \| `HUMAN` | `AI` | `HUMAN` |
| `context` | object \| null | ✓ | `null` |
| `read_at` | `{ [userId]: ISO }` | ✓ | ✓ |
| `cleared_before_seq` | number | ✓（可缺） | 不使用 |
| `archived` | boolean | ✓（legacy，未使用） | ✓（legacy，未使用） |
| `created_at` / `last_message_at` | string | ✓ | ✓ |

**助手房 `context`**

```jsonc
{
  "mode": "idle | listing | shopping",
  "draft": {
    "fish_species", "species_code", "quantity", "condition", "photo_url",
    "price", "price_per_taijin"
  },
  "last_cards": ["prd_...", "prd_..."],
  "market_quoted": false,
  "choosing_edit": null,
  "pending_sale_text": null,
  "awaiting_consent": false,
  "basic_mode": false,
  "correction_history": [],
  "protected_names": [],
  "condition_proposal": null,
  "condition_ask_count": 0
}
```

`pending_sale_text` 只在法規告知期間有值；`awaiting_consent` 標記等待法規確認。確認後用它進入 listing、兩者清空；取消後也清空。`seller_terms_accepted_at` 一旦寫入永久有效，不因法規文字更新重問。`market_quoted` 標記這份草稿已實際顯示行情卡（或「暫無行情」），顯示後才設為 `true`；魚種改變時重設，只改尾數、處理方式或照片不重設。`choosing_edit` 標記正在等待使用者選擇要修改的草稿欄位。

`basic_mode` 預設 `false`，模型逾時、429、無金鑰、上游或格式錯誤時設為 `true` 並改走規則引擎，開新助手房才重設。`correction_history` 是累積的錯字修正紀錄（每筆含 `field`、`original`、`corrected`、`time`），修正只限魚種與處理方式欄位。`protected_names` 是釣客要求保留的原始字串，同一間助手房不再自動修正。`condition_proposal` 是待釣客同意的處理方式縮短版。`condition_ask_count` 是處理方式的回問計數，達兩次後才接受縮短提議，處理方式寫入有效值後歸零。這些欄位在舊草稿缺值時視為空陣列或 `null`／`0`，不需資料遷移。

**唯一鍵**：助手房＝`id`（每位使用者可以有多間，不再用 `type + user_ids[0]`）；交易房＝`type + buyer_id + seller_id`，只計算現存房間。刪除交易房後，同一組人可再建立新房間，舊房間不會被重用。

交易房方向固定：`buyer_id` 是按「聊聊」或「洽談購買」的人，`seller_id` 是被看／商品擁有者。同一組人反向交易會是另一間房，不共用同一間。由個人資訊開啟的交易房可以沒有任何 `deals` 資料列；沒有商品時是純聊天房。

**刪除**：

- 助手房任何時候都能刪；刪除時移除該房訊息與 `context`。
- 交易房任何時候都能刪；刪除時一律移除房間與訊息。
- 沒有 `CONFIRMED` 訂單時，該房所有 `deals` 與項目一併刪除，交易紀錄不再顯示。
- 有 `CONFIRMED` 訂單時，只保留已成交訂單與項目；未成交訂單（`DRAFT`／`PENDING_REVIEW`／`NEGOTIATING`／`CANCELLED`）與項目刪除。保留訂單的 `conversation_id` 指向已刪除房間，只是歷史參考。
- 房間 ID 由 `counters` 的每日流水號產生，硬刪後不重用，避免舊訂單誤指到新房間。

**權限**：一律以 `user_ids` 判斷。`buyer_id` / `seller_id` 只作為語意標籤與查詢用，**必須與 `user_ids` 一致**（ADR 0001）。

**已知缺陷**：舊計畫書只用 `buyer_id` / `seller_id` 定義交易房，若照那個 schema 建房，雙方都會被 403。

## 6. `messages`

| 欄位 | 型態 | 說明 |
| --- | --- | --- |
| `id` | string | |
| `seq` | number | 全域遞增 |
| `conversation_id` | string | |
| `sender_id` | number \| `"ai"` \| `"system"` | |
| `type` | `text` \| `image` \| `system` \| `card` | |
| `text` | string | 上限 500 字 |
| `image_url` | string \| null | |
| `card` | object \| null | 見 `02-domain.md` 第 5 節 |
| `created_at` | string | |

**卡片內容**

```jsonc
{ "type": "product", "product_id": "prd_...",
  "fish_species": "石斑", "photo_url": "/uploads/a.jpg",
  "price": 2800, "price_per_taijin": 373.3,
  "quantity": 1, "available": 1, "reserved_quantity": 0, "condition": "放血冰鎮",
  "region": "新北市", "location": "...", "seller_id": 1 }

{ "type": "draft", "draft": { "fish_species": "花枝", "quantity": 2,
  "condition": "放血冰鎮", "photo_url": "/uploads/a.jpg",
  "price": 1000, "price_per_taijin": 200 } }

{ "type": "market_quote", "species_code": 2166, "official_name": "花枝", "species_name": "花枝",
  "scope": "city", "region": "高雄市", "trade_date": "2026-10-22",
  "price_per_kg": 52.4, "price_per_taijin": 31.4, "is_aquaculture": false,
  "source": "農業部漁產品交易行情", "source_url": "...", "fetched_at": "...",
  "weight_kg": null, "weight_taijin": null, "estimated_total": null,
  "history": [{ "trade_date": "2026-10-16", "price_per_taijin": 30.1 },
              { "trade_date": "2026-10-22", "price_per_taijin": 31.4 }],
  "history_30": [{ "trade_date": "2026-09-01", "price_per_taijin": 29.8 }],
  "high": 31.4, "low": 30.1, "high_30": 31.4, "low_30": 29.8 }

{ "type": "legal_consent", "title": "販賣漁獲需具備合法證照",
  "text": "販賣魚貨（一支釣）需依照法規申請相關合法證照；未申請可依法開罰新臺幣三萬元以上三十萬元以下罰鍰。",
  "law_name": "漁業法", "law_url": "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=M0050001",
  "accept_label": "我已了解並確認", "decline_label": "取消" }

{ "type": "draft_cancel" }                                        // 取消上架確認卡

{ "type": "deal", "deal_id": "deal_...", "status": "pending",
  "initiator_id": 2, "final_price": 4800,
  "meetup_location": "基隆火車站南站 7-11 門口", "meetup_time": "...",
  "items_total": 5000,
  "items": [{ "fish_species": "石斑", "title": "...", "quantity": 1,
              "unit_price": 2800, "price_per_taijin": 373.3 }] }

{ "type": "deal_cancelled", "deal_id": "deal_...", "note": "臨時有事，改天再約" }

{ "type": "review", "deal_id": "deal_...", "buyer_id": 2, "seller_id": 1,
  "buyer_reviewed": false, "seller_reviewed": false }

{ "type": "sources", "sources": [                 // WEB 網路回答的資料來源卡
  { "title": "中央氣象署", "url": "https://www.cwa.gov.tw/..." } ] }
```

**卡片狀態**：`deal` 卡為 `pending` / `rejected` / `confirmed` / `cancelled` / `expired`；`rejected` 只保留舊資料。`deal_cancelled` 是取消後新增的訊息卡，雙方都看得到。`review` 卡沒有狀態欄位，改用 `buyer_reviewed`／`seller_reviewed` 表示雙方是否已評價。行情卡的 `species_name` 是畫面顯示名稱：對話行情卡優先使用本次查詢的魚名（含別名；候選代碼回覆保留追問時的魚名）；模型回覆以模型抽出的 `fish_species` 為使用名稱；沒有使用名稱或只有代碼時才用官方名稱；上架行情卡用草稿的 `fish_species`，沒有時才用官方名稱。`official_name` 始終保留官方全名。`weight_kg`／`weight_taijin`／`estimated_total` 只為舊資料相容，通常為 `null`，畫面改由使用者輸入即時試算。`sources` 卡最多 3 個 `{ title, url }`，只由後端工具結果產生；預設不建立，只有使用者明確要求來源時才回傳並顯示，且不暫存來源。平台行情、商品與一般知識回答不產生此卡。

**AI 配額提示不是資料**：`LLM_RATE_LIMITED`、`SEARCH_RATE_LIMITED` 與 `SEARCH_QUOTA_EXHAUSTED` 的提示與重試按鈕只存在前端 transient state，不寫入 `messages`、不新增卡片型別；重新整理或切換房間後消失。AI 回覆端點也不保存重試狀態。

**AI 地區暫存不是資料**：沒有設定縣市時，使用者在助手房回答的縣市只存在後端記憶體，依對話隔離、30 分鐘過期，刪除對話時清除；不寫入 `users.city`、`conversations`、`messages` 或任何資料表，伺服器重啟後遺失。地區暫存只用縣市，不含區或地址。

## 7. `deals`

`DRAFT` 由開啟交易房建立；送提案後是 `PENDING_REVIEW`，確認是 `CONFIRMED`，取消或逾時是 `CANCELLED`。`NEGOTIATING` 只保留舊資料，新流程不再產生。協議卡的 `status` 會跟著最新一張卡同步為 `pending`／`confirmed`／`cancelled`／`expired`；舊資料的 `rejected` 仍可顯示。舊卡保留當時的狀態。

```jsonc
{
  "id": "deal_20261025_001",
  "conversation_id": "conv_...",
  "buyer_id": 2,
  "seller_id": 1,
  "initiator_id": 2,
  "items": [
    { "item_id": "itm_01", "product_id": "prd_...",
      "title": "石斑（1尾 / 放血冰鎮）", "fish_species": "石斑", "condition": "放血冰鎮",
      "photo_url": "/uploads/a.jpg",
      "unit_price": 2800, "price": 2800, "price_per_taijin": 373.3,
      "weight_kg": null, "quantity": 1 }
  ],
  "items_total": 5000,
  "deal_terms": {
    "final_price": 4800,
    "meetup_location": "基隆火車站南站 7-11 門口",
    "meetup_time": "2026-10-25T17:30:00+08:00"
  },
  "deal_status": "DRAFT",
  "buyer_confirmed": true,
  "seller_confirmed": false,
  "rejected_by": null,
  "lock_expires_at": null,
  "hold_expires_at": null,
  "review_status": { "buyer_reviewed": false, "seller_reviewed": false },
  "cancelled_by": null,
  "cancel_reason": null,
  "cancel_note": null,
  "created_at": "...",
  "updated_at": "...",
  "confirmed_at": null
}
```

- `items[]` 是商品快照，不隨商品變動；快照含 `fish_species`、`condition`、`price_per_taijin`（可為 `null`）、`photo_url` 與 `title`。`GET /api/deals/:id` 讀取時會為每項附上 `available`（不落庫）。舊訂單若沒有 `condition`，前端只省略處理方式，不從長標題解析處理方式。
- 草稿可以為空；買家可逐項移除與改尾數，移除與改數量不留系統訊息；UI 不提供清空全部。沒有商品時不建立草稿，也不顯示浮動框。
- `updated_at` 會在項目變動、提案、回應、取消或逾時時更新，供前端判斷是否重抓明細。
- `rejected_by` 是舊 `NEGOTIATING` 流程的欄位；新介面不再提供退回。
- `deal_terms` 在 `DRAFT` 可以為 `null`。
- `cancel_reason`：新流程的使用者取消固定為 `OTHER`；逾時為 `LOCK_EXPIRED`／`HOLD_EXPIRED`。舊資料可能還有 `SELLER_OUT_OF_STOCK`、`BUYER_CHANGED_MIND`、`TERMS_MISMATCH`。
- `cancel_note`：使用者取消時的自由文字原因（最多 200 字）；逾時或未填時為 `null`。
- `cancelled_by` 是使用者 id；逾時取消時是 `"system"`。
- `review_status` 由評價端點維護，成交後插入的評價卡會跟著更新。
- 重新發起會在同一間房建立新的 `DRAFT`，複製原項目快照並以目前可售為數量上限；原 `CANCELLED` 訂單保留。
- **刪除**：交易房刪除時，未成交訂單（`DRAFT`／`PENDING_REVIEW`／`NEGOTIATING`／`CANCELLED`）與其項目一起移除；`CONFIRMED` 訂單、項目與評價保留，供交易紀錄使用。保留訂單的 `conversation_id` 可能指向已刪除房間。商品的可售／已售不受影響。

## 8. `reviews`

```jsonc
{ "id": "rev_20261025_001", "deal_id": "deal_...",
  "reviewer_id": 2, "target_user_id": 1, "reviewer_role": "buyer",
  "rating": 5, "tags": ["準時守約"], "comment": "魚很新鮮，準時到",
  "created_at": "..." }
```

- 唯一鍵：`deal_id + reviewer_id`；重複評價回 409。
- `reviewer_role = buyer` 是買家給的評價（被評價者是釣客）；`reviewer_role = seller` 是釣客給的評價（被評價者是買家）。個人資訊頁依此分開呈現。
- 公開評價列表不新增評價照片欄位；商品照片從 `reviews.deal_id` 對到 `deals.items` 快照的 `photo_url`、`fish_species`、`title`，最多回 3 筆。
- 角色別平均與分布即時由 reviews 計算，不落庫；`users.rating_score`／`review_count` 仍是整體值。
- 公開列表只回評價者 `id`、`display_name` 與 `avatar_url`（可為空），不回電話、地址或其他會員欄位。
- `tags` 最多 3 個（送去重的前長度就必須 ≤ 3），必須是「魚貨新鮮／準時守約／溝通良好／臨時放鳥」之一。
- 送出後用該對象的全部評價重算 `rating_score` 與 `review_count`；含「臨時放鳥」時 `no_show_count` +1，達 3 次 `is_blacklisted = true`。

## 9. 行情資料表（已實作）

### `market_prices`

```jsonc
{ "id": "mkt_20261022_2201_岡山",
  "species_code": 2201, "species_name": "石斑魚",
  "market_name": "岡山",
  "trade_date": "2026-10-22",
  "price_per_kg_avg": 52.4,
  "volume_kg": 4286,
  "is_aquaculture": false,
  "source": "農業部漁產品交易行情", "source_url": "https://...",
  "fetched_at": "...", "quality": "official" }
```

唯一鍵：`trade_date + species_code + market_name`。索引需求：`species_code + trade_date`、`trade_date`。**不落庫縣市**；查詢時用 `market_locations` 對照，避免對照變更後舊資料的縣市失準。

### `market_species_catalog`

```jsonc
{ "id": "msc_2141", "species_code": 2141, "official_name": "土魠",
  "aliases": ["土魠魚"], "category": "2", "is_aquaculture": false,
  "last_seen_date": "2026-10-22" }
```

- 執行時從官方最近 30 天資料同步；`$top=10000` 分頁，直到空頁或整頁重複。
- 排除 `3xxx` 凍結、`6xxx` 加工，只保留 `1xxx`、`2xxx`、`4xxx`、`5xxx`。
- 同一代碼跨日期出現多個名稱時全部保留；`official_name` 取最後出現的名稱，其餘放 `aliases`。
- 查詢以 `species_code` 為準；保留下來的名稱只用於名稱比對。
- 儲存的是官方原始名稱；`GET /api/market/codes` 候選的 `aliases` 另含讀取時衍生的查詢名稱（`、` 列舉各段、`/` 替代名、括號別名、去除品質標記的基底名稱）與常見別名，不寫回本表。規則見 ADR-0016。

### `market_catalog_state`

```jsonc
{ "id": "catalog", "last_status": "ok", "last_synced_at": "...",
  "last_attempt_at": "...", "last_row_count": 214, "last_error": null }
```

- 成功同步後 24 小時內不再抓取；失敗時保留既有字典並短暫退避。
- 完全沒有字典時，查代碼或整合查詢回 `CATALOG_UNAVAILABLE`。

### `market_locations`

```jsonc
{ "market_name": "岡山", "region": "高雄市", "verified": true, "note": "" }
```

21 個市場；`verified = false` 的市場不參與縣市加權，仍計入全國平均。`market_prices` 不落庫縣市，查詢時才用本表對照，避免對照變更後舊資料的縣市失準。

### `market_fetch_state`

```jsonc
{ "species_code": 2201,
  "last_checked_at": "...", "last_trade_date": "2026-10-22",
  "last_row_count": 8, "last_status": "ok",
  "last_error": null, "last_error_at": null,
  "last_range_from": "2026-08-16", "last_range_to": "2026-10-22",
  "last_latest_at": "2026-10-27T04:00:00.000Z" }
```

- 每個官方代碼一筆；`last_status`：`ok`／`no_data`／`error`。
- `last_range_from`／`last_range_to` 是 CLI 快取提示：同一個過去日期範圍已抓過就不再打上游。
- `last_latest_at` 只記錄「最近交易日」查詢的成功或失敗時間；指定日期查詢不會刷新它，避免把舊日期誤當成最新交易日。
- 最新交易日只抓最近 14 個日曆日，足以跨過週末與連續休市；指定日期若當日無資料（例如週末），往回抓 7 個日曆日補最近交易日；歷史查詢抓 `days` 個日曆天（7 或 30），並多留 7 天緩衝涵蓋休市日與資料落後。查詢結果一律只取 `<= date` 的最近一筆，`trade_date` 是實際交易日。
- 查詢 API 每次請求都重抓上游；CLI 仍保留最近交易日 30 分鐘 TTL、過去日期快取與 negative cache。
- 狀態說 `ok` 但 `market_prices` 已無對應資料時，視為快取失效並重抓。
- 上游失敗只更新檢查時間、狀態與錯誤，不清空既有行情，也不改最後交易日與筆數。
- 成功抓取後刪除 90 天以前的行情與狀態。
- 同一魚種同時查詢只發一次上游 request（in-flight dedup）。
- 手動 CLI：`npm run market:fetch -- <代碼或魚種> [--date YYYY-MM-DD] [--days 7|30]`；`--status` 看每個代碼的快取狀態。

### 商品行情快照（已移除）

2026-10-28 起商品不再保存 `market_snapshot`；啟動遷移會移除舊商品上的欄位。商品卡與詳情頁不顯示行情，行情只存在行情 API 與上架行情卡。

## 10. 保留與備份

| 資料 | 保留 | 說明 |
| --- | --- | --- |
| 商品 | 可刪除 | 硬刪 `products`；照片與訂單快照保留 |
| 成交訂單 | 永久 | 刪除交易房時保留；商品已售量與雙方成交筆數不回滾 |
| 評價 | 永久 | 刪除交易房不刪評價 |
| 商品／房間流水號計數器 | 永久 | 只存數字；硬刪後仍保留，避免 ID 重用 |
| 助手房、交易房與訊息 | 可刪除 | 任何房間任何時候都能刪；交易房保留已成交訂單，其餘訂單與項目刪除 |
| 行情 | 90 天 | 目標；只快取被查詢過的魚種與日期 |
| 行情原始檔 | 7 天 | 目標 |
| 種子圖片 | 永久 | `backend/seed-assets/`，進版控；掛在 `/uploads` 下供 seed 資料使用 |
| 上傳圖片 | 永久 | `backend/uploads/`，不進版控；只存在該台機器 |
| Token | 記憶體 | 重啟即失效 |

`backend/db.seed.json` 是可提交的示範種子；執行時使用不進版控的 `backend/db.json`（或 `FISHMATCH_DB` 指定的路徑），**沒有任何備份機制**。要重置示範資料，刪除執行時檔再重新啟動即可。
