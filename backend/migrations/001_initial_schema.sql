-- 10 張文件導向資料表：doc JSONB 是唯一事實來源，其餘欄位是查詢投影。
-- row_order 保留寫入順序，讓 all() 與原本陣列順序一致。

CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  seller_id INTEGER,
  region TEXT,
  fish_species TEXT,
  species_code INTEGER,
  listed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  client_request_id TEXT,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

CREATE INDEX products_seller_id_idx ON products (seller_id);
CREATE INDEX products_region_idx ON products (region);
CREATE INDEX products_fish_species_idx ON products (fish_species);
CREATE INDEX products_listed_at_idx ON products (listed_at DESC);
CREATE INDEX products_created_at_idx ON products (created_at);
CREATE INDEX products_client_request_id_idx ON products (client_request_id);
CREATE UNIQUE INDEX products_seller_client_request_uidx
  ON products (seller_id, client_request_id)
  WHERE client_request_id IS NOT NULL;

CREATE TABLE counters (
  id TEXT PRIMARY KEY,
  value INTEGER,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

CREATE TABLE conversations (
  id TEXT PRIMARY KEY,
  type TEXT,
  user_ids JSONB,
  last_message_at TIMESTAMPTZ,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

CREATE INDEX conversations_user_ids_idx ON conversations USING GIN (user_ids);
CREATE INDEX conversations_last_message_at_idx ON conversations (last_message_at DESC);

CREATE SEQUENCE messages_seq;

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT,
  seq BIGINT UNIQUE DEFAULT nextval('messages_seq'),
  sender_id TEXT,
  created_at TIMESTAMPTZ,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

ALTER SEQUENCE messages_seq OWNED BY messages.seq;
CREATE INDEX messages_conversation_id_seq_idx ON messages (conversation_id, seq);

CREATE TABLE market_prices (
  id TEXT PRIMARY KEY,
  species_code INTEGER,
  trade_date DATE,
  market_name TEXT,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

CREATE INDEX market_prices_species_code_trade_date_idx
  ON market_prices (species_code, trade_date);
CREATE INDEX market_prices_trade_date_idx ON market_prices (trade_date);

CREATE TABLE market_species_catalog (
  id TEXT PRIMARY KEY,
  species_code INTEGER UNIQUE,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

CREATE TABLE market_catalog_state (
  id TEXT PRIMARY KEY,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

CREATE TABLE market_locations (
  market_name TEXT PRIMARY KEY,
  region TEXT,
  verified BOOLEAN,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);

CREATE TABLE market_fetch_state (
  species_code INTEGER PRIMARY KEY,
  doc JSONB NOT NULL,
  row_order BIGSERIAL NOT NULL
);
