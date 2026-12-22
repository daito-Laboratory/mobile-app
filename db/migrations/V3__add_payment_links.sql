-- V3: 請求リンク。URL を知っている人のうち、最初の1人が支払える（docs/payment-link.md）

CREATE TABLE payment_links (
    id           BIGSERIAL   PRIMARY KEY,
    token        VARCHAR(22) NOT NULL UNIQUE,               -- URL に入れる推測できない文字列（ランダムな128ビット）
    requester_id BIGINT      NOT NULL REFERENCES users(id), -- 請求者。支払う人はリンクを作る時点では決まっていない
    amount       BIGINT      NOT NULL CHECK (amount BETWEEN 1 AND 100000), -- 請求額（円）
    request_id   UUID        NOT NULL,                      -- 作成の重複防止
    transfer_id  BIGINT      UNIQUE REFERENCES transfers(id), -- 未払いならNULL。支払った人は transfers.sender_id
    created_at   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (requester_id, request_id)
);
