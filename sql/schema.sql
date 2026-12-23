CREATE TABLE IF NOT EXISTS prov_users (
  id            SERIAL PRIMARY KEY,
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  balance       NUMERIC(14,2) NOT NULL DEFAULT 1000,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prov_markets (
  id          SERIAL PRIMARY KEY,
  title       TEXT NOT NULL,
  category    TEXT NOT NULL DEFAULT 'General',
  image_url   TEXT,
  icon        TEXT,
  description TEXT,
  end_date    DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Every outcome is its own Yes/No contract. price = probability of Yes (0..1)
CREATE TABLE IF NOT EXISTS prov_outcomes (
  id          SERIAL PRIMARY KEY,
  market_id   INT NOT NULL REFERENCES prov_markets(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  price       NUMERIC(6,4) NOT NULL DEFAULT 0.5,
  sort_order  INT NOT NULL DEFAULT 0,
  resolution  TEXT CHECK (resolution IN ('yes','no')),
  resolved_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS prov_outcomes_market_idx ON prov_outcomes(market_id);

CREATE TABLE IF NOT EXISTS prov_price_history (
  id          BIGSERIAL PRIMARY KEY,
  outcome_id  INT NOT NULL REFERENCES prov_outcomes(id) ON DELETE CASCADE,
  price       NUMERIC(6,4) NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS prov_price_history_idx ON prov_price_history(outcome_id, recorded_at);


-- ===== Token voting (v2) =====
ALTER TABLE prov_users ADD COLUMN IF NOT EXISTS tokens INT NOT NULL DEFAULT 10;
ALTER TABLE prov_users ADD COLUMN IF NOT EXISTS rolled_at TIMESTAMPTZ;
ALTER TABLE prov_users ADD COLUMN IF NOT EXISTS roll_result INT;

-- One vote per user per market. Multi-option market: side is always 'yes' (= picked that option).
-- Single-question market: side is 'yes' or 'no'.
CREATE TABLE IF NOT EXISTS prov_votes (
  id         BIGSERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES prov_users(id) ON DELETE CASCADE,
  market_id  INT NOT NULL REFERENCES prov_markets(id) ON DELETE CASCADE,
  outcome_id INT NOT NULL REFERENCES prov_outcomes(id) ON DELETE CASCADE,
  side       TEXT NOT NULL CHECK (side IN ('yes','no')),
  tokens     INT NOT NULL DEFAULT 2,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, market_id)
);
CREATE INDEX IF NOT EXISTS prov_votes_outcome_idx ON prov_votes(outcome_id);
CREATE INDEX IF NOT EXISTS prov_votes_market_idx ON prov_votes(market_id);

-- How many times the casino popup has been shown on the home page (max 2)
ALTER TABLE prov_users ADD COLUMN IF NOT EXISTS casino_popups INT NOT NULL DEFAULT 0;

-- Admin accounts for /admin (in addition to ADMIN_USERNAME / ADMIN_PASSWORD env)
CREATE TABLE IF NOT EXISTS prov_admins (
  id            SERIAL PRIMARY KEY,
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
