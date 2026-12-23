-- 割り勘（グループの中で、立て替えた支払いを記録して割る）

-- 割り勘：グループの中に、名前を付けて何回でも作れる（例：京都旅行）
CREATE TABLE splits (
    id BIGSERIAL PRIMARY KEY,
    group_id BIGINT NOT NULL REFERENCES user_groups(id) ON DELETE CASCADE,
    title VARCHAR(20) NOT NULL CHECK (btrim(title) <> ''),
    created_by BIGINT NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_splits_group ON splits (group_id);

-- 割り勘の支払い：だれが立て替えたか、金額、用途
CREATE TABLE split_expenses (
    id BIGSERIAL PRIMARY KEY,
    split_id BIGINT NOT NULL REFERENCES splits(id) ON DELETE CASCADE,
    payer_id BIGINT NOT NULL REFERENCES users(id),               -- 立て替えた人
    amount BIGINT NOT NULL CHECK (amount BETWEEN 1 AND 1000000), -- 立て替えた金額（円）
    purpose VARCHAR(20) NOT NULL CHECK (btrim(purpose) <> ''),   -- 用途（例：夕食）
    created_by BIGINT NOT NULL REFERENCES users(id),             -- 入力した人
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_split_expenses_split ON split_expenses (split_id);

-- 支払いを割る人（1つの支払いにつき1人以上）
CREATE TABLE split_expense_members (
    expense_id BIGINT NOT NULL REFERENCES split_expenses(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    PRIMARY KEY (expense_id, user_id)
);
