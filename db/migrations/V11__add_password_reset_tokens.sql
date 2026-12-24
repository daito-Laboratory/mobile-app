-- V11: パスワードを忘れた人が、電話番号に届くリンクから再設定できるようにする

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
