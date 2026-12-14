/* 後端組裝：CORS、Express 內建 JSON parser、靜態上傳目錄與自訂路由。 */

const path = require("node:path");
const express = require("express");

const app = express();

app.use(function (req, res, next) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(path.join(__dirname, "seed-assets")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(require("./routes/auth"));
app.use(require("./routes/users"));
app.use(require("./routes/products"));
app.use(require("./routes/product-lifecycle"));
app.use(require("./routes/chat"));
app.use(require("./routes/chat-messages"));
app.use(require("./routes/ai"));
app.use(require("./routes/conversation-delete"));
app.use(require("./routes/market"));
app.use(require("./routes/market-catalog"));
app.use(require("./routes/uploads"));

/* 只開放自訂的 /api 與 /uploads。 */
app.use(function (req, res) {
  res.status(404).json({ success: false, code: "NOT_FOUND", message: "找不到資源" });
});

app.use(function (error, req, res, next) {
  res.status(500).json({ success: false, code: "INTERNAL_ERROR", message: "伺服器錯誤" });
});

module.exports = app;
