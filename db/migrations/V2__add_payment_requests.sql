-- V2: 請求（#32）で 01_schema.sql に足された payment_requests を、共通の DB にも作る。
-- #32 はマイグレーションの仕組み（#33）より前に作られたため、差分のファイルがなかった。

CREATE TABLE payment_requests (
    id BIGSERIAL PRIMARY KEY,                          -- 請求ID
    requester_id BIGINT NOT NULL REFERENCES users(id), -- 請求者
    payer_id BIGINT NOT NULL REFERENCES users(id),     -- 支払う人
    amount BIGINT NOT NULL CHECK (amount BETWEEN 1 AND 100000), -- 請求額（円）
    request_id UUID NOT NULL,                          -- 作成の重複防止
    transfer_id BIGINT UNIQUE REFERENCES transfers(id), -- 未払いならNULL
    UNIQUE (requester_id, request_id),
    CHECK (requester_id <> payer_id)
);
CREATE INDEX idx_pending_requests ON payment_requests (payer_id, id DESC) WHERE transfer_id IS NULL;
