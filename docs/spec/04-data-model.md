# 04 資料模型

**狀態**：✅ 已實作

資料以文件導向儲存在 PostgreSQL，`backend/db.seed.json` 是唯一可提交的種子來源。`deals`、`reviews` 與交易房資料已移除；不提供舊資料遷移，`backend/db.json` 也不再使用。

> 儲存層使用 PostgreSQL 16（`doc JSONB` ＋ 查詢投影欄位），以具名 volume 保存資料；由 `docker compose`、版本化 migration 與 `db:seed` 管理，詳見 `backend/README.md` 與 ADR-0018。下列欄位不因儲存層而變。

## users

| 欄位 | 說明 |
| --- | --- |
| `id` | 數字 ID |
| `username` | 電話，登入帳號，唯一 |
| `password` | 明碼模擬密碼（非正式環境） |
| `display_name` | 暱稱 |
| `avatar_url` | `/uploads/...` 或空字串 |
| `city`, `district`, `address_line` | 地址；只有 `city` 公開為 `region` |
| `bank_code`, `bank_account`, `bank_account_name` | legacy，不對外回傳 |

已移除：`is_verified`、`rating_score`、`review_count`、`completed_deals`、`no_show_count`、`is_blacklisted`、`seller_terms_accepted_at`。

公開端點只回 `id`、`display_name`、`avatar_url`、`region`。

## products

| 欄位 | 說明 |
| --- | --- |
| `id` | `prd_YYYYMMDD_NNN` |
| `seller_id` | 擁有者 |
| `client_request_id` | 可選冪等鍵，同釣客同鍵重送回同一商品 |
| `title` | 後端產生：魚種、尾數、處理方式 |
| `fish_species`, `species_code` | 魚種原文與可選官方代碼 |
| `quantity` | 尾數 |
| `weight_kg` | legacy／可選；畫面不顯示 |
| `condition` | 處理方式原文 |
| `photo_url` | 照片 |
| `price` | 整批售價，必填 |
| `price_per_taijin` | 每台斤售價，可選 |
| `price_auto` | legacy；固定 false |
| `region`, `location` | 縣市與地點 |
| `catch_time`, `created_at`, `listed_at`, `delisted_at` | 時間 |

衍生欄位：`available`（上架中時等於 `quantity`，已下架為 0）、`unit_price`、`avg_weight_kg`、`status`（`ACTIVE`／`DELISTED`）。

已移除：`sold_quantity`、`reserved_quantity`、`PARTIALLY_RESERVED`、`SOLD_OUT`、行情快照。

## conversations

只有助手房：

| 欄位 | 說明 |
| --- | --- |
| `id` | `conv_YYYYMMDD_NNN` |
| `type` | 固定 `assistant` |
| `user_ids` | 擁有者 |
| `mode` | `AI` |
| `context` | 上架草稿、行情卡狀態、修正歷史、基本模式旗標、保護名稱等 |
| `archived` | legacy |
| `read_at` | 每位使用者的已讀時間 |
| `created_at`, `last_message_at` | 時間 |
| `cleared_before_seq` | 清除對話的序號界線 |

沒有 `buyer_id`、`seller_id`、訂單摘要或交易房。

## messages

| 欄位 | 說明 |
| --- | --- |
| `id` | `msg_...` |
| `seq` | 全域遞增序號 |
| `conversation_id` | 所屬助手房 |
| `sender_id` | 使用者 id／`ai`／`system` |
| `type` | `text`／`image`／`card`／`system` |
| `text`, `image_url`, `card` | 內容 |
| `created_at` | 時間 |

允許卡片：`draft`、`market_quote`、`draft_cancel`、`sources`。`product` 已淘汰；舊訊息只會顯示卡片標題的純文字 fallback，也不再接受寫入。不再有 `deal`、`deal_cancelled`、`review`、`legal_consent`。

## counters

保存商品與助手房等每日流水號，硬刪後不重用 ID。

## 行情資料表

| 資料表 | 用途 |
| --- | --- |
| `market_prices` | 批發行情（平均價、交易量、養殖旗標），以官方代碼為鍵 |
| `market_species_catalog` | 官方新鮮魚種代碼字典 |
| `market_catalog_state` | 字典同步狀態與 24 小時快取 |
| `market_locations` | 21 個批發市場 → 縣市對照 |
| `market_fetch_state` | 每個代碼的抓取狀態與快取時間 |

## 記憶體狀態（不寫入資料庫）

少數狀態只存在後端記憶體，重啟後遺失，不寫進上述任何資料表：

- 登入 Token：重啟後需重新登入（見 `backend/README.md`）。
- 暫存縣市／海域：助手反問後暫存，30 分鐘失效、刪除對話時清除；不寫進 `conversations.context`，也不寫回個人設定。

## 種子資料

`db.seed.json` 只保留：

- 1 位示範使用者（`id` 4，暱稱「釣客」，台中市，無評分、驗證、成交數、法規確認）。
- 5 筆上架商品（紅魽、嘉鱲、玳瑁石斑、花枝、土魠魚；照片使用 `seed-assets` 對應圖片，無已售／保留欄位，具 `listed_at`／`delisted_at`）。
- 0 間助手房與 0 則訊息（首次登入時由前端建立助手房）。
- `counters`。

5 個行情資料表（`market_prices`、`market_fetch_state`、`market_species_catalog`、`market_catalog_state`、`market_locations`）不來自 `db.seed.json`，由啟動流程依 `markets.js` 對照與官方代碼同步建立。

沒有 `deals`、`reviews`、交易房或相關卡片。
