# 重新定位：從買賣媒合平台轉為智能上架工具

**Status:** ready-for-agent

**Source:** 2026-12-08 對話、既有 `docs/spec/01–07`、`GLOSSARY.md`、前後端程式。

## Problem Statement

一支釣現在是一個「休閒釣客把當日漁獲賣給消費者」的媒合平台：釣客對話式上架，買家透過今日漁獲、導購、交易房、訂單、協議與評價完成交易。但使用者實際要的只是一個**上架工具**——把當日漁獲上架，個人頁就是一份可分享的菜單，讓別人知道今天賣什麼魚。站內的買方功能（導購、交易房、訂單、協議、評價）對使用者沒有用，反而讓平台複雜、也讓「第一次販賣的法規確認」成為進入上架前的阻礙。

使用者要的是一條最短路徑：登入 → 上架 → 個人頁（菜單）→ 分享連結。交易、評價、導購、法規確認流程全部移除；所有 AI 查詢問答（行情、天氣、海況、潮汐、釣魚建議、一般問答）與上架能力原樣保留。

## Solution

- 平台定位改為**智能上架工具**：只保留「登入／註冊、對話式上架、AI 查詢問答、個人頁（菜單）與商品管理」。
- 移除今日漁獲（首頁第二格與列表頁）、導購／找魚／商品諮詢／指涉、交易房（訂單、協議、購物車、逾時）、評價、交易紀錄，以及第一次販賣的法規確認流程。
- 商品狀態簡化為**上架中／已下架**兩態；賣掉的魚由釣客自行下架或刪除，沒有「已售出」。
- 個人頁成為中心：公開頁就是菜單（只顯示上架中的商品，純展示）；自己的頁面多「上架」與「管理商品」。
- 上架完成後導向個人頁；個人頁連結（`profile.html?id=<id>`）可分享給他人。
- 首頁改為示範區，分頁縮為「上架工具／問行情／問天氣」。
- 法規告知只保留登入／註冊頁的一行靜態免責文字，移除阻擋式的「我已了解並確認」流程。

## User Stories

1. 作為釣客，我想用對話直接上架（魚種、尾數、處理方式、照片、整批售價），以便快速把當日漁獲放上菜單。
2. 作為釣客，我想在上架前看到該魚種的批發行情卡，以便決定整批售價。
3. 作為釣客，我想只填每台斤售價時得到「請提供整批售價」的提醒，以便知道整批售價必填。
4. 作為釣客，我想同時填整批與每台斤售價時兩者都保留，以便把整批價當折扣。
5. 作為釣客，我想說出字典查不到的魚種也能上架，以便地方俗名也能賣。
6. 作為釣客，我想魚種對到多個官方代碼時由助手追問候選，以便選對代碼、行情正確。
7. 作為釣客，我想第一次上架不再跳法規確認卡片，以便直接開始填欄位。
8. 作為釣客，我想草稿卡可「確認上架」「修改草稿」「取消上架」，以便上架前能反悔。
9. 作為釣客，我想用一句話同時補完多個欄位（例「石斑 2 尾 放血冰鎮 2800」），以便快速完成。
10. 作為釣客，我想取消上架時先被確認並開一間新的 AI 對話，以便清理草稿又不用登出。
11. 作為釣客，我想發布成功後跳回自己的個人頁，以便看到魚已上菜單。
12. 作為釣客，我想重複點確認上架只建立一筆商品，以便不會誤上兩次。
13. 作為使用者，我想登入／註冊後直接進自己的個人頁，以便從菜單開始操作。
14. 作為使用者，我想註冊時填縣市（必填），以便行情與天氣問答有地區依據。
15. 作為使用者，我想在登入／註冊頁看到一行法規免責文字與漁業法連結，以便知道販售需合法證照，但不用點確認。
16. 作為使用者，我想在個人頁看到頭像、名字與地區，以便知道這是誰的菜單。
17. 作為使用者，我想在公開個人頁只看到「上架中」的商品，以便菜單只顯示今天賣什麼。
18. 作為使用者，我想公開菜單的商品卡純展示（魚種、處理方式、尾數、每台斤／整批售價），以便只讀不誤觸。
19. 作為使用者，我想公開菜單不顯示聯絡方式與電話，以便隱私由釣客自行控制。
20. 作為使用者，我想把自己的個人頁連結分享給別人，以便他們直接看到今天賣什麼魚。
21. 作為釣客，我想在自己的個人頁按「上架」開啟助手並進入上架模式，以便從菜單直接開始。
22. 作為釣客，我想在自己的個人頁看到全部商品（含已下架），以便管理。
23. 作為釣客，我想用「管理商品」切換管理模式，以便在下架／重新上架／刪除之間操作。
24. 作為釣客，我想下架商品後它從公開菜單消失、但仍留在自己的頁面，以便臨時不賣又不用重上。
25. 作為釣客，我想重新上架已下架商品，以便恢復販售。
26. 作為釣客，我想刪除商品，以便永久移掉不再需要的項目。
27. 作為釣客，我想下架與刪除前看到確認，以便避免誤操作。
28. 作為釣客，我想操作後商品卡留在原位並更新狀態，以便看到結果。
29. 作為釣客，我想賣掉的魚直接下架或刪除，以便菜單保持準確。
30. 作為使用者，我想在商品卡、個人頁之間順暢跳轉，以便不迷路。
31. 作為使用者，我想用 AI 助手查魚種行情（平均價、地區、日期、來源、走勢），以便定價。
32. 作為使用者，我想在行情卡輸入重量並切換台斤／公斤算參考價，以便估整批價。
33. 作為使用者，我想查不到行情時看到「暫無行情」，以便不被假數字誤導。
34. 作為使用者，我想問天氣得到天氣現象、氣溫、降雨機率與風速風向，以便判斷要不要出海。
35. 作為使用者，我想問海況得到浪高、浪向、海溫與潮汐，以便判斷釣況。
36. 作為使用者，我想問潮汐得到當日滿潮／乾潮時間，以便安排時間。
37. 作為使用者，我想問「適合釣魚嗎」得到一般釣魚建議，以便做決定（不是安全保證）。
38. 作為使用者，我想問在地新聞或一般新聞，以便取得資訊。
39. 作為使用者，我想問一般知識問題，以便把助手當問答工具。
40. 作為使用者，我想 AI 助手不再回應「找魚／導購」，以便平台不再有買方功能。
41. 作為使用者，我想收件匣只列出 AI 對話（助手房）、可新增與刪除，以便管理對話。
42. 作為使用者，我想在首頁看到 AI 上架小幫手的示範區（上架工具／問行情／問天氣），以便了解工具能幹嘛。
43. 作為使用者，我想從示範區 CTA 開啟真正的助手，以便實際使用。
44. 作為使用者，我想導覽列「我的」只有個人資訊、設定、登出，以便介面只留有用項目。
45. 作為使用者，我想設定頁能改頭像、暱稱、電話、縣市與區，以便維持資料正確。
46. 作為使用者，我想公開頁不顯示電話、地址，以便保護隱私。
47. 作為使用者，我不想再看到今日漁獲列表頁、交易房、評價、交易紀錄，以便介面乾淨。
48. 作為使用者，我不想看到任何「洽談購買」「聊聊」「釣客資訊」按鈕，以便沒有失效入口。
49. 作為維護者，我想刪除的交易／評價／法規確認端點都回 404，以便不留死 API。
50. 作為維護者，我想資料模型、文件、測試與程式同步，以便改版後行為一致。

## Implementation Decisions

### 1. 名詞與定位

- 產品定位文案改為「智能上架工具」；品牌名「一支釣」保留。
- 移除「釣客／買家」二元角色語言；只有**使用者**單一帳號。公開個人頁不再有成交筆數、驗證標章與角色評分。
- **菜單**是公開個人頁的角色：一份只顯示「上架中」商品的販售清單，純展示、無站內洽談與聯絡資訊，可分享連結。
- 移除的詞（GLOSSARY）：交易房、純聊天房、訂單、訂單項目、訂單草稿、協議、簽核、洽談、面交、成交、成交價、評價、買家給的評價、釣客給的評價、販賣法規告知、販賣確認、可售尾數、保留、指涉、商品諮詢。

### 2. 商品狀態簡化

- 商品狀態只有兩態：**上架中**（`delisted_at` 為空）與**已下架**（`delisted_at` 有值）。
- 移除 `sold_quantity`、保留尾數推導，以及 `SOLD_OUT`／`PARTIALLY_RESERVED` 狀態。
- 公開列表（菜單、`GET /api/products`）只回上架中。
- 賣掉的魚由釣客下架或刪除；沒有「標記售出」，沒有「已售出」狀態。

### 3. 資料模型

- `users`：移除 `completed_deals`、`rating_score`、`review_count`、`no_show_count`、`is_blacklisted`、`is_verified`、`seller_terms_accepted_at`。保留 `id`、`username`（電話）、`password`、`display_name`、`avatar_url`、`city`／`district`／`address_line`、銀行欄位（legacy，不對外回傳）。
- `products`：移除 `sold_quantity` 及其衍生欄位；其餘欄位（`fish_species`、`species_code`、`quantity`、`condition`、`photo_url`、`price`、`price_per_taijin`、`region`、`location`、`catch_time`、`listed_at`、`delisted_at` 等）保留。
- `conversations`：只留 `assistant` 型；移除 `buyer_id`／`seller_id` 與交易房語意。
- `messages`：移除 `deal`、`deal_cancelled`、`review`、`legal_consent` 卡片；保留 `draft`、`market_quote`、`draft_cancel`、`sources`、`text`、`image`、`system`。`product` 已由 `.scratch/reposition-as-listing-tool-followup/spec.md` 淘汰，舊資料只顯示純文字 fallback。
- `deals`、`reviews`：整表移除。
- `counters` 與行情各表（`market_prices`、`market_species_catalog`、`market_catalog_state`、`market_locations`、`market_fetch_state`）保留。

### 4. API 契約

**移除的端點**（回 404）：

- `POST /api/users/seller-consent`
- `POST /api/deals/initiate-channel`、`POST /api/deals/initiate-room`、`GET /api/deals`、`GET /api/deals/:id`、`POST /api/deals/reinitiate`
- `POST /api/deals/items`、`POST /api/deals/items/batch`、`PATCH /api/deals/items/:itemId`、`DELETE /api/deals/items/:itemId`、`DELETE /api/deals/items`
- `POST /api/deals/propose`、`POST /api/deals/respond`、`POST /api/deals/cancel`
- `POST /api/reviews/submit`、`GET /api/reviews`

**修改的端點**：

- `GET /api/users/:id`：公開白名單只回 `id`、`display_name`、`avatar_url`、`region`；不回電話、地址、評分、驗證、成交筆數。
- `GET /api/products`：只回上架中商品；移除 sold/reserved/status 相關欄位與篩選。
- `GET /api/products/mine`、`POST /api/products/:id/delist`、`POST /api/products/:id/relist`、`DELETE /api/products/:id`：沿用，配合兩態狀態。
- `POST /api/ai/reply`：移除 `search_products` 工具與 `PRODUCT_RECOMMEND`／`BUY` 意圖路由；保留上架、行情、`CHAT`／`WEB` 與在地工具。
- `GET /api/conversations`：只回助手房。

**保留的端點**：`register`／`login`／`signin`／`me`、`PUT /api/users/profile`、`POST /api/products/create`、`POST /api/conversations/assistant`、`POST /api/chat/message`、`PUT /api/conversations/:id/context`、`POST /api/conversations/:id/read`、`POST /api/conversations/:id/clear`、`DELETE /api/conversations/:id`、`GET /api/market/*`、`POST /api/uploads`。

### 5. AI 助手範圍

- 保留：對話式上架（listing 契約、魚種解析、錯字修正、基本模式）、行情問答（上架定價參考＋獨立查價）、`CHAT`／`WEB` 一般問答、天氣／海況／潮汐直回、釣魚建議、在地新聞、來源請求、配額重試、個資遮蔽。
- 移除：`BUY` 意圖、導購（`shoppingReply`）、商品推薦卡、`search_products` 工具、指涉（`referents`）、商品諮詢、法規確認（`consent`）流程。
- 交易房移除後，助手只剩助手房一種對話；收件匣只剩助手房列表。

### 6. 個人頁（菜單）

- 公開頁：頭像、名字、地區，加上架中商品卡（純展示，無任何按鈕）。
- 自己的頁面：多「上架」按鈕（開啟助手進上架模式）與「管理商品」；管理模式動作只有下架／重新上架／刪除。
- 商品卡沿用現有直式卡，移除「洽談購買」「釣客資訊」與「地區」欄位（賣家地區已顯示在標題列）。
- 分享方式：`profile.html?id=<user_id>`。

### 7. 上架導向

- 「上架」按鈕開啟助手並直接進入上架模式（無法規確認）。
- 發布成功後跳轉到自己的個人頁；若由其他入口（首頁示範 CTA）發起則沿用現行行為留在助手。

### 8. 首頁示範區

- 首頁只保留 AI 上架小幫手示範區，移除今日漁獲區塊。
- 分頁改為三個：`上架工具`、`問行情`、`問天氣`；移除「找魚」分頁與示範內容。

### 9. 導覽與抽屜

- 導覽列移除今日漁獲連結；「我的」只剩：個人資訊、設定、登出。
- 移除右側抽屜（交易紀錄與上架紀錄）；商品管理統一收進個人頁。

### 10. 種子資料

- 重建 `db.seed.json`：移除 `deals`、`reviews`、交易房對話與訊息、法規確認欄位與卡片；商品清掉已售／保留欄位，留乾淨的上架示範。
- `db.json` 是執行時資料，改版後刪除重建；無需寫舊資料遷移。

### 11. 文件與 ADR

- 更新 `GLOSSARY.md`、`docs/spec/01–07`、`docs/api/README.md`、`README.md`、`backend/README.md`。
- 新增 ADR：記錄這次定位轉向的取捨——砍交易＝平台不碰訂單與評價；菜單純展示＝聯絡走站外；移除阻擋式法規確認＝改一行靜態免責。

## Testing Decisions

好的測試只驗外部行為：API 的 request／response、權限、隱私欄位、狀態轉移、畫面渲染輸出與可存取性；不測私有函式、DOM 實作細節或內部結構。

主要 seam（沿用既有三層，不新增）：

1. **後端 HTTP API**（最高 seam，`node:test` 整合測試＋暫存資料庫）：
   - 刪除的端點（seller-consent、deals、reviews）回 404。
   - `GET /api/products` 只回上架中，無 `sold_quantity`／保留／已售出欄位。
   - `GET /api/users/:id` 只回 `id/display_name/avatar_url/region`，不含電話、地址、評分、驗證、成交筆數。
   - 商品建立／下架／重新上架／刪除沿用並符合兩態。
   - 註冊／登入保留，註冊縣市必填仍驗證；`PUT /api/users/profile` 仍可改頭像／暱稱／電話／縣市／區。
   - `GET /api/conversations` 只回助手房；`POST /api/ai/reply` 對 `BUY`／找魚不產生推薦卡，`search_products` 工具不存在。
2. **前端純渲染模組**（ESM/VM 測試）：
   - 商品卡：公開菜單純展示無按鈕；自己頁面管理模式依狀態顯示下架／重新上架／刪除。
   - 個人頁標題列：無評分 chips、無成交筆數／驗證標章；自己頁面有「上架」按鈕。
   - 導覽「我的」只有個人資訊／設定／登出。
   - 首頁示範區三個分頁，無「找魚」。
3. **頁面契約測試**（字串／檔案存在性）：
   - `products.html` 等已刪頁面不存在；全站無交易／評價端點引用；無 404 API 呼叫。

Prior art：

- 後端：`backend/test/products.test.js`、`product-delist.test.js`、`product-delete.test.js`、`users-public.test.js`、`auth-region.test.js`、`conversations-assistant.test.js`。
- 前端：`frontend/test/product-display.test.js`、`profile-header.test.js`、`profile-products.test.js`、`home-page.test.js`。
- 契約：`frontend/test/api-location.test.js`、`serve-frontend.test.js`。

## Out of Scope

- 金流、退款、運費、訂金、物流、發票（面交現金、平台不碰錢）。
- 站內聯絡／洽談／私訊功能；菜單純展示，聯絡走站外。
- 「已售出」狀態與手動庫存管理（只做下架／刪除）。
- 買家功能：導購、商品諮詢、交易房、訂單、協議、評價、交易紀錄。
- 第一次販賣的法規確認流程（只留登入頁靜態免責文字）。
- 推播、多語系、正式環境安全性（密碼雜湊、Token 持久化、上傳檔頭驗證）。
- 舊資料遷移（改版後刪 `db.json` 重建種子即可）。
- 實作 tickets；這份 spec 是唯一交付文件。

## Further Notes

- 這次推翻多條既有規則：`03-flows.md` 的 F3 導購、F4 指涉、F5 交易房、F6 訂單草稿、F7 協議、F8 逾時、F9 評價，以及 `02-domain.md` 的法規告知與販賣確認、商品三態。文件要同步改，不能只改程式。
- `GLOSSARY.md` 的角色、交易、評價、法規章節需整段移除；新增「菜單」與「上架中／已下架」兩態定義。
- 商品卡移除「釣客資訊」與「洽談購買」後，個人頁是商品唯一的公開展示處；「菜單」概念要寫進 spec 與 GLOSSARY。
- 單一程式碼檔案不超過 200 行（AGENTS.md）；大量刪檔後仍需檢查保留檔是否超限。
- `db.json` 是執行時檔；改版後需刪除重建，README 要寫明重置步驟。
- AI 助手移除 `search_products` 工具後，`POST /api/ai/reply` 的意圖集合與前端路由要一致更新，避免模型輸出 `BUY` 時殘留死路徑。
