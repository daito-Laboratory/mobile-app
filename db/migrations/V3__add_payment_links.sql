-- V3: 請求リンク（/pay/<id> の URL で請求し、何人でも1人1回払える）のテーブルを足す。

-- 請求リンク：/pay/<id> の URL を送って請求する（割り勘用）。相手がまだアカウントを持っていなくても送れる
CREATE TABLE payment_links (
    id BIGSERIAL PRIMARY KEY,                           -- リンクの番号（URL の /pay/<id> に入る）
    requester_id BIGINT NOT NULL REFERENCES users(id),  -- 請求した人（お金を受け取る人）
    amount BIGINT NOT NULL CHECK (amount BETWEEN 1 AND 100000), -- 1人あたりの請求額（円）
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 請求リンクの支払い：だれがどのリンクを払ったか。同じ人は1つのリンクを1回だけ払える
CREATE TABLE payment_link_payments (
    link_id BIGINT NOT NULL REFERENCES payment_links(id),
    payer_id BIGINT NOT NULL REFERENCES users(id),               -- 払った人
    transfer_id BIGINT NOT NULL UNIQUE REFERENCES transfers(id), -- 払ったときの送金
    PRIMARY KEY (link_id, payer_id)
);
