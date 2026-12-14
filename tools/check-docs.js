#!/usr/bin/env node
/* 文件一致性檢查（唯讀，不阻斷既有流程）：
   1. 文件中的 `npm run X` 是否對應 package.json scripts
   2. 指定 markdown 的相對連結是否存在
   3. docs/api 與 docs/spec/05 的端點是否在 backend/routes 有實作
   4. backend/README 與 .env.example 的環境變數是否與程式 process.env 一致
   輸出報告後一律 exit 0。 */

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const rel = function (p) { return path.relative(ROOT, p).replace(/\\/g, "/"); };
const read = function (p) { try { return fs.readFileSync(p, "utf8"); } catch (e) { return ""; } };
const exists = function (p) { return fs.existsSync(p); };

const report = [];
function warn(file, msg) { report.push(rel(file) + " :: " + msg); }

function walk(dir, ext, out) {
  if (!exists(dir)) return out;
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, ext, out);
    else if (entry.name.endsWith(ext)) out.push(full);
  });
  return out;
}

/* 1. npm run 指令 */
const pkg = JSON.parse(read(path.join(ROOT, "package.json")));
const scripts = Object.keys(pkg.scripts || {});
const npmDocs = ["README.md", "backend/README.md", "e2e/README.md"].map(function (f) { return path.join(ROOT, f); });
walk(path.join(ROOT, "docs"), ".md", npmDocs);
npmDocs.forEach(function (file) {
  const text = read(file);
  const seen = {};
  const re = /npm run ([A-Za-z0-9:_-]+)/g;
  let m;
  while ((m = re.exec(text))) {
    const name = m[1];
    if (seen[name] || scripts.indexOf(name) !== -1) continue;
    seen[name] = true;
    warn(file, "找不到 script：npm run " + name);
  }
});

/* 2. 相對連結 */
const LINK_FILES = ["README.md", "backend/README.md", "GLOSSARY.md", "AGENTS.md", "e2e/README.md"]
  .map(function (f) { return path.join(ROOT, f); });
walk(path.join(ROOT, "docs"), ".md", LINK_FILES);
LINK_FILES.forEach(function (file) {
  const lines = read(file).split(/\r?\n/);
  let fence = false;
  lines.forEach(function (line) {
    if (/^\s*```/.test(line)) { fence = !fence; return; }
    if (fence) return;
    const re = /!?\[[^\]]*\]\(([^) ]+)(?: [^)]*)?\)/g;
    let m;
    while ((m = re.exec(line))) {
      const target = m[1].split("#")[0];
      if (!target || /^[a-z]+:/i.test(target) || target.startsWith("<")) continue;
      const full = path.join(path.dirname(file), target);
      if (!exists(full)) warn(file, "失效連結：" + m[1]);
    }
  });
});

/* 3. 端點 vs routes */
const routePaths = {};
walk(path.join(ROOT, "backend", "routes"), ".js", []).forEach(function (file) {
  const text = read(file);
  const re = /router\.(get|post|put|patch|delete)\(\s*["'`]([^"'`]+)/g;
  let m;
  while ((m = re.exec(text))) routePaths[m[2]] = true;
});
function normRoute(p) { return p.replace(/\{([A-Za-z_]+)\}/g, ":$1"); }
const endpointDocs = [
  path.join(ROOT, "docs", "api", "README.md"),
  path.join(ROOT, "docs", "spec", "05-api.md")
];
endpointDocs.forEach(function (file) {
  const lines = read(file).split(/\r?\n/);
  lines.forEach(function (line, index) {
    if (line.indexOf("已移除") !== -1 || line.indexOf("回 404") !== -1) return;
    if (line.indexOf("|") === -1) return;
    const re = /\/api\/[A-Za-z0-9_\/:{}-]+/g;
    let m;
    while ((m = re.exec(line))) {
      const route = normRoute(m[0]);
      if (!routePaths[route]) warn(file, "第 " + (index + 1) + " 行：端點未在 routes 實作 " + m[0]);
    }
  });
});

/* 4. 環境變數 */
const codeEnv = {};
walk(path.join(ROOT, "backend"), ".js", []).forEach(function (file) {
  if (rel(file).indexOf("backend/test/") === 0) return; // 測試檔會暫時改寫環境變數，不列入
  const text = read(file);
  const re = /process\.env(?:\.([A-Z][A-Z0-9_]*)|\[["']([A-Z][A-Z0-9_]*)["']\])/g;
  let m;
  while ((m = re.exec(text))) codeEnv[m[1] || m[2]] = true;
});
const docsEnv = {};
read(path.join(ROOT, "backend", "README.md")).split(/\r?\n/).forEach(function (line) {
  const m = /\| `([A-Z][A-Z0-9_]*)` \|/.exec(line);
  if (m) docsEnv[m[1]] = true;
});
read(path.join(ROOT, ".env.example")).split(/\r?\n/).forEach(function (line) {
  const m = /^([A-Z][A-Z0-9_]*)=/.exec(line.trim());
  if (m) docsEnv[m[1]] = true;
});
Object.keys(codeEnv).forEach(function (name) {
  if (!docsEnv[name]) warn("backend/README.md", "程式用到但未記錄的環境變數：" + name);
});
Object.keys(docsEnv).forEach(function (name) {
  if (!codeEnv[name]) warn("backend/README.md", "文件記錄但程式未使用的環境變數：" + name);
});

if (report.length === 0) {
  console.log("docs:check 完成，未發現問題。");
} else {
  console.log("docs:check 發現 " + report.length + " 項待確認：");
  report.forEach(function (line) { console.log("  - " + line); });
}
