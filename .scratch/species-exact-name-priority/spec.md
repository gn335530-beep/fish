# 魚種查詢：官方名稱優先於常見別名

**Status:** resolved

**Source:** 2026-12-01 使用者回報：查「吳郭魚」時助手列出「吳郭魚、尼羅紅魚」兩個候選。

## Problem Statement

`catalog-common-aliases.js` 把「吳郭魚」對到官方名稱「吳郭魚」與「尼羅紅魚」，作為官方名稱變動時的 fallback。但 `catalog-search.lookup` 把使用者輸入與常見別名 targets 合成同一個集合後直接比對所有魚種，沒有區分「官方名稱命中」與「僅靠常見別名命中」。因此查「吳郭魚」會同時回 1011 吳郭魚與 1012 尼羅紅魚，行情與上架流程都多問一次。

## Solution

查詢時先比對官方名稱與其衍生查詢名稱（`searchNames`）；有任何命中時只回傳這一組，不併入僅靠常見別名命中的其他魚種。沒有官方名稱命中時，才使用常見別名展開。

- 吳郭魚 → 只回 1011。
- 尼羅紅魚 → 只回 1012。
- 烏母、剝皮魚、草蝦、文蛤等由官方名稱衍生出的同名變體仍回多候選，維持原行為。
- 石斑、土魠魚等只靠常見別名命中的查詢仍照舊。
- 常見別名表保留，作為官方名稱變動或查無官方命中時的 fallback。

## Testing Decisions

- 後端 HTTP seam：`GET /api/market/codes?q=` 與 `GET /api/market/quote?q=`。
- 上架 listing seam：`POST /api/ai/reply` 的 `draft_changes.species_code`。
- 回歸案例：吳郭魚只回 1011；尼羅紅魚只回 1012；沒有 1011 時吳郭魚仍 fallback 到 1012；烏母與剝皮魚維持多候選；石斑維持多候選。

## Out of Scope

- 移除常見別名表。
- 改動品牌名稱、商品篩選或行情價格邏輯。
- 新增資料庫欄位或 migration。
