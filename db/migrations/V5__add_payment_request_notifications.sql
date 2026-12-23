-- V5: 請求が届いたときのお知らせを、notifications に入れられるようにする。

ALTER TABLE notifications ADD COLUMN payment_request_id BIGINT UNIQUE REFERENCES payment_requests (id);
ALTER TABLE notifications ALTER COLUMN transfer_id DROP NOT NULL;

ALTER TABLE notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
    CHECK (type IN ('TRANSFER_RECEIVED', 'PAYMENT_REQUESTED'));

-- 種類に合う元のデータを、必ず1つだけ持つ
ALTER TABLE notifications ADD CONSTRAINT notifications_source_check CHECK (
    (type = 'TRANSFER_RECEIVED' AND transfer_id IS NOT NULL AND payment_request_id IS NULL)
    OR (type = 'PAYMENT_REQUESTED' AND payment_request_id IS NOT NULL AND transfer_id IS NULL)
);
