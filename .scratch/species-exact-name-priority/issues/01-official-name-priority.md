# 01: 官方名稱優先於常見別名

**What to build:** 魚種查詢先比對官方名稱與衍生查詢名稱；有命中時只回傳這一組，不再併入僅靠常見別名命中的其他魚種。查「吳郭魚」只回 1011，不再列出 1012 尼羅紅魚；沒有官方名稱命中時，常見別名仍作 fallback。同步更新 ADR-0016、API、上架流程與 UI 候選規則，並補後端與 listing 回歸測試。

**Blocked by:** None

**Status:** resolved

- [x] `catalog-search.lookup` 先比對官方名稱與 `searchNames` 衍生名稱，命中時不併入常見別名候選。
- [x] 吳郭魚只回 1011、尼羅紅魚只回 1012；沒有 1011 時吳郭魚仍 fallback 到 1012。
- [x] 烏母、剝皮魚、草蝦、文蛤與石斑等多候選行為不變。
- [x] `GET /api/market/quote?q=吳郭魚` 直接回 1011，不再是 `AMBIGUOUS_SPECIES`。
- [x] 上架時吳郭魚自動帶入 `species_code: 1011`，不進入候選追問。
- [x] ADR-0016、API、上架流程與 UI 文件已同步；`npm test` 通過。
