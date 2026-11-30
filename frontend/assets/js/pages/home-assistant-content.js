/* 首頁助手示範內容：靜態範例，直接使用真正的訊息氣泡與卡片 renderer。 */

import { renderMessageBubble } from "../demo/views/messages.js";

const DEMO_AT = "2026-12-01T09:24:00+08:00";
const PHOTO = "images/amberjack.png";

const PRODUCT = {
  type: "product",
  product_id: "demo_amberjack",
  fish_species: "紅魽",
  quantity: 3,
  condition: "放血冰鎮",
  region: "澎湖縣",
  price: 9000,
  price_per_taijin: 1800,
  available: 3,
  reserved_quantity: 0,
  status: "ACTIVE",
  photo_url: PHOTO
};

const DRAFT = {
  type: "draft",
  draft: {
    fish_species: "紅魽",
    quantity: 3,
    condition: "放血冰鎮",
    price: 9000,
    price_per_taijin: 1800,
    photo_url: PHOTO
  }
};

const MARKET = {
  type: "market_quote",
  species_code: 2166,
  official_name: "花枝",
  species_name: "花枝",
  scope: "city",
  region: "高雄市",
  trade_date: "2026-10-22",
  price_per_taijin: 200,
  is_aquaculture: false,
  source: "農業部漁產品交易行情",
  history: [
    { trade_date: "2026-10-16", price_per_taijin: 190 },
    { trade_date: "2026-10-17", price_per_taijin: 195 },
    { trade_date: "2026-10-18", price_per_taijin: 200 },
    { trade_date: "2026-10-19", price_per_taijin: 205 },
    { trade_date: "2026-10-20", price_per_taijin: 210 },
    { trade_date: "2026-10-21", price_per_taijin: 205 },
    { trade_date: "2026-10-22", price_per_taijin: 200 }
  ],
  history_30: [
    { trade_date: "2026-09-23", price_per_taijin: 180 },
    { trade_date: "2026-10-22", price_per_taijin: 200 }
  ],
  high: 210,
  low: 190,
  high_30: 210,
  low_30: 180
};

const LISTING_TEXT = "我要賣魚，紅魽 3 尾，放血冰鎮，整批 9000";
const FIND_TEXT = "我想找今天澎湖釣的紅魽";
const MARKET_TEXT = "今天花枝的行情？";
const WEATHER_ASK = "這週末澎湖適合出海嗎？";

let seq = 0;

function message(role, payload, key) {
  seq += 1;
  return renderMessageBubble(Object.assign({
    id: key,
    seq: seq,
    sender_id: role === "me" ? "me" : "ai",
    created_at: DEMO_AT
  }, payload), { mine: role === "me", publishing: false });
}

function text(role, value, key) {
  return message(role, { type: "text", text: value }, key);
}

function card(value, key) {
  return message("bot", { type: "card", card: value }, key);
}

const WEATHER_TEXT = [
  "天氣：週末澎湖多雲短暫雨，氣溫 24–27°C。",
  "海況：東北風 4 至 5 級、陣風 7 級，浪高 1.5 至 2 公尺。",
  "潮汐：滿潮 06:12、18:36，乾潮 11:54。",
  "釣魚建議：清晨風浪較小，適合近岸磯釣；出海前再確認最新海況。"
].join("\n");

export const DEFAULT_MODE = "listing";

export const MODES = {
  listing: {
    prompt: LISTING_TEXT,
    html: function () {
      return text("me", LISTING_TEXT, "demo-listing-me") +
        text("bot", "資料都齊了，請確認內容後按『確認上架』。", "demo-listing-reply") +
        card(DRAFT, "demo-listing-draft");
    }
  },
  find: {
    prompt: FIND_TEXT,
    html: function () {
      return text("me", FIND_TEXT, "demo-find-me") +
        text("bot", "澎湖縣找到 1 個商品。", "demo-find-reply") +
        card(PRODUCT, "demo-find-product");
    }
  },
  market: {
    prompt: MARKET_TEXT,
    html: function () {
      return text("me", MARKET_TEXT, "demo-market-me") + card(MARKET, "demo-market");
    }
  },
  weather: {
    prompt: WEATHER_ASK,
    html: function () {
      return text("me", WEATHER_ASK, "demo-weather-me") +
        text("bot", WEATHER_TEXT, "demo-weather-reply");
    }
  }
};
