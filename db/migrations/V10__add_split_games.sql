-- 割り勘の支払いの「勝負」：割る人の中から、全額おごる1人をサーバーがくじで決める。1つの支払いにつき1回だけ
-- 決まると、split_expense_members はおごる人だけになる（もとの割る人は split_game_players に残る）
CREATE TABLE split_games (
    expense_id BIGINT PRIMARY KEY REFERENCES split_expenses(id) ON DELETE CASCADE,
    kind VARCHAR(10) NOT NULL CHECK (kind IN ('RACE', 'ROULETTE')), -- 見せ方（競馬・ルーレット）
    started_by BIGINT NOT NULL REFERENCES users(id),                -- 勝負を始めた人
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 勝負に出た人（もとの割る人）と順位。place がいちばん大きい人（ビリ）がおごる
CREATE TABLE split_game_players (
    expense_id BIGINT NOT NULL REFERENCES split_games(expense_id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    lane INTEGER NOT NULL CHECK (lane >= 1),   -- 並び順（馬の番号・ルーレットのマスの順）
    place INTEGER NOT NULL CHECK (place >= 1), -- 順位
    PRIMARY KEY (expense_id, user_id),
    UNIQUE (expense_id, lane),
    UNIQUE (expense_id, place)
);
