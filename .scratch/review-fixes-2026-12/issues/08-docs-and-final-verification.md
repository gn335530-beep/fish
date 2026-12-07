# 08: 文件同步與最終驗證

**What to build:** 修正未分類口語預填的契約文字（預填只用於後端已確定工具與參數的情況；未分類問題仍由模型決定工具），補 listing 四階段問句的後端／前端對應註記，同步所有文件並做完整驗證。

**Blocked by:** 01、02、03、04、05、06、07

**Status:** ready-for-agent

- [ ] 後端 README、流程規格、local-conditions-direct spec 的預填描述一致；舊 spec 以「後續變更」註記修正，不改歷史 Problem Statement／User Stories。
- [ ] listing 四階段問句在後端與前端有對應註記，既有前後端四階段順序測試鎖住。
- [ ] 流程、API、UI、GLOSSARY、ADR-0013 後續變更與本 spec 決策同步，沒有殘留舊描述。
- [ ] `npm test` 全綠；所有程式檔案 ≤ 200 行；確認是否需更新前端 asset 版號與 e2e（本批預期不需要）。
- [ ] 回寫各 ticket 完成註記。
