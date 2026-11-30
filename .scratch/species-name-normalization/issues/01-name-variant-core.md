# 01: 官方名稱查詢名稱展開

**What to build:** 新增 `backend/lib/market/catalog-names.js`，把官方名稱的 `、` 列舉、`/` 替代名、括號別名、`【養】`、尾端 `養`、4xxx／5xxx 尾端 `海`、前置 `養殖` 展開成精確查詢名稱；`catalog-search` 的 `lookup` 與候選 `aliases` 改用這份名稱。`其他...`、2xxx 尾端 `海`、部位與加工名稱不拆。

**Blocked by:** None

**Status:** resolved

- [x] `龍尖、青嘴` 可用 `龍尖`／`青嘴` 查到 2191。
- [x] `黃臘鰺(紅杉)` 可用 `紅杉` 查到 1181；`（日本）白帶魚` 可用 `白帶魚` 查到 2341。
- [x] `珍珠龍膽/龍虎斑` 可用 `龍虎斑` 查到 1174；`鮭魚頭/尾` 可用 `鮭魚頭`、`鮭魚尾` 查到 2782，`鮭魚` 仍只查 2781。
- [x] `草蝦` 回 4011／4012；`文蛤` 回 5021／5022；`烏母` 回 1601／2601。
- [x] `赤海` 仍是 2031，不會拆成 `赤`；`其他鯛類` 不會產生 `鯛類`。
- [x] `虱目魚` 不會對到 `虱目魚肚`／`虱目魚頭`；`剝皮魚` 不會對到 `剝皮魚去頭`。
- [x] 既有 24 小時字典快取不需要重新同步。

**Source:** `.scratch/species-name-normalization/spec.md` 的「查詢名稱」與 ADR-0016。

## Comments

2026-11-27 完成。新增 `backend/lib/market/catalog-names.js`；`catalog-search.js` 的 `lookup` 與候選 `aliases` 改用衍生名稱。`backend/test/market-catalog-name-variants.test.js` 覆蓋列舉、括號、斜線、品質標記、`其他...`、部位名稱與反例；`market-code-quote.test.js` 補青嘴整合行情。既有快取不需重新同步。
