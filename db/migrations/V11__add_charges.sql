-- チャージの記録: 1回のチャージにつき1行（残高画面の「チャージ履歴」に出す）
-- これより前のチャージは記録していないので、行は作れない（この変更のあとのチャージから残る）
CREATE TABLE charges (
    id            BIGSERIAL   PRIMARY KEY,
    user_id       BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    amount        BIGINT      NOT NULL CHECK (amount > 0),          -- チャージした金額（円）
    balance_after BIGINT      NOT NULL CHECK (balance_after >= 0),  -- チャージ後の残高（円）
    created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP    -- チャージした日時
);
CREATE INDEX idx_charges_user ON charges (user_id);
