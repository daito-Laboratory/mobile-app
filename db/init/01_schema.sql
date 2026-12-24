-- テーブル定義
-- PostgreSQL コンテナの初回起動時（データが空のとき）に自動で実行されます。

-- ユーザー
CREATE TABLE users (
    id            BIGSERIAL    PRIMARY KEY,
    -- 送金相手を探すための公開ID。新規登録のときにバックエンドが自動で発行する（英小文字・数字・_ で3〜30文字）
    user_code     VARCHAR(30)  NOT NULL UNIQUE
                  CHECK (user_code ~ '^[a-z0-9_]{3,30}$'),
    display_name  VARCHAR(50)  NOT NULL,         -- 表示名
    password_hash VARCHAR(100) NOT NULL,         -- ハッシュ化したパスワード（BCrypt。平文は保存しない）
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 登録日時
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 表示名などを変更した日時
    -- 電話番号。数字だけで保存する（ハイフンなし、0から始まる10〜11桁）。ログインと、送金・請求の相手探しに使う。
    -- 新規登録では必須。電話番号ができる前に登録した人は空（NULL）で、設定画面から登録できる。ほかの人には返さない
    phone_number  VARCHAR(11)  UNIQUE
                  CHECK (phone_number ~ '^0[0-9]{9,10}$'),
    -- アイコン（設定画面で決める。何も決めていなければ全部 NULL で、画面では表示名の頭文字を出す）
    avatar_emoji      VARCHAR(16),   -- 絵文字（用意した中から選ぶ。API で確かめる）
    avatar_color      VARCHAR(7)     -- 絵文字の背景の色（#rrggbb。用意した中から選ぶ）
                      CHECK (avatar_color ~ '^#[0-9a-f]{6}$'),
    avatar_image      BYTEA          -- 写真（JPEG。画面で正方形・小さくしてから送る。200KB まで）
                      CHECK (octet_length(avatar_image) <= 200000),
    avatar_updated_at TIMESTAMPTZ,   -- アイコンを変えた日時
    -- 絵文字と色はセットで決める。写真と絵文字はどちらか一方だけ
    CONSTRAINT users_avatar_check CHECK (
        (avatar_emoji IS NULL) = (avatar_color IS NULL)
        AND NOT (avatar_emoji IS NOT NULL AND avatar_image IS NOT NULL)
    )
);

-- 口座（残高）: 1ユーザーにつき1口座
CREATE TABLE accounts (
    id         BIGSERIAL   PRIMARY KEY,
    user_id    BIGINT      NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    balance    BIGINT      NOT NULL DEFAULT 0 CHECK (balance >= 0),  -- 円（整数）
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- チャージの記録: 1回のチャージにつき1行（残高画面の「チャージ履歴」に出す）
CREATE TABLE charges (
    id            BIGSERIAL   PRIMARY KEY,
    user_id       BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    amount        BIGINT      NOT NULL CHECK (amount > 0),          -- チャージした金額（円）
    balance_after BIGINT      NOT NULL CHECK (balance_after >= 0),  -- チャージ後の残高（円）
    created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP    -- チャージした日時
);
CREATE INDEX idx_charges_user ON charges (user_id);

-- 使いすぎ：月の上限（設定した人だけ行がある。行がなければ「未設定」で、警告を出さない）
CREATE TABLE budgets (
    user_id       BIGINT      PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    monthly_limit BIGINT      NOT NULL CHECK (monthly_limit > 0),  -- 1か月に使ってよい金額。円（整数）
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 使いすぎ：手で記録した支出（買い物・その他）。今はアプリから使っていない（記録済みのデータを残すため、テーブルは消さない）
CREATE TABLE expenses (
    id         BIGSERIAL   PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    category   VARCHAR(20) NOT NULL CHECK (category IN ('SHOPPING', 'OTHER')),  -- 買い物 / その他
    amount     BIGINT      NOT NULL CHECK (amount > 0),  -- 円（整数）
    spent_on   DATE        NOT NULL,                     -- 使った日（日本時間）
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 今月の合計と一覧用
CREATE INDEX idx_expenses_user_spent ON expenses (user_id, spent_on DESC);

-- 送金（履歴を兼ねる）
CREATE TABLE transfers (
    id          BIGSERIAL   PRIMARY KEY,
    sender_id   BIGINT      NOT NULL REFERENCES users (id),
    receiver_id BIGINT      NOT NULL REFERENCES users (id),
    amount      BIGINT      NOT NULL CHECK (amount > 0),
    request_id  UUID        NOT NULL UNIQUE,  -- 二重送金防止（確認画面ごとに1つ発行。同じ値は1回しか登録できない）
    status      VARCHAR(20) NOT NULL DEFAULT 'COMPLETED'
                CHECK (status IN ('COMPLETED', 'FAILED')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    memo        VARCHAR(100),  -- 送金者と受取人の履歴に表示する任意のメモ
    CHECK (sender_id <> receiver_id)  -- 自分自身への送金は不可
);

-- 履歴画面用（自分が送った / 受け取った送金を新しい順に取得）
CREATE INDEX idx_transfers_sender_created   ON transfers (sender_id, created_at DESC);
CREATE INDEX idx_transfers_receiver_created ON transfers (receiver_id, created_at DESC);

CREATE TABLE payment_requests (
    id BIGSERIAL PRIMARY KEY,                          -- 請求ID
    requester_id BIGINT NOT NULL REFERENCES users(id), -- 請求者
    payer_id BIGINT NOT NULL REFERENCES users(id),     -- 支払う人
    amount BIGINT NOT NULL CHECK (amount BETWEEN 1 AND 100000), -- 請求額（円）
    request_id UUID NOT NULL,                          -- 作成の重複防止
    transfer_id BIGINT UNIQUE REFERENCES transfers(id), -- 未払いならNULL
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,   -- 請求した日時。V12 より前に作った請求は NULL（記録がない）
    memo VARCHAR(100), -- 請求者から支払う人へのメモ
    UNIQUE (requester_id, request_id),
    CHECK (requester_id <> payer_id)
);
CREATE INDEX idx_pending_requests ON payment_requests (payer_id, id DESC) WHERE transfer_id IS NULL;

-- グループ名と現在の管理者（作成時は作成者）
CREATE TABLE user_groups (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(20) NOT NULL CHECK (btrim(name) <> ''),
    owner_id BIGINT NOT NULL REFERENCES users(id)
);

-- 管理者も参加者として登録。参加順は管理者の引き継ぎに使う
CREATE TABLE group_members (
    id BIGSERIAL PRIMARY KEY,
    group_id BIGINT NOT NULL REFERENCES user_groups(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    can_invite BOOLEAN NOT NULL DEFAULT FALSE, -- 管理者が付与した招待権限
    UNIQUE (group_id, user_id)
);
CREATE INDEX idx_group_members_user ON group_members (user_id);

-- お知らせ（送金を受け取った・請求が届いた・グループに追加された。1回につき、受け取った人へ1件）
CREATE TABLE notifications (
    id          BIGSERIAL   PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id),              -- お知らせを受け取る人
    type        VARCHAR(30) NOT NULL DEFAULT 'TRANSFER_RECEIVED'
                CHECK (type IN ('TRANSFER_RECEIVED', 'PAYMENT_REQUESTED', 'GROUP_ADDED')), -- 種類（増やすときは CHECK にも足す）
    transfer_id BIGINT      UNIQUE REFERENCES transfers (id),            -- 元になった送金（同じ送金で2件作らない）。ほかのお知らせでは NULL
    read_at     TIMESTAMPTZ,                                             -- 既読にした日時（未読は NULL）
    created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    payment_request_id BIGINT UNIQUE REFERENCES payment_requests (id),   -- 元になった請求（同じ請求で2件作らない）。ほかのお知らせでは NULL
    group_id    BIGINT      REFERENCES user_groups (id) ON DELETE CASCADE, -- 追加されたグループ。グループが消えたらお知らせも消す
    added_by    BIGINT      REFERENCES users (id),                       -- グループに追加した人
    -- 種類に合う元のデータだけを持つ
    CONSTRAINT notifications_source_check CHECK (
        (type = 'TRANSFER_RECEIVED' AND transfer_id IS NOT NULL AND payment_request_id IS NULL
            AND group_id IS NULL AND added_by IS NULL)
        OR (type = 'PAYMENT_REQUESTED' AND payment_request_id IS NOT NULL AND transfer_id IS NULL
            AND group_id IS NULL AND added_by IS NULL)
        OR (type = 'GROUP_ADDED' AND group_id IS NOT NULL AND added_by IS NOT NULL
            AND transfer_id IS NULL AND payment_request_id IS NULL)
    )
);

-- お知らせ一覧用（自分宛てを新しい順に取得）
CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at DESC);
-- 未読数のバッジ用（未読の行だけを索引にする）
CREATE INDEX idx_notifications_user_unread  ON notifications (user_id) WHERE read_at IS NULL;

-- 請求リンク：/pay/<id> の URL を送って請求する（割り勘用）。相手がまだアカウントを持っていなくても送れる
CREATE TABLE payment_links (
    id BIGSERIAL PRIMARY KEY,                           -- リンクの番号（URL の /pay/<id> に入る）
    requester_id BIGINT NOT NULL REFERENCES users(id),  -- 請求した人（お金を受け取る人）
    amount BIGINT NOT NULL CHECK (amount BETWEEN 1 AND 100000), -- 1人あたりの請求額（円）
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    memo VARCHAR(100) -- リンクを開いた人に表示する請求メモ
);

-- 請求リンクの支払い：だれがどのリンクを払ったか。同じ人は1つのリンクを1回だけ払える
CREATE TABLE payment_link_payments (
    link_id BIGINT NOT NULL REFERENCES payment_links(id),
    payer_id BIGINT NOT NULL REFERENCES users(id),               -- 払った人
    transfer_id BIGINT NOT NULL UNIQUE REFERENCES transfers(id), -- 払ったときの送金
    PRIMARY KEY (link_id, payer_id)
);

-- 割り勘：グループの中に、名前を付けて何回でも作れる（例：京都旅行）
CREATE TABLE splits (
    id BIGSERIAL PRIMARY KEY,
    group_id BIGINT NOT NULL REFERENCES user_groups(id) ON DELETE CASCADE,
    title VARCHAR(20) NOT NULL CHECK (btrim(title) <> ''),
    created_by BIGINT NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMPTZ -- 確定して請求を送った日時。NULL なら入力中（確定すると支払いは直せない）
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

-- 割り勘を確定したときに送った請求。100,000円を超える精算は分けて請求するので、1回の精算で複数になることもある
CREATE TABLE split_payment_requests (
    payment_request_id BIGINT PRIMARY KEY REFERENCES payment_requests(id),
    split_id BIGINT NOT NULL REFERENCES splits(id) ON DELETE CASCADE
);
CREATE INDEX idx_split_payment_requests_split ON split_payment_requests (split_id);

-- パスワードの再設定（docs/user-settings.md の「パスワードの再設定」）
-- 電話番号に送るリンクの合言葉（トークン）。合言葉そのものは保存せず、SHA-256 のハッシュだけを保存する
-- 30分で切れて、1回しか使えない。新しく送ると、その人の使っていない合言葉は使えなくなる
CREATE TABLE password_reset_tokens (
    id         BIGSERIAL   PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash CHAR(64)    NOT NULL UNIQUE,   -- 合言葉の SHA-256（16進数64文字）
    expires_at TIMESTAMPTZ NOT NULL,          -- この日時を過ぎたら使えない
    used_at    TIMESTAMPTZ,                   -- 使った（または使えなくした）日時。NULL ならまだ使える
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_password_reset_tokens_user ON password_reset_tokens (user_id, created_at DESC);
