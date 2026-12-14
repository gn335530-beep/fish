# 12: 文件、ADR 與最終驗收

**What to build:** 完成遷移的文件與驗收收尾：新增 ADR 記錄取捨、同步 spec 與 README，並確認測試全綠、檔案符合規範。

**Blocked by:** 11

**Status:** ready-for-agent

- [ ] 新增 ADR-0018，記錄「PostgreSQL＋JSONB 取代 json-server」的取捨（引擎、schema 形狀、同步→非同步）與為何保留應用層可讀 ID
- [ ] 同步 `docs/spec/01-overview.md`、`04-data-model.md`、`05-api.md`、`07-roadmap.md` 與 `backend/README.md`、根 `README.md`
- [ ] `GLOSSARY.md` 不需改動
- [ ] `npm test` 與 `npm run test:e2e` 全綠；每個程式碼檔案 ≤ 200 行
